// Tester „Menu, grafika i świat”: pora dnia (zegar + słońce w mieście klubu), okazje sezonowe w całym roku,
// ciekawostki ekranu ładowania (bez źródeł i wątków kibicowskich), kontury województw dla mapy 3D.
// Uruchom: npx tsx scripts/menu-grafika/tester.ts [--rok 2027] [--miasto Gdańsk --woj pomorskie]
import { okazjeDnia, opisSceny, poczatekAdwentu, poraDnia } from "../../src/ui/menu/poraDnia";
import { FAKTY_LADOWANIA, pulaLadowania } from "../../src/ui/menu/ciekawostkiLadowania";
import { konturySciezki } from "../../src/ui/menu/sciezkaSvg";
import { WOJ_GEO } from "../../src/ui/zasoby/mapaPolski";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const rok = +arg("rok", String(new Date().getFullYear()));
const miasto = arg("miasto", "Gdańsk"), woj = arg("woj", "pomorskie");
let bledy = 0;
const blad = (t: string) => { bledy++; console.log(`  ✗ ${t}`); };

console.log(`\n=== PORA DNIA: ${miasto} (${woj}) — pełna doba w 4 porach roku ===`);
for (const [m, d] of [[3, 21], [6, 21], [9, 23], [12, 21]]) {
  const kody: string[] = [];
  for (let h = 0; h < 24; h++) kody.push(`${h}:${poraDnia(new Date(rok, m - 1, d, h, 0), miasto, woj).kod}`);
  console.log(`${d}.${m}: ${kody.join(" ")}`);
  const p12 = poraDnia(new Date(rok, m - 1, d, 12), miasto, woj), p2 = poraDnia(new Date(rok, m - 1, d, 2), miasto, woj);
  if (p12.kod !== "dzien") blad(`${d}.${m} 12:00 powinno być „dzień”, jest ${p12.kod}`);
  if (p2.kod !== "noc") blad(`${d}.${m} 2:00 powinna być noc, jest ${p2.kod}`);
}
// realia: grudzień 16:30 w Polsce = już po zachodzie; czerwiec 20:30 = jeszcze jasno
if (poraDnia(new Date(rok, 11, 15, 16, 30), miasto, woj).kod === "dzien") blad("15 XII 16:30 nie może być pełnym dniem");
if (["noc", "zmierzch"].includes(poraDnia(new Date(rok, 5, 15, 20, 30), miasto, woj).kod)) blad("15 VI 20:30 nie może być nocą");
// wschód na wschodzie kraju wcześniej niż na zachodzie
const wB = poraDnia(new Date(rok, 5, 1, 12), "Białystok", "podlaskie").wschod, wS = poraDnia(new Date(rok, 5, 1, 12), "Szczecin", "zachodniopomorskie").wschod;
console.log(`wschód 1 VI: Białystok ${wB} min, Szczecin ${wS} min (różnica ${wS - wB} min)`);
if (!(wS - wB > 20)) blad("wschód w Białymstoku powinien być wyraźnie wcześniej niż w Szczecinie");

console.log(`\n=== OKAZJE ${rok} (dni z dekoracją w biurze) ===`);
const adw = poczatekAdwentu(rok);
console.log(`I niedziela Adwentu: ${adw.toLocaleDateString("pl-PL")} (${["nd", "pn", "wt", "śr", "cz", "pt", "sb"][adw.getDay()]})`);
if (adw.getDay() !== 0 || adw.getMonth() < 10) blad("Adwent musi zaczynać się w niedzielę 27 XI – 3 XII");
let ost = "";
for (let d = new Date(rok, 0, 1); d.getFullYear() === rok; d.setDate(d.getDate() + 1)) {
  const o = okazjeDnia(d);
  const op = opisSceny(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), miasto, woj).split(" · ").slice(1).join(" · ").replace(/,? ?śnieg|,? ?liście/g, "");
  if (o.napis && op !== ost) console.log(`${d.toLocaleDateString("pl-PL")}: ${op}`);
  ost = op;
  if (o.mikolajki && !(d.getMonth() === 11 && d.getDate() === 6)) blad("Mikołajki tylko 6 XII");
  if (o.tlustyCzwartek && d.getDay() !== 4) blad("Tłusty Czwartek musi być czwartkiem");
  if (o.dzienDziecka && !(d.getMonth() === 5 && d.getDate() === 1)) blad("Dzień Dziecka tylko 1 VI");
  if (o.adwent && d.getMonth() !== 11 && d.getMonth() !== 10) blad("Adwent poza XI–XII");
}

console.log("\n=== CIEKAWOSTKI EKRANU ŁADOWANIA ===");
const pula = pulaLadowania();
console.log(`fakty własne: ${FAKTY_LADOWANIA.length}, cała pula: ${pula.length}`);
const ZRODLA = /https?:|www\.|wikipedi|90minut|regiowyniki|łączy nas piłka|laczynaspilka|transfermarkt|źródło|zrodlo|potwierdzon|infobox|_pol\d/i;
for (const c of pula) { if (ZRODLA.test(c)) blad(`źródło w ciekawostce: ${c}`); if (/kibic|opraw|ultras/i.test(c)) blad(`wątek kibicowski: ${c}`); if (c.length > 180) blad(`za długa: ${c}`); }
for (let i = 0; i < 4; i++) console.log(`  • ${pula[(i * 13) % pula.length]}`);

console.log("\n=== KONTURY WOJEWÓDZTW (mapa 3D) ===");
for (const [n, w] of Object.entries(WOJ_GEO)) {
  const k = konturySciezki(w.d);
  const pts = k.flat(); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const ramka = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const zgodna = ramka.every((v, i) => Math.abs(v - w.b[i]) < 3);
  console.log(`${n.padEnd(20)} konturów ${String(k.length).padStart(2)} · punktów ${String(pts.length).padStart(4)} · ramka ${zgodna ? "zgodna" : "NIEZGODNA"}`);
  if (!zgodna) blad(`${n}: ramka konturu niezgodna z WOJ_GEO.b (${ramka.map((v) => v.toFixed(0))} vs ${w.b})`);
}

console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nOK — wszystkie sprawdzenia przeszły");
process.exit(bledy ? 1 : 0);
