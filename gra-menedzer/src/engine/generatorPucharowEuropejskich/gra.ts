// Integracja generatora pucharów europejskich ze światem gry (StanGry): sezon s.uefa, historia s.uefaHist, polskie drużyny
// z tabeli Ekstraklasy i zdobywca STS PP (generatorPucharow), licencja UEFA, mecze klubu gracza silnikiem meczu (zagrajMecz
// / mecz na żywo), osobne kartki UEFA, zgłoszenia A/B, sędziowie z list UEFA (generatorSedziow), stadion i kategoria UEFA,
// pirotechnika, premie do kasy klubu gracza, prasa/konferencja/archiwum, widok s.europa dla starego UI.
// Moduł ładowany LENIWIE przez most.ts (import()).
import type { Europa, EuroRywal, Klub, StanGry, Wynik } from "../types";
import { dateKolejki, dzienMeczuTygodnia, kalendarzSzczebla, rokJesieni } from "../kalendarz";
import { generujStadion, nadajNumery, noweId, nowyZawodnik, silaKlubu } from "../swiat";
import { autoSklad, meczZeScenariusza, zagrajMecz } from "../mecz";
import { generujAtrybuty, overall } from "../atrybuty";
import { dnaOsoby, zapewnijDna } from "../dna";
import { poMeczu } from "../zywySwiat";
import { generujKonferencje, wpiszMeczTrenera } from "../sezon";
import { znajdzStadionZastepczy } from "../licencjaKlubu";
import { narodowoscKraju } from "../../data/narodowosci";
import { obsadaUefa, wczytajSedziowUefa } from "../generatorSedziow/uefa";
import { zdobywcaPP } from "../generatorPucharow/kraj";
import { tabelePoprzednie } from "../generatorPucharow/centralny";
import { ziarnoPucharow } from "../generatorPucharow/model";
import type { HistoriaUefa, MeczU, Rozg, SezonUefa } from "./typy";
import { ETAPY_ELIM } from "./typy";
import { m20MeczUefaTla, zRozgrywkamiUefa } from "../mlodziezowiec20";
import { dodajDni, hasz, iso, poisson, rng } from "./los";
import { NAZWA_R, nazwaEtapu } from "./dostep";
import { obsadaSezonu, klubPoId, type PolskiKandydat } from "./obsada";
import { doszedl, lambdy, przetworzDo, utworzSezon, ROZG, rywaleLP, tabelaLP, tekstWyniku, wspSezonuKraju, wynikPary, type Kontekst, type Silnik, type WynikU, type ZawodnikSkladu } from "./symulacja";
import { ALIASY_DANYCH } from "../../data/kluby-europejskie";
import { kadraZastepcza, puleZKadr, type Pule } from "./skladyZastepcze";
import { kadryBezPowtorzen, klubTwarzyUefa, nazwyKlubuUefa, wypozyczonyZUefa } from "../klubyUefa/przynaleznosc";
import { karieraEuroDoGry, pozSzczEuro, wybierzZgloszenieEuro, zarejestrujStrojeEuro } from "../klubyEuropejskieRealne/gosc";
import { idOsobyEuro } from "../klubyEuropejskieRealne";
import { odeszliZKlubowUefa } from "../klubyUefa/rynek";
let puleKadr: Pule | null = null;
import { KRAJE } from "./wspolczynniki";
import { nalozKalibracjeRywala, zdejmijKalibracjeRywala } from "./kalibracjaGosci";
import { MIN_MIEJSC, kategoriaStadionu, karaPirotechnika, pauzaZaZolta, varWMeczu, wymaganaKategoria, ZASADY_MECZU } from "./regulamin";
import { fmtEur, zl } from "./premie";
import { finalSezonu, finalyGeneratora } from "./terminy";
import { karaDyskryminacjiUefa, kibiceUefa, rejestrujPirotechnikeUefa, sankcjeUefa, zakazWyjazduUefa } from "../trybunyKibicow/uefa"; // łatka 1.10: kary UEFA, zamknięte trybuny, zakaz wyjazdów
import { terminyZgloszen, zglosKadre, zgloszony } from "./kadra";
import { kalendarzKMS } from "../klubowyMs";
import { przedMeczemUefa } from "./przedmeczowe";
import { asystentMeczu } from "../generatorTaktyki"; // asystent AUTO na mecz UEFA
import { imieINazwisko } from "../odmiana";
import { planOpraw } from "../oprawy";
import { kulturaTrybun } from "../flagi";
import { kompaktZdarzen } from "../zdarzeniaKompakt";
import { odmSlowo } from "../losuj";
import { bezImiennika } from "../osobyGenerowane/realne";
import { przytnijSkrzynke } from "../skrzynka";
import { DEBIUT_LM_OD, wystapili, zapiszWystepyLM } from "../debiutLM";
import { zakonczenieKrokiem3 } from "../spiker/bezpieczenstwo";
import { podrozeUefa } from "./podroze";

void wczytajSedziowUefa(); // listy sędziów UEFA (generatorSedziow) — też leniwie

export const KLUCZ = (id: string) => `pl:${id}`;
const idGry = (k: string) => (k.startsWith("pl:") ? k.slice(3) : undefined);
const NEUTRALNE: Record<string, string> = { UKR: "Polska", BLR: "Węgry", ISR: "Węgry" }; // mecze „u siebie” na neutralnym terenie (decyzje UEFA)
const nazwaKraju = (kod: string) => KRAJE[kod]?.nazwa ?? kod;

export function historia(s: StanGry): HistoriaUefa { return (s.uefaHist ??= { kraje: {}, kluby: {}, zwyciezcy: {}, polska: {} }); }
function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); przytnijSkrzynke(s); }

/** Licencja UEFA klubu (art. 4.01c; PZPN — Podręcznik licencyjny): Ekstraklasa/I liga, bez zaległości finansowych (model gry). */
export function licencjaUefa(s: StanGry, id: string): boolean {
  const k = s.kluby[id]; if (!k || k.pozaPiramida || k.pozaLiga) return false;
  return k.poziom <= 2 && (k.kasa ?? 0) > -15_000_000;
}
function kandydat(s: StanGry, id: string): PolskiKandydat {
  return { k: KLUCZ(id), nazwa: s.kluby[id].nazwa, sila: Math.round(silaKlubu(s, id) * 10) / 10, idGry: id, licencja: licencjaUefa(s, id) };
}

/** MODEL (zrodla KALIBRACJA_PL): siła polskiego klubu na skali `sila` klubów zagranicznych.
 *  Siła polskich klubów to średnia top 11 kadry gry (skala umiejętności świata gry), a siła klubów zagranicznych — model z punktów
 *  UEFA (scripts/puchary-europejskie/buduj_kluby.py); bez kalibracji Lech (81) = Club Brugge (81), a Slavia 74, Celtic 75 —
 *  współczynnik Polski ok. 13–16 pkt/sezon, Polska 8.–9. w rankingu (realnie 4,625 / 7,75 / 6,875 / 11,75 / 15,75 w 2021/22–2025/26,
 *  API UEFA comp.uefa.com/v2/coefficients; ranking 2026: 12.). Kalibracja: przesunięcie δ liczone przy tworzeniu sezonu UEFA tak,
 *  by średnia siła 5 najlepszych drużyn poprzedniej tabeli Ekstraklasy = KOTWICA_PL — średnia top 5 federacji z okolic 12.–15. miejsca
 *  rankingu w danych gry 2026/27 (Czechy 70,4, Grecja 71,6, Dania ok. 70, Austria 69,2, Szkocja 67,6); mistrz Polski ok. 72–73
 *  (mistrzowie tych federacji: Slavia 74, Celtic 75, Salzburg 74, Bodø/Glimt 73). Kotwica dobrana testerem
 *  (scripts/rozgrywki/uefaPolska.ts, ziarna 2026 i 7): 69 → 7,5 pkt i spadek PL na 19., 70,5 → 10,2–10,7 pkt i PL 10.–12., 70 — środek.
 *  δ liczone co sezon od bieżącego poziomu ligi, więc wzrost/spadek siły kadr świata gry nie dryfuje współczynnika; różnice między
 *  polskimi klubami zostają bez zmian. Dotyczy tylko symulacji modelem (mecze polskich klubów AI: λ w symulacja.lambdy, karne) i pola
 *  Uczestnik.sila; mecz klubu gracza (symulowany i na żywo) to ten sam silnik meczu gry na kadrach (grajGracza → zagrajMecz /
 *  meczZeScenariusza, rywal — klub-gość z siłą z modelu) dostaje tę samą skalę: zagraniczny rywal ma na czas meczu umiejętności +δ
 *  (kalibracjaGosci.ts), więc gracz = AI. */
export const KOTWICA_PL = 70;
export function kalibracjaPL(tabela: PolskiKandydat[]): number {
  const top = tabela.slice(0, 5).map((x) => x.sila); if (!top.length) return 0;
  return Math.round((top.reduce((a, b) => a + b, 0) / top.length - KOTWICA_PL) * 10) / 10;
}
/** Siła polskiego klubu w skali UEFA (sezony utworzone przed kalibracją — bez przesunięcia: sz.kalibracjaPL brak). */
export const silaPLwUefa = (sz: SezonUefa, x: number) => Math.round((x - (sz.kalibracjaPL ?? 0)) * 10) / 10;

/** Nowy sezon UEFA dla świata gry. */
export function nowySezonGry(s: StanGry, rok: number, dzis: string): SezonUefa {
  const h = historia(s);
  let tabela: PolskiKandydat[] = []; let pp: PolskiKandydat | undefined;
  try { tabela = tabelePoprzednie(s, rok).e.filter((d) => d.id && s.kluby[d.id]).map((d) => kandydat(s, d.id!)); } catch { /* awaryjnie niżej */ }
  if (!tabela.length) tabela = [...(s.ligi[0]?.kluby ?? [])].filter((id) => s.kluby[id]).sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a)).map((id) => kandydat(s, id));
  try { const z = zdobywcaPP(s, rok - 1); if (z?.id && s.kluby[z.id]) pp = kandydat(s, z.id); } catch { /* brak danych pucharu */ }
  if (!pp && s.puchar?.zdobywcaGlowny && s.kluby[s.puchar.zdobywcaGlowny]) pp = kandydat(s, s.puchar.zdobywcaGlowny);
  const ziarno = hasz(`uefa|${ziarnoPucharow(s)}`);
  const { wejscie, przydzialPL } = obsadaSezonu(rok, ziarno, h, { tabela, zdobywcaPP: pp });
  const sz = utworzSezon(wejscie);
  sz.przydzialPL = przydzialPL;
  sz.kalibracjaPL = kalibracjaPL(tabela); // kalibracja od nowego sezonu UEFA (sezon trwający w starym zapisie — bez flagi, bez zmiany)
  for (const u of Object.values(sz.uczestnicy)) if (u.kraj === "POL") u.sila = silaPLwUefa(sz, u.sila);
  sz.pozno = dzis > `${rok}-07-06` && !!s.europa && !s.europa.zGeneratora; // stary zapis w trakcie eliminacji — ten sezon gra stary moduł
  const miejsce = sz.ranking.indexOf("POL") + 1;
  const bez = tabela.slice(0, 6).filter((x) => x.licencja === false).map((x) => x.nazwa);
  wiad(s, `📋 Lista dostępu UEFA ${rok}/${String(rok + 1).slice(2)} — Polska ${miejsce}. w rankingu federacji: ${przydzialPL.map((p) => `${p.nazwa} — ${NAZWA_R[p.r]}, ${nazwaEtapu(p.r, p.e)}`).join("; ")}.${bez.length ? ` Bez licencji UEFA: ${bez.join(", ")} — miejsce przechodzi na kolejną drużynę.` : ""}`);
  const moj = przydzialPL.find((p) => p.k === KLUCZ(s.mojKlub));
  if (moj && !sz.pozno) {
    wiad(s, `🌍 Gramy w Europie! ${NAZWA_R[moj.r]} — start: ${nazwaEtapu(moj.r, moj.e)} (${moj.opis}). Zgłoszenie kadry (lista A: maks. 25, min. 8 szkolonych lokalnie) przygotuje asystent.`);
    if (s.trenerLicencja && s.trenerLicencja !== "PRO") wiad(s, "🎓 UEFA wymaga od pierwszego trenera licencji UEFA Pro — w protokole meczowym jako pierwszy trener figuruje członek sztabu z licencją Pro, dopóki jej nie zdobędziesz.");
  }
  return sz;
}

/** Główny krok dnia (wołany z dzien.ts przez most.ts). */
export function dzienUefa(s: StanGry, data: Date) {
  if (!s.kluby[s.mojKlub]) return;
  const dzis = iso(data);
  zalozSezon(s, data);
  kalendarzKMS(s, data); // 2.1.20 P98: Klubowe Mistrzostwa Świata FIFA (co 4 lata) — uczestnicy z Europy
  void wczytajKadryEuro();
  const sz = s.uefa; if (!sz) return;
  sz.finaly ??= finalyGeneratora(s, sz.rok); // gospodarze finałów po 2029 (stare zapisy: uzupełniane tutaj)
  const mk = KLUCZ(s.mojKlub);
  sz.mojKlub = !sz.pozno && sz.uczestnicy[mk] ? mk : undefined;
  if (sz.mojKlub) zgloszenia(s, sz, dzis);
  zgloszeniaPL(s, sz, dzis); // 2.1.20 P105: te same listy A/B dla polskich klubów AI
  przetworzDo(sz, dzis, silnikGry(s));
  podrozeUefa(s, sz, dzis, (id) => kadraUefaKlubu(s, sz, id), (t) => wiad(s, t)); // P63: podróż na wyjazd — klub gracza i polskie kluby AI tak samo
  if (sz.mojKlub) { przygotujGosci(s, sz, dzis); ogloszPrzelozenie(s, sz); przedMeczemUefa(s, sz, dzis, (t) => wiad(s, t)); }
  ksieguj(s, sz); doWiadomosci(s, sz); synchronizujEuropa(s, sz);
}
/** Sezon UEFA bieżącego sezonu gry (domknięcie poprzedniego i lista dostępu nowego). Wołane co dzień i — łatka 1.6.5 — już przy
 *  zmianie sezonu (sezon.ts, przed ułożeniem STS PP), żeby drużyny UEFA w Pucharze Polski były tymi z listy dostępu. Przy zmianie
 *  sezonu (`przyZmianie`) tylko wtedy, gdy klub gracza nie ma już nierozegranych meczów UEFA poprzedniego sezonu (finał po lidze). */
export function zalozSezon(s: StanGry, data: Date, przyZmianie = false) {
  if (!s.kluby[s.mojKlub]) return;
  const rok = rokJesieni(s.sezon);
  if (s.uefa && s.uefa.rok !== rok) {
    const st = s.uefa; const k = st.mojKlub;
    if (przyZmianie && st.rok < rok && k && Object.values(st.mecze).some((m) => m.gd == null && (m.d === k || m.g === k))) return;
    if (st.rok < rok) domknijSezon(s, st); s.uefa = undefined;
  }
  if (!s.uefa) s.uefa = nowySezonGry(s, rok, iso(data));
}
/** Przełożenie meczu ligowego z powodu pucharów (kalendarz.ts: dzienMeczuTygodnia) — komunikat organizatora ligi. */
function ogloszPrzelozenie(s: StanGry, sz: SezonUefa) {
  if (s.okres || s.koniecSezonu) return;
  const dm = dzienMeczuTygodnia(s); const kl = `${s.sezon}:${s.kolejka}`;
  if (sz.przelozenia?.[kl] == null || (sz.przelozeniaOgl ??= []).includes(kl)) return;
  sz.przelozeniaOgl.push(kl);
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; const para = lg?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  const ryw = para ? s.kluby[para[0] === s.mojKlub ? para[1] : para[0]]?.nazwa : undefined;
  const org = lg?.poziom === 1 ? "Ekstraklasa SA" : "PZPN (Departament Rozgrywek Krajowych)";
  wiad(s, `📅 ${org} uwzględniła wniosek klubu: mecz ${s.kolejka + 1}. kolejki${ryw ? ` z ${ryw}` : ""} przełożony na ${dm === 6 ? "niedzielę" : "sobotę"} z powodu meczu w europejskich pucharach. Pozostałe mecze kolejki bez zmian.`);
}

/** Domknięcie sezonu (finały po końcu ligi), zapis do historii, sprzątanie klubów-gości. */
export function domknijSezon(s: StanGry, sz: SezonUefa) {
  przetworzDo(sz, `${sz.rok + 1}-06-30`, silnikGry(s));
  ksieguj(s, sz); doWiadomosci(s, sz); synchronizujEuropa(s, sz);
  archiwizuj(historia(s), sz);
  sprzatnijGosci(s, -1);
}
export function archiwizuj(h: HistoriaUefa, sz: SezonUefa) {
  const r = sz.rok;
  for (const kraj of Object.keys(sz.klubyKraju)) (h.kraje[kraj] ??= {})[r] = wspSezonuKraju(sz, kraj);
  for (const k of Object.keys(sz.uczestnicy)) { (h.nazwy ??= {})[k] = sz.uczestnicy[k].nazwa; const x = (h.kluby[k] ??= {}); x[r] = sz.pktKlub[k] ?? 0; for (const y of Object.keys(x)) if (Number(y) < r - 5) delete x[Number(y)]; }
  h.zwyciezcy[r] = { LM: sz.rozg.LM.mistrz, LE: sz.rozg.LE.mistrz, LK: sz.rozg.LK.mistrz };
  const f: NonNullable<HistoriaUefa["finaly"]>[number] = {};
  for (const x of ROZG) { const st = sz.rozg[x]; const p = st.pary.F?.[0]; if (st.mistrz && p) { const fs = finalSezonu(x, r, sz.finaly); f[x] = { zw: sz.uczestnicy[st.mistrz]?.nazwa ?? st.mistrz, fin: sz.uczestnicy[st.finalista!]?.nazwa ?? "", wynik: wynikPary(sz, p), miejsce: `${fs.stadion}, ${fs.miasto}` }; } }
  (h.finaly ??= {})[r] = f;
  h.polska[r] = { miejsce: sz.ranking.indexOf("POL") + 1, wsp: wspSezonuKraju(sz, "POL"),
    druzyny: Object.values(sz.uczestnicy).filter((u) => u.kraj === "POL").map((u) => ({ nazwa: u.nazwa, r: u.start!.r, e: u.start!.e, doszedl: doszedl(sz, u.k).opis })) };
}

// ——————————————————————— mecze w świecie gry ———————————————————————
function silnikGry(s: StanGry): Silnik {
  return {
    graj: (m, sz, k) => (sz.mojKlub && (m.d === sz.mojKlub || m.g === sz.mojKlub) && s.kluby[s.mojKlub] ? grajGracza(s, sz, m, k) : undefined),
    sila: (k, sz) => { const id = idGry(k); return id && s.kluby[id] ? (sz ? silaPLwUefa(sz, silaUefa(s, sz, id)) : silaKlubu(s, id)) : undefined; }, // kalibracja do skali UEFA (MODEL, kalibracjaPL)
    poMeczu: (m, sz) => { if (m.d.startsWith("pl:") || m.g.startsWith("pl:")) { otoczenie(s, sz, m);
      for (const t of kibiceUefa(s, { id: m.id, dom: idGry(m.d), gosc: idGry(m.g), domNazwa: sz.uczestnicy[m.d]?.nazwa ?? m.d, goscNazwa: sz.uczestnicy[m.g]?.nazwa ?? m.g, final: m.e === "F" })) wiad(s, t); /* łatka 1.10: kibice w pucharach (kary UEFA, sankcje) */ m20MeczUefaTla(s, [idGry(m.d), idGry(m.g)], m.r, ETAPY_ELIM.includes(m.e), m.id); } }, // mlodziezowiec20: minuty polskich klubów AI
    kadra: (k, sz) => kadraDoSkladu(s, sz, k),
  };
}
const imieN = (imie: string | undefined, nazwisko: string) => (imie ? `${imie[0]}. ${nazwisko}` : nazwisko);
/** Kadra do składu i strzelców: polskie kluby i kluby-goście — zawodnicy świata gry; zagraniczne — prawdziwe kadry (leniwie). */
function kadraDoSkladu(s: StanGry, sz: SezonUefa, k: string): ZawodnikSkladu[] | undefined {
  const id = idGry(k) ?? sz.goscie?.[k];
  if (id && s.kluby[id]) return s.kluby[id].zawodnicy.filter((x) => zgloszony(kadraUefaKlubu(s, sz, id), x)).map((x) => s.zawodnicy[x]).filter((z) => z && !(z.kontuzja > 0))
    .sort((a, b) => (b.umiej ?? 0) - (a.umiej ?? 0)).map((z) => ({ n: imieN(z.imie, z.nazwisko), poz: z.poz as ZawodnikSkladu["poz"], ...(z.numer ? { nr: z.numer } : {}) }));
  const w = kadryWszystkie?.[k] ?? kadryWszystkie?.[ALIASY_DANYCH[k]];
  if (w?.length) return w.map(([imie, nazwisko, , , poz, , nr]) => ({ n: imieN(imie, nazwisko), poz, ...(nr ? { nr } : {}) }));
  if (!kadryWszystkie) return undefined; // prawdziwe kadry jeszcze się wczytują — bez strzelców (wynik bez zmian)
  return kadraZastepcza(k, sz.uczestnicy[k]?.kraj ?? "", sz.rok, (puleKadr ??= puleZKadr(kadryWszystkie)));
}
/** Wszystkie prawdziwe kadry (data/kluby-europejskie/kadry.ts — ładowane w tle przy pierwszym dniu sezonu UEFA). */
let kadryWszystkie: Record<string, import("../../data/kluby-europejskie/typyRealne").WierszKadryEuro[]> | null = null;
let kadryObietnica: Promise<unknown> | null = null;
export function wczytajKadryEuro(): Promise<unknown> {
  return (kadryObietnica ??= import("../../data/kluby-europejskie/kadry").then((m) => { kadryWszystkie = kadryBezPowtorzen(m.KADRY); }, () => { kadryObietnica = null; }));
}
const nazwaDlaSedziow = (r: Rozg, m: MeczU) => (m.e === "F" ? "Finał" : m.e === "LP" ? "Faza ligowa" : m.e === "POM" || m.e === "POL" ? "Runda play-off eliminacji" : m.e.startsWith("Q") ? `${m.e[1]}. runda eliminacji` : nazwaEtapu(r, m.e));
function sedziaUefa(sz: SezonUefa, m: MeczU) {
  return obsadaUefa({ rozgrywki: m.r, etap: nazwaDlaSedziow(m.r, m), krajDom: nazwaKraju(sz.uczestnicy[m.d]?.kraj ?? ""), krajGosc: nazwaKraju(sz.uczestnicy[m.g]?.kraj ?? ""), klucz: `${sz.rok}:${m.id}` });
}
/** Stadion, widzowie, sędzia i pirotechnika dla meczów polskich klubów (także AI). */
function otoczenie(s: StanGry, sz: SezonUefa, m: MeczU) {
  const R = rng(sz.ziarno, m.id, "otoczenie");
  const dom = idGry(m.d); const kDom = dom ? s.kluby[dom] : undefined;
  if (m.e === "F") { const f = finalSezonu(m.r, sz.rok, sz.finaly); m.obiekt = `${f.stadion}, ${f.miasto}`; m.widzowie ??= Math.round(f.pojemnosc * (0.97 + R() * 0.03)); }
  else if (kDom) {
    const wym = wymaganaKategoria(m.e); let poj = kDom.pojemnosc ?? 0; m.obiekt ??= kDom.stadion;
    if (kategoriaStadionu(poj) < wym) { const z = znajdzStadionZastepczy(s, kDom, MIN_MIEJSC[wym]); if (z) { m.obiekt = `${z.stadion} (${z.miasto}) — obiekt zastępczy, kat. ${wym} UEFA`; poj = z.pojemnosc ?? poj; } }
    const etap = m.e === "LP" ? 0.3 : ["KPO", "R16", "QF", "SF"].includes(m.e) ? 0.4 : 0.15;
    m.widzowie ??= Math.round(Math.min(poj, poj * (0.55 + etap + R() * 0.2)));
    if ((sankcjeUefa(s, dom!).bez ?? 0) > 0) m.widzowie = 0; // 2.1.21 (P27): kara UEFA — mecz bez publiczności
  } else {
    const kl = klubPoId(m.d); const kraj = sz.uczestnicy[m.d]?.kraj;
    if (kraj && NEUTRALNE[kraj]) m.obiekt ??= `teren neutralny (${NEUTRALNE[kraj]}) — decyzja UEFA`;
    else if (kl?.stadionZastepczy) m.obiekt ??= `${kl.stadionZastepczy.nazwa}, ${kl.stadionZastepczy.miasto}`.replace(/, $/, ""); // obiekt meczów pucharowych wg UEFA — scripts/kluby-uefa/stadiony_uefa.py
    else if (kl?.stadion) m.obiekt ??= `${kl.stadion}, ${kl.miasto ?? ""}`.replace(/, $/, "");
    const poj = kl?.stadionZastepczy && !(kraj && NEUTRALNE[kraj]) ? kl.stadionZastepczy.pojemnosc : kl?.pojemnosc;
    if (poj) m.widzowie ??= Math.round(poj * (0.6 + R() * 0.38));
  }
  if (!m.sedzia) { const o = sedziaUefa(sz, m); if (o) m.sedzia = `${imieINazwisko(o.glowny)} (${o.kraj})${o.var ? " · VAR" : ""}`; }
  // pirotechnika kibiców polskiego klubu (Aneks A Regulaminu Dyscyplinarnego UEFA) — kara dla klubu, którego kibice odpalili
  const plK = m.d.startsWith("pl:") ? m.d : m.g;
  if (!m.pirotechnika && !(plK === m.g && zakazWyjazduUefa(s, idGry(plK) ?? "")) && R() < 0.2) { // łatka 1.10: kibice z zakazem wyjazdu UEFA nie odpalają rac w sektorze gości
    const pl = plK; const odp = 2 + Math.floor(R() * 14), rz = R() < 0.4 ? 1 + Math.floor(R() * 3) : 0;
    const recydywa = Object.values(sz.mecze).some((x) => x !== m && x.pirotechnika && (x.d === pl || x.g === pl));
    m.pirotechnika = karaPirotechnika(m.r, odp, rz, recydywa);
    const idPl = idGry(pl), kl = idPl ? s.kluby[idPl] : undefined;
    if (kl && idPl) { const kara = rejestrujPirotechnikeUefa(s, idPl, `${m.d}|${m.g}`, m.pirotechnika); kl.kasa -= kara; // łatka 1.10: zdarzenie i kara w rejestrze (także kluby AI)
      if (pl === sz.mojKlub) wiad(s, `🔥 Kara UEFA za pirotechnikę (${odp} rac${rz ? `, ${rz} rzucone przedmioty` : ""}${recydywa ? ", recydywa +50%" : ""}): ${fmtEur(m.pirotechnika)} (${kara.toLocaleString("pl-PL")} zł).`); }
  }
}

/** Klub-gość dla rywala zagranicznego: PRAWDZIWA kadra (zgłoszenie A/B z data/kluby-europejskie — imię, nazwisko, data ur.,
 *  narodowość, pozycja i pozycja szczegółowa, numer, wzrost, waga, kariera), prawdziwy trener, stadion i stroje 2026/27
 *  (rejestrowane w słowniku strojów gry — mecz na żywo, Mecz3D, przedmeczówka). Siła z modelu (współczynnik UEFA), bo źródła
 *  nie podają ocen. Gdy prawdziwej kadry brak (kluby z kolejnych sezonów symulacji) — skład z puli imion federacji. */
export function klubGoscia(s: StanGry, sz: SezonUefa, k: string): string {
  const jest = sz.goscie?.[k]; if (jest && s.kluby[jest]) return jest;
  const u = sz.uczestnicy[k]; const kl = klubPoId(k); const krajN = nazwaKraju(u.kraj);
  const id = noweId(s, "k");
  const st = kl?.stadion ? { stadion: kl.stadion, pojemnosc: kl.pojemnosc ?? 20000 } : generujStadion(kl?.miasto ?? u.nazwa, 1, 0.7);
  const tr = kl?.trener; const trWiek = tr?.dataUr ? sz.rok - Number(tr.dataUr.slice(0, 4)) : undefined;
  const klub = { id, poziom: 1, adres: "", nazwa: u.nazwa, skrot: u.nazwa.replace(/^(FC|AC|AS|SC|FK|NK|SK|KF|HNK|GNK)\s+/, "").slice(0, 3).toUpperCase(), miasto: kl?.miasto ?? "", zawodnicy: [], prawdziwy: false, pozaPiramida: true,
    renoma: Math.max(0.2, Math.min(1, 0.35 + (u.sila - 60) / 45)), kasa: 0, stadion: st.stadion, pojemnosc: st.pojemnosc, obiekty: { gastronomia: 0, parking: 0, sklep: 0 },
    ...(kl?.zalozony ? { zalozony: kl.zalozony } : {}), ...(kl?.herb ? { herb: kl.herb } : {}), // oryginalny herb (data/herbyObce.ts)
    ...(tr?.nazwisko ? { trenerImie: tr.imie, trenerNazwisko: tr.nazwisko, trenerReal: true, trenerLicencja: "PRO", ...(tr.kraj ? { trenerKraj: tr.kraj } : {}), ...(trWiek ? { trenerWiek: trWiek } : {}), ...(tr.od ? { trenerOd: tr.od } : {}) } : {}) } as unknown as Klub;
  (klub as Klub & { goscUefa?: number; uefaKlucz?: string; kraj?: string; barwyUefa?: [string, string] }).goscUefa = sz.rok;
  Object.assign(klub, { uefaKlucz: k, krajUefa: krajN, ...(kl?.barwy ? { barwyUefa: kl.barwy } : {}) });
  zarejestrujStrojeEuro(u.nazwa, kl?.stroje); // prawdziwe komplety (z pola + bramkarskie) → ui/strojeDane.kity
  s.kluby[id] = klub;
  const nar = narodowoscKraju(krajN); const R = rng(sz.ziarno, "gosc", k);
  const sklad: [import("../types").Pozycja, number][] = [["BR", 3], ["OBR", 8], ["POM", 8], ["NAP", 4]];
  const nowi: import("../types").Zawodnik[] = [];
  const dane = KADRY_REALNE.get(k);
  const kadraPelna = kl?.kadra?.length ? kl.kadra : dane?.kadra.length ? dane.kadra : kadraZWierszy(k);
  const odeszli = odeszliZKlubowUefa(s); // prawdziwi zawodnicy, którzy przeszli do polskich klubów (engine/klubyUefa/rynek.ts)
  const kadra = odeszli.size ? kadraPelna?.filter((p) => !odeszli.has(idOsobyEuro(ALIASY_DANYCH[k] ?? k, p))) : kadraPelna;
  if (kadra?.length && kadra.length >= 14) {
    for (const { z: p, lista, rola } of wybierzZgloszenieEuro(kadra, sz.rok, new Set(dane?.kapitanowie ?? []))) {
      const z = nowyZawodnik(s, 1, p.pozycja); z.imie = p.imie; z.nazwisko = p.nazwisko; z.kraj = p.kraj ?? krajN; z.realny = true;
      if (p.dataUr) { const [y, mm, dd] = p.dataUr.split("-"); z.dataUr = `${dd}.${mm}.${y}`; z.wiek = sz.rok - Number(y); }
      const pozS = pozSzczEuro(p); if (pozS) z.pozS = pozS;
      if (p.wzrost) z.wzrost = p.wzrost;
      if (p.waga) { z.waga = p.waga; z.wagaMeczowa = p.waga; }
      // siła: MODEL (źródła nie podają ocen) — współczynnik klubu, rola w zgłoszeniu (podstawowy / rotacja / rezerwowy, lista B)
      const L = (p as { ovr?: number }).ovr ?? Math.max(35, Math.min(94, u.sila + (rola === 0 ? 1.5 : rola === 1 ? -2 : -7) + (R() - 0.5) * 6));
      z.atrybuty = generujAtrybuty(p.pozycja, L, z.wiek); z.umiej = overall(p.pozycja, z.atrybuty); z.potencjal = Math.max(z.potencjal, z.umiej);
      z.numer = p.numer ?? 0; z.kariera = karieraEuroDoGry(p.historia, u.nazwa, sz.rok, [kl?.nazwaUefa, kl?.nazwa, ...nazwyKlubuUefa(ALIASY_DANYCH[k] ?? k)], wypozyczonyZUefa(ALIASY_DANYCH[k] ?? k, p) !== undefined);
      z.dna = dnaOsoby(p.pozycja === "BR" ? "bramkarz" : "zawodnik", idOsobyEuro(klubTwarzyUefa(ALIASY_DANYCH[k] ?? k, p), p)); // ta sama twarz co w podglądzie klubu
      if (lista === "B") (z as { listaUefa?: string }).listaUefa = "B";
      z.klubId = id; (klub.zawodnicy as string[]).push(z.id); nowi.push(z);
    }
  } else {
    (klub as { kadraGenerowana?: boolean }).kadraGenerowana = true;
    let i = 0;
    for (const [poz, n] of sklad) for (let j = 0; j < n; j++, i++) {
      const z = nowyZawodnik(s, 1, poz);
      if (nar?.imiona.length && R() < 0.75) { z.kraj = krajN; z.imie = nar.imiona[Math.floor(R() * nar.imiona.length)]; z.nazwisko = nar.nazwiska[Math.floor(R() * nar.nazwiska.length)];
        Object.assign(z, bezImiennika(z.imie, z.nazwisko, () => nar.imiona[Math.floor(R() * nar.imiona.length)], () => nar.nazwiska[Math.floor(R() * nar.nazwiska.length)])); } // generowany rywal — nie imiennik prawdziwej osoby
      else if (!z.kraj) z.kraj = krajN; // obcokrajowiec spoza puli imion — narodowość federacji
      const pierwsza = (poz === "BR" && j === 0) || (poz !== "BR" && j < (poz === "NAP" ? 2 : 4));
      const L = Math.max(35, Math.min(94, u.sila + (pierwsza ? 1.5 : -6) + (R() - 0.5) * 6));
      z.atrybuty = generujAtrybuty(poz, L, z.wiek); z.umiej = overall(poz, z.atrybuty); z.potencjal = Math.max(z.potencjal, z.umiej);
      z.klubId = id; (klub.zawodnicy as string[]).push(z.id); nowi.push(z);
    }
  }
  nadajNumery(s, klub); zapewnijDna(s as never, nowi);
  (sz.goscie ??= {})[k] = id;
  return id;
}
/** Prawdziwe kadry rywali z karierami (engine/klubyEuropejskieRealne → data/kluby-europejskie/kadry.ts + historia.ts, leniwie). */
const KADRY_REALNE = new Map<string, { kadra: import("../../data/kluby-europejskie/typy").ZawodnikKlubuEuro[]; kapitanowie: string[] }>();
const kadraWToku = new Set<string>();
const kadraObietnice = new Map<string, Promise<void>>();
/** Prawdziwa kadra klubu (z karierami) w tle; obietnica — dla testów i miejsc, które mogą poczekać. */
export function wczytajKadre(k: string): Promise<void> {
  if (KADRY_REALNE.has(k)) return Promise.resolve();
  if (kadraWToku.has(k)) return kadraObietnice.get(k) ?? Promise.resolve();
  kadraWToku.add(k);
  const o = import("../klubyEuropejskieRealne").then((m) => m.kadraGosciaEuro(ALIASY_DANYCH[k] ?? k)).then((l) => { KADRY_REALNE.set(k, l); }, () => { KADRY_REALNE.set(k, { kadra: [], kapitanowie: [] }); kadraWToku.delete(k); });
  kadraObietnice.set(k, o);
  return o;
}
/** Kadra z wierszy wszystkich kadr (wczytywane w tle od pierwszego dnia sezonu UEFA) — gdy kadra z karierami nie zdążyła. */
function kadraZWierszy(k: string): import("../../data/kluby-europejskie/typy").ZawodnikKlubuEuro[] | undefined {
  const w = kadryWszystkie?.[k] ?? kadryWszystkie?.[ALIASY_DANYCH[k]];
  return w?.map(([imie, nazwisko, dataUr, kraj, pozycja, pozS, numer, wzrost, waga]) => ({ imie, nazwisko, pozycja, ...(dataUr ? { dataUr } : {}), ...(kraj ? { kraj } : {}),
    ...(pozS ? { pozycjaSzczegolowa: pozS } : {}), ...(numer ? { numer } : {}), ...(wzrost ? { wzrost } : {}), ...(waga ? { waga } : {}) }));
}
/** Kluby-gości dla najbliższych meczów klubu gracza (potrzebne do meczu na żywo). Prawdziwa kadra wczytywana w tle;
 *  gdy nie zdąży (≤ 2 dni do meczu) — wiersze kadr; dopiero bez nich skład z puli imion federacji. Klub-gość ze składem
 *  zastępczym jest przebudowywany, gdy prawdziwa kadra dotrze (przed meczem). Prawdziwe stroje rejestrowane co dzień
 *  (słownik strojów żyje w pamięci — po wczytaniu zapisu trzeba go odtworzyć). */
function przygotujGosci(s: StanGry, sz: SezonUefa, dzis: string) {
  const do10 = dodajDni(dzis, 10), do2 = dodajDni(dzis, 2);
  for (const [kl, gid] of Object.entries(sz.goscie ?? {})) { const g = s.kluby[gid]; if (g) zarejestrujStrojeEuro(g.nazwa, klubPoId(kl)?.stroje); }
  for (const m of Object.values(sz.mecze)) if (m.gd == null && m.data >= dzis && m.data <= do10 && (m.d === sz.mojKlub || m.g === sz.mojKlub)) {
    const r = m.d === sz.mojKlub ? m.g : m.d; if (r.startsWith("pl:")) continue;
    wczytajKadre(r);
    const gid = sz.goscie?.[r]; const g = gid ? s.kluby[gid] : undefined;
    if (g && (g as { kadraGenerowana?: boolean }).kadraGenerowana && !s.meczLiveUefa && (KADRY_REALNE.get(r)?.kadra.length || kadraZWierszy(r)?.length)) {
      for (const z of g.zawodnicy) if (s.zawodnicy[z]?.klubId === gid && !s.wolni.includes(z)) delete s.zawodnicy[z];
      delete s.kluby[gid!]; delete sz.goscie![r];
    }
    if (sz.goscie?.[r]) continue;
    if (KADRY_REALNE.has(r) || m.data <= do2) klubGoscia(s, sz, r);
  }
}
/** Stroje klubów-gości po wczytaniu zapisu (most.ts → meczUefaDnia): rejestracja w słowniku strojów gry. */
export function zarejestrujStrojeGosci(s: StanGry) {
  const sz = s.uefa; if (!sz?.goscie) return;
  for (const [kl, gid] of Object.entries(sz.goscie)) { const g = s.kluby[gid]; if (g) zarejestrujStrojeEuro(g.nazwa, klubPoId(kl)?.stroje); }
}
/** Usuwa kluby-gości (i ich zawodników) z sezonów ≤ rok (−1 = wszystkie). */
export function sprzatnijGosci(s: StanGry, rok: number) {
  for (const [id, k] of Object.entries(s.kluby)) {
    const g = (k as Klub & { goscUefa?: number }).goscUefa; if (g == null || (rok >= 0 && g > rok) || id === s.mojKlub) continue;
    for (const z of k.zawodnicy) if (s.zawodnicy[z]?.klubId === id && !s.wolni.includes(z)) delete s.zawodnicy[z];
    delete s.kluby[id];
  }
}

function zgloszenia(s: StanGry, sz: SezonUefa, dzis: string) {
  const terminy = terminyZgloszen(sz.rok).filter((d) => d <= dzis);
  const ost = terminy[terminy.length - 1] ?? terminyZgloszen(sz.rok)[0];
  if (sz.kadraGracza && sz.kadraGracza.data === ost) return;
  if (!sz.kadraGracza && dzis < dodajDni(terminyZgloszen(sz.rok)[0], -14)) return;
  sz.kadraGracza = zglosKadre(s, s.mojKlub, sz.rok, ost, sz.kadraGracza);
  const kd = sz.kadraGracza;
  wiad(s, `📝 Zgłoszenie UEFA (termin ${ost.split("-").reverse().join(".")}): lista A — ${kd.A.length}/25 (szkoleni w klubie: ${kd.klubowo}, w federacji: ${kd.federacyjnie}), lista B — ${kd.B.length}.${kd.uwagi.length ? " " + kd.uwagi.join(" ") : ""}`);
}

/** 2.1.20 P105: zgłoszenia list A/B polskich klubów AI w tych samych terminach i według tych samych reguł co klub gracza. */
function zgloszeniaPL(s: StanGry, sz: SezonUefa, dzis: string) {
  const terminy = terminyZgloszen(sz.rok); const ost = terminy.filter((d) => d <= dzis).pop();
  if (!ost && dzis < dodajDni(terminy[0], -14)) return;
  const data = ost ?? terminy[0]; const kd = (sz.kadryPL ??= {});
  for (const klucz of Object.keys(sz.uczestnicy)) {
    const id = idGry(klucz); if (!id || id === s.mojKlub || !s.kluby[id]) continue;
    if (kd[id]?.data !== data) kd[id] = zglosKadre(s, id, sz.rok, data, kd[id]);
  }
}
/** Zgłoszenie UEFA klubu (gracz lub AI). */
export const kadraUefaKlubu = (s: StanGry, sz: SezonUefa, id: string) => (id === s.mojKlub ? sz.kadraGracza : sz.kadryPL?.[id]);
/** Siła polskiego klubu w meczu UEFA — jedenastka tylko ze zgłoszonych (lista A/B), jak skład klubu gracza. */
export function silaUefa(s: StanGry, sz: SezonUefa, id: string): number {
  const kd = kadraUefaKlubu(s, sz, id); if (!kd) return silaKlubu(s, id);
  const zs = s.kluby[id].zawodnicy.filter((x) => zgloszony(kd, x)).map((x) => s.zawodnicy[x]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 11);
  return zs.length ? zs.reduce((a, b) => a + b, 0) / zs.length : silaKlubu(s, id);
}

/** Mecz klubu gracza w europejskich pucharach — silnik meczu gry (albo zapis meczu na żywo). */
function grajGracza(s: StanGry, sz: SezonUefa, m: MeczU, k: Kontekst): WynikU {
  const rk = m.d === sz.mojKlub ? m.g : m.d;
  const rywId = idGry(rk) && s.kluby[idGry(rk)!] ? idGry(rk)! : klubGoscia(s, sz, rk);
  // kalibracja UEFA (MODEL, kalibracjaPL): zagraniczny rywal +δ na czas meczu — ta sama różnica sił co w symulacji klubów AI
  nalozKalibracjeRywala(s, sz, rywId);
  try { return grajGraczaMecz(s, sz, m, k, rywId); } finally { zdejmijKalibracjeRywala(s); }
}
function grajGraczaMecz(s: StanGry, sz: SezonUefa, m: MeczU, k: Kontekst, rywId: string): WynikU {
  const moj = s.mojKlub; const uSiebie = m.d === sz.mojKlub; const rk = uSiebie ? m.g : m.d;
  const domId = uSiebie ? moj : rywId, goscId = uSiebie ? rywId : moj;
  const kart = (sz.kartki ??= { zolte: {}, pauza: {} });
  const ligowa = !["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL"].includes(m.e);
  // zerowanie żółtych: przed fazą ligową (po play-off) i po ćwierćfinałach (art. 63)
  kart.z ??= [];
  if (ligowa && !kart.z.includes("LP")) { kart.zolte = {}; kart.z.push("LP"); }
  if ((m.e === "SF" || m.e === "F") && !kart.z.includes("QF")) { kart.zolte = {}; kart.z.push("QF"); }
  // kartki i pauzy ligowe nie obowiązują w meczach UEFA; zgłoszenie A/B i pauzy UEFA — tak
  const snap = new Map<string, [number, number]>();
  for (const id of [...s.kluby[domId].zawodnicy, ...s.kluby[goscId].zawodnicy]) { const z = s.zawodnicy[id]; if (z) { snap.set(id, [z.kartki, z.zawieszenie]); z.zawieszenie = 0; } }
  const nied = { ...s.niedostepni }; const pauzuja: string[] = [];
  for (const id of s.kluby[moj].zawodnicy) {
    if ((kart.pauza[id] ?? 0) > 0) { s.niedostepni[id] = "pauza za kartki (UEFA)"; pauzuja.push(id); }
    else if (!zgloszony(sz.kadraGracza, id)) s.niedostepni[id] = "niezgłoszony do rozgrywek UEFA";
  }
  const odpAs = s.taktyka.auto && !s.meczLiveUefa ? asystentMeczu(s, { rywalId: rywId, uSiebie, rodzaj: "uefa" }) : null; // generatorTaktyki: AUTO układa całą drużynę wg przepisów UEFA
  if (odpAs?.length) wiad(s, `🧑‍🏫 ${NAZWA_R[m.r]} — odprawa asystenta: ${odpAs.join(" ")}`);
  const zle = s.taktyka.sklad.filter((id) => s.niedostepni[id] || !s.zawodnicy[id] || s.zawodnicy[id].kontuzja > 0);
  const mojSklad = zle.length ? autoSklad(s, moj, s.taktyka.formacja, undefined, "uefa") : s.taktyka.sklad;
  if (zle.length) wiad(s, `📋 ${NAZWA_R[m.r]}: poza składem ${zle.map((id) => s.zawodnicy[id]?.nazwisko).filter(Boolean).join(", ")} (${zle.map((id) => s.niedostepni[id] ?? "uraz").filter((x, i, t) => t.indexOf(x) === i).join("; ")}) — asystent uzupełnił skład.`);
  const mojD = { klubId: moj, sklad: mojSklad, formacja: s.taktyka.formacja, nastawienie: s.taktyka.nastawienie };
  const rywD = { klubId: rywId, sklad: autoSklad(s, rywId, "4-3-3"), formacja: "4-3-3", nastawienie: "zrownowazone" as const };
  const live = s.meczLiveUefa; s.meczLiveUefa = undefined;
  const liveOk = !!live?.koniec && live.dom.klubId === domId && live.gosc.klubId === goscId;
  let w: Wynik = zRozgrywkamiUefa(m.r, ETAPY_ELIM.includes(m.e), () => liveOk ? meczZeScenariusza(s, live!) : zagrajMecz(s, uSiebie ? mojD : rywD, uSiebie ? rywD : mojD, true, { puchar: "polski", rozgrywki: `${NAZWA_R[m.r]} — ${nazwaEtapu(m.r, m.e)}`, mojaStrona: uSiebie ? "dom" : "gosc", ...(m.neutr ? { domAtut: 1 } : {}) }));
  { const k3 = liveOk ? zakonczenieKrokiem3(s, live!) : undefined; if (k3) { w = { ...w, gd: k3.gd, gg: k3.gg }; wiad(s, k3.tekst); } }
  if (liveOk) for (const sd of ["gospodarzy", "gosci"] as const) { // 2.1.21 (P27): kary po meczu za dyskryminację (UEFA DR art. 14) — klub, którego sektor
    const i = (live!.incydenty ?? []).find((x) => x.dyskryminacja && x.sektor === sd); if (!i) continue;
    const t = karaDyskryminacjiUefa(s, sd === "gospodarzy" ? domId : goscId, sd === "gospodarzy", `${domId}|${goscId}`, i.min); if (t) wiad(s, t);
  } // 2.1.18: krok 3 procedury przeciw rasizmowi — UEFA DR art. 27 (spiker/bezpieczenstwo)
  s.niedostepni = nied;
  for (const [id, [k0, zw0]] of snap) { const z = s.zawodnicy[id]; if (z) { z.kartki = k0; z.zawieszenie = zw0; } }
  // dogrywka i karne (dwumecz: suma bramek; finał: jeden mecz) — bez goli na wyjeździe
  let dg = false; let kk: [number, number] | undefined;
  if (k.decydujacy) {
    const [ad, ag] = k.agregat ?? [0, 0];
    if (liveOk) {
      dg = live!.polowa >= 3;
      if (live!.karne?.zwyciezca) { let a = live!.karne.d.filter(Boolean).length, b = live!.karne.g.filter(Boolean).length; if (live!.karne.zwyciezca === "dom" && a <= b) a = b + 1; if (live!.karne.zwyciezca === "gosc" && b <= a) b = a + 1; kk = [a, b]; }
      else if (ad + w.gd === ag + w.gg) { kk = [5, 4]; } // zabezpieczenie: zapis bez serii karnych
    } else if (ad + w.gd === ag + w.gg) {
      dg = true; const R = rng(sz.ziarno, m.id, "dogrywka");
      const [ld, lg] = lambdy(silaKlubu(s, domId), silaKlubu(s, goscId), !!m.neutr);
      w = { ...w, gd: w.gd + poisson(ld / 3, R), gg: w.gg + poisson(lg / 3, R) };
      wiad(s, `⏱ Dogrywka 2×15 min — UEFA: szósta zmiana dozwolona w dogrywce.`);
      if (ad + w.gd === ag + w.gg) { const p = Math.max(0.35, Math.min(0.65, 0.5 + 0.008 * (silaKlubu(s, domId) - silaKlubu(s, goscId)))); const wy = 3 + Math.floor(R() * 3), pr = Math.max(1, wy - 1 - (R() < 0.35 ? 1 : 0)); kk = R() < p ? [wy, pr] : [pr, wy]; }
    }
  }
  // osobna ewidencja kartek UEFA
  for (const id of pauzuja) kart.pauza[id] = Math.max(0, (kart.pauza[id] ?? 0) - 1);
  const mojeId = new Set(s.kluby[moj].zawodnicy); const zol: [number, number] = [0, 0], cz: [number, number] = [0, 0];
  for (const e of w.zdarzenia ?? []) {
    if (e.typ === "zolta" || e.typ === "czerwona") (e.typ === "zolta" ? zol : cz)[e.klubId === domId ? 0 : 1]++;
    if (!e.zawodnikId || !mojeId.has(e.zawodnikId)) continue;
    const z = s.zawodnicy[e.zawodnikId];
    if (e.typ === "czerwona") { kart.pauza[e.zawodnikId] = (kart.pauza[e.zawodnikId] ?? 0) + 1; wiad(s, `🟥 ${z?.imie} ${z?.nazwisko}: czerwona kartka w meczu UEFA — pauza w najbliższym meczu europejskim (Komisja Dyscyplinarna UEFA może ją wydłużyć).`); continue; }
    if (e.typ !== "zolta") continue;
    const n = (kart.zolte[e.zawodnikId] = (kart.zolte[e.zawodnikId] ?? 0) + 1);
    if (pauzaZaZolta(n, ligowa)) { kart.pauza[e.zawodnikId] = (kart.pauza[e.zawodnikId] ?? 0) + 1; wiad(s, `🟨 ${z?.imie} ${z?.nazwisko}: ${n}. żółta kartka w rozgrywkach UEFA — pauza w najbliższym meczu europejskim.`); }
  }
  // obsada UEFA (generatorSedziow) zamiast krajowej
  const o = sedziaUefa(sz, m); if (o) w = { ...w, sedzia: { ...o.wynik, var: varWMeczu(m.r, m.e) } };
  const sedziaTxt = o ? `${imieINazwisko(o.glowny)} (${o.kraj})` : undefined;
  // relacja, oceny, prasa, archiwum, konferencja
  // paczka P3: pierwszy występ w Lidze Mistrzów od fazy ligowej (naszywka „debiut” — engine/debiutLM), także z ławki
  if (m.r === "LM" && ligowa && sz.rok >= DEBIUT_LM_OD) zapiszWystepyLM(s, wystapili(mojSklad, w.zdarzenia, moj), m.data);
  s.ostatnieOceny = mojSklad.map((id) => ({ id, ocena: s.zawodnicy[id]?.ocenaMeczu ?? 0 })); w.oceny = s.ostatnieOceny.map((x) => ({ ...x, ocena: Math.round(x.ocena * 10) / 10 }));
  const etapTxt = m.e === "LP" ? `faza ligowa, ${m.md}. kolejka` : `${nazwaEtapu(m.r, m.e)}${m.n === 1 ? ", 1. mecz" : m.n === 2 ? ", rewanż" : ""}`;
  s.relacjaPuchar = { w, nazwa: `${NAZWA_R[m.r]} — ${etapTxt}`, licznik: s.licznikDni ?? 0, sezon: s.sezon };
  const my = uSiebie ? w.gd : w.gg, oni = uSiebie ? w.gg : w.gd;
  try { poMeczu(s, w, null); } catch { /* prasa/archiwum — bez wpływu na wynik */ }
  wpiszMeczTrenera(s, my, oni); // bilans trenera = archiwum meczów (rekordy kariery)
  try { generujKonferencje(s, my, oni, false, w); } catch { /* konferencja UEFA */ }
  const kl = s.kluby[moj]; kl.renoma = Math.min(1, kl.renoma + (my > oni ? 0.004 : my === oni ? 0.002 : 0.001));
  if (s.zaufanieKibicow != null) s.zaufanieKibicow = Math.max(0, Math.min(100, s.zaufanieKibicow + (my > oni ? 2 : my < oni ? -1 : 0)));
  if (!liveOk && (m.widzowie ?? 0) > 0) { // PK38: oprawy także w meczu rozegranym bez oglądania (na żywo układa je MeczNaZywo); kary UEFA liczy uzupelnijMecz — tu sam pokaz
    const kd = s.kluby[domId], kg = s.kluby[goscId], zakaz = !uSiebie && zakazWyjazduUefa(s, moj);
    if (kd && kg) for (const p of planOpraw(s, kd, kg, { derby: null, zgoda: null, puchar: true, final: m.e === "F", gosci: zakaz ? 0 : Math.round(kd.pojemnosc * 0.05), silaD: kulturaTrybun(s, kd).pirotechnika, silaG: kulturaTrybun(s, kg).pirotechnika, widzowie: m.widzowie })) if ((p.sektor === "gospodarzy") === uSiebie) wiad(s, `🎆 ${p.min >= 46 ? "Po przerwie — " : ""}Oprawa naszych kibiców (${NAZWA_R[m.r]}): ${p.o.opis}`); }
  if (!uSiebie && m.e !== "F" && zakazWyjazduUefa(s, moj)) wiad(s, `🚫 Wyjazd kibiców: zakaz UEFA — bez biletów do sektora gości na ten mecz.`);
  else if (!uSiebie && m.e !== "F") { const kr = klubPoId(rk); const pojR = kr?.pojemnosc ?? s.kluby[rywId]?.pojemnosc ?? 20000; const sektor = Math.ceil(pojR * ZASADY_MECZU.sektorGosci); const jedzie = Math.min(sektor, Math.round(sektor * (0.3 + Math.random() * 0.7))); wiad(s, `🚌 Wyjazd kibiców: ${jedzie.toLocaleString("pl-PL")} ${odmSlowo(jedzie, "fan", "fanów", "fanów")} w sektorze gości (UEFA: min. 5% pojemności = ${sektor.toLocaleString("pl-PL")} ${odmSlowo(sektor, "miejsce", "miejsca", "miejsc")}, bilet maks. ${ZASADY_MECZU.maksBiletGosci} €).`); }
  const rywN = sz.uczestnicy[rk]?.nazwa ?? s.kluby[rywId]?.nazwa;
  wiad(s, `⭐ ${NAZWA_R[m.r]} (${etapTxt}): ${s.kluby[domId].nazwa} — ${s.kluby[goscId].nazwa} ${w.gd}:${w.gg}${dg ? " po dogrywce" : ""}${kk ? ` (karne ${kk[0]}:${kk[1]})` : ""}${liveOk ? " — obejrzany na żywo" : ""}.${sedziaTxt ? ` Sędzia: ${sedziaTxt}.` : ""}`);
  void rywN;
  const zt = kompaktZdarzen(w.zdarzenia ?? [], domId); // karta meczu: relacja z nazwiskami i kartkami (ui/mecz/KartaMeczuEuro)
  const strz: [number, 0 | 1, string][] = [];
  for (const e of w.zdarzenia ?? []) if (e.typ === "gol" || e.typ === "samoboj") { const z = s.zawodnicy[e.zawodnikId]; const strona: 0 | 1 = e.klubId === domId ? 0 : 1; strz.push([e.min, strona, e.typ === "samoboj" || !z ? "samobójczy" : imieN(z.imie, z.nazwisko)]); }
  return { gd: w.gd, gg: w.gg, ...(dg ? { dg } : {}), ...(kk ? { k: kk } : {}), zolte: zol, czerwone: cz, ...(sedziaTxt ? { sedzia: sedziaTxt } : {}), ...(strz.length ? { strz } : {}), ...(zt ? { zt } : {}), ids: [domId, goscId] };
}

// ——————————————————————— premie, wiadomości, widok s.europa ———————————————————————
function ksieguj(s: StanGry, sz: SezonUefa) {
  const k = sz.mojKlub; if (!k || sz.pozno) return;
  const id = idGry(k); const kl = id ? s.kluby[id] : undefined; if (!kl || id !== s.mojKlub) return;
  const lista = sz.premie[k] ?? []; const w = (sz.wyplacono ??= {}); const od = w[k] ?? 0; if (od >= lista.length) return;
  const nowe = lista.slice(od); w[k] = lista.length;
  const suma = nowe.reduce((a, p) => a + p.eur, 0); const zlote = zl(suma);
  kl.kasa += zlote;
  wiad(s, `💶 Premie UEFA: ${fmtEur(suma)} (${zlote.toLocaleString("pl-PL")} zł) — ${nowe.map((p) => p.za.replace(/^(Liga \S+) — /, "")).slice(0, 4).join("; ")}${nowe.length > 4 ? "…" : ""}.`);
  for (const p of nowe) {
    if (/udział w fazie ligowej/.test(p.za)) { kl.renoma = Math.min(1, kl.renoma + 0.02); s.zarzad = Math.min(100, s.zarzad + 5); }
    else if (/1\/8 finału|Ćwierćfinał|Półfinał/.test(p.za)) { kl.renoma = Math.min(1, kl.renoma + 0.01); s.zarzad = Math.min(100, s.zarzad + 3); }
    else if (/zwycięstwo w finale/.test(p.za)) {
      kl.renoma = Math.min(1, kl.renoma + 0.1); s.zarzad = Math.min(100, s.zarzad + 25);
      const r = (Object.keys(NAZWA_R) as Rozg[]).find((x) => p.za.startsWith(NAZWA_R[x]))!;
      s.historia.push({ sezon: s.sezon, liga: NAZWA_R[r], miejsce: 1, wynik: "mistrz" });
    }
  }
}
function doWiadomosci(s: StanGry, sz: SezonUefa) {
  const od = sz.wyslano ?? 0; if (od >= sz.dziennik.length) { sz.wyslano = sz.dziennik.length; return; }
  const moj = s.kluby[s.mojKlub]?.nazwa ?? "\u0000";
  for (const w of sz.dziennik.slice(od)) if ((w.pl && (w.tekst.includes(moj) || /^(🏆|📊)/.test(w.tekst))) || /^🏁/.test(w.tekst)) { if (!(sz.mojKlub && /^⚽/.test(w.tekst) && w.tekst.includes(moj))) wiad(s, w.tekst); }
  sz.wyslano = sz.dziennik.length;
}
const LEGACY: Partial<Record<string, string>> = { Q1: "1. runda eliminacji", Q2M: "2. runda eliminacji", Q2L: "2. runda eliminacji", Q3M: "3. runda eliminacji", Q3L: "3. runda eliminacji", POM: "Runda play-off eliminacji", POL: "Runda play-off eliminacji", LP: "Faza ligowa", KPO: "Runda play-off fazy pucharowej", R16: "1/8 finału", QF: "Ćwierćfinał", SF: "Półfinał", F: "FINAŁ" };
const IDX: Partial<Record<string, number>> = { Q1: 0, Q2M: 0, Q2L: 0, Q3M: 1, Q3L: 1, POM: 2, POL: 2, LP: 3, KPO: 4, R16: 5, QF: 6, SF: 7, F: 8 };
function euroRywal(sz: SezonUefa, k: string, s: StanGry): EuroRywal {
  const kl = klubPoId(k); const u = sz.uczestnicy[k]; const id = idGry(k); const pl = id ? s.kluby[id] : undefined;
  return { nazwa: u?.nazwa ?? k, kraj: nazwaKraju(u?.kraj ?? ""), miasto: kl?.miasto ?? pl?.miasto ?? "", stadion: kl?.stadion ?? pl?.stadion ?? "", pojemnosc: kl?.pojemnosc ?? pl?.pojemnosc ?? 0, zalozony: kl?.zalozony ?? 0, kolor: kl?.barwy?.[0] ?? "#1f3c88", kolor2: kl?.barwy?.[1] ?? "#ffffff" };
}
/** Widok s.europa (stare UI, sponsorzy, dziennik, Puchar Polski) z danych generatora. */
export function synchronizujEuropa(s: StanGry, sz: SezonUefa) {
  if (sz.pozno) return;
  const k = sz.mojKlub;
  if (!k) { if (s.europa) s.europa = undefined; return; }
  const sciezka: NonNullable<Europa["sciezka"]> = []; let ost: { r: Rozg; e: string } = sz.uczestnicy[k].start!;
  const pary = ROZG.flatMap((r) => Object.values(sz.rozg[r].pary).flat().filter((p) => p!.a === k || p!.b === k).map((p) => p!));
  const pierwszy = (p: (typeof pary)[number]) => sz.mecze[p.mecze[0]]?.data ?? "";
  pary.sort((a, b) => pierwszy(a).localeCompare(pierwszy(b)));
  let lpPo = false;
  for (const p of pary) {
    if (sz.rozg[p.r].wejscia.LP?.includes(k) && !lpPo && (IDX[p.e] ?? 0) > 3) { lpPo = true; sciezka.push(lpWpis(sz, p.r, k)); }
    ost = { r: p.r, e: p.e };
    const ryw = p.a === k ? p.b : p.a;
    if (!p.zw) continue;
    const m1 = sz.mecze[p.mecze[0]];
    sciezka.push({ nazwa: LEGACY[p.e] ?? p.e, przeciwnik: sz.uczestnicy[ryw]?.nazwa ?? ryw, wynik: wynikPary(sz, p).replace(/^(\d+):(\d+)/, (_, a, b) => (p.a === k ? `${a}:${b}` : `${b}:${a}`)), awans: p.zw === k, uSiebie: m1?.d === k, dane: euroRywal(sz, ryw, s), sedzia: m1?.sedzia });
  }
  const lpR = ROZG.find((r) => sz.rozg[r].wejscia.LP?.includes(k));
  if (lpR && !lpPo && sz.rozg[lpR].ranking) sciezka.push(lpWpis(sz, lpR, k));
  if (lpR && (IDX[ost.e] ?? 0) < 3) ost = { r: lpR, e: "LP" };
  const r = (lpR && (IDX[ost.e] ?? 0) <= 3 ? lpR : ost.r) as Rozg;
  const st = sz.rozg[r];
  const faza: Europa["faza"] = st.mistrz === k ? "zdobyty" : sz.odpadl[k] ? "odpadl" : "w_toku";
  const nast = Object.values(sz.mecze).filter((m) => m.gd == null && (m.d === k || m.g === k)).sort((a, b) => a.data.localeCompare(b.data))[0];
  const ryw = nast ? (nast.d === k ? nast.g : nast.d) : undefined;
  // harmonogram: kolejki ligowe tygodni z meczami UEFA (generatorPucharow omija je przy terminach Pucharu Polski)
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; const kal = kalendarzSzczebla(lg?.nazwa ?? "", lg?.poziom ?? 1); const n = lg?.terminarz.length ?? 0;
  const daty = Array.from({ length: n }, (_, i) => iso(dateKolejki(s.sezon, n, i, kal)));
  const harm = [...new Set(Object.values(sz.mecze).filter((m) => m.d === k || m.g === k).map((m) => daty.findIndex((d) => d >= m.data)).filter((x) => x >= 0))];
  const lpM = lpR ? (sz.rozg[lpR].lpMecze ?? []).map((id) => sz.mecze[id]).filter((m) => m && (m.d === k || m.g === k)).sort((a, b) => (a.md ?? 0) - (b.md ?? 0)) : [];
  const tab = lpR ? (sz.rozg[lpR].tabela ?? tabelaLP(sz, lpR)) : undefined; const wiersz = tab?.find((x) => x.k === k);
  s.europa = {
    rozgrywki: r, faza, runda: IDX[nast?.e ?? ost.e] ?? 0, przeciwnik: ryw ? sz.uczestnicy[ryw]?.nazwa ?? null : null, ...(ryw ? { przeciwnikDane: euroRywal(sz, ryw, s) } : {}),
    nazwaRundy: LEGACY[nast?.e ?? ost.e] ?? "", harmonogram: harm,
    ...(lpM.length ? { fazaLigowa: lpM.map((m) => ({ przeciwnik: sz.uczestnicy[m.d === k ? m.g : m.d]?.nazwa ?? "", wynik: m.gd == null ? `${m.data.slice(8)}.${m.data.slice(5, 7)} ${m.godz}` : m.d === k ? `${m.gd}:${m.gg}` : `${m.gg}:${m.gd}`, uSiebie: m.d === k, dane: euroRywal(sz, m.d === k ? m.g : m.d, s), ...(m.sedzia ? { sedzia: m.sedzia } : {}) })), pktLigowe: wiersz?.pkt ?? 0, miejsceLigowe: tab ? tab.findIndex((x) => x.k === k) + 1 : 0 } : {}),
    sciezka, zGeneratora: true,
  };
}
function lpWpis(sz: SezonUefa, r: Rozg, k: string) {
  const t = sz.rozg[r].tabela ?? tabelaLP(sz, r); const i = t.findIndex((x) => x.k === k); const w = t[i];
  return { nazwa: "Faza ligowa", przeciwnik: `${rywaleLP(sz, r, k).length} rywali`, wynik: w ? `${w.z}Z ${w.r}R ${w.p}P · ${w.pkt} pkt · ${i + 1}. miejsce` : "—", awans: i >= 0 && i < 24, uSiebie: true };
}

/** Informacja o meczu UEFA (rozgrywki, etap) — dla generatora strojów/herbów i transmisji. */
export function infoMeczu(sz: SezonUefa, m: MeczU) {
  return { rozgrywki: m.r, nazwa: NAZWA_R[m.r], etap: m.e, nazwaEtapu: nazwaEtapu(m.r, m.e), neutralny: !!m.neutr, final: m.e === "F" ? finalSezonu(m.r, sz.rok, sz.finaly) : undefined, wynik: tekstWyniku(m) };
}
