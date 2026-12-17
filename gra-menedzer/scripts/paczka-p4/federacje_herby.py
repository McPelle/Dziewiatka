"""Paczka P4, pkt 48 — oryginalne herby/znaki federacji, których gra nie miała (76 z 211; wejście: dane/federacje_wej.json —
kod FIFA → element Wikidanych federacji, z danych pipeline'u scripts/reprezentacje-zagraniczne).

Źródła (pierwsze pewne trafienie wygrywa; licencja i strona opisu pliku zapisane w dane/federacje_herby.json — nigdy w UI):
  1. Wikidane: logo (P154) elementu FEDERACJI (plik z Commons),
  2. infoboks artykułu federacji w en/fr/es/de/pt.wikipedii (pole logo/image) — jak dotychczasowy pipeline herbów federacji.
Odrzucane: flagi, herby państw, godła i pieczęcie (nazwa pliku), obrazy bez przezroczystości po wycięciu (test strażnika
herb-tlo: BRAK_ALFY / PROSTOKAT / SZACHOWNICA) i prawie puste. Obróbka: scripts/reprezentacje-zagraniczne/herby.py: obrobka
(wycięcie tła, kadr, 256 px) — ten sam proces co pozostałe herby federacji.

  python3 -I scripts/paczka-p4/federacje_herby.py [--tylko KOD,KOD] [--wolne] [--bez-wiki]
  --wolne (P12): tylko pliki z wolną licencją (Commons: PD, PD-textlogo, CC) — niewolne (fair use) pomijane z powodem.
"""
from __future__ import annotations

import io, json, os, re, sys, urllib.parse

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "..", ".."))
sys.path.insert(0, KAT)
import siec  # noqa: E402
sys.path.insert(0, os.path.join(GRA, "scripts", "herby-audyt-tla"))
sys.path.insert(0, os.path.join(GRA, "scripts", "oryginaly"))
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from audyt import ocena  # noqa: E402
import wytnij_tlo  # noqa: E402

OUT = os.path.join(GRA, "assets", "herby", "reprezentacje")
WOLNE = re.compile(r"(public domain|pd|cc0|cc[ -]by|logo|gemeinfrei)", re.I)
WEJ = json.load(open(os.path.join(KAT, "dane", "federacje_wej.json"), encoding="utf-8"))
META_P = os.path.join(KAT, "dane", "federacje_herby.json")
ZLE = re.compile(r"(^|[ _/])(Flag|Flagge|Drapeau|Bandera|Bandeira|Flaga|Coat[ _]of[ _]arms|Emblem[ _]of|Seal[ _]of|Escudo[ _]de[ _](?!la[ _]F)|Wappen|Armoiries|Bras(ã|a)o)", re.I)
POLE = re.compile(r"\|\s*(?:logo|image|Logo|imagen|logo_image|emblème|Emblème|escudo|Logotipo|logotipo|Bild|bild|imagem|logotyp)\s*=\s*(?:\[\[(?:File|Image|Fichier|Archivo|Datei|Imagem|Ficheiro|Imagen):)?\s*([^|\]\n{}]+?\.(?:svg|png|jpg|jpeg|gif))", re.I)
BOK = 256


def obrobka(im):
    """= scripts/reprezentacje-zagraniczne/herby.py: obrobka (biel/zalewanie od krawędzi, ciasny kadr, 256 px)."""
    im = im.convert("RGBA")
    a = np.asarray(im)
    if a[..., 3].min() > 250:
        rogi = np.concatenate([a[:3, :3, :3].reshape(-1, 3), a[:3, -3:, :3].reshape(-1, 3), a[-3:, :3, :3].reshape(-1, 3), a[-3:, -3:, :3].reshape(-1, 3)])
        if rogi.min() > 225:
            im = wytnij_tlo.wykoncz(im, wytnij_tlo.biel(im))
        elif rogi.std() < 12:
            im = wytnij_tlo.wykoncz(im, wytnij_tlo.zalewanie(im, 40))
    bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if bb:
        im = im.crop(bb)
    w, h = im.size
    s = BOK / max(w, h)
    return im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)


def info(plik: str, host: str) -> dict | None:
    d = siec.api(host, action="query", titles="File:" + plik, prop="imageinfo", iiprop="url|extmetadata|mime", iiurlwidth="512")
    try:
        ii = d["query"]["pages"][0]["imageinfo"][0]
    except (KeyError, IndexError, TypeError):
        return None
    em = ii.get("extmetadata") or {}
    em = em if isinstance(em, dict) else {}
    lic = re.sub(r"<[^>]+>", "", (em.get("LicenseShortName") or {}).get("value", "")).strip()
    nonfree = bool((em.get("NonFree") or {}).get("value"))
    return {"url": ii.get("thumburl") or ii.get("url"), "strona": ii.get("descriptionurl"), "plik": plik,
            "licencja": lic + (" (plik niewolny — znak federacji, użycie jak herby klubów)" if nonfree else ""), "nonfree": nonfree}


def kandydaci(kod: str, w: dict, wd: dict):
    q = w.get("fedQ")
    e = wd.get(q, {})
    for plik in e.get("logo", []):
        if not ZLE.search(plik):
            i = info(plik, "commons.wikimedia.org")
            if i:
                yield {**i, "zrodlo": f"Wikidata {q} P154 (Commons)"}
    for jez in (() if "--bez-wiki" in sys.argv else ("en", "fr", "es", "de", "pt")):  # --bez-wiki: po 429 Wikipedii tylko Commons
        t = e.get("sl", {}).get(jez) or (w.get("fedArt") if jez == "en" else None)
        if not t:
            continue
        host = f"{jez}.wikipedia.org"
        d = siec.api(host, action="query", titles=t, redirects="1", prop="revisions", rvprop="content", rvslots="main", rvsection="0")
        try:
            tx = d["query"]["pages"][0]["revisions"][0]["slots"]["main"]["content"]
        except (KeyError, IndexError, TypeError):
            continue
        for m in POLE.finditer(tx):
            plik = m.group(1).strip()
            if ZLE.search(plik):
                continue
            i = info(plik, host)
            if i:
                yield {**i, "zrodlo": f"{jez}.wikipedia (infoboks federacji: {t})"}
                break


def wikidane(qs: list[str]) -> dict:
    wyn: dict = {}
    for i in range(0, len(qs), 40):
        vals = " ".join(f"wd:{q}" for q in qs[i:i + 40])
        for x in siec.sparql(f"""SELECT ?f ?logo ?art WHERE {{ VALUES ?f {{ {vals} }} OPTIONAL {{ ?f wdt:P154 ?logo }}
            OPTIONAL {{ ?art schema:about ?f; schema:isPartOf ?w. FILTER(?w IN (<https://en.wikipedia.org/>, <https://fr.wikipedia.org/>,
            <https://es.wikipedia.org/>, <https://de.wikipedia.org/>, <https://pt.wikipedia.org/>)) }} }}"""):
            e = wyn.setdefault(siec.q(x, "f"), {"logo": [], "sl": {}})
            if "logo" in x:
                p = urllib.parse.unquote(x["logo"]["value"].rsplit("/", 1)[-1]).replace("_", " ")
                if p not in e["logo"]:
                    e["logo"].append(p)
            if "art" in x:
                u = x["art"]["value"]
                e["sl"][u.split("//")[1].split(".")[0]] = urllib.parse.unquote(u.split("/wiki/")[1]).replace("_", " ")
    return wyn


def main():
    tylko = set(sys.argv[sys.argv.index("--tylko") + 1].split(",")) if "--tylko" in sys.argv else None
    META = json.load(open(META_P, encoding="utf-8")) if os.path.exists(META_P) else {}
    wd = wikidane(sorted({w["fedQ"] for w in WEJ.values() if w.get("fedQ")}))
    ok = brak = 0
    braki = {}
    try:
        for kod, w in sorted(WEJ.items()):
            if tylko and kod not in tylko:
                continue
            if kod in META and (META[kod].get("plik") or "--bez-wiki" in sys.argv and META[kod].get("powod", "").startswith("brak logo w Wikidanych")):
                ok += 1; continue
            powod = "brak logo federacji w Wikidanych i w infoboksach en/fr/es/de/pt" if w.get("fedQ") else "brak elementu federacji w Wikidanych"
            for c in kandydaci(kod, w, wd):
                if "--wolne" in sys.argv and (c["nonfree"] or not WOLNE.match(c["licencja"])):  # P12: tylko wolne licencje (Commons PD/CC, PD-textlogo)
                    powod = f"tylko plik niewolny: {c['plik']} ({c['licencja'][:40]})"; continue
                b = siec.pobierz(c["url"])
                if not b:
                    powod = "plik niedostępny"; continue
                try:
                    im = obrobka(Image.open(io.BytesIO(b)))
                except Exception as e:  # noqa
                    powod = f"plik nieczytelny ({type(e).__name__})"; continue
                a = np.asarray(im).astype(np.int32)
                o = str(ocena(a))
                if any(x in o for x in ("BRAK_ALFY", "PROSTOKAT", "SZACHOWNICA")) or (a[..., 3] > 128).mean() < 0.12 or min(im.size) < 24:
                    powod = f"odrzucony: {c['plik']} (tło/prostokąt/pusty)"; continue
                im.save(os.path.join(OUT, f"{kod}.png"), optimize=True)
                META[kod] = {"plik": f"assets/herby/reprezentacje/{kod}.png", "zrodlo": c["zrodlo"], "url": c["url"], "strona": c["strona"],
                             "licencja": c["licencja"], "nonfree": c["nonfree"]}
                break
            if META.get(kod, {}).get("plik"):
                ok += 1; print("ok", kod, META[kod]["zrodlo"], META[kod]["licencja"][:40], flush=True)
            else:
                brak += 1; braki[kod] = powod; print("BRAK", kod, powod, flush=True)
    except siec.Stop as e:
        print("STOP:", e)
    for k in braki:
        META[k] = {"plik": None, "powod": braki[k]}
    json.dump(dict(sorted(META.items())), open(META_P, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("federacje: z herbem", ok, "bez", brak)




def zapisz_ts():
    """Dopisuje do src/data/reprezentacje-zagraniczne/herby.ts federacje z dane/federacje_herby.json (plik istnieje) — ten sam
    format co buduj.py pipeline'u reprezentacji (który też czyta ten plik przy kolejnym przebiegu)."""
    p = os.path.join(GRA, "src/data/reprezentacje-zagraniczne/herby.ts")
    t = open(p, encoding="utf-8").read()
    META = json.load(open(META_P, encoding="utf-8"))
    linie = re.findall(r'^  "(\w+)": require\(.*$', t, re.M)
    wiersze = {m.group(1): m.group(0) for m in re.finditer(r'^  "(\w+)": require\(.*$', t, re.M)}
    for k, v in META.items():
        if v.get("plik") and os.path.exists(os.path.join(GRA, v["plik"])):
            wiersze[k] = f'  "{k}": require("../../../assets/herby/reprezentacje/{k}.png"), // {v["zrodlo"]}; {v.get("licencja", "")[:80]}'
    blok = "\n".join(wiersze[k] for k in sorted(wiersze))
    t = re.sub(r'(export const HERBY_Z: Record<string, ImageSourcePropType> = \{\n)(?:  "\w+": require\(.*\n)*(\};)', lambda m: m.group(1) + blok + "\n" + m.group(2), t)
    open(p, "w", encoding="utf-8").write(t)
    print("herby federacji w grze:", len(wiersze), "(przed:", len(linie), ")")


if __name__ == "__main__":
    if "--zapisz" not in sys.argv:
        main()
    zapisz_ts()
