// Title text where words wrapped in *asterisks* get the grey-blue highlight from the design,
// e.g. "Connecting businesses through *personal logistics*". Line breaks are kept.
export default function RichText({ text }) {
  if (!text) return null;
  return String(text)
    .split(/(\*[^*]+\*)/g)
    .map((part, i) => {
      const hl = part.length > 2 && part.startsWith("*") && part.endsWith("*");
      const lines = (hl ? part.slice(1, -1) : part).split(/\r?\n/);
      const body = lines.flatMap((line, j) => (j ? [<br key={`b${j}`} />, line] : [line]));
      return (
        <span key={i} className={hl ? "text-ssl-slate" : undefined}>
          {body}
        </span>
      );
    });
}
