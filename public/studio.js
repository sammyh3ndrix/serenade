// Plays arranged beats from real recordings and rebuilt drum machines (see tools/make_samples.py).
//
// A beat is plain data, so anything can edit it:
//   { bpm, per: steps in a beat, bar: steps in a bar, swing: how late every second step lands, tracks, song, loop: section to repeat from }
//   Track: { id, label, pack, gain, pan, room, hall, late, duck, low, high, clips: { A: ... } }
//     A drum clip:  { voice: 'pattern' }    1-9 how hard, . rest, r t q  2 3 or 4 quick hits
//     A note clip:  'step:notes/length'     as in  0:C4+E4/4@6   @ how hard, > slides to another note by the end
//     Both split bars with | and repeat for as long as the section lasts.
//   A track without a pack uses band.js: `voice` names the instrument for notes, and '~x~name' does for hits.
//     A track someone is working on has a set of its own settings (see devices.js), and so can the whole beat, as master.
//   Section: { bars, play: { track: clip or 'A+fill', which uses fill for the last bar }, crash, open: [from, to] a filter over everything but drums }

import { played, struck } from './band.js';
import { ATTACK, DECAY, GLIDE, RELEASE, at } from './devices.js';
import { createRack, shape } from './rack.js';
/** An iPhone's silent switch mutes web pages unless they say they are playing music. While the mic is open it has its own setting, so that is left alone. */
const aloud = () => { const s = navigator.audioSession; if (s && s.type !== 'play-and-record') s.type = 'playback'; };

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = name => { const [, n, sign, octave] = /^([A-G])(#|b)?(-?\d)$/.exec(name); return NOTE[n] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + 12 * (+octave + 1); };
export const nameOf = n => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][n % 12] + (Math.floor(n / 12) - 1);

/* ---------- sound packs ---------- */
const base = new URL('.', import.meta.url), packs = new Map();
let map = null;
const contents = () => map ??= fetch(new URL('data/sounds.json', base)).then(r => { if (!r.ok) throw new Error('sounds.json: ' + r.status); return r.json(); }).catch(err => { map = null; throw err; });
async function open(ctx, name) {
  const list = (await contents())[name], res = await fetch(new URL(`sounds/${name}.mp3${new URL(import.meta.url).search}`, base)); if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
  // Browsers disagree by a few hundredths of a second about where an MP3 starts, so the first sound is looked for.
  const first = (list.hits ? Object.values(list.hits)[0][0] : list.notes[0].slice(1))[0], d = buffer.getChannelData(0), rate = buffer.sampleRate;
  let peak = 0; const from = Math.floor(Math.max(0, first - .1) * rate), to = Math.floor((first + .1) * rate); for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(d[i]));
  let i = from; while (i < to && Math.abs(d[i]) < peak * .06) i++;
  return { buffer, off: Math.max(-.02, Math.min(.08, i / rate - first - .002)), ...list };
}
export function getPack(ctx, name) { const key = ctx.sampleRate + name; if (!packs.has(key)) packs.set(key, open(ctx, name).catch(err => { packs.delete(key); throw err; })); return packs.get(key); }

/* ---------- desk ---------- */
export const curve = drive => Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * drive) / Math.tanh(drive));
export function space(ctx, seconds, dark, gap) {
  const n = Math.floor(ctx.sampleRate * seconds), buffer = ctx.createBuffer(2, n, ctx.sampleRate), start = Math.floor(gap * ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buffer.getChannelData(ch); let low = 0; for (let i = start; i < n; i++) { const k = (i - start) / (n - start); low += (Math.random() * 2 - 1 - low) * (dark * (1 - k * .7)); d[i] = low * (1 - k) ** 2.6 * Math.min(1, (i - start) / 200); } }
  const c = ctx.createConvolver(); c.buffer = buffer; return c;
}
function desk(ctx, beat, to = ctx.destination, live = false) {
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const squeeze = (threshold, ratio, attack, release, knee = 8) => { const c = ctx.createDynamicsCompressor(); Object.assign(c.threshold, { value: threshold }); c.ratio.value = ratio; c.attack.value = attack; c.release.value = release; c.knee.value = knee; return c; };
  const out = gain(1), glue = squeeze(-16, 2, .02, .18), warm = ctx.createWaveShaper(), limit = squeeze(-3, 20, .001, .08, 0), sum = gain(beat.level ?? 1), rumble = filter('highpass', 26);
  warm.curve = curve(1.25); warm.oversample = '2x'; const master = beat.master ? createRack(ctx, beat.master, { bpm: beat.bpm, live }) : null; (master ? sum.connect(master.into) && master.out : sum).connect(rumble).connect(glue).connect(warm).connect(limit).connect(out).connect(to);
  // Drums go through twice: once as they are, and once squashed flat underneath, for weight without losing the hit.
  const drums = gain(1), smash = squeeze(-32, 10, .004, .09), under = gain(.32); drums.connect(sum); drums.connect(smash).connect(under).connect(sum);
  const music = gain(1), open = filter('lowpass', 20000, .5); music.connect(open).connect(sum);
  const room = space(ctx, .55, .75, .004), hall = space(ctx, 2.6, .5, .028), roomBack = gain(1.5), hallBack = gain(1.7), clean = filter('highpass', 220); room.connect(roomBack).connect(sum); hall.connect(clean).connect(hallBack).connect(sum);
  const channels = new Map();
  for (const t of beat.tracks) {
    const input = gain(1), level = gain(t.gain ?? 1), gate = gain(1), duck = gain(1), side = ctx.createStereoPanner(); side.pan.value = t.pan ?? 0; let at = input;
    for (const [f, type] of [[t.high, 'highpass'], [t.low, 'lowpass']]) if (f) at = at.connect(filter(type, f));
    if (t.drive) { const w = ctx.createWaveShaper(); w.curve = curve(t.drive); w.oversample = '2x'; at = at.connect(w); }
    const rack = t.set ? createRack(ctx, t.set, { bpm: beat.bpm, live }) : null; if (rack && t.set.pa !== undefined) side.pan.value = t.set.pa / 50; at = at.connect(level); if (rack) { at.connect(rack.into); at = rack.out; }
    at.connect(gate).connect(duck).connect(side).connect(t.bus === 'drums' ? drums : music);
    for (const [amount, to] of [[t.room, room], [t.hall, hall]]) if (amount) { const send = gain(amount); side.connect(send).connect(to); }
    channels.set(t.id, { input, gate, duck, side, rack });
  }
  return { out, channels, open, master, /** Frees whatever keeps running by itself. */ end() { out.disconnect(); master?.end(); for (const [, c] of channels) c.rack?.end(); } };
}

/* ---------- playing ---------- */
const setting = at; // `at` also means a moment in here
const turn = new Map(); // so the same recording is never used twice in a row
/** The way one hit or note swells and dies, on a gain of its own: from someone's settings, or plainly. */
function swell(g, v, t, set, length = Infinity) {
  const slow = ATTACK(at(set, 'at')), punch = at(set, 'pu') / 100, decay = at(set, 'dc'), top = v * (1 + punch * 1.4);
  if (slow) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(top, t + slow); } else g.setValueAtTime(top, t); if (punch) g.setTargetAtTime(v * (1 - punch * .25), t + slow + .006, .016); if (decay < 100) g.setTargetAtTime(0, t + slow + Math.min(.03, DECAY(decay) * .3), DECAY(decay) * .45);
  if (length < Infinity) g.setTargetAtTime(0, t + Math.max(length, slow * .5), RELEASE(at(set, 'rl')) * .45);
}
function hit(ctx, pack, voice, t, loud, out, key, set = null, rack = null) {
  const all = pack.hits[voice]; if (!all) throw new Error(`No ${voice} in that pack`);
  const near = Math.min(...all.map(h => Math.abs(h[2] - loud))), fit = all.filter(h => Math.abs(h[2] - loud) <= near + .09), n = (turn.get(key) ?? 0) + 1; turn.set(key, n);
  const [at, length] = fit[n % fit.length], s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pack.buffer; if (set) { s.playbackRate.value = 2 ** (setting(set, 'tu') / 12); swell(g.gain, loud ** 1.35, t, set); } else g.gain.value = loud ** 1.35; s.connect(g).connect(out); s.start(t, at + pack.off, length); return { s, g };
}
function note(ctx, pack, pitch, t, length, loud, out, slide, key, set = null, rack = null, before = null) {
  // Quick notes have recordings of their own where there are any. Tuning is stored to a hundredth of a semitone, so notes that share a name are taken together.
  const notes = pack.short && length < .3 ? pack.short : pack.notes; let near = Infinity; for (const n of notes) near = Math.min(near, Math.abs(n[0] - pitch)); let best = notes.filter(n => Math.abs(n[0] - pitch) < near + .4);
  const soft = Math.min(...best.map(n => Math.abs(n[3] - loud))); best = best.filter(n => Math.abs(n[3] - loud) === soft); const n = (turn.get(key) ?? 0) + 1; turn.set(key, n);
  const [from, at, long, , loop] = best[n % best.length], s = ctx.createBufferSource(), g = ctx.createGain(), rate = 2 ** ((pitch - from) / 12), end = t + (loop ? length : Math.min(length, long / rate));
  s.buffer = pack.buffer; s.playbackRate.setValueAtTime(rate, t); if (slide !== null) { s.playbackRate.setValueAtTime(rate, t + length * .55); s.playbackRate.exponentialRampToValueAtTime(2 ** ((slide - from) / 12), t + length * .8); }
  const v = loud ** 1.2; let gone = .35; if (set) {
    const glide = GLIDE(setting(set, 'gl')); if (glide && before !== null && before !== pitch) { s.playbackRate.cancelScheduledValues(t); s.playbackRate.setValueAtTime(2 ** ((before - from) / 12), t); s.playbackRate.exponentialRampToValueAtTime(rate, t + glide); }
    if (s.detune) rack?.bend.connect(s.detune); swell(g.gain, v, t, set, end - t); gone = Math.max(.35, RELEASE(setting(set, 'rl')) * 3); } else { g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, end); g.gain.setTargetAtTime(0, end, .045); } s.connect(g).connect(out);
  if (loop) { s.loop = true; s.loopStart = at + pack.off + loop; s.loopEnd = at + pack.off + long; s.start(t, at + pack.off); } else s.start(t, at + pack.off, long); s.stop(end + gone);
}
const read = new Map();
/** A note clip as bars of [step, pitches, length, how hard, slide]. */
export function notesOf(text) {
  if (!read.has(text)) read.set(text, text.split('|').map(bar => bar.trim().split(/\s+/).filter(Boolean).map(w => { const m = /^([\d.]+):([^/]+)\/([\d.]+)(?:>([A-G][#b]?-?\d))?(?:@(\d))?$/.exec(w); if (!m) throw new Error('Unreadable note: ' + w); return [+m[1], m[2].split('+').map(midi), +m[3], (m[5] ?? 7) / 9, m[4] ? midi(m[4]) : null]; })));
  return read.get(text);
}
export const barsOf = clip => typeof clip === 'string' ? notesOf(clip).length : Math.max(...Object.values(clip).map(p => p.split('|').length));
const ROLL = { r: 2, t: 3, q: 4 };
/** The same small wobble every time a bar comes round, so it feels played, not random. */
const wobble = (a, b, c) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

/** Schedules one bar of every track. Tracks the section leaves out are played too, but kept silent, so they can be brought in at any moment. */
function playBar(ctx, beat, sounds, board, section, bar, t0) {
  const step = 60 / beat.bpm / beat.per, pair = beat.per >= 8 && beat.per % 4 === 0 ? beat.per / 4 : 1, when = n => t0 + n * step + (Math.floor(n / pair) % 2 && beat.swing ? beat.swing * step * pair : 0), last = bar === section.bars - 1, kicks = [], soon = t => Math.max(ctx.currentTime, t);
  beat.tracks.forEach((track, ti) => {
    const named = section.play[track.id], [main, fill] = (named ?? 'A').split('+'), clip = track.clips[last && fill ? fill : main]; if (!clip) throw new Error(`${beat.name}: no clip ${named} in ${track.id}`);
    const pack = sounds.get(track.pack), own = board.channels.get(track.id), out = own.input, set = track.set ?? null, rack = own.rack, tune = set ? setting(set, 'tu') : 0, late = track.late ?? 0, loose = track.loose ?? .005;
    if (typeof clip === 'string') {
      const bars = notesOf(clip); for (const [at, pitches, length, loud, slide] of bars[bar % bars.length]) pitches.forEach((p, k) => {
        const t = soon(when(at) + late + wobble(at, ti, bar) * loose + k * (set?.st !== undefined ? set.st * .0006 : track.strum ?? .004)), hard = Math.min(1, loud * (1 + wobble(at + k, bar, ti) * .09));
        if (!set) {
          if (pack) return note(ctx, pack, p, t, length * step * .97, hard, out, slide, track.id + p);
          const g = ctx.createGain(); g.gain.value = hard ** 1.2; g.connect(out); return played(track.voice ?? BACKUP[track.pack], p, t, length * step * .92, g, ctx);
        }
        const wide = setting(set, 'dt') * .004, to = shape(ctx, set, rack, t, out), long = length * step * .97, before = own.last?.[k] ?? null, high = p + tune; (own.next ??= [])[k] = high;
        for (const off of wide ? [-wide, wide] : [0]) if (pack) note(ctx, pack, high + off, t, long, wide ? hard * .68 : hard, to, slide === null ? null : slide + tune, track.id + p, set, rack, before); else { const g = ctx.createGain(); swell(g.gain, (wide ? hard * .68 : hard) ** 1.2, t, set, long); g.connect(to); played(track.voice ?? BACKUP[track.pack], high + off, t, long + RELEASE(setting(set, 'rl')), g, ctx); }
        const sub = setting(set, 'sb'); if (sub && !k) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 440 * 2 ** ((high - (high > 42 ? 12 : 0) - 69) / 12); swell(g.gain, hard * sub / 100 * .8, t, set, long); o.connect(g).connect(out); o.start(t); o.stop(t + long + RELEASE(setting(set, 'rl')) * 3 + .1); } if (k === pitches.length - 1) { own.last = own.next; own.next = null; } });
    } else for (const [voice, text] of Object.entries(clip)) {
      const bars = text.split('|'), line = bars[bar % bars.length].trim(), solid = voice === 'kick', [, how, made] = voice.split('~');
      for (let n = 0; n < line.length; n++) { const c = line[n]; if (c === '.') continue; const many = ROLL[c] ?? 1;
        for (let i = 0; i < many; i++) { const loud = Math.max(.08, Math.min(1, (many > 1 ? .55 + .3 * (i + 1) / many : +c / 9) * (1 + wobble(n, bar, voice.length) * .08))), t = soon(when(n) + i * step / many + late + (solid ? 0 : wobble(n + i, ti + voice.length, bar) * loose));
          if (pack) hit(ctx, pack, voice, t, loud, out, track.id + voice, set, rack); else { const g = ctx.createGain(), v = made ?? BACKUP[voice] ?? 'block'; if (set) swell(g.gain, loud ** 1.35, t, set); else g.gain.value = loud ** 1.35; g.connect(out); struck(v, how ?? 'x', t, g, ctx, track.args); }
          if (solid && !track.quiet && named) kicks.push(t); } }
    }
  });
  if (section.crash && !bar) { const track = beat.tracks.find(t => t.bus === 'drums' && sounds.get(t.pack)?.hits?.crash); if (track) hit(ctx, sounds.get(track.pack), 'crash', soon(t0), .8, board.channels.get(track.id).input, 'crash').g.gain.value = .3; }
  // Everything that shares the low end steps back for a moment when the kick lands.
  for (const t of kicks.sort((a, b) => a - b)) for (const track of beat.tracks) { const side = track.set?.pm, down = side ? setting(track.set, 'pma') / 100 : track.duck; if (!down) continue; const g = board.channels.get(track.id).duck.gain; g.setTargetAtTime(1 - down, t, .004); g.setTargetAtTime(1, t + .045, side ? .02 + setting(track.set, 'pmr') / 100 * .3 : track.back ?? .07); }
  if (section.open) { const [a, b] = section.open, f = k => a * (b / a) ** k, long = beat.bar * step; board.open.frequency.setValueAtTime(f(bar / section.bars), t0); board.open.frequency.exponentialRampToValueAtTime(f((bar + 1) / section.bars), t0 + long - .01); } else board.open.frequency.setValueAtTime(20000, t0);
}
// What stands in for a recording that didn't load.
const BACKUP = { kick: 'kick', snare: 'snare', rimshot: 'crack', stick: 'rim', rim: 'rim', clap: 'clap', claps: 'hands', hat: 'hat', open: 'hat', pedal: 'hat', ride: 'ride', bell: 'ride', crash: 'crash', shaker: 'shaker', tambourine: 'jingle', cowbell: 'bell', claves: 'wood', guiro: 'scrape', 808: '808', synthbass: 'bass', ebass: 'ebass', upright: 'upright', piano: 'piano', epiano: 'epiano', sax: 'sax', vibes: 'metal', bells: 'bells', guitar: 'electric' };
/** Opens or closes a track for a section. */
const gate = (board, beat, section, t) => { for (const track of beat.tracks) board.channels.get(track.id).gate.gain.setTargetAtTime(section.play[track.id] ? 1 : 0, Math.max(0, t - .012), .004); };
export const barTime = beat => beat.bar * 60 / beat.bpm / beat.per;
const load = async (ctx, beat) => new Map(await Promise.all([...new Set(beat.tracks.map(t => t.pack).filter(Boolean))].map(async p => [p, await getPack(ctx, p).catch(err => { console.error(err); return null; })])));

let audio = null, now = null;
/** Plays a beat until stopped, and returns at once: false if there is no sound here. It starts as soon as its recordings are in.
 *  length: steps in the loop being drawn. onStep(step, sounding) follows along, where sounding(i) says if track i is in this section.
 *  plays(i) is asked all the time, so tracks can be picked while it goes on. Once some are picked they play throughout.
 *  from: the section to start at. onStep also gets that section and how many steps into it we are.
 *  snap() is how many steps a change of tracks waits for: 0 for at once, or a beat's worth so it lands on the next beat. */
export function playBeat(beat, { length = beat.bar, onStep = () => {}, onStop = () => {}, plays = () => true, snap = () => 0, onError = () => {}, from = 0 } = {}) {
  stopBeat(); if (!window.AudioContext) return false; aloud(); audio ??= new AudioContext(); audio.resume();
  const me = now = { fader: audio.createGain(), timer: 0, onStop, started: false, fade: null, board: null }; me.fader.connect(audio.destination);
  load(audio, beat).then(sounds => {
    if (now !== me) return; const board = me.board = desk(audio, beat, me.fader, true), long = barTime(beat), step = long / beat.bar, ids = beat.tracks.map(t => t.id), bars = [], steps = [];
    let s = Math.min(from, beat.song.length - 1), b = 0, next = audio.currentTime + .1, on = beat.song[s], picked = '';
    me.started = true; if (me.fade) fadeBeat(...me.fade); for (const [, c] of board.channels) c.gate.gain.value = 0;
    const run = () => {
      const t = audio.currentTime;
      while (next < t + .4) { const section = beat.song[s]; playBar(audio, beat, sounds, board, section, b, next); if (picked === '') gate(board, beat, section, next); bars.push([next, section]); for (let n = 0; n < beat.bar; n++) steps.push([next + n * step, (b * beat.bar + n) % length, section, b * beat.bar + n]); next += long; if (++b >= section.bars) { b = 0; if (++s >= beat.song.length) s = beat.loop ?? 0; } }
      while (bars.length && bars[0][0] <= t) on = bars.shift()[1];
      const want = ids.map((_, i) => plays(i) ? 1 : 0), some = want.includes(0) ? want.join('') : '';
      if (some !== picked) { const grid = snap() * step, at = grid ? Math.max(t, next - Math.floor((next - t - .02) / grid) * grid - .012) : t; picked = some; ids.forEach((id, i) => { const g = board.channels.get(id).gate.gain; g.cancelScheduledValues(t); g.setTargetAtTime(some ? want[i] : on.play[id] ? 1 : 0, at, grid ? .004 : .012); }); if (!some) for (const [at, section] of bars) gate(board, beat, section, at); }
      let last = null; while (steps.length && steps[0][0] <= t) last = steps.shift(); if (last) onStep(last[1], i => picked ? want[i] === 1 : !!last[2].play[ids[i]], last[2], last[3]);
    };
    me.timer = setInterval(run, 25); run();
  }).catch(err => { console.error(err); if (now === me) { stopBeat(); onError(err); } });
  return true;
}
/** One step of one track, on its own, so a change can be heard while nothing plays. */
export async function taste(beat, i, step) {
  if (!window.AudioContext) return; aloud(); audio ??= new AudioContext(); audio.resume(); const track = beat.tracks[i], bar = Math.floor(step / beat.bar), at = step % beat.bar, one = { ...beat, bar: beat.bar, tracks: [{ ...track, clips: { A: typeof track.clips.A === 'string' ? track.clips.A.split('|')[bar].trim().split(/\s+/).filter(n => parseFloat(n) === at).map(n => n.replace(/^[\d.]+:/, '0:')).join(' ') : Object.fromEntries(Object.entries(track.clips.A).map(([k, line]) => [k, line.split('|')[bar][at].padEnd(beat.bar, '.')])) } }], song: [{ bars: 1, play: { [track.id]: 'A' } }] };
  const sounds = await load(audio, one).catch(() => null); if (!sounds || now) return; const board = desk(audio, one, audio.destination, true); playBar(audio, one, sounds, board, one.song[0], 0, audio.currentTime + .03); setTimeout(() => board.end(), 5000);
}
export function stopBeat() { if (!now) return; const { fader, timer, board, onStop } = now; now = null; clearInterval(timer); fader.gain.cancelScheduledValues(0); fader.gain.setTargetAtTime(0, audio.currentTime, .012); setTimeout(() => { board?.end(); fader.disconnect(); if (!now) audio.suspend(); }, 120); onStop(); }
/** Turns knobs on the beat that is playing: the settings of each of its tracks, and of the whole. */
export function tweakBeat(sets, master) { if (!now?.board) return; const { channels } = now.board; [...channels.values()].forEach((c, i) => { if (!c.rack || !sets[i]) return; c.rack.set(sets[i]); if (sets[i].pa !== undefined || c.panned) { c.panned = true; c.side.pan.setTargetAtTime((sets[i].pa ?? 0) / 50, audio.currentTime, .015); } }); if (master) now.board.master?.set(master); }
/** How loud each track is this moment, and the whole: { tracks: [0 to 1], master }, or null when nothing plays. */
export function loudNow() { if (!now?.board) return null; return { tracks: [...now.board.channels.values()].map(c => c.rack ? c.rack.loud * c.gate.gain.value : 0), master: now.board.master?.loud ?? 0 }; }
/** Glides the volume of whatever is playing. */
export function fadeBeat(to, seconds) { if (!now) return; if (!now.started) { now.fade = [to, seconds]; now.fader.gain.value = 0; return; } const g = now.fader.gain, t = audio.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + Math.max(.01, seconds)); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) stopBeat(); });

/** The whole beat once through, as audio. */
export async function renderBeat(beat, rate = 44100, only = null) {
  const long = barTime(beat), bars = beat.song.reduce((n, s) => n + s.bars, 0), ctx = new OfflineAudioContext(2, Math.ceil((bars * long + 2) * rate), rate), sounds = await load(ctx, beat), board = desk(ctx, beat);
  if (only) for (const [id, c] of board.channels) if (id !== only) c.gate.gain.value = 0;
  let t = .05; for (const section of beat.song) { if (!only) gate(board, beat, section, t); for (let b = 0; b < section.bars; b++) { playBar(ctx, beat, sounds, board, section, b, t); t += long; } }
  return ctx.startRendering();
}
