"""P12: dopasowanie nazw bez herbu do klubów z Wikidanych z logo (P154/P94). Wejście: wd_kluby.csv, wd_logo.csv (zapytania SPARQL —
opis w scripts/herby-obce/README.md, sekcja P12), braki_kadry.json (scripts/herby-obce/braki.ts).
  python3 -I scripts/paczka-p12/kandydaci_wikidane.py scripts/herby-obce KATALOG_ROBOCZY   → KATALOG/p12/wd_dopasowane.json"""
import sys, os, json, csv, collections, urllib.parse
H=sys.argv[1]; S=sys.argv[2]
sys.path.insert(0,H)
from nazwy import luzny
K=json.load(open(H+'/.dane/kraje.json'))
Z=json.load(open(H+'/dane/zrodla.json')); N=json.load(open(H+'/dane/niedopasowane.json'))
B=json.load(open(S+'/p12/braki_kadry.json'))
uzyte=set(q for v in Z.values() for q in v.get('q',[]))
# nazwy docelowe: nazwa -> hinty krajów
cel={}
for n,v in N.items(): cel[n]=set(v.get('kraje') or [])
for b in B: cel.setdefault(b['nazwa'],set()); 
for b in B:
    if b.get('kraj'): cel[b['nazwa']].add(b['kraj'])
def kody(h):
    h=h.upper(); s={h}
    for q,c in K.items():
        if h in c: s|=set(c)
    if h in ('ENG','SCO','WAL','NIR','ANGLIA','SZKOCJA','WALIA'): s.add('GBR')
    return s
# wikidane
lab=collections.defaultdict(set); kraj={}
for r in csv.DictReader(open(S+'/p12/wd_kluby.csv')):
    q=r['c'].rsplit('/',1)[1]; lab[q].add(r['nm']); 
    if r['kraj']: kraj.setdefault(q,set()).add(r['kraj'])
logo=collections.defaultdict(list)
for r in csv.DictReader(open(S+'/p12/wd_logo.csv')):
    q=r['c'].rsplit('/',1)[1]; f=urllib.parse.unquote(r['logo'].rsplit('/',1)[1])
    pr=(0 if r['p'].endswith('P154') else 1, 0 if 'Preferred' in r['rank'] else 1)
    logo[q].append((pr,f))
idx=collections.defaultdict(set)
for q,ls in lab.items():
    if q not in logo: continue
    for l in ls: idx[luzny(l)].add(q)
wyn={}; powody=collections.Counter()
for n,h in cel.items():
    qs=idx.get(luzny(n),set())
    if not qs: powody['brak']+=1; continue
    if h:
        kk=set().union(*(kody(x) for x in h))
        qs={q for q in qs if kraj.get(q) and kraj[q]&kk}
        if not qs: powody['kraj']+=1; continue
    if len(qs)!=1: powody['niejedn']+=1; continue
    q=qs.pop()
    if q in uzyte: powody['q juz uzyty']+=1; continue
    ls=sorted(logo[q]); 
    if len({p for p,_ in ls if p==ls[0][0]})and len([1 for p,_ in ls if p==ls[0][0]])>1: powody['wiele logo']+=1; continue
    wyn[n]={'q':q,'plik':ls[0][1],'kraje':sorted(h),'etykiety':sorted(lab[q])[:5]}
    powody['ok']+=1
print(powody)
json.dump(wyn,open(S+'/p12/wd_dopasowane.json','w'),ensure_ascii=False,indent=1)
kad={b['nazwa'] for b in B}
print('kadry:',sum(1 for n in wyn if n in kad))
for n,v in list(wyn.items()):
    print(n,'|',v['kraje'],'|',v['etykiety'][:3],'|',v['plik'])
