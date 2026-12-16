// Regulaminy rozgrywek, w których gra Polska — zasady zaimplementowane w etapy.ts / mecz.ts / studio.ts, każda ze źródłem (URL).
// Pewność: "V" — potwierdzone w regulaminie lub komunikacie organizatora; "V2" — potwierdzone w opracowaniu (Wikipedia z przypisami do UEFA/FIFA);
// "NV" — format jeszcze nieogłoszony / uproszczenie gry (opisane w `uproszczenie`).
import type { RodzajR } from "./typy";

/** Teksty `zasady` są dla gracza: bez numerów artykułów, nazw dokumentów i źródeł (te tylko w `zrodla`, nie wyświetlane). */
export interface Regulamin {
  id: string; nazwa: string; organizator: "UEFA" | "FIFA" | "PZPN" | "IFAB";
  rodzaje: RodzajR[];
  zasady: string[];
  /** czym gra różni się od regulaminu (uczciwie) */ uproszczenie?: string;
  zrodla: string[]; pewnosc: "V" | "V2" | "NV";
}

export const REGULAMINY: Regulamin[] = [
  { id: "ln2627", nazwa: "Liga Narodów UEFA 2026/27", organizator: "UEFA", rodzaje: ["LN", "LN_BARAZ", "LN_KO"], pewnosc: "V",
    zasady: [
      "Dywizje A, B, C po 16 drużyn (4 grupy po 4), Dywizja D — 6 drużyn (2 grupy po 3); mecz i rewanż, wrzesień–listopad 2026.",
      "Dywizja A: 1. i 2. miejsca — ćwierćfinały (dwumecz w marcu 2027, zwycięzca grupy gra rewanż u siebie), zwycięzcy — Final Four (półfinały, mecz o 3. miejsce, finał).",
      "Awanse i spadki (przed zmianą na 3 dywizje po 18 drużyn od edycji 2028/29): zwycięzcy grup B i C oraz cała D awansują; dwie najsłabsze ostatnie drużyny A spadają.",
      "Baraże (marzec 2027, dwumecz): dwie najsłabsze trzecie i dwie najlepsze ostatnie z A — z wiceliderami B; ostatnie z B — z wiceliderami C.",
      "Dwumecz: rewanż u drużyny wyżej w rankingu; remis — dogrywka i karne, bez reguły bramek wyjazdowych.",
      "Od edycji 2028/29: 3 dywizje po 18 drużyn, 3 grupy po 6 (po dwie z każdego koszyka); dwumecz z drużyną z własnego koszyka i po jednym meczu z czterema pozostałymi. A: 1., 2. i dwie najlepsze 3. — ćwierćfinały; 4.–5. — baraż; 6. — spadek. B i C: 1. — awans, 2.–3. — baraż o awans; B: 4.–5. — baraż o utrzymanie, 6. — spadek.",
      "Kartki: pauza po 3. żółtej i każdej kolejnej nieparzystej; żółte wygasają po fazie ligowej; kadra meczowa 23, 5 zmian w 3 przerwach.",
    ],
    uproszczenie: "„Najsłabsze trzecie / najlepsze czwarte” w Dywizji A wyznaczane progiem punktowym (3. miejsce < 7 pkt → baraż; 4. miejsce ≥ 4 pkt → baraż), bo gra symuluje tylko grupę Polski. Od 2028/29: format 3×18 (3 grupy po 6, dwie najlepsze trzecie w A wg progu 10 pkt).",
    zrodla: ["https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2026/27-Online", "https://editorial.uefa.com/resources/02a9-21985b7e3370-3f0fda209606-1000/promotion_and_relegation_unl_website.pdf", "https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Nations_League", "https://www.uefa.com/news-media/news/02a5-20aba2a6e7e9-38897428c81f-1000/", "https://en.wikipedia.org/wiki/2028%E2%80%9329_UEFA_Nations_League"] },
  { id: "euro28q", nazwa: "Eliminacje EURO 2028", organizator: "UEFA", rodzaje: ["EL_EURO", "BARAZ"], pewnosc: "V",
    zasady: [
      "Losowanie 6.12.2026 (Belfast); 12 grup: A–F po 4 drużyny (kolejki 5–10, wrzesień–listopad 2027), G–L po 5 (kolejki 1–10, marzec–listopad 2027).", "Zwycięzcy ćwierćfinałów Ligi Narodów — każdy w innej grupie A–F; w grupie G–L najwyżej jedna drużyna grająca w marcu w barażach LN lub przegrany ćwierćfinalista; koszyk 5 tylko do grup G–L; gospodarze i Irlandia Północna rozdzieleni.",
      "Awans: 12 zwycięzców grup i 8 najlepszych drużyn z 2. miejsc; w rankingu drugich miejsc pomija się mecze z 5. drużyną grupy.",
      "Dwa miejsca zarezerwowane dla gospodarzy (Anglia, Szkocja, Walia, Irlandia), którzy nie awansują bezpośrednio.",
      "Baraże w marcu 2028: pozostali wicemistrzowie grup i najlepsi niezakwalifikowani zwycięzcy grup LN 2026/27 — ścieżki z jednomeczowym półfinałem i finałem.",
    ],
    zrodla: ["https://www.uefa.com/news-media/news/0299-1dcf36ade17c-099c9d4b7d85-1000/", "https://en.wikipedia.org/wiki/UEFA_Euro_2028_qualifying"] },
  { id: "euro28", nazwa: "EURO 2028 — turniej finałowy", organizator: "UEFA", rodzaje: ["EURO"], pewnosc: "V2",
    zasady: ["24 drużyny, 6 grup po 4; dwie pierwsze z grup i 4 najlepsze trzecie → 1/8 finału; mecze pucharowe z dogrywką i karnymi.", "Kadra 26-osobowa; pojedyncze żółte kartki anulowane po ćwierćfinałach."],
    zrodla: ["https://en.wikipedia.org/wiki/UEFA_Euro_2028"] },
  { id: "ms26", nazwa: "Mistrzostwa Świata (format od 2026)", organizator: "FIFA", rodzaje: ["MS", "EL_MS"], pewnosc: "V",
    zasady: ["48 drużyn, 12 grup po 4; dwie pierwsze i 8 najlepszych trzecich → 1/16 finału (32 drużyny), 104 mecze.", "UEFA: 16 miejsc (12 zwycięzców grup eliminacji + 4 z baraży).", "Kadra 26-osobowa; świadczenia FIFA dla klubów za każdy dzień zawodnika na turnieju."],
    uproszczenie: "Format eliminacji MŚ 2030 (UEFA) nie jest jeszcze ogłoszony — gra używa układu z MŚ 2026 (grupy, zwycięzcy awansują, drugie miejsca w barażach).",
    zrodla: ["https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026", "https://en.wikipedia.org/wiki/2026_FIFA_World_Cup", "https://en.wikipedia.org/wiki/2026_FIFA_World_Cup_qualification_(UEFA)"] },
  { id: "u21", nazwa: "ME U-21 2027 (eliminacje, baraże, turniej)", organizator: "UEFA", rodzaje: ["EL_U21", "BARAZ_U21", "ME_U21"], pewnosc: "V2",
    zasady: ["Eliminacje: 9 grup, mecz i rewanż (2025–2026); zwycięzcy grup i najlepsza drużyna z 2. miejsc awansują, pozostałe drugie — baraże (dwumecz, listopad).", "Turniej: 16 drużyn (Serbia i Albania), 4 grupy po 4, dwie pierwsze → ćwierćfinały; 16.06–3.07.2027.", "Uprawnieni: urodzeni od 1.01.2004."],
    uproszczenie: "„Najlepsza druga drużyna” bez porównania wszystkich grup: prawdziwy wynik 2027, w kolejnych edycjach próg 2,3 pkt/mecz.",
    zrodla: ["https://en.wikipedia.org/wiki/2027_UEFA_European_Under-21_Championship_qualification", "https://en.wikipedia.org/wiki/2027_UEFA_European_Under-21_Championship"] },
  { id: "u19", nazwa: "ME U-19 (rundy, turniej) i awans na MŚ U-20", organizator: "UEFA", rodzaje: ["U19_R2", "U19_R3", "ME_U19", "MS_U20"], pewnosc: "V2",
    zasady: ["Kwalifikacje w rundach z ligami A/B (turnieje czterozespołowe w jednym kraju); zwycięzcy grup ligi A rundy wiosennej → turniej finałowy (8 drużyn).", "Turniej finałowy: 2 grupy po 4, półfinały, finał; półfinaliści (i zwycięzca baraży o 5. miejsce) → MŚ U-20 w kolejnym roku.", "MŚ U-20: 24 drużyny, 6 grup, dwie pierwsze i 4 najlepsze trzecie → 1/8 finału; turniej poza oknami FIFA."],
    zrodla: ["https://en.wikipedia.org/wiki/2027_UEFA_European_Under-19_Championship_qualification", "https://en.wikipedia.org/wiki/2027_FIFA_U-20_World_Cup"] },
  { id: "u17", nazwa: "ME U-17 (rundy, turniej) i MŚ U-17", organizator: "UEFA", rodzaje: ["U17_R1", "U17_R2", "ME_U17", "MS_U17"], pewnosc: "V2",
    zasady: ["Runda 1 jesienią, runda 2 (liga A) wiosną — turnieje czterozespołowe; zwycięzcy grup ligi A → turniej finałowy.", "MŚ U-17: coroczne (Katar 2025–2029), 48 drużyn, 12 grup, dwie pierwsze i 8 najlepszych trzecich → 1/16 finału; Europa wyłania uczestników przez ME U-17."],
    uproszczenie: "Udział w turnieju ME U-17 = awans na MŚ U-17 (UEFA ma 11 miejsc, w praktyce zbliżone).",
    zrodla: ["https://en.wikipedia.org/wiki/2027_UEFA_European_Under-17_Championship_qualification", "https://en.wikipedia.org/wiki/2026_FIFA_U-17_World_Cup"] },
  { id: "roczniki", nazwa: "Roczniki kadr młodzieżowych (UEFA, FIFA, PZPN)", organizator: "UEFA", rodzaje: [], pewnosc: "V",
    zasady: [
      "Kategoria U-X w sezonie Y/Y+1: urodzeni od 1 stycznia roku Y+1−X (2026/27: U-20 — 2007, U-19 — 2008, U-18 — 2009, U-17 — 2010, U-16 — 2011, U-15 — 2012).",
      "U-21: cykl dwuletni Mistrzostw Europy — w eliminacjach i turnieju 2027 grają urodzeni od 1.01.2004, w cyklu 2029 — od 1.01.2006.",
      "ME U-19 2027: urodzeni od 1.01.2008; ME U-17 2027: urodzeni od 1.01.2010; MŚ U-20 2027: urodzeni od 1.01.2007.",
      "MŚ U-17 2026 (Katar, 19.11–13.12.2026): urodzeni 1.01.2009–31.12.2011, kadra 21 zawodników, w tym co najmniej 3 bramkarzy.",
      "Zawodnik może grać w starszej kategorii (gra „w górę”), nigdy w młodszej, niż pozwala jego rocznik; kto przerósł kategorię, przechodzi do starszej albo wypada z kadry.",
      "Turnieje rozwojowe UEFA U-16 i U-15: rocznik roku kalendarzowego, zwiększona liczba zmian (gra ma pierwszeństwo przed wynikiem).",
    ],
    zrodla: ["https://en.wikipedia.org/wiki/2027_UEFA_European_Under-21_Championship_qualification", "https://en.wikipedia.org/wiki/2027_UEFA_European_Under-19_Championship",
      "https://en.wikipedia.org/wiki/2027_UEFA_European_Under-17_Championship_qualification", "https://en.wikipedia.org/wiki/2026_FIFA_U-17_World_Cup",
      "https://en.wikipedia.org/wiki/2025_FIFA_U-20_World_Cup", "https://en.wikipedia.org/wiki/2027_FIFA_U-20_World_Cup", "https://en.wikipedia.org/wiki/UEFA_Under-16_Development_Tournament",
      "https://www.pzpn.pl/reprezentacje"] },
  { id: "elu20", nazwa: "Elite League U-20", organizator: "UEFA", rodzaje: ["EL_U20"], pewnosc: "V2",
    zasady: ["Turniej towarzyski 8 federacji, każdy z każdym (jeden mecz), w oknach FIFA; bez awansu."],
    zrodla: ["https://en.wikipedia.org/wiki/2026%E2%80%9327_Under_20_Elite_League"] },
  { id: "rstp", nazwa: "Zwalnianie zawodników (okna FIFA)", organizator: "FIFA", rodzaje: ["TOW"], pewnosc: "V",
    zasady: ["Klub musi zwolnić zawodnika do reprezentacji w oknach międzynarodowych i na turnieje finałowe; poza oknami — zgoda klubu.", "Zawodnik musi stawić się najpóźniej 48 h przed meczem i wrócić do klubu najpóźniej 24 h po ostatnim meczu okna.", "Mecze towarzyskie reprezentacji: do 8 zmian w 3 przerwach w grze (do 11 za zgodą obu drużyn), do 15 rezerwowych w protokole."],
    zrodla: ["https://inside.fifa.com/legal/documents", "https://en.wikipedia.org/wiki/FIFA_International_Match_Calendar", "https://www.theifab.com/laws/latest/the-players/"] },
  { id: "ranking", nazwa: "Ranking FIFA (metoda SUM)", organizator: "FIFA", rodzaje: [], pewnosc: "V",
    zasady: ["P = P_przed + I × (W − We); We = 1 / (10^(−dr/600) + 1).", "Waga I: towarzyski poza oknem 5, w oknie 10, LN faza ligowa 15, LN baraże/finały 25, eliminacje 25, EURO przed ćwierćfinałem 35, od ćwierćfinału 40, MŚ przed ćwierćfinałem 50, od ćwierćfinału 60.", "Karne: zwycięzca 0,75, przegrany 0,5; w fazie pucharowej turnieju finałowego brak ujemnych punktów."],
    zrodla: ["https://inside.fifa.com/fifa-world-ranking/procedure-men"] },
  { id: "stroje", nazwa: "Stroje reprezentacji (reklamy, naszywki)", organizator: "UEFA", rodzaje: [], pewnosc: "V",
    zasady: ["Na strojach meczowych reprezentacji nie ma reklam sponsorów — tylko herb federacji, znak producenta (≤20 cm²) i odznaki rozgrywek UEFA/FIFA na rękawach.", "Komplet gości musi kontrastować z kompletem gospodarzy; bramkarze — barwy odróżniające od wszystkich zawodników z pola i sędziów."],
    zrodla: ["https://documents.uefa.com/r/UEFA-Equipment-Regulations-2026-Online", "https://www.theifab.com/laws/latest/the-players-equipment/"] },
];

export const regulaminDla = (r: RodzajR): Regulamin | undefined => REGULAMINY.find((x) => x.rodzaje.includes(r));
