// 2.1.20 (sesja 5): poziomy szczegółu postaci 4K (słabe iPhone'y SE2/XR, Android Mali-G52 — prośba sesji 4).
// Do GLB dopisuje uproszczone poziomy (meshoptimizer — części upraszczane osobno, potem SCALANE w 2 prymitywy na poziom:
// SkoraLod z teksturą skóry i StrojLod w kolorach wierzchołków; wierzchołki z kopią wag i morfów — rzadkich, w tym samym
// kodowaniu — i atrybutem _CZESC): LOD 1 (plan średni, ~6 tys. trójkątów) i LOD 2 (plan daleki, ~3 tys.). Drobne części (rzęsy,
// rogówka, sznurówki, kołnierz korka) nie mają wersji dalekich — w dali niewidoczne. Prymityw LOD ma
// extras.lod = 1 | 2 (GLTFLoader → geometry.userData.lod); gra wybiera poziom w stworzModel (opcja lod).
//   node scripts/postac4k/lod.mjs <wej.glb> <wyj.glb>
import fs from "node:fs";
// meshoptimizer ≥ 1.0 (flagi Permissive/Prune — szwy UV i obrąbki zwijane, drobne wyspy usuwane): ścieżka z MESHOPT_JS
// (buduj.sh: pakiet z npx), inaczej pakiet projektu (0.18 — słabsze upraszczanie).
const { MeshoptSimplifier } = await import(process.env.MESHOPT_JS ?? "meshoptimizer");
const NOWY = typeof MeshoptSimplifier.simplifySloppy === "function";

const [wej, wyj] = process.argv.slice(2);
/** Docelowa liczba trójkątów części na poziomach 1 i 2 (null — część pominięta na tym poziomie). */
export const CELE = {
  Skora: [1700, 800] /* z meshoptimizer ≥ 1.0: CELE_SKORY niżej */, Koszulka: [900, 420], Spodenki: [400, 260], Getry: [420, 260], Buty: [560, 240], Wlosy: [300, 140],
  Lajkry: [null, null] /* udo pod nogawką stawia gra */, Skarpety: [250, 150], Przedramie: [260, 120], Dlonie: [400, 160], Oczy: [null, null] /* oko z mapy twarzy osoby */, Spodnie: [420, 220],
  Rogowka: [null, null], KolnierzButa: [null, null], Sznurowki: [null, null], Rzesy: [null, null], Zeby: [null, null], Jezyk: [null, null], Stopy: [null, null],
};

const b = fs.readFileSync(wej);
const jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl).toString("utf8"));
const binOff = 20 + jl, binLen = b.readUInt32LE(binOff), bin = Buffer.from(b.subarray(binOff + 8, binOff + 8 + binLen));
const czytaj = (i, Typ) => { const a = J.accessors[i], bv = J.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const st = bv.byteStride, o = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
  if (st && st !== n * C.BYTES_PER_ELEMENT) throw new Error("przeplatane atrybuty — nieobsługiwane");
  const src = new C(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * n * C.BYTES_PER_ELEMENT)); return Typ ? Typ.from(src) : src; };


/** Grupy scalania i numer części (atrybut _CZESC — gra liczy z niego kolory osoby: strój, włosy, łysina, rękaw, rękawice). */
export const GRUPY = { SkoraLod: ["Skora", "Przedramie", "Dlonie", "Lajkry"], StrojLod: ["Koszulka", "Spodenki", "Getry", "Skarpety", "Buty", "Wlosy", "Oczy", "Spodnie"] }; // Spodnie (G5.19): gra wybiera trójkąty wg osoby
export const NR_CZESCI = ["Skora", "Przedramie", "Dlonie", "Lajkry", "Koszulka", "Spodenki", "Getry", "Skarpety", "Buty", "Wlosy", "Oczy", "Spodnie"];
const ROZM = { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1, 5120: 1 }, NK = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
let dopiszOff = () => bin.length + dopisane.reduce((s, x) => s + x.length, 0);
function dopisz(dane, cel, stride) {
  const off = dopiszOff(), pad = (4 - (off % 4)) % 4; if (pad) dopisane.push(Buffer.alloc(pad));
  dopisane.push(dane); J.bufferViews.push({ buffer: 0, byteOffset: off + pad, byteLength: dane.length, ...(cel ? { target: cel } : {}), ...(stride ? { byteStride: stride } : {}) });
  return J.bufferViews.length - 1;
}
/** Surowe bajty elementu akcesora (z krokiem widoku) — kopiowane bez zmiany kodowania (kwantyzacja zostaje). */
function surowy(i) { const a = J.accessors[i], bv = J.bufferViews[a.bufferView], el = ROZM[a.componentType] * NK[a.type], st = bv.byteStride ?? el, o = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return { a, el, st, wez: (v) => bin.subarray(o + v * st, o + v * st + el) }; }
function rzadki(i) { // morf rzadki (bez bazy): mapa wierzchołek → 6 bajtów (int16×3)
  const a = J.accessors[i], m = new Map();
  if (a.componentType !== 5122) throw new Error("morf: oczekiwano int16 (KHR_mesh_quantization)");
  if (!a.sparse && a.bufferView == null) return { a, m }; // same zera
  if (!a.sparse) { const s_ = surowy(i); for (let v = 0; v < a.count; v++) { const x = s_.wez(v); if (x.readInt16LE(0) || x.readInt16LE(2) || x.readInt16LE(4)) m.set(v, x); } return { a, m }; } // gęsty
  const sI = a.sparse.indices, bvI = J.bufferViews[sI.bufferView], oI = (bvI.byteOffset ?? 0) + (sI.byteOffset ?? 0), rI = ROZM[sI.componentType];
  const bvV = J.bufferViews[a.sparse.values.bufferView], oV = (bvV.byteOffset ?? 0) + (a.sparse.values.byteOffset ?? 0), el = ROZM[a.componentType] * 3;
  for (let k = 0; k < a.sparse.count; k++) { const v = rI === 2 ? bin.readUInt16LE(oI + k * 2) : rI === 4 ? bin.readUInt32LE(oI + k * 4) : bin[oI + k]; m.set(v, bin.subarray(oV + k * el, oV + k * el + el)); }
  return { a, m };
}
function scal(lista, lod, grupa) {
  if (!lista.length) return null;
  const atr = ["POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"], nT = lista[0].pr.targets?.length ?? 0;
  const dane = Object.fromEntries(atr.map((k) => [k, []])), czesc = [], ind = [], morfy = Array.from({ length: nT }, () => []);
  let baza = 0; const wzor = {};
  for (const w of lista) {
    const uz = [...new Set(w.ix)].sort((x, y) => x - y), mapa = new Map(uz.map((v, k) => [v, baza + k]));
    for (const k of atr) { const s_ = surowy(w.pr.attributes[k]); wzor[k] ??= s_; for (const v of uz) { const q = Buffer.from(s_.wez(v)), n = w.nad?.get(v); if (n && k === "POSITION") for (let c = 0; c < 3; c++) q.writeFloatLE(n[c], c * 4); if (n?.length > 3 && k === "NORMAL") for (let c = 0; c < 3; c++) { const x = n[3 + c], t = s_.a.componentType; if (t === 5126) q.writeFloatLE(x, c * 4); else if (t === 5120) q.writeInt8(Math.round(x * 127), c); else if (t === 5122) q.writeInt16LE(Math.round(x * 32767), c * 2); } dane[k].push(q.toString("latin1")); } }
    for (let t = 0; t < nT; t++) { if (/^e_/.test(NAZWY_MORFOW[t] ?? "")) continue; /* mimika — w dali niewidoczna */ const r = rzadki(w.pr.targets[t].POSITION); for (const v of uz) { const x = r.m.get(v); if (x) morfy[t].push([mapa.get(v), x]); } }
    const nr = NR_CZESCI.indexOf(w.nm); for (const v of uz) czesc.push(nr);
    for (const v of w.ix) ind.push(mapa.get(v)); baza += uz.length;
  }
  const n = baza, pr = { attributes: {}, indices: 0, material: 0, mode: 4, extras: { lod, postac4k: 1, scalone: grupa } };
  for (const k of atr) {
    const s_ = wzor[k], st = Math.ceil(s_.el / 4) * 4, buf = Buffer.alloc(n * st);
    dane[k].forEach((x, i) => Buffer.from(x, "latin1").copy(buf, i * st));
    const acc = { bufferView: dopisz(buf, 34962, st > s_.el || k === "NORMAL" ? st : undefined), componentType: s_.a.componentType, count: n, type: s_.a.type, ...(s_.a.normalized ? { normalized: true } : {}) };
    if (k === "POSITION") { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const x = buf.readFloatLE(i * st + c * 4); mn[c] = Math.min(mn[c], x); mx[c] = Math.max(mx[c], x); } acc.min = mn; acc.max = mx; }
    J.accessors.push(acc); pr.attributes[k] = J.accessors.length - 1;
  }
  { const buf = Buffer.alloc(n * 4); czesc.forEach((x, i) => buf.writeFloatLE(x, i * 4)); J.accessors.push({ bufferView: dopisz(buf, 34962), componentType: 5126, count: n, type: "SCALAR" }); pr.attributes._CZESC = J.accessors.length - 1; }
  { const u16 = n <= 65535, arr = u16 ? Uint16Array.from(ind) : Uint32Array.from(ind); J.accessors.push({ bufferView: dopisz(Buffer.from(arr.buffer), 34963), componentType: u16 ? 5123 : 5125, count: arr.length, type: "SCALAR" }); pr.indices = J.accessors.length - 1; }
  if (nT) pr.targets = morfy.map((lst) => {
    if (!lst.length) lst = [[0, Buffer.alloc(6)]];
    lst.sort((x, y) => x[0] - y[0]);
    const bi = Buffer.alloc(lst.length * 2), bv = Buffer.alloc(lst.length * 6), mn = [0, 0, 0], mx = [0, 0, 0];
    lst.forEach(([v, x], k) => { bi.writeUInt16LE(v, k * 2); x.copy(bv, k * 6); for (let c = 0; c < 3; c++) { const q = x.readInt16LE(c * 2); mn[c] = Math.min(mn[c], q); mx[c] = Math.max(mx[c], q); } });
    J.accessors.push({ componentType: 5122, normalized: true, count: n, type: "VEC3", min: mn, max: mx, sparse: { count: lst.length, indices: { bufferView: dopisz(bi), componentType: 5123 }, values: { bufferView: dopisz(bv) } } });
    return { POSITION: J.accessors.length - 1 };
  });
  let mi = J.materials.findIndex((m) => m.name === grupa);
  if (mi < 0) { const skora = J.materials.find((m) => m.name === "Skora"); J.materials.push(grupa === "SkoraLod" ? { name: grupa, pbrMetallicRoughness: { baseColorTexture: skora?.pbrMetallicRoughness?.baseColorTexture, metallicFactor: 0, roughnessFactor: 0.6 }, extras: { postac4k: 1 } } : { name: grupa, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.75 }, extras: { postac4k: 1 } }); mi = J.materials.length - 1; }
  pr.material = mi; razemScal.push(`${grupa}@${lod}: ${n} wierzch., ${ind.length / 3} trójk.`);
  return pr;
}
/** Normalne (int8 z krokiem 4 albo float) jako float, zsumowane po sklejonych wierzchołkach. */
function normalne(i, rep) { const { a, wez } = surowy(i), N = new Float32Array(a.count * 3), rd = (x, c) => (a.componentType === 5126 ? x.readFloatLE(c * 4) : a.componentType === 5120 ? x.readInt8(c) / 127 : x.readInt16LE(c * 2) / 32767); for (let v = 0; v < a.count; v++) { const x = wez(v); for (let c = 0; c < 3; c++) N[rep[v] * 3 + c] += rd(x, c); } for (let v = 0; v < a.count; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let c = 0; c < 3; c++) N[v * 3 + c] /= l; } return N; }
/** Skóra: bez wnętrza ust (trójkąty zasłonięte od przodu przez wargi — po uproszczeniu wychodziły przed twarz jako czerwone i czarne strzępy). */
function bezUst(ix, P) {
  const w = [], t = []; const ob = (a) => Math.abs(P[a * 3]) < 0.036 && P[a * 3 + 1] > 1.625 && P[a * 3 + 1] < 1.72 && P[a * 3 + 2] > 0.04; for (let i = 0; i < ix.length; i += 3) if (ob(ix[i]) || ob(ix[i + 1]) || ob(ix[i + 2])) t.push([ix[i], ix[i + 1], ix[i + 2]]);
  const zas = (x, y, zc) => t.some(([a, b, c]) => { const ax = P[a * 3], ay = P[a * 3 + 1], bx = P[b * 3], by = P[b * 3 + 1], cx = P[c * 3], cy = P[c * 3 + 1], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) return false; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; return u > -0.02 && v > -0.02 && u + v < 1.02 && u * P[a * 3 + 2] + v * P[b * 3 + 2] + (1 - u - v) * P[c * 3 + 2] > zc + 0.0016; });
  let ile = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]]; if ((ob(a) || ob(b) || ob(c)) && zas((P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3)) { ile++; continue; } w.push(a, b, c); }
  // kieszeń policzków za kącikami ust: po wycięciu wnętrza zostaje osobną wyspą i po uproszczeniu wychodziła przez skórę trójkątem przy kąciku
  const oj = new Map(), szuk = (v) => { let r = v; while ((oj.get(r) ?? r) !== r) r = oj.get(r); let q = v; while ((oj.get(q) ?? q) !== q) { const n = oj.get(q); oj.set(q, r); q = n; } return r; }; for (let i = 0; i < w.length; i += 3) for (const k of [1, 2]) { const a = szuk(w[i]), b = szuk(w[i + k]); if (a !== b) oj.set(a, b); }
  const wys = new Map(); for (let i = 0; i < w.length; i += 3) { const r = szuk(w[i]), e = wys.get(r) ?? wys.set(r, { n: 0, w: true }).get(r); e.n++; for (let k = 0; k < 3; k++) { const v = w[i + k] * 3; if (Math.abs(P[v]) > 0.05 || P[v + 1] < 1.6 || P[v + 1] > 1.76 || P[v + 2] < 0.02) e.w = false; } }
  const w2 = []; for (let i = 0; i < w.length; i += 3) if (!wys.get(szuk(w[i])).w) w2.push(w[i], w[i + 1], w[i + 2]); else ile++;
  if (process.env.LOD_LOG) console.log("wnętrze ust: usunięte trójkąty", ile); return Uint32Array.from(w2);
}
/** Skóra upraszczana osobno: głowa z szyją (z normalnymi — nos, oczodoły, wargi zostają) i reszta; wspólny brzeg bez zmian. */
const CELE_SKORY = [[1240, 400], [560, 200]]; // głowa z szyją, reszta — limit gry: 1490 / 751 wierzchołków skóry razem z udem dobudowanym w grze (strojGladki4k.udoPodNogawka)
/** Brzegi otwarte skóry (krawędzie jednego trójkąta) w pętlach wierzchołków. */
function petle(ix) { const kr = new Map(); for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const a = ix[i + k], b = ix[i + (k + 1) % 3], kl = a < b ? a * 1e6 + b : b * 1e6 + a; kr.set(kl, kr.has(kl) ? null : [a, b]); }
  const nast = new Map(); for (const e of kr.values()) if (e) (nast.get(e[0]) ?? nast.set(e[0], []).get(e[0])).push(e[1]); const wy = []; for (const [a] of nast) while (nast.get(a)?.length) { const L = [a]; let v = nast.get(a).pop(); while (v !== a && nast.get(v)?.length) { L.push(v); v = nast.get(v).pop(); } if (v === a && L.length > 2) wy.push(L); } return wy; }
/** Usta dalszych planów: brzeg dolnej wargi wchodzi w brzeg górnej (te same wierzchołki), więc wargi nie rozchodzą się u nikogo — dotąd kształt twarzy osoby rozdzierał je i w kąciku sterczał wywinięty trójkąt,
 *  zawsze z tej samej strony (postacie na ławce miały jeden krzywy grymas). */
function zszyj(ix, P, szczeka, nad, nor) {
  let I = Array.from(ix); const uz = (L, ob) => L.every((v) => ob(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])), raport = [];
  if (process.env.LOD_LOG === "3") for (const L of petle(I)) if (uz(L, (x, y, z) => Math.abs(x) < 0.036 && y > 1.672 && y < 1.716 && z > 0.11)) console.log(L.map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2], szczeka(v)].map((q) => (q * 1e3).toFixed(1)).join(" ")).join("\n"));
  for (const L of petle(I)) { // usta
    if (!uz(L, (x, y, z) => Math.abs(x) < 0.036 && y > 1.672 && y < 1.716 && z > 0.11)) continue; const G = L.filter((v) => szczeka(v) < 0.0135), D = L.filter((v) => szczeka(v) >= 0.0135); if (!G.length || !D.length) { raport.push(`usta? ${L.length}`); continue; }
    const na = new Map(D.map((v) => [v, G.reduce((b, g) => { const q = (P[g * 3] - P[v * 3]) ** 2 * 6 + (P[g * 3 + 1] - P[v * 3 + 1]) ** 2 + (P[g * 3 + 2] - P[v * 3 + 2]) ** 2; return q < b[0] ? [q, g] : b; }, [9, -1])[1]])), W = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]].map((v) => na.get(v) ?? v); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) W.push(...t); } I = W; raport.push(`usta ${G.length}+${D.length}`); }
  for (const L of petle(I)) { // reszta szpar po zszyciu (wierzchołki górnej wargi bez pary)
    if (L.length > 24 || !uz(L, (x, y, z) => Math.abs(x) < 0.038 && y > 1.672 && y < 1.716 && z > 0.1)) continue; for (let i = 1; i + 1 < L.length; i++) I.push(L[0], L[i + 1], L[i]); raport.push(`łata ${L.length}`); }
  { // rowek między wargami i dołki w kącikach wygładzone: usta maluje mapa twarzy, a po uproszczeniu z rowka robiły się ostre zagięcia (cień jak kieł w kąciku)
    const wag = (v) => { const q = Math.hypot(P[v * 3] / 0.0315, (P[v * 3 + 1] - 1.6922) / 0.0085), t = Math.max(0, Math.min(1, (1.7 - q) / 0.9)); return P[v * 3 + 2] > 0.11 ? t * t * (3 - 2 * t) : 0; }, sas = new Map(); for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = I[i + k], b = I[i + (k + 1) % 3]; if (wag(a) > 0) (sas.get(a) ?? sas.set(a, new Set()).get(a)).add(b); if (wag(b) > 0) (sas.get(b) ?? sas.set(b, new Set()).get(b)).add(a); }
    const W = new Map([...sas.keys()].map((v) => [v, wag(v)])); for (let it = 0; it < 14; it++) { const N = new Map(); for (const [v, S] of sas) { const o = [0, 0, 0]; for (const q of S) for (let c = 0; c < 3; c++) o[c] += P[q * 3 + c] / S.size; N.set(v, o); } for (const [v, o] of N) { const t = W.get(v) * 0.5; P[v * 3] += (o[0] - P[v * 3]) * t * 0.3; P[v * 3 + 1] += (o[1] - P[v * 3 + 1]) * t * 0.3; P[v * 3 + 2] += (o[2] - P[v * 3 + 2]) * t; } } for (let it = 0; it < 14; it++) { const M = new Map(); for (const [v, S] of sas) { const o = [0, 0, 0]; for (const q of S) for (let c = 0; c < 3; c++) o[c] += nor[q * 3 + c]; const l = Math.hypot(...o) || 1; M.set(v, o.map((x) => x / l)); } for (const [v, o] of M) { const t = W.get(v) * 0.6, n = [0, 1, 2].map((c) => nor[v * 3 + c] * (1 - t) + o[c] * t), l = Math.hypot(...n) || 1; for (let c = 0; c < 3; c++) nor[v * 3 + c] = n[c] / l; } }
    for (const v of sas.keys()) nad?.set(v, [P[v * 3], P[v * 3 + 1], P[v * 3 + 2], nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]]); raport.push(`gładko ${sas.size}`); }
  if (process.env.LOD_LOG === "2") for (const L of petle(ix)) { const m = [0, 1, 2].map((c) => [Math.min(...L.map((v) => P[v * 3 + c])), Math.max(...L.map((v) => P[v * 3 + c]))].map((x) => x.toFixed(3)).join("…")); console.log("pętla", L.length, m.join(" | ")); }
  console.log("zszycie:", raport.join(", ")); return Uint32Array.from(I);
}
/** Oczodół w siatce to miseczka za gałką oczną. Dalsze plany nie mają gałek: dno i ścianki miseczki wychodzą na przód gałki, a oko (białko, tęczówka, powieki) daje mapa twarzy osoby (twarzMeczu/wypiekTwarzy). */
function zapelnijOczy(P, O) {
  const nad = new Map(); for (const zn of [1, -1]) { const m = [9, 9, 9], M = [-9, -9, -9]; for (let i = 0; i < O.length; i += 3) if (O[i] * zn > 0) for (let c = 0; c < 3; c++) { m[c] = Math.min(m[c], O[i + c]); M[c] = Math.max(M[c], O[i + c]); } const cx = (m[0] + M[0]) / 2, cy = (m[1] + M[1]) / 2, r = (M[1] - m[1]) / 2, cz = M[2] - r;
    for (let v = 0; v < P.length / 3; v++) { const x = P[v * 3] - cx, y = P[v * 3 + 1] - cy, z = P[v * 3 + 2] - cz, d2 = x * x + y * y; if (P[v * 3] * zn < 0 || d2 > r * r * 0.98 || z < -r * 2.6) continue; const zp = Math.sqrt(r * r - d2); if (z < zp * 0.985) { P[v * 3 + 2] = cz + zp * 0.985; nad.set(v, [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); } } console.log("oko", zn, "środek", [cx, cy, cz].map((q) => q.toFixed(4)).join(" "), "r", r.toFixed(4), "punktów", nad.size); }
  return nad;
}
/** Brzeg skóry uda pod nogawką ma w modelu kilkadziesiąt punktów, a gra stawia na nim słupek uda: na dalszych planach co kilkanaście stopni. */
function rzadszyBrzeg(ix, P, ile) {
  const na = new Map(); for (const L of petle(ix)) { if (!L.every((v) => P[v * 3 + 1] > 0.55 && P[v * 3 + 1] < 0.7)) continue; const cx = L.reduce((s, v) => s + P[v * 3], 0) / L.length, cz = L.reduce((s, v) => s + P[v * 3 + 2], 0) / L.length, kat = (v) => Math.atan2(P[v * 3 + 2] - cz, P[v * 3] - cx), S = L.slice().sort((a, b) => kat(a) - kat(b)), zost = []; for (let k = 0; k < ile; k++) { const c = -Math.PI + ((k + 0.5) / ile) * 2 * Math.PI; zost.push(S.reduce((b, v) => (Math.abs(kat(v) - c) < Math.abs(kat(b) - c) ? v : b), S[0])); } const zS = new Set(zost); for (const v of S) if (!zS.has(v)) na.set(v, zost.reduce((b, q) => (Math.hypot(P[q * 3] - P[v * 3], P[q * 3 + 2] - P[v * 3 + 2]) < Math.hypot(P[b * 3] - P[v * 3], P[b * 3 + 2] - P[v * 3 + 2]) ? q : b), zost[0])); }
  const W = []; for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]].map((v) => na.get(v) ?? v); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) W.push(...t); } return Uint32Array.from(W);
}
function skoraLod(idxW, P, N, lod) {
  idxW = rzadszyBrzeg(idxW, P, lod === 1 ? 18 : 12); const g = [], r = []; for (let i = 0; i < idxW.length; i += 3) { const q = [idxW[i], idxW[i + 1], idxW[i + 2]]; (q.every((v) => P[v * 3 + 1] > 1.55) ? g : r).push(...q); }
  const wg = new Set(g), blok = new Uint8Array(P.length / 3); for (const v of r) if (wg.has(v)) blok[v] = 1; // tylko wspólny pierścień szyi — brzegi ust i powiek mogą się upraszczać
  // głowa: upraszczana jest lewa połowa, prawa to jej lustro (siatka MakeHuman jest symetryczna) — osobno upraszczane strony dawały każdemu ten sam krzywy kącik ust
  const pol = []; for (let i = 0; i < g.length; i += 3) if (g[i] !== undefined && (P[g[i] * 3] + P[g[i + 1] * 3] + P[g[i + 2] * 3]) > 0) pol.push(g[i], g[i + 1], g[i + 2]); const siatka = new Map(), kl = (x, y, z) => `${x},${y},${z}`, K = 5e-4; for (const v of wg) { const k = kl(Math.round(P[v * 3] / K), Math.round(P[v * 3 + 1] / K), Math.round(P[v * 3 + 2] / K)); (siatka.get(k) ?? siatka.set(k, []).get(k)).push(v); }
  let zle = 0; const lus = new Map(), lustro = (v) => { let w = lus.get(v); if (w !== undefined) return w; const x = -P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], gx = Math.round(x / K), gy = Math.round(y / K), gz = Math.round(z / K); let b = 9; w = v; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) for (const q of siatka.get(kl(gx + a, gy + c, gz + d)) ?? []) { const e = Math.hypot(P[q * 3] - x, P[q * 3 + 1] - y, P[q * 3 + 2] - z); if (e < b) { b = e; w = q; } } if (b > 4e-4) zle++; lus.set(v, w); return w; };
  const wy = []; for (const [ix, cel, wn, pl] of [[Uint32Array.from(pol), CELE_SKORY[lod - 1][0] / 2, 0.012, true], [Uint32Array.from(r), CELE_SKORY[lod - 1][1], 0.004, false]]) { const [x] = MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, N, 3, [wn, wn, wn], blok, Math.min(ix.length, Math.round(cel) * 3), 0.08, ["Permissive"]); wy.push(...x); if (pl) for (let i = 0; i < x.length; i += 3) wy.push(lustro(x[i]), lustro(x[i + 2]), lustro(x[i + 1])); }
  if (process.env.LOD_LOG) console.log("głowa: połowa", pol.length / 3, "z", g.length / 3, "trójkątów; punkty bez pary", zle); return Uint32Array.from(wy);
}
const razemScal = []; const NAZWY_MORFOW = J.meshes[0].extras?.targetNames ?? [];
await MeshoptSimplifier.ready;
const nowe = []; let dopisane = []; let razem = [0, 0, 0]; const wyniki = [];
for (const mesh of J.meshes) {
  const dodaj = [];
  for (const pr of mesh.primitives) {
    const nm = J.materials[pr.material].name, cel = CELE[nm] ?? [null, null];
    const idx = czytaj(pr.indices, Uint32Array), pos = czytaj(pr.attributes.POSITION, Float32Array);
    // spawanie po położeniu (szwy UV i obrąbki dzielą wierzchołki — dla upraszczania to „brzegi”, których nie da się zwinąć);
    // indeksy uproszczone wskazują wierzchołek-reprezentanta (na planie średnim/dalekim szew UV w kilku trójkątach niewidoczny)
    const rep = new Uint32Array(pos.length / 3), mapa = new Map();
    for (let i = 0; i < rep.length; i++) { const k = `${pos[i * 3].toFixed(5)},${pos[i * 3 + 1].toFixed(5)},${pos[i * 3 + 2].toFixed(5)}`; const r = mapa.get(k); if (r === undefined) { mapa.set(k, i); rep[i] = i; } else rep[i] = r; }
    let idxW = idx.map((v) => rep[v]), nad = null; if (nm === "Skora") { const O = mesh.primitives.find((q) => J.materials[q.material].name === "Oczy") ?? J.meshes.flatMap((q) => q.primitives).find((q) => J.materials[q.material].name === "Oczy"); if (O) nad = zapelnijOczy(pos, czytaj(O.attributes.POSITION, Float32Array)); } const nor = nm === "Skora" && NOWY ? normalne(pr.attributes.NORMAL, rep) : null; if (nor) { const T = NAZWY_MORFOW.indexOf("e_szczeka"), r = T >= 0 ? rzadki(pr.targets[T].POSITION) : null; idxW = zszyj(bezUst(idxW, pos), pos, (v) => (r?.m.has(v) ? -r.m.get(v).readInt16LE(2) / 32767 : 0), nad, nor); }
    razem[0] += idx.length / 3;
    for (const lod of [1, 2]) {
      const t = cel[lod - 1]; if (t == null) continue;
      const doc = Math.min(idx.length, t * 3);
      let [ix] = nor ? [skoraLod(idxW, pos, nor, lod)] : MeshoptSimplifier.simplify(idxW, pos, 3, doc, 0.05, NOWY ? ["Permissive"] : []);
      if (!nor && ix.length > doc * 1.3) { let [i2] = MeshoptSimplifier.simplify(idxW, pos, 3, doc, 1, NOWY ? ["Permissive", "Prune"] : []); if (i2.length < doc * 0.5) [i2] = MeshoptSimplifier.simplify(idxW, pos, 3, doc, 1, NOWY ? ["Permissive"] : []); ix = i2; } // Prune nie może zjeść części // trudna część (szwy UV, obrąbki) — bez limitu błędu, do celu
      razem[lod] += ix.length / 3; if (process.env.LOD_LOG) console.log(nm, lod, idx.length / 3, "→", ix.length / 3, "cel", t);
      wyniki.push({ lod, nm, pr, nad, ix: Uint32Array.from(ix) });
    }
  }
  // scalenie poziomu w 2 prymitywy (2 wywołania rysowania): skóra z teksturą i strój/włosy/oczy w kolorach wierzchołków
  for (const lod of [1, 2]) for (const [grupa, czesci] of Object.entries(GRUPY)) {
    const pr = scal(wyniki.filter((w) => w.lod === lod && czesci.includes(w.nm)), lod, grupa); if (pr) dodaj.push(pr);
  }
  mesh.primitives.push(...dodaj); nowe.push(dodaj.length);
}
const nowyBin = Buffer.concat([bin, ...dopisane]); const padB = (4 - (nowyBin.length % 4)) % 4; const binF = Buffer.concat([nowyBin, Buffer.alloc(padB)]);
J.buffers[0].byteLength = binF.length;
let js = Buffer.from(JSON.stringify(J), "utf8"); const padJ = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(padJ, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + binF.length, 8);
const ch = (len, typ) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(typ, 4); return h; };
fs.writeFileSync(wyj, Buffer.concat([head, ch(js.length, 0x4e4f534a), js, ch(binF.length, 0x004e4942), binF]));
console.log(razemScal.join("; ")); console.log(`LOD: trójkąty ${razem.map((x) => Math.round(x)).join(" / ")} (0 / 1 / 2), prymitywy dopisane: ${nowe.join(",")}, rozmiar ${(fs.statSync(wyj).size / 1e6).toFixed(2)} MB`);
