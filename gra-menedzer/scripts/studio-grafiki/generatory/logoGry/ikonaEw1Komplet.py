#!/usr/bin/env python3
# Wybrana ikona (C „Trzy światy”) → komplet plików gry. Obraz jest ten sam co na arkuszu: tu tylko skalowanie, zaokrąglenie rogów i zapis.
#   python3 ikonaEw1Komplet.py <wyniki ikonaEw1Sklad.py> <C.png z ikonaEw1.py>
#   python3 ikonaEw1Komplet.py --mono            tylko jednobarwna ikona Androida (płaska „9”, plaska9.py), bez Blendera
# assets/ikona/swiaty-*.png — iPhone, PWA (zwykłe i maskowalne), Android, favicon, kafel startowy; assets/ikona/android-res — gotowe zasoby dla Capacitora;
# assets/wejscie/znak.webp — sama „9” bez tła (ekran startowy i menu EW1); src/ui/zasoby/logo.ts — kafel dla reszty gry (LOGO_TARCZA). Starych plików ikona9-* nie rusza.
import base64, io, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from plaska9 import plaska9
if sys.argv[1:] == ["--mono"]:
    IK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../assets/ikona")); m = Image.new("RGBA", (1024, 1024), (255, 255, 255, 0)); m.putalpha(plaska9()); m.save(f"{IK}/swiaty-android-mono.png", optimize=True)
    for g, k in (("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)): m.resize((round(108 * k),) * 2, Image.LANCZOS).save(f"{IK}/android-res/mipmap-{g}/ic_launcher_monochrome.png", optimize=True)
    print("swiaty-android-mono.png i android-res: gotowe"); sys.exit(0)
WYN, BRYLA = sys.argv[1], sys.argv[2]; G = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../..")); IK = os.path.join(G, "assets/ikona"); P = "swiaty"
ios = Image.open(f"{WYN}/C-ios.png").convert("RGB"); tlo = Image.open(f"{WYN}/C-tlo.png").convert("RGB"); przod = Image.open(f"{WYN}/C-przod.png").convert("RGBA"); mono = Image.open(f"{WYN}/C-mono.png").convert("RGBA"); N = 1024
warstwy = tlo.convert("RGBA"); warstwy.alpha_composite(przod)  # Android: to, co system złoży z tła i przodu


def skala(i, n, ostrosc=0):
    """Zmniejszenie z lekkim wyostrzeniem: w 48–60 px granatowa kreska między bielą a złotem zostaje widoczna."""
    o = i.resize((n, n), Image.LANCZOS); return o.filter(ImageFilter.UnsharpMask(0.6, ostrosc, 0)) if ostrosc else o


def zapisz(i, nazwa):
    p = os.path.join(IK, nazwa); os.makedirs(os.path.dirname(p), exist_ok=True); i.save(p, optimize=True); print(f"{nazwa}: {i.width}×{i.height}, {i.mode}, {os.path.getsize(p) // 1024} KB")


def kafel(n, kolo=False, zr=None):
    """Kafel z zaokrąglonymi rogami jak na iPhonie (ciągła krzywizna) albo koło; poza nim przezroczysto."""
    q = 4; m = n * q; y, x = np.mgrid[0:m, 0:m].astype(np.float32); a, b = np.abs((x + 0.5) / m * 2 - 1), np.abs((y + 0.5) / m * 2 - 1); r = 0.447  # promień rogu 22,4% boku
    if kolo: w = a * a + b * b <= 1
    else: dx, dy = np.clip((a - (1 - r * 1.25)) / (r * 1.25), 0, None), np.clip((b - (1 - r * 1.25)) / (r * 1.25), 0, None); w = dx ** 2.6 + dy ** 2.6 <= 1
    o = skala(zr or ios, n, 60 if n < 100 else 0).convert("RGBA"); o.putalpha(Image.fromarray((w * 255).astype(np.uint8)).resize((n, n), Image.LANCZOS)); return o


# iPhone i PWA (pełny kwadrat bez przezroczystości: rogi przycina system)
zapisz(ios, f"{P}-1024.png")
for n in (512, 192, 180): zapisz(skala(ios, n), f"{P}-{n}.png")
# maskowalne: bezpieczne koło to 80% boku, więc z 108 dp Androida bierzemy środkowe 82,5 dp — znak w tej samej odległości od brzegu co w ikonie Androida
b = round(N * 82.5 / 108); z = (N - b) // 2
for n in (512, 192): zapisz(skala(warstwy.convert("RGB").crop((z, z, z + b, z + b)), n), f"{P}-maska-{n}.png")
# Android (1024 = 108 dp) — app.json
zapisz(przod, f"{P}-android-przod.png"); zapisz(tlo, f"{P}-android-tlo.png"); zapisz(mono, f"{P}-android-mono.png")
# karta przeglądarki i kafel startowy
zapisz(kafel(48), f"{P}-favicon.png"); zapisz(kafel(512), f"{P}-start.png")
# zasoby powłoki Capacitora (scripts/apk): kopiuje się je wprost do android/app/src/main/res
wid = (N - round(N * 72 / 108)) // 2; okno = warstwy.convert("RGB").crop((wid, wid, N - wid, N - wid))
for g, k in (("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)):
    d, w = f"android-res/mipmap-{g}", round(108 * k); zapisz(przod.resize((w, w), Image.LANCZOS), f"{d}/ic_launcher_foreground.png"); zapisz(tlo.resize((w, w), Image.LANCZOS), f"{d}/ic_launcher_background.png"); zapisz(mono.resize((w, w), Image.LANCZOS), f"{d}/ic_launcher_monochrome.png")
    zapisz(kafel(round(48 * k)), f"{d}/ic_launcher.png"); zapisz(kafel(round(48 * k), True, okno), f"{d}/ic_launcher_round.png")  # Android do 7
ADAPT = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n</adaptive-icon>\n'
os.makedirs(f"{IK}/android-res/mipmap-anydpi-v26", exist_ok=True)
for n in ("ic_launcher", "ic_launcher_round"): open(f"{IK}/android-res/mipmap-anydpi-v26/{n}.xml", "w").write(ADAPT)
# ekran startowy i menu EW1: sama „9” bez tła, kadr 420×502 jak dawna tarcza
z9 = Image.open(BRYLA).convert("RGBA"); z9 = z9.crop(z9.getbbox()); w, h = 420, 502; s = min(w / z9.width, h / z9.height); m = z9.resize((round(z9.width * s), round(z9.height * s)), Image.LANCZOS); o = Image.new("RGBA", (w, h)); o.paste(m, ((w - m.width) // 2, (h - m.height) // 2)); o.save(f"{G}/assets/wejscie/znak.webp", quality=92, method=6, alpha_quality=100); print("wejscie/znak.webp:", o.size, os.path.getsize(f"{G}/assets/wejscie/znak.webp") // 1024, "KB")
# reszta gry: kafel 400×400 w miejscu dawnego kafla z tarczą
buf = io.BytesIO(); kafel(400).save(buf, "WEBP", quality=88, method=6, alpha_quality=100); uri = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode(); p = f"{G}/src/ui/zasoby/logo.ts"; t = open(p, encoding="utf-8").read()
t, ile = re.subn(r'(?m)^export const LOGO_TARCZA = "data:image/webp;base64,[^"]+"; export const LOGO_TARCZA_WH = \[\d+, \d+\];', f'export const LOGO_TARCZA = "{uri}"; export const LOGO_TARCZA_WH = [400, 400];', t); assert ile == 1; open(p, "w", encoding="utf-8").write(t); print("logo.ts: kafel", len(buf.getvalue()) // 1024, "KB")
open(f"{IK}/wersja.txt", "w").write("5 trzy światy\n")
