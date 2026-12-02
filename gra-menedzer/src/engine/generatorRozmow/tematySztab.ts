// Rozmowy ze sztabem i otoczeniem klubu: asystent, trener bramkarzy, fizjoterapeuta, lekarz, trener przygotowania,
// skaut, analityk, kierownik drużyny, prezes, agent. Każda rozmowa opiera się na bieżących faktach (kontuzje,
// zmęczenie, forma, kasa, cel zarządu, wolni zawodnicy) i ma realne skutki.
import type { StanGry, Zawodnik } from "../types";
import type { Ctx, DefTematu } from "./definicje";
import { szatnia, swiezeEcha } from "./pamiec";

const kadra = (s: StanGry): Zawodnik[] => (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
const ustaw = (c: Ctx, k: string, z?: Zawodnik) => { if (z) c.cel[k] = z.id; return !!z; };

export const TEMATY_SZTAB: DefTematu[] = [
  // ——— asystent: propozycja do składu ———
  {
    id: "asystent_sklad", etykieta: "Kto zasługuje na skład", ikona: "📋", role: ["asystent"],
    dostepny: (c) => ustaw(c, "zaw", kadra(c.s).filter((z) => !c.s.taktyka.sklad.includes(z.id) && z.kontuzja === 0 && z.zawieszenie === 0).sort((a, b) => b.forma * 3 + b.umiej - (a.forma * 3 + a.umiej))[0]),
    pilnosc: () => 0.45, powaga: 0.4, emocja: () => "determinacja",
    npcZaczyna: [
      "[{zwrot}, jedna sprawa przed sobotą.|Słuchaj, {zwrot}, mam przemyślenie.|Patrzyłem na zajęcia całego tygodnia i…] [{cel} trenuje jak wściekły.|{cel} wygląda na treningach najlepiej od miesięcy.|Nie wiem, czy pan zauważył, ale {cel} jest w gazie.] [Może czas dać mu szansę?|Ja bym go wstawił na {nastRywalB}.|Szkoda go trzymać na ławce.]",
      "[Mam dane z GPS-a i notatki z gierek.|Zrobiłem zestawienie z ostatnich zajęć.] [{cel} ma najlepsze wyniki w drużynie.|{cel} wygrywa połowę pojedynków w gierkach.] [Proponuję go do składu.|Warto to rozważyć.]",
    ],
    trenerZaczyna: ["[Jak widzisz skład na sobotę?|Masz jakieś przemyślenia przed meczem {zNast}?|Kogo byś zmienił?]"],
    npcOdp: ["[Szczerze? {cel}.|Ja bym postawił na {celB}.] [Zasłużył.|Trenuje najlepiej z całej grupy.]"],
    opcje: [
      { id: "tak", ton: "wspierajacy", sk: { sympatia: 4 }, akcja: "morale_cel_plus", t: ["[Dobra, przekonałeś mnie.|Masz rację, przyjrzę się.|Biorę to pod uwagę — {cel} dostanie szansę.]"] },
      { id: "nie", ton: "stanowczy", sk: { sympatia: -1 }, t: ["[Skład zostaje.|Na razie nie ruszam tego, co działa.] [Ale dzięki za uwagę.|Niech jeszcze poczeka.]"] },
      { id: "decyzje", ton: "krytyczny", sk: { sympatia: -4 }, t: ["[Składy ustalam ja.|Od decyzji jestem ja, ty od notatek.]"] },
      { id: "zart", ton: "zartobliwy", sk: { sympatia: 2 }, t: ["[Ty mu chyba płacisz za tę reklamę 😄|Jesteś jego agentem czy moim asystentem? 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Nie pożałuje pan.|Super. Powiem mu, żeby był gotowy — bez obietnic, spokojnie.]"],
      "stanowczy.przyjal": ["[Jasne, pana decyzja.|Okej. Mówiłem tylko, co widzę.]"],
      "krytyczny.odrzucil": ["[…Rozumiem.|Jasne. Więcej nie będę wychodził przed szereg.] (milknie)"],
      "zartobliwy.przyjal": ["[Haha, tylko procent od transferu!|Hehe, no wie pan, ktoś musi.]"],
      przyjal: ["[Dobra.]"], chlodno: ["[Okej.]"], odrzucil: ["[Rozumiem.]"],
    },
  },
  // ——— asystent: atmosfera w szatni ———
  {
    id: "asystent_atmosfera", etykieta: "Atmosfera w szatni", ikona: "🌡", role: ["asystent", "kierownik"],
    dostepny: (c) => szatnia(c.s) < 52 || swiezeEcha(c.s).length > 0 || c.kx.seria <= -2,
    pilnosc: (c) => (szatnia(c.s) < 45 ? 0.75 : 0.4), powaga: 0.6, emocja: (c) => (szatnia(c.s) < 45 ? "niepokoj" : "neutralna"),
    npcZaczyna: [
      "[Nie chcę panu psuć dnia, ale…|Muszę coś powiedzieć, zanim to urośnie.|Szefie, w szatni coś się dzieje.] [Chłopaki chodzą podminowani.|Starzy z młodymi przestali gadać.|Po ostatnich meczach siadła atmosfera.] #powodAtmosfery#",
    ],
    trenerZaczyna: ["[Jak nastroje w szatni?|Co słychać w szatni, tak szczerze?|Mów, jak jest z atmosferą.]"],
    npcOdp: ["[Średnio.|Mogło być lepiej.|Nie będę ściemniał — słabo.] #powodAtmosfery#"],
    opcje: [
      { id: "odprawa", ton: "wspierajacy", sk: { szatnia: 3, morale: 1, sympatia: 2 }, akcja: "odprawa", t: ["[Jutro przed treningiem zrobię krótką odprawę. Bez taktyki — o nas.|Zbiorę ich jutro. Wyczyścimy powietrze.]"] },
      { id: "kapitan", ton: "stanowczy", sk: { szatnia: 1.5 }, t: ["[Niech kapitan to ogarnie, od tego jest.|Pogadaj z kapitanem — szatnia ma się sama pilnować.]"] },
      { id: "wynik", ton: "krytyczny", sk: { szatnia: -2, sympatia: -2 }, t: ["[Atmosferę zrobi wynik. Nie będę ich niańczył.|Jak wygramy, to będzie atmosfera.]"] },
      { id: "integracja", ton: "zartobliwy", sk: { szatnia: 2.5, kasa: -300, sympatia: 2 }, uwaga: "koszt ok. 300 zł", t: ["[Robimy grilla po sobotnim meczu. Ja stawiam kiełbasę 😄|Kręgle w czwartek, przegrani sprzątają szatnię 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[To dobry pomysł. Oni potrzebują usłyszeć to od pana.|Okej, przygotuję salę.]"],
      "stanowczy.przyjal": ["[Pogadam z nim jeszcze dziś.|Dobra, przekażę.]"],
      "krytyczny.odrzucil": ["[Szefie… to tak nie działa.|Wynik się nie zrobi, jak się nie będą lubić.]"],
      "zartobliwy.przyjal": ["[Haha, kręgle? Już widzę, jak się kłócą o punkty.|Grill zawsze działa.]"],
      przyjal: ["[Dobra.]"], chlodno: ["[Okej.]"], odrzucil: ["[No… jak pan uważa.]"],
    },
  },
  // ——— fizjo / lekarz: raport medyczny ———
  {
    id: "raport_medyczny", etykieta: "Raport medyczny", ikona: "🩺", role: ["fizjo", "lekarz"],
    dostepny: (c) => ustaw(c, "zaw", kadra(c.s).filter((z) => z.kontuzja > 0).sort((a, b) => b.umiej - a.umiej)[0]),
    pilnosc: () => 0.6, powaga: 0.7, emocja: () => "neutralna",
    npcZaczyna: [
      "[Mam raport, {zwrot}.|Krótko o kontuzjach.|Usiądźmy na chwilę, mam wyniki.] [{cel}: {celUraz}, jeszcze {celDni}.|{zCelN} jest tak: {celUraz}, przerwa {celDni}.] [Da się szybciej, ale z ryzykiem.|Nie radzę przyspieszać.|Jeśli wróci za wcześnie, odnowi się.]",
    ],
    trenerZaczyna: ["[Jak tam {cel}?|Kiedy wraca {cel}?|Masz coś nowego o {celMs}?]"],
    npcOdp: ["[{celUraz}. Jeszcze {celDni}.|Bez cudów — {celDni}.] [Robimy, co się da.|Tkanka musi się zrosnąć, nie przeskoczymy biologii.]"],
    opcje: [
      { id: "spokojnie", ton: "wspierajacy", sk: { sympatia: 3 }, akcja: "morale_cel_plus", t: ["[Nie ryzykujemy. Wraca, jak będzie gotowy na sto procent.|Zdrowie przede wszystkim — żadnego pośpiechu.]"] },
      { id: "szybciej", ton: "stanowczy", sk: { sympatia: -2 }, akcja: "przyspiesz", uwaga: "ryzyko nawrotu", t: ["[Potrzebuję go na {nastRywalB}. Zróbcie, co się da.|Spróbujcie skrócić o tydzień.]"] },
      { id: "sprzet", ton: "obietnica", sk: { sympatia: 4, kasa: -1500 }, akcja: "sprzet", uwaga: "koszt ok. 1500 zł", t: ["[Czego potrzebujesz? Krioterapia, nowy sprzęt? Załatwię u prezesa.|Kupimy ten aparat do elektrostymulacji, o którym mówiłeś.]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dobrze to słyszeć. Nie wszyscy trenerzy tak mówią.|Dziękuję. Wtedy wróci i zostanie zdrowy.]"],
      "stanowczy.przyjal": ["[Spróbujemy, ale biorę to na pana odpowiedzialność.|Zrobię, co mogę. Bez gwarancji.]"],
      "stanowczy.odrzucil": ["[Nie. Nie podpiszę się pod tym.|Jak się odnowi, to stracimy go na pół roku.]"],
      "obietnica.przyjal": ["[O, to by bardzo pomogło!|Serio? Super. To skróci rehabilitację wszystkim, nie tylko jemu.]"],
      przyjal: ["[Dobrze.]"], chlodno: ["[Zobaczymy.]"], odrzucil: ["[Nie zgadzam się.]"],
    },
  },
  // ——— fizjo / kondycja: przeciążenie ———
  {
    id: "przeciazenie", etykieta: "Przeciążenie zawodnika", ikona: "🔋", role: ["fizjo", "kondycja", "lekarz"],
    dostepny: (c) => ustaw(c, "zaw", kadra(c.s).filter((z) => z.kontuzja === 0 && z.kondycja < 80).sort((a, b) => a.kondycja - b.kondycja)[0]),
    pilnosc: (c) => ((c.s.zawodnicy[c.cel.zaw]?.kondycja ?? 100) < 65 ? 0.7 : 0.4), powaga: 0.6, emocja: () => "niepokoj",
    npcZaczyna: ["[Martwi mnie {cel}.|{cel} jest na czerwono w moich tabelkach.|Słuchaj, {zwrot}, mam zastrzeżenia co do {celD}.] [Kondycja {celKond}%, mięśnie twarde jak kamień.|Ma mikrourazy, nogi nie dochodzą do siebie.] [Jak zagra pełne dziewięćdziesiąt, coś pęknie.|Ja bym dał mu odpocząć.]"],
    trenerZaczyna: ["[Jak wygląda {cel} po ostatnim tygodniu?|Masz coś o zmęczeniu zawodników?]"],
    npcOdp: ["[{cel} jest zajechany.|Kondycja {celD}: {celKond}%.] [Ryzyko urazu wysokie.|Nie podoba mi się to.]"],
    opcje: [
      { id: "odpoczynek", ton: "wspierajacy", sk: { sympatia: 3 }, akcja: "odpoczynek", t: ["[Dobra, dwa dni lżej dla niego.|Odpuści jutrzejszy trening. Regeneracja.]"] },
      { id: "gra", ton: "stanowczy", sk: { sympatia: -2 }, t: ["[Gra. Potrzebuję go.|Zagra, ale zdejmę go po godzinie.]"] },
      { id: "lzej", ton: "obietnica", sk: { sympatia: 2 }, akcja: "intensywnosc_lekki", t: ["[Zróbmy lżejszy tydzień dla całej drużyny.|Zmniejszam intensywność treningów na ten tydzień.]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Mądra decyzja.|Dzięki. Ogarniemy go.]"], "stanowczy.przyjal": ["[Dobra, ale po godzinie schodzi. Pilnuję.]"], "stanowczy.odrzucil": ["[Pan ryzykuje, nie ja.|Notuję, że ostrzegałem.]"],
      "obietnica.przyjal": ["[Wszyscy na tym skorzystają.|Świetnie, rozpiszę to.]"], przyjal: ["[Dobra.]"], chlodno: ["[Okej.]"], odrzucil: ["[Jak pan uważa.]"],
    },
  },
  // ——— trener przygotowania: zmęczenie drużyny ———
  {
    id: "obciazenia", etykieta: "Obciążenia treningowe", ikona: "📈", role: ["kondycja", "asystent"],
    dostepny: () => true, pilnosc: (c) => { const k = kadra(c.s); const sr = k.reduce((a, z) => a + z.kondycja, 0) / Math.max(1, k.length); c.cel.srKond = String(Math.round(sr)); return sr < 82 ? 0.55 : 0.15; }, powaga: 0.4, emocja: () => "neutralna",
    npcZaczyna: ["[Średnia gotowości drużyny: {srKond}%.|Zrobiłem podsumowanie mikrocyklu — średnio {srKond}% świeżości.] [#ocenaKondycji#|Pytanie, co robimy w tym tygodniu.]"],
    trenerZaczyna: ["[Jak drużyna fizycznie?|Jak wyglądają obciążenia?]"],
    npcOdp: ["[{srKond}% średnio.|Świeżość na poziomie {srKond}%.] #ocenaKondycji#"],
    opcje: [
      { id: "lekki", ton: "wspierajacy", sk: { sympatia: 1 }, akcja: "intensywnosc_lekki", t: ["[Odpuszczamy — lżejszy tydzień.|Więcej regeneracji, mniej biegania.]"] },
      { id: "normal", ton: "neutralny", sk: {}, akcja: "intensywnosc_normalny", t: ["[Zostajemy przy normalnym planie.|Bez zmian, robimy swoje.]"] },
      { id: "mocno", ton: "stanowczy", sk: { sympatia: -1 }, akcja: "intensywnosc_intensywny", uwaga: "ryzyko urazów", t: ["[Dokręcamy śrubę. Ten tydzień mocniej.|Intensywnie — budujemy na rundę.]"] },
    ],
    reakcje: { przyjal: ["[Rozpiszę to.|Dobra, robimy tak.]"], chlodno: ["[Okej, ale monitoruję.]"], odrzucil: ["[Hm. Nie jestem przekonany.]"] },
  },
  // ——— trener bramkarzy ———
  {
    id: "bramkarze", etykieta: "Bramkarze", ikona: "🧤", role: ["bramkarzy"],
    dostepny: (c) => ustaw(c, "zaw", kadra(c.s).filter((z) => z.poz === "BR").sort((a, b) => b.umiej - a.umiej)[0]),
    pilnosc: () => 0.35, powaga: 0.4, emocja: () => "neutralna",
    npcZaczyna: ["[O bramkarzach, {zwrot}.|Krótko o golkiperach.] [{cel} jest pewny w powietrzu, ale #uwagaBramkarza#.|{zCelN} robimy teraz #uwagaBramkarza#.] [Chcę dołożyć mu jedną jednostkę w tygodniu.|Potrzebuję więcej czasu na boisku z nim.]"],
    trenerZaczyna: ["[Jak tam bramkarze?|Jak {cel} na treningach?]"],
    npcOdp: ["[Dobrze, choć #uwagaBramkarza#.|Pracujemy.]"],
    opcje: [
      { id: "tak", ton: "wspierajacy", sk: { sympatia: 3 }, akcja: "morale_cel_plus", t: ["[Masz tę jednostkę.|Dostaniesz boisko we wtorek rano.]"] },
      { id: "nie", ton: "stanowczy", sk: { sympatia: -1 }, t: ["[Nie ma miejsca w planie.|Zrób to w ramach normalnych zajęć.]"] },
    ],
    reakcje: { przyjal: ["[Dzięki. Zobaczy pan różnicę.|Super.]"], chlodno: ["[Okej, jakoś to wcisnę.]"], odrzucil: ["[Szkoda.]"] },
  },
  // ——— skaut ———
  {
    id: "skaut_raport", etykieta: "Raport skauta", ikona: "🔭", role: ["skaut"],
    dostepny: (c) => ustaw(c, "zaw", c.s.wolni.map((id) => c.s.zawodnicy[id]).filter((z) => z && z.wiek <= 30).sort((a, b) => b.umiej - a.umiej)[Math.floor(c.los() * 3)]),
    pilnosc: () => 0.4, powaga: 0.3, emocja: () => "determinacja",
    npcZaczyna: ["[Mam kogoś, {zwrot}.|Byłem na trzech meczach w weekend — i jest jeden chłopak.|Jest nazwisko do zapisania.] [{cel}, {celWiek} lat, {celPoz}.|Wolny zawodnik: {cel}.] [Szybki, ułożony, głowa do góry.|Nie jest gotowy na wszystko, ale potencjał jest.|Za takie pieniądze — okazja.]"],
    trenerZaczyna: ["[Masz kogoś ciekawego?|Co przywiozłeś z obserwacji?]"],
    npcOdp: ["[Jest jeden: {cel}.|Zapisałem {celB}.] [{celWiek} lat, {celPoz}.|Wolny, od zaraz.]"],
    opcje: [
      { id: "obserwuj", ton: "wspierajacy", sk: { sympatia: 3 }, akcja: "obserwuj", t: ["[Dopisz go do listy obserwowanych.|Ciekawe. Obserwujemy dalej.]"] },
      { id: "nie", ton: "stanowczy", sk: {}, t: ["[Nie teraz — mamy ten problem obsadzony.|Szukaj dalej, ten mi nie pasuje.]"] },
      { id: "zart", ton: "zartobliwy", sk: { sympatia: 1 }, t: ["[Ostatni „okazja” biegał jak paralityk 😄|Mam nadzieję, że to nie znowu kuzyn prezesa 😄]"] },
    ],
    reakcje: { przyjal: ["[Dobra, mam na niego oko.|Będę jeździł dalej.]"], chlodno: ["[Okej.]"], odrzucil: ["[Szkoda, to porządny chłopak.]"], "zartobliwy.przyjal": ["[Haha, nie, tym razem bez kuzynów!]"] },
  },
  // ——— analityk ———
  {
    id: "analiza", etykieta: "Analiza meczu", ikona: "📊", role: ["analityk", "asystent"],
    dostepny: (c) => !!c.kx.ostatni, pilnosc: () => 0.4, powaga: 0.3, emocja: () => "neutralna",
    npcZaczyna: ["[Przejrzałem mecz {zOst} klatka po klatce.|Mam liczby z soboty.] [#wnioskiAnalizy#|Jedna rzecz rzuca się w oczy: #wnioskiAnalizy#]"],
    trenerZaczyna: ["[Co mówią liczby po meczu {zOst}?|Masz analizę soboty?]"],
    npcOdp: ["[Mam. #wnioskiAnalizy#]"],
    opcje: [
      { id: "klipy", ton: "wspierajacy", sk: { sympatia: 3, motywacja: 0.01 }, akcja: "motywacja", t: ["[Zrób z tego klipy na odprawę.|Pokażemy to drużynie w czwartek.]"] },
      { id: "tablica", ton: "stanowczy", sk: {}, t: ["[Dobra, ale ja to widziałem z ławki.|Liczby liczbami, boisko boiskiem.]"] },
    ],
    reakcje: { przyjal: ["[Przygotuję piętnaście minut materiału.|Okej, zrobię montaż.]"], chlodno: ["[Jasne…]"], odrzucil: ["[No… jak pan uważa.]"] },
  },
  // ——— kierownik drużyny: logistyka i realia ———
  {
    id: "kierownik_sprawy", etykieta: "Sprawy organizacyjne", ikona: "🧺", role: ["kierownik"],
    dostepny: () => true, pilnosc: () => 0.5, powaga: 0.2, emocja: (c) => (c.r.os.humor > 0.55 ? "rozbawienie" : "niepokoj"),
    npcZaczyna: ["[{zwrot}, mamy problem.|{zwrot}, jedna sprawa organizacyjna.|No to mamy kłopot.] #problemKierownika#"],
    trenerZaczyna: ["[Co tam, wszystko ogarnięte na sobotę?|Jak sprawy organizacyjne?]"],
    npcOdp: ["[Prawie.|Jak zawsze — prawie wszystko.] #problemKierownika#"],
    opcje: [
      { id: "kasa", ton: "wspierajacy", sk: { sympatia: 3, kasa: -400, szatnia: 1 }, uwaga: "koszt ok. 400 zł", t: ["[Kup, co trzeba, rozliczymy.|Załatw to — dam z budżetu na drobne.]"] },
      { id: "sam", ton: "stanowczy", sk: { sympatia: -1 }, t: ["[Ogarnij to jakoś bez wydawania.|Pokombinuj, ty zawsze coś wymyślisz.]"] },
      { id: "zart", ton: "zartobliwy", sk: { sympatia: 3 }, t: ["[Jak nie kupisz, to grasz na lewej obronie 😄|To jest zadanie w sam raz dla ciebie, mistrzu logistyki 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki, szefie. Załatwione.|Robi się.]"], "stanowczy.przyjal": ["[Pokombinuję. Jak zawsze.|Dobra, zadzwonię do szwagra.]"], "stanowczy.chlodno": ["[Za darmo to tylko w mordę, ale dobra…|Ech. Zobaczę.]"],
      "zartobliwy.przyjal": ["[Haha! Na lewej obronie to ja grałem w osiemdziesiątym dziewiątym!|Mistrz logistyki, tak mnie nazywają. Głównie żona.]"],
      przyjal: ["[Załatwione.]"], chlodno: ["[No dobra.]"], odrzucil: ["[Ech.]"],
    },
  },
  // ——— prezes ———
  {
    id: "prezes_wyniki", etykieta: "Wyniki i cel zarządu", ikona: "🏛", role: ["prezes"],
    dostepny: () => true, pilnosc: (c) => (c.s.zarzad < 45 ? 0.8 : 0.4), powaga: (c) => (c.s.zarzad < 45 ? 0.85 : 0.4),
    emocja: (c) => (c.s.zarzad < 40 ? "chlod" : c.s.zarzad > 70 ? "radosc" : "neutralna"),
    npcZaczyna: ["#prezesOtwarcie#"],
    trenerZaczyna: ["[Chciałem porozmawiać o sytuacji drużyny.|Chodzi mi o drużynę i najbliższe tygodnie.|Chcę uczciwie podsumować, gdzie jesteśmy.]"],
    npcOdp: ["[Dobrze, że pan przyszedł.|Właśnie, ja też chciałem pogadać.|Słucham uważnie.] [Jesteśmy na {pozycjaMs} miejscu.|Patrzę w tabelę i widzę nas na {pozycjaMs} miejscu.] [Cel zarządu to „{celZarzadu}”.|Sponsorzy pytają, co dalej.] {prezesNastroj}"],
    opcje: [
      { id: "zrobimy", ton: "obietnica", sk: { zarzad: 3 }, akcja: "obietnica_zarzad", uwaga: "zarząd zapamięta", t: ["[Cel jest realny. Zrobimy to.|Daję słowo, że do końca rundy będziemy {celZarzaduKrotko}.]"] },
      { id: "spokoj", ton: "wspierajacy", sk: { zarzad: 1, sympatia: 2 }, t: ["[Proszę o cierpliwość — budujemy coś na lata.|Drużyna idzie w dobrą stronę, wyniki przyjdą.]"] },
      { id: "kasa", ton: "stanowczy", sk: { zarzad: -1 }, akcja: "prosba_kasa", uwaga: "prośba o pieniądze", t: ["[Żeby walczyć o cel, potrzebuję wzmocnień. Bez pieniędzy nie da rady.|Prezesie, jeden zawodnik na środek obrony i będzie inna rozmowa.]"] },
      { id: "zart", ton: "zartobliwy", sk: { sympatia: 2 }, t: ["[Prezesie, a może pan zagra w sobotę? Na środku pomocy brakuje doświadczenia 😄|Spokojnie, prezesie, przecież jeszcze pan nie siwieje… za bardzo 😄]"] },
    ],
    reakcje: {
      "obietnica.przyjal": ["[Trzymam pana za słowo.|Dobrze. Rozliczymy się w czerwcu.|To lubię słyszeć.]"], "obietnica.chlodno": ["[Zobaczymy. Słowa nic nie kosztują.|Liczby, trenerze, liczby.]"],
      "wspierajacy.przyjal": ["[Cierpliwość mam. Ale nie bez końca.|Dobrze. Wierzę panu — na razie.]"], "wspierajacy.odrzucil": ["[Na lata to ja budowałem dom. Tu potrzebuję wyników teraz.|Cierpliwość się kończy, trenerze.]"],
      "stanowczy.przyjal": ["[Pogadam ze sponsorem. Nic nie obiecuję.|Dobrze, zobaczę, co da się wycisnąć z budżetu.]"], "stanowczy.odrzucil": ["[Pieniędzy nie ma. Niech pan pracuje z tym, co ma.|Wszyscy chcą pieniędzy. Ja chcę punktów.]"],
      "zartobliwy.przyjal": ["[Haha! Kolano by mi nie pozwoliło.|Siwieję przez was, trenerze. Przez was.]"], "zartobliwy.odrzucil": ["[Bardzo zabawne. Mnie nie jest do śmiechu.|Żarty niech pan zostawi na bankiet.]"],
      przyjal: ["[Dobrze.]"], chlodno: ["[Zobaczymy.]"], odrzucil: ["[Nie jestem zadowolony.]"],
    },
    eskalacja: ["[Panie trenerze, ja tu płacę rachunki!|Niech pan nie zapomina, kto pana zatrudnił!] [Jeszcze jedna taka seria i porozmawiamy inaczej.|Zarząd już pyta o alternatywy.]"],
  },
  // ——— agent ———
  {
    id: "agent_warunki", etykieta: "Rozmowa z agentem", ikona: "💼", role: ["agent"],
    dostepny: (c) => !!c.cel.zaw, pilnosc: () => 0.6, powaga: 0.6, emocja: () => "neutralna",
    npcZaczyna: ["[Nie będę zabierał dużo czasu.|Przejdę do rzeczy.|Krótko, bo wiem, że ma pan dużo pracy.] [{cel} jest niedoceniony.|{cel} ma zainteresowanie z wyższej ligi.|Rozmawiałem {zCelN} — nie jest zadowolony.] [Chcielibyśmy porozmawiać o jego sytuacji.|Albo poprawimy warunki, albo będziemy rozważać opcje.]"],
    trenerZaczyna: ["[Dzwonię w sprawie {celD}.|Chciałem porozmawiać o {celMs}.]"],
    npcOdp: ["[Dobrze, że pan dzwoni.|Właśnie miałem dzwonić.] [Mój klient oczekuje sygnału od klubu.|Sytuacja jest… dynamiczna.]"],
    opcje: [
      { id: "warunki", ton: "obietnica", sk: { morale: 3 }, akcja: "obietnica_kontrakt", t: ["[Usiądziemy do rozmów o nowej umowie.|Klub przygotuje propozycję.]"] },
      { id: "nie", ton: "stanowczy", sk: { morale: -2 }, t: ["[Zawodnik ma ważny kontrakt. Nie ma tematu.|Nie negocjuję przez media ani przez pośredników.]"] },
      { id: "grozba", ton: "grozba", sk: { morale: -4 }, t: ["[Jak będzie pan mącił mu w głowie, pogadamy inaczej.|Proszę nie robić z niego karty przetargowej, bo usiądzie na trybunach.]"] },
    ],
    reakcje: {
      "obietnica.przyjal": ["[To rozsądne. Czekam na konkrety.|Doskonale. Mój klient to doceni.]"], "stanowczy.przyjal": ["[Rozumiem stanowisko klubu.|Przekażę.]"], "stanowczy.odrzucil": ["[Szkoda. Rynek nie czeka.|W takim razie słuchamy ofert.]"],
      "grozba.odrzucil": ["[Grozi pan mojemu klientowi? Zanotowałem.|To nieprofesjonalne, trenerze.]"], przyjal: ["[Dobrze.]"], chlodno: ["[Zobaczymy.]"], odrzucil: ["[Rozumiem.]"],
    },
  },
];

export const GRAM_SZTAB = {
  powodAtmosfery: [
    "[Mówią, że niektórzy mają w składzie miejsce z urzędu.|Po porażkach zaczęło się szukanie winnych.|Kilku chłopaków narzeka na premie.|Starszyzna ma pretensje, że młodzi nie słuchają.|Jeden z drugim pokłócili się na gierce i do dziś się nie odzywają.]",
    "{echoSzatni}",
  ],
  ocenaKondycji: ["[Kilku jest na granicy.|Są oznaki zmęczenia u obrońców.|Ogólnie nieźle, ale przed meczem bym przyhamował.|Młodzi dźwigają, starsi już czują nogi.]"],
  uwagaBramkarza: ["[ma problem z grą nogami pod pressingiem|za późno wychodzi do dośrodkowań|zostaje na linii przy rzutach rożnych|źle ustawia mur]"],
  wnioskiAnalizy: [
    "[Tracimy piłkę w środku pola po {strataLiczba} razy na połowę.|Rywal miał przewagę w drugich piłkach.|Nasza linia obrony za nisko przy ich długich podaniach.|Lewa strona była autostradą dla rywala.|Mieliśmy więcej strzałów, ale tylko trzy celne.]",
  ],
  problemKierownika: [
    "[Bus się zepsuł — mechanik mówi, że do soboty nie zdąży.|Pralka w klubie padła, stroje śmierdzą jak szatnia w lipcu.|Brakuje kompletu getrów, młodzi pogubili.|Sędzia z ZPN-u dzwonił, że nie wie, gdzie jest boisko — znowu.|Wójt obiecał kosiarkę i nic, trawa po kostki.|Bufet nie ma kiełbasy na sobotę, a kibice bez kiełbasy to nie kibice.|Przyszła faktura za prąd za oświetlenie — prezes się złapał za głowę.|Piłki meczowe — dwie przebite, jedna zaginiona po treningu juniorów.]",
  ],
  prezesOtwarcie: [
    "[{zwrot}, porozmawiajmy szczerze.|Dobrze, że pan jest. Mamy temat.|Siadaj… znaczy, niech pan siada.] [Jesteśmy na {pozycjaMs} miejscu.|Patrzę w tabelę i widzę nas na {pozycjaMs} miejscu.] [Cel zarządu to „{celZarzadu}”.|Na zebraniu sponsorzy pytali, co dalej.] {prezesNastroj}",
  ],
};
