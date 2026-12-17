"""Usuwa z kadr gry zawodników wciągniętych z NIE-pierwszych drużyn artykułu klubu (paczka „Kluby UEFA”, 9.12.2026).
parsuj.py brał listy {{fs player}} z sekcji „WDL squad” (drużyna kobiet Dundalk), „B squad” (DVSC Debrecen) i „Klubi 04 squad”
(rezerwy HJK), bo tytuł zawierał „squad”. Wzorzec ZLE w parsuj.py jest już poprawiony; ten skrypt czyści pliki gry BEZ pełnej
przebudowy (buduj.py nie odtwarza 1:1 plików z repo — zob. README kluby-uefa): zawodnik zostaje usunięty, gdy jego imię i nazwisko
występuje w artykule TYLKO w takiej sekcji, a nie w kadrze pierwszej drużyny ani na liście wypożyczonych. Usuwane są też jego
kariera (historia.ts) i uwagi (szczegoly.ts uwagiKadry). Artykuły: KC_DANE/art/<QID>.txt (pamięć podręczna pobierz_kluby.py).
Użycie: KC_DANE=<dane> [GRA=<repo>] python3 -I czysc_sekcje.py [--sucho]"""
import json, os, re, sys, unicodedata
TU = os.path.dirname(os.path.abspath(__file__))
KC = os.environ["KC_DANE"]
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
SUCHO = "--sucho" in sys.argv
src = open(os.path.join(TU, "..", "kluby-europejskie", "parsuj.py"), encoding="utf-8").read().split('if __name__ == "__main__":')[0]
P = {"__name__": "parsuj", "__file__": os.path.join(TU, "..", "kluby-europejskie", "parsuj.py")}
exec(compile(src, "parsuj.py", "exec"), P)
OBCE = re.compile(r"wdl|\bw\.?f\.?c\b|women|ladies|\bb squad|klubi.04", re.I)  # tylko sekcje, które przepuszczał stary wzorzec


def n(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())


L = json.load(open(f"{KC}/kluby_scal.json"))
MB = json.load(open(f"{KC}/mapa_baza.json"))
# zgłoszeni do UEFA 2026/27 przez TEN klub (lista A/B) zostają zawsze — to zawodnicy klubu
zgl = {}
for z in json.load(open(f"{KC}/uefa_zawodnicy.json")):
    t = z.get("translations") or {}
    zgl.setdefault(str(z.get("clubId")), set()).update({n(((t.get("firstName") or {}).get("EN") or "") + ((t.get("lastName") or {}).get("EN") or "")), n(z.get("internationalName"))})
usun = {}  # id klubu → set(normalizowane imię+nazwisko)
for k in L:
    kid = MB.get(k["qid"], [None])[0]
    p = os.path.join(KC, "art", f"{k['qid']}.txt")
    if not kid or not os.path.exists(p):
        continue
    tx = open(p, encoding="utf-8").read()
    pierwsza, wyp = P["kadra"](tx)
    dobre = {n(g["nazwa"]) for g in pierwsza + wyp}
    obce = set()
    for poz, tyt, a, b in P["sekcje"](tx):
        if OBCE.search(tyt):
            obce |= {n(g["nazwa"]) for g in P["gr"](tx[a:b])}
    x = obce - dobre - zgl.get(str(k.get("uefaId")), set())
    if x:
        usun[kid] = x

D = os.path.join(GRA, "src/data/kluby-europejskie")
REK = re.compile(r'^  ("(?:[^"\\]|\\.)*"): (.*?)(,?)$')
js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def wczytaj(nazwa):
    w = open(os.path.join(D, nazwa), encoding="utf-8").read().split("\n")
    return w, {json.loads(m.group(1)): i for i, l in enumerate(w) if (m := REK.match(l))}


Kw, Ki = wczytaj("kadry.ts")
Hw, Hi = wczytaj("historia.ts")
Sw, Si = wczytaj("szczegoly.ts")
zm = {"zawodnicy": 0, "historia": 0, "uwagi": 0}
for kid, imiona in usun.items():
    if kid not in Ki:
        continue
    i = Ki[kid]
    w = json.loads(REK.match(Kw[i]).group(2))
    zostaja = [z for z in w if n(f"{z[0]} {z[1]}") not in imiona]
    out = [z for z in w if n(f"{z[0]} {z[1]}") in imiona]
    if not out:
        continue
    print(f"{kid}: usuwam {len(out)} z {len(w)} — {', '.join(z[0] + ' ' + z[1] for z in out[:6])}{'…' if len(out) > 6 else ''}")
    Kw[i] = f"  {json.dumps(kid)}: {js(zostaja)},"
    zm["zawodnicy"] += len(out)
    for z in out:
        hk = f"{kid}|{z[1]}|{z[2]}"
        if hk in Hi and not any(y[1] == z[1] and y[2] == z[2] for y in zostaja):
            Hw[Hi[hk]] = None; zm["historia"] += 1
    if kid in Si:
        s = json.loads(REK.match(Sw[Si[kid]]).group(2))
        uw = s.get("uwagiKadry") or {}
        for z in out:
            if uw.pop(f"{z[1]}|{z[2]}", None) is not None:
                zm["uwagi"] += 1
        Sw[Si[kid]] = f"  {json.dumps(kid)}: {js(s)},"
if not SUCHO:
    for nazwa, w in (("kadry.ts", Kw), ("historia.ts", Hw), ("szczegoly.ts", Sw)):
        p = os.path.join(D, nazwa)
        open(p + ".tmp", "w", encoding="utf-8").write("\n".join(l for l in w if l is not None))
        os.replace(p + ".tmp", p)
print("usunięto:", zm, "(sucho)" if SUCHO else "")
