"""Build public/data/galaxy.json: where every genre with artists sits in the galaxy, and who influenced whom.

Genres that share artists, or are linked on the genre map, are pulled together; everything else pushes apart.
Reads public/data/{artists,genres}.json, data-raw/wd_influences.json and tools/influences.txt.
  regions: [name, colour, x, y, z, radius] and genres: [slug, x, y, z, region], in thousandths of the galaxy's radius
  people: [id, name, active from, born, ended, genres] for artists that artists.json leaves out; they are numbered after its own
  sources: [name, address] for the links, where {} in an address is the Wikidata id or the article title
  links: [artist, influenced by, source, article]; artists are positions in artists.json
Run: python -X utf8 tools/build_galaxy.py   (needs numpy)
"""
import json, re, zlib
from pathlib import Path
import numpy as np
from regions import REGIONS, lay_out, sort_genres

ROOT = Path(__file__).parent.parent
people = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))
data = json.loads((ROOT / "public/data/genres.json").read_text(encoding="utf-8"))
rows = {g[0]: g for g in data["genres"]}
slugs = [s for s in people["genres"] if s in rows]
at = {s: i for i, s in enumerate(slugs)}

# Musicians artists.json leaves out are added here, after everyone else, so the genre map's own lists don't change.
known, extra = {a[0] for a in people["artists"]}, []
seen, tagged = {}, {}
item = {g[8]: g[0] for g in data["genres"] if g[8]}
for line in (ROOT / "data-raw/wd_artists.jsonl").open(encoding="utf-8"):
    q, group = json.loads(line)
    for r in group or []:
        if r[0] not in known and item.get(q) in at:
            if r[1] not in seen or seen[r[1]][2] < r[2]:
                seen[r[1]] = r
            tagged.setdefault(r[0], []).append(at[item[q]])
for line in (ROOT / "tools/also.txt").read_text(encoding="utf-8").splitlines():
    if line.startswith("#"):
        continue
    if "|" in line:
        name, q, start, born, kinds = line.split(" | ")
        extra.append([q, name, int(start), int(born), None, [at[k] for k in kinds.split() if k in at]])
    else:
        for e in filter(None, line.split("; ")):
            name, _, show = e.partition(" = ")
            r = seen.get(name)
            if r and r[0] not in {x[0] for x in extra}:
                extra.append([r[0], show or name, *r[3:6], sorted(set(tagged[r[0]]))[:12]])
if not known & {x[0] for x in extra}:
    print(len(extra), "added by hand")
N = len(slugs)
first = len(people["artists"])
people["artists"] += extra
members = [sorted({p for part in people["genres"][s].values() for p in part} | {first + n for n, x in enumerate(extra) if i in x[5]}) for i, s in enumerate(slugs)]

# How strongly two genres pull on each other.
W = np.zeros((N, N))
of = {}
for g, ms in enumerate(members):
    for p in ms:
        of.setdefault(p, []).append(g)
for gs in of.values():
    for a in gs:
        for b in gs:
            if a != b:
                W[a, b] += 1 / len(gs)
size = np.array([len(m) for m in members], float)
W /= np.sqrt(np.outer(size, size))
order = [g[0] for g in data["genres"]]
for c, p, kind in data["edges"]:
    a, b = at.get(order[c]), at.get(order[p])
    if a is not None and b is not None and a != b:
        W[a, b] += .12
        W[b, a] += .12

# The big kinds of music become islands, so the map can be read from far away.
edges = [(at[order[c]], at[order[p]], k) for c, p, k in data["edges"] if c != p and order[c] in at and order[p] in at]
region, sure, seeds = sort_genres(slugs, W, edges, [rows[s][6] or "" for s in slugs], [rows[s][4] for s in slugs])
isles, XYZ, head = lay_out(region, size, W)

# Who influenced whom: Wikidata, then the links a person checked against Wikipedia.
index = {a[0]: i for i, a in enumerate(people["artists"])}
names = {}
for i, a in enumerate(people["artists"]):
    names.setdefault(a[1], i)
links = {}
raw = ROOT / "data-raw/wd_influences.json"
if raw.exists():
    for a, b in json.loads(raw.read_text(encoding="utf-8")):
        if a in index and b in index:
            links[index[a], index[b]] = [0, people["artists"][index[a]][0]]
hand = ROOT / "tools/influences.txt"
if hand.exists():
    for line in hand.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        said, article = line.rsplit(" | ", 1)
        who, way, others = re.match(r"(.+?) ([<>]) (.+)", said).groups()
        for name in others.split("; "):
            a, b = names.get(who), names.get(name)
            if a is None or b is None:
                raise SystemExit(f"no artist called {who if a is None else name}: {line}")
            pair = (a, b) if way == "<" else (b, a)
            if a != b:
                links.setdefault(pair, [1, article])

out = ROOT / "public/data/galaxy.json"
out.write_text(json.dumps({
    "regions": [[name, color, *(int(round(v * 1000)) for v in isles[k])] for k, (name, color, _) in enumerate(REGIONS)],
    "genres": [[s, *(int(round(v * 1000)) for v in XYZ[i]), int(region[i]), int(head[i])] for i, s in enumerate(slugs)],
    "people": extra,
    "sources": [["Wikidata", "https://www.wikidata.org/wiki/{}#P737"], ["Wikipedia", "https://en.wikipedia.org/wiki/{}"]],
    "links": [[a, b, *how] for (a, b), how in sorted(links.items())],
}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
print(N, "genres,", len(links), "links,", len({x for k in links for x in k}), "artists linked,", out.stat().st_size // 1024, "KB")
for k, (name, _, _) in enumerate(REGIONS):
    i = np.where(region == k)[0]
    print(f"{name}: {len(i)} genres, at {isles[k].round(2).tolist()}:", ", ".join(slugs[j] for j in i[size[i].argsort()[::-1]][:12]))
