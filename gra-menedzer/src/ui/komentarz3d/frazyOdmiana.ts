// K6: TYSIĄCE ZDAŃ Z ODMIANĄ, BEZ POWTÓRZEŃ. Słownik komentarza = zdania bazowe (frazy.ts) + nowe rdzenie (niżej) + złożenia
// „rdzeń + dopowiedzenie” (dopowiedzenie dobrane do rodzaju zdarzenia, więc pasuje do każdego rdzenia swojej kategorii).
// Zasady nowych zdań:
//  • oryginalne, krótkie (napis ≤ 70 znaków po wstawieniu nazw; dłuższe odpadają przy wyborze);
//  • ODMIANA: nazwa klubu nigdy jako podmiot (kluby w liczbie mnogiej, np. „Błękitni”, psułyby zgodę z czasownikiem) — tylko
//    dopełniacz {dD}/{rD}, narzędnik {dN}/{rN} i „z/ze” {zR}/{zD} (wspólny moduł engine/odmiana); nazwiska: {k} mianownik,
//    {kD} dopełniacz, {kN} narzędnik, {kB} biernik, {cD} odbiorca w dopełniaczu, {gk}/{gkD} bramkarz;
//  • bez liczb i bez twierdzeń o przepisach (KROK 0: brak źródła → zdanie neutralne); dopowiedzenia bez czasowników w rodzaju;
//  • dopowiedzenie nie przesądza wyniku akcji (strzał: nie wiadomo jeszcze, czy gol).
// Powtórzenia: moduł bezPowtorzen pilnuje także części zdań (rdzeń i dopowiedzenie osobno), a każda osoba ma własny wybór
// zdań z puli (komentator: pulaOsoby) — dwóch komentatorów nie mówi identycznie.
import { FRAZY, type KategoriaFrazy } from "./frazy";
import { FRAZY_DUETU, type KategoriaDuetu } from "./frazyDuetu";

/** Nowe rdzenie zdań (K6). */
export const RDZENIE: Partial<Record<KategoriaFrazy, readonly string[]>> = {
  podanie: ["{k} zagrywa do {cD}.", "Krótko do {cD}.", "Piłka wędruje do {cD}.", "{k} oddaje piłkę do {cD}.", "Od {kD} do {cD}.", "Rozegranie {dD}, piłka u {cD}.",
    "{k} podaje, {c} przyjmuje.", "Spokojne rozegranie {dD}.", "Piłka krąży w szeregach {dD}.", "{c} z piłką po podaniu {kD}."],
  seria: ["Cierpliwe rozegranie {dD}.", "Kolejna wymiana podań w szeregach {dD}.", "Długa akcja {dD}, piłka krąży.", "Posiadanie piłki po stronie {dD}.",
    "Spokojnie w szeregach {dD}.", "Rywale {dD} biegają za piłką.", "Piłka od nogi do nogi w zespole {dD}."],
  dlugie: ["Długa piłka od {kD}.", "{k} posyła piłkę daleko.", "Przerzut {kD} na drugą stronę.", "Górne podanie w stronę {cD}.", "Długie zagranie z głębi pola.",
    "{k} szuka długim podaniem {cD}."],
  prowadzenie: ["{k} prowadzi piłkę.", "{k} rusza do przodu.", "{k} mija pierwszego rywala.", "Szarża {kD} skrzydłem.", "{k} wchodzi z piłką w pole rywala.",
    "{k} przyspiesza z piłką.", "Rajd {kD} środkiem.", "{k} napędza akcję."],
  odbior: ["{k} odbiera piłkę.", "Odbiór {kD}!", "Przechwyt {kD}.", "{k} wybija piłkę rywalowi.", "Piłka odzyskana przez {kB}.", "Czujny {k}, piłka odebrana.",
    "{k} wślizgiem zatrzymuje akcję.", "Akcja rywali {dD} przerwana."],
  okazja: ["{k} w dobrej sytuacji!", "Szansa {dD}!", "{k} przed bramką!", "Sytuacja dla {dD}!", "{k} wchodzi w pole karne!", "Okazja {kD}!",
    "Groźna akcja {dD}!", "{k} sam przed obrońcami!", "Kłopoty w obronie {rD}!", "Pod bramką {rD} gorąco!"],
  strzal: ["Strzał {kD}!", "{k} uderza!", "{k} próbuje strzału!", "{k} decyduje się na strzał!", "Uderzenie {kD}!", "{k} składa się do strzału!",
    "Próba {kD}!", "{k} z bliska!"],
  strzalDaleko: ["{k} z daleka!", "Uderzenie {kD} zza pola karnego!", "{k} próbuje z dystansu!", "Strzał z daleka, uderza {k}!", "{k} z dystansu!"],
  obrona: ["{gk} broni!", "Interwencja {gkD}!", "{gk} na posterunku!", "Parada {gkD}!", "{gk} wyłapuje piłkę.", "{gk} odbija piłkę!",
    "Bramkarz {rD} na miejscu!", "{gk} pewnie łapie.", "Obrona {gkD}!"],
  slupek: ["Słupek! Piłka odbija się od obramowania!", "Obija słupek {k}!", "Słupek bramki {rD}!", "Trafienie w słupek!", "Piłka na słupku!"],
  poprzeczka: ["Poprzeczka! Piłka odbita w pole!", "{k} w poprzeczkę!", "Obramowanie bramki {rD}! Poprzeczka!", "Trafienie w poprzeczkę!"],
  gol: ["Gol! Trafia {k}!", "Bramka! Strzela {k}!", "Jest gol dla {dD}!", "Piłka w siatce, trafia {k}!", "Gol {kD}!", "{k} pokonuje bramkarza {rD}!",
    "Gol! {k} wpisuje się na listę strzelców!", "Bramka dla {dD}! Strzelec: {k}!"],
  golBez: ["Gol dla {dD}!", "Bramka! Piłka w siatce!", "Jest gol! Radość w szeregach {dD}!", "Trafienie {dD}!", "Piłka w siatce {rD}!"],
  golGlowka: ["Główka {kD} i gol!", "{k} głową do siatki!", "Gol po strzale głową, trafia {k}!", "{k} wyskoczył najwyżej i gol!"],
  golDaleko: ["Gol z daleka! Trafia {k}!", "{k} z dystansu i gol!", "Bomba {kD} zza pola karnego!", "Uderzenie z daleka, gol {kD}!"],
  // faul: {k} to zawodnik FAULOWANY, {dD} jego drużyna
  faul: ["{k} powalony, sędzia gwiżdże.", "{k} zatrzymany faulem.", "Przewinienie na zawodniku {dD}.", "{k} na ziemi, gwizdek.", "Faul w środku pola.",
    "Ostre wejście, {k} na murawie.", "Rywale {dD} przerywają akcję faulem."],
  wolny: ["Rzut wolny dla {dD}.", "Stały fragment dla {dD}.", "Wolny dla {dD}, ustawiają piłkę.", "Rzut wolny, piłkę ustawia {k}."],
  wolnyBlisko: ["Rzut wolny blisko pola karnego!", "Wolny dla {dD} w dobrym miejscu!", "Groźny rzut wolny dla {dD}!", "Stały fragment tuż przed polem karnym {rD}!"],
  rozny: ["Rzut rożny dla {dD}.", "Korner dla {dD}.", "Piłka za linią końcową, róg dla {dD}.", "Rożny, w polu karnym {rD} tłok."],
  aut: ["Aut dla {dD}.", "Wrzut z autu dla {dD}.", "Piłka za linią boczną.", "Aut, wznawia zespół {dD}."],
  zolta: ["Żółta kartka, ukarany {k}.", "{k} z żółtą kartką.", "Sędzia pokazuje żółtą kartkę {kD}.", "Upomnienie dla {kD}.", "Żółty kartonik dla {kD}."],
  zmiana: ["Zmiana w zespole {dD}: {we} za {wyB}.", "Na boisku {we}, schodzi {wy}.", "Roszada w zespole {dD}, wchodzi {we}.", "{we} wchodzi, {wy} kończy grę."],
  cisza: ["Na razie bez wielkich emocji.", "Spokojny fragment meczu.", "Drużyny szukają swojego rytmu.", "Gra toczy się w środku pola.",
    "Na razie dużo walki, mało sytuacji.", "Obie drużyny uważają w obronie.", "Chwila spokoju na boisku.", "Taktyczna gra w środku pola.",
    "Spokojniejsza faza spotkania.", "Kibice czekają na akcję pod bramką."],
  start: ["Pierwszy gwizdek! Mecz {dD} {zR} rozpoczęty.", "Zaczynamy spotkanie {dD} {zR}.", "Piłka w grze, zaczynamy!", "Ruszyła gra, powodzenia obu drużynom!"],
  drugaPolowa: ["Druga połowa, gramy dalej przy {w}.", "Wznawiamy grę, na tablicy {w}.", "Druga część meczu rozpoczęta.", "Po przerwie gramy dalej, {w}."],
  golKarny: ["Rzut karny wykorzystany! Strzela {k}!", "{k} na bramkę z karnego!", "Pewnie z karnego, gol {kD}!", "Jedenastka zamieniona na gola, trafia {k}!"],
  dublet: ["Drugie trafienie {kD} w tym meczu!", "{k} znowu na listę strzelców!", "Dwa gole {kD} w tym spotkaniu!"],
  hattrick: ["Trzecie trafienie {kD}! Hat-trick!", "Hat-trick! {k} po raz trzeci!", "Trzy gole {kD} w jednym meczu!"],
  asysta: ["Podanie {aD} na wagę gola.", "Asystował {a}.", "Kluczowe podanie: {a}.", "Gola przygotował {a}."],
  wynikProwadzi: ["Prowadzenie {dD}, {w}.", "Na prowadzeniu zespół {dD}, {w}.", "Wynik {w} dla {dD}."],
  wynikRemis: ["Remis {w}, wszystko otwarte.", "Wyrównanie, na tablicy {w}.", "Znowu remis: {w}."],
  wynikGoni: ["Kontakt złapany, {w}.", "Gol kontaktowy dla {dD}, {w}.", "Zespół {dD} odrabia straty, {w}."],
  golGosci: ["Radość w sektorze gości.", "Kibice gości świętują.", "Na trybunach gospodarzy cisza."],
  przerwa: ["Przerwa! Na tablicy {w}.", "Koniec pierwszej części meczu, {w}.", "Zawodnicy schodzą do szatni przy wyniku {w}."],
  koniecWygrana: ["Koniec! Zwycięstwo {dD} {w}!", "Ostatni gwizdek, wygrana {dD} {w}.", "Mecz zakończony, {w} dla {dD}."],
  koniecRemis: ["Koniec meczu, remis {w}.", "Podział punktów, {w}.", "Ostatni gwizdek, remis {w}."],
  koncowka: ["Końcowe minuty spotkania.", "Ostatnie fragmenty meczu.", "Coraz mniej czasu do końca.", "Końcówka, emocje rosną."],
  zmianaUraz: ["Uraz, {wy} schodzi, wchodzi {we}.", "Zmiana z konieczności: {we} za {wyB}.", "{wy} kończy mecz przez uraz, na boisku {we}."],
  czerwona: ["Czerwona kartka dla {kD}!", "{k} z czerwoną kartką, koniec gry!", "Wykluczenie! Czerwona dla {kD}!"],
  karny: ["Rzut karny dla {dD}!", "Jedenastka dla {dD}!", "Sędzia dyktuje rzut karny!"],
  spalony: ["Spalony, gra przerwana.", "{k} na pozycji spalonej.", "Chorągiewka w górze, spalony {kD}."],
  ciszaSrednie: ["Kibice niosą swoją drużynę.", "Doping słychać na całym stadionie.", "Trybuny reagują na każdą akcję."],
  ciszaPelne: ["Komplet kibiców, wspaniała oprawa.", "Trybuny pełne, doping bez przerwy.", "Taka atmosfera to święto piłki."],
  ciszaNiskie: ["Przy boisku garstka wiernych kibiców.", "Kameralnie przy boisku, ale słychać każdy okrzyk.", "Kibice przy linii, blisko zawodników."],
  ciszaUefa: ["Europejskie puchary, każda akcja ma znaczenie.", "Puchary to inna presja i inne tempo."],
  ciszaDerby: ["Derby to zawsze wielkie emocje.", "W derbach forma schodzi na drugi plan."],
};

/** Dopowiedzenia (dobrane do rodzaju zdarzenia; neutralne, bez liczb i bez przesądzania wyniku akcji). */
const SPOKOJNE = ["Bez pośpiechu.", "Spokojnie.", "Gra toczy się dalej.", "Rozsądnie.", "Na razie bez zagrożenia.", "Zobaczymy, co dalej.", "Cierpliwie.", "Bez ryzyka."];
const SZYBKIE = ["Ciekawie!", "Robi się ruch!", "Dynamicznie!", "Tempo rośnie.", "Coś się szykuje.", "Śmiało!"];
const GOL = ["Kibice szaleją!", "Wielka radość!", "Ależ emocje!", "Radość w drużynie!", "Co za chwila!", "Brawo!", "Pięknie!", "Ręce same składają się do oklasków!", "Fantastycznie!"];
const WYNIK = ["Wszystko jeszcze możliwe.", "Mecz nabiera rumieńców.", "Emocje rosną.", "Gramy dalej."];
const TRYBUNY = ["Fajnie to wygląda.", "Tak ma być.", "Piłka dla kibiców."];
export const DOPOWIEDZENIA: Partial<Record<KategoriaFrazy, readonly string[]>> = {
  start: ["Powodzenia!", "Zapraszamy na transmisję.", "Oby było ciekawie."], drugaPolowa: ["Zobaczymy zmiany.", "Kto lepiej wyjdzie z szatni?", "Druga odsłona przed nami."],
  golKarny: ["Zimna krew!", "Pewnie!", "Bramkarz bez szans!", ...GOL.slice(0, 4)], dublet: ["Świetny dzień!", "Jest w formie!", ...GOL.slice(0, 4)], hattrick: ["Historyczny dzień!", "Wielki mecz!", ...GOL.slice(0, 3)],
  asysta: ["Świetna współpraca.", "Doskonale zagrane.", "Wzorowo."], wynikProwadzi: WYNIK, wynikRemis: WYNIK, wynikGoni: WYNIK, golGosci: ["Goście mają powody do radości.", "Gospodarze muszą odpowiedzieć."],
  przerwa: ["Czas na analizę.", "Za chwilę druga połowa.", "Trenerzy mają o czym mówić."], koniecWygrana: ["Dziękujemy za uwagę.", "Do zobaczenia!", "Gratulacje dla zwycięzców."],
  koniecRemis: ["Dziękujemy za uwagę.", "Do zobaczenia!", "Każdy z punktem."], koncowka: ["Nerwowo!", "Każda piłka ważna.", "Czas ucieka!", "Teraz decyduje głowa."],
  zmianaUraz: ["Oby to nic poważnego.", "Szybkiego powrotu do zdrowia.", "Pech."], czerwona: ["Osłabienie!", "To zmienia mecz.", "Teraz będzie trudniej."],
  karny: ["Wielkie emocje!", "Nerwy na stadionie!", "Co za chwila!"], spalony: ["Akcja przerwana.", "Trzeba lepiej wyczuć moment.", "Gra wznowiona rzutem wolnym."],
  ciszaSrednie: TRYBUNY, ciszaPelne: TRYBUNY, ciszaNiskie: ["Swojsko.", "Piłka z bliska."], cisza: ["Czekamy na więcej.", "Spokojnie.", "Zobaczymy, kto pierwszy przyspieszy."],
  podanie: SPOKOJNE, seria: [...SPOKOJNE, "Rywal czeka na błąd.", "Szukają luki w obronie."], aut: ["Gra wznowiona.", "Szybkie wznowienie.", "Bez straty czasu.", "Spokojnie."],
  dlugie: ["Zobaczymy, kto pierwszy dopadnie piłki.", "Śmiało!", "Ryzykowne zagranie.", "Zmiana kierunku gry.", "Ciekawie!"],
  prowadzenie: SZYBKIE, odbior: ["Dobra robota w obronie.", "Czujnie.", "Ważny odbiór.", "Akcja w drugą stronę?", "Przytomnie.", "Konkretnie."],
  okazja: ["Uwaga!", "Robi się groźnie!", "Niebezpiecznie!", "Coś się szykuje!", "Kibice wstają!", "Teraz!", "Gorąco w polu karnym!", "Obrona w kłopotach!", "Szybko!", "Groźnie!"],
  strzal: ["Uwaga!", "Mocno!", "Śmiało!", "Z całej siły!"], strzalDaleko: ["Śmiało!", "Odważnie!", "Mocno!", "Ryzyko!"],
  obrona: ["Pewne ręce!", "Czujny bramkarz!", "Świetna interwencja!", "Brawa za tę paradę!", "Dobra robota!", "Bez zaskoczenia.", "Refleks!", "Klasa!", "Na posterunku!"],
  slupek: ["Tyle szczęścia!", "Ach, centymetry!", "Kibice łapią się za głowy!", "Pech!"], poprzeczka: ["Tyle szczęścia!", "Ach, centymetry!", "Pech!", "Kibice łapią się za głowy!"],
  gol: GOL,
  golBez: GOL, golGlowka: ["Pięknie!", "Brawo!", "Co za wyskok!", "Kibice szaleją!"],
  golDaleko: ["Co za uderzenie!", "Pięknie!", "Bez szans dla bramkarza!", "Kibice szaleją!"],
  faul: ["Sędzia nie ma wątpliwości.", "Gra przerwana.", "Ostro.", "Niepotrzebne przewinienie.", "Twardo.", "Gra stoi."],
  wolny: ["Ustawiają piłkę.", "Zobaczymy rozegranie.", "Szansa na stały fragment."], wolnyBlisko: ["Mur ustawiony.", "Uwaga na ten strzał!", "Groźnie!", "Bramkarz ustawia mur."],
  rozny: ["Wysocy idą pod bramkę.", "Tłok w polu karnym.", "Uwaga na dośrodkowanie!", "Szansa na główkę."],
  zolta: ["Teraz musi uważać.", "Kolejny faul może drogo kosztować.", "Zasłużenie.", "Nauczka na resztę meczu."],
  zmiana: ["Świeże siły.", "Trener reaguje.", "Zobaczymy, co wniesie.", "Nowa energia na boisku."],
};

/** Długość szablonu po wstawieniu typowych nazw (szacunek: pole = 11 znaków). */
const dlugosc = (t: string) => t.replace(/\{[a-zA-Z]+\}/g, "Kowalczykow").length;
/** Maks. długość napisu (2–3 s czytania). */
export const MAKS_ZDANIA = 70;

/** Rdzeń i dopowiedzenie z tym samym słowem („musi uważać… Teraz musi uważać”) — złożenie odpada (zgrzyt). */
const rdzenie = (t: string) => new Set((t.toLowerCase().match(/[a-ząćęłńóśźż]{5,}/g) ?? []).map((w) => w.slice(0, 5)));
const wspolneSlowo = (a: string, b: string) => { const x = rdzenie(a); return [...rdzenie(b)].some((w) => x.has(w)); };

/** Pełny słownik kategorii: zdania bazowe + nowe rdzenie + złożenia „rdzeń + dopowiedzenie” (szacunkowo ≤ 70 znaków). */
function rozszerz(kat: KategoriaFrazy): string[] {
  const baza = [...FRAZY[kat], ...(RDZENIE[kat] ?? [])];
  const dop = DOPOWIEDZENIA[kat] ?? [];
  const zl: string[] = [];
  for (const r of baza) for (const d of dop) { const t = `${r} ${d}`; if (dlugosc(t) <= MAKS_ZDANIA && !wspolneSlowo(r, d)) zl.push(t); }
  return [...new Set([...baza, ...zl])];
}

/** K6: słownik wszystkich kategorii komentarza ogólnego. */
export const ZDANIA: Record<KategoriaFrazy, readonly string[]> = Object.fromEntries((Object.keys(FRAZY) as KategoriaFrazy[]).map((k) => [k, rozszerz(k)])) as unknown as Record<KategoriaFrazy, readonly string[]>;
export const LICZBA_ZDAN = Object.values(ZDANIA).reduce((a, b) => a + b.length, 0);

/** Dopowiedzenia eksperta (ocena, bez liczb i bez przepisów) — do kategorii ocen eksperta z frazyDuetu. */
const EKSPERT = ["Tak to widzę.", "Moim zdaniem to klucz.", "Warto to zapamiętać.", "Proste rzeczy.", "Tu nie ma przypadku.", "To widać z boku.", "Na to trzeba uważać."];
const KAT_EKSPERTA: readonly KategoriaDuetu[] = ["eGol", "eGolTaktyka", "eObrona", "ePudlo", "eCisza", "eCiszaTaktyka", "ePrzewaga", "ePrzerwa", "ePrzerwaPrzewaga", "eKoniec", "eFaul", "eKartka"];
/** K6: nowe zdania rozmowy i tła transmisji (neutralne, bez liczb i przepisów). */
export const RDZENIE_DUETU: Partial<Record<KategoriaDuetu, readonly string[]>> = {
  sPytanie: ["Jak to widzisz z naszego stanowiska?", "Czego brakuje w tej grze?", "Kto tu powinien coś zmienić?", "Co mówi doświadczenie w takim meczu?",
    "Na co zwracasz uwagę w tej fazie?", "Gdzie szukać rozstrzygnięcia?", "Jak czytasz ten fragment meczu?"],
  sZgoda: ["Zgadzam się w całej rozciągłości.", "Też tak to odbieram.", "Trafna uwaga.", "Nic dodać, nic ująć.", "Dobrze powiedziane.", "Właśnie o tym myślałem."],
  sSpor: ["Pozwolę sobie się nie zgodzić.", "Nie jestem przekonany.", "Spojrzałbym na to inaczej.", "Hmm, tu mam inne zdanie.", "Nie do końca tak to wyglądało.", "Dyskusyjna teza."],
  eRiposta: ["Zobaczymy, kto będzie miał rację.", "Wrócimy do tej rozmowy po meczu.", "Zostańmy przy różnych zdaniach.", "Boisko wszystko zweryfikuje.", "Mecz jeszcze pokaże.", "Spokojnie, czas pokaże."],
  eOdpowiedz: ["Gra jest wyrównana, nikt nie ryzykuje.", "Obie strony czekają na błąd rywala.", "Środek pola jest zablokowany.", "Brakuje ostatniego podania.",
    "Jeszcze nikt nie znalazł sposobu na obronę rywala.", "To mecz cierpliwości."],
  cisza_lokalna: ["Tu piłka to święto całej okolicy.", "Boisko, ławki i kibice tuż przy linii.", "Na takich boiskach zaczynało wielu piłkarzy.", "Swojska atmosfera, ale walka na serio."],
  cisza_regionalna: ["W regionie każdy zna każdego, rywalizacja jest prestiżowa.", "Tu wielu marzy o grze wyżej.", "Gra jest twarda, nikt nie odstawia nogi.", "Kibice z regionu przyjeżdżają całymi rodzinami."],
  cisza_ligaZawodowa: ["Takie mecze ogląda cały kraj.", "Detale rozstrzygają o wyniku.", "Trenerzy przygotowali wiele wariantów.", "Każdy błąd jest tu bezlitośnie wykorzystywany.", "Tempo gry jest wysokie."],
  cisza_rezerwy: ["Rezerwy to szkoła przed pierwszą drużyną.", "Trener pierwszego zespołu na pewno patrzy.", "Dla młodych to cenne minuty."],
  cisza_pucharWojewodzki: ["Puchar rządzi się swoimi prawami.", "Tu mniejsi grają bez presji.", "Faworyt musi uważać."],
  cisza_pucharKrajowy: ["Pucharowa droga potrafi zaskoczyć.", "W pucharze liczy się tylko awans.", "Faworyt nie może sobie pozwolić na wpadkę."],
  cisza_kadra: ["Reprezentacja to wspólna sprawa kibiców.", "Biało-czerwone barwy na trybunach.", "Każdy chce dziś zagrać swój najlepszy mecz."],
  cisza_mlodziez: ["Młodzi uczą się w każdym meczu.", "Odwaga w grze to dobra wiadomość.", "Trenerzy patrzą na rozwój, nie na wynik."],
  cisza_uefa: ["Europejskie puchary to wielka scena.", "Rywal z zagranicy, inne przyzwyczajenia."],
};

/** K6: słownik duetu z dopowiedzeniami eksperta. */
export const ZDANIA_DUETU: Record<KategoriaDuetu, readonly string[]> = Object.fromEntries((Object.keys(FRAZY_DUETU) as KategoriaDuetu[]).map((k) => {
  const baza = [...FRAZY_DUETU[k], ...(RDZENIE_DUETU[k] ?? [])];
  if (!KAT_EKSPERTA.includes(k)) return [k, [...new Set(baza)]];
  const zl = baza.flatMap((r) => EKSPERT.filter((d) => dlugosc(`${r} ${d}`) <= MAKS_ZDANIA && !wspolneSlowo(r, d)).map((d) => `${r} ${d}`));
  return [k, [...new Set([...baza, ...zl])]];
})) as unknown as Record<KategoriaDuetu, readonly string[]>;
export const LICZBA_ZDAN_DUETU = Object.values(ZDANIA_DUETU).reduce((a, b) => a + b.length, 0);
