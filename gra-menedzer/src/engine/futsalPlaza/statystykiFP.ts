// 2.1.23 (c): statystyki sezonu i historii w hali i na plaży — królowie strzelców lig i pucharów, najlepsi zawodnicy rozgrywek,
// historia mistrzów. Liczone WSPÓLNYM kodem statystyk gry (statystykiLigowe/klasyfikacje.ts — klasyfikacja i korona jak w 11 × 11),
// z rzeczywistych zdarzeń meczów osób gry: gole w lidze (graOsoby → udział sezonu) i w meczach reprezentacji (o.kadry). Mecze w tle
// (puchary, play-off, MP, Superpuchar, turnieje klubów) nie mają strzelców ani ocen — tam korona i najlepszy zawodnik to MODEL:
// bez nazwiska (w lidze znana jest liczba goli lidera z modelu nagród — krolRywaliFP, ten sam los „krol” co nagroda sezonu, odtwarzany,
// nie zużywany). Najlepszy zawodnik rozgrywek — tylko z nagrody sezonu osoby (nagrody.ts, progi MODEL); definicji nagród „najlepszy
// zawodnik turnieju” w regulaminach rozgrywek gry nie przyjęto (MODEL — nie wskazujemy nikogo). Bez nowych losowań.
// Zapis: pole opcjonalne `kronika` w stanie hali i plaży — rozstrzygnięte edycje z ostatnich sezonów (LIMIT_KRONIKI).
import type { StanGry } from "../types";
import { pelne } from "../smaczkiB/stan";
import { klasyfikacjaStrzelcow, krolStrzelcow, dopiszDoHistorii, type KrolStrzelcow, type StrzelecKlasyfikacji } from "../statystykiLigowe/klasyfikacje";
import { odczytFP, stanFP } from "./stan";
import { tabelaFP } from "./liga";
import { rozgrywki } from "./rozgrywki";
import { krolRywaliFP, udzialLideraFP } from "./nagrody";
import { odczytSwiata } from "./turniej";
import { katalogSwiata } from "./rejestrSwiata";
import { nazwaMMP } from "./mlodziez";
import type { Dyscyplina, LigaFP, StanFP, UdzialFP } from "./typy";

/** Rozstrzygnięta edycja: podium, strzelcy osób gry (zdarzenia meczów), korona, najlepszy zawodnik (tylko z nagrody osoby). */
export interface WpisKronikiFP {
  k: string; r: number; dysc: Dyscyplina; nazwa: string; sezon: string;
  rodz: "liga" | "final" | "puchar" | "turniej";
  podium: string[];
  /** strzelcy osób gry z zapisu meczów (najwyżej 3) */ st?: StrzelecKlasyfikacji[];
  /** korona: z nazwiskiem — osoba gry; bez nazwiska — lider spoza zapisu (MODEL, tylko liczba goli); brak — mecze w tle bez strzelców */ krol?: KrolStrzelcow;
  /** najlepszy zawodnik rozgrywek — z nagrody sezonu osoby gry */ naj?: { kto: string; druzyna: string };
}
export const LIMIT_KRONIKI = { sezony: 5, wpisy: 60 };

const sezTxt = (d: Dyscyplina, R: number, futsalSezon = true) => (d === "futsal" && futsalSezon ? `${R}/${String(R + 1).slice(2)}` : String(R));
const imie = (s: StanGry, zid: string) => { const z = s.zawodnicy[zid]; return z ? pelne(z) : undefined; };

/** Udziały osób gry w lidze (bieżący i zamknięty sezon) — strzelcy z rzeczywistych meczów (graOsoby). */
function udzialyLigi(s: StanGry, st: StanFP, L: LigaFP): { zid: string; u: UdzialFP }[] {
  const out: { zid: string; u: UdzialFP }[] = [];
  for (const o of Object.values(st.osoby)) for (const u of [...Object.values(o.udzial), ...o.historia]) if (u && u.ligaKey === L.key && u.sezon === L.sezon) out.push({ zid: o.zid, u });
  return out;
}
/** Wpis ligi po ostatniej kolejce: tabela, strzelcy osób, korona względem lidera modelu (jak nagroda „Król strzelców”). */
export function wpisLigiFP(s: StanGry, L: LigaFP): WpisKronikiFP {
  const st = stanFP(s); const tab = tabelaFP(L); const ud = udzialyLigi(s, st, L);
  const futsalSezon = L.dysc === "futsal" && rozgrywki(L.kod).format === "liga"; const sezon = sezTxt(L.dysc, L.sezon, futsalSezon);
  const kl = klasyfikacjaStrzelcow(ud.flatMap(({ zid, u }) => { const kto = imie(s, zid); return kto ? [{ kto, druzyna: u.druzyna, gole: u.gole }] : []; }));
  const krol = krolStrzelcow(kl, krolRywaliFP(L, udzialLideraFP(s, L)));
  const nag = ud.map(({ zid, u }) => ({ zid, u, n: (st.osoby[zid]?.nagrody ?? []).some((x) => x.nazwa === "Najlepszy zawodnik rozgrywek" && x.liga === L.nazwa && x.sezon === sezon) })).find((x) => x.n);
  const kto = nag ? imie(s, nag.zid) : undefined;
  const faza = L.kod === "fEkstra" || L.kod === "pEkstra" ? " — faza zasadnicza" : "";
  return { k: `liga|${L.key}`, r: L.sezon, dysc: L.dysc, nazwa: `${L.nazwa}${faza}`, sezon, rodz: "liga", podium: tab.slice(0, 3).map((w) => w.nazwa),
    ...(kl.length ? { st: kl.slice(0, 3) } : {}), ...(krol ? { krol } : {}), ...(nag && kto ? { naj: { kto, druzyna: nag.u.druzyna } } : {}) };
}

/** Dzień gry (po ligach, pucharach, finałach i rozgrywkach w tle): dopisuje rozstrzygnięte edycje. Bez losowania, idempotentne. */
export function kronikaFPDnia(s: StanGry): void {
  const st = odczytFP(s); if (!st) return;
  const nowe: WpisKronikiFP[] = [];
  const znane = new Set((st.kronika ?? []).map((x) => x.k)); const dodaj = (w: WpisKronikiFP) => { if (!znane.has(w.k)) { znane.add(w.k); nowe.push(w); } };
  for (const L of Object.values(st.ligi)) if (L.wyniki.length && L.wyniki.every(Boolean) && !znane.has(`liga|${L.key}`)) dodaj(wpisLigiFP(s, L));
  for (const F of Object.values(st.finaly ?? {})) if (F.rozliczone && F.typ !== "baraz" && F.klasyfikacja.length)
    dodaj({ k: `final|${F.key}`, r: F.sezon, dysc: F.dysc, nazwa: F.nazwa, sezon: sezTxt(F.dysc, F.sezon, F.typ !== "superpuchar"), rodz: "final", podium: F.klasyfikacja.slice(0, F.typ === "superpuchar" ? 2 : 3).map((i) => F.druzyny[i].nazwa) });
  for (const P of Object.values(st.puchary ?? {})) if (P.zwyciezca !== undefined)
    dodaj({ k: `puchar|${P.key}`, r: P.sezon, dysc: P.dysc, nazwa: P.nazwa, sezon: sezTxt(P.dysc, P.sezon), rodz: "puchar", podium: [P.zwyciezca, P.finalista, P.trzeci].filter((i): i is number => i !== undefined).map((i) => P.druzyny[i].nazwa) });
  const K = katalogSwiata();
  for (const E of Object.values(odczytSwiata(s) ?? {})) if (E.koniec && E.klasyfikacja?.length) {
    const kat = K.find((x) => x.kod === E.kod);
    // reprezentacje: gole osób z zapisu meczów kadry (o.kadry — mecze tej edycji)
    const kl = kat?.kadra ? klasyfikacjaStrzelcow(Object.values(st.osoby).flatMap((o) => { const kto = imie(s, o.zid); return kto ? o.kadry.filter((x) => x.turniej === E.nazwa && x.zagral).map((x) => ({ kto, druzyna: x.kadra, gole: x.gole })) : []; })) : [];
    dodaj({ k: `turniej|${E.key}`, r: E.sezon, dysc: E.dysc, nazwa: E.nazwa, sezon: "", rodz: "turniej", podium: E.klasyfikacja.slice(0, 3).map((i) => E.druzyny[i].nazwa), ...(kl.length ? { st: kl.slice(0, 3) } : {}) });
  }
  for (const M of Object.values(st.mlodziez?.mmp ?? {})) if (M.koniec && M.final.klasyfikacja?.length)
    dodaj({ k: `mmp|${M.key}`, r: M.sezon, dysc: "futsal", nazwa: nazwaMMP(M.kat), sezon: sezTxt("futsal", M.sezon), rodz: "turniej", podium: M.final.klasyfikacja.slice(0, 3).map((i) => M.druzyny[i].nazwa) });
  if (!nowe.length) return;
  const lista = (stanFP(s).kronika ??= []);
  for (const w of nowe) dopiszDoHistorii(lista, w, LIMIT_KRONIKI.wpisy);
  const maxR = Math.max(...lista.map((x) => x.r)); for (let i = lista.length - 1; i >= 0; i--) if (lista[i].r < maxR - LIMIT_KRONIKI.sezony + 1) lista.splice(i, 1);
}

/** Widok (zakładka Historia — obie kariery): mistrzowie i strzelcy, z wyróżnieniem drużyn i nazwiska osoby. */
export function kronikaFPDoUI(s: StanGry, zid?: string) {
  const st = odczytFP(s); const ja = zid ? imie(s, zid) : undefined;
  return (st?.kronika ?? []).map((w) => ({
    dysc: w.dysc, tytul: `${w.nazwa}${w.sezon && !w.nazwa.includes(w.sezon) ? ` ${w.sezon}` : ""}`,
    mistrz: w.podium[0] ?? "—", podium: w.podium,
    krol: w.krol?.kto ? `${w.krol.kto} (${w.krol.druzyna}) — ${w.krol.gole} goli${w.krol.exAequo?.length ? `, ex aequo: ${w.krol.exAequo.join(", ")}` : ""}`
      : w.krol ? `${w.krol.gole} goli — zawodnik spoza obserwowanych drużyn (model gry)` : "mecze w tle bez zapisu strzelców (model gry)",
    strzelcy: (w.st ?? []).map((x) => `${x.kto} (${x.druzyna}) ${x.gole}`).join(" · "),
    najlepszy: w.naj ? `${w.naj.kto} (${w.naj.druzyna})` : w.rodz === "liga" ? "bez nagrody dla obserwowanych zawodników (model gry)" : "nie wybierany — mecze w tle bez ocen (model gry)",
    moja: !!ja && (w.krol?.kto === ja || w.naj?.kto === ja || (w.st ?? []).some((x) => x.kto === ja)),
  }));
}
