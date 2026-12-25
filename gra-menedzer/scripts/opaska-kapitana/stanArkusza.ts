// Stan gry do arkusza opaski (G41): świat z nowaGra (w Node dane gry wczytują się same; w przeglądarce wymagają ui/zapis) → JSON.
//   npx tsx scripts/opaska-kapitana/stanArkusza.ts <wyjście.json>
import { writeFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
console.warn = () => {};
const s = nowaGra("Arkusz"); rozpocznijKariere(s, s.ligi[0].kluby[0]);
const { ligi, kluby, sezon, mojKlub } = s;
writeFileSync(process.argv[2], JSON.stringify({ ligi, kluby, sezon, mojKlub, kolejka: s.kolejka, trofeaKlubow: s.trofeaKlubow ?? {} }));
