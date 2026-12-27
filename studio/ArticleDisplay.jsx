import React,{useState} from "react";
import {GripVertical,ArrowUp,ArrowDown} from "lucide-react";
import {articleDisplay} from "../src/data/articleDisplay";
import {api} from "./api";

export default function ArticleDisplay({items,setItems,mode}){
  const articles=items.filter(r=>r.group===1&&r.live).map(r=>r.liveArticle||r);
  const byId=new Map(articles.map(a=>[a.id,a]));
  const [data,set]=useState(()=>articleDisplay(articles,items.find(r=>r.group===11)));
  const [status,message]=useState("");
  const [busy,lock]=useState(false);
  const [drag,dragging]=useState(null);
  const slides=mode==="slides";
  const list=data[mode];
  const ids=list.map(item=>slides?item.article:item);
  const max=slides?3:Number(data.homeLimit);
  function patch(changes){set(old=>({...old,...changes}));message("تغییرات ذخیره نشده‌اند")}
  function update(next){patch({[mode]:next})}
  function move(i,j){
    const next=[...list];
    next.splice(j,0,next.splice(i,1)[0]);
    update(next);
  }
  function change(index,changes){update(list.map((item,i)=>index===i?{...item,...changes}:item))}
  async function upload(file,i,key){
    if(!file)return;
    lock(true);
    try{
      const body=new FormData();
      body.append("image",file);
      const {src}=await api("image",body);
      patch({slides:data.slides.map((s,n)=>n===i?{...s,[key]:src}:s)});
    }catch(e){message(e.message)}finally{lock(false)}
  }
  async function save(e){
    e.preventDefault();
    if(data.featured.length>data.homeLimit)return message("ابتدا تعداد منتخب‌های صفحهٔ اصلی را کاهش دهید.");
    lock(true);
    try{
      const rows=await api("content",{...data,action:"publish",homeLimit:Number(data.homeLimit),pageLimit:Number(data.pageLimit)});
      setItems(rows);set(rows.find(r=>r.group===11));message("تنظیمات ذخیره شد.");
    }catch(e){message(e.message)}finally{lock(false)}
  }
  return <form className="display-settings article-display" onSubmit={save}>
    <div className="row"><h2>{slides?"اسلایدهای بالای آرشیو":mode==="featured"?"مقالات منتخب":"اولویت نمایش مقالات"}</h2>
      <button className="primary" disabled={busy}>{busy?"در حال ذخیره…":"ذخیره تنظیمات"}</button></div>
    <div role="status">{status}</div>
    {mode==="sequence"?<div className="display-limits">
      <label>سقف منتخب‌های خانه<input type="number" min="1" max="24" required value={data.homeLimit} onChange={e=>patch({homeLimit:e.target.value})}/></label>
      <label>تعداد مقاله در هر صفحهٔ آرشیو<input type="number" min="1" max="100" required value={data.pageLimit} onChange={e=>patch({pageLimit:e.target.value})}/></label>
    </div>:<label>افزودن مقاله ({ids.length} از {max})
      <select value="" disabled={busy||ids.length>=max} onChange={e=>update([...list,slides?{article:e.target.value}:e.target.value])}>
        <option value="" disabled>انتخاب مقالهٔ منتشرشده</option>
        {data.sequence.filter(id=>!ids.includes(id)).map(id=><option key={id} value={id}>{byId.get(id).values[0]}</option>)}
      </select>
    </label>}
    <p>برای تغییر اولویت، کارت را بکشید یا جایگاهش را انتخاب کنید.{slides&&" اگر کاور یا لینک را خالی بگذارید، از تصویر و نشانی خود مقاله استفاده می‌شود."}</p>
    <div className="display-grid">
      {ids.map((id,i)=>{
        const article=byId.get(id),item=list[i];
        return <div key={id} className="display-tile" draggable={!busy}
          onDragStart={e=>{dragging(i);e.dataTransfer.setData("text/plain",id)}} onDragEnd={()=>dragging(null)}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag!==null&&!busy)move(drag,i);dragging(null)}}>
          <div className="row"><GripVertical/><strong>{article.values[0]}</strong>
            <select disabled={busy} aria-label="جایگاه" value={i} onChange={e=>move(i,Number(e.target.value))}>
              {ids.map((v,n)=><option key={v} value={n}>{(n+1).toLocaleString("fa")}</option>)}
            </select>
          </div>
          {slides?<><label>لینک مقصد<input dir="ltr" value={item.url||""} placeholder={"/articles/"+article.slug} onChange={e=>change(i,{url:e.target.value})}/></label>
            {["desktop","mobile"].map(key=><div key={key}>
              <label>{key==="desktop"?"کاور دسکتاپ · ۱۶۰۰ × ۸۰۰":"کاور موبایل · ۹۶۰ × ۱۲۰۰"}
                <img className={key} src={item[key]||article.image} alt="" draggable={false}/>
                <input type="file" disabled={busy} accept="image/png,image/webp,image/avif,.avif,image/jpeg" onChange={e=>{upload(e.target.files[0],i,key);e.target.value=""}}/>
              </label>
              {item[key]&&<button type="button" disabled={busy} onClick={()=>change(i,{[key]:null})}>بازگشت به کاور مقاله</button>}
            </div>)}
          </>:<img src={article.image} alt="" draggable={false}/>}
          <div className="row">
            <button type="button" title="جایگاه قبلی" disabled={busy||!i} onClick={()=>move(i,i-1)}><ArrowUp/></button>
            <button type="button" title="جایگاه بعدی" disabled={busy||i===ids.length-1} onClick={()=>move(i,i+1)}><ArrowDown/></button>
            {mode!=="sequence"&&<button type="button" disabled={busy} onClick={()=>update(list.filter((_,n)=>n!==i))}>حذف از فهرست</button>}
          </div>
        </div>
      })}
    </div>
  </form>
}
