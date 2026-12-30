"""Look up Wikidata items that genres point to but the main query did not return."""
import csv
import json
import time
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / "data-raw"


def tail(uri):
    return uri.rsplit("/", 1)[-1]


def main():
    with (RAW / "wd_genres.csv").open(encoding="utf-8", newline="") as f:
        have = {tail(r["g"]) for r in csv.DictReader(f)}
    with (RAW / "wd_edges.csv").open(encoding="utf-8", newline="") as f:
        refs = Counter(tail(r["o"]) for r in csv.DictReader(f))
    ids = [q for q, _ in refs.most_common() if q not in have and q[0] == "Q"]
    out = {}
    for i in range(0, len(ids), 50):
        url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({
            "action": "wbgetentities", "format": "json", "ids": "|".join(ids[i:i + 50]),
            "props": "labels|descriptions|claims|sitelinks", "languages": "en|mul"})
        req = urllib.request.Request(url, headers={"User-Agent": "GenreGraphImporter/0.1"})
        with urllib.request.urlopen(req, timeout=60) as r:
            entities = json.load(r)["entities"]
        for q, e in entities.items():
            def text(field):
                values = e.get(field, {})
                return (values.get("en") or values.get("mul") or {}).get("value", "")

            def values(prop):
                snaks = [c["mainsnak"].get("datavalue", {}).get("value") for c in e.get("claims", {}).get(prop, [])]
                return [v for v in snaks if v]
            out[q] = {"label": text("labels"), "desc": text("descriptions"), "links": len(e.get("sitelinks", {})),
                      "refs": refs[q], "mb": (values("P8052") or [""])[0],
                      "is": [v["id"] for v in values("P31")],
                      "parents": {p: [v["id"] for v in values(p)] for p in ("P279", "P737", "P144", "P941")},
                      "dates": [[v["time"], v["precision"]] for v in values("P571")]}
        time.sleep(1)
    (RAW / "wd_missing.json").write_text(json.dumps(out, ensure_ascii=False), "utf-8")
    print(len(out), "looked up")


if __name__ == "__main__":
    main()
