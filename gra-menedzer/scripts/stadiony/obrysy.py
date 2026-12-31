#!/usr/bin/env python3
"""2.4.0 STADIONY, etap A/B: prawdziwe obrysy trybun i boisk z OpenStreetMap (ODbL, © autorzy OpenStreetMap) dopasowane do klubów.

  python3 scripts/stadiony/obrysy.py <katalog osm_polska> [--raport plik.txt]  → src/data/obrysyStadionow.ts

Wejście: wiersze [rodzaj, szer, dł, [długość, szerokość] | null, obrys | null, tagi] (boiska, trybuny, stadiony, hale; plik .jsonl.gz na województwo) i współrzędne
i kierunek boiska z dane/obiekty.json. Dopasowanie tylko PEWNE: boisko o tych samych wymiarach (±3 m) najwyżej 170 m od obiektu klubu i jedyne takie w promieniu 40 m dalej;
bez wymiarów w obiekty.json — jedyne duże boisko do 60 m, a kierunek z największej bryły trybun.
Trybuna należy do boiska, gdy jej najbliższy punkt jest do 45 m od linii i żadne inne duże boisko nie jest bliżej.
Wyjście w metrach, układ boiska: początek w środku, x wzdłuż dłuższej osi, z w poprzek (układ gry); każda trybuna to wielokąt + dach (tag covered / roof) + poziomy (building:levels)."""
import base64, gzip, json, math, re, sys, glob, os
GRA = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))

def metry(lat0, lon0):
    kx, ky = 111320 * math.cos(math.radians(lat0)), 110574
    return lambda p: ((p[1] - lon0) * kx, (p[0] - lat0) * ky)

def ramka(pkt):
    """Najmniejszy prostokąt obejmujący wielokąt: (dł, szer, środek, kąt osi dłuższej)."""
    naj = None
    for i in range(len(pkt) - 1):
        a = math.atan2(pkt[i + 1][1] - pkt[i][1], pkt[i + 1][0] - pkt[i][0]); c, s = math.cos(a), math.sin(a)
        u = [x * c + y * s for x, y in pkt]; v = [-x * s + y * c for x, y in pkt]; w, h = max(u) - min(u), max(v) - min(v)
        if naj is None or w * h < naj[0]:
            m, n = (max(u) + min(u)) / 2, (max(v) + min(v)) / 2
            naj = (w * h, max(w, h), min(w, h), (m * c - n * s, m * s + n * c), a if w >= h else a + math.pi / 2)
    return naj[1:]

def od_prostokata(p, L, W):
    return math.hypot(max(0, abs(p[0]) - L / 2), max(0, abs(p[1]) - W / 2))

def w_srodku(p, q):
    w = False
    for i in range(len(p)):
        a, b = p[i], p[i - 1]
        if (a[1] > q[1]) != (b[1] > q[1]) and q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]: w = not w
    return w

# Kierunek boiska tam, gdzie misa jest prawie kwadratowa i nie da się go odczytać z bryły (stopnie od wschodu, przybliżenie do wyboru właściwej osi) — z położenia nazwanych trybun na mapie.
KIERUNKI = {"Lech Poznań": 75}

def main():
    dane, raport = sys.argv[1], (sys.argv[sys.argv.index("--raport") + 1] if "--raport" in sys.argv else None)
    srodki = json.load(open(f"{GRA}/scripts/stadiony/dane/srodki_boisk.json", encoding="utf8"))  # dokładne środki (srodki_boisk.py)
    ob = json.load(open(f"{GRA}/scripts/stadiony/dane/obiekty.json", encoding="utf8")); B, T, siatka = [], [], {}
    for f in sorted(glob.glob(dane + "/*.jsonl.gz")):
        for l in gzip.open(f, "rt", encoding="utf8"):
            r, la, lo, wym, obr, tg = json.loads(l); sp = tg.get("sport", "soccer")
            if r == "boisko" and wym and re.search(r"soccer|football|multi", sp) and not re.search("table|american", sp): B.append((la, lo, wym, tg))
            elif r in ("trybuna", "stadion") and obr and len(obr) > 3 and (r == "trybuna" or tg.get("building") in ("stadium", "grandstand")): T.append((la, lo, obr, tg))
    for kl, L in (("b", B), ("t", T)):
        for i, x in enumerate(L): siatka.setdefault((kl, round(x[0] * 100), round(x[1] * 100)), []).append(i)
    blisko = lambda kl, la, lo: sorted({i for a in (-1, 0, 1) for b in (-1, 0, 1) for i in siatka.get((kl, round(la * 100) + a, round(lo * 100) + b), [])})
    # układ gry: x wzdłuż boiska, z w poprzek (z > 0 — trybuna główna S) i ten sam zwrot osi co otoczenie z OSM (drugi bajt danych: kąt 0–360)
    kier = {m[1]: base64.b64decode(m[2][:8])[1] / 256 * 360 for m in re.finditer(r'^\s*"([^"]+)": ?"([A-Za-z0-9+/=]+)"', open(f"{GRA}/src/data/otoczenieOsm.ts", encoding="utf8").read(), re.M)}
    wyn, brak = {}, {k: [] for k in ("bez boiska na mapie", "niepewne boisko", "niezgodne wymiary", "bez kierunku", "otoczenie w innym układzie", "bez obrysu trybun", "środek boiska przybliżony (do 12 m)")}
    for klub, o in sorted(ob.items()):
        la, lo = o["lat"], o["lon"]; m = metry(la, lo); b = o.get("boisko") or {}; dl, sz, kat = b.get("dl"), b.get("sz"), b.get("kat")
        kand = sorted((math.hypot(*m(B[i])), i) for i in blisko("b", la, lo) if B[i][2][0] >= 80 and math.hypot(*m(B[i])) < 250)
        if not kand: brak["bez boiska na mapie"].append(klub); continue
        if kat is not None:  # to samo boisko co w dane/obiekty.json: zgodne wymiary (współrzędne obiektu bywają środkiem budynku, nie boiska)
            zg = [(d, i) for d, i in kand if d < 170 and abs(B[i][2][0] - dl) < 3 and abs(B[i][2][1] - sz) < 3]
            if not zg: brak["niezgodne wymiary"].append(klub); continue
            if len(zg) > 1 and zg[1][0] < zg[0][0] + 40:  # dwa takie same boiska obok siebie: główne jest to, przy którym stoją trybuny
                il = lambda i: sum(math.hypot(q[0] - m(B[i])[0], q[1] - m(B[i])[1]) < 95 for j in blisko("t", la, lo) for q in map(m, T[j][2])); z2 = sorted(((il(i), i) for _, i in zg), reverse=True)
                if z2[0][0] < 8 or z2[0][0] < 3 * z2[1][0]: brak["niepewne boisko"].append(klub); continue
                zg = [(0, z2[0][1])]
            i = zg[0][1]
        else:
            if kand[0][0] > 60 or (len(kand) > 1 and kand[1][0] < kand[0][0] + 60): brak["niepewne boisko"].append(klub); continue
            i = kand[0][1]
        q = srodki.get(b.get("osm")); dokl = q and math.hypot(m(q)[0] - m(B[i])[0], m(q)[1] - m(B[i])[1]) < 25
        sx, sy = m(q if dokl else B[i]); dl, sz = q[2:4] if dokl else B[i][2]; kat = q[4] if dokl else kat; tr0 = [([m(q) for q in T[j][2]], T[j][3]) for j in blisko("t", la, lo)]; tr0 = [(p, g) for p, g in tr0 if min(math.hypot(x - sx, y - sy) for x, y in p) < 130]
        if not (85 <= dl <= 135 and 42 <= sz <= 92): brak["niezgodne wymiary"].append(klub); continue
        if kat is None:  # kierunek z największej bryły: oś, przy której trybuny nie wchodzą w boisko
            if not tr0: brak["bez kierunku"].append(klub); continue
            k, r0 = max(((p, ramka(p)) for p, _ in tr0), key=lambda z: z[1][0] * z[1][1]); opc = []
            for a in (r0[3], r0[3] + math.pi / 2):
                c, s_ = math.cos(-a), math.sin(-a); opc.append((sum(od_prostokata(((x - sx) * c - (y - sy) * s_, (x - sx) * s_ + (y - sy) * c), dl, sz) < 0.5 for p, _ in tr0 for x, y in p), a))
            opc.sort(); wokol = r0[0] / max(1, r0[1])
            if opc[0][0] == opc[1][0]:
                if klub in KIERUNKI: opc = sorted(((abs((math.degrees(a) - KIERUNKI[klub] + 90) % 180 - 90), a) for _, a in opc))
                elif wokol < 1.08: brak["bez kierunku"].append(klub); continue
                else: opc = [(0, r0[3])]
            kat = math.degrees(opc[0][1]) % 180
        kg = kier.get(klub, kier.get(re.sub(r"\s+(II|III)(?=\s|$)", "", klub)))
        if kg is None or abs((kg - kat + 90) % 180 - 90) > 4: brak["otoczenie w innym układzie"].append(klub); continue
        r_ = math.radians(kat) + (math.pi if 90 < (kg - kat) % 360 < 270 else 0)
        c, s_ = math.cos(-r_), math.sin(-r_); uk = lambda q: ((q[0] - sx) * c - (q[1] - sy) * s_, (q[0] - sx) * s_ + (q[1] - sy) * c); inne = [m(B[j]) for d, j in kand if j != i]; tr = []
        for p0, g in tr0:
            if g.get("location") == "underground": continue
            p = [uk(q) for q in p0]; d = min(od_prostokata(q, dl, sz) for q in p); mx, my = sum(q[0] for q in p0) / len(p0), sum(q[1] for q in p0) / len(p0)
            misa = w_srodku(p, (0, 0))
            if (d > 45 and not misa) or not misa and any(math.hypot(mx - x, my - y) < math.hypot(mx - sx, my - sy) - 5 for x, y in inne): continue
            e = {"p": [[round(x, 1), round(-y, 1)] for x, y in (p[:-1] if p0[0] == p0[-1] else p)]}
            if g.get("covered") in ("yes", "roof") or "roof" in g.get("building", "") or g.get("roof:shape") not in (None, "flat"): e["d"] = 1
            lv = re.match(r"\d+", g.get("building:levels", "")); h = re.match(r"\d+(\.\d+)?", g.get("height", ""))
            if lv and int(lv[0]) > 1: e["n"] = int(lv[0])
            if h: e["h"] = float(h[0])
            if e not in tr: tr.append(e)
        if not tr: brak["bez obrysu trybun"].append(klub)
        if not dokl: brak["środek boiska przybliżony (do 12 m)"].append(klub)
        w = {"b": [round(dl), round(sz)], "k": round(math.degrees(r_) % 360, 1)}
        if tr: w["t"] = tr
        wyn[klub] = w
    with open(f"{GRA}/src/data/obrysyStadionow.ts", "w", encoding="utf8") as f:
        f.write("// Prawdziwe obrysy trybun i wymiary boisk klubów — dane OpenStreetMap (ODbL, © autorzy OpenStreetMap). WYGENEROWANE: python3 scripts/stadiony/obrysy.py — nie edytować ręcznie.\n"
                "// Metry w układzie boiska: początek w środku, x wzdłuż dłuższej osi (kierunek k), z w poprzek (z > 0 — strona trybuny głównej S): układ gry i otoczenia. Tylko pewne dopasowania (zasady w skrypcie).\n"
                "export interface ObrysStadionu { /** boisko: długość, szerokość (m) */ b: [number, number]; /** kierunek dłuższej osi (stopnie od wschodu) */ k: number; /** trybuny: wielokąt, d — zadaszona, n — kondygnacje, h — wysokość (m) */ t?: { p: [number, number][]; d?: 1; n?: number; h?: number }[] }\n"
                "export const OBRYSY: Record<string, ObrysStadionu> = {\n")
        for k, v in wyn.items():
            if "t" in v: f.write(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))},\n")
        f.write("};\n")
    print(f"obiekty {len(ob)}, pewne boisko {len(wyn)}, z obrysem trybun {sum('t' in v for v in wyn.values())}", {k: len(v) for k, v in brak.items()})
    if raport: open(raport, "w", encoding="utf8").write("\n".join([f"{k}: {len(v)}" for k, v in brak.items()] + [f"{k}\t{x}" for k, v in brak.items() if not k.startswith("środek") for x in v]))
if __name__ == "__main__": main()
