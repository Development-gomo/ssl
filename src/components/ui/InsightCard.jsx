// Insights card (Figma "Card – SSL Baltic"): light card without image, photo card with image.
import CoverImage from "./CoverImage";
import TagLine from "./TagLine";
import SquareArrow from "./SquareArrow";
import SmartLink from "./SmartLink";

export default function InsightCard({ post, badge = "News", tall = false }) {
  const photo = !!post.image;
  return (
    <li
      className={`group overflow-hidden rounded-lg ${
        photo ? "border border-black/10 text-white" : "bg-ssl-bg text-black"
      } ${tall ? "md:row-span-2 lg:col-start-3 lg:row-start-1" : ""}`}
    >
      {/* The whole card is one real link (no invisible layer on top), so every part can be inspected. */}
      <SmartLink href={post.href} className="relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[inherit] p-6 text-inherit hover:no-underline">
        {photo && (
          <>
            <CoverImage image={post.image} sizes="(max-width: 900px) 100vw, 420px" className="-z-20 transition-transform duration-600 group-hover:scale-[1.04]" />
            <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(247.7deg,rgba(20,26,32,0.25)_25.4%,rgba(20,26,32,0.75)_101.27%)]" />
          </>
        )}
        <div className="flex items-center justify-between gap-3">
          <TagLine tags={post.tags} className={`tracking-[0.11em] ${photo ? "text-white" : "text-ssl-blue"}`} />
          <SquareArrow size={40} />
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-[clamp(20px,1.67vw,24px)] leading-8 font-semibold">
            {post.title}
          </h3>
          <p className="m-0 flex gap-1">
            <span className="rounded-xs bg-black px-2 py-1.5 text-[10px] leading-tight font-semibold text-white uppercase">{badge}</span>
            <span className={`rounded-xs border px-2 py-1.5 text-[10px] leading-tight font-semibold uppercase ${photo ? "border-white/20" : "border-black/10"}`}>
              {post.date}
            </span>
          </p>
        </div>
      </SmartLink>
    </li>
  );
}
