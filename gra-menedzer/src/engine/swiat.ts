import { nalozObiektDomowy } from "../data/obiektyDomowe";
import { KALIBRACJA, zSzczebla } from "./kalibracja";
import { zastosujPaczkiSwiata } from "./aktualizacjaSwiata/rocznik"; // sesja 7: roczna aktualizacja świata
import { maObywatelstwoPolskie } from "./lista2Reszta/obywatelstwo";
import { ZPN_MLODZIEZOWIEC_SZKOLONY } from "./lista2Reszta/mlodziezowiec";
import { noweDna, zapewnijDna } from "./dna";
import { OBIEKTY_OSM } from "../data/stadionyOsm";
import { ustawHakKariery, zasiejRejestr } from "./rejestrTransferow";
import { KLUBY_PRAWDZIWE, LIGI_NAZWY, ROZMIAR_LIGI, WYMIANA_DOMYSLNA, type Sciezka } from "../data/kluby";
import { RENOMA_BONUS, RENOMA_POZIOM } from "../data/renoma";
import { rokZalozenia } from "../data/zalozenie";
import { pojemnoscKlubu } from "../data/pojemnosci";
import { przypiszTrenera } from "../data/trenerzy";
import { obsadzSztabKlubu, odswiezRynekSztabu } from "./sztab";
import { generujPuleSedziow } from "../data/sedziowie";
import { kadraSedziow } from "./generatorSedziow/kadra";
import { nowyAgent } from "./generatorRynku/agenci";
import { klubDoKariery } from "./generatorKarier/klubyKariery";
import { POZIOM_REALNYCH, wiekWgKlasy } from "./osobyGenerowane/osoby";
import { odrealnijKluby } from "./osobyGenerowane/straz";
import { bezImiennika, imiennikRealnej } from "./osobyGenerowane/realne";
import { ujednolicOsoby } from "./osobyGenerowane/unikalnosc";
import { miastoMs } from "./generatorRozmow/odmiana"; // tylko odczyt (miejscownik miejscowości) — bez importów, bez cykli
import { IMIONA, MIANA, MIEJSCOWOSCI, NAZWISKA, NAZWISKA_KASZUBSKIE, NAZWISKA_GORALSKIE, PRZEDROSTKI, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../data/nazwy";
import ROSTERY_JSON from "../../assets/rostery.json";
import ROSTERY_POZ_JSON from "../../assets/rostery-poz.json";
import ROSTERY_PELNE_JSON from "../../assets/rostery-pelne.json";
import { KARIERY_STARE_DANE } from "./daneLeniwe"; // dawna baza (assets/kariery-realne.json) — tylko do migracji starych zapisów (odjęcie jej liczb); punkt 35: poza paczką startową
import KADRY_REALNE from "../../assets/kadry-realne.json"; // dawna baza kadr — tylko do migracji (dorobek z gry = różnica)
import { karieraZDanych, kadryZDanych, wersjaKarierRealnych, karieraRealnaDane, kadraDoWpisu } from "./generatorKarier/realne";
import { dataUrodzeniaZ, ustawZegarUrodzin, zegarUrodzin } from "./urodziny/data";
import { wyczyscPamiecSesjiRozmow } from "./generatorRozmow/pamiec";
import { fairPlayWTabeli, punktyFairPlay } from "./fairPlay";
import { awansRezerwMozliwy } from "./rezerwyKlubu/matka";
import { korygujSileRezerw } from "./rezerwyKlubu/silaRezerw";
import { kontekstZawodnika, naprawKariere, tenSamKlub, toRezerwy, uporzadkujKariery } from "./generatorKarier/sciezka";

const ROSTERY = ROSTERY_JSON as unknown as Record<string, [string, string][]>;
// Realne składy z pozycjami (herb → [imię, nazwisko, kategoria BR/OBR/POM/NAP]); źródło: Wikipedia.
const ROSTERY_POZ = ROSTERY_POZ_JSON as unknown as Record<string, [string, string, Pozycja][]>;
/** Pełne realne kadry Ekstraklasa → II liga (sezon 2026/27, źródło: Transfermarkt), klucz = nazwa klubu w grze.
 *  Wiersz: [imię, nazwisko, pozycja szczegółowa, data ur. DD.MM.RRRR, numer, kraj ("" = Polska), noga, kontrakt do (sezon, 0 = brak),
 *  wartość rynkowa EUR (0 = brak), wzrost cm (0 = brak)]. */
type WierszKadry = [string, string, PozycjaSzczegolowa, string, number, string, "" | "prawa" | "lewa" | "obie", number, number, number];
export const ROSTERY_PELNE = ROSTERY_PELNE_JSON as unknown as Record<string, WierszKadry[]>;
/** Wiek w dniu startu sezonu (1 lipca) na podstawie daty urodzenia „DD.MM.RRRR". */
/** Data urodzenia do pokazania w profilu: prawdziwa (jeśli znana) albo wygenerowana — stała dla zawodnika
 *  (dzień i miesiąc z jego id) i zgodna z wiekiem; rok nie zmienia się, bo wiek i sezon rosną razem. */
export function dataUrodzenia(z: { id: string; wiek: number; dataUr?: string }, sezon: number): string {
  return dataUrodzeniaZ(z, sezon); // engine/urodziny/data.ts — w trybie „wg urodzin” rok liczony z daty gry
}
/** Data urodzenia osoby (trener, sztab, tłumacz) — stała dla danej osoby, spójna z wiekiem. */
export function dataUrOsoby(seed: string, wiek: number | undefined, sezon: number): string {
  if (wiek == null) return "";
  return dataUrodzeniaZ({ id: seed, wiek }, sezon, true); // sztab i trenerzy starzeją się na przełomie sezonów
}
/** Opis osoby: „ur. 12.03.1978 (48 lat)”. */
export function urodzony(seed: string, wiek: number | undefined, sezon: number): string {
  if (wiek == null) return "";
  const l = wiek % 10 >= 2 && wiek % 10 <= 4 && (wiek % 100 < 12 || wiek % 100 > 14) ? "lata" : "lat";
  return `ur. ${dataUrOsoby(seed, wiek, sezon)} (${wiek} ${l})`;
}
/** Percentyl (0..1) realnej wyceny wśród prawdziwych zawodników danego poziomu (1–3). */
const _percentyle: Record<number, number[]> = {};
function percentylWartosci(poziom: number, wart: number): number {
  if (!_percentyle[poziom]) {
    const nazwy = new Set((KLUBY_PRAWDZIWE[poziom] ?? []).map((k) => k.nazwa));
    _percentyle[poziom] = Object.entries(ROSTERY_PELNE).filter(([n]) => nazwy.has(n)).flatMap(([, w]) => w.map((x) => x[8]).filter((v) => v > 0)).sort((a, b) => a - b);
  }
  const arr = _percentyle[poziom];
  if (!arr.length) return 0.5;
  let lo = 0; while (lo < arr.length && arr[lo] < wart) lo++;
  return lo / arr.length;
}
export function wiekNaStartSezonu(dataUr: string, sezon: number): number {
  const [d, m, r] = dataUr.split(".").map(Number);
  return sezon - r - (m > 7 || (m === 7 && d > 1) ? 1 : 0);
}
import { los, losInt, szansa, tasuj, wybierz, wybierzWazone } from "./losuj";
import { generujAtrybuty, overall, rozwinAtrybuty } from "./atrybuty";
import { zapewnijUmiejetnosci } from "./umiejetnosci";
import { zapewnijBudowe } from "./budowaGra";
import { KAT_POZ, POZ_WAGI } from "../data/pozycje";
import { losujNarodowosc, NARODOWOSCI } from "../data/narodowosci";
import type { Cecha, Klub, KontraktTyp, Liga, Pozycja, PozycjaSzczegolowa, StanGry, WpisKariery, Zawodnik } from "./types";
import { jestVLiga, szczebelRegionalny, zpnSciezki } from "./zpn";

export const LICZBA_POZIOMOW = LIGI_NAZWY.length;

/** Regionalne nazwisko: pula zależna od województwa ścieżki (fakt etnograficzny).
 * Kaszubskie na Pomorzu, góralskie na południu Małopolski; reszta — pula krajowa. */
function nazwiskoRegionalne(sciezka: string | undefined): string {
  const s = (sciezka ?? "").toLowerCase();
  // kolejność ważna: zach-pom i kuj-pom zawierają „pomor", ale nie są kaszubskie
  if (/zachodniopomor|kujawsko/.test(s)) return wybierz(NAZWISKA); // regiony osadnicze — pula krajowa
  if (/pomor/.test(s)) return szansa(0.45) ? wybierz(NAZWISKA_KASZUBSKIE) : wybierz(NAZWISKA); // Pomorze — kaszubskie
  if (/^opolskie/.test(s)) return szansa(0.3) ? wybierz(NAZWISKA_SLASKIE) : wybierz(NAZWISKA); // Śląsk Opolski
  if (/^śląskie/.test(s)) return szansa(/częstochow|lubliniec/.test(s) ? 0.1 : 0.35) ? wybierz(NAZWISKA_SLASKIE) : wybierz(NAZWISKA); // Górny Śląsk (Częstochowskie — Małopolska historyczna)
  if (/^dolnośląskie/.test(s)) return wybierz(NAZWISKA); // Dolny Śląsk — region osadniczy po 1945 (pula krajowa)
  if (/^podlaskie/.test(s)) return szansa(/bielsk|hajnów|hajnow/.test(s) ? 0.4 : 0.12) ? wybierz(NAZWISKA_PODLASKIE) : wybierz(NAZWISKA);
  if (/^warmińsko|^warminsko/.test(s)) return szansa(0.12) ? wybierz(NAZWISKA_MAZURSKIE) : wybierz(NAZWISKA);
  if (/małopol|malopol/.test(s)) {
    const goral = /podhale|limanow|gorlic|nowy sącz|nowy sacz|tatr/.test(s) ? 0.5 : 0.18; // silniej na południu
    return szansa(goral) ? wybierz(NAZWISKA_GORALSKIE) : wybierz(NAZWISKA);
  }
  return wybierz(NAZWISKA);
}

export const wymianaSciezki = (s: Sciezka) => s.wymiana ?? WYMIANA_DOMYSLNA.slice(0, s.ligi.length - 1);

// Zakres umiejętności zawodników na poziomie (indeks 0 = Ekstraklasa) — tabela w ./zakresUmiej (bez cyklu z rynekTransferowy/wycena).
import { zakresUmiej } from "./zakresUmiej";
export { zakresUmiej };

// Ekonomia poziomu (zł).
export const WIDZOWIE = [11000, 3500, 1500, 600, 300, 180, 100, 60, 40, 30, 25, 20];
export const BILET = [45, 30, 20, 15, 10, 10, 8, 5, 5, 5, 5, 5];
/** Sesja 6 (2.1.20): średnia frekwencja I ligi wg „Finansowa pierwsza liga 2025/2026” (Grant Thornton z Pierwszą Ligą Piłkarską)
 *  — 5 337 widzów na mecz w sezonie 2025/26; w grze 5 300. Nowe gry od startu, stare zapisy od kolejnego sezonu (flaga
 *  `frekwencjaL1` ustawiana w nowaGra i w nowySezon). Pozostałe szczeble bez zmian (WIDZOWIE). */
export const WIDZOWIE_L1_2026 = 5300;
/** Bazowa frekwencja szczebla `poziom` (1 = Ekstraklasa) dla tej gry; indeks poza tabelą — ostatni szczebel. */
export function widzowiePoziomu(s: { frekwencjaL1?: number } | undefined, poziom: number): number {
  const i = Math.max(0, Math.min(WIDZOWIE.length - 1, Math.round(poziom) - 1));
  return i === 1 && s?.frekwencjaL1 ? WIDZOWIE_L1_2026 : WIDZOWIE[i];
}
// SPONSOR_SEZON (skala sponsoringu), PENSJA_BAZA (zł za kolejkę dla średniaka) i KASA_START — po reformie finansów
// w generatorFinansow/stawki.ts (realne pensje od Ekstraklasy do klasy C, przychody zbilansowane planem budżetu klubu).
export { KASA_START, PENSJA_BAZA, SPONSOR_SEZON } from "./generatorFinansow/stawki";
import { PENSJA_BAZA, kasaStartu, skalaGT } from "./generatorFinansow/stawki";
import { WOJ_GEN } from "../data/wojewodztwaGen";
import { ciekawostkaPowrotu, wiadomoscKoszulki, wybierzNumer, zapamietajNumer } from "./koszulkaTransferu";
import { imieINazwisko } from "./odmiana";
import { klauzulaOdstepnego } from "./rynekTransferowy/wycena"; // klauzule odstępnego wg realiów szczebla
// Premia za awans DO poziomu (indeks 0 = awans do Ekstraklasy).
export const PREMIA_AWANS = [4_000_000, 1_000_000, 250_000, 60_000, 20_000, 8_000, 3_000, 1_000, 800, 600, 0, 0];

/** Pensja (zł/kolejkę) zawodnika `umiej` na szczeblu `poziom`. `s` — gra (skala GT 2.1.21: stawki.skalaGT; undefined — bez skali). */
export function pensjaDla(umiej: number, poziom: number, s: { skalaGT?: number } | undefined): number {
  const [a, b] = zakresUmiej(poziom);
  const srodek = (a + b) / 2;
  const w = PENSJA_BAZA[poziom - 1] * skalaGT(s, poziom, "pensje") * Math.pow(Math.max(umiej, 5) / srodek, 3);
  return w < 100 ? Math.max(5, Math.round(w)) : Math.round(w / 10) * 10;
}

export function wartosc(z: Zawodnik): number {
  // Wartość rynkowa: rośnie wykładniczo z umiejętnościami, młodzi z potencjałem drożej.
  // ok. 1 tys. zł (umiej. 25, niższe klasy) … 50 tys. (50) … 4 mln (80, Ekstraklasa)
  const baza = 60 * Math.pow(1.16, z.umiej - 5);
  const wiekMn = z.wiek <= 21 ? 1.6 : z.wiek <= 25 ? 1.3 : z.wiek <= 29 ? 1 : z.wiek <= 32 ? 0.6 : 0.3;
  const potMn = 1 + Math.max(0, z.potencjal - z.umiej) / 40;
  return Math.round((baza * wiekMn * potMn) / 100) * 100;
}

export function noweId(s: StanGry, pref: string): string {
  s.licznikId++;
  return `${pref}${s.licznikId.toString(36)}`;
}

/** Dwóch zawodników o identycznym imieniu i nazwisku w jednej kadrze to rzadkość — zmieniamy imię (nazwisko zostaje regionalne). */
export function unikalneNazwiska(s: StanGry, klubId: string) {
  const k = s.kluby[klubId]; if (!k) return;
  const zajete = new Set<string>();
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    let klucz = `${z.imie} ${z.nazwisko}`;
    for (let p = 0; p < 12 && !z.kraj && (zajete.has(klucz) || (p > 0 && !z.realny && imiennikRealnej(z.imie, z.nazwisko))); p++) { z.imie = wybierz(IMIONA); klucz = `${z.imie} ${z.nazwisko}`; } // nowe imię nie może dać imiennika prawdziwej osoby
    zajete.add(klucz);
  }
}

export function nowyZawodnik(s: StanGry, poziom: number, poz: Pozycja, opcje: { wiek?: number; mlody?: boolean } = {}): Zawodnik {
  const [a, b] = zakresUmiej(poziom);
  const wiek = opcje.wiek ?? (opcje.mlody ? losInt(16, 18) : losInt(18, 34));
  let umiej = los(a, b);
  if (opcje.mlody) umiej = los(a - 8, a + 2);
  if (wiek >= 31) umiej -= los(0, 3);
  // Potencjał = sufit rozwoju overalla. Młodzi mają spory zapas, część to ukryte perełki (szeroki ogon);
  // starsi coraz mniejszy, po 30. r.ż. praktycznie żaden. „Czy go osiągnie" zależy od klubu/treningu/akademii.
  let zapas: number;
  if (wiek <= 18) zapas = los(6, 26) + (szansa(0.18) ? los(8, 22) : 0);
  else if (wiek <= 20) zapas = los(5, 20) + (szansa(0.12) ? los(6, 16) : 0);
  else if (wiek <= 23) zapas = los(2, 12) + (szansa(0.08) ? los(4, 10) : 0);
  else if (wiek <= 26) zapas = los(0, 6);
  else if (wiek <= 29) zapas = los(0, 3);
  else zapas = 0;
  umiej = Math.max(5, Math.min(92, umiej));
  const pozS = wybierzWazone(POZ_WAGI[poz], (x) => x[1])[0];
  const atrybuty = generujAtrybuty(poz, umiej, wiek);
  umiej = overall(poz, atrybuty); // OVERALL z atrybutów (≈ dotychczasowa siła)
  // Narodowość: obcokrajowcy od Klasy B po Ekstraklasę (im wyżej, tym częściej). Brak kraju = Polak.
  const szansaObcy = [0.45, 0.33, 0.3, 0.18, 0.1, 0.06, 0.04, 0.03, 0.03][Math.min(poziom - 1, 8)] ?? 0.03;
  let imie: string, nazwisko: string, kraj: string | undefined;
  if (szansa(szansaObcy)) {
    // #183 kluby przygraniczne: w niższych ligach obcokrajowcy to najczęściej sąsiedzi zza granicy (dojazd do pracy, rodziny)
    const sasiad: Record<string, string> = { ...Object.fromEntries(WOJ_GEN.filter((w) => w.sasiad).map((w) => [w.woj, w.sasiad as string])), dolnośląskie: "Czechy", opolskie: "Czechy", śląskie: "Czechy", małopolskie: "Słowacja", lubuskie: "Niemcy", zachodniopomorskie: "Niemcy", podlaskie: "Litwa", "warmińsko-mazurskie": "Litwa" };
    const ks = poziom >= 5 ? sasiad[zpnSciezki(s.sciezka).woj ?? ""] : undefined;
    const nz = ks && szansa(0.45) ? NARODOWOSCI.find((x) => x.kraj === ks) : undefined;
    const n = nz ?? losujNarodowosc(los);
    kraj = n.kraj; imie = wybierz(n.imiona); nazwisko = wybierz(n.nazwiska);
    // nowy (generowany) zawodnik na każdym szczeblu nie może być imiennikiem prawdziwej osoby z danych gry (np. „Nicolás Giménez”);
    // prawdziwych zawodników wołający nadpisują imieniem i nazwiskiem z danych i flagą realny
    ({ imie, nazwisko } = bezImiennika(imie, nazwisko, () => wybierz(n.imiona), () => wybierz(n.nazwiska)));
  } else {
    imie = wybierz(IMIONA); nazwisko = nazwiskoRegionalne(s.sciezka);
    // na każdym szczeblu (juniorzy z akademii, wolni, regeneracja kadr): nikt generowany nie nosi imienia i nazwiska prawdziwej
    // osoby z danych gry — inne imię, to samo regionalne nazwisko (od połowy prób także inne nazwisko)
    ({ imie, nazwisko } = bezImiennika(imie, nazwisko, () => wybierz(IMIONA), () => nazwiskoRegionalne(s.sciezka)));
  }
  const z: Zawodnik = {
    id: noweId(s, "z"),
    imie,
    nazwisko,
    poz,
    pozS,
    atrybuty,
    ...(kraj ? { kraj } : {}),
    wiek,
    umiej,
    potencjal: Math.min(93, umiej + zapas),
    kondycja: 100,
    forma: 0,
    pensja: 0,
    klubId: null,
    kontuzja: 0,
    podatnosc: Math.round((0.85 + los(0, 0.45) + (szansa(0.1) ? los(0.2, 0.45) : 0)) * 100) / 100, // większość ~1.0; ~10% to „szklani" (podatni)
    urazy: 0,
    gole: 0,
    asysty: 0,
    czysteKonta: 0,
    mecze: 0,
    kontraktTyp: kontraktTyp(poziom),
    kontraktDo: s.sezon + dlugoscKontraktu(poziom, opcje.mlody, wiek), // SIL-028: korekta wiekowa (umowa trwająca — rok końca losowy)
    kartki: 0,
    zawieszenie: 0,
    morale: Math.round(los(55, 80)),
    prosiOTransfer: false,
    noga: losujNoge(poz),
    numer: 0, // nadawany per klub przy tworzeniu kadry
    kariera: [],
  };
  z.cechy = losujCechy(poz, wiek, z.umiej, z.potencjal, atrybuty.prz);
  z.pensja = pensjaDla(z.umiej, poziom, s);
  // Klauzula odstępnego (rynekTransferowy/wycena): rzadka — głównie Ekstraklasa, sporadycznie I/II liga; 2–3,5× realnej kwoty transferu.
  { const kl = klauzulaOdstepnego(s, z, poziom, Math.random(), Math.random()); if (kl) z.klauzula = kl; }
  if (maAgenta(poziom)) z.agent = losujAgenta(poziom, zpnSciezki(s.sciezka).woj);
  z.dna = noweDna(); // unikalny wygląd i ruch (twarz, mimika, postura, chód) — każda nowa osoba inna
  s.zawodnicy[z.id] = z;
  return z;
}

/** Losuje 0–3 cechy specjalne zawodnika wg pozycji, wieku i atrybutów. */
function losujCechy(poz: Pozycja, wiek: number, umiej: number, potencjal: number, prz: number): Cecha[] {
  const c: Cecha[] = [];
  if ((poz === "NAP" || poz === "POM") && szansa(0.14)) c.push("snajper");
  if (szansa(0.10)) c.push("egzekutor");
  if (prz >= 80 || (prz >= 68 && szansa(0.5))) c.push("lider");
  if (wiek <= 21 && potencjal - umiej >= 12 && szansa(0.5)) c.push("talent");
  if ((poz === "OBR" || poz === "BR") && szansa(0.12)) c.push("mur");
  if (szansa(0.10)) c.push("szybki");
  if (wiek >= 32 && szansa(0.4)) c.push("weteran");
  // Behawioralne — niezależny rzut (wpływają na mecz/kontuzje/formę/transfery).
  const beh: Cecha[] = [];
  if (szansa(0.13)) beh.push("nerwowy");
  if (szansa(0.08)) beh.push("kontuzjogenny");
  if (prz >= 72 ? szansa(0.14) : szansa(0.07)) beh.push("bigmecz");       // mocniejsza głowa → częściej „na wielkie mecze"
  if (prz >= 68 ? szansa(0.16) : szansa(0.08)) beh.push("profesjonalista");
  if (szansa(0.18)) beh.push("lojalny");
  else if (szansa(0.14)) beh.push("niespokojny");                          // wykluczające się z lojalnym
  // max 3 „umiejętnościowe" + max 2 behawioralne
  const umiejC = [...new Set(c)].slice(0, 3);
  const behC = [...new Set(beh)].slice(0, 2);
  return [...new Set([...umiejC, ...behC])];
}

// Pojemność stadionu wg poziomu (min, max). Indeks 0 = Ekstraklasa.
const POJEMNOSC: [number, number][] = [
  [12000, 42000], [4000, 16000], [2500, 9000], [1200, 5000], [700, 3000], [400, 1800], [250, 1200], [150, 800], [100, 600],
];
const STADION_PRZYM = ["Miejski", "Sportowy", "Ludowy", "im. Sportowców"];

/** „Stadion Miejski w Strzyżowie” — miejscownik pewny albo null (nigdy „w Strzyżów”; ó→o: Lubaczów → w Lubaczowie). */
export function nazwaStadionuMiejskiego(miasto: string): string | null {
  const ms = miastoMs(miasto)?.replace(/ówie$/, "owie");
  return ms ? `Stadion Miejski ${/^[WwFf][^aeiouyąęó]/.test(ms) ? "we" : "w"} ${ms}` : null;
}

/** Generuje nazwę i pojemność stadionu (realistycznie wg poziomu i renomy). Edytowalne w grze. */
export function generujStadion(miasto: string, poziom: number, renoma: number): { stadion: string; pojemnosc: number } {
  const [a, b] = POJEMNOSC[Math.min(poziom, POJEMNOSC.length) - 1];
  const pojemnosc = Math.round((a + (b - a) * renoma * los(0.7, 1.1)) / 50) * 50;
  const miejski = nazwaStadionuMiejskiego(miasto);
  const stadion = szansa(0.5) && miejski ? miejski : `Stadion ${wybierz(STADION_PRZYM)}`;
  return { stadion, pojemnosc: Math.max(a, Math.min(b, pojemnosc)) };
}

/** Lepsza noga — realistyczny rozkład (prawa ~68%, lewa ~24%, obie ~8%). */
export function losujNoge(poz: Pozycja): "prawa" | "lewa" | "obie" {
  const r = Math.random();
  if (r < 0.08) return "obie";
  return r < 0.32 ? "lewa" : "prawa";
}

const POLSKIE_KLUBY_RDZEN = ["Orzeł", "Sokół", "Victoria", "Pogoń", "Start", "Unia", "Naprzód", "Polonia", "Piast", "Wisła"];

// Agenci piłkarscy (fikcyjni) — duża pula generowana profesjonalnie: indywidualni + agencje.
// Pula powstaje raz na uruchomienie; jeden agent prowadzi wielu klientów (jak w realu).
const AGENCJA_PRZED = ["Elite", "Apex", "Vertex", "Prime", "First Touch", "Pro", "Global", "Star", "Vision", "United",
  "Core", "Summit", "Atlas", "Legacy", "Premier", "Next Level", "Top", "Match", "Goal", "Pivot", "Icon", "Orbit", "Vantage", "Catalyst"];
const AGENCJA_PO = ["Sports", "Football", "Management", "Sports Group", "Agency", "Sports Management", "Football Agency",
  "Pro Management", "Talent", "Sports Agency", "Partners", "Group"];

const PULA_AGENTOW: string[] = (() => {
  const set = new Set<string>();
  let prob = 0;
  while (set.size < 150 && prob < 4000) { set.add(`${wybierz(IMIONA)} ${wybierz(NAZWISKA)}`); prob++; }
  for (let i = 0; i < 50; i++) set.add(`${wybierz(AGENCJA_PRZED)} ${wybierz(AGENCJA_PO)}`);
  return [...set];
})();

export const LICZBA_AGENTOW = PULA_AGENTOW.length;
/** Losowy agent zawodnika — wyłącznie WYMYŚLONY (generatorRynku/agenci.ts): szczebel centralny — ogólnopolskie agencje
 *  (mała pula, wielu klientów), niżej — agenci regionalni wg województwa. Stara pula PULA_AGENTOW zostaje dla zgodności. */
export function losujAgenta(poziom?: number, woj?: string): string {
  return nowyAgent(poziom, woj);
}

/** Czy zawodnik na danym poziomie ma agenta (profesjonaliści zawsze, półprof. czasem, amatorzy rzadko). */
export function maAgenta(poziom: number): boolean {
  return poziom <= 3 ? true : poziom <= 6 ? szansa(0.5) : szansa(0.08);
}

/** Gole w jednym sezonie wg pozycji i liczby meczów (amatorsko). */
function goleNaSezon(poz: Pozycja, mecze: number): number {
  if (poz === "BR") return 0;
  const wsp = poz === "NAP" ? los(0.28, 0.6) : poz === "POM" ? los(0.1, 0.32) : los(0.02, 0.12);
  return Math.round(mecze * wsp);
}

/** Dzieli `lat` sezonów na `ile` etapów, każdy ≥1. */
function podzielLata(lat: number, ile: number): number[] {
  const parts = Array(ile).fill(1);
  for (let i = ile; i < lat; i++) parts[losInt(0, ile - 1)]++;
  return parts;
}

/** Generuje wiarygodną historię kariery z meczami i golami (realne staty amatorów nie istnieją). */
/** Prawdziwa kariera seniorska realnego zawodnika (src/data/karieryRealne.ts — scripts/kariery/pobieranie/buduj.py).
 *  Klucz: „Imię Nazwisko|DD.MM.RRRR”. Ostatni etap = obecny klub (do: null); sezon startowy gry liczy się na żywo.
 *  Brak danych → undefined. Kariera przechodzi przez reguły spójności (generatorKarier/sciezka.ts). */
export function karieraRealna(s: StanGry, imie: string, nazwisko: string, dataUr: string | undefined, aktualnyKlub: string): WpisKariery[] | undefined {
  return karieraZDanych(s.sezon, imie, nazwisko, dataUr, aktualnyKlub);
}

/** Prawdziwe występy w reprezentacjach (seniorskiej i młodzieżowych; debiut, turnieje) — z tej samej bazy co kariera. */
export function kadryRealne(z: Zawodnik, imie: string, nazw: string, dataUr: string | undefined): void {
  const kopia = { ...z, imie, nazwisko: nazw, dataUr } as Zawodnik;
  if (kadryZDanych(kopia)) { z.kadry = kopia.kadry; if (kopia.kadraStat) z.kadraStat = kopia.kadraStat; }
}

/** Wersja bazy prawdziwych karier — po aktualizacji danych stare zapisy dostają poprawione historie przy wczytaniu. */
/** Wersja bazy karier realnych (funkcja: dane wczytują się poza paczką startową). */
export const karieryWersja = (): number => wersjaKarierRealnych();
/** Stare zapisy: prawdziwi zawodnicy (Ekstraklasa → II liga) dostają prawdziwą historię klubów i reprezentacji sprzed startu
 *  kariery gracza (zamiast wygenerowanej/błędnej); etapy i mecze kadry rozegrane już w grze zostają (bez podwójnego liczenia). */
export function odswiezKarieryRealne(s: StanGry): void {
  if (s.karieryWersja === karieryWersja()) return;
  const start = Math.min(s.sezon, ...(s.historia ?? []).map((h) => h.sezon));
  const wersjaZapisu = s.karieryWersja; // undefined = zapis sprzed karier realnych (zbudowany na dawnej bazie)
  const stareKadry = KADRY_REALNE as unknown as Record<string, { druzyna: string; mecze: number; gole?: number }[]>;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z.realny || !z.dataUr) continue;
    const pocz = karieraRealna({ sezon: start } as StanGry, z.imie, z.nazwisko, z.dataUr, "");
    if (pocz) {
      const wGrze = (z.kariera ?? []).filter((w) => w.od > start);       // transfery wykonane już w grze
      const spinajacy = (z.kariera ?? []).find((w) => w.od <= start && (w.do === null || w.do > start)); // etap trwający od startu gry
      const otw = pocz.filter((w) => w.do === null);
      for (const o of otw) { // dorobek z gry w etapie trwającym od startu (stary zapis liczył go w tym etapie)
        if (spinajacy && spinajacy.klub === o.klub) {
          const stary = (dorobekZGry(z, spinajacy));
          o.mecze += stary.mecze; o.gole += stary.gole; if (stary.sez) o.sez = stary.sez;
          if (spinajacy.do !== null) o.do = spinajacy.do;
        } else if (wGrze.length) o.do = wGrze[0].od;
      }
      z.kariera = naprawKariere([...pocz, ...wGrze], { sezon: s.sezon, rokUr: Number(z.dataUr.slice(-4)) || undefined, obecnyKlub: z.klubId ? s.kluby[z.klubId]?.nazwa ?? "" : "", macierzysty: z.macierzysty ? s.kluby[z.macierzysty]?.nazwa : undefined });
    }
    // reprezentacje: prawdziwe dane + dorobek dopisany w grze (różnica względem dawnej bazy)
    const wGrzeK = new Map<string, { mecze: number; gole: number; od?: number }>();
    const dawne = stareKadry[`${z.imie} ${z.nazwisko}|${z.dataUr}`] ?? [];
    const noweK = (karieraRealnaDane(z.imie, z.nazwisko, z.dataUr)?.n ?? []).map(kadraDoWpisu);
    for (const k of z.kadry ?? []) {
      let d: { mecze: number; gole?: number } | undefined = dawne.find((x) => x.druzyna === k.druzyna);
      // 2.1.22 (wzór B1): zapis z wersją karier (podbicie wersji danych) był zbudowany na danych nowszych niż dawna baza —
      // bazą jest większa z dawnej bazy i bieżących danych (nigdy podwójne liczenie; najwyżej nowe prawdziwe mecze
      // pochłaniają tyle samo meczów z gry). Drużyna bez bazy — dorobek z gry tylko we wpisie założonym w grze (od ≥ start).
      const n = noweK.find((x) => x.druzyna === k.druzyna);
      if (wersjaZapisu != null && n && (!d || n.mecze > d.mecze)) d = n;
      if (!d && !((k.od ?? 0) >= start)) d = { mecze: k.mecze, gole: k.gole };
      const m = k.mecze - (d?.mecze ?? 0), g = k.gole - (d?.gole ?? 0);
      if (m > 0) wGrzeK.set(k.druzyna, { mecze: m, gole: Math.max(0, g), od: k.od });
    }
    kadryZDanych(z, wGrzeK);
  }
  s.karieryWersja = karieryWersja();
}
/** Dorobek z gry zapisany w etapie trwającym od startu (stary zapis: liczby ze starej bazy + sezony z gry). */
function dorobekZGry(z: Zawodnik, w: WpisKariery): { mecze: number; gole: number; sez?: WpisKariery["sez"] } {
  if (w.sez?.length) return { mecze: w.sez.reduce((a, x) => a + x[1], 0), gole: w.sez.reduce((a, x) => a + x[2], 0), sez: w.sez };
  const st = (KARIERY_STARE_DANE.dane() as unknown as Record<string, { klub: string; od: number; mecze?: number; gole?: number }[]>)[`${z.imie} ${z.nazwisko}|${z.dataUr ?? ""}`];
  const bazowy = st?.find((x) => x.klub === w.klub && x.od === w.od);
  if (!bazowy) return { mecze: 0, gole: 0 }; // B1 (2.1.20): etap sprzed startu gry bez wpisu w dawnej bazie — cały dorobek to prawdziwe dane, nie gra
  return { mecze: Math.max(0, w.mecze - (bazowy?.mecze ?? 0)), gole: Math.max(0, w.gole - (bazowy?.gole ?? 0)) };
}

/** Strażnik ścieżek klubowych (koniec i start sezonu): zawodnik dołożony do kadry w trakcie gry bez historii dostaje
 *  wygenerowaną (jak na starcie), a każda kariera niezgodna z regułami jest naprawiana (generatorKarier/sciezka.ts). */
export function straznikKarier(s: StanGry, pelny = true): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy)) { // po klubId (nie po listach kadr — zawodnik może być w drodze między listami)
    const k = z?.klubId ? s.kluby[z.klubId] : undefined;
    if (!z || !k) continue;
    if (!z.kariera?.length) { z.kariera = generujKariere(s, z, k.nazwa); n++; continue; }
    // tryb tygodniowy (szybki): tylko brak otwartego etapu w obecnym klubie — pełne reguły sprawdza tryb sezonowy
    if (!pelny && !z.kariera.some((w) => w.do === null && (w.klub === k.nazwa || tenSamKlub(w.klub, k.nazwa)))) { z.kariera = naprawKariere(z.kariera, kontekstZawodnika(s, z)); n++; }
  }
  return n + (pelny ? uporzadkujKariery(s) : 0);
}

export function generujKariere(s: StanGry, z: Zawodnik, aktualnyKlub: string): WpisKariery[] {
  const sezon = s.sezon;
  const lat = Math.max(0, z.wiek - losInt(16, 18)); // ile sezonów w seniorskiej piłce
  if (lat === 0) return [{ klub: aktualnyKlub, od: sezon, do: null, mecze: 0, gole: 0 }];
  const maxPrev = z.wiek <= 20 ? 1 : z.wiek <= 24 ? 2 : z.wiek <= 29 ? 3 : 4;
  const ilePrev = Math.max(0, Math.min(maxPrev, losInt(0, maxPrev), lat - 1)); // zostaw ≥1 sezon na obecny klub
  const stints = ilePrev + 1;
  const spany = podzielLata(lat, stints);
  const wpisy: WpisKariery[] = [];
  const uzyteKluby = new Set<string>([aktualnyKlub]);
  let rok = sezon - lat;
  for (let i = 0; i < stints; i++) {
    const biezacy = i === stints - 1;
    const span = spany[i];
    const od = rok;
    rok += span;
    let klubNazwa = aktualnyKlub;
    if (!biezacy) {
      const reg = klubDoKariery(s, z, aktualnyKlub, uzyteKluby, i, stints); // prawdziwy klub z regionu (generatorKarier)
      if (reg) klubNazwa = reg;
      else do { klubNazwa = `${wybierz(POLSKIE_KLUBY_RDZEN)} ${wybierz(MIEJSCOWOSCI)}`; } while (uzyteKluby.has(klubNazwa));
      uzyteKluby.add(klubNazwa);
    }
    const sezonyDoNaliczenia = biezacy ? span - 1 : span; // bieżący sezon obecnego klubu liczony na żywo
    let mecze = 0, gole = 0;
    for (let n = 0; n < sezonyDoNaliczenia; n++) { const m = losInt(14, 28); mecze += m; gole += goleNaSezon(z.poz, m); }
    wpisy.push({ klub: klubNazwa, od, do: biezacy ? null : rok, mecze, gole });
  }
  // reguły spójności (generatorKarier/sciezka.ts): rosnąco, bez nakładania, rezerwy w ramach klubu, jeden otwarty etap
  return naprawKariere(wpisy, { sezon, rokUr: sezon - z.wiek, obecnyKlub: aktualnyKlub });
}

/** Wpis obecnego klubu (otwarty etap) albo undefined. */
export function wpisKarieryOtwarty(z: Zawodnik): WpisKariery | undefined {
  // otwarte wypożyczenie ma pierwszeństwo; etap nie musi być ostatni (prawdziwe dane: wypożyczenia zagnieżdżone)
  const k = z.kariera ?? [];
  for (let i = k.length - 1; i >= 0; i--) if (k[i].do === null && k[i].wypozyczenie) return k[i];
  for (let i = k.length - 1; i >= 0; i--) if (k[i].do === null) return k[i];
  return undefined;
}

/** Dolicza statystyki sezonu do obecnego etapu kariery. `klubGry` — klub, w którym zagrał: zespół rezerw w etapie
 *  pierwszego zespołu → mecze idą do `rez` (sciezka.ts, R5). */
export function naliczSezonDoKariery(z: Zawodnik, sezon?: number, klubGry?: string) {
  const o = wpisKarieryOtwarty(z);
  if (!o) return;
  // Własny zespół (z.mecze/z.gole) i inny zespół klubu (z.meczeRezerwy/z.goleRezerwy — powołania I↔II, engine/mecz.ts → zaliczWystep).
  // Rubryka „rez” = mecze w zespole rezerw; etap pierwszego zespołu dostaje mecze w pierwszym zespole (R5, sciezka.ts).
  const gra = klubGry && tenSamKlub(klubGry, o.klub) ? klubGry : o.klub;
  const rezEtap = toRezerwy(o.klub); // etap nazwany zespołem rezerw — wszystko w jednym etapie
  const wlasneWRez = !rezEtap && toRezerwy(gra), inneWRez = !rezEtap && !toRezerwy(gra);
  const mR = z.meczeRezerwy ?? 0, gR = z.goleRezerwy ?? 0;
  const m = (wlasneWRez ? 0 : z.mecze) + (inneWRez ? 0 : mR), g = (wlasneWRez ? 0 : z.gole) + (inneWRez ? 0 : gR);
  const rm = (wlasneWRez ? z.mecze : 0) + (inneWRez ? mR : 0), rg = (wlasneWRez ? z.gole : 0) + (inneWRez ? gR : 0);
  o.mecze += m; o.gole += g;
  if (g > Math.max(3, m * 3)) o.czesciowe = true; // zabezpieczenie R7 (hat-trick+ w 1 meczu przed transferem) — przy spójnych statystykach praktycznie nie występuje
  if (rm || rg) o.rez = { mecze: (o.rez?.mecze ?? 0) + rm, gole: (o.rez?.gole ?? 0) + rg };
  if (z.poz === "BR" && z.czysteKonta && !wlasneWRez) o.ck = (o.ck ?? 0) + z.czysteKonta;
  // sezon rozegrany w grze (profil: rozwinięcie etapu) — raz na sezon, bez pustych wpisów
  if (sezon !== undefined && (m || g) && !(o.sez ?? []).some((x) => x[0] === sezon)) {
    (o.sez ??= []).push([sezon, m, g, ...(z.poz === "BR" ? [wlasneWRez ? 0 : z.czysteKonta ?? 0] : [])] as [number, number, number, number?]);
  }
}

/** Zawodnik przechodzi do klubu: zamyka poprzedni etap (z doliczeniem sezonu) i otwiera nowy. */
export function przejscieDoKlubu(s: StanGry, z: Zawodnik, klubNazwa: string) {
  const o = wpisKarieryOtwarty(z);
  const wlasc = z.macierzysty ? s.kluby[z.macierzysty]?.nazwa : undefined;
  // etap wypożyczenia (profil: „wypożyczenie z …”); do własnych rezerw to nie wypożyczenie (generatorKarier/sciezka.ts, R5)
  const naWyp = !!z.macierzysty && !!z.klubId && z.macierzysty !== z.klubId && s.kluby[z.klubId]?.nazwa === klubNazwa && !(wlasc && tenSamKlub(wlasc, klubNazwa));
  if (o?.klub === klubNazwa && (!o.wypozyczenie || naWyp)) return; // już tu jest
  const wyzeruj = () => { z.mecze = 0; z.gole = 0; z.asysty = 0; z.czysteKonta = 0; z.meczeRezerwy = 0; z.goleRezerwy = 0; };
  const numer = () => { const kl = z.klubId ? s.kluby[z.klubId] : undefined; if (kl && kl.nazwa === klubNazwa) nadajNumerNowemu(s, kl, z); };
  const wlOtw = z.kariera.find((w) => w.do === null && !w.wypozyczenie);
  if (o?.wypozyczenie && !naWyp && wlOtw && tenSamKlub(wlOtw.klub, klubNazwa)) {
    // powrót z wypożyczenia: wypożyczenie się zamyka, etap klubu-właściciela trwa dalej (bez nowego etapu)
    naliczSezonDoKariery(z, s.sezon); o.do = Math.max(o.od, s.sezon); wyzeruj(); z.zgranie = 30;
    numer();
    return;
  }
  if (o && !o.wypozyczenie && !naWyp && tenSamKlub(o.klub, klubNazwa)) {
    // pierwszy zespół ↔ rezerwy tego samego klubu: ten sam etap (sciezka.ts, R5) — dotychczasowy dorobek do właściwej rubryki
    naliczSezonDoKariery(z, s.sezon, toRezerwy(klubNazwa) ? undefined : toRezerwy(o.klub) ? undefined : `${o.klub} II`);
    if (toRezerwy(o.klub) && !toRezerwy(klubNazwa)) { o.rez = { mecze: (o.rez?.mecze ?? 0) + o.mecze, gole: (o.rez?.gole ?? 0) + o.gole }; o.mecze = 0; o.gole = 0; delete o.ck; o.klub = klubNazwa; }
    wyzeruj();
    numer();
    return;
  }
  { // engine/koszulkaTransferu: ciekawostka „powrót” (do klubu, w którym już grał) — Twój klub albo szczebel centralny
    const p = ciekawostkaPowrotu(s, z, klubNazwa); const cel = z.klubId ? s.kluby[z.klubId] : undefined;
    if (p && cel && cel.nazwa === klubNazwa && (cel.id === s.mojKlub || z.macierzysty === s.mojKlub || cel.poziom <= 2)) wiadomoscKoszulki(s, p);
  }
  if (o) {
    naliczSezonDoKariery(z, s.sezon);
    if (!naWyp || o.wypozyczenie) o.do = Math.max(o.od, s.sezon); // na wypożyczenie: etap właściciela trwa
  }
  // nowy etap własny zamyka wszystkie otwarte (także etap właściciela po wykupie/transferze z wypożyczenia);
  // nowe wypożyczenie zamyka tylko inne wypożyczenia — etap właściciela trwa
  for (const w of z.kariera) if (w.do === null && (!naWyp || w.wypozyczenie)) w.do = Math.max(w.od, s.sezon);
  wyzeruj(); // sezonowa tabelka startuje w nowym klubie (także występy w innych zespołach — już doliczone do etapu)
  z.zgranie = 30; // nowy w zespole — chemia z drużyną niska, odbuduje się z meczami (C3)
  z.kariera = [...z.kariera, { klub: klubNazwa, od: s.sezon, do: null, mecze: 0, gole: 0, ...(naWyp ? { wypozyczenie: true, ...(wlasc ? { z: wlasc } : {}) } : {}) }];
  // Numer na koszulce w nowym klubie: zachowuje dotychczasowy, jeśli wolny; inaczej typowy dla pozycji (nadawany zawsze, od razu).
  // SIL-038: nazwy klubów nie są unikalne — najpierw klub, do którego zawodnik już należy (klubId), po nazwie tylko awaryjnie
  const wg = z.klubId ? s.kluby[z.klubId] : undefined;
  const klub = wg && wg.nazwa === klubNazwa ? wg : Object.values(s.kluby).find((k) => k.nazwa === klubNazwa && !k.pozaPiramida && !k.pozaLiga) ?? Object.values(s.kluby).find((k) => k.nazwa === klubNazwa);
  if (klub) nadajNumerNowemu(s, klub, z);
}

// każdy ruch zapisany w rejestrze transferów ma etap w ścieżce klubowej (gdy zawodnik jest już w klubie docelowym)
ustawHakKariery((s, z, doK) => { if (z.klubId && s.kluby[z.klubId]?.nazwa === doK) przejscieDoKlubu(s, z, doK); });

/** Numery preferowane wg pozycji (polska tradycja: 1 bramkarz, 2–5 obrońcy, 6/8/10 pomoc, 7/11 skrzydła, 9 napastnik). */
const NUMERY_POZ: Record<string, number[]> = {
  BR: [1, 12, 22, 33, 30, 99, 23], OBR: [2, 3, 4, 5, 13, 15, 16, 24, 25, 26, 28, 32], POM: [6, 8, 10, 14, 17, 18, 20, 21, 27, 7, 11], NAP: [9, 11, 7, 19, 29, 77, 99, 90],
};
/** Wolny numer dla zawodnika dołączającego do klubu (bez kolizji z kolegami i numerami zastrzeżonymi). */
export function nadajNumerNowemu(s: StanGry, klub: Klub, z: Zawodnik) {
  // engine/koszulkaTransferu: powrót → dawny numer z tego klubu; zajęty/zastrzeżony → wariant (9 → 99/19); amatorzy — komplet 1–22;
  // SIL-068: ostatecznie także „1” dla zawodnika z pola; gdy wszystko zajęte — brak numeru (0) zamiast duplikatu 99
  const w = wybierzNumer(s, klub, z, NUMERY_POZ[z.poz] ?? []);
  const nowyKlub = z.koszulka?.wybor?.klubId !== klub.id;
  z.numer = w.numer;
  zapamietajNumer(s, z, klub, nowyKlub || w.powod !== "zachowal" ? w : undefined);
  const tekst = z.koszulka?.wybor?.klubId === klub.id && z.koszulka.wybor.sezon === s.sezon ? z.koszulka.wybor.tekst : undefined;
  if (tekst && klub.id === s.mojKlub && (nowyKlub || w.powod !== "zachowal")) wiadomoscKoszulki(s, tekst);
}
/** Strażnik numerów: każdy zawodnik kadry ma numer 1–99, bez duplikatów i bez numerów zastrzeżonych (pierwszeństwo
 *  ma numer nadany wcześniej — ręcznie albo przy transferze; brakujące i zdublowane dostają wolny numer wg pozycji). */
export function uzupelnijNumery(s: StanGry, klub: Klub): number {
  const zastrz = new Set(klub.numeryZastrzezone ?? []);
  const uzyte = new Set<number>(); const doNadania: Zawodnik[] = [];
  for (const id of klub.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const n = z.numer;
    if (Number.isInteger(n) && n >= 1 && n <= 99 && !uzyte.has(n) && !zastrz.has(n)) uzyte.add(n); else doNadania.push(z);
  }
  for (const z of doNadania) { z.numer = 0; nadajNumerNowemu(s, klub, z); }
  return doNadania.length;
}
/** Zmiana numeru zawodnika w kadrze. Gdy numer zajęty — zamiana z kolegą (`zamien`) albo błąd. Zastrzeżone numery niedostępne. */
export function zmienNumer(s: StanGry, zId: string, numer: number, zamien = true): string | null {
  const z = s.zawodnicy[zId]; if (!z || !z.klubId) return "Brak zawodnika.";
  const klub = s.kluby[z.klubId];
  if (!Number.isInteger(numer) || numer < 1 || numer > 99) return "Numer musi być od 1 do 99.";
  if ((klub.numeryZastrzezone ?? []).includes(numer)) return `Numer ${numer} jest zastrzeżony w klubie.`;
  const inny = klub.zawodnicy.map((id) => s.zawodnicy[id]).find((x) => x && x.id !== z.id && x.numer === numer);
  if (inny) { if (!zamien) return `Numer ${numer} nosi ${imieINazwisko(inny)}.`; inny.numer = z.numer; }
  z.numer = numer;
  return null;
}

/** Nadaje numery na koszulki całej kadrze klubu (bramkarze 1/12/22, reszta 2–33). */
export function nadajNumery(s: StanGry, klub: Klub) {
  // nowo złożona kadra (kluby pucharowe spoza lig, nowe kluby, uzupełnienia): każdy bez historii dostaje ścieżkę klubową
  for (const id of klub.zawodnicy) { const z = s.zawodnicy[id]; if (z && z.klubId === klub.id && !z.kariera?.length) z.kariera = generujKariere(s, z, klub.nazwa); }
  const uzyte = new Set<number>(klub.numeryZastrzezone ?? []); // numery zastrzeżone po legendach pomijamy
  // Oryginalne numery realnych zawodników (z danymi urodzenia) zostają — rezerwujemy je najpierw.
  const zachowaj = new Set<string>();
  for (const id of klub.zawodnicy) {
    const z = s.zawodnicy[id];
    if (z.realny && z.numer > 0 && !uzyte.has(z.numer)) { uzyte.add(z.numer); zachowaj.add(id); }
  }
  const wolny = (od: number) => { let n = od; while (uzyte.has(n)) n++; uzyte.add(n); return n; };
  const brNumery = [1, 12, 22, 30];
  let bi = 0;
  for (const id of klub.zawodnicy) {
    if (zachowaj.has(id)) continue;
    const z = s.zawodnicy[id];
    z.numer = z.poz === "BR" ? wolny(brNumery[bi++] ?? 30) : wolny(2);
  }
}

/** Rodzaj kontraktu wg szczebla (PZPN): zawodowy — Ekstraklasa/I/II liga (1–3),
 *  półprofesjonalny — III/IV liga (4–5), amatorski — V liga i niżej (6+). */
export function kontraktTyp(poziom: number): "zawodowy" | "polprofesjonalny" | "amator" {
  return poziom <= 3 ? "zawodowy" : poziom <= 5 ? "polprofesjonalny" : "amator";
}

export function dlugoscKontraktu(poziom: number, mlody?: boolean, wiek?: number): number {
  let d: number;
  if (mlody) d = poziom <= 3 ? losInt(2, 3) : 2; // juniorzy dłużej
  else if (poziom <= 3) d = losInt(1, 4); // zawodowcy 1–4 sezony
  else if (poziom <= 6) d = losInt(1, 3); // półprofesjonalni 1–3
  else d = losInt(1, 2); // amatorzy krótko (sezon–dwa)
  // Realizm wieku: weterani dostają krótkie umowy, młodzi dłuższe.
  if (wiek != null) {
    if (wiek >= 33) d = 1;
    else if (wiek >= 30) d = Math.min(d, 2);
    else if (wiek <= 21) d = Math.min(poziom <= 3 ? 5 : 4, d + 1);
    if (wiek < 18) d = Math.min(d, 3); // FIFA RSTP art. 18 ust. 2: niepełnoletni maks. 3 lata
  }
  return Math.min(d, 5); // maks. 5 lat

}

/** SIL-005: rok-sezon OSTATNIEJ kampanii nowej umowy na `lata` sezonów (pole `kontraktDo`).
 *  Podpis latem / przed 1. kolejką — bieżący sezon jest pierwszym (np. 1 rok → do 30.06 najbliższego).
 *  Podpis po ostatniej kolejce (przed startem nowego sezonu) — umowa liczy się od nowego sezonu.
 *  Podpis w trakcie sezonu — reszta bieżącej rundy + `lata`, ale łącznie nie dłużej niż limit FIFA
 *  (RSTP art. 18 ust. 2: maks. 5 lat, niepełnoletni maks. 3). */
export function koniecUmowy(s: { sezon: number; kolejka?: number; koniecSezonu?: boolean }, lata: number, wiek?: number): number {
  const max = wiek != null && wiek < 18 ? 3 : 5;
  const L = Math.max(1, Math.min(max, Math.round(lata)));
  if (s.koniecSezonu) return s.sezon + L;
  if (!s.kolejka) return s.sezon + L - 1;
  return s.sezon + Math.min(L, max - 1);
}

export const NAZWA_KONTRAKTU: Record<string, string> = {
  zawodowy: "zawodowy",
  polprofesjonalny: "półprofesjonalny",
  amator: "amatorski",
};

// ——— Konkretna data końca umowy ———
// Sezon jesień–wiosna kończy się 30 czerwca. Pole `kontraktDo` to rok-sezon ostatniej kampanii umowy
// (np. 2027 = sezon 2027/28), więc umowa realnie wygasa 30 czerwca następnego roku kalendarzowego.
export function rokKoncaKontraktu(kontraktDo: number): number { return kontraktDo + 1; }
/** Konkretna data końca umowy, np. „30 czerwca 2028”. */
export function dataKontraktu(kontraktDo: number): string { return `30 czerwca ${kontraktDo + 1}`; }
/** Pełny opis umowy: typ + konkretna data, np. „zawodowy · do 30 czerwca 2028”. */
export function opisKontraktu(z: { kontraktTyp: KontraktTyp; kontraktDo: number }): string {
  return `${NAZWA_KONTRAKTU[z.kontraktTyp]} · do ${dataKontraktu(z.kontraktDo)}`;
}

// Skład kadry: 2 BR, 6 OBR, 6 POM, 4 NAP = 18
export const KADRA: Pozycja[] = ["BR", "BR", "OBR", "OBR", "OBR", "OBR", "OBR", "OBR", "POM", "POM", "POM", "POM", "POM", "POM", "NAP", "NAP", "NAP", "NAP"];

function nazwaWylosowana(zajete: Set<string>): { nazwa: string; skrot: string; miasto: string } {
  // Najpierw nieużyte miejscowości, potem ta sama miejscowość z innym klubem (np. drugi klub we wsi).
  for (let i = 0; i < 400; i++) {
    const miasto = wybierz(MIEJSCOWOSCI);
    const nazwa = `${wybierz(PRZEDROSTKI)} ${wybierz(MIANA)} ${miasto}`;
    if (i < 200 ? zajete.has(miasto) : zajete.has(nazwa)) continue;
    zajete.add(miasto);
    zajete.add(nazwa);
    return { nazwa, skrot: miasto.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g, "").slice(0, 3).toUpperCase(), miasto };
  }
  const miasto = wybierz(MIEJSCOWOSCI);
  return { nazwa: `LKS ${miasto} ${zajete.size}`, skrot: "LKS", miasto };
}

export const PAUZA = "PAUZA";

export function terminarz(kluby: string[]): [string, string][][] {
  // Metoda kołowa: każdy z każdym, mecz i rewanż. Nieparzysta liczba drużyn → co kolejkę ktoś pauzuje.
  const t = tasuj(kluby.length % 2 ? [...kluby, PAUZA] : kluby);
  const n = t.length;
  const runda: [string, string][][] = [];
  const lista = [...t];
  for (let r = 0; r < n - 1; r++) {
    const pary: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = lista[i];
      const b = lista[n - 1 - i];
      pary.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    runda.push(pary);
    lista.splice(1, 0, lista.pop()!);
  }
  const rewanze = runda.map((pary) => pary.map(([a, b]) => [b, a] as [string, string]));
  return [...runda, ...rewanze].map((pary) => pary.filter(([a, b]) => a !== PAUZA && b !== PAUZA));
}

import { SCIEZKA_DOMYSLNA } from "../data/sciezkaDomyslna";
import { wyczyscPamiecModulow } from "./resetModulow";
import { dostrojSileLigi } from "./silaKlubow";
import { losTabeli, zapiszLosowania } from "./tabelaLosowanie";
import { wychowankowieStartu } from "./akademia/wychowankowieStartu"; // 2.1.20 [akademia]: hak — reguła wychowanka na prehistorii kariery
import { rozstrzygnijKolnierzeSwiataEtapami } from "../ui/kolnierzeSwiata"; // unikalne kołnierze klubów spoza rejestru (wylosowanych) w świecie
export { SCIEZKA_DOMYSLNA };

/** Etap budowy świata (paczka P17): `krok` z `razem` — postęp do paska „Tworzę świat…”; `opis` — co teraz powstaje. */
export interface EtapSwiata { krok: number; razem: number; opis: string }
/** Liczba klubów, które powstaną w świecie ścieżki (bez losowania — ten sam wzór co w nowaGraEtapami). */
function ileKlubowSciezki(sciezka: Sciezka): number {
  let n = 0;
  for (let poziom = 1; poziom <= sciezka.ligi.length; poziom++) {
    const dane = sciezka.ligi[poziom - 1]; const prawdziwe = dane?.kluby ?? [];
    n += prawdziwe.length >= 6 ? prawdziwe.length : (dane?.rozmiar ?? ROZMIAR_LIGI[poziom - 1]);
  }
  return n;
}
/** Etapy porządkujące świat po lidze (uzupełnienie wolnych … kołnierze) — liczone do paska postępu. */
const ETAPY_KONCOWE = 12;

/** Nowy świat gry — wariant synchroniczny (testy, skrypty, szybki mecz): ten sam kod co nowaGraEtapami, wykonany od razu do końca. */
export function nowaGra(trener: string, sciezka: Sciezka = SCIEZKA_DOMYSLNA): StanGry {
  const g = nowaGraEtapami(trener, sciezka);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}

/** JEDEN SILNIK świata (paczka P17): budowa etapami — generator oddaje sterowanie po każdym klubie, lidze i etapie porządkującym,
 *  w tej samej kolejności losowań co zawsze (nowaGra = ten generator wykonany od razu). Ekrany startu wykonują go kawałkami
 *  (engine/etapyAsync.ts → zbudujSwiatAsync), więc żadne pojedyncze zadanie wątku głównego nie trwa długo. */
export function* nowaGraEtapami(trener: string, sciezka: Sciezka = SCIEZKA_DOMYSLNA): Generator<EtapSwiata, StanGry, undefined> {
  const razem = ileKlubowSciezki(sciezka) + sciezka.ligi.length + ETAPY_KONCOWE;
  let krok = 0;
  const etap = (opis: string): EtapSwiata => ({ krok: ++krok, razem, opis });
  wyczyscPamiecModulow(); // łatka 1.14: pamięć modułów z poprzedniej gry nie zmienia nowego świata (resetModulow.ts)
  wyczyscPamiecSesjiRozmow(); // nowy świat: bez fraz z poprzedniej gry w tym procesie (generatorRozmow)
  ustawZegarUrodzin(null); // nowy świat: wiek sezonowy aż do pierwszego dnia gry (engine/urodziny)
  const s: StanGry = {
    wersja: 1,
    skalaGT: 1, // 2.1.21: skala ekonomii Ekstraklasy i I ligi wg raportów GT 2025/26 od startu nowej gry (stawki.skalaGT)
    przelozeniaWersja: 1, // 2.1.22: zaległe mecze w terminie zastępczym (zalegleMecze.ts)
    wersjaKalendarza: 7, // kalendarz.ts: migrujKalendarz — nowa gra od razu w aktualnym kalendarzu (3: jesień EK 18 kolejek; 4: IV liga i klasy B MZPN do końca czerwca; 5: okna FIFA 2026–2030 z kalendarza FIFA; 6: 1. Liga jesień 18 kolejek; 7: 2. Liga wiosna od 6.02, koniec 29.05)
    prezesiRealni: 1, // sesja 7 (2.1.22): prawdziwi prezesi E/I/II (generatorRozmow/osobowosc: prezesZKlucza) — tylko nowe gry
    trener,
    sciezka: sciezka.nazwa,
    wymiana: [...wymianaSciezki(sciezka)], // kopia — reorganizacje/reforma zmieniają s.wymiana, nie dane ścieżki
    sezon: 2026,
    kolejka: 0,
    mojKlub: "",
    kluby: {},
    zawodnicy: {},
    ligi: [],
    wolni: [],
    taktyka: { formacja: "4-4-2", nastawienie: "zrownowazone", sklad: [], auto: true },
    niedostepni: {},
    zarzad: 60,
    cel: "",
    wiadomosci: [],
    oferty: [],
    historia: [],
    zwolniony: false,
    licznikId: 0,
    koniecSezonu: false,
    puchar: null,
    trening: "ogolny",
    kapitan: null,
    sponsorzy: [],
  };
  yield { krok, razem, opis: "Ligi" }; // pamięć modułów wyczyszczona — dalej kluby (pierwszy klub rozgrzewa dane gry)
  const zajete = new Set<string>();
  const realniJuz = new Set<string>(); // prawdziwa osoba (imię, nazwisko, data ur.) tylko w jednym klubie — kadry rezerw w źródłach dublują 1. zespół
  for (let poziom = 1; poziom <= sciezka.ligi.length; poziom++) {
    const dane = sciezka.ligi[poziom - 1];
    const prawdziwe = dane?.kluby ?? [];
    const ile = prawdziwe.length >= 6 ? prawdziwe.length : (dane?.rozmiar ?? ROZMIAR_LIGI[poziom - 1]);
    const ids: string[] = [];
    for (let i = 0; i < ile; i++) {
      const dane = prawdziwe[i] ?? nazwaWylosowana(zajete);
      const klub: Klub = {
        id: noweId(s, "k"),
        nazwa: dane.nazwa,
        skrot: dane.skrot,
        miasto: dane.miasto,
        poziom,
        renoma: Math.max(0.12, Math.min(1, (RENOMA_POZIOM[Math.min(poziom - 1, RENOMA_POZIOM.length - 1)] ?? 0.3) + (RENOMA_BONUS[dane.nazwa] ?? 0) + los(-0.05, 0.05))),
        kasa: Math.round(kasaStartu(s, poziom) * los(0.6, 1.5)),
        zawodnicy: [],
        prawdziwy: i < prawdziwe.length,
        herb: prawdziwe[i]?.herb,
        ...generujStadion(dane.miasto, poziom, 0),
        adres: "",
        obiekty: { gastronomia: 0, parking: 0, sklep: 0 },
        zalozony: rokZalozenia(dane.nazwa),
      };
      Object.assign(klub, generujStadion(klub.miasto, poziom, klub.renoma));
      klub.adres = `ul. Sportowa ${losInt(1, 40)}, ${klub.miasto}`;
      // Prawdziwe dane obiektu/adresu (jeśli podane w KlubDane) wygrywają z generowanymi.
      if (prawdziwe[i]?.stadion) klub.stadion = prawdziwe[i]!.stadion!;
      if (prawdziwe[i]?.adres) klub.adres = prawdziwe[i]!.adres!;
      const pj = pojemnoscKlubu(dane.nazwa);
      if (pj) klub.pojemnosc = pj;
      // Budżet startowy wg RANGI (renoma względem poziomu) i POJEMNOŚCI stadionu (względem typowej dla ligi).
      {
        const bazaR = RENOMA_POZIOM[Math.min(poziom - 1, RENOMA_POZIOM.length - 1)] ?? 0.3;
        const [pa, pb] = POJEMNOSC[Math.min(poziom, POJEMNOSC.length) - 1];
        const typowa = pa + (pb - pa) * bazaR;
        const rangaMult = Math.max(0.5, Math.min(1.9, klub.renoma / bazaR));
        const pojMult = Math.max(0.85, Math.min(1.35, klub.pojemnosc / typowa));
        klub.kasa = Math.round((kasaStartu(s, poziom) * los(0.75, 1.25) * rangaMult * pojMult) / 100) * 100;
      }
      nalozObiektDomowy(klub); // po budżecie startowym: cudzy, większy stadion nie dodaje kasy
      // Rodzaj murawy wg szczebla: Ekstraklasa/I liga — podgrzewana; II–III liga — naturalna; IV liga i niżej — często sztuczna (gra zimą).
      klub.murawa = poziom <= 2 ? "podgrzewana" : poziom <= 4 ? "naturalna" : szansa(0.7) ? "sztuczna" : "naturalna";
      { const ob = OBIEKTY_OSM[klub.nazwa.replace(/\s+(II|III)$/, "")]; // prawdziwy obiekt (OpenStreetMap): nawierzchnia i maszty
        if (ob?.murawa && poziom > 2) klub.murawa = ob.murawa;
        if (ob?.oswietlenie) klub.oswietlenie = true; }
      przypiszTrenera(s, klub);
      obsadzSztabKlubu(s, klub);
      s.kluby[klub.id] = klub;
      ids.push(klub.id);
      // Mocniejsze kluby (wysoka renoma) mają trochę lepszych piłkarzy.
      const premia = (klub.renoma - 0.55) * 8;
      // Klasa sportowa klubu w obrębie ligi (kalibracja): realnie czołówka i dół ligi różnią się wyraźnie, a spadkowicz z ligi
      // wyżej jest mniej więcej na poziomie czołówki ligi niższej. Bez tego kluby generowane miały prawie równe składy
      // (odchylenie ~1 OVR przy ~6 OVR różnicy między szczeblami) → spadkowicze dominowali i średni OVR niższych lig rósł.
      const klasaKlubu = los(-KALIBRACJA.rozrzutKlubowGeneratora, KALIBRACJA.rozrzutKlubowGeneratora);
      // Prawdziwe nazwiska tylko dla zawodowców (poziom 1–3: Ekstraklasa, 1. i 2. liga);
      // III liga → klasa B mają zawodników w pełni generowanych (amatorzy = bez danych osobowych). Atrybuty zawsze generowane.
      const dodajZaw = (poz: Pozycja, imie?: string, nazw?: string) => {
        // III liga i niżej: struktura wieku wg klasy (osobyGenerowane: młodzieżowcy w III lidze, „oldboje” w klasach A–C)
        const z = nowyZawodnik(s, poziom, poz, poziom > POZIOM_REALNYCH ? { wiek: wiekWgKlasy(poziom, Math.random) } : {}); // nowyZawodnik nadaje konkretną pozycję szczegółową (pozS) w obrębie kategorii
        rozwinAtrybuty(z, premia + klasaKlubu);
        z.potencjal = Math.max(z.potencjal, z.umiej);
        z.pensja = pensjaDla(z.umiej, poziom, s);
        z.klubId = klub.id;
        if (imie !== undefined) z.imie = imie;
        if (nazw !== undefined) z.nazwisko = nazw;
        if (imie !== undefined && nazw !== undefined) z.realny = true; // prawdziwa osoba z danych (poziom 1–3) — jak pełny skład niżej
        z.kariera = generujKariere(s, z, klub.nazwa);
        klub.zawodnicy.push(z.id);
      };
      const pelny = (poziom <= 3 && ROSTERY_PELNE[klub.nazwa]) || null;
      const rosterP = (poziom <= 3 && klub.herb && ROSTERY_POZ[klub.herb]) || null;
      if (pelny && pelny.length >= 11) {
        // PEŁNY REALNY SKŁAD: imię, nazwisko, konkretna pozycja, data urodzenia (→ wiek), oryginalny numer,
        // narodowość, lepsza noga, wzrost, koniec kontraktu. Siła zależy od realnej wartości rynkowej względem ligi.
        const wartosci = pelny.map((w) => w[8]).filter((v) => v > 0).sort((a, b) => a - b);
        const mediana = wartosci.length ? wartosci[Math.floor(wartosci.length / 2)] : 0;
        for (const [imie, nazw, pozS, dataUr, numer, kraj, noga, kDo, wart, wzrost] of pelny) {
          const osoba = `${imie}|${nazw}|${dataUr ?? ""}`;
          if (dataUr && realniJuz.has(osoba)) continue; // już w kadrze wyższego zespołu tego klubu
          realniJuz.add(osoba);
          const kat = KAT_POZ[pozS];
          const wiek = dataUr ? wiekNaStartSezonu(dataUr, s.sezon) : undefined;
          const z = nowyZawodnik(s, poziom, kat, { wiek: wiek !== undefined ? Math.max(15, wiek) : undefined });
          z.pozS = pozS;
          z.realny = true;
          z.imie = imie;
          z.nazwisko = nazw;
          if (dataUr) z.dataUr = dataUr;
          if (kraj) z.kraj = kraj; else delete z.kraj;
          if (noga) z.noga = noga;
          if (wzrost) z.wzrost = wzrost;
          if (wart) z.wartoscReal = wart;
          if (numer > 0) z.numer = numer;
          if (kDo >= s.sezon) z.kontraktDo = kDo;
          // OVR wg realnej wyceny: percentyl wartości wśród wszystkich prawdziwych zawodników tej ligi
          // (gwiazdy ligi u góry, rezerwowi i juniorzy bez wyceny u dołu) + lekki wpływ renomy klubu + mały szum.
          const [ua, ub] = zakresUmiej(poziom);
          const p = wart > 0 ? percentylWartosci(poziom, wart) : Math.max(0, zSzczebla(KALIBRACJA.percentylBezWyceny, poziom) - (z.wiek <= 19 ? 0.08 : 0));
          let cel = ua - 3 + (ub - ua + 6) * p + premia * 0.4 + (poziom >= 3 ? klasaKlubu : 0) + los(-1.5, 1.5); // 2. Liga: mało wycen — różnice klubów z kalibracji
          // Wycena młodych to w dużej mierze potencjał — obecny OVR niższy, zapas idzie w potencjał.
          const mlodyMinus = z.wiek <= 21 ? (22 - z.wiek) * 1.6 : 0;
          cel -= mlodyMinus;
          z.potencjal = Math.min(93, Math.max(cel + (z.wiek <= 21 ? mlodyMinus + los(1, 6) : z.wiek <= 25 ? los(0, 4) : 0), cel));
          const d = cel - z.umiej;
          rozwinAtrybuty(z, d);
          z.potencjal = Math.max(z.potencjal, z.umiej);
          z.pensja = pensjaDla(z.umiej, poziom, s);
          if (z.klauzula) z.klauzula = klauzulaOdstepnego(s, z, poziom, Math.random(), Math.random()); // wycena: ponowne losowanie po urealnieniu OVR
          z.klubId = klub.id;
          z.kariera = karieraRealna(s, imie, nazw, dataUr, klub.nazwa) ?? [{ klub: klub.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }];
          kadryRealne(z, imie, nazw, dataUr); // prawdziwe występy w reprezentacjach (seniorskiej i młodzieżowych)
          klub.zawodnicy.push(z.id);
        }
        const ileP = (p: Pozycja) => klub.zawodnicy.filter((id) => s.zawodnicy[id].poz === p).length;
        for (const [p, minN] of [["BR", 2], ["OBR", 5], ["POM", 5], ["NAP", 2]] as [Pozycja, number][]) {
          while (ileP(p) < minN) dodajZaw(p);
        }
      } else if (rosterP && rosterP.length >= 11) {
        // Realny skład z prawdziwymi pozycjami (kategoria z danych, pozycja szczegółowa dobrana w jej obrębie).
        for (const [imie, nazw, poz] of rosterP) dodajZaw(poz, imie, nazw);
        // Dopełnij brakujące kategorie do minimum rozgrywkowego (gdyby źródło miało wąski skład).
        const ileP = (p: Pozycja) => klub.zawodnicy.filter((id) => s.zawodnicy[id].poz === p).length;
        for (const [p, minN] of [["BR", 2], ["OBR", 6], ["POM", 6], ["NAP", 3]] as [Pozycja, number][]) {
          while (ileP(p) < minN) dodajZaw(p);
        }
      } else {
        // Brak danych o pozycjach → stary tor: nazwiska (jeśli są) na szablon KADRA.
        const roster = (poziom <= 3 && klub.herb && ROSTERY[klub.herb]) || [];
        let ri = 0;
        for (const poz of KADRA) { dodajZaw(poz, roster[ri]?.[0], roster[ri]?.[1]); if (ri < roster.length) ri++; }
      }
      nadajNumery(s, klub);
      yield etap(`Kadra: ${klub.nazwa}`);
    }
    const liga: Liga = { poziom, nazwa: dane?.nazwa ?? LIGI_NAZWY[poziom - 1], kluby: ids, terminarz: terminarz(ids), wyniki: [] };
    s.ligi.push(liga);
    dostrojSileLigi(s, liga, (u, p) => pensjaDla(u, p, s)); // faworyci i outsiderzy wg prawdziwych wyników (scripts/sila, data/silaKlubow.ts)
    yield etap(`Terminarz: ${liga.nazwa}`);
  }
  uzupelnijWolnych(s); yield etap("Wolni zawodnicy");
  polaczRezerwy(s); yield etap("Zespoły rezerw");
  odswiezRynekSztabu(s); yield etap("Rynek sztabu"); // rynek wolnych specjalistów sztabu (bez klubu) na start
  generujPuleSedziow(s); yield etap("Sędziowie"); // kadra sędziowska: realni centralni + generowani regionalni (wg PZPN)
  zasiejRejestr(s); yield etap("Okno transferowe"); // prawdziwe transfery z letniego okna sezonu startowego
  odrealnijKluby(s, "start"); yield etap("Niższe ligi"); // III liga i niżej: wyłącznie osoby generowane — także bez przypadkowych imion i nazwisk prawdziwych osób (osobyGenerowane)
  uporzadkujKariery(s); wychowankowieStartu(s); yield etap("Kariery"); // reguły spójności karier (generatorKarier/sciezka.ts) — po odrealnieniu niższych lig; 2.1.20 [akademia]: wychowankowie z prehistorii (reguła R015)
  zapewnijDna(s); yield etap("Twarze"); // unikalne DNA od pierwszego dnia (losowe noweDna mogą się zderzyć; sztab, sędziowie, trenerzy AI)
  zapewnijBudowe(s, { przelicz: true }); yield etap("Sylwetki"); // wzrost i waga każdej osoby (prawdziwe dane → DNA); umiejętności (główki, siła, zwinność) liczone ponownie z budową
  { const wszyscy = Object.values(s.zawodnicy ?? {}); // ta sama kolejność co zapewnijUmiejetnosci(s), w porcjach po 400 osób
    for (let i = 0; i < wszyscy.length; i += 400) { zapewnijUmiejetnosci(s, wszyscy.slice(i, i + 400)); if (i + 400 < wszyscy.length) yield { krok, razem, opis: "Umiejętności" }; } }
  yield etap("Umiejętności"); // umiejętności szczegółowe (FM) — z atrybutów, pozycji, wieku, wzrostu/wagi, cech i DNA
  korygujSileRezerw(s); yield etap("Siła rezerw"); // rezerwy: weterani generowani do poziomu ligi (punkt 2 audytu — bez dominacji rezerw)
  for (const _ of rozstrzygnijKolnierzeSwiataEtapami(s.kluby)) yield { krok, razem, opis: "Stroje" }; // kołnierze: kluby spoza rejestru (wylosowane) bez kołnierza zajętego w tym świecie
  yield etap("Stroje");
  dopelnijPolakow(s); // sesja 7 (2.1.22): polskie kluby z generowaną kadrą — co najmniej 8 Polaków (PZPN, mecz.ts MIN_POLAKOW) od startu
  zastosujPaczkiSwiata(s); // sesja 7 (hak): zmiany prawdziwego świata ze źródłami (engine/aktualizacjaSwiata/rocznik) — te same co przy wczytaniu zapisu
  kadraSedziow(s); // G6-77: kadra kolegium ZPN powstaje w świecie bazowym (ten sam dla 4 karier tej ścieżki i ziarna) — nie leniwie po starcie kariery, gdzie osoby świata zależą już od klubu gracza / postaci
  if (ujednolicOsoby(s, "start").zmienionych) zapewnijDna(s); // każda osoba generowana z własnym imieniem i nazwiskiem (osobyGenerowane/unikalnosc) — przed pierwszym dniem gry
  try { s.karieryWersja = karieryWersja(); } catch { /* dane karier niewczytane — jak dotąd */ } // B1 (2.1.20): nowy świat ma już aktualne kariery realne — pierwsze wczytanie nie liczy ich drugi raz
  s.frekwencjaL1 = 1; // sesja 6: frekwencja I ligi wg raportu GT 2025/26 od startu nowej gry
  s.flagiOd = { sezon: s.sezon, kolejka: s.kolejka }; // PK37: prawdziwe flagi dzielnic i miejscowości pojawiają się w młynie z czasem
  return s;
}

/**
 * Sesja 7 (2.1.22, zgłoszenie łowcy: Victoria Września 6 Polaków na 18 przy ziarnie 31): przepisy PZPN wymagają co najmniej 8 zawodników
 * z polskim obywatelstwem w kadrze (mecz.ts: MIN_POLAKOW), a losowanie narodowości generowanych zawodników (nowyZawodnik) tego nie
 * pilnowało. Przy narodzinach świata (nowa gra, przed pierwszym przejściem unikalności — nikt ich jeszcze nie widział): jeśli polski
 * klub ma mniej niż MIN_POLAKOW + 2 Polaków, generowani cudzoziemcy (nigdy prawdziwi), od końca kadry, stają się Polakami
 * z regionalnym imieniem i nazwiskiem. Prawdziwe kadry (realny) bez zmian; stare zapisy nie przechodzą przez nową grę.
 */
const POLAKOW_START = 8 + 2; // MIN_POLAKOW (mecz.ts) + zapas na kontuzje i transfery
function dopelnijPolakow(s: StanGry): number {
  let n = 0;
  for (const k of Object.values(s.kluby)) {
    if (!k?.zawodnicy?.length || ((k as { kraj?: string }).kraj && (k as { kraj?: string }).kraj !== "Polska")) continue;
    const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
    let pol = kadra.filter((z) => maObywatelstwoPolskie(z)).length;
    if (pol >= POLAKOW_START) continue;
    for (const z of kadra.filter((x) => !x.realny && !maObywatelstwoPolskie(x)).reverse()) {
      if (pol >= POLAKOW_START) break;
      if (naPolaka(s, z)) { pol++; n++; }
    }
  }
  return n;
}
/** Generowany cudzoziemiec (nigdy prawdziwy) staje się Polakiem z regionalnym imieniem i nazwiskiem (dopelnijPolakow; B3 — nabór
 *  klubu AI poniżej MIN_POLAKOW). Zwraca, czy ma teraz polskie obywatelstwo. */
export function naPolaka(s: StanGry, z: Zawodnik): boolean {
  if (z.realny || maObywatelstwoPolskie(z)) return maObywatelstwoPolskie(z);
  delete z.kraj; delete (z as { obywatelstwo2?: string }).obywatelstwo2;
  ({ imie: z.imie, nazwisko: z.nazwisko } = bezImiennika(wybierz(IMIONA), nazwiskoRegionalne(s.sciezka), () => wybierz(IMIONA), () => nazwiskoRegionalne(s.sciezka)));
  return maObywatelstwoPolskie(z);
}

/** Łączy zespoły rezerw („X II") z pierwszym zespołem („X") w wyższej lidze tego świata (przepisy PZPN). */
export function polaczRezerwy(s: StanGry) {
  const poNazwie = new Map<string, Klub[]>();
  for (const k of Object.values(s.kluby)) {
    const bez = k.nazwa.replace(/\s+(II|III|2)\b/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!poNazwie.has(bez)) poNazwie.set(bez, []);
    poNazwie.get(bez)!.push(k);
  }
  for (const k of Object.values(s.kluby)) {
    const jestRezerwa = /\s+(II|III|2)\b/.test(k.nazwa);
    if (!jestRezerwa) continue;
    const bez = k.nazwa.replace(/\s+(II|III|2)\b/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    // pierwszy zespół = ten sam rdzeń nazwy, wyższa liga (niższy numer poziomu)
    const glowny = (poNazwie.get(bez) || []).filter((x) => x.id !== k.id && x.poziom < k.poziom).sort((a, b) => a.poziom - b.poziom)[0];
    if (glowny) {
      k.rezerwaDla = glowny.id;
      // SIL-037: „rezerwy” pierwszego zespołu = zespół II (III tylko, gdy II nie ma w grze)
      const nr = /\s+(III)\b/.test(k.nazwa) ? 3 : 2; const obecny = glowny.rezerwaId ? s.kluby[glowny.rezerwaId] : undefined;
      const obecnyII = !!obecny && obecny.rezerwaDla === glowny.id && !/\s+(III)\b/.test(obecny.nazwa);
      if (nr === 2 || !obecnyII) glowny.rezerwaId = k.id;
    }
  }
}

// ——— Przepisy PZPN: młodzieżowiec ———
/** Młodzieżowiec w sezonie 2026/27 = rocznik 2006 i młodsi (wiek ≤ 20 na starcie sezonu) — uchwała PZPN VI/78 art. 5 ust. 4
 *  i regulaminy wszystkich 6 ZPN. Musi przebywać na boisku przez cały mecz (zmiana tylko na innego młodzieżowca). */
export const WIEK_MLODZIEZOWCA = 20;
/** R002: definicja ROCZNIKOWA (uchwała PZPN — młodzieżowiec = rocznik sezon−20 i młodsi, np. 2026/27 → 2006). `z.wiek` to wiek
 *  w dniu startu sezonu (1 lipca), więc 20-latek jest z właściwego rocznika tylko wtedy, gdy urodził się do 1 lipca
 *  (urodzony od 2 lipca do 31 grudnia ma już rocznik o rok starszy). Data urodzenia: prawdziwa (dataUr) albo stała z id. */
export function jestMlodziezowcem(z: Zawodnik): boolean {
  if (z.wiek < WIEK_MLODZIEZOWCA) return true;
  if (z.wiek > WIEK_MLODZIEZOWCA + (zegarUrodzin() ? 1 : 0)) return false;
  const zg = zegarUrodzin(); // tryb „wg urodzin” (engine/urodziny): młodzieżowiec rocznikowo — rocznik ≥ sezon − 20 przez cały sezon
  if (zg) { const r = Number(dataUrodzenia(z, zg.sezon).slice(-4)); return r >= zg.sezon - WIEK_MLODZIEZOWCA; }
  const [d, m] = dataUrodzenia(z, 2000 + z.wiek).split(".").map(Number); // rok nieistotny — liczy się dzień i miesiąc
  return !(m > 7 || (m === 7 && d > 1));
}
/** Czy zawodnik spełnia wymóg młodzieżowca na danym szczeblu. Lista 2 #15 (engine/lista2Reszta/mlodziezowiec.ts):
 *  1., 2. i 3. Liga — tylko obywatele polscy (także z podwójnym obywatelstwem; uchwała PZPN VI/78 art. 5 ust. 4 lit. a);
 *  ZPN — wg regulaminu: obywatel polski albo (PZPN Rzeszów, K-PZPN, WZPN) cudzoziemiec szkolony w klubach PZPN. */
export function liczySieJakoMlodziezowiec(z: Zawodnik, poziom: number, sciezka?: string): boolean {
  if (!jestMlodziezowcem(z)) return false;
  const polak = maObywatelstwoPolskie(z);
  if (poziom >= 2 && poziom <= 4 && !polak) return false;
  if (poziom >= 5 && !polak) {
    const zp = zpnSciezki(sciezka);
    if (ZPN_MLODZIEZOWIEC_SZKOLONY.has(zp.kod)) return !!z.szkolonyPZPN;
    if (zp.mlodziezowiecPolak) return false;
  }
  return true;
}
/** Wymagana liczba młodzieżowców na boisku (2026/27): Ekstraklasa 0 (program „Młodzieżowiec 2.0” — tylko nagrody),
 *  Betclic 1. Liga 1, 2. i 3. Liga 2 (uchwała PZPN VI/78); IV liga i niżej — wg regulaminu właściwego ZPN. */
export function wymogMlodziezowca(poziom: number, sciezka?: string, nazwaLigi = ""): number {
  if (poziom <= 1) return 0;
  if (poziom === 2) return 1;
  if (poziom <= 4) return 2;
  const m = zpnSciezki(sciezka).mlodziezowcy;
  if (poziom > 5 && m.V !== undefined && jestVLiga(nazwaLigi)) return m.V; // V liga — własny wymóg ZPN (nie jak okręgowa)
  return m[szczebelRegionalny(nazwaLigi, poziom)];
}

/** SIL-087: zawodnicy, do których odwołują się listy gracza (aktywne negocjacje, obserwowani, raporty skautów, odkryte
 *  talenty, kandydaci okresu przygotowawczego) — nie usuwamy ich ze świata przy przycinaniu puli i emeryturach AI. */
export function chronieniZawodnicy(s: StanGry): Set<string> {
  const out = new Set<string>([...(s.obserwowani ?? []), ...(s.odkryci ?? []), ...Object.keys(s.raportySkauta ?? {}), ...((s.okres as { kandydaci?: string[] } | undefined)?.kandydaci ?? [])]);
  for (const n of s.negocjacje ?? []) if (n.etap !== "zakonczona" && n.etap !== "zerwana") out.add(n.zawodnikId);
  // 2.0.0 kariera zawodnika: o zawodniku gracza decyduje tylko gracz (sprzedaż, wypożyczenie, rozwiązanie umowy, emigracja,
  // licytacje; 2.0.2: oferty idą do gracza przez engine/kontrakty); trener AI porządkuje kadrę z pominięciem go, a strażnik nie musi go odtwarzać
  if (s.karieraZawodnika?.zawodnikId) out.add(s.karieraZawodnika.zawodnikId);
  return out;
}
export function uzupelnijWolnych(s: StanGry) {
  // Pula zawodników bez klubu (do podpisania za darmo), z dolnych poziomów.
  s.wolni = s.wolni.filter((id) => s.zawodnicy[id] && !s.zawodnicy[id].klubId);
  // Trzymaj najwyżej 120 (najlepszych); resztę usuń z gry, żeby zapis nie puchł.
  // Pula realna dla Twojego szczebla: bezrobotni zwykle grali ostatnio ±2 szczeble od Ciebie (najlepsi dawno mają kluby).
  const mojP = s.kluby[s.mojKlub]?.poziom ?? 5;
  const [loM, hiM] = zakresUmiej(mojP);
  // Klasy amatorskie (V liga i niżej): zawodnik wyraźnie za mocny na Twój szczebel nie siedzi bez klubu — szybko bierze go ktoś wyżej.
  if (mojP >= 6) {
    const wNeg = chronieniZawodnicy(s);
    s.wolni = s.wolni.filter((id) => { const z = s.zawodnicy[id]; if (!z) return false; if (z.test || wNeg.has(id) || z.umiej <= hiM + 8) return true; if (!z.klubId) delete s.zawodnicy[id]; return false; });
  }
  s.wolni = [...new Set(s.wolni)].filter((id) => s.zawodnicy[id]); // bez duplikatów i usuniętych
  const dopas = (id: string) => { const u = s.zawodnicy[id].umiej; return u < loM - 12 ? loM - 12 - u : u > hiM + 6 ? u - hiM - 6 : 0; };
  if (s.wolni.length > 120) {
    s.wolni.sort((a, b) => dopas(a) - dopas(b) || s.zawodnicy[b].umiej - s.zawodnicy[a].umiej);
    const chron = chronieniZawodnicy(s);
    const zostaja = s.wolni.slice(120).filter((id) => chron.has(id) || s.zawodnicy[id]?.test);
    for (const id of s.wolni.slice(120)) { const z = s.zawodnicy[id]; if (z && !z.test && !z.klubId && !chron.has(id)) delete s.zawodnicy[id]; }
    s.wolni = [...s.wolni.slice(0, 120), ...zostaja];
  }
  while (s.wolni.length < 60) {
    const poziom = Math.max(1, Math.min(s.ligi.length, mojP + losInt(mojP >= 6 ? 0 : -1, 2)));
    const z = nowyZawodnik(s, poziom, wybierz(KADRA));
    rozwinAtrybuty(z, -los(1, 5));
    z.pensja = pensjaDla(z.umiej, poziom, s);
    s.wolni.push(z.id);
  }
}

export function ligaKlubu(s: StanGry, klubId: string): Liga {
  return s.ligi[s.kluby[klubId].poziom - 1];
}

/** Cel dla czołówki ligi: w Ekstraklasie — miejsce dające europejskie puchary (1.–4. wg listy dostępu UEFA 2026/27), niżej — awans. */
export const CEL_PUCHARY = "Europejskie puchary";
export function celCzolowki(poziom: number): string { return poziom <= 1 ? CEL_PUCHARY : "Awans"; }
export function celSezonu(s: StanGry, klubId: string): string {
  // Zarząd ocenia klub wg jego RANGI = siła składu + renoma (status/historia), nie tylko bieżący skład.
  // Dzięki temu spadkowicz z Ekstraklasy dostaje „Awans", a amator „Utrzymanie", nawet przy zbliżonej sile.
  const liga = ligaKlubu(s, klubId);
  const prestiz = (id: string) => silaKlubu(s, id) + (s.kluby[id]?.renoma ?? 0.3) * 15;
  const ranking = liga.kluby.slice().sort((a, b) => prestiz(b) - prestiz(a));
  const miejsce = ranking.indexOf(klubId) + 1;
  const n = ranking.length;
  // rezerwy (sekcja klubu): bez prawa awansu do ligi pierwszego zespołu — cel czołówki to górna połowa (rezerwyKlubu/matka.ts)
  if (miejsce <= 3) return s.kluby[klubId] && !awansRezerwMozliwy(s, s.kluby[klubId]) ? "Górna połowa tabeli" : celCzolowki(s.kluby[klubId]?.poziom ?? 9); // SIL-010: w Ekstraklasie nie ma awansu
  if (miejsce <= n / 2) return "Górna połowa tabeli";
  // najniższa klasa (B/C — bez spadku): „Utrzymanie” byłoby spełnione zawsze — zarząd stawia cel sportowy: miejsce w pierwszej ósemce
  if ((s.kluby[klubId]?.poziom ?? 0) >= s.ligi.length) return celMiejsca(progMiejscaNajnizszej(n));
  return "Utrzymanie";
}

// ——— cel „Miejsce w pierwszej ósemce” (najniższa klasa) ———
const ZBIOROWY_MS: Record<number, string> = { 3: "trójce", 4: "czwórce", 5: "piątce", 6: "szóstce", 7: "siódemce", 8: "ósemce", 9: "dziewiątce", 10: "dziesiątce", 12: "dwunastce" };
const ZBIOROWY_ODWR: Record<string, number> = Object.fromEntries(Object.entries(ZBIOROWY_MS).map(([k, v]) => [v, Number(k)]));
/** Próg celu w lidze bez spadku: ok. 60% tabeli (14 drużyn → 8), co najmniej 3, najwyżej przedostatnie miejsce. */
export function progMiejscaNajnizszej(n: number): number {
  const x = Math.max(3, Math.min(n - 2, Math.round(n * 0.6)));
  return ZBIOROWY_MS[x] ? x : ZBIOROWY_MS[x - 1] ? x - 1 : x; // bez „pierwszej jedenastki” (dwuznaczne w piłce)
}
/** Nazwa celu: „Miejsce w pierwszej ósemce”. */
export function celMiejsca(x: number): string { return `Miejsce w pierwszej ${ZBIOROWY_MS[x] ?? `${x}`}`; }
/** Łatka 1.17 — kryteria małej tabeli: warunek „wszystkie mecze między zainteresowanymi rozegrane” — 1.–3. Liga (R123 art. 10
 *  ust. 3 pkt 3) i ligi ZPN (IX/140 § 16 ust. 3 pkt 3); Ekstraklasa — nie. */
export const kryteriaH2HPoWszystkichMeczach = (poziom: number) => poziom >= 2;
/** Regulamin Ekstraklasy 2026/27 art. 10: przy więcej niż dwóch drużynach po różnicy bramek h2h — bramki zdobyte h2h. */
export const bramkiH2HWKryteriach = (poziom: number, ileDruzyn: number) => poziom <= 1 && ileDruzyn > 2;

/** Próg miejsca z celu „Miejsce w pierwszej …” albo null (inne cele). */
export function progCeluMiejsca(cel: string | undefined | null): number | null {
  const m = /^Miejsce w pierwszej (\S+)$/.exec(cel ?? "");
  if (!m) return null;
  return ZBIOROWY_ODWR[m[1]] ?? (Number(m[1]) || null);
}

export function silaKlubu(s: StanGry, klubId: string): number {
  const zs = s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id].umiej).sort((a, b) => b - a).slice(0, 11);
  return zs.reduce((a, b) => a + b, 0) / Math.max(1, zs.length);
}

export interface WierszTabeli {
  klubId: string;
  m: number;
  w: number;
  r: number;
  p: number;
  bz: number;
  bs: number;
  pkt: number;
  forma: string[];
}

export function tabelaLigi(s: StanGry, liga: Liga): WierszTabeli[] {
  const t: Record<string, WierszTabeli> = {};
  const wWyj: Record<string, number> = {}; // zwycięstwa na wyjeździe (kryterium przy równej liczbie punktów)
  for (const id of liga.kluby) t[id] = { klubId: id, m: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, pkt: 0, forma: [] };
  for (const kolejka of liga.wyniki) {
    for (const w of kolejka) {
      if (w.anulowany) continue; // drużyna wycofana w rundzie jesiennej — wyniki anulowane (regulamin ZPN)
      const d = t[w.dom];
      const g = t[w.gosc];
      if (!d || !g) continue;
      d.m++; g.m++;
      d.bz += w.gd; d.bs += w.gg; g.bz += w.gg; g.bs += w.gd;
      if (w.gd > w.gg) { d.w++; g.p++; d.pkt += 3; d.forma.push("Z"); g.forma.push("P"); }
      else if (w.gd < w.gg) { g.w++; d.p++; g.pkt += 3; g.forma.push("Z"); d.forma.push("P"); wWyj[w.gosc] = (wWyj[w.gosc] ?? 0) + 1; }
      else { d.r++; g.r++; d.pkt++; g.pkt++; d.forma.push("R"); g.forma.push("R"); }
    }
  }
  // Kara punktowa PZPN (zadłużenie/licencja) — odejmowana od dorobku, punkty nie schodzą poniżej 0.
  for (const id of liga.kluby) { const kp = s.kluby[id]?.karaPunktowa ?? 0; if (kp && t[id]) t[id].pkt = t[id].pkt - kp; } // PZPN: dorobek może być ujemny
  // Regulaminy PZPN/ZPN 2026/27 (np. Regulamin 1./2./3. Ligi — uchwała VI/78, Podlaski ZPN, K-PZPN): przy równej liczbie punktów
  // decydują kolejno: punkty w meczach między zainteresowanymi drużynami, różnica bramek w tych meczach (przy więcej niż dwóch
  // drużynach — „mała tabela” tylko między nimi), dalej różnica bramek z całego sezonu, więcej bramek zdobytych, więcej zwycięstw,
  // więcej zwycięstw na wyjeździe; na końcu losowanie (P93: engine/tabelaLosowanie — los organu, przed 1. kolejką alfabetycznie). W regulaminach 2026/27 ZPN z gry nie znaleziono
  // dodatkowego meczu przy równej liczbie punktów (taki zapis ma np. ŁZPN — spoza gry).
  const grupy = new Map<number, string[]>();
  for (const w of Object.values(t)) grupy.set(w.pkt, [...(grupy.get(w.pkt) ?? []), w.klubId]);
  const mala: Record<string, { pkt: number; bil: number; bz: number; n: number }> = {};
  for (const ids of grupy.values()) {
    if (ids.length < 2) continue;
    const zbior = new Set(ids);
    for (const id of ids) mala[id] = { pkt: 0, bil: 0, bz: 0, n: ids.length };
    for (const kolejka of liga.wyniki) for (const w of kolejka ?? []) {
      if (w.anulowany || !zbior.has(w.dom) || !zbior.has(w.gosc)) continue; // SIL-039: wyniki anulowane nie liczą się też w małej tabeli
      const d = mala[w.dom], g = mala[w.gosc];
      d.bz += w.gd; g.bz += w.gg; d.bil += w.gd - w.gg; g.bil += w.gg - w.gd;
      if (w.gd > w.gg) d.pkt += 3; else if (w.gd < w.gg) g.pkt += 3; else { d.pkt++; g.pkt++; }
    }
    // VI/78 art. 10 ust. 3 pkt 3 (1., 2. i 3. Liga) i uchwała IX/140 § 16 ust. 3 pkt 3 (ligi ZPN, łatka 1.17): punkty i bilans
    // bezpośrednie liczą się tylko po rozegraniu WSZYSTKICH zaplanowanych meczów między zainteresowanymi drużynami — wcześniej
    // (w trakcie sezonu) decyduje od razu bilans bramek. Ekstraklasa (RESA) — bez tego warunku.
    if (kryteriaH2HPoWszystkichMeczach(liga.poziom)) {
      let plan = 0, gr = 0;
      for (const k of liga.terminarz ?? []) for (const [a, b] of k ?? []) if (zbior.has(a) && zbior.has(b)) plan++;
      for (const k of liga.wyniki) for (const w of k ?? []) if (zbior.has(w.dom) && zbior.has(w.gosc)) gr++;
      if (gr < plan) for (const id of ids) delete mala[id];
    }
  }
  const m0 = { pkt: 0, bil: 0, bz: 0, n: 0 };
  // Ekstraklasa: po zwycięstwach na wyjeździe — mniej punktów karnych za kartki (engine/fairPlay; liczone tylko przy remisie wszystkich wcześniejszych kryteriów)
  let fp: Record<string, number> | null = null;
  const pktFp = (id: string) => { if (!fp) fp = fairPlayWTabeli(liga) ? punktyFairPlay(s, liga) : {}; return fp[id] ?? 0; };
  const wyc = (id: string) => (s.kluby[id]?.wycofanaZRozgrywek != null ? 1 : 0); // drużyna wycofana / skreślona — zawsze ostatnia
  const los = (id: string) => losTabeli(s.sezon, liga.nazwa, s.kluby[id]?.nazwa ?? id); // P93: ostatnie kryterium — losowanie organu
  const kryteria = (a: WierszTabeli, b: WierszTabeli) => {
    if (wyc(a.klubId) !== wyc(b.klubId)) return wyc(a.klubId) - wyc(b.klubId);
    if (b.pkt !== a.pkt) return b.pkt - a.pkt;
    const ma = mala[a.klubId] ?? m0, mb = mala[b.klubId] ?? m0;
    return mb.pkt - ma.pkt || mb.bil - ma.bil
      || (bramkiH2HWKryteriach(liga.poziom, ma.n) ? mb.bz - ma.bz : 0) // RESA art. 10: przy > 2 drużynach — bramki zdobyte w meczach bezpośrednich
      || b.bz - b.bs - (a.bz - a.bs) || b.bz - a.bz || b.w - a.w || (wWyj[b.klubId] ?? 0) - (wWyj[a.klubId] ?? 0)
      || pktFp(a.klubId) - pktFp(b.klubId);
  };
  const wynik = Object.values(t).sort((a, b) => kryteria(a, b) || (a.m && b.m ? los(a.klubId) - los(b.klubId) : 0) || s.kluby[a.klubId].nazwa.localeCompare(s.kluby[b.klubId].nazwa));
  // sąsiedzi w tabeli, których kolejność rozstrzygnęło dopiero losowanie (do wiadomości po sezonie — tabelaLosowanie)
  const pary: [string, string][] = [];
  for (let i = 1; i < wynik.length; i++) if (wynik[i - 1].m > 0 && kryteria(wynik[i - 1], wynik[i]) === 0) pary.push([wynik[i - 1].klubId, wynik[i].klubId]);
  zapiszLosowania(wynik, pary);
  return wynik;
}
