# Pkt 47 (sesja 2): sprawdzenie form odmiany z gry słownikiem Morfeusz 2 (IPI PAN, dane SGJP/Polimorf, licencja BSD-2:
# https://morfeusz.sgjp.pl/doc/license/). Narzędzie testowe — nie trafia do gry. Słowo nieznane słownikowi (tag „ign”)
# jest pomijane, nie liczone jako błąd. Wynik: odsetek form zgodnych + lista niezgodnych (forma nie jest tym przypadkiem
# tego słowa według słownika).   python -I sprawdzOdmiane.py zrzut.json [raport.json]
import json, sys
import morfeusz2

PRZ = {"D": "gen", "C": "dat", "B": "acc", "N": "inst", "Ms": "loc"}
m = morfeusz2.Morfeusz(expand_tags=True)
def interp(slowo):
    return [(a[2][1].split(":")[0].lower(), a[2][2]) for a in m.analyse(slowo)]
def znane(slowo):
    return any(t != "ign" for _, t in interp(slowo))
def zgodne(lemat, forma, p):
    lw, fw = lemat.split(), forma.split()
    if len(lw) != len(fw): return None
    for l, f in zip(lw, fw):
        if l == f and p in ("B",) : continue
        if not znane(l): return None
        iz = interp(f)
        if not any(lem == l.lower() and PRZ[p] in tag.split(":") for lem, tag in iz):
            # dopuszczamy przymiotnik w nazwie („Zielonej”): lemat przymiotnika = mianownik męski, więc sprawdzamy sam przypadek
            if not any(PRZ[p] in tag.split(":") and tag.startswith("adj") for _, tag in iz): return False
    return True
dane = json.load(open(sys.argv[1]))
wyn = {"ok": 0, "zle": [], "nieznane": 0}
for w in dane:
    z = zgodne(w["lemat"], w["forma"], w["p"])
    if z is None: wyn["nieznane"] += 1
    elif z: wyn["ok"] += 1
    else: wyn["zle"].append(w)
spr = wyn["ok"] + len(wyn["zle"])
print(f"sprawdzonych {spr}, zgodnych {wyn['ok']} ({100*wyn['ok']/max(1,spr):.1f}%), niezgodnych {len(wyn['zle'])}, nieznanych słownikowi {wyn['nieznane']}")
po = {}
for w in wyn["zle"]: po.setdefault(w["typ"], []).append(f"{w['lemat']} [{w['p']}] → {w['forma']}")
for t, l in po.items(): print(t, len(l), "·", " | ".join(l[:12]))
if len(sys.argv) > 2: json.dump(wyn, open(sys.argv[2], "w"), ensure_ascii=False)
