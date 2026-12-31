# Okluzja otoczenia głowy postaci 4K wypalona w Blenderze (bpy, Cycles) w układzie UV modelu → ao.npy dla skora_twarzy.py: drobna (fałdy, usta,
# skrzydełka nosa, małżowina) i szeroka (oczodół, pod brodą, szyja). Użycie: python -I ao_glowy.py <uklad skora.npz> <ao.npy> [bok px]
# skora.npz: P, N, T, I (siatka „Skora”), PO, IO (gałki oczne) — zapisuje go siatki_modelu.py.
import sys, numpy as np, bpy
WE, WY = sys.argv[1:3]; B = int(sys.argv[3]) if len(sys.argv) > 3 else 1024; d = np.load(WE)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def siatka(n, P, I, T=None):
    m = bpy.data.meshes.new(n); m.from_pydata(P.tolist(), [], I.tolist()); 
    if T is not None: uv = m.uv_layers.new(name="uv"); uv.data.foreach_set("uv", np.stack([T[I.reshape(-1), 0], 1 - T[I.reshape(-1), 1]], 1).reshape(-1).astype(np.float32))
    m.polygons.foreach_set("use_smooth", np.ones(len(I), bool)); m.update(); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
sk = siatka("skora", d["P"], d["I"], d["T"]); ok = siatka("oczy", d["PO"], d["IO"])
mt = bpy.data.materials.new("ao"); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); wy = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(em.outputs[0], wy.inputs[0])
a1 = nt.nodes.new("ShaderNodeAmbientOcclusion"); a1.samples = 8; a1.inputs["Distance"].default_value = 0.012; a2 = nt.nodes.new("ShaderNodeAmbientOcclusion"); a2.samples = 8; a2.inputs["Distance"].default_value = 0.09
c = nt.nodes.new("ShaderNodeCombineColor"); nt.links.new(a1.outputs["AO"], c.inputs[0]); nt.links.new(a2.outputs["AO"], c.inputs[1]); nt.links.new(c.outputs[0], em.inputs["Color"])
im = bpy.data.images.new("ao", B, B, float_buffer=True); im.colorspace_settings.name = "Non-Color"; ti = nt.nodes.new("ShaderNodeTexImage"); ti.image = im; nt.nodes.active = ti; sk.data.materials.append(mt)
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.threads_mode = "FIXED"; sc.render.threads = 2; sc.render.bake.margin = 8
bpy.context.view_layer.objects.active = sk; sk.select_set(True); bpy.ops.object.bake(type="EMIT")
a = np.array(im.pixels[:], np.float32).reshape(B, B, 4)[::-1]; np.save(WY, np.stack([a[..., 0], a[..., 1]], -1)); print("AO drobna", a[..., 0].mean(), "szeroka", a[..., 1].mean())
