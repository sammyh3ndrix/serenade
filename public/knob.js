// A knob: drag it up or down, scroll over it, or use the arrow keys. Double-click puts it back where it started.
import { el, svg } from './dom.js';

const LOW = -135, SWEEP = 270, spot = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [24 + Math.cos(a) * r, 24 + Math.sin(a) * r]; };
const arc = (from, to, r = 19) => { if (Math.abs(to - from) < .5) return ''; const [a, b] = from < to ? [from, to] : [to, from], [x0, y0] = spot(a, r), [x1, y1] = spot(b, r); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };

/** def: [name, lowest, highest, where it starts, how it reads]. turn(v) runs while it moves, done(v) once it is let go. */
export function knob([name, lo, hi, start, read], value, { turn = () => {}, done = () => {}, small = false } = {}) {
  let v = value, held = null, later = 0; const lit = svg('path', { class: 'lit' }), hand = svg('line', { class: 'hand', x1: 24, y1: 9.5, x2: 24, y2: 16 }), said = el('output'), deg = x => LOW + (x - lo) / (hi - lo) * SWEEP, zero = lo < 0 && hi > 0 ? 0 : lo;
  const dial = el('div', { className: 'dial', tabIndex: 0 }, svg('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, svg('path', { class: 'way', d: arc(LOW, LOW + SWEEP) }), lit, svg('circle', { class: 'cap', cx: 24, cy: 24, r: 14 }), hand)), box = el('div', { className: 'knob' + (small ? ' small' : '') }, dial, el('span', { textContent: name }), said);
  dial.setAttribute('role', 'slider'); dial.setAttribute('aria-label', name); dial.setAttribute('aria-valuemin', lo); dial.setAttribute('aria-valuemax', hi); dial.title = `${name}. Drag up or down, double-click to put it back.`;
  const draw = () => { lit.setAttribute('d', arc(deg(zero), deg(v))); hand.setAttribute('transform', `rotate(${deg(v)} 24 24)`); said.textContent = read(v); dial.setAttribute('aria-valuenow', v); dial.setAttribute('aria-valuetext', read(v)); };
  const to = (x, end = false) => { x = Math.round(Math.max(lo, Math.min(hi, x))); if (x !== v) { v = x; draw(); turn(v); } if (end) done(v); };
  dial.onpointerdown = e => { if (e.button) return; dial.setPointerCapture(e.pointerId); held = { y: e.clientY, x: e.clientX, from: v, moved: false }; box.classList.add('held'); };
  dial.onpointermove = e => { if (!held) return; const d = held.y - e.clientY + (e.clientX - held.x) * .5; if (Math.abs(d) > 2) held.moved = true; if (held.moved) to(held.from + d / (e.shiftKey ? 700 : 170) * (hi - lo)); };
  dial.onpointerup = dial.onpointercancel = () => { if (held?.moved) done(v); held = null; box.classList.remove('held'); };
  dial.ondblclick = () => to(start, true);
  dial.addEventListener('wheel', e => { if (document.activeElement !== dial && !box.matches(':hover')) return; e.preventDefault(); to(v - Math.sign(e.deltaY) * Math.max(1, (hi - lo) / 50)); clearTimeout(later); later = setTimeout(() => done(v), 350); }, { passive: false });
  dial.onkeydown = e => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (by) { e.preventDefault(); to(v + by * Math.max(1, Math.round((hi - lo) / 100)), true); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); to(e.key === 'Home' ? lo : hi, true); } };
  box.set = x => { v = x; draw(); }; draw(); return box;
}
