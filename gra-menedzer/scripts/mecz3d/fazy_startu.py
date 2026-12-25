# Rozpiska startu sceny meczu (MeczGrany3D) z test_mecz_na_zywo.mjs FAZY=1: odcinki między fazami window.__startSceny,
# długie zadania (PerformanceObserver longtask) i zasoby (resource timing) na wspólnej osi czasu (ms od montażu sceny).
#   FAZY=1 [DLAW=4] node scripts/mecz3d/test_mecz_na_zywo.mjs  → $TMPDIR/fazy_<dławienie>_<czas>.json
#   python3 scripts/mecz3d/fazy_startu.py $TMPDIR/fazy_*.json
import json, sys, glob
for f in sys.argv[1:]:
    r = json.load(open(f)); t0 = r["t0"]; G = r["tGraj"]; fz = r["fazy"]
    pts = sorted([(v, k) for k, v in fz.items() if isinstance(v, (int, float)) and k not in ("t0abs",) and not k.startswith(("czekanie_", "planer_", "programy", "ms", "kompozytor", "materialy", "klucze"))])
    print(f"\n=== {f.split('/')[-1]}  montaż sceny {t0} ms, GRAJ {G} ms (względem montażu {G - t0:+d})")
    print("czekanie porcji:", {k: v for k, v in fz.items() if k.startswith("czekanie_")}, "planer:", {k: v for k, v in fz.items() if k.startswith("planer_")})
    print("1. klatka:", {k: fz.get(k) for k in ("msLogiki1", "msRysuj1", "programyPoKompilacji", "programyPoKl1")})
    prev = (0, "montaż")
    dl = r["dlugie"]; zas = r["zasoby"]
    print(f"{'odcinek':40s} {'od':>7s} {'do':>7s} {'czas':>7s} {'dł.zad':>7s} {'maks':>6s}  zasoby (największe)")
    for v, k in pts + [(10**9, "koniec")]:
        a, b = t0 + prev[0], t0 + min(v, 10**8)
        if k == "koniec": b = max(e[0] + e[1] for e in dl) if dl else a
        lt = [(s, d) for s, d in dl if s < b and s + d > a]; suma = sum(min(s + d, b) - max(s, a) for s, d in lt); mx = max([d for s, d in lt], default=0)
        zz = sorted([z for z in zas if a <= z["s"] < b], key=lambda z: -(z["k"] - z["s"]))[:3]
        print(f"{prev[1] + ' → ' + k:40s} {a - t0:7d} {b - t0:7d} {b - a:7d} {suma:7d} {mx:6d}  " + ", ".join(f"{z['n']}({z['sz']}kB,{z['k'] - z['s']}ms)" for z in zz))
        prev = (v, k)
    po = [(s, d) for s, d in dl if s >= G]; print("długie po GRAJ (start względem GRAJ:czas):", [(s - G, d) for s, d in po if d >= 300])
    zs = sorted(zas, key=lambda z: -(z["k"] - z["s"]))[:12]; print("najdłuższe zasoby:", [(z["n"], z["sz"], z["s"] - t0, z["k"] - z["s"]) for z in zs])
    print("zasoby: łącznie", len(zas), "szt.,", sum(z["sz"] for z in zas), "kB; ostatni koniec względem montażu", max(z["k"] for z in zas) - t0)
