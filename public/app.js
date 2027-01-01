import { buildGraph, fold, search, layout, walk } from './graph.js';
import { SOUND, soundFor } from './sound.js';
import { NOW, AS_OF } from './now.js';
import { arrange, shown } from './arrange.js';
import { getPeople } from './atlas.js';
import { readHome } from './dna.js';
import { byVibe } from './vibes.js';
import { CRACK, THUMP, hits, isPitched, lengthOf } from './band.js';
import { playBeat, stopBeat } from './studio.js';
import { grooveFor } from './grooves.js';
import { mutate } from './mutate.js';
import { already, beatFor, born, bridging, genresIn, nearest, plainName, readSplice, tidy, writeSplice } from './splice.js';
import { FACES, HIT, SWAP, TIME, outline, place, pose } from './shuriken.js';
import { VIDEOS } from './videos.js';
import { createWorld, HUES } from './world.js';
import { forge } from './forge.js';
import { placeOf, spaceOf } from './places.js';
import { $, calm, combo, el, hue, ping, small, store, svg, youtube } from './dom.js';
import { nearName } from './touch.js';
import { artistLink, readSky } from './sky.js';
import { follow, grooveOfStar } from './follow.js';
import { hush, playFrom, playing as onAir, singing } from './jukebox.js';

const canvas = $('map');
const autoplay = () => store.get('autoplay') !== 'off';

let graph, view, world, tags = new Map(), hover = null, artists = null, era = 'shaped', picked = false, count = 0, weight = 300;
// made: the splice on screen. twin: a pair that turned out to be a real genre, and which one.
let made = null, twin = null;
// The artist galaxy, once someone has opened it, and whether it is what's on screen.
let galaxy = null, inSky = false;

/* ---------- names in the scene ---------- */
function makeTags() {
  tags = new Map(view.ids.filter(id => id !== view.focus).map(id => {
    const n = graph.nodes[id], a = el('a', { href: '#' + n.slug }, n.name);
    if (n.when) a.append(el('small', { textContent: n.when }));
    a.onpointerenter = () => setHover(id); a.onpointerleave = () => setHover(null);
    a.draggable = false; a.onpointerdown = e => pull(e, id); a.onclick = e => { if (dragged) e.preventDefault(); };
    a.onfocus = () => setHover(id); a.onblur = () => setHover(null);
    return [id, { a, w: 0, show: false, side: 0, alpha: 0 }];
  }));
  // The orb wears its own name; the page title already says it to screen readers.
  here = el('div', { className: 'here' }, el('b', { textContent: graph.nodes[view.focus].name }));
  here.setAttribute('aria-hidden', 'true'); here.size = 0;
  $('tags').replaceChildren(here, ...[...tags.values()].map(t => t.a));
  for (const t of tags.values()) t.w = t.a.offsetWidth;
}
// Labels stay clear of the title and the view switch.
let blocked = [], here = null;
const block = () => { blocked = ['.title h1', '#when', '#desc', '.views', '#worlds'].map(s => { const b = document.querySelector(s).getBoundingClientRect(), text = s === '.views' || s === '#worlds' ? b.width : Math.min(b.width, 420); return { x: b.x, y: b.y + b.height / 2, w: s === '.title h1' ? b.width : text, h: b.height / 2 + 10 }; }); };
function setHover(id) { if (id === hover) return; hover = id; world.setHover(id); canvas.classList.toggle('over', id !== null && id !== view.focus); for (const [k, t] of tags) t.a.classList.toggle('lit', k === id); }

function onFrame(points, { kick, moving, dt }) {
  // The title is set in a variable font, so the kick drum can lean on its weight.
  const w = 300 + Math.round(kick * 260);
  if (w !== weight) { weight = w; $('name').style.setProperty('--beat', w); }
  const W = canvas.clientWidth, H = canvas.clientHeight, edge = W - (small.matches ? 0 : 350);
  const orb = points.find(p => p.focus);
  if (orb && here) {
    const longest = Math.max(...here.textContent.split(/[\s/-]+/).map(s => s.length)), size = Math.round(Math.max(12, Math.min(orb.r * .34, orb.r * 2.5 / Math.max(5, longest), 40)) * 2) / 2;
    if (size !== here.size) { here.size = size; here.style.fontSize = size + 'px'; }
    here.style.width = Math.max(110, orb.r * 1.9).toFixed(0) + 'px';
    here.style.opacity = Math.max(0, orb.life * 1.6 - .6).toFixed(2);
    here.style.transform = `translate(${orb.x.toFixed(1)}px, ${orb.y.toFixed(1)}px) translate(-50%, -50%)`;
  }
  const list = points.filter(p => tags.has(p.id));
  if (count++ % 6 === 0) {
    const middle = points.find(p => p.focus)?.x ?? edge / 2, used = small.matches ? [] : [...blocked];
    if (orb) used.push({ x: orb.x - orb.r, y: orb.y, w: orb.r * 2, h: orb.r * .75 });
    for (const p of list.sort((a, b) => (b.id === hover) - (a.id === hover) || a.depth - b.depth)) {
      const t = tags.get(p.id), gap = p.r * 1.5 + 9;
      const side = Math.abs(p.x - middle) < 24 && t.side ? t.side : p.x > middle ? 1 : -1, order = [side, -side];
      t.show = false;
      for (const s of order) {
        const x = s > 0 ? p.x + gap : p.x - gap - t.w;
        if (x < 6 || x + t.w > edge || p.y < (small.matches ? 78 : 60) || p.y > H - (small.matches ? 96 : 16)) continue;
        if (used.some(u => x < u.x + u.w + 8 && x + t.w + 8 > u.x && Math.abs(p.y - u.y) < (u.h ?? 18))) continue;
        used.push({ x, y: p.y, w: t.w }); t.show = p.seen && p.life > .6; t.side = s; break;
      }
    }
  }
  for (const p of list) {
    const t = tags.get(p.id), gap = p.r * 1.5 + 9, goal = t.show ? (moving ? .8 : 1) * Math.max(.38, Math.min(1, p.near)) : 0;
    t.alpha += (goal - t.alpha) * Math.min(1, dt * 7);
    t.a.style.opacity = t.alpha.toFixed(2); t.a.classList.toggle('off', t.alpha < .2);
    t.a.style.transform = `translate(${(t.side < 0 ? p.x - gap - t.w : p.x + gap).toFixed(1)}px, ${(p.y - 8).toFixed(1)}px)`;
  }
}

/* ---------- liner notes ---------- */
function song(play) {
  const n = graph.nodes[view.focus], video = VIDEOS[n.slug], box = el('div');
  if (!video) return box.append(el('p', { className: 'haze' }, 'No song picked for this one yet. ', el('a', { href: youtube(n.name + ' music'), target: '_blank', rel: 'noopener', textContent: 'Search YouTube' }))), box;
  const [id, artist, title] = video, holder = el('div');
  const start = () => {
    stopBeat(); hush(true);
    const player = el('iframe', { title: `${title} by ${artist}`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin'});
    player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
    holder.replaceChildren(el('div', { className: 'video' }, player), el('p', {}, el('b', { textContent: title }), ' by ' + artist));
  };
  const reset = () => {
    const icon = svg('svg', { viewBox: '0 0 46 46', 'aria-hidden': 'true' }, svg('circle', { cx: 23, cy: 23, r: 22 }), svg('path', { d: 'M18.5 15.5v15l12-7.5z' }));
    const b = el('button', { type: 'button', className: 'play' }, icon, el('span', {}, el('b', { textContent: 'Play ' + title }), el('span', { textContent: artist })));
    b.onclick = start; holder.replaceChildren(b);
  };
  reset(); box.stop = reset; addEventListener('song', function off(e) { if (!box.isConnected) removeEventListener('song', off); else if (e.detail) reset(); });
  const check = el('input', { type: 'checkbox', checked: autoplay() });
  check.onchange = () => store.set('autoplay', check.checked ? 'on' : 'off');
  box.append(holder, el('label', { className: 'auto' }, check, 'Play when I pick a genre'));
  if (play && autoplay() && !small.matches && !singing()) start(); // a song that came along with you goes on
  return box;
}

// How hard each instrument moves the scene: low drums hit it, sharp ones flash it, tunes nudge it.
const LOW = /^(808|dirt808|sub|bass|ebass|upright|slap|tuba|log|acid|wobble|timpani|drone)$/, HIGH = /^(hat|tick|ride|shaker|brush|jingle|scrape|triangle)$/;
function drum({ groove, own }, stopSong, first = groove, kept = null) {
  const { parts, bpm, per } = groove, total = lengthOf(groove), low = parts.some(p => THUMP.test(p.voice)), gap = parts.length > 1 ? 60 / (parts.length - 1) : 0;
  const at = (i, r) => { const a = i / total * Math.PI * 2 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; };
  const art = svg('svg', { viewBox: '-125 -125 250 250', role: 'img', 'aria-label': `${groove.name} pattern in ${total} steps, played by ${parts.map(p => p.label.toLowerCase()).join(', ')}.` });
  const folds = [], star = svg('g', { class: 'star' }, ...FACES.map(([points, face]) => svg('polygon', { points, class: face })));
  const hand = svg('line', { class: 'hand', x1: 0, y1: -46, x2: 0, y2: -119 }), rings = [], buttons = new Map(), size = Math.min(5.5, gap ? gap * .36 : 5.5, 200 / total);
  // The parts picked to play on their own; none picked means the full beat.
  const chosen = new Set(kept); let playing = false, lastNote = .5;
  const plays = i => !chosen.size || chosen.has(i);
  // How high each note sits in its own part, so every tune uses the whole sky.
  const range = parts.map(p => { const v = isPitched(p.voice) ? [...p.steps].filter(c => /[0-9a-z]/.test(c)).map(c => parseInt(c, 36)) : []; return v.length ? [Math.min(...v), Math.max(...v)] : null; });
  parts.forEach((p, n) => {
    const r = 54 + n * gap, ring = svg('g', { class: 'ring' }, svg('circle', { class: 'orbit', r }), svg('circle', { class: 'grab', r, 'stroke-width': Math.max(11, gap) })), dots = [], all = [];
    for (let i = 0; i < total; i++) {
      const c = hits(p, i), [cx, cy] = at(i, r);
      // Held notes are drawn as arcs, so a long string line looks long.
      let held = 1; while (held < total && p.steps[(i + held) % p.steps.length] === '_') held++;
      if (c && held > 1) { const [x, y] = at(i + held - .55, r); ring.append(hue(svg('path', { class: 'hold', d: `M${cx} ${cy}A${r} ${r} 0 ${held - .55 > total / 2 ? 1 : 0} 1 ${x} ${y}` }), p.color)); }
      const dot = hue(svg('circle', { class: 'step' + (c ? ' on' : ''), cx, cy, r: c ? (c === '-' ? size * .55 : size) : 1.1 }), p.color);
      if (c) dots[i] = dot; all.push([dot, i / total * Math.PI * 2 - Math.PI / 2]); ring.append(dot);
    }
    ring.onclick = () => choose(n);
    const line = svg('path', { class: 'fold' }); ring.append(line); folds.push({ r, line, all });
    rings.push({ ring, dots }); art.append(ring);
  });
  art.prepend(star); art.append(hand);
  const button = el('button', { type: 'button' }), box = el('div', { className: 'drum' }, art, button);
  const light = (step, sounding = plays) => {
    rings.forEach(({ dots }, n) => dots.forEach((d, i) => d.classList.toggle('now', i === step && sounding(n))));
    if (step < 0) return world.hear(null);
    hand.setAttribute('transform', `rotate(${step / total * 360})`);
    let kick = 0, snap = 0; const heard = { bass: 0, tone: 0, at: 0, hat: 0, snare: 0 }; let notes = 0;
    parts.forEach((p, n) => {
      if (!sounding(n)) return;
      const raw = p.steps[step % p.steps.length], c = hits(p, step);
      if (LOW.test(p.voice) && raw !== '.') heard.bass = Math.max(heard.bass, raw === '_' ? .7 : 1);
      else if (range[n] && raw !== '.') { heard.tone = Math.max(heard.tone, raw === '_' ? .55 : 1); if (c) { const [lo, hi] = range[n]; heard.at += hi > lo ? (parseInt(c, 36) - lo) / (hi - lo) : .5; notes++; } }
      if (!c) return;
      if (HIGH.test(p.voice)) heard.hat = Math.max(heard.hat, c === '-' ? .3 : .8);
      const soft = c === '-' ? .35 : 1;
      if (THUMP.test(p.voice)) kick = Math.max(kick, soft); else if (CRACK.test(p.voice)) snap = Math.max(snap, .8 * soft);
      else if ((!low || chosen.size) && step % per === 0) kick = Math.max(kick, .5);
    });
    heard.snare = snap; if (notes) heard.at = lastNote = heard.at / notes; else heard.at = lastNote;
    world.hear(heard);
    if (kick) world.pulse('kick', kick); if (snap) world.pulse('snare', snap);
  };
  const draw = () => {
    button.textContent = playing ? 'Stop beat' : 'Play beat'; box.classList.toggle('live', playing);
    rings.forEach(({ ring }, n) => ring.classList.toggle('mute', !plays(n)));
    for (const [n, b] of buttons) b.setAttribute('aria-pressed', playing && (n === null ? !chosen.size : chosen.has(n)));
  };
  const start = () => { stopSong(); hush(true); playing = playBeat(arrange(groove), { length: total, onStep: light, onStop: () => { playing = false; chosen.clear(); light(-1); draw(); }, plays }); };
  // Each click adds or drops a part. Dropping the last one, or having them all, is the full beat again, so it never goes silent.
  const choose = n => {
    if (n === null) chosen.clear(); else if (!chosen.delete(n)) chosen.add(n);
    if (chosen.size === parts.length) chosen.clear();
    if (!playing) start(); draw(); if (!playing) button.textContent = 'No sound here';
  };
  button.onclick = () => playing ? stopBeat() : choose(null);
  const pick = (n, label, c) => { const b = el('button', { type: 'button' }); if (c) b.append(hue(el('i'), c)); b.append(label); b.onclick = () => choose(n); buttons.set(n, b); return b; };
  const keys = el('div', { className: 'key' }, pick(null, 'Full beat'), ...parts.map((p, n) => pick(n, p.label, p.color)));
  keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', 'Choose which instruments play');
  // Swaps this whole block for the same instruments playing another beat, keeping the parts that were picked.
  const become = (next, seed = 0, base = first) => {
    if (made) { made.beat = seed; keep(); }
    const fresh = drum({ groove: next, own }, stopSong, base, base === first && next.parts.length === parts.length ? [...chosen] : []);
    const swap = () => { out.slice(1).forEach(n => n.remove()); out[0].replaceWith(...fresh); }, land = () => { fresh.begin(); fresh[2].querySelector('.mutate').focus({ preventScroll: true }); };
    stopBeat();
    if (calm) { swap(); return land(); }
    // The old rings fold up, the new ones unfold, and the beat lands as the star springs open.
    let now = out, began = 0, landed = false; for (const n of [...out, ...fresh]) n.inert = true;
    const frame = ms => {
      began ||= ms; const t = Math.min(1, (ms - began) / TIME);
      if (!now[0].isConnected) return;
      if (t >= SWAP && now === out) { swap(); now = fresh; }
      if (t >= HIT && !landed) { landed = true; for (const n of fresh) n.inert = false; land(); }
      now.fold(t < 1 ? pose(t) : null); if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  const change = el('button', { type: 'button', className: 'mutate', textContent: 'Mutate', title: 'Turn this into a new beat in the same style' });
  change.onclick = () => { const seed = 1 + Math.floor(Math.random() * (2 ** 32 - 2)); become(mutate(first.source ?? first, seed), seed); };
  const strain = el('div', { className: 'strain' }, change);
  const build = el('button', { type: 'button', textContent: 'Build on this beat' }); build.onclick = () => openMaker(groove); strain.append(build);
  if (groove !== first) { const back = el('button', { type: 'button', textContent: 'Back to the original' }); back.onclick = () => become(first); strain.append(back); }
  if (made && groove.canSwap) { const turn = el('button', { type: 'button', textContent: 'Swap drums and melody' }); turn.onclick = () => { made.swap = !made.swap; const next = beatFor(graph, made).groove; become(next, 0, next); }; strain.append(turn); }
  const out = [box, keys, strain, el('p', { className: 'bpm', textContent: `${bpm} BPM` + (groove.credit ? `. ${groove.credit}.` : '') + (own || groove.solo ? '' : `, borrowed from its closest style: ${groove.name}`) })];
  out.begin = () => { start(); draw(); };
  out.fold = p => {
    box.classList.toggle('folding', !!p); const { k, turn, scale } = p ?? { k: 0, turn: 0, scale: 1 };
    box.style.setProperty('--fold', Math.max(0, k).toFixed(3));
    star.setAttribute('transform', `rotate(${(turn * 180 / Math.PI).toFixed(1)}) scale(${scale.toFixed(3)})`);
    for (const { r, line, all } of folds) {
      if (p) line.setAttribute('d', outline(r, k, turn, scale));
      for (const [dot, a] of all) { const [x, y] = place(a, r, k, turn, scale); dot.setAttribute('cx', x); dot.setAttribute('cy', y); }
    }
  };
  draw();
  return out;
}

function kin(key) {
  const n = graph.nodes[view.focus], box = el('div', { className: 'kin' }), FIRST = 14;
  if (!n[key].length) return el('p', { className: 'haze', textContent: 'Nothing recorded yet.' });
  const link = ({ to }) => hue(el('a', { href: '#' + graph.nodes[to].slug, textContent: graph.nodes[to].name }), HUES[key === 'kids' ? 'p' : graph.nodes[to].family] ?? HUES.p);
  box.append(...n[key].slice(0, FIRST).map(link));
  if (n[key].length > FIRST) { const more = el('button', { type: 'button', textContent: `Show ${n[key].length - FIRST} more` }); more.onclick = () => more.replaceWith(...n[key].slice(FIRST).map(link)); box.append(more); }
  return box;
}

/** The researched artists of a genre, fetched when it is first opened. Until they arrive, or without them, the page shows what it has. */
const stories = new Map();
function story(n) {
  if (!n.story || stories.has(n.slug)) return stories.get(n.slug);
  stories.set(n.slug, null);
  fetch(`data/stories/${n.slug}.json${new URL(import.meta.url).search}`).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }).then(s => {
    stories.set(n.slug, s); if (view && graph.nodes[view.focus] === n && !inSky) $('when').textContent = dated(n); const old = document.querySelector('#notes .people'); if (view && graph.nodes[view.focus] === n && old) old.replaceWith(people(n));
  }).catch(() => stories.delete(n.slug));
  return null;
}
const site = link => new URL(link).hostname.replace(/^www\./, '');
/** The people in a genre: who shaped it, then who runs it now or, failing that, who Wikidata lists in it. */
function people(n) {
  const profiles = (list, role) => el('ul', { className: 'who' }, ...list.map(([name, profile, track, link, id], i) => {
    const star = id === undefined ? artists?.artists[artists.genres[n.slug]?.[role]?.[i]] : id && [id];
    const li = el('li', {}, el('strong', {}, star ? el('a', { href: artistLink(star[0]), textContent: name }) : name), el('p', { textContent: profile }));
    if (track) li.append(el('a', { href: youtube(`${name} ${track}`), target: '_blank', rel: 'noopener', textContent: `Find “${track}” on YouTube` }));
    if (link) li.append(el('a', { href: link, target: '_blank', rel: 'noopener', textContent: `Read it on ${site(link)}` }));
    return li;
  }));
  const names = list => {
    const link = i => hue(el('a', { href: artistLink(artists.artists[i][0]), textContent: artists.artists[i][1] }), HUES[n.family] ?? HUES.p), box = el('div', { className: 'kin' }, ...list.slice(0, 8).map(link));
    if (list.length > 8) { const more = el('button', { type: 'button', textContent: `Show ${list.length - 8} more` }); more.onclick = () => more.replaceWith(...list.slice(8).map(link)); box.append(more); }
    return [box];
  };
  const box = el('section', { className: 'people' }), hear = artists?.genres[n.slug]?.hear, tabs = [];
  const told = story(n), songs = new Map((SOUND[n.slug]?.who ?? []).map(w => [w[0], w[2]]));
  if (told?.shaped.length) tabs.push(['shaped', 'Who shaped it', () => [profiles(told.shaped.map(([name, what, id]) => [name, what, songs.get(name), null, id]), 'shaped')]]);
  else if (SOUND[n.slug]) tabs.push(['shaped', 'Who shaped it', () => [profiles(SOUND[n.slug].who, 'shaped')]]);
  if (told?.now.length) tabs.push(['now', 'Who runs it now', () => [profiles(told.now.map(([name, what, link, id]) => [name, what, null, link, id]), 'now'), el('p', { className: 'haze asof', textContent: `As of ${told.asof}.` })]]);
  else if (NOW[n.slug]) tabs.push(['now', 'Who runs it now', () => [profiles(NOW[n.slug], 'now'), el('p', { className: 'haze asof', textContent: `As of ${AS_OF}.` })]]);
  else if (hear) tabs.push(['now', 'Artists to hear', () => names(hear)]);
  if (tabs.length < 2) { if (tabs.length) box.append(el('h2', { textContent: tabs[0][1] }), ...tabs[0][2]()); return box; }
  const bar = el('div', { className: 'tabs' }), panel = el('div', { id: 'who', tabIndex: 0 }), buttons = tabs.map(([key, label]) => el('button', { type: 'button', id: 'tab-' + key, textContent: label }));
  bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Artists'); panel.setAttribute('role', 'tabpanel');
  // The choice carries over to the next genre, so you can walk the tree looking at one side.
  const pick = (i, focus) => {
    era = tabs[i][0]; panel.replaceChildren(...tabs[i][2]()); panel.setAttribute('aria-labelledby', buttons[i].id);
    buttons.forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; });
    if (focus) buttons[i].focus();
  };
  buttons.forEach((b, i) => {
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'who'); b.onclick = () => pick(i);
    b.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); pick(1 - i, true); } };
  });
  bar.append(...buttons); box.append(bar, panel); pick(era === 'now' ? 1 : 0);
  return box;
}

/* ---------- Genome Builder ---------- */
const saved = () => { try { const list = JSON.parse(store.get('splices') ?? '[]'); return Array.isArray(list) ? list.filter(s => typeof s === 'string' && readSplice(graph, s)) : []; } catch { return []; } };
const code = s => writeSplice(graph, { ...s, name: '' });
const isSaved = s => saved().some(l => code(readSplice(graph, l)) === code(s));
const setSaved = (s, on) => store.set('splices', JSON.stringify([...(on ? [writeSplice(graph, s)] : []), ...saved().filter(l => code(readSplice(graph, l)) !== code(s))].slice(0, 200)));
/** Keeps the address and the Save button in step with what is on screen, so a copied link is always the beat being heard. */
function keep() {
  history.replaceState(history.state, '', '#' + writeSplice(graph, made));
  const b = $('save'); if (b) { const on = isSaved(made); b.textContent = on ? 'Saved' : 'Save'; b.setAttribute('aria-pressed', on); }
}

function spliceNotes() {
  stopBeat();
  const { a, b } = made, all = genresIn(made), n = graph.nodes[view.focus], name = i => graph.nodes[i].name, link = i => el('a', { href: '#' + graph.nodes[i].slug, textContent: name(i) });
  const list = ids => el('div', { className: 'kin' }, ...ids.map(i => hue(link(i), HUES[graph.nodes[i].family] ?? HUES.p)));
  const field = el('input', { id: 'title', type: 'text', value: made.name, placeholder: 'Name it', maxLength: 40, autocomplete: 'off', spellcheck: false });
  const call = () => { const was = isSaved(made); made.name = tidy(field.value); if (was) setSaved(made, true); born(graph, made); nameplate(n); here.firstChild.textContent = n.name; here.size = 0; keep(); };
  field.oninput = call; field.onkeydown = e => { if (e.key === 'Enter') field.blur(); };
  const save = el('button', { type: 'button', id: 'save', className: 'mutate' }), copy = el('button', { type: 'button', textContent: 'Copy link' }), again = el('button', { type: 'button', textContent: 'New splice' });
  save.onclick = () => { setSaved(made, !isSaved(made)); keep(); };
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy it from the address bar'; }
    setTimeout(() => { copy.textContent = 'Copy link'; }, 2200);
  };
  again.onclick = () => builder(null);
  const beatNow = () => { const { groove } = beatFor(graph, made); return drum({ groove: made.beat ? mutate(groove, made.beat) : groove, own: true }, () => {}, groove); }, beat = el('div', {}, ...beatNow());
  // How much of each genre goes in. The beat is rebuilt when a slider is let go, and carries on if it was playing.
  const mixer = el('div', { className: 'mixer' }, ...all.map((i, k) => { const s = el('input', { type: 'range', min: 0, max: 100, step: 5, value: made.mix?.[k] ?? 50 }); s.setAttribute('aria-label', `How much ${name(i)}`); const tone = HUES[graph.nodes[i].family] ?? HUES.p, show = () => s.style.setProperty('--at', s.value + '%'); show(); s.oninput = show;
    s.onchange = () => { const mix = [...mixer.querySelectorAll('input')].map(x => +x.value); if (!mix.some(v => v)) { s.value = 5; mix[k] = 5; show(); } made.mix = mix; made.beat = 0; made.swap = false; const going = !!beat.querySelector('.live'); stopBeat(); const next = beatNow(); beat.replaceChildren(...next); if (going) next.begin(); keep(); }; return hue(el('label', {}, el('span', { textContent: name(i) }), s), tone); }));
  const extra = all.length < 4 ? el('button', { type: 'button', textContent: 'Add another genre' }) : null; if (extra) extra.onclick = () => builder(all);
  const out = [el('p', { className: 'sign' }, 'This genre doesn’t exist yet. It’s ', link(a), ' spliced with ', ...all.slice(1).flatMap((i, k) => [k ? k === all.length - 2 ? ' and ' : ', ' : '', link(i)]), '.'),
    el('label', { className: 'hide', htmlFor: 'title', textContent: 'Name this genre' }), field, el('div', { className: 'strain left' }, save, copy, again),
    el('h2', { textContent: 'How much of each' }), mixer, el('div', { className: 'strain left' }, ...(extra ? [extra] : [])), el('h2', { textContent: 'How it might sound' }), beat, el('h2', { textContent: 'Closest real genres' }), list(nearest(graph, all))];
  const who = artists ? bridging(graph, artists, a, b) : [];
  if (who.length) out.push(el('h2', { textContent: 'Artists in both worlds' }), el('div', { className: 'kin' }, ...who.map(i => hue(el('a', { href: artistLink(artists.artists[i][0]), textContent: artists.artists[i][1] }), HUES[n.family] ?? HUES.p))));
  $('notes').replaceChildren(...out); $('notes').scrollTop = 0; keep();
}

/** Joins two genres. If the world already has that mix, it goes there instead and says so. */
function splice(a, b, { rest = [], x = canvas.clientWidth ? canvas.clientWidth / 2 - (small.matches ? 0 : 170) : innerWidth / 2, y = (canvas.clientHeight || innerHeight) / 2, anyway = false } = {}) {
  const real = anyway || rest.length ? null : already(graph, a, b);
  twin = real === null ? null : { a, b, id: real };
  shuriken(x, y, [a, b, ...rest].map(i => HUES[graph.nodes[i].family] ?? HUES.p), () => {
    if (view && !atHome && !atMaker && !inSky && real === view.focus) notes(false); else location.hash = real === null ? writeSplice(graph, { a, b, rest }) : graph.nodes[real].slug;
    world.pulse('kick', 1);
  });
}

/** The throwing star, over the map: two rings fold together, spin, and open on whatever comes next. */
function shuriken(x, y, colors, swap) {
  if (calm) return swap();
  const star = svg('g', { class: 'star' }, ...FACES.map(([points, face]) => svg('polygon', { points, class: face }))), lines = [119, 96, 73, 50].map((r, i) => [r, svg('path', { class: 'fold', style: `stroke:${colors[i % colors.length]}` })]);
  const art = svg('svg', { class: 'shuriken folding', viewBox: '-125 -125 250 250', 'aria-hidden': 'true' }, star, ...lines.map(l => l[1]));
  art.style.left = x + 'px'; art.style.top = y + 'px'; document.body.append(art);
  let began = 0, done = false;
  const frame = ms => {
    began ||= ms; const t = Math.min(1, (ms - began) / TIME), { k, turn, scale } = pose(t);
    if (t >= SWAP && !done) { done = true; swap(); }
    // It opens wider than it began and fades as it goes, like a shock wave.
    const wide = scale * (t > HIT ? 1 + (t - HIT) * 4 : 1);
    art.style.setProperty('--fold', Math.max(0, k).toFixed(3)); art.style.opacity = t < .12 ? t / .12 : t > HIT ? 1 - (t - HIT) / (1 - HIT) : 1;
    star.setAttribute('transform', `rotate(${(turn * 180 / Math.PI).toFixed(1)}) scale(${wide.toFixed(3)})`);
    for (const [r, line] of lines) line.setAttribute('d', outline(r, k, turn, wide));
    if (t < 1) requestAnimationFrame(frame); else art.remove();
  };
  requestAnimationFrame(frame);
}

/* Dragging one genre onto another, by its shape or its name. */
let dragged = false;
function drag(e, id, now = false) {
  if (e.button || id === view.focus || !graph) return;
  const from = [e.clientX, e.clientY], box = canvas.getBoundingClientRect(), chip = $('chip'); let over = null, on = false; dragged = false;
  const target = (x, y) => { const name = document.elementsFromPoint(x, y).map(t => t.closest?.('#tags a')).find(t => t && tags.get(id)?.a !== t); const hit = name ? [...tags].find(([, t]) => t.a === name)[0] : world.under(x - box.x, y - box.y, id); return hit === null || graph.nodes[hit].made ? null : hit; };
  const move = m => {
    if (m.pointerId !== e.pointerId) return;
    if (!on && Math.hypot(m.clientX - from[0], m.clientY - from[1]) < 7) return;
    if (!on) { on = dragged = true; document.body.classList.add('dragging'); }
    world.hold(id, m.clientX - box.x, m.clientY - box.y);
    const was = over; over = target(m.clientX, m.clientY); if (over !== null && over !== was && m.pointerType === 'touch') navigator.vibrate?.(8); setHover(over ?? id);
    chip.textContent = over === null ? 'Drop it on another genre' : plainName(graph, id, over); chip.classList.toggle('hit', over !== null);
    chip.style.transform = `translate(${Math.max(8, Math.min(innerWidth - chip.offsetWidth - 8, m.clientX - chip.offsetWidth / 2))}px, ${Math.max(8, m.clientY - 58)}px)`;
  };
  if (now) queueMicrotask(() => { on = dragged = true; document.body.classList.add('dragging'); move(e); });
  const end = u => {
    if (u.pointerId !== e.pointerId) return;
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    world.hold(null); document.body.classList.remove('dragging'); setHover(null);
    if (on && over !== null && u.type === 'pointerup') { if (u.pointerType === 'touch') navigator.vibrate?.([18, 40, 30]); splice(id, over, { x: u.clientX, y: u.clientY }); }
    // The click that follows a drag must not open the genre.
    setTimeout(() => { dragged = false; }, 0);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
const HOLD = 560;
/** With a finger, a genre has to be held for a moment before it comes loose; anything quicker is a tap, a swipe or a pinch. */
function pull(e, id, loose) {
  if (e.pointerType !== 'touch') { loose?.(); return drag(e, id); }
  if (!e.isPrimary || id === view.focus) return;
  const stop = m => { if (m.type === 'pointermove' && (m.pointerId === e.pointerId && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 9)) return; clearTimeout(wait); clearTimeout(show); off(); for (const k of ends) removeEventListener(k, stop); };
  const ends = ['pointermove', 'pointerup', 'pointercancel', 'pointerdown'];
  let off = () => {}; const show = setTimeout(() => { off = ping(e.clientX, e.clientY, HOLD - 180); setHover(id); }, 180); // the ring closing says what is about to happen, in time to let go
  const wait = setTimeout(() => { off(); for (const k of ends) removeEventListener(k, stop); navigator.vibrate?.(12); drag(e, id, true); }, HOLD);
  setTimeout(() => { for (const k of ends) addEventListener(k, stop); }); // after the press that started this has passed
}

/** The panel for picking two genres by name, with everything saved underneath. */
const slots = [null, null, null, null], BOXES = ['one', 'two', 'three', 'four']; let combos = [], wideness = 2;
const widen = n => { wideness = n; BOXES.forEach((id, i) => { $(id).closest('.find').hidden = i >= n; if (i >= n) combos[i].set(null); }); $('wider').hidden = n === 4; $('wider').textContent = n === 2 ? 'Add a third genre' : 'Add a fourth genre'; };
function builder(id) {
  const ids = Array.isArray(id) ? id : id === null ? [] : [id]; widen(Math.max(2, Math.min(4, Array.isArray(id) ? ids.length + 1 : 2))); combos.forEach((c, i) => c.set(ids[i] ?? null)); ready(); listSaved();
  $('builder').showModal(); $(BOXES[Math.min(ids.length, 3)]).focus();
}
const ready = () => { const all = slots.filter(s => s !== null), twice = new Set(all).size < all.length; $('go').disabled = slots[0] === null || slots[1] === null || twice; $('same').hidden = !twice; };
function listSaved() {
  const list = saved(); $('kept').hidden = !list.length;
  $('keptlist').replaceChildren(...list.map(l => {
    const s = readSplice(graph, l), plain = plainName(graph, ...genresIn(s)), go = el('a', { href: '#' + l }, el('b', { textContent: s.name || plain }), ...(s.name ? [el('span', { textContent: plain })] : [])), drop = el('button', { type: 'button', textContent: 'Remove' });
    go.onclick = () => $('builder').close(); drop.setAttribute('aria-label', `Remove ${s.name || plain}`); drop.onclick = () => { setSaved(s, false); listSaved(); if (made) keep(); $('one').focus(); };
    return el('li', {}, go, drop);
  }));
}

function notes(play) {
  if (made) return spliceNotes();
  stopBeat();
  const player = song(play), out = [player], hit = soundFor(graph, view.focus, walk), own = grooveFor(graph, view.focus), beat = drum({ ...own, groove: shown(own.groove) }, () => player.stop?.());
  if (hit?.from !== view.focus) out.push(el('h2', { textContent: 'How it sounds' }), ...beat);
  if (hit) {
    const { sound, from } = hit, near = graph.nodes[from];
    if (from === view.focus) out.push(el('h2', { textContent: 'How it sounds' }));
    if (from !== view.focus) out.push(el('p', { className: 'haze near' }, 'No written breakdown yet. The closest genre with one is ', el('a', { href: '#' + near.slug, textContent: near.name }), '.'));
    else {
      const parts = el('dl', { className: 'parts' });
      for (const [k, v] of [['Tempo', sound.tempo], ...Object.entries(sound.parts)]) parts.append(el('dt', { textContent: k }), el('dd', { textContent: v }));
      out.push(el('p', { className: 'sign', textContent: sound.sign }), parts);
      out.push(...beat);
    }
  }
  out.push(people(graph.nodes[view.focus]), el('h2', { textContent: 'Came from' }), kin('parents'), el('h2', { textContent: 'Led to' }), kin('kids'));
  const link = (href, text) => el('a', { href, textContent: text });
  out.push(el('p', { className: 'haze credits' }, 'Genres, links and “Artists to hear” come from ', link('https://www.wikidata.org', 'Wikidata'), ' and ', link('https://musicbrainz.org', 'MusicBrainz'), '. Beats, breakdowns and the other artists are written by hand. ', link('classic/' + (location.hash || ''), 'Simple version')));
  if (twin?.id === view.focus) {
    const { a, b } = twin, anyway = el('button', { type: 'button', textContent: 'Splice them anyway' }); anyway.onclick = () => splice(a, b, { anyway: true });
    out.unshift(el('div', { className: 'twin' }, el('p', { className: 'sign', textContent: `${plainName(graph, a, b)} already exists. It’s called ${graph.nodes[view.focus].name}.` }), anyway));
  } else twin = null;
  $('notes').replaceChildren(...out); $('notes').scrollTop = 0;
}

/** When and where it began, in full once its story is here. */
const dated = n => { const when = stories.get(n.slug)?.when || n.when || 'Date unknown'; return [when[0].toUpperCase() + when.slice(1), n.place].filter(Boolean).join(', '); };
function nameplate(n) {
  document.title = `${n.name} · Serenade`;
  $('name').textContent = n.name; $('name').classList.toggle('long', n.name.length > (n.made ? 11 : 16));
  $('when').textContent = n.made ? 'Made in the Genome Builder' : dated(n);
  $('desc').textContent = n.desc ? n.desc[0].toUpperCase() + n.desc.slice(1) : '';
}
function show(id) {
  const before = view, n = graph.nodes[id];
  view = layout(graph, id, 1); hover = null; canvas.classList.remove('over');
  nameplate(n); $('mix').hidden = !!n.made;
  accent(n);
  // A new splice grows out of the genre it was dropped on.
  world.show(graph, view, before ? made?.b ?? id : null);
  makeTags(); block(); notes(picked); picked = true; sway();
  if (small.matches && before) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
const open = id => { location.hash = graph.nodes[id].slug; };
function leaveSky() { $('out').hidden = true; if (!inSky) return; inSky = false; galaxy?.leave(); world.setStage(null); document.body.classList.remove('sky'); pressed(); }
/** The galaxy's code and data are only fetched the first time it is opened, then kept. */
async function enterSky(where) {
  if (!inSky) stopBeat(); made = twin = null; inSky = true; document.body.classList.add('sky'); pressed(); setHover(null);
  if (!galaxy) {
    $('tags').replaceChildren(); $('name').textContent = 'Artist galaxy'; $('name').classList.remove('long'); $('when').textContent = 'Lighting the stars'; $('desc').textContent = ''; $('notes').replaceChildren();
    try { galaxy = await (opened ??= import('./starmap.js').then(m => m.createStarmap({ canvas, world, graph }))); }
    catch (err) { console.error(err); opened = null; if (inSky) { $('when').textContent = 'The galaxy didn’t load. Check your connection, then try again.'; } return; }
    artists ??= galaxy.people;
  }
  // They may have gone back to the genres while it loaded.
  const now = readSky(location.hash.slice(1)); if (!inSky || !now) return;
  world.setStage(galaxy.stage); galaxy.show(now);
}
let opened = null;
const trail = () => { const from = history.state?.from; $('back').hidden = !from; $('back').textContent = from ? `Back to ${from}` : ''; };
/* On a phone the page itself scrolls. A new page opens at its top; going back returns to where you had scrolled to. */
const spots = new Map(); let page_ = location.hash, landing = 0;
if (small.matches) history.scrollRestoration = 'manual';
// How much of the page the keyboard leaves in view, so search results end above it.
if (window.visualViewport) { const seen = () => document.documentElement.style.setProperty('--seen', visualViewport.height + 'px'); visualViewport.addEventListener('resize', seen); seen(); }
addEventListener('scroll', () => {
  document.body.classList.toggle('down', small.matches && scrollY > innerHeight * .4);
  if (location.hash === page_ && !landing) spots.set(page_, scrollY);
}, { passive: true });
for (const kind of ['pointerdown', 'touchstart', 'wheel']) addEventListener(kind, () => { landing = 0; }, { passive: true });
function land(fresh) {
  page_ = location.hash; const y = fresh ? 0 : spots.get(page_) ?? 0, mine = landing = performance.now();
  // The page is still filling in, so it is asked again until it is tall enough, or a finger says otherwise.
  const go = () => { if (landing !== mine) return; scrollTo(0, y); if (performance.now() - mine < (y ? 1600 : 400)) requestAnimationFrame(go); else landing = 0; }; go();
}
/* On a phone, tapping the map opens it over the whole screen, where fingers move it freely. Closing it goes back to the page. */
let left = null; // how the map was left when it was last closed, kept until something else is on it
let repad = () => {}, fingersOn = 0, waits = false; const isFull = () => document.documentElement.classList.contains('full');
for (const kind of ['touchstart', 'touchend', 'touchcancel']) addEventListener(kind, e => { fingersOn = e.touches.length; if (!fingersOn && waits) { waits = false; setFull(true); } }, { passive: true });
function setFull(on) {
  if (on && (!small.matches || atHome || atMaker)) return; if (on && fingersOn) { waits = true; return; } waits = false; if (on === isFull()) return;
  if (on) scrollTo(0, 0); else { const p = world.pose(); left = p && { p, at: whereAt() }; } document.documentElement.classList.toggle('full', on); const b = $('full'); b.setAttribute('aria-label', on ? 'Close full screen' : 'Open the map full screen'); b.setAttribute('aria-expanded', on);
  repad(); if (!on) world.rested(); else if (left && left.at === whereAt() && $('whole').hidden) world.back(left.p);
  $('hint')?.leave?.(); if (on) setTimeout(() => { if (isFull()) hint('toldfull', inSky ? 'Drag to turn. Pinch to zoom. Tap a star to go to it.' : 'Drag to turn. Pinch to zoom. Hold a genre to splice it.'); }, 500);
}
/** A line over the map the first time it can be touched, and the first time it is opened. Each is only ever shown once. */
function hint(key, text, time = 7000) {
  if (!small.matches || store.get(key)) return; store.set(key, 'yes'); document.querySelector('#hint')?.remove();
  const p = el('p', { id: 'hint', textContent: text }); p.setAttribute('role', 'status'); document.body.append(p);
  const bye = () => { clearTimeout(timer); removeEventListener('touchend', after); p.classList.add('bye'); setTimeout(() => p.remove(), 400); }, after = () => { if (world.swiped({ pointerType: 'touch' })) setTimeout(bye, 900); }, timer = setTimeout(bye, time);
  if (isFull()) addEventListener('touchend', after); p.leave = bye;
}
const whereAt = () => location.hash + store.get('view') + inSky;
addEventListener('keydown', e => { if (e.key === 'Escape' && isFull()) setFull(false); }); small.addEventListener('change', () => { if (!small.matches) setFull(false); });
/** The home page: your DNA, playlists as strands, and every genre below. It covers the map, which rests meanwhile. */
let home = null, opening_ = null, atHome = false;
async function enterHome() {
  if (!atHome) { stopBeat(); leaveSky(); atHome = true; made = twin = null; setHover(null); world.rest(true); document.body.classList.add('home'); document.title = 'Serenade'; scrollTo(0, 0); }
  try { home = await (opening_ ??= import('./home.js').then(m => m.createHome({ graph, builder: () => builder(null), saved: () => saved().map(l => { const s = readSplice(graph, l); return { link: l, name: s.name || plainName(graph, ...genresIn(s)), colors: genresIn(s).map(i => HUES[graph.nodes[i].family] ?? HUES.p) }; }) }))); }
  catch (err) { console.error(err); opening_ = null; if (atHome) location.hash = 'cloud-rap'; return; }
  const now = readHome(location.hash.slice(1)); if (atHome && now) home.show(now);
}
/** "Make one like this", over whatever page is showing. */
let likes = null; addEventListener('alike', async e => { try { (await (likes ??= import('./alike.js').then(m => m.createAlike({ graph, go: link => { location.hash = link; } })))).open(...e.detail); } catch (err) { console.error(err); likes = null; } });
/** The beat maker, on a page of its own. */
let maker = null, atMaker = false;
async function openMaker(groove) { const { copyOf, writeBeat } = await import('./beatbook.js'); location.hash = writeBeat(copyOf(groove)); }
async function enterMaker() {
  if (!atMaker) { stopBeat(); leaveSky(); atMaker = true; made = twin = null; setHover(null); world.rest(true); document.body.classList.add('making'); document.title = 'Beat maker · Serenade'; scrollTo(0, 0); }
  const [{ createMaker }, { readBeat }] = await Promise.all([import('./maker.js'), import('./beatbook.js')]); if (!atMaker) return; const beat = readBeat(location.hash.slice(1)); if (!beat) { location.hash = 'cloud-rap'; return; } maker ??= createMaker(); maker.show(beat);
}
function leaveMaker() { if (!atMaker) return; atMaker = false; maker?.leave(); document.body.classList.remove('making'); world.rest(false); }
function leaveHome() { if (!atHome) return; atHome = false; home?.leave(); document.body.classList.remove('home'); world.rest(false); }
function route() { if (readHome(location.hash.slice(1))) { leaveMaker(); return enterHome(); } if (location.hash.startsWith('#beat=')) { leaveHome(); return enterMaker().catch(err => { console.error(err); location.hash = 'cloud-rap'; }); } leaveHome(); leaveMaker(); const where = readSky(location.hash.slice(1)); if (where) return enterSky(where); leaveSky(); let slug = ''; try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed link */ } made = readSplice(graph, location.hash.slice(1)); if (made) return show(born(graph, made).i); show(graph.bySlug.get(slug) ?? graph.merged.get(slug) ?? graph.bySlug.get('cloud-rap') ?? 0); }
const accent = n => document.documentElement.style.setProperty('--hue', $('worlds').getAttribute('aria-pressed') === 'true' && placeOf(n) !== 'clouds' ? HUES[n.family] ?? HUES.p : '#' + spaceOf(n).moon.getHexString());
function setWorlds(on) { world.setWorlds(on); $('worlds').setAttribute('aria-pressed', on); store.set('worlds', on ? 'on' : 'off'); if (view) accent(graph.nodes[view.focus]); }
const pressed = () => { const tree = store.get('view') === 'tree'; for (const [id, on] of [['helix', !inSky && !tree], ['tree', !inSky && tree], ['cosmos', inSky]]) $(id).setAttribute('aria-pressed', on); };
/* Your place carries over between the genres and the galaxy, both ways. Coming straight back returns to exactly where you were. */
let crossed = null; // the last crossing: the address on the genre side, and the one in the galaxy
const cross = (to, inGalaxy) => { const from = location.hash; location.hash = to; crossed = inGalaxy ? { map: from, sky: location.hash } : { map: location.hash, sky: from }; };
function toGenres() {
  if (crossed && crossed.sky === location.hash) return cross(crossed.map, false);
  const focus = graph.nodes[view?.focus ?? graph.bySlug.get('cloud-rap')]; cross(galaxy?.nearest(focus.slug) ?? focus.slug, false);
}
function toGalaxy() {
  if (inSky) { location.hash = 'galaxy'; return; }
  if (crossed && crossed.map === location.hash && crossed.sky !== '#galaxy') return cross(crossed.sky, true);
  const at = made ? graph.nodes[made.a] : view && graph.nodes[view.focus]; cross('galaxy' + (at ? '=' + at.slug : ''), true);
}
function setView(name, instant) { store.set('view', name); world.setView(name, instant || inSky || atHome || atMaker); if (atHome || atMaker) location.hash = graph.nodes[view?.focus ?? graph.bySlug.get('cloud-rap')].slug; else if (inSky) toGenres(); else pressed(); }

/* ---------- search ---------- */
const byGenre = { find: text => search(graph, text), tell: id => [graph.nodes[id].name, graph.nodes[id].when], none: 'No genre by that name' };
/** How well a name fits what was typed: 0 is exactly, 1 starts with it, 2 has a word that does, 3 has it somewhere. */
const fits = (names, q) => Math.min(9, ...names.map(k => { const at = k.indexOf(q); return at < 0 ? 9 : k === q ? 0 : at === 0 ? 1 : k[at - 1] === ' ' ? 2 : 3; }));
/** The main search finds genres and artists wherever you are, and genres that fit a feeling. The artists are only fetched once someone reaches for it. */
let crowd = null, asked = null; const meet = () => asked ??= import('./atlas.js').then(async m => { const [{ findStars, artistLink }, sky] = await Promise.all([import('./sky.js'), m.getSky(graph)]); crowd = { sky, findStars, artistLink }; again(); sway(); }).catch(err => { console.error(err); asked = null; });
const again = () => { if (document.activeElement === $('q') && $('q').value.trim()) $('q').oninput(); };
/** Every song there is a video for, by name. A bigger file, so it only comes once someone reaches for the search. */
let titles = null, wantsSongs = null; const meetSongs = () => wantsSongs ??= Promise.all([meet(), fetch('data/titles.json').then(r => { if (!r.ok) throw new Error('The song list did not load'); return r.json(); })]).then(([, all]) => { if (!crowd) throw new Error('The artists did not load'); titles = Object.entries(all).flatMap(([id, l]) => { const star = crowd.sky.byId.get(id), out = []; if (star !== undefined) for (let i = 0; i < l.length; i += 2) out.push({ id, star, video: l[i], title: l[i + 1], key: fold(l[i + 1]), by: fold(crowd.sky.stars[star].name), rank: i / 2 }); return out; }); again(); }).catch(err => { console.error(err); wantsSongs = null; });
/** Songs that fit: by title, or by title and artist together. The best known first. */
function findSongs(q, most) {
  if (!titles || q.length < 2) return []; const words = q.split(' '), size = t => crowd.sky.stars[t.star].size, out = [];
  for (const t of titles) { let fit = fits([t.key], q); if (fit === 9 && words.length > 1 && words.some(w => t.key.includes(w)) && words.every(w => t.key.includes(w) || t.by.includes(w))) fit = 1.5; if (fit < (q.length < 4 ? 2 : 3)) out.push({ song: t, fit: fit + .1 }); }
  return out.sort((a, b) => a.fit - b.fit || a.song.rank - b.song.rank || size(b.song) - size(a.song)).slice(0, most);
}
function findAll(text) {
  meetSongs(); const q = fold(text), stars = crowd?.sky.stars, genres = search(graph, text, 10).map(genre => ({ genre, fit: fits(graph.nodes[genre].keys, q) })), people = (crowd?.findStars(crowd.sky, text, 10) ?? []).map(star => ({ star, fit: fits([fold(stars[star].name)], q) }));
  // Where both fit as well, the kind this page is about comes first.
  const songs = findSongs(q, genres.length + people.length > 3 ? 5 : 8), named = (inSky ? [...people, ...genres, ...songs] : [...genres, ...people, ...songs]).sort((a, b) => a.fit - b.fit), kinds = new Set(genres.map(x => x.genre)), felt = byVibe(graph, text, 8).filter(i => !kinds.has(i)).map(genre => ({ genre, felt: true })), room = 10 - Math.min(3, felt.length); return [...named.slice(0, room), ...felt].slice(0, 10);
}
/** Whether the galaxy has a spot for a genre, or for a relative above it to stand in. */
const inGalaxy = i => { for (let n = i, k = 0; n !== undefined && k < 12; k++, n = graph.nodes[n].parents[0]?.to) if (crowd.sky.bySlug.has(graph.nodes[n].slug)) return true; return false; };
/** An artist opens on their page in the galaxy. A genre stays in the view you're in. */
/** A song starts, then takes you to whoever it's by: their page in the galaxy, or their genre in the helix and tree. In the beat maker you stay where you are. */
function playIt({ id, star, video }) {
  const s = crowd.sky.stars[star], list = titles.filter(t => t.id === id).map(t => ({ song: [t.video, t.title], artist: s.name, id })); stopBeat(); playFrom(list, list.findIndex(x => x.song[0] === video));
  if (atMaker) return; const own = s.genres.map(([n]) => crowd.sky.genres[n].slug).find(slug => graph.bySlug.has(slug)); if (inSky || atHome || !own) location.hash = artistLink(id); else location.hash = own;
}
/** The strand moves with a song in the helix and the tree too. */
function sway() { const on = onAir(); if (!on || inSky || atHome || atMaker) return; if (!crowd) { meet(); return; } const i = crowd.sky.byId.get(on.id); if (i !== undefined) follow(grooveOfStar(graph, crowd.sky, crowd.sky.stars[i]), h => { if (h.kick) world.pulse('kick', h.kick); if (h.snare) world.pulse('snare', h.snare); }); }
addEventListener('song', sway);
function goTo({ star, genre, song }) { if (song) playIt(song); else if (star !== undefined) location.hash = crowd.artistLink(crowd.sky.stars[star].id); else if (inSky && crowd && inGalaxy(genre)) location.hash = 'galaxy=' + graph.nodes[genre].slug; else open(genre); }
/** One side of the Genome Builder. Typing again after a choice clears it. */
function slot(i, input, results) {
  const set = id => { slots[i] = id; input.value = id === null ? '' : graph.nodes[id].name; input.style.setProperty('--c', id === null ? '' : HUES[graph.nodes[id].family] ?? HUES.p); input.classList.toggle('set', id !== null); };
  combo(input, results, { ...byGenre, pick: id => { set(id); ready(); const gap = slots.findIndex((s, k) => k < wideness && s === null); $(gap < 0 ? 'go' : BOXES[gap]).focus(); } });
  const typed = input.oninput; input.oninput = () => { slots[i] = null; input.classList.remove('set'); ready(); typed(); };
  return { set };
}

function listen() {
  // offsetX is scaled by the display's zoom in some browsers, so measure from the canvas itself.
  const at = e => { const b = canvas.getBoundingClientRect(); return world.pick(e.clientX - b.x, e.clientY - b.y); };
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointermove', e => { if (!e.buttons && !inSky) setHover(at(e)); });
  canvas.addEventListener('pointerleave', () => { if (!inSky) setHover(null); });
  canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; if (dragged || inSky || world.swiped(e)) return; let id = at(e); const touched = e.pointerType === 'touch';
    if (id === null && touched) { const a = nearName($('tags'), e.clientX, e.clientY); if (a) { ping(e.clientX, e.clientY); return a.click(); } const b = canvas.getBoundingClientRect(); id = world.near(e.clientX - b.x, e.clientY - b.y); }
    if (id !== null && id !== view.focus) { if (touched) ping(e.clientX, e.clientY); open(id); } else setFull(true);
  });
  $('tags').addEventListener('click', e => { if (small.matches && e.detail && e.target.closest('a') && !dragged) ping(e.clientX, e.clientY); });
  addEventListener('openmap', () => setFull(true));
  // Caught before the camera controls see it, so pulling a genre doesn't also turn the scene.
  canvas.addEventListener('pointerdown', e => { if (inSky) return; const id = at(e); if (e.isPrimary && id !== null && id !== view.focus) pull(e, id, () => { world.lock(true); for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, () => world.lock(false), { once: true }); }); }, { capture: true });
  $('helix').onclick = () => setView('helix'); $('tree').onclick = () => setView('tree');
  $('cosmos').onclick = toGalaxy; $('whole').onclick = () => world.zoomOut();
  $('full').onclick = () => setFull(!isFull());
  // The arrow goes to the reading, closing full screen on the way. Safari can ignore a scroll asked for while the page is still locked, so it waits for the unlocked page to be drawn and then checks it got there.
  const reading = () => canvas.clientHeight - 70;
  const toReading = () => {
    setFull(false); requestAnimationFrame(() => requestAnimationFrame(() => {
      const from = scrollY; scrollTo({ top: reading(), behavior: calm ? 'auto' : 'smooth' });
      setTimeout(() => { if (!fingersOn && !isFull() && !atHome && !atMaker && Math.abs(scrollY - from) < 4 && from < reading() - 4) scrollTo(0, reading()); }, 350);
    }));
  };
  $('more').onclick = toReading;
  // In full screen the arrow, or the bar above it, can also be pulled up: the page comes along with the finger. Pulling back down stays in full screen.
  for (const grip of [$('more'), document.querySelector('.views')]) {
    let from = null, pulled = false;
    grip.addEventListener('touchstart', e => { from = isFull() && e.touches.length === 1 ? e.touches[0].clientY : null; pulled = false; }, { passive: true });
    grip.addEventListener('touchmove', e => {
      if (from === null) return; if (e.cancelable) e.preventDefault(); const up = from - e.touches[0].clientY;
      if (!pulled && up > 18) { pulled = true; setFull(false); } if (pulled) scrollTo(0, Math.max(0, up));
    }, { passive: false });
    const done = e => { if (from === null) return; const up = from - e.changedTouches[0].clientY; from = null; if (!pulled) return; if (up > 18) toReading(); else setFull(true); };
    grip.addEventListener('touchend', done); grip.addEventListener('touchcancel', done);
  }
  $('worlds').onclick = () => setWorlds($('worlds').getAttribute('aria-pressed') !== 'true');
  $('random').onclick = () => { if (inSky) return galaxy?.random(); const pool = graph.nodes.filter(n => n.parents.length && !n.made && n.i !== view.focus); open(pool[Math.floor(Math.random() * pool.length)].i); };
  combo($('q'), $('results'), { find: findAll, tell: x => x.song ? [x.song.title, crowd.sky.stars[x.song.star].name] : x.star !== undefined ? [crowd.sky.stars[x.star].name, 'Artist'] : [graph.nodes[x.genre].name, x.felt ? 'Fits the vibe' : 'Genre'], none: 'Nothing by that name', pick: x => { $('q').value = ''; $('q').blur(); goTo(x); } }); $('q').addEventListener('focus', () => { meet(); meetSongs(); });
  combos = BOXES.map((id, i) => slot(i, $(id), $(id + 's'))); $('wider').onclick = () => { const first = wideness; widen(first + 1); $(BOXES[first]).focus(); };
  $('mix').onclick = () => builder(view.focus); $('genome').onclick = () => builder(null); $('shut').onclick = () => $('builder').close();
  $('builder').onclick = e => { if (e.target === $('builder')) $('builder').close(); };
  $('pair').onsubmit = e => { e.preventDefault(); if ($('go').disabled) return; const [a, b, ...rest] = slots; $('builder').close(); splice(a, b, { rest: rest.filter(s => s !== null) }); };
  // Every stop remembers what it was reached from, so Back can say where it goes, even after a reload.
  addEventListener('hashchange', e => {
    const old = new URL(e.oldURL).hash.slice(1), page = readHome(old) ? (old.startsWith('playlist') ? 'your playlist' : old.startsWith('album') ? document.title.replace(/ · Serenade$/, '') : 'home') : old.startsWith('beat=') ? 'your beat' : '', name = page || document.title.replace(/ · Serenade$/, ''), was = !!readSky(new URL(e.oldURL).hash.slice(1)), is = !!readSky(location.hash.slice(1));
    let fresh = false; if (!history.state?.from) fresh = true, history.replaceState({ from: name + (page || was === is || name === 'Artist galaxy' ? '' : was ? ' in the galaxy' : ` in the ${store.get('view') === 'tree' ? 'tree' : 'helix'}`) }, ''); trail(); route(); if (atHome || atMaker) setFull(false); if (small.matches) land(fresh);
  });
  $('back').onclick = () => history.back(); trail(); addEventListener('resize', () => { if (view) block(); });
  const pads = () => { $('q').placeholder = small.matches ? 'Search' : 'Genre, artist or song'; const up = $('juke') && !$('juke').hidden, under = isFull() ? Math.max(0, canvas.clientHeight - innerHeight) : 0; world.setPad(small.matches ? innerHeight < 480 ? { right: 0, top: isFull() ? 20 : 48, bottom: 56 + under } : { right: 0, top: isFull() && !inSky ? 56 : 84, bottom: (up ? 166 : 92) + under } : { right: 330, top: 60, bottom: 30 }); if (view && $('whole').hidden) world.reframe(); };
  repad = pads; addEventListener('playerbox', () => { if (small.matches) pads(); });
  small.addEventListener('change', pads); matchMedia('(orientation: portrait)').addEventListener('change', () => { if (small.matches) pads(); }); pads();
}

/** The steel logo forges itself over the scene, then flies to its place in the corner: about two seconds the first time, one after that. Any press skips ahead. */
async function opening(begin) {
  const body = document.body, splash = el('canvas', { id: 'splash' }); splash.setAttribute('aria-hidden', 'true');
  let steel, skip; const been = store.get('been') === 'yes'; store.set('been', 'yes'); const skipped = new Promise(r => { skip = r; });
  try {
    body.append(splash); body.classList.add('forging');
    steel = forge(splash, { clear: true, born: true, rate: been ? 6 : 2.7 });
    for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, skip, { once: true });
    await Promise.race([steel.done, skipped, new Promise(r => setTimeout(r, been ? 1200 : 2200))]); begin();
    const to = document.querySelector('.mark img').getBoundingClientRect(), at = splash.getBoundingClientRect(), k = to.width / at.width;
    const land = small.matches ? { opacity: 0 } : { transform: `translate(${to.x + to.width / 2 - at.x - at.width / 2}px, ${to.y + to.height / 2 - at.y - at.height / 2}px) scale(${k})` };
    await splash.animate([{ transform: 'none', filter: 'brightness(1)' }, { ...land, filter: 'brightness(1.5)' }], { duration: been ? 420 : 600, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'forwards' }).finished;
  } catch (err) { console.error(err); begin(); }
  for (const kind of ['pointerdown', 'keydown']) removeEventListener(kind, skip);
  body.classList.remove('forging'); splash.remove(); steel?.stop();
}

/** Browsers that can't start WebGL get the simple version, on the same genre. */
const simple = () => location.replace('classic/' + location.hash);
const arrived = () => $('wait').remove();

async function start() {
  const res = await fetch('data/genres.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  graph = buildGraph(await res.json());
  try { world = createWorld(canvas, { calm, small, names: $('tags'), onFrame, free: isFull, onZoom: (close, away) => { $('whole').hidden = !away; if (close) setFull(true); } }); } catch (err) { console.error(err); return simple(); }
  listen(); setView(store.get('view') === 'tree' ? 'tree' : 'helix', true); setWorlds(store.get('worlds') === 'on'); route(); arrived();
  const begin = () => { document.body.classList.remove('opening'); setTimeout(() => { if (!isFull() && !atHome && !atMaker && scrollY < 40) hint('toldtap', 'Tap the map to open it'); }, 3600); };
  // Not needed to draw the map, so it arrives after it and fills in the panel that is open.
  if (!inSky) getPeople().then(data => { artists ??= data; if (!data || inSky) return; if (made) spliceNotes(); else document.querySelector('.people')?.replaceWith(people(graph.nodes[view.focus])); }).catch(err => console.error(err));
  if (calm) begin();
  else { world.intro(); opening(begin); }
}

start().catch(err => {
  console.error(err); arrived();
  document.body.classList.remove('opening');
  $('desc').textContent = 'The genres didn\'t load. Check your connection, then reload the page.';
});
