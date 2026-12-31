// Futsal i piłka plażowa — dzień (wspólny dla obu trybów, wołany z silnika dnia): zgody, oferty, dołączenie,
// rozgrywanie kolejek (symulacja, statystyki, tabela), rozwój, powołania. Osoby — te same co w smaczkach B.
import { efektTaktykiFP, taktykaFP } from "./taktykaFP";
import type { StanGry, Zawodnik } from "../types";
import { dataB, decydujeGracz, dzienB, isoB, logB, osobaB, osobyB, pelne } from "../smaczkiB/stan";
import { odm } from "../losuj";
import { losFP, odczytFP, osobaFP, stanFP, terminDzis } from "./stan";
import { rozgrywki } from "./rozgrywki";
import { piramidaKlubow } from "./piramidaKlubow";
import { ligaFP, symulujMecz, tabelaFP, walkowerMeczuFP } from "./liga";
import { protokolMeczuFP } from "./skladyFP";
import { PROTESTY, dopuszczenieNaPlaze, juniorMozeGracSeniorow, rozpatrzProtest } from "./przepisyMeczu";
import { mlodziezDnia } from "./mlodziez";
import { NAZWA_DYSC, klauzula, poprosOAneks, poprosOZgode, sekcjaFutsalu, sezonDaty, uprawnienie, zgodyDnia } from "./zgoda";
import { prefHalaPlaza } from "../kontrakty/zapisy";
import { poMeczuRozwoj } from "./rozwoj";
import { kadryFPDnia, naZgrupowaniu } from "./kadry";
import { zwolnienieReprFP } from "./reprezentacje";
import { tekstFP } from "./rozmowy";
import { nagrodySezonuFP, udzialLideraFP } from "./nagrody";
import { kronikaFPDnia } from "./statystykiFP";
import { pucharyDnia } from "./puchar";
import { finalyDnia } from "./finaly";
import { swiatDnia } from "./rejestrSwiata";
import { obsadaFP, sedziowieFP } from "./sedziowie";
import { uprawnionyOd } from "./okna";
import { WYPOZYCZENIA_FP, dopisaniePlazy, koniecWypozyczenia, poTerminieList, wypozyczenieDozwolone } from "./wypozyczeniaFP";
import { meczLigowyKlubuWDniu } from "../kalendarz";
import { naKadrze } from "../generatorReprezentacji/powolaniaApi";
import { profilAgenta } from "../generatorRynku/agenci";
import { KOLEJEK_W_ROKU, rozliczenieAgenta } from "../generatorRynku/agenciFifa";
import { glowna, glownaDnia } from "./glowna";
import { trenerDnia } from "./trener";
import { treningDnia } from "./trening";
import { burzaPrzeklada, pogodaPlazy, temperaturaPlazy, upal } from "./nawierzchnia";
import { artykulFP } from "./prasa";
import { graWOkresiePrzygotowawczym } from "./oboz";
import { kontrolaPoMeczu } from "./antydopingFP";
import { raportTygodniaDnia } from "./raportTygodnia";
import { czyKarieraZawodnika } from "../smaczkiB/stan";
import type { Dyscyplina, LigaFP, MeczFP, OfertaFP, OsobaFP, UdzialFP } from "./typy";
import { spikerHaliPlazy } from "../spiker/hala";
import { zarejestrujSpikeraFP } from "../spiker/osoba";
import { ocenaDyscypliny } from "./kategorieMMP";
import { licencjaLigi, ustawUjemneLicencji } from "./licencja";
export { ocenaDyscypliny } from "./kategorieMMP";

/** P138: zmęczenie w turnieju plażowym (mecze dzień po dniu w zjeździe) — model: kara oceny i kondycji za każdy kolejny dzień. */
export const ZMECZENIE_TURNIEJU = { ocena: 0.2, kondycja: 4 };
/** P142: udział goli z przewrotki / nożyc wśród goli plażowych osoby (model; Przepis 12 plaży chroni takie strzały). */
export const TYPY_GOLI_PLAZA = { przewrotka: 0.2 };
const dniMiedzy = (a: string, b: string) => { const [y1, m1, d1] = a.split("-").map(Number), [y2, m2, d2] = b.split("-").map(Number); return Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 864e5); };
export interface FlagiDniaFP { mecz11?: boolean; mecz11Jutro?: boolean }
const scisly = () => !!(globalThis as { __smaczkiScisle?: boolean }).__smaczkiScisle;

/** Kody rozgrywek dostępne w ofertach dla zawodnika (szczebel z umiejętności i ligi klubu macierzystego). */
function kodOferty(s: StanGry, z: Zawodnik, d: Dyscyplina, lato: boolean, r: ReturnType<typeof losFP>): string {
  const sc = ocenaDyscypliny(z, d); const p = s.kluby[z.klubId!]?.poziom ?? 6;
  if (d === "futsal") {
    if (lato || p <= 2) return "fLato";
    if (sc >= 70 && r.szansa(0.4)) return "fEkstra";
    if (sc >= 60) return r.szansa(0.6) ? "fI" : "fII";
    return sc >= 50 && r.szansa(0.5) ? "fII" : "fZPN";
  }
  if (p <= 2) return "pAmator";
  if (sc >= 66 && r.szansa(0.5)) return "pEkstra";
  return sc >= 54 && r.szansa(0.6) ? "pI" : "pAmator";
}
const TERMINY_OFERT: { m: number; d: number; dysc: Dyscyplina; lato: boolean }[] = [
  { m: 8, d: 12, dysc: "futsal", lato: false }, { m: 9, d: 20, dysc: "futsal", lato: false }, { m: 6, d: 2, dysc: "futsal", lato: true },
  { m: 4, d: 20, dysc: "plaza", lato: true }, { m: 5, d: 15, dysc: "plaza", lato: true }, { m: 7, d: 8, dysc: "plaza", lato: true },
];

/** Nowa propozycja gry w drugiej dyscyplinie (drużyna z ligi regionu albo sekcja futsalu własnego klubu). */
export function nowaOfertaFP(s: StanGry, z: Zawodnik, dysc: Dyscyplina, lato: boolean, r = losFP(s, "oferta", z.id, dzienB(s), dysc)): OfertaFP {
  const o = osobaFP(s, z.id); const dt = dataB(s); const t = { dysc, lato };
  const wlasna = t.dysc === "futsal" && !t.lato && !!z.klubId && sekcjaFutsalu(s, z.klubId);
  const kod = wlasna ? "fZPN" : kodOferty(s, z, t.dysc, t.lato, r);
  const roz = rozgrywki(kod); const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const rok = roz.dysc === "futsal" && roz.format === "liga" ? sezonDaty(dt) : dt.getFullYear();
  const L = ligaFP(s, kod, rok, k?.woj);
  const kand = L.druzyny[r.int(0, L.druzyny.length - 1)];
  const druzyna = wlasna && k ? `${k.nazwa} Futsal` : kand.nazwa;
  const of: OfertaFP = { id: `fp${dzienB(s).toString(36)}${r.int(100, 999)}`, dysc: t.dysc, druzyna, miasto: wlasna && k ? k.miasto : kand.miasto, ligaKod: kod, ligaNazwa: roz.nazwa, poziom: roz.poziom, zwrot: Math.round((roz.poziom <= 1 ? 250 : roz.poziom === 2 ? 150 : 60) * (0.8 + r.f() * 0.5) / 10) * 10 * (glowna(o) === dysc ? 3 : 1), d: dzienB(s), wlasnaSekcja: wlasna || undefined };
  agentOferty(s, z, of, L);
  o.oferty.unshift(of); if (o.oferty.length > 5) o.oferty.length = 5;
  logB(s, osobaB(s, z.id), 31, t.dysc === "futsal" ? "🏟" : "🏖", tekstFP(s, t.dysc === "futsal" ? "oferta_futsal" : "oferta_plaza", `of|${z.id}|${of.id}`, { imie: pelne(z), druzyna, liga: roz.nazwa, zwrot: of.zwrot }), 2);
  return of;
}

/** 2.1.20 (poziom podstawowy, wspólny kod 11 × 11): agent zawodnika przy ofercie hali i plaży — negocjuje zwrot wg charakteru (profilAgenta.chciwosc),
 *  wynagrodzenie wg stawki profilu w limitach regulaminu agentów PZPN (rozliczenieAgenta: 5% / 3%, małoletni bez umowy zawodowej — 0 zł);
 *  podstawa: zwroty za mecze sezonu ligi (liczba terminów). Bez losowań (profil agenta stały z nazwiska). MODEL: zwrot kosztów jako wynagrodzenie klienta. */
function agentOferty(s: StanGry, z: Zawodnik, of: OfertaFP, L: LigaFP) {
  if (!z.agent || of.wlasnaSekcja) return;
  const pa = profilAgenta(z.agent); of.agent = z.agent;
  of.zwrot = Math.round(of.zwrot * pa.chciwosc / 10) * 10;
  of.prowizja = rozliczenieAgenta(pa.prowizja, of.zwrot * Math.max(1, L.terminy.length) / KOLEJEK_W_ROKU, 1, z).kwota;
}
/** 2.1.20: przejście do innej drużyny tej samej dyscypliny — zawodnik z dyscypliną główną (bez klubu 11-osobowego). Łączący grę z 11 × 11
 *  mają w sezonie najwyżej jeden klub drugiej dyscypliny (uchwała PZPN VII/104 art. 4 — uprawnienie() w zgoda.ts). */
const moznaPrzejsc = (s: StanGry, z: Zawodnik, o: OsobaFP, d: Dyscyplina) => !!o.udzial[d] && glowna(o) === d && (!z.klubId || !s.kluby[z.klubId]);
const poziomUdzialu = (u: UdzialFP) => rozgrywki(u.ligaKey.split("|")[0]).poziom;
function przejdz(s: StanGry, z: Zawodnik, o: OsobaFP, of: OfertaFP): string {
  const u = o.udzial[of.dysc]!; const dt = dataB(s); const L = ligaOferty(s, of);
  if (u.wypozyczenie) return "Grasz na wypożyczeniu — przejście dopiero po powrocie do drużyny macierzystej."; // 2.1.22 (d)
  // uprawnienie w nowym klubie tylko w otwartym oknie (H33: FE art. 9.3, PZPN II/25 art. 10 ust. 5–7; plaża — 7 dni przed zjazdem)
  if (uprawnionyOd(L, isoB(dt)) !== isoB(dt)) return "Przejście do innej drużyny tylko w otwartym oknie uprawnień (Extranet).";
  { const dop = dopisaniePlazy(s, z.id, L, of.druzyna, isoB(dt)); if (dop) return dop; } // 2.1.22 (d): plaża — limit dopisanych przed odejściem
  const stara = u.druzyna; zakonczUdzial(s, z.id, of.dysc);
  const w = dolacz(s, z, o, of);
  logB(s, osobaB(s, z.id), 31, "🔁", `${pelne(z)} przechodzi z drużyny ${stara} do ${of.druzyna} (${of.ligaNazwa})${of.agent ? ` — transfer przeprowadził agent ${of.agent}` : ""}.`, 2);
  return w;
}
/** Liga drużyny z oferty (sezon wg daty: futsal ligowy — sezon 1.07–30.06, pozostałe — rok kalendarzowy). */
function ligaOferty(s: StanGry, of: OfertaFP): LigaFP {
  const dt = dataB(s); const roz = rozgrywki(of.ligaKod);
  const rok = roz.dysc === "futsal" && roz.format === "liga" ? sezonDaty(dt) : dt.getFullYear();
  return ligaFP(s, of.ligaKod, rok, undefined, { nazwa: of.druzyna, miasto: of.miasto });
}
/** 2.1.22 (d): oferta przejścia jako wypożyczenie (uprawnienie czasowe, FE art. 9.9) — nowy strumień „wypozyczenieFP”; reguły w wypozyczeniaFP.ts. */
function oznaczWypozyczenie(s: StanGry, z: Zawodnik, o: OsobaFP, of: OfertaFP) {
  if (wypozyczenieDozwolone(s, z, o, of, ligaOferty(s, of), isoB(dataB(s)))) return;
  const r = losFP(s, "wypozyczenieFP", z.id, dzienB(s));
  if (r.szansa(WYPOZYCZENIA_FP.udzialOfert)) of.wypozyczenie = { naRunde: r.szansa(WYPOZYCZENIA_FP.naRunde) };
}
/** 2.1.22 (d): wypożyczenie — uprawnienie czasowe w nowej drużynie przerywa grę w drużynie macierzystej (FE art. 9.9); tylko w oknie. */
function wypozycz(s: StanGry, z: Zawodnik, o: OsobaFP, of: OfertaFP): string {
  const u = o.udzial.futsal; const dzis = isoB(dataB(s)); const L = ligaOferty(s, of);
  const bl = wypozyczenieDozwolone(s, z, o, of, L, dzis); if (bl || !u) return bl ?? "Najpierw drużyna macierzysta w futsalu.";
  const doKiedy = koniecWypozyczenia(L, dzis, !!of.wypozyczenie?.naRunde);
  const macierzysta = { z: u.druzyna, ligaKey: u.ligaKey, ligaNazwa: u.ligaNazwa, zwrot: u.zwrot, do: doKiedy };
  zakonczUdzial(s, z.id, "futsal");
  const w = dolacz(s, z, o, of); const nu = o.udzial.futsal;
  if (!nu || nu.druzyna !== of.druzyna) { o.udzial.futsal = o.historia.shift(); if (o.udzial.futsal) delete o.udzial.futsal.do; return w; } // nie dołączył — gra dalej u siebie
  nu.wypozyczenie = macierzysta;
  logB(s, osobaB(s, z.id), 31, "🔁", `${pelne(z)} odchodzi na wypożyczenie z drużyny ${macierzysta.z} do ${of.druzyna} (${of.ligaNazwa}) — do ${doKiedy}${of.agent ? `, rozmowy prowadził agent ${of.agent}` : ""}.`, 2);
  return `Wypożyczenie do drużyny ${of.druzyna} do ${doKiedy} — potem powrót do drużyny ${macierzysta.z}.`;
}
/** 2.1.22 (d): koniec wypożyczenia — powrót do drużyny macierzystej, jeśli jej rozgrywki trwają (koniec sezonu kończy udział jak zwykle). */
export function powrotZWypozyczenia(s: StanGry, z: Zawodnik, o: OsobaFP) {
  const u = o.udzial.futsal; const w = u?.wypozyczenie; const dzis = isoB(dataB(s)); if (!w || dzis <= w.do) return;
  zakonczUdzial(s, z.id, "futsal");
  const L = stanFP(s).ligi[w.ligaKey]; if (!L || L.terminy[L.terminy.length - 1] < dzis || !L.druzyny.some((d) => d.nazwa === w.z)) return;
  o.udzial.futsal = { dysc: "futsal", druzyna: w.z, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: L.sezon, od: dzienB(s), mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: w.zwrot, zarobek: 0, mvp: 0 };
  logB(s, osobaB(s, z.id), 31, "↩", `${pelne(z)} wraca z wypożyczenia do drużyny ${w.z} (${L.nazwa}).`, 2);
}
function ofertyDnia(s: StanGry, z: Zawodnik, o: OsobaFP) {
  const dt = dataB(s); o.oferty = o.oferty.filter((x) => dzienB(s) - x.d <= 45);
  const t = TERMINY_OFERT.find((x) => (!o.udzial[x.dysc] || moznaPrzejsc(s, z, o, x.dysc)) && terminDzis(o, dt, x.m, x.d, "of"));
  if (!t || (!z.klubId && glowna(o) !== t.dysc) || !juniorMozeGracSeniorow(z.wiek, o.junior?.rodzice === true, o.junior?.lekarz === true).moze || z.wiek > 40 || (o.udzial[t.dysc] && !moznaPrzejsc(s, z, o, t.dysc))) return; // 2.1.19 (H37): bez klubu 11-osobowego — oferty tylko w dyscyplinie głównej
  const r = losFP(s, "oferta", z.id, dzienB(s));
  const poz = (z.klubId ? s.kluby[z.klubId]?.poziom : undefined) ?? 5;
  const szansa = (z.wiek <= 30 ? 0.3 : 0.22) + (poz >= 5 ? 0.15 : poz >= 3 ? 0.05 : -0.1) + (z.umiej >= 50 ? 0.05 : 0); // niższe ligi: halówka i plażówka to codzienność; skala umiejętności zależy od szczebla
  if (!r.szansa(Math.max(0.12, Math.min(0.75, szansa)))) return;
  const of = nowaOfertaFP(s, z, t.dysc, t.lato, r);
  const obecny = o.udzial[t.dysc];
  if (obecny) { // oferta przejścia: inna drużyna; AI przechodzi do wyższej ligi albo za wyraźnie wyższy zwrot (MODEL)
    if (of.druzyna === obecny.druzyna) { o.oferty = o.oferty.filter((x) => x.id !== of.id); return; }
    of.przejscie = obecny.druzyna;
    if (decydujeGracz(s, z.id)) oznaczWypozyczenie(s, z, o, of); // 2.1.22 (d)
    else { const lepsza = of.poziom < poziomUdzialu(obecny) || (of.poziom === poziomUdzialu(obecny) && of.zwrot >= obecny.zwrot * 1.25);
      if (lepsza) { oznaczWypozyczenie(s, z, o, of); if (of.wypozyczenie) wypozycz(s, z, o, of); else przejdz(s, z, o, of); } o.oferty = o.oferty.filter((x) => x.id !== of.id); }
    return;
  }
  if (!decydujeGracz(s, z.id)) {
    const chce = r.szansa(z.wiek <= 24 ? 0.5 : z.wiek >= 33 ? 0.45 : 0.35);
    if (!chce) { o.oferty = o.oferty.filter((x) => x.id !== of.id); return; }
    const u = uprawnienie(s, z, t.dysc, of.druzyna);
    if (!u.moze && u.potrzebnaZgoda) {
      // 2.1.9: zakaz w umowie — zawodnik, któremu zależy na hali i plaży, prosi o aneks (raz na sezon)
      if (klauzula(s, z) === "zakaz") { if (prefHalaPlaza(s, z) >= 0.55) poprosOAneks(s, z.id); }
      else poprosOZgode(s, z.id, t.dysc);
    }
  }
}

function dolacz(s: StanGry, z: Zawodnik, o: OsobaFP, of: OfertaFP) {
  const dt = dataB(s); const roz = rozgrywki(of.ligaKod);
  const rok = roz.dysc === "futsal" && roz.format === "liga" ? sezonDaty(dt) : dt.getFullYear();
  const L = ligaFP(s, of.ligaKod, rok, z.klubId ? s.kluby[z.klubId]?.woj : undefined, { nazwa: of.druzyna, miasto: of.miasto });
  if (L.terminy[L.terminy.length - 1] < isoB(dt)) return "Te rozgrywki już się skończyły.";
  // 2.1.19 (H33): uprawnienie w Extranecie tylko w oknie (FE art. 9.3, PZPN II/25 art. 10 ust. 5–7; plaża — 7 dni przed zjazdem)
  const odKiedy = uprawnionyOd(L, isoB(dt)); if (!odKiedy) return "Okno uprawnień w tym sezonie jest już zamknięte — wniosek możliwy w kolejnym sezonie.";
  const dop = dopisaniePlazy(s, z.id, L, of.druzyna, isoB(dt)); if (dop) return dop; // 2.1.22 (d): plaża — najwyżej 3 dopisanych w sezonie
  const u: UdzialFP = { dysc: of.dysc, druzyna: of.druzyna, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: rok, od: dzienB(s), mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: of.zwrot, zarobek: 0, mvp: 0 };
  if (odKiedy > isoB(dt)) u.uprawnionyOd = odKiedy;
  if (poTerminieList(L, isoB(dt))) u.dopisany = true;
  if (of.dysc === "plaza") u.nnw = true; // P132: drużyna zgłasza zawodnika z ubezpieczeniem NNW (PZPN II/29 art. 14 ust. 3; MODEL — polisa przy zgłoszeniu)
  o.udzial[of.dysc] = u; const sez = sezonDaty(dt);
  (o.kluby[sez] ??= []).push(`${of.dysc}:${of.druzyna}`);
  o.oferty = o.oferty.filter((x) => x.dysc !== of.dysc);
  logB(s, osobaB(s, z.id), 31, "🤝", tekstFP(s, "dolacza", `dol|${z.id}|${L.key}`, { imie: pelne(z), druzyna: of.druzyna, liga: L.nazwa, miasto: of.miasto }), 2);
  return `Dołączasz do drużyny ${of.druzyna} (${L.nazwa})${u.uprawnionyOd ? ` — uprawnienie w Extranecie od ${u.uprawnionyOd} (okno)` : ""}.`;
}
/** Przyjęcie oferty (gracz). Bez prawa gry — wniosek o zgodę albo powód odmowy. */
export function przyjmijOferteFP(s: StanGry, zid: string, id: string): string {
  const z = s.zawodnicy[zid]; const o = osobaFP(s, zid); const of = o.oferty.find((x) => x.id === id);
  if (!z || !of) return "Oferta nieaktualna.";
  if (o.udzial[of.dysc]) return moznaPrzejsc(s, z, o, of.dysc) && o.udzial[of.dysc]!.druzyna !== of.druzyna ? (of.wypozyczenie ? wypozycz(s, z, o, of) : przejdz(s, z, o, of)) : "Grasz już w tej dyscyplinie.";
  const u = uprawnienie(s, z, of.dysc, of.druzyna);
  if (!u.moze) return u.potrzebnaZgoda && !u.powod.startsWith("umowa zakazuje") ? poprosOZgode(s, zid, of.dysc) : u.powod;
  return dolacz(s, z, o, of);
}
export function odrzucOferteFP(s: StanGry, zid: string, id: string): string { const o = osobaFP(s, zid); o.oferty = o.oferty.filter((x) => x.id !== id); return "Oferta odrzucona."; }
/** Zakończenie gry w drużynie (po sezonie albo na życzenie). */
export function zakonczUdzial(s: StanGry, zid: string, dysc: Dyscyplina, miejsce?: number): string {
  const o = osobaFP(s, zid); const u = o.udzial[dysc]; if (!u) return "Nie grasz w tej dyscyplinie.";
  u.do = dzienB(s); if (miejsce) u.miejsce = miejsce;
  o.historia.unshift(u); if (o.historia.length > 20) o.historia.length = 20; delete o.udzial[dysc];
  return `Koniec gry w drużynie ${u.druzyna}.`;
}

function graOsoby(s: StanGry, z: Zawodnik, o: OsobaFP, u: UdzialFP, L: LigaFP, kol: number, mecz: MeczFP, idx: number, flagi: FlagiDniaFP) {
  const r = losFP(s, "graFP", z.id, L.key, kol);
  const nasz = mecz.a === idx ? mecz.ga : mecz.gb, ich = mecz.a === idx ? mecz.gb : mecz.ga;
  const rywal = L.druzyny[mecz.a === idx ? mecz.b : mecz.a].nazwa;
  const minuty = L.dysc === "futsal" ? r.int(14, 34) : r.int(18, 36);
  const lam = ({ N: 0.85, P: 0.5, O: 0.22, BR: 0.02 } as Record<string, number>)[z.poz] ?? 0.4;
  let g = 0; for (let i = 0; i < nasz; i++) if (r.szansa(Math.min(0.6, lam / 3 * (L.dysc === "plaza" ? 1.2 : 1) * (minuty / 30)))) g++;
  const a = Math.min(nasz - g, r.szansa(0.3) ? 1 : 0);
  // 2.1.19 (P138): turniej plażowy — kolejne mecze zjazdu dzień po dniu (bez pełnej regeneracji): zmęczenie rośnie, forma spada (model)
  const seria = L.dysc === "plaza" && u.seria && dniMiedzy(u.seria.data, L.terminy[kol]) <= 1 ? u.seria.n + 1 : 0; if (L.dysc === "plaza") u.seria = { data: L.terminy[kol], n: seria };
  u.ostatni = { kol, a: mecz.a, b: mecz.b, gole: g }; // 2.1.19 (H46)
  if (L.dysc === "plaza" && g) { const rp = losFP(s, "golePlazaFP", z.id, L.key, kol); let p = 0; for (let i = 0; i < g; i++) if (rp.szansa(TYPY_GOLI_PLAZA.przewrotka)) p++; u.przewrotki = (u.przewrotki ?? 0) + p; } // P142
  // P130 (sesja 3): futsal — część goli osoby z rzutów z 10 m (gole drużyny z 10 m: MeczFP.z10mG[j] — po faulach rywala, j = indeks faulującego).
  // MODEL GRY: każdy gol osoby jest golem z 10 m z prawdopodobieństwem równym udziałowi takich goli w golach drużyny (najwyżej tyle, ile
  // drużyna strzeliła z 10 m); nowy los „gole10mFP” — pozostałe losowania meczu i osoby bez zmian.
  if (L.dysc === "futsal" && g && nasz) { const zd = mecz.z10mG?.[mecz.a === idx ? 1 : 0] ?? 0;
    if (zd > 0) { const r10 = losFP(s, "gole10mFP", z.id, L.key, kol); let p = 0; for (let i = 0; i < g && p < zd; i++) if (r10.szansa(Math.min(1, zd / nasz))) p++; if (p) u.z10m = (u.z10m ?? 0) + p; } }
  u.mecze++; u.gole += g; u.asysty += Math.max(0, a); u.minuty += minuty; u.zarobek += u.zwrot;
  const ocena = Math.max(4, Math.min(10, Math.round((6 + (nasz - ich) * 0.3 + g * 0.8 + a * 0.4 + r.f() * 1.2 - 0.6 - ZMECZENIE_TURNIEJU.ocena * seria) * 10) / 10));
  u.oceny += ocena; if (ocena >= 8.5) u.mvp++;
  let zolta = false, czerwona = false; // 2.1.27 (P148): kartki osoby w dzienniku (raport tygodnia) — te same losowania, ta sama kolejność
  if (r.szansa(0.09)) { zolta = true; u.zolte++; if (L.dysc === "plaza" ? u.zolte === 2 || u.zolte >= 4 : u.zolte % 3 === 0) u.pauza = 1; }
  if (r.szansa(0.012)) { czerwona = true; u.czerwone++; u.pauza = (u.pauza ?? 0) + 1; }
  o.rating[L.dysc] = Math.round((o.rating[L.dysc] ? o.rating[L.dysc] * 0.8 : 50) + ocena * 10 * 0.2 * (1 - (L.poziom - 1) * 0.05));
  const pf = s.kontrakty?.portfele?.[z.id]; if (pf) pf.saldo += u.zwrot;
  const kn = mecz.karne ? (mecz.a === idx ? mecz.karne : [mecz.karne[1], mecz.karne[0]]) : null; // P136: plaża — dogrywka / karne
  const wynik = `${nasz}:${ich}${mecz.roz === "dogr" ? " po dogrywce" : kn ? `, karne ${kn[0]}:${kn[1]}` : ""}`;
  const gole_t = g ? odm(g, "gol", "gole", "goli") : "bez gola";
  logB(s, osobaB(s, z.id), 31, L.dysc === "futsal" ? "🥅" : "🏖", tekstFP(s, L.dysc === "plaza" && r.szansa(0.5) ? "mecz_plaza" : "mecz", `m|${z.id}|${L.key}|${kol}`, { imie: pelne(z), druzyna: u.druzyna, rywal, wynik, gole_t, ocena: String(ocena).replace(".", ","), minuty, liga: L.nazwa, dysc_m: L.dysc === "futsal" ? "Futsal" : "Plaża" }), g >= 2 ? 2 : 1);
  if (zolta || czerwona) logB(s, osobaB(s, z.id), 31, czerwona ? "🟥" : "🟨", `${czerwona ? "Czerwona" : "Żółta"} kartka w meczu z drużyną ${rywal} (${L.nazwa})${u.pauza ? ` — pauza: ${u.pauza} ${u.pauza === 1 ? "mecz" : "mecze"}` : ""}.`, 1); // P148
  const temp = L.dysc === "plaza" ? temperaturaPlazy(s, L.terminy[kol]) : undefined; // 2.1.19 (H43)
  if (temp !== undefined && upal(temp)) logB(s, osobaB(s, z.id), 31, "🌡", `Upał na plaży (${temp} °C) — ${pelne(z)} kończy mecz wyraźnie bardziej zmęczony.`, 1);
  if (seria) z.kondycja = Math.max(0, (z.kondycja ?? 100) - ZMECZENIE_TURNIEJU.kondycja * seria);
  { const sp = spikerHaliPlazy(L.dysc, mecz, idx); if (sp) logB(s, osobaB(s, z.id), 31, "📢", sp, 1); } // 2.1.18 S8: spiker w hali i na plaży (streszczenie)
  poMeczuRozwoj(s, z, o, L.dysc, minuty, sezonDaty(dataB(s)), !!flagi.mecz11Jutro && z.klubId === s.mojKlub, temp);
  kontrolaPoMeczu(s, z, o, L, kol); // P147: kontrola antydopingowa (wspólne zasady z piłką 11-osobową, osobny los)
}

/** 2.1.25 (przepisyMeczu podłączone): protokoły obu drużyn (skladyFP.protokolMeczuFP — P122, P124, P140) przy meczu ligi hali i plaży.
 *  • Drużyna bez protokołu (mniej niż 3 zawodników) nie może rozpocząć meczu — walkower 0:5 bez gry: futsal P123 (Regulamin FE art. 5.6.1,
 *    PZPN II/25 art. 19 i art. 9 ust. 4 — kara 5000 / 2000 zł), plaża P143 (PZPN II/29 art. 7, art. 12 ust. 1 — 1000 zł); obie — walkower
 *    obustronny (FE art. 5.7).
 *  • Protokół z błędem, którego asystent nie usunął (np. plaża: mniej niż 3 Polaków na boisku — II/29 art. 6 ust. 7, „jak gra
 *    nieuprawnionego”): mecz się odbywa, rywal składa protest — P127, rozpatrzProtest (FE art. 16, II/25 art. 20: 48 h; II/29 art. 16: 2 h;
 *    kaucja 500 zł). MODEL: godzina złożenia i kaucja z NOWEGO strumienia losFP „protestFP” (losowany tylko przy naruszeniu); uwzględniony —
 *    walkower (futsal: art. 5.8 — korzystniejszy wynik z boiska zostaje), mecz z boiska w `wo.boisko`.
 *  Zwykły mecz (protokoły bez błędów) — ten sam obiekt wyniku `m`, bez losowania. */
export function przepisyMeczuLigi(s: StanGry, L: LigaFP, k: number, a: number, b: number, m: MeczFP): MeczFP {
  const P = [protokolMeczuFP(s, L, a), protokolMeczuFP(s, L, b)];
  if (P[0].brak || P[1].brak) return walkowerMeczuFP(L, k, a, b, P[0].brak && P[1].brak ? 2 : P[0].brak ? 0 : 1, L.dysc === "futsal" ? "mniejNiz3" : "niestawienie");
  if (!P[0].bledy.length && !P[1].bledy.length) return m;
  const r = losFP(s, "protestFP", L.key, k, a, b); const winne: (0 | 1)[] = []; let protest: NonNullable<MeczFP["wo"]>["protest"];
  for (const j of [0, 1] as const) { if (!P[j].bledy.length) continue;
    const godzin = L.dysc === "futsal" ? r.int(1, 60) : r.int(0, 3); const w = rozpatrzProtest({ dysc: L.dysc, godzinPoMeczu: godzin, kaucja: r.szansa(0.95), zasadny: true });
    if (w.uwzgledniony) { winne.push(j); protest = { godzin, kaucjaZwrot: w.kaucjaZwrot, odwolanie: w.odwolanie }; } }
  if (!winne.length) return m;
  const winna = winne.length === 2 ? 2 : winne[0]; const polacy = P[winne[0]].bledy.some((x) => /Polaków/.test(x));
  const wo = walkowerMeczuFP(L, k, a, b, winna, L.dysc === "plaza" && polacy ? "mniej-niz-3-polakow" : "nieuprawniony", m);
  return { ...wo, wo: { ...wo.wo!, protest } };
}
/** Wpis w dzienniku osoby o walkowerze (bez źródeł — te są w README). */
function tekstWalkowera(L: LigaFP, m: MeczFP): string {
  const w = m.wo!; const A = L.druzyny[m.a].nazwa, B = L.druzyny[m.b].nazwa; const winna = w.winna === 2 ? "obie drużyny" : w.winna === 0 ? A : B;
  const powod = w.powod === "mniej-niz-3-polakow" ? "na boisku było mniej niż trzech Polaków" : w.powod === "nieuprawniony" ? "w protokole był zawodnik nieuprawniony" : "drużyna nie skompletowała protokołu (mniej niż trzech zawodników)";
  const pr = w.protest ? ` Rywal złożył protest${L.dysc === "plaza" ? ` w Komisji Technicznej po ${w.protest.godzin} h` : ` po ${w.protest.godzin} h`} z kaucją ${PROTESTY[L.dysc].kaucja} zł (zwrócona)${w.protest.odwolanie ? "; od decyzji przysługuje odwołanie w 3 dni" : " — decyzja ostateczna"}.` : "";
  return `${A} — ${B}: walkower ${m.ga}:${m.gb}${w.winna === 2 ? " (obustronny, bez punktów)" : ""} — ${winna}: ${powod}${w.kara ? `, kara ${w.kara} zł` : ""}.${w.boisko ? ` Na boisku było ${w.boisko.ga}:${w.boisko.gb}.` : ""}${pr}`;
}

function rozegrajLigi(s: StanGry, osoby: { z: Zawodnik; o: OsobaFP }[], flagi: FlagiDniaFP) {
  const zagrali = new Map<string, string>(); // 2.1.19 (H43): zid|data → dyscyplina (kalendarz bez kolizji: jeden mecz dziennie)
  const st = stanFP(s); const dzis = isoB(dataB(s)); const wczoraj = (() => { const d = dataB(s); d.setDate(d.getDate() - 1); return isoB(d); })();
  const aktywne = new Set(osoby.flatMap(({ o }) => Object.values(o.udzial).map((u) => u!.ligaKey)));
  // 2.1.23 (rejestr spikerów FP): stary zapis — spikerzy obiektów, którzy już występowali (mecz u siebie w zapisanych ligach), dostają profil
  // w rejestrze spikerów z dotychczasowym imieniem i głosem (raz; potem każdy nowy spiker rodzi się przy pierwszym meczu u siebie, niżej)
  try { const sp = (s as StanGry & { spikerzy?: { profile: Record<string, unknown>; fpDopisane?: true } }).spikerzy;
    if (!sp?.fpDopisane) { for (const key of Object.keys(st.ligi).sort()) { const L = st.ligi[key]; L.wyniki.forEach((w, k) => { if (w) for (const [a] of L.terminarz[k]) { const d = L.druzyny[a]; if (d) zarejestrujSpikeraFP(s, `${L.dysc}|${d.nazwa}`, { dopisz: true }); } }); }
      ((s as StanGry & { spikerzy?: { profile: Record<string, unknown>; fpDopisane?: true } }).spikerzy ??= { profile: {} }).fpDopisane = true; }
  } catch (e) { if (scisly()) throw e; }
  for (const key of [...aktywne].sort()) {
    const L = st.ligi[key]; if (!L) continue;
    if (L.ujemne === undefined) ustawUjemneLicencji(s, L); // 2.1.26 (H29): stary zapis — sankcja licencyjna w tabeli przed rozliczeniem
    const gracze = osoby.flatMap(({ z, o }) => { const u = o.udzial[L.dysc]; return u && u.ligaKey === key ? [{ z, o, u, idx: L.druzyny.findIndex((d) => d.nazwa === u.druzyna) }] : []; });
    // P134 (sesja 3): decyzja licencyjna drużyny osoby (licencja.ts — PZPN V/85: kara 100–5000 zł albo 1–5 pkt ujemnych w tabeli, L.ujemne)
    // wpisana raz do dziennika (u.licencjaWpis); licencja przyznana bez sankcji — bez wpisu. Ten sam los „licencjaFP” (czysty odczyt).
    if (L.kod === "fEkstra" || L.kod === "fI") for (const g of gracze) { if (g.u.licencjaWpis) continue; const lic = licencjaLigi(s, L, g.u.druzyna);
      if (!lic || lic.decyzja === "przyznana") continue; g.u.licencjaWpis = true;
      logB(s, osobaB(s, g.z.id), 31, "📋", `Komisja ds. Licencji Klubowych PZPN: ${g.u.druzyna} — ${lic.decyzja === "z nadzorem" ? "licencja z nadzorem" : "odmowa licencji, odwołanie uwzględnione"}${lic.sankcja ? `, sankcja: ${lic.sankcja}${/pkt/.test(lic.sankcja) ? " (odjęte w tabeli)" : ""}` : ""}. Niespełnione kryteria: ${lic.niespelnione.join(", ")}.`, 2); }
    for (let k = 0; k < L.terminarz.length; k++) {
      if (L.wyniki[k] || L.terminy[k] > dzis) continue;
      // P139 (sesja 3): burza na plaży (nawierzchnia.pogodaPlazy — ta sama co w relacji i scenie 3D) z przerwą ponad próg — kolejka przełożona
      if (L.dysc === "plaza" && !L.przelozone?.[k]) { const pg = pogodaPlazy(s, L.terminy[k]); if (burzaPrzeklada(pg)) {
        const T = L.terminy[k], jutro = (() => { const [y, m, d] = T.split("-").map(Number); return isoB(new Date(y, m - 1, d + 1)); })();
        const pozniej = L.terminy.filter((t, j) => j > k && t > T); const nowa = pozniej.includes(jutro) ? jutro : pozniej.length ? pozniej.reduce((x, y) => (y < x ? y : x)) : jutro;
        (L.przelozone ??= {})[k] = { z: T, przerwa: pg.przerwaMin }; L.terminy[k] = nowa;
        for (const g of gracze) if (L.terminarz[k].some(([a, b]) => g.idx === a || g.idx === b) && T >= wczoraj) logB(s, osobaB(s, g.z.id), 31, "⛈", `Burza nad plażą — sędziowie przerywają mecze zjazdu na ${pg.przerwaMin} minut i nie wznawiają gry. Mecz drużyny ${g.u.druzyna} przełożony na ${nowa}.`, 1);
        continue; } }
      const wynikiK = L.terminarz[k].map(([a, b]) => {
        const grajacy = gracze.filter((g) => (g.idx === a || g.idx === b) && L.terminy[k] >= wczoraj);
        const ok = grajacy.filter((g) => {
          const up = uprawnienie(s, g.z, L.dysc, g.u.druzyna);
          if (g.u.uprawnionyOd && L.terminy[k] < g.u.uprawnionyOd) return false; // 2.1.19 (H33): jeszcze bez uprawnienia (okno)
          const kz = `${g.z.id}|${L.terminy[k]}`; if (zagrali.has(kz) && zagrali.get(kz) !== L.key) { g.u.opuszczone++; logB(s, osobaB(s, g.z.id), 31, "📅", tekstFP(s, "kolizja", `kolfp|${g.z.id}|${L.key}|${k}`, { imie: pelne(g.z), druzyna: g.u.druzyna, dysc: NAZWA_DYSC[L.dysc] }), 1); return false; }
          if (!up.moze || g.z.uraz || (g.z.kontuzja ?? 0) > 0 || (g.z.kondycja ?? 100) < 35) { g.u.opuszczone++; return false; } // 2.1.20: także uraz 11 × 11 zapisany jeszcze w kolejkach (z.kontuzja przed synchronizacją urazów)
          // P132: plaża — bez ważnego dokumentu tożsamości i NNW zawodnik nie zostaje dopuszczony do turnieju (PZPN II/29 art. 6 ust. 6).
          // MODEL: dokument ma każdy zawodnik; NNW — z udziału (u.nnw; brak w starym zapisie = ubezpieczony przy zgłoszeniu).
          if (L.dysc === "plaza") { const nw = dopuszczenieNaPlaze(true, g.u.nnw !== false); if (!nw.ok) { g.u.opuszczone++; logB(s, osobaB(s, g.z.id), 31, "🛡", `${pelne(g.z)} nie zostaje dopuszczony do meczu drużyny ${g.u.druzyna}: ${nw.powod}.`, 1); return false; } }
          { const ob = graWOkresiePrzygotowawczym(s, g.z, g.o, L.terminy[k]); if (!ob.moze) { g.u.opuszczone++; logB(s, osobaB(s, g.z.id), 31, "⛺", `${pelne(g.z)} opuszcza mecz drużyny ${g.u.druzyna}: ${ob.powod}.`, 1); return false; } } // 2.1.19 (P144)
          if ((g.u.pauza ?? 0) > 0) { g.u.pauza!--; g.u.opuszczone++; return false; }
          // 2.1.20: powołanie do reprezentacji 11 × 11 w dniu meczu (wspólne API klubów: generatorReprezentacji.naKadrze) — mecz hali opuszcza
          if (naKadrze(s, g.z.id, L.terminy[k])) { g.u.opuszczone++; logB(s, osobaB(s, g.z.id), 31, "🇵🇱", `${pelne(g.z)} opuszcza mecz drużyny ${g.u.druzyna} — zgrupowanie reprezentacji Polski.`, 1); return false; }
          if (naZgrupowaniu(g.o, L.terminy[k])) { g.u.opuszczone++; logB(s, osobaB(s, g.z.id), 31, "🇵🇱", `${pelne(g.z)} opuszcza mecz drużyny ${g.u.druzyna} — zgrupowanie reprezentacji w oknie FIFA.`, 1); return false; } // 2.1.20: FIFA Futsal IMC 2025–2028
          { const rz = zwolnienieReprFP(s, g.z.id, L.terminy[k]); if (rz) { g.u.opuszczone++; logB(s, osobaB(s, g.z.id), 31, "🇵🇱", `${pelne(g.z)} opuszcza mecz drużyny ${g.u.druzyna} — mecze reprezentacji Polski (${rz}).`, 1); return false; } } // 2.1.23 (a): FIFA Futsal IMC — mecze turniejów reprezentacji
          // 2.1.20 (VII/104 — łączenie dyscyplin): mecz ligowy 11 × 11 tego samego dnia ma pierwszeństwo — klub gracza z planu tygodnia,
          // pozostali (kluby AI) z kalendarza ich szczebla (kalendarz.meczLigowyKlubuWDniu); wcześniej kolizja tylko u zawodników klubu gracza
          if (g.z.klubId === s.mojKlub ? flagi.mecz11 : !!g.z.klubId && meczLigowyKlubuWDniu(s, g.z.klubId, L.terminy[k])) {
            g.u.opuszczone++;
            logB(s, osobaB(s, g.z.id), 31, "📅", tekstFP(s, "kolizja", `kol|${g.z.id}|${L.key}|${k}`, { imie: pelne(g.z), druzyna: g.u.druzyna, dysc: NAZWA_DYSC[L.dysc] }), 1);
            return false;
          }
          return true;
        });
        const bon = (i: number) => ok.filter((g) => g.idx === i).reduce((x, g) => x + Math.max(0, (g.z.umiej ?? 50) - 45) / 6, 0);
        // sesja 6: taktyka drużyny hali/plaży (taktykaFP — asystent = 0, wybór ręczny gorzej dopasowany = minus)
        const tak = (i: number, r: number) => efektTaktykiFP(taktykaFP(s, L.dysc, L.druzyny[i].nazwa), L.dysc, L.druzyny[i].sila - L.druzyny[r].sila);
        const m0 = symulujMecz(s, L, k, a, b, bon(a) + tak(a, b), bon(b) + tak(b, a));
        // 2.1.25 (P123, P124, P127, P143): protokoły obu drużyn — walkower albo protest tylko przy naruszeniu przepisu (zwykły mecz: m = m0)
        const m = przepisyMeczuLigi(s, L, k, a, b, m0);
        if (m !== m0) for (const g of grajacy) logB(s, osobaB(s, g.z.id), 31, "⚖️", tekstWalkowera(L, m), 2);
        if (!m.wo || m.wo.boisko) for (const g of ok) { zagrali.set(`${g.z.id}|${L.terminy[k]}`, L.key); graOsoby(s, g.z, g.o, g.u, L, k, m0, g.idx, flagi); } // walkower po proteście: statystyki z meczu na boisku
        // 2.1.26 (P122, P140): protokół meczu osoby gry — skład z dnia meczu (ten sam protokolMeczuFP co przepisy meczu; bez losowania)
        // i gole osób gry z graOsoby; pola opcjonalne, tylko przy rozegranym meczu z osobą gry
        if (ok.length && (!m.wo || m.wo.boisko)) {
          try { m.sklady = [a, b].map((i) => { const p = protokolMeczuFP(s, L, i); return [[...p.piatka], [...p.lawka]]; }) as NonNullable<MeczFP["sklady"]>; } catch { /* bez składu — protokół orientacyjny */ }
          for (const g of ok) if (g.u.ostatni?.kol === k && g.u.ostatni.gole > 0) (m.goleOsob ??= {})[g.z.id] = g.u.ostatni.gole;
        }
        return m;
      });
      L.wyniki[k] = wynikiK;
      // 2.1.23 (rejestr spikerów FP): narodziny spikera obiektu przy pierwszym meczu drużyny u siebie (bez losowania — hasz jak 11 × 11)
      try { for (const [a] of L.terminarz[k]) { const d = L.druzyny[a]; if (d) zarejestrujSpikeraFP(s, `${L.dysc}|${d.nazwa}`); } } catch (e) { if (scisly()) throw e; }
      // 2.1.19 (H27): obsada sędziowska meczów kolejki — licznik meczów sędziów (osobny los „sedziowieFP”, wyniki bez zmian)
      try { const S = sedziowieFP(s, L.sezon); for (const [a, b] of L.terminarz[k]) { const ob = obsadaFP(s, L, k, a, b); for (const x of [...S.futsal, ...S.plaza]) if (`${x.imie} ${x.nazwisko}` === ob.sedzia || `${x.imie} ${x.nazwisko}` === ob.drugi) { x.mecze++; if (L.kod === "fEkstra") x.meczeE++; } } } catch (e) { if (scisly()) throw e; }
    }
    if (L.wyniki.every(Boolean)) {
      const tab = tabelaFP(L);
      for (const g of gracze) {
        const miejsce = tab.findIndex((w) => w.i === g.idx) + 1;
        L.final ??= { opis: L.dysc === "plaza" && L.kod === "pEkstra" ? "najlepsza ósemka gra w finale mistrzostw Polski" : L.kod === "fEkstra" ? "najlepsza ósemka gra play-off o mistrzostwo Polski" : "koniec rozgrywek", miejsca: tab.slice(0, 3).map((w) => w.nazwa) };
        logB(s, osobaB(s, g.z.id), 31, miejsce === 1 ? "🏆" : "📊", tekstFP(s, "koniec", `kon|${g.z.id}|${L.key}`, { imie: pelne(g.z), druzyna: g.u.druzyna, miejsce, liga: L.nazwa, mecze_t: odm(g.u.mecze, "mecz", "mecze", "meczów"), gole_t: odm(g.u.gole, "gol", "gole", "goli") }), miejsce <= 3 ? 3 : 2);
        const sezonTxt = `${L.dysc === "futsal" && rozgrywki(L.kod).format === "liga" ? `${L.sezon}/${String(L.sezon + 1).slice(2)}` : L.sezon}`;
        // 2.1.18: miejsca 1–8 Futsal Ekstraklasy i Ekstraklasy plażowej — miejsce końcowe da play-off / turniej finałowy MP (finaly.ts)
        if (!((L.kod === "fEkstra" || L.kod === "pEkstra") && miejsce <= 8)) {
          g.o.turnieje.unshift({ d: dzienB(s), nazwa: `${L.nazwa} ${sezonTxt}`, miejsce, dysc: L.dysc });
          if (g.o.turnieje.length > 20) g.o.turnieje.length = 20;
        }
        // 2.1.15: nagrody indywidualne po sezonie (te same w obu trybach)
        const nag = nagrodySezonuFP(L, g.u, dzienB(s), sezonTxt, udzialLideraFP(s, L), g.z.poz === "BR");
        if (nag.length) {
          g.o.nagrody = [...nag, ...(g.o.nagrody ?? [])].slice(0, 30);
          for (const x of nag) logB(s, osobaB(s, g.z.id), 31, "🏅", tekstFP(s, "nagroda", `nag|${g.z.id}|${L.key}|${x.nazwa}`, { imie: pelne(g.z), nagroda: x.nazwa, liga: `${L.nazwa} ${sezonTxt}`, wart: x.wart ?? "" }), 3);
        }
        if (miejsce <= 3 || nag.length) artykulFP(s, g.z, g.o, `kon|${L.key}`, miejsce === 1 ? `${g.u.druzyna} wygrywa ${L.nazwa}` : nag.length ? `${pelne(g.z)}: ${nag[0].nazwa}` : `${g.u.druzyna} na podium`, `${L.nazwa} ${sezonTxt}: ${miejsce}. miejsce, ${g.u.gole} goli ${pelne(g.z)}.`); // 2.1.19 (H45)
        zakonczUdzial(s, g.z.id, L.dysc, miejsce);
      }
    }
  }
  // sprzątanie: ligi bez graczy starsze niż 2 lata (zapis gry)
  const rokTeraz = dataB(s).getFullYear();
  // 2.2.0 (FP1): przed usunięciem starych tabel piramida klubów dochodzi do bieżącego sezonu (awanse z prawdziwych wyników)
  if (Object.keys(st.ligi).length) { piramidaKlubow(s, "futsal", sezonDaty(dataB(s))); piramidaKlubow(s, "plaza", rokTeraz); }
  for (const [k, L] of Object.entries(st.ligi)) if (L.sezon < rokTeraz - 1 && !aktywne.has(k)) delete st.ligi[k];
}

export function futsalPlazaDnia(s: StanGry, flagi: FlagiDniaFP = {}): void {
  const ids = osobyB(s); if (!ids.length) return;
  const dzis = isoB(dataB(s)); const st0 = odczytFP(s);
  if (st0?.ostatniDzien === dzis) return; // data stoi (koniec sezonu) — bez powtórek
  if (st0) st0.ostatniDzien = dzis;
  const osoby: { z: Zawodnik; o: OsobaFP }[] = [];
  for (const id of ids) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const o = osobaFP(s, id); osoby.push({ z, o });
    try {
      glownaDnia(s, z, o, ocenaDyscypliny(z, "futsal")); // 2.1.19 (H37)
      zgodyDnia(s, z);
      powrotZWypozyczenia(s, z, o); // 2.1.22 (d)
      ofertyDnia(s, z, o);
      // AI: oferta czeka na zgodę — dołącza, gdy prawo gry już jest
      if (!decydujeGracz(s, z.id)) for (const of of [...o.oferty]) if (!o.udzial[of.dysc] && uprawnienie(s, z, of.dysc, of.druzyna).moze) dolacz(s, z, o, of);
      kadryFPDnia(s, z, o);
      for (const d of ["futsal", "plaza"] as const) treningDnia(s, z, o, d, !!flagi.mecz11Jutro && z.klubId === s.mojKlub); // 2.1.19 (H41)
      raportTygodniaDnia(s, z, o); // 2.1.19 (P148)
    } catch (e) { if (scisly()) throw e; }
  }
  // 2.1.19 (H38): kursy trenerskie UEFA Futsal — menedżer (klucz „menedzer”, praca: klub z sekcją futsalu) i postać zawodnika (jego id)
  try {
    const kz = czyKarieraZawodnika(s); const kto = kz ? ids.find((id) => decydujeGracz(s, id)) : "menedzer";
    const t = kto ? trenerDnia(s, kto, !kz && !!s.mojKlub && sekcjaFutsalu(s, s.mojKlub)) : undefined; if (t && kz && kto) logB(s, osobaB(s, kto), 31, "🎓", t, 3);
  } catch (e) { if (scisly()) throw e; }
  const st1 = odczytFP(s); if (!st1) return; st1.ostatniDzien = dzis;
  try { rozegrajLigi(s, osoby, flagi); } catch (e) { if (scisly()) throw e; }
  try { pucharyDnia(s, osoby); } catch (e) { if (scisly()) throw e; } // 2.1.17: Puchar Polski w futsalu i w piłce plażowej (w tle)
  try { finalyDnia(s, osoby); } catch (e) { if (scisly()) throw e; }
  try { mlodziezDnia(s, osoby); } catch (e) { if (scisly()) throw e; } // 2.1.18: CLJ U-19 i MMP w futsalu (w tle) // 2.1.18: play-off, Superpuchar, MP plażowe, awanse/spadki/baraże (w tle)
  try { swiatDnia(s, osoby); } catch (e) { if (scisly()) throw e; } // 2.1.19 (sesja 3): turnieje zimowe, kobiety, puchary europejskie, reprezentacje (w tle)
  try { kronikaFPDnia(s); } catch (e) { if (scisly()) throw e; } // 2.1.23 (c): historia mistrzów i strzelców (bez losowania)
}
