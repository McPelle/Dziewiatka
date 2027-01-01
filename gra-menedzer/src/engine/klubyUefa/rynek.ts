// Kluby LM / LE / LK na rynku transferowym — PRAWDZIWE kluby i PRAWDZIWI zawodnicy z danych gry (data/kluby-europejskie,
// pipeline scripts/kluby-europejskie + scripts/kluby-uefa), w obie strony:
//  • DO tych klubów: kierunek wyjazdu zawodnika z Ekstraklasy / I ligi (oferty za zawodników gracza i sprzedaże klubów AI)
//    — klub dobrany do klasy zawodnika (siła klubu z modelu baza.ts), tylko kluby z prawdziwą kadrą i trenerem;
//  • Z tych klubów: cudzoziemcy sprowadzani przez kluby szczebla centralnego (AI) oraz propozycje dla gracza
//    (Ekstraklasa, I liga) — prawdziwy zawodnik z kadry słabszego klubu europejskiego (imię, nazwisko, data ur., narodowość,
//    pozycja, wzrost, waga, kariera z historia.ts), z DNA takim samym jak w podglądzie klubu (idOsobyEuro).
//    Zawodnik, który przeszedł do świata gry, znika z kadry swojego klubu w pucharach (s.klubyUefa.odeszli).
// Kadry i kariery ładują się LENIWIE (import()); do czasu wczytania rynek działa po staremu (cudzoziemiec z puli imion).
// Siła (OVR) zawodnika to MODEL gry (źródła nie podają ocen): zakres szczebla klubu, do którego przychodzi.
import { KLUBY_RYNKU_UEFA, type KlubRynkuUefa } from "../../data/kluby-europejskie/rynek";
import type { WierszKadryEuro, HistoriaZawodnikaEuro } from "../../data/kluby-europejskie/typyRealne";
import { nazwyKlubuUefa, sprzedawcaUefa, wInnejKadrzeUefa } from "./przynaleznosc";
import { dnaOsoby } from "../dna";
import { imieINazwisko } from "../odmiana";
import type { Rng } from "../generatorWydarzen/los";
import type { Klub, Pozycja, PozycjaSzczegolowa, StanGry, WpisKariery, Zawodnik } from "../types";

/** Stan w zapisie gry (opcjonalny — stare zapisy działają bez migracji). */
export interface StanKlubowUefa {
  odeszli: string[];            // id osób (idOsobyEuro) prawdziwych zawodników, którzy przeszli do świata gry
  prop: PropozycjaZagr[];       // propozycje dla klubu gracza (najwyżej 2 naraz)
}
export interface PropozycjaZagr {
  id: string;
  klubId: string;               // id klubu w danych (np. „CZE-slovan-liberec”)
  klub: string;                 // nazwa w grze
  kraj: string;                 // kraj klubu (polska nazwa)
  z: Zawodnik;                  // gotowy zawodnik (poza s.zawodnicy do chwili podpisania)
  osoba: string;                // idOsobyEuro
  kw: number;                   // kwota odstępnego (0 = rozwiązanie kontraktu za porozumieniem stron)
  pensja: number;               // oczekiwana pensja (zł / kolejkę, jak Zawodnik.pensja)
  doDnia: number;               // ważna do licznikDni
  wypDo?: string;               // teraz na wypożyczeniu w tym klubie (sprzedaje klub macierzysty)
}

export const stanKlubowUefa = (s: StanGry): StanKlubowUefa => {
  const x = s as StanGry & { klubyUefa?: StanKlubowUefa };
  x.klubyUefa ??= { odeszli: [], prop: [] };
  x.klubyUefa.odeszli ??= []; x.klubyUefa.prop ??= [];
  return x.klubyUefa;
};
/** Id osób, które opuściły swoje prawdziwe kluby (do filtrowania kadr rywali w pucharach). */
export const odeszliZKlubowUefa = (s: StanGry): Set<string> => new Set((s as StanGry & { klubyUefa?: StanKlubowUefa }).klubyUefa?.odeszli ?? []);

/** Trwałe id osoby klubu zagranicznego — identyczne jak engine/klubyEuropejskieRealne.idOsobyEuro (podstawa DNA). */
export const idOsobyUefa = (klubId: string, o: { nazwisko: string; imie?: string; dataUr?: string }) => `euro:${klubId}:${o.nazwisko}:${o.dataUr || o.imie || ""}`;

// ——— DO klubów LM/LE/LK (kierunek wyjazdu) ———

/** Docelowa siła klubu (skala 40–92 z baza.ts) dla zawodnika o OVR gry `u` (Ekstraklasa 60–80). */
export const celSilyKlubu = (u: number) => 40 + (u - 55) * 1.4;

/** Prawdziwy klub LM/LE/LK jako kierunek wyjazdu zawodnika o OVR `u` (z premią za młody wiek — liczy wywołujący).
 *  Wagi: bliskość siły klubu do klasy zawodnika. Brak pasujących → undefined (wywołujący ma stare kierunki). */
export function kierunekUefa(u: number, r: Rng, tylkoMocne = false): { nazwa: string; kraj: string; realny: true; id: string } | undefined {
  const cel = celSilyKlubu(u);
  const pula = KLUBY_RYNKU_UEFA.filter(([, , , sila]) => Math.abs(sila - cel) <= 9 && (!tylkoMocne || sila >= 74));
  const k = r.wazone(pula, ([, , , sila]) => Math.exp(-(((sila - cel) / 5) ** 2)));
  return k ? { nazwa: k[1], kraj: k[2], realny: true, id: k[0] } : undefined;
}
export const klubRynkuPoNazwie = (nazwa: string): KlubRynkuUefa | undefined => KLUBY_RYNKU_UEFA.find((k) => k[1] === nazwa);

// ——— Z klubów LM/LE/LK (prawdziwi zawodnicy) — dane leniwie ———

type Gosc = typeof import("../klubyEuropejskieRealne/gosc");
let KADRY: Record<string, WierszKadryEuro[]> | null = null;
let HIST: Record<string, HistoriaZawodnikaEuro> | null = null;
let GOSC: Gosc | null = null;
let ladowanie: Promise<void> | null = null;
/** Wczytanie kadr, karier i pomocników (raz; w tle). Zwraca obietnicę — testy mogą poczekać. */
export function wczytajDaneRynkuUefa(): Promise<void> {
  return (ladowanie ??= Promise.all([import("../../data/kluby-europejskie/kadry"), import("../../data/kluby-europejskie/historia"), import("../klubyEuropejskieRealne/gosc")])
    .then(([k, h, g]) => { KADRY = k.KADRY; HIST = h.HISTORIA; GOSC = g; }, () => { ladowanie = null; }));
}
export const daneRynkuUefaGotowe = () => !!(KADRY && HIST && GOSC);

/** Pasmo siły klubów, z których szczebel `poziom` realnie sprowadza zawodników (Ekstraklasa: średniacy i słabsi z mniejszych lig). */
const PASMO: Record<number, [number, number]> = { 1: [46, 66], 2: [40, 56], 3: [38, 50] };

export interface KandydatUefa { klubId: string; klub: string; kraj: string; w: WierszKadryEuro; osoba: string; wiek: number; /** klub, w którym zawodnik jest teraz na wypożyczeniu (sprzedaje go klub macierzysty) */ wypDo?: string }

const wiekNa = (dataUr: string, rok: number, mies = 7) => { const [y, m] = dataUr.split("-").map(Number); return rok - y - (m > mies ? 1 : 0); };

/** Prawdziwy zawodnik z kadry klubu LM/LE/LK, którego mógłby sprowadzić klub szczebla `poziom` (rezerwowy / zawodnik rotacji,
 *  20–31 lat, z datą urodzenia — inaczej nie wiemy, ile ma lat). Wymaga wczytanych danych (daneRynkuUefaGotowe). */
export function kandydatUefa(s: StanGry, poziom: number, poz: Pozycja | undefined, r: Rng): KandydatUefa | undefined {
  if (!KADRY) return undefined;
  const p = PASMO[poziom]; if (!p) return undefined;
  const odeszli = odeszliZKlubowUefa(s);
  const kluby = KLUBY_RYNKU_UEFA.filter(([id, , , sila]) => sila >= p[0] && sila <= p[1] && KADRY![id]?.length);
  for (let proba = 0; proba < 4; proba++) {
    const k = r.wybierz(kluby); if (!k) return undefined;
    const kand = (KADRY[k[0]] ?? []).filter((w) => {
      if (!w[2] || (poz && w[4] !== poz)) return false;
      if (!sprzedawcaUefa(k[0], { nazwisko: w[1], dataUr: w[2] }).wolno) return false; // tylko wypożyczony albo już w innym klubie — rozmawia się z właścicielem karty
      const wiek = wiekNa(w[2], s.sezon); if (wiek < 20 || wiek > 31) return false;
      if (w[6] >= 1 && w[6] <= 11 && r.f() < 0.7) return false; // numery 1–11: zwykle podstawowi — rzadziej odchodzą
      return !odeszli.has(idOsobyUefa(k[0], { imie: w[0], nazwisko: w[1], dataUr: w[2] }));
    });
    const w = r.wybierz(kand);
    const wyp = w && s.sezon <= 2026 ? sprzedawcaUefa(k[0], { nazwisko: w[1], dataUr: w[2] }).wypDo : undefined, wypDo = wyp && KLUBY_RYNKU_UEFA.find((x) => x[0] === wyp)?.[1]; // wypożyczenia z danych trwają w sezonie 2026/27
    if (w) return { ...(wypDo ? { wypDo } : {}), klubId: k[0], klub: k[1], kraj: k[2], w, osoba: idOsobyUefa(k[0], { imie: w[0], nazwisko: w[1], dataUr: w[2] }), wiek: wiekNa(w[2], s.sezon) };
  }
  return undefined;
}

/** Nakłada prawdziwą tożsamość na zawodnika gry (świeżo z nowyZawodnik): dane osobowe, pozycja, budowa, kariera, DNA. */
export function nadajTozsamoscUefa(s: StanGry, z: Zawodnik, c: KandydatUefa): Zawodnik {
  const [imie, nazwisko, dataUr, kraj, poz, pozS, , wzrost, waga] = c.w;
  z.imie = imie; z.nazwisko = nazwisko; z.kraj = kraj || c.kraj; z.poz = poz as Pozycja; z.realny = true;
  const [y, m, d] = dataUr.split("-"); z.dataUr = `${d}.${m}.${y}`; z.wiek = c.wiek;
  const ps = GOSC?.pozSzczEuro({ pozycja: poz, pozycjaSzczegolowa: pozS }); if (ps) z.pozS = ps as PozycjaSzczegolowa;
  if (wzrost) z.wzrost = wzrost;
  if (waga) { z.waga = waga; z.wagaMeczowa = waga; }
  const h = HIST?.[`${c.klubId}|${nazwisko}|${dataUr}`];
  const kariera: WpisKariery[] = GOSC ? GOSC.karieraEuroDoGry(h?.h.length ? GOSC.historiaZWierszy(h.h) : undefined, c.klub, s.sezon, nazwyKlubuUefa(c.klubId)) : [{ klub: c.klub, od: s.sezon, do: null, mecze: 0, gole: 0, bezStat: true }];
  for (const w of kariera) if (w.do === null) w.do = s.sezon; // etap w klubie europejskim kończy się przejściem
  z.kariera = kariera;
  z.dna = dnaOsoby(poz === "BR" ? "bramkarz" : "zawodnik", c.osoba); // ta sama twarz co w podglądzie klubu (PodgladKlubuEuro)
  return z;
}

/** Zapamiętanie, że prawdziwy zawodnik opuścił swój klub (kadry rywali w pucharach go pomijają). */
export function oznaczOdejscieUefa(s: StanGry, osoba: string): void {
  const st = stanKlubowUefa(s);
  const [, klubId, nazwisko, dataUr] = osoba.split(":"), gra = nazwisko && wInnejKadrzeUefa(klubId, { nazwisko, dataUr }); // wypożyczony znika też z kadry klubu, w którym gra
  for (const o of gra ? [osoba, idOsobyUefa(gra, { nazwisko, dataUr })] : [osoba]) if (!st.odeszli.includes(o)) st.odeszli.push(o);
  if (st.odeszli.length > 400) st.odeszli = st.odeszli.slice(-400);
}

/** Etykieta klubu w rejestrze transferów: „Slovan Liberec (Czechy)” (herb: ui/herbZNazwy po nazwie i kraju). */
export const etykietaUefa = (c: { klub: string; kraj: string }) => `${c.klub} (${c.kraj})`;

/** Krótki opis zawodnika do wiadomości: „Jan Nowak (POM, 24 l., Czechy)”. */
export const opisZawodnikaUefa = (z: Zawodnik) => `${imieINazwisko(z)} (${z.poz}, ${z.wiek} l., ${z.kraj ?? "?"})`;
export type { Klub };
