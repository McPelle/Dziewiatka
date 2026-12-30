// Przedłużenie kontraktu = pełne negocjacje (transfery.ts → zlozPrzedluzenie / przetworzNegocjacje, jak przy transferze):
// tu nastawienie zawodnika do rozmów (ambicje, relacja z trenerem, minuty, „Bosman” w ostatnim roku umowy, wiek),
// odmowa rozmów, reakcje zawodnika/agenta na propozycje (generowane kompozycyjnie z ziarna), opcja przedłużenia
// dla klubu (jednostronna, maks. +1 rok i łącznie do 5 lat — FIFA RSTP art. 18 ust. 2), skutki podpisu.
import { zakresUmiej } from "../swiat";
import { profilAgenta, prowizjaAgentaDla } from "../generatorRynku/agenci";
import type { StanGry, Zawodnik } from "../types";
import type { Negocjacja, WarunkiKontraktu } from "../transfery";
import { dzienGryP, intR, rngP, stanPoprawek, wiadomoscP, wybierzR } from "./stan";
import { imieINazwisko } from "../odmiana";

export interface Nastawienie { odmowa?: string; mn: number; uwagi: string[]; lata?: number }

const imie = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji

/** Nastawienie zawodnika do rozmów o nowej umowie (odmowa albo mnożnik żądań płacowych + uwagi do dziennika). */
export function nastawienieDoRozmow(s: StanGry, z: Zawodnik): Nastawienie {
  const st = stanPoprawek(s); const k = s.kluby[s.mojKlub];
  const dzis = dzienGryP(s);
  const blok = st.odmowyPrzedluzen[z.id];
  if (z.przyszlyKlub && z.przyszlyKlub.klubId !== s.mojKlub) return { odmowa: `${imie(z)} podpisał już umowę wstępną z innym klubem — latem odejdzie za darmo, nowej umowy z Wami nie podpisze.`, mn: 1, uwagi: [] }; // P72
  if (blok && blok > dzis) return { odmowa: `${imie(z)} na razie nie chce wracać do rozmów o kontrakcie (jeszcze ok. ${blok - dzis} dni). Daj mu ochłonąć.`, mn: 1, uwagi: [] };
  const r = rngP(s, "przedluzenie", z.id, s.sezon, s.kolejka);
  const uwagi: string[] = []; let mn = 1; let lata: number | undefined;
  const [, hi] = zakresUmiej(k.poziom);
  const ostatniRok = z.kontraktDo <= s.sezon;
  const relacja = z.relacja ?? 60;
  // ambicje: zawodnik wyraźnie za dobry na ten szczebel chce spróbować wyżej
  if (z.umiej >= hi + 5 && z.wiek <= 29 && k.poziom > 1) {
    const p = Math.min(0.75, 0.25 + (z.umiej - hi) * 0.04 + (ostatniRok ? 0.15 : 0) - (relacja - 60) * 0.008 - (z.cechy?.includes("lojalny") ? 0.3 : 0));
    if (r() < p) return { odmowa: `${imie(z)}${z.agent ? ` (agent: ${z.agent})` : ""} dziękuje, ale chce spróbować sił wyżej — „czuję, że to mój moment”. Nie podpisze teraz nowej umowy${ostatniRok ? "; latem może odejść za darmo" : ""}.`, mn: 1, uwagi: [] };
    mn += 0.15; uwagi.push("🎯 Ma oferty z wyższych lig — wie, ile jest wart.");
  }
  // „Bosman”: ostatni rok umowy — zawodnik (i agent) wiedzą, że latem może odejść bez kwoty odstępnego
  if (ostatniRok && z.agent) { mn += 0.08; uwagi.push(`🕴 Agent przypomina, że kontrakt kończy się po sezonie — od zimy ${z.imie} może podpisać umowę wstępną z innym klubem.`); }
  // relacja z trenerem
  if (relacja >= 75) { mn -= 0.05; uwagi.push("🤝 Dobra relacja z trenerem — chce zostać."); }
  else if (relacja <= 35) { mn += 0.1; uwagi.push("😒 Chłodne relacje z trenerem — rozmowy będą trudne."); }
  // minuty: rezerwowy, który mało gra, oczekuje gwarancji roli
  const kolejek = Math.max(1, s.kolejka);
  if (z.wiek >= 21 && z.mecze < kolejek * 0.3 && s.kolejka >= 6) { uwagi.push("⏱ Mało gra — chce usłyszeć, jaka będzie jego rola."); }
  // weteran: bezpieczeństwo ponad pieniądze (dłuższa umowa ważniejsza), młody: krótsza i z podwyżką
  if (z.wiek >= 32) { lata = z.wiek >= 34 ? 1 : 2; mn -= 0.05; uwagi.push("👴 Weteran — zależy mu na spokojnym kontrakcie, pensja mniej ważna."); }
  else if (z.wiek <= 21 && z.potencjal - z.umiej >= 10) { lata = 3; uwagi.push("🌱 Młody z potencjałem — chce kontraktu z jasną ścieżką rozwoju."); }
  if (z.wychowanek === k.nazwa) uwagi.push("🏡 Wychowanek — klub to dla niego coś więcej niż praca.");
  if (z.cechy?.includes("lojalny")) uwagi.push("💙 Lojalny wobec klubu.");
  void intR;
  return { mn: Math.max(0.85, mn), uwagi, lata };
}

/** Korekta oceny propozycji (doliczana w przetworzNegocjacje): opcja dla klubu, klauzula odstępnego dla ambitnego. */
export function korektaOceny(s: StanGry, n: Negocjacja, z: Zawodnik, p: WarunkiKontraktu): number {
  let d = 0;
  if (p.opcja) d -= 0.025; // jednostronna opcja klubu ogranicza zawodnika
  if (n.przedluzenie && p.klauzula > 0) { const [, hi] = zakresUmiej(s.kluby[s.mojKlub].poziom); if (z.umiej >= hi + 3) d += 0.03; } // ambitny lubi klauzulę (furtka)
  return d;
}

const ZA_MALO = ["„To nie jest oferta na miarę tego, co daję drużynie.”", "„Liczyłem na więcej — porozmawiajmy jeszcze.”", "„Kolego, mój klient ma inne propozycje.”", "„Nie po to tyle pracowałem, żeby stać w miejscu.”", "„Szanuję klub, ale te liczby trzeba poprawić.”"];
const BLISKO = ["„Jesteśmy blisko, jeszcze krok.”", "„Prawie się dogadaliśmy — dorzućcie coś i podpisujemy.”", "„Rozumiem możliwości klubu, ale jeszcze trochę.”"];
const ZGODA = ["„Zostaję! Tu jest moje miejsce.”", "„Dziękuję za zaufanie — podpisuję.”", "„Mamy porozumienie, klient jest zadowolony.”", "„Nie wyobrażałem sobie gry gdzie indziej.”"];
const ZERWANIE = ["„Widzę, że nie jesteśmy w stanie się porozumieć.”", "„Szukamy innych opcji.”", "„Na takich warunkach nie ma o czym rozmawiać.”"];

/** Reakcja zawodnika/agenta na propozycję (zdanie do dziennika negocjacji). */
export function reakcjaNaPropozycje(s: StanGry, n: Negocjacja, z: Zawodnik, ocena: number): string {
  const r = rngP(s, "reakcja", n.id, n.rundyZaw);
  const kto = z.agent ? `🕴 ${z.agent}` : `🗣 ${imieINazwisko(z)}`;
  const pula = ocena >= 0.98 ? ZGODA : ocena >= 0.92 ? BLISKO : ocena >= 0.85 ? ZA_MALO : ZERWANIE;
  let t = `${kto}: ${wybierzR(r, pula)}`;
  if (z.agent && ocena >= 0.85 && ocena < 0.98) { const pa = profilAgenta(z.agent); t += ` (${pa.opis.split(/[;,.]/)[0].trim()})`; }
  return t;
}

/** Szacunkowa prowizja agenta za umowę (UI). */
export function prowizjaSzac(z: Zawodnik, w: WarunkiKontraktu): number { return prowizjaAgentaDla(z.agent, w.zaMecz ? 0 : w.pensja, w.lata, z); }

/** Czy w umowie można zapisać opcję przedłużenia dla klubu (umowa zawodowa, pełnoletni, łącznie maks. 5 lat). */
export function opcjaDozwolona(s: StanGry, z: Zawodnik, lata: number): boolean {
  return s.kluby[s.mojKlub].poziom <= 4 && z.wiek >= 18 && lata + 1 <= 5;
}

/** Skutki podpisania przedłużenia (wołane po przyjęciu propozycji). */
export function poPrzedluzeniu(s: StanGry, z: Zawodnik, p: WarunkiKontraktu): void {
  z.kontraktOd = s.sezon;
  z.opcjaKlubu = p.opcja && opcjaDozwolona(s, z, p.lata) ? 1 : undefined;
  delete stanPoprawek(s).odmowyPrzedluzen[z.id];
  z.relacja = Math.min(100, (z.relacja ?? 60) + 4);
  if (p.opcja && z.opcjaKlubu) wiadomoscP(s, `📝 W nowej umowie ${imieINazwisko(z)} jest jednostronna opcja przedłużenia o rok — decyzja należy do klubu.`);
}

/** Codziennie: zerwane rozmowy o przedłużeniu → zawodnik nie chce wracać do tematu przez ~2 tygodnie (morale w dół). */
export function dzienPrzedluzen(s: StanGry): void {
  const st = stanPoprawek(s); const dzis = dzienGryP(s);
  for (const n of s.negocjacje ?? []) {
    if (!n.przedluzenie || n.etap !== "zerwana" || n.dziennik.some((d) => d.startsWith("⏳"))) continue;
    const z = s.zawodnicy[n.zawodnikId]; if (!z) continue;
    const dni = z.agent ? 14 : 10;
    st.odmowyPrzedluzen[z.id] = dzis + dni;
    z.morale = Math.max(0, z.morale - 4);
    n.dziennik.push(`⏳ ${imieINazwisko(z)} nie chce wracać do tematu przez ok. ${dni} dni.`);
  }
}
