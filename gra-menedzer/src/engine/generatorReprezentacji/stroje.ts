// Stroje reprezentacji Polski — komplety zawodników z pola i bramkarzy (cykl 2026), historia strojów, herb na koszulce,
// wybór kompletu na mecz (kontrast z rywalem). Każdy fakt ma źródło (URL) i pewność:
//   V  — potwierdzone (strona producenta / Wikipedia z przypisem do oficjalnej prezentacji),
//   V2 — potwierdzone pośrednio (zdjęcia meczowe, infobox Wikipedii, serwis branżowy),
//   NV — niepotwierdzone (pojedyncze źródło lub przeciek),
//   brak — brak publicznych danych: komplet zastępczy gry (oznaczony w UI).
// Zasady gry: bez znaku marki producenta (rysujemy tylko kolory i krój), herb — własny stylizowany rysunek orła na tarczy
// (nie kopia pliku godła ani logo PZPN), bez reklam sponsorów (UEFA Equipment Regulations, generatorReklamStroju: rodzaj „reprezentacja”).
import { GODLO_RP_URI } from "../../data/godloRpDane";
import type { Kat } from "./typy";

export type Pewnosc = "V" | "V2" | "NV" | "brak";
/** Wzory obsługiwane przez generator strojów 3D (src/ui/three/wzorStroju.ts). */
export type WzorK = "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica" | "prazki" | "pasPiers" | "pasSrodek" | "pasSzeroki" | "gradient";

export interface KompletR {
  id: string; nazwa: string; rola: "domowy" | "wyjazdowy" | "trzeci" | "bramkarz1" | "bramkarz2" | "bramkarz3";
  bramkarz: boolean;
  /** kolory dla generatora 3D: koszulka, wstawki/kołnierz (dodatek), spodenki, getry */
  baza: string; dodatek: string; wzor: WzorK; spodenki: string; getry: string;
  /** szczegóły prawdziwego kompletu (opis) */
  koszulka: string; kolnierz: string; mankiety: string; numery: string; detale: string;
  /** opis dla gracza (naturalny, bez źródeł i kodów) */ opis: string;
  /** czego generator 3D nie odda (notatka techniczna — nie wyświetlać) */ ograniczenia?: string;
  producent: string; sezon: string; zrodla: string[]; pewnosc: Pewnosc;
}

const Z = {
  fhHome: "https://www.footyheadlines.com/2025/06/new-poland-2026-world-cup-home-away-kits.html",
  fhAway: "https://www.footyheadlines.com/2025/06/poland-2026-away-kit.html",
  nikeHome: "https://www.nike.com/ie/t/poland-2026-home-aero-fit-football-authentic-shirt-U5q60vwY",
  nikeAway: "https://www.nike.com/gb/t/poland-2026-match-away-aero-fit-football-authentic-shirt-U5q60vwY/IO8527-674",
  enA: "https://en.wikipedia.org/wiki/Poland_national_football_team",
  plA: "https://pl.wikipedia.org/wiki/Reprezentacja_Polski_w_pi%C5%82ce_no%C5%BCnej_m%C4%99%C5%BCczyzn",
  enU21: "https://en.wikipedia.org/wiki/Poland_national_under-21_football_team",
  enU19: "https://en.wikipedia.org/wiki/Poland_national_under-19_football_team",
  enU17: "https://en.wikipedia.org/wiki/Poland_national_under-17_football_team",
  gk1: "https://shirtsociety.eu/shirt/poland-2026-gk-1-kit",
  adidas: "https://www.eska.pl/news/sport/rekordowe-miliony-dla-pzpn-reprezentacja-polski-zyska-nowego-sponsora-technicznego-aa-Jh85-Fpbp-UKSc.html",
  uefaEq: "https://documents.uefa.com/r/UEFA-Equipment-Regulations-2026-Online",
  ifab4: "https://www.theifab.com/laws/latest/the-players-equipment/",
} as const;
export const ZRODLA_STROJOW = Z;

// Uwaga techniczna: krój kołnierza w generatorze 3D wynika deterministycznie z kolorów (kolnierzStroju) — odcienie dodatków dobrano tak,
// by wyszedł dekolt w serek (V), jak w szablonie Nike 2026 (dodatek domowy: G ≡ 2 mod 5; wyjazdowy: G ≡ 0 mod 5 — patrz tester).
export const KOMPLETY_2026: KompletR[] = [
  { id: "pl26-dom", opis: "Biała koszulka z czerwonym dekoltem w serek i jasnoszarymi rękawami z delikatnym wzorem piór orła, czerwone spodenki, białe getry. Na piersi herb z białym orłem.", nazwa: "Domowy", rola: "domowy", bramkarz: false, baza: "#ffffff", dodatek: "#d7112b", wzor: "jednolity", spodenki: "#d7112b", getry: "#ffffff",
    koszulka: "biała (White), rękawy jasnoszare (Field Silver) z marmurkowym wzorem piór orła, chmur i błyskawic", kolnierz: "czerwony dekolt w serek (V)", mankiety: "białe, bez lamówki",
    numery: "czerwone (Sport Red), krój federacyjny Nike 2026 (w grze — krój blokowy)", detale: "czerwone zakrzywione panele po bokach (szablon Nike 2026); herb na lewej piersi, znak producenta czerwony na prawej; motyw legendy o Lechu, Czechu i Rusie",
    ograniczenia: "generator 3D nie rysuje wzoru piór na rękawach (rękawy białe) i numerów w kolorze czerwonym (zasada kontrastu napisów: ciemne na jasnym)",
    producent: "Nike (2009–2026) — w grze bez znaku marki", sezon: "2026 (premiera 23.03.2026)", zrodla: [Z.nikeHome, Z.fhHome, Z.enA, Z.plA], pewnosc: "V" },
  { id: "pl26-wyj", opis: "Ciemnoczerwona koszulka z jaśniejszym, marmurkowym wzorem i dekoltem w serek, czerwone spodenki, czerwone getry, białe numery.", nazwa: "Wyjazdowy", rola: "wyjazdowy", bramkarz: false, baza: "#8b1a2e", dodatek: "#b8283c", wzor: "jednolity", spodenki: "#c60000", getry: "#c60000",
    koszulka: "ciemnoczerwona (Noble Red) z jaśniejszym wzorem przypominającym żyłki marmuru (orzeł i błyskawice)", kolnierz: "dekolt w serek w barwie koszulki (szablon jak w domowym)", mankiety: "w barwie koszulki",
    numery: "białe (White)", detale: "spodenki i getry czerwone (Sport Red); herb na lewej piersi, znak producenta biały",
    ograniczenia: "wzór marmuru oddany jaśniejszymi wstawkami bocznymi",
    producent: "Nike — w grze bez znaku marki", sezon: "2026 (premiera 23.03.2026)", zrodla: [Z.nikeAway, Z.fhAway, Z.enA], pewnosc: "V" },
  // Trzeci komplet z pola: w cyklu 2026 nie zaprezentowano trzeciego wzoru (źródła: Z.fhHome, Z.enA). Gra dodaje komplet rezerwowy
  // w tradycyjnej „całej bieli” (jak domowy 1982 i 2014–2015 — pl.wikipedia, sekcja strojów), używany tylko przy braku kontrastu.
  { id: "pl26-3", opis: "Cała biała: biała koszulka z czerwonym dekoltem w serek, białe spodenki i białe getry z czerwonym paskiem — nawiązanie do strojów z lat 1982 i 2014–2015.", nazwa: "Rezerwowy (cały biały)", rola: "trzeci", bramkarz: false, baza: "#ffffff", dodatek: "#d7112b", wzor: "jednolity", spodenki: "#ffffff", getry: "#ffffff",
    koszulka: "biała", kolnierz: "czerwony dekolt w serek (V)", mankiety: "białe", numery: "czerwone", detale: "białe spodenki i getry",
    producent: "—", sezon: "2026", zrodla: [Z.plA, Z.fhHome], pewnosc: "brak" },
  { id: "pl26-gk1", opis: "Zielona koszulka z zygzakowatym wzorem w odcieniach zieleni i żółci na rękawach i barkach, zielone spodenki i getry.", nazwa: "Bramkarski zielony", rola: "bramkarz1", bramkarz: true, baza: "#1f8f3a", dodatek: "#e8e337", wzor: "rekaw", spodenki: "#1f8f3a", getry: "#1f8f3a",
    koszulka: "zielona z zygzakowatym wzorem na rękawach i barkach w odcieniach zieleni i żółci", kolnierz: "okrągły", mankiety: "zielone",
    numery: "białe/czarne (kontrast)", detale: "spodenki i getry zielone",
    ograniczenia: "zygzak oddany żółtymi rękawami",
    producent: "Nike — w grze bez znaku marki", sezon: "2026", zrodla: [Z.gk1], pewnosc: "NV" },
  { id: "pl26-gk2", opis: "Czarna koszulka z grafitowymi rękawami, czarne spodenki i getry, białe numery.", nazwa: "Bramkarski czarny", rola: "bramkarz2", bramkarz: true, baza: "#1c1c22", dodatek: "#6b6f78", wzor: "rekaw", spodenki: "#1c1c22", getry: "#1c1c22",
    koszulka: "brak publicznych danych o drugim komplecie bramkarskim 2026 — komplet zastępczy gry (czarny)", kolnierz: "okrągły", mankiety: "—", numery: "białe", detale: "—",
    producent: "—", sezon: "2026", zrodla: [Z.ifab4], pewnosc: "brak" },
  { id: "pl26-gk3", opis: "Pomarańczowa koszulka z czarnymi rękawami, pomarańczowe spodenki i getry, czarne numery.", nazwa: "Bramkarski pomarańczowy", rola: "bramkarz3", bramkarz: true, baza: "#f26b1d", dodatek: "#1c1c22", wzor: "rekaw", spodenki: "#f26b1d", getry: "#f26b1d",
    koszulka: "brak publicznych danych o trzecim komplecie bramkarskim 2026 — komplet zastępczy gry (pomarańczowy)", kolnierz: "okrągły", mankiety: "—", numery: "czarne", detale: "—",
    producent: "—", sezon: "2026", zrodla: [Z.ifab4], pewnosc: "brak" },
];

/** Trzeci komplet z pola: w cyklu 2026 nie wydano (producent i PZPN zaprezentowali tylko domowy i wyjazdowy). */
export const TRZECI_2026 = { istnieje: false, opis: "Trzeci komplet z pola — cały biały — zakładany wtedy, gdy oba podstawowe zlewają się z barwami rywala.", uwaga: "W cyklu 2026 reprezentacja ma dwa komplety z pola (domowy i wyjazdowy) — trzeciego nie zaprezentowano.", zrodla: [Z.fhHome, Z.enA] };

/** Kolejny cykl: od 2027 nowy dostawca strojów (umowa 8-letnia, wg prasy); projekty kompletów 2027 nieopublikowane — gra używa kompletów 2026. */
export const NASTEPNY_CYKL = { od: 2027, opis: "Od 2027 roku reprezentacja zmienia dostawcę strojów — nowe wzory poznamy wraz z ich prezentacją; do tego czasu kadry grają w kompletach 2026.", uwaga: "Od 2027 nowy dostawca strojów (umowa na 8 lat wg doniesień prasowych z 4.09.2026; tabela dostawców w Wikipedii: „2027–”). Projekty kompletów nie są jeszcze znane — do ich publikacji gra używa kompletów 2026.", zrodla: [Z.adidas, Z.plA], pewnosc: "V2" as Pewnosc };

/** Kadry młodzieżowe grają w tych samych wzorach co kadra A (infoboksy Wikipedii U-21 i U-17: wzory `_pol26h`/`_pol26a`;
 *  U-19 — infobox nieaktualny (wzór 2022), przyjęto komplety 2026 jak w pozostałych kadrach). */
export const STROJE_KADR: Record<Kat, { zrodla: string[]; pewnosc: Pewnosc; /** notatka źródłowa — nie wyświetlać */ uwaga: string; /** opis dla gracza */ opis: string }> = {
  A: { zrodla: [Z.enA, Z.nikeHome, Z.nikeAway], pewnosc: "V", uwaga: "Komplety 2026 (domowy biało-czerwono-biały, wyjazdowy czerwony).", opis: "Kadra A gra w biało-czerwonych barwach: u siebie białe koszulki i czerwone spodenki, na wyjazdach cała w czerwieni." },
  U21: { zrodla: [Z.enU21], pewnosc: "V2", uwaga: "Wzory jak kadra A (infobox: _pol26h / _pol26a): domowy biały, czerwone spodenki, białe getry; wyjazdowy cały czerwony.", opis: "Młodzieżówka gra w tych samych wzorach co pierwsza reprezentacja: u siebie biała koszulka, czerwone spodenki i białe getry, na wyjeździe cała czerwona." },
  U20: { zrodla: [Z.enA], pewnosc: "NV", uwaga: "Brak osobnego opisu — przyjęto komplety kadry A (praktyka PZPN: wspólny dostawca dla wszystkich kadr).", opis: "Kadra U-20 występuje w tych samych kompletach co pierwsza reprezentacja: u siebie biało-czerwono, na wyjeździe na czerwono." },
  U19: { zrodla: [Z.enU19], pewnosc: "NV", uwaga: "Infobox Wikipedii pokazuje jeszcze wzór 2022 (wyjazdowy z białymi spodenkami) — przyjęto komplety 2026.", opis: "Kadra U-19 występuje w tych samych kompletach co pierwsza reprezentacja: u siebie biało-czerwono, na wyjeździe na czerwono." },
  U18: { zrodla: [Z.enA], pewnosc: "NV", uwaga: "Przyjęto komplety kadry A.", opis: "Kadra U-18 występuje w tych samych kompletach co pierwsza reprezentacja: u siebie biało-czerwono, na wyjeździe na czerwono." },
  U17: { zrodla: [Z.enU17], pewnosc: "V2", uwaga: "Wzory jak kadra A (infobox: _pol26h / _pol26a).", opis: "Kadra U-17 występuje w tych samych kompletach co pierwsza reprezentacja: u siebie biało-czerwono, na wyjeździe na czerwono." },
  U16: { zrodla: [Z.enA], pewnosc: "NV", uwaga: "Przyjęto komplety kadry A.", opis: "Kadra U-16 występuje w tych samych kompletach co pierwsza reprezentacja: u siebie biało-czerwono, na wyjeździe na czerwono." },
  U15: { zrodla: [Z.enA], pewnosc: "NV", uwaga: "Przyjęto komplety kadry A.", opis: "Kadra U-15 występuje w tych samych kompletach co pierwsza reprezentacja: u siebie biało-czerwono, na wyjeździe na czerwono." },
};

export const strojeKadry = (_kat: Kat): KompletR[] => KOMPLETY_2026;
export const kompletyPola = (kat: Kat) => strojeKadry(kat).filter((k) => !k.bramkarz);
export const kompletyBramkarzy = (kat: Kat) => strojeKadry(kat).filter((k) => k.bramkarz);

// ——— historia strojów (najważniejsze komplety; kolory z szablonów „Strój sportowy” w pl.wikipedii) ———
export interface StrojHistoryczny { rok: string; okazja: string; producent: string; dom: Pick<KompletR, "baza" | "dodatek" | "wzor" | "spodenki" | "getry">; wyj?: Pick<KompletR, "baza" | "dodatek" | "wzor" | "spodenki" | "getry">; opis: string; zrodla: string[] }
const H = (baza: string, dodatek: string, spodenki: string, getry: string, wzor: WzorK = "jednolity") => ({ baza, dodatek, wzor, spodenki, getry });
export const HISTORIA_STROJOW: StrojHistoryczny[] = [
  { rok: "1921–", okazja: "tradycja", producent: "—", dom: H("#ffffff", "#cf0000", "#cf0000", "#ffffff"), opis: "Biała koszulka, czerwone spodenki, białe getry — wzór niezmienny od 1921; w latach 1948–1970 getry w biało-czerwone pasy.", zrodla: [Z.plA] },
  { rok: "1974", okazja: "MŚ 1974 — 3. miejsce", producent: "Adidas (1974–1992)", dom: H("#ffffff", "#cf0000", "#cf0000", "#ffffff"), wyj: H("#cf0000", "#ffffff", "#ffffff", "#cf0000"), opis: "Biała koszulka z czerwonymi paskami na barkach; wyjazdowy czerwony z białymi spodenkami.", zrodla: [Z.plA] },
  { rok: "1982", okazja: "MŚ 1982 — 3. miejsce", producent: "Adidas", dom: H("#ffffff", "#cf0000", "#ffffff", "#ffffff"), wyj: H("#cf0000", "#ffffff", "#cf0000", "#cf0000"), opis: "Domowy cały biały (białe spodenki), wyjazdowy cały czerwony.", zrodla: [Z.plA] },
  { rok: "1986", okazja: "MŚ 1986", producent: "Adidas", dom: H("#ffffff", "#cf0000", "#cf0000", "#ffffff"), wyj: H("#cf0000", "#ffffff", "#ffffff", "#cf0000"), opis: "Biała koszulka z czerwonym dekoltem w serek.", zrodla: [Z.plA] },
  { rok: "1998", okazja: "mecz z Chorwacją", producent: "Nike (1996–1999)", dom: H("#1b2a4a", "#cf0000", "#cf0000", "#1b2a4a"), opis: "Rzadki komplet: granatowe koszulki i czerwone spodenki (w tym samym roku z Luksemburgiem — czarne koszulki).", zrodla: [Z.plA] },
  { rok: "2012", okazja: "EURO 2012 (gospodarz)", producent: "Nike (2009–2026)", dom: H("#ffffff", "#ff0000", "#ff0000", "#ffffff"), wyj: H("#ff0000", "#ffffff", "#ff0000", "#ff0000"), opis: "Domowy biały, czerwone spodenki; wyjazdowy cały czerwony.", zrodla: [Z.plA] },
  { rok: "2014–2015", okazja: "eliminacje EURO 2016", producent: "Nike", dom: H("#ffffff", "#ff0000", "#ffffff", "#ffffff"), wyj: H("#ff0000", "#ffffff", "#ff0000", "#ff0000"), opis: "Biała koszulka z pionowym czerwonym pasem pośrodku i białymi spodenkami; wyjazdowy czerwony z białym pasem.", zrodla: [Z.plA] },
  { rok: "2016", okazja: "EURO 2016 — ćwierćfinał", producent: "Nike", dom: H("#ffffff", "#de161c", "#de161c", "#ffffff"), wyj: H("#de161c", "#ffffff", "#de161c", "#de161c"), opis: "Od 2016 domowy: białe koszulki i czerwone spodenki; wyjazdowy cały czerwony.", zrodla: [Z.plA] },
  { rok: "2018", okazja: "MŚ 2018", producent: "Nike", dom: H("#ffffff", "#f9001c", "#f9001c", "#ffffff"), wyj: H("#f9001c", "#ffffff", "#f9001c", "#f9001c"), opis: "Domowy biały z czerwonymi spodenkami.", zrodla: [Z.plA] },
  { rok: "2021", okazja: "EURO 2020", producent: "Nike", dom: H("#ffffff", "#f40018", "#f40018", "#ffffff"), wyj: H("#f40018", "#ffffff", "#f40018", "#f40018"), opis: "Biało-czerwony domowy, cały czerwony wyjazdowy.", zrodla: [Z.plA] },
  { rok: "2022", okazja: "MŚ 2022 — 1/8 finału", producent: "Nike", dom: H("#ffffff", "#f40018", "#f40018", "#ffffff"), wyj: H("#f9001c", "#ffffff", "#f9001c", "#f9001c"), opis: "Domowy biały, wyjazdowy czerwony.", zrodla: [Z.plA] },
  { rok: "2024", okazja: "EURO 2024", producent: "Nike", dom: H("#ffffff", "#f40018", "#f40018", "#ffffff"), wyj: H("#f9001c", "#ffffff", "#f9001c", "#f9001c"), opis: "Domowy biały, wyjazdowy czerwony.", zrodla: [Z.plA] },
];

// ——— herb na koszulce: godło RP (G60, sesja 7) ———
// Na strojach meczowych reprezentacji Polski jest herb państwowy (godło RP), nie logo PZPN — pl.wikipedia (sekcja „Stroje”:
// „Ubiór reprezentacji tradycyjnie ozdabiany jest polskim herbem państwowym”, od 2014 bez marki PZPN; obowiązek ustawowy od 2012)
// i en.wikipedia (infoboks: Badge = Herb Polski.svg; „The kit has traditionally been adorned with the coat of arms of Poland”) —
// dwa zgodne źródła (sprawdzone 25.12.2026; pzpn.pl odpowiedział 403). Logo PZPN (herb federacji POL w herby.ts) zostaje
// tam, gdzie pokazujemy federację. Plik: data/godloRpDane.ts (Commons, domena publiczna — LICENCJE/MAPA.md).
/** Herb na koszulce reprezentacji Polski (data URI PNG): prawdziwe godło RP, bez tła. */
export function herbKadryUri(): string { return GODLO_RP_URI; }

// ——— barwy rywali i wybór kompletu na mecz ———
export interface StrojRywala { baza: string; spodenki: string; getry?: string; dodatek?: string; wzor?: WzorK }
export interface StrojeRywala { dom: StrojRywala; wyj?: StrojRywala; trzeci?: StrojRywala; bramkarze?: StrojRywala[]; zrodla?: string[] }
type DostawcaStrojow = (kraj: string, kat: Kat) => StrojeRywala | null | undefined;
const dostawcy: DostawcaStrojow[] = [];
/** API dla modułu rywali zagranicznych (src/data/reprezentacje-zagraniczne/): rejestruje źródło strojów kraju (3 + 3 komplety). */
export function rejestrujStrojeRywali(f: DostawcaStrojow) { if (!dostawcy.includes(f)) dostawcy.push(f); }

/** Zapas, gdy moduł rywali nie podał strojów: barwy flagi (koszulka/spodenki) — tylko do kontrastu, nie jako „prawdziwy strój”. */
const FLAGI: Record<string, [string, string, string?]> = {
  "Szwecja": ["#fecc02", "#006aa7"], "Bośnia i Hercegowina": ["#002395", "#ffffff"], "Rumunia": ["#fcd116", "#002b7f"], "Włochy": ["#0b4ea2", "#ffffff"], "Hiszpania": ["#c60b1e", "#1b2a4a"],
  "Francja": ["#1d2c5e", "#ffffff"], "Anglia": ["#ffffff", "#1b2a4a"], "Niemcy": ["#ffffff", "#111111"], "Portugalia": ["#c8102e", "#006600"], "Holandia": ["#f36c21", "#ffffff"], "Belgia": ["#c8102e", "#c8102e"],
  "Chorwacja": ["#ffffff", "#ffffff", "#c8102e"], "Szwajcaria": ["#d52b1e", "#ffffff"], "Austria": ["#ed2939", "#ffffff"], "Dania": ["#c8102e", "#ffffff"], "Czechy": ["#d7141a", "#ffffff"], "Serbia": ["#c6363c", "#0c4076"],
  "Turcja": ["#e30a17", "#ffffff"], "Ukraina": ["#ffd500", "#ffd500"], "Węgry": ["#cd2a3e", "#ffffff"], "Norwegia": ["#ba0c2f", "#ffffff"], "Szkocja": ["#1b2a4a", "#ffffff"], "Walia": ["#c8102e", "#c8102e"],
  "Irlandia": ["#169b62", "#ffffff"], "Irlandia Północna": ["#169b62", "#ffffff"], "Słowenia": ["#ffffff", "#ffffff", "#005ce6"], "Słowacja": ["#ffffff", "#0b4ea2"], "Grecja": ["#0d5eaf", "#ffffff"], "Albania": ["#e41e20", "#e41e20"],
  "Gruzja": ["#ffffff", "#ffffff"], "Islandia": ["#02529c", "#ffffff"], "Finlandia": ["#ffffff", "#002f6c"], "Czarnogóra": ["#c40308", "#c40308"], "Macedonia Północna": ["#d20000", "#d20000"], "Armenia": ["#d90012", "#0033a0"],
  "Litwa": ["#fdb913", "#006a44"], "Łotwa": ["#9e3039", "#ffffff"], "Estonia": ["#0072ce", "#111111"], "Białoruś": ["#ffffff", "#c8313e"], "Izrael": ["#ffffff", "#0038b8"], "Kazachstan": ["#00afca", "#00afca"],
  "Cypr": ["#1e4aa8", "#ffffff"], "Luksemburg": ["#ef3340", "#ef3340"], "Andora": ["#10069f", "#fedf00"], "Malta": ["#cf142b", "#ffffff"], "Wyspy Owcze": ["#ffffff", "#0065bd"], "Gibraltar": ["#da000c", "#ffffff"],
  "Liechtenstein": ["#002b7f", "#ce1126"], "San Marino": ["#5eb6e4", "#ffffff"], "Mołdawia": ["#0046ae", "#cc092f"], "Azerbejdżan": ["#ffffff", "#ffffff"], "Kosowo": ["#244aa5", "#244aa5"], "Bułgaria": ["#ffffff", "#00966e"],
  "Rosja": ["#ffffff", "#0039a6"], "Brazylia": ["#ffdc02", "#0a3d91"], "Argentyna": ["#75aadb", "#111111"], "Urugwaj": ["#5cbfeb", "#111111"], "Meksyk": ["#006847", "#ffffff"], "USA": ["#ffffff", "#0a3161"],
  "Kanada": ["#d80621", "#d80621"], "Japonia": ["#0a2a6b", "#ffffff"], "Korea Południowa": ["#cd2e3a", "#111111"], "Maroko": ["#c1272d", "#006233"], "Senegal": ["#ffffff", "#ffffff"], "Nigeria": ["#008751", "#ffffff"],
};
export function strojeRywala(kraj: string, kat: Kat): StrojeRywala & { zrodlo: "modul" | "flaga" } {
  for (const f of dostawcy) { const x = f(kraj, kat); if (x?.dom) return { ...x, zrodlo: "modul" }; }
  const [a, b, c] = FLAGI[kraj] ?? ["#1e3a8a", "#ffffff"];
  return { dom: { baza: a, spodenki: b, getry: c ?? a }, wyj: { baza: b === a ? "#ffffff" : b, spodenki: a, getry: b }, zrodlo: "flaga" };
}

const rgb = (h: string) => { const x = h.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Odległość barw (ważona percepcyjnie, „redmean”) — 0…~765. */
export function rozniceBarw(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b); const rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}
const kontrast = (k: Pick<KompletR, "baza" | "spodenki">, r: StrojRywala) => rozniceBarw(k.baza, r.baza) * 0.7 + rozniceBarw(k.spodenki, r.spodenki) * 0.3;

export interface WyborKompletu { pole: KompletR; bramkarz: KompletR; rywal: StrojRywala; rywalKomplet: "domowy" | "wyjazdowy" | "trzeci"; powod: string }
/** Komplet na mecz: gospodarz gra w domowym (o ile kontrastuje), gość dobiera komplet kontrastujący z gospodarzem (Przepisy gry,
 *  art. 4; UEFA Equipment Regulations). Bramkarz — komplet najbardziej odróżniający się od obu drużyn z pola. */
export function kompletNaMecz(kat: Kat, rywal: string, polskaGospodarzem: boolean): WyborKompletu {
  const pole = kompletyPola(kat), gk = kompletyBramkarzy(kat), sr = strojeRywala(rywal, kat);
  const PROG = 220;
  let mojK: KompletR, ich: StrojRywala, ichN: WyborKompletu["rywalKomplet"], powod: string;
  if (polskaGospodarzem) {
    mojK = pole[0];
    const opcje: [StrojRywala | undefined, WyborKompletu["rywalKomplet"]][] = [[sr.dom, "domowy"], [sr.wyj, "wyjazdowy"], [sr.trzeci, "trzeci"]];
    const ok = opcje.find(([x]) => x && kontrast(mojK, x) >= PROG) ?? opcje.filter(([x]) => x).sort((a, b) => kontrast(mojK, b[0]!) - kontrast(mojK, a[0]!))[0];
    ich = ok[0]!; ichN = ok[1]; powod = `Polska gospodarzem — komplet domowy; ${rywal} w komplecie ${ichN === "domowy" ? "domowym" : ichN === "wyjazdowy" ? "wyjazdowym" : "trzecim"}.`;
  } else {
    ich = sr.dom; ichN = "domowy";
    const best = [...pole].sort((a, b) => kontrast(b, ich) - kontrast(a, ich));
    mojK = kontrast(pole[0], ich) >= PROG ? pole[0] : best[0];
    powod = mojK === pole[0] ? `Gospodarz ${rywal} w domowym — Polska w domowym (kontrast wystarczający).` : `Gospodarz ${rywal} w domowym — Polska w komplecie „${mojK.nazwa}” (kontrast z koszulką gospodarza).`;
  }
  const bramkarz = [...gk].sort((a, b) => Math.min(rozniceBarw(b.baza, mojK.baza), rozniceBarw(b.baza, ich.baza)) - Math.min(rozniceBarw(a.baza, mojK.baza), rozniceBarw(a.baza, ich.baza)))[0];
  return { pole: mojK, bramkarz, rywal: ich, rywalKomplet: ichN, powod };
}
