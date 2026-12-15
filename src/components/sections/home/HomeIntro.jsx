// ACF layout: intro_section
// Fields: eyebrow, title (*highlight*), lead, text, button
import CtaButton from "@/components/ui/CtaButton";
import Eyebrow from "@/components/ui/Eyebrow";
import RichText from "@/components/ui/RichText";

export default function HomeIntro({ data }) {
  const { eyebrow, title, lead, text, button } = data;
  return (
    <section className={`pb-20 lg:pb-[140px] ${data._prev === "services_section" ? "pt-12 lg:pt-[92px]" : "pt-20 lg:pt-[140px]"}`}>
      <div className="web-width">
        <h2 className="m-0 max-w-[932px] text-display text-black">
          <RichText text={title} />
        </h2>
        <div className="mt-[22px] grid gap-6 md:grid-cols-[minmax(160px,1fr)_minmax(0,624px)] xl:grid-cols-[654px_minmax(0,624px)] xl:gap-0">
          <Eyebrow className="self-start md:mt-2.5">{eyebrow}</Eyebrow>
          <div>
            {lead && <p className="m-0 text-xl leading-7 font-semibold">{lead}</p>}
            {text && <p className="mt-[22px] mb-0 text-base leading-6 lg:mt-[21px]">{text}</p>}
            {button && (
              <div className="mt-8 lg:mt-[31px]">
                <CtaButton link={button} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
