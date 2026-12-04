// Reorganizacja rozgrywek Podkarpackiego ZPN od sezonu 2027/28: nowa V liga (dwie grupy) między IV ligą a klasami
// okręgowymi, likwidacja klasy okręgowej Podokręgu Dębica (z pięciu okręgówek zostają cztery).
//
// Źródła (tylko w kodzie, nigdy w UI):
// • Regulamin Rozgrywek Podkarpackiego ZPN 2026/27 (v. 10.08.2026, podkarpackizpn.pl), § o awansach i spadkach ust. 7
//   oraz Załącznik nr 15 „Zasady utworzenia V lig oraz klas okręgowych na sezon 2027/2028 oraz zasady awansów i spadków
//   pomiędzy IV ligą a klasami okręgowymi od sezonu 2028/2029” (s. 75–78).
// • Komunikat Podkarpackiego ZPN z 17.07.2026 „Regulamin rozgrywek oraz przepisy licencyjne na sezon 2026/2027…”
//   (pkt 2: „Od sezonu 2027/2028 powstaną dwie grupy V ligi oraz zostanie zmniejszona ilość klas Okręgowych do 4 grup
//   (brak klasy Okręgowej Dębica)”).
//
// Struktura od 2027/28: IV liga (18) → V liga gr. I (16: Podokręgi Jarosław, Stalowa Wola + Dębica — powiaty mielecki
// i kolbuszowski) / gr. II (16: Krosno, Rzeszów + Dębica — powiaty dębicki i ropczycko-sędziszowski) → klasy okręgowe
// Jarosław, Krosno, Rzeszów, Stalowa Wola (po 16) → klasy A i B podokręgów.
// Przejście po sezonie 2026/27 (zał. 15 pkt 1): do V ligi spadają drużyny z miejsc 14–18 IV ligi (wg przynależności
// podokręgów); z okręgówek Jarosław/Stalowa Wola/Krosno/Rzeszów do V ligi przechodzą drużyny z miejsc 2–6 (mistrz awansuje
// do IV ligi), z okręgówki Dębica — 2 najlepsze drużyny z powiatów danej grupy (3. — pierwsza do uzupełnienia), pozostałe
// drużyny Dębicy idą do okręgówki Rzeszów (dębicki, ropczycko-sędziszowski) albo Stalowa Wola (mielecki, kolbuszowski).
// Od 2028/29 (zał. 15 pkt 2): z IV ligi spadają 16.–18. (+ spadkowicze z III ligi), z każdej grupy V ligi awansują 1.–2.,
// spadają 15.–16.; z każdej okręgówki awansują 1.–2. do „swojej” grupy V ligi, spadają 15.–16.
//
// Silnik prowadzi jedną ścieżkę (pion lig gracza) — reforma wstawia do niej nowy szczebel (V liga gr. I albo II, zależnie
// od podokręgu ścieżki) i przesuwa niższe klasy o jeden poziom. Ten moduł nie importuje engine/regiony.ts ani sezon.ts
// (to one wołają tu haki) — bez cykli importów.
import { SCIEZKI } from "../../data/sciezki";
import type { KlubDane } from "../../data/kluby";
import { przynaleznoscKlubu } from "../generatorPrzynaleznosci";
import type { Klub, StanGry } from "../types";

export const SEZON_REFORMY_PKR = 2027; // pierwszy sezon w nowej strukturze (2027/28)
export type GrupaV = "I" | "II";
export type OkregowkaPkr = "Jarosław" | "Krosno" | "Rzeszów" | "Stalowa Wola";

export const nazwaVLigi = (g: GrupaV) => `V liga podkarpacka (gr. ${g})`;
export const nazwaOkregowki = (o: OkregowkaPkr | "Dębica") => `Klasa okręgowa — podkarpacka (${o})`;
const RE_V = /^V liga podkarpacka \(gr\. (I|II)\)$/;
const RE_OKR = /^Klasa okręgowa — podkarpacka \((Jarosław|Krosno|Rzeszów|Stalowa Wola|Dębica)\)$/;
export const GRUPA_OKREGOWKI: Record<OkregowkaPkr, GrupaV> = { "Jarosław": "I", "Stalowa Wola": "I", "Krosno": "II", "Rzeszów": "II" };
const OKREGOWKI_GRUPY: Record<GrupaV, OkregowkaPkr[]> = { I: ["Jarosław", "Stalowa Wola"], II: ["Krosno", "Rzeszów"] };
const POWIATY_GR_I = new Set(["mielecki", "kolbuszowski"]);
/** Ile drużyn liczą grupy po reformie (zał. 15). */
export const LICZEBNOSC_REFORMY = { iv: 18, v: 16, okr: 16 };

/** Stan reformy w zapisie gry (pole leniwe — stare zapisy bez migracji). */
export interface StanReformyPkr { sezon: number; grupa: GrupaV; vLiga: string; okregowka: string; zDebicy?: boolean }
type SR = StanGry & { przepisyPzpn?: { reformaPkr?: StanReformyPkr } };
export const stanReformyPkr = (s: StanGry): StanReformyPkr | undefined => (s as SR).przepisyPzpn?.reformaPkr;

export const jestVLigaPkr = (nazwa: string) => RE_V.test(nazwa);
const grupaZNazwy = (nazwa: string): GrupaV | null => (nazwa.match(RE_V)?.[1] as GrupaV) ?? null;
const okrZNazwy = (nazwa: string): OkregowkaPkr | "Dębica" | null => (nazwa.match(RE_OKR)?.[1] as OkregowkaPkr | "Dębica") ?? null;

type KlubWe = Pick<Klub, "nazwa" | "miasto"> & { woj?: string; przynaleznosc?: Klub["przynaleznosc"] };
/** Okręgówka, do której klub należy w nowej strukturze (przynależność: podokręg + powiat). null — klub spoza Podkarpacia/nieznany. */
export function okregowkaKlubuPkr(k: KlubWe): OkregowkaPkr | null {
  const p = przynaleznoscKlubu(k); if (!p || p.woj !== "podkarpackie") return null;
  const j = p.jednostka.replace(/^PKR\//, "");
  const pow = (p.powiat ?? "").toLowerCase();
  if (j === "Jarosław" || j === "Krosno" || j === "Stalowa Wola") return j;
  // Podokręg Dębica: zespoły z okręgówki i wyżej (2026/27) dzielone wg powiatu (zał. 15 pkt 1); klasa A Dębica i niżej —
  // od 2028/29 awansuje do okręgówki Rzeszów (zał. 15 pkt 2: „klasy AI i AII Podokręgu Rzeszów oraz A Dębica”)
  if (j === "Dębica") return p.liga && /^Klasa [ABC]\b/.test(p.liga) ? "Rzeszów" : POWIATY_GR_I.has(pow) ? "Stalowa Wola" : "Rzeszów";
  if (j === "Rzeszów") return POWIATY_GR_I.has(pow) ? "Stalowa Wola" : "Rzeszów"; // klasy A III/IV (Mielec, Kolbuszowa) → okręgówka Stalowa Wola (zał. 15 pkt 2)
  return null;
}
export const grupaVKlubu = (k: KlubWe): GrupaV | null => { const o = okregowkaKlubuPkr(k); return o ? GRUPA_OKREGOWKI[o] : null; };

// ——— kluby z danych (2026/27) ———
let _okr: Map<string, KlubDane[]> | null = null;
function klubyOkregowek(): Map<string, KlubDane[]> {
  if (_okr) return _okr;
  const m = new Map<string, KlubDane[]>();
  for (const sc of SCIEZKI) for (const l of sc.ligi) if (RE_OKR.test(l.nazwa) && !m.has(l.nazwa)) m.set(l.nazwa, [...(l.kluby ?? [])]);
  _okr = m; return m;
}
/** Kluby z danych, które w nowej strukturze należą do danej okręgówki (kolejność = kolejność tabel z danych). */
export function klubyDanychOkregowki(o: OkregowkaPkr): KlubDane[] {
  const M = klubyOkregowek();
  const wlasne = M.get(nazwaOkregowki(o)) ?? [];
  const zDebicy = (M.get(nazwaOkregowki("Dębica")) ?? []).filter((d) => okregowkaKlubuPkr(d) === o);
  return [...wlasne, ...zDebicy];
}
/** Kluby z danych przypisane do grupy V ligi (okręgówki grupy + właściwa część Dębicy). */
export function klubyDanychVLigi(g: GrupaV): KlubDane[] {
  const M = klubyOkregowek();
  const out: KlubDane[] = [];
  const deb = (M.get(nazwaOkregowki("Dębica")) ?? []).filter((d) => grupaVKlubu(d) === g);
  out.push(...deb.slice(0, 3)); // zał. 15: 2 najlepsze z Dębicy + 3. jako pierwsza do uzupełnienia
  for (const o of OKREGOWKI_GRUPY[g]) out.push(...(M.get(nazwaOkregowki(o)) ?? []).slice(1, 6)); // miejsca 2–6
  for (const o of OKREGOWKI_GRUPY[g]) out.push(...(M.get(nazwaOkregowki(o)) ?? []).slice(6));
  out.push(...deb.slice(3));
  return out;
}

// ——— haki dla engine/regiony.ts (nazwy lig spoza danych 2026/27) ———
/** wojLigi: V liga podkarpacka to liga jednego województwa. */
export function wojLigiReformy(nazwa: string): string[] | null { return RE_V.test(nazwa) ? ["podkarpackie"] : null; }
/** trafiaDo: przydział do grup nowej struktury. null — reforma nie dotyczy tej pary lig. */
export function trafiaDoReformy(k: KlubWe, gorna: string, dolna: string): boolean | null {
  const gV = grupaZNazwy(dolna);
  if (gV) return grupaVKlubu(k) === gV; // IV liga → V liga: grupa wg przynależności podokręgu
  if (grupaZNazwy(gorna)) { const o = okrZNazwy(dolna); if (o && o !== "Dębica") return okregowkaKlubuPkr(k) === o; return null; }
  return null;
}
/** rodzenstwo: grupy-siostry w nowej strukturze. */
export function rodzenstwoReformy(gorna: string, dolna: string): string[] | null {
  const gV = grupaZNazwy(dolna);
  if (gV && /^IV liga podkarpacka/.test(gorna)) return [nazwaVLigi(gV === "I" ? "II" : "I")];
  const g = grupaZNazwy(gorna);
  if (g) { const o = okrZNazwy(dolna); return OKREGOWKI_GRUPY[g].filter((x) => x !== o).map(nazwaOkregowki); }
  return null;
}
/** klubyLigiZDanych: skład „z danych” nowej grupy V ligi (do uzupełnień i wirtualnych awansów). */
export function klubyLigiReformy(nazwa: string): KlubDane[] | null {
  const g = grupaZNazwy(nazwa); return g ? klubyDanychVLigi(g) : null;
}

/** Reguły granic po reformie (zał. 15 pkt 2) — dla regulyZpn. `typG>typD` jak w REGULY. */
export const REGULY_REFORMY_PKR = {
  "IV>V": { awans: 2, spadekMin: 3, opis: "Z każdej z dwóch grup V ligi awansują drużyny z miejsc 1–2; z IV ligi spadają 16.–18. i tyle więcej, ile spadnie drużyn podkarpackich z III ligi — każdy spadkowicz do grupy V ligi swojego podokręgu." },
  "V>OKR": { awans: 2, spadekMin: 2, opis: "Miejsca 1–2 każdej klasy okręgowej awansują do swojej grupy V ligi (Jarosław i Stalowa Wola — gr. I, Krosno i Rzeszów — gr. II); z V ligi spadają 15.–16. i tyle więcej, ile spadnie z IV ligi do tej grupy." },
  "OKR>A": { spadekMin: 2, opis: "Z klasy okręgowej spadają 15.–16.; awanse z klas A według decyzji podokręgów." },
} as const;

/** Czy ścieżka gracza jest podkarpacka i nadal w starej strukturze (okręgówka zaraz pod IV ligą, bez V ligi). */
export function reformaPkrDoZastosowania(s: StanGry, sezonNowy: number): boolean {
  if (sezonNowy < SEZON_REFORMY_PKR || stanReformyPkr(s) || (typeof process !== "undefined" && process.env?.BEZ_PKR)) return false;
  const iv = s.ligi[4]?.nazwa ?? "", ok = s.ligi[5]?.nazwa ?? "";
  return /^IV liga podkarpacka/.test(iv) && RE_OKR.test(ok) && !s.ligi.some((l) => RE_V.test(l.nazwa));
}

export interface NarzedziaSezonu {
  wprowadz: (d: KlubDane, poziom: number) => string;   // sezon.ts wprowadzKlub
  opusc: (id: string) => void;                          // sezon.ts opuscPiramide
  uzupelnij: (i: number, ile: number) => string[];      // sezon.ts uzupelnijLige (po wstawieniu szczebla)
}

/** Przejście 2026/27 → 2027/28 (wołane w nowySezonWlasciwy PRZED przypisaniem `nowe` do s.ligi; s.sezon = sezon kończący się).
 *  Modyfikuje `nowe`/`tabele`/s.ligi/s.wymiana/s.rozmiaryStart (wstawia szczebel na indeksie 5). Zwraca wiadomości. */
export function zastosujReformePkr(s: StanGry, nowe: string[][], tabele: string[][], n: NarzedziaSezonu): string[] {
  if (stanReformyPkr(s) && jestVLigaPkr(s.ligi[5]?.nazwa ?? "")) return porzadekOkregowkiPkr(s, nowe, tabele, n);
  if (!reformaPkrDoZastosowania(s, s.sezon + 1)) return [];
  const I_IV = 4, I_OKR = 5;
  const stara = s.ligi[I_OKR].nazwa;
  const staraOkr = okrZNazwy(stara)!;
  const moj = s.kluby[s.mojKlub];
  // Grupa ścieżki: okręgówka ścieżki (Dębica: wg powiatu klubu gracza, gdy gra on w okręgówce lub wyżej; inaczej — A Dębica → Rzeszów)
  let okrDocel: OkregowkaPkr;
  if (staraOkr !== "Dębica") okrDocel = staraOkr;
  // Dębica: klasa A Dębica zasila od reformy okręgówkę Rzeszów (zał. 15 pkt 2) — ścieżka idzie do Rzeszowa; wyjątek: klub
  // gracza gra w starej okręgówce Dębica i z powiatu mieleckiego/kolbuszowskiego przechodzi do okręgówki Stalowa Wola (pkt 1)
  else { const mo = moj && moj.poziom === I_OKR + 1 ? okregowkaKlubuPkr(moj) : null; okrDocel = mo ?? "Rzeszów"; }
  const grupa = GRUPA_OKREGOWKI[okrDocel];
  const vNazwa = nazwaVLigi(grupa), okrNazwa = nazwaOkregowki(okrDocel);
  const out: string[] = [];

  const DBG = typeof process !== "undefined" && process.env?.DEBUG_PKR; const nm = (a: string[]) => a.map((id) => s.kluby[id]?.nazwa).join(", ");
  if (DBG) require("fs").appendFileSync("/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/pkr_dbg.txt", "PRZED A: " + nm(nowe[I_OKR + 1] ?? []) + "\nPRZED B: " + nm(nowe[I_OKR + 2] ?? []) + "\nGDZIE: " + nowe.map((l, i) => i + ":" + l.filter((id) => /Łęki/.test(s.kluby[id]?.nazwa ?? "")).length).join(",") + " tab:" + tabele.map((l, i) => i + ":" + l.filter((id) => /Łęki/.test(s.kluby[id]?.nazwa ?? "")).length).join(",") + "\n");
  const zIV = new Set(s.ligi[I_IV].kluby);           // skład IV ligi kończącego się sezonu
  const pula = [...nowe[I_OKR]];                      // drużyny przypisane już do okręgówki na nowy sezon
  const tab = tabele[I_OKR] ?? [];                    // końcowa tabela starej okręgówki
  const V: string[] = [], OKR: string[] = [], odchodza: string[] = [];
  const wlasnaGrupa = (id: string) => id === s.mojKlub ? true : grupaVKlubu(s.kluby[id]) === grupa;
  const wlasnaOkr = (id: string) => id === s.mojKlub ? true : (okregowkaKlubuPkr(s.kluby[id]) ?? okrDocel) === okrDocel;
  // 1) spadkowicze z IV ligi (miejsca 14–18 i dalsze) → V liga swojej grupy
  for (const id of pula) if (zIV.has(id)) (wlasnaGrupa(id) ? V : odchodza).push(id);
  // 2) okręgówka 2026/27: miejsca 2–6 (mistrz już awansował) → V liga; Dębica: 2 najlepsze z powiatów grupy
  const zOkr = tab.filter((id) => pula.includes(id) && !zIV.has(id));
  if (staraOkr !== "Dębica") {
    for (const id of zOkr) { const m = tab.indexOf(id) + 1; if (m >= 2 && m <= 6) V.push(id); }
  } else {
    const wGrupie = zOkr.filter((id) => wlasnaGrupa(id));
    for (const id of wGrupie.slice(0, 2)) V.push(id);
  }
  // 3) reszta puli → okręgówka (swoja) albo poza ścieżką (inny podokręg/powiat — gra dalej w swojej okręgówce)
  for (const id of pula) if (!V.includes(id) && !odchodza.includes(id)) (wlasnaOkr(id) ? OKR : odchodza).push(id);
  // Klub gracza: zawsze na ścieżce (grupa ścieżki wynika z jego przynależności, gdy grał w okręgówce)
  // 4) uzupełnienie V ligi do 16 klubami z danych grupy (kolejność wg zał. 15), potem okręgówki do 16
  const wGrze = new Set(Object.values(s.kluby).filter((k) => !k.pozaPiramida).map((k) => k.nazwa));
  for (const id of [...V, ...OKR]) wGrze.add(s.kluby[id].nazwa);
  for (const id of odchodza) wGrze.delete(s.kluby[id].nazwa);
  const zajete = new Set([...wGrze, ...nowe.flat().map((id) => s.kluby[id]?.nazwa)]);
  for (const d of klubyDanychVLigi(grupa)) {
    if (V.length >= LICZEBNOSC_REFORMY.v) break;
    if (zajete.has(d.nazwa) || /\s(II|III|IV)(\s|$)/.test(d.nazwa) && zajete.has(d.nazwa.replace(/\s(II|III|IV)(?=\s|$)/, ""))) continue;
    V.push(n.wprowadz(d, I_OKR + 1)); zajete.add(d.nazwa);
  }
  for (const d of klubyDanychOkregowki(okrDocel)) {
    if (OKR.length >= LICZEBNOSC_REFORMY.okr) break;
    if (zajete.has(d.nazwa)) continue;
    OKR.push(n.wprowadz(d, I_OKR + 2)); zajete.add(d.nazwa);
  }
  // brak danych na pełną okręgówkę: dodatkowe awanse z klasy A (najwyżej w tabeli), dopiero potem nowe zgłoszenia
  let zA = false;
  if (OKR.length < LICZEBNOSC_REFORMY.okr) {
    const tabA = tabele[I_OKR + 1] ?? [], A = nowe[I_OKR + 1] ?? [];
    // najpierw utrzymanie: spadkowicze ze starej okręgówki (najwyżej w jej tabeli), potem czołówka klasy A
    const poz = (id: string) => tab.includes(id) ? tab.indexOf(id) : 1000 + (tabA.indexOf(id) + 1 || 999);
    // tylko górna połowa klasy A (dodatkowy awans nie może sięgać dołu tabeli); dalsze braki — nowe zgłoszenia
    const kand = A.filter((id) => wlasnaOkr(id) && (tab.includes(id) || !tabA.includes(id) || tabA.indexOf(id) < Math.ceil(tabA.length / 2))).sort((x, y) => poz(x) - poz(y));
    for (const id of kand) {
      if (OKR.length >= LICZEBNOSC_REFORMY.okr) break;
      OKR.push(id); A.splice(A.indexOf(id), 1);
      if (id === s.mojKlub) zA = true;
      if (id === s.mojKlub) out.push(tab.includes(id) ? `🛟 Reforma rozgrywek: ${s.kluby[id].nazwa} utrzymuje się w klasie okręgowej — w roku reformy spada mniej drużyn.` : `🎉 Reforma rozgrywek: dodatkowy awans z klasy A — ${s.kluby[id].nazwa} uzupełnia nową klasę okręgową.`);
    }
  }
  // nadmiar okręgówki (gdy po przejściu zostało więcej niż 16): najsłabsi z tabeli wracają do klasy A — tu: zachowujemy do 18
  for (const id of odchodza) if (id !== s.mojKlub) n.opusc(id);

  // 4b) klasy niżej (A, B…) wracają do dawnej liczebności dodatkowymi awansami z klasy niższej (zał. 15: „klasy A i B wg
  //     awansów i spadków podokręgu”); w najniższej klasie braki uzupełniają nowe zgłoszenia (po wstawieniu szczebla)
  const docel = (j: number) => s.rozmiaryStart?.[j] ?? tabele[j]?.length ?? nowe[j].length;
  const braki: [number, number][] = []; // [indeks przed wstawieniem szczebla, ile] — nowe zgłoszenia po wstawieniu
  for (let j = I_OKR + 1; j < nowe.length; j++) {
    if (j + 1 < nowe.length) {
      const tabN = tabele[j + 1] ?? [];
      const kand = [...nowe[j + 1]].filter((id) => !tabN.includes(id) || tabN.indexOf(id) < Math.ceil(tabN.length / 2))
        .sort((x, y) => (tabN.indexOf(x) + 1 || 999) - (tabN.indexOf(y) + 1 || 999));
      for (const id of kand) { if (nowe[j].length >= docel(j)) break; nowe[j].push(id); nowe[j + 1].splice(nowe[j + 1].indexOf(id), 1); }
    }
    if (nowe[j].length < docel(j)) braki.push([j, docel(j) - nowe[j].length]);
  }

  // 5) wstawienie szczebla
  s.ligi.splice(I_OKR, 0, { poziom: I_OKR + 1, nazwa: vNazwa, kluby: [], terminarz: [], wyniki: [] });
  s.ligi[I_OKR + 1].nazwa = okrNazwa;
  s.ligi.forEach((l, i) => { l.poziom = i + 1; });
  nowe.splice(I_OKR, 0, V); nowe[I_OKR + 1] = OKR;
  tabele.splice(I_OKR, 0, []);
  s.wymiana = [...s.wymiana]; if (s.rozmiaryStart) s.rozmiaryStart = [...s.rozmiaryStart]; // nie ruszaj tablic współdzielonych z danymi ścieżki
  s.wymiana.splice(I_OKR, 0, REGULY_REFORMY_PKR["V>OKR"].awans);
  s.wymiana[I_IV] = REGULY_REFORMY_PKR["IV>V"].awans;
  if (s.rozmiaryStart) { s.rozmiaryStart.splice(I_OKR, 0, LICZEBNOSC_REFORMY.v); s.rozmiaryStart[I_OKR + 1] = LICZEBNOSC_REFORMY.okr; }
  for (let i = I_OKR; i < nowe.length; i++) for (const id of nowe[i]) { const k = s.kluby[id]; if (k) k.poziom = i + 1; }
  // jeśli V liga nadal niepełna (brak danych) — nowe zgłoszenia przez silnik
  if (V.length < LICZEBNOSC_REFORMY.v) nowe[I_OKR] = V.concat(n.uzupelnij(I_OKR, LICZEBNOSC_REFORMY.v - V.length));
  if (OKR.length < LICZEBNOSC_REFORMY.okr - 2) nowe[I_OKR + 1] = OKR.concat(n.uzupelnij(I_OKR + 1, LICZEBNOSC_REFORMY.okr - OKR.length));
  for (const [j, ile] of braki) nowe[j + 1] = nowe[j + 1].concat(n.uzupelnij(j + 1, ile));
  for (let i = I_OKR; i < nowe.length; i++) for (const id of nowe[i]) { const k = s.kluby[id]; if (k) k.poziom = i + 1; }

  if (DBG) require("fs").appendFileSync("/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/pkr_dbg.txt", "PO A: " + nm(nowe[I_OKR + 2] ?? []) + "\nPO B: " + nm(nowe[I_OKR + 3] ?? []) + "\n");
  const st: StanReformyPkr = { sezon: s.sezon + 1, grupa, vLiga: vNazwa, okregowka: okrNazwa, ...(staraOkr === "Dębica" ? { zDebicy: true } : {}) };
  ((s as SR).przepisyPzpn ??= {}).reformaPkr = st;

  // wiadomości dla gracza
  out.push(`🏛 Podkarpacki ZPN: od sezonu ${s.sezon + 1}/${String((s.sezon + 2) % 100).padStart(2, "0")} rusza V liga w dwóch grupach, a klas okręgowych jest cztery (okręgówka Dębica przestaje istnieć). Wasza ścieżka: IV liga → ${vNazwa} → ${okrNazwa}.`);
  if (moj) {
    const i = nowe.findIndex((l) => l.includes(s.mojKlub));
    if (i === I_OKR) out.push(zIV.has(s.mojKlub)
      ? `📉 ${moj.nazwa} po spadku z IV ligi zagra w nowej V lidze (${vNazwa}) — o szczebel wyżej niż dawna okręgówka.`
      : `🎉 Reforma premiuje czołówkę okręgówki: ${moj.nazwa} zagra w nowej V lidze (${vNazwa}).`);
    else if (i === I_OKR + 1 && !zA) out.push(`📋 ${moj.nazwa} zostaje w klasie okręgowej (${okrNazwa}), która od teraz jest siódmym szczeblem — awans dają miejsca 1–2 (do ${vNazwa}).`);
    else if (i > I_OKR + 1) out.push(`📋 Wasza klasa przesuwa się o szczebel niżej — nad okręgówką powstała V liga.`);
  }
  return out;
}

/** Po reformie, co sezon: klasa A Dębica (i A III Rzeszów) zasila dwie okręgówki — beniaminek z innej okręgówki niż ta na
 *  ścieżce gra w swojej (poza symulacją), a jego miejsce zajmuje kolejna drużyna klasy A z tej okręgówki (zał. 15: kluby
 *  powiatu mieleckiego i kolbuszowskiego — gr. I / okr. Stalowa Wola, dębickiego i ropczycko-sędziszowskiego — gr. II / okr. Rzeszów). */
function porzadekOkregowkiPkr(s: StanGry, nowe: string[][], tabele: string[][], n: NarzedziaSezonu): string[] {
  const I = 6; const okr = okrZNazwy(s.ligi[I]?.nazwa ?? ""); if (!okr || okr === "Dębica" || !nowe[I + 1]) return [];
  const byli = new Set([...(s.ligi[I].kluby ?? []), ...(s.ligi[I - 1]?.kluby ?? [])]);
  const obcy = (id: string) => { if (id === s.mojKlub || byli.has(id)) return false; const k = s.kluby[id]; const o = k ? okregowkaKlubuPkr(k) : null; return !!o && o !== okr; };
  const out: string[] = [];
  const tabA = tabele[I + 1] ?? [];
  const doZamiany = nowe[I].filter(obcy); if (!doZamiany.length) return out;
  for (const id of doZamiany) {
    nowe[I].splice(nowe[I].indexOf(id), 1);
    n.opusc(id);
    const zast = [...nowe[I + 1]].sort((x, y) => (tabA.indexOf(x) + 1 || 999) - (tabA.indexOf(y) + 1 || 999)).find((x) => !obcy(x) && (x === s.mojKlub || !!s.kluby[x]));
    if (zast) { nowe[I + 1].splice(nowe[I + 1].indexOf(zast), 1); nowe[I].push(zast); s.kluby[zast].poziom = I + 1; if (zast === s.mojKlub) out.push(`🎉 ${s.kluby[zast].nazwa} awansuje do ${s.ligi[I].nazwa} — miejsce zwolnione przez beniaminka z innej klasy okręgowej.`); }
  }
  // klasa A: luka po dodatkowym awansie — nowe zgłoszenie (klub z danych podokręgu albo nowa drużyna), bez dodatkowych awansów niżej
  { const docel = s.rozmiaryStart?.[I + 1] ?? s.ligi[I + 1].kluby.length;
    if (nowe[I + 1].length < docel) nowe[I + 1] = nowe[I + 1].concat(n.uzupelnij(I + 1, docel - nowe[I + 1].length)); }
  return out;
}
