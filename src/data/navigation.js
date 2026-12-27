export const sections = [
  ["نمونه کارها", "portfolio"],
  ["خدمات", "services"],
  ["مقالات", "articles"],
  ["درباره ما", "about"],
  ["تماس با ما", "contact"],
];

export const navigation = sections.map(([title, slug]) => [
  title, slug === "contact" ? "/contact" : slug === "portfolio" ? "/projects" : slug === "articles" ? "/articles" : import.meta.env.DEV ? "/preview/" + slug : "/#" + slug,
]);
