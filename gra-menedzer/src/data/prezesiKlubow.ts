// Prawdziwi prezesi klubów Ekstraklasy, I i II ligi 2026/27 (sesja 7, sprawdzenie 24.12.2026 po południu).
// ŹRÓDŁA WYŁĄCZNIE OFICJALNE: strona klubu (zakładka „władze”, „zarząd”, „klub”, „kontakt”, BIP spółki) albo komunikat klubu.
// NIE: agregatory KRS, Wikipedia, media, Facebook. Brak oficjalnego potwierdzenia = wpis w LUKI_PREZESOW (nic zmyślonego).
//
// Plik NIE jest podpięty do silnika (sesja 7: podpięcie dotyka unikalności osób i parytetu, sekcje 17/86 — inny właściciel).
// Do czasu podpięcia prezes każdego klubu jest generowany: osobaZKlucza(`prezes:${klubId}`) (generatorRozmow/osobowosc.ts),
// przejmowany przez ludzi świata (ludzieSwiata/index.ts: przejete → nowaOsoba) i życie klubu (generatorZyciaKlubu/ludzie.ts: osobaZRozmow).
//
// Pola:
//  • funkcja — dokładnie tak, jak podaje źródło (prezes zarządu spółki albo prezes stowarzyszenia / klubu);
//  • zrodlo — adres strony klubu albo komunikatu; data — data komunikatu (RRRR-MM-DD), a gdy strona jest bez daty — data sprawdzenia;
//  • potwierdzenie — "strona": strona pobrana i przeczytana 24.12.2026; "indeks": strona klubu nie odpowiedziała wprost (403/503,
//    strona ładowana skryptem albo ekran weryfikacji), treść potwierdzona tylko opisem tej samej strony klubu w indeksie wyszukiwarki
//    (słabsze — tak jak Znicz/Świt w pkt 7 planu); bez obchodzenia blokad;
//  • plec — tylko gdy źródło podaje formę rodzajową (np. „Pani Prezes”); wiek — źródła go nie podają (brak pola);
//  • inni — drugi prezes przy zarządzie dwuprezesowym (Lech) albo osoba kierująca na co dzień (Legia).
// Drużyny rezerw (Legia II, Śląsk II) — ta sama spółka co pierwsza drużyna: pole `rezerwyKlubu`.

export interface PrezesKlubu {
  imie: string;
  nazwisko: string;
  funkcja: string;
  zrodlo: string;
  data: string;
  potwierdzenie: "strona" | "indeks";
  plec?: "M" | "K";
  inni?: { imie: string; nazwisko: string; funkcja: string }[];
  rezerwyKlubu?: string;
  uwaga?: string;
}

/** Stan sprawdzenia. */
export const PREZESI_STAN = "2026-12-24";

export const PREZESI_KLUBOW: Record<string, PrezesKlubu> = {
  // === PKO BP EKSTRAKLASA 2026/27 ===
  "Lech Poznań": { imie: "Piotr", nazwisko: "Rutkowski", funkcja: "Prezes Zarządu (KKS Lech Poznań S.A.; pion sportowy)", zrodlo: "https://www.lechpoznan.pl/ludzie,16.html", data: "2026-12-24", potwierdzenie: "strona",
    inni: [{ imie: "Karol", nazwisko: "Klimczak", funkcja: "Prezes Zarządu (prowadzenie klubu, finanse, marketing)" }], uwaga: "zarząd z dwoma prezesami — strona klubu wymienia obu jako Prezes Zarządu" },
  "Legia Warszawa": { imie: "Dariusz", nazwisko: "Mioduski", funkcja: "Prezes Zarządu Klubu (właściciel większościowy)", zrodlo: "https://legia.com/en/articles/michael-gorzynski-nowym-wspolwlascicielem-legii-warszawa", data: "2026-09-21", potwierdzenie: "strona",
    inni: [{ imie: "Marcin", nazwisko: "Herra", funkcja: "kieruje bieżącą działalnością klubu (komunikat 19.12.2025: całościowe zarządzanie klubem od 1.01.2026)" }] },
  "Górnik Zabrze": { imie: "Michał", nazwisko: "Siara", funkcja: "Prezes Zarządu (Górnik Zabrze S.A.)", zrodlo: "https://www.gornikzabrze.pl/klub/zarzad", data: "2026-12-24", potwierdzenie: "strona" },
  "Jagiellonia Białystok": { imie: "Ziemowit", nazwisko: "Deptuła", funkcja: "prezes (Prezes Zarządu Jagiellonia Białystok SSA od 1.01.2025)", zrodlo: "https://jagiellonia.pl/aktualnosci/celiakia-jagiellonii-niestraszna-1765389337897/", data: "2025-12-10", potwierdzenie: "strona",
    uwaga: "powołanie: https://jagiellonia.pl/aktualnosci/komunikat-jagiellonii-biaystok-ws-prezesa-zarzadu-1729768973295/ (23.10.2024); nowszego komunikatu o zmianie brak" },
  "Raków Częstochowa": { imie: "Wojciech", nazwisko: "Cygan", funkcja: "Prezes Zarządu (RKS Raków Częstochowa S.A.)", zrodlo: "https://rakow.com/aktualnosci/wojciech-cygan-czlonkiem-rady-nadzorczej-ekstraklasy-sa-16319", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "rakow.com — 403; komunikat o wyborze do RN Ekstraklasy na sezon 2026/27" },
  "GKS Katowice": { imie: "Sławomir", nazwisko: "Witek", funkcja: "Prezes Zarządu (GKS GieKSa Katowice S.A.)", zrodlo: "https://www.gkskatowice.eu/ludzie-gieksy", data: "2026-12-24", potwierdzenie: "strona" },
  "Zagłębie Lubin": { imie: "Jacek", nazwisko: "Bednarz", funkcja: "Prezes Zarządu Zagłębia Lubin S.A.", zrodlo: "https://www.zaglebie.com/Klub", data: "2026-12-24", potwierdzenie: "strona" },
  "Wisła Płock": { imie: "Maciej", nazwisko: "Wiącek", funkcja: "Prezes Zarządu Wisły Płock S.A. (uchwała RN z 7.10.2026)", zrodlo: "https://wisla-plock.pl/aktualnosci/komunikat-wisly-plock-ws-zarzadu/", data: "2026-10-08", potwierdzenie: "strona" },
  "Pogoń Szczecin": { imie: "Alex", nazwisko: "Haditaghi", funkcja: "Prezes Zarządu (President, Chairman; Pogoń Szczecin S.A.)", zrodlo: "https://pogonszczecin.pl/struktura", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "pogonszczecin.pl — 403" },
  "Radomiak Radom": { imie: "Sławomir", nazwisko: "Stempniewski", funkcja: "Prezes Zarządu Radomiak S.A.", zrodlo: "https://radomiak.pl/kategoria-362-o_klubie.html", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "radomiak.pl — 503; strona „O klubie” bez daty, nowszego komunikatu o zarządzie nie znaleziono — do potwierdzenia" },
  "Korona Kielce": { imie: "Leszek", nazwisko: "Czarny", funkcja: "Prezes Zarządu (Korona S.A.)", zrodlo: "https://www.korona-kielce.pl/zarz%C4%85d", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "korona-kielce.pl — 403" },
  "Motor Lublin": { imie: "Zbigniew", nazwisko: "Jakubas", funkcja: "Prezes (Właściciel i Prezes Motoru Lublin; Motor Lublin S.A.)", zrodlo: "https://www.motorlublin.eu/en/w/komunikat-wlasciciela-i-prezesa-motoru-lublin", data: "2026-11-18", potwierdzenie: "indeks",
    uwaga: "motorlublin.eu — 403" },
  "Cracovia": { imie: "Murat", nazwisko: "Çolak", funkcja: "Prezes Zarządu (MKS Cracovia SSA; powołanie przez RN)", zrodlo: "https://cracovia.pl/posts/murat-colak-prezesem-cracovii/6171", data: "2026-07-15", potwierdzenie: "strona" },
  "Widzew Łódź": { imie: "Robert", nazwisko: "Dobrzycki", funkcja: "Chairman of the Board / prezes (właściciel; p.o. od 3.06.2026 po odwołaniu M. Rydza)", zrodlo: "https://www.widzew.com/en/w/changes-in-the-widzew-lodz-board", data: "2026-06-03", potwierdzenie: "indeks",
    uwaga: "widzew.com — 403; polska strona „Struktura” nieaktualna (M. Rydz)" },
  "Piast Gliwice": { imie: "Mariusz", nazwisko: "Siewierski", funkcja: "Prezes Zarządu Gliwickiego Klubu Sportowego „Piast” SA", zrodlo: "https://m.piast-gliwice.eu/aktualnosci/newsy/mariusz-siewierski-objal-funkcje-prezesa-zarzadu", data: "2026-07-31", potwierdzenie: "strona",
    uwaga: "strona podaje „31 lip” bez roku; poprzednik Ł. Lewiński do 20.07.2026" },
  "Wisła Kraków": { imie: "Jarosław", nazwisko: "Królewski", funkcja: "Prezes Zarządu TS Wisła Kraków S.A. (właściciel większościowy)", zrodlo: "https://wislakrakow.com/en/club/leadership", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "strona ładowana skryptem — treść tylko w indeksie" },
  "Śląsk Wrocław": { imie: "Przemysław", nazwisko: "Nowicki", funkcja: "delegowany przez Radę Nadzorczą do pełnienia funkcji Prezesa Zarządu WKS Śląsk Wrocław SA (od 21.12.2026)", zrodlo: "https://www.slaskwroclaw.pl/w/zmiana-w-zarz%C4%85dzie-%C5%9Bl%C4%85ska-wroc%C5%82aw-1", data: "2026-12-21", potwierdzenie: "indeks",
    uwaga: "slaskwroclaw.pl — 403; poprzednik R. Jezierski przestał pełnić funkcję 21.12.2026" },
  "Wieczysta Kraków": { imie: "Andrzej", nazwisko: "Turecki", funkcja: "Prezes Zarządu Wieczysta Kraków S.A.", zrodlo: "https://kswieczysta.com/wieczysta-krakow-s-a-rozpoczyna-dzialalnosc", data: "2026-12-24", potwierdzenie: "strona",
    uwaga: "komunikat bez daty (start spółki, 2026); wiceprezesi: S. Peszko, Ł. Ścigalski" },

  // === BETCLIC 1. LIGA 2026/27 ===
  "Lechia Gdańsk": { imie: "Paolo", nazwisko: "Urfer", funkcja: "President of Lechia Gdańsk (Prezes Zarządu Lechia Gdańsk S.A.)", zrodlo: "https://lechia.pl/en/lechia-to-compete-in-the-betclic-1-liga/", data: "2026-07-24", potwierdzenie: "strona" },
  "Arka Gdynia": { imie: "Wojciech", nazwisko: "Pertkiewicz", funkcja: "Prezes Zarządu (Arka Gdynia SSA)", zrodlo: "https://arka.gdynia.pl/wladze-klubu", data: "2026-12-24", potwierdzenie: "strona" },
  "Bruk-Bet Termalica Nieciecza": { imie: "Danuta", nazwisko: "Witkowska", funkcja: "Prezes Klubu (Bruk-Bet Termalica Nieciecza KS S.A.)", zrodlo: "https://brukbet.com/index.php?strona=klub__o_klubie", data: "2026-12-24", potwierdzenie: "strona", plec: "K",
    uwaga: "forma „Pani Prezes”: https://termalica.brukbet.com/index.php/2024/10/01/najlepsze-zyczenia-dla-pani-prezes-2/" },
  "Chrobry Głogów": { imie: "Dariusz", nazwisko: "Kubiak", funkcja: "Prezes (Chrobry Głogów S.A.)", zrodlo: "https://www.chrobry-glogow.pl/Klub/Chrobry/Informacje", data: "2026-12-24", potwierdzenie: "strona" },
  "ŁKS Łódź": { imie: "Marcin", nazwisko: "Janicki", funkcja: "Prezes Zarządu ŁKS Łódź S.A. (od 30.06.2025)", zrodlo: "https://lkslodz.pl/klub/informacje-ogolne/", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "lkslodz.pl — 403" },
  "Miedź Legnica": { imie: "Tomasz", nazwisko: "Brusiło", funkcja: "Prezes Zarządu (MKS Miedź Legnica S.A.)", zrodlo: "https://miedzlegnica.eu/wladze-50", data: "2026-12-24", potwierdzenie: "strona" },
  "Odra Opole": { imie: "Tomasz", nazwisko: "Lisiński", funkcja: "Prezes Zarządu (OKS Odra Opole S.A.)", zrodlo: "https://odraopole.pl/wladze-spolki/", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "odraopole.pl — 403; ten sam prezes w BIP spółki (bip.odraopole.pl)" },
  "Podbeskidzie Bielsko-Biała": { imie: "Krzysztof", nazwisko: "Sałajczyk", funkcja: "Prezes Zarządu (TS Podbeskidzie S.A.)", zrodlo: "https://tspodbeskidzie.pl/klub/wladze-klubu", data: "2026-12-24", potwierdzenie: "strona" },
  "Pogoń Grodzisk Mazowiecki": { imie: "Jakub", nazwisko: "Dębiec", funkcja: "Prezes Pogoni Grodzisk Mazowiecki", zrodlo: "https://pogongrodzisk.pl/kontakt", data: "2026-12-24", potwierdzenie: "strona" },
  "Polonia Bytom": { imie: "Sławomir", nazwisko: "Kamiński", funkcja: "Prezes (zarząd BS Polonia Bytom Sp. z o.o.)", zrodlo: "https://bs.poloniabytom.com.pl/klub/wladze-klubu/", data: "2026-12-24", potwierdzenie: "strona" },
  "Polonia Warszawa": { imie: "Gregoire", nazwisko: "Nitot", funkcja: "Prezes Zarządu, Właściciel (Polonia Warszawa S.A.)", zrodlo: "https://kspolonia.pl/zarzad-i-organizacja/", data: "2026-12-24", potwierdzenie: "strona" },
  "Puszcza Niepołomice": { imie: "Jarosław", nazwisko: "Pieprzyca", funkcja: "Prezes Zarządu (Niepołomicki Sport S.A. oraz stowarzyszenia MKS Puszcza Niepołomice)", zrodlo: "https://www.puszcza-niepolomice.pl/sztab-zarzad/", data: "2026-12-24", potwierdzenie: "strona" },
  "Ruch Chorzów": { imie: "Seweryn", nazwisko: "Siemianowski", funkcja: "Prezes Zarządu („Ruch” Chorzów S.A.)", zrodlo: "https://www.ksruch.com/documents/350830/19933039/Raport+okresowy+Ruch+Chorz%C3%B3w+III+Q+2026.pdf/749fac6a-22a6-9df0-a2b6-343a5c692023", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "raport okresowy spółki za III kw. 2026 i strona „Władze klubu” — ksruch.com 403" },
  "Stal Rzeszów": { imie: "Rafał", nazwisko: "Kalisz", funkcja: "Prezes Zarządu (Stal Rzeszów S.A.)", zrodlo: "https://stalrzeszow.pl/o-klubie/", data: "2026-12-24", potwierdzenie: "strona" },
  "Stal Mielec": { imie: "Paweł", nazwisko: "Mrozik", funkcja: "Prezes Zarządu FKS Stal Mielec S.A. (powołanie przez RN)", zrodlo: "https://stalmielec.com/pawel-mrozik-prezes-zarzadu-fks-stal-mielec-s-a/", data: "2026-11-07", potwierdzenie: "strona" },
  "Pogoń Siedlce": { imie: "Łukasz", nazwisko: "Firus", funkcja: "prezes (MKP Pogoń Siedlce — wybór walnego zebrania)", zrodlo: "https://mkppogonsiedlce.pl/?p=55758", data: "2026-01-12", potwierdzenie: "strona" },
  "Warta Poznań": { imie: "Artur", nazwisko: "Meissner", funkcja: "prezes klubu (Prezes Zarządu Warta Poznań S.A.)", zrodlo: "https://wartapoznan.pl/2026/07/01/warta-poznan-zmienia-wlasciciela/", data: "2026-07-01", potwierdzenie: "strona" },

  // === BETCLIC 2. LIGA 2026/27 ===
  "Górnik Łęczna": { imie: "Grzegorz", nazwisko: "Szkutnik", funkcja: "Prezes Zarządu Górnik Łęczna S.A. (od 1.01.2026)", zrodlo: "https://www.gornik.leczna.pl/komunikat-dot-zmian-w-skladzie-zarzadu-spolki/", data: "2026-12-24", potwierdzenie: "indeks",
    uwaga: "gornik.leczna.pl — ekran weryfikacji (nie obchodzony); skład od 1.01.2026 tylko z opisu strony klubu w indeksie" },
  "Znicz Pruszków": { imie: "Tomasz", nazwisko: "Matuszewski", funkcja: "Prezes (zarząd MKS Znicz Pruszków)", zrodlo: "https://zniczpruszkow.com.pl/kontakt/", data: "2026-12-24", potwierdzenie: "strona" },
  "Rekord Bielsko-Biała": { imie: "Janusz", nazwisko: "Szymura", funkcja: "Prezes Klubu (BTS Rekord Bielsko-Biała)", zrodlo: "https://bts.rekord.com.pl/klub/zarzad-i-trenerzy", data: "2026-12-24", potwierdzenie: "strona" },
  "Sandecja Nowy Sącz": { imie: "Grzegorz", nazwisko: "Stawiarski", funkcja: "Prezes Zarządu (MKS Sandecja S.A., od 27.06.2025)", zrodlo: "https://sandecja.pl/Aktualnosci/Pierwsza-Druzyna/2026-03-17-Wspolpraca-z-Akademia-Nauk-Stosowanych~n3398", data: "2026-03-17", potwierdzenie: "strona" },
  "Hutnik Kraków": { imie: "Artur", nazwisko: "Trębacz", funkcja: "Prezes Hutnika (Hutnik Kraków sp. z o.o.)", zrodlo: "https://hutnikkrakow.com/artur-trebacz-po-wizycie-w-zarzadzie-infrastruktury-sportowej-2812-589", data: "2026-05-07", potwierdzenie: "strona" },
  "Podhale Nowy Targ": { imie: "Michał", nazwisko: "Rubiś", funkcja: "Prezes Nowotarskiego Klubu Piłkarskiego Podhale", zrodlo: "https://nkp.podhale.pl/zarzad/", data: "2026-12-24", potwierdzenie: "strona" },
  "Olimpia Grudziądz": { imie: "Tomasz", nazwisko: "Asensky", funkcja: "Prezes (Zarząd Olimpia Grudziądz S.A.)", zrodlo: "https://bip.olimpiagrudziadz.com/", data: "2026-12-24", potwierdzenie: "strona" },
  "Chojniczanka Chojnice": { imie: "Jarosław", nazwisko: "Klauzo", funkcja: "Prezes Klubu (MKS Chojniczanka 1930 S.A.)", zrodlo: "https://mkschojniczanka.pl/klub/zarzad/", data: "2026-12-24", potwierdzenie: "strona" },
  "Stal Stalowa Wola": { imie: "Marcin", nazwisko: "Łopatka", funkcja: "Prezes Zarządu (Stal Stalowa Wola PSA)", zrodlo: "https://stal1938.pl/o-klubie/", data: "2026-12-24", potwierdzenie: "strona" },
  "Sokół Kleczew": { imie: "Grzegorz", nazwisko: "Dobski", funkcja: "Prezes (zarząd KS Sokół Kleczew)", zrodlo: "https://sokolkleczew.pl/zarzad-klubu/", data: "2026-12-24", potwierdzenie: "strona" },
  "Lechia Zielona Góra": { imie: "Maciej", nazwisko: "Murawski", funkcja: "prezes Lechii Zielona Góra", zrodlo: "https://lechia-zg.pl/news/radoslaw-sylwestrzak-w-sztabie-szkoleniowym-lechii/", data: "2025-06-21", potwierdzenie: "strona",
    uwaga: "najnowsze oficjalne potwierdzenie z 21.06.2025; strona kontaktowa — 404; nowszego komunikatu o zarządzie brak — do potwierdzenia" },
  "Legia II Warszawa": { imie: "Dariusz", nazwisko: "Mioduski", funkcja: "Prezes Zarządu Klubu (Legia Warszawa — drużyna rezerw)", zrodlo: "https://legia.com/en/articles/michael-gorzynski-nowym-wspolwlascicielem-legii-warszawa", data: "2026-09-21", potwierdzenie: "strona", rezerwyKlubu: "Legia Warszawa" },
  "Śląsk II Wrocław": { imie: "Przemysław", nazwisko: "Nowicki", funkcja: "delegowany do pełnienia funkcji Prezesa Zarządu WKS Śląsk Wrocław SA (drużyna rezerw)", zrodlo: "https://www.slaskwroclaw.pl/w/zmiana-w-zarz%C4%85dzie-%C5%9Bl%C4%85ska-wroc%C5%82aw-1", data: "2026-12-21", potwierdzenie: "indeks", rezerwyKlubu: "Śląsk Wrocław" },
};

/** Kluby E–II ligi bez prezesa ze źródłem (luka, powód). Gra zostaje przy prezesie generowanym. */
export const LUKI_PREZESOW: Record<string, string> = {
  "Unia Skierniewice": "uniaskierniewice.pl/club/management — lista zarządu ładowana skryptem („Ładowanie...”), indeks też jej nie zawiera; strona kontaktowa podaje tylko dyrektora i kierownika klubu",
  "GKS Tychy": "gkstychy.info/tyski-sport/ — KP GKS Tychy S.A. ma na stronie tylko dwóch wiceprezesów zarządu (M. Kothny, A. Seelig) i prokurenta; prezesa zarządu strona nie podaje (J. Mrówczyńska to prezes innej spółki — Tyski Sport S.A.)",
  "Zawisza Bydgoszcz": "zawiszabydgoszcz.pl/wladze-klubu/ — ekran weryfikacji (nie obchodzony); w indeksie tylko prezes Stowarzyszenia Piłkarskiego (K. Bess), prezes spółki Zawisza Bydgoszcz sp. z o.o. nie jest podany",
  "Avia Świdnik": "strona klubu z weryfikacją antybotową (jak w pkt 7 planu) — pominięta; brak innego oficjalnego źródła",
  "Świt Szczecin": "swit.szczecin.pl — strony „Informacje” i główna nie podają prezesa ani zarządu (jest tylko „Władze honorowe”)",
  "Resovia": "cwksresovia.pl/o-klubie/wladze/ podaje zarząd stowarzyszenia wielosekcyjnego (prezes L. Ungeheuer), ale nie spółki piłkarskiej CWKS Resovia Rzeszów S.A., która prowadzi drużynę II ligi — oficjalnego źródła o jej prezesie brak",
};
