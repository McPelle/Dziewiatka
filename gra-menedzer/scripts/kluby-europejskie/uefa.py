"""Zgłoszone składy UEFA 2026/27 (publiczne API comp.uefa.com, z którego korzysta uefa.com) + współczynniki klubowe."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
wiki.ODSTEP=0.6
wyn={}
for P,c in [("LM",1),("LE",14),("LK",2019)]:
    o=0; n=0
    while True:
        d=wiki.pobierz(f"https://comp.uefa.com/v2/players?competitionId={c}&seasonYear=2027&offset={o}&limit=100")
        if not isinstance(d,list) or not d: break
        for z in d:
            w=wyn.setdefault(z["id"],z); w.setdefault("_puchary",[])
            if P not in w["_puchary"]: w["_puchary"].append(P)
        n+=len(d); o+=100
        if len(d)<100: break
    print(P,n)
json.dump(list(wyn.values()),open(f"{B}/uefa_zawodnicy.json","w"),ensure_ascii=False)
kl=sorted({z.get("clubId") for z in wyn.values() if z.get("clubId")})
print("zawodników",len(wyn),"klubów",len(kl))
druz={}
for i in range(0,len(kl),40):
    d=wiki.pobierz("https://comp.uefa.com/v2/teams?teamIds="+",".join(kl[i:i+40])+"&language=EN")
    for t in d: druz[t["id"]]=t
coef=[]
o=1
while True:
    d=wiki.pobierz(f"https://comp.uefa.com/v2/coefficients?coefficientRange=OVERALL&coefficientType=MEN_CLUB&language=EN&page={o}&pagesize=100&seasonYear=2027")
    m=d.get("data",{}).get("members",[])
    if not m: break
    coef+=m; o+=1
    if o>8: break
json.dump({"druzyny":druz,"wspolczynniki":coef},open(f"{B}/uefa_druzyny.json","w"),ensure_ascii=False)
print("drużyn",len(druz),"wsp",len(coef))
