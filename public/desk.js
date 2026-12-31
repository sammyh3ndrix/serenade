// The sound of one instrument (its knobs, presets and effects), and the mixer that sets them all side by side.
import { ALL, EFFECTS, PRESETS, at, kindOf, knobsOf, turned, without } from './devices.js';
import { el, hue } from './dom.js';
import { knob } from './knob.js';

const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className }), DESK = new Set(['vo', 'pa', 'mu']);
/** target: { name, color, voice, taped, set } or the whole mix with voice null. turn(set) is heard at once, done(set, redraw) is kept. */
export function devicePanel(target, { turn, done }) {
  const { voice, taped } = target; let set = { ...target.set }; const dial = ([key, ...def], small) => knob(def, at(set, key), { small, turn: v => { set = turned(set, key, v); turn(set); }, done: v => { set = turned(set, key, v); done(set); } });
  const free = Object.keys(EFFECTS).filter(k => !at(set, k) && (voice || k !== 'pm' && k !== 'wb')), add = el('select', {}, el('option', { value: '', textContent: 'Add an effect' }), ...free.map(k => el('option', { value: k, textContent: EFFECTS[k][0] }))); add.setAttribute('aria-label', 'Add an effect'); add.onchange = () => { if (add.value) done(turned(set, add.value, 1), true); };
  const own = voice ? PRESETS[kindOf(voice)] : null, bare = s => JSON.stringify(Object.entries(s).filter(([k]) => !DESK.has(k)).sort()), keep = () => Object.fromEntries(Object.entries(set).filter(([k]) => DESK.has(k)));
  const preset = own && el('select', {}, el('option', { value: '', textContent: 'Your own' }), ...Object.keys(own).map(n => el('option', { value: n, textContent: n, selected: bare(own[n]) === bare(set) }))); if (preset) { preset.setAttribute('aria-label', 'Preset'); preset.onchange = () => { if (preset.value) done({ ...keep(), ...own[preset.value] }, true); }; }
  const units = Object.keys(EFFECTS).filter(k => at(set, k)).map(k => { const [name, knobs] = EFFECTS[k], off = button('Remove', () => done(without(set, k), true), 'off'); off.setAttribute('aria-label', `Remove ${name}`); return el('div', { className: 'unit' }, el('div', { className: 'plate' }, el('b', { textContent: name }), off), el('div', { className: 'dials' }, ...Object.entries(knobs).map(([key, def]) => dial([key, ...def], true)))); });
  return hue(el('div', { className: 'device' }, el('div', { className: 'unit main' }, el('div', { className: 'plate' }, el('b', { textContent: voice ? `${kindOf(voice)} sound` : 'Master' }), preset ?? ''), el('div', { className: 'dials' }, ...(voice ? knobsOf(voice, taped) : [['vo', ...ALL.get('vo')]]).map(k => dial(k)))), ...units, free.length ? el('div', { className: 'unit empty' }, add) : ''), target.color);
}

/** strips: [{ name, color, set, solo }], the last one is the whole mix. */
export function createMixer({ turn, done, pick, solo }) {
  const box = el('div', { className: 'mixer' }); let meters = [], tops = [];
  function draw(strips, picked) {
    meters = []; box.replaceChildren(...strips.map((s, i) => {
      const whole = i === strips.length - 1; let set = { ...s.set }; const [, lo, hi, start, read] = ALL.get('vo'), fader = el('input', { type: 'range', min: lo, max: hi, step: 1, value: at(set, 'vo'), className: 'fader' }), said = el('output', { textContent: read(at(set, 'vo')) }), meter = el('i'), M = button('M', () => done(i, turned(set, 'mu', at(set, 'mu') ? 0 : 1), true)), S = button('S', () => solo(i)); meters.push(meter);
      fader.setAttribute('aria-label', `${s.name} volume`); fader.setAttribute('aria-valuetext', read(at(set, 'vo'))); fader.oninput = () => { set = turned(set, 'vo', +fader.value); said.textContent = read(+fader.value); fader.setAttribute('aria-valuetext', read(+fader.value)); turn(i, set); }; fader.onchange = () => done(i, set); fader.ondblclick = () => { fader.value = start; fader.oninput(); done(i, set); };
      M.setAttribute('aria-pressed', !!at(set, 'mu')); M.setAttribute('aria-label', `Mute ${s.name}`); S.setAttribute('aria-pressed', s.solo); S.setAttribute('aria-label', `Solo ${s.name}`); M.className = 'ms mute'; S.className = 'ms solo'; const name = button(s.name, () => pick(i), 'called'); if (picked === i) name.setAttribute('aria-current', 'true');
      const fx = Object.keys(EFFECTS).filter(k => at(set, k)); return hue(el('div', { className: 'strip' + (picked === i ? ' picked' : '') + (whole ? ' whole' : '') }, el('div', { className: 'slots' }, ...fx.map(k => button(EFFECTS[k][0], () => pick(i)))), whole ? el('span', { className: 'gap' }) : knob(ALL.get('pa'), at(set, 'pa'), { small: true, turn: v => { set = turned(set, 'pa', v); turn(i, set); }, done: v => done(i, turned(set, 'pa', v)) }), el('div', { className: 'throw' }, fader, el('span', { className: 'meter' }, meter)), said, whole ? el('span', { className: 'gap2' }) : el('div', { className: 'pair' }, M, S), name), s.color);
    })); tops = strips.map(() => 0);
  }
  return { box, draw, /** Moves the meters: { tracks, master } from studio.js, or null when it's quiet. */ level(now) { meters.forEach((m, i) => { const v = now ? i === meters.length - 1 ? now.master : now.tracks[i] ?? 0 : 0, db = Math.max(0, Math.min(1, (20 * Math.log10(v + 1e-5) + 48) / 48)); tops[i] = Math.max(db, tops[i] - .025); m.style.clipPath = `inset(${(100 - tops[i] * 100).toFixed(1)}% 0 0 0)`; m.classList.toggle('hot', v >= .98); }); } };
}
