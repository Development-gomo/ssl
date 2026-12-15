"use client";
// Hamburger below 1100px: toggles `nav-open` on <body>; navigating closes it.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function MobileNavToggle({ label = "Menu" }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;

  useEffect(() => {
    document.body.classList.toggle("nav-open", open);
    return () => document.body.classList.remove("nav-open");
  }, [open]);

  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      onClick={() => setOpenOn(open ? null : pathname)}
      className="order-3 flex size-11 cursor-pointer flex-col justify-center gap-[5px] rounded-md border-[0.5px] border-white/50 bg-white/10 p-2.5 nav:hidden"
    >
      <span className="block h-0.5 rounded-xs bg-white" />
      <span className="block h-0.5 rounded-xs bg-white" />
      <span className="block h-0.5 rounded-xs bg-white" />
    </button>
  );
}
