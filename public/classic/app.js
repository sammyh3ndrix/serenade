import { buildGraph, search, layout, walk, TYPES } from '../graph.js';
import { soundFor } from '../sound.js';
import { NOW, AS_OF } from '../now.js';
import { playBeat, stopBeat } from './beat.js';
import { VIDEOS } from '../videos.js';

const $ = id => document.getElementById(id);
const canvas = $('map'), g = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const PAGE = 40;

let graph, view, amount = 1, picked = false;
let angle = 20, helix = 1, helixGoal = 1, grow = 1, spinning = !still.matches, running = false, last = 0;
let W = 0, H = 0, unit = 40, originY = 0, hits = [], hover = null, drag = null, colors = {};

/* ---------- drawing ---------- */
const mix = (hex, other, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + parseInt(other.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

function readColors() {
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  colors = { ink: v('--ink'), bg: v('--bg'), line: v('--line'), font: getComputedStyle(document.body).fontFamily };
  for (const f of 'prew') colors[f] = { base: v('--' + f), dark: mix(v('--' + f), '#000000', .35), light: mix(v('--' + f), '#ffffff', .6) };
}

function onHelix(y, strand) {
  const r = 2.5 * Math.sin(Math.min(1, Math.abs(y) / 1.8) * Math.PI / 2), a = y * .75 + (strand ? Math.PI : 0);
  return [r * Math.cos(a), y, r * Math.sin(a)];
}

function project([x, y, z]) {
  const a = angle * Math.PI / 180, X = x * Math.cos(a) + z * Math.sin(a), Z = z * Math.cos(a) - x * Math.sin(a), k = 16 / (16 - Z);
  return { x: W / 2 + X * Math.min(56, W / 14) * k, y: originY - y * unit + Z * 13, z: Z, k };
}

function ball(x, y, r, c) {
  for (const [dx, dy, s, col] of [[0, 0, 1, c.dark], [-.1, -.12, .86, c.base], [-.34, -.38, .24, c.light]]) {
    g.fillStyle = col; g.beginPath(); g.arc(x + r * dx, y + r * dy, r * s, 0, 7); g.fill();
  }
}

function draw() {
  if (!view) return;
  const ratio = devicePixelRatio || 1;
  W = canvas.clientWidth; H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, W, H);
  const room = Math.max(100, H - 150), span = view.top + view.bottom;
  unit = Math.min(62, room / Math.max(4, span));
  originY = 65 + (room - span * unit) / 2 + view.top * unit;

  const h = helix * helix * (3 - 2 * helix), out = 1 - (1 - grow) ** 3;
  const items = [], at = new Map();
  for (const id of view.ids) {
    const [y, strand] = view.helix.get(id), a = onHelix(y * out, strand), b = view.tree.get(id);
    at.set(id, a.map((v, i) => v * h + b[i] * out * (1 - h)));
  }
  g.strokeStyle = colors.line; g.lineWidth = 1;
  for (const r of [1.4, 2.8, 4.2]) {
    g.beginPath();
    for (let i = 0; i <= 60; i++) { const t = i / 30 * Math.PI, q = project([r * Math.cos(t), 0, r * Math.sin(t)]); g.lineTo(q.x, q.y); }
    g.stroke();
  }
  const tube = (p, q, w, c, alpha) => items.push({ z: (p.z + q.z) / 2 - .2, paint() {
    g.globalAlpha = alpha; g.lineCap = 'round';
    for (const [lw, col, o] of [[w, c.dark, 0], [w * .5, c.base, -w * .14]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(p.x + o, p.y + o); g.lineTo(q.x + o, q.y + o); g.stroke();
    }
    g.globalAlpha = 1;
  } });

  if (h < 1) for (const { a, b, style } of view.links) {
    const A = at.get(a), B = at.get(b), n = 12, extra = style === 'extra';
    const point = t => project([.75, .4, .75].map((f, i) => (1 - t) ** 2 * A[i] + 2 * (1 - t) * t * (B[i] * f + A[i] * (1 - f)) + t * t * B[i]));
    for (let i = 0; i < n; i++) {
      if (style === 'sibling' && i % 2) continue;
      const p = point(i / n), q = point((i + 1) / n);
      tube(p, q, extra ? 1.5 : Math.max(2.5, 9 - Math.abs(A[1] + (B[1] - A[1]) * i / n) * .75) * p.k, colors[view.role.get(b)], (1 - h) * (extra ? .45 : 1));
    }
  }
  if (h > 0) {
    const lo = -view.beneath * out, hi = view.above * out, steps = Math.ceil((hi - lo) * 10);
    const tint = (y, s) => colors[y > 0 ? 'p' : view.strands[s]];
    for (const s of [0, 1]) for (let i = 0; i < steps; i++) {
      const y0 = lo + (hi - lo) * i / steps, y1 = lo + (hi - lo) * (i + 1) / steps, p = project(onHelix(y0, s));
      tube(p, project(onHelix(y1, s)), 8 * p.k, tint((y0 + y1) / 2, s), h);
    }
    for (let y = Math.ceil(lo * 2) / 2; y <= hi - .1; y += .5) {
      if (Math.abs(y) < .7 || y < lo + .1) continue;
      const a = onHelix(y, 0), b = onHelix(y, 1), rung = t => project(a.map((v, i) => v + (b[i] - v) * t));
      for (let i = 0; i < 8; i++) tube(rung(i / 8), rung((i + 1) / 8), 3, tint(y, i < 4 ? 0 : 1), h * .6);
    }
  }

  hits = [];
  const labels = [];
  for (const id of view.ids) {
    const p = project(at.get(id)), main = id === view.focus, r = main ? 24 : 10 * p.k * (id === hover ? 1.3 : 1), c = colors[view.role.get(id)];
    labels.push({ id, p, main });
    hits.push({ id, x: p.x - r - 4, y: p.y - r - 4, w: 2 * r + 8, h: 2 * r + 8, z: p.z });
    items.push({ z: p.z + .1, paint() {
      if (main && graph.nodes[id].slug === 'cloud-rap') for (const [dx, dy, s] of [[-24, 4, 15], [24, 4, 15], [-10, -9, 18], [12, -7, 17], [0, 7, 17]]) ball(p.x + dx, p.y + dy, s, c);
      else ball(p.x, p.y, r, c);
    } });
  }
  items.sort((a, b) => a.z - b.z).forEach(i => i.paint());

  const used = [];
  g.textBaseline = 'middle';
  labels.sort((a, b) => b.main - a.main || (b.id === hover) - (a.id === hover) || b.p.z - a.p.z);
  for (const { id, p, main } of labels) {
    const n = graph.nodes[id];
    g.font = `600 ${main ? 15 : 12}px ${colors.font}`;
    const name = n.name.length > 34 ? n.name.slice(0, 33) + '…' : n.name;
    const text = n.when ? `${name} · ${n.when}` : name, w = g.measureText(text).width + 12, lh = 19;
    const x = Math.max(2, Math.min(W - w - 2, main ? p.x - w / 2 : p.x < W / 2 ? p.x - w - 14 : p.x + 14));
    const base = main ? p.y + 40 : p.y;
    const free = [0, -20, 20, -40, 40, -60, 60].map(o => base + o).find(y => !used.some(u => x < u.x + u.w && x + w > u.x && Math.abs(y - u.y) < lh));
    if (free === undefined) continue; // still clickable; its label returns as the map turns
    used.push({ x, y: free, w });
    hits.push({ id, x, y: free - lh / 2, w, h: lh, z: p.z + 20 });
    const c = colors[view.role.get(id)].base;
    if (free !== base) { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x < W / 2 ? x + w : x, free); g.stroke(); }
    g.globalAlpha = .88; g.fillStyle = colors.bg; g.fillRect(x, free - lh / 2, w, lh); g.globalAlpha = 1;
    if (id === hover) { g.strokeStyle = c; g.lineWidth = 1.5; g.strokeRect(x, free - lh / 2, w, lh); }
    g.fillStyle = colors.ink; g.fillText(text, x + 6, free);
  }
}

/* ---------- motion ---------- */
function turn(to) { angle = (to % 360 + 360) % 360; $('rot').value = Math.round(angle); draw(); }
function tick(now) {
  const dt = Math.max(0, Math.min(50, now - last)); last = now;
  helix = helixGoal > helix ? Math.min(helixGoal, helix + dt / 1100) : Math.max(helixGoal, helix - dt / 1100);
  grow = Math.min(1, grow + dt / 900);
  turn(angle + (spinning && hover === null && !drag ? dt * .01 : 0));
  if (spinning || helix !== helixGoal || grow < 1) requestAnimationFrame(tick); else running = false;
}
function animate() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
function setSpin(on) { spinning = on; $('spin').textContent = on ? 'Pause' : 'Spin'; if (on) animate(); }
function setView(name) {
  helixGoal = name === 'tree' ? 0 : 1;
  $('helix').setAttribute('aria-pressed', helixGoal === 1);
  $('tree').setAttribute('aria-pressed', helixGoal === 0);
  store.set('view', name);
  if (still.matches) { helix = helixGoal; draw(); } else animate();
}

/* ---------- side panel ---------- */
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

function relations(links, key, path) {
  const list = el('ul', { className: 'rels' });
  let shown = 0;
  const more = el('button', { type: 'button', className: 'more' });
  const add = () => {
    for (const { to, type } of links.slice(shown, shown + PAGE)) {
      const n = graph.nodes[to], item = el('li'), next = n[key].filter(k => !path.includes(k.to) && k.to !== to);
      const row = el('div', { className: 'row' });
      if (next.length) {
        const b = el('button', { type: 'button', textContent: '+' });
        const say = open => { b.textContent = open ? '−' : '+'; b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} ${n.name}`); };
        say(false);
        let nested;
        b.onclick = () => {
          const open = b.getAttribute('aria-expanded') !== 'true';
          if (!nested) item.append(nested = relations(next, key, [...path, to]));
          nested.hidden = !open; say(open);
        };
        row.append(b);
      } else row.append(el('span', { className: 'gap' }));
      row.append(el('a', { href: '#' + n.slug, textContent: n.name, title: TYPES[type] }), el('small', { textContent: next.length ? String(next.length) : '' }));
      item.append(row);
      list.append(item);
    }
    shown = Math.min(links.length, shown + PAGE);
    more.hidden = shown >= links.length;
    more.textContent = `Show ${Math.min(PAGE, links.length - shown)} more of ${links.length - shown}`;
  };
  more.onclick = add;
  add();
  return el('div', {}, list, more);
}

function beatGrid([bpm, kick, snare, hat, swing]) {
  const rows = [['Hats', hat], ['Snare', snare], ['Kick', kick]].filter(([, steps]) => steps.includes('x'));
  const button = el('button', { type: 'button', textContent: 'Play beat' });
  const grid = el('div', { className: 'beat' });
  grid.setAttribute('role', 'img');
  grid.setAttribute('aria-label', 'Drum pattern in 16 steps. ' + rows.map(([n, s]) => `${n} on ${[...s].flatMap((c, i) => c === 'x' ? [i + 1] : []).join(', ')}`).join('. ') + '.');
  const columns = Array.from({ length: 16 }, () => []);
  for (const [name, steps] of rows) {
    grid.append(el('span', { textContent: name }));
    [...steps].forEach((c, i) => { const cell = el('i', { className: c === 'x' ? 'on' : '' }); columns[i].push(cell); grid.append(cell); });
  }
  const light = step => columns.forEach((cells, i) => cells.forEach(c => c.classList.toggle('now', i === step)));
  let playing = false;
  const reset = () => { playing = false; button.textContent = 'Play beat'; light(-1); };
  button.onclick = () => {
    if (playing) return stopBeat();
    fillSong(false);
    playing = playBeat({ bpm, kick, snare, hat, swing }, light, reset);
    button.textContent = playing ? 'Stop beat' : 'Sound is not available here';
  };
  return el('div', {}, grid, el('p', { className: 'beatbar' }, button, el('span', { className: 'meta', textContent: `Typical pattern, ${bpm} BPM` })));
}

const whoList = list => el('ul', { className: 'who' }, ...list.map(([name, profile, track]) => {
  const li = el('li', {}, el('strong', { textContent: name }), el('p', { textContent: profile }));
  if (track) li.append(el('a', { href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${name} ${track}`), target: '_blank', rel: 'noopener', textContent: `Find “${track}” on YouTube` }));
  return li;
}));

function fillSound() {
  stopBeat();
  const hit = soundFor(graph, view.focus, walk);
  const today = NOW[graph.nodes[view.focus].slug], now = today ? [el('h2', { textContent: `Who runs it now (${AS_OF})` }), whoList(today)] : [];
  if (!hit) return $('sound').replaceChildren(...now);
  const { sound, from } = hit, near = graph.nodes[from], borrowed = from !== view.focus, out = [el('h2', { textContent: 'What makes it sound like this' })];
  if (borrowed) {
    out.push(el('p', { className: 'meta' }, 'No breakdown for this one yet. Its closest relative with one is ', el('a', { href: '#' + near.slug, textContent: near.name }), '.'), ...now);
    return $('sound').replaceChildren(...out);
  }
  out.push(el('p', { className: 'sign', textContent: sound.sign }));
  const parts = el('dl', { className: 'parts' });
  for (const [name, text] of [['Tempo', sound.tempo], ...Object.entries(sound.parts)]) parts.append(el('dt', { textContent: name }), el('dd', { textContent: text }));
  out.push(parts);
  if (sound.beat) out.push(beatGrid(sound.beat));
  out.push(el('h2', { textContent: 'Who shaped it' }), whoList(sound.who), ...now);
  $('sound').replaceChildren(...out);
}

// The YouTube player is only created once a song is wanted, so nothing loads from YouTube before that.
function fillSong(play) {
  const n = graph.nodes[view.focus], video = VIDEOS[n.slug];
  if (!video) {
    return $('song').replaceChildren(el('p', { className: 'meta' }, 'No song picked for this one yet. ',
      el('a', { href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(n.name + ' music'), target: '_blank', rel: 'noopener', textContent: 'Search YouTube' })));
  }
  const [id, artist, title] = video, frame = el('div', { className: 'video' });
  const start = () => {
    stopBeat();
    const player = el('iframe', { title: `${title} by ${artist}`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin', allowFullscreen: true });
    player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
    frame.replaceChildren(player);
  };
  const button = el('button', { type: 'button' }, el('span', { className: 'triangle' }), 'Play song');
  button.onclick = start;
  frame.append(button);
  const box = el('input', { type: 'checkbox', checked: autoplay() });
  box.onchange = () => store.set('autoplay', box.checked ? 'on' : 'off');
  $('song').replaceChildren(frame, el('p', { className: 'track' }, el('strong', { textContent: title }), ' ' + artist),
    el('label', { className: 'meta' }, box, ' Play when I pick a genre'));
  // Never start a player that is off screen, as on phones where the panel sits below the map.
  if (play && autoplay() && frame.getBoundingClientRect().bottom <= innerHeight) start();
}
const autoplay = () => store.get('autoplay') !== 'off';

function fillPanel() {
  const n = graph.nodes[view.focus], count = (k, w) => `${k.toLocaleString()} ${w}`;
  document.title = `${n.name} · Serenade`;
  $('name').textContent = n.name;
  $('meta').textContent = [n.when || 'Date unknown', n.place].filter(Boolean).join(' · ');
  $('desc').textContent = n.desc ? n.desc[0].toUpperCase() + n.desc.slice(1) : '';
  const { up, down } = view.hidden;
  $('hidden').textContent = up + down ? `Further out and not drawn: ${count(up, up === 1 ? 'ancestor' : 'ancestors')}, ${count(down, down === 1 ? 'descendant' : 'descendants')}.` : '';
  for (const key of ['parents', 'kids']) {
    $(key).replaceChildren(n[key].length ? relations(n[key], key, [n.i]) : el('p', { className: 'meta', textContent: 'Nothing recorded yet.' }));
  }
  const links = [];
  if (/^Q\d+$/.test(n.wikidata)) links.push(el('a', { href: 'https://www.wikidata.org/wiki/' + n.wikidata, textContent: 'Wikidata' }));
  if (/^[0-9a-f-]{36}$/.test(n.musicbrainz)) links.push(el('a', { href: 'https://musicbrainz.org/genre/' + n.musicbrainz, textContent: 'MusicBrainz' }));
  $('sources').replaceChildren(...links.flatMap((a, i) => i ? [' · ', a] : ['See it on ', a]));
  const names = key => n[key].slice(0, 6).map(k => graph.nodes[k.to].name).join(', ') || 'nothing recorded';
  canvas.setAttribute('aria-label', `3D map centred on ${n.name}. Came from: ${names('parents')}. Led to: ${names('kids')}. The side panel lists the same links.`);
}

function show(id) {
  view = layout(graph, id, amount);
  hover = null;
  fillPanel();
  fillSound();
  $('panel').scrollTop = 0;
  fillSong(picked);
  picked = true;
  grow = still.matches ? 1 : 0;
  if (still.matches) draw(); else animate();
}
const open = id => { location.hash = graph.nodes[id].slug; };
function route() {
  let slug = '';
  try { slug = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed link */ }
  show(graph.bySlug.get(slug) ?? graph.bySlug.get('cloud-rap') ?? 0);
}

/* ---------- search ---------- */
let found = [], active = 0;
function closeSearch() { $('results').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').removeAttribute('aria-activedescendant'); }
function pick(id) { $('q').value = ''; closeSearch(); open(id); }
function renderSearch() {
  if (!$('q').value.trim()) return closeSearch();
  $('results').replaceChildren(...(found.length ? found.map((id, i) => {
    const n = graph.nodes[id], li = el('li', { id: 'r' + i, role: 'option' }, n.name, el('span', { textContent: n.when }));
    li.setAttribute('aria-selected', i === active);
    li.onpointerdown = e => { e.preventDefault(); pick(id); };
    return li;
  }) : [el('li', { textContent: 'No genre by that name' })]));
  $('results').hidden = false;
  $('q').setAttribute('aria-expanded', 'true');
  if (found.length) { $('q').setAttribute('aria-activedescendant', 'r' + active); $('r' + active).scrollIntoView({ block: 'nearest' }); }
  else $('q').removeAttribute('aria-activedescendant');
}

/* ---------- events ---------- */
function under(e) {
  const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
  return hits.filter(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h).sort((a, b) => b.z - a.z)[0]?.id ?? null;
}
function listen() {
  canvas.onpointerdown = e => { drag = { x: e.clientX, angle, id: under(e), moved: false }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (drag) {
      if (!drag.moved && Math.abs(e.clientX - drag.x) > 5) { drag.moved = true; hover = null; setSpin(false); canvas.style.cursor = 'grabbing'; }
      if (drag.moved) turn(drag.angle + (e.clientX - drag.x) * .5);
      return;
    }
    const id = under(e);
    if (id !== hover) { hover = id; canvas.style.cursor = id !== null && id !== view.focus ? 'pointer' : 'grab'; draw(); }
  };
  canvas.onpointerup = () => { const d = drag; drag = null; canvas.style.cursor = 'grab'; if (d && !d.moved && d.id !== null) open(d.id); };
  canvas.onpointercancel = () => { drag = null; canvas.style.cursor = 'grab'; };
  canvas.onpointerleave = () => { if (hover !== null && !drag) { hover = null; draw(); } };
  $('helix').onclick = () => setView('helix');
  $('tree').onclick = () => setView('tree');
  $('spin').onclick = () => setSpin(!spinning);
  $('rot').oninput = e => { const to = +e.target.value; setSpin(false); turn(to); };
  $('amount').oninput = e => { amount = +e.target.value; view = layout(graph, view.focus, amount); fillPanel(); draw(); };
  $('random').onclick = () => { const pool = graph.nodes.filter(n => n.parents.length && n.i !== view.focus); open(pool[Math.floor(Math.random() * pool.length)].i); };
  $('q').oninput = () => { found = search(graph, $('q').value); active = 0; renderSearch(); };
  $('q').onblur = closeSearch;
  $('q').onfocus = () => { if ($('q').value) renderSearch(); };
  $('q').onkeydown = e => {
    if (e.key === 'Escape') closeSearch();
    else if (e.key === 'Enter' && found.length && $('q').value.trim()) pick(found[active]);
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && found.length) { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; renderSearch(); }
  };
  addEventListener('hashchange', route);
  new ResizeObserver(draw).observe(canvas);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); draw(); });
}

try {
  const res = await fetch('../data/genres.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  graph = buildGraph(await res.json());
  readColors();
  if (store.get('view') === 'tree') helix = 0;
  listen();
  route();
  setView(store.get('view') === 'tree' ? 'tree' : 'helix');
  setSpin(spinning);
} catch (err) {
  console.error(err);
  $('name').textContent = 'The map did not load';
  $('desc').textContent = 'The genre data could not be read. Check your connection and reload the page.';
}
