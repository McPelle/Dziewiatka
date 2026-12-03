// Dzienny krok pucharów kraju (wołany z engine/dzien.ts): wiadomości o rundach STS PP, finałach PP ZPN i Superpucharze,
// zapis zwycięzców sezonu (s.pucharyKraju → archiwum + skład STS PP kolejnego sezonu) i zdobywca STS PP dla silnika gry,
// gdy klub gracza nie gra na szczeblu centralnym (Superpuchar / miejsce w pucharach UEFA — sezon.ts).
// Tani na co dzień: ciężka symulacja kraju (~0,4 s, pamięć podręczna) tylko w dniu, w którym coś się rozstrzyga.
// Bez pieniędzy i bez losowości poza ziarnem kariery — nie wpływa na ekonomię ani na przebieg meczów.
import { rokJesieni } from "../kalendarz";
import { ZPN, zpnSciezki, type KodZpn } from "../zpn";
import type { StanGry } from "../types";
import { KODY_ZPN, iso, tekstWyniku } from "./model";
import { finalZpn, oknaSts, dataSuperpucharu } from "./terminy";
import { sezonPucharow, zapisKraju } from "./kraj";
import { generatorWylaczony } from "./silnik";
import type { MeczPuch, Rozgrywki, RundaPuch } from "./typy";

type Kursor = { sezon: number; do: string };
const kursor = (s: StanGry) => s as unknown as { pucharyKursor?: Kursor };

/** Daty rozstrzygnięć sezonu (lekko — bez symulacji). */
function datyZdarzen(sezon: number): string[] {
  const out = oknaSts(sezon).map(([, b]) => iso(b));
  for (const k of KODY_ZPN) out.push(iso(finalZpn(k, sezon)));
  out.push(iso(dataSuperpucharu(sezon).data), iso(dataSuperpucharu(sezon + 1).data));
  return out;
}

const KLASY_RANGA: Record<string, number> = { E: 1, "1L": 2, "2L": 3, III: 4, IV: 5, V: 6, OKR: 6, A: 7, B: 8, C: 9, NZ: 10 };
/** Największa niespodzianka rundy (zwycięzca niżej o ≥ 2 klasy). */
function niespodzianka(r: RundaPuch): MeczPuch | undefined {
  let best: MeczPuch | undefined; let roz = 1;
  for (const m of r.mecze) {
    if (m.walkower) continue;
    const [w, p] = m.zwyciezca === m.dom.klucz ? [m.dom, m.gosc] : [m.gosc, m.dom];
    const d = (KLASY_RANGA[w.klasa] ?? w.poziom) - (KLASY_RANGA[p.klasa] ?? p.poziom);
    if (d > roz) { roz = d; best = m; }
  }
  return best;
}
const wynik = (m: MeczPuch) => m.wynikTekst ?? `${m.dom.nazwa} ${tekstWyniku(m)} ${m.gosc.nazwa}`;
const zw = (m: MeczPuch) => (m.zwyciezca === m.dom.klucz ? m.dom : m.gosc);

function wiadomosciRundy(s: StanGry, roz: Rozgrywki, r: RundaPuch): string[] {
  if (roz.kod === "STS") {
    const fin = r.nazwa === "Finał";
    if (fin && r.mecze[0]) { const m = r.mecze[0];
      return [`🏆 Finał STS Pucharu Polski (PGE Narodowy, ${m.widzowie ? `${m.widzowie.toLocaleString("pl-PL")} widzów` : "komplet"}): ${wynik(m)}. ${zw(m).nazwa} zdobywa Puchar Polski — 5 mln zł premii PZPN i miejsce w eliminacjach Ligi Europy UEFA.`]; }
    const n = niespodzianka(r); const mojeIdzie = r.mecze.some((m) => m.zKariery);
    const ileTv = r.mecze.filter((m) => m.transmisja === "Kanał Stadion").length; // telewizja (platforma wideo i streamy klubowe — osobno)
    return [`🏆 STS Puchar Polski — ${r.nazwa}: rozegrano ${r.mecze.length} ${r.mecze.length === 1 ? "mecz" : r.mecze.length < 5 ? "mecze" : "meczów"}${ileTv ? ` (${ileTv} w telewizji)` : ""}.${n ? ` Niespodzianka dnia: ${wynik(n)}.` : ""}${mojeIdzie ? "" : " Drabinka — zakładka Puchary."}`];
  }
  if (roz.kod === "SP") return r.mecze[0]?.zKariery && r.mecze[0].id.endsWith("przed") && rokJesieni(s.sezon) === 2026 ? [`🏆 STS Superpuchar Polski ${r.nazwa.replace(/\D+/g, "")}: ${wynik(r.mecze[0])} (16.07.2026). Patera Superpucharu na otwarcie sezonu.`] : []; // dalsze — rozgrywa silnik (sezon.ts), bez dubla
  if (roz.kod === "SP-DOL" && r.mecze[0]) return [`🏆 ${r.nazwa}: ${wynik(r.mecze[0])}.`];
  return [];
}

/** Wołane raz dziennie (engine/dzien.ts) z datą dnia gry. */
export function pucharyKrajuDzien(s: StanGry, dzis: Date) {
  if (generatorWylaczony()) return;
  const d = iso(dzis); const k = kursor(s);
  if (!k.pucharyKursor || k.pucharyKursor.sezon !== s.sezon) { // nowa kariera / stary zapis / nowy sezon — bez zalewu zaległych wiadomości
    const pierwszy = !k.pucharyKursor; k.pucharyKursor = { sezon: s.sezon, do: pierwszy ? d : `${rokJesieni(s.sezon)}-07-01` };
    if (pierwszy) return;
  }
  const zap = zapisKraju(s);
  if (s.superpuchar) { const rs = rokJesieni(s.superpuchar.sezon); const z = (zap[rs] ??= { zpn: {} }); // Superpuchar rozegrany przez silnik (sezon.ts) → archiwum
    if (!z.sp) z.sp = { zw: s.superpuchar.zwyciezca, fin: s.superpuchar.przegrany, wynik: s.superpuchar.wynik }; }
  const od = k.pucharyKursor.do; if (d <= od) return;
  const r = rokJesieni(s.sezon);
  const zdarzenie = datyZdarzen(s.sezon).some((x) => x > od && x <= d);
  const mojKod = zpnSciezki(s.sciezka).kod;
  const brakMojego = !!s.puchar?.zdobywcaRegion && !zap[r]?.zpn?.[mojKod];
  const brakSts = !!s.puchar?.zdobywcaGlowny && !zap[r]?.sts && s.puchar.fazaGry === "glowny";
  // ostatni tydzień ligi gracza: finały PP ZPN (koniec maja – czerwiec) wypadają już po sezonie gry — rozstrzygamy je teraz,
  // żeby zdobywcy trafili do zapisu przed zmianą sezonu (skład I rundy STS PP kolejnego sezonu)
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
  const koncowka = !!liga && s.kolejka >= liga.terminarz.length - 1 && Object.keys(zap[r]?.zpn ?? {}).length < KODY_ZPN.length;
  k.pucharyKursor.do = d;
  if (!zdarzenie && !brakMojego && !brakSts && !koncowka) return;
  let sp; try { sp = sezonPucharow(s); } catch { return; }
  const zapis = (zap[r] ??= { zpn: {} });
  const nowe: string[] = [];
  // finały PP ZPN (grupowo — kilka województw tego samego dnia)
  const finaly: string[] = [];
  for (const w of sp.wojewodzkie) {
    const ost = w.rundy[w.rundy.length - 1]; if (!w.zwyciezca || !ost) continue;
    const juz = !!zapis.zpn[w.kod];
    const dataF = ost.data || iso(finalZpn(w.kod, s.sezon));
    if (dataF > d && !(w.kod === mojKod && s.puchar?.zdobywcaRegion) && !(koncowka && (w.kod !== mojKod || s.puchar?.fazaGry !== "regionalny"))) continue;
    if (!juz) { zapis.zpn[w.kod] = { zw: w.zwyciezca.nazwa, ...(w.finalista ? { fin: w.finalista.nazwa } : {}) };
      if (w.kod !== mojKod && (dataF > od || koncowka)) finaly.push(`${ZPN[w.kod as KodZpn].woj}: ${w.zwyciezca.nazwa}${ost.mecze[0] && !ost.mecze[0].zKariery ? `, w finale ${tekstWyniku(ost.mecze[0], ost.mecze[0].zwyciezca === ost.mecze[0].dom.klucz ? "dom" : "gosc")}` : ""}`); }
  }
  if (finaly.length) nowe.push(`🏆 Finały Pucharu Polski na szczeblu ZPN — zdobywcy (zagrają w I rundzie STS PP ${r + 1}/${String((r + 2) % 100).padStart(2, "0")}, premia PZPN 50 tys. zł): ${finaly.join(" · ")}.`);
  // STS PP: rundy rozstrzygnięte w (od, dziś]
  for (const roz of [sp.sts, sp.superpuchar, ...sp.superpucharyRegionalne]) for (const runda of roz.rundy) {
    const dataR = runda.daty?.[runda.daty.length - 1] ?? runda.data; if (!dataR || dataR <= od || dataR > d) continue;
    if (roz.kod === "STS" && runda.mecze.every((m) => m.zKariery) && runda.nazwa !== "Finał") continue; // runda z udziałem gracza — opisuje ją silnik
    nowe.push(...wiadomosciRundy(s, roz, runda));
  }
  // zwycięzca STS PP sezonu
  const fin = sp.sts.rundy.find((x) => x.nazwa === "Finał");
  if (fin && (fin.data <= d || brakSts) && sp.sts.zwyciezca && !zapis.sts) {
    zapis.sts = { zw: sp.sts.zwyciezca.nazwa, ...(sp.sts.finalista ? { fin: sp.sts.finalista.nazwa } : {}) };
    const p = s.puchar; // klub gracza poza szczeblem centralnym: silnik gry dostaje faktycznego zdobywcę (Superpuchar, UEFA)
    if (p && !p.zdobywcaGlowny && p.fazaGry !== "glowny") {
      const id = Object.values(s.kluby).find((x) => x.nazwa === sp.sts.zwyciezca!.nazwa && !x.pozaPiramida && !x.pozaLiga)?.id;
      if (id) p.zdobywcaGlowny = id;
    }
  }
  for (const t of nowe.slice(0, 4)) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
  if (nowe.length) s.wiadomosci = s.wiadomosci.slice(0, 60);
}
