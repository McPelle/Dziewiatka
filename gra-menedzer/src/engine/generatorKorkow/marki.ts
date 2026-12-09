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
}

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
export const MARKA = Object.fromEntries(MARKI.map((m) => [m.id, m])) as Record<string, Marka>;

/** Marki rękawic bramkarskich (wymyślone): specjaliści + premium producenci butów (rekawice: true). */
export interface MarkaRekawic { id: string; nazwa: string; znak: ZnakMarki; pelny: boolean; segment: Segment; opis: string }
export const MARKI_REKAWIC: MarkaRekawic[] = [
  { id: "parado", nazwa: "Parado", znak: "pierscien", pelny: true, segment: "premium", opis: "specjalista od rękawic bramkarskich, lateks meczowy" },
  { id: "klamra", nazwa: "Klamra", znak: "kwadraty", pelny: true, segment: "sredni", opis: "polska marka rękawic, popularna w akademiach" },
  { id: "gripnor", nazwa: "Gripnor", znak: "trojkat", pelny: true, segment: "premium", opis: "rękawice z usztywniaczami palców i szerokim mankietem" },
  { id: "chwytak", nazwa: "Chwytak", znak: "krzyzyk", pelny: false, segment: "budzet", opis: "tanie rękawice treningowe z twardego lateksu" },
  ...MARKI.filter((m) => m.rekawice).map((m) => ({ id: m.id, nazwa: m.nazwa, znak: m.znak, pelny: m.pelny, segment: m.segment, opis: `rękawice marki ${m.nazwa}` })),
];

/** Motywy, których NIE wolno użyć (kojarzone z prawdziwymi producentami) — tester sprawdza znaki i wzory cholewki. */
export const ZAKAZANE_MOTYWY = ["trzyPaski", "haczyk", "lukOdPiety", "podwojnyRomb", "jodelka", "literaN", "lapa", "ptak", "skrzyzowanePaski", "kogut", "kangur", "literaJ", "kotwica", "listki"] as const;
/** Nazwy prawdziwych producentów butów/rękawic (tylko do testu podobieństwa nazw — nigdy w UI). */
export const PRAWDZIWE_MARKI = ["nike", "adidas", "puma", "umbro", "mizuno", "joma", "lotto", "diadora", "kelme", "hummel", "kappa", "asics", "newbalance", "underarmour", "pantofola", "skechers", "macron", "errea", "jako", "uhlsport", "reusch", "sells", "rinat", "select", "erima", "givova", "legea", "kipsta", "decathlon", "patrick", "lescon", "penalty", "topper", "athletic", "warrior", "concave", "sondico", "precision", "storelli", "hosoccer", "kempa", "derbystar", "molten", "mitre", "jakoo", "nivia", "kalenji", "outhorn", "fila", "reebok", "converse", "vans", "lacoste", "ellesse", "kipsta", "huari", "4f", "martes", "hitec", "elbrus", "sokol", "lotos", "polsport", "spokey", "meteor", "zina", "uhl"];
