import categories from "./projectCategories.json";

export const coverKeys = ["full", "branding", "web", "app"];

export function primaryCover(row) {
  const covers = row.covers || {};
  const selected = row.categories?.length ? row.categories : [row.values[1]];
  return (selected.includes(categories[0]) && covers.full)
    || selected.map(name => covers[coverKeys[categories.indexOf(name)]]).find(Boolean)
    || coverKeys.map(key => covers[key]).find(Boolean)
    || null;
}

export const tabs = ["همه", ...categories];
export const tabKeys = ["all", ...coverKeys];
export function inTab(project,index){
  return index===0 || project.categories.includes(categories[0]) || project.categories.includes(tabs[index]);
}
