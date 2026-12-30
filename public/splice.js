// Splices two genres: the made-up genre itself, the beat it would have, and the real genres nearest to it. No DOM in here.
import { isPitched, lengthOf, lowest } from './band.js';
import { grooveFor } from './grooves.js';
import { settle } from './mutate.js';

/* ---------- addresses ---------- */
// #splice=trap+shoegaze&beat=123&swap=1&name=My%20genre, or up to four genres with how much of each: #splice=trap+salsa+jazz&mix=50.30.20. Everything needed to hear and see it again is in the link.
const LONGEST = 40;
export const tidy = name => [...String(name ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, LONGEST).join('').trim();
export function readSplice(graph, hash) {
  const said = /^splice=([a-z0-9-]+(?:\+[a-z0-9-]+){1,3})((?:&.*)?)$/.exec(hash); if (!said) return null;
  const all = said[1].split('+').map(s => graph.bySlug.get(s)), [a, b, ...rest] = all; if (all.includes(undefined) || new Set(all).size < all.length) return null;
  const more = new URLSearchParams(said[2]), beat = Number(more.get('beat')), mix = (more.get('mix') ?? '').split('.').map(Number), fair = mix.length === all.length && mix.every(n => Number.isInteger(n) && n >= 0 && n <= 100) && mix.some(n => n > 0);
  return { a, b, beat: Number.isInteger(beat) && beat > 0 && beat < 2 ** 32 ? beat : 0, swap: more.get('swap') === '1', name: tidy(more.get('name')), ...(rest.length && { rest }), ...(fair && { mix }) };
}
/** Every genre in a splice, two to four of them. */
export const genresIn = s => [s.a, s.b, ...(s.rest ?? [])];
export function writeSplice(graph, { a, b, rest, mix, beat, swap, name }) {
  return 'splice=' + genresIn({ a, b, rest }).map(i => graph.nodes[i].slug).join('+') + (mix ? `&mix=${mix.join('.')}` : '') + (beat ? `&beat=${beat}` : '') + (swap ? '&swap=1' : '') + (name ? `&name=${encodeURIComponent(name)}` : '');
}

/* ---------- the genre ---------- */
export const plainName = (graph, ...ids) => ids.map(i => graph.nodes[i].name).join(' × ');
/** Adds the made-up genre to the end of the list. Its parents never learn about it, so the real map stays as it was. */
export function born(graph, { a, b, rest, name }) {
  const { nodes } = graph, all = genresIn({ a, b, rest }), known = nodes.find(n => n.made && n.made.all.join() === all.join());
  const node = known ?? { i: nodes.length, slug: writeSplice(graph, { a, b, rest }), when: '', order: 9999, family: nodes[a].family, place: '', links: all.length, wikidata: '', musicbrainz: '', aka: [], parents: all.map(to => ({ to, type: 2 })), kids: [], made: { a, b, all } };
  if (!known) nodes.push(node);
  node.name = name || plainName(graph, ...all); node.desc = name ? plainName(graph, ...all) : '';
  return node;
}

/* ---------- what is already out there ---------- */
const FUSION = 2, CURATED = 3;
/** The genre these two already made together, if there is one. A genre with a long list of parents doesn't count, and the links filled in late are only asked when the others know nothing. */
export function already(graph, a, b) {
  const find = key => {
    const both = graph.nodes[a].kids.map(k => k.to).filter(i => i !== a && i !== b).map(i => ({ i, by: graph.nodes[i][key] })).filter(c => [a, b].every(x => c.by.some(p => p.to === x)))
      .map(c => ({ i: c.i, parents: c.by.length, fused: c.by.filter(p => (p.to === a || p.to === b) && (p.type === FUSION || p.type === CURATED)).length }));
    return both.filter(c => c.parents <= 3 || (c.fused === 2 && c.parents <= 5)).sort((x, y) => y.fused - x.fused || x.parents - y.parents || graph.nodes[y.i].links - graph.nodes[x.i].links)[0]?.i;
  };
  return find('first') ?? find('parents') ?? null;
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
/** Real genres that sit between these, nearest first. */
export function nearest(graph, ids, most = 8) {
  const from = ids.map(i => reach(graph, i)), out = [];
  for (const n of graph.nodes) {
    // Every road leads to the biggest genres, so being big counts against a match.
    if (ids.includes(n.i) || n.made || from.some(r => !r[n.i])) continue;
    out.push([from.reduce((m, r) => m * r[n.i], 1) ** (1 / ids.length) / (n.parents.length + n.kids.length + 4) ** .6, n.i]);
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
  const bpm = Math.round(Math.sqrt(beat.bpm * song.bpm));
  return { id: 'splice', name: 'Splice', bpm, per, swing: hits.length ? beat.swing : song.swing, parts: join(parts, per), kind, turned, from: [beat.id, song.id], drummer: hits.length ? beat.drummer ?? beat.id : song.id };
}
/** Parts from different places made into one loop: no two names alike, one length for all, and no notes that rub. */
function join(parts, per) {
  parts = parts.slice(0, 8);
  const seen = new Map(); parts = parts.map(p => { const k = p.label.toLowerCase(), n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return n > 1 ? { ...p, label: `${p.label} ${n}` } : p; });
  // Long enough for every part to come around, up to four bars of four.
  const lcm = parts.reduce((m, p) => m * p.steps.length / gcd(m, p.steps.length), per), total = lcm <= per * 16 ? lcm : Math.ceil(Math.max(...parts.map(p => p.steps.length)) / per) * per;
  parts = parts.map(p => ({ ...p, steps: Array.from({ length: total }, (_, i) => p.steps[i % p.steps.length]).join('').replace(/^_+/, m => '.'.repeat(m.length)) }));
  const tuned = parts.filter(p => isPitched(p.voice));
  if (tuned.length > 1) parts = settle(parts, parts.map(p => (p.shift ?? 0) + (lowest(p.voice) ?? 0)), parts.map(p => !!p.chord));
  return parts;
}
/** Up to four styles in one beat. list: [{ groove, w }], where w says how much of each. The heaviest brings the drums and bass; tunes are shared out by weight, and anyone left over adds a drum of their own. */
export function mixBeat(list) {
  const on = list.filter(x => x.w > 0).sort((x, y) => y.w - x.w), all = on.reduce((n, x) => n + x.w, 0); if (on.length === 1) return { ...on[0].groove, from: [on[0].groove.id], kind: 'one', shares: [on[0]] };
  const lead = on.find(x => drums(x.groove).length) ?? on[0], fit = on.map(x => { let g = x.groove; if (g.bpm / lead.groove.bpm > 1.45) g = { ...g, bpm: g.bpm / 2 }; else if (lead.groove.bpm / g.bpm > 1.45) g = doubled(g); return { ...x, g, tunes: tunes(g).map(p => regrid(p, g.per, lead.groove.per)), hits: drums(g).map(p => regrid(p, g.per, lead.groove.per)) }; });
  const home = fit.find(x => x.groove === lead.groove), low = [home, ...fit].map(x => x.tunes.find(p => LOWS.test(p.voice))).find(Boolean), kit = home.hits.slice(0, 4), room = 8 - kit.length - (low ? 1 : 0) - Math.min(1, on.length - 1), songs = fit.map(x => ({ x, left: x.tunes.filter(p => !LOWS.test(p.voice)), got: 0 })), picked = [];
  // One tune at a time to whoever is furthest behind their share.
  for (let n = 0; n < Math.min(4, room); n++) { const next = songs.filter(s => s.left.length).sort((s, t) => (t.x.w / all) * (n + 1) - t.got - ((s.x.w / all) * (n + 1) - s.got))[0]; if (!next) break; picked.push(next.left.shift()); next.got++; }
  const extra = fit.filter(x => x !== home && x.w / all >= .15).map(x => x.hits.find(p => !/^(kick|snare|crack|clap|hat|tick)$/.test(p.voice) && !kit.some(q => q.voice === p.voice))).filter(Boolean);
  return { id: 'splice', name: 'Splice', bpm: Math.round(Math.exp(fit.reduce((n, x) => n + Math.log(x.g.bpm) * x.w / all, 0))), per: lead.groove.per, swing: lead.groove.swing, parts: join([...kit, ...extra.slice(0, 2), ...(low ? [low] : []), ...picked], lead.groove.per), kind: 'mix', from: fit.map(x => x.groove.id), drummer: lead.groove.drummer ?? lead.groove.id, shares: songs.filter(s => s.got).map(s => list.find(y => y.groove === s.x.groove)), lead: list.find(y => y.groove === lead.groove) };
}

/** The spliced beat with who gave what, in the genres' own names. */
export function beatFor(graph, { a, b, rest, mix, swap }) {
  if (rest?.length || mix) {
    const all = genresIn({ a, b, rest }), groove = mixBeat(all.map((i, k) => ({ groove: grooveFor(graph, i).groove, w: mix?.[k] ?? 50, i }))), names = l => [...new Set(l.map(x => graph.nodes[x.i].name))];
    groove.credit = groove.kind === 'one' ? `All ${names(groove.shares)[0]}` : `Drums from ${names([groove.lead])[0]}` + (groove.shares.length ? `, melody from ${names(groove.shares).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : ''); return { groove, own: true };
  }
  // Hip-hop and electronic styles live in their drums, so they bring them unless told otherwise.
  const name = i => graph.nodes[i].name, weight = i => ({ r: 2, e: 2, p: 1 })[graph.nodes[i].family] ?? 0, first = (weight(b) > weight(a)) !== !!swap ? b : a, other = first === a ? b : a;
  const A = grooveFor(graph, a), B = grooveFor(graph, b), groove = spliceBeat(grooveFor(graph, first).groove, grooveFor(graph, other).groove), [drum, song] = groove.turned ? [other, first] : [first, other];
  groove.credit = groove.kind === 'both' ? `Drums from ${name(drum)}, melody from ${name(song)}` : `Parts from ${name(a)} and ${name(b)}`;
  groove.canSwap = groove.kind === 'both' && !groove.turned && drums(A.groove).length > 0 && tunes(A.groove).length > 0 && drums(B.groove).length > 0 && tunes(B.groove).length > 0;
  return { groove, own: true };
}
