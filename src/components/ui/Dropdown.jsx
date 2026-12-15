"use client";
// Accessible dropdown (button + listbox) styled for the SSL design, used instead of the native
// <select> whose open list can't be styled. Keyboard: ↑/↓ move, Enter/Space choose, Esc/Tab close.
import { useEffect, useId, useRef, useState } from "react";

export default function Dropdown({ label, options, value, onChange, className = "" }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const root = useRef(null);
  const listId = useId();

  // Close on click outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const choose = (i) => {
    onChange(i);
    setOpen(false);
  };
  const toggle = () => {
    setActive(value);
    setOpen((o) => !o);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setActive(value);
        setOpen(true);
        return;
      }
      const dir = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + dir + options.length) % options.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) choose(active);
      else toggle();
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggle}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded border border-white/20 bg-white/10 px-4 py-3 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span className="text-sm leading-6 opacity-70">{label}</span>
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate text-base font-semibold">{options[value]}</span>
          <svg className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 7.33333L8 11.3333L12 7.33333" strokeWidth="1.5" strokeLinecap="round" stroke="white" />
          </svg>
        </span>
      </button>

      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        className={`absolute inset-x-0 top-[calc(100%+6px)] z-20 m-0 max-h-72 list-none overflow-auto rounded-md bg-white p-1.5 shadow-card transition duration-150 ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        {options.map((opt, i) => {
          const selected = i === value;
          return (
            <li
              key={i}
              role="option"
              aria-selected={selected}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded px-3 py-2.5 text-[15px] leading-5 ${
                selected ? "font-semibold text-ssl-blue" : "text-ssl-text"
              } ${i === active ? "bg-ssl-bg" : ""}`}
            >
              {opt}
              {selected && (
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
