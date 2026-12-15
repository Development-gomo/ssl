/**
 * Server-side i18n: active languages, current language and UI dictionaries.
 *
 * Adding a language needs NO code changes:
 *   1. Add + activate it in WPML  → URLs /<slug>/… work automatically.
 *   2. (Optional) add src/i18n/dictionaries/<slug>.json for UI labels.
 *      Missing labels fall back to English.
 */
import { lang } from "next/root-params";
import { cacheLife, cacheTag } from "next/cache";
import { WP_API } from "./config";
import { FALLBACK_LANGUAGES, localizePath, normalizeLanguages } from "./languages-config";
import en from "@/i18n/dictionaries/en.json";

export { localizePath };

/** All active languages (from WPML via the plugin; falls back to languages.json). */
export async function getLanguages() {
  "use cache";
  cacheTag("languages");
  cacheLife("days");

  try {
    const res = await fetch(`${WP_API}/headless/v1/languages`, {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const data = normalizeLanguages(await res.json());
      if (data.languages.length) return data;
    }
  } catch {
    // Plugin missing or WordPress unreachable – use the snapshot below.
  }
  return FALLBACK_LANGUAGES;
}

/** The language for the current route (from the [lang] root segment). */
export async function getCurrentLanguage() {
  const slug = await lang();
  const { languages, defaultLanguage } = await getLanguages();
  return languages.find((l) => l.slug === slug) || defaultLanguage;
}

/** Is the current [lang] segment a real, active language? */
export async function isValidLanguage() {
  const slug = await lang();
  const { languages } = await getLanguages();
  return languages.some((l) => l.slug === slug);
}

/* ------------------------------------------------------------------ */
/* Dictionaries                                                        */
/* ------------------------------------------------------------------ */

async function loadDictionary(name) {
  try {
    return (await import(`../i18n/dictionaries/${name}.json`)).default;
  } catch {
    return null;
  }
}

function deepMerge(base, override) {
  const out = { ...base };
  for (const [key, value] of Object.entries(override || {})) {
    out[key] =
      value && typeof value === "object" && !Array.isArray(value)
        ? deepMerge(base[key] || {}, value)
        : value;
  }
  return out;
}

/**
 * UI labels for a language. Looks for <slug>.json, <code>.json, then the
 * base code (en-us → en). Anything missing falls back to English.
 */
export async function getDictionary(language) {
  const candidates = [language.slug, language.code, language.code.split(/[-_]/)[0]];
  for (const name of [...new Set(candidates)]) {
    if (!/^[a-z0-9-]+$/i.test(name)) continue;
    const dict = await loadDictionary(name.toLowerCase());
    if (dict) return deepMerge(en, dict);
  }
  return en;
}

/** Fill {placeholders} in a dictionary string. */
export function t(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => (key in vars ? vars[key] : `{${key}}`));
}
