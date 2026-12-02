// Profil akustyczny stadionu i charakter jego trybun — liczony deterministycznie z klucza (DNA) stadionu i jego cech:
// pojemność, szczebel, zadaszenie, konstrukcja trybun. Nowe kluby/województwa nie wymagają danych: wszystko z liczb.
// Pusty stadion B-klasy (ławki przy barierce, budynek klubowy) → krótki pogłos otwartej przestrzeni + wyraźne echo
// od ściany szatni; pełna Ekstraklasa pod dachem → gęsty, długi pogłos misy, ściana dźwięku.
import { haszDna } from "../../engine/dna";
import { Los, zakres } from "./dsp";

export type KodPogody = "slonce" | "pochmurno" | "wiatr" | "deszcz" | "sztorm" | "snieg" | "mroz" | "mgla" | "upal";
export interface WejscieStadionu {
  /** Trwały klucz stadionu (np. id klubu / nazwa stadionu) — ziarno całego brzmienia. */
  klucz: string;
  pojemnosc: number;
  /** 1 = Ekstraklasa … 9 = klasa C. */
  poziom: number;
  zadaszenie?: "brak" | "czesciowe" | "pelne";
  konstrukcja?: "wal" | "stalowa" | "modulowa" | "zelbetowa";
  /** Czy klub ma zorganizowany młyn z gniazdowym i bębnem (flagi.ts → kulturaTrybun.gniazdowy). */
  mlyn?: boolean;
  /** Skłonność do pirotechniki/zaangażowanie trybun 0–1 (kulturaTrybun.pirotechnika) — siła dopingu. */
  zapal?: number;
  nazwaKlubu?: string;
  miasto?: string;
  noc?: boolean;
  miesiac?: number;
}
export interface Odbicie { t: number; g: number; pan: number }
export interface ProfilStadionu {
  klucz: string; ziarno: number; pojemnosc: number; poziom: number;
  /** 0 = otwarte boisko, 1 = pełny dach misy. */
  dach: number;
  /** Rozmiar obiektu 0 (boisko wiejskie) … 1 (wielka arena). */
  skala: number;
  /** Średnia odległość widza od środka boiska (m). */
  odleglosc: number;
  /** Pogłos pustego obiektu (s); z kibicami krótszy (pochłanianie przez ludzi). */
  rt60Pusty: number;
  /** Wyraźne echo od ściany/trybuny naprzeciw (s, poziom) — słyszalne zwłaszcza na pustym obiekcie. */
  echo: { t: number; g: number; powt: number };
  wczesne: Odbicie[];
  /** Tłumienie wysokich w pogłosie (beton vs blacha vs drewno) 0–1. */
  ciemnosc: number;
  // —— trybuny ——
  meskie: number; f0: number; mlyn: number; tempo: number; beben: boolean; bebenF: number; bebny: number;
  /** Udział „gwizdaczy” na palcach. */
  gwizdacze: number;
  okolica: { ptaki: number; ruch: number; pies: number };
  /** Słupki: stal (stare boiska) vs aluminium — inna barwa „doinka”. */
  slupekF: number; slupekStal: boolean;
  murawa: "naturalna" | "sztuczna";
  nazwaKlubu: string;
}

/** Profil stadionu z jego cech i klucza. */
export function profilStadionu(w: WejscieStadionu): ProfilStadionu {
  const ziarno = haszDna(`stadion-dzwiek:${w.klucz}`), r = new Los(ziarno);
  const poj = Math.max(50, w.pojemnosc), poz = zakres(w.poziom || 9, 1, 9);
  const skala = zakres((Math.log10(poj) - 2.2) / (4.8 - 2.2), 0, 1); // 160 miejsc → 0, 60 tys. → 1
  const dachZ = w.zadaszenie ?? (poz <= 1 ? (r.szansa(0.85) ? "pelne" : "czesciowe") : poz <= 3 ? (r.szansa(0.5) ? "pelne" : "czesciowe") : poz <= 5 ? (r.szansa(0.4) ? "czesciowe" : "brak") : r.szansa(0.15) ? "czesciowe" : "brak");
  const dach = dachZ === "pelne" ? r.od(0.8, 1) : dachZ === "czesciowe" ? r.od(0.3, 0.55) : r.od(0, 0.08);
  const konstr = w.konstrukcja ?? (poz <= 3 ? "zelbetowa" : poz <= 5 ? r.wybierz(["stalowa", "zelbetowa"] as const) : r.wybierz(["wal", "modulowa", "stalowa", "wal"] as const));
  const odleglosc = 22 + skala * 30 + r.od(-4, 6) + (konstr === "wal" ? 6 : 0);
  // pogłos: otwarte boisko ~0,3–0,6 s, misa z dachem do ~3 s (pusta)
  const rt60Pusty = 0.3 + skala * 0.9 + dach * (0.8 + skala * 1.4) + (konstr === "zelbetowa" ? 0.25 : konstr === "stalowa" ? 0.1 : 0) + r.od(-0.08, 0.12);
  // echo: na małym boisku od ściany budynku klubowego (60–140 m drogi), na dużym od trybuny naprzeciwko
  const echoDroga = skala < 0.35 ? r.od(45, 120) : 2 * (60 + skala * 70) + r.od(-15, 15);
  const echo = { t: echoDroga / 343, g: zakres((skala < 0.35 ? r.od(0.18, 0.34) : r.od(0.1, 0.22)) * (1 - dach * 0.5), 0.05, 0.4), powt: skala < 0.35 ? r.int(1, 2) : r.int(2, 4) };
  const wczesne: Odbicie[] = [];
  const nW = 4 + Math.round(skala * 8 + dach * 4);
  for (let i = 0; i < nW; i++) wczesne.push({ t: r.od(0.004, 0.02 + skala * 0.07 + dach * 0.03), g: r.od(0.15, 0.55) * (0.6 + dach * 0.4), pan: r.z() });
  wczesne.sort((a, b) => a.t - b.t);
  const ciemnosc = konstr === "zelbetowa" ? r.od(0.3, 0.5) : konstr === "stalowa" ? r.od(0.15, 0.35) : r.od(0.5, 0.75);
  const meskie = zakres(0.93 - (1 - poz / 9) * 0.12 + r.od(-0.04, 0.03), 0.7, 0.97); // niższe ligi = prawie sami panowie
  const mlynSila = w.mlyn === false ? 0 : zakres((w.zapal ?? (poz <= 2 ? 0.7 : poz <= 4 ? 0.45 : poz <= 6 ? 0.2 : 0.05)) * (w.mlyn ? 1.15 : 1) + r.od(-0.08, 0.08), 0, 1);
  const tempo = Math.round(r.od(96, 132));
  const beben = mlynSila > 0.18 && (w.mlyn !== false) && r.szansa(0.85);
  return {
    klucz: w.klucz, ziarno, pojemnosc: poj, poziom: poz, dach, skala, odleglosc, rt60Pusty, echo, wczesne, ciemnosc,
    meskie, f0: r.od(112, 132), mlyn: mlynSila, tempo, beben, bebenF: r.od(52, 78), bebny: beben ? (poz <= 2 ? r.int(1, 3) : 1) : 0,
    gwizdacze: r.od(0.04, 0.12),
    okolica: { ptaki: skala < 0.4 && !w.noc ? r.od(0.2, 1) * (w.miesiac && (w.miesiac <= 2 || w.miesiac >= 11) ? 0.15 : 1) : 0, ruch: zakres(skala + r.od(-0.2, 0.3), 0, 1), pies: skala < 0.3 && r.szansa(0.5) ? r.od(0.3, 1) : 0 },
    slupekStal: poz >= 6 ? r.szansa(0.7) : r.szansa(0.1), slupekF: 0,
    murawa: poz >= 6 && r.szansa(0.25) ? "sztuczna" : "naturalna",
    nazwaKlubu: w.nazwaKlubu ?? "",
  };
}
/** Pogłos przy danym zapełnieniu (ludzie i ubrania pochłaniają — pełny stadion „suchszy” niż pusty). */
export const rt60Przy = (p: ProfilStadionu, zapelnienie: number) => p.rt60Pusty * (1 - 0.45 * zakres(zapelnienie, 0, 1) * (0.5 + p.dach * 0.5));

/** Głos osoby z DNA: wysokość, długość kanału głosowego (skala formantów), chrypka, przydech. */
export interface Glos { f0: number; skalaF: number; chrypka: number; przydech: number; kobieta: boolean; wiek: number }
export function glosOsoby(klucz: string, rola: "zawodnik" | "trener" | "kibic" | "sedzia" | "bramkarz" = "zawodnik", kobieta = false): Glos {
  const r = new Los(`glos:${klucz}`);
  const wiek = rola === "trener" ? r.od(35, 68) : rola === "kibic" ? r.od(16, 75) : r.od(17, 36);
  const f0 = kobieta ? r.od(185, 235) : r.od(92, 138) * (wiek > 55 ? 0.95 : 1);
  return { f0, skalaF: kobieta ? r.od(1.12, 1.2) : r.od(0.92, 1.06), chrypka: zakres(r.od(0, 0.5) + (rola === "trener" ? 0.25 : 0) + (wiek > 50 ? 0.15 : 0), 0, 1), przydech: r.od(0.04, 0.16), kobieta, wiek };
}
