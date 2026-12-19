import { useEffect, useRef, useState } from "react";
import { useShop } from "./common";
// Pause a carousel outside the viewport and during deliberate touch/keyboard navigation.
export function useShowcase(ref, advance, interval, phone = false) {
  const { paused } = useShop();
  const [stopped, stop] = useState(false);
  const callback = useRef(advance);
  useEffect(() => {
    callback.current = advance;
  }, [advance]);
  useEffect(() => {
    const el = ref.current;
    if (!el || stopped || paused) return;
    const media = matchMedia("(max-width: 760px)");
    let timer = 0,
      inView = false,
      held = false,
      over = false,
      focus = false;
    const clear = () => {
      window.clearTimeout(timer);
    };
    function start() {
      clear();
      if (
        document.hidden ||
        !inView ||
        held ||
        over ||
        focus ||
        (phone && !media.matches)
      )
        return;
      timer = window.setTimeout(() => {
        callback.current();
        start();
      }, interval);
    }
    function down() {
      held = true;
      clear();
    }
    function up() {
      if (held) {
        held = false;
        start();
      }
    }
    function enter(e) {
      if (e.pointerType === "mouse") {
        over = true;
        clear();
      }
    }
    function leave() {
      over = false;
      start();
    }
    function key(e) {
      if (e.target.matches(":focus-visible")) {
        focus = true;
        clear();
      }
    }
    function blur() {
      focus = false;
      start();
    }
    const view = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.24;
        start();
      },
      { threshold: [0, 0.24] },
    );
    view.observe(el);
    const events = [
      [el, "pointerdown", down],
      [el, "pointerenter", enter],
      [el, "pointerleave", leave],
      [el, "focusin", key],
      [el, "focusout", blur],
      [el, "wheel", start],
      [window, "pointerup", up],
      [window, "pointercancel", up],
      [document, "visibilitychange", start],
      [media, "change", start],
    ];
    events.forEach(([o, type, h]) =>
      o.addEventListener(type, h, { passive: true }),
    );
    return () => {
      clear();
      view.disconnect();
      events.forEach(([o, type, h]) => o.removeEventListener(type, h));
    };
  }, [paused, stopped, ref, interval, phone]);
  return { motion: !paused && !stopped, toggle: () => stop((v) => !v), paused };
}
export function advanceRail(ref) {
  const el = ref.current;
  if (!el || el.scrollWidth <= el.clientWidth + 1) return;
  const step = el.children[1]?.offsetLeft - el.children[0]?.offsetLeft;
  if (!step) return;
  const end = el.scrollWidth - el.clientWidth;
  const left =
    el.scrollLeft >= end - 2
      ? 0
      : Math.min(end, step * (1 + Math.round(el.scrollLeft / step)));
  el.scrollTo({ left, behavior: "smooth" });
}
