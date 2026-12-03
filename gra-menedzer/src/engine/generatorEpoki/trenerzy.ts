// Kariery trenerów AI w epoce: rejestr karier (kluby, tytuły, awanse, spadki), „karuzela” — trener z sukcesem
// w niższej lidze dostaje angaż piętro–dwa wyżej (zwalniając słabszego szkoleniowca), uzupełnianie licencji UEFA
// po awansie klubu, emerytury i Galeria Sław szkoleniowców. Korzysta z rynku trenerów (data/trenerzy.ts).
import { obsadzWakat, uwolnijTrenera } from "../../data/trenerzy";
import { Los } from "../generatorSwiata/los";
import { wojKlubu } from "../regiony";
import type { Klub, StanGry } from "../types";
import type { Migawka } from "./migawka";
import { zapiszZmiane, type KarieraTreneraAI, type Slawa, type StanEpoki } from "./stan";

const RANGA = { C: 0, B: 1, A: 2, PRO: 3 } as const;
type Lic = keyof typeof RANGA;
/** Licencja UEFA wymagana na szczeblu (jak data/trenerzy.ts — realia PZPN). */
export function licencjaWymagana(poziom: number): Lic { return poziom <= 2 ? "PRO" : poziom <= 5 ? "A" : poziom <= 7 ? "B" : "C"; }

const LIMIT_REJESTRU = 600;
const nazwaTrenera = (k: Klub) => `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim();

export interface ZmianaTrenera { r: "trenerAwans" | "trenerLicencja" | "trenerEmerytura"; kto: string; z?: string; do?: string; opis: string; klubId?: string }

/** Aktualizuje rejestr karier z wyników zakończonego sezonu (migawka) i ruchów po przejściu sezonu. */
export function rejestrKarier(s: StanGry, e: StanEpoki, m: Migawka): { slawy: Slawa[]; emeryci: ZmianaTrenera[] } {
  const slawy: Slawa[] = [], emeryci: ZmianaTrenera[] = [];
  m.tabele.forEach((t, i) => t.forEach((id, miejsce) => {
    const kto = m.trenerzy[id]; if (!kto) return;
    const c: KarieraTreneraAI = e.trenerzy[kto] ??= { n: kto, kluby: [], tytuly: 0, awanse: 0, spadki: 0, naj: 99 };
    const nazwa = m.nazwy[id];
    const ost = c.kluby[c.kluby.length - 1];
    if (!ost || ost[0] !== nazwa || ost[2] !== null) {
      for (const w of c.kluby) if (w[2] === null) w[2] = m.sezon - 1;
      const od = s.kluby[id]?.trenerOd ?? m.sezon;
      c.kluby.push([nazwa, Math.min(od, m.sezon), null, i + 1]);
      if (c.kluby.length > 12) c.kluby = c.kluby.slice(-12);
    }
    c.naj = Math.min(c.naj, i + 1);
    const po = s.kluby[id]?.poziom ?? i + 1;
    if (miejsce === 0) c.tytuly++;
    if (po < i + 1) c.awanse++;
    if (po > i + 1) c.spadki++;
    const dorobek = c.tytuly + c.awanse;
    if (dorobek >= 4 && !e.galeria.some((g) => g.typ === "trener" && g.kto === kto)) {
      slawy.push({ s: s.sezon, typ: "trener", kto, klub: nazwa, opis: `${c.tytuly} ${c.tytuly === 1 ? "tytuł" : c.tytuly < 5 ? "tytuły" : "tytułów"} mistrza ligi i ${c.awanse} ${c.awanse === 1 ? "awans" : c.awanse < 5 ? "awanse" : "awansów"}` });
    }
  }));
  // kto prowadził klub w minionym sezonie, a teraz nie prowadzi żadnego: zamknięcie etapu (emerytura przy 65+)
  const terazPracuja = new Set(Object.values(s.kluby).filter((k) => !k.pozaPiramida && !k.wycofany).map(nazwaTrenera));
  for (const [id, kto] of Object.entries(m.trenerzy)) {
    if (terazPracuja.has(kto)) continue;
    const c = e.trenerzy[kto]; if (!c) continue;
    for (const w of c.kluby) if (w[2] === null) w[2] = m.sezon;
    if ((m.trenerWiek[id] ?? 0) >= 65) {
      emeryci.push({ r: "trenerEmerytura", kto, z: m.nazwy[id], opis: `${c.kluby.length} ${c.kluby.length === 1 ? "klub" : c.kluby.length < 5 ? "kluby" : "klubów"}, ${c.tytuly} tyt., ${c.awanse} aw.`, klubId: id });
      zapiszZmiane(e, { s: s.sezon, r: "trenerEmerytura", k: id, t: `${kto} (${m.nazwy[id]})` });
    }
  }
  // porządki: tylko zasłużeni albo aktywni
  const klucze = Object.keys(e.trenerzy);
  if (klucze.length > LIMIT_REJESTRU) {
    const zbedni = klucze.filter((n) => !terazPracuja.has(n) && e.trenerzy[n].tytuly + e.trenerzy[n].awanse === 0 && e.trenerzy[n].naj > 4);
    for (const n of zbedni.slice(0, klucze.length - LIMIT_REJESTRU)) delete e.trenerzy[n];
  }
  return { slawy, emeryci };
}

/** Karuzela trenerska po sezonie + licencje UEFA. Wołać PO trenerzyNowySezon (wygaśnięcia i wakaty już rozstrzygnięte). */
export function karuzelaTrenerska(s: StanGry, e: StanEpoki, m: Migawka, ziarno: number): ZmianaTrenera[] {
  const out: ZmianaTrenera[] = [];
  const ruszeni = new Set<string>();
  // sukcesy minionego sezonu: mistrz ligi albo awans — trener wciąż w tym samym klubie
  const sukcesy: { k: Klub; poziomBył: number }[] = [];
  m.tabele.forEach((t, i) => t.forEach((id, miejsce) => {
    const k = s.kluby[id];
    if (!k || id === s.mojKlub || k.wlasny || k.rezerwaDla || nazwaTrenera(k) !== m.trenerzy[id]) return;
    if (miejsce === 0 || k.poziom < i + 1) sukcesy.push({ k, poziomBył: i + 1 });
  }));
  for (const { k, poziomBył } of sukcesy) {
    if (out.filter((x) => x.r === "trenerAwans").length >= 3 || poziomBył <= 1) continue;
    const los = new Los(ziarno, "karuzela", k.id, s.sezon);
    if (!los.szansa(0.3)) continue;
    const cel = poziomBył - los.int(1, 2); if (cel < 1) continue;
    const woj = wojKlubu(k);
    const tab = m.tabele[cel - 1] ?? [];
    const kandydaci = tab.slice(Math.floor(tab.length * 0.6)).map((id) => s.kluby[id]).filter((x): x is Klub => !!x && x.poziom === cel && x.id !== s.mojKlub && !x.wlasny && !x.rezerwaDla && !ruszeni.has(x.id) && (x.trenerOd ?? 0) < s.sezon && !x.trenerReal && (cel <= 4 || wojKlubu(x) === woj));
    if (!kandydaci.length) continue;
    const y = los.z(kandydaci);
    const kto = nazwaTrenera(k), byl = nazwaTrenera(y);
    uwolnijTrenera(s, y);
    const lic: Lic = RANGA[(k.trenerLicencja ?? "C") as Lic] >= RANGA[licencjaWymagana(y.poziom)] ? (k.trenerLicencja as Lic) : licencjaWymagana(y.poziom);
    Object.assign(y, {
      trenerImie: k.trenerImie, trenerNazwisko: k.trenerNazwisko, trenerDna: k.trenerDna, trenerId: (k as { trenerId?: string }).trenerId, // ta sama osoba (DNA) w nowym klubie
       trenerWiek: k.trenerWiek, trenerLicencja: lic, trenerOd: s.sezon, trenerReal: false,
      trenerHistoria: [{ klub: k.nazwa, od: k.trenerOd ?? s.sezon - 1, do: s.sezon - 1 }, ...(k.trenerHistoria ?? [])].slice(0, 8),
      trenerKontraktTyp: y.poziom <= 3 ? "zawodowy" : y.poziom <= 6 ? "polprofesjonalny" : "amator", trenerKontraktDo: s.sezon + los.int(1, 3),
    });
    if (k.trenerKraj) { y.trenerKraj = k.trenerKraj; y.trenerPolski = k.trenerPolski; } else { delete y.trenerKraj; delete y.trenerPolski; }
    // stary klub szuka następcy (rynek trenerów)
    k.trenerImie = undefined; k.trenerNazwisko = undefined; k.trenerDna = undefined; delete (k as { trenerId?: string }).trenerId; // następca dostanie własne DNA (zapewnijDna)
    obsadzWakat(s, k);
    ruszeni.add(y.id); ruszeni.add(k.id);
    out.push({ r: "trenerAwans", kto, z: k.nazwa, do: y.nazwa, opis: byl, klubId: y.id });
    zapiszZmiane(e, { s: s.sezon, r: "trenerAwans", k: y.id, t: `${kto}: ${k.nazwa} → ${y.nazwa} (zastępuje: ${byl})` });
  }
  // licencje: szkoleniowiec klubu, który awansował ponad jego uprawnienia, kończy kurs UEFA (albo działa na zgodzie warunkowej)
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id];
    if (!k || id === s.mojKlub || !k.trenerNazwisko || k.trenerReal) continue;
    const wym = licencjaWymagana(k.poziom), ma = (k.trenerLicencja ?? "C") as Lic;
    if (RANGA[ma] >= RANGA[wym]) continue;
    const los = new Los(ziarno, "licencja", id, s.sezon);
    if (!los.szansa(0.45)) continue;
    const nowa = (Object.keys(RANGA) as Lic[])[RANGA[ma] + 1];
    k.trenerLicencja = nowa;
    out.push({ r: "trenerLicencja", kto: nazwaTrenera(k), z: ma, do: nowa, opis: k.nazwa, klubId: id });
    zapiszZmiane(e, { s: s.sezon, r: "trenerLicencja", k: id, t: `${nazwaTrenera(k)} (${k.nazwa}): UEFA ${ma} → ${nowa}` });
  }
  return out;
}
