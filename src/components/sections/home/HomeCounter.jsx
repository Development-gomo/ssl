// ACF layout: counter_section ("Trusted across borders")
// Fields: eyebrow, title, button, counters (Repeater: label, value, show_plus)
// Shares the light-blue background with markets_section; the globe slides under the cards.
import CtaButton from "@/components/ui/CtaButton";
import SectionHead from "@/components/ui/SectionHead";
import { rows } from "@/lib/content";

export default function HomeCounter({ data }) {
  const { eyebrow, title, button, counters } = data;
  const beforeMarkets = data._next === "markets_section";
  return (
    <section className={`bg-ssl-bg pt-20 lg:pt-[140px] ${beforeMarkets ? "" : "pb-20 lg:pb-[140px]"}`}>
      <div className="web-width">
        {/* QA: 24px eyebrow → title (box gap); 40px title → cards measured to the visible text
            (the title's 52/62 line-height adds 5px below it, so the box gap is 35px). */}
        <SectionHead eyebrow={eyebrow} title={title} titleClass="max-w-[428px] whitespace-pre-line">
          <CtaButton link={button} />
        </SectionHead>
        <ul className="relative z-[2] m-0 mt-[35px] grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {rows(counters).map((c, i) => (
            <li key={i} className="min-h-[201px] rounded-lg bg-white p-5 shadow-soft ring-1 ring-ssl-slate/20 ring-inset md:px-8 md:py-7 lg:h-[201px] lg:pb-0">
              <p className="m-0 text-base leading-5 font-medium text-ssl-slate">{c.label}</p>
              <p className="m-0 mt-4 flex items-start text-[clamp(56px,6.945vw,100px)] leading-[1.22] font-medium">
                {c.value}
                {c.show_plus && (
                  <span className="relative mt-[0.09em] ml-0.5 size-6 shrink-0 before:absolute before:inset-x-0 before:inset-y-[9.5px] before:bg-ssl-blue before:content-[''] after:absolute after:inset-x-[9.5px] after:inset-y-0 after:bg-ssl-blue after:content-['']" aria-label="plus" />
                )}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
