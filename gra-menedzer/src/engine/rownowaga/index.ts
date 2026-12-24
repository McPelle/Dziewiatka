// RÓWNOWAGA klub gracza ↔ kluby AI — te same mechanizmy dla wszystkich, tylko decyzje dają przewagę.
//
// Sztab: każdy klub świata ma swój sztab (sztab.ts → obsadzSztabKlubu), ale silnik czytał go wyłącznie dla klubu gracza
// (poziomSztabu). Gracz bez żadnej decyzji miał więc darmowe +5% skuteczności (analityk) i −9% straconych goli (trener
// bramkarzy) w I lidze, a kluby AI — nic, choć realnie też mają trenera bramkarzy, analityka i trenera przygotowania.
// Teraz efekt sztabu liczy się WZGLĘDEM STANDARDU SZCZEBLA (średnia sztabów klubów AI tego poziomu): klub ze
// standardowym sztabem = mnożnik 1 (kalibracja meczów AI–AI bez zmian), lepszy sztab = przewaga, wakat = strata.
// Dotyczy obu stron: kluby AI z mocniejszym sztabem też zyskują.
//
// Kondycja: zajęcia treningowe klubu gracza (generatorTreningu / dzien.ts) zabierały kondycję dzień po dniu, a kluby AI
// nie trenują „w dniach” — gracz wychodził na mecz zmęczony (klasa B: kondycja ~58 vs ~87 w AI). Teraz zmęczenie
// zwykłego mikrocyklu sztab odrabia do dnia meczu (rozruch, odnowa — realny tydzień MD-1), a koszt zostaje tylko
// z treningu ponad standard (intensywny / więcej jednostek) — to decyzja gracza.
import { kondycjaZSufitem } from "../generatorOkresuPrzygotowawczego/przygotowanie";
import { poziomSztabu } from "../sztab";
import type { Klub, RolaSztabu, StanGry } from "../types";

const aktywny = (k?: Klub) => !!k && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;

/** Poziom specjalisty w klubie (0 = wakat). Klub gracza — poziomSztabu (z personelem i tłumaczami), AI — jego sztab. */
export function poziomSztabuKlubu(s: StanGry, klubId: string, rola: RolaSztabu): number {
  if (klubId === s.mojKlub) return poziomSztabu(s, rola);
  const p = s.kluby[klubId]?.sztab?.[rola];
  if (!p) return 0;
  // cudzoziemiec słabo mówiący po polsku: klub AI ma tłumacza (jak gracz z tłumaczem — ×0,9)
  return p.kraj && p.kraj !== "Polska" && rola !== "skaut" && (p.polski ?? 0) < 55 ? Math.max(1, Math.round(p.poziom * 0.9)) : p.poziom;
}

const ROLE: RolaSztabu[] = ["asystent", "bramkarzy", "fizjo", "kondycja", "skaut", "analityk"];
/** Sesja 2 (zapis = gra bez przerwy): standardy szczebla sezonu w stanie gry (s.standardySezonu), nie w pamięci modułu.
 *  Standard liczy się przy pierwszym użyciu w sezonie ze sztabów klubów AI z tej chwili — sztaby i renoma zmieniają się
 *  w trakcie sezonu, więc po wczytaniu (pamięć modułu pusta) wychodził inny standard niż w grze bez przerwy. */
export function standardySezonu(s: StanGry): NonNullable<StanGry["standardySezonu"]> {
  if (!s.standardySezonu || s.standardySezonu.sezon !== s.sezon) s.standardySezonu = { sezon: s.sezon, sztab: {}, rozwoj: {} };
  return s.standardySezonu;
}
/** Standard szczebla: średni poziom specjalisty w klubach AI danego poziomu (raz na sezon — pierwsze użycie). */
export function standardSztabu(s: StanGry, poziom: number, rola: RolaSztabu): number {
  const c = standardySezonu(s);
  let sr = c.sztab[poziom];
  if (!sr) {
    const suma = Object.fromEntries(ROLE.map((r) => [r, 0])) as Record<RolaSztabu, number>; let n = 0;
    for (const k of Object.values(s.kluby)) {
      if (k.poziom !== poziom || k.id === s.mojKlub || !aktywny(k)) continue;
      n++; for (const r of ROLE) suma[r] += poziomSztabuKlubu(s, k.id, r);
    }
    sr = Object.fromEntries(ROLE.map((r) => [r, n ? suma[r] / n : 0])) as Record<RolaSztabu, number>;
    c.sztab[poziom] = sr;
  }
  return sr[rola];
}
const poz = (s: StanGry, klubId: string) => s.kluby[klubId]?.poziom ?? 9;
/** Różnica poziomu specjalisty klubu względem standardu jego szczebla (ujemna = słabszy sztab niż u rywali). */
export const ponadStandard = (s: StanGry, klubId: string, rola: RolaSztabu) => poziomSztabuKlubu(s, klubId, rola) - standardSztabu(s, poz(s, klubId), rola);

/** P5 (punkt 25): sztab medyczny rywala AI — mnożnik ryzyka urazu w meczu WZGLĘDEM STANDARDU SZCZEBLA (fizjoterapeuta i trener
 *  przygotowania). Klub ze standardowym sztabem = 1 (kalibracja urazów AI bez zmian), lepszy — mniej urazów, wakat — więcej.
 *  Klub prowadzony w grze liczy się jak dotąd (sztab.ts: modKontuzja — decyzje gracza / klubu zawodnika). */
export function mnoznikUrazowSztabuAI(s: StanGry, klubId: string): number {
  const k = s.kluby[klubId]; if (!k?.sztab || !aktywny(k)) return 1; // drużyny meczowe kadr, zespoły spoza piramidy — bez wpływu
  const p = poz(s, klubId);
  const f = (fz: number, kd: number) => 1 - fz * 0.06 - kd * 0.02;
  return Math.max(0.8, Math.min(1.25, f(poziomSztabuKlubu(s, klubId, "fizjo"), poziomSztabuKlubu(s, klubId, "kondycja")) / f(standardSztabu(s, p, "fizjo"), standardSztabu(s, p, "kondycja"))));
}
/** Analityk: skuteczność ataku (dawniej 1 + poziom × 1,2% tylko dla gracza). */
export function mnoznikAnalityka(s: StanGry, klubId: string): number {
  const p = poz(s, klubId);
  return (1 + poziomSztabuKlubu(s, klubId, "analityk") * 0.012) / (1 + standardSztabu(s, p, "analityk") * 0.012);
}
// ——— Trener bramkarzy: JEDNO źródło wzoru (rozwój bramkarzy w rownowaga/rozwoj.ts i gole tracone niżej; opis:
// engine/rozwojBramkarzy.README.md). Dawny sztab.ts: modRozwojBR (bezwzględnie, tylko gracz, nieużywany) usunięty. ———
/** Od szczebla 6 trener bramkarzy działa w połowie (w niższych ligach dojeżdża raz w tygodniu) — rozwój i gole tracone. */
export const wagaSzczeblaBR = (poziom: number) => (poziom >= 6 ? 0.5 : 1);
/** Dolna granica czynnika rozwoju BR wg poziomu trenera: wakat 0,80, poziom 1 — 0,85, dalej +0,02 na poziom (ciągła
 *  i rosnąca, więc czynnik = max(wzór, granica) rośnie ściśle z poziomem: wakat < poziom 1 < poziom 2 …). */
export const granicaTreneraBR = (n: number) => 0.8 + 0.05 * Math.min(1, Math.max(0, n)) + 0.02 * Math.max(0, n - 1);
/** Czynnik rozwoju treningowego bramkarzy klubu (każdy klub, także AI): 1 + (trener − standard szczebla) × 0,08
 *  (od szczebla 6 × 0,04), nie mniej niż granicaTreneraBR. Klub ze standardowym trenerem ≈ ×1. */
export function czynnikTreneraBR(s: StanGry, klubId: string): number {
  const p = poz(s, klubId), n = poziomSztabuKlubu(s, klubId, "bramkarzy");
  return Math.max(granicaTreneraBR(n), 1 + (n - standardSztabu(s, p, "bramkarzy")) * 0.08 * wagaSzczeblaBR(p));
}
/** Trener bramkarzy + analityk: mnożnik goli traconych (dawniej 1 − (br × 2% + an × 0,8%) tylko dla gracza).
 *  Trener bramkarzy od szczebla 6 — połowa (wagaSzczeblaBR, jak w rozwoju); względem standardu szczebla. */
export function mnoznikObronySztabu(s: StanGry, klubId: string): number {
  const p = poz(s, klubId), w = wagaSzczeblaBR(p);
  const f = (br: number, an: number) => 1 - (br * 0.02 * w + an * 0.008);
  return f(poziomSztabuKlubu(s, klubId, "bramkarzy"), poziomSztabuKlubu(s, klubId, "analityk")) / f(standardSztabu(s, p, "bramkarzy"), standardSztabu(s, p, "analityk"));
}
/** Trener przygotowania + fizjo: mnożnik spadku kondycji w meczu (dawniej modZmeczenie tylko dla gracza). */
export function mnoznikZmeczeniaSztabu(s: StanGry, klubId: string): number {
  const p = poz(s, klubId);
  const f = (k: number, fz: number) => 1 - (k * 0.07 + fz * 0.02);
  // słabszy sztab niż standard: najwyżej +4% zmęczenia (tydzień regeneracji 18 pkt ledwo równoważy mecz — bez limitu wakat
  // trenera przygotowania spychałby kadrę w dół co kolejkę); lepszy sztab: pełny zysk (decyzja: zatrudnij specjalistę)
  return Math.min(1.04, f(poziomSztabuKlubu(s, klubId, "kondycja"), poziomSztabuKlubu(s, klubId, "fizjo")) / f(standardSztabu(s, p, "kondycja"), standardSztabu(s, p, "fizjo")));
}
/** Trener przygotowania + fizjo: tygodniowa regeneracja kondycji ponad standard szczebla (pkt, może być ujemna). */
export function regeneracjaSztabu(s: StanGry, klubId: string): number {
  return Math.max(-1, ponadStandard(s, klubId, "kondycja") * 2 + ponadStandard(s, klubId, "fizjo") * 1.5); // strata ograniczona (j.w.)
}

// ——— Mikrocykl klubu gracza: zmęczenie z zajęć w tygodniu, odrabiane przed meczem ———
type ZTreningu = { zmeczenieTreningu?: Record<string, number> };
/** Zapamiętaj, ile kondycji zabrały dzisiejsze zajęcia (wołane z dzien.ts wokół treningu dnia). */
export function zapiszZmeczenieTreningu(s: StanGry, przed: Map<string, number>): void {
  const m = ((s as ZTreningu).zmeczenieTreningu ??= {});
  for (const [id, k] of przed) { const z = s.zawodnicy[id]; if (z && z.kondycja < k) m[id] = (m[id] ?? 0) + (k - z.kondycja); }
}
/** Zajęcia dodatkowe jednego zawodnika (trening 1:1 w karierze zawodnika) — do tego samego rejestru mikrocyklu co zajęcia
 *  drużyny, żeby sztab odrobił je przed meczem tak samo (2.0.3: bez tego zawodnik wychodził na mecz z kondycją ~40%,
 *  a koledzy ~93%). `czesc` < 1: obciążenie ponad standard (mocny 1:1) zostaje częściowo — świadoma decyzja gracza. */
export function dopiszZmeczenieTreningu(s: StanGry, id: string, ile: number, czesc = 1): void {
  if (!(ile > 0)) return;
  const m = ((s as ZTreningu).zmeczenieTreningu ??= {});
  m[id] = (m[id] ?? 0) + ile * czesc;
}
/** Przed meczem: sztab odrabia zmęczenie zwykłego tygodnia treningowego (rozruch, odnowa). Trening ponad standard
 *  (intensywność > 1 w generatorze treningu) zostawia nadwyżkę — to świadoma decyzja trenera. Zwraca liczbę zawodników. */
export function odnowaPrzedMeczem(s: StanGry, intensZmeczenie = 1): number {
  const m = (s as ZTreningu).zmeczenieTreningu;
  if (!m) return 0;
  const czesc = 1 / Math.max(1, intensZmeczenie * 0.6 + 0.4); // ta część zmęczenia, którą dałby zwykły (normalny) tydzień
  let n = 0;
  for (const [id, d] of Object.entries(m)) { const z = s.zawodnicy[id]; if (z && z.klubId === s.mojKlub && d > 0) { z.kondycja = kondycjaZSufitem(s, z, z.kondycja + d * czesc); n++; } } // sesja 5 (L1): odnowa nie przebija sufitu z przygotowania
  (s as ZTreningu).zmeczenieTreningu = undefined;
  return n;
}

/** Szybki model meczu (mecz gracza bez oglądania) nie ma przerwy w szatni, a mecze tła w lidze gracza liczy model na żywo,
 *  w którym obie jedenastki odzyskują w przerwie 3 pkt kondycji (meczNaZywo). Bez tego klub gracza tracił w każdym meczu
 *  ~3–4 pkt więcej niż rywale z jego ligi (klasa B: kondycja XI ~68% vs ~86%). Dotyczy obu drużyn meczu gracza. */
export function przerwaWSzatni(s: StanGry, sklady: readonly string[][]): void {
  for (const sk of sklady) for (const id of sk) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.min(100, z.kondycja + 3); }
}
