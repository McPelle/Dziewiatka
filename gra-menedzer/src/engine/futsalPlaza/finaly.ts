// Mistrzostwa, Superpuchar, baraże i awanse w hali i na plaży (2.1.18, wersja STRESZCZONA — w tle, raport dnia, zakładka,
// gablota; bez 3D). Zawsze symulowane, jeden silnik dla obu trybów (wołane z futsalPlazaDnia po ligach i pucharach).
//  • H2 — Superpuchar Polski w futsalu: aktualny Mistrz Polski i zdobywca Pucharu Polski ostatniej edycji (gdy to ta sama drużyna —
//    finalista PP); jeden mecz, remis → bez dogrywki rzuty karne; termin i organizatora wyznacza Komisja ds. Futsalu i Piłki Plażowej
//    PZPN (Regulamin Rozgrywek o Superpuchar Polski w Futsalu na rok 2025 i następne, uchwała Zarządu PZPN nr II/24 z 11.08.2025).
//  • Mistrz Polski w futsalu = zwycięzca play-off Futsal Ekstraklasy (miejsca 1–8: ćwierćfinały i półfinały do 2 zwycięstw, finał do 3,
//    mecz o 3. miejsce do 2; gospodarze 1-2 / 1-2-2; każdy mecz musi wyłonić zwycięzcę) — regulamin Futsal Ekstraklasy, art. 4.2.
//  • H4 — turniej finałowy Mistrzostw Polski w piłce nożnej plażowej: miejsca 1–8 Ekstraklasy, grupy 1-4-5-8 i 2-3-6-7, miejsca 1–2 z
//    2 pkt na start, 3–4 z 1 pkt; punktacja 3/2/1 (regulamin piłki plażowej 2026, art. 2 ust. 3 pkt 2 i art. 8).
//  • H5 — awanse, spadki i baraże piramidy futsalu (piramida.ts).
// Model gry (README): terminy play-off, MP, baraży i Superpucharu; po fazie grupowej MP (od 2.1.26) półfinały A1–B2 i B1–A2, finał i mecz
// o 3. miejsce (pary krzyżowe — MODEL); gospodarz pierwszego meczu baraży — los; rywale spoza lig gry — drużyny fikcyjne. Osobny los (losFP „finalyFP”).
import type { StanGry, Zawodnik } from "../types";
import { dataB, dzienB, isoB, logB, osobaB, pelne } from "../smaczkiB/stan";
import { losFP, stanFP } from "./stan";
import { tabelaFP } from "./liga";
import { rozgrywki } from "./rozgrywki";
import { sekcjaFutsalu, sezonDaty } from "./zgoda";
import { budzetDruzyny } from "./budzet";
import { wplac } from "../ksiegaFinansow/ksiega";
import { tekstFP } from "./rozmowy";
import { MIASTA } from "./puchar";
import { GRUPY_I_LIGI, PIRAMIDA, normWoj, paraZPN, strefa } from "./piramida";
import type { Dyscyplina, LigaFP, OfertaFP, OsobaFP } from "./typy";

export type TypF = "playoff" | "superpuchar" | "mp" | "baraz";
export interface DruzynaF { nazwa: string; miasto: string; sila: number; start?: number }
export interface MeczF { etap: string; a: number; b: number; ga: number; gb: number; data: string; dom: number /* indeks gospodarza, -1 — obiekt neutralny */; dogr?: boolean; karne?: [number, number] }
export interface FinalFP {
  key: string; typ: TypF; dysc: Dyscyplina; sezon: number; nazwa: string;
  druzyny: DruzynaF[]; mecze: MeczF[]; pokazane: number;
  klasyfikacja: number[];  // indeksy drużyn w kolejności końcowej (baraż: [zwycięzca, pokonany])
  grupy?: number[][]; ligaKey?: string; awansKod?: string; koniec: string; rozliczone?: boolean;
}
export interface NastepnyFP { druzyna: string; miasto: string; kod: string; sezon: number; ruch: "awans" | "spadek" | "utrzymanie" }

export const NAZWA_SP = "Superpuchar Polski w futsalu";
export const NAZWA_MP: Record<Dyscyplina, string> = { futsal: "Mistrzostwa Polski w futsalu", plaza: "Mistrzostwa Polski w piłce nożnej plażowej" };
const RDZEN: Record<Dyscyplina, string[]> = { futsal: ["Parkiet", "Kometa", "Iskra Hala", "Sprint", "Odlot", "Bandy", "Tempo", "Rykoszet", "Zryw", "Halny"], plaza: ["Piasek", "Fala", "Mewa", "Bryza", "Wydma", "Muszla", "Latarnia", "Mola", "Przypływ", "Słońce"] };
/** Terminy (model gry): dni od ostatniej kolejki ligi / przed startem sezonu. */
export const TERMINY_F = {
  playoff: { start: 7, cf: [0, 3, 6], pf: [14, 17, 20], f: [28, 31, 34, 37, 40], o3: [28, 31, 34] },
  mp: { start: 14 }, baraz: { start: 14, rewanz: 7 }, superpucharPrzedSezonem: 7,
  kontynuacja: { futsal: { od: "08-01", do: "10-31" }, plaza: { od: "04-20", do: "07-31" } },
};

const iso = (d: Date) => isoB(d);
const plus = (data: string, dni: number) => { const [y, m, d] = data.split("-").map(Number); return iso(new Date(y, m - 1, d + dni)); };
const sobotaOd = (r: number, m: number, d: number) => { const x = new Date(r, m - 1, d); while (x.getDay() !== 6) x.setDate(x.getDate() + 1); return iso(x); };
/** 2.1.22 (e): start turnieju finałowego MP w piłce plażowej — czwartek, 3 dni (kpzpn.pl, 18.08.2026: finały „w dniach 6–8 sierpnia na Stadionie
 *  Letnim w Gdańsku” — 6.08.2026 to czwartek). MODEL: pierwszy czwartek od 1 sierpnia, nie wcześniej niż 7 dni po ostatnim turnieju Ekstraklasy.
 *  Liga kończąca się po 25 lipca (zapisy sprzed 2.1.22 z trzecim zjazdem na przełomie lipca i sierpnia) — jak wcześniej, 14 dni po ostatniej kolejce. Bez losowań. */
export function startMP(rok: number, ost: string): string {
  if (ost > `${rok}-07-25`) return plus(ost, TERMINY_F.mp.start);
  const od = plus(ost, 7) > `${rok}-08-01` ? plus(ost, 7) : `${rok}-08-01`; const [y, m, d] = od.split("-").map(Number); const x = new Date(y, m - 1, d);
  while (x.getDay() !== 4) x.setDate(x.getDate() + 1); return iso(x);
}
const sezTxt = (d: Dyscyplina, s: number) => (d === "futsal" ? `${s}/${String(s + 1).slice(2)}` : String(s));
const poisson = (r: ReturnType<typeof losFP>, lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= r.f(); } while (p > e); return k - 1; };
export const wygrany = (m: MeczF) => (m.karne ? (m.karne[0] > m.karne[1] ? m.a : m.b) : m.ga > m.gb ? m.a : m.b);

/** Mecz (Poisson jak w lidze, własny los). `dalej`: remis (z bilansem `doGoli`) → dogrywka (futsal 2×5, plaża 3 min) albo od razu karne. */
export function meczF(s: StanGry, key: string, nr: number, dysc: Dyscyplina, D: DruzynaF[], a: number, b: number, o: { etap: string; data: string; dom: number; dalej: "nic" | "dogrywka" | "karne"; doGoli?: [number, number]; remis?: (ga: number, gb: number) => boolean }): MeczF {
  const r = losFP(s, "finalyFP", key, nr);
  const lam = dysc === "futsal" ? 3 : 4; const sa = D[a].sila + (o.dom === a ? 3 : 0), sb = D[b].sila + (o.dom === b ? 3 : 0);
  const m: MeczF = { etap: o.etap, a, b, ga: poisson(r, lam * Math.exp((sa - sb) / 45)), gb: poisson(r, lam * Math.exp((sb - sa) / 45)), data: o.data, dom: o.dom };
  const [ta, tb] = o.doGoli ?? [0, 0];
  const remis = (ga: number, gb: number) => (o.remis ? o.remis(ga, gb) : ga + ta === gb + tb);
  if (o.dalej === "nic" || !remis(m.ga, m.gb)) return m;
  if (o.dalej === "dogrywka") {
    const d = (dysc === "futsal" ? 10 / 40 : 3 / 36) * lam; m.dogr = true;
    m.ga += poisson(r, d * Math.exp((sa - sb) / 45)); m.gb += poisson(r, d * Math.exp((sb - sa) / 45));
    if (m.ga + ta !== m.gb + tb) return m;
  }
  const wa = r.szansa(Math.min(0.75, Math.max(0.25, 0.5 + (sa - sb) / 200)));
  const k = r.int(3, 5), kz = Math.max(0, k - 1 - (r.szansa(0.4) ? 1 : 0));
  m.karne = wa ? [k, kz] : [kz, k];
  return m;
}

/** Play-off Futsal Ekstraklasy (art. 4.2.1): drużyny 0..7 = miejsca 1–8 rundy zasadniczej. */
export function playoffFutsal(s: StanGry, key: string, D: DruzynaF[], start: string): { mecze: MeczF[]; klasyfikacja: number[] } {
  const mecze: MeczF[] = []; const T = TERMINY_F.playoff;
  const seria = (etap: string, x: number, y: number, doW: number, dni: number[], wzor: "12" | "122") => {
    const [hi, lo] = x < y ? [x, y] : [y, x]; let wh = 0, wl = 0;
    for (let g = 0; wh < doW && wl < doW; g++) {
      const dom = wzor === "12" ? (g === 0 ? lo : hi) : (g === 0 || g >= 3 ? hi : lo);
      const m = meczF(s, key, mecze.length, "futsal", D, dom, dom === hi ? lo : hi, { etap: `${etap} — mecz ${g + 1}`, data: plus(start, dni[g]), dom, dalej: "dogrywka" });
      mecze.push(m); if (wygrany(m) === hi) wh++; else wl++;
    }
    return wh === doW ? [hi, lo] : [lo, hi];
  };
  const cf = [[0, 7], [1, 6], [2, 5], [3, 4]].map(([a, b]) => seria("ćwierćfinał", a, b, 2, T.cf, "12"));
  const pf = [[cf[0][0], cf[3][0]], [cf[1][0], cf[2][0]]].map(([a, b]) => seria("półfinał", a, b, 2, T.pf, "12"));
  const f = seria("finał", pf[0][0], pf[1][0], 3, T.f, "122");
  const o3 = seria("mecz o 3. miejsce", pf[0][1], pf[1][1], 2, T.o3, "12");
  mecze.sort((x, y) => x.data.localeCompare(y.data));
  return { mecze, klasyfikacja: [f[0], f[1], o3[0], o3[1], ...cf.map((x) => x[1]).sort((a, b) => a - b)] };
}

/** Tabela grupy MP (punkty startowe + 3/2/1; równa liczba punktów dwóch drużyn — mecz bezpośredni, więcej — bilans, gole). */
export function tabelaGrupyMP(F: FinalFP, g: number[]) {
  const t = new Map(g.map((i) => [i, { i, pkt: F.druzyny[i].start ?? 0, bz: 0, bs: 0 }]));
  for (const m of F.mecze.filter((x) => x.etap.startsWith("grupa"))) {
    if (!t.has(m.a) || !t.has(m.b)) continue; const A = t.get(m.a)!, B = t.get(m.b)!;
    A.bz += m.ga; A.bs += m.gb; B.bz += m.gb; B.bs += m.ga;
    (wygrany(m) === m.a ? A : B).pkt += m.karne ? 1 : m.dogr ? 2 : 3;
  }
  const w = [...t.values()];
  const bezp = (x: number, y: number) => { const m = F.mecze.find((q) => q.etap.startsWith("grupa") && ((q.a === x && q.b === y) || (q.a === y && q.b === x))); return m ? (wygrany(m) === x ? -1 : 1) : 0; };
  return w.sort((x, y) => y.pkt - x.pkt || (w.filter((q) => q.pkt === x.pkt).length === 2 ? bezp(x.i, y.i) : 0) || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || x.i - y.i);
}

/** Turniej finałowy MP w piłce plażowej: drużyny 0..7 = miejsca 1–8 Ekstraklasy. */
export function turniejMP(s: StanGry, F: FinalFP, start: string) {
  F.druzyny.forEach((d, i) => (d.start = i <= 1 ? 2 : i <= 3 ? 1 : 0));
  F.grupy = [[0, 3, 4, 7], [1, 2, 5, 6]];
  const UKL = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  UKL.forEach((k, dz) => F.grupy!.forEach((g, gi) => k.forEach(([x, y]) => F.mecze.push(meczF(s, F.key, F.mecze.length, "plaza", F.druzyny, g[x], g[y], { etap: `grupa ${gi ? "B" : "A"} — ${dz + 1}. kolejka`, data: plus(start, dz === 0 ? 0 : dz === 1 ? 0 : 1), dom: -1, dalej: "dogrywka" })))));
  const [A, B] = F.grupy.map((g) => tabelaGrupyMP(F, g).map((x) => x.i));
  // 2.1.26 (H4): półfinały A1–B2 i B1–A2 (kpzpn.pl: Zgoda Chodecz — 3 mecze grupowe, półfinał, mecz o 3. miejsce; pary krzyżowe — MODEL jak
  // MMP U-21), drugi dzień po 3. kolejce (art. 10 ust. 7 — więcej niż jeden mecz dziennie). Osobny strumień losu (klucz „|pf”); finał i mecz
  // o 3. miejsce zachowują numery losowań sprzed 2.1.26 (12 i 13). Turnieje utworzone wcześniej (zapisy) — bez zmian.
  const n0 = F.mecze.length;
  const pf = [[A[0], B[1]], [B[0], A[1]]].map(([a, b], k) => meczF(s, `${F.key}|pf`, k, "plaza", F.druzyny, a, b, { etap: "półfinał", data: plus(start, 1), dom: -1, dalej: "dogrywka" }));
  F.mecze.push(...pf);
  const [w1, w2] = pf.map(wygrany), [p1, p2] = pf.map((m) => (wygrany(m) === m.a ? m.b : m.a));
  const o3 = meczF(s, F.key, n0, "plaza", F.druzyny, p1, p2, { etap: "mecz o 3. miejsce", data: plus(start, 2), dom: -1, dalej: "dogrywka" }); F.mecze.push(o3);
  const f = meczF(s, F.key, n0 + 1, "plaza", F.druzyny, w1, w2, { etap: "finał", data: plus(start, 2), dom: -1, dalej: "dogrywka" }); F.mecze.push(f);
  const fw = wygrany(f), ow = wygrany(o3);
  F.klasyfikacja = [fw, fw === w1 ? w2 : w1, ow, ow === p1 ? p2 : p1, A[2], B[2], A[3], B[3]];
}

/** Dwumecz barażowy (I/II Liga futsalu, art. 7 ust. 4): punkty, różnica bramek, dogrywka 2×5 min, rzuty karne. */
export function dwumecz(s: StanGry, F: FinalFP, start: string): void {
  const r = losFP(s, "finalyFP", F.key, "gospodarz"); const [x, y] = r.szansa(0.5) ? [0, 1] : [1, 0];
  const m1 = meczF(s, F.key, 0, "futsal", F.druzyny, x, y, { etap: "baraż — 1. mecz", data: start, dom: x, dalej: "nic" });
  const pts = (a: number, b: number) => (a > b ? 3 : a === b ? 1 : 0);
  const m2 = meczF(s, F.key, 1, "futsal", F.druzyny, y, x, { etap: "baraż — rewanż", data: plus(start, TERMINY_F.baraz.rewanz), dom: y, dalej: "dogrywka", doGoli: [m1.gb, m1.ga],
    remis: (ga, gb) => pts(m1.gb, m1.ga) + pts(ga, gb) === pts(m1.ga, m1.gb) + pts(gb, ga) && m1.gb + ga === m1.ga + gb });
  F.mecze = [m1, m2];
  let w: number;
  if (m2.karne) w = wygrany(m2);
  else if (m2.dogr) w = m1.gb + m2.ga > m1.ga + m2.gb ? y : x;
  else { const px = pts(m1.ga, m1.gb) + pts(m2.gb, m2.ga), py = pts(m1.gb, m1.ga) + pts(m2.ga, m2.gb); w = px !== py ? (px > py ? x : y) : m1.ga + m2.gb > m1.gb + m2.ga ? x : y; }
  F.klasyfikacja = [w, w === x ? y : x];
}

const stF = (s: StanGry) => (stanFP(s).finaly ??= {});
function fikcyjna(s: StanGry, key: string, dysc: Dyscyplina, woj: string[], sila: number): DruzynaF {
  const r = losFP(s, "finalyFP", key, "rywal"); const w = r.wybierz(woj.filter((x) => MIASTA[x]).length ? woj.filter((x) => MIASTA[x]) : Object.keys(MIASTA));
  const miasto = r.wybierz(MIASTA[w]); return { nazwa: `${r.wybierz(RDZEN[dysc])} ${miasto}`, miasto, sila: Math.round(sila + (r.f() - 0.5) * 12) };
}
const dr = (L: LigaFP, i: number): DruzynaF => ({ nazwa: L.druzyny[i].nazwa, miasto: L.druzyny[i].miasto, sila: L.druzyny[i].sila });

/** Drużyny osoby (dopasowanie po nazwie): rozgrywki z ligi — drużyna z tej ligi; Superpuchar — trwający udział i ostatnie sezony. */
function druzynyOsoby(o: OsobaFP, d: Dyscyplina, ligaKey?: string): Set<string> {
  const h = [...(o.udzial[d] ? [o.udzial[d]!] : []), ...o.historia.filter((x) => x.dysc === d)];
  return new Set((ligaKey ? h.filter((x) => x.ligaKey === ligaKey) : h.slice(0, 3)).map((x) => x.druzyna));
}

/** Rozliczenie zakończonej ligi: strefy (awans, baraż, spadek, play-off, MP), nowe rozgrywki i plan na następny sezon osób. */
export function rozliczLige(s: StanGry, L: LigaFP, osoby: { z: Zawodnik; o: OsobaFP }[], dzis: string): void {
  L.rozliczona = true;
  const P = PIRAMIDA[L.kod]; if (!P) return;
  const ost = L.terminy[L.terminy.length - 1] ?? dzis;
  if (plus(ost, 30) < dzis) return; // zapis sprzed 2.1.18 — dawno zakończone ligi bez wstecznych rozgrywek
  ksiegujSekcje(s, L, osoby); // 2.1.26 (H32)
  const tab = tabelaFP(L); const n = tab.length; const F = stF(s);
  const nastSez = L.sezon + 1; const reg = (L.key.split("|")[2] ?? "PL");
  if (L.kod === "fEkstra" && n >= 8) {
    const key = `po|${L.key}`;
    if (!F[key]) { const D = tab.slice(0, 8).map((w) => dr(L, w.i)); const p = playoffFutsal(s, key, D, plus(ost, TERMINY_F.playoff.start));
      F[key] = { key, typ: "playoff", dysc: "futsal", sezon: L.sezon, nazwa: `${NAZWA_MP.futsal} ${sezTxt("futsal", L.sezon)} — play-off`, druzyny: D, mecze: p.mecze, pokazane: 0, klasyfikacja: p.klasyfikacja, ligaKey: L.key, koniec: p.mecze[p.mecze.length - 1].data }; }
  }
  if (L.kod === "pEkstra" && n >= 8) {
    const key = `mp|${L.key}`;
    if (!F[key]) { const M: FinalFP = { key, typ: "mp", dysc: "plaza", sezon: L.sezon, nazwa: `${NAZWA_MP.plaza} ${L.sezon} — turniej finałowy`, druzyny: tab.slice(0, 8).map((w) => dr(L, w.i)), mecze: [], pokazane: 0, klasyfikacja: [], ligaKey: L.key, koniec: "" };
      turniejMP(s, M, startMP(L.sezon, ost)); M.koniec = M.mecze[M.mecze.length - 1].data; F[key] = M; }
  }
  for (const { z, o } of osoby) {
    const h = o.historia.find((x) => x.ligaKey === L.key && x.miejsce !== undefined); if (!h || h.dysc !== L.dysc) continue;
    const poz = h.miejsce!; const st = strefa(L.kod, poz, n); const druz = L.druzyny.find((d) => d.nazwa === h.druzyna);
    const miasto = druz?.miasto ?? ""; const nast = (o.nastepny ??= {});
    const plan = (kod: string, ruch: NastepnyFP["ruch"]) => (nast[L.dysc] = { druzyna: h.druzyna, miasto, kod, sezon: nastSez, ruch });
    const tekst = (sym: string, liga: string) => logB(s, osobaB(s, z.id), 31, sym === "awans" ? "⬆️" : sym === "spadek" ? "⬇️" : "⚔️", tekstFP(s, sym, `pir|${z.id}|${L.key}|${sym}`, { imie: pelne(z), druzyna: h.druzyna, liga, miejsce: poz }), 2);
    if (st === "awans" && P.wyzej) { plan(P.wyzej, "awans"); tekst("awans", rozgrywki(P.wyzej).nazwa); continue; }
    if (st === "spadek" && P.nizej) { plan(P.nizej, "spadek"); tekst("spadek", rozgrywki(P.nizej).nazwa); continue; }
    plan(L.kod, "utrzymanie");
    if (st === "playoff") tekst("faza_finalowa", `play-off o mistrzostwo Polski (${L.nazwa})`);
    if (st === "mp") tekst("faza_finalowa", `turniej finałowy mistrzostw Polski`);
    if (st === "baraz" && P.wyzej) {
      let key: string; let D: DruzynaF[]; const my = dr(L, druz ? L.druzyny.indexOf(druz) : 0);
      if (L.kod === "fI") {
        key = `bar|fI|${L.sezon}`;
        const inna = GRUPY_I_LIGI.find((g) => g.id !== reg) ?? GRUPY_I_LIGI[1];
        const Li = stanFP(s).ligi[`fI|${L.sezon}|${inna.id}`];
        const ich = Li && Li.wyniki.every(Boolean) ? dr(Li, tabelaFP(Li)[1].i) : fikcyjna(s, key, "futsal", inna.woj, my.sila);
        D = [my, ich];
      } else {
        const woj = normWoj(reg); const para = paraZPN(L.sezon, woj) ?? woj;
        key = `bar|fZPN|${L.sezon}|${[woj, para].sort().join("-")}`;
        const Lp = Object.values(stanFP(s).ligi).find((x) => x.kod === "fZPN" && x.sezon === L.sezon && normWoj(x.key.split("|")[2]) === para);
        const ich = Lp && Lp.wyniki.every(Boolean) ? dr(Lp, tabelaFP(Lp)[0].i) : fikcyjna(s, key, "futsal", [para], my.sila);
        D = [my, ich];
      }
      if (!F[key]) { const B: FinalFP = { key, typ: "baraz", dysc: "futsal", sezon: L.sezon, nazwa: `Baraż o ${rozgrywki(P.wyzej).nazwa} ${sezTxt("futsal", nastSez)}`, druzyny: D, mecze: [], pokazane: 0, klasyfikacja: [], awansKod: P.wyzej, koniec: "" };
        dwumecz(s, B, plus(ost, TERMINY_F.baraz.start)); B.koniec = B.mecze[1].data; F[key] = B; }
      tekst("baraz", rozgrywki(P.wyzej).nazwa);
    }
  }
}

/** Superpuchar Polski w futsalu przed sezonem `rok` (rok/rok+1): mistrz sezonu rok−1 i zdobywca Pucharu Polski rok−1. */
export function superpuchar(s: StanGry, rok: number): FinalFP | undefined {
  const key = `sp|futsal|${rok}`; const F = stF(s); if (F[key]) return F[key];
  const S = rok - 1; const PP = stanFP(s).puchary?.[`pp|futsal|${S}`]; if (!PP || PP.zwyciezca === undefined) return undefined;
  const po = F[`po|fEkstra|${S}|PL`];
  const pD = (i: number): DruzynaF => ({ nazwa: PP.druzyny[i].nazwa, miasto: PP.druzyny[i].miasto, sila: PP.druzyny[i].sila });
  let mistrz: DruzynaF;
  if (po && po.rozliczone) mistrz = po.druzyny[po.klasyfikacja[0]];
  else { // model gry: bez ligi w grze mistrzem jest najsilniejsza drużyna Ekstraklasy z pucharu (poza zdobywcą)
    const k = PP.druzyny.map((d, i) => ({ d, i })).filter((x) => x.d.poz === 1 && x.i !== PP.zwyciezca).sort((a, b) => b.d.sila - a.d.sila)[0];
    if (!k) return undefined; mistrz = pD(k.i);
  }
  let rywal = pD(PP.zwyciezca);
  if (rywal.nazwa === mistrz.nazwa) { if (PP.finalista === undefined) return undefined; rywal = pD(PP.finalista); } // art. 2.2
  const data = plus(sobotaOd(rok, 8, 29), -TERMINY_F.superpucharPrzedSezonem);
  const D = [mistrz, rywal];
  const m = meczF(s, key, 0, "futsal", D, 0, 1, { etap: "mecz o Superpuchar", data, dom: -1, dalej: "karne" });
  return (F[key] = { key, typ: "superpuchar", dysc: "futsal", sezon: rok, nazwa: `${NAZWA_SP} ${rok}`, druzyny: D, mecze: [m], pokazane: 0, klasyfikacja: [wygrany(m), wygrany(m) === 0 ? 1 : 0], koniec: data });
}

const wynikF = (m: MeczF, my: number) => { const [x, y] = m.a === my ? [m.ga, m.gb] : [m.gb, m.ga]; const k = m.karne ? (m.a === my ? m.karne : [m.karne[1], m.karne[0]]) : null; return `${x}:${y}${m.dogr ? " po dogrywce" : ""}${k ? `, karne ${k[0]}:${k[1]}` : ""}`; };

/** Dzień (wołane z futsalPlazaDnia): rozliczenie lig, Superpuchar, ujawnianie wyników z datą ≤ dziś, gablota, kontynuacje. */
export function finalyDnia(s: StanGry, osoby: { z: Zawodnik; o: OsobaFP }[]): void {
  const dt = dataB(s); const dzis = isoB(dt); const st = stanFP(s);
  for (const L of Object.values(st.ligi)) if (!L.rozliczona && L.wyniki.length && L.wyniki.every(Boolean)) rozliczLige(s, L, osoby, dzis);
  const rok = sezonDaty(dt); if (dzis >= `${rok}-07-01` && dzis <= `${rok}-08-31` && (st.puchary?.[`pp|futsal|${rok - 1}`])) superpuchar(s, rok);
  for (const F of Object.values(st.finaly ?? {})) postepFinalu(s, F, osoby, dzis);
  kontynuacje(s, osoby, dzis);
  // zapis gry: rozgrywki starsze niż 2 sezony
  for (const [k, F] of Object.entries(st.finaly ?? {})) if (F.sezon < dt.getFullYear() - 2) delete st.finaly![k];
}

/** Ujawnienie meczów z datą ≤ dziś (wpisy w raporcie dnia osób) i rozliczenie po ostatnim meczu (gablota, awans po barażu). */
export function postepFinalu(s: StanGry, F: FinalFP, osoby: { z: Zawodnik; o: OsobaFP }[], dzis: string): void {
  const moje = osoby.map(({ z, o }) => { const n = druzynyOsoby(o, F.dysc, F.ligaKey); return { z, o, my: F.druzyny.findIndex((d) => n.has(d.nazwa)) }; }).filter((x) => x.my >= 0);
  while (F.pokazane < F.mecze.length && F.mecze[F.pokazane].data <= dzis) {
    const m = F.mecze[F.pokazane++];
    for (const { z, my } of moje) if (m.a === my || m.b === my)
      logB(s, osobaB(s, z.id), 31, F.dysc === "futsal" ? "🥅" : "🏖", tekstFP(s, "final_mecz", `fin|${z.id}|${F.key}|${F.pokazane}`, { imie: pelne(z), druzyna: F.druzyny[my].nazwa, rywal: F.druzyny[m.a === my ? m.b : m.a].nazwa, wynik: wynikF(m, my), etap: m.etap, rozgrywki: F.nazwa }), 2);
  }
  if (F.rozliczone || F.pokazane < F.mecze.length) return;
  F.rozliczone = true;
  for (const { z, o, my } of moje) {
    const miejsce = F.klasyfikacja.indexOf(my) + 1; if (miejsce < 1) continue;
    if (F.typ === "baraz") {
      const won = miejsce === 1; const nx = o.nastepny?.[F.dysc];
      if (won && F.awansKod && nx && nx.druzyna === F.druzyny[my].nazwa) { nx.kod = F.awansKod; nx.ruch = "awans"; }
      logB(s, osobaB(s, z.id), 31, won ? "⬆️" : "📕", tekstFP(s, won ? "awans" : "baraz_przegrany", `finb|${z.id}|${F.key}`, { imie: pelne(z), druzyna: F.druzyny[my].nazwa, liga: rozgrywki(F.awansKod ?? "fI").nazwa, miejsce }), 3);
      continue;
    }
    const nazwa = F.typ === "superpuchar" ? F.nazwa : `${NAZWA_MP[F.dysc]} ${sezTxt(F.dysc, F.sezon)}`;
    if (miejsce <= (F.typ === "superpuchar" ? 2 : F.druzyny.length)) { o.turnieje.unshift({ d: dzienB(s), nazwa, miejsce, dysc: F.dysc }); if (o.turnieje.length > 20) o.turnieje.length = 20; }
    logB(s, osobaB(s, z.id), 31, miejsce === 1 ? "🏆" : miejsce <= 3 ? "🏅" : "📊", tekstFP(s, miejsce === 1 ? "final_tytul" : "final_wynik", `finw|${z.id}|${F.key}`, { imie: pelne(z), druzyna: F.druzyny[my].nazwa, rozgrywki: nazwa, miejsce }), miejsce <= 3 ? 3 : 2);
  }
}

/** Propozycja gry w tej samej drużynie w następnym sezonie (na szczeblu po awansie / spadku). AI przyjmuje ją jak każdą ofertę. */
function kontynuacje(s: StanGry, osoby: { z: Zawodnik; o: OsobaFP }[], dzis: string) {
  for (const { z, o } of osoby) for (const d of ["futsal", "plaza"] as Dyscyplina[]) {
    const nx = o.nastepny?.[d]; if (!nx) continue; const T = TERMINY_F.kontynuacja[d];
    if (dzis > `${nx.sezon}-${T.do}`) { delete o.nastepny![d]; continue; }
    if (dzis < `${nx.sezon}-${T.od}`) continue;
    delete o.nastepny![d];
    if (o.udzial[d] || o.oferty.some((x) => x.druzyna === nx.druzyna)) continue;
    const roz = rozgrywki(nx.kod); const r = losFP(s, "finalyFP", "zwrot", z.id, nx.sezon, d);
    const of: OfertaFP = { id: `fpk${dzienB(s).toString(36)}${r.int(100, 999)}`, dysc: d, druzyna: nx.druzyna, miasto: nx.miasto, ligaKod: nx.kod, ligaNazwa: roz.nazwa, poziom: roz.poziom, zwrot: Math.round((roz.poziom <= 1 ? 250 : roz.poziom === 2 ? 150 : 60) * (0.9 + r.f() * 0.3) / 10) * 10, d: dzienB(s) };
    o.oferty.unshift(of); if (o.oferty.length > 5) o.oferty.length = 5;
    logB(s, osobaB(s, z.id), 31, "🤝", tekstFP(s, "zostan", `kon|${z.id}|${d}|${nx.sezon}`, { imie: pelne(z), druzyna: nx.druzyna, liga: roz.nazwa, ruch: nx.ruch === "awans" ? "po awansie" : nx.ruch === "spadek" ? "po spadku" : "w tej samej lidze" }), 2);
  }
}

/** Widok rozgrywek w zakładce (status, ścieżka drużyny osoby, klasyfikacja). */
export function widokFinalu(F: FinalFP, druzyny: Set<string>) {
  const my = F.druzyny.findIndex((d) => druzyny.has(d.nazwa));
  const pokaz = F.mecze.slice(0, F.pokazane);
  return {
    key: F.key, typ: F.typ, dysc: F.dysc, nazwa: F.nazwa, rozliczone: !!F.rozliczone,
    etap: F.rozliczone ? "zakończone" : F.pokazane < F.mecze.length ? `${F.mecze[F.pokazane].etap} (${F.mecze[F.pokazane].data})` : "",
    druzyna: my >= 0 ? F.druzyny[my].nazwa : undefined,
    miejsce: F.rozliczone && my >= 0 ? F.klasyfikacja.indexOf(my) + 1 : undefined,
    zwyciezca: F.rozliczone ? F.druzyny[F.klasyfikacja[0]].nazwa : undefined,
    sciezka: my < 0 ? [] : pokaz.filter((m) => m.a === my || m.b === my).map((m) => ({ etap: m.etap, rywal: F.druzyny[m.a === my ? m.b : m.a].nazwa, wynik: wynikF(m, my) })),
    grupy: F.grupy && pokaz.some((m) => m.etap.startsWith("grupa")) ? F.grupy.map((g, gi) => ({ nazwa: `Grupa ${gi ? "B" : "A"}`, tabela: tabelaGrupyMP({ ...F, mecze: pokaz }, g).map((w) => ({ nazwa: F.druzyny[w.i].nazwa, pkt: w.pkt, moja: w.i === my })) })) : undefined,
  };
}
export const finalyOsoby = (fin: Record<string, FinalFP> | undefined, o: OsobaFP | undefined) => {
  if (!o) return [];
  return (["futsal", "plaza"] as Dyscyplina[]).flatMap((d) => Object.values(fin ?? {}).filter((F) => F.dysc === d).map((F) => ({ F, n: druzynyOsoby(o, d, F.ligaKey) })).filter(({ F, n }) => F.druzyny.some((x) => n.has(x.nazwa))))
    .sort((a, b) => b.F.koniec.localeCompare(a.F.koniec)).slice(0, 4).map(({ F, n }) => widokFinalu(F, n));
};

/** 2.1.26 (H32): budżet sekcji futsalu klubu 11-osobowego trafia do kasy klubu. Drużyna „<klub> Futsal” (sekcja własnego klubu — zgoda.sekcjaFutsalu,
 *  oferta wlasnaSekcja) rozlicza sezon w kasie klubu macierzystego: saldo budżetu drużyny (budzet.ts — przychody minus koszty, w tym kary i
 *  kara licencyjna) jednym wpisem w księdze klubu (kategoria „inne”) po rozliczeniu ligi. Raz na ligę i klub (L.budzetKlubu). Drużyny spoza
 *  klubów 11 × 11 (samodzielne kluby futsalu i plaży) — bez zmian. Bez losowań poza tymi, które budżet już ma (los „budzetFP”, czysty odczyt).
 *  MODEL GRY: rozliczenie raz po sezonie (zamiast co miesiąc). */
export function ksiegujSekcje(s: StanGry, L: LigaFP, osoby: { z: Zawodnik; o: OsobaFP }[]): void {
  if (L.dysc !== "futsal") return; const zrob = (L.budzetKlubu ??= []);
  for (const { z, o } of osoby) {
    const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k || !sekcjaFutsalu(s, k.id)) continue;
    const druzyna = `${k.nazwa} Futsal`; if (zrob.some((x) => x.klubId === k.id) || !L.druzyny.some((d) => d.nazwa === druzyna)) continue;
    const h = o.historia.find((x) => x.ligaKey === L.key && x.druzyna === druzyna) ?? (o.udzial.futsal?.ligaKey === L.key ? o.udzial.futsal : undefined); if (!h) continue;
    const saldo = budzetDruzyny(s, L, druzyna, h.zwrot).saldo; zrob.push({ klubId: k.id, druzyna, saldo });
    if (saldo) wplac(s, k.id, saldo, "inne");
  }
}
