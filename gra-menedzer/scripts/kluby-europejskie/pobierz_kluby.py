import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
L=json.load(open(f"{B}/lista.json"))
w=wiki.wikitekst([k["artykul"] for k in L])
os.makedirs(f"{B}/art",exist_ok=True)
for k in L:
    if k["artykul"] in w:
        t,tx,q=w[k["artykul"]]; k["tytul"]=t; k["qid"]=q
        open(f"{B}/art/{q}.txt","w").write(tx)
    else: print("brak",k["artykul"])
json.dump(L,open(f"{B}/lista.json","w"),ensure_ascii=False,indent=1)
print(sum(1 for k in L if k.get("qid")))
