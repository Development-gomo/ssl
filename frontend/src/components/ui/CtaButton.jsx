// Figma "Primary_CTA" (blue) / "Secondary_CTA" (black): label + sliding arrow box.
// Hover = only the arrow slides through (Figma); the button colour stays the same.
// `link` = ACF Link field or href string. Renders a <button> when `onClick` is given.
import SmartLink from "./SmartLink";
import ArrowBox from "./ArrowBox";
import { linkProps, linkTitle } from "@/lib/content";

const VARIANTS = {
  primary: { cls: "bg-ssl-blue", stroke: "#2B85BB" },
  secondary: { cls: "bg-black", stroke: "#000000" },
};

export default function CtaButton({ link, label, variant = "primary", className = "", onClick }) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  const text = label || linkTitle(link);
  const cls = `group inline-flex items-center gap-3 rounded py-2 pr-2 pl-4 text-base leading-tight font-medium whitespace-nowrap text-white hover:no-underline ${v.cls} ${className}`;
  const inner = (
    <>
      <span>{text}</span>
      <ArrowBox stroke={v.stroke} />
    </>
  );

  if (onClick) {
    return (
      <button type="button" className={cls} onClick={onClick}>
        {inner}
      </button>
    );
  }
  const props = linkProps(link);
  if (!props || !text) return null;
  return (
    <SmartLink {...props} className={cls}>
      {inner}
    </SmartLink>
  );
}
