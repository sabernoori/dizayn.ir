import site from "./site.json";
const info=site.find(r=>r.group===6);
export const bookingUrl=info.bookingUrl === undefined ? "https://cal.com/dizayn/30min" : info.bookingUrl;
export const [phone,email]=info.values;
export const displayPhone=(phone.startsWith("98")?"0"+phone.slice(2):"+"+phone).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);
export const showPhone=place=>info.places.includes(place);
export function linksFor(place){
  const links=site.filter(r=>r.group===5&&r.places.includes(place)).sort((a,b)=>a.order-b.order)
    .map(r=>({name:[r.values[0],r.values[2]].filter(Boolean).join(" "),icon:r.image,url:r.values[1]}));
  if(place!=="footer"&&info.emails.includes(place)) links.push({name:email,url:"mailto:"+email,icon:"/images/mail.svg"});
  return links;
}
export const showEmailAt=place=>info.emails.includes(place);
export const showEmail=showEmailAt("footer");
export const socials=linksFor("header");
export const footerSocials=linksFor("footer");
