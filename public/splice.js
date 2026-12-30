// Splices two genres: the made-up genre itself, the beat it would have, and the real genres nearest to it. No DOM in here.
import { isPitched, lengthOf, lowest } from './band.js';
import { grooveFor } from './grooves.js';
import { settle } from './mutate.js';

/* ---------- addresses ---------- */
// #splice=trap+shoegaze&beat=123&swap=1&name=My%20genre. Everything needed to hear and see it again is in the link.
const LONGEST = 40;
export const tidy = name => [...String(name ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, LONGEST).join('').trim();
export function readSplice(graph, hash) {
  const said = /^splice=([a-z0-9-]+)\+([a-z0-9-]+)((?:&.*)?)$/.exec(hash); if (!said) return null;
  const a = graph.bySlug.get(said[1]), b = graph.bySlug.get(said[2]); if (a === undefined || b === undefined || a === b) return null;
  const more = new URLSearchParams(said[3]), beat = Number(more.get('beat'));
  return { a, b, beat: Number.isInteger(beat) && beat > 0 && beat < 2 ** 32 ? beat : 0, swap: more.get('swap') === '1', name: tidy(more.get('name')) };
}
export function writeSplice(graph, { a, b, beat, swap, name }) {
  return `splice=${graph.nodes[a].slug}+${graph.nodes[b].slug}` + (beat ? `&beat=${beat}` : '') + (swap ? '&swap=1' : '') + (name ? `&name=${encodeURIComponent(name)}` : '');
}

/* ---------- the genre ---------- */
export const plainName = (graph, a, b) => `${graph.nodes[a].name} × ${graph.nodes[b].name}`;
/** Adds the made-up genre to the end of the list. Its parents never learn about it, so the real map stays as it was. */
export function born(graph, { a, b, name }) {
  const { nodes } = graph, known = nodes.find(n => n.made && n.made.a === a && n.made.b === b);
  const node = known ?? { i: nodes.length, slug: writeSplice(graph, { a, b }), when: '', order: 9999, family: nodes[a].family, place: '', links: 2, wikidata: '', musicbrainz: '', aka: [], parents: [{ to: a, type: 2 }, { to: b, type: 2 }], kids: [], made: { a, b } };
  if (!known) nodes.push(node);
  node.name = name || plainName(graph, a, b); node.desc = name ? plainName(graph, a, b) : '';
  return node;
}

/* ---------- what is already out there ---------- */
const FUSION = 2, CURATED = 3;
/** The genre these two already made together, if there is one. A genre with a long list of parents doesn't count. */
export function already(graph, a, b) {
  const of = i => new Map(graph.nodes[i].kids.map(k => [k.to, k.type])), A = of(a), B = of(b);
  const both = [...A.keys()].filter(i => B.has(i) && i !== a && i !== b).map(i => ({ i, fused: [A.get(i), B.get(i)].filter(t => t === FUSION || t === CURATED).length, parents: graph.nodes[i].parents.length }));
  const real = both.filter(c => c.parents <= 3 || (c.fused === 2 && c.parents <= 5)).sort((x, y) => y.fused - x.fused || x.parents - y.parents || graph.nodes[y.i].links - graph.nodes[x.i].links)[0];
  return real?.i ?? null;
}

/** How easily you'd end up at every genre by wandering out from this one and often starting over. */
function reach(graph, start) {
  const n = graph.nodes.length; let at = new Float64Array(n), sum = new Float64Array(n); at[start] = 1;
  for (let step = 0; step < 5; step++) {
    const next = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (!at[i]) continue;
      const { parents, kids } = graph.nodes[i], ways = parents.length + kids.length; if (!ways) continue;
      const share = at[i] * .7 / ways; for (const { to } of parents) next[to] += share; for (const { to } of kids) next[to] += share;
    }
    for (let i = 0; i < n; i++) sum[i] += next[i]; at = next;
  }
  return sum;
}
/** Real genres that sit between the two, nearest first. */
export function nearest(graph, a, b, most = 8) {
  const A = reach(graph, a), B = reach(graph, b), out = [];
  for (const n of graph.nodes) {
    // Every road leads to the biggest genres, so being big counts against a match.
    if (n.i === a || n.i === b || n.made || !A[n.i] || !B[n.i]) continue;
    out.push([Math.sqrt(A[n.i] * B[n.i]) / (n.parents.length + n.kids.length + 4) ** .6, n.i]);
  }
  return out.sort((x, y) => y[0] - x[0]).slice(0, most).map(x => x[1]);
}
/** Artists on record in both genres, or in the closest subgenres of both. */
export function bridging(graph, artists, a, b, most = 12) {
  const score = root => {
    const out = new Map(), add = (id, w) => { const g = artists.genres[graph.nodes[id].slug]; if (g) for (const [k, list] of Object.entries(g)) list.forEach((p, i) => out.set(p, Math.max(out.get(p) ?? 0, w * (k === 'hear' ? 1 - i / 60 : 1)))); };
    for (const { to } of graph.nodes[root].kids) add(to, .5); add(root, 1); return out;
  };
  const A = score(a), B = score(b);
  return [...A].filter(([p]) => B.has(p)).map(([p, w]) => [w * B.get(p), p]).sort((x, y) => y[0] - x[0]).slice(0, most).map(x => x[1]);
}

/* ---------- the beat ---------- */
const LOWS = /^(808|dirt808|sub|bass|ebass|slap|upright|tuba|log|acid|wobble)$/;
const drums = g => g.parts.filter(p => !isPitched(p.voice)), tunes = g => g.parts.filter(p => isPitched(p.voice));
/** The same beat written on twice as fine a grid at twice the tempo, so a slow style can meet a fast one. */
const doubled = g => ({ ...g, bpm: g.bpm * 2, parts: g.parts.map(p => ({ ...p, steps: [...p.steps].map(c => c + (isPitched(p.voice) && c !== '.' ? '_' : '.')).join('') })) });
/** A part moved from one count to another, such as a waltz-like three into four. */
function regrid(p, from, to) {
  if (from === to) return p;
  const n = Math.ceil(p.steps.length / from) * to, out = Array(n).fill('.');
  [...p.steps].forEach((c, i) => { if (c === '.') return; const at = Math.min(n - 1, Math.round(i / from * to)); if (c !== '_' || out[at] === '.') out[at] = c; });
  // A held note stays held through any step the new count adds.
  if (isPitched(p.voice)) for (let i = 1; i < n; i++) if (out[i] === '.' && out[i - 1] !== '.' && p.steps[Math.min(p.steps.length - 1, Math.floor(i / to * from))] === '_') out[i] = '_';
  if (out[0] === '_') out[0] = '.';
  return { ...p, steps: out.join('') };
}
const gcd = (x, y) => y ? gcd(y, x % y) : x;

/** Drums from one style, melody from the other, at a tempo between them. */
export function spliceBeat(beat, song) {
  let turned = false;
  // Some styles have no drums, and some have nothing else.
  if ((!drums(beat).length && drums(song).length) || (!tunes(song).length && tunes(beat).length)) { [beat, song] = [song, beat]; turned = true; }
  if (beat.bpm / song.bpm > 1.45) song = doubled(song); else if (song.bpm / beat.bpm > 1.45) beat = doubled(beat);
  const hits = drums(beat), per = hits.length ? beat.per : song.per, fit = (list, g) => list.map(p => regrid(p, g.per, per));
  const back = fit(hits, beat), lead = fit(tunes(song), song), own = fit(tunes(beat), beat), low = own.find(p => LOWS.test(p.voice));
  let parts, kind = 'both';
  if (!lead.length) { kind = 'drums'; const extra = fit(drums(song), song).filter(p => !back.some(q => q.voice === p.voice)); parts = [...back, ...extra.slice(0, 3)]; }
  else if (!back.length) { kind = 'tunes'; parts = [...lead, ...(low ? own.filter(p => p === low) : own.slice(-1))]; }
  else {
    // The bass plays the melody's notes on the drum style's own bass, because that sound is half of the style.
    const line = lead.findIndex(p => LOWS.test(p.voice));
    if (low && line >= 0) lead[line] = { ...lead[line], label: low.label, voice: low.voice, args: low.args, shift: (lead[line].shift ?? 0) + lowest(lead[line].voice) - lowest(low.voice) };
    parts = [...back, ...(low && line < 0 ? [low] : []), ...lead];
  }
  parts = parts.slice(0, 8);
  const seen = new Map(); parts = parts.map(p => { const k = p.label.toLowerCase(), n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return n > 1 ? { ...p, label: `${p.label} ${n}` } : p; });
  // Long enough for every part to come around, up to four bars of four.
  const lcm = parts.reduce((m, p) => m * p.steps.length / gcd(m, p.steps.length), per), total = lcm <= per * 16 ? lcm : Math.ceil(Math.max(...parts.map(p => p.steps.length)) / per) * per;
  parts = parts.map(p => ({ ...p, steps: Array.from({ length: total }, (_, i) => p.steps[i % p.steps.length]).join('').replace(/^_+/, m => '.'.repeat(m.length)) }));
  const tuned = parts.filter(p => isPitched(p.voice));
  if (tuned.length > 1) parts = settle(parts, parts.map(p => (p.shift ?? 0) + (lowest(p.voice) ?? 0)), parts.map(p => !!p.chord));
  return { id: 'splice', name: 'Splice', bpm: Math.round(Math.sqrt(beat.bpm * song.bpm)), per, swing: hits.length ? beat.swing : song.swing, parts, kind, turned, from: [beat.id, song.id], drummer: hits.length ? beat.drummer ?? beat.id : song.id };
}

/** The spliced beat with who gave what, in the genres' own names. */
export function beatFor(graph, { a, b, swap }) {
  // Hip-hop and electronic styles live in their drums, so they bring them unless told otherwise.
  const name = i => graph.nodes[i].name, weight = i => ({ r: 2, e: 2, p: 1 })[graph.nodes[i].family] ?? 0, first = (weight(b) > weight(a)) !== !!swap ? b : a, other = first === a ? b : a;
  const A = grooveFor(graph, a), B = grooveFor(graph, b), groove = spliceBeat(grooveFor(graph, first).groove, grooveFor(graph, other).groove), [drum, song] = groove.turned ? [other, first] : [first, other];
  groove.credit = groove.kind === 'both' ? `Drums from ${name(drum)}, melody from ${name(song)}` : `Parts from ${name(a)} and ${name(b)}`;
  groove.canSwap = groove.kind === 'both' && !groove.turned && drums(A.groove).length > 0 && tunes(A.groove).length > 0 && drums(B.groove).length > 0 && tunes(B.groove).length > 0;
  return { groove, own: true };
}
