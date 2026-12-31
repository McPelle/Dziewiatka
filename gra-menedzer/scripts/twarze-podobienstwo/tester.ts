// Twarze na podobieństwo — tester: ile realnych osób dostało poszczególne cechy (ogółem i wg grupy), czy hak w generatorze
// twarzy działa (cecha z danych ma pierwszeństwo, reszta z DNA bez zmian), czy osoby bez danych są nietknięte
// (ten sam wygląd i klucz portretu = pamięć podręczna portretów zachowana) oraz koszt czasu.
//   npx tsx scripts/twarze-podobienstwo/tester.ts [--szczegoly]
import fs from "node:fs";
import { CECHY_REALNYCH, ustawCechyRealne, type CechyRealne } from "../../src/data/cechyRealnych";
import { kluczPortretu, normNazwy, parametryTwarzy, type OsobaTwarzy, twarzWzoru } from "../../src/ui/three/twarzParametry";
import { osobyRealne } from "./eksport_osob";

const SZCZ = process.argv.includes("--szczegoly");
const osoby = osobyRealne();
const CECHY: (keyof CechyRealne)[] = ["bmi", "pochodzenie", "wlosy", "lysy", "dlugosc", "fryzura", "zarost", "oczy", "okulary", "tatuaze", "skora"];
const NAZWY: Record<string, string> = { bmi: "wzrost+waga (BMI)", pochodzenie: "pochodzenie (karnacja)", wlosy: "kolor włosów", lysy: "łysienie", dlugosc: "długość włosów",
  fryzura: "fryzura (dredy/afro/kok)", zarost: "broda / wąsy", oczy: "kolor oczu", okulary: "okulary", tatuaze: "tatuaże na rękach", skora: "karnacja wprost" };

let bledy = 0;
const blad = (t: string) => { bledy++; console.log("  ✗ " + t); };

// ——— 1. pokrycie ———
const grupy = new Map<string, { n: number; z: number; c: Record<string, number> }>();
const zliczone = new Set<string>();
const ogolem: Record<string, number> = {};
for (const o of osoby) {
  const k = normNazwy(o.nazwa);
  const g = grupy.get(o.grupa) ?? { n: 0, z: 0, c: {} }; grupy.set(o.grupa, g);
  g.n++;
  const c = CECHY_REALNYCH[k];
  if (!c) continue;
  g.z++;
  for (const f of CECHY) if (c[f] != null) { g.c[f] = (g.c[f] ?? 0) + 1; if (!zliczone.has(k + f)) { zliczone.add(k + f); ogolem[f] = (ogolem[f] ?? 0) + 1; } }
}
console.log(`\n=== Pokrycie: ${Object.keys(CECHY_REALNYCH).length} osób z jakąkolwiek cechą z danych (na ${new Set(osoby.map((o) => normNazwy(o.nazwa))).size} realnych osób w grze) ===`);
for (const f of CECHY) console.log(`  ${NAZWY[f].padEnd(26)} ${String(ogolem[f] ?? 0).padStart(6)}`);
console.log("\n  grupa                 osób   z cechą  " + CECHY.map((f) => f.slice(0, 6).padStart(7)).join(""));
for (const [g, v] of [...grupy].sort((a, b) => b[1].n - a[1].n)) {
  console.log(`  ${g.padEnd(20)} ${String(v.n).padStart(6)} ${String(v.z).padStart(8)}  ` + CECHY.map((f) => String(v.c[f] ?? 0).padStart(7)).join(""));
}

// ——— 2. hak w generatorze: cecha z danych ma pierwszeństwo ———
console.log("\n=== Hak w generatorze twarzy ===");
const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255]; };
const blisko = (a: number[], b: number[], e = 0.02) => a.every((x, i) => Math.abs(x - b[i]) < e);
let spr = 0, zmienione = 0;
const t0 = performance.now();
for (const o of osoby) {
  const k = normNazwy(o.nazwa); const c = CECHY_REALNYCH[k];
  const wiek = o.ur ? 2026 - +o.ur.slice(0, 4) : 30;
  const os: OsobaTwarzy = { seed: o.nazwa, realna: true, wiek, kraj: o.kraj, rola: o.rola };
  ustawCechyRealne(true); const p1 = parametryTwarzy(os); const k1 = kluczPortretu(os);
  ustawCechyRealne(false); const p0 = parametryTwarzy(os); const k0 = kluczPortretu(os);
  ustawCechyRealne(true);
  if (!c) { // bez danych: identycznie jak dawniej (ten sam portret w pamięci podręcznej)
    if (k1 !== k0 || JSON.stringify(p1) !== JSON.stringify(p0)) blad(`${o.nazwa}: osoba bez danych zmieniła wygląd/klucz portretu`);
    continue;
  }
  spr++;
  if (k1 === k0) blad(`${o.nazwa}: klucz portretu nie uwzględnia cech z danych`);
  if (JSON.stringify(p1) !== JSON.stringify(p0)) zmienione++;
  const wzor = twarzWzoru({ seed: o.nazwa, realna: true }), pewne = wzor?.pewny === 1 && wzor.kolorOczu != null; // wzór sprawdzony ręcznie na zdjęciu ma pierwszeństwo przed opisem tekstowym (twarzParametry.bezPolWzoru)
  if (c.oczy && !pewne && !blisko(p1.oczy, hex(c.oczy))) blad(`${o.nazwa}: oczy nie z danych`);
  if (c.zarost != null && wiek >= 22 && p1.zarost !== c.zarost) blad(`${o.nazwa}: zarost ${p1.zarost} ≠ ${c.zarost}`);
  if (c.lysy != null && c.lysy > 0.5 && p1.lysina <= 0) blad(`${o.nazwa}: łysy w danych, a ma włosy`);
  if (c.fryzura != null && p1.fryzura !== c.fryzura) blad(`${o.nazwa}: fryzura ${p1.fryzura} ≠ ${c.fryzura}`);
  if (c.okulary != null && o.rola !== "zawodnik" && p1.okulary !== c.okulary) blad(`${o.nazwa}: okulary ${p1.okulary} ≠ ${c.okulary}`);
  if (c.bmi != null) {
    if (c.bmi >= 26 && p1.morfy.waga <= 0) blad(`${o.nazwa}: BMI ${c.bmi}, a twarz bez tuszy`);
    if (c.bmi <= 20.5 && p1.morfy.chudy <= 0) blad(`${o.nazwa}: BMI ${c.bmi}, a twarz nie jest szczupła`);
  }
  // reszta z DNA: kształt twarzy (morfy tożsamości poza tuszą) bez zmian
  for (const m of ["nos_dl", "szczeka", "oczy_rozstaw", "usta_szer", "brwi_luk"]) if (Math.abs((p1.morfy[m] ?? 0) - (p0.morfy[m] ?? 0)) > 0.15 && !c.pochodzenie) { blad(`${o.nazwa}: morf ${m} zmieniony mimo braku danych o nim`); break; }
  if (SZCZ && spr <= 25) console.log(`  ${o.nazwa} (${o.grupa}): ${JSON.stringify(c)} → tusza ${p0.morfy.waga.toFixed(2)}/${p0.morfy.chudy.toFixed(2)} → ${p1.morfy.waga.toFixed(2)}/${p1.morfy.chudy.toFixed(2)}`);
}
const ms = performance.now() - t0;
console.log(`  sprawdzono osób z danymi: ${spr}, wygląd zmieniony: ${zmienione}; czas ${(ms / (osoby.length * 2)).toFixed(3)} ms / twarz`);

// ——— 3. karnacja z pochodzenia: rozkład, nie przypisanie ———
const zPoch = osoby.filter((o) => CECHY_REALNYCH[normNazwy(o.nazwa)]?.pochodzenie);
if (zPoch.length) {
  const sr = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
  const jas = (p: { skora: number[] }) => p.skora[0] * 0.3 + p.skora[1] * 0.55 + p.skora[2] * 0.15;
  const przed: number[] = [], po: number[] = [];
  for (const o of zPoch) { const os = { seed: o.nazwa, realna: true, kraj: o.kraj, rola: o.rola } as OsobaTwarzy; po.push(jas(parametryTwarzy(os))); ustawCechyRealne(false); przed.push(jas(parametryTwarzy(os))); ustawCechyRealne(true); }
  console.log(`  pochodzenie: ${zPoch.length} osób, śr. jasność skóry ${sr(przed).toFixed(3)} → ${sr(po).toFixed(3)} (rozkład mieszany)`);
}

// ——— 4. dane bez nazwisk w kodzie UI, bez źródeł ———
const tsDane = fs.readFileSync(new URL("../../src/data/cechyRealnych.ts", import.meta.url), "utf8");
if (/https?:\/\/|wikipedia|wikidata|90minut/i.test(tsDane.split("export interface")[1] ?? "")) blad("plik danych gry zawiera URL lub nazwę źródła");
const ui = fs.readFileSync(new URL("../../src/ui/three/twarzParametry.ts", import.meta.url), "utf8");
for (const o of osoby.slice(0, 2000)) if (o.nazwa.length > 8 && ui.includes(o.nazwa)) { blad(`nazwisko „${o.nazwa}” w kodzie generatora`); break; }

console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nOK — 0 błędów");
process.exit(bledy ? 1 : 0);
