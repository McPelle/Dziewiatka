// Stan gry do arkusza opaski (G41): świat z nowaGra (w Node dane gry wczytują się same; w przeglądarce wymagają ui/zapis) → JSON.
//   npx tsx scripts/opaska-kapitana/stanArkusza.ts <wyjście.json> [id ścieżki]   (ścieżka — drugi świat w innym województwie, arkusz 1:1)
import { writeFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
console.warn = () => {};
const sc = process.argv[3] ? SCIEZKI.find((x) => x.id === process.argv[3]) : undefined;
const s = sc ? nowaGra("Arkusz", sc) : nowaGra("Arkusz"); rozpocznijKariere(s, s.ligi[0].kluby[0]);
const { ligi, kluby, sezon, mojKlub } = s;
writeFileSync(process.argv[2], JSON.stringify({ ligi, kluby, sezon, mojKlub, kolejka: s.kolejka, trofeaKlubow: s.trofeaKlubow ?? {} }));
