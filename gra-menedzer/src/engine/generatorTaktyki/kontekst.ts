// Generator taktyki — KONTEKST MECZU dla asystenta: rodzaj meczu (liga PZPN/ZPN, puchar, UEFA, reprezentacja, sparing),
// waga meczu („hit”: derby, czołówka tabeli, puchar, Europa, końcówka sezonu), następny mecz i dni przerwy (terminarz
// ligi, Pucharu Polski / ZPN i pucharów UEFA), pogoda i boisko w godzinie meczu (generatorPogody — ta sama aura, którą
// widzi silnik), stan murawy (engine/murawa), raport skauta o rywalu (skauting.ts), miejsce w tabeli obu drużyn.
// Tylko odczyt — nic nie zmienia w stanie gry. Wszystkie źródła z istniejących generatorów; tu nic nie liczymy od nowa.
import { warunkiMeczuKlubu } from "../generatorPogody";
import { hakMurawyMeczu, stanMurawyKlubu } from "../murawa/hak";
import { jestDerby } from "../derby";
import { tabelaLigi } from "../swiat";
import { dataGry } from "../extranet";
import type { StanGry } from "../types";

export type RodzajMeczu = "liga" | "puchar" | "uefa" | "reprezentacja" | "sparing";

export interface MeczPlanowany { rywalId: string; uSiebie: boolean; rodzaj: RodzajMeczu; opis: string; waga: number; dni: number | null }

export interface KontekstMeczu {
  rodzaj: RodzajMeczu;
  rywalId?: string; uSiebie: boolean; derby: string | null;
  /** 0–1: jak ważny jest mecz (≥ 0,7 — „hit”) */ waga: number;
  powodyWagi: string[];
  nastepny?: MeczPlanowany;
  pogoda?: { temp: number; kod: string; nazwa: string; pada: boolean; wiatr: number; snieg: number; boisko: string; grywalnosc: number; ciezkie: boolean; upal: boolean; mroz: boolean; opis: string };
  murawa: { slaba: boolean; sztuczna: boolean; opis?: string };
  raportSkauta: string[] | null;
  miejsca?: { my: number; rywal: number; druzyn: number };
  kolejkaSezonu?: { nr: number; z: number };
}

const DZIEN = 86400000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function dzis(s: StanGry): Date { try { return dataGry(s); } catch { return new Date(Date.UTC(s.sezon, 7, 1)); } }

/** Miejsca w tabeli ligi gracza (1 = lider). */
function miejscaWTabeli(s: StanGry, a: string, b: string): KontekstMeczu["miejsca"] {
  const liga = s.ligi.find((l) => l.kluby.includes(a)); if (!liga || !liga.kluby.includes(b)) return undefined;
  try {
    const t = tabelaLigi(s, liga); const pa = t.findIndex((w) => w.klubId === a), pb = t.findIndex((w) => w.klubId === b);
    if (pa < 0 || pb < 0 || !t.some((w) => w.m > 0)) return undefined;
    return { my: pa + 1, rywal: pb + 1, druzyn: t.length };
  } catch { return undefined; }
}

/** Waga meczu 0–1 z powodami (do odprawy). */
export function wagaMeczu(s: StanGry, rywalId: string, uSiebie: boolean, rodzaj: RodzajMeczu): { waga: number; powody: string[]; derby: string | null; miejsca?: KontekstMeczu["miejsca"] } {
  const powody: string[] = [];
  let w = rodzaj === "uefa" ? 0.85 : rodzaj === "reprezentacja" ? 0.8 : rodzaj === "puchar" ? 0.58 : rodzaj === "sparing" ? 0.1 : 0.45;
  if (rodzaj === "uefa") powody.push("mecz w europejskich pucharach");
  if (rodzaj === "puchar") { const f = s.puchar?.najblizszy?.faza ?? ""; if (/fina|półfin|polfin/i.test(f)) { w += 0.25; powody.push(`${f} pucharu`); } else powody.push("mecz pucharowy — przegrany odpada"); }
  const derby = s.kluby[rywalId] && s.kluby[s.mojKlub] ? jestDerby(s, uSiebie ? s.mojKlub : rywalId, uSiebie ? rywalId : s.mojKlub) : null;
  if (derby) { w += 0.2; powody.push(/ryzyka/i.test(derby) ? "mecz podwyższonego ryzyka" : "derby"); }
  const miejsca = rodzaj === "liga" ? miejscaWTabeli(s, s.mojKlub, rywalId) : undefined;
  if (miejsca) {
    const gora = Math.max(2, Math.round(miejsca.druzyn * 0.2)), dol = miejsca.druzyn - Math.max(2, Math.round(miejsca.druzyn * 0.2)) + 1;
    if (miejsca.my <= gora && miejsca.rywal <= gora) { w += 0.25; powody.push(`mecz na szczycie (${miejsca.my}. z ${miejsca.rywal}.)`); }
    else if (miejsca.my >= dol && miejsca.rywal >= dol) { w += 0.2; powody.push(`mecz o utrzymanie (${miejsca.my}. z ${miejsca.rywal}.)`); }
    else if (Math.abs(miejsca.my - miejsca.rywal) <= 1 && miejsca.my <= gora + 2) { w += 0.12; powody.push("bezpośredni rywal w tabeli"); }
    else if (miejsca.rywal - miejsca.my >= Math.round(miejsca.druzyn * 0.5)) { w -= 0.1; powody.push("rywal z dołu tabeli"); }
    const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub)); const n = liga?.terminarz.length ?? 30;
    if (n && s.kolejka >= n - 3 && (miejsca.my <= gora + 1 || miejsca.my >= dol - 1)) { w += 0.1; powody.push("końcówka sezonu — każdy punkt waży"); }
  }
  return { waga: Math.max(0, Math.min(1, Math.round(w * 100) / 100)), powody, derby, miejsca };
}

/** Następny mecz klubu gracza po bieżącym (liga, puchar krajowy, UEFA) — z liczbą dni przerwy. */
export function nastepnyMecz(s: StanGry, rodzajTeraz: RodzajMeczu): MeczPlanowany | undefined {
  const moj = s.mojKlub;
  const kandydaci: MeczPlanowany[] = [];
  const liga = s.ligi.find((l) => l.kluby.includes(moj));
  // liga: po meczu pucharowym — mecz ligowy tej samej kolejki, po ligowym — następna kolejka
  const kol = rodzajTeraz === "liga" ? s.kolejka + 1 : s.kolejka;
  const para = liga?.terminarz?.[kol]?.find(([a, b]) => a === moj || b === moj);
  if (para) { const r = para[0] === moj ? para[1] : para[0]; const u = para[0] === moj; const ww = wagaMeczu(s, r, u, "liga"); kandydaci.push({ rywalId: r, uSiebie: u, rodzaj: "liga", opis: `${kol + 1}. kolejka ligi`, waga: ww.waga, dni: rodzajTeraz === "liga" ? 7 : 3 }); }
  const pn = s.puchar?.najblizszy;
  if (pn && pn.sezon === s.sezon && pn.kolejka > s.kolejka && pn.kolejka <= s.kolejka + 1 && s.kluby[pn.rywal] && rodzajTeraz !== "puchar") { const ww = wagaMeczu(s, pn.rywal, pn.uSiebie, "puchar"); kandydaci.push({ rywalId: pn.rywal, uSiebie: pn.uSiebie, rodzaj: "puchar", opis: `puchar (${pn.faza})`, waga: ww.waga, dni: 3 }); }
  // UEFA: najbliższy nierozegrany mecz w ciągu 8 dni
  const sz = s.uefa as unknown as { mojKlub?: string; mecze?: Record<string, { d: string; g: string; data: string; gd?: number }> } | undefined;
  if (sz?.mojKlub && sz.mecze && rodzajTeraz !== "uefa") {
    const d0 = dzis(s); const od = iso(d0), doD = iso(new Date(d0.getTime() + 8 * DZIEN));
    const m = Object.values(sz.mecze).filter((x) => (x.d === sz.mojKlub || x.g === sz.mojKlub) && x.gd == null && x.data >= od && x.data <= doD).sort((a, b) => (a.data < b.data ? -1 : 1))[0];
    if (m) { const dni = Math.max(1, Math.round((Date.parse(m.data) - d0.getTime()) / DZIEN)); kandydaci.push({ rywalId: m.d === sz.mojKlub ? m.g : m.d, uSiebie: m.d === sz.mojKlub, rodzaj: "uefa", opis: "mecz w europejskich pucharach", waga: 0.85, dni }); }
  }
  return kandydaci.sort((a, b) => (a.dni ?? 99) - (b.dni ?? 99))[0];
}

/** Pełny kontekst najbliższego meczu. */
export function kontekstMeczu(s: StanGry, r: { klubId: string; uSiebie: boolean; puchar: boolean; rodzaj?: RodzajMeczu } | null): KontekstMeczu {
  const rodzaj: RodzajMeczu = r?.rodzaj ?? (r?.puchar ? "puchar" : "liga");
  const out: KontekstMeczu = { rodzaj, rywalId: r?.klubId, uSiebie: r?.uSiebie ?? true, derby: null, waga: 0.45, powodyWagi: [], murawa: { slaba: false, sztuczna: false }, raportSkauta: null };
  if (r && s.kluby[r.klubId]) {
    const w = wagaMeczu(s, r.klubId, r.uSiebie, rodzaj);
    out.waga = w.waga; out.powodyWagi = w.powody; out.derby = w.derby; out.miejsca = w.miejsca;
    const dom = r.uSiebie ? s.mojKlub : r.klubId, gosc = r.uSiebie ? r.klubId : s.mojKlub;
    try {
      const pw = warunkiMeczuKlubu(s, dom, { kolejka: s.kolejka, zTerminem: false });
      const b = pw.boisko;
      out.pogoda = { temp: pw.temp, kod: pw.kod, nazwa: pw.nazwa, pada: pw.padaWMeczu, wiatr: Math.round(pw.dzien.wiatr), snieg: b.snieg, boisko: b.nazwa, grywalnosc: b.grywalnosc, ciezkie: b.grywalnosc < 0.7 || b.snieg >= 2, upal: pw.kod === "upal" || pw.temp >= 28, mroz: pw.kod === "mroz" || pw.temp <= -3, opis: pw.opis };
    } catch { /* pogoda niedostępna (np. klub-gość z UEFA) */ }
    const hm = hakMurawyMeczu(s, dom, gosc); const sm = stanMurawyKlubu(s, dom);
    const sztuczna = s.kluby[dom]?.murawa === "sztuczna";
    out.murawa = { slaba: hm.gole < 0.975, sztuczna, opis: sztuczna ? "sztuczna nawierzchnia" : sm ? (hm.gole < 0.975 ? "murawa w słabym stanie" : "murawa w dobrym stanie") : undefined };
    const rap = s.raportRywala;
    if (rap && rap.klubId === r.klubId && rap.sezon === s.sezon && rap.kolejka === s.kolejka) out.raportSkauta = rap.tekst;
  }
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub)); if (liga?.terminarz) out.kolejkaSezonu = { nr: s.kolejka + 1, z: liga.terminarz.length }; // odporność: stan bez terminarza (scripts/taktyka/odpornosc.ts)
  out.nastepny = nastepnyMecz(s, rodzaj);
  return out;
}
