/**
 * Pure language helpers (no Next.js imports) shared by the proxy,
 * server components and client components.
 *
 * Languages come from WPML via the headless-helper plugin
 * (GET /wp-json/headless/v1/languages). src/i18n/languages.json is the
 * fallback / build-time snapshot, refreshed by `npm run sync:languages`.
 */
import fallbackData from "@/i18n/languages.json";

/**
 * @typedef {Object} Language
 * @property {string}  code      WPML language code, sent to the REST API (?lang=)
 * @property {string}  slug      URL segment, e.g. "en" in /en/blog
 * @property {string}  locale    WordPress locale, e.g. "sv_SE"
 * @property {string}  hreflang  BCP-47 tag for <html lang> and hreflang, e.g. "sv-SE"
 * @property {string}  name      Native name shown in the language switcher
 * @property {boolean} isDefault Default language = served without URL prefix
 */

/** Turn the plugin's JSON into a clean, predictable list. */
export function normalizeLanguages(data) {
  const list = Array.isArray(data?.languages) ? data.languages : [];

  const languages = list
    .filter((l) => l && l.code)
    .map((l) => {
      const locale = String(l.locale || l.code);
      return {
        code: String(l.code),
        slug: String(l.slug || l.code)
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, ""),
        locale,
        hreflang: String(l.hreflang || locale.replace("_", "-")),
        name: String(l.native_name || l.name || l.english_name || l.code),
        isDefault: Boolean(l.default) || l.code === data.default,
      };
    });

  if (!languages.length) return { languages: [], defaultLanguage: null };

  // Exactly one default language, listed first.
  let found = false;
  for (const lang of languages) {
    if (lang.isDefault && !found) found = true;
    else lang.isDefault = false;
  }
  if (!found) languages[0].isDefault = true;
  languages.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

  return { languages, defaultLanguage: languages[0] };
}

export const FALLBACK_LANGUAGES = normalizeLanguages(fallbackData);

/**
 * Prefix a site path with the language segment.
 * Default language has no prefix:  ("/blog", sv) → "/blog",  ("/blog", en) → "/en/blog"
 */
export function localizePath(path = "/", language) {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (!language || language.isDefault) return clean;
  return clean === "/" ? `/${language.slug}` : `/${language.slug}${clean}`;
}

/** Remove a language prefix from a path: ("/en/about/", en) → "/about/" */
export function stripLanguagePrefix(path, language) {
  if (!language || language.isDefault) return path;
  const prefix = `/${language.slug}`;
  if (path === prefix) return "/";
  if (path.startsWith(`${prefix}/`)) return path.slice(prefix.length);
  return path;
}
