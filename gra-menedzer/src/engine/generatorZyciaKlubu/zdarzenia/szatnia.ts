// Szatnia: grupy w szatni, rytuały i przesądy, muzyka (spór o głośnik), urodziny zawodników, ślub (zapowiedź → wieczór
// kawalerski → ślub ze szpalerem), narodziny dziecka (oczekiwanie → poród → „kołyska” po golu), chrzest nowego zawodnika,
// integracja, ksywki, nauka polskiego przez obcokrajowców (z szacunkiem), zakłady z trenerem.
// Sprawy prywatne — tylko zawodnicy generowani (z.realny ≠ true). Urodziny — prawdziwa data (dataUr) albo data z DNA.
import { haszDna } from "../../dna";
import type { Zawodnik } from "../../types";
import type { SzczebelZycia } from "../typy";
import { cz, duza, gora, gosc, kw, odmL, pz, rola, zaw, zawId, zl } from "./pomoc";
import type { DefZd, XZ } from "./typy";

const GORA: SzczebelZycia[] = ["elita", "centralny"];
const AMAT: SzczebelZycia[] = ["trzecia", "regionalny", "gminny"];
const DOL: SzczebelZycia[] = ["regionalny", "gminny"];

/** Dzień i miesiąc urodzin zawodnika: prawdziwy (dataUr „DD.MM.RRRR”) albo stały z DNA/id. */
export function urodzinyZawodnika(z: Zawodnik): { d: number; m: number } {
  const m = z.dataUr?.match(/^(\d{1,2})\.(\d{1,2})\./);
  if (m) return { d: Number(m[1]), m: Number(m[2]) };
  const h = haszDna(`ur:${z.id}`); const dzien = h % 365; const dt = new Date(2001, 0, 1 + dzien);
  return { d: dt.getDate(), m: dt.getMonth() + 1 };
}
const solenizanci = (x: XZ) => x.kadra.filter((z) => { const u = urodzinyZawodnika(z); return u.d === x.c.data.getDate() && u.m === x.c.miesiac; });

// rytuały i przesądy — każdy to osobne zdarzenie (raz w roku najwyżej)
const RYTUALY: [string, (x: XZ, z: Zawodnik | undefined) => string][] = [
  ["lewyBut", (x, z) => `${z ? pz(z) : "Bramkarz"} od lat zakłada najpierw lewy but, a rękawice całuje przed wyjściem z tunelu. W tym sezonie dołożył nowy element: klepnięcie w słupek po hymnie.`],
  ["kolejnoscWyjscia", (x, z) => `Kolejność wychodzenia z szatni jest święta: kapitan pierwszy, bramkarz drugi, ${z ? pz(z) : "najmłodszy"} ostatni. Ktoś pomylił kolejność przed porażką — od tamtej pory nikt nie ryzykuje.`],
  ["okrzyk", (x) => `Przed każdym meczem okrzyk w kółku — w tym sezonie zmieniony po głosowaniu drużyny. Nowa wersja ma ${x.c.szczebel === "gminny" ? "nazwę wsi" : "nazwę miasta"} i rok założenia klubu.`],
  ["miejsceWSzatni", (x, z) => `${z ? pz(z) : "Jeden z obrońców"} od pięciu sezonów siedzi w tym samym miejscu w szatni. Nowy zawodnik usiadł tam w pierwszy dzień — zapadła cisza, jakby ktoś wyłączył muzykę.`],
  ["skarpetyNaszczescie", (x, z) => `${z ? pz(z) : "Napastnik"} gra w tych samych ochraniaczach od juniorów — połatanych taśmą. „Jak je wymienię, przestanę strzelać”. Kitman kupił nowe — leżą nietknięte.`],
  ["autobusMiejsca", (x) => `W ${gora(x) ? "autokarze" : "busie"} miejsca są przydzielone od lat: z tyłu starszyzna, z przodu sztab, nowi przy drzwiach. Ktoś usiadł nie tam, gdzie trzeba — dyskusja do pierwszego zakrętu.`],
  ["gumaDoZucia", (x, z) => `${z ? pz(z) : "Pomocnik"} przed każdym meczem żuje dokładnie dwie gumy — ani jednej więcej. W przerwie trzecia, „na drugą połowę”.`],
  ["muzykaPrzedMeczem", (x) => `Ostatnia piosenka przed wyjściem na rozgrzewkę jest ta sama od awansu sprzed lat. Nikt już nie pamięta, kto ją wybrał, ale nikt nie odważy się zmienić.`],
  ["kapitanPrzemowa", (x, z) => `Kapitan ma zwyczaj: krótka przemowa w kole przy zamkniętych drzwiach, bez trenera. ${z ? pz(z) : "Młody"} zapytał, co mówi — „dowiesz się, jak będziesz grał 100 meczów”.`],
  ["chorągiewka", (x) => `Przed meczem u siebie dwóch zawodników zawsze dotyka chorągiewki rożnej przy trybunie. Gospodarz obiektu twierdzi, że dlatego tak szybko się przekrzywia.`],
  ["koszulkaPodSpodem", (x, z) => `${z ? pz(z) : "Stoper"} pod koszulką meczową nosi starą koszulkę z pierwszego klubu. Sędzia przy kontroli strojów tylko pokręcił głową — przepisów nie łamie.`],
  ["mazakNaTasmie", (x, z) => `${z ? pz(z) : "Skrzydłowy"} przed każdym meczem pisze na taśmie na nadgarstku inicjały dziecka. Po golu całuje nadgarstek — kamerzysta klubowy już wie, gdzie celować.`],
];

const MUZYKA = ["disco polo", "rap", "stare przeboje rockowe", "techno z siłowni", "biesiadne", "listy przebojów z radia", "góralskie przyśpiewki", "hity sprzed dwudziestu lat"];

export const ZD_SZATNIA: DefZd[] = [
  ...RYTUALY.map(([kod, f]): DefZd => ({ kod: `rytual-${kod}`, kat: "szatnia", ikona: "koszulka", cd: 400, waga: 0.25,
    tekst: (x, los) => f(x, zaw(x, los, undefined, false)) })),
  { kod: "muzykaGlosnik", kat: "szatnia", ikona: "sluchawki", cd: 110, waga: 0.8, ef: { nastroj: 1 },
    tekst: (x, los) => { const [a, b] = los.kilka(MUZYKA, 2); const z = zaw(x, los, undefined, false); return `Wojna o głośnik w szatni: ${a} kontra ${b}. ${z ? `${pz(z)} przejął rolę DJ-a` : "Najmłodszy przejął rolę DJ-a"} i ${los.z(["ustalił grafik — dzień jednych, dzień drugich", "przegrał głosowanie 3:17", "puścił coś, co pogodziło wszystkich — hymn klubu", "został zdetronizowany przez kapitana po dwóch piosenkach"])}.`; } },
  { kod: "grupySzatnia", kat: "szatnia", ikona: "osoby", cd: 160, waga: (x) => (x.st.nastroj < 50 ? 1 : 0.5),
    tekst: (x, los) => { const starsi = x.kadra.filter((z) => z.wiek >= 29).length, mlodzi = x.kadra.filter((z) => z.wiek <= 21).length; return `Obraz szatni: ${starsi} „starych wyjadaczy” i ${mlodzi === 1 ? "jeden młody" : `${mlodzi} młodych`}${x.c.poziom >= 5 ? ", miejscowi kontra „przyjezdni” z miasta" : ""}. ${los.z(["Przy stole po treningu siedzą osobno — jeszcze.", "Kapitan pilnuje, żeby młodzi nosili sprzęt, ale też żeby byli w grupie.", "Na wyjazdach karty grają razem — to dobry znak.", "Ostatnio wspólny grill zatarł podziały."])}`; } },
  { kod: "urodzinyZawodnika", kat: "szatnia", ikona: "serce", cd: 1, waga: (x) => (solenizanci(x).length ? 6 : 0), ef: { nastroj: 1 },
    tekst: (x, los) => { const z = solenizanci(x)[0]; if (!z) return null; return `${pz(z)} kończy dziś ${odmL(z.wiek, "rok", "lata", "lat")} — ${los.z(["w szatni tort z numerem na koszulce", "drużyna odśpiewała „Sto lat” na rozgrzewce", "solenizant zgodnie z tradycją stawia pączki całej drużynie", "koledzy przykleili mu balony do szafki", "kapitan wręczył ramkę ze zdjęciem z pierwszego meczu w klubie"])}.`; } },
  { kod: "slubZapowiedz", kat: "rodzina", ikona: "serce", sz: ["elita", "centralny", "trzecia", "regionalny", "gminny"], cd: 120, waga: 0.5, mies: [3, 4, 5, 6, 7, 8, 9],
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.wiek >= 22 && q.wiek <= 33); if (!z) return null; return { t: `${pz(z)} przyniósł do szatni zaproszenia — za kilka tygodni ślub! ${los.z(["Narzeczona też z miasteczka, znają się od podstawówki.", "Wesele na 200 osób w sali pod lasem.", "Cała drużyna zaproszona — trener też."])}`, dane: { z: z.id } }; },
    dalej: { kod: "slubKawalerski", za: [14, 28] } },
  { kod: "slubKawalerski", kat: "rodzina", ikona: "osoby", krok: true, nazwa: "Wieczór kawalerski zawodnika",
    tekst: (x, los) => { const z = zawId(x, x.dane.z); if (!z || z.klubId !== x.k.id) return null; return { t: `Wieczór kawalerski ${pz(z)}: ${los.z(["paintball, potem grill u kapitana", "kręgle i pizza — skromnie, bo w niedzielę mecz", "spływ kajakowy z całą drużyną", "przebranie za… sędziego, z gwizdkiem i kartkami"])}. ${los.z(["Wszyscy w komplecie na poniedziałkowym treningu.", "Trener udawał, że nie wie.", "Zdjęcia — tylko do archiwum drużyny."])}`, dane: x.dane }; },
    dalej: { kod: "slubSzpaler", za: [5, 12] } },
  { kod: "slubSzpaler", kat: "rodzina", ikona: "serce", krok: true, wazne: 2, ef: { nastroj: 3 }, nazwa: "Ślub zawodnika",
    tekst: (x, los) => { const z = zawId(x, x.dane.z); if (!z || z.klubId !== x.k.id) return null; return `Ślub ${pz(z)}: drużyna w klubowych koszulkach ustawiła szpaler ${los.z(["przed kościołem", "przed urzędem stanu cywilnego", "przed salą weselną"])} — ${los.z(["z piłkami w górze", "z szalikami", "z chorągiewkami rożnymi"])}. ${los.z(["Młoda para przeszła pod bramą z kijów od flag.", "Pierwszy taniec do hymnu klubu — na życzenie pana młodego.", "Na weselu kapitan wygłosił przemowę dłuższą niż przed derbami.", "Prezes wręczył prezent od klubu — komplet pościeli w barwach klubu."])}`; } },
  { kod: "dzieckoOczekiwanie", kat: "rodzina", ikona: "serce", cd: 150, waga: 0.45,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.wiek >= 21 && q.wiek <= 36); if (!z) return null; return { t: `${pz(z)} zdradził w szatni, że ${los.z(["za miesiąc zostanie ojcem", "lada dzień zostanie tatą", "czeka na drugie dziecko"])}. Prosi trenera o ${los.z(["telefon przy ławce w dniu meczu", "wolne, gdy się zacznie", "zrozumienie, jeśli zniknie z treningu w środku zajęć"])}.`, dane: { z: z.id } }; },
    dec: (x, dd) => { const z = zawId(x, dd.z); const n = z ? pz(z) : "zawodnik"; return { tytul: `${n} zostanie ojcem`, dom: "tak", opcje: [
      { id: "tak", et: "Oczywiście — rodzina najważniejsza", ef: { morale: 3, moraleIds: dd.z ? [String(dd.z)] : [], nastroj: 1 }, wynik: `${n} odetchnął. Kierownik ma jego numer na liście „pilne”.`, dalej: { kod: "dzieckoNarodziny", za: [6, 30] } },
      { id: "mecz", et: "Zgoda, ale w dniu meczu telefon w szatni", ef: { morale: 1, moraleIds: dd.z ? [String(dd.z)] : [] }, wynik: `${n} przyjął warunki. Telefon leży u kierownika w torbie.`, dalej: { kod: "dzieckoNarodziny", za: [6, 30] } },
    ] }; } },
  { kod: "dzieckoNarodziny", kat: "rodzina", ikona: "serce", krok: true, wazne: 3, ef: { nastroj: 3 }, nazwa: "Narodziny dziecka zawodnika",
    tekst: (x, los) => { const z = zawId(x, x.dane.z); if (!z || z.klubId !== x.k.id) return null; const im = los.z(["Zosia", "Antek", "Hania", "Kuba", "Lena", "Franek", "Maja", "Staś", "Julka", "Tymek"]); return `${pz(z)} został tatą — na świecie ${im}! ${los.z(["Drużyna obiecała „kołyskę” po najbliższym golu.", "Klub wysłał do szpitala body w barwach klubu z numerem taty.", "Pierwsze zdjęcie maluszka już w szafce taty.", "Kapitan zarządził zbiórkę na wózek."])}`; } },
  { kod: "chrzestNowego", kat: "szatnia", ikona: "mikrofon", cd: 100, waga: (x) => (x.c.okres || [7, 8, 1, 2].includes(x.c.miesiac) ? 1 : 0.15), ef: { nastroj: 1 },
    tekst: (x, los) => { const z = zaw(x, los, (q) => (q.kariera ?? []).length > 0 ? (q.kariera ?? []).some((k) => k.do === null && k.od === x.s.sezon) : false, false) ?? zaw(x, los, undefined, false); if (!z) return null; return `Chrzest w szatni: nowy w drużynie ${pz(z)} musiał zaśpiewać na krześle ${los.z(["piosenkę z dzieciństwa", "hymn klubu", "przebój disco polo", "kolędę — w lipcu"])}. ${los.z(["Oceny: 4/10, ale za odwagę 10.", "Nagranie — tylko do archiwum drużyny.", "Przyjęty z honorami."])}`; } },
  { kod: "integracja", kat: "szatnia", ikona: "osoby", cd: 90, waga: 0.6, ef: { nastroj: 2 },
    tekst: (x, los) => `Wyjście integracyjne drużyny: ${los.z(["kręgle i pizza", "paintball — sztab kontra zawodnicy", "escape room — wyszli w ostatniej minucie", "wspólne oglądanie meczu reprezentacji", "ognisko nad zalewem", "gokarty — kapitan wygrał, ale „przez skrót”"])}. ${los.z(["Zapłaciła skarbonka kar.", "Trener zostawił ich samych — „to wasz wieczór”.", "Następnego dnia trening o 10:00, wszyscy obecni."])}` },
  { kod: "ksywki", kat: "szatnia", ikona: "dymek", cd: 300, waga: 0.35,
    tekst: (x, los) => { const z = zaw(x, los, undefined, false); if (!z) return null; return `W szatni ${pz(z)} ma nową ksywkę: „${los.z(["Profesor", "Dziadek", "Turbo", "Pan Kierowca", "Zegarek", "Ściana", "Wiatrak", "Kombajn"])}” — ${los.z(["po tym, jak tłumaczył taktykę lepiej niż trener", "bo zawsze przyjeżdża pierwszy", "po meczu, w którym przebiegł najwięcej", "bo wszystko wie o wszystkich"])}.`; } },
  { kod: "obcokrajowiecPolski", kat: "szatnia", ikona: "ksiazka", sz: ["elita", "centralny", "trzecia"], cd: 200, waga: (x) => (x.kadra.some((z) => !z.realny && !!z.kraj && z.kraj !== "Polska") ? 0.6 : 0), ef: { nastroj: 1 },
    tekst: (x, los) => { const z = zaw(x, los, (q) => !!q.kraj && q.kraj !== "Polska"); if (!z) return null; return `${pz(z)} uczy się polskiego — ${los.z(["dwa razy w tygodniu z lektorką", "z aplikacją i z kolegami w szatni", "na kursie w szkole językowej"])}. ${los.z(["Pierwszy wywiad po polsku — trzy zdania, brawa od dziennikarzy.", "Koledzy uczą go słówek boiskowych: „mam”, „sam”, „wychodzimy”.", "Najtrudniejsze słowo: „źdźbło”. Po co mu ono — nikt nie wie."])}`; } },
  { kod: "zakladZTrenerem", kat: "szatnia", ikona: "dymek", cd: 220, waga: 0.35, ef: { nastroj: 1 },
    tekst: (x, los) => `Zakład drużyny z trenerem: ${los.z(["jeśli wygrają trzy mecze z rzędu, trener zgoli wąsy", "przy czystym koncie w derbach — trener stawia pizzę", "jak kapitan strzeli z wolnego, trener robi pompki przy linii", "za awans — trener skacze do zalewu"])}. ${los.z(["Drużyna już liczy mecze.", "Trener twierdzi, że nic nie obiecywał.", "Nagranie z zakładu jest „na wszelki wypadek”."])}` },
  { kod: "kawaPoTreningu", kat: "szatnia", ikona: "dymek", sz: AMAT, cd: 120, waga: 0.5, ef: { nastroj: 1 },
    tekst: (x, los) => { const b = rola(x, "bufet"); return `Po treningu ${los.z(["połowa drużyny została w bufecie", "starsi gracze zostali przy kawie", "zawodnicy zostali obejrzeć mecz Ligi Mistrzów"])}${b ? ` — ${b.potocznie} ${cz(b, "postawił", "postawiła")} herbatę z cytryną` : ""}. ${los.z(["Rozmowy o pracy, dzieciach i składzie na sobotę.", "Ktoś przyniósł stare zdjęcia z juniorów.", "Wyszli, gdy zgasło światło na boisku."])}`; } },
  { kod: "radaDrużyny", kat: "szatnia", ikona: "osoby", cd: 150, waga: 0.5,
    tekst: (x, los) => `Rada drużyny (kapitan, wicekapitan i dwóch starszych) u trenera: ${los.z(["prośba o wolny poniedziałek po wyjeździe", "premie za punkty — kiedy wypłata", "nowe dresy wyjściowe", "godzina zbiórki na długi wyjazd", "pomysł na wspólny wyjazd po sezonie"])}. ${los.z(["Ustalone w pięć minut.", "Trener obiecał porozmawiać z zarządem.", "Kompromis: połowa tego, o co prosili."])}` },
  { kod: "kontuzjaWsparcie", kat: "szatnia", ikona: "szpital", cd: 200, waga: (x) => (x.kadra.some((z) => z.kontuzja >= 4 && !z.realny) ? 0.8 : 0), ef: { nastroj: 1 },
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.kontuzja >= 4); if (!z) return null; return `${pz(z)} po poważnym urazie — drużyna ${los.z(["odwiedziła go w domu z pizzą", "wybiegła na mecz w koszulkach z jego numerem", "nagrała film z życzeniami powrotu", "dedykowała mu ostatnie zwycięstwo"])}. ${los.z(["Rehabilitacja idzie zgodnie z planem.", "Przychodzi na mecze o kulach.", "Fizjoterapeuta nie odpuszcza ani jednego dnia."])}`; } },
  { kod: "zawodnikPracaZmiany", kat: "nizsze", ikona: "zegar", sz: AMAT, cd: 70, waga: 0.7,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.kontraktTyp !== "zawodowy"); if (!z) return null; return `${pz(z)} ${los.z(["w tym tygodniu na nocnej zmianie w zakładzie", "dostał nadgodziny na budowie", "zamienia się zmianami z kolegą, żeby zdążyć na sobotę", "ma inwentaryzację w hurtowni"])} — ${los.z(["na trening dojedzie na drugą połowę zajęć", "w czwartek go nie będzie", "trenuje sam rano przed pracą", "obiecał, że na mecz będzie jak w zegarku"])}.`; } },
  { kod: "zawodnikUrlop", kat: "nizsze", ikona: "kalendarz", sz: AMAT, mies: [6, 7, 8], cd: 80, waga: 0.8,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.kontraktTyp !== "zawodowy"); if (!z) return null; return `${pz(z)} bierze urlop — ${los.z(["dwa tygodnie w Chorwacji", "tydzień nad morzem z rodziną", "wyjazd w góry z żoną", "obóz z dziećmi jako opiekun"])}. ${los.z(["Ominie dwa sparingi.", "Obiecał biegać codziennie — zdjęcia z zegarka jako dowód.", "Wróci akurat na pierwszą kolejkę."])}`; } },
  { kod: "zawodnikStudent", kat: "nizsze", ikona: "czapka", sz: AMAT, mies: [1, 2, 6], cd: 120, waga: 0.6,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.wiek <= 25); if (!z) return null; return `${pz(z)} ma sesję — ${los.z(["egzamin z matematyki w sobotę rano", "obronę pracy inżynierskiej", "poprawkę w poniedziałek", "kolokwium w dniu wyjazdu"])}. ${los.z(["Uczy się w busie.", "Koledzy przepytują go na rozgrzewce.", "Trener obiecał wolne, jeśli zda."])}`; } },
  { kod: "zawodnikWojsko", kat: "nizsze", ikona: "tarcza", sz: AMAT, cd: 250, waga: 0.25,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.wiek >= 20 && q.wiek <= 35); if (!z) return null; return `${pz(z)} — żołnierz wojsk obrony terytorialnej — ma rotacyjne szkolenie ${los.z(["w ten weekend", "w przyszłą sobotę", "przez dwa dni"])}. ${los.z(["Wróci prosto na mecz, w mundurze.", "Kierownik przestawił skład na zmienników.", "Koledzy żartują, że wróci z lepszą kondycją."])}`; } },
  { kod: "zawodnikRolnik", kat: "nizsze", ikona: "zebatka", sz: DOL, mies: [7, 8, 9, 10], cd: 90, waga: (x) => (x.u.gmina.wies ? 1 : 0.2),
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.kontraktTyp !== "zawodowy"); if (!z) return null; return `${pz(z)} ${x.c.miesiac <= 8 ? los.z(["ma żniwa — kombajn chodzi do nocy", "zwozi zboże przed deszczem", "pomaga ojcu przy sianie"]) : los.z(["ma wykopki", "sieje ozime", "zwozi kukurydzę"])}. ${los.z(["Na trening przyjedzie prosto z pola.", "W sobotę — „jak pogoda pozwoli”.", "Trener wie: w sierpniu pole ma pierwszeństwo."])}`; } },
  { kod: "zawodnikWZagranicy", kat: "nizsze", ikona: "globus", sz: DOL, cd: 200, waga: 0.35,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.kontraktTyp !== "zawodowy" && q.wiek >= 20); if (!z) return null; return `${pz(z)} wyjeżdża ${los.z(["na trzy miesiące do pracy w Holandii", "do Niemiec na budowę", "do Norwegii — sezon w przetwórni ryb", "do Anglii, do magazynu"])}. ${los.z(["Wróci na rundę wiosenną.", "Obiecał grać w lidze polonijnej, żeby nie wypaść z rytmu.", "Zostawił korki w szatni — „na pewno wrócę”."])}`; } },
  { kod: "zawodnikDojazd", kat: "nizsze", ikona: "autobus", sz: AMAT, cd: 120, waga: 0.4,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.kontraktTyp !== "zawodowy"); if (!z) return null; return `${pz(z)} ${los.z(["sprzedał auto — dojeżdża z kolegą", "ma auto w warsztacie, przyjedzie rowerem 12 km", "przeprowadził się do miasta wojewódzkiego — 60 km w jedną stronę", "dojeżdża pociągiem, ostatni powrotny o 20:40"])}. ${los.z(["Kierownik organizuje podwózki.", "Klub dopłaci do biletu miesięcznego.", "Trening będzie kończył się 10 minut wcześniej — dla niego."])}`; } },
  { kod: "premiaZaPunkty", kat: "szatnia", ikona: "monety", sz: AMAT, cd: 200, waga: 0.4,
    tekst: (x, los) => { const p = rola(x, "prezes"); return `${p ? duza(p.potocznie) : "Prezes"} ogłosił w szatni premie za punkty: ${zl(kw(x, los.z([50, 100, 150])))} na głowę za zwycięstwo. ${los.z(["Zawodnicy zapisali to na tablicy taktycznej.", "Kapitan proponuje wrzucać do wspólnej kasy na wyjazd po sezonie.", "„Wypłata po rundzie” — doprecyzował skarbnik."])}`; } },
];
