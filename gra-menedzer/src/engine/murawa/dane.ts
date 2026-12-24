// Murawa — dane: gatunki i mieszanki traw, nawierzchnie, wzory koszenia, sprzęt, zabiegi, koszty, wymagania licencyjne.
// Moduł czysty (bez importów z silnika gry).
//
// Realia (źródła tylko w kodzie, nigdy w UI):
// • Podręcznik licencyjny PZPN dla klubów Ekstraklasy (2021/22 i nast.): I.14 (A) pole gry naturalne, sztuczne lub hybrydowe,
//   wg norm FIFA, gładkie, równe, w dobrym stanie, zielone, dokładnie 105 × 68 m (wyjątkowo za zgodą Komisji 100–105 × 64–68);
//   weryfikacja pola gry przez WZPN 30 dni przed rozgrywkami; I.15 (A) pobocze ≥3 m / ≥5 m, miejsce do rozgrzewki 5 × 16 m;
//   I.16 (A) podgrzewana murawa: protokół sprawności instalacji z pomiarów 1–25 października, dostarczony do 31 października,
//   obowiązek stałego podgrzewania 1 listopada – 30 marca, maty ochronne, gdy dostarczy je organizator.
// • Podręcznik licencyjny PZPN dla klubów I ligi 2025/26: I.14 (A) 100–105 × 64–68 m (nowe/modernizowane po 1.01.2025 —
//   105 × 68), I.16 (A) podgrzewana murawa: pomiary 1 X – 10 XI, protokół do 10 listopada, stałe podgrzewanie 15 XI – 31 III;
//   beniaminek bez podgrzewania — licencja po przedstawieniu planu instalacji (koniec prac 7 dni przed startem) albo umowy na
//   obiekt zastępczy na 1 XI – 31 III; od 2025 nowe instalacje obejmują też miejsca do rozgrzewki.
// • Podręcznik licencyjny PZPN dla klubów II ligi 2025/26: I.41 (C) podgrzewana murawa — tylko zalecenie.
// • III liga i niżej (przepisy licencyjne III ligi, regulaminy ZPN): podgrzewanie nie jest wymagane — NIEZWERYFIKOWANE
//   w pełnym tekście przepisów III ligi (przyjęto „brak wymogu”, jak w praktyce klubów).
// • Raport PZPN „Organizacja i stan bezpieczeństwa meczów szczebla centralnego 2020/21”: przygotowanie boiska oceniane
//   przez sędziów w skali 1–6; najlepsze kluby sezonu ok. 5,3–5,7, przeciętne ok. 4,4–5,0.
// • Praktyka greenkeeperska (UEFA Pitch Quality Guidelines, poradniki producentów mieszanek): wysokość koszenia murawy
//   stadionowej ok. 22–28 mm (mecze europejskie zwykle ≤ 30 mm), życica trwała kiełkuje w 7–10 dni, wiechlina 14–21,
//   wzrost traw chłodnego klimatu od ok. 5–6°C gleby, optimum 15–24°C; pleśń śniegowa (Microdochium nivale — fuzarioza)
//   przy 0–8°C i wilgoci, pod śniegiem; czerwona nitkowatość przy niedoborze azotu późnym latem.
// • Koszty — szacunki z przetargów gminnych i wypowiedzi klubów (rzędy wielkości): przebudowa płyty z podgrzewaniem
//   3–6 mln zł; hybryda wszywana 3–4,5 mln; sztuczna nawierzchnia z certyfikatem FIFA 2–3,5 mln; wymiana darni z rolek
//   30–60 zł/m² (hybrydowej 80–120 zł/m²); podgrzewanie gazowe zimą kilkaset tys. zł za sezon.

import type { Choroba, Gatunek, KluczMieszanki, KluczSprzetu, PoziomPlanu, RodzajNawierzchni, RodzajProjektu, RodzajZabiegu, SystemHybrydy, WzorKoszeniaGry, ZrodloCiepla } from "./typy";

export const GATUNKI: Record<Gatunek, { nazwa: string; lacina: string; tempo: number; odpornosc: number; regeneracja: number; cien: number; zima: number; susza: number; kielkowanie: number; opis: string }> = {
  zycica: { nazwa: "życica trwała", lacina: "Lolium perenne", tempo: 1.15, odpornosc: 0.9, regeneracja: 0.75, cien: 0.45, zima: 0.55, susza: 0.5, kielkowanie: 8, opis: "szybko kiełkuje i znosi deptanie — podstawa dosiewek w sezonie" },
  wiechlina: { nazwa: "wiechlina łąkowa", lacina: "Poa pratensis", tempo: 0.8, odpornosc: 0.8, regeneracja: 1.0, cien: 0.5, zima: 0.85, susza: 0.7, kielkowanie: 18, opis: "rozłogi zarastają ubytki, wolno kiełkuje, dobrze zimuje" },
  kostrzewaCzerwona: { nazwa: "kostrzewa czerwona", lacina: "Festuca rubra", tempo: 0.7, odpornosc: 0.5, regeneracja: 0.6, cien: 0.9, zima: 0.8, susza: 0.75, kielkowanie: 12, opis: "drobna, znosi cień trybun i niskie koszenie" },
  kostrzewaTrzcinowa: { nazwa: "kostrzewa trzcinowa", lacina: "Festuca arundinacea", tempo: 0.85, odpornosc: 0.85, regeneracja: 0.65, cien: 0.6, zima: 0.7, susza: 0.95, kielkowanie: 12, opis: "głębokie korzenie — przetrwa suszę bez podlewania" },
  mietlica: { nazwa: "mietlica pospolita", lacina: "Agrostis capillaris", tempo: 0.75, odpornosc: 0.45, regeneracja: 0.7, cien: 0.65, zima: 0.75, susza: 0.55, kielkowanie: 10, opis: "gęsta, ale podatna na choroby — częsta w starych, gminnych płytach" },
};

export const MIESZANKI: Record<KluczMieszanki, { nazwa: string; sklad: Partial<Record<Gatunek, number>>; cenaKg: number; opis: string }> = {
  stadionowa: { nazwa: "Stadionowa 70/30", sklad: { zycica: 0.7, wiechlina: 0.3 }, cenaKg: 38, opis: "klasyka boisk zawodowych: życica + wiechlina" },
  regeneracyjna: { nazwa: "Regeneracyjna 100% życicy", sklad: { zycica: 1 }, cenaKg: 30, opis: "do dosiewek w trakcie sezonu — kiełkuje w tydzień" },
  cienista: { nazwa: "Do cienia trybun", sklad: { zycica: 0.45, wiechlina: 0.25, kostrzewaCzerwona: 0.3 }, cenaKg: 42, opis: "zadaszone stadiony: mniej światła przy trybunie południowej" },
  sucha: { nazwa: "Odporna na suszę", sklad: { kostrzewaTrzcinowa: 0.6, zycica: 0.25, wiechlina: 0.15 }, cenaKg: 34, opis: "boiska bez deszczowni" },
  gminna: { nazwa: "Mieszanka gminna (sportowa)", sklad: { zycica: 0.45, kostrzewaCzerwona: 0.3, mietlica: 0.15, wiechlina: 0.1 }, cenaKg: 18, opis: "tania mieszanka z hurtowni — kupowana przez gminę" },
};

/** Cechy mieszanki: średnia ważona cech gatunków. */
export function cechyMieszanki(k: KluczMieszanki) {
  const m = MIESZANKI[k] ?? MIESZANKI.gminna;
  const w = { tempo: 0, odpornosc: 0, regeneracja: 0, cien: 0, zima: 0, susza: 0, kielkowanie: 0 };
  for (const [g, u] of Object.entries(m.sklad) as [Gatunek, number][]) { const x = GATUNKI[g]; for (const c of Object.keys(w) as (keyof typeof w)[]) w[c] += x[c] * u; }
  return w;
}

export const NAWIERZCHNIE: Record<RodzajNawierzchni, { nazwa: string; opis: string }> = {
  naturalna: { nazwa: "trawa naturalna", opis: "darń na warstwie piaskowej albo na rodzimym gruncie" },
  hybrydowa: { nazwa: "murawa hybrydowa", opis: "trawa naturalna wzmocniona włóknami syntetycznymi (ok. 3–5% powierzchni)" },
  sztuczna: { nazwa: "sztuczna trawa", opis: "włókna polietylenowe z wypełnieniem piaskiem i granulatem" },
};
export const HYBRYDY: Record<SystemHybrydy, { nazwa: string; opis: string; stabilnosc: number; kosztM2: number }> = {
  wszywana: { nazwa: "wszywane włókna", opis: "maszyna wszywa pionowo ok. 20 mln włókien na głębokość ok. 20 cm — najtrwalsza", stabilnosc: 0.42, kosztM2: 140 },
  mata: { nazwa: "mata hybrydowa", opis: "podkład z włóknami układany w rolkach, trawa przerasta przez matę", stabilnosc: 0.33, kosztM2: 110 },
  wlokna: { nazwa: "włókna w warstwie nośnej", opis: "piasek wymieszany z krótkimi włóknami — stabilizuje korzenie", stabilnosc: 0.24, kosztM2: 85 },
};

export const WZORY: Record<WzorKoszeniaGry, { nazwa: string; opis: string; trudnosc: number; minPoziomSprzetu: number }> = {
  pasy: { nazwa: "pasy poprzeczne", opis: "klasyczne pasy od linii bocznej do linii bocznej — pod kamery TV", trudnosc: 1, minPoziomSprzetu: 0 },
  pasyWzdluz: { nazwa: "pasy wzdłużne", opis: "pasy od bramki do bramki — boisko optycznie dłuższe", trudnosc: 1, minPoziomSprzetu: 0 },
  szachownica: { nazwa: "szachownica", opis: "kwadraty w dwóch kierunkach koszenia — kosi się dwa razy w poprzek", trudnosc: 2.2, minPoziomSprzetu: 1 },
  kratka: { nazwa: "kratka", opis: "nakładające się pasy w dwóch kierunkach — cztery odcienie zieleni", trudnosc: 2, minPoziomSprzetu: 1 },
  kola: { nazwa: "koła", opis: "koncentryczne okręgi od środka boiska — efektowne, ale pracochłonne", trudnosc: 3, minPoziomSprzetu: 2 },
  ukos: { nazwa: "ukośne pasy", opis: "pasy pod kątem 45° — przy kamerze z boku wyglądają jak romby", trudnosc: 1.6, minPoziomSprzetu: 1 },
  romby: { nazwa: "romby (ukos w dwie strony)", opis: "dwa ukośne przejazdy — wzór „diamentu”", trudnosc: 2.6, minPoziomSprzetu: 2 },
  brak: { nazwa: "bez wzoru", opis: "koszone „jak leci” kosiarką rotacyjną — bez wyraźnych pasów", trudnosc: 0.5, minPoziomSprzetu: 0 },
};
export const KOLEJNOSC_WZOROW: WzorKoszeniaGry[] = ["pasy", "pasyWzdluz", "szachownica", "kratka", "ukos", "romby", "kola", "brak"];

/** Wysokość koszenia (mm) wg szczebla: [min, typowa, max]. Ekstraklasa ok. 22–28 mm, niżej coraz wyżej i rzadziej. */
export const WYSOKOSC_SZCZEBLA: [number, number, number][] = [
  [22, 25, 28], [23, 27, 30], [25, 28, 33], [26, 30, 36], [28, 33, 40], [30, 36, 45], [32, 40, 55], [35, 45, 65], [35, 50, 70],
];
export const wysokoscSzczebla = (poziom: number) => WYSOKOSC_SZCZEBLA[Math.max(0, Math.min(8, poziom - 1))];

/** Sprzęt: cena zł, poziom 1 (amator) – 3 (zawodowy), co umożliwia. */
export const SPRZET: Record<KluczSprzetu, { nazwa: string; cena: number; poziom: number; opis: string }> = {
  bebnowaTrojka: { nazwa: "kosiarka bębnowa trzysekcyjna", cena: 185_000, poziom: 3, opis: "równe cięcie nożycowe 20–30 mm, pasy pod kamery w godzinę" },
  bebnowaReczna: { nazwa: "kosiarka bębnowa prowadzona", cena: 34_000, poziom: 2, opis: "precyzyjne cięcie i ostre pasy, ale całe boisko to ok. 4 godziny" },
  rotacyjna: { nazwa: "kosiarka rotacyjna", cena: 16_000, poziom: 1, opis: "tnie „udarowo” — wyżej niż 30 mm, postrzępione końcówki źdźbeł" },
  traktorek: { nazwa: "traktorek z koszem", cena: 72_000, poziom: 1, opis: "koszenie i zbieranie skoszonej trawy, ciąga też inne maszyny" },
  wertykulator: { nazwa: "wertykulator", cena: 42_000, poziom: 2, opis: "nacina darń i wyciąga filc" },
  aerator: { nazwa: "aerator szpilkowy", cena: 38_000, poziom: 2, opis: "napowietrza wierzchnią warstwę — szybciej schnie po deszczu" },
  aeratorGleboki: { nazwa: "aerator głęboki", cena: 165_000, poziom: 3, opis: "rozluźnia zbitą glebę do 25–30 cm" },
  opryskiwacz: { nazwa: "opryskiwacz polowy", cena: 28_000, poziom: 2, opis: "nawozy dolistne i środki ochrony roślin" },
  rozsiewacz: { nazwa: "rozsiewacz", cena: 6_500, poziom: 1, opis: "nawóz i nasiona równo na całej płycie" },
  malowarka: { nazwa: "malowarka linii", cena: 9_000, poziom: 1, opis: "proste linie zamiast kredy z wózka" },
  odsniezarka: { nazwa: "pług i zamiatarka do śniegu", cena: 46_000, poziom: 2, opis: "odśnieżanie płyty bez niszczenia darni" },
  walec: { nazwa: "walec ogrodowy", cena: 4_500, poziom: 1, opis: "wyrównuje kretowiska i dziury po korkach" },
  piaskarka: { nazwa: "piaskarka (topdresser)", cena: 58_000, poziom: 3, opis: "rozprowadza piasek — równa płyta, lepszy drenaż" },
  deszczownie: { nazwa: "deszczownie wynurzalne", cena: 240_000, poziom: 3, opis: "automatyczne nawadnianie całej płyty nocą" },
};
export const KOLEJNOSC_SPRZETU: KluczSprzetu[] = ["rotacyjna", "traktorek", "bebnowaReczna", "bebnowaTrojka", "rozsiewacz", "malowarka", "walec", "wertykulator", "aerator", "aeratorGleboki", "opryskiwacz", "piaskarka", "odsniezarka", "deszczownie"];

/** Zabiegi: koszt bazowy za pełną płytę (~7 500 m²) i opis. Koszty materiałów; praca ludzi w pensjach. */
export const ZABIEGI: Record<RodzajZabiegu, { nazwa: string; koszt: number; opis: string; ikona: string; sprzet?: KluczSprzetu[] }> = {
  koszenie: { nazwa: "koszenie", koszt: 60, opis: "paliwo i ostrzenie noży", ikona: "✂️" },
  nawozenie: { nazwa: "nawożenie", koszt: 2_600, opis: "nawóz granulowany o spowolnionym działaniu (azot, potas)", ikona: "🌱", sprzet: ["rozsiewacz"] },
  nawadnianie: { nazwa: "nawadnianie", koszt: 420, opis: "ok. 5 mm wody na całą płytę", ikona: "💧" },
  wertykulacja: { nazwa: "wertykulacja", koszt: 1_800, opis: "nacięcie darni, wyczesanie filcu — trawa krzewi się gęściej", ikona: "🪮", sprzet: ["wertykulator"] },
  aeracja: { nazwa: "aeracja", koszt: 1_500, opis: "napowietrzenie i rozluźnienie zbitej gleby", ikona: "🕳", sprzet: ["aerator", "aeratorGleboki"] },
  piaskowanie: { nazwa: "piaskowanie", koszt: 9_500, opis: "ok. 60–80 ton piasku płukanego — równa płyta, lepszy drenaż", ikona: "⏳", sprzet: ["piaskarka"] },
  dosiewka: { nazwa: "dosiewka", koszt: 7_800, opis: "ok. 200 kg nasion, dosiew szczelinowy w ubytki", ikona: "🌾", sprzet: ["rozsiewacz"] },
  wymianaDarni: { nazwa: "wymiana darni (cała płyta)", koszt: 340_000, opis: "darń z rolek ze szkółki: zdarcie starej, wyrównanie, ułożenie, wałowanie", ikona: "🧻" },
  wymianaBramkowe: { nazwa: "wymiana darni w polach bramkowych", koszt: 14_000, opis: "ok. 250 m² darni z rolek w obu polach bramkowych i na środku", ikona: "🧻" },
  oprysk: { nazwa: "oprysk grzybobójczy", koszt: 5_200, opis: "środek grzybobójczy przeciw fuzariozie i pleśni śniegowej", ikona: "🧴", sprzet: ["opryskiwacz"] },
  walowanie: { nazwa: "wałowanie", koszt: 150, opis: "wyrównanie płyty po zimie i po kretach", ikona: "🛞", sprzet: ["walec"] },
  malowanieLinii: { nazwa: "malowanie linii", koszt: 380, opis: "farba do linii (ok. 30 l)", ikona: "📏", sprzet: ["malowarka"] },
  plandeka: { nazwa: "przykrycie plandeką", koszt: 900, opis: "plandeki chroniące płytę przed mrozem i śniegiem przed meczem", ikona: "⛺" },
  odsniezanie: { nazwa: "odśnieżanie", koszt: 2_400, opis: "pług, zamiatarka i ludzie z łopatami", ikona: "❄️" },
  doswietlanie: { nazwa: "doświetlanie lampami", koszt: 0, opis: "wózki z lampami nad zacienionymi fragmentami (prąd liczony osobno)", ikona: "💡" },
  regeneracja: { nazwa: "regeneracja po imprezie", koszt: 26_000, opis: "zdjęcie podłóg ochronnych, aeracja, dosiewka, nawożenie, lampy", ikona: "🩹" },
  polewanie: { nazwa: "polewanie przed meczem", koszt: 250, opis: "równomierne polanie płyty — piłka szybciej chodzi po trawie", ikona: "🚿" },
  zwalczanieKretow: { nazwa: "odstraszanie kretów", koszt: 900, opis: "odstraszacze dźwiękowe i łapki żywołowne (krety są pod ochroną częściową)", ikona: "🐾" },
  logo: { nazwa: "herb w kole środkowym", koszt: 1_400, opis: "szablon i ręczna kosiarka — rozeta z herbem klubu wycięta w trawie", ikona: "🎯" },
};

/** Koszty planów miesięcznych (materiały) przy pełnej płycie Ekstraklasy — skalowane powierzchnią i szczeblem. */
export const PLAN_NAWOZENIA: Record<PoziomPlanu, { co: number; dawka: number; opis: string }> = {
  brak: { co: 0, dawka: 0, opis: "bez nawożenia" }, oszczedne: { co: 42, dawka: 0.28, opis: "raz na ok. 6 tygodni" },
  standard: { co: 24, dawka: 0.3, opis: "co 3–4 tygodnie w sezonie wegetacyjnym" }, intensywne: { co: 12, dawka: 0.24, opis: "co ok. 2 tygodnie, małe dawki (jak w czołowych klubach)" },
};
export const PLAN_NAWADNIANIA: Record<PoziomPlanu, { prog: number; mm: number; opis: string }> = {
  brak: { prog: -1, mm: 0, opis: "tylko deszcz" }, oszczedne: { prog: 0.2, mm: 4, opis: "tylko w suszy" },
  standard: { prog: 0.38, mm: 5, opis: "gdy gleba przesycha" }, intensywne: { prog: 0.5, mm: 6, opis: "stała wilgotność strefy korzeni" },
};

export const CHOROBY: Record<Choroba, { nazwa: string; opis: string }> = {
  plesnSniegowa: { nazwa: "pleśń śniegowa", opis: "różowawo-białe placki po zejściu śniegu — grzyb rozwija się pod pokrywą" },
  fuzarioza: { nazwa: "fuzarioza", opis: "brązowe, okrągłe plamy przy chłodnej, wilgotnej pogodzie jesienią" },
  czerwonaNitkowatosc: { nazwa: "czerwona nitkowatość", opis: "różowe nitki grzybni na źdźbłach — objaw głodu azotowego" },
  rdza: { nazwa: "rdza", opis: "pomarańczowy nalot zarodników na życicy późnym latem" },
  plamistoscDolarowa: { nazwa: "plamistość dolarowa", opis: "drobne, słomkowe plamki wielkości monety" },
  zgorzel: { nazwa: "zgorzel (pythium)", opis: "tłuste, ciemne plamy w upalne, parne noce — potrafi zniszczyć darń w dobę" },
};

export const ZRODLA_CIEPLA: Record<ZrodloCiepla, { nazwa: string; zlKWh: number; sprawnosc: number; opis: string }> = {
  gaz: { nazwa: "kocioł gazowy", zlKWh: 0.31, sprawnosc: 0.92, opis: "najczęstsze w Polsce — rury z glikolem pod darnią" },
  cieplo: { nazwa: "ciepło miejskie", zlKWh: 0.36, sprawnosc: 0.97, opis: "węzeł z miejskiej sieci ciepłowniczej" },
  pompa: { nazwa: "pompa ciepła", zlKWh: 0.92, sprawnosc: 3.1, opis: "prąd ze sprawnością ok. 3 — tanio przy lekkim mrozie, słabo przy silnym" },
  prad: { nazwa: "maty elektryczne", zlKWh: 0.92, sprawnosc: 0.99, opis: "kable grzewcze — tania instalacja, drogi prąd" },
};

/** Fikcyjne firmy budowy i pielęgnacji boisk (nazwy wymyślone). */
export const FIRMY_MURAWY: { nazwa: string; cena: number; tempo: number; jakosc: number; spec: RodzajProjektu[] | "wszystko"; opis: string }[] = [
  { nazwa: "Zielona Linia Boiska", cena: 1.0, tempo: 1.0, jakosc: 0.86, spec: "wszystko", opis: "solidny wykonawca boisk ligowych" },
  { nazwa: "Agro-Sport Darń", cena: 0.82, tempo: 1.15, jakosc: 0.72, spec: ["naturalna", "drenaz", "nawadnianie", "plandeki"], opis: "szkółka darni i budowa boisk gminnych" },
  { nazwa: "TermoPłyta Instalacje", cena: 1.1, tempo: 0.9, jakosc: 0.9, spec: ["podgrzewanie", "lampy", "nawadnianie"], opis: "instalacje grzewcze i deszczownie" },
  { nazwa: "Hybrid-Turf Polska", cena: 1.28, tempo: 0.85, jakosc: 0.96, spec: ["hybryda", "naturalna", "podgrzewanie", "przebudowaWymiarow"], opis: "murawy hybrydowe dla klubów zawodowych" },
  { nazwa: "Syntetik Boiska", cena: 0.92, tempo: 0.95, jakosc: 0.8, spec: ["sztuczna", "boiskoTreningoweSztuczne"], opis: "sztuczne trawy z certyfikatem FIFA" },
  { nazwa: "Gminne Usługi Komunalne", cena: 0.7, tempo: 1.4, jakosc: 0.6, spec: ["naturalna", "drenaz", "plandeki", "przebudowaWymiarow"], opis: "tanio, wolno, bez fajerwerków" },
];

/** Projekty murawy: koszt bazowy (zł, przy płycie Ekstraklasy ~8 000 m² z poboczami) i czas (dni). */
export const PROJEKTY: Record<RodzajProjektu, { nazwa: string; koszt: number; dni: number; opis: string; lato?: boolean }> = {
  podgrzewanie: { nazwa: "Podgrzewanie murawy", koszt: 3_900_000, dni: 75, opis: "przebudowa płyty: rury grzewcze ok. 25 cm pod darnią, kotłownia, nowa warstwa piaskowa i darń z rolek", lato: true },
  hybryda: { nazwa: "Murawa hybrydowa", koszt: 3_600_000, dni: 60, opis: "nowa warstwa nośna z piasku, darń i wzmocnienie włóknami", lato: true },
  sztuczna: { nazwa: "Sztuczna nawierzchnia (FIFA Quality Pro)", koszt: 2_700_000, dni: 45, opis: "podbudowa, mata amortyzująca, włókna 60 mm, wypełnienie, test laboratoryjny" },
  naturalna: { nazwa: "Nowa płyta z trawy naturalnej", koszt: 1_450_000, dni: 55, opis: "drenaż, warstwa piaskowa, darń z rolek", lato: true },
  drenaz: { nazwa: "Drenaż płyty", koszt: 620_000, dni: 30, opis: "sączki co 5 m i szczeliny piaskowe — woda schodzi w godzinę", lato: true },
  nawadnianie: { nazwa: "Automatyczne nawadnianie", koszt: 360_000, dni: 18, opis: "deszczownie wynurzalne, zbiornik i sterownik" },
  lampy: { nazwa: "Lampy doświetlające (zestaw 4 wózków)", koszt: 1_350_000, dni: 10, opis: "wózki z lampami sodowymi/LED — trawa rośnie w cieniu i zimą" },
  plandeki: { nazwa: "Plandeki ochronne na całą płytę", koszt: 95_000, dni: 5, opis: "plandeki izolujące — przed mrozem i śniegiem w dniu meczu" },
  przebudowaWymiarow: { nazwa: "Poszerzenie boiska do 105 × 68 m", koszt: 780_000, dni: 40, opis: "przesunięcie band i bramek, nowe pobocza, darń", lato: true },
  boiskoTreningoweSztuczne: { nazwa: "Boisko treningowe ze sztuczną trawą", koszt: 1_900_000, dni: 50, opis: "pełnowymiarowe boisko obok stadionu — płyta główna odpoczywa" },
};

/** Powierzchnia płyty z poboczami (m²) dla wymiarów pola gry. */
export const powierzchnia = (dl: number, sz: number) => (dl + 10) * (sz + 6);
/** Skala kosztów wg szczebla (robocizna, materiały, ceny lokalnych firm). */
export const SKALA_SZCZEBLA = [1, 0.95, 0.85, 0.72, 0.62, 0.55, 0.48, 0.42, 0.4];
/** Budżet roczny murawy (pielęgnacja, materiały, ludzie; bez podgrzewania i inwestycji) — orientacyjne widełki zł/sezon wg szczebla. */
export const BUDZET_SZCZEBLA: [number, number][] = [
  [700_000, 1_800_000], [350_000, 800_000], [180_000, 450_000], [80_000, 220_000], [25_000, 90_000], [12_000, 50_000], [6_000, 25_000], [3_000, 15_000], [2_000, 10_000],
];
/** Roczny budżet murawy klubu (zł): widełki szczebla wg renomy — limit w panelu murawy gracza i część „murawa” planu
 *  obiektu klubu AI (generatorFinansow/budzet, 2.1.24: jeden mechanizm — ta sama kwota po obu stronach). */
export function budzetMurawy(poziom: number, renoma: number | undefined): number {
  const [a, b] = BUDZET_SZCZEBLA[Math.max(0, Math.min(8, poziom - 1))];
  return Math.round((a + (b - a) * Math.max(0, Math.min(1, renoma ?? 0.4))) / 1000) * 1000;
}
/** Część planu obiektu klubu AI, która jest murawą (2.1.24): budżet murawy tam, gdzie moduł murawy zatrudnia płatnych
 *  ludzi (etat/pół etatu greenkeepera — szczeble 1–6); niżej murawę kosi gospodarz społecznie, a materiały mieści typowy
 *  koszt obiektu planu (stawki KOSZTY_TYP, ~6–7 tys. zł). */
export function budzetMurawyPlanu(poziom: number, renoma: number | undefined): number {
  return PENSJA_GREENKEEPERA[Math.max(0, Math.min(8, poziom - 1))][1] > 0 ? budzetMurawy(poziom, renoma) : 0;
}
/** Pensja greenkeepera (zł/mies.) wg szczebla. Niżej — gospodarz obiektu z gminy albo społecznie. */
export const PENSJA_GREENKEEPERA: [number, number][] = [
  [9_000, 16_000], [7_000, 11_000], [6_000, 9_000], [4_800, 7_000], [0, 4_800], [0, 3_200], [0, 0], [0, 0], [0, 0],
];

export interface WymogiSzczebla {
  podgrzewanie: "A" | "C" | "brak"; okresPodgrzewania?: [string, string]; protokol?: string;
  wymiary: string; dl: [number, number]; sz: [number, number];
  nawierzchnia: string; kontrola: string; ocena: string; kara: [number, number];
}
/** Wymogi wg szczebla (1 = Ekstraklasa). Kary za nieprzygotowane boisko — szacunek widełek (Komisja Ligi / Wydział Dyscypliny). */
export function wymogiSzczebla(poziom: number): WymogiSzczebla {
  if (poziom <= 1) return { podgrzewanie: "A", okresPodgrzewania: ["1 listopada", "30 marca"], protokol: "protokół sprawności instalacji z pomiarów 1–25 października, do 31 października",
    wymiary: "dokładnie 105 × 68 m (wyjątkowo za zgodą Komisji: 100–105 × 64–68 m)", dl: [100, 105], sz: [64, 68], nawierzchnia: "naturalna, hybrydowa lub sztuczna wg norm FIFA — gładka, równa, zielona",
    kontrola: "sędzia i delegat meczowy obchodzą płytę przed meczem; delegat ocenia przygotowanie boiska w raporcie", ocena: "ocena sędziego w skali 1–6", kara: [10_000, 100_000] };
  if (poziom === 2) return { podgrzewanie: "A", okresPodgrzewania: ["15 listopada", "31 marca"], protokol: "protokół z pomiarów 1 października – 10 listopada, do 10 listopada",
    wymiary: "100–105 × 64–68 m (obiekty budowane po 2025 r.: 105 × 68 m)", dl: [100, 105], sz: [64, 68], nawierzchnia: "naturalna, hybrydowa lub sztuczna wg norm FIFA — gładka, równa, zielona",
    kontrola: "sędzia i delegat PZPN przed meczem", ocena: "ocena sędziego w skali 1–6", kara: [5_000, 50_000] };
  if (poziom === 3) return { podgrzewanie: "C", wymiary: "100–105 × 64–68 m", dl: [100, 105], sz: [64, 68], nawierzchnia: "naturalna, hybrydowa lub sztuczna wg norm FIFA",
    kontrola: "sędzia i delegat PZPN przed meczem", ocena: "ocena sędziego w skali 1–6", kara: [3_000, 25_000] };
  if (poziom === 4) return { podgrzewanie: "brak", wymiary: "100–105 × 64–68 m", dl: [100, 105], sz: [64, 68], nawierzchnia: "naturalna lub sztuczna z atestem",
    kontrola: "sędzia z kierownikami drużyn, delegat ZPN", ocena: "ocena w sprawozdaniu sędziego", kara: [1_000, 8_000] };
  return { podgrzewanie: "brak", wymiary: poziom <= 6 ? "min. 96–105 × 58–68 m (wg weryfikacji ZPN)" : "min. 90 × 45 m (wg weryfikacji ZPN)", dl: [poziom <= 6 ? 96 : 90, 105], sz: [poziom <= 6 ? 58 : 45, 68],
    nawierzchnia: "trawiasta lub sztuczna, zweryfikowana przez wydział gier", kontrola: "sędzia z kierownikami drużyn przed meczem", ocena: "uwagi w protokole zawodów", kara: [200, 2_000] };
}

/** Polskie nazwy miesięcy (dopełniacz). */
export const MIES_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const MIES_M = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];

export const NAZWA_PLANU: Record<PoziomPlanu, string> = { brak: "brak", oszczedne: "oszczędne", standard: "standardowe", intensywne: "intensywne" };
