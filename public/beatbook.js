// Beats people make themselves: what one may contain, how it fits in a link, and the plain loop it plays as. No DOM in here.
import { arrange } from './arrange.js';
import { VOICES, chordOf, isPitched, lengthOf, lowest } from './band.js';
import { GROOVES, paint } from './grooves.js';
import { notesOf, nameOf } from './studio.js';
import { tidy } from './splice.js';
import { EFFECTS } from './voice.js';
import { readSet, writeSet } from './devices.js';

export const MOST_PARTS = 16, LONGEST = 128, TEMPO = [40, 260], MOST_PATTERNS = 8, MOST_BLOCKS = 32;
/** What can be added, by the name people know it by. */
export const KIT = { Kick: 'kick', Snare: 'snare', Clap: 'clap', 'Hi-hat': 'hat', Ride: 'ride', Rim: 'rim', Shaker: 'shaker', Tambourine: 'jingle', Cowbell: 'bell', Claves: 'wood', 'Hand drum': 'skin', Guiro: 'scrape', Stomp: 'stomp', Crash: 'crash' };
export const BAND = { 808: '808', 'Synth bass': 'bass', 'Electric bass': 'ebass', 'Upright bass': 'upright', Piano: 'piano', 'Electric piano': 'epiano', Organ: 'organ', Guitar: 'electric', 'Nylon guitar': 'nylon', 'Distorted guitar': 'power', Bells: 'bells', Marimba: 'mallet', 'Steel pan': 'steelpan', Kalimba: 'kalimba', Harp: 'harp', Koto: 'koto', Strings: 'strings', Violin: 'fiddle', Brass: 'brass', Saxophone: 'sax', Flute: 'flute', Choir: 'choir', Singer: 'voice', 'Synth lead': 'lead', Pluck: 'pluck', Pad: 'pad' };
export const HITS = { x: 'Hit', '-': 'Soft', o: 'Open', r: 'Roll' };
for (const list of [KIT, BAND]) for (const [k, v] of Object.entries(list)) if (!VOICES.has(v)) delete list[k];

/** A copy that is safe to change, with every part as long as the longest. */
export function copyOf(groove) {
  const total = Math.min(LONGEST, lengthOf(groove));
  // Splices and solo instruments aren't in the book, so those count as built on the style that brought the drums.
  const source = [groove.source?.id, groove.id, groove.drummer, ...(groove.from ?? [])].find(i => GROOVES.has(i)) ?? 'folk';
  return { source, name: '', bpm: groove.bpm, per: groove.per, swing: !!groove.swing, fx: [], master: {}, at: 0, more: [], song: [], parts: groove.parts.slice(0, MOST_PARTS).map(p => ({ label: p.label, voice: p.voice, shift: p.shift ?? 0, chord: p.chord ?? '', args: p.args ?? [], loud: 5, set: {}, vel: '', steps: Array.from({ length: total }, (_, i) => p.steps[i % p.steps.length]).join('').replace(/^_+/, m => '.'.repeat(m.length)) })) };
}

/** An empty beat to start from, with the usual sounds ready. */
export function blank(source = 'trap', bpm = 140) {
  const part = (label, voice) => ({ label, voice, shift: 0, chord: '', args: [], loud: 5, set: {}, vel: '', steps: '.'.repeat(16) });
  return { source, name: '', bpm, per: 4, swing: false, fx: [], master: {}, at: 0, more: [], song: [], parts: [part('Kick', 'kick'), part('Snare', 'snare'), part('Clap', 'clap'), part('Hi-hat', 'hat'), part('808', '808'), part('Piano', 'piano')] };
}

/* ---------- patterns ----------
   The parts hold the pattern being worked on, number `at`. `more` holds the rest in order, each a list of { steps, vel }, one for each part.
   song: [{ p: pattern, n: times round, off: [parts that sit out] }]. With none, the site arranges the beat itself. */
export const LETTERS = 'ABCDEFGH';
/** Every pattern in order, the current one included. */
export function patterns(b) { const all = [...b.more]; all.splice(b.at, 0, b.parts.map(p => ({ steps: p.steps, vel: p.vel }))); return all; }
/** The same beat with another pattern on the grid. */
export function turnTo(b, n) { const all = patterns(b), [now] = all.splice(n, 1); return now ? { ...b, at: n, more: all, parts: b.parts.map((p, i) => ({ ...p, ...now[i] })) } : b; }
/** Adds a pattern, a copy of the current one or empty, and goes to it. */
export function addPattern(b, copy = true) { const all = patterns(b), n = all.length; if (n >= MOST_PATTERNS) return b; const more = b.parts.map(p => copy ? { steps: p.steps, vel: p.vel } : { steps: '.'.repeat(p.steps.length), vel: '' }); return { ...b, at: n, more: all, parts: b.parts.map((p, i) => ({ ...p, ...more[i] })) }; }
export function dropPattern(b, n) { if (!b.more.length) return b; const other = turnTo(b, n ? n - 1 : 1), all = patterns(other); all.splice(n, 1); const at = n ? n - 1 : 0, more = [...all]; more.splice(at, 1); return { ...other, at, more, song: b.song.filter(s => s.p !== n).map(s => ({ ...s, p: s.p > n ? s.p - 1 : s.p })) }; }
/** Another part, in every pattern. from: an existing part it copies. */
export function addPart(b, part, from = null) { if (b.parts.length >= MOST_PARTS) return b; const n = b.parts[0].steps.length; return { ...b, parts: [...b.parts, { shift: 0, chord: '', args: [], loud: 5, set: {}, vel: '', steps: '.'.repeat(n), ...part }], more: b.more.map(l => [...l, from === null ? { steps: '.'.repeat(n), vel: '' } : { ...l[from] }]) }; }
export function dropPart(b, i) { if (b.parts.length < 2) return b; const gone = l => l.filter((_, k) => k !== i); return { ...b, parts: gone(b.parts), more: b.more.map(gone), song: b.song.map(s => ({ ...s, off: s.off.filter(k => k !== i).map(k => k > i ? k - 1 : k) })) }; }
/** Changes the steps of every part in every pattern the same way, for a longer, shorter or finer grid. */
export function regrid(b, change, per = b.per) { const f = ({ steps, vel }) => ({ steps: change(steps, '.'), vel: vel && change(vel, '0') }); return { ...b, per, parts: b.parts.map(p => ({ ...p, ...f(p) })), more: b.more.map(l => l.map(f)) }; }
/** Twice as many steps in a beat, so hits can go in between. A held note stays held. */
export const finer = b => regrid(b, (s, rest) => [...s].map((c, i) => c + (rest === '.' && (/[0-9a-z]/.test(c) && s[i + 1] === '_' || c === '_') ? '_' : rest)).join(''), b.per * 2);
export const canCoarsen = b => b.per % 2 === 0 && b.parts[0].steps.length % 2 === 0 && b.parts[0].steps.length > 2 && patterns(b).every(l => l.every(p => [...p.steps].every((c, i) => i % 2 === 0 || c === '.' || c === '_')));
export const coarser = b => regrid(b, s => [...s].filter((_, i) => i % 2 === 0).join(''), b.per / 2);

/* #beat=salsa&bpm=180&per=4&swing=1&fx=tune_echo&name=Late%20night&parts=Kick,kick,0,,,5,x...x...~...  Everything in the beat is in its address. fx: the voice effects that suit it, if it was made to go with some.
   A part may end in two more fields: its settings (see devices.js) and how hard each step is hit, 1 to 9, 0 for as usual. more: the other patterns. song: 0x4_1x2.3 is A four times, then B twice without part 3. */
const num = (v, lo, hi, or) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : or; };
export function writeBeat(b) {
  const all = patterns({ at: 0, more: [], ...b }); return `beat=${b.source}&bpm=${b.bpm}&per=${b.per}` + (b.swing ? '&swing=1' : '') + (b.fx?.length ? '&fx=' + b.fx.join('_') : '') + (b.name ? `&name=${encodeURIComponent(b.name)}` : '') + (Object.keys(b.master ?? {}).length ? '&master=' + writeSet(b.master) : '') + (all.length > 1 ? '&more=' + all.slice(1).map(l => l.map(p => p.steps + (p.vel ? '!' + p.vel : '')).join(',')).join('~') : '') + (b.song?.length ? '&song=' + b.song.map(s => `${s.p}x${s.n}${s.off.length ? '.' + s.off.map(i => i.toString(36)).join('') : ''}`).join('_') : '')
    + '&parts=' + b.parts.map((p, i) => [encodeURIComponent(p.label), p.voice, p.shift, p.chord, p.args.join('_'), p.loud, all[0][i].steps, ...(all[0][i].vel || Object.keys(p.set ?? {}).length ? [writeSet(p.set), ...(all[0][i].vel ? [all[0][i].vel] : [])] : [])].join(',')).join('~');
}
/** Reads a link someone sent. Anything that isn't a proper beat gives null. */
export function readBeat(hash) {
  const said = /^beat=([a-z0-9-]+)&(.+)$/.exec(hash); if (!said || !GROOVES.has(said[1])) return null;
  const raw = Object.fromEntries(said[2].split('&').map(s => s.split(/=(.*)/s).slice(0, 2))), text = v => { try { return tidy(decodeURIComponent(v ?? '')); } catch { return ''; } }, per = num(raw.per, 1, 24, 0), parts = [], force = (v, n) => v?.length === n && /^\d+$/.test(v) && /[1-9]/.test(v) ? v : '';
  for (const line of (raw.parts ?? '').split('~').slice(0, MOST_PARTS)) {
    const [label, voice, shift, chord, args, loud, steps, set, vel] = line.split(','); if (!steps || !VOICES.has(voice) || steps.length > LONGEST) return null;
    if (!(isPitched(voice) ? /^[.0-9a-z][._0-9a-z]*$/ : /^[.xo\-rtq]+$/).test(steps) || !/^\w{0,4}$/.test(chord)) return null;
    parts.push({ label: text(label) || voice, voice, shift: num(shift, -48, 48, 0), chord, args: args ? args.split('_').map(Number).filter(n => Number.isFinite(n) && n >= 0 && n < 5000).slice(0, 4) : [], loud: num(loud, 0, 9, 5), set: readSet(set), vel: force(vel, steps.length), steps });
  }
  if (!per || !parts.length || parts.some(p => p.steps.length !== parts[0].steps.length) || parts[0].steps.length < 2) return null;
  const good = (s, p) => s?.length === p.steps.length && (isPitched(p.voice) ? /^[.0-9a-z][._0-9a-z]*$/ : /^[.xo\-rtq]+$/).test(s), more = (raw.more ?? '').split('~').slice(0, MOST_PATTERNS - 1).filter(Boolean).map(l => l.split(',').map(x => x.split('!'))).filter(l => l.length === parts.length && l.every(([s], i) => good(s, parts[i]))).map(l => l.map(([steps, vel]) => ({ steps, vel: force(vel, steps.length) })));
  const song = (raw.song ?? '').split('_').slice(0, MOST_BLOCKS).flatMap(w => { const [, p, n, off = ''] = /^(\d)x(\d{1,2})(?:\.([0-9a-f]+))?$/.exec(w) ?? []; return p !== undefined && +p <= more.length && +n ? [{ p: +p, n: +n, off: [...new Set([...off].map(c => parseInt(c, 36)).filter(i => i < parts.length))] }] : []; });
  return { source: said[1], name: text(raw.name), master: readSet(raw.master), at: 0, more, song, bpm: num(raw.bpm, ...TEMPO, 100), per, swing: raw.swing === '1', fx: [...new Set((raw.fx ?? '').split('_').filter(k => Object.hasOwn(EFFECTS, k)))].slice(0, 5), parts };
}

/** The colour of each part, the way the site picks them. */
export const colorsOf = b => paint(b.parts.map(p => ({ voice: p.voice }))).map(p => p.color);
/** As the site's own kind of groove, for Mutate. */
export const grooveOf = b => ({ id: b.source, name: b.name || 'Your beat', bpm: b.bpm, per: b.per, swing: b.swing, from: [b.source], drummer: GROOVES.get(b.source)?.drummer ?? b.source, parts: b.parts.map(p => ({ ...p, chord: p.chord || undefined, args: p.args.length ? p.args : undefined })) });

/** Puts someone's own strengths into a clip: digits for drums, @ for notes. */
function strike(clip, vel) {
  if (!vel) return clip; if (typeof clip === 'string') return clip.replace(/(\d+)(:[^\s@]+)(?:@\d)?/g, (all, at, rest) => +vel[at] ? `${at}${rest}@${vel[at]}` : all);
  return Object.fromEntries(Object.entries(clip).map(([k, line]) => [k, [...line].map((c, i) => /[1-9]/.test(c) && +vel[i] ? vel[i] : c).join('')]));
}
const loudOf = p => (p.loud / 5) ** 1.6;
/** The beat as a whole song for studio.js: the way someone laid it out, or the site's own arrangement of the current pattern. Every instrument keeps its settings. */
export function songOf(b) {
  const full = arrange(grooveOf(b)), dress = (t, i, clips) => ({ ...t, gain: t.gain * loudOf(b.parts[i]), set: b.parts[i].set ?? {}, clips }), master = b.master ?? {};
  if (!b.song?.length) return { ...full, master, tracks: full.tracks.map((t, i) => dress(t, i, Object.fromEntries(Object.entries(t.clips).map(([k, c]) => [k, strike(c, b.parts[i].vel)])))) };
  const each = patterns(b).map((l, n) => n === b.at ? full.tracks : arrange(grooveOf({ ...b, parts: b.parts.map((p, i) => ({ ...p, ...l[i] })) })).tracks), all = patterns(b), n = b.parts[0].steps.length, l0 = i => strike(each[0][i].clips.A, all[0][i].vel); // A stands in, unheard, for a part that sits a block out
  return { ...full, master, bar: n, loop: 0, tracks: full.tracks.map((t, i) => dress(t, i, Object.fromEntries([['A', l0(i)], ...each.map((l, k) => ['P' + k, strike(l[i].clips.A, all[k][i].vel)])]))), song: b.song.map(s => ({ bars: s.n, play: Object.fromEntries(full.tracks.flatMap((t, i) => s.off.includes(i) ? [] : [[t.id, 'P' + s.p]])) })) };
}
/** The site's own arrangement as blocks, for someone to change: what plays when. */
export const blocksOf = b => arrange(grooveOf(b)).song.map(s => ({ p: b.at, n: s.bars, off: b.parts.flatMap((_, i) => s.play[i] ? [] : [i]) }));

/** Exactly what is on the grid, round and round, for studio.js. It is cut into short bars, so a change is heard almost at once. */
export function loopOf(b) {
  const full = arrange(grooveOf(b)), total = b.parts[0].steps.length, bar = [b.per * 4, b.per * 2, b.per, total].find(n => n <= total && total % n === 0), bars = total / bar;
  const chop = clip => {
    if (typeof clip !== 'string') return Object.fromEntries(Object.entries(clip).map(([k, line]) => [k, Array.from({ length: bars }, (_, i) => line.slice(i * bar, (i + 1) * bar)).join('|')]));
    const out = Array.from({ length: bars }, () => []); for (const [at, pitches, long, loud] of notesOf(clip)[0] ?? []) out[Math.floor(at / bar)].push(`${at % bar}:${pitches.map(nameOf).join('+')}/${long}@${Math.max(1, Math.round(loud * 9))}`); return out.map(l => l.join(' ')).join('|');
  };
  const tracks = full.tracks.map((t, i) => ({ ...t, gain: t.gain * loudOf(b.parts[i]), set: b.parts[i].set ?? {}, clips: { A: chop(strike(t.clips.A, b.parts[i].vel)) } }));
  return { ...full, master: b.master ?? {}, bar, tracks, loop: 0, song: [{ bars, play: Object.fromEntries(tracks.map(t => [t.id, 'A'])) }] };
}

/** The twelve-note names a beat is made of, filled out to the scale that fits best, as 0 (C) to 11. All twelve when the beat has no notes. */
export function keyOf(b) {
  const base = p => lowest(p.voice) + p.shift, used = new Set(); for (const p of b.parts) if (isPitched(p.voice)) for (const c of p.steps) if (/[0-9a-z]/.test(c)) for (const up of chordOf(p.chord || undefined, parseInt(c, 36))) used.add((base(p) + parseInt(c, 36) + up + 120) % 12);
  if (!used.size) return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const SCALES = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 11], [0, 1, 4, 5, 7, 8, 10]]; let best = null;
  for (const [k, s] of SCALES.entries()) for (let root = 0; root < 12; root++) { const has = new Set(s.map(x => (x + root) % 12)), miss = [...used].filter(x => !has.has(x)).length, score = miss * 10 + k + (used.has(root) ? 0 : .5); if (!best || score < best.score) best = { score, has }; }
  return [...new Set([...best.has, ...used])].sort((a, b) => a - b);
}
/** The notes worth offering for a part: the ones already in the beat, filled out to a full scale around them. Lowest first, as steps above the part's lowest note. */
export function scaleOf(b, n) {
  const base = p => lowest(p.voice) + p.shift, silent = !b.parts.some(p => isPitched(p.voice) && /[0-9a-z]/.test(p.steps)), fits = new Set(silent ? [0, 2, 4, 5, 7, 9, 11] : keyOf(b));
  const p = b.parts[n], mine = [...p.steps].filter(c => /[0-9a-z]/.test(c)).map(c => parseInt(c, 36)), all = Array.from({ length: 36 }, (_, i) => i).filter(i => fits.has((base(p) + i) % 12) || mine.includes(i));
  const lo = mine.length ? Math.min(...mine) : 12, hi = mine.length ? Math.max(...mine) : 24, from = Math.max(0, Math.min(lo - 3, hi - 14)), to = Math.min(35, Math.max(hi + 3, from + 16)); return all.filter(i => i >= from && i <= to);
}
export const noteName = (p, n) => nameOf(lowest(p.voice) + p.shift + n);
/** Puts a note of some length into a part, over whatever was there. null takes the note at that step out. */
export function setNote(steps, at, note, long = 1) {
  const s = [...steps]; let start = at; while (s[start] === '_') start--;
  if (note === null) { for (let i = start; i < s.length && (i === start || s[i] === '_'); i++) s[i] = '.'; return s.join(''); }
  const end = Math.min(s.length, at + long); for (let i = at; i < end; i++) s[i] = i === at ? note.toString(36) : '_'; for (let i = end; i < s.length && s[i] === '_'; i++) s[i] = '.'; return s.join('');
}

/** A part's notes as things to pick up and move: [{ at, n, long, v }]. */
export function notesIn(steps, vel = '') { const out = []; [...steps].forEach((c, i) => { if (c === '_') { if (out.length && out.at(-1).at + out.at(-1).long === i) out.at(-1).long++; } else if (c !== '.') out.push({ at: i, n: parseInt(c, 36), long: 1, v: +(vel[i] ?? 0) }); }); return out; }
/** And back. A later note in the list wins over what it lands on. */
export function stepsOf(notes, total) { const s = Array(total).fill('.'), v = Array(total).fill('0'); let steps = s.join(''); for (const { at, n, long, v: hard } of notes) { if (at < 0 || at >= total) continue; steps = setNote(steps, at, Math.max(0, Math.min(35, n)), Math.max(1, long)); for (let i = at; i < Math.min(total, at + long); i++) v[i] = '0'; v[at] = String(hard); } return { steps, vel: /[1-9]/.test(v.join('')) ? v.join('') : '' }; }

/** A rendered beat as a WAV file. */
export function wav(buffer) {
  const n = buffer.length, ch = buffer.numberOfChannels, out = new DataView(new ArrayBuffer(44 + n * ch * 2)), word = (at, s) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0))), data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
  word(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); word(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, buffer.sampleRate, true); out.setUint32(28, buffer.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); word(36, 'data'); out.setUint32(40, n * ch * 2, true);
  for (let i = 0, at = 44; i < n; i++) for (let c = 0; c < ch; c++, at += 2) out.setInt16(at, Math.max(-1, Math.min(1, data[c][i])) * 32767, true); return new Blob([out], { type: 'audio/wav' });
}
