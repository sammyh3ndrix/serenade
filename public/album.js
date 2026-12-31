// One release as data: its address, its track list, and which tracks can be played. No DOM in here.
import { shard } from './releases.js';

/* A MusicBrainz id takes 36 characters. Links and data use a 22 character form, see short() in tools/fetch_discographies.py. */
export const longId = s => { const h = [...atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==')].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };

const fold = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\$/g, 's').replace(/&/g, ' and ').replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const bare = s => fold(s.replace(/[([].*?[)\]]/g, ' ').replace(/\s(feat|ft|featuring)\b.*$/i, '')) || fold(s);
/** A live take or a remix is a different recording, so it never borrows the original's video. */
const OTHER = /\b(live|remix|mix|demo|instrumental|acoustic|a cappella|acapella|edit|reprise|voice memo|commentary|karaoke|dub|session)\b/i, other = s => (s.match(/[([].*?[)\]]|\s-\s.*$/g) ?? []).some(x => OTHER.test(x));
export const sameSong = (a, b) => fold(a) === fold(b) || (!other(a) && !other(b) && bare(a) === bare(b));

/** The edition most people know: official, the usual number of tracks, and the earliest of those. */
export function edition(releases) {
  const all = releases.map(r => ({ date: r.date || '9999', tracks: (r.media ?? []).filter(m => !/dvd|blu-ray|vhs|video|laserdisc/i.test(m.format ?? '')).flatMap(m => m.tracks ?? []) })).filter(r => r.tracks.length), count = new Map();
  for (const r of all) count.set(r.tracks.length, (count.get(r.tracks.length) ?? 0) + 1); const usual = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
  return all.filter(r => r.tracks.length === usual).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}
/** Other versions under a name of their own with a different number of tracks, like a deluxe: [{ name, tracks }], the earliest first. */
export function editions(releases, main) {
  const named = new Map(), size = r => (r.media ?? []).reduce((n, m) => n + (m.tracks?.length ?? 0), 0), own = new Set(releases.filter(r => size(r) === main.tracks.length).map(r => fold(r.title ?? '')));
  for (const r of releases) { const k = fold(r.title ?? ''); if (k && !own.has(k)) named.set(k, [...(named.get(k) ?? []), r]); }
  return [...named.values()].map(list => ({ name: list[0].title, list, e: edition(list) })).filter(x => x.e && x.e.tracks.length !== main.tracks.length).sort((a, b) => a.e.date.localeCompare(b.e.date)).slice(0, 5).map(({ name, list, e }) => ({ name, list: listOf(list), all: tidyTracks(e) }));
}
/** The album's playlist on YouTube, when an edition links to one. */
export const listOf = releases => releases.flatMap(r => r.relations ?? []).map(l => /[?&]list=(OLAK5uy_[\w-]{10,50})/.exec(l.url?.resource ?? '')?.[1]).find(Boolean) ?? null;
/** [{ title, secs, by: [names credited] }] */
export const tidyTracks = e => e.tracks.map(t => ({ title: t.title, secs: Math.round((t.length ?? t.recording?.length ?? 0) / 1000), by: (t['artist-credit'] ?? []).map(c => c.artist?.name ?? c.name) }));

/** The cover, from the Cover Art Archive. big for the page itself, small for a row of them. */
export const coverOf = (id, big = true) => `https://coverartarchive.org/release-group/${longId(id)}/front-${big ? 500 : 250}`;
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** What a cover looks like, from its pixels (RGBA): { colors: up to three that stand out, strongest first, dark: its shadow, light: 0 to 1, cool: mostly blue or green }. */
export function palette(px) {
  const bins = Array.from({ length: 24 }, () => [0, 0, 0, 0]), all = [0, 0, 0]; let light = 0, cool = 0, warm = 0; const n = px.length / 4;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]], top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low; all[0] += r / n; all[1] += g / n; all[2] += b / n; light += (r * .3 + g * .59 + b * .11) / 255 / n; if (d < 20 || top < 40 || d < top * .17) continue;
    const h = ((top === r ? (g - b) / d : top === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360, skin = h > 4 && h < 46 && d / top > .15 && d / top < .7, /* faces are on most covers, and say little about them */ w = (d / 255) ** .95 * (top / 255) * (skin ? .1 : 1), q = bins[Math.floor(h / 15) % 24]; q[0] += r * w; q[1] += g * w; q[2] += b * w; q[3] += w; if (h > 95 && h < 290) cool += w; else warm += w;
  }
  const best = bins.map((b, i) => ({ i, w: b[3], c: b[3] ? b.slice(0, 3).map(v => v / b[3]) : null })).filter(b => b.w > n * .0012).sort((a, b) => b.w - a.w), take = [];
  for (const b of best) if (take.length < 3 && take.every(t => { const d = Math.abs(t.i - b.i); return Math.min(d, 24 - d) > 1; })) take.push(b);
  const colors = take.filter(t => t.w > take[0].w * .03).map(t => toHex(t.c)), grey = 110 + light * 110;
  return { colors: colors.length ? colors : [toHex([grey, grey * 1.02, grey * 1.08]), toHex([grey * .7, grey * .74, grey * .86])], dark: toHex(all.map(v => v * .5)), light, cool: cool > warm };
}
/** How much of the strand each track takes: by its length, but never so little that its name has no room. */
export function shares(secs) { const known = secs.filter(Boolean), mean = known.reduce((a, b) => a + b, 0) / (known.length || 1); return secs.map(s => s && mean ? Math.max(.72, Math.min(2.1, s / mean)) : 1); }

const got = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
/** { all: the tracks, list: a YouTube playlist or null, more: other editions, each { name, all, list } }, asked of MusicBrainz when someone opens the page. It is a free service that is sometimes busy, so it is asked a few times. */
export function getTracks(id) {
  if (!got.has(id)) got.set(id, (async () => {
    const key = 'editions-' + id; try { const kept = JSON.parse(sessionStorage.getItem(key)); if (kept) return kept; } catch { /* storage is off */ }
    for (let n = 0; ; n++) {
      let res = null; try { res = await fetch(`https://musicbrainz.org/ws/2/release?release-group=${longId(id)}&status=official&inc=recordings+artist-credits+url-rels&limit=15&fmt=json`); } catch { /* offline, or too busy to answer */ }
      if (res?.ok) { const { releases = [] } = await res.json(), e = edition(releases), tracks = { list: listOf(releases), all: e ? tidyTracks(e) : [], more: e ? editions(releases, e) : [] }; try { sessionStorage.setItem(key, JSON.stringify(tracks)); } catch { /* full or off */ } return tracks; }
      if (res && res.status !== 503 && res.status !== 429 || n === 5) throw new Error(`MusicBrainz: ${res?.status ?? 'no answer'}`); await wait(1100 + n * 700);
    }
  })().catch(err => { got.delete(id); throw err; })); return got.get(id);
}
const files = new Map();
/** Every song by an artist with a video that plays: [[video, title], ...]. */
export async function getVideos(artist) {
  if (!/^Q\d+$/.test(artist)) return []; const f = shard(artist);
  if (!files.has(f)) files.set(f, fetch(`data/videos/${f}.json${new URL(import.meta.url).search}`).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status} for ${r.url}`); return r.json(); }).catch(err => { files.delete(f); throw err; }));
  return (await files.get(f))[artist] ?? [];
}
export const videoFor = (title, videos) => (videos.find(v => fold(v[1]) === fold(title)) ?? videos.find(v => sameSong(v[1], title)))?.[0] ?? null;
export const clock = s => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '';
