import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import * as Dialog from "@radix-ui/react-dialog";
import { LayoutDashboard, Newspaper, BriefcaseBusiness, Layers, MessagesSquare, Share2, Sun, Moon, PanelRight, Plus, Search, Pencil, X, ArrowUpLeft, ChevronLeft, FilePenLine, Trash2 } from "lucide-react";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import {api} from "./api";
import Session from "./Session";
const Editor = React.lazy(()=>import("./Editor"));
import {LogOut, Phone} from "lucide-react";
import logo from "../assets/svg/dizayn-logo.svg";
const groups = [
  ["پیشخوان", LayoutDashboard],
  ["مقالات", Newspaper, "مقاله", ["عنوان","دسته‌بندی","مقدمه"]],
  ["نمونه‌کارها", BriefcaseBusiness, "پروژه", ["نام پروژه","دسته‌بندی","شرح پروژه"]],
  ["خدمات", Layers, "خدمت", ["نام خدمت","زیرمجموعه‌ها، هر مورد در یک خط"]],
  ["نظرات مشتریان", MessagesSquare, "نظر", ["نام","سمت","متن نظر"]],
  ["راه‌های ارتباطی", Share2, "شبکه", ["نام","آدرس کامل","هندل"]],
  ["اطلاعات تماس", Phone, "اطلاعات تماس", ["تلفن با کد کشور، مانند 989120295053","ایمیل"]]
];
const locations={header:"هدر",footer:"فوتر",contact:"مشاوره",hero:"هیرو",article:"مقاله"};
const number = n=>n.toLocaleString("fa-IR");
function App(){
  const [page,setPage]=useState(0);
  const [dark,setDark]=useState(localStorage.getItem("studio-theme")==="dark");
  const [collapsed,toggle]=useState(false);
  const [search,setSearch]=useState("");
  const [editor,edit]=useState(null);
  const [items,setItems]=useState([]);
  const [error,setError]=useState("");
  const [busy,lock]=useState(false);
  const [notice,notify]=useState("");
  React.useEffect(()=>{api("content").then(setItems).catch(e=>notify(e.message))},[]);
  const group=page||1;
  const [title,,unit,fields]=groups[group];
  const filtered=items.filter(r=>r.group===group && r.values.join(" ").toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>(a.order||0)-(b.order||0));
  function navigate(i){
    setPage(i);setSearch("");notify("");
    if(matchMedia("(max-width:760px)").matches) toggle(false);
  }
  async function upload(file){
    if(!file) return;
    lock(true);
    try {
      const data=new FormData();
      data.append("image",file);
      return (await api("image",data)).src;
    } catch(e){setError(e.message)} finally{lock(false)}
  }
  async function save(e){
    e.preventDefault();
    const action=e.nativeEvent.submitter?.value||"draft";
    if(["delete","discard"].includes(action)&&!confirm("حذف شود؟")) return;
    const data=new FormData(e.target);
    const record={...editor,action,values:fields.map((_,i)=>data.get("field"+i))};
    for(const key of ["slug","alt","order"]) if(data.has(key)) record[key]=data.get(key);
    if(group===5||group===6) record.places=data.getAll("places");
    if(group===6) {
      record.emails=data.getAll("emails");
      record.values[0]=record.values[0].replace(/[۰-۹]/g,c=>"۰۱۲۳۴۵۶۷۸۹".indexOf(c)).replace(/[ +()-]/g,"").replace(/^09/,"989");
    }
    lock(true);
    try{
      setItems(await api("content",record));
      setSearch("");edit(null);setError("");
      notify(action==="draft"?"پیش‌نویس ذخیره شد.":"تغییرات ذخیره شد.");
    }catch(err){setError(err.message)}finally{lock(false)}
  }
  return <div dir="rtl" className={'shell '+(collapsed?'compact ':'')+(dark?'dark':'')}>
    {collapsed && <button className="shade" aria-label="بستن منو" onClick={()=>toggle(false)}/>}
    <aside>
      <button className="brand" onClick={()=>navigate(0)}><img src={logo} alt="دیزاین"/><b>استودیو دیزاین</b></button>
      <small>فضای کار</small>
      {groups.slice(0,6).map(([label,Icon],i)=><button key={label} title={label} aria-current={(page===6?5:page)===i?'page':undefined} onClick={()=>navigate(i)}><Icon/><span>{label}</span></button>)}
      <a href="http://localhost:4325/" target="_blank" rel="noopener"><ArrowUpLeft/><span>مشاهده سایت</span></a>
    </aside>
    <main>
      <header>
        <button aria-label="تغییر وضعیت منو" onClick={()=>toggle(!collapsed)}><PanelRight/></button>
        <span>دیزاین</span><ChevronLeft/>{groups[page][0]}
        <button title="خروج" aria-label="خروج" onClick={async()=>{await api("logout",{});location.reload()}}><LogOut/></button><button aria-label={dark?"تم روشن":"تم تاریک"} onClick={()=>{localStorage.setItem("studio-theme",dark?"light":"dark");setDark(!dark)}}>{dark?<Sun/>:<Moon/>}</button>
      </header>
      <section>
        <div className="row"><h1>{groups[page===6?5:page][0]}</h1>
          {group!==6 && <button className="primary" onClick={()=>edit({group,id:crypto.randomUUID(),values:[]})}><Plus/>{unit} جدید</button>}
        </div>
        {page>=5 && <div className="contact-tabs">
          <button aria-pressed={page===5} onClick={()=>navigate(5)}>شبکه‌های اجتماعی</button>
          <button aria-pressed={page===6} onClick={()=>navigate(6)}>تلفن و ایمیل</button>
        </div>}
        {!page && <div className="stats">
          {groups.slice(1,5).map(([label,Icon],i)=><button key={label} onClick={()=>navigate(i+1)}>
            <Icon/><span>{label}</span><strong>{number(items.filter(d=>d.group===i+1).length)}</strong>
          </button>)}
        </div>}
        <div className="panel">
          <div className="row tools"><h2>{title}</h2><label><Search/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجو…" aria-label="جست‌وجو"/></label></div>
          <div className="entry head"><span>{fields[0]}</span><span>{group===3?"تعداد خدمات":fields[1]}</span><span>وضعیت</span><span/></div>
          {filtered.map(r=><button key={r.id} className="entry" onClick={()=>edit(r)}>
            <span>{r.image && <img src={r.image} alt=""/>}{r.values[0]}</span>
            <span>{group===3?number((r.values[1]||"").split("\n").filter(Boolean).length):r.values[1]}</span>
            <em className={r.draft?'draft':''}>{r.draft?(r.live?"در حال ویرایش":"پیش‌نویس"):"در سایت"}</em><Pencil/>
          </button>)}
          {!filtered.length && <p>{search?"نتیجه‌ای پیدا نشد.":"هنوز موردی ثبت نشده."}</p>}
          <footer><FilePenLine/>{notice || number(filtered.length)+" مورد"}</footer>
        </div>
      </section>
    </main>
    <Dialog.Root open={!!editor} onOpenChange={open=>{if(!open){edit(null);setError("")}}}>
      {editor && <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content dir="rtl" className={'editor '+(group===1?"wide ":"")+(dark?'dark':'')}>
        <div className="row"><Dialog.Title>{editor.values.length?"ویرایش":"افزودن"} {unit}</Dialog.Title><Dialog.Close aria-label="بستن"><X/></Dialog.Close></div>
        <Dialog.Description>{title}</Dialog.Description>
        <form onSubmit={save}>
          {fields.map((field,i)=><label key={field}>{field}
            {(i===2 && group!==5)||(group===3 && i===1)?<textarea name={"field"+i} defaultValue={editor.values[i]} rows="4"/>:<input name={"field"+i} required={i===0} dir="auto" defaultValue={editor.values[i]}/>}
          </label>)}
          {[1,4,5].includes(group)&&<>
            <label>ترتیب نمایش<input type="number" min="0" name="order" defaultValue={editor.order||0}/></label>
            <label>{group===5?"آیکون":group===1?"تصویر شاخص":"عکس مشتری"}
              {editor.image&&<img src={editor.image} height="65" alt=""/>}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
                const image=await upload(e.target.files[0]);
                if(image) edit(old=>old&&({...old,image}));
              }}/>
            </label>
          </>}
          {group===1&&<>
            <label>نامک مقاله<input name="slug" placeholder="my-article" dir="ltr" defaultValue={editor.slug}/></label>
            <label>متن جایگزین تصویر<input name="alt" defaultValue={editor.alt}/></label>
            <React.Suspense fallback={<p>در حال بارگیری ویرایشگر…</p>}><Editor initial={editor.html} upload={upload} onChange={html=>edit(old=>old&&({...old,html}))}/></React.Suspense>
          </>}
          {[5,6].includes(group)&& (group===6?["places","emails"]:["places"]).map(key=>
            <fieldset key={key}><legend>محل نمایش {key==="emails"?"ایمیل":group===6?"تلفن":"شبکه"}</legend>
              {Object.entries(locations).slice(0,key==="emails"?3:5).map(([id,name])=>
                <label key={id}><input type="checkbox" name={key} value={id} defaultChecked={editor[key]?.includes(id)}/>{name}</label>)}
            </fieldset>)}
          {error && <p role="alert">{error}</p>}
          <div className="row actions">
            {group!==6 && <button disabled={busy} value="draft">ذخیره پیش‌نویس</button>}
            <button disabled={busy} className="primary" value="publish">{group===2?"ذخیره":"انتشار"}</button>
            {editor.live && group!==6 && <button disabled={busy} value="hide">توقف نمایش</button>}
            {editor.live && editor.draft && <button disabled={busy} value="discard">حذف پیش‌نویس</button>}
            {editor.version && group!==6 && <button disabled={busy} value="delete"><Trash2/>حذف</button>}
          </div>
        </form>
      </Dialog.Content></Dialog.Portal>}
    </Dialog.Root>
  </div>
}
createRoot(document.getElementById("root")).render(<Session><App/></Session>);
