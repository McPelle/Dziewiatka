// Wydarzenia i społeczność: jubileusz (przygotowania), Galeria Sław (nominacje → głosowanie → gala), mecze charytatywne,
// mecz pożegnalny legendy, pożegnanie zawodnika, odsłonięcie muralu (pomysł → zbiórka → malowanie → odsłonięcie),
// tablica pamiątkowa, wystawa pamiątek, książka o historii, turnieje dla dzieci i oldbojów, współpraca ze szkołą, OSP, KGW,
// domem kultury, Dzień Dziecka (stała data), festyn wiejski, bal sportowca, sylwester klubowy.
// Wszystkie osoby spoza klubu — generowane z DNA (gosc); legendy klubu — wymyślone (nie przypisujemy faktów prawdziwym ludziom).
import { rokZalozeniaKlubu } from "../../generatorSwiata/fakty";
import type { SzczebelZycia } from "../typy";
import { cz, dop, duza, firma, gora, gosc, kw, ktos, media, odmL, pot, prezes, pz, rola, wies, zaw, zl } from "./pomoc";
import type { DefZd, XZ } from "./typy";

const GORA: SzczebelZycia[] = ["elita", "centralny"];
const NIE_ELITA: SzczebelZycia[] = ["centralny", "trzecia", "regionalny", "gminny"];
const AMAT: SzczebelZycia[] = ["trzecia", "regionalny", "gminny"];
const DOL: SzczebelZycia[] = ["regionalny", "gminny"];
const d = (r: number, m: number, dd: number) => new Date(r, m - 1, dd);
const lat = (x: XZ) => { const r = rokZalozeniaKlubu(x.k, x.s.sezon); return r ? x.s.sezon - r : null; };
const legenda = (x: XZ, nr: number | string) => gosc(x, "legenda", nr, { plec: "M", wiek: [58, 84] });
const POZ = ["bramkarz", "obrońca", "pomocnik", "napastnik", "skrzydłowy", "stoper", "kapitan drużyny"];

export const ZD_SPOLECZNOSC: DefZd[] = [
  // ═══════════ GALERIA SŁAW (łańcuch) ═══════════
  { kod: "galeriaNominacje", kat: "historia", ikona: "gwiazda", mies: [9, 10, 11, 3, 4], cd: 400, waga: 0.5, wazne: 2,
    tekst: (x, los) => { const kand = [0, 1, 2].map((i) => legenda(x, `gs${x.s.sezon}-${i}`)); const p = los.kilka(POZ, 3);
      return { t: `Klub ${x.st.kronika?.some((w) => w.kod === "galeriaGala") ? "wybiera kolejnych członków klubowej Galerii Sław" : "zakłada klubową Galerię Sław"}. Nominowani: ${kand.map((g, i) => `${g.pelne} (${p[i]})`).join(", ")}. Głosują kibice i członkowie klubu.`, dane: { k0: kand[0].pelne, k1: kand[1].pelne, k2: kand[2].pelne, p0: p[0], p1: p[1], p2: p[2] } }; },
    dalej: { kod: "galeriaGlosowanie", za: [12, 20] } },
  { kod: "galeriaGlosowanie", kat: "historia", ikona: "wykres", krok: true, wazne: 1, nazwa: "Klubowa Galeria Sław — głosowanie",
    tekst: (x, los) => { const i = los.int(0, 2); return { t: `Głosowanie do klubowej Galerii Sław na finiszu: prowadzi ${x.dane[`k${i}`]} — ${los.z(["kibice przypominają jego gola z meczu o awans", "najstarsi pamiętają, jak grał ze złamanym palcem", "dawni koledzy z boiska agitują w bufecie"])}.`, dane: { ...x.dane, wyg: String(x.dane[`k${i}`]), wygP: String(x.dane[`p${i}`]) } }; },
    dalej: { kod: "galeriaGala", za: [6, 14] } },
  { kod: "galeriaGala", kat: "historia", ikona: "medal", krok: true, wazne: 3, ef: { wiz: 2, trybuny: 2, nastroj: 2 }, nazwa: "Klubowa Galeria Sław — gala",
    tekst: (x, los) => `Gala klubowej Galerii Sław: ${x.dane.wyg} (${x.dane.wygP}) dołącza do grona zasłużonych. ${gora(x) ? "Portret w hallu stadionu, pamiątkowa gwiazda przy wejściu." : los.z(["Zdjęcie w ramce zawisło w bufecie obok proporców.", "Tabliczka z nazwiskiem przy wejściu do szatni.", "Okolicznościowy dyplom i brawa całego miasteczka."])} ${los.z(["Wzruszony laureat opowiadał o meczach sprzed lat.", "Na sali dawni koledzy z drużyny — niektórzy przyjechali z daleka.", "Wnuczka laureata nagrywała wszystko telefonem."])}` },
  // ═══════════ JUBILEUSZ (przygotowania przed decyzją z kalendarza) ═══════════
  { kod: "jubileuszZdjecia", kat: "historia", ikona: "aparat", cd: 300, waga: (x) => { const l = lat(x); return l != null && l % 5 === 0 && x.c.miesiac >= 6 && x.c.miesiac <= 9 ? 2 : 0; },
    tekst: (x, los) => { const k = rola(x, "kronikarz"); return `Przed jubileuszem ${lat(x)}-lecia ${k ? k.potocznie : "kronikarz"} ${los.z(["zbiera stare zdjęcia od rodzin dawnych zawodników", "skanuje kroniki klubowe z lat siedemdziesiątych i osiemdziesiątych", "szuka składu z pierwszego meczu po założeniu klubu", "prosi kibiców o pamiątki na wystawę"]).replace("zbiera", cz(k, "zbiera", "zbiera"))}. ${los.z(["Jedna z rodzin przyniosła wełnianą koszulkę z lat 60.", "Znalazł się proporczyk z meczu sprzed pół wieku.", "Album z wycinkami z gazet ma 300 stron."])}`; } },
  { kod: "wystawaPamiatek", kat: "historia", ikona: "muzeum", cd: 400, waga: 0.35, wazne: 2, ef: { wiz: 2 },
    tekst: (x, los) => `Wystawa pamiątek klubowych ${los.z(["w domu kultury", "w szkole", "w hallu urzędu", "w klubowej sali"])}: ${los.z(["stare koszulki, proporczyki i puchary", "zdjęcia drużyn od lat pięćdziesiątych", "kroniki i bilety z historycznych meczów"])}. ${los.z(["Przez tydzień przyszło kilkaset osób.", "Klasy z podstawówki na lekcji historii regionu.", "Najstarsi kibice rozpoznają się na zdjęciach."])}` },
  { kod: "ksiazkaHistoria", kat: "historia", ikona: "ksiazka", cd: 900, waga: 0.2, wazne: 2, ef: { wiz: 2 },
    tekst: (x, los) => { const a = gosc(x, "autorKsiazki", 0, { wiek: [40, 75] }); return `Lokalny pasjonat historii, ${a.pelne}, ${cz(a, "kończy", "kończy")} książkę o dziejach klubu — ${los.int(180, 420)} stron, setki zdjęć. ${los.z(["Promocja w bibliotece miejskiej.", "Wydanie z dotacji gminy i od sponsorów.", "Klub kupi egzemplarze dla zawodników i szkół."])}`; } },
  { kod: "tablicaPamiatkowa", kat: "historia", ikona: "medal", cd: 700, waga: 0.25, wazne: 2,
    tekst: (x, los) => { const g = legenda(x, `tablica${x.s.sezon}`); return `Odsłonięcie tablicy pamiątkowej przy wejściu na stadion — ${g.pelne}, ${los.z(["założyciel sekcji juniorów", "wieloletni prezes", "trener, który wprowadził klub do wyższej ligi", "kierownik drużyny przez 30 lat"])}. ${los.z(["Przyszła rodzina, dawni zawodnicy i władze gminy.", "Minuta ciszy przed meczem.", "Tablicę ufundowali członkowie klubu."])}`; } },
  { kod: "trybunaImienia", kat: "historia", ikona: "stadion", sz: ["elita", "centralny", "trzecia"], cd: 1200, waga: 0.12, wazne: 3, ef: { trybuny: 3 },
    tekst: (x, los) => { const g = legenda(x, "trybuna"); return `Uchwała zarządu: trybuna ${los.z(["wschodnia", "zachodnia", "główna"])} będzie nosić imię ${dop(g)} — legendy klubu z lat ${los.z(["70", "80", "60"])}. ${los.z(["Pomysł kibiców poparty przez członków.", "Uroczystość przed meczem ligowym.", "Rodzina dostanie pamiątkowe krzesełko."])}`; } },
  // ═══════════ MURAL (łańcuch) ═══════════
  { kod: "muralPomysl", kat: "spolecznosc", ikona: "zarowka", cd: 700, waga: 0.35, wazne: 2,
    tekst: (x, los) => { const a = gosc(x, "muralista", 0, { wiek: [22, 45] }); return { t: `Kibice i ${los.z(["lokalny artysta", "uczniowie liceum plastycznego", "grafficiarz z sąsiedniego miasta"])} — ${a.pelne} — proponują mural ${los.z(["na ścianie budynku klubowego", "na murze przy stadionie", "na ścianie bloku przy ulicy prowadzącej na boisko"])}: ${los.z(["herb i rok założenia", "drużyna z pierwszego awansu", "postać legendarnego kapitana", "kibice na trybunie z szalikami"])}.`, dane: { art: a.pelne } }; },
    dec: (x, dd) => ({ tytul: "Mural klubowy — wsparcie?", dom: "nic", opcje: [
      { id: "klub", et: `Klub dopłaci do farb i rusztowania (${zl(kw(x, 900))})`, ef: { kasa: -kw(x, 900), trybuny: 3, wiz: 2 }, wynik: "Klub dorzucił się do farb. Zbiórka wśród kibiców ruszyła z kopyta.", dalej: { kod: "muralZbiorka", za: [10, 20] } },
      { id: "sponsor", et: "Poprosić sponsora o rusztowanie i farby", ef: { trybuny: 2, wiz: 1 }, wynik: "Sponsor dorzuci rusztowanie — w zamian małe logo w rogu muralu.", dalej: { kod: "muralZbiorka", za: [10, 20] } },
      { id: "nic", et: "Niech kibice organizują sami", wynik: "Kibice robią to sami — będzie dłużej, ale zbiórka ruszyła.", dalej: { kod: "muralZbiorka", za: [20, 40], szansa: 0.6 } },
    ] }) },
  { kod: "muralZbiorka", kat: "spolecznosc", ikona: "monety", krok: true, wazne: 1, nazwa: "Mural — zbiórka",
    tekst: (x, los) => `Zbiórka na mural: ${los.int(55, 100)}% celu. ${los.z(["Licytacja koszulki meczowej przyniosła najwięcej.", "Puszki przy wejściu na mecz.", "Wpłaty od kibiców mieszkających za granicą."])} ${x.dane.art} ${los.z(["robi szkice", "pokazał projekt na profilu klubu", "zapowiada malowanie przy dobrej pogodzie"])}.`,
    dalej: { kod: "muralMalowanie", za: [14, 30] } },
  { kod: "muralMalowanie", kat: "spolecznosc", ikona: "zarowka", krok: true, wazne: 1, nazwa: "Mural — malowanie",
    tekst: (x, los) => `Malowanie muralu trwa: rusztowanie, ${los.int(30, 140)} puszek farby, ${x.dane.art} ${los.z(["od świtu", "z dwójką pomocników", "z dziećmi z akademii przy dolnych partiach"])}. ${los.z(["Przechodnie robią zdjęcia.", "Kierowcy trąbią z aprobatą.", "Deszcz przerwał prace na dwa dni."])}`,
    dalej: { kod: "muralOdsloniecie", za: [7, 15] } },
  { kod: "muralOdsloniecie", kat: "spolecznosc", ikona: "medal", krok: true, wazne: 3, ef: { trybuny: 4, wiz: 3, nastroj: 2 }, nazwa: "Odsłonięcie muralu",
    tekst: (x, los) => `Odsłonięcie muralu! ${los.z(["Przyszła drużyna w strojach meczowych", "Kibice odpalili zimne ognie i zaśpiewali klubowe przyśpiewki", "Przecięcie wstęgi przez najstarszego kibica"])}. ${los.z(["W mediach społecznościowych zdjęcia obiegły cały region.", "Lokalna gazeta dała zdjęcie na okładkę.", "Mural już stał się punktem spotkań przed meczami."])}` },
  // ═══════════ MECZE: charytatywny, pożegnalny, oldboje ═══════════
  { kod: "meczCharytatywny", kat: "spolecznosc", ikona: "serce", cd: 260, waga: 0.6, wazne: 3,
    tekst: (x, los) => { const g = gosc(x, "podopieczny", x.s.sezon, { wiek: [4, 16] }); return { t: `Propozycja meczu charytatywnego: ${los.z(["oldboje klubu kontra samorządowcy i lokalni przedsiębiorcy", "drużyna kontra strażacy i policjanci", "rodzice juniorów kontra trenerzy", "klub kontra artyści i dziennikarze z regionu"])} — dochód na leczenie ${g.imie} z okolicy.`, dane: { im: g.imie } }; },
    dec: (x, dd) => ({ tytul: "Mecz charytatywny — termin i udział", dom: "nie", opcje: [
      { id: "tak", et: "Zorganizować z udziałem pierwszej drużyny", opis: "jeden trening mniej, ale wielka sprawa", ef: { wiz: 5, trybuny: 3, kibice: 2, nastroj: 2 }, wynik: `Mecz odbył się przy pełnej trybunie. Zebrano kilkanaście tysięcy złotych dla ${dd.im}.`, dalej: { kod: "meczCharytatywnyEcho", za: [5, 12] } },
      { id: "oldboje", et: "Niech grają oldboje i sztab, drużyna pomaga przy organizacji", ef: { wiz: 3, trybuny: 1, nastroj: 1 }, wynik: "Oldboje i sztab na boisku, zawodnicy przy puszkach i grillu. Cel zbiórki osiągnięty." },
      { id: "nie", et: "Nie teraz — kalendarz za ciasny", wynik: "Klub odmówił terminu. Zbiórka odbyła się bez udziału drużyny." },
    ] }) },
  { kod: "meczCharytatywnyEcho", kat: "spolecznosc", ikona: "serce", krok: true, wazne: 1, nazwa: "Mecz charytatywny — podziękowania",
    tekst: (x, los) => `Rodzina ${x.dane.im} ${los.z(["przyszła na trening podziękować drużynie", "przysłała list do klubu", "nagrała film z podziękowaniami"])}. ${los.z(["W szatni cisza, potem brawa.", "Kapitan schował list do szafki.", "Trener: „Po to też jest piłka”."])}` },
  { kod: "meczPozegnalnyZapowiedz", kat: "historia", ikona: "medal", cd: 500, waga: 0.3, wazne: 2, mies: [5, 6, 7, 8, 9],
    tekst: (x, los) => { const g = legenda(x, `pozegnanie${x.s.sezon}`); return { t: `Klub zapowiada mecz pożegnalny ${dop(g)} — ${los.z(["rekordzisty występów w barwach klubu", "napastnika, który strzelił gola w meczu o awans", "kapitana z czasów największych sukcesów", "bramkarza, który bronił przez 18 sezonów"])}. Na boisku: przyjaciele legendy kontra obecna drużyna.`, dane: { leg: g.pelne, legD: dop(g) } }; },
    dalej: { kod: "meczPozegnalnyZaproszenia", za: [10, 20] } },
  { kod: "meczPozegnalnyZaproszenia", kat: "historia", ikona: "dokument", krok: true, wazne: 1, nazwa: "Mecz pożegnalny — zaproszenia",
    tekst: (x, los) => `Mecz pożegnalny ${x.dane.legD ?? x.dane.leg}: potwierdzili przyjazd ${los.z(["koledzy z dawnej drużyny — niektórzy z drugiego końca Polski", "byli trenerzy i dwóch dawnych prezesów", "zawodnicy, z którymi grał w młodości"])}. ${los.z(["Program: mecz, tort, wspomnienia przy grillu.", "Spiker szykuje wspomnieniowy film na przerwę.", "Klub zamówił okolicznościowe koszulki."])}`,
    dalej: { kod: "meczPozegnalny", za: [10, 20] } },
  { kod: "meczPozegnalny", kat: "historia", ikona: "medal", krok: true, wazne: 3, ef: { trybuny: 3, wiz: 2, nastroj: 3 }, nazwa: "Mecz pożegnalny legendy",
    tekst: (x, los) => `Mecz pożegnalny ${x.dane.legD ?? x.dane.leg}: ${los.int(4, 9)}:${los.int(3, 8)} dla przyjaciół legendy — kto by liczył. ${los.z(["W 10. minucie zmiana i szpaler obu drużyn.", "Legenda strzeliła karnego — bramkarz rzucił się w drugą stronę „z szacunku”.", "Na koniec koszulka z numerem legendy oprawiona w ramę i zastrzeżona symbolicznie."])} ${los.z(["Trybuny pełne jak na derbach.", "Łzy w oczach nawet u twardzieli.", "Impreza trwała do późnej nocy."])}` },
  { kod: "pozegnanieZawodnika", kat: "szatnia", ikona: "medal", mies: [5, 6], cd: 300, waga: (x) => (x.kadra.some((z) => z.wiek >= 33 && !z.realny) ? 1 : 0), wazne: 2, ef: { nastroj: 2, trybuny: 1 },
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.wiek >= 33); if (!z) return null; return `${pz(z)} (${z.wiek} l.) zapowiada, że ostatni mecz sezonu będzie jego pożegnaniem z drużyną. ${los.z(["Klub przygotuje szpaler i oprawioną koszulkę.", "Kibice szykują transparent z podziękowaniem.", "Zostaje w klubie — jako trener młodzieży.", "Synowie wyprowadzą go na murawę."])}`; } },
  { kod: "oldbojeTurniej", kat: "spolecznosc", ikona: "puchar", sz: NIE_ELITA, cd: 250, waga: 0.4,
    tekst: (x, los) => `Oldboje klubu ${los.z(["wygrali turniej oldbojów powiatu", "zajęli drugie miejsce w turnieju halowym", "pojechali na turniej do miasta partnerskiego", "rozegrali mecz z oldbojami sąsiedniej wsi — remis i dogrywka przy grillu"])}. ${los.z(["Najstarszy zawodnik miał 63 lata.", "Dwóch byłych kapitanów w jednej linii obrony.", "Kontuzje? Jedna — łydka, jak zwykle."])}` },
  // ═══════════ DZIECI, SZKOŁY, SPOŁECZNOŚĆ ═══════════
  { kod: "dzienDziecka", nazwa: "Dzień Dziecka na boisku", kat: "spolecznosc", ikona: "pilka", daty: (r) => [d(r, 6, 1)], wazne: 2, ef: { wiz: 2, trybuny: 1 },
    tekst: (x, los) => `Dzień Dziecka w klubie: ${gora(x) ? los.z(["piknik na stadionie z zawodnikami pierwszej drużyny", "zwiedzanie szatni i sesja autografów", "trening z zawodnikami dla 300 dzieci"]) : los.z(["turniej dla przedszkolaków, dmuchańce i wata cukrowa", "mecz dzieci kontra rodzice", "konkurs strzałów na celność i medale dla wszystkich", "wspólne ognisko z kiełbaskami"])}. ${los.z(["Zgody rodziców na zdjęcia zebrane wcześniej.", "Zawodnicy rozdawali lody.", "Maskotka tańczyła do upadłego."])}` },
  { kod: "turniejOrlikow", kat: "spolecznosc", ikona: "puchar", cd: 160, waga: 0.6, ef: { wiz: 1 },
    tekst: (x, los) => `Klub zorganizował turniej ${los.z(["orlików", "żaków", "młodzików", "skrzatów"])} o puchar ${los.z(["prezesa klubu", "sponsora", x.u.gmina.wlodarzD, "dyrektora szkoły"])}: ${los.int(6, 16)} drużyn z okolicy. ${los.z(["Każde dziecko z medalem.", "Rodzice sprzedawali ciasta — dochód na sprzęt.", "Finał w strugach deszczu, nikt nie narzekał."])}` },
  { kod: "szkolaWspolpraca", kat: "spolecznosc", ikona: "czapka", cd: 250, waga: 0.5, ef: { wiz: 2 },
    tekst: (x, los) => { const g = gosc(x, "dyrektorSzkoly", 0, { wiek: [40, 62] }); return `${cz(g, "Dyrektor", "Dyrektorka")} szkoły ${g.pelne} i klub podpisali porozumienie: ${los.z(["zawodnicy poprowadzą lekcje WF", "klas sportowych nabór we wrześniu", "boisko szkolne do dyspozycji juniorów", "hala zimą za symboliczną opłatą"])}. ${los.z(["Dzieci zachwycone.", "Rodzice pytają o zapisy.", "Pierwsze zajęcia — w przyszłym tygodniu."])}`; } },
  { kod: "naborAkademia", kat: "spolecznosc", ikona: "czapka", mies: [8, 9], cd: 300, waga: 0.9,
    tekst: (x, los) => `Początek roku szkolnego — nabór do grup młodzieżowych: ${los.z(["plakaty w szkołach i sklepach", "dzień otwarty na boisku", "film z treningu dzieci w mediach społecznościowych"])}. ${los.z(["Na pierwsze zajęcia przyszło dwudziestu pięciolatków.", "Brakuje trenerów, nie dzieci.", "Rodzice dopytują o dojazdy na mecze."])}` },
  { kod: "ospWspolpraca", kat: "spolecznosc", ikona: "ogien", sz: DOL, cd: 160, waga: (x) => (wies(x) ? 0.8 : 0.2),
    tekst: (x, los) => `Ochotnicza straż pożarna ${los.z(["podlała boisko wodą z wozu — susza", "zabezpieczy festyn i parking", "pomogła wyciąć połamane drzewo za bramką", "zaprosiła drużynę na zawody sportowo-pożarnicze — będzie mecz OSP kontra klub"])}. ${los.z(["Połowa strażaków gra w oldbojach.", "Prezes klubu jest też druhem w OSP.", "W zamian klub zrobi turniej dla młodzieżowej drużyny pożarniczej."])}` },
  { kod: "kgwCiasta", kat: "spolecznosc", ikona: "serce", sz: DOL, cd: 180, waga: (x) => (wies(x) ? 0.7 : 0.2),
    tekst: (x, los) => `Koło gospodyń wiejskich ${los.z(["upiekło ciasta na mecz — dochód na stroje juniorów", "przygotuje pierogi na festyn", "zaprasza drużynę na dożynki — w roli tragarzy wieńca", "zorganizowało kiermasz na rzecz klubu"])}. ${los.z(["Sernik rozszedł się w dziesięć minut.", "Zawodnicy dziękowali przez spikera.", "Prezes obiecał w zamian koszenie placu przy świetlicy."])}` },
  { kod: "festynWiejski", kat: "spolecznosc", ikona: "flaga", sz: DOL, mies: [6, 7, 8], cd: 300, waga: 0.9, wazne: 3,
    tekst: (x, los) => ({ t: `${wies(x) ? "Festyn wiejski" : "Festyn miejski"} na boisku: ${los.z(["scena, zespół weselny i dmuchańce", "turniej sołectw w przeciąganiu liny", "pokaz strażaków i loteria fantowa", "mecz kawalerów kontra żonatych"])}. Organizatorzy pytają, czy klub poprowadzi grill i stoisko z loterią — dochód dzielony.` }),
    dec: (x) => ({ tytul: "Festyn na boisku — udział klubu", dom: "nie", opcje: [
      { id: "grill", et: "Klub prowadzi grill i loterię", opis: "dyżury zawodników i działaczy", ef: { kasa: kw(x, 700), wiz: 3, gmina: 2, nastroj: 1 }, wynik: "Zawodnicy przy grillu, działacze przy loterii. Kasa klubu wyraźnie grubsza, ludzie zadowoleni." },
      { id: "mecz", et: "Klub gra pokazowy mecz z dziećmi", ef: { wiz: 2, trybuny: 1 }, wynik: "Mecz drużyny z dziećmi rozbawił cały festyn. Kilka nowych zapisów do akademii." },
      { id: "nie", et: "Odpuścić — w weekend mecz", wynik: "Klub nie uczestniczył. Boisko po festynie trzeba było sprzątać kilka godzin." },
    ] }) },
  { kod: "gokWspolpraca", kat: "spolecznosc", ikona: "mikrofon", sz: DOL, cd: 300, waga: 0.3,
    tekst: (x, los) => `Dom kultury i klub ${los.z(["robią wspólną imprezę na rozpoczęcie lata", "organizują kino plenerowe na boisku — film o piłce", "zapraszają na wieczór wspomnień z dawnymi zawodnikami", "szykują Mikołajki dla dzieci"])}. ${los.z(["Plakat zaprojektowali uczniowie.", "Wstęp wolny.", "Klub zapewnia ławki."])}` },
  { kod: "balSportowca", kat: "spolecznosc", ikona: "gwiazda", sz: AMAT, mies: [1, 2], cd: 300, waga: 0.8, wazne: 2,
    tekst: (x, los) => { const f = firma(x, "bal", x.s.sezon); return `Karnawałowy bal sportowca ${los.z(["w remizie", "w sali weselnej", "w domu kultury"])}: ${odmL(los.int(60, 180), "osoba", "osoby", "osób")}, orkiestra, ${los.z(["loteria z nagrodami od sponsorów", "licytacja piłki z podpisami", "konkurs tańca dla zawodników"])}. ${los.z([`Catering — ${f.nazwa}.`, "Dochód na obóz juniorów.", "Prezes przemówił krótko — pierwszy raz w historii."])}`; } },
  { kod: "sylwesterKlubowy", nazwa: "Sylwester klubowy", kat: "spolecznosc", ikona: "gwiazda", daty: (r) => [d(r, 12, 31)], sz: ["regionalny", "gminny"], wazne: 1,
    kiedy: (x) => (x.u.gmina.tys < 30),
    tekst: (x, los) => `Klub organizuje sylwestra ${los.z(["w remizie", "w świetlicy", "w sali przy szkole"])} — bilety po ${los.z(["150", "200", "250"])} zł od pary, dochód na sprzęt. ${los.z(["Zespół z sąsiedniej wsi.", "Bigos od pani z bufetu.", "O północy fajerwerki za boiskiem — daleko od budynków."])}` },
  { kod: "zbiorkaZywnosci", kat: "spolecznosc", ikona: "serce", mies: [11, 12], cd: 300, waga: 0.6, ef: { wiz: 2 },
    tekst: (x, los) => `Przed świętami klub zbiera ${los.z(["żywność dla potrzebujących rodzin z gminy", "prezenty dla domu dziecka", "paczki dla samotnych seniorów"])}: ${los.z(["kosz przy wejściu na mecz", "zbiórka w szatniach wszystkich drużyn", "zawodnicy pakują paczki w klubowej sali"])}. ${los.z(["Rozwiozą je zawodnicy w Wigilię rano.", "Pomaga ośrodek pomocy społecznej.", "Juniorzy przygotowali kartki z życzeniami."])}` },
  { kod: "dzienOtwartyAkademii", kat: "spolecznosc", ikona: "dom", cd: 250, waga: 0.4, ef: { wiz: 1 },
    tekst: (x, los) => `Dzień otwarty akademii: ${los.z(["rodzice obejrzeli trening grup młodzieżowych", "pokaz testów sprawnościowych", "spotkanie z dietetykiem i fizjoterapeutą"])}. ${los.z(["Kilkanaście nowych zapisów.", "Najwięcej pytań o grupy dziewcząt.", "Kawa i ciasto w bufecie."])}` },
  { kod: "wolontariuszeDzien", kat: "spolecznosc", ikona: "serce", mies: [12], cd: 300, waga: 0.5, ef: { nastroj: 2 },
    kiedy: (x) => x.c.data.getDate() >= 3 && x.c.data.getDate() <= 8,
    tekst: (x, los) => { const w = ktos(x, ["wolontariusz", "dzialacz"], los); return `Międzynarodowy Dzień Wolontariusza — klub dziękuje ludziom, którzy pracują za darmo: ${w ? `${w.potocznie} i reszta` : "wolontariusze"} ${los.z(["dostali dyplomy i szaliki", "zaproszeni na kolację z drużyną", "z podziękowaniami od spikera na meczu"])}.`; } },
  { kod: "kapsulaCzasu", kat: "historia", ikona: "zegar", cd: 1500, waga: 0.08,
    tekst: (x, los) => `Przy budowie ${los.z(["nowej szatni", "trybuny", "ogrodzenia"])} członkowie zakopali kapsułę czasu: lista składu, gazeta z tego tygodnia, szalik i list do kibiców za 50 lat. ${los.z(["Otwarcie — na stulecie klubu.", "Kronikarz wpisał lokalizację do kroniki.", "Każdy zawodnik dopisał jedno zdanie."])}` },
];
