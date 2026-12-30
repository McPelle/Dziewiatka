# Darń boiska z prawdziwych źdźbeł (grafika 4K, etap 2): model kępek trawy w Blenderze (bpy jako moduł Pythona, Cycles) widziany z góry,
# kafel powtarzalny na krawędziach. Własna geometria — bez zdjęć i cudzych plików. Wynik (scripts/generatory/murawa_pakuj.py → murawaDane.ts):
#   a.png  (RGB): R — jasność źdźbła (bez światła), G — zeschnięcie, B — wysokość w darni (0 gleba, 1 czubki)
#   n.png  (RGB): normalne źdźbeł w układzie kafla (OpenGL), pochylenie po kosiarce w stronę +Y kafla (shader obraca kafel w co drugim pasie)
#   ao.png (L):   zasłonięcie nieba między źdźbłami
# Użycie: python -I scripts/generatory/murawa_blender.py <katalog wyjściowy> [bok px] [źdźbeł na m²] [ziarno] [mapy: a,n,ao]
import sys, os, math
import numpy as np
import bpy

WY = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; GEST = float(sys.argv[3]) if len(sys.argv) > 3 else 78000; ZIARNO = int(sys.argv[4]) if len(sys.argv) > 4 else 7; MAPY = sys.argv[5].split(",") if len(sys.argv) > 5 else ["a", "n", "ao"]
BOK = 1.15  # m — kafel w shaderze (murawa.ts: uv1 = p / 1,15)
r = np.random.default_rng(ZIARNO)

# ——— źdźbła: kępki (pędy) po 2–4 liście, liść z rowkiem pośrodku, łuk ku kierunkowi koszenia, czubek ucięty kosiarką albo ostry ———
n_b = int(math.sqrt(GEST * BOK * BOK / 3)); n_kep = n_b * n_b  # kępki równo (siatka z przesunięciem) — bez gołych placków
gx, gy = np.meshgrid(np.arange(n_b), np.arange(n_b)); kx = (gx.reshape(-1) + r.uniform(-0.35, 1.35, n_kep)) / n_b * BOK % BOK; ky = (gy.reshape(-1) + r.uniform(-0.35, 1.35, n_kep)) / n_b * BOK % BOK
ile = r.integers(2, 5, n_kep); ix = np.repeat(np.arange(n_kep), ile); n = len(ix)
x0 = kx[ix] + r.normal(0, 0.0025, n); y0 = ky[ix] + r.normal(0, 0.0025, n)
los_kep = r.normal(0, 1, n_kep)
kier = np.where(r.random(n) < 0.72, r.normal(math.pi / 2, 0.62, n), r.uniform(-math.pi, math.pi, n))  # większość położona przez wał kosiarki
wys = np.clip(r.normal(0.025, 0.0055, n), 0.009, 0.041)          # wysokość czubka [m] (koszenie 25–28 mm)
poch = np.clip(r.normal(0.98, 0.3, n), 0.2, 1.5)               # odchylenie od pionu u czubka [rad]
szer = np.clip(r.normal(0.0029, 0.0007, n), 0.0014, 0.0048)       # szerokość liścia [m]
skret = r.normal(0, 0.5, n)                                       # skręt płaszczyzny liścia
ucie = r.random(n) < 0.62                                          # czubek ucięty
jas = np.clip(0.5 + 0.085 * los_kep[ix] + r.normal(0, 0.085, n), 0.12, 0.92)
suche = np.where(r.random(n) < 0.055, r.uniform(0.55, 1.0, n), np.clip(r.gamma(1.1, 0.055, n), 0, 0.4))
W = 5; t = np.linspace(0, 1, W)
# oś liścia: łuk — kąt od pionu rośnie z długością
dl = wys / np.maximum(0.55, np.cos(poch * 0.55)) * 1.15
P = np.zeros((n, W, 3)); s = np.zeros(n); z = np.zeros(n)
kat_t = poch[:, None] * t[None, :] ** 0.8
for k in range(1, W):
    a = (kat_t[:, k] + kat_t[:, k - 1]) / 2; d = dl / (W - 1); s = s + np.sin(a) * d; z = z + np.cos(a) * d; P[:, k, 0] = s; P[:, k, 2] = z
ck, sk = np.cos(kier), np.sin(kier)
os_x = x0[:, None] + P[:, :, 0] * ck[:, None]; os_y = y0[:, None] + P[:, :, 0] * sk[:, None]; os_z = P[:, :, 2] + 0.0005
profil = np.where(ucie[:, None], np.array([0.75, 1.0, 1.0, 0.92, 0.62])[None, :], np.array([0.75, 1.0, 0.92, 0.62, 0.05])[None, :])
sb = skret[:, None] * (0.4 + 0.6 * t[None, :]); bx, by, bz = -sk[:, None] * np.cos(sb), ck[:, None] * np.cos(sb), np.sin(sb)
pol = 0.5 * szer[:, None] * profil
V = np.zeros((n, W, 3, 3))
for j, zn in enumerate((-1.0, 0.0, 1.0)):
    V[:, :, j, 0] = os_x + bx * pol * zn; V[:, :, j, 1] = os_y + by * pol * zn; V[:, :, j, 2] = os_z + bz * pol * zn - (0.22 * pol if zn == 0.0 else 0.0)  # rowek nerwu
V[:, :, :, 2] = np.maximum(V[:, :, :, 2], 0.0004)
# barwy: nasada jaśniejsza i żółtawa, nerw jaśniejszy, brzeg cięcia zasycha
J = np.repeat((jas[:, None] * (0.86 + 0.24 * t[None, :]))[:, :, None], 3, 2); J[:, :, 1] *= 1.09
G = np.repeat((suche[:, None] * (0.75 + 0.25 * t[None, :]))[:, :, None], 3, 2); G[ucie, -1, :] = np.maximum(G[ucie, -1, :], r.uniform(0.15, 0.6, (int(ucie.sum()), 1))); G[:, 0, :] = np.maximum(G[:, 0, :], 0.28)
B = np.clip(V[:, :, :, 2] / 0.036, 0, 1)
# zawijanie kafla: kopie źdźbeł przy krawędziach
kop = [(0, 0)] + [(a, b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a, b) != (0, 0)]
MAR = 0.06; VV, AA = [], []
for a, b in kop:
    m = (x0 + a * BOK > -MAR) & (x0 + a * BOK < BOK + MAR) & (y0 + b * BOK > -MAR) & (y0 + b * BOK < BOK + MAR)
    if not m.any(): continue
    v = V[m].copy(); v[..., 0] += a * BOK; v[..., 1] += b * BOK; VV.append(v); AA.append(np.stack([J[m], G[m], B[m]], -1))
VV = np.concatenate(VV); AA = np.concatenate(AA); m = len(VV); print("źdźbeł", n, "z kopiami", m)
baza = (np.arange(m) * W * 3)[:, None, None, None]
c = np.array([[[k * 3 + j, k * 3 + j + 1, (k + 1) * 3 + j + 1, (k + 1) * 3 + j] for j in range(2)] for k in range(W - 1)])
F = (baza + c[None]).reshape(-1, 4)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
me = bpy.data.meshes.new("darn"); me.vertices.add(m * W * 3); me.vertices.foreach_set("co", VV.reshape(-1).astype(np.float32))
me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.reshape(-1).astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
at = me.attributes.new("dane", "FLOAT_COLOR", "POINT"); at.data.foreach_set("color", np.concatenate([AA.reshape(-1, 3), np.ones((m * W * 3, 1))], 1).reshape(-1).astype(np.float32)); me.update(calc_edges=True)
ob = bpy.data.objects.new("darn", me); sc.collection.objects.link(ob)
# podłoże: ziemia i ściółka (ciemne, wysokość 0)
gm = bpy.data.meshes.new("ziemia"); q = 3 * BOK; gm.from_pydata([(-q, -q, 0), (q, -q, 0), (q, q, 0), (-q, q, 0)], [], [(0, 1, 2, 3)]); ga = gm.attributes.new("dane", "FLOAT_COLOR", "POINT"); ga.data.foreach_set("color", np.tile([0.3, 0.45, 0.0, 1.0], 4).astype(np.float32)); go = bpy.data.objects.new("ziemia", gm); sc.collection.objects.link(go)
kam = bpy.data.cameras.new("k"); kam.type = "ORTHO"; kam.ortho_scale = BOK; ko = bpy.data.objects.new("k", kam); ko.location = (BOK / 2, BOK / 2, 1.0); sc.collection.objects.link(ko); sc.camera = ko
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.cycles.pixel_filter_type = "BLACKMAN_HARRIS"; sc.cycles.filter_width = 1.2
sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.resolution_percentage = 100; sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("WATKI", "3"))
sc.view_settings.view_transform = "Raw"; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"; sc.render.image_settings.color_depth = "16"; sc.render.dither_intensity = 0

def material(rodzaj):
    mt = bpy.data.materials.new(rodzaj); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); wy = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(em.outputs[0], wy.inputs[0])
    if rodzaj == "a": z = nt.nodes.new("ShaderNodeAttribute"); z.attribute_name = "dane"; nt.links.new(z.outputs["Color"], em.inputs["Color"])
    elif rodzaj == "n":
        z = nt.nodes.new("ShaderNodeNewGeometry"); a = nt.nodes.new("ShaderNodeVectorMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = (0.5, 0.5, 0.5); a.inputs[2].default_value = (0.5, 0.5, 0.5); nt.links.new(z.outputs["Normal"], a.inputs[0]); nt.links.new(a.outputs[0], em.inputs["Color"])
    else: z = nt.nodes.new("ShaderNodeAmbientOcclusion"); z.samples = 8; z.inputs["Distance"].default_value = 0.03; nt.links.new(z.outputs["AO"], em.inputs["Color"])
    return mt
for rodzaj, probki in (("a", 24), ("n", 24), ("ao", 32)):
    if rodzaj not in MAPY: continue
    mt = material(rodzaj)
    for o in (ob, go): o.data.materials.clear(); o.data.materials.append(mt)
    sc.cycles.samples = probki; sc.render.filepath = os.path.join(WY, rodzaj + ".png"); bpy.ops.render.render(write_still=True); print("zapisano", sc.render.filepath, flush=True)
