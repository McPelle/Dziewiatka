"""P12: nazwy „plik odrzucony: nie pobrany” → plik z artykułu (pamięć .dane), licencja, czy jest w pamięci podręcznej.
  python3 -I scripts/paczka-p12/kandydaci_niepobrane.py scripts/herby-obce KATALOG_ROBOCZY   → KATALOG/p12/niepobrane.json"""
import sys,os,json,collections
H=sys.argv[1]; S=sys.argv[2]; sys.path.insert(0,H)
from siec import _klucz, wczytaj
from pobierz import adresy
N=json.load(open(H+'/dane/niedopasowane.json')); R=wczytaj('rozw.json'); L=wczytaj('logo.json'); I=wczytaj('pliki.json')
c=collections.Counter(); out={}
for n,v in N.items():
    if v['powod']!='plik odrzucony: nie pobrany': continue
    q=(R.get(n) or {}).get('q'); l=L.get(q) if q else None
    if not l: c['brak q/logo']+=1; continue
    k=f"{l['wiki']}|{l['plik']}"; f=I.get(k)
    if not f: c['brak pliki']+=1; continue
    ma=[u for u in adresy(f) if os.path.exists(_klucz(u))]
    st=('nonfree' if f.get('nonfree') else 'wolny', 'cache' if ma else 'brak')
    c[st]+=1
    out[n]={'q':q,'klucz':k,'nonfree':bool(f.get('nonfree')),'cache':ma[0] if ma else None,'adresy':adresy(f),'licencja':f.get('licencja'),'opis':f.get('opis'),'kraje':v.get('kraje',[])}
print(c)
json.dump(out,open(S+'/p12/niepobrane.json','w'),ensure_ascii=False,indent=1)
