import { Suspense } from "react";
import { notFound } from "next/navigation";
import PostGrid from "@/components/PostGrid";
import Pagination from "@/components/Pagination";
import { getCurrentLanguage, getDictionary, localizePath } from "@/lib/i18n";
import { getCategories, getCategoryBySlug, getPosts } from "@/lib/wordpress";
import { stripHtml } from "@/lib/utils";

export async function generateStaticParams() {
  try {
    const categories = await getCategories();
    if (categories.length) return categories.map((c) => ({ slug: c.slug }));
  } catch (error) {
    console.warn("[category] Could not prerender categories:", error.message);
  }
  return [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return category ? { title: category.name, description: stripHtml(category.description) } : {};
}

async function CategoryPosts({ params, searchParams }) {
  const [{ slug }, { page: pageParam }] = await Promise.all([params, searchParams]);
  const language = await getCurrentLanguage();
  const [category, dict] = await Promise.all([getCategoryBySlug(slug), getDictionary(language)]);
  if (!category) notFound();

  const page = Math.max(1, Number(pageParam) || 1);
  const { posts, totalPages } = await getPosts({ page, categoryId: category.id });

  return (
    <>
      <h1>{category.name}</h1>
      {category.description && <p className="lead">{stripHtml(category.description)}</p>}
      <PostGrid posts={posts} language={language} emptyText={dict.blog.noPosts} />
      <Pagination
        basePath={localizePath(`/category/${slug}`, language)}
        page={page}
        totalPages={totalPages}
        labels={dict.pagination}
      />
    </>
  );
}

export default function CategoryPage(props) {
  return (
    <Suspense fallback={<p className="muted">…</p>}>
      <CategoryPosts {...props} />
    </Suspense>
  );
}
