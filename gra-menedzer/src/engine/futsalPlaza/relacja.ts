// H46 (sesja 3) — relacja tekstowa „na żywo” z meczu futsalu i piłki plażowej (wersja tekstowa; mecz 11-osobowy na żywo — bez zmian).
// Wynik meczu pochodzi z silnika ligi (symulujMecz — bez zmian); relacja rozkłada go w czasie gry zgodnie z przepisami. Los: losFP "relacjaFP".
// Przepisy: futsal — 2 × 20 min czystej gry (Przepisy Gry w Futsal FIFA 2025/26, Przepis 7.1), jeden time-out 1 min na drużynę w każdej
// połowie (7.3), faule akumulowane — od 6. faulu drużyny w połowie rzut wolny z drugiego punktu karnego (10 m) (13.4–13.5), czerwona kartka —
// osłabienie 2 minuty lub do straconego gola (3.8); plaża — 3 × 12 min (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 7.1), bez
// remisu: dogrywka 3 min, potem karne (10.2–10.3), przewrotki i nożyce — chronione (12), czerwona kartka — uzupełnienie po 2 min (3.8);
// sędziowie: dwóch na boisku + trzeci i mierzący czas (Przepisy 5–6) — obsada z sedziowie.ts (P145).
// MODEL GRY (README): minuty goli i fauli (rozkład równomierny), autorzy goli (drużyna — bez nazwisk rywali), teksty komentatora.
/** Przerwa na żądanie (time-out, Przepis 7 FIFA Futsal Laws) we wpisie relacji — 2.1.24: po polsku, jak na belce TV. */
export const tekstPrzerwyNaZadanie = (druzyna: string) => `Przerwa na żądanie: ${druzyna} (1 minuta).`;
/** Rozpoznaje wpis przerwy na żądanie (także dawny zapis „Time-out: …” ze starych relacji); grupa 1 — drużyna. */
export const RE_PRZERWY_NA_ZADANIE = /^(?:Przerwa na żądanie|Time-out): (.+) \(1 minuta\)\.$/;

import type { StanGry } from "../types";
import { losFP } from "./stan";
import { obsadaFP } from "./sedziowie";
import { FAULE_FP } from "./liga";
import { pogodaPlazy } from "./nawierzchnia";
import type { LigaFP, MeczFP } from "./typy";
import { karneMeczuFP } from "./skladyFP";

export interface WpisRelacji { min: string; tekst: string; gol?: boolean }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Plan relacji (2.1.19): te same losowania co tekst relacji — czasy goli (z drużyną), czerwonej kartki i fauli; czyta go też
 *  minutaFP (scena 3D sesji 4), więc gole w 3D padają w tych samych minutach co w relacji i w wyniku ligi. */
/** 2.1.27 (nagrania MŚ, P142): technika gola plażowego z tekstu relacji („przewrotka!”, „nożyce z powietrza”, „strzał z woleja”) — scena 3D
 *  gra wtedy klip studia strzalPrzewrotka / strzalWolej; bez nowego losowania (sposób losowany jak dotąd). */
export type TechnikaGolaFP = "przewrotka" | "wolej";
const TECHNIKA_SPOSOBU: Record<string, TechnikaGolaFP> = { "przewrotka!": "przewrotka", "nożyce z powietrza": "przewrotka", "strzał z woleja po podaniu z autu": "wolej" };
export interface PlanRelacjiFP { wpisy: { t: number; tekst: string; gol?: boolean }[]; gole: { t: number; kto: number; technika?: TechnikaGolaFP }[]; czerwona?: { t: number; kto: number }; czas: number; okres: number }
export function relacjaMeczu(s: StanGry, L: LigaFP, kol: number, m: MeczFP, nasza?: number, strzelec?: string): WpisRelacji[] {
  const P = planRelacjiFP(s, L, kol, m, nasza, strzelec); const A = L.druzyny[m.a].nazwa, B = L.druzyny[m.b].nazwa;
  if (m.wo && !m.wo.boisko) return [{ min: mmss(0), tekst: `Mecz ${A} — ${B} nie odbył się: walkower ${m.ga}:${m.gb}.` }]; // 2.1.25 (P123, P143)
  const res: WpisRelacji[] = [...P.wpisy].sort((x, y) => x.t - y.t).map((x) => ({ min: mmss(x.t), tekst: x.tekst, gol: x.gol }));
  // 2.1.25 (P135): seria rzutów karnych — kolejność wykonawców z protokołu (skladyFP.karneMeczuFP → przepisyMeczu.kolejnoscKarnych), bez losowania
  const mb = m.wo?.boisko ?? m; const K = karneMeczuFP(s, L, kol, mb as MeczFP);
  if (K && mb.karne) { const nz = (l: string[]) => l.map((id) => s.zawodnicy[id]?.nazwisko ?? "?").join(", ");
    res.push({ min: mmss(P.czas), tekst: `Rzuty karne — każdy z ${K.uprawnionych} uprawnionych strzela, zanim ktokolwiek wykona drugi rzut. ${A}: ${nz(K.a)}. ${B}: ${nz(K.b)}. Seria ${mb.karne[0]}:${mb.karne[1]}.` }); }
  res.push({ min: mmss(P.czas), tekst: m.wo?.boisko ? `Koniec meczu: ${A} — ${B} ${mb.ga}:${mb.gb}. Po proteście — walkower ${m.ga}:${m.gb}.` : `Koniec meczu: ${A} — ${B} ${m.ga}:${m.gb}.` });
  return res;
}
export function planRelacjiFP(s: StanGry, L: LigaFP, kol: number, m0: MeczFP, nasza?: number, strzelec?: string): PlanRelacjiFP {
  // 2.1.25 (P127): walkower po proteście — relacja i scena 3D (minutaFP) pokazują mecz z boiska; walkower bez gry — bez wydarzeń
  const m: MeczFP = m0.wo?.boisko ? { ...m0.wo.boisko } : m0;
  const r = losFP(s, "relacjaFP", L.key, kol, m.a, m.b); const A = L.druzyny[m.a].nazwa, B = L.druzyny[m.b].nazwa;
  const fut = L.dysc === "futsal"; const czas = fut ? 40 * 60 : 36 * 60; const okres = fut ? 20 * 60 : 12 * 60;
  if (m0.wo && !m0.wo.boisko) return { wpisy: [{ t: 0, tekst: `Walkower ${m0.ga}:${m0.gb} — mecz się nie odbył.` }], gole: [], czas, okres };
  const ob = obsadaFP(s, L, kol, m.a, m.b);
  const out: { t: number; tekst: string; gol?: boolean }[] = [];
  out.push({ t: 0, tekst: `Początek meczu: ${A} — ${B}. Sędziują: ${ob.sedzia} i ${ob.drugi}${ob.trzeci ? `, trzeci sędzia ${ob.trzeci}` : ""}${ob.czas ? `, czas mierzy ${ob.czas}` : ""}.${fut ? " Dwie połowy po 20 minut czystej gry." : " Trzy tercje po 12 minut, gra boso na piasku."}` });
  const gole: { t: number; kto: number; technika?: TechnikaGolaFP }[] = [];
  for (let i = 0; i < m.ga; i++) gole.push({ t: r.int(30, czas - 5), kto: m.a }); for (let i = 0; i < m.gb; i++) gole.push({ t: r.int(30, czas - 5), kto: m.b });
  gole.sort((x, y) => x.t - y.t); let ga = 0, gb = 0; let nasz = 0;
  for (const g of gole) {
    if (g.kto === m.a) ga++; else gb++; const druz = g.kto === m.a ? A : B; const my = nasza === g.kto;
    const kto = my && strzelec && nasz === 0 && r.szansa(0.6) ? strzelec : druz; if (my) nasz++;
    const sposob = fut ? r.wybierz(["strzał z woleja po podaniu z autu", "uderzenie czubkiem buta", "dobitka przy słupku", "akcja z lotnym bramkarzem", "strzał z dystansu po rogu"]) : r.wybierz(["przewrotka!", "nożyce z powietrza", "strzał z wyrzutu bramkarza", "uderzenie z rzutu wolnego bez muru", "główka po podbiciu"]);
    if (TECHNIKA_SPOSOBU[sposob]) g.technika = TECHNIKA_SPOSOBU[sposob];
    out.push({ t: g.t, gol: true, tekst: `GOL! ${kto}${kto !== druz ? ` (${druz})` : ""} — ${sposob}. ${ga}:${gb}.` });
  }
  if (fut) {
    for (const p of [0, 1]) {
      for (const [j, n] of [A, B].entries()) {
        const fr = Math.max(0, Math.round(FAULE_FP.srednioNaPolowe + (r.f() - 0.5) * 4)); // losowanie zostaje (kolejność losów relacji)
        const faule = m.fa ? m.fa[j][p] : fr; // 2.1.19: faule z wyniku ligi (te same co w 3D — minutaFP)
        if (faule >= FAULE_FP.limitBezKary) out.push({ t: p * okres + r.int(okres - 300, okres - 30), tekst: `${n}: ${FAULE_FP.limitBezKary}. faul akumulowany w tej połowie — kolejny oznacza rzut z 10 metrów bez muru.` });
        if (r.szansa(0.6)) out.push({ t: p * okres + r.int(300, okres - 60), tekst: tekstPrzerwyNaZadanie(n) });
      }
    }
    out.push({ t: okres, tekst: `Koniec pierwszej połowy — ${gole.filter((g) => g.t <= okres && g.kto === m.a).length}:${gole.filter((g) => g.t <= okres && g.kto === m.b).length}.` });
    if (m.z10m && (m.z10m[0] || m.z10m[1])) out.push({ t: r.int(okres + 120, czas - 60), tekst: `Rzut z drugiego punktu karnego (10 m) po 6. faulu akumulowanym!` });
  } else {
    for (const p of [1, 2]) out.push({ t: p * okres, tekst: `Koniec ${p === 1 ? "pierwszej" : "drugiej"} tercji.` });
    // P139: pogoda na plaży (Przepis 5 — decyzja sędziów, Przepis 7.5 — przerwy na napój)
    const pg = pogodaPlazy(s, L.terminy[kol]); const prz = L.przelozone?.[kol]; // P139: kolejka przełożona przez burzę (dzien.ts)
    out.push({ t: 1, tekst: `Pogoda: ${pg.temp} °C, wiatr ${pg.wiatr} km/h${pg.wiatr >= 35 ? " — piłka w powietrzu znosi na bok" : ""}.${prz ? ` Mecz przełożony z ${prz.z} — burza przerwała grę na ${prz.przerwa} minut.` : ""}` });
    if (pg.napoj) for (const p of [0, 1, 2]) out.push({ t: p * okres + 360, tekst: `Upał — przerwa na napój (1 minuta).` });
    // P145: sędziowie plażowi w komentarzu — decyzje dwóch sędziów, trzeci sędzia i mierzący czas (Przepisy 5–6)
    out.push({ t: r.int(60, okres - 60), tekst: `${ob.sedzia} odgwizduje faul przy próbie przewrotki — rzut wolny bez muru dla drużyny poszkodowanej; wykonuje go sfaulowany zawodnik.` }); // 2.1.26 (H26): Beach Soccer Laws 2024/25, Przepis 13.2
    out.push({ t: r.int(okres + 60, 2 * okres - 60), tekst: `${ob.drugi} z drugiej strony boiska sygnalizuje wyrzut z autu — po konsultacji z kolegą gra toczy się dalej.` });
    if (ob.trzeci) out.push({ t: r.int(2 * okres + 30, 3 * okres - 60), tekst: `Trzeci sędzia ${ob.trzeci} pilnuje strefy zmian${ob.czas ? `, czas zatrzymuje ${ob.czas}` : ""}.` });
    if (pg.burza) out.push({ t: r.int(okres, 2 * okres), tekst: `Burza nad plażą — sędziowie przerywają mecz na ${pg.przerwaMin} minut; po przejściu chmur gra zostaje wznowiona.` });
  }
  let czerwona: PlanRelacjiFP["czerwona"]; if (m.czerw && (m.czerw[0] || m.czerw[1])) { const kto = m.czerw[0] ? A : B; const tc = r.int(300, czas - 300); czerwona = { t: tc, kto: m.czerw[0] ? m.a : m.b }; out.push({ t: tc, tekst: `Czerwona kartka — ${kto} gra w osłabieniu przez 2 minuty${fut ? " albo do straconego gola" : ", potem może uzupełnić skład"}.` }); }
  return { wpisy: out, gole, czerwona, czas, okres };
}
