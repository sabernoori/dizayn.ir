import React,{useState} from "react";
import {Photo,Checklist} from "./ProjectFields";
import GalleryEditor,{LayoutButtons,uploadMedia,mediaId} from "./GalleryEditor";
import {coverKeys,primaryCover} from "../src/data/projectCovers";
import categories from "../src/data/projectCategories.json";
import {api} from "./api";
import "./project.css";

const list="/studio/projects";
const modes={auto:"خودکار بر اساس حوزه، خدمات و دسته",industry:"حوزهٔ مشترک",service:"خدمت مشترک",manual:"انتخاب دستی",none:"بدون پروژهٔ مرتبط"};
export default function ProjectEditor({id,items,dark,error}){
  if(!items.length)return <p>{error||"در حال دریافت اطلاعات…"}</p>;
  const record=items.find(r=>r.group===2&&r.id===id);
  if(!record&&id!=="new")return <a href={list}>پروژه پیدا نشد، بازگشت به فهرست</a>;
  return <Workspace items={items} record={record} dark={dark}/>;
}

function Workspace({items,record,dark}){
  const galleryRef=React.useRef(null);
  const [row,setRow]=useState(()=>({
    group:2,id:record?.id||mediaId(),values:["","",""],order:0,
    calendar:"jalali",showReviews:true,relatedMode:"auto",related:[],
    categories:record?.values[1]?[record.values[1]]:[],
    links:items.filter(r=>[4,7,8,9].includes(r.group)&&(r.liveProjects??r.projectSlugs)?.includes(record?.id)).map(r=>r.id),
    ...record,
    covers:record?.covers || (record?.image ? {[coverKeys[categories.indexOf(record.values[1])]||"full"]:record.image} : {}),
    gallery:(record?.gallery||[]).map(r=>({...r,uiKey:mediaId()}))
  }));
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const dirty=React.useRef(false);
  React.useEffect(()=>{
    function leave(e){if(dirty.current){e.preventDefault();e.returnValue=""}}
    window.addEventListener("beforeunload",leave);
    return ()=>window.removeEventListener("beforeunload",leave);
  },[]);
  function patch(data){dirty.current=true;setRow(old=>({...old,...data}))}
  function bind(key){
    const indexed=typeof key==="number";
    return {value:(indexed?row.values[key]:row[key])??"",onChange:e=>{
      const value=e.target.value;
      if(indexed){const values=[...row.values];values[key]=value;patch({values})}
      else patch({[key]:value});
    }};
  }
  function toggle(key,title){
    return <label className="choice"><input type="checkbox" checked={!!row[key]} onChange={e=>patch({[key]:e.target.checked})}/>{title}</label>
  }
  function choices(group,title,key="links"){
    const options=items.filter(r=>r.group===group&&r.id!==row.id);
    return <Checklist title={title} value={row[key]} onChange={value=>patch({[key]:value})}
      options={options.map(r=>({id:r.id,label:r.values[0]+(group===4?" · "+r.values[1]:"")+(!r.live?" (منتشر نشده)":"")}))}/>
  }
  function photo(key,title,size,wide=false){
    return <Photo title={title} size={size} wide={wide} src={row[key]} upload={upload} change={src=>patch({[key]:src})}/>;
  }
  async function upload(file,done){
    if(!file)return;
    setError("");setBusy("در حال بارگذاری…");
    try{done(await uploadMedia(file,setBusy))}catch(e){setError(e.message)}finally{setBusy("")}
  }
  async function save(action){
    if(["delete","hide","discard"].includes(action)&&!confirm("این تغییر اعمال شود؟"))return;
    setError("");setBusy("در حال ذخیره…");
    try{
      const year=String(row.year||"").replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)%16);
      if(["publish","draft"].includes(action)&&!row.values[0]?.trim())throw Error("عنوان پروژه را وارد کنید.");
      if(action==="publish"&&(!row.values[1]||!row.slug||!row.client?.trim()||!row.location?.trim()||!/^\d{4}$/.test(year)))throw Error("دسته، نامک، مشتری، سال چهاررقمی و موقعیت پروژه برای انتشار ضروری‌اند.");
      const gallery=row.gallery.map(r=>({layout:r.layout,height:Number(r.height),items:r.items.map(({type,src,alt})=>({type,src,alt}))}));
      await api("content",{...(["publish","draft"].includes(action)?row:record),...(action==="publish"||action==="draft"?{year,gallery,image:primaryCover(row)}:{}),action});
      dirty.current=false;
      location.replace(action==="delete"?list:list+"/"+row.id);
    }catch(e){setError(e.message);setBusy("")}
  }
  const action=(key,title)=><button disabled={!!busy} className={key==="publish"?"publish":""} onClick={()=>save(key)}>{title}</button>;
  return <div className={"project-editor "+(dark?"dark":"")}>
    <div className="project-heading"><h1>{record?"ویرایش پروژه":"پروژهٔ جدید"}</h1><a href={list}>بازگشت به پروژه‌ها ←</a></div>
    {(busy||error)&&<div className="feedback" role="alert">{busy||error}</div>}
    <fieldset disabled={!!busy}>
      <div>
        <div className="box">
          <h2>مشخصات پروژه</h2>
          <label>عنوان پروژه<input {...bind(0)}/></label>
          <div className="pair">
            <label>نامک انگلیسی<input dir="ltr" {...bind("slug")} placeholder="project-name"/></label>
            <label>نام مشتری<input {...bind("client")}/></label>
            <label>موقعیت پروژه<input {...bind("location")}/></label>
            <label>سال اجرا<input inputMode="numeric" maxLength={4} {...bind("year")}/></label>

            <label>تقویم<select {...bind("calendar")}><option value="jalali">شمسی</option><option value="gregorian">میلادی</option></select></label>
          </div>
          {toggle("international","پروژه بین‌المللی")}
          <label>نشانی نسخه زنده (اختیاری)<input dir="ltr" placeholder="https://" {...bind("liveUrl")}/></label>
          <label>متن زیر عنوان کارت پروژه<input placeholder="مثلاً فول سرویس برندینگ و طراحی سایت" {...bind("description")}/></label>
          {[[2,"داستان پروژه"],["challenge","چالش"],["solution","راهکار پیشنهادی"]].map(([key,title])=><label key={key}>{title}<textarea rows="4" {...bind(key)}/></label>)}
        </div>
        <div className="box">
          <h2>تصویر ابتدای صفحهٔ پروژه</h2>
          <div className="hero-photos">{photo("heroDesktop","دسکتاپ","1440 × 664",true)}{photo("heroMobile","موبایل","1080 × 1350")}</div>
          <label>متن جایگزین تصویر اصلی<input {...bind("heroAlt")}/></label>
        </div>
        <div ref={galleryRef} className="box"><GalleryEditor rows={row.gallery} update={gallery=>patch({gallery})} upload={upload}/></div>
      </div>
      <div className="project-side">
        <div className="box project-bar"><strong>{record?.draft?"پیش‌نویس":record?.live?"منتشر شده":"پروژه جدید"}</strong>
      {record?.liveSlug&&<a target="_blank" rel="noopener" href={(import.meta.env.DEV?"http://"+location.hostname+":4325":"")+"/projects/"+record.liveSlug+"/"}>مشاهده در سایت</a>}
      {action("draft","ذخیره پیش‌نویس")}{action("publish",record?.live?"انتشار تغییرات":"انتشار")}
    </div>

        <div className="box"><h2>افزودن ردیف گالری</h2>
          <LayoutButtons add={item=>{
            patch({gallery:[...row.gallery,item]});
            requestAnimationFrame(()=>galleryRef.current.querySelector(".media-group:last-child")?.scrollIntoView({block:"center"}));
          }}/>
        </div>
        <div className="box">
          <h2>کاورهای کارت پروژه</h2>
          <p>کاور هر تب را جداگانه انتخاب کنید. اگر تصویری نگذارید، کاور اصلی پروژه نمایش داده می‌شود.</p>
          <div className="cover-grid">
            {coverKeys.map((key,i)=><Photo key={key} title={categories[i]} size="1080 × 1350" src={row.covers[key]} upload={upload}
              change={src=>patch({covers:{...row.covers,[key]:src}})}/>)}
          </div>
          <label>متن جایگزین کاور<input {...bind("alt")}/></label>
        </div>
        <div className="box">
          <Checklist title="دستهٔ اصلی" options={categories.map(id=>({id,label:id}))} value={row.categories}
            onChange={categories=>patch({categories,values:[row.values[0],categories[0]||"",row.values[2]]})}/>
          <small>با انتخاب فول سرویس، پروژه در هر چهار تب نمایش داده می‌شود.</small>
          {choices(7,"خدمات انجام‌شده")}{choices(8,"حوزه‌های فعالیت")}{choices(9,"افراد و مجموعه‌های اختصاصی")}</div>
        <div className="box">{toggle("showReviews","نمایش رضایت مشتریان")}{row.showReviews&&choices(4,"دیدگاه‌های پروژه")}</div>
        <div className="box"><label>پروژه‌های مرتبط<select {...bind("relatedMode")}>{Object.entries(modes).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
          {row.relatedMode==="manual"&&choices(2,"به ترتیب انتخاب","related")}
        </div>
        {record&&<div className="box">{record.live&&action("hide","توقف انتشار")}{record.draft&&record.live&&action("discard","کنار گذاشتن پیش‌نویس")}{action("delete","حذف پروژه")}</div>}
      </div>
    </fieldset>
  </div>
}
