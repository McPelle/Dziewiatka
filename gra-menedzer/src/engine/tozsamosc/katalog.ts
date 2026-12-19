// Tożsamość zawodnika — katalogi (opisy własne gry, bez danych udających prawdziwe). Wpływy liczbowe: rdzen.ts / README.md.
import type { Pozycja } from "../types";
import type { CharakterZawodnika, IdCelu, IdCieszynki, IdRytualu, IdStylu, SciezkaKariery, TypAgenta, TypRodziny } from "./typy";

export const CHARAKTERY: { id: CharakterZawodnika; nazwa: string; ikona: string; opis: string; wplyw: string }[] = [
  { id: "lider", nazwa: "Lider", ikona: "🦁", opis: "bierze odpowiedzialność, mówi w szatni, pierwszy do opaski", wplyw: "kapitaństwo +, relacje w szatni +, spokojniejszy ton w mediach" },
  { id: "cichy", nazwa: "Cichy profesjonalista", ikona: "🧘", opis: "mało mówi, dużo trenuje, nie szuka kamer", wplyw: "mniej kartek, skromne wywiady, trochę mniejszy rozgłos" },
  { id: "porywczy", nazwa: "Porywczy", ikona: "🔥", opis: "gra na emocjach — dyskusje z sędzią i gorące wywiady", wplyw: "więcej żółtych kartek, ostrzejszy ton, słabszy kandydat na kapitana" },
  { id: "showman", nazwa: "Showman", ikona: "🎬", opis: "kocha trybuny, kamery i efektowne cieszynki", wplyw: "większy rozgłos i lepsze oferty sponsorów, pewny siebie ton" },
];

export const CIESZYNKI: { id: IdCieszynki; nazwa: string; opis: string; id3d: number }[] = [
  // id3d — najbliższa radość z katalogu meczu 3D (engine/szatnia/cieszynki.ts: 0 w miejscu, 1 narożnik, 2 ławka, 3 ślizg, 4 herb, 5 trybuny)
  { id: "samolot", nazwa: "Samolot", opis: "rozłożone ramiona i lot wzdłuż linii bocznej", id3d: 1 },
  { id: "wslizg", nazwa: "Wślizg na kolanach", opis: "rozpęd i ślizg po murawie z rękami w górze", id3d: 3 },
  { id: "salut", nazwa: "Salut do trybun", opis: "postawa na baczność i salut w stronę kibiców", id3d: 5 },
  { id: "serce", nazwa: "Serce z dłoni", opis: "dłonie złożone w serce nad głową", id3d: 0 },
  { id: "zKolega", nazwa: "Z kolegą", opis: "umówiony gest z asystującym — przybita piątka w podskoku", id3d: 0 },
  { id: "herb", nazwa: "Dłoń na herbie", opis: "dłoń na herbie i pocałunek — dla swoich", id3d: 4 },
  { id: "uciszenie", nazwa: "Palec na ustach", opis: "palec na ustach w stronę trybuny gości", id3d: 1 },
  { id: "dlaRodziny", nazwa: "Dla rodziny", opis: "wskazanie na trybunę, gdzie siedzą bliscy", id3d: 5 },
  { id: "doLawki", nazwa: "Sprint do ławki", opis: "bieg do rezerwowych — gol dla całej drużyny", id3d: 2 },
  { id: "przewrot", nazwa: "Przewrót w przód", opis: "przewrót i wyskok z zaciśniętymi pięściami", id3d: 1 },
];

export const SCIEZKI_KARIERY: { id: SciezkaKariery; nazwa: string; ikona: string; opis: string }[] = [
  { id: "akademia", nazwa: "Wychowanek akademii", ikona: "🎓", opis: "klasyczna droga przez szkolenie klubowe — start bez zmian" },
  { id: "poznyTalent", nazwa: "Późny talent", ikona: "🌱", opis: "do niedawna gra rekreacyjnie; niższy poziom na start, większy zapas rozwoju (amator, od 19 lat)" },
  { id: "powrotZZagranicy", nazwa: "Powrót z zagranicy", ikona: "✈️", opis: "lata w akademii za granicą; lepsze wyszkolenie, mniejszy zapas rozwoju (od 17 lat)" },
];

export const AGENCI: { id: TypAgenta; nazwa: string; ikona: string; opis: string }[] = [
  { id: "chciwy", nazwa: "Chciwy", ikona: "💰", opis: "twardo negocjuje pensję, ale bierze wyższą prowizję" },
  { id: "lojalny", nazwa: "Lojalny", ikona: "🤝", opis: "niższa prowizja, dba o spokój — rzadziej kusi zmianą klubu" },
  { id: "zagraniczny", nazwa: "Z kontaktami za granicą", ikona: "🌍", opis: "częściej przynosi zainteresowanie klubów z zagranicy" },
];

export const RODZINY: { id: TypRodziny; nazwa: string; ikona: string; opis: string }[] = [
  { id: "wsparcie", nazwa: "Wspierająca", ikona: "🏡", opis: "rodzice na trybunach i spokój w domu — morale +" },
  { id: "presja", nazwa: "Presja wyników", ikona: "📣", opis: "w domu liczą się tylko wyniki — częstsze trudne rozmowy" },
  { id: "przeprowadzka", nazwa: "Przeprowadzka", ikona: "📦", opis: "rodzina przeniesie się bliżej klubu — krótsze dojazdy po kilku tygodniach" },
];

export interface EtapCelu { id: string; tekst: string }
export const CELE: { id: IdCelu; nazwa: string; ikona: string; opis: string; etapy: EtapCelu[] }[] = [
  { id: "ekstraklasa", nazwa: "Zagrać w Ekstraklasie", ikona: "🏟", opis: "krok po kroku w górę piramidy", etapy: [
    { id: "senior", tekst: "Debiut w seniorach" }, { id: "iii", tekst: "Gra na szczeblu III ligi lub wyżej" }, { id: "centr", tekst: "Gra na szczeblu centralnym (I–II liga)" }, { id: "ekstra", tekst: "Mecz w Ekstraklasie" }] },
  { id: "kadra", nazwa: "Powołanie do kadry", ikona: "🇵🇱", opis: "orzełek na piersi", etapy: [
    { id: "ovr50", tekst: "OVR co najmniej 50" }, { id: "liga3", tekst: "Gra na szczeblu II ligi lub wyżej" }, { id: "powolanie", tekst: "Pierwsze powołanie (dowolna kadra)" }, { id: "kadraA", tekst: "Powołanie do reprezentacji Polski" }] },
  { id: "gole100", nazwa: "100 goli w karierze", ikona: "⚽", opis: "snajperski dorobek", etapy: [
    { id: "g10", tekst: "10 goli" }, { id: "g25", tekst: "25 goli" }, { id: "g50", tekst: "50 goli" }, { id: "g100", tekst: "100 goli" }] },
  { id: "zagranica", nazwa: "Kariera międzynarodowa", ikona: "✈️", opis: "na radarze Europy", etapy: [
    { id: "agent", tekst: "Umowa z agentem" }, { id: "centr", tekst: "Gra na szczeblu centralnym (I–II liga)" }, { id: "zainteresowanie", tekst: "Oferta klubu z zagranicy" }, { id: "europa", tekst: "Mecz w europejskich pucharach" }] },
  { id: "wierny", nazwa: "Wierny jednemu klubowi", ikona: "🛡", opis: "legenda jednego herbu", etapy: [
    { id: "s3", tekst: "3 sezony w jednym klubie" }, { id: "s5", tekst: "5 sezonów w jednym klubie" }, { id: "s8", tekst: "8 sezonów w jednym klubie" }, { id: "s10", tekst: "10 sezonów i opaska kapitana" }] },
];
/** Nagroda za etap (indeks 0–3): morale, popularność, premia sponsorska (proc.) — model gry. */
export const NAGRODY_ETAPU: { morale: number; pop: number; sponsor: number }[] = [
  { morale: 3, pop: 2, sponsor: 2 }, { morale: 4, pop: 3, sponsor: 3 }, { morale: 5, pop: 4, sponsor: 4 }, { morale: 8, pop: 6, sponsor: 6 },
];

/** Rytuały przedmeczowe (łatka 2.1.11) — opisy własne gry. `tunel` — relacja przed meczem (3. osoba, po nazwisku),
 *  `dzien` — raport dnia kariery zawodnika (2. osoba), `gest3d` — gest przy linii w scenie wyjścia z tunelu
 *  (0 dłoń na piersi, 1 klaśnięcie, 2 pochylenie do murawy, 3 machnięcie do trybun), `opan` — bonus opanowania (rdzen.ts). */
export const RYTUALY: { id: IdRytualu; nazwa: string; ikona: string; tunel: string; dzien: string; gest3d: 0 | 1 | 2 | 3; opan: number }[] = [
  { id: "prawaNoga", nazwa: "Na murawę zawsze prawą nogą", ikona: "👟", tunel: "przy linii zatrzymuje się na pół kroku — na murawę wchodzi prawą nogą, jak zawsze", dzien: "Na murawę wszedłeś prawą nogą — jak przed każdym meczem.", gest3d: 0, opan: 1 },
  { id: "sluchawki", nazwa: "Słuchawki do ostatniej chwili w szatni", ikona: "🎧", tunel: "zdejmuje słuchawki dopiero przy drzwiach szatni — do końca we własnym świecie", dzien: "Słuchawki w szatni do ostatniej chwili — muzyka wycisza głowę przed meczem.", gest3d: 1, opan: 2 },
  { id: "murawa", nazwa: "Dotknięcie murawy i znak na piersi", ikona: "🌱", tunel: "pochyla się, dotyka murawy i kładzie dłoń na piersi", dzien: "Przed pierwszym gwizdkiem dotknąłeś murawy i położyłeś dłoń na piersi.", gest3d: 2, opan: 1 },
  { id: "posilek", nazwa: "Ten sam posiłek przed każdym meczem", ikona: "🍝", tunel: "po tym samym przedmeczowym posiłku co zawsze wygląda na spokojnego", dzien: "Przedmeczowy posiłek — ten sam co zawsze. Żołądek i głowa wiedzą, co je czeka.", gest3d: 0, opan: 1 },
  { id: "skarpety", nazwa: "Najpierw lewy getr, potem prawy", ikona: "🧦", tunel: "jeszcze w tunelu poprawia getry — najpierw lewy, potem prawy", dzien: "Getry zakładane w tej samej kolejności: najpierw lewy, potem prawy.", gest3d: 2, opan: 1 },
  { id: "ostatni", nazwa: "Wychodzi z tunelu jako ostatni", ikona: "🚪", tunel: "czeka, aż wyjdą wszyscy — z tunelu wychodzi jako ostatni", dzien: "Z tunelu wyszedłeś jako ostatni — koledzy już się do tego przyzwyczaili.", gest3d: 3, opan: 1 },
  { id: "niebo", nazwa: "Spojrzenie w niebo i przeżegnanie się", ikona: "🙏", tunel: "przy linii spogląda w niebo i się żegna", dzien: "Przy linii spojrzałeś w niebo i przeżegnałeś się — chwila ciszy przed gwizdkiem.", gest3d: 0, opan: 2 },
  { id: "skok", nazwa: "Skok w tunelu", ikona: "⬆️", tunel: "w tunelu podskakuje kilka razy, jakby wyskakiwał do główki", dzien: "W tunelu kilka wyskoków do główki — nogi gotowe, głowa też.", gest3d: 1, opan: 1 },
  { id: "kibice", nazwa: "Przybicie piątek z kibicami", ikona: "🙌", tunel: "biegnie wzdłuż barierek i przybija piątki z kibicami", dzien: "Przed rozgrzewką przybiłeś piątki z kibicami przy barierkach.", gest3d: 3, opan: 1 },
];
/** Style gry (łatka 2.1.11) — opisy własne gry; liczby wpływu: rdzen.ts WPLYW_STYLU, README.md. `poz` — dozwolone pozycje. */
export const STYLE: { id: IdStylu; nazwa: string; ikona: string; opis: string; wplyw: string; poz: Pozycja[] }[] = [
  { id: "klasyczny", nazwa: "Klasyczny", ikona: "⚖️", opis: "gra według pozycji, bez specjalizacji", wplyw: "bez przesunięć w meczu", poz: ["BR", "OBR", "POM", "NAP"] },
  { id: "drybler", nazwa: "Drybler — jeden na jeden", ikona: "🕺", opis: "szuka pojedynków z piłką przy nodze", wplyw: "częściej drybluje i wymusza faule, trochę więcej strzałów z pola karnego", poz: ["OBR", "POM", "NAP"] },
  { id: "rozgrywajacy", nazwa: "Rozgrywający — podanie otwierające", ikona: "🎯", opis: "widzi podanie, którego nie widzą inni", wplyw: "więcej asyst i kluczowych podań, rzadziej sam kończy akcję", poz: ["BR", "OBR", "POM", "NAP"] },
  { id: "boxToBox", nazwa: "Od pola karnego do pola karnego", ikona: "🔋", opis: "biega za trzech — w obronie i w ataku", wplyw: "więcej odbiorów i strzałów z dystansu, szybciej traci siły", poz: ["OBR", "POM"] },
  { id: "lis", nazwa: "Lis pola karnego", ikona: "🦊", opis: "żyje w polu karnym, mało udziela się w rozegraniu", wplyw: "więcej strzałów z pola karnego i główek, mniej asyst i biegania", poz: ["POM", "NAP"] },
  { id: "odbiorca", nazwa: "Twardy w odbiorze", ikona: "🛡", opis: "wygrywa pojedynki i nie odpuszcza", wplyw: "więcej odbiorów, trochę więcej kartek", poz: ["OBR", "POM"] },
  { id: "staleFragmenty", nazwa: "Specjalista od stałych fragmentów", ikona: "🚩", opis: "rzuty wolne, rożne i karne to jego specjalność", wplyw: "pierwszy do stałych fragmentów (premia do wyboru wykonawcy)", poz: ["OBR", "POM", "NAP"] },
];
/** Czy styl pasuje do pozycji (np. bramkarz nie może być lisem pola karnego). */
export const stylDozwolony = (styl: IdStylu, poz: Pozycja | undefined) => !poz || (STYLE.find((x) => x.id === styl)?.poz.includes(poz) ?? false);

export const nazwaZ = <T extends string>(lista: { id: T; nazwa: string }[], id: T | undefined) => lista.find((x) => x.id === id)?.nazwa ?? "—";
