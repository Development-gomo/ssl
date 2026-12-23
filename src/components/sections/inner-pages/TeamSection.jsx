// ACF layout: team_section ("Our people")
// Fields: eyebrow, title, intro, members (Relationship → Team Member, Post ID; empty = all, sorted by Order)
// Every card has id = the team member's slug, so /our-people#jason-marverick opens the page on
// that person's card (the arrows in "Find your contact" link there). TeamFocus scrolls to it and
// highlights it.
import { getTeam } from "@/lib/entries";
import CoverImage from "@/components/ui/CoverImage";
import Eyebrow from "@/components/ui/Eyebrow";
import RichText from "@/components/ui/RichText";
import { Dot } from "@/components/ui/TagLine";
import TeamFocus from "./TeamFocus";

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export default async function TeamSection({ data }) {
  const team = await getTeam(data.members);
  if (!team.length) return null;

  return (
    <section className="py-20 lg:py-[140px]">
      <div className="web-width">
        {(data.eyebrow || data.title || data.intro) && (
          <div className="mb-14 max-w-[776px]">
            <Eyebrow>{data.eyebrow}</Eyebrow>
            {data.title && (
              <h2 className="mt-6 mb-0 text-display text-black">
                <RichText text={data.title} />
              </h2>
            )}
            {data.intro && <p className="mt-6 mb-0 text-base leading-6 text-ssl-text">{data.intro}</p>}
          </div>
        )}

        <ul className="m-0 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {team.map((m) => (
            <li
              key={m.id}
              id={m.slug || undefined}
              className="scroll-mt-32 rounded-lg bg-white shadow-soft ring-1 ring-ssl-slate/20 ring-inset outline-2 outline-offset-4 outline-transparent transition-[outline-color] duration-300 data-[focused]:outline-ssl-blue"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-t-lg bg-ssl-bg">
                {m.image ? (
                  <CoverImage image={m.image} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center text-5xl font-medium text-ssl-slate" aria-hidden="true">
                    {initials(m.name)}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 p-6">
                <h3 className="m-0 text-xl leading-7 font-medium text-black">{m.name}</h3>
                <p className="m-0 flex flex-wrap text-sm leading-[18px] text-ssl-slate">
                  {[m.role, m.location].filter(Boolean).map((t, j) => (
                    <span key={j} className="inline-flex items-center">
                      {j > 0 && <Dot />}
                      {t}
                    </span>
                  ))}
                </p>
                {m.email && (
                  <a href={`mailto:${m.email}`} className="mt-3 w-fit text-sm leading-6 font-medium break-all text-ssl-blue">
                    {m.email}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
        <TeamFocus />
      </div>
    </section>
  );
}
