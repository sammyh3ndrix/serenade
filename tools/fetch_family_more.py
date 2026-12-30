"""The same fact boxes as fetch_family.py, from seven other Wikipedias, which know regional styles English barely covers.

data-raw/wp_more.json   {language: {"titles": {genre's Wikidata id: page title}, "box": {page title: {field: [linked pages]}}}}
Run: python -X utf8 -u tools/fetch_family_more.py    resumable, a few minutes. build_data.py turns the boxes into links.
"""
import json, re
from pathlib import Path
from fetch_influences import call

ROOT = Path(__file__).resolve().parent.parent
MORE = ROOT / "data-raw/wp_more.json"
FROM, TO, SUB, MIX = "stylistic_origins", "derivatives", "subgenres", "fusiongenres"
FIELDS = {
    "es": {"origen musical": FROM, "origenes musicales": FROM, "orígenes musicales": FROM, "derivados": TO, "subgéneros": SUB, "fusiones": MIX},
    "pt": {"origens estilísticas": FROM, "formas derivadas": TO, "derivações": TO, "subgêneros": SUB, "gêneros de fusão": MIX, "gêneros fusão": MIX},
    "fr": {"origines stylistiques": FROM, "genres dérivés": TO, "sous genres": SUB, "sous-genres": SUB},
    "it": {"origini_s": FROM, "generi_d": TO, "sottogeneri": SUB},
    "de": {"vorläufer": FROM, "nachfolger": TO},
    "pl": {"pochodzenie": FROM, "podgatunki": SUB, "gatunki_mix": MIX},
    "sv": {"stilursprung": FROM, "genrer som skapats ur denna genre": TO, "subgenrer": SUB, "fusionsgenrer": MIX},
}


def box(text, fields):
    text = re.sub(r"<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>", "", text[:12000], flags=re.S)
    out = {}
    for m in re.finditer(r"\n\s*\|\s*([^=|\n\[\]{}]+?)\s*=(.*?)(?=\n\s*\|\s*[^=|\n\[\]{}]+?\s*=|\n\s*\}\})", text, re.S):
        if kind := fields.get(m[1].lower()):
            links = [re.sub(r"[\s_]+", " ", l).strip() for l in re.findall(r"\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]", m[2])]
            out.setdefault(kind, []).extend(l[:1].upper() + l[1:] for l in dict.fromkeys(links) if l and ":" not in l)
    return out


if __name__ == "__main__":
    got = json.loads(MORE.read_text(encoding="utf-8")) if MORE.exists() else {}
    save = lambda: MORE.write_text(json.dumps(got, ensure_ascii=False), encoding="utf-8")
    ids = [g[8] for g in json.loads((ROOT / "public/data/genres.json").read_text(encoding="utf-8"))["genres"] if g[8]]
    langs = " ".join(f"<https://{l}.wikipedia.org/>" for l in FIELDS)
    if not got:
        for n in range(0, len(ids), 500):
            q = "SELECT ?g ?s ?t WHERE { VALUES ?g { %s } VALUES ?s { %s } ?p schema:about ?g ; schema:isPartOf ?s ; schema:name ?t }" % (" ".join("wd:" + i for i in ids[n:n + 500]), langs)
            for r in call("https://query.wikidata.org/sparql", {"query": q, "format": "json"})["results"]["bindings"]:
                got.setdefault(r["s"]["value"][8:10], {"titles": {}, "box": {}})["titles"][r["g"]["value"].rsplit("/", 1)[1]] = r["t"]["value"]
        save()
    for lang, d in got.items():
        todo = [t for t in d["titles"].values() if t not in d["box"]]
        for n in range(0, len(todo), 50):
            r = call(f"https://{lang}.wikipedia.org/w/api.php", {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "format": "json", "formatversion": 2, "titles": "|".join(todo[n:n + 50])})
            for t in todo[n:n + 50]:
                d["box"].setdefault(t, {})
            for p in r["query"].get("pages", []):
                if p.get("revisions"):
                    d["box"][p["title"]] = box(p["revisions"][0]["slots"]["main"]["content"], FIELDS[lang])
            missing = [p["title"] for p in r["query"].get("pages", []) if not p.get("revisions") and not p.get("missing")]
            for t in missing:  # too long to come along with the rest, so it is asked for on its own
                d["box"].pop(t, None)
            save()
        print(lang, len(d["titles"]), "pages,", sum(bool(b) for b in d["box"].values()), "with a box", flush=True)
