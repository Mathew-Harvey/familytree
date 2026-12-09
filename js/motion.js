/**
 * Motion that explains structure, with no library: the Web Animations API and
 * same-document View Transitions. Every function does nothing under reduced motion,
 * so the plain, instant page remains.
 */
import { prefersReducedMotion } from "./panzoom.js";

/** Swap a page inside a view transition where the browser has them. */
export function withTransition(swap, kind = "page") {
  if (!document.startViewTransition || prefersReducedMotion()) {
    swap();
    return;
  }
  document.documentElement.dataset.vt = kind;
  const transition = document.startViewTransition(swap);
  transition.finished.finally(() => { delete document.documentElement.dataset.vt; });
}

/** Where each fan sector sits now, so a re-centred fan can move from there. */
export function captureFan() {
  const slices = document.querySelectorAll("#fan-world .fan-sector .fan-slice");
  return new Map([...slices].map((slice) => [slice.parentNode.dataset.id, {
    a: Number(slice.dataset.a), b: Number(slice.dataset.b), r1: Number(slice.dataset.r1), r2: Number(slice.dataset.r2),
  }]));
}

/**
 * After d3's zoomable sunburst: each person's arc tweens from where it was to where
 * it is now. New faces fade in once the arcs have landed; labels follow.
 */
export function tweenFan(world, before, sectorPath, duration = 720) {
  if (!before?.size || prefersReducedMotion()) return;
  const svg = world.querySelector("svg.fan-svg");
  if (!svg) return;
  const cx = Number(svg.dataset.cx);
  const cy = Number(svg.dataset.cy);
  const items = [];
  for (const slice of world.querySelectorAll(".fan-sector .fan-slice")) {
    const to = { a: Number(slice.dataset.a), b: Number(slice.dataset.b), r1: Number(slice.dataset.r1), r2: Number(slice.dataset.r2) };
    const from = before.get(slice.parentNode.dataset.id);
    if (from) items.push({ slice, from, to });
    else slice.parentNode.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: duration * 0.7, fill: "backwards" });
  }
  if (!items.some(({ from, to }) => from.a !== to.a || from.r1 !== to.r1)) return;
  world.querySelectorAll(".fan-label, .fan-centre text, .fan-gen").forEach((text) => text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: duration * 0.85, fill: "backwards" }));
  const start = performance.now();
  const ease = (t) => 1 - (1 - t) ** 3;
  const frame = (now) => {
    const k = ease(Math.min(1, (now - start) / duration));
    for (const { slice, from, to } of items) {
      const at = (key) => from[key] + (to[key] - from[key]) * k;
      slice.setAttribute("d", sectorPath(cx, cy, at("r1"), at("r2"), at("a"), at("b")));
    }
    if (k < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Cards light in turn along the line, a beat after the line reaches them. */
export function glowCards(cards, stepOf, { step = 150, delay = 300 } = {}) {
  if (prefersReducedMotion()) return;
  for (const card of cards) {
    if (!card.animate) continue;
    card.animate([
      { boxShadow: "0 0 0 0 rgba(255, 214, 140, 0)" },
      { boxShadow: "0 0 0 7px rgba(255, 214, 140, 0.5)" },
      { boxShadow: "0 0 0 0 rgba(255, 214, 140, 0)" },
    ], { duration: 760, delay: delay + stepOf(card) * step, easing: "ease-out" });
  }
}
