#!/usr/bin/env python3
"""#1160 — układ boisk nowych klubów z OpenStreetMap, TYM SAMYM potokiem co obiekty klubów z danych (scripts/stadiony:
pobierz_obszar → analiza_stadionu → otoczenie → koduj): otoczenie 3D (base64), trybuny/bieżnia (KSZTALTY_OSM),
wymiary boiska, nawierzchnia, maszty (OBIEKTY_OSM). Klucz: id boiska OSM („way/123”) — nazwa klubu powstaje dopiero w grze.

Wejście: JSON puli (pula_miejscowosci.py) i plik wyjściowy; opcjonalnie limit boisk na województwo (domyślnie 40).
Sieć: Overpass, a gdy nie odpowiada — API OSM /map (jak buduj.py), uczciwy klient, pauzy, pamięć podręczna w katalogu wyjścia.
"""
import base64, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'stadiony'))
import siec, analiza, koduj  # noqa: E402


def main():
    pula = json.load(open(sys.argv[1])); wy = sys.argv[2]; limit = int(sys.argv[3]) if len(sys.argv) > 3 else 40
    stare = json.load(open(wy)) if os.path.exists(wy) else {}
    wpisy = sorted(pula.get('pula', []), key=lambda e: (e['boisko'].get('mini', False), -len(e.get('obiekty', []))))[:limit]
    ok = brak = 0
    for e in wpisy:
        b = e['boisko']; klucz = b['osm']
        if klucz in stare: ok += 1; continue
        typ, _, nr = klucz.partition('/')
        osm_id = int(nr) if typ == 'way' and nr.isdigit() else None
        m = siec.pobierz_obszar(b['lat'], b['lon'], analiza.R)
        if not m: siec.log('brak danych OSM dla', e['m'], klucz, '— pominięte (ponów później)'); brak += 1; continue
        a = analiza.analiza_stadionu(b['lat'], b['lon'], m, osm_id) or {}
        out = analiza.otoczenie({'nazwa': klucz, 'poziom': 9}, b['lat'], b['lon'], (a.get('boisko') or {}).get('osm') or osm_id, m)
        ks, ob = koduj.ksztalty_z({klucz: a}) if a.get('boisko') else ({}, {})
        stare[klucz] = {'otoczenie': base64.b64encode(koduj.koduj(out)).decode(), **({'ksztalt': ks[klucz]} if klucz in ks else {}), **({'obiekt': ob[klucz]} if klucz in ob else {})}
        ok += 1
        json.dump(stare, open(wy + '.tmp', 'w'), ensure_ascii=False); os.replace(wy + '.tmp', wy)
        siec.log('boisko', e['m'], klucz, 'budynki', len(out.get('b', [])), 'wymiary', (ob.get(klucz) or {}).get('boisko'))
    siec.log('boiska nowych klubów:', ok, 'gotowe,', brak, 'bez danych')


if __name__ == '__main__':
    main()
