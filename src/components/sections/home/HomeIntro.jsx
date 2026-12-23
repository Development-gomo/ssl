// ACF layout: intro_section
// Fields: eyebrow, title (*highlight*), lead, text, button
import CtaButton from "@/components/ui/CtaButton";
import Eyebrow from "@/components/ui/Eyebrow";
import RichText from "@/components/ui/RichText";

export default function HomeIntro({ data }) {
  const { eyebrow, title, lead, text, button } = data;
  return (
    <section className={"py-20 lg:py-[140px]"}>
      <div className="web-width">
        <h2 className="m-0 max-w-[932px] text-display text-black">
          <RichText text={title} />
        </h2>
        <div className="mt-[22px] grid gap-6 md:grid-cols-[minmax(160px,1fr)_minmax(0,624px)] xl:grid-cols-[654px_minmax(0,624px)] xl:gap-0">
          <Eyebrow className="self-start md:mt-2.5">{eyebrow}</Eyebrow>
          <div>
            {lead && <p className="m-0 text-xl leading-7 font-semibold">{lead}</p>}
            {/* QA: 22px / 32px measured between the visible text. The line-height adds 4px above and
                below each text line (20/28 and 16/24), so the box gaps are 14px and 28px. */}
            {text && <p className="mt-3.5 mb-0 text-base leading-6">{text}</p>}
            {button && (
              <div className="mt-7">
                <CtaButton link={button} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
