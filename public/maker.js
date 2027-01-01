// The beat maker: a small studio. Any genre's beat, opened up: patterns on a grid, notes on a piano roll, a sound panel for every instrument, a mixer, and the whole song as blocks. The address always holds the whole beat.
import { HITS, KIT, BAND, LETTERS, LONGEST, MOST_PARTS, MOST_PATTERNS, TEMPO, addPart, addPattern, blank, blocksOf, canCoarsen, coarser, colorsOf, copyOf, dropPart, dropPattern, finer, grooveOf, keyOf, loopOf, noteName, notesIn, patterns, readBeat, regrid, scaleOf, setNote, songOf, turnTo, wav, writeBeat } from './beatbook.js';
import { isPitched, lowest } from './band.js';
import { ALL, at, turned } from './devices.js';
import { createMixer, devicePanel } from './desk.js';
import { alike, el, hue, small, store } from './dom.js';
import { GROOVES } from './grooves.js';
import { knob } from './knob.js';
import { hush } from './jukebox.js';
import { mutate } from './mutate.js';
import { createLane, createRoll } from './roll.js';
import { createSongView } from './songview.js';
import { tidy } from './splice.js';
import { loudNow, playBeat, renderBeat, stopBeat, taste, tweakBeat } from './studio.js';
import { EFFECTS } from './voice.js';
import { findSong, saveSong, bare } from './takes.js';

const read = () => { try { const v = JSON.parse(store.get('beats') ?? '[]'); return Array.isArray(v) ? v.filter(b => typeof b === 'string' && readBeat(b)) : []; } catch { return []; } };
/** Beats saved on this device, newest first: [{ link, name, colors }]. */
export const savedBeats = () => read().map(link => { const b = readBeat(link); return { link, name: b.name || `${GROOVES.get(b.source).name} beat`, colors: colorsOf(b) }; });
const GRIDS = { 1: '1/4', 2: '1/8', 3: '1/8 triplet', 4: '1/16', 6: '1/16 triplet', 8: '1/32', 12: '1/32 triplet', 16: '1/64' }, CHORDS = [['', 'Single notes'], ['n', 'Minor key chords'], ['d', 'Major key chords'], ['m', 'Minor'], ['M', 'Major'], ['n9', 'Minor key, jazzy'], ['m7', 'Minor 7th'], ['M7', 'Major 7th'], ['7', '7th'], ['5', 'Power'], ['sus', 'Suspended'], ['8', 'Octaves']];

export function createMaker() {
  let beat = null, colors = [], live = null, picked = 0, tool = 'x', long = 0, past = [], future = [], playing = false, whole = false, view = 'beat', rows = [], solos = new Set(), kept = null, hand = null, booth = null, song = null, looked = 0, taps = [], step = -1, cell = 40;
  const b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className }), group = (label, ...of) => { const g = el('div', { className: 'pick', role: 'group' }, ...of); g.setAttribute('aria-label', label); return g; }, press = (x, on) => { x.setAttribute('aria-pressed', !!on); return x; };
  const name = el('input', { type: 'text', className: 'big', placeholder: 'Name your beat', maxLength: 40, autocomplete: 'off', spellcheck: false }), lead = el('p', { className: 'lead' }); name.setAttribute('aria-label', 'Name your beat');
  const play = b('Play', toggle, 'mutate go'), record = b('Record', takeBooth, 'rec'), reach = b('Hand control', takeHand), undo = b('Undo', () => step_(past, future)), redo = b('Redo', () => step_(future, past)), save = b('Save', keep), copy = b('Copy link', share), down = b('Download', download), like = b('Make one like a song', () => { if (playing) stopBeat(); alike(); });
  const fresh = b('Start new', startNew), wipe = b('Clear all', () => { edit(() => beat.parts.forEach(p => { p.steps = '.'.repeat(p.steps.length); p.vel = ''; }), 1); tell(beat.more.length ? `Pattern ${LETTERS[beat.at]} is empty now. Undo brings it back.` : 'Everything is off the grid. Undo brings it back.'); });
  const change = b('Mutate', () => { // With several patterns they all have to stay one length, so it tries until it finds a change that fits.
    for (let tries = 0; tries < 40; tries++) { const c = copyOf(mutate(grooveOf(beat), 1 + Math.floor(Math.random() * 4e9))), fits = c.parts.length === beat.parts.length && c.parts[0].steps.length === beat.parts[0].steps.length && c.per === beat.per; if (!fits && beat.more.length) continue; const next = { ...beat, bpm: c.bpm, per: c.per, parts: c.parts.map((p, i) => ({ ...p, loud: beat.parts[i]?.loud ?? 5, set: beat.parts[i]?.set ?? {}, vel: '' })), song: fits ? beat.song : [] }; if (writeBeat(next) !== writeBeat(beat)) return edit(() => { beat = next; }, 2); } tell('Nothing left to change here. Add a few more hits first.'); });
  const bpm = el('input', { type: 'number', min: TEMPO[0], max: TEMPO[1], step: 1 }), tap = b('Tap', tapTempo), swing = press(b('Swing', () => edit(() => { beat.swing = !beat.swing; }, 2)), false), clock = el('output', { className: 'clock', textContent: '1.1.1' }); bpm.setAttribute('aria-label', 'Tempo in beats per minute');
  const loopIt = b('Pattern', () => setWhole(false)), playAll = b('Song', () => setWhole(true)), tabs = [['beat', 'Beat'], ['song', 'Song'], ['mixer', 'Mixer']].map(([k, t]) => { const x = b(t, () => { view = k; if (!playing && k !== 'mixer') whole = k === 'song'; draw(); }); x.value = k; return x; }), pats = el('div', { className: 'pats' }), frame = el('div', { className: 'frame' }), said = el('p', { className: 'hide', role: 'status' }), note = el('p', { className: 'told', hidden: true }), meter = el('i');
  const bar = el('div', { className: 'bar' }, el('div', { className: 'set main' }, play, record, clock, group('What plays', loopIt, playAll)), el('div', { className: 'set' }, el('label', { className: 'bpm' }, bpm, 'BPM'), tap, swing), el('div', { className: 'set' }, undo, redo, wipe, fresh), el('span', { className: 'meter master' }, meter));
  const grid = el('div', { className: 'grid' }), side = el('section', { className: 'bench' }), page = el('section', { id: 'maker' }, el('div', { className: 'top' }, el('div', {}, name, lead), el('div', { className: 'strain left' }, save, copy, down, reach, change, like)), bar, el('div', { className: 'viewbar' }, group('View', ...tabs), pats), frame, note, said); page.setAttribute('aria-label', 'Beat maker'); document.querySelector('main').before(page);
  let quietly = 0; const tell = text => { note.textContent = text; note.hidden = false; clearTimeout(quietly); quietly = setTimeout(() => { note.hidden = true; }, 4200); };

  /* ---------- changing it ---------- */
  const state = () => ({ link: writeBeat(beat), at: beat.at, name: beat.name }), LIVE = 0, PANEL = 1, ALLOF = 2;
  /** Every change goes through here, so it can be undone, is in the address, and is heard straight away. how: 0 only what is played or how it sounds, 1 the panels need drawing again too, 2 the parts or timing changed. same: part of the stroke before it. */
  function edit(change, how = LIVE, same = false) {
    const was = state(); beat = { ...beat, parts: beat.parts.map(p => ({ ...p })) }; change(); if (writeBeat(beat) === was.link && beat.at === was.at) return; if (!same) { past.push(was); future = []; } if (past.length > 200) past.shift(); refresh(how);
  }
  function refresh(how) {
    history.replaceState(history.state, '', '#' + writeBeat(beat)); undo.disabled = !past.length; redo.disabled = !future.length; bpm.value = beat.bpm; press(swing, beat.swing); hand?.tune(); if (kept !== null && kept !== writeBeat(beat)) save.textContent = 'Save changes';
    follow(how === ALLOF); if (how === ALLOF) { picked = Math.min(picked, beat.parts.length - 1); draw(); if (playing) start(); return; }
    if (how === PANEL) draw(); else paint(); if (live) { const next = whole ? songOf(beat) : loopOf(beat); if (next.song.length !== live.song.length) { start(); return; } next.tracks.forEach((t, i) => { live.tracks[i].clips = t.clips; live.tracks[i].set = t.set; }); live.song.forEach((s, i) => Object.assign(s, next.song[i])); live.master = next.master; tweakBeat(next.tracks.map(t => t.set), next.master); }
  }
  function step_(from, to) { const was = from.pop(); if (!was) return; to.push(state()); const old = beat, now = readBeat(was.link); beat = turnTo(now, Math.min(was.at, now.more.length)); beat.name = old.name; intro(); refresh(ALLOF); if (kept === null) adopt(writeBeat(beat)); }
  /** A clean page. What was there is one Undo away, and if it was saved it still is. */
  function startNew() { const was = state(); if (playing) stopBeat(); if (booth && !booth.box.hidden) booth.close(); past.push(was); future = []; beat = blank(beat.source, beat.bpm); song = null; count(0); kept = null; looked++; save.textContent = 'Save'; name.value = ''; picked = 0; view = 'beat'; whole = false; solos.clear(); long = 0; tool = 'x'; refresh(ALLOF); tell('A new beat. Undo takes you back to the last one.'); intro(); }
  function intro() { if (beat.parts.every(p => !/[^.]/.test(p.steps)) && !beat.more.length) { lead.textContent = `${small.matches ? 'Tap' : 'Click'} any square to put a sound there.`; return; } lead.replaceChildren('Built on ', el('a', { href: '#' + beat.source, textContent: GROOVES.get(beat.source).name }), '.', beat.fx.length ? ` Made to be recorded with ${new Intl.ListFormat('en').format(beat.fx.map(f => EFFECTS[f][0].toLowerCase()))}.` : ''); }
  const playable = () => whole ? songOf(beat) : loopOf(beat);
  function start(from = 0) { stopBeat(); hush(true); live = playable(); live.song = live.song.map(s => ({ ...s })); playing = playBeat(live, { from, length: beat.parts[0].steps.length, onStep: light, onStop: () => { playing = false; live = null; light(-1); play.textContent = 'Play'; }, plays: i => solos.size ? solos.has(i) : !hand || hand.plays(i), snap: () => hand?.on && !solos.size ? onBeat() : 0 }); play.textContent = playing ? 'Stop' : 'No sound here'; if (playing) watch(); }
  function toggle() { if (playing) stopBeat(); else start(); }
  function setWhole(on) { if (whole === on) return; whole = on; press(loopIt, !whole); press(playAll, whole); if (playing) start(); }
  function tapTempo() { const t = performance.now(); taps = taps.filter(x => t - x < 2600 * 2); if (taps.length && t - taps.at(-1) > 2000) taps = []; taps.push(t); if (taps.length < 3) return; const v = Math.round(60000 * (taps.length - 1) / (t - taps[0])); if (taps.length > 8) taps.shift(); edit(() => { beat.bpm = Math.max(TEMPO[0], Math.min(TEMPO[1], v)); }, ALLOF, taps.length > 3); }

  /* ---------- recording over it ---------- */
  const count = n => { record.textContent = n && (!booth || booth.box.hidden) ? n === 1 ? '1 take' : `${n} takes` : 'Record'; };
  /** Takes belong to the beat they were sung over, so when that beat changes they come along, and it is saved as it goes. */
  let later = 0; function follow(all) { const open = booth && !booth.box.hidden, mine = open ? booth.song : song; if (mine?.order.length) { mine.link = bare(writeBeat(beat)); clearTimeout(later); later = setTimeout(() => { saveSong(mine).catch(console.error); keep(); }, 400); } if (open) booth.changed(all); }
  async function takeBooth() {
    hush(true);
    if (booth && !booth.box.hidden) return booth.close(); record.disabled = true; if (playing) stopBeat(); const mine = looked;
    try { const { createBooth } = await import('./booth.js'); if (mine !== looked) return; if (!booth) { booth = createBooth({ beat: () => beat, hand: takeHand, handOn: () => !!hand?.on, onvoice: v => { v?.fit(keyOf(beat), beat.bpm); hand?.lend(v); }, ontakes: n => { if (n) keep(); }, onstop: () => { song = booth.song?.order.length ? booth.song : null; record.setAttribute('aria-pressed', 'false'); count(song?.order.length); } }); frame.before(booth.box); } record.setAttribute('aria-pressed', 'true'); await booth.start(song, beat.fx); count(0); } catch (err) { console.error(err); record.textContent = 'Recording didn’t load'; setTimeout(() => count(song?.order.length), 2500); } finally { record.disabled = false; }
  }
  /** Layers come and go on the beat. When the beat is slow that would feel late, so then it is every half beat. */
  const onBeat = () => 60 / beat.bpm > .5 && beat.per % 2 === 0 ? beat.per / 2 : beat.per;
  const dim = () => rows.forEach((r, i) => r.row.classList.toggle('off', solos.size ? !solos.has(i) : !!at(beat.parts[i]?.set, 'mu') || !!hand && !hand.plays(i)));
  /** The camera and its tracker are only loaded once someone asks for them. */
  async function takeHand() {
    if (hand && !hand.box.hidden) return hand.stop(); reach.disabled = true;
    try { const { createHand } = await import('./handstage.js'); if (!hand) { hand = createHand({ parts: () => beat.parts, colors: () => colors, notes: () => keyOf(beat), bpm: () => beat.bpm, suits: () => beat.fx ?? [], onready: beats => { if (beats && !playing) start(); }, onchange: dim, onstop: () => { reach.setAttribute('aria-pressed', 'false'); } }); frame.before(hand.box); } reach.setAttribute('aria-pressed', 'true'); hand.start(); if (booth?.voice) hand.lend(booth.voice); } catch (err) { console.error(err); reach.textContent = 'Hand control didn’t load'; setTimeout(() => { reach.textContent = 'Hand control'; }, 2500); } reach.disabled = false;
  }
  const hear = (i, n) => { if (!playing) taste(loopOf(beat), i, n).catch(console.error); }, sample = i => { const n = [...beat.parts[i].steps].findIndex(c => c !== '.' && c !== '_'); if (n >= 0) hear(i, n); };

  /* ---------- following the music ---------- */
  function light(n, sounding, section, into) {
    const at = section ? live?.song.indexOf(section) : -1, mine = n < 0 || !whole || !beat.song.length || beat.song[at]?.p === beat.at, show = mine ? n : -1; if (show !== step) { for (const r of rows) { r.cells?.[step]?.classList.remove('now'); r.cells?.[show]?.classList.add('now'); } step = show; roll?.light(show); lane?.light(show); }
    if (n < 0) { clock.textContent = '1.1.1'; songs.light(-1, 0); return; } const long = beat.parts[0].steps.length, passed = whole ? live.song.slice(0, at).reduce((t, s) => t + s.bars * long, 0) + into : n, per = beat.per; clock.textContent = `${Math.floor(passed / per / 4) + 1}.${Math.floor(passed / per) % 4 + 1}.${passed % per + 1}`;
    if (whole) songs.light(at, (into + 1) / (section.bars * long)); if (hand?.on) hand.pulse(beat.parts.flatMap((p, i) => p.steps[n] === '.' || p.steps[n] === '_' ? [] : [i]));
  }
  function watch() { const now = playing ? loudNow() : null; mixer.level(now); const v = now ? Math.max(0, (20 * Math.log10(now.master + 1e-5) + 48) / 48) : 0; meter.style.clipPath = `inset(0 ${(100 - Math.min(1, v) * 100).toFixed(1)}% 0 0)`; rows.forEach((r, i) => r.lamp?.style.setProperty('opacity', now ? Math.min(1, (now.tracks[i] ?? 0) * 3).toFixed(2) : 0)); if (playing || mixer.box.isConnected && !quietNow()) requestAnimationFrame(watch); }
  let still = 0; const quietNow = () => playing ? (still = 0, false) : ++still > 60 && !(still = 0);

  /* ---------- drawing ---------- */
  const mixer = createMixer({ turn: (i, set) => preview(i, set), done: (i, set, redraw) => keepSet(i, set, redraw), pick: i => { picked = i === beat.parts.length ? -1 : i; draw(); }, solo });
  const songs = createSongView({ change: next => { edit(() => { beat.song = next; }, PANEL); if (playing && whole) start(); }, from: n => { whole = true; press(loopIt, false); press(playAll, true); start(n); } });
  const blocks = () => beat.song.length ? beat.song : blocksOf(beat);
  function solo(i) { if (solos.has(i)) solos.delete(i); else solos.add(i); draw(); }
  /** A setting while it is being turned: heard, but not kept yet. i: a part, or one past the last for the whole mix. */
  function preview(i, set) { if (i === -1 || i === beat.parts.length) return tweakBeat([], set); if (live) live.tracks[i].set = set; tweakBeat(beat.parts.map((p, k) => k === i ? set : p.set)); }
  function keepSet(i, set, redraw = false) { const all = i === -1 || i === beat.parts.length; edit(() => { if (all) beat.master = set; else beat.parts[i].set = set; }, redraw ? PANEL : LIVE); if (!all && !redraw) { dim(); if (Object.keys(set).length) sample(i); } }

  function draw() {
    colors = colorsOf(beat); for (const t of tabs) press(t, t.value === view); press(loopIt, !whole); press(playAll, whole); page.dataset.view = view; if (view !== 'mixer' && picked < 0) picked = 0; step = -1; drawPatterns();
    if (view === 'song') { rows = []; roll = lane = null; songs.draw({ blocks: blocks(), auto: !beat.song.length, parts: beat.parts, colors, patterns: beat.more.length + 1, seconds: beat.parts[0].steps.length * 60 / beat.bpm / beat.per }); if (songs.box.parentNode !== frame || frame.children.length !== 1) frame.replaceChildren(songs.box); return; }
    if (view === 'mixer') { rows = []; roll = lane = null; mixer.draw([...beat.parts.map((p, i) => ({ name: p.label, color: colors[i], set: p.set, solo: solos.has(i) })), { name: 'Master', color: '#dfe7ff', set: beat.master, solo: false }], picked < 0 ? beat.parts.length : picked); side.replaceChildren(panel()); frame.replaceChildren(mixer.box, side); if (playing) watch(); return; }
    drawGrid(); bench(); if (grid.parentNode !== frame || side.parentNode !== frame) frame.replaceChildren(grid, side); hand?.lay(); dim(); size();
  }
  function drawPatterns() {
    const all = patterns(beat), n = all.length, total = beat.parts[0].steps.length;
    pats.replaceChildren(group('Pattern', ...all.map((_, i) => press(b(LETTERS[i], () => { if (i !== beat.at) edit(() => { beat = turnTo(beat, i); }, PANEL); }), i === beat.at)), ...(n < MOST_PATTERNS ? [Object.assign(b('+', () => { edit(() => { beat = addPattern(beat, true); }, PANEL); tell(`Pattern ${LETTERS[beat.at]} starts as a copy. Change it, then place it in the Song view.`); }), { title: 'New pattern, copied from this one' })] : [])),
      ...(n > 1 ? [b('Delete pattern', () => edit(() => { beat = dropPattern(beat, beat.at); }, ALLOF), 'quiet')] : []),
      ...(view === 'beat' ? [el('span', { className: 'fine' }, 'Grid ', el('b', { textContent: GRIDS[beat.per] ?? `${beat.per} a beat` }), total * 2 <= LONGEST && beat.per * 2 <= 24 ? b('Finer', () => edit(() => { beat = finer(beat); }, ALLOF)) : '', canCoarsen(beat) ? b('Coarser', () => edit(() => { beat = coarser(beat); }, ALLOF)) : ''), el('span', { className: 'fine' }, el('b', { textContent: `${+(total / beat.per).toFixed(2)} beats` }), total * 2 <= LONGEST ? b('Double', () => edit(() => { beat = regrid(beat, s => s + s); }, ALLOF)) : '', total >= beat.per * 2 && total % 2 === 0 ? b('Halve', () => edit(() => { beat = regrid(beat, s => s.slice(0, total / 2)); }, ALLOF)) : '')] : []));
    pats.querySelector('[title]')?.setAttribute('aria-label', 'New pattern');
  }

  /* ---------- the grid: a row for each instrument, a pad for every step ---------- */
  function drawGrid() {
    const total = beat.parts[0].steps.length, scroll = grid.scrollLeft; grid.style.setProperty('--n', total);
    rows = beat.parts.map((p, i) => {
      const cells = Array.from({ length: total }, (_, n) => el('i', { className: (Math.floor(n / beat.per) % 2 ? 'odd' : '') + (n % beat.per === 0 ? ' on-beat' : '') }, el('u'))), line = el('div', { className: 'notesrow', tabIndex: 0 }, ...cells), lamp = el('em'), title = el('button', { type: 'button', className: 'part', onclick: () => choose(i) }, lamp, p.label);
      const mute = press(b('M', () => keepSet(i, turned(beat.parts[i].set, 'mu', at(beat.parts[i].set, 'mu') ? 0 : 1), true), 'ms mute'), at(p.set, 'mu')), only = press(b('S', () => solo(i), 'ms solo'), solos.has(i)); mute.setAttribute('aria-label', `Mute ${p.label}`); only.setAttribute('aria-label', `Solo ${p.label}`); mute.title = 'Mute'; only.title = 'Solo';
      const dial = key => { const k = knob(ALL.get(key), at(p.set, key), { small: true, turn: v => preview(i, turned(beat.parts[i].set, key, v)), done: v => keepSet(i, turned(beat.parts[i].set, key, v)) }); k.querySelector('.dial').setAttribute('aria-label', `${p.label} ${ALL.get(key)[0].toLowerCase()}`); return k; };
      line.setAttribute('role', 'group'); line.setAttribute('aria-label', `${p.label}, ${total} steps. Arrow keys move, space changes a step.`); if (i === picked) title.setAttribute('aria-current', 'true'); brush(line, cells, i); return { row: hue(el('div', { className: 'track-row' + (i === picked ? ' picked' : '') + (isPitched(p.voice) ? ' tuned' : '') }, el('div', { className: 'rowhead' }, title, mute, only, dial('vo'), dial('pa')), line), colors[i]), cells, lamp, title };
    });
    grid.replaceChildren(...rows.map(r => r.row), ...(beat.parts.length < MOST_PARTS ? [el('div', { className: 'adder' }, adder())] : [])); grid.scrollLeft = scroll; paint();
  }
  function choose(i) { if (picked === i) return; picked = i; for (const [k, r] of rows.entries()) { r.row.classList.toggle('picked', k === i); if (k === i) r.title.setAttribute('aria-current', 'true'); else r.title.removeAttribute('aria-current'); } bench(); size(); }
  function paint() {
    rows.forEach((r, i) => {
      const p = beat.parts[i], tuned = isPitched(p.voice), notes = tuned ? notesIn(p.steps).map(k => k.n) : [], lo = Math.min(...notes), hi = Math.max(...notes); let height = 0;
      [...p.steps].forEach((c, n) => { const pad = r.cells[n], own = +(p.vel[n] ?? 0); pad.dataset.c = c === '.' ? '' : c === '_' ? 'held' : tuned ? 'note' : c; if (tuned && /[0-9a-z]/.test(c)) height = hi > lo ? (parseInt(c, 36) - lo) / (hi - lo) : .5; pad.style.setProperty('--h', height.toFixed(2)); pad.style.setProperty('--v', ((own || (c === '-' ? 4 : 8)) / 9).toFixed(2)); });
    }); roll?.draw(); lane?.draw();
  }
  const put_ = (i, n, c) => { beat.parts[i].steps = beat.parts[i].steps.slice(0, n) + c + beat.parts[i].steps.slice(n + 1); };
  const newLong = () => long || Math.max(1, Math.round(beat.per / 2)), usualNote = i => { const own = notesIn(beat.parts[i].steps); return own.length ? own.at(-1).n : scaleOf(beat, i)[4] ?? 12; };
  /** Drawing across a row: the first pad touched decides whether this stroke puts hits in or takes them out. The right button always takes out. */
  function brush(line, cells, i) {
    let stroke = null, at = 0; const tuned = isPitched(beat.parts[i].voice), stepAt = e => { const box = line.getBoundingClientRect(); return Math.max(0, Math.min(cells.length - 1, Math.floor((e.clientX - box.x) / box.width * cells.length))); };
    const put = n => { const s = beat.parts[i].steps, c = stroke.with; if (tuned) { if (c === '.' ? s[n] === '.' : s[n] !== '.') return; edit(() => { beat.parts[i].steps = setNote(s, n, c === '.' ? null : stroke.note, stroke.moved ? 1 : newLong()); }, LIVE, stroke.begun); } else { if (s[n] === c) return; edit(() => put_(i, n, c), LIVE, stroke.begun); } stroke.begun = true; if (c !== '.') hear(i, n); };
    line.addEventListener('contextmenu', e => e.preventDefault());
    line.addEventListener('pointerdown', e => { if (e.button !== 0 && e.button !== 2) return; choose(i); const n = stepAt(e), s = beat.parts[i].steps; stroke = { with: e.button === 2 || (tuned ? s[n] !== '.' : s[n] === tool) ? '.' : tool, note: tuned ? usualNote(i) : 0, id: e.pointerId, last: n, x: e.clientX, y: e.clientY, wait: e.pointerType === 'touch' }; if (!stroke.wait) { line.setPointerCapture(e.pointerId); put(n); } });
    line.addEventListener('pointermove', e => { if (stroke?.id !== e.pointerId || stroke.wait) return; const n = stepAt(e); if (n === stroke.last) return; stroke.moved = true; for (let k = Math.min(n, stroke.last); k <= Math.max(n, stroke.last); k++) if (k !== stroke.last) put(k); stroke.last = n; });
    line.addEventListener('pointerup', e => { if (stroke?.wait && Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) < 9) put(stroke.last); stroke = null; }); line.addEventListener('pointercancel', () => { stroke = null; });
    line.onkeydown = e => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); cells[at].classList.remove('cursor'); at = (at + by + cells.length) % cells.length; cells[at].classList.add('cursor'); cells[at].scrollIntoView({ block: 'nearest', inline: 'nearest' }); said.textContent = `Step ${at + 1}, ${beat.parts[i].steps[at] === '.' ? 'empty' : HITS[beat.parts[i].steps[at]] ?? 'note'}`; return; }
      if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); const s = beat.parts[i].steps; stroke = { with: (tuned ? s[at] !== '.' : s[at] === tool) ? '.' : tool, note: tuned ? usualNote(i) : 0 }; put(at); stroke = null; said.textContent = beat.parts[i].steps[at] === '.' ? 'Off' : 'On';
    };
    line.onblur = () => cells[at].classList.remove('cursor');
  }
  function adder() {
    const pick = el('select', {}, el('option', { value: '', textContent: 'Add an instrument' }), ...[['Drums', KIT], ['Instruments', BAND]].map(([label, list]) => el('optgroup', { label }, ...Object.keys(list).map(k => el('option', { value: k, textContent: k }))))); pick.setAttribute('aria-label', 'Add an instrument');
    pick.onchange = () => { const k = pick.value, voice = KIT[k] ?? BAND[k]; if (!voice) return; edit(() => { beat = addPart(beat, { label: k, voice }); picked = beat.parts.length - 1; }, ALLOF); }; return pick;
  }

  /* ---------- the bench: whatever the picked instrument needs ---------- */
  let roll = null, lane = null;
  function panel() {
    const i = picked, p = i < 0 ? null : beat.parts[i], target = p ? { name: p.label, color: colors[i], voice: p.voice, taped: !!loopOf(beat).tracks[i].pack, set: p.set } : { name: 'Master', color: '#dfe7ff', voice: null, set: beat.master };
    return devicePanel(target, { turn: set => preview(i, set), done: (set, redraw) => keepSet(i, set, redraw) });
  }
  const about = () => { const i = picked, p = beat.parts[i], base = lowest(p.voice) + p.shift, scale = keyOf(beat); return { part: p, per: beat.per, total: p.steps.length, color: colors[i], scale, base, cell }; };
  function bench() {
    const i = picked, p = beat.parts[i], tuned = isPitched(p.voice), list = tuned ? BAND : KIT, now = Object.keys(list).find(k => list[k] === p.voice), total = p.steps.length;
    const swap = el('select', {}, ...(now ? [] : [el('option', { textContent: p.label, value: '' })]), ...Object.keys(list).map(k => el('option', { value: k, textContent: k, selected: k === now }))); swap.setAttribute('aria-label', 'Instrument');
    // The tune stays where it was, on the new instrument.
    swap.onchange = () => { const k = swap.value; if (k) edit(() => { const q = beat.parts[i]; if (tuned) q.shift = Math.max(-48, Math.min(48, q.shift + Math.round((lowest(q.voice) - lowest(list[k])) / 12) * 12)); q.voice = list[k]; q.label = k; q.args = []; }, ALLOF); };
    const drop = beat.parts.length > 1 ? b('Remove', () => { solos.clear(); edit(() => { beat = dropPart(beat, i); }, ALLOF); }) : '', clear = b('Clear', () => edit(() => { beat.parts[i].steps = '.'.repeat(total); beat.parts[i].vel = ''; }, PANEL)), twin = beat.parts.length < MOST_PARTS ? b('Duplicate', () => edit(() => { beat = addPart(beat, { ...beat.parts[i] }, i); picked = beat.parts.length - 1; }, ALLOF)) : '';
    const nudge = d => edit(() => { const q = beat.parts[i], go = s => d > 0 ? s.at(-1) + s.slice(0, -1) : s.slice(1) + s[0]; q.steps = go(q.steps).replace(/^_+/, m => '.'.repeat(m.length)); q.vel = q.vel && go(q.vel); }, PANEL), feel = b('Humanize', () => edit(() => { const q = beat.parts[i]; q.vel = [...q.steps].map((c, n) => c === '.' || c === '_' ? 0 : Math.max(2, Math.min(9, Math.round((n % beat.per ? 6 : 8) - (c === '-' ? 3 : 0) + Math.random() * 3 - 1.5)))).join(''); if (!/[1-9]/.test(q.vel)) q.vel = ''; }, PANEL)); feel.title = 'Vary how hard each hit lands, like a person playing';
    const early = b('Earlier', () => nudge(-1)), late = b('Later', () => nudge(1)), edits = el('div', { className: 'strain left' }, ...(small.matches ? [press(b(at(p.set, 'mu') ? 'Muted' : 'Mute', () => keepSet(i, turned(beat.parts[i].set, 'mu', at(beat.parts[i].set, 'mu') ? 0 : 1), true)), at(p.set, 'mu')), press(b('Solo', () => solo(i)), solos.has(i))] : []), early, late, feel, clear, twin, drop); let tools;
    if (tuned) { const lengths = [[1, GRIDS[beat.per] ?? '1 step'], [2, GRIDS[beat.per / 2]], [beat.per, '1 beat'], [beat.per * 2, '2 beats'], [beat.per * 4, '4 beats']].filter(([n, t], k, all) => t && n <= total && all.findIndex(a => a[0] === n) === k), size = el('select', {}, ...lengths.map(([n, t]) => el('option', { value: n, textContent: t, selected: n === newLong() }))), chord = el('select', {}, ...CHORDS.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === p.chord }))), octave = d => edit(() => { beat.parts[i].shift = Math.max(-48, Math.min(48, p.shift + d)); }, PANEL); size.onchange = () => { long = +size.value; }; chord.onchange = () => edit(() => { beat.parts[i].chord = chord.value; }, PANEL);
      tools = el('div', { className: 'tools' }, el('label', {}, 'New notes', size), el('label', {}, 'Play as', chord), el('div', { className: 'strain left' }, b('Octave down', () => octave(-12)), b('Octave up', () => octave(12))), el('p', { className: 'haze', textContent: small.matches ? 'Tap to add a note, tap it again to take it out. Lighter rows fit the beat’s key. One note or chord at a time.' : 'Click to add a note, drag its end to make it longer, drag it to move it, click it to take it out. Lighter rows fit the beat’s key. One note or chord at a time.' })); }
    else { const chips = Object.entries(HITS).map(([c, t]) => { const x = press(b(t, () => { tool = c; for (const y of chips) press(y, y === x); }), tool === c); return x; }), fill = el('select', {}, el('option', { value: '', textContent: 'Fill' }), ...[[1, 'Every step'], [2, 'Every 2 steps'], [3, 'Every 3 steps'], [4, 'Every 4 steps'], [8, 'Every 8 steps']].filter(([n]) => n < total).map(([n, t]) => el('option', { value: n, textContent: t }))); fill.setAttribute('aria-label', 'Fill the row'); fill.onchange = () => { const n = +fill.value; if (n) edit(() => { beat.parts[i].steps = Array.from({ length: total }, (_, k) => k % n ? '.' : tool).join(''); beat.parts[i].vel = ''; }, PANEL); };
      tools = el('div', { className: 'tools' }, group('Kind of hit', ...chips), fill); }
    lane = createLane({ get: about, change: (f, first) => edit(() => f(beat.parts[i]), LIVE, !first), hear: n => hear(i, n), sized: together }); roll = tuned ? createRoll({ get: about, change: (f, first) => edit(() => f(beat.parts[i]), LIVE, !first), hear: n => hear(i, n), long: newLong, sized: together }) : null;
    side.replaceChildren(hue(el('div', { className: 'head' }, el('h2', { textContent: p.label }), swap, edits), colors[i]), panel(), hue(el('div', { className: 'editor' + (tuned ? ' notes' : '') }, tools, ...(roll ? [roll.box] : []), el('span', { className: 'lanename', textContent: 'How hard' }), lane.box), colors[i]));
  }
  /** One step is as wide on the piano roll as it is on the grid, and they scroll as one. */
  function size() { if (view !== 'beat' || !rows.length) return; const first = rows[0].cells, w = first.at(-1).getBoundingClientRect().right - first[0].getBoundingClientRect().left; if (w <= 0) return; cell = w / first.length; roll?.lay(); lane?.draw(); together(grid); }
  function together(from) { const x = from.scrollLeft; for (const o of [grid, roll?.box, lane?.box]) if (o && o !== from && Math.abs(o.scrollLeft - x) > 1) o.scrollLeft = x; }
  grid.addEventListener('scroll', () => together(grid)); new ResizeObserver(() => requestAnimationFrame(size)).observe(frame);

  /* ---------- keeping it ---------- */
  function keep() { const link = writeBeat(beat); store.set('beats', JSON.stringify([link, ...read().filter(l => l !== link && l !== kept)].slice(0, 200))); kept = link; save.textContent = 'Saved'; }
  async function share() { try { await navigator.clipboard.writeText(location.href); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy it from the address bar'; } setTimeout(() => { copy.textContent = 'Copy link'; }, 2200); }
  /** The full arrangement, mixed, as a file for any music program. */
  async function download() {
    down.disabled = true; down.textContent = 'Making the file'; try { const full = songOf(beat); if (solos.size) full.song = full.song.map(s => ({ ...s, play: Object.fromEntries(Object.entries(s.play).filter(([k]) => solos.has(+k))) })); const url = URL.createObjectURL(wav(await renderBeat(full))); el('a', { href: url, download: `${(beat.name || 'Serenade beat').replace(/[^\p{L}\p{N} _-]+/gu, '')}.wav` }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000); down.textContent = 'Download'; }
    catch (err) { console.error(err); down.textContent = 'That didn’t work'; setTimeout(() => { down.textContent = 'Download'; }, 2500); } down.disabled = false;
  }
  name.oninput = () => { beat.name = tidy(name.value); history.replaceState(history.state, '', '#' + writeBeat(beat)); if (kept !== null) save.textContent = 'Save changes'; }; name.onkeydown = e => { if (e.key === 'Enter') name.blur(); };
  bpm.onchange = () => { const v = Math.round(+bpm.value); if (v) edit(() => { beat.bpm = Math.max(TEMPO[0], Math.min(TEMPO[1], v)); }, ALLOF); bpm.value = beat.bpm; }; bpm.onkeydown = e => { if (e.key === 'Enter') bpm.blur(); };
  document.addEventListener('keydown', e => {
    if (!document.body.classList.contains('making') || page.classList.contains('recording') || document.querySelector('dialog[open]') || e.target.closest?.('input:not([type=range]), textarea, [contenteditable]')) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zy]$/i.test(e.key)) { e.preventDefault(); if (e.shiftKey || e.key.toLowerCase() === 'y') step_(future, past); else step_(past, future); }
    else if (e.key === ' ' && !e.target.closest?.('select, a, button:focus-visible')) { e.preventDefault(); toggle(); }
  });
  /** Takes sung over this very beat, and whether it is saved. */
  function adopt(link) { kept = read().includes(link) ? link : null; save.textContent = kept ? 'Saved' : 'Save'; const mine = ++looked; findSong(link).then(s => { if (mine === looked) { song = s; count(s?.order.length); } }, err => console.warn('No saved takes can be read here:', err)); }
  return {
    show(next) { beat = next; past = []; future = []; picked = 0; solos.clear(); long = 0; tool = 'x'; view = 'beat'; whole = false; name.value = beat.name; bpm.value = beat.bpm; press(swing, beat.swing); undo.disabled = redo.disabled = true; note.hidden = true; intro(); draw(); page.scrollTo(0, 0); booth?.close(); song = null; count(0); adopt(writeBeat(beat)); },
    leave() { looked++; if (playing) stopBeat(); booth?.close(); hand?.stop(); },
  };
}
