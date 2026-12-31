"""Kluby, u których gra wskazuje boczne boisko, a obok stoi pełnowymiarowe boisko z trybunami (OpenStreetMap, ODbL).
  python3 scripts/stadiony/zle_boiska.py <katalog osm_polska>  → lista: szczebel, klub, odległość, punkty trybun przy obecnym i przy lepszym boisku, współrzędne lepszego"""
import glob, gzip, json, math, os, re, sys
TU = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, TU)
from obrysy import metry, od_prostokata
def main():
    ob = json.load(open(f"{TU}/dane/obiekty.json", encoding="utf8")); kl = {k["nazwa"]: k["poziom"] for k in json.load(open(f"{TU}/.cache/kluby.json", encoding="utf8"))}; pewne = json.load(open(f"{TU}/miejsca_pewne.json", encoding="utf8")); B, T = {}, {}
    for f in glob.glob(sys.argv[1] + "/*.jsonl.gz"):
        for l in gzip.open(f, "rt", encoding="utf8"):
            r, la, lo, wym, obr, tg = json.loads(l); k = (round(la * 100), round(lo * 100))
            if r == "boisko" and wym and 88 <= wym[0] <= 125 and 50 <= wym[1] <= 85 and re.search("soccer|football|multi", tg.get("sport", "soccer")): B.setdefault(k, []).append((la, lo, wym))
            elif obr and (tg.get("building") in ("grandstand", "stadium") or tg.get("leisure") == "bleachers"): T.setdefault(k, []).append(obr)
    wyn = []
    for n, o in ob.items():
        if o.get("wspolny") or n in pewne: continue
        la, lo = o["lat"], o["lon"]; m = metry(la, lo); k = (round(la * 100), round(lo * 100)); obok = lambda D: [x for a in (-1, 0, 1) for b in (-1, 0, 1) for x in D.get((k[0] + a, k[1] + b), [])]
        pt = [m(q) for t in obok(T) for q in t[::max(1, len(t) // 12)]]; wokol = lambda p: sum(35 < math.hypot(x - p[0], y - p[1]) < 100 for x, y in pt)
        bo = sorted((math.hypot(*m(b)), wokol(m(b)), b) for b in obok(B) if math.hypot(*m(b)) < 350)
        if not bo or not pt: continue
        ter = bo[0]; naj = max(bo, key=lambda z: z[1])
        if naj is not ter and naj[1] >= 8 and naj[1] >= 3 * max(1, ter[1]): wyn.append((kl.get(n, 9), n, round(naj[0]), ter[1], naj[1], naj[2][0], naj[2][1]))
    for w in sorted(wyn): print(*w, sep="\t")
    print("razem", len(wyn))
if __name__ == "__main__": main()
