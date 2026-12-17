// Prawdziwe reprezentacje rywali Polski (55 federacji UEFA + uczestnicy MŚ 2026), kategorie A, U-21 … U-15 — dostęp do danych
// zebranych przez scripts/reprezentacje-zagraniczne (README tamże): federacja, selekcjoner, sztab, kadra (imię, nazwisko, data ur.,
// klub, pozycja, wzrost/waga z Wikidanych), ranking FIFA, historia (turnieje, rekordziści, bilans z Polską), stadiony domowe
// (+ otoczenie OSM), stroje 2026 (komplety z pola z infoboksów en.wikipedii; bramkarskie — generator gry), flaga (SVG z Commons,
// domena publiczna), emblemat (własny rysunek gry). Format zgodny z generatorem reprezentacji (klucz = nazwa kraju jak w
// generatorReprezentacji/kraje.ts, kategorie jak Kat). Wszystko ŁADOWANE LENIWIE (import()); wyjątek: mały, synchroniczny
// spis stadionów domowych (stadiony.ts) — dla terminarza generatora. Każda osoba ma trwałe id → DNA (engine/dna.ts: dnaOsoby).
import { dnaOsoby } from "../dna";
import { budowaOsoby, type BudowaCiala } from "../budowa";
import type { KadraZ, KatZ, OsobaZ, ReprezentacjaZ, WierszZ } from "../../data/reprezentacje-zagraniczne/typy";
import { STADIONY_RYWALI } from "../../data/reprezentacje-zagraniczne/stadiony";
import { kompletDoGry, type KompletGry } from "../klubyEuropejskieRealne";
import { kadrySezonu, sezonZDaty, type WpisKadry } from "./roczniki";
import { uzupelnijDo3 } from "./komplety3";
import { kolnierzeDruzyny } from "../generatorKolnierzy/generator";
import { druzynaKadry } from "../generatorKolnierzy/rejestr";
import "./stroje"; // rejestracja prawdziwych strojów rywali w generatorze reprezentacji (dane leniwe)

export type { KadraZ, KatZ, OsobaZ, ReprezentacjaZ, WierszZ, KompletGry };
export { kadrySezonu, najstarszyRocznik, sezonZDaty, rocznikWiersza, MIN_KADRA } from "./roczniki";
export type { BilansZ, EmblematZ, StadionZ, TurniejZ } from "../../data/reprezentacje-zagraniczne/typy";

/** Zawodnik reprezentacji rywala: dane realne + trwałe id i DNA wyglądu. */
export interface ZawodnikZ {
  id: string; dna: number; nr?: number; poz?: "BR" | "OBR" | "POM" | "NAP"; imie: string; nazwisko: string; dataUr?: string; wiek?: number;
  klub?: string; klubKraj?: string; wzrost?: number; waga?: number; mecze?: number; gole?: number; kapitan?: boolean;
  /** rocznik (zawodnik bez znanej daty z aktualnego powołania — „rocznik zgodny z kategorią”; wiek liczony z rocznika) */ rocznik?: number;
  /** zawodnik GENEROWANY (uzupełnienie kadry bez aktualnych danych — osoba wymyślona, właściwy rocznik) */ generowany?: boolean;
  /** awansował z młodszej kategorii (przerósł ją rocznikiem) */ zKategorii?: KatZ;
  /** budowa ciała dla 3D (generator budowy: prawdziwe cm/kg, gdy są w źródle; reszta z DNA, pozycji, wieku i kraju) */ budowa: BudowaCiala;
}
export interface OsobaPelnaZ extends OsobaZ { id: string; dna: number }
export interface KadraPelnaZ extends KadraZ { kat: KatZ; zawodnicy: ZawodnikZ[]; ludzie: OsobaPelnaZ[] }
export interface ReprezentacjaPelnaZ extends Omit<ReprezentacjaZ, "kategorie"> { kategorie: Partial<Record<KatZ, KadraPelnaZ>> }

export const KATEGORIE_Z: KatZ[] = ["A", "U21", "U20", "U19", "U18", "U17", "U16", "U15"];
export const NAZWA_KAT: Record<KatZ, string> = { A: "Kadra A", U21: "U-21", U20: "U-20", U19: "U-19", U18: "U-18", U17: "U-17", U16: "U-16", U15: "U-15" };

/** Wiek w dniu `dzis` (RRRR-MM-DD). */
export function wiekZ(dataUr: string | undefined, dzis: string): number | undefined {
  if (!dataUr || !/^\d{4}-\d{2}-\d{2}$/.test(dataUr)) return undefined;
  const [r, m, d] = dataUr.split("-").map(Number), [R, M, D] = dzis.split("-").map(Number);
  return R - r - (M < m || (M === m && D < d) ? 1 : 0);
}

let krajeP: Promise<Record<string, ReprezentacjaZ>> | null = null;
let kadryP: Promise<Record<string, Partial<Record<KatZ, WierszZ[]>>>> | null = null;
let flagiP: Promise<Record<string, string>> | null = null;
let krajeTeraz: Record<string, ReprezentacjaZ> | null = null;
const kraje = () => (krajeP ??= import("../../data/reprezentacje-zagraniczne/kraje").then((m) => (krajeTeraz = m.REPREZENTACJE)));
const kadry = () => (kadryP ??= import("../../data/reprezentacje-zagraniczne/kadry").then((m) => m.KADRY_Z));
const flagi = () => (flagiP ??= import("../../data/reprezentacje-zagraniczne/flagi").then((m) => { const f: Record<string, string> = { ...m.FLAGI }; for (const [kod, n] of Object.entries(m.FLAGI_KOD)) if (m.FLAGI[n]) f[kod] = m.FLAGI[n]; return f; }));

/** Lista krajów z danymi (nazwy jak w grze). */
export async function krajeZ(): Promise<string[]> { return Object.keys(await kraje()); }
/** Dane reprezentacji bez kadr (federacja, ranking, historia, stroje, stadiony, emblemat). */
export async function reprezentacjaZ(kraj: string): Promise<ReprezentacjaZ | null> { return (await kraje())[kraj] ?? null; }
/** Wersja synchroniczna — po wcześniejszym wczytaniu (`reprezentacjaZ`/`wczytajReprezentacjeZ`), inaczej null. */
export function reprezentacjaZTeraz(kraj: string): ReprezentacjaZ | null { return krajeTeraz?.[kraj] ?? null; }

/** Trwałe id osoby reprezentacji zagranicznej (podstawa DNA). */
export const idOsobyZ = (kraj: string, kat: string, o: { nazwisko: string; imie?: string; dataUr?: string }) => `repz:${kraj}:${kat}:${o.nazwisko}:${o.dataUr || o.imie || ""}`;

function zawodnik(kraj: string, kat: KatZ, wpis: WpisKadry | WierszZ, dzis: string): ZawodnikZ {
  const e: WpisKadry = Array.isArray(wpis) ? { w: wpis } : wpis;
  const [nr, poz, imie, nazwisko, data, klub, klubKraj, wzrost, waga, mecze, gole, kap] = e.w;
  const dataUr = /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : "";
  // „rocznik zgodny z kategorią (data nieznana)”: wiek z rocznika (urodziny w połowie roku)
  const rocznik = !dataUr && /^\d{4}$/.test(data) ? Number(data) : undefined;
  const wiek = dataUr ? wiekZ(dataUr, dzis) : rocznik != null ? Number(dzis.slice(0, 4)) - rocznik - (Number(dzis.slice(5, 7)) < 7 ? 1 : 0) : undefined;
  const id = e.id ?? idOsobyZ(kraj, e.zKat ?? kat, { nazwisko, imie, dataUr: data });
  const dna = dnaOsoby(poz === "BR" ? "bramkarz" : "zawodnik", id);
  const budowa = budowaOsoby({ id, dna, ...(wzrost ? { wzrost } : {}), ...(waga ? { waga } : {}) }, poz === "BR" ? "bramkarz" : "zawodnik", { wiek, pozycja: poz || undefined, kraj, poziom: 1 });
  return { id, dna, budowa, imie, nazwisko,
    ...(nr ? { nr } : {}), ...(poz ? { poz } : {}), ...(dataUr ? { dataUr } : {}), ...(wiek != null ? { wiek } : {}), ...(rocznik != null ? { rocznik } : {}),
    ...(e.generowany ? { generowany: true } : {}), ...(e.zKat ? { zKategorii: e.zKat } : {}), ...(klub ? { klub } : {}), ...(klubKraj ? { klubKraj } : {}),
    ...(wzrost ? { wzrost } : {}), ...(waga ? { waga } : {}), ...(mecze >= 0 ? { mecze } : {}), ...(gole >= 0 ? { gole } : {}), ...(kap ? { kapitan: true } : {}) };
}

/** Kadry kraju w sezonie daty `dzis` (roczniki.ts: nikt za stary, awanse przerośniętych, uzupełnienie generowanymi). */
function kadryKraju(kraj: string, r: ReprezentacjaZ | undefined, kd: Record<string, Partial<Record<KatZ, WierszZ[]>>>, dzis: string) {
  const istn = r ? (Object.keys(r.kategorie) as KatZ[]) : (Object.keys(kd[kraj] ?? {}) as KatZ[]);
  if (!istn.includes("U15")) istn.push("U15"); // P5 (punkt 55): kadra U-15 w każdej federacji (generowani właściwego rocznika, gdy brak danych)
  return kadrySezonu(kraj, r?.kod, kd[kraj] ?? {}, istn, sezonZDaty(dzis));
}

/** Zawodnicy kadry `kat` kraju w sezonie daty `dzis` (prawdziwi z DNA; braki — generowani właściwego rocznika). */
export async function zawodnicyZ(kraj: string, kat: KatZ, dzis = "2026-12-03"): Promise<ZawodnikZ[]> {
  const [k, kd] = await Promise.all([kraje(), kadry()]);
  return (kadryKraju(kraj, k[kraj], kd, dzis)[kat] ?? []).map((w) => zawodnik(kraj, kat, w, dzis));
}

/** P5 (punkt 55): kadra U-15 federacji bez danych U-15 w źródłach — sama kadra (generowani zawodnicy rocznika U-15, z puli
 *  imion i nazwisk tej federacji); selekcjoner i sztab nieznani (pusto — nic nie wymyślamy), stroje jak kadra A, bez stadionu. */
function kadraU15Generowana(r: ReprezentacjaZ): KadraZ {
  void r;
  return { sztab: [], stadiony: [], pole: [], turnieje: [], zawodnikow: 0, zrodla: [], powolanie: "Kadra U-15 — powołania federacji na turnieje rozwojowe i mecze towarzyskie." };
}

/** Pełna reprezentacja: dane + kadry wszystkich kategorii + ludzie (trener, sztab) z DNA. */
export async function wczytajReprezentacjeZ(kraj: string, dzis = "2026-12-03"): Promise<ReprezentacjaPelnaZ | null> {
  const [k, kd] = await Promise.all([kraje(), kadry()]);
  const r = k[kraj]; if (!r) return null;
  const ks = kadryKraju(kraj, r, kd, dzis);
  const kategorie: Partial<Record<KatZ, KadraPelnaZ>> = {};
  for (const kat of KATEGORIE_Z) {
    const x = r.kategorie[kat] ?? (kat === "U15" ? kadraU15Generowana(r) : undefined); if (!x) continue;
    const ludzie: OsobaPelnaZ[] = [];
    for (const o of [...(x.trener ? [x.trener] : []), ...x.sztab]) {
      const id = idOsobyZ(kraj, kat, o); if (ludzie.some((l) => l.id === id)) continue;
      ludzie.push({ ...o, id, dna: dnaOsoby(o === x.trener ? "trener" : "sztab", id) });
    }
    kategorie[kat] = { ...x, kat, zawodnicy: (ks[kat] ?? []).map((w) => zawodnik(kraj, kat, w, dzis)), ludzie };
  }
  return { ...r, kategorie };
}

/** Flaga państwowa (SVG, domena publiczna — Wikimedia Commons) albo null. */
/** Flaga po nazwie kraju (PL) albo kodzie FIFA (np. „CIV”). */
export async function flagaSvg(kraj: string, kod?: string): Promise<string | null> { const f = await flagi(); return f[kraj] ?? (kod ? f[kod] : undefined) ?? null; }

/** Otoczenie stadionu z OSM (format binarny jak src/data/otoczenieOsm.ts) — do sceny 3D. */
export async function otoczenieStadionuZ(id: string): Promise<string | null> {
  return (await import("../../data/reprezentacje-zagraniczne/otoczenie")).OTOCZENIE_Z[id] ?? null;
}

/** Główny stadion domowy kadry (SYNCHRONICZNIE — mały spis stadiony.ts): „Nazwa, Miasto” albo undefined.
 *  Dla generatora reprezentacji: miejsce meczów domowych rywala. Młodzieżówki bez własnego źródła → brak (nie zgadujemy). */
export function stadionRywala(kraj: string, kat: KatZ | string): string | undefined {
  const s = STADIONY_RYWALI[kraj]?.[kat as KatZ];
  return s?.[0];
}
/** Wszystkie znane stadiony domowe kadry (sync). */
export function stadionyRywala(kraj: string, kat: KatZ | string): string[] { return STADIONY_RYWALI[kraj]?.[kat as KatZ] ?? []; }

/** Komplet do rysowania (StrojSvg/3D): + wygląd z danych (ui/three/wzorStroju.WygladKompletu — typ strukturalny, bez importu z UI). */
export type KompletGryZ = KompletGry & { wyglad?: { rekawy?: { kolor?: string } } };
/** Komplety z pola kadry (domowy/wyjazdowy/trzeci) w formacie generatora strojów 3D; brak → stroje kadry A (ta sama federacja
 *  i producent — młodzieżówki grają w kompletach seniorów; oznaczone w nazwie). Młodzieżówka z własnymi, ale niepełnymi
 *  kompletami dostaje brakujący rodzaj z kadry A — każda kadra ma 3 komplety z pola. Komplet bez źródła (`generowany`, barwy
 *  flagi) nazywa się „Rezerwowy”. */
export function kompletyZ(r: ReprezentacjaZ, kat: KatZ): (KompletGryZ & { zKadryA?: boolean })[] {
  const nazwa = { domowy: "Domowy", wyjazdowy: "Wyjazdowy", trzeci: "Trzeci" } as const;
  const wlasne = r.kategorie[kat]?.pole ?? [];
  const a = r.kategorie.A?.pole ?? [];
  type Pole = (typeof a)[number] & { zA?: boolean };
  const src: Pole[] = !wlasne.length ? a.map((c) => ({ ...c, zA: kat !== "A" })) : kat === "A" ? wlasne.map((c) => ({ ...c, zA: false })) : uzupelnijDo3(r.kraj, wlasne, a);
  const wynik = src.map((c) => ({ ...kompletDoGry(c, `${c.generowany && c.rodzaj === "trzeci" ? "Rezerwowy" : nazwa[c.rodzaj ?? "trzeci"]}${c.sezon ? ` ${c.sezon}` : ""}${c.zBarwNarodowych ? " (barwy narodowe)" : ""}${c.zA ? " (jak kadra A)" : ""}`),
    ...(c.generowany ? { zrodlo: "generowany" as const } : {}), ...(c.zA ? { zKadryA: true } : {}), ...(c.rekawy ? { wyglad: { rekawy: { kolor: c.rekawy } } } : {}) }));
  // kołnierz każdego kompletu: unikalny w świecie (generatorKolnierzy; krój z danych = podpowiedź rodziny), młodzieżówki — wariant kadry A
  const ROLA = { domowy: "dom", wyjazdowy: "wyj", trzeci: "trzeci" } as const;
  const kody = kolnierzeDruzyny(druzynaKadry(r.kraj, kat), wynik.map((k, i) => ({ rola: ROLA[src[i].rodzaj ?? (["domowy", "wyjazdowy", "trzeci"] as const)[Math.min(i, 2)]], baza: k.baza, dodatek: k.dodatek, wskazowka: k.kolnierz })));
  return wynik.map((k, i) => ({ ...k, kolnierz: kody[i], ...(k.kolnierz ? { kolnierzDane: k.kolnierz } : {}), rolaK: ROLA[src[i].rodzaj ?? (["domowy", "wyjazdowy", "trzeci"] as const)[Math.min(i, 2)]] }));
}

/** Pokrycie danych (tester, raport). */
export async function pokrycieZ() {
  const [k, kd, fl] = await Promise.all([kraje(), kadry(), flagi()]);
  return { kraje: k, kadry: kd, flagi: fl };
}
