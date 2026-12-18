"""P12: dopisanie nowych herbów obcych klubów do src/data/herbyObce.ts BEZ przebudowy całości (pamięć .dane z P4 nie jest pełna —
buduj.py zgubiłby herby). Istniejące wpisy zostają; nowe: plik PNG (wytnij.przetworz — bez tła, bez dziur, test strażnika herb-tlo),
nazwa → klucz, źródło + licencja w dane/zrodla.json (nigdy w UI), nazwa znika z dane/niedopasowane.json.

  python3 -I scripts/paczka-p12/dopisz_herby_obce.py KANDYDACI.json [--odrzuc nazwa1|nazwa2] [--sucho] [--fair-use --prefiks p14]

P14: --fair-use dopuszcza pliki „Fair use” z en.wikipedia (za zgodą gracza; patrz pobierz_kandydatow.py), --prefiks nadaje
nowym plikom/kluczom własny przedrostek (np. p14 → obcy-p14-…), żeby paczki dało się rozróżnić w testerach.

Tylko pozycje z polem "cache" (pobrane przez pobierz_kandydatow.py) i wolną licencją. Nazwa, która ma już herb, jest pomijana.
Wynik każdej pozycji zapisywany w KANDYDACI.json (pole "wynik": klucz / powód odrzucenia).
"""
import gzip, json, os, re, sys
KAT = os.path.dirname(os.path.abspath(__file__))
HO = os.path.join(KAT, "../herby-obce")
sys.path.insert(0, HO); sys.path.insert(0, KAT)
from siec import _klucz  # noqa: E402
from wytnij import przetworz, slug, zapisz_png, WYJ  # noqa: E402
from pobierz_kandydatow import dopuszczony  # noqa: E402

GRA = os.path.abspath(os.path.join(KAT, "../.."))
TS = os.path.join(GRA, "src/data/herbyObce.ts")
ZR = os.path.join(HO, "dane/zrodla.json"); NIE = os.path.join(HO, "dane/niedopasowane.json")


def czytaj_ts():
    t = open(TS).read()
    glowa = t[:t.index("export const HERBY_OBCE")]
    sek = lambda nazwa: t[t.index(f"export const {nazwa}"):].split("\n};", 1)[0]
    herby = dict(re.findall(r'^  "([^"]+)": require\("\.\./\.\./assets/herby/obce/([^"]+)\.png"\)', sek("HERBY_OBCE"), re.M))
    nazwy = {json.loads(a): json.loads(b) for a, b in re.findall(r'^  ("(?:[^"\\]|\\.)*"): ("[^"]+"),$', sek("HERB_OBCE_NAZWY:"), re.M)}
    nk = {json.loads(a): json.loads(b) for a, b in re.findall(r'^  ("(?:[^"\\]|\\.)*"): (\{.*\}),$', sek("HERB_OBCE_NAZWY_KRAJ"), re.M)}
    return glowa, herby, nazwy, nk


def pisz_ts(glowa, herby, nazwy, nk):
    w = [glowa.rstrip("\n"), "", "export const HERBY_OBCE: Record<string, ImageSourcePropType> = {"]
    for kl in sorted(herby):
        w.append(f'  {json.dumps(kl)}: require("../../assets/herby/obce/{herby[kl]}.png"),')
    w += ["};", "", "/** Nazwa klubu (jak w danych gry albo etykieta klubu) → klucz w HERBY_OBCE. */", "export const HERB_OBCE_NAZWY: Record<string, string> = {"]
    for n in sorted(nazwy):
        w.append(f"  {json.dumps(n, ensure_ascii=False)}: {json.dumps(nazwy[n])},")
    w.append("};")
    w += ["", "/** Nazwa używana w danych gry przez kluby z RÓŻNYCH krajów → kod kraju klubu (jak w danych: FIFA/ISO/nazwa) → klucz.",
          " *  Herb tylko, gdy znany jest kraj klubu (np. klubKraj w kadrach reprezentacji). */",
          "export const HERB_OBCE_NAZWY_KRAJ: Record<string, Record<string, string>> = {"]
    for n in sorted(nk):
        w.append(f"  {json.dumps(n, ensure_ascii=False)}: {json.dumps(nk[n], ensure_ascii=False)},")
    w.append("};")
    tmp = TS + ".tmp"; open(tmp, "w").write("\n".join(w) + "\n"); os.replace(tmp, TS)


def main():
    P = sys.argv[1]; K = json.load(open(P)); sucho = "--sucho" in sys.argv
    pref = sys.argv[sys.argv.index("--prefiks") + 1] if "--prefiks" in sys.argv else "p12"
    odrz = set(sys.argv[sys.argv.index("--odrzuc") + 1].split("|")) if "--odrzuc" in sys.argv else set()
    glowa, herby, nazwy, nk = czytaj_ts()
    Z = json.load(open(ZR)); N = json.load(open(NIE))
    po_pliku = {}  # ten sam plik dla kilku nazw → jeden herb
    nowe = 0
    for n, v in K.items():
        if n in odrz:
            v["wynik"] = "odrzucony przy przeglądzie"; continue
        if not v.get("cache") or not dopuszczony(v):
            continue
        if n in nazwy or n in nk:
            v["wynik"] = "ma już herb"; continue
        kl = po_pliku.get((v["wiki"], v["plik"]))
        if not kl:
            b = gzip.open(_klucz(v["cache"])).read()
            im, jak = przetworz(b, b"<svg" in b[:2000])
            if im is None:
                v["wynik"] = "odrzucony: " + jak; continue
            s = pref + "-" + slug(v["plik"])
            kl = "obcy-" + s
            if not sucho:
                zapisz_png(im, os.path.join(WYJ, s + ".png"))
            herby[kl] = s; po_pliku[(v["wiki"], v["plik"])] = kl
            Z[kl] = {"plik": v["plik"], "wiki": v["wiki"], "opis": v.get("opis"), "licencja": v.get("licencja"), "nonfree": bool(v.get("nonfree")),
                     "artykuly": [], "q": [v["q"]] if v.get("q") else [], "nazwy": [], "zrodlo_p12": v.get("zr")}
        Z[kl]["nazwy"].append(n); nazwy[n] = kl; N.pop(n, None); v["wynik"] = kl; nowe += 1
    if not sucho:
        pisz_ts(glowa, herby, nazwy, nk)
        json.dump(dict(sorted(Z.items())), open(ZR, "w"), ensure_ascii=False, indent=0)
        json.dump(dict(sorted(N.items())), open(NIE, "w"), ensure_ascii=False, indent=0)
    json.dump(K, open(P, "w"), ensure_ascii=False, indent=1)
    print(f"nowych nazw z herbem: {nowe}, nowych plików: {len(po_pliku)}, herbów razem: {len(herby)}")


if __name__ == "__main__":
    main()
