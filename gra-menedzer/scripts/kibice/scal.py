#!/usr/bin/env python3
"""Krok 3–5: dopasowanie nazw do klubów gry, decyzja o aktualności, symetria, zapis do gry (atomowo) i do pliku źródeł.

  npx tsx scripts/kibice/lista.ts && python3 -I scripts/kibice/scal.py [--sucho]

Wejście: dane/kluby.json (lista.ts: kluby gry + stan danych PRZED relacjami z sieci), dane/so.json (karty ekip
stadionowioprawcy.net), dane/wiki.json (sekcje „Kibice” pl.wikipedia).
Wyjście: src/data/relacjeKibicowSiec.ts (tylko dane), scripts/kibice/zrodla.json (URL + data odczytu każdego wpisu),
dane/raport.txt (niedopasowane nazwy, sprzeczności, relacje do weryfikacji).

Zasady:
- para jest nieuporządkowana (A–B ⇔ B–A) — symetria z konstrukcji; gra stosuje ją po obu stronach (kibiceSiec.ts),
- karta ekipy SO (stan 2026) > Wikipedia > dotychczasowe dane gry; sprzeczność dwóch kart (zgoda vs kosa) → pomijamy,
  dwie karty: zgoda i układ → układ (słabsza relacja),
- Wikipedia: typ wg najbliższego słowa kluczowego przed linkiem do klubu w tym samym zdaniu; „zerwana / dawniej / była …”
  → relacja była (z rokiem „do”, jeśli podany); „od 1998” → rok początku,
- zgoda/układ z danych gry, gdy OBA kluby mają kartę ekipy SO i żadna jej nie wymienia → „była” (nieaktualna w 2026),
- dopasowanie nazwy: pełna nazwa → słowa bez form prawnych i roku → podzbiór słów + miejscowość; kilka klubów o tej
  samej nazwie → to samo województwo co klub odnoszący; nadal niejednoznaczne → pomijamy (raport),
- rezerwy dziedziczą relacje pierwszej drużyny (REZERWY_SIECI),
- kluby spoza gry: zagraniczne (kraj w nawiasie na karcie) → RELACJE_ZAGRANICZNE (tekst informacyjny).
Nazwy grup, opisy zdarzeń i treść artykułów NIE trafiają do gry.
"""
import json, os, re, sys, time

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(TU))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
from wspolne import norm, zapisz_json  # noqa: E402

D = os.path.join(TU, "dane")
FORMY = {"ks", "mks", "gks", "lks", "kks", "rks", "mzks", "mlks", "glks", "ts", "kp", "klub", "sportowy", "sp", "z", "o", "oo", "ssa", "sa", "uks", "zks", "wks", "fc", "ofk", "mkp", "ckp", "ruch", "pilka", "nozna", "pilkarski", "sekcja", "pilkarska", "sportowe", "stowarzyszenie", "towarzystwo", "s", "a"}
FORMY.discard("ruch")
KRAJE = {"czechy", "słowacja", "węgry", "holandia", "niemcy", "austria", "litwa", "łotwa", "ukraina", "białoruś", "serbia", "chorwacja", "bośnia", "bułgaria", "rumunia", "grecja",
         "włochy", "hiszpania", "anglia", "szkocja", "walia", "irlandia", "francja", "belgia", "szwecja", "dania", "norwegia", "finlandia", "szwajcaria", "słowenia", "macedonia", "rosja",
         "portugalia", "turcja", "estonia", "czarnogóra", "albania", "izrael", "mołdawia", "luksemburg", "cypr", "gruzja", "armenia", "kazachstan", "usa"}
REZ_PRAWDZIWE = re.compile(r"\s+(II|III|IV)(?=\s|$)")


def slowa(s):
    s = re.sub(r"\((?:piłka nożna|klub piłkarski|sekcja piłkarska|klub sportowy)[^)]*\)", "", s)
    return frozenset(w for w in norm(s).split() if w not in FORMY and not re.fullmatch(r"(18|19|20)\d\d", w))


class Dopasowanie:
    def __init__(self, kluby):
        self.k = kluby
        self.pelna, self.sl = {}, {}
        for n, v in kluby.items():
            if v.get("pierwsza"):
                continue
            self.pelna.setdefault(norm(n), []).append(n)
            self.sl.setdefault(slowa(n), []).append(n)
        self.lista = [(n, slowa(n)) for n in self.pelna_values()]
        self.niejedn = []

    def pelna_values(self):
        return [n for v in self.pelna.values() for n in v]

    def _wybierz(self, kand, woj, ref):
        kand = sorted(set(kand))
        if len(kand) <= 1:
            return kand[0] if kand else None
        if woj:
            w = [n for n in kand if self.k[n]["woj"] == woj]
            if len(w) == 1:
                return w[0]
        poz = sorted(kand, key=lambda n: self.k[n]["poziom"])
        if self.k[poz[1]]["poziom"] - self.k[poz[0]]["poziom"] >= 2:  # znany klub wyższej ligi vs imiennik z klasy B
            return poz[0]
        self.niejedn.append(f"{ref}: {', '.join(kand)}")
        return None

    def __call__(self, ref, woj=None):
        ref = re.sub(r"\s*\((?:piłka nożna|klub piłkarski)[^)]*\)", "", ref).strip()
        if norm(ref) in self.pelna:
            return self._wybierz(self.pelna[norm(ref)], woj, ref)
        s = slowa(ref)
        if not s:
            return None
        if s in self.sl:
            return self._wybierz(self.sl[s], woj, ref)
        # podzbiór słów: „Stal Gorzów” → „Stal Gorzów Wielkopolski”; wymagane ≥ 2 słowa i miejscowość klubu w odnośniku
        kand = [n for n, sn in self.lista if len(s) >= 2 and s <= sn and any(w in s for w in norm(self.k[n]["miasto"]).split())]
        if not kand:  # „Polonia Środa” ↔ „Polonia Środa Wielkopolska”: początek nazwy miejscowości
            kand = [n for n, sn in self.lista if len(s) >= 2 and len(s - sn) == 0]
        return self._wybierz(kand, woj, ref) if kand else None


def para(a, b):
    return tuple(sorted((a, b)))


TYP_SLOWA = [
    ("zgoda", r"zgod|przyjaź|przyjazn|sztam|bratni|zaprzyjaźn|sojusz|zgodow"),
    ("uklad", r"układ|sympati|dobre relacje|dobrych relacj|poprawne relacje|poprawnych relacj|przyjaznych stosunk"),
    ("kosa", r"\bkos[aęyi]\b|kosę|wrog|antagon|konflikt|nienawi|niechę|rywal|nie przepada|na pieńku|zwaśnion"),
    ("derby", r"derb"),
]
BYLA = re.compile(r"zerwa|była\b|były\b|była zgod|dawn|wcześniej|niegdyś|w przeszłości|rozpad|zakończ|przestał|wygasł|historyczn", re.I)


def zdania(tekst):
    t = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", tekst, flags=re.S)
    t = re.sub(r"\{\{[^{}]*\}\}", "", t)
    t = re.sub(r"\[\[(?:Plik|File|Grafika|Image|Kategoria):[^\]]*\]\]", "", t)
    for z in re.split(r"(?<=[.!?;])\s+(?=[A-ZŁŚŻŹĆŃÓĘĄ\[])|\n+", t):
        if z.strip():
            yield z


def wiki_relacje(zd, rozwiaz):
    """[(tytuł linku, klub gry, typ, była?, od, do)] z jednego zdania."""
    out = []
    linki = [(m.start(), m.group(1).strip()) for m in re.finditer(r"\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]", zd)]
    if not linki:
        return out
    kluczowe = sorted((m.start(), typ) for typ, wz in TYP_SLOWA for m in re.finditer(wz, zd, re.I))
    if not kluczowe:
        return out
    # podział na człony: „…zgodę z A i B, a kosę z C” — typ = ostatnie słowo kluczowe przed linkiem (albo pierwsze po nim)
    for poz, tyt in linki:
        przed = [t for p, t in kluczowe if p < poz]
        typ = przed[-1] if przed else kluczowe[0][1]
        y = rozwiaz(tyt)
        if not y:
            continue
        # słowo „była/zerwana” w tym samym członie (między poprzednim słowem kluczowym a linkiem lub tuż po nim)
        start = max([p for p, _ in kluczowe if p < poz] or [0])
        czlon = zd[max(0, start - 40):poz + 80]
        byla = bool(BYLA.search(czlon)) and not re.search(r"\bdo dziś|\bnadal|\bwciąż|\bobecnie|\btrwa", czlon, re.I)
        od = re.search(r"\bod\s+(?:roku\s+)?((?:19|20)\d\d)", czlon)
        do = re.search(r"(?:zerwan\w*|zakończ\w*|rozpad\w*|\bdo)\s+(?:w\s+)?(?:roku\s+)?((?:19|20)\d\d)", czlon)
        out.append((tyt, y, typ, byla, int(od.group(1)) if od else None, int(do.group(1)) if do else None))
    return out


def main():
    sucho = "--sucho" in sys.argv
    K = json.load(open(os.path.join(D, "kluby.json"), encoding="utf-8"))
    kluby, baza = K["kluby"], K["baza"]
    so = json.load(open(os.path.join(D, "so.json"), encoding="utf-8"))
    wk = json.load(open(os.path.join(D, "wiki.json"), encoding="utf-8")) if os.path.exists(os.path.join(D, "wiki.json")) else {"artykuly": {}, "odczyt": None}
    dop = Dopasowanie(kluby)
    raport = []
    ev = {}  # para → lista dowodów {zr, typ, stan, od, do, url, strona}
    zagr = {}
    so_klub = {}  # slug → klub gry

    def dowod(a, b, **kw):
        if a == b:
            return
        ev.setdefault(para(a, b), []).append({"strona": a, **kw})

    # ——— karty SO ———
    for sl, c in so["karty"].items():
        x = dop(c["nazwa"])
        if x:
            so_klub[sl] = x
        else:
            raport.append(f"SO: karta „{c['nazwa']}” ({c['url']}) — klubu nie ma w grze (żużel/inna dyscyplina albo spoza lig gry)")
    for sl, c in so["karty"].items():
        x = so_klub.get(sl)
        if not x:
            continue
        for pole, typ in (("zgody", "zgoda"), ("uklady", "uklad"), ("kosy", "kosa")):
            for it in c.get(pole, []):
                y = so_klub.get(it["slug"]) if it.get("slug") else None
                if not y and it.get("slug") and it["slug"] in so["karty"]:
                    y = dop(so["karty"][it["slug"]]["nazwa"], kluby[x]["woj"])
                kraj = (it.get("dopisek") or "").strip()
                if not y and kraj.lower() in KRAJE:
                    zagr.setdefault(x, []).append({"klub": it["nazwa"], "kraj": kraj, "typ": typ, "url": c["url"]}); continue
                if not y:
                    y = dop(it["nazwa"], kluby[x]["woj"])
                if not y:
                    raport.append(f"SO: {x} — „{it['nazwa']}” ({typ}): brak w grze / niejednoznaczne"); continue
                dowod(x, y, zr="so", typ=typ, stan="aktualna", url=c["url"], odczyt=so["odczyt"])
    karty_klubow = set(so_klub.values())

    # ——— Wikipedia ———
    tytul_klub = {v["tytul"]: n for n, v in wk["artykuly"].items()}

    def rozwiaz_tytul(t):
        if t in tytul_klub:
            return tytul_klub[t]
        if re.search(r"^(Stadion|Lista|Derby|Kibic|Ultras|Polska|Ekstraklasa|Puchar|Mistrzostwa|\d)", t):
            return None
        return dop(t)

    n_wiki = 0
    for x, v in wk["artykuly"].items():
        for sek in v["sekcje"]:
            for zd in zdania(sek["tekst"]):
                for tyt, y, typ, byla, od, do in wiki_relacje(zd, lambda t: rozwiaz_tytul(t) if rozwiaz_tytul(t) != x else None):
                    n_wiki += 1
                    if typ == "derby":
                        dowod(x, y, zr="wiki", typ="derby", stan="aktualna", url=v["url"], odczyt=wk["odczyt"], sekcja=sek["naglowek"])
                    else:
                        dowod(x, y, zr="wiki", typ=typ, stan="byla" if byla else "aktualna", od=od, do=do, url=v["url"], odczyt=wk["odczyt"], sekcja=sek["naglowek"])

    # ——— decyzja per para ———
    rel, derby, zrodla = [], [], {}
    for p, lst in sorted(ev.items()):
        a, b = p
        so_ev = [e for e in lst if e["zr"] == "so"]
        wi = [e for e in lst if e["zr"] == "wiki" and e["typ"] != "derby"]
        if any(e["zr"] == "wiki" and e["typ"] == "derby" for e in lst):
            derby.append({"a": a, "b": b, "nazwa": f"Derby {a} – {b}"})
        wpisy = []
        if so_ev:
            typy = {e["typ"] for e in so_ev}
            if "kosa" in typy and typy & {"zgoda", "uklad"}:
                raport.append(f"SPRZECZNOŚĆ kart SO: {a} – {b}: {sorted(typy)} — pominięte"); continue
            typ = "kosa" if typy == {"kosa"} else ("uklad" if "uklad" in typy else "zgoda")
            od = next((e.get("od") for e in wi if e["typ"] == typ and e.get("od") and e["stan"] == "aktualna"), None)
            wpisy.append({"typ": typ, "stan": "aktualna", **({"od": od} if od else {})})
            for e in wi:  # była relacja innego typu (np. zerwana zgoda, dziś kosa) — informacyjnie
                if e["stan"] == "byla" and e["typ"] != typ:
                    wpisy.append({"typ": e["typ"], "stan": "byla", **({"do": e["do"]} if e.get("do") else {})}); break
        elif wi:
            byle = [e for e in wi if e["stan"] == "byla"]
            akt = [e for e in wi if e["stan"] == "aktualna"]
            if byle:
                e = byle[0]
                wpisy.append({"typ": e["typ"], "stan": "byla", **({"do": e["do"]} if e.get("do") else {}), **({"od": e["od"]} if e.get("od") else {})})
            akt = [e for e in akt if not any(bb["typ"] == e["typ"] for bb in byle)]
            if akt:
                typy = {e["typ"] for e in akt}
                if "kosa" in typy and typy & {"zgoda", "uklad"}:
                    raport.append(f"SPRZECZNOŚĆ Wikipedii: {a} – {b}: {sorted(typy)} — pominięte")
                elif a in karty_klubow and b in karty_klubow and not "kosa" in typy:
                    raport.append(f"NIEPOTWIERDZONE (Wikipedia: {sorted(typy)}, obie karty SO 2026 bez tej relacji): {a} – {b}")
                else:
                    typ = "kosa" if "kosa" in typy else ("zgoda" if "zgoda" in typy else "uklad")
                    od = next((e["od"] for e in akt if e.get("od")), None)
                    wpisy.append({"typ": typ, "stan": "aktualna", **({"od": od} if od else {})})
        for w in wpisy:
            rel.append({"a": a, "b": b, **w})
        if wpisy:
            zrodla[f"{a} | {b}"] = [{k: e[k] for k in ("zr", "strona", "typ", "stan", "url", "odczyt", "od", "do", "sekcja") if e.get(k) is not None} for e in lst]

    # ——— dane gry sprzed sieci: zgody/układy niepotwierdzone przez obie karty SO 2026 → „była” ———
    jest = {para(r["a"], r["b"]) for r in rel}
    stare = {}
    for r in baza["relacje"]:
        if r["typ"] != "kosa":
            stare.setdefault(para(r["a"], r["b"]), r["typ"])
    for k, zg, _ in baza["grupy"]:
        for y in zg:
            y = re.sub(r"\s*\(.*?\)\s*$", "", y).strip()
            if y in kluby:
                stare.setdefault(para(k, y), "zgoda")
    for pz in baza["przyjaznie"]:
        stare.setdefault(para(pz["a"], pz["b"]), "zgoda")
    n_byle_so = 0
    for p, typ in sorted(stare.items()):
        a, b = p
        if p in jest or a not in karty_klubow or b not in karty_klubow:
            continue
        if kluby.get(a, {}).get("pierwsza") or kluby.get(b, {}).get("pierwsza"):
            continue
        sa = next(s for s, n in so_klub.items() if n == a); sb = next(s for s, n in so_klub.items() if n == b)
        rel.append({"a": a, "b": b, "typ": typ, "stan": "byla", "nazwa": f"{'Była zgoda' if typ == 'zgoda' else 'Były układ'} {a} – {b} (brak na kartach ekip 2026)"})
        zrodla[f"{a} | {b}"] = [{"zr": "so", "stan": "byla", "uwaga": "relacja z dotychczasowych danych gry; obie karty ekip (stan 2026) jej nie wymieniają", "url": so["karty"][s]["url"], "odczyt": so["odczyt"]} for s in (sa, sb)]
        n_byle_so += 1

    rezerwy = {n: v["pierwsza"] for n, v in kluby.items() if v.get("pierwsza") and v["pierwsza"] in kluby}
    istn_derby = {para(d["a"], d["b"]) for d in baza["derby"]}
    derby = [d for d in derby if para(d["a"], d["b"]) not in istn_derby and not any(para(r["a"], r["b"]) == para(d["a"], d["b"]) and r["typ"] != "kosa" and r["stan"] == "aktualna" for r in rel)]
    for x in zagr:
        zagr[x] = list({(z["klub"], z["typ"]): z for z in zagr[x]}.values())

    # ——— zapis ———
    def js(o):
        return json.dumps(o, ensure_ascii=False)
    linie = ["// PLIK GENEROWANY — scripts/kibice/scal.py (nie edytować ręcznie). Źródła i daty odczytu: scripts/kibice/zrodla.json.",
             f"// Karty ekip stadionowioprawcy.net (odczyt {so['odczyt']}), sekcje „Kibice” pl.wikipedia (odczyt {wk.get('odczyt')}). Tylko relacje — bez nazw grup i zdarzeń.",
             'export interface RelacjaSieci { a: string; b: string; typ: "zgoda" | "uklad" | "kosa"; stan: "aktualna" | "byla"; od?: number; do?: number; nazwa?: string }',
             "export const RELACJE_SIECI: RelacjaSieci[] = ["]
    linie += [" " + js(r) + "," for r in sorted(rel, key=lambda r: (r["a"], r["b"], r["stan"]))]
    linie += ["];", "/** Relacje z klubami spoza gry (zagraniczne) — tylko tekst informacyjny. */",
              'export const RELACJE_ZAGRANICZNE: Record<string, { klub: string; kraj?: string; typ: "zgoda" | "uklad" | "kosa" }[]> = ' + js({k: [{"klub": z["klub"], "kraj": z["kraj"], "typ": z["typ"]} for z in v] for k, v in sorted(zagr.items())}) + ";",
              "export const DERBY_SIECI: { a: string; b: string; nazwa: string }[] = [", *[" " + js(d) + "," for d in derby], "];",
              "/** Rezerwy → pierwsza drużyna (dziedziczenie relacji). */",
              "export const REZERWY_SIECI: Record<string, string> = " + js(dict(sorted(rezerwy.items()))) + ";", ""]
    st = {"aktualne": sum(r["stan"] == "aktualna" for r in rel), "byle": sum(r["stan"] == "byla" for r in rel), "zgody": sum(r["typ"] == "zgoda" and r["stan"] == "aktualna" for r in rel),
          "uklady": sum(r["typ"] == "uklad" and r["stan"] == "aktualna" for r in rel), "kosy": sum(r["typ"] == "kosa" and r["stan"] == "aktualna" for r in rel), "byle_brak_na_kartach": n_byle_so,
          "derby": len(derby), "zagraniczne": sum(len(v) for v in zagr.values()), "kart_SO_w_grze": len(karty_klubow), "linkow_wiki": n_wiki}
    print(json.dumps(st, ensure_ascii=False))
    raport += [f"NIEJEDNOZNACZNE: {x}" for x in sorted(set(dop.niejedn))]
    if sucho:
        print("\n".join(raport[:80])); return
    cel = os.path.join(GRA, "src/data/relacjeKibicowSiec.ts")
    with open(cel + ".tmp", "w", encoding="utf-8") as f:
        f.write("\n".join(linie))
    os.replace(cel + ".tmp", cel)
    zapisz_json(os.path.join(TU, "zrodla.json"), {"opis": "Źródła relacji kibicowskich w grze (src/data/relacjeKibicowSiec.ts): para → dowody (URL, data odczytu).",
                                                  "zapis": time.strftime("%Y-%m-%d"), "statystyka": st, "relacje": zrodla,
                                                  "zagraniczne": {k: [{"klub": z["klub"], "kraj": z["kraj"], "typ": z["typ"], "url": z["url"], "odczyt": so["odczyt"]} for z in v] for k, v in zagr.items()},
                                                  "derby": {f"{d['a']} | {d['b']}": [e for e in ev[para(d['a'], d['b'])] if e["typ"] == "derby"] for d in derby}})
    with open(os.path.join(D, "raport.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(raport) + "\n")
    print(f"zapisano {cel} ({len(rel)} relacji, {len(derby)} derby); raport: {os.path.join(D, 'raport.txt')} ({len(raport)} linii)")


if __name__ == "__main__":
    main()
