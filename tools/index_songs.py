"""Puts every playable song into one file, so the search can find them by name.

Reads public/data/songs.json and public/data/videos/*.json, writes public/data/titles.json: {artist id: [video, title, video, title, ...]}, best known songs first.
"""
import glob
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "public" / "data"


def build():
    songs = json.loads((DATA / "songs.json").read_text(encoding="utf-8"))
    out = {}
    for who, rows in songs.items():
        out[who] = [(r[0], r[1]) for r in rows]
    for f in sorted(glob.glob(str(DATA / "videos" / "*.json"))):
        for who, rows in json.loads(Path(f).read_text(encoding="utf-8")).items():
            have = out.setdefault(who, [])
            seen = {v for v, _ in have} | {t.lower() for _, t in have}
            for v, t in (r[:2] for r in rows):
                if v not in seen and t.lower() not in seen:
                    seen |= {v, t.lower()}
                    have.append((v, t))
    flat = {who: [x for pair in rows for x in pair] for who, rows in out.items() if rows}
    path = DATA / "titles.json"
    path.write_text(json.dumps(flat, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(flat), "artists,", sum(len(v) // 2 for v in flat.values()), "songs,", round(path.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    build()
