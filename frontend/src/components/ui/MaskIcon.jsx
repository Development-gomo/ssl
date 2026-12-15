// Uploaded SVG icon drawn through a CSS mask, so its colour follows `text-*` (active/inactive states).
// `size` = square box; `height` = fixed height with the width taken from the image's proportions.
import { toImage } from "@/lib/content";

/** WordPress upload URL → same-origin /wp-uploads/… (CSS masks are fetched in CORS mode). */
const sameOrigin = (url) => url.replace(/^https?:\/\/[^/]+(?:\/[^?#]*?)?\/wp-content\/uploads\//, "/wp-uploads/");

export default function MaskIcon({ image, size = 24, height, className = "" }) {
  const img = toImage(image);
  if (!img) return null;
  const h = height ?? size;
  const w = height ? Math.round((h * img.width) / img.height) || h : size;
  return <span className={`mask-icon ${className}`} aria-hidden="true" style={{ width: w, height: h, "--icon": `url("${sameOrigin(img.url)}")` }} />;
}
