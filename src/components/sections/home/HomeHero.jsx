// ACF layout: home_hero
// Fields: background_video (File, optional), background_image (also the video's poster/fallback),
//         title, title_alt, intro, button, scroll_label
import CtaButton from "@/components/ui/CtaButton";
import CoverImage from "@/components/ui/CoverImage";
import { toImage } from "@/lib/content";

// Figma "Hero headline (letter reveal)": every letter is its own clip window, and all letters
// wipe at the same time (timings in globals.css: --animate-hero-a / --animate-hero-b).
function Letters({ text, anim }) {
  return Array.from(text).map((ch, i) =>
    ch.trim() === "" ? (
      <span key={i} className="inline-block">{"\u00A0"}</span>
    ) : (
      <span key={i} className={`inline-block ${anim}`}>
        {ch}
      </span>
    )
  );
}

export default function HomeHero({ data, isFirst }) {
  const { background_video, background_image, title = "", title_alt, intro, button, scroll_label } = data;
  const video = background_video?.url ? background_video : null;
  const poster = toImage(background_image);
  const titleCls = "m-0 text-[9.2vw] leading-[0.9] font-semibold tracking-[-0.03em] whitespace-nowrap text-white/90 md:text-[clamp(56px,10.94vw,157.55px)]";

  return (
    <section data-hero-first={isFirst || undefined} className="relative isolate min-h-[680px] overflow-x-clip text-white md:min-h-[720px] lg:min-h-[820px]">
      <div className="absolute inset-0 -z-10">
        {/* Image first: shown while the video loads, when there is no video, and with reduced motion. */}
        <CoverImage image={background_image} priority={isFirst} />
        {video && (
          <video
            className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={poster?.url}
            aria-hidden="true"
          >
            <source src={video.url} type={video.mime_type || "video/mp4"} />
          </video>
        )}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,18,28,0.55)_0%,rgba(6,18,28,0.2)_45%,rgba(6,18,28,0.85)_100%)]" />
      </div>

      <div className="web-width pt-40 lg:pt-[180px]">
        {title_alt ? (
          <h1 className={`${titleCls} relative h-[1.155em]`} aria-label={`${title} – ${title_alt}`}>
            <span className="absolute top-0 left-0 flex" aria-hidden="true">
              <Letters text={title} anim="animate-hero-a" />
            </span>
            <span className="absolute top-0 left-0 flex" aria-hidden="true">
              <Letters text={title_alt} anim="animate-hero-b" />
            </span>
          </h1>
        ) : (
          <h1 className={titleCls}>{title}</h1>
        )}

        <div className="mt-4 max-w-[605px] lg:-mt-6 lg:ml-[646px]">
          {intro && <p className="m-0 mb-6 text-xl leading-7 font-medium">{intro}</p>}
          <CtaButton link={button} />
        </div>
      </div>

      {/* Figma: 672px from the top. On short or zoomed windows it moves up to stay in view
          (never above 560px, so it can't cover the button). */}
      {scroll_label && (
        <a href="#after-hero" className="absolute bottom-[114px] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-xs leading-[15px] font-semibold lg:top-[clamp(560px,calc(100svh_-_56px),672px)] lg:bottom-auto tracking-[0.06em] text-ssl-slate hover:no-underline">
          <span>{scroll_label}</span>
          <svg className="animate-nudge" width="17" height="14" viewBox="0 0 17.0001 13.5" fill="none" aria-hidden="true">
            <path d="M8.50004 12.5L1.00004 1.00001C8.00004 7.50001 13.5 3.66668 16 1.00001L8.50004 12.5Z" fill="#7899AC" fillOpacity="0.7" stroke="#7899AC" strokeOpacity="0.7" strokeLinejoin="round" />
          </svg>
        </a>
      )}
      {/* Scroll target = where the content starts (the service cards overlap the hero by 113px). */}
      <span id="after-hero" className="absolute bottom-0 lg:bottom-[113px]" />
    </section>
  );
}
