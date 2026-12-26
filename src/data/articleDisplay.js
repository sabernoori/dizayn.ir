export function articleDisplay(rows,settings){
  const articles=new Map([...rows].sort((a,b)=>(a.order||0)-(b.order||0)).map(r=>[r.id,r]));
  const sequence=[...new Set([...(settings?.sequence||[]),...articles.keys()])].filter(id=>articles.has(id));
  const initial=sequence.slice(0,3);
  return {
    id:"article-display",group:11,values:["نمایش مقاله‌ها"],homeLimit:3,pageLimit:12,...settings,
    sequence,
    featured:(settings?.featured??initial).filter(id=>articles.has(id)),
    slides:(settings?.slides??initial.map(article=>({article}))).filter(s=>articles.has(s.article))
  };
}
