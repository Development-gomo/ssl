"use client";
// Services carousel (Figma "Services carousel (click arrows)"), built with Swiper: exactly 4 cards
// inside the 1280px content column (2 on tablet, 1 on mobile), 19px gap, arrows centred on the
// column edges. Cards outside the window are faded out like in Figma. Hovered card turns blue.
import { useState } from "react";
import CoverImage from "@/components/ui/CoverImage";
import MaskIcon from "@/components/ui/MaskIcon";
import TextLink from "@/components/ui/TextLink";
import CarouselArrow from "@/components/ui/CarouselArrow";
import SmartLink from "@/components/ui/SmartLink";
import { useSwiper } from "@/lib/useSwiper";

export default function HomeServicesCarousel({ services, linkLabel, afterHero, beforeIntro }) {
  const { ref, prev, next, isVisible, index, isStart, isEnd } = useSwiper({ gap: 19, count: services.length });
  const [hovered, setHovered] = useState(null);
  const active = hovered ?? index;

  return (
    <section className={`relative z-[2] ${afterHero ? "-mt-[113px]" : "pt-16"}`} aria-label="Services" aria-roledescription="carousel">
      <div className="web-width">
        {/* The intro section brings its own 140px top padding (Figma: 140px from card to heading). */}
        <div className={`relative pt-6 ${beforeIntro ? "" : "pb-12"}`}>
          {/* Until Swiper has started, the gap is CSS and extra cards are clipped. */}
          <div
            ref={ref}
            onMouseLeave={() => setHovered(null)}
            className="swiper overflow-visible [--swiper-wrapper-transition-timing-function:var(--ease-ssl)] [&:not(.swiper-initialized)]:overflow-x-clip [&:not(.swiper-initialized)>.swiper-wrapper]:gap-[19px]"
          >
            <div className="swiper-wrapper">
              {services.map((s, i) => {
                const visible = isVisible(i);
                const on = i === active;
                const Card = s.href ? SmartLink : "div";
                return (
                  <div key={s.id ?? i} className="swiper-slide h-auto sm:w-[calc((100%-19px)/2)] lg:w-[calc((100%-57px)/4)]">
                    <article
                      aria-hidden={!visible}
                      inert={!visible || undefined}
                      onMouseEnter={() => setHovered(i)}
                      onFocus={() => setHovered(i)}
                      className={`h-[372px] overflow-hidden rounded-lg shadow-card transition-[background-color,color,opacity] duration-300 ${
                        on ? "bg-ssl-blue text-white" : "bg-white text-ssl-text"
                      } ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
                    >
                      {/* The whole card is one real link (no invisible layer on top), so every part can be inspected. */}
                      <Card {...(s.href && { href: s.href })} className="relative flex h-full flex-col items-start justify-end px-6 pt-8 pb-6 text-inherit hover:no-underline">
                        <div className="absolute inset-x-2 top-2 h-[126px] overflow-hidden rounded-md">
                          <CoverImage image={s.image} sizes="(min-width: 1024px) 306px, (min-width: 640px) 50vw, 100vw" />
                        </div>
                        <MaskIcon image={s.icon} height={24} className={`transition-colors duration-300 ${on ? "text-white" : "text-ssl-blue"}`} />
                        <div className="flex flex-col gap-2 py-5">
                          <h3 className="m-0 text-2xl leading-6 font-semibold">
                            {s.title}
                          </h3>
                          {s.description && <p className={`m-0 text-sm leading-5 transition-colors duration-300 ${on ? "text-white" : "text-ssl-grey"}`}>{s.description}</p>}
                        </div>
                        {s.href && <TextLink link={s.href} label={linkLabel} light={on} asText />}
                      </Card>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>

          {!isStart && <CarouselArrow direction="prev" onClick={prev} className="top-[186px] -left-6 max-sm:left-1" />}
          {!isEnd && <CarouselArrow onClick={next} className="top-[186px] -right-6 max-sm:right-1" />}
        </div>
      </div>
    </section>
  );
}
