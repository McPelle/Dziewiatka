// Role taktyczne zawodników (jak w Football Managerze, po polsku) — per kategoria pozycji. Gracz wybiera rolę w profilu
// zawodnika lub w taktyce. Rola: (1) dodaje/odejmuje wkład w atak/obronę drużyny — SKALOWANY dopasowaniem umiejętności
// zawodnika do roli (fałszywa 9 bez wizji i podań szkodzi), (2) zmienia jego udział w strzałach, główkach i asystach,
// (3) role specjalne (bramkarz-libero) współgrają z instrukcjami (wysoka linia). Tylko klub gracza — AI gra neutralnie.
import type { Pozycja, StanGry, Zawodnik } from "../engine/types";
import { detale, IDX, type KluczUm } from "../engine/umiejetnosci";

export interface RolaDef {
  kod: string; nazwa: string; opis: string; atak: number; obrona: number;
  klucze: KluczUm[];                 // umiejętności, od których zależy skuteczność roli
  strzaly?: number; glowki?: number; asysty?: number; // mnożniki udziału w golach / asystach
}

export const ROLE_POZYCJI: Record<Pozycja, RolaDef[]> = {
  BR: [
    { kod: "klasyczny", nazwa: "Klasyczny bramkarz", opis: "Pewny na linii i w polu karnym, nie ryzykuje.", atak: 0, obrona: 0.1, klucze: ["ref", "reka", "ust", "konc"] },
    { kod: "rozgrywajacy", nazwa: "Bramkarz-libero", opis: "Gra wysoko, asekuruje przestrzeń za wysoką linią obrony i rozgrywa nogami.", atak: 0.15, obrona: -0.05, klucze: ["nogi", "przed", "przysp", "dec", "opan"] },
  ],
  OBR: [
    { kod: "stoper", nazwa: "Stoper", opis: "Klasyczny środkowy obrońca — krycie i gra w powietrzu.", atak: 0, obrona: 0.3, klucze: ["kryc", "glow", "sila", "skocz"], glowki: 1.3 },
    { kod: "kryjacy", nazwa: "Obrońca kryjący", opis: "Asekuracja, destrukcja akcji, bez wyprawek do przodu.", atak: -0.1, obrona: 0.4, klucze: ["kryc", "odb", "ust", "konc"], strzaly: 0.6 },
    { kod: "libero", nazwa: "Środkowy obrońca grający piłką", opis: "Wyprowadza piłkę, podaje między liniami.", atak: 0.25, obrona: -0.05, klucze: ["podK", "podD", "opan", "przyj", "wizja"], asysty: 1.3 },
    { kod: "boczny_of", nazwa: "Ofensywny boczny obrońca", opis: "Włącza się skrzydłem, dośrodkowuje.", atak: 0.3, obrona: -0.2, klucze: ["dosr", "wytrz", "szyb", "prac"], asysty: 1.4 },
    { kod: "wahadlowy", nazwa: "Wahadłowy", opis: "Pokrywa całą flankę — góra-dół przez 90 minut.", atak: 0.25, obrona: -0.1, klucze: ["wytrz", "dosr", "przysp", "prac"], asysty: 1.3 },
    { kod: "odwrocony_obr", nazwa: "Odwrócony boczny obrońca", opis: "Schodzi do środka pola przy rozegraniu — dodatkowy pomocnik.", atak: 0.15, obrona: 0.1, klucze: ["podK", "dec", "ust", "przyj"] },
  ],
  POM: [
    { kod: "box2box", nazwa: "Box-to-box", opis: "Biega od pola do pola, pomaga w obu fazach.", atak: 0.15, obrona: 0.15, klucze: ["wytrz", "prac", "podK", "odb"], strzaly: 1.15 },
    { kod: "regista", nazwa: "Cofnięty rozgrywający", opis: "Dyryguje grą z głębi — długie i prostopadłe podania.", atak: 0.25, obrona: -0.05, klucze: ["podK", "podD", "wizja", "dec", "opan"], asysty: 1.4 },
    { kod: "niszczyciel", nazwa: "Niszczyciel", opis: "Przerywa akcje, gryzie w środku pola.", atak: -0.1, obrona: 0.35, klucze: ["odb", "agr", "wytrz", "prac"], strzaly: 0.7 },
    { kod: "kotwica", nazwa: "Kotwica (defensywny pomocnik)", opis: "Stoi przed obroną, zamyka strefę między liniami.", atak: -0.05, obrona: 0.35, klucze: ["ust", "konc", "przew", "kryc"], strzaly: 0.6 },
    { kod: "playmaker", nazwa: "Ofensywny rozgrywający (dziesiątka)", opis: "Kreuje sytuacje, ostatnie podanie.", atak: 0.4, obrona: -0.2, klucze: ["wizja", "podK", "kreat", "tech", "dec"], asysty: 1.6 },
    { kod: "mezzala", nazwa: "Mezzala", opis: "Wchodzi w półprzestrzenie, dochodzi do pola karnego.", atak: 0.25, obrona: -0.05, klucze: ["bezP", "dryb", "podK", "dyst"], strzaly: 1.25 },
    { kod: "skrzydlowy", nazwa: "Klasyczny skrzydłowy", opis: "Gra przy linii, mija i dośrodkowuje.", atak: 0.25, obrona: -0.1, klucze: ["dosr", "szyb", "dryb", "przysp"], asysty: 1.4 },
    { kod: "odwr_skrzydl", nazwa: "Odwrócony skrzydłowy", opis: "Ścina do środka na lepszą nogę i strzela.", atak: 0.3, obrona: -0.1, klucze: ["dryb", "dyst", "wyk", "przysp"], strzaly: 1.35 },
    { kod: "cien", nazwa: "Cień napastnika", opis: "Ofensywny pomocnik wbiegający w pole karne za napastnikiem.", atak: 0.35, obrona: -0.15, klucze: ["bezP", "wyk", "przysp", "opan"], strzaly: 1.45 },
  ],
  NAP: [
    { kod: "snajper", nazwa: "Lis pola karnego", opis: "Gra na gola, czyha w polu karnym — mało udziału w rozegraniu.", atak: 0.35, obrona: -0.05, klucze: ["wyk", "bezP", "opan", "przysp"], strzaly: 1.45, asysty: 0.7 },
    { kod: "slup", nazwa: "Target man (słup)", opis: "Punkt odniesienia, gra tyłem, zgrywa i wygrywa główki.", atak: 0.2, obrona: 0.05, klucze: ["glow", "sila", "skocz", "rown"], glowki: 1.6, asysty: 1.2 },
    { kod: "falszywa9", nazwa: "Fałszywa dziewiątka", opis: "Schodzi do rozegrania, wciąga stoperów — robi miejsce skrzydłowym.", atak: 0.2, obrona: 0.1, klucze: ["podK", "wizja", "tech", "dec", "przyj"], strzaly: 0.75, asysty: 1.6 },
    { kod: "wszechstronny", nazwa: "Kompletny napastnik", opis: "Strzela i asystuje, wraca do pressingu.", atak: 0.15, obrona: 0.1, klucze: ["wyk", "podK", "sila", "tech"] },
    { kod: "wysuniety", nazwa: "Wysunięty napastnik", opis: "Gra na linii spalonego, ucieka za plecy obrońców.", atak: 0.3, obrona: -0.1, klucze: ["przysp", "szyb", "bezP", "wyk"], strzaly: 1.3 },
    { kod: "pressujacy", nazwa: "Pressujący napastnik", opis: "Pierwsza linia obrony — atakuje stoperów i bramkarza.", atak: 0.1, obrona: 0.2, klucze: ["prac", "wytrz", "agr", "det"] },
    { kod: "odwrocony", nazwa: "Odwrócony skrzydłowy", opis: "Wchodzi do środka na strzał.", atak: 0.3, obrona: -0.1, klucze: ["dryb", "dyst", "wyk", "przysp"], strzaly: 1.3 },
  ],
};

/** Lista ról dostępnych dla zawodnika (wg jego kategorii pozycji). */
export function roleDla(z: Zawodnik): RolaDef[] {
  return ROLE_POZYCJI[z.poz] ?? [];
}
/** Definicja aktualnie wybranej roli (lub domyślna pierwsza) dla zawodnika w klubie gracza. */
export function rolaZawodnika(s: StanGry, z: Zawodnik): RolaDef | undefined {
  const lista = roleDla(z);
  const kod = s.taktyka.role?.[z.id];
  return lista.find((r) => r.kod === kod) ?? lista[0];
}
/** Dopasowanie zawodnika do roli 0,4–1,4 (średnia kluczowych umiejętności względem jego OVR). */
export function dopasowanieRoli(z: Zawodnik, r: RolaDef): number {
  const a = detale(z);
  const m = r.klucze.reduce((s, k) => s + a[IDX[k]], 0) / Math.max(1, r.klucze.length);
  return Math.max(0.4, Math.min(1.4, 1 + (m - z.umiej) / 15));
}
/** Łączny wkład ról (atak/obrona) jedenastki klubu gracza — skalowany dopasowaniem; źle dobrana rola kosztuje. */
export function bonusRol(s: StanGry, linia: string[]): { atak: number; obrona: number } {
  let atak = 0, obrona = 0;
  for (const id of linia) {
    const kod = s.taktyka.role?.[id];
    if (!kod) continue;
    const z = s.zawodnicy[id]; if (!z) continue;
    const r = (ROLE_POZYCJI[z.poz] ?? []).find((x) => x.kod === kod);
    if (!r) continue;
    const f = dopasowanieRoli(z, r);
    const kara = f < 0.75 ? (0.75 - f) * 0.8 : 0; // zawodnik nie radzi sobie w roli
    atak += r.atak * f - kara * 0.5; obrona += r.obrona * f - kara * 0.5;
  }
  return { atak, obrona };
}
/** Mnożnik udziału zawodnika w strzałach / główkach / asystach wg roli (klub gracza). */
export function wagaRoli(s: StanGry, z: Zawodnik, rodzaj: "strzaly" | "glowki" | "asysty"): number {
  const kod = s.taktyka.role?.[z.id]; if (!kod) return 1;
  const r = (ROLE_POZYCJI[z.poz] ?? []).find((x) => x.kod === kod);
  return r?.[rodzaj] ?? 1;
}
