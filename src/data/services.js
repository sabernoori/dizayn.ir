import site from "./site.json";
const links={"service-0":"/projects?type=full","service-1":"/projects?type=branding","service-2":"/projects/digital"};
export const services=site.filter(r=>r.group===3).map(({id,values})=>({href:links[id],title:values[0],items:values[1].split("\n")}));
