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
import siec, analiza, koduj, lokalizacja
from siec import log
G = os.path.abspath(os.path.join(TU, '..', '..'))
CACHE = os.path.join(TU, '.cache'); RAW = os.path.join(CACHE, 'raw'); DANE = os.path.join(TU, 'dane')
P_OBIEKTY = os.path.join(DANE, 'obiekty.json'); P_STATUS = os.path.join(DANE, 'status.json')
os.makedirs(RAW, exist_ok=True); os.makedirs(DANE, exist_ok=True)
_zapis = threading.Lock(); _maja = set()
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

def _odl(a, b): return lokalizacja.odl(a[0], a[1], b[0], b[1])

def inny_obiekt_rezerw(k, matka):
    """Czy źródło podaje rezerwom inny obiekt niż pierwszej drużynie (inny adres i inna nazwa stadionu)."""
    n = lokalizacja.norm
    ad, sd = n(lokalizacja.czysc_adres(k.get('adres') or '')), n(k.get('stadion') or '')
    if not ad and not sd: return False
    ad2, sd2 = n(lokalizacja.czysc_adres(matka.get('adres') or '')), n(matka.get('stadion') or '')
    return bool(ad and ad2 and ad != ad2 and not (ad in ad2 or ad2 in ad)) and bool(sd != sd2)

def gra_znajdzie_rezerwy(n, matka):
    """Gra (src/ui/three/otoczenieDane.ts) sama sięga po dane klubu macierzystego: nazwa bez pierwszego „ II”/„ III”."""
    import re
    return re.sub(r'\s+(II|III)(?=\s|$)', '', n, count=1) == matka

def przetworz_klub(k, obiekty, status, ile_w_miescie, zrodlo, odswiez, kluby_po_nazwie=None, popraw=False):
    n = k['nazwa']; raw = os.path.join(RAW, klucz(n) + '.json')
    if os.path.exists(raw) and not odswiez and not popraw: return 'ok'
    ob = obiekty.get(n, {})
    # rezerwy: obiekt pierwszej drużyny (chyba że źródło podaje inny)
    baza = lokalizacja.baza_rezerw(n)
    matka = kluby_po_nazwie.get(baza) if (baza and kluby_po_nazwie) else None
    if matka and n not in wczytaj(os.path.join(TU, 'miejsca_pewne.json'), {}) and not popraw and 'lat' not in ob and not inny_obiekt_rezerw(k, matka):
        mo = obiekty.get(baza)
        mraw = os.path.join(RAW, klucz(baza) + '.json')
        if mo and 'lat' in mo and (os.path.exists(mraw) or baza in _maja):
            nob = {x: v for x, v in mo.items() if x not in ('zapytanie', 'typ', 'pewnosc')}
            nob.update({'typ': 'rezerwy', 'dziedziczy': baza, 'zapytanie': baza})
            if os.path.exists(mraw) and not gra_znajdzie_rezerwy(n, baza):  # gra nie trafi sama — kopia otoczenia pod nazwą rezerw
                d = json.load(open(mraw, encoding='utf-8')); d['nazwa'] = n; d['poziom'] = k['poziom']
                tmp = raw + '.tmp'; json.dump(d, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); os.replace(tmp, raw)
            elif not gra_znajdzie_rezerwy(n, baza): nob = None
            if nob:
                with _zapis: obiekty[n] = nob
                log('ok (rezerwy → obiekt pierwszej drużyny)', k['poziom'], k['woj'], n, '←', baza)
                return 'ok'
    stary = dict(ob)
    if 'lat' not in ob or popraw:
        pewne = wczytaj(os.path.join(TU, 'miejsca_pewne.json'), {}).get(n)  # miejsce sprawdzone ręcznie (źródło przy wpisie) ma pierwszeństwo przed wyszukiwaniem
        z = {'lat': pewne['lat'], 'lon': pewne['lon'], 'zapytanie': pewne['zrodlo'], 'typ': 'sprawdzone', 'pewnosc': 'pewna'} if pewne else lokalizacja.lokalizuj(k, ile_w_miescie)
        if z == 'blad_sieci': return 'blad' if not popraw else 'ok'
        if popraw:  # poprawa układu: tylko gdy nowa lokalizacja wskazuje narysowane boisko
            if not z or 'osm' not in z: return 'ok'
            if 'lat' in stary and _odl((stary['lat'], stary['lon']), (z['lat'], z['lon'])) > 6000 and z.get('pewnosc') != 'pewna': return 'ok'
            ob = {}
        if not z and not popraw and status.get(n) != 'brak_lokalizacji':  # stara lokalizacja (v1) — tylko gdy jeszcze jej nie próbowano
            z0 = lokalizuj(k, ile_w_miescie)
            if z0: z = {'lat': z0[0], 'lon': z0[1], 'zapytanie': z0[2], 'typ': z0[3]}
        if not z: return 'brak_lokalizacji'
        ob = dict(z)
    lat, lon = ob['lat'], ob['lon']; osm_id = ob.get('boisko', {}).get('osm') or ob.get('osm')
    m = siec.pobierz_obszar(lat, lon, analiza.R, zrodlo)
    if not m: return 'blad' if not popraw else 'ok'
    if ob.get('wolne') and not ob.get('profil'):  # bez narysowanego boiska: wolne miejsce przy wskazanym punkcie (obiekt z profilu)
        p = lokalizacja.wolne_miejsce(lat, lon, m)
        if p and _odl(p, (lat, lon)) > 30:
            lat, lon = p; m2 = siec.pobierz_obszar(lat, lon, analiza.R, zrodlo)
            if m2: m = m2
            else: lat, lon = ob['lat'], ob['lon']
        ob['lat'], ob['lon'] = lat, lon; ob['profil'] = True; ob.pop('wolne', None)
    if osm_id and osm_id not in m[1]:  # boisko poza obszarem — pobierz jego obrys i wyśrodkuj ponownie
        g = siec.geometria_drogi(osm_id)
        if g:
            lat, lon = sum(a for a, _ in g) / len(g), sum(b for _, b in g) / len(g)
            m2 = siec.pobierz_obszar(lat, lon, analiza.R, zrodlo)
            if m2: m = m2; ob['lat'], ob['lon'] = lat, lon
    if 'boisko' not in ob and not ob.get('profil'):
        a = analiza.analiza_stadionu(lat, lon, m, osm_id)
        if a: ob.update(a); osm_id = a['boisko']['osm']
    if popraw and 'boisko' not in ob: return 'ok'
    ob.pop('osm', None)
    out = analiza.otoczenie(k, lat, lon, osm_id, m)
    if ob.get('profil') and out['boisko'] and out.get('osm'):  # przy wybranym miejscu jednak jest narysowane boisko
        a = analiza.analiza_stadionu(lat, lon, m, out['osm'])
        if a: ob.update(a); ob.pop('profil', None)
    tmp = raw + '.tmp'; json.dump(out, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); os.replace(tmp, raw)
    with _zapis: obiekty[n] = ob
    log('ok', ob.get('typ'), k['poziom'], k['woj'], n, '| budynki', len(out['b']), 'drzewa', len(out['drz']), '| boisko', 'tak' if out['boisko'] else 'nie (obiekt z profilu)' if ob.get('profil') else 'nie')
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

def raport(kluby, obiekty, status, razem_ot, rozm, ks, ob_n):
    """dane/raport.txt: liczby, podział na województwa i szczeble, sposób lokalizacji, kluby z obiektem z profilu, nieznalezione."""
    from collections import Counter, defaultdict
    ma_ot = set(koduj.wczytaj_otoczenie())
    def otoczenie(n):
        if n in ma_ot: return True
        o = obiekty.get(n, {})
        return bool(o.get('dziedziczy')) and gra_znajdzie_rezerwy(n, o['dziedziczy']) and o['dziedziczy'] in ma_ot
    def uklad(n): return 'boisko' in obiekty.get(n, {})
    nazwy = {k['nazwa'] for k in kluby}; po_n = {k['nazwa']: k for k in kluby}
    brak = sorted(k['nazwa'] for k in kluby if not otoczenie(k['nazwa']))
    w = [f'Stan: {time.strftime("%Y-%m-%d %H:%M")}', f'Klubów w grze: {len(kluby)}',
         f'Z prawdziwym otoczeniem (OSM): {sum(otoczenie(k["nazwa"]) for k in kluby)} (własne dane: {razem_ot}; rezerwy na obiekcie pierwszej drużyny: {sum(1 for k in kluby if otoczenie(k["nazwa"]) and k["nazwa"] not in ma_ot)})',
         f'Z układem obiektu (OSM): {sum(uklad(k["nazwa"]) for k in kluby)} (kształty trybun: {ks}, wpisy obiektów: {ob_n})',
         f'Otoczenie z OSM + obiekt z profilu (pewna lokalizacja, boiska brak na mapie OSM): {sum(1 for k in kluby if obiekty.get(k["nazwa"], {}).get("profil") and otoczenie(k["nazwa"]))}',
         f'Rozmiar danych otoczenia: {rozm / 1e6:.2f} MB (base64)', '',
         'Sposób lokalizacji: ' + ', '.join(f'{t}: {c}' for t, c in Counter(obiekty.get(k['nazwa'], {}).get('typ', '—') for k in kluby if otoczenie(k['nazwa'])).most_common()), '']
    for etyk, klucz_ in (('województwo', lambda k: k['woj'] or '?'), ('szczebel', lambda k: k['poziom'])):
        g = defaultdict(list)
        for k in kluby: g[klucz_(k)].append(k['nazwa'])
        w.append(f'{etyk:<22} {"kluby":>6} {"otoczenie":>10} {"układ":>7} {"brak":>6}')
        for x in sorted(g): w.append(f'{str(x):<22} {len(g[x]):>6} {sum(map(otoczenie, g[x])):>10} {sum(map(uklad, g[x])):>7} {sum(1 for n in g[x] if not otoczenie(n)):>6}')
        w.append('')
    prof = sorted(k['nazwa'] for k in kluby if obiekty.get(k['nazwa'], {}).get('profil') and otoczenie(k['nazwa']))
    w.append(f'Obiekt z profilu (otoczenie z OSM, boiska nie ma na mapie) ({len(prof)}):')
    w += [f'  {obiekty[n].get("typ")}: {n}' for n in prof]
    gn = sorted(k['nazwa'] for k in kluby if obiekty.get(k['nazwa'], {}).get('gmina_niezgodna'))
    w.append(f'Stadion > 25 km od gminy z przynależności, lokalizacja potwierdzona v2 — do sprawdzenia gmina klubu ({len(gn)}):')
    w += [f'  {obiekty[n]["gmina_niezgodna"]} km: {n} (gm. {po_n[n].get("gmina", "?")})' for n in gn]
    w.append(f'Nieznalezione / błędy ({len(brak)}) — w grze dostają otoczenie proceduralne z DNA stadionu:')
    w += [f'  {status.get(k, "brak")}: {k}' for k in brak]
    tmp = os.path.join(DANE, 'raport.txt.tmp'); open(tmp, 'w', encoding='utf-8').write('\n'.join(w) + '\n'); os.replace(tmp, os.path.join(DANE, 'raport.txt'))
    return len(brak)

SLABE_TYPY = {'obiekt', 'obiekt2', 'adres', 'adres2', 'klub', 'miejscowosc', 'miejscowosc2', 'abceo+osm'}  # lokalizacja v1 i starsze
def kontrola(kluby, obiekty, status, a):
    """Stadion dalej niż ~25 km od gminy klubu (generatorPrzynaleznosci → przynaleznoscKlubu) = podejrzany. Dla każdego
    podejrzanego lokalizacja v2: wynik bliżej gminy albo niezależnie potwierdzony (nazwa/adres) zastępuje stary; stary
    z v1 bez potwierdzenia jest usuwany (klub wraca do „nieznalezionych”). Wynik: dane/kontrola_gmin.txt."""
    ile = lokalizacja.kluby_w_miejscowosci(kluby); po = {k['nazwa']: k for k in kluby}
    ot = koduj.wczytaj_otoczenie(); wiersze = []; zmiany = 0
    for k in sorted(kluby, key=lambda k: (k['poziom'], k['nazwa'])):
        n = k['nazwa']; o = obiekty.get(n)
        if os.path.exists(os.path.join(DANE, 'STOP')): break
        if not o or 'lat' not in o or o.get('dziedziczy'): continue
        try:
            d = lokalizacja.podejrzany(k, o['lat'], o['lon'])
            if d is None: continue
            z = lokalizacja.lokalizuj(k, ile.get(n, 1))
        except siec.NominatimNiedostepny: wiersze.append(f'Nominatim niedostępny — pominięty: {n}'); continue
        if z == 'blad_sieci': wiersze.append(f'błąd sieci: {n}'); continue
        dz = lokalizacja.podejrzany(k, z['lat'], z['lon']) if z else None
        if (not z or dz) and lokalizacja.gps_gminy(k):  # współrzędne z gry mogą wskazywać imiennika — szukaj wokół gminy
            z2 = lokalizacja.lokalizuj(dict(k, _wg_gminy=True), ile.get(n, 1))
            if z2 and z2 != 'blad_sieci' and lokalizacja.podejrzany(k, z2['lat'], z2['lon']) is None: z, dz = z2, None
        blisko_starego = z and _odl((z['lat'], z['lon']), (o['lat'], o['lon'])) < 2500
        if z and (dz is None or dz < d - 2000 or blisko_starego):  # nowa lokalizacja musi być bliżej gminy (albo potwierdzać starą)
            if blisko_starego:
                wiersze.append(f'zostaje ({d / 1000:.0f} km od gminy {k.get("gmina")} — lokalizacja potwierdzona v2: {z["typ"]}; do sprawdzenia gmina w przynależności): {n}')
                o['gmina_niezgodna'] = round(d / 1000); continue
            wiersze.append(f'poprawiony ({d / 1000:.0f} km → {(dz or 0) / 1000:.0f} km od gminy {k.get("gmina")}, {z["typ"]}){" — gmina do sprawdzenia" if dz else ""}: {n}')
            obiekty[n] = dict(z); nowy = True  # gotowa lokalizacja (także ta „wokół gminy”)
        elif o.get('typ') in SLABE_TYPY or not o.get('typ'):
            wiersze.append(f'usunięty ({d / 1000:.0f} km od gminy {k.get("gmina")}, stara lokalizacja {o.get("typ")} „{o.get("zapytanie", "")}”): {n}')
            obiekty.pop(n, None); status[n] = 'brak_lokalizacji'; nowy = False
        else:
            wiersze.append(f'zostaje ({d / 1000:.0f} km od gminy {k.get("gmina")}, {o.get("typ")}; v2 nic lepszego; gmina do sprawdzenia): {n}')
            o['gmina_niezgodna'] = round(d / 1000); continue
        raw = os.path.join(RAW, klucz(n) + '.json')
        if os.path.exists(raw): os.remove(raw)
        ot.pop(n, None); zmiany += 1
        if nowy:
            st = przetworz_klub(k, obiekty, status, ile.get(n, 1), a.zrodlo if a.zrodlo != 'mieszane' else 'api', True, po)
            status[n] = st
            if st != 'ok': obiekty.pop(n, None)
        log(wiersze[-1])
    koduj.zapisz_otoczenie(ot)  # bez usuniętych wpisów; nowe dopisze koduj_wszystko z pamięci podręcznej
    zapisz_json(P_STATUS, status); zapisz_json(P_OBIEKTY, obiekty)
    nazwy = {k['nazwa'] for k in kluby}
    n_, razem, rozm = koduj_wszystko(nazwy); ks, ob = koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
    raport(kluby, obiekty, status, razem, rozm, ks, ob)
    tmp = os.path.join(DANE, 'kontrola_gmin.txt.tmp')
    open(tmp, 'w', encoding='utf-8').write(f'Kontrola: stadion dalej niż {lokalizacja.PROG_GMINY // 1000} km od gminy klubu ({time.strftime("%Y-%m-%d %H:%M")})\n' + '\n'.join(wiersze) + '\n')
    os.replace(tmp, os.path.join(DANE, 'kontrola_gmin.txt'))
    log(f'kontrola: podejrzanych {len(wiersze)}, zmienionych {zmiany} (dane/kontrola_gmin.txt)')

def main():
    ap = argparse.ArgumentParser(description='Stadiony i otoczenie z OpenStreetMap → zasoby gry')
    g = ap.add_mutually_exclusive_group()
    g.add_argument('--brakujace', action='store_true', help='kluby bez danych otoczenia (domyślnie)')
    g.add_argument('--woj', help='tylko kluby województwa (np. "podkarpackie")')
    g.add_argument('--wszystkie', action='store_true')
    g.add_argument('--koduj', action='store_true', help='bez sieci: przekoduj pamięć podręczną i zapisz zasoby gry')
    g.add_argument('--popraw-uklad', action='store_true', help='kluby z otoczeniem, ale bez narysowanego boiska: szukaj boiska lokalizacją v2')
    g.add_argument('--kluby', nargs='+', help='tylko wskazane kluby (nazwy jak w grze)')
    g.add_argument('--kontrola', action='store_true', help='stadiony dalej niż 25 km od gminy klubu (przynależność TERYT): zlokalizuj ponownie (v2)')
    ap.add_argument('--odswiez', action='store_true', help='pobierz ponownie także kluby, które mają dane')
    ap.add_argument('--od-nowa', action='store_true', help='z --kluby: zapomnij dotychczasową lokalizację i zlokalizuj od nowa (v2)')
    ap.add_argument('--ponow', action='store_true', help='spróbuj ponownie klubów oznaczonych jako nieznalezione')
    ap.add_argument('--max-minut', type=float, default=0, help='limit czasu (po nim kończy bieżące kluby i zapisuje)')
    ap.add_argument('--watki', type=int, default=3)
    ap.add_argument('--zrodlo', choices=['mieszane', 'overpass', 'api'], default='mieszane', help='mieszane: co drugi klub z API /map, reszta z Overpass (szybciej, mniej limitów)')
    a = ap.parse_args()
    obiekty = wczytaj(P_OBIEKTY, {}); status = wczytaj(P_STATUS, {})
    kluby = lista_klubow(); nazwy = {k['nazwa'] for k in kluby}; po_nazwie = {k['nazwa']: k for k in kluby}
    if a.koduj:
        n, razem, rozm = koduj_wszystko(nazwy); ks, ob = koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
        raport(kluby, obiekty, status, razem, rozm, ks, ob)
        log(f'przekodowano {n}; otoczenie: {razem} klubów, {rozm / 1e6:.2f} MB; kształty: {ks}, obiekty: {ob}'); return
    if a.kontrola:
        kontrola(kluby, obiekty, status, a); return
    if a.kluby and a.od_nowa:
        ot = koduj.wczytaj_otoczenie()
        for n in a.kluby:
            obiekty.pop(n, None); ot.pop(n, None); status.pop(n, None)
            raw = os.path.join(RAW, klucz(n) + '.json')
            if os.path.exists(raw): os.remove(raw)
        koduj.zapisz_otoczenie(ot)
    maja = set(koduj.wczytaj_otoczenie()); _maja.update(maja)
    ile = lokalizacja.kluby_w_miejscowosci(kluby)
    if a.woj: wybor = [k for k in kluby if k['woj'] == a.woj]
    elif a.kluby: wybor = [po_nazwie[n] for n in a.kluby if n in po_nazwie]
    else: wybor = list(kluby)
    def potrzebny(k):
        n = k['nazwa']
        if a.odswiez or a.kluby: return True
        if a.popraw_uklad: return status.get(n) == 'ok' and 'boisko' not in obiekty.get(n, {}) and not obiekty.get(n, {}).get('dziedziczy') and not obiekty.get(n, {}).get('profil') and n in maja
        if n in maja or os.path.exists(os.path.join(RAW, klucz(n) + '.json')): return False
        o = obiekty.get(n, {})
        if o.get('dziedziczy') and gra_znajdzie_rezerwy(n, o['dziedziczy']) and o['dziedziczy'] in maja: return False  # gra weźmie dane matki
        return a.ponow or status.get(n) != 'brak_lokalizacji'
    wybor = [k for k in wybor if potrzebny(k)]
    # rezerwy po pierwszych drużynach (dziedziczą ich obiekt), w kolejności szczebli
    wybor.sort(key=lambda k: (lokalizacja.baza_rezerw(k['nazwa']) is not None, k['poziom'], k['woj'], k['nazwa']))
    log(f'klubów w grze: {len(kluby)}, z otoczeniem: {len(maja & nazwy)}, do zrobienia: {len(wybor)}')
    koniec = time.time() + a.max_minut * 60 if a.max_minut else None
    zrobione = [0]
    def praca(k):
        if koniec and time.time() > koniec or os.path.exists(os.path.join(DANE, 'STOP')): return  # plik dane/STOP = łagodne zatrzymanie
        zr = a.zrodlo if a.zrodlo != 'mieszane' else ('api' if hash(k['nazwa']) % 2 == 0 else 'overpass')
        try: st = przetworz_klub(k, obiekty, status, ile.get(k['nazwa'], 1), zr, a.odswiez or bool(a.kluby), po_nazwie, popraw=a.popraw_uklad)
        except siec.NominatimNiedostepny: st = 'blad' if not a.popraw_uklad else 'ok'
        except Exception as e:
            import traceback; log('wyjątek', k['nazwa'], str(e)[:120], traceback.format_exc().splitlines()[-3][:120]); st = 'blad' if not a.popraw_uklad else 'ok'
        with _zapis:
            status[k['nazwa']] = st; zrobione[0] += 1
            if st != 'ok': log(st, k['poziom'], k['woj'], k['nazwa'])
            if zrobione[0] % 10 == 0: zapisz_json(P_STATUS, status); zapisz_json(P_OBIEKTY, obiekty)
    try:
        nrez = [k for k in wybor if lokalizacja.baza_rezerw(k['nazwa']) is None]; rez = [k for k in wybor if lokalizacja.baza_rezerw(k['nazwa']) is not None]
        with ThreadPoolExecutor(a.watki) as ex: list(ex.map(praca, nrez))
        with ThreadPoolExecutor(a.watki) as ex: list(ex.map(praca, rez))
    except KeyboardInterrupt: log('przerwano — zapisuję')
    zapisz_json(P_STATUS, status); zapisz_json(P_OBIEKTY, obiekty)
    n, razem, rozm = koduj_wszystko(nazwy); ks, ob = koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
    nb = raport(kluby, obiekty, status, razem, rozm, ks, ob)
    log(f'GOTOWE: otoczenie {razem} klubów ({rozm / 1e6:.2f} MB), kształty {ks}, obiekty {ob}; nieznalezione/błędy: {nb} (dane/raport.txt)')

if __name__ == '__main__': main()
