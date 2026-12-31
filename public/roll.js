// The piano roll and the strength lane under it. Both draw on a canvas and line up with the grid above.
import { isPitched } from './band.js';
import { noteName, notesIn, stepsOf } from './beatbook.js';
import { el } from './dom.js';

const ROW = 17, ROWS = 36, INK = '#05060f';
const canvasOf = (box, w, h) => { const c = box.querySelector('canvas'), d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px'; } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return x; };

/** get(): { part, per, total, color, scale: pitch classes that fit, base: the lowest note, cell: width of a step }. change(edit, first) changes the part, first is false while one stroke goes on. hear(step) plays it. long(): how long a new note is. */
export function createRoll({ get, change, hear, long, sized }) {
  const canvas = el('canvas', { tabIndex: 0 }), keys = el('div', { className: 'ivory' }), box = el('div', { className: 'roll' }, keys, canvas); canvas.setAttribute('role', 'application'); let now = -1, held = null, cursor = null, over = null, placed = null;
  const y = n => (ROWS - 1 - n) * ROW, spot = e => { const r = canvas.getBoundingClientRect(), { total, cell } = get(), x = (e.clientX - r.x) / cell; return { x: Math.max(0, Math.min(total - .01, x)), step: Math.max(0, Math.min(total - 1, Math.floor(x))), n: Math.max(0, Math.min(35, ROWS - 1 - Math.floor((e.clientY - r.y) / ROW))) }; };
  const under = p => notesIn(get().part.steps, get().part.vel).find(k => k.n === p.n && p.x >= k.at && p.x < k.at + k.long);
  function draw() {
    const { part, per, total, color, scale, base, cell } = get(); if (!isPitched(part.voice)) return; const w = cell * total, h = ROW * ROWS, x = canvasOf(box, w, h);
    for (let n = 0; n < ROWS; n++) { const pc = (base + n) % 12; x.fillStyle = scale.includes(pc) ? pc === scale[0] ? '#141a38' : '#0e1228' : '#080a18'; x.fillRect(0, y(n), w, ROW - 1); }
    for (let i = 0; i <= total; i++) { x.fillStyle = i % (per * 4) === 0 ? '#dfe7ff55' : i % per === 0 ? '#dfe7ff26' : '#dfe7ff0d'; x.fillRect(Math.round(i * cell), 0, 1, h); }
    if (now >= 0) { x.fillStyle = '#ffffff12'; x.fillRect(now * cell, 0, cell, h); }
    for (const k of notesIn(part.steps, part.vel)) { const left = k.at * cell + 1.5, wide = k.long * cell - 2.5, live = now >= k.at && now < k.at + k.long; x.globalAlpha = .5 + (k.v || 7) / 18; x.fillStyle = live ? '#fff' : color; x.beginPath(); x.roundRect(left, y(k.n) + 1, wide, ROW - 3, [2, 5, 2, 5]); x.fill(); x.globalAlpha = 1; if (wide > 34) { x.fillStyle = INK; x.font = '600 11px "Instrument Sans", sans-serif'; x.textBaseline = 'middle'; x.fillText(noteName(part, k.n), left + 6, y(k.n) + ROW / 2); } }
    if (cursor && document.activeElement === canvas) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(cursor.step * cell + 1, y(cursor.n) + 1, cell - 2, ROW - 3); }
  }
  function lay() {
    const { part, scale, base } = get(); canvas.setAttribute('aria-label', `Notes for ${part.label}. Arrow keys move, space adds or takes out a note, shift and an arrow makes it longer or shorter.`);
    keys.replaceChildren(...Array.from({ length: ROWS }, (_, k) => { const n = ROWS - 1 - k, name = noteName(part, n), row = el('span', { className: (/#/.test(name) ? 'black' : '') + (scale.includes((base + n) % 12) ? ' fits' : ''), textContent: name }); return row; }));
    draw(); if (placed !== part.voice + part.label) { placed = part.voice + part.label; const all = notesIn(part.steps), mid = all.length ? (Math.min(...all.map(k => k.n)) + Math.max(...all.map(k => k.n))) / 2 : 16; requestAnimationFrame(() => { box.scrollTop = y(mid) - box.clientHeight / 2; }); }
  }
  const put = (notes, first) => change(p => Object.assign(p, stepsOf(notes, p.steps.length)), first);
  canvas.addEventListener('pointerdown', e => {
    if (e.button === 2) return; const p = spot(e), { part, cell } = get(), all = notesIn(part.steps, part.vel), hit = under(p); cursor = null;
    if (e.pointerType === 'touch') { held = { wait: true, x: e.clientX, y: e.clientY, p, hit }; return; }
    canvas.setPointerCapture(e.pointerId); if (hit) { const edge = (hit.at + hit.long - p.x) * cell < Math.min(9, cell * .4); held = { rest: all.filter(k => k.at !== hit.at), note: hit, from: p, edge, moved: false, begun: false }; } else { const note = { at: p.step, n: p.n, long: long(), v: 0 }; held = { rest: all, note, from: p, edge: true, fresh: true, begun: true }; put([...all, note], true); hear(p.step); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!held) { const p = spot(e), hit = e.pointerType === 'mouse' && under(p); canvas.style.cursor = !hit ? 'crosshair' : (hit.at + hit.long - p.x) * get().cell < Math.min(9, get().cell * .4) ? 'ew-resize' : 'grab'; return; }
    if (held.wait) return; const p = spot(e), { total } = get(), { note, from } = held; let next;
    if (held.edge) { if (held.fresh && p.step === from.step) return; next = { ...note, long: Math.max(1, Math.min(total - note.at, p.step - note.at + 1)) }; } else next = { ...note, at: Math.max(0, Math.min(total - 1, note.at + p.step - from.step)), n: p.n };
    const key = `${next.at},${next.n},${next.long}`; if (key === held.last || !held.last && next.at === note.at && next.n === note.n && next.long === note.long) return; const sound = next.n !== (held.n ?? note.n); held.last = key; held.n = next.n; held.moved = true; put([...held.rest, next], !held.begun); held.begun = true; if (sound) hear(next.at);
  });
  const drop = e => { const h = held; held = null; if (!h || e.type === 'pointercancel') return; if (h.wait) { if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 9) { const all = notesIn(get().part.steps, get().part.vel); if (h.hit) put(all.filter(k => k.at !== h.hit.at), true); else { put([...all, { at: h.p.step, n: h.p.n, long: long(), v: 0 }], true); hear(h.p.step); } } return; } if (!h.moved && !h.fresh) put(h.rest, true); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop); canvas.addEventListener('contextmenu', e => { e.preventDefault(); const hit = under(spot(e)); if (hit) put(notesIn(get().part.steps, get().part.vel).filter(k => k.at !== hit.at), true); });
  canvas.addEventListener('keydown', e => {
    const { part, total } = get(), all = notesIn(part.steps, part.vel); cursor ??= { step: all[0]?.at ?? 0, n: all[0]?.n ?? 16 }; const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], here = all.find(k => k.n === cursor.n && cursor.step >= k.at && cursor.step < k.at + k.long);
    if (by && e.shiftKey && here && by[0]) { e.preventDefault(); put(all.map(k => k === here ? { ...k, long: Math.max(1, Math.min(total - k.at, k.long + by[0])) } : k), true); } else if (by) { e.preventDefault(); cursor = { step: Math.max(0, Math.min(total - 1, cursor.step + by[0])), n: Math.max(0, Math.min(35, cursor.n + by[1])) }; box.scrollTop = Math.max(0, Math.min(y(cursor.n) - 20, Math.max(box.scrollTop, y(cursor.n) + ROW + 20 - box.clientHeight))); draw(); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); if (here) put(all.filter(k => k !== here), true); else if (e.key === ' ' || e.key === 'Enter') { put([...all, { at: cursor.step, n: cursor.n, long: long(), v: 0 }], true); hear(cursor.step); } }
  });
  canvas.onfocus = canvas.onblur = draw; box.addEventListener('scroll', () => sized?.(box)); return { box, draw, lay, light(n) { if (n !== now) { now = n; draw(); } } };
}

/** How hard each hit lands, as bars to drag. */
export function createLane({ get, change, hear, sized }) {
  const canvas = el('canvas', { tabIndex: 0 }), box = el('div', { className: 'lanebox' }, canvas), H = 74; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', 'How hard each hit lands. Left and right pick a hit, up and down change it.'); let now = -1, held = null, at = -1;
  const usual = c => c === '-' ? 4 : 7, struck = c => c !== '.' && c !== '_';
  function draw() {
    const { part, per, total, color, cell } = get(), w = cell * total, x = canvasOf(box, w, H); for (let i = 0; i < total; i++) { if (Math.floor(i / per) % 2 === 0) { x.fillStyle = '#0e1228'; x.fillRect(i * cell, 0, cell, H); } const c = part.steps[i]; if (!struck(c)) continue; const own = +(part.vel[i] ?? 0), v = own || usual(c), h = v / 9 * (H - 8), wide = Math.min(cell - 3, 18); x.fillStyle = i === now ? '#fff' : color; x.globalAlpha = own ? 1 : .5; x.fillRect(i * cell + (cell - wide) / 2, H - h, wide, h); x.globalAlpha = 1; if (i === at && document.activeElement === canvas) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(i * cell + (cell - wide) / 2 - 2, H - h - 1, wide + 4, h); } }
  }
  const put = (i, v, first) => change(p => { const vel = [...(p.vel || '0'.repeat(p.steps.length))]; vel[i] = String(v); p.vel = /[1-9]/.test(vel.join('')) ? vel.join('') : ''; }, first);
  const reach = e => { const r = canvas.getBoundingClientRect(), { part, total, cell } = get(), i = Math.max(0, Math.min(total - 1, Math.floor((e.clientX - r.x) / cell))), v = Math.max(1, Math.min(9, Math.round((1 - (e.clientY - r.y - 4) / (H - 8)) * 9))); if (struck(part.steps[i]) && +(part.vel[i] ?? 0) !== v) { put(i, v, !held.begun); held.begun = true; } };
  canvas.onpointerdown = e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); held = {}; reach(e); }; canvas.onpointermove = e => { if (held) reach(e); }; canvas.onpointerup = canvas.onpointercancel = () => { held = null; };
  canvas.onkeydown = e => { const { part, total } = get(), next = d => { let i = at; do i += d; while (i >= 0 && i < total && !struck(part.steps[i])); return i >= 0 && i < total ? i : at; }; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); at = next(e.key === 'ArrowRight' ? 1 : -1); draw(); } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && at >= 0) { e.preventDefault(); put(at, Math.max(1, Math.min(9, (+(part.vel[at] ?? 0) || usual(part.steps[at])) + (e.key === 'ArrowUp' ? 1 : -1))), true); hear(at); } };
  canvas.onfocus = canvas.onblur = draw; box.addEventListener('scroll', () => sized?.(box)); return { box, draw, light(n) { if (n !== now) { now = n; draw(); } } };
}
