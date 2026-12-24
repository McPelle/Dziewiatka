// RÓWNOWAGA ROZWOJU — te same mnożniki rozwoju treningowego dla klubu gracza i klubów AI (audyt 2026 r7, poz. 291).
//
// Pomiar (scripts/rozwoj-rownowaga/pomiar.ts, sezon samym „Dalej”): ci sami zawodnicy (top 14) rośli w klubie gracza
// +2,1…+3,4 OVR na sezon, a w klubach AI +0,7…+1,4. Przyczyny — mnożniki liczone tylko dla gracza i to bezwzględnie:
// akademia (U-21 ×1,3 nawet przy akademii 0), asystent (1 + poziom × 6%), trener bramkarzy, baza treningowa, mentoring
// weterana, rezerwy (×1,4 dla całej ławki), fokus treningu (×1,2 już przy „Ogólnym”), dopłata fokusu w atrybuty
// (+60% bazy z progiem) i okres przygotowawczy (AI nie rozwijało się wcale).
// Teraz, jak w engine/rownowaga/index.ts (sztab), wszystko liczy się WZGLĘDEM STANDARDU SZCZEBLA i działa na KAŻDY klub:
// klub o sztabie/akademii/bazie jak średnia AI jego ligi = ×1. Przewagę dają decyzje: lepszy specjalista niż u rywali,
// rozbudowana akademia i baza, minuty dla młodych, rezerwy, fokus i intensywność, liczba treningów, trening indywidualny.
import type { Klub, StanGry, Zawodnik } from "../types";
import { poziomSztabuKlubu, standardSztabu, standardySezonu } from "./index";

const aktywny = (k?: Klub) => !!k && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;
/** Poziom akademii klubu (jak sezon.poziomAkademii — bez importu sezon.ts, żeby nie robić cyklu). */
const akademia = (k: Klub) => k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1));
const baza = (k: Klub) => k.obiekty?.baza ?? 0;

type Std = { akademia: number; baza: number };
/** Standard szczebla: średni poziom akademii i bazy treningowej klubów AI danego poziomu (raz na sezon — pierwsze użycie;
 *  pamięć w stanie gry, s.standardySezonu: renoma i obiekty klubów zmieniają się w trakcie sezonu, a po wczytaniu standard
 *  ma być ten sam co w grze bez przerwy). */
export function standardRozwoju(s: StanGry, poziom: number): Std {
  const c = standardySezonu(s);
  let v = c.rozwoj[poziom];
  if (!v) {
    let a = 0, b = 0, n = 0;
    for (const k of Object.values(s.kluby)) {
      if (k.poziom !== poziom || k.id === s.mojKlub || !aktywny(k)) continue;
      n++; a += akademia(k); b += baza(k);
    }
    v = n ? { akademia: a / n, baza: b / n } : { akademia: 1, baza: 0 };
    c.rozwoj[poziom] = v;
  }
  return v;
}

/** Czy w kadrze klubu jest weteran (mentor młodych) — raz na kolejkę. Pamięć kolejki w stanie gry (s.weteraniKolejki):
 *  kadry zmieniają się z dnia na dzień (transfery), więc po wczytaniu w środku kolejki pamięć modułu liczyła od nowa
 *  z innej kadry niż gra bez przerwy. */
export function maWeteranaKlub(s: StanGry, klubId: string): boolean {
  const klucz = `${s.sezon}|${s.kolejka}`;
  if (!s.weteraniKolejki || s.weteraniKolejki.klucz !== klucz) s.weteraniKolejki = { klucz, m: {} };
  const m = s.weteraniKolejki.m;
  let v = m[klubId];
  if (v == null) { v = s.kluby[klubId]?.zawodnicy.some((id) => s.zawodnicy[id]?.cechy?.includes("weteran")) ? 1 : 0; m[klubId] = v; }
  return v === 1;
}

/** P58 (2.1.20): czynnik minut w rozwoju młodych (do 21 lat) — ta sama formuła co dotąd: 0,85 (bez gry) … 1,30 (gra co mecz),
 *  od 4. kolejki; starsi — bez wpływu. Wydzielone, żeby wskaźnik w profilu pokazywał dokładnie wartość silnika. */
export const MINUTY_MIN = 0.85, MINUTY_ZAKRES = 0.45, WIEK_MINUT = 21;
export function mnoznikMinut(s: StanGry, z: Zawodnik, udzial?: number): number {
  if (z.wiek > WIEK_MINUT || s.kolejka < 4) return 1;
  const u = udzial ?? Math.min(1, (z.mecze ?? 0) / Math.max(1, s.kolejka));
  return MINUTY_MIN + MINUTY_ZAKRES * Math.min(1, Math.max(0, u));
}
/** Wskaźnik dla gracza: udział w meczach, czynnik teraz, przy regularnej grze (np. na wypożyczeniu) i przy ławce. */
export function wskaznikRozwojuMinut(s: StanGry, z: Zawodnik): { objety: boolean; udzial: number; teraz: number; regularnie: number; lawka: number; opis: string } {
  const objety = z.wiek <= WIEK_MINUT;
  const udzial = Math.round(Math.min(1, (z.mecze ?? 0) / Math.max(1, s.kolejka)) * 100);
  const teraz = mnoznikMinut(s, z), reg = objety ? MINUTY_MIN + MINUTY_ZAKRES : 1, law = objety ? MINUTY_MIN : 1;
  const opis = !objety ? `od ${WIEK_MINUT + 1} lat minuty nie zmieniają tempa rozwoju treningowego` : s.kolejka < 4 ? "liczy się od 4. kolejki" : teraz >= 1.2 ? "regularna gra przyspiesza rozwój" : teraz <= 0.95 ? "mało minut hamuje rozwój — regularna gra (także na wypożyczeniu w niższej lidze) dałaby więcej" : "część meczów — rozwój w normie";
  return { objety, udzial, teraz: Math.round(teraz * 100) / 100, regularnie: reg, lawka: law, opis };
}

/** Wspólny mnożnik rozwoju treningowego zawodnika (każdy klub): akademia, minuty i mentoring młodych, baza (U-23),
 *  asystent, trener bramkarzy, rezerwy — wszystko względem standardu szczebla klubu. */
export function mnoznikRozwojuKlubu(s: StanGry, z: Zawodnik, c: { graWRezerwach?: boolean; maWeterana?: boolean } = {}): number {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k) return 1;
  const p = k.poziom, std = standardRozwoju(s, p);
  let mn = 1;
  if (z.wiek <= 21) {
    // akademia: ±10% na poziom względem standardu ligi (dawniej gracz ×1,3–1,8 bezwzględnie, AI nic)
    mn *= Math.max(0.8, Math.min(1.3, 1 + 0.1 * (akademia(k) - std.akademia)));
    // minuty: grający młodzieżowiec rośnie szybciej, „ławkowicz” wolniej (dawniej AI wg minut, gracz ×1,25 za XI)
    mn *= mnoznikMinut(s, z);
    // mentoring: weteran w kadrze (dawniej tylko klub gracza)
    if (c.maWeterana ?? maWeteranaKlub(s, k.id)) mn *= 1.08;
  }
  // baza treningowa przy stadionie: +3% na poziom ponad standard (U-23)
  if (z.wiek <= 23) mn *= Math.max(0.9, 1 + 0.03 * (baza(k) - std.baza));
  // asystent trenera i trener bramkarzy — względem standardu szczebla (jak analityk/trener bramkarzy w meczu)
  mn *= (1 + poziomSztabuKlubu(s, k.id, "asystent") * 0.06) / (1 + standardSztabu(s, p, "asystent") * 0.06);
  if (z.poz === "BR") mn *= Math.max(0.85, 1 + (poziomSztabuKlubu(s, k.id, "bramkarzy") - standardSztabu(s, p, "bramkarzy")) * 0.08 * (p >= 6 ? 0.5 : 1));
  // rezerwy: rezerwowy pierwszego zespołu gra mecze w drużynie rezerw (dawniej ×1,4 tylko u gracza)
  if (c.graWRezerwach) mn *= 1.15;
  return mn;
}

/** Klub AI: czy zawodnik gra w rezerwach (klub ma drużynę rezerw, zawodnik zdrowy i rzadko gra w pierwszym zespole). */
export function graWRezerwachAI(s: StanGry, z: Zawodnik): boolean {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k?.rezerwaId || s.kolejka < 4 || z.kontuzja > 0 || z.zawieszenie > 0) return false;
  return (z.mecze ?? 0) / Math.max(1, s.kolejka) < 0.4;
}

/** Okres przygotowawczy klubów AI: ile „tygodni treningu” odpowiada standardowym przygotowaniom (gracz trenuje dzień po
 *  dniu w okres.ts: ok. 0,1 tygodnia na dzień zajęć, ~3/4 dni to zajęcia; amatorzy — V liga i niżej — mają wolne dni). */
export const tygodniePrzygotowanAI = (dniPrzygotowan: number, poziom: number) => Math.max(0, dniPrzygotowan) * 0.075 * (poziom >= 7 ? 0.6 : poziom === 6 ? 0.8 : 1);
/** Łączna długość przygotowań w roku (lato + zima, dni zajęć) przyjęta do kompensaty. */
const DNI_PRZYGOTOWAN_ROK = 70;
/** Kompensata rozwoju w rundach: kalibracja tempa rozwoju (engine/kalibracja.ts) dotyczy całego roku, a liczona była na
 *  kolejkach klubów AI, które nie trenowały w okresie przygotowawczym. Skoro teraz wszyscy trenują też latem i zimą,
 *  tydzień w rundzie waży tyle, by rok (kolejki + przygotowania) dał to samo tempo — bez inflacji OVR ligi. */
export function kompensataPrzygotowan(s: StanGry, poziom: number): number {
  const kolejek = Math.max(10, s.ligi[poziom - 1]?.terminarz.length ?? 30);
  return kolejek / (kolejek + tygodniePrzygotowanAI(DNI_PRZYGOTOWAN_ROK, poziom));
}
