// 2.1.20 (sesja 3) — źródło sceny meczu 3D (MeczGrany3D sesji 4) dla meczu hali / plaży: minuty silnika hali (minutaFP) i profil dyscypliny
// z prawdziwym obiektem gospodarza (profilDyscypliny3d → stadionFP). Bez Reacta (kontrole w Node).
import type { StanGry } from "../../engine/types";
import type { LigaFP, MeczFP } from "../../engine/futsalPlaza/typy";
import { minutaFP, skladZastepczyFP } from "../../engine/futsalPlaza/minutaFP";
import type { HalaSceny } from "../mecz3d/mostFP";
import type { ProfilSceny } from "../mecz3d/dyscyplinaSceny";
import { profilDyscypliny3d, wyjsciePlazyFP } from "./profilDyscypliny3d";
import type { Obiekt } from "./obiekt3dBudowa";
import { reklamyStrojuFP } from "../../engine/futsalPlaza/umowy";
import { skladMeczowyFP } from "../../engine/futsalPlaza/skladyFP";
import type { SponsorzyStroju } from "../sponsorzyStroju";
import { decyzjeTicku } from "../../engine/aiZawodnika3d/decyzje";
import type { AiZewnetrzne } from "../mecz3d/rdzen/hakAI";
import { aiSedziowHaliDlaRdzenia } from "../../engine/aiSedziow3d";
import { obsadaFP } from "../../engine/futsalPlaza/sedziowie";
import type { FazaFP } from "../../engine/futsalPlaza/oprawaTV";
import { temperaturaPlazy } from "../../engine/futsalPlaza/nawierzchnia";

/** 2.1.24: ustawienie przy rzucie z 10 m (DFKSAF) z gotowego modułu AI hali (engine/aiZawodnika3d/hala — ustawSfgHali, Futsal Laws
 *  2025/26, Przepis 13: bez muru, pozostali za linią piłki ≥ 5 m i poza polem karnym, bramkarz ≥ 5 m) — tylko w przerwie przed rzutem
 *  („dfksaf” w migawce rdzenia); poza nią brak intencji = ruch rdzenia jak dotąd. */
export const aiRzutu10mFP = (s: StanGry): AiZewnetrzne => (mig) => (mig.przepis?.rodzaj === "dfksaf" && mig.dyscyplina === "futsal" ? decyzjeTicku(s, mig) : []);

/** 2.1.26 (oprawa 3D): zespół sędziowski hali / plaży z gotowego modułu AI sędziów (engine/aiSedziow3d/hala — aiSedziowHaliDlaRdzenia,
 *  G6-69: ustawienie diagonalne, gesty, gwizdek, sygnały przy stoliku) z obsadą meczu (futsalPlaza/sedziowie.obsadaFP — ci sami sędziowie co
 *  plansza sędziów i relacja): trzeci sędzia i mierzący czas tylko, gdy są w obsadzie. Stolik po stronie ławek (+z — hala3d / arena3d). */
export function aiSedziowMeczuFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP) {
  let ob: { trzeci?: string; czas?: string } | undefined; try { const o = obsadaFP(s, L, kol, m.a, m.b); ob = { trzeci: o.trzeci, czas: o.czas }; } catch { ob = undefined; }
  return aiSedziowHaliDlaRdzenia(L.dysc, { obsada: ob, stronaStolika: 1 });
}

/** 2.1.27 (nagrania transmisji MŚ w piłce plażowej): bramkarz po paradzie zostaje na piasku na boku, zanim wstanie [s] — MODEL (bez źródła
 *  liczbowego; w transmisjach bramkarz zwykle leży chwilę po rzucie). Scena trzyma końcową klatkę klipu parady. */
export const LEZENIE_PO_PARADZIE_PLAZA = 1.4;
/** 2.1.27: godzina meczu plażowego dla światła sceny (słońce wysoko — krótkie, ostre cienie jak w transmisjach turniejów w środku dnia) —
 *  MODEL: silnik plaży nie podaje godzin meczów (terminarz ma tylko daty, rozgrywki.terminy); data — z terminarza ligi (L.terminy). */
export const GODZINA_MECZU_PLAZA = "13:00";
/** Termin meczu plaży dla pory dnia sceny (poraMeczu: data + godzina + miasto → słońce); hala — brak (pod dachem bez słońca).
 *  2.1.27 (G58: plaża to lato — kibice, rezerwowi i sędziowie bez kurtek, bluz i długich rękawów): z `s` także temperatura dnia meczu
 *  z silnika plaży (nawierzchnia.temperaturaPlazy — ta sama co relacja, upał i przerwy na napój: H43, P139; MODEL GRY: VI 20–30 °C,
 *  VII–VIII 24–36 °C) — dla doboru ubioru sceny (generator ubioru zawodników i sędziów, tłum). Scena nie zna klubu plaży w planie pogody
 *  (plan pogody 11 × 11 z klubu), więc bez niej ubiór szedł z zapasu miesiąca (16 °C — długie rękawy, rękawiczki). Losowanie — bez nowego:
 *  ten sam los „pogodaFP” z daty co dzień meczu. */
export function terminScenyFP(L: LigaFP, kol: number, s?: StanGry): { data: Date; godz: string; temp?: number } | undefined {
  if (L.dysc !== "plaza") return undefined;
  const d = L.terminy?.[kol]; const data = d ? new Date(`${d}T12:00:00`) : undefined;
  if (!data || Number.isNaN(data.getTime())) return undefined;
  let temp: number | undefined; try { temp = s && d ? temperaturaPlazy(s, d) : undefined; } catch { temp = undefined; }
  return { data, godz: GODZINA_MECZU_PLAZA, ...(temp != null ? { temp } : {}) };
}

/** Źródło sceny dla meczu `m` kolejki `kol` ligi `L` w obiekcie gospodarza: minuty silnika hali + profil dyscypliny z obiektem. */
export function scenaMeczuFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP, obiekt: Obiekt, nazwy: [string, string], /** 2.1.27: rozgrywki meczu dla wyjścia na plaży (faza, kadra) */ rozgrywki: { faza?: FazaFP; kadra?: boolean } = {}): { hala: HalaSceny; dyscyplina: ProfilSceny & { przedmecz?: ReturnType<typeof wyjsciePlazyFP> }; termin?: { data: Date; godz: string; temp?: number } } {
  // 2.1.20: kadry z prawdziwych osób świata (skladyFP — ta sama osoba co w 11 × 11: twarz, nazwisko, numer); niepełna kadra → skład zastępczy
  const ka = skladMeczowyFP(s, L, m.a), kb = skladMeczowyFP(s, L, m.b);
  const pelne = ka.piatka.length === 5 && kb.piatka.length === 5;
  const sklady: [string[], string[]] = pelne ? [ka.piatka, kb.piatka] : [skladZastepczyFP(L, 0), skladZastepczyFP(L, 1)]; // bramkarz pierwszy
  const hala: HalaSceny = {
    zrodlo: { klucz: `${L.key}|${kol}|${m.a}|${m.b}`, dyscyplina: L.dysc, dlugosc: L.dysc === "futsal" ? 40 : 36, sklady, ...(pelne ? { lawka: [ka.lawka, kb.lawka] as [string[], string[]] } : {}), minuta: (min) => minutaFP(s, L, kol, m, min, sklady, pelne ? [ka.lawka, kb.lawka] : undefined, { dl: obiekt.dl }), ...(L.dysc === "futsal" ? { ai: aiRzutu10mFP(s) } : {}) }, // 2.1.24: punkt 10 m z długości boiska obiektu
    // komplet z nadrukami: sponsorzy i producent z umów drużyny (wspólny kod 11 × 11 — umowyKlubu + rozmiescUmowy); herb dokłada widok (Mecz3DFP)
    projekt: (sd) => ({ sponsorzy: reklamyStrojuFP(s, L, nazwy[sd]) as SponsorzyStroju }), // naszywki rozgrywek i herb dokłada widok (Mecz3DFP — moduły obrazów tylko w przeglądarce)
    ...(L.dysc === "plaza" ? { lezeniePoParadzie: LEZENIE_PO_PARADZIE_PLAZA } : {}),
    nazwy, zawodnik: (id) => { const n = Number(id.split(":").pop()); return Number.isFinite(n) ? { numer: n + 1 } : undefined; }, // numery 1–5 (bramkarz „1” — UEFA Futsal CL art. 37.01)
  };
  const termin = terminScenyFP(L, kol, s);
  return { hala, dyscyplina: { ...profilDyscypliny3d(L.dysc, { obiekt }), dyscyplina: L.dysc, przedmecz: wyjsciePlazyFP(L, rozgrywki) }, ...(termin ? { termin } : {}) }; // 2.1.27: wyjście na plaży wg rangi (przedmecz), termin plaży
}

