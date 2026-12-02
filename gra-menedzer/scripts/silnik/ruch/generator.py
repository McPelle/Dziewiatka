# GENERATOR RUCHU — uruchamiany w Blenderze (bez okna):
#   blender -b <baza.blend> --python generator.py -- --wyjscie DIR [--style neutralny,dynamiczny,...] [--klipy trucht,strzal]
#           [--dna 123456] [--podglad [--podglad-katalog DIR] [--podglad-klipy a,b]] [--podmien trucht,sprint,...]
# Wynik: DIR/ruch_gen.glb (szkielet + siatka + nowe klipy), DIR/ruch_manifest.json (klipy, v_proj, metryki jakości),
#        DIR/ruch_cechy.json (cechy pozy/prędkości na klatkę — dopasowanie ruchu w grze), opcjonalnie DIR/pilkarz_gen.glb
#        (plik gry z podmienionymi klipami o tych samych nazwach) i DIR/podglad/*.png (arkusze klatek).
import bpy, sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Quaternion, Vector
from szkielet import Szkielet, PODLOGA
from style import STYLE, styl_z_dna
from klipy import katalog
import metryki

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(n, d=None):
    return argv[argv.index(n) + 1] if n in argv else d
WY = opt('--wyjscie', '/tmp/silnik_ruch'); os.makedirs(WY, exist_ok=True)
STYLE_W = opt('--style', 'neutralny,dynamiczny,oszczedny,zmeczony').split(',')
FILTR = set(opt('--klipy', '').split(',')) - {''}
PODMIEN = [x for x in opt('--podmien', '').split(',') if x]
BAZA = bpy.data.filepath
FPS = 30; dt = 1.0 / FPS
bpy.context.scene.render.fps = FPS

arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
sz = Szkielet(arm)
style = {n: STYLE[n] for n in STYLE_W if n in STYLE}
if opt('--dna'): style['dna' + opt('--dna')] = styl_z_dna(int(opt('--dna')))

KOSCI = [n for n in sz.kolejnosc if n != 'Root']
wyniki = {}  # nazwa → {'klatki': [(lok, loc_m)], 'petla', 'meta'}
t0 = time.time()
for nstyl, st in style.items():
    for k in katalog(st, nstyl if nstyl in STYLE else 'dna'):
        if FILTR and k.n.split('@')[0] not in FILTR and k.n not in FILTR: continue
        k.przygotuj_wtorny(sz, dt)
        klatki = []; info = []
        n = k.klatki + (1 if k.petla else 0)
        for f in range(n):
            if k.petla and f == k.klatki: klatki.append(klatki[0]); info.append(info[0]); continue
            r = k.poza(sz, f * dt, dt) or {}
            klatki.append(({b: sz.lok[b].copy() for b in KOSCI}, sz.loc_m.copy()))
            info.append(r)
        wyniki[k.n] = {'klatki': klatki, 'petla': k.petla, 'obj': k, 'info': info}
print('POZY', len(wyniki), 'klipów w', round(time.time() - t0, 1), 's')

# —— metryki jakości i cechy do dopasowania ruchu
manifest = {'fps': FPS, 'baza': os.path.basename(BAZA), 'style': style, 'klipy': {}}
cechy = {'fps': FPS, 'opis': metryki.OPIS_CECH, 'klipy': {}}
for n, w in wyniki.items():
    k = w['obj']
    m, c = metryki.analizuj(sz, k, w['klatki'], w['info'], dt)
    manifest['klipy'][n] = {'klatki': len(w['klatki']), 'petla': w['petla'], 'czas_s': round(k.klatki / FPS, 3), 'v_proj': getattr(k, 'v_proj', 0) or 0,
                            'opis': getattr(k, 'opis', ''), 'metryki': m}
    cechy['klipy'][n] = c
    flag = ' '.join(x for x in m.get('problemy', []))
    print(f"KLIP {n:28s} kl={len(w['klatki']):3d} slizg={m['slizg_max_ms']:.3f}m/s ({m['slizg_cm']:.1f}cm) pen={m['penetracja_cm']:.1f}cm kolano_min={m['kolano_min_st']:.0f}° skok={m['skok_max_st']:.0f}°({m['skok_kosc']}) zas={m['zasieg_brak_cm']} {m['gdzie']} {flag}")

# —— porównanie: te same metryki dla DOTYCHCZASOWYCH klipów gry (z pliku bazowego) przy prędkości projektowej gry
STARE_V = {'trucht': 3.2, 'sprint': 6.5, 'biegTylem': -2.6, 'stoi': 0.0, 'strzal': 0.0, 'podanie': 0.0, 'glowka': 0.0, 'wslizg': 0.0, 'aut': 0.0}
class _Stary:
    def __init__(self, v, T):
        self.p = type('P', (), {})(); vv = Vector((0, -v, 0))
        self.p.S = lambda t: vv * t; self.p.v = lambda t: vv
porownanie = {}
if '--bez-porownania' not in argv:
    from mathutils import Quaternion as _Q
    for nz, v in STARE_V.items():
        a = bpy.data.actions.get(nz)
        if not a: continue
        arm.animation_data.action = a
        if hasattr(a, 'slots') and len(a.slots): arm.animation_data.action_slot = a.slots[0]
        f0, f1 = map(int, a.frame_range); kl = []
        for f in range(f0, f1 + 1):
            bpy.context.scene.frame_set(f)
            lok = {b: arm.pose.bones[b].rotation_quaternion.copy() if arm.pose.bones[b].rotation_mode == 'QUATERNION' else arm.pose.bones[b].matrix_basis.to_quaternion() for b in KOSCI}
            kl.append((lok, sz.restR['pelvis'].to_matrix() @ arm.pose.bones['pelvis'].location))
        m, _ = metryki.analizuj(sz, _Stary(v, (f1 - f0) / FPS), kl, [{}] * len(kl), dt)
        porownanie[nz] = m
        print(f"STARY {nz:12s} slizg={m['slizg_cm']:.1f}cm ({m['slizg_max_ms']:.2f}m/s) pen={m['penetracja_cm']:.1f}cm kolano_min={m['kolano_min_st']:.0f}° skok={m['skok_max_st']:.0f}° {' '.join(m['problemy'])}")
    arm.animation_data.action = None
manifest['porownanie_stare_klipy'] = porownanie

# —— zapis akcji
def zapisz_akcje(arm, nazwa, klatki, sz):
    stara = bpy.data.actions.get(nazwa)
    if stara: bpy.data.actions.remove(stara)
    a = bpy.data.actions.new(nazwa); a.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = a
    n = len(klatki)
    for b in KOSCI:
        qs = [k[0][b] for k in klatki]
        if all(abs(q.w - 1) < 1e-6 for q in qs) and b not in ('pelvis',): continue  # kość nieruszana — bez kanału
        for i in range(1, n):  # ciągłość znaku kwaternionu (bez „przekręceń” przy interpolacji)
            if qs[i].dot(qs[i - 1]) < 0: qs[i] = -qs[i]
        pb = arm.pose.bones[b]; pb.rotation_mode = 'QUATERNION'
        dp = f'pose.bones["{b}"].rotation_quaternion'
        for j in range(4):
            fc = a.fcurves.new(dp, index=j, action_group=b)
            fc.keyframe_points.add(n)
            co = []
            for i in range(n): co += [float(i), qs[i][j]]
            fc.keyframe_points.foreach_set('co', co)
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
            fc.update()
    R = sz.restR['pelvis'].to_matrix().inverted()
    dp = 'pose.bones["pelvis"].location'
    for j in range(3):
        fc = a.fcurves.new(dp, index=j, action_group='pelvis'); fc.keyframe_points.add(n)
        co = []
        for i in range(n): co += [float(i), (R @ klatki[i][1])[j]]
        fc.keyframe_points.foreach_set('co', co)
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        fc.update()
    tr = arm.animation_data.nla_tracks.new(); tr.name = nazwa; tr.strips.new(nazwa, 1, a); arm.animation_data.action = None
    return a

def eksport(sciezka):
    for o in bpy.data.objects: o.select_set(o.type in ('MESH', 'ARMATURE'))
    bpy.ops.export_scene.gltf(filepath=sciezka, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
        export_image_format='WEBP', export_jpeg_quality=80, export_skins=True, export_morph=False, export_apply=False, export_yup=True)
    return os.path.getsize(sciezka)

stare = [t.name for t in arm.animation_data.nla_tracks]
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for n, w in wyniki.items(): zapisz_akcje(arm, n, w['klatki'], sz)
rozm = eksport(os.path.join(WY, 'ruch_gen.glb'))
manifest['glb'] = {'ruch_gen.glb': rozm}
print('GLB ruch_gen.glb', rozm)

# —— podgląd (arkusze klatek) — przed ponownym otwarciem pliku bazowego
if '--podglad' in argv:
    import podglad
    lista = [n for n in wyniki if '@' not in n or n.split('@')[1] in ('zmeczony', 'dynamiczny')]
    if opt('--podglad-klipy'): lista = [n for n in wyniki if n in opt('--podglad-klipy').split(',')]
    podglad.arkusze(arm, wyniki, lista, opt('--podglad-katalog', os.path.join(WY, 'podglad')))

json.dump(manifest, open(os.path.join(WY, 'ruch_manifest.json'), 'w'), ensure_ascii=False, indent=1)
json.dump(cechy, open(os.path.join(WY, 'ruch_cechy.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

# —— wersja „do podmiany”: plik gry z klipami o tych samych nazwach zastąpionymi wygenerowanymi
if PODMIEN:
    bpy.ops.wm.open_mainfile(filepath=BAZA)
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
    for nz in PODMIEN:
        if nz not in wyniki: print('BRAK klipu do podmiany', nz); continue
        for t in list(arm.animation_data.nla_tracks):
            if t.name == nz: arm.animation_data.nla_tracks.remove(t)
        zapisz_akcje(arm, nz, wyniki[nz]['klatki'], sz)
    r2 = eksport(os.path.join(WY, 'pilkarz_gen.glb'))
    print('GLB pilkarz_gen.glb', r2, 'podmienione:', ','.join(PODMIEN))
print('KONIEC', round(time.time() - t0, 1), 's')
