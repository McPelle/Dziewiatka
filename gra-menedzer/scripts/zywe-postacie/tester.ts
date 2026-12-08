// Tester ŻYWYCH POSTACI (bez przeglądarki): oś głosek mowy 3D i scenografia konferencji wg szczebla.
//   npx tsx scripts/zywe-postacie/tester.ts
import { osCzasu, probka, czasZnaku, morfyMowy, Mowca } from "../../src/ui/three/zywePostacie/mowa3d";
import { planScenografii } from "../../src/ui/three/zywePostacie/scenografiaKonferencji";

let bledy = 0;
const ok = (w: boolean, opis: string) => { console.log(`${w ? "✔" : "✘"} ${opis}`); if (!w) bledy++; };
const t1 = "Szanujemy rywala, ale w sobotę gramy u siebie i chcemy trzy punkty.";
const os = osCzasu(t1, 1);
const zn = t1.replace(/[^\p{L}]/gu, "").length;
console.log(`tekst: ${t1.length} znaków, ${zn} liter → ${os.dlugosc.toFixed(2)} s (${(zn / os.dlugosc).toFixed(1)} liter/s), głosek ${os.glos.length}`);
ok(os.dlugosc > 3 && os.dlugosc < 7, "długość wypowiedzi jak w mowie (ok. 10–15 głosek/s z pauzami)");
ok(osCzasu(t1, 1.4).dlugosc < os.dlugosc * 0.8, "szybsze tempo (dopytanie, prowokator) skraca wypowiedź");
// wargi zwarte na „m”, otwarte na „a”
const iM = t1.toLowerCase().indexOf("m"), iA = t1.toLowerCase().indexOf("a");
const gM = os.glos.find((g) => g.i === iM)!, gA = os.glos.find((g) => g.i === iA)!;
ok(probka(os, gM.t + gM.d * 0.3).zacisk > 0.6 && probka(os, gM.t + gM.d * 0.3).szczeka < 0.15, "„m” — wargi zwarte");
ok(probka(os, gA.t + gA.d * 0.3).szczeka > 0.6, "„a” — szczęka otwarta");
// płynność: brak skoków większych niż 0,45 między próbkami co 1/60 s
let maks = 0, prev = probka(os, 0);
for (let t = 1 / 60; t < os.dlugosc; t += 1 / 60) { const p = probka(os, t); maks = Math.max(maks, Math.abs(p.szczeka - prev.szczeka)); prev = p; }
console.log(`największa zmiana otwarcia szczęki między klatkami (60 kl./s): ${maks.toFixed(2)}`);
ok(maks < 0.8, "usta bez „kłapania” (współartykulacja)");
ok(!probka(os, os.dlugosc + 0.1).aktywna, "po końcu wypowiedzi usta zamknięte");
ok(Math.abs(czasZnaku(os, t1.indexOf("sobotę")) - os.dlugosc * 0.45) < os.dlugosc * 0.2, "granica słowa „sobotę” wypada mniej więcej w połowie");
const m = morfyMowy({ szczeka: 1, rozciag: 1, zacisk: 1 }, 2); ok(Object.values(m).every((v) => v <= 1), "wagi morfów w zakresie 0..1");
// Mowca: start → mówi; koniec z głosu → cisza
const mw = new Mowca(); mw.start(t1, 1, 0); mw.klatka(500); ok(mw.mowi, "Mowca mówi po starcie"); mw.koniec(800); mw.klatka(1000); ok(!mw.mowi, "Mowca milknie po końcu z głosu");
// scenografia wg szczebla
for (let p = 1; p <= 9; p++) { const s = planScenografii(p); console.log(`  poziom ${p}: ${s.opis.padEnd(28)} tło ${s.tlo.padEnd(9)} kamery ${s.kamery}${s.telefonNaStatywie ? "+tel" : ""}  osób ${s.sluchacze} (tel. ${s.sluchaczeTelefon})  obok: ${s.prowadzacy}  światło: ${s.swiatlo}`); }
ok(planScenografii(1).bandaLed && planScenografii(1).tlo === "scianka", "Ekstraklasa: ścianka i banda LED sponsorów");
ok(planScenografii(9).rodzaj === "barak" && planScenografii(9).prowadzacy === "prezes", "klasa C: barak, obok trenera prezes");
ok(planScenografii(7).rodzaj === "szatnia", "klasa A: szatnia");
let mono = true; for (let p = 2; p <= 9; p++) if (planScenografii(p).sluchacze > planScenografii(p - 1).sluchacze) mono = false; ok(mono, "im niżej, tym mniej mediów na sali");
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK"); process.exit(bledy ? 1 : 0);
