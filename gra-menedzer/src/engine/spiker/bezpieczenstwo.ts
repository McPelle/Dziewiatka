// S3 i S4 (2.1.18) — spiker i bezpieczeństwo: komunikaty przy racach, rzucaniu przedmiotów, wtargnięciu, zadymie i treściach
// dyskryminacyjnych. Każdy skutek, o którym mówi spiker, ma przepis w PRZEPISY_SPIKERA (źródło tylko tu i w README, nie w grze).
// Kary klubów i sankcje liczą istniejące moduły (bezpieczenstwo.ts, generatorDyscypliny) — tu ich nie dublujemy.
// Procedura przeciw rasizmowi: UEFA (rozgrywki UEFA) i PZPN (1., 2. i 3. Liga); inne rozgrywki — apel spikera, kara z RD art. 67.
// Lekki moduł (bez importów silnika meczu) — używa go bezpieczenstwo.ts (raport po meczu, oba silniki) i scena 3D (głos spikera).
import type { StanGry } from "../types";
import { haszDna } from "../dna";
import { szczebelPoziomu } from "../obsadaSedziowska";
import { JEZYKI } from "./jezyki";

export interface PrzepisSpikera { tresc: string; zrodlo: string }
const UBIM = "Ustawa z 20.03.2009 o bezpieczeństwie imprez masowych (t.j. Dz.U. 2023 poz. 616)";
/** Katalog przepisów, na które powołuje się spiker (każdy skutek w komunikacie → jeden wpis). */
export const PRZEPISY_SPIKERA = {
  pirotechnika: { tresc: "wnoszenie lub posiadanie na imprezie masowej wyrobów pirotechnicznych — grzywna (min. 180 stawek dziennych), ograniczenie wolności albo pozbawienie wolności od 3 miesięcy do 5 lat", zrodlo: `${UBIM}, art. 59 ust. 1` },
  przedmioty: { tresc: "rzucanie przedmiotu mogącego zagrozić życiu, zdrowiu lub bezpieczeństwu osób — grzywna (min. 120 stawek dziennych), ograniczenie wolności albo pozbawienie wolności do 2 lat", zrodlo: `${UBIM}, art. 60 ust. 2` },
  wtargniecie: { tresc: "wdarcie się na teren zawodów w czasie masowej imprezy sportowej — grzywna (min. 180 stawek dziennych), ograniczenie wolności albo pozbawienie wolności do 3 lat", zrodlo: `${UBIM}, art. 60 ust. 1` },
  zaslanianie: { tresc: "zasłanianie twarzy w celu uniemożliwienia rozpoznania — ograniczenie wolności albo grzywna (min. 2000 zł)", zrodlo: `${UBIM}, art. 57a` },
  polecenia: { tresc: "niewykonanie polecenia służb porządkowych lub informacyjnych — ograniczenie wolności albo grzywna (min. 2000 zł)", zrodlo: `${UBIM}, art. 54 ust. 1` },
  prowokowanie: { tresc: "prowokowanie kibiców do działań zagrażających bezpieczeństwu — grzywna (min. 180 stawek dziennych) albo ograniczenie wolności", zrodlo: `${UBIM}, art. 61` },
  sedzia: { tresc: "sędzia przerywa, wstrzymuje lub kończy zawody z powodu ingerencji z zewnątrz (np. przedmiot rzucony przez widza)", zrodlo: "IFAB, Przepisy Gry (wydanie bieżące, theifab.com), Przepis 5.3 — ingerencja z zewnątrz" },
  wojewodaSektory: { tresc: "przy negatywnej ocenie bezpieczeństwa wojewoda może zakazać imprezy z udziałem publiczności na całym obiekcie lub w wydzielonych sektorach", zrodlo: `${UBIM}, art. 34 ust. 1 pkt 1` },
  wojewodaPrzerwanie: { tresc: "wojewoda może przerwać imprezę masową, gdy jej dalszy przebieg zagraża życiu lub zdrowiu, a działania organizatora są niewystarczające", zrodlo: `${UBIM}, art. 34a ust. 1` },
  dyskryminacjaKlub: { tresc: "treści dyskryminacyjne kibiców — kara dla klubu (co najmniej 5 000 zł) i ewentualne odjęcie punktów", zrodlo: "Regulamin Dyscyplinarny PZPN (styczeń 2026), art. 67 § 1–2" },
  uefa3kroki: { tresc: "zachowania rasistowskie: 1) sędzia przerywa grę i prosi o komunikat przez nagłośnienie, 2) zawieszenie meczu na rozsądny czas (np. 5–10 minut), drużyny w szatniach, kolejny komunikat, 3) po uzgodnieniu ze służbami — zakończenie meczu", zrodlo: "UEFA Safety and Security Regulations, Annex B pkt 6; UEFA, „Empowering referees to act against racism: UEFA's three-step procedure” (15.10.2019)" },
  pzpn3kroki: { tresc: "zdarzenia rasistowskie, ksenofobiczne, skrajnie obraźliwe: 1) sędzia wstrzymuje grę, spiker wzywa do zaprzestania, 2) sędzia wstrzymuje mecz, drużyny do szatni, kolejne oświadczenie spikera, 3) po konsultacji z Delegatem Meczowym PZPN — definitywne zakończenie meczu", zrodlo: "Regulamin rozgrywek 1. Ligi, 2. Ligi i 3. Ligi PZPN 2025/2026, art. 3 ust. 10–11" },
  uefaWalkower: { tresc: "mecz zawieszony przez sędziego z powodu zachowań rasistowskich może zostać uznany za walkower; mecz, którego nie da się rozegrać w całości, przegrywa klub odpowiedzialny — 0:3, chyba że wynik z boiska jest dla niego mniej korzystny (wtedy wynik zostaje)", zrodlo: "UEFA Disciplinary Regulations, edycja 2026 (i 2024), art. 14 ust. 4 oraz art. 27 ust. 1 i ust. 4 lit. a" },
  zatrzymanieKibicow: { tresc: "zatrzymanie kibiców w stadionie ogłasza się przez nagłośnienie w ich języku i powtarza przed końcem meczu", zrodlo: "UEFA Safety and Security Regulations, art. 46" },
} satisfies Record<string, PrzepisSpikera>;
export type KodPrzepisuSpikera = keyof typeof PRZEPISY_SPIKERA;

export type PodstawaProcedury = "uefa" | "pzpn" | "apel";
export interface ProceduraDyskryminacji { podstawa: PodstawaProcedury; krok: 1 | 2 | 3; minutPrzerwy?: number; przepisy: KodPrzepisuSpikera[]; /** krok 3: czyi kibice — klub odpowiedzialny (UEFA DR art. 27) */ odpowiada?: "gospodarzy" | "gosci" }
/** Zdarzenie dyskryminacyjne w meczu (podzbiór Incydent z bezpieczenstwo.ts — bez importu, moduł lekki). */
export interface ZdarzenieProcedury { min: number; sektor: "gospodarzy" | "gosci"; opanowany: boolean; dyskryminacja?: boolean }

/** Która procedura obowiązuje: rozgrywki UEFA — UEFA; 1., 2. i 3. Liga — regulamin PZPN; pozostałe (brak odczytanego przepisu
 *  o procedurze) — apel spikera i kara z Regulaminu Dyscyplinarnego. */
export function podstawaProcedury(s: StanGry, poziom: number, puchar?: { nazwa: string }): PodstawaProcedury {
  if (puchar && /Liga (Mistrzów|Europy|Konferencji)|UEFA/.test(puchar.nazwa)) return "uefa";
  if (puchar) return "apel";
  let sz = ""; try { sz = szczebelPoziomu(s, poziom); } catch { /* */ }
  return sz === "1liga" || sz === "2liga" || sz === "3liga" ? "pzpn" : "apel";
}

/** Krok procedury: zdarzenie opanowane po pierwszym komunikacie — krok 1; nieopanowane — krok 2 (bez nowego losowania:
 *  stan „opanowany” pochodzi z silnika incydentów). Krok 3 (zakończenie meczu) — tylko rozgrywki UEFA: gdy po kroku 2
 *  (wznowienie gry) w tym samym meczu znów są nieopanowane zachowania dyskryminacyjne. Wynik takiego meczu rozstrzyga
 *  UEFA DR art. 27 (walkowerUefa). PZPN: regulamin opisuje krok 3, ale wynik zostawia organowi dyscyplinarnemu (RD art. 67
 *  § 1 pkt 1 lit. b: walkower jako jedna z możliwych kar) — bez reguły w źródle gra zatrzymuje się na kroku 2. */
export function proceduraDyskryminacji(s: StanGry, o: { poziom: number; puchar?: { nazwa: string }; klucz: string; opanowany: boolean; poKroku2?: boolean; sektor?: "gospodarzy" | "gosci" }): ProceduraDyskryminacji {
  const podstawa = podstawaProcedury(s, o.poziom, o.puchar);
  const przepisy: KodPrzepisuSpikera[] = podstawa === "uefa" ? ["uefa3kroki"] : podstawa === "pzpn" ? ["pzpn3kroki", "dyskryminacjaKlub"] : ["dyskryminacjaKlub"];
  if (podstawa === "apel" || o.opanowany) return { podstawa, krok: 1, przepisy };
  if (podstawa === "uefa" && o.poKroku2) return { podstawa, krok: 3, przepisy: ["uefa3kroki", "uefaWalkower"], odpowiada: o.sektor ?? "gospodarzy" };
  return { podstawa, krok: 2, ...(podstawa === "uefa" ? { minutPrzerwy: 5 + (haszDna(`dysk|${o.klucz}`) % 6) } : {}), przepisy };
}

/** Czy przed tym zdarzeniem mecz był już zawieszony (krok 2): wcześniejsze nieopanowane zdarzenie dyskryminacyjne. */
export function poKroku2(incydenty: readonly ZdarzenieProcedury[], i: ZdarzenieProcedury): boolean {
  const n = incydenty.indexOf(i);
  return (n < 0 ? incydenty : incydenty.slice(0, n)).some((x) => x.dyskryminacja && !x.opanowany);
}

/** Przebieg procedury w całym meczu — po kolei, do kroku 3 (po nim meczu już nie ma). Wspólne dla obu silników. */
export function przebiegProcedury(s: StanGry, o: { poziom: number; puchar?: { nazwa: string }; dom: string; gosc: string }, incydenty: readonly ZdarzenieProcedury[]): ProceduraDyskryminacji[] {
  const r: ProceduraDyskryminacji[] = [];
  for (const i of incydenty) {
    if (!i.dyskryminacja) continue;
    const p = proceduraDyskryminacji(s, { poziom: o.poziom, puchar: o.puchar, klucz: `${o.dom}|${o.gosc}|${i.min}`, opanowany: i.opanowany, poKroku2: poKroku2(incydenty, i), sektor: i.sektor });
    r.push(p); if (p.krok === 3) break;
  }
  return r;
}

/** UEFA DR art. 27 ust. 4 lit. a: odpowiedzialny przegrywa 0:3, chyba że wynik z boiska jest dla niego mniej korzystny
 *  (porównanie różnicą bramek; przy tej samej różnicy zostaje wynik z boiska). */
export function walkowerUefa(gd: number, gg: number, odpowiada: "gospodarzy" | "gosci"): { gd: number; gg: number } {
  if (odpowiada === "gospodarzy") return gd - gg <= -3 ? { gd, gg } : { gd: 0, gg: 3 };
  return gg - gd <= -3 ? { gd, gg } : { gd: 3, gg: 0 };
}

/** Mecz zakończony krokiem 3 (UEFA) — wynik do rozliczenia i komunikat. Jedna funkcja dla silnika na żywo (koniec meczu)
 *  i rozliczenia meczu UEFA; brak kroku 3 → undefined (wynik bez zmian). */
export function zakonczenieKrokiem3(s: StanGry, m: { poziom: number; puchar?: { nazwa: string }; dom: { klubId: string }; gosc: { klubId: string }; incydenty?: readonly ZdarzenieProcedury[]; gd: number; gg: number }): { procedura: ProceduraDyskryminacji; min: number; gd: number; gg: number; tekst: string } | undefined {
  const inc = m.incydenty ?? [];
  const pr = przebiegProcedury(s, { poziom: m.poziom, puchar: m.puchar, dom: m.dom.klubId, gosc: m.gosc.klubId }, inc);
  const p = pr[pr.length - 1];
  if (!p || p.krok !== 3 || !p.odpowiada) return undefined;
  const ost = inc.filter((x) => x.dyskryminacja)[pr.length - 1];
  const w = walkowerUefa(m.gd, m.gg, p.odpowiada);
  const kto = s.kluby[p.odpowiada === "gospodarzy" ? m.dom.klubId : m.gosc.klubId]?.nazwa ?? "klub odpowiedzialny";
  const zostaje = w.gd === m.gd && w.gg === m.gg;
  return { procedura: p, min: ost?.min ?? 0, ...w, tekst: `⚖️ Procedura UEFA — krok 3: rasistowskie okrzyki nie ustały po wznowieniu gry, sędzia zakończył mecz. Klub odpowiedzialny (${kto}) przegrywa ${zostaje ? `— zostaje wynik z boiska ${m.gd}:${m.gg}` : `walkowerem — wynik ${w.gd}:${w.gg}`}.` };
}

/** Opis procedury do raportu po meczu (wspólny dla meczu symulowanego i na żywo). */
export function opisProcedury(p: ProceduraDyskryminacji): string {
  if (p.podstawa === "apel") return "📢 Spiker zaapelował o zaprzestanie dyskryminujących okrzyków; zdarzenie trafia do protokołu, organ dyscyplinarny może ukarać klub.";
  const kto = p.podstawa === "uefa" ? "procedura UEFA" : "procedura z regulaminu rozgrywek PZPN";
  if (p.krok === 3) return "⚖️ procedura UEFA — krok 3: po wznowieniu gry okrzyki nie ustały, sędzia po uzgodnieniu ze służbami zakończył mecz; klub odpowiedzialny przegrywa walkowerem 0:3 (chyba że wynik z boiska jest dla niego gorszy).";
  return p.krok === 1
    ? `⚖️ ${kto} — krok 1: sędzia wstrzymał grę, spiker wezwał do natychmiastowego zaprzestania; okrzyki ucichły i gra została wznowiona.`
    : `⚖️ ${kto} — krok 2: okrzyki nie ustały, sędzia wstrzymał mecz${p.minutPrzerwy ? ` na ${p.minutPrzerwy} minut` : ""} i odesłał drużyny do szatni; spiker wygłosił kolejne oświadczenie. Po powrocie drużyn mecz dokończono.`;
}

/** Komunikaty spikera przy zdarzeniu na trybunach (S3, S4). Tylko skutki z PRZEPISY_SPIKERA. */
export function komunikatyBezpieczenstwa(s: StanGry, o: { typ: string; opanowany: boolean; dyskryminacja?: boolean; /** wcześniej w meczu był już krok 2 (poKroku2) */ poKroku2?: boolean; /** S7: spiker gospodarza za granicą — klucz zestawu języka (jezyki.ts) */ jezyk?: string; sektor: "gospodarzy" | "gosci"; zamaskowani?: boolean; poziom: number; puchar?: { nazwa: string }; klucz: string; wolontariusz?: boolean; nr: number }): { teksty: string[]; przepisy: KodPrzepisuSpikera[]; /** S7 */ jezyk?: string; pl?: string[] } {
  if (o.jezyk && o.jezyk !== "pl") { // za granicą: polskie prawo nie obowiązuje — rasizm: komunikat procedury UEFA, reszta: neutralny apel
    const j = JEZYKI[o.jezyk] ?? JEZYKI.en;
    const pr = o.dyskryminacja ? proceduraDyskryminacji(s, o) : undefined;
    return { teksty: [o.dyskryminacja ? j.rasizm : j.apel], przepisy: pr ? pr.przepisy : [], jezyk: j.kod, pl: [o.dyskryminacja ? JEZYKI.pl.rasizm : JEZYKI.pl.apel] };
  }
  const sk = o.sektor === "gosci" ? "w sektorze gości" : "w sektorze gospodarzy";
  const wyb = <T,>(t: T[]) => t[haszDna(`spk-bezp|${o.klucz}|${o.nr}`) % t.length];
  const t: string[] = [], p: KodPrzepisuSpikera[] = [];
  if (o.dyskryminacja) {
    const pr = proceduraDyskryminacji(s, o);
    t.push("Uwaga! Wzywamy do natychmiastowego zaprzestania rasistowskich i obraźliwych okrzyków. Takie zachowanie jest niedopuszczalne.");
    if (pr.krok === 3) t.push("Na polecenie sędziego, po uzgodnieniu ze służbami bezpieczeństwa, mecz zostaje zakończony. Prosimy o spokojne opuszczenie stadionu i wykonywanie poleceń służb porządkowych.");
    else if (pr.podstawa !== "apel") t.push(pr.krok === 1 ? "Na prośbę sędziego: jeśli okrzyki nie ustaną, mecz zostanie wstrzymany, a następnie zakończony." : `Na polecenie sędziego mecz zostaje wstrzymany${pr.minutPrzerwy ? ` na ${pr.minutPrzerwy} minut` : ""}, drużyny schodzą do szatni. Jeśli okrzyki nie ustaną, mecz zostanie zakończony.`);
    else t.push("Za treści dyskryminacyjne odpowiada klub — grozi mu kara.");
    return { teksty: t, przepisy: [...p, ...pr.przepisy] };
  }
  switch (o.typ) {
    case "race":
      t.push(`${wyb(["Uwaga!", "Szanowni Państwo!"])} Prosimy o natychmiastowe zaprzestanie odpalania środków pirotechnicznych ${sk}. Wnoszenie i posiadanie wyrobów pirotechnicznych na imprezie masowej jest przestępstwem.`); p.push("pirotechnika");
      if (o.zamaskowani && !o.wolontariusz) { t.push("Przypominamy: zasłanianie twarzy w celu uniemożliwienia rozpoznania jest zabronione."); p.push("zaslanianie"); }
      if (!o.opanowany) { t.push("Sędzia przerwał zawody do czasu, aż dym opadnie."); p.push("sedzia"); }
      break;
    case "przedmioty":
      t.push(`Prosimy o nierzucanie przedmiotów na boisko. Rzucanie przedmiotów zagrażających bezpieczeństwu jest przestępstwem.`); p.push("przedmioty");
      if (!o.opanowany) { t.push("Sędzia wstrzymał grę."); p.push("sedzia"); }
      break;
    case "wtargniecie":
      t.push("Prosimy o niewchodzenie na płytę boiska. Wtargnięcie na teren zawodów jest przestępstwem."); p.push("wtargniecie");
      if (!o.opanowany) { t.push("Sędzia wstrzymał grę do czasu opuszczenia boiska przez osobę nieuprawnioną."); p.push("sedzia"); }
      break;
    case "bojka":
      t.push(`Prosimy o zachowanie spokoju ${sk} i wykonywanie poleceń służb porządkowych.`); p.push("polecenia");
      if (!o.opanowany) { t.push("Prosimy pozostać na swoich miejscach. Niewykonanie polecenia służb porządkowych podlega karze."); p.push("polecenia"); }
      break;
    default: break;
  }
  return { teksty: t, przepisy: p };
}
