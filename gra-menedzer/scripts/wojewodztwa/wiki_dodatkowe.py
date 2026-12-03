#!/usr/bin/env python3
"""Dodatkowy etap „wiki+” (uzupełnia etap „wiki” generatora, nie zmienia go): artykuły pl.wikipedia dla klubów, których
etap „wiki” nie dopasował po dokładnej nazwie z kategorii województwa.

  python3 scripts/wojewodztwa/wiki_dodatkowe.py --woj lodzkie

Kolejno: 1) dopasowanie luźne do tytułów z kategorii województwa (wszystkie słowa nazwy klubu bez skrótów typu LKS/GKS
+ miejscowość), 2) bezpośrednie tytuły artykułów: pełna nazwa, nazwa bez skrótu (LKS/GKS…), „… (piłka nożna)” — strony ?action=raw
(API wyszukiwarki odpowiada 429 przy większym ruchu, więc nie jest używane).
Artykuł przyjmujemy tylko, gdy ma infoboks klubu, dotyczy piłki nożnej, a miejscowość klubu występuje w tytule albo
w polu „siedziba”/„adres”/„obiekt” infoboksu. Wynik dopisywany do dane/<woj>/wiki.json (pole „dopasowanie”: „wiki+”),
dalej używany przez etapy „kibice”, „stroje” i „model” bez zmian.
"""
import argparse, json, os, re, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import konfig, katalog_woj, log, norm, pobierz, wczytaj_json, zapisz_json
import wiki

SKROTY = {"ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "zks", "oks",
          "pks", "wks", "cks", "kks", "gminny", "klub", "sportowy", "ap", "akademia", "sp", "ksp", "mgks", "mgls", "kłs", "kls", "kts",
          "ls", "gks", "rts", "ulks", "aks", "gkp", "stal", "ii", "iii", "iv"}


def rdzen(nazwa):
    s = re.sub(r"\([^)]*\)", "", nazwa)
    s = re.sub(r"\b(II|III|IV)\b", "", s)
    return [w for w in norm(s).split() if w not in SKROTY - {"stal"} and not w.isdigit()]


def przekierowanie(t):
    m = re.match(r"\s*#(?:PATRZ|TAM|REDIRECT|PRZEKIERUJ)\s*\[\[([^\]|#]+)", t or "", re.I)
    return m.group(1).strip() if m else None


def tekst_artykulu(tytul, c):
    t = wiki.raw(tytul, c)
    p = przekierowanie(t)
    if p:
        tytul, t = p, wiki.raw(p, c)
    return tytul, t or ""


def pasuje(tytul, tekst, miasto, slowa):
    if not tekst or not re.search(r"\{\{\s*(Klub sportowy infobox|Klub piłkarski infobox)", tekst):
        return False
    m = re.search(r"\{\{\s*(?:Klub sportowy infobox|Klub piłkarski infobox)(.*?)\n\}\}", tekst, re.S)
    inf = m.group(1) if m else ""
    dysc = re.search(r"\|\s*dyscyplina\s*=([^\n]*)", inf)
    if dysc and "piłka nożna" not in dysc.group(1) and "piłk" not in dysc.group(1):
        return False
    if re.search(r"kobiet|futsal|siatk|koszyk|ręczn|hokej|żużl", tytul, re.I):
        return False
    kt = norm(re.sub(r"\([^)]*\)", "", tytul))
    tt = [w for w in kt.split() if w not in SKROTY and not w.isdigit()]
    mt = set(norm(miasto or "").split())
    # tytuł = te same słowa co nazwa klubu (bez skrótów typu LKS/GKS); wolno dodać tylko miejscowość
    if set(slowa) - set(tt) or set(tt) - set(slowa) - mt:
        return False
    mn = norm(miasto or "")
    if not mn:
        return False
    pola = " ".join(re.findall(r"\|\s*(?:siedziba|adres|obiekt sportowy|stadion|państwo)\s*=([^\n]*)", inf))
    return mn in kt or mn in norm(pola)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", required=True)
    ap.add_argument("--bez-szukania", action="store_true", help="tylko dopasowanie do kategorii (bez wyszukiwarki)")
    a = ap.parse_args()
    kf = konfig(a.woj)
    d = katalog_woj(a.woj); c = os.path.join(d, "cache")
    kl = wczytaj_json(os.path.join(d, "kluby.json")); gw = wczytaj_json(os.path.join(d, "geo.json"), {})
    ww = wczytaj_json(os.path.join(d, "wiki.json"), {})
    tytuly = []
    for kat in kf.get("wikiKategorie", []):
        tytuly += wiki.czlonkowie_kategorii(kat, c, glebokosc=2)
    tytuly = sorted(set(tytuly))
    uzyte = {v.get("artykul") for v in ww.values() if v}
    nowe = 0
    # pierwsza drużyna przed rezerwami (rezerwy dziedziczą dane w etapie „model”)
    kol = sorted(kl.items(), key=lambda x: bool(re.search(r"\s(II|III|IV)(\s|$)", x[1]["nazwaZrodlo"])))
    for fid, k in kol:
        if ww.get(fid):
            continue
        if re.search(r"\s(II|III|IV)(\s|$)", k["nazwaZrodlo"]):
            continue
        miasto = (gw.get(fid) or {}).get("miasto") or k.get("miejscowoscStadionu") or ""
        slowa = rdzen(k["nazwaZrodlo"])
        if not slowa or not miasto:
            continue
        kand = [t for t in tytuly if all(w in norm(t).split() for w in slowa)]
        if not a.bez_szukania and not kand:
            # bezpośrednie tytuły (strony /w/index.php?action=raw — API wyszukiwarki Wikipedii odpowiada 429 przy większym ruchu)
            pelna = re.sub(r"\s+(II|III|IV)(?=\s|$)", "", k["nazwaZrodlo"]).strip()
            kand = list(dict.fromkeys([pelna, " ".join(w.capitalize() if w.islower() else w for w in pelna.split()[1:]) if pelna.split()[0].lower() in SKROTY else None] ))
            kand = [x for x in kand if x]
            kand.append(kand[-1] + " (piłka nożna)")
        traf = None
        inne = {norm(re.sub(r"\s+(II|III|IV)(?=\s|$)", "", x["nazwaZrodlo"])) for f, x in kl.items() if f != fid} - {norm(k["nazwaZrodlo"])}
        for t in kand[:6]:
            t2, tx = tekst_artykulu(t, c)
            if norm(re.sub(r"\([^)]*\)", "", t2)) in inne:
                continue  # artykuł o innym klubie z tych samych rozgrywek (np. UKS SMS Łódź ≠ AKS SMS Łódź)
            if pasuje(t2, tx, miasto, slowa):
                traf = (t2, tx); break
        if not traf:
            continue
        t2, tx = traf
        inf = wiki.infobox(tx)
        if not inf.get("pojemnosc"):
            pt = wiki.pojemnosc_z_tekstu(tx)
            if pt:
                inf["pojemnosc"] = pt; inf["pojemnoscZ"] = t2 + " (sekcja o stadionie)"
        if inf.get("stadionArtykul") and not inf.get("pojemnosc"):
            p = wiki.pojemnosc_stadionu(inf["stadionArtykul"], c)
            if p:
                inf["pojemnosc"] = p; inf["pojemnoscZ"] = inf["stadionArtykul"]
        inf["artykul"] = t2; inf["dopasowanie"] = "wiki+"
        ww[fid] = inf; nowe += 1
        # rezerwy tego klubu — ten sam artykuł (bez pojemności: rezerwy grają często gdzie indziej)
        for f2, k2 in kl.items():
            if not ww.get(f2) and re.sub(r"\s+(II|III|IV)(?=\s|$)", "", k2["nazwaZrodlo"]) == k["nazwaZrodlo"] and f2 != fid:
                ww[f2] = {x: v for x, v in inf.items() if x not in ("pojemnosc", "pojemnoscZ")}
        zapisz_json(os.path.join(d, "wiki.json"), ww)
        log(f"  {k['nazwaZrodlo']} ({miasto}) ← {t2}: " + ", ".join(x for x in ("rokZalozenia", "barwyHex", "barwy", "pojemnosc", "przydomek", "stroje") if x in inf))
    zapisz_json(os.path.join(d, "wiki.json"), ww)
    log(f"wiki+: {nowe} nowych dopasowań; razem {sum(1 for v in ww.values() if v)}/{len(kl)} drużyn z artykułem")


if __name__ == "__main__":
    main()
