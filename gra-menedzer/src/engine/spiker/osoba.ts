// S1 (2.1.18) — spiker każdego klubu: wymyślona osoba (ludzie świata, funkcja „spiker”), stała dla stadionu gospodarza.
// Unikalność jak u komentatorów (KOMENTATORZY_PLAN §9): stałe DNA, cechy w skali 1–20, styl, własne powiedzonka, pamięć
// (z danych gry: od kiedy przy mikrofonie, bilans z rywalem, frekwencja sezonu). Warunki nagłośnienia wg szczebla.
// Filtr prawdziwych nazwisk: imię i nazwisko spikera nie może się pokryć z prawdziwą osobą w danych gry (realni zawodnicy,
// trenerzy, sędziowie i obserwatorzy ZPN) — wtedy wymyślony zastępca z generatora osób. Czysty silnik (oba tryby, 4 kariery).
import type { StanGry } from "../types";
import { haszDna, losDna } from "../dna";
import { osobaSwiata, zapewnijLudziKlubu } from "../ludzieSwiata";
import { osobaZKlucza } from "../generatorRozmow/osobowosc";
import { szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";
import { OBSERWATORZY_ZPN, REALNI_ZPN } from "../../data/sedziowieZpnRealni";

export type StylSpikera = "showman" | "klasyczny" | "rzeczowy" | "ludowy" | "kibic";
export type Naglosnienie = "pelne" | "skromne" | "megafon";
export interface CechySpikera { temperament: number; humor: number; gadatliwosc: number; dokladnosc: number; patos: number; lokalnosc: number }
export interface SpikerKlubu {
  klubId: string; kto: string; imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number; region?: string;
  od?: number; cechy: CechySpikera; styl: StylSpikera;
  /** własne zwroty (składane z DNA — nikt nie mówi identycznie): okrzyk przy golu, prośba o doping, pożegnanie */
  zwroty: { gol: string; doping: string; pozegnanie: string; brawa: string };
  /** wolontariusz klubu (najniższa klasa) */ wolontariusz: boolean;
  /** głos: stałe przesunięcie wysokości i tempa (ponad profil osoby z generatora głosów) */ glos: { ton: number; tempo: number };
}
export interface WarunkiNaglosnienia { naglosnienie: Naglosnienie; telebim: boolean; opis: string }

const STYLE: StylSpikera[] = ["showman", "klasyczny", "rzeczowy", "ludowy", "kibic"];
export const NAZWA_STYLU: Record<StylSpikera, string> = { showman: "showman", klasyczny: "klasyczny, z patosem", rzeczowy: "rzeczowy", ludowy: "swojski, z humorem", kibic: "kibic z mikrofonem" };

/** Warunki wg szczebla (model gry z regulaminów — README): Ekstraklasa i puchary — pełne nagłośnienie i telebim; ligi centralne —
 *  pełne nagłośnienie; ligi regionalne — skromne głośniki; klasa C — wolontariusz z megafonem. */
export function warunkiNaglosnienia(s: StanGry, poziom: number, puchar?: { nazwa: string }): WarunkiNaglosnienia {
  let sz: Szczebel = "ekstraklasa"; try { sz = szczebelPoziomu(s, poziom); } catch { /* świat bez lig */ }
  const pucharDuzy = !!puchar && /Liga (Mistrzów|Europy|Konferencji)|Superpuchar|Puchar Polski/.test(puchar.nazwa) && (sz === "ekstraklasa" || sz === "1liga" || /Liga /.test(puchar.nazwa));
  if (sz === "ekstraklasa" || pucharDuzy) return { naglosnienie: "pelne", telebim: true, opis: "pełne nagłośnienie stadionu i telebim" };
  if (sz === "1liga" || sz === "2liga" || sz === "3liga") return { naglosnienie: "pelne", telebim: false, opis: "nagłośnienie stadionu" };
  if (sz === "C") return { naglosnienie: "megafon", telebim: false, opis: "wolontariusz z megafonem" };
  return { naglosnienie: "skromne", telebim: false, opis: "kilka głośników na słupach" };
}

const _real = new WeakMap<object, Set<string>>();
const norm = (i: string, n: string) => `${i} ${n}`.toLocaleLowerCase("pl").replace(/\s+/g, " ").trim();
/** Zbiór prawdziwych osób w danych gry (imię + nazwisko). */
export function prawdziweOsoby(s: StanGry): Set<string> {
  const c = _real.get(s); if (c) return c;
  const z = new Set<string>();
  for (const l of Object.values(REALNI_ZPN)) for (const x of l) z.add(norm(x.i, x.n));
  for (const l of Object.values(OBSERWATORZY_ZPN)) for (const x of l) z.add(norm(x.i, x.n));
  for (const p of Object.values(s.zawodnicy ?? {})) if (p.realny) z.add(norm(p.imie, p.nazwisko));
  for (const k of Object.values(s.kluby ?? {})) if (k.trenerReal && k.trenerImie && k.trenerNazwisko) z.add(norm(k.trenerImie, k.trenerNazwisko));
  _real.set(s, z); return z;
}
export const nazwiskoPrawdziwe = (s: StanGry, imie: string, nazwisko: string) => prawdziweOsoby(s).has(norm(imie, nazwisko));

const cz = <T,>(r: () => number, t: readonly T[]) => t[Math.floor(r() * t.length) % t.length];
const cecha = (r: () => number) => 1 + Math.floor(r() * 20);

function zwrotySpikera(r: () => number, styl: StylSpikera, kd: string) {
  const golA = { showman: ["Gooool! Gooool!", "Jest! Jest! Jest!", "Co za gol, Proszę Państwa!"], klasyczny: ["Proszę Państwa, bramka!", "Szanowni Państwo, gol!"], rzeczowy: ["Bramka.", "Gol dla gospodarzy."], ludowy: ["No i jest, panie, jest!", "Siedzi w siatce!"], kibic: ["Jeeest! Nasi strzelają!", "Gol! Cały stadion, w górę ręce!"] }[styl];
  const dop = { showman: ["Głośniej! Niech nas słychać w całym mieście!", "Cały stadion — brawa!"], klasyczny: ["Prosimy o gorący, sportowy doping.", "Wspierajmy naszą drużynę!"], rzeczowy: ["Prosimy o sportowy doping.", "Zachęcamy do dopingu."], ludowy: ["Krzyczymy, ile sił w płucach, sąsiad też!", "No, kochani, pomóżmy chłopakom!"], kibic: [`Cały stadion: ${kd}!`, "Nie siadamy, śpiewamy!"] }[styl];
  const poz = { showman: ["Do zobaczenia przy kolejnym meczu — będzie się działo!", "Dziękuję, byliście wspaniali!"], klasyczny: ["Dziękujemy i zapraszamy na kolejne spotkanie.", "Do zobaczenia, Szanowni Państwo."], rzeczowy: ["Dziękujemy. Do zobaczenia.", "Prosimy o spokojne opuszczanie obiektu."], ludowy: ["Szerokiej drogi do domu i do zobaczenia!", "Bezpiecznego powrotu, do następnego!"], kibic: [`Zawsze z ${kd}! Do zobaczenia!`, "Do następnego meczu — jak zawsze razem!"] }[styl];
  const br = { showman: ["Wielkie brawa!", "Owacja na stojąco!"], klasyczny: ["Brawa dla schodzącego.", "Podziękujmy oklaskami."], rzeczowy: ["Dziękujemy za grę.", ""], ludowy: ["Klaszczemy, nie żałujemy rąk!", "Brawa, brawa!"], kibic: ["Brawa dla naszego!", "Cały stadion dziękuje!"] }[styl];
  return { gol: cz(r, golA), doping: cz(r, dop), pozegnanie: cz(r, poz), brawa: cz(r, br) };
}

const _cache = new WeakMap<object, Map<string, SpikerKlubu>>();
/** Spiker stadionu klubu — ta sama osoba przy każdym meczu u siebie (oba tryby gry). */
export function spikerKlubu(s: StanGry, klubId: string, poziom?: number): SpikerKlubu {
  let mp = _cache.get(s); if (!mp) { mp = new Map(); _cache.set(s, mp); }
  const k = s.kluby?.[klubId];
  let os: { imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number; od?: number } | undefined;
  try { zapewnijLudziKlubu(s, klubId); os = osobaSwiata(s, klubId, "spiker"); } catch { /* bez rejestru ludzi */ }
  const klucz = `${klubId}|${os?.dna ?? "-"}|${poziom ?? k?.poziom ?? ""}`;
  const c = mp.get(klucz); if (c) return c;
  let o: { imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number; od?: number } = os ?? osobaZKlucza(`spiker:${klubId}`, 0.15);
  for (let n = 1; n < 20 && nazwiskoPrawdziwe(s, o.imie, o.nazwisko); n++) o = { ...osobaZKlucza(`spiker:${klubId}:zastepca:${n}`, 0.15), od: o.od };
  const r = losDna(haszDna(`spiker-charakter:${o.dna}`));
  const cechy: CechySpikera = { temperament: cecha(r), humor: cecha(r), gadatliwosc: cecha(r), dokladnosc: cecha(r), patos: cecha(r), lokalnosc: cecha(r) };
  const styl: StylSpikera = cechy.temperament >= 15 && cechy.humor >= 8 ? "showman" : cechy.patos >= 15 ? "klasyczny" : cechy.lokalnosc >= 15 ? "kibic" : cechy.humor >= 13 ? "ludowy" : cechy.gadatliwosc <= 7 ? "rzeczowy" : STYLE[Math.floor(r() * STYLE.length)];
  let sz: Szczebel | undefined; try { sz = szczebelPoziomu(s, poziom ?? k?.poziom ?? 1); } catch { /* */ }
  const sp: SpikerKlubu = {
    klubId, kto: `spiker:${klubId}:${o.dna >>> 0}`, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna >>> 0, region: k?.woj, od: o.od,
    cechy, styl, zwroty: zwrotySpikera(r, styl, k?.nazwa ?? "gospodarze"), wolontariusz: sz === "C",
    glos: { ton: Math.round(((cechy.temperament - 10.5) / 9.5) * 0.25 * 100) / 100, tempo: Math.round(((cechy.gadatliwosc - 10.5) / 9.5) * 0.08 * 100) / 100 },
  };
  mp.set(klucz, sp); return sp;
}
