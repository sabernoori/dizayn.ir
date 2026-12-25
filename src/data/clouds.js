import { getImage } from "astro:assets";
import gold from "../../assets/png/hero-images/9_vector_9.png";
import blue from "../../assets/png/hero-images/20_vector_23.png";

export function cloudImage(color) {
  const src = color === "gold" ? gold : blue;
  return getImage({ src, width: Math.min(266, src.width), quality: 78, format: "webp" });
}
