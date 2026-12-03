import json, os, re, unicodedata, difflib
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
L=json.load(open(f"{B}/lista.json")); U=json.load(open(f"{B}/uefa_druzyny.json"))
def n(s):
    s=unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()
    s=re.sub(r"\(.*?\)","",s)
    s=re.sub(r"\b(fc|fk|f\.c\.|sk|sc|cf|ac|as|afc|nk|kf|ks|bk|if|ff|ik|cd|ud|rc|sv|vfb|vfl|tsg|rb|ssc|osc|kv|jk|pfc|hnk|gnk|bsc|ofk|fkf|ca|cs|cfr|sl|s\.k\.|club|de|football|futbol|calcio|1907|1909|1908|1900|1899|1904|1896|1893)\b","",s)
    return re.sub(r"[^a-z0-9]","",s)
druz=list(U["druzyny"].values())
wsp={m["member"]["id"]:m for m in U["wspolczynniki"]}
for m in U["wspolczynniki"]:
    if m["member"]["id"] not in U["druzyny"]: druz.append({"id":m["member"]["id"],"internationalName":m["member"]["internationalName"],"countryCode":m["member"]["countryCode"],"translations":{"displayOfficialName":{"EN":m["member"].get("displayOfficialName","")}}})
brak=[]
for k in L:
    kand=[d for d in druz if d.get("countryCode")==k["kraj3"]]
    best=None;bs=0
    for d in kand:
        for a in {d.get("internationalName",""),d.get("translations",{}).get("displayOfficialName",{}).get("EN",""),d.get("translations",{}).get("displayName",{}).get("EN","")}:
            for b in (k["nazwaEn"],k["artykul"]):
                if not a: continue
                r=difflib.SequenceMatcher(None,n(a),n(b)).ratio()
                if n(a) and (n(a) in n(b) or n(b) in n(a)): r=max(r,0.9)
                if r>bs: bs=r;best=d
    if best and bs>=0.6:
        k["uefaId"]=best["id"]; k["uefaNazwa"]=best.get("internationalName"); k["_dop"]=round(bs,2)
        w=wsp.get(best["id"])
        if w: k["wspUefa"]=w["overallRanking"]["totalValue"]; k["pozUefa"]=w["overallRanking"]["position"]
    else: brak.append((k["artykul"],k["kraj3"],best and best.get("internationalName"),round(bs,2)))
# poprawki ręczne (sprawdzone): Inter ≠ Milan, Crvena zvezda; duplikat artykułu (przekierowanie); id z największą liczbą zgłoszeń
import collections
Z=json.load(open(f"{B}/uefa_zawodnicy.json")); cnt=collections.Counter(z.get("clubId") for z in Z)
RECZ={"Inter Milan":"50138","Red Star Belgrade":"50069"}
po_q={}
for k in list(L):
    if k.get("qid") in po_q:
        for u in k["udzial"]:
            if u not in po_q[k["qid"]]["udzial"]: po_q[k["qid"]]["udzial"].append(u)
        L.remove(k); continue
    po_q[k.get("qid")]=k
for k in L:
    if k["artykul"] in RECZ: k["uefaId"]=RECZ[k["artykul"]]
    nm=U["druzyny"].get(k.get("uefaId"),{}).get("internationalName")
    alt=[d["id"] for d in U["druzyny"].values() if d["countryCode"]==k["kraj3"] and d["internationalName"]==nm]
    if alt:
        b=max(alt,key=lambda i:cnt[i])
        if cnt[b]>cnt.get(k.get("uefaId"),0): k["uefaId"]=b
    w=wsp.get(k.get("uefaId"))
    if w: k["wspUefa"]=w["overallRanking"]["totalValue"]; k["pozUefa"]=w["overallRanking"]["position"]
    k["uefaZaw"]=cnt.get(k.get("uefaId"),0)
json.dump(L,open(f"{B}/lista.json","w"),ensure_ascii=False,indent=1)
print("brak",len(brak)); [print(x) for x in brak]
for k in sorted(L,key=lambda k:k.get("_dop",0))[:40]:
    print(k.get("_dop"),k["artykul"],"->",k.get("uefaNazwa"))
