// "SEA FREIGHT · LINER AGENCY" — string ("A, B") or array, separated by a 2px dot.
export default function TagLine({ tags, className = "" }) {
  const list = (Array.isArray(tags) ? tags : String(tags || "").split(/[,·]/))
    .map((t) => (typeof t === "string" ? t.trim() : t?.name || ""))
    .filter(Boolean);
  if (!list.length) return null;
  return (
    <p className={`m-0 flex flex-wrap items-center text-xs leading-tight font-medium uppercase ${className}`}>
      {list.map((t, i) => (
        <span key={i} className="inline-flex items-center">
          {i > 0 && <Dot />}
          {t}
        </span>
      ))}
    </p>
  );
}

export function Dot({ className = "mx-2" }) {
  return <span className={`inline-block size-0.5 rounded-full bg-current ${className}`} aria-hidden="true" />;
}
