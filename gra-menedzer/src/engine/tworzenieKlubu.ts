// Tworzenie klubu (łatka 2.0.0) — LUSTRO engine/tworzenieZawodnika.ts dla kreatora klubu. Jeden moduł dla obu trybów
// (kariera menedżera: „Własny klub”; kariera zawodnika: „Zacznij w swoim klubie”), ten sam schemat co kreator zawodnika:
//   zawodnik                                   → klub
//   DNA (unikalna liczba, z niej wygląd)        → DNA klubu (z niego herb, barwy, stroje, stadion — wartości bazowe)
//   propozycjeTwarzy (unikalne twarze)          → propozycjeHerbow (unikalne herby i barwy w świecie gry)
//   POLA_WYGLADU (zakładki, sekcje, suwaki)     → POLA_KLUBU (Herb, Barwy, Stroje, Stadion, Tożsamość, Zarząd)
//   gotoweUstawienie (losuj, twarz, ciało, rodzic) → gotoweUstawienieKlubu (losuj, herb, barwy, w stylu regionu) + ARCHETYPY
//   wiek 18–50 w podglądzie (starzenie)         → lata 0–50 (etapyKlubu: rozbudowa stadionu, jubileusze, gwiazdki)
//   walidujWyglad / unikalność DNA              → walidujKlub (nazwa, skrót, herb + barwy, marki z prawdziwego świata)
//   wplywWygladu (łagodny wpływ budowy na grę)  → wplywKlubu (łagodny wpływ: budżet, obiekty, renoma, kibice)
//   nadajWyglad (jedna struktura zapisu)        → projektKlubu → OpcjeKlubu (dna + wartości) → stworzWlasnyKlub
import { procesZakladania, trybDolaczenia } from "./zakladanieKlubu";
import type { StanGry, StrojBramkarskiWlasny, WlasnoscKlubu } from "./types";
import type { OpcjeKlubu } from "./wlasnyKlub";

/** Pole kreatora — wspólny typ schematu dla kreatora zawodnika (wygladSchemat.PoleWygladu) i kreatora klubu. */
export interface PoleKreatora<Z extends string = string> {
  id: string; zak: Z; sek: string; et: string;
  /** suwak (min, max, krok) albo wybór (opcje) */
  min?: number; max?: number; krok?: number; opcje?: string[];
  /** etykiety końców suwaka */ lewa?: string; prawa?: string;
  /** format wartości */ fmt?: (v: number) => string;
  /** kolory do kafelków wyboru */ kolory?: string[];
  opis?: string;
  /** P21: pole tylko dla bramkarza (edytor wyglądu: rękawice bramkarskie) */ tylkoBramkarz?: boolean;
}

export type ZakladkaKlubu = "herb" | "barwy" | "stroje" | "stadion" | "tozsamosc" | "zarzad";
export const ZAKLADKI_KLUBU: [ZakladkaKlubu, string][] = [["herb", "Herb"], ["barwy", "Barwy"], ["stroje", "Stroje"], ["stadion", "Stadion"], ["tozsamosc", "Tożsamość"], ["zarzad", "Zarząd"]];
/** Oś czasu podglądu (odpowiednik wieku 18–50 w kreatorze zawodnika): klub dziś i za 5–50 lat. */
export const LATA_PODGLADU = [0, 5, 10, 20, 30, 50];

export const PALETA = ["#c8102e", "#8b0000", "#0033a0", "#00a3e0", "#1a237e", "#006a3c", "#2e7d32", "#7cb342", "#ffd100", "#ff6f00", "#000000", "#ffffff", "#6a1b9a", "#9e9e9e", "#7b1e1e", "#f06292", "#00838f", "#c0a062"];
export const NAZWY_PALETY = ["czerwony", "bordowy", "niebieski", "błękitny", "granatowy", "zielony", "trawiasty", "seledynowy", "żółty", "pomarańczowy", "czarny", "biały", "fioletowy", "szary", "wiśniowy", "różowy", "morski", "złoty"];
export const PALETA_BR = ["#c6ff00", "#f1c40f", "#ffb300", "#ff7a00", "#d81b60", "#ff4081", "#26c6da", "#a7ffeb", "#1b8a3a", "#1565c0", "#5e35b1", "#6a1b9a", "#b71c1c", "#111111", "#37474f", "#7f8c8d", "#ffffff", "#8d6e63"];
export const NAZWY_PALETY_BR = ["neonowy", "cytrynowy", "miodowy", "pomarańczowy", "malinowy", "różowy", "turkusowy", "miętowy", "zielony", "niebieski", "indygo", "fioletowy", "czerwony", "czarny", "grafitowy", "szary", "biały", "brązowy"];
export const KSZTALTY_HERBU = ["Tarcza", "Okrągła odznaka"];
export const WZORY_HERBU_KR = ["pas", "slupy", "skos", "szewron", "polowa", "cwiartki", "solid", "gwiazda", "luk"];
export const NAZWY_WZOROW_HERBU = ["Pas poziomy", "Słupy", "Skos", "Szewron", "Półdzielony", "Ćwiartki", "Jednolity", "Gwiazda", "Łuk"];
export const SYMBOLE_HERBU = ["", "★", "⚓", "♛", "✠", "⚒", "✿", "⚽"];
export const NAZWY_SYMBOLI = ["Monogram", "Gwiazda", "Kotwica", "Korona", "Krzyż", "Młoty", "Kwiat", "Piłka"];
/** Wzory kompletów: wzor (portret, 3 warianty) + wzorSvg (grafika stroju). */
export const WZORY_STROJU: { et: string; wzor: StrojBramkarskiWlasny["wzor"]; wzorSvg?: string }[] = [
  { et: "Jednolity", wzor: "jednolity" }, { et: "Pasy pionowe", wzor: "pasy" }, { et: "Kontrastowe rękawy", wzor: "rekaw" },
  { et: "Obręcze", wzor: "jednolity", wzorSvg: "poziome" }, { et: "Szarfa", wzor: "jednolity", wzorSvg: "szarfa" }, { et: "Połówki", wzor: "jednolity", wzorSvg: "polowki" }, { et: "Szachownica", wzor: "jednolity", wzorSvg: "szachownica" },
];
export const WZORY_BR_KR = ["Jednolity", "Kontrastowe rękawy", "Pasy"];
const WZORY_BR_W: StrojBramkarskiWlasny["wzor"][] = ["jednolity", "rekaw", "pasy"];
export const MURAWY = ["Naturalna", "Sztuczna", "Podgrzewana"];
const MURAWY_W = ["naturalna", "sztuczna", "podgrzewana"] as const;
export const TRYBUNY = ["Jedna trybuna", "Dwie trybuny", "Cztery trybuny", "Stadion zamknięty"];
export const ZADASZENIE = ["Bez dachu", "Dach nad główną trybuną", "Pełne zadaszenie"];
export const BOISKA = ["Brak (trening na głównej płycie)", "Boisko trawiaste", "Boisko ze sztuczną trawą", "Kompleks treningowy"];
export const MASKOTKI = ["🦅 Orzeł", "🐺 Wilk", "🦁 Lew", "🐻 Niedźwiedź", "🐗 Dzik", "🦌 Jeleń", "🐝 Pszczoła", "🦊 Lis", "🐂 Byk", "🐉 Smok", "⚓ Kotwica", "⛏ Górnik"];
export const HYMNY = ["„Naprzód, nasz klubie!”", "„Jedna miłość — jeden klub”", "„Od pokoleń z wami”", "„Serce z naszej ziemi”", "„Pieśń trybun”"];
export const FILOZOFIE = ["Zrównoważona", "Stawiamy na młodzież", "Futbol ofensywny", "Najpierw obrona", "Lokalni chłopcy", "Dyscyplina i praca"];
export const TRADYCJE = ["Grill po meczu u siebie", "Mecz wigilijny z oldbojami", "Turniej o puchar wójta", "Dzień otwarty dla dzieci", "Mecz jubileuszowy z dawną drużyną"];
export const WLASCICIELE: [WlasnoscKlubu, string, string][] = [
  ["stowarzyszenie", "🤝 Stowarzyszenie kibiców", "mało kasy, ogromne wsparcie trybun"],
  ["samorzad", "🏛 Gmina / miasto", "stabilna dotacja, małe ambicje"],
  ["inwestor", "💼 Prywatny inwestor", "pieniądze są, ale cierpliwość krótka"],
  ["spolka", "📈 Spółka akcyjna", "profesjonalne zarządzanie"],
];
export const BUDZETY = ["Skromny (60%)", "Średni (100%)", "Bogaty sponsor (180%)"];
const BUDZETY_W = ["skromny", "sredni", "bogaty"] as const;

/** Pojemność: zakres dla szczebla (suwak). */
export function zakresPojemnosci(poziom: number): [number, number] {
  return poziom <= 1 ? [8000, 40000] : poziom <= 3 ? [2000, 12000] : poziom <= 5 ? [500, 4000] : [100, 1000];
}

/** Schemat pól kreatora klubu (lustro POLA_WYGLADU). `rywale` — nazwy klubów do wyboru rywala (ostatnia opcja „brak”). */
export function polaKlubu(poziom: number, rywale: string[] = []): PoleKreatora<ZakladkaKlubu>[] {
  const [pMin, pMax] = zakresPojemnosci(poziom);
  const kol = (id: string, zak: ZakladkaKlubu, sek: string, et: string, br = false): PoleKreatora<ZakladkaKlubu> => ({ id, zak, sek, et, opcje: br ? NAZWY_PALETY_BR : NAZWY_PALETY, kolory: br ? PALETA_BR : PALETA });
  const strojKlubu = (p: string, n: string): PoleKreatora<ZakladkaKlubu>[] => [
    kol(`${p}Baza`, "stroje", n, "Koszulka"), kol(`${p}Dod`, "stroje", n, "Dodatek (wykończenia, wzór)"),
    { id: `${p}Wzor`, zak: "stroje", sek: n, et: "Wzór", opcje: WZORY_STROJU.map((w) => w.et) },
    kol(`${p}Spod`, "stroje", n, "Spodenki"),
  ];
  const strojBr = (i: number): PoleKreatora<ZakladkaKlubu>[] => [
    kol(`br${i}Baza`, "stroje", `Bramkarski ${i}`, "Koszulka", true), kol(`br${i}Dod`, "stroje", `Bramkarski ${i}`, "Dodatek", true),
    { id: `br${i}Wzor`, zak: "stroje", sek: `Bramkarski ${i}`, et: "Wzór", opcje: WZORY_BR_KR },
  ];
  return [
    // ——— HERB ———
    { id: "ksztalt", zak: "herb", sek: "Kształt", et: "Kształt herbu", opcje: KSZTALTY_HERBU },
    { id: "wzor", zak: "herb", sek: "Podział tarczy", et: "Wzór heraldyczny", opcje: NAZWY_WZOROW_HERBU },
    { id: "symbol", zak: "herb", sek: "Godło", et: "Symbol w środku", opcje: NAZWY_SYMBOLI, opis: "Monogram bierze litery z nazwy klubu (albo wpisane w kroku „Klub”)." },
    { id: "gwiazdy", zak: "herb", sek: "Godło", et: "Gwiazdki nad herbem", min: 0, max: 3, krok: 1, lewa: "brak", prawa: "trzy", fmt: (x) => `${Math.round(x)}` },
    { id: "wstega", zak: "herb", sek: "Wstęga", et: "Wstęga z rokiem założenia", opcje: ["Tak", "Nie"] },
    // ——— BARWY ———
    kol("kolor1", "barwy", "Barwy klubowe", "Barwa podstawowa"), kol("kolor2", "barwy", "Barwy klubowe", "Barwa dodatkowa"), kol("kolor3", "barwy", "Barwy klubowe", "Barwa trzecia (komplet zapasowy, szaliki)"),
    // ——— STROJE ———
    ...strojKlubu("dom", "Komplet domowy"), ...strojKlubu("wyj", "Komplet wyjazdowy"), ...strojKlubu("trz", "Komplet trzeci"),
    { id: "brTryb", zak: "stroje", sek: "Bramkarze", et: "Stroje bramkarskie", opcje: ["Automatyczne (kontrastowe)", "Własny projekt"] },
    ...strojBr(1), ...strojBr(2), ...strojBr(3),
    // ——— STADION ———
    { id: "pojemnosc", zak: "stadion", sek: "Stadion", et: "Pojemność", min: pMin, max: pMax, krok: pMin >= 2000 ? 500 : 50, lewa: "kameralny", prawa: "duży", fmt: (x) => `${Math.round(x).toLocaleString("pl-PL")} miejsc` },
    { id: "trybuny", zak: "stadion", sek: "Stadion", et: "Trybuny", opcje: TRYBUNY },
    { id: "zadaszenie", zak: "stadion", sek: "Stadion", et: "Zadaszenie", opcje: ZADASZENIE },
    { id: "murawa", zak: "stadion", sek: "Boisko", et: "Murawa", opcje: MURAWY, opis: "Sztuczna: gra także zimą. Podgrzewana: −15% budżetu startowego." },
    { id: "oswietlenie", zak: "stadion", sek: "Boisko", et: "Oświetlenie", opcje: ["Brak", "Maszty oświetleniowe"], opis: "Mecze pod światłami; wymóg licencyjny od II ligi. −8% budżetu startowego." },
    { id: "boisko", zak: "stadion", sek: "Baza treningowa", et: "Boisko treningowe", opcje: BOISKA },
    // ——— TOŻSAMOŚĆ ———
    { id: "maskotka", zak: "tozsamosc", sek: "Symbole", et: "Maskotka", opcje: MASKOTKI },
    { id: "hymn", zak: "tozsamosc", sek: "Symbole", et: "Hymn klubu", opcje: HYMNY },
    { id: "filozofia", zak: "tozsamosc", sek: "Filozofia", et: "Filozofia gry", opcje: FILOZOFIE },
    { id: "tradycja", zak: "tozsamosc", sek: "Tradycje", et: "Tradycja klubu", opcje: TRADYCJE },
    { id: "rywal", zak: "tozsamosc", sek: "Derby", et: "Odwieczny rywal", opcje: [...rywale, "— brak —"], opis: "Mecze z nim będą derbami: większa frekwencja, gorętsza atmosfera, większa presja." },
    // ——— ZARZĄD ———
    { id: "wlasciciel", zak: "zarzad", sek: "Właściciel", et: "Kto prowadzi klub", opcje: WLASCICIELE.map((w) => `${w[1]} — ${w[2]}`) },
    { id: "budzet", zak: "zarzad", sek: "Budżet", et: "Budżet na start", opcje: BUDZETY },
    { id: "akademia", zak: "zarzad", sek: "Akademia", et: "Akademia młodzieży", min: 1, max: 3, krok: 1, lewa: "podstawowa", prawa: "trzy gwiazdki", fmt: (x) => "⭐".repeat(Math.round(x)) },
  ];
}

// ——— DNA klubu: deterministyczny generator wartości bazowych (lustro wartosciBazowe z DNA zawodnika) ———
function rng(seed: number) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function haszTekstu(s: string): number { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const roznica = (a: string, b: string) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return Math.sqrt((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2); };
const int = (r: () => number, n: number) => Math.floor(r() * n);

/** Wartości bazowe klubu z DNA (herb, barwy, stroje, stadion, tożsamość, zarząd) dla szczebla `poziom`. */
export function wartosciBazoweKlubu(dna: number, poziom: number, rywale = 0): Record<string, number> {
  const r = rng(dna);
  const k1 = int(r, PALETA.length); let k2 = int(r, PALETA.length); while (roznica(PALETA[k1], PALETA[k2]) < 140) k2 = (k2 + 5) % PALETA.length;
  let k3 = int(r, PALETA.length); while (k3 === k1 || k3 === k2) k3 = (k3 + 1) % PALETA.length;
  const [pMin, pMax] = zakresPojemnosci(poziom); const krok = pMin >= 2000 ? 500 : 50;
  const br = [0, 13, 3].map((b) => (b + int(r, 3)) % PALETA_BR.length);
  return {
    ksztalt: r() < 0.3 ? 1 : 0, wzor: int(r, WZORY_HERBU_KR.length), symbol: r() < 0.6 ? 0 : 1 + int(r, SYMBOLE_HERBU.length - 1), gwiazdy: 0, wstega: 0,
    kolor1: k1, kolor2: k2, kolor3: k3,
    domBaza: k1, domDod: k2, domWzor: [0, 0, 1, 2, 3, 4][int(r, 6)], domSpod: r() < 0.5 ? k1 : k2,
    wyjBaza: k2, wyjDod: k1, wyjWzor: 0, wyjSpod: k2,
    trzBaza: k3, trzDod: k1, trzWzor: 0, trzSpod: k3,
    brTryb: 0, br1Baza: br[0], br1Dod: 13, br1Wzor: 0, br2Baza: br[1], br2Dod: 1, br2Wzor: 0, br3Baza: br[2], br3Dod: 13, br3Wzor: 1,
    pojemnosc: pMin + Math.round(((pMax - pMin) * 0.15 * r()) / krok) * krok, trybuny: poziom <= 3 ? 2 : poziom <= 6 ? 1 : 0, zadaszenie: poziom <= 3 ? 1 : 0,
    murawa: poziom <= 2 ? 2 : poziom >= 7 ? 1 : 0, oswietlenie: poziom <= 3 ? 1 : 0, boisko: poziom <= 4 ? 2 : poziom <= 7 ? 1 : 0,
    maskotka: int(r, MASKOTKI.length), hymn: int(r, HYMNY.length), filozofia: 0, tradycja: int(r, TRADYCJE.length), rywal: rywale,
    wlasciciel: 0, budzet: 1, akademia: 1,
  };
}

/** Archetypy klubu — gotowe zestawy (lustro gotowych ustawień zawodnika: losuj/twarz/ciało/rodzic). */
export const ARCHETYPY: { id: string; et: string; opis: string; v: Record<string, number> }[] = [
  { id: "wiejski", et: "🌾 Klub wiejski", opis: "LZS, jedna trybuna, gmina płaci, wszyscy się znają", v: { wlasciciel: 1, budzet: 0, akademia: 1, trybuny: 0, zadaszenie: 0, boisko: 0, filozofia: 4, tradycja: 0, ksztalt: 0, symbol: 6 } },
  { id: "miejski", et: "🏙 Klub miejski", opis: "MKS z tradycjami, dotacja miasta, kibice z osiedli", v: { wlasciciel: 1, budzet: 1, akademia: 2, trybuny: 1, zadaszenie: 1, boisko: 1, filozofia: 0, tradycja: 2, ksztalt: 0, symbol: 3 } },
  { id: "akademia", et: "🎓 Klub-akademia", opis: "szkolenie przede wszystkim: trzy gwiazdki akademii, boisko ze sztuczną trawą", v: { wlasciciel: 0, budzet: 1, akademia: 3, trybuny: 0, zadaszenie: 0, boisko: 2, filozofia: 1, tradycja: 3, ksztalt: 1, symbol: 0 } },
  { id: "ambitny", et: "🚀 Ambitny projekt", opis: "inwestor, bogaty budżet, światła i duża trybuna — wyniki na już", v: { wlasciciel: 2, budzet: 2, akademia: 1, trybuny: 2, zadaszenie: 1, boisko: 2, filozofia: 2, oswietlenie: 1, ksztalt: 1, symbol: 1 } },
  { id: "robotniczy", et: "⚒ Klub robotniczy", opis: "zakładowy klub z historią, stowarzyszenie, dyscyplina i praca", v: { wlasciciel: 0, budzet: 0, akademia: 1, trybuny: 1, zadaszenie: 0, boisko: 1, filozofia: 5, tradycja: 4, ksztalt: 0, symbol: 5 } },
  { id: "kibicowski", et: "🧣 Klub kibiców", opis: "odbudowany przez kibiców: stowarzyszenie, gorące trybuny, skromna kasa", v: { wlasciciel: 0, budzet: 0, akademia: 1, trybuny: 1, zadaszenie: 0, boisko: 0, filozofia: 2, tradycja: 1, ksztalt: 0, symbol: 1 } },
];

export type GotoweKlubu = "losuj" | "herb" | "barwy" | "region";
const HERB_POLA = ["ksztalt", "wzor", "symbol", "wstega"];
const BARWY_POLA = ["kolor1", "kolor2", "kolor3", "domBaza", "domDod", "domWzor", "domSpod", "wyjBaza", "wyjDod", "wyjWzor", "wyjSpod", "trzBaza", "trzDod", "trzWzor", "trzSpod"];
/** Gotowe ustawienia (lustro gotoweUstawienie): losuj wszystko / sam herb / same barwy i stroje / w stylu klubów regionu. */
export function gotoweUstawienieKlubu(r: GotoweKlubu, dna: number, v: Record<string, number>, n: number, poziom: number, barwyRegionu: string[] = []): Record<string, number> {
  const los = wartosciBazoweKlubu((dna ^ Math.imul(n, 2654435761)) >>> 0, poziom, v.rywal ?? 0);
  if (r === "losuj") return { ...los, rywal: v.rywal ?? los.rywal, pojemnosc: v.pojemnosc ?? los.pojemnosc };
  if (r === "herb") return { ...v, ...Object.fromEntries(HERB_POLA.map((k) => [k, los[k]])) };
  if (r === "barwy") return { ...v, ...Object.fromEntries(BARWY_POLA.map((k) => [k, los[k]])) };
  // w stylu regionu: barwy najczęstsze w lidze (jak „podobny do rodzica”), wzór herbu losowy
  const idx = (hex: string) => PALETA.reduce((b, c, i) => (roznica(c, hex) < roznica(PALETA[b], hex) ? i : b), 0);
  const czeste = [...barwyRegionu.reduce((m, c) => m.set(idx(c), (m.get(idx(c)) ?? 0) + 1), new Map<number, number>()).entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const k1 = czeste[n % Math.max(1, czeste.length)] ?? los.kolor1; let k2 = czeste.find((c) => roznica(PALETA[c], PALETA[k1]) >= 140) ?? 11;
  if (k2 === k1) k2 = 11;
  return { ...v, kolor1: k1, kolor2: k2, domBaza: k1, domDod: k2, domSpod: k2, wyjBaza: k2, wyjDod: k1, wyjSpod: k2, wzor: los.wzor };
}

/** Dane z kroku „Klub” (lustro imię, nazwisko, data urodzenia, pozycja). */
export interface DaneKlubu {
  nazwa: string; skrot: string; miasto: string; rokZalozenia: number; historia?: string; mono?: string;
  przydomek?: string; motto?: string; grupaKibicow?: string; stadion?: string;
  zastepujeId: string; dolacz?: boolean; herbWlasny?: string; rywale?: string[];
}

/** Jedna struktura zapisu (lustro DNA + wygląd zawodnika): dane z kreatora + DNA + wartości → OpcjeKlubu. */
export function projektKlubu(d: DaneKlubu, dna: number, v: Record<string, number>, poziom: number): OpcjeKlubu {
  const b = wartosciBazoweKlubu(dna, poziom);
  const x = (k: string) => Math.round(v[k] ?? b[k] ?? 0);
  const kolor = (k: string) => PALETA[x(k) % PALETA.length];
  const kit = (p: string, nazwa: string) => { const w = WZORY_STROJU[x(`${p}Wzor`)] ?? WZORY_STROJU[0]; return { nazwa, baza: kolor(`${p}Baza`), dodatek: kolor(`${p}Dod`), wzor: w.wzor, ...(w.wzorSvg ? { wzorSvg: w.wzorSvg } : {}), spodenki: kolor(`${p}Spod`) }; };
  const rywale = d.rywale ?? []; const ri = x("rywal");
  const [pMin, pMax] = zakresPojemnosci(poziom);
  return {
    nazwa: d.nazwa.trim(), skrot: d.skrot.trim(), miasto: d.miasto.trim(), rokZalozenia: d.rokZalozenia,
    barwy: [kolor("kolor1"), kolor("kolor2")], stadion: d.stadion?.trim() ?? "", pojemnosc: Math.max(pMin, Math.min(pMax, x("pojemnosc"))),
    wlasciciel: WLASCICIELE[x("wlasciciel")]?.[0] ?? "stowarzyszenie", budzet: BUDZETY_W[x("budzet")] ?? "sredni",
    zastepujeId: d.zastepujeId, dolacz: d.dolacz, herbWlasny: d.herbWlasny,
    herbProjekt: { kolo: x("ksztalt") === 1, wzor: WZORY_HERBU_KR[x("wzor")] ?? "pas", mono: d.mono?.trim() || undefined, gwiazdy: x("gwiazdy"), rokNaWstedze: x("wstega") === 0, symbol: SYMBOLE_HERBU[x("symbol")] || undefined },
    tozsamosc: {
      przydomek: d.przydomek?.trim() || undefined, motto: d.motto?.trim() || undefined, hymn: HYMNY[x("hymn")], maskotka: MASKOTKI[x("maskotka")], grupaKibicow: d.grupaKibicow?.trim() || undefined,
      rywal: ri < rywale.length ? rywale[ri] : undefined, historia: d.historia?.trim() || undefined,
      filozofia: FILOZOFIE[x("filozofia")], tradycja: TRADYCJE[x("tradycja")], kolor3: kolor("kolor3"),
      trybuny: TRYBUNY[x("trybuny")], zadaszenie: ZADASZENIE[x("zadaszenie")], boisko: BOISKA[x("boisko")],
    },
    akademia: Math.max(1, Math.min(3, x("akademia"))), murawa: MURAWY_W[x("murawa")] ?? "naturalna", oswietlenie: x("oswietlenie") === 1,
    strojeBramkarskie: x("brTryb") === 1 ? [1, 2, 3].map((i) => ({ baza: PALETA_BR[x(`br${i}Baza`)], dodatek: PALETA_BR[x(`br${i}Dod`)], wzor: WZORY_BR_W[x(`br${i}Wzor`)] ?? "jednolity" })) : undefined,
    strojePola: [kit("dom", "Domowy"), kit("wyj", "Wyjazdowy"), kit("trz", "Trzeci")],
    dna, projekt: { ...v },
  };
}

// ——— strażnik unikalności (lustro unikalnego DNA i walidujWyglad) ———
/** Marki i kluby z prawdziwego świata — nazwa nowego klubu nie może ich przypominać. */
export const MARKI_ZASTRZEZONE = ["nike", "adidas", "puma", "umbra", "umbro", "reebok", "coca", "cola", "pepsi", "orlen", "lotos", "red bull", "redbull", "fifa", "uefa", "pzpn", "ekstraklasa", "barcelona", "barca", "real madryt", "real madrid", "manchester", "liverpool", "chelsea", "arsenal", "juventus", "bayern", "borussia", "ajax", "benfica", "milan", "inter mediolan", "psg", "legia", "lech poznań", "wisła kraków", "widzew", "górnik zabrze", "raków", "jagiellonia", "pogoń szczecin", "cracovia", "śląsk wrocław", "zagłębie lubin", "allegro", "żabka", "biedronka", "lidl", "tauron", "pge", "kghm", "fortuna", "sts", "betclic", "superbet", "mcdonald", "google", "apple", "samsung"];
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const PREF = /^(ks|mks|gks|lks|lzs|uks|aks|ts|kp|mkp|wks|glks|gts|fc|ac|sc|klub sportowy) /;

/** Strażnik unikalności klubu: nazwa, skrót, herb + barwy (w lidze), marki. Zwraca listę problemów (pusta = OK). */
export function walidujKlub(s: StanGry, o: OpcjeKlubu): string[] {
  const out: string[] = [];
  const n = norm(o.nazwa), rdzen = n.replace(PREF, "");
  if (o.nazwa.trim().length < 3) out.push("Nazwa klubu: co najmniej 3 znaki.");
  if (o.miasto.trim().length < 2) out.push("Podaj miejscowość klubu.");
  if (o.rokZalozenia < 1880 || o.rokZalozenia > s.sezon) out.push(`Rok założenia: od 1880 do ${s.sezon}.`);
  const marka = MARKI_ZASTRZEZONE.find((m) => ` ${n} `.includes(` ${norm(m)} `) || (norm(m).length >= 5 && n.replace(/ /g, "").includes(norm(m).replace(/ /g, ""))));
  if (marka) out.push(`Nazwa przypomina prawdziwą markę lub klub („${marka}”) — wymyśl własną.`);
  const pomin = o.dolacz ? "" : o.zastepujeId;
  const inny = Object.values(s.kluby).find((k) => k.id !== pomin && k.nazwa && (norm(k.nazwa) === n || (rdzen.length >= 4 && norm(k.nazwa).replace(PREF, "") === rdzen)));
  if (inny) out.push(`Klub o takiej nazwie już istnieje: ${inny.nazwa}.`);
  const liga = s.ligi.find((l) => l.kluby.includes(o.zastepujeId));
  const skrot = (o.skrot.trim() || o.nazwa.trim().slice(0, 3)).toUpperCase().slice(0, 4);
  const zSkrotem = liga?.kluby.map((id) => s.kluby[id]).find((k) => k && k.id !== pomin && (k.skrot ?? "").toUpperCase() === skrot);
  if (zSkrotem) out.push(`Skrót ${skrot} ma już ${zSkrotem.nazwa} w tej lidze.`);
  if (!o.herbWlasny && liga) {
    const bliski = liga.kluby.map((id) => s.kluby[id]).find((k) => {
      if (!k || k.id === pomin || !k.barwyWlasne) return false;
      const [a, b] = k.barwyWlasne, [c, d] = o.barwy;
      const tak = (roznica(a, c) < 60 && roznica(b, d) < 60) || (roznica(a, d) < 60 && roznica(b, c) < 60);
      return tak && (k.herbProjekt?.wzor ?? "") === (o.herbProjekt?.wzor ?? "") && !!k.herbProjekt?.kolo === !!o.herbProjekt?.kolo;
    });
    if (bliski) out.push(`Herb i barwy za bardzo przypominają ${bliski.nazwa} z tej samej ligi — zmień wzór herbu albo barwy.`);
  }
  if (o.herbWlasny && liga) { // własny herb z pliku (engine/herbWlasny): ten sam obraz co klub z tej ligi = kopia herbu
    const kopia = liga.kluby.map((id) => s.kluby[id]).find((k) => k && k.id !== pomin && k.herbWlasny === o.herbWlasny);
    if (kopia) out.push(`Ten herb ma już ${kopia.nazwa} z tej samej ligi — wgraj inny.`);
  }
  if (roznica(o.barwy[0], o.barwy[1]) < 60) out.push("Barwy podstawowa i dodatkowa zlewają się — wybierz kontrastowe.");
  // łatka 1.12: dopisanie tylko w klasach B/C (A — gdy najniższa); proces zakładania wg PZPN (forma prawna, obiekt)
  if (liga) {
    const idx = s.ligi.indexOf(liga), tryb = trybDolaczenia(s, idx);
    if (!!o.dolacz !== (tryb === "dopisanie")) out.push(tryb === "dopisanie" ? "W tej klasie nowy klub dopisuje się do grupy — nikogo nie zastępuje." : "W tej lidze liczba drużyn jest stała — nowy klub może tylko zastąpić istniejący.");
    if (o.zakladanie) out.push(...procesZakladania(s, idx, o.zakladanie, { pojemnosc: o.pojemnosc, budzet: o.budzet }).bledy);
  }
  return out;
}

/** Propozycje DNA klubu (lustro propozycjeTwarzy): `n` herbów z barwami, różnych od siebie i od klubów ligi. */
export function propozycjeHerbow(s: StanGry, n: number, ziarno: string, poziom: number, ligaKluby: string[] = []): number[] {
  const zajete = ligaKluby.map((id) => s.kluby[id]).filter(Boolean).map((k) => `${k.barwyWlasne?.join("") ?? ""}|${k.herbProjekt?.wzor ?? ""}`);
  const out: number[] = []; const klucze = new Set<string>(zajete);
  for (let i = 0; out.length < n && i < n * 40; i++) {
    const dna = haszTekstu(`${ziarno}|klub|${i}`);
    const b = wartosciBazoweKlubu(dna, poziom);
    const kl = `${PALETA[b.kolor1]}${PALETA[b.kolor2]}|${WZORY_HERBU_KR[b.wzor]}`;
    if (klucze.has(kl)) continue;
    klucze.add(kl); out.push(dna);
  }
  return out;
}

/** Łagodny wpływ decyzji na grę (lustro wplywWygladu): koszty startu, renoma, frekwencja — w granicach realiów szczebla. */
export function wplywKlubu(o: OpcjeKlubu, poziom: number): { kosztUdzial: number; renoma: number; opisy: string[] } {
  const t = o.tozsamosc ?? {}; const opisy: string[] = []; let koszt = 0, ren = 0;
  const ak = (o.akademia ?? 1) - 1; if (ak) { koszt += ak * 0.12; opisy.push(`Akademia ${"⭐".repeat(ak + 1)}: lepsi wychowankowie, −${ak * 12}% budżetu startowego.`); }
  if (o.oswietlenie) { koszt += 0.08; opisy.push("Maszty: mecze wieczorne i spełniony wymóg licencyjny od II ligi; −8% budżetu."); }
  if (o.murawa === "podgrzewana") { koszt += 0.15; opisy.push("Murawa podgrzewana: gra zimą bez odwołań; −15% budżetu."); }
  if (o.murawa === "sztuczna") opisy.push("Sztuczna murawa: mniej odwołanych meczów zimą, trochę więcej urazów przeciążeniowych.");
  const tryb = TRYBUNY.indexOf(t.trybuny ?? ""), dach = ZADASZENIE.indexOf(t.zadaszenie ?? ""), bo = BOISKA.indexOf(t.boisko ?? "");
  if (tryb > 0) { koszt += tryb * 0.03; ren += tryb * 0.01; opisy.push(`${t.trybuny}: więcej widzów na meczach, −${tryb * 3}% budżetu.`); }
  if (dach > 0) { koszt += dach * 0.02; ren += dach * 0.005; opisy.push(`${t.zadaszenie}: kibice przychodzą także w deszcz; −${dach * 2}% budżetu.`); }
  if (bo > 0) { koszt += bo * 0.02; opisy.push(`${t.boisko}: główna płyta mniej zniszczona; −${bo * 2}% budżetu.`); }
  const fil = t.filozofia ?? "";
  if (/młodzież/.test(fil)) { ren -= 0.01; opisy.push("Filozofia „młodzież”: zarząd cierpliwszy wobec wyników, kibice kochają wychowanków."); }
  if (/ofensywny/.test(fil)) { ren += 0.01; opisy.push("Futbol ofensywny: łatwiej o widzów, więcej goli w obie strony."); }
  if (/obrona/.test(fil)) opisy.push("Najpierw obrona: zarząd ceni czyste konta.");
  if (/Lokalni/.test(fil)) { ren += 0.005; opisy.push("Lokalni chłopcy: gmina i lokalni sponsorzy chętniej pomagają."); }
  if (/Dyscyplina/.test(fil)) opisy.push("Dyscyplina i praca: mniej kartek za niesportowe zachowanie.");
  if (o.wlasciciel === "stowarzyszenie") { ren += 0.01; opisy.push("Stowarzyszenie: wierni kibice, ale mało pieniędzy."); }
  if (o.wlasciciel === "inwestor") opisy.push("Inwestor: pieniądze są, cierpliwość krótka.");
  if (poziom >= 8 && o.pojemnosc > 500) opisy.push("W klasie A–C większy stadion niż 500 miejsc to rzadkość — utrzymanie kosztuje.");
  return { kosztUdzial: Math.min(0.6, koszt), renoma: Math.max(-0.03, Math.min(0.04, ren)), opisy };
}

/** Oś czasu klubu (lustro starzenia 18–50 lat): jak klub może wyglądać za `lat` lat — rozbudowa stadionu, jubileusze. */
export function etapKlubu(o: OpcjeKlubu, poziom: number, lat: number): { rok: number; pojemnosc: number; oswietlenie: boolean; trybuny: string; zadaszenie: string; jubileusz?: string; gwiazdy: number; opis: string } {
  const t = o.tozsamosc ?? {}; const rok = Math.max(o.rokZalozenia, 2026) + lat;
  const wzrost = 1 + lat * ({ skromny: 0.02, sredni: 0.035, bogaty: 0.06 }[o.budzet] ?? 0.035);
  const [, pMax] = zakresPojemnosci(Math.max(1, poziom - Math.floor(lat / 10)));
  const pojemnosc = Math.round(Math.min(pMax * 1.5, o.pojemnosc * wzrost) / 50) * 50;
  const ti = Math.min(TRYBUNY.length - 1, Math.max(0, TRYBUNY.indexOf(t.trybuny ?? "")) + Math.floor(lat / 15));
  const zi = Math.min(ZADASZENIE.length - 1, Math.max(0, ZADASZENIE.indexOf(t.zadaszenie ?? "")) + Math.floor(lat / 20));
  const wiek = rok - o.rokZalozenia; const jub = [100, 75, 50, 25].find((j) => wiek >= j && wiek - lat < j);
  const gwiazdy = Math.min(3, (o.herbProjekt?.gwiazdy ?? 0) + (lat >= 30 ? 1 : 0));
  const opis = lat === 0 ? `Dziś: ${o.pojemnosc.toLocaleString("pl-PL")} miejsc, ${t.trybuny ?? "trybuna"}, ${t.zadaszenie ?? "bez dachu"}.`
    : `Za ${lat} lat (${rok}): ok. ${pojemnosc.toLocaleString("pl-PL")} miejsc, ${TRYBUNY[ti].toLowerCase()}, ${ZADASZENIE[zi].toLowerCase()}${o.oswietlenie || lat >= 10 ? ", maszty" : ""}${jub ? ` · ${jub}-lecie klubu` : ""}. To możliwa droga, nie obietnica — zależy od wyników i budżetu.`;
  return { rok, pojemnosc, oswietlenie: !!o.oswietlenie || lat >= 10, trybuny: TRYBUNY[ti], zadaszenie: ZADASZENIE[zi], jubileusz: jub ? `${jub}-lecie` : undefined, gwiazdy, opis };
}
