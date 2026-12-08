// Tester systemu responsywności (src/ui/ds/responsywnosc.ts → obliczUklad): progi telefon / tablet / komputer, skala,
// boczne menu, kolumny i szerokość treści na profilach urządzeń studia (scripts/studio-grafiki/profile.mjs) i kilku skrajnych.
//   npx tsx scripts/responsywnosc/tester.ts
import { obliczUklad, wg, type TypUkladu } from "../../src/ui/ds/responsywnoscProgi";

type Przypadek = { n: string; w: number; h: number; mysz: boolean; dotyk: boolean; typ: TypUkladu; boczne: boolean; skalaMin?: number; skalaMax?: number; kolumny?: number };
const P: Przypadek[] = [
  { n: "iPhone SE", w: 375, h: 667, mysz: false, dotyk: true, typ: "telefon", boczne: false, skalaMin: 1, skalaMax: 1, kolumny: 1 },
  { n: "iPhone 15", w: 390, h: 844, mysz: false, dotyk: true, typ: "telefon", boczne: false, skalaMin: 1, skalaMax: 1, kolumny: 1 },
  { n: "iPhone 15 poziomo", w: 844, h: 390, mysz: false, dotyk: true, typ: "telefon", boczne: false, skalaMin: 1, skalaMax: 1 },
  { n: "iPhone Pro Max", w: 430, h: 932, mysz: false, dotyk: true, typ: "telefon", boczne: false },
  { n: "Pixel 7", w: 412, h: 915, mysz: false, dotyk: true, typ: "telefon", boczne: false },
  { n: "Galaxy S24", w: 360, h: 780, mysz: false, dotyk: true, typ: "telefon", boczne: false },
  { n: "Galaxy A14", w: 360, h: 800, mysz: false, dotyk: true, typ: "telefon", boczne: false },
  { n: "Pixel 7 poziomo", w: 915, h: 412, mysz: false, dotyk: true, typ: "telefon", boczne: false },
  { n: "iPad Air", w: 820, h: 1180, mysz: false, dotyk: true, typ: "tablet", boczne: false, skalaMin: 1, skalaMax: 1, kolumny: 1 },
  { n: "iPad Air poziomo", w: 1180, h: 820, mysz: false, dotyk: true, typ: "tablet", boczne: true, skalaMin: 1, skalaMax: 1, kolumny: 2 },
  { n: "iPad mini", w: 744, h: 1133, mysz: false, dotyk: true, typ: "tablet", boczne: false },
  { n: "laptop 1280×800", w: 1280, h: 800, mysz: true, dotyk: false, typ: "desktop", boczne: true, skalaMin: 1.05, skalaMax: 1.15, kolumny: 2 },
  { n: "laptop 1366×768", w: 1366, h: 768, mysz: true, dotyk: false, typ: "desktop", boczne: true, skalaMin: 1, skalaMax: 1.1 },
  { n: "MacBook 1440×900", w: 1440, h: 900, mysz: true, dotyk: false, typ: "desktop", boczne: true, skalaMin: 1.15, skalaMax: 1.25, kolumny: 2 },
  { n: "Full HD 1920×1080", w: 1920, h: 1080, mysz: true, dotyk: false, typ: "desktop", boczne: true, skalaMin: 1.4, skalaMax: 1.55, kolumny: 2 },
  { n: "2560×1440", w: 2560, h: 1440, mysz: true, dotyk: false, typ: "desktop", boczne: true, skalaMin: 1.5, skalaMax: 1.6 },
  { n: "wąskie okno przeglądarki", w: 520, h: 900, mysz: true, dotyk: false, typ: "telefon", boczne: false, skalaMin: 1, skalaMax: 1 },
  { n: "pół ekranu 960×1040", w: 960, h: 1040, mysz: true, dotyk: false, typ: "tablet", boczne: false, skalaMin: 1, skalaMax: 1 },
  { n: "laptop dotykowy (mysz)", w: 1536, h: 864, mysz: true, dotyk: true, typ: "desktop", boczne: true },
];

let bledy = 0;
const zle = (t: string) => { bledy++; console.log(`  ✘ ${t}`); };
for (const p of P) {
  const u = obliczUklad(p.w, p.h, p.mysz, p.dotyk);
  console.log(`${p.n.padEnd(26)} ${String(p.w).padStart(4)}×${String(p.h).padEnd(4)} → ${u.typ.padEnd(7)} skala ${u.skala.toFixed(2)} efektywnie ${u.szer}×${u.wys} menu ${u.boczneMenu ? `boczne ${u.szerMenu}` : "dolne"} kolumny ${u.kolumny} treść ≤ ${u.maxTresc}`);
  if (u.typ !== p.typ) zle(`${p.n}: typ ${u.typ}, oczekiwano ${p.typ}`);
  if (u.boczneMenu !== p.boczne) zle(`${p.n}: boczne menu ${u.boczneMenu}`);
  if (p.skalaMin != null && u.skala < p.skalaMin - 1e-9) zle(`${p.n}: skala ${u.skala} < ${p.skalaMin}`);
  if (p.skalaMax != null && u.skala > p.skalaMax + 1e-9) zle(`${p.n}: skala ${u.skala} > ${p.skalaMax}`);
  if (p.kolumny != null && u.kolumny !== p.kolumny) zle(`${p.n}: kolumny ${u.kolumny}, oczekiwano ${p.kolumny}`);
  // niezmienniki: wysokość efektywna na komputerze ≥ 700 px (pulpit klubu mieści nagłówek i treść), szerokość treści ≥ 600
  if (u.typ === "desktop" && u.wys < 700) zle(`${p.n}: efektywna wysokość ${u.wys} < 700`);
  if (u.typ !== "telefon" && u.szer - u.szerMenu < 600) zle(`${p.n}: obszar treści ${u.szer - u.szerMenu} < 600`);
  if (u.typ === "telefon" && u.skala !== 1) zle(`${p.n}: telefon ze skalą ${u.skala} (telefon ma zostać jak był)`);
}
// stabilność: drobna zmiana okna nie zmienia skali (zaokrąglenie 0,05)
const a = obliczUklad(1440, 900, true, false), b = obliczUklad(1446, 897, true, false);
if (a.skala !== b.skala) zle(`skala niestabilna przy drobnej zmianie okna: ${a.skala} → ${b.skala}`);
// wg(): brakujące klucze dziedziczą
const t = obliczUklad(820, 1180, false, true);
if (wg(t, { telefon: 1, desktop: 3 }) !== 1 || wg(a, { telefon: 1, tablet: 2 }) !== 2) zle("wg(): dziedziczenie wartości");
console.log(bledy ? `\nBŁĘDY: ${bledy}` : `\nOK — ${P.length} profili`);
process.exit(bledy ? 1 : 0);
