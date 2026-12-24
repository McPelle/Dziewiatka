// Metodyka treningu: jednostki treningowe mikrocyklu, szablony planu tygodnia, periodyzacja (mezocykl 3:1, tapering,
// tydzień z dwoma meczami, przerwa reprezentacyjna, rytm amatorski) i auto-plan asystenta.
// Mikrocykl wg dnia meczowego (MD): MD+1 regeneracja, MD+2 uzupełnienie, MD-4 siła (małe gry, duża liczba akcji
// i hamowań), MD-3 wytrzymałość (duże gry, duże przestrzenie), MD-2 szybkość (krótkie sprinty, pełny odpoczynek),
// MD-1 aktywacja i SFG (tactical periodization; model stosowany w Ekstraklasie i akademiach PZPN — Szkoła Trenerów
// PZPN, kursy UEFA A/Pro). Tapering: zmniejszenie objętości 30–50% przy utrzymanej intensywności przed ważnym meczem.
// Mezocykl 3:1: trzy tygodnie narastających obciążeń i tydzień rozładowania (deload).
import type { Dzien } from "../dzien";
import type { StanGry } from "../types";
import type { Tag } from "./cwiczenia";
import { stanTreninguOdczyt, type KodJednostki, type KodSzablonu, type StanTreningu } from "./stan";
import type { Szczebel } from "./typy";

export interface Jednostka {
  kod: KodJednostki;
  nazwa: string;
  krotko: string;
  ikona: string;          // nazwa ikony ze Studia graficznego (ui/Ikona.tsx)
  tagi: Tag[];
  objetosc: number;       // mnożnik długości sesji
  rpe: string;            // docelowa intensywność (skala Borga CR-10)
  opis: string;
  pref: string[];         // preferowane rodziny ćwiczeń (engine/generatorTreningu/cwiczenia.ts)
  ciezka: boolean;        // jednostka o dużym obciążeniu (nie na MD-1 / MD+1)
}

export const JEDNOSTKI: Record<KodJednostki, Jednostka> = {
  auto: { kod: "auto", nazwa: "Wg mikrocyklu", krotko: "auto", ikona: "robot", tagi: [], objetosc: 1, rpe: "—", opis: "Sztab dobiera zajęcia do odległości od meczu.", pref: [], ciezka: false },
  odnowa: { kod: "odnowa", nazwa: "Regeneracja", krotko: "Odnowa", ikona: "serce", tagi: ["regen", "lekki"], objetosc: 0.7, rpe: "2–3", ciezka: false,
    opis: "Rozbieganie, rondo bez presji, rolowanie i rozciąganie; grający w meczu — odnowa biologiczna.", pref: ["rozgrzewka_pilka", "rondo", "prewencja", "bieg_ciagly", "fifa11"] },
  sila: { kod: "sila", nazwa: "Siła i pojedynki", krotko: "Siła", ikona: "hantel", tagi: ["sila"], objetosc: 1, rpe: "7–8", ciezka: true,
    opis: "Małe gry 3 na 3 – 5 na 5 na małym polu (dużo hamowań i zmian kierunku), pojedynki, siła ekscentryczna.", pref: ["male_gry", "plyometria", "pojedynki", "drybling_1v1", "silownia"] },
  wytrzymalosc: { kod: "wytrzymalosc", nazwa: "Wytrzymałość", krotko: "Wytrzym.", ikona: "serce", tagi: ["wytrz", "takt"], objetosc: 1.1, rpe: "7–8", ciezka: true,
    opis: "Duże gry 8 na 8 – 11 na 11 na dużej przestrzeni, interwały, przejścia — wytrzymałość specjalna.", pref: ["duze_gry", "interwaly", "przejscia", "pressing", "kontrpressing"] },
  szybkosc: { kod: "szybkosc", nazwa: "Szybkość", krotko: "Szybk.", ikona: "blyskawica", tagi: ["szybk"], objetosc: 0.85, rpe: "6–7", ciezka: false,
    opis: "Krótkie sprinty 10–30 m z pełną przerwą, reakcja, kontrataki i finalizacja w tempie meczowym.", pref: ["szybkosc", "kontra", "aktywacja_szybk", "strzaly", "przejscia"] },
  aktywacja: { kod: "aktywacja", nazwa: "Aktywacja + SFG", krotko: "MD-1", ikona: "gwizdek", tagi: ["lekki", "sfg"], objetosc: 0.65, rpe: "3–4", ciezka: false,
    opis: "Rozruch przedmeczowy: dziadek, krótkie przyspieszenia, stałe fragmenty, ustawienie na mecz.", pref: ["rondo", "sfg_atak", "sfg_obrona", "aktywacja_szybk"] },
  taktyka: { kod: "taktyka", nazwa: "Taktyka", krotko: "Taktyka", ikona: "ekierka", tagi: ["takt"], objetosc: 0.95, rpe: "5–6", ciezka: false,
    opis: "Przesuwanie formacji, atak pozycyjny, budowanie od bramkarza, pressing — automatyzmy w strukturze zespołu.", pref: ["przesuwanie", "atak_pozycyjny", "taktyka_11", "wyprowadzenie", "budowanie_br", "pressing"] },
  rywal: { kod: "rywal", nazwa: "Pod rywala", krotko: "Rywal", ikona: "lupa", tagi: ["takt", "sfg"], objetosc: 0.9, rpe: "4–6", ciezka: false,
    opis: "Odprawa wideo i gra 11 na 11 pod przeciwnika: jego wyprowadzenie, pressing, SFG i najgroźniejsi zawodnicy.", pref: ["taktyka_11", "sfg_obrona", "sfg_atak", "przesuwanie", "pressing"] },
  sfg: { kod: "sfg", nazwa: "Stałe fragmenty", krotko: "SFG", ikona: "cel", tagi: ["sfg", "lekki"], objetosc: 0.8, rpe: "3–5", ciezka: false,
    opis: "Rożne i wolne w ataku i obronie (strefa + krycie indywidualne), warianty rozegrania, rzuty karne, auty.", pref: ["sfg_atak", "sfg_obrona", "wolne_karne", "auty", "glowki", "dosrodkowania"] },
  technika: { kod: "technika", nazwa: "Technika", krotko: "Technika", ikona: "pilka", tagi: ["tech"], objetosc: 0.9, rpe: "4–6", ciezka: false,
    opis: "Podania, przyjęcie kierunkowe, gra słabszą nogą, drybling, rondo — dużo kontaktów z piłką.", pref: ["podania_figury", "przyjecia", "rondo", "drybling_1v1", "slaba_noga"] },
  finalizacja: { kod: "finalizacja", nazwa: "Finalizacja", krotko: "Strzały", ikona: "cel", tagi: ["szybk", "tech"], objetosc: 0.9, rpe: "5–7", ciezka: false,
    opis: "Wykończenie akcji: strzały z pierwszej piłki, dośrodkowania i główki, strzały z dystansu, sytuacje sam na sam.", pref: ["strzaly", "dosrodkowania", "dystans", "glowki", "kontra"] },
  male_gry: { kod: "male_gry", nazwa: "Małe gry", krotko: "Gry", ikona: "osoby", tagi: ["sila", "tech"], objetosc: 1, rpe: "7–8", ciezka: true,
    opis: "Gry zadaniowe w małych składach z ograniczeniami (kontakty, strefy, jokerzy) — technika pod presją i decyzje.", pref: ["male_gry", "gra_posiadanie", "drybling_1v1", "futsal", "kontrpressing"] },
  mentalny: { kod: "mentalny", nazwa: "Trening mentalny", krotko: "Mental", ikona: "zarowka", tagi: ["tech", "lekki"], objetosc: 0.8, rpe: "3–5", ciezka: false,
    opis: "Koncentracja, decyzje pod presją czasu, wizualizacja, rutyny przed rzutem karnym, gry z utrudnieniem poznawczym.", pref: ["trening_mentalny", "decyzje", "rondo", "gra_posiadanie"] },
  prewencja: { kod: "prewencja", nazwa: "Prewencja", krotko: "Prewencja", ikona: "tarczaPlus", tagi: ["regen", "sila"], objetosc: 0.75, rpe: "3–5", ciezka: false,
    opis: "Program „11+”, ćwiczenia nordyckie, Copenhagen plank, stabilizacja i propriocepcja — mniej urazów mięśni i stawów.", pref: ["fifa11", "prewencja", "rozgrzewka_prew"] },
  wolne: { kod: "wolne", nazwa: "Wolne", krotko: "Wolne", ikona: "dom", tagi: [], objetosc: 0, rpe: "0", opis: "Dzień wolny od zajęć drużynowych.", pref: [], ciezka: false },
};
export const KODY_JEDNOSTEK = Object.keys(JEDNOSTKI) as KodJednostki[];

export interface Szablon { kod: KodSzablonu; nazwa: string; opis: string; ikona: string }
export const SZABLONY: Szablon[] = [
  { kod: "auto", nazwa: "Mikrocykl sztabu", ikona: "robot", opis: "Domyślny rozkład sztabu — zajęcia dobierane do odległości od meczu i fokusu tygodnia." },
  { kod: "klasyczny", nazwa: "Tydzień meczowy MD", ikona: "kalendarz", opis: "MD+1 odnowa · MD-4 siła · MD-3 wytrzymałość · MD-2 szybkość · MD-1 aktywacja i SFG." },
  { kod: "dwa_mecze", nazwa: "Dwa mecze w tygodniu", ikona: "zegar", opis: "Tylko regeneracja, aktywacja i przygotowanie pod rywala — bez ciężkich jednostek." },
  { kod: "tapering", nazwa: "Tapering przed hitem", ikona: "wzrost", opis: "Mniejsza objętość, zachowana intensywność: świeżość na ważny mecz (derby, mecz o awans)." },
  { kod: "rozwojowy", nazwa: "Rozwojowy", ikona: "zarowka", opis: "Technika, małe gry, finalizacja i trening mentalny — szybszy rozwój umiejętności młodych." },
  { kod: "taktyczny", nazwa: "Taktyczny", ikona: "ekierka", opis: "Taktyka, przygotowanie pod rywala i stałe fragmenty — lepiej przygotowani do meczu." },
  { kod: "przerwa", nazwa: "Przerwa w lidze", ikona: "hantel", opis: "Tydzień bez meczu (okno reprezentacyjne): mini-okres przygotowawczy z mocniejszymi obciążeniami." },
  { kod: "amatorski", nazwa: "Rytm amatorski", ikona: "osoby", opis: "Dwa–trzy treningi po pracy: pierwszy — kondycja i gra, ostatni — rozruch i stałe fragmenty." },
  { kod: "wlasny", nazwa: "Własny rozkład", ikona: "pinezka", opis: "Ty decydujesz o każdym dniu (dni bez wyboru — wg mikrocyklu sztabu)." },
];
export const SZABLON: Record<KodSzablonu, Szablon> = Object.fromEntries(SZABLONY.map((x) => [x.kod, x])) as Record<KodSzablonu, Szablon>;

export const FAZY_MEZO = ["budowanie", "budowanie", "intensyfikacja", "rozładowanie"] as const;
const OBJ_MEZO = [1.05, 1.1, 0.95, 0.75];

/** Etykieta dnia mikrocyklu. */
export function etykietaMd(md: number | null, mdPo: number | null): string {
  if (md != null && md <= 6 && (mdPo == null || md <= mdPo)) return `MD-${md}`;
  if (mdPo != null && mdPo <= 3) return `MD+${mdPo}`;
  return md != null ? `MD-${md}` : "bez meczu";
}

/** Jednostka szablonu dla dnia (bez własnych nadpisań). */
export function jednostkaSzablonu(sz: KodSzablonu, md: number | null, mdPo: number | null, szczebel: Szczebel, nrSesji: number, ileSesji: number, idxTyg: number): KodJednostki {
  const poMeczu = mdPo != null && mdPo <= 1 && (md == null || md > 1);
  switch (sz) {
    case "klasyczny":
      if (md === 1) return "aktywacja"; if (poMeczu) return "odnowa";
      if (md === 2) return "szybkosc"; if (md === 3) return "wytrzymalosc"; if (md === 4) return "sila";
      if (mdPo === 2) return "technika"; return md != null ? "male_gry" : "wytrzymalosc";
    case "dwa_mecze":
      if (md === 1) return "aktywacja"; if (poMeczu || (mdPo === 2 && (md ?? 9) <= 3)) return "odnowa";
      return md === 2 ? "rywal" : "technika";
    case "tapering":
      if (md === 1) return "aktywacja"; if (poMeczu) return "odnowa";
      if (md === 2) return "sfg"; if (md === 3) return "szybkosc"; if (md === 4) return "taktyka"; return "technika";
    case "rozwojowy":
      if (md === 1) return "aktywacja"; if (poMeczu) return "odnowa";
      if (md === 2) return "finalizacja"; if (md === 3) return "male_gry"; if (md === 4) return "technika"; return idxTyg % 2 ? "mentalny" : "technika";
    case "taktyczny":
      if (md === 1) return "sfg"; if (poMeczu) return "odnowa";
      if (md === 2) return "rywal"; if (md === 3) return "taktyka"; if (md === 4) return "sila"; return "taktyka";
    case "przerwa":
      if (md != null && md <= 1) return "aktywacja";
      return (["sila", "wytrzymalosc", "technika", "male_gry", "szybkosc", "finalizacja", "odnowa"] as KodJednostki[])[idxTyg] ?? "technika";
    case "amatorski":
      if (md != null && md <= 1) return "aktywacja";
      if (nrSesji === 0 && ileSesji >= 2) return "wytrzymalosc";
      if (nrSesji >= ileSesji - 1) return "sfg";
      return "technika";
    default:
      return "auto";
  }
}

/** Auto-plan asystenta: szablon dopasowany do tygodnia (dwa mecze, przerwa, amatorzy, młoda kadra, ważny mecz). */
export function autoSzablon(s: StanGry, tydzien: Dzien[], szczebel: Szczebel): KodSzablonu {
  const mecze = tydzien.filter((d) => d.typ === "mecz" || d.typ === "zalegly" || d.typ === "europa" || d.typ === "puchar").length; // 2.1.22: zaległy mecz — tydzień z dwoma meczami
  if (mecze >= 2 && szczebel !== "amator") return "dwa_mecze";
  if (!tydzien.some((d) => d.typ === "mecz")) return "przerwa";
  if (szczebel === "amator") return "amatorski";
  const k = s.kluby[s.mojKlub];
  const zs = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const mlodzi = zs.filter((z) => z.wiek <= 21 && z.potencjal - z.umiej >= 6).length;
  if (mlodzi >= 6) return "rozwojowy";
  const liga = s.ligi[k.poziom - 1];
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (para) {
    const rid = para[0] === s.mojKlub ? para[1] : para[0];
    const r = s.kluby[rid];
    if (r && (r.renoma ?? 0) > (k.renoma ?? 0) + 0.15) return "tapering"; // hit z mocniejszym rywalem
  }
  return "klasyczny";
}

export interface WyborDnia { j: Jednostka; zrodlo: "plan" | "szablon" | "auto"; szablon: KodSzablonu; mezo?: string; objetosc: number }

/** Jednostka dnia wg planu trenera (null = brak planu → dotychczasowy mikrocykl generatora). */
export function jednostkaDnia(s: StanGry, d: Dzien, tydzien: Dzien[], md: number | null, mdPo: number | null, szczebel: Szczebel, nrSesji: number, ileSesji: number): WyborDnia | null {
  const st = stanTreninguOdczyt(s);
  if (!st) return null;
  const mezo = fazaMezo(s, st);
  const objM = mezo ? OBJ_MEZO[FAZY_MEZO.indexOf(mezo as (typeof FAZY_MEZO)[number])] ?? 1 : 1;
  const wl = st.dni[d.idx];
  if (wl && wl !== "auto") return { j: JEDNOSTKI[wl], zrodlo: "plan", szablon: st.szablon, mezo, objetosc: JEDNOSTKI[wl].objetosc * objM };
  const sz = st.auto ? autoSzablon(s, tydzien, szczebel) : st.szablon;
  if (sz === "auto" || sz === "wlasny") return mezo ? { j: JEDNOSTKI.auto, zrodlo: "auto", szablon: sz, mezo, objetosc: objM } : null;
  const kod = jednostkaSzablonu(sz, md, mdPo, szczebel, nrSesji, ileSesji, d.idx);
  if (kod === "auto") return null;
  const obj = JEDNOSTKI[kod].objetosc * objM * (sz === "tapering" && (md ?? 9) <= 4 ? 0.8 : 1);
  return { j: JEDNOSTKI[kod], zrodlo: st.auto ? "auto" : "szablon", szablon: sz, mezo, objetosc: obj };
}

/** Faza mezocyklu 3:1 (gdy włączona). */
export function fazaMezo(s: StanGry, st: StanTreningu | undefined = stanTreninguOdczyt(s)): string | undefined {
  if (!st?.mezo) return undefined;
  const start = st.mezoStart ?? 0;
  const tyg = Math.floor(Math.max(0, (s.licznikDni ?? 0) - start) / 7) % 4;
  return FAZY_MEZO[tyg];
}

/** Ostrzeżenia metodyczne planu (ciężka jednostka na MD-1 / MD+1 itd.) — do UI i raportu. */
export function uwagiMetodyczne(j: KodJednostki, md: number | null, mdPo: number | null): string | null {
  const J = JEDNOSTKI[j];
  if (J.ciezka && md === 1) return `${J.nazwa} dzień przed meczem — zawodnicy wyjdą na mecz zmęczeni.`;
  if (J.ciezka && mdPo != null && mdPo <= 1 && (md == null || md > 1)) return `${J.nazwa} dzień po meczu — organizm jeszcze się nie zregenerował, rośnie ryzyko urazu.`;
  if (J.ciezka && md === 2) return `${J.nazwa} na MD-2 — lepiej szybkość i taktyka, ciężkie jednostki do MD-3.`;
  return null;
}
