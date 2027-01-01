"""Takes entries the owner has ruled out off the map, and keeps everything that was connected to them in order.

Genres and artists are numbered by position in genres.json, artists.json and galaxy.json, so every reference is renumbered here.
Run: python -X utf8 tools/tidy.py   after build_data.py, build_artists.py or build_galaxy.py. Running it twice changes nothing.
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "public/data"
GONE = ["coon-song", "comedy", "parody", "cyberpunk", "science-fiction", "adhan", "rapping"]
MERGE = {"rapping": "hip-hop"}  # its branches and its name (for search and old links) move here
ARTISTS = {"rapping": "hip-hop", "comedy": "comedy-music", "parody": "parody-music", "cyberpunk": "cyberpunk-music", "science-fiction": "science-fiction-music"}  # where artists with no other genre go
MOVE = {"Q386053": "pop-music"}  # Donny Osmond was only listed under comedy
NOT_MUSIC = {"Q2036003", "Q2327259", "Q39052839", "Q8822", "Q906186", "Q153796", "Q753209", "Q6142591"}  # cartoons, shows, a book series and novelists
load = lambda f: json.loads((DATA / f).read_text(encoding="utf-8"))
save = lambda f, d: (DATA / f).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")


def genres(d):
    G, aka = d["genres"], d["fields"].index("aka")
    at = {g[0]: i for i, g in enumerate(G)}
    gone = {at[s] for s in GONE if s in at}
    into = {at[a]: at[b] for a, b in MERGE.items() if a in at}
    up = {}
    for c, p, *_ in d["edges"]: up.setdefault(c, []).append(p)
    edges = {(c, p): rest for c, p, *rest in d["edges"] if c not in gone and p not in gone}
    for c, p, *rest in d["edges"]:
        if p in into and c not in gone and c != into[p]: edges.setdefault((c, into[p]), rest)
    have = {c for c, _ in edges}
    for c, p, *rest in d["edges"]:  # nothing is cut loose: a genre that lost its only parent hangs from that one's parent
        if p in gone and c not in gone and c not in have:
            for q in up.get(p, []):
                if q not in gone: edges.setdefault((c, q), rest)
    for a, b in into.items():
        G[b] += [[]] * (aka + 1 - len(G[b]))
        G[b][aka] = [*G[b][aka], G[a][1]]
    new = {old: n for n, old in enumerate(i for i in range(len(G)) if i not in gone)}
    d["genres"] = [g for i, g in enumerate(G) if i not in gone]
    d["edges"] = sorted([new[c], new[p], *rest] for (c, p), rest in edges.items())


def artists(a, s):
    lists, rows, first = a["genres"], s["genres"], len(a["artists"])
    for old in (g for g in GONE if g in lists):
        rest = lists.pop(old)
        elsewhere = {i for g in lists.values() for l in g.values() for i in l}
        n = next(i for i, r in enumerate(rows) if r[0] == old)
        extra = {first + i for i, p in enumerate(s["people"]) if set(p[5]) - {n}}
        to = ARTISTS[old]
        for l in rest.values():
            for i in l:
                who = a["artists"][i][0]
                if who in NOT_MUSIC: continue
                if to not in lists and to not in [r[0] for r in rows]:  # the music version had no artists yet: it takes over the spot in the galaxy
                    rows[n][0] = to; lists[to] = {"hear": []}
                if i in elsewhere | extra and rows[n][0] != to: continue
                home = lists[MOVE.get(who, to)].setdefault("hear", [])
                if i not in home: home.append(i)
    gone = {i for i, r in enumerate(rows) if r[0] in GONE}
    new = {old: n for n, old in enumerate(i for i in range(len(rows)) if i not in gone)}
    for head in gone:  # a clump whose lead genre goes is led by its biggest one left
        clump = [i for i, r in enumerate(rows) if r[5] == head and i not in gone]
        if clump:
            lead = max(clump, key=lambda i: sum(map(len, lists.get(rows[i][0], {}).values())))
            for i in clump: rows[i][5] = lead
    s["genres"] = [[*r[:5], new[r[5]], *r[6:]] for i, r in enumerate(rows) if i not in gone]
    for p in s["people"]: p[5] = [new[g] for g in p[5] if g in new]
    out = {i for i, p in enumerate(a["artists"]) if p[0] in NOT_MUSIC}
    num = {old: n for n, old in enumerate(i for i in range(first + len(s["people"])) if i not in out)}
    a["artists"] = [p for i, p in enumerate(a["artists"]) if i not in out]
    for g in lists.values():
        for role in g: g[role] = [num[i] for i in g[role] if i in num]
    s["links"] = [[num[x], num[y], *rest] for x, y, *rest in s["links"] if x in num and y in num]
    a["genres"] = dict(sorted(lists.items()))


if __name__ == "__main__":
    d, a, s = load("genres.json"), load("artists.json"), load("galaxy.json")
    was = len(d["genres"]), len(d["edges"]), len(a["artists"]), len(s["genres"]), len(s["links"])
    genres(d); artists(a, s)
    save("genres.json", d); save("artists.json", a); save("galaxy.json", s)
    print("genres, links between them, artists, galaxy genres, influences:", was, "->", (len(d["genres"]), len(d["edges"]), len(a["artists"]), len(s["genres"]), len(s["links"])))
