"""Write public/levels.js from the measurements preview/measure.js makes in a browser (data-raw/l*.json, each {"rows": [[beat, level dB, first, now, peak], ...]})."""
import json, re, textwrap
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
rows = {}
for f in ROOT.glob("data-raw/l[0-9].json"):
    t = f.read_text(encoding="utf-8")
    for r in json.JSONDecoder().raw_decode(t[t.index("{"):])[0]["rows"]:
        rows[r[0]] = r
assert len(rows) >= 260, len(rows)
line = ", ".join(f'"{k}": {rows[k][1]}' for k in sorted(rows))
body = textwrap.fill(line, 170, initial_indent="  ", subsequent_indent="  ", break_long_words=False, break_on_hyphens=False)
(ROOT / "public/levels.js").write_text("// How far each beat is turned up or down, in dB, so they all sound equally loud. Measured, not written by hand (tools/set_levels.py). A name ending in ~ is the plain version of a beat that also has a hand-made one.\nexport const LEVELS = {\n" + body + ",\n};\n", encoding="utf-8", newline="\n")
now = [r[3] for r in rows.values()]
print(len(rows), "beats, loudness", min(now), "to", max(now), "| off by over 1 dB:", [(r[0], r[3]) for r in rows.values() if abs(r[3] + 16) > 1])
