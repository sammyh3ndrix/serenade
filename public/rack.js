// A channel strip: the instrument's own filter and drive, then whichever effects are switched on. Works live and offline, and every knob can be turned while it plays.
import { ATTACK, EFFECTS, HZ, QUICK, RATE, ROOM, SLOW, TIMES, at } from './devices.js';

const pushed = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 5));
/** Noise that dies away, as the sound of a room. */
function room(ctx, seconds, damp) {
  const n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const k = i / n; low += (Math.random() * 2 - 1 - low) * (1 - damp * .9) * (1 - k * .6 * damp); d[i] = low * (1 - k) ** 3 * Math.min(1, i / 90); } } return b;
}

export function createRack(ctx, first, { bpm, live = false } = {}) {
  let set = {}, wired = '', wait = 0; const beat = 60 / bpm;
  const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f = 20000, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, shaper = curve => { const w = ctx.createWaveShaper(); w.curve = curve; w.oversample = '2x'; return w; }, osc = f => { const o = ctx.createOscillator(); o.frequency.value = f; o.start(); return o; };
  let fresh = true; const to = (param, v) => { if (fresh || !live) param.value = v; else param.setTargetAtTime(v, ctx.currentTime, .015); };
  /** Runs a sound through something and mixes it back in with itself. */
  const blend = (first, last) => { const into = gain(), out = gain(), dry = gain(), wet = gain(0); into.connect(dry).connect(out); into.connect(first); last.connect(wet).connect(out); return { into, out, dry: dry.gain, mix(v) { to(wet.gain, Math.sin(v / 100 * Math.PI / 2)); to(dry.gain, Math.cos(v / 100 * Math.PI / 2)); } }; };
  const MAKE = {
    wb() { const f = filter('lowpass'), lfo = osc(1), deep = gain(0); lfo.connect(deep).connect(f.detune); return { into: f, out: f, end: () => lfo.stop(), set(g) { to(lfo.frequency, 1 / (beat * TIMES[g('wbt')][1])); to(f.frequency, HZ(g('wbc'))); to(deep.gain, g('wbd') * 36); to(f.Q, .7 + g('wbq') * .16); } }; },
    eq() { const l = filter('lowshelf', 130), m = filter('peaking', 1000, .9), h = filter('highshelf', 5200); l.connect(m).connect(h); return { into: l, out: h, set(g) { to(l.gain, g('eql')); to(m.gain, g('eqm')); to(m.frequency, HZ(g('eqf'))); to(h.gain, g('eqh')); } }; },
    cp() { const c = ctx.createDynamicsCompressor(), up = gain(); c.knee.value = 6; c.connect(up); return { into: c, out: up, set(g) { to(c.threshold, g('cpt')); to(c.ratio, g('cpr')); to(c.attack, QUICK(g('cpa'))); to(c.release, Math.min(1, SLOW(g('cpl')))); to(up.gain, 10 ** (g('cpg') / 20)); } }; },
    ds() { const pre = gain(), tone = filter('lowpass'), post = gain(), b = blend(pre, post); pre.connect(shaper(pushed)).connect(tone).connect(post); return { ...b, set(g) { const k = .25 * 40 ** (g('dsd') / 100); to(pre.gain, k); to(post.gain, .75 / (1 + k * 1.2) ** .5); to(tone.frequency, HZ(g('dsn'))); b.mix(g('dsm')); } }; },
    bc() { const pre = gain(), tone = filter('lowpass'), b = blend(pre, tone); let step = null, had = 0; return { ...b, set(g) { const bits = g('bcb'); if (bits !== had) { had = bits; step?.disconnect(); if (step) pre.disconnect(step); const k = 2 ** (bits - 1); step = ctx.createWaveShaper(); step.curve = Float32Array.from({ length: 8193 }, (_, i) => Math.round((i / 4096 - 1) * k) / k); pre.connect(step).connect(tone); } to(tone.frequency, HZ(g('bcn'))); b.mix(g('bcm')); } }; },
    ch() { const inn = gain(), sum = gain(), b = blend(inn, sum), lfo = osc(1), turn = [1, -1].map((way, i) => { const d = ctx.createDelay(.1), deep = gain(0), p = ctx.createStereoPanner(); d.delayTime.value = .014 + i * .006; p.pan.value = way * .8; lfo.connect(deep).connect(d.delayTime); inn.connect(d).connect(p).connect(sum); return [deep, way]; }); return { ...b, end: () => lfo.stop(), set(g) { to(lfo.frequency, RATE(g('chr')) * .5); for (const [deep, way] of turn) to(deep.gain, way * g('chd') * .00006); b.mix(g('chm') * .75); } }; },
    dl() { const inn = gain(), sum = gain(), b = blend(inn, sum), a = ctx.createDelay(4), c = ctx.createDelay(4), tone = filter('lowpass'), back = gain(0), l = ctx.createStereoPanner(), r = ctx.createStereoPanner(); inn.connect(a); a.connect(tone).connect(back).connect(c); a.connect(l).connect(sum); c.connect(r).connect(sum); const again = gain(0); c.connect(again).connect(a); return { ...b, set(g) { const s = Math.min(3.9, beat * TIMES[g('dlt')][1]), f = g('dlb') / 100; to(a.delayTime, s); to(c.delayTime, s); to(back.gain, f); to(again.gain, f); to(tone.frequency, HZ(g('dln'))); to(l.pan, -g('dlw') / 100); to(r.pan, g('dlw') / 100); wetOnly(b, g('dlm')); } }; },
    rv() { const pre = ctx.createDelay(.2), low = filter('highpass'), c = ctx.createConvolver(), b = blend(pre, c); pre.connect(low).connect(c); let had = ''; const build = () => { c.buffer = room(ctx, ROOM(at(set, 'rvs')), at(set, 'rvd') / 100); }; return { ...b, end: () => clearTimeout(wait), set(g) { to(pre.delayTime, g('rvp') / 1000); to(low.frequency, HZ(g('rvc'))); const want = g('rvs') + '|' + g('rvd'); if (want !== had) { const first = !had; had = want; clearTimeout(wait); if (first || !live) build(); else wait = setTimeout(build, 140); } wetOnly(b, g('rvm')); } }; },
  };
  // Echo and reverb sit behind the sound, which stays as loud as it was until they take over.
  function wetOnly(b, v) { b.mix(v); to(b.dry, 1); }

  const into = gain(), low = filter('highpass', 10), tone = filter('lowpass'), wah = gain(0), clean = gain(), hard = gain(0), pre = gain(), level = gain(), shake = gain(0), body = gain(), out = gain(), meter = live ? ctx.createAnalyser() : null, slow = osc(2), bend = gain(0);
  into.connect(low).connect(tone); tone.connect(clean).connect(body); tone.connect(pre).connect(shaper(pushed)).connect(hard).connect(body); slow.connect(wah).connect(tone.detune); slow.connect(shake).connect(body.gain); slow.connect(bend); level.connect(out); if (meter) { meter.fftSize = 512; level.connect(meter); }
  const on = new Map(), wave = meter && new Float32Array(512);
  function wire() {
    const want = Object.keys(EFFECTS).filter(k => MAKE[k] && at(set, k)); if (want.join() === wired && !fresh) return; wired = want.join(); body.disconnect(); for (const [, e] of on) e.out.disconnect();
    for (const [k, e] of on) if (!want.includes(k)) { e.end?.(); on.delete(k); } for (const k of want) if (!on.has(k)) { const was = fresh; fresh = true; const e = MAKE[k](); on.set(k, e); e.set(key => at(set, key)); fresh = was; }
    let from = body; for (const k of want) { const e = on.get(k); from.connect(e.into); from = e.out; } from.connect(level);
  }
  const rack = {
    into, out, /** Bends the pitch of whatever source it is connected to. */ bend, /** Moves the filter of a single note. */ wah,
    set(next) {
      set = next ?? {}; const g = k => at(set, k); wire(); for (const [, e] of on) e.set(g);
      to(low.frequency, g('hp') ? HZ(g('hp')) : 10); to(tone.frequency, g('ev') ? 20000 : HZ(g('co'))); to(tone.Q, g('ev') ? .7 : .7 + g('rs') * .17); to(slow.frequency, RATE(g('lr'))); to(wah.gain, g('lf') * 30); to(bend.gain, g('vb') * .9); to(shake.gain, g('tr') / 200); to(body.gain, 1 - g('tr') / 200);
      const d = g('dr') / 100, k = .3 * 30 ** d; to(pre.gain, k); to(hard.gain, d ? .8 * Math.min(1, d * 3) / (1 + k * 1.3) ** .5 : 0); to(clean.gain, d ? 1 - Math.min(1, d * 3) : 1); to(level.gain, g('mu') || g('vo') <= -40 ? 0 : 10 ** (g('vo') / 20)); fresh = false;
    },
    /** How loud it is right now, 0 to 1. */ get loud() { meter.getFloatTimeDomainData(wave); let top = 0; for (const v of wave) top = Math.max(top, Math.abs(v)); return top; },
    end() { slow.stop(); for (const [, e] of on) e.end?.(); clearTimeout(wait); },
  };
  rack.set(first); return rack;
}

/** Shapes one note: how it starts, how it ends, and a filter that opens and closes with it. Returns where the note should go. */
export function shape(ctx, set, rack, t, out) {
  const amount = at(set, 'ev'); if (!amount) return out; const f = ctx.createBiquadFilter(), base = HZ(at(set, 'co')), top = Math.min(20000, base * 2 ** (amount / 100 * 7)); f.type = 'lowpass'; f.Q.value = .7 + at(set, 'rs') * .17;
  f.frequency.setValueAtTime(top, t + ATTACK(at(set, 'at')) * .5); f.frequency.setTargetAtTime(base, t + ATTACK(at(set, 'at')) * .5 + .002, .015 + (at(set, 'ed') / 100) ** 2 * .6); rack?.wah.connect(f.detune); f.connect(out); return f;
}
