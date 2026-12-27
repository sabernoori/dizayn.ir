import { youtubeEmbed } from "../src/data/youtube.js";
import React from "react";
import {ChevronDown,ArrowUp,ArrowDown,Trash2,GripVertical,ArrowLeftRight} from "lucide-react";
import layouts from "../src/data/galleryLayouts.json";
import {api} from "./api";

export function mediaId(){
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  return Array.from(bytes,(n,i)=>([4,6,8,10].includes(i)?"-":"")+n.toString(16).padStart(2,"0")).join("");
}

export async function uploadMedia(file,progress){
  if(file.type.startsWith("image/") || /\.avif$/i.test(file.name)){
    const body=new FormData();
    body.append("image",file);
    return (await api("image",body)).src;
  }
  const size=4*1024*1024;
  const count=Math.ceil(file.size/size);
  if(count>128) throw Error("حجم ویدئو باید زیر ۵۱۲ مگابایت باشد.");
  const upload=mediaId();
  let result;
  for(let part=0;part<count;part++){
    const data=new FormData();
    data.append("upload",upload);
    data.append("count",count);
    data.append("part",part);
    data.append("chunk",file.slice(part*size,(part+1)*size),"part.bin");
    result=await api("video",data);
    progress(Math.round(100*(part+1)/count)+"٪");
  }
  return result.src;
}

function createRow(key,previous){
  const layout=layouts[key];
  return {uiKey:previous?.uiKey||mediaId(),layout:key,height:layout.height,items:layout.spans.map((span,i)=>({
    type:"image",...previous?.items[i],span
  }))};
}

export function LayoutButtons({add}){
  return <div className="layouts">{Object.entries(layouts).map(([key,l])=>
    <button key={key} type="button" onClick={()=>add(createRow(key))}>
      <span>{l.spans.map((n,i)=><i key={i} style={{flex:n}}/>)}</span>{l.name}
    </button>)}</div>
}

export default function GalleryEditor({rows,update,upload}){
  const [closed,setClosed]=React.useState(()=>new Set(rows.slice(1).map(r=>r.uiKey)));
  const allClosed=rows.every(r=>closed.has(r.uiKey));
  function toggle(key){
    setClosed(previous=>{
      const next=new Set(previous);
      if(next.has(key))next.delete(key);else next.add(key);
      return next;
    });
  }
  const [drag,setDrag]=React.useState(null);
  function dragging(e){
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
    if(e.clientY<90) window.scrollBy(0,-24);
    if(e.clientY>innerHeight-90) window.scrollBy(0,24);
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-row-index]");
    if(target)setDrag(d=>d&&({...d,to:Number(target.dataset.rowIndex)}));
  }
  function replace(index,row){
    update(rows.map((item,i)=>index===i?row:item));
  }
  function move(i,j){
    const copy=[...rows];
    copy.splice(j,0,copy.splice(i,1)[0]);
    update(copy);
  }
  function changeLayout(i,key){
    const row=rows[i];
    if(row.items.slice(layouts[key].spans.length).some(item=>item.src)&&!confirm("رسانه‌های اضافه از ردیف حذف شوند؟")) return;
    replace(i,createRow(key,row));
  }
  let counter=0;
  return <div className="gallery-edit">
    <div className="row"><h2>گالری پروژه</h2>
      {rows.length>1&&<button type="button" onClick={()=>setClosed(new Set(allClosed?[]:rows.map(r=>r.uiKey)))}>
        {allClosed?"باز کردن همه":"بستن همه"}
      </button>}
    </div>
    <p>عرض‌ها برای صفحهٔ ۱۳۶۰ پیکسلی محاسبه شده‌اند. بلندترین عکس ارتفاع ردیف را تعیین می‌کند.</p>
    {!rows.length&&<p>از بخش «افزودن ردیف گالری» یک چیدمان انتخاب کنید.</p>}
    {rows.map((row,i)=>{
      const expanded=!closed.has(row.uiKey);
      const start=counter+1;
      counter+=row.items.length;
      const layout=layouts[row.layout];
      const natural=row.items.some(item=>item.type==="image");
      const available=1360-(row.items.length-1)*24;
      const total=layout.spans.reduce((a,b)=>a+b,0);
      function media(j,patch){
        replace(i,{...row,items:row.items.map((item,n)=>n===j?{...item,...patch}:item)});
      }
      return <div className={"media-group"+(drag?.from===i?" moving":drag?.to===i?" drop-target":"")} key={row.uiKey} data-row-index={i}>
        <div className="controls">
          <button type="button" tabIndex={-1} title="برای جابه‌جایی بکشید" className="grip"
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDrag({from:i,to:i})}}
            onPointerMove={dragging} onLostPointerCapture={()=>setDrag(null)}
            onPointerUp={()=>{if(drag&&drag.from!==drag.to)move(drag.from,drag.to);setDrag(null)}}><GripVertical/></button>
          <button type="button" className="row-toggle" aria-expanded={expanded} aria-controls={"row-"+row.uiKey} onClick={()=>toggle(row.uiKey)}>
            <ChevronDown/><strong>ردیف {i+1}</strong><span>{layout.name} · {row.items.length} رسانه</span>
          </button>
          <button type="button" disabled={!i} title="ردیف بالاتر" onClick={()=>move(i,i-1)}><ArrowUp/></button>
          <button type="button" disabled={i===rows.length-1} title="ردیف پایین‌تر" onClick={()=>move(i,i+1)}><ArrowDown/></button>
          <button type="button" title="حذف ردیف" onClick={()=>{if(confirm("ردیف حذف شود؟"))update(rows.filter((_,k)=>k!==i))}}><Trash2/></button>
        </div>
        <div id={"row-"+row.uiKey} hidden={!expanded}>
          <div className="controls">
          <select aria-label="چیدمان" value={row.layout} onChange={e=>changeLayout(i,e.target.value)}>
            {Object.entries(layouts).map(([key,l])=><option key={key} value={key}>{l.name}</option>)}
          </select>
          {natural ? <small>ارتفاع خودکار</small> : <label>ارتفاع<input type="number" min="80" value={row.height} onChange={e=>replace(i,{...row,height:e.target.value})}/></label>}
          </div>
          <div className="media-cells" style={{gridTemplateColumns:layout.spans.map(n=>n+"fr").join(" ")}}>
          {row.items.map((item,j)=>{
            const width=Math.round(available*layout.spans[j]/total);
            const video=item.type==="video";
            const embed=video && youtubeEmbed(item.src);
            const remote=video && (item.remote||item.src?.startsWith("http"));
            return <div className="cell" key={j}>
              <div className="row"><b>رسانه {start+j}</b>{natural ? <small>عرض {width} پیکسل</small> : <bdi dir="ltr">{width} × {row.height}</bdi>}
                {j>0&&<button type="button" className="swap" title="جابه‌جایی با خانه قبلی" onClick={()=>{
                  const items=[...row.items];
                  [items[j-1],items[j]]=[items[j],items[j-1]];
                  replace(i,{...row,items});
                }}><ArrowLeftRight/></button>}
              </div>
              <select aria-label="نوع رسانه" value={video?remote?"url":"video":"image"} onChange={e=>{
                const mode=e.target.value;
                if(item.src&&!confirm("رسانه فعلی جایگزین شود؟"))return;
                media(j,{type:mode==="image"?"image":"video",remote:mode==="url",src:""});
              }}>
                <option value="image">عکس</option><option value="video">آپلود ویدئو</option><option value="url">لینک یوتیوب یا ویدئوی مستقیم</option>
              </select>
              <div className={video?"thumb video":"thumb"}>
                {embed ? <iframe title="پیش‌نمایش یوتیوب" src={embed} loading="lazy" allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin" style={{width:"100%",height:"100%",border:0}}/>
                  : item.src?(video?<video controls preload="metadata" src={item.src}/>:<img src={item.src} alt=""/>):video?"ویدئو":"تصویر"}
              </div>
              {remote?<input aria-label="لینک ویدئو" dir="ltr" type="url" placeholder="https://youtu.be/…" value={item.src||""} onChange={e=>media(j,{src:e.target.value})}/>:
                <input type="file" accept={video?"video/mp4,video/webm":"image/jpeg,image/png,image/webp,image/avif,.avif"} onChange={e=>{
                  upload(e.target.files[0],src=>media(j,{src}));
                  e.target.value="";
                }}/>}
              <input placeholder="توضیح رسانه" value={item.alt||""} onChange={e=>media(j,{alt:e.target.value})}/>
            </div>
          })}
          </div>
        </div>
      </div>
    })}

  </div>
}
