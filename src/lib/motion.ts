import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// Section reveals for the marketing pages: GSAP and ScrollTrigger, loaded only
// with those pages. Timing comes from the feel.
const FEELS = {
  conservative: {
    ease: "power3.out",
    entrance: 0.7,
    frame: 0.9,
    stagger: 0.06,
    start: "top 110%",
    lerp: 0.15,
  },
  creative: {
    ease: "expo.out",
    entrance: 0.9,
    frame: 1.1,
    stagger: 0.06,
    start: "top 110%",
    lerp: 0.12,
  },
};
/** The site's motion feel; switch it here. */
export const FEEL = "creative" as const;
export const MOTION = FEELS[FEEL];
export const MEDIA = {
  desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
  mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
};
export const SPLIT = {
  type: "lines",
  mask: "lines",
  linesClass: "split-line",
  autoSplit: true,
} as const;

const reduced = () => matchMedia(MEDIA.reduced).matches;
let started = false;
/** Register the GSAP plugins and settle the page's hidden states. Safe to call often. */
export function initMotion() {
  if (typeof window === "undefined") return;
  if (!started) {
    started = true;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    // A refresh cancels the smooth jump to a #hash link; land it at once,
    // unless the browser restores a position (reload, back) or the visitor moved.
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const moved = new AbortController();
    if (nav?.type === "reload" || nav?.type === "back_forward") moved.abort();
    const once = { once: true, passive: true };
    for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
      addEventListener(type, () => moved.abort(), once);
    }
    const land = () => {
      ScrollTrigger.refresh();
      const target = document.querySelector(":target");
      if (!target || moved.signal.aborted) return;
      const html = document.documentElement;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      target.scrollIntoView();
      html.style.scrollBehavior = prev;
    };
    if (document.readyState === "complete") requestAnimationFrame(land);
    else addEventListener("load", land, { once: true });
    document.fonts.ready.then(land);
    // Late start: the pre-paint script gave up and showed every [data-m].
    // What is on screen or above it stays shown with no entrance; the rest
    // hides again and still enters.
    const html = document.documentElement;
    if (!html.classList.contains("js-motion") && !reduced()) {
      document.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => {
        if (el.getBoundingClientRect().top >= innerHeight) return;
        el.dataset.mSeen = "";
        el.style.opacity = "1";
        // An older globals block also hid frames with a clip.
        if (el.dataset.m === "frame") el.style.clipPath = "none";
      });
      html.classList.add("js-motion");
    }
    html.dataset.motionReady = "1";
  }
}

/** Lines rise through padded masks and fade in over the same move. */
export function riseLines(
  tl: gsap.core.Timeline,
  el: Element,
  lines: Element[],
  at: number
) {
  tl.set(el, { opacity: 1 }, at).fromTo(
    lines,
    { yPercent: 130, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration: MOTION.entrance,
      stagger: MOTION.stagger,
    },
    at
  );
}

const revealOnce = {
  toggleActions: "play none none none",
  onLeave(trigger: ScrollTrigger) {
    // Removing a trigger during refresh can invalidate ScrollTrigger's index.
    queueMicrotask(() => {
      if (trigger.animation?.scrollTrigger === trigger)
        trigger.kill(false, true);
    });
  },
};

/**
 * Section entrances: one timeline per `[data-group]` in `root`, played once as
 * it nears the viewport, using transform and opacity only. Each element's
 * `data-m` picks its entrance: `frame` (fades in as its media settles),
 * `split` (lines rise), `fade` (opacity only), `rise` (moves up 24px),
 * `scale` (grows from 96%). Unmarked elements have no entrance. Parts play in
 * page order; `[data-count]` numbers count up once, when fully in view. Every hidden state
 * ends visible, also after a font re-split. Reduced motion and elements a late
 * start already showed get no entrance.
 */
export function revealGroups(root: HTMLElement) {
  initMotion();
  if (reduced()) return;
  const nested = root.querySelectorAll<HTMLElement>("[data-group]");
  const groups = root.matches("[data-group]") ? [root, ...nested] : [...nested];
  groups.forEach((group) => {
    const own = (sel: string) =>
      Array.from(group.querySelectorAll<HTMLElement>(sel)).filter(
        (el) => el.closest("[data-group]") === group && !("mSeen" in el.dataset)
      );
    const frames = own('[data-m="frame"]');
    const splits = own('[data-m="split"]');
    const parts = own('[data-m="fade"], [data-m="rise"], [data-m="scale"]');
    const counts = own("[data-count]");
    const trigger = { trigger: group, start: MOTION.start, ...revealOnce };
    const at = frames.length ? 0.2 : 0;
    const fadeAt = at + (splits.length ? 0.35 : 0);
    const tl = gsap.timeline({
      defaults: { ease: MOTION.ease },
      scrollTrigger: trigger,
    });
    frames.forEach((f) => {
      // An older globals block hid frames with a clip; clear it.
      gsap.set(f, { clipPath: "none" });
      tl.fromTo(f, { opacity: 0 }, { opacity: 1, duration: MOTION.frame }, 0);
      const media = f.querySelector("img, video");
      if (media)
        tl.fromTo(
          media,
          { scale: 1.08 },
          { scale: 1, duration: MOTION.frame + 0.3 },
          0
        );
    });
    const from = { fade: {}, rise: { y: 24 }, scale: { scale: 0.96 } };
    const to = { fade: {}, rise: { y: 0 }, scale: { scale: 1 } };
    parts.forEach((el, i) => {
      const m = el.dataset.m as keyof typeof from;
      tl.fromTo(
        el,
        { opacity: 0, ...from[m] },
        { opacity: 1, ...to[m], duration: MOTION.entrance },
        fadeAt + i * MOTION.stagger
      );
    });
    counts.forEach((el) => {
      const end = Number(el.dataset.count);
      const final = el.textContent ?? "";
      const decimals = Number(el.dataset.decimals ?? 0);
      const show = (v: number) =>
        (el.dataset.prefix ?? "") +
        v.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }) +
        (el.dataset.suffix ?? "");
      // Hold the final width so the line never shifts while digits change.
      if (getComputedStyle(el).display === "inline")
        el.style.display = "inline-block";
      el.style.fontVariantNumeric = "tabular-nums";
      el.style.minWidth = `${el.offsetWidth}px`;
      const n = { v: 0 };
      // Show the real number when a count ends or stops: the tween hears a
      // matchMedia cleanup, the timeline a killed trigger.
      const settle = () => void (el.textContent = final);
      // Build the count before ScrollTrigger measures and starts it.
      gsap
        .timeline({
          scrollTrigger: { trigger: el, start: "bottom bottom", ...revealOnce },
          onInterrupt: settle,
        })
        .fromTo(
          n,
          { v: 0 },
          {
            v: end,
            duration: 1,
            ease: "power2.out",
            immediateRender: false,
            onUpdate: () => void (el.textContent = show(n.v)),
            onComplete: settle,
            onInterrupt: settle,
          }
        );
    });
    // Each heading owns its timeline, so a re-split rebuilds only that heading.
    splits.forEach((el, i) => {
      SplitText.create(el, {
        ...SPLIT,
        onSplit: (s) => {
          const lines = gsap.timeline({
            defaults: { ease: MOTION.ease },
            scrollTrigger: trigger,
          });
          riseLines(lines, el, s.lines as Element[], at + i * 0.15);
          return lines;
        },
      });
    });
  });
}

export { gsap, ScrollTrigger, SplitText };
