import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import WpContent from "@/components/WpContent";
import { Alternates } from "@/components/I18nProvider";
import { getCurrentLanguage, getDictionary, getLanguages, localizePath } from "@/lib/i18n";
import { getAllPostSlugs, getAlternatePaths, getPostBySlug } from "@/lib/wordpress";
import { buildMetadata, formatDate, stripHtml } from "@/lib/utils";

export async function generateStaticParams() {
  try {
    const slugs = await getAllPostSlugs(); // for the current [lang]
    if (slugs.length) return slugs.map((slug) => ({ slug }));
  } catch (error) {
    console.warn("[blog] Could not prerender posts:", error.message);
  }
  // Cache Components needs at least one param; other slugs render on demand.
  return [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [post, { languages }] = await Promise.all([getPostBySlug(slug), getLanguages()]);
  return buildMetadata(post, await getAlternatePaths(post), languages);
}

async function Post({ params }) {
  const { slug } = await params;
  const language = await getCurrentLanguage();
  const [post, dict] = await Promise.all([getPostBySlug(slug), getDictionary(language)]);
  if (!post) notFound();

  const alternates = await getAlternatePaths(post);

  return (
    <article className="single">
      <Alternates paths={alternates} />

      <header className="single-header">
        <div className="pill-row">
          {post.categories.map((cat) => (
            <Link key={cat.id} href={localizePath(`/category/${cat.slug}`, language)} className="pill">
              {cat.name}
            </Link>
          ))}
        </div>
        <h1>{stripHtml(post.title)}</h1>
        <p className="meta">
          <time dateTime={post.date}>{formatDate(post.date, language.hreflang)}</time>
          {post.author && (
            <>
              {" "}
              · {dict.blog.by} {post.author.name}
            </>
          )}
        </p>
      </header>

      {post.featuredImage && (
        <Image
          className="featured-image"
          src={post.featuredImage.url}
          alt={post.featuredImage.alt}
          width={post.featuredImage.width}
          height={post.featuredImage.height}
          sizes="(max-width: 800px) 100vw, 800px"
          preload
        />
      )}

      <WpContent html={post.content} />

      {post.tags.length > 0 && (
        <footer className="pill-row">
          {post.tags.map((tag) => (
            <span key={tag.id} className="pill">
              #{tag.name}
            </span>
          ))}
        </footer>
      )}

      <p>
        <Link href={localizePath("/blog", language)}>{dict.blog.backToBlog}</Link>
      </p>
    </article>
  );
}

export default function PostPage({ params }) {
  return (
    <Suspense fallback={<p className="muted">…</p>}>
      <Post params={params} />
    </Suspense>
  );
}
