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
- zgoda/układ/kosa z danych gry, gdy OBA kluby mają prowadzoną kartę ekipy SO i żadna jej nie wymienia → „była” (nieaktualna
  w 2026; kosy od łatki 1.10 — wcześniej reguła obejmowała tylko zgody i układy),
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
ALIAS_SO = {"GKS Jastrzębie": "GKS 62 Jastrzębie", "Resovia Rzeszów": "Resovia", "AZS Podlasie Biała Podlaska": "Podlasie Biała Podlaska", "Dolcan Ząbki": "Ząbkovia Ząbki",
            "Dyskobolia Grodzisk Wielkopolski": "Nasza Dyskobolia Grodzisk Wielkopolski", "RKS Radomski": "RKS Radomsko", "Grys Słupsk": "Gryf Słupsk", "Beskid Anrychów": "Beskid Andrychów", "Mławska Wiara": "Mławianka Mława"}
ZAGRANICZNE_ZNANE = {"FC VSS Košice": "Słowacja", "Banik Ostrawa": "Czechy", "Banik Ostrava": "Czechy", "1. FC Magdeburg": "Niemcy", "Atletico Madryt": "Hiszpania", "CSKA Moskwa": "Rosja", "Energie Cottbus": "Niemcy",
                     "Feyenoord Rotterdam": "Holandia", "Hajduk Split": "Chorwacja", "Inter Mediolan": "Włochy", "Inter Mediolan - Curva Nord Milano": "Włochy", "Lazio Rzym": "Włochy",
                     "Ligallo Fondo Norte": "Hiszpania", "Ligallo Fondo Norte - Real Saragossa": "Hiszpania", "SFC Opava": "Czechy", "Slovan Bratysława": "Słowacja",
                     "Videoton Szekesfehervar": "Węgry", "NK Osijek": "Chorwacja", "Pelister Bitola": "Macedonia", "BATE Borysów": "Białoruś", "Spartak Trnava": "Słowacja", "Inter Mediolan – Curva Nord Milano": "Włochy", "BFC Dynamo": "Niemcy", "Ferencváros": "Węgry", "FK Voždovac Belgrad": "Serbia", "Sporting Charleroi": "Belgia", "FC Sopron": "Węgry", "ADO Den Haag": "Holandia"}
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
BYLA = re.compile(r"zerwa|była\b|były\b|była zgod|dawn|wcześniej|niegdyś|w przeszłości|rozpad|zakończ|przestał|wygasł|historyczn|w tym czasie|w tamtym okresie|utrzymywali", re.I)
NIE_RELACJA = re.compile(r"drugiego wyboru|z herbami|herb\w* zaprzyjaźn", re.I)  # zdania, które nie opisują relacji kibiców


def zdania(tekst):
    t = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", tekst, flags=re.S)
    t = re.sub(r"\{\{[^{}]*\}\}", "", t)
    while True:  # [[Plik:…|podpis z [[linkami]]]] — usuwane z zagnieżdżeniami (podpisy obrazków to nie relacje)
        m = re.search(r"\[\[(?:Plik|File|Grafika|Image|Kategoria):", t)
        if not m:
            break
        i, gl = m.start(), 0
        while i < len(t):
            if t.startswith("[[", i): gl += 1; i += 2; continue
            if t.startswith("]]", i):
                gl -= 1; i += 2
                if gl == 0: break
                continue
            i += 1
        t = t[:m.start()] + t[i:]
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
    if not kluczowe or NIE_RELACJA.search(zd):
        return out
    # podział na człony: „…zgodę z A i B, a kosę z C” — typ = ostatnie słowo kluczowe przed linkiem (albo pierwsze po nim)
    for poz, tyt in linki:
        przed = [t for p, t in kluczowe if p < poz]
        po = [(p, t) for p, t in kluczowe if p > poz and p - poz < 80]
        if not przed and not po:
            continue  # słowo kluczowe daleko za linkiem — inny człon zdania
        typ = przed[-1] if przed else po[0][1]
        if typ == "derby" and re.search(r"fuzj|połącz", zd, re.I):
            continue  # „ostatnie derby … przed fuzją z [[X]]” — link do klubu z fuzji, nie rywala
        y = rozwiaz(tyt)
        if not y:
            continue
        # słowo „była/zerwana” w tym samym członie (między poprzednim słowem kluczowym a linkiem lub tuż po nim)
        start = max([p for p, _ in kluczowe if p < poz] or [0])
        czlon = zd[max(0, start - 40):poz + 80]
        byla = bool(BYLA.search(czlon)) and not re.search(r"\bdo dziś|\bnadal|\bwciąż|\bobecnie|\btrwa(?!jąc)", czlon, re.I)
        od = re.search(r"\bod\s+(?:roku\s+)?((?:19|20)\d\d)", czlon)
        do = re.search(r"(?:zerwan\w*|zakończ\w*|rozpad\w*|koniec|\bdo)\s+(?:w\s+)?(?:roku\s+)?((?:19|20)\d\d)", czlon)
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
        x = dop(ALIAS_SO.get(c["nazwa"], c["nazwa"]))
        if x:
            so_klub[sl] = x
        else:
            raport.append(f"SO: karta „{c['nazwa']}” ({c['url']}) — klubu nie ma w grze (żużel/inna dyscyplina albo spoza lig gry)")
    for sl, c in so["karty"].items():
        x = so_klub.get(sl)
        if not x:
            continue
        for pole, typ in (("zgody", "zgoda"), ("uklady", "uklad"), ("kosy", "kosa"), ("byle_zgody", "zgoda"), ("byle_uklady", "uklad"), ("byle_kosy", "kosa")):
            stan = "byla" if pole.startswith("byle") else "aktualna"
            for it in c.get(pole, []):
                if re.match(r"(Fan ?Club|Fanklub)\b", it["nazwa"], re.I) or (re.match(r"FC\b", it["nazwa"]) and not it.get("slug")):
                    continue  # fankluby innego klubu na karcie — to nie relacja między klubami
                it = {**it, "nazwa": ALIAS_SO.get(it["nazwa"], it["nazwa"])}
                kn = re.match(r"(.*?)\s*\(([^)]*)\)\s*$", it["nazwa"])
                if kn and kn.group(2).lower() in KRAJE:  # „BFC Dynamo (Niemcy)” z dopiskiem daty
                    it = {**it, "nazwa": kn.group(1), "dopisek": kn.group(2)}
                y = so_klub.get(it["slug"]) if it.get("slug") else None
                if not y and it.get("slug") and it["slug"] in so["karty"]:
                    nk = so["karty"][it["slug"]]["nazwa"]
                    y = dop(ALIAS_SO.get(nk, nk), kluby[x]["woj"])
                kraj = (it.get("dopisek") or "").strip()
                if not y and kraj.lower() not in KRAJE and it["nazwa"] in ZAGRANICZNE_ZNANE:
                    kraj = ZAGRANICZNE_ZNANE[it["nazwa"]]
                if not y and kraj.lower() in KRAJE and stan == "aktualna":
                    zagr.setdefault(x, []).append({"klub": it["nazwa"], "kraj": kraj, "typ": typ, "url": c["url"]}); continue
                if not y:
                    y = dop(it["nazwa"], kluby[x]["woj"])
                if not y:
                    raport.append(f"SO: {x} — „{it['nazwa']}” ({typ}): brak w grze / niejednoznaczne"); continue
                dowod(x, y, zr="so", typ=typ, stan=stan, url=c["url"], odczyt=so["odczyt"], od=it.get("od"), do=it.get("do"), uwaga=it.get("dopisek"))
    karty_klubow = set(so_klub.values())

    # ——— wiadomości o zmianach relacji (wiadomosci.json: ręcznie przepisane pary z tytułów/leadów, z URL i datą) ———
    wiad = json.load(open(os.path.join(TU, "wiadomosci.json"), encoding="utf-8")) if os.path.exists(os.path.join(TU, "wiadomosci.json")) else {"zdarzenia": []}
    koniec_zagr = set()
    for z in wiad["zdarzenia"]:
        a = dop(ALIAS_SO.get(z["a"], z["a"])); b = dop(ALIAS_SO.get(z["b"], z["b"]), kluby[a]["woj"] if a else None)
        if a and not b and z["zdarzenie"] == "koniec":
            koniec_zagr.add((a, z["b"])); continue
        if not a or not b:
            raport.append(f"WIADOMOŚĆ: {z['a']} – {z['b']}: klubu nie ma w grze ({z['url']})"); continue
        dowod(a, b, zr="news", typ=z["typ"], stan="byla" if z["zdarzenie"] == "koniec" else "aktualna", data=z["data"],
              **({"do": z["rok"]} if z["zdarzenie"] == "koniec" else {"od": z["rok"]}), url=z["url"], odczyt=wiad.get("odczyt"))
    for x in list(zagr):
        zagr[x] = [q for q in zagr[x] if (x, q["klub"]) not in koniec_zagr]

    # ——— Wikipedia ———
    tytul_klub = {v["tytul"]: n for n, v in wk["artykuly"].items()}

    def rozwiaz_tytul(t):
        if t in tytul_klub:
            return tytul_klub[t]
        if re.search(r"^(Stadion|Lista|Derby|Kibic|Ultras|Polska|Ekstraklasa|Puchar|Mistrzostwa|Powiat|Gmina|Województwo|\d)", t):
            return None
        y = dop(t)
        # link do miejscowości („[[Głogówek]]”, „[[Racławice Śląskie]]”) to nie klub: wymagamy nazwy klubu, nie samego miasta
        if y and t not in kluby and "piłka nożna" not in t and (len(t.split()) < 2 or t == kluby[y].get("miasto") or t.lower() in kluby[y].get("miasto", "").lower()):
            return None
        return y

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

    # ——— uzupełnienie: derby zweryfikowane ręcznie (wiki_uzupelnienie.json, z URL i datą odczytu) ———
    pu = os.path.join(TU, "wiki_uzupelnienie.json")
    if os.path.exists(pu):
        uz = json.load(open(pu, encoding="utf-8"))
        for d in uz.get("derby", []):
            a, b = dop(d["a"]), dop(d["b"])
            if a and b:
                dowod(a, b, zr="wiki", typ="derby", stan="aktualna", url=d["url"], odczyt=uz["odczyt"], sekcja=d.get("sekcja"))
            else:
                raport.append(f"UZUPEŁNIENIE: {d['a']} – {d['b']}: klubu nie ma w grze")

    # ——— decyzja per para ———
    rel, derby, zrodla = [], [], {}
    for p, lst in sorted(ev.items()):
        a, b = p
        so_ev = [e for e in lst if e["zr"] == "so" and e["stan"] == "aktualna"]
        so_byle = [e for e in lst if e["zr"] == "so" and e["stan"] == "byla"]
        wi = [e for e in lst if e["zr"] == "wiki" and e["typ"] != "derby"]
        nw = sorted([e for e in lst if e["zr"] == "news"], key=lambda e: e["data"])
        ost = nw[-1] if nw else None
        if ost and ost["stan"] == "byla" and ost["data"] >= "2025-01-01":  # świeże zerwanie — karta mogła nie zdążyć
            so_ev = [e for e in so_ev if e["typ"] != ost["typ"]]
            so_byle = so_byle + [ost]
        if ost and not so_ev and not so_byle:  # bez karty: najnowsza wiadomość rozstrzyga (przed Wikipedią)
            if ost["stan"] == "byla":
                so_byle = [ost]
            elif not (a in karty_klubow and b in karty_klubow):
                so_ev = [ost]
            else:
                raport.append(f"NIEPOTWIERDZONE (wiadomość {ost['data']}: {ost['typ']}, obie karty SO 2026 bez tej relacji): {a} – {b}")
        if any(e["zr"] == "wiki" and e["typ"] == "derby" for e in lst):
            derby.append({"a": a, "b": b, "nazwa": f"Derby {a} – {b}"})
        wpisy = []
        if so_ev:
            typy = {e["typ"] for e in so_ev}
            if "kosa" in typy and typy & {"zgoda", "uklad"}:
                raport.append(f"SPRZECZNOŚĆ kart SO: {a} – {b}: {sorted(typy)} — pominięte"); continue
            typ = "kosa" if typy == {"kosa"} else ("uklad" if "uklad" in typy else "zgoda")
            od = next((e.get("od") for e in so_ev if e["typ"] == typ and e.get("od")), None) or next((e["od"] for e in reversed(nw) if e["stan"] == "aktualna" and e["typ"] == typ), None) or next((e.get("od") for e in wi if e["typ"] == typ and e.get("od") and e["stan"] == "aktualna"), None)
            wpisy.append({"typ": typ, "stan": "aktualna", **({"od": od} if od else {})})
            for e in so_byle + [e for e in reversed(nw) if e["stan"] == "byla"] + wi:  # była relacja innego typu (np. zerwana zgoda, dziś kosa) — informacyjnie
                if e["stan"] == "byla" and e["typ"] != typ:
                    wpisy.append({"typ": e["typ"], "stan": "byla", **({"do": e["do"]} if e.get("do") else {})}); break
        elif so_byle:  # karta SO: „Byłe zgody/układy” (z datą końca) — ważniejsze niż Wikipedia
            e = next((x for x in so_byle if x.get("do")), so_byle[0])
            wpisy.append({"typ": e["typ"], "stan": "byla", **({"do": e["do"]} if e.get("do") else {})})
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
            zrodla[f"{a} | {b}"] = [{k: e[k] for k in ("zr", "strona", "typ", "stan", "url", "odczyt", "od", "do", "sekcja", "uwaga", "data") if e.get(k) is not None} for e in lst]

    # ——— rok „od” z drugiego źródła (dane/daty_od.json): tylko istniejące relacje bez roku ———
    dat = json.load(open(os.path.join(TU, "dane", "daty_od.json"), encoding="utf-8"))
    for d in dat["relacje"]:
        r = next((x for x in rel if {x["a"], x["b"]} == {d["a"], d["b"]} and x["typ"] == d["typ"]), None)
        if r and "od" not in r:
            r["od"] = d["od"]
            zrodla.setdefault(f"{r['a']} | {r['b']}", []).append({"zr": "stylkibica", "typ": d["typ"], "stan": r["stan"], "url": dat["url"], "odczyt": dat["odczyt"], "od": d["od"]})
        elif not r and d.get("nowa") and not any({x["a"], x["b"]} == {d["a"], d["b"]} and x["stan"] == "aktualna" for x in rel):  # para dodana decyzją prowadzącego
            a, b = sorted((d["a"], d["b"]))
            rel.append({"a": a, "b": b, "typ": d["typ"], "stan": "aktualna", "od": d["od"]})
            zrodla.setdefault(f"{a} | {b}", []).append({"zr": "stylkibica", "typ": d["typ"], "stan": "aktualna", "url": dat["url"], "odczyt": dat["odczyt"], "od": d["od"]})
        elif not r:
            raport.append(f"DATA OD bez relacji w grze: {d['a']} – {d['b']} ({d['typ']}, {d['od']})")

    # ——— dane gry sprzed sieci: zgody/układy/kosy niepotwierdzone przez obie karty SO 2026 → „była” ———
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
    # łatka 1.10: ta sama reguła dla KOS (wcześniej tylko zgody/układy) — stare kosy (m.in. hurtowy import list „kos”
    # z 2026-11-28), których nie wymienia żadna z dwóch prowadzonych kart 2026, zawyżały liczbę kos (1682 przy 210 zgodach)
    for r in baza["relacje"]:
        if r["typ"] == "kosa":
            stare.setdefault(para(r["a"], r["b"]), "kosa")
    for k, _, ko in baza["grupy"]:
        for y in ko:
            y = re.sub(r"\s*\(.*?\)\s*$", "", y).strip()
            if y in kluby:
                stare.setdefault(para(k, y), "kosa")
    n_byle_so = 0
    for p, typ in sorted(stare.items()):
        a, b = p
        if p in jest or a not in karty_klubow or b not in karty_klubow:
            continue
        if kluby.get(a, {}).get("pierwsza") or kluby.get(b, {}).get("pierwsza"):
            continue
        if baza.get("afiliacje", {}).get(a) == b or baza.get("afiliacje", {}).get(b) == a:
            continue  # patronat kibicowski (mniejszy klub „trzyma” z większym) — nie jest zgodą na karcie, zostaje
        if not all(any(so["karty"][s].get(f) for f in ("zgody", "uklady")) and len(so["karty"][s].get("kosy", [])) >= 2 for s, n in so_klub.items() if n in (a, b)):
            continue  # karta bez żadnej zgody/układu — nieprowadzona, brak wpisu niczego nie dowodzi
        sa = next(s for s, n in so_klub.items() if n == a); sb = next(s for s, n in so_klub.items() if n == b)
        rel.append({"a": a, "b": b, "typ": typ, "stan": "byla", "niepotwierdzona": True})
        zrodla[f"{a} | {b}"] = [{"zr": "so", "stan": "byla", "uwaga": "relacja z dotychczasowych danych gry; obie karty ekip (stan 2026) jej nie wymieniają", "url": so["karty"][s]["url"], "odczyt": so["odczyt"]} for s in (sa, sb)]
        n_byle_so += 1

    # ——— nazwy w dotychczasowych danych relacji, których nie ma w grze → nazwa klubu gry albo klub zagraniczny ———
    aliasy = {}
    partner = {}
    for r in baza["relacje"] + baza["przyjaznie"] + baza["derby"]:
        partner.setdefault(r["a"], []).append((r["b"], r.get("typ", "zgoda"))); partner.setdefault(r["b"], []).append((r["a"], r.get("typ", "zgoda")))
    for k, zg, ko in baza["grupy"]:
        for y in zg: partner.setdefault(y, []).append((k, "zgoda"))
        for y in ko: partner.setdefault(y, []).append((k, "kosa"))
    for n, lst in sorted(partner.items()):
        if n in kluby:
            continue
        czyste = re.sub(r"\s*\(.*?\)\s*$", "", re.sub(r"\s*\((?:układ|zgoda|kosa)\)\s*$", "", n)).strip()
        czyste = ALIAS_SO.get(czyste, czyste)
        if czyste in kluby:
            aliasy[n] = czyste; continue
        typ_z = re.search(r"\((układ|zgoda|kosa)\)\s*$", n)
        kraj = ZAGRANICZNE_ZNANE.get(czyste) or (None if not re.search(r"[žčřšěůőűüöäßñçãéáíú]|^(FC|FK|SK|AC|NK|HNK|KF|SC|AS|SV|VfB|VfL|TSV|BSC|MFK|FC|ŠK|AFC|CF)\s|\s(FC|SK|BC)$", czyste) else "?")
        if kraj and (czyste in ZAGRANICZNE_ZNANE or not re.search(r"[ąćęłńśźż]", czyste.lower())):
            aliasy[n] = ""
            for (y, typ) in lst:
                if y in kluby:
                    zagr.setdefault(y, []).append({"klub": czyste, "kraj": None if kraj == "?" else kraj, "typ": ("uklad" if typ_z and typ_z.group(1) == "układ" else typ) if typ in ("zgoda", "uklad", "kosa") else "zgoda", "url": "dotychczasowe dane gry (relacjeKibicow.ts/grupyKibicow.ts)"})
            continue
        woj = next((kluby[y]["woj"] for y, _ in lst if y in kluby), None)
        y = czyste if czyste in kluby else dop(czyste, woj)
        if y and y != n:
            aliasy[n] = y
        else:
            raport.append(f"NAZWA SPOZA GRY w dotychczasowych danych: {n} (powiązania: {', '.join(sorted({x for x, _ in lst}))[:120]})")

    rezerwy = {n: v["pierwsza"] for n, v in kluby.items() if v.get("pierwsza") and v["pierwsza"] in kluby}
    istn_derby = {para(d["a"], d["b"]) for d in baza["derby"]}
    derby = [d for d in derby if para(d["a"], d["b"]) not in istn_derby and not any(para(r["a"], r["b"]) == para(d["a"], d["b"]) and r["typ"] != "kosa" and r["stan"] == "aktualna" for r in rel)]
    def klucz_zagr(n):
        n = re.split(r"\s[–-]\s", n)[0]
        return " ".join(w for w in norm(n).split() if w not in {"1", "fc", "fk", "sc", "afc"})
    for x in zagr:  # pierwszy wpis (karta SO 2026) wygrywa; kraj uzupełniany z innych wpisów
        un = {}
        for z in zagr[x]:
            k = klucz_zagr(z["klub"])
            if k not in un:
                un[k] = dict(z)
            elif not un[k].get("kraj") and z.get("kraj"):
                un[k]["kraj"] = z["kraj"]
        zagr[x] = list(un.values())
    st_alias = len(aliasy)

    # ——— zapis ———
    def js(o):
        return json.dumps(o, ensure_ascii=False)
    linie = ["// PLIK GENEROWANY — scripts/kibice/scal.py (nie edytować ręcznie). Źródła i daty odczytu: scripts/kibice/zrodla.json.",
             f"// Karty ekip stadionowioprawcy.net (odczyt {so['odczyt']}), sekcje „Kibice” pl.wikipedia (odczyt {wk.get('odczyt')}). Tylko relacje — bez nazw grup i zdarzeń.",
             'export interface RelacjaSieci { a: string; b: string; typ: "zgoda" | "uklad" | "kosa"; stan: "aktualna" | "byla"; od?: number; do?: number; nazwa?: string; /** zgoda z dawnych danych gry, której nie wymienia żadna z kart ekip 2026 */ niepotwierdzona?: boolean }',
             "export const RELACJE_SIECI: RelacjaSieci[] = ["]
    linie += [" " + js(r) + "," for r in sorted(rel, key=lambda r: (r["a"], r["b"], r["stan"]))]
    linie += ["];", "/** Relacje z klubami spoza gry (zagraniczne) — tylko tekst informacyjny. */",
              'export const RELACJE_ZAGRANICZNE: Record<string, { klub: string; kraj?: string; typ: "zgoda" | "uklad" | "kosa" }[]> = ' + js({k: [{"klub": z["klub"], "kraj": z["kraj"], "typ": z["typ"]} for z in v] for k, v in sorted(zagr.items())}).replace('"kraj": null, ', "") + ";",
              "export const DERBY_SIECI: { a: string; b: string; nazwa: string }[] = [", *[" " + js(d) + "," for d in derby], "];",
              "/** Rezerwy → pierwsza drużyna (dziedziczenie relacji). */",
              "export const REZERWY_SIECI: Record<string, string> = " + js(dict(sorted(rezerwy.items()))) + ";",
              '/** Nazwa w danych relacji → nazwa klubu w grze ("" = klub zagraniczny, para przeniesiona do RELACJE_ZAGRANICZNE). */',
              "export const ALIASY_SIECI: Record<string, string> = " + js(dict(sorted(aliasy.items()))) + ";", ""]
    st = {"aktualne": sum(r["stan"] == "aktualna" for r in rel), "byle": sum(r["stan"] == "byla" for r in rel), "zgody": sum(r["typ"] == "zgoda" and r["stan"] == "aktualna" for r in rel),
          "uklady": sum(r["typ"] == "uklad" and r["stan"] == "aktualna" for r in rel), "kosy": sum(r["typ"] == "kosa" and r["stan"] == "aktualna" for r in rel), "byle_brak_na_kartach": n_byle_so,
          "derby": len(derby), "zagraniczne": sum(len(v) for v in zagr.values()), "aliasy_nazw": len(aliasy), "kart_SO_w_grze": len(karty_klubow), "linkow_wiki": n_wiki}
    print(json.dumps(st, ensure_ascii=False))
    raport += [f"NIEJEDNOZNACZNE: {x}" for x in sorted(set(dop.niejedn))]
    if sucho:
        print("\n".join(raport))
        for r in rel:
            if r.get("niepotwierdzona"): print("BYŁA-BRAK:", r["a"], "–", r["b"], r["typ"])
        return
    cel = os.path.join(GRA, "src/data/relacjeKibicowSiec.ts")
    with open(cel + ".tmp", "w", encoding="utf-8") as f:
        f.write("\n".join(linie))
    os.replace(cel + ".tmp", cel)
    zapisz_json(os.path.join(TU, "zrodla.json"), {"opis": "Źródła relacji kibicowskich w grze (src/data/relacjeKibicowSiec.ts): para → dowody (URL, data odczytu).",
                                                  "zapis": time.strftime("%Y-%m-%d"), "statystyka": st, "relacje": zrodla,
                                                  "aliasy": aliasy, "zagraniczne": {k: [{"klub": z["klub"], "kraj": z["kraj"], "typ": z["typ"], "url": z["url"], "odczyt": so["odczyt"]} for z in v] for k, v in zagr.items()},
                                                  "derby": {f"{d['a']} | {d['b']}": [e for e in ev[para(d['a'], d['b'])] if e["typ"] == "derby"] for d in derby}})
    with open(os.path.join(D, "raport.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(raport) + "\n")
    print(f"zapisano {cel} ({len(rel)} relacji, {len(derby)} derby); raport: {os.path.join(D, 'raport.txt')} ({len(raport)} linii)")


if __name__ == "__main__":
    main()
