// Zjawiska pogodowe dnia — warstwa nad generatorem pogody (engine/generatorPogody): to, czego surowy przebieg dzień po dniu
// nie nazywa wprost, a co w polskiej piłce ma znaczenie i daje „smaczki”:
// • grad (letnie burze; wiosną krupa śnieżna w przelotnych opadach), • przymrozek (także przygruntowy — przy pogodnej,
//   bezwietrznej nocy przy trawie jest o 2–4°C zimniej niż na wysokości 2 m), „zimni ogrodnicy” (12–15 maja),
// • szron na murawie i trybunach, • gołoledź (marznący deszcz), • upał (≥ 30°C) i przerwa na schłodzenie (FIFA: wskaźnik
//   WBGT > 32°C — tu przybliżony temperaturą odczuwalną), • siarczysty mróz, • odwilż po mroźnej serii, • orkan i halny,
// • pierwszy śnieg sezonu w danej miejscowości, • termiczne pory roku (średnia 7-dniowa: zima < 0°C, przedwiośnie 0–5,
//   wiosna 5–15, lato > 15, jesień 15–5, przedzimie 5–0 — klasyczny podział klimatologów polskich).
// Wszystko deterministyczne: (ziarno pogody kariery, miejsce, dzień). Bez stanu gry — czyste funkcje.
import type { Lokalizacja } from "../generatorPogody/klimat";
import { przebieg, tempOGodzinie, dataNr, type DzienPogody } from "../generatorPogody/przebieg";
import { u01 } from "../generatorPogody/szum";

export type KodZjawiska =
  | "grad" | "krupa" | "przymrozek" | "przymrozekGrunt" | "szron" | "golodz" | "upal" | "skwar" | "mrozSiarczysty" | "mroz"
  | "odwilz" | "orkan" | "halny" | "burza" | "mglaCalyDzien" | "pierwszySnieg" | "sniezyca" | "ulewa" | "zimniOgrodnicy" | "babieLato";

export interface Zjawisko { kod: KodZjawiska; nazwa: string; ikona: string; /** 0..1 — jak bardzo „newsowe” */ waga: number; opis: string }

export type PoraTermiczna = "zima" | "przedwiosnie" | "wiosna" | "lato" | "jesien" | "przedzimie";
export const NAZWA_PORY_TERM: Record<PoraTermiczna, string> = { zima: "zima", przedwiosnie: "przedwiośnie", wiosna: "wiosna", lato: "lato", jesien: "jesień", przedzimie: "przedzimie" };

/** Kalendarzowa pora roku (4 pory, meteorologicznie: XII–II, III–V, VI–VIII, IX–XI). */
export type PoraRoku4 = "zima" | "wiosna" | "lato" | "jesien";
export const poraRoku4 = (d: Date): PoraRoku4 => { const m = d.getMonth() + 1; return m === 12 || m <= 2 ? "zima" : m <= 5 ? "wiosna" : m <= 8 ? "lato" : "jesien"; };
export const NAZWA_PORY4: Record<PoraRoku4, string> = { zima: "zima", wiosna: "wiosna", lato: "lato", jesien: "jesień" };

const r1 = (x: number) => Math.round(x * 10) / 10;

/** Temperatura przy gruncie (ok. 5 cm nad trawą) o świcie: wypromieniowanie przy pogodnym niebie i ciszy. */
export function tMinGrunt(d: DzienPogody): number {
  const pogodnie = 1 - d.zachm, cisza = Math.max(0, 1 - d.wiatr / 25);
  return r1(d.tMin - (0.6 + 3.2 * pogodnie * cisza));
}

/** Temperatura odczuwalna: chłód wiatru (≤ 10°C) albo upał ze słońcem i parnością. */
export function odczuwalna(t: number, wiatrKmh: number, zachm: number, opad: number): number {
  if (t <= 10 && wiatrKmh > 4.8) return r1(13.12 + 0.6215 * t - 11.37 * Math.pow(wiatrKmh, 0.16) + 0.3965 * t * Math.pow(wiatrKmh, 0.16));
  if (t >= 26) return r1(t + (1 - zachm) * 3 + Math.max(0, t - 30) * 0.4 + (opad > 0 ? 1 : 0));
  return t;
}

/** Średnia temperatura z 7 dni kończących się w `nr` (do termicznych pór roku). */
function srednia7(lok: Lokalizacja, ziarno: number, nr: number): number {
  const dni = przebieg(lok, ziarno, nr - 6, nr);
  return dni.reduce((a, d) => a + d.tSr, 0) / dni.length;
}
/** Termiczna pora roku z 7-dniowej średniej (rosnąca/malejąca część roku z miesiąca). */
export function poraTermiczna(lok: Lokalizacja, ziarno: number, nr: number): { pora: PoraTermiczna; srednia: number } {
  const t = srednia7(lok, ziarno, nr), m = dataNr(nr).getMonth() + 1;
  const rosnaca = m >= 1 && m <= 6;
  const pora: PoraTermiczna = t < 0 ? "zima" : t >= 15 ? "lato" : t < 5 ? (rosnaca ? "przedwiosnie" : "przedzimie") : rosnaca ? "wiosna" : "jesien";
  return { pora, srednia: r1(t) };
}

/** Pierwszy dzień z opadem śniegu (≥ 0,5 cm świeżego) od 1 sierpnia — „pierwszy śnieg” w tej miejscowości. */
export function pierwszySniegSezonu(lok: Lokalizacja, ziarno: number, nr: number): number | null {
  const d = dataNr(nr), r = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  const start = Math.round(Date.UTC(r, 9, 1) / 86400000); // śnieg przed październikiem w Polsce na nizinach nie występuje
  if (nr < start) return null;
  const dni = przebieg(lok, ziarno, start, nr);
  for (const x of dni) if (x.swiezySnieg >= 0.5 || (x.rodzaj === "snieg" || x.rodzaj === "sniezyca") && x.opad >= 0.5) return x.nr;
  return null;
}

/** Czy tego dnia padał grad (burze V–IX; ok. 8–15% burz, częściej na południu i przy silnych porywach). */
export function grad(lok: Lokalizacja, ziarno: number, d: DzienPogody): { grad: boolean; krupa: boolean; srednicaMm: number } {
  const m = d.mies + 1;
  let p = 0;
  if (d.rodzaj === "burza") p = 0.09 + (lok.lat < 51 ? 0.04 : 0) + (d.porywy >= 70 ? 0.06 : 0) + (lok.gory ? 0.03 : 0);
  else if ((d.rodzaj === "przelotny" || d.rodzaj === "deszcz") && m >= 5 && m <= 8 && d.tMax >= 24) p = 0.025;
  const u = u01(ziarno, 401, d.nr, lok.id);
  const jestGrad = p > 0 && u < p;
  // krupa śnieżna: przelotne opady przy chłodnym powietrzu (marzec–kwiecień, październik–listopad) — „kwiecień plecień”
  const krupa = !jestGrad && (m === 3 || m === 4 || m === 10 || m === 11) && d.opad >= 0.5 && d.tSr >= 0.5 && d.tSr <= 7 && d.zachm > 0.4 && u01(ziarno, 402, d.nr, lok.id) < 0.16;
  const sr = jestGrad ? Math.round(5 + Math.pow(u01(ziarno, 403, d.nr, lok.id), 2.2) * 30) : krupa ? 3 : 0;
  return { grad: jestGrad, krupa, srednicaMm: sr };
}
const opisGradu = (mm: number) => (mm >= 25 ? "wielkości orzecha włoskiego" : mm >= 15 ? "wielkości orzecha laskowego" : mm >= 9 ? "wielkości wiśni" : "wielkości groszku");

/** Zjawiska dnia — od najważniejszego. `historia` = poprzednie dni (do odwilży), liczone jeśli nie podane. */
export function zjawiskaDnia(lok: Lokalizacja, ziarno: number, d: DzienPogody, o: { godz?: number } = {}): Zjawisko[] {
  const out: Zjawisko[] = [];
  const m = d.mies + 1, dz = dataNr(d.nr).getDate();
  const dodaj = (kod: KodZjawiska, nazwa: string, ikona: string, waga: number, opis: string) => out.push({ kod, nazwa, ikona, waga, opis });
  const g = grad(lok, ziarno, d);
  if (g.grad) dodaj("grad", "Burza z gradem", "🌨️", 0.95, `burza z gradem ${opisGradu(g.srednicaMm)}`);
  else if (g.krupa) dodaj("krupa", "Krupa śnieżna", "🌨️", 0.35, "przelotne opady krupy śnieżnej");
  else if (d.rodzaj === "burza") dodaj("burza", "Burza", "⛈️", 0.55, "burza z wyładowaniami");
  if (d.rodzaj === "ulewa") dodaj("ulewa", "Ulewa", "🌧️", 0.6, `ulewa, ${Math.round(d.opad)} mm deszczu`);
  if (d.rodzaj === "sniezyca") dodaj("sniezyca", "Śnieżyca", "🌨️", 0.75, `śnieżyca, ${Math.round(d.swiezySnieg)} cm świeżego śniegu`);
  if (d.rodzaj === "marznacy") dodaj("golodz", "Gołoledź", "🧊", 0.85, "marznący deszcz — drogi i boiska pokryte lodem");
  // pierwszy śnieg sezonu
  if (d.swiezySnieg >= 0.5 || ((d.rodzaj === "snieg" || d.rodzaj === "sniezyca") && d.opad >= 0.5)) {
    const p = pierwszySniegSezonu(lok, ziarno, d.nr);
    if (p === d.nr) dodaj("pierwszySnieg", "Pierwszy śnieg", "❄️", 0.9, `pierwszy śnieg tej zimy${d.swiezySnieg >= 2 ? ` (${Math.round(d.swiezySnieg)} cm)` : ""}`);
  }
  // temperatura
  const tMaxOdcz = odczuwalna(d.tMax, d.wiatr, d.zachm, d.opad);
  if (d.tMax >= 33 || tMaxOdcz >= 35) dodaj("skwar", "Skwar", "🥵", 0.9, `skwar, do ${Math.round(d.tMax)}°C w cieniu`);
  else if (d.tMax >= 30) dodaj("upal", "Upał", "🥵", 0.7, `upał, do ${Math.round(d.tMax)}°C`);
  if (d.tMin <= -15) dodaj("mrozSiarczysty", "Siarczysty mróz", "🥶", 0.85, `siarczysty mróz, w nocy ${Math.round(d.tMin)}°C`);
  else if (d.tMax < 0) dodaj("mroz", "Dzień mroźny", "🥶", d.tMax <= -5 ? 0.55 : 0.3, `cały dzień mróz (${Math.round(d.tMin)}…${Math.round(d.tMax)}°C)`);
  const tg = tMinGrunt(d);
  // przymrozek: w okresie wegetacji (IV–V, IX–X), gdy średnia dobowa dodatnia, a noc mroźna
  const wegetacja = (m >= 4 && m <= 5) || (m >= 9 && m <= 10) || (m === 6 && dz <= 10);
  if (wegetacja && d.tSr > 2 && d.tMin <= 0) dodaj("przymrozek", "Przymrozek", "🌡️", 0.55, `przymrozek, ${Math.round(d.tMin)}°C nad ranem`);
  else if (wegetacja && d.tSr > 3 && tg <= 0) dodaj("przymrozekGrunt", "Przymrozek przy gruncie", "🌡️", 0.42, `przymrozek przy gruncie (${Math.round(tg)}°C przy trawie)`);
  if (m === 5 && dz >= 12 && dz <= 15 && (d.tMin <= 3 || tg <= 0)) dodaj("zimniOgrodnicy", "Zimni ogrodnicy", "🥶", 0.45, dz === 15 ? "„zimna Zośka” — chłodny poranek" : "„zimni ogrodnicy” — chłodne poranki w połowie maja");
  if (tg <= 0 && d.opad < 0.5 && d.zachm < 0.55 && d.pokrywa < 1 && !out.some((z) => z.kod === "przymrozek" || z.kod === "przymrozekGrunt")) dodaj("szron", "Szron", "❄️", (m >= 11 || m <= 3) ? 0.2 : 0.35, "rano biały szron na trawie");
  if (m === 9 && d.tMax >= 21 && d.zachm < 0.4 && d.opad < 0.5) dodaj("babieLato", "Babie lato", "🍂", 0.25, "babie lato — ciepło i pogodnie");
  // odwilż: po co najmniej 5 dniach mrozu dzień z tMax ≥ 3°C
  if (d.tMax >= 3 && (m >= 11 || m <= 3)) {
    const wst = przebieg(lok, ziarno, d.nr - 6, d.nr - 1);
    if (wst.filter((x) => x.tMax <= 0).length >= 5) dodaj("odwilz", "Odwilż", "💧", 0.55, `odwilż po mroźnych dniach (${Math.round(d.tMax)}°C)`);
  }
  // wiatr
  if (d.halny && d.porywy >= 60) dodaj("halny", "Halny", "🌬️", 0.7, `halny, porywy do ${d.porywy} km/h`);
  else if (d.porywy >= 90) dodaj("orkan", (m >= 10 || m <= 3) ? "Orkan" : "Wichura", "🌪️", 0.85, `porywy wiatru do ${d.porywy} km/h`);
  if (d.mglaCalyDzien) dodaj("mglaCalyDzien", "Mgła przez cały dzień", "🌫️", 0.45, "mgła nie podnosi się przez cały dzień");
  void o;
  return out.sort((a, b) => b.waga - a.waga);
}

/** Przerwa na schłodzenie (FIFA, protokół upałowy): odczuwalna w godzinie meczu ≥ 32°C → przerwy ok. 30. i 75. minuty. */
export function przerwaNaSchlodzenie(d: DzienPogody, godz: number): { jest: boolean; odczuwalna: number; temp: number } {
  const t = tempOGodzinie(d, godz), o = odczuwalna(t, d.wiatr, d.zachm, d.opad);
  return { jest: o >= 32, odczuwalna: o, temp: t };
}
