// Smaczki B (2.0.6) — teksty wszystkich punktów 16–30 przez wspólny generator rozmów (gramatyka + strażnik unikalności
// zapisu `tekstRozmowy`, system „zyciePilkarza”). Te same funkcje w obu trybach — ten sam zapis daje te same teksty.
import type { StanGry } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "../generatorRozmow/gramatyka";
import { losZ } from "../generatorRozmow/los";
import { tekstRozmowy } from "../generatorRozmow/rejestr";

const G: Gramatyka = {
  // 16 — obóz
  oboz_przyjazd: [
    "[Autokar zatrzymuje się przed ośrodkiem|Po kilku godzinach jazdy drużyna melduje się w ośrodku] w miejscowości {miasto}. {imie} [dostaje klucz do pokoju|odbiera kartę do pokoju] — [mieszka z: {kolega}|współlokator: {kolega}].",
    "{miasto}, [pierwszy dzień zgrupowania|dzień przyjazdu]. [Kierownik rozdaje plan dnia|Na tablicy w holu wisi rozpiska zajęć] — {imie} [dzieli pokój z: {kolega}|trafia do pokoju z: {kolega}].",
  ],
  oboz_dzien: [
    "[Rozruch o 7:30, potem dwie jednostki|Trzy treningi w dzień: rano biegi, po południu taktyka, wieczorem odnowa|Rano siłownia, po południu gierki, wieczorem basen] — [nogi jak z waty|kolana proszą o litość|wieczorem zasypia w dresie].",
    "[{kolega} chrapie jak traktor|Współlokator ({kolega}) gada przez sen o spalonych|{kolega} budzi się o szóstej i robi pompki] — [ale atmosfera w pokoju świetna|rano obaj śmieją się z tego przy śniadaniu|i tak lepiej niż sam w pokoju].",
  ],
  oboz_integracja: [
    "[Wieczór integracyjny|Turniej w karty w świetlicy|Karaoke w stołówce ośrodka|Ognisko nad jeziorem] — [najmłodsi śpiewają przed starszyzną|{imie} wygrywa turniej w tysiąca|starszyzna opowiada historie sprzed lat].",
    "[Kapitan zarządza wspólne wyjście nad wodę|Trener daje wolne popołudnie|Sztab organizuje grę terenową] — [drużyna wraca bardziej zgrana|szatnia się dociera|nowi wreszcie czują się u siebie].",
  ],
  oboz_kara: [
    "[Spóźnienie na śniadanie|Telefon na odprawie|Powrót do pokoju po ciszy nocnej] — [kara {kwota} zł do kasy drużyny|kierownik wpisuje {kwota} zł do zeszytu kar].",
  ],
  // 17 — trener personalny
  trener_start: [
    "[Pierwsza sesja z trenerem personalnym|Start indywidualnych treningów] — {trener} ({spec}) [rozpisuje plan na sześć tygodni|zaczyna od testów i nagrań wideo|ustawia cele na rundę].",
    "{trener} [przyjeżdża z matami i gumami|czeka na boisku przy szkole|zaprasza do swojej sali] — [„{haslo}”|pierwsze słowa: „{haslo}”].",
  ],
  trener_sesja: [
    "[Sesja indywidualna|Trening z trenerem personalnym] ({spec}): [{cwiczenie}|{cwiczenie} — pot leje się strumieniami|{cwiczenie}, potem rozciąganie].",
  ],
  trener_konflikt: [
    "[Trener przygotowania motorycznego klubu|Sztab klubu] [zauważa przeciążenie|patrzy na dane z kamizelki] — „[Za dużo dokładasz poza klubem|Albo trenujesz u nas, albo u siebie|Uzgadniaj z nami dodatkowe sesje].”",
  ],
  // 18 — kurs
  kurs_start: [
    "{imie} [zapisuje się na|rozpoczyna] {kurs} — [zjazdy w weekendy, wykłady z metodyki i psychologii|notes, gwizdek i konspekty zajęć|wraca do szkolnej ławki, tym razem po drugiej stronie gwizdka].",
  ],
  kurs_zjazd: [
    "[Zjazd kursu|Weekend na kursie]: [hospitacja zajęć w akademii|zajęcia z metodyki gier zadaniowych|egzamin cząstkowy z przepisów|prowadzenie rozgrzewki dla grupy kursowej] — [prowadzący chwali|kursanci się śmieją, ale zaliczone|{imie} pisze notatki do późna].",
  ],
  kurs_kolizja: [
    "[Mecz w sobotę, zjazd w sobotę|Zjazd kursu pokrywa się z meczem] — {imie} [wybiera mecz|gra mecz], [nieobecność do odrobienia|prowadzący wpisuje nieobecność].",
  ],
  // 19 — kalendarz
  swieto_wszystkich: ["[1 listopada|Wszystkich Świętych] — {imie} [jedzie z rodziną na cmentarz|zapala znicz na grobie dziadka, który zabierał go na pierwsze mecze|odwiedza groby bliskich przed wieczornym treningiem]. [Cicho i spokojnie|Dzień zadumy|Na stadion wraca dopiero wieczorem]."],
  swieto_wigilia: ["[Wigilia|24 grudnia] — {imie} [łamie się opłatkiem z rodziną|siada do wigilijnego stołu|dzwoni do kolegów z drużyny z życzeniami]. [Dwanaście potraw, a dietetyk klubu wysyła przypomnienie o umiarze|Karp, pierogi, makowiec — i plan biegowy na drugi dzień świąt w kieszeni|Babcia pyta, kiedy wreszcie zagra w telewizji]."],
  swieto_majowka: ["[Majówka|Długi weekend majowy] — [grill u sąsiadów|działka, rodzina i piłka na trawie z dzieciakami|miasto pustoszeje, a stadion pełnieje]. {imie} [pilnuje diety mimo kiełbasek|odpoczywa po treningu|w piątek gra, w sobotę rodzina]."],
  swieto_wielkanoc: ["[Wielkanoc|Święta wielkanocne] — [święconka, śniadanie z rodziną|jajko, żurek i spacer|lany poniedziałek z dzieciakami z rodziny]. {imie} [wraca na trening we wtorek|po świętach waży kilogram więcej|zabiera mazurek do szatni]."],
  swieto_niepodleglosc: ["[11 listopada|Narodowe Święto Niepodległości] — [na meczu oprawa w biało-czerwonych barwach|drużyna wychodzi z flagą|minuta ciszy i hymn przed pierwszym gwizdkiem]. {imie} [śpiewa hymn z ręką na sercu|czuje dreszcz przy hymnie]."],
  swieto_inne: ["{swieto} — [dzień wolny od pracy|w mieście cisza|sklepy zamknięte]. {imie} [odpoczywa z rodziną|biega sam po parku|ogląda mecze w telewizji]."],
  przerwa_plan: ["[Przerwa zimowa|Ostatni mecz jesieni za nami] — {imie} [dostaje rozpiskę od trenera przygotowania motorycznego|wybiera plan na przerwę]: {plan}."],
  // 20 — podatki
  podatki_mies: ["[Pasek wypłaty za {mies}|Rozliczenie za {mies}]: brutto {brutto}, składki {zus}, zdrowotna {zdrowotna}, zaliczka na podatek {pit} — [na konto wpływa {netto}|na rękę {netto}]."],
  podatki_rok: ["[Zeznanie roczne za {rok}|PIT za {rok}] [złożone przez internet|złożone z pomocą księgowej|wysłane w ostatnim tygodniu kwietnia] — {wynik}."],
  // 21 — kadra wojewódzka
  kadraWoj_powolanie: ["[Pismo z wojewódzkiego związku|Telefon od trenera kadry {zpn}] — {imie} [powołany na {turniej}|dostaje powołanie: {turniej}]. [Rodzice pękają z dumy|W szkole gratulacje od wuefisty|Trener klubowy przybija piątkę]."],
  kadraWoj_mecz: ["[{turniej}|Turniej kadr wojewódzkich]: {zpnK} — {rywal} {wynik}{gol}."],
  // 22 — dyscyplina
  dysc_ostrzezenie: ["[Kierownik drużyny przypomina|Trener mówi na odprawie|Na tablicy w szatni] — {imie} ma {zolte} — [jeszcze jedna i pauza|uważaj na dyskusje z sędzią|zero głupich fauli w środku pola]."],
  dysc_orzeczenie: ["[Komunikat organu dyscyplinarnego|Uchwała opublikowana w komunikacie]: {imie} — {tresc}. [Prezes klubu dzwoni z pytaniem o odwołanie|Kierownik przynosi kopię pisma|W szatni cisza]."],
  dysc_karaWewn: ["[Rada drużyny|Kapitan i trener] [nakładają karę wewnętrzną|wpisują do zeszytu kar]: {kwota} zł do kasy drużyny — [za {powod}|powód: {powod}]."],
  // 23 — testy
  testy_wynik: ["[Testy na starcie przygotowań|Pierwszy dzień w laboratorium]: beep test poziom {beep}, Yo-Yo {yoyo} m, pułap tlenowy ok. {vo2} — {ocena}. [Trener przygotowania motorycznego notuje|Fizjolog pokazuje wykres|Sztab porównuje z zeszłym sezonem]: {komentarz}."],
  testy_retest: ["[Test kontrolny po sześciu tygodniach|Powtórka Yo-Yo]: {yoyo} m ({zmiana}). {komentarz}"],
  // 24 — wyjazdy
  wyjazd: [
    "[Zbiórka o {godzina} pod stadionem|Wyjazd o {godzina}] — {transport}, {km} km do {rywalD}. {miejsceTxt} {noclegTxt} [Posiłek przedmeczowy: {posilek}.|Na obiad {posilek}.]",
    "[Droga na mecz z {rywalN}|W trasie do {rywalD}]: {transport}, ok. {czas}. {miejsceTxt} [W autokarze {zajecie}.|Większość {zajecie}.] {noclegTxt}",
  ],
  // 25 — transfer vs wypożyczenie
  porownanie: ["[Agent rozkłada kartkę na stole|Rodzina siada przy kuchennym stole|Wieczorem nad dwiema ofertami]: {opis}. [„Grać, grać, grać”|„Minuty są ważniejsze niż pieniądze”|„Najpierw rozwój, potem portfel”] — [mówi agent|radzi ojciec|pisze kolega z kadry]."],
  // 26 — boisko
  boisko_przelozony: ["[Sędzia ogląda boisko|Inspekcja płyty przed meczem]: {warunki} — [mecz przełożony|nie da się grać, spotkanie przeniesione]. {imie} [wraca do domu z torbą|trenuje na orliku zamiast meczu|ma dodatkowy dzień odpoczynku, ale za tydzień czeka zaległy mecz w środę]."],
  boisko_zima: ["[Trening na sztucznej murawie przy szkole|Zajęcia na orliku pod lampami|Balon nad boiskiem, w środku dwa stopnie] — [{imie} zakłada buty na sztuczną trawę|piłka skacze po zmarzniętej płycie|trener skraca sprinty, żeby nikt nie naciągnął mięśnia]."],
  boisko_walkower: ["[Rywal nie przyjeżdża|Drużyna rywala nie stawia się na mecz] — [sędzia czeka kwadrans i zamyka protokół|walkower]. {imie} [zamiast meczu robi trening biegowy|grzeje się na darmo|wraca do domu z czystym strojem]."],
  // 27 — sponsorzy
  sponsor_oferta: ["{wlasciciel} [z firmy {firma}|— właściciel firmy {firma} —] [proponuje współpracę|zagaduje po meczu]: {barter} [w zamian za {obowiazek}|, a w zamian {obowiazek}]."],
  sponsor_wpis: ["[Zdjęcie w {firma}|Wizyta w {firma}|Wpis z logo {firma}] — [{imie} uśmiecha się z ladą w tle|klienci proszą o autografy|właściciel wiesza zdjęcie na ścianie]."],
  // 28 — rytuały
  rytual_wykonany: ["[Przed meczem|W szatni] {imie} [{rytual}|robi swoje: {rytual}] — [czuje się pewniej|spokój w głowie|wszystko na swoim miejscu]."],
  rytual_zlamany: ["[Tym razem się nie udało|Coś poszło nie tak]: {zlamanie} — {imie} [nerwowo krąży po szatni|nie może się skupić|powtarza sobie, że to tylko przesąd]."],
  // 29 — szatnia
  konflikt: ["[Na treningu iskrzy|Po gierce robi się nerwowo|W szatni podniesione głosy]: {imie} i {kolega} — [{powod}|poszło o: {powod}]. [Kapitan rozdziela obu|Trener kończy zajęcia wcześniej|Reszta drużyny patrzy w podłogę]."],
  konflikt_koniec: ["{imie} i {kolega} [podają sobie ręce|wyjaśniają sprawę przy kawie|godzą się po meczu] — [kapitan pilnuje, żeby tak zostało|szatnia oddycha z ulgą]."],
  kasa: ["[Kasa drużyny|Zeszyt kar] [idzie na {cel}|finansuje {cel}] — [{kwota} zł z kar przez rundę|uzbierało się {kwota} zł]."],
  // 30 — po 35
  po35: ["[Telefon od kolegi z dawnych lat|Rozmowa po meczu z kibicem-działaczem|Ogłoszenie na tablicy klubu]: {oferta}. [{imie} obiecuje się zastanowić|{imie} uśmiecha się — „jeszcze nie teraz, ale kiedyś czemu nie”|{imie} zapisuje numer telefonu]."],
  dzieci: ["[Trening grupy dzieci|Zajęcia z najmłodszymi] ({kat}): [{dzieci} dzieciaków, pachołki i piłki w siatce|dzieci gonią piłkę jak stado wróbli|rodzice na ławce, {imie} z gwizdkiem]. [Najmłodszy strzela pierwszego gola w życiu|Po treningu wszyscy chcą autograf|Jeden chłopak pyta, czy grał w telewizji]."],
};

function sl(x: Record<string, WartoscSlotu>): Record<string, WartoscSlotu> { return x; }
/** Tekst punktu (ziarno: osoba + okazja). Unikalny w zapisie (strażnik rozmów). */
export function tekstB(s: StanGry, sym: string | string[], ziarno: string, sloty: Record<string, WartoscSlotu>, o: { zapisz?: boolean } = {}): string {
  const czesci = Array.isArray(sym) ? sym : [sym];
  const gen = (p: number) => {
    const g = new Generator({ r: losZ(`zycie|${ziarno}|${p}`), gram: G, sloty: sl(sloty), plecMowiacego: "M", plecAdresata: "M", pamiec: new PamiecFraz(40) });
    return popraw(czesci.map((c) => g.rozwin(`#${c}#`)).filter((t): t is string => !!t).join(" "));
  };
  return tekstRozmowy(s, "zyciePilkarza", ziarno, gen, { zapisz: o.zapisz }).tekst;
}
export const SYMBOLE_B = Object.keys(G);
