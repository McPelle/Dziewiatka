// Ciekawostki na ekranie ładowania — sprawdzone, powszechnie znane fakty o polskiej piłce i przepisach gry
// (historia reprezentacji, wielkie mecze, wymiary boiska, przepisy IFAB), plus ogólne ciekawostki z data/ciekawostki.ts
// bez wpisów kibicowskich (oprawy, podziały miast) — na ekranie ładowania mają być fakty, które zna każdy kibic.
// Bez źródeł w UI (źródła: historia PZPN, Przepisy Gry IFAB 2025/26 — tylko w tym komentarzu).
import { CIEKAWOSTKI } from "../../data/ciekawostki";

export const FAKTY_LADOWANIA: readonly string[] = [
  "Polski Związek Piłki Nożnej powstał w grudniu 1919 roku w Krakowie.",
  "Pierwszy oficjalny mecz reprezentacja Polski rozegrała 18 grudnia 1921 roku w Budapeszcie — z Węgrami przegrała 0:1.",
  "Pierwsze zwycięstwo reprezentacji Polski: 2:1 ze Szwecją w Sztokholmie w 1922 roku.",
  "Polska zdobyła złoto olimpijskie w Monachium (1972), a srebro w Montrealu (1976) i Barcelonie (1992).",
  "Kazimierz Górski poprowadził Polskę do olimpijskiego złota w 1972 roku i do 3. miejsca na mundialu 1974.",
  "Awans na mundial 1974 Polska wywalczyła remisem 1:1 z Anglią na Wembley w październiku 1973 roku.",
  "Na mundialu 1974 Jan Tomaszewski obronił dwa rzuty karne — w meczach ze Szwecją i z RFN.",
  "Mecz z RFN na mundialu 1974 przeszedł do historii jako „mecz na wodzie” — murawa we Frankfurcie była zalana po ulewie.",
  "Antoni Piechniczek był selekcjonerem drużyny, która zajęła 3. miejsce na mundialu 1982 w Hiszpanii.",
  "Górnik Zabrze zagrał w finale Pucharu Zdobywców Pucharów 1970 — z Manchesterem City przegrał 1:2 w Wiedniu.",
  "Ernest Pohl jest rekordzistą ekstraklasy pod względem liczby strzelonych goli — 186.",
  "Zbigniew Boniek wygrał z Juventusem Puchar Europy Mistrzów Klubowych w 1985 roku.",
  "Na Euro 2016 Polska doszła do ćwierćfinału i odpadła z Portugalią dopiero po rzutach karnych.",
  "Euro 2012 rozegrano w Polsce na stadionach w Warszawie, Gdańsku, Poznaniu i Wrocławiu.",
  "Bramka ma 7,32 m szerokości i 2,44 m wysokości — to 8 jardów na 8 stóp.",
  "Pole karne sięga 16,5 m od linii bramkowej — stąd potoczna „szesnastka”.",
  "Piłka meczowa (rozmiar 5) ma obwód od 68 do 70 cm.",
  "Spalonego nie ma przy wrzucie z autu, rzucie od bramki i rzucie rożnym.",
  "Przy rzucie karnym bramkarz musi w chwili strzału mieć choć część jednej stopy na linii bramkowej lub nad nią.",
  "Mecz nie może się rozpocząć ani toczyć dalej, gdy drużyna ma mniej niż siedmiu zawodników.",
  "Przy rzucie od bramki piłka jest w grze, gdy zostanie kopnięta i wyraźnie się poruszy — nie musi już opuścić pola karnego.",
  "Żółte i czerwone kartki pojawiły się na mistrzostwach świata w 1970 roku w Meksyku.",
  "Bramkarz nie może dotknąć ręką piłki celowo zagranej do niego nogą przez partnera z drużyny.",
  "Trener Ekstraklasy musi mieć licencję UEFA Pro — to najwyższy stopień licencji trenerskiej.",
  "Mecz Pucharu Polski rozstrzyga się w jednym spotkaniu: przy remisie jest dogrywka, a potem rzuty karne.",
  "W polskiej piramidzie ligowej klubowe rezerwy nie mogą grać w tej samej ani w wyższej klasie niż pierwsza drużyna.",
];

const KIBICOWSKIE = /kibic|opraw|fan club|ultras|zgod|bastion|dzielnic|pozdrawia/i;
/** Pula ciekawostek ekranu ładowania (fakty + ogólne ciekawostki gry bez wątków kibicowskich). */
export function pulaLadowania(): string[] {
  return [...FAKTY_LADOWANIA, ...CIEKAWOSTKI.filter((c) => !KIBICOWSKIE.test(c) && c.length <= 170)];
}
/** Kolejne ciekawostki bez powtórzeń w obrębie sesji (start z losowego miejsca). */
let kursor = -1;
export function nastepnaCiekawostka(): string {
  const p = pulaLadowania();
  if (kursor < 0) kursor = Math.floor(Math.random() * p.length);
  const krok = [7, 11, 13, 17].find((k) => p.length % k !== 0) ?? 1; // krok względnie pierwszy z długością puli — przeskakuje tematy, obiega całą pulę
  kursor = (kursor + krok) % p.length;
  return p[kursor];
}
