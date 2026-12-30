import { buildGraph, search, layout, walk } from './graph.js';
import { SOUND, soundFor } from './sound.js';
import { NOW, AS_OF } from './now.js';
import { playGroove, stopGroove, hits, isPitched, lengthOf } from './band.js';
import { grooveFor } from './grooves.js';
import { mutate } from './mutate.js';
import { FACES, HIT, SWAP, TIME, outline, place, pose } from './shuriken.js';
import { VIDEOS } from './videos.js';
import { createWorld, HUES } from './world.js';
import { forge } from './forge.js';
import { placeOf, spaceOf } from './places.js';

const $ = id => document.getElementById(id), canvas = $('map');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 760px)');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const svg = (tag, attrs = {}, ...children) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...children); return e; };
const hue = (node, c) => { node.style.setProperty('--c', c); return node; };
const autoplay = () => store.get('autoplay') !== 'off';
const youtube = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

let graph, view, world, tags = new Map(), hover = null, artists = null, era = 'shaped', picked = false, count = 0, weight = 300;

/* ---------- names in the scene ---------- */
function makeTags() {
  tags = new Map(view.ids.filter(id => id !== view.focus).map(id => {
    const n = graph.nodes[id], a = el('a', { href: '#' + n.slug }, n.name);
    if (n.when) a.append(el('small', { textContent: n.when }));
    a.onpointerenter = () => setHover(id); a.onpointerleave = () => setHover(null);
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
        if (x < 6 || x + t.w > edge || p.y < 60 || p.y > H - 16) continue;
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
    stopGroove();
    const player = el('iframe', { title: `${title} by ${artist}`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin'});
    player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
    holder.replaceChildren(el('div', { className: 'video' }, player), el('p', {}, el('b', { textContent: title }), ' by ' + artist));
  };
  const reset = () => {
    const icon = svg('svg', { viewBox: '0 0 46 46', 'aria-hidden': 'true' }, svg('circle', { cx: 23, cy: 23, r: 22 }), svg('path', { d: 'M18.5 15.5v15l12-7.5z' }));
    const b = el('button', { type: 'button', className: 'play' }, icon, el('span', {}, el('b', { textContent: 'Play ' + title }), el('span', { textContent: artist })));
    b.onclick = start; holder.replaceChildren(b);
  };
  reset(); box.stop = reset;
  const check = el('input', { type: 'checkbox', checked: autoplay() });
  check.onchange = () => store.set('autoplay', check.checked ? 'on' : 'off');
  box.append(holder, el('label', { className: 'auto' }, check, 'Play when I pick a genre'));
  if (play && autoplay() && !small.matches) start();
  return box;
}

// How hard each instrument moves the scene: low drums hit it, sharp ones flash it, tunes nudge it.
const THUMP = /^(kick|stomp|gong|timpani|tabla|skin|808|dirt808|sub|log)$/, CRACK = /^(snare|crack|clap|hands|rim|block|wood|castanet|cymbals|bell)$/;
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
  const light = step => {
    rings.forEach(({ dots }, n) => dots.forEach((d, i) => d.classList.toggle('now', i === step && plays(n))));
    if (step < 0) return world.hear(null);
    hand.setAttribute('transform', `rotate(${step / total * 360})`);
    let kick = 0, snap = 0; const heard = { bass: 0, tone: 0, at: 0, hat: 0, snare: 0 }; let notes = 0;
    parts.forEach((p, n) => {
      if (!plays(n)) return;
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
  const start = () => { stopSong(); playing = playGroove(groove, light, () => { playing = false; chosen.clear(); light(-1); draw(); }, plays); };
  // Each click adds or drops a part. Dropping the last one, or having them all, is the full beat again, so it never goes silent.
  const choose = n => {
    if (n === null) chosen.clear(); else if (!chosen.delete(n)) chosen.add(n);
    if (chosen.size === parts.length) chosen.clear();
    if (!playing) start(); draw(); if (!playing) button.textContent = 'No sound here';
  };
  button.onclick = () => playing ? stopGroove() : choose(null);
  const pick = (n, label, c) => { const b = el('button', { type: 'button' }); if (c) b.append(hue(el('i'), c)); b.append(label); b.onclick = () => choose(n); buttons.set(n, b); return b; };
  const keys = el('div', { className: 'key' }, pick(null, 'Full beat'), ...parts.map((p, n) => pick(n, p.label, p.color)));
  keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', 'Choose which instruments play');
  // Swaps this whole block for the same instruments playing another beat, keeping the parts that were picked.
  const become = next => {
    const fresh = drum({ groove: next, own }, stopSong, first, [...chosen]);
    const swap = () => { out.slice(1).forEach(n => n.remove()); out[0].replaceWith(...fresh); }, land = () => { fresh.begin(); fresh[2].querySelector('.mutate').focus({ preventScroll: true }); };
    stopGroove();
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
  change.onclick = () => become(mutate(first, Math.floor(Math.random() * 2 ** 32)));
  const strain = el('div', { className: 'strain' }, change);
  if (groove !== first) { const back = el('button', { type: 'button', textContent: 'Back to the original' }); back.onclick = () => become(first); strain.append(back); }
  const out = [box, keys, strain, el('p', { className: 'bpm', textContent: `${bpm} BPM` + (own || groove.solo ? '' : `, borrowed from its closest style: ${groove.name}`) })];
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

/** The people in a genre: who shaped it, then who runs it now or, failing that, who Wikidata lists in it. */
function people(n) {
  const profiles = list => el('ul', { className: 'who' }, ...list.map(([name, profile, track]) => {
    const li = el('li', {}, el('strong', { textContent: name }), el('p', { textContent: profile }));
    if (track) li.append(el('a', { href: youtube(`${name} ${track}`), target: '_blank', rel: 'noopener', textContent: `Find “${track}” on YouTube` }));
    return li;
  }));
  const names = list => {
    const link = i => { const name = artists.artists[i][1]; return hue(el('a', { href: youtube(`${name} ${n.name}`), target: '_blank', rel: 'noopener', textContent: name }), HUES[n.family] ?? HUES.p); }, box = el('div', { className: 'kin' }, ...list.slice(0, 8).map(link));
    if (list.length > 8) { const more = el('button', { type: 'button', textContent: `Show ${list.length - 8} more` }); more.onclick = () => more.replaceWith(...list.slice(8).map(link)); box.append(more); }
    return [box, el('p', { className: 'haze asof', textContent: 'Each name searches YouTube.' })];
  };
  const box = el('section', { className: 'people' }), hear = artists?.genres[n.slug]?.hear, tabs = [];
  if (SOUND[n.slug]) tabs.push(['shaped', 'Who shaped it', () => [profiles(SOUND[n.slug].who)]]);
  if (NOW[n.slug]) tabs.push(['now', 'Who runs it now', () => [profiles(NOW[n.slug]), el('p', { className: 'haze asof', textContent: `As of ${AS_OF}.` })]]);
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

function notes(play) {
  stopGroove();
  const player = song(play), out = [player], hit = soundFor(graph, view.focus, walk), beat = drum(grooveFor(graph, view.focus), () => player.stop?.());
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
  $('notes').replaceChildren(...out); $('notes').scrollTop = 0;
}

function show(id) {
  const before = view, n = graph.nodes[id];
  view = layout(graph, id, 1); hover = null; canvas.classList.remove('over');
  document.title = `${n.name} · Serenade`;
  $('name').textContent = n.name; $('name').classList.toggle('long', n.name.length > 16);
  $('when').textContent = [n.when || 'Date unknown', n.place].filter(Boolean).join(', ');
  $('desc').textContent = n.desc ? n.desc[0].toUpperCase() + n.desc.slice(1) : '';
  accent(n);
  world.show(graph, view, before ? id : null);
  makeTags(); block(); notes(picked); picked = true;
  if (small.matches && before) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
const open = id => { location.hash = graph.nodes[id].slug; };
function route() { let slug = ''; try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed link */ } show(graph.bySlug.get(slug) ?? graph.bySlug.get('cloud-rap') ?? 0); }
const accent = n => document.documentElement.style.setProperty('--hue', $('worlds').getAttribute('aria-pressed') === 'true' && placeOf(n) !== 'clouds' ? HUES[n.family] ?? HUES.p : '#' + spaceOf(n).moon.getHexString());
function setWorlds(on) { world.setWorlds(on); $('worlds').setAttribute('aria-pressed', on); store.set('worlds', on ? 'on' : 'off'); if (view) accent(graph.nodes[view.focus]); }
function setView(name, instant) { world.setView(name, instant); $('helix').setAttribute('aria-pressed', name !== 'tree'); $('tree').setAttribute('aria-pressed', name === 'tree'); store.set('view', name); }

/* ---------- search ---------- */
let found = [], active = 0;
const closeSearch = () => { $('results').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').removeAttribute('aria-activedescendant'); };
const choose = id => { $('q').value = ''; closeSearch(); $('q').blur(); open(id); };
function renderSearch() {
  if (!$('q').value.trim()) return closeSearch();
  $('results').replaceChildren(...(found.length ? found.map((id, i) => { const n = graph.nodes[id], li = el('li', { id: 'r' + i, role: 'option' }, n.name, el('span', { textContent: n.when })); li.setAttribute('aria-selected', i === active); li.onpointerdown = e => { e.preventDefault(); choose(id); }; return li; }) : [el('li', { textContent: 'No genre by that name' })]));
  $('results').hidden = false; $('q').setAttribute('aria-expanded', 'true');
  if (found.length) { $('q').setAttribute('aria-activedescendant', 'r' + active); $('r' + active).scrollIntoView({ block: 'nearest' }); }
}

function listen() {
  // offsetX is scaled by the display's zoom in some browsers, so measure from the canvas itself.
  const at = e => { const b = canvas.getBoundingClientRect(); return world.pick(e.clientX - b.x, e.clientY - b.y); };
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointermove', e => { if (!e.buttons) setHover(at(e)); });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const id = at(e); if (id !== null && id !== view.focus) open(id); });
  $('helix').onclick = () => setView('helix'); $('tree').onclick = () => setView('tree');
  $('worlds').onclick = () => setWorlds($('worlds').getAttribute('aria-pressed') !== 'true');
  $('random').onclick = () => { const pool = graph.nodes.filter(n => n.parents.length && n.i !== view.focus); open(pool[Math.floor(Math.random() * pool.length)].i); };
  $('q').oninput = () => { found = search(graph, $('q').value); active = 0; renderSearch(); };
  $('q').onblur = closeSearch; $('q').onfocus = () => { if ($('q').value) renderSearch(); };
  $('q').onkeydown = e => {
    if (e.key === 'Escape') closeSearch();
    else if (e.key === 'Enter' && found.length && $('q').value.trim()) choose(found[active]);
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && found.length) { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; renderSearch(); }
  };
  addEventListener('hashchange', route); addEventListener('resize', block);
  const pads = () => { world.setPad(small.matches ? { right: 0, top: 50, bottom: 10 } : { right: 330, top: 60, bottom: 30 }); if (view) world.reframe(); };
  small.addEventListener('change', pads); pads();
}

/** The steel logo forges itself over the scene, then flies to its place in the corner. Any press skips ahead. */
async function opening(begin) {
  const body = document.body, splash = el('canvas', { id: 'splash' }); splash.setAttribute('aria-hidden', 'true');
  let steel, skip; const skipped = new Promise(r => { skip = r; });
  try {
    body.append(splash); body.classList.add('forging');
    steel = forge(splash, { clear: true, born: true });
    for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, skip, { once: true });
    await Promise.race([steel.done, skipped]); begin();
    const to = document.querySelector('.mark img').getBoundingClientRect(), at = splash.getBoundingClientRect(), k = to.width / at.width;
    const land = small.matches ? { opacity: 0 } : { transform: `translate(${to.x + to.width / 2 - at.x - at.width / 2}px, ${to.y + to.height / 2 - at.y - at.height / 2}px) scale(${k})` };
    await splash.animate([{ transform: 'none', filter: 'brightness(1)' }, { ...land, filter: 'brightness(1.5)' }], { duration: small.matches ? 700 : 1200, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'forwards' }).finished;
  } catch (err) { console.error(err); begin(); }
  for (const kind of ['pointerdown', 'keydown']) removeEventListener(kind, skip);
  body.classList.remove('forging'); splash.remove(); steel?.stop();
}

/** Browsers that can't start WebGL get the simple version, on the same genre. */
const simple = () => location.replace('classic/' + location.hash);
const ready = () => $('wait').remove();

async function start() {
  const res = await fetch('data/genres.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  graph = buildGraph(await res.json());
  try { world = createWorld(canvas, { calm, onFrame }); } catch (err) { console.error(err); return simple(); }
  listen(); setView(store.get('view') === 'tree' ? 'tree' : 'helix', true); setWorlds(store.get('worlds') === 'on'); route(); ready();
  const begin = () => document.body.classList.remove('opening');
  // Not needed to draw anything, so it arrives after the map and fills in the panel that is open.
  fetch('data/artists.json').then(r => r.ok ? r.json() : null).then(data => { artists = data; if (data) document.querySelector('.people')?.replaceWith(people(graph.nodes[view.focus])); }).catch(err => console.error(err));
  if (calm) begin();
  else { world.intro(); opening(begin); }
}

start().catch(err => {
  console.error(err); ready();
  document.body.classList.remove('opening');
  $('desc').textContent = 'The genres didn\'t load. Check your connection, then reload the page.';
});
