#!/usr/bin/env python3
# Arkusz „jeden poziom ludzi”: piłkarz z pola w pierwszej kolumnie, obok po jednej osobie z każdej grupy, to samo ujęcie, światło i odległość (zdjęcia z poziomLudzi.mjs).
# python3 arkusz-ludzi.py <katalog ze spis.json> <wynik.jpg> [--kadry twarz,popiersie,sylwetka] [--grupy pilkarz,trener,…] [--kafel 420] [--tytul "4K, 11"]
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
K, W = sys.argv[1], sys.argv[2]
def arg(n, d): return sys.argv[sys.argv.index("--" + n) + 1] if "--" + n in sys.argv else d
S = json.load(open(os.path.join(K, "spis.json"))); KADRY = arg("kadry", "twarz,popiersie,sylwetka").split(","); KA = int(arg("kafel", "420"))
NAZWY = {"pilkarz": "piłkarz (wzór)", "bramkarz": "bramkarz", "trener": "trener", "rezerwowy-zywy": "rezerwowy przy linii", "rezerwowy": "rezerwowy na ławce", "sedzia": "sędzia", "lekarz": "lekarz", "fizjo": "fizjoterapeuta", "foto": "fotoreporter", "fotoreporter": "fotoreporter", "operator": "operator kamery", "podajacy": "podający piłki", "steward": "steward", "policjant": "policjant", "ratownik": "ratownik", "asystent": "asystent", "kierownik": "kierownik"}
osoby = []
for q in S:
    k = (q["grupa"], q["nr"])
    if k not in osoby: osoby.append(k)
chce = [x for x in arg("grupy", "").split(",") if x]
if chce: osoby = [k for g in chce for k in osoby if k[0] == g]
else: osoby.sort(key=lambda k: (k[0] != "pilkarz", k[0] != "bramkarz"))
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", max(13, KA // 24)); fm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", max(11, KA // 32))
H0 = 34 if arg("tytul", "") else 0; O = Image.new("RGB", (len(osoby) * (KA + 4), H0 + len(KADRY) * (KA + 4) + 44), (14, 20, 30)); d = ImageDraw.Draw(O)
if H0: d.text((8, 7), arg("tytul", ""), font=f, fill=(235, 240, 246))
for x, (g, nr) in enumerate(osoby):
    opis = next(q for q in S if (q["grupa"], q["nr"]) == (g, nr)); kto = opis.get("kto") or {}
    d.text((x * (KA + 4) + 6, H0 + 4), NAZWY.get(g, g), font=f, fill=(255, 214, 120) if g == "pilkarz" else (225, 232, 240))
    d.text((x * (KA + 4) + 6, H0 + 24), f'{"żywa postać" if opis["zywy"] else "upieczona"} · {opis.get("trojkaty", 0) // 1000} tys. trójkątów' + (f' · {round(kto["wiek"])} lat' if kto.get("wiek") else ""), font=fm, fill=(150, 165, 185))
    for y, n in enumerate(KADRY):
        p = os.path.join(K, f"{g}-{nr}-{n}.jpg")
        if os.path.exists(p): O.paste(Image.open(p).convert("RGB").resize((KA, KA), Image.LANCZOS), (x * (KA + 4), H0 + 44 + y * (KA + 4)))
O.save(W, quality=90); print(O.size, len(osoby), "osób")
