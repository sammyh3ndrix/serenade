// The artist galaxy as data: where every artist's star sits, who influenced whom, and the way from one to another. No DOM in here.
export const RADIUS = 34;
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\$/g, 's').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const rnd = seed => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const bell = seed => rnd(seed) + rnd(seed + .31) + rnd(seed + .67) - 1.5;

/** people is artists.json, map is galaxy.json, family(slug) says which family a genre belongs to. */
export function buildSky(people, map, family) {
  const stars = [...people.artists, ...map.people].map(([id, name, from, born, ended], i) => ({ i, id, name, from, born, ended, genres: [], up: [], down: [], fame: 0, x: 0, y: 0, z: 0 }));
  const regions = map.regions.map(([name, color, x, y, z, r], i) => ({ i, name, color, key: fold(name).replaceAll(' ', '-'), at: [x, y, z].map(v => v / 1000 * RADIUS), r: r / 1000 * RADIUS, genres: [], stars: 0 }));
  const genres = map.genres.map(([slug, x, y, z, region, head], n) => {
    const g = people.genres[slug], members = new Map(); regions[region].genres.push(n);
    for (const [role, worth] of [['shaped', 3], ['now', 3], ['hear', 1]]) (g[role] ?? []).forEach((p, n) => members.set(p, Math.max(members.get(p) ?? 0, worth + (role === 'hear' ? 1 - n / 24 : 0))));
    return { slug, family: family(slug), region, head, at: [x, y, z].map(v => v / 1000 * RADIUS), members };
  });
  map.people.forEach((p, n) => { for (const g of p[5]) genres[g].members.set(people.artists.length + n, 1.9); });
  genres.forEach((g, n) => { for (const [p, w] of g.members) { stars[p].genres.push([n, w]); stars[p].fame = Math.max(stars[p].fame, w); } });
  // A star lives in the one region it belongs to most, close to its main genre there and leaning toward the others. That keeps clumps and regions apart.
  for (const s of stars) {
    s.genres.sort((a, b) => b[1] - a[1]); const votes = new Map(); for (const [n, w] of s.genres) votes.set(genres[n].region, (votes.get(genres[n].region) ?? 0) + w);
    s.region = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0; const home = regions[s.region]; home.stars++; let all = 0; const main = genres[s.genres.find(([n]) => genres[n].region === s.region)?.[0]]?.at ?? home.at;
    for (const [n, w] of s.genres) if (genres[n].region === s.region) { all += w; s.x += genres[n].at[0] * w; s.y += genres[n].at[1] * w; s.z += genres[n].at[2] * w; }
    const wide = home.r * (.13 + .12 * rnd(s.i + .5)), d = ['x', 'y', 'z'].map((k, n) => main[n] * .78 + (all ? s[k] / all : main[n]) * .22 + bell(s.i + .1 + n / 10) * wide - home.at[n]), far = Math.hypot(...d) / home.r, k = far > 1 ? (1 + rnd(s.i + .8) * .06) / far : 1;
    s.x = home.at[0] + d[0] * k; s.y = home.at[1] + d[1] * k; s.z = home.at[2] + d[2] * k; s.family = genres[s.genres[0]?.[0]]?.family ?? 'p';
  }
  const links = map.links.map(([a, b, source, article]) => { const l = { to: a, from: b, source: map.sources[source][0], url: map.sources[source][1].replace('{}', encodeURIComponent(String(article).replaceAll(' ', '_'))) }; stars[b].down.push(l); stars[a].up.push(l); return l; });
  const power = i => stars[i].down.length;
  for (const s of stars) { s.down.sort((a, b) => power(b.to) - power(a.to)); s.up.sort((a, b) => power(b.from) - power(a.from)); s.size = 1 + .25 * s.fame + 1.15 * Math.log2(1 + s.down.length + s.up.length * .4); }
  // The fifty whose music reached the most others.
  const legends = stars.filter(s => s.down.length).sort((a, b) => b.down.length - a.down.length || b.fame - a.fame).slice(0, 50).map(s => s.i);
  return { stars, genres, regions, links, legends, lines: new Map(), byRegion: new Map(regions.map(r => [r.key, r.i])), byId: new Map(stars.map(s => [s.id, s.i])), bySlug: new Map(genres.map((g, i) => [g.slug, i])), ways: new Map() };
}

export function findStars(sky, text, most = 8) {
  const q = fold(text), hits = []; if (!q) return [];
  for (const s of sky.stars) {
    s.key ??= fold(s.name); const at = s.key.indexOf(q); if (at < 0) continue;
    hits.push([s.key === q ? 0 : at === 0 ? 1 : s.key[at - 1] === ' ' ? 2 : 3, -s.size, s.i]);
  }
  return hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, most).map(h => h[2]);
}

/** Everyone who traces back to an artist, however many steps away, as counts per decade: { all, decades: [[1960, 12], ...] }. */
export function legacy(sky, start) {
  const all = spread(sky, start, 'down', 99, Infinity).map(d => d.to), count = new Map(), mine = era(sky.stars[start]) ?? 0;
  for (const i of all) { const e = era(sky.stars[i]); if (e && e >= mine) { const d = Math.floor(e / 10) * 10; count.set(d, (count.get(d) ?? 0) + 1); } }
  return { all: all.length, decades: [...count].sort((a, b) => a[0] - b[0]) };
}
/** Everyone reached by following one direction: [{ link, from, to, step }], nearest first. */
export function spread(sky, start, way, steps, most) {
  const seen = new Set([start]), out = []; let edge = [start];
  for (let step = 0; step < steps && edge.length; step++) {
    const next = [];
    for (const i of edge) for (const l of sky.stars[i][way]) {
      const j = way === 'down' ? l.to : l.from; if (seen.has(j)) continue;
      if (out.length >= most) return out;
      seen.add(j); next.push(j); out.push({ link: l, from: i, to: j, step });
    }
    edge = next;
  }
  return out;
}

/** Roughly when someone came up: a band when it formed, a person at twenty. */
export const era = s => s.born ? s.born + 20 : s.from ?? null;
/** How the galaxy filled up: for every year from first to last, how many dated artists had come up by then, in all and per region. */
export function history(sky, last, first = 1900) {
  const years = Array.from({ length: last - first + 1 }, () => new Array(sky.regions.length).fill(0)); let undated = 0;
  for (const s of sky.stars) { const e = era(s); if (e === null) undated++; else years[Math.min(last, Math.max(first, e)) - first][s.region]++; }
  const fresh = years.map(y => y.reduce((a, b) => a + b, 0)), sum = years.map(y => [...y]); for (let y = 1; y < sum.length; y++) sum[y] = sum[y].map((n, r) => n + sum[y - 1][r]);
  const row = year => sum[Math.min(last, Math.max(first, Math.floor(year))) - first], total = row(last);
  return {
    first, last, undated, fresh, at: year => row(year).reduce((a, b) => a + b, 0), regions: row, share: (year, r) => total[r] ? row(year)[r] / total[r] : 0,
    /** The region that gained the most artists over the ten years up to this one. */
    rising: year => { const now = row(year), was = year - 10 < first ? now.map(() => 0) : row(year - 10), up = now.map((n, r) => n - was[r]); return up.indexOf(Math.max(...up)); },
  };
}
/** Songs with a known year, as { star, song, year, worth }, best known artists first. songs is songs.json. */
export function chart(sky, songs) {
  const out = [];
  for (const [id, list] of Object.entries(songs)) { const i = sky.byId.get(id); if (i !== undefined) list.forEach((song, n) => { if (song[2]) out.push({ star: i, song, year: song[2], worth: sky.stars[i].down.length * 2 + sky.stars[i].up.length + sky.stars[i].fame - n }); }); }
  return out.sort((a, b) => b.worth - a.worth);
}
/** One song from around a year: among the best known by artists who were coming up then, never one that was just heard. luck is 0 to 1. */
export function fromYear(hits, year, { region = null, skip = new Set(), luck = Math.random() } = {}, sky) {
  for (const [reach, age] of [[2, 12], [4, 15], [6, 25], [9, 999]]) { const near = hits.filter(h => Math.abs(h.year - year) <= reach && Math.abs(h.year - (era(sky.stars[h.star]) ?? h.year)) <= age && !skip.has(h.star) && (region === null || sky.stars[h.star].region === region)).slice(0, 14); if (near.length > 2 || (reach === 9 && near.length)) return near[Math.floor(luck * .999 * near.length)]; }
  return null;
}
/**
 * Where an artist comes from: a single line back through the people who influenced them, each older than the last.
 * It stays with the artist's own kind of music where the records allow, and stops where they do. [{ link, from, to }]
 */
export function bloodline(sky, start) {
  const best = i => {
    if (sky.lines.has(i)) return sky.lines.get(i);
    const s = sky.stars[i], mine = era(s); let top = { score: 0, link: null };
    if (mine !== null) for (const l of s.up) {
      const p = sky.stars[l.from], theirs = era(p); if (theirs === null || theirs >= mine) continue;
      const kin = p.region === s.region ? 1 : p.family === s.family ? .9 : .1, score = kin + Math.min(.3, .04 * p.down.length) + best(l.from).score * (kin > .5 ? 1 : .2); if (score > top.score) top = { score, link: l };
    }
    sky.lines.set(i, top); return top;
  };
  const out = []; for (let i = start, l; (l = best(i).link); i = l.from) out.push({ link: l, from: i, to: l.from });
  // With no dates to go on, the best known influence still says something.
  if (!out.length && sky.stars[start].up.length) { const l = sky.stars[start].up[0]; out.push({ link: l, from: start, to: l.from }); }
  return out;
}
/** Stands a bloodline up like the genre tree: the artist on top, one generation per row, the others who influenced each of them around it, near and far as well as left and right. */
export function descent(sky, start, line, right, { first = 6, rest = 2, gap = 3.3 } = {}) {
  const s = sky.stars[start], c = [s.x, s.y, s.z], spots = new Map([[start, c]]), sides = [], main = new Set(line.map(l => l.to)), put = (x, y, z) => [c[0] + right[0] * x - right[2] * z, c[1] - y, c[2] + right[2] * x + right[0] * z];
  line.forEach((l, k) => spots.set(l.to, put(Math.sin((k + 1) * 1.25) * .8, (k + 1) * gap, (Math.cos((k + 1) * 1.25) - 1) * .8)));
  [start, ...line.map(l => l.to)].forEach((i, k) => {
    const others = sky.stars[i].up.filter(l => !main.has(l.from) && !spots.has(l.from) && l.from !== start).slice(0, k ? rest : first);
    others.forEach((l, n) => { const side = (n + k) % 2 ? 1 : -1, out = Math.floor(n / 2); spots.set(l.from, put(side * (3.6 + out * 2.7), (k + 1) * gap - .75 + (out % 2 ? -.95 : .45), ((k + (n + 1 >> 1)) % 2 ? 1 : -1) * (2.3 + (n * 2 + k) % 3))); sides.push({ link: l, from: i, to: l.from, step: k }); });
  });
  return { spots, sides };
}

const KEEP = 60; // remembered routes; the oldest is dropped, so a long visit can't fill the memory
/** The shortest chain between two artists as [{ link, from, to }], or null. A straight line of influence wins over one that doubles back. */
export function route(sky, a, b) {
  const key = a + '>' + b; if (sky.ways.has(key)) return sky.ways.get(key);
  const walk = ways => {
    const came = new Map([[a, null]]), queue = [a];
    for (let h = 0; h < queue.length && !came.has(b); h++) for (const way of ways) for (const l of sky.stars[queue[h]][way]) { const j = way === 'down' ? l.to : l.from; if (!came.has(j)) { came.set(j, { link: l, from: queue[h], to: j }); queue.push(j); } }
    if (!came.has(b)) return null;
    const out = []; for (let s = came.get(b); s; s = came.get(s.from)) out.unshift(s); return out;
  };
  const straight = [walk(['down']), walk(['up'])].filter(Boolean).sort((x, y) => x.length - y.length)[0], any = walk(['down', 'up']);
  const found = a === b ? null : straight && straight.length <= (any?.length ?? 0) + 2 ? straight : any;
  sky.ways.set(key, found); if (sky.ways.size > KEEP) sky.ways.delete(sky.ways.keys().next().value);
  return found;
}
export const shared = (sky, a, b) => { const B = new Set(sky.stars[b].genres.map(g => g[0])); return sky.stars[a].genres.map(g => g[0]).filter(g => B.has(g)); };

/* Addresses: #galaxy, #region=hip-hop, #galaxy=trap, #artist=Q15615, #artist=Q15615+shaped, #path=Q15615+Q3292205 */
export function readSky(hash) {
  const [, what, more = ''] = /^(galaxy|region|artist|path)(?:=(.*))?$/.exec(hash) ?? []; if (!what) return null;
  const ids = more.split('+').map(s => { try { return decodeURIComponent(s); } catch { return ''; } }).filter(Boolean);
  return what === 'path' && ids.length === 2 ? { path: ids } : what === 'region' && ids.length === 1 ? { region: ids[0] } : what === 'artist' && ids.length ? { artist: ids[0], ...(ids[1] === 'shaped' ? { shaped: true } : {}) } : { genre: what === 'galaxy' ? ids[0] ?? null : null };
}
export const artistLink = id => '#artist=' + encodeURIComponent(id);
export const pathLink = (a, b) => `#path=${encodeURIComponent(a)}+${encodeURIComponent(b)}`;

/** Where an artist's people stand once that artist is picked: the ones they influenced above, their own influences below, the next generation further out. */
export function formation(sky, i, up, down) {
  const s = sky.stars[i], c = [s.x, s.y, s.z], spots = new Map([[i, c]]), turn = new Map();
  for (const [list, sign] of [[down, 1], [up, -1]]) {
    const first = list.filter(l => !l.step), wide = 6.2 + Math.min(4, first.length * .13);
    first.forEach((l, n) => {
      // The golden angle keeps neighbours apart however many there are.
      const a = n * 2.39996 + (sign > 0 ? 0 : 1.2), high = first.length < 2 ? .8 : .2 + 1.02 * ((n * .618) % 1), r = wide * (.86 + .2 * ((n * .37) % 1));
      spots.set(l.to, [c[0] + r * Math.cos(high) * Math.cos(a), c[1] + sign * r * Math.sin(high), c[2] + r * Math.cos(high) * Math.sin(a)]); turn.set(l.to, 0);
    });
    for (const l of list) if (l.step) {
      const p = spots.get(l.from), k = turn.get(l.from) ?? 0, d = [0, 1, 2].map(x => p[x] - c[x]), far = Math.hypot(...d) || 1, a = k * 2.39996 + l.from; turn.set(l.from, k + 1); turn.set(l.to, 0);
      spots.set(l.to, [0, 1, 2].map(x => p[x] + d[x] / far * (2.6 + .3 * (k % 3)) + [Math.cos(a), Math.sin(a * 1.7) * .6, Math.sin(a)][x] * (.7 + .28 * Math.sqrt(k))));
    }
  }
  return spots;
}
