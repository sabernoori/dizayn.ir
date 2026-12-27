import React,{useState} from "react";
import {GripVertical,ArrowDown,ArrowUp} from "lucide-react";
import {tabs,tabKeys,inTab} from "../src/data/projectCovers";
import {api} from "./api";
import {projectOrder} from "../src/data/projectOrder";
import "./display.css";

const fa=n=>n.toLocaleString("fa-IR");
export default function ProjectDisplay({items,setItems,mode}){
  const settings=items.find(r=>r.group===10);
  if(!settings)return <p>در حال دریافت تنظیمات…</p>;
  return <Settings settings={settings} items={items} setItems={setItems} mode={mode}/>;
}

function Settings({settings,items,setItems,mode}){
  const [tab,select]=useState(0);
  const [data,set]=useState(settings);
  const [status,message]=useState("");
  const [busy,lock]=useState(false);
  const [drag,dragging]=useState(null);
  const featured=mode==="featured";
  const key=tabKeys[tab];
  const projects=items.filter(r=>r.group===2&&r.live).map(r=>r.liveProject||r);
  const byId=new Map(projects.map(p=>[p.id,{...p,categories:p.categories||[p.values[1]]}]));
  const automatic=!featured && data.priorityMode!=="manual";
  const sequence=[...projects].sort(projectOrder({...data,priorityMode:"manual"})).map(p=>p.id);
  const eligible=i=>sequence.filter(id=>inTab(byId.get(id),i));
  const selected=i=>data.featured[tabKeys[i]].filter(id=>byId.has(id)&&inTab(byId.get(id),i));
  const ids=featured?selected(tab):automatic?projects.sort(projectOrder(data)).map(p=>p.id):sequence;
  function patch(changes){set({...data,...changes});message("تغییرات ذخیره نشده‌اند")}
  function update(order){
    if(featured)patch({featured:{...data.featured,[key]:order}});
    else patch({sequence:order});
  }
  function move(i,j){
    if(automatic)return;
    const next=[...ids];
    next.splice(j,0,next.splice(i,1)[0]);
    update(next);
  }
  async function save(){
    const lists=Object.fromEntries(tabKeys.map((k,i)=>[k,selected(i)]));
    if(Object.values(lists).some(list=>list.length>data.homeLimit)){
      message("قبل از کاهش سقف، تعداد منتخب‌ها را در هر تب کم کنید.");return;
    }
    lock(true);
    try{
      const rows=await api("content",{...data,action:"publish",homeLimit:Number(data.homeLimit),pageLimit:Number(data.pageLimit),sequence,featured:lists});
      setItems(rows);set(rows.find(r=>r.group===10));message("تنظیمات ذخیره شد.");
    }catch(e){message(e.message)}finally{lock(false)}
  }
  return <form className="display-settings" onSubmit={e=>{e.preventDefault();save()}}>
    <div className="row"><h2>{featured?"منتخب‌های صفحهٔ اصلی":"چیدمان آرشیو"}</h2>
      <button className="primary" disabled={busy}>{busy?"در حال ذخیره…":"ذخیره تنظیمات"}</button></div>
    <div role="status">{status}</div>
    <div className="display-limits">
      {!featured&&<label>اولویت نمایش پروژه‌ها
        <select value={data.priorityMode??"auto"} onChange={e=>patch({priorityMode:e.target.value})}>
          <option value="auto">خودکار · جدیدترین انتشار اول</option>
          <option value="manual">دستی</option>
        </select>
      </label>}
      <label>سقف هر تب در خانه<input type="number" min="1" max="60" required value={data.homeLimit} onChange={e=>patch({homeLimit:e.target.value})}/></label>
      <label>تعداد پروژه در هر صفحهٔ آرشیو<input type="number" min="1" max="100" required value={data.pageLimit} onChange={e=>patch({pageLimit:e.target.value})}/></label>
    </div>
    {featured&&<>
      <div className="contact-tabs">{tabs.map((label,i)=><button type="button" key={label} aria-pressed={i===tab} onClick={()=>select(i)}>{label} ({fa(selected(i).length)})</button>)}</div>
      <label>افزودن به {tabs[tab]} · {fa(ids.length)} از {fa(Number(data.homeLimit))}
        <select value="" disabled={ids.length>=data.homeLimit} onChange={e=>update([...ids,e.target.value])}>
          <option value="" disabled>انتخاب پروژهٔ منتشرشده</option>
          {eligible(tab).filter(id=>!ids.includes(id)).map(id=><option key={id} value={id}>{byId.get(id).values[0]}</option>)}
        </select>
      </label>
    </>}
    <p>{automatic?"هر پروژه در اولین انتشار به جایگاه اول می‌رود. ویرایش پروژه جایگاهش را تغییر نمی‌دهد.":"برای تغییر ترتیب، کارت‌ها را بکشید یا جایگاه را انتخاب کنید. چیدمان از بالا سمت راست شروع می‌شود."}</p>
    {!ids.length&&<p>پروژه‌ای برای نمایش انتخاب نشده است.</p>}
    <div className="display-grid">
      {ids.map((id,i)=>{
        const p=byId.get(id);
        const image=(featured&&p.covers?.[key])||p.image;
        return <div key={id} className="display-tile" draggable={!automatic} onDragStart={e=>{dragging(i);e.dataTransfer.setData("text/plain",id)}} onDragEnd={()=>dragging(null)}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag!==null)move(drag,i);dragging(null)}}>
          <div className="row">{automatic?<span>{fa(i+1)}</span>:<GripVertical/>}<strong>{p.values[0]}</strong>
            {!automatic&&<select aria-label={"جایگاه "+p.values[0]} value={i} onChange={e=>move(i,Number(e.target.value))}>
              {ids.map((v,n)=><option key={v} value={n}>{fa(n+1)}</option>)}
            </select>}
          </div>
          {image?<img src={image} alt="" draggable={false}/>:<div className="no-cover">بدون کاور</div>}
          {!automatic&&<div className="row">
            <button type="button" title="جایگاه قبلی" disabled={!i} onClick={()=>move(i,i-1)}><ArrowUp/></button>
            <button type="button" title="جایگاه بعدی" disabled={i===ids.length-1} onClick={()=>move(i,i+1)}><ArrowDown/></button>
            {featured&&<button type="button" onClick={()=>update(ids.filter(v=>v!==id))}>حذف از تب</button>}
          </div>}
        </div>
      })}
    </div>
  </form>
}
