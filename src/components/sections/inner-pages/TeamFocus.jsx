"use client";
// Opens the Our people page on the person in the URL hash (#jason-marverick): scrolls their card
// into view and highlights it for a moment. Also reacts to hash changes on the same page.
import { useEffect } from "react";

const HIGHLIGHT_MS = 4000;

export default function TeamFocus() {
  useEffect(() => {
    let timer = 0;
    const focus = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const card = id && document.getElementById(id);
      if (!card) return;
      // After the page has laid out (images, fonts), so the card lands below the header.
      requestAnimationFrame(() => card.scrollIntoView({ behavior: "smooth", block: "center" }));
      card.setAttribute("data-focused", "");
      clearTimeout(timer);
      timer = setTimeout(() => card.removeAttribute("data-focused"), HIGHLIGHT_MS);
    };
    focus();
    window.addEventListener("hashchange", focus);
    return () => {
      window.removeEventListener("hashchange", focus);
      clearTimeout(timer);
    };
  }, []);
  return null;
}
