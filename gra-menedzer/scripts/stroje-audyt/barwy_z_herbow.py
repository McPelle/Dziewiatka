# Barwy klubów z ORYGINALNYCH herbów (plik w assets/herby) — dla klubów, których audyt strojów wykazał:
#  • E14 — barwy zgadywane (brak w danych; dotąd hasz nazwy) → barwy = dwa dominujące kolory herbu,
#  • E04 — prawdziwy komplet domowy z prezentacji sezonu (2026/27) poza barwami z danych, a herb potwierdza kolor kompletu
#    i NIE zawiera żadnej z dotychczasowych barw → korekta barw (kolor kompletu z herbu + drugi kolor herbu).
# Wejście: JSON z eksport_herbow.ts; wyjście: src/data/barwyZHerbowStrojow.ts (generowany — nie edytować ręcznie).
# Użycie: npx tsx scripts/stroje-audyt/eksport_herbow.ts > /tmp/h.json && python3 -I scripts/stroje-audyt/barwy_z_herbow.py /tmp/h.json
import json, sys, colorsys, os
from PIL import Image

G = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
L = json.load(open(sys.argv[1]))

def hexc(c): return "#%02x%02x%02x" % tuple(c)
def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def roznica(a, b):  # ta sama metryka co ui/strojeDane.roznicaKolorow
    (r1, g1, b1), (r2, g2, b2) = a, b; rm = (r1 + r2) / 2
    return ((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2) ** 0.5

def paleta(plik):
    im = Image.open(plik).convert("RGBA"); im.thumbnail((128, 128))
    px = [p[:3] for p in im.getdata() if p[3] > 200]
    if len(px) < 60: return []
    q = Image.new("RGB", (len(px), 1)); q.putdata(px); q = q.quantize(colors=8)
    pal = q.getpalette(); cnt = sorted(q.getcolors(), reverse=True)
    wynik = []
    for c, i in cnt:
        kol = tuple(pal[i * 3:i * 3 + 3]); udzial = c / len(px)
        if udzial < 0.05: continue
        if any(roznica(kol, w[0]) < 90 for w in wynik):  # scal odcienie tego samego koloru
            continue
        wynik.append((kol, udzial))
    return wynik

def nasycenie(c):
    h, l, s = colorsys.rgb_to_hls(*[x / 255 for x in c]); return s if 0.12 < l < 0.92 else 0

def barwy_herbu(p):
    barwne = [x for x in p if nasycenie(x[0]) > 0.25]
    if not barwne:
        if len(p) >= 2: return [p[0][0], p[1][0]]
        # herb jednobarwny (np. sam biały albo grafitowy znak): ta barwa + kontrastowa biel/czerń
        c = p[0][0]; jasny = sum(c) / 3 > 140
        return [c, (17, 17, 17) if jasny else (255, 255, 255)]
    p1 = barwne[0][0]
    reszta = [x for x in p if roznica(x[0], p1) > 150]
    p2 = reszta[0][0] if reszta else (255, 255, 255)
    return [p1, p2]

nowe, korekty, pominiete = {}, {}, []
# kolejne cykle dopisują: zachowaj wpisy z poprzednich uruchomień (klub, który ma już barwy z herbu, nie wraca do E14)
_stary = os.path.join(G, "src/data/barwyZHerbowStrojow.ts")
if os.path.exists(_stary):
    import re as _re
    _t = open(_stary).read(); _i = _t.find("KOREKTY_BARW")
    for _m in _re.finditer(r'^\s*("(?:[^"\\]|\\.)*"): \["(#[0-9a-f]{6})", "(#[0-9a-f]{6})"\]', _t, _re.M):
        (nowe if _m.start() < _i else korekty)[json.loads(_m.group(1))] = [_m.group(2), _m.group(3)]
for n, d in sorted(L.items()):
    p = paleta(d["herb"])
    if not p: pominiete.append((n, "herb bez kolorów")); continue
    if "E14_barwy_brak" in d["kod"]:
        b = barwy_herbu(p)
        if b: nowe[n] = [hexc(b[0]), hexc(b[1])]
        else: pominiete.append((n, "herb jednobarwny"))
    elif "E04_dom_barwy" in d["kod"]:
        dom = d.get("dom") or {}
        if not (dom.get("prawdziwy") and dom.get("sezon")): pominiete.append((n, "komplet bez daty sezonu — gra przenosi go na trzeci")); continue
        kolory = [x[0] for x in p]
        dk = rgb(dom["baza"])
        trafiony = min(kolory, key=lambda c: roznica(c, dk))
        stare = [rgb(x) for x in d["barwy"]]
        stare_w_herbie = any(min(roznica(s, c) for c in kolory) < 120 for s in stare if roznica(s, (255, 255, 255)) > 60)
        if roznica(trafiony, dk) < 150 and not stare_w_herbie:
            drugi = next((c for c in kolory if roznica(c, trafiony) > 150), (255, 255, 255))
            korekty[n] = [dom["baza"], hexc(drugi)]
        else: pominiete.append((n, "herb nie rozstrzyga"))

def wpisy(d, kom):
    return "".join(f'  {json.dumps(k, ensure_ascii=False)}: ["{v[0]}", "{v[1]}"], // {kom}\n' for k, v in sorted(d.items()))
ts = ("// WYGENEROWANE przez scripts/stroje-audyt/barwy_z_herbow.py — nie edytuj ręcznie (README tamże).\n"
      "// Barwy klubów z oryginalnych herbów (assets/herby): klubom bez barw w danych (dotąd zgadywane z nazwy) i korekty barw, gdy\n"
      "// komplet domowy z prezentacji sezonu ma kolor z herbu, a dotychczasowe barwy nie występują w herbie.\n"
      "export const BARWY_HERB_STROJE: Record<string, [string, string]> = {\n" + wpisy(nowe, "dwa dominujące kolory herbu") + "};\n"
      "export const KOREKTY_BARW: Record<string, [string, string]> = {\n" + wpisy(korekty, "kolor kompletu domowego potwierdzony herbem") + "};\n")
open(os.path.join(G, "src/data/barwyZHerbowStrojow.ts"), "w").write(ts)
print(f"barwy z herbów: {len(nowe)}, korekty: {len(korekty)}, pominięte: {len(pominiete)}")
for n, v in sorted(korekty.items()):
    if n in L: print("  korekta", n, v, "(było", L[n]["barwy"], ")")
for n, w in pominiete[:40]: print("  pominięty", n, "—", w)
