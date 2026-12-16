"use client";
// Services carousel (Figma "Services carousel (click arrows)"): exactly 4 cards inside the
// content column (web-width) (2 on tablet, 1 on mobile), 19px gap, arrows centred on the column
// edges. Cards outside the window are faded out like in Figma. Hovered card turns blue.
import { useEffect, useRef, useState } from "react";
import CoverImage from "@/components/ui/CoverImage";
import MaskIcon from "@/components/ui/MaskIcon";
import TextLink from "@/components/ui/TextLink";
import CarouselArrow from "@/components/ui/CarouselArrow";
import SmartLink from "@/components/ui/SmartLink";

const GAP = 19;

/** Cards per view by viewport width (matches Tailwind sm / lg). */
function usePerView() {
  const [perView, setPerView] = useState(4);
  useEffect(() => {
    const lg = window.matchMedia("(min-width: 64rem)");
    const sm = window.matchMedia("(min-width: 40rem)");
    const update = () => setPerView(lg.matches ? 4 : sm.matches ? 2 : 1);
    update();
    lg.addEventListener("change", update);
    sm.addEventListener("change", update);
    return () => {
      lg.removeEventListener("change", update);
      sm.removeEventListener("change", update);
    };
  }, []);
  return perView;
}

export default function HomeServicesCarousel({ services, linkLabel, afterHero }) {
  const perView = usePerView();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(null);
  const swipe = useRef(null);

  const maxIndex = Math.max(0, services.length - perView);
  const start = Math.min(index, maxIndex);
  const active = hovered ?? start;
  const go = (dir) => setIndex(Math.max(0, Math.min(maxIndex, start + dir)));

  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse") swipe.current = e.clientX;
  };
  const onPointerUp = (e) => {
    if (swipe.current === null) return;
    const dx = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  return (
    <section className={`relative z-[2] ${afterHero ? "-mt-[113px]" : "pt-16"}`} aria-label="Services" aria-roledescription="carousel">
      <div className="web-width">
        <div className="relative pt-6 pb-12">
          <div
            className="flex touch-pan-y transition-transform duration-500 ease-ssl"
            style={{ gap: GAP, transform: `translateX(calc(${-start} * ((100% + ${GAP}px) / ${perView})))` }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipe.current = null)}
            onMouseLeave={() => setHovered(null)}
          >
            {services.map((s, i) => {
              const visible = i >= start && i < start + perView;
              const on = i === active;
              return (
                <article
                  key={s.id ?? i}
                  aria-hidden={!visible}
                  inert={!visible || undefined}
                  onMouseEnter={() => setHovered(i)}
                  onFocus={() => setHovered(i)}
                  className={`relative flex h-[372px] shrink-0 flex-col items-start justify-end overflow-hidden rounded-lg px-6 pt-8 pb-6 shadow-card transition-[background-color,color,opacity] duration-300 ${
                    on ? "bg-ssl-blue text-white" : "bg-white text-ssl-text"
                  } ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
                  style={{ width: `calc((100% - ${(perView - 1) * GAP}px) / ${perView})` }}
                >
                  <div className="absolute inset-x-2 top-2 h-[126px] overflow-hidden rounded-md">
                    <CoverImage image={s.image} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
                  </div>
                  <MaskIcon image={s.icon} height={24} className={`transition-colors duration-300 ${on ? "text-white" : "text-ssl-blue"}`} />
                  <div className="flex flex-col gap-2 py-5">
                    <h3 className="m-0 text-2xl leading-6 font-semibold">
                      {s.href ? (
                        <SmartLink href={s.href} className="text-inherit after:absolute after:inset-0 after:z-[1] hover:no-underline">
                          {s.title}
                        </SmartLink>
                      ) : (
                        s.title
                      )}
                    </h3>
                    {s.description && <p className={`m-0 text-sm leading-5 transition-colors duration-300 ${on ? "text-white" : "text-ssl-grey"}`}>{s.description}</p>}
                  </div>
                  {s.href && <TextLink link={s.href} label={linkLabel} light={on} className="relative z-[2]" />}
                </article>
              );
            })}
          </div>

          {start > 0 && <CarouselArrow direction="prev" onClick={() => go(-1)} className="top-[186px] -left-6 max-sm:left-1" />}
          {start < maxIndex && <CarouselArrow onClick={() => go(1)} className="top-[186px] -right-6 max-sm:right-1" />}
        </div>
      </div>
    </section>
  );
}
