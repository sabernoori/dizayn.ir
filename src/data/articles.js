import site from "./site.json";
import sanitize from "sanitize-html";
import tea from "../../assets/photos/19825973.jpg";
import sketch from "../../assets/photos/196644.jpg";
import writing from "../../assets/photos/261763.jpg";
const covers = {"/images/19825973.jpg":tea,"/images/196644.jpg":sketch,"/images/261763.jpg":writing};
const clean = html=>sanitize(html,{
  allowedTags:[...sanitize.defaults.allowedTags,"img","mark","u","s"],
  allowedAttributes:{a:["href","title"],img:["src","alt"],"*":["style","colspan","rowspan","dir"]},
  allowedStyles:{"*":{"text-align":[/^(right|left|center|justify)$/],color:[/^#[a-f0-9]{6}$/i,/^rgb\([\d, ]+\)$/]}},
  allowedSchemes:["http","https","mailto"],
  exclusiveFilter:frame=>frame.tag==="img"&&!/^\/images\/[\w-]+\.(webp|jpg|png)$/.test(frame.attribs.src)
});
export const articles=site.filter(r=>r.group===1).sort((a,b)=>a.order-b.order).map(r=>({
  title:r.values[0], category:r.values[1], intro:r.values[2], slug:r.slug, alt:r.alt||"",
  cover:covers[r.image]||{src:r.image}, html:clean(r.html)
}));
export function readingTime(article){
  const words=(article.intro+" "+article.html.replace(/<[^>]*>/g," ")).trim().split(/\s+/).length;
  return Math.ceil(words/180).toLocaleString("fa-IR")+" دقیقه مطالعه";
}
