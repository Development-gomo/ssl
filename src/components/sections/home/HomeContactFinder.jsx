// ACF layout: contact_finder_section ("Find your contact")
// Fields: background_image, eyebrow, title, text, panel_title, select_label,
//         services (Relationship → Service, Post ID; the dropdown options; empty = all services),
//         footer_text, button
// Each option lists the Team Members whose `services` field includes that service.
import { getServiceCards, getTeam } from "@/lib/entries";
import HomeContactPanel from "./HomeContactPanel";
import CoverImage from "@/components/ui/CoverImage";
import Eyebrow from "@/components/ui/Eyebrow";

export default async function HomeContactFinder({ data }) {
  const [services, team] = await Promise.all([getServiceCards(data.services), getTeam()]);
  const topics = services
    .map((s) => ({ label: s.title, contacts: team.filter((m) => m.services.includes(s.id)) }))
    .filter((t) => t.contacts.length);

  return (
    <section className="relative isolate py-[72px] text-white md:min-h-[728px] md:py-[100px]">
      <div className="absolute inset-0 -z-10">
        <CoverImage image={data.background_image} />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(58.9deg,rgba(0,0,0,0.75)_0.76%,rgba(0,0,0,0.25)_60.37%)]" />
      </div>
      <div className="web-width flex flex-col justify-between gap-12 lg:flex-row">
        <div className="flex flex-col justify-between gap-12">
          <Eyebrow light>{data.eyebrow}</Eyebrow>
          <div className="flex max-w-[721px] flex-col gap-3 lg:mb-1">
            {data.title && <h2 className="m-0 text-display text-white">{data.title}</h2>}
            {data.text && <p className="m-0 max-w-[549px] text-base leading-6">{data.text}</p>}
          </div>
        </div>
        <HomeContactPanel
          topics={topics}
          panelTitle={data.panel_title}
          selectLabel={data.select_label}
          footerText={data.footer_text}
          button={data.button}
        />
      </div>
    </section>
  );
}
