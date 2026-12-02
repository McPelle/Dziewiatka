# Atlas elewacji budynków z OSM (Blender, Cycles): 4 moduły fasad renderowane ortogonalnie, jasne (barwione kolorem
# wierzchołków w grze): 0 blok z wielkiej płyty (moduł 3,2×3 m, okno + spoiny płyt), 1 dom (4×3 m, okno z białą ramą,
# tynk), 2 cegła (2×2 m), 3 blacha falista hali (4×4 m, pionowe fale + pas). Maska okien liczona z geometrii.
import bpy, sys, os, math
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
def nowa():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.render.resolution_x = sc.render.resolution_y = 256
    sc.view_settings.view_transform = 'Standard'
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.9, 0.92, 0.95, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.35
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 2.4; sun.rotation_euler = (math.radians(35), math.radians(25), 0); sc.collection.objects.link(sun)
    return sc
def mat(n, c, r=0.8, met=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = met; return m
def szum(m, skala=40, sila=0.12, typ='noise'):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; base = b.inputs['Base Color'].default_value[:]
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = skala; n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = tuple(x * (1 - sila) for x in base[:3]) + (1,); r.color_ramp.elements[1].color = tuple(min(1, x * (1 + sila * 0.4)) for x in base[:3]) + (1,)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
def box(sx, sy, sz, loc, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m); return o
def kamera(sc, w, h):
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h); cam.location = (w / 2, -10, h / 2); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x = 256 if w >= h else round(256 * w / h); sc.render.resolution_y = 256 if h >= w else round(256 * h / w); return cam
def render(sc, nazwa):
    sc.render.filepath = f'{OUT}/{nazwa}.png'; bpy.ops.render.render(write_still=True)
# 0) blok z wielkiej płyty: płyta 3,2×3 (jasny beton), okno 1,5×1,4 w głębi, parapet, spoiny
sc = nowa(); W, H = 3.2, 3.0
plyta = mat('plyta', (0.86, 0.85, 0.82), 0.9); szum(plyta, 30, 0.1); szklo = mat('szklo', (0.12, 0.16, 0.2), 0.15, 0.3); rama = mat('rama', (0.92, 0.92, 0.9), 0.5); spoina = mat('spoina', (0.45, 0.45, 0.44))
box(W, 0.2, H, (W / 2, 0.1, H / 2), plyta)
box(1.6, 0.05, 1.5, (W / 2, -0.02, 1.55), rama); box(1.44, 0.05, 1.34, (W / 2, -0.03, 1.55), szklo); box(0.05, 0.06, 1.34, (W / 2, -0.06, 1.55), rama)
box(1.8, 0.18, 0.06, (W / 2, -0.09, 0.78), spoina)
box(W, 0.22, 0.04, (W / 2, 0.0, 0.02), spoina); box(0.04, 0.22, H, (0.02, 0.0, H / 2), spoina)
kamera(sc, W, H); render(sc, 'f0')
# 1) dom: tynk, okno 1,2×1,3 z białą ramą i szprosami, podokiennik
sc = nowa(); W, H = 4.0, 3.0
tynk = mat('tynk', (0.94, 0.92, 0.87), 0.95); szum(tynk, 60, 0.12); szklo = mat('szklo', (0.14, 0.18, 0.22), 0.1, 0.3); rama = mat('rama', (0.97, 0.97, 0.97), 0.4); par = mat('par', (0.55, 0.53, 0.5))
box(W, 0.2, H, (W / 2, 0.1, H / 2), tynk)
box(1.3, 0.06, 1.4, (W / 2, -0.02, 1.6), rama); box(1.16, 0.06, 1.26, (W / 2, -0.03, 1.6), szklo); box(0.06, 0.08, 1.26, (W / 2, -0.06, 1.6), rama); box(1.16, 0.08, 0.06, (W / 2, -0.06, 1.85), rama)
box(1.45, 0.16, 0.05, (W / 2, -0.08, 0.88), par)
box(W, 0.24, 0.05, (W / 2, 0.0, 0.03), par)
kamera(sc, W, H); render(sc, 'f1')
# 2) cegła: mur w wiązaniu pospolitym (Brick Texture), moduł 2×2 m
sc = nowa(); W = H = 2.0
bpy.ops.mesh.primitive_plane_add(size=1, location=(1, 0, 1), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.scale = (2, 2, 1)
m = bpy.data.materials.new('cegla'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.95
tc = nt.nodes.new('ShaderNodeTexCoord'); br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1.0
br.inputs['Brick Width'].default_value = 0.25; br.inputs['Row Height'].default_value = 0.0769; br.inputs['Mortar Size'].default_value = 0.012
br.inputs['Color1'].default_value = (0.62, 0.3, 0.22, 1); br.inputs['Color2'].default_value = (0.5, 0.24, 0.18, 1); br.inputs['Mortar'].default_value = (0.78, 0.76, 0.72, 1)
nt.links.new(tc.outputs['Object'], br.inputs['Vector']); nt.links.new(br.outputs['Color'], bs.inputs['Base Color']); o.data.materials.append(m)
kamera(sc, W, H); render(sc, 'f2')
# 3) blacha falista hali: pionowe fale, pas świetlików u góry, cokół
sc = nowa(); W = H = 4.0
bl = mat('bl', (0.86, 0.87, 0.89), 0.45, 0.6); cok = mat('cok', (0.55, 0.55, 0.54), 0.9); swietlik = mat('sw', (0.25, 0.32, 0.38), 0.15, 0.2)
for i in range(20): box(0.1, 0.06, H, (0.1 + i * 0.2, 0.0 if i % 2 else -0.04, H / 2), bl)
box(W, 0.2, H, (W / 2, 0.08, H / 2), bl)
box(W, 0.1, 0.5, (W / 2, -0.08, 0.25), cok); box(W, 0.1, 0.5, (W / 2, -0.08, 3.4), swietlik)
kamera(sc, W, H); render(sc, 'f3')
print('FASADY OK')
