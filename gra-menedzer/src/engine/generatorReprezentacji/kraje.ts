// Reprezentacje narodowe — rywale Polski. Dane prawdziwe (źródła: zrodla.md):
//  • koszyki losowania eliminacji EURO 2028 (UEFA, losowanie 6.12.2026, Belfast) — porządek siły w Europie wg UEFA,
//  • punkty rankingu FIFA z 18.11.2026 (czołowa 20 + Polska 38. miejsce, 1506,49 pkt).
// „Siła” to wartość w skali OVR gry (jak umiejętności zawodników): z punktów FIFA, gdy znane (79 + (pkt − 1506,49)/40),
// inaczej z koszyka UEFA (środek koszyka). Kadry młodzieżowe: siła seniorów przesunięta o stałą kategorii (mlodziezowaSila).
import type { Kat } from "./typy";

export interface Kraj { n: string; dop: string; narz: string; msc: string; konf: "UEFA" | "CONMEBOL" | "CAF" | "AFC" | "CONCACAF"; koszyk?: number; fifa?: number }

// [mianownik, dopełniacz, narzędnik, miejscownik]
const K = (n: string, dop: string, narz: string, msc: string, koszyk?: number, fifa?: number, konf: Kraj["konf"] = "UEFA"): Kraj => ({ n, dop, narz, msc, konf, koszyk, fifa });

export const KRAJE: Kraj[] = [
  // koszyk 1 (EURO 2028)
  K("Francja", "Francji", "Francją", "Francji", 1, 1950.82), K("Hiszpania", "Hiszpanii", "Hiszpanią", "Hiszpanii", 1, 2004.48), K("Anglia", "Anglii", "Anglią", "Anglii", 1, 1938.9),
  K("Norwegia", "Norwegii", "Norwegią", "Norwegii", 1, 1650.89), K("Portugalia", "Portugalii", "Portugalią", "Portugalii", 1, 1801.28), K("Holandia", "Holandii", "Holandią", "Holandii", 1, 1774.06),
  K("Niemcy", "Niemiec", "Niemcami", "Niemczech", 1, 1730.22), K("Belgia", "Belgii", "Belgią", "Belgii", 1, 1790.37), K("Grecja", "Grecji", "Grecją", "Grecji", 1),
  K("Włochy", "Włoch", "Włochami", "Włoszech", 1, 1717.2), K("Dania", "Danii", "Danią", "Danii", 1), K("Chorwacja", "Chorwacji", "Chorwacją", "Chorwacji", 1, 1714.22),
  // koszyk 2
  K("Walia", "Walii", "Walią", "Walii", 2), K("Serbia", "Serbii", "Serbią", "Serbii", 2), K("Turcja", "Turcji", "Turcją", "Turcji", 2), K("Czechy", "Czech", "Czechami", "Czechach", 2),
  K("Szwajcaria", "Szwajcarii", "Szwajcarią", "Szwajcarii", 2, 1726.15), K("Szwecja", "Szwecji", "Szwecją", "Szwecji", 2), K("Austria", "Austrii", "Austrią", "Austrii", 2),
  K("Irlandia Północna", "Irlandii Północnej", "Irlandią Północną", "Irlandii Północnej", 2), K("Słowenia", "Słowenii", "Słowenią", "Słowenii", 2),
  K("Bośnia i Hercegowina", "Bośni i Hercegowiny", "Bośnią i Hercegowiną", "Bośni i Hercegowinie", 2), K("Węgry", "Węgier", "Węgrami", "Węgrzech", 2), K("Irlandia", "Irlandii", "Irlandią", "Irlandii", 2),
  // koszyk 3 (z Polską)
  K("Ukraina", "Ukrainy", "Ukrainą", "Ukrainie", 3), K("Szkocja", "Szkocji", "Szkocją", "Szkocji", 3), K("Kosowo", "Kosowa", "Kosowem", "Kosowie", 3), K("Polska", "Polski", "Polską", "Polsce", 3, 1506.49),
  K("Izrael", "Izraela", "Izraelem", "Izraelu", 3), K("Rumunia", "Rumunii", "Rumunią", "Rumunii", 3), K("Gruzja", "Gruzji", "Gruzją", "Gruzji", 3), K("Macedonia Północna", "Macedonii Północnej", "Macedonią Północną", "Macedonii Północnej", 3),
  K("Czarnogóra", "Czarnogóry", "Czarnogórą", "Czarnogórze", 3), K("Albania", "Albanii", "Albanią", "Albanii", 3), K("Islandia", "Islandii", "Islandią", "Islandii", 3), K("Słowacja", "Słowacji", "Słowacją", "Słowacji", 3),
  // koszyk 4
  K("Estonia", "Estonii", "Estonią", "Estonii", 4), K("Białoruś", "Białorusi", "Białorusią", "Białorusi", 4), K("Wyspy Owcze", "Wysp Owczych", "Wyspami Owczymi", "Wyspach Owczych", 4), K("Cypr", "Cypru", "Cyprem", "Cyprze", 4),
  K("Finlandia", "Finlandii", "Finlandią", "Finlandii", 4), K("Mołdawia", "Mołdawii", "Mołdawią", "Mołdawii", 4), K("Armenia", "Armenii", "Armenią", "Armenii", 4), K("Bułgaria", "Bułgarii", "Bułgarią", "Bułgarii", 4),
  K("Kazachstan", "Kazachstanu", "Kazachstanem", "Kazachstanie", 4), K("Luksemburg", "Luksemburga", "Luksemburgiem", "Luksemburgu", 4), K("Łotwa", "Łotwy", "Łotwą", "Łotwie", 4), K("San Marino", "San Marino", "San Marino", "San Marino", 4),
  // koszyk 5
  K("Malta", "Malty", "Maltą", "Malcie", 5), K("Azerbejdżan", "Azerbejdżanu", "Azerbejdżanem", "Azerbejdżanie", 5), K("Litwa", "Litwy", "Litwą", "Litwie", 5), K("Andora", "Andory", "Andorą", "Andorze", 5),
  K("Gibraltar", "Gibraltaru", "Gibraltarem", "Gibraltarze", 5), K("Liechtenstein", "Liechtensteinu", "Liechtensteinem", "Liechtensteinie", 5),
  // spoza Europy (czołówka rankingu FIFA 18.11.2026) — rywale sparingów
  K("Argentyna", "Argentyny", "Argentyną", "Argentynie", undefined, 1966.13, "CONMEBOL"), K("Brazylia", "Brazylii", "Brazylią", "Brazylii", undefined, 1800.91, "CONMEBOL"),
  K("Maroko", "Maroka", "Marokiem", "Maroku", undefined, 1791.35, "CAF"), K("Kolumbia", "Kolumbii", "Kolumbią", "Kolumbii", undefined, 1735.9, "CONMEBOL"),
  K("Meksyk", "Meksyku", "Meksykiem", "Meksyku", undefined, 1723.64, "CONCACAF"), K("Stany Zjednoczone", "Stanów Zjednoczonych", "Stanami Zjednoczonymi", "Stanach Zjednoczonych", undefined, 1713.56, "CONCACAF"),
  K("Japonia", "Japonii", "Japonią", "Japonii", undefined, 1684.61, "AFC"), K("Senegal", "Senegalu", "Senegalem", "Senegalu", undefined, 1680.44, "CAF"), K("Urugwaj", "Urugwaju", "Urugwajem", "Urugwaju", undefined, 1644.48, "CONMEBOL"),
];
export const KRAJ: Record<string, Kraj> = Object.fromEntries(KRAJE.map((k) => [k.n, k]));
/** Kraje, z którymi gra nie układa sparingów (poza polityką — jak generatorRynku/zagranica.ts). W losowaniach oficjalnych są normalnie. */
export const BEZ_SPARINGOW = new Set(["Białoruś", "Izrael"]);

const SR_KOSZYKA: Record<number, number> = { 1: 84, 2: 80.5, 3: 77.5, 4: 72, 5: 64 };
/** Siła seniorskiej reprezentacji (skala OVR gry). */
export function silaKraju(n: string): number {
  const k = KRAJ[n]; if (!k) return 72;
  if (k.fifa) return 79 + (k.fifa - 1506.49) / 40;
  return SR_KOSZYKA[k.koszyk ?? 4] ?? 72;
}
/** Kadry młodzieżowe: rozrzut siły między krajami mniejszy niż u seniorów, poziom niższy (młodsi). */
const PRZES: Record<Kat, number> = { A: 0, U21: -10, U20: -12, U19: -14, U18: -15.5, U17: -17, U16: -18.5, U15: -20 };
export function mlodziezowaSila(n: string, kat: Kat): number {
  const a = silaKraju(n); if (kat === "A") return a;
  return 78 + (a - 78) * 0.8 + PRZES[kat];
}
export const dop = (n: string) => KRAJ[n]?.dop ?? n;
export const narz = (n: string) => KRAJ[n]?.narz ?? n;
export const msc = (n: string) => KRAJ[n]?.msc ?? n;
/** „z Niemcami”, „ze Szwecją” — przyimek z dopasowaną formą. */
export const zKrajem = (n: string) => `${/^(S[zkptłl]|Z[^aeiouyąęó]|Ś|Ź)/.test(n) ? "ze" : "z"} ${narz(n)}`;
/** „w Szwecji”, „we Włoszech”, „na Ukrainie”… */
export const wKraju = (n: string) => (["Węgry", "Włochy"].includes(n) ? `we ${msc(n)}` : ["Ukraina", "Litwa", "Łotwa", "Białoruś", "Słowacja", "Malta", "Cypr", "Islandia", "Wyspy Owcze"].includes(n) ? `na ${msc(n)}` : `w ${msc(n)}`);
