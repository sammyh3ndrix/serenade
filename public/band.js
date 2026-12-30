// A small synthesized band. Plays a groove (see grooves.js) with no samples to download.
let noiseBuffer, plucks = new Map(), shaper;

const hz = midi => 440 * 2 ** ((midi - 69) / 12);

function noiseOf(ctx) {
  if (noiseBuffer?.sampleRate === ctx.sampleRate) return noiseBuffer;
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

// Level that jumps up and fades out.
function fade(ctx, out, t, level, length, attack = .001) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(level, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + attack + length);
  g.connect(out);
  return g;
}
function hiss(ctx, out, t, level, length, type, freq, q = .7, attack = .001) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noiseOf(ctx); f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f).connect(fade(ctx, out, t, level, length, attack));
  s.start(t, Math.random()); s.stop(t + attack + length + .02);
}
function tone(ctx, out, t, level, length, from, to = from, type = 'sine', bend = .06, attack = .001) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(from, t);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + bend);
  o.connect(fade(ctx, out, t, level, length, attack)); o.start(t); o.stop(t + attack + length + .02);
}

// Struck things. c is how it is struck: x main, o the other (low or open) sound, - a light touch. r, t and q roll 2, 3 or 4 hits into the step.
const ROLL = { r: 2, t: 3, q: 4 };
const STRUCK = {
  kick: (c, t, out, ctx) => { const v = c === '-' ? .4 : .85; tone(ctx, out, t, v, .32, 150, 46, 'sine', .09); hiss(ctx, out, t, v * .12, .02, 'highpass', 2500); },
  snare: (c, t, out, ctx) => { const v = c === '-' ? .13 : .5; hiss(ctx, out, t, v, .16, 'bandpass', 2200, .5); tone(ctx, out, t, v * .7, .1, 230, 170); },
  crack: (c, t, out, ctx) => { const v = c === '-' ? .16 : .55; hiss(ctx, out, t, v, .13, 'bandpass', 2700, .45); hiss(ctx, out, t, v * .55, .2, 'highpass', 5200); tone(ctx, out, t, v * .9, .09, 290, 185, 'triangle', .03); },
  tick: (c, t, out, ctx) => { const v = c === '-' ? .17 : .36, l = c === 'o' ? .22 : .032; hiss(ctx, out, t, v, l, 'highpass', 9000); hiss(ctx, out, t, v * .7, l * .8, 'bandpass', 6800, 3); },
  clap: (c, t, out, ctx) => { const v = c === '-' ? .4 : 1.2; for (const d of [0, .011, .022]) hiss(ctx, out, t + d, v, d > .02 ? .14 : .02, 'bandpass', 1500, 1.1); },
  hands: (c, t, out, ctx) => { const v = c === '-' ? .5 : 1.5; for (const d of [0, .006, .015, .021]) hiss(ctx, out, t + d, v * .8, .045, 'bandpass', 1100 + d * 26000, 1.6); },
  rim: (c, t, out, ctx) => { const v = c === '-' ? .12 : .34; tone(ctx, out, t, v, .035, 1700, 1500, 'triangle'); tone(ctx, out, t, v, .03, 820, 800, 'square'); },
  hat: (c, t, out, ctx) => hiss(ctx, out, t, c === '-' ? .16 : .33, c === 'o' ? .26 : .05, 'highpass', 8000),
  ride: (c, t, out, ctx) => { const v = c === '-' ? .1 : .19; hiss(ctx, out, t, v, .3, 'highpass', 6500); tone(ctx, out, t, v * .35, .35, 3230, 3230, 'square'); },
  crash: (c, t, out, ctx) => hiss(ctx, out, t, .22, 1.3, 'highpass', 4200),
  brush: (c, t, out, ctx) => hiss(ctx, out, t, c === '-' ? .12 : .29, c === 'o' ? .3 : .12, 'bandpass', 3800, .5, c === 'o' ? .06 : .01),
  shaker: (c, t, out, ctx) => hiss(ctx, out, t, c === '-' ? .13 : .32, .05, 'bandpass', 6500, 1.1, .014),
  scrape: (c, t, out, ctx) => { const n = c === '-' ? 2 : 6; for (let i = 0; i < n; i++) hiss(ctx, out, t + i * .013, c === '-' ? .4 : .65, .012, 'bandpass', 4200 + i * 180, 2.4); },
  bell: (c, t, out, ctx) => { const f = c === 'o' ? 560 : 830, v = c === '-' ? .05 : .13; tone(ctx, out, t, v, .2, f, f, 'square'); tone(ctx, out, t, v * .7, .16, f * 1.48, f * 1.48, 'square'); },
  wood: (c, t, out, ctx) => tone(ctx, out, t, c === '-' ? .14 : .45, .06, c === 'o' ? 1250 : 2350),
  block: (c, t, out, ctx) => tone(ctx, out, t, c === '-' ? .2 : .55, .1, c === 'o' ? 420 : 640, c === 'o' ? 380 : 590, 'triangle'),
  triangle: (c, t, out, ctx) => { const l = c === '-' ? .05 : .6, v = c === '-' ? .07 : .12; for (const f of [4100, 5630, 8270]) tone(ctx, out, t, v, l, f); },
  jingle: (c, t, out, ctx) => { hiss(ctx, out, t, c === '-' ? .08 : .2, .12, 'highpass', 6000, 3); if (c === 'o') tone(ctx, out, t, .5, .16, 170, 130); },
  castanet: (c, t, out, ctx) => { tone(ctx, out, t, c === '-' ? .1 : .3, .03, 1900, 1500, 'triangle'); hiss(ctx, out, t, .16, .02, 'bandpass', 3100, 2); },
  stomp: (c, t, out, ctx) => { tone(ctx, out, t, .7, .16, 105, 60); hiss(ctx, out, t, .16, .06, 'lowpass', 420); },
  gong: (c, t, out, ctx) => { const f = c === 'o' ? 128 : c === '-' ? 192 : 66; [1, 1.47, 2.09, 2.76].forEach((r, i) => tone(ctx, out, t, .36 / (i + 1), 2.6 / (1 + i * .5), f * r, f * r * .995, 'sine', 1, .012)); },
  cymbals: (c, t, out, ctx) => { hiss(ctx, out, t, c === '-' ? .1 : .26, c === 'o' ? .7 : .1, 'bandpass', 5200, .8); tone(ctx, out, t, .06, c === 'o' ? .5 : .1, 1180, 1210, 'square'); },
  tabla: (c, t, out, ctx) => { if (c === 'o') tone(ctx, out, t, .7, .34, 84, 128, 'sine', .2); const v = c === '-' ? .12 : .34; tone(ctx, out, t, v, .22, 415); tone(ctx, out, t, v * .5, .13, 830); hiss(ctx, out, t, v * .4, .014, 'highpass', 3000); },
  noise: (c, t, out, ctx) => hiss(ctx, out, t, c === '-' ? .35 : .8, .5, 'bandpass', 500 + Math.random() * 3200, 4, .05),
  scratch: (c, t, out, ctx) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noiseOf(ctx); f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(c === 'o' ? 500 : 2900, t + .09); s.connect(f).connect(fade(ctx, out, t, 2.2, .13, .01)); s.start(t); s.stop(t + .2); },
  // Any hand or stick drum: skin:high/low/ring
  skin: (c, t, out, ctx, [hi = 300, lo = 190, ring = .2]) => {
    const f = c === 'o' ? lo : hi, v = c === '-' ? .16 : c === 'o' ? .75 : .55, l = c === 'o' ? ring * 1.5 : ring;
    tone(ctx, out, t, v, l, f * 1.35, f, 'sine', .03); tone(ctx, out, t, v * .3, l * .5, f * 1.6); hiss(ctx, out, t, v * .3, .02, 'bandpass', Math.min(5000, f * 9), .8);
  },
};

// Plucked string (Karplus-Strong), rendered once per note and kept.
function pluck(ctx, midi, bright, ring) {
  const key = `${ctx.sampleRate}/${midi}/${bright}/${ring}`;
  if (plucks.has(key)) return plucks.get(key);
  const rate = ctx.sampleRate, f = hz(midi), size = Math.floor(rate / f - .5), length = Math.floor(rate * ring), buffer = ctx.createBuffer(1, length, rate), d = buffer.getChannelData(0);
  const line = new Float32Array(size), loss = .001 ** (1 / (f * ring));
  let last = 0, mean = 0;
  for (let i = 0; i < size; i++) { last += bright * (Math.random() * 2 - 1 - last); line[i] = last; mean += last / size; }
  let peak = 0; for (let i = 0; i < size; i++) { line[i] -= mean; peak = Math.max(peak, Math.abs(line[i])); }
  for (let i = 0, p = 0; i < length; i++) { const next = (p + 1) % size, v = line[p]; d[i] = v / peak * Math.min(1, (length - i) / 800); line[p] = loss * .5 * (v + line[next]); p = next; }
  // The loop can only be a whole number of samples long, so playback speed makes up the difference in pitch.
  const made = { buffer, speed: f * (size - .5) / rate };
  plucks.set(key, made);
  return made;
}
const string = (level, bright, ring, cut = 9000) => (midi, t, hold, out, ctx) => {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); const made = pluck(ctx, midi, bright, ring); s.buffer = made.buffer; s.playbackRate.value = made.speed; f.frequency.value = cut;
  const g = ctx.createGain(), end = t + Math.min(ring, hold + .25); g.gain.setValueAtTime(level, t); g.gain.setValueAtTime(level, Math.max(t, end - .12)); g.gain.linearRampToValueAtTime(0, end);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(end + .02);
};

// Everything else: stacked oscillators through a filter, struck (falls away) or held (stays up).
const synth = ({ waves, level, attack = .005, fall = 0, release = .08, cut = 12000, open = 1, vibrato = 0, glide = 0, drive = false, breath = 0, tremble = 0, formant = 0 }) => (midi, t, hold, out, ctx) => {
  const g = ctx.createGain(), f = ctx.createBiquadFilter(), base = hz(midi), length = fall ? Math.min(fall, hold + release * 2 + .1) : hold, end = t + length + release;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(level, t + Math.min(attack, length * .7));
  if (fall) g.gain.exponentialRampToValueAtTime(.0001, t + attack + fall); else { g.gain.setValueAtTime(level, Math.max(t + attack, t + length)); g.gain.linearRampToValueAtTime(.0001, Math.max(t + attack, t + length) + release); }
  f.frequency.setValueAtTime(cut * open, t); if (open !== 1) f.frequency.exponentialRampToValueAtTime(cut, t + .16);
  let tail = f;
  if (drive) { shaper ??= Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 5)); const w = ctx.createWaveShaper(); w.curve = shaper; f.connect(w); tail = w; }
  if (formant) { const m = ctx.createGain(); for (const [freq, amount] of formant) { const b = ctx.createBiquadFilter(), v = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = freq; b.Q.value = 5; v.gain.value = amount; f.connect(b).connect(v).connect(m); } tail = m; }
  tail.connect(g).connect(out);
  let wobble;
  if (vibrato) { const l = ctx.createOscillator(); wobble = ctx.createGain(); l.frequency.value = 5.4; wobble.gain.setValueAtTime(0, t); wobble.gain.linearRampToValueAtTime(vibrato, t + .3); l.connect(wobble); l.start(t); l.stop(end + .4); }
  if (tremble) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = tremble; a.gain.value = level * .45; l.connect(a).connect(g.gain); l.start(t); l.stop(t + length); }
  for (const [type, ratio, amount, cents = 0] of waves) {
    const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.detune.value = cents; v.gain.value = amount;
    o.frequency.setValueAtTime(base * ratio * (glide ? 2 ** (glide / 12) : 1), t); if (glide) o.frequency.exponentialRampToValueAtTime(base * ratio, t + .07);
    wobble?.connect(o.detune); o.connect(v).connect(f); o.start(t); o.stop((fall ? t + attack + fall : end) + .3);
  }
  if (breath) hiss(ctx, out, t, breath, Math.min(.3, length + .05), 'bandpass', Math.min(9000, base * 2), 1.5, .03);
};
const AH = [[730, 2.6], [1090, 1.5], [2440, .5]], saw = n => [['sawtooth', 1, n, -7], ['sawtooth', 1, n, 7]];

// [lowest note, how to play it]. In a pattern, 0-9 then a-z count semitones up from that note.
// Every lowest note is a C, so the same number is the same note on every instrument.
const PLAYED = {
  808: [36, synth({ waves: [['sine', 1, 1], ['triangle', 1, .25]], level: .62, fall: 1.2, glide: 7 })],
  dirt808: [36, synth({ waves: [['sine', 1, .8], ['triangle', 1, .3]], level: .36, fall: 1.1, glide: 7, drive: true })],
  sub: [36, synth({ waves: [['sine', 1, 1], ['sine', 2, .2]], level: .54 })],
  bass: [36, synth({ waves: [['sawtooth', 1, .55], ['square', 1, .3]], level: .4, fall: .6, cut: 420, open: 4 })],
  wobble: [36, synth({ waves: [...saw(.5), ['sine', 1, .7]], level: .21, cut: 700, tremble: 7 })],
  ebass: [36, synth({ waves: [['triangle', 1, 1], ['sine', 2, .25]], level: .58, fall: .95, cut: 900, open: 2.5 })],
  slap: [36, synth({ waves: [['sawtooth', 1, .7], ['triangle', 1, .5]], level: .4, fall: .35, cut: 700, open: 8 })],
  upright: [36, string(.7, .22, 1.3, 1300)],
  guitar: [48, string(.42, .6, 1.6)], nylon: [48, string(.6, .28, 1.4, 4200)], banjo: [60, string(.42, .95, .55)], harp: [60, string(.5, .5, 1.8)], koto: [60, string(.4, .8, 1.3)],
  sitar: [48, string(.36, 1, 2)], oud: [48, string(.6, .4, 1, 3600)], mandolin: [60, string(.42, .85, .6)], harpsichord: [60, string(.36, 1, .8)], electric: [48, string(.35, .5, 1.2, 3400)],
  muted: [48, string(.45, .4, .16, 2400)],
  power: [48, synth({ waves: saw(.42), level: .17, cut: 2300, drive: true, release: .05 })], chug: [36, synth({ waves: saw(.5), level: .26, fall: .13, cut: 1100, drive: true })],
  piano: [60, synth({ waves: [['triangle', 1, .8], ['sine', 2, .3], ['sine', 3, .12], ['sine', 4, .05]], level: .38, fall: 1.4, cut: 5200 })],
  epiano: [60, synth({ waves: [['sine', 1, 1], ['sine', 2, .14], ['sine', 7, .06]], level: .2, fall: 1.7 })],
  organ: [60, synth({ waves: [['sine', .5, .5], ['sine', 1, .7], ['sine', 2, .45], ['sine', 3, .25], ['sine', 4, .15]], level: .13, attack: .012 })],
  accordion: [60, synth({ waves: [['sawtooth', 1, .4, -9], ['sawtooth', 1, .4, 9], ['square', 1, .2]], level: .15, attack: .03, cut: 2900 })],
  harmonica: [72, synth({ waves: [['square', 1, .4], ['sawtooth', 1, .4]], level: .13, attack: .04, cut: 2600, vibrato: 14 })],
  strings: [60, synth({ waves: saw(.5), level: .19, attack: .09, release: .22, cut: 3000, vibrato: 9 })], tremolo: [60, synth({ waves: saw(.5), level: .18, attack: .05, release: .2, cut: 3000, tremble: 11 })],
  cello: [48, synth({ waves: saw(.5), level: .24, attack: .06, release: .15, cut: 1500, vibrato: 9 })], pizzicato: [60, string(.46, .3, .35, 3000)],
  fiddle: [72, synth({ waves: [['sawtooth', 1, .8]], level: .15, attack: .03, release: .05, cut: 3800, vibrato: 14 })],
  brass: [60, synth({ waves: saw(.5), level: .2, attack: .035, cut: 2100, open: .5 })], tuba: [36, synth({ waves: [['sawtooth', 1, .7], ['sine', 1, .5]], level: .42, attack: .02, cut: 520, release: .05 })],
  sax: [60, synth({ waves: [['sawtooth', 1, .6], ['square', 1, .25]], level: .18, attack: .03, cut: 2000, vibrato: 11, breath: .03 })],
  flute: [72, synth({ waves: [['sine', 1, 1], ['sine', 2, .14]], level: .2, attack: .05, vibrato: 11, breath: .07 })], reed: [60, synth({ waves: [['square', 1, .4], ['sawtooth', 1, .5]], level: .12, attack: .02, cut: 3400, vibrato: 12 })],
  pipes: [60, synth({ waves: [['sawtooth', 1, .6], ['square', 1, .3]], level: .11, attack: .02, release: .03, cut: 4200 })],
  choir: [60, synth({ waves: [['sawtooth', 1, .5, -10], ['sawtooth', 1, .5, 10], ['sawtooth', 1, .4]], level: .30, attack: .1, release: .25, formant: AH, vibrato: 10 })],
  voice: [60, synth({ waves: [['sawtooth', 1, .9]], level: .38, attack: .05, release: .1, formant: AH, vibrato: 16 })], throat: [36, synth({ waves: [['sawtooth', 1, 1]], level: .5, attack: .1, formant: [[520, 2], [1250, 3], [1700, 1]], vibrato: 4 })],
  drone: [48, synth({ waves: [['sawtooth', 1, .4, -4], ['sawtooth', 1, .4, 4], ['sine', .5, .5]], level: .16, attack: .3, release: .3, cut: 1300 })],
  didgeridoo: [36, synth({ waves: [['sawtooth', 1, 1]], level: .5, attack: .04, cut: 1500, tremble: 5, formant: [[300, 2.5], [900, 1.5], [1500, .8]] })],
  pad: [60, synth({ waves: [...saw(.4), ['sine', .5, .4]], level: .17, attack: .35, release: .5, cut: 1500 })], glass: [72, synth({ waves: [['sine', 1, 1], ['sine', 2.01, .3], ['sine', 3.02, .1]], level: .125, attack: .12, release: .6 })],
  lead: [60, synth({ waves: saw(.5), level: .16, cut: 4200, release: .06 })], square: [60, synth({ waves: [['square', 1, .6]], level: .19, release: .02, cut: 7000 })], stab: [60, synth({ waves: saw(.5), level: .25, fall: .28, cut: 1800, open: 3 })],
  acid: [36, synth({ waves: [['sawtooth', 1, .8]], level: .27, fall: .3, cut: 500, open: 8 })], arp: [60, synth({ waves: [['sawtooth', 1, .5], ['square', 1, .3, 6]], level: .24, fall: .3, cut: 2200, open: 2.5 })],
  supersaw: [60, synth({ waves: [['sawtooth', 1, .3, -19], ['sawtooth', 1, .3, -8], ['sawtooth', 1, .34], ['sawtooth', 1, .3, 9], ['sawtooth', 1, .3, 20]], level: .13, attack: .012, release: .16, cut: 6500 })],
  pluck: [60, synth({ waves: [['sawtooth', 1, .45, -9], ['sawtooth', 1, .45, 9], ['square', 2, .16]], level: .27, fall: .34, cut: 2900, open: 3.4 })],
  bells: [72, synth({ waves: [['sine', 1, 1], ['sine', 2.76, .4], ['sine', 5.4, .16]], level: .125, fall: 1.4 })], metal: [60, synth({ waves: [['sine', 1, 1], ['sine', 1.006, .7], ['sine', 2.71, .45], ['sine', 5.15, .16]], level: .13, fall: 1.1 })],
  mallet: [60, synth({ waves: [['sine', 1, 1], ['sine', 3.95, .3], ['sine', 9.2, .06]], level: .42, fall: .32 })], kalimba: [60, synth({ waves: [['sine', 1, 1], ['sine', 5.8, .14], ['triangle', 1, .2]], level: .36, fall: .8 })],
  steelpan: [72, synth({ waves: [['sine', 1, 1], ['sine', 2, .5], ['sine', 3.01, .22]], level: .26, fall: .5 })], log: [36, synth({ waves: [['sine', 1, 1], ['triangle', 2, .2]], level: .62, fall: .45, glide: 5 })],
  timpani: [36, synth({ waves: [['sine', 1, 1], ['sine', 1.5, .4], ['sine', 2, .2]], level: .62, fall: 1.1, glide: 1 })],
};
export const VOICES = new Set([...Object.keys(STRUCK), ...Object.keys(PLAYED)]);
export const isPitched = voice => voice in PLAYED;
export const lowest = voice => PLAYED[voice]?.[0];

const CHORDS = { M: [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], sus: [0, 5, 7], 8: [0, 12] };
// d and n pick major or minor for each chord, as they fall in a major (d) or minor (n) key.
const chordAt = (kind, n) => kind === 'd' ? CHORDS[[2, 4, 9].includes(n % 12) ? 'm' : 'M'] : kind === 'n' ? CHORDS[[3, 8, 10].includes(n % 12) ? 'M' : 'm'] : CHORDS[kind] ?? [0];

export const hits = (part, step) => { const c = part.steps[step % part.steps.length]; return c === '.' || c === '_' ? null : c; };
const heldFor = (steps, i) => { let n = 1; while (n < steps.length && steps[(i + n) % steps.length] === '_') n++; return n; };

export function strike(ctx, out, part, step, t, stepLength) {
  const c = hits(part, step);
  if (!c) return;
  if (!isPitched(part.voice)) {
    const n = ROLL[c]; if (!n) return STRUCK[part.voice](c, t, out, ctx, part.args);
    for (let i = 0; i < n; i++) STRUCK[part.voice](i ? '-' : 'x', t + i * stepLength / n, out, ctx, part.args);
    return;
  }
  const [low, play] = PLAYED[part.voice], n = parseInt(c, 36), notes = chordAt(part.chord, n), hold = heldFor(part.steps, step % part.steps.length) * stepLength * .92;
  if (notes.length > 1) { const g = ctx.createGain(); g.gain.value = notes.length > 3 ? .5 : .58; g.connect(out); out = g; }
  // Strummed chords are spread very slightly, the way a hand crosses the strings.
  notes.forEach((up, i) => play(low + (part.shift ?? 0) + n + up, t + i * (part.voice === 'guitar' || part.voice === 'nylon' ? .011 : 0), hold, out, ctx));
}

// Shared output: a little room sound, and a limiter so a full band never clips.
export function mixer(ctx) {
  const input = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver(), limit = ctx.createDynamicsCompressor(), soft = ctx.createWaveShaper(), n = Math.floor(ctx.sampleRate * 1.3), echo = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = echo.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  room.buffer = echo; input.gain.value = .62; wet.gain.value = .16; limit.threshold.value = -9; limit.ratio.value = 8; limit.attack.value = .002; limit.release.value = .12;
  input.connect(limit); input.connect(wet).connect(room).connect(limit); // The limiter lets the very start of a drum through, so round those peaks off instead of clipping them.
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = (i / 1024 - 1) * 1.6; return .9 * Math.tanh(x); }); const pre = ctx.createGain(); pre.gain.value = 1 / 1.6; limit.connect(pre).connect(soft).connect(ctx.destination);
  return input;
}

export const lengthOf = groove => Math.max(...groove.parts.map(p => p.steps.length));
export const stepTime = groove => 60 / groove.bpm / groove.per;

// Which instruments land like a drum, and which crack like a snare. Scenes move to these.
export const THUMP = /^(kick|stomp|gong|timpani|tabla|skin|808|dirt808|sub|log)$/, CRACK = /^(snare|crack|clap|hands|rim|block|wood|castanet|cymbals|bell)$/;

let audio, desk, session = null;
export function stopGroove() {
  if (!session) return;
  const ended = session; session = null;
  clearInterval(ended.timer); ended.bus.disconnect(); audio.suspend(); ended.onStop();
}
/** Glides the volume of whatever is playing. */
export function fadeGroove(to, seconds) {
  if (!session) return;
  const g = session.bus.gain, t = audio.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + seconds);
}
// `plays(index)` is asked at every step, so parts can be muted while the groove keeps going.
export function playGroove(groove, onStep, onStop, plays = () => true) {
  stopGroove();
  const Audio = window.AudioContext;
  if (!Audio) return false;
  if (!audio) { audio = new Audio(); desk = mixer(audio); }
  audio.resume();
  const length = stepTime(groove), total = lengthOf(groove), bus = audio.createGain(), me = { onStop, bus, timer: 0 }, queue = [];
  bus.connect(desk);
  let step = 0, next = audio.currentTime + .1;
  // Schedule slightly ahead of time; timers alone are too jittery for rhythm.
  const run = () => {
    while (next < audio.currentTime + .2) {
      const t = next + (groove.swing && step % 2 ? length * .3 : 0);
      groove.parts.forEach((part, i) => { if (plays(i)) strike(audio, bus, part, step, t, length); });
      queue.push([t, step]); next += length; step = (step + 1) % total;
    }
    let now = -1;
    while (queue.length && queue[0][0] <= audio.currentTime) now = queue.shift()[1];
    if (now >= 0) onStep(now);
  };
  me.timer = setInterval(run, 25); session = me; run();
  return true;
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) stopGroove(); });
