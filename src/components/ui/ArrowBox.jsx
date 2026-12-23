// White square with an arrow that slides through when a parent `.group` is hovered.
// - Button arrows (Figma "Frame 70" in Primary_CTA / Secondary_CTA): colours stay, arrow slides.
// - `square` (Figma "Square_CTA"): on hover the square turns black and the arrow white.
//
// Figma geometry (Square_CTA 48px: arrow 12px at x 18, waiting arrow at x -13.6): the next arrow
// waits just outside the left edge (GAP from it), so it is visible from the first frame and both
// arrows travel the same short distance (48px box: 31.6px) — not a whole box width.
// Figma prototype: Smart Animate, Ease Out Back. Duration: slower than Figma's 0.3 s, as asked
// in QA (Dec 2026), so the arrow entering the box is clearly visible.
// `arrow` = arrow width in px (square arrows are 12px).

const DURATION = "duration-500";
const GAP = 1.6 / 48; // gap between the waiting arrow and the box edge, per px of box size

export default function ArrowBox({ size = 32, stroke = "#2B85BB", border = "white", radius = 2, strokeWidth = 1.5, square = false, arrow }) {
  const s = size;
  const c = s / 2;
  const a = (arrow ?? (10 / 32) * s) / 2;
  const shift = c + a + GAP * s; // from the centre to just past the right edge
  const colour = `transition-[fill,stroke] ${DURATION} ease-back`;
  return (
    <svg className="block shrink-0" width={s} height={s} viewBox={`0 0 ${s} ${s}`} fill="none" aria-hidden="true">
      <rect width={s} height={s} rx={radius} className={square ? `fill-white ${colour} group-hover:fill-black` : undefined} fill={square ? undefined : "white"} />
      <g
        className={`transition-[translate,stroke] ${DURATION} ease-back group-hover:translate-x-(--shift) ${square ? "stroke-black group-hover:stroke-white" : ""}`}
        style={{ "--shift": `${shift}px` }}
        stroke={square ? undefined : stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      >
        <path d={`M${c - a} ${c}H${c + a}M${c} ${c + a}L${c + a} ${c}L${c} ${c - a}`} />
        <path d={`M${c - a - shift} ${c}H${c + a - shift}M${c - shift} ${c + a}L${c + a - shift} ${c}L${c - shift} ${c - a}`} />
      </g>
      <rect
        x="0.5"
        y="0.5"
        width={s - 1}
        height={s - 1}
        rx={Math.max(radius - 0.5, 0)}
        className={square ? `stroke-ssl-slate/50 ${colour} group-hover:stroke-black/30` : undefined}
        stroke={square ? undefined : border}
      />
    </svg>
  );
}
