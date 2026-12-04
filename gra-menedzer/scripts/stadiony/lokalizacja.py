# Lokalizacja obiektu klubu (v2) — boisko-centryczna: najpierw ustalamy PEWNY punkt zaczepienia (miejscowość z Nominatim
# z podpowiedziami z danych gry: województwo, „(k. X)”, kod/miejscowość z adresu; dokładny adres stadionu z danych gry),
# potem w OSM (Overpass) szukamy narysowanych boisk piłkarskich (leisure=pitch + sport=soccer / bez sportu, leisure=stadium,
# sports_centre) w promieniu i wybieramy:
#   1. boisko/obiekt, którego nazwa (albo nazwa obejmującego stadionu/ośrodka, operator, klub) pasuje do klubu lub stadionu,
#   2. najbliższe duże boisko przy dokładnym adresie stadionu (numer domu) albo ulicy,
#   3. w miejscowości z jednym klubem — duże boisko, którego najbliższą miejscowością w OSM jest właśnie ta miejscowość
#      (nie boisko sąsiedniej wsi); przy kilku — z trybunami/stadionem, potem największe i najbliższe centrum,
#   4. bez narysowanego boiska, gdy miejscowość jest pewna — wolne miejsce przy centrum (otoczenie z OSM, obiekt z profilu).
# Zwraca słownik jak w dane/obiekty.json: lat, lon, zapytanie, typ, pewnosc (+ 'osm' boiska do analizy) albo None.
import json, math, os, re, threading, time, unicodedata
import siec

OGOLNE = set('''ks lks gks mks uks luks klks sks kks tks zks lzs ap akademia pilkarska pilkarski sportowa sportowy sportowe klub
stowarzyszenie fc sp sa spolka miejski miejska gminny gminna gminne stadion stadionu boisko boiska sportowe sportowego obiekt
centrum osrodek osrodka orlik kompleks boczne glowne treningowe treningowa im imienia w we na przy pod nad i z ze ul ulica al os the team football soccer gornik
ii iii iv rezerwy junior juniorzy mlodziezowy mlodziez szkola sms ss'''.split())
SLABE = {'gornik', 'orzel', 'start', 'sokol', 'iskra', 'unia', 'polonia', 'wisla', 'odra', 'warta', 'lech', 'victoria', 'lechia',
         'pogon', 'olimpia', 'zryw', 'grom', 'huragan', 'burza', 'piast', 'czarni', 'blekitni', 'zieloni', 'orleta', 'tecza', 'jutrzenka',
         'promien', 'arena', 'park', 'osir', 'mosir', 'gosir', 'cosir', 'mgosir', 'cksir', 'mcsir', 'błysk', 'blysk', 'blyskawica', 'gwiazda', 'kolejarz', 'ludowy', 'rolnik', 'strazak', 'hetman', 'granica', 'zorza'}

def norm(s):
    s = (s or '').replace('ł', 'l').replace('Ł', 'L')
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def miejscowosc(k):
    """Nazwa miejscowości bez dopisków: „Zawada (k. Opola)” → („Zawada”, „Opola”); błędne „Myślenic)” z nazwy klubu."""
    m = k['miasto']; blisko = None
    r = re.search(r'\(k\.\s*([^)]+)\)', k['nazwa'] + ' ' + m)
    if r: blisko = r.group(1).strip()
    if m.endswith(')') and '(' not in m or (blisko and norm(m).startswith(norm(blisko)[:5])):
        przed = k['nazwa'].split('(')[0].split()
        m = przed[-1] if przed else m
    m = re.sub(r'\s*\(.*?\)\s*', ' ', m).strip()
    r = re.search(r'([A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż]+)\s+' + re.escape(m) + r'\b', k.get('adres') or '')
    if r and r.group(1) + ' ' + m in k['nazwa']: m = r.group(1) + ' ' + m  # „Dunajec” → „Czarny Dunajec” (z adresu i nazwy)
    return m, blisko

def tokeny(k, miasto):
    """Charakterystyczne słowa klubu i stadionu (bez nazwy miejscowości i słów ogólnych) — do porównania z nazwami w OSM."""
    mw = set(norm(miasto).split())
    def slowa(s): return [w for w in norm(s).split() if len(w) >= 4 and w not in OGOLNE and w not in mw and not w.isdigit()]
    klub = slowa(re.sub(r'\(.*?\)', '', k['nazwa']))
    stad = [w for w in slowa(k.get('stadion', '')) if w not in klub]
    return klub, stad

def pasuje(tok, tekst):
    """Słowo pasuje z dokładnością do odmiany (Polonia/Polonii, Hutnik/Hutnika): wspólny przedrostek ≥ długość−2 (min. 4)."""
    for w in norm(tekst).split():
        n = 0
        for a, b in zip(tok, w):
            if a != b: break
            n += 1
        if n >= max(4, min(len(tok), len(w)) - 2): return True
    return False

def odl(a, b, c, d): return math.hypot((d - b) * 111320 * math.cos(math.radians(a)), (c - a) * 110540)

def pole_m2(pts):
    if len(pts) < 3: return 0
    la0 = pts[0][0]; xy = [((q[1] - pts[0][1]) * 111320 * math.cos(math.radians(la0)), (q[0] - la0) * 110540) for q in pts]
    a = 0
    for i in range(len(xy)): x1, y1 = xy[i]; x2, y2 = xy[(i + 1) % len(xy)]; a += x1 * y2 - x2 * y1
    return abs(a) / 2

def w_wielokacie(p, poly):
    x, y = p[1], p[0]; w = False; j = len(poly) - 1
    for i in range(len(poly)):
        yi, xi = poly[i]; yj, xj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi: w = not w
        j = i
    return w

MIEJSCA = ('city', 'town', 'village', 'hamlet', 'suburb', 'quarter', 'neighbourhood', 'isolated_dwelling', 'borough')

KAFEL = 1.0  # stopnie; kafle danych sportowych OSM (boiska, stadiony, ośrodki, trybuny, miejscowości) — raz na przebieg i na dysku
_KAFLE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache', 'kafle'); _kafle_mem = {}; _kafle_lock = threading.Lock(); _kafel_locks = {}
def kafel(i, j):
    """Wszystkie boiska/obiekty sportowe i miejscowości w kaflu (i, j) — jedno zapytanie Overpass zamiast jednego na klub."""
    key = f'{KAFEL:g}_{i}_{j}'
    with _kafle_lock:
        if key in _kafle_mem: return _kafle_mem[key]
        lk = _kafel_locks.setdefault(key, threading.Lock())
    with lk:
        if key in _kafle_mem: return _kafle_mem[key]
        os.makedirs(_KAFLE, exist_ok=True); pc = os.path.join(_KAFLE, key + '.json'); el = None
        if os.path.exists(pc):
            try: el = json.load(open(pc, encoding='utf-8'))
            except ValueError: el = None
        if el is None:
            b = f'{i * KAFEL:.4f},{j * KAFEL:.4f},{(i + 1) * KAFEL:.4f},{(j + 1) * KAFEL:.4f}'
            zap = f'''[out:json][timeout:290];(
way["leisure"="pitch"][!"sport"]({b});way["leisure"="pitch"]["sport"~"soccer|football"]({b});
way["leisure"~"^(stadium|sports_centre)$"]({b});relation["leisure"~"^(stadium|sports_centre|pitch)$"]({b});
way["building"~"^(grandstand|stadium)$"]({b});way["leisure"="bleachers"]({b});
node["place"~"^({'|'.join(MIEJSCA)})$"]({b});
);out tags geom;'''
            js = None
            for proba in range(8):  # lustra Overpass bywają chwilowo przeciążone (504 — brak wolnego miejsca w kolejce)
                js = siec.overpass_json(zap, timeout=320)
                if js is not None: break
                time.sleep(10 + 10 * proba)
            if js is None: return None
            el = js.get('elements', [])
            for e in el:  # do szybkiego filtrowania: obrys → bounds
                if e['type'] == 'way' and e.get('geometry') and 'bounds' not in e:
                    g = [x for x in e['geometry'] if x]
                    e['bounds'] = {'minlat': min(x['lat'] for x in g), 'maxlat': max(x['lat'] for x in g), 'minlon': min(x['lon'] for x in g), 'maxlon': max(x['lon'] for x in g)}
            tmp = pc + '.tmp'; json.dump(el, open(tmp, 'w', encoding='utf-8'), separators=(',', ':')); os.replace(tmp, pc)
        with _kafle_lock:
            _kafle_mem[key] = el
            while len(_kafle_mem) > 10: _kafle_mem.pop(next(iter(_kafle_mem)))  # pamięć: ostatnie kafle (1° ≈ 20–40 MB w Pythonie)
        return el
def elementy_obszaru(s, w, n, e):
    wyn = {}
    for i in range(math.floor(s / KAFEL), math.floor(n / KAFEL) + 1):
        for j in range(math.floor(w / KAFEL), math.floor(e / KAFEL) + 1):
            el = kafel(i, j)
            if el is None: return None
            for x in el: wyn[(x['type'], x['id'])] = x
    return list(wyn.values())

def kandydaci(lat, lon, r):
    """Boiska piłkarskie w promieniu r m wraz z nazwami obejmujących obiektów, trybunami i miejscowościami w okolicy."""
    s_, w_, n_, e_ = siec.bbox(lat, lon, r); s2, w2, n2, e2 = siec.bbox(lat, lon, r + 2500)
    elem = elementy_obszaru(s2, w2, n2, e2)
    if elem is None: return None
    def w_bbox(e):
        if e['type'] == 'node': return s2 <= e['lat'] <= n2 and w2 <= e['lon'] <= e2
        bb = e.get('bounds')
        return bb and bb['minlat'] <= n_ and bb['maxlat'] >= s_ and bb['minlon'] <= e_ and bb['maxlon'] >= w_
    js = {'elements': [e for e in elem if w_bbox(e)]}
    boiska, obiekty, trybuny, miejsca = [], [], [], []
    for e in js.get('elements', []):
        t = e.get('tags', {})
        if e['type'] == 'node':
            if t.get('place') and t.get('name'): miejsca.append((e['lat'], e['lon'], t['name'], t['place']))
            continue
        if e['type'] == 'way': pierscienie = [[(g['lat'], g['lon']) for g in e.get('geometry') or [] if g]]
        else: pierscienie = [[(g['lat'], g['lon']) for g in m.get('geometry') or [] if g] for m in e.get('members', []) if m.get('type') == 'way' and m.get('role', 'outer') in ('outer', '')]
        pierscienie = [p for p in pierscienie if len(p) >= 3]
        if not pierscienie: continue
        pts = max(pierscienie, key=len)
        c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
        if t.get('leisure') == 'pitch' and e['type'] == 'way':
            sp = t.get('sport', '')
            if sp and 'soccer' not in sp and 'football' not in sp: continue
            boiska.append({'id': str(e['id']), 'c': c, 'pole': pole_m2(pts[:-1] if pts[0] == pts[-1] else pts), 'tags': t, 'pts': pts})
        elif t.get('leisure') in ('stadium', 'sports_centre', 'pitch'): obiekty.append({'t': t, 'pier': pierscienie, 'c': c})
        else: trybuny.append(c)
    for b in boiska:
        nz = [b['tags'].get(x, '') for x in ('name', 'official_name', 'alt_name', 'operator', 'club', 'description', 'addr:street')]
        b['stadion'] = False
        for o in obiekty:
            if any(w_wielokacie(b['c'], p) for p in o['pier']):
                nz += [o['t'].get(x, '') for x in ('name', 'official_name', 'alt_name', 'operator', 'club', 'addr:street')]
                if o['t'].get('leisure') == 'stadium': b['stadion'] = True
        b['nazwy'] = ' '.join(x for x in nz if x)
        b['adresy'] = {f"{norm(t.get('addr:street', '')).split()[-1]}|{norm(t.get('addr:housenumber', ''))}" for t in [b['tags']] + [o['t'] for o in obiekty if any(w_wielokacie(b['c'], p) for p in o['pier'])] if t.get('addr:street')}
        b['trybuny'] = sum(1 for c in trybuny if odl(b['c'][0], b['c'][1], c[0], c[1]) < 95)
        # najbliższa MIEJSCOWOŚĆ (osiedla/dzielnice pomijamy — w mieście boisko jest zwykle bliżej węzła osiedla niż centrum)
        b['miejsce'] = min((m for m in miejsca if m[3] in ('city', 'town', 'village', 'hamlet')), key=lambda m: odl(b['c'][0], b['c'][1], m[0], m[1]), default=None)
    # stadion narysowany bez boiska w środku (np. „Itaka Arena” w Opolu) — kandydat zastępczy bez obrysu boiska
    for o in obiekty:
        if o['t'].get('leisure') != 'stadium' or any(any(w_wielokacie(b['c'], p) for p in o['pier']) for b in boiska): continue
        t = o['t']; pts = max(o['pier'], key=len)
        boiska.append({'id': None, 'c': o['c'], 'pole': min(pole_m2(pts), 9000), 'tags': t, 'pts': pts, 'stadion': True, 'trybuny': 1,
                       'nazwy': ' '.join(t.get(x, '') for x in ('name', 'official_name', 'alt_name', 'operator', 'club', 'addr:street') if t.get(x)),
                       'adresy': {f"{norm(t['addr:street']).split()[-1]}|{norm(t.get('addr:housenumber', ''))}"} if t.get('addr:street') else set(),
                       'miejsce': min((m for m in miejsca if m[3] in ('city', 'town', 'village', 'hamlet')), key=lambda m: odl(o['c'][0], o['c'][1], m[0], m[1]), default=None)})
    return boiska, obiekty, miejsca

def czysc_adres(a):
    a = re.sub(r'\s*(lok\.?|m\.|lokal)\s*\d+\w*', '', a, flags=re.I)
    a = re.sub(r'(\d+[a-zA-Z]?)\s*/\s*\d+\w*', r'\1', a)
    return a.strip(' ,')

def _miejsca(wyn):
    return [x for x in wyn if (x.get('class') == 'place' and x.get('type') in MIEJSCA) or (x.get('class') == 'boundary' and x.get('type') == 'administrative' and x.get('place_rank', 0) >= 14)]
def _nazwa(x): return norm(x.get('name', '') or x['display_name'].split(',')[0])

def miejscowosc_z_adresu(ad, miasto):
    """Miejscowość z adresu stadionu, jeśli inna niż miejscowość klubu („247, Biertowice”, „Słowackiego 21, Ząbki”)."""
    ad = czysc_adres(ad or '')
    if not ad: return None
    r = re.search(r'\d\d-\d\d\d\s+([^,\d]+)', ad)
    if r: kand = r.group(1).strip()
    else:
        cz = [c.strip() for c in ad.split(',')]
        kand = cz[-1] if len(cz) > 1 else None
        if kand and re.search(r'\d', kand): kand = None
    if not kand or norm(kand) == norm(miasto) or norm(miasto) in norm(kand): return None
    return kand

def miejsce_obiektu(k, miasto, srodek):
    """Miejscowość, w której wg adresu z danych gry leży boisko, gdy inna niż miejscowość klubu: „Tuszyńska 113, Wiśniowa Góra”,
    „Cedrowice 36” (sama wieś z numerem). Kod pocztowy się nie liczy (poczta bywa w gminie). (nazwa, (lat, lon)) albo None."""
    ad = czysc_adres(k.get('adres') or '')
    if not ad or re.search(r'\d\d-\d\d\d', ad): return None
    cz = [c.strip() for c in ad.split(',') if c.strip()]
    kand = None
    if len(cz) > 1 and not re.search(r'\d', cz[-1]): kand = cz[-1]
    elif len(cz) == 1:
        r = re.match(r'^([A-ZĄĆĘŁŃÓŚŹŻ][^\d,]+?)\s+\d+\w*$', cz[0])
        if r and not re.match(r'^(ul|al|os|pl)\b', cz[0], re.I): kand = r.group(1)
        elif re.match(r'^[A-ZĄĆĘŁŃÓŚŹŻ][^\d,]*$', cz[0]) and not re.match(r'^(ul|al|os|pl)\b', cz[0], re.I): kand = cz[0]  # „Zawada”, „Płowce”
    elif len(cz) > 1 and len(set(norm(c) for c in cz)) == 1: kand = cz[0]  # „Hucisko, Hucisko”
    if not kand: return None
    if norm(kand).startswith(norm(miasto) + ' ') and '-' in kand: kand = kand.split('-', 1)[1].strip()  # „Opole-Wrzoski” → „Wrzoski”
    kand = re.sub(r'\s*-\s*(osiedle|kolonia)$', '', kand, flags=re.I).strip()
    if norm(kand) == norm(miasto) or norm(miasto) in norm(kand) or len(norm(kand)) < 4: return None
    r = [x for x in _miejsca(siec.nominatim(kand, srodek, okno=0.35)) if _nazwa(x) == norm(kand)]
    if not r: return None
    r.sort(key=lambda x: odl(srodek[0], srodek[1], float(x['lat']), float(x['lon'])))
    return kand, (float(r[0]['lat']), float(r[0]['lon']))

def punkt_miejscowosci(k, miasto, blisko):
    """Środek miejscowości (place) z Nominatim: najpierw w oknie wokół współrzędnych z gry, potem w województwie
    (z podpowiedzią „k. X” i miejscowością z adresu stadionu). Zwraca (lat, lon, typ_miejsca) albo None."""
    gps = k.get('gps'); woj = k.get('woj') or ''
    podp = [norm(x)[:max(4, len(norm(x)) - 2)] for x in ([blisko] if blisko else [])]
    hp = None; am = miejscowosc_z_adresu(k.get('adres'), miasto)
    if am:
        r = [x for x in _miejsca(siec.nominatim(f'{am}, województwo {woj}' if woj else am, None, okno=0, limit=6)) if _nazwa(x) == norm(am)]
        if r:
            if gps: r.sort(key=lambda x: odl(gps[0], gps[1], float(x['lat']), float(x['lon'])))
            hp = (float(r[0]['lat']), float(r[0]['lon']))
    ref = hp or gps
    if ref and not blisko:  # szybka droga bez Nominatim: węzły miejscowości z kafli OSM (gps poprawiony już środkiem gminy)
        s_, w_, n_, e_ = siec.bbox(ref[0], ref[1], 12000); el = elementy_obszaru(s_, w_, n_, e_) or []
        nm = norm(miasto); bonus = {'city': 8000, 'town': 6000, 'village': 1000}
        tu = sorted(((odl(ref[0], ref[1], e['lat'], e['lon']) - bonus.get(e['tags'].get('place'), 0), e) for e in el
                     if e['type'] == 'node' and e.get('tags', {}).get('place') in MIEJSCA and norm(e['tags'].get('name', '')) == nm
                     and odl(ref[0], ref[1], e['lat'], e['lon']) < 12000), key=lambda x: x[0])
        if tu and (len(tu) == 1 or tu[1][0] - tu[0][0] > 2500):
            e = tu[0][1]; return e['lat'], e['lon'], e['tags']['place']
    def ocena(x):  # niżej = lepiej; miasto/miasteczko wygrywa z przysiółkiem o tej samej nazwie (współrzędne z gry bywają imiennika)
        dn = norm(x.get('display_name', '')); s = 0
        t = x.get('type', '') if x.get('class') == 'place' else ('town' if x.get('place_rank', 30) <= 16 else 'village')
        s -= {'city': 80, 'town': 50, 'village': 8, 'suburb': 4}.get(t, 0)
        if woj and norm(woj) in dn: s -= 20
        s -= 30 * sum(1 for p in podp if p in dn)
        if ref: s += odl(ref[0], ref[1], float(x['lat']), float(x['lon'])) / (300 if hp else 1000)
        return s
    kand = []
    if ref and not blisko: kand = [x for x in _miejsca(siec.nominatim(miasto, ref, okno=0.6)) if _nazwa(x) == norm(miasto)]
    kand += [x for x in _miejsca(siec.nominatim(f'{miasto}, województwo {woj}' if woj else miasto, None, okno=0, limit=12)) if _nazwa(x) == norm(miasto)]
    if not kand: return None
    x = min(kand, key=ocena)
    d = odl(ref[0], ref[1], float(x['lat']), float(x['lon'])) if ref else 0
    if hp and d > 15000: return None  # adres stadionu wskazuje inną okolicę niż jakakolwiek miejscowość o tej nazwie
    miasto_ = x.get('type') in ('city', 'town') or (x.get('class') == 'boundary' and x.get('place_rank', 30) <= 16)
    if not hp and gps and not podp and d > (150000 if miasto_ else 40000): return None  # inna miejscowość o tej nazwie
    typ = x.get('type', '') if x.get('class') == 'place' else 'village'  # granica sołectwa/gminy z Nominatim — traktujemy jak wieś
    if x.get('class') == 'boundary' and x.get('place_rank', 0) <= 16: typ = 'town'
    return float(x['lat']), float(x['lon']), typ

def punkt_adresu(k, miasto, srodek):
    """Dokładny adres stadionu (z danych gry) w Nominatim, w oknie wokół miejscowości. (lat, lon, ranga) albo None."""
    ad = czysc_adres(k.get('adres') or '')
    if not ad or not re.search(r'[A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]{3}', ad): return None
    pyt = [ad]
    bez = re.sub(r'\d\d-\d\d\d\s*', '', re.sub(r'^(ul\.|al\.|os\.|pl\.)\s*', '', ad, flags=re.I)).strip(' ,')
    if bez != ad: pyt.append(bez)
    if norm(miasto) not in norm(bez): pyt.append(f'{bez}, {miasto}')
    r = re.match(r'^(?:(?:ul|al|os|pl)\.?\s+)?((?:[\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ.]+\s+)+?)([\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ-]+)\s+(\d+\w?)\b', ad)
    if r: pyt.append(f'{r.group(2)} {r.group(3)}, {miasto}')  # „Kardynała Stefana Wyszyńskiego 8” → „Wyszyńskiego 8, Zambrów”
    def dobre(r): return [x for x in r if not (x.get('class') == 'place' and x.get('type') in MIEJSCA) and x.get('class') != 'boundary']
    for q in pyt:
        r = dobre(siec.nominatim(q, srodek, okno=0.5))
        if r:
            x = r[0]
            return float(x['lat']), float(x['lon']), int(x.get('place_rank', 26) or 26), x
    if miejscowosc_z_adresu(ad, miasto):  # stadion w sąsiedniej miejscowości (np. akademia z Warszawy gra w Ząbkach)
        r = [x for x in dobre(siec.nominatim(ad, None, okno=0, limit=5)) if odl(srodek[0], srodek[1], float(x['lat']), float(x['lon'])) < 30000]
        if r:
            x = r[0]
            return float(x['lat']), float(x['lon']), int(x.get('place_rank', 26) or 26), x
    return None

def wolne_miejsce(lat, lon, m, maks=230):
    """Miejsce na boisko przy centrum miejscowości bez narysowanego boiska: ≥55 m od budynków, nie w wodzie ani w lesie,
    jak najbliżej środka. (lat, lon) albo None."""
    nodes, ways, _ = m
    bud = []; zakaz = []
    for refs, t in ways.values():
        pts = [nodes[r][:2] for r in refs if r in nodes]
        if not pts: continue
        if t.get('building'): bud += pts
        elif (t.get('natural') in ('water', 'wood', 'wetland') or t.get('landuse') in ('forest', 'reservoir', 'cemetery', 'industrial')) and len(pts) > 3: zakaz.append(pts)
    kx = 111320 * math.cos(math.radians(lat)); ky = 110540
    bxy = [((b[1] - lon) * kx, (b[0] - lat) * ky) for b in bud]
    naj = None
    for dx in range(-maks, maks + 1, 15):
        for dy in range(-maks, maks + 1, 15):
            d = math.hypot(dx, dy)
            if d > maks or (naj and d >= naj[0]): continue
            if any(abs(bx - dx) < 55 and abs(by - dy) < 55 and math.hypot(bx - dx, by - dy) < 55 for bx, by in bxy): continue
            p = (lat + dy / ky, lon + dx / kx)
            if any(w_wielokacie(p, z) for z in zakaz): continue
            naj = (d, p)
    return naj[1] if naj else None

REZ = re.compile(r'\s+(II|III|IV)(?=\s|$)')
def baza_rezerw(nazwa):
    """„Hutnik II Kraków” → „Hutnik Kraków”; „Cracovia II” → „Cracovia”; None, gdy to nie rezerwy."""
    if not REZ.search(nazwa): return None
    return re.sub(r'\s+', ' ', REZ.sub('', nazwa)).strip()

def kluby_w_miejscowosci(kluby):
    """nazwa → liczba RÓŻNYCH klubów gry w tej samej miejscowości (ta sama nazwa i województwo, współrzędne ≤ 8 km);
    rezerwy nie liczą się jako osobny klub."""
    grupy = {}
    for k in kluby: grupy.setdefault((norm(miejscowosc(k)[0]), k.get('woj', '')), []).append(k)
    wyn = {}
    for g in grupy.values():
        for k in g:
            bazy = set()
            for x in g:
                if k.get('gps') and x.get('gps') and odl(k['gps'][0], k['gps'][1], x['gps'][0], x['gps'][1]) > 8000: continue
                st = norm((x.get('stadion') or '') + ' ' + czysc_adres(x.get('adres') or ''))
                bazy.add(('s:' + st) if x.get('stadion') and len(st) > 8 else norm(baza_rezerw(x['nazwa']) or x['nazwa']))  # wspólny stadion = jeden obiekt
            wyn[k['nazwa']] = max(1, len(bazy))
    return wyn

def gps_gminy(k):
    """Środek gminy klubu z powiatem w zapytaniu (odróżnia gminy-imienniczki: Adamów łukowski / zamojski). (lat, lon) albo None."""
    g, pw = k.get('gmina'), k.get('powiat')
    if not g or not pw: return None
    pwq = pw if pw[:1].isupper() else f'powiat {pw}'
    wj = norm(k.get('wojGminy') or k.get('woj') or '')
    r = [x for x in siec.nominatim(f'gmina {g}, {pwq}', None, okno=0, limit=5)
         if x.get('class') in ('boundary', 'place') and _nazwa(x) in (norm(g), norm('gmina ' + g))
         and (not pw[:1].islower() or norm(pw) in norm(x.get('display_name', ''))) and (not wj or wj in norm(x.get('display_name', '')))]
    if not r: r = [x for x in siec.nominatim(f'{g}, {pwq}', None, okno=0, limit=5) if x.get('class') in ('boundary', 'place') and _nazwa(x) == norm(g) and norm(pw) in norm(x.get('display_name', '')) and (not wj or wj in norm(x.get('display_name', '')))]
    if not r and k.get('woj'):  # Nominatim nie zna zapytania z powiatem — imienniki z województwa, odsiane po powiecie w adresie
        r = [x for x in siec.nominatim(f"{g}, województwo {k['woj']}", None, okno=0, limit=12) if x.get('class') in ('boundary', 'place')
             and _nazwa(x) == norm(g) and norm(pw) in norm(x.get('display_name', ''))]
    return (float(r[0]['lat']), float(r[0]['lon'])) if r else None

def lokalizuj(k, ile_w_miescie):
    """Lokalizacja v2 (opis na górze pliku). ile_w_miescie — z kluby_w_miejscowosci (różne kluby w tej miejscowości)."""
    gg = gps_gminy(k)  # gmina z przynależności (TERYT) poprawia współrzędne z gry, gdy te wskazują imiennika
    if gg and k.get('_wg_gminy'): k = dict(k, gps=list(gg))  # kontrola: szukaj wokół gminy z przynależności
    elif gg and (not k.get('gps') or odl(gg[0], gg[1], k['gps'][0], k['gps'][1]) > 15000):
        g0 = k.get('gps'); nm = norm(miejscowosc(k)[0]); tu = False
        if g0:  # współrzędne z gry trafiają w miejscowość o tej nazwie (węzeł OSM ≤3 km) — zostają, wątpliwa jest raczej gmina
            s_, w_, n_, e_ = siec.bbox(g0[0], g0[1], 3000)
            tu = any(e['type'] == 'node' and norm(e.get('tags', {}).get('name', '')) == nm and odl(g0[0], g0[1], e['lat'], e['lon']) < 3000
                     for e in (elementy_obszaru(s_, w_, n_, e_) or []))
        if not tu: k = dict(k, gps=list(gg))
    miasto, blisko = miejscowosc(k)
    pm = punkt_miejscowosci(k, miasto, blisko)
    srodek = (pm[0], pm[1]) if pm else (tuple(k['gps']) if k.get('gps') else None)
    if not srodek: return None
    jedyny = ile_w_miescie <= 1 or bool(blisko)  # „(k. X)” odróżnia klub od imienników z innej miejscowości
    duze_miasto = pm and pm[2] in ('city',) or not jedyny and ile_w_miescie >= 4
    pa = punkt_adresu(k, miasto, srodek)
    if not pa and k.get('adres') and norm(miasto) in norm(k['adres']):  # współrzędne z gry wskazują imiennika — adres w całym kraju
        ad = czysc_adres(k['adres'])
        r = [x for x in siec.nominatim(ad, None, okno=0, limit=5) if x.get('class') not in ('place', 'boundary') and norm(miasto) in norm(x.get('display_name', ''))
             and (not k.get('woj') or norm(k['woj']) in norm(x.get('display_name', '')))]
        kot = gg or k.get('gps')  # adres z całego kraju tylko w zasięgu gminy klubu (ulice „Lipowa 52, Nowa Wieś” powtarzają się)
        r = [x for x in r if not kot or odl(kot[0], kot[1], float(x['lat']), float(x['lon'])) < (25000 if gg else 40000)]
        if r:
            pa = (float(r[0]['lat']), float(r[0]['lon']), int(r[0].get('place_rank', 26) or 26), r[0])
            if odl(srodek[0], srodek[1], pa[0], pa[1]) > 3000: srodek = (pa[0], pa[1]); pm = (pa[0], pa[1], pm[2] if pm else 'village')
    if pa and odl(srodek[0], srodek[1], pa[0], pa[1]) > (15000 if duze_miasto else 8000): pa = None  # adres z innej miejscowości
    kt, ks = tokeny(k, miasto)
    R = 6000 if duze_miasto or not jedyny or (pm and pm[2] in ('city', 'town')) else 2500
    kc = kandydaci(srodek[0], srodek[1], R)
    if kc is None: return 'blad_sieci'
    boiska, _, miejsca = kc
    if pa and odl(srodek[0], srodek[1], pa[0], pa[1]) > R - 400:
        kc2 = kandydaci(pa[0], pa[1], 900)
        if kc2: boiska += kc2[0]
    duze = [b for b in boiska if b['pole'] > 3300]
    def wynik(b, typ, pewn, q):
        w = {'lat': b['c'][0], 'lon': b['c'][1], 'zapytanie': q, 'typ': typ, 'pewnosc': pewn}
        if b['id']: w['osm'] = b['id']
        return w
    # 1. nazwa (klubu → silnie; stadionu → silnie, gdy słowo nie jest pospolite)
    ad_kl = None
    r_ = re.search(r'([A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ-]{3,})\s+(\d+\w?)\b', re.sub(r'\d\d-\d\d\d', '', czysc_adres(k.get('adres') or '')))
    if r_: ad_kl = f'{norm(r_.group(1)).split()[-1]}|{norm(r_.group(2))}'
    def trafienie(b):
        s = 100 if ad_kl and ad_kl in b.get('adresy', ()) else 0  # adres obiektu w OSM = adres stadionu z danych gry
        for t in kt:
            if pasuje(t, b['nazwy']): s += 40 if t in SLABE else 100
        for t in ks:
            if pasuje(t, b['nazwy']): s += 30 if t in SLABE else 70
        return s
    naz = []
    for b in boiska:
        s = trafienie(b)
        if s < 60 or b['pole'] < 1500: continue
        d = odl(srodek[0], srodek[1], b['c'][0], b['c'][1])
        if pa: d = min(d, odl(pa[0], pa[1], b['c'][0], b['c'][1]) * 0.5)
        naz.append((s + min(b['pole'] / 1000, 8) + 10 * b['stadion'] + 3 * min(b['trybuny'], 3) - d / 150, b))
    if naz:
        naz.sort(key=lambda x: -x[0]); b = naz[0][1]
        return wynik(b, 'nazwa_osm', 'pewna', b['nazwy'][:60])
    # 2. adres stadionu → najbliższe duże boisko (numer domu: 350 m; ulica: 450 m — punkt ulicy to jej środek)
    if pa:
        lim = 350 if pa[2] >= 28 else 450
        bl = sorted(((odl(pa[0], pa[1], b['c'][0], b['c'][1]), b) for b in duze), key=lambda x: x[0])
        if bl and bl[0][0] < lim and (len(bl) == 1 or bl[1][0] > bl[0][0] + 60 or pa[2] >= 28):
            return wynik(bl[0][1], 'adres_boisko', 'pewna' if pa[2] >= 28 else 'dobra', czysc_adres(k['adres']))
        x = pa[3]
        if x.get('class') == 'leisure' and x.get('type') in ('stadium', 'pitch', 'sports_centre'):
            return {'lat': pa[0], 'lon': pa[1], 'zapytanie': czysc_adres(k['adres']), 'typ': 'adres_obiekt', 'pewnosc': 'pewna'}
    # 2b. stadion w innej miejscowości („Gminne Boisko Sportowe w Biskupicach”) → duże boisko tamtej miejscowości
    r = re.search(r'\bw\s+([A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+)', k.get('stadion') or '')
    if r and not pasuje(norm(r.group(1)), miasto) and len(norm(r.group(1))) >= 5:
        loc = norm(r.group(1))
        mm = sorted((m for m in miejsca if pasuje(loc, m[2]) and m[3] in ('village', 'hamlet', 'town', 'suburb') and odl(srodek[0], srodek[1], m[0], m[1]) < 12000),
                    key=lambda m: odl(srodek[0], srodek[1], m[0], m[1]))
        if mm:
            m0 = mm[0]; kc2 = kandydaci(m0[0], m0[1], 1500)
            if kc2:
                nasze = [b for b in kc2[0] if b['pole'] > 3300 and b['miejsce'] and norm(b['miejsce'][2]) == norm(m0[2])]
                if nasze:
                    nasze.sort(key=lambda b: (-(b['stadion'] or b['trybuny'] > 0), -min(b['pole'], 7000) // 1500, odl(m0[0], m0[1], b['c'][0], b['c'][1])))
                    return wynik(nasze[0], 'stadion_w_miejscowosci', 'dobra', k['stadion'])
    # 2b'. słowo z nazwy stadionu to nazwa pobliskiej miejscowości/dzielnicy („Obiekt Sportowy Jezierzyce”, „Stadion LZS Wrzoski”)
    for t in ks + [w for w in kt if w not in SLABE]:
        mm = sorted((m for m in miejsca if norm(m[2]) != norm(miasto) and len(norm(m[2])) >= 5 and pasuje(t, m[2]) and pasuje(norm(m[2]).split()[0], t)
                     and odl(srodek[0], srodek[1], m[0], m[1]) < 15000), key=lambda m: odl(srodek[0], srodek[1], m[0], m[1]))
        if not mm: continue
        m0 = mm[0]; kc4 = kandydaci(m0[0], m0[1], 1200)
        if kc4:
            nasze = sorted((b for b in kc4[0] if b['pole'] > 3300 and odl(m0[0], m0[1], b['c'][0], b['c'][1]) < 1200),
                           key=lambda b: (-(b['stadion'] or b['trybuny'] > 0), odl(m0[0], m0[1], b['c'][0], b['c'][1])))
            if nasze: return wynik(nasze[0], 'stadion_w_miejscowosci', 'dobra', k.get('stadion') or m0[2])
    # 2c. adres wskazuje inną miejscowość (boisko sąsiedniej wsi) → duże boisko tamtej miejscowości
    mo = miejsce_obiektu(k, miasto, srodek)
    if mo:
        kc3 = kandydaci(mo[1][0], mo[1][1], 1500)
        if kc3:
            nm = norm(mo[0]); ma_wezel = any(norm(m[2]) == nm for m in kc3[2])
            nasze = [b for b in kc3[0] if b['pole'] > 3300 and (b['miejsce'] and norm(b['miejsce'][2]) == nm if ma_wezel else odl(mo[1][0], mo[1][1], b['c'][0], b['c'][1]) < 900)]
            if nasze:
                nasze.sort(key=lambda b: (-(b['stadion'] or b['trybuny'] > 0), -min(b['pole'], 7000) // 1500, odl(mo[1][0], mo[1][1], b['c'][0], b['c'][1])))
                return wynik(nasze[0], 'adres_miejscowosc', 'dobra', k['adres'])
    # 3. miejscowość z jednym klubem: duże boisko tej miejscowości (najbliższa miejscowość w OSM = nasza)
    if jedyny and pm and not duze_miasto:
        nm = norm(miasto)
        nasze = [b for b in duze if b['miejsce'] and norm(b['miejsce'][2]) == nm and odl(srodek[0], srodek[1], b['c'][0], b['c'][1]) < 2000]
        if not nasze and not any(norm(m[2]) == nm for m in miejsca):  # brak węzła miejscowości w OSM (np. tylko granica) — blisko środka
            nasze = [b for b in duze if odl(srodek[0], srodek[1], b['c'][0], b['c'][1]) < 1000]
        if nasze:
            nasze.sort(key=lambda b: (-(b['stadion'] or b['trybuny'] > 0), -min(b['pole'], 7000) // 1500, odl(srodek[0], srodek[1], b['c'][0], b['c'][1])))
            return wynik(nasze[0], 'boisko_miejscowosci' if len(nasze) == 1 else 'boisko_miejscowosci_wybor', 'dobra', miasto)
    # 3b. wieś z 2–3 klubami i JEDNYM dużym boiskiem — dzielą je (typowe na wsi)
    if not jedyny and ile_w_miescie <= 3 and pm and pm[2] in ('village', 'hamlet', 'administrative') and not duze_miasto:
        nm = norm(miasto)
        nasze = [b for b in duze if b['miejsce'] and norm(b['miejsce'][2]) == nm and odl(srodek[0], srodek[1], b['c'][0], b['c'][1]) < 2000]
        if len(nasze) == 1: return wynik(nasze[0], 'boisko_miejscowosci_wspolne', 'dobra', miasto)
    # 4. bez narysowanego boiska: dokładny adres albo pewna miejscowość z jednym klubem → wolne miejsce (obiekt z profilu)
    if pa and pa[2] >= 28: return {'lat': pa[0], 'lon': pa[1], 'zapytanie': czysc_adres(k['adres']), 'typ': 'adres_bez_boiska', 'pewnosc': 'dobra', 'wolne': True}
    if mo and not pa: return {'lat': mo[1][0], 'lon': mo[1][1], 'zapytanie': k['adres'], 'typ': 'miejscowosc_adresu_bez_boiska', 'pewnosc': 'miejscowosc', 'wolne': True}
    if jedyny and pm and (pm[2] in ('village', 'hamlet', 'isolated_dwelling', 'administrative') or pm[2] in ('town', 'suburb') and pa) and not duze_miasto:
        if pa and odl(srodek[0], srodek[1], pa[0], pa[1]) < 1500: return {'lat': pa[0], 'lon': pa[1], 'zapytanie': czysc_adres(k['adres']), 'typ': 'ulica_bez_boiska', 'pewnosc': 'dobra', 'wolne': True}
        return {'lat': srodek[0], 'lon': srodek[1], 'zapytanie': miasto, 'typ': 'miejscowosc_bez_boiska', 'pewnosc': 'miejscowosc', 'wolne': True}
    return None

# ——— kontrola: stadion dalej niż ~25 km od gminy klubu (TERYT z generatora przynależności) = podejrzany ———
PROG_GMINY = 25000
def srodek_gminy(k):
    """Środek gminy klubu (pola gmina/powiat z kluby.ts ← przynaleznoscKlubu) z Nominatim (cache). (lat, lon) albo None."""
    g = k.get('gmina'); woj = k.get('wojGminy') or k.get('woj') or ''
    if not g: return None
    gg = gps_gminy(k)
    if gg: return gg
    pyt = [f'gmina {g}, województwo {woj}', f'{g}, województwo {woj}']
    for q in pyt:
        r = [x for x in siec.nominatim(q, None, okno=0, limit=6)
             if (x.get('class') == 'boundary' and x.get('type') == 'administrative' or x.get('class') == 'place') and _nazwa(x) in (norm(g), norm('gmina ' + g))]
        if r:
            if k.get('gps'): r.sort(key=lambda x: (x.get('class') != 'boundary', odl(k['gps'][0], k['gps'][1], float(x['lat']), float(x['lon'])) > 30000))
            return float(r[0]['lat']), float(r[0]['lon'])
    return None

def podejrzany(k, lat, lon):
    """Odległość (m) stadionu od środka gminy klubu, gdy przekracza PROG_GMINY; None, gdy w porządku lub brak danych.
    Bez danych o gminie — kontrola względem współrzędnych miejscowości z gry (próg 40 km: te bywają imiennika)."""
    sg = srodek_gminy(k)
    if sg:
        d = odl(sg[0], sg[1], lat, lon)
        if d > PROG_GMINY and k.get('powiat'):  # imienniczka gminy? — drugie podejście z powiatem
            pw = k['powiat'] if k['powiat'][:1].isupper() else f"powiat {k['powiat']}"
            r = [x for x in siec.nominatim(f"gmina {k['gmina']}, {pw}", None, okno=0, limit=5)
                 if x.get('class') in ('boundary', 'place') and norm(k['gmina']) in norm(x.get('name', '') or x['display_name'].split(',')[0])
                 and (not k['powiat'][:1].islower() or norm(k['powiat']) in norm(x.get('display_name', '')))]
            if r: d = min(odl(float(x['lat']), float(x['lon']), lat, lon) for x in r)
        return d if d > PROG_GMINY else None
    if k.get('gps'):
        d = odl(k['gps'][0], k['gps'][1], lat, lon)
        return d if d > 40000 else None
    return None
