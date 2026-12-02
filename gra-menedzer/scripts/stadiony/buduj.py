#!/usr/bin/env python3
# Pipeline stadionów i ich otoczenia z OpenStreetMap (dane ODbL, © autorzy OpenStreetMap). Jedna komenda:
#   python3 scripts/stadiony/buduj.py --brakujace [--max-minut 15]   # tylko kluby bez danych (przyrostowo, wznawialnie)
#   python3 scripts/stadiony/buduj.py --woj "podkarpackie"             # wszystkie kluby województwa (brakujące)
#   python3 scripts/stadiony/buduj.py --wszystkie [--odswiez]          # cała gra (z --odswiez także te, które mają dane)
#   python3 scripts/stadiony/buduj.py --koduj                          # tylko przekodowanie pamięci podręcznej → zasoby gry
# Kroki dla klubu: lista z danych gry (kluby.ts) → lokalizacja (Nominatim ≤1/s, tylko jednoznaczne trafienia) → dane OSM
# obszaru ±300 m (Overpass albo API /map) → układ boiska/trybun/masztów (dane/obiekty.json → src/data/stadionyOsm.ts) i otoczenie
# (pamięć podręczna .cache/raw → src/data/otoczenieOsm.ts). Postęp: dane/status.json; raport: dane/raport.txt. Opis: README.md.
import argparse, json, os, sys, time, hashlib, subprocess, threading, base64
from concurrent.futures import ThreadPoolExecutor
TU = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, TU)
import siec, analiza, koduj
from siec import log
G = os.path.abspath(os.path.join(TU, '..', '..'))
CACHE = os.path.join(TU, '.cache'); RAW = os.path.join(CACHE, 'raw'); DANE = os.path.join(TU, 'dane')
P_OBIEKTY = os.path.join(DANE, 'obiekty.json'); P_STATUS = os.path.join(DANE, 'status.json')
os.makedirs(RAW, exist_ok=True); os.makedirs(DANE, exist_ok=True)
_zapis = threading.Lock()
def wczytaj(p, dom): return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else dom
def zapisz_json(p, d):
    tmp = p + '.tmp'; json.dump(d, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True); os.replace(tmp, p)
def klucz(n): return hashlib.md5(n.encode()).hexdigest()[:12]

def lista_klubow():
    p = os.path.join(CACHE, 'kluby.json')
    subprocess.run(['npx', 'tsx', os.path.join(TU, 'kluby.ts'), p], cwd=G, check=True, stdout=subprocess.DEVNULL)
    return json.load(open(p, encoding='utf-8'))

def lokalizuj(k, ile_w_miescie):
    """Jak osm.py/osm2.py: stadion+miasto, adres, nazwa klubu (z ograniczeniem do okolic miejscowości), w małych miejscowościach
    „stadion/boisko <miasto>”; na końcu — jedyne duże boisko piłkarskie w miejscowości. Zwraca (lat, lon, zapytanie, typ) albo None."""
    gps = k.get('gps'); pyt = []
    if k['stadion'] and k['stadion'] != k['nazwa']: pyt.append((f"{k['stadion']} {k['miasto']}", True))
    if k['adres']:
        import re
        pyt.append((k['adres'], True))
        ad = re.sub(r'^(ul\.|al\.|os\.|pl\.)\s*', '', k['adres'], flags=re.I); ad = re.sub(r'\d\d-\d\d\d\s*', '', ad)
        if ad != k['adres']: pyt.append((ad, True))
    if k['stadion'] and ' w ' in k['stadion']: pyt.append((k['stadion'].split(' w ')[0] + ' ' + k['miasto'], False))
    pyt += [(k['nazwa'], False), (f"{k['nazwa']} {k['miasto']}" if k['miasto'] not in k['nazwa'] else k['nazwa'] + ' stadion', False)]
    if ile_w_miescie <= 1: pyt += [(f"stadion {k['miasto']}", False), (f"boisko {k['miasto']}", False)]  # w miastach z wieloma klubami trafia w cudzy obiekt
    for q, adresowe in pyt:
        r = siec.nominatim(q, gps)
        sp = [x for x in r if x.get('class') == 'leisure' and x.get('type') in ('stadium', 'pitch', 'sports_centre', 'track')]
        sp.sort(key=lambda x: {'stadium': 0, 'sports_centre': 1, 'track': 2, 'pitch': 3}[x['type']])
        if sp: return float(sp[0]['lat']), float(sp[0]['lon']), q, 'obiekt'
        kl = [x for x in r if x.get('class') == 'club' and x.get('type') in ('sport', 'football')]  # siedziba klubu — zwykle przy stadionie
        if kl and not adresowe: return float(kl[0]['lat']), float(kl[0]['lon']), q, 'klub'
        if adresowe and r: return float(r[0]['lat']), float(r[0]['lon']), q, 'adres'
    if ile_w_miescie <= 1:
        r = [x for x in siec.nominatim(k['miasto'], gps) if x.get('class') == 'place' and x.get('type') in ('village', 'hamlet', 'town', 'suburb')]
        if r:
            lat, lon = float(r[0]['lat']), float(r[0]['lon']); m = siec.boiska_w_obszarze(lat, lon, 1200)
            if m and analiza.liczba_duzych_boisk(m) == 1:
                a = analiza.analiza_stadionu(lat, lon, m)
                if a:
                    nodes, ways, _ = m; refs = ways[a['boisko']['osm']][0]; pts = [nodes[x][:2] for x in refs if x in nodes]
                    return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts), k['miasto'], 'miejscowosc'
    return None

def przetworz_klub(k, obiekty, status, ile_w_miescie, zrodlo, odswiez):
    n = k['nazwa']; raw = os.path.join(RAW, klucz(n) + '.json')
    if os.path.exists(raw) and not odswiez: return 'ok'
    ob = obiekty.get(n, {})
    if 'lat' not in ob:
        z = lokalizuj(k, ile_w_miescie)
        if not z: return 'brak_lokalizacji'
        ob = {'lat': z[0], 'lon': z[1], 'zapytanie': z[2], 'typ': z[3]}
    lat, lon = ob['lat'], ob['lon']; osm_id = ob.get('boisko', {}).get('osm')
    m = siec.pobierz_obszar(lat, lon, analiza.R, zrodlo)
    if not m: return 'blad'
    if osm_id and osm_id not in m[1]:  # boisko poza obszarem — pobierz jego obrys i wyśrodkuj ponownie
        g = siec.geometria_drogi(osm_id)
        if g:
            lat, lon = sum(a for a, _ in g) / len(g), sum(b for _, b in g) / len(g)
            m2 = siec.pobierz_obszar(lat, lon, analiza.R, zrodlo)
            if m2: m = m2
    if 'boisko' not in ob:
        a = analiza.analiza_stadionu(lat, lon, m)
        if a: ob.update(a); osm_id = a['boisko']['osm']
    out = analiza.otoczenie(k, lat, lon, osm_id, m)
    json.dump(out, open(raw, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    with _zapis: obiekty[n] = ob
    log('ok', k['poziom'], k['woj'], n, '| budynki', len(out['b']), 'drzewa', len(out['drz']), '| boisko', 'tak' if out['boisko'] else 'nie')
    return 'ok'

def koduj_wszystko(kluby_nazwy=None):
    """Pamięć podręczna → base64; istniejące wpisy z TS zostają (gdy brak surowych danych)."""
    wyn = koduj.wczytaj_otoczenie(); n = 0
    for f in os.listdir(RAW):
        if not f.endswith('.json'): continue
        try: d = json.load(open(os.path.join(RAW, f), encoding='utf-8'))
        except ValueError: continue
        if kluby_nazwy is not None and d['nazwa'] not in kluby_nazwy: continue
        wyn[d['nazwa']] = base64.b64encode(koduj.koduj(d)).decode(); n += 1
    if kluby_nazwy is not None: wyn = {k: v for k, v in wyn.items() if k in kluby_nazwy}  # kluby usunięte z gry wypadają
    koduj.zapisz_otoczenie(wyn)
    return n, len(wyn), sum(len(v) for v in wyn.values())

def main():
    ap = argparse.ArgumentParser(description='Stadiony i otoczenie z OpenStreetMap → zasoby gry')
    g = ap.add_mutually_exclusive_group()
    g.add_argument('--brakujace', action='store_true', help='kluby bez danych otoczenia (domyślnie)')
    g.add_argument('--woj', help='tylko kluby województwa (np. "podkarpackie")')
    g.add_argument('--wszystkie', action='store_true')
    g.add_argument('--koduj', action='store_true', help='bez sieci: przekoduj pamięć podręczną i zapisz zasoby gry')
    ap.add_argument('--odswiez', action='store_true', help='pobierz ponownie także kluby, które mają dane')
    ap.add_argument('--ponow', action='store_true', help='spróbuj ponownie klubów oznaczonych jako nieznalezione')
    ap.add_argument('--max-minut', type=float, default=0, help='limit czasu (po nim kończy bieżące kluby i zapisuje)')
    ap.add_argument('--watki', type=int, default=3)
    ap.add_argument('--zrodlo', choices=['mieszane', 'overpass', 'api'], default='mieszane', help='mieszane: co trzeci klub z API /map, reszta z Overpass (szybciej, mniej limitów)')
    a = ap.parse_args()
    obiekty = wczytaj(P_OBIEKTY, {}); status = wczytaj(P_STATUS, {})
    kluby = lista_klubow(); nazwy = {k['nazwa'] for k in kluby}
    if a.koduj:
        n, razem, rozm = koduj_wszystko(nazwy); ks, ob = koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
        log(f'przekodowano {n}; otoczenie: {razem} klubów, {rozm / 1e6:.2f} MB; kształty: {ks}, obiekty: {ob}'); return
    maja = set(koduj.wczytaj_otoczenie())
    from collections import Counter
    ile = Counter(k['miasto'] for k in kluby)
    if a.woj: wybor = [k for k in kluby if k['woj'] == a.woj]
    else: wybor = list(kluby)
    def potrzebny(k):
        if a.odswiez: return True
        if k['nazwa'] in maja or os.path.exists(os.path.join(RAW, klucz(k['nazwa']) + '.json')): return False
        return a.ponow or status.get(k['nazwa']) != 'brak_lokalizacji'
    wybor = [k for k in wybor if potrzebny(k)]
    wybor.sort(key=lambda k: (k['poziom'], k['woj'], k['nazwa']))
    log(f'klubów w grze: {len(kluby)}, z otoczeniem: {len(maja & nazwy)}, do zrobienia: {len(wybor)}')
    koniec = time.time() + a.max_minut * 60 if a.max_minut else None
    zrobione = [0]
    def praca(k):
        if koniec and time.time() > koniec: return
        zr = a.zrodlo if a.zrodlo != 'mieszane' else ('api' if hash(k['nazwa']) % 3 == 0 else 'overpass')
        try: st = przetworz_klub(k, obiekty, status, ile[k['miasto']], zr, a.odswiez)
        except Exception as e: log('wyjątek', k['nazwa'], str(e)[:120]); st = 'blad'
        with _zapis:
            status[k['nazwa']] = st; zrobione[0] += 1
            if st != 'ok': log(st, k['poziom'], k['woj'], k['nazwa'])
            if zrobione[0] % 10 == 0: zapisz_json(P_STATUS, status); zapisz_json(P_OBIEKTY, obiekty)
    try:
        with ThreadPoolExecutor(a.watki) as ex: list(ex.map(praca, wybor))
    except KeyboardInterrupt: log('przerwano — zapisuję')
    zapisz_json(P_STATUS, status); zapisz_json(P_OBIEKTY, obiekty)
    n, razem, rozm = koduj_wszystko(nazwy); ks, ob = koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
    brak = sorted(k for k, v in status.items() if v != 'ok' and k in nazwy)
    with open(os.path.join(DANE, 'raport.txt'), 'w', encoding='utf-8') as f:
        f.write(f'Stan: {time.strftime("%Y-%m-%d %H:%M")}\nKlubów w grze: {len(kluby)}\nZ prawdziwym otoczeniem (OSM): {razem}\nZ układem obiektu (OSM): {ob}\n'
                f'Rozmiar danych otoczenia: {rozm / 1e6:.2f} MB (base64)\nNieznalezione / błędy ({len(brak)}) — w grze dostają otoczenie proceduralne z DNA stadionu:\n')
        for k in brak: f.write(f'  {status[k]}: {k}\n')
    log(f'GOTOWE: otoczenie {razem} klubów ({rozm / 1e6:.2f} MB), kształty {ks}, obiekty {ob}; nieznalezione/błędy: {len(brak)} (dane/raport.txt)')

if __name__ == '__main__': main()
