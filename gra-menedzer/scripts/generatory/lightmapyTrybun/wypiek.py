# Wzorzec „wypiekanego” światła nieba trybun: Blender Cycles, wypiek AO (okluzja nieba, odległość 400 m) na czujnikach nad rzędami.
# Trybuna = przekrój z gry (przekroje.ts) wyciągnięty na 200 m (jak trybuna boczna), od strony boiska ściana-horyzont ~10°.
# Wynik: JSON {stadion: [{u, p, cycles, gra, stara}]} — cycles znormalizowane do pierwszego rzędu bez dachu (jak w grze).
# Użycie: blender -b -P wypiek.py -- PRZEKROJE.json WYJ.json
import bpy, bmesh, json, sys

a = sys.argv[sys.argv.index('--') + 1:]; dane = json.load(open(a[0])); wynik = {}
L = 200.0


def scena_od_nowa():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 512; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('niebo'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    w.light_settings.distance = 400.0  # AO: odległość promieni
    return sc


def siatka(nazwa, quady):
    me = bpy.data.meshes.new(nazwa); bm = bmesh.new()
    for q in quady: bm.faces.new([bm.verts.new(v) for v in q])
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(nazwa, me); bpy.context.scene.collection.objects.link(ob); return ob


def przekroj_wypiek(pr, z_dachem=True):
    sc = scena_od_nowa()
    oc = pr['okluzja'] if z_dachem else pr['okluzja'][:len(pr['okluzja']) - pr['nDach']]
    quady = [[(-L / 2, o[0], o[1]), (L / 2, o[0], o[1]), (L / 2, o[2], o[3]), (-L / 2, o[2], o[3])] for o in oc if o[4] >= 1]
    quady.append([(-L / 2, -70, 0), (L / 2, -70, 0), (L / 2, -70, 12.3), (-L / 2, -70, 12.3)])  # trybuna naprzeciw: horyzont ~10°
    siatka('trybuna', quady)
    rz = pr['rzedy']; n = len(rz); s = 0.1
    cz = siatka('czujniki', [[(-s, r['u'] - s, r['y'] + 0.45), (s, r['u'] - s, r['y'] + 0.45), (s, r['u'] + s, r['y'] + 0.45), (-s, r['u'] + s, r['y'] + 0.45)] for r in rz])
    # UV: czujnik i → piksele [4i, 4i+4) obrazu 4n × 4
    me = cz.data; uv = me.uv_layers.new(name='UV')
    for i, poly in enumerate(me.polygons):
        for j, li in enumerate(poly.loop_indices):
            du, dv = [(0.1, 0.1), (0.9, 0.1), (0.9, 0.9), (0.1, 0.9)][j]
            uv.data[li].uv = ((4 * i + 0.5 + 3 * du) / (4 * n), (0.5 + 3 * dv) / 4)
    img = bpy.data.images.new('ao', 4 * n, 4, float_buffer=True)
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
    me.materials.append(mat)
    for o in sc.objects: o.select_set(o.name == 'czujniki')
    bpy.context.view_layer.objects.active = cz
    sc.render.bake.margin = 0
    bpy.ops.object.bake(type='AO')
    px = list(img.pixels); w = 4 * n
    return [sum(px[((y * w) + 4 * i + x) * 4] for x in (1, 2) for y in (1, 2)) / 4 for i in range(n)]


for nazwa, przekroje in dane.items():
    pr = przekroje[0]
    nd = pr['nDach']  # elementy dachu na końcu listy okluzji (widocznoscNieba)
    z = przekroj_wypiek(pr, True); bez = przekroj_wypiek(pr, False)
    v0 = max(1e-3, bez[0])
    wynik[nazwa] = [{'u': r['u'], 'p': r['p'], 'cycles': min(1, z[i] / v0), 'gra': r['V'], 'f_gra': r['f'], 'f_stara': r['stara']} for i, r in enumerate(pr['rzedy'])]
    print('WYPIEK', nazwa, len(pr['rzedy']), 'rzędów, dach el.:', nd)
json.dump(wynik, open(a[1], 'w'))
