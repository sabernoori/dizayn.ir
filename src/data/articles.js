import {articleDisplay} from "./articleDisplay.js";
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
  exclusiveFilter:frame=>frame.tag==="img"&&!/^\/images\/[\w-]+\.(avif|webp|jpg|png)$/.test(frame.attribs.src)
});
const rows=site.filter(r=>r.group===1);
export const display=articleDisplay(rows,site.find(r=>r.group===11));
const byId=new Map(rows.map(r=>[r.id,r]));
export const articles=display.sequence.map(id=>byId.get(id)).map(r=>({
  id:r.id,image:r.image,
  title:r.values[0], category:r.values[1], intro:r.values[2], slug:r.slug, alt:r.alt||"",
  cover:covers[r.image]||{src:r.image}, html:clean(r.html)
}));
export function readingTime(article){
  const words=(article.intro+" "+article.html.replace(/<[^>]*>/g," ")).trim().split(/\s+/).length;
  return Math.ceil(words/180).toLocaleString("fa-IR")+" دقیقه مطالعه";
}

const entries=new Map(articles.map(a=>[a.id,a]));
export const featuredArticles=display.featured.slice(0,display.homeLimit).map(id=>entries.get(id));
export const slides=display.slides.map(s=>({...s,entry:entries.get(s.article)}));
