// Stan i dzień świata reprezentacji: leniwe tworzenie (stare zapisy — migracja przy pierwszym dniu), tworzenie edycji z katalogu,
// rozgrywanie meczów dnia (lustro wyników Polski z generatora PZPN), ranking FIFA (SUM), publikacje, archiwum, bilans z Polską.
// Lekko: dzień bez meczów to kilka porównań dat; mecze symulowane z ziarna (bez silnika meczu).
import type { StanGry } from "../types";
import { dataGry, nrDnia } from "../extranet";
import type { MeczR, RodzajR } from "../generatorReprezentacji/typy";
import { KRAJE_SUROWE, PUNKTY_KOBIET, RANKING_DATA } from "./dane/kraje";
import { FINALY_EURO, FINALY_MS } from "./dane/realne";
import { isoZNr, oknoDnia, okna, plus, zIso } from "./kalendarz";
import { katalog, type Wpis } from "./katalog";
import { kodKraju, nazwaKraju, PO_KODZIE } from "./kraje";
import { nowyCtx, silaElo, type Ctx } from "./kontekst";
import { miejsca, poMeczu, tabelaRankingu, WAGI } from "./ranking";
import { bezDogrywki, karne, symuluj, zwyciezca } from "./silnik";
import type { Edycja, MeczS, StanSwiata } from "./typy";
import { przytnijSkrzynke } from "../skrzynka";

type SS = StanGry & { swiatReprezentacji?: StanSwiata };
const START = "2026-07-01";
/** Najwyżej tyle wiadomości świata reprezentacji na tydzień (poza wymuszonymi). */
export const LIMIT_TYG_S = 3;
export const sluchaczeSwiata: ((tekst: string, s: StanGry) => void)[] = [];
let _aktywny = true;
/** Haki dnia (powołania, smaczki) — rejestrowane przez moduły (bez cykli importów). */
export const hakiDnia: ((s: StanGry, sw: StanSwiata, t: string, cichy: boolean) => void)[] = [];
/** Włącz/wyłącz (tester porównujący czas dnia). */
export function ustawSwiat(wl: boolean) { _aktywny = wl; }

// —— katalog (leniwy, wspólny dla wszystkich zapisów) ——
// Katalog jest NIESKOŃCZONY: kolejne edycje wszystkich rozgrywek (pętle „cykl od 2029” w katalog.ts) dobudowywane leniwie, zawsze
// z zapasem ≥ 12 lat przed bieżącym rokiem gry (eliminacje MŚ startują ~3 lata przed turniejem, decyzje gospodarzy ~7 lat).
let _kat: Wpis[] | null = null; let _katDo = 0; let _poId = new Map<string, Wpis>();
export const KATALOG_DO = 2060; // horyzont początkowy; dalej rośnie z czasem gry (bez końca)
const ZAPAS_KAT = 12, KROK_KAT = 40;
/** Wpisy katalogu posortowane po dacie, pokrywające co najmniej rok `rok` + 12. */
export function wpisy(rok = 0): Wpis[] {
  const cel = Math.max(KATALOG_DO, rok + ZAPAS_KAT);
  if (!_kat || _katDo < cel) {
    _katDo = Math.max(KATALOG_DO, cel + (_kat ? KROK_KAT : 0));
    _kat = katalog(2026, _katDo).sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
    _poId = new Map(_kat.map((w) => [w.id, w]));
  }
  return _kat;
}
const wpisPoId = (id: string) => { wpisy(); return _poId.get(id); };
/** Pierwszy indeks wpisu z datą ≥ `od` (wyszukiwanie binarne — dzień nie przegląda całej historii katalogu). */
function odIndeksu(lista: Wpis[], od: string): number { let a = 0, b = lista.length; while (a < b) { const m = (a + b) >> 1; if (lista[m].data < od) a = m + 1; else b = m; } return a; }

/** Nowy stan: ranking z publikacji FIFA 25.11.2026, ranking kobiet, archiwum finałów MŚ/EURO. */
function nowyStan(): StanSwiata {
  const pkt: Record<string, number> = {}; for (const k of KRAJE_SUROWE) pkt[k[0]] = k[6];
  const pktK: Record<string, number> = { ...PUNKTY_KOBIET };
  const archiwum: StanSwiata["archiwum"] = [
    ...FINALY_MS.map(([rok, zw, fin, wynik, aet, karne]) => ({ rok, nazwa: "Mistrzostwa Świata", mistrz: zw, finalista: fin, wynik: `${wynik}${karne ? ` (k. ${karne})` : aet ? " (pd.)" : ""}` })),
    ...FINALY_EURO.map(([rok, zw, fin, wynik, aet, karne]) => ({ rok, nazwa: "Mistrzostwa Europy", mistrz: zw, finalista: fin, wynik: `${wynik}${karne ? ` (k. ${karne})` : aet ? " (pd.)" : ""}` })),
    { rok: 2026, nazwa: "Mistrzostwa Świata", mistrz: "ESP", finalista: "ARG", wynik: "1:0 (pd.)" },
    { rok: 2025, nazwa: "Liga Narodów UEFA", mistrz: "POR" }, { rok: 2025, nazwa: "Złoty Puchar CONCACAF", mistrz: "MEX" },
    { rok: 2025, nazwa: "Puchar Narodów Afryki", mistrz: "SEN" }, { rok: 2024, nazwa: "Copa América", mistrz: "ARG" },
    { rok: 2024, nazwa: "Puchar Narodów OFC", mistrz: "NZL" }, { rok: 2023, nazwa: "Puchar Azji", mistrz: "QAT" },
  ].filter((a, i, t) => t.findIndex((b) => b.rok === a.rok && b.nazwa === a.nazwa) === i);
  return { wersja: 1, dzien: zIso(START) - 1, pkt, pktK, poprz: miejsca(pkt), publikacje: [{ data: RANKING_DATA, top: tabelaRankingu(pkt).slice(0, 10).map(([k]) => k), pl: [miejsca(pkt).POL, pkt.POL] }],
    edycje: {}, plMecze: {}, archiwum, powolania: [], bilans: {}, utw: {}, n: 0 };
}

/** Stan świata (leniwie). Stary zapis: dni od 1.07.2026 do dziś dogrywane po cichu przy pierwszym dniu. */
export function stanSwiata(s: StanGry): StanSwiata {
  const x = s as SS;
  if (x.swiatReprezentacji?.wersja === 1) { const sw = x.swiatReprezentacji; sw.utw ??= {}; sw.bilans ??= {}; sw.powolania ??= []; sw.plMecze ??= {}; return sw; }
  x.swiatReprezentacji = nowyStan(); return x.swiatReprezentacji;
}

/** Wiadomość (limit tygodniowy). */
export function wiadS(s: StanGry, sw: StanSwiata, tekst: string, wymus = false): boolean {
  const t = Math.floor((s.licznikDni ?? 0) / 7);
  if (!sw.tydz || sw.tydz.t !== t) sw.tydz = { t, ile: 0 };
  if (!wymus && sw.tydz.ile >= LIMIT_TYG_S) return false;
  sw.tydz.ile++;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
  for (const f of sluchaczeSwiata) f(tekst, s);
  return true;
}

/** Hak dzienny (dalejDzien, po reprezentacjeDnia). Błąd świata nie psuje dnia gry. */
export function swiatReprezentacjiDnia(s: StanGry) {
  if (!_aktywny || !s.kluby?.[s.mojKlub] || s.zwolniony) return;
  try { swiatDo(s, isoZNr(nrDnia(dataGry(s)))); } catch (e) { if (typeof process !== "undefined" && process.env?.SWIAT_DEBUG) throw e; }
}
/** Przetwórz świat do dnia `t` (RRRR-MM-DD) włącznie. Każdy dzień raz; nadrabianie (stary zapis) — po cichu. */
export function swiatDo(s: StanGry, t: string, cichyWymus = false) {
  const sw = stanSwiata(s); const cel = zIso(t);
  const cichyDo = cel - 3; // nadrabianie więcej niż kilku dni — bez wiadomości
  for (let d = sw.dzien + 1; d <= cel; d++) { dzienS(s, sw, isoZNr(d), cichyWymus || d < cichyDo); sw.dzien = d; }
}

// —— jeden dzień ——
function dzienS(s: StanGry, sw: StanSwiata, t: string, cichy: boolean) {
  const c = nowyCtx(s, sw, t, cichy);
  // 1) nowe edycje (losowania) — wpisy od dwóch lat wstecz (dni przetwarzane po kolei, starsze dawno utworzone)
  const rokT = Number(t.slice(0, 4)); const lista = wpisy(rokT);
  for (let i = odIndeksu(lista, `${rokT - 2}${t.slice(4)}`); i < lista.length; i++) {
    const w = lista[i];
    if (w.data > t) break;
    if (sw.utw[w.id]) continue;
    sw.utw[w.id] = 1;
    const e = w.utworz(c); if (!e) continue;
    sw.edycje[e.id] = e;
    if (!cichy && e.grupy.some((g) => g.d.includes("POL")) && e.kat !== "A") void 0; // grupy Polski ogłasza generator PZPN
  }
  // 2) mecze dnia + towarzyskie w oknie
  if (oknoDnia(t)) towarzyskieOkna(c, t);
  for (const e of Object.values(sw.edycje)) {
    if (e.stan === "koniec") continue;
    let gral = false;
    for (const m of e.mecze) if (m.ga == null && m.d <= t) { zagraj(c, e, m); gral = true; }
    if (e.def === "tow") continue;
    // 3) kolejny etap, gdy wszystko rozegrane (po ostatnim meczu)
    if (gral || !e.mecze.some((m) => m.ga == null)) {
      for (let i = 0; i < 6 && !konczy(e) && !e.mecze.some((m) => m.ga == null); i++) {
        const ost = e.mecze.reduce((a, m) => (m.d > a ? m.d : a), "");
        if (ost >= t && !gral) break; if (ost > t) break;
        const w = wpisPoId(e.id); if (!w) { e.stan = "koniec"; break; }
        const n = e.mecze.length; w.dalej(c, e);
        if (konczy(e)) { poKoncu(c, e); break; }
        if (e.mecze.length === n) break; // brak postępu — czekamy (np. kolejny etap w innym dniu)
      }
    }
  }
  // 4) mecze Polski z generatora PZPN, których nie ma w świecie (towarzyskie, turnieje towarzyskie) → ranking
  plDoRankingu(c, t);
  // 5) publikacja rankingu FIFA: 3 dni po oknie, po wielkich turniejach (koniec lipca) i 25.12
  const ok = okna(Number(t.slice(0, 4))).find((o) => plus(o.do, 3) === t);
  if (ok || t.endsWith("-07-25") || t.endsWith("-12-20")) publikuj(c, t);
  for (const h of hakiDnia) h(s, sw, t, cichy);
  // 6) porządki: stare edycje (po 3 latach) — tylko faza pucharowa i mecze Polski
  if (t.endsWith("-08-01")) przytnij(sw, Number(t.slice(0, 4)), chronione(s));
}

const konczy = (e: Edycja) => (e.stan as string) === "koniec";

// —— mecz ——
function zagraj(c: Ctx, e: Edycja, m: MeczS) {
  const pzpn = c.pzpn;
  // lustro: wynik meczu Polski z generatora PZPN (jedna prawda)
  let pm: MeczR | undefined = m.pl ? pzpn?.mecze[m.pl] : undefined;
  if (!pm && (m.a === "POL" || m.b === "POL") && pzpn) {
    const ryw = m.a === "POL" ? m.b : m.a; const kat = e.kat === "A" ? "A" : e.kat === "U23" ? "U21" : e.kat;
    pm = Object.values(pzpn.mecze).find((x) => x.kat === kat && x.gd != null && Math.abs(zIso(x.data) - zIso(m.d)) <= 3 && kodKraju(x.dom === "Polska" ? x.gosc : x.dom) === ryw);
  }
  if (pm && pm.gd != null) {
    const odwr = kodKraju(pm.dom) !== m.a;
    m.ga = odwr ? pm.gg! : pm.gd; m.gb = odwr ? pm.gd : pm.gg!;
    if (pm.karne) m.k = odwr ? [pm.karne[1], pm.karne[0]] : [pm.karne[0], pm.karne[1]];
    m.pl = pm.id; if (pm.widzowie) m.w = pm.widzowie; if (pm.miejsce) m.st = pm.miejsce;
    if (e.kat === "A") c.sw.plMecze[pm.id] = 1;
  } else if (m.a === "POL" || m.b === "POL") {
    if (pm && pm.gd == null && zIso(pm.data) > zIso(c.dzis)) { m.d = pm.data; return; } // generator PZPN gra ten mecz później — czekamy
    m.bezR = 1; graj(c, e, m);
  } else graj(c, e, m);
  if (!m.real && !m.bezR) doRankingu(c, e, m);
  if (m.a === "POL" || m.b === "POL") bilans(c.sw, m);
}
function graj(c: Ctx, e: Edycja, m: MeczS) {
  const r = c.los(`m|${e.id}|${m.d}|${m.a}|${m.b}|${m.f}`);
  const pA = silaElo(c, m.a, e.kat), pB = silaElo(c, m.b, e.kat);
  const pierwszy = m.dw ? e.mecze.find((x) => x.dw === m.dw && x !== m) : undefined;
  if (m.dw && m.ko && pierwszy) { // rewanż: dogrywka i karne liczone z sumy dwumeczu
    const w = symuluj(r, pA, pB, { neutralny: !!m.n });
    m.ga = w.ga; m.gb = w.gb;
    const sA = (pierwszy.gb ?? 0) + m.ga, sB = (pierwszy.ga ?? 0) + m.gb;
    // reguła goli na wyjeździe (CONCACAF): A (gospodarz rewanżu) strzelał na wyjeździe w 1. meczu, B — w rewanżu
    const wyjRozstrzyga = !!e.par?.wyjazdowe && !m.n && (pierwszy.gb ?? 0) !== m.gb;
    if (sA === sB && !wyjRozstrzyga) {
      const dg = symuluj(r, pA, pB, { neutralny: !!m.n }); const da = Math.round(dg.ga / 3.2), db = Math.round(dg.gb / 3.2);
      m.ga += da; m.gb += db; m.dg = 1;
      if (da === db) m.k = karne(r);
    }
    return;
  }
  const w = symuluj(r, pA, pB, { neutralny: !!m.n, ko: !!m.ko && !m.dw, bezDogrywki: bezDogrywki(e.par, m.f) });
  m.ga = w.ga; m.gb = w.gb; if (w.k) m.k = w.k; if (w.dg) m.dg = 1;
}
const FAZY_KO = ["ćwierćfinał", "półfinał", "mecz o 3. miejsce", "finał"];
const TURNIEJE = new Set(["turniej", "goldcup"]);
/** Waga I meczu (formuła SUM) wg rozgrywek i fazy. 0 — poza rankingiem (młodzież, igrzyska). */
export function wagaMeczu(e: Edycja, m: MeczS): number {
  if (TURNIEJE.has(e.def)) return FAZY_KO.includes(m.f) ? e.I[1] : e.I[0];
  if (e.def === "tow") return oknoDnia(m.d) ? WAGI.towOkno : WAGI.towPoza;
  return m.ko || m.dw || /baraż|ćwierćfinał|półfinał|finał|runda 5|play-in/.test(m.f) ? e.I[1] : e.I[0];
}
function doRankingu(c: Ctx, e: Edycja, m: MeczS) {
  if (e.kat !== "A" && e.kat !== "K") return;
  if (!PO_KODZIE[m.a]?.fifa || !PO_KODZIE[m.b]?.fifa || m.ga == null) return;
  const I = wagaMeczu(e, m); if (!I) return;
  const P = e.kat === "K" ? c.sw.pktK : c.sw.pkt;
  const pA = P[m.a] ?? 1000, pB = P[m.b] ?? 1000;
  // dwumecz rozstrzygnięty w karnych: wynik meczu (90/120 min) jak zwykle — karne liczą się tylko w meczu jednorazowym
  const karne = m.k && !m.dw ? m.k[0] > m.k[1] : undefined;
  const [a, b] = poMeczu(pA, pB, m.ga, m.gb!, I, { karneWygralA: karne, koFinalow: TURNIEJE.has(e.def) && !!m.ko });
  P[m.a] = a; P[m.b] = b;
}
function bilans(sw: StanSwiata, m: MeczS) {
  const [x, y] = [m.a, m.b].sort(); const b = (sw.bilans[`${x}|${y}`] ??= [0, 0, 0, 0, 0, 0]);
  const gx = x === m.a ? m.ga! : m.gb!, gy = x === m.a ? m.gb! : m.ga!;
  b[0]++; if (gx > gy) b[1]++; else if (gx === gy) b[2]++; else b[3]++; b[4] += gx; b[5] += gy;
}

// —— mecze Polski spoza świata (generator PZPN) → ranking ——
const I_PZPN: Partial<Record<RodzajR, [number, number]>> = { LN: [15, 15], LN_BARAZ: [25, 25], LN_KO: [25, 25], EL_EURO: [25, 25], EL_MS: [25, 25], BARAZ: [25, 25], EURO: [35, 40], MS: [50, 60] };
function plDoRankingu(c: Ctx, t: string) {
  const pz = c.pzpn; if (!pz) return;
  for (const m of Object.values(pz.mecze)) {
    if (m.kat !== "A" || m.gd == null || m.data !== t || c.sw.plMecze[m.id] || m.realny || m.data <= RANKING_DATA) continue;
    c.sw.plMecze[m.id] = 1;
    const a = kodKraju(m.dom), b = kodKraju(m.gosc); if (!a || !b || !PO_KODZIE[a]?.fifa || !PO_KODZIE[b]?.fifa) continue;
    const roz = pz.rozgrywki[m.roz]; const para = roz ? I_PZPN[roz.rodzaj] : undefined;
    const I = para ? (m.pucharowy && /ćwierć|półfinał|finał/.test(m.faza) && !/1\/8/.test(m.faza) ? para[1] : para[0]) : oknoDnia(m.data) ? WAGI.towOkno : WAGI.towPoza;
    const karne = m.karne && !m.rewanzZa ? m.karne[0] > m.karne[1] : undefined;
    const [x, y] = poMeczu(c.sw.pkt[a] ?? 1000, c.sw.pkt[b] ?? 1000, m.gd, m.gg!, I, { karneWygralA: karne, koFinalow: !!m.pucharowy && (roz?.rodzaj === "EURO" || roz?.rodzaj === "MS") });
    c.sw.pkt[a] = x; c.sw.pkt[b] = y;
    bilans(c.sw, { d: m.data, a, b, f: m.faza, ga: m.gd, gb: m.gg });
  }
}

// —— towarzyskie w oknach: drużyny bez meczu o stawkę grają sparingi (pary w konfederacji, rzadziej międzykontynentalne) ——
function towarzyskieOkna(c: Ctx, t: string) {
  const o = oknoDnia(t)!; if (t !== o.od) return;
  const rok = Number(o.od.slice(0, 4)); const id = `tow${rok}`;
  const e = (c.sw.edycje[id] ??= { id, def: "tow", nazwa: `Mecze towarzyskie ${rok}`, skrot: "towarzyski", kat: "A", konf: "FIFA", rok, I: [10, 5], stan: "trwa", etap: "okna", grupy: [], mecze: [], zasady: ["Sparingi reprezentacji w oknach FIFA (drużyny bez meczów o stawkę). Waga w rankingu: I = 10 (w oknie), 5 (poza oknem)."], zrodla: [] });
  const r = c.los(`tow|${o.od}`);
  // dni okna: [dzień 1, dzień 2] (dwa mecze), okno 4-meczowe — cztery
  const dni = o.mecze === 4 ? [3, 6, 10, 13] : [3, 6];
  const zajete: Record<string, Set<string>> = {};
  for (const x of Object.values(c.sw.edycje)) if (x.kat === "A" && x !== e) for (const m of x.mecze) if (m.d >= o.od && m.d <= o.do) { (zajete[m.a] ??= new Set()).add(m.d); (zajete[m.b] ??= new Set()).add(m.d); }
  // drużyny rozstawione do rundy 2 (CONCACAF) zaczynają grę w drugiej połowie tego okna — ich mecze powstają dopiero po rundzie 1
  for (const x of Object.values(c.sw.edycje)) if (x.kat === "A" && x.stan !== "koniec") { const r2 = x.inne?.r2; if (r2?.some((d) => d >= o.od && d <= o.do)) for (const k of x.inne?.top13 ?? []) (zajete[k] ??= new Set()).add(r2[0]); }
  for (const pm of Object.values(c.pzpn?.mecze ?? {})) if (pm.kat === "A" && pm.data >= o.od && pm.data <= o.do) zajete.POL = (zajete.POL ?? new Set()).add(pm.data);
  const wszyscy = Object.values(PO_KODZIE).filter((k) => k.fifa && !k.zawieszony && k.kod !== "POL").map((k) => k.kod);
  for (const off of dni) {
    // drużyna z meczem o stawkę w tym oknie nie gra sparingów (kolejne rundy pucharowe powstają dopiero po poprzednich)
    const d = plus(o.od, off); const tyg = (x: string) => (zajete[x]?.size ?? 0) > 0;
    const wolni = r.tasuj(wszyscy.filter((x) => !tyg(x)));
    // ~70% wolnych drużyn gra sparing (reszta — zgrupowanie bez meczu / brak rywala)
    const graja = wolni.slice(0, Math.floor(wolni.length * 0.7));
    const uzyte = new Set<string>();
    for (const a of graja) {
      if (uzyte.has(a)) continue;
      const kA = PO_KODZIE[a].konf; const zKonf = r.szansa(0.8);
      const b = graja.find((x) => !uzyte.has(x) && x !== a && (zKonf ? PO_KODZIE[x].konf === kA : true));
      if (!b) continue; uzyte.add(a); uzyte.add(b);
      const [gosp, gosc] = r.szansa(0.5) ? [a, b] : [b, a];
      e.mecze.push({ d, a: gosp, b: gosc, f: "towarzyski" });
      (zajete[a] ??= new Set()).add(d); (zajete[b] ??= new Set()).add(d);
    }
  }
}

// —— po zakończeniu edycji ——
const WAZNE = /^(ms|euro|copa|pna|pa|gc|ln|io|msk|finalissima)\d/;
function poKoncu(c: Ctx, e: Edycja) {
  if (e.mistrz) {
    const f = e.mecze.find((m) => m.f === "finał");
    const wynik = f && f.ga != null ? `${f.ga}:${f.gb}${f.k ? ` (k. ${f.k[0]}:${f.k[1]})` : f.dg ? " (pd.)" : ""}` : undefined;
    const nazwa = e.nazwa.replace(/ \d{4,}(\/\d{2})?.*$/, "").replace(/ \(.*\)$/, "");
    c.sw.archiwum.push({ rok: e.rok, nazwa: e.kat === "A" ? nazwa : `${nazwa}`, mistrz: e.mistrz, finalista: e.finalista, wynik });
    if (!c.cichy && WAZNE.test(e.id) && e.kat === "A") {
      // Audyt 2026 r4: bez odmiany nazw krajów („triumf Meksyk (w finale z Stany Zjednoczone, 2:4 (pd.))”) — wynik w kolejności gospodarz–gość finału
      const wynFin = f && f.ga != null ? ` ${f.ga}:${f.gb}${f.k ? `, karne ${f.k[0]}:${f.k[1]}` : f.dg ? " po dogrywce" : ""}` : "";
      const finTxt = f ? ` (finał: ${nazwaKraju(f.a)} – ${nazwaKraju(f.b)}${wynFin})` : e.finalista ? ` (finalista: ${nazwaKraju(e.finalista)})` : "";
      wiadS(c.s, c.sw, `Świat reprezentacji: ${e.nazwa} — wygrywa ${nazwaKraju(e.mistrz)}${finTxt}.`, /^(ms|euro)\d/.test(e.id));
    }
  }
}

// —— publikacje rankingu ——
function publikuj(c: Ctx, t: string) {
  const sw = c.sw; const mies = miejsca(sw.pkt);
  const pl: [number, number] = [mies.POL, sw.pkt.POL];
  const poprzPl = sw.poprz.POL;
  sw.publikacje.push({ data: t, top: tabelaRankingu(sw.pkt).slice(0, 10).map(([k]) => k), pl });
  if (sw.publikacje.length > 60) sw.publikacje = sw.publikacje.slice(-60);
  const stare = sw.poprz; sw.poprz = mies;
  const lider = tabelaRankingu(sw.pkt)[0][0];
  if (!c.cichy && poprzPl) {
    const zm = poprzPl - pl[0];
    wiadS(c.s, c.sw, `Ranking FIFA (${t.slice(8)}.${t.slice(5, 7)}.${t.slice(0, 4)}): Polska na ${pl[0]}. miejscu (${pl[1].toFixed(2).replace(".", ",")} pkt${zm ? `, ${zm > 0 ? "awans" : "spadek"} o ${Math.abs(zm)}` : ", bez zmian"}). Liderem ${stare[lider] !== 1 ? "zostaje nowy — " : ""}${nazwaKraju(lider)}.`);
  }
}

// —— porządki (rozmiar zapisu) ——
/** 5.2 (sesja 2): reprezentacje, których mecze zostają w całości — Polska i kraj zawodnika kariery (jego mecze w kadrze to historia gracza). */
export function chronione(s: StanGry): Set<string> {
  const out = new Set(["POL"]); const zid = (s as { karieraZawodnika?: { zawodnikId?: string } }).karieraZawodnika?.zawodnikId;
  const k = zid ? kodKraju(s.zawodnicy[zid]?.kraj) : undefined; if (k) out.add(k); return out;
}
/** Data ostatniego meczu edycji (RRRR-MM-DD). */
const ostatniMecz = (e: Edycja) => e.mecze.reduce((a, m) => (m.d > a ? m.d : a), "");
/** Edycja z rokiem turnieju późniejszym niż jej ostatni mecz (eliminacje, turnieje kwalifikacyjne) — turnieje finałowe: rok = rok gry. */
const elimPrzyszlegoRoku = (e: Edycja) => { const o = ostatniMecz(e); return !!o && e.rok > Number(o.slice(0, 4)); };
/** Porządki 1 sierpnia (eksport dla testera 331). */
export function przytnij(sw: StanSwiata, rok: number, chr: Set<string> = new Set(["POL"])) {
  // rozmiar zapisu stały w nieskończonej karierze: edycje starsze niż 12 lat usuwane (zwycięzcy zostają w archiwum), znaczniki
  // „utworzone” starsze niż 2 lata (pętla dnia ich już nie ogląda), archiwum — ostatnie 60 lat + prawdziwa historia sprzed gry
  for (const e of Object.values(sw.edycje)) if (e.rok < rok - 12) delete sw.edycje[e.id];
  const prog = `${rok - 2}-08-01`;
  for (const id of Object.keys(sw.utw)) { const w = wpisPoId(id); if (w && w.data < prog) delete sw.utw[id]; }
  sw.archiwum = sw.archiwum.filter((a) => a.rok <= 2026 || a.rok >= rok - 60);
  // 5.2 (sesja 2): eliminacje noszą rok turnieju (np. MŚ 2030 grane 2027–2029), więc reguła po samym e.rok trzymała pełne tabele
  // zakończonych eliminacji 4–6 lat. Dla nich decyduje data ostatniego meczu: pełne grupy przez sezon po zakończeniu (MODEL), potem
  // faza pucharowa, awans i mecze Polski (oraz kraju zawodnika kariery). Turnieje finałowe — jak dotąd (3 lata od roku turnieju).
  for (const e of Object.values(sw.edycje)) {
    if (e.stan !== "koniec" || (e.rok > rok - 3 && (e.def === "tow" || !elimPrzyszlegoRoku(e) || ostatniMecz(e) >= `${rok - 1}-08-01`))) continue;
    if (e.def === "tow") { delete sw.edycje[e.id]; continue; }
    e.mecze = e.mecze.filter((m) => m.ko || chr.has(m.a) || chr.has(m.b) || FAZY_KO.includes(m.f));
    e.grupy = e.grupy.filter((g) => g.d.some((k) => chr.has(k)));
  }
  // zamknięte towarzyskie poprzednich lat
  for (const e of Object.values(sw.edycje)) if (e.def === "tow" && e.rok < rok) { e.stan = "koniec"; if (e.rok < rok - 1) delete sw.edycje[e.id]; }
}

/** Zwycięzca meczu (eksport dla UI). */
export { zwyciezca };
