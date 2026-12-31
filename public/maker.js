// The beat maker: any genre's beat, opened up so every hit and note can be changed. The address always holds the whole beat.
import { arrange } from './arrange.js';
import { HITS, KIT, BAND, LONGEST, MOST_PARTS, TEMPO, colorsOf, copyOf, grooveOf, loopOf, noteName, readBeat, scaleOf, setNote, keyOf, wav, writeBeat } from './beatbook.js';
import { isPitched, lowest } from './band.js';
import { alike, el, hue, store } from './dom.js';
import { GROOVES } from './grooves.js';
import { mutate } from './mutate.js';
import { tidy } from './splice.js';
import { playBeat, renderBeat, stopBeat, taste } from './studio.js';
import { EFFECTS } from './voice.js';
import { findSong, saveSong, bare } from './takes.js';

const read = () => { try { const v = JSON.parse(store.get('beats') ?? '[]'); return Array.isArray(v) ? v.filter(b => typeof b === 'string' && readBeat(b)) : []; } catch { return []; } };
/** Beats saved on this device, newest first: [{ link, name, colors }]. */
export const savedBeats = () => read().map(link => { const b = readBeat(link); return { link, name: b.name || `${GROOVES.get(b.source).name} beat`, colors: colorsOf(b) }; });

export function createMaker() {
  let beat = null, colors = [], live = null, picked = 0, tool = 'x', long = 0, past = [], playing = false, rows = [], solo = null, kept = null, hand = null, booth = null, song = null, looked = 0;
  const b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
  const name = el('input', { type: 'text', className: 'big', placeholder: 'Name your beat', maxLength: 40, autocomplete: 'off', spellcheck: false }), lead = el('p', { className: 'lead' }); name.setAttribute('aria-label', 'Name your beat');
  const play = b('Play', () => playing ? stopBeat() : start(), 'mutate'), record = b('Record', takeBooth), reach = b('Hand control', takeHand), undo = b('Undo', back), save = b('Save', keep), copy = b('Copy link', share), down = b('Download', download), like = b('Make one like a song', () => { if (playing) stopBeat(); alike(); }), change = b('Mutate', () => { const g = mutate(grooveOf(beat), 1 + Math.floor(Math.random() * 4e9)); edit(() => { const c = copyOf(g); if (c.parts[0].steps.length <= LONGEST) beat = { ...beat, bpm: c.bpm, parts: c.parts.map((p, i) => ({ ...p, loud: beat.parts[i]?.loud ?? 5 })) }; }, true); });
  const speed = el('input', { type: 'range', min: TEMPO[0], max: TEMPO[1], step: 1 }), bpm = el('output'), swing = el('input', { type: 'checkbox' }); speed.setAttribute('aria-label', 'Tempo');
  const grid = el('div', { className: 'grid' }), side = el('section', { className: 'bench' }), said = el('p', { className: 'hide', role: 'status' });
  const page = el('section', { id: 'maker' }, name, lead, el('div', { className: 'under' }, el('div', { className: 'strain left' }, play, record, reach, change, undo, save, copy, down, like), el('label', { className: 'tempo' }, speed, bpm), el('label', { className: 'auto' }, swing, 'Swing')), grid, side, said); page.setAttribute('aria-label', 'Beat maker'); document.querySelector('main').before(page);

  /* ---------- changing it ---------- */
  /** Every change goes through here, so it can be undone, is in the address, and is heard straight away. whole: the parts or timing changed, not just what they play. */
  function edit(change, whole = false, same = false) {
    const was = writeBeat(beat); beat = { ...beat, parts: beat.parts.map(p => ({ ...p })) }; change(); if (writeBeat(beat) === was) return; if (!same) past.push(was); if (past.length > 100) past.shift(); refresh(whole);
  }
  function refresh(whole) {
    history.replaceState(history.state, '', '#' + writeBeat(beat)); undo.disabled = !past.length; speed.value = beat.bpm; bpm.textContent = `${beat.bpm} BPM`; swing.checked = beat.swing; hand?.tune(); if (kept !== null && kept !== writeBeat(beat)) save.textContent = 'Save changes';
    follow(whole); if (whole) { picked = Math.min(picked, beat.parts.length - 1); draw(); if (playing) start(); return; }
    paintRows(); if (live) { const next = loopOf(beat); next.tracks.forEach((t, i) => { live.tracks[i].clips = t.clips; }); }
  }
  function back() { const was = past.pop(); if (!was) return; const old = beat; beat = readBeat(was); beat.name = old.name; refresh(beat.parts.length !== old.parts.length || beat.bpm !== old.bpm || beat.swing !== old.swing || beat.parts[0].steps.length !== old.parts[0].steps.length || beat.parts.some((p, i) => p.voice !== old.parts[i].voice || p.loud !== old.parts[i].loud || p.shift !== old.parts[i].shift)); }
  function start() { live = loopOf(beat); playing = playBeat(live, { length: beat.parts[0].steps.length, onStep: light, onStop: () => { playing = false; live = null; light(-1); play.textContent = 'Play'; }, plays: i => solo === null ? !hand || hand.plays(i) : i === solo, snap: () => hand?.on && solo === null ? onBeat() : 0 }); play.textContent = playing ? 'Stop' : 'No sound here'; }
  /* ---------- recording over it ---------- */
  const count = n => { record.textContent = n && (!booth || booth.box.hidden) ? n === 1 ? '1 take' : `${n} takes` : 'Record'; };
  /** Takes belong to the beat they were sung over, so when that beat changes they come along, and it is saved as it goes. */
  let later = 0; function follow(whole) { const open = booth && !booth.box.hidden, mine = open ? booth.song : song; if (mine?.order.length) { mine.link = bare(writeBeat(beat)); clearTimeout(later); later = setTimeout(() => { saveSong(mine).catch(console.error); keep(); }, 400); } if (open) booth.changed(whole); }
  async function takeBooth() {
    if (booth && !booth.box.hidden) return booth.close(); record.disabled = true; if (playing) stopBeat(); const mine = looked;
    try { const { createBooth } = await import('./booth.js'); if (mine !== looked) return; if (!booth) { booth = createBooth({ beat: () => beat, hand: takeHand, handOn: () => !!hand?.on, onvoice: v => { v?.fit(keyOf(beat), beat.bpm); hand?.lend(v); }, ontakes: n => { if (n) keep(); }, onstop: () => { song = booth.song?.order.length ? booth.song : null; record.setAttribute('aria-pressed', 'false'); count(song?.order.length); } }); grid.before(booth.box); } record.setAttribute('aria-pressed', 'true'); await booth.start(song, beat.fx); count(0); } catch (err) { console.error(err); record.textContent = 'Recording didn’t load'; setTimeout(() => count(song?.order.length), 2500); } finally { record.disabled = false; }
  }
  let lit = -1; function light(n) { if (n === lit) return; for (const r of rows) { r.cells[lit]?.classList.remove('now'); r.cells[n]?.classList.add('now'); } lit = n; if (hand?.on && n >= 0) hand.pulse(beat.parts.flatMap((p, i) => p.steps[n] === '.' || p.steps[n] === '_' ? [] : [i])); }
  /** Layers come and go on the beat. When the beat is slow that would feel late, so then it is every half beat. */
  const onBeat = () => 60 / beat.bpm > .5 && beat.per % 2 === 0 ? beat.per / 2 : beat.per;
  const dim = () => rows.forEach((r, i) => r.row.classList.toggle('off', !!hand && !hand.plays(i)));
  /** The camera and its tracker are only loaded once someone asks for them. */
  async function takeHand() {
    if (hand && !hand.box.hidden) return hand.stop(); reach.disabled = true;
    try { const { createHand } = await import('./handstage.js'); if (!hand) { hand = createHand({ parts: () => beat.parts, colors: () => colors, notes: () => keyOf(beat), bpm: () => beat.bpm, suits: () => beat.fx ?? [], onready: beats => { if (beats && !playing) start(); }, onchange: dim, onstop: () => { reach.setAttribute('aria-pressed', 'false'); } }); grid.before(hand.box); } reach.setAttribute('aria-pressed', 'true'); hand.start(); if (booth?.voice) hand.lend(booth.voice); } catch (err) { console.error(err); reach.textContent = 'Hand control didn’t load'; setTimeout(() => { reach.textContent = 'Hand control'; }, 2500); } reach.disabled = false;
  }
  const hear = (i, step) => { if (!playing) taste(loopOf(beat), i, step); };

  /* ---------- the grid: one line for each part, a rung for each hit ---------- */
  function draw() {
    colors = colorsOf(beat); const total = beat.parts[0].steps.length; grid.style.setProperty('--n', total); lit = -1; grid.classList.toggle('long', total > 32);
    rows = beat.parts.map((p, i) => {
      const cells = Array.from({ length: total }, (_, n) => el('i', { className: n % beat.per === 0 ? 'on-beat' : '' })), line = el('div', { className: 'notesrow', tabIndex: 0 }, ...cells), title = el('button', { type: 'button', className: 'part', onclick: () => { picked = i; draw(); } }, p.label);
      line.setAttribute('role', 'group'); line.setAttribute('aria-label', `${p.label}, ${total} steps. Arrow keys move, space changes a step.`); if (i === picked) title.setAttribute('aria-current', 'true'); brush(line, cells, i); return { row: hue(el('div', { className: 'track-row' + (i === picked ? ' picked' : '') + (isPitched(p.voice) ? ' tuned' : '') }, title, line), colors[i]), cells };
    });
    grid.replaceChildren(...rows.map(r => r.row), el('div', { className: 'strain left' }, ...(beat.parts.length < MOST_PARTS ? [adder()] : []), total * 2 <= LONGEST ? b('Make it twice as long', () => edit(() => beat.parts.forEach(p => { p.steps += p.steps; }), true)) : '', total >= beat.per * 4 && total % 2 === 0 ? b('Cut it in half', () => edit(() => beat.parts.forEach(p => { p.steps = p.steps.slice(0, total / 2); }), true)) : '')); bench(); paintRows(); hand?.lay(); dim();
  }
  function paintRows() {
    rows.forEach((r, i) => {
      const p = beat.parts[i], tuned = isPitched(p.voice), notes = tuned ? [...p.steps].filter(c => /[0-9a-z]/.test(c)).map(c => parseInt(c, 36)) : [], lo = Math.min(...notes), hi = Math.max(...notes); let height = 0;
      [...p.steps].forEach((c, n) => { const cell = r.cells[n]; cell.dataset.c = c === '.' ? '' : c === '_' ? 'held' : tuned ? 'note' : c; if (tuned && /[0-9a-z]/.test(c)) height = hi > lo ? (parseInt(c, 36) - lo) / (hi - lo) : .5; cell.style.setProperty('--h', height.toFixed(2)); });
    }); if (roll) roll();
  }
  /** Drawing across a line: the first step touched decides whether this stroke puts hits in or takes them out. */
  function brush(line, cells, i) {
    let stroke = null, at = 0; const tuned = isPitched(beat.parts[i].voice), step = e => { const box = line.getBoundingClientRect(); return Math.max(0, Math.min(cells.length - 1, Math.floor((e.clientX - box.x) / box.width * cells.length))); };
    const put = n => { const s = beat.parts[i].steps, c = stroke.with; if (s[n] !== c) { edit(() => { beat.parts[i].steps = s.slice(0, n) + c + s.slice(n + 1); }, false, stroke.begun); stroke.begun = true; if (c !== '.') hear(i, n); } };
    line.addEventListener('pointerdown', e => { if (e.button) return; if (picked !== i) { picked = i; for (const [k, r] of rows.entries()) { r.row.classList.toggle('picked', k === i); r.row.firstChild.toggleAttribute('aria-current', k === i); } bench(); } if (tuned) return; const n = step(e); stroke = { with: beat.parts[i].steps[n] === tool ? '.' : tool, id: e.pointerId, last: n, x: e.clientX, y: e.clientY, wait: e.pointerType === 'touch' }; if (!stroke.wait) { line.setPointerCapture(e.pointerId); put(n); } });
    line.addEventListener('pointermove', e => { if (stroke?.id !== e.pointerId || stroke.wait) return; const n = step(e); for (let k = Math.min(n, stroke.last); k <= Math.max(n, stroke.last); k++) if (k !== stroke.last) put(k); stroke.last = n; });
    line.addEventListener('pointerup', e => { if (stroke?.wait && Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) < 9) put(stroke.last); stroke = null; }); line.addEventListener('pointercancel', () => { stroke = null; });
    line.onkeydown = e => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); cells[at].classList.remove('cursor'); at = (at + by + cells.length) % cells.length; cells[at].classList.add('cursor'); said.textContent = `Step ${at + 1}, ${beat.parts[i].steps[at] === '.' ? 'empty' : HITS[beat.parts[i].steps[at]] ?? 'note'}`; return; }
      if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); const s = beat.parts[i].steps; if (tuned) edit(() => { beat.parts[i].steps = s[at] === '.' ? setNote(s, at, scaleOf(beat, i)[4] ?? 12, long || Math.max(1, beat.per / 2)) : setNote(s, at, null); }); else { stroke = { with: s[at] === tool ? '.' : tool }; put(at); stroke = null; } said.textContent = beat.parts[i].steps[at] === '.' ? 'Off' : 'On';
    };
    line.onblur = () => cells[at].classList.remove('cursor');
  }
  function adder() {
    const pick = el('select', {}, el('option', { value: '', textContent: 'Add an instrument' }), ...[['Drums', KIT], ['Instruments', BAND]].map(([label, list]) => el('optgroup', { label }, ...Object.keys(list).map(k => el('option', { value: k, textContent: k }))))); pick.setAttribute('aria-label', 'Add an instrument');
    pick.onchange = () => { const k = pick.value, voice = KIT[k] ?? BAND[k]; if (!voice) return; edit(() => { beat.parts.push({ label: k, voice, shift: 0, chord: '', args: [], loud: 5, steps: '.'.repeat(beat.parts[0].steps.length) }); picked = beat.parts.length - 1; }, true); }; return pick;
  }

  /* ---------- the bench: whatever the picked part needs ---------- */
  let roll = null;
  function bench() {
    const i = picked, p = beat.parts[i], tuned = isPitched(p.voice), list = tuned ? BAND : KIT, now = Object.keys(list).find(k => list[k] === p.voice); roll = null;
    const swap = el('select', {}, ...(now ? [] : [el('option', { textContent: p.label, value: '' })]), ...Object.keys(list).map(k => el('option', { value: k, textContent: k, selected: k === now }))); swap.setAttribute('aria-label', 'Instrument');
    // The tune stays where it was, on the new instrument.
    swap.onchange = () => { const k = swap.value; if (k) edit(() => { const q = beat.parts[i]; if (tuned) q.shift = Math.max(-48, Math.min(48, q.shift + Math.round((lowest(q.voice) - lowest(list[k])) / 12) * 12)); q.voice = list[k]; q.label = k; q.args = []; }, true); };
    const loud = el('input', { type: 'range', min: 0, max: 9, step: 1, value: p.loud }); loud.onchange = () => { edit(() => { beat.parts[i].loud = +loud.value; }); if (playing) start(); };
    const only = b(solo === i ? 'Hear everything' : 'Hear only this', () => { solo = solo === i ? null : i; bench(); if (!playing) start(); }), drop = beat.parts.length > 1 ? b('Remove', () => { solo = null; edit(() => { beat.parts.splice(i, 1); }, true); }) : null, clear = b('Clear', () => edit(() => { beat.parts[i].steps = '.'.repeat(beat.parts[i].steps.length); }));
    const tools = tuned ? [['Short', 1], ['Medium', Math.max(1, Math.round(beat.per / 2))], ['Long', beat.per]].filter(([, n], k, all) => all.findIndex(a => a[1] === n) === k).map(([t, n]) => [t, n, () => { long = n; }, () => (long || Math.max(1, Math.round(beat.per / 2))) === n]) : Object.entries(HITS).map(([c, t]) => [t, c, () => { tool = c; }, () => tool === c]);
    const chips = el('div', { className: 'shelves', role: 'group' }, ...tools.map(([t, , set, on]) => { const x = b(t, () => { set(); for (const [k, y] of [...chips.children].entries()) y.setAttribute('aria-pressed', tools[k][3]()); }); x.setAttribute('aria-pressed', on()); return x; })); chips.setAttribute('aria-label', tuned ? 'Length of new notes' : 'Kind of hit');
    side.replaceChildren(hue(el('div', { className: 'head' }, el('h2', { textContent: p.label }), swap, el('label', { className: 'tempo' }, 'Volume', loud), chips, el('div', { className: 'strain left' }, only, clear, ...(drop ? [drop] : []))), colors[i]), ...(tuned ? [hue(piano(i), colors[i])] : []));
  }
  /** Notes against time. Tap an empty square for a note, tap a note to take it out. Only notes that fit the rest of the beat are offered. */
  function piano(i) {
    const notes = scaleOf(beat, i).reverse(), total = beat.parts[0].steps.length, box = el('div', { className: 'roll', tabIndex: -1 }), cells = new Map(); box.style.setProperty('--n', total);
    for (const n of notes) { const line = el('div', { className: 'keyline' }, el('span', { textContent: noteName(beat.parts[i], n) })); for (let k = 0; k < total; k++) { const c = el('i', { className: k % beat.per === 0 ? 'on-beat' : '' }); c.dataset.at = k; c.dataset.note = n; cells.set(n * 1000 + k, c); line.append(c); } box.append(line); }
    let from = null; box.onpointerdown = e => { from = [e.clientX, e.clientY]; }; box.onclick = e => { const at = e.target.dataset?.at; if (at === undefined || !from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 9) return; const k = +at, n = +e.target.dataset.note, on = !!e.target.dataset.c; edit(() => { beat.parts[i].steps = setNote(beat.parts[i].steps, k, on ? null : n, long || Math.max(1, Math.round(beat.per / 2))); }); if (!on) hear(i, k); };
    roll = () => { let n = null; for (const c of cells.values()) c.dataset.c = ''; [...beat.parts[i].steps].forEach((c, k) => { if (c === '.') n = null; else if (c !== '_') n = parseInt(c, 36); const cell = n === null ? null : cells.get(n * 1000 + k); if (cell) cell.dataset.c = c === '_' ? 'held' : 'note'; }); }; roll(); return box;
  }

  /* ---------- keeping it ---------- */
  function keep() { const link = writeBeat(beat); store.set('beats', JSON.stringify([link, ...read().filter(l => l !== link && l !== kept)].slice(0, 200))); kept = link; save.textContent = 'Saved'; }
  async function share() { try { await navigator.clipboard.writeText(location.href); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy it from the address bar'; } setTimeout(() => { copy.textContent = 'Copy link'; }, 2200); }
  /** The full arrangement, with its build and break, as a file for any music program. */
  async function download() {
    down.disabled = true; down.textContent = 'Making the file'; try { const full = arrange(grooveOf(beat)), sound = await renderBeat({ ...full, tracks: full.tracks.map((t, i) => ({ ...t, gain: t.gain * (beat.parts[i].loud / 5) ** 1.6 })) }), url = URL.createObjectURL(wav(sound)); el('a', { href: url, download: `${(beat.name || 'Serenade beat').replace(/[^\p{L}\p{N} _-]+/gu, '')}.wav` }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000); down.textContent = 'Download'; }
    catch (err) { console.error(err); down.textContent = 'That didn’t work'; setTimeout(() => { down.textContent = 'Download'; }, 2500); } down.disabled = false;
  }
  name.oninput = () => { beat.name = tidy(name.value); history.replaceState(history.state, '', '#' + writeBeat(beat)); if (kept !== null) save.textContent = 'Save changes'; }; name.onkeydown = e => { if (e.key === 'Enter') name.blur(); };
  speed.oninput = () => { bpm.textContent = `${speed.value} BPM`; }; speed.onchange = () => edit(() => { beat.bpm = +speed.value; }, true); swing.onchange = () => edit(() => { beat.swing = swing.checked; }, true);
  return {
    show(next) { beat = next; past = []; picked = 0; solo = null; long = 0; tool = 'x'; const link = writeBeat(beat); kept = read().includes(link) ? link : null; save.textContent = kept ? 'Saved' : 'Save'; name.value = beat.name; speed.value = beat.bpm; bpm.textContent = `${beat.bpm} BPM`; swing.checked = beat.swing; undo.disabled = true; const g = GROOVES.get(beat.source); lead.replaceChildren('Built on ', el('a', { href: '#' + beat.source, textContent: g.name }), '. Tap to add or take out hits, and play it while you work.', beat.fx.length ? ` Made to be recorded with ${new Intl.ListFormat('en').format(beat.fx.map(f => EFFECTS[f][0].toLowerCase()))}.` : ''); draw(); page.scrollTo(0, 0); booth?.close(); song = null; count(0); const mine = ++looked; findSong(link).then(s => { if (mine === looked) { song = s; count(s?.order.length); } }, err => console.warn('No saved takes can be read here:', err)); },
    leave() { looked++; if (playing) stopBeat(); booth?.close(); hand?.stop(); },
  };
}
