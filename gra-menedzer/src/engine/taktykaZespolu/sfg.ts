// Taktyka zespołu (sesja 6) — P32: plan stałych fragmentów (edytor SFG). Rożne (strefa / indywidualne / mieszane, blok,
// krótko, bliższy/dalszy słupek, kto na główki), wolne (mur rywala: liczba zawodników, zasłona przy własnym wolnym, styl),
// kolejka karnych (także seria po dogrywce) i wrzuty z autu (wykonawca, długie). Ten sam plan dla klubu gracza (edytor
// albo AUTO) i trenera AI (te same reguły co asystent: generatorTaktyki/sfg.ts → obsadaSfg).
// Przepis 13.2 (IFAB): przy murze z co najmniej 3 obrońców atakujący stoją ≥ 1 m od muru — zasłona przy takim murze działa
// słabiej (stoi z odstępem); przy murze 1–2 zawodników może stanąć tuż obok. Liczby z engine/przepisyIfab/odleglosci.
import { MUR_ODSTEP_ATAKUJACYCH_M, MUR_PROG_ZAWODNIKOW, RZUT_WOLNY_ODLEGLOSC_M } from "../przepisyIfab/odleglosci";
import { obsadaSfg, ocenaKarnego, ocenaWolnego, wariantRoznych } from "../generatorTaktyki/sfg";
const sredniaXI = (xi: Zawodnik[]) => (xi.length ? xi.reduce((a, z) => a + z.umiej, 0) / xi.length : 50);
import type { StanGry, Taktyka, Zawodnik } from "../types";
import type { PlanSfg } from "./typy";
import { u01 } from "../generatorKorkow/kolory";

/** Udział krótko rozegranych rożnych: Premier League 18,5% (2024/25, pierwsze kolejki), 18,8% (2023/24), 17,7% (2022/23) —
 *  premierleague.com „Tactical trends of the 2024/25 season so far”; najwięcej Manchester City 34,8% (Opta Analyst, 2024/25).
 *  Plan „krótko” → 0,35, pozostałe → 0,17 (średnia ≈ 18% przy planach klubów AI — MODEL podziału). */
export const UDZIAL_KROTKICH_ROZNYCH = { planKrotko: 0.35, inne: 0.17 } as const;
/** Rozegranie konkretnego rożnego (deterministycznie z klucza rożnego) — dla silnika i ustawienia w 3D (StalyFragment.krotko). */
export function rozegranieRoznego(p: PlanSfg, klucz: string): "krotko" | "dosrodkowanie" {
  return u01(`${klucz}|rozny`) < (p.rozne.krotko ? UDZIAL_KROTKICH_ROZNYCH.planKrotko : UDZIAL_KROTKICH_ROZNYCH.inne) ? "krotko" : "dosrodkowanie";
}

/** Plan SFG wg reguł asystenta (AI i AUTO). */
export function planSfgAuto(s: StanGry, xi: Zawodnik[], rywalXi: Zawodnik[], poziom: number): PlanSfg {
  const o = obsadaSfg(s, xi, rywalXi, undefined, poziom);
  const w = wariantRoznych(o, xi);
  const mur = o.mur === "duzy" ? 5 : o.mur === "maly" ? 3 : 4;
  // blok przy rożnym: gdy rywal kryje indywidualnie (strefę trudniej zasłonić) — tu: gdy mamy mocnego w powietrzu
  const glowy = o.doPolaKarnego.length >= 3;
  return {
    rozne: { obrona: o.obronaRoznych, blok: glowy && w === "daleki", krotko: w === "krotko", strefa: w === "bliski" ? "bliski" : w === "daleki" ? "daleki" : "mieszane", naGlowki: o.doPolaKarnego },
    // zasłona przy własnym wolnym — tylko przy groźnym wykonawcy bezpośrednich (inaczej ludzie potrzebni w polu karnym)
    wolne: { mur, zaslona: !!o.wolneStrzal && ocenaWolnego(xi.find((z) => z.id === o.wolneStrzal)!) >= sredniaXI(xi) + 6, styl: "mieszane" },
    karne: [...o.karne, ...xi.filter((z) => z.poz !== "BR" && !o.karne.includes(z.id)).sort((a, b) => ocenaKarnego(b) - ocenaKarnego(a) || (a.id < b.id ? -1 : 1)).map((z) => z.id)],
    auty: { wykonawca: o.wrzutAutu, dlugie: !!o.wrzutAutu },
  };
}

/** Plan SFG klubu gracza: zapisany w edytorze (s.taktyka.zespol.sfg) albo wyprowadzony z dawnych ustawień + auto. */
export function planSfgGracza(s: StanGry, xi: Zawodnik[], rywalXi: Zawodnik[]): PlanSfg {
  const auto = planSfgAuto(s, xi, rywalXi, s.kluby[s.mojKlub]?.poziom ?? 6);
  const zap = s.taktyka.zespol?.sfg;
  if (zap) {
    const p: PlanSfg = { ...auto, ...zap, rozne: { ...auto.rozne, ...zap.rozne }, wolne: { ...auto.wolne, ...zap.wolne }, auty: { ...auto.auty, ...zap.auty }, karne: zap.karne?.length ? [...zap.karne] : auto.karne };
    // wykonawca karnych / autów wskazany gdzie indziej (Ustawienia → Kapitan i stałe fragmenty) — na czele, jedna prawda
    const wk = s.wykonawcy?.karne; if (wk && p.karne[0] !== wk) p.karne = [wk, ...p.karne.filter((x) => x !== wk)];
    if (s.wykonawcy?.wrzut && p.auty.wykonawca !== s.wykonawcy.wrzut) p.auty = { ...p.auty, wykonawca: s.wykonawcy.wrzut };
    // plan zawsze dla AKTUALNEJ jedenastki (zmiana składu / formacji): zawodnicy spoza XI wypadają, luki uzupełnia auto
    if (xi.length) {
      const w = new Set(xi.map((z) => z.id));
      p.karne = [...p.karne.filter((id) => w.has(id)), ...auto.karne.filter((id) => !p.karne.includes(id))].filter((id, i, a) => w.has(id) && a.indexOf(id) === i);
      p.rozne = { ...p.rozne, naGlowki: p.rozne.naGlowki.filter((id) => w.has(id)) };
      if (!p.rozne.naGlowki.length) p.rozne.naGlowki = auto.rozne.naGlowki;
      if (p.auty.wykonawca && !w.has(p.auty.wykonawca)) p.auty = { ...p.auty, wykonawca: auto.auty.wykonawca };
    }
    return p;
  }
  const t = s.taktyka.sfg;
  if (t) {
    if (t.obronaRoznych) auto.rozne.obrona = t.obronaRoznych;
    if (t.rozne) { auto.rozne.krotko = t.rozne === "krotko"; auto.rozne.strefa = t.rozne === "bliski" ? "bliski" : t.rozne === "daleki" ? "daleki" : "mieszane"; }
    if (t.mur) auto.wolne.mur = t.mur === "duzy" ? 5 : t.mur === "maly" ? 3 : 4;
    if (t.wolne) auto.wolne.styl = t.wolne;
  }
  if (s.wykonawcy?.karne) auto.karne = [s.wykonawcy.karne, ...auto.karne.filter((x) => x !== s.wykonawcy!.karne)];
  if (s.wykonawcy?.wrzut) auto.auty = { wykonawca: s.wykonawcy.wrzut, dlugie: true };
  return auto;
}

/** Plan w postaci dawnych pól silnika (engine/taktyka.ts: udzialyGoli czyta `sfg`). */
export function sfgDlaSilnika(p: PlanSfg): NonNullable<Taktyka["sfg"]> {
  return {
    rozne: p.rozne.krotko ? "krotko" : p.rozne.strefa === "mieszane" ? "mieszane" : p.rozne.strefa,
    obronaRoznych: p.rozne.obrona,
    mur: p.wolne.mur <= 3 ? "maly" : p.wolne.mur >= 5 ? "duzy" : "normalny",
    wolne: p.wolne.styl,
  };
}

/** Dodatkowe efekty planu (ponad dawne pola): blok przy rożnym, zasłona przy wolnym (Przepis 13.2), mur 0–2. */
export function efektSfg(atak: PlanSfg, obrona: PlanSfg, J: number): { rozny: number; wolny: number; opis: string[] } {
  const opis: string[] = [];
  let rozny = 1, wolny = 1;
  if (atak.rozne.blok && !atak.rozne.krotko) { rozny *= 1 + 0.05 * J * (obrona.rozne.obrona === "indywidualne" ? 1.4 : obrona.rozne.obrona === "strefowe" ? 0.5 : 1); opis.push("Blok przy rożnym: zasłona (bez kontaktu) na kryjącego."); }
  if (atak.wolne.zaslona) {
    const zMurem = obrona.wolne.mur >= MUR_PROG_ZAWODNIKOW; // Przepis 13.2: ≥ 1 m od muru 3+
    wolny *= 1 + (zMurem ? 0.02 : 0.05) * J;
    opis.push(zMurem ? `Zasłona przy murze ${obrona.wolne.mur}-osobowym — z odstępem ${MUR_ODSTEP_ATAKUJACYCH_M} m (Przepis 13).` : "Zasłona tuż przy murze (mur poniżej 3 zawodników).");
  }
  if (obrona.wolne.mur <= 0) wolny *= 1.3; else if (obrona.wolne.mur <= 2) wolny *= 1.12;
  return { rozny, wolny, opis };
}

/** Kontrola planu (edytor): błędy zawodników spoza XI, liczba muru, kolejka karnych. Pusta lista = plan poprawny. */
export function kontrolaPlanuSfg(p: PlanSfg, xi: Zawodnik[]): string[] {
  const ids = new Set(xi.map((z) => z.id)), b: string[] = [];
  if (p.wolne.mur < 0 || p.wolne.mur > 7) b.push("Mur: od 0 do 7 zawodników.");
  if (p.karne.some((id) => !ids.has(id))) b.push("Kolejka karnych: zawodnik spoza jedenastki (zostanie pominięty).");
  if (new Set(p.karne).size !== p.karne.length) b.push("Kolejka karnych: ten sam zawodnik dwa razy.");
  if (p.auty.wykonawca && !ids.has(p.auty.wykonawca)) b.push("Wrzuty z autu: wykonawca spoza jedenastki.");
  if (p.rozne.naGlowki.some((id) => !ids.has(id))) b.push("Rożne: na główki idzie zawodnik spoza jedenastki.");
  return b;
}

/** Kolejka karnych na boisku (pierwszy = wykonawca w meczu; seria — w tej kolejności, potem reszta wg umiejętności). */
export function kolejkaKarnychNaBoisku(p: PlanSfg | undefined, naBoisku: Zawodnik[]): string[] {
  const ids = new Set(naBoisku.map((z) => z.id));
  const z1 = (p?.karne ?? []).filter((id) => ids.has(id));
  const reszta = naBoisku.filter((z) => !z1.includes(z.id)).sort((a, b) => (a.poz === "BR" ? 1 : 0) - (b.poz === "BR" ? 1 : 0) || ocenaKarnego(b) - ocenaKarnego(a) || (a.id < b.id ? -1 : 1)).map((z) => z.id);
  return [...z1, ...reszta];
}

export const ODLEGLOSC_MURU_M = RZUT_WOLNY_ODLEGLOSC_M;

/** Edytor SFG: zapis zmiany planu klubu gracza (z synchronizacją dawnych pól silnika i wykonawców — jedna prawda). */
export function ustawPlanSfg(s: StanGry, zmiana: (p: PlanSfg) => void): PlanSfg {
  const xi = s.taktyka.sklad.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const p = planSfgGracza(s, xi, []);
  zmiana(p);
  p.wolne.mur = Math.max(0, Math.min(7, Math.round(p.wolne.mur)));
  s.taktyka.zespol = { ...(s.taktyka.zespol ?? {}), sfg: p };
  s.taktyka.sfg = sfgDlaSilnika(p);
  s.wykonawcy = { ...(s.wykonawcy ?? {}), karne: p.karne[0], ...(p.auty.wykonawca ? { wrzut: p.auty.wykonawca } : {}) };
  if (!p.auty.wykonawca && s.wykonawcy) delete s.wykonawcy.wrzut;
  return p;
}
