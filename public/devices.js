// Every setting an instrument or an effect has: its range, where it starts, and how it reads. No sound and no DOM in here.
import { isPitched } from './band.js';

const pct = v => `${v}%`, db = v => `${v > 0 ? '+' : ''}${v} dB`, secs = s => s < 1 ? `${Math.round(s * 1000)} ms` : `${s.toFixed(1)} s`;
/** Where a 0 to 100 setting lands on its real scale. */
export const HZ = v => 20 * 1000 ** (v / 100), ATTACK = v => (v / 100) ** 2 * 1.5, RELEASE = v => .01 + (v / 100) ** 2 * 2, DECAY = v => .015 + (v / 100) ** 2 * 1.2, GLIDE = v => (v / 100) ** 1.5 * .6, RATE = v => .1 * 120 ** (v / 100), ROOM = v => .2 + (v / 100) ** 1.7 * 7.8, QUICK = v => .0005 + (v / 100) ** 2 * .2, SLOW = v => .02 + (v / 100) ** 2 * 1.2;
const hz = v => { const f = HZ(v); return f < 1000 ? `${Math.round(f)} Hz` : `${(f / 1000).toFixed(1)} kHz`; }, rate = v => `${RATE(v).toFixed(1)} Hz`, of = f => v => secs(f(v));
/** Delay and wobble keep time with the beat: [name, how many beats]. */
export const TIMES = [['1/16', .25], ['1/8 triplet', 1 / 3], ['1/8', .5], ['1/4 triplet', 2 / 3], ['Dotted 1/8', .75], ['1/4', 1], ['Dotted 1/4', 1.5], ['1/2', 2]];
const time = v => TIMES[v][0];

// key: [name, lowest, highest, where it starts, how it reads]
const SOUND = {
  tu: ['Tune', -24, 24, 0, v => `${v > 0 ? '+' : ''}${v} st`], pu: ['Punch', 0, 100, 0, pct], dc: ['Decay', 0, 100, 100, v => v === 100 ? 'Full' : secs(DECAY(v))], at: ['Attack', 0, 100, 0, of(ATTACK)], rl: ['Release', 0, 100, 15, of(RELEASE)], gl: ['Glide', 0, 100, 0, v => v ? secs(GLIDE(v)) : 'Off'],
  co: ['Cutoff', 0, 100, 100, v => v === 100 ? 'Open' : hz(v)], rs: ['Resonance', 0, 100, 0, pct], ev: ['Filter env', 0, 100, 0, pct], ed: ['Env decay', 0, 100, 40, of(DECAY)], hp: ['Low cut', 0, 100, 0, v => v ? hz(v) : 'Off'], dr: ['Drive', 0, 100, 0, pct], sb: ['Sub', 0, 100, 0, pct],
  dt: ['Detune', 0, 100, 0, v => `${Math.round(v * .4)} ct`], lr: ['LFO rate', 0, 100, 55, rate], lf: ['LFO to filter', 0, 100, 0, pct], vb: ['Vibrato', 0, 100, 0, pct], tr: ['Tremolo', 0, 100, 0, pct], st: ['Strum', 0, 100, 10, v => `${Math.round(v * .6)} ms`],
};
/** What each kind of instrument lets you change, with its own word for it where musicians have one. */
const KINDS = {
  Kick: ['tu', 'pu', 'dc', 'co:Tone', 'dr'], Snare: ['tu', 'pu:Snap', 'dc', 'hp', 'co:Tone', 'dr'], Cymbals: ['tu', 'dc', 'hp', 'co:Brightness', 'dr'], Percussion: ['tu', 'pu', 'dc', 'hp', 'co:Tone', 'dr'],
  808: ['tu', 'gl', 'pu', 'dc', 'rl', 'sb', 'co:Tone', 'dr'], Bass: ['tu', 'gl', 'at', 'rl', 'co', 'rs', 'ev', 'ed', 'sb', 'dr'], Synth: ['tu', 'gl', 'at', 'rl', 'co', 'rs', 'ev', 'ed', 'dt', 'lr', 'lf', 'dr'],
  Keys: ['tu', 'at', 'rl', 'co:Brightness', 'dt', 'tr', 'lr', 'hp', 'dr'], Strings: ['tu', 'st', 'at', 'rl', 'co:Tone', 'hp', 'dt', 'dr'], Winds: ['tu', 'gl', 'at', 'rl', 'vb', 'lr', 'co:Brightness', 'hp', 'dt'],
};
const KIND_OF = [[/^(kick|stomp|timpani)$/, 'Kick'], [/^(snare|crack|clap|hands|rim)$/, 'Snare'], [/^(hat|tick|ride|shaker|crash|jingle|brush|cymbals|triangle)$/, 'Cymbals'], [/^(808|dirt808|sub|log)$/, '808'], [/^(bass|ebass|slap|upright|acid|wobble|tuba)$/, 'Bass'], [/^(piano|epiano|organ|pipes|harpsichord|bells|metal|mallet|kalimba|steelpan|glass|accordion)$/, 'Keys'], [/^(electric|guitar|muted|nylon|power|chug|harp|koto|banjo|mandolin|oud|pizzicato)$/, 'Strings'], [/^(strings|cello|fiddle|tremolo|brass|sax|flute|reed|choir|voice|harmonica|didgeridoo)$/, 'Winds']];
export const kindOf = voice => KIND_OF.find(([r]) => r.test(voice))?.[1] ?? (isPitched(voice) ? 'Synth' : 'Percussion');
// A sound made on the spot, with no recording behind it, can't be bent in these ways.
const NEEDS_TAPE = new Set(['gl', 'vb']);
/** The knobs of an instrument: [[key, name, lowest, highest, start, read], ...]. taped: it plays from a recording. */
export const knobsOf = (voice, taped = true) => KINDS[kindOf(voice)].map(k => k.split(':')).filter(([k]) => taped || !NEEDS_TAPE.has(k) && (k !== 'tu' || isPitched(voice))).map(([k, own]) => [k, own ?? SOUND[k][0], ...SOUND[k].slice(1)]);

/** The effects, in the order sound runs through them. */
export const EFFECTS = {
  wb: ['Wobble', { wbt: ['Speed', 0, 7, 2, time], wbc: ['Cutoff', 0, 100, 45, hz], wbd: ['Depth', 0, 100, 60, pct], wbq: ['Resonance', 0, 100, 35, pct] }],
  eq: ['EQ', { eql: ['Low', -18, 18, 0, db], eqm: ['Mid', -18, 18, 0, db], eqf: ['Mid at', 20, 90, 57, hz], eqh: ['High', -18, 18, 0, db] }],
  cp: ['Compressor', { cpt: ['Threshold', -60, 0, -24, db], cpr: ['Ratio', 1, 20, 4, v => `${v}:1`], cpa: ['Attack', 0, 100, 15, of(QUICK)], cpl: ['Release', 0, 100, 35, of(SLOW)], cpg: ['Make-up', 0, 24, 0, db] }],
  ds: ['Distortion', { dsd: ['Drive', 0, 100, 40, pct], dsn: ['Tone', 30, 100, 80, hz], dsm: ['Mix', 0, 100, 60, pct] }],
  bc: ['Bitcrusher', { bcb: ['Bits', 2, 12, 5, v => `${v} bit`], bcn: ['Tone', 30, 100, 90, hz], bcm: ['Mix', 0, 100, 70, pct] }],
  ch: ['Chorus', { chr: ['Rate', 0, 100, 35, rate], chd: ['Depth', 0, 100, 45, pct], chm: ['Mix', 0, 100, 50, pct] }],
  dl: ['Delay', { dlt: ['Time', 0, 7, 4, time], dlb: ['Feedback', 0, 90, 38, pct], dln: ['Tone', 30, 100, 75, hz], dlw: ['Ping-pong', 0, 100, 50, pct], dlm: ['Mix', 0, 100, 30, pct] }],
  rv: ['Reverb', { rvs: ['Decay', 0, 100, 45, of(ROOM)], rvp: ['Pre-delay', 0, 120, 15, v => `${v} ms`], rvd: ['Damping', 0, 100, 45, pct], rvc: ['Low cut', 0, 70, 38, hz], rvm: ['Mix', 0, 100, 30, pct] }],
  pm: ['Sidechain', { pma: ['Amount', 0, 100, 60, pct], pmr: ['Release', 0, 100, 40, of(v => .02 + v / 100 * .3)] }],
};
const DESK = { vo: ['Volume', -40, 12, 0, v => v <= -40 ? 'Off' : db(v)], pa: ['Pan', -50, 50, 0, v => v ? `${Math.abs(v)} ${v < 0 ? 'L' : 'R'}` : 'Middle'], mu: ['Mute', 0, 1, 0, v => v ? 'On' : 'Off'] };
/** Every setting by its key. */
export const ALL = new Map([...Object.entries(SOUND), ...Object.entries(DESK), ...Object.entries(EFFECTS).flatMap(([k, [name, own]]) => [[k, [name, 0, 1, 0, v => v ? 'On' : 'Off']], ...Object.entries(own)])]);
/** What a setting is at: what someone set, or where it starts. */
export const at = (set, key) => set?.[key] ?? ALL.get(key)[3];
/** A copy with one setting changed. Anything back where it starts is left out, which keeps links short. */
export function turned(set, key, value) { const [, lo, hi, start] = ALL.get(key), v = Math.round(Math.max(lo, Math.min(hi, value))), out = { ...set }; if (v === start) delete out[key]; else out[key] = v; return out; }
/** A copy without an effect and all its settings. */
export const without = (set, fx) => Object.fromEntries(Object.entries(set).filter(([k]) => k !== fx && !(k in EFFECTS[fx][1])));

/* In a link: tu-3_co55_rv1_rvm40 */
export const writeSet = set => Object.entries(set ?? {}).map(([k, v]) => k + v).join('_');
export function readSet(text = '') { let out = {}; for (const word of text.split('_').slice(0, 80)) { const [, k, v] = /^([a-z]{2,3})(-?\d{1,3})$/.exec(word) ?? []; if (k && ALL.has(k)) out = turned(out, k, +v); } return out; }

/** Starting points for each kind of instrument: a name and its settings. */
export const PRESETS = {
  Kick: { Clean: {}, Punchy: { pu: 60, dr: 15 }, Tight: { dc: 34, pu: 45 }, Boomy: { tu: -4, dr: 25, eq: 1, eql: 6 }, Crushed: { dr: 70, bc: 1, bcb: 5 } },
  Snare: { Clean: {}, Snappy: { pu: 70, dc: 40 }, Roomy: { rv: 1, rvs: 30, rvm: 35 }, Lofi: { bc: 1, bcb: 6, co: 78 }, Pitched: { tu: 5, dc: 45 } },
  Cymbals: { Clean: {}, Tight: { dc: 22 }, Thin: { hp: 82 }, Dark: { co: 82 }, Wide: { ch: 1, chm: 45 } }, Percussion: { Clean: {}, Tight: { dc: 30 }, Roomy: { rv: 1, rvs: 35 }, Echoing: { dl: 1 }, Deep: { tu: -7 } },
  808: { Clean: {}, Gliding: { gl: 45, dr: 20 }, Distorted: { dr: 75, co: 72 }, Short: { dc: 45, pu: 40 }, Deep: { sb: 45, co: 55 } }, Bass: { Clean: {}, Squelchy: { co: 45, rs: 60, ev: 65, ed: 35 }, Dirty: { dr: 60 }, Soft: { co: 50, at: 12 }, Sub: { co: 38, sb: 60 } },
  Synth: { Clean: {}, 'Slow pad': { at: 60, rl: 60, dt: 30, rv: 1, rvs: 60 }, Plucked: { co: 40, ev: 70, ed: 25, rs: 25 }, Wide: { dt: 55, ch: 1 }, Wobbling: { co: 50, lf: 60, rs: 40 } }, Keys: { Clean: {}, Warm: { co: 66 }, Dreamy: { co: 70, rv: 1, rvs: 65, rvm: 45, dl: 1, dlm: 22 }, Tape: { dt: 22, bc: 1, bcb: 8, bcm: 40, co: 74 }, Trembling: { tr: 60 } },
  Strings: { Clean: {}, Warm: { co: 68 }, Crunchy: { dr: 60 }, Washed: { ch: 1, rv: 1, rvs: 60 }, Echoing: { dl: 1, dlm: 35 } }, Winds: { Clean: {}, Swelling: { at: 55, rl: 50 }, Expressive: { vb: 35, gl: 25 }, Distant: { co: 68, rv: 1, rvs: 70, rvm: 55 }, Muted: { co: 58 } },
};
