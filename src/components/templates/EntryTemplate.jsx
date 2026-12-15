// src/components/templates/EntryTemplate.jsx
// Single entry of a CPT with its own page (Customer Case, Service, Industry, Destination).
// Renders the CPT's page builder when filled in; otherwise a simple hero + WordPress content.
// `entryRoute(type, Builder)` gives a route file everything it needs (see app/[lang]/solutions/[slug]/page.jsx).
import { Suspense } from "react";
import { notFound } from "next/navigation";
import WpContent from "@/components/WpContent";
import { Alternates } from "@/components/I18nProvider";
import InnerHero from "@/components/sections/inner-pages/InnerHero";
import { hasBuilder } from "@/components/major/PageBuilder";
import { CPT } from "@/lib/cpt";
import { getLanguages } from "@/lib/i18n";
import { getAllEntrySlugs, getAlternatePaths, getEntryBySlug } from "@/lib/wordpress";
import { buildMetadata, stripHtml } from "@/lib/utils";

export default function EntryTemplate({ entry, alternates, Builder }) {
  const sections = entry.acf?.[CPT[entry.type]?.builder];
  return (
    <div data-entry>
      <Alternates paths={alternates} />
      {hasBuilder(sections) ? (
        <Builder sections={sections} entry={entry} />
      ) : (
        <div data-page-builder className="bg-white text-black">
          <InnerHero data={{ intro: entry.acf?.short_description, eyebrow: entry.acf?.tags }} entry={{ ...entry, title: stripHtml(entry.title) }} isFirst />
          {entry.content && (
            <div className="web-width max-w-[calc(860px+2*var(--gutter))] py-16 lg:py-24">
              <WpContent html={entry.content} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Route helpers for /<cpt path>/[slug]. */
export function entryRoute(type, Builder) {
  async function generateStaticParams() {
    const slugs = await getAllEntrySlugs(type);
    return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__placeholder__" }];
  }

  async function generateMetadata({ params }) {
    const { slug } = await params;
    const [entry, { languages }] = await Promise.all([getEntryBySlug(type, slug), getLanguages()]);
    return buildMetadata(entry, await getAlternatePaths(entry), languages);
  }

  async function Entry({ params }) {
    const { slug } = await params;
    const entry = await getEntryBySlug(type, slug);
    if (!entry) notFound();
    return <EntryTemplate entry={entry} alternates={await getAlternatePaths(entry)} Builder={Builder} />;
  }

  function Page({ params }) {
    return (
      <Suspense fallback={<p className="muted">…</p>}>
        <Entry params={params} />
      </Suspense>
    );
  }

  return { generateStaticParams, generateMetadata, Page };
}
