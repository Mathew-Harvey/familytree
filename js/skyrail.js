// The rail: Deep time's camera. It moves along the axis of the years and turns round it, and
// never drifts off sideways unless asked (right-drag or Shift-drag pans). Free rotation is where
// people get lost in 3D views; a designed path ("constrained navigation", Hanson and Wernert,
// 1997) keeps them oriented, so the time axis is the path.
//
// The camera looks at a target and stands `dist` from it, `polar` radians off the axis, at
// `azim` round it, on the side of `facing` (+1: standing nearer now, looking back into the past;
// -1: turned round, looking forward). Moving through time moves the target along z.
//
//   wheel / pinch, one-finger vertical swipe, arrow up and down: along the years
//   drag (mouse), one-finger sideways swipe, sideways wheel, arrow left and right: round the axis
//   vertical mouse drag, two-finger vertical drag: tilt between down the axis and across it
//   right-drag or Shift-drag: pan off the rail

const POLAR_MIN = 0.04;
const POLAR_MAX = 1.18;
const STEP = 0.3; // world units per pixel of wheel
const GLIDE = 0.82; // how much of the wheel's speed carries to the next frame

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const signed = (s) => (s.facing > 0 ? s.polar : Math.PI - s.polar);

/**
 * opts: { camera, canvas, bounds: () => ({ minZ, maxZ }), reduceMotion: () => boolean,
 *         onInput(kind) } — onInput fires on any user move (to stop a tour, close a hint).
 */
export function createRail({ camera, canvas, bounds, reduceMotion = () => false, onInput = () => {} }) {
  const state = { x: 0, y: 0, z: 0, dist: 600, azim: -Math.PI / 2, polar: 0.1, facing: 1 };
  let speed = 0;
  let flight = null;
  const pointers = new Map();
  let pinch = 0;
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
  };
  const clampZ = () => {
    const { minZ, maxZ } = bounds();
    if (state.z < minZ || state.z > maxZ) {
      state.z = Math.max(minZ, Math.min(maxZ, state.z));
      speed = 0;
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

  // Along the years, in the way you face: positive goes deeper into the past when facing back.
  const along = (units) => {
    if (reduceMotion()) {
      state.z -= units * state.facing;
      clampZ();
      apply();
    } else speed -= units * state.facing * (1 - GLIDE);
  };

  const onWheel = (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    // A trackpad pinch arrives as a wheel with ctrl held, in small steps.
    const dy = Math.max(-240, Math.min(240, event.deltaY * unit * (event.ctrlKey ? 4 : 1)));
    const dx = Math.max(-240, Math.min(240, event.deltaX * unit));
    input("wheel");
    if (Math.abs(dy) >= Math.abs(dx)) along(-dy * STEP);
    else {
      state.azim = wrap(state.azim - dx * 0.004);
      apply();
    }
  };
  const onDown = (event) => {
    if (event.button === 1) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, type: event.pointerType, pan: event.button === 2 || event.shiftKey });
    if (pointers.size === 2) pinch = spread();
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const pan = (dx, dy) => {
    // Across the screen, at the target's depth.
    const scale = (state.dist * 1.6) / Math.max(320, canvas.clientHeight);
    const fx = state.x - camera.position.x;
    const fy = state.y - camera.position.y;
    const fz = state.z - camera.position.z;
    const fl = Math.hypot(fx, fy, fz) || 1;
    // right = forward × up(0,1,0); up' = right × forward
    let rx = -fz / fl;
    let ry = 0;
    let rz = fx / fl;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl;
    rz /= rl;
    const ux = ry * (fz / fl) - rz * (fy / fl);
    const uy = rz * (fx / fl) - rx * (fz / fl);
    const uz = rx * (fy / fl) - ry * (fx / fl);
    state.x += (-dx * rx + dy * ux) * scale;
    state.y += (-dx * ry + dy * uy) * scale;
    state.z += (-dx * rz + dy * uz) * scale;
    clampZ();
  };
  const onMove = (event) => {
    const p = pointers.get(event.pointerId);
    if (!p) return;
    const dx = event.clientX - p.x;
    const dy = event.clientY - p.y;
    p.x = event.clientX;
    p.y = event.clientY;
    if (!dx && !dy) return;
    input("drag");
    if (pointers.size >= 2) {
      // Two fingers: spreading them goes on into the years; moving them together tilts.
      const now = spread();
      along((now - pinch) * 1.4);
      pinch = now;
      state.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, state.polar + (dy / 2) * 0.006));
    } else if (p.pan || event.shiftKey) pan(dx, dy);
    else if (p.type === "touch") {
      // One finger: sideways turns round the axis, up and down moves through the years
      // (drawing the years towards you takes you into them).
      state.azim = wrap(state.azim - dx * 0.008);
      along(dy * 1.1);
    } else {
      state.azim = wrap(state.azim - dx * 0.006);
      state.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, state.polar + dy * 0.005));
    }
    apply();
  };
  const onUp = (event) => {
    pointers.delete(event.pointerId);
    pinch = pointers.size === 2 ? spread() : 0;
  };
  const noMenu = (event) => event.preventDefault();
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointerdown", onDown);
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
    /** Put the camera somewhere at once. */
    set(next) {
      stopFlight();
      speed = 0;
      Object.assign(state, next);
      state.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, state.polar));
      clampZ();
      apply();
    },
    /** Fly there; resolves true on arrival, false if the visitor took over or another flight began. */
    fly(next, ms = 1100) {
      stopFlight();
      speed = 0;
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
    /** Move along the years by some world units (positive: the way you face). */
    nudge(units) {
      input("key");
      along(units);
    },
    turn(radians) {
      input("key");
      state.azim = wrap(state.azim + radians);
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
      if (Math.abs(speed) > 0.02) {
        state.z += speed;
        speed *= GLIDE;
        clampZ();
        apply();
        return true;
      }
      speed = 0;
      return false;
    },
    destroy() {
      stopFlight();
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("contextmenu", noMenu);
    },
  };
}
