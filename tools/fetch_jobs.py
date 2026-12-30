"""Collect what each listed artist does for a living (Wikidata, CC0) into data-raw/wd_jobs.json. Resumable.

Wikidata gives music genres to actors and wrestlers with one record, so build_artists.py needs this to leave them out.
"""
import json, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).parent.parent
OUT = ROOT / "data-raw" / "wd_jobs.json"
JOBS = 'SELECT ?a (GROUP_CONCAT(DISTINCT STRAFTER(STR(?o), "entity/"); separator=" ") AS ?v) WHERE { VALUES ?a { %s } ?a wdt:P106 ?o } GROUP BY ?a'
NAMES = 'SELECT ?a (SAMPLE(?l) AS ?v) WHERE { VALUES ?a { %s } ?a rdfs:label ?l . FILTER(LANG(?l) IN ("en", "mul")) } GROUP BY ?a'


def ask(query, ids):
    body = urllib.parse.urlencode({"format": "json", "query": query % " ".join("wd:" + i for i in ids)}).encode()
    for wait in (5, 20, 60, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request("https://query.wikidata.org/sparql", body, headers={"User-Agent": "genre-map-importer/1.0"}), timeout=60) as r:
                return {b["a"]["value"].rsplit("/", 1)[1]: b["v"]["value"] for b in json.load(r)["results"]["bindings"]}
        except OSError as e:
            if not wait: raise
            time.sleep(max(wait, int((getattr(e, "headers", None) or {}).get("Retry-After") or 0)))


if __name__ == "__main__":
    data = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"jobs": {}, "names": {}}
    everyone = sorted({a[0] for line in (ROOT / "data-raw/wd_artists.jsonl").open(encoding="utf-8") for a in json.loads(line)[1]})
    save = lambda: OUT.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    todo = [i for i in everyone if i not in data["jobs"]]
    parts = [todo[i:i + 1500] for i in range(0, len(todo), 1500)]
    print(len(everyone), "artists,", len(todo), "to ask", flush=True)
    with ThreadPoolExecutor(2) as pool:
        for part, got in zip(parts, pool.map(lambda p: ask(JOBS, p), parts)):
            for i in part: data["jobs"][i] = got.get(i, "").split()
            save()
    kinds = sorted({o for v in data["jobs"].values() for o in v} - set(data["names"]))
    for i in range(0, len(kinds), 1500): data["names"].update(ask(NAMES, kinds[i:i + 1500]))
    save(); print("done,", len(data["names"]), "occupations")
