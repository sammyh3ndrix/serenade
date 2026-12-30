// "Make one like this": from a song to a new beat with the same speed, key and feel, and voice effects to go with it.
// Nothing is copied from the song. A sound file or the mic is only listened to here, on this device, and forgotten afterwards.
import { getPeople, getSky, getSongs } from './atlas.js';
import { TEMPO, copyOf, colorsOf, keyOf, loopOf, writeBeat } from './beatbook.js';
import { isPitched } from './band.js';
import { combo, el } from './dom.js';
import { RATE } from './ear.js';
import { GROOVES, grooveFor } from './grooves.js';
import { hush, singing } from './jukebox.js';
import { mutate } from './mutate.js';
import { findStars } from './sky.js';
import { tidy } from './splice.js';
import { playBeat, stopBeat } from './studio.js';
import { ARTIST_BEATS, effectsFor, moveTo } from './styles.js';
import { EFFECTS } from './voice.js';

const LISTEN = 20, MOST = 45, NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const list = words => new Intl.ListFormat('en').format(words);

/** go(link): opens a beat in the beat maker. */
export function createAlike({ graph, go }) {
  const b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
  const title = el('h2', { id: 'likename', textContent: 'Make one like this' }), field = el('input', { type: 'search', id: 'likesong', placeholder: 'A song or an artist', autocomplete: 'off', spellcheck: false }), found = el('ul', { id: 'likes', className: 'results', hidden: true });
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'likes', 'aria-autocomplete': 'list', 'aria-label': 'Song or artist' })) field.setAttribute(k, v); found.setAttribute('role', 'listbox'); found.setAttribute('aria-label', 'Matching songs and artists');
  const file = el('input', { type: 'file', accept: 'audio/*,video/mp4,.mp3,.m4a,.wav,.flac,.ogg', hidden: true }), drop = b('Use a song file', () => file.click()), mic = b('Listen with my mic', () => stopMic ? stopMic() : listen()), status = el('p', { className: 'told' }), beats = el('ol', { className: 'beats' }), voice = el('p', { className: 'told' }), fresh = b('Three different ones', () => make());
  status.setAttribute('role', 'status'); const box = el('dialog', { id: 'alike' }, title, el('p', { textContent: 'Pick a song and get new beats in its style, with voice effects to go with them. Play it to your mic or add the file to match its speed and key too.' }), el('div', { className: 'find' }, field, found), el('div', { className: 'strain left' }, drop, mic, file), status, beats, voice, el('div', { className: 'strain left' }, fresh, b('Close', () => box.close()))); box.setAttribute('aria-labelledby', 'likename'); document.body.append(box);
  let about = null, heard = null, made = [], playing = -1, stopMic = null, turn = 0, words = [], sky = null, songs = null, worker = null;
  const say = text => { status.textContent = text; }, quiet = () => { if (playing >= 0) stopBeat(); };
  box.onclick = e => { if (e.target === box) box.close(); }; box.onclose = () => { turn++; quiet(); stopMic?.(true); worker?.terminate(); worker = null; heard = null; drop.disabled = mic.disabled = false; };

  /* ---------- which song ---------- */
  let asked = null; const load = () => asked ??= Promise.all([getSky(graph), getSongs(), getPeople()]).then(([s, all]) => { sky = s; songs = all; words = s.stars.flatMap(star => (all[star.id] ?? []).map(song => [song[1].toLowerCase(), song, star])); }).catch(err => { console.error(err); asked = null; say('The song list didn’t load. A file or your mic still works.'); });
  const find = text => { const q = text.trim().toLowerCase(); if (!sky || q.length < 2) return []; return [...words.filter(([t]) => t.startsWith(q) || t.includes(' ' + q)).sort((x, y) => y[2].fame - x[2].fame).slice(0, 7).map(([, song, star]) => ({ song, star })), ...findStars(sky, text, 4).map(i => ({ star: sky.stars[i] }))]; };
  combo(field, found, { find, tell: x => x.song ? [x.song[1], x.star.name] : [x.star.name, 'Artist'], none: 'Not in here yet. A file or your mic works with any song.', pick: x => { if (about?.star || !about) heard = null; choose(x.song?.[1] ?? '', x.star); } });
  function choose(song, star) { about = { song, star }; field.value = song ? `${song}, ${star.name}` : star.name; make(); }
  /** The styles an artist is known for, as beats, closest first. */
  const stylesOf = star => star ? [...new Set([...ARTIST_BEATS.get(star.name) ?? [], ...star.genres.map(([n]) => graph.bySlug.get(sky.genres[n].slug)).filter(i => i !== undefined).map(i => grooveFor(graph, i).groove).map(g => (g.source ?? g).id).filter(id => GROOVES.has(id))])] : [];

  /* ---------- listening ---------- */
  async function study(sound) {
    const mine = ++turn; say('Listening for the beat.'); drop.disabled = mic.disabled = true;
    try {
      const book = await fetch('data/ear.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }); if (mine !== turn) return; worker?.terminate(); worker = new Worker(new URL('./ear.js', import.meta.url), { type: 'module' });
      const got = await new Promise((yes, no) => { worker.onmessage = e => e.data.wrong ? no(new Error(e.data.wrong)) : yes(e.data.heard); worker.onerror = no; worker.postMessage({ sound, book, likely: stylesOf(about?.star) }, [sound.buffer]); }); if (mine !== turn) return;
      heard = got; if (got) make(); else say('I couldn’t find a beat in that. Try a part of the song with drums, or turn it up.');
    } catch (err) { console.error(err); if (mine === turn) say('That didn’t work. Try again.'); } finally { if (mine === turn) { drop.disabled = mic.disabled = false; worker?.terminate(); worker = null; } }
  }
  /** A sound file or recording as one channel, from its middle, where songs are fullest. */
  async function read(blob) { const all = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer()), n = Math.min(all.length, MOST * RATE), from = Math.floor((all.length - n) * .4), out = new Float32Array(n); for (let c = 0; c < all.numberOfChannels; c++) { const d = all.getChannelData(c); for (let i = 0; i < n; i++) out[i] += d[from + i] / all.numberOfChannels; } return out; }
  async function take(blob, name) {
    quiet(); const mine = ++turn; if (blob.size > 300e6) return say('That file is too big. Try an MP3.'); if (name && about?.file !== name && !field.value.trim()) about = null; const known = about; say('Opening the song.'); let sound; try { sound = await read(blob); } catch { if (mine === turn) say('This browser can’t open that file. Try an MP3 or WAV.'); return; }
    if (mine !== turn) return; if (!known) about = { song: name ? tidy(name.replace(/\.\w+$/, '')) : '', star: null, file: name }; await study(sound);
  }
  file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) take(f, f.name); }; box.ondragover = e => e.preventDefault(); box.ondrop = e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && !stopMic && !drop.disabled) take(f, f.name); };
  async function listen() {
    const mine = ++turn; quiet(); say('Allow the mic when your browser asks.'); let stream; mic.disabled = true;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (err) { if (mine === turn) say(err.name === 'NotAllowedError' ? 'The mic is blocked. Allow it from your browser’s address bar, then try again.' : 'The mic didn’t start. Try again.'); return; } finally { mic.disabled = false; }
    if (mine !== turn) { stream.getTracks().forEach(t => t.stop()); return; }
    const tape = new MediaRecorder(stream), bits = []; let left = LISTEN, dropped = false; tape.ondataavailable = e => bits.push(e.data);
    const count = () => say(`Play the song out loud near your mic. ${left} seconds left.`), tick = setInterval(() => { if (--left <= 0) stopMic?.(); else count(); }, 1000); count(); mic.textContent = 'That’s enough'; drop.disabled = true;
    stopMic = gone => { stopMic = null; dropped = !!gone; clearInterval(tick); mic.textContent = 'Listen with my mic'; drop.disabled = false; if (tape.state !== 'inactive') tape.stop(); };
    tape.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (dropped) return; if (LISTEN - left < 8) return say('That was too short. Let it listen for at least eight seconds.'); take(new Blob(bits, { type: tape.mimeType })); }; tape.start();
  }

  /* ---------- making ---------- */
  /** The song's speed, halved or doubled when that is how this style counts it. */
  const paceFor = id => { const usual = GROOVES.get(id).bpm, off = v => Math.abs(Math.log2(v / usual)); return Math.round([heard.bpm, heard.bpm * 2, heard.bpm / 2].filter(v => v >= TEMPO[0] && v <= TEMPO[1]).reduce((a, v) => off(v) < off(a) - .15 ? v : a)); };
  /** Three new beats: the closest styles, each mutated, then set to the song's speed and key. */
  function make() {
    quiet(); const own = stylesOf(about?.star), close = heard?.styles.map(s => s.id) ?? [], ids = [...new Set([...close.filter(id => own.includes(id)), ...own, ...close])].slice(0, 3); if (!ids.length) { made = []; draw(); return say('I don’t know this artist’s style yet. A file or your mic still works.'); }
    const { fx, from } = effectsFor(about?.star?.name, [...own, ...ids]), called = about?.song || about?.star?.name;
    made = Array.from({ length: 3 }, (_, i) => {
      const id = ids[i % ids.length], g = mutate(GROOVES.get(id), 1 + Math.floor(Math.random() * 4e9)), beat = { ...copyOf(g), source: id, fx: [...fx], name: called ? tidy(`Like ${called}`).slice(0, 40) : '' };
      if (heard) { beat.bpm = paceFor(id); beat.swing = heard.swing || beat.swing; if (heard.key.sure) { const by = moveTo(beat.parts.some(p => isPitched(p.voice)) ? keyOf(beat) : [], heard.key); beat.parts = beat.parts.map(p => isPitched(p.voice) ? { ...p, shift: p.shift + by } : p); } } return beat;
    });
    const key = heard?.key.sure ? ` in about ${NOTES[heard.key.root]} ${heard.key.mode}` : '';
    say(heard ? `I heard ${made[0].bpm} BPM${key}. ${own.length ? `These are new beats at that speed, in ${about.star.name}’s style.` : `The closest style I know is ${GROOVES.get(ids[0]).name}. If that’s off, search for the artist above.`}` : `Based on ${about.star.name}’s style. I haven’t heard the song itself, so the speed and key are a guess${singing() ? '. It’s playing now, so your mic can listen.' : '.'}`);
    voice.textContent = `Voice effects: ${list(fx.map(f => EFFECTS[f][0]))}. ${from === 'artist' ? `That’s the kind of sound ${about.star.name} is known for` : 'That’s what usually goes with this style'}. They’re ready when you record.`; draw();
  }
  function draw() {
    fresh.hidden = voice.hidden = !made.length; beats.replaceChildren(...made.map((beat, i) => {
      const play = b('Play', () => { if (playing === i) return stopBeat(); hush(true); stopBeat(); const ok = playBeat(loopOf(beat), { length: beat.parts[0].steps.length, onStop: () => { if (playing === i) playing = -1; play.textContent = 'Play'; } }); if (ok) { playing = i; play.textContent = 'Stop'; } }, 'mutate');
      const dots = el('span', { className: 'dots', ariaHidden: 'true' }, ...colorsOf(beat).map(c => { const d = el('i'); d.style.background = c; return d; })); play.setAttribute('aria-label', `Play beat ${i + 1}, ${GROOVES.get(beat.source).name}`);
      return el('li', {}, play, el('div', {}, el('b', { textContent: GROOVES.get(beat.source).name }), el('small', { textContent: `${beat.bpm} BPM` }), dots), b('Open in the beat maker', () => { quiet(); hush(true); box.close(); go(writeBeat(beat)); }));
    }));
  }
  draw();
  return {
    /** song and artist: names, when one is playing or on screen. */
    async open(song = '', artist = '') { stopBeat(); about = heard = null; made = []; field.value = ''; draw(); say(''); if (!box.open) box.showModal(); field.focus(); const mine = ++turn; await load(); if (mine !== turn || !box.open || !artist || !sky) return; const star = sky.stars.find(s => s.name === artist); if (star) choose(song, star); },
  };
}
