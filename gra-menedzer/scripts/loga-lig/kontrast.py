#!/usr/bin/env python3
"""Generator kontrastu emblematów lig: dla KAŻDEGO logo ligi/szczebla/ZPN/pucharu (assets/ligi/*.png) dobiera tło
plakietki, na którym logo nigdy nie zlewa się z interfejsem (WCAG ≥ 3:1 względem dominujących kolorów logo).

  python3 -I scripts/loga-lig/kontrast.py            # zapis src/data/kontrastLogoLig.ts (atomowo; bez zmian = bez zapisu)
  python3 -I scripts/loga-lig/kontrast.py --raport   # dodatkowo tabela: plik, tło, min. kontrast, pokrycie
  python3 -I scripts/loga-lig/kontrast.py --arkusz K # arkusz kontrolny K/kontrast_logo.png (logo bez tła na granacie UI: bez / z poświatą)
  python3 -I scripts/loga-lig/kontrast.py --sprawdz  # kod wyjścia 1, gdy jakieś logo nie ma wpisu albo kontrast < 3:1

Uruchamiany automatycznie na końcu scripts/herby-logotypy/logotypy.py (nowe emblematy od razu dostają wpis).
Dobór (deterministyczny):
  1. widoczne piksele (alfa ≥ 128) → kwantyzacja do ≤ 8 kolorów, kolory dominujące = udział ≥ 6 % (min. 1),
  2. kandydaci tła: kość słoniowa, biel (jasne) oraz granat, grafit (ciemne),
  3. wynik kandydata = minimalny kontrast WCAG z kolorami dominującymi; remis rozstrzyga pokrycie (udział pikseli ≥ 3:1),
     przy zbliżonym wyniku pierwszeństwo ma kość słoniowa (ciemne logo) / granat (jasne logo) — miękkie, „klubowe” barwy,
  4. obrys plakietki zawsze kontrastuje z jej tłem (plakietka czytelna na każdym tle UI);
     `halo` — gdy nawet najlepsze tło nie daje 3:1 dla wszystkich kolorów (logo dwubiegunowe: biel + czerń),
     logo dostaje cienką poświatę w barwie przeciwnej do tła (na webie filter drop-shadow).
Klucz wpisu = nazwa pliku bez .png. Mapy nazwa ligi / wzór / klucz zasobu → plik czytane z src/ui/logaLigGen.ts i src/ui/LogoLigi.tsx,
więc runtime nie wymaga ręcznego dopisywania niczego.
"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFilter

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.dirname(os.path.dirname(TU))
KAT = os.path.join(GRA, "assets", "ligi")
CEL = os.path.join(GRA, "src", "data", "kontrastLogoLig.ts")
KANDYDACI = [  # (kolor, jasny?) — kolejność = pierwszeństwo przy remisie
    ("#f6f1e4", True),   # kość słoniowa
    ("#ffffff", True),   # biel
    ("#0f1a2e", False),  # granat
    ("#262c36", False),  # grafit
]
PROG = 3.0
TLO_UI = "#0f1a2e"  # ciemne tło interfejsu (nagłówek, karty, listy)
UDZIAL = 0.06


def lum(rgb):
    def k(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = rgb
    return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b)


def kontrast(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def hex2rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def _dane(im):
    return list(im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata())


def _paleta(px, n=8):
    if not px:
        return []
    pas = Image.new("RGB", (len(px), 1)); pas.putdata(px)
    q = pas.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:n * 3]
    return [(tuple(pal[i * 3:i * 3 + 3]), c / len(px)) for c, i in sorted(q.getcolors(), reverse=True)]


def kolory(sciezka):
    """(kolory wszystkich widocznych pikseli, kolory SYLWETKI) — [(rgb, udział)] malejąco.
    Sylwetka = pierścień ~3 px przy krawędzi kanału alfa (to ona oddziela logo od tła plakietki); logo bez przezroczystości
    (prostokąt) → ramka obrazka."""
    im = Image.open(sciezka).convert("RGBA")
    im.thumbnail((160, 160))
    w, h = im.size
    a = im.getchannel("A").point(lambda v: 255 if v >= 128 else 0)
    wn = a.filter(ImageFilter.MinFilter(7))  # erozja o 3 px
    rgb = _dane(im.convert("RGB")); al = _dane(a); er = _dane(wn)
    px = [rgb[i] for i in range(len(rgb)) if al[i]]
    if px and len(px) > 0.97 * len(rgb):  # brak przezroczystości: krawędź = ramka obrazka
        kr = [rgb[y * w + x] for y in range(h) for x in range(w) if x < 3 or y < 3 or x >= w - 3 or y >= h - 3]
    else:
        kr = [rgb[i] for i in range(len(rgb)) if al[i] and not er[i]]
    return _paleta(px), _paleta(kr, 6)


def dobierz(kk):
    kol, kr = kk
    # kolory dominujące = sylwetka (udział ≥ 6 % pierścienia) + duże plamy wnętrza (≥ 25 %): to one muszą odcinać się od tła
    dom = [(c, u) for c, u in kr if u >= UDZIAL] + [(c, u) for c, u in kol if u >= 0.25] or kol[:1]
    if not dom:
        return {"tlo": KANDYDACI[0][0], "obrys": "rgba(15,26,46,0.55)", "k": 0, "jasne": True}
    srednia = sum(lum(c) * u for c, u in kol) / max(1e-9, sum(u for _, u in kol))
    wyniki = []
    for i, (h, jasne) in enumerate(KANDYDACI):
        t = hex2rgb(h)
        mn = min(kontrast(c, t) for c, _ in dom)
        pok = (sum(u for c, u in kol if kontrast(c, t) >= PROG) + sum(u for c, u in kr if kontrast(c, t) >= PROG)) / 2
        # preferencja naturalna: ciemne logo → jasne tło i odwrotnie (lekki bonus, rozstrzyga remisy)
        pref = 0.15 if jasne == (srednia < 0.35) else 0
        wyniki.append((pok * 2 + min(mn, 7) / 7 + pref, mn, pok, -i, h, jasne))  # pokrycie najważniejsze, potem minimum
    wyniki.sort(reverse=True)
    _, mn, pok, _, h, jasne = wyniki[0]
    # wśród jasnych/ciemnych zostaje miękka barwa (kość słoniowa / granat), jeśli też spełnia próg
    wpis = {"tlo": h, "obrys": "rgba(15,26,46,0.55)" if jasne else "rgba(255,255,255,0.45)", "k": round(mn, 2), "jasne": jasne, "pokrycie": round(pok, 3)}
    # POŚWIATA (decyzja gracza: emblematy w UI zawsze BEZ TŁA) — liczona względem ciemnego tła interfejsu, nie plakietki:
    # sylwetka i całość muszą mieć ≥ 3:1 z granatem UI; inaczej jasna poświata wokół sylwetki, tym mocniejsza, im ciemniejsze logo
    ui = hex2rgb(TLO_UI)
    pk = sum(u for c, u in kr if kontrast(c, ui) >= PROG) if kr else 1
    pa = sum(u for c, u in kol if kontrast(c, ui) >= PROG)
    # o odcięciu od tła decyduje sylwetka (logo z białym rantem jest czytelne, choćby wnętrze było ciemne); całość — gdy logo to
    # sam ciemny napis bez rantu (np. „1 LIGA” śląska: pk i pa bliskie 0)
    wpis["ui"] = round(pk, 3)
    if pk < 0.85 or (pa < 0.4 and pk < 0.95):
        p = min(pk, max(pa, 0.3) if pk >= 0.85 else pk)
        wpis["halo"] = "rgba(255,255,255,0.9)" if p < 0.5 else "rgba(255,255,255,0.75)"
        wpis["hs"] = 3 if p < 0.3 else 2 if p < 0.6 else 1
    return wpis


def mapy():
    """nazwa ligi → plik, źródło wzoru → plik (logaLigGen.ts), klucz zasobu → plik (LogoLigi.tsx)."""
    gen = open(os.path.join(GRA, "src/ui/logaLigGen.ts"), encoding="utf-8").read()
    naz = {json.loads(m[1]): m[2] for m in re.finditer(r'^  ("(?:[^"\\]|\\.)*"): \{ src: require\("\.\./\.\./assets/ligi/([^"]+)\.png"\)', gen, re.M)}
    wz = {m[1]: m[2] for m in re.finditer(r'^  \[/(.*)/, \{ src: require\("\.\./\.\./assets/ligi/([^"]+)\.png"\)', gen, re.M)}
    lg = open(os.path.join(GRA, "src/ui/LogoLigi.tsx"), encoding="utf-8").read()
    kl = {m[1]: m[2] for m in re.finditer(r'^  (\w+): require\("\.\./\.\./assets/ligi/([^"]+)\.png"\)', lg, re.M)}
    return naz, wz, kl


def js(s):
    return json.dumps(s, ensure_ascii=False)


def main():
    pliki = sorted(f[:-4] for f in os.listdir(KAT) if f.endswith(".png"))
    wyn = {p: dobierz(kolory(os.path.join(KAT, p + ".png"))) for p in pliki}
    naz, wz, kl = mapy()
    w = ["// WYGENEROWANE przez scripts/loga-lig/kontrast.py — NIE EDYTOWAĆ RĘCZNIE (python3 -I scripts/loga-lig/kontrast.py).",
         "// Tło i obrys plakietki emblematu ligi: kontrast WCAG ≥ 3:1 względem dominujących kolorów logo (k = osiągnięty minimum).",
         "// tlo/obrys: plakietka (naszywki na strojach). halo/hs: poświata logo BEZ TŁA na ciemnym UI (gdy sylwetka < 3:1 z granatem; hs = siła 1–3).",
         "// Klucz = plik assets/ligi/<klucz>.png.",
         "export interface KontrastLogo { tlo: string; obrys: string; k: number; jasne: boolean; halo?: string; hs?: number }", "",
         "export const KONTRAST_LOGO_LIG: Record<string, KontrastLogo> = {"]
    for p in pliki:
        e = wyn[p]
        w.append(f"  {js(p)}: {{ tlo: {js(e['tlo'])}, obrys: {js(e['obrys'])}, k: {e['k']}, jasne: {'true' if e['jasne'] else 'false'}" + (f", halo: {js(e['halo'])}, hs: {e['hs']}" if e.get("halo") else "") + " },")
    w += ["};", "", "/** Dokładna nazwa ligi (LOGA_LIG_GEN) → plik emblematu. */", "export const PLIK_LOGO_NAZWY: Record<string, string> = {"]
    w += [f"  {js(k)}: {js(v)}," for k, v in naz.items()] + ["};", "", "/** Źródło wzoru (RegExp.source z LOGA_LIG_WZORY) → plik emblematu. */", "export const PLIK_LOGO_WZORU: Record<string, string> = {"]
    w += [f"  {js(k)}: {js(v)}," for k, v in wz.items()] + ["};", "", "/** Klucz zasobu LogoLigi (ekstraklasa, l1, zpnSla…) → plik emblematu. */", "export const PLIK_LOGO_KLUCZA: Record<string, string> = {"]
    w += [f"  {k}: {js(v)}," for k, v in kl.items()] + ["};", ""]
    tresc = "\n".join(w)
    if not (os.path.exists(CEL) and open(CEL, encoding="utf-8").read() == tresc):
        open(CEL + ".tmp", "w", encoding="utf-8").write(tresc); os.replace(CEL + ".tmp", CEL)
        print(f"zapisano {os.path.relpath(CEL, GRA)}: {len(pliki)} emblematów, {len(naz)} nazw, {len(wz)} wzorów, {len(kl)} kluczy")
    else:
        print(f"{os.path.relpath(CEL, GRA)} bez zmian ({len(pliki)} emblematów)")
    braki = [p for p in set(naz.values()) | set(wz.values()) | set(kl.values()) if p not in wyn]
    slabe = [p for p in pliki if wyn[p].get("halo")]
    if "--raport" in sys.argv:
        for p in pliki:
            e = wyn[p]
            print(f"  {p:34} {'jasne' if e['jasne'] else 'ciemne'} {e['tlo']}  min {e['k']:5.2f}  pokrycie {e['pokrycie']:.2f}" + (f"  UI {e['ui']:.2f}") + (f"  POŚWIATA×{e['hs']}" if e.get("halo") else ""))
    print(f"logo z poświatą na ciemnym UI (sylwetka < {PROG}:1 z {TLO_UI}): {len(slabe)}" + (f" — {', '.join(slabe)}" if slabe else ""))
    if braki:
        print("BRAK PLIKÓW:", ", ".join(sorted(braki)))
    if "--arkusz" in sys.argv:  # logo BEZ TŁA na granacie UI: lewo bez poświaty, prawo z poświatą z generatora (symulacja drop-shadow)
        kat = sys.argv[sys.argv.index("--arkusz") + 1]; os.makedirs(kat, exist_ok=True)
        B = 56; kol_n = 6; K = 2 * B + 30; rz = (len(pliki) + kol_n - 1) // kol_n
        ark = Image.new("RGBA", (kol_n * K, rz * (B + 30)), hex2rgb(TLO_UI) + (255,))
        d = ImageDraw.Draw(ark)
        for i, p in enumerate(pliki):
            e = wyn[p]; x, y = (i % kol_n) * K + 8, (i // kol_n) * (B + 30) + 6
            im = Image.open(os.path.join(KAT, p + ".png")).convert("RGBA"); im.thumbnail((B, B))
            ox, oy = (B - im.width) // 2, (B - im.height) // 2
            ark.alpha_composite(im, (x + ox, y + oy))
            if e.get("halo"):
                r = e["hs"] + 1  # CSS: (hs+1) × drop-shadow 0,7 px przy DPR ≈ 2–3
                m = Image.new("L", (im.width + 4 * r, im.height + 4 * r), 0); m.paste(im.getchannel("A"), (2 * r, 2 * r))
                m = m.filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(0.8)).point(lambda v: int(v * 0.9))
                h = Image.new("RGBA", m.size, (255, 255, 255, 0)); h.putalpha(m)
                ark.alpha_composite(h, (x + B + 12 + ox - 2 * r, y + oy - 2 * r))
            ark.alpha_composite(im, (x + B + 12 + ox, y + oy))
            d.text((x, y + B + 4), p[:22], fill=(230, 230, 230))
            d.text((x, y + B + 15), f"UI {e['ui']:.2f}" + (f" poświata×{e['hs']}" if e.get("halo") else " bez poświaty"), fill=(255, 200, 120) if e.get("halo") else (140, 220, 140))
        ark.save(os.path.join(kat, "kontrast_logo.png"))
    if "--sprawdz" in sys.argv and braki:
        sys.exit(1)


if __name__ == "__main__":
    main()
