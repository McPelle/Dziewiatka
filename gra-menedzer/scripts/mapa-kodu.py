#!/usr/bin/env python3
# Mapa kodu: każdy plik źródłowy w jednej linii (liczba wierszy i pierwszy komentarz). python3 scripts/mapa-kodu.py
import os,re,collections
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
d=collections.defaultdict(list)
for r,dirs,fs in os.walk('src'):
    dirs.sort()
    for f in sorted(fs):
        if not f.endswith(('.ts','.tsx')): continue
        t=open(os.path.join(r,f),encoding='utf-8',errors='ignore').read().split('\n')
        o=next((re.sub(r'^\s*(//+|/\*+|\*)\s*','',l).replace('*/','').strip() for l in t[:25] if re.match(r'\s*(//|/\*|\*)\s*\S{3}',l)),'')
        d[r].append(f'- `{f}` ({len(t)}) {o[:110]}'.rstrip())
w=['# Mapa kodu (generowana: `python3 scripts/mapa-kodu.py`)','']
for k,v in d.items(): w+=[f'## {k}',*v,'']
open('docs/MAPA_KODU.md','w').write('\n'.join(w))
print(len(d),'folderów',sum(map(len,d.values())),'plików')
