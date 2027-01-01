#!/usr/bin/env python3
"""2.4.0 (SK1): nakłada poprawki strojów kadr A ze zdjęć (poprawki_strojow.json) i usuwa z gotowych danych kadr (stroje.ts, kraje.ts) fałszywe białe „rękawy”. Klasyfikator obrazków z Wikipedii (scripts/kluby-europejskie/kity_klas.py)
brał białe TŁO obrazka rękawa za kolor materiału. Rozstrzyga pole infoboksu „leftarm” (u nas `rekawy`, zapisywane tylko, gdy różni się od koszulki): bez niego albo z inną
barwą wzór „rekawy” z bielą jest błędem. Komplety z generatora (`generowany`) zostają — to MODEL. Idempotentne.   python3 -I scripts/reprezentacje-zagraniczne/popraw_rekawy.py"""
import json, os, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/data/reprezentacje-zagraniczne")


def bialy(h): return bool(h) and min(int(h[i:i + 2], 16) for i in (1, 3, 5)) > 225


def popraw(x):
    n = 0
    if isinstance(x, dict):
        if x.get("koszulka") and x.get("wzor") == "rekawy" and bialy(x.get("kolor2")) and not bialy(x.get("rekawy")) and not x.get("generowany"):
            del x["wzor"]; n += 1
        for v in x.values(): n += popraw(v)
    elif isinstance(x, list):
        for v in x: n += popraw(v)
    return n


def rozne(a, b): return sum(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) for i in (1, 3, 5))


def naloz(pole, d):
    """Koszulka ze zdjęcia; spodenki i getry w barwie starej koszulki (Wikipedia: czysta #ff0000) dostają barwę nowej, pozostałe bez zmian."""
    n = 0
    for i, r in enumerate(("domowy", "wyjazdowy", "trzeci")):
        if r not in d or len(pole) < i: continue
        if len(pole) == i: pole.append({"koszulka": d[r]["koszulka"], "spodenki": d[r]["koszulka"], "getry": d[r]["koszulka"]})  # nowy komplet ze zdjęcia koszulki; spodenki i getry, gdy ich nie widać — w jej barwie (MODEL)
        x, nowy = pole[i], d[r]; stara, przed = x["koszulka"], json.dumps(x); x.pop("zdj", None)
        for k in ("spodenki", "getry"):
            if x.get(k) and min(rozne(x[k], stara), rozne(x[k], nowy["koszulka"])) < 60: x[k] = nowy["koszulka"]
        for k in ("wzor", "kolor2", "rekawy"): x.pop(k, None)
        x.pop("generowany", None); x.update(nowy); x.update({} if nowy.get("generowany") else {"zdj": 1}); n += json.dumps(x, sort_keys=True) != json.dumps(json.loads(przed), sort_keys=True)
    return n


if __name__ == "__main__":
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "poprawki_strojow.json"), encoding="utf-8"))
    for f in ("stroje.ts", "kraje.ts"):
        p = os.path.join(D, f); t = open(p, encoding="utf-8").read(); m = re.search(r'JSON\.parse\(("(?:[^"\\]|\\.)*")\)', t)
        dane = json.loads(json.loads(m.group(1))); s = 0
        for kraj, d in P.items():
            if kraj == "_opis": continue
            if kraj not in dane: print("  ! brak kraju w danych:", kraj); continue
            s += naloz(dane[kraj]["A"] if f == "stroje.ts" else dane[kraj]["kategorie"]["A"]["pole"], d)
        n = popraw(dane)
        js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
        if n or s: open(p, "w", encoding="utf-8").write(t[:m.start(1)] + json.dumps(js(dane), ensure_ascii=False) + t[m.end(1):])
        print(f, "stroje ze zdjęć:", s, "usunięte fałszywe rękawy:", n)
