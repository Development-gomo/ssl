// "[ WHO WE ARE ]" label above section titles.
export default function Eyebrow({ children, light = false, className = "" }) {
  if (!children) return null;
  return (
    <p
      className={`m-0 flex h-4 w-fit items-end gap-[3px] text-xs leading-[15px] font-semibold tracking-[0.06em] uppercase ${
        light ? "text-white" : "text-ssl-blue"
      } before:h-[15px] before:w-[3px] before:border-[1.2px] before:border-r-0 before:border-current before:content-[''] after:h-[15px] after:w-[3px] after:border-[1.2px] after:border-l-0 after:border-current after:content-[''] ${className}`}
    >
      {children}
    </p>
  );
}
