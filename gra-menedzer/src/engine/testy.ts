import { rozmowaKontraktowa } from "./generatorRozmow/kontrakty";
import { ostatniKlub, zapiszTransfer } from "./rejestrTransferow";
import { zakazTransferow } from "./wydzialGier";
// Zawodnicy na testach (realia niższych lig, IV liga → klasa B). Testowani to WOLNI zawodnicy (wolna karta):
// klub bierze ich na okres próbny, poznaje prawdziwą jakość STOPNIOWO (przedział szacunkowy zwęża się z
// obserwacjami/treningiem), skaut dodaje werdykt — po kilkunastu tygodniach decyzja: podpisz albo odeślij.
import { los, losInt, szansa, wybierz, odm } from "./losuj";
import { dlugoscKontraktu, generujKariere, KADRA, kontraktTyp, nowyZawodnik, pensjaDla, przejscieDoKlubu, zakresUmiej } from "./swiat";
import { poziomSztabu } from "./sztab";
import { NARODOWOSCI } from "../data/narodowosci";
import { zlozOferte } from "./transfery";
import { oknoTransferowe } from "./kalendarz";
import type { Pozycja, StanGry, Zawodnik } from "./types";
import { rozwinAtrybuty } from "./atrybuty";
import { imieINazwisko } from "./odmiana";
import { blokadaZgloszenia } from "./kadryLimity/zgloszenie";

const POZIOM_TESTY_MIN = 1; // testy na każdym szczeblu (Ekstraklasa: zagraniczni i bezrobotni zawodowcy; niżej: lokalni bez klubu)
const klamp = (x: number) => Math.max(1, Math.min(99, Math.round(x)));
function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); }
function kolejekSezonu(s: StanGry): number { return s.ligi[s.kluby[s.mojKlub].poziom - 1]?.terminarz.length ?? 30; }

/** Czy mój klub może teraz testować (niższa liga + otwarte okno transferowe). */
export function mozeTesty(s: StanGry): boolean {
  const p = s.kluby[s.mojKlub]?.poziom ?? 1;
  // Testowani to zawodnicy bez przynależności klubowej — można ich sprawdzać i rejestrować także poza oknem (FIFA RSTP art. 6 ust. 1).
  void oknoTransferowe; void kolejekSezonu;
  return p >= POZIOM_TESTY_MIN && !s.koniecSezonu;
}
/** Limit jednoczesnych testowanych (rośnie ze skautem w sztabie). */
export function limitTestow(s: StanGry): number { return 2 + poziomSztabu(s, "skaut"); }
export function ileTestowanych(s: StanGry): number { return (s.kluby[s.mojKlub].testowani ?? []).length; }

/** Szerokość przedziału szacunku wg liczby obserwacji i poziomu skauta (mniej = dokładniej). */
function szerokosc(obs: number, skaut: number): number {
  return Math.max(0, 8 - skaut - Math.floor(obs * 1.3));
}
function ustawBand(z: Zawodnik, obs: number, skaut: number) {
  const w = szerokosc(obs, skaut);
  z.test = { do: z.test?.do ?? 0, sezon: z.test?.sezon, obs, min: klamp(z.umiej - w), max: klamp(z.umiej + w), werdykt: werdyktTekst(z, w) };
}
function werdyktTekst(z: Zawodnik, w: number): string {
  if (w > 5) return "za wcześnie na ocenę";
  const zapas = z.potencjal - z.umiej;
  if (w > 2) return zapas >= 12 ? "ciekawy materiał, trzeba sprawdzić" : "do obejrzenia";
  // pewna ocena
  if (zapas >= 14 && z.wiek <= 21) return "🌟 perełka — brać!";
  return zapas >= 8 ? "rokuje, wart kontraktu" : "solidny do kadry";
}

/** Czytelny raport z testów. */
export function raportTestu(z: Zawodnik): string {
  if (!z.test) return "";
  const pewnosc = z.test.max - z.test.min <= 2 ? "ocena pewna" : z.test.max - z.test.min <= 5 ? "wstępna ocena" : "pierwsze wrażenie";
  return `Szac. OVR ${z.test.min}–${z.test.max} (${pewnosc}) · obserwacje: ${z.test.obs} · ${z.test.werdykt ?? ""}`;
}

/** Odświeża pulę kandydatów na testy (wolni zawodnicy pasujący do szczebla + lokalni bez klubu). */
export function odswiezRynekTestow(s: StanGry): void {
  const moj = s.kluby[s.mojKlub];
  if (!mozeTesty(s)) { return; }
  if (s.testRynek && s.testRynek.length >= 6) return;
  s.testRynek ??= [];
  const skaut = poziomSztabu(s, "skaut");
  const [lo, hi] = zakresUmiej(moj.poziom);
  // 1) wolni zawodnicy z rynku pasujący poziomem
  const odrzuceni = odrzuceniNaTesty(s);
  const wolni = s.wolni.filter((id) => { const z = s.zawodnicy[id]; return z && !odrzuceni.has(id) && z.umiej >= lo - 8 && z.umiej <= hi + 2; });
  for (const id of wolni.slice(0, 5)) {
    if (s.testRynek.includes(id)) continue;
    s.wolni = s.wolni.filter((x) => x !== id);
    ustawBand(s.zawodnicy[id], 0, skaut);
    s.testRynek.push(id);
  }
  // 1b) #152 zawodnik z wyższej ligi po ciężkiej kontuzji, bez klubu — szuka miejsca, żeby odbudować formę (typowe testy „na odbudowę”)
  if (moj.poziom >= 3 && s.testRynek.length < 8 && szansa(0.25)) {
    const z = nowyZawodnik(s, Math.max(1, moj.poziom - 2), wybierz(KADRA) as Pozycja, { wiek: losInt(24, 31) });
    z.klubId = null; z.kontraktTyp = "amator"; z.pensja = 0; z.numer = 0; z.kariera = [];
    z.urazy = (z.urazy ?? 0) + losInt(1, 2); z.kondycja = losInt(60, 72); z.forma = -2; rozwinAtrybuty(z, -losInt(2, 5)); // brak rytmu meczowego po urazie
    (z as Zawodnik & { poKontuzji?: string }).poKontuzji = wybierz(["zerwane więzadło krzyżowe", "złamanie kości śródstopia", "uraz Achillesa", "uszkodzenie łąkotki"]);
    ustawBand(z, 0, skaut);
    s.testRynek.push(z.id);
  }
  // 2) dopełnij lokalnymi zawodnikami bez klubu (wolna karta)
  while (s.testRynek.length < 8) {
    const z = nowyZawodnik(s, moj.poziom, wybierz(KADRA) as Pozycja, szansa(0.4) ? { mlody: true } : {});
    // wyżej (Ekstraklasa–II liga) na testy często przyjeżdżają obcokrajowcy bez klubu
    if (moj.poziom <= 3 && szansa(0.45)) { const n = wybierz(NARODOWOSCI.filter((x) => x.kraj !== "Polska")); z.kraj = n.kraj; z.imie = wybierz(n.imiona); z.nazwisko = wybierz(n.nazwiska); }
    z.klubId = null; z.kontraktTyp = "amator"; z.pensja = 0; z.numer = 0; z.kariera = [];
    ustawBand(z, 0, skaut);
    s.testRynek.push(z.id);
  }
}

/** Lista kandydatów na testy (do UI). */
export function rynekTestow(s: StanGry): Zawodnik[] {
  return (s.testRynek ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
}

/** Weź zawodnika na testy. */
export function wezNaTesty(s: StanGry, id: string): string | null {
  if (!mozeTesty(s)) return "Testy są możliwe w trakcie sezonu i okresu przygotowawczego (nie po zakończeniu rozgrywek).";
  if (ileTestowanych(s) >= limitTestow(s)) return `Limit testowanych (${limitTestow(s)}). Zatrudnij skauta albo zakończ inny test.`;
  const z = s.zawodnicy[id];
  if (!z || !(s.testRynek ?? []).includes(id)) return "Ten zawodnik nie jest już dostępny na testy.";
  if (z.klubId) return `${imieINazwisko(z)} ma już klub.`;
  s.testRynek = (s.testRynek ?? []).filter((x) => x !== id);
  s.wolni = s.wolni.filter((x) => x !== id); // na testach u Ciebie — inne kluby go nie podpiszą w tym czasie
  s.kluby[s.mojKlub].testowani = [...(s.kluby[s.mojKlub].testowani ?? []), id];
  const skaut = poziomSztabu(s, "skaut");
  z.test = { do: s.kolejka + losInt(8, 12), sezon: s.sezon, obs: 0, min: klamp(z.umiej - szerokosc(0, skaut)), max: klamp(z.umiej + szerokosc(0, skaut)), werdykt: werdyktTekst(z, szerokosc(0, skaut)) };
  wiad(s, `🧪 ${rozmowaKontraktowa(s, "testStart", { z, klub: s.kluby[s.mojKlub], kolejki: z.test.do - s.kolejka, sluchacz: "menedzer" })}`);
  return null;
}

/** Co tydzień: testowani trenują/grają, ocena się wyostrza; po terminie — decyzja, a przy zwłoce odchodzą. */
export function rozwojTestow(s: StanGry): void {
  const moj = s.kluby[s.mojKlub];
  const skaut = poziomSztabu(s, "skaut");
  for (const id of [...(moj.testowani ?? [])]) {
    const z = s.zawodnicy[id];
    if (!z || !z.test) { moj.testowani = (moj.testowani ?? []).filter((x) => x !== id); continue; }
    z.test.obs++;
    if (z.umiej < z.potencjal) { rozwinAtrybuty(z, los(0, 0.4)); } // lekko się ogrywa
    const doKol = z.test.do;
    ustawBand(z, z.test.obs, skaut);
    if (s.kolejka === doKol) wiad(s, `🧪 ${rozmowaKontraktowa(s, "testKoniec", { z, klub: moj, raport: raportTestu(z), sluchacz: "menedzer" })}`);
    else if (((z.test.sezon ?? s.sezon) !== s.sezon || s.kolejka > z.test.do + 4) && !(s.negocjacje ?? []).some((n) => n.zawodnikId === id && n.etap !== "zakonczona" && n.etap !== "zerwana")) { // zwłoka = zawodnik szuka klubu gdzie indziej
      moj.testowani = (moj.testowani ?? []).filter((x) => x !== id);
      z.test = undefined;
      if (!z.klubId && !s.wolni.includes(id)) s.wolni.push(id);
      wiad(s, `🚪 ${rozmowaKontraktowa(s, "testOdchodzi", { z, klub: moj, sluchacz: "menedzer" })}`);
    }
  }
}

/** Podpisanie testowanego = pełne negocjacje (oczekiwania zawodnika/agenta, rundy, kontry, badania, rejestracja w Extranecie).
 *  Testowany jest bez klubu, więc zwykle skromniejszy w żądaniach; „perełka" wie, ile jest warta. */
export function podpiszZTestow(s: StanGry, id: string): string | null {
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";
  const moj = s.kluby[s.mojKlub];
  if (!(moj.testowani ?? []).includes(id)) return "Ten zawodnik nie jest na testach.";
  const z = s.zawodnicy[id];
  { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return bl; } // kadryLimity: limit zgłoszeń szczebla
  if ((z.test?.obs ?? 0) < 1) return "Za wcześnie — obejrzyj go przynajmniej na jednym treningu/sparingu.";
  const b = zlozOferte(s, id, { kwota: 0, pensja: pensjaDla(z.umiej, moj.poziom, s), lata: Math.min(z.wiek < 18 ? 3 : 5, dlugoscKontraktu(moj.poziom, false, z.wiek)) }, { zrodlo: "testy" });
  if (b) return b;
  wiad(s, `🤝 Rozmowy kontraktowe z testowanym ${imieINazwisko(z)}${z.agent ? ` (agent: ${z.agent})` : ""} — oczekiwania jutro (Transfery → Negocjacje).`);
  return null;
}
void ostatniKlub; void zapiszTransfer; void generujKariere; void kontraktTyp; void przejscieDoKlubu;

/** Odeślij testowanego (wraca na rynek wolnych). */
export function odeslijZTestow(s: StanGry, id: string): void {
  const moj = s.kluby[s.mojKlub];
  if (!(moj.testowani ?? []).includes(id)) return;
  moj.testowani = (moj.testowani ?? []).filter((x) => x !== id);
  const z = s.zawodnicy[id];
  zapamietajOdrzuconego(s, id); // decyzja gracza: odesłany nie wraca na listę „Dostępni na testy” (PK107)
  if (z) { z.test = undefined; if (!z.klubId) { if (!s.wolni.includes(id)) s.wolni.push(id); } }
}

/** Sprząta pulę rynku testów (gdy okno zamknięte) — kandydaci wracają na rynek wolnych. */
export function sprzatnijRynekTestow(s: StanGry): void {
  if (mozeTesty(s) || !s.testRynek?.length) return;
  for (const id of s.testRynek) { const z = s.zawodnicy[id]; if (z) { z.test = undefined; if (!s.wolni.includes(id)) s.wolni.push(id); } }
  s.testRynek = [];
}

/** Obserwacje testowanych w okresie przygotowawczym (trening = pół obserwacji, sparing/mecz testowy = pełna). */
export function obserwujTestowanych(s: StanGry, ile: number): string[] {
  const moj = s.kluby[s.mojKlub];
  const skaut = poziomSztabu(s, "skaut");
  const out: string[] = [];
  for (const id of moj.testowani ?? []) {
    const z = s.zawodnicy[id]; if (!z || !z.test) continue;
    const przed = (z.test.max - z.test.min);
    z.test.obs += ile;
    ustawBand(z, Math.floor(z.test.obs), skaut);
    if (z.test.max - z.test.min < przed) out.push(`🧪 ${imieINazwisko(z)}: ${raportTestu(z)}`);
  }
  return out;
}

/** Zawodnicy odrzuceni przez gracza (z listy testów albo wyróżnionych w okresie przygotowawczym) — nie wracają już na żadną z tych list.
 *  Trzymane w zapisie (`_odrzTesty`, stare zapisy z polem `sezon` działają — pole jest ignorowane); limit 2000 ostatnich. */
export function odrzuceniNaTesty(s: StanGry): Set<string> {
  return new Set((s as unknown as { _odrzTesty?: { ids: string[] } })._odrzTesty?.ids ?? []);
}
function zapamietajOdrzuconego(s: StanGry, id: string): void {
  const odr = ((s as unknown as { _odrzTesty?: { sezon?: number; ids: string[] } })._odrzTesty ??= { ids: [] });
  if (!odr.ids.includes(id)) odr.ids.push(id);
  if (odr.ids.length > 2000) odr.ids.splice(0, odr.ids.length - 2000);
}
/** Odrzucenie kandydata na testy — znika z listy i już nie wraca (ani na testy, ani wśród wyróżnionych); zostaje wolnym zawodnikiem dla innych klubów. */
export function odrzucKandydata(s: StanGry, id: string): void {
  s.testRynek = (s.testRynek ?? []).filter((x) => x !== id);
  if (s.okres?.kandydaci) s.okres.kandydaci = s.okres.kandydaci.filter((x) => x !== id);
  zapamietajOdrzuconego(s, id);
  // wyróżniony ze sparingu, który już jest u Ciebie na testach (wzięty z listy „Dostępni na testy”) — odrzucenie z listy wyróżnionych nie przerywa testu
  if ((s.kluby[s.mojKlub]?.testowani ?? []).includes(id)) return;
  const z = s.zawodnicy[id]; if (!z) return;
  z.test = undefined;
  if (!z.klubId && !s.wolni.includes(id)) s.wolni.push(id);
}
/** Odrzuca wszystkich obecnych kandydatów (lista odświeży się nowymi w kolejnych dniach). */
export function odrzucWszystkichKandydatow(s: StanGry, ids: string[]): void { for (const id of ids) odrzucKandydata(s, id); }
