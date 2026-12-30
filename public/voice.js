// Your microphone, live, through whichever effects are on. Nothing is recorded or sent anywhere.
import { curve, space } from './studio.js';

/** What a finger can add to a voice: [name, color]. */
export const EFFECTS = { tune: ['Autotune', '#ff5a36'], harmony: ['Harmonies', '#ffb52e'], echo: ['Echo', '#2fe0b8'], reverb: ['Reverb', '#7fa0ff'], drive: ['Distortion', '#ff4fa3'], deep: ['Deep voice', '#a873ff'], radio: ['Old radio', '#d8e35c'], wide: ['Wide', '#62d0ff'] };

/** onhowl: the speakers were feeding back into the mic, so the voice was muted. onend: the mic went away. */
export async function openVoice({ onhowl, onend }) {
  // The browser's own clean-up is meant for calls: it thins out singing and adds delay, so it stays off.
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, video: false });
  let ctx; try { ctx = new AudioContext({ latencyHint: 'interactive' }); await ctx.audioWorklet.addModule(new URL('./tune.js', import.meta.url)); await ctx.resume(); } catch (err) { mic.getTracks().forEach(t => t.stop()); ctx?.close(); throw err; }
  const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, shape = k => { const w = ctx.createWaveShaper(); w.curve = curve(k); w.oversample = '2x'; return w; };
  const squeeze = (threshold, ratio, attack, release) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = threshold; c.ratio.value = ratio; c.attack.value = attack; c.release.value = release; return c; }, delay = (s, most = 2) => { const d = ctx.createDelay(most); d.delayTime.value = s; return d; };
  const turns = {}; /** A gain that opens when an effect is on, or closes if it is the plain sound the effect replaces. */ const when = (name, on = 1, off = 0) => { const g = gain(off); (turns[name] ??= []).push([g.gain, on, off]); return g; };

  const from = ctx.createMediaStreamSource(mic), clean = from.connect(filter('highpass', 85)).connect(squeeze(-24, 3, .004, .12)), tuner = new AudioWorkletNode(ctx, 'tuner', { numberOfInputs: 1, numberOfOutputs: 3, outputChannelCount: [1, 2, 1], channelCount: 1, channelCountMode: 'explicit' }), voice = gain();
  clean.connect(tuner); clean.connect(when('tune', 0, 1)).connect(voice); tuner.connect(when('tune'), 0).connect(voice); tuner.connect(when('harmony', .5), 1).connect(voice); tuner.connect(when('deep', .8), 2).connect(voice);
  const rough = gain(); voice.connect(when('drive', 0, 1)).connect(rough); voice.connect(when('drive', 3.2)).connect(filter('highpass', 140)).connect(shape(5)).connect(filter('lowpass', 5200)).connect(gain(.17)).connect(rough);
  const body = gain(); rough.connect(when('radio', 0, 1)).connect(body); rough.connect(when('radio', 2.4)).connect(filter('highpass', 520, 1.1)).connect(filter('lowpass', 2700, 1.4)).connect(shape(2.4)).connect(gain(.4)).connect(body);
  const out = gain(), loud = gain(1), limit = squeeze(-6, 20, .001, .08), meter = ctx.createAnalyser(); body.connect(out);
  const line = delay(.32), back = gain(.38); body.connect(when('echo', .45)).connect(line).connect(filter('lowpass', 3600)).connect(back).connect(line); line.connect(out);
  body.connect(when('reverb', .9)).connect(filter('highpass', 240)).connect(space(ctx, 2.6, .5, .028)).connect(out);
  for (const [s, pan] of [[.013, -1], [.021, 1]]) { const p = ctx.createStereoPanner(); p.pan.value = pan; body.connect(when('wide', .5)).connect(delay(s)).connect(p).connect(out); }
  out.connect(limit).connect(loud).connect(ctx.destination); limit.connect(meter); meter.fftSize = 1024; const ear = ctx.createAnalyser(); ear.fftSize = 1024; from.connect(ear);

  let level = 0, hot = 0, volume = 1, shut = false; const wave = new Float32Array(1024), tones = new Float32Array(512), timer = setInterval(() => {
    meter.getFloatTimeDomainData(wave); level = Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / wave.length);
    // A voice has many tones in it, however loud. A howl reaches the mic as one loud tone, so a second of that means the speakers are feeding the mic.
    ear.getFloatTimeDomainData(wave); let pure = false; if (wave.reduce((a, v) => a + v * v, 0) / wave.length > .04) { ear.getFloatFrequencyData(tones); let sum = 0, k = 0; const p = tones.map((v, i) => { const e = 10 ** (v / 10); sum += e; if (v > tones[k]) k = i; return e; }); pure = p.slice(Math.max(0, k - 2), k + 3).reduce((a, v) => a + v, 0) > sum * .8; }
    hot = pure ? hot + 1 : 0; if (hot > 20 && !shut) { shut = true; loud.gain.setTargetAtTime(0, ctx.currentTime, .01); onhowl(); }
  }, 50);
  mic.getAudioTracks()[0].onended = () => { close(); onend(); };
  function close() { clearInterval(timer); mic.getAudioTracks()[0].onended = null; mic.getTracks().forEach(t => t.stop()); if (ctx.state !== 'closed') ctx.close(); }
  return {
    close, get level() { return level; }, get shut() { return shut; },
    /** names: every effect that should be on. */
    use(names) { for (const [name, all] of Object.entries(turns)) for (const [param, on, off] of all) param.setTargetAtTime(names.has(name) ? on : off, ctx.currentTime, .018); },
    /** notes: the notes autotune may land on, 0 to 11. bpm: echoes fall three quarters of a beat apart. */
    fit(notes, bpm) { tuner.port.postMessage(notes); let s = 45 / bpm; while (s > .6) s /= 2; line.delayTime.setTargetAtTime(s, ctx.currentTime, .05); },
    volume(v) { volume = v; shut = false; hot = 0; loud.gain.setTargetAtTime(volume, ctx.currentTime, .02); },
  };
}
