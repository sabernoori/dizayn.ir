import {primaryCover} from "./projectCovers";
import site from "./site.json";
const tags = site.filter(row=>row.group===7);
export const industries = site.filter(row=>row.group===8);
export const disciplines = Object.fromEntries(tags.map(row=>[row.slug,row.values]));

export const display = site.find(r=>r.group===10);
const ranks = new Map((display?.sequence||[]).map((id,i)=>[id,i]));
export const projects = site.filter(row=>row.group===2)
  .sort((a,b)=>(ranks.get(a.id)??Infinity)-(ranks.get(b.id)??Infinity)||(a.order||0)-(b.order||0))
  .map(row=>({
    ...row,
    slug:row.slug||row.id,
    title:row.values[0],
    category:row.values[1],
    categories:row.categories?.length?row.categories:[row.values[1]],
    story:row.values[2],
    cover:primaryCover(row)||row.image,
    year:String(row.year||"—").replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]),
    services:tags.filter(tag=>tag.projectSlugs?.includes(row.id)).map(tag=>tag.slug),
    industries:industries.filter(tag=>tag.projectSlugs?.includes(row.id)).map(tag=>tag.slug),
    gallery:row.gallery||[]
  }));

export function selectedProjects(review) {
  return review.projectSlugs ?? [];
}

export function relatedProjects(project){
  const others=projects.filter(item=>item.id!==project.id);
  if(project.relatedMode==="none") return [];
  if(project.relatedMode==="manual") return (project.related||[]).map(id=>others.find(item=>item.id===id)).filter(Boolean);
  function score(item) {
    const services=item.services.filter(key=>project.services.includes(key)).length;
    const industries=item.industries.filter(key=>project.industries.includes(key)).length;
    if(project.relatedMode==="industry") return industries;
    if(project.relatedMode==="service") return services;
    return industries*2+services+Number(item.categories.some(c=>project.categories.includes(c)));
  }
  return others.filter(item=>!["industry","service"].includes(project.relatedMode)||score(item)>0)
    .sort((a,b)=>score(b)-score(a)).slice(0,3);
}
