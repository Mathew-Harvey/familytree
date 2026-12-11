// Deep time's camera, moved the way maps and 3D viewers are: zoom towards what you point at,
// drag to move the view, turn with a right-drag or a two-finger twist, click or tap to choose.
// Depth is the year, so zooming in is going back in time.
//
//   computer: wheel or trackpad scroll (or pinch) zooms towards the pointer; sideways scroll
//             moves sideways; left-drag moves the view; right-drag, or Shift/Ctrl/Alt-drag, turns
//             (sideways) and tilts (up and down); double-click zooms in
//   phone:    one finger moves the view (and flings it); pinch zooms towards the fingers; a
//             two-finger twist turns; the two fingers moving together move the view; a double tap
//             zooms in
//
// The camera looks at a target from `dist` away, `polar` radians off the axis of the years, at
// `azim` round it, on the side of `facing` (+1: nearer now, looking back into the past; -1:
// turned round, looking forward). Turning and tilting swing the camera round the target.

const POLAR_MIN = 0.04;
const POLAR_MAX = 1.18;
const GLIDE = 0.84; // how much of a zoom or a fling carries to the next frame
const DIST_MIN = 60;
const DIST_MAX = 2400;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const signed = (s) => (s.facing > 0 ? s.polar : Math.PI - s.polar);

/**
 * opts: { camera, canvas, bounds: () => ({ minZ, maxZ, cx, cy, maxR }),
 *         depthAt(x, y): depth of the nearest thing drawn near that point of the canvas, or null,
 *         isOverLight(): whether the pointer is over a light (a double-click there chooses it),
 *         reduceMotion: () => boolean, onInput(kind) } — onInput fires on any move by the visitor.
 */
export function createRail({ camera, canvas, bounds, depthAt = () => null, isOverLight = () => false, reduceMotion = () => false, onInput = () => {} }) {
  const V = camera.position.constructor;
  const state = { x: 0, y: 0, z: 0, dist: 600, azim: -Math.PI / 2, polar: 0.1, facing: 1 };
  const vel = new V(0, 0, 0);
  let flight = null;
  const pointers = new Map();
  let gesture = null;
  let dragged = false;
  let lastTap = null;
  // When the camera last moved, so the view can keep quiet while it moves.
  let movedAt = 0;

  const apply = () => {
    movedAt = performance.now();
    const sp = Math.sin(state.polar);
    camera.position.set(
      state.x + state.dist * sp * Math.cos(state.azim),
      state.y + state.dist * sp * Math.sin(state.azim),
      state.z + state.facing * state.dist * Math.cos(state.polar),
    );
    camera.lookAt(state.x, state.y, state.z);
    camera.updateMatrixWorld();
  };
  const clamp = () => {
    const { minZ, maxZ, cx = 0, cy = 0, maxR = 1600 } = bounds();
    if (state.z < minZ || state.z > maxZ) {
      state.z = Math.max(minZ, Math.min(maxZ, state.z));
      vel.z = 0;
    }
    const off = Math.hypot(state.x - cx, state.y - cy);
    if (off > maxR) {
      state.x = cx + ((state.x - cx) / off) * maxR;
      state.y = cy + ((state.y - cy) / off) * maxR;
      vel.x = 0;
      vel.y = 0;
    }
  };
  const stopFlight = () => {
    if (!flight) return;
    const done = flight.resolve;
    flight = null;
    done(false);
  };
  const input = (kind) => {
    stopFlight();
    onInput(kind);
  };
  const focal = () => (canvas.clientHeight || 600) / 2 / Math.tan((camera.fov * Math.PI) / 360);
  const local = (clientX, clientY) => {
    const box = canvas.getBoundingClientRect();
    return { x: clientX - box.left, y: clientY - box.top, w: box.width || 1, h: box.height || 1 };
  };
  // The direction from the camera through a point on the screen.
  const ray = (clientX, clientY) => {
    const p = local(clientX, clientY);
    const v = new V((p.x / p.w) * 2 - 1, -(p.y / p.h) * 2 + 1, 0.5).unproject(camera);
    return v.sub(camera.position).normalize();
  };
  const forward = () => new V(state.x - camera.position.x, state.y - camera.position.y, state.z - camera.position.z).normalize();
  // Keep the camera where it is but turn round a nearer point: what you zoomed towards.
  const pivotAt = (depth) => {
    const next = Math.max(DIST_MIN, Math.min(DIST_MAX, depth));
    if (Math.abs(next - state.dist) < 1) return;
    const f = forward();
    const eye = camera.position.clone();
    state.x = eye.x + f.x * next;
    state.y = eye.y + f.y * next;
    state.z = eye.z + f.z * next;
    state.dist = next;
  };
  const move = (dx, dy, dz, glide) => {
    if (glide && !reduceMotion()) {
      vel.x += dx * (1 - GLIDE);
      vel.y += dy * (1 - GLIDE);
      vel.z += dz * (1 - GLIDE);
      return;
    }
    state.x += dx;
    state.y += dy;
    state.z += dz;
    clamp();
    apply();
  };
  // Zoom towards a point on the screen by some wheel notches (positive: in). The step is a share
  // of the distance to what is there, so you slow as you near it and never fly through it.
  const zoomAt = (clientX, clientY, notches, { glide = true } = {}) => {
    const dir = ray(clientX, clientY);
    const p = local(clientX, clientY);
    const depth = depthAt(p.x, p.y);
    const reach = depth ?? Math.max(160, state.dist * 0.7);
    let step = notches * Math.max(3, Math.min(110, reach * 0.16));
    if (depth && step > 0) step = Math.min(step, Math.max(0, depth - 22));
    if (depth && notches > 0) pivotAt(Math.min(state.dist, Math.max(DIST_MIN, depth - step)));
    // Zooming out widens what you turn round, so the view does not swing about too near a point.
    if (notches < 0) pivotAt(Math.min(DIST_MAX, state.dist - step * 0.8));
    move(dir.x * step, dir.y * step, dir.z * step, glide);
  };
  // Move the view across the screen, so that what was under the pointer stays under it.
  const panBy = (dx, dy, depth) => {
    const scale = (depth ?? state.dist) / focal();
    const f = forward();
    let rx = -f.z;
    let rz = f.x;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl;
    rz /= rl;
    // up' = right × forward
    const ux = -rz * f.y;
    const uy = rz * f.x - rx * f.z;
    const uz = rx * f.y;
    return [(-dx * rx + dy * ux) * scale, dy * uy * scale, (-dx * rz + dy * uz) * scale];
  };
  const pan = (dx, dy, depth) => {
    const [x, y, z] = panBy(dx, dy, depth);
    move(x, y, z, false);
  };
  const turn = (dx, dy) => {
    state.azim = wrap(state.azim - dx * 0.006);
    state.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, state.polar + dy * 0.005));
    apply();
  };

  const onWheel = (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 400 : 1;
    const dy = event.deltaY * unit;
    const dx = event.deltaX * unit;
    input("wheel");
    // A trackpad pinch comes as a wheel with ctrl held, in small steps.
    const notches = Math.max(-3, Math.min(3, (-dy / 100) * (event.ctrlKey ? 3 : 1)));
    if (Math.abs(dy) >= Math.abs(dx)) zoomAt(event.clientX, event.clientY, notches);
    else pan(-dx, 0, null);
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const angle = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
  };
  const middle = () => {
    const list = [...pointers.values()];
    return { x: list.reduce((s, p) => s + p.x, 0) / list.length, y: list.reduce((s, p) => s + p.y, 0) / list.length };
  };
  const startTwo = () => {
    const mid = middle();
    const p = local(mid.x, mid.y);
    gesture = { spread: spread(), angle: angle(), mid, depth: depthAt(p.x, p.y) };
  };
  const onDown = (event) => {
    if (event.pointerType === "mouse" && event.button > 2) return;
    const p = local(event.clientX, event.clientY);
    const turning = event.pointerType === "mouse" && (event.button === 1 || event.button === 2 || event.shiftKey || event.altKey || event.ctrlKey);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, t: performance.now(), type: event.pointerType, turning, depth: depthAt(p.x, p.y), vx: 0, vy: 0, lt: performance.now() });
    dragged = false;
    vel.set(0, 0, 0);
    if (pointers.size === 2) startTwo();
  };
  const onMove = (event) => {
    const p = pointers.get(event.pointerId);
    if (!p) return;
    const dx = event.clientX - p.x;
    const dy = event.clientY - p.y;
    const now = performance.now();
    p.x = event.clientX;
    p.y = event.clientY;
    if (!dx && !dy) return;
    // A press that moves a few pixels is a drag, not a click.
    if (!dragged && Math.hypot(p.x - p.sx, p.y - p.sy) < 5) return;
    if (!dragged) input("drag");
    dragged = true;
    const dt = Math.max(1, now - p.lt);
    p.vx = p.vx * 0.5 + (dx / dt) * 0.5;
    p.vy = p.vy * 0.5 + (dy / dt) * 0.5;
    p.lt = now;
    if (pointers.size >= 2 && gesture) {
      // Two fingers: spread to zoom towards them, twist to turn, move together to move the view.
      const mid = middle();
      const s = spread();
      const a = angle();
      if (gesture.spread > 0 && s > 0) {
        const factor = s / gesture.spread;
        const reach = gesture.depth ?? Math.max(160, state.dist * 0.7);
        let step = reach * (1 - 1 / factor);
        if (gesture.depth && step > 0) step = Math.min(step, Math.max(0, gesture.depth - 22));
        const dir = ray(mid.x, mid.y);
        move(dir.x * step, dir.y * step, dir.z * step, false);
        if (gesture.depth) gesture.depth = Math.max(30, gesture.depth - step);
      }
      state.azim = wrap(state.azim + wrap(a - gesture.angle));
      pan(mid.x - gesture.mid.x, mid.y - gesture.mid.y, gesture.depth);
      gesture.spread = s;
      gesture.angle = a;
      gesture.mid = mid;
      apply();
      return;
    }
    if (p.turning || event.shiftKey) turn(dx, dy);
    else pan(dx, dy, p.depth);
  };
  const onUp = (event) => {
    const p = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (pointers.size === 2) startTwo();
    else gesture = null;
    if (!p) return;
    const now = performance.now();
    // A flick of one finger carries the view on.
    if (dragged && p.type === "touch" && pointers.size === 0 && now - p.lt < 80 && Math.hypot(p.vx, p.vy) > 0.25 && !reduceMotion()) {
      const [x, y, z] = panBy(p.vx * 16, p.vy * 16, p.depth);
      vel.set(x * 0.9, y * 0.9, z * 0.9);
    }
    // Two quick taps in one place zoom in there.
    if (!dragged && p.type !== "mouse" && now - p.t < 300) {
      if (lastTap && now - lastTap.t < 320 && Math.hypot(lastTap.x - p.x, lastTap.y - p.y) < 30) {
        lastTap = null;
        input("tap");
        zoomAt(p.x, p.y, 3);
      } else lastTap = { t: now, x: p.x, y: p.y };
    }
  };
  const onDouble = (event) => {
    if (isOverLight()) return;
    input("tap");
    zoomAt(event.clientX, event.clientY, 3);
  };
  const noMenu = (event) => event.preventDefault();
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("dblclick", onDouble);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  canvas.addEventListener("contextmenu", noMenu);
  canvas.style.touchAction = "none";

  return {
    get state() {
      return { ...state };
    },
    get flying() {
      return Boolean(flight);
    },
    /** performance.now() of the last camera move. */
    get movedAt() {
      return movedAt;
    },
    /** Begin a drag from something laid over the sky (a light's window), as if on the sky. */
    grab(event) {
      onDown(event);
    },
    /** Whether the press that just ended moved the view (so it was not a click). */
    get dragged() {
      return dragged;
    },
    /** Put the camera somewhere at once. */
    set(next) {
      stopFlight();
      vel.set(0, 0, 0);
      Object.assign(state, next);
      state.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, state.polar));
      clamp();
      apply();
    },
    /** Fly there; resolves true on arrival, false if the visitor took over or another flight began. */
    fly(next, ms = 1100) {
      stopFlight();
      vel.set(0, 0, 0);
      const to = { ...state, ...next };
      to.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, to.polar));
      if (reduceMotion() || ms <= 0) {
        Object.assign(state, to);
        apply();
        return Promise.resolve(true);
      }
      return new Promise((resolve) => {
        flight = { from: { ...state }, to, start: performance.now(), ms, resolve };
      });
    },
    /** Zoom towards the middle of the view (positive: in), for buttons and keys. */
    zoom(notches) {
      input("key");
      const box = canvas.getBoundingClientRect();
      zoomAt(box.left + box.width / 2, box.top + box.height / 2, notches);
    },
    /** Move the view across the screen by some pixels, for keys. */
    pan(dx, dy) {
      input("key");
      pan(dx, dy, null);
    },
    turn(radians) {
      input("key");
      state.azim = wrap(state.azim + radians);
      apply();
    },
    tilt(radians) {
      input("key");
      state.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, state.polar + radians));
      apply();
    },
    /** Face the other way along the years, keeping the target. */
    turnRound(ms = 900) {
      return this.fly({ facing: -state.facing }, ms);
    },
    /** Call once a frame. Returns true while the camera is moving. */
    tick(now = performance.now()) {
      if (flight) {
        const t = Math.min(1, (now - flight.start) / flight.ms);
        const k = ease(t);
        const { from, to } = flight;
        for (const key of ["x", "y", "z", "dist"]) state[key] = from[key] + (to[key] - from[key]) * k;
        state.azim = from.azim + wrap(to.azim - from.azim) * k;
        // One angle from "behind, looking back" (0) to "in front, looking forward" (π), so turning
        // round swings the camera smoothly through the side.
        const sp = signed(from) + (signed(to) - signed(from)) * k;
        state.facing = sp <= Math.PI / 2 ? 1 : -1;
        state.polar = sp <= Math.PI / 2 ? sp : Math.PI - sp;
        apply();
        if (t >= 1) {
          const done = flight.resolve;
          flight = null;
          done(true);
        }
        return true;
      }
      if (vel.lengthSq() > 0.0004) {
        state.x += vel.x;
        state.y += vel.y;
        state.z += vel.z;
        vel.multiplyScalar(GLIDE);
        clamp();
        apply();
        return true;
      }
      vel.set(0, 0, 0);
      return false;
    },
    destroy() {
      stopFlight();
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("dblclick", onDouble);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("contextmenu", noMenu);
    },
  };
}
