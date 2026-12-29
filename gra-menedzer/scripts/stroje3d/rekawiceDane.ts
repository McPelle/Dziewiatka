// 2.2.0 UBIÓR: 12 par z rejestru gry do arkusza (pierwsi bramkarze Ekstraklasy) → JSON dla odziezPodglad.mjs.   npx tsx scripts/stroje3d/rekawiceDane.ts <plik.json>
import fs from "node:fs";
import { nowaGra } from "../../src/engine/swiat"; import { rejestrujSwiatSprzetu } from "../../src/engine/generatorKorkow"; import { ubiorZawodnika } from "../../src/engine/generatorUbioru"; import { opcjeModeluUbioru } from "../../src/ui/ubior3d";
const s = nowaGra("Arkusz rękawic"); rejestrujSwiatSprzetu(s as never, new Date(s.sezon, 7, 15));
const L = Object.values(s.kluby).filter((k) => k.poziom === 1).slice(0, 12).map((k) => { const z = (k.zawodnicy ?? []).map((id) => s.zawodnicy[id]).find((x) => x?.poz === "BR")!; const o = opcjeModeluUbioru(ubiorZawodnika({ id: z.id, dna: z.dna, imie: z.imie, nazwisko: z.nazwisko, kraj: z.kraj, wiek: z.wiek }, { temp: 14, poziom: 1, organizator: "PZPN" }, { koszulka: "#30343c", dodatek: "#ffffff", spodenki: "#111111", getry: "#111111" }, "bramkarz")); return { dna: z.dna ?? 1, op: { rekawiczki: o.rekawiczki, rekawiceBr: o.rekawiceBr, rekawiceMarka: o.rekawiceMarka } }; });
fs.writeFileSync(process.argv[2], JSON.stringify([{ rekawice: L, kol: 6 }]));
