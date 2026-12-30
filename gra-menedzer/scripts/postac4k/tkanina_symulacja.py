# Fałdy stroju postaci 4K (grafika 4K, etap 5): symulacja tkaniny w Blenderze (bpy, modyfikator Cloth) — koszulka i spodenki z modelu gry, zagęszczone,
# o kilka procent większe od ciała, opadają pod grawitacją na kolizji (ta sama siatka cofnięta do środka). Wynik: położenia siatki gęstej w spoczynku.
# Użycie: python -I tkanina_symulacja.py <stroj.npz> <wynik.npz> koszulka|spodenki [klatki] [powiększenie]
# stroj.npz — części modelu (P, N, T, I; klucze Koszulka_P …), zapisuje je siatki_modelu.py.
import sys, numpy as np, bpy, bmesh, time
WE, WY, CO = sys.argv[1:4]; KL = int(sys.argv[4]) if len(sys.argv) > 4 else 60; POW = float(sys.argv[5]) if len(sys.argv) > 5 else 0.07; d = np.load(WE); t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, 0, -9.81)
def spaw(P, I):  # sklejone szwy UV
    k = np.round(P * 1e4).astype(np.int64); u, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); Q = np.zeros((len(u), 3)); n = np.zeros(len(u)); np.add.at(Q, inv, P); np.add.at(n, inv, 1); Q /= n[:, None]; J = inv[I]; return Q, J[(J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])], inv
def obiekt(n, P, I):  # układ gry: Y w górę → Blender: Z w górę
    m = bpy.data.meshes.new(n); m.from_pydata(np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).tolist(), [], I.tolist()); m.update(); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
def normalne(P, I):
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, I[:, k], f)
    return N / np.maximum(1e-9, np.linalg.norm(N, axis=1, keepdims=True))
def wczytaj(c): P, I, inv = spaw(d[c + "_P"], d[c + "_I"]); return P, I
CZ = {"koszulka": "Koszulka", "spodenki": "Spodenki"}[CO]; P, I = wczytaj(CZ); N = normalne(P, I)
if (N * d[CZ + "_N"][np.unique(np.round(d[CZ + "_P"] * 1e4).astype(np.int64), axis=0, return_index=True)[1]]).sum(1).mean() < 0: N = -N
# kolizja: ciało = strój cofnięty do środka (tułów pod koszulką nie istnieje w modelu gry) + sąsiednie części
kol = [(P - N * 0.0055, I)]; 
for c, w in (([("Spodnie", 0.002), ("Przedramie", 0.0)] if CO == "koszulka" else [("Skora", 0.0), ("Lajkry", 0.0)])): q, i = wczytaj(c); kol.append((q - normalne(q, i) * w, i))
for k, (q, i) in enumerate(kol):
    o = obiekt(f"cialo{k}", q, i); m = o.modifiers.new("kol", "COLLISION"); o.collision.thickness_outer = 0.0025; o.collision.thickness_inner = 0.01; o.collision.cloth_friction = 8.0
o = obiekt("tkanina", P + N * 0.0015, I); bpy.context.view_layer.objects.active = o; o.select_set(True)
s = o.modifiers.new("gest", "SUBSURF"); s.levels = 2; s.subdivision_type = "CATMULL_CLARK"; bpy.ops.object.modifier_apply(modifier="gest")
me = o.data; n = len(me.vertices); V0 = np.zeros(n * 3); me.vertices.foreach_get("co", V0); V0 = V0.reshape(-1, 3); y = V0[:, 2]
grp = o.vertex_groups.new(name="pin")
# przypięcie: koszulka — kołnierz i szew barków (słabo), spodenki — pas
if CO == "koszulka": r = np.hypot(V0[:, 0] / 0.105, (V0[:, 1] + 0.02) / 0.10); w = np.clip((y - 1.52) / 0.05, 0, 1) * np.clip((1.45 - r) / 0.35, 0, 1)
else: w = np.clip((y - 0.985) / 0.03, 0, 1)
# brzegi (dół, rękawy, nogawki): szew obszycia trzyma linię — słabe przypięcie, żeby tkanina się nie zwijała
bm = bmesh.new(); bm.from_mesh(me); br = np.zeros(n, bool)
for e in bm.edges:
    if e.is_boundary: br[e.verts[0].index] = br[e.verts[1].index] = True
from mathutils import kdtree
kd = kdtree.KDTree(int(br.sum())); [kd.insert(V0[i], int(i)) for i in np.nonzero(br)[0]]; kd.balance(); od = np.array([kd.find(v)[2] for v in V0]); w = np.maximum(w, 0.45 * np.clip(1 - od / 0.022, 0, 1)); bm.free()
for i in np.nonzero(w > 0.01)[0]: grp.add([int(i)], float(w[i]), "REPLACE")
c = o.modifiers.new("cloth", "CLOTH"); u = c.settings; u.quality = 7; u.mass = 0.12; u.air_damping = 1.0; u.tension_stiffness = 18; u.compression_stiffness = 6; u.shear_stiffness = 4; u.bending_stiffness = 0.35; u.tension_damping = 5; u.compression_damping = 5; u.shear_damping = 5; u.bending_damping = 0.4
u.shrink_min = -POW; u.vertex_group_mass = "pin"; u.pin_stiffness = 1.0; k = c.collision_settings; k.use_collision = True; k.collision_quality = 3; k.distance_min = 0.0018; k.use_self_collision = False
c.point_cache.frame_start = 1; c.point_cache.frame_end = KL; sc.frame_start, sc.frame_end = 1, KL
dg = bpy.context.evaluated_depsgraph_get()
for f in range(1, KL + 1):
    sc.frame_set(f)
    if f % 10 == 0: print("klatka", f, round(time.time() - t0, 1), "s", flush=True)
ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); mm = ev.to_mesh(); V1 = np.zeros(n * 3); mm.vertices.foreach_get("co", V1); V1 = V1.reshape(-1, 3); mm.calc_loop_triangles(); Tt = np.zeros(len(mm.loop_triangles) * 3, np.int32); mm.loop_triangles.foreach_get("vertices", Tt)
z = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); np.savez_compressed(WY, V0=z(V0), V1=z(V1), I=Tt.reshape(-1, 3)); r = np.linalg.norm(V1 - V0, axis=1); print("wierzchołków", n, "przesunięcie śr./maks. [mm]", round(r.mean() * 1000, 1), round(r.max() * 1000, 1), "czas", round(time.time() - t0, 1))
