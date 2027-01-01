// Fingers on the map. On a phone the map fills the screen, so an up or down swipe has to scroll the page and a sideways one turns the scene.
// Opened full screen, every finger moves it: one turns and tilts, two slide and zoom. Pinching zooms towards the fingers. Once zoomed in, the map keeps every finger to itself until it is back at its full size.
import * as THREE from './vendor/three.js';

const UP = new THREE.Vector3(0, 1, 0), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** How far from its resting place the view may slide: not at all at full size, further the closer it is. */
export const reach = (dist, home, room = .36) => home * room * Math.max(0, 1 - dist / home);
/** Zoomed in enough that a swipe should move the map and not the page. */
export const isClose = (dist, home) => dist < home * .85;
/** Zooming that gives a little past either end, and less the further it is pulled. */
export function soft(d, to, lo, hi) {
  if (to > d && to > hi) return Math.min(hi * 1.25, d >= hi ? d * (to / d) ** .25 : hi * (to / hi) ** .25);
  if (to < d && to < lo) return Math.max(lo / 1.25, d <= lo ? d * (to / d) ** .25 : lo * (to / lo) ** .25);
  return to;
}
/** The name closest to a tap that hit nothing, or null when none is within reach of a fingertip. */
export function nearName(names, x, y, most = 24) {
  let best = null, top = most;
  for (const a of names.querySelectorAll('a')) { const b = a.getBoundingClientRect(), d = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)); if (d < top && b.width && +getComputedStyle(a).opacity > .3) { top = d; best = a; } }
  return best;
}
/** Two fingers as one: the point between them and the gap. */
export const pair = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) });

/** Turns a direction by yaw and tips it by tilt, never quite reaching straight up or down. */
const side = new THREE.Vector3();
export function lean(dir, yaw, tilt) {
  dir.applyAxisAngle(UP, yaw); if (!tilt) return dir;
  const from = dir.angleTo(UP); side.crossVectors(UP, dir).normalize(); return dir.applyAxisAngle(side, clamp(from + tilt, .1, Math.PI - .1) - from);
}

/** view() gives what is on screen now: { camera, controls, home: { target, dist }, flying, stop, steer, slides, pad }. steer(yaw, tilt) turns the view while it is on its way somewhere. */
export function fingers(canvas, names, { view, small, busy, changed, free = () => false }) {
  const right = new THREE.Vector3(), up = new THREE.Vector3(), move = new THREE.Vector3(), off = new THREE.Vector3();
  let last = null, start = null, moved = false, tap = null, speed = { x: 0, y: 0 }, glide = null, mid = { x: 0, y: 0 }, reel = false, still = false, flew = false, close = false, away = false, on = 0, at = 0;
  const room = v => reach(far(v), v.home.dist, v.room) + (free() ? v.home.dist * .3 : 0);
  const list = e => { const b = canvas.getBoundingClientRect(); return [...e.touches].slice(0, 2).map(t => ({ x: t.clientX - b.x, y: t.clientY - b.y })); };
  const far = v => v.camera.position.distanceTo(v.controls.target);
  const unit = (v, d = far(v)) => 2 * d * Math.tan(v.camera.fov * Math.PI / 360) / canvas.clientHeight; // how much of the world one pixel covers
  const slide = (v, x, y) => {
    right.setFromMatrixColumn(v.camera.matrixWorld, 0); up.setFromMatrixColumn(v.camera.matrixWorld, 1); move.copy(right).multiplyScalar(x).addScaledVector(up, y);
    const { target } = v.controls, was = target.distanceTo(v.home.target), most = Math.max(was, room(v));
    off.copy(target).add(move).sub(v.home.target).clampLength(0, most).add(v.home.target).sub(target); target.add(off); v.camera.position.add(off);
  };
  const turn = (v, x, y = 0) => {
    const yaw = -x * 3.4 / canvas.clientWidth, tilt = -y * 3.4 / canvas.clientHeight; if (v.flying) return v.steer(yaw, tilt);
    lean(off.copy(v.camera.position).sub(v.controls.target), yaw, tilt);
    v.camera.position.copy(v.controls.target).add(off); v.camera.lookAt(v.controls.target); v.camera.updateMatrixWorld();
  };
  /** One finger's worth of movement. Along a strand it slides up and down, unless the map is open, where it tilts as it does with a mouse. */
  const swing = (v, x, y) => { if (v.slides && !free()) { turn(v, x); if (y && !v.flying) slide(v, 0, y * unit(v)); } else turn(v, x, y); };
  /** The closest and furthest the view comes to rest. */
  const ends = v => [Math.min(v.controls.minDistance * 1.25, v.home.dist * .9), free() ? Math.max(v.home.dist * 1.02, Math.min(v.controls.maxDistance * .94, v.home.dist * 1.8)) : v.home.dist * 1.02];
  /** Brings the view to this distance, keeping what is under (x, y) where it is. A finger can pull it slightly past the ends. */
  const zoom = (v, to, x, y, pulled = false) => {
    const d = far(v), n = clamp(pulled ? soft(d, to, ...ends(v)) : to, v.controls.minDistance, v.controls.maxDistance), k = 1 - n / d, u = unit(v, d);
    off.copy(v.camera.position).sub(v.controls.target).multiplyScalar(n / d); v.camera.position.copy(v.controls.target).add(off);
    slide(v, (x - (canvas.clientWidth + v.pad.left - v.pad.right) / 2) * u * k, -(y - (canvas.clientHeight + v.pad.top - v.pad.bottom) / 2) * u * k);
  };
  const settle = () => {
    const v = view(); if (!v) return; const now = isClose(far(v), v.home.dist) && !v.flying;
    const astray = now || !v.flying && free() && (v.controls.target.distanceTo(v.home.target) > v.home.dist * .06 || far(v) > v.home.dist * 1.2 || !!v.slides && Math.abs(off.copy(v.camera.position).sub(v.controls.target).angleTo(UP) - Math.PI / 2) > .5);
    if (now !== close || astray !== away) { close = now; away = astray; changed(close, away); }
    // Read by the browser when a finger lands, so it only needs to be right between touches.
    if (!on) for (const t of [canvas, names]) { const want = small.matches && !close && !free() ? 'pan-y' : 'none'; if (t.style.touchAction !== want) t.style.touchAction = want; }
  };
  const down = e => {
    on = e.touches.length; last = list(e); if (on > 1 || !glide?.sure) glide = null; else glide.turned = true; speed = { x: 0, y: 0 }; at = e.timeStamp;
    reel = on === 1 && free() && !!tap && e.timeStamp - tap.t < 340 && Math.hypot(tap.x - last[0].x, tap.y - last[0].y) < 34; // tap, then hold and slide: zooming with one thumb
    if (on === 1) { moved = false; start = { ...last[0], t: e.timeStamp }; } else { moved = true; start ??= last[0]; view()?.stop(); }
  };
  const drag = e => {
    if (busy()) { if (e.cancelable) e.preventDefault(); return; }
    const v = view(), now = list(e); if (!v || !last || !start) return;
    if (now.length === 2 && last.length === 2) {
      if (e.cancelable) e.preventDefault(); const a = pair(last), b = pair(now), u = unit(v);
      still = true; mid = b; zoom(v, far(v) * a.gap / b.gap, b.x, b.y, true); slide(v, -(b.x - a.x) * u, (b.y - a.y) * u);
    } else if (now.length === 1 && last.length === 1) {
      const dx = now[0].x - last[0].x, dy = now[0].y - last[0].y, mine = !small.matches || close || free();
      if (!moved) { const x = Math.abs(now[0].x - start.x), y = Math.abs(now[0].y - start.y); if (Math.max(x, y) < 7) return; moved = true; if (!mine && y > x) { last = null; return; } }
      if (e.cancelable) e.preventDefault(); still = true;
      if (reel) { if (v.flying) v.stop(); glide = null; mid = start; zoom(v, far(v) * Math.exp(-dy * .009), start.x, start.y, true); } else {
        const dt = Math.max(8, e.timeStamp - at), y = mine ? dy : 0; swing(v, dx, y);
        speed = { x: speed.x * .5 + dx / dt * .5, y: speed.y * .5 + y / dt * .5 };
      }
    }
    last = now; at = e.timeStamp;
  };
  const lift = e => {
    if (e.timeStamp - at > 90) speed = { x: 0, y: 0 }; // held still before letting go
    on = e.touches.length; last = on ? list(e) : null; if (moved) tap = null; if (on) { speed = { x: 0, y: 0 }; return; }
    if (e.type === 'touchend' && start && !moved && e.timeStamp - start.t < 260 && e.target === canvas) {
      const v = view(); if (tap && e.timeStamp - tap.t < 340 && Math.hypot(tap.x - start.x, tap.y - start.y) < 34 && v && !v.flying) { tap = null; if (close) out(); else still = true, glide = { to: Math.max(ends(v)[0], v.home.dist * .42), x: start.x, y: start.y }; }
      else tap = { x: start.x, y: start.y, t: e.timeStamp };
    }
    start = null; reel = false; const v = moved && !glide && view();
    if (v && !v.flying) { const [lo, hi] = ends(v), d = far(v); if (d > hi * 1.003) { if (free()) glide = { to: hi, ...mid }; else rest(); } else if (d < lo * .997) glide = { to: lo, ...mid }; }
  };
  /** Back to the whole thing. */
  function out() { speed = { x: 0, y: 0 }; glide = { home: true }; }
  /** Back to its full size without touching the angle. A finger can turn it meanwhile, but not stop it halfway. */
  function rest() { out(); glide.sure = true; }
  /** How the view has been left, measured against its resting place, so it still fits when the screen changes size. */
  function pose() {
    const v = view(); if (!v || v.flying || !(close || away)) return null; const d = v.home.dist;
    return { from: v.home.target.clone(), k: far(v) / d, off: v.controls.target.clone().sub(v.home.target).divideScalar(d), dir: v.camera.position.clone().sub(v.controls.target).normalize() };
  }
  /** Returns to a pose, unless the map has moved on to something else since. */
  function back(p) { const v = view(); if (v && p && p.from.distanceTo(v.home.target) < v.home.dist * .08) { speed = { x: 0, y: 0 }; glide = { pose: p, sure: true }; } }
  for (const t of [canvas, names]) {
    t.addEventListener('touchstart', down, { passive: true }); t.addEventListener('touchmove', drag, { passive: false }); t.addEventListener('touchend', lift); t.addEventListener('touchcancel', lift);
    t.addEventListener('gesturestart', e => e.preventDefault()); // Safari would zoom the page itself
    t.addEventListener('contextmenu', e => { if (on || e.pointerType === 'touch') e.preventDefault(); });
  }
  return {
    out, rest, pose, back, settle,
    /** Whether the finger that just left was moving the map, and so didn't mean to open anything. */
    moved: () => moved,
    reset: () => { glide = null; still = false; speed = { x: 0, y: 0 }; },
    /** Once a frame: carries on a flick, a double tap or the way back out. True while the scene shouldn't turn by itself. */
    step(dt) {
      const v = view(); if (!v) return false; if (v.flying && !flew) still = false; flew = v.flying;
      if ((!on || glide?.sure) && !v.flying) {
        const k = 1 - Math.exp(-dt * 7);
        if (glide?.pose) { // once a finger has turned it, the angle is theirs
          const { pose: p } = glide, d = far(v), to = v.home.dist * p.k, n = d + (to - d) * k, goal = move.copy(p.off).multiplyScalar(v.home.dist).add(v.home.target);
          off.copy(v.camera.position).sub(v.controls.target).normalize(); const gap = glide.turned ? 0 : off.angleTo(p.dir); if (gap) off.lerp(p.dir, k).normalize(); off.multiplyScalar(n); v.controls.target.lerp(goal, k); v.camera.position.copy(v.controls.target).add(off); v.camera.lookAt(v.controls.target);
          if (Math.abs(d - to) < to * .004 && gap < .004 && v.controls.target.distanceTo(goal) < to * .004) glide = null;
        } else if (glide) {
          const d = far(v), to = glide.home ? v.home.dist : glide.to; if (Math.abs(d - to) < to * .008 && (!glide.home || v.controls.target.distanceTo(v.home.target) < to * .008)) glide = null;
          else { const n = d + (to - d) * k; if (glide.home) { off.copy(v.camera.position).sub(v.controls.target).multiplyScalar(n / d); v.controls.target.lerp(v.home.target, k); v.camera.position.copy(v.controls.target).add(off); } else zoom(v, n, glide.x, glide.y); }
        } else if (Math.hypot(speed.x, speed.y) > .01) {
          const ms = dt * 1000, x = speed.x * ms, y = speed.y * ms; swing(v, x, y);
          const f = Math.exp(-dt * 4.5); speed.x *= f; speed.y *= f;
        }
        const most = room(v), gone = v.controls.target.distanceTo(v.home.target);
        if (close !== null && last === null && gone > most + .01 && moved) { off.copy(v.home.target).sub(v.controls.target).multiplyScalar((1 - most / gone) * k); v.controls.target.add(off); v.camera.position.add(off); }
      }
      settle(); return on > 0 || close || still || Math.abs(speed.x) > .02;
    },
  };
}
