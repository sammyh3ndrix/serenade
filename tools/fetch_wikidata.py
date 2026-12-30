"""Download music genres, dates and relationships from Wikidata (CC0)."""
import csv
import io
import time
import urllib.error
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


def fetch(req, tries=8):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read().decode("utf-8")
        except (urllib.error.URLError, TimeoutError) as e:
            code = getattr(e, "code", None)
            if attempt == tries - 1 or (code and code != 429 and code < 500):
                raise
            wait = max(PAUSE * (attempt + 1), int((e.headers.get("Retry-After") if code else None) or 0))
            print(f"{e}; waiting {wait}s", flush=True)
            time.sleep(wait)


def main():
    RAW.mkdir(exist_ok=True)
    for name, query in QUERIES.items():
        if (RAW / f"{name}.csv").exists():
            continue  # delete the file to refresh it
        url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": query})
        req = urllib.request.Request(url, headers={"User-Agent": "GenreGraphImporter/0.1", "Accept": "text/csv"})
        text = fetch(req)
        (RAW / f"{name}.csv").write_text(text, "utf-8", newline="")
        print(name, sum(1 for _ in csv.reader(io.StringIO(text))) - 1, "rows")
        time.sleep(PAUSE)


if __name__ == "__main__":
    main()
