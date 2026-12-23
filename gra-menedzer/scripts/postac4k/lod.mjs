// 2.1.20 (sesja 5): poziomy szczegółu postaci 4K (słabe iPhone'y SE2/XR, Android Mali-G52 — prośba sesji 4).
// Do GLB dopisuje dla każdej części uproszczone indeksy trójkątów (meshoptimizer — te same wierzchołki, morfy, wagi i szkielet,
// tylko nowy bufor indeksów): LOD 1 (plan średni, ~6 tys. trójkątów) i LOD 2 (plan daleki, ~3 tys.). Drobne części (rzęsy,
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
  Lajkry: [150, 80], Skarpety: [250, 150], Przedramie: [300, 140], Dlonie: [450, 180], Oczy: [200, 60],
  Rogowka: [null, null], KolnierzButa: [null, null], Sznurowki: [null, null], Rzesy: [null, null],
};

const b = fs.readFileSync(wej);
const jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl).toString("utf8"));
const binOff = 20 + jl, binLen = b.readUInt32LE(binOff), bin = Buffer.from(b.subarray(binOff + 8, binOff + 8 + binLen));
const czytaj = (i, Typ) => { const a = J.accessors[i], bv = J.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const st = bv.byteStride, o = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
  if (st && st !== n * C.BYTES_PER_ELEMENT) throw new Error("przeplatane atrybuty — nieobsługiwane");
  const src = new C(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * n * C.BYTES_PER_ELEMENT)); return Typ ? Typ.from(src) : src; };

await MeshoptSimplifier.ready;
const nowe = []; let dopisane = []; let razem = [0, 0, 0];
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
      const u16 = pos.length / 3 <= 65535, arr = u16 ? Uint16Array.from(ix) : Uint32Array.from(ix);
      const off = bin.length + dopisane.reduce((s, x) => s + x.length, 0), pad = (4 - (off % 4)) % 4;
      if (pad) dopisane.push(Buffer.alloc(pad));
      const bufOff = off + pad, dane = Buffer.from(arr.buffer);
      dopisane.push(dane);
      J.bufferViews.push({ buffer: 0, byteOffset: bufOff, byteLength: dane.length, target: 34963 });
      J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: u16 ? 5123 : 5125, count: arr.length, type: "SCALAR" });
      const npr = JSON.parse(JSON.stringify(pr)); npr.indices = J.accessors.length - 1; npr.extras = { ...(pr.extras ?? {}), lod };
      dodaj.push(npr);
    }
  }
  mesh.primitives.push(...dodaj); nowe.push(dodaj.length);
}
const nowyBin = Buffer.concat([bin, ...dopisane]); const padB = (4 - (nowyBin.length % 4)) % 4; const binF = Buffer.concat([nowyBin, Buffer.alloc(padB)]);
J.buffers[0].byteLength = binF.length;
let js = Buffer.from(JSON.stringify(J), "utf8"); const padJ = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(padJ, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + binF.length, 8);
const ch = (len, typ) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(typ, 4); return h; };
fs.writeFileSync(wyj, Buffer.concat([head, ch(js.length, 0x4e4f534a), js, ch(binF.length, 0x004e4942), binF]));
console.log(`LOD: trójkąty ${razem.map((x) => Math.round(x)).join(" / ")} (0 / 1 / 2), prymitywy dopisane: ${nowe.join(",")}, rozmiar ${(fs.statSync(wyj).size / 1e6).toFixed(2)} MB`);
