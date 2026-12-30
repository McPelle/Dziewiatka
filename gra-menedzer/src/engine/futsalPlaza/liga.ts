// Futsal i piłka plażowa — drużyny (fikcyjne), terminarz, symulacja meczów (Poisson), tabela. Ligi tworzone tylko,
// gdy gra w nich śledzona osoba; kolejki z datą ≤ dziś rozgrywane przy najbliższym dniu (także „zaległe”).
import type { StanGry } from "../types";
import { losFP, stanFP } from "./stan";
import { rozgrywki, terminy } from "./rozgrywki";
import { normWoj, regionLigi } from "./piramida";
import { MIASTA } from "./puchar";
import { KLUBY_FE_2026, TERMINARZ_FE_2026, TERMINY_FE_2026, realneFE } from "./kluby2026";
import type { LigaFP, MeczFP } from "./typy";
import { WALKOWER, walkowerFutsal, walkowerPlaza, type PowodWalkowera, type PowodWalkoweraPlazy } from "./przepisyMeczu";
import { losTabeli } from "../tabelaLosowanie";
import { MIASTA_WOJ } from "../../data/miastaWoj";
import { dataB } from "../smaczkiB/stan";
import { sezonDaty } from "./zgoda";
import { ustawUjemneLicencji } from "./licencja";
import { klubyLigi } from "./piramidaKlubow";

const RDZEN = { futsal: ["Parkiet", "Kometa", "Iskra Hala", "Sprint", "Odlot", "Bandy", "Tempo", "Rykoszet", "Zryw", "Halny"], plaza: ["Piasek", "Fala", "Mewa", "Bryza", "Wydma", "Muszla", "Latarnia", "Mola", "Przypływ", "Słońce"] };

/** Miasta regionu do nazw drużyn (prawdziwe miasta z klubów w grze). */
function miastaRegionu(s: StanGry, woj: string | undefined, dysc: "futsal" | "plaza", ile: number, klucz: string): string[] {
  const r = losFP(s, "miasta", klucz);
  const wszystkie = [...new Set(Object.values(s.kluby).filter((k) => !woj || k.woj === woj).map((k) => k.miasto))].sort();
  const morze = ["Gdańsk", "Gdynia", "Sopot", "Kołobrzeg", "Ustka", "Władysławowo", "Łeba", "Międzyzdroje", "Darłowo", "Hel", "Łódź", "Warszawa", "Poznań", "Wrocław", "Szczecin", "Białystok"];
  const baza = dysc === "plaza" ? morze : wszystkie.length >= ile ? wszystkie : [...new Set([...wszystkie, ...Object.values(s.kluby).map((k) => k.miasto)])].sort();
  return r.tasuj([...baza]).slice(0, ile);
}
/** 2.1.23 (miasta ZPN): próg nowej reguły nazw III ligi futsalu — pierwszy sezon (futsalowy, 1.07–30.06), którego ligi fZPN biorą miasta
 *  z własnego województwa. Ustalany raz, przy pierwszym wywołaniu ligaFP po wejściu zmiany: stan bez lig (nowa gra) — bieżący sezon;
 *  stary zapis z ligami — dopiero następny sezon (trwający sezon i ligi już utworzone bez zmian). Pole zapisu opcjonalne. */
function progMiastZPN(s: StanGry, st: ReturnType<typeof stanFP>): number {
  if (st.miastaZPNOd === undefined) { const biez = sezonDaty(dataB(s)); st.miastaZPNOd = Object.keys(st.ligi).length ? biez + 1 : biez; }
  return st.miastaZPNOd;
}
/** 2.1.23 (miasta ZPN): miejscowości województwa z danych gry — najpierw miasta (MIASTA[woj]), potem mniejsze miejscowości
 *  (MIASTA_WOJ „województwo|miejscowość” i miejscowości klubów 11-osobowych z tym województwem), bez powtórzeń. */
export function miejscowosciWoj(s: StanGry, woj: string): { miasta: string[]; mniejsze: string[] } {
  const miasta = [...(MIASTA[woj] ?? [])]; const juz = new Set(miasta);
  const mniejsze = [...new Set([...Object.keys(MIASTA_WOJ).filter((k) => k.startsWith(`${woj}|`)).map((k) => k.slice(woj.length + 1)),
    ...Object.values(s.kluby).filter((k) => normWoj(k.woj) === woj && !!k.miasto).map((k) => k.miasto)])].filter((m) => !juz.has(m)).sort();
  return { miasta, mniejsze };
}
/** 2.1.23 (miasta ZPN): nazwy drużyn III ligi futsalu w województwie — osobny strumień „miastaZPN2” (strumienie „miasta” i „liga” bez zmian);
 *  każda drużyna z innej miejscowości województwa (miasta, potem mniejsze), nazwa unikalna względem klubów 11-osobowych i drużyn
 *  wszystkich lig oraz pucharów hali i plaży w stanie gry. */
function nazwyZPN(s: StanGry, woj: string, ile: number, klucz: string, zajete: Set<string>): { nazwa: string; miasto: string }[] {
  const r = losFP(s, "miastaZPN2", klucz); const { miasta, mniejsze } = miejscowosciWoj(s, woj);
  const lista = [...r.tasuj(miasta), ...r.tasuj(mniejsze)]; const out: { nazwa: string; miasto: string }[] = []; let p = 0;
  const wolna = (m: string) => r.tasuj([...RDZEN.futsal]).map((x) => `${x} ${m}`).find((n) => !zajete.has(n));
  while (out.length < ile && p < lista.length) { const m = lista[p++]; const n = wolna(m); if (n) { zajete.add(n); out.push({ nazwa: n, miasto: m }); } }
  for (let i = 0; out.length < ile && i < lista.length * 2; i++) { const m = lista[i % lista.length]; const n = wolna(m); if (n) { zajete.add(n); out.push({ nazwa: n, miasto: m }); } } // zapas: druga drużyna z miejscowości
  return out;
}
function okrezny(n: number, rewanz: boolean): [number, number][][] {
  const ids = Array.from({ length: n % 2 ? n + 1 : n }, (_, i) => i); const N = ids.length; const out: [number, number][][] = [];
  for (let r = 0; r < N - 1; r++) {
    const k: [number, number][] = [];
    for (let i = 0; i < N / 2; i++) { const a = ids[i], b = ids[N - 1 - i]; if (a < n && b < n) k.push(r % 2 ? [b, a] : [a, b]); }
    out.push(k); ids.splice(1, 0, ids.pop()!);
  }
  return rewanz ? [...out, ...out.map((k) => k.map(([a, b]) => [b, a] as [number, number]))] : out;
}
/** Siły klubów z piramidy rozłożone na szerokość ligi: odchylenie jak przy losie 50 punktów (14,4) — z takim rozrzutem zgodny jest rozkład
 *  wyników Futsal Ekstraklasy (837 meczów, daneWynikowFE.json). Piramida trzyma siłę długofalową (węższą); kolejność i średnia bez zmian. */
export function rozrzutSil(s: number[]): number[] {
  const n = s.length, sr = s.reduce((a, x) => a + x, 0) / Math.max(1, n), od = Math.sqrt(s.reduce((a, x) => a + (x - sr) ** 2, 0) / Math.max(1, n));
  const w = od > 0.5 ? Math.min(4, 14.4 / od) : 1; return s.map((x) => Math.max(5, Math.min(95, Math.round(sr + (x - sr) * w))));
}
/** Liga (tworzona leniwie): klucz = kod|rok|region. Druga drużyna (indeks 0) to drużyna osoby, jeśli podano. */
export function ligaFP(s: StanGry, kod: string, rok: number, woj: string | undefined, druzynaOsoby?: { nazwa: string; miasto: string }): LigaFP {
  // 2.1.18: I i II liga futsalu w grupach wg ZPN (regulamin PZPN II/25 z 11.08.2025) — klucz i miasta grupy; reszta bez zmian
  const r0 = rozgrywki(kod); const reg = regionLigi(kod, r0.poziom, woj); const key = `${kod}|${rok}|${reg.id}`;
  const st = stanFP(s); progMiastZPN(s, st); if (st.ligi[key]) { const L = st.ligi[key]; if (druzynaOsoby && !L.druzyny.some((d) => d.nazwa === druzynaOsoby.nazwa)) { L.druzyny[L.druzyny.length - 1] = { ...druzynaOsoby, sila: L.druzyny[L.druzyny.length - 1].sila }; ustawUjemneLicencji(s, L); } else if (L.ujemne === undefined) ustawUjemneLicencji(s, L); return L; }
  const r = losFP(s, "liga", key);
  const miasta = reg.woj ? losFP(s, "miasta", key).tasuj(reg.woj.flatMap((w) => MIASTA[w] ?? [])).slice(0, r0.druzyn) : miastaRegionu(s, r0.poziom <= 1 ? undefined : woj, r0.dysc, r0.druzyn, key);
  const uzyte = new Set<string>();
  // 2.1.18 (H6/H7): Futsal Ekstraklasa 2026/27 — prawdziwe kluby i terminarz (kluby2026.ts); siła — model (ten sam los „liga”)
  const realne = realneFE(kod, rok);
  const druzyny = realne ? KLUBY_FE_2026.map((k) => ({ nazwa: k.nazwa, miasto: k.miasto, sila: Math.round((35 + r.f() * 50) - r0.poziom * 6) })) : Array.from({ length: r0.druzyn }, (_, i) => {
    let nazwa = ""; const m = miasta[i % Math.max(1, miasta.length)] ?? "Miasto";
    for (let p = 0; p < 20 && (!nazwa || uzyte.has(nazwa)); p++) nazwa = `${r.wybierz(RDZEN[r0.dysc])} ${m}`;
    uzyte.add(nazwa);
    return { nazwa, miasto: m, sila: Math.round((35 + r.f() * 50) - r0.poziom * 6) };
  });
  // 2.2.0 (FP1): kluby z piramidy — prawdziwe z 2026/27 grają dalej, awansują i spadają (piramidaKlubow.ts)
  const sklad = realne ? undefined : klubyLigi(s, kod, rok, reg.id);
  if (sklad?.length) { const sily = rozrzutSil(sklad.map((k) => k.s)); druzyny.splice(0, druzyny.length, ...sklad.map((k, i) => ({ nazwa: k.n, miasto: k.m, sila: sily[i] }))); }
  // 2.1.23 (miasta ZPN): III liga futsalu w województwie od sezonu progu — nazwy i miasta z województwa (osobny los; siła z losu „liga” bez zmian)
  const wZ = normWoj(reg.id);
  if (!sklad?.length && kod === "fZPN" && MIASTA[wZ] && rok >= progMiastZPN(s, st)) {
    const zajete = new Set<string>([...Object.values(s.kluby).map((k) => k.nazwa), ...Object.values(st.ligi).flatMap((x) => x.druzyny.map((d) => d.nazwa)),
      ...Object.values(st.puchary ?? {}).flatMap((x) => x.druzyny.map((d) => d.nazwa)), ...(druzynaOsoby ? [druzynaOsoby.nazwa] : [])]);
    nazwyZPN(s, wZ, druzyny.length, key, zajete).forEach((n, i) => { druzyny[i] = { ...n, sila: druzyny[i].sila }; });
  }
  if (druzynaOsoby && !druzyny.some((d) => d.nazwa === druzynaOsoby.nazwa)) druzyny[druzyny.length - 1] = { ...druzynaOsoby, sila: druzyny[druzyny.length - 1].sila };
  const terminarz = realne ? TERMINARZ_FE_2026.map((k) => k.map(([a, b]) => [a, b] as [number, number])) : okrezny(druzyny.length, r0.format === "liga");
  const L: LigaFP = { key, kod, dysc: r0.dysc, nazwa: reg.nazwa ? `${r0.nazwa}, ${reg.nazwa}` : r0.nazwa, poziom: r0.poziom, sezon: rok, druzyny, terminy: realne ? [...TERMINY_FE_2026] : terminy(kod, rok, terminarz.length), terminarz, wyniki: terminarz.map(() => null) };
  ustawUjemneLicencji(s, L); // 2.1.26 (H29): sankcja punktowa licencji odejmowana w tabeli
  st.ligi[key] = L; return L;
}

/** Czerwona kartka drużyny w meczu (2.1.16, model): szansa na mecz, minuty osłabienia z przepisów FIFA, długość meczu (futsal 2×20, plaża 3×12), mnożnik tempa goli w przewadze. */
/** 2.1.20 (kalibracja z oficjalnymi sprawozdaniami Futsal Ekstraklasy 2025/26 — futsalekstraklasa.pl, terminarz sezonu, 240 meczów):
 *  czerwone kartki 0,183 na mecz → futsal 0,09 na drużynę. Remisy (2.1.24, decyzja koordynatora): norma 12,5% z 837 meczów fazy zasadniczej
 *  FE 2023/24–2026/27 (futsalekstraklasa.pl, terminarze; scripts/futsalPlaza3d/daneWynikowFE.json) zamiast 15% z samego 2025/26 —
 *  REMIS_FUTSAL 0,145 (z 0,24) daje w grze 12–13% (rozkladWynikow.ts, 20 sezonów). Plaża — brak
 *  opublikowanych statystyk Ekstraklasy plażowej 2026: bez zmian (MODEL). */
export const CZERWONA_SZANSA: Record<string, number> = { futsal: 0.09, plaza: 0.06 };
export const REMIS_FUTSAL = 0.145;
/** 2.1.20: żółte kartki w futsalu — norma 1,63 na mecz (391 w 240 sprawozdaniach FE 2025/26); drużyna słabsza fauluje częściej (MODEL rozkładu). */
export const ZOLTE_FUTSAL = 1.63;
export const CZERWONA_FP = { szansa: 0.06, minuty: 2, dlugosc: { futsal: 40, plaza: 36 } as Record<string, number>, przewaga: 2.5 };
/** 2.1.20 (audyt kartek wg przepisów FIFA): kolory kartek w obu dyscyplinach — tylko żółta (napomnienie) i czerwona (wykluczenie).
 *  Futsal Laws of the Game 2025/26, Przepis 12.3 i Beach Soccer Laws of the Game 2024/25, Przepis 12.3: „The yellow card communicates
 *  a caution and the red card communicates a sending-off”. Niebieskiej kartki w żadnym z tych przepisów nie ma (w tekście plażowym słowo
 *  „blue” pada tylko przy kolorze taśmy linii boiska, Przepis 1.2). Osłabienie po czerwonej: 2 minuty gry albo do gola rywala w przewadze —
 *  w obu dyscyplinach (futsal — Przepis 3.8, plaża — Przepis 3.8). */
export const KARTKI_FP = { kolory: ["żółta", "czerwona"] as const, oslabienieMin: 2, golKonczyOslabienie: { futsal: true, plaza: true } as Record<string, boolean> };

/** Futsal (2.1.17, model): faule drużyny na połowę, limit bez kary (5 — od 6. rzut z 10 m, przepisy FIFA), skuteczność rzutu z 10 m, przekroczenia 4 sekund na mecz i szansa gola z rzutu pośredniego. */
export const FAULE_FP = { srednioNaPolowe: 3.2, limitBezKary: 5, skutecznosc10m: 0.5, czterySekundy: 0.3, golZPosredniego: 0.08 };

/** Plaża (P136, model): dogrywka 3 min (przepisy gry w beach soccer), szansa serii karnych dłuższej niż 3 strzały. */
export const DOGRYWKA_PLAZA = { minuty: 3, naglaSmierc: 0.35 };
const poissonR = (f: () => number, lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= f(); } while (p > e); return k - 1; };
/** Kto wygrał mecz (plaża: także po karnych): 0 — gospodarz (a), 1 — gość (b), null — remis. */
export const zwyciezcaFP = (m: MeczFP): 0 | 1 | null => m.ga > m.gb ? 0 : m.gb > m.ga ? 1 : m.karne ? (m.karne[0] > m.karne[1] ? 0 : 1) : null;
/** Punkty za mecz: futsal 3/1/0 (regulamin Futsal Ekstraklasy art. 4); plaża 3 — w czasie gry, 2 — po dogrywce, 1 — po karnych, 0 — porażka
 *  (regulamin rozgrywek piłki plażowej PZPN 2026, art. 8 ust. 1). */
export function punktyFP(dysc: "futsal" | "plaza", m: MeczFP): [number, number] {
  if (m.wo?.winna === 2) return [0, 0]; // 2.1.25 (P123): walkower obustronny — punktów nie dostaje żadna drużyna (README: model zapisu 0:0)
  const z = zwyciezcaFP(m);
  if (z === null) return [1, 1];
  const w = dysc === "plaza" ? (m.roz === "karne" ? 1 : m.roz === "dogr" ? 2 : 3) : 3;
  return z === 0 ? [w, 0] : [0, w];
}

/** 2.1.24 (kalibracja rozkładu różnicy bramek z oficjalnymi terminarzami Futsal Ekstraklasy 2023/24–2026/27 — futsalekstraklasa.pl,
 *  837 meczów fazy zasadniczej, scripts/futsalPlaza3d/daneWynikowFE.json): wykładnik exp(Δ/45) bez ograniczenia dawał przy skrajnych
 *  parach (siły 30 i 78) za długi ogon — różnica ≥ 12 goli 1,4% meczów wobec 0,7% w danych, maks. 20:0 (w danych 15:1). Tłumienie
 *  x → K·tanh(x/K) (małe różnice prawie bez zmian). Plaża — ten sam model (brak opublikowanych wyników, MODEL). */
export const ROZNICA_SIL_FP = { K: 1.6 };
export const tlumRoznicy = (x: number) => ROZNICA_SIL_FP.K * Math.tanh(x / ROZNICA_SIL_FP.K);
/** Symulacja meczu: gole ~ Poisson; futsal ok. 6 goli na mecz, plaża ok. 8 (model). */
export function symulujMecz(s: StanGry, L: LigaFP, kol: number, a: number, b: number, bonusA = 0, bonusB = 0): MeczFP {
  const r = losFP(s, "mecz", L.key, kol, a, b);
  const sr = L.dysc === "futsal" ? 3 : 4; const sa = L.druzyny[a].sila + bonusA + 3, sb = L.druzyny[b].sila + bonusB;
  const poisson = (lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= r.f(); } while (p > e); return k - 1; };
  // 2.1.24 (rozkład wyników): wpływ różnicy sił na oczekiwane gole tłumiony przy dużych różnicach (ROZNICA_SIL_FP) — te same losowania „mecz”
  const x = tlumRoznicy((sa - sb) / 45);
  let ga = poisson(sr * Math.exp(x)), gb = poisson(sr * Math.exp(-x));
  // 2.1.16: czerwona kartka = 2 minuty gry w osłabieniu (przepisy FIFA: futsal i plaża — do 2 min albo do straconego gola, Przepis 3.8).
  // Osobny los, żeby podstawowe wyniki zostały takie same; skutek: szansa rywala na dodatkowego gola w przewadze (model).
  const rc = losFP(s, "czerwona", L.key, kol, a, b); const czerw: [number, number] = [0, 0];
  const maCz = [0, 1].map(() => rc.szansa(CZERWONA_SZANSA[L.dysc] ?? CZERWONA_FP.szansa)); // te same losowania co przed P129 (kolejność bez zmian)
  // P129 (futsal, FIFA Law 3): obie drużyny wykluczone w tym samym czasie — w części wspólnej 4 na 4: brak przewagi, gol nie zmienia liczebności.
  // Minuty kartek z osobnego losu („czerwonaMin”) — tylko przy dwóch czerwonych, więc pozostałe mecze bez zmian.
  let wspolne = 0;
  if (L.dysc === "futsal" && maCz[0] && maCz[1]) { const rm = losFP(s, "czerwonaMin", L.key, kol, a, b); const d = CZERWONA_FP.dlugosc.futsal - CZERWONA_FP.minuty;
    const t0 = rm.f() * d, t1 = rm.f() * d; wspolne = Math.max(0, CZERWONA_FP.minuty - Math.abs(t0 - t1)); }
  // 2.1.20 (plaża, Beach Soccer Laws 2024/25, Przepis 3.8): ta sama zasada — „If both teams are playing with three or four players and a goal
  // is scored, neither team is increased”. Osobny los „czerwonaMinPlaza” (tylko przy dwóch czerwonych na plaży) — inne losowania bez zmian.
  if (L.dysc === "plaza" && maCz[0] && maCz[1]) { const rm = losFP(s, "czerwonaMinPlaza", L.key, kol, a, b); const d = CZERWONA_FP.dlugosc.plaza - CZERWONA_FP.minuty;
    const t0 = rm.f() * d, t1 = rm.f() * d; wspolne = Math.max(0, CZERWONA_FP.minuty - Math.abs(t0 - t1)); }
  for (const [i, sil, ps] of [[0, sb, sa], [1, sa, sb]] as const) {
    if (!maCz[i]) continue; czerw[i]++;
    const lamPP = sr * (CZERWONA_FP.minuty - wspolne) / CZERWONA_FP.dlugosc[L.dysc] * CZERWONA_FP.przewaga * Math.exp((sil - ps) / 45);
    // stracony gol kończy osłabienie: futsal (Futsal Laws 2025/26, Przepis 3.8) i — od 2.1.20 — plaża (Beach Soccer Laws 2024/25, Przepis 3.8:
    // „unless a goal is scored before the two minutes have elapsed”); losowanie bez zmian, zmienia się tylko górny limit goli w przewadze
    let ex = poisson(lamPP); if (KARTKI_FP.golKonczyOslabienie[L.dysc]) ex = Math.min(1, ex);
    if (i === 0) gb += ex; else ga += ex;
  }
  // 2.1.17 (futsal, przepisy FIFA): faule akumulowane — od 6. faulu drużyny w połowie rywal wykonuje rzut z drugiego punktu karnego (10 m);
  // przekroczenie 4 sekund przy wznowieniu = rzut wolny pośredni dla rywala. Osobny los, podstawowe wyniki bez zmian (model).
  const akum: [number, number] = [0, 0]; const fa: [[number, number], [number, number]] = [[0, 0], [0, 0]]; // fa: faule drużyny w połowach (minutaFP — faule akumulowane)
  const c4: [number, number] = [0, 0]; // 2.1.26 (H25): przekroczenia 4 sekund drużyn (te same losowania — tylko zapis; scena 3D je pokazuje)
  const akumG: [number, number] = [0, 0]; // 2.1.24: gole z tych rzutów z 10 m (te same losowania — tylko zapis wyniku; scena 3D gra je jako DFKSAF)
  if (L.dysc === "futsal") {
    const rf = losFP(s, "faule", L.key, kol, a, b);
    for (const [i, sil, ps] of [[0, sa, sb], [1, sb, sa]] as const) {
      let szanse = 0;
      for (let pol = 0; pol < 2; pol++) { const f = poisson(FAULE_FP.srednioNaPolowe * Math.exp((ps - sil) / 90)); fa[i][pol] = f; szanse += Math.max(0, f - FAULE_FP.limitBezKary); }
      let ex = 0; for (let k = 0; k < szanse; k++) if (rf.szansa(FAULE_FP.skutecznosc10m)) ex++; akumG[i] = ex;
      const cztery = poisson(FAULE_FP.czterySekundy); c4[i] = cztery; for (let k = 0; k < cztery; k++) if (rf.szansa(FAULE_FP.golZPosredniego)) ex++;
      akum[i] = szanse; if (i === 0) gb += ex; else ga += ex;
    }
  }
  // 2.1.20: żółte kartki drużyn (futsal) — osobny los „zolteFE”, pozostałe losowania meczu bez zmian
  const zolte: [number, number] = [0, 0];
  if (L.dysc === "futsal") { const rz = losFP(s, "zolteFE", L.key, kol, a, b); const pz = (lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= rz.f(); } while (p > e); return k - 1; };
    zolte[0] = pz(ZOLTE_FUTSAL / 2 * Math.exp((sb - sa) / 90)); zolte[1] = pz(ZOLTE_FUTSAL / 2 * Math.exp((sa - sb) / 90)); }
  const cz = { ...(czerw[0] || czerw[1] ? { czerw } : {}), ...(zolte[0] || zolte[1] ? { zolte } : {}), ...(akum[0] || akum[1] ? { z10m: akum, z10mG: akumG } : {}), ...(L.dysc === "futsal" ? { fa } : {}), ...(c4[0] || c4[1] ? { c4 } : {}) };
  // P136 — plaża: remis po czasie gry rozstrzyga dogrywka (3 min, przepisy gry w beach soccer), a po niej rzuty karne (seria po 3,
  // dalej do skutku); punkty za zwycięstwo zależą od sposobu (regulamin PZPN 2026 art. 8 ust. 1). Osobny los — wyniki bez remisu bez zmian.
  if (L.dysc === "plaza" && ga === gb) {
    const rd = losFP(s, "plazaDogr", L.key, kol, a, b);
    const da = poissonR(rd.f, sr * DOGRYWKA_PLAZA.minuty / CZERWONA_FP.dlugosc.plaza * Math.exp((sa - sb) / 45));
    const db = poissonR(rd.f, sr * DOGRYWKA_PLAZA.minuty / CZERWONA_FP.dlugosc.plaza * Math.exp((sb - sa) / 45));
    if (da !== db) return { a, b, ga: ga + da, gb: gb + db, data: L.terminy[kol], roz: "dogr", dk: true, ...cz };
    const wygrA = rd.szansa(1 / (1 + Math.exp((sb - sa) / 60))); // karne: lekka przewaga lepszej drużyny (model)
    // seria po 3 strzały; przy remisie w serii — dalsze kolejki do pierwszej różnicy (nagła śmierć)
    let wyg: number, prz: number;
    if (rd.szansa(DOGRYWKA_PLAZA.naglaSmierc)) { const n = rd.int(1, 3); wyg = n + rd.int(1, 3); prz = wyg - 1; }
    else { wyg = rd.int(2, 3); prz = rd.int(0, wyg - 1); }
    return { a, b, ga: ga + da, gb: gb + db, data: L.terminy[kol], roz: "karne", dk: true, karne: wygrA ? [wyg, prz] : [prz, wyg], ...cz };
  }
  // 2.1.20: futsal — część meczów wygranych jednym golem kończy się remisem (wyrównanie w końcówce; gole niezależne zaniżają remisy).
  // Osobny los „remisFE” — losowania wyniku, kartek i fauli bez zmian; zwycięzcy ubywa jednego gola (średnia goli bliżej normy 6,96).
  if (L.dysc === "futsal" && Math.abs(ga - gb) === 1 && losFP(s, "remisFE", L.key, kol, a, b).szansa(REMIS_FUTSAL)) { if (ga > gb) ga--; else gb--; }
  return { a, b, ga, gb, data: L.terminy[kol], ...cz };
}

/** 2.1.25 (P123, P143): wynik meczu po walkowerze — przepisyMeczu.walkowerFutsal (0:5; art. 5.8 FE — korzystniejszy wynik z boiska
 *  zostaje, gdy mecz rozegrano) i walkowerPlaza (0:5, kara za niestawienie 1000 zł, zwycięzca 3 pkt — w tabeli jak zwycięstwo w czasie gry).
 *  Futsal: kara za niestawienie z WALKOWER.karyNiestawienie (I liga 5000 zł, II liga 2000 zł). Plaża — walkower obustronny: MODEL jak w futsalu
 *  (0:0, bez punktów; II/29 nie opisuje). `boisko` — mecz rozegrany (walkower po proteście); bez niego mecz się nie odbył (bez kartek i fauli). */
export function walkowerMeczuFP(L: LigaFP, kol: number, a: number, b: number, winna: 0 | 1 | 2, powod: PowodWalkowera | PowodWalkoweraPlazy, boisko?: MeczFP): MeczFP {
  const data = L.terminy[kol]; const nies = powod === "niestawienie" || powod === "mniejNiz3";
  const kara = L.dysc === "futsal" ? (nies ? WALKOWER.karyNiestawienie[L.kod] : undefined) : winna === 2 ? undefined : walkowerPlaza(winna, powod as PowodWalkoweraPlazy).kara || undefined;
  const wynik = L.dysc === "futsal" || winna === 2 ? walkowerFutsal(winna, boisko ? [boisko.ga, boisko.gb] : undefined) : walkowerPlaza(winna, powod as PowodWalkoweraPlazy);
  const pole = boisko ? (({ roz: _r, karne: _k, dk: _d, wo: _w, ...x }) => x)(boisko) : { a, b, data };
  return { ...pole, a, b, ga: wynik.ga, gb: wynik.gb, data, wo: { winna, powod, ...(kara ? { kara } : {}), ...(boisko ? { boisko: (({ wo: _w, ...x }) => x)(boisko) } : {}) } };
}

export interface WierszFP { i: number; nazwa: string; m: number; w: number; r: number; p: number; bz: number; bs: number; pkt: number; wWyj: number; wDogr: number; wKarne: number; /** 2.1.26 (H29): punkty ujemne (licencja), już odjęte w pkt */ ujemne?: number }
/** Tabela (P121 futsal, P136 plaża) — kryteria przy równej liczbie punktów wg regulaminów, nie z piłki 11-osobowej:
 *  futsal — regulamin Futsal Ekstraklasy 2024/25 i lata następne, art. 5.2–5.4: mecze bezpośrednie (punkty, bilans, przy >2 także
 *  bramki) tylko po rozegraniu wszystkich meczów między drużynami, potem bilans i bramki całego cyklu, zwycięstwa, zwycięstwa na
 *  wyjeździe, losowanie; plaża — regulamin PZPN 2026 art. 8 ust. 2: przy dwóch wynik meczu bezpośredniego, przy więcej punkty
 *  i bilans w meczach między nimi, bilans i bramki całego cyklu, losowanie (przed meczem bezpośrednim — bilans i bramki, model). */
export function tabelaFP(L: LigaFP): WierszFP[] {
  const t: WierszFP[] = L.druzyny.map((d, i) => ({ i, nazwa: d.nazwa, m: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, pkt: 0, wWyj: 0, wDogr: 0, wKarne: 0 }));
  const mecze = L.wyniki.flatMap((k) => k ?? []);
  for (const m of mecze) {
    const A = t[m.a], B = t[m.b]; A.m++; B.m++; A.bz += m.ga; A.bs += m.gb; B.bz += m.gb; B.bs += m.ga;
    const [pa, pb] = punktyFP(L.dysc, m); A.pkt += pa; B.pkt += pb;
    if (m.wo?.winna === 2) { A.p++; B.p++; continue; } // 2.1.25 (P123): walkower obustronny — porażka obu drużyn
    const z = zwyciezcaFP(m);
    if (z === null) { A.r++; B.r++; continue; }
    const W = z === 0 ? A : B, P = z === 0 ? B : A; W.w++; P.p++;
    if (z === 1) W.wWyj++;
    if (m.roz === "dogr") W.wDogr++; else if (m.roz === "karne") W.wKarne++;
  }
  // 2.1.26 (H29): sankcja punktowa z decyzji licencyjnej (PZPN V/85; licencja.ts) — odjęta od punktów drużyny przed ustaleniem kolejności
  for (const w of t) { const u = L.ujemne?.[w.nazwa]; if (u) { w.pkt -= u; w.ujemne = u; } }
  const los = (w: WierszFP) => losTabeli(L.sezon, L.key, w.nazwa);
  const bil = (w: WierszFP) => w.bz - w.bs;
  const ogolne = (x: WierszFP, y: WierszFP) => bil(y) - bil(x) || y.bz - x.bz;
  const futsalDalej = (x: WierszFP, y: WierszFP) => ogolne(x, y) || y.w - x.w || y.wWyj - x.wWyj;
  // mini-tabela grupy drużyn z równą liczbą punktów
  const mini = (ids: Set<number>) => {
    const r = new Map<number, { pkt: number; bz: number; bs: number }>([...ids].map((i) => [i, { pkt: 0, bz: 0, bs: 0 }]));
    for (const m of mecze) if (ids.has(m.a) && ids.has(m.b)) {
      const A = r.get(m.a)!, B = r.get(m.b)!; const [pa, pb] = punktyFP(L.dysc, m);
      A.pkt += pa; B.pkt += pb; A.bz += m.ga; A.bs += m.gb; B.bz += m.gb; B.bs += m.ga;
    }
    return r;
  };
  const wszystkieRozegrane = (ids: Set<number>) => {
    const ter = L.terminarz.flat().filter(([a, b]) => ids.has(a) && ids.has(b)).length;
    return ter > 0 && mecze.filter((m) => ids.has(m.a) && ids.has(m.b)).length >= ter;
  };
  const grupy = new Map<number, WierszFP[]>(); for (const w of t) grupy.set(w.pkt, [...(grupy.get(w.pkt) ?? []), w]);
  const kolejnosc = (g: WierszFP[]): WierszFP[] => {
    if (g.length < 2) return g;
    const ids = new Set(g.map((w) => w.i)); const mt = mini(ids); const pelne = wszystkieRozegrane(ids);
    const mk = (x: WierszFP, y: WierszFP) => { const a = mt.get(x.i)!, b = mt.get(y.i)!; return b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || (g.length > 2 ? b.bz - a.bz : 0); };
    const kr = L.dysc === "futsal"
      ? (x: WierszFP, y: WierszFP) => (pelne ? mk(x, y) : 0) || futsalDalej(x, y)
      : g.length === 2
        ? (x: WierszFP, y: WierszFP) => (pelne ? mt.get(y.i)!.pkt - mt.get(x.i)!.pkt : 0) || (pelne ? 0 : ogolne(x, y))
        : (x: WierszFP, y: WierszFP) => { const a = mt.get(x.i)!, b = mt.get(y.i)!; return b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || ogolne(x, y); };
    return [...g].sort((x, y) => kr(x, y) || (x.m && y.m ? los(x) - los(y) : 0) || x.nazwa.localeCompare(y.nazwa, "pl"));
  };
  return [...grupy.keys()].sort((a, b) => b - a).flatMap((p) => kolejnosc(grupy.get(p)!));
}
