// #38 Tożsamość taktyczna trenerów AI. Każdy szkoleniowiec rywala ma swój „podpis”: ulubione ustawienie, plan B na kryzys,
// plan na faworyta, pressing, wysokość linii obrony, stosunek do młodzieży i elastyczność. Wszystko wynika z osoby (DNA
// trenera, generatorAkcji/trenerAI → charakterTrenera) i realiów szczebla — przechodzi z trenerem do nowego klubu, a nowy
// trener w klubie = nowy styl. Zapis 0 (liczone z DNA); w stanie tylko pamięć zgłoszonych zmian (do wiadomości).
// Wpływ na grę: formacja klubu AI (sezon.ts formacjaAI → silnik, mecz na żywo, puchar, karta meczu, analiza asystenta),
// lekkie przesunięcie nastawienia (hazardzista atakuje, asekurant się cofa), raport skauta i styl rywala na pulpicie.
import { kwestiaOsoby } from "../generatorRozmow/kwestiaOsoby";
import { losDna } from "../dna";
import { charakterTrenera, type CharakterTrenera, type StylTrenera } from "../generatorAkcji/trenerAI";
import type { Klub, Nastawienie, StanGry } from "../types";
import { dopKlubu } from "../odmiana";
import { stanKaruzeli, wiad, wariant } from "./stan";
import { przyNowejGrze } from "../resetModulow";

export type Pressing = "wysoki" | "średni" | "niski";
export interface TozsamoscTrenera {
  trener: string;
  ch: CharakterTrenera;
  ulubiona: string;
  /** ustawienie na kryzys (seria porażek) — więcej asekuracji */
  kryzys: string;
  /** ustawienie na mocniejszego rywala */
  naFaworyta: string;
  pressing: Pressing;
  linia: "wysoka" | "średnia" | "niska";
  /** 0–1: ile szans dostaje młodzież */
  mlodziez: number;
  /** 0–1: jak szybko zmienia plan (uparty ~0,1, analityk ~0,9) */
  elastycznosc: number;
  ryzyko: number;
  styl: StylTrenera;
  opisStylu: string;
  opisMlodziezy: string;
}

// Ustawienia typowe dla stylu (wagi). Klucze FORMACJE silnika (sloty, zgranie) — także formacje sesji 6 (taktykaZespolu, P30).
const FORMACJE_STYLU: Record<StylTrenera, [string, number][]> = {
  posiadanie: [["4-3-3", 3], ["4-2-3-1", 3], ["4-1-4-1", 1.5], ["3-4-3", 1], ["4-4-2 diament", 0.8], ["3-2-4-1", 0.8], ["3-4-2-1", 0.5]],
  kontra: [["4-4-1-1", 2], ["4-5-1", 2], ["5-3-2", 1.5], ["4-2-3-1", 1.2], ["5-4-1", 0.8], ["4-2-2-2", 0.4]],
  dlugie: [["4-4-2", 4], ["4-4-1-1", 1.5], ["5-3-2", 1], ["3-5-2", 0.6]],
  skrzydla: [["4-4-2", 2.5], ["4-3-3", 2], ["4-2-3-1", 2], ["3-4-3", 0.8], ["5-2-3", 0.5]],
  pressing: [["4-3-3", 2.5], ["4-2-3-1", 2], ["3-4-3", 1], ["4-4-2 diament", 1], ["3-5-2", 1], ["3-4-1-2", 0.6], ["4-2-2-2", 1]],
  bezposredni: [["4-4-2", 2.5], ["3-5-2", 2], ["4-4-2 diament", 1], ["3-4-1-2", 0.8], ["4-3-2-1", 0.6], ["4-3-1-2", 0.8]],
};
/** Repertuar ustawień stylu (P33: plan trenera AI na wynik wybiera z niego ustawienie na pogoń). */
export const formacjeStylu = (st: StylTrenera): string[] => (FORMACJE_STYLU[st] ?? []).map(([f]) => f);
const KRYZYS: [string, number][] = [["5-3-2", 2], ["4-5-1", 2], ["5-4-1", 1.5], ["4-1-4-1", 1.5], ["4-4-1-1", 1]];

function wazony(r: () => number, t: [string, number][]): string {
  const suma = t.reduce((a, [, w]) => a + w, 0); let x = r() * suma;
  for (const [f, w] of t) { x -= w; if (x <= 0) return f; }
  return t[t.length - 1][0];
}

const CACHE = new Map<string, TozsamoscTrenera>();
przyNowejGrze(() => CACHE.clear()); // resetModulow: nowa gra / wczytanie zapisu — bez pamięci poprzedniej gry

/** Tożsamość taktyczna trenera klubu (deterministyczna: DNA trenera + szczebel). */
export function tozsamoscTrenera(s: StanGry, klubId: string): TozsamoscTrenera {
  const ch = charakterTrenera(s, klubId);
  const k = s.kluby[klubId];
  const poziom = k?.poziom ?? 6;
  // sesja 2: klucz ze WSZYSTKICH wejść (wiek, rezerwy, nazwisko, charakter) — sam dna|poziom zwracał tożsamość policzoną
  // przy innym wieku/renomie; po wczytaniu (pusta pamięć) wychodziła inna niż w grze bez przerwy
  const klucz = `${ch.dna}|${poziom}|${k?.trenerWiek ?? ""}|${k?.rezerwaId ? 1 : 0}|${k?.trenerImie ?? ""}|${k?.trenerNazwisko ?? ""}|${ch.styl}|${ch.styl2 ?? ""}|${ch.ryzyko}|${ch.temperament}|${ch.elastycznosc ?? ""}|${ch.opis ?? ""}`;
  const c = CACHE.get(klucz); if (c) return c;
  const r = losDna((ch.dna ^ 0x5bd1e995) >>> 0);
  const wiek = k?.trenerWiek ?? 45;
  // niżej (klasa okręgowa i niżej) trójka obrońców i warianty to rzadkość — gra się 4-4-2
  const pula = FORMACJE_STYLU[ch.styl].map(([f, w]) => [f, w * (poziom >= 6 && /^3|5-2-3|diament|4-2-2-2|4-3-1-2/.test(f) ? 0.35 : 1) * (poziom >= 6 && f === "4-4-2" ? 2 : 1)] as [string, number]);
  const ulubiona = wazony(r, pula);
  let kryzys = wazony(r, KRYZYS.map(([f, w]) => [f, w * (ch.ryzyko < 0.35 && f.startsWith("5") ? 1.6 : 1)] as [string, number]));
  if (kryzys === ulubiona) kryzys = ulubiona.startsWith("5") ? "4-5-1" : "5-3-2";
  const naFaworyta = ch.temperament === "hazardzista" ? ulubiona : ch.styl === "kontra" ? (ulubiona.startsWith("5") ? ulubiona : "4-4-1-1") : kryzys;
  const pPress = (ch.styl === "pressing" ? 0.45 : ch.styl2 === "pressing" ? 0.2 : 0) + (ch.styl === "posiadanie" ? 0.15 : 0) + ch.ryzyko * 0.35 + (wiek < 42 ? 0.12 : wiek > 58 ? -0.1 : 0) - (poziom >= 7 ? 0.1 : 0) + (r() - 0.5) * 0.2;
  const pressing: Pressing = pPress > 0.55 ? "wysoki" : pPress < 0.25 ? "niski" : "średni";
  const linia = pressing === "wysoki" || ch.styl === "posiadanie" ? (r() < 0.75 ? "wysoka" : "średnia") : ch.styl === "kontra" || ch.ryzyko < 0.3 ? "niska" : "średnia";
  const mlodziez = Math.max(0, Math.min(1, 0.25 + r() * 0.5 + (wiek < 42 ? 0.12 : wiek > 58 ? -0.12 : 0) + (ch.temperament === "analityk" ? 0.08 : 0) + (k?.rezerwaId ? 0.06 : 0)));
  const opisMlodziezy = mlodziez > 0.66 ? wybor(r, ["stawia na wychowanków", "odważnie wprowadza juniorów", "daje grać młodzieży z akademii"])
    : mlodziez < 0.33 ? wybor(r, ["ufa doświadczonym", "młodzi muszą u niego poczekać", "gra sprawdzonymi zawodnikami"]) : wybor(r, ["młodzieżowca wystawia z przepisu", "młodym daje szanse w pucharze", "rozsądnie miesza młodość z doświadczeniem"]);
  const opisStylu = ch.opis;
  const t: TozsamoscTrenera = { trener: `${k?.trenerImie ?? ""} ${k?.trenerNazwisko ?? ""}`.trim() || "trener", ch, ulubiona, kryzys, naFaworyta, pressing, linia, mlodziez, elastycznosc: ch.elastycznosc, ryzyko: ch.ryzyko, styl: ch.styl, opisStylu, opisMlodziezy };
  if (CACHE.size > 3000) CACHE.clear();
  CACHE.set(klucz, t);
  return t;
}
const wybor = (r: () => number, t: string[]) => t[Math.floor(r() * t.length)];

/** Czy trener jest w trybie kryzysowym (seria porażek; uparty trzyma się planu dłużej, nerwowy reaguje szybciej). */
export function wKryzysie(t: TozsamoscTrenera, k: Klub | undefined): boolean {
  const seria = k?.seria ?? 0;
  if (t.elastycznosc < 0.22) return seria <= -5;
  const prog = t.ch.temperament === "nerwowy" ? -2 : t.elastycznosc > 0.6 ? -3 : -4;
  return seria <= prog;
}
/** Czy rywal to faworyt (mocniejszy o klasę albo w świetnej serii) — analityk/elastyczny trener ustawia się pod niego. */
function faworyt(s: StanGry, klubId: string, rywalId?: string): boolean {
  if (!rywalId) return false;
  const a = s.kluby[klubId], b = s.kluby[rywalId]; if (!a || !b) return false;
  return (b.renoma - a.renoma > 0.18) || ((b.seria ?? 0) >= 4 && b.renoma >= a.renoma - 0.05);
}

/** Ustawienie, którym klub AI zagra (hak: sezon.ts formacjaAI). */
export function formacjaTrenera(s: StanGry, klubId: string, rywalId?: string): string {
  const t = tozsamoscTrenera(s, klubId);
  const k = s.kluby[klubId];
  if (wKryzysie(t, k)) return t.kryzys;
  if (t.elastycznosc >= 0.55 && faworyt(s, klubId, rywalId)) return t.naFaworyta;
  return t.ulubiona;
}

/** Korekta nastawienia klubu AI wg charakteru (hak: sezon.ts nastawienieAI, meczNaZywo nastAI, puchar). */
export function korektaNastawienia(s: StanGry, klubId: string, baza: Nastawienie): Nastawienie {
  if (baza !== "zrownowazone") return baza;
  const t = tozsamoscTrenera(s, klubId);
  if (wKryzysie(t, s.kluby[klubId]) && t.elastycznosc > 0.4) return "obronne";
  if (t.ryzyko > 0.74) return "ofensywne";
  if (t.ryzyko < 0.2) return "obronne";
  return baza;
}

/** Ostatnia zmiana na ławce klubu w tym sezonie (do skauta: „nowy trener od 3 kolejek”). */
export function ostatniaZmiana(s: StanGry, klubId: string) {
  const z = stanKaruzeli(s).zmiany; for (let i = z.length - 1; i >= 0; i--) if (z[i].klubId === klubId) return z[i];
  return undefined;
}

/** Krótki dopisek do stylu rywala (pulpit, analiza asystenta). */
export function dopisekStylu(s: StanGry, klubId: string): string {
  const t = tozsamoscTrenera(s, klubId);
  return `pressing ${t.pressing}${wKryzysie(t, s.kluby[klubId]) ? " · tryb kryzysowy" : ""}`;
}

/** Raport skauta: linie o trenerze rywala. */
export function raportSkautaTrenera(s: StanGry, klubId: string): { etyk: string; wart: string; alarm?: boolean }[] {
  const t = tozsamoscTrenera(s, klubId); const k = s.kluby[klubId];
  const tym = stanKaruzeli(s).tymczasowi[klubId];
  const z = ostatniaZmiana(s, klubId);
  const swiezy = z && z.sezon === s.sezon && s.kolejka - z.kolejka <= 6 ? s.kolejka - z.kolejka : null;
  const out: { etyk: string; wart: string; alarm?: boolean }[] = [];
  out.push({ etyk: "Trener", wart: `${t.trener}${tym ? " (tymczasowo)" : ""}`, alarm: !!tym });
  if (swiezy != null) out.push({ etyk: "Zmiana na ławce", wart: swiezy <= 0 ? "nowy trener — debiut w tym meczu" : `nowy trener od ${swiezy} ${swiezy === 1 ? "kolejki" : "kolejek"} — gra ${formacjaTrenera(s, klubId)}`, alarm: true });
  out.push({ etyk: "Styl", wart: t.opisStylu });
  const teraz = formacjaTrenera(s, klubId, s.mojKlub);
  out.push({ etyk: "Ulubione ustawienie", wart: teraz === t.ulubiona ? t.ulubiona : `${t.ulubiona} (na nas: ${teraz})` });
  if (wKryzysie(t, k)) out.push({ etyk: "Po serii porażek", wart: `przeszedł na ${t.kryzys} — więcej asekuracji`, alarm: true });
  else out.push({ etyk: "W kryzysie przechodzi na", wart: t.kryzys });
  out.push({ etyk: "Pressing / linia obrony", wart: `${t.pressing} / ${t.linia}` });
  out.push({ etyk: "Młodzież", wart: t.opisMlodziezy });
  out.push({ etyk: "Reakcje w meczu", wart: t.elastycznosc > 0.65 ? "szybko zmienia plan, reaguje na nasze zmiany" : t.elastycznosc < 0.3 ? "trzyma się planu do końca" : `goni wynik od ok. ${t.ch.ofensywaOd}. minuty` });
  return out;
}

/** Słowa trenera rywala przy zmianie ustawienia po serii porażek (pkt 47 cz. 2: ten sam trener nie powtarza cytatu). */
const CYTATY_KRYZYS = ["najpierw nie tracić bramek", "zero z tyłu, potem zobaczymy", "musimy przestać tracić gole", "spokój zaczyna się od obrony",
  "na razie liczy się każdy punkt", "wracamy do podstaw", "lepiej brzydko wygrać niż ładnie przegrać", "trzeba zamknąć środek"] as const;
const KRYZYS_TXT = [
  "po {n} porażkach z rzędu {kto} zmienia ustawienie na {f} — „{cytat}”",
  "{kto} reaguje na serię {n} porażek: {f}, więcej ludzi za linią piłki",
  "w zespole {klubD} koniec eksperymentów — po {n} porażkach {kto} przestawia zespół na {f}",
  "{kto} po {n} przegranych sięga po plan awaryjny: {f}",
];
const POWROT_TXT = [
  "{kto} wraca do swojego {f} — kryzys w zespole {klubD} zażegnany",
  "po przełamaniu {kto} znów gra swoje {f}",
  "{klub} odbił się od dna, {kto} wraca do ulubionego {f}",
];
const NOWY_TXT = [
  "nowy trener {kto} wprowadza w zespole {klubD} {f}, pressing {p}",
  "{kto} od pierwszego treningu w zespole {klubD} ustawia zespół w {f} ({styl})",
  "w zespole {klubD} nowe porządki: {kto} gra {f}, {mlodziez}",
];
const wstaw = (t: string, d: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, x) => d[x] ?? "");

/** Co kolejkę: wykrywa zmiany stylu w klubach ligi gracza (nowy trener, kryzys, powrót) i informuje skrzynkę. */
export function tydzienTozsamosci(s: StanGry) {
  const moj = s.kluby[s.mojKlub]; if (!moj) return;
  const liga = s.ligi[moj.poziom - 1]; if (!liga) return;
  const k = stanKaruzeli(s); let ile = 0;
  for (const id of liga.kluby) {
    if (id === s.mojKlub || !s.kluby[id]) continue;
    const t = tozsamoscTrenera(s, id); const kl = s.kluby[id];
    const kryz = wKryzysie(t, kl);
    const f = kryz ? t.kryzys : t.ulubiona;
    const tid = kl.trenerId ?? t.trener;
    const st = k.ustawienia[id];
    k.ustawienia[id] = { f, t: tid, kryzys: kryz };
    if (!st || ile >= 2 || s.zwolniony) continue;
    const d = { kto: t.trener, klub: kl.nazwa, klubD: dopKlubu(kl.nazwa), /* łowca N11: „w zespole Zagłębia Lubin” */ f, p: t.pressing, styl: t.opisStylu, mlodziez: t.opisMlodziezy, n: String(Math.abs(kl.seria ?? 0)) };
    let tekst: string | null = null;
    if (st.t !== tid) tekst = wstaw(wariant(s, "toz.nowy", NOWY_TXT), d);
    else if (kryz && !st.kryzys) { const w = wariant(s, "toz.kryzys", KRYZYS_TXT); tekst = wstaw(w, w.includes("{cytat}") ? { ...d, cytat: kwestiaOsoby(s, `trenerKryzys|${t.trener}`, CYTATY_KRYZYS) } : d); } // pkt 47: ten sam trener — inne słowa
    else if (!kryz && st.kryzys && (kl.seria ?? 0) > 0) tekst = wstaw(wariant(s, "toz.powrot", POWROT_TXT), d);
    if (tekst) { ile++; wiad(s, `📋 Taktyka rywali: ${tekst[0].toUpperCase()}${tekst.slice(1)}.`); }
  }
}
