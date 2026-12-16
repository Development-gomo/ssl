// ACF layout: hero_section (inner pages and CPT entries)
// Fields: background_image (empty = featured image), eyebrow, title (empty = page title), intro, button
// Until there is a Figma design for inner pages, this follows the homepage hero's look.
import CoverImage from "@/components/ui/CoverImage";
import CtaButton from "@/components/ui/CtaButton";
import Eyebrow from "@/components/ui/Eyebrow";
import RichText from "@/components/ui/RichText";

export default function InnerHero({ data, entry, isFirst }) {
  const image = data.background_image || entry?.featuredImage;
  const title = data.title || entry?.title;
  return (
    <section data-hero-first={isFirst || undefined} className="relative isolate flex min-h-[520px] items-end text-white">
      <div className="absolute inset-0 -z-10 bg-ssl-navy">
        <CoverImage image={image} priority={isFirst} />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,18,28,0.55)_0%,rgba(6,18,28,0.3)_45%,rgba(6,18,28,0.85)_100%)]" />
      </div>
      <div className="web-width flex flex-col items-start gap-5 pt-40 pb-16">
        <Eyebrow light>{data.eyebrow}</Eyebrow>
        {title && (
          <h1 className="m-0 max-w-[900px] text-display text-white">
            <RichText text={title} />
          </h1>
        )}
        {data.intro && <p className="m-0 max-w-[640px] text-xl leading-7 font-medium">{data.intro}</p>}
        <CtaButton link={data.button} />
      </div>
    </section>
  );
}
