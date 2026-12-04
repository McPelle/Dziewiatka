// Smaczki świata reprezentacji: hymny przed meczem, sensacje (wyniki „kopciuszków”), kamienie milowe zawodników gry w kadrach
// (debiut, 50. i 100. mecz), „Reprezentant roku z polskich lig” (nagroda gry — bez nazw handlowych), rekordy rankingu Polski,
// bilans Polski z rywalem, fakty z historii (KWR, Stadion Narodowy, Arłamów — z URL w zrodla.ts), przynależność (art. 5–9).
// Media w wiadomościach — wyłącznie wymyślone, opisowe („prasa sportowa”), bez nazw redakcji.
import type { StanGry } from "../types";
import { dataSlownie } from "./kalendarz";
import { odm } from "../losuj";
import { nazwaKraju, PO_KODZIE } from "./kraje";
import { miejsca } from "./ranking";
import { hakiDnia, stanSwiata, wagaMeczu, wiadS } from "./stan";
import { zrodlo } from "./zrodla";
import type { StanSwiata } from "./typy";
import { imieINazwisko } from "../odmiana";

/** Hymny przed meczem (tytuły) — gospodarz gra drugi? W protokole FIFA/UEFA najpierw hymn gości, potem gospodarzy. */
export function hymnyPrzedMeczem(gosp: string, gosc: string): string {
  const h = (k: string) => PO_KODZIE[k]?.hymn || "hymn narodowy";
  return `Hymny: ${nazwaKraju(gosc)} — „${h(gosc)}”, ${nazwaKraju(gosp)} — „${h(gosp)}”.`;
}
export const hymnKraju = (kod: string) => PO_KODZIE[kod]?.hymn ?? "";

/** Bilans Polski z rywalem (mecze w grze od 2026). */
export function bilansZPolska(s: StanGry, kod: string): { m: number; w: number; r: number; p: number; bz: number; bs: number } | null {
  const sw = stanSwiata(s); const [x, y] = ["POL", kod].sort(); const b = sw.bilans[`${x}|${y}`]; if (!b) return null;
  const pl = x === "POL";
  return { m: b[0], w: pl ? b[1] : b[3], r: b[2], p: pl ? b[3] : b[1], bz: pl ? b[4] : b[5], bs: pl ? b[5] : b[4] };
}

/** Fakty (z URL źródła) do ekranu „Świat reprezentacji”. */
export const FAKTY: { t: string; url: string }[] = [
  { t: "Klub Wybitnych Reprezentantów PZPN — od 8.11.2013 próg 80 meczów w kadrze A (wcześniej 60); do 3.12.2024 „Klub Wybitnego Reprezentanta”, utworzony uchwałą z 17.09.1999.", url: zrodlo("kwr") },
  { t: "Stadion Narodowy w Warszawie — 58 580 miejsc siedzących; dom kadry A w meczach o stawkę.", url: zrodlo("narodowy") },
  { t: "Arłamów (Bieszczady) — obozy kadry przed EURO 2016 (24–30.05.2016) i MŚ 2018 (28.05–7.06.2018); najwyżej położone pełnowymiarowe boisko w Polsce.", url: zrodlo("arlamow") },
  { t: "Ranking FIFA liczony formułą SUM: P = P(przed) + I·(W − We); waga I od 5 (towarzyski poza oknem) do 60 (MŚ od ćwierćfinału).", url: zrodlo("rankingFormula") },
  { t: "Zawodnik może zmienić federację raz: najwyżej 3 mecze oficjalne kadry A przed 21. urodzinami, co najmniej 3 lata od ostatniego, bez turnieju finałowego.", url: zrodlo("kwalifikowalnosc") },
  { t: "Klub musi zwolnić zawodnika do kadry A w oknie FIFA i na turniej finałowy; zwolnienie do kadr młodzieżowych nie jest obowiązkowe.", url: zrodlo("rstp") },
  { t: "Program FIFA Club Benefits 2026: 355 mln USD — 100 mln za eliminacje, 250 mln za turniej (min. ok. 5000 USD za zawodnika za dzień), niezależnie od minut na boisku.", url: zrodlo("clubBenefitsFifa") },
  { t: "UEFA Club Benefits: EURO 2024 — 233 mln € dla 901 klubów; cykl EURO 2028 — 240 mln € (104 mln za LN i eliminacje, 140 mln za EURO).", url: zrodlo("clubBenefitsUefa") },
];
/** Przynależność reprezentacyjna (art. 5–9 Regulaminu stosowania Statutu FIFA) — tekst do karty zawodnika / UI. */
export const PRZYNALEZNOSC = [
  "Zawodnik ze stałym obywatelstwem może grać dla federacji tego kraju.",
  "Nowe obywatelstwo — urodzenie na terytorium, rodzic lub dziadek urodzony na terytorium albo 5 lat zamieszkania po 18. urodzinach.",
  "Jednorazowa zmiana federacji — do 3 meczów oficjalnych kadry A przed 21. urodzinami, 3 lata przerwy, bez występu w turnieju finałowym; zawodnicy grający tylko w kadrach młodzieżowych — swobodniej.",
];

// ——— hak dnia ———
function smaczkiDnia(s: StanGry, sw: StanSwiata, t: string, cichy: boolean) {
  if (cichy) return;
  // sensacja dnia: drużyna o ≥ 300 pkt słabsza wygrywa mecz o stawkę (najwyżej jedna wiadomość dziennie, limit tygodniowy)
  let naj: { roz: number; txt: string } | null = null;
  for (const e of Object.values(sw.edycje)) {
    if (e.kat !== "A" || e.stan === "koniec" && e.def !== "tow") continue;
    for (const m of e.mecze) {
      if (m.d !== t || m.ga == null || m.real || wagaMeczu(e, m) < 25) continue;
      const w = m.ga > m.gb! ? m.a : m.gb! > m.ga ? m.b : null; if (!w) continue; const p = w === m.a ? m.b : m.a;
      const roz = (sw.pkt[p] ?? 0) - (sw.pkt[w] ?? 0);
      if (roz >= 300 && (!naj || roz > naj.roz)) naj = { roz, txt: `Sensacja w ${e.skrot}: ${nazwaKraju(m.a)} ${m.ga}:${m.gb} ${nazwaKraju(m.b)} (${m.f}). Prasa sportowa na całym świecie pisze o „cudzie” — ${nazwaKraju(w)} jest w rankingu FIFA o ${Math.round(roz)} pkt niżej.` };
    }
  }
  if (naj) wiadS(s, sw, naj.txt);
  // rekord rankingu Polski (najwyżej w grze) — przy publikacji
  const pub = sw.publikacje[sw.publikacje.length - 1];
  if (pub?.data === t) {
    const r = (sw.rekordy ??= {}); const mpl = miejsca(sw.pkt).POL;
    if (!r.najwyzej || mpl < Number(r.najwyzej[0])) { if (r.najwyzej) wiadS(s, sw, `Polska najwyżej w rankingu FIFA od początku Twojej kariery: ${mpl}. miejsce (${dataSlownie(t)}).`, true); r.najwyzej = [String(mpl), t]; }
  }
  // Reprezentant roku z polskich lig (obcokrajowiec — najwięcej powołań do kadry A w roku), 20 grudnia
  if (t.endsWith("-12-20")) {
    const rok = t.slice(0, 4); const ile: Record<string, number> = {};
    for (const p of sw.powolania) if (p.kat === "A" && p.od.startsWith(rok)) ile[p.id] = (ile[p.id] ?? 0) + (p.dni ?? 1);
    const top = Object.entries(ile).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const z = top && s.zawodnicy[top[0]];
    if (z) wiadS(s, sw, `Nagroda „Reprezentant roku z polskich lig” (plebiscyt gry): ${imieINazwisko(z)} (${z.kraj}${z.klubId ? `, ${s.kluby[z.klubId]?.nazwa ?? ""}` : ""}) — ${odm(z.kadraStat?.mecze ?? 0, "mecz", "mecze", "meczów")} w kadrze w karierze.`, z.klubId === s.mojKlub);
  }
}
hakiDnia.push(smaczkiDnia);

/** Kamień milowy w kadrze (do wiadomości powrotu): debiut, 50., 100. mecz. */
export function kamienMilowy(przed: number, po: number): string {
  for (const p of [100, 50]) if (przed < p && po >= p) return `${p}. mecz w reprezentacji`;
  return przed === 0 && po > 0 ? "debiut w reprezentacji" : "";
}
