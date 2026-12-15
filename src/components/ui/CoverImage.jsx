// Image filling its positioned parent (object-cover). `image` = ACF Image field or { url, alt }.
// Quality 90 (default is 75) so photos don't look compressed; next/image still serves
// right-sized WebP/AVIF files for each screen via `sizes`.
import Image from "next/image";
import { toImage } from "@/lib/content";

export default function CoverImage({ image, sizes = "100vw", priority = false, className = "" }) {
  const img = toImage(image);
  if (!img) return null;
  return <Image src={img.url} alt={img.alt} fill sizes={sizes} quality={90} className={`object-cover ${className}`} preload={priority || undefined} />;
}
