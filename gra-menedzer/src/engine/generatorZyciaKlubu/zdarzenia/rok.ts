// Kalendarz roku klubu: obozy (lato i zima — wyjazd → wieczór integracyjny → powrót), przerwa zimowa (rozpiski, ważenie po
// świętach, turnieje halowe), święta i zwyczaje (Mikołajki, Wigilia ludzi klubu, Wszystkich Świętych, Tłusty Czwartek, Dzień
// Kobiet, jajeczko, majówka, Dzień Strażaka, Dzień Matki, Boże Ciało, Dzień Ojca, wakacje, dożynki, Andrzejki, 11 listopada,
// Dzień Edukacji Narodowej, prima aprilis). Daty ruchome (Wielkanoc) — generatorZywegoSwiata/pora.wielkanoc.
// Wszystkich Świętych i msza za zmarłych członków klubu — neutralnie, bez treści wyznaniowych poza samym zwyczajem.
import { wielkanoc } from "../../generatorZywegoSwiata/pora";
import type { SzczebelZycia } from "../typy";
import { cz, duza, gora, gosc, kw, ktos, odmL, pot, prezes, pz, rola, wies, zaw, zl } from "./pomoc";
import type { DefZd, XZ } from "./typy";

const GORA: SzczebelZycia[] = ["elita", "centralny"];
const AMAT: SzczebelZycia[] = ["trzecia", "regionalny", "gminny"];
const DOL: SzczebelZycia[] = ["regionalny", "gminny"];
const d = (r: number, m: number, dd: number) => new Date(r, m - 1, dd);
const plus = (x: Date, n: number) => { const y = new Date(x); y.setDate(y.getDate() + n); return y; };
/** Niedziela w danym przedziale (dożynki: trzecia niedziela sierpnia – pierwsza września). */
const niedzielaPo = (r: number, m: number, dd: number) => { const x = d(r, m, dd); while (x.getDay() !== 0) x.setDate(x.getDate() + 1); return x; };
const miejsceObozu = (x: XZ, los: { z: <T>(t: readonly T[]) => T }) =>
  x.c.szczebel === "elita" ? (x.c.miesiac <= 3 ? los.z(["w Turcji nad morzem", "w Hiszpanii", "na Cyprze"]) : los.z(["w Austrii w Alpach", "w ośrodku w górach", "w Słowenii"]))
    : x.c.szczebel === "centralny" ? los.z(["w ośrodku w górach", "nad morzem", "w ośrodku sportowym na Mazurach", x.c.miesiac <= 3 ? "w Turcji — pierwszy raz w historii klubu" : "w ośrodku przygotowań olimpijskich"])
      : x.c.szczebel === "trzecia" ? los.z(["w ośrodku w górach", "nad jeziorem", "w ośrodku sportowym w województwie"])
        : los.z(["w ośrodku nad jeziorem w powiecie", "w agroturystyce u sponsora", "w szkolnym internacie w sąsiednim mieście"]);

export const ZD_ROK: DefZd[] = [
  // ═══════════ OBOZY (łańcuch) ═══════════
  { kod: "obozWyjazd", kat: "oboz", ikona: "autobus", mies: [1, 2, 7], cd: 150, waga: (x) => (x.c.okres || [1, 2, 7].includes(x.c.miesiac) ? 1.5 : 0), wazne: 2,
    kiedy: (x) => x.c.szczebel !== "gminny" || x.c.miesiac === 7,
    tekst: (x, los) => { const g = x.c.szczebel === "gminny" || x.c.szczebel === "regionalny"; return { t: `${g ? "Wyjazd integracyjno-treningowy" : "Obóz przygotowawczy"} ${miejsceObozu(x, los)}: ${g ? `${los.int(2, 4)} dni, część zawodników wzięła urlop` : `${los.int(7, 12)} dni, dwa treningi dziennie, ${odmL(los.int(2, 4), "sparing", "sparingi", "sparingów")}`}. ${los.z(["Wyjazd o 6:00 spod stadionu.", "Kitman spakował 40 toreb sprzętu.", "Lista pokoi wywieszona w szatni przed wyjazdem — protesty jak zawsze.", "Dietetyk przesłał jadłospis do ośrodka."])}` }; },
    dalej: { kod: "obozWieczor", za: [2, 4] } },
  { kod: "obozWieczor", kat: "oboz", ikona: "osoby", krok: true, ef: { nastroj: 2 }, nazwa: "Obóz — wieczór integracyjny",
    tekst: (x, los) => `Na obozie: ${los.z(["wieczór kawału i karaoke — sztab wygrał", "turniej w ping-ponga, kapitan bez szans z młodym", "ognisko i wspólne pieczenie kiełbasek", "quiz o historii klubu — nowi zawodnicy polegli", "pobudka o 7:00 i rozruch nad jeziorem"])}. ${los.z(["Trener odpuścił ostatni trening dnia.", "Cisza nocna o 22:30 — przestrzegana… mniej więcej.", "Fizjoterapeuta ma kolejkę do masażu."])}`,
    dalej: { kod: "obozPowrot", za: [3, 6] } },
  { kod: "obozPowrot", kat: "oboz", ikona: "autobus", krok: true, nazwa: "Powrót z obozu",
    tekst: (x, los) => `Powrót z obozu: ${los.z(["zmęczeni, ale zadowoleni", "dwóch z lekkimi urazami, reszta gotowa", "sparingi wygrane, wnioski spisane", "drużyna zgrana jak nigdy"])}. ${los.z(["Teraz dwa dni wolnego.", "Trener: „najcięższe za nami”.", "W drodze powrotnej spali wszyscy — poza kierowcą, na szczęście."])}` },
  // ═══════════ PRZERWA ZIMOWA ═══════════
  { kod: "rozpiskaNaPrzerwe", kat: "oboz", ikona: "dokument", mies: [12], cd: 300, waga: (x) => (x.c.dniDoMeczu == null || x.c.okres ? 2 : 0.2),
    tekst: (x, los) => `Przerwa zimowa: każdy zawodnik dostał rozpiskę — ${los.z(["biegi trzy razy w tygodniu i siłownia", "zegarek z GPS i raport co tydzień", "plan „bez przesady na święta”", "basen i rower stacjonarny"])}. ${los.z(["Pierwszy trening po przerwie — w połowie stycznia.", "Kto przytyje ponad 2 kg, stawia pączki.", "Sztab sprawdzi dane z zegarków."])}` },
  { kod: "wazeniePoSwietach", nazwa: "Ważenie po świętach", kat: "oboz", ikona: "waga", daty: (r) => [d(r, 1, 12)], wazne: 1, ef: { nastroj: 1 },
    tekst: (x, los) => { const z = zaw(x, los, undefined, false); return `Pierwszy trening po przerwie i tradycyjne ważenie po świętach. ${z ? `${pz(z)} ${los.z(["+3 kg — „to sernik teściowej”", "lżejszy niż w grudniu — biegał codziennie", "dokładnie tyle samo — szatnia nie wierzy"])}.` : ""} ${los.z(["Rekordzista stawia pączki.", "Fizjoterapeuta notuje bez komentarza.", "Trener: „od jutra dwa treningi dziennie”."])}`; } },
  { kod: "turniejHalowy", kat: "oboz", ikona: "puchar", sz: AMAT, mies: [1, 2], cd: 300, waga: 1,
    tekst: (x, los) => `Turniej halowy ${los.z([`o puchar ${x.u.gmina.wlodarzD}`, "o puchar starosty", "o puchar sponsora", "memoriał zasłużonego działacza"])}: ${los.int(6, 12)} drużyn z okolicy. ${los.z(["Klub zajął pierwsze miejsce — puchar do gabloty.", "Ćwierćfinał — „ważne, że bez kontuzji”.", "Drugie miejsce po karnych.", "Młodzi grali w składzie, starsi kibicowali z trybuny."])}` },
  { kod: "hala", kat: "oboz", ikona: "dom", sz: AMAT, mies: [12, 1, 2], cd: 120, waga: 0.7,
    tekst: (x, los) => `Zimą trening ${los.z(["na hali szkolnej — dwie godziny w czwartek", "na sztucznym boisku w mieście powiatowym", "w hali widowiskowo-sportowej za opłatą", "na orliku odśnieżanym przez zawodników"])}. ${los.z(["Rezerwacja na całą zimę już opłacona.", "Na hali tylko gierki i siła — bez wślizgów.", "Do orlika dojazd autami — 20 minut."])}` },
  { kod: "ferieAkademia", kat: "oboz", ikona: "czapka", mies: [1, 2], cd: 300, waga: 0.7,
    tekst: (x, los) => `Ferie zimowe: ${los.z(["półkolonie piłkarskie dla dzieci z akademii", "obóz zimowy juniorów w górach", "turniej halowy dla roczników orlików", "zajęcia na hali codziennie rano"])}. ${los.z(["Rodzice zadowoleni — dzieci zajęte.", "Trenerzy pracują po 8 godzin dziennie.", "Zapisy w tydzień zamknięte."])}` },
  // ═══════════ ŚWIĘTA I ZWYCZAJE ═══════════
  { kod: "mikolajki", nazwa: "Mikołajki w akademii", kat: "swieta", ikona: "gwiazda", daty: (r) => [d(r, 12, 6)], wazne: 1, ef: { wiz: 1 },
    tekst: (x, los) => { const z = zaw(x, los, undefined, false); return `Mikołajki: ${z ? `${pz(z)}` : "jeden z zawodników"} w stroju Mikołaja rozdał paczki dzieciom z ${gora(x) ? "akademii" : "grup młodzieżowych"}. ${los.z(["W paczkach piłki i klubowe czapki.", "Najmłodsi rozpoznali go po butach.", "Zdjęcia — tylko z zgodami rodziców."])}`; } },
  { kod: "wigiliaLudziKlubu", nazwa: "Wigilia ludzi klubu", kat: "swieta", ikona: "serce", daty: (r) => [d(r, 12, 19)], wazne: 2, ef: { nastroj: 3 },
    tekst: (x, los) => { const b = rola(x, "bufet"); const p = prezes(x); return `Spotkanie wigilijne ludzi klubu — wolontariuszy, działaczy, gospodarza, pań z bufetu i pralni: ${los.z(["dzielenie się opłatkiem i kolędy z głośnika", "barszcz, pierogi i ryba", "upominki dla najwierniejszych"])}. ${p ? `${duza(p.potocznie)} ${cz(p, "dziękował", "dziękowała")} każdemu z osobna.` : ""} ${b ? `${duza(b.potocznie)} ${cz(b, "upiekł", "upiekła")} makowiec.` : ""}`; } },
  { kod: "wszystkichSwietych", nazwa: "Znicze dla zasłużonych", kat: "swieta", ikona: "zarowka", daty: (r) => [d(r, 10, 31)], wazne: 2,
    tekst: (x, los) => `Przed Wszystkimi Świętymi delegacja klubu ${los.z(["— prezes, kapitan i najstarszy działacz —", "z zarządu i drużyny"])} zapaliła znicze na grobach zasłużonych zawodników, trenerów i działaczy. ${los.z(["Kronikarz prowadzi listę miejsc — co roku dłuższą.", "Na jednym z grobów — szalik w barwach klubu.", "W niedzielę msza w intencji zmarłych członków klubu, zamówiona przez kibiców."])}` },
  { kod: "dzienKobiet", nazwa: "Dzień Kobiet", kat: "swieta", ikona: "serce", daty: (r) => [d(r, 3, 8)], wazne: 1, ef: { nastroj: 1 },
    tekst: (x, los) => `Dzień Kobiet: drużyna wręczyła kwiaty ${gora(x) ? los.z(["pracownicom biura, księgowości i sztabu", "paniom z pralni, kuchni i recepcji", "wszystkim kobietom pracującym dla klubu"]) : los.z(["paniom z bufetu i pralni", "skarbniczce, pani z bufetu i mamom juniorów", "wszystkim kobietom pomagającym klubowi", "mamom juniorów pomagającym przy meczach"])}. ${los.z(["Tulipany od sponsora-ogrodnika.", "Kapitan przemówił krótko i z tremą.", "W zamian — sernik na najbliższym treningu."])}` },
  { kod: "tlustyCzwartek", nazwa: "Tłusty Czwartek", kat: "swieta", ikona: "serce", daty: (r) => [plus(wielkanoc(r), -52)], wazne: 1,
    tekst: (x, los) => `Tłusty Czwartek: ${los.z(["dwie skrzynki pączków w szatni", "pączki od piekarni-sponsora", "zakład — kto zje najwięcej"])}. ${los.z(["Dietetyk odwrócił głowę.", "Trener zjadł dwa, „żeby dać przykład umiaru”.", "Rekord: sześć. Nazwisko owiane tajemnicą."])}` },
  { kod: "jajeczko", nazwa: "Jajeczko klubowe", kat: "swieta", ikona: "serce", daty: (r) => [plus(wielkanoc(r), -4)], sz: AMAT, wazne: 1, ef: { nastroj: 1 },
    tekst: (x, los) => `Przed Wielkanocą klubowe jajeczko w ${los.z(["świetlicy", "bufecie", "sali konferencyjnej"])}: życzenia, żurek, ${los.z(["mazurek od koła gospodyń", "babka od pani z bufetu", "jajka malowane przez dzieci z akademii"])}. ${los.z(["Po świętach mecz w lany poniedziałek? Kierownik sprawdza terminarz.", "Prezes przypomniał o sobotniej zbiórce.", "Krótko, bo trening."])}` },
  { kod: "majowka", nazwa: "Majówka", kat: "swieta", ikona: "flaga", daty: (r) => [d(r, 5, 1)], wazne: 1,
    tekst: (x, los) => `Majówka: ${x.c.dniDoMeczu != null ? los.z(["kolejka w środku długiego weekendu — część drużyny na grillach, część na boisku", "mecz 3 maja, więc grill dopiero po meczu", "kierownik zbiera deklaracje, kto będzie na sobotę"]) : los.z(["drużyna ma wolne do poniedziałku", "grill u kapitana", "wolne, ale z rozpiską biegową"])}. ${los.z(["Pogoda dopisuje.", "Na trybunach więcej ludzi — wszyscy w domach.", "Sąsiedni klub gra w Święto Konstytucji o 11:00."])}` },
  { kod: "dzienStrazaka", nazwa: "Dzień Strażaka", kat: "swieta", ikona: "ogien", daty: (r) => [d(r, 5, 4)], sz: DOL, kiedy: (x) => wies(x), wazne: 1, ef: { gmina: 1 },
    tekst: (x, los) => `Dzień Strażaka: klub złożył życzenia druhom z OSP — ${los.z(["prezes zaniósł tort", "drużyna zagra w sobotę z opaskami w podziękowaniu", "mecz OSP kontra oldboje klubu w niedzielę"])}. Połowa strażaków to kibice albo byli zawodnicy.` },
  { kod: "dzienMatki", nazwa: "Dzień Matki", kat: "swieta", ikona: "serce", daty: (r) => [d(r, 5, 26)], wazne: 1,
    tekst: (x, los) => `Dzień Matki: dzieci z akademii ${los.z(["zagrały z mamami mecz", "wręczyły laurki na treningu", "przygotowały kwiaty dla mam-wolontariuszek"])}. ${los.z(["Mamy wygrały — „bo sędziował tata”.", "Trener juniorów wzruszony.", "Zdjęcie na profilu klubu — rekord polubień."])}` },
  { kod: "bozeCialo", nazwa: "Długi weekend (Boże Ciało)", kat: "swieta", ikona: "kalendarz", daty: (r) => [plus(wielkanoc(r), 59)], sz: AMAT, wazne: 1,
    tekst: (x, los) => { const k = rola(x, "kierownik"); return `Długi weekend: ${k ? k.potocznie : "kierownik"} ${cz(k, "zbiera", "zbiera")} deklaracje obecności na sobotę — ${los.z(["czterech wyjeżdża nad morze", "dwóch ma wesela w rodzinie", "skład jest, ale bez ławki", "wszyscy na miejscu — rzadkość"])}.`; } },
  { kod: "dzienOjca", nazwa: "Dzień Ojca", kat: "swieta", ikona: "pilka", daty: (r) => [d(r, 6, 23)], wazne: 1,
    tekst: (x, los) => `Dzień Ojca: ${los.z(["mecz ojców z synami na zakończenie roku w akademii", "tatusiowie juniorów kontra trenerzy", "turniej rodzinny — dwie bramki i dużo śmiechu"])}. ${los.z(["Najwięcej kontuzji — u ojców.", "Wygrali synowie 7:3.", "Po meczu grill — za symboliczne 10 zł."])}` },
  { kod: "wakacje", nazwa: "Początek wakacji", kat: "oboz", ikona: "kalendarz", daty: (r) => [d(r, 6, 28)], wazne: 1,
    tekst: (x, los) => `Wakacje: ${gora(x) ? los.z(["urlopy zawodników rozpisane przez sztab", "lista testowanych na okres przygotowawczy gotowa", "pierwsze zajęcia po urlopach za dwa tygodnie"]) : los.z(["grafik urlopów zawodników przyklejony w szatni", "frekwencja na treningach spada — połowa nad morzem", "trener ustala trzy treningi tygodniowo zamiast czterech"])}. ${los.z(["Akademia rusza z półkoloniami.", "Gospodarz zaczyna regenerację murawy.", "Kierownik planuje sparingi."])}` },
  { kod: "dozynki", nazwa: "Dożynki", kat: "swieta", ikona: "flaga", daty: (r) => [niedzielaPo(r, 8, 25)], sz: DOL, kiedy: (x) => wies(x), wazne: 1, ef: { wiz: 1, gmina: 1 },
    tekst: (x, los) => `Dożynki gminne: ${los.z(["drużyna niosła wieniec razem z kołem gospodyń", "klub prowadził stoisko z grillem", "na boisku turniej sołectw", "zawodnicy pomagali przy rozstawianiu sceny"])}. ${los.z(["Starostowie dożynek — rodzice kapitana.", "Dochód z loterii na sprzęt dla dzieci.", "Mecz zaplanowany na rano, żeby zdążyć."])}` },
  { kod: "andrzejki", nazwa: "Andrzejki", kat: "swieta", ikona: "zarowka", daty: (r) => [d(r, 11, 29)], sz: AMAT, wazne: 1,
    tekst: (x, los) => `Andrzejki w bufecie: lanie wosku — ${los.z(["wyszedł kształt pucharu, więc „awans pewny”", "wyszła piłka, a może kartofel", "wyszło coś jak bramka — bramkarz się obraził", "wyszła choinka — „przerwa zimowa”"])}. ${los.z(["Wróżby zapisane w kronice „na pamiątkę”.", "Kawa i pierniki.", "Trener nie wierzy, ale zachował kawałek wosku."])}` },
  { kod: "jedenastyListopada", nazwa: "Święto Niepodległości", kat: "swieta", ikona: "flaga", daty: (r) => [d(r, 11, 11)], wazne: 1,
    tekst: (x, los) => `11 listopada: ${los.z(["juniorzy w biegu niepodległości", "turniej orlików z okazji święta", "zawodnicy wyprowadzają dzieci z biało-czerwonymi chorągiewkami", "minuta ciszy i hymn przed meczem"])}. ${los.z(["Klub rozdał kotyliony.", "Szkoły z gminy w komplecie.", "Spokojnie i uroczyście."])}` },
  { kod: "dzienEdukacji", nazwa: "Dzień Edukacji Narodowej", kat: "swieta", ikona: "czapka", daty: (r) => [d(r, 10, 14)], wazne: 1,
    tekst: (x, los) => { const t = rola(x, "trenerMlodziezy"); return `Dzień Edukacji Narodowej: rodzice podziękowali trenerom grup młodzieżowych${t ? ` — ${t.potocznie} ${cz(t, "dostał", "dostała")} laurkę od orlików` : ""}. ${los.z(["Klub wysłał życzenia do szkół-partnerów.", "Trenerzy-nauczyciele mają w tym dniu podwójne święto.", "Kwiaty i dyplomy."])}`; } },
  { kod: "primaAprilis", nazwa: "Prima aprilis", kat: "media", ikona: "dymek", daty: (r) => [d(r, 4, 1)], wazne: 1, ef: { wiz: 1 },
    tekst: (x, los) => `Prima aprilis na profilu klubu: ${los.z(["„Podpisaliśmy kontrakt z gwiazdą z ligi zagranicznej — ma 67 lat i gra w oldbojach”", "„Od jutra mecze na boisku obok — z widokiem na stawy”", "„Nowy sponsor: piekarnia za każde zwycięstwo zapewni tort”", "„Klub zmienia barwy na różowe — decyzja zarządu”"])}. ${los.z(["Kilka osób się nabrało — w tym radny.", "Komentarzy więcej niż po derbach.", "Lokalny portal przedrukował — bez daty."])}` },
  { kod: "nowyRokZyczenia", nazwa: "Noworoczne życzenia", kat: "swieta", ikona: "gwiazda", daty: (r) => [d(r, 1, 2)], wazne: 1,
    tekst: (x, los) => `Noworoczne życzenia ${gora(x) ? "zarządu i trenera dla kibiców w klubowej telewizji" : "zarządu i drużyny na profilu klubu"}: ${los.z(["zdrowia, awansu i pełnych trybun", "spokoju, punktów i bez kontuzji", "żeby boisko schło szybciej niż zwykle"])}.` },
  { kod: "dzienBabci", nazwa: "Dzień Babci i Dziadka", kat: "swieta", ikona: "serce", daty: (r) => [d(r, 1, 21)], wazne: 1,
    tekst: (x, los) => `Dzień Babci i Dziadka: ${los.z(["dzieci z akademii zaprosiły dziadków na trening pokazowy", "dziadkowie juniorów na hali z wnuczętami", "konkurs rzutów karnych babć i dziadków"])}. ${los.z(["Najstarszy uczestnik — 84 lata, strzelił gola.", "Babcie przyniosły ciasta.", "Wzruszeń co niemiara."])}` },
  { kod: "pierwszyTrening", nazwa: "Pierwszy trening po przerwie", kat: "oboz", ikona: "hantel", mies: [1, 6, 7], cd: 150, waga: (x) => (x.c.okres ? 1.1 : 0.25),
    tekst: (x, los) => `Pierwszy trening po przerwie: ${los.z(["testy wydolnościowe i pomiar tkanki tłuszczowej", "zapoznanie z nowymi zawodnikami", "spokojny rozruch i rozmowa o celach", "zdjęcie drużynowe do kalendarza klubu"])}. ${los.z(["Dwóch testowanych z innych klubów.", "Frekwencja pełna.", "Pogoda nie rozpieszcza."])}` },
  { kod: "kalendarzKlubowy", kat: "sponsorzy", ikona: "kalendarz", mies: [11, 12], cd: 300, waga: 0.6, ef: { wiz: 1 },
    tekst: (x, los) => `Klubowy kalendarz na nowy rok: ${los.z(["zawodnicy na zdjęciach w miejscach w mieście", "dzieci z akademii z pierwszą drużyną", "archiwalne zdjęcia z historii klubu", "sponsorzy i zawodnicy w ich firmach"])}. ${los.z(["Sprzedaż w bufecie i na meczach.", "Dochód na akademię.", "Pierwszy nakład zniknął w tydzień."])}` },
];
