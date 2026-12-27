import React from "react";
import {useEditor, EditorContent} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import Highlight from "@tiptap/extension-highlight";
import { TextStyleKit } from "@tiptap/extension-text-style";
import {useEffect,useState,useRef} from "react";
import {ArrowRight,Undo2,Redo2,Bold,Italic,Underline,Strikethrough,Highlighter,List,ListOrdered,Quote,Code,Minus,AlignRight,AlignLeft,AlignCenter,AlignJustify,Table,Link2,Unlink,ImagePlus,RemoveFormatting,Eye,PenLine,PanelLeft,Save,Upload,Palette} from "lucide-react";
import {api} from "./api";
import "./writer.css";

export default function Editor({id,dark}){
  const [record,setRecord]=useState(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    document.title="ویرایش مقاله | دیزاین";
    if(id==="new") setRecord({id:crypto.randomUUID(),group:1,values:["","",""],order:0});
    else api("content").then(rows=>{
      const item=rows.find(r=>r.group===1 && r.id===id);
      if(item) setRecord(item);
      else setError("مقاله پیدا نشد.");
    }).catch(e=>setError(e.message));
  },[id]);
  return <div className={'writer '+(dark?'dark':'')}>
    {record?<Workspace initial={record}/>:<p>{error||"در حال بارگیری مقاله…"}</p>}
  </div>
}

function Workspace({initial}){
  const [row,setRow]=useState(initial);
  const [dirty,change]=useState(false);
  const [busy,lock]=useState(false);
  const [error,fail]=useState("");
  const [preview,show]=useState(false);
  const [settings,toggle]=useState(true);
  const [link,setLink]=useState(null);
  const [,refresh]=useState(0);
  const imageInput=useRef();
  const editor=useEditor({
    content:initial.html||"",
    extensions:[StarterKit.configure({heading:{levels:[2,3,4]},link:{openOnClick:false}}),Image,TableKit,Highlight,TextStyleKit,TextAlign.configure({types:["heading","paragraph"]})],
    editorProps:{attributes:{"aria-label":"متن مقاله",dir:"rtl"}},
    onUpdate(){change(true);refresh(n=>n+1)},
    onSelectionUpdate(){refresh(n=>n+1)}
  });
  useEffect(()=>{
    if(!dirty) return;
    function warn(e){e.preventDefault();e.returnValue=""}
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  useEffect(()=>{
    function shortcut(e){
      if((e.ctrlKey||e.metaKey)&&e.code==="KeyS"){
        e.preventDefault();
        if(!busy && editor) save("draft");
      }
    }
    window.addEventListener("keydown",shortcut);
    return ()=>window.removeEventListener("keydown",shortcut);
  });
  if(!editor) return null;
  const [title,category,intro]=row.values;
  const text=editor.getText().trim();
  const count=text?text.split(/\s+/).length:0;
  function update(patch){setRow(prev=>({...prev,...patch}));change(true)}
  function field(index,value){update({values:row.values.map((v,i)=>i===index?value:v)})}
  async function save(action){
    if(["delete","discard","hide"].includes(action)&&!confirm("این تغییر اعمال شود؟")) return;
    if(!title.trim() && ["draft","publish"].includes(action)) return fail("عنوان مقاله را بنویسید.");
    if(action==="publish"&&(!category?.trim()||!intro?.trim()||!row.slug||!row.image||editor.isEmpty)){
      toggle(true);show(false);editor.setEditable(true,false);return fail("برای انتشار، دسته‌بندی، مقدمه، نامک، تصویر شاخص و متن را کامل کنید.");
    }
    lock(true);fail("");editor.setEditable(false,false);
    try{
      const data=await api("content",{...row,action,html:editor.getHTML()});
      const saved=data.find(r=>r.id===row.id);
      change(false);
      if(!saved){setTimeout(()=>location.replace("/studio/articles"),0);return}
      if(action==="discard"||action==="hide") editor.commands.setContent(saved.html||"",{emitUpdate:false});
      setRow(saved);
      history.replaceState(null,"","/studio/articles/"+saved.id);
    }catch(e){fail(e.message)}
    finally{lock(false);editor.setEditable(!preview,false)}
  }
  async function upload(file,cover){
    if(!file)return;
    const data=new FormData();data.append("image",file);
    lock(true);fail("");
    try{
      const {src}=await api("image",data);
      if(cover)update({image:src});
      else editor.chain().focus().setImage({src,alt:file.name.split(".")[0]}).run();
    }catch(e){fail(e.message)}finally{lock(false)}
  }
  const run=(cmd,...args)=>editor.chain().focus()[cmd](...args).run();
  const buttons=[
    [Undo2,"واگرد","undo"],[Redo2,"بازگردانی","redo"],
    [Bold,"پررنگ","toggleBold","bold"],[Italic,"مورب","toggleItalic","italic"],[Underline,"زیرخط","toggleUnderline","underline"],[Strikethrough,"خط‌خورده","toggleStrike","strike"],[Highlighter,"برجسته","toggleHighlight","highlight"],
    [List,"فهرست","toggleBulletList","bulletList"],[ListOrdered,"شماره‌دار","toggleOrderedList","orderedList"],[Quote,"نقل قول","toggleBlockquote","blockquote"],[Code,"کد","toggleCodeBlock","codeBlock"],
    [AlignRight,"راست","setTextAlign","right"],[AlignCenter,"وسط","setTextAlign","center"],[AlignLeft,"چپ","setTextAlign","left"],[AlignJustify,"تراز","setTextAlign","justify"],
    [Link2,"پیوند",()=>setLink(editor.getAttributes("link").href||""),"link"],[ImagePlus,"درج تصویر",()=>imageInput.current.click()],
    [Table,"جدول",()=>run("insertTable",{rows:3,cols:3}),"table"],[Minus,"جداکننده","setHorizontalRule"],[RemoveFormatting,"پاک‌کردن قالب","unsetAllMarks"]
  ];
  return <>
    <header>
      <a href="/studio/articles"><ArrowRight/>مقالات</a>
      <small role="status">{busy?"در حال ذخیره…":dirty?"تغییرات ذخیره نشده":row.draft?"پیش‌نویس ذخیره شد":row.live?"منتشر شده":"مقاله جدید"}</small>
      <button disabled={busy} onClick={()=>{editor.setEditable(preview,false);show(!preview)}}>{preview?<PenLine/>:<Eye/>}{preview?"ویرایش":"پیش‌نمایش"}</button>
      <button disabled={busy} onClick={()=>save("draft")}><Save/>ذخیره پیش‌نویس</button>
      <button disabled={busy} className="primary" onClick={()=>save("publish")}>{row.live?"به‌روزرسانی":"انتشار"}</button>
      <button aria-label="تنظیمات مقاله" onClick={()=>{const mobile=matchMedia("(max-width:900px)").matches;toggle(mobile||!settings);show(false);editor.setEditable(true,false);if(mobile)requestAnimationFrame(()=>document.querySelector(".desk fieldset")?.scrollIntoView({block:"start"}))}}><PanelLeft/></button>
    </header>
    {error&&<p role="alert">{error}</p>}
    <div className={'desk '+(!settings||preview?'focus':'')}>
      <article>
        {preview?<><h1>{title}</h1>{row.image&&<img src={row.image} alt={row.alt||""}/>}<p>{intro}</p></>:
        <textarea disabled={busy} rows="1" className="headline" aria-label="عنوان مقاله" placeholder="عنوان مقاله" value={title} onChange={e=>field(0,e.target.value)}/>}
        {!preview&&<div className="toolbar">
          <select aria-label="نوع متن" value={editor.getAttributes("heading").level||0} onChange={e=>+e.target.value?run("setHeading",{level:+e.target.value}):run("setParagraph")}>
            <option value="0">متن عادی</option>{[2,3,4].map(n=><option key={n} value={n}>تیتر {n}</option>)}
          </select>
          {buttons.map(([Icon,label,cmd,mark])=><button key={label} title={label} aria-label={label} aria-pressed={mark?editor.isActive(cmd==="setTextAlign"?{textAlign:mark}:mark):undefined}
            onMouseDown={e=>e.preventDefault()} onClick={()=>typeof cmd==="function"?cmd():cmd==="setTextAlign"?run(cmd,mark):run(cmd)}><Icon/></button>)}
          <label title="رنگ متن"><Palette/><input type="color" onChange={e=>run("setColor",e.target.value)}/></label>
          <input hidden ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp,image/avif,.avif" onChange={e=>{upload(e.target.files[0]);e.target.value=""}}/>
          {link!==null&&<form onSubmit={e=>{e.preventDefault();if(/^https?:\/\//i.test(link)){editor.chain().focus().extendMarkRange("link").setLink({href:link}).run();setLink(null)}}}>
            <input autoFocus type="url" required pattern="https?://.+" dir="ltr" placeholder="https://" value={link} onChange={e=>setLink(e.target.value)}/>
            <button>ثبت</button><button type="button" onClick={()=>{run("unsetLink");setLink(null)}}><Unlink/>حذف</button><button type="button" onClick={()=>setLink(null)}>بستن</button>
          </form>}
          {editor.isActive("table")&&<div>{[["سطر جدید","addRowAfter"],["ستون جدید","addColumnAfter"],["حذف سطر","deleteRow"],["حذف ستون","deleteColumn"],["حذف جدول","deleteTable"]].map(([label,cmd])=><button key={cmd} onClick={()=>run(cmd)}>{label}</button>)}</div>}
          {editor.isActive("image")&&<input placeholder="متن جایگزین تصویر" value={editor.getAttributes("image").alt||""} onChange={e=>editor.commands.updateAttributes("image",{alt:e.target.value})}/>}
        </div>}
        <EditorContent editor={editor}/>
        <footer>{count.toLocaleString("fa-IR")} کلمه · {Math.ceil(count/180).toLocaleString("fa-IR")} دقیقه مطالعه</footer>
      </article>
      {settings&&!preview&&<fieldset disabled={busy}>
        <h2>تنظیمات مقاله</h2>
        <label>دسته‌بندی<input value={category||""} onChange={e=>field(1,e.target.value)}/></label>
        <label>نامک<input dir="ltr" placeholder="article-name" value={row.slug||""} onChange={e=>update({slug:e.target.value.replace(/\s+/g,"-")})}/></label>
        <label>مقدمه<textarea rows="4" value={intro||""} onChange={e=>field(2,e.target.value)}/></label>
        <label className="coverPicker">تصویر شاخص
          {row.image?<img src={row.image} alt=""/>:<Upload/>}
          <b>{row.image?"تغییر تصویر":"انتخاب تصویر"}</b>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,.avif" onChange={e=>upload(e.target.files[0],true)}/>
        </label>
        <label>متن جایگزین<input value={row.alt||""} onChange={e=>update({alt:e.target.value})}/></label>

        {row.live&&<button onClick={()=>save("hide")}>توقف نمایش</button>}
        {row.draft&&row.live&&<button onClick={()=>save("discard")}>حذف پیش‌نویس</button>}
        {row.version&&<button className="danger" onClick={()=>save("delete")}>حذف مقاله</button>}
      </fieldset>}
    </div>
  </>
}
