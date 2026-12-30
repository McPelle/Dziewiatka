// KATALOG PIŁEK MECZOWYCH 2026/27 (łatka 1.11.2) — jedno źródło danych dla meczu 3D, ceremonii, zdjęć, podglądu i relacji.
// Każdy wpis: prawdziwy producent (TYLKO klucz do tabeli PRODUCENT_NA_MARKE — nigdy w UI), nasza nazwa modelu, wzór paneli
// zgodny z prawdziwą piłką sezonu (rysowany proceduralnie: ui/three/pilkaTekstura.ts), barwy z opisu organizatora/producenta,
// wersja zimowa (gdy producent ją ma — jego barwy; inaczej zimowa wersja gry), pewność i źródło (komentarz, README).
// Łatka 1.11.3: zimowe piłki 2026/27 z badania (LM, LK; LN i MŚ z 1.11.2); kiedy grać zimową — pilkaRozgrywek/zima.ts.
// Badanie: scratch l1112/badanie.md + pilki.md (stan 16.12.2026). Bez zgadywania: brak źródła → `pewnosc: "niepotwierdzone"` i
// piłka gospodarza (z atestem — Przepisy Gry, Przepis 2) albo neutralna piłka organizatora.
import type { ProducentPilki } from "./marki";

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
  | "klasyczny";  // klasyczne 32 panele z ciemnymi pięciokątami (piłka gospodarza / neutralna)

export type PewnoscPilki = "potwierdzone" | "prawdopodobne" | "przeciek" | "ostatnia edycja" | "niepotwierdzone";

export interface BarwyPilki { baza: string; p1: string; p2: string; p3: string; linia: string; /** znak marki i napisy */ znak: string }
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

export const PILKI: Record<string, PilkaDef> = Object.fromEntries([
  // ——— rozgrywki centralne PZPN / Ekstraklasa S.A. ———
  // PKO BP Ekstraklasa: Ekstraklasa PRO 26/27 (pierwsza piłka dedykowana lidze, 100-lecie; „barwy wprost z identyfikacji ligi”:
  // biel z odcieniami niebieskiego) — ekstraklasa.org 2.06.2026, legionisci.com; wersji zimowej brak w źródłach
  P("ekstraklasa", "adidas", "Stulecie Pro", "jubileusz", B("#f6f7fb", "#0331e7", "#001fc2", "#8fb0ff", "#c3cbe0", "#001fc2"), "potwierdzone", { napis: "100" }),
  // Betclic 1. Liga: Select Brillant Super TB w wersji ligi (v25: biel, czerwień, pomarańcz) — 1liga.org, sportmarketing.pl 07.2026
  P("1liga", "select", "Szlif Liga 1", "szlif", B("#f6f6f6", "#e41c2b", "#fcaf3d", "#111111", "#a9a9ad", "#111111"), "potwierdzone"),
  // Betclic 2. Liga: Select Brillant Super FIFA z logo ligi — pgsport.pl („oficjalna piłka 2026/2027”); barwy ligi z emblematu (czerwień/biel)
  P("2liga", "select", "Szlif Liga 2", "szlif", B("#f6f6f6", "#e41c2b", "#aaadb0", "#111111", "#a9a9ad", "#111111"), "prawdopodobne"),
  // Betclic 3. Liga: „oficjalne piłki dostarczane przez PZPN/PLP” — marki nie podano (podręcznik marketingowy PZPN 2025/26)
  P("3liga", "neutralna", "Liga Centralna", "klasyczny", B("#f6f6f6", "#e51c2b", "#8d191b", "#111111"), "niepotwierdzone"),
  // ——— hala i plaża ———
  // Futsal Ekstraklasa: Select „Futsal Super TB” w wersji ligi (oferta sklepów, biel i czerwień) — rozmiar 4 (Przepisy Gry w Futsal, Przepis 2: 62–64 cm, 400–440 g)
  P("futsal", "select", "Szlif Hala", "szlif", B("#f7f7f7", "#d9202c", "#8d1420", "#111111", "#a9a9ad"), "prawdopodobne"),
  // niższe ligi hali: piłka organizatora (modelu nie podano)
  P("futsalOrg", "neutralna", "Hala", "klasyczny", B("#f6f6f6", "#e51c2b", "#8d191b", "#111111"), "niepotwierdzone"),
  // plaża: regulamin PZPN 2026 nie podaje modelu — piłka organizatora w barwach widocznych na piasku; rozmiar 5 (Przepisy Gry w Piłkę Nożną Plażową, Przepis 2: 68–70 cm, 400–440 g)
  P("plaza", "neutralna", "Plaża", "klasyczny", B("#fbf6e6", "#f2b705", "#1f6fd1", "#111111", "#b9b2a0"), "niepotwierdzone"),
  // ——— ZPN (IV liga i niżej) ———
  // ZZPN: KEEZA Cyclone obowiązkowa od IV ligi do klasy B — zzpn.pl (komunikat 2015, aktualności 2276); barw brak w źródłach
  P("zzpn", "keeza", "Bałtyk", "klasyczny", B("#f6f6f6", "#0f4c9e", "#ffcc00", "#111111"), "potwierdzone"),
  // W-M ZPN / Pomorski ZPN / DZPN: adidas Tiro Pro z logo IV ligi (R-GOL.com / Unisport) — wmzpn.pl, pomorski-zpn.pl, zmiedzi.pl
  P("odlamki", "adidas", "Odłamek Pro", "odlamki", B("#f6f6f6", "#111111", "#c8102e", "#7a7d85"), "potwierdzone"),
  // Kujawsko-Pomorski ZPN: Unisport dostawcą piłek IV ligi od 26/27, model nie podany (wcześniej adidas Tiro Pro z logo IV ligi) — kpzpn.pl
  P("odlamkiKp", "adidas", "Odłamek Pro", "odlamki", B("#f6f6f6", "#111111", "#c8102e", "#7a7d85"), "prawdopodobne"),
  // Małopolski ZPN: ERIMA Senzor Star Pro dla IV i V ligi (1000 piłek na start 26/27) — malopolskizpn.pl
  P("mzpnErima", "erima", "Wzlot", "klasyczny", B("#f6f6f6", "#e3001b", "#1a1a1a", "#7a7d85"), "prawdopodobne"),
  // Mazowiecki ZPN: IV i V liga wyłącznie piłkami Kipsta od MZPN (umowa 2025/26–2027/28) — mzpn.pl
  P("mazKipsta", "kipsta", "Prąd Liga", "klasyczny", B("#f6f6f6", "#0b5bd3", "#111111", "#7a7d85"), "potwierdzone"),
  // ——— UEFA kluby ———
  // Liga Mistrzów 26/27 (faza ligowa; eliminacje — ta sama piłka rozgrywek): Starball, metaliczna biel, mgła w gwiazdach,
  // różowe znaki — uefa.com 08.2026, soccerbible.com; ostatni sezon tego producenta (od 27/28 inny dostawca)
  // ZIMA (łatka 1.11.3): Pro Winter 26/27 „Lucid Lemon / Purple Burst” — fluorescencyjna cytrynowo-zielona baza, gwiazdy
  // w neonowej zieleni, fiolecie i błękicie; tylko na boisku pokrytym śniegiem — footyheadlines 22.07.2026 (premiera),
  // prodirectsport (opis producenta: „neon green, purple and blue”), footyheadlines (Bayern–Slavia: śnieg, zielona płyta → biała)
  P("LM", "adidas", "Gwiazda Mgła", "gwiazdy", B("#f4f5f8", "#5a7bd8", "#b07ae8", "#0d1a5c", "#c8cdd8", "#ff3d8b"), "potwierdzone",
    { zimowa: B("#dcf03c", "#7b3ff2", "#33d96a", "#2f62e8", "#a9b82e", "#5b2bc4") }),
  // Finał LM 2027 (Madryt): biel, złote gwiazdy, niebieskie znaki, motyw miast finałów 2002–2026 — PRZECIEK (footyheadlines)
  P("LMfinal", "adidas", "Gwiazda Finał", "gwiazdy", B("#f7f6f0", "#d4af37", "#e9cf7a", "#1d3f8f", "#d8cfae", "#1d3f8f"), "przeciek", { napis: "MADRID 27" }),
  // Liga Europy 26/27: Kipsta, biel, czarne kanciaste pasy, pomarańcz i karmin — uefa.com 2.06.2026, footyheadlines
  // ZIMA: wersja zimowa 26/27 istnieje (karta produktu producenta „Winter Version”), ale barw nie podano → zimowa wersja gry
  P("LE", "kipsta", "Prąd Zygzak", "kanciasta", B("#f7f7f7", "#111111", "#f14d04", "#b3141f"), "potwierdzone"),
  // Liga Konferencji 26/27: Kipsta, biel, czarne pasy, łukowe fale zieleni z różowymi krawędziami — uefa.com, footyheadlines
  // ZIMA (łatka 1.11.3): wersja zimowa 26/27 „fluo ultra orange / smoked black / carbon grey” — karta produktu w sklepie
  // producenta (decathlon.co.uk / decathlon.ch, rozmiar 5, „Winter Version”); pasy i fale zachowują układ
  P("LK", "kipsta", "Prąd Łuk", "lukowa", B("#f7f7f7", "#111111", "#04bf14", "#ff3d8b"), "potwierdzone",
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
  // brak źródła: OFC, młodzieżowe UEFA (U-21/U-19/U-17), MŚ U-20/U-17, turniej olimpijski — neutralna piłka organizatora
  P("neutralna", "neutralna", "Mecz", "klasyczny", B("#f6f6f6", "#111111", "#7a7d85", "#c8102e"), "niepotwierdzone"),
].map((p) => [p.id, p]));

/** Barwy piłki gospodarza (rozgrywki bez oficjalnej piłki): stała paleta z ziarna gospodarza. */
export const BARWY_GOSPODARZA: [string, string, string][] = [
  ["#d81e2a", "#1d2a5a", "#111111"], ["#1e6fd8", "#0c1a3a", "#111111"], ["#ffcc00", "#111111", "#7a7d85"], ["#2bb673", "#0f3b2a", "#111111"],
  ["#ff6a00", "#222222", "#7a7d85"], ["#7a2cd8", "#ff3d8b", "#111111"], ["#111111", "#c8c8c8", "#7a7d85"], ["#c8102e", "#111111", "#7a7d85"],
];
