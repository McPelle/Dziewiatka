import json, re, os, difflib, unicodedata
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
G = os.path.join(os.environ.get("GRA") or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")), "src", "data", "kluby-europejskie", "baza.ts")
rows=re.findall(r'\["([^"]+)", "([^"]+)", "([^"]+)", "([A-Z]{3})", \[([^\]]*)\], (\d+)\]',open(G).read())
L=json.load(open(f"{B}/lista.json")); U=json.load(open(f"{B}/uefa_druzyny.json"))["druzyny"]
def n(s):
    s=unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()
    s=re.sub(r"\b(fc|fk|sk|sc|cf|ac|afc|nk|kf|ks|bk|if|ff|cd|rc|sv|pfc|hnk|gnk|club|de|cp|kv|vv|jk|osc)\b","",s)
    return re.sub(r"[^a-z0-9]","",s)
wyn={};brak=[]
RECZ={'Inter Milan':'ITA-internazionale','Sporting CP':'POR-sporting-cp-lisbon'}
for k in L:
    u=U.get(k.get("uefaId"),{})
    nazwy=[x for x in {k["nazwaEn"],k["artykul"],u.get("internationalName",""),u.get("translations",{}).get("displayOfficialName",{}).get("EN","")} if x]
    best=None;bs=0
    for r in rows:
        if r[3]!=k["kraj3"]: continue
        for a in nazwy:
            for b in (r[1],r[2]):
                s=difflib.SequenceMatcher(None,n(a),n(b)).ratio()
                if n(a)==n(b): s=1.0
                elif len(n(a))>=4 and len(n(b))>=4 and (n(a) in n(b) or n(b) in n(a)): s=max(s,0.88)
                if s>bs: bs,best=s,r
    if k['artykul'] in RECZ: wyn[k['qid']]=(RECZ[k['artykul']],1.0); continue
    if k['kraj3']=='POL': continue
    if best and bs>=0.72: wyn[k["qid"]]=(best[0],round(bs,2))
    else: brak.append((k["artykul"],k["kraj3"],best and best[2],round(bs,2)))
json.dump(wyn,open(f"{B}/mapa_baza.json","w"),indent=0)
print(len(rows),"w bazie;",len(wyn),"dopasowanych; brak",len(brak))
for x in brak: print(" ",x)
import collections
c=collections.Counter(v[0] for v in wyn.values()); print([x for x in c.items() if x[1]>1])
for q,(i,s) in sorted(wyn.items(),key=lambda x:x[1][1])[:25]: print(s,i,[k["artykul"] for k in L if k["qid"]==q])
