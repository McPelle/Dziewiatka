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
  Skora: [1700, 800], Koszulka: [900, 420], Spodenki: [400, 260], Getry: [420, 260], Buty: [560, 240], Wlosy: [300, 140],
  Lajkry: [150, 80], Skarpety: [250, 150], Przedramie: [300, 140], Dlonie: [450, 180], Oczy: [200, 60], Spodnie: [420, 220],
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
    for (const k of atr) { const s_ = surowy(w.pr.attributes[k]); wzor[k] ??= s_; for (const v of uz) dane[k].push(Buffer.from(s_.wez(v)).toString("latin1")); }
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
    const idxW = idx.map((v) => rep[v]);
    razem[0] += idx.length / 3;
    for (const lod of [1, 2]) {
      const t = cel[lod - 1]; if (t == null) continue;
      const doc = Math.min(idx.length, t * 3);
      let [ix] = MeshoptSimplifier.simplify(idxW, pos, 3, doc, 0.05, NOWY ? ["Permissive"] : []);
      if (ix.length > doc * 1.3) { let [i2] = MeshoptSimplifier.simplify(idxW, pos, 3, doc, 1, NOWY ? ["Permissive", "Prune"] : []); if (i2.length < doc * 0.5) [i2] = MeshoptSimplifier.simplify(idxW, pos, 3, doc, 1, NOWY ? ["Permissive"] : []); ix = i2; } // Prune nie może zjeść części // trudna część (szwy UV, obrąbki) — bez limitu błędu, do celu
      razem[lod] += ix.length / 3; if (process.env.LOD_LOG) console.log(nm, lod, idx.length / 3, "→", ix.length / 3, "cel", t);
      wyniki.push({ lod, nm, pr, ix: Uint32Array.from(ix) });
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
