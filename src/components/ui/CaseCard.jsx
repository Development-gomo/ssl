// Customer case card (Figma "Frame 51/52"): photo, tags, title, key figure, "Read full case".
import CoverImage from "./CoverImage";
import TagLine from "./TagLine";
import CtaButton from "./CtaButton";

export default function CaseCard({ item, readMore = "Read full case", className = "" }) {
  return (
    <article className={`group/card relative isolate flex min-h-[460px] flex-col overflow-hidden rounded-lg px-6 pt-7 pb-5 text-white lg:min-h-[500px] lg:px-10 lg:pt-10 lg:pb-6 ${className}`}>
      <CoverImage image={item.image} sizes="(max-width: 900px) 100vw, 632px" className="-z-20 transition-transform duration-600 group-hover/card:scale-[1.04]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(185.8deg,rgba(20,26,32,0.25)_15.92%,rgba(20,26,32,0.75)_76.83%)]" />
      <TagLine tags={item.tags} />
      <h3 className="mt-auto mb-0 max-w-[424px] text-[clamp(24px,2.223vw,32px)] leading-[1.3125] font-semibold whitespace-pre-line">{item.title}</h3>
      <div className="mt-6 flex flex-col items-start gap-4 border-t border-white/30 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 flex flex-wrap items-baseline gap-x-1 gap-y-1 font-medium">
          {item.stat_value && <strong className="text-4xl leading-[44px] font-medium">{item.stat_value}</strong>}
          {item.stat_label && <span className="text-base leading-6">{item.stat_label}</span>}
        </p>
        {item.href && <CtaButton link={item.href} label={readMore} variant="secondary" />}
      </div>
    </article>
  );
}
