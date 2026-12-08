// Murawa — stan początkowy klubu (z danych klubu: szczebel, rodzaj murawy, pojemność, zadaszenie, baza) i ludzie
// (greenkeeper / kierownik obiektu, pomocnicy) z trwałym id → DNA (engine/dna.ts). Deterministyczne z id klubu.
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import { dnaOsoby, haszDna } from "../dna";
import type { Klub } from "../types";
import { PENSJA_GREENKEEPERA, wysokoscSzczebla } from "./dane";
import { nowaMapa, u } from "./model";
import type { Greenkeeper, KluczMieszanki, KluczSprzetu, Pomocnik, StanMurawy, WzorKoszeniaGry } from "./typy";
import { imiennikRealnej } from "../osobyGenerowane/bariera";

const wez = <T>(t: T[], x: number) => t[Math.floor(x * t.length) % t.length];

/** Cień trybun na płycie (0..1): duże, zadaszone stadiony zacieniają pas przy trybunie południowej. */
export function cienTrybun(k: Pick<Klub, "pojemnosc" | "obiekty" | "poziom">): number {
  const dach = k.obiekty?.zadaszenie ?? (k.poziom <= 1 ? 2 : 0);
  const poj = k.pojemnosc ?? 500;
  return Math.max(0, Math.min(0.45, (poj >= 30_000 ? 0.22 : poj >= 15_000 ? 0.15 : poj >= 6_000 ? 0.09 : poj >= 2_000 ? 0.04 : 0.01) + dach * 0.05));
}

/** Greenkeeper wg szczebla (Ekstraklasa — zawodowiec z wykształceniem ogrodniczym; klasa B — gospodarz obiektu społecznie). */
export function nowyGreenkeeper(klubId: string, poziom: number, nr = 0, licznik = 0): Greenkeeper | undefined {
  const z = haszDna(`greenkeeper:${klubId}:${licznik}`);
  if (poziom >= 8 && u(z, 1) < 0.55) return undefined; // klasa B/C: często nikt — trawę kosi prezes albo gmina
  let imie = wez(IMIONA, u(z, 2)); const nazwisko = wez(NAZWISKA, u(z, 3));
  for (let p = 0; p < 12 && imiennikRealnej(imie, nazwisko); p++) imie = wez(IMIONA, u(z, 40 + p)); // nie imiennik prawdziwej osoby (osobyGenerowane/bariera)
  const baza = poziom <= 1 ? 14 : poziom <= 2 ? 12 : poziom <= 3 ? 11 : poziom <= 4 ? 9 : poziom <= 6 ? 7 : 5;
  const r = (k: number) => Math.max(1, Math.min(20, Math.round(baza + (u(z, k) - 0.5) * 8)));
  const [pmin, pmax] = PENSJA_GREENKEEPERA[Math.max(0, Math.min(8, poziom - 1))];
  const etat: Greenkeeper["etat"] = poziom <= 4 ? "etat" : poziom <= 6 ? (u(z, 9) < 0.5 ? "pol" : "spoleczny") : "spoleczny";
  const wiek = 26 + Math.floor(u(z, 10) * 36);
  const id = `gk:${klubId}:${licznik}:${nr}`;
  const opis = poziom <= 2 ? wez(["po ogrodnictwie, staże na boiskach w Anglii i Holandii", "wcześniej pole golfowe, potem stadion", "inżynier rolnik, od lat przy murawach ligowych"], u(z, 11))
    : poziom <= 4 ? wez(["kierownik obiektu, sam jeździ kosiarką", "były zawodnik klubu, kursy greenkeeperskie", "pracuje też dla miejskiego ośrodka sportu"], u(z, 11))
    : wez(["gospodarz obiektu — klucze, kosiarka, linie z wózka", "emeryt, przy boisku od czterdziestu lat", "działacz, kosi po pracy", "pracownik gminy, raz na tydzień z traktorkiem"], u(z, 11));
  return { id, dna: dnaOsoby("sztab", id), imie, nazwisko, wiek, um: { agronomia: r(4), koszenie: r(5), maszyny: r(6), organizacja: r(7), zima: r(8) },
    pensja: etat === "spoleczny" ? 0 : Math.round((pmin + (pmax - pmin) * u(z, 12)) / 100) * 100, etat, lata: Math.max(1, Math.min(wiek - 20, Math.floor(u(z, 13) * 25))), opis };
}

function pomocnicy(klubId: string, poziom: number): Pomocnik[] {
  const ile = poziom <= 1 ? 4 : poziom <= 2 ? 3 : poziom <= 3 ? 2 : poziom <= 4 ? 1 : 0;
  const role = ["operator kosiarki", "pomocnik greenkeepera", "konserwator nawadniania", "pracownik sezonowy"];
  return Array.from({ length: ile }, (_, i) => { const z = haszDna(`pomocnikMurawy:${klubId}:${i}`); const id = `pm:${klubId}:${i}`;
    let imie = wez(IMIONA, u(z, 1)); const nazwisko = wez(NAZWISKA, u(z, 2));
    for (let p = 0; p < 12 && imiennikRealnej(imie, nazwisko); p++) imie = wez(IMIONA, u(z, 40 + p)); // nie imiennik prawdziwej osoby
    return { id, dna: dnaOsoby("sztab", id), imie, nazwisko, wiek: 19 + Math.floor(u(z, 3) * 40), rola: role[i % role.length] }; });
}

function sprzetSzczebla(poziom: number, z: number): Partial<Record<KluczSprzetu, number>> {
  const s: Partial<Record<KluczSprzetu, number>> = {};
  const daj = (k: KluczSprzetu) => { s[k] = 0.55 + u(z, k.length, 4) * 0.4; };
  if (poziom <= 2) (["bebnowaTrojka", "bebnowaReczna", "traktorek", "wertykulator", "aerator", "aeratorGleboki", "opryskiwacz", "rozsiewacz", "malowarka", "odsniezarka", "walec", "piaskarka"] as KluczSprzetu[]).forEach(daj);
  else if (poziom <= 3) (["bebnowaTrojka", "traktorek", "wertykulator", "aerator", "opryskiwacz", "rozsiewacz", "malowarka", "odsniezarka", "walec"] as KluczSprzetu[]).forEach(daj);
  else if (poziom <= 4) (["bebnowaReczna", "traktorek", "rozsiewacz", "malowarka", "walec", ...(u(z, 21) < 0.5 ? ["aerator" as KluczSprzetu] : [])] as KluczSprzetu[]).forEach(daj);
  else if (poziom <= 6) (["traktorek", "rozsiewacz", ...(u(z, 22) < 0.5 ? ["malowarka" as KluczSprzetu] : []), ...(u(z, 23) < 0.4 ? ["walec" as KluczSprzetu] : [])] as KluczSprzetu[]).forEach(daj);
  else (["rotacyjna", ...(u(z, 24) < 0.3 ? ["traktorek" as KluczSprzetu] : [])] as KluczSprzetu[]).forEach(daj);
  return s;
}

/** Wzór koszenia na start: z nazwy klubu, jak dotąd w 3D (zasoby/murawa.ts → wariantKoszenia). */
function wzorStartowy(nazwa: string, poziom: number): { wzor: WzorKoszeniaGry; pasy: number } {
  let h = 2166136261; for (let i = 0; i < nazwa.length; i++) h = Math.imul(h ^ nazwa.charCodeAt(i), 16777619);
  const r = ((h >>> 0) % 1000) / 1000, r2 = ((h >>> 10) % 1000) / 1000;
  const pasy = [12, 14, 16, 18, 18, 20, 22][Math.floor(r2 * 7)];
  if (poziom >= 8) return { wzor: r < 0.7 ? "brak" : "pasy", pasy: 10 };
  if (poziom >= 6) return { wzor: r < 0.3 ? "brak" : "pasy", pasy };
  if (poziom >= 3) return { wzor: r < 0.7 ? "pasy" : r < 0.92 ? "kratka" : "ukos", pasy };
  return { wzor: r < 0.45 ? "pasy" : r < 0.8 ? "kratka" : r < 0.92 ? "kola" : "ukos", pasy };
}

/** Nowy stan murawy klubu. `nr` — dzisiejszy numer dnia, `wymiary` — z oprawy szczebla. */
export function nowyStanMurawy(k: Klub, nr: number, sezon: number, wymiary: { dl: number; sz: number }): StanMurawy {
  const poziom = Math.max(1, Math.min(9, k.poziom));
  const z = haszDna(`murawa:${k.id}`);
  const naw = k.murawa === "sztuczna" ? "sztuczna" : poziom <= 2 && u(z, 1) < 0.35 ? "hybrydowa" : "naturalna";
  const mieszanka: KluczMieszanki = naw === "sztuczna" ? "stadionowa" : poziom <= 2 ? (cienTrybun(k) > 0.2 ? "cienista" : "stadionowa") : poziom <= 5 ? "stadionowa" : "gminna";
  const [, typ] = wysokoscSzczebla(poziom);
  const ws = wzorStartowy(k.nazwa, poziom);
  const wiekLat = naw === "sztuczna" ? 1 + u(z, 2) * 8 : poziom <= 2 ? 2 + u(z, 2) * 8 : 6 + u(z, 2) * 25;
  const podgrzewanie = k.murawa === "podgrzewana";
  return {
    wersja: 1, klubId: k.id, nawierzchnia: naw, hybryda: naw === "hybrydowa" ? (u(z, 3) < 0.6 ? "wszywana" : "mata") : undefined,
    certyfikat: naw === "sztuczna" && poziom <= 6 ? { klasa: poziom <= 4 ? "QualityPro" : "Quality", doNr: nr + Math.floor(u(z, 4) * 300) } : undefined,
    mieszanka,
    podloze: { piasek: poziom <= 2 ? 0.9 : poziom <= 4 ? 0.65 : 0.3 + u(z, 5) * 0.2, drenaz: poziom <= 1 ? 0.92 : poziom <= 2 ? 0.85 : poziom <= 3 ? 0.72 : poziom <= 5 ? 0.55 : 0.3 + u(z, 6) * 0.15,
      nawadnianie: poziom <= 3 ? "automatyczne" : poziom <= 5 ? "waz" : u(z, 7) < 0.3 ? "waz" : "brak" },
    podgrzewanie: { jest: podgrzewanie, zrodlo: u(z, 8) < 0.7 ? "gaz" : u(z, 8) < 0.9 ? "cieplo" : "pompa", tryb: "auto", rozgrzewka: podgrzewanie && poziom <= 1 && u(z, 9) < 0.5, dniWylWOkresie: 0 },
    lampy: poziom <= 1 ? (cienTrybun(k) > 0.15 ? 4 : 2) : poziom <= 2 && u(z, 10) < 0.3 ? 2 : 0,
    plandeki: poziom <= 4 && u(z, 11) < (poziom <= 2 ? 0.8 : 0.3),
    boiskoTreningoweSztuczne: (k.obiekty?.baza ?? 0) >= 1 || poziom <= 2,
    wymiary,
    sprzet: sprzetSzczebla(poziom, z),
    koszenie: { wzor: naw === "sztuczna" ? "brak" : ws.wzor, pasy: ws.pasy, wysokoscMm: typ, logo: false, naTydzien: poziom <= 2 ? 5 : poziom <= 4 ? 3 : poziom <= 6 ? 2 : 1 },
    plan: { nawozenie: poziom <= 2 ? "intensywne" : poziom <= 5 ? "standard" : poziom <= 8 ? "oszczedne" : "brak", nawadnianie: poziom <= 3 ? "standard" : poziom <= 6 ? "oszczedne" : "brak", oprysk: poziom <= 4,
      trening: (k.obiekty?.baza ?? 0) >= 1 || poziom <= 2 ? "rozruch" : "glowne", auto: true, polewaniePrzedMeczem: poziom <= 3, logoNaWielkieMecze: poziom <= 2 },
    wysokosc: typ + 6, gestosc: poziom <= 2 ? 0.95 : poziom <= 4 ? 0.88 : poziom <= 6 ? 0.8 : 0.7,
    korzenie: poziom <= 2 ? 95 : 70, wilgoc: 0.45, azot: poziom <= 3 ? 0.65 : 0.4, filc: poziom <= 3 ? 6 : 12, zbicie: poziom <= 3 ? 0.1 : 0.28,
    rownosc: poziom <= 2 ? 0.95 : poziom <= 4 ? 0.85 : poziom <= 6 ? 0.74 : 0.62, kolor: poziom <= 3 ? 0.8 : 0.6,
    mrozUszk: 0, snieg: 0, lod: false, zamarznieta: false, kretowiska: poziom >= 7 ? Math.floor(u(z, 12) * 6) : 0, chwasty: poziom >= 6 ? 0.15 + u(z, 13) * 0.2 : 0.02,
    stres: 0, zalanie: 0, plandekaNa: false, mapa: nowaMapa(poziom <= 2 ? 0.97 : poziom <= 5 ? 0.92 : 0.85),
    greenkeeper: nowyGreenkeeper(k.id, poziom, nr), ludzie: pomocnicy(k.id, poziom),
    budzet: { sezon, limit: 0, wydano: 0, pozycje: {}, podgrzewanie: 0, kary: 0 },
    polozona: nr - Math.round(wiekLat * 365), ostatniaWymiana: undefined,
    historia: [], zabiegi: [], kalendarz: [], oceny: [], imprezy: [], projekty: [],
    sezonStat: { sezon, mecze: 0, odwolane: 0, kary: 0, sumaOcen: 0, ileOcen: 0, minOcena: 6, dniPodgrzewania: 0, mmOpadu: 0 },
    nagrody: [], pamiec: { ostatniNr: nr - 1, meczeLigi: -1, meczeIn: -1 },
  };
}

/** Uzupełnienie pól w starszych wersjach stanu (odporność na niepełne zapisy). */
export function uzupelnijStan(st: StanMurawy): StanMurawy {
  st.mapa = Array.isArray(st.mapa) && st.mapa.length === 96 ? st.mapa.map((v) => (Number.isFinite(v) ? v : 0.9)) : nowaMapa(0.9);
  st.historia ??= []; st.zabiegi ??= []; st.kalendarz ??= []; st.oceny ??= []; st.imprezy ??= []; st.projekty ??= []; st.nagrody ??= []; st.ludzie ??= [];
  st.sprzet ??= {}; st.pamiec ??= { ostatniNr: 0, meczeLigi: -1, meczeIn: -1 };
  st.plan = Object.assign({ nawozenie: "standard", nawadnianie: "standard", oprysk: false, trening: "glowne", auto: true, polewaniePrzedMeczem: false, logoNaWielkieMecze: false } as StanMurawy["plan"], st.plan ?? {});
  st.koszenie = Object.assign({ wzor: "pasy", pasy: 16, wysokoscMm: 30, logo: false, naTydzien: 2 } as StanMurawy["koszenie"], st.koszenie ?? {});
  st.podgrzewanie = Object.assign({ jest: false, zrodlo: "gaz", tryb: "auto", rozgrzewka: false, dniWylWOkresie: 0 } as StanMurawy["podgrzewanie"], st.podgrzewanie ?? {});
  st.wymiary ??= { dl: 105, sz: 68 };
  return st;
}
