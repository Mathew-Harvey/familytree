/**
 * One gesture model for the tree and the fan.
 *
 * - Drag from anywhere, cards included, once the pointer has moved a few pixels.
 *   Until then the pointer is not captured, so a click still reaches the card or sector.
 * - Pinch on a touch screen, a trackpad pinch, Ctrl or Cmd with the wheel, or a mouse
 *   wheel all zoom about the pointer. A trackpad's two-finger scroll pans.
 * - Double-click, or double-tap on a touch screen, calls onDoubleTap.
 * - Moves are tweened here, frame by frame, so anything that follows the view
 *   (the generation labels) moves in step with it. Reduced motion jumps instead.
 */

const reduceMotion = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

export function prefersReducedMotion() {
  return Boolean(reduceMotion?.matches);
}

export function createPanZoom(viewport, world, options = {}) {
  const { min = 0.12, max = 3, onChange = () => {}, onTap = null, onDoubleTap = null, freeArea = null } = options;
  const state = { x: 0, y: 0, k: 1 };
  const clamp = (k) => Math.min(max, Math.max(min, k));
  let frame = 0;
  let settle = 0;

  const apply = () => {
    world.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.k})`;
    onChange(state);
  };
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  /** Move to a view. With animate, ease there over `duration` ms. */
  const set = (next, { animate = false, duration = 620 } = {}) => {
    stop();
    const target = { x: next.x ?? state.x, y: next.y ?? state.y, k: clamp(next.k ?? state.k) };
    if (!animate || reduceMotion.matches) {
      Object.assign(state, target);
      apply();
      return Promise.resolve();
    }
    const from = { ...state };
    const start = performance.now();
    world.classList.add("is-moving");
    return new Promise((resolve) => {
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        state.k = from.k * Math.pow(target.k / from.k, ease);
        state.x = from.x + (target.x - from.x) * ease;
        state.y = from.y + (target.y - from.y) * ease;
        apply();
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          frame = 0;
          world.classList.remove("is-moving");
          resolve();
        }
      };
      frame = requestAnimationFrame(step);
    });
  };

  const zoomAt = (px, py, factor, opts) => {
    const k = clamp(state.k * factor);
    const ratio = k / state.k;
    return set({ k, x: px - (px - state.x) * ratio, y: py - (py - state.y) * ratio }, opts);
  };

  /** The part of the viewport not covered by panels, in viewport pixels. */
  const area = () => {
    const box = freeArea ? freeArea() : null;
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    const left = box?.left ?? 0;
    const top = box?.top ?? 0;
    const right = box?.right ?? width;
    const bottom = box?.bottom ?? height;
    return { left, top, right, bottom, width: Math.max(80, right - left), height: Math.max(80, bottom - top), cx: (left + right) / 2, cy: (top + bottom) / 2 };
  };

  const zoomBy = (factor, opts = { animate: true, duration: 280 }) => {
    const free = area();
    return zoomAt(free.cx, free.cy, factor, opts);
  };

  /** Centre a world-space point in the free area, optionally at a new scale. */
  const centreOn = (wx, wy, k = state.k, opts = { animate: true }) => {
    const free = area();
    const scale = clamp(k);
    return set({ k: scale, x: free.cx - wx * scale, y: free.cy - wy * scale }, opts);
  };

  /** Fit a world-space box into the free area. */
  const fitBox = (box, { pad = 32, maxK = 1.2, minK = min, ...opts } = {}) => {
    const free = area();
    const k = Math.max(minK, Math.min(maxK, (free.width - pad * 2) / box.width, (free.height - pad * 2) / box.height));
    return centreOn(box.x + box.width / 2, box.y + box.height / 2, k, opts);
  };

  // Pointers: drag, pinch, tap and double-tap.
  const pointers = new Map();
  let gesture = null;
  let suppressClick = false;
  let lastTap = { time: 0, x: 0, y: 0 };
  const local = (event) => {
    const rect = viewport.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const startSingle = (event) => {
    gesture = { id: event.pointerId, sx: event.clientX, sy: event.clientY, ox: state.x, oy: state.y, moved: false, pinch: null };
  };

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    stop();
    world.classList.remove("is-moving");
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) startSingle(event);
    else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { ...(gesture || {}), moved: true, pinch: { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 } };
      for (const id of pointers.keys()) {
        try { viewport.setPointerCapture(id); } catch { /* pointer already gone */ }
      }
    }
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size >= 2 && gesture.pinch) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const rect = viewport.getBoundingClientRect();
      state.x += mx - gesture.pinch.mx;
      state.y += my - gesture.pinch.my;
      const k = clamp(state.k * (dist / gesture.pinch.dist));
      const ratio = k / state.k;
      const px = mx - rect.left;
      const py = my - rect.top;
      state.x = px - (px - state.x) * ratio;
      state.y = py - (py - state.y) * ratio;
      state.k = k;
      gesture.pinch = { dist, mx, my };
      apply();
      return;
    }
    if (event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.sx;
    const dy = event.clientY - gesture.sy;
    if (!gesture.moved && Math.hypot(dx, dy) > (event.pointerType === "mouse" ? 4 : 8)) {
      gesture.moved = true;
      try { viewport.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
      viewport.classList.add("is-dragging");
    }
    if (gesture.moved) {
      state.x = gesture.ox + dx;
      state.y = gesture.oy + dy;
      apply();
    }
  });
  const release = (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    const wasMoved = gesture?.moved;
    if (wasMoved) {
      suppressClick = true;
      clearTimeout(settle);
      settle = setTimeout(() => { suppressClick = false; }, 60);
    }
    if (pointers.size === 1) {
      // One finger left after a pinch: carry on dragging with it, without a jump.
      const [[id, point]] = [...pointers.entries()];
      gesture = { id, sx: point.x, sy: point.y, ox: state.x, oy: state.y, moved: true, pinch: null };
      return;
    }
    if (pointers.size === 0) {
      viewport.classList.remove("is-dragging");
      if (!wasMoved && event.type === "pointerup") {
        const now = performance.now();
        const isDouble = event.pointerType !== "mouse" && now - lastTap.time < 320 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30;
        lastTap = { time: isDouble ? 0 : now, x: event.clientX, y: event.clientY };
        if (isDouble && onDoubleTap) onDoubleTap(event, local(event));
        else if (onTap) onTap(event, local(event));
      }
      gesture = null;
    }
  };
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  // A drag that ends over a link must not follow it.
  viewport.addEventListener("click", (event) => {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }
  }, true);
  // Links and pictures would otherwise start the browser's own drag-and-drop.
  viewport.addEventListener("dragstart", (event) => event.preventDefault());
  if (onDoubleTap) {
    viewport.addEventListener("dblclick", (event) => {
      event.preventDefault();
      onDoubleTap(event, local(event));
    });
  }

  viewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    stop();
    const { x, y } = local(event);
    const lines = event.deltaMode !== 0;
    // A mouse wheel sends whole steps on one axis; a trackpad sends small, smooth deltas.
    const mouseWheel = lines || (event.deltaX === 0 && Math.abs(event.deltaY) >= 40 && Number.isInteger(event.deltaY));
    if (event.ctrlKey || event.metaKey || mouseWheel) {
      const dy = lines ? event.deltaY * 18 : event.deltaY;
      const rate = event.ctrlKey && !mouseWheel ? 0.011 : 0.0019;
      zoomAt(x, y, Math.exp(-dy * rate));
    } else {
      state.x -= event.deltaX;
      state.y -= event.deltaY;
      apply();
    }
  }, { passive: false });

  viewport.addEventListener("keydown", (event) => {
    if (event.target.closest("input, textarea, select")) return;
    const step = event.shiftKey ? 180 : 70;
    let handled = true;
    if (event.key === "+" || event.key === "=") zoomBy(1.2);
    else if (event.key === "-" || event.key === "_") zoomBy(1 / 1.2);
    else if (event.key === "ArrowLeft") set({ x: state.x + step }, { animate: true, duration: 180 });
    else if (event.key === "ArrowRight") set({ x: state.x - step }, { animate: true, duration: 180 });
    else if (event.key === "ArrowUp") set({ y: state.y + step }, { animate: true, duration: 180 });
    else if (event.key === "ArrowDown") set({ y: state.y - step }, { animate: true, duration: 180 });
    else handled = false;
    if (handled) event.preventDefault();
  });

  return { state, set, apply, zoomAt, zoomBy, centreOn, fitBox, area, stop };
}
