import React,{useState} from "react";
import {projects} from "../src/data/projects";
import {Copy,ExternalLink} from "lucide-react";

export default function ProjectPicker({row,items}){
  const [picked,setPicked]=useState(row.projectSlugs||[]);
  const [query,search]=useState("");
  const [filter,select]=useState("");
  const [copied,mark]=useState(false);
  const choices=items.filter(item=>item.group===7||item.group===8);
  const label=choices.find(item=>item.id===filter);
  const visible=projects.filter(p=>p.title.includes(query.trim())&&(!label||label.projectSlugs?.includes(p.id)));
  const url=(import.meta.env.DEV?"http://"+location.hostname+":4325":location.origin)+"/selection/"+encodeURIComponent(row.liveSlug);
  return <>
    <label>نامک<input name="slug" dir="ltr" defaultValue={row.slug||""} placeholder={row.group===9?"rahimi":"medical"}/></label>
    {row.group===9&&<>
      <p>نام و توضیحات برای هر کسی که لینک را دارد نمایش داده می‌شود.</p>
      {row.liveSlug&&<div className="share">
        <a href={url} target="_blank" rel="noopener"><ExternalLink/>دیدن آرشیو</a>
        <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(url);mark(true)}catch{window.prompt("نشانی صفحه",url)}}}><Copy/>{copied?"کپی شد":"کپی لینک"}</button>
      </div>}
    </>}
    {picked.map(slug=><input key={slug} type="hidden" name="projectSlugs" value={slug}/>)}
    <fieldset className="picker">
      <legend>پروژه‌های منتخب ({picked.length.toLocaleString("fa-IR")})</legend>
      <input type="search" placeholder="جست‌وجوی پروژه" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="فیلتر پروژه" value={filter} onChange={e=>select(e.target.value)}>
        <option value="">همهٔ پروژه‌ها</option>
        {choices.filter(c=>c.id!==row.id).map(c=><option key={c.id} value={c.id}>{c.values[0]}</option>)}
      </select>
      <div className="row">
        <button type="button" onClick={()=>setPicked([...new Set([...picked,...visible.map(p=>p.id)])])}>انتخاب نتایج</button>
        <button type="button" onClick={()=>setPicked([])}>پاک کردن انتخاب‌ها</button>
      </div>
      {visible.map(p=><label key={p.id}>
        <input type="checkbox" checked={picked.includes(p.id)} onChange={e=>setPicked(e.target.checked?[...picked,p.id]:picked.filter(s=>s!==p.id))}/>
        {p.title}
      </label>)}
      {!visible.length&&<p>پروژه‌ای یافت نشد.</p>}
    </fieldset>
  </>;
}
