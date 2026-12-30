"""Collect who influenced whom among the artists in artists.json, each link with where it is recorded.

data-raw/wd_influences.json    [artist, influenced by] pairs from Wikidata (CC0), property P737
data-raw/wp_influences.json    sentences from English Wikipedia articles that name an influence, to be read and
                               judged by a person before they go into tools/influences.txt
Run: python -X utf8 tools/fetch_influences.py
"""
import json, re, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).parent.parent
AGENT = {"User-Agent": "genre-map-importer/1.0"}
RAP = ("hip-hop trap cloud-rap emo-rap rage plugg pluggnb digicore southern-hip-hop memphis-rap drill based-music "
       "sad-rap-drain-gang hyperpop jerk boom-bap west-coast-hip-hop g-funk crunk phonk hyphy rnb").split()


LAST = [0.0]


def call(url, form):
    """One request at a time, a few seconds apart, waiting as long as Wikimedia asks us to."""
    for wait in (5, 15, 30, 30, 60, 60, 60, 60, 60, 60):
        time.sleep(max(0, LAST[0] + 5 - time.time()))
        LAST[0] = time.time()
        try:
            req = urllib.request.Request(url, urllib.parse.urlencode(form).encode(), AGENT)
            with urllib.request.urlopen(req, timeout=70) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            time.sleep(max(wait, min(120, int(e.headers.get("Retry-After") or 0))))
        except (OSError, ValueError):
            time.sleep(wait)
    raise SystemExit("gave up on " + url)


def wikidata(ids):
    q = "SELECT ?a ?b WHERE { VALUES ?a { %s } ?a wdt:P737 ?b }" % " ".join("wd:" + i for i in ids)
    rows = call("https://query.wikidata.org/sparql", {"query": q, "format": "json"})["results"]["bindings"]
    return [[r[k]["value"].rsplit("/", 1)[1] for k in "ab"] for r in rows]


def titles(ids):
    d = call("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": "|".join(ids), "props": "sitelinks", "sitefilter": "enwiki", "format": "json"})
    return {i: e["sitelinks"]["enwiki"]["title"] for i, e in d["entities"].items() if e.get("sitelinks", {}).get("enwiki")}


def pages(names):
    d = call("https://en.wikipedia.org/w/api.php", {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": "|".join(names), "format": "json", "formatversion": 2})
    return {p["title"]: p["revisions"][0]["slots"]["main"]["content"] for p in d["query"]["pages"] if p.get("revisions")}


SAYS = re.compile(r"influen|inspir|idol|looked up to|listening to|grew up on|role model|cites|cited|credit|mentor|protég", re.I)


def sentences(text):
    """[titles linked, plain sentence] for every sentence that talks about influence."""
    text = re.sub(r"<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->", "", text, flags=re.S)
    out = []
    for s in re.split(r"(?<=[.!?])\s+(?=[A-Z\[\"'])|\n", text):
        if len(s) < 900 and SAYS.search(s) and not s.startswith(("|", "{", "*", "=")):
            who = [m.split("|")[0].split("#")[0].strip() for m in re.findall(r"\[\[([^\]]+)\]\]", s) if ":" not in m.split("|")[0]]
            if who:
                out.append([who, re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s).replace("'''", "").replace("''", "")])
    return out


if __name__ == "__main__":
    data = json.loads((ROOT / "public/data/artists.json").read_text(encoding="utf-8"))
    artists = data["artists"]
    ids = [a[0] for a in artists if re.fullmatch(r"Q\d+", a[0])]
    parts = lambda l, n: [l[i:i + n] for i in range(0, len(l), n)]
    raw = ROOT / "data-raw"
    with ThreadPoolExecutor(1) as pool:
        got = set(ids)
        if (raw / "wd_influences.json").exists():
            pairs = json.loads((raw / "wd_influences.json").read_text(encoding="utf-8"))
        else:
            pairs = [p for part in pool.map(wikidata, parts(ids, 900)) for p in part if p[1] in got and p[0] != p[1]]
            (raw / "wd_influences.json").write_text(json.dumps(pairs), encoding="utf-8")
        print(len(pairs), "Wikidata links", flush=True)
        rap = {i for s in RAP for part in data["genres"].get(s, {}).values() for i in (part if isinstance(part, list) else []) if isinstance(i, int)}
        rap = [artists[i][0] for i in sorted(rap) if artists[i][0] in got]
        print(len(rap), "rap artists", flush=True)
        # Articles are kept in data-raw, so a run that is cut short carries on from there.
        kept = raw / "wp_articles.json"
        if kept.exists():
            mine, said = json.loads(kept.read_text(encoding="utf-8"))
        else:
            title = {}
            for t in pool.map(titles, parts(rap, 50)):
                title.update(t)
            mine = {t: i for i, t in title.items()}
            said = {t: sentences(text) for part in pool.map(pages, parts(sorted(mine), 20)) for t, text in part.items() if t in mine}
            kept.write_text(json.dumps([mine, said], ensure_ascii=False), encoding="utf-8")
        print(len(said), "articles read", flush=True)
        # A link is matched by its title, without a note such as "(rapper)". The person reading the sentences catches namesakes.
        item = {}
        for i, name, *_ in artists:
            if i in got:
                item.setdefault(name.lower(), i)
        of = lambda t: item.get(re.sub(r" \([^)]*\)$", "", t).lower())
        found = {}
        for t, says in said.items():
            keep = [[who, s] for w, s in says if (who := sorted({of(x) for x in w if of(x)} - {mine[t]}))]
            if keep:
                found[mine[t]] = {"title": t, "says": keep}
        (raw / "wp_influences.json").write_text(json.dumps(found, ensure_ascii=False, indent=0), encoding="utf-8")
        print(len(found), "articles with sentences,", sum(len(f["says"]) for f in found.values()), "sentences", flush=True)
