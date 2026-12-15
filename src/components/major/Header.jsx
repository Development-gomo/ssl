// src/components/major/Header.jsx
// Logo · glass nav (menu chosen in Theme Options → Header, + contact button) · language flag · "Get a quote".
// Floats transparently over a page whose first section is a hero ([data-hero-first]).
// Theme Options → Header: logo, header_menu (menu ID → items via the plugin), header_contact_button, header_quote_button.
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { getMenu, getSiteInfo, getSiteOptions } from "@/lib/wordpress";
import { getCurrentLanguage, getDictionary, localizePath } from "@/lib/i18n";
import { stripHtml } from "@/lib/utils";
import { buttonLink, headerMenuFromOptions, linkProps, linkTitle, toImage } from "@/lib/content";
import CtaButton from "@/components/ui/CtaButton";
import SmartLink from "@/components/ui/SmartLink";
import { LanguageDropdown } from "@/components/LanguageSwitcher";
import MobileNavToggle from "./MobileNavToggle";

const OVER_HERO =
  "[body:has([data-hero-first])_&]:absolute [body:has([data-hero-first])_&]:inset-x-0 [body:has([data-hero-first])_&]:top-0 [body:has([data-hero-first])_&]:bg-transparent [.nav-open_&]:!bg-ssl-navy";

export default async function Header() {
  const language = await getCurrentLanguage();
  const [site, wpMenu, dict, siteOptions] = await Promise.all([getSiteInfo(), getMenu("primary"), getDictionary(language), getSiteOptions()]);

  const options = siteOptions || {};
  // Theme Options → Header → Menu (a WP menu chosen in ACF); falls back to the "Primary (Headless)" location.
  const acfMenu = headerMenuFromOptions(options.header_menu);
  const menu = acfMenu.length ? acfMenu : wpMenu;
  const logo = toImage(options.logo);
  const contactButton = buttonLink(options.header_contact_button);
  const secondary = linkProps(contactButton);

  return (
    <header className={`relative z-50 min-w-0 bg-ssl-navy text-white ${OVER_HERO}`}>
      <div className="web-width relative flex min-h-20 flex-wrap items-center justify-between gap-3 sm:gap-6 nav:min-h-28 nav:flex-nowrap">
        <Link href={localizePath("/", language)} className="block shrink-0 leading-none font-semibold text-white hover:no-underline" aria-label={stripHtml(site.name)}>
          {logo ? (
            <Image src={logo.url} alt={logo.alt || stripHtml(site.name)} width={210} height={Math.round((210 / logo.width) * logo.height) || 43} className="h-auto w-[132px] sm:w-40 nav:w-[210px]" preload />
          ) : (
            stripHtml(site.name)
          )}
        </Link>

        <MobileNavToggle label={dict.nav.mainNavigation} />

        {(menu.length > 0 || secondary) && (
        <nav aria-label={dict.nav.mainNavigation} className="order-4 hidden w-full pb-4 nav:absolute nav:top-8 nav:left-1/2 nav:order-none nav:block nav:w-auto nav:-translate-x-1/2 nav:pb-0 [.nav-open_&]:block">
          <ul className="m-0 flex list-none flex-col items-stretch gap-1 rounded-md border-[0.5px] border-white/54 bg-white/12 p-3 backdrop-blur-md nav:h-12 nav:flex-row nav:items-center nav:gap-7 nav:py-0 nav:pr-1 nav:pl-6">
            {menu.map((item) => {
              const kids = item.children || [];
              return (
                <li key={item.id} className="group relative">
                  <SmartLink href={item.url || "#"} target={item.target || undefined} className="inline-flex items-center gap-2 py-2 text-sm whitespace-nowrap text-white hover:no-underline hover:opacity-80 nav:py-0">
                    {stripHtml(item.title)}
                    {kids.length > 0 && (
                      <svg width="9" height="8" viewBox="0 0 9 8" fill="none" aria-hidden="true">
                        <path d="M0.5 2L4.5 6L8.5 2" strokeLinecap="round" stroke="currentColor" />
                      </svg>
                    )}
                  </SmartLink>
                  {kids.length > 0 && (
                    <ul className="m-0 list-none pl-3 nav:invisible nav:absolute nav:top-[calc(100%+14px)] nav:-left-4 nav:min-w-[220px] nav:-translate-y-1 nav:rounded-md nav:bg-white nav:p-2 nav:opacity-0 nav:shadow-card nav:transition nav:group-focus-within:visible nav:group-focus-within:translate-y-0 nav:group-focus-within:opacity-100 nav:group-hover:visible nav:group-hover:translate-y-0 nav:group-hover:opacity-100 nav:before:absolute nav:before:inset-x-0 nav:before:-top-3.5 nav:before:h-3.5 nav:before:content-['']">
                      {kids.map((child) => (
                        <li key={child.id}>
                          <SmartLink href={child.url || "#"} target={child.target || undefined} className="block rounded px-3 py-2 text-sm text-white/80 hover:no-underline nav:text-ssl-text nav:hover:bg-ssl-bg">
                            {stripHtml(child.title)}
                          </SmartLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
            {secondary && (
              <li>
                <SmartLink {...secondary} className="flex h-10 items-center justify-center rounded bg-black px-4 text-sm whitespace-nowrap text-white hover:no-underline">
                  {linkTitle(contactButton)}
                </SmartLink>
              </li>
            )}
          </ul>
        </nav>
        )}

        <div className="ml-auto flex items-center gap-2 nav:ml-0">
          <Suspense fallback={null}>
            <LanguageDropdown label={dict.nav.language} />
          </Suspense>
          <CtaButton link={buttonLink(options.header_quote_button)} className="max-sm:[&>span]:hidden max-sm:pl-2" />
        </div>
      </div>
    </header>
  );
}
