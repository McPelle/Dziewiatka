// Futsal i piłka plażowa — drużyny (fikcyjne), terminarz, symulacja meczów (Poisson), tabela. Ligi tworzone tylko,
// gdy gra w nich śledzona osoba; kolejki z datą ≤ dziś rozgrywane przy najbliższym dniu (także „zaległe”).
import type { StanGry } from "../types";
import { losFP, stanFP } from "./stan";
import { rozgrywki, terminy } from "./rozgrywki";
import { regionLigi } from "./piramida";
import { MIASTA } from "./puchar";
import { KLUBY_FE_2026, KLUBY_PE_2026, TERMINARZ_FE_2026, TERMINY_FE_2026, realneFE, realnePE } from "./kluby2026";
import type { LigaFP, MeczFP } from "./typy";

const RDZEN = { futsal: ["Parkiet", "Kometa", "Iskra Hala", "Sprint", "Odlot", "Bandy", "Tempo", "Rykoszet", "Zryw", "Halny"], plaza: ["Piasek", "Fala", "Mewa", "Bryza", "Wydma", "Muszla", "Latarnia", "Mola", "Przypływ", "Słońce"] };

/** Miasta regionu do nazw drużyn (prawdziwe miasta z klubów w grze). */
function miastaRegionu(s: StanGry, woj: string | undefined, dysc: "futsal" | "plaza", ile: number, klucz: string): string[] {
  const r = losFP(s, "miasta", klucz);
  const wszystkie = [...new Set(Object.values(s.kluby).filter((k) => !woj || k.woj === woj).map((k) => k.miasto))].sort();
  const morze = ["Gdańsk", "Gdynia", "Sopot", "Kołobrzeg", "Ustka", "Władysławowo", "Łeba", "Międzyzdroje", "Darłowo", "Hel", "Łódź", "Warszawa", "Poznań", "Wrocław", "Szczecin", "Białystok"];
  const baza = dysc === "plaza" ? morze : wszystkie.length >= ile ? wszystkie : [...new Set([...wszystkie, ...Object.values(s.kluby).map((k) => k.miasto)])].sort();
  return r.tasuj([...baza]).slice(0, ile);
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
/** Liga (tworzona leniwie): klucz = kod|rok|region. Druga drużyna (indeks 0) to drużyna osoby, jeśli podano. */
export function ligaFP(s: StanGry, kod: string, rok: number, woj: string | undefined, druzynaOsoby?: { nazwa: string; miasto: string }): LigaFP {
  // 2.1.18: I i II liga futsalu w grupach wg ZPN (regulamin PZPN II/25 z 11.08.2025) — klucz i miasta grupy; reszta bez zmian
  const r0 = rozgrywki(kod); const reg = regionLigi(kod, r0.poziom, woj); const key = `${kod}|${rok}|${reg.id}`;
  const st = stanFP(s); if (st.ligi[key]) { const L = st.ligi[key]; if (druzynaOsoby && !L.druzyny.some((d) => d.nazwa === druzynaOsoby.nazwa)) L.druzyny[L.druzyny.length - 1] = { ...druzynaOsoby, sila: L.druzyny[L.druzyny.length - 1].sila }; return L; }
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
  // 2.1.19 (H6): Ekstraklasa plażowa 2026 — 6 klubów ze źródła związkowego na pierwszych miejscach listy; nazwy po losowaniu (los „liga” bez zmian)
  if (realnePE(kod, rok)) KLUBY_PE_2026.forEach((k, i) => { if (i < druzyny.length) druzyny[i] = { nazwa: k.nazwa, miasto: k.miasto, sila: druzyny[i].sila }; });
  if (druzynaOsoby && !druzyny.some((d) => d.nazwa === druzynaOsoby.nazwa)) druzyny[druzyny.length - 1] = { ...druzynaOsoby, sila: druzyny[druzyny.length - 1].sila };
  const terminarz = realne ? TERMINARZ_FE_2026.map((k) => k.map(([a, b]) => [a, b] as [number, number])) : okrezny(druzyny.length, r0.format === "liga");
  const L: LigaFP = { key, kod, dysc: r0.dysc, nazwa: reg.nazwa ? `${r0.nazwa}, ${reg.nazwa}` : r0.nazwa, poziom: r0.poziom, sezon: rok, druzyny, terminy: realne ? [...TERMINY_FE_2026] : terminy(kod, rok, terminarz.length), terminarz, wyniki: terminarz.map(() => null) };
  st.ligi[key] = L; return L;
}

/** Czerwona kartka drużyny w meczu (2.1.16, model): szansa na mecz, minuty osłabienia z przepisów FIFA, długość meczu (futsal 2×20, plaża 3×12), mnożnik tempa goli w przewadze. */
/** 2.1.20 (kalibracja z oficjalnymi sprawozdaniami Futsal Ekstraklasy 2025/26 — futsalekstraklasa.pl, terminarz sezonu, 240 meczów):
 *  czerwone kartki 0,183 na mecz → futsal 0,09 na drużynę; remisy 15% (Poisson niezależny daje ok. 10%) → REMIS_FUTSAL. Plaża — brak
 *  opublikowanych statystyk Ekstraklasy plażowej 2026: bez zmian (MODEL). */
export const CZERWONA_SZANSA: Record<string, number> = { futsal: 0.09, plaza: 0.06 };
export const REMIS_FUTSAL = 0.24;
/** 2.1.20: żółte kartki w futsalu — norma 1,63 na mecz (391 w 240 sprawozdaniach FE 2025/26); drużyna słabsza fauluje częściej (MODEL rozkładu). */
export const ZOLTE_FUTSAL = 1.63;
export const CZERWONA_FP = { szansa: 0.06, minuty: 2, dlugosc: { futsal: 40, plaza: 36 } as Record<string, number>, przewaga: 2.5 };

/** Futsal (2.1.17, model): faule drużyny na połowę, limit bez kary (5 — od 6. rzut z 10 m, przepisy FIFA), skuteczność rzutu z 10 m, przekroczenia 4 sekund na mecz i szansa gola z rzutu pośredniego. */
export const FAULE_FP = { srednioNaPolowe: 3.2, limitBezKary: 5, skutecznosc10m: 0.5, czterySekundy: 0.3, golZPosredniego: 0.08 };

/** Symulacja meczu: gole ~ Poisson; futsal ok. 6 goli na mecz, plaża ok. 8 (model). */
export function symulujMecz(s: StanGry, L: LigaFP, kol: number, a: number, b: number, bonusA = 0, bonusB = 0): MeczFP {
  const r = losFP(s, "mecz", L.key, kol, a, b);
  const sr = L.dysc === "futsal" ? 3 : 4; const sa = L.druzyny[a].sila + bonusA + 3, sb = L.druzyny[b].sila + bonusB;
  const poisson = (lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= r.f(); } while (p > e); return k - 1; };
  let ga = poisson(sr * Math.exp((sa - sb) / 45)), gb = poisson(sr * Math.exp((sb - sa) / 45));
  // 2.1.16: czerwona kartka = 2 minuty gry w osłabieniu (przepisy FIFA: futsal — do 2 min albo do straconego gola; plaża — zastępca po 2 min).
  // Osobny los, żeby podstawowe wyniki zostały takie same; skutek: szansa rywala na dodatkowego gola w przewadze (model).
  const rc = losFP(s, "czerwona", L.key, kol, a, b); const czerw: [number, number] = [0, 0];
  const maCz = [0, 1].map(() => rc.szansa(CZERWONA_SZANSA[L.dysc] ?? CZERWONA_FP.szansa)); // te same losowania co przed P129 (kolejność bez zmian)
  // P129 (futsal, FIFA Law 3): obie drużyny wykluczone w tym samym czasie — w części wspólnej 4 na 4: brak przewagi, gol nie zmienia liczebności.
  // Minuty kartek z osobnego losu („czerwonaMin”) — tylko przy dwóch czerwonych, więc pozostałe mecze bez zmian.
  let wspolne = 0;
  if (L.dysc === "futsal" && maCz[0] && maCz[1]) { const rm = losFP(s, "czerwonaMin", L.key, kol, a, b); const d = CZERWONA_FP.dlugosc.futsal - CZERWONA_FP.minuty;
    const t0 = rm.f() * d, t1 = rm.f() * d; wspolne = Math.max(0, CZERWONA_FP.minuty - Math.abs(t0 - t1)); }
  for (const [i, sil, ps] of [[0, sb, sa], [1, sa, sb]] as const) {
    if (!maCz[i]) continue; czerw[i]++;
    const lamPP = sr * (CZERWONA_FP.minuty - wspolne) / CZERWONA_FP.dlugosc[L.dysc] * CZERWONA_FP.przewaga * Math.exp((sil - ps) / 45);
    let ex = poisson(lamPP); if (L.dysc === "futsal") ex = Math.min(1, ex); // futsal: stracony gol kończy osłabienie
    if (i === 0) gb += ex; else ga += ex;
  }
  // 2.1.17 (futsal, przepisy FIFA): faule akumulowane — od 6. faulu drużyny w połowie rywal wykonuje rzut z drugiego punktu karnego (10 m);
  // przekroczenie 4 sekund przy wznowieniu = rzut wolny pośredni dla rywala. Osobny los, podstawowe wyniki bez zmian (model).
  const akum: [number, number] = [0, 0]; const fa: [[number, number], [number, number]] = [[0, 0], [0, 0]]; // fa: faule drużyny w połowach (minutaFP — faule akumulowane)
  if (L.dysc === "futsal") {
    const rf = losFP(s, "faule", L.key, kol, a, b);
    for (const [i, sil, ps] of [[0, sa, sb], [1, sb, sa]] as const) {
      let szanse = 0;
      for (let pol = 0; pol < 2; pol++) { const f = poisson(FAULE_FP.srednioNaPolowe * Math.exp((ps - sil) / 90)); fa[i][pol] = f; szanse += Math.max(0, f - FAULE_FP.limitBezKary); }
      let ex = 0; for (let k = 0; k < szanse; k++) if (rf.szansa(FAULE_FP.skutecznosc10m)) ex++;
      const cztery = poisson(FAULE_FP.czterySekundy); for (let k = 0; k < cztery; k++) if (rf.szansa(FAULE_FP.golZPosredniego)) ex++;
      akum[i] = szanse; if (i === 0) gb += ex; else ga += ex;
    }
  }
  // 2.1.20: żółte kartki drużyn (futsal) — osobny los „zolteFE”, pozostałe losowania meczu bez zmian
  const zolte: [number, number] = [0, 0];
  if (L.dysc === "futsal") { const rz = losFP(s, "zolteFE", L.key, kol, a, b); const pz = (lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= rz.f(); } while (p > e); return k - 1; };
    zolte[0] = pz(ZOLTE_FUTSAL / 2 * Math.exp((sb - sa) / 90)); zolte[1] = pz(ZOLTE_FUTSAL / 2 * Math.exp((sa - sb) / 90)); }
  const cz = { ...(czerw[0] || czerw[1] ? { czerw } : {}), ...(zolte[0] || zolte[1] ? { zolte } : {}), ...(akum[0] || akum[1] ? { z10m: akum } : {}), ...(L.dysc === "futsal" ? { fa } : {}) };
  // plaża: remis rozstrzyga dogrywka i rzuty karne — tu: gol w dogrywce/karnych dla lepszej drużyny
  if (L.dysc === "plaza" && ga === gb) return { a, b, ga: sa >= sb ? ga + 1 : ga, gb: sa >= sb ? gb : gb + 1, data: L.terminy[kol], ...cz };
  // 2.1.20: futsal — część meczów wygranych jednym golem kończy się remisem (wyrównanie w końcówce; gole niezależne zaniżają remisy).
  // Osobny los „remisFE” — losowania wyniku, kartek i fauli bez zmian; zwycięzcy ubywa jednego gola (średnia goli bliżej normy 6,96).
  if (L.dysc === "futsal" && Math.abs(ga - gb) === 1 && losFP(s, "remisFE", L.key, kol, a, b).szansa(REMIS_FUTSAL)) { if (ga > gb) ga--; else gb--; }
  return { a, b, ga, gb, data: L.terminy[kol], ...cz };
}

export interface WierszFP { i: number; nazwa: string; m: number; w: number; r: number; p: number; bz: number; bs: number; pkt: number }
export function tabelaFP(L: LigaFP): WierszFP[] {
  const t: WierszFP[] = L.druzyny.map((d, i) => ({ i, nazwa: d.nazwa, m: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, pkt: 0 }));
  for (const k of L.wyniki) for (const m of k ?? []) {
    const A = t[m.a], B = t[m.b]; A.m++; B.m++; A.bz += m.ga; A.bs += m.gb; B.bz += m.gb; B.bs += m.ga;
    if (m.ga > m.gb) { A.w++; B.p++; A.pkt += 3; } else if (m.ga < m.gb) { B.w++; A.p++; B.pkt += 3; } else { A.r++; B.r++; A.pkt++; B.pkt++; }
  }
  return t.sort((x, y) => y.pkt - x.pkt || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || x.nazwa.localeCompare(y.nazwa));
}
