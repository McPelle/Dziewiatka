#!/usr/bin/env python3
"""Flagi kibiców — krok 2c: arkusze zdjęć do ODCZYTU wyglądu flag (napis, kolory, układ, kształt, symbole).

  python3 -I scripts/kibice/flagi/arkusze.py <katalog_roboczy> [--kluby "A;B"] [--max 80] [--na-klub 4]

Dla klubów z raportami meczowymi (wyciag.json) bierze najnowszy raport z meczu u siebie (sekcja zdjęć klubu)
i składa pierwsze zdjęcia w jeden arkusz 2×2 (<katalog>/arkusze/<nr>.jpg + indeks.json z adresami).
Zdjęcia leżą WYŁĄCZNIE w katalogu roboczym (poza repozytorium) — do gry trafia tylko odczytany opis flagi,
który potem rysuje generator (src/ui/flagaRysunek.ts). Uczciwy User-Agent, odstęp ≥ 1,2 s, pamięć podręczna.
"""
import io, json, os, sys, time, urllib.request, hashlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne_flagi import DANE, kluby_gry  # noqa: E402
from PIL import Image  # noqa: E402

UA = "DziewiatkaFlagi/1.0 (hobbystyczna gra pilkarska; odczyt wygladu flag; cache i odstepy)"
_ost = [0.0]


def obraz(url, kat):
    p = os.path.join(kat, "zdjecia", hashlib.sha1(url.encode()).hexdigest() + ".jpg")
    if os.path.exists(p):
        return p if os.path.getsize(p) else None
    os.makedirs(os.path.dirname(p), exist_ok=True)
    for proba in range(3):
        czekaj = 1.2 - (time.time() - _ost[0])
        if czekaj > 0:
            time.sleep(czekaj)
        _ost[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                b = r.read()
            im = Image.open(io.BytesIO(b)).convert("RGB")
            im.thumbnail((1600, 1600))  # do przybliżeń (wycinki płotu)
            im.save(p, quality=82)
            return p
        except urllib.error.HTTPError:
            open(p, "wb").close()
            return None
        except Exception:
            time.sleep(5 * (proba + 1))
    return None


def arkusz(pliki, cel):
    ims = []
    for p in pliki[:4]:
        im = Image.open(p)
        im.thumbnail((640, 640))
        ims.append(im)
    W, H = 640, max(i.size[1] for i in ims)
    out = Image.new("RGB", (W * 2, H * ((len(ims) + 1) // 2)), "white")
    for i, im in enumerate(ims):
        out.paste(im, ((i % 2) * W, (i // 2) * H))
    out.save(cel, quality=80)


def main():
    kat = sys.argv[1]
    arg = lambda n, d=None: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
    maks, na = int(arg("--max", 80)), int(arg("--na-klub", 4))
    wyb = [x.strip() for x in arg("--kluby", "").split(";") if x.strip()]
    with open(os.path.join(DANE, "wyciag.json"), encoding="utf-8") as f:
        w = json.load(f)["kluby"]
    kl = kluby_gry()
    kand = []
    for n, v in w.items():
        dom = sorted([r for r in v["raporty"] if r["dom"] and r["zdjecia"]], key=lambda r: r["data"][6:] + r["data"][3:5] + r["data"][:2], reverse=True)
        if dom and (not wyb or n in wyb):
            kand.append((kl.get(n, {}).get("poziom", 9), n, dom[0]))
    kand.sort()
    os.makedirs(os.path.join(kat, "arkusze"), exist_ok=True)
    ip = os.path.join(kat, "arkusze", "indeks.json")
    indeks = json.load(open(ip, encoding="utf-8")) if os.path.exists(ip) else {}
    nr = len(indeks)
    for poz, n, r in kand[:maks]:
        if n in indeks:
            continue
        pl = [p for p in (obraz(u, kat) for u in r["zdjecia"][:na]) if p]
        if not pl:
            continue
        cel = os.path.join(kat, "arkusze", f"{nr:03d}.jpg")
        arkusz(pl, cel)
        indeks[n] = {"arkusz": cel, "raport": r["url"], "data": r["data"], "zdjecia": r["zdjecia"][:na], "poziom": poz}
        nr += 1
        json.dump(indeks, open(ip, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(nr, n, poz, flush=True)


def wycinek(plik, x0, y0, x1, y1, cel, szer=1280):
    """Przybliżenie fragmentu zdjęcia (współrzędne 0..1) — do odczytu napisów na płocie."""
    im = Image.open(plik)
    W, H = im.size
    w = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    if w.size[0] < szer:
        w = w.resize((szer, int(w.size[1] * szer / w.size[0])))
    w.save(cel, quality=85)


if __name__ == "__main__":
    main()
