// Test błędu zgłoszonego przez gracza: zawodnik z najwyższą oceną w roli X (np. 135% w roli box-to-box) ma dostać
// tę rolę od asystenta AUTO, o ile pozwala na to układ całej drużyny (limity ról, jeden rozgrywający itd.).
//   npx tsx scripts/asystent-auto/rola.ts [--ziarno 7] [--kluby 40]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { planAsystenta } from "../../src/engine/generatorTaktyki";
import { ROLE_POZYCJI, dopasowanieRoli } from "../../src/data/role";
import { detale, IDX } from "../../src/engine/umiejetnosci";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ZIARNO = Number(opt("ziarno", "7")), ILE = Number(opt("kluby", "40"));
console.warn = () => {};
const bledy: string[] = [];
let sprawdzone = 0;

/** Ustawia umiejętności kluczowe roli tak, by dopasowanie wyniosło ~1,35 (135%), a pozostałe role POM spadły. */
function zrobSpecjaliste(z: Zawodnik, kod: string) {
  const a = detale(z); const r = ROLE_POZYCJI[z.poz].find((x) => x.kod === kod)!;
  for (const inna of ROLE_POZYCJI[z.poz]) if (inna.kod !== kod) for (const k of inna.klucze) if (!r.klucze.includes(k)) a[IDX[k]] = Math.max(1, z.umiej - 6);
  for (const k of r.klucze) a[IDX[k]] = Math.min(99, z.umiej + 5.25);
  return dopasowanieRoli(z, r);
}

ustawZiarno(ZIARNO);
const sc = SCIEZKI[0];
const s: StanGry = nowaGra("Test roli", sc);
let pierwszy = true;
for (let n = 0; n < ILE; n++) {
  const liga = s.ligi[n % Math.min(s.ligi.length, 9)]; const klubId = liga.kluby[(n * 7) % liga.kluby.length];
  if (!klubId) continue;
  if (pierwszy) { rozpocznijKariere(s, klubId); pierwszy = false; } else s.mojKlub = klubId;
  s.niedostepni = {};
  for (const [formacja, slotSzukany] of [["4-2-3-1", "DP"], ["4-3-3", "SP"], ["4-4-2", "SP"], ["4-1-4-1", "SP"]] as const) {
    s.taktyka = { formacja, nastawienie: "zrownowazone", sklad: [], auto: true, asystent: { zakres: "wszystko" } };
    // najlepszy pomocnik klubu = specjalista box-to-box (135%)
    const pom = s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "POM" && !z.kontuzja && !z.zawieszenie).sort((a, b) => b.umiej - a.umiej)[0];
    if (!pom) continue;
    const kopia = pom.at; const kop2 = new Float64Array(detale(pom));
    const fit = zrobSpecjaliste(pom, "box2box");
    const plan = planAsystenta(s, { formacja });
    const m = plan.xi.find((x) => x.id === pom.id);
    sprawdzone++;
    if (!m) bledy.push(`${s.kluby[klubId].nazwa} ${formacja}: specjalista box-to-box (${Math.round(fit * 100)}%) poza XI`);
    else if (m.rola !== "box2box") bledy.push(`${s.kluby[klubId].nazwa} ${formacja}: ${pom.nazwisko} ma ${Math.round(fit * 100)}% w roli box-to-box, a dostał „${m.rola}” (${Math.round(dopasowanieRoli(pom, ROLE_POZYCJI.POM.find((r) => r.kod === m.rola)!) * 100)}%) na ${m.slot} (szukany slot ${slotSzukany})`);
    detale(pom).set(kop2); pom.at = kopia;
  }
}
console.log(`Sprawdzono ${sprawdzone} przypadków (ziarno ${ZIARNO}).`);
if (bledy.length) { console.log(`BŁĘDY (${bledy.length}):\n${bledy.slice(0, 20).join("\n")}`); process.exit(1); }
console.log("OK — specjalista zawsze dostaje swoją najlepszą rolę.");
