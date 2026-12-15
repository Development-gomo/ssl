// Figma "Carousel arrow (spin + fill)". Hover runs Default → Spin1 → Spin2 → Filled:
//   ring turns 340° clockwise (2 × 170°, 0.1s linear each, 0.01s apart, so ~0.21s),
//   then the blue fill grows from the centre, the ring goes solid and the arrow turns white
//   (0.12s ease-out). Mouse leave returns everything to Default in 0.2s ease-out.
// Prev is its own variant in Figma (arrow and gradient flipped, same clockwise spin), not a mirror.
const LEAVE = "duration-200 ease-out";
const FILL_IN = "group-hover:duration-[120ms] group-hover:delay-[220ms] group-hover:ease-out";

export default function CarouselArrow({ direction = "next", className = "", ...rest }) {
  const next = direction === "next";
  const gradient = `ssl-carousel-ring-${direction}`;

  return (
    <button
      type="button"
      aria-label={next ? "Next" : "Previous"}
      className={`group absolute z-10 size-12 cursor-pointer rounded-full p-0 leading-none ${className}`}
      {...rest}
    >
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="24" fill="white" />
        {/* Fill: 6px dot (opacity 0) → full 48px circle. */}
        <circle
          className={`origin-center opacity-0 transition-[scale,opacity] [transform-box:fill-box] group-hover:scale-[8] group-hover:opacity-100 ${LEAVE} ${FILL_IN}`}
          cx="24" cy="24" r="3" fill="#2B85BB"
        />
        {/* Gradient ring (Figma: 1.5px inside stroke). */}
        <circle
          className={`origin-center transition-transform [transform-box:fill-box] group-hover:rotate-[340deg] group-hover:duration-[210ms] group-hover:ease-linear ${LEAVE}`}
          cx="24" cy="24" r="23.25" strokeWidth="1.5" stroke={`url(#${gradient})`}
        />
        {/* Filled state: the ring is solid blue. */}
        <circle
          className={`opacity-0 transition-opacity group-hover:opacity-100 ${LEAVE} ${FILL_IN}`}
          cx="24" cy="24" r="23.25" strokeWidth="1.5" stroke="#2B85BB"
        />
        <path
          className={`stroke-ssl-blue transition-[stroke] group-hover:stroke-white ${LEAVE} ${FILL_IN}`}
          d={next ? "M18 24H30M24 30L30 24L24 18" : "M30 24H18M24 18L18 24L24 30"}
          strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        />
        <defs>
          {/* Next: blue on the right fading to the left; Prev: the other way round. */}
          <linearGradient id={gradient} x1={next ? 48 : 0} y1="24" x2={next ? 0 : 48} y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2B85BB" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </button>
  );
}
