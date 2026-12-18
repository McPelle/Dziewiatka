// Tożsamość zawodnika — katalogi (opisy własne gry, bez danych udających prawdziwe). Wpływy liczbowe: rdzen.ts / README.md.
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
  { id: "zagranica", nazwa: "Transfer za granicę", ikona: "✈️", opis: "gra w lidze zagranicznej", etapy: [
    { id: "agent", tekst: "Umowa z agentem" }, { id: "centr", tekst: "Gra na szczeblu centralnym (I–II liga)" }, { id: "zainteresowanie", tekst: "Zainteresowanie klubu z zagranicy" }, { id: "wyjazd", tekst: "Transfer do klubu zagranicznego" }] },
  { id: "wierny", nazwa: "Wierny jednemu klubowi", ikona: "🛡", opis: "legenda jednego herbu", etapy: [
    { id: "s3", tekst: "3 sezony w jednym klubie" }, { id: "s5", tekst: "5 sezonów w jednym klubie" }, { id: "s8", tekst: "8 sezonów w jednym klubie" }, { id: "s10", tekst: "10 sezonów i opaska kapitana" }] },
];
/** Nagroda za etap (indeks 0–3): morale, popularność, premia sponsorska (proc.) — model gry. */
export const NAGRODY_ETAPU: { morale: number; pop: number; sponsor: number }[] = [
  { morale: 3, pop: 2, sponsor: 2 }, { morale: 4, pop: 3, sponsor: 3 }, { morale: 5, pop: 4, sponsor: 4 }, { morale: 8, pop: 6, sponsor: 6 },
];

export const RYTUALY: { id: IdRytualu; nazwa: string }[] = [
  { id: "prawaNoga", nazwa: "Na murawę zawsze prawą nogą" }, { id: "sluchawki", nazwa: "Słuchawki do ostatniej chwili w szatni" },
  { id: "murawa", nazwa: "Dotknięcie murawy i znak na piersi" }, { id: "posilek", nazwa: "Ten sam posiłek przed każdym meczem" },
  { id: "skarpety", nazwa: "Najpierw lewy getr, potem prawy" }, { id: "ostatni", nazwa: "Wychodzi z tunelu jako ostatni" },
];
export const STYLE: { id: IdStylu; nazwa: string }[] = [
  { id: "drybler", nazwa: "Drybler — jeden na jeden" }, { id: "rozgrywajacy", nazwa: "Rozgrywający — podanie otwierające" },
  { id: "boxToBox", nazwa: "Od pola karnego do pola karnego" }, { id: "lis", nazwa: "Lis pola karnego" },
  { id: "odbiorca", nazwa: "Twardy w odbiorze" }, { id: "staleFragmenty", nazwa: "Specjalista od stałych fragmentów" },
];

export const nazwaZ = <T extends string>(lista: { id: T; nazwa: string }[], id: T | undefined) => lista.find((x) => x.id === id)?.nazwa ?? "—";
