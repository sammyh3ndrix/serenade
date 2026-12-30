"""Download music genres, dates and relationships from Wikidata (CC0)."""
import csv
import io
import time
import urllib.parse
import urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / "data-raw"
PAUSE = 90  # Wikidata has limited clients to 1 request a minute during outages
IS_GENRE = "?g wdt:P31/wdt:P279* wd:Q188451 ."
QUERIES = {
    "wd_genres": f'''SELECT DISTINCT ?g ?label ?desc ?links ?mb WHERE {{ {IS_GENRE}
        ?g rdfs:label ?label . FILTER(LANG(?label)="en")
        OPTIONAL {{ ?g schema:description ?desc . FILTER(LANG(?desc)="en") }}
        OPTIONAL {{ ?g wikibase:sitelinks ?links }}
        OPTIONAL {{ ?g wdt:P8052 ?mb }} }}''',
    "wd_edges": f'''SELECT DISTINCT ?g ?p ?o WHERE {{ {IS_GENRE}
        VALUES ?p {{ wdt:P279 wdt:P737 wdt:P144 wdt:P941 }} ?g ?p ?o }}''',
    "wd_dates": f'''SELECT DISTINCT ?g ?date ?prec WHERE {{ {IS_GENRE}
        ?g p:P571/psv:P571 [ wikibase:timeValue ?date ; wikibase:timePrecision ?prec ] }}''',
    "wd_places": f'''SELECT DISTINCT ?g ?place WHERE {{ {IS_GENRE}
        ?g wdt:P495 ?c . ?c rdfs:label ?place . FILTER(LANG(?place)="en") }}''',
}


def main():
    RAW.mkdir(exist_ok=True)
    for name, query in QUERIES.items():
        if (RAW / f"{name}.csv").exists():
            continue  # delete the file to refresh it
        url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": query})
        req = urllib.request.Request(url, headers={"User-Agent": "GenreGraphImporter/0.1", "Accept": "text/csv"})
        with urllib.request.urlopen(req, timeout=120) as r:
            text = r.read().decode("utf-8")
        (RAW / f"{name}.csv").write_text(text, "utf-8", newline="")
        print(name, sum(1 for _ in csv.reader(io.StringIO(text))) - 1, "rows")
        time.sleep(PAUSE)


if __name__ == "__main__":
    main()
