// Terminy okresu przygotowawczego dla KAŻDEGO klubu: urlop, start rundy (kalendarz szczebla — engine/kalendarz.ts),
// okna transferowe (engine/generatorRynku/okna.ts — te same zasady PZPN), mecze UEFA (eliminacje w lipcu skracają
// przygotowania — s.uefa), Superpuchar (generatorPucharow/terminy.ts), STS PP i 1. runda PP ZPN (środy od połowy sierpnia).
// Terminy „blokujące” to mecze o punkty / pucharowe — sparing w tym dniu i dzień przed nim jest niedozwolony.
import { dateKolejki, kalendarzSzczebla, okresyDlaPoziomu, rokJesieni, kolejekJesieni } from "../kalendarz";
import { oknoWDniu } from "../generatorRynku/okna";
import { dataSuperpucharu, datyRundZpn, oknaSts } from "../generatorPucharow/terminy";
import { zpnSciezki } from "../zpn";
import type { StanGry } from "../types";
import type { Rodzaj } from "./szczeble";
import type { Termin } from "./typy";
import { dataSlownie, iso, plusDni, zIso } from "./los";

export interface RamyOkresu { start: Date; urlop: number; przygotowania: number; koniec: Date; startRundy: Date; koniecRundy?: Date }

/** Ramy okresu klubu na danym szczeblu: data startu urlopu, długości i pierwszy mecz rundy. */
export function ramyOkresu(s: StanGry, poziom: number, rodzaj: Rodzaj, najwczesniej?: Date): RamyOkresu {
  const o = okresyDlaPoziomu(s, poziom, rodzaj, najwczesniej);
  let start = new Date(o.start.getFullYear(), o.start.getMonth(), o.start.getDate());
  let urlop = o.urlop, przyg = o.przygotowania;
  const koniec = plusDni(start, urlop + przyg);
  const lg = s.ligi[poziom - 1];
  let koniecRundy: Date | undefined;
  if (lg && rodzaj === "zima") {
    const n = lg.terminarz.length; const kal = kalendarzSzczebla(lg.nazwa, lg.poziom); koniecRundy = dateKolejki(s.sezon, n, kolejekJesieni(s.sezon, n, kal) - 1, kal);
    // jak engine/dzien.ts dla gracza: runda jesienna skończyła się później niż typowy start przerwy → urlop od dnia po ostatnim
    // meczu, krótszy (min. 3 dni), potem przygotowania (min. 7 dni); dłuższa przerwa → dłuższy urlop. Koniec okresu bez zmian.
    const nast = plusDni(koniecRundy, 1); const luka = Math.round((start.getTime() - nast.getTime()) / 864e5);
    if (luka > 0) { urlop += luka; start = nast; }
    else if (luka < 0) { let zbyt = -luka; const zU = Math.min(zbyt, Math.max(0, urlop - 3)); urlop -= zU; zbyt -= zU; przyg = Math.max(7, przyg - zbyt); start = nast; }
  }
  return { start, urlop, przygotowania: przyg, koniec, startRundy: koniec, koniecRundy };
}

/** G136 (sekcja 352): pierwszy dzień, od którego może ruszyć lato klubu — dzień po ostatnim dniu sezonu ligi, w której klub grał
 *  (klub gracza: Okres.najwczesniej; klub AI: s.stykSezonuAI z przełomu). Brak danych (stary zapis, zima) = undefined, jak dotąd. */
export function najwczesniejKlubu(s: StanGry, klubId: string, rodzaj: Rodzaj): Date | undefined {
  if (klubId === s.mojKlub) return s.okres?.rodzaj === rodzaj && s.okres.najwczesniej ? new Date(s.okres.najwczesniej) : undefined;
  const st = s.stykSezonuAI; const k = s.kluby[klubId]; if (rodzaj !== "lato" || !st || st.sezon !== s.sezon || !k) return undefined;
  const d = st.dni[st.zmiany[klubId] ?? k.poziom]; return d ? plusDni(zIso(d), 1) : undefined;
}

/** Mecze UEFA klubu (daty RRRR-MM-DD) — z bieżącego sezonu pucharów europejskich. */
export function datyUefaKlubu(s: StanGry, klubId: string): string[] {
  const sz = s.uefa; if (!sz) return [];
  const k = `pl:${klubId}`; const out: string[] = [];
  for (const m of Object.values(sz.mecze)) if (m.d === k || m.g === k) out.push(m.data);
  return out.sort();
}
/** Czy klub zagra w eliminacjach UEFA tego lata (uczestnik sezonu UEFA). */
export function klubWEuropie(s: StanGry, klubId: string): boolean {
  const sz = s.uefa; return !!sz && sz.rok === rokJesieni(s.sezon) && !!sz.uczestnicy[`pl:${klubId}`];
}

/** Wszystkie terminy okresu dla klubu (gracza lub AI). */
export function terminyOkresu(s: StanGry, klubId: string, rodzaj: Rodzaj): Termin[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const najw = najwczesniejKlubu(s, klubId, rodzaj); // G136: styk sezonów (gracz i kluby AI)
  const r = ramyOkresu(s, k.poziom, rodzaj, najw);
  const od = iso(r.start), doD = iso(r.koniec);
  const w = (d: string) => d >= od && d <= doD;
  const t: Termin[] = [];
  t.push({ data: od, typ: "urlop", tekst: `Początek urlopu (${r.urlop} dni)`, blokuje: false });
  t.push({ data: iso(plusDni(r.start, r.urlop)), typ: "badania", tekst: "Powrót z urlopu — badania lekarskie i testy wydolnościowe", blokuje: false });
  t.push({ data: doD, typ: "start", tekst: rodzaj === "lato" ? "Pierwsza kolejka sezonu" : "Pierwsza kolejka rundy wiosennej", blokuje: true });
  // okna transferowe (pierwszy i ostatni dzień w ramach okresu i do 2 tyg. po starcie)
  let prev: string | null = null;
  for (let d = new Date(r.start); d <= plusDni(r.koniec, 75); d = plusDni(d, 1)) {
    const o = oknoWDniu(d, k.poziom);
    if (o && !prev) t.push({ data: iso(d), typ: "okno", tekst: `Otwarcie ${o === "letnie" ? "letniego" : "zimowego"} okna transferowego`, blokuje: false });
    if (!o && prev) t.push({ data: iso(plusDni(d, -1)), typ: "okno", tekst: `Zamknięcie ${prev === "letnie" ? "letniego" : "zimowego"} okna transferowego (${dataSlownie(plusDni(d, -1))})`, blokuje: false });
    prev = o;
  }
  for (const d of datyUefaKlubu(s, klubId)) if (w(d)) t.push({ data: d, typ: "uefa", tekst: "Mecz w eliminacjach europejskich pucharów", blokuje: true });
  if (rodzaj === "lato") {
    const sp = s.superpucharMecz && (s.superpucharMecz.dom === klubId || s.superpucharMecz.gosc === klubId) ? s.superpucharMecz.data : null;
    if (sp && w(sp.slice(0, 10))) t.push({ data: sp.slice(0, 10), typ: "superpuchar", tekst: "Superpuchar Polski", blokuje: true });
    else if (k.poziom === 1) { const d = iso(dataSuperpucharu(s.sezon).data); if (w(d)) t.push({ data: d, typ: "superpuchar", tekst: "Superpuchar Polski (mistrz i zdobywca Pucharu Polski)", blokuje: false }); }
    const sts = oknaSts(s.sezon)[0]; if (k.poziom <= 3 && sts) t.push({ data: iso(sts[0]), typ: "pp", tekst: `Runda wstępna Pucharu Polski (${dataSlownie(sts[0])}–${dataSlownie(sts[1])})`, blokuje: false });
    if (k.poziom >= 4) { try { const pp = datyRundZpn(zpnSciezki(s.sciezka).kod, s.sezon, 6, 4)[0]; if (pp) t.push({ data: iso(pp), typ: "ppzpn", tekst: "1. runda Pucharu Polski na szczeblu ZPN (środa)", blokuje: w(iso(pp)) }); } catch { /* brak ZPN */ } }
  } else if (r.koniecRundy) t.push({ data: iso(r.koniecRundy), typ: "koniecRundy", tekst: "Ostatnia kolejka rundy jesiennej", blokuje: false });
  return t.sort((a, b) => a.data.localeCompare(b.data));
}

/** Dni (RRRR-MM-DD), w które klub nie może grać sparingu: mecze o punkty/puchary i dzień przed nimi. */
export function dniZablokowane(terminy: Termin[]): Set<string> {
  const out = new Set<string>();
  for (const t of terminy) if (t.blokuje) { out.add(t.data); out.add(iso(plusDni(zIso(t.data), -1))); out.add(iso(plusDni(zIso(t.data), 1))); }
  return out;
}
