"use client";
// Two cases side by side, scrollable; square prev/next arrows next to the heading button.
import { useCallback, useEffect, useRef, useState } from "react";
import CaseCard from "@/components/ui/CaseCard";
import CtaButton from "@/components/ui/CtaButton";
import SectionHead from "@/components/ui/SectionHead";
import SquareArrow from "@/components/ui/SquareArrow";

export default function HomeCaseSlider({ cases, eyebrow, title, button, readMore }) {
  const track = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update, cases.length]);

  const scroll = (dir) => {
    const el = track.current;
    const card = el?.firstElementChild;
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 16), behavior: "smooth" });
  };

  const arrow = (dir, enabled) => (
    <button
      type="button"
      onClick={() => scroll(dir === "prev" ? -1 : 1)}
      disabled={!enabled}
      aria-label={dir === "prev" ? "Previous" : "Next"}
      className={`group flex cursor-pointer rounded p-0 leading-none disabled:cursor-default ${canPrev || canNext ? "disabled:opacity-40" : ""}`}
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
          {arrow("prev", canPrev)}
          {arrow("next", canNext)}
        </span>
      </SectionHead>
      <div ref={track} onScroll={update} className="no-scrollbar mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto">
        {cases.map((c, i) => (
          <CaseCard key={c.id ?? i} item={c} readMore={readMore} className="shrink-0 basis-[88%] snap-start md:basis-[calc(50%-8px)]" />
        ))}
      </div>
    </>
  );
}
