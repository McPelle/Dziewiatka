import re, json, sys, os
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
R=re.compile(r"fbaicon\|([A-Z]{3})\}\}\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
os.makedirs(B, exist_ok=True)
STRONY=['2026–27 UEFA Champions League','2026–27 UEFA Europa League','2026–27 UEFA Conference League','2026–27 UEFA Champions League league phase','2026–27 UEFA Europa League league phase','2026–27 UEFA Conference League league phase']
for t,(tt,tx,q) in wiki.wikitekst(STRONY).items():
    open(f"{B}/comp_"+t.split(' ',1)[1].replace(' ','_').replace('–','-')+".txt","w").write(tx)
kluby={}
def dodaj(art,kraj,nazwa,puchar,etap):
    k=kluby.setdefault(art,{"artykul":art,"kraj3":kraj,"nazwaEn":nazwa or art,"udzial":[]})
    if (puchar,etap) not in [(u["puchar"],u["etap"]) for u in k["udzial"]]: k["udzial"].append({"puchar":puchar,"etap":etap})
for P,plik in [("LM","Champions_League"),("LE","Europa_League"),("LK","Conference_League")]:
    tx=open(f"{B}/comp_UEFA_{plik}_league_phase.txt").read()
    sek=tx.split("==Teams and seeding==")[1].split("\n==")[0]
    for kr,art,nz in R.findall(sek): dodaj(art,kr,nz,P,"faza ligowa")
    tx=open(f"{B}/comp_UEFA_{plik}.txt").read()
    sek=tx.split("===Teams===")[1].split("\n==")[0]
    etap=None
    for linia in sek.split("\n"):
        m=re.search(r"\[\[#([^|\]]+)\|",linia)
        if linia.startswith("!") and m: etap=m.group(1)
        for kr,art,nz in R.findall(linia): dodaj(art,kr,nz,P,"wejście: "+(etap or "?"))
json.dump(list(kluby.values()),open(f"{B}/lista.json","w"),ensure_ascii=False,indent=1)
fl=[k for k in kluby.values() if any(u["etap"]=="faza ligowa" for u in k["udzial"])]
print(len(kluby),"klubów;",len(fl),"w fazie ligowej")
