// ACF layout: content_section
// Fields: eyebrow, title, content (WYSIWYG)
import Eyebrow from "@/components/ui/Eyebrow";
import RichText from "@/components/ui/RichText";
import WpContent from "@/components/WpContent";

export default function ContentSection({ data }) {
  return (
    <section className="py-16 lg:py-24">
      <div className="web-width max-w-[calc(860px+2*var(--gutter))]">
        <Eyebrow>{data.eyebrow}</Eyebrow>
        {data.title && (
          <h2 className="mt-6 mb-8 text-display text-black">
            <RichText text={data.title} />
          </h2>
        )}
        {data.content && <WpContent html={data.content} />}
      </div>
    </section>
  );
}
