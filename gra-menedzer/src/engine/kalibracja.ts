// KALIBRACJA SILNIKA — jedno miejsce na stałe dostrojone „laboratorium silnika” (scripts/laboratorium/symuluj.ts).
//
// Każda stała ma uzasadnienie (realne statystyki polskiej i europejskiej piłki — źródła w scripts/laboratorium/README.md).
// Tablice „szczebla” mają indeks poziomu − 1 (0 = Ekstraklasa … 8 = Klasa C); dla poziomów poza tablicą bierzemy ostatni.
// Zmieniając coś tutaj, uruchom laboratorium i sprawdź, czy metryki zostały w tolerancji:
//   npx tsx scripts/laboratorium/symuluj.ts --sezony 3 --poziom wszystkie

export interface KalibracjaSilnika {
  /** Mnożnik oczekiwanych goli obu drużyn per szczebel (realia: Ekstraklasa ~2,75 gola/mecz, IV liga ~3,3,
   *  A klasa ~4, B/C klasa 4,5+). Wcześniej: [0.62, 0.6, 0.76, 0.82, 0.9, 0.95, 0.92, 0.9, 0.88]. */
  goleSzczebla: readonly number[];
  /** Jak mocno różnica sił składów przekłada się na gole (mnożnik wykładnika modelu). Ekstraklasa jest wyrównana
   *  (mistrz ~2,1 pkt/mecz, ostatni ~0,8), w klasach A–C przepaść między czołówką a dołem jest większa (mistrz ~2,5,
   *  ostatni ~0,3–0,4). Wcześniej: 1 na każdym szczeblu. */
  rozrzutSil: readonly number[];
  /** Dodatkowy atut własnego boiska per szczebel (dojazdy, nietypowe boiska, miejscowi sędziowie w klasach okręgowych).
   *  Wcześniej: 1 — niższe ligi miały w grze SŁABSZY atut boiska (39–42% wygranych gospodarzy) niż Ekstraklasa. */
  atutSzczebla: readonly number[];
  /** Narastanie tempa goli w czasie meczu: gęstość ∝ 1 + a·(minuta/90). Realnie ~13% goli w 1–15 min, ~21–22%
   *  w 76–90+ (zmęczenie, otwarta gra w końcówce). Wcześniej: rozkład jednostajny (16,7% w każdym kwadransie). */
  narastanieGoli: number;
  /** Efekt wyniku (drużyny AI): prowadzący cofa się i gra na kontrę, przegrywający ryzykuje. Realnie prowadzący do przerwy
   *  wygrywa ~70% meczów, przegrywa ~9%; bez efektu w grze było ~77% / ~5% (za mało odwróconych wyników). */
  efektWyniku: { prowadzacy: number; goniacy: number };
  kartki: {
    /** Szansa żółtej na zawodnika wyjściowej XI (przed mnożnikami cech/sędziego) — wcześniej 0.16. */
    zolteBaza: number;
    /** Mnożnik żółtych per szczebel (Ekstraklasa ~4,6/mecz — jedna z „najkartkowszych” lig Europy; niżej ~3,2–4,0). */
    zolteSzczebla: readonly number[];
    /** Bezpośrednia czerwona na zawodnika — wcześniej 0.012 (≈0,26/mecz; z drugimi żółtymi ~0,5/mecz vs realne ~0,2). */
    czerwonaBezposrednia: number;
    /** Druga żółta w tym samym meczu (po pierwszej) — wcześniej 0.07; ukarani grają ostrożniej. */
    drugaZolta: number;
    /** Mnożnik czerwonych per szczebel (bez VAR, słabsza dyscyplina: ~0,3/mecz w niższych ligach vs ~0,2 w Ekstraklasie). */
    czerwoneSzczebla: readonly number[];
    /** „Temperatura meczu” (zakres losowego mnożnika kartek): mecze o stawkę, zła krew, styl sędziego — realnie rozrzut
     *  żółtych między meczami jest większy niż w Poissonie (wariancja/średnia ≈ 1,1–1,4; w grze było ~0,93). */
    temperaturaMeczu: readonly [number, number];
  };
  kartkiNaZywo: {
    /** Mnożnik szansy żółtej na minutę (0.0175) per szczebel w meczu na żywo. */
    zolteSzczebla: readonly number[];
    /** Bezpośrednia czerwona na minutę na drużynę — wcześniej 0.00095. */
    czerwonaNaMinute: number;
    /** Waga wyboru zawodnika JUŻ z żółtą kartką do kolejnego faulu z kartką (gra ostrożniej) — wcześniej 1. */
    ostroznoscPoZoltej: number;
  };
  /** Mecz symulowany drużyny gracza liczony modelem na żywo w tle (asystent): mnożnik goli drużyny gracza i rywala —
   *  wyrównanie do rozkładu meczu symulowanego (pomiar 2.1.19: 3 × ~940 meczów, szczeble 1, 4, 7). */
  asystentNaZywo: { swoje: number; rywal: number };
  urazy: {
    /** Szansa urazu meczowego na drużynę na mecz (przed mnożnikami boiska/pogody/sztabu) — wcześniej 0.09. UEFA ECIS:
     *  ~0,4–0,5 urazu (time-loss) na drużynę na mecz, z czego ~60% trwa > 3 dni; gra modeluje tylko te poważniejsze. */
    meczBaza: number;
    /** To samo w meczu na żywo — szansa na minutę na drużynę (wcześniej 0.001). */
    /** Uraz treningowy zawodnika klubu AI — szansa na jedne zajęcia (× liczba treningów w tygodniu). Wcześniej: brak
     *  (AI nie miało urazów treningowych, % kadry niedostępnej ~1,5–2,7% wobec ~6–12% w realiach). */
    treningAINaSesje: number;
  };
  /** Mnożnik tygodniowego rozwoju treningowego (do potencjału). Wcześniej 1 — młodzi rośli ~6 OVR/rok (16–19 lat)
   *  i ~4 (20–22), a średni OVR lig rósł o 2–3 pkt na sezon (inflacja świata). Cel: ~3 / ~1,8 / ~0,6 OVR/rok. */
  rozwojTreningowy: number;
  /** Dodatkowy mnożnik rozwoju treningowego wg wieku (≤ 20 lat, 21–24 lata). Wcześniej 1 — młodzi rośli szybciej niż
   *  w realiach (16–19 lat ~4,5 OVR/rok po pierwszej kalibracji vs ~3; 20–22 ~2,4 vs ~1,8). */
  rozwojWiek: { do20: number; do24: number };
  /** 2.0.0 (engine/spadekWiekowy): roczny spadek OVR jako PROCENT bieżącego OVR od danego wieku ([wiek od, %]; bramkarze
   *  o 3 lata później — spadekWiekowy.OPOZNIENIE_BR). Sesja 5 (krzyweWieku.ts): start 29 l. (1%), 31 l. (2%) — szczyt pola 26–29. Zastępuje bezwzględne `spadekWiekowy33` (los(0,5; 5) pkt/rok po 33. r.ż. — amator z klasy B tracił
   *  wszystko do 40-tki). Ekstraklasowicz (OVR 72) traci po 33. ok. 2–2,5 pkt/rok, amator z klasy B (OVR 20) ok. 0,6–1. */
  spadekWiekowyProc: [number, number][];
  /** Zawodnik zwolniony przez klub AI przy letniej przebudowie na szczeblu ≥ `odPoziomu` z `szansa` kończy grę (zamiast
   *  trafić na listę wolnych). Wcześniej 0: zwolnieni z wyższych lig masowo zasilali niższe (diagnoza laboratorium: ~70–90
   *  zawodników „z góry” na szczebel na sezon, ~6 OVR powyżej średniej), a najniższe klasy nie miały odpływu → inflacja OVR. */
  porzucenieAmatorow: { odPoziomu: number; szansa: number };
  /** Rozrzut siły klubów generowanych w obrębie ligi (± OVR, jednostajnie) — swiat.ts (nowaGra). Wcześniej 0 (tylko renoma:
   *  odchylenie siły klubów ~0,8–1,5 OVR, a różnica między szczeblami ~6 OVR — spadkowicze dominowali niższe ligi). */
  rozrzutKlubowGeneratora: number;
  /** Percentyl siły w lidze dla zawodnika z PRAWDZIWEGO składu bez wyceny rynkowej (Ekstraklasa, 1. i 2. Liga).
   *  Wcześniej 0,12 wszędzie — w 2. Lidze większość zawodników nie ma wyceny, przez co liga startowała SŁABSZA od III ligi
   *  (śr. OVR 48 vs 51,5) i potem „doganiała” (+8 OVR w 4 sezony). */
  percentylBezWyceny: readonly number[];
  /** Szansa odejścia (rozwiązanie umowy) zawodnika spadkowicza AI, którego OVR przekracza górną granicę nowej ligi.
   *  Wcześniej 0 — spadkowicze zachowywali pełne kadry i podnosili średni OVR niższych lig o ~1–1,5 pkt/sezon. */
  exodusPoSpadku: number;
  /** Próg exodusu po spadku wg NOWEGO szczebla: ułamek zakresu OVR ligi (0 = dół, 1 = górna granica). Wcześniej 1 wszędzie —
   *  od III ligi w dół odchodzili tylko nieliczni (górna granica ~7 OVR ponad średnią), a spadkowicze wnosili do ligi
   *  ~3–5 OVR ponad jej średnią co sezon (laboratorium: dryf OVR lig III–C +2…+4 w 2 sezony). */
  exodusProg: readonly number[];
  /** Mnożnik kwoty transferu między klubami AI wg szczebla KUPUJĄCEGO. Wartość rynkowa (swiat.ts: wartosc) zależy tylko od
   *  OVR i wieku, więc w niższych ligach kwoty wychodziły nierealnie wysokie (mediana: 1. Liga ~490 tys. zł, okręgówka ~60 tys.);
   *  realnie: 1. Liga ~50–300 tys., II–IV liga kilka–kilkadziesiąt tys., niżej ekwiwalenty / symboliczne kwoty. Wcześniej: 1. */
  cenaTransferuAI: readonly number[];
  /** Z którego szczebla (względem własnego) pochodzą nowi zawodnicy dobierani przez AI przy letniej przebudowie kadry
   *  (0 = ze środka własnej ligi — tak było wcześniej i powodowało inflację OVR lig o ~2–3 pkt/sezon; 1 = o szczebel niżej). */
  naborAIOszczebel: readonly number[]; // wg szczebla klubu; część ułamkowa = szansa na szczebel głębiej
  /** Docelowa liczebność kadry klubu AI po przebudowie letniej (wcześniej 18 na każdym szczeblu; realnie Ekstraklasa
   *  ~26–30 zawodników, I–II liga ~24–26, ligi amatorskie ~18–22 — Transfermarkt / 90minut.pl). */
  kadraAI: readonly number[];
}

export const KALIBRACJA: KalibracjaSilnika = {
  goleSzczebla: [0.74, 0.68, 0.7, 0.77, 0.88, 0.93, 1.03, 1.1, 1.1],
  rozrzutSil: [0.45, 0.55, 0.9, 0.9, 0.9, 0.95, 1.0, 1.05, 1.1],
  atutSzczebla: [1, 1, 1, 1.02, 1.07, 1.07, 1.07, 1.07, 1.07],
  narastanieGoli: 0.8,
  efektWyniku: { prowadzacy: 0.86, goniacy: 1.16 },
  kartki: {
    zolteBaza: 0.16,
    zolteSzczebla: [1.145, 1.35, 1.18, 1.1, 1.03, 1.0, 0.95, 0.9, 0.85], // 2.1.19: Ekstraklasa 3,97 żółtych/mecz (ekstraklasa.org 2025/26; było 1,35 → ~4,7) — ta sama norma co mecz na żywo
    czerwonaBezposrednia: 0.0027, // 2.1.19 (P52 — parytet z meczem na żywo): było 0,0045 → bezpośrednie 0,115 / 0,172 na mecz (EK / IV liga) wobec 0,07 / 0,08 na żywo
    drugaZolta: 0.016, // 2.1.19 (P52): było 0,03 → druga żółta 0,13 / 0,16 wobec 0,07 / 0,06 na żywo; czerwone razem EK 0,14 (norma 0,14 ± 0,08 [EK])
    czerwoneSzczebla: [1, 1.6, 1.3, 1, 1, 1, 1, 1, 1], // 2.1.21: I liga — norma 0,219 czerwonej/mecz (pl.wikipedia: I liga 2024/25, 306 meczów; gra było 0,12 sym / 0,18 na żywo); II liga — MODEL (między I ligą a 3. Ligą); niżej brak oficjalnych danych ZPN/PZPN → MODEL: jak Ekstraklasa (0,15–0,17/mecz, pl.wikipedia 2024/25–2025/26)
    temperaturaMeczu: [0.55, 1.45],
  },
  kartkiNaZywo: {
    zolteSzczebla: [1.17, 1.3, 1.32, 1.25, 1.18, 1.18, 1.02, 1.0, 0.98], // 2.1.19: Ekstraklasa 3,97 żółtych/mecz (ekstraklasa.org 2025/26; było 1,42 → ~4,8). P52 (2.1.19): szczeble 2/5/7/8 (IV liga 1,07 → 1,18 po scaleniu z taktyką sesji 6) dopasowane do meczu symulowanego (laboratorium 1000/500 meczów; parytet, bez normy zewnętrznej dla niższych lig — MODEL)
    czerwonaNaMinute: 0.0003,
    ostroznoscPoZoltej: 0.15, // 2.1.19: mniej drugich żółtych (było 0,25 → ~0,28 drugich żółtych na mecz Ekstraklasy)
  },
  // 2.1.19 (pomiar 2 × 2274 meczów Ekstraklasy, te same pary): po poprawce zgrania w meczu symulowanym (bieżący mecz nie liczy się
  // do znajomości formacji przed meczem) drużyna gracza w tle względem tej samej drużyny AI: −0,03 strzelonych, −0,06 straconych
  // (w granicach szumu, cel ≤ 0,07); laboratorium sezonu: symulowany 2,73 / na żywo 2,76 gola — bez korekty.
  asystentNaZywo: { swoje: 1, rywal: 1 },
  urazy: {
    meczBaza: 0.18,
    treningAINaSesje: 0.006,
  },
  rozwojTreningowy: 0.55,
  naborAIOszczebel: [0.35, 1, 1, 1, 1, 1, 1, 2, 2], // ułamek = szansa na szczebel głębiej; Ekstraklasa: ~2/3 naboru z własnego szczebla (bez tego OVR ligi spadał ~2 pkt w 3 sezony — brak dopływu z góry); klasy B i C: o dwa szczeble niżej (wcześniej 1 wszędzie)
  rozwojWiek: { do20: 0.65, do24: 0.85 },
  spadekWiekowyProc: [[29, 1], [31, 2], [33, 3], [36, 3.5], [39, 4], [42, 4.5], [46, 5.5]],
  porzucenieAmatorow: { odPoziomu: 5, szansa: 0.6 },
  rozrzutKlubowGeneratora: 3,
  percentylBezWyceny: [0.12, 0.25, 0.42],
  exodusPoSpadku: 0.6,
  exodusProg: [1, 1, 0.5, 0.45, 0.55, 0.65, 0.5, 0.7, 0.7],
  cenaTransferuAI: [1, 0.3, 0.15, 0.15, 0.12, 0.06, 0.05, 0.05, 0.05],
  kadraAI: [27, 25, 24, 23, 22, 21, 20, 19, 18], // zgodnie z kadryLimity/przepisy celAI (Ekstraklasa 26–30 realnie)
};

/** „Temperatura meczu” na żywo — stała dla pary i terminu (pseudolosowa z nazw klubów i kolejki), w zakresie kalibracji. */
export function temperaturaMeczu(klucz: string): number {
  let h = 2166136261; for (const c of klucz) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const [a, b] = KALIBRACJA.kartki.temperaturaMeczu;
  return a + ((h >>> 0) % 1000) / 1000 * (b - a);
}

/** Wartość z tablicy szczebla dla poziomu (1 = Ekstraklasa); poza zakresem — skrajna wartość. */
export function zSzczebla(t: readonly number[], poziom: number): number {
  return t[Math.max(0, Math.min(t.length - 1, Math.round(poziom) - 1))];
}

/** Gęstość tempa goli w minucie (średnio 1 w 90 minutach): 1 + a·(t − ½) / (1 + a/2) … znormalizowana do średniej 1. */
export function tempoWMinucie(minuta: number, a = KALIBRACJA.narastanieGoli): number {
  const t = Math.max(0, Math.min(1, minuta / 90));
  return (1 + a * t) / (1 + a / 2);
}

/** Udział goli (oczekiwanych) w minutach 1–`do` przy narastającym tempie. */
export function udzialGoliDo(doMinuty: number, a = KALIBRACJA.narastanieGoli): number {
  const t = Math.max(0, Math.min(1, doMinuty / 90));
  return (t + (a * t * t) / 2) / (1 + a / 2);
}

/** Losuje minutę gola z przedziału [od, do] zgodnie z narastającym tempem (odwrotna dystrybuanta gęstości 1 + a·t). */
export function minutaGolu(od: number, doMin: number, a = KALIBRACJA.narastanieGoli): number {
  const F = (m: number) => udzialGoliDo(m, a);
  const u = F(od - 1) + Math.random() * (F(doMin) - F(od - 1));
  // odwrotność: a/2·t² + t − u·(1 + a/2) = 0
  const c = u * (1 + a / 2);
  const t = a > 1e-9 ? (-1 + Math.sqrt(1 + 2 * a * c)) / a : c;
  return Math.max(od, Math.min(doMin, Math.ceil(t * 90)));
}
