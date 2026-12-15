"use client";
// Blue panel: "I need help with [service ▾]" → the matching specialists.
import { useState } from "react";
import CtaButton from "@/components/ui/CtaButton";
import Dropdown from "@/components/ui/Dropdown";
import SmartLink from "@/components/ui/SmartLink";
import SquareArrow from "@/components/ui/SquareArrow";
import { Dot } from "@/components/ui/TagLine";
import { linkProps } from "@/lib/content";

export default function HomeContactPanel({ topics, panelTitle, selectLabel, footerText, button }) {
  const [topic, setTopic] = useState(0);
  const contacts = topics[topic]?.contacts || [];

  return (
    <div className="flex w-full max-w-[560px] shrink-0 flex-col gap-6 rounded-lg bg-ssl-blue px-6 py-7 md:p-10 lg:min-h-[528px] lg:w-[420px] xl:w-[479px]">
      {panelTitle && <h3 className="m-0 text-[32px] leading-[44px] font-medium tracking-[-0.013em]">{panelTitle}</h3>}

      {topics.length > 0 && <Dropdown label={selectLabel} options={topics.map((t) => t.label)} value={topic} onChange={setTopic} />}

      {/* Room for 3 contacts (Figma: 3 × 78px) so the panel — and the heading next to it — keep
          their position when a service has fewer contacts. */}
      <ul className="m-0 min-h-[234px] list-none p-0" aria-live="polite">
        {contacts.map((c, i) => {
          const props = linkProps(c.link);
          const Row = props ? SmartLink : "div";
          return (
            <li key={`${topic}-${c.id ?? i}`}>
              <Row {...(props || {})} className="group flex h-[78px] items-center justify-between gap-4 border-b border-white/10 text-white hover:no-underline">
                <span className="flex flex-col gap-1">
                  <span className="text-base leading-6 font-medium">{c.name}</span>
                  <span className="flex flex-wrap text-sm leading-[18px] opacity-50">
                    {[c.role, c.location].filter(Boolean).map((m, j) => (
                      <span key={j} className="inline-flex items-center">
                        {j > 0 && <Dot />}
                        {m}
                      </span>
                    ))}
                  </span>
                </span>
                <SquareArrow size={40} />
              </Row>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        {footerText && <p className="m-0 min-w-0 text-sm leading-6 whitespace-nowrap opacity-70">{footerText}</p>}
        <CtaButton link={button} variant="secondary" />
      </div>
    </div>
  );
}
