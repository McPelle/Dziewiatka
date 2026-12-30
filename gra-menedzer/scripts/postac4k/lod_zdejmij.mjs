// Zdejmuje z GLB postaci dawne poziomy szczegółu (prymitywy z extras.lod i ich dane na końcu bufora), żeby zbudować je od nowa:
//   node scripts/postac4k/lod_zdejmij.mjs <wej.glb | modelPilkarza.ts> <wyj.glb>   →   lod.mjs   →   osadz.mjs
import fs from "node:fs";
const [wej, wyj] = process.argv.slice(2);
let b = fs.readFileSync(wej); if (wej.endsWith(".ts")) b = Buffer.from(b.toString("utf8").split('"').reduce((a, x) => (x.length > a.length ? x : a), ""), "base64");
const jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl).toString("utf8")), off = 20 + jl, bin = b.subarray(off + 8, off + 8 + b.readUInt32LE(off));
const akc = (p) => [p.indices, ...Object.values(p.attributes), ...(p.targets ?? []).flatMap((t) => Object.values(t))], stare = new Set(), nowe = new Set();
for (const m of J.meshes) for (const p of m.primitives) for (const a of akc(p)) (p.extras?.lod ? nowe : stare).add(a);
for (const x of [...(J.animations ?? []).flatMap((a) => a.samplers.flatMap((s) => [s.input, s.output])), ...(J.skins ?? []).map((s) => s.inverseBindMatrices)]) stare.add(x);
const a0 = Math.min(...[...nowe].filter((x) => !stare.has(x))), aMax = Math.max(...stare); if (!(a0 > aMax)) throw new Error(`dane poziomów nie leżą na końcu (${a0} ≤ ${aMax})`);
const widoki = (i) => { const a = J.accessors[i]; return [a.bufferView, a.sparse?.indices.bufferView, a.sparse?.values.bufferView].filter((x) => x != null); }, vS = new Set([...stare].flatMap(widoki)); for (const im of J.images ?? []) if (im.bufferView != null) vS.add(im.bufferView);
const v0 = Math.max(...vS) + 1, kon = Math.max(...J.bufferViews.slice(0, v0).map((v) => (v.byteOffset ?? 0) + v.byteLength)); for (const v of J.bufferViews.slice(v0)) if ((v.byteOffset ?? 0) < kon) throw new Error("widok poziomu przed końcem danych modelu");
for (const m of J.meshes) m.primitives = m.primitives.filter((p) => !p.extras?.lod); J.accessors.length = a0; J.bufferViews.length = v0; const nb = Buffer.concat([bin.subarray(0, kon), Buffer.alloc((4 - (kon % 4)) % 4)]); J.buffers[0].byteLength = nb.length;
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]); const h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + nb.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(nb.length, 0); h2.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(wyj, Buffer.concat([h, js, h2, nb])); console.log(`bez poziomów: ${(fs.statSync(wyj).size / 1e6).toFixed(2)} MB, akcesorów ${J.accessors.length}, widoków ${J.bufferViews.length}`);
