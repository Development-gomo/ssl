"use client";
// Globe with real country borders (WorldGlobe), legend and the glass destination panel.
import { useState } from "react";
import WorldGlobe from "./WorldGlobe";
import SmartLink from "@/components/ui/SmartLink";

const DOT = { road: "bg-ssl-blue", sea: "bg-ssl-sky", liner: "bg-[url(/figma/dot-liner.png)] bg-contain bg-center bg-no-repeat" };

function Dot({ type = "road", size = 10 }) {
  return <span className={`inline-block shrink-0 rounded-full ${DOT[type] || DOT.road}`} style={{ width: size, height: size }} aria-hidden="true" />;
}

export default function HomeMarketsGlobe({ title, destinations, dragLabel, legend, columns, afterCounter }) {
  // Destination under the pointer, in the list or on the globe: { id, from: "list" | "globe" }.
  const [active, setActive] = useState(null);
  const onActive = (id, from) => setActive(id == null ? null : { id, from });
  const onGlobe = new Set(destinations.map((d) => d.id));

  return (
    <section className={`relative bg-ssl-bg pb-20 lg:pb-[140px] ${afterCounter ? "lg:-mt-[201px]" : ""}`}>
      {/* Stage = the 1440px Figma frame: max 1440px, centred, scales down below that.
          Legend at 677/1440 and panel at 730/1440 of the frame width (capped at 677px: a % padding
          is measured on the full window width, which would push the panel down on wide screens). */}
      <div className="relative mx-auto max-w-[1440px] pt-[min(47.0139%,677px)]">
        <div className="absolute inset-x-0 top-0 aspect-[1440/1229] [clip-path:inset(0_-100vw)]">
          <WorldGlobe destinations={destinations} active={active} onActive={onActive} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/glow-1.svg" alt="" aria-hidden="true" className="pointer-events-none absolute top-[53.7%] left-[22.92%] h-[30.92%] w-[41.67%] max-w-none" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/glow-2.svg" alt="" aria-hidden="true" className="pointer-events-none absolute top-[51.26%] left-[47.92%] h-[29.29%] w-[37.5%] max-w-none" />
        </div>

        <div className="web-width pointer-events-none relative flex flex-col items-start gap-4 md:h-[37px] md:flex-row md:items-center md:justify-between">
          {dragLabel && (
            <p className="m-0 ml-2 inline-flex items-center gap-0.5 text-xs font-medium tracking-[0.06em] text-ssl-slate uppercase">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma/drag-left.svg" alt="" width="13" height="10" className="rotate-90" />
              {dragLabel}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma/drag-right.svg" alt="" width="13" height="10" className="-rotate-90" />
            </p>
          )}
          {legend.length > 0 && (
            <ul className="m-0 flex list-none flex-wrap gap-7 rounded-md border-[0.5px] border-white bg-white/30 py-2.5 pr-[18px] pl-6 leading-[17px] backdrop-blur-sm md:h-[37px]">
              {legend.map(([type, label]) => (
                <li key={type} className="flex items-center gap-2 text-sm font-medium text-ssl-ink">
                  <Dot type={type} size={12} />
                  {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="web-width relative mt-4">
          <div className="rounded-[20px] bg-white/50 px-6 py-7 shadow-glass ring-[1.5px] ring-white ring-inset backdrop-blur-[20px] md:px-12 md:pt-11 md:pb-12">
            {title && <h2 className="m-0 text-display text-black">{title}</h2>}
            {/* Figma: 4 columns on a 300px step with no gap; the last column (Africa / Americas)
                never gets narrower than its longest name, so "Caribbean & Central America" stays on one line. */}
            <div className="mt-[34px] grid grid-cols-1 gap-6 gap-y-8 md:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(max-content,1fr)] lg:gap-x-0">
              {columns.map((col, ci) => (
                <div key={ci}>
                  {col.map((group, gi) => (
                    <div key={gi} className={gi > 0 ? "mt-[36px]" : ""}>
                      <p className={`m-0 mb-3.5 text-xs leading-[15px] font-semibold tracking-[0.1em] text-ssl-blue uppercase ${group.heading ? "" : "max-md:hidden"}`}>
                        {group.heading || " "}
                      </p>
                      <ul className={`m-0 flex list-none flex-col gap-3.5 p-0 ${group.heading ? "" : "max-md:-mt-[14px]"}`}>
                        {group.items.map((d, di) => (
                          <li
                            key={d.id ?? di}
                            // w-fit: only the dot + name react to hover, not the empty rest of the column.
                            // Hover turns the globe and opens the name pill; a click opens the destination page.
                            className="w-fit text-[17px] leading-[21px] text-ssl-ink"
                            {...(onGlobe.has(d.id) && {
                              onMouseEnter: () => onActive(d.id, "list"),
                              onMouseLeave: () => onActive(null, "list"),
                            })}
                          >
                            {d.link ? (
                              <SmartLink {...d.link} className="flex items-center gap-2.5 text-inherit transition-colors duration-200 hover:text-ssl-blue hover:no-underline">
                                <Dot type={d.type} size={d.type === "liner" ? 11 : 10} />
                                {d.name}
                              </SmartLink>
                            ) : (
                              <span className="flex cursor-default items-center gap-2.5">
                                <Dot type={d.type} size={d.type === "liner" ? 11 : 10} />
                                {d.name}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
