"""Collect the artists Wikidata (CC0) lists for each genre into data-raw/wd_artists.jsonl. Resumable.

Run: python tools/fetch_artists.py, then python -X utf8 tools/build_artists.py
"""
import json, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).parent.parent
OUT = ROOT / "data-raw" / "wd_artists.jsonl"
# Names that are the same in every language are stored under "mul" instead of "en", SZA and Skrillex among them.
# A MusicBrainz artist id keeps out writers and other people who only touch on a genre.
QUERY = """SELECT ?g ?a (SAMPLE(?en) AS ?l) (SAMPLE(?mul) AS ?m) ?s (MIN(YEAR(?w)) AS ?from) (MIN(YEAR(?i)) AS ?made) (MIN(YEAR(?b)) AS ?born) (MIN(YEAR(?d)) AS ?end) WHERE {
  VALUES ?g { %s } ?a wdt:P136 ?g ; wdt:P434 ?mb ; wikibase:sitelinks ?s . FILTER(?s >= 3) 
  OPTIONAL { ?a rdfs:label ?en . FILTER(LANG(?en) = "en") } OPTIONAL { ?a rdfs:label ?mul . FILTER(LANG(?mul) = "mul") } FILTER(BOUND(?en) || BOUND(?mul))
  OPTIONAL { ?a wdt:P2031 ?w } OPTIONAL { ?a wdt:P571 ?i } OPTIONAL { ?a wdt:P569 ?b } OPTIONAL { ?a wdt:P570|wdt:P576 ?d }
} GROUP BY ?g ?a ?s"""


def ask(ids):
    url = "https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(QUERY % " ".join("wd:" + i for i in ids))
    for wait in (3, 15, 40):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "genre-map-importer/1.0"}), timeout=65) as r:
                return json.load(r)["results"]["bindings"]
        except urllib.error.HTTPError as e:
            time.sleep(int(e.headers.get("Retry-After") or wait) if e.code == 429 else wait)
        except (OSError, ValueError):
            time.sleep(wait)
    return None


def fetch(ids):
    """One line per genre asked about. A batch that is too big for the server is split."""
    rows = ask(ids)
    if rows is None:
        if len(ids) == 1:
            print("gave up on", ids[0], flush=True)
            return []
        half = len(ids) // 2
        return fetch(ids[:half]) + fetch(ids[half:])
    found = {i: [] for i in ids}
    year = lambda r, k: int(r[k]["value"]) if k in r else None
    for r in rows:
        found[r["g"]["value"].rsplit("/", 1)[1]].append([r["a"]["value"].rsplit("/", 1)[1], (r.get("l") or r["m"])["value"], int(r["s"]["value"]), year(r, "from") or year(r, "made"), year(r, "born"), year(r, "end")])
    return list(found.items())


if __name__ == "__main__":
    import re
    ids = sorted(set(re.findall(r'"(Q\d+)"', (ROOT / "public/data/genres.json").read_text(encoding="utf-8"))))
    done = {json.loads(l)[0] for l in OUT.open(encoding="utf-8")} if OUT.exists() else set()
    todo = [i for i in ids if i not in done]
    print(len(ids), "genres,", len(todo), "to ask", flush=True)
    batches = [todo[i:i + 40] for i in range(0, len(todo), 40)]
    with OUT.open("a", encoding="utf-8") as f, ThreadPoolExecutor(3) as pool:
        for n, part in enumerate(pool.map(fetch, batches), 1):
            for row in part:
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
            f.flush()
            if n % 10 == 0: print(n, "/", len(batches), flush=True)
    print("done")
