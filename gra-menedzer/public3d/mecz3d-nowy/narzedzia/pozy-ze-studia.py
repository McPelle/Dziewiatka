#!/usr/bin/env python3
# python3 narzedzia/pozy-ze-studia.py — wypisuje programy póz ze studia ruchu (scripts/studio-ruchu/ruch/pozy_*.py, te same, z których powstały klipy gry) do silnik/ruch/akcjeStudia.ts.
# Potrzebna biblioteka mathutils (pip install mathutils). Nic nie liczy od nowa: bierze pozy, długość, chwilę kontaktu i lot z katalogu klipów.
import os, sys, json
TU = os.path.dirname(os.path.abspath(__file__)); GRA = os.environ.get('GRA', os.path.join(TU, '../../..')); SKR = os.path.join(GRA, 'scripts')
sys.path[:0] = [os.path.join(SKR, 'silnik/ruch'), os.path.join(SKR, 'studio-ruchu/ruch')]
import pozy_pilkarz, pozy_bramkarz, pozy_sedzia, pozy_aaa
class Lot:
    def __init__(self, t0, t1, T, z0=-0.02, stopy=0.04): self.d = [t0, t1, z0, stopy]
    def __call__(self, u, w): pass
for m in (pozy_pilkarz, pozy_bramkarz, pozy_sedzia, pozy_aaa): m.lot_balistyczny = Lot
surowe = {}
K0 = pozy_pilkarz.Kat.a
def a(self, nazwa, klatki, pozy, grupa, opis, petla=False, nadpisz=None, lustrzane=False, kontakt=None, **kw):
    w = {'k': klatki, 'g': grupa}
    if petla: w['petla'] = 1
    if kontakt is not None: w['c'] = kontakt
    if isinstance(nadpisz, Lot): w['lot'] = nadpisz.d
    elif nadpisz: w['kod'] = 1
    if lustrzane: w['lustro'] = 1
    w['p'] = [[round(t, 4), {k: round(v, 4) for k, v in p.items()}] for t, p in pozy]; surowe[nazwa] = w
    k = K0(self, nazwa, klatki, pozy, grupa, opis, petla=petla, nadpisz=nadpisz, lustrzane=lustrzane, kontakt=kontakt, **kw)
    return k
pozy_pilkarz.Kat.a = a
from style import STYLE
leza = set()
for kat in (pozy_pilkarz.katalog_pilkarz, pozy_bramkarz.katalog_bramkarz, pozy_sedzia.katalog_sedzia_lawka, pozy_aaa.katalog_aaa):
    for k in kat(STYLE['neutralny'], ''):
        if getattr(k, 'lezy', False): leza.add(k.n)
for n, w in surowe.items():
    if n in leza or n + 'L' in leza: w['lezy'] = 1
def js(x):
    if isinstance(x, dict): return '{' + ','.join(f'{k}:{js(v)}' for k, v in x.items()) + '}'
    if isinstance(x, (list, tuple)): return '[' + ','.join(js(v) for v in x) + ']'
    if isinstance(x, str): return json.dumps(x, ensure_ascii=False)
    s = repr(round(float(x), 4)); s = s[:-2] if s.endswith('.0') else s
    return s.replace('0.', '.', 1) if s.startswith('0.') else s.replace('-0.', '-.', 1) if s.startswith('-0.') else s
wy = os.path.join(TU, '../silnik/ruch/akcjeStudia.ts')
open(wy, 'w', encoding='utf8').write('''// Programy póz ze studia ruchu — wygenerowane z scripts/studio-ruchu/ruch/pozy_*.py (narzedzia/pozy-ze-studia.py), nie edytować ręcznie. Z tych samych powstały klipy gry, więc ruch złożony na żywo i klip to ta sama rzecz.
// k — klatki (30 na s), g — grupa, c — chwila kontaktu z piłką (ułamek), lot — [start, lądowanie, z0, stopy], petla, lezy — kończy na ziemi, lustro — zapisany w lewo, w prawo przez odbicie, p — pozy.
import type { Klucz } from "./pozy";
export interface AkcjaStudia { k: number; g: string; c?: number; lot?: [number, number, number, number]; petla?: 1; lezy?: 1; lustro?: 1; kod?: 1; p: Klucz[] }
export const AKCJE: Record<string, AkcjaStudia> = {
''' + ''.join(f'  {n}: {js(w)},\n' for n, w in surowe.items()) + '};\n')
print(len(surowe), 'akcji,', os.path.getsize(wy), 'bajtów, z kodem:', [n for n, w in surowe.items() if 'kod' in w])
