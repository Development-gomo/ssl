// One footer menu column: top-level menu item = heading, its children = links.
// A child with the CSS class `is-cta` renders as the underlined arrow link.
import { stripHtml } from "@/lib/utils";
import SmartLink from "@/components/ui/SmartLink";
import TextLink from "@/components/ui/TextLink";

export default function FooterNavColumn({ item }) {
  return (
    <div className="sm:w-[180px]">
      <p className="m-0 mb-3 text-lg leading-[26px] font-medium">{stripHtml(item.title)}</p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {(item.children || []).map((child) =>
          child.classes?.includes("is-cta") ? (
            <li key={child.id}>
              <TextLink link={{ url: child.url, title: stripHtml(child.title), target: child.target }} light />
            </li>
          ) : (
            <li key={child.id}>
              <SmartLink href={child.url || "#"} target={child.target || undefined} className="text-sm leading-6 text-white/70 hover:text-white hover:no-underline">
                {stripHtml(child.title)}
              </SmartLink>
            </li>
          )
        )}
      </ul>
    </div>
  );
}
