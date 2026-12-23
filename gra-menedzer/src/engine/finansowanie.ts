// P88 (2.1.22, sesja 2): finansowanie dłużne klubu gracza — kredyt bankowy, pożyczka od właściciela, faktoring wpływów z praw TV
// — z ryzykiem dla licencji.
// KROK 0 — źródło (organ: PZPN): Podręcznik Licencyjny dla klubów Ekstraklasy na sezon 2026/2027 i następne (załącznik do
// uchwały Zarządu PZPN nr VI/133 z 10.12.2025), pkt 12.3 „Zasada Kapitału Własnego Netto”: kapitał własny netto = aktywa
// minus wszystkie zobowiązania (12.3.2), musi być wykazany na 31 grudnia (12.3.1, 12.3.3 — nowy bilans do 31 marca); do kapitału
// można wliczyć pożyczki podporządkowane wobec wszystkich innych zobowiązań przez co najmniej 12 miesięcy i nieoprocentowane
// (12.3.4); przy ujemnym kapitale ocenia się poprawę o co najmniej 10% (12.3.5 c). Kryteria szczebli 1–4 w grze — ten sam test.
// MODEL (bez przepisu, oznaczone w UI): kapitał własny netto w grze = kasa klubu − saldo kredytów − zaliczka faktoringowa
// (pożyczka właściciela podporządkowana i nieoprocentowana się nie odejmuje — pkt 12.3.4); oprocentowanie kredytu, limit
// kredytu (25% planowanych przychodów sezonu), liczba rat, prowizja faktoringu i jego zaliczka (do 80% pozostałych wpływów TV).
import type { StanGry } from "./types";
import { budzetKlubu, wlascicielKlubu, prawaTV } from "./generatorFinansow/budzet";
import { kolejekKlubu } from "./generatorFinansow/budzet";
import { wplac } from "./ksiegaFinansow/ksiega";

export const OPROCENTOWANIE_KREDYTU = 0.095; // MODEL: rocznie
export const LIMIT_KREDYTU = 0.25;           // MODEL: część planowanych przychodów sezonu
export const PROWIZJA_FAKTORINGU = 0.03;     // MODEL: od zaliczki
export const ZALICZKA_FAKTORINGU = 0.8;      // MODEL: część pozostałych wpływów TV sezonu
export const ZRODLO_LICENCJI = "Podręcznik Licencyjny PZPN 2026/27, pkt 12.3 (kapitał własny netto), 12.3.4 (pożyczki podporządkowane)";

export interface Kredyt { kwota: number; saldo: number; rata: number; ratPozostalo: number; odSezon: number }
export interface PozyczkaWlasciciela { kwota: number; saldo: number; podporzadkowana: true; odSezon: number; odKolejka: number }
export interface Faktoring { zaliczka: number; doSplaty: number; sezon: number }
export interface StanFinansowania { kredyty: Kredyt[]; pozyczki: PozyczkaWlasciciela[]; faktoring?: Faktoring }
type ZF = StanGry & { finansowanie?: StanFinansowania };
export const finansowanie = (s: StanGry): StanFinansowania => ((s as ZF).finansowanie ??= { kredyty: [], pozyczki: [] });

const przychodyPlan = (s: StanGry) => { const k = s.kluby[s.mojKlub]; if (!k) return 0; try { return budzetKlubu(s, k).przychody.reduce((a, p) => a + p.kwota, 0); } catch { return 0; } };
const kolejekDoKonca = (s: StanGry) => { const k = s.kluby[s.mojKlub]; return k ? Math.max(0, kolejekKlubu(s, k) - s.kolejka) : 0; };

/** Kapitał własny netto (MODEL na kasie gry): kasa − kredyty − zaliczka faktoringowa; pożyczka właściciela (podporządkowana) nie odejmuje. */
export function kapitalWlasnyNetto(s: StanGry): number {
  const k = s.kluby[s.mojKlub]; if (!k) return 0; const f = finansowanie(s);
  return Math.round(k.kasa - f.kredyty.reduce((a, x) => a + x.saldo, 0) - (f.faktoring?.doSplaty ?? 0));
}

export interface OfertyFinansowania { kredytMax: number; rataNaKwote: (kw: number) => { rata: number; rat: number; odsetki: number }; pozyczkaMozliwa: boolean; faktoringMax: number; powodBrakuPozyczki?: string }
/** Co klub może dziś wziąć. */
export function oferty(s: StanGry): OfertyFinansowania {
  const k = s.kluby[s.mojKlub]; const f = finansowanie(s);
  const zadluzenie = f.kredyty.reduce((a, x) => a + x.saldo, 0);
  const kredytMax = Math.max(0, Math.round((przychodyPlan(s) * LIMIT_KREDYTU - zadluzenie) / 10_000) * 10_000);
  const rat = Math.max(4, kolejekDoKonca(s) + (k ? kolejekKlubu(s, k) : 30)); // spłata do końca następnego sezonu (MODEL)
  const rataNaKwote = (kw: number) => { const odsetki = Math.round(kw * OPROCENTOWANIE_KREDYTU * (rat / Math.max(1, k ? kolejekKlubu(s, k) : 30))); return { rata: Math.round((kw + odsetki) / rat), rat, odsetki }; };
  const wl = k ? wlascicielKlubu(k) : "stowarzyszenie";
  const pozyczkaMozliwa = wl === "inwestor" || wl === "spolka";
  const tvReszta = k && k.poziom <= 2 ? Math.round(prawaTV(s, k) * kolejekDoKonca(s) / Math.max(1, kolejekKlubu(s, k))) : 0;
  return { kredytMax, rataNaKwote, pozyczkaMozliwa, faktoringMax: f.faktoring ? 0 : Math.round(tvReszta * ZALICZKA_FAKTORINGU / 10_000) * 10_000,
    ...(pozyczkaMozliwa ? {} : { powodBrakuPozyczki: wl === "samorzad" ? "klub gminny — gmina finansuje dopłatami, nie pożyczką właścicielską" : "stowarzyszenie nie ma właściciela-inwestora" }) };
}

export function wezKredyt(s: StanGry, kwota: number): string | null {
  const o = oferty(s); if (kwota <= 0 || kwota > o.kredytMax) return "Bank nie udzieli takiej kwoty (limit wg planowanych przychodów).";
  const { rata, rat } = o.rataNaKwote(kwota);
  finansowanie(s).kredyty.push({ kwota, saldo: rata * rat, rata, ratPozostalo: rat, odSezon: s.sezon });
  wplac(s, s.mojKlub, kwota, "finansowanie"); return null;
}
export function wezPozyczkeWlasciciela(s: StanGry, kwota: number): string | null {
  const o = oferty(s); if (!o.pozyczkaMozliwa) return o.powodBrakuPozyczki ?? "Brak właściciela, który może pożyczyć.";
  if (kwota <= 0) return "Podaj kwotę.";
  finansowanie(s).pozyczki.push({ kwota, saldo: kwota, podporzadkowana: true, odSezon: s.sezon, odKolejka: s.kolejka });
  wplac(s, s.mojKlub, kwota, "finansowanie"); return null;
}
export function wezFaktoring(s: StanGry): string | null {
  const o = oferty(s); if (o.faktoringMax <= 0) return "Brak wpływów TV do sfinansowania (albo faktoring już trwa).";
  const z = o.faktoringMax, prow = Math.round(z * PROWIZJA_FAKTORINGU);
  finansowanie(s).faktoring = { zaliczka: z, doSplaty: z, sezon: s.sezon };
  wplac(s, s.mojKlub, z - prow, "finansowanie"); return null;
}

/** Co kolejkę (klub gracza): rata kredytu; faktor zabiera wpływ TV kolejki, aż odzyska zaliczkę. Zwraca komunikaty. */
export function rozliczFinansowanieKolejki(s: StanGry, tvKolejki: number): string[] {
  const out: string[] = []; const f = finansowanie(s);
  for (const kr of f.kredyty) { if (kr.ratPozostalo <= 0) continue; const r = Math.min(kr.rata, kr.saldo); wplac(s, s.mojKlub, -r, "finansowanie"); kr.saldo -= r; kr.ratPozostalo--; if (kr.ratPozostalo <= 0 || kr.saldo <= 0) out.push("🏦 Kredyt spłacony w całości."); }
  f.kredyty = f.kredyty.filter((x) => x.saldo > 0 && x.ratPozostalo > 0);
  if (f.faktoring && tvKolejki > 0) { const r = Math.min(f.faktoring.doSplaty, tvKolejki); wplac(s, s.mojKlub, -r, "finansowanie"); f.faktoring.doSplaty -= r; if (f.faktoring.doSplaty <= 0) { f.faktoring = undefined; out.push("📺 Faktoring rozliczony — wpływy z praw TV znów trafiają do klubu."); } }
  return out;
}

/** Spłata pożyczki właściciela: dopiero po 12 miesiącach podporządkowania (pkt 12.3.4) — wcześniej przestałaby liczyć się do kapitału. */
export function splacPozyczke(s: StanGry, i: number): string | null {
  const p = finansowanie(s).pozyczki[i]; const k = s.kluby[s.mojKlub]; if (!p || !k) return "Brak pożyczki.";
  if (s.sezon - p.odSezon < 1 || (s.sezon - p.odSezon === 1 && s.kolejka < p.odKolejka)) return "Pożyczka podporządkowana — spłata możliwa po 12 miesiącach (Podręcznik Licencyjny, pkt 12.3.4).";
  if (k.kasa < p.saldo) return "Za mało pieniędzy na spłatę.";
  wplac(s, s.mojKlub, -p.saldo, "finansowanie"); finansowanie(s).pozyczki.splice(i, 1); return null;
}

/** Braki licencyjne z kapitału własnego (do brakiLicencyjne: kryteria finansowe). */
export function brakKapitalu(s: StanGry): string | null {
  const kw = kapitalWlasnyNetto(s); if (kw >= 0) return null;
  const k = s.kluby[s.mojKlub]; if (k && k.kasa < 0 && !finansowanie(s).kredyty.length && !finansowanie(s).faktoring) return null; // ujemne saldo bez długu — już osobny brak (kasa < 0)
  return `ujemny kapitał własny netto (${kw.toLocaleString("pl-PL")} zł po odjęciu kredytów i faktoringu) — pkt 12.3 Podręcznika Licencyjnego`;
}
