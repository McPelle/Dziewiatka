// KATALOG wszystkich rozgrywek reprezentacji na świecie (FIFA, MKOl, UEFA, CONMEBOL, CAF, AFC, CONCACAF, OFC, turnieje regionalne
// i zaproszeniowe) — od kadr U-15 do pierwszej reprezentacji. Wspólny mechanizm: (rozgrywka, kategoria) → naszywka; (rozgrywka,
// edycja, gospodarze, kategoria) → logo i naszywka EDYCJI (rysunek.ts, edycja.ts). Rozgrywka bez danych w grze i tak ma wpis —
// każda reprezentacja dostaje właściwą naszywkę, nawet gdy dana kategoria pojawi się w grze później.
// Wygląd prawdziwych naszywek (sprawdzone w sieci, opis w scripts/naszywki-reprezentacji/README.md): Liga Narodów UEFA — górna,
// „flagowa” część logo z trójkątami w barwach flag (ruch w górę i w dół = awanse i spadki); European Qualifiers — serce („Play
// with heart”); EURO 2024 — logo turnieju (puchar w pierścieniu z segmentów) bez napisów; MŚ 2026 — puchar przed „26”, wersje jasna
// i ciemna, złota dla byłych mistrzów; el. MŚ 2026 — logo MŚ w podwójnej ramce („box within box”); FIFA „Football Unites the World”
// — okrągła niebieska odznaka kampanii (el. MŚ poza UEFA, MŚ). Pozostałe — styl organizatora (barwy, puchar), bez kopiowania plików.
import type { ReprRodzaj } from "../generatorNaszywek/typy";
import { KATALOG_DODATKOWY } from "./katalogDodatkowy";

export type Org = "FIFA" | "MKOl" | "UEFA" | "CONMEBOL" | "CAF" | "AFC" | "CONCACAF" | "OFC" | "UEFA-CONMEBOL";
export type TypRozgrywki = "turniej" | "eliminacje" | "liga" | "finaly" | "towarzyski" | "kampania" | "wyroznienie";
/** Sposób rysowania (rysunek.ts). */
export type Styl =
  | "fifaMs" | "fifaEl" | "fifaMl" | "fifaK" | "io" | "fifaPuchar" | "fifaSeria" | "futw"
  | "uefaLn" | "uefaEq" | "uefaEuro" | "uefaMl" | "uefaZwyciezca" | "fifaMistrz"
  | "konf" | "konfEl" | "region" | "konfLiga" | "kampania";

/** Kategoria wiekowa (A, U-23 olimpijska, U-21…U-15, K — kobiety). */
export const KATEGORIE_WSZYSTKIE = ["A", "U23", "U21", "U20", "U19", "U18", "U17", "U16", "U15", "K"] as const;
export type KatR = (typeof KATEGORIE_WSZYSTKIE)[number];
export const KONFEDERACJE_R = ["UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"] as const;

/** Cykl własny rozgrywek z katalogu dodatkowego: co ile lat, pierwsza edycja, pula gospodarzy, gospodarze ogłoszeni i kandydaci. */
export interface CyklD { co: number; od: number; pula: string[]; znane?: Record<number, string[]>; kandydaci?: Record<number, string[]> }
export interface RozgrywkaR {
  klucz: string;
  /** nazwa po polsku (UI) */ nazwa: string;
  /** krótka etykieta chipa */ etykieta: string;
  org: Org;
  /** konfederacje drużyn, które w niej grają ("*" — cały świat) */ konf: string[];
  /** kategorie wiekowe */ kat: KatR[];
  typ: TypRozgrywki;
  /** rodzaj meczu w generatorze naszywek (wejście naszywkaMeczu) */ repr: ReprRodzaj;
  /** skrót rozgrywek kontynentalnych (wejście naszywkaMeczu: kontynentalny / eliminacjeKontynentalne) */ skrot?: string;
  /** cykl gospodarzy (engine/gospodarzeTurniejow) */ cykl?: string;
  /** dyscyplina (brak — piłka na trawie) */ dysc?: "futsal" | "plaza";
  /** cykl własny (katalog dodatkowy) */ cyklD?: CyklD;
  styl: Styl;
  /** napisy na logo/naszywce — oficjalna nazwa (po angielsku, jak na odznakach) */ napis: string[];
  /** barwy organizatora [główna, akcent, trzecia] */ barwy: [string, string, string];
  /** kształt pucharu / znaku */ znak?: "uszy" | "kula" | "waza" | "czara" | "gwiazda" | "pilka" | "fala" | "laur";
  /** wariant naszywki */ wariant?: "finaly" | "obronca" | "playoff";
}

const FIFA_B: [string, string, string] = ["#326295", "#d4af37", "#0d1b2a"];
const UEFA_B: [string, string, string] = ["#0b1d4f", "#c0c6d0", "#13a3e0"];
const CONMEBOL_B: [string, string, string] = ["#0d2240", "#d4af37", "#c8102e"];
const CAF_B: [string, string, string] = ["#00733b", "#f2b705", "#c8102e"];
const AFC_B: [string, string, string] = ["#0a3d91", "#c8a24a", "#e4002b"];
const CONCACAF_B: [string, string, string] = ["#111111", "#c99a2e", "#00a3e0"];
const OFC_B: [string, string, string] = ["#0b4f6c", "#00a3ad", "#f5b335"];

const R = (o: RozgrywkaR) => o;
/** Wszystkie rozgrywki (kolejność = kolejność chipów w podglądzie strojów). */
export const KATALOG: RozgrywkaR[] = [
  // ——— mecze towarzyskie i FIFA ———
  R({ klucz: "fifa:tow", nazwa: "Mecz towarzyski", etykieta: "Towarzyski", org: "FIFA", konf: ["*"], kat: [...KATEGORIE_WSZYSTKIE], typ: "towarzyski", repr: "towarzyski", styl: "futw", napis: ["FOOTBALL UNITES", "THE WORLD"], barwy: ["#1d4fa0", "#ffffff", "#0d1b2a"] }),
  R({ klucz: "fifa:seria", nazwa: "FIFA Series", etykieta: "FIFA Series", org: "FIFA", konf: ["*"], kat: ["A"], typ: "towarzyski", repr: "towarzyski", skrot: "FIFA Series", styl: "fifaSeria", napis: ["FIFA", "SERIES"], barwy: FIFA_B, znak: "pilka" }),
  R({ klucz: "fifa:ms", nazwa: "Mistrzostwa Świata", etykieta: "MŚ", org: "FIFA", konf: ["*"], kat: ["A"], typ: "turniej", repr: "turniejMS", cykl: "ms", styl: "fifaMs", napis: ["FIFA WORLD CUP"], barwy: ["#111111", "#d4af37", "#ffffff"], znak: "kula" }),
  R({ klucz: "fifa:elMs", nazwa: "Eliminacje MŚ (strefy CONMEBOL, CAF, AFC, CONCACAF, OFC)", etykieta: "El. MŚ", org: "FIFA", konf: ["CONMEBOL", "CAF", "AFC", "CONCACAF", "OFC"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeMS", cykl: "ms", styl: "fifaEl", napis: ["FIFA WORLD CUP", "QUALIFIERS"], barwy: ["#111111", "#d4af37", "#ffffff"], znak: "kula" }),
  R({ klucz: "fifa:ic", nazwa: "Baraż międzykontynentalny o MŚ", etykieta: "Baraż interkont.", org: "FIFA", konf: ["CONMEBOL", "CAF", "AFC", "CONCACAF", "OFC"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeMS", skrot: "baraż interkont.", cykl: "ms", styl: "fifaEl", napis: ["FIFA WORLD CUP", "PLAY-OFF"], barwy: ["#111111", "#d4af37", "#ffffff"], znak: "kula", wariant: "playoff" }),
  R({ klucz: "fifa:msU20", nazwa: "Mistrzostwa Świata U-20", etykieta: "MŚ U-20", org: "FIFA", konf: ["*"], kat: ["U20"], typ: "turniej", repr: "msU20", cykl: "msu20", styl: "fifaMl", napis: ["FIFA U-20", "WORLD CUP"], barwy: FIFA_B, znak: "kula" }),
  R({ klucz: "fifa:msU17", nazwa: "Mistrzostwa Świata U-17", etykieta: "MŚ U-17", org: "FIFA", konf: ["*"], kat: ["U17"], typ: "turniej", repr: "msU17", cykl: "msu17", styl: "fifaMl", napis: ["FIFA U-17", "WORLD CUP"], barwy: ["#0d1b2a", "#13a3e0", "#d4af37"], znak: "kula" }),
  R({ klucz: "fifa:msK", nazwa: "Mistrzostwa Świata kobiet", etykieta: "MŚ kobiet", org: "FIFA", konf: ["*"], kat: ["K"], typ: "turniej", repr: "kontynentalny", skrot: "MŚ kobiet", cykl: "msk", styl: "fifaK", napis: ["FIFA WOMEN'S", "WORLD CUP"], barwy: ["#5b2a86", "#d4af37", "#ffffff"], znak: "kula" }),
  R({ klucz: "fifa:msU20K", nazwa: "Mistrzostwa Świata U-20 kobiet", etykieta: "MŚ U-20 kobiet", org: "FIFA", konf: ["*"], kat: ["K"], typ: "turniej", repr: "kontynentalny", skrot: "MŚ U-20 kobiet", cykl: "msu20k", styl: "fifaMl", napis: ["FIFA U-20 WOMEN'S", "WORLD CUP"], barwy: ["#3d2a7a", "#e8618c", "#d4af37"], znak: "kula" }),
  R({ klucz: "fifa:msU17K", nazwa: "Mistrzostwa Świata U-17 kobiet", etykieta: "MŚ U-17 kobiet", org: "FIFA", konf: ["*"], kat: ["K"], typ: "turniej", repr: "kontynentalny", skrot: "MŚ U-17 kobiet", cykl: "msu17k", styl: "fifaMl", napis: ["FIFA U-17 WOMEN'S", "WORLD CUP"], barwy: ["#0d1b2a", "#e8618c", "#13a3e0"], znak: "kula" }),
  R({ klucz: "mkol:io", nazwa: "Turniej olimpijski (U-23)", etykieta: "Igrzyska", org: "MKOl", konf: ["*"], kat: ["U23"], typ: "turniej", repr: "olimpijski", cykl: "io", styl: "io", napis: ["OLYMPIC", "FOOTBALL"], barwy: ["#0b3d91", "#d4af37", "#ffffff"], znak: "laur" }),
  R({ klucz: "fifa:arab", nazwa: "Puchar Arabski FIFA", etykieta: "Puchar Arabski", org: "FIFA", konf: ["AFC", "CAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "Puchar Arabski", cykl: "arab", styl: "fifaPuchar", napis: ["FIFA", "ARAB CUP"], barwy: ["#7a1f3d", "#d4af37", "#ffffff"], znak: "czara" }),
  R({ klucz: "fifa:finalissima", nazwa: "Finalissima (CONMEBOL–UEFA)", etykieta: "Finalissima", org: "UEFA-CONMEBOL", konf: ["UEFA", "CONMEBOL"], kat: ["A"], typ: "finaly", repr: "kontynentalny", skrot: "Finalissima", styl: "konf", napis: ["FINALISSIMA"], barwy: ["#0b1d4f", "#d4af37", "#0d2240"], znak: "waza" }),
  // ——— UEFA ———
  R({ klucz: "uefa:ln", nazwa: "Liga Narodów UEFA — faza ligowa (dywizje A, B, C, D)", etykieta: "Liga Narodów", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "liga", repr: "ligaNarodow", styl: "uefaLn", napis: ["UEFA", "NATIONS LEAGUE"], barwy: UEFA_B }),
  R({ klucz: "uefa:lnF", nazwa: "Liga Narodów UEFA — ćwierćfinały, baraże, Final Four", etykieta: "LN — finały", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "finaly", repr: "ligaNarodowFinaly", cykl: "lnf", styl: "uefaLn", napis: ["UEFA", "NATIONS LEAGUE"], barwy: UEFA_B, wariant: "finaly" }),
  R({ klucz: "uefa:lnO", nazwa: "Liga Narodów UEFA — obrońca tytułu", etykieta: "LN — obrońca", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "wyroznienie", repr: "ligaNarodow", styl: "uefaLn", napis: ["UEFA", "NATIONS LEAGUE"], barwy: ["#d9b54a", "#1d1f24", "#ffffff"], wariant: "obronca" }),
  R({ klucz: "uefa:eq", nazwa: "Eliminacje EURO (European Qualifiers)", etykieta: "El. EURO", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeME", cykl: "euro", styl: "uefaEq", napis: ["EUROPEAN", "QUALIFIERS"], barwy: ["#0b1d4f", "#ffffff", "#13a3e0"] }),
  R({ klucz: "uefa:eqMs", nazwa: "Eliminacje MŚ — strefa UEFA (European Qualifiers) i baraże", etykieta: "El. MŚ", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeMS", cykl: "ms", styl: "uefaEq", napis: ["EUROPEAN", "QUALIFIERS"], barwy: ["#0b1d4f", "#ffffff", "#13a3e0"] }),
  R({ klucz: "uefa:euro", nazwa: "EURO — turniej finałowy", etykieta: "EURO", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "turniej", repr: "turniejME", cykl: "euro", styl: "uefaEuro", napis: ["UEFA EURO"], barwy: ["#143cdb", "#c0c6d0", "#ffffff"], znak: "uszy" }),
  R({ klucz: "uefa:elU21", nazwa: "Eliminacje ME U-21 (z barażami)", etykieta: "El. ME U-21", org: "UEFA", konf: ["UEFA"], kat: ["U21"], typ: "eliminacje", repr: "eliminacjeU21", cykl: "meu21", styl: "uefaMl", napis: ["UNDER-21", "QUALIFYING"], barwy: ["#1b2a6b", "#c9ccd6", "#13a3e0"], znak: "uszy" }),
  R({ klucz: "uefa:u21", nazwa: "ME U-21 — turniej finałowy", etykieta: "ME U-21", org: "UEFA", konf: ["UEFA"], kat: ["U21"], typ: "turniej", repr: "turniejU21", cykl: "meu21", styl: "uefaMl", napis: ["UEFA", "UNDER-21"], barwy: ["#1b2a6b", "#c9ccd6", "#13a3e0"], znak: "uszy" }),
  R({ klucz: "uefa:elU19", nazwa: "Eliminacje ME U-19 (runda 1 i 2)", etykieta: "El. ME U-19", org: "UEFA", konf: ["UEFA"], kat: ["U19"], typ: "eliminacje", repr: "eliminacjeU19", cykl: "meu19", styl: "uefaMl", napis: ["UNDER-19", "QUALIFYING"], barwy: ["#22306e", "#c9ccd6", "#2bb673"], znak: "uszy" }),
  R({ klucz: "uefa:u19", nazwa: "ME U-19 — turniej finałowy", etykieta: "ME U-19", org: "UEFA", konf: ["UEFA"], kat: ["U19"], typ: "turniej", repr: "turniejU19", cykl: "meu19", styl: "uefaMl", napis: ["UEFA", "UNDER-19"], barwy: ["#22306e", "#c9ccd6", "#2bb673"], znak: "uszy" }),
  R({ klucz: "uefa:elU17", nazwa: "Eliminacje ME U-17 (runda 1 i 2)", etykieta: "El. ME U-17", org: "UEFA", konf: ["UEFA"], kat: ["U17"], typ: "eliminacje", repr: "eliminacjeU17", cykl: "meu17", styl: "uefaMl", napis: ["UNDER-17", "QUALIFYING"], barwy: ["#2a3a7a", "#c9ccd6", "#f28c28"], znak: "uszy" }),
  R({ klucz: "uefa:u17", nazwa: "ME U-17 — turniej finałowy", etykieta: "ME U-17", org: "UEFA", konf: ["UEFA"], kat: ["U17"], typ: "turniej", repr: "turniejU17", cykl: "meu17", styl: "uefaMl", napis: ["UEFA", "UNDER-17"], barwy: ["#2a3a7a", "#c9ccd6", "#f28c28"], znak: "uszy" }),
  R({ klucz: "uefa:euk", nazwa: "EURO kobiet — turniej finałowy", etykieta: "EURO kobiet", org: "UEFA", konf: ["UEFA"], kat: ["K"], typ: "turniej", repr: "kontynentalny", skrot: "EURO kobiet", cykl: "euk", styl: "uefaEuro", napis: ["UEFA WOMEN'S EURO"], barwy: ["#5b2a86", "#c0c6d0", "#e8618c"], znak: "uszy" }),
  R({ klucz: "uefa:u19K", nazwa: "ME U-19 kobiet — turniej finałowy", etykieta: "ME U-19 kobiet", org: "UEFA", konf: ["UEFA"], kat: ["K"], typ: "turniej", repr: "kontynentalny", skrot: "ME U-19 kobiet", cykl: "meu19k", styl: "uefaMl", napis: ["UEFA WOMEN'S", "UNDER-19"], barwy: ["#3d2a7a", "#c9ccd6", "#e8618c"], znak: "uszy" }),
  R({ klucz: "uefa:u17K", nazwa: "ME U-17 kobiet — turniej finałowy", etykieta: "ME U-17 kobiet", org: "UEFA", konf: ["UEFA"], kat: ["K"], typ: "turniej", repr: "kontynentalny", skrot: "ME U-17 kobiet", cykl: "meu17k", styl: "uefaMl", napis: ["UEFA WOMEN'S", "UNDER-17"], barwy: ["#2a2a6e", "#c9ccd6", "#f28c28"], znak: "uszy" }),
  // ——— CONMEBOL ———
  R({ klucz: "conmebol:copa", nazwa: "Copa América", etykieta: "Copa América", org: "CONMEBOL", konf: ["CONMEBOL", "CONCACAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "Copa América", cykl: "copa", styl: "konf", napis: ["COPA", "AMÉRICA"], barwy: CONMEBOL_B, znak: "waza" }),
  R({ klucz: "conmebol:sudU20", nazwa: "Sudamericano Sub-20", etykieta: "Sudamericano U-20", org: "CONMEBOL", konf: ["CONMEBOL"], kat: ["U20"], typ: "turniej", repr: "kontynentalny", skrot: "Sudamericano U-20", cykl: "sudu20", styl: "konf", napis: ["CONMEBOL", "SUB 20"], barwy: CONMEBOL_B, znak: "waza" }),
  R({ klucz: "conmebol:sudU17", nazwa: "Sudamericano Sub-17", etykieta: "Sudamericano U-17", org: "CONMEBOL", konf: ["CONMEBOL"], kat: ["U17"], typ: "turniej", repr: "kontynentalny", skrot: "Sudamericano U-17", cykl: "sudu17", styl: "konf", napis: ["CONMEBOL", "SUB 17"], barwy: CONMEBOL_B, znak: "waza" }),
  R({ klucz: "conmebol:preo", nazwa: "Preolímpico CONMEBOL (U-23)", etykieta: "Preolímpico", org: "CONMEBOL", konf: ["CONMEBOL"], kat: ["U23"], typ: "eliminacje", repr: "kontynentalny", skrot: "Preolímpico", cykl: "preo", styl: "konf", napis: ["CONMEBOL", "PREOLÍMPICO"], barwy: CONMEBOL_B, znak: "laur" }),
  // ——— CAF ———
  R({ klucz: "caf:pna", nazwa: "Puchar Narodów Afryki", etykieta: "PNA", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "PNA", cykl: "pna", styl: "konf", napis: ["CAF", "AFCON"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:elPna", nazwa: "Eliminacje Pucharu Narodów Afryki", etykieta: "El. PNA", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PNA", cykl: "pna", styl: "konfEl", napis: ["AFCON", "QUALIFIERS"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:chan", nazwa: "Mistrzostwa Afryki Narodów (CHAN)", etykieta: "CHAN", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "CHAN", cykl: "chan", styl: "konf", napis: ["CAF", "CHAN"], barwy: ["#7a1f1f", "#f2b705", "#00733b"], znak: "czara" }),
  R({ klucz: "caf:elChan", nazwa: "Eliminacje CHAN (strefy CAF)", etykieta: "El. CHAN", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "CHAN", cykl: "chan", styl: "konfEl", napis: ["CHAN", "QUALIFIERS"], barwy: ["#7a1f1f", "#f2b705", "#00733b"], znak: "czara" }),
  R({ klucz: "caf:u23", nazwa: "Puchar Narodów Afryki U-23", etykieta: "PNA U-23", org: "CAF", konf: ["CAF"], kat: ["U23"], typ: "turniej", repr: "kontynentalny", skrot: "PNA U-23", cykl: "pnau23", styl: "konf", napis: ["CAF", "U-23 AFCON"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:u20", nazwa: "Puchar Narodów Afryki U-20", etykieta: "PNA U-20", org: "CAF", konf: ["CAF"], kat: ["U20"], typ: "turniej", repr: "kontynentalny", skrot: "PNA U-20", cykl: "pnau20", styl: "konf", napis: ["CAF", "U-20 AFCON"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:u17", nazwa: "Puchar Narodów Afryki U-17", etykieta: "PNA U-17", org: "CAF", konf: ["CAF"], kat: ["U17"], typ: "turniej", repr: "kontynentalny", skrot: "PNA U-17", cykl: "pnau17", styl: "konf", napis: ["CAF", "U-17 AFCON"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:elU23", nazwa: "Eliminacje PNA U-23", etykieta: "El. PNA U-23", org: "CAF", konf: ["CAF"], kat: ["U23"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PNA U-23", cykl: "pnau23", styl: "konfEl", napis: ["U-23 AFCON", "QUALIFIERS"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:elU20", nazwa: "Eliminacje PNA U-20 (turnieje stref)", etykieta: "El. PNA U-20", org: "CAF", konf: ["CAF"], kat: ["U20"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PNA U-20", cykl: "pnau20", styl: "konfEl", napis: ["U-20 AFCON", "QUALIFIERS"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:elU17", nazwa: "Eliminacje PNA U-17 (turnieje stref)", etykieta: "El. PNA U-17", org: "CAF", konf: ["CAF"], kat: ["U17"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PNA U-17", cykl: "pnau17", styl: "konfEl", napis: ["U-17 AFCON", "QUALIFIERS"], barwy: CAF_B, znak: "czara" }),
  R({ klucz: "caf:cosafa", nazwa: "Puchar COSAFA", etykieta: "COSAFA", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "COSAFA", styl: "region", napis: ["COSAFA", "CUP"], barwy: ["#0b4f9c", "#f2b705", "#c8102e"], znak: "czara" }),
  R({ klucz: "caf:cecafa", nazwa: "Puchar CECAFA", etykieta: "CECAFA", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "CECAFA", styl: "region", napis: ["CECAFA", "CUP"], barwy: ["#00733b", "#ffffff", "#c8102e"], znak: "czara" }),
  R({ klucz: "caf:wafu", nazwa: "Puchar Narodów WAFU", etykieta: "WAFU", org: "CAF", konf: ["CAF"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "WAFU", styl: "region", napis: ["WAFU", "CUP OF NATIONS"], barwy: ["#f28c28", "#00733b", "#ffffff"], znak: "czara" }),
  // ——— AFC ———
  R({ klucz: "afc:pa", nazwa: "Puchar Azji", etykieta: "Puchar Azji", org: "AFC", konf: ["AFC"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "Puchar Azji", cykl: "pa", styl: "konf", napis: ["AFC", "ASIAN CUP"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:elPa", nazwa: "Eliminacje Pucharu Azji", etykieta: "El. Pucharu Azji", org: "AFC", konf: ["AFC"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "Pucharu Azji", cykl: "pa", styl: "konfEl", napis: ["ASIAN CUP", "QUALIFIERS"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:u23", nazwa: "Puchar Azji U-23", etykieta: "PA U-23", org: "AFC", konf: ["AFC"], kat: ["U23"], typ: "turniej", repr: "kontynentalny", skrot: "PA U-23", cykl: "pau23", styl: "konf", napis: ["AFC U23", "ASIAN CUP"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:u20", nazwa: "Puchar Azji U-20", etykieta: "PA U-20", org: "AFC", konf: ["AFC"], kat: ["U20"], typ: "turniej", repr: "kontynentalny", skrot: "PA U-20", cykl: "pau20", styl: "konf", napis: ["AFC U20", "ASIAN CUP"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:u17", nazwa: "Puchar Azji U-17", etykieta: "PA U-17", org: "AFC", konf: ["AFC"], kat: ["U17"], typ: "turniej", repr: "kontynentalny", skrot: "PA U-17", cykl: "pau17", styl: "konf", napis: ["AFC U17", "ASIAN CUP"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:elU23", nazwa: "Eliminacje Pucharu Azji U-23", etykieta: "El. PA U-23", org: "AFC", konf: ["AFC"], kat: ["U23"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PA U-23", cykl: "pau23", styl: "konfEl", napis: ["AFC U23", "QUALIFIERS"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:elU20", nazwa: "Eliminacje Pucharu Azji U-20", etykieta: "El. PA U-20", org: "AFC", konf: ["AFC"], kat: ["U20"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PA U-20", cykl: "pau20", styl: "konfEl", napis: ["AFC U20", "QUALIFIERS"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:elU17", nazwa: "Eliminacje Pucharu Azji U-17", etykieta: "El. PA U-17", org: "AFC", konf: ["AFC"], kat: ["U17"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "PA U-17", cykl: "pau17", styl: "konfEl", napis: ["AFC U17", "QUALIFIERS"], barwy: AFC_B, znak: "czara" }),
  R({ klucz: "afc:gulf", nazwa: "Puchar Zatoki Perskiej", etykieta: "Puchar Zatoki", org: "AFC", konf: ["AFC"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "Puchar Zatoki", styl: "region", napis: ["ARABIAN", "GULF CUP"], barwy: ["#0b5d3b", "#d4af37", "#ffffff"], znak: "czara" }),
  R({ klucz: "afc:asean", nazwa: "Mistrzostwa ASEAN", etykieta: "ASEAN", org: "AFC", konf: ["AFC"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "ASEAN", styl: "region", napis: ["ASEAN", "CHAMPIONSHIP"], barwy: ["#0b3d91", "#e4002b", "#f2c500"], znak: "czara" }),
  R({ klucz: "afc:saff", nazwa: "Mistrzostwa SAFF", etykieta: "SAFF", org: "AFC", konf: ["AFC"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "SAFF", styl: "region", napis: ["SAFF", "CHAMPIONSHIP"], barwy: ["#006a4e", "#f28c28", "#ffffff"], znak: "czara" }),
  R({ klucz: "afc:eaff", nazwa: "Mistrzostwa Azji Wschodniej EAFF E-1", etykieta: "EAFF E-1", org: "AFC", konf: ["AFC"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "EAFF E-1", styl: "region", napis: ["EAFF", "E-1"], barwy: ["#c8102e", "#ffffff", "#0b3d91"], znak: "czara" }),
  // ——— CONCACAF ———
  R({ klucz: "concacaf:gc", nazwa: "Złoty Puchar CONCACAF", etykieta: "Złoty Puchar", org: "CONCACAF", konf: ["CONCACAF", "AFC", "CONMEBOL"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "Złoty Puchar", cykl: "gc", styl: "konf", napis: ["GOLD CUP"], barwy: CONCACAF_B, znak: "czara" }),
  R({ klucz: "concacaf:elGc", nazwa: "Eliminacje Złotego Pucharu", etykieta: "El. Złotego Pucharu", org: "CONCACAF", konf: ["CONCACAF"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "Złotego Pucharu", cykl: "gc", styl: "konfEl", napis: ["GOLD CUP", "PRELIMS"], barwy: CONCACAF_B, znak: "czara" }),
  R({ klucz: "concacaf:cnl", nazwa: "Liga Narodów CONCACAF (ligi A, B, C, Play-in, finały)", etykieta: "LN CONCACAF", org: "CONCACAF", konf: ["CONCACAF"], kat: ["A"], typ: "liga", repr: "kontynentalny", skrot: "LN CONCACAF", styl: "konfLiga", napis: ["CONCACAF", "NATIONS LEAGUE"], barwy: ["#0b0f1e", "#00a3e0", "#c99a2e"] }),
  R({ klucz: "concacaf:u20", nazwa: "Mistrzostwa CONCACAF U-20", etykieta: "CONCACAF U-20", org: "CONCACAF", konf: ["CONCACAF"], kat: ["U20"], typ: "turniej", repr: "kontynentalny", skrot: "CONCACAF U-20", cykl: "concu20", styl: "konf", napis: ["CONCACAF", "U-20"], barwy: CONCACAF_B, znak: "czara" }),
  R({ klucz: "concacaf:elU20", nazwa: "Eliminacje mistrzostw CONCACAF U-20", etykieta: "El. CONCACAF U-20", org: "CONCACAF", konf: ["CONCACAF"], kat: ["U20"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "CONCACAF U-20", cykl: "concu20", styl: "konfEl", napis: ["CONCACAF U-20", "QUALIFYING"], barwy: CONCACAF_B, znak: "czara" }),
  R({ klucz: "concacaf:u17", nazwa: "Mistrzostwa CONCACAF U-17 (eliminacje MŚ U-17)", etykieta: "CONCACAF U-17", org: "CONCACAF", konf: ["CONCACAF"], kat: ["U17"], typ: "turniej", repr: "kontynentalny", skrot: "CONCACAF U-17", cykl: "concu17", styl: "konf", napis: ["CONCACAF", "U-17"], barwy: CONCACAF_B, znak: "czara" }),
  // ——— OFC ———
  R({ klucz: "ofc:nc", nazwa: "Puchar Narodów Oceanii (OFC)", etykieta: "Puchar OFC", org: "OFC", konf: ["OFC"], kat: ["A"], typ: "turniej", repr: "kontynentalny", skrot: "Puchar OFC", cykl: "ofc", styl: "konf", napis: ["OFC", "NATIONS CUP"], barwy: OFC_B, znak: "fala" }),
  R({ klucz: "ofc:u19", nazwa: "Mistrzostwa OFC U-19", etykieta: "OFC U-19", org: "OFC", konf: ["OFC"], kat: ["U19"], typ: "turniej", repr: "kontynentalny", skrot: "OFC U-19", cykl: "ofcu19", styl: "konf", napis: ["OFC", "U-19"], barwy: OFC_B, znak: "fala" }),
  R({ klucz: "ofc:u16", nazwa: "Mistrzostwa OFC U-16", etykieta: "OFC U-16", org: "OFC", konf: ["OFC"], kat: ["U17", "U16"], typ: "turniej", repr: "kontynentalny", skrot: "OFC U-16", cykl: "ofcu16", styl: "konf", napis: ["OFC", "U-16"], barwy: OFC_B, znak: "fala" }),
  R({ klucz: "ofc:elNc", nazwa: "Eliminacje Pucharu Narodów OFC", etykieta: "El. Pucharu OFC", org: "OFC", konf: ["OFC"], kat: ["A"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "Pucharu OFC", cykl: "ofc", styl: "konfEl", napis: ["OFC NATIONS CUP", "QUALIFYING"], barwy: OFC_B, znak: "fala" }),
  R({ klucz: "ofc:elU19", nazwa: "Eliminacje mistrzostw OFC U-19", etykieta: "El. OFC U-19", org: "OFC", konf: ["OFC"], kat: ["U19"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "OFC U-19", cykl: "ofcu19", styl: "konfEl", napis: ["OFC U-19", "QUALIFYING"], barwy: OFC_B, znak: "fala" }),
  R({ klucz: "ofc:elU16", nazwa: "Eliminacje mistrzostw OFC U-16", etykieta: "El. OFC U-16", org: "OFC", konf: ["OFC"], kat: ["U17", "U16"], typ: "eliminacje", repr: "eliminacjeKontynentalne", skrot: "OFC U-16", cykl: "ofcu16", styl: "konfEl", napis: ["OFC U-16", "QUALIFYING"], barwy: OFC_B, znak: "fala" }),
  ...KATALOG_DODATKOWY,
  // ——— odznaki wyróżnień i kampanii (nie rozgrywki — w arkuszu i testerze obrazów) ———
  R({ klucz: "fifa:mistrz", nazwa: "Złota odznaka mistrza świata", etykieta: "Mistrz świata", org: "FIFA", konf: ["*"], kat: ["A"], typ: "wyroznienie", repr: "turniejMS", styl: "fifaMistrz", napis: ["WORLD", "CHAMPIONS"], barwy: ["#d4af37", "#6e5410", "#ffffff"], znak: "kula" }),
  R({ klucz: "uefa:zwyciezcaEuro", nazwa: "Odznaka zwycięzcy EURO", etykieta: "Zwycięzca EURO", org: "UEFA", konf: ["UEFA"], kat: ["A"], typ: "wyroznienie", repr: "turniejME", styl: "uefaZwyciezca", napis: ["UEFA EURO", "WINNER"], barwy: ["#d9b54a", "#6e5410", "#ffffff"], znak: "uszy" }),
  R({ klucz: "kampania:RESPECT", nazwa: "Kampania UEFA RESPECT", etykieta: "RESPECT", org: "UEFA", konf: ["UEFA"], kat: [...KATEGORIE_WSZYSTKIE], typ: "kampania", repr: "towarzyski", styl: "kampania", napis: ["RESPECT"], barwy: ["#0b1d4f", "#ffffff", "#13a3e0"] }),
  R({ klucz: "kampania:NO TO RACISM", nazwa: "Kampania UEFA NO TO RACISM", etykieta: "NO TO RACISM", org: "UEFA", konf: ["UEFA"], kat: [...KATEGORIE_WSZYSTKIE], typ: "kampania", repr: "towarzyski", styl: "kampania", napis: ["NO TO", "RACISM"], barwy: ["#111111", "#ffffff", "#c8102e"] }),
  R({ klucz: "kampania:#EQUALGAME", nazwa: "Kampania UEFA #EQUALGAME", etykieta: "#EQUALGAME", org: "UEFA", konf: ["UEFA"], kat: [...KATEGORIE_WSZYSTKIE], typ: "kampania", repr: "towarzyski", styl: "kampania", napis: ["#EQUAL", "GAME"], barwy: ["#0b1d4f", "#ffffff", "#e4002b"] }),
  R({ klucz: "kampania:11.11", nazwa: "Narodowe Święto Niepodległości (mecz towarzyski Polski)", etykieta: "11.11", org: "FIFA", konf: ["UEFA"], kat: [...KATEGORIE_WSZYSTKIE], typ: "kampania", repr: "towarzyski", styl: "kampania", napis: ["11.11"], barwy: ["#d4213d", "#ffffff", "#d4213d"] }),
  R({ klucz: "kampania:FUTW", nazwa: "Kampania FIFA Football Unites the World", etykieta: "FUTW", org: "FIFA", konf: ["*"], kat: [...KATEGORIE_WSZYSTKIE], typ: "kampania", repr: "towarzyski", styl: "futw", napis: ["FOOTBALL UNITES", "THE WORLD"], barwy: ["#1d4fa0", "#ffffff", "#0d1b2a"] }),
];
export const PO_KLUCZU: Record<string, RozgrywkaR> = Object.fromEntries(KATALOG.map((r) => [r.klucz, r]));
/** Rozgrywki meczowe (bez odznak wyróżnień i kampanii). */
export const ROZGRYWKI_MECZOWE = KATALOG.filter((r) => r.typ !== "kampania" && r.typ !== "wyroznienie");

/** Normalizacja kategorii z różnych modułów (U21/U-21, kobiety). */
export function katR(k: string | undefined): KatR {
  const x = (k ?? "A").replace(/-/g, "").toUpperCase();
  return (KATEGORIE_WSZYSTKIE as readonly string[]).includes(x) ? (x as KatR) : x === "W" || /KOB/.test(x) ? "K" : "A";
}
const graWKonf = (r: RozgrywkaR, konf: string) => r.konf.includes("*") || r.konf.some((k) => new RegExp(`(^|[^A-Z])${k}([^A-Z]|$)`).test(konf));

/** Rozgrywki, w których gra reprezentacja kategorii `kat` z konfederacji `konf` (wszystkie, także te, których kadra danej
 *  kategorii jeszcze nie ma w danych gry). Kolejność: towarzyskie, kontynentalne, FIFA. */
export function rozgrywkiDla(kat: string, konf = "UEFA"): RozgrywkaR[] {
  const k = katR(kat);
  return ROZGRYWKI_MECZOWE.filter((r) => !r.dysc && r.kat.includes(k) && graWKonf(r, konf) && !(r.klucz === "uefa:lnO"));
}
