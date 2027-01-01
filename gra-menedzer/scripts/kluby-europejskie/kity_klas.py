"""Klasyfikacja kompletów z obrazów infoboksu (Commons, 38×59 px): kolor główny i drugi, wzór (pasy/obręcze/połówki/szarfa/
kratka/rękawy/gładki), kołnierz (V / okrągły) — tylko parametry; żadnych logotypów nie kopiujemy."""
import json, os, re, sys
import numpy as np
from PIL import Image

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
L = json.load(open(f"{B}/kluby_wiki.json"))


def plik(pre, pat):
    p = f"{B}/kitimg/" + re.sub(r"[^A-Za-z0-9_.-]", "_", f"{pre}{pat.replace(' ', '_')}.png")
    return p if os.path.exists(p) else None


def hexk(c):
    return "#%02x%02x%02x" % tuple(int(x) for x in c[:3])


def wczytaj(p, baza):
    im = Image.open(p).convert("RGBA")
    tlo = Image.new("RGBA", im.size, tuple(int(baza[i:i + 2], 16) for i in (1, 3, 5)) + (255,) if baza else (255, 255, 255, 255))
    tlo.alpha_composite(im)
    return np.array(tlo)[:, :, :3].astype(int)


def klastry(px, k=4):
    """Prosta kwantyzacja: grupowanie kolorów (odległość < 60) wg liczności."""
    kol = [tuple(x) for x in px.reshape(-1, 3)]
    grupy = []
    for c in kol:
        for g in grupy:
            if sum(abs(a - b) for a, b in zip(g["c"], c)) < 70:
                g["n"] += 1; g["s"] = [s + v for s, v in zip(g["s"], c)]; break
        else:
            grupy.append({"c": c, "n": 1, "s": list(c)})
    for g in grupy:
        g["c"] = tuple(s / g["n"] for s in g["s"])
    grupy.sort(key=lambda g: -g["n"])
    return grupy


def najblizszy(px, kolory):
    d = np.stack([np.abs(px - np.array(c)).sum(-1) for c in kolory], -1)
    return d.argmin(-1)


def przejscia(prof):
    s = (prof > 0.5).astype(int)
    return int(np.abs(np.diff(s)).sum())


def klasyfikuj(body, ramie, la=None):
    H, W, _ = body.shape
    obszar = body[14:52, 3:W - 3]  # bez kołnierza i dołu
    gr = klastry(obszar)
    tot = sum(g["n"] for g in gr)
    g1 = gr[0]
    g2 = gr[1] if len(gr) > 1 and gr[1]["n"] / tot >= 0.08 else None
    wyn = {"koszulka": hexk(g1["c"])}
    wzor = "gladki"
    if g2:
        wyn["kolor2"] = hexk(g2["c"])
        lab = najblizszy(obszar, [g1["c"], g2["c"]])
        sec = (lab == 1).astype(float)
        kol = sec.mean(0); wier = sec.mean(1)
        pk, pw = przejscia(kol), przejscia(wier)
        udz = g2["n"] / tot if sum(abs(a - b) for a, b in zip(g1["c"], g2["c"])) > 110 else 0  # tonalny nadruk ≠ wzór
        ys, xs = np.nonzero(sec)
        corr = abs(np.corrcoef(xs, ys)[0, 1]) if len(xs) > 10 and xs.std() > 0 and ys.std() > 0 else 0
        lewa, prawa = sec[:, : sec.shape[1] // 2].mean(), sec[:, sec.shape[1] // 2:].mean()
        if udz > 0.18 and pk >= 3 and pw >= 3 and kol.std() > 0.15 and wier.std() > 0.15:
            wzor = "kratka"
        elif udz > 0.18 and pk >= 3 and kol.std() > 0.25:
            wzor = "pasy"
        elif udz > 0.18 and pw >= 3 and wier.std() > 0.25:
            wzor = "pasyPoziome"
        elif udz and abs(lewa - prawa) > 0.7:
            wzor = "polowki"
        elif 0.12 < udz < 0.5 and corr > 0.55 and pk <= 2 and pw <= 2:
            wzor = "szarfa"
    if ramie is not None:
        ra = ramie[5:-5, 2:-2]
        gra = klastry(ra)
        cr = gra[0]["c"]
        # 2.4.0: biel w obrazku rękawa to zwykle tło wokół rękawa, nie materiał — liczy się tylko, gdy infobox (leftarm) też podaje biel
        tlo = min(cr) > 225 and not (la and min(int(la[i:i + 2], 16) for i in (0, 2, 4)) > 225)
        if not tlo and sum(abs(a - b) for a, b in zip(cr, g1["c"])) > 120 and wzor == "gladki":
            wzor = "rekawy"
            wyn["kolor2"] = hexk(cr)
    if wzor != "gladki":
        wyn["wzor"] = wzor
    # kołnierz: głębokość wycięcia szyi (biały obszar od góry) w osi vs obok
    def glebokosc(x):
        col = body[:16, x]
        d = 0
        for c in col:
            if (c > 245).all():
                d += 1
            else:
                break
        return d
    sr = W // 2
    gs, gb = max(glebokosc(sr - 1), glebokosc(sr)), (glebokosc(sr - 5) + glebokosc(sr + 4)) / 2
    if gs >= 3:
        wyn["kolnierz"] = "v" if gs >= gb + 3 else "okragly"
    return wyn


wyn = {}
for k in L:
    for nr, st in k["kit"].items():
        pb = plik("Kit_body", st.get("pattern_b") or "") if st.get("pattern_b") else None
        if not pb:
            continue
        pa = plik("Kit_left_arm", st.get("pattern_la") or "") if st.get("pattern_la") else None
        body = wczytaj(pb, "#" + st["body"] if re.fullmatch(r"[0-9A-Fa-f]{6}", st.get("body") or "") else None)
        ramie = wczytaj(pa, "#" + st["leftarm"] if re.fullmatch(r"[0-9A-Fa-f]{6}", st.get("leftarm") or "") else None) if pa else None
        try:
            r = klasyfikuj(body, ramie, st["leftarm"] if re.fullmatch(r"[0-9A-Fa-f]{6}", st.get("leftarm") or "") else None)
            for pat, pre, kol, pole in (("pattern_sh", "Kit_shorts", "shorts", "spodenki"), ("pattern_so", "Kit_socks", "socks", "getry")):
                if st.get(pat) and not st.get(kol):
                    pp = plik(pre, st[pat])
                    if pp:
                        im = Image.open(pp).convert("RGBA"); a = np.array(im)
                        px = a[a[:, :, 3] > 200][:, :3].astype(int)
                        if len(px) > 20:
                            r[pole] = hexk(klastry(px[:: max(1, len(px) // 400)].reshape(-1, 1, 3))[0]["c"])
            wyn[f"{k['qid']}|{nr}"] = r
        except Exception as e:
            print("błąd", k["artykul"], nr, e)
json.dump(wyn, open(f"{B}/kity_klas.json", "w"), indent=0)
print("sklasyfikowano", len(wyn))
if "--podglad" in sys.argv:
    for q in sys.argv[sys.argv.index("--podglad") + 1:]:
        for nr in "123":
            if f"{q}|{nr}" in wyn: print(q, nr, wyn[f"{q}|{nr}"])
