# Koń policji konnej — model 3D z Blendera (headless), w całości z własnej geometrii (bez modeli zewnętrznych).
# Uruchomienie: blender -b -P scripts/kon3d/kon.py -- <katalog_wyjścia> <kon_hi.obj z rzezba.py> [podglad [widoki]]
# Etapy: 1) bryła anatomiczna (rzezba.py: pole odległości z mięśni szyi, piersi, łopatki, zadu, ud, podudzia; stawy nóg; łeb
#        z żuchwą i chrapami; kopyta i uszy) = JEDNA gładka siatka (high poly), 2) siatka gry (decymacja, UV),
#        3) wypalenie map 4096: normalne (rzeźba + włos) i AO, 4) szkielet + wagi, 5) grzywa, grzywka, ogon (pasma), oczy,
#        6) rząd: czaprak, siodło, popręg, napierśnik, ogłowie, wędzidło, owijki, 7) klipy: stoi, stoiOdciazona, step, glowa,
#        ogon, uszy, 8) eksport glb (dalej scripts/kon3d/buduj.sh: gltfpack → KTX2 + meshopt).
# Osie: Blender Z w górę, przód konia = −Y (glTF: +Z). Pomocnik P(x, h, z): x — bok (+ lewy bok konia patrząc z tyłu... jak w grze),
# h — wysokość, z — przód (oś gry). Wymiary: koń policyjny ok. 1,65 m w kłębie (półkrew), długość tułowia ok. 1,65 m.
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Quaternion, Matrix, Euler
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['/tmp/kon']
OUT = ARG[0]; PODGLAD = 'podglad' in ARG; os.makedirs(OUT, exist_ok=True)
random.seed(1965)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene

def P(x, h, z): return Vector((x, -z, h))
def aktywny(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

# ——— 1) bryła: rzeźba SDF (scripts/kon3d/rzezba.py → OBJ, jedna gładka powierzchnia) ———
OBJ = ARG[1] if len(ARG) > 1 and ARG[1].endswith('.obj') else os.path.join(OUT, 'kon_hi.obj')
bpy.ops.wm.obj_import(filepath=OBJ, forward_axis='NEGATIVE_Z', up_axis='Y')
HI = bpy.context.selected_objects[0]; HI.name = 'kon_hi'; aktywny(HI); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth()
print('HIGH POLY:', len(HI.data.polygons))

# ——— podgląd (Cycles, światło dzienne) ———
def swiatlo_dzienne():
    w = bpy.data.worlds.new('dzien'); SC.world = w; w.use_nodes = True; nt = w.node_tree
    sky = nt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(140)
    nt.links.new(sky.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = 0.25
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(140))); sun = bpy.context.object; sun.data.energy = 3.0; sun.data.angle = math.radians(2)
    bpy.ops.mesh.primitive_plane_add(size=30); g = bpy.context.object; mg = bpy.data.materials.new('trawa'); mg.use_nodes = True
    mg.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.25, 0.1, 1); mg.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95; g.data.materials.append(mg)
def render(nazwa, kam, cel, res=900, ogn=50, spp=24):
    cam = bpy.data.objects.get('kam')
    if not cam:
        cd = bpy.data.cameras.new('kam'); cam = bpy.data.objects.new('kam', cd); SC.collection.objects.link(cam); SC.camera = cam
    cam.data.lens = ogn; cam.location = kam; cam.rotation_euler = (Vector(cel) - Vector(kam)).to_track_quat('-Z', 'Y').to_euler()
    SC.render.engine = 'CYCLES'; SC.cycles.samples = spp; SC.cycles.use_denoising = False; SC.cycles.device = 'CPU'
    SC.render.resolution_x = SC.render.resolution_y = res; SC.render.filepath = os.path.join(OUT, nazwa + '.png'); bpy.ops.render.render(write_still=True)
WIDOKI = {'profil': (P(-4.6, 1.15, 0.12), P(0, 1.05, 0.12)), 'tq': (P(-3.2, 1.5, 3.0), P(0, 1.05, 0.2)), 'przod': (P(-0.3, 1.4, 4.4), P(0, 1.1, 0.3)),
          'tyl': (P(0.6, 1.5, -4.2), P(0, 1.05, -0.2)), 'glowa': (P(-1.1, 1.75, 1.9), P(0, 1.62, 1.08))}
if PODGLAD:
    mk = bpy.data.materials.new('siersc'); mk.use_nodes = True; b = mk.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.16, 0.06, 0.025, 1); b.inputs['Roughness'].default_value = 0.5
    HI.data.materials.append(mk); swiatlo_dzienne()
    for n in (ARG[-1].split(',') if ',' in ARG[-1] or ARG[-1] in WIDOKI else WIDOKI): render('p_' + n, *WIDOKI[n], res=700, ogn=50 if n != 'glowa' else 60, spp=48)
    sys.exit(0)

# ═══════════════════════ pełny model ═══════════════════════
from mathutils.bvhtree import BVHTree

ROZ = int(os.environ.get('KON_TEKSTURY', '4096'))      # źródło 4K (gra wybiera 4096 albo 2048 po gltfpack -tl)
CEL_TROJ = int(os.environ.get('KON_TROJKATY', '36000'))
def W(x, h, z): return P(x, h, z)
UNIES = 0.09
def unies(x, h, z):  # to samo odkształcenie co w rzezba.py (łeb i górna szyja wyżej)
    s = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (v - a) / (b - a))))
    # odwrotność p.h -= U·s(z)·s(h) — przybliżenie jednym krokiem
    return (x, h + UNIES * s(0.5, 0.98, z) * s(1.2, 1.6, h), z)
def Wu(x, h, z): return W(*unies(x, h, z))

# ——— 2) siatka gry: decymacja + UV ———
aktywny(HI); bpy.ops.object.duplicate(); LO = bpy.context.object; LO.name = 'kon'
m = LO.modifiers.new('dec', 'DECIMATE'); m.ratio = min(1.0, CEL_TROJ / max(1, len(LO.data.polygons))); bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0025); bpy.ops.object.mode_set(mode='OBJECT')
LO.data.validate(); LO.data.update()
bpy.ops.object.shade_smooth()
print('LOW POLY:', len(LO.data.polygons))
LO.data.calc_loop_triangles()
bvh = BVHTree.FromObject(LO, bpy.context.evaluated_depsgraph_get())
def na_powierzchni(p, off):
    loc, n, _, _ = bvh.find_nearest(p)
    if loc is None: return p, Vector((0, 0, 1))
    return loc + n * off, n

# ——— maski sierści w kolorach wierzchołków (COLOR_0): R — „podpalanie” ciemnych nóg i uszu (gniada), G — jaśniejsze chrapy
# i okolice oczu, B — wysokość na nogach (pęciny/skarpetki z DNA, kopyto B < 0,14), A — odmiany na łbie (gwiazdka → łysina) ———
GL_A, GL_B = Vector(Wu(0, 1.88, 1.06)), Vector(Wu(0, 1.43, 1.33))      # czoło między oczami → chrapy
OS_GL = (GL_B - GL_A).normalized(); PRZOD_GL = Vector(W(0, 0.35, 0.56)).normalized() if False else OS_GL.cross(Vector((1, 0, 0))).normalized()
if PRZOD_GL.dot(Vector((0, -1, 0))) < 0: PRZOD_GL = -PRZOD_GL
me = LO.data; ca = me.color_attributes.new('maski', 'FLOAT_COLOR', 'POINT')
def sst(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
for v in me.vertices:
    x, zb, h = v.co.x, -v.co.y, v.co.z; n = v.normal
    R = 1 - sst(0.52, 0.74, h) if h < 0.9 else (1.0 if h > 2.07 else 0.0)
    d_ch = (v.co - GL_B).length; along = (v.co - GL_A).dot(OS_GL) / (GL_B - GL_A).length
    G = max(1 - sst(0.05, 0.12, d_ch), 0.0)
    B = min(1.0, h / 0.6) if h < 0.75 else 1.0
    fr = sst(0.25, 0.7, n.dot(PRZOD_GL)); mid = max(0.0, 1 - abs(x) / 0.075)
    prof = 1.0 if along < 0.12 else (0.75 - 0.1 * along if along < 0.95 else 0.55)
    A = fr * mid * prof * (1 if -0.08 < along < 1.05 else 0)
    ca.data[v.index].color = (R, G, B, A)
me.color_attributes.active_color = ca

# ——— 3) wypalanie map: normalne (rzeźba + włos) i AO, 4096 ———
def obraz(n, r, nie_kolor=True):
    im = bpy.data.images.new(n, r, r, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color' if nie_kolor else 'sRGB'; return im
mhi = bpy.data.materials.new('hi'); mhi.use_nodes = True; nt = mhi.node_tree; bs = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
# włos: szum rozciągnięty wzdłuż kierunku włosa (tułów — ku tyłowi, nogi — w dół), bardzo drobny
mp1 = nt.nodes.new('ShaderNodeMapping'); mp1.inputs['Scale'].default_value = (320, 28, 320); nt.links.new(tc.outputs['Object'], mp1.inputs[0])
mp2 = nt.nodes.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (320, 320, 28); nt.links.new(tc.outputs['Object'], mp2.inputs[0])
n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Detail'].default_value = 4; nt.links.new(mp1.outputs[0], n1.inputs[0])
n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Detail'].default_value = 4; nt.links.new(mp2.outputs[0], n2.inputs[0])
mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0.95; mr.inputs[2].default_value = 0.70; nt.links.new(sep.outputs['Z'], mr.inputs[0])
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; nt.links.new(mr.outputs[0], mx.inputs['Factor']); nt.links.new(n1.outputs['Fac'], mx.inputs['A']); nt.links.new(n2.outputs['Fac'], mx.inputs['B'])
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25; bump.inputs['Distance'].default_value = 0.001
nt.links.new(mx.outputs['Result'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], bs.inputs['Normal'])
HI.data.materials.clear(); HI.data.materials.append(mhi)
mlo = bpy.data.materials.new('siersc'); mlo.use_nodes = True; LO.data.materials.clear(); LO.data.materials.append(mlo)
nl = mlo.node_tree; bl = nl.nodes['Principled BSDF']
img_n = obraz('kon_normalne', ROZ); img_ao = obraz('kon_ao', ROZ)
tn = nl.nodes.new('ShaderNodeTexImage'); tn.image = img_n; ta = nl.nodes.new('ShaderNodeTexImage'); ta.image = img_ao
SC.render.engine = 'CYCLES'; SC.cycles.device = 'CPU'; SC.render.bake.margin = 16; SC.cycles.use_denoising = False
if not SC.world: SC.world = bpy.data.worlds.new('ao')
SC.world.light_settings.distance = 0.6
bpy.ops.object.select_all(action='DESELECT'); HI.select_set(True); LO.select_set(True); bpy.context.view_layer.objects.active = LO
print('DBG dzielona', LO.data == HI.data, 'uv', len(LO.data.uv_layers), 'mat hi', [m.name for m in HI.data.materials], 'lo', [m.name for m in LO.data.materials], 'sel', [o.name for o in bpy.context.selected_objects])
nl.nodes.active = tn; SC.cycles.samples = 1
bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_selected_to_active=True, cage_extrusion=0.02, max_ray_distance=0.06, margin=16)
nl.nodes.active = ta; SC.cycles.samples = int(os.environ.get('KON_AO_PROBKI', '48')); aktywny(LO)
HI.hide_render = True; bpy.ops.object.bake(type='AO', use_selected_to_active=False, margin=16)
# albedo 4096: przebieg włosa (drobne pasma wzdłuż kierunku włosa: tułów ku tyłowi, nogi w dół) + łagodne plamy odcienia
img_w = obraz('kon_wlos', ROZ, False); tw = nl.nodes.new('ShaderNodeTexImage'); tw.image = img_w
tcl = nl.nodes.new('ShaderNodeTexCoord'); sl_ = nl.nodes.new('ShaderNodeSeparateXYZ'); nl.links.new(tcl.outputs['Object'], sl_.inputs[0])
def szum(skala, det):
    m_ = nl.nodes.new('ShaderNodeMapping'); m_.inputs['Scale'].default_value = skala; nl.links.new(tcl.outputs['Object'], m_.inputs[0])
    n_ = nl.nodes.new('ShaderNodeTexNoise'); n_.inputs['Detail'].default_value = det; nl.links.new(m_.outputs[0], n_.inputs[0]); return n_
w1, w2, pl = szum((260, 22, 260), 6), szum((260, 260, 22), 6), szum((7, 7, 7), 3)
mrl = nl.nodes.new('ShaderNodeMapRange'); mrl.inputs[1].default_value = 0.95; mrl.inputs[2].default_value = 0.70; nl.links.new(sl_.outputs['Z'], mrl.inputs[0])
mxl = nl.nodes.new('ShaderNodeMix'); mxl.data_type = 'FLOAT'; nl.links.new(mrl.outputs[0], mxl.inputs['Factor']); nl.links.new(w1.outputs['Fac'], mxl.inputs['A']); nl.links.new(w2.outputs['Fac'], mxl.inputs['B'])
r1 = nl.nodes.new('ShaderNodeMapRange'); r1.inputs[1].default_value = 0.3; r1.inputs[2].default_value = 0.7; r1.inputs[3].default_value = 0.52; r1.inputs[4].default_value = 1.0; nl.links.new(mxl.outputs['Result'], r1.inputs[0])
r2 = nl.nodes.new('ShaderNodeMapRange'); r2.inputs[1].default_value = 0.3; r2.inputs[2].default_value = 0.7; r2.inputs[3].default_value = 0.84; r2.inputs[4].default_value = 1.08; nl.links.new(pl.outputs['Fac'], r2.inputs[0])
ml = nl.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; nl.links.new(r1.outputs[0], ml.inputs[0]); nl.links.new(r2.outputs[0], ml.inputs[1])
em = nl.nodes.new('ShaderNodeEmission'); nl.links.new(ml.outputs[0], em.inputs['Color']); wyj = nl.nodes['Material Output']; stary = wyj.inputs['Surface'].links[0].from_socket
nl.links.new(em.outputs[0], wyj.inputs['Surface']); nl.nodes.active = tw; SC.cycles.samples = 4; bpy.ops.object.bake(type='EMIT', margin=16)
nl.links.new(stary, wyj.inputs['Surface']); nl.links.new(tw.outputs['Color'], bl.inputs['Base Color'])
for im in (img_n, img_ao, img_w): im.filepath_raw = os.path.join(OUT, im.name + '.png'); im.file_format = 'PNG'; im.save()
print('WYPALONE', ROZ)
# materiał do eksportu: normalne + okluzja (grupa „glTF Material Output”); kolor w grze z DNA (maski w COLOR_0)
nm = nl.nodes.new('ShaderNodeNormalMap'); nl.links.new(tn.outputs['Color'], nm.inputs['Color']); nl.links.new(nm.outputs['Normal'], bl.inputs['Normal'])
bl.inputs['Roughness'].default_value = 0.55
gr = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); gr.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
gn = nl.nodes.new('ShaderNodeGroup'); gn.node_tree = gr; sepc = nl.nodes.new('ShaderNodeSeparateColor'); nl.links.new(ta.outputs['Color'], sepc.inputs[0]); nl.links.new(sepc.outputs[0], gn.inputs['Occlusion'])
bpy.data.objects.remove(HI, do_unlink=True)

# ——— 4) szkielet ———
arm = bpy.data.armatures.new('kon_szkielet'); AR = bpy.data.objects.new('kon_szkielet', arm); SC.collection.objects.link(AR)
aktywny(AR); bpy.ops.object.mode_set(mode='EDIT')
def kosc(n, a, b, rodzic=None, deform=True):
    e = arm.edit_bones.new(n); e.head = Vector(a); e.tail = Vector(b); e.use_deform = deform
    if rodzic: e.parent = arm.edit_bones[rodzic]
    e.align_roll(Vector((0, -1, 0)) if abs((e.tail - e.head).normalized().y) < 0.9 else Vector((0, 0, 1))); return e
kosc('korzen', W(0, 1.30, -0.10), W(0, 1.30, 0.10), deform=False)
kosc('miednica', W(0, 1.47, -0.30), W(0, 1.47, -0.78), 'korzen')
kosc('grzbiet', W(0, 1.47, -0.30), W(0, 1.47, 0.12), 'korzen')
kosc('klatka', W(0, 1.47, 0.12), W(0, 1.47, 0.48), 'grzbiet')
kosc('szyja1', Wu(0, 1.43, 0.55), Wu(0, 1.62, 0.74), 'klatka')
kosc('szyja2', Wu(0, 1.62, 0.74), Wu(0, 1.79, 0.88), 'szyja1')
kosc('szyja3', Wu(0, 1.79, 0.88), Wu(0, 1.88, 0.98), 'szyja2')
kosc('glowa', Wu(0, 1.88, 0.98), Wu(0, 1.40, 1.31), 'szyja3')
for s, L in ((1, '_L'), (-1, '_P')):
    kosc('ucho' + L, Wu(s * 0.05, 1.97, 0.985), Wu(s * 0.08, 2.13, 0.975), 'glowa')
    kosc('lopatka' + L, W(s * 0.12, 1.55, 0.42), W(s * 0.15, 1.12, 0.66), 'klatka')
    kosc('ramie' + L, W(s * 0.15, 1.12, 0.66), W(s * 0.145, 0.97, 0.46), 'lopatka' + L)
    kosc('przedramie' + L, W(s * 0.145, 0.97, 0.46), W(s * 0.145, 0.50, 0.532), 'ramie' + L)
    kosc('nadpecie' + L, W(s * 0.145, 0.50, 0.532), W(s * 0.145, 0.17, 0.527), 'przedramie' + L)
    kosc('pecina' + L, W(s * 0.145, 0.17, 0.527), W(s * 0.145, 0.07, 0.58), 'nadpecie' + L)
    kosc('kopyto' + L, W(s * 0.145, 0.07, 0.58), W(s * 0.145, 0.0, 0.64), 'pecina' + L)
    kosc('udo' + L, W(s * 0.15, 1.33, -0.70), W(s * 0.16, 1.00, -0.47), 'miednica')
    kosc('podudzie' + L, W(s * 0.16, 1.00, -0.47), W(s * 0.13, 0.56, -0.87), 'udo' + L)
    kosc('nadpecieT' + L, W(s * 0.13, 0.56, -0.87), W(s * 0.13, 0.17, -0.867), 'podudzie' + L)
    kosc('pecinaT' + L, W(s * 0.13, 0.17, -0.867), W(s * 0.13, 0.07, -0.82), 'nadpecieT' + L)
    kosc('kopytoT' + L, W(s * 0.13, 0.07, -0.82), W(s * 0.13, 0.0, -0.765), 'pecinaT' + L)
OGON = [W(0, 1.53, -0.90), W(0, 1.40, -0.97), W(0, 1.24, -1.01), W(0, 1.08, -1.03), W(0, 0.94, -1.04), W(0, 0.82, -1.04), W(0, 0.70, -1.03)]
for i in range(6): kosc('ogon%d' % (i + 1), OGON[i], OGON[i + 1], 'miednica' if i == 0 else 'ogon%d' % i)
bpy.ops.object.mode_set(mode='OBJECT')
# punkt siodła (jeździec) — wysokość z powierzchni grzbietu + siodło
gora, _ = na_powierzchni(W(0, 1.7, 0.08), 0.0)
SIODLO_PKT = Vector((0, gora.y, gora.z + 0.075))

def wagi_najblizsze(obj, kosci, ostrosc=60.0):
    """Wagi z odległości do odcinków kości (miękkie przejście) — dla pasm grzywy/ogona i rzędu."""
    obj.vertex_groups.clear(); gr = {k: obj.vertex_groups.new(name=k) for k in kosci}
    seg = {k: (AR.data.bones[k].head_local, AR.data.bones[k].tail_local) for k in kosci}
    for v in obj.data.vertices:
        p = obj.matrix_world @ v.co; ds = []
        for k, (a, b) in seg.items():
            ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared)); ds.append(((p - (a + ab * t)).length, k))
        ds.sort(); d0 = ds[0][0]; ws = [(math.exp(-(d - d0) * ostrosc), k) for d, k in ds[:3]]; sw = sum(w for w, _ in ws)
        for w, k in ws:
            if w / sw > 0.02: gr[k].add([v.index], w / sw, 'REPLACE')
    md = obj.modifiers.new('szkielet', 'ARMATURE'); md.object = AR; obj.parent = AR

# ——— 5) grzywa, grzywka, ogon (pasma) i oczy ———
def pasmo_mesh(nazwa, sciezki, szer0, szer1, mat, grub=0.35):
    """Pasma włosa: taśmy o przekroju soczewki (4 wierzchołki), zwężające się ku końcom, wspólna siatka."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    for sc in sciezki:
        ring = []
        for i, p in enumerate(sc):
            t = i / (len(sc) - 1); T = (sc[min(i + 1, len(sc) - 1)] - sc[max(i - 1, 0)]).normalized()
            Nn = T.cross(Vector((0, 0, 1))) if abs(T.z) < 0.95 else T.cross(Vector((1, 0, 0))); Nn.normalize(); Bb = T.cross(Nn).normalized()
            w = szer0 + (szer1 - szer0) * t
            ring.append([bm.verts.new(p + Nn * w * 0.5), bm.verts.new(p + Bb * w * grub * 0.5), bm.verts.new(p - Nn * w * 0.5), bm.verts.new(p - Bb * w * grub * 0.5)])
        for i in range(len(ring) - 1):
            for k in range(4):
                f = bm.faces.new((ring[i][k], ring[i][(k + 1) % 4], ring[i + 1][(k + 1) % 4], ring[i + 1][k]))
                for lp, (u, vv) in zip(f.loops, ((k / 4, i / (len(ring) - 1)), ((k + 1) / 4, i / (len(ring) - 1)), ((k + 1) / 4, (i + 1) / (len(ring) - 1)), (k / 4, (i + 1) / (len(ring) - 1)))): lp[uvl].uv = (u, vv)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new(nazwa); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nazwa, me); SC.collection.objects.link(o)
    o.data.materials.append(mat); aktywny(o); bpy.ops.object.shade_smooth(); return o
def mat_pbr(n, c, r=0.5, met=0.0, em=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = met
    if em: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = em
    return m
M_WLOS = mat_pbr('wlos', (0.05, 0.035, 0.025), 0.45)
def odsun(p, off):
    loc, n, _, _ = bvh.find_nearest(p)
    if loc is not None and (p - loc).dot(n) < off: return loc + n * off
    return p
rnd = random.Random(7)
# grzywa: korzenie na grzebieniu szyi (od kłębu do potylicy), opada na prawą stronę (−x), pasma 18–30 cm
sciezki = []
for i in range(84):
    t = i / 83; zz = 0.47 + t * 0.50; hh = 1.62 + t * 0.30
    top, _ = na_powierzchni(Vector(Wu(0, hh + 0.2, zz)), 0.0)
    # promień z góry: najwyższy punkt grzebienia pod (x=0, z)
    hit = bvh.ray_cast(Vector((rnd.uniform(-0.012, 0.012), Vector(Wu(0, 1, zz)).y, 2.6)), Vector((0, 0, -1)))
    if hit[0] is None: continue
    root = hit[0] + Vector((0, 0, -0.004)); L = (0.17 + 0.12 * math.sin(t * math.pi) + rnd.uniform(-0.03, 0.03)) * (0.55 if t > 0.93 else 1)
    pts = []
    for k in range(11):
        u = k / 10; p = root + Vector((-0.06 * u - 0.03 * math.sin(u * 2.5), rnd.uniform(-0.006, 0.006) * u, 0.025 * math.sin(u * 3.0) - L * u * u * 0.95))
        pts.append(odsun(p, 0.008 + 0.006 * u))
    sciezki.append(pts)
GRZYWA = pasmo_mesh('grzywa', sciezki, 0.034, 0.012, M_WLOS)
# grzywka: między uszami, na czoło
sciezki = []
for i in range(16):
    hit = bvh.ray_cast(Vector((rnd.uniform(-0.03, 0.03), Vector(Wu(0, 1, 0.995)).y, 2.6)), Vector((0, 0, -1)))
    if hit[0] is None: continue
    root = hit[0]; pts = []
    for k in range(9):
        u = k / 8; p = root + (Vector(Wu(0, 1.82, 1.08)) - Vector(Wu(0, 1.96, 0.99))).normalized() * 0.2 * u + Vector((rnd.uniform(-0.01, 0.01) * u, 0, 0))
        pts.append(odsun(p, 0.006 + 0.004 * u))
    sciezki.append(pts)
GRZYWKA = pasmo_mesh('grzywka', sciezki, 0.026, 0.01, M_WLOS)
# ogon: nasada pokryta włosem, pasma do wysokości ok. 0,7 m, lekko rozchylone
sciezki = []
for i in range(130):
    t = rnd.random(); a = rnd.uniform(-1, 1)
    root = OGON[0].lerp(OGON[2], t * 0.9) + Vector((a * 0.03, 0.03, 0)); pts = []
    dl = 0.95 - t * 0.25 + rnd.uniform(-0.06, 0.04)
    for k in range(14):
        u = k / 13; p = root + Vector((a * 0.05 * u + 0.02 * math.sin(u * 4 + i), 0.10 * math.sin(u * 2.2) + 0.03 * u, -dl * u))
        pts.append(odsun(p, 0.01))
    sciezki.append(pts)
OGON_W = pasmo_mesh('ogon', sciezki, 0.05, 0.02, M_WLOS)
wagi_najblizsze(GRZYWA, ['szyja1', 'szyja2', 'szyja3', 'klatka']); wagi_najblizsze(GRZYWKA, ['glowa', 'szyja3'])
wagi_najblizsze(OGON_W, ['ogon%d' % i for i in range(1, 7)], 30.0)
# oczy: gałka (ciemna, błyszcząca) w oczodole
M_OKO = mat_pbr('oko', (0.03, 0.02, 0.015), 0.05)
for s in (1, -1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.022, location=Wu(s * 0.084, 1.765, 1.105))
    o = bpy.context.object; o.name = 'oko_L' if s > 0 else 'oko_P'; o.scale = (0.72, 1.12, 0.92); o.data.materials.append(M_OKO); bpy.ops.object.shade_smooth()
    bpy.ops.object.transform_apply(scale=True); wagi_najblizsze(o, ['glowa'])

# ——— 6) rząd ———
def pasek(nazwa, punkty, szer, grub, mat, off=0.004, zamkniety=False, uv_dl=1.0):
    """Pasek skórzany/taśma wzdłuż punktów przyklejonych do powierzchni (przekrój prostokątny z zaokrąglonymi krawędziami)."""
    pts = []; nrm = []
    for p in punkty:
        q, n = na_powierzchni(Vector(p), off + grub * 0.5); pts.append(q); nrm.append(n)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); ring = []; dl = 0.0
    n_p = len(pts)
    for i in range(n_p):
        a = pts[(i - 1) % n_p] if zamkniety or i > 0 else pts[i]; b = pts[(i + 1) % n_p] if zamkniety or i < n_p - 1 else pts[i]
        T = (b - a).normalized(); N = (nrm[i] - T * nrm[i].dot(T)).normalized(); Bb = T.cross(N).normalized()
        if i: dl += (pts[i] - pts[i - 1]).length
        prof = [(-0.5, -0.5), (0.5, -0.5), (0.55, 0.0), (0.5, 0.5), (-0.5, 0.5), (-0.55, 0.0)]
        ring.append(([bm.verts.new(pts[i] + Bb * szer * u + N * grub * w) for u, w in prof], dl))
    m_ = n_p if zamkniety else n_p - 1
    for i in range(m_):
        r0, d0 = ring[i]; r1, d1 = ring[(i + 1) % n_p]
        for k in range(6):
            f = bm.faces.new((r0[k], r0[(k + 1) % 6], r1[(k + 1) % 6], r1[k]))
            for lp, (u, v) in zip(f.loops, ((k / 6, d0 * uv_dl), ((k + 1) / 6, d0 * uv_dl), ((k + 1) / 6, d1 * uv_dl), (k / 6, d1 * uv_dl))): lp[uvl].uv = (u, v)
    if not zamkniety:
        for r, _ in (ring[0], ring[-1]): bm.faces.new(r)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new(nazwa); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nazwa, me); SC.collection.objects.link(o)
    o.data.materials.append(mat); aktywny(o); bpy.ops.object.shade_smooth(); return o
def okrag_wokol(c, os_, r, n=40):
    os_ = Vector(os_).normalized(); u = os_.orthogonal().normalized(); v = os_.cross(u)
    return [Vector(c) + (u * math.cos(2 * math.pi * i / n) + v * math.sin(2 * math.pi * i / n)) * r for i in range(n)]
def plachta(nazwa, f_param, nu, nv, off, grub, mat, wypuklosc=None):
    """Płachta (czaprak, siodło) z siatki parametrycznej rzutowanej na tułów; UV = parametry (u wzdłuż, v w poprzek)."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); V = []
    for j in range(nv + 1):
        row = []
        for i in range(nu + 1):
            u, v = i / nu, j / nv; p = f_param(u, v); q, n = na_powierzchni(p, off)
            if wypuklosc: q = q + n * wypuklosc(u, v)
            row.append(bm.verts.new(q))
        V.append(row)
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
            for lp, (u, v) in zip(f.loops, ((i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv))): lp[uvl].uv = (u, v)
    bm.normal_update(); bm.faces.ensure_lookup_table(); f0 = bm.faces[len(bm.faces) // 2]; _, n0 = na_powierzchni(f0.calc_center_median(), 0.0)
    if f0.normal.dot(n0) < 0: bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new(nazwa); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nazwa, me); SC.collection.objects.link(o)
    o.data.materials.append(mat); aktywny(o)
    md = o.modifiers.new('grub', 'SOLIDIFY'); md.thickness = grub; md.offset = 1.0; md.use_even_offset = True; bpy.ops.object.modifier_apply(modifier='grub')
    bpy.ops.object.shade_smooth(); return o
M_CZAPRAK = mat_pbr('czaprak', (0.06, 0.08, 0.2), 0.8)     # tekstura w grze (POLICJA, pas fluo, odblask) — kon3d.ts
M_SKORA = mat_pbr('skora', (0.05, 0.04, 0.035), 0.42)       # skóra siodła i pasków
M_ODBLASK = mat_pbr('odblask', (0.85, 1.0, 0.1), 0.35, 0, 0.0)
M_METAL = mat_pbr('metal', (0.75, 0.76, 0.78), 0.25, 1.0)
M_OWIJKA = mat_pbr('owijka', (0.85, 1.0, 0.1), 0.7)        # owijki odblaskowe (tekstura w grze)
# czaprak: od kłębu za siodło, po bokach do ok. 1,13 m; obie strony jedną płachtą (v: lewa dolna krawędź → grzbiet → prawa)
def czaprak_p(u, v):
    z = 0.43 - u * 0.74; th = (v - 0.5) * math.radians(196)   # duży czaprak służbowy: wystaje spod tybinek i za siodło
    return Vector(W(0.7 * math.sin(th), 1.05 + 0.7 * math.cos(th), z))
CZ = plachta('czaprak', czaprak_p, 40, 48, 0.006, 0.008, M_CZAPRAK)
# siodło: siedzisko z łękiem przednim i tylnym (wypukłość wg u), tybinki po bokach
def siodlo_p(u, v):
    z = 0.36 - u * 0.52; th = (v - 0.5) * math.radians(132)
    return Vector(W(0.7 * math.sin(th), 1.05 + 0.7 * math.cos(th), z))
def siodlo_w(u, v):
    # siodło służbowe: łęk przedni niski i wąski nad kłębem, tylny łęk (troczek) nad lędźwiami, siedzisko lekko wklęsłe, tybinki płaskie
    srodek = max(0.0, 1 - abs(v - 0.5) * 2)
    lek = math.exp(-((u - 0.07) / 0.06) ** 2) * 0.05 * srodek ** 2.2 + math.exp(-((u - 0.92) / 0.06) ** 2) * 0.055 * srodek ** 1.6
    siedzisko = 0.016 * math.sin(math.pi * min(1.0, max(0.0, (u - 0.1) / 0.8))) * srodek ** 1.2
    return 0.008 + lek + siedzisko + 0.006 * srodek
SD = plachta('siodlo', siodlo_p, 36, 40, 0.014, 0.012, M_SKORA, siodlo_w)
POP = pasek('popreg', okrag_wokol(W(0, 1.20, 0.21), Vector(W(0, 0.25, 1)) - Vector(W(0, 0, 0)), 0.45, 64), 0.075, 0.008, M_SKORA, 0.011, True)
NAP = pasek('napiersnik', [W(0.42 * math.cos(a), 1.18 + 0.06 * math.sin(a) ** 2, 0.30 + 0.45 * math.sin(a)) for a in [math.radians(15 + i * 5) for i in range(31)]], 0.045, 0.007, M_SKORA, 0.006)
NAPO = pasek('napiersnik_odblask', [W(0.42 * math.cos(a), 1.18 + 0.06 * math.sin(a) ** 2, 0.30 + 0.45 * math.sin(a)) for a in [math.radians(40 + i * 5) for i in range(21)]], 0.02, 0.003, M_ODBLASK, 0.014)
# puślisko i strzemię (lewa i prawa): z boku siodła w dół do ok. 0,98 m
STRZ = []
for s in (1, -1):
    top, n = na_powierzchni(Vector(W(s * 0.3, 1.45, 0.20)), 0.02)
    pk = [top + Vector((s * 0.02 * t, 0, -0.42 * t)) for t in [i / 10 for i in range(11)]]
    STRZ.append(pasek('puslisko' + ('_L' if s > 0 else '_P'), [odsun(p, 0.02) for p in pk], 0.03, 0.005, M_SKORA, 0.0))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.06, minor_radius=0.008, major_segments=28, minor_segments=8, location=pk[-1] + Vector((s * 0.03, 0, -0.06)), rotation=(0, 0, 0))
    o = bpy.context.object; o.name = 'strzemie' + ('_L' if s > 0 else '_P'); o.rotation_euler = (0, math.radians(90), 0); o.scale = (1.0, 1.0, 0.75); o.data.materials.append(M_METAL); STRZ.append(o)
# ogłowie: nachrapnik, naczółek (odblask), nagłówek, policzki, podgardle; wędzidło
def wokol_lba(t_gl, r_bok, r_dol=None, n=36):
    c = GL_A.lerp(GL_B, t_gl); os_ = OS_GL; return okrag_wokol(c, os_, r_bok, n)
OG = [pasek('nachrapnik', wokol_lba(0.72, 0.12), 0.03, 0.006, M_SKORA, 0.004, True)]
pk_cz = [Vector(Wu(s * 0.11, 1.955, 1.0)) for s in [1 - i / 12 * 2 for i in range(13)]]
OG.append(pasek('naczolek', pk_cz, 0.022, 0.005, M_ODBLASK, 0.006))
OG.append(pasek('naglowek', [Vector(Wu(s * 0.12, 1.955, 0.95)) for s in [1 - i / 14 * 2 for i in range(15)]], 0.026, 0.006, M_SKORA, 0.008))
for s, L in ((1, '_L'), (-1, '_P')):
    a = Vector(Wu(s * 0.1, 1.94, 0.94)); b = GL_A.lerp(GL_B, 0.76) + Vector((s * 0.06, 0.03, -0.085))
    OG.append(pasek('policzek' + L, [a.lerp(b, i / 14) for i in range(15)], 0.022, 0.006, M_SKORA, 0.005))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.0045, major_segments=24, minor_segments=8, location=b + Vector((s * 0.012, 0, 0)))
    o = bpy.context.object; o.name = 'wedzidlo' + L; o.rotation_euler = (0, math.radians(90), 0); o.data.materials.append(M_METAL); OG.append(o)
OG.append(pasek('podgardle', [Vector(Wu(0.1 * math.cos(a), 1.76 - 0.07 * math.sin(a), 0.94 - 0.03 * math.sin(a))) for a in [math.radians(i * 9) for i in range(21)]], 0.018, 0.005, M_SKORA, 0.005))
# owijki: od nadgarstka/stawu skokowego do koronki (taśma odblaskowa, UV u — obwód, v — wysokość)
OW = []
def owijka(nazwa, x0, z0, h0, h1, nu=36, nv=12, off=0.006, grub=0.006):
    """Owijka: pierścienie wokół osi nogi, punkty z promieni rzucanych z zewnątrz do osi (zawsze zewnętrzna powierzchnia tej nogi)."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); V = []
    for j in range(nv + 1):
        h = h0 + (h1 - h0) * j / nv; c = Vector(W(x0, h, z0)); row = []
        for i in range(nu):
            a = 2 * math.pi * i / nu; d = Vector((math.cos(a), math.sin(a), 0)); hit = bvh.ray_cast(c + d * 0.16, -d, 0.16)
            q = (hit[0] + hit[1] * off) if hit[0] is not None else c + d * 0.05
            row.append(bm.verts.new(q))
        V.append(row)
    for j in range(nv):
        for i in range(nu):
            i2 = (i + 1) % nu; f = bm.faces.new((V[j][i], V[j][i2], V[j + 1][i2], V[j + 1][i]))
            for lp, (u, v) in zip(f.loops, ((i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv))): lp[uvl].uv = (u, v)
    bm.normal_update(); bm.faces.ensure_lookup_table(); f0 = bm.faces[0]
    if f0.normal.dot(f0.calc_center_median() - Vector(W(x0, (h0 + h1) / 2, z0))) < 0: bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new(nazwa); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nazwa, me); SC.collection.objects.link(o)
    o.data.materials.append(M_OWIJKA); aktywny(o)
    md = o.modifiers.new('grub', 'SOLIDIFY'); md.thickness = grub; md.offset = 1.0; bpy.ops.object.modifier_apply(modifier='grub'); bpy.ops.object.shade_smooth(); return o
for s, L in ((1, '_L'), (-1, '_P')):
    OW.append(owijka('owijka' + L, s * 0.145, 0.53, 0.44, 0.13))
    OW.append(owijka('owijkaT' + L, s * 0.13, -0.866, 0.46, 0.13))
# wagi rzędu i ciała
bpy.ops.object.select_all(action='DESELECT'); LO.select_set(True); AR.select_set(True); bpy.context.view_layer.objects.active = AR
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
bez = [v.index for v in LO.data.vertices if not v.groups]
print('WAGI: bez wag', len(bez))
aktywny(LO); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
if len(bez) > 50: wagi_najblizsze(LO, [b.name for b in AR.data.bones if b.use_deform], 40.0)
# rząd przylega do ciała w każdym ruchu: wagi przeniesione z najbliższego miejsca skóry (interpolacja po trójkącie) —
# czaprak, siodło, popręg, napierśnik, ogłowie, owijki i grzywa odkształcają się dokładnie jak sierść pod nimi
def wagi_ze_skory(o):
    o.vertex_groups.clear(); aktywny(o)
    md = o.modifiers.new('wagi', 'DATA_TRANSFER'); md.object = LO; md.use_vert_data = True; md.data_types_verts = {'VGROUP_WEIGHTS'}
    md.vert_mapping = 'POLYINTERP_NEAREST'; md.layers_vgroup_select_src = 'ALL'; md.layers_vgroup_select_dst = 'NAME'
    bpy.ops.object.datalayout_transfer(modifier='wagi'); bpy.ops.object.modifier_apply(modifier='wagi')
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    am = o.modifiers.new('szkielet', 'ARMATURE'); am.object = AR; o.parent = AR
PRZYLEGA = [CZ, SD, POP, NAP, NAPO, GRZYWA] + [o for o in OG if o.name.startswith(('nachrapnik', 'naczolek', 'naglowek', 'policzek', 'podgardle'))] + OW + [o for o in STRZ if o.name.startswith('puslisko')]
for o in [GRZYWA]: o.modifiers.clear()
for o in PRZYLEGA: wagi_ze_skory(o)
for o in STRZ:
    if o.name.startswith('strzemie'): wagi_najblizsze(o, ['grzbiet'])
for o in OG:
    if o.name.startswith('wedzidlo'): wagi_najblizsze(o, ['glowa'])
# punkt siodła i mocowania wodzy (puste węzły podpięte do kości — gra przypina do nich jeźdźca i liczy wodze)
def punkt(n, pos, kosc_):
    e = bpy.data.objects.new(n, None); SC.collection.objects.link(e); e.parent = AR; e.parent_type = 'BONE'; e.parent_bone = kosc_
    b = AR.data.bones[kosc_]; e.matrix_world = Matrix.Translation(pos); return e
punkt('siodlo_pkt', SIODLO_PKT, 'grzbiet')
for s, L in ((1, '_L'), (-1, '_P')):
    punkt('wodze' + L, bpy.data.objects['wedzidlo' + L].location.copy(), 'glowa')
    punkt('wodzeSiodlo' + L, SIODLO_PKT + Vector((s * 0.12, -0.32, -0.02)), 'klatka')

# ——— 7) klipy ———
FPS = 30; SC.render.fps = FPS
def q_os(kosc_, os_swiat, kat):
    b = AR.data.bones[kosc_]; o = (b.matrix_local.to_3x3().inverted() @ Vector(os_swiat)).normalized(); return Quaternion(o, kat)
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def klip(nazwa, dl_s, f_poza, kosci, krok=2):
    act = bpy.data.actions.new(nazwa); act.use_fake_user = True; AR.animation_data_create(); AR.animation_data.action = act
    for k in kosci: AR.pose.bones[k].rotation_mode = 'QUATERNION'
    nf = int(dl_s * FPS)
    for f in list(range(0, nf, krok)) + [nf]:
        t = (f % nf) / nf if f < nf else 0.0
        poza = f_poza(t)
        for k in kosci:
            q = Quaternion()
            for os_, kat in poza.get(k, []): q = q_os(k, os_, kat) @ q
            pb = AR.pose.bones[k]; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f + 1)
    tr = AR.animation_data.nla_tracks.new(); tr.name = nazwa; tr.strips.new(nazwa, 1, act); AR.animation_data.action = None
NOGI = [n + L for L in ('_L', '_P') for n in ('ramie', 'przedramie', 'nadpecie', 'pecina', 'kopyto', 'udo', 'podudzie', 'nadpecieT', 'pecinaT', 'kopytoT', 'lopatka')]
TUL = ['grzbiet', 'klatka', 'miednica']
S2 = lambda t: math.sin(2 * math.pi * t)
klip('stoi', 4.0, lambda t: {'klatka': [(X, 0.006 * S2(t))], 'grzbiet': [(X, -0.004 * S2(t))]}, TUL)
def odciazona(t):  # lewa tylna odciążona: biodro opada, kolano i staw skokowy ugięte, kopyto na czubku
    b = 0.004 * S2(t)
    return {'miednica': [(Y, -0.045), (X, b)], 'udo_L': [(X, -0.10)], 'podudzie_L': [(X, 0.30)], 'nadpecieT_L': [(X, -0.32)], 'pecinaT_L': [(X, 0.25)], 'kopytoT_L': [(X, 0.30)],
            'udo_P': [(X, 0.02)], 'klatka': [(X, 0.006 * S2(t))]}
klip('stoiOdciazona', 4.0, odciazona, TUL + NOGI)
def step(t):  # stęp: rytm 4-taktowy (LT, LP, PT, PP), faza podporu 62%
    out = {}
    for L, ft, fp in (('_L', 0.0, 0.25), ('_P', 0.5, 0.75)):
        for tyl, f0 in ((True, ft), (False, fp)):
            ph = (t + f0) % 1.0
            if ph < 0.62: sw = 0.24 - ph / 0.62 * 0.48; zg = 0.0
            else: u = (ph - 0.62) / 0.38; sw = -0.24 + 0.48 * (0.5 - 0.5 * math.cos(u * math.pi)); zg = math.sin(u * math.pi)
            if tyl:
                out['udo' + L] = [(X, sw)]; out['podudzie' + L] = [(X, 0.45 * zg)]; out['nadpecieT' + L] = [(X, -0.55 * zg)]; out['pecinaT' + L] = [(X, 0.35 * zg)]
            else:
                out['ramie' + L] = [(X, sw * 0.9)]; out['przedramie' + L] = [(X, -0.15 * zg)]; out['nadpecie' + L] = [(X, -0.95 * zg)]; out['pecina' + L] = [(X, -0.4 * zg)]
    out['grzbiet'] = [(Y, 0.02 * S2(t * 2))]; out['miednica'] = [(Y, 0.03 * S2(t * 2 + 0.25))]
    return out
klip('step', 1.2, step, TUL + NOGI, 1)
SZ = ['szyja1', 'szyja2', 'szyja3', 'glowa']
def glowa(t):
    yaw = 0.22 * math.sin(2 * math.pi * t) + 0.08 * math.sin(6 * math.pi * t + 0.7); pit = 0.07 * math.sin(4 * math.pi * t + 1.1) - 0.04
    return {'szyja1': [(Z, yaw * 0.35), (X, pit * 0.4)], 'szyja2': [(Z, yaw * 0.35), (X, pit * 0.3)], 'szyja3': [(Z, yaw * 0.3), (X, pit * 0.3)], 'glowa': [(Z, yaw * 0.15), (Y, -yaw * 0.2)]}
klip('glowa', 10.0, glowa, SZ)
OG_K = ['ogon%d' % i for i in range(1, 7)]
klip('ogon', 3.0, lambda t: {k: [(Z, 0.22 * math.sin(2 * math.pi * t - i * 0.55) * (0.4 + i * 0.15)), (X, -0.05 * i * math.sin(4 * math.pi * t))] for i, k in enumerate(OG_K)}, OG_K)
klip('uszy', 6.0, lambda t: {'ucho_L': [(Y, 0.5 * max(0.0, math.sin(2 * math.pi * t))), (X, -0.2 * max(0.0, math.sin(2 * math.pi * t)))],
                             'ucho_P': [(Y, -0.5 * max(0.0, math.sin(2 * math.pi * t + 2.1))), (X, -0.2 * max(0.0, math.sin(2 * math.pi * t + 2.1)))]}, ['ucho_L', 'ucho_P'])
for pb in AR.pose.bones: pb.rotation_quaternion = Quaternion()
# ——— straż przylegania: w pozach wszystkich klipów rząd nie wnika w ciało i nie odstaje (próbki co 4 klatki) ———
def kontrola_przylegania():
    wynik = {}
    for tr in AR.animation_data.nla_tracks: tr.mute = True
    for tr in AR.animation_data.nla_tracks:
        tr.mute = False; act = tr.strips[0].action; f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
        for f in range(f0, f1 + 1, 4):
            SC.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); ciało = LO.evaluated_get(dg); tb = BVHTree.FromObject(ciało, dg)
            for o in PRZYLEGA:
                if o.name.startswith(('grzywa', 'puslisko')): continue
                oe = o.evaluated_get(dg); me_ = oe.to_mesh(); w_ = 0; n_ = 0
                for v in list(me_.vertices)[::7]:
                    p = oe.matrix_world @ v.co; loc, nn, _, _ = tb.find_nearest(p)
                    if loc is None: continue
                    n_ += 1; dsg = (p - loc).dot(nn)
                    if dsg < -0.003: w_ += 1
                oe.to_mesh_clear(); k = (o.name.split('_')[0])
                if w_: print('PRZYLEGANIE wnika:', o.name, act.name, f, w_); a, b = wynik.get(k, (0, 0)); wynik[k] = (a + w_, b + n_)
        tr.mute = True
    for tr in AR.animation_data.nla_tracks: tr.mute = False
    SC.frame_set(1)
    return {k: round(a / max(1, b), 4) for k, (a, b) in wynik.items()}
PRZYL = kontrola_przylegania(); print('PRZYLEGANIE (odsetek punktów rzędu w ciele):', PRZYL)
if max(PRZYL.values()) > 0.01: raise SystemExit('PRZYLEGANIE: rząd wnika w ciało w pozach klipów — popraw dopasowanie')
with open(os.path.join(OUT, 'przyleganie.json'), 'w') as fo: import json as _j; _j.dump(PRZYL, fo)

for o in SC.objects:
    if o.type == 'MESH': o.data.name = o.name
    for ms in getattr(o.data, 'materials', []) or []:
        if ms and ms.name not in ('wlos',): ms.use_backface_culling = True
if os.environ.get('KON_RENDER'):
    for tr in AR.animation_data.nla_tracks: tr.mute = True
    for pb in AR.pose.bones: pb.rotation_quaternion = Quaternion(); pb.location = (0, 0, 0)
    SC.frame_set(1)
    # kontrola w Blenderze (światło dzienne): sierść gniada z masek, rząd w kolorach roboczych
    bl.inputs['Base Color'].default_value = (0.22, 0.09, 0.035, 1); swiatlo_dzienne()
    for n in os.environ['KON_RENDER'].split(','): render('r_' + n, *WIDOKI[n], res=int(os.environ.get('KON_RES', '900')), ogn=50 if n != 'glowa' else 60, spp=32)
# ——— 8) eksport ———
for o in list(SC.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.name.startswith('Plane'): bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'kon_src.glb'), export_format='GLB', use_selection=True, export_yup=True, export_skins=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_colors=True, export_apply=False, export_extras=True,
                          export_image_format='AUTO', export_materials='EXPORT', export_optimize_animation_size=False)
print('EKSPORT OK')
