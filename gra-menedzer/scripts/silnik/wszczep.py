# Wszczepia klipy z generatora (glb) do glb gry, NIE ruszając siatki, materiałów ani pozostałych klipów (prace innych narzędzi
# nad modelem zostają). Kanały kierowane po NAZWIE węzła (kości). Klip o tej samej nazwie w grze jest zastępowany.
# Użycie: python3 wszczep.py gra.(glb|ts) klipy.glb wyjscie.(glb|ts) klip1,klip2,...   (ts = modelPilkarza.ts z base64)
import base64, json, re, struct, sys

def wczytaj(p):
    if p.endswith('.ts'):
        s = open(p).read(); m = re.search(r'"([A-Za-z0-9+/=]{1000,})"', s); return base64.b64decode(m.group(1)), s.split('\n')[0]
    return open(p, 'rb').read(), None

def rozbierz(b):
    n = struct.unpack('<I', b[12:16])[0]; js = json.loads(b[20:20 + n]); o = 20 + n; bl = struct.unpack('<I', b[o:o + 4])[0]
    return js, bytearray(b[o + 8:o + 8 + bl])

gra_b, nag = wczytaj(sys.argv[1]); src_b, _ = wczytaj(sys.argv[2]); wy = sys.argv[3]; nazwy = [x for x in sys.argv[4].split(',') if x]
G, gbin = rozbierz(gra_b); Sj, sbin = rozbierz(src_b)
wezly = {n.get('name'): i for i, n in enumerate(G['nodes'])}
srcanim = {a['name']: a for a in Sj['animations']}
G['animations'] = [a for a in G['animations'] if a['name'] not in nazwy]
def kopiuj_acc(i):
    a = dict(Sj['accessors'][i]); bv = Sj['bufferViews'][a['bufferView']]
    st = bv.get('byteOffset', 0) + a.get('byteOffset', 0); k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    dane = bytes(sbin[st:st + a['count'] * k * 4])
    while len(gbin) % 4: gbin.append(0)
    G['bufferViews'].append({'buffer': 0, 'byteOffset': len(gbin), 'byteLength': len(dane)}); gbin.extend(dane)
    a['bufferView'] = len(G['bufferViews']) - 1; a.pop('byteOffset', None); G['accessors'].append(a); return len(G['accessors']) - 1
dodane = 0
for n in nazwy:
    a = srcanim.get(n)
    if not a: print('BRAK klipu w źródle:', n); continue
    mapa = {}; samplery = []; kanaly = []
    for ch in a['channels']:
        wn = Sj['nodes'][ch['target']['node']].get('name')
        if wn not in wezly: continue
        sm = a['samplers'][ch['sampler']]
        for k in ('input', 'output'):
            if sm[k] not in mapa: mapa[sm[k]] = kopiuj_acc(sm[k])
        samplery.append({'input': mapa[sm['input']], 'output': mapa[sm['output']], 'interpolation': sm.get('interpolation', 'LINEAR')})
        kanaly.append({'sampler': len(samplery) - 1, 'target': {'node': wezly[wn], 'path': ch['target']['path']}})
    G['animations'].append({'name': n, 'channels': kanaly, 'samplers': samplery}); dodane += 1
while len(gbin) % 4: gbin.append(0)
G['buffers'] = [{'byteLength': len(gbin)}]
j = json.dumps(G, separators=(',', ':')).encode()
while len(j) % 4: j += b' '
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(j) + 8 + len(gbin)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(gbin)) + b'BIN\x00' + bytes(gbin)
if wy.endswith('.ts'):
    open(wy, 'w').write((nag or '// model') + '\nexport const PILKARZ_GLB = "' + base64.b64encode(out).decode() + '";\n')
else: open(wy, 'wb').write(out)
print('wszczepiono', dodane, 'klipów →', wy, len(out), 'B')
