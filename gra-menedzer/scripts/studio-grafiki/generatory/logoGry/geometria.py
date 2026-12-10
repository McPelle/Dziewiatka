#!/usr/bin/env python3
"""Logo gry „Dziewiątka” — geometria 2D czterech wersji herbu (wspólne źródło dla Blendera i wektora Inkscape).

Każda wersja to lista warstw (wielokąty z dziurami w układzie 1024×1024 px, y w dół) z materiałem, wysokością i fazą.
Wynik: <wy>/ksztalty_<n>.json (czyta render.py w Blenderze) i <wy>/wektor_<n>.svg (płaska wersja wektorowa — favicon
i podgląd; render PNG przez Inkscape).
  python3 geometria.py <katalog_wyjścia>

„9” pochodzi z kroju Inter Display Black (SIL OFL) — kontur glifu spłaszczony fontTools, potem obróbka shapely
(obrys, wcięcie). Kształty tarcz są własne (bez wzorowania się na herbach klubów, lig ani marek).
"""
import json, math, os, sys
from functools import reduce
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon, MultiPolygon, Point, box, LineString
from shapely.affinity import scale as sscale, translate, rotate
from shapely.ops import unary_union

FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"


class PlaskiePioro(BasePen):
    """Pióro spłaszczające krzywe glifu do łamanych."""
    def __init__(self, gs, krok=24):
        super().__init__(gs); self.kontury = []; self.akt = []; self.krok = krok
    def _moveTo(self, p): self.akt = [p]
    def _lineTo(self, p): self.akt.append(p)
    def _curveToOne(self, a, b, c):
        p0 = self.akt[-1]
        for i in range(1, self.krok + 1):
            t = i / self.krok; u = 1 - t
            self.akt.append((u**3*p0[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t**3*c[0], u**3*p0[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t**3*c[1]))
    def _qCurveToOne(self, a, b):
        p0 = self.akt[-1]
        for i in range(1, self.krok + 1):
            t = i / self.krok; u = 1 - t
            self.akt.append((u*u*p0[0] + 2*u*t*a[0] + t*t*b[0], u*u*p0[1] + 2*u*t*a[1] + t*t*b[1]))
    def _closePath(self):
        if len(self.akt) > 2: self.kontury.append(self.akt)
        self.akt = []
    _endPath = _closePath


def glif(znak="9", wys=520, cx=512, cy=500, font=FONT, pochyl=0.0):
    f = TTFont(font); gs = f.getGlyphSet(); nazwa = f.getBestCmap()[ord(znak)]
    p = PlaskiePioro(gs); gs[nazwa].draw(p)
    g = reduce(lambda a, b: a.symmetric_difference(b), [Polygon(k).buffer(0) for k in p.kontury])
    x0, y0, x1, y1 = g.bounds
    s = wys / (y1 - y0)
    g = sscale(g, s, -s, origin=(0, 0))  # y w dół
    if pochyl:
        from shapely.affinity import skew
        g = skew(g, xs=pochyl, origin="centroid")
    x0, y0, x1, y1 = g.bounds
    return translate(g, cx - (x0 + x1) / 2, cy - (y0 + y1) / 2)


def bez(p0, p1, p2, p3, n=40):
    return [((1-t)**3*p0[0] + 3*(1-t)**2*t*p1[0] + 3*(1-t)*t*t*p2[0] + t**3*p3[0],
             (1-t)**3*p0[1] + 3*(1-t)**2*t*p1[1] + 3*(1-t)*t*t*p2[1] + t**3*p3[1]) for t in [i / n for i in range(1, n + 1)]]


def kw(p0, p1, p2, n=30):
    return [((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]) for t in [i / n for i in range(1, n + 1)]]


def tarcza_fala():
    """Tarcza z falistą „koroną” u góry (dwa łuki ze szczytem pośrodku) i ostrym, łagodnie wybrzuszonym dołem."""
    pts = [(150, 178)]
    pts += kw((150, 178), (331, 226), (512, 146))
    pts += kw((512, 146), (693, 226), (874, 178))
    pts += [(874, 470)]
    pts += bez((874, 470), (874, 720), (708, 862), (512, 960))
    pts += bez((512, 960), (316, 862), (150, 720), (150, 470))
    return Polygon(pts).buffer(0)


def tarcza_nowoczesna():
    """Tarcza „kapsuła”: płaska góra z zaokrąglonymi rogami, proste boki, łagodny klin u dołu."""
    pts = [(176, 150), (848, 150), (848, 560)]
    pts += bez((848, 560), (848, 760), (690, 880), (512, 962))
    pts += bez((512, 962), (334, 880), (176, 760), (176, 560))
    return Polygon(pts).buffer(-60, join_style=1).buffer(60, join_style=1)


def gwiazda(cx, cy, r, ri=None, obr=0.0):
    ri = ri or r * 0.42
    return Polygon([(cx + (r if i % 2 == 0 else ri) * math.sin(obr + i * math.pi / 5), cy - (r if i % 2 == 0 else ri) * math.cos(obr + i * math.pi / 5)) for i in range(10)])


def oczko(g9):
    """Wewnętrzna dziura (oczko) „9” — największy pierścień wewnętrzny."""
    geoms = g9.geoms if isinstance(g9, MultiPolygon) else [g9]
    dz = [Polygon(r) for p in geoms for r in p.interiors]
    return max(dz, key=lambda p: p.area) if dz else None


def warstwa(nazwa, geom, mat, z, wys, faza, **dod):
    geoms = geom.geoms if isinstance(geom, MultiPolygon) else [geom]
    return {"nazwa": nazwa, "mat": mat, "z": z, "wys": wys, "faza": faza,
            "wielokaty": [{"zew": [list(map(lambda v: round(v, 2), c)) for c in p.exterior.coords[:-1]],
                           "dziury": [[list(map(lambda v: round(v, 2), c)) for c in r.coords[:-1]] for r in p.interiors]} for p in geoms if not p.is_empty],
            **dod}


def wersja(n):
    """Zwraca (warstwy, dodatki, svg) dla wersji n."""
    W, dod = [], {}
    if n == 1:  # Złota tarcza: zielona emalia, wysoka złota 9 z piłką w oczku
        t = tarcza_fala(); pole = t.buffer(-30, join_style=2); linia = pole.buffer(-14, join_style=2)
        W.append(warstwa("rama", t.difference(pole), "zloto", 0.0, 0.34, 0.07))
        W.append(warstwa("tlo_ramy", pole, "zloto_ciemne", 0.0, 0.16, 0.0))
        W.append(warstwa("pole", linia, "emalia_ziel", 0.0, 0.22, 0.015))
        g9 = glif("9", 500, 512, 572)
        W.append(warstwa("dziewiec_cien", g9.buffer(16, join_style=1), "zloto_ciemne", 0.0, 0.30, 0.03))
        W.append(warstwa("dziewiec", g9, "zloto_satyna", 0.0, 0.62, 0.09))
        for i, x in enumerate((392, 512, 632)):
            W.append(warstwa(f"gwiazda{i}", gwiazda(x, 236 if i == 1 else 248, 27 if i == 1 else 21), "zloto", 0.0, 0.30, 0.04))
        o = oczko(g9); c = o.centroid
        dod["pilka"] = {"x": c.x, "y": c.y, "r": min(o.bounds[2] - o.bounds[0], o.bounds[3] - o.bounds[1]) / 2 * 0.98, "z": 0.24}
        dod["tlo"] = "granat_zloto"
    elif n == 2:  # Medal dziewięciu gwiazd: czarna emalia z giloszem, srebrna 9 w złotym obrysie
        R = 452; kolo = Point(512, 512).buffer(R, 256); pole = Point(512, 512).buffer(R - 46, 256)
        W.append(warstwa("rama", kolo.difference(pole), "zloto_rant", 0.0, 0.36, 0.06))
        W.append(warstwa("pole", pole, "emalia_czarna", 0.0, 0.2, 0.01))
        pierscien = Point(512, 512).buffer(R - 68, 256).difference(Point(512, 512).buffer(R - 78, 256))
        W.append(warstwa("pierscien", pierscien, "zloto", 0.0, 0.26, 0.004))
        for i in range(9):
            a = math.radians(-100 + i * 25)
            W.append(warstwa(f"gwiazda{i}", gwiazda(512 + 334 * math.sin(a), 512 - 334 * math.cos(a), 25, obr=a), "zloto", 0.0, 0.29, 0.035))
        g9 = glif("9", 470, 512, 548)
        W.append(warstwa("dziewiec_obrys", g9.buffer(20, join_style=1), "zloto", 0.0, 0.44, 0.06))
        W.append(warstwa("dziewiec", g9, "srebro_emalia", 0.0, 0.58, 0.05))
        dod["tlo"] = "noc_stadion"
    elif n == 3:  # Monolit: masywna szczotkowana 9 z bryły złota na murawie, piłka u stopy, nocny stadion
        g9 = glif("9", 640, 500, 470)
        W.append(warstwa("dziewiec", g9, "zloto_szczotk", 0.0, 1.5, 0.1, monolit=True))
        o = oczko(g9)
        dod["pilka"] = {"x": 712, "y": 760, "r": 104, "z": 0.0, "na_murawie": True}
        dod["murawa"] = True
        dod["tlo"] = "stadion_pelny"
    elif n == 4:  # Biało-czerwona: tarcza-kapsuła w chromie, emalia w barwach narodowych (cloisonné), granatowa 9 w chromie
        t = tarcza_nowoczesna(); pole = t.buffer(-30, join_style=1)
        W.append(warstwa("rama", t.difference(pole), "chrom", 0.0, 0.44, 0.11))
        W.append(warstwa("tlo_ramy", pole, "chrom_ciemny", 0.0, 0.14, 0.0))
        # skos: biel u góry, czerwień u dołu (linia ze spadkiem w prawo — własny podział, bez godła);
        # jak w prawdziwej odznace emaliowanej pola rozdzielają wypukłe druciki metalu (cloisonné): wzdłuż ramy i skosu
        gora = Polygon([(0, 0), (1024, 0), (1024, 440), (0, 600)])
        wnetrze = pole.buffer(-16, join_style=1)
        skos = LineString([(0, 600), (1024, 440)]).buffer(6, cap_style=2).intersection(pole)
        biel = wnetrze.intersection(gora).difference(skos.buffer(1)); czerw = wnetrze.difference(gora).difference(skos.buffer(1))
        W.append(warstwa("drut_ramy", pole.buffer(-3, join_style=1).difference(pole.buffer(-13, join_style=1)), "chrom", 0.0, 0.25, 0.03))
        W.append(warstwa("drut_skosu", skos, "chrom", 0.0, 0.25, 0.03))
        W.append(warstwa("biel", biel, "emalia_biel", 0.0, 0.21, 0.012))
        W.append(warstwa("czerwien", czerw, "emalia_czerw", 0.0, 0.21, 0.012))
        g9 = glif("9", 500, 512, 566, pochyl=-8)
        W.append(warstwa("dziewiec_cien", g9.buffer(30, join_style=1), "chrom_ciemny", 0.0, 0.3, 0.04))
        W.append(warstwa("dziewiec_obrys", g9.buffer(24, join_style=1).difference(g9.buffer(-6, join_style=1)), "chrom", 0.0, 0.66, 0.1))  # chromowany brzeg 9 (pierścień)
        W.append(warstwa("dziewiec", g9.buffer(-2, join_style=1), "lakier_granat9", 0.0, 0.6, 0.05))  # lakier wpuszczony w chrom (cień wewnętrzny)
        dod["tlo"] = "jednolite"
    return W, dod


def zaokr_kw(wciecie, prom):
    """Kwadrat 1024 z zaokrąglonymi rogami (jak maska ikony iOS, ok. 22% boku), wcięty o `wciecie` px."""
    return box(wciecie + prom, wciecie + prom, 1024 - wciecie - prom, 1024 - wciecie - prom).buffer(prom, 64)


def tlo_ikony(n):
    """Tło ikony aplikacji (5–9): pełny kwadrat (bez przezroczystości), motyw z gry i ramka zgodna z zaokrągleniem iOS
    (promień ≈ 22,4% boku). Herb v4 (bez zmian) dokłada komponuj.py. Wszystko własne — bez logo lig, marek i napisów."""
    W = []; pelny = box(-6, -6, 1030, 1030); R = 229
    rama = lambda w0, w1: zaokr_kw(w0, R - w0).difference(zaokr_kw(w1, R - w1))
    linia = lambda p, q, sz: LineString([p, q]).buffer(sz / 2, cap_style=2)
    if n == 5:  # Murawa nocą: lakierowane pasy koszenia, linie boiska (koło środkowe, linia środkowa), cienki chrom
        W.append(warstwa("plyta", pelny, "plyta_murawa", 0.0, 0.1, 0.0))
        kolo = Point(512, 512).buffer(318, 128).difference(Point(512, 512).buffer(306, 128))
        W.append(warstwa("linie", unary_union([kolo, linia((0, 512), (1024, 512), 12), Point(512, 512).buffer(14)]).intersection(zaokr_kw(30, R - 30)), "kreda", 0.0, 0.13, 0.004))
        W.append(warstwa("rama", rama(8, 32), "chrom", 0.0, 0.32, 0.09))
    elif n == 6:  # Siatka bramki: grafitowe tło, romby sieci z białego sznurka, gruba chromowana rama z rowkiem
        W.append(warstwa("plyta", pelny, "plyta_grafit_gladka", 0.0, 0.1, 0.0))
        nici = [linia((x, -40), (x + 1100, 1060), 5) for x in range(-1100, 1100, 58)] + [linia((x, 1060), (x + 1100, -40), 5) for x in range(-1100, 1100, 58)]
        pole_ = zaokr_kw(40, R - 40)  # każda nić osobno (wypełnienie krzywej z setkami dziur w Blenderze się sypie)
        for i, nic in enumerate(nici):
            c = nic.intersection(pole_)
            if not c.is_empty: W.append(warstwa(f"nic{i}", c, "sznurek", 0.0, 0.16, 0.02))
        W.append(warstwa("rama", rama(8, 54), "chrom", 0.0, 0.46, 0.14))
        W.append(warstwa("rowek", rama(62, 69), "chrom", 0.0, 0.2, 0.02))
    elif n == 7:  # Tablica taktyczna 1-4-4-2: matowa zielona tablica, białe linie, magnesy-pionki, rama z satynowanego aluminium
        W.append(warstwa("plyta", pelny, "tablica", 0.0, 0.1, 0.0))
        bo = box(120, 90, 904, 934); lin = bo.exterior.buffer(5)
        lin = unary_union([lin, linia((120, 512), (904, 512), 10), Point(512, 512).buffer(100, 64).exterior.buffer(5),
                           box(322, 90, 702, 230).exterior.buffer(5), box(322, 794, 702, 934).exterior.buffer(5)])
        W.append(warstwa("linie", lin, "kreda", 0.0, 0.12, 0.003))
        pion = [(512, 880)] + [(x, 760) for x in (190, 390, 634, 834)] + [(x, 540) for x in (170, 390, 634, 854)] + [(x, 250) for x in (400, 624)]
        for i, (x, y) in enumerate(pion):
            W.append(warstwa(f"pionek{i}", Point(x, y).buffer(38, 64), "emalia_biel" if i == 0 else "emalia_czerw", 0.0, 0.3, 0.06))
        W.append(warstwa("rama", rama(8, 50), "chrom_satyna", 0.0, 0.4, 0.1))
    elif n == 8:  # Droga od klasy C do Ekstraklasy: 10 stopni rosnących od lewej (C, B, A, okręgówka, V…I liga, Ekstraklasa), złoty szczyt
        W.append(warstwa("plyta", pelny, "plyta_granat", 0.0, 0.1, 0.0))
        for i in range(10):
            x0 = 96 + i * 85; h = 70 + i * 52
            W.append(warstwa(f"stopien{i}", box(x0, 930 - h, x0 + 66, 930), "zloto" if i == 9 else "chrom_satyna", 0.0, 0.18 + i * 0.012, 0.025))
        W.append(warstwa("rama", rama(8, 44), "chrom", 0.0, 0.42, 0.12))
        W.append(warstwa("zlota_linia", rama(52, 58), "zloto", 0.0, 0.2, 0.015))
    elif n == 9:  # Biało-czerwona rama: grafit z giloszem, chrom z pierścieniem bieli i czerwieni (druciki cloisonné)
        W.append(warstwa("plyta", pelny, "plyta_grafit", 0.0, 0.1, 0.0))
        W.append(warstwa("rama", rama(8, 44), "chrom", 0.0, 0.42, 0.12))
        W.append(warstwa("drut", rama(44, 100), "chrom", 0.0, 0.24, 0.02))
        W.append(warstwa("biel", rama(48, 70), "emalia_biel", 0.0, 0.22, 0.01))
        W.append(warstwa("czerwien", rama(75, 96), "emalia_czerw", 0.0, 0.22, 0.01))
    return W


KOL = {"zloto": "#e2b53e", "zloto_ciemne": "#8a6418", "zloto_rant": "#d9a933", "zloto_szczotk": "#e0b23e", "emalia_ziel": "#17643a",
       "emalia_czarna": "#121315", "chrom_satyna": "#b9c0c9", "srebro_emalia": "#eef1f6", "chrom": "#cfd6df", "chrom_ciemny": "#55606e", "emalia_biel": "#f4f4f2",
       "emalia_czerw": "#d0182f", "emalia_granat9": "#14213f", "lakier_granat9": "#14213f"}


def svg(W, dod):
    def sciezka(w):
        d = []
        for p in w["wielokaty"]:
            for k in [p["zew"]] + p["dziury"]:
                d.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in k) + " Z")
        return " ".join(d)
    el = []
    for w in W:
        el.append(f'<path d="{sciezka(w)}" fill="{KOL.get(w["mat"], "#888")}" fill-rule="evenodd"/>')
    p = dod.get("pilka")
    if p:
        el.append(f'<circle cx="{p["x"]:.1f}" cy="{p["y"]:.1f}" r="{p["r"]:.1f}" fill="#f5f5f5" stroke="#1b2333" stroke-width="{p["r"]*0.08:.1f}"/>')
        el.append(f'<path d="{" ".join("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in gwiazda(p["x"], p["y"], p["r"]*0.38, p["r"]*0.31).exterior.coords[:-1:2]) + " Z" for _ in [0])}" fill="#1b2333"/>')
    if dod.get("murawa"):
        el.insert(0, '<ellipse cx="512" cy="840" rx="400" ry="88" fill="#2f7d3c"/>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">' + "".join(el) + "</svg>"


if __name__ == "__main__":
    wy = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(wy, exist_ok=True)
    for n in (5, 6, 7, 8, 9):
        json.dump({"wersja": n, "warstwy": tlo_ikony(n), "ikona": True, "tlo": "jednolite"}, open(os.path.join(wy, f"ikona_tlo_{n}.json"), "w"))
    for n in (1, 2, 3, 4):
        W, dod = wersja(n)
        json.dump({"wersja": n, "warstwy": W, **dod}, open(os.path.join(wy, f"ksztalty_{n}.json"), "w"))
        open(os.path.join(wy, f"wektor_{n}.svg"), "w").write(svg(W, dod))
        print(n, len(W), "warstw", ", ".join(w["nazwa"] for w in W))
