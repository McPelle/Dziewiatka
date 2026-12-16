// Zdania komentarza meczu 3D (łatka 1.8) — oryginalne, krótkie, „telewizyjne”: da się je przeczytać w napisie w 2–3 s
// i wypowiedzieć syntezą bez zadyszki. Pola: {k} wykonawca (mianownik), {kD}/{kB}/{kN} — dopełniacz/biernik/narzędnik,
// {c}/{cD} odbiorca podania, {gk}/{gkD}/{gkB} bramkarz broniący, {d}/{dD} drużyna przy piłce, {r}/{rD} rywal, {rS} „gospodarzy”/„gości” (biernik),
// {w} wynik (gospodarze:goście), {min} minuta, {a}/{aD} asystent, {we}/{wy}/{wyB} zmiana. Szablon bez danych odpada
// (moduł bezPowtorzen), więc ta sama kategoria działa z nazwiskami i bez nich.

export const FRAZY = {
  start: [
    "Sędzia gwiżdże, zaczynamy!", "Ruszyło! Gramy.", "Piłka w grze — mecz się rozpoczął.", "No to gramy! {d} kontra {r}.",
    "Pierwszy gwizdek, zaczynamy spotkanie.", "Zaczynamy! Kto pierwszy złapie rytm?",
  ],
  drugaPolowa: [
    "Zaczynamy drugą połowę.", "Druga połowa rozpoczęta, na tablicy {w}.", "Wracamy do gry. Wynik {w}.", "Piłka znów w grze, druga odsłona.",
    "Drużyny wróciły z szatni, gramy dalej przy {w}.",
  ],
  dogrywka: ["Dogrywka! Jeszcze trzydzieści minut walki.", "Gramy dogrywkę — siły na wyczerpaniu.", "Dodatkowe pół godziny. Kto wytrzyma?"],
  podanie: [
    "{k} do {cD}.", "{k} szuka {cD}.", "Piłka u {cD}.", "{c} przy piłce.", "{k} odgrywa do {cD}.", "Podanie {kD}, przyjmuje {c}.",
    "Spokojnie rozgrywa {d}.", "{d} utrzymuje się przy piłce.", "{k} zagrywa krótko.", "{c} dostaje piłkę.",
  ],
  seria: [
    "{d} klepie piłkę, rywale tylko biegają.", "Ładna wymiana podań {dD}.", "Długo przy piłce {d}, szukają luki.", "{r} nie może odebrać piłki.",
    "Cierpliwie {d}, piłka krąży od nogi do nogi.", "Kolejne podanie i dalej {d} przy piłce.", "{d} rozgrywa jak na treningu.",
  ],
  dlugie: [
    "Długie podanie {kD}!", "{k} przerzuca grę.", "Piłka posłana daleko, w stronę {cD}.", "Zmiana strony — {k} na drugie skrzydło.",
    "Długa piłka do przodu.", "{k} szuka podaniem {cD} za plecami obrońców.", "Górą do {cD}.",
  ],
  prowadzenie: [
    "{k} rusza z piłką.", "{k} z piłką przy nodze.", "Rajd {kD}!", "{k} pędzi skrzydłem.", "{k} niesie piłkę do przodu.",
    "Nikt nie atakuje {kD}, ma sporo miejsca.", "{k} ciągnie akcję.",
  ],
  odbior: [
    "Odbiór! {k} przejmuje piłkę.", "{k} przecina podanie.", "Strata, piłkę ma teraz {d}.", "Dobrze w odbiorze {k}.", "{k} czyta grę i przechwytuje.",
    "{d} odzyskuje piłkę.", "Przechwyt {kD}.",
  ],
  okazja: [
    "{k} przed szansą!", "Groźnie pod bramką {rD}!", "Uwaga, {k}!", "Teraz {k}!", "Sytuacja dla {dD}!", "Jest miejsce na strzał…",
    "Może być gorąco!", "{k} w polu karnym…", "Robi się niebezpiecznie!", "{d} blisko bramki!",
  ],
  strzal: [
    "{k} strzela… obok!", "Niecelnie {k}.", "Strzał {kD} — minimalnie obok.", "{k} uderza, ale piłka mija bramkę.", "Pudło {kD}. Było blisko.",
    "Ech, {k}… To trzeba było trafić.", "Za lekko i niecelnie.", "{k} próbował, piłka ląduje za bramką.", "Zabrakło precyzji {kD}.",
    "Strzał nad poprzeczką.", "{k} nie trafił w światło bramki.",
  ],
  strzalDaleko: [
    "{k} z dystansu… niecelnie.", "Uderzenie z daleka, piłka ląduje na trybunach.", "Próba z dystansu {kD}, bez kłopotu dla bramkarza.",
    "{k} huknął z daleka, ale obok.", "Strzał zza pola karnego — za wysoko.",
  ],
  obrona: [
    "Broni {gk}!", "Świetna parada {gkD}!", "{k} strzela, ale {gk} na posterunku.", "Bramkarz górą! {gk} nie dał się pokonać.",
    "Pewnie łapie {gk}.", "{gk} wyciąga się jak struna!", "Obronione! {gk} czujny.", "Strzał {kD} w środek bramki, {gk} bez kłopotu.",
    "Co za interwencja {gkD}!", "{gk} ratuje {rS}!", "Refleks {gkD}!", "Bramkarz zatrzymuje strzał {kD}.",
  ],
  slupek: [
    "Słupek! {k} był o centymetry od gola!", "Piłka obija słupek!", "Słupek ratuje {rS}!", "W słupek! Ależ pech {kD}!",
    "Aluminium! Uderzenie {kD} w słupek.", "Słupek! Bramkarz był już bez szans.",
  ],
  poprzeczka: [
    "Poprzeczka! Ależ uderzenie {kD}!", "W poprzeczkę! Bramka jeszcze drży.", "Obramowanie ratuje {rS}!", "Poprzeczka! Centymetry od gola.",
  ],
  gol: [
    "GOL! {k}!", "Jest gol! {k} trafia!", "Bramka! {k} pokonuje {gkB}!", "Gol dla {dD}! Strzela {k}!", "{k}! Piłka w siatce!",
    "Gooool! {k} nie daje szans bramkarzowi!", "Jest! {k} i {d} cieszą się z gola!", "Trafienie {kD}!", "{k} wykańcza akcję — gol!",
  ],
  golBez: ["GOL!", "Jest gol!", "Bramka!", "Piłka w siatce!", "Gol dla {dD}!"],
  golGlowka: ["Główką! {k}!", "{k} głową i jest gol!", "Strzał głową {kD} — gol!", "{k} wygrywa walkę w powietrzu i trafia!"],
  golDaleko: ["Co za strzał z dystansu! {k}!", "Bomba {kD}! Bramkarz bez szans!", "{k} z daleka i piłka w okienku!", "Huknął {k} — i jest gol!"],
  golKarny: ["{k} pewnie z jedenastu metrów!", "Karny wykorzystany, strzela {k}!", "{k} myli bramkarza — gol z karnego!"],
  dublet: ["{k} po raz drugi w tym meczu!", "Dublet {kD}!", "Drugi gol {kD} w tym spotkaniu!"],
  hattrick: ["Hat-trick {kD}! Niesamowite!", "Trzeci gol {kD}! Piłka meczowa należy do niego.", "{k} kompletuje hat-tricka!"],
  asysta: ["Asysta {aD}.", "Świetne podanie {aD}.", "Wypracował to {a}.", "Ostatnie podanie: {a}."],
  wynikProwadzi: ["{d} prowadzi {w}.", "Mamy {w}, {d} na prowadzeniu.", "Na tablicy {w}."],
  wynikRemis: ["Wyrównanie! {w}.", "Remis, {w}. Wszystko od nowa!", "Mamy {w} — gra zaczyna się od początku."],
  wynikGoni: ["{d} łapie kontakt, {w}.", "Kontaktowy gol, {w}.", "{d} zmniejsza straty, {w}."],
  golGosci: ["Cisza na trybunach gospodarzy.", "Goście w siódmym niebie.", "Klatka gości szaleje."],
  faul: [
    "Faul. Sędzia przerywa grę.", "Gwizdek — przewinienie.", "{k} sfaulowany.", "{k} leży na murawie, był faul.", "Zbyt ostro, sędzia odgwizduje faul.",
    "Nieprzepisowo zatrzymany {k}.", "Sędzia nie miał wątpliwości — faul.", "Ostre wejście, gra przerwana.",
  ],
  wolny: ["Rzut wolny dla {dD}.", "Będzie rzut wolny.", "Stały fragment — wolny dla {dD}.", "Wolny, piłka ustawiona."],
  wolnyBlisko: ["Rzut wolny w dogodnym miejscu!", "Groźny wolny, ustawia się mur.", "Z tej odległości można uderzać!", "Wolny tuż przed polem karnym!"],
  rozny: ["Rzut rożny.", "Róg dla {dD}.", "Piłka wybita na rzut rożny.", "Będzie korner dla {dD}.", "Rożny — wysocy idą pod bramkę."],
  aut: ["Aut dla {dD}.", "Piłka za linią boczną.", "Wrzut z autu."],
  spalony: ["Spalony! Chorągiewka w górze.", "{k} na spalonym.", "Za wcześnie wybiegł {k} — spalony.", "Spalony, akcja przerwana."],
  spalonyBezLiniowych: ["Sędzia odgwizduje spalonego.", "{k} na spalonym, sędzia widział.", "Spalony, gra przerwana."],
  karny: ["Rzut karny!", "Sędzia wskazuje na wapno!", "Jedenastka dla {dD}!", "Karny! Ależ to emocje!"],
  zolta: ["Żółta kartka dla {kD}.", "{k} ukarany żółtą kartką.", "Kartonik dla {kD}.", "{k} w notesie sędziego.", "Żółta dla {kD}, musi uważać."],
  czerwona: ["Czerwona kartka! {k} musi opuścić boisko!", "{k} wylatuje z boiska!", "Czerwień dla {kD}!", "{d} w osłabieniu — czerwona dla {kD}."],
  kartkaSztab: ["Kartka dla ławki {dD}.", "Sędzia upomina ławkę rezerwowych.", "Za dużo emocji przy linii — kartka dla sztabu."],
  zmiana: ["{we} za {wyB}.", "Zmiana: wchodzi {we}, schodzi {wy}.", "{d} zmienia — na boisku {we}.", "Świeże nogi: {we} zmienia {wyB}."],
  zmianaUraz: ["{wy} nie może grać dalej, wchodzi {we}.", "Kontuzja — {wy} schodzi, wchodzi {we}.", "Wymuszona zmiana, {we} za {wyB}."],
  przerwa: ["Koniec pierwszej połowy. Na tablicy {w}.", "Przerwa przy wyniku {w}.", "Sędzia zaprasza do szatni, {w}.", "Pierwsza połowa za nami: {w}."],
  koniecWygrana: ["Koniec meczu! {d} wygrywa {w}!", "Ostatni gwizdek! {d} zwycięża {w}.", "Po meczu! {w} dla {dD}."],
  koniecRemis: ["Koniec meczu, remis {w}.", "Ostatni gwizdek. {w}, podział punktów.", "Po meczu — {w}."],
  // cisza w grze: wynik, minuta, atmosfera wg szczebla
  cisza: [
    "Gramy {min}. minutę, wynik {w}.", "Na tablicy wciąż {w}.", "Spokojniejszy fragment gry.", "Obie drużyny szukają swojej szansy.",
    "Gra toczy się w środku pola.", "{min}. minuta, {w}.", "Dużo walki, mało sytuacji.",
  ],
  ciszaNiskie: [
    "Kameralna atmosfera, słychać każde słowo z ławki.", "Na trybunie garstka wiernych kibiców.", "Słychać okrzyki zawodników — tak gra się w niższych ligach.",
    "Tu każdy zna każdego, a mecz to wydarzenie tygodnia.", "Wokół boiska spokojnie, wszyscy patrzą na grę.",
  ],
  ciszaSrednie: ["Kibice dopingują swoich.", "Na trybunach całkiem sporo ludzi.", "Kibice nie zawodzą, głośno na trybunach.", "Trybuny żyją tym meczem."],
  ciszaPelne: ["Pełne trybuny, świetna atmosfera.", "Doping nie ustaje ani na chwilę.", "Młyn śpiewa od pierwszej minuty.", "Stadion huczy."],
  ciszaPuste: ["Na trybunach pustawo.", "Niewielu kibiców dziś na stadionie, echo niesie się po trybunach."],
  ciszaUefa: ["Europejskie puchary — tu każdy błąd kosztuje.", "Pucharowy wieczór, stadion żyje.", "Wieczór z Europą, emocje na najwyższym poziomie."],
  ciszaDerby: ["Derby! Tu nikt nie odpuszcza.", "Wielkie emocje, to przecież derby."],
  koncowka: ["Ostatnie minuty, robi się nerwowo.", "Końcówka meczu, każda piłka na wagę złota.", "Czas ucieka!", "Już niewiele zostało do końca."],
} as const;

export type KategoriaFrazy = keyof typeof FRAZY;
