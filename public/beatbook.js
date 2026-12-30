// Beats people make themselves: what one may contain, how it fits in a link, and the plain loop it plays as. No DOM in here.
import { arrange } from './arrange.js';
import { VOICES, chordOf, isPitched, lengthOf, lowest } from './band.js';
import { GROOVES, paint } from './grooves.js';
import { notesOf, nameOf } from './studio.js';
import { tidy } from './splice.js';
import { EFFECTS } from './voice.js';

export const MOST_PARTS = 10, LONGEST = 128, TEMPO = [40, 260];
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
  return { source, name: '', bpm: groove.bpm, per: groove.per, swing: !!groove.swing, fx: [], parts: groove.parts.slice(0, MOST_PARTS).map(p => ({ label: p.label, voice: p.voice, shift: p.shift ?? 0, chord: p.chord ?? '', args: p.args ?? [], loud: 5, steps: Array.from({ length: total }, (_, i) => p.steps[i % p.steps.length]).join('').replace(/^_+/, m => '.'.repeat(m.length)) })) };
}

/* #beat=salsa&bpm=180&per=4&swing=1&fx=tune_echo&name=Late%20night&parts=Kick,kick,0,,,5,x...x...~...  Everything in the beat is in its address. fx: the voice effects that suit it, if it was made to go with some. */
const num = (v, lo, hi, or) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : or; };
export function writeBeat(b) {
  return `beat=${b.source}&bpm=${b.bpm}&per=${b.per}` + (b.swing ? '&swing=1' : '') + (b.fx?.length ? '&fx=' + b.fx.join('_') : '') + (b.name ? `&name=${encodeURIComponent(b.name)}` : '') + '&parts=' + b.parts.map(p => [encodeURIComponent(p.label), p.voice, p.shift, p.chord, p.args.join('_'), p.loud, p.steps].join(',')).join('~');
}
/** Reads a link someone sent. Anything that isn't a proper beat gives null. */
export function readBeat(hash) {
  const said = /^beat=([a-z0-9-]+)&(.+)$/.exec(hash); if (!said || !GROOVES.has(said[1])) return null;
  const raw = Object.fromEntries(said[2].split('&').map(s => s.split(/=(.*)/s).slice(0, 2))), text = v => { try { return tidy(decodeURIComponent(v ?? '')); } catch { return ''; } }, per = num(raw.per, 1, 12, 0), parts = [];
  for (const line of (raw.parts ?? '').split('~').slice(0, MOST_PARTS)) {
    const [label, voice, shift, chord, args, loud, steps] = line.split(','); if (!steps || !VOICES.has(voice) || steps.length > LONGEST) return null;
    if (!(isPitched(voice) ? /^[.0-9a-z][._0-9a-z]*$/ : /^[.xo\-rtq]+$/).test(steps) || !/^\w{0,4}$/.test(chord)) return null;
    parts.push({ label: text(label) || voice, voice, shift: num(shift, -48, 48, 0), chord, args: args ? args.split('_').map(Number).filter(n => Number.isFinite(n) && n >= 0 && n < 5000).slice(0, 4) : [], loud: num(loud, 0, 9, 5), steps });
  }
  if (!per || !parts.length || parts.some(p => p.steps.length !== parts[0].steps.length) || parts[0].steps.length < 2) return null;
  return { source: said[1], name: text(raw.name), bpm: num(raw.bpm, ...TEMPO, 100), per, swing: raw.swing === '1', fx: [...new Set((raw.fx ?? '').split('_').filter(k => Object.hasOwn(EFFECTS, k)))].slice(0, 5), parts };
}

/** The colour of each part, the way the site picks them. */
export const colorsOf = b => paint(b.parts.map(p => ({ voice: p.voice }))).map(p => p.color);
/** As the site's own kind of groove, for Mutate. */
export const grooveOf = b => ({ id: b.source, name: b.name || 'Your beat', bpm: b.bpm, per: b.per, swing: b.swing, from: [b.source], drummer: GROOVES.get(b.source)?.drummer ?? b.source, parts: b.parts.map(p => ({ ...p, chord: p.chord || undefined, args: p.args.length ? p.args : undefined })) });

/** Exactly what is on the grid, round and round, for studio.js. It is cut into short bars, so a change is heard almost at once. */
export function loopOf(b) {
  const full = arrange(grooveOf(b)), total = b.parts[0].steps.length, bar = [b.per * 4, b.per * 2, b.per, total].find(n => n <= total && total % n === 0), bars = total / bar;
  const chop = clip => {
    if (typeof clip !== 'string') return Object.fromEntries(Object.entries(clip).map(([k, line]) => [k, Array.from({ length: bars }, (_, i) => line.slice(i * bar, (i + 1) * bar)).join('|')]));
    const out = Array.from({ length: bars }, () => []); for (const [at, pitches, long, loud] of notesOf(clip)[0] ?? []) out[Math.floor(at / bar)].push(`${at % bar}:${pitches.map(nameOf).join('+')}/${long}@${Math.max(1, Math.round(loud * 9))}`); return out.map(l => l.join(' ')).join('|');
  };
  const tracks = full.tracks.map((t, i) => ({ ...t, gain: t.gain * (b.parts[i].loud / 5) ** 1.6, clips: { A: chop(t.clips.A) } }));
  return { ...full, bar, tracks, loop: 0, song: [{ bars, play: Object.fromEntries(tracks.map(t => [t.id, 'A'])) }] };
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

/** A rendered beat as a WAV file. */
export function wav(buffer) {
  const n = buffer.length, ch = buffer.numberOfChannels, out = new DataView(new ArrayBuffer(44 + n * ch * 2)), word = (at, s) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0))), data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
  word(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); word(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, buffer.sampleRate, true); out.setUint32(28, buffer.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); word(36, 'data'); out.setUint32(40, n * ch * 2, true);
  for (let i = 0, at = 44; i < n; i++) for (let c = 0; c < ch; c++, at += 2) out.setInt16(at, Math.max(-1, Math.min(1, data[c][i])) * 32767, true); return new Blob([out], { type: 'audio/wav' });
}
