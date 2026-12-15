import { Suspense } from "react";
import Link from "next/link";
import PostGrid from "@/components/PostGrid";
import Pagination from "@/components/Pagination";
import { getCurrentLanguage, getDictionary, getLanguages, localizePath } from "@/lib/i18n";
import { getCategories, getPosts } from "@/lib/wordpress";
import { buildAlternates } from "@/lib/utils";

export async function generateMetadata() {
  const [language, { languages }] = await Promise.all([getCurrentLanguage(), getLanguages()]);
  const dict = await getDictionary(language);
  const paths = Object.fromEntries(languages.map((l) => [l.slug, localizePath("/blog", l)]));
  return { title: dict.blog.title, alternates: buildAlternates(paths, languages) };
}

async function PostList({ searchParams, language, dict }) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const { posts, totalPages } = await getPosts({ page });

  return (
    <>
      <PostGrid posts={posts} language={language} emptyText={dict.blog.noPosts} />
      <Pagination
        basePath={localizePath("/blog", language)}
        page={page}
        totalPages={totalPages}
        labels={dict.pagination}
      />
    </>
  );
}

async function CategoryList({ language }) {
  const categories = await getCategories();
  if (!categories.length) return null;

  return (
    <div className="pill-row">
      {categories.map((cat) => (
        <Link key={cat.id} href={localizePath(`/category/${cat.slug}`, language)} className="pill">
          {cat.name} <span className="muted">({cat.count})</span>
        </Link>
      ))}
    </div>
  );
}

export default async function BlogPage({ searchParams }) {
  const language = await getCurrentLanguage();
  const dict = await getDictionary(language);

  return (
    <>
      <h1>{dict.blog.title}</h1>
      <CategoryList language={language} />
      <Suspense fallback={<p className="muted">{dict.blog.loading}</p>}>
        <PostList searchParams={searchParams} language={language} dict={dict} />
      </Suspense>
    </>
  );
}
