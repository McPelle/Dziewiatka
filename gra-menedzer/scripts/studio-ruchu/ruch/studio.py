# STUDIO RUCHU — Blender bez okna (moduły generatora z scripts/silnik/ruch używane bez zmian, tylko importowane):
#   blender -b <baza.blend> --python studio.py -- --wyjscie DIR [--style neutralny,dynamiczny,oszczedny] [--dna N,M]
#           [--klipy a,b] [--podglad [--podglad-klipy a,b]]
# Wynik: DIR/studio_ruch.glb (klipy), DIR/studio_manifest.json (klipy, źródła, metryki), DIR/podglad/*.png (arkusze klatek).
import bpy, sys, os, json, math, time
TU = os.path.dirname(os.path.abspath(__file__))
SILNIK = os.path.join(os.path.dirname(os.path.dirname(TU)), 'silnik', 'ruch')
sys.path.insert(0, SILNIK); sys.path.insert(0, TU)
from mathutils import Vector
from szkielet import Szkielet, PODLOGA
from style import STYLE, styl_z_dna
import metryki
from klipy_studio import katalog
import metryki_studio

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(n, d=None): return argv[argv.index(n) + 1] if n in argv else d
WY = opt('--wyjscie', '/tmp/studio_ruchu'); os.makedirs(WY, exist_ok=True)
STYLE_W = opt('--style', 'neutralny,dynamiczny,oszczedny').split(',')
FILTR = set(opt('--klipy', '').split(',')) - {''}
FPS = 30; dt = 1.0 / FPS
bpy.context.scene.render.fps = FPS
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
sz = Szkielet(arm)
style = {n: STYLE[n] for n in STYLE_W if n in STYLE}
for d in (opt('--dna', '') or '').split(','):
    if d: style['dna' + d] = styl_z_dna(int(d))
KOSCI = [n for n in sz.kolejnosc if n != 'Root']

wyniki = {}; t0 = time.time()
for nstyl, st in style.items():
    for k in katalog(st, nstyl):
        baza = k.n.split('@')[0]
        if FILTR and baza not in FILTR and k.n not in FILTR: continue
        try:
            k.przygotuj_wtorny(sz, dt)
            klatki = []; info = []
            n = k.klatki + (1 if k.petla else 0)
            for f in range(n):
                if k.petla and f == k.klatki: klatki.append(klatki[0]); info.append(info[0]); continue
                r = k.poza(sz, f * dt, dt) or {}
                klatki.append(({b: sz.lok[b].copy() for b in KOSCI}, sz.loc_m.copy())); info.append(r)
            wyniki[k.n] = {'klatki': klatki, 'petla': k.petla, 'obj': k, 'info': info}
        except Exception:
            import traceback; print('BŁĄD klipu', k.n); traceback.print_exc()
print('POZY', len(wyniki), 'klipów w', round(time.time() - t0, 1), 's')

manifest = {'fps': FPS, 'baza': os.path.basename(bpy.data.filepath), 'style': style, 'klipy': {}}
for n, w in wyniki.items():
    k = w['obj']
    try:
        m, _ = metryki.analizuj(sz, k, w['klatki'], w['info'], dt)
        m.update(metryki_studio.analizuj(sz, k, w['klatki']))
    except Exception:
        import traceback; print('BŁĄD metryk', n); traceback.print_exc(); continue
    pr = m['problemy']
    if m['przeprost_lokcia_st'] < -8: pr.append('PRZEPROST_ŁOKCIA')
    if m['penetracja_ciala_cm'] < -2.0 and not getattr(k, 'lezy', False): pr.append('PENETRACJA_CIAŁA')
    manifest['klipy'][n] = {'klatki': len(w['klatki']), 'petla': w['petla'], 'czas_s': round(k.klatki / FPS, 3), 'v_proj': getattr(k, 'v_proj', 0) or 0,
                            'opis': getattr(k, 'opis', ''), 'zrodlo': getattr(k, 'zrodlo', 'model biomechaniczny (pozy kluczowe)'),
                            'grupa': getattr(k, 'grupa', ''), 'kontakt_s': getattr(k, 'kontakt_s', None), 'metryki': m}
    print(f"KLIP {n:30s} kl={len(w['klatki']):3d} slizg={m['slizg_cm']:5.1f}cm ({m['slizg_max_ms']:.2f}m/s) pen={m['penetracja_cm']:5.1f} cialo={m['penetracja_ciala_cm']:5.1f} kolano_min={m['kolano_min_st']:4.0f}° lokiec_min={m['przeprost_lokcia_st']:4.0f}° skok={m['skok_max_st']:3.0f}°({m['skok_kosc']}) zas={m['zasieg_brak_cm']} {' '.join(pr)}")


def zapisz_akcje(arm, nazwa, klatki):
    stara = bpy.data.actions.get(nazwa)
    if stara: bpy.data.actions.remove(stara)
    a = bpy.data.actions.new(nazwa); a.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = a
    n = len(klatki)
    for b in KOSCI:
        qs = [k[0][b] for k in klatki]
        if all(abs(q.w - 1) < 1e-6 for q in qs) and b != 'pelvis': continue
        for i in range(1, n):
            if qs[i].dot(qs[i - 1]) < 0: qs[i] = -qs[i]
        pb = arm.pose.bones[b]; pb.rotation_mode = 'QUATERNION'
        dp = f'pose.bones["{b}"].rotation_quaternion'
        for j in range(4):
            fc = a.fcurves.new(dp, index=j, action_group=b); fc.keyframe_points.add(n)
            co = []
            for i in range(n): co += [float(i), qs[i][j]]
            fc.keyframe_points.foreach_set('co', co)
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
            fc.update()
    R = sz.restR['pelvis'].to_matrix().inverted(); dp = 'pose.bones["pelvis"].location'
    for j in range(3):
        fc = a.fcurves.new(dp, index=j, action_group='pelvis'); fc.keyframe_points.add(n)
        co = []
        for i in range(n): co += [float(i), (R @ klatki[i][1])[j]]
        fc.keyframe_points.foreach_set('co', co)
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        fc.update()
    tr = arm.animation_data.nla_tracks.new(); tr.name = nazwa; tr.strips.new(nazwa, 1, a); arm.animation_data.action = None


for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for n, w in wyniki.items(): zapisz_akcje(arm, n, w['klatki'])
for o in bpy.data.objects: o.select_set(o.type == 'ARMATURE')  # same kości + klipy (siatka zostaje w grze)
sciezka = os.path.join(WY, 'studio_ruch.glb')
bpy.ops.export_scene.gltf(filepath=sciezka, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_morph=False, export_apply=False, export_yup=True)
manifest['glb'] = {'studio_ruch.glb': os.path.getsize(sciezka)}
print('GLB', sciezka, os.path.getsize(sciezka))
if '--podglad' in argv:
    import podglad
    lista = [n for n in wyniki if '@' not in n]
    if opt('--podglad-klipy'): lista = [n for n in wyniki if n in opt('--podglad-klipy').split(',') or n.split('@')[0] in opt('--podglad-klipy').split(',')]
    podglad.arkusze(arm, wyniki, lista, os.path.join(WY, 'podglad'))
json.dump(manifest, open(os.path.join(WY, 'studio_manifest.json'), 'w'), ensure_ascii=False, indent=1)
print('KONIEC', round(time.time() - t0, 1), 's')
