import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  vite: { server: { fs: { deny: ["**/.env*", "**/.git/**", "**/*.{crt,pem}", "**/backend/**", "**/studio/**", "**/.astro/runtime/**"] } } },
  site: "https://dizayn.ir",
  trailingSlash: "never",
  compressHTML: true,
  build: {
    inlineStylesheets: "always",
  },
  integrations: [
    sitemap({
      changefreq: "weekly",
      priority: 1,
    }),
  ],
});
