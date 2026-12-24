// Stan rozbudowanego treningu klubowego w zapisie gry (`s.planTreningu`) — plan tygodnia (szablon + jednostki dni),
// monitoring obciążeń (sRPE, ACWR, wellness, sen), plany indywidualne, mentorzy, raporty asystenta, licznik tygodnia
// (SFG, przygotowanie pod rywala → mecz). Moduł CZYSTY: importuje tylko typy — może go czytać silnik meczu (mecz.ts)
// bez cykli importów. Stare zapisy: pole opcjonalne, tworzone przy pierwszym użyciu (`stanTreningu`), naprawiane
// w migracji (`migrujTrening`).
import type { StanGry } from "../types";
import type { CelTreningu } from "./katalogUm";

/** Jednostka treningowa dnia (plan tygodnia). „auto” = dzień wg mikrocyklu sztabu. */
export type KodJednostki = "auto" | "odnowa" | "sila" | "wytrzymalosc" | "szybkosc" | "aktywacja" | "taktyka" | "rywal" | "sfg"
  | "technika" | "finalizacja" | "male_gry" | "mentalny" | "prewencja" | "wolne";
export type KodSzablonu = "auto" | "klasyczny" | "dwa_mecze" | "tapering" | "rozwojowy" | "taktyczny" | "przerwa" | "amatorski" | "wlasny";

/** Monitoring jednego zawodnika: wykładnicze średnie obciążeń (ostre 7 dni / przewlekłe 28 dni), dziś, wellness, sen. */
export interface RekObc {
  a: number;     // obciążenie ostre (EWMA ~7 dni), j.u. (minuty × RPE) na dzień
  c: number;     // obciążenie przewlekłe (EWMA ~28 dni)
  d: number;     // dzisiejsze obciążenie (sumowane w ciągu dnia; zamykane następnego dnia)
  w: number;     // wellness 0–100 (ankieta poranna: sen, zmęczenie, bolesność, stres, nastrój)
  sen: number;   // sen w godzinach (×10)
  m: number;     // licznik meczów przy ostatnim zamknięciu dnia (wykrywa mecz rozegrany wczoraj)
  h: number[];   // obciążenie dzienne z ostatnich 28 dni (/10, zaokr.)
  bol?: number;  // bolesność mięśni (DOMS) 0–10
  mikro?: number; // mikrourazy / przeciążenia zgłaszane fizjoterapeucie (licznik sezonu)
}

export interface LicznikTygodnia {
  k: string;        // klucz tygodnia (sezon-licznik poniedziałku)
  sfg: number;      // minuty stałych fragmentów (atak + obrona)
  rywal: number;    // minuty przygotowania pod rywala (wideo, taktyka 11 na 11 pod przeciwnika)
  takt: number;     // minuty taktyki ogólnej
  mental: number;   // minuty treningu mentalnego
  sesje: number;    // sesje boiskowe
  min: number;      // minuty zajęć (bez odnowy)
  au: number;       // suma obciążeń drużyny (średnia na zawodnika)
  urazy: number;    // urazy treningowe
  obecni: number; zdrowi: number; // frekwencja
  kary: number;     // kary regulaminowe (zł)
  koszt: number;    // koszty treningu (wynajem hali/orlika/balonu, psycholog, światło)
  wyr: Record<string, number>; // wyróżnienia na zajęciach (zawodnik tygodnia)
  um: Record<string, number>;  // minuty ćwiczeń wg umiejętności (co trenowaliśmy)
}

export interface WpisHistorii { k: string; data: string; au: number; acwr: number; well: number; frek: number; urazy: number; ovr: number; sfg: number; rywal: number }
export interface RaportTygodnia { k: string; data: string; tytul: string; wpisy: string[] }

export interface StanTreningu {
  v: 1;
  szablon: KodSzablonu;
  auto: boolean;                                   // asystent dobiera szablon co tydzień (auto-plan)
  dni: Partial<Record<number, KodJednostki>>;      // własne jednostki wg dnia tygodnia (0 = pon.)
  mezo: boolean;                                   // periodyzacja 3:1 (trzy tygodnie budowania, tydzień rozładowania)
  mezoStart?: number;                              // licznikDni początku mezocyklu
  obc: Record<string, RekObc>;
  ost?: number;                                    // licznikDni ostatniego zamknięcia dnia obciążeń
  tydz: LicznikTygodnia;
  hist: WpisHistorii[];                            // tygodniowa historia drużyny (max 40)
  snap?: { k: string; at: Record<string, string>; u: Record<string, number> }; // umiejętności na początku tygodnia
  ovrHist: Record<string, number[]>;               // OVR zawodnika co tydzień (max 26) — wykres rozwoju
  indyw: Record<string, { um: CelTreningu; od: number; p?: number }>; // plany indywidualne (dowolna umiejętność z karty)
  fokusUm?: CelTreningu;                           // fokus drużyny na jedną umiejętność (uzupełnia fokus tygodnia)
  snapy?: { k: string; at: Record<string, string>; pod?: Record<string, number> }[]; // migawki tygodniowe (zmiany na karcie)
  mentor: Record<string, string>;                  // młody → mentor
  psycholog: boolean;                              // współpraca z psychologiem sportowym (trening mentalny)
  prewencja: boolean;                              // program prewencyjny (rozgrzewka „11+”, nordyckie) w każdym treningu
  raporty: RaportTygodnia[];                       // raporty asystenta (max 8)
  otwarty?: number;                                // licznikDni ostatniego otwartego treningu dla kibiców
  karySezon: Record<string, number>;               // kary regulaminowe w sezonie (id → zł)
  sezonKar?: number;
}

export const nowyLicznik = (k: string): LicznikTygodnia => ({ k, sfg: 0, rywal: 0, takt: 0, mental: 0, sesje: 0, min: 0, au: 0, urazy: 0, obecni: 0, zdrowi: 0, kary: 0, koszt: 0, wyr: {}, um: {} });

export function nowyStanTreningu(): StanTreningu {
  return { v: 1, szablon: "auto", auto: false, dni: {}, mezo: false, obc: {}, tydz: nowyLicznik(""), hist: [], ovrHist: {}, indyw: {}, mentor: {}, psycholog: false, prewencja: false, raporty: [], karySezon: {} };
}

/** Stan treningu (tworzony przy pierwszym użyciu). */
export function stanTreningu(s: StanGry): StanTreningu {
  const st = (s as { planTreningu?: StanTreningu }).planTreningu;
  if (st && st.v === 1) return st;
  const n = nowyStanTreningu();
  (s as { planTreningu?: StanTreningu }).planTreningu = n;
  return n;
}
/** Odczyt bez tworzenia (silnik meczu, UI). */
export const stanTreninguOdczyt = (s: StanGry): StanTreningu | undefined => (s as { planTreningu?: StanTreningu }).planTreningu;

/** Naprawa / uzupełnienie stanu ze starych zapisów i wersji rozwojowych (brakujące pola, zawodnicy spoza kadry). */
export function migrujTrening(s: StanGry): void {
  const st = (s as { planTreningu?: Partial<StanTreningu> }).planTreningu;
  if (!st) {
    if ((s.kluby[s.mojKlub]?.zawodnicy ?? []).some((id) => s.zawodnicy[id]?.treningIndywidualny)) { stanTreningu(s); migrujTrening(s); }
    return;
  }
  const n = nowyStanTreningu();
  for (const k of Object.keys(n) as (keyof StanTreningu)[]) if ((st as Record<string, unknown>)[k] === undefined) (st as Record<string, unknown>)[k] = n[k] as unknown;
  st.v = 1;
  const tydz = st.tydz as LicznikTygodnia;
  for (const k of Object.keys(n.tydz) as (keyof LicznikTygodnia)[]) if ((tydz as unknown as Record<string, unknown>)[k] === undefined) (tydz as unknown as Record<string, unknown>)[k] = n.tydz[k] as unknown;
  // sprzątanie wpisów zawodników spoza kadry — tylko co tydzień (tydzien.ts), nie przy wczytaniu: wczytanie w środku tygodnia
  // usuwało plan wcześniej niż gra bez przerwy (zapis i wczytanie zmieniały stan — test 4 karier, scripts/zapis-migracje)
  // dawny trening indywidualny na grupę atrybutów → plan na najważniejszą umiejętność tej grupy (dowolna umiejętność z karty)
  for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) {
    const z = s.zawodnicy[id]; const g = z?.treningIndywidualny;
    if (!z || !g) continue;
    if (!(st.indyw as Record<string, unknown>)[id]) { const k = GLOWNA_GRUPY[g]; if (k && !(k === "ref" && z.poz !== "BR")) (st.indyw as StanTreningu["indyw"])[id] = { um: k, od: s.licznikDni ?? 0, p: 0 }; }
    z.treningIndywidualny = null;
  }
}
/** Najważniejsza umiejętność dawnej grupy atrybutów (migracja treningu indywidualnego). */
export const GLOWNA_GRUPY: Record<string, CelTreningu> = { br: "ref", obr: "odb", czy: "ust", pod: "podK", dry: "dryb", str: "wyk", szy: "szyb", fiz: "sila", prz: "przyw" };

/** Usuwa wpisy zawodników, którzy odeszli z klubu (transfer, koniec kariery). */
export function sprzatnijTrening(s: StanGry): void {
  const st = stanTreninguOdczyt(s); if (!st) return;
  const kadra = new Set(s.kluby[s.mojKlub]?.zawodnicy ?? []);
  for (const id of Object.keys(st.obc)) if (!kadra.has(id)) delete st.obc[id];
  for (const id of Object.keys(st.indyw)) if (!kadra.has(id)) delete st.indyw[id];
  for (const id of Object.keys(st.ovrHist)) if (!kadra.has(id)) delete st.ovrHist[id];
  for (const [m, w] of Object.entries(st.mentor)) if (!kadra.has(m) || !kadra.has(w)) delete st.mentor[m];
}

/** ACWR (stosunek obciążeń ostrych do przewlekłych) zawodnika; 1 = obciążenie zgodne z tym, do czego jest przygotowany. */
export function acwr(r: RekObc | undefined): number {
  if (!r) return 1;
  // Pełna historia: obciążenie 7 dni (z dzisiejszym) / średnia tygodniowa z 28 dni (model sprzężony, jak w klubach —
  // stabilny w rytmie tygodnia meczowego). Krótsza historia: średnie wykładnicze.
  if (r.h.length >= 21) {
    const n = r.h.length;
    let a = r.d / 10, c = 0;
    for (let i = n - 6; i < n; i++) a += r.h[i];
    for (let i = Math.max(0, n - 28); i < n; i++) c += r.h[i];
    c = (c + r.d / 10) / Math.min(28, n + 1) * 7;
    return c > 2 ? a / c : a > 6 ? 1.6 : 1;
  }
  return r.c > 20 ? r.a / r.c : r.a > 60 ? 1.6 : 1;
}
