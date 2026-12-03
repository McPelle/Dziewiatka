"""Ranking FIFA mężczyzn z en.wikipedii (Module:SportsRankings/data/FIFA World Rankings — kopia publikacji inside.fifa.com)
→ .dane/ranking.json: [{kod, en, miejsce, pkt, konf, region}]."""
import json, os, re
TU = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(TU, ".dane")
t = open(os.path.join(B, "en_Module:SportsRankings_data_FIFA_World_Rankings.txt")).read()
rk = re.findall(r'\{\s*"([^"]+)",\s*(\d+),\s*(-?\d+),\s*([\d.]+)\s*\}', t.split("data.alias")[0])
alias = dict((b, a) for a, b in re.findall(r'\{\s*"([A-Z]{3})",\s*"([^"]+)"\s*\}', t.split("data.alias")[1].split("data.confederation")[0]))
konf = {}; region = {}
for nazwa, lista in re.findall(r'(\w+)\s*=\s*\{([^}]*)\}', t.split("data.confederation")[1]):
    for k in re.findall(r'"([A-Z]{3})"', lista):
        (konf if nazwa in ("AFC", "CAF", "CONCACAF", "CONMEBOL", "OFC", "UEFA") else region)[k] = nazwa
wyn = []
for en, m, _, p in rk:
    k = alias.get(en)
    if not k: print("brak kodu", en); continue
    wyn.append(dict(kod=k, en=en, miejsce=int(m), pkt=float(p), konf=konf.get(k), region=region.get(k)))
upd = re.search(r"data.updated\s*=\s*\{\s*day = (\d+),\s*month = '(\w+)',\s*year =(\d+)", t)
json.dump(dict(data=upd.groups(), druzyny=wyn), open(os.path.join(B, "ranking.json"), "w"), ensure_ascii=False)
print(len(wyn), upd.groups(), sum(1 for x in wyn if not x["konf"]))
print(" ".join(f"{x['kod']}={x['en']}" for x in wyn))
