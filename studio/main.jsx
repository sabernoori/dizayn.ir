import React, { useState } from "react";
import {projectOrder} from "../src/data/projectOrder";
import { createRoot } from "react-dom/client";
import * as Dialog from "@radix-ui/react-dialog";
import { LayoutDashboard, Newspaper, BriefcaseBusiness, Layers, MessagesSquare, Share2, Sun, Moon, PanelRight, Plus, Search, Pencil, X, ArrowUpLeft, ChevronLeft, FilePenLine, Trash2 } from "lucide-react";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import {api} from "./api";

import ArticleDisplay from "./ArticleDisplay";
import ProjectDisplay from "./ProjectDisplay";
import ProjectPicker from "./ProjectPicker";
import {Tags} from "lucide-react";
import Session from "./Session";
const ProjectEditor = React.lazy(()=>import("./ProjectEditor"));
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
  ["اطلاعات تماس", Phone, "اطلاعات تماس", ["تلفن با کد کشور، مانند 989120295053","ایمیل"]],
  ["برچسب‌های خدمات", Tags, "برچسب", ["نام خدمت","توضیحات"]],
  ["حوزه‌های فعالیت", Tags, "حوزه", ["نام حوزه","توضیحات"]],
  ["افراد", Tags, "شخص", ["نام شخص","توضیحات اختصاصی"]]
];
const locations={header:"هدر",footer:"فوتر",contact:"مشاوره و صفحهٔ تماس با ما",hero:"هیرو",article:"مقاله"};
const number = n=>n.toLocaleString("fa-IR");
function App(){
  const projectId=location.pathname.split("/studio/projects/")[1];
  const articleId=location.pathname.split("/studio/articles/")[1];
  const [articleTab,setArticleTab]=useState("list");
  const [projectTab,setProjectTab]=useState("list");
  const [page,setPage]=useState(projectId?2:location.pathname==="/studio/projects"?2:location.pathname==="/studio/collections"?9:location.pathname==="/studio/articles"?1:Math.min(9,Math.max(0,parseInt(new URLSearchParams(location.search).get("page"))||0)));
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
  const sequence=items.find(r=>r.group===(group===1?11:10))?.sequence||[];
  const rank=id=>sequence.includes(id)?sequence.indexOf(id):Infinity;
  const filtered=items.filter(r=>r.group===group && [...r.values,r.slug].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
    .sort(group===2?projectOrder(items.find(r=>r.group===10)):(a,b)=>(group===1?rank(a.id)-rank(b.id):0)||(a.order||0)-(b.order||0));
  function navigate(i){
    if(projectId && i!==2){location.assign("/studio/?page="+i);return;}
    if(i===2){location.assign("/studio/projects");return;}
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
    if(group===4||group>=7) record.projectSlugs=data.getAll("projectSlugs");
    if(group===5||group===6) record.places=data.getAll("places");
    if(group===6) {
      record.emails=data.getAll("emails");
      record.bookingUrl=data.get("bookingUrl").trim();
      record.values[0]=record.values[0].replace(/[۰-۹]/g,c=>"۰۱۲۳۴۵۶۷۸۹".indexOf(c)).replace(/[ +()-]/g,"").replace(/^09/,"989");
    }
    lock(true);
    try{
      setItems(await api("content",record));
      setSearch("");edit(null);setError("");
      notify(action==="draft"?"پیش‌نویس ذخیره شد.":"تغییرات ذخیره شد.");
    }catch(err){setError(err.message)}finally{lock(false)}
  }
  if(articleId) return <React.Suspense fallback={<p>در حال بارگیری…</p>}><Editor id={articleId} dark={dark}/></React.Suspense>;
  function openRecord(row){
    if(group===2) location.assign("/studio/projects/"+(row.version?row.id:"new"));
    else if(group===1) location.assign("/studio/articles/"+(row.version?row.id:"new"));
    else edit(row);
  }
  return <div dir="rtl" className={'shell '+(collapsed?'compact ':'')+(dark?'dark':'')}>
    {collapsed && <button className="shade" aria-label="بستن منو" onClick={()=>toggle(false)}/>}
    <aside>
      <button className="brand" onClick={()=>navigate(0)}><img src={logo} alt="دیزاین"/><b>استودیو دیزاین</b></button>
      <small>فضای کار</small>
      {groups.slice(0,6).map(([label,Icon],i)=><button key={label} title={label} aria-current={(page===6?5:page)===i?'page':undefined} onClick={()=>navigate(i)}><Icon/><span>{label}</span></button>)}
      <button title="دسته‌بندی پروژه‌ها" aria-current={page>=7?"page":undefined} onClick={()=>navigate(7)}><Tags/><span>دسته‌بندی پروژه‌ها</span></button>
      <a href="http://localhost:4325/" target="_blank" rel="noopener"><ArrowUpLeft/><span>مشاهده سایت</span></a>
    </aside>
    <main>
      <header>
        <button aria-label="تغییر وضعیت منو" onClick={()=>toggle(!collapsed)}><PanelRight/></button>
        <span>دیزاین</span><ChevronLeft/>{groups[page][0]}
        <button title="خروج" aria-label="خروج" onClick={async()=>{await api("logout",{});location.reload()}}><LogOut/></button><button aria-label={dark?"تم روشن":"تم تاریک"} onClick={()=>{localStorage.setItem("studio-theme",dark?"light":"dark");setDark(!dark)}}>{dark?<Sun/>:<Moon/>}</button>
      </header>
      {projectId?<React.Suspense fallback={<p>در حال بارگیری…</p>}><ProjectEditor id={projectId} items={items} dark={dark} error={notice}/></React.Suspense>:<section>
        <div className="row"><h1>{groups[page===6?5:page][0]}</h1>
          {group!==6 && <button className="primary" onClick={()=>openRecord({group,id:crypto.randomUUID(),values:[]})}><Plus/>{unit} جدید</button>}
        </div>
        {page===1&&<div className="contact-tabs article-tabs">
          {[["list","مقالات"],["sequence","ترتیب و سقف نمایش"],["featured","منتخب‌های صفحهٔ اصلی"],["slides","اسلایدر آرشیو"]].map(([key,title])=><button key={key} aria-pressed={articleTab===key} onClick={()=>setArticleTab(key)}>{title}</button>)}
        </div>}
        {page===2&&<div className="contact-tabs project-tabs">
          {[["list","پروژه‌ها"],["featured","منتخب‌های صفحهٔ اصلی"],["archive","ترتیب و تنظیمات آرشیو"]].map(([key,title])=><button key={key} aria-pressed={projectTab===key} onClick={()=>setProjectTab(key)}>{title}</button>)}
        </div>}
        {page>=7 && <div className="contact-tabs">{[7,8,9].map(i=><button key={i} aria-pressed={page===i} onClick={()=>navigate(i)}>{groups[i][0]}</button>)}</div>}
        {page>=5 && page<=6 && <div className="contact-tabs">
          <button aria-pressed={page===5} onClick={()=>navigate(5)}>شبکه‌های اجتماعی</button>
          <button aria-pressed={page===6} onClick={()=>navigate(6)}>تلفن و ایمیل</button>
        </div>}
        {!page && <div className="stats">
          {groups.slice(1,5).map(([label,Icon],i)=><button key={label} onClick={()=>navigate(i+1)}>
            <Icon/><span>{label}</span><strong>{number(items.filter(d=>d.group===i+1).length)}</strong>
          </button>)}
        </div>}
        {page===1&&articleTab!=="list"&&items.length?<ArticleDisplay items={items} setItems={setItems} mode={articleTab}/>:page===2&&projectTab!=="list"?<ProjectDisplay mode={projectTab} items={items} setItems={setItems}/>:<div className="panel">
          <div className="row tools"><h2>{title}</h2><label><Search/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجو…" aria-label="جست‌وجو"/></label></div>
          <div className="entry head"><span>{fields[0]}</span><span>{group>=7?"تعداد پروژه‌ها":group===3?"تعداد خدمات":fields[1]}</span><span>وضعیت</span><span/></div>
          {filtered.map(r=><button key={r.id} className="entry" onClick={()=>openRecord(r)}>
            <span>{r.image && <img src={r.image} alt=""/>}{r.values[0]}</span>
            <span>{group>=7?number(r.projectSlugs?.length||0):group===3?number((r.values[1]||"").split("\n").filter(Boolean).length):r.categories?.join("، ")||r.values[1]}</span>
            <em className={r.draft?'draft':''}>{r.draft?(r.live?"در حال ویرایش":"پیش‌نویس"):"در سایت"}</em><Pencil/>
          </button>)}
          {!filtered.length && <p>{search?"نتیجه‌ای پیدا نشد.":"هنوز موردی ثبت نشده."}</p>}
          <footer><FilePenLine/>{notice || number(filtered.length)+" مورد"}</footer>
        </div>}
      </section>}
    </main>
    <Dialog.Root open={!!editor} onOpenChange={open=>{if(!open){edit(null);setError("")}}}>
      {editor && <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content dir="rtl" className={'editor '+(group===1?"wide ":"")+(dark?'dark':'')}>
        <div className="row"><Dialog.Title>{editor.values.length?"ویرایش":"افزودن"} {unit}</Dialog.Title><Dialog.Close aria-label="بستن"><X/></Dialog.Close></div>
        <Dialog.Description>{title}</Dialog.Description>
        <form onSubmit={save}>
          {fields.map((field,i)=><label key={field}>{field}
            {(i===2 && group!==5)||((group===3||group>=7) && i===1)?<textarea name={"field"+i} defaultValue={editor.values[i]} rows="4"/>:<input name={"field"+i} required={i===0} dir="auto" defaultValue={editor.values[i]}/>}
          </label>)}
          {[1,4,5].includes(group)&&<>
            <label>ترتیب نمایش<input type="number" min="0" name="order" defaultValue={editor.order||0}/></label>
            <label>{group===5?"آیکون":group===1?"تصویر شاخص":"عکس مشتری"}
              {editor.image&&<img src={editor.image} height="65" alt=""/>}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,.avif" onChange={async e=>{
                const image=await upload(e.target.files[0]);
                if(image) edit(old=>old&&({...old,image}));
              }}/>
            </label>
          </>}

          {group>=7 && <ProjectPicker row={editor} items={items}/>}
          {group===4 && <fieldset>
            <legend>نمایش نظر در پروژه‌ها</legend>
            {items.filter(item=>item.group===2).map(project=><label key={project.id}>
              <input type="checkbox" name="projectSlugs" value={project.id}
                defaultChecked={editor.projectSlugs?.includes(project.id)}/>
              {project.values[0]}{!project.live&&" (منتشر نشده)"}
            </label>)}
          </fieldset>}
          {group===6&&<label>لینک رزرو جلسهٔ مشاوره
            <input name="bookingUrl" type="url" dir="ltr" maxLength={2048}
              placeholder="https://cal.com/..." defaultValue={editor.bookingUrl===undefined?"https://cal.com/dizayn/30min":editor.bookingUrl||""}/>
            <small>برای مخفی کردن بخش رزرو، لینک را خالی بگذارید.</small>
          </label>}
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
