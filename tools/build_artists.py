"""Build public/data/artists.json: one record per artist, with genres pointing at records.

Reads data-raw/wd_artists.jsonl (fetch_artists.py), data-raw/wd_jobs.json (fetch_jobs.py) and tools/people.json (match_people.py).
  artists: [id, name, year active from, year born, year ended]; the id is a Wikidata id, or "name:..." for artists Wikidata lacks
  genres: slug -> {shaped, now, hear}, each a list of positions in artists. shaped and now mirror sound.js and now.js.
"""
import json, re
from match_people import ROOT, LIST_ROLES, node

MOST = 24  # artists kept per genre; the full list stays in data-raw
rows = json.loads((ROOT / "public/data/genres.json").read_text(encoding="utf-8"))["genres"]
people = json.loads((ROOT / "tools/people.json").read_text(encoding="utf-8"))
listed = {g: a for g, a in map(json.loads, (ROOT / "data-raw/wd_artists.jsonl").open(encoding="utf-8")) if a}

jobs = json.loads((ROOT / "data-raw/wd_jobs.json").read_text(encoding="utf-8"))
MUSIC = re.compile(r"sing|rapp|music|compos|songwr|disc jockey|\bDJ\b|record producer|beatmaker|lyric|vocal|conductor|instrument|bandleader|choir|cantor|organist|accordion|(guitar|pian|drumm|bass|cell|violin|saxophon|trumpet|flaut|flut|harp|percussion|keyboard|clarinet|trombon|oud|sitar|tabla|banjo|mandolin|fiddl|lut|harmonic|turntabl)", re.I)
MUSICAL = {o for o, n in jobs["names"].items() if MUSIC.search(n)}


def plays(i):
    """Bands have no occupation. A person counts when music is at least half of what they do."""
    does = jobs["jobs"].get(i, [])
    return not does or sum(o in MUSICAL for o in does) * 2 >= len(does)


facts, spread = {}, {}
for group in listed.values():
    for i, name, fame, start, born, end in group:
        facts[i] = [i, name, start, born, end]
        spread[i] = spread.get(i, 0) + 1

artists, at = [], {}
def record(i, name=None):
    if i not in at:
        at[i] = len(artists)
        artists.append(facts.get(i) or [i, name, None, None, None])
    return at[i]

by_hand, genres = node(LIST_ROLES), {}
for row in rows:
    slug, entry = row[0], {}
    for role, names in by_hand.get(slug, {}).items():
        entry[role] = [record(people.get(n) or "name:" + re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-"), n) for n in names]
    # Known artists first, but someone tagged with thirty genres says little about any one of them.
    best = sorted((a for a in listed.get(row[8], []) if plays(a[0])), key=lambda a: (-a[2] / spread[a[0]], a[1]))[:MOST]
    # Names in no Latin script or left as an id can't be read on the page.
    best = [a for a in best if re.search(r"[A-Za-z]", a[1]) and not re.fullmatch(r"Q\d+", a[1])]
    if best: entry["hear"] = [record(a[0]) for a in best]
    if entry: genres[slug] = entry

out = ROOT / "public/data/artists.json"
out.write_text(json.dumps({"fields": ["id", "name", "from", "born", "ended"], "artists": artists, "genres": genres}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
print(len(genres), "genres with people,", sum("hear" in g for g in genres.values()), "from Wikidata,", len(artists), "artists,", out.stat().st_size // 1024, "KB")
