// PNG → KTX2 (Basis UASTC + mipmapy) dla tekstur plikowych gry (public3d/tekstury). Koder: ktx2-encoder (MIT, Basis Universal Apache-2.0), dekoder PNG: pngjs
// (MIT) — narzędzia budowania poza paczką gry, instalowane w dowolnym katalogu roboczym:
//   mkdir /tmp/ktx && cd /tmp/ktx && npm i ktx2-encoder@0.6.0 pngjs@7
//   node scripts/generatory/tekstury_ktx2.mjs <katalog z node_modules> <katalog wyjściowy> [--rdo] plik.png[:srgb|:normalna] …
// Gra czyta KTX2 przez ui/jakosc4k/ktx2.ts (ASTC / BC7 / ETC2 wg karty); obok leży zapas WebP.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const [narz, wyj, ...reszta] = process.argv.slice(2), rq = createRequire(path.join(path.resolve(narz), "x.js"));
const KP = path.join(path.resolve(narz), "node_modules/ktx2-encoder"), wej = JSON.parse(fs.readFileSync(path.join(KP, "package.json"), "utf8")).exports["."], wezel = [wej.node, wej.import, wej.default, wej].map((x) => (x && typeof x === "object" ? x.import ?? x.default : x)).find((x) => typeof x === "string"); // pakiet tylko ESM
const { encodeToKTX2 } = await import(pathToFileURL(path.join(KP, wezel)).href), { PNG } = rq("pngjs"); fs.mkdirSync(wyj, { recursive: true });
const dekoder = async (b) => { const p = PNG.sync.read(Buffer.from(b)); return { data: new Uint8Array(p.data), width: p.width, height: p.height }; };
for (const z of reszta.filter((x) => !x.startsWith("--"))) { const [plik, typ] = z.split(":"), t = Date.now();
  const w = await encodeToKTX2(new Uint8Array(fs.readFileSync(plik)), { isUASTC: true, generateMipmap: true, isNormalMap: typ === "normalna", isPerceptual: typ === "srgb", isSetKTX2SRGBTransferFunc: typ === "srgb", needSupercompression: true, uastcLDRQuality: 1, enableRDO: process.argv.includes("--rdo"), imageDecoder: dekoder });
  const n = path.join(wyj, path.basename(plik).replace(/\.png$/, ".ktx2")); fs.writeFileSync(n, w); console.log(path.basename(n), (w.length / 1048576).toFixed(2), "MB", Date.now() - t, "ms"); }
