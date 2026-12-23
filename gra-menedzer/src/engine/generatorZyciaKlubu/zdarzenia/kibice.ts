// Kibice i stadion: stowarzyszenie kibiców, spotkania, oprawy (bez polityki), karnety, frekwencja, wyjazdy, sektor gości,
// zakazy stadionowe (WYŁĄCZNIE ogólnie, bez przypisywania incydentów jakimkolwiek grupom), służby porządkowe i informacyjne,
// akcje charytatywne kibiców (krwiodawstwo, zbiórki), maskotka, hymn, najstarszy kibic, kibice z emigracji.
// Realia (komentarze): ustawa o bezpieczeństwie imprez masowych — impreza masowa na stadionie od 1000 miejsc, zakaz wstępu
// orzekany przez sąd (zakaz stadionowy) albo zakaz klubowy, służby porządkowe i informacyjne z identyfikatorami, monitoring,
// identyfikacja osób na meczach Ekstraklasy i 1. Ligi; podręcznik licencyjny — wydzielony sektor dla kibiców gości.
import type { SzczebelZycia } from "../typy";
import { cz, duza, gora, gosc, kw, odmL, rola, zl, zRywalem } from "./pomoc";
import type { DefZd } from "./typy";
import { relacjaZNajblizszym } from "../../kibiceRelacje/siec";
import { osobaSwiata } from "../../ludzieSwiata/odczyt";

const GORA: SzczebelZycia[] = ["elita", "centralny"];
const SREDNI: SzczebelZycia[] = ["elita", "centralny", "trzecia"];
const NIE_ELITA: SzczebelZycia[] = ["centralny", "trzecia", "regionalny", "gminny"];
const AMAT: SzczebelZycia[] = ["trzecia", "regionalny", "gminny"];
const DOL: SzczebelZycia[] = ["regionalny", "gminny"];
const NIE_GMINNY: SzczebelZycia[] = ["elita", "centralny", "trzecia", "regionalny"];
const masowa = (p: number) => p >= 1000;

export const ZD_KIBICE: DefZd[] = [
  { kod: "spotkanieKibice", kat: "kibice", ikona: "osoby", sz: NIE_GMINNY, cd: 120, waga: (x) => ((x.st.mier?.trybuny ?? 50) < 45 ? 1.4 : 0.7), wazne: 3,
    tekst: (x, los) => ({ t: `${gora(x) ? "Działacze stowarzyszenia kibiców" : "Najaktywniejsi kibice"} ${los.z(["proszą o spotkanie z trenerem i zarządem", "chcą zaprosić trenera na spotkanie w klubowej sali", "chcą porozmawiać o celach na rundę"])}. Tematy: ${los.z(["ceny biletów i karnetów", "skład i młodzi wychowankowie", "wyjazdy i sektor gości", "styl gry i ostatnie wyniki", "oprawa na mecz jubileuszowy"])}.` }),
    dec: (x) => ({ tytul: "Spotkanie z kibicami", dom: "prezes", opcje: [
      { id: "sam", et: "Pójść osobiście i odpowiadać na pytania", ef: (xx, los) => (los.szansa(0.75) ? { kibice: 3, trybuny: 5 } : { kibice: -1, trybuny: 1 }), wynik: (xx, los) => (los.szansa(0.75) ? "Dwie godziny szczerej rozmowy. Kibice wyszli z poczuciem, że trener „jest stąd” — nawet jeśli nie jest." : "Rozmowa była trudna, padło kilka ostrych słów. Ale kibice docenili, że trener przyszedł.") },
      { id: "druzyna", et: "Przyjść z kapitanem i dwoma zawodnikami", ef: { kibice: 2, trybuny: 4, morale: 1 }, wynik: "Kapitan opowiedział o szatni, młodzi rozdali autografy dzieciom. Atmosfera świetna." },
      { id: "prezes", et: "Wysłać prezesa — trener ma trening", ef: { trybuny: -2 }, wynik: "Na spotkaniu był tylko zarząd. Kibice zapamiętali pusty fotel trenera." },
    ] }) },
  { kod: "stowarzyszenieKibicowZal", kat: "kibice", ikona: "dokument", sz: ["centralny", "trzecia", "regionalny"], cd: 900, waga: 0.3, wazne: 2, ef: { trybuny: 3 },
    tekst: (x, los) => `Kibice zakładają stowarzyszenie — statut gotowy, wniosek do KRS złożony. Cele: ${los.z(["organizacja wyjazdów i opraw", "pomoc klubowi przy akademii", "zbiórki charytatywne i krwiodawstwo"])}. Zarząd klubu zapowiada umowę o współpracy — ${los.z(["z zasadami bezpieczeństwa na piśmie", "z jednym koordynatorem do kontaktu", "z dostępem do magazynu na oprawy"])}.` },
  { kod: "porozumienieKibice", kat: "kibice", ikona: "umowa", sz: GORA, cd: 500, waga: 0.3, ef: { trybuny: 2 },
    tekst: (x, los) => { const b = rola(x, "bezpieczenstwo"); return `Klub i stowarzyszenie kibiców podpisały porozumienie: ${los.z(["koordynator ds. kibiców (SLO) jako stały łącznik", "zasady zgłaszania opraw z wyprzedzeniem", "wspólne akcje charytatywne", "procedury na mecze wyjazdowe"])}. ${b ? `${duza(b.potocznie)}: „Lepiej rozmawiać przed meczem niż po”.` : ""}`; } },
  { kod: "oprawaMalowanie", kat: "kibice", ikona: "flaga", sz: NIE_GMINNY, cd: 90, waga: 0.9, wazne: 3,
    tekst: (x, los) => ({ t: `Kibice szykują oprawę na ${los.z(["mecz u siebie z najbliższym rywalem", "jubileuszowy mecz", "ostatni mecz rundy", "najważniejszy mecz rundy"])}: ${los.z(["sektorówka w barwach klubu z herbem", "kartoniada na całą trybunę", "transparent z rokiem założenia", "flagi na kijach dla dzieci", "malowana płachta z sylwetką legendarnego kapitana"])}. Proszą o ${los.z(["halę do malowania", "magazyn na stadionie na dwa tygodnie", "dostęp do trybuny dzień wcześniej"])}.` }),
    dec: (x) => ({ tytul: "Kibice proszą o miejsce do malowania oprawy", dom: "zarzad", opcje: [
      { id: "tak", et: "Udostępnić miejsce (z kluczem u kierownika)", ef: { trybuny: 5, kibice: 2, nastroj: 1 }, wynik: "Przez dwa tygodnie wieczorami malowanie. Oprawa wyszła okazale — sami kibice dziękują przez spikera." },
      { id: "warunki", et: "Udostępnić pod warunkiem zgłoszenia treści oprawy", ef: { trybuny: 2, kibice: 1, zarzad: 1 }, wynik: "Treść zgłoszona, zatwierdzona — bez żadnych podtekstów. Klub i kibice zadowoleni." },
      { id: "zarzad", et: "Zostawić to zarządowi", wynik: "Zarząd odpowiedział po tygodniu — kibice malowali w garażu jednego z nich." },
    ] }) },
  { kod: "oprawaProsta", kat: "kibice", ikona: "flaga", sz: DOL, cd: 100, waga: 0.6, ef: { trybuny: 1 },
    tekst: (x, los) => `Kibice przygotowali ${los.z(["kilka flag na płot", "nowy transparent z nazwą miejscowości", "szaliki w barwach klubu dla dzieci", "bęben i dwie trąbki"])} na niedzielny mecz. ${los.z(["Na trybunie ~40 osób, ale słychać ich na całe boisko.", "Flagi wiszą od rana na siatce za bramką.", "Prezes obiecał im kiełbaski po meczu."])}` },
  { kod: "karnetyStart", kat: "kibice", ikona: "bilet", sz: NIE_GMINNY, mies: [6, 7, 1], cd: 150, waga: 1.3,
    tekst: (x, los) => `Rusza sprzedaż karnetów na ${x.c.miesiac === 1 ? "rundę wiosenną" : "nowy sezon"}: ${gora(x) ? los.z(["pierwszeństwo dla posiadaczy karnetów z poprzedniego sezonu", "karnet rodzinny i studencki", "przedsprzedaż w klubowym sklepie i przez internet"]) : los.z(["karnet za cenę ośmiu biletów", "karnet rodzinny — dzieci za darmo", "sprzedaż w bufecie i u kierownika"])}. ${los.z(["Pierwszego dnia kolejka przed kasą.", "Klub liczy na rekord.", "Sprzedaż idzie spokojnie."])}` },
  { kod: "karnetyWynik", kat: "kibice", ikona: "wykres", sz: NIE_GMINNY, mies: [8, 9, 2, 3], cd: 150, waga: 0.8,
    tekst: (x, los) => { const n = Math.max(20, Math.round((x.c.pojemnosc || 600) * (0.04 + los.f() * 0.18) * (1 + x.c.seria * 0.03))); return `Podsumowanie sprzedaży karnetów: ${n.toLocaleString("pl-PL")} ${odmL(n, "sztuka", "sztuki", "sztuk").replace(/^\d+ /, "")}${n > (x.c.pojemnosc || 600) * 0.15 ? " — najwięcej od lat" : ""}. ${los.z(["Najwięcej karnetów rodzinnych.", "Spora grupa nowych kibiców z osiedli.", "Część kibiców czeka na wyniki z początku rundy."])}`; } },
  { kod: "frekwencjaRekord", kat: "kibice", ikona: "osoby", cd: 200, waga: (x) => (x.c.seria >= 3 ? 1.5 : 0.2), ef: { trybuny: 3, wiz: 2 },
    tekst: (x, los) => `Po serii zwycięstw ${gora(x) ? "telefony w kasach dzwonią bez przerwy" : "w miasteczku mówi się tylko o drużynie"} — na najbliższy mecz zapowiada się ${gora(x) ? "frekwencja rekordowa w sezonie" : "komplet: ludzie przyjdą z własnymi krzesłami"}. ${los.z(["Klub dostawia ławki.", "Policja prosi o dodatkowe miejsca parkingowe.", "Bufet zamówił podwójną ilość kiełbasek."])}` },
  { kod: "frekwencjaSpadek", kat: "kibice", ikona: "wykres", cd: 200, waga: (x) => (x.c.seria <= -3 ? 1.4 : 0.15), ef: { trybuny: -2 },
    tekst: (x, los) => `Po serii porażek trybuny pustoszeją — ${gora(x) ? `frekwencja spadła o ${los.int(15, 35)}%` : "na ostatnim meczu garstka najwierniejszych"}. ${los.z(["Prezes liczy wpływy z biletów i wzdycha.", "Najstarsi kibice: „bywało gorzej”.", "W lokalnym portalu komentarze coraz ostrzejsze."])}` },
  { kod: "wyjazdKibicow", kat: "kibice", ikona: "autobus", sz: NIE_GMINNY, cd: 75, waga: (x) => (x.c.uSiebie === false && (x.c.odlegloscRywala ?? 0) > 60 ? 1.5 : 0.25),
    tekst: (x, los) => `Kibice organizują wyjazd na ${x.c.rywal ? `mecz ${zRywalem(x)}` : "najbliższy mecz wyjazdowy"}: ${gora(x) ? `${los.int(2, 6)} autokary, lista wyjazdowa zamknięta, bilety na sektor gości przez klub gospodarzy` : los.z(["jeden bus i kilka samochodów", "pociągiem, z przesiadką", "wynajęty autokar — zrzutka po 40 zł"])}. ${los.z(["Klub dorzucił szaliki.", "Kierownik przypomina: identyfikatory i dokumenty tożsamości.", "Zbiórka o świcie pod kościołem.", "Wracać będą w nocy."])}` },
  { kod: "sektorGosci", kat: "stadion", ikona: "tarcza", sz: SREDNI, cd: 100, waga: (x) => (x.c.uSiebie && x.c.dniDoMeczu != null && x.c.dniDoMeczu <= 5 ? 1.2 : 0),
    kiedy: (x) => masowa(x.c.pojemnosc),
    tekst: (x, los) => { const b = rola(x, "bezpieczenstwo"); return `Przed meczem ${zRywalem(x)}: wizja lokalna sektora gości z policją i kierownikiem ds. bezpieczeństwa gości. ${los.z(["Ustalono liczbę biletów dla przyjezdnych.", "Osobne wejście i parking dla autokarów gości.", "Bufet w sektorze gości — tylko napoje bez alkoholu.", "Dodatkowe toalety przenośne."])} ${b ? `${duza(b.potocznie)} ${cz(b, "podpisał", "podpisała")} protokół.` : ""}`; } },
  { kod: "zakazyOgolnie", kat: "stadion", ikona: "tarcza", sz: GORA, cd: 240, waga: 0.35,
    tekst: (x, los) => `Klub otrzymał zaktualizowaną informację o osobach objętych zakazem wstępu na imprezy masowe — dane trafiają do systemu identyfikacji przy bramkach. ${los.z(["Procedura rutynowa przed rundą.", "Kierownik ds. bezpieczeństwa przypomina stewardom o kontroli dokumentów.", "Klub przypomina, że zakaz obejmuje też mecze wyjazdowe."])}` },
  { kod: "zakazKlubowy", kat: "stadion", ikona: "tarcza", sz: SREDNI, cd: 300, waga: 0.25,
    tekst: (x, los) => `Zarząd rozpatrzył wnioski kierownika ds. bezpieczeństwa i nałożył ${odmL(los.int(1, 3), "zakaz klubowy", "zakazy klubowe", "zakazów klubowych")} za ${los.z(["wbiegnięcie na murawę", "rzucanie przedmiotami", "zniszczenie krzesełek"])} — na podstawie nagrań z monitoringu. ${los.z(["Ukarani mają prawo odwołania.", "Klub zapowiada konsekwencje za każde zachowanie narażające klub na kary.", "Informacja trafiła do systemu identyfikacji."])}` },
  { kod: "karaPirotechnika", kat: "stadion", ikona: "ostrzezenie", sz: GORA, cd: 200, waga: 0.35, wazne: 2, ef: { trybuny: -1 },
    tekst: (x, los) => `Komisja ligi nałożyła na klub karę finansową za ${los.z(["użycie środków pirotechnicznych na trybunie", "opóźnienie wznowienia gry po odpaleniu rac", "niewłaściwe zabezpieczenie przejścia na murawę"])} w ostatnim meczu domowym: ${zl(kw(x, los.int(2, 6) * 1000))}. ${los.z(["Klub rozważa odwołanie.", "Zarząd przypomina, że kary płaci klub — czyli wszyscy.", "Kierownik ds. bezpieczeństwa zapowiada dokładniejszą kontrolę przy bramkach."])}` },
  { kod: "szkolenieStewardow", kat: "stadion", ikona: "tarcza", sz: SREDNI, cd: 200, waga: 0.6,
    kiedy: (x) => masowa(x.c.pojemnosc),
    tekst: (x, los) => `Szkolenie służb porządkowych i informacyjnych przed rundą: ${los.z(["ewakuacja trybuny w ćwiczeniu z strażą pożarną", "kontrola wejść i rewizja osobista zgodnie z ustawą", "pierwsza pomoc i defibrylator", "nowe kamizelki i identyfikatory"])}. ${los.z(["Kilka nowych osób — głównie studenci.", "Firma ochroniarska wymieniła połowę składu.", "Na koniec test pisemny."])}` },
  { kod: "porzadkowiAmatorzy", kat: "stadion", ikona: "tarcza", sz: DOL, cd: 120, waga: 0.6,
    tekst: (x, los) => { const w = rola(x, "wolontariusz") ?? rola(x, "dzialacz"); return `Kierownik zawodów i porządkowi na niedzielę: ${w ? w.potocznie : "dwóch działaczy"} i ${los.z(["trzech ojców juniorów", "dwóch strażaków z OSP", "zawodnicy rezerw"])} w kamizelkach. ${los.z(["Kamizelki z napisem „porządkowy” — trzy pasują, czwarta za mała.", "Sędzia przed meczem sprawdzi, czy są.", "Lista porządkowych wpisana do protokołu."])}`; } },
  { kod: "monitoring", kat: "stadion", ikona: "aparat", sz: SREDNI, cd: 400, waga: 0.3,
    tekst: (x, los) => `Modernizacja monitoringu na stadionie: ${los.z(["nowe kamery nad sektorem gości", "rejestrator z dłuższym zapisem", "kamera przy kasach i bramkach"])}. ${los.z(["Wymóg licencyjny i ustawowy — bez tego nie ma imprezy masowej.", "Koszt dzielony z miastem.", "Montaż w przerwie między meczami."])}` },
  { kod: "krwiodawstwo", kat: "kibice", ikona: "serce", sz: NIE_GMINNY, cd: 180, waga: 0.7, ef: { wiz: 3, trybuny: 2 },
    tekst: (x, los) => `Kibice zorganizowali zbiórkę krwi pod stadionem: ${odmL(los.int(18, 90), "osoba oddała", "osoby oddały", "osób oddało")} ${los.int(8, 40)} litrów. ${los.z(["Zawodnicy też stanęli w kolejce — ci, którzy nie grają w weekend.", "Za każdą donację — klubowy szalik.", "Ambulans centrum krwiodawstwa stał od rana."])}` },
  { kod: "zbiorkaKibicow", kat: "kibice", ikona: "serce", cd: 160, waga: 0.6, ef: { wiz: 3 },
    tekst: (x, los) => { const g = gosc(x, "chory", x.s.sezon * 10 + x.c.miesiac, { wiek: [5, 14] }); return `${gora(x) ? "Kibice" : "Klub i kibice"} zbierają na leczenie ${g.plec === "K" ? "małej kibicki" : "małego kibica"} z okolicy — ${g.imie} ma ${odmL(6 + (g.dna % 8), "rok", "lata", "lat")}. ${los.z(["Licytacja koszulki z podpisami całej drużyny.", "Puszki na każdym meczu i turniej halowy.", "Mecz oldbojów — cały dochód na zbiórkę."])} ${los.z(["Pierwsze tysiące już na koncie.", "Zawodnicy dorzucili się z premii.", "W akcję włączyła się szkoła."])}`; } },
  { kod: "najstarszyKibic", kat: "kibice", ikona: "serce", cd: 500, waga: 0.35, ef: { trybuny: 2, wiz: 1 },
    tekst: (x, los) => { const g = gosc(x, "najstarszyKibic", 0, { wiek: [86, 96], plec: los.szansa(0.25) ? "K" : "M" }); return `${g.pelne} — najstarsz${g.plec === "K" ? "a kibicka" : "y kibic"} klubu — kończy ${odmL(los.int(88, 97), "rok", "lata", "lat").replace(/^1 rok$/, "rok")}. ${los.z(["Zaproszenie na najbliższy mecz, honorowe miejsce i tort w przerwie.", "Drużyna nagrała życzenia, kapitan zawiózł koszulkę z numerem.", "Spiker przypomni, że chodzi na mecze od czasów, gdy grano na łące za młynem."])}`; } },
  { kod: "kibiceEmigracja", kat: "kibice", ikona: "globus", sz: AMAT, mies: [12, 1, 7, 8], cd: 300, waga: 0.6,
    tekst: (x, los) => `${los.z(["Chłopaki z Anglii", "Ekipa z Holandii", "Kibice pracujący w Niemczech", "Kibice z Irlandii"])} zjechali do domu na ${x.c.miesiac >= 12 || x.c.miesiac <= 1 ? "święta" : "urlop"} i ${los.z(["od razu na mecz — z flagą „Daleko, ale z wami”", "kupili klubowi komplet piłek", "przywieźli nowe rękawice dla bramkarza", "pytają, czy mogą potrenować z rezerwami"])}.` },
  { kod: "maskotkaKonkurs", kat: "kibice", ikona: "gwiazda", sz: NIE_GMINNY, cd: 900, waga: 0.25, wazne: 2,
    tekst: (x, los) => ({ t: `Klub ogłasza konkurs na imię nowej maskotki: ${los.z(["sympatyczny niedźwiadek w barwach klubu", "lis z szalikiem", "żubr z piłką", "bocian w korkach"])}. Głosują dzieci z akademii i szkół.`, dane: { imie: los.z(["Gol", "Kopek", "Bramuś", "Wiktor", "Klubek", "Strzałek"]) } }),
    dalej: { kod: "maskotkaImie", za: [20, 35] } },
  { kod: "maskotkaImie", kat: "kibice", ikona: "gwiazda", krok: true, wazne: 2, ef: { wiz: 2, trybuny: 1 }, nazwa: "Maskotka — wyniki konkursu",
    tekst: (x, los) => `Maskotka ma imię: „${x.dane.imie}”. ${los.z(["Debiut na najbliższym meczu u siebie — przybijanie piątek z dziećmi.", "Wygrała propozycja klasy z miejscowej podstawówki.", "Pierwszy taniec maskotki w przerwie — burza braw."])}` },
  { kod: "hymnKlubu", kat: "kibice", ikona: "mikrofon", cd: 900, waga: 0.25, wazne: 2, ef: { trybuny: 2 },
    tekst: (x, los) => { const g = gosc(x, "muzyk", 0, { wiek: [24, 55] }); return `Lokalny muzyk ${g.pelne} nagrał ${los.z(["nowy hymn klubu", "piosenkę na jubileusz", "przyśpiewkę dla dzieci z akademii"])} — ${los.z(["w domowym studiu", "z chórem szkolnym", "z kapelą z domu kultury"])}. ${los.z(["Premiera przed meczem.", "Kibice już nucą refren.", "Spiker puszcza ją po każdym golu."])}`; } },
  { kod: "kibiceTrening", kat: "kibice", ikona: "megafon", sz: NIE_GMINNY, cd: 150, waga: (x) => (x.c.dniDoMeczu != null && x.c.dniDoMeczu <= 3 ? 0.6 : 0), ef: { trybuny: 2 },
    tekst: (x, los) => `Przed meczem ${zRywalem(x)} kibice przyszli na trening: ${los.z(["doping przez całe zajęcia", "transparent „Wierzymy w was”", "kilkadziesiąt osób przy płocie, flagi i śpiew"])}. ${los.z(["Zawodnicy podeszli podziękować.", "Kapitan: „Takie rzeczy zostają w głowie”.", "Trener skrócił gierkę, żeby nie zdradzać ustawienia… żartem."])}` },
  { kod: "kibicNaWozku", kat: "stadion", ikona: "serce", cd: 400, waga: 0.3, ef: { wiz: 2 },
    tekst: (x, los) => `Klub ${gora(x) ? "wydzielił nowe miejsca dla osób na wózkach, z opiekunami — przy linii bocznej" : "zrobił podjazd dla wózków i miejsce przy barierce"} — po prośbie ${los.z(["kibica, który jeździ na każdy mecz", "mamy juniora", "radnego z okręgu"])}. ${los.z(["Pomogli wolontariusze.", "Wykonanie — członkowie klubu, materiały ze składu budowlanego.", "Pierwszy kibic już zarezerwował miejsce."])}` },
  { kod: "sektorRodzinny", kat: "kibice", ikona: "osoby", sz: SREDNI, cd: 500, waga: 0.3, ef: { wiz: 2, trybuny: 1 },
    tekst: (x, los) => `Nowość od kolejnego meczu: sektor rodzinny — ${los.z(["malowanie twarzy", "kącik dla dzieci z animatorami", "tańsze bilety dla rodzin", "maskotka i konkursy w przerwie"])}. ${los.z(["Pierwsze bilety rozeszły się w jeden dzień.", "Sponsor dorzucił baloniki.", "Spiker zapowiada konkurs „rzut do bramki” w przerwie."])}` },
  { kod: "biletyImienne", kat: "stadion", ikona: "bilet", sz: GORA, cd: 400, waga: 0.25,
    tekst: (x, los) => `Przypomnienie przed rundą: bilety na mecze imienne, przy bramkach kontrola dokumentu i zgodności danych. ${los.z(["Nowy system kas przyspieszył wejście.", "Kibice narzekają na kolejki przy bramie nr 2.", "Karta kibica w aplikacji klubu — od tej rundy."])}` },
  { kod: "kibiceSprzatanie", kat: "kibice", ikona: "dom", sz: AMAT, cd: 200, waga: 0.4, ef: { trybuny: 2, nastroj: 1 },
    tekst: (x, los) => `Kibice zrobili czyn społeczny na trybunie: ${los.z(["malowanie barierek w barwach klubu", "wymiana połamanych ławek", "sprzątanie po zimie", "nowy daszek nad częścią trybuny"])}. ${los.z(["Farba ze składu sponsora.", "Prezes postawił grill.", "Robota zrobiona w jedną sobotę."])}` },
  { kod: "listOtwartyKibicow", kat: "kibice", ikona: "dokument", sz: NIE_GMINNY, cd: 200, waga: (x) => ((x.st.mier?.trybuny ?? 50) < 40 || x.c.seria <= -3 ? 0.9 : 0), wazne: 3,
    tekst: (x, los) => ({ t: `Kibice opublikowali list otwarty do zarządu i trenera: ${los.z(["„Oczekujemy walki w każdym meczu”", "„Chcemy wiedzieć, jaki jest plan na klub”", "„Młodzi z akademii zasługują na szansę”"])}. ${los.z(["List krąży w sieci, komentują go wszyscy.", "Lokalny portal przedrukował go w całości.", "Część zawodników czyta komentarze — niepotrzebnie."])}` }),
    dec: (x) => ({ tytul: "List otwarty kibiców — odpowiedź", dom: "milcz", opcje: [
      { id: "odpowiedz", et: "Odpowiedzieć listem: plan i zaproszenie na trening", ef: { kibice: 3, trybuny: 4 }, wynik: "Odpowiedź trenera spokojna i konkretna. Pod listem dużo pozytywnych komentarzy." },
      { id: "media", et: "Odnieść się na konferencji / w lokalnym radiu", ef: { kibice: 1, trybuny: 2, wiz: 1 }, wynik: "Trener w radiu: „Rozumiem emocje, pracujemy”. Kibice — częściowo usatysfakcjonowani." },
      { id: "milcz", et: "Nie odpowiadać", ef: { trybuny: -3 }, wynik: "Cisza ze strony trenera. Na następnym meczu — gwizdy po pierwszym złym podaniu." },
    ] }) },
  { kod: "pilkiDzieci", kat: "kibice", ikona: "pilka", sz: NIE_GMINNY, cd: 200, waga: 0.4, ef: { wiz: 1 },
    tekst: (x, los) => `Na najbliższy mecz piłki będą podawać ${los.z(["trampkarze z akademii", "dzieci ze szkoły podstawowej nr 2", "drużyna dziewcząt"])}, a zawodników na murawę wyprowadzą ${los.z(["żaki", "orliki", "dzieci z okolicznego przedszkola"])}. ${los.z(["Rodzice już szykują aparaty.", "Próba generalna w piątek.", "Każde dziecko dostanie pamiątkowy dyplom."])}` },
  { kod: "programMeczowy", kat: "media", ikona: "gazeta", sz: NIE_ELITA, cd: 120, waga: 0.5,
    tekst: (x, los) => { const k = rola(x, "kronikarz") ?? rola(x, "rzecznik"); return `${k ? duza(k.potocznie) : "Kronikarz"} ${cz(k, "przygotował", "przygotowała")} program meczowy: ${los.z(["sylwetka kapitana i tabela", "wywiad z najstarszym zawodnikiem", "historia meczów z dzisiejszym rywalem", "krzyżówka dla dzieci"])}. ${los.z(["Druk w szkole — 100 egzemplarzy.", "Za darmo przy wejściu.", "Rozchodzi się w kwadrans."])}`; } },
  { kod: "kibiceLotnisko", kat: "kibice", ikona: "osoby", sz: GORA, cd: 300, waga: (x) => (x.c.seria >= 4 ? 0.6 : 0), ef: { trybuny: 3 },
    tekst: (x, los) => `Po zwycięstwie na wyjeździe kibice czekali na drużynę ${los.z(["pod stadionem po północy", "na stacji benzynowej przy obwodnicy", "przed bazą treningową"])} — zimne ognie i szaliki. ${los.z(["Zawodnicy wysiedli przybić piątki.", "Kapitan podziękował przez megafon.", "Trener: „Tego się nie zapomina”."])}` },
  // Łatka 1.9 — relacje kibiców pierwszych drużyn (zgoda / układ / kosa z najbliższym rywalem); ludzie z engine/ludzieSwiata.
  { kod: "zgodaPrzyjazd", kat: "kibice", ikona: "osoby", sz: NIE_GMINNY, cd: 60,
    waga: (x) => { if (x.c.dniDoMeczu == null || x.c.dniDoMeczu > 5) return 0; const r = relacjaZNajblizszym(x.s, x.k.id); return r && r.typ !== "kosa" ? 1.6 : 0; }, wazne: 3, ef: { trybuny: 3 },
    tekst: (x, los) => { const r = relacjaZNajblizszym(x.s, x.k.id); if (!r || r.typ === "kosa") return null; const ryw = x.s.kluby[r.rywalId]; if (!ryw) return null;
      const ko = osobaSwiata(x.s, x.k.id, "kierownikOchrony"); const g = osobaSwiata(x.s, x.k.id, "gniazdowy");
      return `Przed meczem ${zRywalem(x)}: ${r.typ === "zgoda" ? "zgoda" : "układ"} kibiców${r.sojusz ? ` (sojusz ${r.sojusz.join(" – ")})` : ""}. ${r.uSiebie ? `Kibice ${ryw.nazwa} zapowiadają przyjazd i wspólny doping` : "Nasi kibice jadą w gości do zaprzyjaźnionej trybuny"} — ${los.z(["sektory będą mieszane", "szaliki obu klubów obok siebie", "wspólny transparent przyjaźni na płocie"])}.${g ? ` ${g.imie} ${g.nazwisko} uzgadnia doping z gniazdowym drugiej strony.` : ""}${ko && r.uSiebie ? ` ${ko.imie} ${ko.nazwisko} (ochrona): „Mniej ludzi przy płocie, więcej na wejściach”.` : ""}`; } },
  { kod: "kosaOdprawa", kat: "stadion", ikona: "tarcza", sz: NIE_GMINNY, cd: 60,
    waga: (x) => { if (x.c.dniDoMeczu == null || x.c.dniDoMeczu > 4) return 0; const r = relacjaZNajblizszym(x.s, x.k.id); return r?.typ === "kosa" ? 1.8 : 0; }, wazne: 3, ef: { trybuny: 1 },
    tekst: (x, los) => { const r = relacjaZNajblizszym(x.s, x.k.id); if (r?.typ !== "kosa") return null;
      const ko = osobaSwiata(x.s, x.k.id, "kierownikOchrony"), rz = osobaSwiata(x.s, x.k.id, "rzecznikPolicji");
      return `Odprawa przed meczem podwyższonego ryzyka ${zRywalem(x)} (kosa kibiców): ${ko ? `${ko.imie} ${ko.nazwisko} (ochrona)` : "kierownik ochrony"}${rz ? `, ${rz.imie} ${rz.nazwisko} (rzecznik policji)` : ", policja"} i delegat ustalają ${los.z(["osobne wejścia i trasę przejścia kibiców gości", "dodatkowych stewardów przy sektorze gości", "zakaz sprzedaży alkoholu i kontrolę przy bramach", "eskortę kibiców gości z dworca"])}. ${r.uSiebie ? "Sektor gości w klatce, monitoring na całej trybunie." : "Nasi kibice jadą pod eskortą policji."}`; } },
];
