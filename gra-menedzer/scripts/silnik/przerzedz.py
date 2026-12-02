# Przerzedza klucze wybranych animacji w glb (co N-ta klatka + ostatnia), usuwa stałe kanały równe pozie spoczynkowej i kompaktuje bufor.
# Użycie: python3 przerzedz.py wej.glb wyj.glb N klip1,klip2,...  (lista „*” = wszystkie klipy)
import json, struct, sys
src, dst, krok = sys.argv[1], sys.argv[2], int(sys.argv[3]); nazwy = set(sys.argv[4].split(','))
WSZYSTKIE = '*' in nazwy
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; js = json.loads(b[20:20 + n]); o = 20 + n; bl = struct.unpack('<I', b[o:o + 4])[0]; bin_ = b[o + 8:o + 8 + bl]
KOMP = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16, 'VEC2': 2}
def dane(i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; st = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    k = KOMP[a['type']]; assert a['componentType'] == 5126
    return [struct.unpack_from('<%df' % k, bin_, st + 16 * 0 + j * 4 * k) for j in range(a['count'])]
nowe_acc = []
def dodaj_acc(wiersze, typ):
    js['accessors'].append({'componentType': 5126, 'count': len(wiersze), 'type': typ, '_dane': wiersze}); return len(js['accessors']) - 1
REST = {'translation': [0, 0, 0], 'rotation': [0, 0, 0, 1], 'scale': [1, 1, 1]}
usuniete = 0
for an in js['animations']:
    if not WSZYSTKIE and an['name'] not in nazwy: continue
    wejscia = {}; kanaly = []; samplery = []
    for ch in an['channels']:
        sm = an['samplers'][ch['sampler']]; t, v = dane(sm['input']), dane(sm['output'])
        node = js['nodes'][ch['target']['node']]; sciezka = ch['target']['path']; rest = node.get(sciezka, REST[sciezka])
        stala = all(max(abs(a - b) for a, b in zip(w, v[0])) < 1e-6 for w in v)
        if stala and max(abs(a - b) for a, b in zip(v[0], rest)) < 1e-5 and not (sciezka == 'rotation' and node['name'] in ('pelvis',)):
            usuniete += 1; continue  # kanał stały i równy pozycji spoczynkowej — mikser i tak wraca do wartości wyjściowej
        if stala: idx = [0, len(t) - 1] if len(t) > 1 else [0]
        else:
            idx = list(range(0, len(t), krok)); idx += [len(t) - 1] if idx[-1] != len(t) - 1 else []
        kl = tuple(t[i][0] for i in idx)
        if kl not in wejscia:
            ti = dodaj_acc([t[i] for i in idx], 'SCALAR'); js['accessors'][ti]['min'] = [kl[0]]; js['accessors'][ti]['max'] = [kl[-1]]; wejscia[kl] = ti
        nsm = {'input': wejscia[kl], 'interpolation': 'STEP' if stala else sm.get('interpolation', 'LINEAR'), 'output': dodaj_acc([v[i] for i in idx], js['accessors'][sm['output']]['type'])}
        samplery.append(nsm); kanaly.append({'sampler': len(samplery) - 1, 'target': ch['target']})
    an['channels'] = kanaly; an['samplers'] = samplery
print('usunieto stalych kanalow', usuniete)
# kompaktowanie: zbierz używane akcesory, przepisz bufor
uzyte = set()
def zbierz(x):
    if isinstance(x, dict):
        for k, w in x.items():
            if k in ('accessor', 'indices', 'input', 'output', 'inverseBindMatrices') and isinstance(w, int): uzyte.add(w)
            elif k == 'attributes': uzyte.update(w.values())
            elif k == 'targets' and isinstance(w, list): [uzyte.update(t.values()) for t in w]  # morph targets (mimika twarzy)
            else: zbierz(w)
    elif isinstance(x, list):
        for w in x: zbierz(w)
zbierz({k: v for k, v in js.items() if k != 'accessors'})
stare_bv = js['bufferViews']; nowy_bin = bytearray(); nowe_bv = []; mapa_bv = {}
def dodaj_bv(bajty, extra):
    while len(nowy_bin) % 4: nowy_bin.append(0)
    d = {'buffer': 0, 'byteOffset': len(nowy_bin), 'byteLength': len(bajty)}; d.update(extra); nowy_bin.extend(bajty); nowe_bv.append(d); return len(nowe_bv) - 1
# bufferView-y nieakcesorowe (obrazy) i akcesorowe używane
uzyte_bv = {js['accessors'][i]['bufferView'] for i in uzyte if 'bufferView' in js['accessors'][i]}
for i in uzyte:  # akcesory rzadkie (sparse, np. morph targets twarzy): ich bufferView-y indeksów i wartości
    sp = js['accessors'][i].get('sparse')
    if sp: uzyte_bv.update((sp['indices']['bufferView'], sp['values']['bufferView']))
for im in js.get('images', []):
    if 'bufferView' in im: uzyte_bv.add(im['bufferView'])
for i, bv in enumerate(stare_bv):
    if i in uzyte_bv:
        st = bv.get('byteOffset', 0); mapa_bv[i] = dodaj_bv(bin_[st:st + bv['byteLength']], {k: w for k, w in bv.items() if k not in ('buffer', 'byteOffset', 'byteLength')})
for im in js.get('images', []):
    if 'bufferView' in im: im['bufferView'] = mapa_bv[im['bufferView']]
nowe_akc = []; mapa_acc = {}; WSP = [None]
for i, a in enumerate(js['accessors']):
    if i not in uzyte: continue
    if '_dane' in a:
        k = KOMP[a['type']]; bajty = b''.join(struct.pack('<%df' % k, *w) for w in a.pop('_dane'))
        if WSP[0] is None: WSP[0] = bytearray()
        a['byteOffset'] = len(WSP[0]); WSP[0].extend(bajty); a['bufferView'] = -1
        if a['type'] != 'SCALAR': a.pop('min', None); a.pop('max', None)
    else:
        if 'bufferView' in a: a['bufferView'] = mapa_bv[a['bufferView']]
        if 'sparse' in a: a['sparse']['indices']['bufferView'] = mapa_bv[a['sparse']['indices']['bufferView']]; a['sparse']['values']['bufferView'] = mapa_bv[a['sparse']['values']['bufferView']]
    mapa_acc[i] = len(nowe_akc); nowe_akc.append(a)
def przemapuj(x):
    if isinstance(x, dict):
        for k, w in list(x.items()):
            if k in ('accessor', 'indices', 'input', 'output', 'inverseBindMatrices') and isinstance(w, int): x[k] = mapa_acc[w]
            elif k == 'attributes': x[k] = {kk: mapa_acc[vv] for kk, vv in w.items()}
            elif k == 'targets' and isinstance(w, list): x[k] = [{kk: mapa_acc[vv] for kk, vv in t.items()} for t in w]
            else: przemapuj(w)
    elif isinstance(x, list):
        for w in x: przemapuj(w)
przemapuj({k: v for k, v in js.items() if k != 'accessors'})
if WSP[0] is not None:
    iw = dodaj_bv(bytes(WSP[0]), {})
    for a in nowe_akc:
        if a.get('bufferView') == -1: a['bufferView'] = iw
js['accessors'] = nowe_akc; js['bufferViews'] = nowe_bv
while len(nowy_bin) % 4: nowy_bin.append(0)
js['buffers'] = [{'byteLength': len(nowy_bin)}]
j = json.dumps(js, separators=(',', ':')).encode()
while len(j) % 4: j += b' '
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(j) + 8 + len(nowy_bin)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(nowy_bin)) + b'BIN\x00' + bytes(nowy_bin)
open(dst, 'wb').write(out); print('zapisano', dst, len(out))
