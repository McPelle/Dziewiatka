// Smaczki osób sztabu — rozbudowa #1153. Kompozycyjnie (rdzeń + wariant + szczegół z liczbą/miejscem), deterministycznie
// z `Los` osoby, z uwzględnieniem szczebla (niższe ligi: praca na pół etatu, wolontariat, „gospodarz obiektu”).
// Bez prawdziwych osób, marek i mediów. Realia (tylko komentarz): kursy UEFA Pro i A prowadzi Szkoła Trenerów PZPN
// (zjazdy w Warszawie i ośrodkach AWF), staże zagraniczne są częścią kursu UEFA Pro (Konwencja Trenerska UEFA).
import type { Los } from "../generatorSwiata/los";
import { odm } from "../losuj";
import type { CzlonekSztabu, RolaPersonelu, Smaczek } from "./typy";

const LIGI_STAZU = ["w klubie Bundesligi", "w klubie Serie A", "w klubie holenderskiej Eredivisie", "w klubie portugalskiej Primeira Liga", "w klubie duńskiej Superligi", "w akademii klubu belgijskiej ekstraklasy", "w klubie austriackiej Bundesligi", "w klubie czeskiej ligi"];
const ZAWODY = ["nauczyciel WF w szkole podstawowej", "strażak w państwowej straży pożarnej", "policjant z drogówki", "listonosz", "kierowca w gminnym przedsiębiorstwie komunalnym", "pracownik zakładu produkcyjnego na zmiany", "właściciel warsztatu samochodowego", "księgowy w spółdzielni", "rolnik", "instruktor na basenie miejskim"];
const DOJAZD = ["autem z sąsiedniego powiatu", "rowerem — „bo zdrowiej”", "pociągiem regionalnym, z przesiadką", "busem kolegi z pracy", "skuterem, także w listopadzie"];

const TRENERSKIE = new Set<RolaPersonelu>(["asystent", "asystent2", "trenerIndywidualny", "trenerSfg", "trenerRozwoju", "kondycja", "kondycja2", "analityk", "analitykDanych"]);

/** Dodatkowe smaczki (0–2) dla osoby. `juz` — kody już nadane (bez powtórzeń). */
export function smaczkiRozbudowy(rola: RolaPersonelu, c: CzlonekSztabu, los: Los, poziom: number, sezon: number, juz: string[], klubNazwa = ""): Smaczek[] {
  const out: Smaczek[] = [];
  const K = c.plec === "K";
  const a = (m: string, k: string) => (K ? k : m);
  const dodaj = (s: Smaczek | null | undefined) => { if (s && !juz.includes(s.kod) && !out.some((x) => x.kod === s.kod)) out.push(s); };
  const niskie = poziom >= 5;

  // — rolowe —
  switch (rola) {
    case "fizjo": case "fizjo2": case "masazysta":
      if ((c.atr.man ?? c.atr.mas ?? 0) >= 15 || (c.atr.zrek ?? 0) >= 15) dodaj({ kod: "zlotaReka", opis: `W szatni mówią na ${a("niego", "nią")} „złota ręka” — ${los.z(["naciągnięcie dwójki głowy rozmasowuje w dwa dni", "zawodnicy innych klubów dzwonią po kryjomu po radę", "nawet kapitan rywali prosił kiedyś o kinesiotaping w przerwie"])}.` });
      break;
    case "asystentBramkarzy": case "bramkarzyAkademii":
      dodaj(los.z([
        { kod: "rekawice", opis: `Na zajęcia zakłada swoje stare rękawice z czasów gry — „mają dobre wspomnienia”. Łaty na wnętrzu ${a("sam przyszywał", "sama przyszywała")}.` },
        { kod: "maszyna", opis: "Wyrzutnię piłek kupił z własnych pieniędzy na portalu ogłoszeniowym — strzela krzywo, „ale tak jak w meczu”." },
        { kod: "tenis", opis: "Rozgrzewkę bramkarzy zaczyna od piłek tenisowych o ścianę — 200 odbić, bez wyjątków." },
      ]));
      break;
    case "kondycja2":
      dodaj(los.z([
        { kod: "schody", opis: "W hotelu przed meczem zakazuje windy — „schody to też rozgrzewka”." },
        { kod: "wagaRano", opis: "Ważenie w poniedziałek o 8:00. Kto spóźniony, robi dodatkowe interwały." },
        { kod: "fotokomorki", opis: `Fotokomórki do pomiaru sprintu nosi w bagażniku od ${los.int(4, 12)} lat — każdy wynik zapisuje w zeszycie, nie w komputerze.` },
      ]));
      break;
    case "analitykDanych":
      dodaj(los.z([
        { kod: "model", opis: `Ma własny model goli oczekiwanych — arkusz nazwany imieniem ${a("jego", "jej")} kota.` },
        { kod: "kawa", opis: `Na odprawie zawsze z kubkiem kawy i laptopem z naklejką klubu sprzed ${los.int(3, 9)} sezonów.` },
        { kod: "heatmapa", opis: "Pokazuje trenerowi mapy ciepła tak długo, aż trener przestaje mówić „ale ja to widziałem z ławki”." },
      ]));
      break;
    case "trenerSfg":
      dodaj({ kod: "zeszytSfg", opis: `Ma zeszyt z ${los.int(60, 180)} wariantami rożnych — każdy nazwany od polskiego miasta. „Kraków” to krótko na pierwszy słupek.` });
      break;
    case "trenerIndywidualny":
      dodaj(los.z([
        { kod: "sto", opis: "Po treningu zostaje z napastnikami na „setkę” — sto strzałów, dopóki nie zgaśnie oświetlenie." },
        { kod: "slabaNoga", opis: "Każdy jego podopieczny przez miesiąc podaje tylko słabszą nogą — nawet w grze na dwa dotknięcia." },
      ]));
      break;
    case "trenerRozwoju":
      dodaj({ kod: "zeszytWychowankow", opis: `Prowadzi zeszyt z nazwiskami wszystkich wychowanków, którzy zadebiutowali w seniorach — ostatnio ${odm(los.int(3, 18), "nazwisko", "nazwiska", "nazwisk")} w ${odm(los.int(4, 10), "sezonie", "sezonach", "sezonach")}.` });
      break;
    case "ortopeda":
      dodaj(los.z([
        { kod: "poczekalnia", opis: "W poczekalni jego gabinetu wisi koszulka z podpisami całej drużyny — „za kolano kapitana”." },
        { kod: "rezonans", opis: "Załatwia rezonans w 24 godziny — „znajomości z czasów rezydentury”." },
      ]));
      break;
    case "kucharz":
      dodaj(los.z([
        { kod: "rosol", opis: `Rosół w piątek, makaron w sobotę — od ${odm(los.int(6, 25), "roku", "lat", "lat")}. Trenerzy się zmieniają, menu nie.` },
        { kod: "nalesniki", opis: "Po wygranej na wyjeździe w autokarze czekają naleśniki z serem. Po porażce — kanapki." },
        { kod: "dietetyk", opis: "Z dietetykiem prowadzi cichą wojnę o masło. Na razie remis." },
      ]));
      break;
    case "kierowca":
      dodaj(los.z([
        { kod: "punktualny", opis: `Od ${odm(los.int(5, 20), "roku", "lat", "lat")} ani jednego spóźnienia. Jak mówi „wyjazd 7:00”, to o 7:00 autokar już skręca za rondem.` },
        { kod: "muzyka", opis: "W autokarze rządzi zasada: po zwycięstwie muzyka wybiera kapitan, po porażce — cisza i radio z wiadomościami." },
        { kod: "skroty", opis: "Zna każdy objazd w województwie — raz ominął korek polną drogą i drużyna zdążyła na rozgrzewkę." },
      ]));
      break;
    case "teamManager":
      dodaj({ kod: "hotele", opis: `Ma w telefonie numery do recepcji ${los.int(25, 70)} hoteli w Polsce i wie, w którym są za krótkie łóżka dla bramkarzy.` });
      break;
    case "analitykRynku":
      dodaj({ kod: "podglad", opis: `Ogląda ${los.int(25, 60)} meczów tygodniowo na przyspieszonym podglądzie — twierdzi, że „przy 1,5× widać, kto nie wraca do obrony”.` });
      break;
    case "spiker":
      dodaj({ kod: "okrzyk", opis: `Ma swój okrzyk po golu dla gospodarzy, który kibice znają od ${odm(los.int(5, 25), "roku", "lat", "lat")} — nazwiska strzelców przeciąga do końca oddechu.` });
      break;
    case "organizatorMeczu":
      dodaj({ kod: "lista", opis: `Lista kontrolna dnia meczowego ma ${odm(los.int(80, 160), "punkt", "punkty", "punktów")}. Punkt pierwszy: „sprawdzić, czy siatki w bramkach nie mają dziur”.` });
      break;
    case "ochronaDzieci":
      dodaj({ kod: "szkolenia", opis: "Każdy nowy trener akademii przechodzi u niej szkolenie z ochrony małoletnich, zanim poprowadzi pierwszy trening." });
      break;
    case "kitman":
      if (los.szansa(0.4)) dodaj({ kod: "przesadSkarpety", opis: "Ma przesąd: komplet meczowy wykłada zawsze lewą ręką, a getry zwija od pięty. Po porażce zmienia proszek do prania." });
      break;
  }

  // — trener bramkarzy z przeszłością w młodzieżowej reprezentacji (etap 2; gościnny trening: zycieSmaczki.ts) —
  if (rola === "bramkarzy" && poziom <= 5 && los.szansa(poziom <= 2 ? 0.3 : 0.15)) dodaj({ kod: "reprezentant", opis: `Za młodu ${a("bronił", "broniła")} w młodzieżowej reprezentacji Polski (${los.z(["U-17", "U-19", "U-21", "U-18 i U-19", "U-20"])}) — w kanciapie wisi oprawiona bluza z orzełkiem, a ${a("jego", "jej")} bramkarze wiedzą, że „na zgrupowaniu nikt nie narzekał na zimną wodę”.` });
  // — były zawodnik klubu (asystenci, trenerzy, kierownik) —
  if ((rola === "asystent" || rola === "asystent2" || rola === "trenerIndywidualny" || rola === "trenerRozwoju" || rola === "kierownik") && !c.byly && los.szansa(niskie ? 0.45 : 0.25)) {
    const doR = sezon - los.int(2, Math.max(3, c.wiek - 32)); const od = doR - los.int(3, 11);
    if (od > sezon - c.wiek + 16) {
      const poz = los.z(["OBR", "POM", "NAP"] as const);
      c.byly = { klub: klubNazwa, pozycja: poz, od, do: doR, mecze: (doR - od) * los.int(12, 28) };
      dodaj({ kod: "bylyZawodnik", opis: `Grał${a("", "a")} w klubie w latach ${od}–${doR} jako ${poz === "OBR" ? "obrońca" : poz === "POM" ? "pomocnik" : "napastnik"} — ${odm(c.byly.mecze, "mecz", "mecze", "meczów")}. Starsi kibice wciąż pamiętają ${a("jego", "jej")} gola w derbach.` });
    }
  }
  // — praca na pół etatu / wolontariat w niższych ligach —
  if (niskie && (c.forma === "spolecznie" || c.forma === "zaMecz" || c.forma === "zlecenie" || c.forma === "dyzur") && los.szansa(0.55)) {
    dodaj({ kod: "polEtatu", opis: `Na co dzień ${los.z(ZAWODY)}; do klubu dojeżdża ${los.z(DOJAZD)} — na treningi wtorek i czwartek, w niedzielę mecz.` });
  }
  // — staż zagraniczny w przeszłości (kadra trenerska wyższych lig) —
  if (TRENERSKIE.has(rola) && poziom <= 3 && c.kw >= 3 && los.szansa(0.3)) dodaj({ kod: "stazZagr", opis: `Był${a("", "a")} na stażu ${los.z(LIGI_STAZU)} — przywiózł zeszyt ćwiczeń i nawyk analizowania każdego treningu wideo.` });
  // — absolwent kursu UEFA Pro / A —
  if ((rola === "asystent" || rola === "asystent2") && c.kw >= 5 && los.szansa(0.5)) dodaj({ kod: "dyplomPro", opis: `Kurs UEFA Pro skończył${a("", "a")} w Szkole Trenerów PZPN — praca dyplomowa o ${los.z(["pressingu po stracie piłki", "budowaniu gry od bramkarza", "periodyzacji obciążeń w tygodniu z dwoma meczami", "przejściu juniora do seniorów"])}.` });
  // — wnuk/wnuczka prezesa (niższe ligi: kierownik, team manager, kitman, spiker) —
  if ((rola === "kierownik" || rola === "kitman" || rola === "spiker" || rola === "teamManager") && poziom >= 3 && los.szansa(0.12)) dodaj({ kod: "wnukPrezesa", opis: `${K ? "Wnuczka" : "Wnuk"} prezesa — w klubie wszyscy to wiedzą i nikt o tym nie mówi głośno. Do pracy przykłada się jednak bardziej, niż zakładali złośliwi.` });
  // — legenda klubu w sztabie (długi staż) —
  if (sezon - c.od >= 18 && !juz.includes("wierny") && los.szansa(0.5)) dodaj({ kod: "legenda", opis: `W klubie od ${c.od} r. — ${a("przeżył", "przeżyła")} awanse, spadki i ${los.int(5, 14)} trenerów. Kibice witają ${a("go", "ją")} brawami przy wyjściu na rozgrzewkę.` });
  return out.slice(0, 2);
}
