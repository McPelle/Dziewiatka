// Pogoda meczowa — z wyraźnym akcentem nadmorskim (Pomorze). Wpływa na grę (mniej goli przy wietrze/deszczu/sztormie)
// i na frekwencję (w sztorm mniej kibiców). Miejscowości nad morzem łapią więcej wiatru i wichur znad Bałtyku.
import { los } from "./losuj";

// Listy miejscowości (wybrzeże, góry, kotliny, doliny, biegun zimna) — w data/geografiaPogody.ts (bez cykli importów).
import { dolina, gorskie, kotlina, mrozne, nadmorskie } from "../data/geografiaPogody";
export { dolina, gorskie, kotlina, mrozne, nadmorskie };

export interface Pogoda {
  nazwa: string;
  ikona: string;
  gole: number; // mnożnik liczby goli (xG) — <1 = mniej goli
  frek: number; // mnożnik frekwencji — <1 = mniej kibiców
  atut: number; // mnożnik atutu własnego boiska — <1 = pogoda zrównuje szanse
  kod?: string;
  // ——— szczegóły z generatora pogody i boisk (engine/generatorPogody) — opcjonalne, stare zapisy ich nie mają ———
  temp?: number; // °C w godzinie meczu
  opis?: string; // jednozdaniowy opis aury i boiska
  widok3d?: "slonce" | "deszcz" | "snieg" | "mgla"; // opcja pogody dla sceny 3D (Ustawienia3D.pogoda)
  boisko?: string; kodBoiska?: string; // stan boiska
  kontuzje?: number; // mnożnik ryzyka kontuzji (silnik meczu)
  zmeczenie?: number; // dodatkowy ubytek kondycji po meczu
  odbywa?: boolean; naSztucznej?: boolean; decyzja?: string; // decyzja sędziego (przełożenie / zmiana obiektu)
  przerwy?: string[]; opoznienie?: number; // przerwy burzowe / na schłodzenie, opóźnione rozpoczęcie (mgła)
}

type Kod = "slonce" | "pochmurno" | "wiatr" | "deszcz" | "sztorm" | "snieg" | "mroz" | "mgla" | "upal";

const POGODY: Record<Kod, Pogoda> = {
  upal:      { nazwa: "Upał",                  ikona: "🥵", gole: 0.92, frek: 0.97, atut: 0.97 }, // skwar: szybszy spadek sił, wolniejsza gra
  slonce:    { nazwa: "Słonecznie",            ikona: "☀️", gole: 1.0,  frek: 1.04, atut: 1.0 },
  pochmurno: { nazwa: "Pochmurno",             ikona: "☁️", gole: 1.0,  frek: 1.0,  atut: 1.0 },
  wiatr:     { nazwa: "Wietrznie",             ikona: "🌬️", gole: 0.94, frek: 0.97, atut: 0.98 },
  deszcz:    { nazwa: "Deszcz",                ikona: "🌧️", gole: 0.9,  frek: 0.85, atut: 0.97 },
  sztorm:    { nazwa: "Wichura znad morza",    ikona: "🌊", gole: 0.8,  frek: 0.7,  atut: 0.92 },
  snieg:     { nazwa: "Śnieżyca",              ikona: "❄️", gole: 0.8,  frek: 0.68, atut: 0.9 },
  mroz:      { nazwa: "Mróz",                  ikona: "🥶", gole: 0.9,  frek: 0.8,  atut: 0.95 },
  mgla:      { nazwa: "Gęsta mgła",            ikona: "🌫️", gole: 0.88, frek: 0.9,  atut: 0.88 }, // ograniczona widoczność: mniej goli, słabszy atut boiska
};

// Rozkład pogody: nadmorskie łapią znacznie więcej wiatru i wichur.
const WAGI_MORZE: [Kod, number][] = [["slonce", 16], ["pochmurno", 26], ["wiatr", 28], ["deszcz", 20], ["sztorm", 10]];
const WAGI_LAD:   [Kod, number][] = [["slonce", 30], ["pochmurno", 34], ["wiatr", 16], ["deszcz", 17], ["sztorm", 3]];
// Góry zimą (późna jesień / wczesna wiosna): sporo śniegu i mrozu, czasem mgła.
const WAGI_GORY:  [Kod, number][] = [["slonce", 12], ["pochmurno", 22], ["wiatr", 10], ["deszcz", 10], ["snieg", 26], ["mroz", 14], ["mgla", 6]];
// Biegun zimna (NE Polska) w zimnym oknie: śnieg i mróz częstsze niż na reszcie niżu.
const WAGI_WSCHOD: [Kod, number][] = [["slonce", 14], ["pochmurno", 26], ["wiatr", 12], ["deszcz", 10], ["snieg", 20], ["mroz", 16], ["mgla", 4]];
// Kotliny jesienią: dużo mgły radiacyjnej (poranki/wieczory), mniej wiatru.
const WAGI_KOTLINA: [Kod, number][] = [["slonce", 14], ["pochmurno", 28], ["wiatr", 8], ["deszcz", 16], ["mgla", 34]];

/** Mnożnik „złej pogody" wg pory sezonu (z numeru kolejki): lato spokojnie, jesień/wczesna wiosna — wichury. */
function sezonowyMnoznik(kolejka?: number, liczba?: number): number {
  if (kolejka == null || !liczba || liczba < 4) return 1;
  const frac = kolejka / liczba;
  if (frac < 0.2) return 0.55;   // start sezonu = lato (lipiec–sierpień) — sucho
  if (frac < 0.5) return 1.35;   // jesień (wrzesień–listopad) — najwięcej wiatru/deszczu/wichur
  if (frac < 0.62) return 1.2;   // wczesna wiosna (marzec) — jeszcze wietrznie
  return 1.0;                    // późna wiosna (kwiecień–maj)
}

/** Pogoda na mecz u siebie (wg miejscowości gospodarza i pory sezonu). Nadmorskie = więcej wiatru/sztormu. */
export function pogodaMeczu(miastoGospodarza: string, kolejka?: number, liczbaKolejek?: number): Pogoda {
  // Zimne okno (późna jesień / wczesna wiosna) w górach = śnieg i mróz.
  const frac = kolejka != null && liczbaKolejek && liczbaKolejek >= 4 ? kolejka / liczbaKolejek : 0.3;
  // Upał na starcie sezonu (lipiec–sierpień): częstszy w głębi lądu; wybrzeże chłodzi bryza znad Bałtyku.
  if (frac < 0.18 && !nadmorskie(miastoGospodarza) && los(0, 1) < (gorskie(miastoGospodarza) ? 0.2 : 0.32)) return { ...POGODY.upal, kod: "upal" };
  const zimaGorska = gorskie(miastoGospodarza) && (frac >= 0.4 && frac <= 0.64);
  const zimaWschod = !zimaGorska && mrozne(miastoGospodarza) && (frac >= 0.42 && frac <= 0.62);
  const mglaJesien = !zimaGorska && !zimaWschod && (kotlina(miastoGospodarza) || dolina(miastoGospodarza)) && (frac >= 0.2 && frac < 0.5); // jesień: kotliny (małop.) i doliny/pojezierza (KP + śródlądzie ZP)
  const baza = zimaGorska ? WAGI_GORY : zimaWschod ? WAGI_WSCHOD : mglaJesien ? WAGI_KOTLINA : nadmorskie(miastoGospodarza) ? WAGI_MORZE : WAGI_LAD;
  const m = sezonowyMnoznik(kolejka, liczbaKolejek);
  // Zła pogoda skalowana porą roku; słońce/pochmurno dopełniają.
  const wagi: [Kod, number][] = baza.map(([k, w]) => [k, (k === "wiatr" || k === "deszcz" || k === "sztorm" || k === "snieg" || k === "mroz" || k === "mgla") ? w * m : w]);
  const suma = wagi.reduce((a, [, w]) => a + w, 0);
  let r = los(0, suma);
  for (const [kod, w] of wagi) {
    if (r < w) return { ...POGODY[kod], kod };
    r -= w;
  }
  return POGODY.pochmurno;
}

// ——— prognoza pogody (jedna na kolejkę dla Twojego meczu; czasem się nie sprawdza) ———
import type { StanGry } from "./types";
// Generator pogody (engine/generatorPogody) rejestruje się sam przy załadowaniu — bez statycznego importu stąd,
// żeby data/miasta.ts (importuje gorskie) nie wciągał silnika (unikamy cykli importów).
type GenPogody = { prognoza: (s: StanGry, miasto: string, kolejka: number) => Prognoza; wDniu: (s: StanGry, miasto: string, kolejka: number) => Pogoda };
let GEN_FN: GenPogody | null = null;
let GEN = true;
export const zarejestrujGeneratorPogody = (g: GenPogody) => { GEN_FN = g; };
/** Przełącznik generatora pogody (laboratorium porównuje „przed" i „po"). */
export const ustawGeneratorPogody = (wl: boolean) => { GEN = wl; };
const TEMP: Record<string, [number, number]> = { upal: [29, 35], slonce: [14, 26], pochmurno: [8, 18], wiatr: [6, 15], deszcz: [5, 14], sztorm: [3, 11], snieg: [-6, 1], mroz: [-12, -2], mgla: [2, 9] };
export interface Prognoza {
  sezon: number; kolejka: number; miasto: string; p: Pogoda; pewnosc: number; temp: number; final?: Pogoda; zmiana?: boolean;
  // generator pogody: dzień wydania prognozy (odświeżana codziennie), ryzyko przełożenia %, opis, gospodarz, final z generatora
  wydana?: number; ryzyko?: number; szczegoly?: string; dom?: string; finalGen?: boolean;
  /** mechanizm pogody (engine/pogoda): wypowiedź o warunkach po meczu już podana */ skomentowana?: boolean;
}
/** Prognoza na mecz tej kolejki — z generatora pogody (klimat miejsca, data meczu, ciągłość dzień po dniu); odświeżana co dzień. */
export function prognozaMeczu(s: StanGry, miasto: string, kolejka: number, liczba: number): Prognoza {
  if (GEN && GEN_FN) return GEN_FN.prognoza(s, miasto, kolejka);
  return prognozaMeczuDawna(s, miasto, kolejka, liczba);
}
/** Dawna prognoza (losowa wg numeru kolejki) — zostawiona do porównań w laboratorium (scripts/pogoda). */
export function prognozaMeczuDawna(s: StanGry, miasto: string, kolejka: number, liczba: number): Prognoza {
  const x = s.prognoza;
  if (x && x.sezon === s.sezon && x.kolejka === kolejka && x.miasto === miasto) return x;
  const p = pogodaMeczu(miasto, kolejka, liczba); const t = TEMP[p.kod ?? "pochmurno"] ?? [8, 18];
  s.prognoza = { sezon: s.sezon, kolejka, miasto, p, pewnosc: Math.round(60 + Math.random() * 32), temp: Math.round(t[0] + Math.random() * (t[1] - t[0])) };
  return s.prognoza;
}
/** Pogoda w dniu meczu: zwykle jak w prognozie, czasem prognoza się myli. Ustalona raz (mecz na żywo i wynik spójne). */
export function pogodaWDniuMeczu(s: StanGry, miasto: string, kolejka: number, liczba: number): Pogoda {
  if (GEN && GEN_FN) return GEN_FN.wDniu(s, miasto, kolejka);
  const x = prognozaMeczuDawna(s, miasto, kolejka, liczba);
  if (!x.final) { const traf = Math.random() * 100 < x.pewnosc; x.final = traf ? x.p : pogodaMeczu(miasto, kolejka, liczba); x.zmiana = !traf && x.final.kod !== x.p.kod; }
  return x.final;
}
