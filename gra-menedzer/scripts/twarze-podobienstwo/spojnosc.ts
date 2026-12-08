// Twarze na podobieństwo — testy spójności z DNA i podobieństwa:
//  1. portret ↔ scena 3D: model, który zna tylko DNA (konferencja, rozmowa, mecz bez stanu), po rejestrze portretów dostaje
//     te same cechy z danych co portret (zapamietajOsobe → uzupelnijOsobe);
//  2. w czasie: cechy z danych trwają przez kolejne lata (kolor oczu, tatuaże, BMI → tusza, pochodzenie → karnacja bez skoków),
//     a starzenie nadal działa (siwizna rośnie);
//  3. podobieństwo ≠ klon: osoby z tymi samymi danymi (np. to samo pochodzenie) mają różne twarze — DNA nadal rządzi kształtem;
//  4. generator wariantów: ta sama osoba w N wariantach DNA — co ustalają dane (stałe), a co jest z DNA (zmienne).
//  5. płeć: kobieta ze sztabu (np. dietetyczka) z technicznym id w seed dostaje kobiecą twarz, gdy portret zna płeć.
//   npx tsx scripts/twarze-podobienstwo/spojnosc.ts
import { CECHY_REALNYCH } from "../../src/data/cechyRealnych";
import { normNazwy, parametryTwarzy, uzupelnijOsobe, zapamietajOsobe, type OsobaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
import { dnaOsoby } from "../../src/engine/dna";
import { osobyRealne } from "./eksport_osob";

let bledy = 0;
const blad = (t: string) => { bledy++; if (bledy <= 20) console.log("  ✗ " + t); };
const osoby = osobyRealne().filter((o) => CECHY_REALNYCH[normNazwy(o.nazwa)]);
const jas = (p: ParametryTwarzy) => p.skora[0] * 0.3 + p.skora[1] * 0.55 + p.skora[2] * 0.15;
const MORFY = ["nos_dl", "nos_szer", "szczeka", "broda_wysun", "kosci_pol", "oczy_rozstaw", "usta_szer", "brwi_luk", "glowa_szer", "uszy_wiel"];
const dyst = (a: ParametryTwarzy, b: ParametryTwarzy) => Math.sqrt(MORFY.reduce((s, m) => s + ((a.morfy[m] ?? 0) - (b.morfy[m] ?? 0)) ** 2, 0));

// 1. portret ↔ scena 3D (tylko DNA)
let n1 = 0;
for (const o of osoby) {
  const dna = dnaOsoby(o.rola, `${o.nazwa}|${o.ur ?? ""}`);
  const wiek = o.ur ? 2026 - +o.ur.slice(0, 4) : 30;
  const portret: OsobaTwarzy = { dna, seed: o.nazwa, realna: true, wiek, kraj: o.kraj, rola: o.rola };
  zapamietajOsobe(portret);
  const scena = uzupelnijOsobe({ dna, seed: `osoba:${o.nazwa}`, rola: o.rola }); // scena zna tylko DNA i techniczny klucz
  if (JSON.stringify(parametryTwarzy(portret)) !== JSON.stringify(parametryTwarzy(scena))) blad(`${o.nazwa}: inny wygląd w scenie 3D niż na portrecie`);
  n1++;
}
console.log(`1. portret ↔ scena 3D: ${n1} osób z danymi sprawdzonych`);

// 2. w czasie
let n2 = 0;
for (const o of osoby.slice(0, 1500)) {
  const c = CECHY_REALNYCH[normNazwy(o.nazwa)];
  const dna = dnaOsoby(o.rola, o.nazwa);
  const p = [22, 30, 40, 55].map((wiek) => parametryTwarzy({ dna, seed: o.nazwa, realna: true, wiek, kraj: o.kraj, rola: wiek > 36 ? "trener" : o.rola }));
  if (c.oczy && p.some((x) => JSON.stringify(x.oczy) !== JSON.stringify(p[0].oczy))) blad(`${o.nazwa}: kolor oczu zmienia się z wiekiem`);
  if (c.tatuaze && p.some((x) => x.tatuaze !== c.tatuaze)) blad(`${o.nazwa}: tatuaże znikają`);
  for (let i = 1; i < p.length; i++) if (Math.abs(jas(p[i]) - jas(p[i - 1])) > 0.08) { blad(`${o.nazwa}: skok karnacji z wiekiem ${jas(p[i - 1]).toFixed(2)} → ${jas(p[i]).toFixed(2)}`); break; }
  if (p[3].siwizna < p[0].siwizna) blad(`${o.nazwa}: siwizna maleje z wiekiem`);
  n2++;
}
console.log(`2. w czasie (22/30/40/55 lat): ${n2} osób`);

// 3. podobieństwo ≠ klon
const grupy = new Map<string, ParametryTwarzy[]>();
for (const o of osoby) {
  const c = CECHY_REALNYCH[normNazwy(o.nazwa)];
  const k = JSON.stringify({ ...c, bmi: c.bmi != null ? Math.round(c.bmi) : undefined });
  const l = grupy.get(k) ?? []; l.push(parametryTwarzy({ dna: dnaOsoby(o.rola, o.nazwa), seed: o.nazwa, realna: true, wiek: 26, kraj: o.kraj, rola: o.rola })); grupy.set(k, l);
}
let par = 0, klony = 0, sr = 0;
for (const l of grupy.values()) for (let i = 0; i < l.length && i < 40; i++) for (let j = i + 1; j < l.length && j < 40; j++) { const d = dyst(l[i], l[j]); par++; sr += d; if (d < 0.05) klony++; }
if (klony) blad(`${klony} par prawie identycznych twarzy przy tych samych danych`);
console.log(`3. podobieństwo ≠ klon: ${par} par osób z tymi samymi danymi, śr. odległość kształtu ${(sr / Math.max(1, par)).toFixed(2)}, klonów ${klony}`);

// 4. generator wariantów: co ustalają dane, a co DNA
export function wariantyTwarzy(o: OsobaTwarzy, n: number): ParametryTwarzy[] {
  return Array.from({ length: n }, (_, i) => parametryTwarzy({ ...o, dna: dnaOsoby(o.rola ?? "zawodnik", `${o.seed}#wariant${i}`) }));
}
{
  const przyklad = osoby.find((o) => CECHY_REALNYCH[normNazwy(o.nazwa)].oczy && CECHY_REALNYCH[normNazwy(o.nazwa)].wlosy) ?? osoby[0];
  const w = wariantyTwarzy({ seed: przyklad.nazwa, realna: true, wiek: 26, kraj: przyklad.kraj, rola: przyklad.rola }, 12);
  const stale = (f: (p: ParametryTwarzy) => unknown) => new Set(w.map((p) => JSON.stringify(f(p)))).size === 1;
  const c = CECHY_REALNYCH[normNazwy(przyklad.nazwa)];
  console.log(`4. warianty (12 DNA) osoby z danymi ${JSON.stringify(c)}: oczy stałe ${stale((p) => p.oczy)}, kolor włosów stały ${stale((p) => p.wlosy)}, kształt różny ${!stale((p) => p.morfy.nos_dl)}, fryzura różna ${!stale((p) => p.fryzura3d)}`);
  if (c.oczy && !stale((p) => p.oczy)) blad("warianty: kolor oczu z danych nie jest stały");
  if (stale((p) => p.morfy.nos_dl)) blad("warianty: DNA nie zmienia kształtu twarzy");
}

// 5. płeć z danych (sztab): techniczne id w seed + plec K → twarz kobieca
{
  const k = parametryTwarzy({ seed: "sztab:abc123", dna: 12345, rola: "sztab", plec: "K", wiek: 34 });
  const m = parametryTwarzy({ seed: "sztab:abc123", dna: 12345, rola: "sztab", wiek: 34 });
  if (k.plec !== "K" || k.morfy.kobieta !== 1 || k.zarost !== 0) blad("sztab: płeć K nie daje kobiecej twarzy");
  if (m.plec !== "M") blad("sztab: brak płci i techniczny seed — oczekiwano domyślnie M (dlatego PersonelKlubu podaje plec)");
  console.log(`5. płeć sztabu: K → ${k.plec} (fryzura ${k.fryzura3d}), bez płci → ${m.plec}`);
}

console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nOK — 0 błędów");
process.exit(bledy ? 1 : 0);
