// Indywidualizacja treningu: plan indywidualny na KONKRETNĄ umiejętność (także słabsza noga, rzuty wolne, gra głową,
// bramkarskie z trenerem bramkarzy), praca z mentorem (doświadczony zawodnik → młody), psycholog sportowy (trening
// mentalny: koncentracja, opanowanie, odporność na presję). Działa w dni treningowe, dla obecnych na zajęciach.
import type { StanGry, Zawodnik } from "../types";
import { poziomSztabu } from "../sztab";
import { DEF_UM, GRUPY_WIDOCZNE, IDX, WAGI_POZ, pozSZaw, rozwinCecheUkryta, rozwinUmiejetnosc, um, type KluczUm } from "../umiejetnosci";
import { ileIndywidualnych, limitIndywidualnych } from "../trening";
import { losZ } from "./los";
import { KATALOG, PODAT, WSZYSTKIE_CELE, celNiedostepny, grupaCelu, opisCelu, rozwinCel, type CelTreningu } from "./katalogUm";
import { stanTreningu, stanTreninguOdczyt } from "./stan";
import { imieINazwisko } from "../odmiana";

/** Cele planu indywidualnego: KAŻDA umiejętność z karty zawodnika (także osobowość, słabsza noga, podatność na kontuzje). */
export const UM_INDYWIDUALNE: CelTreningu[] = WSZYSTKIE_CELE;

/** Opis ćwiczeń planu indywidualnego (raport, UI) — z katalogu ćwiczeń umiejętności. */
export function opisPlanu(k: CelTreningu, _br?: boolean): string { return opisCelu(k); }

export function ilePlanow(s: StanGry): number { return Object.keys(stanTreninguOdczyt(s)?.indyw ?? {}).length; }
/** Limit planów indywidualnych (wspólny z dawnym treningiem indywidualnym na grupę atrybutów). */
export function limitPlanow(s: StanGry): number { return limitIndywidualnych(s) + 1 + (poziomSztabu(s, "bramkarzy") > 0 ? 1 : 0); }

export function ustawPlanIndywidualny(s: StanGry, id: string, k: CelTreningu | null): string | null {
  const z = s.zawodnicy[id];
  if (!z || z.klubId !== s.mojKlub) return "To nie jest Twój zawodnik.";
  const st = stanTreningu(s);
  if (!k) { delete st.indyw[id]; return null; }
  if (!st.indyw[id] && ilePlanow(s) + ileIndywidualnych(s) >= limitPlanow(s) + limitIndywidualnych(s)) return `Sztab nie obejmie więcej planów indywidualnych (${limitPlanow(s)}). Zatrudnij lepszego asystenta albo zakończ inny plan.`;
  if (k === "slabN" && um(z, "slabN") >= 5) return "Ten zawodnik gra obiema nogami równie dobrze.";
  const nie = celNiedostepny(z, k); if (nie) return nie;
  if (k === PODAT && (z.podatnosc ?? 1) <= 0.801) return "Ten zawodnik jest wyjątkowo odporny na urazy — prewencja nic już nie poprawi.";
  st.indyw[id] = { um: k, od: s.licznikDni ?? 0, p: 0 };
  return null;
}

/** Mentor: doświadczony zawodnik (27+, min. 5 lat starszy) opiekuje się młodym (≤ 23). Maks. 4 pary, mentor ≤ 2 podopiecznych. */
export function ustawMentora(s: StanGry, mlodyId: string, mentorId: string | null): string | null {
  const st = stanTreningu(s);
  if (!mentorId) { delete st.mentor[mlodyId]; return null; }
  const m = s.zawodnicy[mentorId], y = s.zawodnicy[mlodyId];
  if (!m || !y || m.klubId !== s.mojKlub || y.klubId !== s.mojKlub) return "Obaj muszą być w Twojej kadrze.";
  if (y.wiek > 23) return "Mentora przydziela się młodym (do 23 lat).";
  if (m.wiek < 27 || m.wiek - y.wiek < 5) return "Mentor powinien być doświadczonym zawodnikiem (27+, kilka lat starszym).";
  if (!st.mentor[mlodyId] && Object.keys(st.mentor).length >= 4) return "Sztab prowadzi już cztery pary mentorskie.";
  if (Object.entries(st.mentor).filter(([a, b]) => b === mentorId && a !== mlodyId).length >= 2) return "Ten zawodnik ma już dwóch podopiecznych.";
  st.mentor[mlodyId] = mentorId;
  return null;
}
/** Kandydaci na mentora dla młodego (najlepsi: profesjonalizm, przywództwo, ta sama formacja). */
export function kandydaciMentora(s: StanGry, mlody: Zawodnik): Zawodnik[] {
  return (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((m): m is Zawodnik => !!m && m.id !== mlody.id && m.wiek >= 27 && m.wiek - mlody.wiek >= 5)
    .sort((a, b) => ocenaMentora(b, mlody) - ocenaMentora(a, mlody));
}
export function ocenaMentora(m: Zawodnik, y: Zawodnik): number {
  return um(m, "prof") * 0.4 + um(m, "przyw") * 0.35 + um(m, "zesp") * 0.15 + (m.poz === y.poz ? 12 : 0) + Math.min(10, (m.mecze ?? 0) / 20);
}

const wiekMn = (w: number) => (w <= 20 ? 1.5 : w <= 23 ? 1.2 : w <= 27 ? 0.9 : w <= 31 ? 0.6 : 0.35);

/** Dzień treningowy: plany indywidualne, mentorzy, psycholog, słabsza noga z ćwiczeń. `udzial` = część tygodnia (0–1). */
export function indywidualneDnia(s: StanGry, obecni: Zawodnik[], udzial: number, slabaNogaMin: number, klucz: string): string[] {
  const st = stanTreninguOdczyt(s);
  const wpisy: string[] = [];
  const asyst = poziomSztabu(s, "asystent"), trBr = poziomSztabu(s, "bramkarzy");
  const ob = new Set(obecni.map((z) => z.id));
  const t = udzial * 3; // jednostka = „jeden z trzech dni” tygodnia
  if (st) for (const [id, pl] of Object.entries(st.indyw)) {
    const z = s.zawodnicy[id]; if (!z || !ob.has(id) || z.kontuzja > 0) continue;
    const prof = um(z, "prof");
    const sztab = 1 + asyst * 0.05 + (grupaCelu(pl.um) === "br" ? trBr * 0.1 : 0) + (pl.um === PODAT ? poziomSztabu(s, "fizjo") * 0.05 : 0);
    const mn = wiekMn(z.wiek) * (0.8 + prof / 250) * sztab * t;
    if (pl.um === "slabN") {
      const przed = Math.floor(um(z, "slabN") + 1e-9);
      pl.p = (pl.p ?? 0) + rozwinCel(z, "slabN", 0.025 * mn);
      if (Math.floor(um(z, "slabN") + 1e-9) > przed) wpisy.push(`🦶 ${imieINazwisko(z)} wyraźnie lepiej gra słabszą nogą (${Math.floor(um(z, "slabN"))}/5) — efekt dodatkowych zajęć po treningu.`);
      continue;
    }
    // tydzień ≈ 0,075 × wiek (młody ~5 pkt umiejętności na sezon); cechy charakteru i nawyki — wolniej (tempo z katalogu)
    pl.p = (pl.p ?? 0) + rozwinCel(z, pl.um, 0.025 * mn * KATALOG[pl.um].tempo * (pl.um !== PODAT && grupaCelu(pl.um) !== "ukr" && WAGI_POZ[pozSZaw(z)][IDX[pl.um as KluczUm]] <= 0 ? 1.4 : 1));
  }
  // słabsza noga z ćwiczeń drużynowych (blok „gra słabszą nogą”) — młodzi
  if (slabaNogaMin > 0) for (const z of obecni) if (z.wiek <= 23 && z.kontuzja === 0 && um(z, "slabN") < 4) rozwinCecheUkryta(z, "slabN", 0.00012 * slabaNogaMin * wiekMn(z.wiek));
  // mentorzy: młody uczy się „zawodu” (decyzje, koncentracja, praca dla zespołu, profesjonalizm)
  if (st) for (const [mid, wid] of Object.entries(st.mentor)) {
    const y = s.zawodnicy[mid], m = s.zawodnicy[wid];
    if (!y || !m || !ob.has(mid) || !ob.has(wid) || y.kontuzja > 0) continue;
    const jak = Math.max(0.3, ocenaMentora(m, y) / 70);
    const r = losZ("mentor", mid, klucz);
    const cel: KluczUm = (["dec", "konc", "zesp", "opan", "ust", "bezP"] as KluczUm[])[Math.floor(r() * 6)];
    if (um(m, cel) > um(y, cel)) rozwinUmiejetnosc(y, cel, 0.03 * jak * t);
    if (um(m, "prof") > um(y, "prof")) rozwinCecheUkryta(y, "prof", 0.012 * jak * t, um(m, "prof"));
    if (r() < 0.04 * t) wpisy.push(`🤝 ${m.nazwisko} po zajęciach ${["został z", "długo rozmawiał z", "pokazywał ustawienie", "analizował z telefonu akcje z"][Math.floor(r() * 4)]} ${imieINazwisko(y)}${r() < 0.5 ? " — młody słucha z uwagą" : ""}.`);
  }
  // psycholog sportowy: odporność na presję, opanowanie, temperament (tylko dzień z treningiem mentalnym liczy t)
  return wpisy;
}

/** Efekt sesji mentalnej z psychologiem dla obecnych (cechy ukryte rosną bardzo powoli). */
export function sesjaMentalna(s: StanGry, obecni: Zawodnik[], min: number): void {
  const t = min / 30;
  for (const z of obecni) {
    if (um(z, "presja") < 75) rozwinCecheUkryta(z, "presja", 0.05 * t * wiekMn(z.wiek));
    if (um(z, "temper") < 70) rozwinCecheUkryta(z, "temper", 0.03 * t * wiekMn(z.wiek));
  }
}

/** Koszt współpracy z psychologiem sportowym (zł/tydzień) wg szczebla. */
export function kosztPsychologa(poziom: number): number { return poziom <= 2 ? 2500 : poziom <= 3 ? 1500 : poziom <= 5 ? 700 : 350; }
