"""Ręcznie wskazane artykuły klubów (nazwa z danych gry → artykuł Wikipedii) — dla klubów, których automat (pobierz.py) nie
dopasował pewnie: inna nazwa artykułu („SV Elversberg” → „SV 07 Elversberg”), niejednoznaczna nazwa krótka („Nacional” z kraju PAR),
drużyny uczelniane USA (infoboks „college athletics” zamiast klubu), kluby z kraju innego niż liga (Wellington Phoenix — NZL w A-League).

  python3 -I scripts/herby-obce/reczne.py [--sprawdz] [--arkusz PLIK.png]
  potem: python3 -I scripts/herby-obce/wytnij.py && python3 -I scripts/herby-obce/buduj.py && npx tsx scripts/herby-obce/tester.ts

Wejście: dane/artykuly_reczne.json — lista {nazwa, kraj, art, wiki?="en", plik?, uwagi}. Każdy wpis sprawdzony przez człowieka/agenta:
artykuł o TYM klubie (kraj, miasto, liga zgodne z kadrą reprezentacji). „plik” tylko, gdy infoboks nie ma pliku, a znak klubu jest
w artykule (np. sekcja „Crest”). Bez zgadywania: brak pewności = brak wpisu (gra zostawia emblemat w barwach).

Co robi (tymi samymi drogami co pobierz.py, bez obchodzenia limitów — HERBY_429=stop: pierwsza odmowa 429 = koniec):
  1. artykuł (sekcja 0, przekierowania, pageprops: Q, ujednoznacznienie) → plik z infoboksu (dowolny infoboks: klub, college athletics…);
  2. rozw.json[nazwa] = {q, tytul, zr: "reczne"} (pobierz.py --etap rozstrzygnij NIE nadpisuje wpisów „reczne”), logo.json[q] = plik;
  3. imageinfo (licencja, url, miniatura) → pliki.json, pobranie miniatury z thumb.wikimedia.org (pamięć podręczna, odstępy).
Wynik: .dane/reczne.json (stan każdego wpisu). --sprawdz: tylko raport, bez zapisu do rozw/logo.
"""
from __future__ import annotations

import json, os, sys

os.environ.setdefault("HERBY_429", "stop")
KAT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KAT)
from siec import Przerwij, api, log, pobierz, wczytaj, zapisz  # noqa: E402
from nazwy import rezerwa  # noqa: E402
from pobierz import OBRAZ, PARAM_LOGO, adresy, wikitekst_infoboksu  # noqa: E402

WEJ = os.path.join(KAT, "dane", "artykuly_reczne.json")


def plik_infoboksu(ib: str) -> str | None:
    """Jak pobierz.plik_z_infoboksu, ale bez wymogu infoboksu KLUBU (college athletics, sports club…)."""
    import re
    for m in PARAM_LOGO.finditer(ib):
        v = m.group(2).strip()
        v = re.sub(r"^\[\[\s*(?:File|Image|Plik|Datei|Archivo|Fichier|Immagine|Ficheiro)\s*:\s*", "", v, flags=re.I)
        v = re.sub(r"^(?:File|Image|Plik|Datei|Archivo|Fichier|Immagine|Ficheiro)\s*:\s*", "", v, flags=re.I)
        v = re.sub(r"<!--.*?-->", "", v).strip().rstrip("]").strip()
        if OBRAZ.search(v) and not re.search(r"kit|_shirt|shorts|socks|stadium|stadion|estadio|flag_of|map|location|campus|arena|field|park", v, re.I):
            return v.replace("_", " ")
    return None


def artykuly(wiki: str, tytuly: list[str]) -> dict:
    wyn = {}
    for i in range(0, len(tytuly), 40):
        part = tytuly[i:i + 40]
        d = api(f"{wiki}.wikipedia", action="query", titles="|".join(part), redirects="1", prop="revisions|pageprops", rvprop="content",
                rvslots="main", rvsection="0", ppprop="wikibase_item|disambiguation")
        q = (d or {}).get("query", {})
        mapa = {t: t for t in part}
        for n in q.get("normalized", []) + q.get("redirects", []):
            for k, v in list(mapa.items()):
                if v == n["from"]: mapa[k] = n["to"]
        poT = {p["title"]: p for p in q.get("pages", [])}
        for t, cel in mapa.items():
            p = poT.get(cel)
            if not p or p.get("missing") or p.get("invalid"):
                wyn[t] = {"blad": "brak artykułu"}; continue
            pp = p.get("pageprops", {})
            if "disambiguation" in pp:
                wyn[t] = {"blad": "ujednoznacznienie"}; continue
            tekst = (p.get("revisions") or [{}])[0].get("slots", {}).get("main", {}).get("content", "")
            wyn[t] = {"tytul": cel, "q": pp.get("wikibase_item"), "plik": plik_infoboksu(wikitekst_infoboksu(tekst))}
    return wyn


def info_plikow(wiki: str, pliki: list[str], I: dict) -> None:
    brak = [p for p in dict.fromkeys(pliki) if f"{wiki}|{p}" not in I]
    for i in range(0, len(brak), 40):
        part = brak[i:i + 40]
        d = api(f"{wiki}.wikipedia", action="query", titles="|".join("File:" + p for p in part), prop="imageinfo", iiprop="url|size|mime|extmetadata",
                iiurlwidth="500", iiextmetadatafilter="LicenseShortName|NonFree|Artist|UsageTerms")
        q = (d or {}).get("query", {})
        norm = {x["to"]: x["from"] for x in q.get("normalized", [])}
        for p in q.get("pages", []):
            ii = (p.get("imageinfo") or [None])[0]
            orig = norm.get(p["title"], p["title"])[5:]
            em = (ii or {}).get("extmetadata"); em = em if isinstance(em, dict) else {}
            I[f"{wiki}|{orig}"] = None if not ii else {
                "url": ii["url"], "thumb": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime"),
                "opis": ii.get("descriptionurl"), "licencja": (em.get("LicenseShortName") or {}).get("value", ""),
                "nonfree": (em.get("NonFree") or {}).get("value", "")}


def main():
    arg = sys.argv[1:]
    sucho = "--sprawdz" in arg
    W = json.load(open(WEJ, encoding="utf-8"))
    R = wczytaj("rozw.json"); L = wczytaj("logo.json"); I = wczytaj("pliki.json"); ST = wczytaj("reczne.json")
    try:
        poWiki = {}
        for w in W:
            poWiki.setdefault(w.get("wiki", "en"), []).append(w)
        for wiki, lst in poWiki.items():
            A = artykuly(wiki, [w["art"] for w in lst])
            for w in lst:
                a = A.get(w["art"]) or {"blad": "brak odpowiedzi"}
                plik = w.get("plik") or a.get("plik")
                if a.get("blad") or not plik:
                    ST[w["nazwa"]] = {"art": w["art"], "blad": a.get("blad") or "brak pliku w infoboksie"}; continue
                q = a.get("q") or f"reczne:{wiki}:{a['tytul']}"
                ST[w["nazwa"]] = {"art": a["tytul"], "q": q, "plik": plik, "wiki": wiki, "kraj": w.get("kraj")}
                if sucho:
                    continue
                R[w["nazwa"]] = {"q": q, "tytul": a["tytul"], "zr": "reczne", "kraj": True, "tok": True, "dokl": True, "rez": rezerwa(w["nazwa"])}
                L[q] = {"plik": plik, "wiki": wiki, "art": f"{wiki}:{a['tytul']}" if wiki != "en" else a["tytul"]}
            if not sucho:
                info_plikow(wiki, [ST[w["nazwa"]]["plik"] for w in lst if ST.get(w["nazwa"], {}).get("plik")], I)
                zapisz("pliki.json", I)
        if not sucho:
            ile = 0
            for w in W:
                st = ST.get(w["nazwa"], {})
                v = I.get(f"{st.get('wiki')}|{st.get('plik')}") if st.get("plik") else None
                if not v:
                    if st.get("plik"): st["blad"] = "brak informacji o pliku"
                    continue
                for url in adresy(v):
                    b = pobierz(url, "plik")
                    if b:
                        v["pobrany"] = url; ile += 1; break
            log(f"[reczne] pobrane {ile}/{len(W)}")
    except Przerwij as e:
        log(f"[przerwane] {e}")
    finally:
        zapisz("reczne.json", ST)
        if not sucho:
            zapisz("rozw.json", R); zapisz("logo.json", L); zapisz("pliki.json", I)
    ok = sum(1 for w in W if ST.get(w["nazwa"], {}).get("plik") and not ST[w["nazwa"]].get("blad"))
    print(f"wpisów {len(W)} · z plikiem {ok} · błędy {len(W) - ok}")
    for w in W:
        st = ST.get(w["nazwa"], {})
        if st.get("blad") or "--lista" in arg:
            print(f"  {w['nazwa']} [{w.get('kraj')}] → {st.get('art', w['art'])}: {st.get('blad') or st.get('plik')}")


if __name__ == "__main__":
    main()
