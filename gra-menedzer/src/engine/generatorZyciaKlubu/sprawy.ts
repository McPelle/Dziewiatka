// Sprawy dnia — codzienne życie klubu, kompozycyjnie (osoba × czynność × szczegół × komplikacja × kontekst dnia),
// więc nie ma skończonej listy tekstów. Zależą od szczebla (w klasie B koszenie trawy, pranie strojów, zbiórki, festyny,
// praca zawodników na zmiany i dojazdy; wyżej media, akademia, sponsorzy, licencje), pory roku, pogody, dnia tygodnia,
// meczu, pieniędzy i ludzi (charakter z DNA). Deterministyczne: (klub, dzień) → zawsze te same sprawy.
// Uwaga: sprawy dnia NIE zmieniają stanu gry (to tło) — skutki mają tylko wydarzenia i decyzje.
import { mediaKlubu, faktyKlubu, branzaRegionu } from "../generatorSwiata/fakty";
import { narzKlubu, imieINazwisko, dopOsoby } from "../odmiana";
import { Los } from "../generatorSwiata/los";
import { firmaLokalna } from "../generatorFinansow";
import { profilPoza } from "../generatorTreningu/frekwencja";
import type { StanGry, Zawodnik } from "../types";
import { kwota, skalaKwot, zl } from "./kontekst";
import { najostrzejszyKonflikt, NAZWA_RELACJI } from "./relacje";
import type { KategoriaSprawy, KontekstZycia, OsobaKlubu, RolaZycia, SprawaDnia, StanZyciaKlubu, SzczebelZycia } from "./typy";

// ——— pomocniki językowe ———
/** Forma czasownika wg płci osoby: cz(o, "skosił", "skosiła"). */
/** „z”/„ze” przed narzędnikiem (ze Śląskiem, ze Stalą, ze Zniczem, ze Wisłą). */
const zZe = (n: string) => (/^(s|z|ś|ź|ż)[^aeiouyąęó]/i.test(n) || /^wsz|^wz|^mn/i.test(n) ? `ze ${n}` : `z ${n}`);
export const cz = (o: { plec: "M" | "K" } | undefined, m: string, k: string) => (o?.plec === "K" ? k : m);
const DNI_W = ["w poniedziałek", "we wtorek", "w środę", "w czwartek", "w piątek", "w sobotę", "w niedzielę"];
const wDzien = (i: number) => DNI_W[((i % 7) + 7) % 7];
const odm = (n: number, a: string, b: string, c: string) => { const m10 = n % 10, m100 = n % 100; return `${n} ${n === 1 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c}`; };
const duza = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const gora = (sz: SzczebelZycia) => sz === "elita" || sz === "centralny";
const dol = (sz: SzczebelZycia) => sz === "gminny" || sz === "regionalny";

interface Ludzie { o: OsobaKlubu[]; rola: (r: RolaZycia) => OsobaKlubu | undefined; jeden: (r: RolaZycia[], los: Los) => OsobaKlubu | undefined; kadra: Zawodnik[]; s: StanGry; st?: StanZyciaKlubu | null }
type Wynik = { tekst: string; osoby?: OsobaKlubu[]; waga?: 1 | 2 | 3 } | null;
interface Szablon { kod: string; kat: KategoriaSprawy; ikona: string; waga: (c: KontekstZycia, L: Ludzie) => number; tekst: (c: KontekstZycia, L: Ludzie, los: Los) => Wynik }

const sezonTrawy = (c: KontekstZycia) => c.miesiac >= 4 && c.miesiac <= 10;
const zima = (c: KontekstZycia) => c.miesiac === 12 || c.miesiac <= 2;
const mokro = (c: KontekstZycia) => c.pogoda.opad >= 0.5 || c.pogoda.kod === "deszcz" || c.pogoda.kod === "ulewa";
const poMeczu = (c: KontekstZycia) => c.dzienTyg === 0 || (c.dzienTyg === 6 && c.dniDoMeczu == null);
const przedMeczem = (c: KontekstZycia) => c.dniDoMeczu === 1;
const meczDzis = (c: KontekstZycia) => c.dniDoMeczu === 0;
/** „Gmina Kołbaskowo” → „gminy Kołbaskowo”, „Gmina i Miasto X” → „gminy i miasta X”, „Miasto X” → „miasta X”. */
const gminaD = (g: string) => g.replace(/^Gmina i Miasto /, "gminy i miasta ").replace(/^Gmina /, "gminy ").replace(/^Miasto /, "miasta ");
const kasaCienka = (c: KontekstZycia) => c.kasa < 5000 * skalaKwot(c.poziom);

const SZABLONY: Szablon[] = [
  // ——— OBIEKT ———
  { kod: "koszenie", kat: "obiekt", ikona: "stadion", waga: (c) => (sezonTrawy(c) && !mokro(c) && c.pogoda.temp > 6 ? (c.szczebel === "elita" ? 1.2 : 2.4) : 0),
    tekst: (c, L, los) => {
      const g = L.rola("gospodarz"); if (!g) return null;
      if (c.szczebel === "elita") return { tekst: `${duza(g.potocznie)} i ekipa greenkeeperów: koszenie na ${los.int(24, 28)} mm, ${los.z(["wertykulacja pola karnego", "dosiew w bramkach", "nawożenie dolistne", "lampy doświetlające nad cieniem trybuny przez całą noc"])}. ${los.z(["Pomiar twardości murawy w normie.", "Czujniki wilgotności pokazują optimum.", "Trener dostał raport o stanie boiska przed treningiem taktycznym."])}`, osoby: [g] };
      const sprzet = c.szczebel === "gminny" ? los.z(["traktorek-kosiarka kupiony z ogłoszenia", "kosiarka pożyczona od sołtysa", "stary traktorek, który odpala tylko on", "kosiarka spalinowa i dwie kanistry benzyny"]) : c.szczebel === "regionalny" ? los.z(["kosiarka samojezdna", "traktorek z koszem", "kosiarka bębnowa z drugiej ręki"]) : los.z(["kosiarka bębnowa", "kosiarka z gminnego zakładu komunalnego", "nowa kosiarka z dotacji"]);
      const komp = los.z([
        `${cz(g, "Paliwo kupił", "Paliwo kupiła")} za swoje — rozliczy „kiedyś”.`, "Przy bramce od strony lasu znów kretowiska — trzeba będzie zasypać i ubić.",
        "Nóż trafił na kamień, więc pół godziny ostrzenia na kolanie.", "Skończyła się żyłka w podkaszarce, więc brzegi przy ogrodzeniu poczekają do jutra.",
        "Trawa po ostatnim deszczu wyskoczyła jak szalona.", "Sąsiad zza płotu znów pyta, czy można kosić „nie o siódmej rano”.", "Na środku boiska wyłysiało — mówi, że to przez treningi w jednym miejscu.",
        "Pas przy ławkach rezerwowych przycięty na krótko — „żeby sędzia nie miał się do czego przyczepić”.",
      ]);
      return { tekst: `${duza(g.potocznie)} ${cz(g, "skosił", "skosiła")} główną płytę (${sprzet}). ${komp}`, osoby: [g] };
    } },
  { kod: "linie", kat: "obiekt", ikona: "ekierka", waga: (c) => (przedMeczem(c) && c.uSiebie ? 3 : 0),
    tekst: (c, L, los) => {
      const l = L.rola("linie") ?? L.rola("gospodarz"); if (!l) return null;
      if (gora(c.szczebel)) return { tekst: `Przygotowanie stadionu na jutro: ${los.z(["malowanie linii farbą", "nowe siatki w bramkach", "sprawdzenie telebimu i nagłośnienia", "próba oświetlenia"])}, ${los.z(["odbiór sektora gości przez kierownika ds. bezpieczeństwa", "przegląd bramek wejściowych", "test kołowrotków i czytników karnetów"])}. ${duza(l.potocznie)} ${cz(l, "melduje", "melduje")}: wszystko gotowe.`, osoby: [l] };
      return { tekst: `${duza(l.potocznie)} ${los.z(["od rana z malowarką", "wapnem i sznurkiem", "z malowarką i taśmą mierniczą"])} — linie na jutro ${los.z(["gotowe", "jak spod linijki", "prawie proste („pole karne ma swoje 16,5 metra, sprawdzone krokami”)"])}. ${los.z(["Chorągiewki wbite, siatki w bramkach naprawione trytytkami.", "Jedna siatka w bramce dziurawa — przewiązana sznurkiem do snopowiązałki.", "Brakuje jednej chorągiewki rożnej — będzie kij od szczotki z czerwoną taśmą, jak w zeszłym roku.", "Ławki rezerwowych wyszorowane, numery na tablicy wyników ręcznie wsunięte."])}`, osoby: [l] };
    } },
  { kod: "murawaMokra", kat: "obiekt", ikona: "ostrzezenie", waga: (c) => (mokro(c) && !zima(c) ? 2.2 : c.pogoda.temp < -2 ? 1.4 : 0),
    tekst: (c, L, los) => {
      const g = L.rola("gospodarz"); if (!g) return null;
      if (c.murawa === "podgrzewana" || c.szczebel === "elita") return { tekst: `${c.pogoda.temp < 0 ? "Mróz" : "Ulewa"} nad stadionem — ${los.z(["włączone podgrzewanie murawy", "plandeki na polach karnych", "drenaż pracuje na pełnych obrotach"])}. ${duza(g.potocznie)} ${cz(g, "prosi", "prosi")}, by ${los.z(["trening odbył się na bocznym boisku", "pierwsza drużyna nie wchodziła na płytę do czwartku", "rozruch zrobić na sztucznej nawierzchni", "ograniczyć gierki na głównej płycie"])}.`, osoby: [g] };
      const t = c.pogoda.temp < 0 ? `Boisko zmrożone na kość — ${g.potocznie} ${cz(g, "zakazał", "zakazała")} treningu na głównej płycie.` : `Po ${los.z(["nocnej ulewie", "całodziennym deszczu", "burzy"])} woda stoi ${los.z(["w polu karnym od strony szatni", "przy chorągiewce rożnej", "na środku boiska"])} — ${g.potocznie} ${cz(g, "zamknął", "zamknęła")} główną płytę „do odwołania”.`;
      return { tekst: `${t} ${los.z(["Trening przeniesiony na orlik przy szkole.", "Drużyna potrenuje na bocznym boisku — jak co roku jesienią.", "Trener negocjuje chociaż pół boiska na gierkę.", "Zostaje sala gimnastyczna w szkole — wynajęta na półtorej godziny."])}`, osoby: [g], waga: 2 };
    } },
  { kod: "usterka", kat: "obiekt", ikona: "zebatka", waga: (c) => (c.szczebel === "elita" ? 0.7 : 1.6),
    tekst: (c, L, los) => {
      const fachowiec = L.o.find((o) => o.zawod && /hydraulik|elektryk|mechanik|stolarz|murarz|ślusarz|spawacz|przedsiębiorca budowlany/.test(o.zawod));
      const g = L.rola("gospodarz");
      const [co, zen] = los.z<[string, boolean]>(gora(c.szczebel)
        ? [["jedna z lamp masztu oświetleniowego", true], ["bramka obrotowa przy sektorze C", true], ["klimatyzacja w szatni gości", true], ["nagłośnienie na trybunie wschodniej", false], ["winda dla osób z niepełnosprawnościami", true], ["kamera monitoringu przy kasach", true]]
        : [["bojler w szatni gospodarzy", false], ["zamek w drzwiach szatni gości", false], ["jeden z pryszniców", false], ["piłkochwyt za bramką od strony drogi", false], ["zadaszenie ławki rezerwowych", false], ["ogrodzenie przy wejściu", false], ["pompa do podlewania", true], ["spłuczka w toalecie przy trybunie", true], ["skrzynka elektryczna przy wiacie", true], ["tablica wyników (świeci tylko połowa cyfr)", true]]);
      const koszt = kwota((gora(c.szczebel) ? (c.poziom <= 2 ? 6000 : 2500) : 300 * skalaKwot(c.poziom)) * (0.6 + los.f()));
      const kto = fachowiec && dol(c.szczebel) ? `${duza(fachowiec.potocznie)} (z zawodu ${fachowiec.zawod}) ${cz(fachowiec, "obiecał", "obiecała")} naprawić po pracy — za materiały ok. ${zl(koszt)}.`
        : gora(c.szczebel) ? `Serwis przyjedzie ${wDzien(c.dzienTyg + 1)}; koszt ok. ${zl(koszt)}.` : `${g ? duza(g.potocznie) : "Gospodarz"} ${g ? cz(g, "szuka", "szuka") : "szuka"} fachowca „po znajomości”; wycena ${zl(koszt)}.`;
      return { tekst: `Awaria: ${co} — ${los.z([zen ? "odmówiła posłuszeństwa" : "odmówił posłuszeństwa", "znów nawala", "do wymiany", "do pilnej naprawy"])}. ${kto}`, osoby: [fachowiec ?? g].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "sprzatanie", kat: "obiekt", ikona: "dom", waga: (c) => (poMeczu(c) && !gora(c.szczebel) ? 1.8 : 0),
    tekst: (c, L, los) => {
      const w = L.jeden(["wolontariusz", "dzialacz"], los); const g = L.rola("gospodarz");
      return { tekst: `Sprzątanie po meczu: ${w ? w.potocznie : "wolontariusze"} i ${g?.potocznie ?? "gospodarz"} ${los.z(["zebrali trzy worki butelek zza bramki", "zamietli trybunę i wynieśli śmieci", "posprzątali szatnię gości („zostawili błoto do kostek”)", "zwinęli siatki i schowali chorągiewki"])}. ${los.z(["Pan z bufetu oddał niesprzedane bułki do schroniska.", "Ktoś zostawił na ławce kurtkę — wisi w szatni, właściciel się znajdzie.", "Znaleziono klucze do auta — informacja poszła na fanpage.", "Obyło się bez zniszczeń."])}`, osoby: [w, g].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "zimaObiekt", kat: "obiekt", ikona: "dom", waga: (c) => (zima(c) && !gora(c.szczebel) ? 1.6 : 0),
    tekst: (c, L, los) => {
      const g = L.rola("gospodarz"); const sk = L.rola("skarbnik");
      return { tekst: los.z([
        `Zima w klubie: ${g?.potocznie ?? "gospodarz"} dogrzewa szatnię piecykiem — ${sk?.plec === "K" ? "skarbniczka" : "skarbnik"} już liczy, ile wyjdzie za prąd.`,
        `Grafik hali na zimę: ${los.z(["drużyna seniorów", "seniorzy", "pierwsza drużyna"])} ma salę w ${los.z(["szkole", "hali gminnej", "gimnazjum w sąsiedniej wsi", "szkole podstawowej"])} ${wDzien(1 + (c.nr % 3))} i ${wDzien(4)} od ${los.int(18, 20)}:${los.z(["00", "30"])} — wynajem ${zl(kwota(120 * skalaKwot(c.poziom) * (3 + los.f() * 2)))} miesięcznie.`,
        `${duza(g?.potocznie ?? "gospodarz")} i ${los.z(["dwóch zawodników", "trzech juniorów", "kilku ochotników"])} ${los.z(["odśnieżyli orlik przy szkole", "odgarnęli śnieg z boiska ze sztuczną trawą", "posypali piaskiem dojście do szatni"])} — ${los.z(["można grać w środę wieczorem", "trening się odbędzie", "na jutro zapowiadają kolejne opady", "gmina obiecała pług na przyszły raz"])}.`,
        `${los.z(["Woda w szatni zakręcona na zimę", "Rury w szatni spuszczone na zimę", "Zawór główny w budynku klubowym zakręcony"])}, ${los.z(["żeby nie popękały przy mrozie", "bo zeszłej zimy pękło kolanko", "po tym, jak w nocy było minus " + los.int(8, 19)])} — ${los.z(["prysznic dopiero od marca", "zawodnicy myją się w domu", "na sparingi wynajęta szatnia w szkole", g ? `klucz do zaworu ma tylko ${g.potocznie}` : "klucz do zaworu ma tylko gospodarz"])}.`,
        `${duza(g?.potocznie ?? "Gospodarz")} ${cz(g, "odgarnia", "odgarnia")} śnieg z ${los.z(["dojścia do szatni", "trybunki", "parkingu", "boiska bocznego"])} — ${los.z(["łopatą, bo pług gminy jeździ tylko po drodze", "pożyczonym od sąsiada odśnieżaczem", "z pomocą dwóch juniorów", "o szóstej rano, przed pracą"])}.`,
      ]), osoby: [g].filter(Boolean) as OsobaKlubu[] };
    } },
  // ——— SPRZĘT ———
  { kod: "pranie", kat: "sprzet", ikona: "koszulka", waga: (c) => (poMeczu(c) || c.dzienTyg === 0 ? 2.6 : c.dzienTyg === 1 ? 0.8 : 0.15),
    tekst: (c, L, los) => {
      const p = L.rola("stroje") ?? L.rola("kitman") ?? L.rola("kierownik"); if (!p) return null;
      if (c.szczebel === "elita") return { tekst: `${duza(p.potocznie)}: ${los.z(["trzy komplety po meczu w pralni", "nowa dostawa koszulek z naszywkami ligi", "drukowanie nazwisk dla nowego zawodnika", "odliczanie skarpet — dwie pary znowu „zniknęły” w autokarze"])}. ${los.z(["Magazyn sprzętu zinwentaryzowany.", "Buty do kalibracji korków przed meczem na sztucznej murawie.", "Rękawice bramkarskie — nowy model do testów."])}`, osoby: [p] };
      const gdzie = los.z(["w klubowej pralce, która „ma swoje lata”", "u siebie w domu — klubowa pralka znów nie wiruje", "w pralce kupionej ze zbiórki", "w dwóch turach, bo bęben mieści tylko pół kompletu"]);
      const komp = los.z(["Plamy z trawy na spodenkach bramkarza nie schodzą.", "Brakuje jednej pary getrów — ktoś zabrał „do prania” i zapomniał.", "Numer 7 zaczyna się odklejać — trzeba przyprasować.", "Stroje schną w kotłowni na sznurku.", "Koszulki pierze w 40 stopniach — „w sześćdziesiątce herb by się rozpłynął”.", "Na jednej koszulce dziura po korku — zaszyta.", `Komplet ${los.z(["wyjazdowy", "domowy", "rezerwowy"])} wisi na płocie i suszy się na wietrze.`]);
      return { tekst: `${duza(p.potocznie)} ${cz(p, "wyprał", "wyprała")} komplet po meczu ${gdzie}. ${komp}`, osoby: [p] };
    } },
  { kod: "pilki", kat: "sprzet", ikona: "pilka", waga: (c) => (c.okres ? 0.6 : 1.1),
    tekst: (c, L, los) => {
      const k = L.rola("kierownik"); const ile = los.int(14, 24); const zost = ile - los.int(2, 7);
      if (gora(c.szczebel)) return { tekst: `Kierownik drużyny zamawia ${odm(los.int(30, 60), "piłkę", "piłki", "piłek")} meczowych i treningowych od partnera technicznego; ${los.z(["dostawa w piątek", "partia z poprzedniej dostawy ma za niskie ciśnienie", "trener prosi o piłki „takie jak w lidze”", "część pójdzie do akademii", "magazyn znów pęka w szwach", "faktura do akceptacji dyrektora", "kilka zginęło po treningu strzeleckim"])}.`, osoby: [k].filter(Boolean) as OsobaKlubu[] };
      return { tekst: `Inwentaryzacja piłek: z ${ile} zostało ${zost} — reszta ${los.z(["za płotem w pokrzywach", "w rowie melioracyjnym", "na dachu wiaty", "u sąsiada w ogródku", "w krzakach za bramką"])}. ${k ? duza(k.potocznie) : "Kierownik"} ${los.z(["zarządził poszukiwania po treningu", "dopisał piłki do listy zakupów", "prosi juniorów o przeczesanie krzaków", "postawił warunek: kto kopnie za płot, ten idzie szukać"])}.`, osoby: [k].filter(Boolean) as OsobaKlubu[] };
    } },
  // ——— PIENIĄDZE ———
  { kod: "zbiorka", kat: "pieniadze", ikona: "monety", waga: (c) => (dol(c.szczebel) ? (kasaCienka(c) ? 2.4 : 1.1) : c.szczebel === "trzecia" ? 0.4 : 0),
    tekst: (c, L, los) => {
      const d = L.jeden(["dzialacz", "wolontariusz", "skarbnik"], los); if (!d) return null;
      const cel = los.z(["autokar na najdalszy wyjazd rundy", "nowe bramki dla orlików", "komplet strojów dla trampkarzy", "opłaty za sędziów do końca rundy", "piłki i znaczniki", "naprawę kosiarki", "obóz dla młodzieży", "wpisowe do rozgrywek"]);
      const cel2 = kwota(los.int(15, 60) * 100 * skalaKwot(c.poziom));
      const jest = kwota(cel2 * (0.15 + los.f() * 0.8));
      const jak = los.z(["puszka przy kasie w sklepie spożywczym", "zrzutka w sieci", "cegiełki po 10 zł", "licytacja koszulki z podpisami drużyny", "sprzedaż ciasta po meczu", "kiermasz z kołem gospodyń wiejskich", "puszka na trybunie w przerwie meczu"]);
      return { tekst: `Zbiórka na ${cel} (${jak}): ${zl(jest)} z ${zl(cel2)}. ${duza(d.potocznie)} ${los.z(["prowadzi zeszyt wpłat", "dziękuje imiennie na fanpage’u", "obiecuje, że do końca miesiąca się uda", "chodzi z puszką po meczu"])}.`, osoby: [d] };
    } },
  { kod: "gmina", kat: "pieniadze", ikona: "dokument", waga: (c) => (c.szczebel === "elita" ? 0.2 : c.wlasnosc === "samorzad" ? 1.6 : 1),
    tekst: (c, L, los) => {
      const p = L.rola("prezes"); const sk = L.rola("skarbnik");
      const m = c.miesiac;
      const etap = m <= 2 ? `Konkurs ofert na wsparcie sportu (${c.gmina}): ${sk?.potocznie ?? "skarbnik"} ${cz(sk, "kompletuje", "kompletuje")} wniosek — ${los.kilka(["harmonogram", "kosztorys", "liczba dzieci w grupach", "listy trenerów z uprawnieniami", "opis zadania", "wkład własny klubu", "zdjęcia z zeszłorocznych zajęć"], 3).join(", ")}${los.szansa(0.4) ? `. ${los.z(["Termin mija w piątek.", "Urzędniczka już dwa razy odesłała do poprawki.", "Brakuje jeszcze podpisu prezesa.", "W tym roku pula ma być mniejsza."])}` : ""}.`.replace("..", ".")
        : m === 3 ? `${c.gmina} ogłosiła wyniki konkursu na sport — ${p?.potocznie ?? "prezes"} ${cz(p, "pojechał", "pojechała")} do urzędu podpisać umowę.`
        : m === 12 ? `Rozliczenie dotacji: ${sk?.potocznie ?? "skarbnik"} ${cz(sk, "zbiera", "zbiera")} faktury i listy obecności — sprawozdanie do urzędu ${gminaD(c.gmina)} do końca stycznia.`
        : los.z([`${duza(p?.potocznie ?? "prezes")} na rozmowie u ${c.samorzad === "wójt" ? "wójta" : c.samorzad === "burmistrz" ? "burmistrza" : "zastępcy prezydenta miasta"}: ${los.z(["nowe piłkochwyty", "dofinansowanie wyjazdów młodzieży", "oświetlenie boiska", "remont szatni", "transport na mecze"])} — „rozważymy przy korekcie budżetu”.`,
          `Radni ${c.samorzad === "wójt" ? "gminy" : "miasta"} ${los.z(["pytają o klub na komisji sportu", "chcą wiedzieć, na co poszła dotacja", "dopytują o stan boiska na sesji", "zapraszają klub na komisję budżetową"])} — ${p?.potocznie ?? "prezes"} ${cz(p, "przygotował", "przygotowała")} ${los.z(["krótkie sprawozdanie z wynikami i liczbą dzieci", "zdjęcia z treningów młodzieży i listę zawodników", "zestawienie wydatków na sędziów i dojazdy", "prezentację o planach na nowy sezon"])}.`,
          `${los.z(["Transza dotacji", "Kolejna rata dotacji", "Pieniądze z dotacji"])} z ${gminaD(c.gmina)} ${los.z(["wpłynęła", "wpłynęła z tygodniowym poślizgiem", "wpłynęła wreszcie"])} na konto — ${sk?.potocznie ?? "skarbnik"} od razu ${cz(sk, "opłacił", "opłaciła")} ${los.z(["zaległe faktury", "sędziów za trzy kolejki", "paliwo do busa", "rachunek za prąd", "badania juniorów"])}.`.replace("Pieniądze z dotacji z", "Pieniądze z dotacji od").replace(/Pieniądze z dotacji od (.*?) wpłynęła/, "Pieniądze z dotacji od $1 wpłynęły")]);
      return { tekst: etap, osoby: [p, sk].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "rachunki", kat: "pieniadze", ikona: "dokument", waga: (c) => (kasaCienka(c) ? 1.8 : 0.7),
    tekst: (c, L, los) => {
      const sk = L.rola("skarbnik"); if (!sk) return null;
      const co = los.z(gora(c.szczebel) ? ["faktura za ochronę meczu", "rata leasingu autokaru", "rachunek za energię oświetlenia", "opłata za wynajem stadionu od miasta", "ubezpieczenie zawodników"] : ["rachunek za prąd (oświetlenie na treningach)", "opłata za sędziów delegowanych na mecz", "ubezpieczenie NNW zawodników", "faktura za paliwo do busa", "składka za wynajem hali na zimę", "opłata za badania lekarskie juniorów"]);
      const k = kwota((gora(c.szczebel) ? (c.poziom <= 2 ? 30000 * (c.poziom === 1 ? 2 : 1) : 7000) : 450 * skalaKwot(c.poziom)) * (0.6 + los.f()));
      return { tekst: `${duza(sk.potocznie)}: ${co} — ${zl(k)}. ${los.z([kasaCienka(c) ? "Na koncie styka „na styk” — zapłacimy po wpływie od sponsora." : "Opłacone w terminie.", `${duza(cz(sk, "Pyta", "Pyta"))}, czy ktoś z zarządu nie mógłby „przesunąć” płatności o tydzień.`, "Składki członkowskie znów zalegają — lista dłużników przypięta na tablicy w szatni.", "Faktura poszła do akceptacji prezesa."])}`, osoby: [sk] };
    } },
  { kod: "sponsorLokalny", kat: "sponsorzy", ikona: "umowa", waga: (c) => (gora(c.szczebel) ? 0 : 1.2),
    tekst: (c, L, los) => {
      const f = firmaLokalna(c.klubId, "zycie", c.nr % 97); const p = L.rola("prezes");
      return { tekst: los.z([
        `${f.nazwa} (${f.branza}) ${los.z(["ufunduje nagrody w loterii na festynie", "dorzuci się do autokaru na wyjazd", "kupi dzieciom nowe dresy", "zawiesi baner przy boisku", "postawi pączki dla drużyny po wygranej"])} — ${p?.potocznie ?? "prezes"} ${cz(p, "dogadał", "dogadała")} „na uścisk dłoni”.`,
        `Spotkanie u sponsora: ${f.nazwa} chce, żeby logo było „też z tyłu koszulki”. ${duza(p?.potocznie ?? "prezes")} ${cz(p, "obiecał", "obiecała")} sprawdzić, ile kosztuje nadruk.`,
        `Firma ${f.nazwa} wystawiła fakturę za paliwo „po kosztach” — w zamian prosi o ogłoszenie przez spikera w przerwie meczu.`,
      ]), osoby: [p].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "biznes", kat: "sponsorzy", ikona: "teczka", waga: (c) => (gora(c.szczebel) ? 2 : c.szczebel === "trzecia" ? 0.6 : 0),
    tekst: (c, L, los) => {
      const p = L.jeden(["prezes", "wiceprezes", "dyrektorSportowy"], los);
      return { tekst: los.z([
        `Klub Biznesu: ${los.z(["śniadanie partnerów w loży", "spotkanie sponsorów z drużyną", "prezentacja nowych pakietów VIP", "wieczór partnerów z udziałem prezydenta miasta"])} — ${odm(los.int(12, 60), "firma", "firmy", "firm")} przy stole.`,
        `Aktywacja sponsora głównego: ${los.z(["nagranie spotu z trzema zawodnikami", "konkurs dla kibiców z koszulkami meczowymi", "wizyta drużyny w siedzibie partnera", "sesja zdjęciowa do kampanii"])}.`,
        `Dział marketingu: ${los.z(["sprzedaż karnetów na rundę idzie lepiej niż rok temu", "nowa kolekcja w sklepie klubowym", "negocjacje z partnerem na bandy LED", "przetarg na catering w strefie VIP"])}.`,
      ]) + (p ? ` Sprawę prowadzi ${p.potocznie}.` : ""), osoby: [p].filter(Boolean) as OsobaKlubu[] };
    } },
  // ——— LUDZIE / PRACA ———
  { kod: "pracaZawodnika", kat: "praca", ikona: "zegar", waga: (c, L) => (c.poziom >= 4 && L.kadra.length && c.dzienTyg <= 4 && !meczDzis(c) ? (dol(c.szczebel) ? 2.6 : 1.4) : 0),
    tekst: (c, L, los) => {
      const kand = los.kilka(L.kadra, 8);
      for (const z of kand) {
        let p: ReturnType<typeof profilPoza> | null = null;
        try { p = profilPoza(L.s, z, c.data); } catch { p = null; }
        if (!p) continue;
        const kto = `${z.imie} ${z.nazwisko}`;
        if (p.zmiany) return { tekst: `${kto}${p.fach ? ` (${p.fach})` : ""} ${los.z([`ma w tym tygodniu drugą zmianę — ${wDzien(c.dzienTyg + 1)} dojedzie na trening spóźniony o godzinę`, "dostał nocki w zakładzie — prosi o indywidualny plan na siłownię", `zamienił się zmianą z kolegą, żeby zdążyć na mecz`, "pyta, czy sobotni mecz nie mógłby być o 15:00, bo kończy zmianę o 14:00"])}.`, waga: 2 };
        if (p.rolnik && (c.miesiac === 7 || c.miesiac === 8)) return { tekst: `${kto} w żniwach — ${los.z(["kombajn od świtu, na trening dojedzie „jak skończy pole”", "prosi o wolne od czwartkowego treningu", "przyjedzie prosto z pola, w kurzu po pas"])}.` };
        if (p.rolnik && (c.miesiac === 9 || c.miesiac === 10)) return { tekst: `${kto} pomaga przy wykopkach — ${los.z(["trener przymyka oko na spóźnienie", "obiecał być na meczu „choćby po ciemku”", "przywiózł drużynie worek ziemniaków"])}.` };
        if (p.student && (c.miesiac === 1 || c.miesiac === 2 || c.miesiac === 6)) return { tekst: `${kto} ma sesję — ${los.z(["dwa egzaminy w tym tygodniu, na trening przyjdzie raz", "uczy się w autokarze na wyjazd", "prosi o zwolnienie z treningu przed poprawką"])}.` };
        if (p.osp) return { tekst: `${kto} (OSP) — ${los.z(["wyjechał w nocy do pożaru, rano zjawił się na treningu bez spania", "ma ćwiczenia jednostki w sobotę rano, na mecz dojedzie w ostatniej chwili", "wozem strażackim podwiózł bramki na festyn"])}.` };
        if (p.dziecko) return { tekst: `${kto} — ${los.z(["młody tata, noce nieprzespane", "prosi o wcześniejsze wyjście z treningu (żłobek)", "przyprowadził synka na trening — maskotka drużyny"])}.` };
        if (p.budowa) return { tekst: `${kto} buduje dom — ${los.z(["w weekend wylewka, ale na mecz będzie", "po pracy na budowie przychodzi na trening „ledwo żywy”", "zaprosił połowę drużyny do pomocy przy dachu"])}.` };
        if (p.praca) return { tekst: `${kto}${p.fach ? ` (${p.fach})` : ""} — ${los.z(["delegacja do czwartku, wraca na mecz", "szef nie dał wolnego na wyjazdowy mecz w piątek", "nadgodziny w pracy, opuści jeden trening", "spóźnił się 20 minut — korek na obwodnicy"])}.` };
      }
      return null;
    } },
  { kod: "dojazdy", kat: "dojazdy", ikona: "autobus", waga: (c) => (c.uSiebie === false && c.dniDoMeczu != null && c.dniDoMeczu <= 3 ? 2.4 : 0),
    tekst: (c, L, los) => {
      const k = L.rola("kierownik"); const km = c.odlegloscRywala ?? los.int(15, 80);
      const dojazd = km > 0 ? `${km} km w jedną stronę` : "derby za miedzą";
      if (gora(c.szczebel)) return { tekst: `Wyjazd na mecz${c.rywal ? ` ${zZe(narzKlubu(c.rywal))}` : ""}: ${dojazd}. ${km > 280 ? los.z(["Autokar dzień wcześniej, nocleg w hotelu, rozruch na miejscu.", `Wyjazd ${wDzien(c.dzienTyg + Math.max(0, (c.dniDoMeczu ?? 1) - 1))} po treningu, hotel pod miastem, odprawa wideo wieczorem.`, "Część drogi pociągiem — autokar podjedzie na dworzec, nocleg na miejscu."]) : los.z(["Autokar w dniu meczu, obiad przedmeczowy po drodze.", `Zbiórka pod stadionem o ${los.int(7, 11)}:${los.z(["00", "15", "30", "45"])}, posiłek w hotelu przy trasie.`, "Wyjazd rano, rozruch w parku przy hotelu, powrót tej samej nocy."])} ${k ? `${duza(k.potocznie)} ${los.z([cz(k, "potwierdził", "potwierdziła") + " rezerwacje", cz(k, "dopina", "dopina") + " listę pokoi", cz(k, "negocjuje", "negocjuje") + " późniejsze wymeldowanie", cz(k, "rozesłał", "rozesłała") + " plan wyjazdu zawodnikom", cz(k, "zamówił", "zamówiła") + " posiłek regeneracyjny na drogę powrotną"])}.` : ""}`.trim(), osoby: [k].filter(Boolean) as OsobaKlubu[] };
      const zwrot = kwota(km * 2 * (c.szczebel === "gminny" ? 0.5 : 0.8));
      return { tekst: `Wyjazd${c.rywal ? ` na mecz ${zZe(narzKlubu(c.rywal))}` : ""}: ${dojazd}. ${los.z([`Jedziemy ${odm(los.int(3, 5), "autem", "autami", "autami")} prywatnymi — klub zwraca za paliwo (${zl(zwrot)} na auto).`, `Bus od ${firmaLokalna(c.klubId, "bus").nazwa}, kierowca — ${k?.potocznie ?? "kierownik"}.`, `Autokar zamówiony na ${los.int(8, 13)}:${los.z(["00", "30"])} spod ${los.z(["kościoła", "remizy", "szkoły", "stacji paliw", "urzędu gminy"])}.`, `${los.z(["Dwóch", "Trzech"])} zawodników dojedzie osobno prosto z pracy${los.szansa(0.5) ? ` — ${los.z(["zmiana kończy się o 14:00", "szef puścił wcześniej", "jadą jednym autem", "obiecali być godzinę przed meczem"])}` : ""}.`])}${los.szansa(0.35) ? ` ${los.z(["Kanapki robi bufet.", "Zbiórka 15 minut wcześniej — ktoś zawsze się spóźnia.", "Stroje wiezie kierownik w bagażniku.", "Wracamy od razu po meczu."])}` : ""}`, osoby: [k].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "konflikt", kat: "ludzie", ikona: "dymek", waga: (c, L) => (najostrzejszyKonflikt(L.o, L.st) ? 0.9 : 0),
    tekst: (c, L, los) => {
      const r = najostrzejszyKonflikt(L.o, L.st); if (!r) return null;
      const a = L.o.find((o) => o.id === r.a), b = L.o.find((o) => o.id === r.b); if (!a || !b) return null;
      return { tekst: `${los.z(["Na zebraniu zarządu iskrzyło", "W biurze klubu znów nerwowo", "Przy kawie w bufecie podniesione głosy", "Po treningu wymiana zdań na parkingu", "Przy wydawaniu strojów zgrzyt", "Telefon za telefonem, a na końcu trzaśnięcie drzwiami"])}: ${a.potocznie} kontra ${b.potocznie} — ${r.powod}. ${los.z(["Reszta udaje, że nie słyszy.", "Ktoś musi ich w końcu pogodzić.", "Na razie nie podają sobie ręki.", "Cała wieś już wie.", "Skończyło się na „zobaczymy na walnym”.", "Prezes prosi, żeby nie mieszać w to drużyny.", "Do jutra pewnie przejdzie — a może nie."]).replace("Cała wieś już wie.", dol(c.szczebel) ? "Cała okolica już wie." : "Plotka obiegła już biuro.")} (${NAZWA_RELACJI[r.typ]})`, osoby: [a, b], waga: 2 };
    } },
  { kod: "urodziny", kat: "ludzie", ikona: "serce", waga: (c) => 0.35 + (c.dzienTyg === 4 ? 0.3 : 0),
    tekst: (c, L, los) => {
      const o = los.z(L.o.filter((x) => x.rola !== "trener" && x.wiek >= 30)); if (!o) return null;
      const okr = Math.round(o.wiek / 10) * 10;
      return { tekst: `${duza(o.potocznie)} ${cz(o, "obchodzi", "obchodzi")} ${okr >= 40 && Math.abs(o.wiek - okr) <= 0 ? `${okr}. urodziny` : "imieniny"} — ${los.z(["tort w szatni i sto lat od drużyny", "drużyna kupiła koszulkę z numerem i podpisami", "drobny upominek od zarządu", "po treningu kawa i sernik z bufetu"])}.`, osoby: [o] };
    } },
  { kod: "spolecznik", kat: "ludzie", ikona: "osoby", waga: (c) => (dol(c.szczebel) ? 1.3 : 0.5),
    tekst: (c, L, los) => {
      const o = L.jeden(["dzialacz", "wolontariusz", "kronikarz", "czlonekZarzadu"], los); if (!o) return null;
      const [m, k] = los.z<[string, string]>([
        ["skanuje stare zdjęcia drużyny do klubowej kroniki", "skanuje stare zdjęcia drużyny do klubowej kroniki"],
        ["pomalował barierki przy trybunie w barwach klubu", "pomalowała barierki przy trybunie w barwach klubu"],
        ["prowadzi zapisy dzieci na treningi — lista rośnie", "prowadzi zapisy dzieci na treningi — lista rośnie"],
        ["przywiózł z hurtowni napoje na mecz „po kosztach”", "przywiozła z hurtowni napoje na mecz „po kosztach”"],
        ["założył grupę w sieci dla rodziców juniorów", "założyła grupę w sieci dla rodziców juniorów"],
        ["nagrał skrót ostatniego meczu telefonem z rusztowania", "nagrała skrót ostatniego meczu telefonem z rusztowania"],
        ["wysłał do lokalnej gazety relację z meczu", "wysłała do lokalnej gazety relację z meczu"],
        ["naprawił siatkę w bramce na bocznym boisku", "naprawiła siatkę w bramce na bocznym boisku"],
        ["zorganizował przegląd gaśnic na obiekcie", "zorganizowała przegląd gaśnic na obiekcie"],
        ["zebrał od firm fanty na loterię", "zebrała od firm fanty na loterię"],
        ["wyremontował stary kontener na magazyn sprzętu", "pomalowała stary kontener na magazyn sprzętu"],
      ]);
      return { tekst: `${duza(o.potocznie)}${o.zawod ? ` (na co dzień ${o.zawod})` : ""} ${o.plec === "K" ? k : m}.`, osoby: [o] };
    } },
  // ——— PAPIERY ———
  { kod: "papiery", kat: "papiery", ikona: "schowek", waga: (c) => (c.dzienTyg <= 3 ? 1.5 : 0.6) + (c.okres ? 0.8 : 0),
    tekst: (c, L, los) => {
      const k = L.rola("kierownik"); const s = L.rola("sekretarz");
      const o = los.szansa(0.6) ? k : s ?? k; if (!o) return null;
      const z = los.z(L.kadra);
      const t = los.z([
        `${duza(o.potocznie)} ${cz(o, "sprawdza", "sprawdza")} w Extranecie ważność badań — ${odm(los.int(1, 4), "zawodnikowi", "zawodnikom", "zawodnikom")} kończą się orzeczenia w tym miesiącu.`,
        `${duza(o.potocznie)} ${cz(o, "wysłał", "wysłała")} do ${c.poziom <= 3 ? "PZPN" : c.poziom <= 4 ? "ZPN" : "podokręgu"} ${los.z(["zgłoszenie nowego zawodnika", "listę zawodników uprawnionych do gry", "wniosek o zmianę godziny meczu", "potwierdzenie barw strojów na rundę", "dane kierownika ds. bezpieczeństwa"])}.`,
        `Pismo z ${c.poziom <= 4 ? "Wydziału Gier" : "podokręgu"}: ${los.z(["przypomnienie o opłacie za sędziów", "zmiana obsady delegata", "komunikat o weryfikacji wyników", "nowe wzory protokołów", "wezwanie do uzupełnienia licencji trenera", "zmiana godziny meczu", "kara za spóźnione zgłoszenie składu"])}. ${duza(o.potocznie)} ${los.z([cz(o, "odpisuje", "odpisuje") + " „w terminie, jak zawsze”", cz(o, "dzwoni", "dzwoni") + " do związku, żeby to wyjaśnić", cz(o, "drukuje", "drukuje") + " i przypina na tablicy", cz(o, "przekazał", "przekazała") + " sprawę prezesowi"])}.`,
        z ? `Karta zawodnicza ${dopOsoby(z)} — ${los.z(["brak zdjęcia w systemie", "trzeba potwierdzić zgodę rodziców (niepełnoletni)", "zaktualizować numer koszulki", "uzupełnić dane do ubezpieczenia"])}; ${o.potocznie} ${cz(o, "dzwoni", "dzwoni")} do zawodnika.` : "",
        `Zgody RODO od rodziców juniorów: brakuje ${odm(los.int(2, 9), "podpisu", "podpisów", "podpisów")} — ${o.potocznie} ${cz(o, "rozdaje", "rozdaje")} kartki po treningu.`,
      ].filter(Boolean));
      return { tekst: t, osoby: [o] };
    } },
  // ——— MEDIA ———
  { kod: "media", kat: "media", ikona: "gazeta", waga: (c) => (gora(c.szczebel) ? 2.2 : c.szczebel === "trzecia" ? 1.2 : 0.6),
    tekst: (c, L, los) => {
      let m; try { m = mediaKlubu(L.s, faktyKlubu(L.s, L.s.kluby[c.klubId])); } catch { m = null; }
      const r = L.rola("rzecznik");
      if (gora(c.szczebel)) return { tekst: los.z([
        `${r ? duza(r.potocznie) : "Biuro prasowe"}: ${los.z(["akredytacje na mecz — ", "prośba o wywiad z kapitanem — ", "nagranie „za kulisami” przed meczem — ", "materiał o akademii — ", "pytania o kontuzje przed weekendem — ", "wywiad z dyrektorem sportowym — ", "reportaż o kibicach z sektora rodzinnego — ", "rozmowa z bramkarzem o serii bez straconego gola — "])}${m ? [...new Set([m.gazeta, m.portal, m.krajowe].filter(Boolean))].join(", ") : "media"}.`,
        `Social media klubu: ${los.z(["wideo z treningu", "kulisy z szatni", "skrót sparingu", "seria zdjęć z rozgrzewki", "wywiad z debiutantem"])} ${los.z(["ma kilkadziesiąt tysięcy wyświetleń", "stało się hitem", "wywołało dyskusję o składzie", "zebrało tysiące komentarzy", "trafiło do zestawienia tygodnia"])}. ${r ? duza(r.potocznie) : "Rzecznik"} ${r ? cz(r, "moderuje", "moderuje") : "moderuje"} komentarze.`,
        `Konferencja przedmeczowa ${wDzien(c.dzienTyg + 1)} o ${los.z(["12:00", "13:00", "14:30"])} — ${r ? r.potocznie : "rzecznik"} ${r ? cz(r, "przygotował", "przygotowała") : "przygotował"} notatkę z tematami, o które mogą pytać dziennikarze.`,
      ]), osoby: [r].filter(Boolean) as OsobaKlubu[] };
      return { tekst: `${m ? duza(m.gazeta) : "Lokalna gazeta"} ${los.z(["chce zdjęcie drużyny do wkładki o sporcie w gminie", "prosi o krótką rozmowę z trenerem po meczu", "pisze o klubie w cyklu „Nasze drużyny”", "pomyliła w relacji strzelców bramek — prostujemy", "szuka starych zdjęć do wspomnień o klubie", `pyta o ${los.z(["najmłodszego", "najstarszego"])} zawodnika w drużynie`, "chce nagrać rozmowę z gospodarzem obiektu", "zaprasza trenera do studia w lokalnym radiu"])}. ${r ? `${duza(r.potocznie)} ${cz(r, "odpowiada", "odpowiada")} w imieniu klubu.` : `Fanpage klubu (${m?.kibice ?? "prowadzony przez wolontariusza"}) udostępnił artykuł.`}`, osoby: [r].filter(Boolean) as OsobaKlubu[] };
    } },
  // ——— AKADEMIA ———
  { kod: "akademia", kat: "akademia", ikona: "czapka", waga: (c) => (gora(c.szczebel) ? 1.8 : c.szczebel === "trzecia" ? 1.2 : 0.7),
    tekst: (c, L, los) => {
      const d = L.jeden(["dyrektorAkademii", "trenerMlodziezy"], los);
      const kto = d ? d.potocznie : "trener młodzieży";
      if (gora(c.szczebel)) return { tekst: los.z([
        los.szansa(0.25) ? `${duza(kto)}: ${los.z(["audyt certyfikacji szkółek PZPN — komisja sprawdza licencje trenerów i dokumentację grup", "przegląd programu szkolenia przed audytem certyfikacji PZPN", "rozmowy o współpracy z klubami partnerskimi z regionu — przybywa szkółek pod skrzydłami akademii"])}.` : `${duza(kto)}: ${los.z(["nabór do rocznika", "testy dla chłopców z regionu", "turniej z udziałem akademii z kilku województw", "dzień otwarty dla dzieci z okolicznych szkół"])} — ${odm(los.int(20, 140), "kandydat", "kandydaci", "kandydatów")}.`,
        `Drużyna CLJ ${los.z(["U-17", "U-19"])} ${los.z(["wygrała", "zremisowała", "przegrała"])} w weekend; ${kto} ${los.z(["typuje dwóch do treningów z pierwszym zespołem", "prosi o boisko ze sztuczną nawierzchnią na środy", "zgłasza kontuzję skrzydłowego"])}.`,
        `${los.z(["Spotkanie z rodzicami w internacie akademii", "Zebranie z rodzicami rocznika " + (L.s.sezon - los.int(13, 17)), "Rozmowy indywidualne z rodzicami wychowanków"])}: ${los.z(["oceny w szkole", "dieta i regeneracja", "plan dnia zawodnika", "kontrakty młodzieżowe", "telefon komórkowy w internacie", "wyjazd na turniej za granicę", "badania wydolnościowe"])}. Prowadzi ${kto}.`,
      ]), osoby: [d].filter(Boolean) as OsobaKlubu[] };
      return { tekst: los.z([
        `${duza(kto)} ${los.z(["zabiera orlików na turniej halowy", "prowadzi trening żaków — na boisku 25 dzieci i 15 rodziców", "szuka trenera do nowego rocznika", "zapisał trampkarzy do ligi okręgowej"])}. ${los.z(["Rodzice dowożą dzieci na zmianę.", "Brakuje znaczników — dzieci grają w kolorowych koszulkach z domu.", "Mama jednego z chłopców upiekła ciasto dla całej drużyny.", "Bramki dla dzieci trzeba będzie pożyczyć ze szkoły."])}`,
        `Nabór do drużyny dziecięcej: ${odm(los.int(6, 30), "nowe dziecko", "nowe dzieci", "nowych dzieci")} na pierwszym treningu. ${duza(kto)} ${los.z(["jest zachwycony", "prosi o drugą siatkę piłek", "potrzebuje pomocnika"])}.`,
      ]).replace(/jest zachwycony/, d?.plec === "K" ? "jest zachwycona" : "jest zachwycony"), osoby: [d].filter(Boolean) as OsobaKlubu[] };
    } },
  // ——— LICENCJA ———
  { kod: "licencja", kat: "licencja", ikona: "tarcza", waga: (c) => (c.poziom <= 4 ? (c.miesiac >= 1 && c.miesiac <= 4 ? 1.8 : 0.5) : c.poziom <= 5 && (c.miesiac === 6 || c.miesiac === 7) ? 0.8 : 0),
    tekst: (c, L, los) => {
      const o = L.jeden(["sekretarz", "bezpieczenstwo", "wiceprezes", "prezes"], los);
      const kr = los.z(["sportowe (drużyny młodzieżowe, szkolenie)", "infrastrukturalne (stadion, oświetlenie, sanitariaty)", "personalne i administracyjne (licencje trenerów, kierownik ds. bezpieczeństwa, lekarz)", "prawne (statut, dokumenty rejestrowe)", "finansowe (sprawozdanie, brak zaległości)"]);
      if (c.poziom <= 4) return { tekst: `Dokumentacja licencyjna — kryteria ${kr}: ${o ? o.potocznie : "biuro klubu"} ${o ? cz(o, "kompletuje", "kompletuje") : "kompletuje"} załączniki. ${los.z(["Termin złożenia za kilka tygodni.", "Brakuje jednego zaświadczenia z urzędu skarbowego.", "Trzeba zaktualizować dokument potwierdzający prawo do korzystania ze stadionu.", "Audytor poprosił o uzupełnienie."])}`, osoby: [o].filter(Boolean) as OsobaKlubu[] };
      return { tekst: `Przed rundą: przegląd obiektu przez przedstawicieli ZPN — ${los.z(["wymiary boiska", "piłkochwyty", "ogrodzenie płyty", "stan szatni", "apteczka i nosze"])}. ${o ? duza(o.potocznie) : "Zarząd"} ${o ? cz(o, "przygotowuje", "przygotowuje") : "przygotowuje"} protokół z poprzedniego roku.`, osoby: [o].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "bezpieczenstwo", kat: "mecz", ikona: "tarcza", waga: (c) => (gora(c.szczebel) && c.dniDoMeczu != null && c.dniDoMeczu <= 2 && c.uSiebie ? 2 : 0),
    tekst: (c, L, los) => {
      const b = L.rola("bezpieczenstwo"); if (!b) return null;
      return { tekst: `Odprawa przed meczem: ${b.potocznie}, ${los.z(["policja", "firma ochroniarska", "służby porządkowe i informacyjne"])} i ${los.z(["straż pożarna", "pogotowie", "delegat"])} — ${los.z(["sektor gości otwarty od 2 godzin przed meczem", "dodatkowe bramki przy wejściu od parku", "zmiana trasy przejścia kibiców gości", "liczba stewardów zwiększona"])}.`, osoby: [b] };
    } },
  // ——— SPOŁECZNOŚĆ ———
  { kod: "festyn", kat: "spolecznosc", ikona: "flaga", waga: (c) => (dol(c.szczebel) && c.miesiac >= 5 && c.miesiac <= 9 ? 1.4 : 0),
    tekst: (c, L, los) => {
      const d = L.jeden(["dzialacz", "czlonekZarzadu", "prezes"], los);
      const co = c.miesiac === 8 || c.miesiac === 9 ? "dożynki gminne" : c.miesiac === 6 ? "Dzień Dziecka w gminie" : los.z(["festyn rodzinny w parku", "piknik strażacki", "gminne święto"]);
      return { tekst: `${duza(co)}: klub ${los.z(["rozstawi namiot z grillem", "zagra mecz kawalerowie kontra żonaci", "poprowadzi turniej rzutów karnych dla dzieci", "sprzeda cegiełki na nowe bramki", "wystawi stoisko z szalikami"])}. ${d ? `${duza(d.potocznie)} ${cz(d, "koordynuje", "koordynuje")}${los.szansa(0.5) ? " razem z kołem gospodyń wiejskich" : ""}.` : ""}`.trim(), osoby: [d].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "okolica", kat: "spolecznosc", ikona: "dom", waga: (c) => (dol(c.szczebel) ? 1 : 0.3),
    tekst: (c, L, los) => {
      const p = L.jeden(["prezes", "dzialacz", "gospodarz"], los);
      return { tekst: los.z([
        `Szkoła prosi o boisko na zawody międzyszkolne w ${los.z(["piątek", "czwartek", "środę"])} — ${p?.potocznie ?? "gospodarz"} ${cz(p, "zgodził", "zgodziła")} się „byle po południu nie było treningu”.`,
        `${los.z(["OSP", "Ochotnicza straż pożarna", "Strażacy z remizy"])} ${los.z(["pożyczy namiot na mecz", "zabezpieczy festyn po meczu", "udostępni salę w remizie na zebranie"])} — w zamian ${los.z(["klub pomoże przy zawodach strażackich", "seniorzy rozstawią ławki na dożynkach", "juniorzy posprzątają plac po pikniku", "drużyna zagra mecz charytatywny ze strażakami"])}.`,
        `Sąsiedzi skarżą się na piłki wpadające do ogródków — ${p?.potocznie ?? "prezes"} ${cz(p, "obiecał", "obiecała")} wyższy piłkochwyt.`,
        (() => { const [kto, l] = los.z<[string, number]>([["Koło gospodyń wiejskich", 0], ["Panie z koła gospodyń", 1], ["Rada sołecka", 2]]);
          const [co] = los.z<[string[]]>([[["zaproponowało ciasta do bufetu na najbliższy mecz u siebie", "zaproponowały ciasta do bufetu na najbliższy mecz u siebie", "zaproponowała ciasta do bufetu na najbliższy mecz u siebie"]], [["chce postawić stoisko z pierogami w przerwie meczu", "chcą postawić stoisko z pierogami w przerwie meczu", "chce postawić stoisko z pierogami w przerwie meczu"]], [["organizuje kiermasz — dochód na stroje dla juniorów", "organizują kiermasz — dochód na stroje dla juniorów", "organizuje kiermasz — dochód na stroje dla juniorów"]], [["pyta o salkę klubową na zebranie", "pytają o salkę klubową na próby zespołu", "pyta o salkę klubową na zebranie wiejskie"]]]);
          return `${kto} ${co[l]}${p && los.szansa(0.5) ? `. ${duza(p.potocznie)} ${cz(p, "się zgodził", "się zgodziła")}.` : "."}`; })(),
        `${duza(c.samorzad)} ${los.z(["przyjdzie na mecz", "wręczy dzieciom medale na turnieju", "obiecał zajrzeć na trening młodzieży"])} — ${p?.potocznie ?? "prezes"} ${cz(p, "prosi", "prosi")}, żeby szatnia wyglądała porządnie.`,
        `Właściciel ${los.z(["pobliskiego zakładu", "firmy z sąsiedniej miejscowości", "rodzinnego interesu"])} (${branzaRegionu(new Los("zycie-br", c.klubId, c.nr), faktyKlubu(L.s, L.s.kluby[c.klubId]))}) oddał klubowi ${los.z(["paletę kostki brukowej na alejkę", "farby na barierki", "drewno na nowe ławki", "stare kontenery na magazyn"])}.`,
      ]), osoby: [p].filter(Boolean) as OsobaKlubu[] };
    } },
  // ——— MECZ ———
  { kod: "przedMeczem", kat: "mecz", ikona: "torba", waga: (c) => (przedMeczem(c) ? 2.2 : 0),
    tekst: (c, L, los) => {
      const k = L.rola("kierownik"); const b = L.rola("bufet"); const sp = L.rola("spiker");
      const t: string[] = [];
      if (k) t.push(`${duza(k.potocznie)} ${cz(k, "spakował", "spakowała")} torbę meczową: ${los.kilka(["apteczka", "karty zawodników", "protokół", "zapasowe sznurówki", "piłki napompowane", "bidony umyte", "komplet koszulek", "opaska kapitana", "taśma i nożyczki", "zapasowe getry", "spray chłodzący", "chorągiewki dla sędziów liniowych"], 3).join(", ")}${los.szansa(0.3) ? ` — ${los.z(["jak zawsze dzień wcześniej", "i sprawdził dwa razy", "lista przyklejona na drzwiach szatni"]).replace("sprawdził", k.plec === "K" ? "sprawdziła" : "sprawdził")}` : ""}.`);
      if (c.uSiebie && b && !gora(c.szczebel)) t.push(`${duza(b.potocznie)} ${los.z(["zamówiła 120 kiełbasek", "piecze drożdżówki na jutro", "nastawiła bigos", "sprawdza, czy działa ekspres do kawy"])}.`);
      if (c.uSiebie && sp && !gora(c.szczebel)) t.push(`${duza(sp.potocznie)} ${los.z(["ćwiczy wymowę nazwisk rywali", "testuje mikrofon", cz(sp, "przygotował nowy dżingiel na gola", "przygotowała nowy dżingiel na gola")])}.`);
      return t.length ? { tekst: t.join(" "), osoby: [k, b, sp].filter(Boolean) as OsobaKlubu[] } : null;
    } },
  { kod: "dzienMeczu", kat: "mecz", ikona: "bilet", waga: (c) => (meczDzis(c) && c.uSiebie ? 2.5 : 0),
    tekst: (c, L, los) => {
      const w = L.jeden(["wolontariusz", "dzialacz"], los);
      if (gora(c.szczebel)) return { tekst: `Dzień meczu: ${los.z(["kasy otwarte od rana", "bramki od 2 godzin przed meczem", "strefa kibica z muzyką"])}, ${w ? `${w.potocznie} na akredytacjach` : "wolontariusze na akredytacjach"}. ${los.z(["Prognoza frekwencji dobra.", "Sektor gości wyprzedany.", "Ostatnie bilety w sprzedaży internetowej."])}`, osoby: [w].filter(Boolean) as OsobaKlubu[] };
      return { tekst: `Dzień meczu: ${w ? w.potocznie : "wolontariusz"} przy wejściu z ${los.z(["kasą „cegiełki po 10 zł”", "puszką na zbiórkę", "programem meczowym wydrukowanym w szkole"])}. ${los.z(["Ławki pod wiatą zarezerwowane dla starszych kibiców.", "Parking przy remizie.", "Dzieci wyprowadzą zawodników na boisko.", `Pogoda: ${c.pogoda.nazwa}, ${c.pogoda.temp}°C.`])}`, osoby: [w].filter(Boolean) as OsobaKlubu[] };
    } },
  { kod: "zarzadRada", kat: "ludzie", ikona: "osoby", waga: (c) => (c.dzienTyg === 1 || c.dzienTyg === 2 ? (gora(c.szczebel) ? 1 : 0.8) : 0.2),
    tekst: (c, L, los) => {
      const p = L.rola("prezes"); const w = L.rola("wiceprezes") ?? L.rola("wlasciciel");
      const temat = los.z(gora(c.szczebel) ? ["budżet na rundę rewanżową", "strategia transferowa", "rozbudowa bazy treningowej", "umowa z miastem na stadion", "wyniki sprzedaży karnetów"] : ["opłaty za sędziów", "wyjazd na najdalszy mecz", "festyn na koniec sezonu", "nowe stroje", "remont szatni", "składki członkowskie", "dotacja z gminy"]);
      const miejsce = gora(c.szczebel) ? "w sali konferencyjnej" : los.z(["w klubowym kontenerze", "w świetlicy", "w bufecie po treningu", "u prezesa w firmie"]);
      return { tekst: `Zebranie zarządu ${miejsce}: ${temat}. ${p && w ? `${duza(p.potocznie)} i ${w.potocznie} ${los.z(["doszli do porozumienia", "odłożyli decyzję o tydzień", "spierali się do późna", "jednogłośnie"])}.` : ""}`.trim(), osoby: [p, w].filter(Boolean) as OsobaKlubu[] };
    } },
];

const ILE: Record<SzczebelZycia, [number, number]> = { gminny: [2, 3], regionalny: [2, 4], trzecia: [3, 4], centralny: [3, 4], elita: [3, 5] };

/** Sprawy dnia dla dowolnego klubu (deterministycznie z klubu i daty). `poprzednie` — kody z wczoraj (bez powtórek). */
export function sprawyDnia(s: StanGry, c: KontekstZycia, osoby: OsobaKlubu[], st?: StanZyciaKlubu | null, poprzednie: string[] = []): SprawaDnia[] {
  const k = s.kluby[c.klubId]; if (!k) return [];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const L: Ludzie = {
    o: osoby, s, st, kadra,
    rola: (r) => osoby.find((o) => o.rola === r),
    jeden: (r, los) => { const t = osoby.filter((o) => r.includes(o.rola)); return t.length ? los.z(t) : undefined; },
  };
  const los = new Los("zycie-dzien", c.klubId, c.nr);
  const [a, b] = ILE[c.szczebel];
  const ile = los.int(a, b);
  let pula = SZABLONY.filter((t) => !poprzednie.includes(t.kod) || t.kat === "mecz");
  const out: SprawaDnia[] = [];
  for (let i = 0; i < ile + 3 && out.length < ile && pula.length; i++) {
    const t = los.wazone(pula, (x) => { try { return x.waga(c, L); } catch { return 0; } });
    pula = pula.filter((x) => x !== t);
    if (!t || t.waga(c, L) <= 0) break;
    let w: Wynik = null;
    try { w = t.tekst(c, L, new Los("zycie-sprawa", c.klubId, c.nr, t.kod)); } catch { w = null; }
    if (!w || !w.tekst) continue;
    out.push({ kod: t.kod, kategoria: t.kat, ikona: t.ikona, tekst: w.tekst.replace(/\s+/g, " ").trim(), osoby: (w.osoby ?? []).map((o) => o.id), waga: w.waga ?? 1 });
  }
  return out;
}

export const KODY_SPRAW = SZABLONY.map((t) => t.kod);
