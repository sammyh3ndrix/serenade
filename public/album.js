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
/** The album's playlist on YouTube, when an edition links to one. */
export const listOf = releases => releases.flatMap(r => r.relations ?? []).map(l => /[?&]list=(OLAK5uy_[\w-]{10,50})/.exec(l.url?.resource ?? '')?.[1]).find(Boolean) ?? null;
/** [{ title, secs, by: [names credited] }] */
export const tidyTracks = e => e.tracks.map(t => ({ title: t.title, secs: Math.round((t.length ?? t.recording?.length ?? 0) / 1000), by: (t['artist-credit'] ?? []).map(c => c.artist?.name ?? c.name) }));

const got = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
/** { all: the tracks, list: a YouTube playlist or null }, asked of MusicBrainz when someone opens the page. It is a free service that is sometimes busy, so it is asked a few times. */
export function getTracks(id) {
  if (!got.has(id)) got.set(id, (async () => {
    const key = 'album-' + id; try { const kept = JSON.parse(sessionStorage.getItem(key)); if (kept) return kept; } catch { /* storage is off */ }
    for (let n = 0; ; n++) {
      let res = null; try { res = await fetch(`https://musicbrainz.org/ws/2/release?release-group=${longId(id)}&status=official&inc=recordings+artist-credits+url-rels&limit=15&fmt=json`); } catch { /* offline, or too busy to answer */ }
      if (res?.ok) { const { releases = [] } = await res.json(), e = edition(releases), tracks = { list: listOf(releases), all: e ? tidyTracks(e) : [] }; try { sessionStorage.setItem(key, JSON.stringify(tracks)); } catch { /* full or off */ } return tracks; }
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
