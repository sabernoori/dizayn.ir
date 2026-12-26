import site from "./site.json";
export const services=site.filter(r=>r.group===3).map(({values})=>({title:values[0],items:values[1].split("\n")}));
