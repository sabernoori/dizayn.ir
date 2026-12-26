import { defineConfig } from "vite";
export default defineConfig({
  publicDir: "../public",
  base: "/studio/",
  server: { proxy: { "/images": "http://127.0.0.1:4325", "/cms":"http://127.0.0.1:8091" }, host: "127.0.0.1", port: 5173, fs: { allow: [".", "../src/data", "../assets"] } }
});
