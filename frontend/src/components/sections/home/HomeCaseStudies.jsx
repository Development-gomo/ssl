// ACF layout: casestudies_section
// Fields: eyebrow, title (*highlight*), button, select_casestudy (Relationship → Customer Case,
//         Post ID; empty = latest 6), read_more_label
import { getCaseCards } from "@/lib/entries";
import HomeCaseSlider from "./HomeCaseSlider";

export default async function HomeCaseStudies({ data }) {
  const cases = await getCaseCards(data.select_casestudy);
  if (!cases.length) return null;
  return (
    <section className="pt-20 pb-[70px] lg:pt-[140px]">
      <div className="web-width">
        <HomeCaseSlider
          cases={cases}
          eyebrow={data.eyebrow}
          title={data.title}
          button={data.button}
          readMore={data.read_more_label || "Read full case"}
        />
      </div>
    </section>
  );
}
