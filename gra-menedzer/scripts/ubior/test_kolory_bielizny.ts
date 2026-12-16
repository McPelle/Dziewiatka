// Zasada gracza (16.12, zgłoszenie: Zenit Łęczyce — białe spodenki z niebieską lamówką, lajkry wyszły niebieskie):
//  • lajkry (krótkie, do połowy uda, do kolana, do łydki) ZAWSZE w kolorze głównym spodenek — nigdy lamówki ani dołu spodenek;
//  • koszulka termoaktywna ZAWSZE w kolorze głównym koszulki — także gdy rękawy są w innej barwie.
// Sprawdza jedno źródło (kolorBielizny), ubiór każdej osoby i ubiór całej drużyny, dla wielu kompletów i każdej pogody okna 360°.
//   npx tsx scripts/ubior/test_kolory_bielizny.ts
import { kolorBielizny, ubiorDruzyny, ubiorZawodnika, type StrojUbioru } from "../../src/engine/generatorUbioru";
import { POGODY_360 } from "../../src/ui/stroj360/typy";

let bledy = 0, testy = 0;
const przyk: string[] = [];
const ok = (w: boolean, t: string) => { testy++; if (!w) { bledy++; if (przyk.length < 12) przyk.push(t); } };

const BARWY = ["#ffffff", "#1e5bff", "#d0021b", "#000000", "#ffd400", "#0a7f2e", "#6b2c91", "#ff7a00", "#13294b", "#8b0000"];
const komplety: StrojUbioru[] = [
  { koszulka: "#1e5bff", dodatek: "#ffffff", spodenki: "#ffffff", spodenkiDol: "#1e5bff", getry: "#1e5bff" }, // przypadek Zenitu
];
for (let i = 0; i < 400; i++) {
  const b = (k: number) => BARWY[(i * 7 + k * 3 + Math.floor(i / 10)) % BARWY.length];
  const st: StrojUbioru = { koszulka: b(0), dodatek: b(1), spodenki: b(2), getry: b(3) };
  if (i % 2) st.spodenkiDol = b(4);
  if (i % 3 === 0) st.getryDol = b(5);
  if (i % 5 === 0) st.rekaw = b(6);
  if (i % 7 === 0) st.wzor = "rekaw";
  if (i % 11 === 0) st.wzor = "polowki";
  komplety.push(st);
}

let nLajkr = 0, nTermo = 0;
for (const [k, st] of komplety.entries()) {
  const kb = kolorBielizny(st);
  ok(kb.lajkry === st.spodenki, `kolorBielizny: lajkry ${kb.lajkry} ≠ spodenki ${st.spodenki}`);
  ok(kb.termo === st.koszulka, `kolorBielizny: termo ${kb.termo} ≠ koszulka ${st.koszulka}`);
  for (const pg of POGODY_360) for (let o = 0; o < 12; o++) {
    const rola = o % 6 === 0 ? "bramkarz" : "pole";
    const u = ubiorZawodnika({ id: `K${k}-${o}`, dna: k * 7919 + o * 104729 + 17 }, { temp: pg.temp }, st, rola);
    if (u.lajkry) { nLajkr++; ok(u.lajkry.kolor === st.spodenki, `komplet ${k}, ${pg.temp}°: lajkry ${u.lajkry.dlugosc} ${u.lajkry.kolor} ≠ spodenki ${st.spodenki}`); }
    if (u.termo) { nTermo++; ok(u.termo.kolor === st.koszulka, `komplet ${k}, ${pg.temp}°: termo ${u.termo.kolor} ≠ koszulka ${st.koszulka}`); }
  }
  const d = ubiorDruzyny(Array.from({ length: 11 }, (_, i) => ({ osoba: { id: `D${k}-${i}`, dna: k * 31 + i }, rola: i ? "pole" as const : "bramkarz" as const })), { temp: 4 }, st);
  for (const u of d) { if (u.lajkry) ok(u.lajkry.kolor === st.spodenki, `drużyna ${k}: lajkry ${u.lajkry.kolor} ≠ spodenki`); if (u.termo) ok(u.termo.kolor === st.koszulka, `drużyna ${k}: termo ${u.termo.kolor} ≠ koszulka`); }
}

console.log(`${bledy ? "✗" : "✓"} kolory bielizny: ${komplety.length} kompletów × ${POGODY_360.length} pogód — lajkry ${nLajkr}, termo ${nTermo}, sprawdzeń ${testy}, błędów ${bledy}`);
if (nLajkr < 1000 || nTermo < 1000) { console.log(`✗ za mało przypadków (lajkry ${nLajkr}, termo ${nTermo})`); bledy++; }
for (const p of przyk) console.log("   " + p);
process.exit(bledy ? 1 : 0);
