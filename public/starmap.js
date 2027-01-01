// The artist galaxy's screen: the panel, the names among the stars, and what a click does. Loaded the first time the galaxy is opened.
import { alike, $, calm, combo, el, hue, ping, small, store, svg, youtube } from './dom.js';
import { nearName } from './touch.js';
import { arrange, shown as performed } from './arrange.js';
import { getPeople, getSky, getSongs as loadSongs } from './atlas.js';
import { CRACK, THUMP, hits, lengthOf } from './band.js';
import { grooveFor } from './grooves.js';
import { hush, inAd, juke, playFrom, playSong, playing as onAir, singing } from './jukebox.js';
import { artistLink, bloodline, chart, descent, fromYear, findStars, formation, history, legacy, pathLink, route, shared, spread } from './sky.js';
import { createGalaxy } from './galaxy.js';
import { getVideos } from './album.js';
import { follow, grooveOfStar } from './follow.js';
import { discography, getReleases } from './releases.js';
import { fadeBeat, playBeat, stopBeat } from './studio.js';

const DOWN = '#ff7a52', UP = '#8fb4ff', FAINT = { down: '#7a2f1c', up: '#2c3f78' };
// The genre whose beat speaks for each region.
const ANTHEM = { 'Hip-hop': 'boom-bap', 'R&B, soul and funk': 'funk', 'Jazz and blues': 'swing', 'Reggae and Caribbean': 'reggae', Rock: 'rock-music', Metal: 'heavy-metal-music', Punk: 'punk', Electronic: 'house', Pop: 'pop-music', 'Country and folk': 'country', 'Classical and stage': 'classical-music', Latin: 'salsa', African: 'afrobeats', 'Asian and Middle Eastern': 'arabic-music' };
const json = r => { if (!r.ok) throw new Error(`HTTP ${r.status} for ${r.url}`); return r.json(); };

export async function createStarmap({ canvas, world, graph }) {
  // Setting up is split into short pieces, so a slow phone can still answer a touch in between.
  const breathe = () => new Promise(r => setTimeout(r));
  const [sky, data, photos] = await Promise.all([getSky(graph), getPeople(), fetch('data/photos.json').then(json).catch(() => ({}))]);
  // Most photos stay on Wikimedia's servers. Their list is long, so the wide view doesn't wait for it.
  const WIKI = 'https://upload.wikimedia.org/wikipedia/commons/', more = fetch('data/more_photos.json').then(json).then(list => { for (const [id, [by, licence, place, w, h]] of Object.entries(list)) photos[id] ??= [by, licence, 'https://commons.wikimedia.org/wiki/File:' + place.slice(5), w, h, place]; }).catch(err => console.error(err));
  if (location.hash !== '#galaxy') await more;
  const genreOf = slug => graph.nodes[graph.bySlug.get(slug)], { stars } = sky; await breathe();
  const color = s => sky.regions[s.region].color, tone = n => sky.regions[sky.genres[n].region].color, when = s => s.born ? `born ${s.born}` : s.from ? `since ${s.from}` : '', years = s => s.born && s.ended ? `${s.born} to ${s.ended}` : s.born ? `Born ${s.born}` : s.from ? `Since ${s.from}` : '';
  let tags = [], count = 0, current = null, hover = null; const tip = el('span', { className: 'tip' });

  /** Where a photo comes from: here, or Wikimedia at one of the sizes it keeps ready. big is for portraits, otherwise a thumbnail. */
  const source_ = (id, big) => { const [, , , w, , place] = photos[id], size = big ? 330 : 120; return !place ? `photos/${id}.webp` : w <= size ? WIKI + place : `${WIKI}thumb/${place}/${size}px-${place.slice(5)}`; };
  const face = (s, props = {}, big = false) => {
    if (!photos[s.id]) return null; const img = el('img', { className: 'face', alt: '', decoding: 'async', ...props }); img.loading = props.loading ?? 'lazy'; img.referrerPolicy = 'no-referrer'; img.src = source_(s.id, big);
    img.onerror = () => { const box = img.closest('.portrait'); if (box) { if (box.nextElementSibling?.className === 'credit') box.nextElementSibling.remove(); box.remove(); } else img.replaceWith(hue(el('span', { className: 'none' }), color(s))); }; return img;
  };
  const go = i => { location.hash = artistLink(stars[i].id); };

  /* ---------- names among the stars ---------- */
  function onFrame(points, { moving, dt, over }) {
    const W = canvas.clientWidth, H = canvas.clientHeight, edge = W - (small.matches ? 0 : 350), used = [], fresh = count++ % 5 === 0;
    if (fresh) { const b = document.querySelector('.title').getBoundingClientRect(), n = $('name').getBoundingClientRect(); if (!small.matches) used.push({ x: b.x, y: b.y, w: Math.max(n.width, 200), h: b.height }); if (!dock.hidden) { const d = dock.getBoundingClientRect(), c = canvas.getBoundingClientRect(); used.push({ x: d.x, y: d.y - c.y, w: d.width, h: d.height }); } const j = $('juke'); if (j && !j.hidden) { const d = j.getBoundingClientRect(), c = canvas.getBoundingClientRect(); used.push({ x: d.x, y: d.y - c.y, w: d.width, h: d.height }); } listen(points, edge, H); }
    if (roam && count % 25 === 0) meet();
    if (running && !inAd()) { year = Math.min(past.last, year + dt * (!hearing() ? year < 1950 ? 8 : 4 : year < 1950 ? 5 : .8)); if (year >= past.last) { running = false; closing = setTimeout(hush, 9000); } travel(); if (running && hearing() && performance.now() > nextSong) eraSong(); }
    points.forEach((p, i) => {
      const t = tags[i]; if (!t) return; const y = p.y - t.h / 2;
      if (t.clear) t.gap = Math.min(W * .16, Math.max(24, p.near * 1.05 + 8)); // names on a bloodline stand clear of its strands
      if (fresh) { t.left = p.x + t.gap + t.w > edge - 4 || (t.left && p.x + t.gap + t.w > edge - 40); }
      const x = t.left ? p.x - t.gap - t.w : p.x + t.gap;
      if (fresh) {
        if (t.faced) { const on = p.near > (t.is ? 48 : 58); if (on !== !!t.is) { t.is = on; t.a.classList.toggle('pic', on); measure(t); } }
        t.show = !t.gone && p.on && p.seen && p.fill >= t.from && p.fill < t.to && p.x < edge && x > 4 && x + t.w < edge && y > (small.matches ? (trip ? 106 : 66) : trip ? 132 : 62) && y + t.h < H - (small.matches ? 84 : 6) && !used.some(u => x < u.x + u.w + 6 && x + t.w + 6 > u.x && y < u.y + u.h + 3 && y + t.h + 3 > u.y);
        if (t.show) used.push({ x, y, w: t.w, h: t.h });
      }
      t.alpha += ((t.show ? moving ? .75 : 1 : 0) - t.alpha) * Math.min(1, dt * (t.show ? 6 : 20));
      t.a.style.opacity = t.alpha.toFixed(2); t.a.classList.toggle('off', t.alpha < .2); t.a.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    tip.style.opacity = over ? 1 : 0; if (over) tip.style.transform = `translate(${(over.x + 14).toFixed(1)}px, ${(over.y - 9).toFixed(1)}px)`;
  }

  /* ---------- time travel ---------- */
  const past = history(sky, new Date().getFullYear()); let year = past.last, running = false, place = null;
  const play = el('button', { type: 'button', className: 'mutate' }), shownYear = el('output', { className: 'year' }), told = el('p', { className: 'told' });
  const slide = el('input', { type: 'range', min: past.first, max: past.last, step: 1, value: past.last }); slide.setAttribute('aria-label', 'Year');
  // The hill behind the slider is how many artists came up each year.
  const peak = Math.max(...past.fresh.slice(1)), hill = svg('svg', { viewBox: `0 0 ${past.fresh.length - 1} 30`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: `M0 30${past.fresh.map((n, x) => `L${x} ${(30 - 29 * Math.min(1, (x ? n : past.fresh[1]) / peak)).toFixed(1)}`).join('')}L${past.fresh.length - 1} 30Z` }));
  const dock = el('section', { id: 'dock', hidden: true }, play, shownYear, el('div', { className: 'track' }, hill, slide), told); dock.setAttribute('aria-label', 'Time travel');
  document.querySelector('.views').before(dock);
  function travel() {
    const y = Math.floor(year), today = y >= past.last, n = place === null ? past.at(y) : past.regions(y)[place], up = sky.regions[past.rising(y)];
    stage.time(...(today ? [] : [year, sky.regions.map(r => past.share(y, r.i))])); dock.classList.toggle('away', !today);
    if (+slide.value !== y) slide.value = y; slide.style.setProperty('--at', `${(y - past.first) / (past.last - past.first) * 100}%`); slide.setAttribute('aria-valuetext', today ? 'Now' : String(y));
    shownYear.textContent = today ? 'Now' : y; play.textContent = running ? 'Pause' : 'Travel through time';
    told.textContent = today ? 'Drag back to see who was around.' : place === null ? `${n.toLocaleString('en')} artists so far. Most new ones: ${up.name}.` : `${n.toLocaleString('en')} artists so far.`;
  }
  const when_ = (y, go_ = false) => { year = y; running = go_; travel(); };
  /* Each stretch of years is heard through a real song that came out then. */
  let songs = null, charted = [], asked = null, nextSong = 0, closing = 0, pinned = null; const recent = new Set();
  const hearing = () => store.get('sky-sound') !== 'off';
  const getSongs = () => asked ??= loadSongs().then(s => { songs = s; charted = chart(sky, s); }).catch(err => { console.error(err); asked = null; songs ??= {}; });
  /** Names one star for as long as its song plays. */
  function pin(i) { pinned = i; if (i !== null && !tags.some(t => t.key === i)) { const [t, n] = nameTag({ star: i, extra: true, pic: true }, true); tags.unshift(t); named.unshift(n); $('tags').append(t.a); measure(t); stage.name(named); } }
  async function eraSong(tries = 3) {
    juke.next = juke.prev = juke.onend = null;
    nextSong = performance.now() + 3e5; tune(null); await getSongs(); if (!current || dock.hidden) return;
    const hit = fromYear(charted, year + (running ? 3 : 0), { region: place, skip: recent }, sky); if (!hit) return hush();
    recent.add(hit.star); if (recent.size > 40) recent.delete(recent.values().next().value);
    const s = stars[hit.star], turn = nextSong; if (year < hit.year && running) year = Math.min(hit.year, year + 3);
    const ok = await playSong(hit.song, s.name, undefined, s.id); if (turn !== nextSong || !hearing()) return;
    if (ok) { nextSong = performance.now() + 9500; if (current && !dock.hidden) { pin(hit.star); stage.beat(s.region, 1); } } else if (tries && (running || !dock.hidden) && current) return eraSong(tries - 1);
  }
  const settleSound = () => { clearTimeout(closing); hush(); pin(null); if (current?.region) tune(anthem(place), place); };
  play.onclick = () => { if (running) { when_(year); return settleSound(); } clearTimeout(closing); recent.clear(); nextSong = 0; when_(year >= past.last ? past.first : year, true); };
  slide.oninput = () => { when_(+slide.value); };
  slide.onchange = () => { if (year >= past.last) settleSound(); else if (hearing()) { clearTimeout(closing); eraSong(); } };
  /** Puts the slider away, or brings it out for the whole galaxy (null) or one region. Leaving it returns to today. */
  function clock(on, r = null) { if (!on || r !== place) { clearTimeout(closing); if (running) { running = false; hush(); } pinned = null; } place = r; dock.hidden = !on; when_(on ? year : past.last); }

  /* ---------- sound ---------- */
  let wanted = null, playing = null, swap = 0; const loud = el('button', { id: 'sound', type: 'button', className: 'switch', }, el('i'), el('span'));
  document.querySelector('.views').before(loud);
  /** One button for sound. While anything can be heard it says so and stops it; otherwise it is an on and off switch. */
  const sounding = () => singing() || !!playing;
  const heard = () => {
    const on = sounding(); loud.classList.toggle('on', on); loud.lastChild.replaceChildren(...on ? ['Stop', el('span', { className: 'wide' }, ' sound')] : ['Sound']);
    if (on) loud.removeAttribute('aria-pressed'); else loud.setAttribute('aria-pressed', hearing()); loud.title = on ? 'Stop the music' : 'Hear the cloud you are in';
  };
  function begin() {
    playing = null; if (!wanted || !current || singing() || store.get('sky-sound') === 'off') return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // sound started before the first touch would stay silent for good
    const groove = performed(grooveFor(graph, wanted.node).groove), { r } = wanted, mine = playing = wanted;
    const step = (n, sounding) => {
      let hit = 0; const deep = groove.parts.some(p => THUMP.test(p.voice));
      for (const [i, p] of groove.parts.entries()) { const c = sounding(i) && hits(p, n); if (c) hit = Math.max(hit, (THUMP.test(p.voice) ? 1 : CRACK.test(p.voice) ? .55 : !deep && n % groove.per === 0 ? .6 : 0) * (c === '-' ? .35 : 1)); }
      if (hit) stage.beat(r, hit);
    };
    if (!playBeat(arrange(groove), { length: lengthOf(groove), onStep: step, onStop: () => { if (playing === mine) playing = null; heard(); } })) { playing = null; heard(); return; }
    heard();
    fadeBeat(0, 0); fadeBeat(.75, 1.6);
  }
  /** Asks for the beat of a genre, felt by a region; null for silence. What was playing fades out first. */
  function tune(slug, r) {
    const next = slug ? { node: graph.bySlug.get(slug), r } : null;
    if (next && next.node === undefined) return tune(null);
    if (next?.node === wanted?.node && next?.r === wanted?.r) return;
    wanted = next; clearTimeout(swap); if (playing) { fadeBeat(0, .5); swap = setTimeout(() => { stopBeat(); begin(); }, 520); } else begin();
  }
  loud.onclick = () => {
    const on = !sounding() && !hearing(); store.set('sky-sound', on ? 'on' : 'off');
    if (!on) { clearTimeout(closing); clearTimeout(swap); hush(); pin(null); if (playing) { stopBeat(); playing = null; } } else if (trip) trip.sing?.(); else if (running) nextSong = 0; else begin();
    heard();
  };
  // Stop on the player ends a single song. Mid-ride or in time travel another would follow, so there it turns the sound off.
  juke.onchange = () => { heard(); if (!singing()) mark(); }; juke.stop = () => trip || running ? loud.click() : hush(); heard();
  /** Shows which of the songs on this page is on. */
  function mark() { const on = onAir(), n = on && orbiting ? orbiting.list.findIndex(x => x[0] === on.video) : -1; stage.playing(n < 0 || n > 11 ? null : n); document.querySelectorAll('.songs button').forEach(b => b.toggleAttribute('data-on', !!on && b.value === on.video)); }
  /** Whoever is singing, their cloud feels it, and so does their bloodline when it is the one showing. */
  function react() { mark(); const on = onAir(), i = on && current ? sky.byId.get(on.id) : undefined; if (i === undefined) return; const s = stars[i]; follow(grooveOfStar(graph, sky, s), h => { if (current?.artist === s.id || trip) stage.hit(s.region, h); else if (h.kick) stage.beat(s.region, h.kick * .7); }); }
  addEventListener('song', () => { if (current) react(); });
  // Browsers keep a page silent until someone touches it, and the beat stops when the tab is hidden.
  const wake = () => { if (wanted && !playing && current) begin(); };
  addEventListener('pointerup', () => setTimeout(wake, 60)); addEventListener('keyup', () => setTimeout(wake, 60)); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  const anthem = r => ANTHEM[sky.regions[r].name];
  /** Out in the whole galaxy, scrolling into a cloud is enough to hear it. */
  function listen(points, edge, H) {
    if (singing() || running || !current || current.region || current.genre || current.artist || current.path) return;
    let near = null; points.forEach((p, i) => { const r = tags[i]?.hubOnly; if (r === undefined || !p.seen) return; if (p.fill > (wanted?.r === r ? .85 : 1.05) && Math.abs(p.x - edge / 2) < edge * .5 && Math.abs(p.y - H / 2) < H * .5 && (!near || p.fill > near.fill)) near = { r, fill: p.fill }; });
    tune(near && anthem(near.r), near?.r);
  }

  /* ---------- riding a bloodline ---------- */
  let trip = null;
  const stopRide = document.createElement('button'); Object.assign(stopRide, { type: 'button', id: 'stopride', className: 'mutate', textContent: 'Stop the ride', hidden: true }); document.querySelector('.views').before(stopRide);
  const skip = el('button', { type: 'button', id: 'skipride', hidden: true, textContent: 'Next artist' }); skip.onclick = () => trip?.next(); stopRide.after(skip);
  function endRide(back = true) {
    if (!trip) return; const t = trip; trip = null; clearTimeout(t.timer); if (back) hush(); stopRide.hidden = skip.hidden = true; if (document.activeElement === document.body) t.button.focus({ preventScroll: true }); t.button.textContent = 'Ride the bloodline'; for (const li of t.rows) li.removeAttribute('aria-current');
    if (back) { stage.calmDown(t.last); t.finish(); tune(null); }
  }
  /** Down the strand one person at a time, each with one of their own songs, then back out to the whole line. */
  function ride(i, line, rows, button, finish) {
    juke.next = juke.prev = juke.onend = null; trip = { i, rows, button, finish, last: null, timer: 0, heard: new Set() }; button.textContent = 'Stop the ride'; stopRide.hidden = skip.hidden = false; tune(null); getSongs(); if (small.matches) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    const stops = [{ to: i }, ...line]; let k = 0;
    const next = () => {
      if (!trip) return; clearTimeout(trip.timer); if (k === stops.length) return endRide();
      const { to, from } = stops[k], s = stars[to]; stage.visit(to, trip.last, k ? (k % 2 ? .3 : -.3) : 0); trip.last = to;
      title(s.name, years(s), from === undefined ? 'Every step down is someone who shaped the one above.' : `Influenced ${stars[from].name.replace(/\.$/, '')}.`);
      rows.forEach((li, n) => n === k - 1 ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')); if (k && !small.matches) rows[k - 1].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      const mine = ++k, here = () => trip && k === mine, wait = ms => { if (here()) { clearTimeout(trip.timer); trip.timer = setTimeout(next, ms); } };
      // Long enough to hear them. Someone without a song is passed a little quicker, while the last song plays on.
      const sing = async () => {
        await getSongs(); if (!here()) return; if (!hearing()) return wait(3500);
        for (const song of (songs[s.id] ?? []).filter(x => !trip.heard.has(x[0]))) { trip.heard.add(song[0]); if (await playSong(song, s.name, undefined, s.id)) { if (here()) { stage.beat(s.region, 1); wait(12e3); } return; } if (!here()) return; if (!hearing()) return wait(3500); }
        if (here()) { hush(); wait(3500); }
      };
      trip.next = next; trip.sing = sing; wait(26e3); sing();
    };
    next();
  }
  stopRide.onclick = () => endRide(); addEventListener('keydown', e => { if (e.key === 'Escape') endRide(); });

  await breathe();
  const stage = createGalaxy(canvas, sky, { map: world.cloud, renderer: world.renderer, calm, small: small.matches, onFrame });
  /**
   * list, most important first: { region: n }, { genre: n, main } or { star: n, main, note }.
   * With open set, region names stand alone from far off, and genres then artists appear as you get closer.
   */
  const keyOf = l => l.star ?? (l.genre !== undefined ? 'g' + l.genre : 'r' + l.region); let named = [], roam = false;
  /** One name: its element, when it may show, and the point it hangs on. */
  function nameTag(l, open) {
    const level = (from, to = 99) => open ? { from, to } : { from: 0, to: 99 }, key = keyOf(l);
    if (l.region !== undefined) { const r = sky.regions[l.region]; return [{ key, a: hue(el('a', { className: 'region', href: '#region=' + r.key, textContent: r.name }), r.color), gap: 0, alpha: 0, mid: true, hubOnly: r.i, ...level(0, 1.5) }, { at: r.at, hub: r }]; }
    if (l.genre !== undefined) {
      const g = sky.genres[l.genre], top = g.head === l.genre, a = hue(el('a', { className: 'genre' + (l.main ? ' big' : top ? ' head' : ''), href: (l.main ? '#' : '#galaxy=') + g.slug, textContent: genreOf(g.slug).name }), tone(l.genre));
      if (l.main) a.append(el('small', { textContent: `Open in the ${store.get('view') === 'tree' ? 'tree' : 'helix'}` }));
      return [{ key, a, gap: 0, alpha: 0, mid: true, ...level(top ? .52 : 1.3), ...(!open && !top && !l.main ? { from: 1.3 } : {}) }, { at: g.at, hub: sky.regions[g.region] }];
    }
    const s = stars[l.star], a = el('a', { className: 'star' + (l.main ? ' main' : l.pic ? ' pic' : ''), href: artistLink(s.id) }), pic = face(s, {}, l.main), words = el('span', { textContent: s.name }); if (l.note) words.append(el('small', { textContent: l.note })); if (pic) a.append(pic); a.append(words); a.draggable = false;
    return [{ key, a, gap: l.main ? 22 : l.line ? 26 : 11, clear: l.line || l.note === 'comes from', alpha: 0, faced: !!pic && !l.main && !l.pic, extra: l.extra, ...level(l.extra ? 0 : 1.05) }, { at: stage.point(s.i), star: s.i, hub: sky.regions[s.region] }];
  }
  const measure = t => { t.w = t.a.offsetWidth; t.h = t.a.offsetHeight; if (t.mid) t.gap = -t.w / 2; };
  function label(list, open = false) {
    const seen = new Set(), made = list.filter(l => { const k = keyOf(l); return !seen.has(k) && seen.add(k); }).map(l => nameTag(l, open));
    tags = made.map(m => m[0]); named = made.map(m => m[1]); roam = false;
    $('tags').replaceChildren(...tags.map(t => t.a), tip); tags.forEach(measure); count = 0; stage.name(named);
  }
  /** Flying through a cloud: whoever drifts close gets a name, and a face once they are close enough. */
  function meet() {
    const close = stage.around(small.matches ? 8 : 16, 16), keep = new Set(close); if (pinned !== null) keep.add(pinned); let changed = false;
    for (let i = tags.length - 1; i >= 0; i--) if (tags[i].extra && !keep.has(tags[i].key) && tags[i].alpha < .05) { tags[i].a.remove(); tags.splice(i, 1); named.splice(i, 1); changed = true; }
    const have = new Set(tags.map(t => t.key)); for (const t of tags) if (t.extra) t.gone = !keep.has(t.key);
    for (const i of close) if (!have.has(i)) { const [t, n] = nameTag({ star: i, extra: true }, true); tags.push(t); named.push(n); $('tags').append(t.a); measure(t); changed = true; }
    if (changed) stage.name(named);
  }

  /* ---------- the panel ---------- */
  const title = (name, when, desc) => { if (!trip) document.title = `${name} · Serenade`; $('name').textContent = name; $('name').classList.toggle('long', name.length > 13); $('when').textContent = when; $('desc').textContent = desc; };
  const panel = (...parts) => { $('notes').replaceChildren(...parts.filter(Boolean)); $('notes').scrollTop = 0; };
  const link = (href, text) => el('a', { href, textContent: text }), h2 = (text, c) => el('h2', {}, ...(c ? [hue(el('i', { className: 'way' }), c)] : []), text);
  const names = list => el('div', { className: 'kin' }, ...list.map(i => hue(link(artistLink(stars[i].id), stars[i].name), color(stars[i]))));
  const genres = list => el('div', { className: 'kin' }, ...list.map(n => { const g = sky.genres[n]; return hue(link('#galaxy=' + g.slug, genreOf(g.slug).name), tone(n)); }));
  const source = l => el('a', { className: 'source', href: l.url, target: '_blank', rel: 'noopener', textContent: l.source, title: `Where this is recorded` });
  const row = (s, l, small_) => { const words = el('div', {}, link(artistLink(s.id), s.name)); if (small_) words.append(el('small', { textContent: small_ })); return el('li', {}, face(s) ?? hue(el('span', { className: 'none' }), color(s)), words, l ? source(l) : ''); };
  function ties(links, side) {
    const FIRST = 6, rows = links.map(l => () => row(stars[l[side]], l)), list = el('ul', { className: 'ties' }, ...rows.slice(0, FIRST).map(f => f())); if (rows.length <= FIRST) return [list];
    const more = el('button', { type: 'button', className: 'more', textContent: `Show ${rows.length - FIRST} more` }); more.onclick = () => { list.append(...rows.slice(FIRST).map(f => f())); more.remove(); }; return [list, more];
  }
  let ids = 0;
  /** A search box for an artist; pick gets the star. */
  function seek(label_, pick, value = '') {
    const n = ++ids, input = el('input', { id: 'seek' + n, type: 'search', placeholder: label_, value, autocomplete: 'off', spellcheck: false }), list = el('ul', { id: 'found' + n, className: 'results', hidden: true });
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-label', label_); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-autocomplete', 'list'); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Matching artists');
    combo(input, list, { find: t => findStars(sky, t), tell: i => [stars[i].name, genreOf(sky.genres[stars[i].genres[0]?.[0]]?.slug)?.name ?? ''], pick: i => { input.value = stars[i].name; pick(i); }, none: 'No artist by that name' });
    return el('div', { className: 'seek' }, input, list);
  }
  function between(a = null, b = null) {
    const ends = [a, b], set = n => i => { ends[n] = i; if (ends[0] !== null && ends[1] !== null && ends[0] !== ends[1]) location.hash = pathLink(stars[ends[0]].id, stars[ends[1]].id); };
    return [seek('First artist', set(0), a === null ? '' : stars[a].name), seek('Second artist', set(1), b === null ? '' : stars[b].name)];
  }
  const credits = () => el('p', { className: 'haze credits' }, 'Artists and most influence links come from ', link('https://www.wikidata.org', 'Wikidata'), ', the rest from ', link('https://en.wikipedia.org', 'Wikipedia'), '. Every link names its source, and many real influences aren’t recorded yet.');

  /* ---------- the four things it can show ---------- */
  const famous = [...stars].filter(s => s.down.length).sort((a, b) => b.down.length - a.down.length);
  const bigGenres = [...sky.genres.keys()].sort((a, b) => sky.genres[b].members.size + (genreOf(sky.genres[b].slug).links ?? 0) * .4 - sky.genres[a].members.size - (genreOf(sky.genres[a].slug).links ?? 0) * .4), bySize = [...sky.regions].sort((a, b) => b.stars - a.stars);
  const everyone = () => [...bySize.map(r => ({ region: r.i })), ...bySize.flatMap(r => [...bigGenres.filter(n => sky.genres[n].region === r.i).slice(0, 9).map(n => ({ genre: n })), ...famous.filter(s => s.region === r.i).slice(0, 7).map(s => ({ star: s.i }))])];
  /** Every region as a small galaxy of its own, drawn from its real stars seen from above and sized by how many there are. */
  let minis = null;
  function worlds() {
    if (minis) return minis;
    const W = 312, spots = [], most = bySize[0].stars, dpr = Math.min(2, devicePixelRatio || 1); let deep = 0;
    minis = el('ul', { className: 'worlds' });
    for (const r of bySize) {
      const R = 22 + 38 * Math.sqrt(r.stars / most), wide = Math.max(R, 41); let best = null;
      // Each one settles into the highest gap it fits.
      for (let x = wide; x <= W - wide; x += 3) for (let y = R; y < (best?.y ?? 2e3); y += 3) if (spots.every(s => Math.hypot(s.x - x, s.y - y) > (s.R + R) * .93 && (Math.abs(s.x - x) > s.wide + wide || Math.abs(s.y - y) > 40))) { best = { x, y, R, wide }; break; }
      spots.push(best); deep = Math.max(deep, best.y + R);
      const art = el('canvas'), size = R * 2.5, c = art.getContext('2d'); art.width = art.height = size * dpr; art.style.cssText = `width:${size}px;height:${size}px`; art.setAttribute('aria-hidden', 'true');
      c.scale(dpr, dpr); c.translate(size / 2, size / 2); c.globalCompositeOperation = 'lighter';
      const fog = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.15); fog.addColorStop(0, r.color + '99'); fog.addColorStop(.45, r.color + '3d'); fog.addColorStop(1, r.color + '00'); c.fillStyle = fog; c.fillRect(-size / 2, -size / 2, size, size);
      for (const s of stars) if (s.region === r.i) { const big = s.size > 5; c.globalAlpha = big ? 1 : .6; c.fillStyle = big ? '#fff' : r.color; c.beginPath(); c.arc((s.x - r.at[0]) / r.r * R, (s.z - r.at[2]) / r.r * R, big ? 1.1 : .55, 0, 7); c.fill(); }
      const a = hue(el('a', { href: '#region=' + r.key }, art, el('b', { textContent: r.name }), el('small', { textContent: `${r.stars.toLocaleString('en')} artists` })), r.color); a.style.cssText += `;left:${best.x}px;top:${best.y}px;--size:${(11.5 + 4 * Math.sqrt(r.stars / most)).toFixed(1)}px`;
      a.onpointerenter = a.onfocus = () => stage.point_out(r.i); a.onpointerleave = a.onblur = () => stage.point_out(null); minis.append(el('li', {}, a));
    }
    minis.style.height = deep + 14 + 'px'; return minis;
  }
  function overview(cut) {
    title('Artist galaxy', `${stars.length.toLocaleString('en')} artists`, 'Where artists live, and who they come from.');
    panel(el('ul', { className: 'key' }, el('li', { className: 'k-region' }, 'Each cloud is a kind of music.'), el('li', { className: 'k-star' }, 'Each star is an artist who makes it.'), el('li', { className: 'k-age' }, 'Old-school artists burn red, new ones burn blue.'), el('li', { className: 'k-spark' }, 'Each spark runs from an artist to someone they influenced.')),
      h2('Fly into'), worlds(),
      h2('Connect two artists'), ...between(), credits());
    label(everyone(), true); stage.light([], []); stage.home(cut); clock(true); roam = true;
  }
  function region(k, cut) {
    const r = sky.regions[k], list = r.genres.slice().sort((a, b) => bigGenres.indexOf(a) - bigGenres.indexOf(b)), top = famous.filter(s => s.region === k), pics = top.filter(s => photos[s.id]).slice(0, 9);
    title(r.name, `${r.stars.toLocaleString('en')} artists, ${r.genres.length} genres`, '');
    const more = el('button', { type: 'button', className: 'more', textContent: `Show all ${list.length} genres` }), box = genres(list.slice(0, 18)); more.onclick = () => { box.replaceWith(genres(list)); more.remove(); };
    panel(h2('Most influential here'), pics.length ? el('div', { className: 'faces' }, ...pics.map(s => el('a', { href: artistLink(s.id) }, face(s, {}, true), s.name))) : names(top.slice(0, 9).map(s => s.i)), h2('Genres'), box, list.length > 18 ? more : null, credits());
    label([...list.slice().sort((a, b) => (sky.genres[b].head === b) - (sky.genres[a].head === a)).slice(0, 40).flatMap((n, i) => [{ genre: n }, ...(top[i] ? [{ star: top[i].i }] : [])]), ...top.slice(26, 50).map(s => ({ star: s.i }))]); stage.light([], []); stage.region(r, cut); stage.enter(k); clock(true, k); tune(anthem(k), k); roam = true;
  }
  function genre(n, cut) {
    const g = sky.genres[n], node = genreOf(g.slug), list = [...g.members].sort((a, b) => b[1] - a[1] || stars[b[0]].size - stars[a[0]].size).map(m => m[0]);
    title(node.name, `${list.length} artists`, node.desc ? node.desc[0].toUpperCase() + node.desc.slice(1) : '');
    const pics = list.filter(i => photos[stars[i].id]).slice(0, 9), rest = list.filter(i => !pics.includes(i));
    const home = sky.regions[g.region];
    panel(el('p', {}, link('#region=' + home.key, home.name)), el('p', { style: 'margin-top:14px' }, el('a', { className: 'open', href: '#' + g.slug, textContent: `Open ${node.name} in the ${store.get('view') === 'tree' ? 'tree' : 'helix'}` })), pics.length ? el('div', { className: 'faces', style: 'margin-top:22px' }, ...pics.map(i => el('a', { href: artistLink(stars[i].id) }, face(stars[i], {}, true), stars[i].name))) : null, ...(rest.length ? [h2(pics.length ? 'Also here' : 'Artists'), names(rest)] : []), credits());
    label([{ genre: n, main: true }, ...list.map(i => ({ star: i }))]); stage.light(list, []); stage.close([g.at, ...list.slice(0, 16).map(stage.point)], 9, cut); tune(g.slug, g.region); stage.enter(g.region);
  }
  /** What sets a legend apart: how many artists trace back to them, decade by decade. */
  function crown(i) {
    const { all, decades } = legacy(sky, i), most = Math.max(1, ...decades.map(d => d[1])), first = decades[0]?.[0] ?? 0, last = decades.at(-1)?.[0] ?? 0, by = new Map(decades), cols = []; for (let d = first; d <= last; d += 10) cols.push([d, by.get(d) ?? 0]);
    const chart_ = hue(el('ol', { className: 'reach' }, ...cols.map(([d, n]) => { const li = el('li', {}, el('i'), el('span', { textContent: `${String(d).slice(2)}s` })); li.style.setProperty('--n', Math.sqrt(n / most).toFixed(3)); li.title = `${n} came up in the ${d}s`; return li; })), color(stars[i]));
    return el('section', { className: 'legend' }, el('p', { className: 'sign' }, el('b', { textContent: all.toLocaleString('en') }), ' artists here trace back to them, directly or through someone else.'), ...(cols.length > 1 ? [chart_] : []));
  }
  let orbiting = null; // the songs circling whoever is on screen
  function artist(i, cut, shaped) {
    const s = stars[i], pic = face(s, { loading: 'eager', width: photos[s.id]?.[3], height: photos[s.id]?.[4], alt: s.name }, true), line = bloodline(sky, i); if (!line.length) shaped = s.down.length > 0;
    const near = s.down.length + s.up.length ? [] : [...sky.genres[s.genres[0]?.[0]]?.members.keys() ?? []].filter(j => j !== i).slice(0, 12);
    title(s.name, years(s), s.genres.slice(0, 3).map(([n]) => genreOf(sky.genres[n].slug).name).join(', '));
    const [by, licence, page] = photos[s.id] ?? [], out = [];
    if (s.up.length && s.down.length) out.push(el('nav', { className: 'modes' }, ...[[false, 'Where they come from'], [true, 'Who they shaped']].map(([on, text]) => { const a = link(artistLink(s.id) + (on ? '+shaped' : ''), text); if (on === !!shaped) a.setAttribute('aria-current', 'page'); return a; })));
    if (pic) out.push(hue(el('div', { className: 'portrait' }, pic), color(s)), el('p', { className: 'credit' }, 'Photo: ', el('a', { href: page, target: '_blank', rel: 'noopener', textContent: by }), `, ${licence}, shown in black and white`));
    if (sky.legends.includes(i)) out.push(crown(i));
    const mine = el('div', { className: 'songs' }), records = el('div'); out.push(mine, records); const gone = () => current?.artist !== s.id, start = (song, n = -1) => {
      endRide(); const list = orbiting?.list ?? [song], k = Math.max(0, n < 0 ? list.findIndex(x => x[0] === song[0]) : n); playFrom(list.map(x => ({ song: x, artist: s.name, id: s.id })), k).then(ok => { if (!ok && !gone()) mark(); });
    };
    Promise.all([getSongs(), getVideos(s.id).catch(() => [])]).then(([, videos]) => {
      // The best known ones first, then everything else of theirs that can be played.
      const list = [...songs[s.id] ?? []], has = new Set(list.flatMap(x => [x[0], x[1].toLowerCase()])); for (const [v, t] of videos) if (!has.has(v) && !has.has(t.toLowerCase())) { has.add(v).add(t.toLowerCase()); list.push([v, t]); }
      if (gone() || !mine.isConnected) return; orbiting = { list, start }; stage.orbit(i, Math.min(12, list.length)); const FIRST = 5, more = el('button', { type: 'button', className: 'more', textContent: `Show all ${list.length} songs` }); more.onclick = () => { more.remove(); for (const b of mine.children) b.hidden = false; };
      if (list.length) mine.append(el('div', { className: 'songhead' }, h2('Songs'), el('button', { type: 'button', className: 'mutate', textContent: 'Play', onclick: () => start(list[0], 0) })), ...list.map((song, n) => { const b = el('button', { type: 'button' }, el('b', { textContent: song[1] }), song[2] ? el('small', { textContent: song[2] }) : ''); b.value = song[0]; b.hidden = n >= FIRST; b.onclick = () => start(song, n); b.onpointerenter = () => { if (n < 12) stage.overSong(n); }; b.onpointerleave = () => stage.overSong(null); return b; }), ...(list.length > FIRST ? [more] : [])); mine.after(el('button', { type: 'button', className: 'likeit', textContent: 'Make a beat like theirs', onclick: () => alike('', s.name) })); react();
      getReleases(s.id).then(rows => { if (gone() || !records.isConnected || !rows.length) return; records.append(h2('Discography'), discography(rows, { owner: s.id, songs: list, play: song => start(song, list.indexOf(song)), more: (title, by) => youtube(`${by ?? s.name} ${title}`), known: id => sky.byId.has(id) }), el('p', { className: 'haze credits' }, 'From ', link('https://musicbrainz.org', 'MusicBrainz'), '.')); }).catch(err => console.error(err));
    });
    let bolts = [], spots = null;
    if (shaped) {
      const down = spread(sky, i, 'down', 2, 72); out.push(h2(`${s.name} influenced`, DOWN), ...ties(s.down, 'to'));
      bolts = down.map(d => ({ ...d, color: d.step ? FAINT.down : DOWN, end: d.step ? FAINT.down : color(stars[d.to]) })); spots = formation(sky, i, [], down);
      label([{ star: i, main: true, note: 'went on to shape' }, ...down.slice(0, small.matches ? 18 : 60).map(d => ({ star: d.to, note: d.step ? '' : when(stars[d.to]) }))]);
      stage.light([i, ...down.map(d => d.to)], bolts, spots); stage.close([stage.point(i), ...down.filter(d => !d.step).map(d => stage.point(d.to))], 9, cut, .12);
    } else if (line.length) {
      const last = stars[line.at(-1).to], who = s, rideIt = el('button', { type: 'button', className: 'mutate ride', textContent: 'Ride the bloodline' }), { spots: where, sides } = descent(sky, i, line, stage.right(), small.matches ? { first: 2, rest: 1, gap: 2.9 } : {}), main = new Set(line.map(l => l.to)), rest = s.up.filter(l => !main.has(l.from));
      const steps = el('ol', { className: 'ties line' }, ...line.map(({ link: l, from, to }) => row(stars[to], l, [when(stars[to]), `influenced ${stars[from].name}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()))));
      const [n0, w0, d0] = [who.name, $('when').textContent, $('desc').textContent]; rideIt.onclick = () => trip ? endRide() : ride(i, line, [...steps.children], rideIt, () => { title(n0, w0, d0); stage.face([...where.values()], false); });
      out.push(h2(`Where ${s.name} comes from`, UP), rideIt, steps, el('p', { className: 'haze', style: 'margin-top:14px;font-size:13.5px', textContent: last.up.length ? `${last.name}’s own influences are recorded, but none of them came up earlier.` : `The records stop at ${last.name}.` }));
      if (rest.length) out.push(h2('Also influenced by', UP), ...ties(rest, 'from'));
      const body = { line: [i, ...line.map(l => l.to)].map(n => ({ star: n, color: color(stars[n]) })), sides: sides.map(x => ({ from: x.from, to: x.to, step: x.step, color: color(stars[x.to]) })) };
      label([{ star: i, main: true, note: 'comes from' }, ...line.map(l => ({ star: l.to, pic: true, line: true, note: when(stars[l.to]) })), ...sides.map(x => ({ star: x.to, note: when(stars[x.to]) }))]);
      stage.light([i, ...line.map(l => l.to), ...sides.map(x => x.to)], [], where, body); stage.spin(false); stage.face([...where.values()], cut);
    } else {
      out.push(el('p', { className: 'sign', style: pic ? 'margin-top:26px' : '', textContent: `Nobody has recorded ${s.name}’s influences yet.` }), ...(near.length ? [h2('Closest stars'), names(near)] : []));
      label([{ star: i, main: true }, ...near.map(j => ({ star: j }))]); stage.light([i, ...near], []); stage.close([stage.point(i), ...near.map(stage.point)], 9, cut);
    }
    if (s.down.length || s.up.length) out.push(h2(`Connect ${s.name} to`), seek('Another artist', j => { if (j !== i) location.hash = pathLink(s.id, stars[j].id); }));
    if (s.genres.length) out.push(h2('Makes'), genres(s.genres.slice(0, 12).map(g => g[0])));
    out.push(el('p', { style: 'margin-top:34px' }, el('a', { href: youtube(s.name + ' music'), target: '_blank', rel: 'noopener', textContent: `Find more by ${s.name} on YouTube` })), credits()); panel(...out);
  }
  function path(a, b, cut) {
    const way = route(sky, a, b), A = stars[a], B = stars[b]; title(`${A.name} to ${B.name}`, way ? `${way.length} ${way.length === 1 ? 'step' : 'steps'}` : 'No path yet', '');
    if (!way) {
      const both = shared(sky, a, b);
      panel(el('p', { className: 'sign', textContent: `No recorded influence connects ${A.name} and ${B.name} yet.` }), ...(both.length ? [h2('They do share'), genres(both)] : []), h2('Try another pair'), ...between(a, b), credits());
      label([{ star: a, main: true }, { star: b, main: true }]); stage.light([a, b], []); 
    } else {
      const list = el('ol', { className: 'ties', style: 'list-style:none;padding:0' }, row(A), ...way.map(({ link: l, from, to }) => row(stars[to], l, l.from === from ? `Influenced by ${stars[from].name}` : `Influenced ${stars[from].name}`)));
      panel(el('p', { className: 'sign', textContent: way.length === 1 ? 'One step apart.' : `${way.length} steps from ${A.name} to ${B.name}.` }), el('div', { style: 'margin-top:22px' }, list), h2('Try another pair'), ...between(a, b), credits());
      label([{ star: a, main: true }, { star: b, main: true }, ...way.slice(0, -1).map(w => ({ star: w.to }))]);
      // The chain lines up left to right, facing whoever is looking. On a phone it runs from top to bottom, where there is room for the names.
      const right = stage.right(), gap = Math.min(5, 15 / way.length), chain = [a, ...way.map(w => w.to)], heart = ['x', 'y', 'z'].map(k => (A[k] + B[k]) / 2);
      stage.light(chain, way.map((w, step) => ({ from: w.from, to: w.to, step, color: w.link.from === w.from ? DOWN : UP })), new Map(chain.map((s, n) => [s, [0, 1, 2].map(k => small.matches ? heart[k] + right[k] * (n % 2 ? .3 : -.3) * gap + (k === 1 ? (way.length / 2 - n) * gap : 0) : heart[k] + right[k] * (n - way.length / 2) * gap + (k === 1 ? (n % 2 ? .22 : -.22) * gap : 0))])));
    }
    stage.spin(!way);
    const pts = [a, ...(way ?? [{ to: b }]).map(w => w.to)].map(stage.point), mid = [0, 1, 2].map(k => (Math.min(...pts.map(p => p[k])) + Math.max(...pts.map(p => p[k]))) / 2); if (way && small.matches) stage.face(pts, cut); else stage.close([mid, ...pts], 8, cut, way ? .1 : .42);
  }

  let shown = false;
  function show(where) {
    if (current && trip) hush(); endRide(false); orbiting = null; stage.orbit(null); current = where; stage.point_out(null); stage.enter(null); $('out').hidden = history.state?.from === 'Artist galaxy' || !(where.region || where.genre || where.artist || where.path); if (where.artist || where.path || where.genre) clock(false); if (where.artist || where.path || singing()) tune(null); stage.spin(true); const cut = !shown; shown = true; hover = null; stage.setHover(null);
    const star = id => sky.byId.get(id);
    // A genre no artist is listed under stands in for the closest one above it that has some.
    const sought = where.genre; for (let n = graph.bySlug.get(where.genre), tries = 0; where.genre && !sky.bySlug.has(where.genre) && n !== undefined && tries < 12; tries++) { n = graph.nodes[n].parents[0]?.to; where.genre = graph.nodes[n]?.slug; }
    if (where.path && where.path.every(id => star(id) !== undefined) && where.path[0] !== where.path[1]) path(...where.path.map(star), cut);
    else if (where.artist && star(where.artist) !== undefined) artist(star(where.artist), cut, where.shaped);
    else if (where.region && sky.byRegion.has(where.region)) region(sky.byRegion.get(where.region), cut);
    else if (where.genre && sky.bySlug.has(where.genre)) { genre(sky.bySlug.get(where.genre), cut); if (where.genre !== sought) $('desc').textContent = `Nobody here is listed under ${graph.nodes[graph.bySlug.get(sought)].name}, so this is its closest relative. ${$('desc').textContent}`; }
    else overview(cut);
    react();
    if (small.matches && !cut) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }

  const at = e => { const b = canvas.getBoundingClientRect(); return stage.pick(e.clientX - b.x, e.clientY - b.y); };
  let down = null, waiting = false;
  canvas.addEventListener('pointerdown', e => { if (current) down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointermove', e => {
    if (!current || e.buttons || waiting || e.pointerType === 'touch') return;
    // Looking through every star once per frame is plenty.
    waiting = true; requestAnimationFrame(() => { waiting = false; if (!current) return; const b = canvas.getBoundingClientRect(), n = orbiting ? stage.song(e.clientX - b.x, e.clientY - b.y) : null; stage.overSong(n); if (n !== null) { stage.setHover(null); hover = -1 - n; tip.textContent = orbiting.list[n][1]; canvas.classList.add('over'); return; } const i = at(e); if (i === hover) return; hover = i; stage.setHover(i); tip.textContent = i === null ? '' : stars[i].name; canvas.classList.toggle('over', i !== null); });
  });
  canvas.addEventListener('pointerleave', () => { stage.overSong(null); hover = null; stage.setHover(null); });
  canvas.addEventListener('pointerup', e => { if (!current || !down || world.swiped(e) || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const b = canvas.getBoundingClientRect(), n = orbiting ? stage.song(e.clientX - b.x, e.clientY - b.y) : null; if (n !== null) return orbiting.start(orbiting.list[n], n); let i = at(e); const touched = e.pointerType === 'touch';
    if (i === null && touched) { const a = nearName($('tags'), e.clientX, e.clientY); if (a) { ping(e.clientX, e.clientY); return a.click(); } i = stage.pick(e.clientX - b.x, e.clientY - b.y, 32); }
    if (i !== null) { if (touched) ping(e.clientX, e.clientY); go(i); } else dispatchEvent(new Event('openmap'));
  });

  /** The genre to open when leaving for the helix or tree: the one on screen, or the one that says most about who is. */
  function nearest(slug) {
    const last = sky.bySlug.get(slug), one = i => { const own = stars[i].genres.map(g => g[0]); return own.includes(last) ? last : own[0]; };
    let n = null; const w = current ?? {};
    if (w.genre) n = sky.bySlug.get(w.genre); else if (w.artist) { const i = sky.byId.get(w.artist); if (i !== undefined) n = one(i); } else if (w.path) { const i = sky.byId.get(w.path[0]); if (i !== undefined) n = one(i); }
    else if (w.region) { const r = sky.regions[sky.byRegion.get(w.region)]; if (r) n = r.genres.includes(last) ? last : bigGenres.find(g => r.genres.includes(g)); }
    return sky.genres[n]?.slug ?? null;
  }

  return {
    nearest, stage, people: data, show, open: go, find: t => findStars(sky, t, 10), tell: i => [stars[i].name, genreOf(sky.genres[stars[i].genres[0]?.[0]]?.slug)?.name ?? ''],
    leave: () => { if (trip) hush(true); endRide(false); clock(false); current = null; clearTimeout(swap); wanted = null; if (playing) stopBeat(); hover = null; canvas.classList.remove('over'); $('tags').replaceChildren(); heard(); },
    random: () => { const pool = stars.filter(s => s.down.length + s.up.length > 1); go(pool[Math.floor(Math.random() * pool.length)].i); },
  };
}
