"use client";
// Industry list on the right; the selected one swaps the photo and the glass card.
import { useState } from "react";
import CoverImage from "@/components/ui/CoverImage";
import CtaButton from "@/components/ui/CtaButton";
import Eyebrow from "@/components/ui/Eyebrow";
import MaskIcon from "@/components/ui/MaskIcon";
import RichText from "@/components/ui/RichText";

export default function HomeIndustryTabs({ industries, eyebrow, title, intro, buttonLabel, defaultActive }) {
  const start = Math.min(Math.max((Number(defaultActive) || 1) - 1, 0), industries.length - 1);
  const [active, setActive] = useState(start);
  const current = industries[active];

  return (
    <section className="pt-[70px] pb-20 lg:pb-[140px]">
      <div className="web-width">
        <Eyebrow>{eyebrow}</Eyebrow>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-8">
          <h2 className="m-0 max-w-[758px] text-display text-black">
            <RichText text={title} />
          </h2>
          {intro && <p className="m-0 max-w-[468px] text-base leading-6">{intro}</p>}
        </div>

        <div className="mt-14 grid gap-14 lg:grid-cols-[minmax(0,756fr)_minmax(0,468fr)]">
          <div className="relative min-h-[480px] overflow-hidden rounded-lg md:min-h-[432px]">
            {industries.map((ind, i) => (
              <div key={ind.id ?? i} aria-hidden={i !== active} className={`absolute inset-0 transition-opacity duration-500 ${i === active ? "opacity-100" : "pointer-events-none opacity-0"}`}>
                <CoverImage image={ind.image} sizes="(max-width: 1000px) 100vw, 756px" />
              </div>
            ))}
            <div key={active} className="absolute bottom-6 left-6 flex w-[min(384px,calc(100%-48px))] animate-rise flex-col items-start gap-4 rounded-lg border border-white bg-white/60 p-6 shadow-glass backdrop-blur-[20px]">
              <div className="flex flex-col gap-2">
                <h3 className="m-0 text-2xl leading-8 font-medium">{current.title}</h3>
                {current.description && <p className="m-0 text-sm leading-5">{current.description}</p>}
              </div>
              {current.href && <CtaButton link={current.href} label={buttonLabel} />}
            </div>
          </div>

          <ul className="m-0 list-none p-0" role="tablist" aria-label={eyebrow || "Industries"}>
            {industries.map((ind, i) => {
              const on = i === active;
              return (
                <li key={ind.id ?? i}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(i)}
                    className={`group flex h-[72px] w-full cursor-pointer items-center gap-4 border-b border-ssl-line bg-transparent px-4 text-left text-black ${i === 0 ? "border-t" : ""}`}
                  >
                    <span className={`grid size-10 shrink-0 place-items-center rounded transition-colors ${on ? "bg-ssl-blue text-white" : "bg-ssl-bg text-ssl-blue"}`}>
                      <MaskIcon image={ind.icon} size={24} />
                    </span>
                    <span className={`text-[clamp(18px,1.67vw,24px)] leading-8 font-medium transition-opacity ${on ? "opacity-100" : "opacity-50 group-hover:opacity-80"}`}>
                      {ind.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
