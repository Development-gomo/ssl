// Figma "Carousel arrow (spin + fill)": white circle, gradient ring that spins and a blue fill on hover.
export default function CarouselArrow({ direction = "next", className = "", ...rest }) {
  return (
    <button
      type="button"
      aria-label={direction === "next" ? "Next" : "Previous"}
      className={`group absolute z-10 size-12 cursor-pointer rounded-full p-0 leading-none ${direction === "prev" ? "-scale-x-100" : ""} ${className}`}
      {...rest}
    >
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="24" fill="white" />
        <circle className="origin-center opacity-0 transition duration-200 [transform-box:fill-box] group-hover:scale-[8] group-hover:opacity-100 group-hover:delay-200" cx="24" cy="24" r="3" fill="#2B85BB" />
        <circle className="origin-center transition-transform duration-200 [transform-box:fill-box] group-hover:-rotate-170" cx="24" cy="24" r="23.25" strokeWidth="1.5" stroke="url(#ssl-carousel-ring)" />
        <path className="stroke-ssl-blue transition-[stroke] duration-200 group-hover:stroke-white group-hover:delay-200" d="M18 24H30M24 30L30 24L24 18" strokeWidth="1.5" strokeLinecap="round" />
        <defs>
          <linearGradient id="ssl-carousel-ring" x1="48" y1="24" x2="0" y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2B85BB" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </button>
  );
}
