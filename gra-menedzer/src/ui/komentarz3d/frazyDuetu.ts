// Zdania duetu komentatorów (K1): kwestie EKSPERTA (ocena, taktyka, spór, humor, rodowód) i kwestie sprawozdawcy w rozmowie
// (pytanie do eksperta, zgoda, spór) oraz warianty zależne od charakteru (krzyk przy golu, sympatia do gospodarzy).
// Zasady jak w frazy.ts: zdania oryginalne, krótkie (napis ≤ 70 znaków), te same pola ({k}, {kD}, {d}, {dD}, {r}, {rD}, {rS},
// {gk}, {w}…). Liczby wyłącznie z silnika (wynik, minuta). Oceny eksperta to OPINIE postaci, nie fakty o przepisach;
// wnioski („częściej pod bramką”) wyłącznie z policzonych zdarzeń meczu (komentator.ts: przewaga).
// K6 rozbuduje to do tysięcy wariantów z odmianą. Kategorie i pola zostają.

export const FRAZY_DUETU = {
  // ——— sprawozdawca: warianty z charakteru ———
  golKrzyk: ["GOOOL! {k}! Co za chwila!", "Jest, jest, JEST! {k}!", "GOL! {k} i stadion eksploduje!", "{k}! Trafia! Niewiarygodne!"],
  golSwoi: ["Jest gol dla gospodarzy! {k}!", "Gospodarze trafiają! {k}!", "Bramka dla gospodarzy! Strzela {k}!"],
  golGosciChlodno: ["Gol dla gości. Trafia {k}.", "Goście zdobywają bramkę, strzelec: {k}.", "Bramka dla {dD}, {k} skuteczny."],
  // ——— sprawozdawca w rozmowie ———
  sPytanie: ["Co na to nasz ekspert?", "Jak to wygląda z boku?", "Ekspert przy mikrofonie — słuchamy.", "Jak oceniasz to, co widzimy?", "Twoim zdaniem, kto ma przewagę?"],
  sZgoda: ["Trudno się nie zgodzić.", "Dokładnie tak.", "Święte słowa.", "Podpisuję się pod tym.", "Tak, to było widać."],
  sSpor: ["Mam co do tego wątpliwości.", "Ja widziałem to inaczej.", "Zobaczymy, czy masz rację.", "Tu się akurat nie zgodzę."],
  // ——— ekspert: gol ———
  eGol: [
    "Tak się wykańcza akcje.", "Zimna krew pod bramką.", "Spokój przy strzale, to robi różnicę.", "Bramkarz nie miał tu nic do powiedzenia.",
    "Dobre wejście w pole karne i precyzja.", "Na to pracuje się na treningach.", "Właśnie po to grają ofensywnie.",
  ],
  eGolEmocja: ["No to jest to! Brawo, {k}!", "Aż wstałem z krzesła!", "Fantastyczna bramka, fantastyczna!", "Ależ to było dobre!"],
  eGolTaktyka: [
    "Zobaczcie, jak rozjechała się linia obrony.", "Obrona {rD} za daleko od siebie.", "Jedno podanie między liniami i po sprawie.",
    "Za mało ludzi w polu karnym {rD}.", "Krycie strefą tu nie zadziałało.",
  ],
  eGolGlowka: ["Świetne wyczucie w powietrzu.", "{k} wygrał pozycję przy dośrodkowaniu.", "Obrońcy zostali w blokach przy dośrodkowaniu."],
  eGolDaleko: ["Z takiej odległości mało kto by się odważył.", "Strzał z dystansu, technika najwyższej próby.", "To się nazywa uderzenie!"],
  eGolKarny: ["Spokojnie, bez nerwów, tak się strzela karne.", "Pewny strzał z jedenastu metrów.", "Bramkarz wyczuty, wszystko jasne."],
  eGolKrytyka: ["Tu obrona {rD} musi sobie zadać pytania.", "Za dużo miejsca dostał {k}.", "To jest błąd w kryciu, nie ma co ukrywać.", "Tak tanio nie można tracić goli."],
  eGolBramkarz: ["Z bramkarskiej perspektywy: tu {gk} nie miał szans.", "Z perspektywy bramki — nie do obrony.", "Bramkarz nic tu nie zrobi, za blisko."],
  // ——— ekspert: parada, pudło, słupek ———
  eObrona: ["Świetny refleks.", "Bramkarz dobrze ustawiony, to połowa sukcesu.", "{gk} trzyma {rS} w grze.", "Pewne ręce, nic dodać."],
  eObronaBramkarz: ["Z bramkarskiej perspektywy: taka parada to klasa.", "Tego nie da się wytrenować, to instynkt.", "Piękna interwencja, czysta bramkarska szkoła."],
  ePudlo: ["Trzeba było spokojniej.", "Dobra decyzja, gorsze wykonanie.", "Pozycja była, zabrakło precyzji.", "Szkoda, było blisko."],
  ePudloKrytyka: ["Takie sytuacje trzeba zamieniać na gole.", "Na tym poziomie to musi być bramka.", "{k} powinien to lepiej rozegrać.", "To się może zemścić."],
  eSlupek: ["Centymetry! Dosłownie centymetry.", "Pech, bo strzał był bardzo dobry.", "Słupek dziś po stronie {rD}.", "Z takich uderzeń w końcu wpadają gole."],
  // ——— ekspert: kartki, karny, faul ———
  eKartka: ["Kartka słuszna, to było nierozważne.", "Sędzia nie miał wyboru.", "Zasłużona kartka.", "{k} musi teraz uważać na każde wejście."],
  eKartkaSpor: ["Moim zdaniem sędzia przesadził.", "Kartka? Moim zdaniem za surowo.", "Surowo, bardzo surowo."],
  eCzerwona: ["To zmienia cały mecz.", "{d} w osłabieniu, trener musi reagować.", "Teraz każdy metr będzie kosztował więcej sił."],
  eKarny: ["Wielka odpowiedzialność dla strzelca.", "Teraz pojedynek nerwów.", "Zobaczymy, kto podejdzie do piłki."],
  eFaul: ["Za późno wszedł w nogi.", "Niepotrzebne przewinienie.", "Tu trzeba było odpuścić."],
  // ——— ekspert: cisza, rozmowa ———
  eCisza: [
    "Kluczowa będzie walka w środku pola.", "W takim meczu decydować mogą stałe fragmenty.", "Ważne, żeby nie tracić piłki w środku pola.",
    "Trener na ławce na pewno już coś notuje.", "Kto pierwszy popełni błąd, ten może przegrać.", "Cierpliwość będzie tu w cenie.",
  ],
  eCiszaTaktyka: [
    "Zwróćcie uwagę na ustawienie bocznych obrońców.", "Pressing wysoko, ale z tyłu robi się sporo miejsca.", "Brakuje mi tu gry na jeden kontakt.",
    "Linie są blisko siebie, trudno znaleźć wolne pole.", "Drugie piłki — tam to się rozstrzyga.",
  ],
  eCiszaHumor: [
    "Mieć tyle sił co oni, to by było coś.", "Kawa w termosie się kończy, a mecz dopiero się rozkręca.",
    "Mój trener powiedziałby, że to bieganie dla zdrowia.", "Ja w ich wieku też dużo myślałem o piłce. Głównie po meczu.",
  ],
  eCiszaDerby: ["Derby rządzą się swoimi prawami.", "W derbach forma z tabeli nie ma znaczenia.", "Tu się gra też dla kibiców, każdy to czuje."],
  ePrzewaga: ["{d} wyraźnie częściej pod bramką rywala.", "Inicjatywa jest po stronie {dD}.", "Więcej z gry ma {d}, to widać."],
  eOdpowiedz: ["Moim zdaniem lepiej wygląda {d}.", "Na razie przewagi nie widzę, gra jest wyrównana.", "Trudno wskazać faworyta, obie strony ostrożne."],
  eRiposta: ["Zostanę przy swoim.", "Powtórka pokaże, kto ma rację.", "Jeszcze do tego wrócimy."],
  // ——— ekspert: przerwa i koniec (liczby tylko z silnika: wynik) ———
  ePrzerwa: ["Pierwsza połowa za nami, {w}. W szatni będzie o czym rozmawiać.", "Do przerwy {w}. Trenerzy mają chwilę na poprawki.", "Przy {w} wszystko jeszcze możliwe."],
  ePrzerwaPrzewaga: ["W tej połowie przewaga po stronie {dD}.", "Więcej sytuacji po stronie {dD}, zobaczymy po przerwie."],
  eKoniec: ["To był mecz z charakterem.", "Dziękuję, było co komentować.", "Mecz, o którym się jeszcze porozmawia."],
  eKoniecZasluzone: ["Zwycięstwo {dD} zasłużone, więcej sytuacji.", "{d} to dziś lepsza drużyna i wynik to pokazuje."],
  eKoniecRemis: ["Podział punktów, po takim meczu chyba sprawiedliwy.", "Remis, który obie strony muszą zaakceptować."],
} as const;

export type KategoriaDuetu = keyof typeof FRAZY_DUETU;
