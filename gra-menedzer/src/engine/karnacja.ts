// Karnacja osoby wg narodowości i pochodzenia — jedno źródło prawdy dla portretów 3D (ui/three/twarzParametry.ts), modeli 3D
// w scenach (twarzModelu, zawodnik3d), portretów zastępczych z puli i awatarów 2D (ui/Twarz.tsx, zdjęcie drużyny).
//
// Zasada (zgłoszenie gracza: „Polacy z ciemną/czarną karnacją”): Polska i reszta Europy Środkowej, Wschodniej i Północnej — jasne
// odcienie, rzadko śniadsze; ciemniejsze karnacje tylko tam, gdzie wskazuje na to narodowość (Afryka Subsaharyjska, Karaiby) albo
// pochodzenie z danych (cechyRealnych.pochodzenie: drugie obywatelstwo, kraj w sporcie, kategorie „… pochodzenia X”).
// Kraje o mieszanej populacji (Francja, Anglia, Holandia, Brazylia…) — udział ciemniejszych karnacji zależny od kraju.
//
// Stabilność (błąd #71: twarz nie może zmieniać się z dnia na dzień): DNA osoby NIE jest zmieniane — karnacja to czysta funkcja
// (DNA, kraj, pochodzenie). Losowania korzystają z tego samego strumienia i w TEJ SAMEJ liczbie co poprzednia wersja, więc
// pozostałe cechy twarzy (kształt, włosy, smaczki) są identyczne, a zmienia się tylko błędna karnacja — deterministycznie.
// Moduł czysty (bez UI i three.js) — testowalny w node: scripts/karnacja/tester.ts.

/** Afryka Subsaharyjska i Karaiby/Ameryka o przewadze ludności pochodzenia afrykańskiego. */
export const AFRYKA = /Nigeria|Senegal|Ghana|Kamerun|Gwinea|Gambia|Angola|Kongo|Mali|Burkina|Wybrzeże|Uganda|Kenia|Erytrea|Komory|Zielonego|Tomasza|Mauretania|Martynika|Surinam|Dominikana|Honduras|Salwador|Haiti|Jamajka|Togo|Benin|Gabon|Zambia|Zimbabwe|Mozambik|Sierra|Liberia|Etiopia|Tanzania|RPA|Burundi|Rwanda|Sudan|Niger|Czad|Madagaskar|Trynidad|Curaçao|Gwadelupa|Barbados|Grenada|Bahamy|Gujana|Somalia|Namibia|Botswana|Malawi|Lesotho|Eswatini|Suazi|Dżibuti|Środkowoafryka|Bermudy|Saint|Antigua|Belize|Gwinea Równikowa|Mauritius|Seszele/;
export const AZJA = /Japonia|Korea|Chiny|Wietnam|Tajlandia|Mongolia|Filipiny|Indonezja|Malezja|Kazachstan|Kirgistan|Singapur|Tajwan|Hongkong/;
export const POLUDNIE = /Brazylia|Hiszpania|Portugalia|Argentyna|Kolumbia|Wenezuela|Chile|Włochy|Grecja|Cypr|Albania|Kosowo|Turcja|Tunezja|Maroko|Algieria|Egipt|Irak|Iran|Armenia|Azerbejdżan|Gruzja|Uzbekistan|Izrael|Liban|Peru|Ekwador|Urugwaj|Paragwaj|Meksyk|Kuba|Malta|Macedonia|Czarnogóra|Bośnia|Serbia|Chorwacja|Bułgaria|Rumunia|Syria|Jordania|Arabia|Katar|Emiraty|Kuwejt|Bahrajn|Oman|Jemen|Libia|Palestyna|Indie|Pakistan|Bangladesz|Afganistan|Sri Lanka|Tadżykistan|Turkmenistan|Boliwia|Gwatemala|Nikaragua|Kostaryka|Panama|Portoryko/;
/** Kraje o mieszanej populacji — udział ciemniejszych karnacji (pochodzenie afrykańskie / karaibskie / mieszane) wg kraju. */
const MIESZANE: [RegExp, number][] = [
  [/Brazylia|Kolumbia|Panama|Kostaryka/, 0.38], // populacje mieszane (dawny rozkład: 38% ciemniejszych)
  [/Francja/, 0.4], [/Belgia|Holandia|Anglia/, 0.3], [/Portugalia|Stany/, 0.26], [/Szwajcaria|Kanada/, 0.2],
  [/Szwecja|Niemcy|Irlandia|Norwegia/, 0.14], [/Dania|Australia|Austria|Finlandia|Szkocja|Walia/, 0.08],
];
const BALKANY = /Chorwacja|Serbia|Bośnia|Czarnogóra|Macedonia|Bułgaria|Rumunia|Kosowo|Albania/;
const EUROPA_POLUDNIOWA = /Hiszpania|Włochy|Portugalia|Grecja|Cypr|Malta|Gruzja|Armenia|Urugwaj|Argentyna|Chile/;
/** Polska i Europa Środkowo-Wschodnia, Bałtyk, Skandynawia bez imigracji — jasne odcienie, rzadko śniadsze. */
const JASNE = /Polska|Ukraina|Białoruś|Litwa|Łotwa|Estonia|Czechy|Słowacja|Węgry|Rosja|Słowenia|Mołdawia|Islandia|Wyspy Owcze|Irlandia Północna|Luksemburg|Liechtenstein|San Marino|Andora|Gibraltar/;

/** Udział ciemniejszych karnacji wśród osób danej narodowości (0..1) — także dla awatarów 2D i testów. */
export function udzialCiemnejKarnacji(kraj?: string): number {
  const k = kraj || "Polska";
  if (AFRYKA.test(k)) return 1;
  for (const [re, u] of MIESZANE) if (re.test(k)) return u;
  return 0;
}

/** Kraje gałęzi „mieszanej” poprzedniej wersji (dwa losowania) — zachowany strumień losowań. */
const MIESZANE_DAWNE = /Francja|Belgia|Holandia|Anglia|Stany|Kanada|Szwecja|Norwegia|Dania|Niemcy|Szwajcaria|Australia|Portugalia|Brazylia|Kolumbia|Kostaryka|Panama/;

let dawna = false;
/** Tylko narzędzia (tester „przed/po”): poprzedni rozkład karnacji. W grze zawsze false. */
export function ustawKarnacjeDawna(v: boolean): void { dawna = v; }

/** Losowanie karnacji 0..7 (0 bardzo jasna … 7 bardzo ciemna) z rozkładu dla kraju. Ten sam strumień i ta sama liczba losowań
 *  co dawniej (dla każdej gałęzi) — reszta twarzy osoby się nie zmienia. */
export function probkaKarnacji(kraj: string, R: () => number): number {
  const g = () => (R() + R() + R()) / 3;
  if (dawna) {
    if (AFRYKA.test(kraj)) return 5 + R() * 2.6;
    if (AZJA.test(kraj)) return 1 + R() * 2;
    if (MIESZANE_DAWNE.test(kraj)) return R() < 0.62 ? R() * 2.5 : 2 + R() * 5.5;
    if (POLUDNIE.test(kraj)) return 1 + R() * 3.5;
    if (kraj === "Polska") return R() < 0.985 ? g() * 2.6 : 3 + R() * 4;
    return R() * 3;
  }
  if (AFRYKA.test(kraj)) return 5 + R() * 2.6;
  if (AZJA.test(kraj)) return 1 + R() * 2;
  const mie = MIESZANE.find(([re]) => re.test(kraj));
  // gałąź „mieszana”: dwa losowania jak dawniej; pierwszy próg wg udziału w danym kraju
  if (mie) {
    if (MIESZANE_DAWNE.test(kraj)) return R() < 1 - mie[1] ? R() * 2.5 : 2.2 + R() * 5.2;
    const u = R(), p = mie[1]; // kraje dawniej w gałęzi „inne” (Austria, Finlandia, Szkocja…): jedno losowanie jak dawniej
    return u < 1 - p ? (u / (1 - p)) * 2.5 : 2.2 + ((u - (1 - p)) / p) * 5.2;
  }
  if (POLUDNIE.test(kraj)) { // jedno losowanie jak dawniej; Bałkany i Europa Południowa jaśniej niż Bliski Wschód, Maghreb, Ameryka Łacińska
    const u = R();
    return BALKANY.test(kraj) ? 0.6 + u * 2.6 : EUROPA_POLUDNIOWA.test(kraj) ? 0.8 + u * 2.8 : 1 + u * 3.5;
  }
  // Polska: 98,5% jasnych (średnia z 3 losowań), 1,5% śniadszych (1,9–3,0) — nigdy ciemna bez pochodzenia z danych
  if (kraj === "Polska") return R() < 0.985 ? g() * 2.6 : 1.9 + R() * 1.1;
  const u = R();
  return JASNE.test(kraj) ? 2.7 * u ** 1.5 : u * 3; // Europa Śr.-Wsch.: jasne jak w Polsce; inne kraje: jasne–śniade
}

/** Indeks palety karnacji 0..7 (KOLORY_SKORY / SKORY) najbliższy kolorowi sRGB 0..1 — wspólny dla 2D i testów. */
export const PALETA_KARNACJI = ["#f6d6b8", "#efc7a4", "#e3b08b", "#d29b73", "#bd825a", "#9f6842", "#7f4f31", "#5e3922"];
export function indeksKarnacji(rgb: [number, number, number]): number {
  const jas = (c: number[]) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
  const l = jas(rgb);
  let naj = 0, d = Infinity;
  PALETA_KARNACJI.forEach((h, i) => { const n = parseInt(h.slice(1), 16); const x = Math.abs(jas([(n >>> 16 & 255) / 255, (n >>> 8 & 255) / 255, (n & 255) / 255]) - l); if (x < d - 1e-9) { d = x; naj = i; } });
  return naj;
}
