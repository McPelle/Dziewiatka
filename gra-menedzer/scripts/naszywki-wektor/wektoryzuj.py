#!/usr/bin/env python3
"""Wektoryzacja naszywek ligowych (Betclic 1./2./3. Liga) i znaku Betclic — ostre wektory Z WŁASNYM POLEM ZNAKU.

(8.12, polecenie użytkownika) Naszywka to cały znak: czerwone pole z białym „Betclic”, białe pole z emblematem i napisem
„N LIGA” (półkole wokół emblematu), czerwona ramka — jak oryginał PZPN. Poza kształtem naszywki nic (bez prostokątnego tła
grafiki). Śliniak = czerwony prostokąt z białym znakiem Betclic (wzór z Podręcznika marketingowego 2025/26, s. „śliniak”);
logotypów nie wolno zmieniać (Podręcznik: „Nie dopuszcza się dokonywania zmian w logotypach rozgrywek oraz Sponsora”).

Źródła (lokalne kopie, scratchpad/nasz_src, scratchpad/lraw): Podręcznik marketingowy Betclic 1./2./3. Liga 2025/26 (pm2526.pdf),
2024/25 (pm2425.pdf), grafika „Betclic 3 Liga” (PZPN, białe tło) i zasoby gry assets/ligi/{1,2,3}liga.png.

Metoda (profesjonalne wycięcie tła zamiast „gumki”):
  1. maska miękka (0..1) każdej warstwy koloru liczona z odległości barwnej (kolor → alfa, jak „color to alpha” w GIMP),
  2. powiększenie ×K bikubiczne + lekkie rozmycie (krawędzie z antyaliasingu źródła, nie schodki pikseli),
  3. próg 0,5 → kontury OpenCV (z dziurami), uproszczenie approxPolyDP (ε < 1 px po powiększeniu),
  4. ścieżki SVG (fill-rule evenodd) — wektor ostry w każdej skali (rękaw 3D, śliniak, UI).
Z rastrów wektoryzowane są tylko rysunki (wordmark, emblemat z napisem); pola znaku (czerwone tło, białe pole z półkolem,
ramka) to geometria zmierzona na oryginałach 184×200 (UKLAD) — idealnie ostre krawędzie.

Wyjście: src/data/naszywkiWektor.ts (WYGENEROWANY) + podglądy PNG w katalogu --podglad.
Użycie: python3 -I scripts/naszywki-wektor/wektoryzuj.py [--scratch <scratchpad>] [--podglad <katalog>]
"""
import argparse, json, os, sys
import numpy as np
import cv2
from PIL import Image

AP = argparse.ArgumentParser()
AP.add_argument("--scratch", default=os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad"))
AP.add_argument("--podglad", default=None)
AP.add_argument("--repo", default=os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
AP.add_argument("--zasoby", action="store_true")
A = AP.parse_args()
S = A.scratch
POD = A.podglad or os.path.join(S, "komplet_meczowy", "wektor")
os.makedirs(POD, exist_ok=True)

BETCLIC_CZERWONY = "#e51d2b"  # próbka z pola znaku (229,29,43)


def wczytaj(p):
    im = Image.open(p)
    if im.mode == "P": im = im.convert("RGBA")
    a = np.array(im.convert("RGBA")).astype(np.float32) / 255.0
    # kompozycja na białym (alfa źródła), żeby półprzezroczyste krawędzie miały kolor „na papierze”
    rgb = a[:, :, :3] * a[:, :, 3:4] + (1 - a[:, :, 3:4])
    return rgb


def kontury(maska, K, eps):
    """maska float 0..1 (rozdzielczość źródła) → lista ścieżek (punkty w px źródła), z dziurami (evenodd)."""
    h, w = maska.shape
    duza = cv2.resize(maska, (w * K, h * K), interpolation=cv2.INTER_CUBIC)
    duza = cv2.GaussianBlur(duza, (0, 0), K * 0.35)
    b = (duza > 0.5).astype(np.uint8)
    cs, hier = cv2.findContours(b, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    sciezki = []
    for c in cs:
        if cv2.contourArea(c) < (K * K) * 4: continue  # okruchy < ~1 px² źródła
        ap = cv2.approxPolyDP(c, eps, True)
        if len(ap) < 3: continue
        sciezki.append((ap[:, 0, :].astype(np.float64) + 0.5) / K)
    return sciezki


def d_sciezki(sciezki, dx=0.0, dy=0.0, sk=1.0):
    out = []
    for p in sciezki:
        pts = [(x * sk + dx, y * sk + dy) for x, y in p]
        out.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z")
    return "".join(out)


def bbox(sciezki):
    xs = np.concatenate([p[:, 0] for p in sciezki]); ys = np.concatenate([p[:, 1] for p in sciezki])
    return xs.min(), ys.min(), xs.max(), ys.max()


def maska_bieli_na_czerwonym(rgb):
    """Biały znak na czerwonym polu: miękka maska z kanału G (czerwień G≈0,12, biel G≈1)."""
    g = rgb[:, :, 1]
    return np.clip((g - 0.16) / (0.92 - 0.16), 0, 1)


def warstwy_na_bieli(rgb, paleta, sigma=0.06):
    """Treść na białym polu → miękkie maski warstw palety; biel = tło (przezroczyste). Kolor → alfa: piksel to mieszanina
    r = a·c + (1−a)·biel; dla każdego koloru c liczymy a (rzut na oś biel→c) i resztę; przynależność = a · softmax(−reszta)."""
    P = np.array([[int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16)] for c in paleta], np.float32) / 255
    D = 1 - rgb  # odległość od bieli
    al, res = [], []
    for c in P:
        v = 1 - c; a = np.clip((D * v).sum(-1) / max(1e-6, (v * v).sum()), 0, 1)
        r = np.sqrt(((D - a[..., None] * v) ** 2).sum(-1))
        al.append(a); res.append(r)
    al = np.stack(al, -1); res = np.stack(res, -1)
    wg = np.exp(-(res ** 2) / (2 * sigma * sigma)); wg = wg / (wg.sum(-1, keepdims=True) + 1e-9)
    return [al[..., i] * wg[..., i] for i in range(len(paleta))]


def scal_palete(pal, prog=0.2):
    """Łączy bliskie kolory (dwa odcienie tej samej czerwieni z k-średnich dzieliłyby kształt na pół)."""
    out = []
    for c in pal:
        v = np.array([int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16)]) / 255
        if all(np.linalg.norm(v - np.array([int(o[1:3], 16), int(o[3:5], 16), int(o[5:7], 16)]) / 255) > prog for o in out): out.append(c)
    return out


def kmeans_paleta(rgb, k, maska):
    px = rgb[maska].reshape(-1, 3).astype(np.float32)
    kr = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 50, 0.002)
    _, lab, cent = cv2.kmeans(px, k, None, kr, 5, cv2.KMEANS_PP_CENTERS)
    cnt = np.bincount(lab.ravel(), minlength=k)
    order = np.argsort(-cnt)
    return ["#%02x%02x%02x" % tuple(int(round(v * 255)) for v in cent[i]) for i in order]


# ——— 1. Znak Betclic (wordmark) z największego źródła: grafika „Betclic 3 Liga” 1300 px ———
src_w = os.path.join(S, "lraw/b3/betclic-3-liga-news-biale-tlo.jpg")
rgb = wczytaj(src_w)
wyc = rgb[250:482, 258:700]  # czerwone pole bez obrzeża, sam wordmark z marginesem
m = maska_bieli_na_czerwonym(wyc)
zn = kontury(m, 8, 1.1)
x0, y0, x1, y1 = bbox(zn)
SK = 100.0 / (y1 - y0)  # wysokość znaku = 100 jednostek
znak_d = d_sciezki(zn, -x0 * SK, -y0 * SK, SK)
ZNAK = {"d": znak_d, "w": round((x1 - x0) * SK, 2), "h": 100.0}
print(f"znak Betclic: {len(zn)} konturów, {ZNAK['w']:.0f}×100, {len(znak_d)} B", file=sys.stderr)

# ——— 2. Dolne pola naszywek lig (emblemat + „N LIGA”) bez bieli ———
def dolne_pole(plik, wyc_box, k):
    rgb = wczytaj(plik)
    x0, y0, x1, y1 = wyc_box
    r = rgb[y0:y1, x0:x1]
    # paleta tylko z „rdzenia” kolorów (bez pikseli krawędzi mieszanych z bielą — inaczej powstaje różowa warstwa obwódek)
    nieb = ((1 - r).sum(-1) > 0.6).astype(np.uint8)
    rdzen = cv2.erode(nieb, np.ones((3, 3), np.uint8)).astype(bool)
    pal = scal_palete(kmeans_paleta(r, k, rdzen if rdzen.sum() > 50 else nieb.astype(bool)))
    ws = warstwy_na_bieli(r, pal)
    warstwy = []
    for kol, mm in zip(pal, ws):
        cs = kontury(mm, 8, 1.1)
        if cs: warstwy.append((kol, cs))
    return warstwy, (x1 - x0, y1 - y0)

ZRODLA_LIG = {
    # klucz: (plik, wycinek dolnego pola bez ramki, liczba kolorów)
    "l1": (os.path.join(S, "komplet_meczowy/kopia_assets/1liga.png"), (7, 86, 177, 195), 3),  # oryginał (assets/ligi to już render wektora)
    "l2": (os.path.join(S, "komplet_meczowy/pdfimg/pm-005.png"), (500, 14, 818, 228), 3),
    "l3": (src_w, (737, 248, 1043, 486), 3),
}


def auto_wycinek_bialego_pola(plik):
    rgb = wczytaj(plik)
    h, w, _ = rgb.shape
    bialy = (rgb.min(-1) > 0.93)
    # największy prostokąt bieli: kolumny/wiersze z dużym udziałem bieli
    kol = bialy.mean(0); wie = bialy.mean(1)
    xs = np.where(kol > 0.35)[0]; ys = np.where(wie > 0.35)[0]
    return int(xs.min()) + 2, int(ys.min()) + 2, int(xs.max()) - 1, int(ys.max()) - 1


LIGI = {}
for k, (plik, box, nk) in ZRODLA_LIG.items():
    if box is None: box = auto_wycinek_bialego_pola(plik)
    warstwy, (w, h) = dolne_pole(plik, box, nk)
    # odfiltruj warstwę „ramki” (czerwony obrys przylegający do krawędzi wycinka): kontury dotykające brzegu
    czyste = []
    for kol, cs in warstwy:
        cs2 = [c for c in cs if not (c[:, 0].min() < 1.2 or c[:, 1].min() < 1.2 or c[:, 0].max() > w - 1.2 or c[:, 1].max() > h - 1.2)]
        if cs2: czyste.append((kol, cs2))
    bx = bbox([c for _, cs in czyste for c in cs])
    LIGI[k] = {"warstwy": czyste, "bbox": bx, "plik": plik, "box": box}
    print(f"{k}: wycinek {box}, warstwy {[(kol, len(cs)) for kol, cs in czyste]}", file=sys.stderr)


# Geometria oryginału (pomiar na kopia_assets/{1,2,3}liga.png w skali 184×200): czerwone pole całości, białe pole dolne
# (prostokąt + koło wokół emblematu), wordmark i emblemat z napisem w swoich prostokątach.
UKLAD = {"W": 184.0, "H": 200.0, "r": 5.0, "ramka": 4.0, "poleY": 103.0, "poleDol": 196.0, "kolo": [92.0, 129.5, 45.25],
         "znak": [14.0, 27.0, 170.0, 65.0], "emblemat": [58.5, 94.25, 125.5, 186.75]}
# Śliniak (Podręcznik 2025/26: czerwony prostokąt z białym znakiem, ≤96 cm²; przykład z grafiki ≈ 70×24 → 2,9:1)
SLINIAK = {"W": 290.0, "H": 100.0, "r": 6.0, "znakH": 46.0}


def warstwy_ligi(k):
    """Warstwy dolnego pola (emblemat + „N LIGA”) w układzie 184×200 pod znakiem Betclic."""
    L = LIGI[k]; x0, y0, x1, y1 = L["bbox"]
    ex0, ey0, ex1, ey1 = UKLAD["emblemat"]
    dw, dh = x1 - x0, y1 - y0
    s = min((ex1 - ex0) / dw, (ey1 - ey0) / dh)
    dx = (ex0 + ex1) / 2 - dw * s / 2 - x0 * s; dy = (ey0 + ey1) / 2 - dh * s / 2 - y0 * s
    return [[kol, d_sciezki(cs, dx, dy, s)] for kol, cs in L["warstwy"]]


def svg_ligi(k):
    """Naszywka ligi z polem znaku (podgląd; w grze to samo składa naszywkiWektorowe.ts → svgNaszywkiLigi)."""
    U = UKLAD; W, H = U["W"], U["H"]; b = U["ramka"]; cx, cy, cr = U["kolo"]
    zx0, zy0, zx1, zy1 = U["znak"]; zs = (zy1 - zy0) / 100; zw = ZNAK["w"] * zs
    parts = [f'<rect width="{W:.0f}" height="{H:.0f}" rx="{U["r"]}" fill="{BETCLIC_CZERWONY}"/>',
             f'<rect x="{b}" y="{U["poleY"]}" width="{W - 2 * b}" height="{U["poleDol"] - U["poleY"]}" rx="2" fill="#ffffff"/>',
             f'<circle cx="{cx}" cy="{cy}" r="{cr}" fill="#ffffff"/>',
             f'<path fill="#ffffff" transform="translate({(zx0 + zx1) / 2 - zw / 2:.2f} {zy0:.2f}) scale({zs:.5f})" d="{ZNAK["d"]}"/>']
    parts += [f'<path fill="{kol}" fill-rule="evenodd" d="{d}"/>' for kol, d in warstwy_ligi(k)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}">' + "".join(parts) + "</svg>"


def svg_sliniaka():
    U = SLINIAK; zs = U["znakH"] / 100; zw = ZNAK["w"] * zs
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {U["W"]:.0f} {U["H"]:.0f}"><rect width="{U["W"]:.0f}" height="{U["H"]:.0f}" rx="{U["r"]}" fill="{BETCLIC_CZERWONY}"/>'
            f'<path fill="#ffffff" transform="translate({(U["W"] - zw) / 2:.2f} {(U["H"] - U["znakH"]) / 2:.2f}) scale({zs:.5f})" d="{ZNAK["d"]}"/></svg>')


def svg_znaku(kolor):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ZNAK["w"]:.2f} 100"><path fill="{kolor}" d="{ZNAK["d"]}"/></svg>'


# ——— zapis TS ———
out = os.path.join(A.repo, "src/data/naszywkiWektor.ts")
with open(out, "w", encoding="utf-8") as f:
    f.write("// WYGENEROWANY: python3 -I scripts/naszywki-wektor/wektoryzuj.py — NIE edytować ręcznie.\n")
    f.write("// Wektorowe naszywki Betclic 1./2./3. Ligi Z POLEM ZNAKU (czerwone pole, białe pole z półkolem, ramka) i śliniak\n")
    f.write("// (czerwony prostokąt z białym znakiem). Rysunki: wordmark + emblemat z napisem. Składanie SVG: src/ui/naszywkiWektorowe.ts.\n")
    f.write(f"export const ZNAK_BETCLIC = {{ d: {json.dumps(ZNAK['d'])}, w: {ZNAK['w']}, h: 100 }} as const;\n")
    f.write(f"export const BETCLIC_CZERWONY = {json.dumps(BETCLIC_CZERWONY)};\n")
    f.write(f"export const UKLAD_NASZYWKI_LIGI = {json.dumps(UKLAD)} as const;\n")
    f.write(f"export const UKLAD_SLINIAKA = {json.dumps(SLINIAK)} as const;\n")
    f.write("/** Warstwy [kolor, ścieżka] emblematu z napisem „N LIGA” w układzie 184×200 (w białym polu naszywki). */\n")
    f.write("export const WARSTWY_LIG: Record<\"l1\" | \"l2\" | \"l3\", [string, string][]> = " + json.dumps({k: warstwy_ligi(k) for k in LIGI}, ensure_ascii=False) + ";\n")
print(f"zapisano {out} ({os.path.getsize(out) // 1024} kB)", file=sys.stderr)
warstwy_ts = {k: svg_ligi(k) for k in LIGI}

# ——— podglądy (inkscape → PNG) na różnych tłach ———
def png_z_svg(svg, plik, szer):
    p = plik.replace(".png", ".svg"); open(p, "w").write(svg)
    os.system(f'inkscape "{p}" --export-type=png --export-filename="{plik}" -w {szer} >/dev/null 2>&1')

png_z_svg(svg_znaku(BETCLIC_CZERWONY), os.path.join(POD, "znak_czerwony.png"), 1200)
png_z_svg(svg_znaku("#ffffff"), os.path.join(POD, "znak_bialy.png"), 1200)
png_z_svg(svg_sliniaka(), os.path.join(POD, "sliniak.png"), 870)
for k in LIGI: png_z_svg(warstwy_ts[k], os.path.join(POD, f"{k}.png"), 736)
print("podglądy:", POD, file=sys.stderr)

# ——— zasoby UI (LogoLigi): PNG ×3 z wektora (z polem znaku, ostre; tylko z --zasoby) ———
if "--zasoby" in sys.argv:
    for k, plik in (("l1", "1liga.png"), ("l2", "2liga.png"), ("l3", "3liga.png")):
        cel = os.path.join(A.repo, "assets/ligi", plik)
        png_z_svg(warstwy_ts[k], os.path.join(POD, f"zasob_{k}.png"), 552)
        Image.open(os.path.join(POD, f"zasob_{k}.png")).convert("RGBA").save(cel, optimize=True)
        print("zasób:", cel, file=sys.stderr)
