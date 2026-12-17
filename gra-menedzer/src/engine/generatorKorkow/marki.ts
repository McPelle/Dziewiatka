// Marki butów i rękawic — WYMYŚLONE (zasada projektu: generowani producenci i sponsorzy nie mogą przypominać prawdziwych).
// Każda marka ma własny znak rysowany w 3D jako prosty kształt geometryczny (shader korki3d.ts: ZNAK_*), linie modeli
// w kategoriach znanych z rynku (szybkość, kontrola, siła, komfort, klasyka ze skóry naturalnej, budżet, dziecięce)
// i segment cenowy. Lista ZAKAZANE_MOTYWY i PRAWDZIWE_MARKI służy testerowi (scripts/korki/tester.ts): żaden znak
// nie może być motywem kojarzonym z prawdziwym producentem (trzy równoległe paski, „haczyk”, łuk od pięty, podwójny romb,
// jodełka, skośna litera N, łapa, ptak, skrzyżowane paski…), a żadna nazwa nie może być bliska nazwie prawdziwej marki.

/** Kształt znaku marki (shader: indeks 0…8). Wyłącznie proste figury — sprawdzone z listą ZAKAZANE_MOTYWY. */
export type ZnakMarki = "pierscien" | "heksagon" | "gwiazda" | "blyskawica" | "polksiezyc" | "krzyzyk" | "kropki" | "kwadraty" | "trojkat";
export const ZNAKI: ZnakMarki[] = ["pierscien", "heksagon", "gwiazda", "blyskawica", "polksiezyc", "krzyzyk", "kropki", "kwadraty", "trojkat"];
export const NAZWA_ZNAKU: Record<ZnakMarki, string> = {
  pierscien: "pierścień", heksagon: "sześciokąt", gwiazda: "pięcioramienna gwiazda", blyskawica: "błyskawica", polksiezyc: "półksiężyc",
  krzyzyk: "krzyżyk", kropki: "trzy kropki w trójkącie", kwadraty: "dwa zachodzące kwadraty", trojkat: "trójkąt z prześwitem",
};

export type Segment = "premium" | "sredni" | "budzet" | "dzieciecy";
export type KategoriaLinii = "szybkosc" | "kontrola" | "sila" | "komfort" | "klasyka" | "budzet" | "dziecieca";
export type Poziom = "elita" | "pro" | "akademia" | "klub" | "market";
export const NAZWA_KATEGORII: Record<KategoriaLinii, string> = {
  szybkosc: "szybkość (lekka cholewka)", kontrola: "kontrola piłki (prążkowana strefa podbicia)", sila: "siła strzału (usztywnione podbicie)",
  komfort: "komfort (szeroka forma, miękka wkładka)", klasyka: "klasyka — skóra naturalna", budzet: "model budżetowy", dziecieca: "model dziecięcy (rzepy)",
};
export const NAZWA_POZIOMU: Record<Poziom, string> = { elita: "wersja elitarna (meczowa zawodowców)", pro: "wersja pro", akademia: "wersja akademia", klub: "wersja klubowa", market: "model z marketu" };
/** Orientacyjne ceny detaliczne w Polsce 2025/26 (zł) dla poziomu modelu — widełki z cenników sklepów sportowych. */
export const CENA_POZIOMU: Record<Poziom, [number, number]> = { elita: [999, 1449], pro: [529, 849], akademia: [259, 429], klub: [149, 259], market: [69, 149] };

export type Kroj = "niski" | "skarpeta" | "bezSznurowek" | "boczneSznurowanie";
export const NAZWA_KROJU: Record<Kroj, string> = { niski: "niski krój", skarpeta: "z kołnierzem-skarpetą", bezSznurowek: "bez sznurówek", boczneSznurowanie: "sznurowanie boczne" };
export type Material = "syntetyk" | "dzianina" | "skora" | "skoraKangura";
export const NAZWA_MATERIALU: Record<Material, string> = { syntetyk: "syntetyczna cholewka", dzianina: "cholewka z dzianiny", skora: "skóra cielęca", skoraKangura: "miękka skóra naturalna w stylu „kangurzym”" };

export interface Linia { nazwa: string; kategoria: KategoriaLinii; poziomy: Poziom[]; kroje: Kroj[]; material: Material[]; /** od którego roku seria ma numerację generacji */ start: number; /** co ile sezonów nowa generacja */ cykl: number }
export interface Marka {
  id: string; nazwa: string; znak: ZnakMarki; /** znak pełny (true) czy konturowy */ pelny: boolean; segment: Segment;
  /** krótki opis „pochodzenia” — fikcyjny */ opis: string; kolor: string; linie: Linia[];
  /** marka robi też rękawice bramkarskie */ rekawice?: boolean;
  /** waga udziału w rynku (elita / pro / niżej) */ udzial: [number, number, number];
  /** 1.6.3: kraj „pochodzenia” marki (fikcyjny opis rynku) */ pochodzenie?: Pochodzenie;
  /** 1.6.3: znak 3D = logo marki z generatora logo (ui/logoSponsora, „znak”, bez tła) zamiast figury SDF */ logo?: boolean;
  /** 1.6.3: wspólny gigant — ta sama marka szyje też stroje klubowe (lista PRODUCENCI) */ strojowa?: boolean;
}
export type Pochodzenie = "IT" | "DE" | "BR" | "JP" | "ES" | "EN" | "SKAND" | "PL" | "global";
export const NAZWA_POCHODZENIA: Record<Pochodzenie, string> = { IT: "włoska", DE: "niemiecka", BR: "brazylijska", JP: "japońska", ES: "hiszpańska", EN: "angielska", SKAND: "skandynawska", PL: "polska", global: "globalna" };

const L = (nazwa: string, kategoria: KategoriaLinii, poziomy: Poziom[], kroje: Kroj[], material: Material[], start: number, cykl = 2): Linia => ({ nazwa, kategoria, poziomy, kroje, material, start, cykl });
const PRO: Poziom[] = ["elita", "pro", "akademia", "klub"];

export const MARKI: Marka[] = [
  { id: "velkor", nazwa: "Velkor", znak: "blyskawica", pelny: true, segment: "premium", kolor: "#ff5a1f", udzial: [26, 20, 9], rekawice: true,
    opis: "globalny producent obuwia sportowego, specjalizacja: lekkie buty szybkościowe",
    linie: [L("Strzała", "szybkosc", PRO, ["niski", "skarpeta"], ["syntetyk"], 2014), L("Rdzeń", "kontrola", PRO, ["skarpeta", "niski", "bezSznurowek"], ["dzianina", "syntetyk"], 2016), L("Taran", "sila", PRO, ["niski"], ["syntetyk"], 2019, 3)] },
  { id: "tarnis", nazwa: "Tarnis", znak: "heksagon", pelny: false, segment: "premium", kolor: "#1e88e5", udzial: [24, 18, 8], rekawice: true,
    opis: "marka z tradycją w bucie piłkarskim, znana z modeli do kontroli piłki",
    linie: [L("Ostoja", "kontrola", PRO, ["niski", "skarpeta"], ["dzianina", "syntetyk"], 2012), L("Iskra", "szybkosc", PRO, ["niski"], ["syntetyk"], 2017), L("Mistral", "klasyka", ["elita", "pro", "akademia"], ["niski"], ["skoraKangura", "skora"], 2008, 3)] },
  { id: "gromba", nazwa: "Gromba", znak: "trojkat", pelny: false, segment: "premium", kolor: "#d81e2a", udzial: [16, 14, 7],
    opis: "producent stawiający na stabilność i siłę strzału; modele dla obrońców i napastników",
    linie: [L("Kowadło", "sila", PRO, ["niski", "skarpeta"], ["syntetyk"], 2015), L("Wir", "szybkosc", PRO, ["niski", "bezSznurowek"], ["syntetyk", "dzianina"], 2020), L("Fundament", "komfort", ["pro", "akademia", "klub"], ["niski"], ["syntetyk"], 2018, 3)] },
  { id: "zefira", nazwa: "Zefira", znak: "polksiezyc", pelny: true, segment: "premium", kolor: "#14c8c0", udzial: [14, 12, 6], rekawice: true,
    opis: "młodsza marka ze śmiałą kolorystyką i krojami bez sznurówek",
    linie: [L("Lot", "szybkosc", PRO, ["bezSznurowek", "skarpeta", "niski"], ["dzianina", "syntetyk"], 2018), L("Cisza", "kontrola", PRO, ["skarpeta", "bezSznurowek"], ["dzianina"], 2021)] },
  { id: "mirello", nazwa: "Mirello", znak: "pierscien", pelny: false, segment: "sredni", kolor: "#c9a227", udzial: [7, 8, 7],
    opis: "rzemieślnicza wytwórnia butów ze skóry naturalnej — klasyczne czarne modele, szyte ręcznie",
    linie: [L("Bottega", "klasyka", ["elita", "pro", "akademia"], ["niski", "boczneSznurowanie"], ["skoraKangura", "skora"], 2005, 4), L("Classico", "klasyka", ["akademia", "klub"], ["niski"], ["skora"], 2010, 4)] },
  { id: "kanvo", nazwa: "Kanvo", znak: "kwadraty", pelny: true, segment: "sredni", kolor: "#6a2cd8", udzial: [5, 9, 10],
    opis: "marka komfortowa: szerokie formy, dobre dla stopy z haluksami i dla weteranów",
    linie: [L("Ulga", "komfort", ["pro", "akademia", "klub"], ["niski"], ["syntetyk", "skora"], 2013, 3), L("Tempo", "szybkosc", ["akademia", "klub"], ["niski"], ["syntetyk"], 2019)] },
  { id: "oskarp", nazwa: "Oskarp", znak: "krzyzyk", pelny: true, segment: "sredni", kolor: "#2e7d32", udzial: [4, 8, 10],
    opis: "środkowoeuropejski producent sprzętu klubowego, popularny w akademiach",
    linie: [L("Rewir", "kontrola", ["pro", "akademia", "klub"], ["niski", "skarpeta"], ["syntetyk"], 2016), L("Grot", "sila", ["akademia", "klub"], ["niski"], ["syntetyk"], 2014, 3)] },
  { id: "fjerda", nazwa: "Fjerda", znak: "kropki", pelny: true, segment: "sredni", kolor: "#b9bec4", udzial: [4, 5, 4],
    opis: "skandynawski styl: minimalistyczne buty, stonowane barwy, sznurowanie boczne",
    linie: [L("Fjell", "komfort", ["pro", "akademia"], ["boczneSznurowanie", "niski"], ["skora", "syntetyk"], 2017, 3), L("Bris", "szybkosc", ["pro", "akademia", "klub"], ["boczneSznurowanie", "skarpeta"], ["syntetyk"], 2021)] },
  { id: "duntra", nazwa: "Duntra", znak: "gwiazda", pelny: false, segment: "budzet", kolor: "#ffe600", udzial: [0, 3, 12],
    opis: "polska marka budżetowa z Podkarpacia — buty dla klubów amatorskich i szkółek",
    linie: [L("Liga", "budzet", ["klub", "market"], ["niski"], ["syntetyk"], 2011, 3), L("Derby", "kontrola", ["akademia", "klub"], ["niski"], ["syntetyk"], 2015, 3)] },
  { id: "ligowiec", nazwa: "Ligowiec", znak: "kwadraty", pelny: false, segment: "budzet", kolor: "#111111", udzial: [0, 1, 11],
    opis: "marka własna dużego dyskontu sportowego — tanie korki z półki",
    linie: [L("Start", "budzet", ["market"], ["niski"], ["syntetyk"], 2016, 2), L("Strzał", "budzet", ["market", "klub"], ["niski"], ["syntetyk"], 2018, 2)] },
  { id: "brevo", nazwa: "Brevo", znak: "heksagon", pelny: true, segment: "budzet", kolor: "#ff3d8b", udzial: [0, 1, 8],
    opis: "tania marka z hipermarketów, popularna wśród „szóstek” i oldbojów",
    linie: [L("Gol", "budzet", ["market"], ["niski"], ["syntetyk"], 2014, 2)] },
  { id: "kolibro", nazwa: "Kolibro", znak: "gwiazda", pelny: true, segment: "dzieciecy", kolor: "#ff9800", udzial: [0, 0, 3],
    opis: "buty dla dzieci i juniorów młodszych — rzepy, miękkie kołki",
    linie: [L("Mini", "dziecieca", ["klub", "market"], ["niski"], ["syntetyk"], 2015, 2), L("Junior", "dziecieca", ["akademia", "klub"], ["niski", "skarpeta"], ["syntetyk"], 2017, 2)] },
];

// ——— 1.6.3: 38 kolejnych marek (razem 50; paczka P2: +50 specjalistów — razem 100; rejestr: dopisanie wiersza do GIGANCI/SPECJALISCI = nowa marka — kolejne 50 do 100 bez zmian w kodzie) — wspólni giganci z producentami strojów + specjaliści od butów ———
// Giganci: te same nazwy co w sezon.ts PRODUCENCI (tam szyją stroje klubowe); bez nazw bliskich prawdziwym markom sportowym.
// Specjaliści: rzemiosło włoskie, niemiecka technika, brazylijski futsal, japońska precyzja, hiszpańska cancha, angielska
// klasyka, skandynawski minimalizm, polskie marki lokalne i budżetowe. Znak 3D: logo z generatora (bez tła, kanał alfa).
const NAZWY_LINII: Record<KategoriaLinii, string[]> = {
  szybkosc: ["Sprint", "Błysk", "Zryw", "Raca", "Smuga", "Pęd", "Strzała", "Kontra"], kontrola: ["Dotyk", "Precyzja", "Czucie", "Rozgrywka", "Podanie", "Prowadzenie"],
  sila: ["Bomba", "Impet", "Huk", "Taran", "Pocisk"], komfort: ["Ulga", "Miękki", "Komfort", "Wygoda"], klasyka: ["Klasyk", "Tradycja", "Skórzany", "Retro"],
  budzet: ["Gol", "Liga", "Start", "Mecz", "Szkółka"], dziecieca: ["Mini", "Junior"],
};
type DefMarki = [nazwa: string, poch: Pochodzenie, segment: Segment, udzial: [number, number, number], strojowa?: boolean];
const GIGANCI: DefMarki[] = ([
  ["Strefa", 2.2], ["Sportivo", 2], ["Vigor", 1.8], ["Aero", 1.8], ["Pulsar", 1.6], ["Atleta", 1.6], ["Rexon", 1.4], ["Volt", 1.4], ["Kadar", 1.2], ["Orkan", 1.2],
  ["Zenit", 1.2], ["Lider", 1.1], ["Olimp", 1], ["Taurus", 1], ["Nord", 0.9], ["Kondor", 0.9], ["Spark", 0.8], ["Furia", 0.8], ["Impuls", 0.8], ["Tytan", 0.7],
  ["Grom", 0.7], ["Fenix", 0.6], ["Kometa", 0.6], ["Wulkan", 0.5], ["Huragan", 0.5], ["Sfera", 0.5],
] as [string, number][]).map(([n, w], i) => [n, "global", i < 18 ? "premium" : "sredni", [w * 1.4, w * 0.9, 1 + w * 1.4], true]);
const SPECJALISCI: DefMarki[] = [
  ["Calvetta", "IT", "premium", [1.2, 0.6, 0.4]], ["Sorvetti", "IT", "sredni", [0.5, 0.4, 0.8]],
  ["Haldner", "DE", "premium", [0.8, 0.6, 0.8]],
  ["Gingado", "BR", "premium", [0.7, 0.4, 0.5]],
  ["Hayate", "JP", "premium", [0.9, 0.5, 0.4]],
  ["Remate", "ES", "sredni", [0.4, 0.5, 0.9]],
  ["Ashcombe", "EN", "premium", [0.5, 0.3, 0.3]],
  ["Vindur", "SKAND", "premium", [0.4, 0.3, 0.3]],
  ["Murawa", "PL", "sredni", [0.1, 0.5, 2.4]], ["Orlik", "PL", "budzet", [0, 0.2, 2.6]], ["Wolej", "PL", "sredni", [0.1, 0.4, 1.8]],
  ["Ekogol", "global", "budzet", [0, 0, 2]],
  // paczka P2 (punkt 45): +50 marek butów (razem 100) — nazwy własne, bez kolizji i bez podobieństwa do prawdziwych marek;
  // znak = logo z generatora (ten sam styl co pozostałe), linie modeli z segmentu i pochodzenia (nowaMarka)
  ["Benvolta", "IT", "premium", [0.6, 0.4, 0.3]], ["Scattino", "IT", "sredni", [0.2, 0.4, 0.8]], ["Corvanti", "IT", "premium", [0.6, 0.4, 0.3]], ["Tornaccio", "IT", "sredni", [0.2, 0.4, 0.8]],
  ["Velaria", "IT", "sredni", [0.2, 0.4, 0.8]], ["Pallaro", "IT", "budzet", [0, 0.15, 1.2]], ["Steinholt", "DE", "premium", [0.6, 0.4, 0.3]], ["Lauffeld", "DE", "sredni", [0.2, 0.4, 0.8]],
  ["Brenngard", "DE", "sredni", [0.2, 0.4, 0.8]], ["Torstahl", "DE", "premium", [0.6, 0.4, 0.3]], ["Felsgrund", "DE", "budzet", [0, 0.15, 1.2]], ["Ginjeiro", "BR", "premium", [0.6, 0.4, 0.3]],
  ["Pedalada", "BR", "sredni", [0.2, 0.4, 0.8]], ["Chutaco", "BR", "sredni", [0.2, 0.4, 0.8]], ["Malandro", "BR", "budzet", [0, 0.15, 1.2]], ["Varzeano", "BR", "sredni", [0.2, 0.4, 0.8]],
  ["Kazeno", "JP", "premium", [0.6, 0.4, 0.3]], ["Shunsoku", "JP", "premium", [0.6, 0.4, 0.3]], ["Tobira", "JP", "sredni", [0.2, 0.4, 0.8]], ["Kirameki", "JP", "sredni", [0.2, 0.4, 0.8]],
  ["Ikazuchi", "JP", "budzet", [0, 0.15, 1.2]], ["Regateo", "ES", "sredni", [0.2, 0.4, 0.8]], ["Remolino", "ES", "premium", [0.6, 0.4, 0.3]], ["Chilena", "ES", "sredni", [0.2, 0.4, 0.8]],
  ["Tiquito", "ES", "budzet", [0, 0.15, 1.2]], ["Pisada", "ES", "sredni", [0.2, 0.4, 0.8]], ["Thornbury", "EN", "premium", [0.6, 0.4, 0.3]], ["Wexley", "EN", "sredni", [0.2, 0.4, 0.8]],
  ["Brackenford", "EN", "sredni", [0.2, 0.4, 0.8]], ["Ellingham", "EN", "budzet", [0, 0.15, 1.2]], ["Corbridge", "EN", "premium", [0.6, 0.4, 0.3]], ["Fjordvik", "SKAND", "premium", [0.6, 0.4, 0.3]],
  ["Tindra", "SKAND", "sredni", [0.2, 0.4, 0.8]], ["Brisvind", "SKAND", "sredni", [0.2, 0.4, 0.8]], ["Snoleik", "SKAND", "budzet", [0, 0.15, 1.2]], ["Vargfjell", "SKAND", "sredni", [0.2, 0.4, 0.8]],
  ["Przewrotka", "PL", "sredni", [0.05, 0.4, 1.6]], ["Kiwka", "PL", "budzet", [0, 0.2, 1.8]], ["Szpic", "PL", "sredni", [0.05, 0.4, 1.6]], ["Lobik", "PL", "budzet", [0, 0.2, 1.8]],
  ["Wślizg", "PL", "sredni", [0.05, 0.4, 1.6]], ["Drybling", "PL", "sredni", [0.05, 0.4, 1.6]], ["Zwód", "PL", "budzet", [0, 0.2, 1.8]], ["Nożyce", "PL", "budzet", [0, 0.2, 1.8]],
  ["Piętka", "PL", "sredni", [0.05, 0.4, 1.6]], ["Podcinka", "PL", "budzet", [0, 0.2, 1.8]], ["Kickora", "global", "budzet", [0, 0.15, 1.2]], ["Strikeo", "global", "budzet", [0, 0.15, 1.2]],
  ["Futbix", "global", "sredni", [0.2, 0.4, 0.8]], ["Balonix", "global", "budzet", [0, 0.15, 1.2]],
];
const KOLORY_MAREK = ["#e53935", "#1e88e5", "#43a047", "#fdd835", "#8e24aa", "#fb8c00", "#00acc1", "#d81b60", "#3949ab", "#7cb342", "#6d4c41", "#546e7a", "#c0ca33", "#f4511e", "#00897b", "#5e35b1"];
const fnvM = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function nowaMarka([nazwa, poch, segment, udz, strojowa]: DefMarki): Marka {
  const udzial: [number, number, number] = strojowa ? udz : [udz[0], udz[1] * 0.7, udz[2]];
  const h = fnvM("marka:" + nazwa), id = nazwa.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
  const wyb = <T,>(a: T[], s: string) => a[fnvM(nazwa + "|" + s) % a.length];
  const lin = (kat: KategoriaLinii, poz: Poziom[], kroje: Kroj[], mat: Material[], i: number) => L(wyb(NAZWY_LINII[kat], kat), kat, poz, kroje, mat, 2008 + (fnvM(nazwa + kat) % 16), 2 + ((h >>> i) & 1));
  const linie: Linia[] = segment === "premium" ? [lin("szybkosc", PRO, ["niski", "skarpeta"], ["syntetyk", "dzianina"], 1), lin("kontrola", PRO, ["skarpeta", "niski", "bezSznurowek"], ["dzianina", "syntetyk"], 2),
    poch === "IT" || poch === "EN" ? lin("klasyka", ["elita", "pro", "akademia"], ["niski", "boczneSznurowanie"], ["skoraKangura", "skora"], 3) : lin("sila", PRO, ["niski"], ["syntetyk"], 3)]
    : segment === "sredni" ? [lin(poch === "SKAND" || poch === "DE" ? "komfort" : "kontrola", ["pro", "akademia", "klub"], poch === "SKAND" ? ["boczneSznurowanie", "niski"] : ["niski", "skarpeta"], ["syntetyk", "skora"], 1),
      lin(poch === "IT" ? "klasyka" : "szybkosc", ["pro", "akademia", "klub"], ["niski"], poch === "IT" ? ["skora"] : ["syntetyk"], 2), lin("budzet", ["klub", "market"], ["niski"], ["syntetyk"], 3)]
    : [lin("budzet", ["klub", "market"], ["niski"], ["syntetyk"], 1), lin("kontrola", ["akademia", "klub"], ["niski"], ["syntetyk"], 2)];
  const opis = strojowa ? "globalny producent strojów i obuwia — szyje też komplety klubowe, w butach szeroka oferta od elity po szkółki"
    : `${NAZWA_POCHODZENIA[poch]} marka ${segment === "premium" ? "specjalistyczna z modelami dla zawodowców" : segment === "sredni" ? "średniej półki, popularna w klubach" : "budżetowa (sklepy lokalne, markety)"}`;
  return { id, nazwa, znak: ZNAKI[h % ZNAKI.length], pelny: ((h >>> 4) & 1) === 1, segment, opis, kolor: KOLORY_MAREK[(h >>> 8) % KOLORY_MAREK.length], linie, udzial, pochodzenie: poch, logo: true, strojowa: !!strojowa };
}
MARKI.push(...[...GIGANCI, ...SPECJALISCI].map(nowaMarka));
// znak 3D wszystkich marek = logo z generatora (bez tła); figury SDF (ZNAKI) zostają jako zapas, gdy logo nie jest dostępne
for (const m of MARKI) m.logo = true;
export const MARKA = Object.fromEntries(MARKI.map((m) => [m.id, m])) as Record<string, Marka>;

/** Marki rękawic bramkarskich (wymyślone): specjaliści + premium producenci butów (rekawice: true). */
export interface MarkaRekawic { id: string; nazwa: string; znak: ZnakMarki; pelny: boolean; segment: Segment; opis: string;
  /** 1.6.3: tylko rękawice (specjalista) czy gigant robiący też buty (ta sama marka w MARKI) */ specjalista: boolean; pochodzenie?: Pochodzenie;
  /** waga udziału (elita / pro / niżej) */ udzial: [number, number, number] }
// 1.6.3: 50 marek rękawic bramkarskich — 36 wyłącznie rękawicowych (polskie i zagraniczne) + 14 gigantów z rejestru butów
// (umowa „jedna marka”: korki i rękawice bramkarza tej samej marki). Paczka P2: +50 wyłącznie rękawicowych — razem 100.
type DefR = [nazwa: string, poch: Pochodzenie, segment: Segment, udzial: [number, number, number]];
const SPECJALISCI_REKAWIC: DefR[] = [
  ["Parado", "global", "premium", [3, 2.5, 1]], ["Klamra", "PL", "sredni", [0.6, 1.4, 2]], ["Gripnor", "SKAND", "premium", [2.4, 2, 1]], ["Chwytak", "PL", "budzet", [0, 0.3, 2.5]],
  ["Robin", "PL", "sredni", [0.4, 1, 1.6]], ["Piąstka", "PL", "budzet", [0, 0.4, 2]], ["Pewniak", "PL", "sredni", [0.5, 1, 1.4]], ["Zasieki", "PL", "sredni", [0.3, 0.8, 1.2]],
  ["Wykop", "PL", "budzet", [0, 0.3, 1.8]], ["Szczupak", "PL", "sredni", [0.6, 1.2, 1.2]], ["Bastion", "PL", "premium", [1, 1, 0.8]], ["Kapsel", "PL", "budzet", [0, 0.2, 1.5]],
  ["Manopla", "ES", "premium", [1.6, 1.2, 0.6]], ["Guanto", "IT", "premium", [1.8, 1.3, 0.6]], ["Presa", "IT", "sredni", [0.8, 0.9, 0.8]], ["Fangen", "DE", "premium", [2, 1.6, 0.8]],
  ["Griffo", "IT", "sredni", [0.7, 0.9, 0.8]], ["Haltar", "DE", "sredni", [0.9, 1, 0.9]], ["Keepwell", "EN", "premium", [1.4, 1.1, 0.6]], ["Palmora", "ES", "sredni", [0.6, 0.8, 0.8]],
  ["Latexa", "global", "sredni", [0.5, 0.8, 1.1]], ["Fingtec", "global", "premium", [1.5, 1.2, 0.6]], ["Catchley", "EN", "sredni", [0.6, 0.8, 0.8]], ["Grabbit", "EN", "budzet", [0, 0.3, 1.4]],
  ["Saveur", "global", "sredni", [0.5, 0.7, 0.7]], ["Parata", "IT", "premium", [1.2, 1, 0.5]], ["Defenso", "global", "budzet", [0, 0.4, 1.6]], ["Torwand", "DE", "sredni", [0.7, 0.9, 0.9]],
  ["Handvik", "SKAND", "sredni", [0.6, 0.7, 0.6]], ["Greppa", "SKAND", "sredni", [0.4, 0.6, 0.6]], ["Maozinha", "BR", "sredni", [0.5, 0.6, 0.7]], ["Defesa", "BR", "premium", [1, 0.8, 0.5]],
  ["Agarre", "ES", "sredni", [0.5, 0.7, 0.7]], ["Atajo", "ES", "budzet", [0, 0.3, 1.2]], ["Tsukamu", "JP", "premium", [0.9, 0.7, 0.4]], ["Mamoru", "JP", "sredni", [0.4, 0.5, 0.5]],
  // paczka P2 (punkt 45): +50 marek rękawic (razem 100) — wyłącznie rękawicowe, nazwy własne
  ["Pułapka", "PL", "premium", [1, 0.9, 0.5]], ["Zaporka", "PL", "sredni", [0.4, 0.8, 1]], ["Rygiel", "PL", "budzet", [0, 0.3, 1.4]], ["Kłódka", "PL", "sredni", [0.4, 0.8, 1]],
  ["Pajęczyna", "PL", "budzet", [0, 0.3, 1.4]], ["Murek", "PL", "premium", [1, 0.9, 0.5]], ["Wyrzut", "PL", "sredni", [0.4, 0.8, 1]], ["Odbicie", "PL", "budzet", [0, 0.3, 1.4]],
  ["Łapacz", "PL", "sredni", [0.4, 0.8, 1]], ["Paluch", "PL", "budzet", [0, 0.3, 1.4]], ["Zatrzask", "PL", "premium", [1, 0.9, 0.5]], ["Strażnik", "PL", "sredni", [0.4, 0.8, 1]],
  ["Wyskok", "PL", "budzet", [0, 0.3, 1.4]], ["Przedpole", "PL", "sredni", [0.4, 0.8, 1]], ["Słupek", "PL", "budzet", [0, 0.3, 1.4]], ["Uscita", "IT", "premium", [1, 0.9, 0.5]],
  ["Tuffo", "IT", "sredni", [0.4, 0.8, 1]], ["Chiusura", "IT", "budzet", [0, 0.3, 1.4]], ["Portierino", "IT", "sredni", [0.4, 0.8, 1]], ["Mancino", "IT", "budzet", [0, 0.3, 1.4]],
  ["Respinta", "IT", "premium", [1, 0.9, 0.5]], ["Estirada", "ES", "premium", [1, 0.9, 0.5]], ["Bloqueo", "ES", "sredni", [0.4, 0.8, 1]], ["Palomita", "ES", "budzet", [0, 0.3, 1.4]],
  ["Despeje", "ES", "sredni", [0.4, 0.8, 1]], ["Arquerito", "ES", "budzet", [0, 0.3, 1.4]], ["Cerrojo", "ES", "premium", [1, 0.9, 0.5]], ["Parierer", "DE", "premium", [1, 0.9, 0.5]],
  ["Faustling", "DE", "sredni", [0.4, 0.8, 1]], ["Reflexer", "DE", "budzet", [0, 0.3, 1.4]], ["Kastenwart", "DE", "sredni", [0.4, 0.8, 1]], ["Schlussmann", "DE", "budzet", [0, 0.3, 1.4]],
  ["Netherby", "EN", "premium", [1, 0.9, 0.5]], ["Tipover", "EN", "sredni", [0.4, 0.8, 1]], ["Glovewick", "EN", "budzet", [0, 0.3, 1.4]], ["Parryford", "EN", "sredni", [0.4, 0.8, 1]],
  ["Clutchmoor", "EN", "budzet", [0, 0.3, 1.4]], ["Vaktmann", "SKAND", "sredni", [0.4, 0.8, 1]], ["Handskeby", "SKAND", "budzet", [0, 0.3, 1.4]], ["Malvik", "SKAND", "premium", [1, 0.9, 0.5]],
  ["Stengrind", "SKAND", "sredni", [0.4, 0.8, 1]], ["Goleirao", "BR", "premium", [1, 0.9, 0.5]], ["Espalmada", "BR", "sredni", [0.4, 0.8, 1]], ["Rebatida", "BR", "budzet", [0, 0.3, 1.4]],
  ["Voabola", "BR", "sredni", [0.4, 0.8, 1]], ["Mamorite", "JP", "premium", [1, 0.9, 0.5]], ["Kyatchi", "JP", "sredni", [0.4, 0.8, 1]], ["Hokaku", "JP", "budzet", [0, 0.3, 1.4]],
  ["Palmix", "global", "budzet", [0, 0.3, 1.4]], ["Murowiec", "global", "premium", [1, 0.9, 0.5]],
];
/** Giganci z rękawicami (marka butów robi też rękawice): 3 dawne (Velkor, Tarnis, Zefira) + 11 pierwszych gigantów strojowych. */
export const GIGANCI_REKAWIC = ["velkor", "tarnis", "zefira", ...MARKI.filter((m) => m.strojowa).slice(0, 11).map((m) => m.id)];
const idM = (n: string) => n.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
export const MARKI_REKAWIC: MarkaRekawic[] = [
  ...SPECJALISCI_REKAWIC.map(([nazwa, poch, segment, udzial], i) => ({ id: idM(nazwa), nazwa, znak: ZNAKI[(i * 5 + 1) % ZNAKI.length], pelny: i % 2 === 0, segment, specjalista: true, pochodzenie: poch, udzial,
    opis: `${NAZWA_POCHODZENIA[poch]} marka rękawic bramkarskich${segment === "premium" ? " — lateks meczowy zawodowców" : segment === "budzet" ? " — tanie modele treningowe" : ""}` })),
  ...GIGANCI_REKAWIC.map((id) => { const m = MARKA[id]; return { id: m.id, nazwa: m.nazwa, znak: m.znak, pelny: m.pelny, segment: m.segment, specjalista: false, pochodzenie: m.pochodzenie ?? "global" as Pochodzenie,
    udzial: [m.udzial[0] * 0.5, m.udzial[1] * 0.5, m.udzial[2] * 0.3] as [number, number, number], opis: `rękawice marki ${m.nazwa} (ta sama marka robi buty)` }; }),
];
export const MARKA_REKAWIC = Object.fromEntries(MARKI_REKAWIC.map((m) => [m.id, m])) as Record<string, MarkaRekawic>;

/** Motywy, których NIE wolno użyć (kojarzone z prawdziwymi producentami) — tester sprawdza znaki i wzory cholewki. */
export const ZAKAZANE_MOTYWY = ["trzyPaski", "haczyk", "lukOdPiety", "podwojnyRomb", "jodelka", "literaN", "lapa", "ptak", "skrzyzowanePaski", "kogut", "kangur", "literaJ", "kotwica", "listki"] as const;
/** Nazwy prawdziwych producentów butów/rękawic (tylko do testu podobieństwa nazw — nigdy w UI). */
export const PRAWDZIWE_MARKI = ["nike", "adidas", "puma", "umbro", "mizuno", "joma", "lotto", "diadora", "kelme", "hummel", "kappa", "asics", "newbalance", "underarmour", "pantofola", "skechers", "macron", "errea", "jako", "uhlsport", "reusch", "sells", "rinat", "select", "erima", "givova", "legea", "kipsta", "decathlon", "patrick", "lescon", "penalty", "topper", "athletic", "warrior", "concave", "sondico", "precision", "storelli", "hosoccer", "kempa", "derbystar", "molten", "mitre", "jakoo", "nivia", "kalenji", "outhorn", "fila", "reebok", "converse", "vans", "lacoste", "ellesse", "kipsta", "huari", "4f", "martes", "hitec", "elbrus", "sokol", "lotos", "polsport", "spokey", "meteor", "zina", "uhl"];
