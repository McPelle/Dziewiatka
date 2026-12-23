"""Herby w wysokiej rozdzielczości (2.1.25) — pobranie ORYGINAŁÓW z tych samych plików Wikipedii/Commons, z których gra ma
już herby obcych klubów (scripts/herby-obce/dane/zrodla.json: plik + wiki). Sieć: scripts/herby-obce/siec.py (uczciwy
User-Agent, ≥1,2 s między zapytaniami API, ≥1,5 s między plikami, przy 429 wycofanie — nic nie obchodzimy).
Wybór adresu (bez sztucznego powiększania):
  • SVG → miniatura PNG 1280 px renderowana przez Wikimedia (standardowy rozmiar miniatur), potem zmniejszenie do 1024;
  • raster szerszy niż 1280 px → miniatura 1280; raster ≤ 1280 px → oryginał w rozdzielczości źródła (może być < 1024 —
    wtedy herb trafia na listę niskiej rozdzielczości i wariantów większych niż źródło NIE ma).
Pliki surowe: .dane/hires/surowe/<klucz>.<ext> (poza repo). Dalej: przetworz.py.
  nice -n 19 python3 -I scripts/herby-hires/pobierz.py [--limit N] [--tylko klucz1,klucz2]"""
import json, os, sys
KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(KAT, "../herby-obce"))
import siec  # noqa: E402
DANE = os.path.join(KAT, ".dane"); SUR = os.path.join(DANE, "surowe"); os.makedirs(SUR, exist_ok=True)
siec.DANE = DANE; siec.CACHE = os.path.join(DANE, "cache")
os.environ.setdefault("HERBY_429", "stop")
ZR = json.load(open(os.path.join(KAT, "../herby-obce/dane/zrodla.json")))
INFO_P = os.path.join(DANE, "info.json"); INFO = json.load(open(INFO_P)) if os.path.exists(INFO_P) else {}
arg = sys.argv[1:]
limit = int(arg[arg.index("--limit") + 1]) if "--limit" in arg else None
tylko = set(arg[arg.index("--tylko") + 1].split(",")) if "--tylko" in arg else None
cele = [(k, v) for k, v in ZR.items() if v.get("wiki") in ("en", "commons", "de", "fr", "pt", "es", "ru", "fi", "id", "tr") and (not tylko or k in tylko)]
if limit: cele = cele[:limit]
host = lambda w: "commons.wikimedia" if w == "commons" else f"{w}.wikipedia"
try:
    # 1) imageinfo partiami po 40 plików
    # najpierw Commons (pliki wolne są tam, także te z artykułów en/de/…); pozostałe (lokalne, np. logotypy „non-free” en.wiki)
    # — z wiki artykułu, w kolejnych uruchomieniach, gdy przestanie odmawiać (429)
    kom = os.path.join(DANE, "commons_sprawdzone.json"); SPR = set(json.load(open(kom))) if os.path.exists(kom) else set()
    brak = {"commons": [(k, v["plik"]) for k, v in cele if k not in INFO and k not in SPR]}
    for k, v in cele:
        if k not in INFO and (k in SPR or v["wiki"] == "commons") and v["wiki"] != "commons": brak.setdefault(v["wiki"], []).append((k, v["plik"]))
    for w, lst in brak.items():
        for i in range(0, len(lst), 40):
            part = lst[i:i + 40]
            d = siec.api(host(w), action="query", titles="|".join("File:" + p for _, p in part), prop="imageinfo", iiprop="url|size|mime", iiurlwidth="1280")
            q = (d or {}).get("query", {}); norm = {x["to"]: x["from"] for x in q.get("normalized", [])}
            po = {norm.get(p["title"], p["title"])[5:]: (p.get("imageinfo") or [None])[0] for p in q.get("pages", [])}
            for k, plik in part:
                ii = po.get(plik)
                if w == "commons" and not ii and ZR[k]["wiki"] != "commons": SPR.add(k); continue  # nie na Commons — później z wiki artykułu
                INFO[k] = None if not ii else {"url": ii["url"], "thumb": ii.get("thumburl"), "tw": ii.get("thumbwidth"), "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime")}
            json.dump(INFO, open(INFO_P, "w")); json.dump(sorted(SPR), open(kom, "w"))
            siec.log(f"[info] {w} {min(i + 40, len(lst))}/{len(lst)}")
    # 2) pliki
    ile = 0
    for k, _ in cele:
        v = INFO.get(k)
        if not v: continue
        svg = (v.get("mime") or "").endswith("svg+xml")
        url = v["thumb"] if (svg or (v.get("w") or 0) > 1280) and v.get("thumb") else v["url"]
        ext = ".png" if svg else os.path.splitext(v["url"])[1].lower() or ".png"
        cel = os.path.join(SUR, k + ext)
        if os.path.exists(cel): continue
        b = siec.pobierz(url, "plik", cache=False)
        if b: open(cel, "wb").write(b); v["pobrany"] = url; ile += 1
        if ile and ile % 100 == 0: siec.log(f"[pliki] {ile}"); json.dump(INFO, open(INFO_P, "w"))
    json.dump(INFO, open(INFO_P, "w")); siec.log(f"[pliki] nowe {ile}, w katalogu {len(os.listdir(SUR))}")
except siec.Przerwij as e:
    json.dump(INFO, open(INFO_P, "w")); siec.log(f"[stop] {e}"); sys.exit(2)
