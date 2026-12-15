import Link from "next/link";

/**
 * @param {string} basePath     already-localized path, e.g. "/en/blog"
 * @param {object} labels       dict.pagination
 * @param {object} extraParams  query params to keep (e.g. { q })
 */
export default function Pagination({ basePath, page, totalPages, labels, extraParams = {} }) {
  if (totalPages <= 1) return null;

  const hrefFor = (p) => {
    const params = new URLSearchParams({ ...extraParams, ...(p > 1 ? { page: p } : {}) });
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <nav className="pagination" aria-label={labels.label}>
      {page > 1 ? <Link href={hrefFor(page - 1)}>{labels.newer}</Link> : <span />}
      <span className="muted">
        {labels.pageOf.replace("{page}", page).replace("{total}", totalPages)}
      </span>
      {page < totalPages ? <Link href={hrefFor(page + 1)}>{labels.older}</Link> : <span />}
    </nav>
  );
}
