#!/usr/bin/env python3
"""Usuwa z gotowych danych fałszywe białe „rękawy” klubów (uzupelnienia.ts) i kadr (reprezentacje-zagraniczne/stroje.ts, kraje.ts). Parser obrazków z Wikipedii (kity_klas.py) brał białe TŁO obrazka rękawa
za materiał: z 35 klubów sprawdzonych na zdjęciach w oficjalnych sklepach prawdziwe były tylko te z listy PRAWDZIWE. Kadry: rozstrzyga pole infoboksu „leftarm” (u nas `rekawy`). Komplety z generatora (`generowany`) zostają.
Idempotentne; niczego innego w danych nie zmienia.   python3 -I scripts/kluby-europejskie/biale_rekawy.py"""
import json, os, re
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/data")
# arsenaldirect.arsenal.com, www.footyheadlines.com (Braga 26-27, zdjęcia), fcb.ch — sprawdzone 01.01.2027: białe rękawy potwierdzone
PRAWDZIWE = {("ENG-arsenal", "domowy"), ("POR-sporting-braga", "domowy"), ("SUI-fc-basel", "wyjazdowy")}
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
bialy = lambda h: bool(h) and min(int(h[i:i + 2], 16) for i in (1, 3, 5)) > 225


def popraw(x, kl="", rola=""):
    n = 0
    if isinstance(x, dict):
        if x.get("koszulka") and x.get("wzor") == "rekawy" and bialy(x.get("kolor2")) and not bialy(x.get("rekawy")) and not x.get("generowany") and (kl, rola) not in PRAWDZIWE:
            del x["wzor"]; n += 1
        for k, v in x.items(): n += popraw(v, kl, k)
    elif isinstance(x, list):
        for v in x: n += popraw(v, kl, rola)
    return n


p = os.path.join(SRC, "kluby-europejskie/uzupelnienia.ts"); W = open(p, encoding="utf-8").read().split("\n"); n = 0
for i, l in enumerate(W):
    if not l.strip().startswith('{"id"'): continue
    r = json.loads(l.strip().rstrip(",")); k = popraw(r, r["id"]); n += k
    if k: W[i] = "  " + js(r) + ("," if l.rstrip().endswith(",") else "")
if n: open(p, "w", encoding="utf-8").write("\n".join(W))
print("kluby:", n)
for f in ("stroje.ts", "kraje.ts"):
    p = os.path.join(SRC, "reprezentacje-zagraniczne", f); t = open(p, encoding="utf-8").read(); m = re.search(r'JSON\.parse\(("(?:[^"\\]|\\.)*")\)', t); d = json.loads(json.loads(m.group(1))); n = popraw(d)
    if n: open(p, "w", encoding="utf-8").write(t[:m.start(1)] + json.dumps(js(d), ensure_ascii=False) + t[m.end(1):])
    print(f, n)
