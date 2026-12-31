// An artist's whole discography, from MusicBrainz. The data is split over 256 files, so a page only loads the one it needs.
import { el } from './dom.js';
import { artistLink } from './sky.js';

export const albumLink = (artist, id) => `#album=${artist}+${id}`;
export const SHELVES = ['Albums', 'EPs', 'Singles', 'Mixtapes and demos', 'Live', 'Compilations', 'Soundtracks', 'Remixes'];
const files = new Map();
/** The same sum as shard() in tools/fetch_discographies.py. */
export const shard = id => ((/^Q\d+$/.test(id) ? parseInt(id.slice(1), 10) : [...id].reduce((n, c) => n + c.charCodeAt(0), 0)) % 256).toString(16).padStart(2, '0');
/** [[title, year, shelf, [[name, id or 0], ...], 1 if they guest on it, short id, YouTube playlist if there is one], ...], newest first, or [] when nothing is known. */
export async function getReleases(id) {
  if (!/^(Q\d+|name:[\w-]+)$/.test(id)) return []; const f = shard(id);
  if (!files.has(f)) files.set(f, fetch(`data/releases/${f}.json${new URL(import.meta.url).search}`).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status} for ${r.url}`); return r.json(); }).catch(err => { files.delete(f); throw err; }));
  return (await files.get(f))[id] ?? [];
}
/** Sorted onto shelves: [{ name, list }], only those with something on them. What they guest on has a shelf of its own. */
export function shelve(rows) {
  const out = SHELVES.map((name, k) => ({ name, list: rows.filter(r => r[2] === k && !r[4]) })); out.push({ name: 'Featured on', list: rows.filter(r => r[4]) });
  return out.filter(s => s.list.length);
}
const plain = s => s.toLowerCase().replace(/\(.*?\)|[^\p{L}\p{N}]+/gu, ' ').trim();

/** The discography as a section. songs: what can be played here, [video, title, year]; play(song) plays one; more(title) is a link to look for the rest. A release with an id opens its own page. */
export function discography(rows, { owner, songs = [], play, more, known }) {
  const shelves = shelve(rows), box = el('div', { className: 'releases' }), tabs = el('div', { className: 'shelves', role: 'group' }), list = el('ol'), rest = el('button', { type: 'button', className: 'more' }), here = new Map(songs.map(s => [plain(s[1]), s])); tabs.setAttribute('aria-label', 'Kind of release'); let at = shelves[0], all = false;
  const fill = () => {
    const some = all ? at.list : at.list.slice(0, 10); for (const b of tabs.children) b.setAttribute('aria-pressed', b.name === at.name);
    list.replaceChildren(...some.map(([title, year, , others, guest, id]) => {
      const song = here.get(plain(title)), name = id ? el('a', { href: albumLink(owner, id), textContent: title }) : song ? el('button', { type: 'button', className: 'plays', textContent: title, onclick: () => play(song) }) : el('a', { href: more(title, guest ? others[0]?.[0] : null), target: '_blank', rel: 'noopener', textContent: title }); if (!song && !id) name.title = 'Find it on YouTube';
      const people = others.flatMap(([n, id], k) => [k ? ', ' : guest ? 'by ' : 'with ', id && known(id) ? el('a', { href: artistLink(id), textContent: n }) : n]);
      const go = song && id ? el('button', { type: 'button', className: 'plays now', textContent: 'Play', onclick: () => play(song) }) : ''; if (go) go.setAttribute('aria-label', `Play ${title}`);
      return el('li', {}, el('time', { textContent: year }), el('div', {}, name, go, ...(people.length ? [el('small', {}, ...people)] : [])));
    })); rest.hidden = all || at.list.length <= 10; rest.textContent = `Show all ${at.list.length}`;
  };
  tabs.append(...shelves.map(s => el('button', { type: 'button', name: s.name, onclick: () => { at = s; all = false; fill(); } }, s.name, el('span', { textContent: ` ${s.list.length}` })))); rest.onclick = () => { all = true; fill(); };
  if (shelves.length) { fill(); box.append(tabs, list, rest); } return box;
}
