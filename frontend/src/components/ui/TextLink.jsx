// Figma "Text_CTA": underlined "Learn more →".
import SmartLink from "./SmartLink";
import { linkProps, linkTitle } from "@/lib/content";

export default function TextLink({ link, label, light = false, className = "" }) {
  const props = linkProps(link);
  const text = label || linkTitle(link);
  if (!props || !text) return null;
  return (
    <SmartLink
      {...props}
      className={`group inline-flex items-center gap-4 border-b border-current pb-2 transition-[gap] duration-300 ease-back hover:gap-5 text-sm leading-5 font-semibold whitespace-nowrap hover:no-underline ${light ? "text-white" : "text-ssl-text"} ${className}`}
    >
      <span>{text}</span>
      <svg width="12" height="12" viewBox="0 0 11.8107 11.5" fill="none" aria-hidden="true">
        <path d="M0.75 5.75H10.75M5.75 10.75L10.75 5.75L5.75 0.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </SmartLink>
  );
}
