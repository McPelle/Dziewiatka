"""Budowa danych gry z pobranego archiwum (bez sieci).

1. Szczebel każdej grupy w sezonie: Ekstraklasa 1, I liga 2, II liga 3, III liga 4, IV liga 5, a niżej kolejne
   szczeble obecne w danym województwie w danym sezonie (V liga → okręgowa → A → B → C), jak piramida gry.
2. Tożsamość drużyny między sezonami: identyfikator klubu 90minut (id_klub) — stały mimo zmian nazw.
3. Wynik sezonu (awans / spadek / utrzymanie) z porównania szczebla w sezonie następnym (fakt, nie kolor tabeli);
   ostatni sezon archiwum — rozstrzyga gra (szczebel startowy klubu). Bez danych o następnym sezonie wynik pusty.
4. Dopasowanie do klubów gry — reguły weryfikatora spójności (scripts/spojnosc/wspolne.ts: kluczDuplikatu — bez
   ogonków, form prawnych KS/LKS/GKS…, lat i nawiasów; rezerwy „II” muszą się zgadzać), w obrębie województwa;
   podzbiór słów tylko wtedy, gdy nadmiarowe słowa to miejscowość klubu gry i para jest jednoznaczna.
5. Pliki gry: src/data/archiwum/<woj>.ts (kompaktowo, dekodowane leniwie) + index.ts (rejestr), raport pokrycia.
"""
import json, os, re, unicodedata
from collections import defaultdict

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(KAT))
DANE = os.path.join(KAT, "dane")
WYJ = os.path.join(GRA, "src", "data", "archiwum")
KOLEJNOSC = ["IV", "V", "OKR", "A", "B", "C"]
CENTR = {"E": 1, "1": 2, "2": 3, "3": 4}
RANGA = {k: i for i, k in enumerate(["E", "1", "2", "3", "IV", "V", "OKR", "A", "B", "C"])}
SKROTY = set("ks lks gks mks luks gts lzs tks ts kp sks zks mlks glks gzs rks wks mgks mgts kkp ksp ss ogs gss fc sp ztw lts ms mzks pks tmp ksz aks bks cks oks skp klub sportowy pilkarski stowarzyszenie sa s-a".split())
REZ = {"ii": "ii", "2": "ii", "iii": "iii", "3": "iii", "iv": "iv"}


def bez_ogonkow(s):
    s = s.replace("ł", "l").replace("Ł", "L")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", bez_ogonkow(s).lower()).strip("-")


def tokeny(n):
    """Słowa klucza (jak kluczDuplikatu w scripts/spojnosc/wspolne.ts) + znormalizowane oznaczenie rezerw."""
    t = [w for w in slug(re.sub(r"\(.*?\)", " ", n)).split("-") if w and w not in SKROTY and not re.fullmatch(r"(18|19|20)\d\d", w)]
    return frozenset(REZ.get(w, w) for w in t)


def rezerwy(t):
    return frozenset(w for w in t if w in ("ii", "iii", "iv"))


def lev(a, b):
    if abs(len(a) - len(b)) > 2:
        return 9
    p = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        c = [i]
        for j, cb in enumerate(b, 1):
            c.append(min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (ca != cb)))
        p = c
    return p[-1]


def ocena(gra, miasto, nazwy90):
    """Podobieństwo klubu gry do drużyny 90minut (0–1)."""
    tg = tokeny(gra)
    tm = tokeny(miasto)
    best = 0.0
    for n in nazwy90:
        t9 = tokeny(n)
        if not tg or not t9 or rezerwy(tg) != rezerwy(t9):
            continue
        if tg == t9:
            return 1.0
        if tg < t9 or t9 < tg:
            mn, wi = (tg, t9) if tg < t9 else (t9, tg)
            nad = wi - mn
            if any(len(w) >= 3 for w in mn - rezerwy(mn)):
                best = max(best, 0.9 if nad <= tm else 0.7)
        elif len(tg) == len(t9) and lev(" ".join(sorted(tg)), " ".join(sorted(t9))) <= 1 and len(" ".join(tg)) >= 7:
            best = max(best, 0.8)
    return best


def wczytaj():
    sez = defaultdict(dict)  # woj → rok → dane
    for d in sorted(os.listdir(DANE)):
        p = os.path.join(DANE, d)
        if not os.path.isdir(p):
            continue
        for f in sorted(os.listdir(p)):
            if re.fullmatch(r"\d{4}\.json", f):
                x = json.load(open(os.path.join(p, f), encoding="utf-8"))
                sez[x["woj"]][x["rok"]] = x
    return sez


def buduj():
    sez = wczytaj()
    kluby_gry = json.load(open(os.path.join(DANE, "_kluby_gry.json"), encoding="utf-8"))
    lata = sorted({r for w in sez.values() for r in w})
    if not lata:
        print("Brak pobranych danych — uruchom najpierw pobieranie.")
        return
    # 1) szczebel grup
    for woj, ss in sez.items():
        for rok, d in ss.items():
            obecne = [k for k in KOLEJNOSC if any(g["kod"] == k for g in d["grupy"])]
            for g in d["grupy"]:
                g["poziom"] = CENTR[g["kod"]] if g["kod"] in CENTR else 5 + obecne.index(g["kod"])
    # 2) występy drużyn: (klucz drużyny, rok) → najlepszy wiersz (najwięcej meczów — tabela po rundzie finałowej)
    wyst = {}
    for woj, ss in sez.items():
        for rok, d in ss.items():
            for g in d["grupy"]:
                for w in g["wiersze"]:
                    kd = f"id{w['id']}" if w["id"] else f"n:{woj}:{w['nazwa']}"
                    stary = wyst.get((kd, rok))
                    if not stary or (w["m"] or 0) > (stary[2]["m"] or 0):
                        wyst[(kd, rok)] = (woj, g, w)
    # 3) wynik sezonu z szczebla w sezonie następnym
    for (kd, rok), (woj, g, w) in wyst.items():
        nast = wyst.get((kd, rok + 1))
        if nast:  # porównanie rangi rozgrywek (nie numeru szczebla — reformy, np. nowa V liga, nie są awansem/spadkiem)
            r1, r2 = RANGA[g["kod"]], RANGA[nast[1]["kod"]]
            w["wynik"] = "A" if r2 < r1 else "S" if r2 > r1 else "U"
        elif rok + 1 in lata:
            w["wynik"] = ""  # brak w archiwum następnego sezonu (liga poza zasięgiem źródła albo wycofanie)
    # 4) dopasowanie do klubów gry
    nazwy_id = defaultdict(lambda: defaultdict(set))  # woj → klucz drużyny → nazwy
    for (kd, rok), (woj, g, w) in wyst.items():
        nazwy_id[woj][kd].add(w["nazwa"])
    gra_woj = defaultdict(list)
    for k in kluby_gry:
        gra_woj[k["woj"]].append(k)
    mapa = {}  # (woj gry, nazwa gry) → [klucze drużyn]
    uzyte = set()
    niejedn = []
    for woj in sorted(set(gra_woj) | set(nazwy_id)):
        if woj == "centralne":
            continue
        kand = []
        for k in gra_woj.get(woj, []):
            if min(k["poziomy"]) <= 3:  # Ekstraklasa–II liga: historia z lig centralnych (regionalnie grają tylko ich rezerwy)
                continue
            for kd, nz in nazwy_id.get(woj, {}).items():
                o = ocena(k["nazwa"], k["miasto"], nz)
                if o >= 0.7:
                    kand.append((o, k["nazwa"], kd))
        kand.sort(key=lambda x: (-x[0], x[1], x[2]))
        ile_g = defaultdict(int); ile_d = defaultdict(int)
        for o, n, kd in kand:
            ile_g[(n, o)] += 1; ile_d[(kd, o)] += 1
        zaj_g, zaj_d = set(), set()
        for o, n, kd in kand:
            if n in zaj_g or kd in zaj_d:
                continue
            if o < 0.9 and (ile_g[(n, o)] > 1 or ile_d[(kd, o)] > 1):
                niejedn.append(f"{woj}: {n} ↔ {', '.join(sorted(nazwy_id[woj][kd]))} (ocena {o}, niejednoznaczne — pominięte)")
                continue
            mapa[(woj, n)] = [kd]
            zaj_g.add(n); zaj_d.add(kd); uzyte.add(kd)
    # drużyny tylko z lig centralnych: dokładna zgodność klucza, jednoznacznie w całej Polsce
    centr = nazwy_id.get("centralne", {})
    po_kluczu = defaultdict(list)
    for k in kluby_gry:
        po_kluczu[tokeny(k["nazwa"])].append(k)
    for kd, nz in centr.items():
        trafione = {(k["woj"], k["nazwa"]) for n in nz for k in po_kluczu.get(tokeny(n), [])}
        if len(trafione) == 1:
            kl = next(iter(trafione))
            if kd not in mapa.get(kl, []):
                mapa.setdefault(kl, []).append(kd)
    # 5) pliki gry
    os.makedirs(WYJ, exist_ok=True)
    pliki, raport = [], {"lata": lata, "woj": {}, "niejednoznaczne": niejedn}
    for woj in sorted(sez):
        ss = sez[woj]
        slownik, idx = [], {}
        def ix(kd, nazwa):
            if kd not in idx:
                idx[kd] = len(slownik)
                slownik.append(f"{kd[2:] if kd.startswith('id') else '0'}:{nazwa.replace('|', '/')}")
            return idx[kd]
        grupy, puchary = [], []
        for rok in sorted(ss, reverse=True):
            d = ss[rok]
            for g in sorted(d["grupy"], key=lambda g: (g["poziom"], g["grupa"])):
                wiersze = []
                for w in g["wiersze"]:
                    kd = f"id{w['id']}" if w["id"] else f"n:{woj}:{w['nazwa']}"
                    wyn = w.get("wynik")  # None = ostatni sezon archiwum (rozstrzyga szczebel startowy w grze)
                    f = ("a" if w["kolor"] == "#50E983" else "b" if w["kolor"] == "#FFFF99" else "") + (wyn if wyn is not None else "?")
                    wiersze.append(".".join(str(x) for x in [format(ix(kd, w["nazwa"]), "x"), w["m"] if w["m"] is not None else "", w["pkt"] if w["pkt"] is not None else "",
                                                               w["bz"] if w["bz"] is not None else "", w["bs"] if w["bs"] is not None else "", f]))
                grupy.append([rok, g["poziom"], g["kod"], g["liga"], g["grupa"], g["id"], ";".join(wiersze)])
            p = d.get("puchar")
            if p and p.get("zwyciezca"):
                puchary.append([rok, p["zwyciezca"], p.get("finalista", ""), p.get("wynik", ""), p["id"]])
        m = {}
        for (wg, n), kds in sorted(mapa.items()):
            for kd in kds:
                if kd in idx:
                    m.setdefault(n if woj != "centralne" else f"{wg}|{n}", []).append(idx[kd])
        stala = "A_" + slug(woj).replace("-", "_").upper()
        tresc = (f"// WYGENEROWANE przez scripts/archiwum/pobierz.py — nie edytuj ręcznie. Źródło: 90minut.pl (publiczne tabele końcowe),\n"
                 f"// sezony {min(ss)}/{(min(ss) + 1) % 100:02d}–{max(ss)}/{(max(ss) + 1) % 100:02d}. Format: src/data/archiwum/index.ts (dekodowanie leniwe).\n"
                 f"export const {stala} = {json.dumps({'woj': woj, 'k': '|'.join(slownik), 'g': grupy, 'm': m, 'p': puchary}, ensure_ascii=False, separators=(',', ':'))};\n")
        open(os.path.join(WYJ, f"{slug(woj)}.ts"), "w", encoding="utf-8").write(tresc)
        pliki.append((slug(woj), stala))
        # raport pokrycia
        gw = [k for k in gra_woj.get(woj, [])] if woj != "centralne" else []
        dop = sum(1 for k in gw if (woj, k["nazwa"]) in mapa)
        rr = {"pliku_kB": round(len(tresc.encode()) / 1024, 1), "sezony": {}, "kluby_gry": len(gw), "dopasowane": dop,
              "niedopasowane": sorted(k["nazwa"] for k in gw if (woj, k["nazwa"]) not in mapa)}
        for rok in sorted(ss):
            d = ss[rok]
            po = defaultdict(int)
            for g in d["grupy"]:
                po[f"{g['poziom']}:{g['liga']}"] += 1
            rr["sezony"][rok] = {"grupy": dict(sorted(po.items())), "druzyn": sum(len(g["wiersze"]) for g in d["grupy"]),
                                 "puchar": (d.get("puchar") or {}).get("zwyciezca"), "braki": d["braki"]}
        raport["woj"][woj] = rr
    idx_ts = ["// WYGENEROWANE przez scripts/archiwum/pobierz.py — rejestr plików archiwum (kolejność: województwa, centralne).",
              *[f'import {{ {st} }} from "./{sl}";' for sl, st in pliki],
              f"export const PLIKI_ARCHIWUM = [{', '.join(st for _, st in pliki)}];",
              f"export const LATA_ARCHIWUM: number[] = {json.dumps(lata)};", ""]
    open(os.path.join(WYJ, "pliki.ts"), "w", encoding="utf-8").write("\n".join(idx_ts))
    json.dump(raport, open(os.path.join(DANE, "raport.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # raport tekstowy
    L = [f"ARCHIWUM SEZONÓW — raport pokrycia (źródło: 90minut.pl; sezony {lata[0]}/{(lata[0] + 1) % 100:02d}–{lata[-1]}/{(lata[-1] + 1) % 100:02d})", ""]
    razem = 0
    for woj, rr in raport["woj"].items():
        razem += rr["pliku_kB"]
        L.append(f"== {woj}: {rr['pliku_kB']} kB" + (f"; kluby gry dopasowane {rr['dopasowane']}/{rr['kluby_gry']}" if rr["kluby_gry"] else ""))
        for rok, x in rr["sezony"].items():
            gr = ", ".join(f"{k.split(':', 1)[1]} ×{v}" for k, v in x["grupy"].items())
            L.append(f"   {rok}/{(int(rok) + 1) % 100:02d}: {x['druzyn']:4d} drużyn — {gr or 'BRAK DANYCH'}" + (f" | PP ZPN: {x['puchar']}" if x["puchar"] else (" | PP ZPN: brak" if woj != "centralne" else "")) + (f" | braki: {len(x['braki'])}" if x["braki"] else ""))
        if rr["niedopasowane"]:
            L.append(f"   niedopasowane kluby gry ({len(rr['niedopasowane'])}): " + ", ".join(rr["niedopasowane"][:80]) + (" …" if len(rr["niedopasowane"]) > 80 else ""))
    L.append(f"\nRazem: {round(razem)} kB danych gry. Niejednoznaczne pary pominięte: {len(niejedn)}")
    L += ["  " + x for x in niejedn[:200]]
    open(os.path.join(DANE, "raport.txt"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("\n".join(L[:3]) + f"\n… raport: {os.path.join(DANE, 'raport.txt')} ({round(razem)} kB danych gry)")


if __name__ == "__main__":
    buduj()
