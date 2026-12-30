// Reading a hand: which fingers are up, and which layer of a beat each one could hold. No camera or page in here.
import { isPitched, lowest, CRACK, THUMP } from './band.js';

export const FINGERS = ['Thumb', 'Index finger', 'Middle finger', 'Ring finger', 'Little finger'], TIPS = [4, 8, 12, 16, 20];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)), scale = (v, lo, hi) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
/** How far each finger is open, 0 folded to 1 straight, from the 21 points of a hand (0 is the wrist, then four a finger from the thumb). */
export function openness(p) {
  // A thumb hardly bends. It folds by lying across the palm, so what counts is whether its tip is nearer the little finger than its base is.
  return TIPS.map((tip, f) => f ? scale(far(p[tip], p[0]) / far(p[tip - 2], p[0]), .95, 1.35) : scale(far(p[4], p[17]) / far(p[2], p[17]), .92, 1.22));
}
/** Remembers which fingers are up. A finger has to clearly move and stay there for a moment, so a shaky picture doesn't make the music flicker. */
export function createFingers(hold = 90) {
  let up = [true, true, true, true, true], since = [0, 0, 0, 0, 0];
  return { get up() { return up; }, set(next) { up = next.slice(); since = since.map(() => 0); },
    /** Returns true when a finger changed. */
    see(open, now) { let changed = false; up = up.map((was, f) => { const is = was ? open[f] > .35 : open[f] > .65; if (is === was) { since[f] = 0; return was; } since[f] ||= now; if (now - since[f] < hold) return was; since[f] = 0; changed = true; return is; }); return changed; } };
}

const ROLES = ['Drums', 'Bass', 'Melody', 'Percussion'];
const roleOf = p => isPitched(p.voice) ? (lowest(p.voice) <= 36 ? 1 : 2) : THUMP.test(p.voice) || CRACK.test(p.voice) ? 0 : 3;
/** Shares a beat's parts between five fingers: [{ name, parts: [which], finger }]. Drums come first, then bass, melody and percussion. Parts only share a finger when there are more than five. */
export function layersOf(parts) {
  let groups = ROLES.map((_, r) => ({ role: r, parts: parts.map((p, i) => i).filter(i => roleOf(parts[i]) === r) })).filter(g => g.parts.length);
  while (groups.length < Math.min(5, parts.length)) { const big = groups.reduce((a, g) => g.parts.length > a.parts.length ? g : a), at = groups.indexOf(big), cut = Math.ceil(big.parts.length / 2); groups.splice(at, 1, { role: big.role, parts: big.parts.slice(0, cut) }, { role: big.role, parts: big.parts.slice(cut) }); }
  // Thumbs are the hardest to fold, so one is only used when every finger is needed.
  const first = groups.length === 5 ? 0 : 1; return groups.map((g, k) => ({ parts: g.parts, finger: k + first, name: g.parts.length > 2 ? ROLES[g.role] : g.parts.map(i => parts[i].label).join(' and ') }));
}
