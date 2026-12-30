// Mutates a groove into a new beat of the same style: mutate(groove, seed). The same seed always gives the same beat.
//
// What makes a style recognizable stays put: the backbeat, kicks on the beat, and timekeepers such as claves, bells and gongs.
// Tunes are rewritten from notes the style already uses at that point in the loop, so they still fit the chords.
import { isPitched, lengthOf, lowest } from './band.js';

const LOW = /^(808|dirt808|sub|bass|ebass|slap|upright|tuba|log|acid|wobble)$/, HATS = /^(hat|tick|shaker|ride)$/;
// Close cousins for beats built on an 808 or a sub, where producers swap sounds freely.
const COUSINS = { bells: [['pluck', 'Pluck'], ['epiano', 'Keys']], pluck: [['bells', 'Bells'], ['arp', 'Arp']], epiano: [['bells', 'Bells'], ['pluck', 'Pluck']], arp: [['pluck', 'Pluck']] };
// Chords played as rhythm rather than held, and the hand drums that improvise over the others.
const STABS = /^(stab|organ|piano|epiano|supersaw|brass|electric|muted|power)$/, HANDS = /^(skin|tabla|hands)$/;
const isNote = c => c !== '.' && c !== '_', pitch = c => parseInt(c, 36);

function dice(seed) {
  let a = seed >>> 0;
  const next = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { next, chance: p => next() < p, pick: list => list[Math.floor(next() * list.length)], upTo: n => Math.floor(next() * (n + 1)), mix: list => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; } };
}

/** The steps from `from`, with a note that was still ringing at the cut struck again. */
function cut(steps, from, size) {
  const out = steps.slice(from, from + size);
  if (out[0] === '_') { let i = from; while (i > 0 && steps[i] === '_') i--; if (isNote(steps[i])) out[0] = steps[i]; }
  return out;
}

/** A new line for one section: the rhythm shifts a little, strong beats keep their notes, the rest wander through the section's notes. */
function tune(old, whole, per, d) {
  const here = [...new Set(old.filter(isNote).map(pitch))].sort((a, b) => a - b), all = [...new Set(whole.filter(isNote).map(pitch))].sort((a, b) => a - b);
  const notes = here.length > 2 ? here : all; if (!here.length || notes.length < 2) return old;
  const out = [...old];
  for (let i = 1; i < out.length; i++) {
    if (i % per === 0) continue;
    if (isNote(out[i]) && out[i - 1] === '.' && d.chance(.22)) { out[i - 1] = out[i]; out[i] = '_'; }      // comes in early
    else if (isNote(out[i]) && d.chance(.13)) out[i] = out[i - 1] === '.' ? '.' : '_';                       // left out
    else if (out[i] === '.' && per > 1 && i % per === Math.floor(per / 2) && d.chance(.2)) out[i] = '?';     // an extra note
  }
  const near = n => notes.reduce((b, x, i) => Math.abs(x - n) < Math.abs(notes[b] - n) ? i : b, 0);
  let at = near(here[0]), last = null;
  return out.map((c, i) => {
    if (!isNote(c)) return c;
    if (c !== '?' && i % (per * 2) === 0 && !d.chance(.25)) at = near(pitch(c));
    else { const step = d.pick([-2, -1, -1, 1, 1, 2, 0]); at += step; if (at < 0 || at >= notes.length) at -= step * 2; at = Math.max(0, Math.min(notes.length - 1, at)); }
    if (notes[at] === last && d.chance(.5)) at = at ? at - 1 : 1;
    return (last = notes[at]).toString(36);
  });
}

/** The bass keeps its notes and moves its rhythm: a pickup, a repeat or a rest between the beats. */
function low(old, per, d) {
  const out = [...old]; let root = null;
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (i % per === 0) { if (isNote(c)) root = c; continue; }
    if (isNote(c)) { if (out[i - 1] !== '_' && d.chance(.3) && i % per > 1 && !isNote(out[i - 1])) { out[i - 1] = c; out[i] = '_'; } else if (d.chance(.15)) out[i] = '_'; root = c; }
    else if (root && d.chance(per > 2 ? .1 : .06)) out[i] = root;
  }
  return out;
}

function hats(old, per, rolls, d) {
  const out = [...old], thin = d.chance(.3);
  return out.map((c, i) => {
    const on = i % per === 0;
    if (c === '.') return !on && d.chance(thin ? .05 : .16) ? '-' : c;
    if (!on && thin && d.chance(.3)) return '.';
    if (rolls && !on && d.chance(.13)) return d.pick(['r', 'r', 't', 'q']);
    if ('rtq'.includes(c) && d.chance(.5)) return 'x';
    return c;
  });
}

function kicks(old, per, d) {
  const out = [...old], loose = out.map((c, i) => isNote(c) && i % per ? i : -1).filter(i => i >= 0);
  // Four on the floor has no loose kicks, and that is the point of it.
  if (!loose.length) return old;
  for (const i of loose) {
    if (!d.chance(.45)) continue;
    const to = i + d.pick([-2, -1, 1, 2]), c = out[i];
    if (d.chance(.25)) out[i] = '.'; else if (to > 0 && to < out.length && to % per && out[to] === '.') { out[i] = '.'; out[to] = c; }
  }
  return out;
}

function fill(old, per, d) {
  const out = [...old];
  for (let i = out.length - per; i < out.length; i++) if (out[i] === '.' && i % per && d.chance(.4)) out[i] = '-';
  return out;
}

/** The busiest hand drum is the one that talks: it trades open and closed strokes and fills some gaps. */
function talk(old, per, d) {
  return old.map((c, i) => {
    if (i % per === 0) return c;
    if (c === '.') return d.chance(.16) ? '-' : c;
    if (d.chance(.12)) return '.';
    return d.chance(.2) ? { x: 'o', o: 'x', '-': 'x' }[c] ?? c : c;
  });
}

/** Each line in turn listens to the ones under it, and steps off any note a half step away from what they are holding. */
export function settle(parts, shifts, fixed) {
  const ringing = (steps, i) => { for (let n = 0; n < steps.length; n++) { const c = steps[(i - n + steps.length) % steps.length]; if (c === '.') return null; if (c !== '_') return pitch(c); } return null; };
  const rubs = (a, b) => [1, 11].includes(((a - b) % 12 + 12) % 12);
  const tuned = parts.map((p, i) => i).filter(i => isPitched(parts[i].voice)).sort((a, b) => fixed[b] - fixed[a] || LOW.test(parts[b].voice) - LOW.test(parts[a].voice));
  tuned.forEach((k, n) => {
    if (fixed[k] || !n) return;
    const steps = [...parts[k].steps], pool = [...new Set(steps.filter(isNote).map(pitch))].sort((a, b) => a - b), under = tuned.slice(0, n);
    for (let i = 0; i < steps.length; i++) {
      if (!isNote(steps[i])) continue;
      let length = 1; while (i + length < steps.length && steps[i + length] === '_') length++;
      const below = []; for (let j = i; j < i + length; j++) for (const u of under) { const v = ringing(parts[u].steps, j); if (v !== null) below.push(v + shifts[u]); }
      const cost = x => below.filter(b => rubs(x + shifts[k], b)).length, now = pitch(steps[i]);
      steps[i] = pool.reduce((best, x) => cost(x) - cost(best) || Math.abs(x - now) - Math.abs(best - now) ? (cost(x) < cost(best) || (cost(x) === cost(best) && Math.abs(x - now) < Math.abs(best - now)) ? x : best) : best, now).toString(36);
    }
    parts[k] = { ...parts[k], steps: steps.join('') };
  });
  return parts;
}

function once(groove, d) {
  const { per, parts } = groove, total = lengthOf(groove), twice = total <= 32 ? 2 : 1, voices = parts.map(p => p.voice);
  const whole = n => total % n === 0 && (total / n) % per === 0, count = whole(4) && total / 4 >= 8 ? 4 : whole(2) ? 2 : 1, size = total / count;
  // Every tuned part is cut and rejoined in the same order, so tune, bass and chords always agree.
  const lap = again => count === 4 ? [0, ...d.mix([1, 2, 3])] : count === 2 && again && d.chance(.35) ? [0, 0] : count === 2 ? [0, 1] : [0];
  const first = lap(false), order = twice === 2 ? [...first, ...(count === 4 && d.chance(.6) ? first : lap(true))] : first;
  const modern = voices.some(v => /^(808|dirt808|sub)$/.test(v)), rolls = modern && voices.some(v => /^(hat|tick)$/.test(v));
  const talker = parts.filter(p => HANDS.test(p.voice)).sort((a, b) => [...b.steps].filter(isNote).length / b.steps.length - [...a.steps].filter(isNote).length / a.steps.length)[0];
  const key = d.pick([-4, -3, -2, -1, 1, 2, 3]), hook = d.chance(.55);
  const fixed = parts.map(p => !!p.chord || /^(drone|didgeridoo|throat|timpani)$/.test(p.voice));
  return {
    ...groove, bpm: Math.round(groove.bpm * (.95 + d.next() * .1)),
    parts: settle(parts.map(p => {
      const steps = Array.from({ length: total }, (_, i) => p.steps[i % p.steps.length]);
      if (!isPitched(p.voice)) {
        const change = p === talker ? s => talk(s, per, d) : p.voice === 'kick' ? s => kicks(s, per, d) : HATS.test(p.voice) ? s => hats(s, per, rolls, d) : /^(snare|crack|clap)$/.test(p.voice) ? s => d.chance(.5) ? fill(s, per, d) : s : s => s;
        const a = change(steps); return { ...p, steps: (twice === 2 ? [...a, ...(d.chance(.5) ? a : change(steps))] : a).join('') };
      }
      const held = p.chord || /^(drone|didgeridoo|throat|timpani)$/.test(p.voice), made = new Map();
      const line = order.flatMap((from, i) => {
        const old = cut(steps, from * size, size); if (held && !STABS.test(p.voice)) return old;
        // A hook comes back when its section does; otherwise each pass is new.
        const id = hook ? from : i; if (!made.has(id)) made.set(id, held || LOW.test(p.voice) ? low(old, per, d) : tune(old, steps, per, d));
        return made.get(id);
      });
      const swap = modern && !held && COUSINS[p.voice] && d.chance(.45) ? d.pick(COUSINS[p.voice].filter(([v]) => !voices.includes(v))) : null;
      return { ...p, ...(swap && { voice: swap[0], label: parts.some(o => o.label === swap[1]) ? p.label : swap[1] }), shift: (p.shift ?? 0) + key + (swap ? lowest(p.voice) - lowest(swap[0]) : 0), steps: line.join('') };
    }), parts.map(p => (p.shift ?? 0) + (lowest(p.voice) ?? 0)), fixed),
  };
}

const same = (a, b) => { const n = Math.max(lengthOf(a), lengthOf(b)); return a.parts.every((p, k) => { const q = b.parts[k].steps; for (let i = 0; i < n; i++) if (p.steps[i % p.steps.length] !== q[i % q.length]) return false; return true; }); };

export function mutate(groove, seed) {
  const d = dice(seed);
  let out; for (let i = 0; i < 8; i++) { out = once(groove, d); if (!same(groove, out)) break; }
  return out;
}
