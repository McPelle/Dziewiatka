// Ciągłość klubów hali i plaży (FP1, 2.2.0): prawdziwe kluby z sezonu 2026/27 grają dalej w kolejnych sezonach — awansują i spadają
// z tabel rozegranych w grze, a ligi, których nikt nie śledził, rozstrzyga los świata. Bez końca lat; stan = jedna krótka lista klubów.
// Sezony liczone po kolei od 2026, więc wynik nie zależy od tego, kiedy gracz pierwszy raz otworzy ligę.
import type { StanGry } from "../types";
import type { Dyscyplina, KlubPiramidyFP, LigaFP } from "./typy";
import { losFP, odczytFP, stanFP } from "./stan";
import { GRUPY_II_LIGI, GRUPY_I_LIGI, normWoj, paraZPN } from "./piramida";
import { KLUBY_FE_2026, KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_FZPN_2026, KLUBY_PE_2026, type KlubFP2026 } from "./kluby2026";
import { MIASTA } from "./puchar";
import { MIASTA_WOJ } from "../../data/miastaWoj";
import { tabelaFP } from "./liga";

const START = 2026, ROZMIAR = { fEkstra: 16, fI: 12, fII: 8, fZPN: 8, pEkstra: 10, pI: 8 } as Record<string, number>;
const RDZEN = { futsal: ["Parkiet", "Kometa", "Iskra Hala", "Sprint", "Odlot", "Bandy", "Tempo", "Rykoszet", "Zryw", "Halny"], plaza: ["Piasek", "Fala", "Mewa", "Bryza", "Wydma", "Muszla", "Latarnia", "Mola", "Przypływ", "Słońce"] };
const MORZE: [string, string][] = [["Gdańsk", "pomorskie"], ["Gdynia", "pomorskie"], ["Kołobrzeg", "zachodniopomorskie"], ["Ustka", "pomorskie"], ["Władysławowo", "pomorskie"], ["Łeba", "pomorskie"], ["Międzyzdroje", "zachodniopomorskie"], ["Darłowo", "zachodniopomorskie"], ["Hel", "pomorskie"], ["Szczecin", "zachodniopomorskie"], ["Warszawa", "mazowieckie"], ["Poznań", "wielkopolskie"]];
/** Środek siły szczebla (skala jak w ligaFP: 35–85 minus 6 na szczebel). */
const SRODEK: Record<string, number> = { fEkstra: 54, fI: 48, fII: 42, fZPN: 36, pEkstra: 54, pI: 48 };
const WOJ = GRUPY_I_LIGI.flatMap((g) => g.woj); // nie z puchar.ts: moduły importują się nawzajem
const grupaI = (w: string) => (GRUPY_I_LIGI.find((g) => g.woj.includes(w)) ?? GRUPY_I_LIGI[0]).id;
const grupaII = (w: string) => (GRUPY_II_LIGI.find((g) => g.woj.includes(w)) ?? GRUPY_II_LIGI[0]).id;
/** III liga lubuska i dolnośląska to jedna wspólna liga (2026/27). */
const regZPN = (w: string) => (w === "lubuskie" ? "dolnośląskie" : w);
const WOJ_LIG = WOJ.filter((w) => regZPN(w) === w);
/** Drużyn w III lidze: od 6 do 12 (prawdziwe ligi 2026/27 mają 5–11). */
const ZPN_MIN = 6, ZPN_MAX = 12;
const PRAWDZIWE = () => (PR ??= new Set([KLUBY_FE_2026, KLUBY_PE_2026, ...Object.values(KLUBY_FI_2026), ...Object.values(KLUBY_FII_2026), ...Object.values(KLUBY_FZPN_2026)].flat().map((x) => x.nazwa))); let PR: Set<string> | null = null;
const klamra = (x: number) => Math.max(15, Math.min(85, Math.round(x)));

/** Klub modelowy z miejscowości województwa — tylko tam, gdzie nie ma prawdziwego (nazwa wolna w całej piramidzie). */
function modelowy(s: StanGry, dysc: Dyscyplina, woj: string, klucz: string, zajete: Set<string>, kod: string): KlubPiramidyFP {
  const r = losFP(s, "piramidaModel", klucz);
  const miasta = dysc === "plaza" ? MORZE : [...(MIASTA[woj] ?? []), ...r.tasuj(Object.keys(MIASTA_WOJ).filter((k) => k.startsWith(`${woj}|`)).map((k) => k.slice(woj.length + 1))).slice(0, 40)].map((m) => [m, woj] as [string, string]);
  for (const [m, w] of r.tasuj([...miasta])) for (const x of r.tasuj([...RDZEN[dysc]])) { const n = `${x} ${m}`; if (!zajete.has(n)) { zajete.add(n); return { n, m, w, k: kod, s: klamra(SRODEK[kod] - 4 + r.f() * 8) }; } }
  const n = `Klub ${klucz}`; zajete.add(n); return { n, m: miasta[0]?.[0] ?? "Warszawa", w: woj, k: kod, s: SRODEK[kod] };
}

function poczatek(s: StanGry, dysc: Dyscyplina): KlubPiramidyFP[] {
  const r = losFP(s, "piramidaStart", dysc); const out: KlubPiramidyFP[] = [];
  // siła prawdziwych klubów: rozrzut 24 punktów w kolejności listy (listy lig są w kolejności prawdziwej tabeli)
  const wez = (L: KlubFP2026[], k: string, g?: string) => L.forEach((x, i) => out.push({ n: x.nazwa, m: x.miasto, w: x.woj, k, ...(g ? { g } : {}), s: klamra(SRODEK[k] + 12 - (24 * i) / Math.max(1, L.length - 1) + r.f() * 4 - 2) }));
  if (dysc === "plaza") wez(KLUBY_PE_2026, "pEkstra");
  else {
    wez([...KLUBY_FE_2026].map((x) => ({ x, v: r.f() })).sort((a, b) => a.v - b.v).map((q) => q.x), "fEkstra"); // lista alfabetyczna — siła z losu
    for (const g of GRUPY_I_LIGI) wez(KLUBY_FI_2026[g.id] ?? [], "fI", g.id);
    for (const g of GRUPY_II_LIGI) wez(KLUBY_FII_2026[g.id] ?? [], "fII", g.id);
    for (const w of WOJ_LIG) wez(KLUBY_FZPN_2026[w] ?? [], "fZPN", w);
    const z = new Set(out.map((x) => x.n)); for (const w of WOJ_LIG) if (!KLUBY_FZPN_2026[w]) for (let i = 0; i < ROZMIAR.fZPN; i++) out.push({ ...modelowy(s, dysc, w, `start|${w}|${i}`, z, "fZPN"), g: w });
  }
  if (dysc === "plaza") { const z = new Set(out.map((x) => x.n)); for (let i = 0; i < ROZMIAR.pI; i++) out.push(modelowy(s, dysc, "pomorskie", `plaza|start|${i}`, z, "pI")); }
  return out;
}

/** Kolejność końcowa ligi: rozegrana tabela z gry (gdy to te same kluby), inaczej siła i los. Drużyna gracza spoza listy zostaje dopisana. */
function kolejnosc(s: StanGry, K: KlubPiramidyFP[], kod: string, rok: number, reg: string): KlubPiramidyFP[] {
  const moje = K.filter((x) => x.k === kod && (kod === "fEkstra" || kod === "pEkstra" || kod === "pI" || x.g === reg));
  const ligi = odczytFP(s)?.ligi; const L: LigaFP | undefined = ligi?.[`${kod}|${rok}|${reg}`] ?? (kod === "fZPN" ? Object.values(ligi ?? {}).find((l) => l.kod === "fZPN" && l.sezon === rok && regZPN(normWoj(l.key.split("|")[2])) === reg) : undefined);
  if (L && L.wyniki.length && L.wyniki.every(Boolean)) {
    const poN = new Map(moje.map((x) => [x.n, x])); const wsp = L.druzyny.filter((d) => poN.has(d.nazwa)).length;
    if (wsp * 2 >= Math.min(moje.length, L.druzyny.length)) {
      const wTab = tabelaFP(L).map((t) => { const d = L.druzyny[t.i]; const q = poN.get(d.nazwa); if (q) return q;
        const inny = K.find((x) => x.n === d.nazwa); if (inny) { inny.k = kod; if (moje[0]?.g || kod[0] === "f" && kod !== "fEkstra") inny.g = reg; return inny; } // drużyna gracza z innej grupy
        const w = WOJ.find((x) => MIASTA[x].includes(d.miasto)) ?? normWoj(Object.values(s.kluby).find((k) => k.miasto === d.miasto)?.woj) ?? "";
        const nowy: KlubPiramidyFP = { n: d.nazwa, m: d.miasto, w: MIASTA[w] ? w : (moje[0]?.w ?? "mazowieckie"), k: kod, ...(kod === "fEkstra" || dyscyplina(kod) === "plaza" ? {} : { g: reg }), s: klamra(d.sila), o: 1 };
        K.push(nowy); return nowy; });
      const jest = new Set(wTab); return [...wTab, ...moje.filter((x) => !jest.has(x))];
    }
  }
  const r = losFP(s, "piramidaTabela", kod, rok, reg);
  return moje.map((x) => ({ x, v: x.s + r.f() * 16 })).sort((a, b) => b.v - a.v || (a.x.n < b.x.n ? -1 : 1)).map((q) => q.x);
}
const dyscyplina = (kod: string): Dyscyplina => (kod[0] === "p" ? "plaza" : "futsal");

/** Rozłożenie szczebla na grupy: najpierw grupa województwa, nadmiar do grup z wolnym miejscem (drużyna gracza zostaje u siebie). */
function rozdziel(K: KlubPiramidyFP[], kod: string, grupy: { id: string; woj: string[] }[], naWoj: (w: string) => string, ile: number) {
  for (const x of K) if (x.k === kod) x.g = naWoj(x.w);
  const w = (g: string) => K.filter((x) => x.k === kod && x.g === g);
  for (const g of grupy) while (w(g.id).length > ile) {
    const cel = grupy.map((h) => ({ h, n: w(h.id).length })).filter((q) => q.n < ile).sort((a, b) => a.n - b.n || (a.h.id < b.h.id ? -1 : 1))[0]; if (!cel) break;
    // przechodzi klub z województwa na skraju grupy (najdalej na liście województw), nie drużyna gracza
    const kto = w(g.id).filter((x) => !x.o).sort((a, b) => g.woj.indexOf(b.w) - g.woj.indexOf(a.w) || a.s - b.s || (a.n < b.n ? -1 : 1))[0]; if (!kto) break; kto.g = cel.h.id;
  }
}

function rokDalejFutsal(s: StanGry, K: KlubPiramidyFP[], rok: number): KlubPiramidyFP[] {
  const st = odczytFP(s); const zmien = (x: KlubPiramidyFP | undefined, kod: string) => { if (x) { x.k = kod; delete x.g; } };
  const E = kolejnosc(s, K, "fEkstra", rok, "PL"); const I = GRUPY_I_LIGI.map((g) => kolejnosc(s, K, "fI", rok, g.id)), II = GRUPY_II_LIGI.map((g) => kolejnosc(s, K, "fII", rok, g.id));
  const Z = new Map(WOJ.map((w) => [w, kolejnosc(s, K, "fZPN", rok, w)] as const));
  // Ekstraklasa ↔ I liga: 14–16 w dół; zwycięzcy grup i zwycięzca barażu drugich miejsc w górę
  E.slice(13).forEach((x) => zmien(x, "fI"));
  const drugie = I.map((t) => t[1]).filter(Boolean); const B = st?.finaly?.[`bar|fI|${rok}`]; const wygral = B?.rozliczone ? B.druzyny[B.klasyfikacja[0]]?.nazwa : undefined;
  const r = losFP(s, "piramidaBaraz", rok); const bar = drugie.find((x) => x.n === wygral) ?? [...drugie].map((x) => ({ x, v: x.s + r.f() * 14 })).sort((a, b) => b.v - a.v)[0]?.x;
  I.forEach((t) => { zmien(t[0], "fEkstra"); t.slice(10).forEach((x) => zmien(x, "fII")); }); zmien(bar, "fEkstra");
  // I ↔ II liga ↔ III liga: zwycięzcy grup w górę, 7–8 w dół do swojego województwa
  II.forEach((t) => { zmien(t.find((x) => !/ II( |$)/.test(x.n)), "fI"); // rezerwy nie wchodzą na szczebel centralny wyżej (MODEL)
    t.slice(6).forEach((x) => { zmien(x, "fZPN"); x.g = regZPN(x.w); }); });
  const zajete = new Set(K.map((x) => x.n)); const byly = new Set<string>();
  for (const w of WOJ) { const p = paraZPN(rok, w) ?? w; const key = [w, p].sort().join("-"); if (byly.has(key)) continue; byly.add(key);
    const b = st?.finaly?.[`bar|fZPN|${rok}|${key}`]; const nz = b?.rozliczone ? b.druzyny[b.klasyfikacja[0]]?.nazwa : undefined;
    const kand = [Z.get(w)?.[0], Z.get(p)?.[0]].filter((x): x is KlubPiramidyFP => !!x);
    let kto = kand.find((x) => x.n === nz) ?? kand.map((x) => ({ x, v: x.s + r.f() * 14 })).sort((a, c) => c.v - a.v)[0]?.x;
    if (!kto) { kto = modelowy(s, "futsal", r.szansa(0.5) ? w : p, `awans|${rok}|${key}`, zajete, "fZPN"); K.push(kto); }
    zmien(kto, "fII"); }
  // liczby drużyn: nadmiar najsłabszych niżej, brak uzupełnia najlepszy z niższego szczebla
  const lista = (k: string) => K.filter((x) => x.k === k).sort((a, b) => b.s - a.s || (a.n < b.n ? -1 : 1));
  const cele: [string, number, string][] = [["fEkstra", ROZMIAR.fEkstra, "fI"], ["fI", ROZMIAR.fI * 2, "fII"], ["fII", ROZMIAR.fII * 4, "fZPN"]];
  for (const [k, n, nizej] of cele) {
    while (lista(k).length > n) { const t = lista(k).filter((x) => !x.o); const x = t[t.length - 1]; if (!x) break; zmien(x, nizej); if (nizej === "fZPN") x.g = regZPN(x.w); }
    for (let i = 0; lista(k).length < n; i++) { const x = lista(nizej).find((q) => !q.o && (k === "fII" || !/ II( |$)/.test(q.n))); if (x) zmien(x, k); else { const w = WOJ[(rok + i) % WOJ.length]; const m = modelowy(s, "futsal", w, `brak|${k}|${rok}|${i}`, zajete, k); K.push(m); } }
  }
  rozdziel(K, "fI", GRUPY_I_LIGI, grupaI, ROZMIAR.fI); rozdziel(K, "fII", GRUPY_II_LIGI, grupaII, ROZMIAR.fII);
  for (const w of WOJ_LIG) for (let i = 0; K.filter((x) => x.k === "fZPN" && x.g === w).length < ZPN_MIN; i++) K.push({ ...modelowy(s, "futsal", w, `woj|${rok}|${w}|${i}`, zajete, "fZPN"), g: w });
  // liga wojewódzka: najwyżej 12 drużyn; odpadają tylko modelowe, prawdziwy klub ponad limit czeka na wolne miejsce
  const precz = new Set<KlubPiramidyFP>(); for (const w of WOJ_LIG) { const t = lista("fZPN").filter((x) => x.g === w); t.filter((x) => !x.o && !PRAWDZIWE().has(x.n)).reverse().slice(0, Math.max(0, t.length - ZPN_MAX)).forEach((x) => precz.add(x)); }
  return K.filter((x) => !precz.has(x));
}
function rokDalejPlaza(s: StanGry, K: KlubPiramidyFP[], rok: number): KlubPiramidyFP[] {
  const E = kolejnosc(s, K, "pEkstra", rok, "PL"), P = kolejnosc(s, K, "pI", rok, "PL");
  E.slice(-2).forEach((x) => { x.k = "pI"; }); P.slice(0, 2).forEach((x) => { x.k = "pEkstra"; });
  const lista = (k: string) => K.filter((x) => x.k === k).sort((a, b) => b.s - a.s || (a.n < b.n ? -1 : 1)); const zajete = new Set(K.map((x) => x.n));
  while (lista("pEkstra").length > ROZMIAR.pEkstra) { const t = lista("pEkstra").filter((x) => !x.o); const x = t[t.length - 1]; if (!x) break; x.k = "pI"; }
  while (lista("pEkstra").length < ROZMIAR.pEkstra) { const x = lista("pI").find((q) => !q.o); if (!x) break; x.k = "pEkstra"; }
  for (let i = 0; lista("pI").length < ROZMIAR.pI; i++) K.push(modelowy(s, "plaza", "pomorskie", `plaza|${rok}|${i}`, zajete, "pI"));
  const nad = new Set(lista("pI").filter((x) => !x.o).slice(ROZMIAR.pI + 2)); return K.filter((x) => !nad.has(x)); // dwa kluby czekają na miejsce
}

/** Kluby piramidy w sezonie `rok` (przewija stan rok po roku). Rok przeszły względem stanu — undefined (liga z zapisu albo model). */
export function piramidaKlubow(s: StanGry, dysc: Dyscyplina, rok: number): KlubPiramidyFP[] | undefined {
  if (rok < START) return undefined;
  const st = stanFP(s); const P = (st.piramida ??= {}); let q = P[dysc]; if (!q) q = P[dysc] = { rok: START, k: poczatek(s, dysc) };
  if (rok < q.rok) return undefined;
  while (q.rok < rok) {
    const K = (dysc === "futsal" ? rokDalejFutsal : rokDalejPlaza)(s, q.k, q.rok); const r = losFP(s, "piramidaSila", dysc, q.rok);
    // forma klubu: krok losowy i powolny powrót do poziomu szczebla (żaden klub nie ucieka w nieskończoność)
    for (const x of [...K].sort((a, b) => (a.n < b.n ? -1 : 1))) x.s = klamra(x.s + (SRODEK[x.k] - x.s) * 0.12 + r.f() * 9 - 4.5);
    q.k = K; q.rok++;
  }
  return q.k;
}
/** Skład ligi (kod, sezon, region) z piramidy; III liga — najwyżej 12 z województwa. */
export function klubyLigi(s: StanGry, kod: string, rok: number, reg: string): KlubPiramidyFP[] | undefined {
  if (!ROZMIAR[kod]) return undefined; const K = piramidaKlubow(s, dyscyplina(kod), rok); if (!K) return undefined;
  const w = kod === "fZPN" ? regZPN(normWoj(reg)) : reg, max = kod === "fZPN" ? ZPN_MAX : ROZMIAR[kod];
  const L = K.filter((x) => x.k === kod && (kod === "fEkstra" || dyscyplina(kod) === "plaza" || x.g === w));
  return rok > START && L.length > max ? [...L].sort((a, b) => (b.o ?? 0) - (a.o ?? 0) || b.s - a.s || (a.n < b.n ? -1 : 1)).slice(0, max) : L;
}
