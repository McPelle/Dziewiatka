#!/usr/bin/env python3
"""Herby NOWYCH klubów (tryb `sezon`) — ten sam proces co generator województw, wywołany, nie przepisany:
regio.herb_url (tabela regiowyniki.pl) → herby.jest_zaslepka (zaślepki odrzucane) → herby.wytnij (białe tło, kadrowanie,
256 px) → herby_tlo.kwadrat / herby_tlo.bez_tla (jednolite kolorowe tło usuwane; herb „kwadratowy” z niejednolitym tłem
= NIEPEWNY → brak herbu, gra pokaże generowany emblemat). Zasada gracza: herb tylko pewny i bez tła, inaczej żaden.

  python3 -I scripts/aktualizacja-swiata/py/herby_nowych.py <wejście.json> <katalog_wyjścia> <katalog_cache>

wejście.json: [{"nazwa": "...", "fid": "1234"}]; wynik: <katalog>/herby/<fid>.png + <katalog>/herby.json (status, powód).
Pobieranie: scripts/wojewodztwa/wspolne.pobierz (uczciwy User-Agent, odstępy, pamięć podręczna)."""
import hashlib, json, os, sys
from collections import Counter

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "..", "wojewodztwa"))
from wspolne import pobierz  # noqa: E402
import regio, herby as herbylib, herby_tlo  # noqa: E402


def main():
    if len(sys.argv) < 4:
        print(__doc__); sys.exit(1)
    wej, wyj, cache = sys.argv[1:4]
    kluby = json.load(open(wej, encoding="utf-8"))
    os.makedirs(os.path.join(wyj, "herby"), exist_ok=True)
    surowe = {}
    for k in kluby:
        if k.get("fid"):
            surowe[k["fid"]] = pobierz(regio.herb_url(k["fid"]), cache, binarny=True)
    licz = Counter(hashlib.md5(b).hexdigest() for b in surowe.values() if b)
    wynik = {}
    for k in kluby:
        fid, n = k.get("fid"), k["nazwa"]
        b = surowe.get(fid) if fid else None
        if not b:
            wynik[n] = {"status": "brak", "powod": "brak obrazu herbu w źródle (regiowyniki.pl)" if fid else "brak identyfikatora drużyny w źródle"}; continue
        if herbylib.jest_zaslepka(b, licz):
            wynik[n] = {"status": "brak", "powod": "zaślepka serwisu (ten sam obraz u wielu drużyn / jednolity kwadrat)"}; continue
        try:
            im = herbylib.wytnij(b)
        except Exception:  # noqa: BLE001
            im = None
        if im is None:
            wynik[n] = {"status": "brak", "powod": "po wycięciu białego tła nie został herb"}; continue
        plik = os.path.join(wyj, "herby", f"{fid}.png")
        herbylib.zapisz(im, plik)
        obrobka_kolor = None
        if herby_tlo.kwadrat(plik):
            im2 = herby_tlo.bez_tla(b)
            if im2 is not None:
                import io
                import numpy as np
                from PIL import Image
                a = np.array(Image.open(io.BytesIO(b)).convert("RGB")).astype(int)
                obw = np.concatenate([a[2, :], a[-3, :], a[:, 2], a[:, -3]])
                obrobka_kolor = [int(x) for x in np.median(obw, axis=0)]
            if im2 is None:
                os.remove(plik)
                wynik[n] = {"status": "brak", "powod": "herb na niejednolitym tle (kwadrat) — niepewny, bez herbu"}; continue
            herbylib.zapisz(im2, plik)
            if herby_tlo.kwadrat(plik):
                os.remove(plik)
                wynik[n] = {"status": "brak", "powod": "tła nie udało się usunąć — bez herbu"}; continue
        wpis = {"nazwa": n, "woj": k.get("wojSlug", ""), "plik": regio.herb_url(fid), "strona": k.get("strona", ""),
                "weryfikacja": f"herb drużyny „{n}” w tabeli grupy regiowyniki.pl (id {fid}); tło usunięte procesem gry, sprawdzony brak zaślepki"}
        if obrobka_kolor:
            wpis.update({"obrobka": "kolor", "kolor": obrobka_kolor, "tol": 48})
        wynik[n] = {"status": "pewny", "plik": plik, "fid": fid, "zrodlo": regio.herb_url(fid), "kolory": herbylib.dominujace(im), "wpisDopisz": wpis}
    json.dump(wynik, open(os.path.join(wyj, "herby.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({s: sum(1 for v in wynik.values() if v["status"] == s) for s in ("pewny", "brak")}))


if __name__ == "__main__":
    main()
