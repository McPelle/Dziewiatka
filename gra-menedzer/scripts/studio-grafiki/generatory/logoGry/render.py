# Logo gry „Dziewiątka” — render 3D herbu w Blenderze (Cycles, CPU, tło przezroczyste + cień z łapacza cieni).
# Wejście: ksztalty_<n>.json z geometria.py. Wyjście: herb_<n>.png (RGBA, 1024 px) i opcjonalnie logo_<n>.blend.
#   blender -b --factory-startup -P render.py -- <ksztalty_n.json> <herb_n.png> [--probki 160] [--px 1024] [--blend plik.blend]
import bpy, bmesh, json, math, os, sys
from mathutils import Vector

arg = sys.argv[sys.argv.index("--") + 1:]
WE, WY = arg[0], arg[1]
def opcja(n, d):
    return type(d)(arg[arg.index(n) + 1]) if n in arg else d
PROBKI, PX, BLEND = opcja("--probki", 160), opcja("--px", 1024), opcja("--blend", "")
WYCIETY = "--wyciety" in arg  # sam herb na przezroczystym tle: bez łapacza cieni (bez cienia/poświaty dookoła)
D = json.load(open(WE)); N = D["wersja"]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
S = 0.01  # 100 px źródła = 1 jednostka Blendera


def p3(x, y):
    return ((x - 512) * S, (512 - y) * S)


# ---------- materiały ----------
def mat(nazwa, kolor, metal=0.0, szorst=0.3, coat=0.0, aniz=0.0, wzor=None, skorka=0.0):
    m = bpy.data.materials.new(nazwa); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*kolor, 1); b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = szorst
    if coat: b.inputs["Coat Weight"].default_value = coat * 0.55; b.inputs["Coat Roughness"].default_value = 0.03
    if aniz: b.inputs["Anisotropic"].default_value = aniz
    tc = nt.nodes.new("ShaderNodeTexCoord")
    if skorka:  # lakier: pełna warstwa, delikatna „skórka pomarańczy” (fala lakieru widoczna w odbiciach)
        b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.015; b.inputs["Coat IOR"].default_value = 1.55
        nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3.5; nz.inputs["Detail"].default_value = 2
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = skorka; bp.inputs["Distance"].default_value = 0.02
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Coat Normal"])
    if wzor == "pasy":  # pasy koszenia w emalii: dwa odcienie zieleni co ~82 px
        f = nt.nodes.new("ShaderNodeTexWave"); f.wave_type = "BANDS"; f.bands_direction = "X"; f.inputs["Scale"].default_value = 0.62
        f.wave_profile = "SAW"; nt.links.new(tc.outputs["Object"], f.inputs["Vector"])
        mr = nt.nodes.new("ShaderNodeMath"); mr.operation = "GREATER_THAN"; mr.inputs[1].default_value = 0.5
        nt.links.new(f.outputs["Fac"], mr.inputs[0])
        r = nt.nodes.new("ShaderNodeMix"); r.data_type = "RGBA"
        r.inputs["A"].default_value = (*kolor, 1); k_ = 1.75 if nazwa == "plyta_murawa" else 1.0  # tło ikony: wyraźniejsze pasy koszenia
        r.inputs["B"].default_value = (kolor[0] * 1.3 * k_, kolor[1] * 1.22 * k_, kolor[2] * 1.25 * k_, 1)
        nt.links.new(mr.outputs[0], r.inputs["Factor"]); nt.links.new(r.outputs["Result"], b.inputs["Base Color"])
    if wzor == "gilosz":  # gilosz: promienisty wzór grawerowany pod emalią
        g = nt.nodes.new("ShaderNodeTexWave"); g.wave_type = "RINGS"; g.inputs["Scale"].default_value = 3.0
        g.inputs["Distortion"].default_value = 6.0; g.inputs["Detail"].default_value = 2
        nt.links.new(tc.outputs["Object"], g.inputs["Vector"])
        r = nt.nodes.new("ShaderNodeMix"); r.data_type = "RGBA"
        r.inputs["A"].default_value = (*kolor, 1); r.inputs["B"].default_value = (kolor[0] * 5.0, kolor[1] * 4.6, kolor[2] * 4.0, 1)
        nt.links.new(g.outputs["Fac"], r.inputs["Factor"]); nt.links.new(r.outputs["Result"], b.inputs["Base Color"])
    if wzor in ("szczotka", "mikro"):  # szczotkowanie / mikrorysy metalu
        nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 60 if wzor == "mikro" else 1.5
        nz.inputs["Detail"].default_value = 8
        mp = nt.nodes.new("ShaderNodeMapping")
        if wzor == "szczotka": mp.inputs["Scale"].default_value = (240, 3, 3)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        bm_ = nt.nodes.new("ShaderNodeBump"); bm_.inputs["Strength"].default_value = 0.05 if wzor == "mikro" else 0.05
        bm_.inputs["Distance"].default_value = 0.01
        nt.links.new(nz.outputs["Fac"], bm_.inputs["Height"]); nt.links.new(bm_.outputs["Normal"], b.inputs["Normal"])
        rr = nt.nodes.new("ShaderNodeMapRange"); rr.inputs["To Min"].default_value = szorst * 0.75; rr.inputs["To Max"].default_value = szorst * 1.3
        nt.links.new(nz.outputs["Fac"], rr.inputs["Value"]); nt.links.new(rr.outputs["Result"], b.inputs["Roughness"])
    return m


ZL = (1.0, 0.56, 0.11)
MAT = {
    "zloto": mat("zloto", ZL, 1, 0.2, wzor="mikro"),
    "zloto_satyna": mat("zloto_satyna", ZL, 1, 0.28, wzor="mikro"),
    "zloto_rant": mat("zloto_rant", ZL, 1, 0.26, wzor="mikro"),
    "zloto_szczotk": mat("zloto_szczotk", ZL, 1, 0.3, aniz=0.75, wzor="szczotka"),
    "zloto_ciemne": mat("zloto_ciemne", (0.42, 0.24, 0.05), 1, 0.38),
    "emalia_ziel": mat("emalia_ziel", (0.006, 0.075, 0.026), 0, 0.3, coat=1, wzor="pasy"),
    "emalia_czarna": mat("emalia_czarna", (0.0045, 0.0045, 0.0055), 0, 0.3, coat=1, wzor="gilosz"),
    "srebro_emalia": mat("srebro_emalia", (0.86, 0.88, 0.92), 0, 0.22, coat=1),
    "chrom": mat("chrom", (0.92, 0.93, 0.95), 1, 0.12, wzor="mikro"),
    "chrom_satyna": mat("chrom_satyna", (0.9, 0.91, 0.93), 1, 0.22, wzor="mikro"),
    "chrom_ciemny": mat("chrom_ciemny", (0.35, 0.37, 0.4), 1, 0.3),
    "plyta_granat": mat("plyta_granat", (0.010, 0.026, 0.085), 0, 0.35, coat=1, skorka=0.02),
    "plyta_murawa": mat("plyta_murawa", (0.006, 0.05, 0.016), 0, 0.5, coat=0.5, wzor="pasy", skorka=0.02),
    "plyta_grafit": mat("plyta_grafit", (0.012, 0.016, 0.03), 0, 0.3, coat=1, wzor="gilosz", skorka=0.02),
    "plyta_grafit_gladka": mat("plyta_grafit_gladka", (0.006, 0.008, 0.014), 0, 0.55, coat=0.12, skorka=0.02),
    "tablica": mat("tablica", (0.012, 0.045, 0.025), 0, 0.85, wzor="mikro"),
    "kreda": mat("kreda", (0.8, 0.82, 0.8), 0, 0.8),
    "sznurek": mat("sznurek", (0.30, 0.31, 0.33), 0, 0.75, wzor="mikro"),
    "emalia_biel": mat("emalia_biel", (0.93, 0.93, 0.91), 0, 0.32, coat=0.35, skorka=0.04),
    "emalia_czerw": mat("emalia_czerw", (0.24, 0.0, 0.003), 0, 0.5, coat=0.2, skorka=0.04),
    "lakier_granat9": mat("lakier_granat9", (0.006, 0.015, 0.075), 0, 0.3, coat=1, skorka=0.012),
    "emalia_granat9": mat("emalia_granat9", (0.010, 0.018, 0.055), 0, 0.2, coat=1),
}

korzen = bpy.data.objects.new("herb", None); sc.collection.objects.link(korzen)


def wyciagnij(w):
    cu = bpy.data.curves.new(w["nazwa"], "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"
    h = w["wys"]; f = w["faza"]
    cu.extrude = max(h / 2 - f, 0.001); cu.bevel_depth = f; cu.bevel_resolution = 5 if f > 0.03 else 2; cu.offset = -f
    for p in w["wielokaty"]:
        for k in [p["zew"]] + p["dziury"]:
            sp = cu.splines.new("POLY"); sp.points.add(len(k) - 1)
            for i, (x, y) in enumerate(k):
                sp.points[i].co = (*p3(x, y), 0, 1)
            sp.use_cyclic_u = True
    ob = bpy.data.objects.new(w["nazwa"], cu); sc.collection.objects.link(ob)
    ob.location.z = h / 2 + w["z"]
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.convert(target="MESH"); ob = bpy.context.view_layer.objects.active
    ob.data.materials.append(MAT[w["mat"]])
    bpy.ops.object.shade_smooth(); ob.data.set_sharp_from_angle(angle=math.radians(40))
    ob.select_set(False); ob.parent = korzen
    return ob


for w in D["warstwy"]:
    wyciagnij(w)


# ---------- piłka (dwudziestościan ścięty: 12 pięciokątów, 20 sześciokątów, wpuszczone szwy) ----------
def pilka(x, y, r, z):
    me = bpy.data.meshes.new("pilka"); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    bmesh.ops.bevel(bm, geom=list(bm.verts), offset=33.333, offset_type="PERCENT", affect="VERTICES", segments=1)
    pent = {f for f in bm.faces if len(f.verts) == 5}
    oryg = list(bm.faces)
    wyn = bmesh.ops.inset_individual(bm, faces=oryg, thickness=0.02, depth=-0.018)
    for f in bm.faces: f.material_index = 2
    for f in oryg: f.material_index = 1 if f in pent else 0
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("pilka", me); sc.collection.objects.link(ob)
    for m_ in (mat("skora_biala", (0.97, 0.97, 0.95), 0, 0.35, coat=0.4, wzor="mikro"), mat("skora_czarna", (0.012, 0.014, 0.02), 0, 0.38, coat=0.4), mat("szew", (0.16, 0.16, 0.16), 0, 0.7)):
        me.materials.append(m_)
    sub = ob.modifiers.new("sub", "SUBSURF"); sub.levels = sub.render_levels = 3
    c = ob.modifiers.new("kula", "CAST"); c.factor = 1.0
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob.scale = (r * S,) * 3
    ob.rotation_euler = (math.radians(28), math.radians(-14), math.radians(9))
    ob.location = (*p3(x, y), z + r * S)
    ob.parent = korzen
    return ob


if "pilka" in D:
    p = D["pilka"]; pilka(p["x"], p["y"], p["r"], p["z"])

# ---------- scena ----------
MONOLIT = N == 3
if MONOLIT:
    korzen.rotation_euler = (math.radians(90), 0, math.radians(-25))  # 9 staje pionowo, lekki skręt pokazuje grubość bryły
    korzen.location = (0, 0, 0)
    # dno „9” na wysokości 0: najniższy punkt po obrocie
    bpy.context.view_layer.update()
    zmin = min((o.matrix_world @ v.co).z for o in korzen.children if o.type == "MESH" and o.name != "pilka" for v in o.data.vertices)
    korzen.location.z = -zmin
    pl = bpy.data.objects.get("pilka")
    if pl:  # piłka leży na murawie przy stopie dziewiątki
        pl.parent = None; pl.location = (2.55, -1.7, D["pilka"]["r"] * S)
    # murawa: dysk z prawdziwą trawą (włosy)
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=4.6, fill_type="NGON", location=(0, 0, 0))
    mur = bpy.context.active_object; mur.name = "murawa"
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=4.66, depth=0.42, location=(0, 0, -0.215))
    cok = bpy.context.active_object; cok.name = "cokol"; cok.data.materials.append(mat("cokol", (0.05, 0.055, 0.065), 1, 0.32, wzor="mikro"))
    bev = cok.modifiers.new("faza", "BEVEL"); bev.width = 0.05; bev.segments = 4
    bpy.ops.object.shade_smooth(); cok.data.set_sharp_from_angle(angle=math.radians(40))
    pas = mat("pas_zloty", ZL, 1, 0.2)
    bpy.ops.mesh.primitive_torus_add(major_radius=4.67, minor_radius=0.035, location=(0, 0, -0.07)); bpy.context.active_object.data.materials.append(pas)
    mm = mat("murawa_grunt", (0.02, 0.06, 0.015), 0, 0.9); mur.data.materials.append(mm)
    trawa = mat("trawa", (0.035, 0.20, 0.035), 0, 0.55)
    nt = trawa.node_tree; b = nt.nodes["Principled BSDF"]
    hi = nt.nodes.new("ShaderNodeHairInfo"); r_ = nt.nodes.new("ShaderNodeValToRGB")
    r_.color_ramp.elements[0].color = (0.02, 0.10, 0.02, 1); r_.color_ramp.elements[1].color = (0.10, 0.36, 0.07, 1)
    nt.links.new(hi.outputs["Intercept"], r_.inputs["Fac"]); nt.links.new(r_.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Subsurface Weight"].default_value = 0.0
    mur.data.materials.append(trawa)
    ps = mur.modifiers.new("trawa", "PARTICLE_SYSTEM").particle_system.settings
    ps.type = "HAIR"; ps.count = 32000; ps.hair_length = 0.17; ps.material = 2
    ps.child_type = "INTERPOLATED"; ps.rendered_child_count = 6; ps.child_length_threshold = 0.3; ps.clump_factor = 0.15
    ps.roughness_2 = 0.03; ps.roughness_endpoint = 0.04; ps.use_advanced_hair = True; ps.brownian_factor = 0.02
    ps.root_radius = 1.0; ps.tip_radius = 0.0; ps.radius_scale = 0.012
    ps.render_type = "PATH"
    # łapacz cieni pod całością
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.005)); bpy.context.active_object.is_shadow_catcher = True
    cel = Vector((0.05, 0, 2.5))
else:
    if not WYCIETY and not D.get("ikona"):
        bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); bpy.context.active_object.is_shadow_catcher = True
    cel = Vector((0, 0, 0.2))

# światło: studio HDRI (odbicia w metalu) + klucz z lewej góry, kontra z prawej, ciepłe wypełnienie od dołu
swiat = bpy.data.worlds.new("swiat"); sc.world = swiat; swiat.use_nodes = True
nt = swiat.node_tree; bg = nt.nodes["Background"]
hdr = None
for kat in (os.path.dirname(bpy.app.binary_path) + "/" + bpy.app.version_string.split(" ")[0][:3] + "/datafiles/studiolights/world",
            "/usr/share/blender/datafiles/studiolights/world"):
    if os.path.exists(kat + "/studio.exr"): hdr = kat + "/studio.exr"; break
if hdr:
    t = nt.nodes.new("ShaderNodeTexEnvironment"); t.image = bpy.data.images.load(hdr)
    mp = nt.nodes.new("ShaderNodeMapping"); tc = nt.nodes.new("ShaderNodeTexCoord")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(200))
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 0.55 if N < 4 else 0.4


def swiatlo(nazwa, poz, moc, rozm, kolor=(1, 1, 1)):
    l = bpy.data.lights.new(nazwa, "AREA"); l.energy = moc; l.size = rozm; l.color = kolor
    o = bpy.data.objects.new(nazwa, l); sc.collection.objects.link(o); o.location = poz
    k = o.constraints.new("TRACK_TO"); k.target = korzen if not MONOLIT else None; k.track_axis = "TRACK_NEGATIVE_Z"; k.up_axis = "UP_Y"
    if MONOLIT:
        e = bpy.data.objects.new("cel_" + nazwa, None); sc.collection.objects.link(e); e.location = cel; k.target = e
    return o


if MONOLIT:
    swiatlo("klucz", (-6, -7, 9), 2600, 4, (1, 0.96, 0.9))
    swiatlo("kontra_p", (7, 5, 6), 2200, 3, (0.75, 0.85, 1))
    swiatlo("kontra_l", (-7, 6, 5), 1400, 3, (1, 0.9, 0.75))
    swiatlo("wypelnienie", (3, -9, 1.5), 500, 6, (1, 0.95, 0.85))
    sb = swiatlo("softbox", (-4, -30, 16), 9000, 1, (1, 0.97, 0.92)); sb.data.shape = "RECTANGLE"; sb.data.size = 18; sb.data.size_y = 10
else:
    swiatlo("klucz", (-5.5, 6.5, 9), 2400, 5, (1, 0.97, 0.92))
    swiatlo("kontra", (7, -4, 5), 900, 3, (0.8, 0.88, 1))
    swiatlo("gora", (0, 9, 4), 600, 6, (1, 0.93, 0.8))
    swiatlo("dol", (-2, -9, 3.5), 380, 5, (1, 0.9, 0.75))
    # duży softbox nad kamerą — płaskie lico metalu odbija go jako miękki gradient (bez niego złoto „gaśnie”)
    if N >= 4:
        for i, (x, y, z, rot) in enumerate(((-9, 3, 8, 0), (9, -2, 7, 0), (0, -10, 6, 1))):
            pa = swiatlo(f"pasek{i}", (x, y, z), 1500, 1, (1, 1, 1)); pa.data.shape = "RECTANGLE"
            pa.data.size, pa.data.size_y = (0.5, 14) if not rot else (14, 0.5)
    sb = swiatlo("softbox", (-2.5, 9.5, 27) if N != 4 else (-2, 6, 28), 3200, 1, (1, 0.97, 0.92)); sb.data.shape = "RECTANGLE"; sb.data.size = 13; sb.data.size_y = 6

cam = bpy.data.cameras.new("kamera"); cam.lens = 100
co = bpy.data.objects.new("kamera", cam); sc.collection.objects.link(co); sc.camera = co
if MONOLIT:
    co.location = (0.6, -34, 9.0); cam.lens = 108
else:
    co.location = (0, -0.0, 29.5)
e = bpy.data.objects.new("cel_kamery", None); sc.collection.objects.link(e); e.location = cel
k = co.constraints.new("TRACK_TO"); k.target = e; k.track_axis = "TRACK_NEGATIVE_Z"; k.up_axis = "UP_Y"
if D.get("ikona"):  # tło ikony aplikacji: kadr dokładnie 1024×1024 źródła, rzut prostokątny
    cam.type = "ORTHO"; cam.ortho_scale = 10.24
if MONOLIT:
    cam.dof.use_dof = True; cam.dof.focus_object = e; cam.dof.aperture_fstop = 5.6

sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = PROBKI
sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.cycles.max_bounces = 8; sc.cycles.glossy_bounces = 6; sc.cycles.transparent_max_bounces = 8
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "8"
try:
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
except Exception:
    sc.view_settings.view_transform = "Filmic"
sc.view_settings.exposure = 0.25 if N < 4 else 0.05
sc.render.threads_mode = "FIXED"; sc.render.threads = 4
sc.render.filepath = WY
if BLEND: bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
bpy.ops.render.render(write_still=True)
print("ZAPISANO", WY)
