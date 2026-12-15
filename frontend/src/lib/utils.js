/** Remove HTML tags and decode the entities WordPress commonly emits. */
export function stripHtml(html = "") {
  return String(html)
    .replace(/<[^>]*>/g, "")
    .replace(/&#8217;|&rsquo;/g, "’")
    .replace(/&#8216;|&lsquo;/g, "‘")
    .replace(/&#8220;|&ldquo;/g, "“")
    .replace(/&#8221;|&rdquo;/g, "”")
    .replace(/&#8211;|&ndash;/g, "–")
    .replace(/&#8212;|&mdash;/g, "—")
    .replace(/&#8230;|&hellip;|\[&hellip;\]/g, "…")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

/** Format a date in the language's locale, e.g. "24 november 2026". */
export function formatDate(iso, hreflang = "en-GB") {
  try {
    return new Date(iso).toLocaleDateString(hreflang, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return new Date(iso).toLocaleDateString("en-GB");
  }
}

/**
 * Build Next.js metadata from a normalised post/page (uses Yoast if present).
 * @param {object} item       normalised post/page
 * @param {object} alternates { slug: path } from getAlternatePaths()
 * @param {Array}  languages  active languages
 */
export function buildMetadata(item, alternates = {}, languages = []) {
  if (!item) return {};
  const seo = item.seo;
  const title = seo?.title || stripHtml(item.title);
  const description = seo?.description || stripHtml(item.excerpt).slice(0, 160);
  const image = seo?.og_image?.[0]?.url || item.featuredImage?.url;

  return {
    title: { absolute: title },
    description,
    alternates: buildAlternates(alternates, languages),
    openGraph: {
      title: seo?.og_title || title,
      description: seo?.og_description || description,
      images: image ? [image] : undefined,
      type: item.type === "post" ? "article" : "website",
      locale: seo?.og_locale,
    },
  };
}

/** hreflang <link>s: { "sv-SE": "/om-oss", "en-US": "/en/about", "x-default": … } */
export function buildAlternates(alternates = {}, languages = []) {
  const entries = languages
    .filter((l) => alternates[l.slug])
    .map((l) => [l.hreflang, alternates[l.slug]]);
  if (entries.length < 2) return undefined;

  const defaultLang = languages.find((l) => l.isDefault);
  const result = { languages: Object.fromEntries(entries) };
  if (defaultLang && alternates[defaultLang.slug]) {
    result.languages["x-default"] = alternates[defaultLang.slug];
  }
  return result;
}
