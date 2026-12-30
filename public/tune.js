// Live autotune. Finds the note being sung, then rebuilds the voice one vocal pulse at a time with the pulses closer together or further apart.
// Moving whole pulses keeps the shape of each one, so a voice changes note without turning into a chipmunk.
// This file runs inside the browser's audio engine (see voice.js), and as a plain class anywhere else.
const SIZE = 16384, MASK = SIZE - 1, LOW = 75, HIGH = 900;

export class Tuner {
  constructor(rate) {
    this.rate = rate; this.input = new Float32Array(SIZE); this.w = 0; this.most = Math.ceil(rate / LOW); this.idle = Math.round(rate * .005); this.period = this.idle; this.voiced = false; this.midi = 0; this.note = null; this.heard = 0;
    this.marks = [{ at: 0, period: this.idle, voiced: false }]; this.small = Math.max(1, Math.round(rate / 12000)); this.slow = new Float32Array(1024); this.dips = new Float32Array(Math.ceil(rate / this.small / LOW) + 2); this.setNotes(null);
    this.voices = ['lead', 'third', 'fifth', 'deep'].map(name => ({ name, next: this.most * 2, out: new Float32Array(SIZE), ratio: 1 }));
  }
  /** Which of the twelve notes may be sung, as 0 (C) to 11, or null for all of them. */
  setNotes(list) { const ok = new Set(list?.length ? list : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); this.notes = []; for (let n = 24; n < 108; n++) if (ok.has(n % 12)) this.notes.push(n); this.note = null; }

  /** The note being sung now. The first good match wins, because later ones are the same note counted twice (de Cheveigné and Kawahara's YIN). */
  listen() {
    const { input, slow, dips, small: k, w } = this, rate = this.rate / k, far = dips.length - 1, near = Math.floor(rate / HIGH), size = Math.min(slow.length, Math.round(rate * .021) + far), span = size - far; let loud = 0;
    for (let i = 0, at = w - size * k; i < size; i++) { let s = 0; for (let j = 0; j < k; j++) s += input[(at++) & MASK]; slow[i] = s / k; loud += slow[i] * slow[i]; }
    this.voiced = false; if (loud / size < 2e-6) return; let sum = 0, best = 0; dips[0] = 1;
    for (let lag = 1; lag <= far; lag++) { let d = 0; for (let i = 0; i < span; i++) { const x = slow[i] - slow[i + lag]; d += x * x; } sum += d; dips[lag] = d * lag / (sum || 1); }
    for (let lag = near; lag < far; lag++) if (dips[lag] < .16) { while (lag + 1 < far && dips[lag + 1] < dips[lag]) lag++; best = lag; break; }
    if (!best) return; this.voiced = true; const fine = this.sharpen(best * k); this.period = fine; this.midi = 69 + 12 * Math.log2(this.rate / fine / 440);
  }
  /** The same match again at full detail around a rough answer. */
  sharpen(rough) {
    const { input, w } = this, r = this.small + 1, span = Math.min(700, Math.round(rough * 1.5)), d = []; for (let lag = Math.round(rough) - r; lag <= Math.round(rough) + r; lag++) { let s = 0; for (let i = 0, at = w - span; i < span; i++, at++) { const x = input[at & MASK] - input[(at - lag) & MASK]; s += x * x; } d.push(s); }
    let i = 1; for (let n = 1; n < d.length - 1; n++) if (d[n] < d[i]) i = n; const a = d[i - 1], b = d[i], c = d[i + 1], bend = a - 2 * b + c; return Math.round(rough) - r + i + (bend > 0 ? Math.max(-.5, Math.min(.5, (a - c) / 2 / bend)) : 0);
  }
  /** Picks the note to land on. It holds on to the last one until the voice is clearly nearer another. */
  aim() {
    if (!this.voiced) { if (this.w - this.heard > this.rate * .12) this.note = null; for (const v of this.voices) v.ratio = 1; return; } this.heard = this.w;
    let k = 0; for (let i = 1; i < this.notes.length; i++) if (Math.abs(this.notes[i] - this.midi) < Math.abs(this.notes[k] - this.midi)) k = i;
    const was = this.note === null ? -1 : this.notes.indexOf(this.note); if (was >= 0 && Math.abs(this.notes[was] - this.midi) - Math.abs(this.notes[k] - this.midi) < .35) k = was; this.note = this.notes[k];
    // In a scale of seven, two steps up is a third and four is a fifth. With all twelve allowed it takes four and seven.
    const free = this.notes[12] - this.notes[0] === 12, up = n => this.notes[Math.min(this.notes.length - 1, k + n)], to = { lead: this.note, third: up(free ? 4 : 2), fifth: up(free ? 7 : 4), deep: this.note - 12 }; for (const v of this.voices) v.ratio = 2 ** ((to[v.name] - this.midi) / 12);
  }
  /** Marks one spot in every vocal pulse, always the same spot. */
  follow() {
    const { input, marks } = this; for (;;) {
      const last = marks.at(-1), p = this.voiced ? this.period : this.idle, reach = Math.round(p * .15), half = Math.round(p / 2); if (last.at + p + reach + half >= this.w) break; let at = Math.round(last.at + p);
      if (this.voiced) { let best = -Infinity, pick = at; for (let c = at - reach; c <= at + reach; c += 2) { let s = 0; for (let i = -half; i < half; i += 3) s += input[(c + i) & MASK] * input[(last.at + i) & MASK]; if (s > best) { best = s; pick = c; } } at = pick; }
      marks.push({ at, period: p, voiced: this.voiced });
    } while (marks.length > 90) marks.shift();
  }
  /** Lays pulses down until this voice is written as far as `end`. */
  lay(v, end) {
    const { input, marks, w } = this; for (;;) {
      const p = this.voiced ? this.period : this.idle; if (v.next - p >= end) return; const want = v.next - 2.1 * p - 64; let m = marks[0]; for (let i = marks.length - 1; i >= 0; i--) { const c = marks[i]; if (c.at + c.period > w) continue; if (Math.abs(c.at - want) < Math.abs(m.at - want)) m = c; else if (c.at < want) break; }
      const n = Math.round(m.period), ratio = m.voiced ? v.ratio : 1, centre = Math.round(v.next), gain = (m.voiced ? ratio ** -.5 : v.name === 'lead' ? 1 : 0); if (gain) for (let i = Math.max(-n, end - 128 - centre); i < n; i++) v.out[(centre + i) & MASK] += input[(m.at + i) & MASK] * gain * (.5 + .5 * Math.cos(Math.PI * i / n)); v.next += m.period / ratio;
    }
  }
  /** Takes one block of sound in and gives { lead, third, fifth, deep } back, a couple of vocal pulses later: 10 to 25 thousandths of a second. */
  run(block, outs) {
    for (let i = 0; i < block.length; i++) this.input[(this.w + i) & MASK] = block[i]; const from = this.w; this.w += block.length; if (this.w % 256 < block.length) { this.listen(); this.aim(); } this.follow();
    for (const v of this.voices) { this.lay(v, this.w); const o = outs[v.name]; for (let i = 0; i < block.length; i++) { const at = (from + i) & MASK; if (o) o[i] = v.out[at]; v.out[at] = 0; } }
  }
}

if (typeof registerProcessor === 'function') {
  registerProcessor('tuner', class extends AudioWorkletProcessor {
    constructor({ processorOptions: o }) { super(); this.tuner = new Tuner(sampleRate); if (o?.notes) this.tuner.setNotes(o.notes); this.quiet = new Float32Array(128); this.on = true; this.port.onmessage = e => { if (e.data === 'end') this.on = false; else this.tuner.setNotes(e.data); }; }
    process([[mic]], [lead, both, deep]) { this.tuner.run(mic ?? this.quiet, { lead: lead[0], third: both[0], fifth: both[1], deep: deep[0] }); return this.on; }
  });
  // Hands the voice to the page as it came in, with the exact moment it arrived.
  registerProcessor('tape', class extends AudioWorkletProcessor {
    constructor() { super(); this.on = false; this.n = 0; this.buffer = new Float32Array(1024); this.port.onmessage = e => { this.on = e.data; this.n = 0; }; }
    process([[mic]]) {
      if (this.on) { if (!this.n) this.frame = currentFrame; if (mic) this.buffer.set(mic, this.n); else this.buffer.fill(0, this.n, this.n + 128); this.n += 128; if (this.n === 1024) { this.port.postMessage({ frame: this.frame, data: this.buffer }, [this.buffer.buffer]); this.buffer = new Float32Array(1024); this.n = 0; } }
      return true;
    }
  });
}
