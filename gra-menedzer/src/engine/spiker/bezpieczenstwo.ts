// S3 i S4 (2.1.18) — spiker i bezpieczeństwo: komunikaty przy racach, rzucaniu przedmiotów, wtargnięciu, zadymie i treściach
// dyskryminacyjnych. Każdy skutek, o którym mówi spiker, ma przepis w PRZEPISY_SPIKERA (źródło tylko tu i w README, nie w grze).
// Kary klubów i sankcje liczą istniejące moduły (bezpieczenstwo.ts, generatorDyscypliny) — tu ich nie dublujemy.
// Procedura przeciw rasizmowi: UEFA (rozgrywki UEFA) i PZPN (1., 2. i 3. Liga); inne rozgrywki — apel spikera, kara z RD art. 67.
// Lekki moduł (bez importów silnika meczu) — używa go bezpieczenstwo.ts (raport po meczu, oba silniki) i scena 3D (głos spikera).
import type { StanGry } from "../types";
import { haszDna } from "../dna";
import { szczebelPoziomu } from "../obsadaSedziowska";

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
  zatrzymanieKibicow: { tresc: "zatrzymanie kibiców w stadionie ogłasza się przez nagłośnienie w ich języku i powtarza przed końcem meczu", zrodlo: "UEFA Safety and Security Regulations, art. 46" },
} satisfies Record<string, PrzepisSpikera>;
export type KodPrzepisuSpikera = keyof typeof PRZEPISY_SPIKERA;

export type PodstawaProcedury = "uefa" | "pzpn" | "apel";
export interface ProceduraDyskryminacji { podstawa: PodstawaProcedury; krok: 1 | 2; minutPrzerwy?: number; przepisy: KodPrzepisuSpikera[] }

/** Która procedura obowiązuje: rozgrywki UEFA — UEFA; 1., 2. i 3. Liga — regulamin PZPN; pozostałe (brak odczytanego przepisu
 *  o procedurze) — apel spikera i kara z Regulaminu Dyscyplinarnego. */
export function podstawaProcedury(s: StanGry, poziom: number, puchar?: { nazwa: string }): PodstawaProcedury {
  if (puchar && /Liga (Mistrzów|Europy|Konferencji)|UEFA/.test(puchar.nazwa)) return "uefa";
  if (puchar) return "apel";
  let sz = ""; try { sz = szczebelPoziomu(s, poziom); } catch { /* */ }
  return sz === "1liga" || sz === "2liga" || sz === "3liga" ? "pzpn" : "apel";
}

/** Krok procedury: zdarzenie opanowane po pierwszym komunikacie — krok 1; nieopanowane — krok 2 (bez nowego losowania:
 *  stan „opanowany” pochodzi z silnika incydentów). 3. krok (zakończenie meczu) — w grze nie zachodzi (README, luki). */
export function proceduraDyskryminacji(s: StanGry, o: { poziom: number; puchar?: { nazwa: string }; klucz: string; opanowany: boolean }): ProceduraDyskryminacji {
  const podstawa = podstawaProcedury(s, o.poziom, o.puchar);
  const przepisy: KodPrzepisuSpikera[] = podstawa === "uefa" ? ["uefa3kroki"] : podstawa === "pzpn" ? ["pzpn3kroki", "dyskryminacjaKlub"] : ["dyskryminacjaKlub"];
  if (podstawa === "apel" || o.opanowany) return { podstawa, krok: 1, przepisy };
  return { podstawa, krok: 2, ...(podstawa === "uefa" ? { minutPrzerwy: 5 + (haszDna(`dysk|${o.klucz}`) % 6) } : {}), przepisy };
}

/** Opis procedury do raportu po meczu (wspólny dla meczu symulowanego i na żywo). */
export function opisProcedury(p: ProceduraDyskryminacji): string {
  if (p.podstawa === "apel") return "📢 Spiker zaapelował o zaprzestanie dyskryminujących okrzyków; zdarzenie trafia do protokołu, organ dyscyplinarny może ukarać klub.";
  const kto = p.podstawa === "uefa" ? "procedura UEFA" : "procedura z regulaminu rozgrywek PZPN";
  return p.krok === 1
    ? `⚖️ ${kto} — krok 1: sędzia wstrzymał grę, spiker wezwał do natychmiastowego zaprzestania; okrzyki ucichły i gra została wznowiona.`
    : `⚖️ ${kto} — krok 2: okrzyki nie ustały, sędzia wstrzymał mecz${p.minutPrzerwy ? ` na ${p.minutPrzerwy} minut` : ""} i odesłał drużyny do szatni; spiker wygłosił kolejne oświadczenie. Po powrocie drużyn mecz dokończono.`;
}

/** Komunikaty spikera przy zdarzeniu na trybunach (S3, S4). Tylko skutki z PRZEPISY_SPIKERA. */
export function komunikatyBezpieczenstwa(s: StanGry, o: { typ: string; opanowany: boolean; dyskryminacja?: boolean; sektor: "gospodarzy" | "gosci"; zamaskowani?: boolean; poziom: number; puchar?: { nazwa: string }; klucz: string; wolontariusz?: boolean; nr: number }): { teksty: string[]; przepisy: KodPrzepisuSpikera[] } {
  const sk = o.sektor === "gosci" ? "w sektorze gości" : "w sektorze gospodarzy";
  const wyb = <T,>(t: T[]) => t[haszDna(`spk-bezp|${o.klucz}|${o.nr}`) % t.length];
  const t: string[] = [], p: KodPrzepisuSpikera[] = [];
  if (o.dyskryminacja) {
    const pr = proceduraDyskryminacji(s, o);
    t.push("Uwaga! Wzywamy do natychmiastowego zaprzestania rasistowskich i obraźliwych okrzyków. Takie zachowanie jest niedopuszczalne.");
    if (pr.podstawa !== "apel") t.push(pr.krok === 1 ? "Na prośbę sędziego: jeśli okrzyki nie ustaną, mecz zostanie wstrzymany, a następnie zakończony." : `Na polecenie sędziego mecz zostaje wstrzymany${pr.minutPrzerwy ? ` na ${pr.minutPrzerwy} minut` : ""}, drużyny schodzą do szatni. Jeśli okrzyki nie ustaną, mecz zostanie zakończony.`);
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
