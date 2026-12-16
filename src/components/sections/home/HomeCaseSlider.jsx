"use client";
// Two cases side by side (Swiper); square prev/next arrows next to the heading button.
import CaseCard from "@/components/ui/CaseCard";
import CtaButton from "@/components/ui/CtaButton";
import SectionHead from "@/components/ui/SectionHead";
import SquareArrow from "@/components/ui/SquareArrow";
import { useSwiper } from "@/lib/useSwiper";

export default function HomeCaseSlider({ cases, eyebrow, title, button, readMore }) {
  const { ref, prev, next, isStart, isEnd } = useSwiper({ gap: 16, count: cases.length });

  const arrow = (dir, enabled) => (
    <button
      type="button"
      onClick={dir === "prev" ? prev : next}
      disabled={!enabled}
      aria-label={dir === "prev" ? "Previous" : "Next"}
      className={`group flex cursor-pointer rounded p-0 leading-none disabled:cursor-default ${!isStart || !isEnd ? "disabled:opacity-40" : ""}`}
    >
      <SquareArrow direction={dir} />
    </button>
  );

  return (
    <>
      <SectionHead eyebrow={eyebrow} title={title}>
        <CtaButton link={button} />
        {/* Always shown, as in Figma; disabled while everything fits. */}
        <span className="flex gap-2.5">
          {arrow("prev", !isStart)}
          {arrow("next", !isEnd)}
        </span>
      </SectionHead>
      <div
        ref={ref}
        className="swiper mt-14 [--swiper-wrapper-transition-timing-function:var(--ease-ssl)] [&:not(.swiper-initialized)>.swiper-wrapper]:gap-4"
      >
        <div className="swiper-wrapper">
          {cases.map((c, i) => (
            <div key={c.id ?? i} className="swiper-slide flex h-auto w-[88%] md:w-[calc(50%-8px)]">
              <CaseCard item={c} readMore={readMore} className="w-full" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
