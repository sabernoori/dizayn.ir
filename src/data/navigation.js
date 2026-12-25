export const sections = [
  ["نمونه کارها", "portfolio"],
  ["خدمات", "services"],
  ["مقالات", "articles"],
  ["درباره ما", "about"],
  ["تماس با ما", "contact"],
];

export const navigation = sections.map(([title, slug]) => [
  title, import.meta.env.DEV ? "/preview/" + slug : "#" + slug,
]);
