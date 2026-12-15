/**
 * Catch-all route for WordPress Pages, including nested pages such as
 * /om-oss/team (sv) or /en/about/team (en).
 */
import { Suspense } from "react";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import WpContent from "@/components/WpContent";
import PageBuilder, { hasBuilder } from "@/components/major/PageBuilder";
import { PAGE_BUILDER_FIELD } from "@/lib/cpt";
import { Alternates } from "@/components/I18nProvider";
import { getCurrentLanguage, getLanguages, localizePath } from "@/lib/i18n";
import { getAllPagePaths, getAlternatePaths, getPageByPath, getPostBySlug } from "@/lib/wordpress";
import { buildMetadata, stripHtml } from "@/lib/utils";

export async function generateStaticParams() {
  try {
    const paths = await getAllPagePaths(); // for the current [lang]
    if (paths.length) return paths.map((uri) => ({ uri }));
  } catch (error) {
    console.warn("[pages] Could not prerender pages:", error.message);
  }
  return [{ uri: ["__placeholder__"] }];
}

export async function generateMetadata({ params }) {
  const { uri } = await params;
  const [page, { languages }] = await Promise.all([getPageByPath(uri), getLanguages()]);
  return buildMetadata(page, await getAlternatePaths(page), languages);
}

async function WpPage({ params }) {
  const { uri } = await params;
  const page = await getPageByPath(uri);

  if (!page) {
    // WordPress post permalinks (/%postname%/) → /blog/<slug> on the frontend.
    if (uri.length === 1 && (await getPostBySlug(uri[0]))) {
      permanentRedirect(localizePath(`/blog/${uri[0]}`, await getCurrentLanguage()));
    }
    notFound();
  }

  const alternates = await getAlternatePaths(page);

  // Pages built with the ACF "page_builder" Flexible Content field.
  const builder = page.acf?.[PAGE_BUILDER_FIELD];
  if (hasBuilder(builder)) {
    return (
      <>
        <Alternates paths={alternates} />
        <PageBuilder sections={builder} entry={page} />
      </>
    );
  }

  return (
    <article className="single">
      <Alternates paths={alternates} />
      <h1>{stripHtml(page.title)}</h1>
      {page.featuredImage && (
        <Image
          className="featured-image"
          src={page.featuredImage.url}
          alt={page.featuredImage.alt}
          width={page.featuredImage.width}
          height={page.featuredImage.height}
          sizes="(max-width: 800px) 100vw, 800px"
          preload
        />
      )}
      <WpContent html={page.content} />
    </article>
  );
}

export default function Page({ params }) {
  return (
    <Suspense fallback={<p className="muted">…</p>}>
      <WpPage params={params} />
    </Suspense>
  );
}
