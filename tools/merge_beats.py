"""Puts beats that have been researched and then checked by a second agent into public/grooves.js. "thin" ones wait. Run: python -X utf8 tools/merge_beats.py   then measure the new ones (preview/measure.js, tools/set_levels.py) and run the tests."""
import json, re, sqlite3
from pathlib import Path
import beatcheck

ROOT = Path(__file__).resolve().parent.parent
FILE = ROOT / "public/grooves.js"


def put(s, key, name, r):
    """The book with this beat in it. The names a style goes by stay as they are."""
    time, lines = f"{r['bpm']}/{r['per']}{'s' if r['swing'] else ''}", "\n".join(r["parts"])
    # The book is JavaScript, and these answers come from agents that read the web: nothing that could end the text or start code gets in.
    if not re.fullmatch(r"[a-z0-9-]+", key) or re.search(r"[`\\$|\r\n]", name) or re.search(r"[`\\$|]", time + lines): raise ValueError(f"{key}: unsafe text in a beat")
    was = re.compile(rf"^\*?{re.escape(key)}\|([^|\n]*)\|([^|\n]*)\|([^\n]*)\n(?:[^\n|*`]*;[^\n`]*\n)+", re.M)
    if was.search(s): return was.sub(lambda m: f"{key}|{m[1]}|{time}|{m[3]}\n{lines}\n", s, count=1)
    plain = re.sub(r"[^a-z0-9]+", " ", name.lower()).strip()
    end = s.index("\n`;") + 1
    return s[:end] + f"{key}|{name}|{time}|{plain}\n{lines}\n" + s[end:]


def main():
    s = old = FILE.read_text(encoding="utf-8")
    db, done = sqlite3.connect(ROOT / "data-raw/backlog.db", timeout=60), []
    for key, name, r in db.execute("SELECT key, name, result FROM jobs WHERE kind = 'beatcheck' AND state = 'done'"):
        r = json.loads(r)
        if "borrow" in r or "parts" not in r or r["sure"] == "thin": continue
        if bad := beatcheck.problem(r): print("left out", key, bad); continue
        new = put(s, key, name, r)
        if new != s: done.append(key)
        s = new
    if s != old: FILE.write_text(s, encoding="utf-8", newline="\n")
    print(len(done), "beats changed:", *done)


if __name__ == "__main__":
    main()
