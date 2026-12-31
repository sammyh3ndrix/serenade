// Your DNA and playlists as data: which songs make up a strand, in what order, and why each one is there. No DOM in here.
import { era } from './sky.js';

export const PARTS = { roots: 'Roots', yours: 'Yours', fresh: 'New to you' };
const VIDEO = /^[\w-]{11}$/, NAME = 40;
const tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME);

/** Every song by its video: { video, title, year, star }. songs is songs.json. */
export function songBook(sky, songs) {
  const book = new Map(); for (const [id, list] of Object.entries(songs)) { const star = sky.byId.get(id); if (star !== undefined) for (const [video, title, year] of list) if (!book.has(video)) book.set(video, { video, title, year, star }); }
  return book;
}

/* A pick is 'artist:Q123' or 'genre:trap'. Picks and playlists are kept as plain ordered lists of ids. */
export const pickOf = (kind, id) => `${kind}:${id}`;
function resolve(sky, pick) {
  const [kind, id] = pick.split(/:(.*)/s); if (kind === 'artist') { const star = sky.byId.get(id); return star === undefined ? null : { star }; }
  const genre = sky.bySlug.get(id); return genre === undefined ? null : { genre };
}

/**
 * Grows a strand from what someone loves. First the roots, then theirs, then what they may not know, each part oldest first, so it plays like a history.
 * Returns [{ part, star, video, title, year, why }]. Everything is a recorded influence or a shared genre, never a guess.
 */
export function grow(sky, songs, picks, { roots = 8, yours = 9, fresh = 8 } = {}) {
  const chosen = picks.map(p => resolve(sky, p)).filter(Boolean), has = i => songs[sky.stars[i].id]?.length, name = i => sky.stars[i].name, used = new Set(), out = [];
  const home = (i, n) => sky.stars[i].region === sky.genres[n].region && sky.stars[i].genres.slice(0, 4).some(g => g[0] === n);
  // Someone's own kind of music comes first: plenty of pop stars have one jazz record.
  const known = n => [...sky.genres[n].members].filter(([i]) => has(i) && home(i, n)).sort((a, b) => b[1] - a[1] || sky.stars[b[0]].size - sky.stars[a[0]].size).map(m => m[0]);
  const add = (part, star, why, most = 1) => { if (used.has(star) || !has(star)) return 0; used.add(star); const list = songs[sky.stars[star].id].slice(0, most); for (const [video, title, year] of list) out.push({ part, star, video, title, year, why }); return list.length; };
  const own = chosen.filter(c => c.star !== undefined).map(c => c.star), each = Math.max(1, Math.min(3, Math.floor(yours / Math.max(1, chosen.length)))); let left = yours;
  for (const c of chosen) if (left > 0) { if (c.star !== undefined) left -= add('yours', c.star, 'You picked them', Math.min(each, left)); else { const g = sky.genres[c.genre]; for (const i of known(c.genre).slice(0, each)) if (left > 0) left -= add('yours', i, { genre: g.slug }); } }
  const lands = new Set([...own.map(i => sky.stars[i].region), ...chosen.filter(c => c.genre !== undefined).map(c => sky.genres[c.genre].region)]);
  const mine = new Set([...own, ...chosen.filter(c => c.genre !== undefined).flatMap(c => known(c.genre).slice(0, 8))]);
  // Someone tied to several of your picks counts for more, and a direct link more than one a generation away.
  const vote = (way, end) => {
    const score = new Map(), tell = (i, n, why, from) => { const a = era(sky.stars[i]), b = era(sky.stars[from]); if (mine.has(i) || !has(i) || (a && b && (way === 'up' ? a > b : a < b))) return; if (!lands.has(sky.stars[i].region)) n *= own.includes(from) ? .45 : .12; if (n < .1) return; const s = score.get(i) ?? { n: 0, why, best: 0 }; s.n += n; if (n > s.best) { s.best = n; s.why = why; } score.set(i, s); };
    for (const i of mine) for (const l of sky.stars[i][way]) { const j = l[end], w = own.includes(i) ? 1.5 : 1; tell(j, w, way === 'up' ? `Influenced ${name(i)}` : `Influenced by ${name(i)}`, i); for (const m of sky.stars[j][way]) if (m[end] !== i) tell(m[end], w * .4, way === 'up' ? `Influenced ${name(j)}, who influenced ${name(i)}` : `Influenced by ${name(j)}, who followed ${name(i)}`, i); }
    return [...score].sort((a, b) => b[1].n - a[1].n || sky.stars[b[0]].size - sky.stars[a[0]].size);
  };
  let n = roots; for (const [i, s] of vote('up', 'from')) if (n > 0) n -= add('roots', i, s.why);
  n = fresh; for (const [i, s] of vote('down', 'to')) if (n > fresh / 3) n -= add('fresh', i, s.why);
  // The rest of what's new shares a genre with a pick. The least famous come first: the big names are likely known already.
  const near = [...new Set([...chosen.filter(c => c.genre !== undefined).map(c => c.genre), ...own.flatMap(i => sky.stars[i].genres.slice(0, 2).map(g => g[0]))])];
  for (let turn = 0; n > 0 && turn < 12; turn++) for (const g of near) { const pool = known(g).filter(i => !used.has(i)), i = pool[Math.min(pool.length - 1, 3 + turn)] ?? pool[0]; if (i !== undefined && n > 0) n -= add('fresh', i, { genre: sky.genres[g].slug }); }
  const place = Object.keys(PARTS), when = s => s.year || (era(sky.stars[s.star]) ?? 9990) + 5; return out.sort((a, b) => place.indexOf(a.part) - place.indexOf(b.part) || when(a) - when(b));
}

/** Which songs on a strand belong together because one artist influenced the other: [[from, to], ...] by position, nearest first. */
export function bonds(sky, strand) {
  const at = new Map(), out = []; strand.forEach((s, n) => { if (!at.has(s.star)) at.set(s.star, n); });
  for (const [star, n] of at) for (const l of sky.stars[star].down) if (at.has(l.to)) out.push([n, at.get(l.to)]);
  return out.sort((a, b) => Math.abs(a[0] - a[1]) - Math.abs(b[0] - b[1]));
}

/* Addresses: #album=Q2831+<short id>, #home, #dna=artist:Q15615+genre:trap, #playlist=Rbm6GXllBiw+zRIbf6JqkNc&name=Late+drive */
export function readHome(hash) {
  if (hash === 'home') return { picks: null, songs: null, name: '' };
  const [, artist, id] = /^album=(Q\d+|name:[\w-]+)\+([\w-]{22})$/.exec(hash) ?? []; if (id) return { picks: null, songs: null, name: '', album: { artist, id } };
  const [, what, list, rest = ''] = /^(dna|playlist)=([^&]*)(&.*)?$/.exec(hash) ?? []; if (!what) return null;
  let ids; try { ids = decodeURIComponent(list).split('+').filter(Boolean); } catch { return null; }
  const name = tidy(new URLSearchParams(rest).get('name'));
  return what === 'dna' ? { picks: [...new Set(ids)].filter(p => /^(artist:(Q\d+|name:.+)|genre:[a-z0-9-]+)$/.test(p)).slice(0, 12), songs: null, name } : { picks: null, songs: ids.filter(v => VIDEO.test(v)).slice(0, 100), name };
}
export const writeHome = ({ picks, songs, name }) => songs ? `playlist=${songs.join('+')}` + (name ? `&name=${encodeURIComponent(name)}` : '') : picks?.length ? `dna=${picks.map(encodeURIComponent).join('+')}` : 'home';
export const samePlaylist = (a, b) => a.songs.join() === b.songs.join();
export { tidy };
