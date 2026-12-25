// P78 (audyt) — sprzedaż „z przymusu”: klub prowadzony przez trenera AI, któremu dług, brak kasy albo zagrożona licencja
// każą zebrać pieniądze, w oknie transferowym sam sprzedaje zawodników. Jeden silnik: ta sama funkcja dla klubów AI i klubu
// postaci w karierze zawodnika (prowadzi go AI); menedżer-gracz dostaje tylko ostrzeżenie zarządu — decyzja należy do niego
// (nadzorFinansowy nie przewiduje przymusowej sprzedaży: środki kontroli to zakaz rejestracji / zakaz transferów).
//
// Sygnał — z istniejących modułów, bez nowych progów prawnych:
//  • nadzorFinansowy: zaległość wobec zawodników (`zaleglosc`, RSTP FIFA art. 12bis), zakaz rejestracji (RSTP art. 24),
//    zakaz transferów w nadzorze (PLE pkt 6.2.4 b), postępowanie restrukturyzacyjne / upadłość (`upad`);
//  • licencja (szczeble 1–4, `zLicencja`): kryterium F.09 — brak przeterminowanych zobowiązań wobec zawodników, klubów
//    i ZUS/US na 30 września (Podręcznik Licencyjny PZPN 2026/27, pkt 12.19.9–12.19.10; UEFA CL&FSR — „no overdue payables”);
//  • dług ponad PRZYMUS.progDlugu rocznych przychodów planu (generatorFinansow) — MODEL.
// Droga sprzedaży — istniejące moduły: za granicę `generatorRynku/zagranica` (kandydatWyjazdu, kierunekWyjazdu,
// kwotaZagraniczna, wyjazdZaGranice), w kraju `kadryLimity/ai.sprzedajKrajowo` (cele, realnyTransfer, warunkiAI,
// wykonajTransferAI). Ograniczenia: minimum kadry (pełny protokół), minimum pozycji, dwóch bramkarzy (B5), 8 Polaków (B3,
// blokadaOdejsciaPolaka), wymóg młodzieżowca, lista zgłoszeń i zakaz rejestracji kupca (blokadaZgloszenia).
// Bez losowań z globalnego strumienia (aiKlubu/README): los z klucza (klub, dzień) — losStalyTr.
import type { Klub, StanGry, Zawodnik } from "../types";
import { stanNF, zaleglosc, zLicencja } from "../nadzorFinansowy";
import { budzetKlubu } from "../generatorFinansow/budzet";
import { stanEkonomii } from "../generatorFinansow/rozliczenie";
import { koncowkaOkna, oknoSzczebla } from "../generatorRynku/okna";
import { wiesc } from "../generatorRynku/stan";
import { doKierunku, kandydatWyjazdu, kierunekWyjazdu, kwotaZagraniczna, wyjazdZaGranice } from "../generatorRynku/zagranica";
import { MIN_POZ, sprzedajKrajowo } from "../kadryLimity/ai";
import { chronionyBramkarzAI } from "../kadryLimity/bramkarze";
import { przepisyKadry } from "../kadryLimity/przepisy";
import { blokadaZgloszenia } from "../kadryLimity/zgloszenie";
import { blokadaOdejsciaPolaka } from "../mecz";
import { kadraProtokolu } from "../zmiany";
import { chronieniZawodnicy, liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { maPrawoGracza } from "../rynekTransferowy/operacje";
import { losStalyTr } from "../rynekTransferowy/stan";
import { miejsceWKadrze } from "../rynekRealia";
import { pozyskanyWTymSezonie } from "../aktualizacjaSwiata";
import { wypozyczeniZZagr } from "../przepisyKadrowe/stan";
import { dopKlubu, imieINazwisko, zKlubu } from "../odmiana";
import { zl } from "../losuj";

/** MODEL (bez źródła): próg długu (ułamek rocznych przychodów planu), od którego klub sprzedaje bez sygnału nadzoru;
 *  „głęboki” dług (wtedy także zawodnicy z podstawowej XI); ułamek ceny przy sprzedaży z przymusu (kupiec wie, że klub
 *  musi sprzedać — taniej niż wyprzedaż nadmiaru 0,75 w kadryLimity/ai); najwyżej tyle sprzedaży na klub w jednym oknie;
 *  szansa dnia (sprzedaże rozłożone w oknie), w ostatnich dniach okna — pewna. */
export const PRZYMUS = { progDlugu: 0.10, gleboki: 0.25, rabat: 0.7, maxNaOkno: 3, szansaDnia: 0.25 } as const;
/** Podstawowa XI wg pozycji (jak rynekRealia: wSkladzie) — „zawodnik kluczowy”. */
const SKLAD: Record<string, number> = { BR: 1, OBR: 4, POM: 4, NAP: 2 };

export type PowodPrzymusu = "upadlosc" | "licencja" | "zaleglosci" | "dlug";
export interface PresjaSprzedazy { powod: PowodPrzymusu; dlug: number; przychody: number; gleboka: boolean }
/** Liczniki dla testera (nie są zapisywane). */
export const STAT_PRZYMUS = { sprzedaze: 0, zagranica: 0, kwota: 0, ostrzezenia: 0 };

/** Czy dług / zaległości zmuszają klub do sprzedaży (null = nie). Ta sama ocena dla każdego klubu. */
export function presjaSprzedazy(s: StanGry, k: Klub): PresjaSprzedazy | null {
  if (k.kasa >= 0) return null;
  const st = stanNF(s).kluby[k.id];
  const przychody = Math.max(1000, budzetKlubu(s, k).przychodyRazem);
  const dlug = -k.kasa, zal = zaleglosc(s, k) > 0;
  let powod: PowodPrzymusu | null = null;
  if (st?.upad) powod = "upadlosc";
  else if (st?.zakazLic != null || (zLicencja(k.poziom) && zal)) powod = "licencja";
  else if (st?.zakaz?.trwa || (st?.od != null && zal)) powod = "zaleglosci";
  else if (dlug > PRZYMUS.progDlugu * przychody) powod = "dlug";
  if (!powod) return null;
  return { powod, dlug, przychody, gleboka: powod === "upadlosc" || st?.zakazLic != null || dlug > PRZYMUS.gleboki * przychody };
}

const POWOD_TXT: Record<PowodPrzymusu, string> = {
  upadlosc: "klub jest w postępowaniu restrukturyzacyjnym i musi spłacić zawodników",
  licencja: "zaległości wobec zawodników zagrażają licencji",
  zaleglosci: "klub zalega zawodnikom z wypłatami",
  dlug: "klub tonie w długach",
};

/** Kandydaci do sprzedaży z przymusu w kolejności: najpierw drodzy rezerwowi (najwyższa pensja poza podstawową XI), kluczowi
 *  — tylko przy głębokim długu; z poszanowaniem minimum kadry, pozycji, bramkarzy, 8 Polaków i wymogu młodzieżowca. */
export function kandydaciPrzymusu(s: StanGry, k: Klub, gleboka: boolean): Zawodnik[] {
  const minKadra = Math.max(przepisyKadry(s, k.poziom).minimum, kadraProtokolu(s, k.poziom));
  if (k.zawodnicy.length <= minKadra) return [];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const chron = chronieniZawodnicy(s); const zZagr = wypozyczeniZZagr(s);
  const juniorzyGracza = new Set(s.kluby[s.mojKlub]?.juniorzy ?? []);
  const wym = wymogMlodziezowca(k.poziom, s.sciezka, s.ligi[k.poziom - 1]?.nazwa ?? "");
  const minMlodych = wym > 0 ? wym * 2 + 1 : 0; // jak porzadkujKadreAI
  const mlodych = kadra.filter((x) => liczySieJakoMlodziezowiec(x, k.poziom, s.sciezka)).length;
  const naPoz = (p: string) => kadra.filter((x) => x.poz === p).length;
  const out = kadra.filter((z) => !z.macierzysty && !zZagr.has(z.id) && !juniorzyGracza.has(z.id) && !chron.has(z.id) && !maPrawoGracza(s, z.id)
    && !z.przyszlyKlub && z.kontraktTyp !== "amator" && !pozyskanyWTymSezonie(s, z) && !chronionyBramkarzAI(s, k, z) && !blokadaOdejsciaPolaka(s, k.id, z)
    && naPoz(z.poz) > MIN_POZ[z.poz] && !(minMlodych && liczySieJakoMlodziezowiec(z, k.poziom, s.sciezka) && mlodych <= minMlodych)
    && (gleboka || miejsceWKadrze(s, z) > SKLAD[z.poz]));
  const klucz = (z: Zawodnik) => (miejsceWKadrze(s, z) <= SKLAD[z.poz] ? 1 : 0);
  return out.sort((a, b) => klucz(a) - klucz(b) || b.pensja - a.pensja || b.umiej - a.umiej || (a.id < b.id ? -1 : 1));
}

/** Klub szczebla gracza / klub postaci — wiadomość w lidze gracza; szczebel centralny — wieść ze świata (budżet wiadomości). */
function wiescPrzymusu(s: StanGry, k: Klub, t: string): void {
  const moja = s.kluby[s.mojKlub]?.poziom;
  if (k.id === s.mojKlub) wiesc(s, "g", t, true);
  else if (k.poziom === moja) wiesc(s, "l", t, true);
  else if (k.poziom <= 2) wiesc(s, "sw", t);
}

/** Jedna próba sprzedaży z przymusu dla klubu (najwyżej jedna sprzedaż dziennie). Zwraca kwotę albo 0. */
export function sprzedazZPrzymusuKlubu(s: StanGry, k: Klub, wymus = false): number {
  const okno = oknoSzczebla(s, k.poziom); if (!okno) return 0;
  const p = presjaSprzedazy(s, k); if (!p) return 0;
  const e = stanEkonomii(s); const rej = (e.przymus ??= {}); const klucz = `${s.sezon}|${okno}`;
  const byl = rej[k.id]; const n = byl && byl.o === klucz ? byl.n : 0;
  if (n >= PRZYMUS.maxNaOkno) return 0;
  const dzis = s.licznikDni ?? 0;
  const r = losStalyTr(`przymus|${k.id}|${s.sezon}|${dzis}`);
  if (!wymus && !koncowkaOkna(s, k.poziom) && !r.szansa(PRZYMUS.szansaDnia)) return 0;
  const zZagr = wypozyczeniZZagr(s); const chron = chronieniZawodnicy(s);
  for (const z of kandydaciPrzymusu(s, k, p.gleboka).slice(0, 4)) {
    const dlugTxt = `${POWOD_TXT[p.powod]} (${zl(p.dlug)} pod kreską)`;
    // za granicę — szczebel centralny (pieniądze spoza świata gry), cena z przeceną
    if (kandydatWyjazdu(s, k, z, chron, zZagr)) {
      const kier = kierunekWyjazdu(z, r);
      const kw = Math.round(kwotaZagraniczna(s, z, kier, r) * PRZYMUS.rabat / 10_000) * 10_000;
      if (kw > 0) {
        const opis = `${imieINazwisko(z)} (${Math.floor(z.umiej)})`;
        wyjazdZaGranice(s, z, kier, kw);
        rej[k.id] = { o: klucz, n: n + 1 }; STAT_PRZYMUS.sprzedaze++; STAT_PRZYMUS.zagranica++; STAT_PRZYMUS.kwota += kw;
        wiescPrzymusu(s, k, `🏷 Sprzedaż z przymusu: ${opis} odchodzi ${zKlubu(k.nazwa)} ${doKierunku(kier)} za ${zl(kw)} — ${dlugTxt}.`);
        return kw;
      }
    }
    // w kraju — ten sam szczebel albo wyżej (i rezerwowy / weteran o szczebel niżej: realnyTransfer bez losowania)
    const sklad = miejsceWKadrze(s, z) <= SKLAD[z.poz];
    const sp = sprzedajKrajowo(s, z, k, r, PRZYMUS.rabat, -1, 1,
      (c) => !blokadaZgloszenia(s, c.id, z) && !(c.poziom > k.poziom && z.wiek >= 24 && z.wiek <= 30 && sklad));
    if (sp) {
      rej[k.id] = { o: klucz, n: n + 1 }; STAT_PRZYMUS.sprzedaze++; STAT_PRZYMUS.kwota += sp.kwota;
      wiescPrzymusu(s, k, `🏷 Sprzedaż z przymusu: ${imieINazwisko(z)} (${Math.floor(z.umiej)}) przechodzi ${zKlubu(k.nazwa)} do ${dopKlubu(sp.kupiec.nazwa)} za ${zl(sp.kwota)} — ${dlugTxt}.`);
      return sp.kwota;
    }
  }
  return 0;
}

/** Ostrzeżenie zarządu dla menedżera-gracza (raz na okno): ta sama ocena presji, decyzja o sprzedaży należy do gracza. */
export function ostrzezenieZarzaduPrzymus(s: StanGry): boolean {
  const k = s.kluby[s.mojKlub]; if (!k || s.karieraZawodnika || k.rezerwaDla) return false;
  const okno = oknoSzczebla(s, k.poziom); if (!okno) return false;
  const p = presjaSprzedazy(s, k); if (!p) return false;
  const e = stanEkonomii(s); const klucz = `${s.sezon}|${okno}`;
  if (e.przymusGracz === klucz) return false;
  e.przymusGracz = klucz; STAT_PRZYMUS.ostrzezenia++;
  const lic = zLicencja(k.poziom) ? " Podręcznik licencyjny PZPN (kryterium F.09): klub nie może mieć przeterminowanych zobowiązań wobec zawodników, innych klubów ani ZUS/US." : "";
  wiesc(s, "g", `🏛 Zarząd: ${POWOD_TXT[p.powod]} — ${zl(p.dlug)} pod kreską (${Math.round(p.dlug / p.przychody * 100)}% rocznych przychodów).${lic} Okno transferowe jest otwarte: kluby w takiej sytuacji sprzedają zawodników — najpierw drogich rezerwowych. Decyzja należy do Ciebie (Transfery → wystaw na sprzedaż).`, true);
  return true;
}

/** Krok dnia (hak: generatorRynku → dzienRynku): kluby prowadzone przez AI sprzedają, menedżer-gracz dostaje ostrzeżenie. */
export function dzienSprzedazyZPrzymusu(s: StanGry): void {
  ostrzezenieZarzaduPrzymus(s);
  const rej = s.ekonomia?.przymus;
  if (rej) for (const id of Object.keys(rej)) if (!rej[id].o.startsWith(`${s.sezon}|`)) delete rej[id]; // poprzednie sezony — z zapisu
  for (const k of Object.values(s.kluby)) {
    if (k.rezerwaDla || k.pozaLiga || k.pozaPiramida || k.wycofany || k.kasa >= 0) continue;
    if (k.id === s.mojKlub && !s.karieraZawodnika) continue; // menedżer decyduje sam — tylko ostrzeżenie
    sprzedazZPrzymusuKlubu(s, k);
  }
}
