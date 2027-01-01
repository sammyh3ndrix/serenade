"""The mechanical half of checking a beat: can it be played, and do the notes agree with each other. Whether it is the right beat is for sources to say (tools/beats.md)."""
import functools, json, re, subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHORDS = {"M", "m", "5", "7", "m7", "M7", "sus", "8", "d", "n", "n9"}
LOW = {"808", "dirt808", "bass", "ebass", "upright", "sub", "slap"}
LEVELS = ("confirmed", "likely", "thin")
link = lambda u: isinstance(u, str) and re.match(r"https?://[^\s/]+\.[^\s/]+", u)


@functools.lru_cache
def now():
    return json.loads(subprocess.run(["node", str(HERE / "beats_now.mjs")], capture_output=True, text=True, encoding="utf-8", check=True).stdout)


def notes(steps):
    """(step, length, semitones) for every note."""
    return [(m.start(), len(m[0]), int(m[0][0], 36)) for m in re.finditer(r"[0-9a-z]_*", steps)]


def clashes(parts):
    """Long notes that sit a semitone above the bass under them: nearly always a wrong note, outside the styles that want it."""
    low = next((p for p in parts if p[1] in LOW), None)
    if not low: return []
    total, out = max(len(p[4]) for p in parts), []
    bass = {}
    for s, n, v in notes(low[4] * (total // len(low[4]))):
        for i in range(s, s + n): bass[i] = v + low[3]
    for label, voice, chord, shift, steps in parts:
        if voice in LOW or voice not in now()["voices"]["played"]: continue
        out += [f"{label} step {s + 1}" for s, n, v in notes(steps * (total // len(steps))) if n >= 4 and s in bass and (v + shift - bass[s]) % 12 == 1]
    return out


def problem(r):
    """What is wrong with a researched beat, or ''."""
    if not isinstance(r.get("bpm"), int) or not 40 < r["bpm"] < 260: return "bpm must be a whole number"
    if r.get("per") not in range(1, 13) or not isinstance(r.get("swing"), bool): return "per is steps per beat (1 to 12) and swing is true or false"
    parts, voices = [], now()["voices"]
    if not isinstance(r.get("parts"), list) or not 2 <= len(r["parts"]) <= 8: return "parts must be 2 to 8 lines"
    for l in r["parts"]:
        m = re.fullmatch(r"([^;|*`\\$\r\n]{1,24});(\w+)(?::[\d/.]+)?(?:\.(\w+))?(?:@(-?\d+))?;([0-9a-z._\-]+)", l if isinstance(l, str) else "")
        if not m: return f"can't read the part {l!r}"
        label, voice, chord, shift, steps = m[1], m[2], m[3], int(m[4] or 0), m[5]
        if voice not in voices["struck"] + voices["played"]: return f"there is no instrument called {voice}"
        if chord and chord not in CHORDS: return f"there is no chord kind called {chord}"
        if not re.fullmatch(r"[0-9a-z.][0-9a-z._]*" if voice in voices["played"] else r"[xortq.\-]+", steps) or not steps.strip("._"): return f"{label}: those steps don't suit {voice}"
        parts.append((label, voice, chord, shift, steps))
    total = max(len(p[4]) for p in parts)
    if total > 128 or any(total % len(p[4]) for p in parts): return "every part must fit evenly into the longest one, 128 steps at most"
    if bad := clashes(parts):
        if not r.get("clash"): return f"these rub a semitone against the bass: {', '.join(bad[:4])}. Fix them, or say in clash why the style wants it"
    if r.get("sure") not in LEVELS: return "sure must be confirmed, likely or thin"
    facts = r.get("facts")
    if not isinstance(facts, list) or len(facts) < 3 or not all(isinstance(f, list) and len(f) == 2 and isinstance(f[0], str) and f[0].strip() and link(f[1]) for f in facts): return "facts must be at least three [what the source says about the rhythm, tempo, bass or harmony, web address]"
    sites = {re.sub(r"^www\.", "", re.match(r"https?://([^/]+)", f[1])[1].lower()) for f in facts}
    if r["sure"] == "confirmed" and len(sites) < 2: return "confirmed needs two different sites"
    if not isinstance(r.get("songs"), list) or not r["songs"] and r["sure"] != "thin": return "songs must list recordings this beat is typical of"
    return "" if isinstance(r.get("changed"), str) and r["changed"].strip() else "say in changed what was wrong before, or that it held up"
