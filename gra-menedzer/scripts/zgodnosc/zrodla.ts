// Rejestr ZWERYFIKOWANYCH źródeł zewnętrznych (regulaminy ZPN/PZPN pobrane z publicznych stron, bez logowania i bez
// obchodzenia blokad). Każdy wpis to wartości odczytane z dokumentu — sprawdz.ts porównuje je automatycznie z tym, co
// faktycznie liczy silnik gry. Niczego tu nie zgadujemy: brak dokumentu = brak wpisu (macierz pokaże wtedy tylko źródło
// zapisane w kodzie albo „bez źródła”).
//
// Jak dodać: znajdź dokument (najlepiej PDF regulaminu na stronie ZPN — media WordPress: /wp-json/wp/v2/media?search=regulamin),
// dopisz wpis z URL-em, paragrafem i wartościami w formacie jak niżej, uruchom `npx tsx scripts/zgodnosc/sprawdz.ts`.

export type Mechanizm =
  | "rejestr" | "mlodziezowiec" | "spozaUE" | "zmianyLiga" | "zmianyPuchar" | "pucharZpn" | "baraze" | "awanseSpadki"
  | "lancuch" | "symulacja" | "kalendarz" | "nazwyOficjalne" | "nagrody" | "licencjeTrenerskie" | "kartki" | "oknaTransferowe"
  | "licencjaKlubowa" | "asystentPrzepisow";

export type Szczebel = "IV" | "V" | "OKR" | "A" | "B" | "C";
/** Liczba zmian: liczba albo „P” (zmiany powrotne). */
export type Zm = number | "P";

interface Baza { url: string; dokument: string; paragraf: string; pobrano: string; uwagi?: string }
export type Weryfikacja = Baza & (
  | { mech: "zmianyLiga"; wartosci: Partial<Record<Szczebel, Zm>> }
  | { mech: "mlodziezowiec"; wartosci: Partial<Record<Szczebel, number>> }
  | { mech: "spozaUE"; wartosci: Partial<Record<Szczebel, number>> }
  | { mech: "licencjeTrenerskie"; wartosci: Partial<Record<Szczebel, "PRO" | "A" | "B" | "C">> }
  | { mech: "awanseSpadki"; granica: string; podokreg?: string; awans?: number; spadekMin?: number; baraz?: false | { format?: "mecz" | "dwumecz" | "turniej"; dogrywka?: boolean } }
  | { mech: "kartki"; liga: [number, number][]; puchar: [number, number][] }
  | { mech: "baraze"; dogrywka: boolean }
);

/** Klucz = klucz województwa (jak scripts/wojewodztwa/konfig) albo „PZPN” dla przepisów ogólnopolskich. */
export const WERYFIKACJE: Record<string, Weryfikacja[]> = {
  PZPN: [
    { mech: "kartki", url: "https://slzpn.pl/wp-content/uploads/2025/02/7374-REGULAMIN-DYSCYPLINARNY-PO-ZMIANACH-STYCZEN-2026-002.pdf",
      dokument: "Regulamin Dyscyplinarny PZPN (tekst jednolity po zmianach, styczeń 2026)", paragraf: "art. 58 § 1 (liga), art. 60 § 1 (puchar)", pobrano: "2026-12-02",
      liga: [[4, 1], [8, 1], [12, 2], [16, 2]], puchar: [[2, 1], [4, 2], [6, 2]],
      uwagi: "Art. 58 § 1 zd. 2: od IV ligi w dół o stosowaniu automatycznej dyskwalifikacji decyduje wojewódzki ZPN (np. DZPN § 2.1–2.2 i K-PZPN — te same progi 4/8/12)." },
  ],
  "kujawsko-pomorskie": [
    { mech: "zmianyLiga", url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-5.pdf", dokument: "Załącznik nr 5 do Regulaminu rozgrywek mistrzowskich K-PZPN 2026/2027", paragraf: "pkt 13", pobrano: "2026-12-02",
      wartosci: { IV: 5, OKR: 7, A: 7, B: 7 }, uwagi: "Zmiany w przerwie + maks. 3 inne przerwy w grze; 9 rezerwowych (pkt 9)." },
    { mech: "licencjeTrenerskie", url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-5.pdf", dokument: "Załącznik nr 5 do Regulaminu rozgrywek mistrzowskich K-PZPN 2026/2027", paragraf: "pkt 12", pobrano: "2026-12-02",
      wartosci: { IV: "A", OKR: "B", A: "C", B: "C" }, uwagi: "IV liga — UEFA A; klasa okręgowa — UEFA B; klasy A i B — Grassroots C (w grze odpowiada mu licencja C)." },
    { mech: "mlodziezowiec", url: "https://kpzpn.pl/wp-content/uploads/2026/06/Regulamin-Rozgrywek-26-27.pdf", dokument: "Regulamin rozgrywek mistrzowskich K-PZPN 2026/2027", paragraf: "§ 17 ust. 1–2", pobrano: "2026-12-02",
      wartosci: { IV: 1, OKR: 1, A: 0, B: 0 } },
    { mech: "spozaUE", url: "https://kpzpn.pl/wp-content/uploads/2026/06/Regulamin-Rozgrywek-26-27.pdf", dokument: "Regulamin rozgrywek mistrzowskich K-PZPN 2026/2027", paragraf: "§ 16 ust. 1, 7", pobrano: "2026-12-02",
      wartosci: { IV: 2, OKR: 2, A: 2, B: 2 }, uwagi: "Obywatele Ukrainy nie są liczeni." },
    { mech: "baraze", url: "https://kpzpn.pl/wp-content/uploads/2026/06/Regulamin-Rozgrywek-26-27.pdf", dokument: "Regulamin rozgrywek mistrzowskich K-PZPN 2026/2027", paragraf: "§ 31 (rozstrzyganie baraży)", pobrano: "2026-12-02",
      dogrywka: true, uwagi: "Jeden mecz i dwumecz: remis → dogrywka, potem karne." },
    { mech: "awanseSpadki", granica: "IV>OKR", awans: 2, baraz: false, url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-7.pdf", dokument: "Załącznik nr 7 K-PZPN 2026/2027 — zasady awansów i spadków", paragraf: "pkt 2–3", pobrano: "2026-12-02",
      uwagi: "Z IV ligi spada tyle drużyn, by IV liga liczyła 18 (spadek zależny od spadków z III ligi)." },
    { mech: "awanseSpadki", granica: "OKR>A", awans: 1, baraz: { format: "dwumecz", dogrywka: true }, url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-7.pdf", dokument: "Załącznik nr 7 K-PZPN 2026/2027", paragraf: "pkt 4", pobrano: "2026-12-02",
      uwagi: "Mistrzowie 4 grup A; wicemistrzowie: A I (Bydgoszcz)–A III (Toruń), A II (Bydgoszcz)–A IV (Włocławek)." },
    { mech: "awanseSpadki", granica: "A>B", podokreg: "Bydgoszcz", awans: 1, spadekMin: 1, baraz: false, url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-7.pdf", dokument: "Załącznik nr 7 K-PZPN 2026/2027", paragraf: "pkt 4–5", pobrano: "2026-12-02",
      uwagi: "Z klasy B awansują bezpośrednio mistrzowie grup; baraż wicemistrzów przewidziano tylko w Podokręgu Toruń (2 grupy). Z A spada co najmniej ostatni." },
    { mech: "awanseSpadki", granica: "A>B", podokreg: "Toruń", awans: 1, baraz: { format: "dwumecz" }, url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-7.pdf", dokument: "Załącznik nr 7 K-PZPN 2026/2027", paragraf: "pkt 5", pobrano: "2026-12-02" },
    { mech: "awanseSpadki", granica: "A>B", podokreg: "Włocławek", awans: 2, baraz: false, url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-7.pdf", dokument: "Załącznik nr 7 K-PZPN 2026/2027", paragraf: "pkt 5", pobrano: "2026-12-02" },
  ],
  "warminsko-mazurskie": [
    { mech: "zmianyLiga", url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf", dokument: "Regulaminy rozgrywek WMZPN 2026/2027 (zatwierdzone, lipiec 2026), załącznik — skrócone przepisy gry", paragraf: "pkt 13", pobrano: "2026-12-02",
      wartosci: { IV: 7, OKR: 9, A: 9, B: "P" }, uwagi: "IV liga — przerwa + maks. 4 inne przerwy; okręgowa i A — przerwa + maks. 5 innych przerw; B — zmiany powrotne." },
    { mech: "mlodziezowiec", url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf", dokument: "Regulaminy rozgrywek WMZPN 2026/2027", paragraf: "§ 36 ust. 1", pobrano: "2026-12-02",
      wartosci: { IV: 2, OKR: 2, A: 1, B: 0 } },
    { mech: "licencjeTrenerskie", url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf", dokument: "Regulaminy rozgrywek WMZPN 2026/2027 — skrócone przepisy gry", paragraf: "pkt 12", pobrano: "2026-12-02",
      wartosci: { IV: "B", OKR: "B", A: "C" } },
    { mech: "awanseSpadki", granica: "IV>OKR", awans: 1, baraz: { format: "dwumecz" }, url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf", dokument: "Regulaminy rozgrywek WMZPN 2026/2027, załącznik nr 7", paragraf: "pkt 2–3, 6", pobrano: "2026-12-02",
      uwagi: "Wicemistrzowie obu grup okręgówki grają dwumecz z dwiema najwyżej sklasyfikowanymi drużynami spadającymi z IV ligi (pary losowane; 1. mecz u drużyny IV ligi). IV liga 2027/28 — 16 drużyn." },
    { mech: "awanseSpadki", granica: "OKR>A", awans: 1, baraz: { format: "dwumecz" }, url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf", dokument: "Regulaminy rozgrywek WMZPN 2026/2027, załącznik nr 7", paragraf: "pkt 3–4, 7", pobrano: "2026-12-02",
      uwagi: "Wicemistrzowie 4 grup A vs po 2 najwyżej sklasyfikowanych spadkowiczów każdej grupy okręgówki (1. mecz u drużyny okręgówki)." },
    { mech: "awanseSpadki", granica: "A>B", awans: 2, baraz: false, url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf", dokument: "Regulaminy rozgrywek WMZPN 2026/2027, załącznik nr 7", paragraf: "pkt 5", pobrano: "2026-12-02",
      uwagi: "Mistrz i wicemistrz (grupy ≥ 8 drużyn); w grupach do 7 drużyn — tylko mistrz." },
  ],
  dolnoslaskie: [
    { mech: "zmianyLiga", url: "https://dzpn.pl/wp-content/uploads/2026/07/Ostateczna_Regulamin-rozgrywek-na-sezon-2026_2027_v1.3.pdf", dokument: "Regulamin rozgrywek DZPN 2026/2027 v1.3", paragraf: "§ 21 ust. 1", pobrano: "2026-12-02",
      wartosci: { IV: 9, OKR: 9, A: 9, B: 9 }, uwagi: "Maks. 6 zmian w II połowie; w IV lidze zmiany w II połowie w maks. 3 przerwach." },
    { mech: "mlodziezowiec", url: "https://dzpn.pl/wp-content/uploads/2026/07/Ostateczna_Regulamin-rozgrywek-na-sezon-2026_2027_v1.3.pdf", dokument: "Regulamin rozgrywek DZPN 2026/2027 v1.3", paragraf: "§ 12 ust. 2", pobrano: "2026-12-02",
      wartosci: { IV: 0, OKR: 0, A: 0, B: 0 }, uwagi: "Znosi się obowiązek gry młodzieżowców w 4. lidze i klasach niższych." },
    { mech: "spozaUE", url: "https://dzpn.pl/wp-content/uploads/2026/07/Ostateczna_Regulamin-rozgrywek-na-sezon-2026_2027_v1.3.pdf", dokument: "Regulamin rozgrywek DZPN 2026/2027 v1.3", paragraf: "§ 11 ust. 17", pobrano: "2026-12-02",
      wartosci: { IV: 2, OKR: 2, A: 2, B: 2 }, uwagi: "W tekście 2026/27 pozostało zdanie „W sezonie 2025/2026 … dwóch zawodników spoza UE” (Ukraińcy nie liczeni)." },
    { mech: "awanseSpadki", granica: "IV>OKR", awans: 1, spadekMin: 3, baraz: { format: "turniej", dogrywka: false }, url: "https://dzpn.pl/wp-content/uploads/2026/07/Ostateczna_Regulamin-rozgrywek-na-sezon-2026_2027_v1.3.pdf", dokument: "Regulamin rozgrywek DZPN 2026/2027 v1.3", paragraf: "§ 29 ust. 1 lit. d, ust. 2", pobrano: "2026-12-02",
      uwagi: "Bazowo spadają 14.–18., ale gdy wicemistrz awansuje do III ligi i z III ligi nikt nie spadnie — tylko 16.–18. (3 drużyny); przy 1 spadkowiczu z III ligi — 15.–18. Minimum obowiązkowe = 3." },
  ],
  lubuskie: [
    { mech: "zmianyLiga", url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-IV-ligi-i-nizsz.klas-rozgr.Sezon-2026-2027.pdf", dokument: "Regulamin rozgrywek IV ligi i niższych klas LZPN 2026/2027", paragraf: "§ 16 ust. 18", pobrano: "2026-12-02",
      wartosci: { IV: 6, OKR: 6, A: 6, B: "P" } },
    { mech: "awanseSpadki", granica: "IV>OKR", awans: 2, spadekMin: 3, baraz: false, url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-IV-ligi-i-nizsz.klas-rozgr.Sezon-2026-2027.pdf", dokument: "Regulamin rozgrywek LZPN 2026/2027", paragraf: "art. 17 § 20 ust. 1 pkt 2, ust. 2 pkt 1", pobrano: "2026-12-02" },
    { mech: "awanseSpadki", granica: "OKR>A", podokreg: "Zielona Góra", awans: 1, spadekMin: 2, url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-IV-ligi-i-nizsz.klas-rozgr.Sezon-2026-2027.pdf", dokument: "Regulamin rozgrywek LZPN 2026/2027", paragraf: "art. 17 § 20 ust. 1 pkt 3, ust. 2 pkt 2", pobrano: "2026-12-02",
      uwagi: "Mistrzowie grup A + 1 najlepszy wicemistrz (bilans) — wicemistrz nie jest modelowany jako mechanizm (tylko opis)." },
    { mech: "awanseSpadki", granica: "OKR>A", podokreg: "Gorzów", awans: 1, spadekMin: 1, url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-IV-ligi-i-nizsz.klas-rozgr.Sezon-2026-2027.pdf", dokument: "Regulamin rozgrywek LZPN 2026/2027", paragraf: "art. 17 § 20 ust. 1 pkt 4, ust. 2 pkt 3", pobrano: "2026-12-02" },
  ],
  slaskie: [
    { mech: "mlodziezowiec", url: "https://slzpn.pl/wp-content/uploads/2026/07/Regulamin-rozgrywek-IV-ligi-w-sezonie-2026_27.pdf", dokument: "Regulamin rozgrywek IV ligi Śl. ZPN 2026/2027 (uchw. 42/26/Z z 7.07.2026; skan — odczyt OCR)", paragraf: "przepis o zawodnikach młodzieżowych", pobrano: "2026-12-02",
      wartosci: { IV: 2 }, uwagi: "Co najmniej 2 młodzieżowców przez cały mecz; wyłącznie obywatele polscy; jeden może być z rocznika 2005, drugi 2006 lub młodszy (rocznik 2005 nie jest modelowany)." },
    { mech: "spozaUE", url: "https://slzpn.pl/wp-content/uploads/2026/07/Regulamin-rozgrywek-IV-ligi-w-sezonie-2026_27.pdf", dokument: "Regulamin rozgrywek IV ligi Śl. ZPN 2026/2027 (skan — OCR)", paragraf: "przepis o cudzoziemcach", pobrano: "2026-12-02",
      wartosci: { IV: 2 } },
    { mech: "licencjeTrenerskie", url: "https://slzpn.pl/wp-content/uploads/2026/07/Regulamin-rozgrywek-IV-ligi-w-sezonie-2026_27.pdf", dokument: "Regulamin rozgrywek IV ligi Śl. ZPN 2026/2027 (skan — OCR)", paragraf: "pkt 8 (trenerzy)", pobrano: "2026-12-02",
      wartosci: { IV: "B" } },
  ],
  opolskie: [
    { mech: "zmianyLiga", url: "https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714", dokument: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027)", paragraf: "§ 22 ust. 1–3", pobrano: "2026-12-03",
      wartosci: { IV: 6, OKR: 6, A: 7, B: "P" }, uwagi: "4 liga i okręgowa — 6 wymian, klasa A — 7, klasa B — zmiany powrotne bez ograniczeń; w barażach tyle, ile w lidze (§ 57 ust. 4)." },
    { mech: "baraze", url: "https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714", dokument: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027)", paragraf: "§ 58 ust. 3", pobrano: "2026-12-03",
      dogrywka: true, uwagi: "Dwumecz: punkty, potem różnica bramek w obu meczach, potem dogrywka 2×15 min i rzuty karne." },
    { mech: "awanseSpadki", granica: "IV>OKR", awans: 2, spadekMin: 2, baraz: false, url: "https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714", dokument: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027)", paragraf: "§ 21 ust. 1–4", pobrano: "2026-12-03",
      uwagi: "4 liga: 16 zespołów (regulaminowo); spadają 15.–16., gdy wicemistrz awansuje przez baraże do 3 ligi, w przeciwnym razie 14.–16., plus spadki zależne. Mistrzowie i wicemistrzowie obu grup okręgówki awansują." },
    { mech: "awanseSpadki", granica: "OKR>A", awans: 2, spadekMin: 3, baraz: false, url: "https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714", dokument: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027)", paragraf: "§ 21 ust. 3, 5–8, 10", pobrano: "2026-12-03",
      uwagi: "Okręgówka 2×16: spadają 14.–16. + przegrany dwumeczu 13. drużyn obu grup; baraż tylko przy nieparzystej liczbie spadkowiczów (ust. 8); przy większej liczbie spadków spadają obie 13. drużyny, a dwumecz grają 12. (ust. 6). Komunikat WG OZPN 21.05.2025: losowanie par 13. drużyn (mecz i rewanż), rozegrane: Silesius Kotórz Mały–Pogoń Prudnik 0:4, 6:1." },
    { mech: "awanseSpadki", granica: "A>B", awans: 1, spadekMin: 3, baraz: false, url: "https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714", dokument: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027)", paragraf: "§ 21 ust. 9–14", pobrano: "2026-12-03",
      uwagi: "Klasa A 4×16: spadają 14.–16. + jedna 13. drużyna z najmniejszą liczbą punktów (przy 14 grupach klasy B); z B awansują mistrzowie grup." },
  ],
  swietokrzyskie: [
    { mech: "zmianyLiga", url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/2027 (strona „Do pobrania” ŚZPN, PDF z 07.2026)", paragraf: "§ 13 ust. 16 lit. a", pobrano: "2026-12-03",
      wartosci: { IV: 7, OKR: 7, A: 7, B: 7 }, uwagi: "IV liga, klasa okręgowa, A i B: 7 wymian (w przerwie + maks. 5 przerw w grze)." },
    { mech: "mlodziezowiec", url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/2027 (strona „Do pobrania” ŚZPN, PDF z 07.2026)", paragraf: "§ 8 ust. 1–2", pobrano: "2026-12-03",
      wartosci: { IV: 2, OKR: 2, A: 1, B: 0 }, uwagi: "Młodzieżowiec: obywatel polski, rocznik 2006 i młodsi." },
    { mech: "spozaUE", url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/2027 (strona „Do pobrania” ŚZPN, PDF z 07.2026)", paragraf: "§ 7 ust. 3", pobrano: "2026-12-03",
      wartosci: { IV: 1, OKR: 1, A: 1, B: 1 }, uwagi: "Na boisku 1 cudzoziemiec spoza UE; nie dotyczy obywateli Ukrainy." },
    { mech: "awanseSpadki", granica: "IV>OKR", awans: 1, spadekMin: 3, baraz: { format: "turniej" }, url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/2027 (strona „Do pobrania” ŚZPN, PDF z 07.2026)", paragraf: "§ 20 ust. 1b, 2a", pobrano: "2026-12-03",
      uwagi: "Mistrz okręgówki awansuje; miejsca 2.–5. grają dwuetapowe baraże o 1 miejsce (uchwała 76/VII/2026). Z IV ligi spadają 16.–18.; po sezonie IV liga liczy 16." },
    { mech: "awanseSpadki", granica: "OKR>A", awans: 1, spadekMin: 4, url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/2027 (strona „Do pobrania” ŚZPN, PDF z 07.2026)", paragraf: "§ 20 ust. 1c, 2b", pobrano: "2026-12-03",
      uwagi: "Mistrzowie 3 grup klasy A awansują, wicemistrzowie grają baraże (zasady — osobna uchwała Zarządu ŚZPN, nieopublikowana w regulaminie). Z okręgówki spadają 13.–16." },
    { mech: "awanseSpadki", granica: "A>B", awans: 2, spadekMin: 1, baraz: false, url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/2027 (strona „Do pobrania” ŚZPN, PDF z 07.2026)", paragraf: "§ 20 ust. 1d, 2c–2f", pobrano: "2026-12-03",
      uwagi: "Z klasy B awansują 1. i 2. każdej grupy; z A gr. I spada 12., z gr. II i III 12. i 13. (A: 3 grupy po 12 po sezonie); z B brak spadków." },
  ],
  malopolskie: [
    { mech: "zmianyLiga", url: "https://malopolskizpn.pl/wp-content/uploads/2026/07/Regulamin_4-liga_2026-27_280726.pdf", dokument: "Regulamin rozgrywek IV ligi i niższych klas MZPN 2026/2027 (zatw. 27.07.2026; bezpośredni PDF, link ze strony Podokręgu Limanowa)", paragraf: "§ 14 ust. 8 i 10", pobrano: "2026-12-03",
      wartosci: { IV: 7, OKR: 7, A: 7, B: 7 }, uwagi: "7 wymian w IV lidze, V lidze, okręgówce i niższych klasach; w klasie B zmiany powrotne tylko na podstawie aneksu podokręgu." },
    { mech: "mlodziezowiec", url: "https://malopolskizpn.pl/wp-content/uploads/2026/07/Regulamin_4-liga_2026-27_280726.pdf", dokument: "Regulamin rozgrywek IV ligi i niższych klas MZPN 2026/2027 (zatw. 27.07.2026; bezpośredni PDF, link ze strony Podokręgu Limanowa)", paragraf: "§ 9 ust. 1–2", pobrano: "2026-12-03",
      wartosci: { IV: 1, OKR: 0, A: 0, B: 0 }, uwagi: "Tylko IV liga (obywatel polski lub szkolony w PZPN, rocznik 2006+); w niższych klasach (także V liga) brak obowiązku." },
    { mech: "spozaUE", url: "https://malopolskizpn.pl/wp-content/uploads/2026/07/Regulamin_4-liga_2026-27_280726.pdf", dokument: "Regulamin rozgrywek IV ligi i niższych klas MZPN 2026/2027 (zatw. 27.07.2026; bezpośredni PDF, link ze strony Podokręgu Limanowa)", paragraf: "§ 7 ust. 2", pobrano: "2026-12-03",
      wartosci: { IV: 3, OKR: 3, A: 99, B: 99 }, uwagi: "Maks. 3 w IV, V lidze i okręgówce; w pozostałych dowolnie (Ukraińcy nie liczeni)." },
    { mech: "awanseSpadki", granica: "V>OKR", awans: 1, baraz: { format: "turniej", dogrywka: false }, url: "https://malopolskizpn.pl/wp-content/uploads/2026/06/2026_06_11-Komunikat-Wydzial-Gier-nr-22-2025-2026-Malopolska.pdf", dokument: "Komunikat WG MZPN nr 22/2025-26 (cytuje § 21 ust. 1.4 regulaminu 2025/26)", paragraf: "pkt II", pobrano: "2026-12-02",
      uwagi: "Źródło dotyczy sezonu 2025/26 (regulaminu 2026/27 MZPN nie udało się pobrać — strona za wyzwaniem Cloudflare). 4 wicemistrzów regionu: półfinały 1–4, 2–3 i finał, remis → od razu karne." },
  ],
  wielkopolskie: [
    { mech: "licencjeTrenerskie", url: "https://wielkopolskizpn.pl/files/document/491/regulamin-rozgrywek-seniorow-iv-ligi-klas-nizszych-oraz-klas-mlodziezowych-na-sezon-20262027-2934.pdf", dokument: "Regulamin rozgrywek seniorów IV ligi, klas niższych oraz klas młodzieżowych WZPN 2026/2027 (uchw. VIII/93/2026)", paragraf: "§ 14 ust. 1", pobrano: "2026-12-03",
      wartosci: { IV: "B", OKR: "B", A: "C", B: "C" }, uwagi: "IV liga, Piąta liga (V: UEFA B — w licencje.ts), okręgowa — UEFA B; klasa A — Grassroots C / UEFA C; klasa B — UEFA C lub Animator Piłki Nożnej PZPN (w grze licencja C)." },
    { mech: "zmianyLiga", url: "https://wielkopolskizpn.pl/files/document/491/regulamin-rozgrywek-seniorow-iv-ligi-klas-nizszych-oraz-klas-mlodziezowych-na-sezon-20262027-2934.pdf", dokument: "Regulamin rozgrywek seniorów IV ligi, klas niższych oraz klas młodzieżowych WZPN 2026/2027 (uchw. VIII/93/2026)", paragraf: "§ 28 ust. 8", pobrano: "2026-12-03",
      wartosci: { IV: 9, V: 9, OKR: 9, A: 9, B: 9 }, uwagi: "Klasa C „Oldbojów” — zmiany powrotne." },
    { mech: "mlodziezowiec", url: "https://wielkopolskizpn.pl/files/document/491/regulamin-rozgrywek-seniorow-iv-ligi-klas-nizszych-oraz-klas-mlodziezowych-na-sezon-20262027-2934.pdf", dokument: "Regulamin rozgrywek seniorów IV ligi, klas niższych oraz klas młodzieżowych WZPN 2026/2027 (uchw. VIII/93/2026)", paragraf: "§ 10 ust. 1–2", pobrano: "2026-12-03",
      wartosci: { IV: 1, V: 1, OKR: 0, A: 0, B: 0 }, uwagi: "Obywatel polski lub szkolony w klubie PZPN, rocznik 2006 i młodsi; przez cały mecz." },
  ],
  lubelskie: [
    { mech: "licencjeTrenerskie", url: "https://lzpn.pl/wp-content/uploads/2026/08/REGULAMIN-SENIORSKICH-ROZGRYWEK-MISTRZOWSKICH-LZPN-W-S.-2026-27-2.pdf", dokument: "Regulamin seniorskich rozgrywek mistrzowskich LZPN 2026/2027 — załącznik (skrócone przepisy gry)", paragraf: "pkt 12", pobrano: "2026-12-03",
      wartosci: { IV: "A", OKR: "B", A: "C", B: "C" }, uwagi: "Klasa B — także uprawnienia animatora (w grze licencja C)." },
    { mech: "zmianyLiga", url: "https://lzpn.pl/wp-content/uploads/2026/08/REGULAMIN-SENIORSKICH-ROZGRYWEK-MISTRZOWSKICH-LZPN-W-S.-2026-27-2.pdf", dokument: "Regulamin seniorskich rozgrywek mistrzowskich LZPN 2026/2027 — załącznik (skrócone przepisy gry)", paragraf: "pkt 13", pobrano: "2026-12-03",
      wartosci: { IV: 7, OKR: 7, A: 7, B: 9 } },
  ],
};

/** Poprawki: co zmieniono w grze (tylko 10 „ręcznych” województw, tylko z potwierdzonym źródłem) albo co zostaje do zrobienia. */
export interface Poprawka { woj: string; mech: Mechanizm; plik: string; opis: string; zrodlo: string; stan: "wprowadzona" | "do zrobienia" | "dla generatora" }
export const POPRAWKI: Poprawka[] = [
  { woj: "warmińsko-mazurskie", mech: "zmianyLiga", plik: "src/engine/zmiany.ts (TAB.WM)", stan: "wprowadzona",
    opis: "Mecze symulowane liczyły 7 zmian w okręgówce i klasie A (regulamin 2025/26), a mecz na żywo (zpn.ts) — 9. Ujednolicono do 9 (IV liga 7, B powrotne).",
    zrodlo: "Regulaminy rozgrywek WMZPN 2026/27 (lipiec 2026), skrócone przepisy gry pkt 13" },
  { woj: "kujawsko-pomorskie", mech: "licencjeTrenerskie", plik: "src/engine/licencje.ts", stan: "wprowadzona",
    opis: "K-PZPN wymaga w IV lidze licencji UEFA A (gra: UEFA B). Dodano wymagania licencyjne według ZPN (tylko potwierdzone: K-PZPN, WMZPN); pozostałe — dotychczasowe wartości ogólne.",
    zrodlo: "Załącznik nr 5 K-PZPN 2026/27, pkt 12" },
  { woj: "kujawsko-pomorskie", mech: "awanseSpadki", plik: "src/engine/regulyZpn.ts (KP:A>B)", stan: "wprowadzona",
    opis: "Podokręg Bydgoszcz: z klasy B awansują tylko mistrzowie grup (gra dawała wicemistrzom dwumecz barażowy, przewidziany wyłącznie w Podokręgu Toruń).",
    zrodlo: "Załącznik nr 7 K-PZPN 2026/27, pkt 5" },
  { woj: "dolnośląskie", mech: "awanseSpadki", plik: "src/engine/regulyZpn.ts (DOL:IV>OKR)", stan: "wprowadzona",
    opis: "Obowiązkowe minimum spadków z IV ligi to 3 (nie 5): przy awansie wicemistrza do III ligi i braku spadkowiczów z III ligi utrzymują się 14. i 15. Wcześniej gra przy „pustym” roku dopychała dodatkowe awanse z okręgówek zamiast utrzymywać 14./15. drużynę.",
    zrodlo: "Regulamin rozgrywek DZPN 2026/27 v1.3, § 29 ust. 1 lit. d" },
  { woj: "warmińsko-mazurskie", mech: "symulacja", plik: "src/engine/sezon.ts (nowySezonWlasciwy — ileSpada)", stan: "wprowadzona",
    opis: "Baraż z drużyną ligi wyższej („pierwszySpadkowy”): gdy spadkowicz obronił się w barażu, silnik zdejmował go ze spadających, ale nie liczył zajętego miejsca barażowego — IV liga i okręgówka W-M rosły o 1 drużynę na sezon (16→17→18→19 w symulacji). Miejsce barażowe liczone teraz jak przybysz; liczebność stała (16).",
    zrodlo: "Regulaminy rozgrywek WMZPN 2026/27, zał. 7 pkt 2–3 i 6–7 (IV liga i grupy okręgówki po 16 drużyn)" },
  { woj: "małopolskie", mech: "zmianyLiga", plik: "src/engine/zmiany.ts (TAB.MZPN)", stan: "wprowadzona",
    opis: "Mecz symulowany i asystent liczyły IV ligę 5 i klasę B jako zmiany powrotne (MZPN 2025/26); regulamin 2026/27: 7 na wszystkich szczeblach, powrotne w klasie B tylko aneksem podokręgu. Ujednolicono z meczem na żywo (zpn.ts: 7).",
    zrodlo: "Regulamin rozgrywek IV ligi i niższych klas MZPN 2026/2027 (zatw. 27.07.2026; bezpośredni PDF, link ze strony Podokręgu Limanowa), § 14 ust. 8 i 10 — https://malopolskizpn.pl/wp-content/uploads/2026/07/Regulamin_4-liga_2026-27_280726.pdf" },
  { woj: "opolskie", mech: "zmianyLiga", plik: "src/engine/zmiany.ts (TAB.OPO) ↔ src/engine/zpn.ts (OPO.zmiany)", stan: "wprowadzona",
    opis: "zmiany.ts miał „przyjęte” 5/7/7/7, zpn.ts 6/6/7/P. Tekst regulaminu OZPN 2026/27 przeczytany 03.12.2026 (§ 22 ust. 1–3): 4 liga i okręgowa 6, klasa A 7, klasa B zmiany powrotne — zmiany.ts ujednolicony z zpn.ts.",
    zrodlo: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027), § 22 — https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714" },
  { woj: "śląskie", mech: "mlodziezowiec", plik: "src/engine/zpn.ts (SLA.mlodziezowiecPolak)", stan: "wprowadzona",
    opis: "Śl. ZPN: młodzieżowcem w IV lidze może być wyłącznie obywatel polski — dodano mlodziezowiecPolak (wcześniej liczono też cudzoziemców). Rocznik 2005 dla jednego z dwóch młodzieżowców — niemodelowany.",
    zrodlo: "Regulamin rozgrywek IV ligi Śl. ZPN 2026/27, uchw. 42/26/Z (skan, OCR)" },
  { woj: "śląskie / mazowieckie / wielkopolskie", mech: "mlodziezowiec", plik: "src/engine/zpn.ts (mlodziezowcy.V, jestVLiga), src/engine/swiat.ts (wymogMlodziezowca)", stan: "wprowadzona",
    opis: "V liga ma własny wymóg młodzieżowca (pole mlodziezowcy.V) zamiast liczyć się jak okręgówka. Mazowiecki ZPN V=1 i Wielkopolski ZPN (Piąta liga) V=1 — z konfiguracji generatora ze źródłami (RR MZPN Warszawa 2026/27 § 8; RR WZPN 2026/27 § 10). Brak pola = dotychczasowe zachowanie.",
    zrodlo: "RR Mazowieckiego ZPN 2026/27 § 8; RR WZPN 2026/27 (uchw. VIII/93/2026) § 10" },
  { woj: "śląskie", mech: "mlodziezowiec", plik: "src/engine/zpn.ts (SLA.mlodziezowcy.V = 0)", stan: "do zrobienia",
    opis: "Śl. ZPN V liga: V = 0 TYMCZASOWO, BEZ ŹRÓDŁA (dotychczasowa wartość). Komentarz w zpn.ts mówi o 1 młodzieżowcu (uchw. 43/26/Z), ale regulamin V ligi to skan, którego nie udało się odczytać OCR (przeciążona maszyna) — do zmiany po weryfikacji.",
    zrodlo: "https://slzpn.pl/wp-content/uploads/2026/07/Regulamin-rozgrywek-V-ligi-w-sezonie-2026_27.pdf (skan, nieodczytany)" },
  { woj: "wszystkie", mech: "symulacja", plik: "src/engine/sezon.ts (nowySezonWlasciwy: bilansSurowy, uzupełnianie lig)", stan: "wprowadzona",
    opis: "Przyczyna utraty drużyny w ligach o stałej liczebności (okręgówka Kraków I, V liga Gdańsk I, okręgówka Podlaskie): bilans spadków był obcinany do zera, więc gdy z ligi awansowało wyżej więcej drużyn, niż przybyło z dołu, a regulamin wymuszał minimum spadków, dodatkowych awansów z ligi niżej było o 1 za mało; końcowe uzupełnianie tolerowało brak 1 drużyny (próg „typowa − 1” także dla IV/V ligi i okręgówek). Teraz dodatkowi awansujący liczeni z bilansu bez obcięcia, a ligi o stałej liczebności uzupełniane do pełnego składu (klasy A/B/C — bez zmian, ±1).",
    zrodlo: "K-PZPN zał. 7 2026/27 pkt 2–5; WMZPN zał. 7 pkt 8; LZPN 2026/27 § 21 („spada tyle, aby liga liczyła N”; miejsce uzupełnia kolejna drużyna ligi niżej)" },
  { woj: "wszystkie", mech: "symulacja", plik: "src/engine/sezon.ts, src/engine/generatorEpoki/ligi.ts (generatorAwansowSpadkow/liczebnosc.ts — LICZEBNOSC_STALA)", stan: "wprowadzona",
    opis: "Liczebność KAŻDEJ grupy stała wg regulaminu 2026/27 (rozmiar z danych): klasy A/B/C nie „pływają” już losowo o ±1–2 drużyny co sezon, a decyzje epoki o powiększaniu grup (10 → 12 → 14) są wyłączone; luki uzupełnia kolejna drużyna ligi niżej / nowe zgłoszenia, nadmiar w najniższej klasie przechodzi do innej grupy podokręgu.",
    zrodlo: "PZPN XII/183 § 1–3; regulaminy ZPN 2026/27 („spada tyle drużyn, aby liga liczyła N”; liczbę grup i drużyn ustala wydział gier na sezon)" },
  { woj: "lubelskie / warmińsko-mazurskie", mech: "symulacja", plik: "src/engine/sezon.ts (baraż z drużyną ligi wyższej — wymuszony spadek)", stan: "wprowadzona",
    opis: "Gdy rywal z ligi wyższej w barażu („przedostatni”/„pierwszySpadkowy”/miejsca) wycofał się albo awansował, silnik dopisywał go do spadkowiczów zamiast realnej drużyny — okręgówka Biała Podlaska rosła 16 → 17. Teraz jego miejsce w barażu zajmuje najniżej sklasyfikowana drużyna nad strefą spadku.",
    zrodlo: "LZPN zał. 7 2026/27 (Biała Podlaska: 3. drużyna klasy A vs 15. okręgówki); XII/183 § 1 ust. 2" },
  { woj: "wszystkie", mech: "symulacja", plik: "src/engine/sezon.ts (uzupelnijLige, awanseZRodzenstwa, najniższa klasa)", stan: "wprowadzona",
    opis: "Rezerwy w jednej klasie z pierwszym zespołem w najniższej klasie ścieżki (np. Borowiak II Czersk, Poznań FC II, Czarni II Lubanowo): rezerwy schodzą klasę niżej (poza symulację), uzupełnianie lig nie wprowadza rezerw do klasy pierwszego zespołu; klub wycofany z rozgrywek nie wraca przez uzupełnianie przed terminem reaktywacji.",
    zrodlo: "PZPN IX/140 § 2 ust. 7–8, § 19" },
  { woj: "wszystkie", mech: "licencjaKlubowa", plik: "src/engine/licencjaKlubu.ts (proceduraLicencyjna), src/engine/sezon.ts (R101)", stan: "wprowadzona",
    opis: "Licencja na 3. Ligę jest warunkiem awansu z IV ligi (klub gracza: stadion min. 500 miejsc albo stadion zastępczy) — wcześniej sprawdzano tylko awans do Ekstraklasy, 1. i 2. Ligi.",
    zrodlo: "System licencyjny PZPN 2026/27 (uchwała 1/5 z 30.01.2026), pkt 3.6 — proces nadzwyczajny dla klubów IV ligi awansujących do III ligi" },
  { woj: "wszystkie", mech: "symulacja", plik: "src/engine/sezon.ts (nowySezonWlasciwy — bilans spadków, LICZEBNOSC_STALA)", stan: "wprowadzona",
    opis: "Kaskada spadków zależnych w jednej grupie ścieżki (np. Klasa A Warszawa II: spadek z 6.–9. miejsca przy 14 drużynach — testy gry): spadkowicze z ligi wyżej ponad regulaminowe minimum + 2 trafiają do grup równoległych tej klasy (podział na grupy przez ZPN), zamiast spychać drużyny z górnej połowy tabeli.",
    zrodlo: "regulaminy ZPN 2026/27 — spadki zależne i podział na grupy wg kryterium terytorialnego (np. MZPN, LZPN § 21)" },
  { woj: "opolskie", mech: "baraze", plik: "src/engine/regulyZpn.ts (OPO:OKR>A, barazUtrzymania), src/engine/sezon.ts (nowySezonWlasciwy, strefyTabeli), generatorAwansowSpadkow", stan: "wprowadzona",
    opis: "13. drużyny obu grup klasy okręgowej grają dwumecz o utrzymanie (dogrywka i karne) tylko, gdy łączna liczba spadkowiczów z okręgówek jest nieparzysta (spadli z IV ligi + 8 awansujących z klasy A − 4 awansujących do IV ligi); przegrany spada — wcześniej opisany w tekście, nierozgrywany.",
    zrodlo: "Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027), § 21 ust. 5–8 i § 58 ust. 3 (tekst przeczytany 03.12.2026) — https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714; komunikat WG OZPN z 21.05.2025 (losowanie par 13. drużyn)" },
];
