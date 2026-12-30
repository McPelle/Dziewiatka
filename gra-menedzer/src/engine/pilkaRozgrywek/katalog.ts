// KATALOG PIŁEK MECZOWYCH 2026/27 (łatka 1.11.2) — jedno źródło danych dla meczu 3D, ceremonii, zdjęć, podglądu i relacji.
// Każdy wpis: prawdziwy producent (TYLKO klucz do tabeli PRODUCENT_NA_MARKE — nigdy w UI), nasza nazwa modelu, wzór paneli
// zgodny z prawdziwą piłką sezonu (rysowany proceduralnie: ui/three/pilkaTekstura.ts), barwy z opisu organizatora/producenta,
// wersja zimowa (gdy producent ją ma — jego barwy; inaczej zimowa wersja gry), pewność i źródło (komentarz, README).
// Łatka 1.11.3: zimowe piłki 2026/27 z badania (LM, LK; LN i MŚ z 1.11.2); kiedy grać zimową — pilkaRozgrywek/zima.ts.
// Badanie: scratch l1112/badanie.md + pilki.md (stan 16.12.2026). Bez zgadywania: brak źródła → `pewnosc: "niepotwierdzone"` i
// piłka gospodarza (z atestem — Przepisy Gry, Przepis 2) albo neutralna piłka organizatora.
import type { ProducentPilki } from "./marki";
import { PILKI_PL } from "./zwiazki";

/** Wzór paneli (każdy odwzorowuje układ prawdziwej piłki — nie przebarwienie jednego wzoru). */
export type WzorPilki =
  | "jubileusz"   // PKO BP Ekstraklasa PRO 26/27: biel, zachodzące niebieskie płaty w barwach identyfikacji ligi, bezszwowa
  | "szlif"    // 32 panele (12 pięciokątów + 20 sześciokątów), ligowe pasy na sześciokątach (Betclic 1./2. Liga)
  | "gwiazdy"     // 8 gwiazd na bieli (Liga Mistrzów — faza ligowa/finał)
  | "kanciasta"   // czarne pasy „drogi do finału” + kanciaste fale energii (Liga Europy 26/27)
  | "lukowa"      // czarne pasy + łukowe fale energii (Liga Konferencji 26/27)
  | "szprychy"    // grube ciemne łuki i srebrne kształty prędkości (Liga Narodów UEFA 26/27)
  | "trojfala"    // 4 panele (czworościan), trzy barwy gospodarzy + złote fale (MŚ 2026)
  | "skrzydla"    // czarne „skrzydła” i barwne kształty na bieli (EURO 2024)
  | "romby"       // symetryczne złote romby (CONCACAF)
  | "geometria"   // geometryczne trójkąty + faliste linie (Puchar Azji 2027)
  | "linie"       // 16 barwnych linii przez piłkę (CONMEBOL)
  | "zellij"      // gwiaździsta mozaika zellij (CAF)
  | "odlamki"     // ostre odłamki w trzech barwach (wzór klubowy-meczowy z atestem, IV liga u partnerów technicznych ZPN)
  // projekty gry dla polskich rozgrywek (zwiazki.ts, 2.2.0) — każdy inny układ
  | "fale" | "wiry" | "pierscienie" | "smigla" | "szewrony" | "platki" | "luski" | "blyskawice" | "splot" | "arlekin" | "plaster" | "wstegi"
  // odtworzone ze zdjęć prawdziwych piłek (malowanie.ts)
  | "mimas" | "cyklon" | "topografia" | "polewa" | "wiatrak" | "pedzel" | "kola" | "fasety" | "warstwy" | "koronka" | "szyb" | "parzenica" | "korona"
  | "klasyczny";  // klasyczne 32 panele z ciemnymi pięciokątami (piłka gospodarza / neutralna)

export type PewnoscPilki = "potwierdzone" | "prawdopodobne" | "przeciek" | "ostatnia edycja" | "niepotwierdzone";

export interface BarwyPilki { baza: string; p1: string; p2: string; p3: string; linia: string; /** dodatkowe barwy wzorów ze zdjęć (malowanie.ts) */ p4?: string; p5?: string; /** znak marki i napisy */ znak: string }
export interface PilkaDef {
  id: string;
  producent: ProducentPilki;
  /** nasza nazwa modelu (UI) */ model: string;
  wzor: WzorPilki;
  barwy: BarwyPilki;
  /** wersja zimowa (śnieg): barwy producenta albo zimowa wersja gry (`zimowaProducenta: false`) */ zimowa: BarwyPilki; zimowaProducenta: boolean;
  pewnosc: PewnoscPilki;
  /** napis rozgrywek na panelu (jak „100” Ekstraklasy, „MADRID 27”) — tylko nazwy rozgrywek, bez producentów */ napis?: string;
}

const B = (baza: string, p1: string, p2: string, p3: string, linia = "#b9bec8", znak = "#111111"): BarwyPilki => ({ baza, p1, p2, p3, linia, znak });
/** Zimowa wersja gry: pomarańczowa baza, wzór i akcenty zostają. */
const zimGry = (b: BarwyPilki): BarwyPilki => ({ ...b, baza: "#ff7a1a", linia: "#c85a10" });
function P(id: string, producent: ProducentPilki, model: string, wzor: WzorPilki, barwy: BarwyPilki, pewnosc: PewnoscPilki, o: { zimowa?: BarwyPilki; napis?: string } = {}): PilkaDef {
  return { id, producent, model, wzor, barwy, zimowa: o.zimowa ?? zimGry(barwy), zimowaProducenta: !!o.zimowa, pewnosc, napis: o.napis };
}

export const PILKI: Record<string, PilkaDef> = { ...PILKI_PL, ...Object.fromEntries([
  // ——— rozgrywki centralne PZPN / Ekstraklasa S.A. ———
  // PKO BP Ekstraklasa: Ekstraklasa PRO 26/27 (pierwsza piłka dedykowana lidze, 100-lecie; „barwy wprost z identyfikacji ligi”:
  // biel z odcieniami niebieskiego) — ekstraklasa.org 2.06.2026, legionisci.com; wersji zimowej brak w źródłach
  P("ekstraklasa", "adidas", "Stulecie Pro", "jubileusz", B("#f6f7fb", "#101d5c", "#2440e0", "#2fb4ee", "#aeb4c2", "#101d5c"), "potwierdzone", { napis: "100" }),
  // Betclic 1. Liga: Select Brillant Super TB w wersji ligi (v25: biel, czerwień, pomarańcz) — 1liga.org, sportmarketing.pl 07.2026
  P("1liga", "select", "Szlif Liga", "szlif", { ...B("#f7f7f7", "#ee5a1c", "#6d1118", "#f0a53a", "#c9cbd0", "#111111"), p4: "#d3202f" }, "potwierdzone"),
  // Betclic 2. Liga: ta sama piłka co w 1. lidze, na niej znak 2. ligi — zdjęcia pgsport.pl („oficjalna piłka … 2026/2027”)
  P("2liga", "select", "Szlif Liga", "szlif", { ...B("#f7f7f7", "#ee5a1c", "#6d1118", "#f0a53a", "#c9cbd0", "#111111"), p4: "#d3202f" }, "potwierdzone"),
  // Betclic 3. Liga: źródło nie podaje modelu (szukane 30.12.2026) — decyzja gracza: ta sama piłka rodziny lig co w 1. i 2. lidze, ze znakiem 3. ligi
  P("3liga", "select", "Szlif Liga", "szlif", { ...B("#f7f7f7", "#ee5a1c", "#6d1118", "#f0a53a", "#c9cbd0", "#111111"), p4: "#d3202f" }, "niepotwierdzone"),
  // W-M ZPN / Pomorski ZPN / DZPN: adidas Tiro Pro z logo IV ligi (R-GOL.com / Unisport) — wmzpn.pl, pomorski-zpn.pl, zmiedzi.pl
  P("odlamki", "adidas", "Odłamek Pro", "odlamki", B("#f6f6f6", "#26282d", "#e2231a", "#b0418f", "#b9bcc4"), "potwierdzone"),
  // Kujawsko-Pomorski ZPN: Unisport dostawcą piłek IV ligi od 26/27, model nie podany (wcześniej adidas Tiro Pro z logo IV ligi) — kpzpn.pl
  P("odlamkiKp", "adidas", "Odłamek Pro", "odlamki", B("#f6f6f6", "#26282d", "#e2231a", "#b0418f", "#b9bcc4"), "potwierdzone"),
  // Kujawsko-Pomorski ZPN, V liga → klasa B: ta sama rodzina co w IV lidze, wersja niebieska — zdjęcie kpzpn.pl
  P("odlamkiNieb", "adidas", "Odłamek Liga", "odlamki", B("#f6f6f6", "#1f3fb0", "#e2231a", "#15161a", "#b9bcc4"), "potwierdzone"),
  // Małopolski ZPN: IV i V liga oraz finał pucharu — zdjęcia malopolskizpn.pl i sportano.pl (3 sezony od 2026/27)
  P("wiatrak", "erima", "Czujnik Gwiazda", "wiatrak", B("#f6f6f4", "#1f2624", "#b3b7ba", "#1fae93", "#c9ccd0"), "potwierdzone"),
  // Mazowiecki ZPN: liga okręgowa → klasa B — zdjęcia mzpn.pl (biel, granat, złoto, grafit)
  P("cyklonMaz", "keeza", "Cyklon", "cyklon", { ...B("#f8f8f6", "#1b2f5e", "#c79a2e", "#e0c062", "#b9bec8"), p4: "#6d7684" }, "potwierdzone"),
  // ——— UEFA kluby ———
  // Liga Mistrzów 26/27 (faza ligowa; eliminacje — ta sama piłka rozgrywek): Starball, metaliczna biel, mgła w gwiazdach,
  // różowe znaki — uefa.com 08.2026, soccerbible.com; ostatni sezon tego producenta (od 27/28 inny dostawca)
  // ZIMA (łatka 1.11.3): Pro Winter 26/27 „Lucid Lemon / Purple Burst” — fluorescencyjna cytrynowo-zielona baza, gwiazdy
  // w neonowej zieleni, fiolecie i błękicie; tylko na boisku pokrytym śniegiem — footyheadlines 22.07.2026 (premiera),
  // prodirectsport (opis producenta: „neon green, purple and blue”), footyheadlines (Bayern–Slavia: śnieg, zielona płyta → biała)
  P("LM", "adidas", "Gwiazda Mgła", "gwiazdy", { ...B("#f4f5f8", "#7fb4e8", "#a98be0", "#17122e", "#c8cdd8", "#ff2f8e"), p4: "#3fc46a", p5: "#e8e04a" }, "potwierdzone",
    { zimowa: B("#dcf03c", "#7b3ff2", "#33d96a", "#2f62e8", "#a9b82e", "#5b2bc4") }),
  // Finał LM 2027 (Madryt): biel, złote gwiazdy, niebieskie znaki, motyw miast finałów 2002–2026 — PRZECIEK (footyheadlines)
  P("LMfinal", "adidas", "Gwiazda Finał", "gwiazdy", B("#f7f6f0", "#d4af37", "#e9cf7a", "#1d3f8f", "#d8cfae", "#1d3f8f"), "przeciek", { napis: "MADRID 27" }),
  // Liga Europy 26/27: Kipsta, biel, czarne kanciaste pasy, pomarańcz i karmin — uefa.com 2.06.2026, footyheadlines
  // ZIMA: wersja zimowa 26/27 istnieje (karta produktu producenta „Winter Version”), ale barw nie podano → zimowa wersja gry
  P("LE", "kipsta", "Prąd Zygzak", "kanciasta", B("#f7f7f7", "#15161a", "#ff5a2a", "#c2182b", "#8b8f98"), "potwierdzone"),
  // Liga Konferencji 26/27: Kipsta, biel, czarne pasy, łukowe fale zieleni z różowymi krawędziami — uefa.com, footyheadlines
  // ZIMA (łatka 1.11.3): wersja zimowa 26/27 „fluo ultra orange / smoked black / carbon grey” — karta produktu w sklepie
  // producenta (decathlon.co.uk / decathlon.ch, rozmiar 5, „Winter Version”); pasy i fale zachowują układ
  P("LK", "kipsta", "Prąd Łuk", "lukowa", B("#f7f7f7", "#1b1a1c", "#23c477", "#ff4fa8", "#a9adb5"), "potwierdzone",
    { zimowa: B("#ff5a14", "#1c1c1e", "#4a4d53", "#2a2b2e", "#3a3c40", "#111111") }),
  // ——— UEFA kadry ———
  // Liga Narodów 26/27: granat, cytryna, biel, srebro; pomarańczowy znak; wersja zimowa Pro Winter — footyheadlines, adidas.co.uk, dicks
  P("LN", "adidas", "Szprycha Narodów", "szprychy", B("#f6f6f6", "#14183a", "#c0c4cc", "#e8f04a", "#c0c4cc", "#ff7a1a"), "potwierdzone", { zimowa: B("#e8f04a", "#14183a", "#c0c4cc", "#ffffff", "#c0c4cc", "#ff7a1a") }),
  // eliminacje EURO 2028 / MŚ (strefa UEFA): osobnej piłki nie znaleziono — UEFA gra w meczach kadr piłką rozgrywek kadr
  P("LNel", "adidas", "Szprycha Narodów", "szprychy", B("#f6f6f6", "#14183a", "#c0c4cc", "#e8f04a", "#c0c4cc", "#ff7a1a"), "prawdopodobne", { zimowa: B("#e8f04a", "#14183a", "#c0c4cc", "#ffffff", "#c0c4cc", "#ff7a1a") }),
  // EURO: piłki EURO 2028 jeszcze nie pokazano — ostatnia edycja: EURO 2024 (biel, czarne skrzydła, barwne kształty) — uefa.com
  P("EURO", "adidas", "Skrzydło Euro", "skrzydla", B("#f6f6f6", "#111111", "#e3242b", "#1f6fd1"), "ostatnia edycja"),
  // EURO — półfinały i finał: wersja finałowa (srebro/czerń + złoto) — uefa.com „Finale” 2024
  P("EUROfinal", "adidas", "Skrzydło Finał", "skrzydla", B("#d9dbe0", "#111111", "#d4af37", "#8a8f99"), "ostatnia edycja"),
  // ——— FIFA ———
  // MŚ 2026: 4 panele, czerwień/zieleń/błękit gospodarzy + złoto, wersja zimowa Pro Winter — inside.fifa.com, dicks
  P("MS", "adidas", "Trzy Brzegi", "trojfala", B("#f6f6f6", "#e3242b", "#1b9e4b", "#1f6fd1", "#d4af37", "#111111"), "ostatnia edycja", { zimowa: B("#ffd400", "#e3242b", "#1b9e4b", "#1f6fd1", "#d4af37", "#111111") }),
  // MŚ 2026 — półfinały, mecz o 3. miejsce, finał: złoto na czerni + róż i czerwień — fifa.com, foxsports
  P("MSfinal", "adidas", "Trzy Brzegi Finał", "trojfala", B("#151515", "#d4af37", "#f2c14e", "#ff4f8b", "#d4af37", "#d4af37"), "ostatnia edycja"),
  // ——— konfederacje ———
  // CONMEBOL: 16 barwnych linii na bieli (Copa América 2024; dostawca do 2030) — copaamerica.com, footyheadlines
  P("CONMEBOL", "puma", "Grań", "linie", B("#f6f6f6", "#1f6fd1", "#e3242b", "#f2c230"), "ostatnia edycja"),
  // CAF: PNA 2025 — czerwień i zieleń, mozaika zellij — cafonline.com; PNA 2027: zmiana dostawcy (przeciek), wzór nieznany
  P("CAF", "puma", "Mozaika", "zellij", B("#f6f6f6", "#c1272d", "#006233", "#d4af37"), "ostatnia edycja"),
  // AFC: Puchar Azji 2027 — biel, fioletowe i zielone geometryczne wzory, fioletowe faliste linie — AFC/WAM 29.09.2026, footyheadlines
  P("AFC", "kelme", "Oaza", "geometria", B("#f6f6f6", "#6a2c91", "#1b9e4b", "#b18ad6"), "potwierdzone"),
  // CONCACAF: złota piłka z symetrycznymi rombami (umowa 7-letnia od 2024, także przyszłe turnieje kadr) — concacaf.com
  P("CONCACAF", "molten", "Złoty Romb", "romby", B("#e6c35c", "#b8902f", "#ffffff", "#7a5a12", "#b8902f", "#111111"), "potwierdzone"),
  // młodzież UEFA i FIFA: dostawca obu organizatorów jest ten sam co w turniejach seniorów; osobnych piłek źródła nie podają — wzór edycji (edycje.ts)
  P("mlodziez", "adidas", "Mecz Młodych", "klasyczny", B("#f6f6f6", "#14183a", "#1f6fd1", "#c8102e"), "niepotwierdzone"),
  // hala i plaża — kadry i kluby międzynarodowe: EURO futsal 2026 (unisportstore.com), MŚ futsal 2024 (futsalall.com), Liga Mistrzów futsalu 26/27,
  // MŚ w beach soccerze 2025 (insideseychelles.com), rozgrywki BSWW 2026 (store.beachsoccer.com)
  P("euroF", "adidas", "Skręt Hala", "jubileusz", { ...B("#f6f6f8", "#17181d", "#ff9a1f", "#ee3f9b", "#9aa0aa") }, "potwierdzone"),
  P("msF", "adidas", "Fala Hala", "polewa", { ...B("#f6f6f6", "#17131c", "#8a2a68", "#ff8a1f", "#b9bec8"), p4: "#ff6fb0" }, "ostatnia edycja"),
  P("LMF", "adidas", "Gwiazda Hala", "gwiazdy", { ...B("#f4f5f8", "#7fb4e8", "#a98be0", "#17122e", "#c8cdd8", "#ff2f8e"), p4: "#3fc46a", p5: "#e8e04a" }, "prawdopodobne"),
  P("msP", "adidas", "Kręgi Piasek", "kola", B("#f4f4f8", "#4a2a8a", "#1b2458", "#ff5a45", "#c9ccd6", "#14183a"), "ostatnia edycja"),
  P("bsww", "puma", "Warstwice", "topografia", B("#f6f6fa", "#6a8ad6", "#ff2f86", "#14235e", "#f4f6ff", "#14235e"), "potwierdzone"),
  // brak źródła: OFC, młodzieżowe UEFA (U-21/U-19/U-17), MŚ U-20/U-17, turniej olimpijski — neutralna piłka organizatora
  P("neutralna", "neutralna", "Mecz", "klasyczny", B("#f6f6f6", "#111111", "#7a7d85", "#c8102e"), "niepotwierdzone"),
].map((p) => [p.id, p])) };

/** Barwy piłki gospodarza (rozgrywki bez oficjalnej piłki): stała paleta z ziarna gospodarza. */
export const BARWY_GOSPODARZA: [string, string, string][] = [
  ["#d81e2a", "#1d2a5a", "#111111"], ["#1e6fd8", "#0c1a3a", "#111111"], ["#ffcc00", "#111111", "#7a7d85"], ["#2bb673", "#0f3b2a", "#111111"],
  ["#ff6a00", "#222222", "#7a7d85"], ["#7a2cd8", "#ff3d8b", "#111111"], ["#111111", "#c8c8c8", "#7a7d85"], ["#c8102e", "#111111", "#7a7d85"],
];
