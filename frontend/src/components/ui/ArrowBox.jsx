// White square with an arrow that slides through when a parent `.group` is hovered.
// - Button arrows (Figma "Frame 70" in Primary_CTA / Secondary_CTA): colours stay, arrow slides.
// - `square` (Figma "Square_CTA"): on hover the square turns black and the arrow white.
// Timing = Figma Smart Animate "Ease out back", 0.3 s.

export default function ArrowBox({ size = 32, stroke = "#2B85BB", border = "white", radius = 2, strokeWidth = 1.5, square = false }) {
  const s = size;
  const c = s / 2;
  const a = (5 / 32) * s;
  const ease = "transition-[translate,fill,stroke] duration-300 ease-back";
  return (
    <svg className="block shrink-0" width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none" aria-hidden="true">
      <rect width={s} height={s} rx={radius} className={square ? `fill-white ${ease} group-hover:fill-black` : undefined} fill={square ? undefined : "white"} />
      <g
        className={`${ease} group-hover:translate-x-(--shift) ${square ? "stroke-black group-hover:stroke-white" : ""}`}
        style={{ "--shift": `${s}px` }}
        stroke={square ? undefined : stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      >
        <path d={`M${c - a} ${c}H${c + a}M${c} ${c + a}L${c + a} ${c}L${c} ${c - a}`} />
        <path d={`M${c - a - s} ${c}H${c + a - s}M${c - s} ${c + a}L${c + a - s} ${c}L${c - s} ${c - a}`} />
      </g>
      <rect
        x="0.5"
        y="0.5"
        width={s - 1}
        height={s - 1}
        rx={Math.max(radius - 0.5, 0)}
        className={square ? `stroke-ssl-slate/50 ${ease} group-hover:stroke-black/30` : undefined}
        stroke={square ? undefined : border}
      />
    </svg>
  );
}
