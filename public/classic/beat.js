// Plays a 16-step drum pattern with synthesized drums, so no samples are needed.
let audio, noise, session = null;

function hit(kind, t) {
  const gain = audio.createGain();
  gain.connect(audio.destination);
  if (kind === 'kick') {
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + .12);
    gain.gain.setValueAtTime(.7, t);
    gain.gain.exponentialRampToValueAtTime(.001, t + .32);
    osc.connect(gain); osc.start(t); osc.stop(t + .34);
    return;
  }
  const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), snare = kind === 'snare';
  src.buffer = noise;
  filter.type = snare ? 'bandpass' : 'highpass';
  filter.frequency.value = snare ? 1900 : 8000;
  const length = snare ? .17 : .05;
  gain.gain.setValueAtTime(snare ? .5 : .14, t);
  gain.gain.exponentialRampToValueAtTime(.001, t + length);
  src.connect(filter).connect(gain); src.start(t); src.stop(t + length + .02);
}

export function stopBeat() {
  if (!session) return;
  const ended = session;
  session = null;
  clearInterval(ended.timer);
  audio.suspend();
  ended.onStop();
}

// `plays(kind)` is asked at every step, so parts can be muted while the beat keeps going.
export function playBeat({ bpm, kick, snare, hat, swing }, onStep, onStop, plays = () => true) {
  stopBeat();
  const Audio = window.AudioContext;
  if (!Audio) return false;
  if (!audio) {
    audio = new Audio();
    noise = audio.createBuffer(1, audio.sampleRate * .3, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  audio.resume();
  const length = 60 / bpm / 4, me = { onStop, timer: 0 }, queue = [];
  let step = 0, next = audio.currentTime + .08;
  // Schedule slightly ahead of time; timers alone are too jittery for rhythm.
  const run = () => {
    while (next < audio.currentTime + .2) {
      const t = next + (swing && step % 2 ? length * .3 : 0);
      if (kick[step] === 'x' && plays('kick')) hit('kick', t);
      if (snare[step] === 'x' && plays('snare')) hit('snare', t);
      if (hat[step] === 'x' && plays('hat')) hit('hat', t);
      queue.push([t, step]);
      next += length;
      step = (step + 1) % 16;
    }
    let now = -1;
    while (queue.length && queue[0][0] <= audio.currentTime) now = queue.shift()[1];
    if (now >= 0) onStep(now);
  };
  me.timer = setInterval(run, 25);
  session = me;
  run();
  return true;
}

document.addEventListener('visibilitychange', () => { if (document.hidden) stopBeat(); });
