#!/usr/bin/env python3
"""Pula PRAWDZIWYCH miejscowości bez klubu w grze — dla fikcyjnych nowych klubów (generatorNowychKlubow, prośba #1160).

Dla województwa (OSM, Overpass — moduł sieci scripts/stadiony/siec.py: uczciwy User-Agent, odstępy, lustra, bez obchodzenia
limitów) pobiera jednym zapytaniem:
  • miejscowości (place=village|town) z granic województwa,
  • boiska piłkarskie (leisure=pitch + sport=soccer) — położenie i nawierzchnia,
  • ulice w promieniu 150 m od boisk (highway + name) — prawdziwa ulica przy boisku.
Wynik: miejscowości, w których jest boisko (≤ 1,5 km od punktu miejscowości), a w grze nie ma klubu z tej miejscowości;
dla każdej: boisko (lat/lon, id OSM, nawierzchnia), najbliższa nazwana ulica, najbliższa miejscowość z klubem w grze
(do przydziału grupy/podokręgu). Nazwy z OSM (zgodne z PRNG/TERYT dla miejscowości — weryfikacja w raporcie).

Użycie: python3 -I pula_miejscowosci.py <wejscie.json> <wyjscie.json>
  wejście: {"woj": "opolskie", "miastaGry": ["Starościn", ...], "cache": "<katalog>"}
"""
import json, time, math, os, sys, unicodedata

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'stadiony'))
import siec  # noqa: E402

def norm(s):
    s = unicodedata.normalize('NFD', s.lower().replace('ł', 'l'))
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').strip()

def km(a, b, c, d):
    p = math.pi / 180
    x = (d - b) * p * math.cos((a + c) / 2 * p); y = (c - a) * p
    return 6371 * math.hypot(x, y)

def srodek(el):
    if 'lat' in el: return el['lat'], el['lon']
    c = el.get('center') or {}
    return c.get('lat'), c.get('lon')

ZAP = '''[out:json][timeout:600];
area["boundary"="administrative"]["admin_level"="4"]["name"="województwo {woj}"]->.w;
(node["place"~"^(village|town)$"](area.w););out body;
(way["leisure"="pitch"]["sport"~"soccer"](area.w);node["leisure"="pitch"]["sport"~"soccer"](area.w);)->.p;
.p out tags center;'''

# per miejscowość-kandydat (drugie zapytanie, partiami): gmina, powiat, kod (is_in), WSZYSTKIE nazwane ulice w promieniu
# 1,5 km oraz NIEMIESZKALNE obiekty z numerem (boisko, szkoła, świetlica, remiza, sklep, kościół, OSiR…) — numer domu bierzemy
# tylko z nich, nigdy z domu prywatnego
ZAP_ADM = '''[out:json][timeout:900];
node(id:{ids})->.m;
foreach.m->.x(.x out ids; .x is_in->.a; (area.a["boundary"="administrative"]["admin_level"~"^(6|7)$"]; area.a["boundary"="postal_code"];); out tags;
 way(around.x:1500)["highway"]["name"]; out tags center;
 nwr(around.x:1500)["addr:housenumber"];
 out tags;);'''

MIESZKALNE = {'house', 'detached', 'residential', 'apartments', 'semidetached_house', 'terrace', 'farm', 'bungalow', 'yes', 'garage', 'garages', 'shed', 'farm_auxiliary', 'barn', 'outbuilding', 'hut', 'cabin', 'allotment_house', 'static_caravan', 'houseboat', 'dormitory', 'presbytery', 'shed'}
def adres_miejscowosci(nazwa, a, lat=None, lon=None):
    """Ulice i niemieszkalne obiekty z numerem TEJ miejscowości.
    Pula ulic: ulice z adresów z addr:city = miejscowość (także domy — tylko nazwa ulicy); wieś z numeracją addr:place → bez ulic;
    bez żadnych adresów — nazwane drogi do 600 m od środka miejscowości (ostrożnie: nie łapiemy ulic sąsiednich wsi)."""
    n = norm(nazwa)
    adr = next((v for k, v in a.get('uliceAdr', {}).items() if norm(k) == n), None) or []
    ob = [o for o in a.get('obiekty', []) if norm(o.get('miasto') or o.get('miejsce') or '') == n or (not o.get('miasto') and not o.get('miejsce') and o.get('ulica') in adr)]
    kody = [o['kod'] for o in ob if o.get('kod')]
    kody += next((v for k, v in a.get('kodyAdr', {}).items() if norm(k) == n), [])
    kod = a.get('kod') or (max(set(kody), key=kody.count) if kody else None)
    if adr: ulice = sorted(set(adr) | {o['ulica'] for o in ob if o.get('ulica')})
    elif any(o.get('miejsce') and not o.get('ulica') for o in ob): ulice = []
    elif lat is not None: ulice = sorted(u for u, w in a.get('wspUlic', {}).items() if km(lat, lon, w[0], w[1]) <= 0.6)
    else: ulice = []
    ob = [o for o in ob if (not o.get('ulica') or o['ulica'] in ulice) and o.get('rodzaj') not in MIESZKALNE]  # także stara pamięć podręczna
    return {'gmina': a.get('gmina'), 'powiat': a.get('powiat'), 'kod': kod, 'ulice': ulice, 'obiekty': ob[:40]}

def main():
    we = json.load(open(sys.argv[1])); wy = sys.argv[2]
    woj = we['woj']; cache = we.get('cache') or os.path.dirname(os.path.abspath(wy))
    os.makedirs(cache, exist_ok=True)
    pc = os.path.join(cache, f'overpass_{norm(woj).replace(" ", "_")}.json')
    if os.path.exists(pc):
        js = json.load(open(pc))
    else:
        if we.get('bezSieci'): json.dump({'woj': woj, 'blad': 'bez sieci i bez pamięci podręcznej'}, open(wy, 'w')); return
        siec.log('overpass', woj)
        js = None
        for proba in range(3):  # uprzejme ponowienie z rosnącą przerwą (lustra przeciążone / limit) — bez obchodzenia blokad
            js = siec.overpass_json(ZAP.replace('{woj}', woj), timeout=700)
            if js: break
            siec._martwe.clear(); time.sleep(90 * (proba + 1))
        if not js: json.dump({'woj': woj, 'blad': 'Overpass nie odpowiedział (limit/lustra) — wycofanie, ponów później'}, open(wy, 'w')); return
        json.dump(js, open(pc, 'w'))
    el = js.get('elements', [])
    miejsca = [e for e in el if e.get('tags', {}).get('place') in ('village', 'town') and e['tags'].get('name')]
    boiska = [e for e in el if e.get('tags', {}).get('leisure') == 'pitch']
    gry = {norm(m) for m in we.get('miastaGry', [])}
    zKlubem = [m for m in miejsca if norm(m['tags']['name']) in gry]
    # boisko → najbliższa miejscowość (≤ 1,5 km)
    przyp = {}
    for b in boiska:
        la, lo = srodek(b)
        if la is None: continue
        best = min(((km(la, lo, m['lat'], m['lon']), m) for m in miejsca), default=None, key=lambda x: x[0])
        if best and best[0] <= 1.5:
            m = best[1]; n = m['tags']['name']
            if norm(n) in gry: continue
            stare = przyp.get(m['id'])
            # pełnowymiarowe (bez „pitch:type=mini”/„multi”) i bliżej środka miejscowości wygrywa
            mini = b['tags'].get('sport') != 'soccer' or 'mini' in json.dumps(b['tags']).lower()
            if not stare or (stare['_mini'] and not mini) or (stare['_mini'] == mini and best[0] < stare['_d']):
                przyp[m['id']] = {'_m': m, '_d': best[0], '_mini': mini, 'b': b, 'la': la, 'lo': lo}
    kandydaci = list(przyp.values())
    adm = {}
    pa = os.path.join(cache, f'adm2_{norm(woj).replace(" ", "_")}.json')
    if os.path.exists(pa): adm = {int(k): v for k, v in json.load(open(pa)).items()}
    # Limit zapytań adresowych (Overpass liczy granice każdej miejscowości ~10 s): wszystkie już pobrane + nowe po kolei
    # z każdego okręgu (najbliższa miejscowość z klubem w grze), aż pula ma `limitKandydatow` — gra zużywa 0–3 na grupę w sezonie.
    LIMIT = int(we.get('limitKandydatow') or os.environ.get('NOWE_KLUBY_LIMIT_KANDYDATOW') or 200)  # mniej zapytań adresowych przy krótkim budżecie
    if len(kandydaci) > LIMIT:
        def okreg(p):
            return min(((km(p['_m']['lat'], p['_m']['lon'], z['lat'], z['lon']), z['tags']['name']) for z in zKlubem), default=(0, ''))[1]
        wybrane = [p for p in kandydaci if p['_m']['id'] in adm]
        # Dociąganie okolicy (okręg z wyczerpaną pulą): NOWE_KLUBY_OKOLICE="lat,lon,km[;lat,lon,km]" — kandydaci z tych kół
        # najpierw, ponad dotychczasową pulę (+NOWE_KLUBY_DOCIAG, domyślnie 30); przydział do okręgu i tak sprawdza gra (gmina → jednostka ZPN)
        kola = [tuple(map(float, k.split(','))) for k in (os.environ.get('NOWE_KLUBY_OKOLICE') or '').split(';') if k.strip()]
        if kola:
            ile = len(wybrane) + int(os.environ.get('NOWE_KLUBY_DOCIAG') or 30); LIMIT = max(LIMIT, ile)
            for p in sorted((p for p in kandydaci if p['_m']['id'] not in adm), key=lambda p: (1 if p['_mini'] else 0, p['_m']['id'])):
                if len(wybrane) >= ile: break
                if any(km(p['_m']['lat'], p['_m']['lon'], a, b) <= r for a, b, r in kola): wybrane.append(p)
        juz = {p['_m']['id'] for p in wybrane}
        grupy = {}
        for p in sorted((p for p in kandydaci if p['_m']['id'] not in adm and p['_m']['id'] not in juz), key=lambda p: (1 if p['_mini'] else 0, p['_m']['id'])):
            grupy.setdefault(okreg(p), []).append(p)
        kolejka = [g for _, g in sorted(grupy.items())]
        while len(wybrane) < LIMIT and any(kolejka):
            for g in kolejka:
                if g and len(wybrane) < LIMIT: wybrane.append(g.pop(0))
        kandydaci = wybrane
    ids = sorted(p['_m']['id'] for p in kandydaci)
    brak = [i for i in ids if i not in adm]
    if brak and not we.get('bezSieci'):
        PARTIA = int(we.get('partia', 20)); nieudane = 0
        for i in range(0, len(brak), PARTIA):
            js2 = None
            for proba in range(3):  # uprzejme ponowienie z przerwą (limit Overpass) — bez obchodzenia czegokolwiek
                js2 = siec.overpass_json(ZAP_ADM.replace('{ids}', ','.join(map(str, brak[i:i + PARTIA]))), timeout=600)
                if js2: break
                siec._martwe.clear(); time.sleep(60 * (proba + 1))
            if not js2:
                nieudane += 1; siec.log('overpass: partia adresów bez odpowiedzi — pominięta (ponów później)')
                if nieudane >= 3: siec.log('overpass: 3 partie bez odpowiedzi — wycofanie'); break
                continue
            cur = None
            for e in js2.get('elements', []):
                if e['type'] == 'node' and not e.get('tags'): cur = e['id']; adm.setdefault(cur, {'ulice': [], 'obiekty': []}); continue
                t = e.get('tags', {})
                if cur is None: continue
                if e['type'] == 'area':
                    adm_ = t.get('boundary') == 'administrative'  # nie diecezje/rejony (religious_administration itp.)
                    if adm_ and t.get('admin_level') == '7': adm[cur]['gmina'] = t.get('name')
                    elif adm_ and t.get('admin_level') == '6': adm[cur]['powiat'] = t.get('name')
                    elif t.get('boundary') == 'postal_code': adm[cur]['kod'] = t.get('postal_code')
                elif 'highway' in t and t.get('name'):
                    if t['name'] not in adm[cur]['ulice']: adm[cur]['ulice'].append(t['name'])
                    c = e.get('center') or {}
                    if c: adm[cur].setdefault('wspUlic', {}).setdefault(t['name'], [round(c['lat'], 5), round(c['lon'], 5)])
                elif t.get('addr:housenumber') and (t.get('addr:street') or t.get('addr:place')):
                    # każdy adres: ulica należy do miejscowości, gdy adresy na niej mają addr:city = ta miejscowość (także domy)
                    if t.get('addr:street') and t.get('addr:city'):
                        adm[cur].setdefault('uliceAdr', {}).setdefault(t['addr:city'], [])
                        if t['addr:street'] not in adm[cur]['uliceAdr'][t['addr:city']]: adm[cur]['uliceAdr'][t['addr:city']].append(t['addr:street'])
                    pc_, mc_ = t.get('addr:postcode'), t.get('addr:city') or t.get('addr:place')
                    if pc_ and mc_: adm[cur].setdefault('kodyAdr', {}).setdefault(mc_, []).append(pc_)  # kod miejscowości (z dowolnego adresu)
                    # numer tylko z obiektu niemieszkalnego (bez domów jednorodzinnych, bloków, gospodarstw)
                    if not any(k in t for k in ('amenity', 'shop', 'leisure', 'office', 'club', 'sport')) and (t.get('building') in MIESZKALNE or not t.get('building')): continue
                    adm[cur]['obiekty'].append({'ulica': t.get('addr:street'), 'miejsce': t.get('addr:place'), 'nr': t['addr:housenumber'], 'kod': t.get('addr:postcode'), 'miasto': t.get('addr:city'),
                                                'rodzaj': t.get('amenity') or t.get('shop') and 'shop' or t.get('leisure') or t.get('office') and 'office' or t.get('building'), 'nazwa': t.get('name')})
            json.dump(adm, open(pa + '.tmp', 'w'), ensure_ascii=False); os.replace(pa + '.tmp', pa)  # po każdej partii — limit kolejki (25 min) nie traci postępu
    out = []
    for p in kandydaci:
        m, b = p['_m'], p['b']
        wu = adm.get(m['id'], {}).get('wspUlic', {})
        ul = min(((km(p['la'], p['lo'], w[0], w[1]), n) for n, w in wu.items()), default=(None, None))
        ulica = b['tags'].get('addr:street') or (ul[1] if ul[0] is not None and ul[0] <= 0.35 else None)
        sas = min(((km(m['lat'], m['lon'], z['lat'], z['lon']), z['tags']['name']) for z in zKlubem), default=(None, None))
        out.append({
            'm': m['tags']['name'], 'woj': woj, 'typ': m['tags']['place'], 'lat': round(m['lat'], 5), 'lon': round(m['lon'], 5),
            'osmMiejsce': f"node/{m['id']}", 'teryt': m['tags'].get('teryt:simc'),
            'boisko': {'lat': round(p['la'], 5), 'lon': round(p['lo'], 5), 'osm': f"{b['type']}/{b['id']}", 'nawierzchnia': b['tags'].get('surface'),
                       'mini': p['_mini'], 'nr': b['tags'].get('addr:housenumber')},
            'ulicaPrzyBoisku': ulica, 'sasiad': sas[1], 'kmSasiad': round(sas[0], 1) if sas[0] is not None else None,
            **adres_miejscowosci(m['tags']['name'], adm.get(m['id'], {}), m['lat'], m['lon']),
        })
    for x in out:  # ulica boiska tylko, gdy należy do miejscowości (pula ulic) — inaczej adres z innej ulicy tej miejscowości
        if x['ulicaPrzyBoisku'] and x['ulicaPrzyBoisku'] not in x['ulice']: x['ulicaPrzyBoisku'] = None
    out = [x for x in out if x['kod'] and x['gmina'] and x['powiat'] and (x['ulice'] or x['obiekty'])]  # tylko pełny prawdziwy adres
    out.sort(key=lambda x: (x['sasiad'] or '', x['m']))
    json.dump({'woj': woj, 'miejscowosci': len(miejsca), 'boiska': len(boiska), 'zKlubemWGrze': len(zKlubem), 'zBoiskiem': len(przyp), 'zAdresem': len(kandydaci), 'pula': out,
               'zrodlo': 'OpenStreetMap (ODbL) przez Overpass; nazwy miejscowości zgodne z PRNG/TERYT (teryt:simc, gdy oznaczone)'},
              open(wy, 'w'), ensure_ascii=False, indent=1)
    siec.log(woj, 'miejscowości', len(miejsca), 'boisk', len(boiska), 'pula', len(out))

if __name__ == '__main__':
    main()
