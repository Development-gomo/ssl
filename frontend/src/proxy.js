/**
 * Language routing.
 *
 *   /                → rewritten to /sv            (default language, no prefix)
 *   /blog/hello      → rewritten to /sv/blog/hello
 *   /en/blog/hello   → served as-is                 (other languages keep their prefix)
 *   /sv/blog/hello   → 308 redirect to /blog/hello  (one canonical URL)
 *
 * Languages come from WPML (refreshed every 5 minutes in the background),
 * so a language added in WPML starts working without a code change.
 */
import { NextResponse } from "next/server";
import { FALLBACK_LANGUAGES, normalizeLanguages } from "@/lib/languages-config";

const REFRESH_MS = 5 * 60 * 1000;
let current = FALLBACK_LANGUAGES;
let lastRefresh = 0;

function refreshLanguages() {
  const wp = (process.env.WORDPRESS_URL || "").replace(/\/+$/, "");
  if (!wp || Date.now() - lastRefresh < REFRESH_MS) return;
  lastRefresh = Date.now();

  // Fire-and-forget: never slow down the request.
  fetch(`${wp}/wp-json/headless/v1/languages`, { signal: AbortSignal.timeout(4000) })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      const next = data && normalizeLanguages(data);
      if (next?.languages.length) current = next;
    })
    .catch(() => {});
}

export function proxy(request) {
  refreshLanguages();

  const { languages, defaultLanguage } = current;
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split("/")[1] || "";

  // /sv/... → /... (default language has no prefix)
  if (firstSegment === defaultLanguage.slug) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLanguage.slug.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  // /en/... → serve as-is
  if (languages.some((l) => !l.isDefault && l.slug === firstSegment)) {
    return NextResponse.next();
  }

  // Everything else belongs to the default language.
  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLanguage.slug}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip API routes, Next.js internals and files with an extension.
  matcher: ["/((?!api/|_next/|_vercel|.*\\.[\\w]+$).*)"],
};
