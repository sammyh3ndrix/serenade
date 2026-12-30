// Folds the beat's rings into an origami throwing star and back. Every ring becomes a smaller star inside the last.
const TIP = 1.3, NOTCH = .46, LEAN = 1.02, QUARTER = Math.PI / 2, OUT = 119;

/** How far out the star's edge is at an angle, on straight lines between its points and notches. */
function edge(angle) {
  const a = ((angle % QUARTER) + QUARTER) % QUARTER, [r1, a1, r2, a2] = a < LEAN ? [TIP, 0, NOTCH, LEAN] : [NOTCH, LEAN, TIP, QUARTER];
  return r1 * r2 * Math.sin(a2 - a1) / (r1 * Math.sin(a - a1) + r2 * Math.sin(a2 - a));
}

/** Where a point on a ring goes when the star is k folded (0 flat rings, 1 star), turned and scaled. */
export function place(angle, r, k, turn, scale) {
  // Inner rings trail behind, so the paper folds in on the diagonal.
  const reach = r * (1 + (edge(angle) - 1) * k) * scale, a = angle + turn - k * (1 - r / OUT) * .8;
  return [reach * Math.cos(a), reach * Math.sin(a)];
}

export function outline(r, k, turn, scale) {
  let d = '';
  // Points fall exactly on the tips and notches, so the corners stay sharp.
  for (let q = 0; q < 4; q++) for (const [from, to, n] of [[0, LEAN, 14], [LEAN, QUARTER, 8]]) for (let i = 0; i < n; i++) d += (d ? 'L' : 'M') + place(q * QUARTER + from + (to - from) * i / n, r, k, turn, scale).map(v => v.toFixed(1)).join(' ');
  return d + 'Z';
}

/** The star's folded faces, one lit and one shaded on each blade. */
export const FACES = [0, 1, 2, 3].flatMap(q => {
  const at = (a, r) => [r * OUT * Math.cos(a), r * OUT * Math.sin(a)].map(v => v.toFixed(1)).join(','), tip = at(q * QUARTER, TIP), hub = at(q * QUARTER + .35, .2);
  return [[`${tip} ${at(q * QUARTER + LEAN, NOTCH)} ${hub}`, 'lit'], [`${tip} ${hub} ${at((q - 1) * QUARTER + LEAN, NOTCH)}`, 'shade']];
});

const clamp = x => Math.max(0, Math.min(1, x)), smooth = x => x * x * x * (x * (x * 6 - 15) + 10);
export const TIME = 920, SWAP = .5, HIT = .6;
/** The fold at a moment from 0 to 1: closes, turns once at speed, then springs open just past flat. */
export function pose(t) {
  const shut = clamp(t / .36), wide = clamp((t - HIT) / (1 - HIT)), back = 1 - wide, k = t < HIT ? shut ** 2 * (3 - 2 * shut) : back ** 3 - .55 * wide * back ** 2;
  return { k, turn: smooth(t) * Math.PI * 2, scale: 1 - .42 * k };
}
