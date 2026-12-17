"""P12: herby federacji z Wikidanych (logo P154 federacji albo reprezentacji — pliki z Commons, tylko wolne licencje).
Kandydaci z jednego zapytania SPARQL (artykuł reprezentacji → element → operator/właściciel P137/P127 → P154), plik przez
pobierz_kandydatow.py (odstęp 2 s, przy 429 przerwa), obróbka jak w scripts/paczka-p4/federacje_herby.py (obrobka + test strażnika),
wpis do scripts/paczka-p4/dane/federacje_herby.json (pole p12) i HERBY_Z (federacje_herby.zapisz_ts).

  python3 -I scripts/paczka-p12/federacje_wikidane.py KANDYDACI_FED.json      {KOD: {"plik": "...", "wiki": "commons", "q": "Q…"}}
"""
import gzip, io, json, os, sys
KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT); sys.path.insert(0, os.path.join(KAT, "../paczka-p4")); sys.path.insert(0, os.path.join(KAT, "../herby-obce"))
sys.argv += ["--zapisz"] if "--zapisz" not in sys.argv else []
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
import federacje_herby as F  # noqa: E402
from siec import _klucz  # noqa: E402
from pobierz_kandydatow import wolna  # noqa: E402

P = sys.argv[1]; K = json.load(open(P)); META = json.load(open(F.META_P, encoding="utf-8"))
for kod, v in K.items():
    if META.get(kod, {}).get("plik"):
        continue
    if F.ZLE.search(v["plik"]) or not v.get("cache") or v.get("nonfree") or not wolna(v.get("licencja", "")):
        v["wynik"] = "pominięty (brak pliku / licencja / flaga)"; continue
    im = F.obrobka(Image.open(io.BytesIO(gzip.open(_klucz(v["cache"])).read())))
    a = np.asarray(im).astype(np.int32); o = str(F.ocena(a))
    if any(x in o for x in ("BRAK_ALFY", "PROSTOKAT", "SZACHOWNICA")) or (a[..., 3] > 128).mean() < 0.12 or min(im.size) < 24:
        v["wynik"] = "odrzucony (tło/prostokąt/pusty)"; continue
    im.save(os.path.join(F.OUT, f"{kod}.png"), optimize=True)
    META[kod] = {"plik": f"assets/herby/reprezentacje/{kod}.png", "zrodlo": f"Wikidata {v.get('q')} P154 (Commons)", "url": v["cache"],
                 "strona": v.get("opis"), "licencja": v.get("licencja"), "nonfree": False, "p12": True}
    v["wynik"] = "ok"
json.dump(dict(sorted(META.items())), open(F.META_P, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(K, open(P, "w"), ensure_ascii=False, indent=1)
F.zapisz_ts()
print({k: v.get("wynik") for k, v in K.items()})
