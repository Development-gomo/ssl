// Eyebrow + title on the left, actions (buttons / arrows) bottom-aligned on the right.
import Eyebrow from "./Eyebrow";
import RichText from "./RichText";

export default function SectionHead({ eyebrow, title, titleClass = "max-w-[776px]", children, light = false, gap = "mt-6", actionsClass = "" }) {
  return (
    <div>
      <Eyebrow light={light}>{eyebrow}</Eyebrow>
      <div className={`${gap} flex flex-wrap items-end justify-between gap-6`}>
        {title && (
          <h2 className={`m-0 text-display ${light ? "text-white" : "text-black"} ${titleClass}`}>
            <RichText text={title} />
          </h2>
        )}
        {children && <div className={`flex flex-wrap items-center gap-4 ${actionsClass}`}>{children}</div>}
      </div>
    </div>
  );
}
