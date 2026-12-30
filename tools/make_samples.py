"""Turn the recordings from fetch_samples.py into small sound packs for the beats, and build the drum machines from scratch.

  public/sounds/<pack>.mp3      every hit or note of one instrument in a row, with a short silence between
  public/data/sounds.json       pack -> {"hits": {voice: [[start, length, loudness 0-1], ...]}}
                                     or {"notes": [[MIDI note, start, length, loudness 0-1, loop from], ...], "short": the same for quick notes}
"loop from" is there for instruments that can hold a note: from the end of the sound the player jumps back to that many seconds in, and the join is seamless.
Hits are all the same volume in the file; loudness says how hard each one was played, so a soft hit also sounds soft.
Run: python -X utf8 tools/make_samples.py [pack ...]   (needs numpy, scipy and soundfile)
"""
import json, re, sys
from concurrent.futures import ProcessPoolExecutor
from math import gcd
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT, MAP = ROOT / "data-raw/samples", ROOT / "public/sounds", ROOT / "public/data/sounds.json"
RATE, GAP = 44100, .12
rng = np.random.default_rng(7)


# ---------- tools ----------
def load(path):
    d, r = sf.read(path, always_2d=True)
    d = d[:, :2] if d.shape[1] > 1 else np.repeat(d, 2, 1)
    return d if r == RATE else signal.resample_poly(d, RATE // gcd(r, RATE), r // gcd(r, RATE), axis=0)


def flt(x, kind, freq, order=2):
    return signal.sosfilt(signal.butter(order, freq, kind, fs=RATE, output="sos"), x, axis=0)


def bell(x, freq, db, q=1.0):
    """One band of an equaliser."""
    a, w = 10 ** (db / 40), 2 * np.pi * freq / RATE
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * a, -2 * np.cos(w), 1 - al * a]); c = np.array([1 + al / a, -2 * np.cos(w), 1 - al / a])
    return signal.lfilter(b / c[0], c / c[0], x, axis=0)


warm = lambda x, amount: np.tanh(x / (abs(x).max() + 1e-9) * amount) / np.tanh(amount)


def onset(x):
    m = abs(x).max(1); return max(0, int(np.argmax(m > m.max() * .04)) - int(.0015 * RATE))


def cut(x, length, fade=.35):
    """From the start of the sound, for so many seconds, fading over the last part."""
    x = x[onset(x):][:int(length * RATE)].copy()
    n = int(len(x) * fade); x[len(x) - n:] *= (np.cos(np.linspace(0, np.pi, n)) * .5 + .5)[:, None]
    x[:40] *= np.linspace(0, 1, 40)[:, None]
    return x


level = lambda x, peak=.9: x * peak / (abs(x).max() + 1e-9)
def even(x):
    """The same loudness for every note, judged over its first third of a second."""
    r = np.sqrt((x[:int(.33 * RATE)] ** 2).mean()); return x * min(.14 / (r + 1e-9), .95 / (abs(x).max() + 1e-9))


def crush(x, bits, rate):
    """An old sampler: fewer steps and a lower sample rate, which is most of why old drums sound like old drums."""
    k = RATE / rate; i = (np.floor(np.arange(len(x)) / k) * k).astype(int)
    return np.round(x[i] * 2 ** (bits - 1)) / 2 ** (bits - 1)


time = lambda s: np.arange(int(s * RATE)) / RATE
stereo = lambda m, r=None: np.stack([m, m if r is None else r], 1)
noise = lambda n: rng.standard_normal(n)


# ---------- the drum kit ----------
DRUMS = RAW / "virtuosity_drums/Samples"
def mics(piece, name, **amounts):
    out = None
    for mic, amount in amounts.items():
        x = load(DRUMS / mic / piece / f"{mic}_{name}.flac") * amount
        n = len(x) if out is None else min(len(x), len(out)); out = x[:n] if out is None else out[:n] + x[:n]
    return out


SNARES = [(4, .1), (8, .2), (12, .32), (16, .45), (20, .56), (24, .66), (27, .76), (30, .86), (33, .94), (36, 1)]
def kit():
    kick = lambda x: warm(bell(bell(bell(x, 62, 5, .9), 340, -6, .8), 3800, 5, .9), 1.5)
    snare = lambda x: warm(bell(bell(x, 190, 3), 5200, 4, .8), 1.4)
    top = lambda x: flt(x, "highpass", 260)
    H = {
        "kick": [(cut(kick(mics("kick", f"kick_snon_vl{v}_rr{r}", kickmic=1, oh=.35, room=.25)), .55), v / 4) for v in (2, 3, 4) for r in (1, 2, 3)],
        "snare": [(cut(snare(mics("snare", f"snare_center_vl{v}", snaremic=1, oh=.8, room=.4)), .7), l) for v, l in SNARES],
        "rimshot": [(cut(snare(mics("snare", f"snare_rimshot_vl{v}", snaremic=1, oh=.8, room=.4)), .7), l) for v, l in ((8, .75), (12, 1))],
        "stick": [(cut(top(mics("snare", f"snare_crossstick_vl{v}", snaremic=1, oh=.7, room=.4)), .4), l) for v, l in ((8, .5), (12, .75), (16, 1))],
        "buzz": [(cut(snare(mics("snare", f"snare_buzz_vl{v}", snaremic=1, oh=.8, room=.4)), .9), l) for v, l in ((6, .5), (10, 1))],
        "hat": [(cut(top(mics("hh", f"hh_closed_vl{v}_rr{r}", oh=1, snaremic=.15, room=.2)), .28), v / 4) for v in (1, 2, 3, 4) for r in (1, 2, 3, 4)],
        "open": [(cut(top(mics("hh", f"hh_{k}_vl{v}_rr{r}", oh=1, room=.25)), .95), l) for k, v, l in (("half", 4, .6), ("open", 2, .7), ("open", 4, 1)) for r in (1, 2)],
        "pedal": [(cut(top(mics("hh", f"hh_pedal_vl{v}_rr{r}", oh=1, room=.25)), .3), v / 3) for v in (2, 3) for r in (1, 2)],
        "ride": [(cut(top(mics("ride", f"ride_ride_vl{v}_rr{r}", oh=1, room=.3)), 2.2, .6), v / 3) for v in (1, 2, 3) for r in (1, 2, 3)],
        "bell": [(cut(top(mics("ride", f"ride_bell_vl3_rr{r}", oh=1, room=.3)), 2.2, .6), 1) for r in (1, 2)],
        "crash": [(cut(top(mics("crash", f"crash_crash_vl{v}_rr1", oh=1, room=.3)), 3.2, .7), v / 3) for v in (2, 3)],
        "tom": [(cut(warm(mics("htom", f"htom_center_vl{v}", oh=1, snaremic=.6, room=.3), 1.3), .9), v / 16) for v in (9, 16)],
        "floor": [(cut(warm(mics("ltom", f"ltom_center_vl{v}", oh=1, kickmic=.6, room=.3), 1.3), 1.1), v / 16) for v in (9, 16)],
    }
    return H


def dusty():
    """The same kit as if lifted off an old record and hit out of an old sampler."""
    old = lambda x, top_=8500: flt(crush(level(warm(x, 2.4)), 12, 26000), "lowpass", top_, 3)
    return {
        "kick": [(cut(old(bell(bell(mics("kick", f"kick_snon_vl{v}_rr{r}", kickmic=1, lofi=.7), 72, 7, .8), 400, -5), 6000), .34, .5), v / 4) for v in (3, 4) for r in (1, 2, 3)],
        "snare": [(cut(old(bell(bell(mics("snare", f"snare_center_vl{v}", snaremic=.9, lofi=.8, room=.4), 210, 5), 3200, 3)), .3, .55), l) for v, l in SNARES],
        "rimshot": [(cut(old(bell(mics("snare", f"snare_rimshot_vl{v}", snaremic=.9, lofi=.8, room=.5), 210, 5)), .34, .55), 1) for v in (8, 12)],
        "hat": [(cut(old(flt(mics("hh", f"hh_closed_vl{v}_rr{r}", oh=1, lofi=.7), "highpass", 400), 9500), .16, .5), v / 4) for v in (1, 2, 3, 4) for r in (1, 2, 3)],
        "open": [(cut(old(flt(mics("hh", f"hh_{k}_vl4_rr{r}", oh=1, lofi=.7), "highpass", 400), 9500), .5, .5), 1) for k in ("half", "open") for r in (1, 2)],
        "crackle": [(crackle(4.0), 1)],
    }


def crackle(s):
    x = np.zeros((int(s * RATE), 2)); at = rng.integers(0, len(x) - 60, 95)
    for a in at: x[a:a + 24] += (rng.random() ** 3 * rng.choice([-1, 1]) * np.exp(-np.arange(24) / 5))[:, None] * (.4 + .6 * rng.random(2))
    return flt(x, "bandpass", [700, 9000]) + flt(noise(len(x)), "bandpass", [300, 5000])[:, None] * .012


# ---------- drum machines ----------
SQUARES = np.array([205.3, 304.4, 369.6, 522.7, 540.0, 800.0])
def metal(s, tune=1.0):
    t = time(s); return sum(signal.square(2 * np.pi * f * tune * 1.95 * t + i) for i, f in enumerate(SQUARES)) / 6


def sweep(t, base, *drops):
    """A sine whose pitch falls to base; each drop is (how far above, how fast)."""
    f = base + sum(a * np.exp(-t / d) for a, d in drops); return np.sin(2 * np.pi * np.cumsum(f) / RATE)


def clap(s, tail=.12, lo=900, hi=5200):
    out = []
    for _ in range(2):
        t = time(s); e = sum(np.where(t >= d, np.exp(-(t - d).clip(0) / .0065), 0) for d in (0, .0105, .021)) * .9 + np.where(t >= .031, np.exp(-(t - .031).clip(0) / tail), 0) * .75
        out.append(flt(noise(len(t)), "bandpass", [lo, hi]) * e)
    return stereo(out[0] * .75 + out[1] * .25, out[1] * .75 + out[0] * .25)


REAL = RAW / "VCSL"
def found(pattern):
    return sorted(p for f in (REAL, RAW / "VSCO-2-CE", RAW / "body_percussion") for p in f.rglob("*.wav") if re.search(pattern, p.as_posix()))


def add(*layers):
    n = max(len(x) for x, _ in layers); out = np.zeros((n, 2))
    for x, g in layers: out[:len(x)] += x * g
    return out


def trap():
    t = time(.5); kick = warm(sweep(t, 47, (95, .035), (420, .006)) * np.exp(-t / .13), 2.6) + flt(noise(len(t)), "highpass", 2500) * np.exp(-t / .0035) * .12
    real = lambda v: cut(bell(mics("snare", f"snare_rimshot_vl{v}", snaremic=1, oh=.6), 210, 5), .3, .6)
    def snare(v):
        t = time(.38); body = (np.sin(2 * np.pi * 196 * t) * np.exp(-t / .05) + .5 * np.sin(2 * np.pi * 342 * t) * np.exp(-t / .03)); air = flt(noise(len(t)), "highpass", 1900) * np.exp(-t / .085)
        return warm(add((level(real(v)), .75), (stereo(body), .5), (stereo(air, flt(noise(len(t)), "highpass", 1900) * np.exp(-t / .085)), .17)), 1.8)
    def hat(s, decay, tune):
        t = time(s); x = flt(metal(s, tune) + noise(len(t)) * .35, "highpass", 7200, 4) * np.exp(-t / decay); return stereo(x, np.roll(x, 9))
    claps = [load(p) for p in found(r"/Claps/Clap_rr")]
    rim = time(.09); perc = time(.35)
    H = {
        "kick": [(stereo(kick), 1)], "snare": [(snare(v), 1) for v in (10, 12)],
        "clap": [(warm(add((level(clap(.4)), .8), (level(cut(c, .3)), .5)), 1.5), 1) for c in claps[:3]],
        "hat": [(hat(.09, d, k), l) for d, k, l in ((.013, 1.0, .5), (.017, 1.0, .8), (.021, 1.0, 1), (.019, 1.012, 1))],
        "open": [(hat(.5, .15, 1.0), 1), (hat(.5, .13, 1.01), 1)],
        "rim": [(stereo(flt((np.sin(2 * np.pi * 1667 * rim) + .8 * signal.square(2 * np.pi * 455 * rim)) * np.exp(-rim / .011), "highpass", 350)), 1)],
        "perc": [(stereo(warm(sweep(perc, 330, (260, .02)) * np.exp(-perc / .07), 1.6)), 1), (stereo(warm(sweep(perc, 240, (190, .02)) * np.exp(-perc / .09), 1.6)), .7)],
        "crash": [(cut(flt(mics("crash", "crash_crash_vl3_rr1", oh=1, room=.4), "highpass", 500), 3, .75), 1)],
    }
    return {k: [(cut(x, len(x) / RATE, .25), l) for x, l in v] for k, v in H.items()}


def house():
    """The other famous drum machine. Its cymbals were short recordings of real ones, so real ones are used here, roughened the same way."""
    t = time(.45); kick = warm(sweep(t, 51, (150, .024), (600, .004)) * np.exp(-t / .16), 2.2) + flt(noise(len(t)), "bandpass", [1500, 7000]) * np.exp(-t / .004) * .2
    tin = lambda x, hp=5200: flt(crush(level(x), 7, 32000), "highpass", hp, 3)
    s = time(.28); snare = warm(stereo(sweep(s, 188, (90, .012)) * np.exp(-s / .055) + flt(noise(len(s)), "highpass", 1500) * np.exp(-s / .07) * .32), 1.6)
    claps = [load(p) for p in found(r"/Claps/Clap_rr")]
    return {
        "kick": [(cut(stereo(kick), .45), 1)], "snare": [(cut(snare, .28), 1)],
        "clap": [(warm(add((level(clap(.45, .1, 800, 4200)), .9), (level(cut(c, .3)), .45)), 1.4), 1) for c in claps[3:6]],
        "hat": [(cut(tin(mics("hh", f"hh_closed_vl{v}_rr{r}", oh=1)), .1, .5), v / 4) for v in (2, 4) for r in (1, 2)],
        "open": [(cut(tin(mics("hh", f"hh_open_vl4_rr{r}", oh=1)), .34, .45), 1) for r in (1, 2)],
        "ride": [(cut(tin(mics("ride", f"ride_ride_vl3_rr{r}", oh=1), 3000), .9, .6), 1) for r in (1, 2)],
        "crash": [(cut(tin(mics("crash", "crash_crash_vl3_rr2", oh=1, room=.4), 1200), 3, .75), 1)],
    }


def perc():
    one = lambda pattern, s: [cut(load(p), s) for p in found(pattern)]
    rows = {"shaker": (r"ShakerHighFaster_(Down|Up)", .2), "tambourine": (r"/Tambourine 1/.*(Hit|Shake)", .4), "conga": (r"/Conga/Conga_HitN_v[23]", .5), "slap": (r"/Conga/Quinto_HitN_v[23]", .4), "low": (r"/Conga/Tumba_HitN_v[23]|/Conga/Conga_HitFM_v2", .6),
            "bongo": (r"BongoH_Hit1_v[23]", .35), "bongolow": (r"BongoL_Hit1_v[23]", .4), "claves": (r"/Claves/Claves1_Hit", .25), "cowbell": (r"Cowbell1_(Normal|Hit)", .5), "wood": (r"/Woodblock/", .25), "cabasa": (r"Cabasa1_Hit", .25), "guiro": (r"Guiro_(Med|Fast)", .5), "guirotap": (r"Guiro_Hit", .2), "claps": (r"/Claps/Clap_rr", .4),
            "stomp": (r"stomp_[lr]_vl2", .5), "dum": (r"Darbuka_1_hit_vl2", .6), "tek": (r"Darbuka_[45]_hit_vl2", .3), "frame": (r"HDrumL_Hit_v3", .8), "frametap": (r"HDrumS_Hit_v3", .4), "triangle": (r"triangle2_hit_(mp|p)", 1.4), "gong": (r"/gong_(2_f|fff)", 6), "cymbals": (r"crash_hit_ff+_(tight|verytight|loose)\.", 1.6), "zills": (r"Fing_Cymb", 1.2), "castanet": (r"wood_click_", .12), "slit": (r"slitdrum\d_ff_1", .5)}
    out = {}
    for voice, (pattern, s) in rows.items():
        hits = one(pattern, s)
        if not hits: print("  nothing found for", voice); continue
        out[voice] = [(x, 1 if "_v2_" not in p.name else .7) for x, p in zip(hits, found(pattern))][:6]
    return out


# ---------- notes ----------
NAMES = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}
def named(text):
    """Note named in a file name, as a semitone 0-11 and the octave it claims, which not every library counts alike."""
    m = re.search(r"(?:^|[_ ])([a-gA-G])(#|b)?(\d)(?=_|\.)", text); return (NAMES[m[1].lower()] + {"#": 1, "b": -1, None: 0}[m[2]]) % 12, int(m[3])


def heard(x, note, guess):
    """The real octave: of the notes with this name, the one whose cycle repeats best in the recording."""
    m = x.mean(1); m = m[onset(x) + int(.12 * RATE):][:int(.35 * RATE)]; m = m - m.mean()
    ac = signal.fftconvolve(m, m[::-1])[len(m) - 1:]; ac /= ac[0] + 1e-12
    def fit(midi):
        lag = RATE / (440 * 2 ** ((midi - 69) / 12)); a, b = int(lag * .985), int(lag * 1.015) + 2
        return ac[a:b].max() if b < len(ac) else -1
    opts = [note + 12 * o for o in range(guess - 1, guess + 4)]; best = max(fit(o) for o in opts)
    return max(o for o in opts if fit(o) > best * .88)  # an octave down repeats just as well, so take the highest good one


def instrument(files, length, tidy=lambda x: x, loud=lambda name: 1, shift=None):
    rows, moved = [], []
    for p in files:
        x = load(p); note, octave = named(p.name)
        moved.append(heard(x, note, octave) - (note + 12 * (octave + 1))); rows.append([p, x, note + 12 * (octave + 1)])
    # One library counts octaves one way throughout, so the usual answer is used for all of its notes.
    by = int(np.median(moved) / 12) * 12 if shift is None else shift
    print("  octaves moved by", by // 12, "| agree:", sum(m == by for m in moved), "of", len(moved))
    return [(m + by, even(cut(tidy(x), length, .5)), loud(p.name)) for p, x, m in rows]


def exact(x):
    """Bells drift from standard tuning, so their strongest tone is measured. Fractions of a semitone are fine in the list."""
    m = x.mean(1)[onset(x) + 2000:][:RATE]; f = abs(np.fft.rfft(m * np.hanning(len(m)), 1 << 19)); return round(69 + 12 * np.log2(np.fft.rfftfreq(1 << 19, 1 / RATE)[f.argmax()] / 440), 2)


def low808():
    out = []
    for midi in range(24, 48, 3):
        f = 440 * 2 ** ((midi - 69) / 12); t = time(2.6); x = sweep(t, f, (f * 1.6, .011), (380, .004)) * np.exp(-t / .95)
        x = .72 * np.tanh(1.9 * x) + .28 * np.tanh(5 * x) * np.exp(-t / .5); x = flt(x, "lowpass", 2600)
        out.append((midi, cut(stereo(x * .55), 2.6, .3), 1))
    return out


def synthbass():
    out = []
    for midi in range(28, 53, 4):
        f = 440 * 2 ** ((midi - 69) / 12); t = time(1.2); saw = signal.sawtooth(2 * np.pi * f * t) * .6 + signal.square(2 * np.pi * f * 1.003 * t) * .35; y = np.zeros(len(t))
        # A filter that closes after each hit: bright and dark versions, crossfaded.
        for fc, tau in ((2600, .05), (900, .16)): y += flt(saw, "lowpass", fc, 2) * np.exp(-t / tau)
        x = np.tanh(1.4 * (y * .5 + flt(saw, "lowpass", 320, 2) * .5 + .8 * np.sin(2 * np.pi * f * t))) * np.exp(-t / .55)
        out.append((midi, even(cut(stereo(x), 1.2, .3)), 1))
    return out


# ---------- held notes: bows, breath, reeds, voices ----------
STAGE = RAW / "VSCO-2-CE"
def files(folder, pattern=r"."):
    return sorted(p for p in folder.rglob("*") if p.suffix.lower() in (".wav", ".flac") and re.search(pattern, p.name))


def quick(x):
    """Skips the slow start of a bow or a breath, so notes land on the beat."""
    e = np.sqrt(signal.fftconvolve((x ** 2).mean(1), np.ones(441) / 441, "same").clip(0)); at = int(np.argmax(e > e[:int(1.2 * RATE)].max() * .3))
    x = x[max(0, at - 300):].copy(); x[:500] *= np.linspace(0, 1, 500)[:, None]; return x


def ring(x, length=3.0, start=1.1, join=.45):
    """Cuts a held note so its end runs back into its middle without a click."""
    n = min(int(length * RATE), len(x) - int(.25 * RATE)); j = int(join * RATE); a = int(min(start * RATE, n * .4)); a = max(a, j)
    x = x[:n].copy(); t = np.linspace(0, np.pi / 2, j)[:, None]; x[n - j:] = x[n - j:] * np.cos(t) + x[a - j:a] * np.sin(t); return x, a / RATE


def steady(x, a=.08, b=.7):
    part = x[int(a * RATE):int(b * RATE)]; return x * min(.13 / (np.sqrt((part ** 2).mean()) + 1e-9), .95 / (abs(x).max() + 1e-9))


def held(paths, tidy=lambda x: x, loud=1, shift=None, **cut_):
    """Like instrument(), with a loop point for every note."""
    raw = [(p, load(p)) for p in paths]; spots = [named(p.name) for p, _ in raw]
    moved = [heard(x, n, o) - (n + 12 * (o + 1)) for (p, x), (n, o) in zip(raw, spots)]; by = int(np.median(moved) / 12) * 12 if shift is None else shift
    print("  octaves moved by", by // 12, "| agree:", sum(m == by for m in moved), "of", len(moved)); out = []
    for (p, x), (n, o) in zip(raw, spots):
        y, a = ring(steady(quick(tidy(x))), **cut_); out.append((n + 12 * (o + 1) + by, y, loud, round(a, 4)))
    return out


def sung(x, f0, ratio, throat):
    """Moves a sung vowel to another pitch while the mouth keeps its shape: one cycle at a time, laid down closer or further apart."""
    m = x.mean(1); per = RATE / f0; marks, at = [], onset(x) + per
    while at < len(m) - 2 * per:  # follow the singer: each cycle starts at its highest peak near where it is expected
        lo = int(at - per * .2); at = lo + int(np.argmax(m[lo:int(at + per * .2)])); marks.append(at); at += per
    marks = np.array(marks); step = per / ratio; out = np.zeros((int(len(m) * 1) + 4000, 2)); t = marks[0]
    while t < marks[-1]:
        c = marks[np.argmin(abs(marks - t))]; h = int(per); g = x[max(0, c - h):c + h]
        if len(g) == 2 * h:
            g = g * np.hanning(2 * h)[:, None]
            if throat != 1: g = signal.resample(g, int(len(g) / throat))
            a = int(t) - len(g) // 2
            if 0 <= a and a + len(g) < len(out): out[a:a + len(g)] += g
        t += step
    return out[:int(marks[-1])]


def singers():
    rows = []
    for p in files(RAW / "legato_vocal_tutorial/Samples/vowel_sustain"):
        n, o = named(p.name); x = load(p); rows.append((heard(x, n, o), x))
    return sorted(rows, key=lambda r: r[0])


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def voices(notes):
    """The singer, a low voice, as recorded where he can reach, and a higher voice made from him above that: a smaller throat, not just a faster tape."""
    rows = singers(); high = rows[-1][0]; print("  sung from", rows[0][0], "to", high); out = []
    for m in notes:
        have, x = min(rows, key=lambda r: abs(r[0] - m)); out.append((m, x if abs(have - m) < 1 else sung(x, hz(have), 2 ** ((m - have) / 12), 1 + .16 * min(1, max(0, m - high) / 8))))
    return out


def voice():
    out = []
    for m, x in voices(range(45, 85, 3)):
        y, a = ring(steady(quick(bell(flt(x, "highpass", 90), 3000, 2)))); out.append((m, y, 1, round(a, 4)))
    return out


def choir():
    """Eight singers from one: each a little off in pitch, time and place."""
    out = []
    for m, x in voices(range(41, 80, 4)):
        x = quick(x); n = int(4.2 * RATE); mix = np.zeros((n, 2))
        for k in range(8):
            y = signal.resample(x[int(rng.integers(0, 6000)):], int(len(x) * 2 ** (rng.normal(0, .11) / 12))).mean(1); d = int(rng.integers(0, 1500)); y = y[:n - d]; w = rng.uniform(.1, .9)
            mix[d:d + len(y), 0] += y * np.cos(w * np.pi / 2); mix[d:d + len(y), 1] += y * np.sin(w * np.pi / 2)
        y, a = ring(steady(flt(mix[:int(min(n, len(x) * .93))], "lowpass", 5200)), 3.4); out.append((m, y, 1, round(a, 4)))
    return out


def accordion():
    """There is no free accordion recording, but a harmonica has the same kind of reeds: three to a note, two of them slightly out of tune, is the accordion sound."""
    out = []
    for m, x, _, a in held([p for p in files(RAW / "VCSL", r"Hohner-Super64") if "Sustains" in p.as_posix()], length=4.2):
        sharp = lambda c: signal.resample(x, int(len(x) / 2 ** (c / 1200)))
        lay = [x, sharp(13), sharp(-11)]; n = min(map(len, lay)); y = lay[0][:n] * .8 + lay[1][:n] * [.75, .45] + lay[2][:n] * [.45, .75]
        y, b = ring(steady(bell(flt(y, "highpass", 140), 1700, 3)), 3.0); out.append((m, y, 1, round(b, 4)))
    return out


# ---------- guitars through an amplifier ----------
def amp(x, drive, tone=4600):
    x = flt(x, "highpass", 110); x = np.tanh(level(x, 1) * drive); x = np.tanh(1.6 * bell(x, 750, 3, .8)); return flt(flt(bell(x, 2700, 4), "lowpass", tone, 4), "highpass", 75)


def electric_strings():
    return {m: x for m, x, _ in instrument(files(RAW / "karoryfer.black-and-green-guitars/Samples/green/ord"), 4)}


def shifted(notes, m):
    have = min(notes, key=lambda k: abs(k - m)); x = notes[have]; return signal.resample(x, int(len(x) * 2 ** ((have - m) / 12)))


def power():
    notes, out = electric_strings(), []
    for m in range(40, 77, 3):
        takes = []
        for side in (0, 1):  # played twice, one on each side
            parts = [shifted(notes, m + k + (.06 if side else -.04)) for k in ((0, 7, 12) if m < 64 else (0, 7))]; n = min(map(len, parts)); takes.append(amp(sum(p[:n] for p in parts), 9).mean(1))
        n = min(map(len, takes)); out.append((m, even(cut(np.stack([takes[0][:n] + .2 * takes[1][:n], takes[1][:n] + .2 * takes[0][:n]], 1), 2.8, .35)), 1))
    return out


def chug():
    notes, out = electric_strings(), []
    for m in range(28, 47, 3):
        parts = [shifted(notes, m + k) for k in (0, 7)]; n = min(map(len, parts)); x = sum(p[:n] for p in parts); x = x[onset(x):]; t = np.arange(len(x)) / RATE
        out.append((m, even(cut(bell(amp(x * np.exp(-t / .09)[:, None], 12, 3800), 110, 5), .4, .5)), 1))
    return out


def pitched(paths, length, held_=False, lowest=30, highest=700):
    """For recordings with no note in their name."""
    out = []
    for p in paths:
        x = load(p); m = x.mean(1)[onset(x) + int(.15 * RATE):][:RATE]; ac = signal.fftconvolve(m, m[::-1])[len(m) - 1:]; a, b = int(RATE / highest), int(RATE / lowest); f = RATE / (a + int(np.argmax(ac[a:b])))
        note = round(69 + 12 * np.log2(f / 440), 2); print("  ", p.name, note)
        if held_: y, l = ring(steady(quick(x)), length); out.append((note, y, 1, round(l, 4)))
        else: out.append((note, even(cut(x, length, .5)), 1))
    return out


V = lambda name: [p for p in files(RAW / "VCSL") if name in p.as_posix()]
SF = lambda name: files(RAW / name)
soft = lambda x: flt(bell(bell(x, 180, 3), 2600, -4), "lowpass", 5200)
SHORT = {"violin": lambda: instrument(files(STAGE, "LLVln_spic"), .5), "brass": lambda: instrument(files(STAGE, "SHTrumpet_stac"), .5), "tuba": lambda: instrument(files(STAGE, "Tuba3_stac"), .6)}

NOTES = {
    "violin": lambda: held(files(STAGE, "LLVln_ArcoVib")), "cello": lambda: held(SF("karoryfer-bigcat.cello")[::2]), "erhu": lambda: held(SF("aliexpress-erhu"), length=2.0, start=.8),
    "strings": lambda: held(files(STAGE, r"VlnEns_susVib")) + [n for n in held(files(STAGE, r"^susvib_")) if n[0] < 55], "pizz": lambda: instrument(files(STAGE, "VlnEns_Pizz"), 1.2) + [n for n in instrument(files(STAGE, "^pizzT"), 1.4) if n[0] < 55],
    "brass": lambda: held(files(STAGE, "SHTrumpet_susvib")) + [n for n in held(files(STAGE, "tenortbn_sus")) if n[0] < 56], "tuba": lambda: held(files(STAGE, "Tuba3_sus"), length=2.4),
    "flute": lambda: held(files(STAGE, "LDFlute")), "clarinet": lambda: held(files(STAGE, "DCClar")), "oboe": lambda: held(files(STAGE, "Oboe_Vib")), "pipes": lambda: held(SF("karoryfer.squidpipes")),
    "harmonica": lambda: held(V("Hohner-Super64/Sustains")), "accordion": accordion, "organ": lambda: held(V("Pipe Organ/Quiet"), length=4.0), "combo": lambda: held(SF("karoryfer.caveman-cosmonaut"), length=2.4, start=.8), "glass": lambda: held(V("Wine Glasses"), length=4.0),
    "didgeridoo": lambda: pitched(V("/Didgeridoo/"), 4.0, True, 40, 130), "voice": voice, "choir": choir, "power": power, "chug": chug,
    "harp": lambda: instrument(files(STAGE, "KSHarp")[::1], 2.6), "banjo": lambda: instrument(SF("ganjo"), 1.4), "nylon": lambda: instrument(SF("karoryfer.emilyguitar"), 2.6, soft), "mandolin": lambda: instrument(V("Strumstick/Finger"), 2.0), "koto": lambda: instrument(V("Dan Tranh/Normal"), 2.8),
    "harpsichord": lambda: instrument(V("Harpsichord, English"), 2.4), "kalimba": lambda: instrument(V("Kalimba, Kenya"), 2.0), "marimba": lambda: instrument(files(STAGE, "Marimba_hit"), 1.8), "steelpan": lambda: instrument(SF("jlearman.SteelDrum"), 1.6), "timpani": lambda: [(m, even(cut(load(p), 2.4, .5)), 1) for m, p in zip((46.5, 49.2, 52.0, 54.1), V("Timpani 1/Hit"))],  # a drum's note is two thirds of its strongest tone
    "808": low808, "synthbass": synthbass,
    "upright": lambda: instrument(sorted((RAW / "karoryfer.meatbass/Samples/pizz").glob("*_rr[12].wav")), 2.2, lambda x: bell(flt(x, "highpass", 35), 900, 2), lambda n: 1 if "vl3" in n else .6),
    "ebass": lambda: instrument([p for p in sorted((RAW / "karoryfer.swagbass/notes").glob("*_rr[12].wav"))], 2.4, lambda x: bell(flt(x, "highpass", 32), 800, 2), lambda n: 1 if "_f_" in n else .5),
    "piano": lambda: instrument(found(r"NoSus_Close"), 4, lambda x: x, lambda n: 1 if "vl4" in n else .5),
    "epiano": lambda: instrument(found(r"FMPiano"), 3.2, lambda x: warm(x, 1.2)),
    "sax": lambda: instrument(found(r"BrettTenor_NV_Main|BrettTenor_Vib_Main"), 2.6, lambda x: bell(x, 2500, 2)),
    "vibes": lambda: instrument(found(r"Vibes_hard"), 3.2), "bells": lambda: [(exact(x), x, l) for m, x, l in instrument(found(r"glock_medium"), 2.6)],
    "guitar": lambda: instrument(files(RAW / "karoryfer.black-and-green-guitars/Samples/green/ord")[::2], 2.6),
}
AS_IS = {"808", "synthbass", "bells", "timpani", "didgeridoo", "power", "chug"}
HITS = {"kit": kit, "dusty": dusty, "trap": trap, "house": house, "perc": perc}
MONO = {"808", "synthbass", "upright", "ebass", "sax", "guitar", "violin", "cello", "erhu", "brass", "tuba", "flute", "clarinet", "oboe", "pipes", "harmonica", "didgeridoo", "voice", "banjo", "nylon", "mandolin", "kalimba", "steelpan", "timpani", "chug"}


def true(m, x):
    """The note as it really sounds: how far its clearest overtone is from where it should be. Instruments drift, and a fraction of a semitone is easy to put right when playing."""
    y = x.mean(1)[int(.1 * RATE):int(1.3 * RATE)]; f = abs(np.fft.rfft(y * np.hanning(len(y)), 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / RATE); f0 = 440 * 2 ** ((m - 69) / 12); best = (0, 0)
    for h in (1, 2, 3):
        w = (fr > f0 * h * .96) & (fr < f0 * h * 1.04); i = int(np.argmax(f * w)); best = max(best, (f[i], 12 * np.log2(fr[i] / (f0 * h))))
    return round(m + best[1], 2) if abs(best[1]) > .04 else m


def build(pack):
    sound, entry, at = [], {}, GAP
    def put(x):
        nonlocal at
        sound.append(np.zeros((int(GAP * RATE), 2))); sound.append(x); start = at; at += len(x) / RATE + int(GAP * RATE) / RATE
        return [round(start, 4), round(len(x) / RATE, 3)]
    at = int(GAP * RATE) / RATE
    if pack in HITS:
        entry["hits"] = {v: [put(level(x)) + [round(l, 2)] for x, l in hits] for v, hits in HITS[pack]().items()}
    else:
        rows = lambda made: [[m if m % 1 else int(m)] + put(x) + [l, *loop] for m, x, l, *loop in sorted(((m if pack in AS_IS else true(m, x), x, *more) for m, x, *more in made), key=lambda r: (r[0], r[2]))]
        entry["notes"] = rows(NOTES[pack]())
        if pack in SHORT: entry["short"] = rows(SHORT[pack]())
    all_ = np.concatenate(sound + [np.zeros((int(GAP * RATE), 2))])
    if pack in MONO: all_ = all_.mean(1)
    OUT.mkdir(exist_ok=True); sf.write(OUT / f"{pack}.mp3", all_, RATE, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="VARIABLE", compression_level=.35)
    return pack, entry, len(all_) / RATE, (OUT / f"{pack}.mp3").stat().st_size


if __name__ == "__main__":
    packs = sys.argv[1:] or [*HITS, *NOTES]
    known = json.loads(MAP.read_text(encoding="utf-8")) if MAP.exists() else {}
    with ProcessPoolExecutor(4) as pool:
        for pack, entry, secs, size in pool.map(build, packs):
            known[pack] = entry; print(f"{pack:10} {secs:6.1f} s {size // 1024:5} KB  {len(entry.get('notes', [])) or {k: len(v) for k, v in entry['hits'].items()}}")
    MAP.write_text(json.dumps(known, separators=(",", ":")), encoding="utf-8", newline="\n")
