// Warunki meczu: pogoda w godzinie rozpoczęcia + stan boiska + decyzja sędziego (regulamin) + skutki dla gry i dla 3D.
//
// Realia przepisów (Przepisy gry IFAB/PZPN i regulaminy rozgrywek PZPN/ZPN):
// – o zdatności boiska do gry decyduje wyłącznie sędzia, po kontroli przed meczem (z kierownikami drużyn; sprawdza
//   odbicie i toczenie piłki, widoczność linii, kałuże, zmarzlinę) — gospodarz nie może sam „odwołać" meczu;
// – mecz nierozegrany z powodu niezdatności boiska / warunków atmosferycznych: nowy termin wyznacza organ prowadzący
//   rozgrywki (Ekstraklasa — Komisja Ligi, I–II liga — PZPN, III liga i niżej — wydział gier ZPN/podokręgu), zwykle
//   najbliższy wolny termin w środku tygodnia; późną jesienią w ligach amatorskich często dopiero wiosną;
// – gęsta mgła: sędzia musi widzieć obie bramki ze środka boiska — inaczej czeka, a potem przerywa lub nie rozpoczyna;
// – burza: zawodnicy schodzą do szatni, gra wraca po ustaniu wyładowań (zwykle ≥30 min);
// – upał: przerwy na schłodzenie / nawodnienie (ok. 30. i 75. minuty) przy bardzo wysokiej temperaturze.
import type { Lokalizacja } from "./klimat";
import { okno, tempOGodzinie, type DzienPogody, dataNr } from "./przebieg";
import { profilBoiska, stanBoiska, type Nawierzchnia, type ProfilBoiska, type StanBoiska } from "./boisko";
import { hashTekstu, u01 } from "./szum";

export type KodPogody = "slonce" | "pochmurno" | "wiatr" | "deszcz" | "sztorm" | "snieg" | "mroz" | "mgla" | "upal";
export type Widok3D = "slonce" | "deszcz" | "snieg" | "mgla";

export interface DecyzjaMeczu {
  odbywa: boolean;
  /** mecz przeniesiony na zastępcze boisko ze sztuczną nawierzchnią */ naSztucznej?: boolean;
  powod?: string; tekst?: string;
  /** termin zastępczy (tekst) i dzień (nr) — gdy przełożony */ termin?: string; terminNr?: number; naWiosne?: boolean;
  /** opóźnienie rozpoczęcia (min) — mgła, burza */ opoznienie?: number;
}

export interface WarunkiMeczu {
  nr: number; godz: string; miasto: string;
  dzien: DzienPogody;
  temp: number; // °C w chwili rozpoczęcia
  kod: KodPogody; nazwa: string; ikona: string;
  /** czy pada w trakcie meczu */ padaWMeczu: boolean;
  opis: string; // jednozdaniowy opis aury
  boisko: StanBoiska; profil: ProfilBoiska;
  decyzja: DecyzjaMeczu;
  przerwy: string[];
  // skutki dla gry (kompatybilne z dotychczasowym interfejsem Pogoda)
  gole: number; frek: number; atut: number;
  /** mnożnik ryzyka kontuzji dla silnika meczu (zastępuje stały mnożnik nawierzchni) */ kontuzje: number;
  /** dodatkowy ubytek kondycji po meczu */ zmeczenie: number;
  widok3d: Widok3D;
}

const IKONY: Record<KodPogody, string> = { upal: "🥵", slonce: "☀️", pochmurno: "☁️", wiatr: "🌬️", deszcz: "🌧️", sztorm: "🌊", snieg: "❄️", mroz: "🥶", mgla: "🌫️" };
const MIES = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
const DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
export const fmtNr = (nr: number) => { const d = dataNr(nr); return `${DNI[d.getDay()]} ${d.getDate()} ${MIES[d.getMonth()]}`; };

/** Klasyfikacja aury w godzinie meczu → kod (zbiór kodów jak w pogoda.ts, żeby UI i 3D działały bez zmian) + polska nazwa. */
export function klasyfikuj(lok: Lokalizacja, d: DzienPogody, godz: number, ziarno: number): { kod: KodPogody; nazwa: string; pada: boolean; temp: number; mglaMecz: 0 | 1 | 2 } {
  const temp = tempOGodzinie(d, godz);
  // czy opad trafia w godziny meczu (opad dobowy nie musi padać o 15:00)
  const pada = d.opad >= 1 && u01(ziarno, 31, d.nr, lok.id) < Math.min(0.95, 0.35 + d.opad / 14 + (d.rodzaj === "burza" ? 0.1 : 0));
  // mgła o tej porze: poranna podnosi się do południa; utrzymuje się przy inwersji albo wraca wieczorem jesienią
  const wieczorJesien = godz >= 17 && (d.mies >= 9 || d.mies <= 2);
  const mglaMecz: 0 | 1 | 2 = d.mgla === 0 ? 0 : d.mglaCalyDzien ? d.mgla : godz < 12 ? d.mgla : wieczorJesien && u01(ziarno, 32, d.nr, lok.id) < 0.5 ? 1 : 0;
  const morze = lok.morze < 15;
  if (pada) {
    if (d.rodzaj === "burza") return { kod: "deszcz", nazwa: d.porywy >= 70 ? "Burza z nawałnicą" : "Burza", pada, temp, mglaMecz };
    if (d.rodzaj === "sniezyca") return { kod: "snieg", nazwa: d.porywy >= 50 ? "Zamieć śnieżna" : "Śnieżyca", pada, temp, mglaMecz };
    if (d.rodzaj === "snieg") return { kod: "snieg", nazwa: d.opad >= 4 ? "Intensywne opady śniegu" : "Prószy śnieg", pada, temp, mglaMecz };
    if (d.rodzaj === "deszczSnieg") return { kod: temp <= 1 ? "snieg" : "deszcz", nazwa: "Deszcz ze śniegiem", pada, temp, mglaMecz };
    if (d.rodzaj === "marznacy") return { kod: "deszcz", nazwa: "Marznący deszcz", pada, temp, mglaMecz };
    if (d.porywy >= 70) return { kod: "sztorm", nazwa: morze ? "Sztorm znad morza z deszczem" : "Wichura z deszczem", pada, temp, mglaMecz };
    if (d.rodzaj === "ulewa") return { kod: "deszcz", nazwa: "Ulewa", pada, temp, mglaMecz };
    if (d.rodzaj === "przelotny") return { kod: "deszcz", nazwa: "Przelotny deszcz", pada, temp, mglaMecz };
    return { kod: "deszcz", nazwa: d.opad >= 8 ? "Ulewny deszcz" : d.opad < 3 ? "Kropi deszcz" : "Deszcz", pada, temp, mglaMecz };
  }
  if (d.porywy >= 75) return { kod: "sztorm", nazwa: d.halny ? "Halny" : morze ? "Sztorm znad morza" : "Wichura", pada, temp, mglaMecz };
  if (mglaMecz === 2) return { kod: "mgla", nazwa: "Gęsta mgła", pada, temp, mglaMecz };
  if (mglaMecz === 1) return { kod: "mgla", nazwa: wieczorJesien ? "Mgła znad rzeki" : "Mgła", pada, temp, mglaMecz };
  if (temp >= 30) return { kod: "upal", nazwa: temp >= 33 ? "Skwar" : "Upał", pada, temp, mglaMecz };
  if (temp <= -10) return { kod: "mroz", nazwa: "Siarczysty mróz", pada, temp, mglaMecz };
  if (temp <= -4 || d.tMax <= -3) return { kod: "mroz", nazwa: "Mróz", pada, temp, mglaMecz };
  if (d.halny && d.porywy >= 55) return { kod: "wiatr", nazwa: "Halny", pada, temp, mglaMecz };
  if (d.porywy >= 45) return { kod: "wiatr", nazwa: morze ? "Silny wiatr od morza" : "Silny wiatr", pada, temp, mglaMecz };
  if (d.opad >= 1) return { kod: "pochmurno", nazwa: "Po opadach, pochmurno", pada, temp, mglaMecz };
  if (d.opad > 0) return { kod: "pochmurno", nazwa: "Mżawka", pada, temp, mglaMecz };
  if (d.zachm < 0.35) return { kod: "slonce", nazwa: temp <= 3 ? "Pogodnie i mroźno" : temp >= 24 ? "Ciepło i słonecznie" : "Słonecznie", pada, temp, mglaMecz };
  if (d.zachm < 0.6) return { kod: "slonce", nazwa: "Przejaśnienia", pada, temp, mglaMecz };
  return { kod: "pochmurno", nazwa: temp <= 4 ? "Szaro i zimno" : "Pochmurno", pada, temp, mglaMecz };
}

/** Organ wyznaczający termin zastępczy (wg szczebla). */
export function organRozgrywek(poziom: number, zpnSkrot?: string): string {
  if (poziom <= 1) return "Komisja Ligi Ekstraklasy";
  if (poziom <= 3) return "Wydział Rozgrywek PZPN";
  return `Wydział Gier ${zpnSkrot ?? "ZPN"}`;
}
/** Końcówka czasownika w czasie przeszłym zgodna z rodzajem organu („Komisja wyznaczyła", „Wydział wyznaczył"). */
const zr = (organ: string, m: string, z: string) => (/^Komisja/.test(organ) ? z : m);

export interface ParametryMeczu {
  ziarno: number; lok: Lokalizacja; nr: number; godz: string;
  klubId: string; poziom: number; murawa?: Nawierzchnia;
  /** gospodarz odśnieżył boisko (wydarzenie / akcja) */ odsniezone?: boolean;
  /** nazwisko sędziego (stała tendencja: jeden przekłada chętniej, inny gra „do końca") */ sedzia?: string;
  zpnSkrot?: string;
  /** czy szukać terminu zastępczego (w symulacji tła — pomijamy, by było szybciej) */ zTerminem?: boolean;
}

/** Pełne warunki meczu (deterministyczne dla miejsca, dnia, klubu i ziarna świata). */
export function warunkiMeczu(p: ParametryMeczu): WarunkiMeczu {
  const { lok, nr, poziom } = p;
  const d = okno(lok, p.ziarno, nr, nr)[0];
  const h = Number(p.godz.slice(0, 2)) || 15;
  const kl = klasyfikuj(lok, d, h, p.ziarno);
  const profil = profilBoiska(p.klubId, poziom, p.murawa);
  const boisko = stanBoiska(profil, d, poziom, p.odsniezone);
  const przerwy: string[] = [];
  const zm = hashTekstu(`${p.klubId}|${nr}`);
  // ——— decyzja sędziego ———
  const sur = p.sedzia ? (hashTekstu(p.sedzia) % 1000) / 1000 : u01(zm, 41);
  const prog = 0.36 + (sur - 0.5) * 0.14 + (poziom <= 3 ? 0.04 : 0); // zawodowe ligi ostrożniej (zdrowie piłkarzy, transmisja)
  let decyzja: DecyzjaMeczu = { odbywa: true };
  // [rozgrywki] 2.1.22 (d2): odwołania — zimowe stany płyty (śnieg, lód, zmrożony / rozmarzający grunt) cięższe, deszczowe (kałuże,
  // błoto) lżejsze: letnia ulewa zwykle tylko opóźnia mecz, boisko pod wodą — nadal odwołanie. MODEL (brak oficjalnych statystyk przełożeń).
  const ZIMA_B = ["zasniezona", "oblodzona", "zmrozona", "rozmarzajaca"], DESZCZ_B = ["kaluze", "blotnista", "ciezka"];
  const progB = prog + (ZIMA_B.includes(boisko.kod) ? 0.1 : DESZCZ_B.includes(boisko.kod) ? -0.1 : 0);
  const nieDoGry = boisko.grywalnosc < progB;
  // letnia nawałnica (V–IX): woda zwykle schodzi w godzinę — sędzia opóźnia rozpoczęcie zamiast odwołać (MODEL; odwołanie w 35%)
  const letniaWoda = nieDoGry && boisko.kod === "zalana" && d.mies >= 5 && d.mies <= 9 && u01(zm, 47) >= 0.35;
  if (letniaWoda) {
    decyzja = { odbywa: true, opoznienie: 30 + Math.round(u01(zm, 48) * 3) * 10, tekst: "Po nawałnicy płyta stała w wodzie — sędzia opóźnił rozpoczęcie, aż woda zeszła z boiska; gra na ciężkiej, rozmiękłej murawie." };
  } else if (nieDoGry) {
    // niższe ligi: wniosek o zmianę obiektu na sztuczną nawierzchnię (zgoda wydziału gier i rywala) zamiast przekładania
    const sztuczneOk = profil.zastepczeSztuczne && boisko.kod !== "zasniezona" && poziom >= 4 && u01(zm, 42) < 0.55;
    if (sztuczneOk) decyzja = { odbywa: true, naSztucznej: true, powod: boisko.nazwa, tekst: `Murawa nie nadaje się do gry (${boisko.nazwa}) — za zgodą wydziału gier i rywala mecz przeniesiono na pobliskie boisko ze sztuczną nawierzchnią.` };
    else decyzja = { odbywa: false, powod: boisko.nazwa, tekst: `Sędzia po komisyjnej kontroli boiska z kierownikami drużyn uznał płytę za niezdatną do gry (${boisko.opis}).` };
  } else if (kl.mglaMecz === 2 && d.mglaCalyDzien && u01(zm, 43) < 0.75) {
    decyzja = { odbywa: false, powod: "gęsta mgła", tekst: "Gęsta mgła — ze środka boiska nie widać żadnej z bramek. Sędzia odczekał 45 minut, po czym odwołał zawody." };
  } else if (kl.mglaMecz === 2) {
    decyzja = { odbywa: true, opoznienie: 15 + Math.round(u01(zm, 44) * 3) * 10, tekst: "Mgła opóźniła rozpoczęcie — sędzia czekał, aż ze środka będą widoczne obie bramki." };
  } else if (d.porywy >= 100) {
    decyzja = { odbywa: false, powod: "wichura", tekst: `Porywy wiatru do ${d.porywy} km/h — ze względów bezpieczeństwa (przewracające się bramki, konstrukcje trybun) sędzia nie dopuścił do gry.` };
  }
  if (decyzja.odbywa && kl.pada && d.rodzaj === "burza") {
    if (u01(zm, 45) < 0.05) decyzja = { odbywa: false, powod: "burza", tekst: "Burza nad stadionem nie ustępowała — po godzinie oczekiwania w szatniach sędzia zakończył zawody bez dokończenia gry." };
    else przerwy.push(`przerwa burzowa: zawodnicy zeszli do szatni na ok. ${30 + Math.round(u01(zm, 46) * 3) * 10} min (wyładowania w pobliżu stadionu)`);
  }
  if (decyzja.odbywa && kl.temp >= 30) przerwy.push(kl.temp >= 32 ? "przerwy na schłodzenie ok. 30. i 75. minuty (upał)" : "przerwy na uzupełnienie płynów w każdej połowie");
  // termin zastępczy
  if (!decyzja.odbywa && p.zTerminem !== false) {
    const t = terminZastepczy(p, nr);
    decyzja = { ...decyzja, termin: t.termin, terminNr: t.terminNr, naWiosne: t.naWiosne, tekst: `${decyzja.tekst} ${t.tekstTerminu}` };
  }
  // ——— skutki dla gry ———
  let gole = 1, frek = 1, atut = 1, kontuzje = boisko.kontuzje, zmeczenie = boisko.zmeczenie;
  const kod = kl.kod, n = kl.nazwa;
  if (kod === "deszcz") { gole *= /Ulew|nawałnic/.test(n) ? 0.9 : /Burza/.test(n) ? 0.92 : 0.97; frek *= /Ulew|Burza/.test(n) ? 0.76 : /Kropi|Przelot/.test(n) ? 0.92 : 0.85; atut *= 0.98; }
  if (kod === "snieg") { gole *= /Śnieżyca|Zamieć|Intensywne/.test(n) ? 0.82 : 0.9; frek *= /Śnieżyca|Zamieć/.test(n) ? 0.66 : 0.8; atut *= 0.93; kontuzje *= 1.05; }
  if (kod === "sztorm") { gole *= 0.84; frek *= 0.72; atut *= 0.92; }
  if (kod === "wiatr") { gole *= 0.95; frek *= 0.96; atut *= 0.97; }
  if (kod === "mgla") { gole *= kl.mglaMecz === 2 ? 0.86 : 0.93; frek *= 0.9; atut *= 0.9; }
  if (kod === "upal") { gole *= kl.temp >= 33 ? 0.89 : 0.93; frek *= 0.93; atut *= 0.97; zmeczenie += kl.temp >= 33 ? 6 : 4; kontuzje *= 1.06; }
  if (kod === "mroz") { gole *= kl.temp <= -10 ? 0.88 : 0.93; frek *= kl.temp <= -10 ? 0.7 : 0.82; atut *= 0.96; kontuzje *= 1.08; }
  if (kod === "slonce" && kl.temp >= 12 && kl.temp <= 27) frek *= 1.05;
  if (kod === "pochmurno" && kl.temp <= 3) frek *= 0.92;
  if (decyzja.naSztucznej) { gole *= 1.0; atut *= 0.94; frek *= 0.75; kontuzje = Math.max(1, kontuzje * 0.8); zmeczenie = Math.min(zmeczenie, 2); }
  else { gole *= boisko.gole; atut *= boisko.atut; }
  if (boisko.kod === "zasniezona" || boisko.kod === "zmrozona" || boisko.kod === "oblodzona") frek *= 0.9;
  // niższe ligi: gospodarz zna swoje „kartoflisko" — atut rośnie na ciężkim boisku tylko na naturalnej trawie i niskim szczeblu
  if (poziom <= 3 && atut > 1) atut = 1 + (atut - 1) * 0.4;
  const widok3d: Widok3D = kod === "mgla" ? "mgla" : kod === "snieg" || (boisko.snieg >= 2 && !decyzja.naSztucznej) ? "snieg" : (kod === "deszcz" || kod === "sztorm") && kl.pada ? "deszcz" : "slonce";
  const opis = opisAury(lok, d, kl.temp, kl.nazwa, boisko, decyzja);
  return {
    nr, godz: p.godz, miasto: lok.miasto, dzien: d, temp: kl.temp, kod, nazwa: kl.nazwa, ikona: IKONY[kod], padaWMeczu: kl.pada, opis,
    boisko, profil, decyzja, przerwy,
    gole: r2(Math.max(0.7, Math.min(1.05, gole))), frek: r2(Math.max(0.55, Math.min(1.08, frek))), atut: r2(Math.max(0.85, Math.min(1.08, atut))),
    kontuzje: r2(kontuzje), zmeczenie: Math.round(zmeczenie), widok3d,
  };
}
const r2 = (x: number) => Math.round(x * 100) / 100;

function opisAury(lok: Lokalizacja, d: DzienPogody, temp: number, nazwa: string, b: StanBoiska, dec: DecyzjaMeczu): string {
  const cz: string[] = [`${nazwa}, ${temp}°C`];
  if (d.opad >= 1) cz.push(`opad ${Math.round(d.opad)} mm`);
  if (d.porywy >= 45) cz.push(`porywy do ${d.porywy} km/h${d.halny ? " (halny)" : ""}`);
  if (d.pokrywa >= 1 && lok) cz.push(`pokrywa śnieżna ${Math.round(d.pokrywa)} cm`);
  cz.push(dec.naSztucznej ? "gra na zastępczej sztucznej nawierzchni" : `boisko: ${b.nazwa}`);
  return cz.join(" · ");
}

/**
 * Termin zastępczy: najbliższa środa (lub czwartek) za 4–11 dni, w którą boisko według prognozy nada się do gry.
 * Późną jesienią (od połowy listopada) w ligach amatorskich zaległość przechodzi na wiosnę — jak w realnych terminarzach ZPN.
 */
export function terminZastepczy(p: ParametryMeczu, nrMeczu: number): Pick<DecyzjaMeczu, "termin" | "terminNr" | "naWiosne"> & { tekstTerminu: string } {
  const d0 = dataNr(nrMeczu), m = d0.getMonth(), dz = d0.getDate();
  const organ = organRozgrywek(p.poziom, p.zpnSkrot);
  const pozno = (m === 10 && dz >= 12) || m === 11;
  if (pozno && p.poziom >= 4) return { naWiosne: true, termin: "wiosna", tekstTerminu: `${organ} ${zr(organ, "przeniósł", "przeniosła")} zaległy mecz na wiosnę — termin zostanie wyznaczony przed startem rundy rewanżowej.` };
  const profil = profilBoiska(p.klubId, p.poziom, p.murawa);
  const kand: number[] = [];
  for (let k = 3; k <= 12; k++) { const dd = dataNr(nrMeczu + k); if (dd.getDay() === 3 || (dd.getDay() === 4 && p.poziom >= 4)) kand.push(nrMeczu + k); }
  const dni = okno(p.lok, p.ziarno, nrMeczu + 1, nrMeczu + 12);
  for (const nr of kand) {
    const d = dni[nr - nrMeczu - 1];
    const b = stanBoiska(profil, d, p.poziom);
    if (b.grywalnosc >= 0.5) {
      const t = fmtNr(nr);
      return { termin: t, terminNr: nr, tekstTerminu: `${organ} ${zr(organ, "wyznaczył", "wyznaczyła")} termin zastępczy: ${t}${p.poziom <= 3 ? ", 18:00" : ", 16:00"}.` };
    }
  }
  return { naWiosne: p.poziom >= 3 && (m >= 9 || m <= 1), termin: "do ustalenia", tekstTerminu: `${organ}: termin zastępczy zostanie wyznaczony, gdy pozwolą warunki — boisko wciąż nie nadaje się do gry.` };
}
