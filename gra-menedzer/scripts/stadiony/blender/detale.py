# Detale stadionów i otoczenia (Blender → glb, low-poly, tylko kolory materiałów): kontener szatni, wiata ławki (niższe ligi),
# budka spikera, bufet z markizą, grill, tablica ręczna, tablica LED, zegar, wieża kościoła, wieża remizy, samochód,
# latarnia, kapliczka, wieża ciśnień, ławka parkowa. Materiały „ekran”, „lakier”, „kolor” barwione/teksturowane w grze.
# Osie Blendera: Z w górę, przód obiektu = −Y (eksport glTF z +Y w górę → przód = +Z w three.js).
import bpy, sys, os, math
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r=0.6, met=0.0, em=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = met
    if em: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = em
    return m
STAL = mat('stal', (0.55, 0.57, 0.6), 0.4, 0.8); CIEMNY = mat('ciemny', (0.12, 0.13, 0.14), 0.5); BETON = mat('beton', (0.62, 0.62, 0.6), 0.95)
KOLOR = mat('kolor', (0.85, 0.85, 0.85), 0.55, 0.3)  # barwiony w grze (kontener, markiza, lakier)
LAKIER = mat('lakier', (0.9, 0.9, 0.9), 0.3, 0.5); SZYBA = mat('szyba', (0.15, 0.2, 0.26), 0.08, 0.4); OPONA = mat('opona', (0.05, 0.05, 0.05), 0.8)
DREWNO = mat('drewno', (0.45, 0.3, 0.17), 0.8); POLI = mat('poliweglan', (0.7, 0.8, 0.85), 0.15)
EKRAN = mat('ekran', (0.05, 0.05, 0.05), 0.4); BIALY = mat('bialy', (0.93, 0.93, 0.92), 0.6); CZERW = mat('czerwony', (0.7, 0.08, 0.06), 0.5)
TYNK = mat('tynk', (0.92, 0.9, 0.84), 0.95); DACH = mat('dachowka', (0.45, 0.18, 0.12), 0.8); MIEDZ = mat('miedz', (0.3, 0.5, 0.42), 0.5, 0.3)
ZLOTO = mat('zloto', (0.85, 0.65, 0.2), 0.3, 0.9); LAMPA = mat('lampa', (1.0, 0.95, 0.8), 0.3, 0, 3.0); BLACHA = mat('blacha', (0.3, 0.32, 0.34), 0.5, 0.6)
def dodaj(o, m): o.data.materials.append(m); return o
def box(sx, sy, sz, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(scale=True); return dodaj(o, m)
def cyl(r1, r2, h, loc, m, v=12, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot); return dodaj(bpy.context.object, m)
def piramida(w, h, loc, m, v=4):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=w / math.sqrt(2) if v == 4 else w / 2, radius2=0, depth=h, location=(loc[0], loc[1], loc[2] + h / 2), rotation=(0, 0, math.pi / 4 if v == 4 else 0)); return dodaj(bpy.context.object, m)
def dach2(sx, sy, h, z, m, loc=(0, 0)):  # dach dwuspadowy, kalenica wzdłuż X
    import bmesh
    me = bpy.data.meshes.new('d'); bm = bmesh.new(); x, y = sx / 2, sy / 2
    v = [bm.verts.new(p) for p in [(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z), (-x, 0, z + h), (x, 0, z + h)]]
    for f in [(0, 1, 5, 4), (2, 3, 4, 5), (3, 0, 4), (1, 2, 5), (0, 3, 2, 1)]: bm.faces.new([v[i] for i in f])
    bm.to_mesh(me); o = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(o); o.location = (loc[0], loc[1], 0); return dodaj(o, m)
def zloz(nazwa, obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = nazwa
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); return o
# kontener szatni 6×2,44×2,6: blacha trapezowa (żeberka), drzwi, okno z kratą
obs = [box(6.0, 2.44, 2.6, (0, 0, 1.3), KOLOR)]
for i in range(24): obs.append(box(0.08, 2.5, 2.3, (-2.85 + i * 0.25, 0, 1.3), KOLOR))
obs += [box(0.95, 0.06, 2.0, (-1.8, -1.25, 1.05), BLACHA), box(1.0, 0.06, 0.8, (1.2, -1.25, 1.7), SZYBA)]
for i in range(5): obs.append(box(0.03, 0.08, 0.8, (0.8 + i * 0.2, -1.28, 1.7), STAL))
obs += [box(6.1, 2.5, 0.12, (0, 0, 2.66), BLACHA), box(6.1, 2.5, 0.12, (0, 0, 0.06), BLACHA), box(0.6, 0.6, 0.3, (2.4, 0, 0.0), BETON), box(0.6, 0.6, 0.3, (-2.4, 0, 0.0), BETON)]
zloz('kontener', obs)
# wiata ławki (niższe ligi): rama z rur, dach z poliwęglanu, drewniana ławka 5 m
obs = []
for x in (-2.5, 2.5):
    for y in (-0.7, 0.7): obs.append(cyl(0.04, 0.04, 2.3 if y > 0 else 2.0, (x, y, 1.15 if y > 0 else 1.0), STAL, 8))
obs += [box(5.3, 1.7, 0.04, (0, 0, 2.15), POLI, (math.radians(10), 0, 0)), box(5.0, 0.04, 1.5, (0, 0.75, 1.1), POLI), box(5.0, 0.4, 0.05, (0, 0.2, 0.45), DREWNO), box(5.0, 0.05, 0.35, (0, 0.42, 0.7), DREWNO)]
for x in (-2.0, 0, 2.0): obs.append(box(0.06, 0.3, 0.45, (x, 0.2, 0.22), STAL))
zloz('wiata', obs)
# budka spikera: podest na 4 nogach (2,4 m), kabina z dużym oknem, drabinka, głośnik tubowy na dachu
obs = []
for x in (-0.9, 0.9):
    for y in (-0.9, 0.9): obs.append(box(0.1, 0.1, 2.4, (x, y, 1.2), STAL))
obs += [box(2.2, 2.2, 0.12, (0, 0, 2.45), DREWNO), box(2.0, 2.0, 2.1, (0, 0, 3.55), KOLOR), box(1.7, 0.05, 0.8, (0, -1.02, 3.8), SZYBA), box(2.4, 2.4, 0.1, (0, 0, 4.65), BLACHA)]
for z in range(1, 6): obs.append(box(0.5, 0.04, 0.04, (1.25, 0.3, z * 0.42), STAL))
obs += [box(0.04, 0.04, 2.4, (1.0, 0.3, 1.2), STAL), box(0.04, 0.04, 2.4, (1.5, 0.3, 1.2), STAL), cyl(0.05, 0.25, 0.5, (0, -0.3, 5.0), BIALY, 10, (math.radians(-70), 0, 0)), box(0.05, 0.05, 0.4, (0, 0, 4.8), STAL)]
zloz('budka', obs)
# bufet: kiosk 3×2,4 z okienkiem i markizą (kolor), lada, menu
obs = [box(3.0, 2.4, 2.5, (0, 0, 1.25), TYNK), box(2.2, 0.06, 0.9, (0, -1.21, 1.55), SZYBA), box(2.4, 0.5, 0.06, (0, -1.45, 1.05), DREWNO),
       box(3.2, 1.2, 0.05, (0, -1.7, 2.35), KOLOR, (math.radians(-18), 0, 0)), box(3.3, 2.6, 0.12, (0, 0, 2.56), BLACHA), box(0.9, 0.04, 0.6, (1.0, -1.23, 2.0), BIALY)]
zloz('bufet', obs)
# grill (beczka na nóżkach) + stolik z parasolem i dwie ławki piwne
obs = [cyl(0.32, 0.32, 1.0, (0, 0, 0.85), CIEMNY, 12, (0, math.radians(90), 0))]
for x in (-0.4, 0.4): obs.append(box(0.04, 0.5, 0.6, (x, 0, 0.3), STAL))
obs += [box(0.9, 0.5, 0.05, (0, 0, 0.95), STAL), box(0.6, 0.3, 0.02, (0, 0, 1.0), CZERW)]
obs += [cyl(0.03, 0.03, 2.2, (2.2, 0, 1.1), STAL, 6), cyl(1.3, 0.05, 0.5, (2.2, 0, 2.2), KOLOR, 8), box(2.0, 0.7, 0.05, (2.2, 0, 0.75), DREWNO)]
for y in (-0.65, 0.65): obs.append(box(2.0, 0.25, 0.05, (2.2, y, 0.45), DREWNO)); obs.append(box(0.05, 0.25, 0.45, (1.4, y, 0.22), STAL)); obs.append(box(0.05, 0.25, 0.45, (3.0, y, 0.22), STAL))
zloz('grill', obs)
# tablica ręczna: rama 4×1,6 na dwóch słupach (dół 2,2 m), pole „ekran” na cyfry z blachy
obs = [box(0.12, 0.12, 3.9, (-1.8, 0.1, 1.95), STAL), box(0.12, 0.12, 3.9, (1.8, 0.1, 1.95), STAL), box(4.1, 0.1, 1.7, (0, 0.05, 3.05), CIEMNY), box(3.9, 0.02, 1.5, (0, -0.01, 3.05), EKRAN), box(4.2, 0.3, 0.08, (0, -0.05, 3.94), BLACHA)]
zloz('tablica_reczna', obs)
# tablica LED: kratownica, ekran 8×4 na dwóch nogach 5 m
obs = [box(0.4, 0.4, 9.0, (-3.2, 0.5, 4.5), STAL), box(0.4, 0.4, 9.0, (3.2, 0.5, 4.5), STAL), box(8.4, 0.5, 4.4, (0, 0.25, 7.0), CIEMNY), box(8.0, 0.03, 4.0, (0, -0.02, 7.0), EKRAN)]
for z in (1.5, 3.0, 4.5): obs.append(box(6.4, 0.15, 0.15, (0, 0.5, z), STAL))
zloz('tablica_led', obs)
# zegar stadionowy: okrągła tarcza 1,6 m, wskazówki (godz. ok. 15:00), maszt
obs = [cyl(0.85, 0.85, 0.15, (0, 0, 4.0), CIEMNY, 24, (math.radians(90), 0, 0)), cyl(0.76, 0.76, 0.16, (0, -0.01, 4.0), BIALY, 24, (math.radians(90), 0, 0))]
for k in range(12):
    a = k * math.pi / 6; obs.append(box(0.05, 0.02, 0.14, (math.sin(a) * 0.64, -0.1, 4.0 + math.cos(a) * 0.64), CIEMNY, (0, a, 0)))
obs += [box(0.06, 0.02, 0.62, (0, -0.11, 4.28), CIEMNY), box(0.42, 0.02, 0.07, (0.2, -0.11, 4.0), CIEMNY), cyl(0.07, 0.09, 3.3, (0, 0.15, 1.65), STAL, 8)]
zloz('zegar', obs)
# wieża kościoła 6×6×28 z hełmem i krzyżem (barwiona: cegła/tynk)
obs = [box(6, 6, 28, (0, 0, 14), KOLOR), box(6.4, 6.4, 0.5, (0, 0, 22), BIALY)]
for y in (-3.02, 3.02): obs.append(box(1.2, 0.05, 2.4, (0, y, 24.6), CIEMNY))
for x in (-3.02, 3.02): obs.append(box(0.05, 1.2, 2.4, (x, 0, 24.6), CIEMNY))
obs += [piramida(6.2, 9, (0, 0, 28), MIEDZ, 8), box(0.15, 0.15, 2.2, (0, 0, 38), ZLOTO), box(1.0, 0.15, 0.15, (0, 0, 38.4), ZLOTO), cyl(0.5, 0.5, 0.8, (0, 0, 37.2), ZLOTO, 10)]
zloz('wieza_kosciola', obs)
# wieża remizy OSP (do suszenia węży) 3,5×3,5×13 z syreną
obs = [box(3.5, 3.5, 13, (0, 0, 6.5), KOLOR), piramida(4.2, 2.2, (0, 0, 13), BLACHA), box(0.8, 0.05, 1.6, (0, -1.77, 10.5), CIEMNY), cyl(0.05, 0.05, 1.5, (0, 0, 15.8), STAL, 6), cyl(0.35, 0.3, 0.35, (0, 0, 16.6), CZERW, 10)]
zloz('wieza_remizy', obs)
# samochód osobowy 4,3×1,8 (lakier barwiony instancją), przód = −Y
obs = [box(1.78, 4.3, 0.7, (0, 0, 0.6), LAKIER), box(1.6, 2.2, 0.55, (0, 0.25, 1.2), LAKIER), box(1.62, 2.0, 0.42, (0, 0.25, 1.2), SZYBA)]
for x in (-0.82, 0.82):
    for y in (-1.35, 1.35): obs.append(cyl(0.33, 0.33, 0.24, (x, y, 0.33), OPONA, 10, (0, math.radians(90), 0)))
zloz('auto', obs)
# latarnia uliczna 8 m z wysięgnikiem
obs = [cyl(0.09, 0.06, 8, (0, 0, 4), BLACHA, 8), box(0.08, 1.4, 0.08, (0, -0.65, 7.9), BLACHA), box(0.3, 0.6, 0.12, (0, -1.3, 7.85), CIEMNY), box(0.24, 0.5, 0.03, (0, -1.3, 7.78), LAMPA)]
zloz('latarnia', obs)
# kapliczka przydrożna: murowany słupek z daszkiem i krzyżem
obs = [box(1.0, 1.0, 2.2, (0, 0, 1.1), TYNK), box(0.6, 0.05, 0.7, (0, -0.51, 1.6), CIEMNY), piramida(1.4, 0.8, (0, 0, 2.2), DACH), box(0.08, 0.08, 0.7, (0, 0, 3.3), STAL), box(0.4, 0.08, 0.08, (0, 0, 3.45), STAL)]
zloz('kapliczka', obs)
# wieża ciśnień: trzon i zbiornik
obs = [cyl(2.2, 1.8, 24, (0, 0, 12), KOLOR, 16), cyl(4.5, 4.5, 6, (0, 0, 26), KOLOR, 16), piramida(9.4, 2.5, (0, 0, 29), BLACHA, 16)]
zloz('wieza_cisnien', obs)
# ławka parkowa
obs = [box(1.8, 0.45, 0.06, (0, 0, 0.45), DREWNO), box(1.8, 0.06, 0.4, (0, 0.22, 0.75), DREWNO), box(0.08, 0.45, 0.45, (-0.75, 0, 0.22), CIEMNY), box(0.08, 0.45, 0.45, (0.75, 0, 0.22), CIEMNY)]
zloz('lawka_park', obs)
mesh = [o for o in bpy.data.objects if o.type == 'MESH']
for i, o in enumerate(mesh): o.location = (i * 14, 0, 0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/detale.glb', export_format='GLB', use_selection=True, export_animations=False, export_yup=True, export_draco_mesh_compression_enable=False)
print('GLB', os.path.getsize(f'{OUT}/detale.glb'))
sc = bpy.context.scene
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 28
cam.location = (len(mesh) * 7, -95, 30); cam.rotation_euler = (Vector((len(mesh) * 7, 0, 6)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
s_ = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s_.data.energy = 3; s_.rotation_euler = (0.9, 0, 0.5); sc.collection.objects.link(s_)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.6, 0.7, 0.85, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.render.resolution_x = 1200; sc.render.resolution_y = 360; sc.render.filepath = f'{OUT}/pg_detale.png'; bpy.ops.render.render(write_still=True)
