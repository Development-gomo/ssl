// Figma "Square_CTA": white 40/48px square with a 12px black arrow (mirrored for "previous").
import ArrowBox from "./ArrowBox";

export default function SquareArrow({ size = 48, direction = "next" }) {
  return (
    <span className={`inline-block shrink-0 leading-none ${direction === "prev" ? "-scale-x-100" : ""}`} style={{ width: size, height: size }}>
      <ArrowBox square size={size} arrow={12} radius={size === 48 ? 4 : 3.33} strokeWidth={1.5} />
    </span>
  );
}
