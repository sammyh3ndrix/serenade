"""Read what each genre came from and led to out of the fact boxes on English Wikipedia's genre pages.

data-raw/wp_titles.json   {genre's Wikidata id: page title}
data-raw/wp_boxes.json    {page title: {"to": the page it redirects to, "box": {field: [linked pages]}, "say": [sentences about what led to what]}}
Run: python -X utf8 -u tools/fetch_family.py    resumable, a few minutes. build_data.py turns the boxes into links.
"""
import json, re
from pathlib import Path
from fetch_influences import call

ROOT = Path(__file__).resolve().parent.parent
TITLES, BOXES = ROOT / "data-raw/wp_titles.json", ROOT / "data-raw/wp_boxes.json"
FIELDS = ("stylistic_origins", "derivatives", "subgenres", "fusiongenres", "regional_scenes", "local_scenes")


def titles():
    if not TITLES.exists():
        ids, out = [g[8] for g in json.loads((ROOT / "public/data/genres.json").read_text(encoding="utf-8"))["genres"] if g[8]], {}
        for n in range(0, len(ids), 700):
            q = "SELECT ?g ?t WHERE { VALUES ?g { %s } ?p schema:about ?g ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?t }" % " ".join("wd:" + i for i in ids[n:n + 700])
            for r in call("https://query.wikidata.org/sparql", {"query": q, "format": "json"})["results"]["bindings"]:
                out[r["g"]["value"].rsplit("/", 1)[1]] = r["t"]["value"]
            print("titles", len(out), flush=True)
        TITLES.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return json.loads(TITLES.read_text(encoding="utf-8"))


def box(text):
    """The links in each field of the page's {{Infobox music genre}}."""
    at = re.search(r"\{\{\s*Infobox music genre", text, re.I)
    if not at:
        return {}
    text, deep, end = re.sub(r"<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>", "", text[at.start():], flags=re.S), 0, None
    for m in re.finditer(r"\{\{|\}\}", text):
        deep += 1 if m[0] == "{{" else -1
        if deep == 0:
            end = m.start(); break
    out = {}
    for part in re.split(r"\n\s*\|(?=\s*[a-z_ ]+=)", text[:end])[1:]:
        name, value = part.split("=", 1)
        name = name.strip().replace(" ", "_")
        if name in FIELDS:
            links = [re.sub(r"\s+", " ", l.replace("_", " ")).strip() for l in re.findall(r"\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]", value)]
            out[name] = [l[:1].upper() + l[1:] for l in dict.fromkeys(links) if l and ":" not in l]
    return {k: v for k, v in out.items() if v}


TELLS = re.compile(r"\b(influenc|inspir|led to|gave rise|gave birth|gives rise|evolv|develop\w* (?:from|out|into)|deriv|descend|offshoot|outgrowth|subgenre|sub-genre|precursor|forerunner|foundation|roots? (?:in|of)|origin\w* (?:from|in)|grew out|emerged (?:from|out)|birth|paved|pioneer|fus(?:ion|es|ed|ing)|combin|blend|mix(?:es|ed|ing|ture)|incorporat|spawn|precede|succeed|successor|became|transform|adapt|style of|form of|type of|variant|borrow)", re.I)


def sentences(text):
    """Sentences that link somewhere and talk about where music came from or went. Read by hand, see lineage.txt."""
    text = re.sub(r"<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>", "", text, flags=re.S)
    text = re.split(r"\n==+ *(?:See also|References|External links|Notes|Further reading|Bibliography)", text)[0]
    for _ in range(4):
        text = re.sub(r"\{\{[^{}]*\}\}", "", text)
    out = [re.sub(r"\s+", " ", s).strip() for line in text.split("\n") for s in re.split(r"(?<=[.!?]) +(?=[A-Z\['\"])", line)]
    return [s[:420] for s in out if "[[" in s and TELLS.search(s) and not re.match(r"\[\[(File|Image|Category)", s)][:60]


def pages(names, done, read=False):
    todo = [t for t in dict.fromkeys(names) if t not in done or read and "say" not in done[t]]
    for n in range(0, len(todo), 50):
        some, more = todo[n:n + 50], {}
        while True:
            r = call("https://en.wikipedia.org/w/api.php", {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "redirects": 1, "format": "json", "formatversion": 2, "titles": "|".join(some), **more})
            q = r["query"]
            hop = {x["from"]: x["to"] for x in q.get("normalized", []) + q.get("redirects", [])}
            text = {p["title"]: p["revisions"][0]["slots"]["main"]["content"] for p in q.get("pages", []) if p.get("revisions")}
            for t in some:
                to = t
                for _ in range(3):
                    to = hop.get(to, to)
                if to in text:
                    done[t] = {"to": to, "box": box(text[to])} | ({"say": sentences(text[to])} if read else {})
                else:
                    done.setdefault(t, {"to": to, "box": {}})
                    if read: done[t].setdefault("say", [])
            if "continue" not in r:
                break
            more = r["continue"]
        BOXES.write_text(json.dumps(done, ensure_ascii=False), encoding="utf-8")
        print("pages", min(n + 50, len(todo)), "of", len(todo), flush=True)


if __name__ == "__main__":
    done = json.loads(BOXES.read_text(encoding="utf-8")) if BOXES.exists() else {}
    pages(titles().values(), done, read=True)
    # The names inside the boxes are often other names for pages we know, so find out where each one leads.
    pages([l for e in list(done.values()) for ls in e["box"].values() for l in ls], done)
    print(sum(bool(e["box"]) for e in done.values()), "pages have a box")
