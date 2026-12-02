# Arkusze podglądu (Workbench): dla klipu 8 klatek z boku + 8 z przodu, ciało przesuwane o przemieszczenie z planu kroków
# (stopa w podporze musi stać w miejscu na siatce murawy — ślizg widać od razu), siatka co 25 cm, linia murawy.
import bpy, os, math
import numpy as np
from mathutils import Vector


def _scena():
    sc = bpy.context.scene
    for o in list(sc.objects):
        if o.type in ('CAMERA', 'LIGHT') or o.name.startswith('_pg_'): bpy.data.objects.remove(o)
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.show_shadows = True; sc.display.shading.show_cavity = True
    for m in bpy.data.materials:
        m.diffuse_color = {"Koszulka": (0.75, 0.08, 0.1, 1), "Spodenki": (0.95, 0.95, 0.95, 1), "Getry": (0.75, 0.08, 0.1, 1), "Buty": (0.03, 0.03, 0.03, 1)}.get(m.name, (0.85, 0.68, 0.55, 1))
    # murawa w kratkę 25 cm
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=48, y_subdivisions=48, size=12, location=(0, 0, -0.009))
    g = bpy.context.active_object; g.name = '_pg_murawa'
    mat = bpy.data.materials.new('_pg_mur'); mat.diffuse_color = (0.25, 0.55, 0.25, 1); g.data.materials.append(mat)
    bpy.ops.object.modifier_add(type='WIREFRAME'); g.modifiers[-1].thickness = 0.008
    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -0.0095)); p = bpy.context.active_object; p.name = '_pg_tlo'
    m2 = bpy.data.materials.new('_pg_tlo'); m2.diffuse_color = (0.55, 0.75, 0.55, 1); p.data.materials.append(m2)
    sc.render.resolution_x = 220; sc.render.resolution_y = 300; sc.render.film_transparent = False
    cam = bpy.data.objects.new('_pg_cam', bpy.data.cameras.new('_pg_cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
    return sc, cam


def arkusze(arm, wyniki, lista, katalog):
    os.makedirs(katalog, exist_ok=True)
    sc, cam = _scena()
    for t in arm.animation_data.nla_tracks: t.mute = True
    for nazwa in lista:
        w = wyniki[nazwa]; k = w['obj']; a = bpy.data.actions.get(nazwa)
        if a is None: continue
        arm.animation_data.action = a
        if hasattr(a, 'slots') and len(a.slots) and getattr(arm.animation_data, 'action_slot', None) is None: arm.animation_data.action_slot = a.slots[0]
        n = len(w['klatki']); ile = 8
        ramki = [round(i * (n - 1) / (ile - 1)) for i in range(ile)]
        plan = getattr(k, 'p', None)
        wiersze = []
        for widok in ('bok', 'przod'):
            obrazy = []
            for fr in ramki:
                sc.frame_set(fr)
                off = plan.S(fr / 30.0) if plan is not None else Vector()
                arm.location = off
                srodek = Vector((off.x, off.y, 0.85))
                cam.location = srodek + (Vector((3.6, 0.0, 0.25)) if widok == 'bok' else Vector((0.6, -3.6, 0.25)))
                if widok == 'bok' and plan is not None:  # kamera z boku nieruchoma w obrębie cyklu (widać czy stopa stoi)
                    cam.location.y = 0.0 + (plan.S(ramki[-1] / 30.0).y * 0.5)
                    srodek = Vector((off.x, cam.location.y, 0.85))
                d = srodek - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
                if widok == 'bok' and plan is not None: cam.data.lens = 50 * min(1.0, 2.2 / max(2.2, abs(plan.S(ramki[-1] / 30.0).y) + 1.2))
                else: cam.data.lens = 50
                sc.render.filepath = os.path.join(katalog, '_tmp.png'); bpy.ops.render.render(write_still=True)
                img = bpy.data.images.load(sc.render.filepath); px = np.array(img.pixels[:]).reshape(img.size[1], img.size[0], 4)
                obrazy.append(px.copy()); bpy.data.images.remove(img)
            wiersze.append(np.concatenate(obrazy, axis=1))
        arm.location = (0, 0, 0)
        ark = np.concatenate(wiersze[::-1], axis=0)  # (y w górę w pikselach Blendera)
        h, wd = ark.shape[:2]
        im = bpy.data.images.new('_ark', wd, h, alpha=True); im.pixels = ark.ravel().tolist()
        im.filepath_raw = os.path.join(katalog, nazwa.replace('@', '_') + '.png'); im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
        print('PODGLAD', nazwa)
    if os.path.exists(os.path.join(katalog, '_tmp.png')): os.remove(os.path.join(katalog, '_tmp.png'))
    arm.animation_data.action = None
