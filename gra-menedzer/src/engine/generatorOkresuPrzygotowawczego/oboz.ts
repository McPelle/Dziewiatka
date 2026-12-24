// Oferty obozów / zgrupowań — kompozycyjnie: miejsce (osrodki.ts) × długość × standard × termin, wg szczebla, budżetu,
// pory roku i terminów (kluby w eliminacjach UEFA latem nie wyjeżdżają daleko; zima w kraju = hala i sztuczna murawa).
import type { Klub, StanGry } from "../types";
import { MIEJSCA, klimatZagr, zagraniczne, type Miejsce } from "./osrodki";
import { profil, type Rodzaj } from "./szczeble";
import type { OfertaObozu } from "./typy";
import { calk, rng, tasuj, ziarnoKariery } from "./los";

const zaokr = (x: number, n = 100) => Math.round(x / n) * n;

/** Premia kondycji obozu na dzień (MODEL GRY): zagranica 2 / kraj 1,4, + 0,8 wysokość ≥ 600 m, + 0,4 góry. */
export const efektKondycjiMiejsca = (m: Miejsce): number => (zagraniczne(m) ? 2 : 1.4) + ((m.wysokosc ?? 0) >= 600 ? 0.8 : 0) + (m.region === "gory" ? 0.4 : 0);

/** Koszt obozu (zł): osobodni × grupa + transport + organizacja sparingów (sędziowie, boiska), z rabatem za standard. */
export function kosztObozu(m: Miejsce, dni: number, grupa: number, standard: number): number {
  const transport = zagraniczne(m) ? (m.przelot ? m.przelot : 380) : (m.dojazd ?? 3) * 45;
  return zaokr(grupa * (m.osobodzien * standard * dni + transport) + (zagraniczne(m) ? 4500 : 800) * Math.max(1, Math.round(dni / 4)));
}

function pogodaOpis(m: Miejsce, rodzaj: Rodzaj): string {
  if (zagraniczne(m)) { const c = klimatZagr(m, rodzaj === "zima" ? 0 : 6); return rodzaj === "zima" ? `ok. ${c.t + 5}°C w dzień, boiska z naturalną murawą` : `ok. ${c.t + 6}°C w dzień${(m.wysokosc ?? 0) >= 700 ? ", chłodne noce w górach" : ""}`; }
  return rodzaj === "zima" ? (m.hala ? "zima w kraju — hala i boisko ze sztuczną murawą, zajęcia na śniegu" : "zima w kraju — sztuczna murawa, ryzyko odwołań przez śnieg") : m.region === "morze" ? "lato nad morzem — biegi po plaży, upał łagodzi bryza" : m.region === "gory" ? "lato w górach — chłodniej, trening wytrzymałościowy pod górę" : "lato w kraju — przy upale treningi rano i wieczorem";
}

/** Oferty obozów dla klubu (3–6, różne budżety). Deterministyczne z ziarna kariery, sezonu i klubu. */
export function ofertyObozow(s: StanGry, k: Klub, rodzaj: Rodzaj, dniPrzyg: number, dniUrlopu: number, wEuropie: boolean): OfertaObozu[] {
  const p = profil(k.poziom); const r = rng(ziarnoKariery(s), "oferty", s.sezon, rodzaj, k.id);
  const out: OfertaObozu[] = [];
  const pasuje = (m: Miejsce) => m.pory.includes(rodzaj) && k.poziom >= m.minPoziom && k.poziom <= m.maxPoziom;
  const zagrMozliwe = p.zagr[rodzaj] > 0 && !(wEuropie && rodzaj === "lato");
  const pula = tasuj(MIEJSCA.filter(pasuje), r);
  const zagr = zagrMozliwe ? pula.filter(zagraniczne).slice(0, k.poziom <= 2 ? 3 : 2) : [];
  const kraj = pula.filter((m) => !zagraniczne(m) && m.id !== "lokalny").slice(0, k.poziom <= 3 ? 3 : 2);
  const lokalny = MIEJSCA.find((m) => m.id === "lokalny")!;
  const wybrane = [...zagr, ...kraj, ...(k.poziom >= 4 ? [lokalny] : [])];
  const maxDni = Math.max(1, dniPrzyg - 6);
  const amator = !p.zawodowy;
  for (const m of wybrane) {
    let dni = Math.min(maxDni, calk(r, p.dniObozu[0], p.dniObozu[1]) + (zagraniczne(m) && rodzaj === "zima" ? 2 : 0));
    if (m.id === "lokalny") dni = Math.min(dni, 3);
    if (wEuropie && rodzaj === "lato") dni = Math.min(dni, 6);
    const standard = 0.85 + r() * 0.35;
    const grupa = p.grupa;
    const koszt = kosztObozu(m, dni, grupa, standard);
    const doplata = amator && k.poziom >= 4 ? zaokr(koszt * (0.25 + r() * 0.35)) : 0;
    const zag = zagraniczne(m);
    const wys = (m.wysokosc ?? 0) >= 600;
    const efekty = {
      kondycja: efektKondycjiMiejsca(m), // wspólne z klubami AI (ai.ts: efektPrzygotowanAI)
      zgranie: zag ? 4 : m.id === "lokalny" ? 2.5 : 3,
      morale: zag ? 2 : m.region === "morze" || m.region === "kurort" ? 1.2 : m.region === "gory" ? 0 : 0.6,
      rozwoj: zag ? (rodzaj === "zima" ? 0.45 : 0.38) : wys ? 0.33 : 0.27,
    };
    const od = Math.max(dniUrlopu + (k.poziom <= 2 ? 5 : 8), Math.min(dniUrlopu + Math.floor(dniPrzyg * 0.35), dniUrlopu + dniPrzyg - dni - 4));
    const miasto = m.miasto || k.miasto;
    out.push({
      id: `gen:${m.id}:${dni}`, miejsceId: m.id, miasto, kraj: m.kraj, zagr: zag, dni, koszt, kosztKlubu: koszt - doplata, doplataZawodnikow: doplata,
      nazwa: m.id === "lokalny" ? `Zgrupowanie weekendowe (${dni} ${dni === 1 ? "dzień" : "dni"})` : `${zag ? "Obóz zagraniczny" : "Obóz krajowy"}: ${miasto}${zag ? ` (${m.kraj})` : ""}`,
      baza: m.obiekt, transport: zag ? (m.przelot ? "samolot czarterowy" : "autokar (ok. 10–14 h)") : `autokar (${m.dojazd ?? 1} h)`,
      opis: `${duza(m.obiekt)}. ${duza(pogodaOpis(m, rodzaj))}.${doplata ? " Część kosztów pokrywają zawodnicy." : ""}`,
      efekty, sparingiNaMiejscu: zag ? (k.poziom <= 2 ? calk(r, 3, 4) : 2) : m.id === "lokalny" ? (dni >= 2 ? 1 : 0) : calk(r, 1, 2),
      pogoda: pogodaOpis(m, rodzaj), hala: !!m.hala, wysokosc: m.wysokosc, od,
    });
  }
  // zawsze opcja „bez obozu — treningi na miejscu” (koszt zerowy)
  out.push({ id: "gen:dom:0", miejsceId: "dom", miasto: k.miasto, kraj: "Polska", zagr: false, dni: 0, koszt: 0, kosztKlubu: 0, doplataZawodnikow: 0,
    nazwa: "Bez obozu — przygotowania na miejscu", baza: k.poziom >= 5 ? "własne boisko i pobliskie boisko ze sztuczną murawą" : "własne boiska i siłownia", transport: "—",
    opis: rodzaj === "zima" ? "Zero kosztów; zimą zajęcia na sztucznej murawie i w hali, część treningów odwołana przez pogodę." : "Zero kosztów; zawodnicy śpią w domach, treningi po pracy.",
    efekty: { kondycja: 0, zgranie: 0, morale: 0, rozwoj: 0 }, sparingiNaMiejscu: 0, pogoda: "", hala: false, od: dniUrlopu });
  return out;
}

const duza = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
