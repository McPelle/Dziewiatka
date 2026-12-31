# Korki postaci 4K → pliki gry: siatki (zasoby/korkiDane.ts) i mapy (normalna + okluzja, maski) dziesięciu cholewek: pięć brył (kategoria linii) × wiązanie
# (z przodu / bez / z boku); podeszwy FG/SG/AG/MG/TF/IC wspólne z korektą szerokości do bryły. Projekt: korki_model.py. Użycie:
# python -I korki_pakuj.py <stroj.npz> <katalog png> [bok px]. stroj.npz: siatki stroju i stóp modelu gry (siatki_modelu.py) — obrys kostki dla kołnierza.
import sys, os, json, base64, io, numpy as np, bpy
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import korki_model as K
WE, KAT = sys.argv[1:3]; R = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; os.makedirs(KAT, exist_ok=True); TU = os.path.dirname(os.path.abspath(__file__)); DX, DZ = .2165, -.057
NZ = lambda b, w: b if w == "przod" else f"{b}-{w}"
def siatka(n, m, zamk=False): i = np.arange(n * m).reshape(n, m); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); return np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
# ——— niska siatka cholewki
from scipy.ndimage import gaussian_filter
fk = np.linspace(0, 1, 720); fu = np.linspace(0, 1, 721)
def probka(A, k, u):
    a = np.stack([[np.interp(k, fk, A[:, j, q]) for q in range(A.shape[2])] for j in range(A.shape[1])], 1) # (q, j, len k)
    return np.stack([[np.interp(u, fu, a[q, :, i]) for q in range(A.shape[2])] for i in range(len(k))], 0).transpose(0, 2, 1)
def gladka_forma(h, bok): return gaussian_filter(h, bok / 105, mode=("nearest", "wrap")) # część rzeźby, którą niesie siatka
def skroc(P, N):
    """krótszy nosek (K.skroc) na siatce i normalnych"""
    P, N = P.copy(), N.copy(); w = P[..., 2] >= .2; P[..., 2] = K.skroc(P[..., 2]); N[..., 2] = np.where(w, N[..., 2] / .90, N[..., 2]); return P, N / (np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12)
def cholewka():
    F = K.Cholewka(720, 721); hF = gladka_forma(K.rzezba(F)[0], 720); FP = K.pod_rantem(F.P + F.N * (hF * 1e-3)[..., None], F.N); P = probka(FP, K.K_NISKA, K.U_NISKA); N = probka(K.normalne(FP), K.K_NISKA, K.U_NISKA); N /= np.linalg.norm(N, axis=2, keepdims=True); n0, m0 = P.shape[:2]
    wp = (1 - K.sm(.13, .22, np.abs(K.U_NISKA - .5)))[None, :, None] * .5
    for _ in range(14): P[-8:-1] = (1 - wp) * P[-8:-1] + wp * .5 * (P[-9:-2] + P[-7:]) # tylko przód: rzędy przy kołnierzu w równych odstępach (z przodu leżą co 1 mm i po wypukłości obszycia zachodziły na siebie — dziurki)
    BR = K.brzeg(P, N)
    Q = np.concatenate([P, BR]); UV = np.stack(np.broadcast_arrays(K.U_NISKA[None, :], np.concatenate([K.K_NISKA * K.V_RANT, K.V_BRZEG])[:, None]), -1); NB = K.normalne(Q); NN = np.concatenate([N, NB[n0:]]); NN[n0 - 1] = N[-1] * .6 + NB[n0 - 1] * .4
    czub = P[0].mean(0) + np.array([0, 0, .0004]); QP = np.concatenate([Q.reshape(-1, 3), czub[None]]); QN = np.concatenate([NN.reshape(-1, 3), [[0, 0, 1.0]]]); QN /= np.linalg.norm(QN, axis=1, keepdims=True); QU = np.concatenate([UV.reshape(-1, 2), [[.5, 0]]])
    QI = np.concatenate([siatka(len(Q), m0), np.array([[len(QP) - 1, j + 1, j] for j in range(m0 - 1)])]); a, b, c = QP[QI[:, 0]], QP[QI[:, 1]], QP[QI[:, 2]]; zl = (np.cross(b - a, c - a) * (QN[QI[:, 0]] + QN[QI[:, 1]] + QN[QI[:, 2]])).sum(1) < 0; ns = (len(Q) - 1) * (m0 - 1) * 2 # jeden kierunek dla całej siatki (większość) i osobno dla szczytu: odwracanie pojedynczych trójkątów wg normalnych robiło dziurki
    for w in (slice(0, ns), slice(ns, None)): QI[w] = QI[w][:, ::-1] if zl[w].mean() > .5 else QI[w]
    return QP, QN, QI, QU, P[-1]
K.ustaw("kontrola"); D = K.powierzchnia(np.linspace(0, 1, 260), 260); POD = {r: K.podeszwa(D, r, 66) for r in ("FG", "SG", "AG", "MG", "TF", "IC")}; [print("podeszwa", r, len(p), len(i) + len(j)) for r, (p, i, j) in POD.items()]
SZER = {}; [(K.ustaw(b), SZER.__setitem__(b, K.szerokosci(K.powierzchnia(np.linspace(0, 1, 260), 260)))) for b in K.BRYLY]
def gladkie(P, I, prog=None):
    n = np.zeros_like(P); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); [np.add.at(n, I[:, q], f) for q in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
# ——— dzianinowy kołnierz (krój ze skarpetą): od wnętrza brzegu buta po kostkę, wg obrysu nogi modelu
d = np.load(WE); S = np.concatenate([d["Stopy_P"], d["Skarpety_P"]]); S = S[(S[:, 0] > 0) & (S[:, 1] > .05) & (S[:, 1] < .19)] - np.array([DX, 0, DZ]); H = 40; kat = np.linspace(-np.pi, np.pi, H + 1)[:-1]; os_ = lambda y: np.array([.0015, .0745 - .10 * (y - .09)])
def obrysnogi(y):
    c = os_(y); w = np.abs(S[:, 1] - y) < .011; q = S[w][:, [0, 2]] - c; a = np.arctan2(q[:, 0], q[:, 1]); r = np.hypot(q[:, 0], q[:, 1]); o = np.array([r[np.abs((a - k + np.pi) % (2 * np.pi) - np.pi) < .24].max() if (np.abs((a - k + np.pi) % (2 * np.pi) - np.pi) < .24).any() else np.nan for k in kat]); g = ~np.isnan(o); return np.interp(np.arange(H), np.arange(H)[g], o[g], period=H)
WYS = {"szybkosc": .1310, "kontrola": .1450, "sila": .1380, "komfort": .1340, "klasyka": .1330} # górny brzeg dzianiny — równy, lekko niższy z tyłu
SKARP = {"d": .0065, "f": .0170, "fb": .0040, "w0": .046, "w1": .088} # linia cięcia brzegu buta pod dzianiną: odległość od brzegu z boku i z tyłu, dodatek z przodu (nad oczkami język zastępuje dzianina), zasięg przodu w u
def kolnierz(bryla):
    # dzianina wyrasta z cholewki: zaczyna się pod linią cięcia (gra ucina tam obszyty brzeg i czubek języka — korki4k.ksztaltButa), równo z powierzchnią, i idzie po nodze — bez rantu i szczeliny
    e = K.Cholewka(200, 161); m = e.P.shape[1]; c_ = np.concatenate([np.zeros((1, m)), np.cumsum(np.linalg.norm(np.diff(e.P, axis=0), axis=2), 0)]); c_ = c_[-1:] - c_; D_ = SKARP["d"] + SKARP["fb" if K.STAN["w"] == "bez" else "f"] * (1 - K.sm(SKARP["w0"], SKARP["w1"], np.abs(np.linspace(0, 1, m) - .5)))
    def pas(od, wy):
        i = np.array([np.interp(-(D_[j] + od), -c_[:, j], np.arange(len(c_))) for j in range(m)]); a_ = np.minimum(i.astype(int), len(c_) - 2); t = (i - a_)[:, None]; J = np.arange(m); b = (e.P[a_, J] + e.N[a_, J] * wy) * (1 - t) + (e.P[a_ + 1, J] + e.N[a_ + 1, J] * wy) * t
        kk = np.arctan2(b[:, 0] - .0015, b[:, 2] - .0745); o_ = np.argsort(kk); return np.interp(kat, kk[o_], np.hypot(b[o_, 0] - .0015, b[o_, 2] - .0745), period=2 * np.pi), np.interp(kat, kk[o_], b[o_, 1], period=2 * np.pi)
    (rA, yA), (rB, yB), (rC, yC) = pas(.0055, .0001), pas(.0025, .0008), pas(-.0005, .0012); yC = np.minimum(yC, .109); ytop = WYS[bryla] + .0050 * np.cos(kat); rz = []; c0 = np.array([.0015, .0745]); sr = lambda y, w: np.array([os_(v) for v in y]) * (1 - w[:, None]) + c0 * w[:, None]
    for q in range(9):
        if q < 3: r, y = ((rA, yA), (rB, yB), (rC, yC))[q]; w = np.ones(H)
        else: t = (q - 2) / 6; y = yC + (ytop - yC) * t; w = np.full(H, max(0, 1 - t / .5) ** 1.3); r = (np.array([obrysnogi(float(v))[i] for i, v in enumerate(y)]) + .0040) * (1 - w) + rC * w
        c = sr(y, w); rz.append(np.stack([c[:, 0] + np.sin(kat) * r, y, c[:, 1] + np.cos(kat) * r], 1))
    for dr, dy in ((.0004, .0016), (-.0014, .0022), (-.0030, .0004)): g = rz[8].copy(); c = np.array([os_(v) for v in g[:, 1]]); v = g[:, [0, 2]] - c; r = np.linalg.norm(v, axis=1, keepdims=True); v = v / r * (r + dr); rz.append(np.stack([c[:, 0] + v[:, 0], g[:, 1] + dy, c[:, 1] + v[:, 1]], 1))
    KP = np.array(rz); w_ = np.array([.25, .5, .25]); KP[4:9] = sum(w_[q] * KP[np.clip(np.arange(4, 9) + q - 1, 0, 8)] for q in range(3)); KP[3:] = sum(w_[q] * np.roll(KP[3:], q - 1, 1) for q in range(3)); KP = np.concatenate([KP, KP[:, :1]], 1); KU = np.stack(np.broadcast_arrays(np.linspace(0, 1, H + 1)[None], np.linspace(0, 1, len(KP))[:, None]), -1); KI = siatka(len(KP), H + 1); KPp = KP.reshape(-1, 3); KN = gladkie(KPp, KI); KN = KN.reshape(KP.shape); s0 = KN[:, 0] + KN[:, -1]; KN[:, 0] = KN[:, -1] = s0 / np.linalg.norm(s0, axis=1, keepdims=True)
    if (KN[4, :, 0] * (KP[4, :, 0] - .0015)).sum() < 0: KI = KI[:, ::-1]; KN = -KN
    return KPp, KN.reshape(-1, 3), KI, KU.reshape(-1, 2)
# ——— okluzja (Cycles, układ UV cholewki)
def okluzja(sznur, SZ=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    def ob(n, P, I, U=None):
        m = bpy.data.meshes.new(n); m.from_pydata(P.tolist(), [], I.tolist());
        if U is not None: uv = m.uv_layers.new(name="uv"); uv.data.foreach_set("uv", np.stack([U[I.reshape(-1), 0], U[I.reshape(-1), 1]], 1).reshape(-1).astype(np.float32))
        m.polygons.foreach_set("use_smooth", np.ones(len(I), bool)); m.update(); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
    G = K.Cholewka(180, 181); G.P = G.P + G.N * (gladka_forma(K.rzezba(G)[0], 180) * 1e-3)[..., None]; G.N = K.normalne(G.P); Gp = np.concatenate([G.P, K.brzeg(G.P, G.N)]); gu = np.stack(np.broadcast_arrays(np.linspace(0, 1, 181)[None], np.concatenate([G.k * K.V_RANT, K.V_BRZEG])[:, None]), -1).reshape(-1, 2); gi = siatka(len(Gp), 181); gp = Gp.reshape(-1, 3); gn = np.concatenate([G.N, K.normalne(Gp)[180:]]).reshape(-1, 3); a, b, c = gp[gi[:, 0]], gp[gi[:, 1]], gp[gi[:, 2]]; z = (np.cross(b - a, c - a) * gn[gi[:, 0]]).sum(1) < 0; gi[z] = gi[z][:, ::-1]
    o = ob("but", gp, gi, gu); ob("pod", *POD["FG"][:2])
    if sznur: ob("szn", SZ[0], SZ[1])
    mt = bpy.data.materials.new("ao"); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); wy = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(em.outputs[0], wy.inputs[0]); a1 = nt.nodes.new("ShaderNodeAmbientOcclusion"); a1.samples = 12; a1.inputs["Distance"].default_value = .022; nt.links.new(a1.outputs["AO"], em.inputs["Color"])
    B = 512; im = bpy.data.images.new("ao", B, B, float_buffer=True); im.colorspace_settings.name = "Non-Color"; ti = nt.nodes.new("ShaderNodeTexImage"); ti.image = im; nt.nodes.active = ti; o.data.materials.append(mt)
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.render.threads_mode = "FIXED"; sc.render.threads = 3; sc.render.bake.margin = 6; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type="EMIT"); a = np.array(im.pixels[:], np.float32).reshape(B, B, 4)[..., 0]
    a = gaussian_filter(a, .8, mode=("nearest", "wrap")); return np.asarray(Image.fromarray(a).resize((R, R), Image.BICUBIC))
# ——— mapy cholewki bieżącej bryły
nv = int(round(R * K.V_RANT))
def mapa(nz, AO):
    C = K.Cholewka(nv, R); du = np.gradient(C.P, axis=1); dv = np.gradient(C.P, axis=0); lu, lv = np.linalg.norm(du, axis=2) + 1e-9, np.linalg.norm(dv, axis=2) + 1e-9
    h, na, tk, ni = K.rzezba(C); hd = h - gladka_forma(h, R); wkl = np.clip((h - gaussian_filter(h, R / 170)) / 1.6, -1, 1); hd = hd * 1e-3; hu, hv = np.gradient(hd, axis=1) / np.maximum(lu, 4e-5), np.gradient(hd, axis=0) / np.maximum(lv, 4e-5); hu, hv = np.clip(hu, -1.6, 1.6), np.clip(hv, -1.6, 1.6); w = 1 / np.sqrt(1 + hu ** 2 + hv ** 2)
    ao = np.clip(AO[:nv] * (1 + .55 * np.minimum(wkl, 0) + .12 * np.maximum(wkl, 0)), 0, 1)
    nm = np.stack([.5 - .5 * hu * w, .5 - .5 * hv * w, ao], -1); ma = np.stack([na, tk, ni], -1); dol = R - nv # zawinięty brzeg: gładka podszewka
    pr = np.arange(dol) / max(1, dol - 1); lin = np.stack([np.full((dol, R), .5) + .10 * np.sin(np.arange(R) * 2 * np.pi / (R / 170))[None], np.full((dol, R), .5) + .10 * np.sin(np.arange(dol) * 2 * np.pi / 6)[:, None], np.repeat((1 - .55 * np.clip((pr - .35) / .5, 0, 1))[:, None], R, 1)], -1); mb = np.stack([np.zeros((dol, R)), np.ones((dol, R)), np.zeros((dol, R))], -1)
    Image.fromarray((np.clip(np.concatenate([nm, lin]), 0, 1) * 255 + .5).astype(np.uint8)).save(f"{KAT}/but-{nz}-n.png"); Image.fromarray((np.clip(np.concatenate([ma, mb]), 0, 1) * 255 + .5).astype(np.uint8)).save(f"{KAT}/but-{nz}-m.png"); print("mapa", nz, "AO", ao.mean().round(3), flush=True)
# ——— dane siatek (but lewy w układzie modelu; prawy — odbicie w grze)
def b64(a): return base64.b64encode(a.tobytes()).decode()
from scipy.spatial import cKDTree
def lewa(n): q = d[n + "_P"]; j = np.nonzero(q[:, 0] > 0)[0]; return cKDTree(q[j]), j
BL = {n: lewa(n) for n in ("Buty", "Skarpety")}
def paczka(P, N, I, U=None, wz="Buty"): X = P + np.array([DX, 0, DZ]); t, j = BL[wz]; nb = j[t.query(X)[1]]; o = {"b": b64(nb.astype("<u2")), "n": len(P), "p": b64(np.round(X / 1e-5).astype("<i2") if np.abs(X).max() < .327 else None), "o": b64(np.round(N * 127).astype(np.int8)), "i": b64(I.astype("<u2"))}; o.update({"u": b64(np.round(np.clip(U, 0, 1) * 65535).astype("<u2"))} if U is not None else {}); return o
def ksztalt(P, N): X = P + np.array([DX, 0, DZ]); return {"p": b64(np.round(X / 1e-5).astype("<i2")), "o": b64(np.round(N * 127).astype(np.int8))} # ta sama topologia, wagi i UV co wzorzec — tylko położenia i normalne
wyn = {"modele": {}, "sznurowki": {}, "kolnierze": {}, "podeszwy": {}, "szer": {b: [[round(float(v), 4) for v in SZER[b][:, q]] for q in (0, 1)] for b in K.BRYLY}}; brz = []; BEZMAP = "--bez-map" in sys.argv
for b, w in K.MODELE:
    K.ustaw(b, w); QP, QN, QI, QU, pb = cholewka(); nz = NZ(b, w); q = skroc(QP, QN)
    if "wzor" not in wyn: wyn["wzor"] = {"cholewka": paczka(*q, QI, QU)}; print("cholewka", len(QP), "wierzchołków", len(QI), "trójkątów")
    wyn["modele"][nz] = ksztalt(*q); SZ = None
    if w != "bez":
        SZ = K.sznurowki(K.Cholewka(240, 241), 7); q = skroc(SZ[0], gladkie(SZ[0], SZ[1])); wyn["sznurowki"][nz] = ksztalt(*q)
        if "sznurowki" not in wyn["wzor"]: wyn["wzor"]["sznurowki"] = paczka(*q, SZ[1], np.stack([SZ[2][:, 0], SZ[2][:, 1] % 1.0], 1))
    if w in ("przod", "bez"):
        q = kolnierz(b); wyn["kolnierze"][nz] = ksztalt(q[0], q[1])
        if "kolnierz" not in wyn["wzor"]: wyn["wzor"]["kolnierz"] = paczka(*q, "Skarpety")
    z = np.linspace(0, .142, 24); pol = lambda s_: np.interp(z, *(lambda q: (q[np.argsort(q[:, 2]), 2], q[np.argsort(q[:, 2]), 1]))(pb[(pb[:, 0] * s_) >= -.004])); brz.append(np.minimum(pol(1), pol(-1)))
    if not BEZMAP: mapa(nz, okluzja(SZ is not None, SZ))
wyn["skarpeta"] = {**SKARP, "kol": int(len(K.U_NISKA)), "rz": int(len(K.K_NISKA))}
wyn["brzeg"] = [round(float(v), 4) for v in np.min(brz, 0)]
for r, (p, i, j) in POD.items():
    if r != "FG": continue # wagi i morfy: jedna podeszwa wzorcowa; prawdziwe podeszwy składa gra z danych modelu (podeszwy4k.ts)
    os0 = lambda c: np.stack([0 * c[:, 0], np.full(len(c), .012), c[:, 2]], 1); i = K.orientuj(p, i, lambda c: np.stack([0 * c[:, 0], np.full(len(c), .010), np.clip(c[:, 2], .03, .27)], 1)) # płyta na zewnątrz
    n = gladkie(p, np.concatenate([i, j]) if len(j) else i); p, n = skroc(p, n); wyn["podeszwy"][r] = {**paczka(p, n, np.concatenate([i, j]) if len(j) else i), "kolki": int(len(i) * 3)}
open(os.path.join(KAT, "korki.json"), "w").write(json.dumps(wyn)); NAG = "// Wygenerowane przez scripts/postac4k/korki_pakuj.py (projekt buta: korki_model.py) — nie edytować ręcznie.\n"
ZAS = os.path.join(TU, "..", "..", "src", "ui", "three", "zasoby"); open(os.path.join(ZAS, "korkiDane.ts"), "w").write(NAG + "/** but lewy w układzie modelu (µm×10, int16), prawy — odbicie: b — najbliższy wierzchołek dawnej siatki (morfy sylwetki, wagi dzianiny) */\nexport interface CzescKorka { n: number; b: string; p: string; o: string; i: string; u?: string; kolki?: number }\n/** kształt części o topologii wzorca: same położenia i normalne */\nexport interface KsztaltKorka { p: string; o: string }\nexport const KORKI_4K: { wzor: { cholewka: CzescKorka; sznurowki: CzescKorka; kolnierz: CzescKorka }; modele: Record<string, KsztaltKorka>; sznurowki: Record<string, KsztaltKorka>; kolnierze: Record<string, KsztaltKorka>; podeszwy: Record<string, CzescKorka>; /** połowa szerokości rantu wzdłuż buta (bok zewnętrzny, wewnętrzny) */ szer: Record<string, number[][]>; brzeg: number[]; skarpeta: { d: number; f: number; fb: number; w0: number; w1: number; kol: number; rz: number } } = " + json.dumps(wyn) + ";\n"); print("siatki", round(len(json.dumps(wyn)) / 1024), "kB; brzeg", wyn["brzeg"][::4])
if BEZMAP: sys.exit()
def webp(sc, bok, q): b = io.BytesIO(); Image.open(sc).resize((bok, bok), Image.LANCZOS).save(b, "WEBP", quality=q, method=6); return b.getvalue()
NAZWY = [NZ(*m) for m in K.MODELE]; md = {f"{nz}-{t}": "data:image/webp;base64," + base64.b64encode(webp(f"{KAT}/but-{nz}-{t}.png", 512 if t == "n" else 256, 72 if t == "n" else 70)).decode() for nz in NAZWY for t in "nm"}
open(os.path.join(ZAS, "korkiMapyDane.ts"), "w").write(NAG + "/** mapy cholewek z paczki (512 px normalna + okluzja, 256 px maski); pełne — public3d/tekstury/korki */\nexport const KORKI_MAPY: Record<string, string> = " + json.dumps(md) + ";\n"); PUB = os.path.join(TU, "..", "..", "public3d", "tekstury", "korki"); os.makedirs(PUB, exist_ok=True)
for nz in NAZWY:
    for t in "nm": open(f"{PUB}/but-{nz}-{t}.webp", "wb").write(webp(f"{KAT}/but-{nz}-{t}.png", min(R, 1024), 90 if t == "n" else 84))
print("mapy w paczce", round(sum(map(len, md.values())) / 1024), "kB")
