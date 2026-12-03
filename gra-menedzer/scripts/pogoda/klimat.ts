// Laboratorium klimatu: 20 lat symulowanej pogody dla stolic 16 województw + miejsc skrajnych (góry, wybrzeże, biegun zimna).
// Porównanie z normami (IMGW 1991–2020, orientacyjnie): temperatura, opad, dni z opadem, pokrywa śnieżna, mgła, upały, wichury.
// Uruchom: npx tsx scripts/pogoda/klimat.ts [lat=20]
import { lokalizacja } from "../../src/engine/generatorPogody/klimat";
import { przebieg, nrDaty } from "../../src/engine/generatorPogody/przebieg";

const LAT = Number(process.argv[2] ?? 20);
const MIEJSCA: [string, string, Record<string, number>][] = [
  // [miasto, województwo, orientacyjne wartości referencyjne: śnieg = dni z pokrywą ≥1 cm/rok, upał = dni Tmax ≥30, mgła = dni z mgłą]
  ["Gdańsk", "pomorskie", { snieg: 40, upal: 2, mgla: 40 }],
  ["Szczecin", "zachodniopomorskie", { snieg: 32, upal: 6, mgla: 40 }],
  ["Bydgoszcz", "kujawsko-pomorskie", { snieg: 45, upal: 6, mgla: 45 }],
  ["Olsztyn", "warmińsko-mazurskie", { snieg: 75, upal: 4, mgla: 45 }],
  ["Białystok", "podlaskie", { snieg: 85, upal: 5, mgla: 45 }],
  ["Poznań", "wielkopolskie", { snieg: 40, upal: 9, mgla: 40 }],
  ["Gorzów Wielkopolski", "lubuskie", { snieg: 35, upal: 9, mgla: 45 }],
  ["Warszawa", "mazowieckie", { snieg: 55, upal: 8, mgla: 35 }],
  ["Łódź", "łódzkie", { snieg: 55, upal: 7, mgla: 40 }],
  ["Wrocław", "dolnośląskie", { snieg: 33, upal: 10, mgla: 40 }],
  ["Opole", "opolskie", { snieg: 35, upal: 10, mgla: 45 }],
  ["Katowice", "śląskie", { snieg: 55, upal: 6, mgla: 40 }],
  ["Kraków", "małopolskie", { snieg: 55, upal: 8, mgla: 55 }],
  ["Kielce", "świętokrzyskie", { snieg: 70, upal: 5, mgla: 45 }],
  ["Lublin", "lubelskie", { snieg: 70, upal: 6, mgla: 40 }],
  ["Rzeszów", "podkarpackie", { snieg: 55, upal: 7, mgla: 45 }],
  ["Zakopane", "małopolskie", { snieg: 130, upal: 0, mgla: 50 }],
  ["Suwałki", "podlaskie", { snieg: 100, upal: 3, mgla: 45 }],
  ["Łeba", "pomorskie", { snieg: 35, upal: 1, mgla: 50 }],
  ["Ustrzyki Dolne", "podkarpackie", { snieg: 100, upal: 1, mgla: 50 }],
  ["Jelenia Góra", "dolnośląskie", { snieg: 75, upal: 4, mgla: 45 }],
];
const ZIARNO = 12345;
const pad = (x: string | number, n: number) => String(x).padStart(n);
console.log(`\n=== KLIMAT: ${LAT} lat symulacji, porównanie z normami ===`);
console.log("miasto               h   T_I sym/nor  T_VII sym/nor   P rok sym/nor   dni≥1mm  śnieg sym/ref  upał sym/ref  mgła sym/ref  Tmax<0  poryw≥75");
for (const [m, w, ref] of MIEJSCA) {
  const lok = lokalizacja(m, w);
  const od = nrDaty(new Date(2000, 0, 1)), doN = nrDaty(new Date(2000 + LAT, 0, 1)) - 1;
  const dni = przebieg(lok, ZIARNO, od, doN);
  const T = Array(12).fill(0), N = Array(12).fill(0), P = Array(12).fill(0);
  let wet = 0, sn = 0, up = 0, mg = 0, lod = 0, wich = 0;
  for (const d of dni) { T[d.mies] += d.tSr; N[d.mies]++; P[d.mies] += d.opad; if (d.opad >= 1) wet++; if (d.pokrywa >= 1) sn++; if (d.tMax >= 30) up++; if (d.mgla) mg++; if (d.tMax < 0) lod++; if (d.porywy >= 75) wich++; }
  const Ts = T.map((t, i) => t / N[i]), Prok = P.reduce((a, b) => a + b, 0) / LAT;
  const f = (x: number) => x.toFixed(1);
  console.log(`${m.padEnd(19)}${pad(lok.h, 4)}  ${pad(f(Ts[0]), 5)}/${pad(f(lok.T[0]), 5)}  ${pad(f(Ts[6]), 5)}/${pad(f(lok.T[6]), 5)}   ${pad(Math.round(Prok), 5)}/${pad(Math.round(lok.P.reduce((a, b) => a + b, 0)), 5)}   ${pad(Math.round(wet / LAT), 6)}  ${pad(Math.round(sn / LAT), 5)}/${pad(ref.snieg, 3)}  ${pad(Math.round(up / LAT), 6)}/${pad(ref.upal, 2)}  ${pad(Math.round(mg / LAT), 7)}/${pad(ref.mgla, 2)}  ${pad(Math.round(lod / LAT), 6)}  ${pad((wich / LAT).toFixed(1), 6)}`);
}
