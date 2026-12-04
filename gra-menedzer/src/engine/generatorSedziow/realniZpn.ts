// PRAWDZIWI sędziowie kolegiów ZPN 2026/27 (publiczne listy: KS ZZPN, KS Śl. ZPN, Podkarpacki ZPN, KS Wlkp. ZPN, PPPN Nowy Targ —
// adresy w zrodla.ts). Dane ładowane LENIWIE (import()), żeby nie powiększać paczki startowej; wczytanie startuje przy pierwszym
// imporcie tego modułu (kadra.ts), więc przy tworzeniu kariery dane są już w pamięci. Gdy ich jeszcze nie ma (albo zapis jest
// sprzed generatora), kadra powstaje z sędziów generowanych, a prawdziwi są dopisywani przy najbliższym kadraSedziow().
//
// Zasady:
// • klasa wg listy kolegium (III liga = asystenci III ligi z listy ZPN; IV i V liga → klasa gry „4liga”, okręgówka, A, B;
//   „kadeci” ZZPN — sędziowie po kursie → klasa B); osoba z listy bez podanego kolegium/okręgu ma okreg "" (pula całego ZPN);
// • klasy liczone per podokręg (okręgówka/A/B) — tylko osoby z kolegium gracza (albo bez podanego kolegium);
// • rok urodzenia i staż NIE są publikowane — gra wylicza je modelowo z DNA (oznaczone w wizytówce jako „wiek modelowy” nie jest
//   pokazywany: wizytówka realnego mówi tylko o liście, klasie i kolegium);
// • realnym gra nie przypisuje błędów, słabych ocen, spadków ani końca kariery (jak sędziom z list KS PZPN).
import type { ObserwatorZpnReal, SedziaZpnReal } from "../../data/sedziowieZpnRealni";
import { haszDna, plecZImienia } from "../dna";
import { Los } from "../generatorSwiata/los";
import type { KadraSedziow, KlasaSedziego, SedziaGen } from "./typy";
import { imieINazwisko } from "../odmiana";

type Dane = { REALNI_ZPN: Record<string, SedziaZpnReal[]>; OBSERWATORZY_ZPN: Record<string, ObserwatorZpnReal[]>; ZRODLA_ZPN: { url: string; opis: string }[] };
let DANE: Dane | null = null;
let obietnica: Promise<void> | null = null;

/** Wczytuje listy kolegiów (raz); bezpieczne do wielokrotnego wołania. */
export function wczytajRealnychZpn(): Promise<void> {
  if (DANE) return Promise.resolve();
  return (obietnica ??= import("../../data/sedziowieZpnRealni").then((m) => { DANE = m; }, () => { obietnica = null; }));
}
export const realniZpnWczytani = () => DANE !== null;
void wczytajRealnychZpn();

/** Wersja wstrzykniętych list (zmiana = ponowne dopisanie brakujących osób w starych zapisach). */
export const WERSJA_REALNYCH = "2026/27-3"; // -2: + Lubelski ZPN (4 komisje), WS Łódź (ŁZPN); -3: + K-PZPN, WMZPN (z obsad), III liga z protokołów

/** Lista prawdziwych sędziów danego ZPN (undefined — brak publicznej listy albo dane jeszcze niewczytane). */
export const realniDlaZpn = (kod: string): SedziaZpnReal[] | undefined => DANE?.REALNI_ZPN[kod];
/** Prawdziwi obserwatorzy kolegium (jeśli lista publiczna). */
export const obserwatorzyZpn = (kod: string): ObserwatorZpnReal[] => DANE?.OBSERWATORZY_ZPN[kod] ?? [];
/** Źródło (URL + opis) dla indeksu z listy. */
export const zrodloListy = (z?: number): { url: string; opis: string } | undefined => (z == null ? undefined : DANE?.ZRODLA_ZPN[z]);
/** Czy ZPN ma w grze jakąkolwiek prawdziwą listę kolegium (do etykiet „generowany”). */
export const zpnMaListe = (kod: string, klasa?: KlasaSedziego) => !!DANE?.REALNI_ZPN[kod]?.some((o) => !klasa || o.k === klasa);

const norm = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z]/g, "");
const perOkregu = (k: KlasaSedziego) => k === "okregowa" || k === "A" || k === "B";
/** Wiek przy liście [min, max] — model (listy nie podają dat urodzenia). */
const WIEK: Record<KlasaSedziego, [number, number]> = { "3liga": [25, 40], "4liga": [22, 42], okregowa: [20, 46], A: [18, 48], B: [16, 40] };

/**
 * Dopisuje prawdziwych sędziów ZPN do kadry (idempotentne — wersja w k.realni). `okregi` — kolegia ZPN w grze,
 * `podokreg` — kolegium gracza (klasy per-okręg), `sezon` — bieżący sezon. Zwraca liczbę dopisanych osób.
 */
export function wstrzyknijRealnych(k: KadraSedziow, okregi: string[], podokreg: string | undefined, sezon: number, dnaSwiata?: Set<number>): number {
  if (!DANE || k.realni === WERSJA_REALNYCH) return 0;
  const lista = DANE.REALNI_ZPN[k.zpn];
  k.realni = WERSJA_REALNYCH;
  if (!lista?.length) return 0;
  const zajeteNazwy = new Map<string, SedziaGen>(Object.values(k.osoby).map((o) => [`${imieINazwisko(o)}`, o]));
  const dnaZaj = new Set([...(dnaSwiata ?? []), ...Object.values(k.osoby).map((o) => o.dna)]); // DNA zajęte w świecie gry — bez kolizji z innymi osobami
  const okrDlaGracza = podokreg ?? okregi[0];
  let n = 0;
  lista.forEach((r, i) => {
    const okr = r.o ? okregi.find((x) => norm(x) === norm(r.o!) || norm(x).startsWith(norm(r.o!)) || norm(r.o!).startsWith(norm(x))) ?? r.o : "";
    if (perOkregu(r.k) && okr && okr !== okrDlaGracza) return; // klasa okręgowa/A/B — tylko kolegium gracza (albo lista bez kolegium)
    const id = `rz${k.zpn}${i}`;
    if (k.osoby[id]) return;
    const pelne = `${r.i} ${r.n}`;
    const juz = zajeteNazwy.get(pelne);
    if (juz) { if (juz.real != null) return; if (juz.koniec == null) juz.koniec = sezon - 1; } // generowany imiennik ustępuje prawdziwemu
    let dna = haszDna(`sedzia-zpn:${k.zpn}:${pelne}`);
    while (dnaZaj.has(dna)) dna = (dna + 0x9e3779b9) >>> 0;
    dnaZaj.add(dna);
    const los = new Los(dna, "realny-zpn", pelne);
    const [wMin, wMax] = WIEK[r.k];
    const wiek = r.sz?.startsWith("kadet") ? los.int(16, 24) : los.int(wMin, wMax);
    const rokUr = sezon - wiek;
    const debiut = r.sz?.startsWith("kadet") ? Number(r.sz.slice(6)) || sezon : Math.min(sezon - 1, rokUr + los.int(16, Math.max(17, Math.min(28, wiek - 1))));
    const sg: SedziaGen = {
      id, imie: r.i, nazwisko: r.n, dna, plec: plecZImienia(r.i), rokUr, okreg: okr, klasa: r.k, rola: r.r,
      odSezonu: r.d === "awans" ? sezon : Math.max(debiut, sezon - los.int(0, 5)), debiut, real: r.z, ...(r.sz ? { szczebel: r.sz } : {}),
    };
    k.osoby[id] = sg; zajeteNazwy.set(pelne, sg); n++;
  });
  return n;
}

/** Nazwa obserwatora z prawdziwej listy kolegium (deterministycznie z klucza meczu) albo undefined. */
export function obserwatorRealny(kod: string, okreg: string | undefined, klucz: string): string | undefined {
  const l = obserwatorzyZpn(kod); if (!l.length) return undefined;
  const zOkr = okreg ? l.filter((o) => o.o && norm(o.o) === norm(okreg)) : [];
  const pula = zOkr.length ? zOkr : l;
  const o = pula[haszDna(`obserwator:${klucz}`) % pula.length];
  return `${o.i} ${o.n}`;
}
