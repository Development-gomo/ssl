import Link from "next/link";
import PostGrid from "@/components/PostGrid";
import WpContent from "@/components/WpContent";
import PageBuilder, { hasBuilder } from "@/components/major/PageBuilder";
import { PAGE_BUILDER_FIELD } from "@/lib/cpt";
import { getCurrentLanguage, getDictionary, getLanguages, localizePath } from "@/lib/i18n";
import { getFrontPage, getPosts, getSiteInfo } from "@/lib/wordpress";
import { buildAlternates, buildMetadata, stripHtml } from "@/lib/utils";

async function homeAlternates() {
  const { languages } = await getLanguages();
  const paths = Object.fromEntries(languages.map((l) => [l.slug, localizePath("/", l)]));
  return { paths, languages };
}

export async function generateMetadata() {
  const [front, { paths, languages }] = await Promise.all([getFrontPage(), homeAlternates()]);
  if (front) return buildMetadata(front, paths, languages);
  return { alternates: buildAlternates(paths, languages) };
}

export default async function HomePage() {
  const language = await getCurrentLanguage();
  const [site, front, { posts }, dict] = await Promise.all([
    getSiteInfo(),
    getFrontPage(),
    getPosts({ perPage: 6 }),
    getDictionary(language),
  ]);

  // Homepage built with the ACF "page_builder" Flexible Content field.
  const builder = front?.acf?.[PAGE_BUILDER_FIELD];
  if (hasBuilder(builder)) return <PageBuilder sections={builder} entry={front} />;

  return (
    <>
      <section className="hero">
        <h1>{stripHtml(front?.title || site.name)}</h1>
        {site.description && <p className="lead">{stripHtml(site.description)}</p>}
      </section>

      {/* Content of the page set as "Homepage" in Settings → Reading (per language). */}
      {front?.content && <WpContent html={front.content} className="front-page" />}

      <section className="latest-posts">
        <div className="section-head">
          <h2>{dict.home.latestPosts}</h2>
          <Link href={localizePath("/blog", language)}>{dict.home.viewAll}</Link>
        </div>
        <PostGrid posts={posts} language={language} emptyText={dict.blog.noPosts} />
      </section>
    </>
  );
}
