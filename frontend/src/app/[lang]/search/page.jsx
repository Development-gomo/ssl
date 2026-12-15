import { Suspense } from "react";
import PostGrid from "@/components/PostGrid";
import Pagination from "@/components/Pagination";
import SearchForm from "@/components/SearchForm";
import { getCurrentLanguage, getDictionary, localizePath, t } from "@/lib/i18n";
import { getPosts } from "@/lib/wordpress";

export async function generateMetadata() {
  const dict = await getDictionary(await getCurrentLanguage());
  return { title: dict.search.title, robots: { index: false } };
}

async function Results({ searchParams, language, dict }) {
  const { q = "", page: pageParam } = await searchParams;
  const query = String(q).trim();
  const action = localizePath("/search", language);

  if (!query) {
    return (
      <>
        <SearchForm action={action} labels={dict.search} />
        <p className="muted">{dict.search.prompt}</p>
      </>
    );
  }

  const page = Math.max(1, Number(pageParam) || 1);
  const { posts, total, totalPages } = await getPosts({ page, search: query });

  return (
    <>
      <SearchForm action={action} labels={dict.search} defaultValue={query} />
      <p className="muted">
        {t(total === 1 ? dict.search.oneResult : dict.search.results, { count: total, query })}
      </p>
      <PostGrid posts={posts} language={language} emptyText={dict.blog.noPosts} />
      <Pagination
        basePath={action}
        page={page}
        totalPages={totalPages}
        labels={dict.pagination}
        extraParams={{ q: query }}
      />
    </>
  );
}

export default async function SearchPage({ searchParams }) {
  const language = await getCurrentLanguage();
  const dict = await getDictionary(language);

  return (
    <>
      <h1>{dict.search.title}</h1>
      <Suspense fallback={<p className="muted">…</p>}>
        <Results searchParams={searchParams} language={language} dict={dict} />
      </Suspense>
    </>
  );
}
