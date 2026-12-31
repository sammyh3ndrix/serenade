// Voice effects, and your microphone live through them. Nothing is sent anywhere, and nothing is kept unless you record (see booth.js).
import { curve, space } from './studio.js';

/** What a finger can add to a voice: [name, color]. */
export const EFFECTS = { tune: ['Autotune', '#ff5a36'], harmony: ['Harmonies', '#ffb52e'], echo: ['Echo', '#2fe0b8'], reverb: ['Reverb', '#7fa0ff'], drive: ['Distortion', '#ff4fa3'], deep: ['Deep voice', '#a873ff'], radio: ['Old radio', '#d8e35c'], wide: ['Wide', '#62d0ff'] };
/** Loads what the effects and the recorder need into an audio context, live or offline. */
export const ready = ctx => ctx.audioWorklet.addModule(new URL('./tune.js', import.meta.url));
const squeeze = (ctx, threshold, ratio, attack, release) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = threshold; c.ratio.value = ratio; c.attack.value = attack; c.release.value = release; return c; };

/** Every effect there is, wired up and waiting. Connect a dry voice to `into` and `out` to wherever it goes. notes: what autotune may land on. bpm: sets the echo. */
export function effects(ctx, { notes = null, bpm = 100 } = {}) {
  const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, shape = k => { const w = ctx.createWaveShaper(); w.curve = curve(k); w.oversample = '2x'; return w; }, delay = (s, most = 2) => { const d = ctx.createDelay(most); d.delayTime.value = s; return d; };
  const turns = {}; /** A gain that opens when an effect is on, or closes if it is the plain sound the effect replaces. */ const when = (name, on = 1, off = 0) => { const g = gain(off); (turns[name] ??= []).push([g.gain, on, off]); return g; };
  const beat = b => { let s = 45 / b; while (s > .6) s /= 2; return s; }; // echoes fall three quarters of a beat apart

  const into = filter('highpass', 85), clean = into.connect(squeeze(ctx, -24, 3, .004, .12)), tuner = new AudioWorkletNode(ctx, 'tuner', { numberOfInputs: 1, numberOfOutputs: 3, outputChannelCount: [1, 2, 1], channelCount: 1, channelCountMode: 'explicit', processorOptions: { notes } }), voice = gain();
  clean.connect(tuner); clean.connect(when('tune', 0, 1)).connect(voice); tuner.connect(when('tune'), 0).connect(voice); tuner.connect(when('harmony', .5), 1).connect(voice); tuner.connect(when('deep', .8), 2).connect(voice);
  const rough = gain(); voice.connect(when('drive', 0, 1)).connect(rough); voice.connect(when('drive', 3.2)).connect(filter('highpass', 140)).connect(shape(5)).connect(filter('lowpass', 5200)).connect(gain(.17)).connect(rough);
  const body = gain(), out = gain(); rough.connect(when('radio', 0, 1)).connect(body); rough.connect(when('radio', 2.4)).connect(filter('highpass', 520, 1.1)).connect(filter('lowpass', 2700, 1.4)).connect(shape(2.4)).connect(gain(.4)).connect(body); body.connect(out);
  const line = delay(beat(bpm)), back = gain(.38); body.connect(when('echo', .45)).connect(line).connect(filter('lowpass', 3600)).connect(back).connect(line); line.connect(out);
  body.connect(when('reverb', .9)).connect(filter('highpass', 240)).connect(space(ctx, 2.6, .5, .028)).connect(out);
  for (const [s, pan] of [[.013, -1], [.021, 1]]) { const p = ctx.createStereoPanner(); p.pan.value = pan; body.connect(when('wide', .5)).connect(delay(s)).connect(p).connect(out); }
  return {
    into, out,
    /** names: every effect that should be on, from time `at`. sharp: jump there instead of gliding, for before the voice starts. */
    use(names, at = ctx.currentTime, sharp = false) { for (const [name, all] of Object.entries(turns)) for (const [param, on, off] of all) { const v = names.has(name) ? on : off; if (sharp) param.setValueAtTime(v, at); else param.setTargetAtTime(v, at, .018); } },
    fit(notes, bpm) { tuner.port.postMessage(notes); line.delayTime.setTargetAtTime(beat(bpm), ctx.currentTime, .05); },
    end() { tuner.port.postMessage('end'); tuner.disconnect(); out.disconnect(); },
  };
}

/** onhowl: the speakers were feeding back into the mic, so the voice was muted. onend: the mic went away.
 *  speakers: ask the browser to take the beat back out of the mic, for when there are no headphones. mic: a device id. volume: how loud you hear yourself. */
export async function openVoice({ onhowl, onend, speakers = false, mic: id = '', volume = 1 }) {
  // The browser's own clean-up is meant for calls: it thins out singing and adds delay, so it stays off unless the beat has to be taken out.
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: speakers, noiseSuppression: false, autoGainControl: false, channelCount: 1, ...(id && { deviceId: { exact: id } }) }, video: false });
  // Tells an iPhone to keep the speakers on while the mic is, and any phone not to fall asleep in the middle of a take.
  if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; let awake = null, closed = false; navigator.wakeLock?.request('screen').then(w => { if (closed) w.release(); else awake = w; }, () => {});
  function rest() { closed = true; awake?.release(); awake = null; if (navigator.audioSession) navigator.audioSession.type = 'playback'; }
  let ctx; try { ctx = new AudioContext({ latencyHint: 'interactive' }); await ready(ctx); await ctx.resume(); } catch (err) { mic.getTracks().forEach(t => t.stop()); ctx?.close(); rest(); throw err; }
  const from = ctx.createMediaStreamSource(mic), chain = effects(ctx), loud = ctx.createGain(), limit = squeeze(ctx, -6, 20, .001, .08), meter = ctx.createAnalyser(), ear = ctx.createAnalyser(), tape = new AudioWorkletNode(ctx, 'tape', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
  from.connect(chain.into); chain.out.connect(limit).connect(loud).connect(ctx.destination); loud.gain.value = volume; limit.connect(meter); meter.fftSize = ear.fftSize = 1024; from.connect(ear); from.connect(tape);

  let level = 0, peak = 0, hot = 0, shut = false, listen = null; const wave = new Float32Array(1024), tones = new Float32Array(512), track = mic.getAudioTracks()[0], timer = setInterval(() => {
    meter.getFloatTimeDomainData(wave); level = Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / wave.length);
    // A voice has many tones in it, however loud. A howl reaches the mic as one loud tone, so a second of that means the speakers are feeding the mic.
    ear.getFloatTimeDomainData(wave); peak = wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0); let pure = false; if (wave.reduce((a, v) => a + v * v, 0) / wave.length > .04) { ear.getFloatFrequencyData(tones); let sum = 0, k = 0; const p = tones.map((v, i) => { const e = 10 ** (v / 10); sum += e; if (v > tones[k]) k = i; return e; }); pure = p.slice(Math.max(0, k - 2), k + 3).reduce((a, v) => a + v, 0) > sum * .8; }
    hot = pure && volume ? hot + 1 : 0; if (hot > 20 && !shut) { shut = true; loud.gain.setTargetAtTime(0, ctx.currentTime, .01); onhowl(); }
  }, 50);
  tape.port.onmessage = e => listen?.(e.data); track.onended = () => { close(); onend(); };
  function close() { rest(); clearInterval(timer); listen = null; track.onended = null; mic.getTracks().forEach(t => t.stop()); if (ctx.state !== 'closed') ctx.close(); }
  const voice = {
    ctx, close, speakers, fit: chain.fit, get level() { return level; }, /** The loudest the bare mic has been in the last moment, 0 to 1. */ get peak() { return peak; }, get shut() { return shut; }, get name() { return track.label; }, get id() { return track.getSettings().deviceId ?? ''; },
    /** How long the browser says a sound takes to leave the speakers and come back in, in seconds. */
    get lag() { return (ctx.outputLatency || ctx.baseLatency || 0) + (track.getSettings().latency || .01); },
    /** Called with every change of effects: onuse(names, time). */ onuse: null,
    use(names) { const t = ctx.currentTime; chain.use(names, t); voice.onuse?.(names, t); },
    volume(v) { volume = v; shut = false; hot = 0; loud.gain.setTargetAtTime(v, ctx.currentTime, .02); },
    /** Hands over the dry voice as it comes in: f({ frame, data }), counted on ctx's own clock. null to stop. */
    hear(f) { listen = f; tape.port.postMessage(!!f); },
  };
  return voice;
}
