// ACF layout: insights_section
// Fields: eyebrow, title, button, category (Taxonomy → category, Term ID, optional), badge_label
// The 5 latest posts; the 3rd is the tall card. Post field `location` (Text) follows the category.
import { getPosts } from "@/lib/wordpress";
import { getCurrentLanguage, localizePath } from "@/lib/i18n";
import { formatDate, stripHtml } from "@/lib/utils";
import CtaButton from "@/components/ui/CtaButton";
import SectionHead from "@/components/ui/SectionHead";
import InsightCard from "@/components/ui/InsightCard";

export default async function HomeInsights({ data }) {
  const language = await getCurrentLanguage();
  const category = Array.isArray(data.category) ? data.category[0] : (data.category?.term_id ?? data.category);

  const posts =
    (await getPosts({ perPage: 5, categoryId: category || undefined })).posts.map((p) => ({
      id: p.id,
      title: stripHtml(p.title),
      image: p.featuredImage,
      tags: [p.categories[0]?.name, p.acf?.location].filter(Boolean),
      date: formatDate(p.date, language.hreflang),
      href: localizePath(`/blog/${p.slug}`, language),
    }));
  if (!posts.length) return null;

  return (
    <section className="pt-20 pb-[70px] lg:pt-[140px]">
      <div className="web-width">
        <SectionHead eyebrow={data.eyebrow} title={data.title} titleClass="max-w-[682px]">
          <CtaButton link={data.button} />
        </SectionHead>
        <ul className="m-0 mt-14 grid list-none auto-rows-[300px] grid-cols-1 gap-4 p-0 md:grid-cols-2 lg:grid-cols-[413fr_413fr_416fr] lg:gap-x-[19px]">
          {posts.map((p, i) => (
            <InsightCard key={p.id ?? i} post={p} badge={data.badge_label || "News"} tall={i === 2} />
          ))}
        </ul>
      </div>
    </section>
  );
}
