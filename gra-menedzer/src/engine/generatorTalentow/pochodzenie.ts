// Pochodzenie talentu: realna miejscowość z regionu klubu (miasta klubów z danych gry + baza współrzędnych — także wsie
// klubów B-klasy), pierwsza szkoła / UKS / LKS (kompozycyjnie: numer szkoły, patron, rdzeń nazwy, prawdziwy klub z danych,
// gdy jest w tej miejscowości), kanał trafienia do piłki, imię typowe dla rocznika i nazwisko z regionalnej puli.
// Wszystko deterministyczne z ziarna. Nowe województwa działają automatycznie (miejscowości biorą się z klubów w świecie gry).
import { haszDna, losDna } from "../dna";
import { indeksMiejsc, klubZMiejscowosci, wMiejscowosci, type IndeksMiejsc, type Miejscowosc } from "../generatorKarier/miejsca";
import { km, polozenieKlubu, wybierzMiejscowosc } from "../generatorKarier/miejsca";
import { IMIONA, NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../data/nazwy";
import { wojKlubu } from "../regiony";
import type { Klub, StanGry } from "../types";
import type { KanalTalentu } from "./typy";
import { podpisKlubow } from "../podpisKlubow";

export type R = () => number;
/** Deterministyczny los z ziarna i klucza. */
export const losT = (x: number, klucz: string): R => losDna(haszDna(`${x >>> 0}|${klucz}`));
export const wez = <T>(r: R, t: readonly T[]): T => t[Math.floor(r() * t.length) % Math.max(1, t.length)];
export const zakres = (r: R, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
/** Rozkład zbliżony do normalnego na [0,1]. */
export const gauss01 = (r: R) => (r() + r() + r() + r()) / 4;

// ——— Imiona wg rocznika (najczęściej nadawane imiona chłopców w danym okresie; dane ogólnodostępne, uproszczone) ———
const IMIONA_1990 = ["Mateusz", "Michał", "Bartosz", "Kamil", "Jakub", "Łukasz", "Patryk", "Piotr", "Dawid", "Paweł", "Adrian", "Damian", "Daniel", "Tomasz", "Krystian", "Sebastian", "Marcin", "Rafał", "Karol", "Maciej"];
const IMIONA_2000 = ["Jakub", "Kacper", "Mateusz", "Szymon", "Michał", "Bartosz", "Filip", "Patryk", "Dawid", "Wiktor", "Kamil", "Adrian", "Krystian", "Hubert", "Oskar", "Dominik", "Igor", "Mikołaj", "Damian", "Maciej", "Piotr", "Konrad", "Norbert", "Sebastian"];
const IMIONA_2010 = ["Antoni", "Jakub", "Jan", "Szymon", "Aleksander", "Franciszek", "Filip", "Mikołaj", "Wojciech", "Kacper", "Adam", "Michał", "Marcel", "Stanisław", "Wiktor", "Piotr", "Igor", "Leon", "Nikodem", "Mateusz", "Ignacy", "Tymon", "Oliwer", "Maksymilian", "Miłosz", "Julian", "Tymoteusz", "Bartosz", "Oskar", "Krzysztof", "Kajetan", "Natan", "Borys", "Hubert", "Dawid", "Fabian", "Gabriel", "Witold"];
const IMIONA_2020 = ["Jan", "Antoni", "Aleksander", "Franciszek", "Nikodem", "Leon", "Ignacy", "Stanisław", "Jakub", "Mikołaj", "Szymon", "Filip", "Tymon", "Kazimierz", "Leonard", "Henryk", "Władysław", "Teodor", "Józef", "Adam", "Bruno", "Maurycy", "Marcel", "Wojciech", "Tadeusz", "Julian", "Feliks", "Ksawery"];
/** Imię typowe dla rocznika (czasem „ponadczasowe” z ogólnej puli). */
export function imieRocznika(rocznik: number, r: R): string {
  const pula = rocznik >= 2018 ? IMIONA_2020 : rocznik >= 2008 ? IMIONA_2010 : rocznik >= 1996 ? IMIONA_2000 : IMIONA_1990;
  return r() < 0.88 ? wez(r, pula) : wez(r, IMIONA);
}

/** Nazwisko z puli regionalnej (Kaszuby, Podhale, Śląsk, Podlasie, Mazury) — deterministycznie. */
export function nazwiskoRegionu(sciezka: string | undefined, woj: string | undefined, r: R): string {
  const sc = `${woj ?? ""} ${sciezka ?? ""}`.toLowerCase();
  if (/zachodniopomor|kujawsko/.test(sc)) return wez(r, NAZWISKA);
  if (/pomor/.test(sc)) return r() < 0.45 ? wez(r, NAZWISKA_KASZUBSKIE) : wez(r, NAZWISKA);
  if (/opolskie/.test(sc)) return r() < 0.3 ? wez(r, NAZWISKA_SLASKIE) : wez(r, NAZWISKA);
  if (/dolnośląskie/.test(sc)) return wez(r, NAZWISKA);
  if (/śląskie/.test(sc)) return r() < (/częstochow|lubliniec/.test(sc) ? 0.1 : 0.35) ? wez(r, NAZWISKA_SLASKIE) : wez(r, NAZWISKA);
  if (/podlaskie/.test(sc)) return r() < (/bielsk|hajnów|hajnow/.test(sc) ? 0.4 : 0.12) ? wez(r, NAZWISKA_PODLASKIE) : wez(r, NAZWISKA);
  if (/warmińsko|warminsko/.test(sc)) return r() < 0.12 ? wez(r, NAZWISKA_MAZURSKIE) : wez(r, NAZWISKA);
  if (/małopol|malopol/.test(sc)) return r() < (/podhale|limanow|gorlic|nowy sącz|nowy sacz|tatr/.test(sc) ? 0.5 : 0.18) ? wez(r, NAZWISKA_GORALSKIE) : wez(r, NAZWISKA);
  return wez(r, NAZWISKA);
}

// ——— Indeks miejscowości (pamięć podręczna na stan gry i sezon) ———
const _ix = new WeakMap<object, { klucz: string; ix: IndeksMiejsc }>();
export function indeksTalentow(s: StanGry): IndeksMiejsc {
  const klucz = `${s.sezon}|${podpisKlubow(s.kluby)}`; // sesja 2: podpis klubów (szczeble, nazwy, miasta) zamiast ich liczby
  const c = _ix.get(s);
  if (c && c.klucz === klucz) return c.ix;
  const ix = indeksMiejsc(s);
  _ix.set(s, { klucz, ix });
  return ix;
}

/** Rozmiar miejscowości z danych gry: duże miasto / miasto / wieś (po szczeblu najwyższego klubu w miejscowości). */
export function rozmiarMiejscowosci(ix: IndeksMiejsc, m: Miejscowosc | undefined): "duze" | "miasto" | "wies" {
  if (!m) return "miasto";
  const kl = ix.klubyMiasta.get(m.nazwa) ?? [];
  const top = Math.min(m.klubPoziom ?? 99, ...kl.map((k) => k.poziom));
  if (top <= 3) return "duze";
  if (top <= 6 || /^(Nowy|Nowa|Stary|Stara)\s/.test(m.nazwa) && top <= 7) return "miasto";
  return kl.length || m.klubPoziom != null ? (top <= 7 ? "miasto" : "wies") : "wies";
}

/**
 * Miejscowość rodzinna talentu. Akademie małych klubów biorą dzieci z gminy (kilkanaście km), duże — z całego regionu
 * (od trampkarzy często z bursą). `wiek` — wiek, w którym trafił do klubu.
 */
export function miejscowoscTalentu(s: StanGry, k: Klub | undefined, wiek: number, r: R): Miejscowosc | undefined {
  const ix = indeksTalentow(s);
  const p = k?.poziom ?? 6;
  // dzieci dojeżdżają blisko; od 14–15 lat najlepsze akademie ściągają z regionu (internat, szkoła mistrzostwa sportowego)
  const efekt = wiek <= 12 ? Math.max(p + 4, 7) : wiek <= 14 ? Math.max(p + 2, 5) : Math.max(p + 1, 4);
  const maxKm = efekt >= 7 ? 35 : efekt >= 5 ? 70 : 160;
  return miejscowoscBlisko(ix, k, Math.min(9, efekt), r, maxKm);
}

/** Jak wybierzMiejscowosc (generatorKarier), ale dziecko/junior nie pochodzi „z drugiego końca Polski”: wynik dalej niż
 *  maxKm od klubu albo spoza województwa klubu jest losowany ponownie (najwyżej 4 razy), potem — miasto klubu. */
export function miejscowoscBlisko(ix: IndeksMiejsc, k: Klub | undefined, poziom: number, r: R, maxKm: number): Miejscowosc | undefined {
  const baza = polozenieKlubu(ix, k);
  const woj = k ? wojKlubu(k) : undefined;
  for (let i = 0; i < 4; i++) {
    const m = wybierzMiejscowosc(ix, k, poziom, r);
    if (!m || !baza || !m.lat) return m;
    if (km(m, baza) <= maxKm && (!woj || !m.woj || m.woj === woj || maxKm > 100)) return m;
  }
  return baza;
}

const RDZEN_UKS = ["Orlik", "Tęcza", "Iskra", "Grom", "Sokolik", "Talent", "Junior", "Huragan", "Błyskawica", "Gol", "Olimpijczyk", "Start", "Żaczek", "Delfin", "Szkółka", "Lider"];
const NUMER_UKS = ["Jedynka", "Dwójka", "Trójka", "Czwórka", "Piątka", "Szóstka", "Siódemka", "Ósemka", "Dziewiątka", "Dziesiątka"];
const RDZEN_LKS = ["Zryw", "Orzeł", "Sokół", "Iskra", "Płomień", "Grom", "Burza", "Błękitni", "Zieloni", "Promień", "Victoria", "Strażak", "Plon", "Kłos", "Zorza", "Dąb", "Jastrząb", "Granit"];
const RDZEN_AKAD = ["Talent", "Orlęta", "Mistrz", "Futbolowa Przyszłość", "Mała Piłka", "Piłkarskie Orlęta", "Gwiazdy Jutra", "Młode Wilki", "Wicher", "Lwiątka", "Szkoła Futbolu", "Dryblerzy"];
const PATRONI = ["Adama Mickiewicza", "Marii Konopnickiej", "Henryka Sienkiewicza", "Kornela Makuszyńskiego", "Janusza Korczaka", "Kazimierza Górskiego", "Polskich Olimpijczyków", "Juliusza Słowackiego", "Mikołaja Kopernika", "Marii Skłodowskiej-Curie", "Bolesława Prusa", "Jana Brzechwy", "Juliana Tuwima", "Fryderyka Chopina", "Przyjaciół Przyrody"];

/** Pierwszy klub/szkółka dziecka w miejscowości (prawdziwy klub z danych, gdy jest; inaczej wymyślony, typowo polski). */
export function pierwszaSzkolka(s: StanGry, m: Miejscowosc | undefined, kanal: KanalTalentu, r: R): string {
  const ix = indeksTalentow(s);
  const nazwa = m?.nazwa ?? s.kluby[s.mojKlub]?.miasto ?? "";
  const roz = rozmiarMiejscowosci(ix, m);
  const realny = klubZMiejscowosci(ix, m, r);
  const realNazwa = realny && realny.miasto === nazwa ? realny.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "") : undefined;
  if (roz === "wies") {
    if (realNazwa && (kanal === "wies" || r() < 0.55)) return realNazwa;
    return r() < 0.35 ? `GUKS ${wez(r, RDZEN_UKS)} ${nazwa}` : `LKS ${wez(r, RDZEN_LKS)} ${nazwa}`;
  }
  if ((kanal === "uks" || kanal === "szkola") && r() < 0.7) {
    const nr = zakres(r, 1, roz === "duze" ? 10 : 6);
    return r() < 0.45 ? `UKS ${NUMER_UKS[nr - 1]} ${nazwa}` : r() < 0.5 ? `MUKS ${wez(r, RDZEN_UKS)} ${nazwa}` : `UKS ${wez(r, RDZEN_UKS)} ${nazwa}`;
  }
  if (kanal === "orlik" && r() < 0.5) return `Akademia Piłkarska ${wez(r, RDZEN_AKAD)} ${nazwa}`;
  if (realNazwa && r() < 0.6) return realNazwa;
  return r() < 0.5 ? `UKS ${wez(r, RDZEN_UKS)} ${nazwa}` : `Akademia Piłkarska ${wez(r, RDZEN_AKAD)} ${nazwa}`;
}

/** Szkoła podstawowa (do opisu historii): „Szkoła Podstawowa nr 3 im. Janusza Korczaka w Tczewie”. */
export function szkolaPodstawowa(s: StanGry, m: Miejscowosc | undefined, r: R): string {
  const ix = indeksTalentow(s);
  const nazwa = m?.nazwa ?? s.kluby[s.mojKlub]?.miasto ?? "";
  const roz = rozmiarMiejscowosci(ix, m);
  const gdzie = wMiejscowosci(nazwa);
  const patron = r() < 0.55 ? ` im. ${wez(r, PATRONI)}` : "";
  if (roz === "wies") return `Szkoła Podstawowa${patron} ${gdzie}`;
  return `Szkoła Podstawowa nr ${zakres(r, 1, roz === "duze" ? 60 : 7)}${patron} ${gdzie}`;
}

/** Kanał trafienia do piłki — zależny od miejscowości (wieś: LKS, brat; miasto: UKS, orlik, klasa sportowa). */
export function losujKanal(roz: "duze" | "miasto" | "wies", r: R, wejscie: "dziecko" | "ulica" | "nabor" | "skaut"): KanalTalentu {
  const w: [KanalTalentu, number][] = roz === "wies"
    ? [["wies", 5], ["brat", 2], ["orlik", 2], ["uks", 1.5], ["turniej", 1], ["polecenie", 1]]
    : roz === "miasto" ? [["uks", 3], ["orlik", 3], ["szkola", 2], ["brat", 1.5], ["turniej", 1], ["polecenie", 1], ["nabor", 1.5]]
      : [["uks", 2.5], ["orlik", 2], ["szkola", 2.5], ["nabor", 3], ["brat", 1], ["polecenie", 1], ["turniej", 1]];
  if (wejscie === "ulica") w.push(["turniej", 3], ["polecenie", 3], ["orlik", 2]);
  if (wejscie === "skaut") w.push(["skaut", 6], ["turniej", 3]);
  if (wejscie === "nabor") w.push(["nabor", 3]);
  let suma = 0; for (const [, x] of w) suma += x;
  let x = r() * suma;
  for (const [k, v] of w) { x -= v; if (x <= 0) return k; }
  return w[0][0];
}

export { wMiejscowosci, type Miejscowosc };
export const wojewodztwoKlubu = (k: Klub | undefined) => (k ? wojKlubu(k) : undefined);
