"""P12: pobranie plików herbów-kandydatów (tylko WOLNE licencje: Commons / PD / CC / de.wiki „Logo” = brak progu twórczości).

  python3 -I scripts/paczka-p12/pobierz_kandydatow.py KANDYDACI.json

KANDYDACI.json: {nazwa: {"plik": "Nazwa pliku.svg", "wiki": "commons"|"en"|"de"…, "adresy": [url…]?, "kraje": […], "q": "Q…"?}}
Dla plików z Commons bez adresów: imageinfo (licencja, miniatura 250/500 px) — 50 tytułów na zapytanie.
Sieć: scripts/herby-obce/siec.py (uczciwy UA, pamięć podręczna .dane/cache); odstęp 2 s; HERBY_429=stop — pierwsza odmowa
429 przerywa przebieg bez ponawiania (wznowienie: uruchomić ponownie później). Wynik dopisywany do tego samego pliku
(pola licencja, opis, nonfree, cache = adres w pamięci podręcznej).
"""
import json, os, sys, urllib.parse
os.environ.setdefault("ODSTEP_API", "2"); os.environ.setdefault("ODSTEP_PLIK", "2"); os.environ.setdefault("HERBY_429", "stop")
KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(KAT, "../herby-obce"))
from siec import Przerwij, pobierz, _klucz  # noqa: E402

WOLNE = ("public domain", "pd", "cc0", "cc by", "logo", "gemeinfrei")


def wolna(lic: str) -> bool:
    l = (lic or "").lower()
    return any(l.startswith(w) for w in WOLNE)


def main():
    P = sys.argv[1]; K = json.load(open(P))
    bez = sorted({v["plik"] for v in K.values() if v.get("wiki") == "commons" and not v.get("adresy")})
    info = {}
    try:
        for i in range(0, len(bez), 50):
            t = "|".join("File:" + f for f in bez[i:i + 50])
            u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": 2,
                "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 250, "iiextmetadatafilter": "LicenseShortName|NonFree", "titles": t})
            d = json.loads(pobierz(u, "api") or b"{}").get("query", {})
            norm = {x["to"]: x["from"] for x in d.get("normalized", [])}
            for p in d.get("pages", []):
                ii = (p.get("imageinfo") or [None])[0]
                if ii: info[norm.get(p["title"], p["title"])[5:]] = ii
        for n, v in K.items():
            if v.get("wiki") == "commons" and not v.get("adresy"):
                ii = info.get(v["plik"])
                if not ii: v["blad"] = "brak pliku na Commons"; continue
                em = ii.get("extmetadata") or {}
                v["licencja"] = (em.get("LicenseShortName") or {}).get("value", ""); v["nonfree"] = bool((em.get("NonFree") or {}).get("value"))
                v["opis"] = ii.get("descriptionurl"); v["mime"] = ii.get("mime")
                v["adresy"] = [x for x in (ii.get("thumburl"), ii.get("url")) if x]
        ile = 0
        for n, v in K.items():
            if v.get("cache") or not v.get("adresy") or v.get("blad"):
                continue
            if v.get("nonfree") or not wolna(v.get("licencja", "")):
                v["blad"] = "licencja niewolna: " + str(v.get("licencja")); continue
            for url in v["adresy"]:
                if os.path.exists(_klucz(url)) or pobierz(url, "plik"):
                    v["cache"] = url; ile += 1; break
    except Przerwij as e:
        print("PRZERWANE:", e)
    json.dump(K, open(P, "w"), ensure_ascii=False, indent=1)
    print("pobrane/w pamięci:", sum(1 for v in K.values() if v.get("cache")), "z", len(K))


if __name__ == "__main__":
    main()
