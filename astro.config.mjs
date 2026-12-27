import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  vite: { server: { proxy: { "/api/contact": "http://127.0.0.1:8091", "/api/testimonials": "http://127.0.0.1:8091" }, fs: { deny: ["**/.env*", "**/.git/**", "**/*.{crt,pem}", "**/backend/**", "**/studio/**", "**/.astro/runtime/**"] } } },
  site: "https://dizayn.ir",
  trailingSlash: "never",
  compressHTML: true,
  build: {
    inlineStylesheets: "always",
  },
  integrations: [
    sitemap({
      filter: url => !new URL(url).pathname.startsWith("/selection/"),
      changefreq: "weekly",
      priority: 1,
    }),
  ],
});
