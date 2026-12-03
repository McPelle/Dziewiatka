"""Kalendarz szczebli z terminarzy regiowyniki.pl (start rundy jesiennej i wiosennej każdej grupy) — do wpisów KAL
w engine/kalendarz.ts dla województw, których ligi korzystały z domyślnego kalendarza szczebla.

python3 -I scripts/audyt-wojewodztw/kalendarz_regio.py <katalog_roboczy> Malopolskie Pomorskie ...

Wynik: <katalog>/kalendarz.json — dla każdej grupy: URL terminarza, pierwszy termin jesieni i wiosny (tekst ze strony).
Pobieranie wspólne z generatorem województw (scripts/wojewodztwa: regio.py, wspolne.py — tylko import, bez zmian):
publiczne strony bez logowania, uczciwy User-Agent, odstępy i pamięć podręczna.
"""
import json, os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
import regio  # noqa: E402

MIES = {"sty": 1, "lut": 2, "mar": 3, "kwi": 4, "maj": 5, "cze": 6, "lip": 7, "sie": 8, "wrz": 9, "paź": 10, "lis": 11, "gru": 12}


def daty(terminy):
    out = []
    for t in terminy:
        x = re.match(r"\s*(\d\d) ([a-zśźćńłóęą]{3})", t)
        if x and x.group(2) in MIES:
            out.append((MIES[x.group(2)], int(x.group(1))))
    return out


def main():
    kat, woje = sys.argv[1], sys.argv[2:]
    cache = os.path.join(kat, "cache"); os.makedirs(cache, exist_ok=True)
    wynik = {}
    for w in woje:
        for g in regio.indeks(w, cache):
            if g["kat"] == "PP":
                continue
            l = regio.liga(g["url"], cache) or {}
            d = daty(l.get("terminy", []))
            jes = sorted(x for x in d if x[0] >= 7); wio = sorted(x for x in d if x[0] <= 6)
            wynik.setdefault(w, []).append({"kat": g["kat"], "grupa": g["grupa"], "url": g["url"], "jesien": jes[0] if jes else None,
                                            "jesienKoniec": jes[-1] if jes else None, "wiosna": wio[0] if wio else None, "wiosnaKoniec": wio[-1] if wio else None,
                                            "terminow": len(d)})
            print(w, g["kat"], g["grupa"], wynik[w][-1]["jesien"], wynik[w][-1]["jesienKoniec"], wynik[w][-1]["wiosna"], flush=True)
    json.dump(wynik, open(os.path.join(kat, "kalendarz.json"), "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
