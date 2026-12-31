// The home page. Pick what you love and it grows into a strand of songs; save strands as playlists; every genre is listed underneath.
import { getPhotos, getSky, getSongs, photo } from './atlas.js';
import { alike, $, calm, combo, el, hue, small, store } from './dom.js';
import { PARTS, bonds, grow, pickOf, songBook, tidy, writeHome } from './dna.js';
import { hush, juke, onNow, playSong, playing as onAir, queue, readList } from './jukebox.js';
import { createAura } from './aura.js';
import { follow, grooveOfStar } from './follow.js';
import { clock, coverOf, getTracks, getVideos, palette, sameSong, shares, videoFor } from './album.js';
import { albumLink, getReleases } from './releases.js';
import { findStars, artistLink } from './sky.js';
import { search } from './graph.js';
import { savedBeats } from './maker.js';
import { byVibe } from './vibes.js';
import { blend, createStrand, glyph, spin, vivid } from './strand.js';

// Shown before someone has picked anything, so the page never starts empty.
const SAMPLES = [['genre:house', 'genre:funk'], ['artist:Q25095399', 'genre:trap'], ['genre:shoegaze', 'genre:dream-pop'], ['genre:salsa', 'genre:jazz']];
const read = key => { try { const v = JSON.parse(store.get(key) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
/** Playlists on this device: [{ name, songs: [video, ...] }], newest first. */
export const playlists = () => read('playlists').filter(p => p && Array.isArray(p.songs) && p.songs.length && p.songs.every(v => /^[\w-]{11}$/.test(v)));
const keepAll = list => store.set('playlists', JSON.stringify(list.slice(0, 200)));

export async function createHome({ graph, builder, saved }) {
  const [sky, songs] = await Promise.all([getSky(graph), getSongs()]), book = songBook(sky, songs), { stars } = sky;
  let photos = {}, mode = null, picks = [], strand = [], playing = -1, sample = false, name = '', turn = 0, record = null;
  /* Each genre gets its own shade of its region's color, so a strand shows the move from trap to boom bap as well as from rap to salsa. */
  const shades = new Map(), shade = n => { if (!shades.has(n)) { const g = sky.genres[n], r = sky.regions[g.region], at = r.genres.indexOf(n), turn_ = ((at * .618034) % 1 - .5) * 76; shades.set(n, spin(r.color, turn_, ((at * .381966) % 1 - .5) * .16)); } return shades.get(n); };
  const color = i => { const s = stars[i], g = s.genres.find(([n]) => sky.genres[n].region === s.region); return g ? shade(g[0]) : sky.regions[s.region].color; }, genreName = slug => graph.nodes[graph.bySlug.get(slug)]?.name ?? slug, wide = v => { const s = book.get(v); return s && { ...s, part: 'yours', why: null }; };
  const words = [...book.values()].map(s => [s.title.toLowerCase(), s]);

  /* ---------- the page ---------- */
  const h1 = el('h1'), lead = el('p', { className: 'lead' }), chips = el('ul', { className: 'chips' }), cuts = el('ul', { className: 'cuts', hidden: true }), field = el('input', { id: 'love', type: 'search', placeholder: 'Add an artist, genre or song', autocomplete: 'off', spellcheck: false }), found = el('ul', { id: 'loves', className: 'results', hidden: true });
  field.setAttribute('role', 'combobox'); field.setAttribute('aria-expanded', 'false'); field.setAttribute('aria-controls', 'loves'); field.setAttribute('aria-autocomplete', 'list'); found.setAttribute('role', 'listbox'); found.setAttribute('aria-label', 'Matches');
  const title = el('input', { id: 'listname', type: 'text', placeholder: 'Name this playlist', maxLength: 40, autocomplete: 'off', spellcheck: false, hidden: true });
  const b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
  const play = b('Play', () => playing < 0 ? start(mode === 'album' ? strand.findIndex(playable) : 0) : quiet(), 'mutate'), save = b('Save as playlist', () => keep()), copy = b('Copy link', () => share()), fresh = b('Start over', () => { if (mode === 'album') { location.hash = artistLink(record.artist).slice(1); return; } location.hash = 'home'; if (mode === 'dna') begin([]); });
  const box = el('div', { className: 'strand' }), parts = el('p', { className: 'parts-line' }), back = b('‹', () => line.slide(-1), 'turn back'), on = b('›', () => line.slide(1), 'turn on'); back.setAttribute('aria-label', 'Earlier songs'); on.setAttribute('aria-label', 'Later songs');
  const card = el('div', { className: 'card', role: 'status', hidden: true }), years = el('section', { className: 'years', hidden: true }), shelf = el('section', { className: 'shelf' }), rows = el('section', { className: 'rows' });
  const under = el('div', { className: 'under' }, el('div', { className: 'strain left' }, play, save, copy, fresh), parts), sleeve = el('div', { className: 'sleeve' }), side = el('div', { className: 'side' }, sleeve), aura = createAura();
  const page = el('section', { id: 'home' }, aura.canvas, el('div', { className: 'intro' }, h1, lead, cuts, title, el('div', { className: 'pickers' }, el('div', { className: 'find' }, el('label', { className: 'hide', htmlFor: 'love', textContent: 'Add an artist, genre or song' }), field, found), chips)),
    el('div', { className: 'stage' }, box, back, on), under, card, years, shelf, rows); page.setAttribute('aria-label', 'Home'); document.querySelector('main').before(page);
  const line = createStrand(box, { onpick: n => n === playing ? select(n) : start(n), onmove: () => { const [a, z] = line.ends(); back.hidden = a; on.hidden = z; } });

  /* ---------- what is on the strand ---------- */
  const why = s => typeof s.why === 'string' ? s.why : s.why ? `Known for ${genreName(s.why.genre)}` : '';
  function draw(options) {
    if (mode === 'album') return drawAlbum(options);
    line.show(strand.map(s => ({ title: s.title, by: stars[s.star].name, color: color(s.star), photo: photo(photos, stars[s.star].id) })), bonds(sky, strand), options); pickUp();
    glow(); const some = strand.length > 0; box.parentElement.hidden = !some; play.hidden = save.hidden = copy.hidden = !some; fresh.hidden = mode === 'dna' && sample; save.hidden ||= mode === 'dna' && sample;
    parts.replaceChildren(...(mode === 'dna' && some ? Object.entries(PARTS).map(([k, label]) => [label, strand.filter(s => s.part === k).length]).filter(p => p[1]).map(([label, n]) => el('span', { textContent: `${label}: ${n} ${n === 1 ? 'song' : 'songs'}` })) : some ? [el('span', { textContent: `${strand.length} ${strand.length === 1 ? 'song' : 'songs'}` })] : []));
  }
  /** The page takes the light of whatever is on the strand: its three most common shades that can be told apart. */
  function glow() {
    const count = new Map(); for (const s of strand) count.set(color(s.star), (count.get(color(s.star)) ?? 0) + 1); const far = (a, b) => [1, 3, 5].reduce((t, i) => t + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0), colors = [];
    for (const [c] of [...count].sort((a, b) => b[1] - a[1])) if (colors.length < 3 && colors.every(o => far(o, c) > 110)) colors.push(c); if (!colors.length) return aura.hide(); if (colors.length === 1) colors.push(spin(colors[0], 34)); if (colors.length === 2) colors.push(blend(colors[0], colors[1], .5));
    aura.show({ silk: true, dark: '#05060f', colors }, [...strand.map(s => s.video).join('')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) / 9973); dock();
  }
  const plain = on => { if (on) { side.append(under); page.querySelector('.intro').before(side); } else { side.remove(); page.querySelector('.stage').after(under); aura.hide(); dock(); } years.hidden = !on; page.classList.toggle('album', on); shelf.hidden = rows.hidden = on; field.closest('.find').hidden = on; if (!on) record = null; };
  /* ---------- an album ---------- */
  /** On a wide screen the video plays where the cover is. Once that scrolls away it moves to the corner. */
  function dock() {
    const tube = $('juke'), r = sleeve.getBoundingClientRect(), on = mode === 'album' && here && playing >= 0 && !small.matches && tube && !tube.hidden && !tube.classList.contains('big') && r.top > 60; document.body.classList.toggle('docked', !!on); if (on) for (const [k, v] of [['--x', r.x], ['--y', r.y], ['--w', r.width]]) tube.style.setProperty(k, `${v}px`);
    if (mode !== 'album' && here) { const s = box.getBoundingClientRect(); if (s.height) { const half = Math.min(s.height, innerHeight) / 2, y = s.height > innerHeight ? Math.max(s.y + half, Math.min(half, s.bottom - half)) : s.y + half; aura.place(.5, y / innerHeight); } } if (mode === 'album' && r.width) aura.place((r.x + r.width / 2) / innerWidth, Math.max(-.2, (r.y + r.height / 2) / innerHeight));
  }
  page.addEventListener('scroll', dock, { passive: true }); addEventListener('scroll', dock, { passive: true }); addEventListener('resize', dock);
  /** Until the cover has loaded, or when there is none, the artist's own color stands in. */
  function dress(mine, star) {
    const base = color(star), seed = [...mine.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) / 9973, wear = look => { mine.look = look; page.style.setProperty('--glow', vivid(look.colors[0])); aura.show(look, seed); if (strand.length) { draw({ grow: false, keep: true }); if (playing >= 0) line.play(playing); } };
    const own = () => { sleeve.classList.add('bare'); sleeve.replaceChildren(glyph([-50, -30, -10, 10, 30, 50].map(d => spin(base, d)), 220, 90)); wear({ colors: [base, spin(base, 40), spin(base, -40)], dark: '#0a0c20', light: .3, cool: false }); };
    sleeve.classList.remove('bare'); sleeve.replaceChildren(); aura.hide(); mine.look = null; const img = el('img', { alt: `Cover of ${h1.textContent}`, crossOrigin: 'anonymous', referrerPolicy: 'no-referrer', width: 500, height: 500 });
    img.onload = () => { if (record !== mine) return; try { const c = el('canvas', { width: 48, height: 48 }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 48, 48); wear(palette(x.getImageData(0, 0, 48, 48).data)); } catch (err) { console.error(err); own(); } sleeve.replaceChildren(img); dock(); }; img.onerror = () => { if (record === mine) own(); }; img.src = coverOf(mine.id);
  }
  const playable = s => !!(s.video || s.listed), minutes = n => n >= 3600 ? `${Math.floor(n / 3600)} hr ${Math.round(n % 3600 / 60)} min` : `${Math.max(1, Math.round(n / 60))} min`;
  /** Colors turn a little from the first track to the last. A track with a guest takes on the guest's color and shows their face. */
  function drawAlbum(options) {
    const base = color(strand[0]?.star ?? 0), n = strand.length, ties = [], long = shares(strand.map(s => s.secs)), tones = (record?.look?.colors ?? [spin(base, -45), spin(base, 45)]).map(c => vivid(c)); if (tones.length === 1) tones.push(spin(tones[0], 38)); const tone = k => { const at = k * (tones.length - 1), i = Math.min(tones.length - 2, Math.floor(at)); return blend(tones[i], tones[i + 1], at - i); }; strand.forEach((s, i) => { for (const g of s.guests) { const j = strand.findIndex((t, k) => k > i && t.guests.includes(g)); if (j > 0) ties.push([i, j]); } });
    line.show(strand.map((s, i) => { const g = s.guests.find(x => x !== s.star); return { title: s.title, by: [clock(s.secs), g !== undefined && `with ${stars[g].name}`].filter(Boolean).join(', ') || ' ', long: long[i], color: g !== undefined ? color(g) : tone(n > 1 ? i / (n - 1) : 0), photo: g !== undefined ? photo(photos, stars[g].id) : null, mark: String(i + 1), dim: !playable(s) }; }), ties, options); pickUp();
    const can = strand.filter(playable).length, total = strand.reduce((t, s) => t + s.secs, 0); box.parentElement.hidden = !n; play.hidden = !can; save.hidden = true; copy.hidden = fresh.hidden = false;
    parts.replaceChildren(...(n ? [`${n} ${n === 1 ? 'song' : 'songs'}`, total && minutes(total), can === n ? '' : can ? `${can} can be played here` : 'None of these can be played here yet'].filter(Boolean).map(t => el('span', { textContent: t })) : []));
  }
  async function openAlbum({ artist, id }) {
    const star = sky.byId.get(artist), mine = record = { artist, id, list: null, read: null }; mode = 'album'; sample = false; strand = []; plain(true); chips.replaceChildren(); cuts.hidden = true; title.hidden = true; name = ''; h1.textContent = ' '; h1.classList.remove('long'); sleeve.replaceChildren(); aura.hide(); lead.replaceChildren('Loading the track list.'); years.replaceChildren(); select(-1); draw();
    if (star === undefined) { h1.textContent = 'Album not found'; lead.textContent = 'This link doesn’t match an artist on the map.'; fresh.hidden = true; return; } fresh.textContent = `Back to ${stars[star].name}`;
    let all = []; try { all = await getReleases(artist); } catch (err) { console.error(err); } if (record !== mine) return; const row = all.find(r => r[5] === id);
    if (!row) { h1.textContent = 'Album not found'; lead.textContent = `It isn’t in ${stars[star].name}’s discography.`; return; }
    const [called, year, kind, others, guest, , list] = row, what = ['Album', 'EP', 'Single', 'Mixtape', 'Live album', 'Compilation', 'Soundtrack', 'Remix release'][kind]; mine.list = list ?? null; h1.textContent = called; document.title = `${called} · Serenade`; h1.classList.toggle('long', called.length > 22); dress(mine, star);
    const who = ([n, q]) => q && sky.byId.has(q) ? el('a', { href: artistLink(q), textContent: n }) : n, people = guest ? [...others.map(who), el('a', { href: artistLink(artist), textContent: stars[star].name })] : [el('a', { href: artistLink(artist), textContent: stars[star].name }), ...others.map(who)];
    const byline = [`${what} by `, ...people.flatMap((p, i) => i ? [i === people.length - 1 ? ' and ' : ', ', p] : [p]), `, ${year}.`]; lead.replaceChildren(...byline, ' Loading the track list.');
    const same = all.filter(r => r[2] === kind && r[4] === guest && r[5]).reverse(); years.replaceChildren(el('h2', { textContent: guest ? `More with ${stars[star].name}` : `${stars[star].name} through the years` }), el('ol', {}, ...same.map(r => { const a = el('a', { href: albumLink(artist, r[5]) }, el('img', { src: coverOf(r[5], false), alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', width: 120, height: 120, onerror: e => { e.target.removeAttribute('src'); } }), el('time', { textContent: r[1] }), el('b', { textContent: r[0] })); if (r === row) a.setAttribute('aria-current', 'page'); return hue(el('li', {}, a), color(star)); })), el('p', { className: 'haze' }, 'Track lists from ', el('a', { href: 'https://musicbrainz.org', target: '_blank', rel: 'noopener', textContent: 'MusicBrainz' }), ', covers from the ', el('a', { href: 'https://coverartarchive.org', target: '_blank', rel: 'noopener', textContent: 'Cover Art Archive' }), '.')); years.hidden = same.length < 2; const at = years.querySelector('[aria-current]'), ol = years.querySelector('ol'); if (at) ol.scrollLeft = at.parentElement.offsetLeft - ol.offsetLeft - ol.clientWidth / 2 + at.clientWidth / 2;
    const found = url => el('a', { href: url, target: '_blank', rel: 'noopener', textContent: 'Find it on YouTube' }), away = found(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${guest ? others[0]?.[0] ?? '' : stars[star].name} ${called}`)}`);
    const owners = [...new Set([artist, ...others.map(o => o[1]).filter(Boolean)])]; let tracks, videos, kept;
    try { [kept, videos] = await Promise.all([getTracks(id), Promise.all(owners.map(o => getVideos(o).catch(() => []))).then(v => v.flat())]); }
    catch (err) { console.error(err); if (record !== mine) return; const again = b('Try again', () => openAlbum({ artist, id })); lead.replaceChildren(...byline, ' The track list didn’t load. MusicBrainz, where it comes from, may be busy. ', again, ' ', away); return; }
    if (record !== mine) return; tracks = kept.all; mine.list = kept.list ?? mine.list; if (!tracks.length) { lead.replaceChildren(...byline, ' Nobody has recorded its track list yet. ', away); return; }
    byName ??= new Map(stars.map((s, i) => [s.name.toLowerCase(), i]).reverse());
    const every = [{ name: called, all: kept.all, list: mine.list }, ...(kept.more ?? [])], tabs = every.map((x, n) => b(x.name, () => { if (record === mine && tabs[n].getAttribute('aria-pressed') !== 'true') pour(n); }));
    // A deluxe or a re-release is kept with the original, so both are one press apart.
    function pour(n) {
      const from = every[n]; if (strand.length) quiet(); mine.list = from.list; tabs.forEach((t, k) => t.setAttribute('aria-pressed', k === n));
      strand = from.all.map(t => ({ title: t.title, secs: t.secs, year, star, video: videoFor(t.title, videos), listed: !!mine.list, guests: [...new Set(t.by.map(n => byName.get(n.toLowerCase())).filter(i => i !== undefined && i !== star))], by: t.by })); select(-1); draw();
    }
    cuts.replaceChildren(...tabs.map((t, n) => el('li', {}, t, el('small', { textContent: `${every[n].all.length} tracks` })))); cuts.hidden = every.length < 2; lead.replaceChildren(...byline); pour(0);
  }
  let byName = null;
  function begin(list, options) {
    cuts.hidden = true; plain(false); mode = 'dna'; sample = !list.length; picks = list; const show = sample ? SAMPLES[turn++ % SAMPLES.length] : picks; strand = grow(sky, songs, show).map(s => ({ ...s })); if (sample) for (const s of strand) s.why = typeof s.why === 'string' && s.why === 'You picked them' ? '' : s.why;
    h1.textContent = 'Your DNA'; title.hidden = true; field.placeholder = 'An artist, a genre or a vibe'; save.textContent = 'Save as playlist';
    lead.textContent = sample ? `Pick artists and genres you love, and they grow into a strand of songs: your roots, your favorites and something new. This one grew from ${show.map(label).join(' and ')}.` : strand.length ? 'Each rung is a song. Threads run between artists who influenced each other.' : 'None of those have songs here yet. Try adding someone else.';
    chips.replaceChildren(...picks.map(p => { const x = b('Remove', () => change(picks.filter(q => q !== p))); x.setAttribute('aria-label', `Remove ${label(p)}`); x.textContent = '×'; return hue(el('li', {}, label(p), x), tint(p)); })); select(-1); draw(options);
  }
  const label = p => p.startsWith('genre:') ? genreName(p.slice(6)) : stars[sky.byId.get(p.slice(7))]?.name ?? 'someone', tint = p => p.startsWith('genre:') ? shade(sky.bySlug.get(p.slice(6)) ?? 0) : color(sky.byId.get(p.slice(7)) ?? 0);
  function change(list) { quiet(); store.set('dna', JSON.stringify(list)); history.replaceState(history.state, '', '#' + writeHome({ picks: list })); begin(list); }
  function openList(list, called, options) {
    cuts.hidden = true; plain(false); mode = 'list'; sample = false; strand = list.map(wide).filter(Boolean); name = called; h1.textContent = called || 'Playlist'; lead.textContent = strand.length ? 'Each rung is a song, in the order it plays. The colors follow the genres.' : 'Add songs to start this playlist.'; title.hidden = false; title.value = called; field.placeholder = 'Add an artist or song'; chips.replaceChildren(); save.textContent = isKept() ? 'Saved' : 'Save'; fresh.textContent = 'Back to your DNA'; select(-1); draw(options);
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
  async function share() { const link = location.href.split('#')[0] + '#' + (mode === 'album' ? albumLink(record.artist, record.id).slice(1) : mode === 'dna' && !sample ? writeHome({ picks }) : writeHome({ songs: videos(), name })); try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy it from the address bar'; } setTimeout(() => { copy.textContent = 'Copy link'; }, 2200); }

  /* ---------- playing ---------- */
  async function start(n) {
    if (!strand[n]) return quiet(); if (mode === 'album') return startTrack(n); take(n); playing = n; play.textContent = 'Stop'; line.play(n); aura.playing(true); select(n); const s = strand[n], ok = await playSong([s.video, s.title, s.year], stars[s.star].name, 0, stars[s.star].id);
    if (playing !== n || strand[n] !== s) return; if (ok) sway(s); else { card.append(el('p', { className: 'haze', textContent: 'This one won’t play here, so it skips to the next.' })); setTimeout(() => { if (playing === n) start(n + 1); }, 1400); }
  }
  /** A track plays from its own video, or else from the album's playlist on YouTube, which is read the first time it's needed. */
  async function startTrack(n) {
    const album = record, s = strand[n], after = strand.findIndex((t, i) => i > n && playable(t)), before = strand.findLastIndex((t, i) => i < n && playable(t)), on = () => record === album && playing === n; if (!playable(s)) return select(n);
    take(n); playing = n; play.textContent = 'Stop'; line.play(n); line.reach(n, 0); aura.playing(true); select(n); let ok = false;
    if (!s.video && album.list) { const ids = await (album.read ??= readList(album.list)); if (!on()) return; if (!ids.length) { for (const t of strand) t.listed = false; draw({ grow: false, keep: true }); line.play(n); } else strand.forEach((t, i) => { if (!t.video) { t.maybe = ids[i]; t.sure = ids.length === strand.length; } }); }
    const video = s.video ?? s.maybe; if (video) { ok = await playSong([video, s.title, s.year], stars[s.star].name, 0, stars[s.star].id); if (!on()) return; if (ok && !s.video && !s.sure && !sameSong(onNow().replace(/^.*? - /, ''), s.title) && !sameSong(onNow(), s.title)) { ok = false; s.listed = false; } }
    if (ok) return sway(s); card.append(el('p', { className: 'haze', textContent: after > 0 ? 'This one won’t play here, so it skips to the next.' : 'This one won’t play here.' })); setTimeout(() => { if (on()) after > 0 ? startTrack(after) : quiet(); }, 1400);
  }
  /** The strand moves with the song. */
  const sway = s => follow(grooveOfStar(graph, sky, stars[s.star]), h => line.hit(h));
  /** This page has the say over what comes before and after the song that is on. */
  function take(n) {
    if (mode !== 'album') { juke.next = n < strand.length - 1 ? () => start(n + 1) : null; juke.prev = n ? () => start(n - 1) : null; juke.onend = () => start(n + 1); return; }
    const after = strand.findIndex((t, i) => i > n && playable(t)), before = strand.findLastIndex((t, i) => i < n && playable(t)); juke.next = after > 0 ? () => startTrack(after) : null; juke.prev = before >= 0 ? () => startTrack(before) : null; juke.onend = () => after > 0 ? startTrack(after) : quiet();
  }
  /** Nothing on this strand is on. The song itself goes on, with what was lined up after it. */
  function letGo() { if (playing >= 0 && onAir()) { const list = strand.map((s, i) => ({ i, song: [s.video ?? (s.sure || i === playing ? s.maybe : null), s.title, s.year], artist: stars[s.star].name, id: stars[s.star].id })).filter(x => x.song[0]), k = list.findIndex(x => x.i === playing); if (k >= 0) queue(list, k); } else if (playing >= 0) hush(); aura.playing(false); playing = -1; play.textContent = 'Play'; line.play(-1); }
  /** Coming to a strand that holds the song already playing: it moves with it from here. */
  function pickUp() { const on = onAir(); if (!on || playing >= 0 || !here) return; const n = strand.findIndex(s => (s.video ?? s.maybe) === on.video || stars[s.star].id === on.id && sameSong(s.title, on.title)); if (n < 0) return; playing = n; take(n); play.textContent = 'Stop'; line.play(n); aura.playing(true); select(n); sway(strand[n]); dock(); }
  function quiet() { aura.playing(false); const was = playing; playing = -1; play.textContent = 'Play'; line.play(-1); if (was >= 0) hush(); }
  /** What is known about one song, with what can be done to it. */
  function select(n) {
    const s = strand[n]; card.hidden = !s; if (!s) return; if (mode === 'album') return tell(s, n); const star = stars[s.star], src = photo(photos, star.id, true), img = src && el('img', { className: 'face', src, alt: '', referrerPolicy: 'no-referrer', onerror: e => e.target.remove() });
    const edit = mode === 'list' ? [n > 0 && b('Earlier', () => move(n, -1)), n < strand.length - 1 && b('Later', () => move(n, 1)), b('Remove', () => { const w = was(); if (playing === n) quiet(); strand.splice(n, 1); if (playing > n) playing--; select(-1); edited(w); })].filter(Boolean) : [];
    card.replaceChildren(...(img ? [img] : []), el('div', {}, el('b', { textContent: s.title }), el('p', {}, hue(el('a', { href: artistLink(star.id), textContent: star.name }), color(s.star)), s.year ? `, ${s.year}` : ''), ...(why(s) ? [el('p', { className: 'haze', textContent: why(s) })] : []), ...(edit.length ? [el('div', { className: 'strain left' }, ...edit)] : [])));
  }
  function tell(s, n) {
    const names = s.by.filter(x => x !== stars[s.star].name), person = x => { const i = byName.get(x.toLowerCase()); return i === undefined ? x : hue(el('a', { href: artistLink(stars[i].id), textContent: x }), color(i)); };
    card.replaceChildren(el('div', {}, el('b', { textContent: s.title }), el('p', { className: 'haze', textContent: [`Track ${n + 1}`, clock(s.secs)].filter(Boolean).join(', ') }), ...(names.length ? [el('p', {}, 'With ', ...names.flatMap((x, i) => i ? [', ', person(x)] : [person(x)]))] : []),
      ...(playable(s) ? [] : [el('p', {}, 'No video for this one here yet. ', el('a', { href: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${stars[s.star].name} ${s.title}`)}`, target: '_blank', rel: 'noopener', textContent: 'Find it on YouTube' }))])));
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
      el('h2', { textContent: 'Your beats' }), el('ul', {}, ...beats.map(s => row('#' + s.link, s.name, s.colors, 'Beat')), el('li', {}, b('Make a beat like a song', () => alike(), 'new'))));
  }
  rows.append(el('h2', { textContent: 'Every kind of music' }), ...sky.regions.map(r => { const all = [...r.genres].sort((x, y) => sky.genres[y].members.size - sky.genres[x].members.size); let shown = 14; const list = el('p'), more = b('More', () => { shown += 60; fill(); });
    const fill = () => { list.replaceChildren(...all.slice(0, shown).map(n => el('a', { href: '#' + sky.genres[n].slug, textContent: genreName(sky.genres[n].slug) })), ...(shown < all.length ? [more] : [])); }; fill();
    return hue(el('div', {}, el('h3', {}, el('a', { href: '#region=' + r.key, textContent: r.name })), list), r.color); }));

  const usual = {}; let here = false;
  getPhotos().then(p => { photos = p; if (here) draw({ grow: false, keep: true }); }).catch(err => console.error(err));
  return {
    show(want) {
      if (!here) { here = true; Object.assign(usual, juke); juke.stop = () => { quiet(); hush(); }; juke.onchange = () => { if (!onAir() && playing >= 0 && !juke.onend) quiet(); }; juke.onbox = dock; juke.ontick = (at, of) => { if (mode === 'album' && playing >= 0) line.reach(playing, at / of); }; line.live(true); library(); } letGo(); fresh.textContent = 'Start over';
      document.title = 'Serenade'; if (want.album) { scrollTo(0, 0); page.scrollTop = 0; openAlbum(want.album); } else if (want.songs) openList(want.songs, want.name); else begin(want.picks ?? read('dna').filter(p => typeof p === 'string'));
    },
    leave() { letGo(); record = null; here = false; for (const k of ['stop', 'onchange', 'onbox', 'ontick']) juke[k] = usual[k]; line.live(false); aura.hide(); document.body.classList.remove('docked'); },
  };
}
