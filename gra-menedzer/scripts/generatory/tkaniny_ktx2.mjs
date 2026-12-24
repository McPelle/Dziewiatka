// KTX2 (Basis UASTC + mipmapy, liniowe — mapy danych) dla tkanin 1024 px z public3d/tekstury/tkaniny/*.png — 2.1.18.
// Koder: ktx2-encoder (MIT, Basis Universal Apache-2.0), dekoder PNG: pngjs (MIT) — narzędzia budowania, nie w paczce gry:
//   npm i --no-save ktx2-encoder@0.6.0 pngjs@7 && node scripts/generatory/tkaniny_ktx2.mjs
// Wynik obok PNG/WebP (*.ktx2). Gra czyta KTX2 przez ui/jakosc4k/ktx2.ts (ASTC/BC7/ETC wg GPU), zapas: WebP.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeToKTX2 } from "ktx2-encoder";
import { PNG } from "pngjs";

const KAT = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "../../public3d/tekstury/tkaniny");
const dekoder = async (buf) => { const p = PNG.sync.read(Buffer.from(buf)); return { data: new Uint8Array(p.data), width: p.width, height: p.height }; };
for (const f of readdirSync(KAT).filter((x) => x.endsWith(".png"))) {
  const wyj = await encodeToKTX2(new Uint8Array(readFileSync(join(KAT, f))), { isUASTC: true, generateMipmap: true, isNormalMap: f.includes("-n-"), isPerceptual: false,
    isSetKTX2SRGBTransferFunc: false, needSupercompression: true, uastcLDRQuality: 2, enableRDO: true, imageDecoder: dekoder });
  writeFileSync(join(KAT, f.replace(/\.png$/, ".ktx2")), wyj); console.log(f, "→ ktx2", wyj.length);
}
