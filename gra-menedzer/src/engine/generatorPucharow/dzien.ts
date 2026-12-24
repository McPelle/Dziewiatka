// Dzienny krok pucharów kraju (wołany z engine/dzien.ts): wiadomości o rundach STS PP, finałach PP ZPN i Superpucharze,
// zapis zwycięzców sezonu (s.pucharyKraju → archiwum + skład STS PP kolejnego sezonu) i zdobywca STS PP dla silnika gry,
// gdy klub gracza nie gra na szczeblu centralnym (Superpuchar / miejsce w pucharach UEFA — sezon.ts).
// Tani na co dzień: ciężka symulacja kraju (~0,4 s, pamięć podręczna) tylko w dniu, w którym coś się rozstrzyga.
// Bez pieniędzy i bez losowości poza ziarnem kariery — nie wpływa na ekonomię ani na przebieg meczów.
import { rokJesieni } from "../kalendarz";
import { odm } from "../losuj";
import { ZPN, zpnSciezki, type KodZpn } from "../zpn";
import type { StanGry } from "../types";
import { KODY_ZPN, iso, tekstWyniku } from "./model";
import { finalZpn, oknaSts, dataSuperpucharu } from "./terminy";
import { sezonPucharow, zapisKraju } from "./kraj";
import { generatorWylaczony } from "./silnik";
import type { MeczPuch, Rozgrywki, RundaPuch } from "./typy";
import { kopciuszek, pucharowyKopciuszek, niespodzianka, niespodzianki, NAZWA_KLASY, noweRekordy, pogromcy, przegranyMeczu, zwyciezcaMeczu } from "./smaczki";
import { zalegtySuperpuchar } from "../superpucharNaZywo";
import { krolowieStrzelcow, strzelcyMeczu, tekstGola } from "./kadry";
import { przytnijSkrzynke } from "../skrzynka";

type Kursor = { sezon: number; do: string };
const kursor = (s: StanGry) => s as unknown as { pucharyKursor?: Kursor };

/** Daty rozstrzygnięć sezonu (lekko — bez symulacji). */
function datyZdarzen(sezon: number): string[] {
  const out = oknaSts(sezon).map(([, b]) => iso(b));
  for (const k of KODY_ZPN) out.push(iso(finalZpn(k, sezon)));
  out.push(iso(dataSuperpucharu(sezon).data), iso(dataSuperpucharu(sezon + 1).data));
  return out;
}

const wynik = (m: MeczPuch) => m.wynikTekst ?? `${m.dom.nazwa} ${tekstWyniku(m)} ${m.gosc.nazwa}`;
const zw = (m: MeczPuch) => (m.zwyciezca === m.dom.klucz ? m.dom : m.gosc);

function wiadomosciRundy(s: StanGry, roz: Rozgrywki, r: RundaPuch, i: number): string[] {
  if (roz.kod === "STS") {
    const fin = r.nazwa === "Finał";
    if (fin && r.mecze[0]) { const m = r.mecze[0];
      const gole = m.zKariery ? [] : strzelcyMeczu(s, m); const krol = krolowieStrzelcow(s, roz.rundy.flatMap((x) => x.mecze), 1)[0];
      return [`🏆 Finał STS Pucharu Polski (PGE Narodowy, ${m.widzowie ? `${m.widzowie.toLocaleString("pl-PL")} widzów` : "komplet"}): ${wynik(m)}${gole.length ? ` (${gole.map(tekstGola).join(", ")})` : ""}. ${zw(m).nazwa} zdobywa Puchar Polski — przechodni puchar, replika na własność, 40 medali pamiątkowych, 5 mln zł premii PZPN i miejsce w eliminacjach Ligi Europy UEFA; finalista: 40 medali i 1 mln zł.${krol && krol.gole >= 4 ? ` Król strzelców edycji: ${krol.kto} (${krol.klub}) — ${odm(krol.gole, "gol", "gole", "goli")}.` : ""}`]; }
    const n = niespodzianka(r); const mojeIdzie = r.mecze.some((m) => m.zKariery);
    const ileTv = r.mecze.filter((m) => m.transmisja === "Kanał Stadion").length; // telewizja (platforma wideo i streamy klubowe — osobno)
    const out = [`🏆 STS Puchar Polski — ${r.nazwa}: rozegrano ${odm(r.mecze.length, "mecz", "mecze", "meczów")}${ileTv ? ` (${ileTv} w telewizji)` : ""}.${n ? ` Niespodzianka dnia: ${wynik(n)}${(() => { const g = strzelcyMeczu(s, n).filter((x) => (x.strona === "dom") === (n.zwyciezca === n.dom.klucz)); return g.length ? ` — gole ${g.map(tekstGola).join(", ")}` : ""; })()}.` : ""}${mojeIdzie ? "" : " Drabinka — zakładka Puchary."}`];
    // smaczki rundy: seria niespodzianek, Kopciuszek, pogromcy, rekordy frekwencji, przeniesione mecze, mecze bez świateł
    const ns = niespodzianki(r); const kop = kopciuszek(roz, i); const pog = pogromcy(roz, i).filter((p) => p.ofiary.some((o) => r.mecze.some((m) => przegranyMeczu(m).klucz === o.klucz && zwyciezcaMeczu(m).klucz === p.d.klucz)));
    const sm: string[] = [];
    if (ns.length >= 3) sm.push(`seria niespodzianek — ${ns.length} razy górą drużyna z niższej klasy`);
    const kopE = i >= 3 ? pucharowyKopciuszek(roz, i) : undefined;
    if (kopE?.wGrze) sm.push(`pucharowy Kopciuszek: ${kopE.d.nazwa} (${NAZWA_KLASY[kopE.d.klasa] ?? kopE.d.klasa}) gra dalej — ${kopE.runda}; za burtą już ${kopE.ofiary.map((o) => o.nazwa).join(", ")}`);
    else     if (kop && r.mecze.length >= 4) sm.push(`Kopciuszek rundy: ${kop.d.nazwa} (${NAZWA_KLASY[kop.d.klasa] ?? kop.d.klasa}) — najniżej notowany w stawce, która została w grze`);
    if (pog[0]) sm.push(`pogromcy faworytów: ${pog[0].d.nazwa} (${NAZWA_KLASY[pog[0].d.klasa] ?? pog[0].d.klasa}) — za burtą już ${pog[0].ofiary.map((o) => o.nazwa).join(", ")}`);
    const rek = noweRekordy(s, r, rokJesieni(s.sezon)); if (rek.length) sm.push(`rekord frekwencji: ${rek.slice(0, 2).join("; ")}`);
    const prz = r.mecze.filter((m) => m.przeniesiony); if (prz.length) sm.push(`przeniesione na większy stadion: ${prz.slice(0, 3).map((m) => `${m.dom.nazwa} – ${m.gosc.nazwa} → ${m.obiekt?.split(" (")[0]}`).join("; ")}`);
    const dzienne = r.mecze.filter((m) => !m.swiatla && m.godz && m.godz < "15:00").length; if (dzienne >= 3) sm.push(`${odm(dzienne, "mecz", "mecze", "meczów")} w środku dnia — gospodarze bez sztucznego oświetlenia muszą skończyć przed zmrokiem`);
    if (sm.length) out.push(`✨ STS PP — ${r.nazwa}: ${sm.join(" · ")}.`);
    return out;
  }
  if (roz.kod === "SP") return r.mecze[0]?.zKariery && r.mecze[0].id.endsWith("przed") && rokJesieni(s.sezon) === 2026 ? [`🏆 STS Superpuchar Polski ${r.nazwa.replace(/\D+/g, "")}: ${wynik(r.mecze[0])} (16.07.2026). Patera Superpucharu na otwarcie sezonu.`] : []; // dalsze — rozgrywa silnik (sezon.ts), bez dubla
  if (roz.kod === "SP-DOL" && r.mecze[0]) return [`🏆 ${r.nazwa}: ${wynik(r.mecze[0])}.`];
  return [];
}

/** Wołane raz dziennie (engine/dzien.ts) z datą dnia gry. */
export function pucharyKrajuDzien(s: StanGry, dzis: Date) {
  zalegtySuperpuchar(s, dzis); // Superpuchar z udziałem gracza nierozegrany na żywo w terminie — rozstrzyga silnik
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
      // [rozgrywki] klub gracza nie gra (już) w PP swojego ZPN — szczebel centralny albo odpadł, a drabinka nie dała zdobywcy:
      // PP ZPN rozgrywa generator kraju, zdobywca trafia też do stanu pucharu (żywy świat; losowania klubu gracza bez zmian)
      if (w.kod === mojKod && s.puchar && !s.puchar.zdobywcaRegion && s.puchar.faza !== "regionalny") {
        const id = Object.values(s.kluby).find((x) => x.nazwa === w.zwyciezca!.nazwa && !x.pozaPiramida)?.id; if (id) s.puchar.zdobywcaRegion = id; }
      if (w.kod !== mojKod && (dataF > od || koncowka)) finaly.push(`${ZPN[w.kod as KodZpn].woj}: ${w.zwyciezca.nazwa}${ost.mecze[0] && !ost.mecze[0].zKariery ? `, w finale ${tekstWyniku(ost.mecze[0], ost.mecze[0].zwyciezca === ost.mecze[0].dom.klucz ? "dom" : "gosc")}` : ""}`); }
  }
  if (finaly.length) nowe.push(`🏆 Finały Pucharu Polski na szczeblu ZPN — zdobywcy (zagrają w I rundzie STS PP ${r + 1}/${String((r + 2) % 100).padStart(2, "0")}, premia PZPN 50 tys. zł): ${finaly.join(" · ").replace(/\.$/, "")}.`);
  // STS PP: rundy rozstrzygnięte w (od, dziś]
  for (const roz of [sp.sts, sp.superpuchar, ...sp.superpucharyRegionalne]) for (const runda of roz.rundy) {
    const dataR = runda.daty?.[runda.daty.length - 1] ?? runda.data; if (!dataR || dataR <= od || dataR > d) continue;
    if (roz.kod === "STS" && runda.mecze.every((m) => m.zKariery) && runda.nazwa !== "Finał") continue; // runda z udziałem gracza — opisuje ją silnik
    nowe.push(...wiadomosciRundy(s, roz, runda, roz.rundy.indexOf(runda)));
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
  for (const t of nowe.slice(0, 6)) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
  if (nowe.length) przytnijSkrzynke(s);
}
