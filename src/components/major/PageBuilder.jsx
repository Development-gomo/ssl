// src/components/major/PageBuilder.jsx
// Renders an ACF Flexible Content field: pages use `page_builder`, CPTs their own field
// (CaseBuilder, ServiceBuilder, IndustryBuilder, DestinationBuilder). Each row's layout name picks a section,
// which gets the row as `data` (plus _layout, _prev, _next) — same convention as caspeco.
import { Fragment } from "react";
import { rewriteAcfLinks } from "@/lib/wordpress";

import HomeHero from "../sections/home/HomeHero";
import HomeServices from "../sections/home/HomeServices";
import HomeIntro from "../sections/home/HomeIntro";
import HomeCounter from "../sections/home/HomeCounter";
import HomeMarkets from "../sections/home/HomeMarkets";
import HomeCaseStudies from "../sections/home/HomeCaseStudies";
import HomeIndustries from "../sections/home/HomeIndustries";
import HomeContactFinder from "../sections/home/HomeContactFinder";
import HomeInsights from "../sections/home/HomeInsights";
import InnerHero from "../sections/inner-pages/InnerHero";
import ContentSection from "../sections/inner-pages/ContentSection";
import TeamSection from "../sections/inner-pages/TeamSection";

/** ACF layout name → section component. Add new layouts here. */
export const SECTIONS = {
  home_hero: HomeHero,
  services_section: HomeServices,
  intro_section: HomeIntro,
  counter_section: HomeCounter,
  markets_section: HomeMarkets,
  casestudies_section: HomeCaseStudies,
  industries_section: HomeIndustries,
  contact_finder_section: HomeContactFinder,
  insights_section: HomeInsights,
  hero_section: InnerHero,
  content_section: ContentSection,
  team_section: TeamSection,
};

/** acf_fc_layout → _layout, plus _prev/_next so a section can adapt to its neighbours. */
function normalizeSections(raw) {
  if (!Array.isArray(raw)) return [];
  const list = raw.filter(Boolean).map((row) => {
    const { acf_fc_layout, ...rest } = rewriteAcfLinks(row);
    return { ...rest, _layout: row._layout || acf_fc_layout };
  });
  return list.map((b, i) => ({ ...b, _prev: list[i - 1]?._layout || null, _next: list[i + 1]?._layout || null }));
}

export function hasBuilder(raw) {
  return Array.isArray(raw) && raw.length > 0;
}

export default function PageBuilder({ sections, entry, registry = SECTIONS }) {
  const blocks = normalizeSections(sections);
  if (!blocks.length) return null;

  return (
    <div data-page-builder className="overflow-x-clip bg-white text-black">
      {blocks.map((block, i) => {
        const Section = registry[block._layout];
        if (!Section) {
          return process.env.NODE_ENV !== "production" ? (
            <div key={i} className="web-width my-4 rounded-lg border-2 border-dashed border-amber-500 p-4 text-ssl-grey">
              Unknown ACF layout <code>{String(block._layout)}</code> — add it to <code>components/major/PageBuilder.jsx</code>.
            </div>
          ) : null;
        }
        return (
          <Fragment key={i}>
            <Section data={block} entry={entry} isFirst={i === 0} />
          </Fragment>
        );
      })}
    </div>
  );
}
