# Blender (tło): aluminiowa ramka ikony Androida — łatka 1.19, punkt 33.
# Dwie warstwy, kadr 1024×1024 (rzut prostokątny z góry, 1 jednostka = 100 px):
#   ramka.png — okrągły, fazowany pierścień ze szczotkowanego aluminium (przezroczyste tło, środek pusty),
#   tlo.png   — płyta ze szczotkowanego aluminium (pełny kadr, bez przezroczystości).
# Herb gry wkłada w środek ramki scripts/studio-grafiki/generatory/logoGry/ikonaAndroid.py. Własny projekt, bez cudzych znaków.
#   B=/opt/blender45/blender-4.5.17-linux-x64/blender   (awaryjnie /usr/bin/blender)
#   nice $B -b --factory-startup -P ramkaAndroid.py -- <katalog wyjścia> [--probki 64] [--px 1024]
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
WY = argv[0] if argv else "."
PROBKI = int(argv[argv.index("--probki") + 1]) if "--probki" in argv else 64
PX = int(argv[argv.index("--px") + 1]) if "--px" in argv else 1024
os.makedirs(WY, exist_ok=True)

# geometria w pikselach kadru 1024 (ikonaAndroid.py używa tych samych liczb: R_ZEW, R_WEW)
R_ZEW, R_WEW = 307, 262

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def aluminium(nazwa, rysy_skala, szorst=0.3, kolor=(0.80, 0.81, 0.83), promieniowo=False):
    """Szczotkowane aluminium: metal, anizotropia, drobne rysy (szum rozciągnięty wzdłuż kierunku szczotkowania)."""
    m = bpy.data.materials.new(nazwa); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*kolor, 1); b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = szorst
    try: b.inputs["Anisotropic"].default_value = 0.65
    except KeyError: pass
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = rysy_skala; nz.inputs["Detail"].default_value = 6
    if promieniowo:  # ramka: rysy wokół środka (toczenie) — współrzędne biegunowe z wektora obiektu
        sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
        dl = nt.nodes.new("ShaderNodeVectorMath"); dl.operation = "LENGTH"; nt.links.new(tc.outputs["Object"], dl.inputs[0])
        comb = nt.nodes.new("ShaderNodeCombineXYZ"); nt.links.new(dl.outputs["Value"], comb.inputs["X"])
        mp.inputs["Scale"].default_value = (60, 1, 1); nt.links.new(comb.outputs["Vector"], mp.inputs["Vector"])
    else:  # płyta: rysy poziome
        mp.inputs["Scale"].default_value = (0.6, 40, 1); nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    rp = nt.nodes.new("ShaderNodeMapRange"); rp.inputs["To Min"].default_value = szorst - 0.08; rp.inputs["To Max"].default_value = szorst + 0.08
    nt.links.new(nz.outputs["Fac"], rp.inputs["Value"]); nt.links.new(rp.outputs["Result"], b.inputs["Roughness"])
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.08; bp.inputs["Distance"].default_value = 0.002
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def ramka():
    """Pierścień: profil z fazą (zaokrąglona korona, ścięcia do środka i na zewnątrz) obrócony wokół osi Z."""
    s = 0.01; ro, ri = R_ZEW * s, R_WEW * s; w = ro - ri; h = 0.22
    profil = [(ri, 0.0), (ri + 0.05 * w, h * 0.55), (ri + 0.18 * w, h * 0.9)]
    for i in range(9):  # korona
        t = i / 8; a = math.pi * t
        profil.append((ri + 0.18 * w + (0.64 * w) * t, h * 0.9 + h * 0.1 * math.sin(a)))
    profil += [(ro - 0.05 * w, h * 0.55), (ro, 0.0)]
    n = 256; ver = []; sc_ = []
    for k in range(n):
        a = 2 * math.pi * k / n
        for (r, z) in profil: ver.append((r * math.cos(a), r * math.sin(a), z))
    P = len(profil)
    for k in range(n):
        for j in range(P - 1):
            a0 = k * P + j; b0 = ((k + 1) % n) * P + j
            sc_.append((a0, b0, b0 + 1, a0 + 1))
    me = bpy.data.meshes.new("ramka"); me.from_pydata(ver, [], sc_); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new("ramka", me); sc.collection.objects.link(o)
    o.data.materials.append(aluminium("al_ramka", 9.0, 0.24, (0.86, 0.87, 0.89), promieniowo=True))
    return o


def plyta():
    bpy.ops.mesh.primitive_plane_add(size=10.24 * 1.2, location=(0, 0, -0.01)); o = bpy.context.active_object; o.name = "plyta"
    o.data.materials.append(aluminium("al_plyta", 5.0, 0.36, (0.70, 0.72, 0.75)))
    return o


# światło: jasne „okna” nad kadrem (metal odbija otoczenie — bez nich aluminium wychodzi czarne); kamera ich nie widzi
swiat = bpy.data.worlds.new("swiat"); sc.world = swiat; swiat.use_nodes = True
tlo_sw = swiat.node_tree.nodes["Background"]; tlo_sw.inputs["Color"].default_value = (0.32, 0.34, 0.37, 1); tlo_sw.inputs["Strength"].default_value = 0.8


def panel(nazwa, poz, rot, rozm, moc):
    bpy.ops.mesh.primitive_plane_add(size=1, location=poz, rotation=rot); o = bpy.context.active_object; o.name = nazwa
    o.scale = (*rozm, 1)
    m = bpy.data.materials.new(nazwa); m.use_nodes = True; nt = m.node_tree
    for n_ in list(nt.nodes):
        if n_.type == "BSDF_PRINCIPLED": nt.nodes.remove(n_)
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = moc
    nt.links.new(em.outputs["Emission"], nt.nodes["Material Output"].inputs["Surface"]); o.data.materials.append(m)
    o.visible_camera = False
    return o


panel("okno_lewe", (-7, 4, 6), (0, math.radians(-50), math.radians(20)), (3, 14), 6.0)
panel("okno_prawe", (7, -3, 5), (0, math.radians(55), math.radians(-15)), (2.2, 12), 3.5)
panel("okno_gora", (0, 9, 7), (math.radians(50), 0, 0), (14, 2), 4.5)
l = bpy.data.lights.new("klucz", "AREA"); l.energy = 900; l.size = 6
lo = bpy.data.objects.new("klucz", l); sc.collection.objects.link(lo); lo.location = (-4, 5, 12); lo.rotation_euler = (math.radians(-20), math.radians(-15), 0)

cam = bpy.data.cameras.new("kamera"); cam.type = "ORTHO"; cam.ortho_scale = 10.24
co = bpy.data.objects.new("kamera", cam); sc.collection.objects.link(co); sc.camera = co; co.location = (0, 0, 20)

sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = PROBKI
sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception: pass
sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "8"
try: sc.view_settings.view_transform = "AgX"
except Exception: sc.view_settings.view_transform = "Filmic"
sc.render.threads_mode = "FIXED"; sc.render.threads = 3

r = ramka(); p = plyta()
# 1) sama ramka na przezroczystym tle
p.hide_render = True; sc.render.film_transparent = True
sc.render.filepath = os.path.join(WY, "ramka.png"); bpy.ops.render.render(write_still=True)
# 2) sama płyta (tło ikony)
p.hide_render = False; r.hide_render = True; sc.render.film_transparent = False
sc.render.filepath = os.path.join(WY, "tlo.png"); bpy.ops.render.render(write_still=True)
print("ramkaAndroid: zapisano", os.path.join(WY, "ramka.png"), os.path.join(WY, "tlo.png"))
