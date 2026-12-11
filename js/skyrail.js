// Deep time's camera, moved the way maps and 3D viewers are: zoom towards what you point at,
// turn the view round the spot you press, move it with a right-drag, click or tap to choose.
// Depth is the year, so zooming in is going back in time.
//
//   computer: wheel or trackpad scroll (or pinch) zooms towards the pointer; sideways scroll
//             moves sideways; left-drag turns the view round the light or spot under the
//             pointer when pressed (sideways round, up and down over); right-drag, middle-drag,
//             or Shift/Ctrl/Alt-drag moves the view; double-click zooms in
//   phone:    one finger moves the view (and flings it); pinch zooms towards the fingers; a
//             two-finger twist turns; the two fingers moving together move the view; a double tap
//             zooms in
//
// The camera looks at a target from `dist` away, `polar` radians off the axis of the years, at
// `azim` round it, on the side of `facing` (+1: nearer now, looking back into the past; -1:
// turned round, looking forward). Turning and tilting swing the camera round the target.

const POLAR_MIN = 0.04;
// Up to side-on to the years; looking straight up or down is kept out by apply().
const POLAR_MAX = Math.PI / 2 - 0.001;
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
export function createRail({ camera, canvas, bounds, depthAt = () => null, nearest = () => null, look = () => 150, isOverLight = () => false, onPivot = () => {}, pointAt = () => null, reduceMotion = () => false, onInput = () => {} }) {
  const V = camera.position.constructor;
  const state = { x: 0, y: 0, z: 0, dist: 600, azim: -Math.PI / 2, polar: 0.1, facing: 1 };
  const vel = new V(0, 0, 0);
  let flight = null;
  const pointers = new Map();
  let gesture = null;
  let dragged = false;
  let lastTap = null;
  let lastWheel = 0;
  let streak = 0;
  // Where you were before each jump, so Back can return there.
  const history = [];
  let lastInputAt = 0;
  const remember = () => {
    const last = history[history.length - 1];
    if (last && Math.hypot(last.x - state.x, last.y - state.y, last.z - state.z) < 30 && Math.abs(wrap(last.azim - state.azim)) < 0.2) return;
    history.push({ ...state });
    if (history.length > 24) history.shift();
  };
  // When the camera last moved, so the view can keep quiet while it moves.
  let movedAt = 0;

  const apply = () => {
    movedAt = performance.now();
    // Never quite straight up or down, where the camera's own "up" would be lost.
    const side = Math.abs(Math.sin(state.azim));
    if (side * Math.sin(state.polar) > 0.94) state.polar = Math.asin(Math.min(1, 0.94 / side));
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
    // The start of a new run of moves is a place to come back to.
    const now = performance.now();
    if (now - lastInputAt > 1200) remember();
    lastInputAt = now;
    onInput(kind);
  };
  // How far off the nearest lights in front are: zooming and dragging go at a pace set by it.
  const near = () => Math.max(40, Math.min(1400, nearest() ?? 300));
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
  // Zoom towards a point on the screen by some wheel notches (positive: in). It goes mostly
  // straight ahead and partly towards the pointer, so you do not swing out of the sky, at a
  // steady pace set by the nearest lights: slower among them, faster across empty years, and
  // never stopping short (to go to someone, click them).
  const zoomAt = (clientX, clientY, notches, { glide = true } = {}) => {
    const r = ray(clientX, clientY);
    const f = forward();
    const dir = new V(r.x * 0.55 + f.x * 0.45, r.y * 0.55 + f.y * 0.45, r.z * 0.55 + f.z * 0.45).normalize();
    const p = local(clientX, clientY);
    const under = depthAt(p.x, p.y);
    const ref = Math.min(under ?? Infinity, near() * 1.3);
    const step = notches * Math.max(6, Math.min(140, ref * 0.17));
    // From far off, what you turn round comes in towards the lights as you near them.
    if (notches > 0 && state.dist > look()) pivotAt(Math.max(look(), Math.min(state.dist, near())));
    move(dir.x * step, dir.y * step, dir.z * step, glide);
  };
  // Move the view across the screen, so that what was under the pointer stays under it.
  const panBy = (dx, dy, depth) => {
    const scale = (depth ?? Math.max(80, Math.min(900, near()))) / focal();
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
  // The point in the sky under the pointer: the light there if there is one, else where the
  // line of sight passes the axis of the years, else a little way in.
  const pivotUnder = (clientX, clientY) => {
    const p = local(clientX, clientY);
    // The light you pressed on, exactly, so it stays under the pointer as the view turns.
    const hit = pointAt(p.x, p.y);
    if (hit) return new V(hit.x, hit.y, hit.z);
    const r = ray(clientX, clientY);
    const f = forward();
    const depth = depthAt(p.x, p.y);
    let t = depth != null ? depth / Math.max(0.2, r.x * f.x + r.y * f.y + r.z * f.z) : null;
    if (t == null) {
      const { cx = 0, cy = 0 } = bounds();
      const across = r.x * r.x + r.y * r.y;
      if (across > 0.01) {
        const at = -((camera.position.x - cx) * r.x + (camera.position.y - cy) * r.y) / across;
        if (at > 40 && at < 3000) t = at;
      }
    }
    if (t == null) t = near();
    return camera.position.clone().addScaledVector(r, t);
  };
  // Set the camera from where it stands and what it looks at.
  const setFrom = (eye, target) => {
    const off = eye.clone().sub(target);
    const dist = off.length() || 1;
    off.multiplyScalar(1 / dist);
    state.x = target.x;
    state.y = target.y;
    state.z = target.z;
    state.dist = dist;
    state.facing = off.z >= 0 ? 1 : -1;
    state.polar = Math.acos(Math.min(1, Math.abs(off.z)));
    if (state.polar > 0.002) state.azim = Math.atan2(off.y, off.x);
  };
  const turnAbout = (v, axis, angle) => {
    // Rodrigues: v cos + (k × v) sin + k (k · v)(1 − cos)
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    const kv = axis.x * v.x + axis.y * v.y + axis.z * v.z;
    return new V(
      v.x * c + (axis.y * v.z - axis.z * v.y) * sn + axis.x * kv * (1 - c),
      v.y * c + (axis.z * v.x - axis.x * v.z) * sn + axis.y * kv * (1 - c),
      v.z * c + (axis.x * v.y - axis.y * v.x) * sn + axis.z * kv * (1 - c),
    );
  };
  // Turn the whole view round a point: sideways round the upright through it, up and down over
  // it. The point stays where it was on the screen.
  const orbit = (dx, dy, pivot) => {
    const eye = camera.position.clone();
    const target = new V(state.x, state.y, state.z);
    const up = new V(0, 1, 0);
    let e = turnAbout(eye.clone().sub(pivot), up, -dx * 0.004);
    let t = turnAbout(target.clone().sub(pivot), up, -dx * 0.004);
    // Over: about the camera's own right-hand direction after the turn.
    const look = t.clone().sub(e).normalize();
    const right = new V(-look.z, 0, look.x);
    if (right.lengthSq() > 1e-6) {
      right.normalize();
      const e2 = turnAbout(e, right, -dy * 0.004);
      const t2 = turnAbout(t, right, -dy * 0.004);
      const look2 = t2.clone().sub(e2).normalize();
      // Not over the top: keep clear of looking straight up or down.
      if (Math.abs(look2.y) < 0.9) {
        e = e2;
        t = t2;
      }
    }
    setFrom(e.add(pivot), t.add(pivot));
    apply();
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
    // A steady run of scrolling speeds up, so a careful notch stays small and a long scroll
    // goes far; a pause starts slow again.
    const now = performance.now();
    streak = now - lastWheel < 140 ? Math.min(streak + 1, 30) : 0;
    lastWheel = now;
    const speed = 1 + Math.min(1.6, streak * 0.06);
    // A trackpad pinch comes as a wheel with ctrl held, in small steps.
    const notches = Math.max(-3, Math.min(3, (-dy / 100) * (event.ctrlKey ? 3 : 1))) * speed;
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
    // A mouse turns the view round the spot pressed; a right, middle or modified drag moves it.
    // (On a touch screen one finger moves the view, as before.)
    const mouse = event.pointerType === "mouse";
    const panning = mouse && (event.button === 1 || event.button === 2 || event.shiftKey || event.altKey || event.ctrlKey);
    const orbiting = mouse && !panning;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, t: performance.now(), type: event.pointerType, orbiting, pivot: orbiting ? pivotUnder(event.clientX, event.clientY) : null, depth: depthAt(p.x, p.y), vx: 0, vy: 0, lt: performance.now() });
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
    // A press that moves a little (more on a touch screen, and for unsteady hands) is a drag,
    // not a click.
    if (!dragged && Math.hypot(p.x - p.sx, p.y - p.sy) < (p.type === "touch" ? 12 : 8)) return;
    if (!dragged) {
      input("drag");
      if (p.orbiting) onPivot({ x: p.sx, y: p.sy });
    }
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
        const reach = Math.max(80, Math.min(500, gesture.depth ?? near()));
        const step = Math.max(-200, Math.min(200, reach * 0.8 * (1 - 1 / factor)));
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
    if (p.orbiting) orbit(dx, dy, p.pivot);
    else pan(dx, dy, p.depth);
  };
  const onUp = (event) => {
    const p = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (p?.orbiting) onPivot(null);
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
    /** Whether a finger or button is down on the sky now. */
    get pressing() {
      return pointers.size > 0;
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
    fly(next, ms = 1100, { remembered = true } = {}) {
      stopFlight();
      if (remembered) remember();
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
    /** Back to where you were before the last jump or run of moves. Resolves false if none. */
    back() {
      const prev = history.pop();
      if (!prev) return Promise.resolve(false);
      onInput("back");
      return this.fly(prev, 900, { remembered: false });
    },
    get canGoBack() {
      return history.length > 0;
    },
    /** Note where you are now as a place to come back to (before a drag along the gauge). */
    mark() {
      remember();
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
