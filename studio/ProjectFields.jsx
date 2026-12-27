import React,{useState,useRef} from "react";
import {ChevronDown,Search,ImagePlus,X} from "lucide-react";

const normalize=s=>s.replaceAll("ي","ی").replaceAll("ك","ک").replace(/[\s‌]/g,"").toLowerCase();
export function Checklist({title,options,value,onChange}){
  const [query,search]=useState("");
  const ref=useRef(null);
  const selected=options.filter(o=>value.includes(o.id));
  const results=options.filter(o=>normalize(o.label).includes(normalize(query)));
  function toggle(id){
    onChange(value.includes(id)?value.filter(v=>v!==id):[...value,id]);
  }
  return <details className="check-list" ref={ref}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))ref.current.open=false}}
    onKeyDown={e=>{if(e.key==="Escape"){ref.current.open=false;ref.current.querySelector("summary").focus()}}}
    onToggle={e=>{if(e.currentTarget.open)e.currentTarget.querySelector("input").focus({preventScroll:true});else search("")}}>
    <summary><span>{title}<small>{selected.map(o=>o.label).join("، ")||"انتخاب کنید"}</small></span>
      {!!selected.length&&<b>{selected.length.toLocaleString("fa")}</b>}<ChevronDown/></summary>
    <div className="check-body">
      <div className="lookup"><Search/><input type="search" aria-label={"جست‌وجو در "+title} placeholder="جست‌وجو…" value={query} onChange={e=>search(e.target.value)}/></div>
      <div className="results">{results.map(o=><label key={o.id} className="choice"><input type="checkbox" checked={value.includes(o.id)} onChange={()=>toggle(o.id)}/>{o.label}</label>)}
      {!results.length&&<p>گزینه‌ای پیدا نشد.</p>}</div>
    </div>
  </details>
}

export function Photo({title,size,src,change,upload,wide}){
  return <div className="photo">
    <label>{title}<small dir="ltr">{size}</small>
      <span style={{aspectRatio:wide?"1440 / 664":"4 / 5"}}>
        {src?<img alt="" src={src}/>:<ImagePlus/>}
        <input aria-label={title} type="file" accept="image/png,image/jpeg,image/webp,image/avif,.avif" onChange={e=>{upload(e.target.files[0],change);e.target.value=""}}/>
      </span>
    </label>
    {src&&<button aria-label={"حذف "+title} onClick={()=>change("")}><X/></button>}
  </div>
}
