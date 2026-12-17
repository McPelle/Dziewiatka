"""Buduje src/data/herbyObce.ts (klucz → require PNG, nazwa klubu → klucz) i dane/zrodla.json (źródło + licencja, NIGDY w UI).

  python3 -I scripts/herby-obce/buduj.py

Nazwy: każda nazwa z danych gry dopasowana w pobierz.py (pewne dopasowanie) + etykiety klubu z Wikidanych (en/pl/język kraju)
i tytuł artykułu — tylko gdy jednoznaczne (ta sama etykieta u dwóch klubów = pominięta) i dłuższe niż 3 znaki.
"""
from __future__ import annotations

import json, os, re, sys

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))
sys.path.insert(0, KAT)
from siec import wczytaj  # noqa: E402
from nazwy import bez_rezerw, luzny, zloz  # noqa: E402
from pobierz import DOD_KODY, JEZYK  # noqa: E402

TS = os.path.join(GRA, "src/data/herbyObce.ts")
ZR = os.path.join(KAT, "dane/zrodla.json")
NIE = os.path.join(KAT, "dane/niedopasowane.json")


def main():
    R = wczytaj("rozw.json"); L = wczytaj("logo.json"); I = wczytaj("pliki.json"); W = wczytaj("wyciete.json"); E = wczytaj("encje.json")
    N = {w["n"]: w for w in json.load(open(os.path.join(KAT, ".dane/nazwy.json")))}
    qklucz, zrodla = {}, {}
    for q, l in L.items():
        k = f"{l['wiki']}|{l['plik']}"
        w = W.get(k)
        if not w or not w.get("slug") or not os.path.exists(os.path.join(GRA, "assets/herby/obce", w["slug"] + ".png")):
            continue
        kl = "obcy-" + w["slug"]
        qklucz[q] = kl
        v = I.get(k) or {}
        z = zrodla.setdefault(kl, {"plik": l["plik"], "wiki": l["wiki"], "opis": v.get("opis"), "licencja": re.sub(r"<[^>]+>", "", v.get("licencja") or ""),
                                   "nonfree": bool(v.get("nonfree")), "artykuly": [], "q": [], "nazwy": []})
        z["q"].append(q); z["artykuly"].append(l.get("art"))
    nazwy, nie = {}, {}
    # katalog uefa.com (uefa.py): pewne dopasowanie po identyfikatorze klubu UEFA — pierwszeństwo (oficjalny, czysty PNG z alfą)
    UR = wczytaj("uefa_rozw.json"); UW = wczytaj("uefa_wyciete.json")
    for n, r in UR.items():
        w = UW.get(r["id"]) or {}
        if not w.get("slug") or not os.path.exists(os.path.join(GRA, "assets/herby/obce", w["slug"] + ".png")):
            continue
        kl = "obcy-" + w["slug"]
        z = zrodla.setdefault(kl, {"plik": f"{r['id']}.png", "wiki": "uefa.com", "opis": f"https://img.uefa.com/imgml/TP/teams/logos/240x240/{r['id']}.png",
                                   "licencja": "logotyp klubu (znak towarowy) — katalog klubów uefa.com", "nonfree": True,
                                   "artykuly": [f"uefa:{r['id']} {r['uefa']} ({r['kraj']})"], "q": [], "nazwy": []})
        nazwy[n] = kl; z["nazwy"].append(n)
    for n, r in R.items():
        q = r.get("q")
        if n in nazwy:
            continue
        if q and q in qklucz:
            nazwy[n] = qklucz[q]; zrodla[qklucz[q]]["nazwy"].append(n)
        else:
            pow = r.get("brak") or ("brak pliku logo w artykule (en/Wikidane/wiki kraju)" if q not in L else
                                    f"plik odrzucony: {(W.get(L[q]['wiki'] + '|' + L[q]['plik']) or {}).get('powod', 'nie pobrany')}")
            nie[n] = {"powod": pow, "kraje": N.get(n, {}).get("kraje", []), "zr": N.get(n, {}).get("zr", [])}
    # ta sama nazwa w danych gry w RÓŻNYCH krajach („Barcelona” ESP/ECU, „Independiente” ARG/PAN, „Rangers” SCO/HKG) — herb tylko
    # razem z krajem klubu (HERB_OBCE_NAZWY_KRAJ; kadry podają klubKraj); goła nazwa zostaje z emblematem (bez pewności, który to klub)
    KR = wczytaj("kraje.json")
    def kody_q(qs):
        c = set()
        for q in qs: c |= {x.upper() for x in KR.get(q, [])} | DOD_KODY.get(q, set())
        return c
    def kody_uefa(kod):
        kod = kod.upper()
        return kody_q([q for q, v in KR.items() if kod in {x.upper() for x in v} | DOD_KODY.get(q, set())]) | {kod}
    nazwy_kraj = {}
    for n in list(nazwy):
        h = sorted({x.upper() for x in N.get(n, {}).get("kraje", [])})
        if len(h) < 2: continue
        C = kody_uefa(UR[n]["kraj"]) if n in UR else kody_q(E.get((R.get(n) or {}).get("q"), {}).get("p17", []))
        if all(x in C for x in h): continue
        nazwy_kraj[n] = {x: nazwy[n] for x in h if x in C}
        del nazwy[n]
    # TheSportsDB (sportsdb.py) — zapas dla nazw bez herbu z uefa.com i Wikipedii: pewne dopasowanie (piłka nożna, kraj klubu = kraj
    # z kadry, człony nazwy, jeden wynik), herb wycięty i sprawdzony testem strażnika; wpinany tylko tam, gdzie nie ma innego źródła.
    # Nazwa używana w kilku krajach → tylko z krajem (HERB_OBCE_NAZWY_KRAJ), jak wyżej.
    SR = wczytaj("sdb_rozw.json")
    for n, r in SR.items():
        jest_plik = bool(r.get("slug")) and os.path.exists(os.path.join(GRA, "assets/herby/obce", r["slug"] + ".png"))
        if not r.get("slug"):
            continue
        kod = (r.get("kod") or "").upper()
        if n in nazwy or (n in nazwy_kraj and (not kod or kod in nazwy_kraj[n])):
            continue
        if n in nazwy_kraj and kod:  # ten sam kraj innym kodem (VIN/SVG) — herb już jest (Wikipedia/uefa.com ma pierwszeństwo)
            rodz = kody_uefa(kod) | next((g for g in ({"SVG", "VIN"}, {"NCA", "NIC"}, {"SUD", "SDN"}, {"NIG", "NER"}, {"MALAYSIA", "MAS", "MYS"},
                                                     {"MACAU", "MAC"}, {"KVX", "KOS", "XKX"}, {"CHA", "TCD"}, {"TAH", "PYF"}) if kod in g), set())
            ten_sam = [kl for x, kl in nazwy_kraj[n].items() if x in rodz]
            if ten_sam:
                nazwy_kraj[n][kod] = ten_sam[0]; nie.pop(n, None); continue
        if not jest_plik:  # (P4) alias kraju „ten sam kraj innym kodem” nie potrzebuje pliku TheSportsDB — reszta tak
            continue
        kl = "obcy-" + r["slug"]
        z = zrodla.setdefault(kl, {"plik": r["badge"], "wiki": "thesportsdb.com", "opis": f"https://www.thesportsdb.com/team/{r['id']}",
                                   "licencja": "logotyp klubu (znak towarowy) — TheSportsDB", "nonfree": True,
                                   "artykuly": [f"thesportsdb:{r['id']} {r['team']} ({r.get('kraj')}, {r.get('liga')})"], "q": [], "nazwy": []})
        z["nazwy"].append(n); nie.pop(n, None)
        # kraje z danych gry bywają po polsku („Hiszpania”) — to ten sam kraj co kod klubu, nie drugi klub o tej nazwie
        pl_kod = {"NIEMCY": "GER", "HISZPANIA": "ESP", "CZECHY": "CZE", "SŁOWACJA": "SVK", "PORTUGALIA": "POR", "UKRAINA": "UKR",
                  "AUSTRIA": "AUT", "TURCJA": "TUR", "BUŁGARIA": "BUL", "JAPONIA": "JPN", "KOREA PŁD.": "KOR", "KAZACHSTAN": "KAZ",
                  "RUMUNIA": "ROU", "GRUZJA": "GEO", "AZERBEJDŻAN": "AZE", "SZWECJA": "SWE", "CYPR": "CYP"}
        inne = {pl_kod.get(x.upper(), x.upper()) for x in N.get(n, {}).get("kraje", [])} - {kod}
        if n in nazwy_kraj or (kod and len(inne) > 0):
            nazwy_kraj.setdefault(n, {})[kod] = kl
        else:
            nazwy[n] = kl
    # etykiety (jednoznaczne) — ta sama nazwa w innych miejscach gry (transfery z generatora, wiadomości)
    et = {}
    for q, kl in qklucz.items():
        e = E.get(q, {})
        kand = set()
        for t in [e.get("sl", {}).get("enwiki"), e.get("sl", {}).get("plwiki")]:
            if t: kand.add(re.sub(r"\s*\([^)]*\)$", "", t))
        lab = e.get("lab", {}) if isinstance(e.get("lab"), dict) else {}
        jez = {"en", "pl"} | {JEZYK[h.upper()] for n in zrodla[kl]["nazwy"] for h in N.get(n, {}).get("kraje", []) if h.upper() in JEZYK}
        kand |= {v for j, v in lab.items() if j in jez and re.search(r"[A-Za-zÀ-ž]", v)}
        for t in kand:
            if len(zloz(t)) > 3 and len(luzny(t)) > 3:
                et.setdefault(zloz(t), set()).add((t, kl))
    dod = 0
    zajete = {zloz(n) for n in nazwy}
    # nazwa z danych gry, której pobierz.py NIE przypisał (np. inny kraj) — etykieta innego klubu nie może jej przejąć;
    # etykieta jednoczłonowa („Nacional”, „Al-Hilal”) bywa nazwą wielu klubów na świecie — pomijana
    odrzucone = {zloz(x) for n in list(nie) + list(nazwy_kraj) for x in (n, bez_rezerw(n))}
    for k, s in et.items():
        if k in zajete or k in odrzucone or len({kl for _, kl in s}) != 1:
            continue
        if " " not in luzny(sorted(s)[0][0]).strip():
            continue
        t, kl = sorted(s)[0]
        nazwy[t] = kl; dod += 1
    # ręczne korekty (sprawdzone wizualnie): katalog uefa.com przypisał nazwę innemu klubowi (CSKA 1948 ≠ CSKA Sofia), a nazwy klubów
    # pucharowych z bazy gry (KLUBY_BAZA) inaczej zapisane niż w katalogu UEFA — ten sam id klubu UEFA i kraj (pewne)
    for n, kl in {"CSKA 1948 Sofia": "obcy-uefa-2610262", "Araz Nakhchivan": "obcy-uefa-2606484", "Kesla FK": "obcy-uefa-74072",
                  "Sfântul Gheorghe": "obcy-uefa-2600716", "Kalev Tallinn": "obcy-uefa-2600097"}.items():
        if kl in zrodla:
            nazwy[n] = kl
    # herb bez żadnej nazwy (klub przejęty przez wpis z uefa.com) — nie trafia do gry; osierocone pliki usuwane (odtwarzalne z .dane)
    uzyte = set(nazwy.values()) | {kl for d in nazwy_kraj.values() for kl in d.values()}
    zrodla = {k: v for k, v in zrodla.items() if k in uzyte}
    for f in os.listdir(os.path.join(GRA, "assets/herby/obce")):
        if f.endswith(".png") and "obcy-" + f[:-4] not in zrodla:
            os.remove(os.path.join(GRA, "assets/herby/obce", f))
    os.makedirs(os.path.dirname(ZR), exist_ok=True)
    json.dump(dict(sorted(zrodla.items())), open(ZR, "w"), ensure_ascii=False, indent=0)
    json.dump(dict(sorted(nie.items())), open(NIE, "w"), ensure_ascii=False, indent=0)
    w = ["// WYGENEROWANE przez scripts/herby-obce/buduj.py — nie edytuj ręcznie (opis: scripts/herby-obce/README.md).",
         "// Oryginalne herby OBCYCH klubów (kadry reprezentacji, kariery, transfery, kluby europejskie, sparingi) z artykułów klubów",
         "// w Wikipedii / Wikimedia Commons, wycięte z tła (96 px, paleta). Logotypy klubów to znaki towarowe — używane jak dotychczasowe",
         "// herby gry. Źródło i licencja KAŻDEGO pliku: scripts/herby-obce/dane/zrodla.json (nigdy w UI).",
         "// Wpinane przez ui/herbZNazwy.ts (typ „plik”) — pliki PNG ładowane przez <Image> dopiero przy wyświetleniu.",
         'import type { ImageSourcePropType } from "react-native";', "",
         "export const HERBY_OBCE: Record<string, ImageSourcePropType> = {"]
    for kl in sorted(zrodla):
        w.append(f'  {json.dumps(kl)}: require("../../assets/herby/obce/{kl[5:]}.png"),')
    w += ["};", "", "/** Nazwa klubu (jak w danych gry albo etykieta klubu) → klucz w HERBY_OBCE. */", "export const HERB_OBCE_NAZWY: Record<string, string> = {"]
    for n in sorted(nazwy):
        w.append(f"  {json.dumps(n, ensure_ascii=False)}: {json.dumps(nazwy[n])},")
    w.append("};")
    w += ["", "/** Nazwa używana w danych gry przez kluby z RÓŻNYCH krajów → kod kraju klubu (jak w danych: FIFA/ISO/nazwa) → klucz.",
          " *  Herb tylko, gdy znany jest kraj klubu (np. klubKraj w kadrach reprezentacji). */",
          "export const HERB_OBCE_NAZWY_KRAJ: Record<string, Record<string, string>> = {"]
    for n in sorted(nazwy_kraj):
        w.append(f"  {json.dumps(n, ensure_ascii=False)}: {json.dumps(nazwy_kraj[n], ensure_ascii=False)},")
    w.append("};")
    open(TS, "w").write("\n".join(w) + "\n")
    print(f"herbów {len(zrodla)} · nazw z danych gry {len(nazwy) - dod} · etykiet dodatkowych {dod} · nazw tylko z krajem {len(nazwy_kraj)} · niedopasowanych {len(nie)}")


if __name__ == "__main__":
    main()
