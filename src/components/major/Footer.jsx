// src/components/major/Footer.jsx
// "Have cargo to move? Let's talk." over the port photo, contact block, menu columns,
// head office + socials, wordmark and legal bar.
// Columns + legal links: Theme Options (footer_columns, legal_links), else the WP menus
// "Footer (Headless)" and "Footer legal links (Headless)".
// Theme Options → Footer: footer_cta_heading, footer_cta_text, footer_cta_secondary/primary (buttons),
// footer_background, footer_note, footer_phone, footer_contacts_button, footer_columns,
// head_office_title, head_office_address, social_title, social_links, footer_wordmark, copyright, legal_links.
import { getMenu, getSiteOptions } from "@/lib/wordpress";
import { stripHtml } from "@/lib/utils";
import { buttonLink, footerColumnsFromOptions, linksFromOptions, socialLinksFromOptions, toImage } from "@/lib/content";
import CtaButton from "@/components/ui/CtaButton";
import CoverImage from "@/components/ui/CoverImage";
import RichText from "@/components/ui/RichText";
import SmartLink from "@/components/ui/SmartLink";
import FooterNavColumn from "./FooterNavColumn";

export default async function Footer() {
  const [siteOptions, wpMenu, wpLegal] = await Promise.all([getSiteOptions(), getMenu("footer", false), getMenu("legal", false)]);

  const o = siteOptions || {};
  // Columns and legal links from Site Settings; fall back to the WP menus.
  const acfColumns = footerColumnsFromOptions(o.footer_columns);
  const acfLegal = linksFromOptions(o.legal_links);
  const socials = socialLinksFromOptions(o.social_links);
  const menu = acfColumns.length ? acfColumns : wpMenu;
  const legal = acfLegal.length ? acfLegal : wpLegal;
  const bg = toImage(o.footer_background);
  const wordmark = toImage(o.footer_wordmark);
  const phoneHref = o.footer_phone ? `tel:${o.footer_phone.replace(/\(0\)|[^\d+]/g, "")}` : undefined;

  return (
    <footer className="relative isolate min-w-0 overflow-hidden bg-black text-white">
      {/* Port photo via next/image (sharp, right-sized WebP/AVIF at quality 90) instead of a CSS
          background, which always loaded the original file as-is. Fades to black below. */}
      {/* Figma footer: the photo is 1890 × 945 in the 1440 frame (131.25% of the width), centred,
          its top 43px above the footer. It grows with wider screens and never gets smaller than
          that, so phones show the same crop around the road. */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[1183px] overflow-hidden bg-white">
        {bg && (
          <div className="absolute top-0 left-1/2 aspect-[2/1] w-[max(131.25%,1890px)] -translate-x-1/2 -translate-y-[4.55%]">
            <CoverImage image={bg} sizes="max(131.25vw, 1890px)" />
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(180deg, rgba(255,255,255,0) 0.19%, rgba(145,145,145,0.004) 10.1%, rgba(0,0,0,0) 26.32%, #000 57.98%)" }}
        />
      </div>

      {(o.footer_cta_heading || o.footer_cta_text) && (
        <div className="web-width pt-20 text-center md:pt-32">
          <h2 className="m-0 text-display whitespace-pre-line text-black">
            <RichText text={o.footer_cta_heading} />
          </h2>
          {o.footer_cta_text && <p className="mx-auto mt-4 mb-0 max-w-[590px] text-base leading-6 text-black">{o.footer_cta_text}</p>}
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <CtaButton link={buttonLink(o.footer_cta_secondary)} variant="secondary" />
            <CtaButton link={buttonLink(o.footer_cta_primary)} />
          </div>
        </div>
      )}

      <div className="web-width flex flex-col justify-between gap-12 pt-[120px] nav:min-h-[500px] nav:flex-row nav:pt-[168px]">
        <div>
          {o.footer_note && <p className="m-0 mt-1 text-sm leading-5 font-medium opacity-70">{o.footer_note}</p>}
          {o.footer_phone && (
            <a href={phoneHref} className="group mt-6 mb-8 block h-14 overflow-hidden text-[clamp(32px,3.4vw,48px)] leading-14 whitespace-nowrap text-white hover:no-underline">
              <span className="block transition-transform duration-350 ease-ssl group-hover:-translate-y-full">{o.footer_phone}</span>
              <span className="block text-ssl-slate transition-transform duration-350 ease-ssl group-hover:-translate-y-full" aria-hidden="true">
                {o.footer_phone}
              </span>
            </a>
          )}
          <CtaButton link={buttonLink(o.footer_contacts_button)} />
        </div>

        <div className="grid grid-cols-2 gap-6 sm:flex sm:flex-wrap">
          {menu.map((col) => (
            <FooterNavColumn key={col.id} item={col} />
          ))}

          {(o.head_office_address || socials.length > 0) && (
            <div className="col-span-2 sm:w-[228px]">
              {o.head_office_title && <p className="m-0 mb-3 text-lg leading-7 font-medium">{o.head_office_title}</p>}
              {o.head_office_address && (
                <address className="mb-4 text-sm leading-6 not-italic text-white/70">
                  <RichText text={o.head_office_address} />
                </address>
              )}
              {o.social_title && <p className="m-0 mb-0.5 text-lg leading-7 font-medium">{o.social_title}</p>}
              {socials.length > 0 && (
                <ul className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
                  {socials.map((item) => (
                    <li key={item.id}>
                      <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={item.title || undefined} title={item.title || undefined} className="flex items-center leading-none text-sm text-white/70 hover:text-white hover:no-underline">
                        {item.icon ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.icon.url} alt="" className="size-6 object-contain" />
                        ) : (
                          item.title
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {wordmark && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={wordmark.url}
          alt=""
          aria-hidden="true"
          width={wordmark.width}
          height={wordmark.height}
          className="mx-auto mt-16 block h-auto w-[min(1396px,100%)] translate-x-1 nav:mt-0"
        />
      )}

      <div className="web-width">
        <div className="flex min-h-[49px] flex-wrap items-start justify-between gap-3 pt-4 pb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
          <p className="m-0 text-sm text-white/50">{o.copyright}</p>
          {legal.length > 0 && (
            <ul className="m-0 flex list-none items-center p-0 opacity-50">
              {legal.map((item, i) => (
                <li key={item.id} className="flex items-center">
                  {i > 0 && <span className="mx-4 inline-block size-1 rounded-full bg-white" aria-hidden="true" />}
                  <SmartLink href={item.url || "#"} className="text-sm text-white">
                    {stripHtml(item.title)}
                  </SmartLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
