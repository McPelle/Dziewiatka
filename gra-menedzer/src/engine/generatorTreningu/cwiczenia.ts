// Katalog ćwiczeń — RODZINY z parametrami (liczba zawodników, wymiary pola, ograniczenia, serie, warianty),
// więc konkretne ćwiczenie składa się za każdym razem inaczej: „Gra 5 na 5 + 2 jokerów na polu 38×30 m, max 2 kontakty
// (4 × 4 min)”. Nazwy i cele jak w polskim konspekcie treningowym (PZPN / UEFA): rondo, gra pozycyjna, przejścia,
// pressing po stracie, SFG, motoryka. Każda rodzina rozwija określone umiejętności szczegółowe (engine/umiejetnosci.ts).
import type { Cwiczenie } from "../treningLive";
import type { KluczUm } from "../umiejetnosci";
import type { Trening } from "../types";
import { calk, czy, wez, type Los } from "./los";
import type { Blok, Kategoria, Miejsce, PogodaDnia, Szczebel } from "./typy";
import { dopKlubu } from "../odmiana";

export type Tag = "sila" | "wytrz" | "szybk" | "lekki" | "tech" | "takt" | "regen" | "sfg";
export type Gdzie = "trawa" | "orlik" | "sala" | "silownia" | "wideo" | "odnowa";

export interface KtxCw {
  r: Los;
  n: number;            // zawodnicy z pola na zajęciach
  br: number;           // bramkarze
  miejsce: Miejsce;
  gdzie: Gdzie;
  pogoda: PogodaDnia;
  formacja: string;
  rywal?: string;       // nazwa rywala w dopełniaczu („Legii Warszawa”)
  szczebel: Szczebel;
  trenerBr: boolean;
  kondycyjny: boolean;
  analityk: boolean;
  md: number | null;
  wykonawcy: string[];  // nazwiska wykonawców SFG
}

export interface Rodzina {
  id: string;
  kat: Kategoria;
  anim: Cwiczenie | null;
  fokus: Trening[];
  tagi: Tag[];
  gdzie: Gdzie[];
  minN?: number;
  tylko?: Szczebel[];
  rpe: [number, number];
  min: [number, number];
  um: Partial<Record<KluczUm, number>>;
  nazwa: (p: KtxCw) => string;
  cel: (p: KtxCw) => string;
}

const zaokr5 = (x: number) => Math.max(10, Math.round(x / 5) * 5);
/** Pole gry dla k na k (+ jokerzy): powierzchnia na zawodnika wg charakteru gry, ograniczona miejscem. */
function pole(p: KtxCw, graczy: number, m2: number): string {
  const max = p.gdzie === "sala" ? [40, 20] : p.gdzie === "orlik" ? [60, 30] : [105, 68];
  const pow = graczy * m2;
  let dl = zaokr5(Math.sqrt(pow * 1.3)), sz = zaokr5(pow / dl);
  dl = Math.min(dl, max[0]); sz = Math.min(sz, max[1]);
  return `${dl}×${sz} m`;
}
/** Liczba zawodników na stronę w grze (i jokerzy) z liczby obecnych. */
function sklad(p: KtxCw, min: number, max: number): { k: number; j: number; pola: number } {
  const n = Math.max(2 * min, p.n);
  let k = Math.min(max, Math.floor(n / 2));
  let pola = 1;
  if (k === max && n - 2 * k > 3 && n >= 4 * min) { pola = 2; k = Math.min(max, Math.floor(n / 4)); }
  const j = Math.max(0, Math.min(3, n - 2 * k * pola));
  return { k: Math.max(min, k), j, pola };
}
const serie = (r: Los, a: number, b: number, dl: [number, number]) => `${calk(r, a, b)} × ${calk(r, dl[0], dl[1])} min`;
const jok = (j: number) => (j === 0 ? "" : j === 1 ? " + joker" : ` + ${j} jokerów`);

const OGR_GRY = ["max 2 kontakty", "max 3 kontakty", "gol po minimum 5 podaniach", "gol tylko po podaniu prostopadłym", "bramka po odbiorze w ciągu 5 sekund liczy się podwójnie",
  "bez ograniczeń kontaktów — dużo pojedynków", "jokerzy grają na 1 kontakt", "gol tylko z pierwszej piłki", "każdy musi dotknąć piłki przed strzałem"];
const BRAMKI = ["na 4 małe bramki", "na 2 bramki z bramkarzami", "na bramki-pachołki", "na 2 małe bramki i strefę końcową", "z bramkarzami na pełnowymiarowe bramki"];

export const RODZINY: Rodzina[] = [
  // ——————————— ROZGRZEWKA / AKTYWACJA ———————————
  { id: "rozgrzewka_prew", kat: "rozgrzewka", anim: "rozruch", fokus: [], tagi: ["sila", "wytrz", "szybk", "tech", "takt"], gdzie: ["trawa", "orlik"], rpe: [3, 4], min: [12, 18],
    um: { spraw: 1, rown: 0.6, zwin: 0.4 },
    nazwa: (p) => wez(p.r, ["Rozgrzewka prewencyjna: trucht, skipy A i C, wypady, stabilizacja w podporach", "Rozgrzewka prewencyjna (program „11+”): bieg z krążeniami, ćwiczenia równowagi, wyskoki", "Rozgrzewka: rytmy biegowe, mobilność bioder, „nordyckie” w parach"]),
    cel: () => "przygotowanie aparatu ruchu, prewencja urazów kolan i mięśni dwugłowych" },
  { id: "rozgrzewka_pilka", kat: "rozgrzewka", anim: "podania", fokus: ["technika", "podania"], tagi: ["sila", "wytrz", "szybk", "tech", "takt", "lekki"], gdzie: ["trawa", "orlik", "sala"], rpe: [3, 4], min: [10, 15],
    um: { podK: 0.8, przyj: 0.8, tech: 0.4 },
    nazwa: (p) => `Rozgrzewka z piłką ${wez(p.r, ["w kwadracie 20×20 m — podanie i doskok", "w parach: podanie, przyjęcie kierunkowe, zmiana miejsca", "w trójkątach z zejściem do piłki", "w czwórkach: „podaj i biegnij za podaniem”"])}`,
    cel: () => "aktywacja, czucie piłki, pierwszy kontakt" },
  { id: "aktywacja_szybk", kat: "rozgrzewka", anim: "sprinty", fokus: ["szybkosc"], tagi: ["szybk", "sila"], gdzie: ["trawa", "orlik", "sala"], rpe: [4, 6], min: [8, 12],
    um: { przysp: 0.8, zwin: 0.8, rown: 0.4 },
    nazwa: (p) => `Aktywacja: ${wez(p.r, ["drabinka koordynacyjna i krótkie przyspieszenia", "płotki lekkoatletyczne + start na 5 m", "zabawy reakcyjne w parach (berek, „lustro”)", "zmiany kierunku między pachołkami (slalom 5–10–5)"])}`,
    cel: () => "pobudzenie układu nerwowego, koordynacja, praca stóp" },
  { id: "rozgrzewka_sala", kat: "rozgrzewka", anim: "rozruch", fokus: [], tagi: ["sila", "wytrz", "szybk", "tech", "takt", "lekki"], gdzie: ["sala"], rpe: [3, 4], min: [10, 15],
    um: { zwin: 0.6, rown: 0.6, spraw: 0.6 },
    nazwa: (p) => `Rozgrzewka w sali: ${wez(p.r, ["bieg dookoła boiska z ćwiczeniami ramion, skipy, przeskoki przez ławeczki", "zabawa „piłka parzy” i rozciąganie dynamiczne", "trucht, przeplatanka, krótkie starty z linii bocznej"])}`,
    cel: () => "rozgrzanie w hali, koordynacja" },

  // ——————————— TECHNIKA / RONDO ———————————
  { id: "rondo", kat: "technika", anim: "dziadek", fokus: ["technika", "podania", "zgranie", "ogolny"], tagi: ["sila", "tech", "lekki", "szybk"], gdzie: ["trawa", "orlik", "sala"], minN: 6, rpe: [5, 7], min: [10, 16],
    um: { podK: 1, przyj: 0.9, dec: 0.6, przew: 0.5, tech: 0.4 },
    nazwa: (p) => { const b = p.n >= 14 && czy(p.r, 0.5) ? 3 : 2; const a = Math.max(4, Math.min(8, Math.floor((p.n - b) / (p.n >= 14 ? 2 : 1)))); const kw = 6 + a + calk(p.r, 0, 3);
      return `Dziadek ${a} na ${b}${p.n >= 14 ? " (dwa koła)" : ""} w kwadracie ${kw}×${kw} m — ${wez(p.r, ["na 2 kontakty", "na 1 kontakt", "po 10 podaniach „dziadek” zostaje w środku", "podanie między środkowymi = punkt", "przegrany robi 5 pompek"])}`; },
    cel: () => "szybkość podania i decyzji, gra pod presją, nastawienie po stracie" },
  { id: "podania_figury", kat: "technika", anim: "podania", fokus: ["technika", "podania", "zgranie"], tagi: ["tech", "lekki", "takt"], gdzie: ["trawa", "orlik", "sala"], rpe: [4, 5], min: [12, 18],
    um: { podK: 1.1, przyj: 1, tech: 0.5, bezP: 0.4 },
    nazwa: (p) => wez(p.r, ["Podania w rombie z wymianą pozycji i podaniem do trzeciego", "Podania w kwadracie: „ściana” i podanie na wolne pole", "Figura podań Y z wyjściem do prostopadłej piłki", "Podania w trójkątach: przyjęcie kierunkowe na słabszą nogę", "Kombinacja „trzeci zawodnik” na czterech stacjach"]),
    cel: () => "dokładność podania, przyjęcie kierunkowe, ustawienie ciała" },
  { id: "drybling_1v1", kat: "male_gry", anim: "gierka", fokus: ["drybling", "technika", "atak", "mlodziez"], tagi: ["sila", "tech", "szybk"], gdzie: ["trawa", "orlik", "sala"], rpe: [6, 8], min: [10, 15],
    um: { dryb: 1.2, zwin: 0.7, przysp: 0.5, odb: 0.5, kryc: 0.3 },
    nazwa: (p) => `Pojedynki ${wez(p.r, ["1 na 1 na pole 15×10 m z dwiema małymi bramkami", "1 na 1 z przejęciem po linii — kto przeprowadzi piłkę, ten wygrywa", "1 na 1 po podaniu od trenera, wykończenie na bramkę", "2 na 2 w kanale 20×12 m"])}`,
    cel: () => "gra 1 na 1 w ataku i obronie, zwody, zmiana tempa" },
  { id: "przyjecia", kat: "technika", anim: "podania", fokus: ["technika", "mlodziez"], tagi: ["tech", "lekki"], gdzie: ["trawa", "orlik", "sala"], rpe: [3, 5], min: [10, 15],
    um: { przyj: 1.2, tech: 0.8, slabN: 0 },
    nazwa: (p) => wez(p.r, ["Przyjęcie i prowadzenie piłki słabszą nogą — slalom między pachołkami", "Żonglerka i przyjęcie piłki lecącej z góry (udo, klatka, wewnętrzna)", "Przyjęcie długiej piłki i szybkie zagranie do partnera"]),
    cel: () => "pierwszy kontakt, technika użytkowa" },

  // ——————————— POSIADANIE / MAŁE GRY ———————————
  { id: "gra_posiadanie", kat: "posiadanie", anim: "gierka", fokus: ["zgranie", "podania", "technika", "ogolny", "czytanie"], tagi: ["sila", "wytrz", "takt", "tech"], gdzie: ["trawa", "orlik", "sala"], minN: 8, rpe: [6, 8], min: [12, 20],
    um: { podK: 0.9, dec: 0.8, bezP: 0.7, wizja: 0.4, zesp: 0.6, prac: 0.4 },
    nazwa: (p) => { const s = sklad(p, 4, 8); return `Gra na utrzymanie piłki ${s.k} na ${s.k}${jok(s.j)} na polu ${pole(p, 2 * s.k + s.j, 85)} — ${wez(p.r, ["10 podań = punkt", "przejście do drugiej strefy po 6 podaniach", "jokerzy na liniach bocznych", "max 2 kontakty, po stracie 5 sekund na odbiór"])} (${serie(p.r, 3, 5, [3, 5])})`; },
    cel: () => "gra pozycyjna, szerokość i głębokość, reakcja po stracie" },
  { id: "male_gry", kat: "male_gry", anim: "gierka", fokus: ["kondycja", "ogolny", "atak", "obrona", "fizycznosc", "zgranie"], tagi: ["sila"], gdzie: ["trawa", "orlik", "sala"], minN: 6, rpe: [7, 9], min: [14, 22],
    um: { wytrz: 0.8, sila: 0.6, odb: 0.6, przysp: 0.5, dec: 0.5, prac: 0.6 },
    nazwa: (p) => { const s = sklad(p, 3, 5); return `Gra ${s.k} na ${s.k}${jok(s.j)}${s.pola > 1 ? " na dwóch polach" : ""} na polu ${pole(p, 2 * s.k + s.j, 70)}, ${wez(p.r, BRAMKI)}, ${wez(p.r, OGR_GRY)} (${serie(p.r, 4, 6, [2, 4])})`; },
    cel: () => "intensywność, pojedynki, szybkie decyzje na małej przestrzeni" },
  { id: "duze_gry", kat: "duze_gry", anim: "gierka", fokus: ["kondycja", "zgranie", "ogolny", "obrona", "atak"], tagi: ["wytrz"], gdzie: ["trawa"], minN: 14, rpe: [6, 8], min: [18, 30],
    um: { wytrz: 1, zesp: 0.7, ust: 0.6, bezP: 0.5, dec: 0.4, prac: 0.6 },
    nazwa: (p) => { const s = sklad(p, 7, 11); return `Gra ${s.k} na ${s.k}${jok(s.j)} na ${s.k >= 10 ? "pełnym boisku" : `polu ${pole(p, 2 * s.k + s.j, 170)}`} w ustawieniu ${p.formacja} — ${wez(p.r, ["przejścia z obrony do ataku", "pressing po stracie i kontrpressing", "atak szybki po odbiorze w środkowej strefie", "budowanie akcji od bramkarza", "zmiana strony gry przez środkowych obrońców"])} (${serie(p.r, 2, 3, [8, 12])})`; },
    cel: () => "wytrzymałość specjalna, automatyzmy w ustawieniu meczowym" },
  { id: "przejscia", kat: "posiadanie", anim: "gierka", fokus: ["atak", "obrona", "zgranie", "szybkosc"], tagi: ["sila", "wytrz", "takt"], gdzie: ["trawa", "orlik"], minN: 10, rpe: [7, 9], min: [14, 20],
    um: { przysp: 0.6, dec: 0.7, bezP: 0.6, przew: 0.6, prac: 0.6, odb: 0.4 },
    nazwa: (p) => { const s = sklad(p, 4, 7); return `Przejścia: ${s.k} na ${s.k} + ${wez(p.r, ["2 bramki kontrataku", "strefa kontry za linią środkową", "dobiegający obrońca"])} — po odbiorze 8 sekund na strzał (${serie(p.r, 4, 6, [3, 4])})`; },
    cel: () => "szybkie przejście po odbiorze i reakcja po stracie" },
  { id: "futsal", kat: "male_gry", anim: "gierka", fokus: ["technika", "ogolny", "drybling", "kondycja"], tagi: ["sila", "tech", "wytrz"], gdzie: ["sala"], minN: 6, rpe: [7, 8], min: [20, 35],
    um: { tech: 0.8, przyj: 0.8, dryb: 0.6, zwin: 0.6, dec: 0.5 },
    nazwa: (p) => { const s = sklad(p, 4, 5); return `Gra ${s.k} na ${s.k} na hali piłką futsalową${s.j ? ` (${s.j} czeka na zmianę)` : ""} — ${wez(p.r, ["zmiany co 4 minuty", "wygrany zostaje na boisku", "gol z własnej połowy liczy się podwójnie", "bez wybijania na aut"])}`; },
    cel: () => "technika w ciasnych przestrzeniach, gra kombinacyjna" },
  { id: "gierka_konc", kat: "male_gry", anim: "gierka", fokus: [], tagi: ["sila", "wytrz", "tech", "takt", "szybk"], gdzie: ["trawa", "orlik"], minN: 6, rpe: [6, 8], min: [15, 30],
    um: { dec: 0.5, wyk: 0.4, prac: 0.4, wytrz: 0.4, zesp: 0.4 },
    nazwa: (p) => { const s = sklad(p, 4, 9); return `Gierka na koniec: ${s.k} na ${s.k}${jok(s.j)}${p.br >= 2 ? " z bramkarzami" : " na małe bramki"} — ${wez(p.r, ["„do dwóch goli, przegrany schodzi”", "żonaci kontra kawalerowie", "starsi kontra młodzi", "dowolna gra, sędziuje asystent", "kto przegra, zbiera pachołki"])}`; },
    cel: () => "gra, radość z piłki, rywalizacja na koniec zajęć" },

  // ——————————— TAKTYKA ———————————
  { id: "przesuwanie", kat: "taktyka", anim: "taktyka", fokus: ["obrona", "zgranie", "czytanie"], tagi: ["takt", "lekki", "wytrz"], gdzie: ["trawa"], minN: 8, rpe: [4, 6], min: [15, 25],
    um: { ust: 1.1, kryc: 0.7, konc: 0.6, zesp: 0.7, przew: 0.6 },
    nazwa: (p) => `Przesuwanie formacji obronnej ${p.formacja.split("-")[0] === "3" ? "trzyosobowej" : p.formacja.split("-")[0] === "5" ? "pięcioosobowej" : "czteroosobowej"} ${wez(p.r, ["za piłką podawaną przez trenera", "przeciwko 6 atakującym na połowie", "z asekuracją i zawężaniem", "z wyjściem do pułapki ofsajdowej", "w niskim bloku przed polem karnym"])}`,
    cel: () => "ustawienie bez piłki, komunikacja w linii obrony, asekuracja" },
  { id: "pressing", kat: "taktyka", anim: "taktyka", fokus: ["obrona", "zgranie", "kondycja"], tagi: ["takt", "wytrz", "sila"], gdzie: ["trawa", "orlik"], minN: 10, rpe: [6, 8], min: [15, 22],
    um: { prac: 1, przew: 0.7, przysp: 0.5, zesp: 0.7, agr: 0.3 },
    nazwa: (p) => `Pressing ${wez(p.r, ["wysoki — zamknięcie wyprowadzenia od bramkarza", "w środkowej strefie z pułapką przy linii bocznej", "po stracie (5 sekund) i powrót do bloku", "sygnały do doskoku: podanie do tyłu, złe przyjęcie"])}: ${calk(p.r, 6, 8)} na ${calk(p.r, 6, 8)} ${p.rywal ? `— schemat rozegrania jak u ${dopKlubu(p.rywal)}` : ""}`.trim(),
    cel: () => "doskok, odcinanie linii podań, odbiór wysoko" },
  { id: "wyprowadzenie", kat: "taktyka", anim: "taktyka", fokus: ["zgranie", "podania", "czytanie", "bramkarski"], tagi: ["takt", "tech", "lekki"], gdzie: ["trawa"], minN: 10, rpe: [5, 6], min: [15, 22],
    um: { podK: 0.8, dec: 0.8, wizja: 0.6, opan: 0.5, nogi: 0.8 },
    nazwa: (p) => `Wyprowadzenie piłki od bramkarza w ustawieniu ${p.formacja} ${wez(p.r, ["pod pressingiem 4 zawodników", "z zejściem defensywnego pomocnika między stoperów", "przez bocznego obrońcę i podanie do „dziesiątki”", "długą piłką na napastnika i walka o drugą piłkę"])}`,
    cel: () => "budowanie akcji od tyłu, spokój pod presją" },
  { id: "atak_pozycyjny", kat: "taktyka", anim: "taktyka", fokus: ["atak", "zgranie", "podania"], tagi: ["takt", "wytrz"], gdzie: ["trawa"], minN: 12, rpe: [5, 7], min: [15, 25],
    um: { bezP: 0.9, wizja: 0.7, kreat: 0.6, podK: 0.6, dosr: 0.4, wyk: 0.4 },
    nazwa: (p) => `Atak pozycyjny ${calk(p.r, 8, 10)} na ${calk(p.r, 6, 8)} na połowie ${wez(p.r, ["— rotacje w bocznym sektorze", "— wejście w pole karne „półprzestrzenią”", "— zmiana strony i dośrodkowanie", "— gra przez „dziesiątkę” i podanie prostopadłe"])}${p.rywal ? ` przeciw ustawieniu ${p.rywal}` : ""}`,
    cel: () => "rozegranie przeciw ustawionej obronie, ruch bez piłki" },
  { id: "kontra", kat: "taktyka", anim: "gierka", fokus: ["atak", "szybkosc", "wykonczenie"], tagi: ["szybk", "sila"], gdzie: ["trawa", "orlik"], minN: 6, rpe: [7, 9], min: [10, 16],
    um: { przysp: 0.8, szyb: 0.6, wyk: 0.7, bezP: 0.6, dec: 0.5 },
    nazwa: (p) => `Kontratak ${wez(p.r, ["3 na 2 z dobiegającym obrońcą", "2 na 1 z wykończeniem w 6 sekund", "4 na 3 od linii środkowej", "po odbiorze w środku pola — sprint skrzydłowych"])}`,
    cel: () => "szybki atak, liczebna przewaga, decyzja o podaniu" },
  { id: "taktyka_11", kat: "taktyka", anim: "taktyka", fokus: ["zgranie", "obrona", "atak"], tagi: ["takt", "lekki"], gdzie: ["trawa"], minN: 16, tylko: ["pro", "polpro"], rpe: [4, 5], min: [20, 30],
    um: { zesp: 1, ust: 0.8, konc: 0.6, dec: 0.5 },
    nazwa: (p) => `Ustawienie meczowe 11 na 11 w tempie spacerowym — ${p.formacja}${p.rywal ? `, warianty pod ${p.rywal.replace(/^/, "grę ")}` : ""}: ${wez(p.r, ["wysokość linii obrony", "zachowanie przy stałych fragmentach rywala", "zmiana ustawienia przy prowadzeniu", "role przy wyprowadzeniu piłki"])}`,
    cel: () => "plan na mecz, automatyzmy całego zespołu" },

  // ——————————— FINALIZACJA ———————————
  { id: "strzaly", kat: "finalizacja", anim: "strzaly", fokus: ["wykonczenie", "atak"], tagi: ["szybk", "tech", "sila"], gdzie: ["trawa", "orlik"], minN: 4, rpe: [5, 7], min: [12, 20],
    um: { wyk: 1.2, opan: 0.6, dyst: 0.5, ref: 0.6, jeden: 0.4 },
    nazwa: (p) => `Wykończenie: ${wez(p.r, ["strzał z pierwszej piłki po odegraniu „ściany”", "przyjęcie tyłem do bramki, obrót i strzał", "strzały z 16–18 m po podaniu z boku", "sytuacje 1 na 1 z bramkarzem po podaniu prostopadłym", "dobitki po strzale z dystansu", "strzał po dryblingu ze skrzydła do środka"])}${p.br === 0 ? " (bez bramkarza — strzały w rogi bramki oznaczone pachołkami)" : ""}`,
    cel: () => "skuteczność, zimna krew, technika strzału" },
  { id: "dosrodkowania", kat: "finalizacja", anim: "stale", fokus: ["atak", "wykonczenie"], tagi: ["tech", "wytrz", "szybk"], gdzie: ["trawa"], minN: 6, rpe: [5, 7], min: [12, 20],
    um: { dosr: 1.1, glow: 0.9, bezP: 0.6, wyk: 0.6, przed: 0.5, chwyt: 0.4 },
    nazwa: (p) => `Akcje skrzydłami: ${wez(p.r, ["obieganie bocznego obrońcy i dośrodkowanie", "wrzutka z linii końcowej na bliższy słupek", "dośrodkowanie z pierwszej piłki, wbiegnięcie trzech zawodników", "cofnięta piłka na 11. metr"])} — wykończenie ${wez(p.r, ["głową", "z woleja", "na dalszym słupku"])}`,
    cel: () => "gra skrzydłami, timing wbiegnięcia w pole karne" },
  { id: "dystans", kat: "finalizacja", anim: "strzaly", fokus: ["wykonczenie", "technika"], tagi: ["tech", "lekki"], gdzie: ["trawa", "orlik"], minN: 3, rpe: [4, 6], min: [10, 15],
    um: { dyst: 1.3, tech: 0.4, ref: 0.6 },
    nazwa: (p) => `Strzały z dystansu ${wez(p.r, ["z 20–22 m po zagraniu z boku", "po wycofaniu piłki przed pole karne", "z rzutu wolnego pośredniego wycofanego przed pole", "konkurs: trafienie w „okienko” za punkt"])}`,
    cel: () => "uderzenie z dystansu, czystość kontaktu" },

  // ——————————— STAŁE FRAGMENTY ———————————
  { id: "sfg_atak", kat: "sfg", anim: "stale", fokus: ["stale", "atak"], tagi: ["sfg", "lekki", "szybk", "takt"], gdzie: ["trawa", "orlik"], minN: 8, rpe: [3, 5], min: [12, 20],
    um: { rozne: 1, glow: 0.9, bezP: 0.5, wolne: 0.5 },
    nazwa: (p) => `Stałe fragmenty w ataku — rzuty rożne: ${wez(p.r, ["na bliższy słupek z przedłużeniem", "krótko rozegrany rożny i wrzutka z 25 m", "zasłona (blok) dla najlepszego główkującego", "na 16. metr do wbiegającego"])}${p.wykonawcy.length ? `; dośrodkowuje ${p.wykonawcy[0]}` : ""}`,
    cel: () => "warianty SFG, wbiegnięcia, zasłony — gole „z niczego”" },
  { id: "sfg_obrona", kat: "sfg", anim: "stale", fokus: ["stale", "obrona"], tagi: ["sfg", "lekki", "takt"], gdzie: ["trawa", "orlik"], minN: 8, rpe: [3, 5], min: [10, 18],
    um: { glow: 0.8, kryc: 0.8, ust: 0.6, konc: 0.6, przed: 0.8, kom: 0.6 },
    nazwa: (p) => `Obrona stałych fragmentów: ${wez(p.r, ["krycie strefowe + 2 kryjących indywidualnie", "krycie indywidualne, zawodnik na słupku", "ustawienie muru i wyjście po strzale", "obrona rożnych krótko rozegranych"])}${p.rywal ? ` — tak, jak rozgrywa je ${p.rywal.replace(/^/, "drużyna ")}` : ""}`,
    cel: () => "zero straconych goli po rożnych i wolnych" },
  { id: "wolne_karne", kat: "sfg", anim: "strzaly", fokus: ["stale", "wykonczenie"], tagi: ["sfg", "lekki", "tech"], gdzie: ["trawa", "orlik"], minN: 2, rpe: [2, 4], min: [10, 15],
    um: { wolne: 1.2, karne: 1, opan: 0.5, ref: 0.4, jeden: 0.3 },
    nazwa: (p) => `${wez(p.r, ["Rzuty wolne bezpośrednie zza muru-manekinów", "Rzuty karne — seria po 5 na zmęczeniu, po sprincie", "Rzuty wolne z bocznych sektorów: wrzutka między bramkarza a linię obrony", "Karne „jak w meczu”: losowanie kolejności i wejście od koła"])}${p.wykonawcy.length ? ` (${p.wykonawcy.slice(0, 3).join(", ")})` : ""}`,
    cel: () => "pewność wykonawców stałych fragmentów" },
  { id: "auty", kat: "sfg", anim: "stale", fokus: ["stale"], tagi: ["sfg", "lekki"], gdzie: ["trawa", "orlik"], minN: 6, rpe: [2, 4], min: [6, 10],
    um: { zesp: 0.4, bezP: 0.5, sila: 0.2 },
    nazwa: (p) => `Wrzuty z autu: ${wez(p.r, ["długi aut w pole karne", "szybkie wznowienie do odwracającego się pomocnika", "wariant z zasłoną przy linii"])}`,
    cel: () => "przewaga z prostych wznowień" },

  // ——————————— MOTORYKA ———————————
  { id: "szybkosc", kat: "motoryka", anim: "sprinty", fokus: ["szybkosc", "kondycja"], tagi: ["szybk"], gdzie: ["trawa", "orlik", "sala"], rpe: [6, 8], min: [10, 16],
    um: { przysp: 1.1, szyb: 0.9, zwin: 0.5 },
    nazwa: (p) => `Szybkość: ${wez(p.r, ["starty z różnych pozycji na 5–10–20 m", "sprinty z reakcją na sygnał wzrokowy", "wyścigi w parach z piłką na 30 m", "sprinty 4 × 30 m z pełnym odpoczynkiem", "starty ze zmianą kierunku i dobiegnięciem do piłki"])}${p.szczebel === "pro" ? " — pomiar fotokomórkami" : ""}`,
    cel: () => "szybkość startowa i maksymalna" },
  { id: "interwaly", kat: "motoryka", anim: "sprinty", fokus: ["kondycja", "fizycznosc"], tagi: ["wytrz"], gdzie: ["trawa", "orlik"], rpe: [8, 9], min: [12, 18],
    um: { wytrz: 1.3, spraw: 0.5 },
    nazwa: (p) => `Wytrzymałość: ${wez(p.r, ["interwały 15/15 s (2 serie po 8 minut)", "biegi 6 × 300 m w tempie progowym", "„boxy” — bieg dookoła pola karnego na czas", "interwały z piłką: prowadzenie i podanie na 40 m"])}`,
    cel: () => "wydolność, powtarzalność wysiłku" },
  { id: "bieg_ciagly", kat: "motoryka", anim: "rozruch", fokus: ["kondycja"], tagi: ["wytrz", "regen"], gdzie: ["trawa"], tylko: ["amator", "polpro"], rpe: [5, 6], min: [15, 25],
    um: { wytrz: 1, spraw: 0.6 },
    nazwa: (p) => wez(p.r, ["Bieg ciągły dookoła boiska (zmienne tempo)", "Bieg ciągły po leśnej ścieżce obok stadionu", "Trucht dookoła boiska z przyspieszeniami na prostych"]),
    cel: () => "baza tlenowa — na niższym szczeblu podstawa kondycji" },
  { id: "plyometria", kat: "motoryka", anim: "sprinty", fokus: ["fizycznosc", "szybkosc"], tagi: ["sila"], gdzie: ["trawa", "orlik", "sala"], tylko: ["pro", "polpro"], rpe: [6, 8], min: [8, 12],
    um: { skocz: 1.1, sila: 0.6, przysp: 0.6 },
    nazwa: (p) => `Plyometria: ${wez(p.r, ["przeskoki przez płotki i wyskok do główki", "skoki obunóż na skrzynię", "wieloskoki i start na 10 m", "wyskoki do piłki zawieszonej na drążku"])}`,
    cel: () => "moc, skoczność, siła eksplozywna" },
  { id: "obwod_sala", kat: "motoryka", anim: "rozruch", fokus: ["kondycja", "fizycznosc"], tagi: ["sila", "wytrz"], gdzie: ["sala"], rpe: [6, 8], min: [15, 25],
    um: { sila: 0.8, wytrz: 0.8, rown: 0.5 },
    nazwa: (p) => `Obwód stacyjny w sali: ${calk(p.r, 6, 10)} stacji po 40 s — ${wez(p.r, ["drabinki, piłki lekarskie, skakanka, deska", "ławeczki, materace, gumy oporowe, burpees", "przysiady z piłką lekarską, wspięcia, „pajacyki”, plank"])}`,
    cel: () => "siła ogólna i kondycja, gdy boisko niedostępne" },

  // ——————————— SIŁOWNIA ———————————
  { id: "silownia", kat: "silownia", anim: null, fokus: ["fizycznosc", "kondycja"], tagi: ["sila", "wytrz"], gdzie: ["silownia"], rpe: [6, 8], min: [45, 65],
    um: { sila: 1.3, skocz: 0.5, rown: 0.5, spraw: 0.4 },
    nazwa: (p) => `Siłownia: ${wez(p.r, ["przysiad, martwy ciąg rumuński, wykroki, core", "trening siły maksymalnej dolnych partii + stabilizacja", "trening obwodowy z kettlami i gumami", "siła eksplozywna: zarzut, wyskoki z obciążeniem, rzuty piłką lekarską"])}${p.kondycyjny ? " — indywidualne obciążenia od trenera przygotowania fizycznego" : ""}`,
    cel: () => "siła i odporność na urazy w pojedynkach" },
  { id: "prewencja", kat: "prewencja", anim: null, fokus: [], tagi: ["sila", "regen", "lekki"], gdzie: ["silownia", "sala"], rpe: [3, 5], min: [15, 25],
    um: { spraw: 0.8, rown: 0.6 },
    nazwa: (p) => `Prewencja: ${wez(p.r, ["ćwiczenia ekscentryczne mięśni dwugłowych („nordyckie”)", "stabilizacja kolan i stawów skokowych na niestabilnym podłożu", "Copenhagen plank — wzmacnianie przywodzicieli", "mobilność bioder i odcinka lędźwiowego"])}`,
    cel: () => "mniej urazów mięśniowych i pachwin" },

  // ——————————— BRAMKARZE ———————————
  { id: "br_interwencje", kat: "bramkarze", anim: "strzaly", fokus: ["bramkarski"], tagi: ["sila", "szybk", "tech", "takt", "wytrz", "lekki"], gdzie: ["trawa", "orlik", "sala"], rpe: [6, 8], min: [25, 40],
    um: { ref: 1.2, reka: 0.8, chwyt: 0.7, zwin: 0.5, jeden: 0.6 },
    nazwa: (p) => `Trening bramkarzy${p.trenerBr ? " z trenerem bramkarzy" : " (z asystentem)"}: ${wez(p.r, ["interwencje po strzałach z bliska i padanie na obie strony", "obrona strzałów z dystansu i wybicie piłki poza słupek", "wyjścia do dośrodkowań w tłoku", "sytuacje 1 na 1 — skracanie kąta", "gra nogami pod pressingiem i długie wznowienia", "seria refleksu: strzały z 7 m po rykoszecie"])}`,
    cel: () => "technika bramkarska, refleks, gra na przedpolu" },

  // ——————————— WYCISZENIE / ODNOWA / WIDEO ———————————
  { id: "wyciszenie", kat: "wyciszenie", anim: "rozciaganie", fokus: [], tagi: ["sila", "wytrz", "szybk", "tech", "takt", "lekki", "regen", "sfg"], gdzie: ["trawa", "orlik", "sala"], rpe: [1, 2], min: [8, 12],
    um: { spraw: 0.5 },
    nazwa: (p) => wez(p.r, ["Wyciszenie: trucht i rozciąganie statyczne", "Rozciąganie w kole i krótka odprawa trenera", "Rolowanie i rozciąganie w parach", p.pogoda.temp <= 3 ? "Krótki trucht i rozciąganie w szatni (zimno)" : "Trucht wyciszający i rozciąganie"]),
    cel: () => "regeneracja po wysiłku" },
  { id: "odnowa", kat: "odnowa", anim: null, fokus: [], tagi: ["regen"], gdzie: ["odnowa"], rpe: [1, 2], min: [40, 60],
    um: { spraw: 0.6 },
    nazwa: (p) => wez(p.r, ["Odnowa: basen, jacuzzi, sauna", "Odnowa: rower stacjonarny, rolowanie, masaże", "Odnowa: krioterapia i rozciąganie", "Odnowa: basen i rozluźnienie"]),
    cel: () => "regeneracja po meczu" },
  { id: "wideo_rywal", kat: "wideo", anim: null, fokus: ["zgranie", "obrona", "atak", "stale", "czytanie"], tagi: ["takt", "sfg", "lekki"], gdzie: ["wideo"], rpe: [1, 1], min: [25, 45],
    um: { przew: 0.6, ust: 0.5, dec: 0.4, konc: 0.4 },
    nazwa: (p) => `Analiza wideo${p.rywal ? ` ${p.rywal}` : " najbliższego rywala"}: ${wez(p.r, ["ustawienie przy stałych fragmentach i najgroźniejsi w powietrzu", "jak wyprowadzają piłkę i gdzie ich pressować", "skrzydłowi i boczni obrońcy — kto zostawia miejsce", "ostatnie trzy mecze: gole stracone i strzelone"])}${p.analityk ? " (montaż: analityk)" : " (montaż: trener)"}`,
    cel: () => "przygotowanie taktyczne do meczu" },
  { id: "wideo_mecz", kat: "wideo", anim: null, fokus: [], tagi: ["regen", "lekki"], gdzie: ["wideo"], rpe: [1, 1], min: [20, 35],
    um: { dec: 0.5, ust: 0.5, konc: 0.4 },
    nazwa: (p) => `Odprawa wideo po meczu: ${wez(p.r, ["błędy przy straconych golach", "pressing — co działało, a co nie", "akcje bramkowe i sytuacje niewykorzystane", "zachowanie po stracie piłki"])}`,
    cel: () => "wnioski z ostatniego meczu" },

  // ——————————— ROZBUDOWA (trening zintegrowany: każda umiejętność ma swoje ćwiczenia) ———————————
  { id: "fifa11", kat: "rozgrzewka", anim: "rozruch", fokus: [], tagi: ["sila", "wytrz", "szybk", "tech", "takt", "regen"], gdzie: ["trawa", "orlik", "sala"], rpe: [3, 4], min: [15, 20],
    um: { spraw: 1, rown: 0.9, zwin: 0.5, sila: 0.3 },
    nazwa: (p) => `Program prewencyjny „11+”: ${wez(p.r, ["część 1 — bieg z ćwiczeniami, część 2 — nordyckie, deska boczna, przysiad na jednej nodze", "skoki z lądowaniem na jednej nodze, stabilizacja kolana nad stopą, bieg z przyspieszeniami", "deska, „nordyckie” w parach, wyskoki pionowe i przeskoki boczne"])}`,
    cel: () => "prewencja urazów kolan, stawów skokowych i mięśni dwugłowych (rozgrzewka w każdym treningu)" },
  { id: "pojedynki", kat: "male_gry", anim: "gierka", fokus: ["fizycznosc", "obrona", "ogolny"], tagi: ["sila"], gdzie: ["trawa", "orlik", "sala"], minN: 4, rpe: [7, 9], min: [10, 16],
    um: { sila: 1, odb: 1, rown: 0.7, odw: 0.8, kryc: 0.5, det: 0.4, agr: 0.3 },
    nazwa: (p) => `Pojedynki ${wez(p.r, ["1 na 1 o piłkę zagraną górą (walka bark w bark)", "1 na 1 z kryciem „na plecach” i obrotem", "2 na 2 w korytarzu 10 m szerokości na małe bramki", "1 na 1 z wyścigiem do piłki zagranej za plecy"])} — ${calk(p.r, 6, 10)} serii po ${calk(p.r, 20, 40)} s`,
    cel: () => "gra ciałem, odbiór bez faulu, odwaga w kontakcie" },
  { id: "kontrpressing", kat: "posiadanie", anim: "gierka", fokus: ["obrona", "zgranie", "kondycja"], tagi: ["sila", "wytrz", "takt"], gdzie: ["trawa", "orlik"], minN: 8, rpe: [7, 9], min: [12, 18],
    um: { prac: 1, przew: 0.8, zesp: 0.7, przysp: 0.5, det: 0.5, odb: 0.4, agr: 0.3 },
    nazwa: (p) => { const k = Math.max(4, Math.min(8, Math.floor(p.n / 2))); return `Gra ${k} na ${k} — kontrpressing: ${wez(p.r, ["po stracie 5 sekund na odbiór, odbiór = punkt", "drużyna tracąca piłkę musi ją odzyskać w strefie straty", "po stracie trzech najbliższych doskakuje, reszta zamyka podania"])} (${calk(p.r, 4, 6)} × ${calk(p.r, 3, 4)} min)`; },
    cel: () => "natychmiastowa reakcja po stracie, odbiór wysoko" },
  { id: "budowanie_br", kat: "taktyka", anim: "taktyka", fokus: ["zgranie", "podania", "bramkarski", "czytanie"], tagi: ["takt", "tech", "lekki"], gdzie: ["trawa"], minN: 8, rpe: [5, 6], min: [15, 22],
    um: { nogi: 1.1, wybic: 0.6, wyrz: 0.6, podK: 0.8, podD: 0.6, przyj: 0.6, opan: 0.6, kom: 0.5 },
    nazwa: (p) => `Budowanie gry od bramkarza: ${wez(p.r, ["rozegranie 3+1 przeciw pressingowi dwóch napastników", "wyjście spod pressingu przez „szóstkę” schodzącą między stoperów", "bramkarz jako dodatkowy obrońca — gra 4+1 na 3", "długie wznowienie na drugą piłkę i zbieranie"])}${p.trenerBr ? " (z trenerem bramkarzy)" : ""}`,
    cel: () => "spokojne wyprowadzenie piłki, gra bramkarza nogami pod presją" },
  { id: "slaba_noga", kat: "technika", anim: "podania", fokus: ["technika", "podania", "mlodziez"], tagi: ["tech", "lekki"], gdzie: ["trawa", "orlik", "sala"], rpe: [3, 5], min: [10, 15],
    um: { przyj: 0.7, podK: 0.7, tech: 0.7, dryb: 0.3 },
    nazwa: (p) => `Gra słabszą nogą: ${wez(p.r, ["podania i przyjęcia tylko słabszą nogą w parach", "żonglerka i prowadzenie piłki słabszą nogą", "strzały słabszą nogą po przyjęciu kierunkowym", "rondo — kontakt słabszą nogą obowiązkowy"])}`,
    cel: () => "obunożność — mniej przewidywalny zawodnik" },
  { id: "glowki", kat: "finalizacja", anim: "stale", fokus: ["wykonczenie", "stale", "obrona"], tagi: ["sila", "tech", "sfg"], gdzie: ["trawa", "orlik"], minN: 4, rpe: [5, 7], min: [10, 15],
    um: { glow: 1.3, skocz: 0.8, odw: 0.5, rown: 0.4, wyk: 0.3 },
    nazwa: (p) => `Gra głową: ${wez(p.r, ["wybicia głową po długich podaniach — na odległość i do partnera", "strzały głową po dośrodkowaniu z obu stron", "wyskok z odbicia jednonóż w walce o górną piłkę", "„główkowy” mecz 2 na 2 na małe bramki"])}`,
    cel: () => "timing wyskoku, siła i kierunek główki" },
  { id: "podania_dlugie", kat: "technika", anim: "podania", fokus: ["podania", "technika", "atak"], tagi: ["tech", "takt", "lekki"], gdzie: ["trawa"], rpe: [4, 5], min: [10, 15],
    um: { podD: 1.3, wizja: 0.6, dosr: 0.4, przyj: 0.5 },
    nazwa: (p) => `Podania długie: ${wez(p.r, ["przerzuty na drugą stronę 40–50 m i przyjęcie w biegu", "piłka za linię obrony do wbiegającego napastnika", "zmiana strony gry w trzech tempach", "diagonalne podania ze środka na wolne skrzydło"])}`,
    cel: () => "zmiana strony gry, otwierające podanie za obronę" },
  { id: "decyzje", kat: "posiadanie", anim: "gierka", fokus: ["czytanie", "zgranie", "ogolny"], tagi: ["tech", "takt", "lekki"], gdzie: ["trawa", "orlik", "sala"], minN: 6, rpe: [5, 7], min: [12, 18],
    um: { dec: 1.1, wizja: 0.8, przew: 0.6, konc: 0.5, kreat: 0.5 },
    nazwa: (p) => `Gra decyzyjna: ${wez(p.r, ["kolor znacznika pokazany przez trenera wyznacza bramkę do ataku", "gra na 3 drużyny — przegrana schodzi po 2 minutach", "liczba w głos = zmiana kierunku ataku", "dwie piłki w grze, liczy się tylko podanie do wolnego"])}`,
    cel: () => "szybkie decyzje i skanowanie boiska pod presją czasu" },
  { id: "trening_mentalny", kat: "wideo", anim: null, fokus: ["czytanie", "mlodziez"], tagi: ["lekki", "tech", "takt", "regen"], gdzie: ["wideo"], rpe: [1, 2], min: [25, 40],
    um: { konc: 1, opan: 1, det: 0.7, dec: 0.4, przyw: 0.3 },
    nazwa: (p) => `Trening mentalny${p.szczebel === "pro" ? " z psychologiem sportowym" : ""}: ${wez(p.r, ["rutyny przed rzutem karnym i oddech", "wizualizacja meczu i reakcji po stracie gola", "koncentracja: gry na czas reakcji i uwagę", "radzenie sobie z presją trybun i błędami", "cele indywidualne na rundę i rozmowy w parach"])}`,
    cel: () => "koncentracja, opanowanie, odporność na presję" },
  // ——— bramkarze: osobne jednostki z trenerem bramkarzy — każda umiejętność bramkarska ———
  { id: "br_przedpole", kat: "bramkarze", anim: "stale", fokus: ["bramkarski"], tagi: ["sila", "tech", "takt", "sfg"], gdzie: ["trawa", "orlik"], rpe: [6, 8], min: [25, 35],
    um: { przed: 1.2, chwyt: 1, kom: 0.8, skocz: 0.6, odw: 0.5 },
    nazwa: (p) => `Trening bramkarzy${p.trenerBr ? " z trenerem bramkarzy" : ""}: gra na przedpolu — ${wez(p.r, ["wyjścia do dośrodkowań w tłoku i łapanie w najwyższym punkcie", "komunikacja z obrońcami przy rożnych („moja!”, „wychodzimy!”)", "piąstkowanie pod presją i asekuracja"])}`,
    cel: () => "panowanie nad polem karnym, chwyt górnych piłek, dyrygowanie obroną" },
  { id: "br_nogi", kat: "bramkarze", anim: "podania", fokus: ["bramkarski", "podania"], tagi: ["tech", "takt", "lekki"], gdzie: ["trawa", "orlik"], rpe: [4, 6], min: [20, 30],
    um: { nogi: 1.2, wybic: 1, wyrz: 0.8, podK: 0.5, opan: 0.5, podD: 0.4 },
    nazwa: (p) => `Trening bramkarzy: gra nogami i wznowienia — ${wez(p.r, ["podania pod pressingiem napastnika", "wykopy z ręki i z ziemi na strefy", "szybki wyrzut ręką do kontry", "przyjęcie kierunkowe i podanie do bocznego obrońcy"])}`,
    cel: () => "bramkarz pierwszym rozgrywającym, szybkie i celne wznowienia" },
  { id: "br_1v1", kat: "bramkarze", anim: "strzaly", fokus: ["bramkarski"], tagi: ["szybk", "sila", "tech"], gdzie: ["trawa", "orlik", "sala"], rpe: [6, 8], min: [20, 30],
    um: { jeden: 1.3, przysp: 0.6, opan: 0.7, odw: 0.6, ref: 0.5 },
    nazwa: (p) => `Trening bramkarzy: sytuacje sam na sam — ${wez(p.r, ["skracanie kąta i „bloki” (pozycja K)", "wyjście do podania prostopadłego przed napastnikiem", "czekanie do końca — nie kłaść się pierwszym"])}`,
    cel: () => "pewność w sytuacjach 1 na 1" },
  { id: "br_refleks", kat: "bramkarze", anim: "strzaly", fokus: ["bramkarski"], tagi: ["szybk", "tech", "lekki", "wytrz"], gdzie: ["trawa", "orlik", "sala"], rpe: [6, 8], min: [20, 30],
    um: { ref: 1.3, zwin: 0.8, reka: 0.7, konc: 0.5 },
    nazwa: (p) => `Trening bramkarzy: refleks i praca rąk — ${wez(p.r, ["strzały z 7–9 m po rykoszecie od manekina", "seria interwencji z padaniem na obie strony", "piłki tenisowe i reakcja na sygnał świetlny", "obrona po strzale „zza zasłony”"])}`,
    cel: () => "refleks, pewne ręce, szybkie podniesienie się" },
];
export const RODZINA: Record<string, Rodzina> = Object.fromEntries(RODZINY.map((r) => [r.id, r]));

/** Składa konkretny blok z rodziny (parametry z ziarna). */
export function zbudujBlok(rod: Rodzina, p: KtxCw, skalaMin = 1, grupa?: Blok["grupa"]): Blok {
  const min = Math.max(5, Math.round(((rod.min[0] + p.r() * (rod.min[1] - rod.min[0])) * skalaMin) / 5) * 5 || rod.min[0]);
  const rpe = Math.round(rod.rpe[0] + p.r() * (rod.rpe[1] - rod.rpe[0]));
  return { rodzina: rod.id, kat: rod.kat, nazwa: rod.nazwa(p), cel: rod.cel(p), min, rpe, anim: rod.anim, um: rod.um, grupa };
}

/** Rodziny pasujące do miejsca, liczby zawodników i szczebla. */
export function pasujace(p: KtxCw, f: (r: Rodzina) => boolean): Rodzina[] {
  return RODZINY.filter((r) => r.gdzie.includes(p.gdzie) && (r.minN ?? 0) <= p.n && (!r.tylko || r.tylko.includes(p.szczebel)) && f(r));
}
