"""Puts finished research on the map. Only genres that have been through the second look (kind "check" in backlog.py) go in.

public/data/stories/<slug>.json   who shaped it and who carries it now, with links: {"asof", "shaped": [[name, what, artist id or 0]], "now": [[name, what, link, artist id or 0]], "sources"}
public/data/genres.json           the description, date and place in the genre's own row, and a 1 at the end of rows that have a story
Places on the map hardly move: a genre's height only changes when its old date was MOVE years off or more, and then genres without a date of their own stay just after it.
Run: python -X utf8 tools/merge_stories.py   again whenever more are finished, and after build_data.py
"""
import json, re, sqlite3, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENRES, OUT = ROOT / "public/data/genres.json", ROOT / "public/data/stories"
AS_OF, MOVE = "January 2027", 20
PLACES = {"ska": "Jamaica", "thrash-metal": "United States", "black-metal": "United Kingdom and Norway"}  # what the sources had wrong
HOLD = set()  # written up, but the owner has not decided whether it belongs
DROP = {("rock-music", "King Gizzard & the Lizard Wizard")}  # (genre, artist) that turned out not to fit
fold = lambda s: re.sub(r"^the ", "", re.sub(r"[^\w]+", " ", "".join(c for c in unicodedata.normalize("NFKD", s.casefold()) if not unicodedata.combining(c)).replace("$", "s")).strip())
load = lambda p: json.loads((ROOT / p).read_text(encoding="utf-8"))
dump = lambda d: json.dumps(d, ensure_ascii=False, separators=(",", ":"))


def label(r, g):
    """The date as it fits beside a name on the map. The genre's own page shows it in full."""
    if r["when"] and len(r["when"]) <= 17: return r["when"]
    if g[2] and (not r["year"] or abs(r["year"] - g[3]) < 3): return g[2]
    return f"c. {r['year']}" if r["year"] else ""


def finished():
    db = sqlite3.connect(ROOT / "data-raw/backlog.db", timeout=60)
    return {k: r for k, r in ((k, json.loads(r)) for k, r in db.execute("SELECT key, result FROM jobs WHERE kind = 'check' AND state = 'done' ORDER BY rank")) if r.get("music") is not False and r.get("real") is not False}


def main():
    data, ids, moved, skipped = load("public/data/genres.json"), {}, [], []
    rows, width = data["genres"], data["fields"].index("aka")
    at = {g[0]: i for i, g in enumerate(rows)}
    for a in load("public/data/artists.json")["artists"] + load("public/data/galaxy.json")["people"]:
        ids.setdefault(fold(a[1]), set()).add(a[0])
    who = lambda name: next(iter(ids[fold(name)])) if len(ids.get(fold(name), ())) == 1 else 0  # two artists with one name: no link rather than a wrong one
    if "story" not in data["fields"]: data["fields"].append("story")
    OUT.mkdir(exist_ok=True)
    for slug, r in finished().items():
        if slug not in at or slug in HOLD:
            skipped.append(slug); continue
        g = rows[at[slug]]
        g[5] = r["desc"]; g[2] = label(r, g); g[6] = PLACES.get(slug, r.get("place") or g[6])
        if r["year"] and abs(r["year"] - g[3]) >= MOVE:
            moved.append((g[1], g[3], r["year"])); g[3] = r["year"]
            for child, parent, *_ in data["edges"]:
                k = rows[child]
                if parent == at[slug] and not k[2] and k[3] <= g[3]: k[3] = g[3] + 1
        g += [[]] * (width + 1 - len(g)); g[width + 1:] = [1]
        keep = lambda l: [n for n in l if (slug, n[0]) not in DROP]
        (OUT / f"{slug}.json").write_text(dump({"asof": AS_OF, "when": r["when"], "shaped": [[n, w, who(n)] for n, w in keep(r["shaped"])], "now": [[n, w, u, who(n)] for n, w, u in keep(r["now"])], "sources": r["sources"]}), encoding="utf-8", newline="\n")
    GENRES.write_text(dump(data), encoding="utf-8", newline="\n")
    print(len(list(OUT.glob("*.json"))), "stories on the map; waiting for a decision or a place on it:", skipped)
    for name, a, b in moved: print("moved", name, a, "->", b)


if __name__ == "__main__":
    main()
