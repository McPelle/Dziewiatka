// Numery na koszulkach — zasady wg szczebla i ręczna zmiana numeru przez gracza.
// Automatyczne nadawanie po przyjściu zawodnika robi swiat.ts → nadajNumerNowemu (koszulkaTransferu: powrót do dawnego
// numeru, wariant zajętego „9 → 19/99”, numery typowe dla pozycji, numery zastrzeżone, komplet 1–22 w A/B-klasie).
// Tu: czy i kiedy wolno zmienić numer ręcznie, bez duplikatów w zespole.
//
// Realia:
// • szczebel centralny (Ekstraklasa, I i II liga): numery 1–99 zgłaszane z zawodnikiem na cały sezon, z nazwiskiem na
//   plecach — zmiana numeru w trakcie rundy nie wchodzi w grę (nowy nadruk, zgłoszenie), tylko w przerwie między rundami
//   (okres przygotowawczy) albo po sezonie;
// • III liga i niżej (rozgrywki ZPN): numer wpisuje się do protokołu przed każdym meczem — zmiana w każdej chwili;
// • klasa okręgowa i niżej: zwykle jeden komplet z numerami 1–22 — wyższy numer wymaga dokupienia koszulki z nadrukiem;
// • numer 1 tradycyjnie nosi bramkarz (nie przepis — ostrzeżenie), numery zastrzeżone po legendach są niedostępne.
import { zmienNumer } from "../swiat";
import { MAKS_W_KOMPLECIE, POZIOM_KOMPLETU } from "../koszulkaTransferu";
import type { Klub, StanGry, Zawodnik } from "../types";
import { stanPoprawek } from "./stan";
import { imieINazwisko } from "../odmiana";

export type SzczebelNumeracji = "centralny" | "protokol" | "komplet";
export function szczebelNumeracji(poziom: number): SzczebelNumeracji {
  return poziom <= 3 ? "centralny" : poziom >= POZIOM_KOMPLETU ? "komplet" : "protokol";
}
/** Krótki opis zasad numeracji dla UI. */
export function zasadyNumeracji(poziom: number): string {
  const sz = szczebelNumeracji(poziom);
  if (sz === "centralny") return "Szczebel centralny: numery 1–99 zgłoszone na cały sezon razem z nazwiskiem na koszulce. Zmiana numeru tylko w przerwie między rundami (okres przygotowawczy) albo po sezonie.";
  if (sz === "protokol") return "III liga i niżej: numer wpisuje się do protokołu przed meczem — możesz go zmienić w każdej chwili (1–99, bez powtórzeń w drużynie).";
  return `Klasa amatorska: klub gra jednym kompletem z numerami 1–${MAKS_W_KOMPLECIE}. Wyższy numer = dokupienie koszulki z nadrukiem.`;
}

/** Czy w tej chwili wolno zmieniać numery (szczebel centralny — tylko w przerwie). */
export function oknoZmianyNumerow(s: StanGry, klub: Klub): { ok: boolean; powod?: string } {
  if (szczebelNumeracji(klub.poziom) !== "centralny") return { ok: true };
  if (s.okres || s.koniecSezonu || s.kolejka === 0) return { ok: true };
  return { ok: false, powod: "W trakcie rundy numery są zgłoszone na cały sezon — zmienisz je w przerwie zimowej albo po sezonie." };
}

/** Koszt dokupienia koszulki meczowej z nadrukiem numeru (komplet amatorski). */
export function kosztKoszulki(klub: Klub): number { return klub.poziom >= 8 ? 140 : 180; }
export function numerDokupiony(s: StanGry, klub: Klub, n: number): boolean { return (stanPoprawek(s).numeryDokupione[klub.id] ?? []).includes(n); }

export interface StanNumeru { n: number; wolny: boolean; ktos?: Zawodnik; zastrzezony: boolean; pozaKompletem: boolean; dokupiony: boolean }
/** Siatka numerów 1–99 dla UI wyboru numeru. */
export function siatkaNumerow(s: StanGry, z: Zawodnik): StanNumeru[] {
  const klub = z.klubId ? s.kluby[z.klubId] : undefined; if (!klub) return [];
  const kto = new Map(klub.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.id !== z.id).map((x) => [x.numer, x] as const));
  const zastrz = new Set(klub.numeryZastrzezone ?? []); const komplet = szczebelNumeracji(klub.poziom) === "komplet";
  return Array.from({ length: 99 }, (_, i) => i + 1).map((n) => ({ n, ktos: kto.get(n), wolny: !kto.has(n) && !zastrz.has(n), zastrzezony: zastrz.has(n), pozaKompletem: komplet && n > MAKS_W_KOMPLECIE, dokupiony: numerDokupiony(s, klub, n) }));
}

/** Ostrzeżenia (nie blokują). */
export function uwagiNumeru(z: Zawodnik, n: number): string[] {
  const out: string[] = [];
  if (n === 1 && z.poz !== "BR") out.push("Numer 1 tradycyjnie nosi bramkarz — kibice będą się dziwić.");
  if (z.poz === "BR" && n !== 1 && [9, 10, 7, 11].includes(n)) out.push(`Bramkarz z „${n}” na plecach — rzadkość, ale przepisy tego nie zabraniają.`);
  return out;
}

/** Ręczna zmiana numeru wg zasad szczebla. `zamien` — zajęty numer: zamiana z kolegą; `dokup` — zgoda na dokupienie koszulki. */
export function zmienNumerGracza(s: StanGry, zId: string, numer: number, o: { zamien?: boolean; dokup?: boolean } = {}): { ok: boolean; tekst: string; potrzebaDokupienia?: number } {
  const z = s.zawodnicy[zId]; const klub = z?.klubId ? s.kluby[z.klubId] : undefined;
  if (!z || !klub) return { ok: false, tekst: "Brak zawodnika w klubie." };
  if (klub.id !== s.mojKlub && klub.rezerwaDla !== s.mojKlub) return { ok: false, tekst: "Numery nadajesz tylko zawodnikom swojego klubu." };
  if (!Number.isInteger(numer) || numer < 1 || numer > 99) return { ok: false, tekst: "Numer musi być od 1 do 99." };
  if (numer === z.numer) return { ok: false, tekst: `${imieINazwisko(z)} już gra z numerem ${numer}.` };
  const okno = oknoZmianyNumerow(s, klub); if (!okno.ok) return { ok: false, tekst: okno.powod! };
  if (szczebelNumeracji(klub.poziom) === "komplet" && numer > MAKS_W_KOMPLECIE && !numerDokupiony(s, klub, numer)) {
    const koszt = kosztKoszulki(klub);
    if (!o.dokup) return { ok: false, tekst: `Komplet klubu ma numery 1–${MAKS_W_KOMPLECIE}. Koszulka z numerem ${numer} trzeba dokupić (${koszt} zł z nadrukiem).`, potrzebaDokupienia: koszt };
    if (klub.kasa < koszt) return { ok: false, tekst: `Brakuje pieniędzy na koszulkę z nadrukiem (${koszt} zł).` };
    klub.kasa -= koszt; (stanPoprawek(s).numeryDokupione[klub.id] ??= []).push(numer);
  }
  const inny = klub.zawodnicy.map((id) => s.zawodnicy[id]).find((x) => x && x.id !== z.id && x.numer === numer);
  if (inny && szczebelNumeracji(klub.poziom) === "komplet" && (z.numer || 0) > MAKS_W_KOMPLECIE && !numerDokupiony(s, klub, z.numer)) return { ok: false, tekst: `Zamiana odpada: ${imieINazwisko(inny)} dostałby numer ${z.numer}, którego nie ma w komplecie.` };
  const stary = z.numer;
  const b = zmienNumer(s, zId, numer, o.zamien !== false);
  if (b) return { ok: false, tekst: b };
  // pamięć koszulki (koszulkaTransferu): numer w tym klubie
  const zap = (x: Zawodnik) => { const k = (x.koszulka ??= {}); k.numery = { ...(k.numery ?? {}), [klub.id]: x.numer }; };
  zap(z); if (inny) zap(inny);
  const t = inny ? `👕 ${imieINazwisko(z)} bierze „${numer}”, a ${imieINazwisko(inny)} przejmuje jego „${stary || "—"}”.` : `👕 ${imieINazwisko(z)} gra teraz z numerem ${numer}${stary ? ` (wcześniej ${stary})` : ""}.`;
  return { ok: true, tekst: [t, ...uwagiNumeru(z, numer)].join(" ") };
}
