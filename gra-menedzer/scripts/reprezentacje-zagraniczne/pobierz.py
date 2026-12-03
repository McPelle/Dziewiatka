"""Pobranie wikitekstu artykułów reprezentacji (kadra A + U-21…U-15) z en.wikipedii, z przekierowaniami i QID → .dane/artykuly.json.
Także dane rankingu FIFA (Module:SportsRankings/data/FIFA World Rankings) i artykuł Polski z bilansem (head-to-head)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import wiki, B
from kraje_rz import kraje

K = kraje()
tytuly = []
for k in K:
    tytuly.append(k["art"]); tytuly += list(k["mlodz"].values())
tytuly += ["Module:SportsRankings/data/FIFA World Rankings", "Poland national football team results", "Poland national football team head-to-head record",
           "Poland national football team all-time record"]
w = wiki.wikitekst(tytuly)
out = {k: {"tytul": v[0], "tekst": v[1], "qid": v[2]} for k, v in w.items()}
# druga tura: warianty tytułów („men's”) dla brakujących/krótkich artykułów młodzieżowych
dod = [t for k in K for kat, ws in k["warianty"].items() for t in ws[1:] if len((out.get(ws[0]) or {}).get("tekst", "")) < 1000]
for k2, v in wiki.wikitekst(dod).items():
    out[k2] = {"tytul": v[0], "tekst": v[1], "qid": v[2]}
json.dump(out, open(f"{B}/artykuly.json", "w"))
print("pobrano", len(out), "z", len(tytuly))
brak = [t for t in tytuly if t not in out]
print("brak:", len(brak)); print("\n".join(brak[:400]))
