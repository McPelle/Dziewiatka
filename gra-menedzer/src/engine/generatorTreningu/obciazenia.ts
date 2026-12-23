// Monitoring obciążeń treningowych (Twoja kadra): sRPE (minuty × RPE w skali Borga CR-10), obciążenie ostre (7 dni)
// i przewlekłe (28 dni) jako średnie wykładnicze (EWMA), ACWR i strefy ryzyka, poranna ankieta wellness (sen,
// bolesność mięśni, nastrój), mikrourazy, obciążenie meczowe, okres przejściowy (urlop) i przygotowawczy, powrót po
// urazie etapami (RTP: leczenie → trening indywidualny → pełny trening).
// Metodyka: sRPE (Foster 2001), ACWR i „sweet spot” 0,8–1,3 / strefa ryzyka > 1,5 (Gabbett 2016; Hulin 2016), EWMA
// (Williams 2017). Monitoring zależy od szczebla: Ekstraklasa — GPS i pulsometry na każdym treningu, aplikacja
// wellness; III–IV liga — pulsometry, ankieta RPE; amatorzy — trener „na oko” (o ile nie ma trenera przygotowania).
import type { StanGry, Zawodnik } from "../types";
import { poziomSztabu } from "../sztab";
import { etapUrazu, ustawWplywObciazen } from "../urazy";
import { um } from "../umiejetnosci";
import { profilPoza } from "./frekwencja";
import { losZ } from "./los";
import { acwr, stanTreningu, stanTreninguOdczyt, type RekObc, type StanTreningu } from "./stan";
import type { DzienTreningu, Sesja, Szczebel } from "./typy";

const LA = 2 / (7 + 1), LC = 2 / (28 + 1); // współczynniki EWMA: 7 i 28 dni

/** Typowe dzienne obciążenie (j.u.) w tygodniu meczowym — start monitoringu i okres przygotowawczy. */
export function typoweObciazenie(poziom: number): number {
  return poziom <= 2 ? 420 : poziom <= 3 ? 380 : poziom <= 5 ? 300 : poziom <= 6 ? 220 : 180; // tydzień: zajęcia × ~85 min × RPE ~5 + mecz ~675 j.u., z frekwencją szczebla
}
const szczebel = (poziom: number): Szczebel => (poziom <= 3 ? "pro" : poziom <= 5 ? "polpro" : "amator");

/** Poziom monitoringu: 3 — GPS, pulsometry i aplikacja wellness; 2 — pulsometry i ankieta RPE; 1 — ankieta RPE
 *  (trener przygotowania fizycznego); 0 — trener ocenia „na oko”. */
export function poziomMonitoringu(s: StanGry): 0 | 1 | 2 | 3 {
  const p = s.kluby[s.mojKlub]?.poziom ?? 9;
  const kond = poziomSztabu(s, "kondycja"), an = poziomSztabu(s, "analityk");
  if (p <= 2) return 3;
  if (p <= 3) return kond > 0 || an > 0 ? 3 : 2;
  if (p <= 5) return kond >= 2 ? 2 : 1;
  return kond >= 3 ? 2 : kond > 0 ? 1 : 0;
}
export const NAZWA_MONITORINGU = ["trener na oko", "ankieta RPE po treningu", "pulsometry i ankieta wellness", "GPS, pulsometry i aplikacja wellness"];

function rekord(st: StanTreningu, z: Zawodnik, poziom: number): RekObc {
  let r = st.obc[z.id];
  if (!r) {
    const t = typoweObciazenie(poziom) * (z.kontuzja > 0 ? 0.4 : 1);
    r = st.obc[z.id] = { a: t, c: t, d: 0, w: 72, sen: 75, m: z.mecze ?? 0, h: [] };
  }
  return r;
}

/** Dodaje obciążenie (j.u.) do dzisiejszego dnia zawodnika. */
export function dodajObciazenie(s: StanGry, z: Zawodnik, au: number): void {
  const st = stanTreningu(s);
  const r = rekord(st, z, s.kluby[s.mojKlub]?.poziom ?? 9);
  r.d += Math.max(0, au);
}

/** Obciążenie zawodnika w sesji (j.u. = minuty × RPE): bramkarze — blok bramkarski + rozgrzewka/SFG/wyciszenie. */
export function obciazenieSesji(ses: Sesja, z: Zawodnik): number {
  const br = z.poz === "BR";
  let au = 0;
  for (const b of ses.bloki) {
    if (b.grupa === "grajacy" && ses.typ === "odnowa") { au += b.min * b.rpe; continue; }
    if (br ? (b.grupa === "bramkarze" || ["rozgrzewka", "wyciszenie", "sfg"].includes(b.kat)) : b.grupa !== "bramkarze") au += b.min * b.rpe;
  }
  return au;
}

/** Codzienne zamknięcie obciążeń (wołane na początku każdego dnia gry — dzien.ts): wczorajsze obciążenie (trening,
 *  mecz, rehabilitacja, urlop) → EWMA, ACWR, ankieta wellness i sen na dziś. Zwraca wpisy do wiadomości (rzadko). */
export function dzienObciazen(s: StanGry, data: Date): string[] {
  const k = s.kluby[s.mojKlub];
  if (!k) return [];
  const st = stanTreningu(s);
  const dzis = s.licznikDni ?? 0;
  if (st.ost === dzis) return [];
  const pierwszy = st.ost == null;
  st.ost = dzis;
  const poz = k.poziom;
  const sz = szczebel(poz);
  const typ = typoweObciazenie(poz);
  // okres przejściowy (urlop) i przygotowawczy — bez generatora dnia: obciążenie wg fazy okresu
  let okresAU: number | null = null;
  if (s.okres) {
    const o = s.okres as { start: string; dniUrlopu: number; dniPrzygotowan: number };
    const ile = Math.floor((data.getTime() - new Date(new Date(o.start).setHours(0, 0, 0, 0)).getTime()) / 864e5);
    okresAU = ile < o.dniUrlopu ? -1 : typ * (sz === "pro" ? 1.25 : sz === "polpro" ? 1.1 : 1); // przygotowania: zawodowcy 2 jednostki dziennie, amatorzy 3–4 treningi + sparing
  }
  const wpisy: string[] = [];
  const zs = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  for (const z of zs) {
    const r = rekord(st, z, poz);
    // mecz od ostatniego zamknięcia (ligowy, pucharowy, europejski): wyjściowa jedenastka ~90 min, zmiennicy ~25 min
    const mecz = (z.mecze ?? 0) > r.m && !pierwszy;
    if (mecz) r.d += (s.taktyka.sklad.includes(z.id) ? 90 : 25) * (poz <= 3 ? 8 : 7.5);
    r.m = z.mecze ?? 0;
    if (okresAU != null && r.d === 0) {
      if (okresAU < 0) r.d = um(z, "prof") >= 60 ? 60 : 0; // urlop: profesjonaliści biegają wg rozpiski od trenera przygotowania
      else r.d = z.kontuzja > 0 ? 120 : okresAU * (0.85 + losZ("okresAU", z.id, dzis)() * 0.3);
    }
    if (z.kontuzja > 0 && r.d === 0) {
      const e = etapUrazu(s, z); // RTP: leczenie → trening indywidualny → pełny trening z drużyną
      r.d = e?.etap === "pełny trening" ? typ * 0.75 : e?.etap === "trening indywidualny" ? typ * 0.4 : 30;
    }
    const wczoraj = r.d;
    if (!pierwszy) {
      r.a += LA * (wczoraj - r.a);
      r.c += LC * (wczoraj - r.c);
      r.h.push(Math.round(wczoraj / 10)); if (r.h.length > 28) r.h.splice(0, r.h.length - 28);
    }
    r.d = 0;
    // ankieta wellness i sen
    const R = losZ("wellness", z.id, dzis);
    const prof = sz === "amator" || sz === "polpro" ? profilPoza(s, z, data) : null;
    let sen = (sz === "pro" ? 7.9 : sz === "polpro" ? 7.3 : 6.9) + (z.wiek <= 21 ? 0.2 : 0) + (R() - 0.5) * 1.4;
    if (prof?.dziecko) sen -= 0.6; if (prof?.zmiany) sen -= 0.5; if (prof?.student) sen -= 0.2;
    // P64: zawodnik z prowadzonym planem snu i diety (smaczki/dieta: sen faktyczny, średnia 7 dni) — ankieta pokazuje ten sen
    { const zs = zrodloSnu?.(s, z); if (zs != null) sen = zs + (R() - 0.5) * 0.6; }
    if (mecz) sen -= 0.7; // po meczu (zwłaszcza wieczornym) adrenalina i podróż — krótszy sen
    sen = Math.max(4.5, Math.min(9.5, sen));
    const bol = Math.max(0, Math.min(10, wczoraj / 95 + (mecz ? 2.5 : 0) - 1 + (R() - 0.5) * 2));
    const x = acwr(r);
    let w = 72 + (sen - 7.3) * 7 - bol * 2 + ((z.morale ?? 60) - 60) * 0.2 - Math.max(0, x - 1.3) * 35 + (R() - 0.5) * 10 - (z.kontuzja > 0 ? 10 : 0);
    w = Math.max(15, Math.min(100, w));
    r.sen = Math.round(sen * 10); r.bol = Math.round(bol * 10) / 10; r.w = Math.round(w);
    // mikrourazy / przeciążenia (zgłoszenia do fizjoterapeuty) — rzadko, gdy ACWR wysoki i słaba ankieta
    if (z.kontuzja === 0 && x > 1.5 && w < 50 && R() < 0.06) {
      r.mikro = (r.mikro ?? 0) + 1;
      if (poziomMonitoringu(s) >= 1) wpisy.push(`🩺 ${z.imie ? `${z.imie[0]}. ` : ""}${z.nazwisko} zgłasza fizjoterapeucie ból ${R() < 0.5 ? "mięśnia dwugłowego" : R() < 0.5 ? "pachwiny" : "łydki"} (przeciążenie — obciążenie ostre ${Math.round(x * 100)}% przewlekłego). Sztab zaleca lżejsze zajęcia.`);
    }
  }
  return wpisy;
}

/** Mnożnik ryzyka urazu z obciążeń (ACWR + wellness); po powrocie z urazu połowa efektu (resztę liczy urazy.ryzykoNawrotu). */
export function ryzykoObciazen(s: StanGry, z: Zawodnik): number {
  const r = stanTreninguOdczyt(s)?.obc[z.id];
  if (!r) return 1;
  const x = acwr(r);
  // Amatorzy (bez monitoringu): nieregularne treningi to norma — bazowy model urazów już to zawiera, więc „niedotrenowanie”
  // waży mniej, a skoki obciążeń (powrót po kilku opuszczonych tygodniach) nadal podnoszą ryzyko.
  const amator = (s.kluby[s.mojKlub]?.poziom ?? 1) >= 6;
  let m = x < 0.8 ? 1 + (0.8 - x) * (amator ? 0.1 : 0.3) : x <= 1.3 ? 1 : 1 + (x - 1.3) * (amator ? 1.0 : 1.4);
  if (r.w < 50) m *= 1 + (50 - r.w) / 100;
  m = Math.min(2.4, m);
  if (z.powrotPoUrazie != null && m > 1) m = 1 + (m - 1) * 0.5;
  return m / (amator ? KAL_OBC.normRyzykaAmator : KAL_OBC.normRyzyka);
}

ustawWplywObciazen(ryzykoObciazen);
/** P64: źródło snu z planu diety i snu zawodnika (rejestruje smaczki/dieta.ts — bez cyklu importów). */
let zrodloSnu: ((s: StanGry, z: Zawodnik) => number | null) | null = null;
export function ustawZrodloSnu(f: ((s: StanGry, z: Zawodnik) => number | null) | null) { zrodloSnu = f; } // P53: ten sam mnożnik działa na rodzaj urazu w meczu i na treningu (urazy.ts: losujUraz)

/** P53: ryzyko urazu zawodnika z obciążeń + zalecenie sztabu (ten sam odczyt w obu karierach; dokładność wg monitoringu). */
export function ryzykoUrazuZawodnika(s: StanGry, z: Zawodnik): { acwr: number; strefa: ReturnType<typeof strefaAcwr>; mnoznik: number; wellness: number; zalecenie: string; monitoring: number } | null {
  const r = stanTreninguOdczyt(s)?.obc[z.id]; if (!r) return null;
  const x = acwr(r), st = strefaAcwr(x), mn = ryzykoObciazen(s, z), mon = poziomMonitoringu(s);
  const zalecenie = st.kod === "ryzyko" ? "lżejsze zajęcia i dłuższa regeneracja — skok obciążeń, rośnie ryzyko urazu mięśniowego"
    : st.kod === "uwaga" ? "pilnować objętości — obciążenie powyżej strefy bezpiecznej"
    : st.kod === "nisko" ? "trening uzupełniający — za mało bodźców, po powrocie do gry ryzyko urazu"
    : r.w < 50 ? "słaby wellness (sen, zmęczenie) — dzień odnowy" : "obciążenie w normie";
  return { acwr: Math.round(x * 100) / 100, strefa: st, mnoznik: Math.round(mn * 100) / 100, wellness: Math.round(r.w), zalecenie, monitoring: mon };
}

/** Czy sztab (monitoring ≥ 2) zdejmuje zawodnika z części zajęć (przeciążenie). */
export function przeciazony(s: StanGry, z: Zawodnik): boolean {
  const r = stanTreninguOdczyt(s)?.obc[z.id];
  return !!r && poziomMonitoringu(s) >= 2 && (acwr(r) > 1.5 || r.w < 42);
}

/** Kalibracja (scripts/trening/balans.ts): średni mnożnik ryzyka w typowym sezonie ≈ 1 (urazy bez zmian, dopóki plan
 *  nie przeciąża zawodników). */
export const KAL_OBC = { normRyzyka: 1.04, normRyzykaAmator: 1.12, jakoscSr: 50 };

/** Jakość treningu zawodnika dziś (mnożnik rozwoju): osobowość (profesjonalizm, ambicja), wellness, warunki
 *  (murawa, pogoda, hala, oświetlenie). Średnio ≈ 1 — różnicuje, nie przyspiesza rozwoju całej ligi. */
export function jakoscTreningu(s: StanGry, z: Zawodnik, plan: DzienTreningu): { mn: number; warunki: number } {
  const osob = 1 + ((um(z, "prof") * 0.6 + um(z, "ambic") * 0.4) - KAL_OBC.jakoscSr) / 260;
  const r = stanTreninguOdczyt(s)?.obc[z.id];
  const well = r ? 1 + (r.w - 70) / 450 : 1;
  const warunki = warunkiTreningu(plan);
  return { mn: Math.max(0.75, Math.min(1.25, osob * well * warunki)), warunki };
}
/** Jakość treningu obecnych — znormalizowana średnią zespołu (różnicuje zawodników: pracowity rośnie szybciej niż
 *  leniwy), a warunki dnia (murawa, pogoda, hala) działają na wszystkich. Średnio w sezonie ≈ 1. */
export function jakoscZespolu(s: StanGry, obecni: Zawodnik[], plan: DzienTreningu): Map<string, number> {
  const w = warunkiTreningu(plan);
  const surowe = obecni.map((z) => [z.id, jakoscTreningu(s, z, plan).mn / w] as const);
  const sr = surowe.length ? surowe.reduce((a, [, v]) => a + v, 0) / surowe.length : 1;
  return new Map(surowe.map(([id, v]) => [id, Math.max(0.75, Math.min(1.25, (v / sr) * w))]));
}
export function warunkiTreningu(plan: DzienTreningu): number {
  let w = 1.02; // dobre warunki — lekko powyżej 1, żeby średnia sezonu (z jesienią i zimą) wyszła ≈ 1
  const b = plan.boisko.kod;
  if (!plan.przeniesienie) w *= b === "twardy" ? 0.97 : b === "grzaski" ? 0.95 : b === "zalany" || b === "zasniezony" || b === "zmrozony" ? 0.92 : 1;
  else w *= 0.97; // hala, orlik, sala — mniejsze pole, inne nawierzchnie
  const p = plan.pogoda;
  if (p.kod === "upal") w *= 0.95; else if (p.temp <= -5) w *= 0.95; else if (p.kod === "ulewa") w *= 0.96; else if (p.kod === "wiatr") w *= 0.98;
  if (plan.ciemno && plan.szczebel === "amator") w *= 0.98;
  return w;
}

export interface PodsumowanieObc { acwr: number; well: number; sen: number; przeciazeni: { z: Zawodnik; x: number; w: number }[]; niedotrenowani: { z: Zawodnik; x: number }[]; mikro: number }
/** Podsumowanie monitoringu kadry (UI, raport tygodnia). */
export function podsumowanieObciazen(s: StanGry): PodsumowanieObc | null {
  const st = stanTreninguOdczyt(s); if (!st) return null;
  const zs = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && !!st.obc[z.id]);
  if (!zs.length) return null;
  const zdrowi = zs.filter((z) => z.kontuzja === 0);
  const L = zdrowi.length ? zdrowi : zs;
  const sr = (f: (z: Zawodnik) => number) => L.reduce((a, z) => a + f(z), 0) / L.length;
  return {
    acwr: sr((z) => acwr(st.obc[z.id])), well: sr((z) => st.obc[z.id].w), sen: sr((z) => st.obc[z.id].sen / 10),
    przeciazeni: zdrowi.map((z) => ({ z, x: acwr(st.obc[z.id]), w: st.obc[z.id].w })).filter((x) => x.x > 1.5 || x.w < 45).sort((a, b) => b.x - a.x),
    niedotrenowani: zdrowi.map((z) => ({ z, x: acwr(st.obc[z.id]) })).filter((x) => x.x < 0.75).sort((a, b) => a.x - b.x),
    mikro: zs.reduce((a, z) => a + (st.obc[z.id].mikro ?? 0), 0),
  };
}

/** Strefa ACWR do UI: kolor i opis. */
export function strefaAcwr(x: number): { kod: "nisko" | "ok" | "uwaga" | "ryzyko"; opis: string } {
  if (x < 0.8) return { kod: "nisko", opis: "niedotrenowanie" };
  if (x <= 1.3) return { kod: "ok", opis: "optymalnie" };
  if (x <= 1.5) return { kod: "uwaga", opis: "podwyższone" };
  return { kod: "ryzyko", opis: "ryzyko urazu" };
}
