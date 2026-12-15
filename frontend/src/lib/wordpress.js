/**
 * WordPress REST API data layer (multilingual via WPML).
 *
 * Every function is cached with `'use cache'` and tagged, so pages are
 * served statically and refreshed on demand when WordPress calls
 * /api/revalidate. The current language is read from the [lang] root
 * segment inside each function, so it becomes part of the cache key.
 *
 * Tags: posts | pages | categories | menus | site | languages | forms
 */
import { cacheLife, cacheTag } from "next/cache";
import { WP_API, WP_URL } from "./config";
import { getCurrentLanguage, getLanguages } from "./i18n";
import { localizePath, stripLanguagePrefix } from "./languages-config";
import { CPT } from "./cpt";

if (!WP_URL) {
  console.warn("[wordpress] WORDPRESS_URL is not set. Copy .env.example to .env.local.");
}

/**
 * Low-level fetch helper. Throws on network / HTTP errors so failures are
 * never written into the cache. Returns data: null on 404.
 */
async function wpFetch(path, params = {}) {
  const url = new URL(`${WP_API}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const headers = { Accept: "application/json" };
  if (process.env.WORDPRESS_AUTH_USER && process.env.WORDPRESS_AUTH_PASSWORD) {
    const token = Buffer.from(
      `${process.env.WORDPRESS_AUTH_USER}:${process.env.WORDPRESS_AUTH_PASSWORD}`
    ).toString("base64");
    headers.Authorization = `Basic ${token}`;
  }

  const res = await fetch(url, { headers });

  if (res.status === 404) return { data: null, total: 0, totalPages: 0 };
  if (res.status === 400) {
    // e.g. ?page=99 beyond the last page → rest_post_invalid_page_number
    const body = await res.json().catch(() => ({}));
    if (body.code === "rest_post_invalid_page_number") return { data: [], total: 0, totalPages: 0 };
  }
  if (!res.ok) {
    throw new Error(`WordPress request failed: ${res.status} ${res.statusText} (${url})`);
  }

  return {
    data: await res.json(),
    total: Number(res.headers.get("X-WP-Total") || 0),
    totalPages: Number(res.headers.get("X-WP-TotalPages") || 0),
  };
}

/* ------------------------------------------------------------------ */
/* URL helpers                                                         */
/* ------------------------------------------------------------------ */

function trimSlashes(str) {
  return str.replace(/^\/+|\/+$/g, "");
}

/** Convert a WordPress permalink into a path on the Next.js site. */
function toFrontendPath(link) {
  if (!link) return "/";
  try {
    const url = new URL(link);
    const wpBase = new URL(WP_URL);
    if (url.host !== wpBase.host) return link; // external link
    let path = url.pathname;
    const basePath = wpBase.pathname.replace(/\/+$/, "");
    if (basePath && path.startsWith(basePath)) path = path.slice(basePath.length);
    return path || "/";
  } catch {
    return link;
  }
}

/**
 * ACF Link fields ({url,title,target}) hold absolute WordPress URLs: rewrite them,
 * anywhere in an ACF value, to frontend paths. Media URLs are left alone.
 */
export function rewriteAcfLinks(value) {
  if (Array.isArray(value)) return value.map(rewriteAcfLinks);
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [key, v] of Object.entries(value)) out[key] = rewriteAcfLinks(v);
  if (typeof value.url === "string" && "title" in value && "target" in value && !value.url.includes("/wp-content/")) {
    out.url = toFrontendPath(value.url).replace(/(.)\/+$/, "$1");
  }
  return out;
}

/** Rewrite absolute links that point at WordPress so they stay on the frontend. */
export function rewriteContentLinks(html) {
  if (!html || !WP_URL) return html;
  const escaped = WP_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Only rewrite <a href>; media keeps pointing at WordPress.
  return html.replace(
    new RegExp(`href="${escaped}(?!/wp-content)(/[^"]*)?"`, "g"),
    (_, path) => `href="${path || "/"}"`
  );
}

/* ------------------------------------------------------------------ */
/* Normalisers                                                         */
/* ------------------------------------------------------------------ */

/**
 * Featured image → { url, width, height, alt }. Picks the smallest copy WordPress generated
 * that is still ≥ 1400px wide (≥ 2× every card on retina), else the original upload.
 * WordPress's "large" (1024px) looked soft; multi-MB originals were slow to optimise.
 */
const MIN_IMAGE_WIDTH = 1400;
function normalizeMedia(media) {
  if (!media || media.code) return null;
  const details = media.media_details || {};
  const candidates = Object.values(details.sizes || {})
    .filter((s) => s?.source_url && s.width >= MIN_IMAGE_WIDTH)
    .sort((x, y) => x.width - y.width);
  const best = candidates[0];
  return {
    url: best?.source_url || media.source_url,
    width: best?.width || details.width || 1600,
    height: best?.height || details.height || 900,
    alt: media.alt_text || "",
  };
}

function normalizePost(post) {
  if (!post) return null;
  const embedded = post._embedded || {};
  const terms = (embedded["wp:term"] || []).flat();

  return {
    id: post.id,
    slug: post.slug,
    type: post.type,
    link: post.link,
    path: toFrontendPath(post.link),
    date: post.date,
    modified: post.modified,
    title: post.title?.rendered || "",
    excerpt: post.excerpt?.rendered || "",
    content: post.content?.rendered || "",
    parent: post.parent || 0,
    featuredImage: normalizeMedia(embedded["wp:featuredmedia"]?.[0]),
    author: embedded.author?.[0]
      ? { name: embedded.author[0].name, slug: embedded.author[0].slug }
      : null,
    categories: terms
      .filter((t) => t.taxonomy === "category")
      .map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
    tags: terms
      .filter((t) => t.taxonomy === "post_tag")
      .map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
    acf: post.acf && !Array.isArray(post.acf) ? post.acf : null,
    // Provided by the headless-helper plugin (WPML translations).
    translations: Array.isArray(post.translations) ? post.translations : [],
    seo: post.yoast_head_json || null,
  };
}

/* ------------------------------------------------------------------ */
/* Site                                                                */
/* ------------------------------------------------------------------ */

export async function getSiteInfo() {
  "use cache";
  cacheTag("site");
  cacheLife("days");

  const language = await getCurrentLanguage();

  // Translated name/description + front page from the plugin…
  try {
    const { data } = await wpFetch("/headless/v1/site", { lang: language.code });
    if (data?.name !== undefined) {
      return {
        name: data.name || "Site",
        description: data.description || "",
        frontPageId: data.front_page_id || null,
      };
    }
  } catch {
    // Plugin not installed – fall back to the REST index.
  }

  const { data } = await wpFetch("/", { lang: language.code });
  return { name: data?.name || "Site", description: data?.description || "", frontPageId: null };
}

/** Drop WPML's own "language switcher in menu" items – the header has its own switcher. */
function cleanMenu(items) {
  return items
    .filter((item) => !String(item.id).startsWith("wpml-ls") && !item.classes?.includes("wpml-ls-item"))
    .map((item) => ({ ...item, children: cleanMenu(item.children || []) }));
}

/**
 * Menu from the plugin (WPML-translated). If no menu is assigned to the
 * location and `fallbackToPages` is true, top-level pages are used instead.
 */
export async function getMenu(location = "primary", fallbackToPages = true) {
  "use cache";
  cacheTag("menus");
  cacheTag("pages");
  cacheLife("days");

  const language = await getCurrentLanguage();

  try {
    const { data } = await wpFetch(`/headless/v1/menu/${location}`, { lang: language.code });
    const items = Array.isArray(data) ? cleanMenu(data) : [];
    if (items.length) return items;
  } catch {
    // Plugin not installed – fallback below.
  }

  if (!fallbackToPages) return [];

  const { data: pages } = await wpFetch("/wp/v2/pages", {
    lang: language.code,
    parent: 0,
    per_page: 8,
    orderby: "menu_order",
    order: "asc",
    _fields: "id,title,link",
  });

  return (pages || [])
    .map((p) => ({ id: p.id, title: p.title.rendered, url: toFrontendPath(p.link), children: [] }))
    .filter((item) => stripLanguagePrefix(item.url, language).replace(/\/+$/, "") !== "");
}

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

export async function getPosts({ page = 1, perPage = 9, categoryId, search } = {}) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");

  const language = await getCurrentLanguage();
  const { data, total, totalPages } = await wpFetch("/wp/v2/posts", {
    lang: language.code,
    _embed: "wp:featuredmedia,wp:term,author",
    page,
    per_page: perPage,
    categories: categoryId,
    search,
    acf_format: "standard",
  });

  return { posts: (data || []).map(normalizePost), total, totalPages };
}

export async function getPostBySlug(slug) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");

  const language = await getCurrentLanguage();
  const { data } = await wpFetch("/wp/v2/posts", { lang: language.code, slug, _embed: 1, acf_format: "standard" });
  return normalizePost(data?.[0]);
}

export async function getAllPostSlugs(limit = 50) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");

  const language = await getCurrentLanguage();
  const { data } = await wpFetch("/wp/v2/posts", {
    lang: language.code,
    per_page: limit,
    _fields: "slug",
  });
  return (data || []).map((p) => p.slug);
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

/** The page set as "Homepage" (Settings → Reading), in the current language. */
export async function getFrontPage() {
  "use cache";
  cacheTag("pages");
  cacheTag("site");
  cacheLife("hours");

  const language = await getCurrentLanguage();
  const site = await getSiteInfo();
  let id = site.frontPageId;

  if (!id) {
    // No plugin: the front page is the page whose URL is the language root.
    const { data } = await wpFetch("/wp/v2/pages", {
      lang: language.code,
      per_page: 100,
      _fields: "id,link",
    });
    const match = (data || []).find(
      (p) => trimSlashes(stripLanguagePrefix(toFrontendPath(p.link), language)) === ""
    );
    id = match?.id;
  }
  if (!id) return null;

  const { data } = await wpFetch(`/wp/v2/pages/${id}`, { lang: language.code, _embed: 1, acf_format: "standard" });
  return normalizePost(data);
}

/**
 * Resolve a (possibly nested) page path such as ["about", "team"].
 * Query by the last slug, then confirm the full path matches.
 */
export async function getPageByPath(segments) {
  "use cache";
  cacheTag("pages");
  cacheLife("hours");

  const language = await getCurrentLanguage();
  const path = segments.join("/");
  const slug = segments[segments.length - 1];
  const { data } = await wpFetch("/wp/v2/pages", { lang: language.code, slug, _embed: 1, acf_format: "standard" });
  if (!data?.length) return null;

  const pathOf = (p) => trimSlashes(stripLanguagePrefix(toFrontendPath(p.link), language));
  const match = data.find((p) => pathOf(p) === path) || (segments.length === 1 ? data[0] : null);
  return normalizePost(match);
}

export async function getAllPagePaths(limit = 50) {
  "use cache";
  cacheTag("pages");
  cacheLife("hours");

  const language = await getCurrentLanguage();
  const { data } = await wpFetch("/wp/v2/pages", {
    lang: language.code,
    per_page: limit,
    _fields: "link",
  });
  return (data || [])
    .map((p) => trimSlashes(stripLanguagePrefix(toFrontendPath(p.link), language)))
    .filter(Boolean)
    .map((path) => path.split("/"));
}

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export async function getCategories() {
  "use cache";
  cacheTag("categories");
  cacheLife("days");

  const language = await getCurrentLanguage();
  const { data } = await wpFetch("/wp/v2/categories", {
    lang: language.code,
    per_page: 100,
    hide_empty: true,
    _fields: "id,name,slug,count,description",
  });
  return data || [];
}

export async function getCategoryBySlug(slug) {
  "use cache";
  cacheTag("categories");
  cacheLife("days");

  const language = await getCurrentLanguage();
  const { data } = await wpFetch("/wp/v2/categories", { lang: language.code, slug });
  return data?.[0] || null;
}

/* ------------------------------------------------------------------ */
/* Contact Form 7                                                      */
/* ------------------------------------------------------------------ */

/**
 * Rendered CF7 form HTML (WPML-translated form if one exists).
 * @param {string|number} id  CF7 form id or hash, as in [contact-form-7 id="…"]
 */
export async function getContactForm(id) {
  "use cache";
  cacheTag("forms");
  cacheLife("days");

  const language = await getCurrentLanguage();
  const { data } = await wpFetch(`/headless/v1/form/${encodeURIComponent(id)}`, {
    lang: language.code,
  });
  return data?.html ? data : null;
}

/* ------------------------------------------------------------------ */
/* Translations (language switcher + hreflang)                         */
/* ------------------------------------------------------------------ */

/**
 * Map an item's WPML translations to frontend paths, keyed by language slug.
 * Always includes the item itself. → { sv: "/om-oss", en: "/en/about" }
 */
export async function getAlternatePaths(item) {
  if (!item) return {};
  const [{ languages }, current] = await Promise.all([getLanguages(), getCurrentLanguage()]);

  const pathFor = (language, slug, link) =>
    item.type === "post"
      ? localizePath(`/blog/${slug}`, language)
      : CPT[item.type]?.path
        ? localizePath(`${CPT[item.type].path}/${slug}`, language)
        : toFrontendPath(link).replace(/(.)\/+$/, "$1");

  const paths = { [current.slug]: pathFor(current, item.slug, item.link) };
  for (const tr of item.translations) {
    const language = languages.find((l) => l.code === tr.lang);
    if (language) paths[language.slug] = pathFor(language, tr.slug, tr.link);
  }
  return paths;
}

/* ------------------------------------------------------------------ */
/* Site settings (ACF options page)                                    */
/* ------------------------------------------------------------------ */

/**
 * Fields of the ACF options page "Site Settings" (header + footer content),
 * via the headless-helper plugin. Returns {} when ACF Pro / the plugin
 * endpoint is missing, so callers can fall back to defaults.
 */
export async function getSiteOptions() {
  "use cache";
  cacheTag("site");
  cacheLife("days");

  const language = await getCurrentLanguage();
  try {
    const { data } = await wpFetch("/headless/v1/options", { lang: language.code });
    return data && !Array.isArray(data) ? rewriteAcfLinks(data) : {};
  } catch {
    return {};
  }
}

/* ------------------------------------------------------------------ */
/* Custom post types (see lib/cpt.js)                                  */
/* ------------------------------------------------------------------ */

/** Path of a single CPT entry, e.g. ("service", "road-transport") → /solutions/road-transport. */
export function entryPath(type, slug, language) {
  const base = CPT[type]?.path;
  return base ? localizePath(`${base}/${slug}`, language) : null;
}

/**
 * Entries of a custom post type. Pass `ids` (ACF Relationship, return format
 * Post ID) to get those entries in that order; otherwise all/latest entries,
 * sorted by "Order" (Page Attributes) when the post type supports it.
 * Returns [] when the post type doesn't exist yet.
 */
export async function getEntries(type, { ids, perPage = 100 } = {}) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");

  const cpt = CPT[type];
  if (!cpt) return [];
  const language = await getCurrentLanguage();
  const include = Array.isArray(ids) && ids.length ? ids : null;
  const params = {
    lang: language.code,
    _embed: "wp:featuredmedia",
    acf_format: "standard",
    per_page: include ? include.length : perPage,
    include: include ? include.join(",") : undefined,
  };

  const attempt = async (orderParams) => {
    const { data } = await wpFetch(`/wp/v2/${cpt.rest}`, { ...params, ...orderParams });
    return Array.isArray(data) ? data.map(normalizePost) : [];
  };

  try {
    if (include) return await attempt({ orderby: "include" });
    // "menu_order" is only accepted when the CPT supports Page Attributes.
    return await attempt({ orderby: "menu_order", order: "asc" }).catch(() => attempt({}));
  } catch {
    return [];
  }
}

export async function getEntryBySlug(type, slug) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");

  const cpt = CPT[type];
  if (!cpt) return null;
  const language = await getCurrentLanguage();
  try {
    const { data } = await wpFetch(`/wp/v2/${cpt.rest}`, {
      lang: language.code,
      slug,
      _embed: 1,
      acf_format: "standard",
    });
    return normalizePost(data?.[0]);
  } catch {
    return null;
  }
}

export async function getAllEntrySlugs(type, limit = 100) {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");

  const cpt = CPT[type];
  if (!cpt) return [];
  const language = await getCurrentLanguage();
  try {
    const { data } = await wpFetch(`/wp/v2/${cpt.rest}`, {
      lang: language.code,
      per_page: limit,
      _fields: "slug",
    });
    return Array.isArray(data) ? data.map((p) => p.slug) : [];
  } catch {
    return [];
  }
}
