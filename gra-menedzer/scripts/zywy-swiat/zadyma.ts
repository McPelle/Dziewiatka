// Tester skali zadym (src/engine/zadyma.ts): w klasach A–C / przy małej frekwencji tylko drobne incydenty,
// bez policji, armatki i „zamieszek w mieście”; na dużych stadionach pełna eskalacja możliwa.
//   npx tsx scripts/zywy-swiat/zadyma.ts
import { krokZadymy, skalaZadymy, startZadymy } from "../../src/engine/zadyma";
import type { MeczLive } from "../../src/engine/meczNaZywo";
const ZAKAZ_MALE = /policj|armatk|mieście|ulic|tyralier|gaz|krzesełk|kamien/i;
let bledy = 0; const licz: Record<string, Record<string, number>> = {};
for (const [poziom, widzowie, derby] of [[9, 114, true], [8, 60, false], [7, 350, true], [5, 900, true], [3, 4000, true], [1, 25000, true]] as [number, number, boolean][]) {
  const kl = `poziom ${poziom}, ${widzowie} widzów${derby ? ", derby" : ""}`; licz[kl] = {};
  for (let i = 0; i < 400; i++) {
    const m = { bezp: { ryzyko: 50, derby, widzowie, poziom }, min: 30, gd: 0, gg: 1, polowa: 2, dolicz: [0, 0], komentarz: [] as { tekst: string }[] } as unknown as MeczLive;
    startZadymy(m);
    for (let k = 0; k < 40 && !m.zadyma?.koniec; k++) { m.min++; const t = krokZadymy(m); if (t) m.komentarz.unshift({ min: "", typ: "kibice", tekst: t } as never); }
    const fazy = new Set<string>(); const teksty = (m.komentarz as { tekst: string }[]).map((x) => x.tekst).join(" ");
    if (/mieście|ulice/.test(teksty)) fazy.add("miasto"); if (/policj/i.test(teksty)) fazy.add("policja"); if (/armatk/.test(teksty)) fazy.add("armatka");
    for (const f of fazy) licz[kl][f] = (licz[kl][f] ?? 0) + 1;
    if (skalaZadymy(m) === "mala" && ZAKAZ_MALE.test(teksty)) { bledy++; if (bledy < 4) console.log("❌", kl, teksty.slice(0, 300)); }
    if (skalaZadymy(m) === "srednia" && /mieście|armatk/.test(teksty)) { bledy++; if (bledy < 4) console.log("❌", kl, teksty.slice(0, 300)); }
  }
}
for (const [k, v] of Object.entries(licz)) console.log(`${k.padEnd(32)} skala=${skalaZadymy({ bezp: { widzowie: Number(k.split(", ")[1].split(" ")[0]), poziom: Number(k.split(" ")[1].replace(",", "")) } } as unknown as MeczLive)} ${JSON.stringify(v)}`);
console.log(bledy ? `❌ błędy: ${bledy}` : "✅ skala zadym zgodna ze szczeblem i frekwencją");
process.exit(bledy ? 1 : 0);
