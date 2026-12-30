// The home page. Pick what you love and it grows into a strand of songs; save strands as playlists; every genre is listed underneath.
import { getPhotos, getSky, getSongs, photo } from './atlas.js';
import { $, calm, combo, el, hue, store } from './dom.js';
import { PARTS, bonds, grow, pickOf, songBook, tidy, writeHome } from './dna.js';
import { hush, juke, playSong } from './jukebox.js';
import { findStars, artistLink } from './sky.js';
import { search } from './graph.js';
import { savedBeats } from './maker.js';
import { byVibe } from './vibes.js';
import { createStrand, glyph, spin } from './strand.js';

// Shown before someone has picked anything, so the page never starts empty.
const SAMPLES = [['genre:house', 'genre:funk'], ['artist:Q25095399', 'genre:trap'], ['genre:shoegaze', 'genre:dream-pop'], ['genre:salsa', 'genre:jazz']];
const read = key => { try { const v = JSON.parse(store.get(key) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
/** Playlists on this device: [{ name, songs: [video, ...] }], newest first. */
export const playlists = () => read('playlists').filter(p => p && Array.isArray(p.songs) && p.songs.length && p.songs.every(v => /^[\w-]{11}$/.test(v)));
const keepAll = list => store.set('playlists', JSON.stringify(list.slice(0, 200)));

export async function createHome({ graph, builder, saved }) {
  const [sky, songs] = await Promise.all([getSky(graph), getSongs()]), book = songBook(sky, songs), { stars } = sky;
  let photos = {}, mode = null, picks = [], strand = [], playing = -1, sample = false, name = '', turn = 0;
  /* Each genre gets its own shade of its region's color, so a strand shows the move from trap to boom bap as well as from rap to salsa. */
  const shades = new Map(), shade = n => { if (!shades.has(n)) { const g = sky.genres[n], r = sky.regions[g.region], at = r.genres.indexOf(n), turn_ = ((at * .618034) % 1 - .5) * 76; shades.set(n, spin(r.color, turn_, ((at * .381966) % 1 - .5) * .16)); } return shades.get(n); };
  const color = i => { const s = stars[i], g = s.genres.find(([n]) => sky.genres[n].region === s.region); return g ? shade(g[0]) : sky.regions[s.region].color; }, genreName = slug => graph.nodes[graph.bySlug.get(slug)]?.name ?? slug, wide = v => { const s = book.get(v); return s && { ...s, part: 'yours', why: null }; };
  const words = [...book.values()].map(s => [s.title.toLowerCase(), s]);

  /* ---------- the page ---------- */
  const h1 = el('h1'), lead = el('p', { className: 'lead' }), chips = el('ul', { className: 'chips' }), field = el('input', { id: 'love', type: 'search', placeholder: 'Add an artist, genre or song', autocomplete: 'off', spellcheck: false }), found = el('ul', { id: 'loves', className: 'results', hidden: true });
  field.setAttribute('role', 'combobox'); field.setAttribute('aria-expanded', 'false'); field.setAttribute('aria-controls', 'loves'); field.setAttribute('aria-autocomplete', 'list'); found.setAttribute('role', 'listbox'); found.setAttribute('aria-label', 'Matches');
  const title = el('input', { id: 'listname', type: 'text', placeholder: 'Name this playlist', maxLength: 40, autocomplete: 'off', spellcheck: false, hidden: true });
  const b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
  const play = b('Play', () => playing < 0 ? start(0) : quiet(), 'mutate'), save = b('Save as playlist', () => keep()), copy = b('Copy link', () => share()), fresh = b('Start over', () => { location.hash = 'home'; if (mode === 'dna') begin([]); });
  const box = el('div', { className: 'strand' }), parts = el('p', { className: 'parts-line' }), back = b('‹', () => line.slide(-1), 'turn back'), on = b('›', () => line.slide(1), 'turn on'); back.setAttribute('aria-label', 'Earlier songs'); on.setAttribute('aria-label', 'Later songs');
  const card = el('div', { className: 'card', role: 'status', hidden: true }), shelf = el('section', { className: 'shelf' }), rows = el('section', { className: 'rows' });
  const page = el('section', { id: 'home' }, el('div', { className: 'intro' }, h1, lead, title, el('div', { className: 'pickers' }, el('div', { className: 'find' }, el('label', { className: 'hide', htmlFor: 'love', textContent: 'Add an artist, genre or song' }), field, found), chips)),
    el('div', { className: 'stage' }, box, back, on), el('div', { className: 'under' }, el('div', { className: 'strain left' }, play, save, copy, fresh), parts), card, shelf, rows); page.setAttribute('aria-label', 'Home'); document.querySelector('main').before(page);
  const line = createStrand(box, { onpick: n => n === playing ? select(n) : start(n), onmove: () => { const [a, z] = line.ends(); back.hidden = a; on.hidden = z; } });

  /* ---------- what is on the strand ---------- */
  const why = s => typeof s.why === 'string' ? s.why : s.why ? `Known for ${genreName(s.why.genre)}` : '';
  function draw(options) {
    line.show(strand.map(s => ({ title: s.title, by: stars[s.star].name, color: color(s.star), photo: photo(photos, stars[s.star].id) })), bonds(sky, strand), options);
    const some = strand.length > 0; box.parentElement.hidden = !some; play.hidden = save.hidden = copy.hidden = !some; fresh.hidden = mode === 'dna' && sample; save.hidden ||= mode === 'dna' && sample;
    parts.replaceChildren(...(mode === 'dna' && some ? Object.entries(PARTS).map(([k, label]) => [label, strand.filter(s => s.part === k).length]).filter(p => p[1]).map(([label, n]) => el('span', { textContent: `${label}: ${n} ${n === 1 ? 'song' : 'songs'}` })) : some ? [el('span', { textContent: `${strand.length} ${strand.length === 1 ? 'song' : 'songs'}` })] : []));
  }
  function begin(list, options) {
    mode = 'dna'; sample = !list.length; picks = list; const show = sample ? SAMPLES[turn++ % SAMPLES.length] : picks; strand = grow(sky, songs, show).map(s => ({ ...s })); if (sample) for (const s of strand) s.why = typeof s.why === 'string' && s.why === 'You picked them' ? '' : s.why;
    h1.textContent = 'Your DNA'; title.hidden = true; field.placeholder = 'An artist, a genre or a vibe'; save.textContent = 'Save as playlist';
    lead.textContent = sample ? `Pick artists and genres you love, and they grow into a strand of songs: your roots, your favorites and something new. This one grew from ${show.map(label).join(' and ')}.` : strand.length ? 'Each rung is a song. Threads run between artists who influenced each other.' : 'None of those have songs here yet. Try adding someone else.';
    chips.replaceChildren(...picks.map(p => { const x = b('Remove', () => change(picks.filter(q => q !== p))); x.setAttribute('aria-label', `Remove ${label(p)}`); x.textContent = '×'; return hue(el('li', {}, label(p), x), tint(p)); })); select(-1); draw(options);
  }
  const label = p => p.startsWith('genre:') ? genreName(p.slice(6)) : stars[sky.byId.get(p.slice(7))]?.name ?? 'someone', tint = p => p.startsWith('genre:') ? shade(sky.bySlug.get(p.slice(6)) ?? 0) : color(sky.byId.get(p.slice(7)) ?? 0);
  function change(list) { quiet(); store.set('dna', JSON.stringify(list)); history.replaceState(history.state, '', '#' + writeHome({ picks: list })); begin(list); }
  function openList(list, called, options) {
    mode = 'list'; sample = false; strand = list.map(wide).filter(Boolean); name = called; h1.textContent = called || 'Playlist'; lead.textContent = strand.length ? 'Each rung is a song, in the order it plays. The colors follow the genres.' : 'Add songs to start this playlist.'; title.hidden = false; title.value = called; field.placeholder = 'Add an artist or song'; chips.replaceChildren(); save.textContent = isKept() ? 'Saved' : 'Save'; fresh.textContent = 'Back to your DNA'; select(-1); draw(options);
  }
  const videos = () => strand.map(s => s.video), isKept = () => playlists().some(p => p.name === name && p.songs.join() === videos().join());
  /** After a playlist is changed: the link follows, and a saved copy is updated in place. */
  function edited(was, options) { history.replaceState(history.state, '', '#' + writeHome({ songs: videos(), name })); const all = playlists(), n = all.findIndex(p => p.name === was.name && p.songs.join() === was.songs.join()); if (n >= 0) { if (strand.length) all[n] = { name, songs: videos() }; else all.splice(n, 1); keepAll(all); library(); } const at = playing; draw({ grow: false, keep: true, ...options }); if (at >= 0) line.play(at); save.textContent = isKept() ? 'Saved' : 'Save'; }
  const was = () => ({ name, songs: videos() });
  title.oninput = () => { const w = was(); name = tidy(title.value); h1.textContent = name || 'Playlist'; edited(w); };
  title.onkeydown = e => { if (e.key === 'Enter') title.blur(); };
  function keep() {
    if (mode === 'dna') { const called = `${picks.slice(0, 2).map(label).join(' + ')} DNA`.slice(0, 40), all = playlists(); keepAll([{ name: called, songs: videos() }, ...all.filter(p => p.songs.join() !== videos().join())]); location.hash = writeHome({ songs: videos(), name: called }); return; }
    if (!name) { name = 'My playlist'; title.value = name; h1.textContent = name; } const all = playlists(), here = isKept(); keepAll(here ? all.filter(p => p.songs.join() !== videos().join() || p.name !== name) : [{ name, songs: videos() }, ...all]); history.replaceState(history.state, '', '#' + writeHome({ songs: videos(), name })); save.textContent = here ? 'Save' : 'Saved'; library();
  }
  async function share() { const link = location.href.split('#')[0] + '#' + (mode === 'dna' && !sample ? writeHome({ picks }) : writeHome({ songs: videos(), name })); try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy it from the address bar'; } setTimeout(() => { copy.textContent = 'Copy link'; }, 2200); }

  /* ---------- playing ---------- */
  async function start(n) {
    if (!strand[n]) return quiet(); playing = n; play.textContent = 'Stop'; line.play(n); select(n); const s = strand[n], ok = await playSong([s.video, s.title, s.year], stars[s.star].name, 0);
    if (playing !== n || strand[n] !== s) return; if (!ok) { card.append(el('p', { className: 'haze', textContent: 'This one won’t play here, so it skips to the next.' })); setTimeout(() => { if (playing === n) start(n + 1); }, 1400); }
  }
  function quiet() { const was = playing; playing = -1; play.textContent = 'Play'; line.play(-1); if (was >= 0) hush(); }
  /** What is known about one song, with what can be done to it. */
  function select(n) {
    const s = strand[n]; card.hidden = !s; if (!s) return; const star = stars[s.star], src = photo(photos, star.id, true), img = src && el('img', { className: 'face', src, alt: '', referrerPolicy: 'no-referrer', onerror: e => e.target.remove() });
    const edit = mode === 'list' ? [n > 0 && b('Earlier', () => move(n, -1)), n < strand.length - 1 && b('Later', () => move(n, 1)), b('Remove', () => { const w = was(); if (playing === n) quiet(); strand.splice(n, 1); if (playing > n) playing--; select(-1); edited(w); })].filter(Boolean) : [];
    card.replaceChildren(...(img ? [img] : []), el('div', {}, el('b', { textContent: s.title }), el('p', {}, hue(el('a', { href: artistLink(star.id), textContent: star.name }), color(s.star)), s.year ? `, ${s.year}` : ''), ...(why(s) ? [el('p', { className: 'haze', textContent: why(s) })] : []), ...(edit.length ? [el('div', { className: 'strain left' }, ...edit)] : [])));
  }
  function move(n, by) { const w = was(), [s] = strand.splice(n, 1); strand.splice(n + by, 0, s); if (playing === n) playing += by; else if (playing === n + by) playing -= by; edited(w); select(n + by); }

  /* ---------- adding ---------- */
  const find = text => {
    const q = text.trim().toLowerCase(), people = findStars(sky, text, 5).map(i => ({ star: i })), here = i => sky.bySlug.has(graph.nodes[i].slug); if (mode === 'dna') { const named = search(graph, text).filter(here).slice(0, 4), felt = byVibe(graph, text, 20).filter(i => here(i) && !named.includes(i)).slice(0, people.length + named.length > 4 ? 2 : 6); return [...people, ...named.map(i => ({ genre: i })), ...felt.map(i => ({ genre: i, felt: true }))]; }
    const hits = q.length < 2 ? [] : words.filter(([t]) => t.startsWith(q) || t.includes(' ' + q)).sort((x, y) => stars[y[1].star].size - stars[x[1].star].size).slice(0, 7).map(([, s]) => ({ song: s })); return [...hits, ...people.filter(p => songs[stars[p.star].id]).slice(0, 4)];
  };
  combo(field, found, { find, tell: x => x.song ? [x.song.title, stars[x.song.star].name] : x.star !== undefined ? [stars[x.star].name, mode === 'dna' ? 'Artist' : 'Their songs'] : [graph.nodes[x.genre].name, x.felt ? 'Fits the vibe' : 'Genre'], none: 'Nothing by that name yet', pick: x => {
    field.value = ''; if (mode === 'dna') { const p = x.star !== undefined ? pickOf('artist', stars[x.star].id) : pickOf('genre', graph.nodes[x.genre].slug); if (!picks.includes(p)) change([...picks, p].slice(-12)); return; }
    const w = was(); strand.push(...(x.song ? [x.song.video] : songs[stars[x.star].id].map(s => s[0])).filter(v => !strand.some(s => s.video === v)).map(wide)); edited(w); if (playing < 0) line.slide(99); } });

  /* ---------- the library ---------- */
  function library() {
    const lists = playlists(), made = saved(), beats = savedBeats(), row = (href, called, colors, more) => el('li', {}, el('a', { href }, glyph(colors), el('b', { textContent: called }), el('span', { textContent: more })));
    shelf.replaceChildren(el('h2', { textContent: 'Your playlists' }), el('ul', {}, ...lists.map(p => row('#' + writeHome(p), p.name || 'Playlist', p.songs.map(v => book.get(v)).filter(Boolean).map(s => color(s.star)), `${p.songs.length} songs`)), el('li', {}, b('Start an empty playlist', () => { location.hash = 'playlist='; }, 'new'))),
      ...(made.length ? [el('h2', { textContent: 'Your splices' }), el('ul', {}, ...made.map(s => row('#' + s.link, s.name, [...Array(8)].map((_, i) => s.colors[i % 2]), 'Splice')))] : []),
      ...(beats.length ? [el('h2', { textContent: 'Your beats' }), el('ul', {}, ...beats.map(s => row('#' + s.link, s.name, s.colors, 'Beat')))] : []));
  }
  rows.append(el('h2', { textContent: 'Every kind of music' }), ...sky.regions.map(r => { const all = [...r.genres].sort((x, y) => sky.genres[y].members.size - sky.genres[x].members.size); let shown = 14; const list = el('p'), more = b('More', () => { shown += 60; fill(); });
    const fill = () => { list.replaceChildren(...all.slice(0, shown).map(n => el('a', { href: '#' + sky.genres[n].slug, textContent: genreName(sky.genres[n].slug) })), ...(shown < all.length ? [more] : [])); }; fill();
    return hue(el('div', {}, el('h3', {}, el('a', { href: '#region=' + r.key, textContent: r.name })), list), r.color); }));

  const usual = {}; let here = false;
  getPhotos().then(p => { photos = p; if (here) draw({ grow: false, keep: true }); }).catch(err => console.error(err));
  return {
    show(want) {
      if (!here) { here = true; Object.assign(usual, juke); juke.stop = quiet; juke.onchange = () => {}; juke.onend = () => { if (playing >= 0) start(playing + 1); }; line.live(true); library(); } quiet(); fresh.textContent = 'Start over';
      if (want.songs) openList(want.songs, want.name); else begin(want.picks ?? read('dna').filter(p => typeof p === 'string'));
    },
    leave() { quiet(); here = false; Object.assign(juke, usual); line.live(false); },
  };
}
