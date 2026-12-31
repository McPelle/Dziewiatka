// „Generator budowy ciała” — wzrost (cm), waga (kg), BMI, somatotyp i szerokość sylwetki KAŻDEJ osoby w grze:
// zawodnicy (wszystkie ligi, juniorzy, rezerwy), trenerzy (także klubów AI), sztaby, sędziowie, kibice, ochrona, policja.
//
// Zasady:
// • Prawdziwe dane mają pierwszeństwo (o.wzrost / o.waga — z rosterów albo assets/budowa-realna/*.json).
// • Reszta deterministycznie z DNA (ta sama osoba = te same liczby na każdym ekranie, w 3D i po wczytaniu zapisu).
// • Realne rozkłady: polscy piłkarze ~181–182 cm, bramkarze ~190, środkowi obrońcy ~187, skrzydłowi ~176,
//   BMI piłkarzy ~22,5–23,5; niższe ligi — szerszy rozrzut i wyższe BMI („brzuszek” w klasie B/C);
//   juniorzy rosną z wiekiem (skok wzrostowy, późne dojrzewanie); weterani lekko tyją; dorośli Polacy m ~179/85,
//   k ~165/68; sędziowie wysportowani (testy kondycyjne); ochrona masywniejsza; kibice szeroko, dzieci mniejsze.
// • Moduł nie importuje stanu gry ani silnika (tylko dna.ts) — bez cykli; może go używać 3D, UI, silnik i dane.
//
// Spójność z 3D: posturaZCiala() przelicza wzrost/BMI na mnożniki postury profilWygladu (dna.ts), a profilWygladu
// przyjmuje je jako nadpisanie — dzięki temu „194 cm” w profilu = najwyższa sylwetka na boisku 3D.

import { haszDna, losDna } from "./dna";

/** Wpływ budowy na grę (umiejętności, silnik meczu, uzupełnianie stanu). Wyłączany tylko w laboratorium/testerze „przed/po”
 *  (ustawWplywBudowy(false) albo zmienna środowiskowa BUDOWA_WYLACZ=1 w Node). */
let wplyw = !(typeof process !== "undefined" && (process as { env?: Record<string, string | undefined> }).env?.BUDOWA_WYLACZ === "1");
export function ustawWplywBudowy(on: boolean) { wplyw = on; }
export function wplywBudowy(): boolean { return wplyw; }

export type RolaBudowy = "zawodnik" | "bramkarz" | "trener" | "sztab" | "sedzia" | "kibic" | "porzadkowy" | "policja";
export type Somatotyp = "ektomorfik" | "mezomorfik" | "endomorfik";

export interface BudowaCiala {
  wzrost: number; // cm
  waga: number; // kg (1 miejsce po przecinku)
  bmi: number; // kg/m² (1 miejsce po przecinku)
  somatotyp: Somatotyp;
  /** 0..1 — tusza/szerokość barków (0 = bardzo szczupły, 1 = bardzo masywny) — dla 3D. */
  szerokosc: number;
}

export interface KontekstBudowy {
  wiek?: number;
  /** Poziom ligi: 1 = Ekstraklasa … 9 = klasa C. */
  poziom?: number;
  /** Pozycja szczegółowa (BR, SO, LO, PO, LWA, PWA, DP, SP, LP, PP, OP, LS, PS, NAP, DN) lub kategoria (BR/OBR/POM/NAP). */
  pozycja?: string;
  /** Kraj (brak/„Polska” = Polak). */
  kraj?: string;
  plec?: "m" | "k";
}

// ── Średnie wzrostu dorosłych piłkarzy (Ekstraklasa, Polacy) wg pozycji: [średnia, odchylenie] ──
const WZROST_POZ: Record<string, [number, number]> = {
  BR: [190.5, 4.2],
  SO: [187, 4.2],
  LO: [179.5, 4.6], PO: [179.5, 4.6], LWA: [178.5, 4.6], PWA: [178.5, 4.6],
  DP: [182.5, 4.8], SP: [180, 5], LP: [176.5, 4.6], PP: [176.5, 4.6], OP: [177, 4.8],
  LS: [176, 4.8], PS: [176, 4.8], NAP: [184.5, 5.8], DN: [179, 5.2],
  OBR: [184, 5.5], POM: [179, 5.2],
};

// ── Korekta wzrostu wg kraju (cm względem Polski; średnie populacyjne i piłkarskie) ──
const KRAJ_WZROST: Record<string, number> = {
  Holandia: 3, Czarnogóra: 3, Bośnia: 2.5, "Bośnia i Hercegowina": 2.5, Serbia: 2, Chorwacja: 2, Dania: 1.5, Islandia: 2,
  Słowenia: 1.5, Estonia: 1.5, Łotwa: 1.5, Litwa: 1.5, Szwecja: 1, Norwegia: 1.5, Niemcy: 1, Czechy: 1, Słowacja: 1,
  Ukraina: 0.5, Białoruś: 0.5, Finlandia: 0.5, Belgia: 0.5, Austria: 0.5, Senegal: 1.5, Gambia: 0.5, Mali: 0.5,
  Węgry: -0.5, Rosja: 0, Gruzja: -1, Armenia: -2, Azerbejdżan: -1.5, Rumunia: -1.5, Bułgaria: -1, Grecja: -1, Albania: -1,
  Macedonia: -0.5, "Macedonia Północna": -0.5, Kosowo: -0.5, Cypr: -1.5, Turcja: -1.5, Izrael: -1.5, Francja: -0.5, Anglia: 0,
  Szkocja: -0.5, Irlandia: 0, Włochy: -1.5, Hiszpania: -2, Portugalia: -2.5, Brazylia: -2, Argentyna: -2, Urugwaj: -1.5,
  Chile: -3, Kolumbia: -3.5, Wenezuela: -3, Ekwador: -4, Peru: -5, Meksyk: -4, Dominikana: -3, Kuba: -2.5,
  Nigeria: -0.5, Ghana: -1, Kamerun: 0, "Wybrzeże Kości Słoniowej": -0.5, Gwinea: -1, Angola: -1.5, Erytrea: -2,
  Japonia: -5, "Korea Południowa": -3, Chiny: -2, Australia: 0.5, USA: 0, Kanada: 0.5, Algieria: -2, Maroko: -2, Tunezja: -2,
};

// ── Liczby losowe z DNA (osobny strumień — nie przestawia twarzy/mimiki z profilWygladu) ──
const SOL_BUDOWY = 0x5bd1e995;
function strumien(dna: number) {
  const r = losDna((dna ^ SOL_BUDOWY) >>> 0);
  /** Normalny N(0,1) (Box–Muller), przycięty do ±2,8σ — skrajności realne, ale bez absurdów. */
  const n = () => { const u = Math.max(1e-9, r()); const v = r(); const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); return Math.max(-2.8, Math.min(2.8, z)); };
  return { r, n };
}

const klamra = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const zaokr1 = (x: number) => Math.round(x * 10) / 10;

/** Odsetek wzrostu dorosłego osiągnięty w danym wieku (chłopcy; dojrzewanie przesunięte o `opozn` lat). */
function ulamekWzrostu(wiek: number, opozn: number, plec: "m" | "k"): number {
  const w = wiek - opozn;
  if (plec === "k") {
    if (w >= 17) return 1;
    // dziewczęta: skok ~11–13 lat, koniec ~16–17
    const tab: [number, number][] = [[4, 0.62], [6, 0.71], [8, 0.79], [10, 0.86], [11, 0.9], [12, 0.94], [13, 0.97], [14, 0.985], [15, 0.993], [16, 0.998], [17, 1]];
    return interp(tab, w);
  }
  if (w >= 19.5) return 1;
  // chłopcy: skok wzrostowy ~13–15 lat (PHV ~14), domykanie do ~18–19 (późno dojrzewający do ~20–21)
  const tab: [number, number][] = [[4, 0.58], [6, 0.66], [8, 0.73], [10, 0.79], [11, 0.82], [12, 0.85], [13, 0.885], [14, 0.925], [15, 0.957], [16, 0.978], [17, 0.99], [18, 0.996], [19, 0.999], [19.5, 1]];
  return interp(tab, w);
}
function interp(tab: [number, number][], x: number): number {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return tab[tab.length - 1][1];
}

/** Zmiana BMI z wiekiem względem 27-latka (piłkarze: juniorzy chudsi, weterani lekko tyją). */
function bmiWiekZawodnika(wiek: number): number {
  if (wiek < 21) return -(21 - wiek) * 0.42 - 0.4; // 16 l. ≈ −2,5; 18 l. ≈ −1,7
  if (wiek < 24) return -(24 - wiek) * 0.13;
  if (wiek <= 30) return 0;
  return Math.min(2.2, (wiek - 30) * 0.17); // 35 l. ≈ +0,85
}
/** Zmiana BMI z wiekiem w populacji dorosłych (tyją do ~60 r.ż.). */
function bmiWiekPopulacji(wiek: number): number {
  if (wiek < 18) return -1.5;
  if (wiek < 60) return (wiek - 40) * 0.07;
  return 1.4 - (wiek - 60) * 0.04;
}

/** Kategoria pozycji (do domyślnych). */
function katPoz(p?: string): string | undefined {
  if (!p) return undefined;
  return p.toUpperCase();
}

/**
 * Budowa ciała osoby. Deterministyczna (z `dna`, a bez niego z `id`), prawdziwe wartości mają pierwszeństwo.
 * `rola` „zawodnik” z ctx.pozycja „BR” = bramkarz (to samo co rola „bramkarz”).
 */
export function budowaOsoby(
  o: { wzrost?: number; waga?: number; dna?: number; id: string },
  rola: RolaBudowy,
  ctx: KontekstBudowy = {},
): BudowaCiala {
  const dna = o.dna != null ? o.dna >>> 0 : haszDna(`${rola === "bramkarz" ? "zawodnik" : rola}:${o.id}`);
  const { r, n } = strumien(dna);
  const plec: "m" | "k" = ctx.plec ?? "m";
  const zw = n(), zb = n(), zDojr = n(), uTyp = r(), uBrzuch = r(), zBrzuch = r();
  const poz = katPoz(ctx.pozycja);
  const grajacy = rola === "zawodnik" || rola === "bramkarz";
  const bramkarz = rola === "bramkarz" || poz === "BR";
  const poziom = klamra(ctx.poziom ?? (grajacy ? 3 : 5), 1, 10);
  const kraj = ctx.kraj && ctx.kraj !== "Polska" ? ctx.kraj : undefined;
  const wiek = ctx.wiek ?? (grajacy ? 25 : rola === "trener" ? 48 : rola === "kibic" ? 35 : 38);

  // ── wzrost dorosły ──
  let sr: number, sd: number;
  if (grajacy) {
    [sr, sd] = WZROST_POZ[bramkarz ? "BR" : poz ?? "POM"] ?? WZROST_POZ.POM;
    // niższe ligi: mniejsza selekcja pod warunki fizyczne — średnia bliżej populacji, większy rozrzut
    const nizej = poziom - 1;
    sr = sr - (sr - 179) * Math.min(0.45, nizej * 0.06);
    sd = sd + nizej * 0.35;
    if (plec === "k") { sr -= 13.5; sd *= 0.95; }
  } else if (rola === "sedzia") { sr = plec === "k" ? 168 : 181; sd = 5.5; }
  else if (rola === "porzadkowy") { sr = plec === "k" ? 168 : 183; sd = 6; }
  else if (rola === "policja") { sr = plec === "k" ? 168 : 181.5; sd = 5.5; }
  else if (rola === "trener") { sr = plec === "k" ? 167 : 180; sd = 6.2; }
  else { sr = plec === "k" ? 165 : 179; sd = 6.8; }
  // starsze pokolenia nieco niższe (trend sekularny ~1 cm/dekadę)
  if (!grajacy && wiek > 45) sr -= Math.min(3, (wiek - 45) * 0.1);
  if (kraj) sr += KRAJ_WZROST[kraj] ?? 0;
  let wzrost = sr + zw * sd;

  // ── juniorzy/dzieci: odsetek wzrostu dorosłego (późne dojrzewanie z DNA) ──
  const opozn = klamra(zDojr * 0.75, -1.2, 1.6); // >0 = późno dojrzewający
  if (wiek < 21) wzrost *= ulamekWzrostu(wiek, opozn, plec);

  if (o.wzrost && o.wzrost > 80) wzrost = o.wzrost;
  wzrost = Math.round(wzrost);

  // ── BMI ──
  let bmiSr: number, bmiSd: number;
  if (grajacy) {
    bmiSr = 23 + (bramkarz ? 0.5 : 0) + (poz === "SO" ? 0.3 : 0) + (poz === "LS" || poz === "PS" || poz === "LP" || poz === "PP" || poz === "OP" ? -0.25 : 0);
    bmiSr += (poziom - 1) * 0.19 + bmiWiekZawodnika(wiek) * (poziom >= 5 && wiek > 30 ? 1.4 : 1);
    bmiSd = 0.95 + (poziom - 1) * 0.16;
    if (plec === "k") bmiSr -= 1.5;
    // niski wzrost: zwykle bardziej krępi (gęstość mięśni) — lekka korekta
    bmiSr += klamra((178 - wzrost) * 0.03, -0.4, 0.5) * (wiek >= 18 ? 1 : 0);
  } else if (rola === "sedzia") { bmiSr = (plec === "k" ? 21.8 : 23.4) + Math.max(0, wiek - 32) * 0.05; bmiSd = 1.2; }
  else if (rola === "porzadkowy") { bmiSr = plec === "k" ? 25.5 : 28.6; bmiSd = 3.2; }
  else if (rola === "policja") { bmiSr = plec === "k" ? 23.8 : 26.4; bmiSd = 2.3; }
  else if (rola === "trener") { bmiSr = (plec === "k" ? 23.5 : 25.2) + bmiWiekPopulacji(wiek) * 0.8; bmiSd = 2.6; }
  else if (rola === "sztab") { bmiSr = (plec === "k" ? 23.5 : 25.6) + bmiWiekPopulacji(wiek) * 0.8; bmiSd = 3; }
  else if (wiek < 18) { bmiSr = 15.6 + Math.max(0, wiek - 6) * 0.52 - (plec === "k" ? 0.2 : 0); bmiSd = 2.3; } // dzieci/młodzież (siatki centylowe)
  else { bmiSr = (plec === "k" ? 24.6 : 26.4) + bmiWiekPopulacji(wiek); bmiSd = 4; }
  let bmi = bmiSr + zb * bmiSd;
  // „brzuszek” w klasie B/C (i rzadziej w A-klasie/okręgówce) — część amatorów po pracy, nie z akademii
  if (grajacy && wiek >= 22) {
    const p = poziom >= 8 ? 0.2 : poziom === 7 ? 0.11 : poziom === 6 ? 0.05 : 0;
    if (uBrzuch < p * (wiek >= 30 ? 1.5 : 1)) bmi += 1.8 + zBrzuch * 2.8;
  }
  // bramkarze w niższych ligach — klasyczny „masywny golkiper”
  if (bramkarz && poziom >= 6 && uBrzuch > 0.85) bmi += 1.2;
  const bmiMin = grajacy || rola === "sedzia" ? (wiek < 18 ? 17 : 19.5) : wiek < 18 ? 14.5 : 17.5;
  bmi = klamra(bmi, bmiMin, grajacy ? (poziom >= 6 ? 33 : 28.5) : rola === "sedzia" ? 28 : 45);

  const m = wzrost / 100;
  let waga = bmi * m * m;
  if (o.waga && o.waga > 25) waga = o.waga;
  waga = zaokr1(waga);
  bmi = zaokr1(waga / (m * m));

  // ── somatotyp i szerokość ──
  const somatotyp: Somatotyp =
    bmi >= (grajacy ? 26 : 28) || (bmi >= (grajacy ? 25 : 26.5) && uTyp < 0.45) ? "endomorfik"
      : bmi < 21.2 || (bmi < 22.3 && wzrost >= 186 && uTyp < 0.6) ? "ektomorfik"
      : "mezomorfik";
  const szerokosc = zaokr1(klamra((bmi - 18.5) / 15 + (somatotyp === "mezomorfik" ? 0.06 : 0) + (wzrost - 180) * 0.004, 0, 1) * 100) / 100;
  return { wzrost, waga, bmi, somatotyp, szerokosc: Math.round(szerokosc * 100) / 100 };
}

/** Mnożniki postury dla profilWygladu (dna.ts) z rzeczywistej budowy: ta sama liczba w statystykach i w 3D. */
export function posturaZCiala(b: { wzrost: number; bmi: number }, plec: "m" | "k" = "m"): { wzrost: number; budowa: number } {
  const baza = plec === "k" ? 182 : 182; // modele 3D: 1.0 = 182 cm (kobiety mniejsze o realny wzrost)
  return { wzrost: Math.round((b.wzrost / baza) * 1000) / 1000, budowa: Math.round(klamra(1 + (b.bmi - 23) / 14, 0.78, 1.5) * 1000) / 1000 };
}

/** Typ sylwetki słowami (profil, skauting, transmisja). */
export function typSylwetki(b: { wzrost: number; bmi: number; somatotyp?: Somatotyp }, grajacy = true, o: { plec?: "m" | "k"; wiek?: number } = {}): string {
  const k = o.plec === "k";
  // porównujemy z dorosłym mężczyzną: kobiety +14 cm, młodzież — przeliczenie na przewidywany wzrost dorosły
  let w = b.wzrost / (o.wiek != null && o.wiek < 19 ? ulamekWzrostu(o.wiek, 0, k ? "k" : "m") : 1) + (k ? 14 : 0);
  let bmi = b.bmi + (k ? 1.2 : 0) + (o.wiek != null && o.wiek < 21 ? (21 - o.wiek) * (grajacy ? 0.42 : 0.5) : 0);
  if (o.wiek != null && o.wiek < 13) return bmi >= 27 ? "pulchny maluch" : w >= 191 ? "wysoki jak na swój wiek" : w <= 170 ? "drobny" : "dziecięca sylwetka";
  w = Math.round(w); bmi = Math.round(bmi * 10) / 10;
  if (bmi >= (grajacy ? 27.5 : 31)) return grajacy ? "z brzuszkiem" : "otyły";
  if (w >= 192 && bmi >= 23.5) return "wieża";
  if (w >= 186 && bmi < 21.6) return "szczypiorek";
  if (w <= 173 && bmi >= 24.3) return "krępy";
  if (w <= 171) return grajacy ? "mały technik" : "niski";
  if (bmi >= (grajacy ? 25.5 : 28)) return grajacy ? "masywny" : "puszysty";
  if (!grajacy && bmi >= 26.5) return "przy kości";
  if (bmi < 21.3) return "chudy";
  if (w >= 190) return "wysoki";
  if (bmi >= 24 && grajacy) return "atletyczny";
  return "proporcjonalny";
}

/** Krótki opis do profilu: „187 cm · 82 kg · BMI 23,4 · atletyczny (mezomorfik)”. */
export function opisBudowy(b: BudowaCiala, grajacy = true, o: { plec?: "m" | "k"; wiek?: number } = {}): string {
  const pl = (x: number) => String(x).replace(".", ",");
  return `${b.wzrost} cm · ${pl(Math.round(b.waga))} kg · BMI ${pl(b.bmi)} · ${typSylwetki(b, grajacy, o)} (${b.somatotyp})`;
}

// ── Wpływ na grę (mnożniki/punkty — małe, wyśrodkowane na średniej, by nie było dryfu) ──

/** Czynniki fizyczne do silnika/umiejętności (wartości ~−1..+1, 0 = przeciętny piłkarz na danej pozycji). */
export function czynnikiFizyczne(b: { wzrost: number; waga: number; bmi: number }, bramkarz = false) {
  const h = (b.wzrost - (bramkarz ? 190 : 181)) / 6.5; // ±1 ≈ ±6,5 cm
  const masa = (b.waga - (bramkarz ? 85 : 76.5)) / 7.5;
  const nadwaga = Math.max(0, b.bmi - 24.8) / 3; // tylko powyżej sportowej normy
  return {
    /** główki i pojedynki górne (sama sylwetka; skoczność osobno) */
    powietrze: klamra(h * 0.85 + masa * 0.1, -2, 2),
    /** siła w starciach bark w bark (masa, środek ciężkości) */
    starcia: klamra(masa * 0.7 + h * 0.15 - nadwaga * 0.3, -2, 2),
    /** zwrotność/przyspieszenie: niscy i lekcy zyskują (niski środek ciężkości) */
    zwrotnosc: klamra(-h * 0.45 - masa * 0.35 - nadwaga * 0.6, -2, 2),
    /** szybkość maksymalna: słaba zależność od wzrostu, kara za nadwagę */
    szybkosc: klamra(-masa * 0.1 - nadwaga * 0.8, -2, 1),
    /** wytrzymałość: ciężsi męczą się szybciej */
    wytrzymalosc: klamra(-masa * 0.2 - nadwaga * 0.9, -2, 1),
    /** zasięg bramkarza (wyjścia, dośrodkowania, robinsonady) */
    zasieg: klamra(h, -2.5, 2.5),
    /** ryzyko urazów mięśniowych/stawów (mnożnik ~0.9..1.35) */
    ryzykoUrazu: klamra(1 + nadwaga * 0.2 + Math.max(0, masa) * 0.03, 0.9, 1.35),
  };
}

/** Sylwetka potężnego mężczyzny (siłownia, sporty walki): ten sam wzrost, BMI 29–35, masywne barki. MODEL przedziału; WZÓR obwodów: trójbój siłowy, szyja ok. 42 cm, ramię ok. 41 cm (pubmed 32187154). */
export function potezny(b: BudowaCiala, dna: number): BudowaCiala { const u = ((dna >>> 6) % 997) / 997, bmi = Math.round((29 + u * 6) * 10) / 10, wzrost = Math.max(b.wzrost, 176); return { ...b, wzrost, bmi, waga: Math.round(((bmi * wzrost * wzrost) / 1e4) * 10) / 10, somatotyp: u > 0.6 ? "endomorfik" as Somatotyp : "mezomorfik" as Somatotyp, szerokosc: 0.85 + u * 0.15 }; }
