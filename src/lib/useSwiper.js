"use client";
// Starts Swiper (swiperjs.com) on server-rendered slides.
// Swiper's own React components create the instance during rendering and read the clock there, which
// Next.js doesn't allow in prerendered pages (cacheComponents). Here Swiper starts after mount, so
// the server HTML keeps all slides. Markup: .swiper (ref) > .swiper-wrapper > .swiper-slide, with
// the slide widths in CSS and the gap on .swiper-wrapper until Swiper has started.
import { useCallback, useEffect, useRef, useState } from "react";
import Swiper from "swiper";
import { A11y, Mousewheel } from "swiper/modules";

const INITIAL = { ready: false, index: 0, isStart: true, isEnd: true, visible: "" };

/** @param {{ gap: number, count: number }} options gap between slides in px, number of slides */
export function useSwiper({ gap, count }) {
  const ref = useRef(null);
  const instance = useRef(null);
  const [state, setState] = useState(INITIAL);

  useEffect(() => {
    const sync = (s) => {
      const next = { ready: true, index: s.activeIndex, isStart: s.isBeginning, isEnd: s.isEnd, visible: s.visibleSlidesIndexes?.join() ?? "" };
      setState((prev) => (Object.keys(next).every((k) => prev[k] === next[k]) ? prev : next));
    };
    const swiper = new Swiper(ref.current, {
      modules: [A11y, Mousewheel],
      slidesPerView: "auto",
      spaceBetween: gap,
      speed: 500,
      longSwipesRatio: 0.15, // a short, slow swipe is enough to go to the next slide
      watchSlidesProgress: true,
      mousewheel: { forceToAxis: true }, // sideways trackpad scrolling; vertical scrolls the page
      on: { afterInit: sync, progress: sync, slideChange: sync, resize: sync },
    });
    instance.current = swiper;
    return () => {
      instance.current = null;
      swiper.destroy(true, true);
    };
  }, [gap, count]);

  const prev = useCallback(() => instance.current?.slidePrev(), []);
  const next = useCallback(() => instance.current?.slideNext(), []);
  /** Is slide i inside the window? (all of them until Swiper has started) */
  const isVisible = (i) => !state.ready || state.visible.split(",").includes(String(i));

  return { ref, prev, next, isVisible, index: state.index, isStart: state.isStart, isEnd: state.isEnd };
}
