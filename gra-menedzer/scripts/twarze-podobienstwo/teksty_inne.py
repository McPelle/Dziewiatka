"""Twarze na podobieństwo — krok 3b: wzmianki o WYGLĄDZIE w Wikipediach w innych językach (de, es, it, fr, pt, nl). Bez zdjęć.

Uzupełnia krok 3 (teksty.py: pl, en) dla osób, których artykuły pl/en nic nie mówią o wyglądzie — głównie zawodnicy kadr
rywali i obcokrajowcy z polskich lig (artykuł w języku kraju bywa dokładniejszy). Kolejno:
  1. tytuły artykułów (sitelinki) dla QID-ów z cache/wikidane.json — SPARQL (paczki po 200, odstęp 2 s);
  2. wikitekst artykułów — API MediaWiki (paczki po 50 tytułów, odstęp 3 s, pamięć podręczna, uczciwy User-Agent);
  3. zdania z wzorcami włosów / łysiny / zarostu / dredów / okularów / tatuaży (pliki graficzne wycinane PRZED analizą).
Wynik: cache/teksty_inne_trafienia.json — tylko KANDYDACI. Do gry trafia wyłącznie to, co po przeglądzie zdania zostanie
wpisane do potwierdzone.json (jednoznaczny, aktualny opis wyglądu tej osoby; nie: farbowanie na turniej, „dawna fryzura”,
ciągnięcie za włosy itp.).

  python3 scripts/twarze-podobienstwo/teksty_inne.py [--offline] [--jezyki de,es]
"""
from __future__ import annotations

import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import siec  # noqa: E402
import teksty  # noqa: E402 — czysc(), zdania(), pobierz_teksty()
import wikidane  # noqa: E402 — sparql()

TU = os.path.dirname(os.path.abspath(__file__))
WIKIDANE = os.path.join(TU, "cache", "wikidane.json")
WYNIK = os.path.join(TU, "cache", "teksty_inne_trafienia.json")
OFFLINE = "--offline" in sys.argv
JEZYKI = ["de", "es", "it", "fr", "pt", "nl"]
for i, a in enumerate(sys.argv):
    if a == "--jezyki" and i + 1 < len(sys.argv):
        JEZYKI = [j for j in sys.argv[i + 1].split(",") if j]
for j in JEZYKI:
    siec.ODSTEP.setdefault(f"{j}.wikipedia.org", 3.0)
teksty.OFFLINE = OFFLINE
wikidane.OFFLINE = OFFLINE

# (cecha, wzorzec) — kandydaci; decyzja po przeglądzie (potwierdzone.json)
WZORCE = {
    "de": [
        ("okulary", r"\bBrille\b|\bbebrillt"),
        ("tatuaz", r"\bTattoo|\btätowier|\bTätowierung"),
        ("lysy", r"\bGlatze\b|\bglatzköpfig|\bkahl(köpfig|rasiert|e[nmrs]?)?\b|\bGlatzkopf"),
        ("zarost", r"\b(Bart|Bartes|Barts|Vollbart|Schnurrbart|Schnauzbart|Ziegenbart|Kinnbart|Dreitagebart|Spitzbart)\b|\bbärtig"),
        ("dredy", r"\bDreadlocks?\b|\bRastalocken|\bRastas?\b"),
        ("wlosy", r"\bHaar(e|en|schnitt|pracht|tracht)?\b|\bFrisur|\bZopf|\bPferdeschwanz|\bIrokese|\bMähne|\bLocken"),
        ("kolor", r"\brothaarig|\brote[n]? Haar|\bblond(e|en|er|es|ierte?n?)?\b|\bplatinblond"),
    ],
    "es": [
        ("okulary", r"\b(gafas|anteojos|lentes)\b"),
        ("tatuaz", r"\btatua(je|jes|do|da|dos|das)\b"),
        ("lysy", r"\b(calvo|calva|calvicie|cabeza rapada|rapado)\b"),
        ("zarost", r"\b(barba|barbudo|bigote|perilla|candado)\b"),
        ("dredy", r"\b(rastas|dreadlocks?)\b"),
        ("wlosy", r"\b(cabello|pelo|melena|peinado|cola de caballo|moño|cresta)\b"),
        ("kolor", r"\b(pelirrojo|rubio|teñido)\b"),
    ],
    "it": [
        ("okulary", r"\b(occhiali)\b"),
        ("tatuaz", r"\btatua(ggi|ggio|to|ti|ta)\b"),
        ("lysy", r"\b(calvo|calvizie|pelato|testa rasata|rasato)\b"),
        ("zarost", r"\b(barba|barbuto|baffi|baffo|pizzetto)\b"),
        ("dredy", r"\b(dreadlocks?|rasta)\b"),
        ("wlosy", r"\b(capelli|chioma|capigliatura|acconciatura|codino|treccine|cresta)\b"),
        ("kolor", r"\b(rosso di capelli|capelli rossi|biondo|biondi|ossigenat\w*)\b"),
    ],
    "fr": [
        ("okulary", r"\b(lunettes)\b"),
        ("tatuaz", r"\btatou(age|ages|é|és|ée)\b"),
        ("lysy", r"\b(chauve|calvitie|crâne rasé|rasé)\b"),
        ("zarost", r"\b(barbe|barbu|moustache|bouc)\b"),
        ("dredy", r"\b(dreadlocks?|dreads)\b"),
        ("wlosy", r"\b(cheveux|chevelure|coiffure|coupe de cheveux|queue de cheval|chignon|crête)\b"),
        ("kolor", r"\b(roux|rousse|blond|blonde|décoloré\w*)\b"),
    ],
    "pt": [
        ("okulary", r"\b(óculos)\b"),
        ("tatuaz", r"\btatua(gem|gens|do|da|dos|das)\b"),
        ("lysy", r"\b(careca|calvo|calvície|cabeça raspada|raspad[oa])\b"),
        ("zarost", r"\b(barba|barbudo|bigode|cavanhaque)\b"),
        ("dredy", r"\b(dreadlocks?|dreads|rastafári)\b"),
        ("wlosy", r"\b(cabelo|cabelos|penteado|rabo de cavalo|coque|moicano|black power)\b"),
        ("kolor", r"\b(ruivo|loiro|louro|platinad[oa]|descolorid[oa])\b"),
    ],
    "nl": [
        ("okulary", r"\b(bril)\b"),
        ("tatuaz", r"\btatoeage\w*|\bgetatoeëerd"),
        ("lysy", r"\b(kaal|kaalgeschoren|kaalhoofdig|kale kop)\b"),
        ("zarost", r"\b(baard|bebaard|snor|sik)\b"),
        ("dredy", r"\b(dreadlocks?|dreads)\b"),
        ("wlosy", r"\b(haar|haren|kapsel|paardenstaart|knotje|hanenkam)\b"),
        ("kolor", r"\b(rossig|rood haar|roodharig|blond\w*|geblondeerd)\b"),
    ],
}


PLIKI = r"Datei|Bild|Archivo|Imagen|Fichier|Immagine|Ficheiro|Arquivo|Bestand|Afbeelding|File|Image"


def bez_plikow(w: str) -> str:
    """Pliki graficzne w lokalnych przestrzeniach nazw (Datei:, Archivo:, Fichier:…) i podpisy/opisy alternatywne zdjęć — wycinane
    PRZED analizą (opis zdjęcia to wygląd ze zdjęcia, a tego nie używamy)."""
    w = re.sub(r"\[\[(" + PLIKI + r"):[^\[\]]*(\[\[[^\]]*\]\][^\[\]]*)*\]\]", " ", w, flags=re.I)
    w = re.sub(r"^.*(alt(ernativtext)?\s*=|\|\s*(mini|miniatur|thumb|miniatura|vignette|links|rechts)\s*\|).*$", " ", w, flags=re.I | re.M)
    return w


def sitelinki(qidy: list[str]) -> dict[str, dict[str, str]]:
    """QID → {jezyk: tytuł artykułu} dla JEZYKI (SPARQL, paczki po 200)."""
    out: dict[str, dict[str, str]] = {}
    wiki = " ".join(f"<https://{j}.wikipedia.org/>" for j in JEZYKI)
    for i in range(0, len(qidy), 200):
        wart = " ".join("wd:" + q for q in qidy[i:i + 200])
        q = f"""SELECT ?p ?w ?t WHERE {{
  VALUES ?p {{ {wart} }}
  VALUES ?w {{ {wiki} }}
  ?a schema:about ?p ; schema:isPartOf ?w ; schema:name ?t .
}}"""
        for r in wikidane.sparql(q):
            p = r["p"]["value"].rsplit("/", 1)[-1]
            j = r["w"]["value"].split("//", 1)[1].split(".", 1)[0]
            out.setdefault(p, {})[j] = r["t"]["value"]
        if (i // 200) % 5 == 0:
            siec.log(f"  sitelinki {min(i + 200, len(qidy))}/{len(qidy)}")
    return out


def main():
    wd = json.load(open(WIKIDANE, encoding="utf-8"))
    # kolejność: polskie ligi, kadra i sztaby, potem seniorskie kadry rywali, na końcu młodzieżowe
    prio = {"kadra-zagr": 1, "kadra-zagr-mlodziez": 2}
    wd.sort(key=lambda w: (prio.get(w["grupa"], 0), w["nazwa"]))
    linki = sitelinki(sorted({w["q"] for w in wd}))
    siec.log(f"sitelinki: {len(linki)} osób; wg języka: " + ", ".join(f"{j} {sum(1 for v in linki.values() if j in v)}" for j in JEZYKI))
    trafienia, stat = [], {}
    for jezyk in JEZYKI:
        tytuly = list(dict.fromkeys(linki[w["q"]][jezyk] for w in wd if jezyk in linki.get(w["q"], {})))
        tk = teksty.pobierz_teksty(jezyk, tytuly)
        stat[jezyk] = len({t for t in tytuly if t in tk})
        for w in wd:
            tyt = linki.get(w["q"], {}).get(jezyk)
            if not tyt or tyt not in tk:
                continue
            for z in teksty.zdania(teksty.czysc(bez_plikow(tk[tyt]))):
                for cecha, wz in WZORCE[jezyk]:
                    if re.search(wz, z, flags=0 if jezyk == "de" and cecha in ("zarost", "wlosy", "lysy") else re.I):
                        trafienia.append({"nazwa": w["nazwa"], "ur": w.get("ur"), "q": w["q"], "grupa": w["grupa"], "jezyk": jezyk,
                                          "artykul": tyt, "cecha": cecha, "zdanie": z})
        json.dump(trafienia, open(WYNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=1)  # zapis po każdym języku
        siec.log(f"  {jezyk}: artykułów {stat[jezyk]}, kandydatów łącznie {len(trafienia)}")
    from collections import Counter
    siec.log(f"artykuły przeczytane: {stat}; zdań-kandydatów: {len(trafienia)}; wg cechy: {dict(Counter(t['cecha'] for t in trafienia))}")
    siec.log(f"osób z kandydatami: {len({t['q'] for t in trafienia})}; sieć: {siec.STAT}; zablokowane: {sorted(siec.ZABLOKOWANE)}")


if __name__ == "__main__":
    main()
