import site from "./site.json";
export const testimonials=site.filter(r=>r.group===4).sort((a,b)=>a.order-b.order)
  .map(({values:[name,role,quote],image})=>({name,role,quote,portrait:image}));
