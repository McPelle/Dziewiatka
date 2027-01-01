# Ikona aplikacji w stylu wejścia do gry EW1 („Trzy światy” + „Noc meczowa”): bryły na przezroczystym tle (Cycles, CPU).
# Tło (stadion nocą, trzy światy) i składanie robi ikonaEw1Sklad.py — dzięki temu Android dostaje osobno przód i tło.
#   python3.13 ikonaEw1.py <B|C|D> <wyj.png> [--probki 128] [--px 1024]        (moduł bpy)
#   blender -b --factory-startup -P ikonaEw1.py -- <B|C|D> <wyj.png> […]       (albo zwykły Blender)
# B — nasza tarcza z „9” (ksztalty_4.json, ten sam chrom i emalia co w logo), C — biała „9” z logo w złotym brzegu, D — złota „9”, której oczko jest piłką.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector

arg = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
WER, WY = arg[0], os.path.abspath(arg[1]); TU = os.path.dirname(os.path.abspath(__file__))
opcja = lambda n, d: type(d)(arg[arg.index(n) + 1]) if n in arg else d
PROBKI, PX = opcja("--probki", 128), opcja("--px", 1024)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
S = 0.01  # 100 px źródła = 1 jednostka, kadr 1024 × 1024
p3 = lambda x, y: ((x - 512) * S, (512 - y) * S)


def mat(nazwa, kolor, metal=0.0, szorst=0.3, coat=0.0, mikro=True, fala=0.0):
    m = bpy.data.materials.new(nazwa); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*kolor, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = szorst
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.02; b.inputs["Coat IOR"].default_value = 1.55
    tc = nt.nodes.new("ShaderNodeTexCoord")
    if mikro:  # mikrorysy: odbicie nie jest idealnie czyste
        nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 60; nz.inputs["Detail"].default_value = 8; nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        rr = nt.nodes.new("ShaderNodeMapRange"); rr.inputs["To Min"].default_value = szorst * 0.8; rr.inputs["To Max"].default_value = szorst * 1.25; nt.links.new(nz.outputs["Fac"], rr.inputs["Value"]); nt.links.new(rr.outputs["Result"], b.inputs["Roughness"])
    if fala:  # lakier: lekka fala widoczna w odbiciach
        nf = nt.nodes.new("ShaderNodeTexNoise"); nf.inputs["Scale"].default_value = 1.1; nf.inputs["Detail"].default_value = 1; nt.links.new(tc.outputs["Object"], nf.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = fala; bp.inputs["Distance"].default_value = 0.25; nt.links.new(nf.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


ZL = (1.0, 0.56, 0.11)  # złoto z napisu DZIEWIĄTKA (EW1)
# ekspozycja i moc dwóch świateł odbijanych w płaskim licu (góra chłodna, dół ciepły)
EKSP, LICO, LICO2 = {"B": (-0.55, 900.0, 40.0), "C": (-0.45, 900.0, 520.0), "D": (-0.05, 800.0, 230.0)}[WER]
M = {"zloto": mat("zloto", ZL, 1, 0.17, fala=0.05), "zloto_bok": mat("zloto_bok", (0.9, 0.42, 0.06), 1, 0.26), "chrom": mat("chrom", (0.92, 0.93, 0.95), 1, 0.11), "chrom_ciemny": mat("chrom_ciemny", (0.3, 0.32, 0.36), 1, 0.3),
     "emalia_biel": mat("emalia_biel", (0.50, 0.51, 0.54), 0, 0.3, 0.5, fala=0.03), "emalia_czerw": mat("emalia_czerw", (0.40, 0.006, 0.014), 0, 0.42, 0.35, fala=0.03), "lakier_granat9": mat("lakier_granat9", (0.008, 0.030, 0.17), 0, 0.28, 0.8, fala=0.04), "granat_rowek": mat("granat_rowek", (0.004, 0.012, 0.06), 0, 0.5)}
korzen = bpy.data.objects.new("znak", None); sc.collection.objects.link(korzen)


def wyciagnij(nazwa, wiel, wys, faza, z, material, pkt=p3, seg=8, roz=0.0):
    cu = bpy.data.curves.new(nazwa, "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = max(wys / 2 - faza, 0.001); cu.bevel_depth = faza; cu.bevel_resolution = seg if faza > 0.03 else 2; cu.offset = roz - faza
    for p in wiel:
        for k in [p["zew"]] + p["dziury"]:
            sp = cu.splines.new("POLY"); sp.points.add(len(k) - 1); sp.use_cyclic_u = True
            for i, (x, y) in enumerate(k): sp.points[i].co = (*pkt(x, y), 0, 1)
    ob = bpy.data.objects.new(nazwa, cu); sc.collection.objects.link(ob); ob.location.z = wys / 2 + z
    for o in bpy.context.selected_objects: o.select_set(False)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.convert(target="MESH"); ob = bpy.context.view_layer.objects.active
    ob.data.materials.append(M[material]); bpy.ops.object.shade_smooth(); ob.data.set_sharp_from_angle(angle=math.radians(38)); ob.parent = korzen
    return ob


def pilka(x, y, r, z, obrot):
    """Piłka z 32 łat (dwudziestościan ścięty) z wpuszczonymi szwami: biel i granat z naszego logo."""
    me = bpy.data.meshes.new("pilka"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    bmesh.ops.bevel(bm, geom=list(bm.verts), offset=33.333, offset_type="PERCENT", affect="VERTICES", segments=1)
    pent = {f for f in bm.faces if len(f.verts) == 5}; oryg = list(bm.faces); bmesh.ops.inset_individual(bm, faces=oryg, thickness=0.018, depth=-0.02)
    for f in bm.faces: f.material_index = 2
    for f in oryg: f.material_index = 1 if f in pent else 0
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("pilka", me); sc.collection.objects.link(ob)
    for m_ in (mat("skora_biala", (0.60, 0.61, 0.64), 0, 0.34, 0.35), mat("skora_granat", (0.010, 0.030, 0.14), 0, 0.34, 0.5), mat("szew", (0.10, 0.11, 0.14), 0, 0.7)): me.materials.append(m_)
    su = ob.modifiers.new("sub", "SUBSURF"); su.subdivision_type = "SIMPLE"; su.levels = su.render_levels = 5; c = ob.modifiers.new("kula", "CAST"); c.factor = 1.0; me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob.scale = (r,) * 3; ob.rotation_euler = [math.radians(v) for v in obrot]; ob.location = (x, y, z); ob.parent = korzen
    return ob


def luk(cx, cy, r, a0, a1, n): return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


if WER in "BC":
    D = json.load(open(os.path.join(TU, "zrodlo", "ksztalty_4.json"))); W = {w["nazwa"]: w for w in D["warstwy"]}
if WER == "B":  # logo bez zmian: ten sam obrys, te same warstwy
    for n, w in W.items(): wyciagnij(n, w["wielokaty"], w["wys"], w["faza"], w["z"], w["mat"])
    korzen.rotation_euler = (math.radians(-5), math.radians(9), 0)
elif WER == "C":  # „9” z logo: złoty, szeroko fazowany brzeg, granatowy rowek i biała emalia w środku
    ob = W["dziewiec_cien"]["wielokaty"]; wn = W["dziewiec"]["wielokaty"]
    sk = 1.5; cx, cy = 512, 566; pk = lambda x, y: ((x - cx) * S * sk, (cy - y) * S * sk)
    wyciagnij("brzeg", ob, 1.25, 0.2, 0.0, "zloto", pk, 10); wyciagnij("rowek", wn, 0.3, 0.02, 0.98, "granat_rowek", pk, roz=0.10); wyciagnij("lico", wn, 0.34, 0.06, 1.08, "emalia_biel", pk)
    korzen.rotation_euler = (math.radians(-7), math.radians(13), 0)
else:  # D: pierścień z ukośnym ogonem — „9” i zarazem piłka z ogonem światła
    R, r, al = 2.62, 1.74, math.radians(59); d = (-math.cos(al), -math.sin(al)); n = (math.sin(al), -math.cos(al)); g = 1.12; L = 5.15
    T1 = (R * n[0], R * n[1]); T2 = ((R - g) * n[0], (R - g) * n[1]); dol = -R - 2.55  # dolna krawędź ogona pozioma
    k1 = (T1[0] + d[0] * (dol - T1[1]) / d[1], dol); k2 = (T2[0] + d[0] * (dol - T2[1]) / d[1], dol)
    b0 = math.atan2(n[1], n[0]); zw = math.sqrt(max(0, R * R - (R - g) ** 2)); P = (T2[0] + d[0] * zw, T2[1] + d[1] * zw)  # tu wewnętrzna krawędź ogona wychodzi z pierścienia
    b1 = math.atan2(P[1], P[0]); b1 = b1 - 2 * math.pi if b1 > b0 else b1
    zew = [k1] + luk(0, 0, R, b0, b1 + 2 * math.pi, 220) + [k2]
    sr = ((min(x for x, _ in zew) + max(x for x, _ in zew)) / 2, (min(y for _, y in zew) + max(y for _, y in zew)) / 2)
    pk = lambda x, y: (x - sr[0], y - sr[1]); wyciagnij("dziewiec", [{"zew": zew, "dziury": [luk(0, 0, r, 0, 2 * math.pi, 160)[:-1]]}], 1.5, 0.24, 0.0, "zloto", pk, 12)
    pilka(-sr[0], -sr[1], r + 0.2, 1.22, (22, -16, 12)); korzen.rotation_euler = (math.radians(-8), math.radians(14), 0)

# światło nocy meczowej: chłodne jupitery z góry, ciepłe złoto od dołu i z boku, ciemna reszta (stąd głębokie cienie w metalu)
sw = bpy.data.worlds.new("noc"); sc.world = sw; sw.use_nodes = True; nt = sw.node_tree; bg = nt.nodes["Background"]
kat = os.path.join(os.path.dirname(bpy.__file__), f"{bpy.app.version[0]}.{bpy.app.version[1]}", "datafiles/studiolights/world/studio.exr")
if not os.path.exists(kat): kat = os.path.join(os.path.dirname(bpy.app.binary_path or "/"), f"{bpy.app.version[0]}.{bpy.app.version[1]}", "datafiles/studiolights/world/studio.exr")
if os.path.exists(kat):
    t = nt.nodes.new("ShaderNodeTexEnvironment"); t.image = bpy.data.images.load(kat); mp = nt.nodes.new("ShaderNodeMapping"); tc = nt.nodes.new("ShaderNodeTexCoord"); mp.inputs["Rotation"].default_value = (0, 0, math.radians(200))
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1; mx.inputs["B"].default_value = (0.86, 0.93, 1.12, 1)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"]); nt.links.new(t.outputs["Color"], mx.inputs["A"]); nt.links.new(mx.outputs["Result"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 0.34


def swiatlo(poz, moc, w, h, kolor):
    l = bpy.data.lights.new("s", "AREA"); l.energy = moc; l.shape = "RECTANGLE"; l.size, l.size_y = w, h; l.color = kolor; o = bpy.data.objects.new("s", l); sc.collection.objects.link(o); o.location = poz
    k = o.constraints.new("TRACK_TO"); k.target = CEL; k.track_axis = "TRACK_NEGATIVE_Z"; k.up_axis = "UP_Y"


CEL = bpy.data.objects.new("cel", None); sc.collection.objects.link(CEL); CEL.location = (0, 0, 0.5)
ZIMNE, CIEPLE = (0.86, 0.93, 1.0), (1.0, 0.72, 0.34)
swiatlo((-6.5, 8.5, 9), 2300, 5, 2.2, ZIMNE); swiatlo((7.5, 7.5, 6), 1500, 4, 1.6, ZIMNE)  # dwa maszty
n = korzen.matrix_basis.to_3x3() @ Vector((0, 0, 1)); o = (2 * n.z * n - Vector((0, 0, 1))).normalized(); q = CEL.location + o * 15 + Vector((-2.5, 4.5, 0))
swiatlo(q, opcja("--lico", LICO), 15, 6, (1, 0.97, 0.92)); swiatlo(q + Vector((-1, -10, -1)), opcja("--lico2", LICO2), 16, 5, (1, 0.86, 0.6))  # miękki prostokąt tam, gdzie patrzy odbicie płaskiego lica: metal ma jasny gradient zamiast czerni
swiatlo((2, -10, 5), 1100, 12, 1.2, CIEPLE); swiatlo((10, -3, 4), 900, 1, 9, CIEPLE); swiatlo((-10, -1, 5), 700, 0.7, 10, ZIMNE)

cam = bpy.data.cameras.new("k"); cam.lens = 85; co = bpy.data.objects.new("k", cam); sc.collection.objects.link(co); sc.camera = co; co.location = (0, 0, 10.24 * 85 / 36 + 0.5)
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = PROBKI; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8; sc.cycles.glossy_bounces = 6; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = opcja("--eksp", EKSP)
sc.render.threads_mode = "FIXED"; sc.render.threads = opcja("--watki", 4); sc.render.filepath = WY; bpy.ops.render.render(write_still=True); print("ZAPISANO", WY)
