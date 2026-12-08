# Pakowanie klipów studia do gry: minimalny glTF (same węzły-kości po nazwach + animacje), co 2. klucz, obroty jako int16
# znormalizowane (glTF 2.0 dopuszcza to dla wyjść samplerów rotacji; three.js GLTFLoader dekoduje), przesunięcie tylko miednicy.
# Wynik: public3d/ruch-studio-<hash>.glb (plik binarny — strona: 3d/…, pobierany leniwie przy wejściu w mecz 3D, kopia w Cache API)
# + src/ui/three/zasoby/ruchStudioKlipy.ts (MAŁY: nazwa pliku, lista klipów zapętlonych, chwile kontaktu, grupy — bez danych klipów).
# Użycie: python3 pakuj.py studio_ruch.glb modelPilkarza.ts wyjscie.ts studio_manifest.json [--style neutralny,dynamiczny,oszczedny]
import base64, glob, hashlib, json, os, re, struct, sys
import numpy as np

src, gra, wy, man = sys.argv[1:5]
STYLE = ['', 'dynamiczny', 'oszczedny']
if '--style' in sys.argv: STYLE = ['' if s == 'neutralny' else s for s in sys.argv[sys.argv.index('--style') + 1].split(',')]


def rozbierz(b):
    n = struct.unpack('<I', b[12:16])[0]; js = json.loads(b[20:20 + n]); o = 20 + n; bl = struct.unpack('<I', b[o:o + 4])[0]
    return js, bytes(b[o + 8:o + 8 + bl])


def czytaj_acc(js, binb, i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]
    k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; st = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    dt = {5126: np.float32, 5122: np.int16}[a['componentType']]
    x = np.frombuffer(binb, dtype=dt, count=a['count'] * k, offset=st).reshape(a['count'], k).astype(np.float64)
    if a.get('normalized'): x = x / 32767.0
    return x


S, sbin = rozbierz(open(src, 'rb').read())
s = open(gra).read(); G, _ = rozbierz(base64.b64decode(re.search(r'"([A-Za-z0-9+/=]{1000,})"', s).group(1)))
kosci_gry = {n.get('name') for n in G['nodes']}
M = json.load(open(man))['klipy']

wezly = []; idx = {}
buf = bytearray(); bviews = []; accs = []; anims = []
def dodaj(arr, typ, comp, norm=False, minmax=False):
    while len(buf) % 4: buf.append(0)
    dane = arr.tobytes(); bviews.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(dane)}); buf.extend(dane)
    a = {'bufferView': len(bviews) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
    if norm: a['normalized'] = True
    if minmax: a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
    accs.append(a); return len(accs) - 1

petle = []; kontakt = {}; grupy = {}
for a in S['animations']:
    nazwa = a['name']; baza, _, styl = nazwa.partition('@')
    if styl not in STYLE: continue
    info = M.get(nazwa, {})
    if info.get('petla'): petle.append(nazwa)
    if info.get('kontakt_s') is not None and styl == '': kontakt[baza] = round(info['kontakt_s'] * info['czas_s'], 3)
    if styl == '': grupy.setdefault(info.get('grupa') or 'inne', []).append(baza)
    kanaly = []; samplery = []; czasy = {}
    for ch in a['channels']:
        wn = S['nodes'][ch['target']['node']].get('name'); sciezka = ch['target']['path']
        if wn not in kosci_gry or sciezka == 'scale': continue
        if sciezka == 'translation' and wn not in ('pelvis', 'Root'): continue
        sm = a['samplers'][ch['sampler']]
        t = czytaj_acc(S, sbin, sm['input'])[:, 0]; v = czytaj_acc(S, sbin, sm['output'])
        keep = list(range(0, len(t), 2))
        if keep[-1] != len(t) - 1: keep.append(len(t) - 1)
        t2 = t[keep].astype(np.float32); v2 = v[keep]
        kl = t2.tobytes()
        if kl not in czasy: czasy[kl] = dodaj(t2, 'SCALAR', 5126, minmax=True)
        czas_acc = czasy[kl]
        if wn not in idx: idx[wn] = len(wezly); wezly.append({'name': wn})
        if sciezka == 'rotation':
            for i in range(1, len(v2)):
                if np.dot(v2[i], v2[i - 1]) < 0: v2[i] = -v2[i]
            out = dodaj(np.round(np.clip(v2, -1, 1) * 32767).astype(np.int16), 'VEC4', 5122, norm=True)
        else:
            out = dodaj(v2.astype(np.float32), 'VEC3', 5126)
        samplery.append({'input': czas_acc, 'output': out, 'interpolation': 'LINEAR'})
        kanaly.append({'sampler': len(samplery) - 1, 'target': {'node': idx[wn], 'path': sciezka}})
    anims.append({'name': nazwa, 'channels': kanaly, 'samplers': samplery})

while len(buf) % 4: buf.append(0)
J = {'asset': {'version': '2.0', 'generator': 'studio-ruchu (Dziewiątka)'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(wezly)))}], 'nodes': wezly,
     'animations': anims, 'accessors': accs, 'bufferViews': bviews, 'buffers': [{'byteLength': len(buf)}]}
j = json.dumps(J, separators=(',', ':')).encode()
while len(j) % 4: j += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(j) + 8 + len(buf)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(buf)) + b'BIN\x00' + bytes(buf)
PUB = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(wy)), '..', '..', '..', '..', 'public3d'))
os.makedirs(PUB, exist_ok=True)
for stary in glob.glob(os.path.join(PUB, 'ruch-studio-*.glb')): os.remove(stary)
plik = f'ruch-studio-{hashlib.sha1(glb).hexdigest()[:10]}.glb'
open(os.path.join(PUB, plik), 'wb').write(glb)
ts = ('// Klipy ruchu ze studia ruchu (scripts/studio-ruchu): mocap CMU (mocap.cs.cmu.edu, NSF EIA-0196217) przeniesiony na rig gry\n'
      '// + model biomechaniczny. Wygenerowane skryptem `node scripts/studio-ruchu/studio.mjs pakuj` — nie edytować ręcznie.\n'
      f'export const RUCH_STUDIO_PETLE: string[] = {json.dumps(sorted(petle))};\n'
      f'/** Chwila kontaktu z piłką [s] w klipach (styl neutralny). */\nexport const RUCH_STUDIO_KONTAKT: Record<string, number> = {json.dumps(kontakt, ensure_ascii=False)};\n'
      f'export const RUCH_STUDIO_GRUPY: Record<string, string[]> = {json.dumps({k: sorted(set(v)) for k, v in grupy.items()}, ensure_ascii=False)};\n'
      '/** Paczka klipów (glTF binarny, obroty int16): public3d/ → na stronie 3d/ (scripts/build-strona.mjs); pobierana leniwie (ruchStudio.ts). */\n'
      f'export const RUCH_STUDIO_PLIK = "3d/{plik}";\nexport const RUCH_STUDIO_BAJTY = {len(glb)};\n')
open(wy, 'w').write(ts)
print(f'spakowano {len(anims)} klipów ({len(wezly)} kości) → {os.path.join(PUB, plik)}: glb {len(glb) // 1024} KB; {wy}: ts {len(ts)} B')
