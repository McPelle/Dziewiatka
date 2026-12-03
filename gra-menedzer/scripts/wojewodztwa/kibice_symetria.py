#!/usr/bin/env python3
"""Etap dodatkowy „kibicesym” (po `kibice` i `kibice_so.py --scal`, przed `ts`) — porządek list zgód/kos w kibice.json:

1. nazwa klubu na liście bez roku z nazwy oficjalnej („KKS Kalisz”) → nazwa klubu w grze („KKS 1925 Kalisz”), gdy
   dokładnie jeden klub gry po usunięciu roku daje tę nazwę;
2. symetria: A ma B na liście zgód (kos), a B ma wpis w kibice.json tego województwa bez A → A dopisany do tej samej
   listy B (relacja jest wzajemna; ta sama zasada co poprawka `--napraw` weryfikatora scripts/spojnosc dla danych
   ręcznych). Wpisów ręcznych (src/data/grupyKibicow.ts) nie zmienia — mają pierwszeństwo w grze.
   Układ („uklady”) i zgoda u drugiej strony nie są dopisywane jako kosa (sprzeczność zostaje do kontroli).

  python3 scripts/wojewodztwa/kibice_symetria.py --woj wielkopolskie
"""
import argparse, glob, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, katalog_woj, log, wczytaj_json, zapisz_json

ROK = re.compile(r"\s+(19|20)\d\d(?=\s|$)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", required=True)
    a = ap.parse_args()
    d = katalog_woj(a.woj)
    kb = wczytaj_json(os.path.join(d, "kibice.json"))
    reczne = set(re.findall(r'^ "([^"]+)": \{', open(os.path.join(GRA, "src/data/grupyKibicow.ts"), encoding="utf-8").read(), re.M))
    znane = set(reczne)
    for p in glob.glob(os.path.join(os.path.dirname(d), "*", "model.json")):
        znane |= {k["nazwa"] for k in (wczytaj_json(p) or {}).get("kluby", {}).values()}
    bez_roku = {}
    for n in znane:
        if ROK.search(n):
            bez_roku.setdefault(ROK.sub("", n), set()).add(n)
    G = kb["grupy"]; zm_n = 0; zm_s = 0
    for g in G.values():
        for lista in ("zgody", "kosy", "uklady"):
            if lista in g:
                nowa = []
                for x in g[lista]:
                    if x not in znane and len(bez_roku.get(x, ())) == 1:
                        x = next(iter(bez_roku[x])); zm_n += 1
                    if x not in nowa:
                        nowa.append(x)
                g[lista] = nowa
    for r in kb.get("relacje", []):
        for s in ("a", "b"):
            if r[s] not in znane and len(bez_roku.get(r[s], ())) == 1:
                r[s] = next(iter(bez_roku[r[s]])); zm_n += 1
    for n, g in list(G.items()):
        for lista in ("zgody", "kosy"):
            for x in g.get(lista, []):
                gb = G.get(x)
                if not gb or x == n or x in reczne:
                    continue
                if n in gb.get("zgody", []) or n in gb.get("kosy", []) or n in gb.get("uklady", []):
                    continue
                gb.setdefault(lista, []).append(n); zm_s += 1
    zapisz_json(os.path.join(d, "kibice.json"), kb)
    log(f"kibice — symetria: nazwy poprawione {zm_n}, dopisane relacje zwrotne {zm_s}")


if __name__ == "__main__":
    main()
