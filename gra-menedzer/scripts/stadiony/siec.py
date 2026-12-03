# Sieć: Nominatim (≤1 zapytanie/s), Overpass (lustra, maks. 2 równoległe zapytania), API OSM /map (≤1/s) — z czekaniem
# przy 429/509/503 i wątkobezpiecznym limitem na host. User-Agent ogólny (bez danych osobowych).
import hashlib, json, math, os, threading, time, urllib.parse, urllib.request, xml.etree.ElementTree as ET
UA = {'User-Agent': 'football-manager-game-map-import/1.0'}
OVERPASS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
_t = {}; _lock = {}; _martwe = {}; _glob = threading.Lock(); _ovp = threading.Semaphore(2); _ovp_ok = [0]
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def _host_lock(h):
    with _glob: return _lock.setdefault(h, threading.Lock())
def get(url, delay=1.1, data=None, timeout=120, proby=4):
    h = urllib.parse.urlparse(url).netloc
    for proba in range(proby):
        with _host_lock(h):
            d = time.time() - _t.get(h, 0)
            if d < delay: time.sleep(delay - d)
            _t[h] = time.time()
        try:
            req = urllib.request.Request(url, headers=UA, data=urllib.parse.urlencode(data).encode() if data else None)
            return urllib.request.urlopen(req, timeout=timeout).read(), 200
        except urllib.error.HTTPError as e:
            if e.code in (429, 509, 503, 502, 504):
                if proby == 1: return None, e.code  # lustro Overpass przeciążone — od razu inne źródło
                log('limit', h, e.code, 'czekam'); time.sleep(45 * (proba + 1)); continue
            return None, e.code
        except Exception as e:
            log('błąd sieci', h, str(e)[:80]); time.sleep(8)
    return None, 0

class NominatimNiedostepny(Exception):
    """Nominatim odmawia (limit/blokada) — klub NIE jest „nieznaleziony”, tylko do ponowienia."""
import contextlib, fcntl
@contextlib.contextmanager
def _nom_wspolny():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache', 'nominatim.lock')
    with open(p, 'a+') as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        try:
            f.seek(0); t = float(f.read() or 0); d = time.time() - t
            if d < 1.6: time.sleep(1.6 - d)
            yield
        finally:
            f.seek(0); f.truncate(); f.write(str(time.time())); f.flush(); fcntl.flock(f, fcntl.LOCK_UN)
_NOM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache', 'nominatim')
def nominatim(q, gps=None, okno=1.0, limit=8):
    """Nominatim (polityka OSMF: ≤1 zapytanie/s, uczciwy User-Agent, pamięć podręczna na dysku — to samo zapytanie nie idzie
    drugi raz). gps → wyniki ograniczone do okna ±0,09°×okno dł. / ±0,06°×okno szer. wokół miejscowości; okno=0 → bez okna."""
    par = {'q': q, 'format': 'json', 'limit': limit, 'countrycodes': 'pl', 'addressdetails': 0}
    if gps and okno: par.update({'viewbox': f'{gps[1]-0.09*okno},{gps[0]+0.06*okno},{gps[1]+0.09*okno},{gps[0]-0.06*okno}', 'bounded': 1})
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(par)
    os.makedirs(_NOM, exist_ok=True); pc = os.path.join(_NOM, hashlib.md5(url.encode()).hexdigest() + '.json')
    if os.path.exists(pc):
        try: return json.load(open(pc, encoding='utf-8'))
        except ValueError: pass
    r = None
    for proba in range(4):
        with _nom_wspolny():  # ≤1 zapytanie/s łącznie dla wszystkich procesów pipeline'u (blokada plikowa)
            b, kod = get(url, delay=1.2, proby=1)
        try: r = json.loads(b) if b else None
        except ValueError: r = None
        if r is not None: break
        r = photon(q, gps if (gps and okno) else None, okno, limit)  # Nominatim chwilowo odmawia — ten sam OSM przez Photon
        if r is not None: break
        log('nominatim i photon niedostępne', kod, '— czekam'); time.sleep(60 * (proba + 1))
    if r is None: raise NominatimNiedostepny(str(kod))
    tmp = pc + '.tmp'; json.dump(r, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False); os.replace(tmp, pc)
    return r

_RANGA = {'city': 16, 'town': 16, 'village': 19, 'hamlet': 20, 'suburb': 20, 'quarter': 20, 'neighbourhood': 22, 'isolated_dwelling': 22, 'locality': 25}
def photon(q, gps=None, okno=1.0, limit=8):
    """Zapasowy geokoder (Photon, dane OSM) w formacie wyników Nominatim; None, gdy niedostępny. Grzecznie: ≤1/s, cache wyżej."""
    par = {'q': q, 'limit': limit, 'lang': 'default'}
    if gps: par['bbox'] = f'{gps[1]-0.09*okno},{gps[0]-0.06*okno},{gps[1]+0.09*okno},{gps[0]+0.06*okno}'
    b, kod = get('https://photon.komoot.io/api/?' + urllib.parse.urlencode(par), delay=1.1, proby=1)
    try: js = json.loads(b) if b else None
    except ValueError: js = None
    if js is None: return None
    wyn = []
    for f in js.get('features', []):
        p = f.get('properties', {}); lon, lat = f['geometry']['coordinates'][:2]
        if p.get('countrycode', 'PL') != 'PL': continue
        kl, ty = p.get('osm_key', ''), p.get('osm_value', '')
        ranga = 30 if p.get('housenumber') or kl in ('building', 'leisure', 'amenity') else 26 if kl == 'highway' else _RANGA.get(ty, 16 if kl == 'boundary' else 25)
        dn = ', '.join(x for x in (p.get('name'), p.get('housenumber'), p.get('street'), p.get('district'), p.get('city'), p.get('county'), p.get('state'), p.get('postcode'), 'Polska') if x)
        wyn.append({'lat': str(lat), 'lon': str(lon), 'class': kl, 'type': ty, 'place_rank': ranga, 'name': p.get('name', ''), 'display_name': dn, 'zrodlo': 'photon'})
    return wyn

def bbox(lat, lon, r):
    dlat = r / 110540; dlon = r / (111320 * math.cos(math.radians(lat)))
    return lat - dlat, lon - dlon, lat + dlat, lon + dlon

# ——— wspólna struktura danych: nodes {id: (lat, lon, tags)}, ways {id: (refs, tags)}, rels [(members, tags)] ———
def z_xml(b):
    root = ET.fromstring(b); nodes = {}; ways = {}; rels = []
    for n in root.findall('node'): nodes[n.get('id')] = (float(n.get('lat')), float(n.get('lon')), {t.get('k'): t.get('v') for t in n.findall('tag')})
    for w in root.findall('way'): ways[w.get('id')] = ([nd.get('ref') for nd in w.findall('nd')], {t.get('k'): t.get('v') for t in w.findall('tag')})
    for rl in root.findall('relation'): rels.append(([(m.get('type'), m.get('ref'), m.get('role')) for m in rl.findall('member')], {t.get('k'): t.get('v') for t in rl.findall('tag')}))
    return nodes, ways, rels
def z_overpass(js):
    nodes = {}; ways = {}; rels = []
    def droga(wid, geom, tags):
        refs = []
        for i, g in enumerate(geom or []):
            if g is None: continue
            nid = f'{wid}_{i}'; nodes[nid] = (g['lat'], g['lon'], {}); refs.append(nid)
        if len(refs) > 2 and nodes[refs[0]][:2] == nodes[refs[-1]][:2]: refs[-1] = refs[0]
        ways[wid] = (refs, tags)
    for e in js.get('elements', []):
        if e['type'] == 'node': nodes[str(e['id'])] = (e['lat'], e['lon'], e.get('tags', {}))
        elif e['type'] == 'way': droga(str(e['id']), e.get('geometry'), e.get('tags', {}))
        elif e['type'] == 'relation':
            mem = []
            for i, m in enumerate(e.get('members', [])):
                if m['type'] == 'way' and m.get('geometry'):
                    wid = f"{m['ref']}"
                    if wid not in ways: droga(wid, m['geometry'], {})
                    mem.append(('way', wid, m.get('role', '')))
            rels.append((mem, e.get('tags', {})))
    return nodes, ways, rels

ZAPYTANIE = '''[out:json][timeout:90];(
way["building"]({b});relation["building"]({b});node["natural"="tree"]({b});
way["natural"~"^(tree_row|wood|water|scrub|heath|grassland|wetland|sand)$"]({b});relation["natural"~"^(wood|water)$"]({b});
way["landuse"]({b});relation["landuse"]({b});way["highway"]({b});way["railway"]({b});
way["barrier"~"^(fence|wall|hedge|retaining_wall)$"]({b});way["waterway"]({b});way["water"]({b});
way["leisure"]({b});relation["leisure"]({b});way["amenity"]({b});way["man_made"]({b});
node["man_made"~"^(water_tower|chimney|mast|tower|communications_tower|floodlight)$"]({b});node["power"~"^(tower|generator)$"]({b});
node["historic"~"^(wayside_shrine|wayside_cross|memorial)$"]({b});node["highway"~"^(street_lamp|bus_stop)$"]({b});
node["amenity"~"^(bench|waste_basket|bicycle_parking)$"]({b});node["leisure"="playground"]({b});node["light_source"]({b});
);out tags geom;'''
def overpass_json(zap, timeout=90):
    """Surowa odpowiedź Overpass (dict) dla gotowego zapytania — lustra po kolei; None, gdy żadne nie odpowiedziało."""
    with _ovp:
        for i in range(len(OVERPASS)):
            url = OVERPASS[(_ovp_ok[0] + i) % len(OVERPASS)]
            if _martwe.get(url, 0) >= 2: continue
            raw, kod = get(url, delay=0.5, data={'data': zap}, timeout=timeout, proby=1)
            if not raw and kod == 0: _martwe[url] = _martwe.get(url, 0) + 1
            if not raw: log('overpass', urllib.parse.urlparse(url).netloc, 'kod', kod)
            if raw:
                try: js = json.loads(raw)
                except ValueError: continue
                if js.get('remark', '').startswith('runtime error'): log('overpass', js['remark'][:80]); continue
                _ovp_ok[0] = (_ovp_ok[0] + i) % len(OVERPASS); return js
    return None
def overpass(lat, lon, r, zap=ZAPYTANIE):
    s, w, n, e = bbox(lat, lon, r); b = f'{s:.6f},{w:.6f},{n:.6f},{e:.6f}'
    with _ovp:
        for i in range(len(OVERPASS)):
            url = OVERPASS[(_ovp_ok[0] + i) % len(OVERPASS)]
            if _martwe.get(url, 0) >= 2: continue  # lustro niedostępne z tej sieci — pomijamy do końca przebiegu
            raw, kod = get(url, delay=0.5, data={'data': zap.replace('{b}', b)}, timeout=60, proby=1)
            if not raw and kod == 0: _martwe[url] = _martwe.get(url, 0) + 1
            if raw:
                try: js = json.loads(raw)
                except ValueError: continue
                if js.get('remark', '').startswith('runtime error'): continue
                _ovp_ok[0] = (_ovp_ok[0] + i) % len(OVERPASS); return z_overpass(js)
    return None
def mapa_api(lat, lon, r):
    s, w, n, e = bbox(lat, lon, r)
    b, kod = get(f'https://api.openstreetmap.org/api/0.6/map?bbox={w:.6f},{s:.6f},{e:.6f},{n:.6f}', delay=1.2)
    if not b: return None, kod
    try: return z_xml(b), 200
    except ET.ParseError: return None, -1
def pobierz_obszar(lat, lon, r, zrodlo='overpass'):
    """Dane OSM obszaru ±r m: Overpass (lżejsze, tylko potrzebne obiekty), w razie kłopotów API /map."""
    if zrodlo == 'overpass':
        m = overpass(lat, lon, r)
        if m: return m
    m, kod = mapa_api(lat, lon, r)
    if not m and kod == 400: m, kod = mapa_api(lat, lon, min(r, 220))
    if not m and zrodlo != 'overpass': m = overpass(lat, lon, r)
    return m
def geometria_drogi(wid):
    b, _ = get(f'https://api.openstreetmap.org/api/0.6/way/{wid}/full', delay=1.2)
    if not b: return None
    try: rt = ET.fromstring(b)
    except ET.ParseError: return None
    return [(float(n.get('lat')), float(n.get('lon'))) for n in rt.findall('node')]
def boiska_w_obszarze(lat, lon, r):
    m = overpass(lat, lon, r, '[out:json][timeout:60];(way["leisure"="pitch"]({b}););out tags geom;')
    if m is None:
        m, _ = mapa_api(lat, lon, min(r, 600))
    return m
