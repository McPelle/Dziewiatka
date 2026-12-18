"""P12: pobranie plików herbów-kandydatów (tylko WOLNE licencje: Commons / PD / CC / de.wiki „Logo” = brak progu twórczości).

  python3 -I scripts/paczka-p12/pobierz_kandydatow.py KANDYDACI.json

KANDYDACI.json: {nazwa: {"plik": "Nazwa pliku.svg", "wiki": "commons"|"en"|"de"…, "adresy": [url…]?, "kraje": […], "q": "Q…"?}}
Dla plików z Commons bez adresów: imageinfo (licencja, miniatura 250/500 px) — 50 tytułów na zapytanie.
Sieć: scripts/herby-obce/siec.py (uczciwy UA, pamięć podręczna .dane/cache); odstęp 2 s; HERBY_429=stop — pierwsza odmowa
429 przerywa przebieg bez ponawiania (wznowienie: uruchomić ponownie później). Wynik dopisywany do tego samego pliku
(pola licencja, opis, nonfree, cache = adres w pamięci podręcznej).

P14: --fair-use (albo HERBY_FAIR_USE=1) dopuszcza dodatkowo pliki „Fair use” z en.wikipedia (logo klubu w artykule) — za zgodą
gracza; domyślnie wyłączone (jak w P12). Inne pliki niewolne (fr „marque déposée”, pt „Conteúdo restrito”) nadal pomijane.
"""
import json, os, sys, time, urllib.parse
os.environ.setdefault("ODSTEP_API", "2"); os.environ.setdefault("ODSTEP_PLIK", "2"); os.environ.setdefault("HERBY_429", "stop")
KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(KAT, "../herby-obce"))
from siec import Przerwij, pobierz, _klucz  # noqa: E402

PRZERWA = int(os.environ.get("PRZERWA_429", "180")); odmowy = [0]
WOLNE = ("public domain", "pd", "cc0", "cc by", "logo", "gemeinfrei")


def wolna(lic: str) -> bool:
    l = (lic or "").lower()
    return any(l.startswith(w) for w in WOLNE)


FAIR_USE = "--fair-use" in sys.argv or os.environ.get("HERBY_FAIR_USE") == "1"


def fair_use(v: dict) -> bool:
    """P14: plik „Fair use” z en.wikipedia (tylko przy włączonym FAIR_USE)."""
    return FAIR_USE and v.get("wiki") == "en" and (v.get("licencja") or "").strip().lower() == "fair use"


def dopuszczony(v: dict) -> bool:
    """Wolna licencja albo (za zgodą, --fair-use) en.wikipedia „Fair use”."""
    return (not v.get("nonfree") and wolna(v.get("licencja", ""))) or fair_use(v)


def cierpliwie(url, rodzaj):
    """pobierz() z uszanowaniem limitu: po 429 przerwa PRZERWA s i ponowienie; trzecia odmowa z rzędu = koniec przebiegu."""
    for _ in range(4):
        try:
            b = pobierz(url, rodzaj); odmowy[0] = 0; return b
        except Przerwij:
            odmowy[0] += 1
            if odmowy[0] >= 3:
                raise
            print(f"429 — przerwa {PRZERWA} s", flush=True); time.sleep(PRZERWA)


def main():
    P = [a for a in sys.argv[1:] if not a.startswith("--")][0]; K = json.load(open(P))
    bez = sorted({v["plik"] for v in K.values() if v.get("wiki") == "commons" and not v.get("adresy") and not v.get("blad")})
    info = {}
    try:
        for i in range(0, len(bez), 50):
            t = "|".join("File:" + f for f in bez[i:i + 50])
            u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": 2,
                "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 250, "iiextmetadatafilter": "LicenseShortName|NonFree", "titles": t})
            d = json.loads(cierpliwie(u, "api") or b"{}").get("query", {})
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
        # najpierw miniatury (thumb — pamięć podręczna Wikimedia), oryginały na końcu: upload.wikimedia.org odmawia (429)
        # oryginałów spoza swojej pamięci — po takiej odmowie przebieg się kończy, więc nie blokuje reszty
        for n, v in sorted(K.items(), key=lambda kv: not any("/thumb/" in u for u in kv[1].get("adresy") or [])):
            if v.get("cache") or not v.get("adresy") or v.get("blad"):
                continue
            if not dopuszczony(v):
                v["blad"] = "licencja niewolna: " + str(v.get("licencja")); continue
            for url in v["adresy"]:
                b = None
                for proba in range(4):  # 429: przerwa PRZERWA s (domyślnie 180) i ta sama próba; trzecia odmowa z rzędu = koniec przebiegu
                    try:
                        b = os.path.exists(_klucz(url)) or pobierz(url, "plik"); odmowy[0] = 0; break
                    except Przerwij:
                        odmowy[0] += 1
                        if odmowy[0] >= 3:
                            raise
                        json.dump(K, open(P, "w"), ensure_ascii=False, indent=1)
                        print(f"429 — przerwa {PRZERWA} s", flush=True); time.sleep(PRZERWA)
                if b:
                    v["cache"] = url; ile += 1; break
    except Przerwij as e:
        print("PRZERWANE:", e)
    json.dump(K, open(P, "w"), ensure_ascii=False, indent=1)
    print("pobrane/w pamięci:", sum(1 for v in K.values() if v.get("cache")), "z", len(K))


if __name__ == "__main__":
    main()
