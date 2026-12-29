# Przyciski i gałka meczu renderowane w 3D (Blender/Cycles): chromowana oprawa, emaliowana tarcza, nasz zawodnik (PILKARZ_GLB) w pozie akcji.
#   python przyciski.py <PILKARZ_GLB.glb> <katalog wyjścia> <rozmiar px> <próbki> [nazwy…]      (pip install bpy)
import bpy, bmesh, sys, math
from mathutils import Vector, Quaternion, Matrix
GLB, OUT, PX, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); NAZWY = sys.argv[5:]
def hx(s): # sRGB -> liniowe
    v = [int(s[i:i+2], 16) / 255 for i in (1, 3, 5)]; return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in v)
CZ, NI, ZI, BU, TU, FI, PO, LI = [tuple(map(hx, k)) for k in (("#ff8a4a", "#f5142c", "#6e0014"), ("#4fc8ff", "#0f6cff", "#031c66"), ("#6dff8c", "#06b850", "#004a26"), ("#ffd84a", "#ff9500", "#6e2e00"), ("#5cf5e6", "#00aca2", "#003c42"), ("#d694ff", "#8428ff", "#2b0668"), ("#ff9a4a", "#ff3a14", "#6e0e00"), ("#e4ff5c", "#86c000", "#2c4600"))]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection
def link(o): col.objects.link(o); return o
def mat(n, kol, rough=.4, metal=0., emis=None, sila=0., coat=0., alfa=1.):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*kol, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .06; b.inputs["Alpha"].default_value = alfa
    if emis: b.inputs["Emission Color"].default_value = (*emis, 1); b.inputs["Emission Strength"].default_value = sila
    return m
# ——— zawodnik ———
bpy.ops.import_scene.gltf(filepath=GLB)
H = bpy.data.objects["Human"]; RIG = bpy.data.objects["Human.rig"]
for o in list(bpy.data.objects):
    if o.name.startswith("Icosphere"): bpy.data.objects.remove(o)
CZESCI = ["Skora", "Koszulka", "Spodenki", "Getry", "Buty", "Wlosy", "Dlonie", "Przedramie", "Oczy", "KolnierzButa", "Sznurowki", "Zeby", "Jezyk"]
zle = [i for i, m in enumerate(H.data.materials) if m.name not in CZESCI]
bm = bmesh.new(); bm.from_mesh(H.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in zle], context="FACES"); bm.to_mesh(H.data); bm.free()
SLOTY = [m.name for m in H.data.materials]
if RIG.animation_data:
    for t in list(RIG.animation_data.nla_tracks): RIG.animation_data.nla_tracks.remove(t)
    RIG.animation_data.action = None
PB = RIG.pose.bones; SPOCZ = {b.name: b.matrix_basis.copy() for b in PB}
F, U, L = Vector((0, -1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)) # przód, góra, lewa strona zawodnika
def w(v): return (F * v[0] + U * v[1] + L * (v[2] if len(v) > 2 else 0)).normalized()
DZ = {"upperarm": "lowerarm", "lowerarm": "hand", "thigh": "calf", "calf": "foot", "foot": "ball"}
def odsw(): bpy.context.view_layer.update()
def glowa(n): return RIG.matrix_world @ PB[n].head
def obroc(n, q): # obrót w układzie świata wokół początku kości
    M = RIG.matrix_world; h = glowa(n); T = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h); PB[n].matrix = M.inverted() @ T @ M @ PB[n].matrix; odsw()
def celuj(k, s, v): n, d = f"{k}_{s}", f"{DZ[k]}_{s}"; obroc(n, (glowa(d) - glowa(n)).rotation_difference(w(v)))
def os_(v, st): return Quaternion(v, math.radians(st))
def poza(z):
    for b in PB: b.matrix_basis = SPOCZ[b.name].copy()
    odsw(); pr, sk, bok = z.get("pochyl", 0), z.get("skret", 0), z.get("bok", 0)
    obroc("pelvis", os_(L, pr * .5) @ os_(F, bok * .5)); 
    for n in ("spine_01", "spine_02", "spine_03"): obroc(n, os_(L, pr * .17) @ os_(U, sk / 3) @ os_(F, bok * .17))
    obroc("neck_01", os_(L, -pr * .45 + z.get("glowa", 0)) @ os_(U, -sk * .7))
    for s in "rl":
        for k in ("upperarm", "lowerarm", "thigh", "calf", "foot"):
            if k + s in z: celuj(k, s, z[k + s])
    for s in "rl": # dłonie lekko zamknięte
        for p in ("index", "middle", "ring", "pinky"):
            for c in "12":
                n = f"{p}_0{c}_{s}"
                if n in PB and not z.get("dlonie"): PB[n].rotation_mode = "QUATERNION"; PB[n].rotation_quaternion = PB[n].rotation_quaternion @ Quaternion((1, 0, 0), .5)
    odsw()
def klip(n, q):
    a = bpy.data.actions[n]; RIG.animation_data.action = a
    if getattr(a, "slots", None): RIG.animation_data.action_slot = a.slots[0]
    f0, f1 = a.frame_range; x = f0 + (f1 - f0) * q; sc.frame_set(int(x), subframe=x - int(x)); odsw()
SKORA = hx("#d99a72")
def postac(nazwa, kit, obrot, sk, prz, lustro=False): # wypalona siatka pozy; środek = miednica
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(H.evaluated_get(dg)); me.transform(H.matrix_world); p = glowa("pelvis"); me.transform(Matrix.Translation(-p))
    if lustro: me.transform(Matrix.Scale(-1, 4, (0, 1, 0))); me.flip_normals()
    me.transform(Matrix.Scale(sk, 4) @ Matrix.Rotation(math.radians(obrot), 4, "Z")); kosz, spod, getr, but = kit[:4]
    K = {"Skora": SKORA, "Dlonie": kit[4] if len(kit) > 4 else SKORA, "Przedramie": SKORA, "Koszulka": kosz, "Spodenki": spod, "Getry": getr, "Buty": but, "KolnierzButa": but, "Wlosy": hx("#20120a"), "Oczy": hx("#101014"), "Sznurowki": (.9, .9, .9), "Zeby": (.8, .8, .78), "Jezyk": (.5, .1, .1)}
    for i, n in enumerate(SLOTY): m = mat(f"{nazwa}{n}", K.get(n, SKORA), {"Koszulka": .5, "Spodenki": .45, "Getry": .55, "Buty": .18, "Wlosy": .35}.get(n, .42), coat=.6 if n == "Buty" else .15); me.materials[i] = m
    for f in me.polygons: f.use_smooth = True
    o = link(bpy.data.objects.new(nazwa, me)); o.location = prz; TMP.append(o); return o
# ——— piłka (ścięty dwudziestościan) ———
def pilka(x, y, z, r):
    me = bpy.data.meshes.new("pilka"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); P = [v.co.normalized() for v in bm.verts]; HX_ = [f.calc_center_median().normalized() for f in bm.faces]; bm.free()
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1); R = Quaternion((.3, 1, .4), .55)
    for f in bm.faces:
        c = (R @ f.calc_center_median()).normalized(); v = sorted([(c.dot(q) / 2.32744, 0) for q in P[:12]] + [(c.dot(q) / 2.26728, 1) for q in HX_], reverse=True); f.smooth = True; f.material_index = 2 if v[0][0] - v[1][0] < .0062 and v[0][1] and v[1][1] else (0 if v[0][1] else 1)
    bm.to_mesh(me); bm.free()
    for m in (mat("pb", (.95, .95, .95), .22, coat=.7), mat("pc", (.012, .014, .03), .2, coat=.7), mat("ps", (.2, .22, .28), .5)): me.materials.append(m)
    o = link(bpy.data.objects.new("pilka", me)); o.scale = (r, r, r); o.location = (x, y, z); TMP.append(o)
# ——— rurki, strzałki, smugi ———
def rurka(pkt, gr, m, zw=None, y=-.42):
    c = bpy.data.curves.new("r", "CURVE"); c.dimensions = "3D"; c.bevel_depth = gr; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new("POLY"); s.points.add(len(pkt) - 1)
    for i, p in enumerate(pkt): s.points[i].co = (p[0], y if len(p) < 3 else p[2], p[1], 1); s.points[i].radius = 1 if zw is None else zw[0] + (zw[1] - zw[0]) * i / (len(pkt) - 1)
    c.materials.append(m); o = link(bpy.data.objects.new("r", c)); TMP.append(o)
    if zw is None:
        for p in pkt: kula(p[0], y if len(p) < 3 else p[2], p[1], gr, m)
def kula(x, y, z, r, m):
    me = bpy.data.meshes.new("k"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r); [setattr(f, "smooth", True) for f in bm.faces]; bm.to_mesh(me); bm.free(); me.materials.append(m); o = link(bpy.data.objects.new("k", me)); o.location = (x, y, z); TMP.append(o)
def luk(r, a0, a1, n=28, cx=0, cz=0): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def grot(x, z, a, d, gr, m, y=-.42): # grot strzałki w punkcie, kierunek a [st.]
    q = [(x + d * math.cos(math.radians(a + s)), z + d * math.sin(math.radians(a + s))) for s in (142, -142)]; rurka([q[0], (x, z), q[1]], gr, m, y=y)
# ——— oprawa ———
def tocz(profil, m, n=160): # bryła obrotowa wokół osi Y; profil: (promień, głębokość y)
    me = bpy.data.meshes.new("t"); V = [(r * math.cos(2 * math.pi * i / n), y, r * math.sin(2 * math.pi * i / n)) for r, y in profil for i in range(n)]; k = len(profil)
    me.from_pydata(V, [], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)]); [setattr(f, "use_smooth", True) for f in me.polygons]; me.materials.append(m); o = link(bpy.data.objects.new("t", me)); TMP.append(o)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return o
def okrag(rc, yc, a, b, n=20, od=0, do=360): return [(rc + a * math.cos(math.radians(od + (do - od) * i / n)), yc + b * math.sin(math.radians(od + (do - od) * i / n))) for i in range(n + 1)]
def tlo(j, k, c, wys=.76): # emaliowana, wklęsła tarcza: blask od dołu, promienie
    m = bpy.data.materials.new("tlo"); m.use_nodes = True; N = m.node_tree.nodes; Lk = m.node_tree.links; b = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); Lk.new(tc.outputs["Object"], sx.inputs[0])
    def mt(op, a, b_=None, c_=None):
        q = N.new("ShaderNodeMath"); q.operation = op
        for i, v in enumerate((a, b_, c_)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: Lk.new(v, q.inputs[i])
        return q.outputs[0]
    x, z = sx.outputs["X"], mt("ADD", sx.outputs["Z"], .5); d = mt("SQRT", mt("ADD", mt("MULTIPLY", x, x), mt("MULTIPLY", z, z))); a = mt("ARCTAN2", z, x)
    pr = mt("SMOOTH_MIN", 1., mt("MAXIMUM", 0., mt("ADD", .5, mt("MULTIPLY", 2.2, mt("SINE", mt("MULTIPLY", a, 14.)))))) ; N[-1].inputs[2].default_value = .2
    r = N.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (*j, 1); e[1].position = .92; e[1].color = (*c, 1); s = e.new(.36); s.color = (*k, 1); Lk.new(mt("DIVIDE", d, 1.42), r.inputs[0])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "ADD"; mx.inputs[0].default_value = 1; Lk.new(r.outputs[0], mx.inputs[6]); g = N.new("ShaderNodeMix"); g.data_type = "RGBA"; g.inputs[6].default_value = (0, 0, 0, 1); g.inputs[7].default_value = (*[v * .30 for v in j], 1); Lk.new(pr, g.inputs[0]); Lk.new(g.outputs[2], mx.inputs[7])
    Lk.new(mx.outputs[2], b.inputs["Base Color"]); Lk.new(mx.outputs[2], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .3; b.inputs["Roughness"].default_value = .3; b.inputs["Coat Weight"].default_value = 1.; b.inputs["Coat Roughness"].default_value = .04; return m
def oprawa(j, k, c, ciemna=False):
    chrom = mat("chrom", (.92, .94, .98), .1, 1.); grafit = mat("grafit", (.03, .035, .05), .25, .8)
    tocz(okrag(.945, 0, .052, .085, 32), chrom); tocz(okrag(.872, .0, .032, .05, 24), grafit); tocz(okrag(.836, -.012, .017, .017, 16), mat("neon", j, .3, 0, tuple(.55 * a + .45 * b for a, b in zip(j, (1, 1, 1))), 3.2))
    tocz([(.0001, .16)] + [(.83 * i / 24, .16 - .13 * (i / 24) ** 4) for i in range(1, 25)], tlo(j, k, c)); tocz([(.99, .02), (.99, .12), (.0001, .2)], grafit)
def swiatla(j, polysk=False):
    def pole(p, r, e, kol=(1, 1, 1), cel=(0, 0, 0), odb=False):
        l = bpy.data.lights.new("l", "AREA"); l.shape = "DISK"; l.size = r; l.energy = e; l.color = kol; o = link(bpy.data.objects.new("l", l)); o.visible_glossy = odb; o.location = p; o.rotation_euler = (Vector(cel) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); TMP.append(o)
    jb = tuple(.6 * a + .4 for a in j); pole((-2.2, -2.6, 3.0), 1.1, 88, odb=polysk); pole((2.4, -2.6, .2), 1.4, 12, (.8, .9, 1)); pole((2.3, -.1, 1.5), .8, 95, jb, (0, -.45, 0)); pole((-2.3, -.1, .3), .8, 60, jb, (0, -.45, 0)); pole((0, -2.2, -2.6), 1.2, 7, jb)
TMP = []
def czysc():
    for o in TMP: bpy.data.objects.remove(o)
    TMP.clear()
W = (.93, .94, .97); ZOL = hx("#ffe21a"); BIALY = None
def kit(k): return (W, tuple(v * .8 for v in k), W, ZOL)
SPRINT = dict(pochyl=20, skret=14, thighr=(.92, -.3, -.05), calfr=(-.12, -1, 0), footr=(.95, -.1), thighl=(-.5, -.86, .05), calfl=(-.93, -.05), footl=(-.35, -.93), upperarml=(.55, -.7, .35), lowerarml=(.72, .7, -.15), upperarmr=(-.85, -.42, -.35), lowerarmr=(.25, -.92, -.3))
PODANIE = dict(pochyl=2, skret=-14, thighr=(.62, -.78, -.12), calfr=(.42, -.9, -.05), footr=(.8, -.05, -.6), thighl=(-.06, -1, .05), calfl=(-.3, -.95), footl=(.98, -.12), upperarml=(.4, -.35, .8), lowerarml=(.7, .35, .4), upperarmr=(-.7, -.5, -.5), lowerarmr=(-.45, -.6, -.65))
def rob(n):
    global BIALY
    kol = {"strzal": CZ, "podanieZiemia": ZI, "podanieGora": TU, "prostopadle": NI, "zwod": BU, "oslona": FI, "odbior": TU, "pressing": NI, "wslizg": PO, "podwojenie": ZI, "zmiana": BU, "wyjscieBr": LI}[n]; j, k, c = kol
    oprawa(*kol); swiatla(j); ile = len(TMP); bi = mat("bi", (1, 1, 1), .2, 0, (1, 1, 1), .55, .8); zo = mat("zo", ZOL, .2, 0, ZOL, .8, .8); kt = kit(k); A = 62
    if n == "strzal":
        poza(dict(pochyl=-16, skret=-22, glowa=10, thighr=(.9, -.05, -.12), calfr=(.93, .38, 0), footr=(.72, .7), thighl=(.05, -1, .05), calfl=(-.2, -.98), footl=(.97, -.2), upperarml=(.62, -.15, .7), lowerarml=(.75, .55, .2), upperarmr=(-.78, .02, -.6), lowerarmr=(-.75, .45, -.4))); postac(n, kt, A, .92, (-.2, -.5, -.02))
        pilka(.6, -.62, .47, .155)
        for dx, dz, dl, g in ((-.02, .1, .2, .02), (.0, .02, .28, .028), (.05, -.07, .2, .02)): rurka([(.44 + dx - dl * .9, .4 + dz - dl * .42), (.44 + dx, .4 + dz)], g, zo, (.05, 1), -.6)
    elif n == "podanieZiemia": poza(PODANIE); postac(n, kt, A, .92, (-.2, -.45, .0)); pilka(.44, -.6, -.55, .15); rurka([(.2, -.06), (.62, -.06)], .04, bi); grot(.64, -.06, 0, .2, .04, bi)
    elif n == "podanieGora": poza({**PODANIE, "pochyl": -12, "thighr": (.82, -.45, -.1), "calfr": (.85, -.42), "footr": (.9, .4)}); postac(n, kt, A, .92, (-.24, -.45, -.02)); pilka(.5, -.6, .47, .15); rurka(luk(.62, -58, 2, cx=-.1, cz=.14), .04, bi); grot(.52, .2, 92, .19, .04, bi)
    elif n == "prostopadle": poza(SPRINT); postac(n, kt, A, .95, (-.16, -.45, .04)); pilka(.32, -.62, -.52, .145); [grot(x, .02, 0, .22, .045, bi) for x in (.56, .74)]
    elif n == "zwod": poza(dict(pochyl=10, skret=-18, bok=-14, thighr=(.55, -.8, -.35), calfr=(-.35, -.93, -.1), footr=(.9, -.2, -.3), thighl=(-.25, -.8, .6), calfl=(-.5, -.8, .3), footl=(.6, -.55, .5), upperarml=(.35, -.25, .85), lowerarml=(.75, .3, .3), upperarmr=(-.35, -.15, -.9), lowerarmr=(-.1, .3, -.9))); postac(n, kt, 38, .92, (-.14, -.45, .02)); pilka(.4, -.62, -.52, .15); rurka([(.5 + .1 * math.sin(t / 24 * 6.28), -.28 + t / 24 * .62) for t in range(25)], .036, bi); grot(.53, .38, 74, .19, .036, bi)
    elif n == "oslona":
        poza(dict(pochyl=16, skret=20, bok=6, thighr=(.6, -.75, -.3), calfr=(-.15, -1, -.05), footr=(.95, -.15, -.2), thighl=(-.45, -.8, .35), calfl=(-.45, -.88), footl=(.9, -.3), upperarmr=(-.55, -.3, -.8), lowerarmr=(-.2, -.35, -.9), upperarml=(.6, -.45, .6), lowerarml=(.8, .1, .2))); postac(n, kt, 50, .92, (-.22, -.45, -.02)); pilka(.3, -.62, -.52, .14)
        P = [(-.22, .24), (-.11, .27), (0, .33), (.11, .27), (.22, .24), (.22, .02), (.17, -.12), (.09, -.22), (0, -.29), (-.09, -.22), (-.17, -.12), (-.22, .02)]; q = len(P)
        for s, y, m in ((1.12, 0, mat("tr", (.95, .96, 1), .12, .9)), (.86, -.05, mat("tw", k, .2, .2, j, .35, 1)), (.36, -.1, bi)):
            me = bpy.data.meshes.new("tar"); me.from_pydata([(x * s, yy, z * s) for yy in (-.05, .05) for x, z in P], [], [tuple(range(q)), tuple(range(2 * q - 1, q - 1, -1))] + [(i, (i + 1) % q, (i + 1) % q + q, i + q) for i in range(q)]); o = link(bpy.data.objects.new("tar", me)); o.location = (.44, -.46 + y, .3); v = o.modifiers.new("b", "BEVEL"); v.width = .02 * s; v.segments = 4; me.materials.append(m); TMP.append(o)
    elif n == "odbior": poza(dict(pochyl=14, skret=-10, thighr=(.88, -.46, -.05), calfr=(.8, -.6), footr=(.95, .25), thighl=(.25, -.95, .1), calfl=(-.75, -.65), footl=(.6, -.8), upperarml=(.5, -.2, .8), lowerarml=(.8, .25, .3), upperarmr=(-.8, -.25, -.5), lowerarmr=(-.7, .1, -.6))); postac(n, kt, A, .84, (-.25, -.45, -.06)); pilka(.55, -.62, -.42, .145); [rurka([(.55 + .22 * math.cos(math.radians(q)), -.42 + .22 * math.sin(math.radians(q))), (.55 + .36 * math.cos(math.radians(q)), -.42 + .36 * math.sin(math.radians(q)))], .028, zo) for q in (52, 90, 128)]
    elif n == "pressing": poza({**SPRINT, "pochyl": 26}); postac(n, kt, A, .98, (.12, -.45, .02)); [rurka([(x0, z), (x1, z)], g, bi, (.05, 1), -.35) for x0, x1, z, g in ((-.72, -.18, .36, .034), (-.76, -.3, .1, .045), (-.7, -.34, -.16, .034))]
    elif n == "wslizg":
        klip("wslizg", .5); postac(n, kt, 66, .95, (-.12, -.45, -.2)); pilka(.6, -.62, -.16, .145); [rurka([(x0, z), (x1, z)], g, zo, (.05, 1), -.35) for x0, x1, z, g in ((-.72, -.05, -.62, .03), (-.55, .3, -.7, .024))]; RIG.animation_data.action = None
    elif n == "podwojenie": poza(SPRINT); postac(n, kt, 58, .7, (-.36, -.45, .1)); postac(n + "2", (j, W, j, ZOL), -58, .7, (.36, -.45, .1)); pilka(0, -.6, -.52, .15)
    elif n == "zmiana":
        poza(SPRINT); postac(n, kt, A, .66, (-.03, -.45, .06)); [(rurka(luk(.63, a, b), .044, bi), grot(.63 * math.cos(math.radians(b)), .63 * math.sin(math.radians(b)), b - 84, .22, .044, bi)) for a, b in ((165, 35), (-15, -145))]
    elif n == "wyjscieBr":
        poza(dict(pochyl=-4, glowa=-14, thighr=(.35, -.85, -.35), calfr=(-.45, -.88, -.1), footr=(.3, -.95), thighl=(.75, -.45, .35), calfl=(-.2, -.97, .1), footl=(.5, -.85), upperarmr=(.2, .85, -.42), lowerarmr=(.15, .95, .22), upperarml=(.2, .85, .42), lowerarml=(.15, .95, -.22), dlonie=1)); r = hx("#ff3d00"); postac(n, (hx("#f4ff2e"), (.02, .025, .03), hx("#f4ff2e"), r, r), 24, .76, (-.03, -.45, -.17)); pilka(0, -.6, .66, .15)
    odsw(); zmiesc(TMP[ile:])
# Cała kompozycja (zawodnik, piłka, strzałki) MUSI zmieścić się w tarczy: najmniejsze koło opisane na wszystkich punktach -> promień RMAX.
RMAX = .775
def zmiesc(ob):
    dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in ob:
        e = o.evaluated_get(dg); me = e.to_mesh(); M = o.matrix_world; P += [(q.x, q.z) for q in (M @ v.co for v in me.vertices)]; e.to_mesh_clear()
    P = [max(P, key=lambda q: q[0] * math.cos(a) + q[1] * math.sin(a)) for a in (2 * math.pi * i / 360 for i in range(360))]; cx = sum(q[0] for q in P) / 360; cz = sum(q[1] for q in P) / 360
    for i in range(1, 4000): f = max(P, key=lambda q: (q[0] - cx) ** 2 + (q[1] - cz) ** 2); cx += (f[0] - cx) / (i + 1); cz += (f[1] - cz) / (i + 1)
    r = max(math.hypot(q[0] - cx, q[1] - cz) for q in P); s = min(RMAX / r, 1.25); T = Matrix.Translation((0, -.45, 0)) @ Matrix.Scale(s, 4) @ Matrix.Translation((-cx, .45, -cz))
    for o in ob: o.matrix_world = T @ o.matrix_world
    odsw(); m = 0
    dg = bpy.context.evaluated_depsgraph_get()
    for o in ob: e = o.evaluated_get(dg); me = e.to_mesh(); m = max([m] + [math.hypot(q.x, q.z) for q in (o.matrix_world @ v.co for v in me.vertices)]); e.to_mesh_clear()
    print(f"MIESCI promien {m:.3f} skala {s:.2f}", flush=True); assert m <= RMAX + .005, "wystaje poza tarczę"
# ——— gałka ———
def podstawa():
    j, k, c = NI; chrom = mat("chrom", (.92, .94, .98), .1, 1.); grafit = mat("grafit", (.03, .035, .05), .25, .8); swiatla(j); tocz(okrag(.945, 0, .05, .085, 32), chrom); tocz(okrag(.878, .0, .03, .05, 24), grafit); tocz(okrag(.845, -.01, .013, .013, 16), mat("neon", j, .3, 0, (.45, .8, 1), 4)); m = mat("misa", (.012, .03, .075), .28, .2, coat=1.)
    tocz([(.0001, .3)] + [(.84 * i / 30, .3 - .27 * (i / 30) ** 2.6) for i in range(1, 31)], m); tocz([(.99, .02), (.99, .3), (.0001, .34)], grafit); bi = mat("bi", (1, 1, 1), .2, 0, (.75, .92, 1), 1.1, .8)
    for a in (0, 90, 180, 270): grot(.76 * math.cos(math.radians(a)), .76 * math.sin(math.radians(a)), a, .12, .02, bi, -.02)
    for i in range(72):
        if i % 18 in (0, 1, 2, 16, 17): continue
        q = 2 * math.pi * i / 72; r0 = .7 if i % 3 else .665; rurka([(r0 * math.cos(q), r0 * math.sin(q), .3 - .27 * (r0 / .84) ** 2.6 - .012), (.755 * math.cos(q), .755 * math.sin(q), .3 - .27 * (.755 / .84) ** 2.6 - .012)], .005, mat("kr", (.4, .7, 1), .4, 0, (.4, .75, 1), .5), (1, 1))
def glowka(zlota):
    swiatla(BU[0] if zlota else (.6, .85, 1), True); m = mat("gl", hx("#ffb400") if zlota else (.72, .78, .88), .16, 1.); c = mat("gc", hx("#7a4300") if zlota else (.02, .03, .05), .35, .6); d = mat("gd", hx("#ffd23d") if zlota else (.55, .66, .82), .22, .85, hx("#ff9500") if zlota else None, .35 if zlota else 0, 1.)
    tocz(okrag(.86, 0, .12, .24, 40), m); tocz(okrag(.71, -.1, .035, .05, 20), c); tocz(okrag(.655, -.115, .02, .02, 16), mat("gn", (1, .8, .2) if zlota else NI[0], .3, 0, (1, .75, .2) if zlota else (.3, .75, 1), 3.5)); tocz([(.0001, .06)] + [(.7 * i / 30, .06 - .2 * (i / 30) ** 2.4) for i in range(1, 31)], d)
    for i in range(48): q = 2 * math.pi * i / 48; rurka([(.9 * math.cos(q), .9 * math.sin(q), -.225), (.985 * math.cos(q), .985 * math.sin(q), -.02)], .011, c, (1, 1))
# ——— obraz ———
H.hide_render = True; RIG.hide_render = True
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; N = wd.node_tree.nodes; Lk = wd.node_tree.links; tc = N.new("ShaderNodeTexCoord"); sx = N.new("ShaderNodeSeparateXYZ"); rp = N.new("ShaderNodeValToRGB"); mp = N.new("ShaderNodeMapRange"); mp.inputs[1].default_value = -1; Lk.new(tc.outputs["Generated"], sx.inputs[0]); Lk.new(sx.outputs["Z"], mp.inputs[0]); Lk.new(mp.outputs[0], rp.inputs[0]); Lk.new(rp.outputs[0], N["Background"].inputs[0])
e = rp.color_ramp.elements; e[0].position = 0; e[0].color = (.12, .16, .24, 1); e[1].position = .92; e[1].color = (1, 1, 1, 1)
for p, v in ((.44, .1), (.5, .015), (.56, .5), (.66, .9), (.74, .25)): q = e.new(p); q.color = (v, v * 1.02, v * 1.08, 1)
N["Background"].inputs[1].default_value = .75
cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cd.ortho_scale = 2.08; co = link(bpy.data.objects.new("c", cd)); co.location = (0, -6, 0); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
sc.render.engine = "CYCLES"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = PX; sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.render.threads_mode = "FIXED"; sc.render.threads = 2; sc.render.image_settings.color_mode = "RGBA"
for n in NAZWY or ["strzal", "podanieZiemia", "podanieGora", "prostopadle", "zwod", "oslona", "odbior", "pressing", "wslizg", "podwojenie", "zmiana", "wyjscieBr", "podstawa", "glowka", "glowka-sprint"]:
    podstawa() if n == "podstawa" else glowka(n.endswith("sprint")) if n.startswith("glowka") else rob(n); sc.render.filepath = f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True); czysc()
