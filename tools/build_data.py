"""Merge Wikidata, MusicBrainz, Wikipedia's genre boxes and the hand-written lineage into public/data/genres.json."""
import csv
import json
import re
import unicodedata
from collections import Counter, defaultdict, deque
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data-raw"
SUB, INFLUENCE, FUSION, CURATED = range(4)
WD_TYPES = {"P279": SUB, "P737": INFLUENCE, "P144": INFLUENCE, "P941": INFLUENCE}
# MusicBrainz label -> (type, True when the other genre is the parent)
MB_TYPES = {
    "subgenre of": (SUB, True), "subgenres": (SUB, False),
    "influenced by": (INFLUENCE, True), "influenced genres": (INFLUENCE, False),
    "fusion of": (FUSION, True), "has fusion genres": (FUSION, False),
}
# Genres that settle which colour family everything beneath them belongs to.
ANCHORS = {
    "r": ["blues", "jazz", "soul", "funk", "rhythm and blues", "hip-hop", "gospel music", "reggae", "disco"],
    "e": ["rock music", "electronic music", "electronic dance music", "pop music", "punk rock", "heavy metal", "metal music", "ambient music", "house music", "techno"],
    "w": ["traditional folk music", "folk music", "classical music", "opera", "religious music", "country music", "world music", "dance music", "Latin music"],
}


def rows(name):
    path = RAW / f"{name}.csv"
    if not path.exists():
        print("missing", path.name)
        return []
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def tail(uri):
    return uri.rsplit("/", 1)[-1]


def slugify(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower().replace("&", "n")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def ordinal(n):
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def read_date(value, precision):
    m = re.match(r"([+-]?\d+)-", value)
    if not m or int(m[1]) <= 0:
        return None
    y = int(m[1])
    if precision >= 9:
        return y, str(y)
    if precision == 8:
        return y // 10 * 10, f"{y // 10 * 10}s"
    if precision == 7:
        c = (y - 1) // 100 + 1
        return (c - 1) * 100 + 50, f"{ordinal(c)} century"
    return None


def more_links(genres, edges, by_name, est):
    """Links from Wikipedia's fact boxes (fetch_family.py) and tools/lineage.txt, for pairs that have none yet."""
    names = {plain(n): q for q, g in sorted(genres.items(), key=lambda kv: kv[1]["links"]) for n in [*g.get("aka", []), g["name"]]}
    for n, q in by_name.items():
        if q in genres:
            names.setdefault(plain(n), q)
    added, clash, lost, never = {}, [], set(), set()  # never: links a Wikipedia box claims and we checked to be wrong

    def add(child, parent, kind, source, said=False):
        # A whole country's music isn't a kind of metal because it has a metal scene.
        if not child or not parent or child == parent or source != "lineage" and re.match(r"music of ", genres[child]["name"], re.I) or (child, parent) in edges or (parent, child) in edges or (plain(genres[child]["name"]), plain(genres[parent]["name"])) in never:
            return
        # A small page may claim a famous genre came out of it. That counts when the famous one has a date after it, or says so itself.
        big, little = genres[child]["links"], genres[parent]["links"]
        if source != "lineage" and kind != SUB and not said and genres[parent]["year"] is None and big >= 20 and big >= 3 * little:
            clash.append((genres[parent]["name"], None, genres[child]["name"], genres[child]["year"], "claimed"))
            return
        # Nor does cumbia, which has no date here, come out of reggaeton because a page lists the two as a mix.
        if source != "lineage" and kind != SUB and not said and genres[child]["year"] is None and genres[parent]["year"] and big >= 15:
            clash.append((genres[parent]["name"], genres[parent]["year"], genres[child]["name"], None, "undated"))
            return
        a, b = genres[child]["year"], genres[parent]["year"]
        if a is not None and b is not None and a < b - 1:  # nothing comes out of what is younger than it
            clash.append((genres[parent]["name"], b, genres[child]["name"], a, source))
            return
        edges[child, parent] = added[child, parent] = (kind, source)

    for line in (ROOT / "tools" / "lineage.txt").read_text("utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        wrong = line.startswith("not ")
        parent, kids = line.removeprefix("not ").split("|")
        for name in [parent, *kids.split(", ")]:
            if plain(name) not in names:
                lost.add(name)
        for kid in kids.split(", "):
            if wrong:
                never.add((plain(kid), plain(parent)))
            else:
                add(names.get(plain(kid)), names.get(plain(parent)), INFLUENCE, "lineage")
    if lost:
        raise SystemExit(f"tools/lineage.txt names genres that are not in the data: {', '.join(sorted(lost))}")
    if (RAW / "wp_boxes.json").exists():
        boxes, titles = (json.loads((RAW / f).read_text("utf-8")) for f in ("wp_boxes.json", "wp_titles.json"))
        page = {}
        for q, t in sorted(titles.items(), key=lambda kv: genres.get(kv[0], {}).get("links", 0)):
            if q in genres:
                page[boxes.get(t, {}).get("to", t)] = q
        says = {q: set(boxes.get(t, {}).get("box", {}).get("stylistic_origins", ())) for t, q in page.items()}

        def find(t, whole=False):
            """The genre a link means. Easycore's link lands on the pop-punk page, and that must not make it pop-punk."""
            to, own = boxes.get(t, {}).get("to", t), names.get(plain(re.sub(r" \((music(al)? )?(genre|style)\)$", "", t)))
            same = to == t or SequenceMatcher(None, plain(to).replace(" ", ""), plain(t).replace(" ", "")).ratio() > .75
            return own or (page.get(to) if same or not whole else None)

        for t, q in page.items():
            for field, links in boxes.get(t, {}).get("box", {}).items():
                for other in filter(None, (find(l, field != "stylistic_origins") for l in links)):
                    if field == "stylistic_origins":
                        add(q, other, INFLUENCE, "wikipedia", said=True)
                    elif field == "derivatives" and says.get(other) and genres[other]["links"] >= max(20, genres[q]["links"]) and q not in map(find, says[other]):
                        clash.append((genres[q]["name"], None, genres[other]["name"], None, "disputed"))  # the better known page tells its own origins differently
                    else:
                        add(other, q, {"derivatives": INFLUENCE, "fusiongenres": FUSION}.get(field, SUB), "wikipedia")
    if (RAW / "wp_more.json").exists():
        # These boxes are looser than the English ones, so they only speak for genres that would otherwise lead nowhere.
        leads = {p for _, p in edges}
        for lang, d in json.loads((RAW / "wp_more.json").read_text("utf-8")).items():
            page = {t.lower(): q for q, t in d["titles"].items() if q in genres}
            for q, t in d["titles"].items():
                for field, links in d["box"].get(t, {}).items() if q in genres else ():
                    for other in filter(None, (page.get(l.lower()) for l in links)):
                        if field == "stylistic_origins":
                            if other not in leads:
                                add(q, other, INFLUENCE, "other languages", said=True)
                        elif q not in leads:
                            add(other, q, {"derivatives": INFLUENCE, "fusiongenres": FUSION}.get(field, SUB), "other languages")
    print(len(added), "links added on top:", dict(Counter(s for _, s in added.values())), len(clash), "left out because the dates or the other page say otherwise")
    (RAW / "clashes.json").write_text(json.dumps(clash, ensure_ascii=False, indent=0), "utf-8")
    (RAW / "others.json").write_text(json.dumps([[genres[p]["name"], genres[c]["name"]] for (c, p), (_, s) in added.items() if s == "other languages"], ensure_ascii=False), "utf-8")
    return added


def plain(name):
    return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()).strip()


def main():
    genres, edges = {}, {}

    def link(child, parent, kind, source):
        if child == parent or child not in genres or parent not in genres:
            return
        old = edges.get((child, parent))
        if old is None or kind > old[0]:
            edges[child, parent] = (kind, source)

    for r in rows("wd_genres"):
        q = tail(r["g"])
        if re.fullmatch(r"Q\d+", r["label"]):
            continue
        genres.setdefault(q, {"name": r["label"], "desc": r["desc"], "links": int(r["links"] or 0),
                              "mb": r["mb"], "year": None, "when": "", "place": "", "src": "wikidata"})
    missing = RAW / "wd_missing.json"
    extra = json.loads(missing.read_text("utf-8")) if missing.exists() else {}
    extra = {q: e for q, e in extra.items() if e["label"] and q not in genres
             and (e["mb"] or "Q188451" in e["is"] or "genre" in e["desc"].lower())}
    for q, e in extra.items():
        genres[q] = {"name": e["label"], "desc": e["desc"], "links": e["links"], "mb": e["mb"],
                     "year": None, "when": "", "place": "", "src": "wikidata"}
        for d in filter(None, (read_date(*x) for x in e["dates"])):
            genres[q]["year"], genres[q]["when"] = d
    for r in rows("wd_dates"):
        g, d = genres.get(tail(r["g"])), read_date(r["date"], int(r["prec"]))
        if g and d and (g["year"] is None or d[0] < g["year"]):
            g["year"], g["when"] = d
    for r in rows("wd_places"):
        g = genres.get(tail(r["g"]))
        if g and not g["place"]:
            g["place"] = r["place"]

    by_mb = {g["mb"]: q for q, g in genres.items() if g["mb"]}
    by_name = {}
    for q, g in sorted(genres.items(), key=lambda kv: kv[1]["links"]):
        by_name[g["name"].lower()] = q
    mb_list = RAW / "mb_genres.json"
    for m in json.loads(mb_list.read_text("utf-8")) if mb_list.exists() else []:
        if m["id"] in by_mb:
            continue
        q = by_name.get(m["name"].lower())
        if q is None or genres[q]["mb"]:
            q = "mb-" + m["id"]
            genres[q] = {"name": m["name"], "desc": m["note"], "links": 0, "mb": m["id"],
                         "year": None, "when": "", "place": "", "src": "musicbrainz"}
        genres[q]["mb"] = m["id"]
        by_mb[m["id"]] = q

    for r in rows("wd_edges"):
        link(tail(r["g"]), tail(r["o"]), WD_TYPES[tail(r["p"])], "wikidata")
    for q, e in extra.items():
        for prop, targets in e["parents"].items():
            for t in targets:
                link(q, t, WD_TYPES[prop], "wikidata")
    unknown, crawled = Counter(), 0
    rel_file = RAW / "mb_rels.jsonl"
    for line in rel_file.read_text("utf-8").splitlines() if rel_file.exists() else []:
        rec = json.loads(line)
        crawled += 1
        for label, other in rec["rels"]:
            if label not in MB_TYPES:
                unknown[label] += 1
                continue
            kind, other_is_parent = MB_TYPES[label]
            a, b = by_mb.get(rec["id"]), by_mb.get(other)
            if a and b:
                link(*((a, b) if other_is_parent else (b, a)), kind, "musicbrainz")

    def known(name):
        q = by_name.get(name.lower())
        if q not in genres:
            raise SystemExit(f"tools/fixes.txt names a genre that is not in the data: {name}")
        return q

    for line in (ROOT / "tools" / "fixes.txt").read_text("utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        action, name, *rest = line.split("|")
        if action == "merge":
            keep, extra_q = known(name), known(rest[0])
            for (c, p), (kind, source) in list(edges.items()):
                if extra_q in (c, p):
                    del edges[c, p]
                    link(keep if c == extra_q else c, keep if p == extra_q else p, kind, source)
            gone = genres.pop(extra_q)
            by_name[rest[0].lower()] = keep
            genres[keep]["links"] = max(genres[keep]["links"], gone["links"])
            genres[keep]["mb"] = genres[keep]["mb"] or gone["mb"]
            genres[keep].setdefault("aka", []).append(gone["name"])
        elif action == "link":
            link(known(name), known(rest[0]), {"sub": SUB, "influence": INFLUENCE, "fusion": FUSION}[rest[1]], "fix")
        elif action in ("add", "edit"):
            if action == "edit":
                q = known(name)
            elif name.lower() in by_name:  # a source has caught up; keep its entry
                continue
            else:
                q = by_name[name.lower()] = "cur-" + slugify(name)
                genres[q] = {"name": name, "links": 1, "mb": "", "place": "", "src": "fix"}
            when, year, desc, *fam = rest
            genres[q].update(when=when, year=float(year) if year else None, desc=desc)
            if fam:
                genres[q]["fam"] = fam[0]
        else:
            raise SystemExit(f"tools/fixes.txt has an unknown action: {action}")

    curated, order = {}, []
    for line in (ROOT / "tools" / "curated.txt").read_text("utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        key, match, name, when, year, fam, parents, desc = line.split("|")
        q = by_name.get(match.lower()) if match else None
        if q is None:
            if match:
                print("  curated genre has no source match:", match)
            q = "cur-" + key
            genres[q] = {"links": 1, "mb": "", "place": "", "src": "curated"}
        genres[q].update(name=name, when=when, year=float(year), desc=desc, fam=fam, curated=True)
        curated[key] = q
        order.append((q, parents.split()))
    for q, parents in order:
        for p in parents:
            link(q, curated[p], CURATED, "curated")

    linked = {n for e in edges for n in e}
    dropped = [q for q, g in genres.items() if q not in linked and not g["mb"]]
    for q in dropped:
        del genres[q]

    parents, kids = defaultdict(list), defaultdict(list)
    for c, p in edges:
        parents[c].append(p)
        kids[p].append(c)

    queue, seen = deque(), set()
    for q, g in genres.items():
        if "fam" in g:
            queue.append(q)
            seen.add(q)
    for fam, names in ANCHORS.items():
        for n in names:
            q = by_name.get(n.lower())
            if q in genres and q not in seen:
                genres[q]["fam"] = fam
                queue.append(q)
                seen.add(q)
    while queue:
        q = queue.popleft()
        for k in kids[q]:
            if k not in seen:
                seen.add(k)
                genres[k]["fam"] = genres[q]["fam"]
                queue.append(k)

    # Undated genres get an estimate, used for ordering only and never displayed.
    est = {q: g["year"] for q, g in genres.items() if g["year"] is not None}
    for _ in range(12):
        new = {}
        for q in genres:
            if q in est:
                continue
            up = [est[p] for p in parents[q] if p in est]
            down = [est[k] for k in kids[q] if k in est]
            if up:
                new[q] = max(up) + 4
            elif down:
                new[q] = min(down) - 4
        if not new:
            break
        est.update(new)

    # What genres led to comes last and only ever adds, so nothing already on the map moves because of it.
    added = more_links(genres, edges, by_name, est)
    # An undated genre's estimate has to sit between the dated ones it came from and the dated ones it led to.
    old, young = defaultdict(list), defaultdict(list)
    for c, p in added:
        if genres[p]["year"] is not None:
            old[c].append(genres[p]["year"])
        if genres[c]["year"] is not None:
            young[p].append(genres[c]["year"])
    for q, g in genres.items():
        if g["year"] is None:
            est[q] = max([est.get(q, 1950), *(y + 1 for y in old[q])])
            if young[q] and est[q] >= min(young[q]):
                est[q] = min(young[q]) - 1

    slugs, used = {}, set()
    for q, g in sorted(genres.items(), key=lambda kv: (not kv[1].get("curated"), -kv[1]["links"])):
        s = slugify(g["name"]) or q.lower()
        slugs[q] = s if s not in used else f"{s}-{q.lower()[:11]}"
        used.add(slugs[q])
    ids = sorted(genres, key=lambda q: slugs[q])
    index = {q: i for i, q in enumerate(ids)}
    out = {
        "fields": ["slug", "name", "when", "order", "family", "desc", "place", "links", "wikidata", "musicbrainz", "aka"],
        "genres": [[slugs[q], g["name"][:1].upper() + g["name"][1:], g["when"], round(est.get(q, 1950), 1),
                    g.get("fam", "w"), g["desc"], g["place"], g["links"],
                    q if q[0] == "Q" else "", g["mb"]] + ([g["aka"]] if g.get("aka") else []) for q in ids for g in [genres[q]]],
        "edgeFields": ["child", "parent", "type", "added later"],
        "edgeTypes": ["subgenre of", "influenced by", "fusion of", "curated lineage"],
        "edges": sorted([index[c], index[p], k] + ([1] if (c, p) in added else []) for (c, p), (k, _) in edges.items()),
    }
    dest = ROOT / "public" / "data" / "genres.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"{len(ids)} genres, {len(edges)} links, {len(dropped)} unlinked dropped, {crawled} MusicBrainz pages, "
          f"{sum(g['year'] is not None for g in genres.values())} dated, {dest.stat().st_size // 1024} KB")
    print("link types", Counter(k for k, _ in edges.values()), "families", Counter(g.get("fam", "w") for g in genres.values()))
    if unknown:
        print("unrecognised MusicBrainz labels", unknown)


if __name__ == "__main__":
    main()
