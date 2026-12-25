// Porządki kadrowe klubów AI: gdy kadra przekracza limit (Ekstraklasa — lista A/B, niżej — limit gry) albo w oknie jest
// większa niż „cel” szczebla, klub pozbywa się nadmiaru realnymi drogami, w kolejności:
//   1) młody z perspektywą → wypożyczenie „na ogranie” 1–2 szczeble niżej (w oknie; limity FIFA/PZPN),
//   2) klub ma drugi zespół (rezerwy) → przesunięcie do rezerw (w każdej chwili — ten sam klub),
//   3) zawodnik z kontraktem i chętnym kupcem → sprzedaż „z przeceną” (w oknie; cennik rynekTransferowy/wycena),
//   4) reszta → rozwiązanie umowy za porozumieniem stron (zawodowiec dostaje część pensji do końca umowy) → wolni.
// Chronieni: bramkarze i minimum pozycji (2 BR, 5 OBR, 5 POM, 3 NAP), młodzieżowcy potrzebni do wymogu szczebla, zawodnicy
// wypożyczeni do klubu, zawodnicy z prawami gracza (pierwokup/odkup) i ci, z którymi gracz negocjuje.
// Deterministycznie: los z klucza (klub, sezon, dzień). Liczniki STAT_KADR — dla testera (nie są zapisywane).
import { szlifStyluAkademii } from "../aiKlubu/stylKlubu";
import { wolnoRejestrowac } from "../nadzorFinansowy";
import { chronieniZawodnicy, dlugoscKontraktu, koniecUmowy, kontraktTyp, liczySieJakoMlodziezowiec, naPolaka, nadajNumerNowemu, nowyZawodnik, pensjaDla, przejscieDoKlubu, wymogMlodziezowca, zakresUmiej } from "../swiat";
import { ostatniKlub, zapiszTransfer } from "../rejestrTransferow";
import { zespolyKlubu, nrZespolu, wiekWRokuKonca } from "../rezerwy";
import { koncowkaOkna, oknoSzczebla } from "../generatorRynku/okna";
import { warunkiAI, wykonajTransferAI } from "../generatorRynku/umowy";
import { wiesc } from "../generatorRynku/stan";
import { realnyTransfer, wolnyPodpisze } from "../rynekRealia";
import { wolnoWypozyczycAI, wypozyczeniZawodowcy } from "../rynekTransferowy/przepisy";
import { maPrawoGracza } from "../rynekTransferowy/operacje";
import { losStalyTr } from "../rynekTransferowy/stan";
import { bierOsoby, dopKlubu, imieINazwisko, zKlubu } from "../odmiana";
import { czTer } from "../audyt2026/rodzaj";
import { zl } from "../losuj";
import { przepisyKadry } from "./przepisy";
import { medianaLigi } from "../rezerwyKlubu/silaRezerw";
import { POLITYKA_KLUBU, przepisyRezerw } from "../rezerwyKlubu/przepisy";
import { klubGenerowany } from "../osobyGenerowane/osoby";
import { CENNIK } from "../rynekTransferowy/wycena";
import { szczebelPoziomu } from "../obsadaSedziowska";
import { listaZgloszen, przydatnosc } from "./zgloszenie";
import { blokadaOdejsciaPolaka, brakujePolakow, premiaPolakaAI } from "../mecz"; // B3: co najmniej 8 Polaków w zespole (VIII/124 § 35 ust. 8)
import type { Rng } from "../generatorWydarzen/los";
import type { Klub, Pozycja, StanGry, Zawodnik } from "../types";

export type Droga = "wypozyczenie" | "rezerwy" | "sprzedaz" | "rozwiazanie" | "powrot";
export const STAT_KADR = { wypozyczenie: 0, rezerwy: 0, sprzedaz: 0, rozwiazanie: 0, powrot: 0, kwotySprzedazy: 0, przeglady: 0, dobrani: 0, wychowankowie: 0 };
/** Ostatnie komunikaty porządków (także te, które nie przeszły przez budżet wiadomości) — dla testera. */
export const PRZYKLADY_KADR: string[] = [];
export function zerujStatKadr() { for (const k of Object.keys(STAT_KADR) as (keyof typeof STAT_KADR)[]) STAT_KADR[k] = 0; PRZYKLADY_KADR.length = 0; }

export const MIN_POZ: Record<Pozycja, number> = { BR: 2, OBR: 5, POM: 5, NAP: 3 };
const aktywny = (k?: Klub) => !!k && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;
const wolne = (s: StanGry, k: Klub) => przepisyKadry(s, k.poziom).limit - k.zawodnicy.length;

/** Start kariery (przegladKadrAI(s, true)): klub gracza też dostaje wypożyczonych „na ogranie” — kadrę skompletował jeszcze
 *  poprzedni sztab, przed przyjściem trenera. Bez tego kluby AI III/IV ligi startowały z 23 nazwiskami (wypożyczeni z
 *  Ekstraklasy/I ligi), a klub gracza z 18 — gracz bez transferów był najsłabszy w lidze i zwalniany w połowie wiosny. */
let startKariery = false;
/** Kluby, do których wolno wypożyczyć / sprzedać nadmiarowego zawodnika (niżej, aktywne, z miejscem, w regionie od IV ligi). */
function cele(s: StanGry, k: Klub, z: Zawodnik, od: number, doP: number, zKlubemGracza = false): Klub[] {
  const mojeZespoly = new Set(zespolyKlubu(s, s.mojKlub).map((x) => x.id));
  const out: Klub[] = [];
  for (const c of Object.values(s.kluby)) {
    const gracz = c.id === s.mojKlub;
    if (!aktywny(c) || c.id === k.id || c.rezerwaDla || (!gracz && mojeZespoly.has(c.id)) || (gracz && !zKlubemGracza)) continue;
    if (c.poziom < k.poziom + od || c.poziom > k.poziom + doP) continue;
    if (z.realny && klubGenerowany(c)) continue; // prawdziwi zawodnicy tylko w ligach z danych (E–II liga) — osobyGenerowane: POZIOM_REALNYCH
    if (c.poziom >= 4 && (c.woj ?? "") !== (k.woj ?? "")) continue;
    if (wolne(s, c) < 2) continue;
    if (!wolnoRejestrowac(s, c.id, z)) continue; // 2.1.19: zakaz rejestracji (nadzorFinansowy) — wypożyczenie i sprzedaż AI
    if (c.zawodnicy.length >= przepisyKadry(s, c.poziom).celAI && c.poziom >= 4) continue;
    out.push(c);
  }
  return out;
}

function wypozycz(s: StanGry, z: Zawodnik, k: Klub, r: Rng): Klub | null {
  const wyp = wypozyczeniZawodowcy(s); // stan nie zmienia się w trakcie filtrowania — jedna lista dla wszystkich klubów-kandydatów
  const lista = cele(s, k, z, 1, k.poziom <= 2 ? 2 : 1, startKariery).filter((c) => wolnoWypozyczycAI(s, z, k, c, wyp));
  const c = r.wazone(lista, (x) => (x.poziom === k.poziom + 1 ? 2 : 1) * ((x.woj ?? "") === (k.woj ?? "") ? 2 : 1));
  if (!c) return null;
  if (c.id === s.mojKlub) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🔁 ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}) dołącza do Was na wypożyczenie ${zKlubu(k.nazwa)} do końca sezonu — umowę dopiął jeszcze poprzedni sztab. Macierzysty klub chce, żeby grał.` });
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  z.klubId = c.id; c.zawodnicy.push(z.id);
  z.macierzysty = k.id; z.wypZwolniony = z.wiek <= 21; z.wypozyczenieDo = s.koniecSezonu ? s.sezon + 1 : s.sezon;
  z.pensjaPelna = z.pensja; z.pensja = Math.min(z.pensja, pensjaDla(z.umiej, c.poziom, s));
  zapiszTransfer(s, z, k.nazwa, c.nazwa, "wypozyczenie");
  nadajNumerNowemu(s, c, z);
  return c;
}
function doRezerw(s: StanGry, z: Zawodnik, k: Klub): Klub | null {
  const nr = nrZespolu(k);
  const rez = zespolyKlubu(s, k.id).find((x) => x.id !== k.id && x.id !== s.mojKlub && nrZespolu(x) > nr && aktywny(x) && wolne(s, x) >= 1);
  if (!rez) return null;
  // do rezerw schodzą młodzi i rezerwowi; zawodnik w sile wieku dużo lepszy od ligi rezerw — raczej odchodzi
  // (także weteran: zawodnik wyraźnie ponad ligę rezerw raczej odchodzi albo kończy karierę, niż ogrywa się w IV lidze — rezerwyKlubu)
  if (z.wiek > 23 && z.umiej > zakresUmiej(rez.poziom)[1] + (z.wiek >= 31 ? 3 : 6)) return null;
  // 2.1.17: senior „klasy ponad ligę” rezerw (zasada klubu: OVR > mediana samodzielnych klubów ligi + progPonadLige) nie trafia
  // do kadry rezerw na stałe — tam grałby każdy mecz, omijając limit zejść z pierwszego zespołu (maksPonadLige); klub go
  // sprzedaje albo rozwiązuje umowę (Wisła II w IV lidze z trzema odsuniętymi zawodnikami I ligi: 32 zwycięstwa w 34 meczach).
  // Młodzież (wiek bez limitu PZPN) — bez zmian: rezerwy są dla niej, a przy miejscu w kadrze wraca w górę (awansujPonadLige).
  if (z.wiek > przepisyRezerw(s).centralny.wiekBezLimitu) { const med = medianaLigi(s, rez.poziom); if (med != null && z.umiej > med + POLITYKA_KLUBU.progPonadLige) return null; }
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  z.klubId = rez.id; rez.zawodnicy.push(z.id);
  nadajNumerNowemu(s, rez, z);
  return rez;
}
/** B7 (2.1.23): zapas kadry pierwszego zespołu ponad jego minimum, którego nie oddaje do rezerw (MODEL). */
export const ZAPAS_PIERWSZEGO_DLA_REZERW = 2;
/** B7 (2.1.23): drużyna rezerw AI poniżej minimum — najpierw dopełnia ją pierwszy zespół (wyższe zespoły tego samego klubu):
 *  przesunięcie w obrębie klubu jest możliwe w każdej chwili (wspólna kadra zespołów — uchwała PZPN IX/140 § 4; to samo, co
 *  droga „rezerwy” w porządkach kadr), więc schodzą młodzi (wiek bez limitu IX/140: do 22 lat w roku końca sezonu) z najmniejszą
 *  liczbą meczów. Pierwszy zespół zachowuje swoje minimum + ZAPAS_PIERWSZEGO_DLA_REZERW, 2 bramkarzy i minimum pozycji,
 *  młodzieżowców do wymogu i 8 Polaków (B3); chronieni, wypożyczeni do klubu i z prawami gracza zostają. Zwraca liczbę
 *  przesuniętych. `minimum` — minimum kadry zespołu (aktualizacjaSwiata: 16 / pełny protokół szczebla). */
export function dopelnijRezerwyAI(s: StanGry, rez: Klub, minimum: (k: Klub) => number): number {
  if (!rez.rezerwaDla || !aktywny(rez)) return 0;
  const nr = nrZespolu(rez); const chron = chronieniZawodnicy(s); const P = przepisyRezerw(s);
  const wyzsze = zespolyKlubu(s, rez.id).filter((x) => x.id !== rez.id && nrZespolu(x) < nr && aktywny(x) && (x.id !== s.mojKlub || !!s.karieraZawodnika));
  const brakBR = () => rez.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length < MIN_POZ.BR;
  const brak = () => rez.zawodnicy.length < minimum(rez) || brakBR();
  let ile = 0;
  for (const k of wyzsze) {
    if (!brak()) break;
    const dol = minimum(k) + ZAPAS_PIERWSZEGO_DLA_REZERW;
    const wym = wymogMlodziezowca(k.poziom, s.sciezka, s.ligi[k.poziom - 1]?.nazwa ?? "");
    const minMlodych = wym > 0 ? wym * 2 + 1 : 0;
    const kadra = () => k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    const pomin = new Set<string>();
    while (brak() && k.zawodnicy.length > dol) {
      const teraz = kadra(); const tylkoBR = brakBR() && rez.zawodnicy.length >= minimum(rez); const wolaBR = brakBR();
      const z = teraz.filter((x) => !pomin.has(x.id) && !x.macierzysty && !chron.has(x.id) && !maPrawoGracza(s, x.id) && !x.przyszlyKlub && wiekWRokuKonca(s, x) <= P.centralny.wiekBezLimitu && (!tylkoBR || x.poz === "BR"))
        .sort((a, b) => (wolaBR ? (b.poz === "BR" ? 1 : 0) - (a.poz === "BR" ? 1 : 0) : 0) || a.mecze - b.mecze || a.umiej - b.umiej || (a.id < b.id ? -1 : 1))[0];
      if (!z) break;
      pomin.add(z.id);
      if (teraz.filter((x) => x.poz === z.poz).length <= MIN_POZ[z.poz]) continue;
      if (minMlodych && liczySieJakoMlodziezowiec(z, k.poziom, s.sciezka) && teraz.filter((x) => liczySieJakoMlodziezowiec(x, k.poziom, s.sciezka)).length <= minMlodych) continue;
      if (blokadaOdejsciaPolaka(s, k.id, z)) continue; // B3
      k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
      z.klubId = rez.id; rez.zawodnicy.push(z.id);
      nadajNumerNowemu(s, rez, z);
      ile++;
    }
  }
  return ile;
}
function sprzedaj(s: StanGry, z: Zawodnik, k: Klub, r: Rng): { kupiec: Klub; kwota: number } | null {
  return sprzedajKrajowo(s, z, k, r, 0.75, 0, 2); // wyprzedaż nadmiaru: ~¾ ceny
}
/** Sprzedaż zawodnika klubu AI do innego klubu gry (ta sama droga co wyprzedaż nadmiaru): kupcy z `cele` (szczeble
 *  k.poziom+od … k.poziom+doP, miejsce w kadrze, region od IV ligi, bez zakazu rejestracji), realny transfer, warunki AI
 *  z `presja` (ułamek ceny), kupca stać. `filtr` — dodatkowy warunek kupca. Wołane też przez aiKlubu/sprzedazZPrzymusu (P78). */
export function sprzedajKrajowo(s: StanGry, z: Zawodnik, k: Klub, r: Rng, presja: number, od: number, doP: number, filtr?: (c: Klub) => boolean): { kupiec: Klub; kwota: number } | null {
  if (z.kontraktTyp === "amator") return null;
  const lista = cele(s, k, z, od, doP).filter((c) => (!filtr || filtr(c)) && realnyTransfer(s, z, k, c) === "kupno");
  for (const c of r.tasuj(lista).slice(0, 6)) {
    const w = warunkiAI(s, z, k, c, r, presja);
    if (!w || w.kwota < progSprzedazy(s, k)) continue; // grosze — taniej rozwiązać umowę (zawodnik odejdzie jako wolny)
    if (c.kasa < w.kwota / Math.max(1, w.raty ?? 1) || c.kasa < 0) continue;
    wykonajTransferAI(s, z, k, c, w, r);
    return { kupiec: c, kwota: w.kwota };
  }
  return null;
}
/** Najniższa kwota, za którą klub sprzedaje nadmiarowego zawodnika (niżej — rozwiązanie umowy, odejście za darmo). */
export function progSprzedazy(s: StanGry, k: Klub): number {
  const c = CENNIK[szczebelPoziomu(s, k.poziom)];
  return Math.max(500, Math.round(c.sred * (k.poziom <= 3 ? 0.25 : 0.5)));
}
/** Skrócenie wypożyczenia: zawodnik spoza listy wraca do klubu macierzystego (AI, z miejscem w kadrze). */
function skrocWypozyczenie(s: StanGry, z: Zawodnik, k: Klub): Klub | null {
  const m = z.macierzysty ? s.kluby[z.macierzysty] : undefined;
  if (!m || m.id === s.mojKlub || !aktywny(m) || wolne(s, m) < 1) return null;
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  z.klubId = m.id; if (!m.zawodnicy.includes(z.id)) m.zawodnicy.push(z.id);
  z.macierzysty = undefined; z.wypozyczenieDo = undefined; z.wykup = undefined;
  if (z.pensjaPelna) { z.pensja = z.pensjaPelna; z.pensjaPelna = undefined; z.doplataMacierzystego = undefined; }
  zapiszTransfer(s, z, k.nazwa, m.nazwa, "powrot");
  nadajNumerNowemu(s, m, z);
  return m;
}
function rozwiaz(s: StanGry, z: Zawodnik, k: Klub): number {
  const lata = Math.max(0, (z.kontraktDo ?? s.sezon) - s.sezon);
  const kolejek = s.ligi[k.poziom - 1]?.terminarz.length ?? 30;
  const odpr = z.kontraktTyp === "amator" ? 0 : Math.round(z.pensja * kolejek * Math.min(1, 0.25 + lata * 0.15) / 100) * 100;
  k.kasa -= odpr;
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
  z.klubId = null; z.kontraktDo = s.sezon; z.wystawiony = undefined; z.klauzula = undefined;
  if (z.wiek <= 34 && !s.wolni.includes(z.id)) s.wolni.push(z.id);
  return odpr;
}

/** Komunikat z rynku (budżet wiadomości generatorRynku) — tylko szczebel centralny i Twoja liga, z umiarem. */
function smaczek(s: StanGry, k: Klub, t: string, r: Rng) {
  PRZYKLADY_KADR.push(`[${k.poziom}] ${t}`); if (PRZYKLADY_KADR.length > 60) PRZYKLADY_KADR.shift();
  const moja = s.kluby[s.mojKlub]?.poziom;
  if (k.poziom > 2 && k.poziom !== moja) return;
  if (!r.szansa(k.poziom === moja ? 0.5 : 0.25)) return;
  wiesc(s, k.poziom === moja ? "l" : "sw", t);
}

/** Zmniejsz kadrę klubu AI do `cel` (i do listy zgłoszeń w Ekstraklasie). `okno` — czy klub może wypożyczać i sprzedawać. */
export function porzadkujKadreAI(s: StanGry, k: Klub, cel: number, okno: boolean): Droga[] {
  const g = porzadkujKadreAIEtapami(s, k, cel, okno);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
/** To samo zawodnik po zawodniku (paczka P17 — start kariery kawałkami); wynik identyczny. */
function* porzadkujKadreAIEtapami(s: StanGry, k: Klub, cel: number, okno: boolean): Generator<void, Droga[], undefined> {
  // kariera zawodnika: klub gracza prowadzi trener AI — kadrę porządkuje jak każdy klub AI (świat 1:1)
  if (!k || (k.id === s.mojKlub && !s.karieraZawodnika)) return [];
  STAT_KADR.przeglady++;
  const r = losStalyTr(`kadry|${k.id}|${s.sezon}|${s.licznikDni ?? 0}|${k.zawodnicy.length}`);
  const p = przepisyKadry(s, k.poziom);
  const kadra = () => k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const poza = new Set(p.listaA ? listaZgloszen(s, k.id).poza.map((x) => x.id) : []);
  const nadmiar = Math.max(k.zawodnicy.length - Math.max(p.minimum, cel), poza.size);
  if (nadmiar <= 0) return [];
  const chron = chronieniZawodnicy(s);
  const ln = s.ligi[k.poziom - 1]?.nazwa ?? "";
  const wym = wymogMlodziezowca(k.poziom, s.sciezka, ln);
  const minMlodych = wym > 0 ? wym * 2 + 1 : 0;
  const drogi: Droga[] = [];
  // kandydaci: najpierw spoza listy zgłoszeń, potem najmniej przydatni
  // wypożyczeni do klubu, którzy nie mieszczą się na liście — wracają wcześniej do klubu macierzystego
  for (const z of kadra().filter((x) => x.macierzysty && poza.has(x.id))) {
    if (drogi.length >= nadmiar) break;
    if (blokadaOdejsciaPolaka(s, k.id, z)) continue; // B3
    const m = skrocWypozyczenie(s, z, k);
    if (m) { STAT_KADR.powrot++; drogi.push("powrot"); smaczek(s, k, `↩️ ${imieINazwisko(z)} wraca przedwcześnie z wypożyczenia do ${dopKlubu(m.nazwa)} — w kadrze ${dopKlubu(k.nazwa)} zabrakło dla niego miejsca na liście zgłoszeń.`, r); }
  }
  const kand = kadra().filter((z) => !z.macierzysty && !chron.has(z.id) && !maPrawoGracza(s, z.id) && !z.przyszlyKlub)
    .sort((a, b) => (poza.has(b.id) ? 1 : 0) - (poza.has(a.id) ? 1 : 0) || przydatnosc(a) - przydatnosc(b));
  for (const z of kand) {
    if (drogi.length >= nadmiar) break;
    const teraz = kadra();
    if (blokadaOdejsciaPolaka(s, k.id, z)) continue; // B3: Polak nie odchodzi (wypożyczenie, rezerwy, sprzedaż, rozwiązanie), gdy w zespole zostałoby < 8 Polaków
    if (z.poz === "BR" && teraz.filter((x) => x.poz === "BR").length <= MIN_POZ.BR) continue; // #78: drugi bramkarz zostaje zawsze (inaczej co tydzień podpisywany i skreślany na nowo)
    if (!poza.has(z.id)) {
      if (teraz.filter((x) => x.poz === z.poz).length <= MIN_POZ[z.poz]) continue;
      if (minMlodych && liczySieJakoMlodziezowiec(z, k.poziom, s.sciezka) && teraz.filter((x) => liczySieJakoMlodziezowiec(x, k.poziom, s.sciezka)).length <= minMlodych) continue;
    }
    const perspektywa = z.wiek <= 22 && (z.potencjal ?? z.umiej) - z.umiej >= 4;
    let d: Droga | null = null;
    if (okno && perspektywa && z.kontraktTyp !== "amator" || okno && z.wiek <= 21) {
      const c = wypozycz(s, z, k, r);
      if (c) { d = "wypozyczenie"; smaczek(s, k, `🔁 ${k.nazwa} ${czTer(k.nazwa, "wypożycza", "wypożyczają")} ${bierOsoby(z)} (${z.wiek} l.) do ${dopKlubu(c.nazwa)} — ${poza.has(z.id) ? "nie zmieścił się na liście zgłoszeń" : "w kadrze za ciasno"}, niech się ogrywa.`, r); }
    }
    if (!d && (z.wiek <= 23 || z.wiek >= 31 || poza.has(z.id) || r.szansa(0.5))) {
      const rez = doRezerw(s, z, k);
      if (rez) { d = "rezerwy"; smaczek(s, k, `📋 ${imieINazwisko(z)} ${z.wiek >= 31 ? "— weteran odsunięty" : "odsunięty"} do ${dopKlubu(rez.nazwa)}: ${poza.has(z.id) ? "zabrakło dla niego miejsca na liście zgłoszeń" : "trener zamknął kadrę pierwszego zespołu"}. Trenuje z drugą drużyną.`, r); }
    }
    if (!d && okno) {
      const sp = sprzedaj(s, z, k, r);
      if (sp) { d = "sprzedaz"; STAT_KADR.kwotySprzedazy += sp.kwota; smaczek(s, k, `🏷 ${k.nazwa} ${czTer(k.nazwa, "odchudza", "odchudzają")} kadrę: ${imieINazwisko(z)} przechodzi do ${dopKlubu(sp.kupiec.nazwa)} za ${zl(sp.kwota)}.`, r); }
    }
    if (!d) {
      const odpr = rozwiaz(s, z, k); d = "rozwiazanie";
      smaczek(s, k, `✂️ ${k.nazwa} i ${imieINazwisko(z)} ${odpr > 0 ? `rozwiązują umowę za porozumieniem stron (odprawa ${zl(odpr)})` : "rozstają się — zawodnik szuka klubu"}. ${poza.has(z.id) ? "Nie było dla niego miejsca na liście zgłoszeń." : "Kadra za szeroka."}`, r);
    }
    STAT_KADR[d]++; drogi.push(d);
    yield;
  }
  return drogi;
}

/** Klub AI z za wąską kadrą dobiera wolnego zawodnika pasującego do szczebla (najpierw brakująca pozycja). */
function dobierzWolnego(s: StanGry, k: Klub): boolean {
  const p = przepisyKadry(s, k.poziom);
  if (k.zawodnicy.length >= p.celAI || (k.kasa ?? 0) <= 0 || !wolnoRejestrowac(s, k.id)) return false; // 2.1.19: klub z zakazem nie bierze wolnych
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const brak = (Object.keys(MIN_POZ) as Pozycja[]).find((poz) => kadra.filter((x) => x.poz === poz).length < MIN_POZ[poz] + 1);
  const lo = zakresUmiej(k.poziom)[0] - 3;
  const wNeg = new Set((s.negocjacje ?? []).filter((n) => n.etap !== "zakonczona" && n.etap !== "zerwana").map((n) => n.zawodnikId));
  const chron = chronieniZawodnicy(s);
  // drużyna rezerw nie dobiera wolnego „klasy ponad ligę” (jak doRezerw): grałby każdy mecz rezerw poza limitem zejść
  // (2.1.17: Wieczysta II z wolnymi seniorami ~65 OVR w IV lidze — 34 zwycięstwa w 34 meczach)
  const medRez = k.rezerwaDla ? medianaLigi(s, k.poziom) : null, sufitRez = medRez != null ? medRez + POLITYKA_KLUBU.progPonadLige : Infinity;
  let best: Zawodnik | undefined; let bw = -Infinity;
  const pp = premiaPolakaAI(s, k.id); // B3 (MODEL): przy < 8 (+ zapas) Polakach klub woli wolnego Polaka
  for (const id of s.wolni) {
    const z = s.zawodnicy[id];
    if (!z || z.klubId || z.test || wNeg.has(id) || chron.has(id) || z.wiek > 33 || z.umiej < lo || z.umiej > sufitRez) continue;
    const w = z.umiej + (brak && z.poz === brak ? 8 : 0) - Math.max(0, z.wiek - 30) * 2 + pp(z);
    if (w > bw && wolnyPodpisze(s, z, k)) { bw = w; best = z; }
  }
  if (!best) {
    // szczebel centralny: brak wolnych — trener dołącza wychowanka z akademii (lista B młodzieżowców)
    if (k.poziom > 2 || kadra.filter((x) => x.wiek <= 21).length >= 8) return false;
    const poz = brak ?? (["OBR", "POM", "POM", "NAP"] as Pozycja[])[k.zawodnicy.length % 4];
    const m = nowyZawodnik(s, k.poziom, poz, { mlody: true });
    if (brakujePolakow(s, k.id)) naPolaka(s, m); // B3: klub poniżej 8 Polaków — wychowanek z polskim obywatelstwem (jak dopelnijPolakow)
    m.klubId = k.id; m.wychowanek = k.nazwa; k.zawodnicy.push(m.id); szlifStyluAkademii(s, k, m); // 2.1.22 P40
    m.pensja = pensjaDla(m.umiej, k.poziom, s); m.kontraktTyp = kontraktTyp(k.poziom);
    m.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, true, m.wiek), m.wiek);
    przejscieDoKlubu(s, m, k.nazwa); zapiszTransfer(s, m, undefined, k.nazwa, "akademia"); nadajNumerNowemu(s, k, m);
    STAT_KADR.wychowankowie++;
    return true;
  }
  const z = best;
  s.wolni = s.wolni.filter((x) => x !== z.id);
  zapiszTransfer(s, z, ostatniKlub(z), k.nazwa, "wolny");
  z.klubId = k.id; k.zawodnicy.push(z.id); z.klauzula = undefined;
  z.pensja = pensjaDla(z.umiej, k.poziom, s); z.kontraktTyp = kontraktTyp(k.poziom);
  z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, false, z.wiek), z.wiek);
  przejscieDoKlubu(s, z, k.nazwa); nadajNumerNowemu(s, k, z);
  STAT_KADR.dobrani++;
  return true;
}

/** Codzienny przegląd kadr AI (hak: rynekTransferowy/sezonowe → dzienRynkuTr). Tani: liczy listy tylko w Ekstraklasie
 *  i tam, gdzie kadra przekracza limit / cel w oknie. `start` — porządki po utworzeniu świata (do celu szczebla). */
export function przegladKadrAI(s: StanGry, start = false): void {
  const g = przegladKadrAIEtapami(s, start);
  while (!g.next().done) { /* od razu */ }
}

/** To samo klub po klubie (paczka P17 — start kariery kawałkami): oddaje sterowanie po każdym klubie; flaga startu kariery
 *  ustawiona tylko na czas pracy nad klubem (między kawałkami reszta gry widzi stan zwykły). Wynik identyczny. */
export function* przegladKadrAIEtapami(s: StanGry, start = false): Generator<void, void, undefined> {
  const dzis = s.licznikDni ?? 0;
  const ostatni = new Map<number, boolean>();
  const oknoP = (poziom: number) => { if (!ostatni.has(poziom)) ostatni.set(poziom, start || !!oknoSzczebla(s, poziom)); return ostatni.get(poziom)!; };
  const konc = new Map<number, boolean>();
  const koncP = (poziom: number) => { if (!konc.has(poziom)) konc.set(poziom, koncowkaOkna(s, poziom)); return konc.get(poziom)!; };
  const mojeZespoly = new Set(zespolyKlubu(s, s.mojKlub).map((x) => x.id));
  for (const k of Object.values(s.kluby)) {
    const g = przegladKlubu(k);
    for (;;) {
      startKariery = start;
      let r: IteratorResult<void, void>;
      try { r = g.next(); } finally { startKariery = false; }
      if (r.done) break;
      yield;
    }
  }
  function* przegladKlubu(k: Klub): Generator<void, void, undefined> {
    if (!aktywny(k) || ((k.id === s.mojKlub || mojeZespoly.has(k.id)) && !s.karieraZawodnika)) return; // 2.0.0: w karierze zawodnika kadrę jego klubu prowadzi trener AI jak w każdym klubie AI (zawodnik gracza chroniony: chronieniZawodnicy)
    const p = przepisyKadry(s, k.poziom); const n = k.zawodnicy.length;
    // za wąska kadra w oknie: klub dobiera wolnego zawodnika (bez kwoty odstępnego) — Ekstraklasa ok. 26–30 nazwisk
    if (!start && n < p.celAI - 2 && oknoP(k.poziom) && k.poziom <= 4 && (koncP(k.poziom) || losStalyTr(`kadryDobor|${k.id}|${dzis}`).szansa(0.08))) { dobierzWolnego(s, k); return; }
    if (n <= p.celAI && !p.listaA) return;
    const okno = oknoP(k.poziom);
    let cel: number | null = null;
    if (n > p.limit) cel = p.limit;
    if (p.listaA && n > 17) { const w = listaZgloszen(s, k.id); if (w.poza.length) cel = Math.min(cel ?? n, n - w.poza.length); }
    if (okno && n > p.celAI) {
      // w oknie klub odchudza kadrę stopniowo (kilka dni), najpóźniej na starcie / w ostatnich dniach okna
      const r = losStalyTr(`kadryDzien|${k.id}|${dzis}`);
      if (start || r.szansa(0.12) || koncP(k.poziom)) cel = Math.min(cel ?? n, p.celAI);
    }
    if (cel != null && cel < n) yield* porzadkujKadreAIEtapami(s, k, cel, okno);
    else yield;
  }
}
