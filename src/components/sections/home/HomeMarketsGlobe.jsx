"use client";
// Globe with real country borders (WorldGlobe), legend and the glass destination panel.
import WorldGlobe from "./WorldGlobe";

const DOT = { road: "bg-ssl-blue", sea: "bg-ssl-sky", liner: "bg-[url(/figma/dot-liner.png)] bg-contain bg-center bg-no-repeat" };

function Dot({ type = "road", size = 10 }) {
  return <span className={`inline-block shrink-0 rounded-full ${DOT[type] || DOT.road}`} style={{ width: size, height: size }} aria-hidden="true" />;
}

export default function HomeMarketsGlobe({ title, destinations, dragLabel, legend, columns, afterCounter }) {

  return (
    <section className={`relative bg-ssl-bg pb-20 lg:pb-[140px] ${afterCounter ? "lg:-mt-[201px]" : ""}`}>
      {/* Stage = the 1440px Figma frame: max 1440px, centred, scales down below that.
          Legend at 677/1440 and panel at 730/1440 of the frame width. */}
      <div className="relative mx-auto max-w-[1440px] pt-[47.0139%]">
        <div className="absolute inset-x-0 top-0 aspect-[1440/1229] [clip-path:inset(0_-100vw)]">
          <WorldGlobe destinations={destinations} />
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
          <div className="rounded-[20px] border-[1.5px] border-white bg-white/50 px-6 py-7 shadow-glass backdrop-blur-[20px] md:px-[46px] md:pt-[42px] md:pb-12">
            {title && <h2 className="m-0 text-display text-black">{title}</h2>}
            <div className="mt-[34px] grid grid-cols-1 gap-6 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
              {columns.map((col, ci) => (
                <div key={ci}>
                  {col.map((group, gi) => (
                    <div key={gi} className={gi > 0 ? "mt-[36px]" : ""}>
                      <p className={`m-0 mb-3.5 text-xs leading-[15px] font-semibold tracking-[0.1em] text-ssl-blue uppercase ${group.heading ? "" : "max-md:hidden"}`}>
                        {group.heading || " "}
                      </p>
                      <ul className={`m-0 flex list-none flex-col gap-3.5 p-0 ${group.heading ? "" : "max-md:-mt-[14px]"}`}>
                        {group.items.map((d, di) => (
                          <li key={d.id ?? di} className="flex items-center gap-2.5 text-[17px] leading-[21px] text-ssl-ink">
                            <Dot type={d.type} size={d.type === "liner" ? 11 : 10} />
                            {d.name}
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
