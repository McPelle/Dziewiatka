"""Paczka P4, pkt 27 — herby klubów klas A–C bez oryginału (lista: scripts/herby-brakujace/lista.ts --json).

Źródło dopuszczone przez dotychczasowy pipeline (scripts/oryginaly/zrodla.py: herb_futbolowo): herb opublikowany przez KLUB
na jego stronie w serwisie futbolowo.pl — tylko przy zgodnej nazwie profilu i miejscowości (inaczej odrzucone). Wikimedia
Commons — API odpowiadało 429 w czasie prac (przebieg nie był ponawiany). Wynik: propozycje do dopisania przez
scripts/herby-brakujace/dopisz.py (dane/znalezione.json: url, strona, weryfikacja) + arkusz do oceny wzrokowej.

  python3 -I scripts/paczka-p4/herby_klas.py <braki.json> <arkusz.png>
"""
from __future__ import annotations

import io, json, os, sys

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "..", ".."))
sys.path.insert(0, os.path.join(GRA, "scripts", "oryginaly"))
import zrodla  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

WOJ = {"dolnośląskie": "dolnoslaskie", "kujawsko-pomorskie": "kujawsko-pomorskie", "lubelskie": "lubelskie", "lubuskie": "lubuskie",
       "łódzkie": "lodzkie", "małopolskie": "malopolskie", "mazowieckie": "mazowieckie", "opolskie": "opolskie", "podkarpackie": "podkarpackie",
       "podlaskie": "podlaskie", "pomorskie": "pomorskie", "śląskie": "slaskie", "świętokrzyskie": "swietokrzyskie",
       "warmińsko-mazurskie": "warminsko-mazurskie", "wielkopolskie": "wielkopolskie", "zachodniopomorskie": "zachodniopomorskie"}


def main():
    braki = json.load(open(sys.argv[1], encoding="utf-8"))["braki"]
    wyn, ark = [], []
    for b in braki:
        z = None
        try:
            z = zrodla.herb_futbolowo(b["nazwa"], b["miasto"])
        except Exception as e:  # noqa
            print("błąd", b["nazwa"], e)
        if not z:
            print("brak", b["nazwa"], "/", b["miasto"], flush=True); continue
        im = zrodla.przygotuj(z["bajty"])
        if im is None:
            print("odrzucony (obróbka)", b["nazwa"]); continue
        print("ZNALEZIONY", b["nazwa"], z["url"], flush=True)
        wyn.append({"nazwa": b["nazwa"], "woj": WOJ.get(b["woj"], b["woj"]), "plik": z["url"], "strona": z["zrodlo"].split(" (herb")[0],
                    "weryfikacja": f"strona klubu w serwisie futbolowo.pl: profil „{z.get('nazwaZrodla')}”, miejscowość zgodna ({b['miasto']}) — herb z nagłówka strony klubu"})
        ark.append((b["nazwa"], im))
    json.dump(wyn, open(os.path.join(KAT, "dane", "herby_klas_propozycje.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if ark:
        A = Image.new("RGB", (6 * 170, ((len(ark) + 5) // 6) * 150), (30, 34, 40)); d = ImageDraw.Draw(A)
        for i, (n, im) in enumerate(ark):
            im = im.copy(); im.thumbnail((110, 110)); x, y = (i % 6) * 170, (i // 6) * 150
            A.paste(im, (x + 30, y + 5), im); d.text((x + 4, y + 125), n[:26], fill=(255, 255, 0))
        A.save(sys.argv[2])
    print("znalezione:", len(wyn), "z", len(braki))


if __name__ == "__main__":
    main()
