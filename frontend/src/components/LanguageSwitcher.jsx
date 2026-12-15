"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizePath, stripLanguagePrefix } from "@/lib/languages-config";
import { useI18n } from "./I18nProvider";

/** Sections that exist in every language, so the same path can be reused. */
function fallbackPath(pathname, from, to) {
  const path = stripLanguagePrefix(pathname || "/", from);
  const [section, rest] = path.split("/").filter(Boolean);

  if (!section) return localizePath("/", to);
  if (section === "search") return localizePath("/search", to);
  if (section === "blog" && !rest) return localizePath("/blog", to);
  if (section === "blog" || section === "category") return localizePath("/blog", to);
  return localizePath("/", to); // a page without a known translation → home
}

/** Flag images per language slug (public/figma). Languages without one show their code. */
const FLAGS = { sv: "/figma/flag-sv.svg", en: "/figma/flag-en.jpg" };

/**
 * Compact flag dropdown used in the site header (Figma: flag + chevron).
 * Links to the translation of the current page when one exists.
 */
export function LanguageDropdown({ label = "Language" }) {
  const { language, languages, alternates } = useI18n();
  const pathname = usePathname();
  if (!language || languages.length < 2) return null;

  const badge = (lang) =>
    FLAGS[lang.slug] ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={FLAGS[lang.slug]} alt="" className="size-6 rounded-full border-[0.5px] border-white object-cover" width="24" height="24" />
    ) : (
      <span className="inline-grid size-6 place-items-center rounded-full border-[0.5px] border-white bg-ssl-blue text-[9px] font-semibold text-white">{lang.slug.toUpperCase()}</span>
    );

  return (
    <div className="group relative">
      <button type="button" className="flex cursor-pointer items-center gap-1 bg-transparent py-1" aria-label={`${label}: ${language.native_name || language.slug}`}>
        {badge(language)}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 6L8 10L12 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <ul className="invisible absolute top-[calc(100%+8px)] right-0 m-0 min-w-40 list-none rounded-md bg-white p-1.5 opacity-0 shadow-card transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100" aria-label={label}>
        {languages.map((lang) => {
          const isCurrent = lang.slug === language.slug;
          const href = alternates?.[lang.slug] || fallbackPath(pathname, language, lang);
          return (
            <li key={lang.slug}>
              <Link
                href={href}
                hrefLang={lang.hreflang}
                lang={lang.hreflang}
                aria-current={isCurrent ? "true" : undefined}
                className={`flex items-center gap-2 rounded px-2 py-1.5 text-sm text-ssl-text hover:bg-ssl-bg hover:no-underline ${isCurrent ? "font-semibold" : ""}`}
              >
                {badge(lang)}
                {lang.native_name || lang.slug.toUpperCase()}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
