// Tożsamość wizualna KAŻDYCH rozgrywek w grze: nazwa oficjalna (ze sponsorem tytularnym 2026/27 — data/nazwyLigOficjalne,
// data/nagrodyZpn), emblemat z assets/ligi (ten sam dobór co LogoLigi), paleta z barw emblematu (data/paletyLogoLig —
// scripts/oprawa-rozgrywek/paleta.py) albo z identyfikacji rozgrywek, rodzina stylu belki wg rangi.
//
// Realia (źródła tylko w kodzie, nigdy w UI):
// • PKO Bank Polski — partner tytularny Ekstraklasy także w 2026/27; sezon 2026/27 to sezon stulecia ligi (jubileuszowe
//   logo, trofeum i piłka) — media.pkobp.pl (XI 2026), eska.pl (VI 2026).
// • Betclic — sponsor tytularny 1., 2. i 3. Ligi (umowa PZPN z 2024, wieloletnia); nazwa „Betclic 1. Liga” w sezonie 2026/27 —
//   meczyki.pl „Betclic 1. Liga 2026/27: gdzie oglądać”; emblematy 1./2./3. Ligi — wspólna czerwień (assets/ligi/1liga…3liga).
// • STS — sponsor tytularny Pucharu Polski i Superpucharu Polski od VIII 2025 (pzpn.pl/en 2025-08-19) → „STS Puchar Polski”,
//   „STS Superpuchar Polski”; finał PP stale na PGE Narodowym (od 2013/14); STS Superpuchar 2026 — 16.07.2026.
// • Puchary wojewódzkie: nazwy ze sponsorami wg komunikatów ZPN (data/nagrodyZpn.ts — Superscore, Poltent, JAXAN, DONGFENG…).
// • Barwy LM/LE/LK: granat i srebro (LM), pomarańcz (LE), zieleń (LK) — z emblematów zasobów gry (paleta.py).
// ŁATKA 1.11.2 — identyfikacje 1:1 z badania (zgłoszenie gracza: oprawy 1.11 miały wymyślone barwy):
// • PKO BP Ekstraklasa 2026/27 = sezon 100-lecia: logo jubileuszowe (PKO Bank Polski | emblemat z „100” w brązie/złocie,
//   napis biały; ekstraklasa.org — plik logo serwisu i zdjęcia z prezentacji 2.06.2026) na intensywnym niebieskim tle
//   (ekrany prezentacji: #001fc2–#0331e7); piłka Ekstraklasa PRO „wprost z identyfikacji ligi” — biel i odcienie niebieskiego.
// • Betclic 1./2./3. Liga: emblematy (czerwone pole Betclic, biel, cyfra: 1 — pomarańcz, 2 — szarość, 3 — ciemna czerwień);
//   podręcznik marketingowy PZPN 2025/26: „logo rozgrywek — główny element identyfikacji wizualnej”.
// • STS Puchar Polski: emblemat (błękit/granat + pomarańcz); STS Superpuchar Polski: emblemat (pomarańcz, czerwień, bordo).
// Barwy każdej oprawy są w `barwyZrodla`, a ich pochodzenie w `zrodloDanych` (tester 1.11.2).
import { nazwaLigi } from "../../../data/nazwyLigOficjalne";
import { PALETY_LOGO_LIG } from "../../../data/paletyLogoLig";
import { PLIK_LOGO_KLUCZA, PLIK_LOGO_NAZWY, PLIK_LOGO_WZORU } from "../../../data/kontrastLogoLig";
import { nagrodyZpnKod } from "../../../data/nagrodyZpn";
import { kluczLogoLigi } from "../../../ui/logoKlucz";
import { szczebelLigi, type Szczebel } from "../../obsadaSedziowska";
import { wojLigi } from "../../regiony";
import { ZPN, type DaneZpn } from "../../zpn";
import { czytelna, miesz, paletaZBarw, rgba } from "./kolory";
import type { PaletaOprawy, StylBelki, TozsamoscRozgrywek, ZrodloBarw } from "./typy";
import { BARWY_SUPERPUCHARU_UEFA, uriEmblematuSuperpucharuUefa } from "../../superpucharUefa/emblemat";

// ——— emblematy ————————————————————————————————————————————————————————————————————————————————————
const WZORY = Object.entries(PLIK_LOGO_WZORU).map(([z, p]) => [new RegExp(z), p] as const);
/** Plik emblematu, który pokaże <LogoLigi nazwa poziom /> (ten sam porządek doboru: nazwa → wzór → klucz). */
export function plikEmblematu(nazwa: string, poziom?: number): string | undefined {
  if (PLIK_LOGO_NAZWY[nazwa]) return PLIK_LOGO_NAZWY[nazwa];
  const w = WZORY.find(([re]) => re.test(nazwa)); if (w) return w[1];
  const k = kluczLogoLigi(nazwa, poziom);
  return k ? PLIK_LOGO_KLUCZA[k] : undefined;
}
/** ZPN po województwie / wzorze nazwy ligi. */
export function zpnLigi(nazwa: string): DaneZpn | undefined {
  const w = wojLigi(nazwa)?.[0];
  if (w) { const z = Object.values(ZPN).find((x) => x.woj === w); if (z) return z; }
  return Object.values(ZPN).find((x) => x.wzorLigi.test(nazwa));
}
export const zpnWoj = (woj: string | undefined): DaneZpn | undefined => (woj ? Object.values(ZPN).find((x) => x.woj === woj) : undefined);
/** Nazwa, po której LogoLigi pokazuje znak związku (bez słowa „Puchar”, które wybrałoby logo STS PP). */
export const nazwaZnakuZpn = (z: DaneZpn) => z.mian;

// ——— palety ———————————————————————————————————————————————————————————————————————————————————————
/** Barwy emblematu (najpierw nasycone; gdy emblemat jest szaro-biały — brak). */
function barwyPliku(plik: string | undefined): string[] {
  const p = plik ? PALETY_LOGO_LIG[plik] : undefined;
  return p ? p.barwne.filter((_, i) => (p.udzialy[i] ?? 0) >= 0.012) : [];
}
/** Identyfikacje rozgrywek szczebla centralnego i UEFA (nie wynikają w pełni z białych wersji emblematów). */
const ID: Record<string, PaletaOprawy> = {
  ekstraklasa: { tlo: "#001fc2", tlo2: "#0331e7", akcent: "#c49a6c", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#001fc2", zegarTlo: "#c49a6c", zegarTekst: "#0a1440", linia: rgba("#c49a6c", 0.6) },
  l1: { tlo: "#e41c2b", tlo2: "#b3141f", akcent: "#ffffff", akcent2: "#fcaf3d", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#c4141f", zegarTlo: "#fcfbfb", zegarTekst: "#b3141f", linia: rgba("#fcfbfb", 0.6) },
  l2: { tlo: "#e41c2b", tlo2: "#b3141f", akcent: "#ffffff", akcent2: "#aaadb0", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#c4141f", zegarTlo: "#aaadb0", zegarTekst: "#111111", linia: rgba("#fcfbfb", 0.55) },
  l3: { tlo: "#e51c2b", tlo2: "#8d191b", akcent: "#ffffff", akcent2: "#ec5662", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#8d191b", zegarTlo: "#8d191b", zegarTekst: "#ffffff", linia: rgba("#fcfbfb", 0.5) },
  pp: { tlo: "#0740a2", tlo2: "#055dd3", akcent: "#fba007", akcent2: "#e7ebf4", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#0740a2", zegarTlo: "#fba007", zegarTekst: "#0740a2", linia: rgba("#fba007", 0.6) },
  ppFinal: { tlo: "#0740a2", tlo2: "#055dd3", akcent: "#fba007", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#fba007", wynikTekst: "#0740a2", zegarTlo: "#ffffff", zegarTekst: "#0740a2", linia: rgba("#fba007", 0.7) },
  sp: { tlo: "#2c0305", tlo2: "#800506", akcent: "#f3a31c", akcent2: "#ff5a5f", tekst: "#ffffff", wynikTlo: "#f3a31c", wynikTekst: "#2c0305", zegarTlo: "#c9161d", zegarTekst: "#ffffff", linia: rgba("#f3a31c", 0.65) },
  LM: { tlo: "#050a2b", tlo2: "#0d1a5c", akcent: "#ffffff", akcent2: "#9fb3d9", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#050a2b", zegarTlo: "#1d2f7a", zegarTekst: "#ffffff", linia: rgba("#9fb3d9", 0.6) },
  LE: { tlo: "#121212", tlo2: "#262626", akcent: "#f14d04", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#f14d04", wynikTekst: "#ffffff", zegarTlo: "#ffffff", zegarTekst: "#121212", linia: rgba("#f14d04", 0.6) },
  LK: { tlo: "#0b130d", tlo2: "#18261b", akcent: "#04bf14", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#04bf14", wynikTekst: "#0b130d", zegarTlo: "#ffffff", zegarTekst: "#0b130d", linia: rgba("#04bf14", 0.6) },
};

/** Zbadane barwy identyfikacji rozgrywek centralnych i UEFA (paleta oprawy jest z nich zbudowana). */
const P_ = (plik: string) => { const p = PALETY_LOGO_LIG[plik]; return p ? [...p.barwne, ...p.neutralne] : []; };
export const BARWY_ID: Record<string, { barwy: string[]; zrodlo: string }> = {
  ekstraklasa: { barwy: ["#001fc2", "#0331e7", "#c49a6c", "#ffffff", "#fb2038"], zrodlo: "id:ekstraklasa-2026/27 (logo 100-lecia, ekrany prezentacji 2.06.2026)" },
  l1: { barwy: P_("1liga"), zrodlo: "logo:1liga" }, l2: { barwy: P_("2liga"), zrodlo: "logo:2liga" }, l3: { barwy: P_("3liga"), zrodlo: "logo:3liga" },
  pp: { barwy: P_("pucharpolski"), zrodlo: "logo:pucharpolski" }, ppFinal: { barwy: P_("pucharpolski"), zrodlo: "logo:pucharpolski" },
  sp: { barwy: P_("superpuchar"), zrodlo: "logo:superpuchar" },
  LM: { barwy: [...P_("ligamistrzow"), "#050a2b", "#0d1a5c", "#9fb3d9"], zrodlo: "logo:ligamistrzow + id:uefa-lm (granat, srebro)" },
  LE: { barwy: [...P_("ligaeuropy"), "#121212"], zrodlo: "logo:ligaeuropy (pomarańcz na czerni)" },
  LK: { barwy: [...P_("ligakonferencji"), "#0b130d"], zrodlo: "logo:ligakonferencji (zieleń na czerni)" },
};

/** Paleta rozgrywek wojewódzkich: emblemat ligi/podokręgu, a gdy szary — znak ZPN. Szczebel przesuwa akcent na kolejną barwę
 *  identyfikacji związku, żeby IV liga, okręgówka i klasy A/B/C tego samego ZPN były od siebie odróżnialne. */
/** Zbadane barwy rozgrywek regionalnych: emblemat ligi/podokręgu i znak związku. */
function barwyRegionalne(plik: string | undefined, z: DaneZpn | undefined): { barwy: string[]; zrodlo: string } {
  const plikZ = z ? PLIK_ZNAKU[z.woj] : undefined;
  const b = [...barwyPliku(plik), ...barwyPliku(plikZ)];
  return { barwy: b, zrodlo: [plik ? `logo:${plik}` : "", plikZ && plikZ !== plik ? `znak:${plikZ}` : ""].filter(Boolean).join(" + ") || "brak" };
}
function paletaRegionalna(plik: string | undefined, z: DaneZpn | undefined, przesun: number): { paleta: PaletaOprawy; zrodlo: ZrodloBarw } {
  const wlasne = barwyPliku(plik);
  const plikZ = z ? PLIK_ZNAKU[z.woj] : undefined;
  const zpnB = barwyPliku(plikZ);
  const pod = plik && /_pod_/.test(plik);
  const zrodlo: ZrodloBarw = wlasne.length ? (pod ? "podokreg" : plik === plikZ ? "zpn" : "logo") : zpnB.length ? "zpn" : "domyslna";
  const b = wlasne.length ? wlasne : zpnB;
  if (!b.length) return { paleta: paletaZBarw("#3a4a66"), zrodlo: "domyslna" };
  const gl = b[0], dr = b[1 + (przesun % Math.max(1, b.length - 1))] ?? b[1] ?? (zpnB.find((x) => x !== gl));
  const p = paletaZBarw(gl, dr, { ciemnosc: 0.7 + (przesun % 3) * 0.05, akcentZDrugiej: przesun % 2 === 1 && !!dr });
  return { paleta: p, zrodlo };
}
const PLIK_ZNAKU: Record<string, string> = {
  "małopolskie": "zpn_malopolski", "pomorskie": "zpn_pomorski", "zachodniopomorskie": "zpn_zachodnio", "kujawsko-pomorskie": "zpn_kujawsko",
  "warmińsko-mazurskie": "zpn_warminsko", "podlaskie": "zpn_podlaski", "lubuskie": "zpn_lubuski", "opolskie": "zpn_opolski",
  "dolnośląskie": "zpn_dolnoslaski", "śląskie": "zpn_slaski", "mazowieckie": "zpn_mazowiecki", "podkarpackie": "zpn_podkarpacki",
  "lubelskie": "zpn_lubelski", "świętokrzyskie": "zpn_swietokrzyski", "wielkopolskie": "zpn_wielkopolski", "łódzkie": "zpn_lodzki",
};
export const plikZnakuZpn = (z: DaneZpn) => PLIK_ZNAKU[z.woj];

// ——— style belki (rodziny wg rangi) —————————————————————————————————————————————————————————————————
const T = (waga: "700" | "800" | "900", rozstaw: number, rozmiar: number, kursywa = false) => ({ waga, rozstaw, rozmiar, kursywa });
export const STYLE: Record<string, StylBelki> = {
  ekstraklasa: { ksztalt: "skos", uklad: "pelny", faktura: "gradient", wejscie: "wysuniecie", typografia: T("900", 1, 12), promien: 2, logo: "duze", herby: true, paskiBarw: true },
  l1: { ksztalt: "kapsula", uklad: "pelny", faktura: "plaski", wejscie: "rozwiniecie", typografia: T("900", 0.6, 11.5), promien: 12, logo: "male", herby: true, paskiBarw: true },
  l2: { ksztalt: "prosty", uklad: "zwarty", faktura: "plaski", wejscie: "zanikanie", typografia: T("800", 0.5, 11), promien: 3, logo: "male", herby: true, paskiBarw: true },
  l3: { ksztalt: "prosty", uklad: "zwarty", faktura: "plaski", wejscie: "zanikanie", typografia: T("800", 0.3, 10.5), promien: 2, logo: "male", herby: false, paskiBarw: true },
  iv: { ksztalt: "tabliczka", uklad: "zwarty", faktura: "siatka", wejscie: "zanikanie", typografia: T("800", 0.3, 10.5), promien: 4, logo: "male", herby: true, paskiBarw: false },
  v: { ksztalt: "tabliczka", uklad: "zwarty", faktura: "plaski", wejscie: "zanikanie", typografia: T("800", 0.2, 10.5), promien: 4, logo: "male", herby: false, paskiBarw: true },
  okr: { ksztalt: "tabliczka", uklad: "minimalny", faktura: "plaski", wejscie: "brak", typografia: T("700", 0.2, 10.5), promien: 3, logo: "male", herby: false, paskiBarw: false },
  klasa: { ksztalt: "rec", uklad: "minimalny", faktura: "plaski", wejscie: "brak", typografia: T("700", 0, 10), promien: 4, logo: "male", herby: false, paskiBarw: false },
  pp: { ksztalt: "skos", uklad: "pelny", faktura: "gradient", wejscie: "wysuniecie", typografia: T("900", 0.8, 12), promien: 3, logo: "duze", herby: true, paskiBarw: true },
  ppMlode: { ksztalt: "kapsula", uklad: "zwarty", faktura: "plaski", wejscie: "rozwiniecie", typografia: T("800", 0.5, 11), promien: 10, logo: "male", herby: true, paskiBarw: true },
  ppFinal: { ksztalt: "skos", uklad: "pelny", faktura: "zloto", wejscie: "wysuniecie", typografia: T("900", 1.2, 12.5), promien: 2, logo: "duze", herby: true, paskiBarw: true },
  sp: { ksztalt: "skos", uklad: "pelny", faktura: "zloto", wejscie: "wysuniecie", typografia: T("900", 1, 12), promien: 2, logo: "duze", herby: true, paskiBarw: true },
  uefaElim: { ksztalt: "kapsula", uklad: "zwarty", faktura: "gradient", wejscie: "rozwiniecie", typografia: T("800", 0.8, 11), promien: 12, logo: "male", herby: true, paskiBarw: false },
  uefa: { ksztalt: "kapsula", uklad: "pelny", faktura: "gwiazdy", wejscie: "rozwiniecie", typografia: T("900", 1.2, 12), promien: 14, logo: "duze", herby: true, paskiBarw: false },
  uefaFinal: { ksztalt: "kapsula", uklad: "pelny", faktura: "zloto", wejscie: "rozwiniecie", typografia: T("900", 1.4, 12.5), promien: 14, logo: "duze", herby: true, paskiBarw: false },
  zpnWoj: { ksztalt: "kapsula", uklad: "zwarty", faktura: "plaski", wejscie: "zanikanie", typografia: T("800", 0.4, 11), promien: 8, logo: "male", herby: true, paskiBarw: true },
  zpnFinal: { ksztalt: "kapsula", uklad: "pelny", faktura: "zloto", wejscie: "rozwiniecie", typografia: T("900", 0.6, 11.5), promien: 8, logo: "duze", herby: true, paskiBarw: true },
  okreg: { ksztalt: "tabliczka", uklad: "minimalny", faktura: "plaski", wejscie: "brak", typografia: T("700", 0.2, 10.5), promien: 3, logo: "male", herby: false, paskiBarw: false },
  sparing: { ksztalt: "prosty", uklad: "minimalny", faktura: "plaski", wejscie: "zanikanie", typografia: T("800", 0.3, 10.5), promien: 3, logo: "brak", herby: true, paskiBarw: true },
};
const STYL_SZCZEBLA: Record<Szczebel, string> = { ekstraklasa: "ekstraklasa", "1liga": "l1", "2liga": "l2", "3liga": "l3", "4liga": "iv", "5liga": "v", okregowa: "okr", A: "klasa", B: "klasa", C: "klasa" };
const PRZESUN: Record<Szczebel, number> = { ekstraklasa: 0, "1liga": 0, "2liga": 0, "3liga": 0, "4liga": 0, "5liga": 1, okregowa: 2, A: 3, B: 4, C: 5 };

// ——— etykiety ———————————————————————————————————————————————————————————————————————————————————————
const RZYM = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
/** Znak grupy/podokręgu z nazwy ligi: „GR. II”, „KRAKÓW I”, „ŚLĄSKA (PÓŁNOC)”. */
export function znakLigi(nazwaWewn: string, oficjalna: string, sz: Szczebel): string {
  const g = /gr(?:upa|\.)?\s*([IVX]+|\d+)\b/i.exec(oficjalna) ?? /gr(?:upa|\.)?\s*([IVX]+|\d+)\b/i.exec(nazwaWewn);
  const nawias = /\(([^)]+)\)\s*$/.exec(nazwaWewn)?.[1];
  const etyk: Record<Szczebel, string> = { ekstraklasa: "", "1liga": "", "2liga": "", "3liga": "", "4liga": "IV LIGA", "5liga": "V LIGA", okregowa: "KL. OKRĘGOWA", A: "KLASA A", B: "KLASA B", C: "KLASA C" };
  const grupa = g ? `GR. ${/^\d+$/.test(g[1]) ? RZYM[+g[1]] ?? g[1] : g[1].toUpperCase()}` : "";
  const reg = nawias && !/^gr/i.test(nawias) ? nawias.toUpperCase() : "";
  return [etyk[sz], grupa || reg].filter(Boolean).join(" · ");
}
const wers = (t: string) => t.toUpperCase().replace(/\s+/g, " ").trim();

// ——— tożsamości ————————————————————————————————————————————————————————————————————————————————————
/** Liga (każda grupa każdego szczebla każdego województwa — osobna tożsamość). */
/** zKontekst — związek z meczu (klubów), gdy nazwa ligi nie mówi, czyja jest (ogólne „IV liga”, „Klasa A” w grze bez ścieżki). */
/** Sezon 2026/27 (rok początku) — sezon stulecia Ekstraklasy i partnerów tytularnych lig centralnych znanych z oficjalnych źródeł. */
const SEZON_STULECIA = 2026;
export function tozsamoscLigi(nazwaWewn: string, poziom: number, baraz = false, zKontekst?: DaneZpn, sezon?: number): TozsamoscRozgrywek {
  const tenSezon = sezon == null || sezon === SEZON_STULECIA; // brak sezonu (stare wywołania, testy) — stan 2026/27
  const nazwa = nazwaLigi(nazwaWewn);
  const sz = szczebelLigi(nazwaWewn, poziom);
  const centr = sz === "ekstraklasa" || sz === "1liga" || sz === "2liga" || sz === "3liga";
  const zNazwy = centr ? undefined : zpnLigi(nazwaWewn);
  const z = zNazwy ?? (centr ? undefined : zKontekst);
  const plikWlasny = plikEmblematu(nazwaWewn, poziom);
  // liga bez własnego emblematu i bez regionu w nazwie — znak związku, który ją prowadzi
  const zZnaku = !plikWlasny && !zNazwy && z ? z : undefined;
  const plik = plikWlasny ?? (zZnaku ? plikZnakuZpn(zZnaku) : undefined);
  let paleta: PaletaOprawy, zrodlo: ZrodloBarw;
  if (centr) { paleta = ID[sz === "ekstraklasa" ? "ekstraklasa" : sz === "1liga" ? "l1" : sz === "2liga" ? "l2" : "l3"]; zrodlo = "identyfikacja"; }
  else ({ paleta, zrodlo } = paletaRegionalna(plik, z, PRZESUN[sz]));
  const styl = STYLE[STYL_SZCZEBLA[sz]];
  let znak = baraz ? "BARAŻ" : centr ? (sz === "3liga" ? znakLigi(nazwaWewn, nazwa, sz) : "") : znakLigi(nazwaWewn, nazwa, sz);
  // nazwa handlowa bez regionu („Klasa Okręgowa”, „KEEZA Klasa A”) — dopisz związek, żeby belka mówiła, czyje to rozgrywki
  if (z && !centr && !znak.includes("·") && !z.wzorLigi.test(nazwa) && !new RegExp(z.przymiotnik.slice(0, 5), "i").test(nazwa)) znak = `${znak} · ${z.skrot.toUpperCase()}`;
  const org = sz === "ekstraklasa" ? "Ekstraklasa S.A." : centr ? "PZPN" : z ? z.mian : "ZPN";
  const motyw = sz === "ekstraklasa" ? (tenSezon ? "sezon stulecia ligi" : "najwyższa klasa rozgrywkowa") : sz === "1liga" ? "zaplecze Ekstraklasy" : sz === "2liga" ? "szczebel centralny" : sz === "3liga" ? "szczebel centralny, grupy międzywojewódzkie" : z ? `rozgrywki ${z.dop}` : undefined;
  const br = centr ? BARWY_ID[sz === "ekstraklasa" ? "ekstraklasa" : sz === "1liga" ? "l1" : sz === "2liga" ? "l2" : "l3"] : barwyRegionalne(plik, z);
  const plikOprawy = sz === "ekstraklasa" && tenSezon ? "ekstraklasa_100" : plik; // tylko sezon 2026/27: logo jubileuszowe 100-lecia (assets/ligi/ekstraklasa_100.png); dalej — emblemat ligi
  // szczebel centralny: na nośnikach ZAWSZE pełna nazwa z partnerem tytularnym 2026/27 (także gdy ścieżka nazywa ligę „III liga”)
  const OFICJALNA: Partial<Record<string, string>> = { ekstraklasa: "PKO BP Ekstraklasa", "1liga": "Betclic 1. Liga", "2liga": "Betclic 2. Liga", "3liga": "Betclic 3. Liga" };
  const grupa = sz === "3liga" ? (nazwa.match(/,?\s*gr(?:\.|upa)\s*[IV]+/i)?.[0] ?? "") : "";
  // sesja 7 (#78): partner tytularny 2026/27 dopisywany tylko do nazwy GENERYCZNEJ ligi w tym sezonie; nazwa zmieniona przez roczną
  // aktualizację świata (nowy partner ze źródła) zostaje, jak jest; w innym sezonie bez źródła — nazwa ligi bez partnera
  const generyczna = /^(ekstraklasa|i{1,3}\s*liga|[123]\.\s*liga)\b/i.test(nazwa.trim()) && !/PKO|Betclic/i.test(nazwa);
  const nazwaStad = centr && generyczna && tenSezon ? `${OFICJALNA[sz]}${grupa}` : nazwa;
  return {
    barwyZrodla: br.barwy, zrodloDanych: br.zrodlo, nazwaStadion: wers(nazwaStad),
    klucz: `${baraz ? "baraz" : "liga"}:${nazwaWewn}${zZnaku ? `@${zZnaku.kod}` : ""}`, rodzaj: baraz ? "baraz" : "liga", nazwa, krotka: wers(nazwaStad), znak: znak || undefined, organizator: org,
    logo: zZnaku ? { nazwa: nazwaZnakuZpn(zZnaku) } : plik ? { nazwa: nazwaWewn, poziom } : null, plikLogo: plikOprawy, paleta, zrodloBarw: zrodlo, styl, uroczystosc: sz === "ekstraklasa" ? 1 : 0, motyw, poziom, zpn: z?.kod,
  };
}

export type RundaPPOprawy = "wstepna" | "1/32" | "1/16" | "1/8" | "1/4" | "1/2" | "final";
const ETYKIETA_PP: Record<RundaPPOprawy, string> = { wstepna: "RUNDA WSTĘPNA", "1/32": "1/32 FINAŁU", "1/16": "1/16 FINAŁU", "1/8": "1/8 FINAŁU", "1/4": "ĆWIERĆFINAŁ", "1/2": "PÓŁFINAŁ", final: "FINAŁ" };
/** STS Puchar Polski — oprawa rośnie z rundą: wstępna (platforma związku) → 1/32 → … → finał na PGE Narodowym. */
export function tozsamoscPucharuPolski(runda: RundaPPOprawy): TozsamoscRozgrywek {
  const nr = ["wstepna", "1/32", "1/16", "1/8", "1/4", "1/2", "final"].indexOf(runda);
  const final = runda === "final";
  const p = final ? ID.ppFinal : nr <= 1 ? { ...ID.pp, tlo: miesz(ID.pp.tlo, "#000000", 0.25), wynikTlo: ID.pp.tlo2, wynikTekst: "#ffffff" } : ID.pp;
  return {
    barwyZrodla: BARWY_ID.pp.barwy, zrodloDanych: BARWY_ID.pp.zrodlo, nazwaStadion: "STS PUCHAR POLSKI",
    klucz: `pp:${runda}`, rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", krotka: "STS PUCHAR POLSKI", znak: ETYKIETA_PP[runda], organizator: "PZPN",
    logo: { nazwa: "STS Puchar Polski" }, plikLogo: plikEmblematu("STS Puchar Polski"), paleta: p, zrodloBarw: "identyfikacja",
    styl: final ? STYLE.ppFinal : nr <= 1 ? STYLE.ppMlode : STYLE.pp, uroczystosc: final ? 3 : nr >= 5 ? 2 : nr >= 3 ? 1 : 0,
    motyw: final ? "finał na PGE Narodowym" : nr === 0 ? "runda wstępna — drużyny 2. Ligi i dolnej części 1. Ligi" : nr === 1 ? "wchodzą kluby Ekstraklasy i zdobywcy pucharów ZPN" : "mecz o wszystko — dogrywka i rzuty karne", poziom: 1,
  };
}

/** STS Superpuchar Polski (mistrz Polski — zdobywca STS PP) albo regionalny superpuchar ZPN. */
export function tozsamoscSuperpucharu(z?: DaneZpn, nazwaZpn?: string): TozsamoscRozgrywek {
  if (!z) return { barwyZrodla: BARWY_ID.sp.barwy, zrodloDanych: BARWY_ID.sp.zrodlo, nazwaStadion: "STS SUPERPUCHAR POLSKI", klucz: "sp", rodzaj: "superpuchar", nazwa: "STS Superpuchar Polski", krotka: "STS SUPERPUCHAR POLSKI", znak: "MISTRZ POLSKI — ZDOBYWCA PUCHARU", organizator: "PZPN", logo: { nazwa: "Superpuchar Polski" }, plikLogo: plikEmblematu("Superpuchar Polski"), paleta: ID.sp, zrodloBarw: "identyfikacja", styl: STYLE.sp, uroczystosc: 2, motyw: "jeden mecz o trofeum — przy remisie od razu rzuty karne", poziom: 1 };
  const plik = plikZnakuZpn(z); const { paleta, zrodlo } = paletaRegionalna(plik, z, 1);
  const brs = barwyRegionalne(plik, z);
  return { barwyZrodla: brs.barwy, zrodloDanych: brs.zrodlo, nazwaStadion: wers(nazwaZpn ?? `Superpuchar ${z.dop}`), klucz: `spzpn:${z.kod}`, rodzaj: "superpucharZPN", nazwa: nazwaZpn ?? `Superpuchar ${z.dop}`, krotka: wers(nazwaZpn ?? `Superpuchar ${z.skrot}`), znak: "SUPERPUCHAR", organizator: z.mian, logo: { nazwa: nazwaZnakuZpn(z) }, plikLogo: plik, paleta, zrodloBarw: zrodlo, styl: STYLE.zpnFinal, uroczystosc: 2, motyw: `mistrz IV ligi — zdobywca pucharu ${z.dop}`, poziom: 5, zpn: z.kod };
}

/** Puchar Polski na szczeblu ZPN — etap wojewódzki (runda) — z nazwą i sponsorem pucharu danego związku. */
export function tozsamoscPucharuZpn(z: DaneZpn, rundaPelna: string): TozsamoscRozgrywek {
  const runda = rundaPelna.replace(/\s*Pucharu Polski.*$/i, "").trim() || rundaPelna; // „Półfinał Pucharu Polski Śląskiego ZPN” → „Półfinał”
  const nazwa = nagrodyZpnKod(z.kod)?.pucharWoj?.nazwa ?? z.pucharKrotki;
  const final = /^fina[łl]/i.test(runda.trim()), pol = /półfina/i.test(runda);
  const logoNazwa = /warmi/i.test(z.woj) ? "Wojewódzki Puchar Polski WMZPN" : nazwaZnakuZpn(z); // WMZPN ma własny emblemat WPP
  const plik = plikEmblematu(logoNazwa);
  const { paleta, zrodlo } = paletaRegionalna(plik, z, final ? 2 : 1);
  const brw = barwyRegionalne(plik, z);
  return {
    barwyZrodla: brw.barwy, zrodloDanych: brw.zrodlo, nazwaStadion: wers(nazwa),
    klucz: `ppzpn:${z.kod}:woj:${runda.toLowerCase()}`, rodzaj: "pucharZPN", nazwa, krotka: wers(nazwa), znak: wers(runda), organizator: z.mian,
    logo: { nazwa: logoNazwa }, plikLogo: plik, paleta, zrodloBarw: zrodlo,
    styl: final ? STYLE.zpnFinal : STYLE.zpnWoj, uroczystosc: final ? 2 : pol ? 1 : 0, motyw: final ? `finał — zwycięzca zagra w STS Pucharze Polski` : `etap wojewódzki ${z.dop}`, poziom: 5, zpn: z.kod,
  };
}

/** Etap okręgowy / podokręgowy / strefowy pucharu ZPN — emblemat podokręgu, jeśli gra go ma (Małopolska, Śląsk, Podkarpacie). */
export function tozsamoscPucharuOkregowego(z: DaneZpn, okreg: string, etap = "etap podokręgowy"): TozsamoscRozgrywek {
  const nazwa = nagrodyZpnKod(z.kod)?.pucharWoj?.nazwa ?? z.pucharKrotki;
  const ok = okreg.trim();
  // emblemat podokręgu: ta sama nazwa grupy, po której LogoLigi pokazuje znak podokręgu (Małopolska, Śląsk, Podkarpacie)
  const kandydaci = ok ? [`Klasa A (${ok})`, `Klasa okręgowa (${ok})`, `Klasa A — śląska (${ok})`, `Klasa A — śląska (${ok} 1)`, `Klasa A — podkarpacka (${ok})`, `Klasa A — podkarpacka (${ok} I)`] : [];
  const logoNazwa = kandydaci.find((n) => new RegExp(`^${({ MZPN: "mal", SLA: "sla", PKR: "pkr" } as Record<string, string>)[z.kod] ?? "-"}_pod_`).test(plikEmblematu(n) ?? "")) /* 2.2.0: Krosno w lubuskiem to nie podokręg Krosno */ ?? nazwaZnakuZpn(z);
  const plik = plikEmblematu(logoNazwa) ?? plikZnakuZpn(z);
  const { paleta, zrodlo } = paletaRegionalna(plik, z, 3);
  const bro = barwyRegionalne(plik, z);
  return {
    barwyZrodla: bro.barwy, zrodloDanych: bro.zrodlo, nazwaStadion: wers(nazwa),
    klucz: `ppzpn:${z.kod}:okreg:${ok.toLowerCase() || "—"}`, rodzaj: "pucharOkregowy", nazwa: `${nazwa} — ${etap}${ok ? `, ${ok}` : ""}`, krotka: wers(nazwa), znak: wers(`${etap.replace(/^rundy /, "").replace(/^etap /, "")}${ok ? ` · ${ok}` : ""}`),
    organizator: ok ? `${z.mian} — podokręg ${ok}` : z.mian, logo: { nazwa: logoNazwa }, plikLogo: plik, paleta, zrodloBarw: zrodlo, styl: STYLE.okreg, uroczystosc: 0,
    motyw: `${etap}${ok ? ` (${ok})` : ""} — kluby klas niższych na start`, poziom: 7, zpn: z.kod,
  };
}
export type FazaUefaOprawy = "eliminacje" | "playoff" | "ligowa" | "pucharowa" | "final" | "superpuchar";
const UEFA_NAZWA = { LM: "Liga Mistrzów UEFA", LE: "Liga Europy UEFA", LK: "Liga Konferencji UEFA" } as const;
const UEFA_LOGO = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" } as const;
/** LM / LE / LK — osobno eliminacje (rundy kwalifikacyjne), play-off, faza ligowa, faza pucharowa i finał. */
export function tozsamoscUefa(u: "LM" | "LE" | "LK", faza: FazaUefaOprawy, etykieta?: string): TozsamoscRozgrywek {
  if (faza === "superpuchar") return tozsamoscSuperpucharuUefa();
  const p0 = ID[u];
  const p = faza === "eliminacje" ? { ...p0, tlo: miesz(p0.tlo, "#1a1f2a", 0.35), wynikTlo: p0.tlo2, wynikTekst: "#ffffff" } : faza === "playoff" ? { ...p0, tlo2: miesz(p0.tlo2, p0.akcent, 0.18) } : p0;
  const znak = etykieta ? wers(etykieta) : { eliminacje: "ELIMINACJE", playoff: "RUNDA PLAY-OFF", ligowa: "FAZA LIGOWA", pucharowa: "FAZA PUCHAROWA", final: "FINAŁ" }[faza];
  return {
    barwyZrodla: BARWY_ID[u].barwy, zrodloDanych: BARWY_ID[u].zrodlo, nazwaStadion: wers(UEFA_NAZWA[u]),
    klucz: `${u}:${faza}`, rodzaj: "uefa", nazwa: UEFA_NAZWA[u], krotka: wers(UEFA_NAZWA[u]), znak, organizator: "UEFA", logo: { nazwa: UEFA_LOGO[u] }, plikLogo: plikEmblematu(UEFA_LOGO[u]),
    paleta: { ...p, akcent: czytelna(p.akcent, p.tlo, 3) }, zrodloBarw: "identyfikacja", styl: faza === "eliminacje" ? STYLE.uefaElim : faza === "final" ? STYLE.uefaFinal : STYLE.uefa,
    uroczystosc: faza === "final" ? 3 : faza === "pucharowa" ? 2 : faza === "ligowa" ? 1 : 0,
    motyw: faza === "eliminacje" ? "rundy kwalifikacyjne — dwumecz" : faza === "playoff" ? "dwumecz o fazę ligową" : faza === "ligowa" ? "36 drużyn w jednej tabeli" : faza === "pucharowa" ? "dwumecz — kto dalej?" : "jeden mecz o trofeum", poziom: 1,
  };
}

/** Paczka P3 — Superpuchar UEFA: jeden mecz zwycięzców LM i LE (sierpień, neutralny stadion). Oprawa organizatora (pakiet
 *  UEFA), barwy z identyfikacji OBU rozgrywek, które się spotykają (granat i srebro LM, pomarańcz LE), oryginalny emblemat gry
 *  (engine/superpucharUefa/emblemat — tarcza z pucharem, bez logotypu UEFA). Klucz „SUP:superpuchar” — bez dogrywki. */
export function tozsamoscSuperpucharuUefa(rok?: number): TozsamoscRozgrywek {
  const B = BARWY_SUPERPUCHARU_UEFA;
  const p: PaletaOprawy = { tlo: B.granat, tlo2: B.granat2, akcent: B.pomarancz, akcent2: B.srebro, tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: B.granat, zegarTlo: B.pomarancz, zegarTekst: "#ffffff", linia: rgba(B.srebro, 0.6) };
  return {
    barwyZrodla: [...BARWY_ID.LM.barwy, ...BARWY_ID.LE.barwy], zrodloDanych: "id:uefa-lm + id:uefa-le (spotkanie zwycięzców obu rozgrywek) + emblemat gry", nazwaStadion: "SUPERPUCHAR UEFA",
    klucz: "SUP:superpuchar", rodzaj: "uefa", nazwa: "Superpuchar UEFA", krotka: "SUPERPUCHAR UEFA", znak: rok ? `SIERPIEŃ ${rok}` : "JEDEN MECZ O TROFEUM", organizator: "UEFA",
    logo: null, logoObraz: uriEmblematuSuperpucharuUefa(rok),
    paleta: { ...p, akcent: czytelna(p.akcent, p.tlo, 3) }, zrodloBarw: "identyfikacja", styl: STYLE.uefaFinal, uroczystosc: 3,
    motyw: "zwycięzca Ligi Mistrzów kontra zwycięzca Ligi Europy — remis to od razu rzuty karne", poziom: 1,
  };
}

/** Sparing / mecz towarzyski — bez emblematu rozgrywek, barwy gospodarza. */
export function tozsamoscSparingu(barwaGosp = "#2b4c7e"): TozsamoscRozgrywek {
  return { barwyZrodla: [barwaGosp], zrodloDanych: "barwy gospodarza", nazwaStadion: "MECZ TOWARZYSKI", klucz: "sparing", rodzaj: "sparing", nazwa: "Mecz towarzyski", krotka: "MECZ TOWARZYSKI", znak: "SPARING", organizator: "klub", logo: null, paleta: paletaZBarw(barwaGosp), zrodloBarw: "identyfikacja", styl: STYLE.sparing, uroczystosc: 0, poziom: 9 };
}
