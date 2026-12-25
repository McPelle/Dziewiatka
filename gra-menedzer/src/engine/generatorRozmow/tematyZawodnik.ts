// Tematy rozmów z zawodnikiem — z faktami z gry, pamięcią i wieloma odpowiedziami o różnym tonie.
// Szablony: zob. gramatyka.ts. W kwestiach zawodnika <a:x|y> = płeć trenera (adresata), w kwestiach trenera <m:x|y> = płeć trenera.
import { ile, kiedy, ostatni } from "./pamiec";
import type { Ctx, DefTematu } from "./definicje";

const Z = (c: Ctx) => c.kx.z!;
const zlamal = (c: Ctx) => ile(c.po, "zlamana") > 0;

export const TEMATY_ZAWODNIK: DefTematu[] = [
  // ——— po meczu: gol, dobra ocena ———
  {
    id: "pochwala", etykieta: "Pochwała za formę", ikona: "⭐", role: ["zawodnik"],
    dostepny: (c) => (Z(c).ocena ?? 6) >= 7 || Z(c).forma >= 1.5 || (c.kx.ostatni?.gole ?? 0) > 0,
    pilnosc: (c) => ((c.kx.ostatni?.gole ?? 0) > 0 ? 0.5 : 0.3), powaga: 0.2,
    emocja: (c) => (c.r.os.ego > 0.65 ? "duma" : "radosc"),
    npcZaczyna: [
      "[{zwrot}, |]ale [to było|to był mecz|wyszło] w sobotę, co? [Dawno się tak dobrze nie czułem na boisku.|Nogi same niosły.|Wszystko mi siadało.]",
      "[No i jest|Wreszcie|No proszę] — [{gol}|ocena {ostOcena} w raporcie]! [Mówiłem, że się odblokuję.|Czułem, że to przyjdzie.|Trochę na to czekałem, nie powiem.]",
      "[Ostatnio idzie mi naprawdę #dobrze#.|Mam taki moment, że wszystko wychodzi.|Czuję, że jestem #forma_dobra#.] [[@Chciałem tylko zapytać, czy pan też to widzi.|Chciałem tylko zapytać, czy pan też to zauważył.|Chciałem tylko wiedzieć, czy pan też to widzi.|Pytam tylko, czy pan też to widzi.]|[@Ciekaw jestem, jak pan to ocenia.|Ciekawi mnie, jak pan to ocenia.|Jestem ciekaw, jak pan to widzi.|Ciekaw jestem pana zdania.]|Głupio tak przychodzić po pochwały, ale…]",
    ],
    trenerZaczyna: [
      "[Słuchaj, |]{zdrob}, [chciałem ci tylko powiedzieć — |krótko: ]#zaPochwale#",
      "[Siadaj na chwilę.|Chodź tu.] [Oglądałem jeszcze raz mecz {zOst}.|Przejrzałem twoje statystyki.] #zaPochwale#",
    ],
    npcOdp: ["[O, dzięki, {zwrot}.|Serio? Dzięki.|Miło słyszeć.] [Nie spodziewałem się.|Robię swoje.|Staram się, jak mogę.]"],
    pamiec: (c) => { const w = ostatni(c.po, "krytyka"); return w ? [`[Jeszcze ${kiedy(c.teraz, w.k)} <a:mówił pan|mówiła pani>, że gram ${"#slabo#"}.|Pamięta <a:pan|pani>, ${kiedy(c.teraz, w.k)} był ten ochrzan?|[@Po tamtej rozmowie ${kiedy(c.teraz, w.k)} wziąłem się w garść.|Po tamtej rozmowie ${kiedy(c.teraz, w.k)} zebrałem się w sobie.|${kiedy(c.teraz, w.k)} po tamtej rozmowie wziąłem się do roboty.|Tamta rozmowa ${kiedy(c.teraz, w.k)} postawiła mnie do pionu.]] [No i proszę.|Dało mi to do myślenia.|Chyba coś zaskoczyło.]`] : []; },
    opcje: [
      { id: "chwal", ton: "wspierajacy", sk: { morale: 5, relacja: 3, sympatia: 3, szatnia: 0.5 }, t: ["[Świetna robota|Kawał roboty|Brawo], {zdrob}. [Jesteś w życiowej formie.|Tak trzymaj.|Takiego cię chcę oglądać co tydzień.]", "[Grasz|Wyglądasz] [#swietnie#|jak zawodnik o klasę wyżej]. [Cała ławka to widziała.|Rywale nie wiedzieli, co z tobą zrobić.]"] },
      { id: "laur", ton: "stanowczy", sk: { morale: 2, relacja: 1 }, t: ["[Dobrze|Nieźle], ale [nie osiadaj na laurach|jeden mecz to jeszcze nie sezon|liczę na więcej].", "[Fajnie|Dobra robota], tylko [teraz utrzymaj poziom|nie odlatuj|głowa ma zostać na ziemi]. [W sobotę {nastRywal} — tam pokaż to samo.|Liga szybko weryfikuje.]"] },
      { id: "pokaz", ton: "krytyczny", sk: { morale: -1 }, t: ["Pokaż mi to [jeszcze w trzech meczach z rzędu|regularnie, nie od święta|też na treningu], to pogadamy.", "[Jedna jaskółka wiosny nie czyni.|Jeden dobry mecz to za mało.] [Zobaczymy za miesiąc.|Chcę stabilności.]"] },
      { id: "zart", ton: "zartobliwy", sk: { morale: 3, relacja: 2, sympatia: 3 }, t: ["[Tylko nie zacznij się chwalić w szatni|Tylko nie kupuj od razu nowych korków za premię|Uważaj, bo zaraz zaczniesz udzielać wywiadów] 😄", "[Spokojnie, bo ci woda sodowa uderzy.|Zaraz będziesz chciał numer dziesięć, co?] 😄"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki, {zwrot}!|Dziękuję, naprawdę.|To dużo dla mnie znaczy.] [Dam z siebie jeszcze więcej.|Nie zwolnię.|Tak będzie dalej, obiecuję.]", "[Aż mi się gorąco zrobiło.|No, to fajnie słyszeć od <a:pana|pani>.] [Chłopakom też to przekażę — bez nich by nie było tej akcji.|Ale to zasługa całej drużyny.]"],
      "stanowczy.przyjal": ["[Jasne, trzymam koncentrację.|Wiem, wiem. Głowa na ziemi.|Spokojnie, nie odlecę.] [{nastRywal} — będę gotowy.|Robota dalej.]"],
      "stanowczy.chlodno": ["[No… dobra.|Jasne.] [Chyba zasłużyłem na trochę uznania, ale okej.|Myślałem, że pan powie coś więcej.]"],
      "krytyczny.przyjal": ["[Zrobię to, zobaczy pan.|Przyjmuję wyzwanie.|Trzy mecze? Dobra. Liczę.]"],
      "krytyczny.odrzucil": ["[Nic panu nie wystarcza.|Strzelam, gram, a i tak źle.|Serio? Nawet teraz?] [Nie wiem już, co mam zrobić.|Zapamiętam to sobie.]"],
      "zartobliwy.przyjal": ["[Haha, spokojnie, {zwrot}!|Hehe, korki to ja już zamówiłem.|Haha, dziesiątka? Nie pogardzę!] [Ale serio — dzięki.|Dobra, wracam do roboty.]"],
      "zartobliwy.chlodno": ["[Hehe… no.|Haha, tak, tak.] [Ale ja na serio pytałem.|Dobra, rozumiem.]"],
      przyjal: ["[Dzięki.|Super.] [Robię swoje dalej.|Jedziemy dalej.]"], chlodno: ["[Okej.|Jasne.]"], odrzucil: ["[No dobra.|Hm.] [Myślałem, że pan to doceni.|Szkoda.]"],
    },
  },
  // ——— słaba forma ———
  {
    id: "krytyka", etykieta: "Słaba forma", ikona: "📉", role: ["zawodnik"],
    dostepny: (c) => (Z(c).ocena ?? 6) < 5.6 || Z(c).forma <= -1.5,
    pilnosc: (c) => (Z(c).forma <= -2.5 ? 0.6 : 0.35), powaga: 0.6,
    emocja: (c) => (c.r.os.ego > 0.65 ? "frustracja" : "smutek"),
    npcZaczyna: [
      "[Wiem, co pan chce powiedzieć.|Nie musi pan nic mówić.|Wiem, że zawodzę.] [Nic mi nie wychodzi.|Głowa nie ta, nogi nie te.|Jestem #forma_zla#.] [Sam nie wiem, co się dzieje.|Każde przyjęcie mi odskakuje.|[@W nocy nie mogę spać po tych meczach.|Po tych meczach nie mogę spać w nocy.|Po takich meczach nie śpię po nocach.|W nocy nie zasnę po tych meczach.]]",
      "[Ta ocena {ostOcena}…|Po meczu {zOst} czytałem komentarze.|Widziałem, [@jak pan na mnie patrzył przy zmianie.|jak pan na mnie spojrzał przy zmianie.|jaką pan miał minę przy zmianie.|jak pan patrzył, kiedy schodziłem.]] [Wstyd mi.|Nie tak to miało wyglądać.|Wiem, że to było słabe.]",
    ],
    trenerZaczyna: ["{zdrob}, [musimy pogadać o twojej formie|chcę porozmawiać o ostatnich meczach|coś się z tobą dzieje i chcę wiedzieć co].", "[Siadaj.|Chodź.] [Mecz {zOst} — co to było?|Ocena {ostOcena}. Wiesz, że stać cię na więcej.]"],
    npcOdp: ["[Wiem…|No tak.|Spodziewałem się.] [Nie mam wytłumaczenia.|Coś mi się zacięło.|Głowa mi siadła, chyba tyle.]", "[To nie tak, że nie walczę.|Haruję na treningach!] [Po prostu nie idzie.|Piłka nie chce siedzieć.]"],
    pamiec: (c) => { const w = ostatni(c.po, "pochwala"); return w ? [`[A jeszcze ${kiedy(c.teraz, w.k)} mnie pan chwalił…|${kiedy(c.teraz, w.k)} było tak dobrze, a teraz…]`] : []; },
    opcje: [
      { id: "wierze", ton: "wspierajacy", sk: { morale: 5, relacja: 3, sympatia: 2 }, t: ["Każdy ma [gorszy okres|dołek|słabszy moment]. [Wierzę w ciebie.|Ja się od ciebie nie odwracam.|Dalej jesteś dla mnie ważny.]", "[Głowa do góry.|Nie zadręczaj się.] [Forma wróci, jak przestaniesz kombinować.|Graj prosto, a reszta przyjdzie.]"] },
      { id: "indyw", ton: "stanowczy", sk: { morale: 3, relacja: 2 }, akcja: "trening_indyw", t: ["[Od jutra|Od poniedziałku] [zostajesz po treningu|robimy dodatkowe zajęcia|piętnaście minut ekstra z piłką]. [Wyciągniemy cię z tego.|Popracujemy nad przyjęciem i decyzjami.]", "[Zrobimy tak:|Plan jest prosty:] [klipy z meczu, potem robota na boisku|dwa indywidualne treningi w tygodniu]. [Bez gadania.|Wyjdziemy z tego.]"] },
      { id: "lawka", ton: "grozba", sk: { morale: -4, relacja: -2, szatnia: -0.5 }, t: ["Jeśli się nie poprawisz, [usiądziesz na ławce|wylatujesz ze składu|w sobotę oglądasz mecz z ławki]. [Proste.|Nikt nie ma miejsca na stałe.]", "[Mam jeszcze trzech chłopaków na twoją pozycję.|Kolejka chętnych jest długa.] [Następny słaby mecz i siadasz.|Wybieraj.]"] },
      { id: "luz", ton: "zartobliwy", sk: { morale: 3, sympatia: 2 }, t: ["[Odpocznij głową|Wyłącz telefon, nie czytaj komentarzy], [idź na ryby|zjedz coś dobrego|wyśpij się] — [w sobotę zagrasz na luzie.|wrócisz jak nowy.]", "Wiesz, co [mi pomagało, jak grałem?|pomaga na dołek?] [Pizza i dobry film.|Dzień bez piłki.] 😄"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[To dla mnie bardzo ważne.|Dzięki, że pan tak mówi.|Uff… potrzebowałem tego.] [Odbiję się.|Odwdzięczę się na boisku.|Nie zawiodę.]"],
      "wspierajacy.chlodno": ["[Dzięki, ale…|No, łatwo powiedzieć.] [Sam muszę to przepracować.|Zobaczymy w sobotę.]"],
      "stanowczy.przyjal": ["[Dobra, zostanę dłużej.|Będę pierwszy na boisku.|Jasne, wchodzę w to.] [Potrzebuję tego.|Dzięki, {zwrot}.]"],
      "grozba.przyjal": ["[Rozumiem.|Jasne. Wezmę się w garść.|Ma pan rację.] [Nie dam panu powodu.|W sobotę pan zobaczy.]"],
      "grozba.odrzucil": ["[Presja tylko pogarsza sprawę.|Super. Teraz to na pewno mi pójdzie.|Wie pan, ile to mi pomaga? Nic.] [Ale okej.|Rozumiem, że tak to wygląda.]"],
      "zartobliwy.przyjal": ["[Haha… może tego mi trzeba.|Ryby, mówi pan? W sumie czemu nie.|Hehe, pizza to dobry plan.] [Dzięki, {zwrot}.|Lżej mi.]"],
      "zartobliwy.odrzucil": ["[[@Pan sobie żartuje, a ja nie śpię po nocach.|Pan żartuje, a ja nie mogę spać po nocach.|Panu do śmiechu, a ja po nocach nie śpię.|Pan sobie żarty stroi, a ja nie śpię.]|Fajnie, że pana to śmieszy.] [Dla mnie to nie jest zabawne.|Dobra, nieważne.]"],
      przyjal: ["[Dzięki.|Dobra.] [Spróbuję.|Postaram się.]"], chlodno: ["[No… dobra.|Zobaczymy.]"], odrzucil: ["[Nie pomaga mi pan.|Ech.]"],
    },
    eskalacja: ["[Ja się zabijam na treningach, a pan mi grozi?!|Wie pan co? To nie jest w porządku!|Tylko ja jestem winny? A reszta?!] [Nikt mi nie podaje piłki, gram na wysepce!|[@Może zmieńmy ustawienie, zamiast szukać kozła ofiarnego!|Może zmieńmy ustawienie, zamiast szukać winnego!|Może lepiej zmienić ustawienie, niż szukać kozła ofiarnego!|Zmieńmy ustawienie, a nie szukajmy kozła ofiarnego!]]"],
  },
  // ——— za mało minut ———
  {
    id: "minuty", etykieta: "Za mało minut", ikona: "🪑", role: ["zawodnik"],
    dostepny: (c) => !Z(c).wXI && Z(c).kontuzjaDni === 0,
    pilnosc: (c) => Math.min(0.95, 0.35 + (1 - Z(c).udzial) * 0.4 + c.r.os.ambicja * 0.2 + (zlamal(c) ? 0.3 : 0)), powaga: 0.6,
    emocja: (c) => (zlamal(c) ? "zlosc" : c.r.os.temperament > 0.6 ? "frustracja" : "rozczarowanie"),
    npcZaczyna: [
      "{zwrot}, [chcę grać.|ja muszę grać.|ile jeszcze mam czekać?] [Siedzenie na #lawkaMs# mnie wykańcza.|{meczeZdanie}|Trenuję na sto procent i nic.]",
      "[Powiem prosto:|Nie będę owijał w bawełnę:|[@Przyszedłem, bo dłużej nie wytrzymam.|Przyszedłem, bo już nie daję rady.|Przyszedłem, bo dłużej tak nie mogę.|Jestem tu, bo dłużej nie wytrzymam.]] [[@nie wiem, co jeszcze mam zrobić, żeby wyjść w pierwszym składzie.|nie wiem już, co mam zrobić, żeby zagrać od pierwszej minuty.|nie wiem, co jeszcze zrobić, żeby wskoczyć do składu.|nie mam pomysłu, co jeszcze zrobić, żeby wyjść w pierwszej jedenastce.]|[@czuję się jak piąte koło u wozu.|czuję się tu zbędny.|czuję się jak dodatek do drużyny.|czuję się, jakby mnie tu nie było.]|na treningach jestem lepszy niż połowa tych, co grają.]",
      "[Znowu ławka w sobotę.|Kolejny mecz z ławki.|[@Zgrzałem się na rozgrzewce i nic.|Rozgrzewka, rozgrzewka i nic.|Rozgrzałem się i znowu nic z tego.|Zgrzałem się na rozgrzewce i na tym koniec.]] [[@Ja tu nie przyszedłem, żeby nosić znaczniki.|Nie przyszedłem tu nosić znaczników.|Ja tu nie jestem od noszenia znaczników.|Nie po to tu przyszedłem, żeby nosić znaczniki.]|Mam {wiek} lat, nie mogę tracić sezonu.|[@Rodzina pyta, czemu nie gram — i co mam powiedzieć?|W domu pytają, czemu nie gram — i co ja im mam powiedzieć?|Rodzina dopytuje, czemu nie gram, a ja nie wiem, co mówić.|Bliscy pytają, czemu siedzę — i co mam im odpowiedzieć?]]",
    ],
    trenerZaczyna: ["{zdrob}, [wiem, że jesteś wkurzony na brak minut.|widzę, że chodzisz struty.|porozmawiajmy o twojej sytuacji w składzie.]", "[Siadaj.|Chodź na chwilę.] [Wiem, że chcesz grać.|Nie gram tobą i chcę ci wytłumaczyć dlaczego.]"],
    npcOdp: ["[[@No to dobrze, że pan sam zaczął.|No to dobrze, że pan sam o tym zaczął.|Dobrze, że pan pierwszy poruszył temat.|To dobrze, że to pan zaczął.]|Wreszcie.|No właśnie.] [[@Bo ja już nie wiem, na czym stoję.|Bo ja już sam nie wiem, na czym stoję.|Bo ja już się pogubiłem, na czym stoję.|Bo naprawdę nie wiem, czego się spodziewać.]|Trenuję jak wół i nic.]"],
    pamiec: (c) => {
      const z = ostatni(c.po, "zlamana", "minuty"); const o = ostatni(c.po, "obietnica", "minuty");
      const out: string[] = [];
      if (z) out.push(`[<a:Mówił pan|Mówiła pani> ${kiedy(c.teraz, z.k)}, że zagram.|${kiedy(c.teraz, z.k).replace(/^\[/, "[").replace(/\]$/, "]")} <a:obiecał pan|obiecała pani> mi minuty.|Już raz <a:dał pan|dała pani> mi słowo, ${kiedy(c.teraz, z.k)}.] [I co? Nic.|I gdzie te minuty?|Dalej czekam.]`);
      else if (o) out.push(`[Pamięta <a:pan|pani>, co <a:mówił pan|mówiła pani> ${kiedy(c.teraz, o.k)}?|${kiedy(c.teraz, o.k)} <a:usłyszałem od pana|usłyszałem od pani>, że dostanę szansę.] [Trzymam za słowo.|Dalej czekam.]`);
      return out;
    },
    opcje: [
      { id: "obiecuje", ton: "obietnica", sk: { morale: 6, relacja: 3 }, akcja: "obietnica_minuty", uwaga: "zobowiązanie do rozliczenia", t: ["[Obiecuję ci|Masz moje słowo:|Dostaniesz] minuty w najbliższych meczach.", "[W sobotę z {nastRywalN} wchodzisz.|Najbliższy mecz — wychodzisz od początku albo wchodzisz w drugiej połowie.] [Daję słowo.|Obiecuję.]"] },
      { id: "walcz", ton: "stanowczy", sk: { morale: 1 }, t: ["[Walcz na treningach|Udowodnij to na zajęciach] — [miejsce czeka na najlepszych.|skład ustalam na podstawie tygodnia pracy.]", "[Na razie inni są przed tobą.|Rywalizacja jest uczciwa.] [Zmuś mnie, żebym cię wystawił.|Daj mi argumenty.]"] },
      { id: "cierpliwosc", ton: "wspierajacy", sk: { morale: 2, relacja: 1 }, t: ["[Twoja szansa przyjdzie|Przyjdzie twój moment], [cierpliwości.|sezon jest długi.|kontuzje, kartki — zawsze ktoś wypada.]", "[Jesteś mi potrzebny|Liczę na ciebie], [nawet jeśli teraz tego nie widać.|tylko jeszcze nie teraz.]"] },
      { id: "rezerwowy", ton: "krytyczny", sk: { morale: -6, relacja: -4, szatnia: -0.5 }, t: ["[Na razie jesteś rezerwowym i tak zostanie.|Nie mam dla ciebie miejsca w składzie.] [Taka prawda.|Wolę, żebyś to usłyszał ode mnie.]"] },
      { id: "zart", ton: "zartobliwy", sk: { morale: 0, sympatia: 1 }, t: ["[Ławka też jest ważna — ktoś musi ją grzać 😄|Spokojnie, najlepsze wino dojrzewa w piwnicy 😄|A wiesz, że z ławki najlepiej widać mecz? 😄]"] },
      { id: "przeprosiny", ton: "wspierajacy", sk: { morale: 4, relacja: 5, sympatia: 3 }, akcja: "przeprosiny", warunek: (c) => zlamal(c) || !!ostatni(c.po, "obietnica", "minuty"), t: ["[Masz rację.|Wiem.] [Obiecałem i nie dotrzymałem — przepraszam.|Zawaliłem z tą obietnicą. Przepraszam.] [Nie szukam wymówek.|To moja wina, nie twoja.]"] },
    ],
    reakcje: {
      "obietnica.przyjal": ["[Trzymam pana za słowo!|No! To rozumiem.|Dzięki, {zwrot}.] [Nie zawiodę.|Będę gotowy.|Pokażę, że było warto.]"],
      "obietnica.chlodno": ["[Zobaczymy.|Już to słyszałem.|Okej… zobaczymy w sobotę.] [Mam nadzieję, że tym razem to nie są tylko słowa.|Liczę.]"],
      "obietnica.odrzucil": ["[Pan już raz to mówił.|Kolejna obietnica? Serio?|Wie pan, ile warte są obietnice w tym klubie?] [Wolałbym konkrety niż słowa.|Uwierzę, jak zobaczę skład.]"],
      "stanowczy.przyjal": ["[Dobra, pokażę, że zasługuję.|Okej. Będę walczył.|Jasne, wezmę się do roboty.]"],
      "stanowczy.odrzucil": ["[Robię to od tygodni.|Przecież to robię!|Ile jeszcze?] [I co z tego mam?|Nikt tego nie widzi.]"],
      "wspierajacy.przyjal": ["~chlod~[Poczekam, ale nie wiecznie.|Okej. [@Cierpliwości mi jeszcze trochę zostało.|Jeszcze mam trochę cierpliwości.|Cierpliwości jeszcze mi starcza.|Trochę cierpliwości jeszcze mam.]]", "~ulga~[[@Dobra, dzięki, że pan mówi wprost.|Dobra, dzięki, że pan mówi prosto z mostu.|Okej, dzięki za szczerość.|Dobra, dzięki, że bez owijania.]|Dobrze to usłyszeć.]"],
      "wspierajacy.odrzucil": ["[Cierpliwości? Ja mam {wiek} lat!|Ciągle słyszę to samo.|Klepanie po plecach mi minut nie da.] [Ile mam czekać?|To mi nic nie daje.]"],
      "krytyczny.przyjal": ["~smutek~[Rozumiem… choć to boli.|Dobra. Przynajmniej wiem, na czym stoję.|Dzięki za szczerość.]"],
      "krytyczny.odrzucil": ["[W takim razie pomyślę o zmianie klubu.|To ja nie mam tu czego szukać.|Super. Dzięki.] [Agent już pytał, czy się nie nudzę.|Zimą chcę odejść.]"],
      "zartobliwy.przyjal": ["[Haha, dobre.|No, piwnica, jasne.] [Ale niech pan o mnie pamięta.|Dobra, rozumiem przekaz.]"],
      "zartobliwy.odrzucil": ["[Pan sobie jaja robi?|Bardzo śmieszne.|Ha. Ha.] [Ja tu o karierze mówię.|Nie przyszedłem na kabaret.]"],
      "wspierajacy.przeprosiny": ["[Dzięki, że pan to powiedział.|Doceniam, naprawdę.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["[Zobaczymy.|Mhm.]"], odrzucil: ["[No to wszystko jasne.|Rozumiem.]"],
    },
    dopytanie: ["[Ale konkretnie, {zwrot}:|Czyli?|Dobra, ale konkret:] [zagram w sobotę z {nastRywalN} czy nie?|ile minut?|od pierwszej minuty czy na ostatnie pięć?]", "[Tylko niech mi pan powie wprost —|Ja potrzebuję wiedzieć:] [jestem w planach na rundę czy nie?|mam sens tu zostawać?]"],
    konkret: ["[Tak. W sobotę zagrasz.|Wejdziesz w drugiej połowie, na pewno.|Od pierwszej minuty — daję słowo.]"],
    eskalacja: ["[Wie pan co? Mam tego dość!|Nie, nie, nie! To jest nie fair!|Przecież pan sam widzi na treningach!] [Gra Pański pupil, a ja nawet nie wiem, za co siedzę!|Niech pan mi chociaż powie, co robię źle!|To ja się zastanowię, czy w ogóle chcę tu być!]"],
  },
  // ——— kluczowy zawodnik ———
  {
    id: "rola", etykieta: "Rola w zespole", ikona: "🧱", role: ["zawodnik"],
    dostepny: (c) => Z(c).rola === "gwiazda" && Z(c).wXI,
    pilnosc: (c) => 0.2 + c.r.os.ego * 0.3, powaga: 0.3,
    emocja: (c) => (c.r.os.ego > 0.6 ? "duma" : "neutralna"),
    npcZaczyna: ["[Czuję, że jestem ważną postacią w tej drużynie.|[@Chłopaki patrzą na mnie, jak coś nie idzie.|Jak coś nie idzie, chłopaki patrzą na mnie.|Kiedy nie idzie, wszyscy patrzą na mnie.|Jak się sypie, chłopaki szukają mnie wzrokiem.]|[@Wiem, że na mnie stoi środek tej drużyny.|Wiem, że środek tej drużyny stoi na mnie.|Wiem, że na mnie opiera się środek drużyny.|Wiem, że to ja trzymam środek tej drużyny.]] [[@Chciałbym wiedzieć, czy pan też tak to widzi.|Chciałbym wiedzieć, czy pan ma podobne zdanie.|Ciekaw jestem, czy pan widzi to tak samo.|Chciałbym wiedzieć, czy się pan zgadza.]|[@Ale potrzebuję czuć, że klub to docenia.|Ale muszę czuć, że klub to docenia.|Ale chcę wiedzieć, że klub to widzi.|Ale potrzebuję poczuć, że klub to szanuje.]]"],
    trenerZaczyna: ["{zdrob}, [chcę ci powiedzieć, jak cię widzę w tej drużynie.|jesteś dla mnie kluczowy — i chcę pogadać, co z tego wynika.]"],
    npcOdp: ["[Słucham.|No to ciekawy jestem.|O, to poważna rozmowa.]"],
    opcje: [
      { id: "filar", ton: "wspierajacy", sk: { morale: 5, relacja: 4, sympatia: 2, szatnia: -0.3 }, t: ["Jesteś filarem — [buduję zespół wokół ciebie.|bez ciebie ta drużyna jest o klasę słabsza.]"] },
      { id: "mlodzi", ton: "stanowczy", sk: { morale: 3, relacja: 2, szatnia: 1 }, t: ["Kluczowy gracz [musi też ciągnąć młodszych.|bierze odpowiedzialność także poza boiskiem.] [Chcę, żebyś wziął ich pod skrzydła.|Od ciebie zależy atmosfera.]"] },
      { id: "nikt", ton: "krytyczny", sk: { morale: -3 }, t: ["[Nikt nie ma pewnego miejsca, ty też nie.|Gwiazdy zostawiamy w telewizji. Tu każdy zapieprza.]"] },
      { id: "zart", ton: "zartobliwy", sk: { morale: 2, sympatia: 2 }, t: ["[Ważny jesteś, ważny — ale pomnika jeszcze ci nie stawiamy 😄|Spokojnie, kapitanem klubowego grilla już jesteś 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[To ogromne wyróżnienie.|Dzięki, {zwrot}. Nie zawiodę.|Wiedziałem, że mogę na pana liczyć.]"],
      "stanowczy.przyjal": ["[Zgoda. Wezmę ich pod skrzydła.|Jasne, młodzi się ode mnie nauczą.|Okej, pilnuję tego.]"],
      "krytyczny.przyjal": ["[Dobrze, będę udowadniał co tydzień.|Fair.]"],
      "krytyczny.odrzucil": ["[Po tym wszystkim, co dałem drużynie?|Serio? Ja tu ciągnę wózek od miesięcy.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— młody ———
  {
    id: "mlody", etykieta: "Rozwój młodego", ikona: "🌱", role: ["zawodnik"],
    dostepny: (c) => Z(c).wiek <= 21,
    pilnosc: (c) => 0.25 + c.r.os.ambicja * 0.25, powaga: 0.3,
    emocja: () => "niepewnosc",
    npcZaczyna: ["[{zwrot}, [@mogę o coś zapytać?|mogę o coś spytać?|mogę zapytać o jedną rzecz?|można o coś zapytać?]|[@Przepraszam, że zawracam głowę…|Przepraszam, że głowę zawracam…|Sorry, że przeszkadzam…|Przepraszam, że zabieram czas…]|Tata mi kazał zapytać…] [[@Chcę się rozwijać jak najszybciej.|Chcę się rozwijać jak najszybciej się da.|Chcę iść do przodu, i to szybko.|Zależy mi, żeby szybko robić postępy.] Co mam robić?|[@Co muszę poprawić, żeby grać więcej?|Nad czym mam pracować, żeby grać więcej?|Co mam zrobić, żeby dostawać więcej minut?|Czego mi brakuje, żeby grać częściej?]|[@Myśli pan, że mam szansę na wyższą ligę?|Myśli pan, że dam radę ligę wyżej?|Widzi mnie pan kiedyś w wyższej lidze?|Jak pan myśli, stać mnie na wyższą ligę?]]"],
    trenerZaczyna: ["{zdrob}, [chcę pogadać o twoim rozwoju.|siadaj, porozmawiamy o tym, gdzie możesz dojść.]"],
    npcOdp: ["[O… jasne.|Okej, słucham.|Super, że pan pyta.] [Bardzo mi zależy.|Zrobię wszystko.]"],
    opcje: [
      { id: "potencjal", ton: "wspierajacy", sk: { morale: 5, relacja: 3, sympatia: 2 }, t: ["Masz potencjał na {wyzejCel} — [pracuj tak dalej.|tylko nie odpuszczaj.]"] },
      { id: "indyw", ton: "stanowczy", sk: { morale: 3, relacja: 2 }, akcja: "trening_indyw", t: ["[Dodatkowe zajęcia indywidualne — od jutra.|Od jutra pół godziny przed treningiem: technika i siłownia.]"] },
      { id: "pozycja", ton: "stanowczy", sk: { morale: 2 }, akcja: "nauka_pozycji", t: ["[Naucz się nowej pozycji — zwiększy to twoje szanse.|Spróbujemy cię na innej pozycji. Uniwersalni grają częściej.]"] },
      { id: "cierpliwie", ton: "krytyczny", sk: { morale: -2 }, t: ["[Na razie słuchaj starszych i nie wychylaj się.|Najpierw nauka, potem ambicje.]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Wow… [@to mnie motywuje jak nic innego!|to mnie motywuje jak mało co!|to mi daje kopa jak nic innego!|nic mnie tak nie motywuje!]|Serio? Dzięki, {zwrot}!|Nie zawiodę pana!]"],
      "stanowczy.przyjal": ["[Będę pierwszy na treningu.|Jasne! Od jutra.|[@Dobra, spróbuję czegoś nowego.|Dobra, spróbuję czegoś innego.|Okej, spróbuję nowej rzeczy.|Dobra, wchodzę w coś nowego.]]"],
      "krytyczny.przyjal": ["[Rozumiem, będę cierpliwy.|Okej… będę słuchał.]"],
      "krytyczny.odrzucil": ["[[@Myślałem, że dostanę więcej szans…|Liczyłem na więcej szans…|Myślałem, że dostanę więcej okazji…|Spodziewałem się więcej szans…]|Aha. Okej.]"],
      przyjal: ["[Dzięki!|Super.]"], chlodno: ["#krotkiChlod#"], odrzucil: ["[No… dobra.]"],
    },
  },
  // ——— weteran ———
  {
    id: "weteran", etykieta: "Doświadczenie weterana", ikona: "🎖", role: ["zawodnik"],
    dostepny: (c) => Z(c).wiek >= 31,
    pilnosc: () => 0.25, powaga: 0.4,
    emocja: () => "niepokoj",
    npcZaczyna: ["[Czuję jeszcze siłę w nogach, ale wiem, że czas leci.|Mam {wiek} lat, {zwrot}. Regeneracja już nie ta.|Rano wstaję i najpierw sprawdzam, co mnie boli.] [Chcę wiedzieć, jak pan widzi moją przyszłość.|Ile jeszcze mi pan da pograć?]"],
    trenerZaczyna: ["{zdrob}, [porozmawiajmy szczerze o tym, co dalej.|jesteś najstarszy w szatni — chcę pogadać o twojej roli.]"],
    npcOdp: ["[No to słucham.|Wiedziałem, że ta rozmowa przyjdzie.]"],
    opcje: [
      { id: "bezcenny", ton: "wspierajacy", sk: { morale: 5, relacja: 3, szatnia: 1 }, t: ["Twoje doświadczenie [jest bezcenne dla szatni.|ciągnie tę drużynę w trudnych momentach.]"] },
      { id: "oszczedzam", ton: "stanowczy", sk: { morale: 2 }, t: ["[Będę cię oszczędzał — jakość ponad ilość.|Chcę cię mieć świeżego na ważne mecze.]"] },
      { id: "kariera", ton: "zartobliwy", sk: { morale: -2 }, t: ["[Pomyśl już o kursie trenerskim 😄|Za rok widzę cię z gwizdkiem przy juniorach 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dziękuję. Pomogę młodym, ile się da.|To miłe. Jeszcze trochę pociągnę.]"],
      "stanowczy.przyjal": ["[Rozsądne, zgoda.|Okej, rozumiem.]"], "stanowczy.odrzucil": ["[Nie chcę być oszczędzany, chcę grać.|Oszczędzać to można prąd.]"],
      "zartobliwy.przyjal": ["[Haha… może kiedyś.|Juniorzy by mnie zjedli.]"], "zartobliwy.odrzucil": ["[Wysyła mnie pan na emeryturę?|Nie jestem jeszcze do odstawki.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— kontrakt ———
  {
    id: "kontrakt", etykieta: "Przyszłość i kontrakt", ikona: "📄", role: ["zawodnik"],
    dostepny: (c) => Z(c).kontraktMies <= 12 && !Z(c).amator,
    pilnosc: (c) => 0.3 + (Z(c).kontraktMies <= 6 ? 0.3 : 0) + c.r.os.ambicja * 0.15, powaga: 0.7,
    emocja: (c) => (Z(c).zainteresowani.length ? "neutralna" : "niepokoj"),
    npcZaczyna: ["[Kontrakt kończy mi się {kontraktZa}.|Do końca umowy {kontraktZostalo}.|{zwrot}, [@sprawa jest prosta: umowa się kończy.|sprawa jest jasna: umowa mi się kończy.|powiem krótko: kończy mi się umowa.|rzecz jest prosta: kontrakt się kończy.]] [Co dalej ze mną?|[@Chciałbym wiedzieć, na czym stoję.|Chciałbym w końcu wiedzieć, na czym stoję.|Chciałbym znać swoją sytuację.|Chcę po prostu wiedzieć, na czym stoję.]|[@Muszę planować — rodzina, mieszkanie.|Muszę myśleć do przodu — rodzina, mieszkanie.|Muszę planować: rodzina, mieszkanie.|Muszę to poukładać — rodzina, mieszkanie.]]", "[Mój agent dzwoni co tydzień.|Są telefony z innych klubów.|{zaint1} pytał o mnie.] [[@Ale wolałbym najpierw porozmawiać z panem.|Ale wolałem najpierw pogadać z panem.|Ale najpierw chciałem porozmawiać z panem.|Ale wolę najpierw przyjść z tym do pana.]|[@Nie chcę nic robić za pana plecami.|Nie chcę niczego robić za pana plecami.|Nie chcę działać za pana plecami.|Wolę nic nie robić za pana plecami.]]"],
    trenerZaczyna: ["{zdrob}, [umowa ci się kończy — pogadajmy.|chcę porozmawiać o twojej przyszłości w klubie.]"],
    npcOdp: ["[No, czekałem na to.|Dobrze, że pan zaczyna.|Słucham.]"],
    pamiec: (c) => { const o = ostatni(c.po, "obietnica", "kontrakt"); return o ? [`[${kiedy(c.teraz, o.k)} <a:mówił pan|mówiła pani>, że porozmawiamy o nowej umowie.|Była mowa o przedłużeniu, ${kiedy(c.teraz, o.k)}.] [I cisza.|Dalej czekam na propozycję.]`] : []; },
    opcje: [
      { id: "zatrzymam", ton: "obietnica", sk: { morale: 6, relacja: 3 }, akcja: "obietnica_kontrakt", uwaga: "zobowiązanie do rozliczenia", t: ["[Chcę cię zatrzymać — porozmawiamy o nowej umowie.|Zostajesz. Propozycja będzie na biurku w ciągu kilku tygodni.]"] },
      { id: "forma", ton: "stanowczy", sk: { morale: -1 }, t: ["[Zobaczymy po sezonie, wszystko zależy od formy.|Decyzja zapadnie wiosną. Graj, a reszta przyjdzie.]"] },
      { id: "nie", ton: "krytyczny", sk: { morale: -8, relacja: -5, szatnia: -0.5 }, t: ["[Nie planuję przedłużenia.|Powiem uczciwie: nie widzę cię tu w przyszłym sezonie.]"] },
    ],
    reakcje: {
      "obietnica.przyjal": ["[[@Świetnie, czekam na propozycję!|Świetnie, czekam na ofertę!|Super, to czekam na propozycję!|Świetnie, czekam, co pan zaproponuje!]|[@To mi zdejmuje kamień z serca.|Kamień spadł mi z serca.|Ulżyło mi, naprawdę.|To mi zdejmuje ciężar z serca.]|Dzięki. Chcę tu zostać.]"],
      "obietnica.odrzucil": ["[Ostatnio też tak było.|Słowa, słowa…] [Agent mówi, żebym nie czekał.|Dam panu miesiąc.]"],
      "stanowczy.przyjal": ["[Rozumiem, pokażę się.|Okej, fair.]"], "stanowczy.chlodno": ["[Niepewność mnie męczy…|Czyli nic nie wiem.]"],
      "krytyczny.przyjal": ["[Szkoda, ale dziękuję za szczerość.|Przynajmniej wiem.]"], "krytyczny.odrzucil": ["[W takim razie szukam klubu.|Dobra. To idę do {zaint1D}.|Rozumiem. Agent się ucieszy.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    dopytanie: ["[A konkretnie?|Ale kiedy?|Na ile lat?] [Agent i tak zapyta o liczby.|[@Muszę coś powiedzieć rodzinie.|Muszę coś przekazać rodzinie.|Muszę rodzinie coś powiedzieć.|Rodzina musi coś ode mnie usłyszeć.]]"],
    konkret: ["[Dwa lata i lepsze warunki. Do końca miesiąca.|Propozycja przed przerwą zimową, masz moje słowo.]"],
  },
  // ——— podwyżka ———
  {
    id: "pensja", etykieta: "Prośba o podwyżkę", ikona: "💰", role: ["zawodnik"],
    dostepny: (c) => Z(c).morale < 65 && c.kx.poziom <= 6 && (Z(c).rola === "gwiazda" || Z(c).rola === "podstawa"),
    pilnosc: (c) => 0.2 + c.r.os.ego * 0.3, powaga: 0.6,
    emocja: () => "determinacja",
    npcZaczyna: ["[Gram dużo i dobrze.|{gole} w sezonie, {mecze}.|Jestem w pierwszym składzie co tydzień.] [Uważam, że zasługuję na lepsze pieniądze.|Chciałbym pogadać o pensji.|Za {pensja} trudno wyżyć, mówię szczerze.]", "[Głupio mi o tym mówić, ale…|Wiem, że klub nie śpi na pieniądzach, ale…] [paliwo, dojazdy, wszystko drożeje.|inni w lidze zarabiają więcej za mniej.]"],
    trenerZaczyna: ["{zdrob}, [słyszałem, że chcesz pogadać o pieniądzach.|kierownik mówi, że masz sprawę finansową.]"],
    npcOdp: ["[No… tak.|Dokładnie.] [Nie chciałem robić afery.|Wolę wprost.]"],
    opcje: [
      { id: "tak", ton: "wspierajacy", sk: { morale: 9, relacja: 5, szatnia: -1 }, akcja: "podwyzka15", uwaga: "koszt: +15% pensji", t: ["[Zgoda — podnoszę pensję o 15%.|Masz rację. Piętnaście procent więcej od przyszłej wypłaty.]"] },
      { id: "potem", ton: "obietnica", sk: { morale: 3 }, akcja: "obietnica_kontrakt", t: ["[Wrócimy do tego przy nowej umowie.|Przy przedłużeniu kontraktu to uwzględnimy.]"] },
      { id: "nie", ton: "krytyczny", sk: { morale: -5, relacja: -3 }, t: ["[Budżet jest jaki jest, nie ma podwyżek.|Nie ma pieniędzy. Kropka.]"] },
      { id: "zart", ton: "zartobliwy", sk: { morale: -1 }, t: ["[Ja też bym chciał podwyżkę 😄|Zapytaj prezesa, ale załóż kask 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dziękuję! To pokazuje, że klub mnie ceni.|No to się dogadaliśmy!|Dzięki, {zwrot}. Oddam to na boisku.]"],
      "obietnica.przyjal": ["[Dobrze, liczę na to.|Okej, poczekam.]"], "obietnica.odrzucil": ["[Przy nowej umowie, czyli nigdy.|Ech.]"],
      "krytyczny.przyjal": ["[Rozumiem sytuację klubu.|Trudno.]"], "krytyczny.odrzucil": ["[Inne kluby płacą więcej…|{zaint1} dałby mi dwa razy tyle.|To ja się rozejrzę.]"],
      "zartobliwy.odrzucil": ["[Ha, ha. Bardzo śmieszne.|Pan się śmieje, a ja rachunki płacę.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    eskalacja: ["[Czyli dla innych są pieniądze, a dla mnie nie?!|Wie pan co? Ja tu nie gram charytatywnie!] [Wszyscy wiedzą, ile dostał nowy z transferu!|To ja się zastanowię, czy przyjeżdżać na treningi.]"],
  },
  // ——— chce odejść ———
  {
    id: "transfer", etykieta: "Chce odejść", ikona: "✈️", role: ["zawodnik"],
    dostepny: (c) => Z(c).prosiOTransfer,
    pilnosc: () => 0.9, powaga: 0.85,
    emocja: (c) => (c.r.os.temperament > 0.6 ? "frustracja" : "chlod"),
    npcZaczyna: ["[Myślę o zmianie klubu.|Chcę odejść, {zwrot}.|Nie będę ściemniał: chcę odejść.] [Potrzebuję nowego wyzwania.|Tu się nie rozwijam.|Mam ofertę, którą chcę rozważyć.]", "[Długo o tym myślałem.|Nie spałem dwie noce.] [Chciałbym, żeby klub mnie puścił.|Proszę o zgodę na transfer.]"],
    trenerZaczyna: ["{zdrob}, [słyszałem, że chcesz odejść.|kierownik mówi, że złożyłeś prośbę o transfer. Pogadajmy.]"],
    npcOdp: ["[Tak. To prawda.|Nie będę zaprzeczał.] [Decyzja nie była łatwa.|Myślę o tym od dawna.]"],
    opcje: [
      { id: "zostan", ton: "wspierajacy", sk: { morale: 7, relacja: 4 }, akcja: "zostaje", t: ["Jesteś dla nas kluczowy — [zostań, zbudujemy coś razem.|nie wyobrażam sobie tej drużyny bez ciebie.]"] },
      { id: "lato", ton: "obietnica", sk: { morale: 3 }, akcja: "obietnica_kontrakt", t: ["[Zostań do lata, wtedy porozmawiamy.|Dograj rundę — latem siadamy i ustalamy wszystko.]"] },
      { id: "nieblokuje", ton: "stanowczy", sk: { morale: 1 }, t: ["[Jeśli przyjdzie dobra oferta, nie będę blokował.|Uczciwie: dobra oferta i jesteś wolny.]"] },
      { id: "kontrakt", ton: "grozba", sk: { morale: -6, relacja: -5, szatnia: -1 }, t: ["[Masz kontrakt i masz go wypełnić.|Nigdzie nie idziesz. A jak będziesz kombinował — trenujesz z rezerwami.]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Skoro tak mnie pan ceni… zostaję.|No… dobra. Dam temu szansę.]"], "wspierajacy.odrzucil": ["[Doceniam, ale decyzja zapadła…|Za późno, {zwrot}.]"],
      "obietnica.przyjal": ["[Dobrze, dam z siebie wszystko do końca sezonu.|Okej, do lata.]"],
      "stanowczy.przyjal": ["[Dziękuję za uczciwość.|Fair. Dzięki.]"],
      "grozba.przyjal": ["[…Dobrze.|Rozumiem.]"], "grozba.odrzucil": ["[To się źle skończy dla nas obu.|Zobaczymy, co powie agent.|Rezerwy? Proszę bardzo.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    eskalacja: ["[Pan mi nie będzie groził!|To jest moja kariera, nie pańska!] [Pójdę do Izby, jak trzeba!|Mój agent zrobi z tego sprawę.]"],
  },
  // ——— plotki ———
  {
    id: "plotki", etykieta: "Plotki transferowe", ikona: "📰", role: ["zawodnik"],
    dostepny: (c) => !Z(c).prosiOTransfer && Z(c).zainteresowani.length > 0,
    pilnosc: () => 0.35, powaga: 0.5,
    emocja: () => "niepewnosc",
    npcZaczyna: ["[Piszą, że {zaint1} się mną interesuje.|Kolega z {zaint1D} mówi, że trener o mnie pytał.|W internecie huczy, że mam odejść do {zaint1D}.] [Co pan o tym myśli?|[@Nie chcę, żeby pan myślał, że coś kombinuję.|Nie chcę, żeby pan pomyślał, że kombinuję.|Niech pan nie myśli, że coś kręcę.|Nie chcę wyjść na kogoś, kto kombinuje.]|Chciałem, żeby pan wiedział ode mnie.]"],
    trenerZaczyna: ["{zdrob}, [czytałeś, co piszą o {zaint1N}?|słyszałem o zainteresowaniu z {zaint1D}.]"],
    npcOdp: ["[Czytałem…|No, coś słyszałem.] [Ale nic nie wiem na pewno.|Agent na razie milczy.]"],
    opcje: [
      { id: "nie", ton: "wspierajacy", sk: { morale: 5, relacja: 3 }, t: ["[Nie zamierzam cię sprzedawać.|Jesteś mi potrzebny tutaj. Koniec tematu.]"] },
      { id: "plotki", ton: "stanowczy", sk: { morale: 1 }, t: ["[Plotki to plotki — graj swoje.|Nie czytaj internetu. Skup się na {nastRywalD}.]"] },
      { id: "cena", ton: "zartobliwy", sk: { morale: -3 }, t: ["[Każdy ma swoją cenę 😄|Jak dadzą dobre pieniądze, to sam cię zawiozę 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[[@To dobrze słyszeć, skupiam się na grze.|Dobrze to słyszeć, skupiam się na graniu.|Miło słyszeć, myślę tylko o grze.|To dobrze, skupiam się na boisku.]|Uff. Dzięki.]"],
      "stanowczy.przyjal": ["[Racja, nie czytam gazet.|Jasne, głowa na mecz.]"],
      "zartobliwy.odrzucil": ["[Czyli mogę zostać sprzedany w każdej chwili?|Śmieszne. Tylko że to moje życie.]"],
      przyjal: ["[Okej.]"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— kontuzja ———
  {
    id: "kontuzja", etykieta: "Kontuzja", ikona: "🩹", role: ["zawodnik"],
    dostepny: (c) => Z(c).kontuzjaDni > 0,
    pilnosc: (c) => (Z(c).kontuzjaDni > 30 ? 0.6 : 0.35), powaga: (c) => (Z(c).kontuzjaDni > 30 ? 0.9 : 0.5),
    emocja: (c) => (Z(c).kontuzjaDni > 30 ? "smutek" : "frustracja"),
    npcZaczyna: ["[Ta kontuzja mnie dobija.|Siedzę w domu i ściany mnie zjadają.|Kolejny dzień na rowerku i basenie.] [Jeszcze {kontuzjaCzas} przerwy, mówią.|Fizjo mówi: jeszcze {kontuzjaCzas}, a ja chcę szybciej.|{urazTyp} — wie pan, jak to boli psychicznie?]", "[Jak ja nie cierpię oglądać meczów z trybun.|W sobotę z {ostRywalN} nie mogłem patrzeć.] [{kontuzjaCzas} jeszcze. Masakra.|Czuję, że mi ucieka sezon.]"],
    trenerZaczyna: ["{zdrob}, [jak noga?|jak się czujesz?|jak rehabilitacja?] [Fizjo mówi, że jeszcze {kontuzjaCzas}.|Chciałem zajrzeć, co u ciebie.]"],
    npcOdp: ["[Różnie.|Jakoś leci.|Lepiej niż tydzień temu.] [Najgorsze jest to siedzenie.|Głowa cierpi bardziej niż noga.]"],
    opcje: [
      { id: "spokojnie", ton: "wspierajacy", sk: { morale: 6, relacja: 3, sympatia: 2 }, t: ["[Wróć spokojnie — zdrowie najważniejsze.|Nie spiesz się. Wolę cię mieć na całą wiosnę niż na jeden mecz.]"] },
      { id: "szybko", ton: "stanowczy", sk: { morale: 1 }, t: ["[Potrzebujemy cię jak najszybciej.|Rób wszystko, co mówi fizjo, i ani dnia dłużej.]"] },
      { id: "odwiedze", ton: "zartobliwy", sk: { morale: 4, relacja: 2, sympatia: 3 }, t: ["[Odwiedzę cię na rehabilitacji — z pączkami 😄|Tylko nie przytyj mi na tym basenie 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki, nie będę się spieszył.|To dużo znaczy, {zwrot}.]"],
      "stanowczy.przyjal": ["[Zrobię, co w mojej mocy.|Okej, cisnę z fizjo.]"], "stanowczy.odrzucil": ["[Presja przy kontuzji to zły pomysł…|Myśli pan, że ja nie chcę wrócić?]"],
      "zartobliwy.przyjal": ["[Haha, to by mnie podbudowało!|Pączki? Fizjo pana zabije.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— kartki ———
  {
    id: "kartki", etykieta: "Zachowanie na boisku", ikona: "🟨", role: ["zawodnik"],
    dostepny: (c) => Z(c).kartki >= 3 || Z(c).zawieszenie > 0 || !!c.kx.ostatni?.czerwona,
    pilnosc: (c) => (c.kx.ostatni?.czerwona ? 0.7 : 0.35), powaga: 0.6,
    emocja: (c) => (c.r.os.ego > 0.6 ? "frustracja" : "zawstydzenie"),
    npcZaczyna: ["[Wiem, wiem… za dużo kartek.|No dobra, poniosło mnie.|Ta czerwona… głupio wyszło.] [Emocje mnie ponoszą.|[@Ale sędzia też szukał pretekstu.|Ale sędzia też tylko czekał na okazję.|Ale sędzia szukał pretekstu, nie oszukujmy się.|Ale sędzia też miał mnie na oku.]|[@Chłopaki musieli przez to grać w dziesięciu.|Przeze mnie chłopaki grali w dziesiątkę.|Chłopaki musieli przeze mnie grać w osłabieniu.|Przez to drużyna grała w dziesięciu.]]"],
    trenerZaczyna: ["{zdrob}, [mamy problem z twoimi kartkami.|ta kartka w sobotę — porozmawiajmy.]"],
    npcOdp: ["[Wiem.|Spodziewałem się.] [Przepraszam drużynę.|[@Ale tamten mnie prowokował cały mecz.|Ale tamten prowokował mnie przez cały mecz.|Ale on mnie zaczepiał cały mecz.|Ale tamten cały mecz mnie podpuszczał.]]"],
    opcje: [
      { id: "pasja", ton: "wspierajacy", sk: { morale: 3, relacja: 2 }, t: ["[Twoja pasja jest cenna — tylko ją kontroluj.|Charakter to plus, ale głowa musi zostać chłodna.]"] },
      { id: "kara", ton: "grozba", sk: { morale: -2 }, akcja: "kara", t: ["[Kolejna głupia kartka = kara finansowa.|Następnym razem płacisz z własnej kieszeni.]"] },
      { id: "nieprof", ton: "krytyczny", sk: { morale: -4, relacja: -2 }, t: ["[Osłabiasz drużynę. To nieprofesjonalne.|Zawiodłeś kolegów.]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Popracuję nad tym.|Dzięki, że pan rozumie.]"],
      "grozba.przyjal": ["[Zrozumiałem, nie powtórzy się.|Dobra. Gęba na kłódkę.]"], "grozba.odrzucil": ["[Kara? Za walkę dla drużyny?|Serio? Ja się biję za ten klub!]"],
      "krytyczny.przyjal": ["[Ma pan rację.|Przepraszam.]"], "krytyczny.odrzucil": ["[Nikt nie walczy tak jak ja…|Łatwo oceniać z ławki.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    eskalacja: ["[To sędzia był skandaliczny, a pan się mnie czepia?!|[@Wie pan co, następnym razem będę stał jak słup!|Wie pan co, następnym razem stanę jak słup!|Następnym razem będę stał jak kołek, zobaczy pan!|Wie pan co, na drugi raz się nie ruszę!]]"],
  },
  // ——— nowa pozycja ———
  {
    id: "pozycja", etykieta: "Nowa pozycja", ikona: "🔄", role: ["zawodnik"],
    dostepny: (c) => !c.r.z?.naukaPozycji && (c.r.z?.pozycjeDodatkowe?.length ?? 0) < 2,
    pilnosc: () => 0.12, powaga: 0.2, poboczny: true,
    emocja: () => "niepewnosc",
    npcZaczyna: ["[[@Myśli pan, że mógłbym grać też gdzie indziej?|Myśli pan, że mógłbym grać też na innej pozycji?|Jak pan myśli, nadałbym się też gdzie indziej?|Widzi mnie pan też w innym miejscu na boisku?]|[@A gdyby tak spróbować mnie na innej pozycji?|A może spróbuje mnie pan na innej pozycji?|A gdyby mnie przestawić na inną pozycję?|A jakby tak sprawdzić mnie gdzie indziej?]|[@Na juniorach grałem też trochę wyżej.|W juniorach grałem też trochę wyżej.|W juniorach zdarzało mi się grać wyżej.|Za juniora grałem też wyżej.]]"],
    trenerZaczyna: ["{zdrob}, [chodzi mi po głowie, żeby przestawić cię na inną pozycję.|myślałem o tobie w innej roli.]"],
    npcOdp: ["[O. Ciekawe.|Hm, czemu nie.]"],
    opcje: [
      { id: "tak", ton: "wspierajacy", sk: { morale: 3 }, akcja: "nauka_pozycji", t: ["[Tak — zacznijmy naukę nowej pozycji.|Dobra, próbujemy. Od przyszłego tygodnia.]"] },
      { id: "nie", ton: "stanowczy", sk: { morale: 1 }, t: ["[Skup się na swojej pozycji — tam jesteś najlepszy.|Nie kombinujmy. Rób swoje.]"] },
    ],
    reakcje: { "wspierajacy.przyjal": ["[Super, chętnie spróbuję!|O, to jest coś! Dzięki.]"], "stanowczy.przyjal": ["[Okej, doskonalę to, co mam.|Jasne, trzymam się swojego.]"], przyjal: ["#krotkaZgoda#"], chlodno: ["~niepewnosc~[No dobra.|Hm. Zobaczymy.]"], odrzucil: ["~rozczarowanie~[Szkoda.|Myślałem, że pan się zgodzi.]"] },
  },
  // ——— przywództwo ———
  {
    id: "lider", etykieta: "Przywództwo w szatni", ikona: "©️", role: ["zawodnik"],
    dostepny: (c) => (c.r.z?.cechy ?? []).includes("lider") || Z(c).kapitan,
    pilnosc: () => 0.25, powaga: 0.4,
    emocja: () => "determinacja",
    npcZaczyna: ["[Chłopaki patrzą na mnie.|W szatni jest trochę nerwowo.|Młodzi ostatnio się rozprężyli.] [Jak mam ich prowadzić?|Chcę wiedzieć, ile mogę.|Potrzebuję pana wsparcia.]"],
    trenerZaczyna: ["{zdrob}, [chcę pogadać o szatni.|potrzebuję cię jako lidera.]"],
    npcOdp: ["[Słucham.|Jasne.]"],
    opcje: [
      { id: "kapitan", ton: "wspierajacy", sk: { morale: 6, relacja: 4, szatnia: 1.5 }, akcja: "kapitan", t: ["[Jesteś moim kapitanem — mów w moim imieniu.|Chcę, żebyś nosił opaskę.]"] },
      { id: "dyscyplina", ton: "stanowczy", sk: { morale: 3, relacja: 2, szatnia: 1 }, t: ["[Pilnuj atmosfery i dyscypliny.|Spóźnienia, telefony, gadanie — ty to ucinasz.]"] },
      { id: "przyklad", ton: "krytyczny", sk: { morale: -2 }, t: ["[Najpierw sam dawaj przykład na boisku.|Lider to ten, co biega najwięcej, a nie najwięcej gada.]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[To zaszczyt. Nie zawiodę drużyny.|Dziękuję. Opaska będzie w dobrych rękach.]"],
      "stanowczy.przyjal": ["[Zadbam o to.|Dobra, zrobię porządek.]"],
      "krytyczny.przyjal": ["[Słusznie.]"], "krytyczny.odrzucil": ["[Przecież daję…|No ładnie.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— praca i życie (amatorzy) ———
  {
    id: "zycie", etykieta: "Praca i życie", ikona: "🏠", role: ["zawodnik"],
    dostepny: (c) => !!Z(c).praca,
    pilnosc: (c) => 0.3 + (Z(c).rodzina ? 0.15 : 0), powaga: 0.5,
    emocja: () => "niepokoj",
    npcZaczyna: [
      "[Pracuję {praca}|Robię {praca}] [i ledwo się wyrabiam na treningi.|— szef znowu dał mi zmianę na czwartek.|i w sobotę mam nadgodziny.] [Nie wiem, czy zdążę na odprawę.|Mogę się spóźnić na mecz.|Nie chcę zawalić drużyny.]",
      "[Mam {dojazd} dojazdu na trening, paliwo kosztuje.|Wracam z roboty o osiemnastej, trening o osiemnastej trzydzieści.] [Nie zawsze daję radę.|Jakby się dało przesunąć zajęcia…]",
      "[Sprawa prywatna, {zwrot}: |Mam teraz w domu trochę na głowie — |Nie chcę się tłumaczyć, ale ]{rodzina}. [Mogę mieć gorszy tydzień.|Głowa mi trochę lata.|Nie zawsze będę na sto procent.]",
    ],
    trenerZaczyna: ["{zdrob}, [jak ogarniasz robotę i treningi?|widzę, że jesteś zmęczony — praca?]"],
    npcOdp: ["[Ciężko, nie będę ściemniał.|Jakoś daję radę, ale…] [szef nie lubi, jak się zwalniam.|w sobotę mam zmianę do czternastej.]"],
    opcje: [
      { id: "rozumiem", ton: "wspierajacy", sk: { morale: 5, relacja: 3, sympatia: 3 }, t: ["[Rozumiem — rodzina i praca są ważne.|Spokojnie. Praca karmi, piłka cieszy.] [Daj znać wcześniej, to coś wymyślimy.|Dogadamy się.]"] },
      { id: "grafik", ton: "obietnica", sk: { morale: 4, relacja: 2 }, t: ["[Ustawię treningi pod twój grafik.|Przesunę czwartkowy trening na później.] [Nie ty jeden pracujesz.|Damy radę.]"] },
      { id: "priorytet", ton: "krytyczny", sk: { morale: -4, relacja: -2 }, t: ["[Futbol musi być priorytetem.|Albo grasz, albo pracujesz na sobotę — wybierz.]"] },
      { id: "zart", ton: "zartobliwy", sk: { morale: 2, sympatia: 2 }, t: ["[Powiedz szefowi, że jak wygramy, to dostanie karnet VIP 😄|Załatwię ci zwolnienie od prezesa — on wszystkich zna 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki za wyrozumiałość, odwdzięczę się na boisku.|Ulżyło mi. Dzięki.]"],
      "obietnica.przyjal": ["[Super, to mi bardzo pomoże.|Serio? Dzięki, {zwrot}!]"],
      "krytyczny.przyjal": ["[Postaram się.]"], "krytyczny.odrzucil": ["[…Nie zawsze mam na to wpływ.|Z piłki rachunków nie zapłacę.|Łatwo powiedzieć.]"],
      "zartobliwy.przyjal": ["[Haha, karnet VIP na naszą ławkę z desek?|Hehe, mój szef kibicuje {nastRywalC}, więc nie wiem.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— samopoczucie (zawsze) ———
  {
    id: "samopoczucie", etykieta: "Jak się czujesz w klubie?", ikona: "💬", role: ["zawodnik"],
    dostepny: () => true,
    pilnosc: (c) => (Z(c).morale < 40 ? 0.45 : 0.1), powaga: (c) => (Z(c).morale < 40 ? 0.6 : 0.2),
    emocja: (c) => (Z(c).morale < 40 ? "smutek" : Z(c).morale > 75 ? "radosc" : "neutralna"),
    npcZaczyna: ["{samopoczucieOtw}"],
    trenerZaczyna: ["[{zdrob}, jak się czujesz w klubie?|Co słychać, {zdrob}? Tak naprawdę.|Jak tam, {zdrob}? Dawno nie gadaliśmy.]"],
    npcOdp: ["{samopoczucieOtw}"],
    opcje: [
      { id: "gryzie", ton: "wspierajacy", sk: { morale: 4, relacja: 4, sympatia: 3 }, t: ["[Powiedz, co cię gryzie — pomogę.|Mów śmiało, zostanie między nami.]"] },
      { id: "dobrze", ton: "wspierajacy", sk: { morale: 3, relacja: 2 }, t: ["[Dobrze cię mieć w zespole.|Cieszę się, że jesteś z nami.]"] },
      { id: "emocje", ton: "krytyczny", sk: { morale: -3 }, t: ["[Zostaw emocje w domu, tu liczy się wynik.|Nastroje mnie nie interesują, interesuje mnie boisko.]"] },
      { id: "pizza", ton: "zartobliwy", sk: { morale: 4, relacja: 2, szatnia: 1 }, t: ["[Wyjście drużynowe na pizzę po meczu? 😄|Po sobocie grill u mnie, ty przynosisz sałatkę 😄]"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki, że pan pyta. Już lżej.|Miło to słyszeć.|To dla mnie dużo znaczy.]"],
      "krytyczny.przyjal": ["[Ok…]"], "krytyczny.odrzucil": ["[Nie jestem robotem, {zwrot}.|Super rozmowa.]"],
      "zartobliwy.przyjal": ["[Haha, jestem za!|Sałatka? Mama zrobi jarzynową!]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
  },
  // ——— trening ———
  {
    id: "trening", etykieta: "Zaangażowanie na treningach", ikona: "🏃", role: ["zawodnik"],
    dostepny: () => true, pilnosc: () => 0.08, powaga: 0.3, poboczny: true,
    emocja: () => "neutralna",
    npcZaczyna: ["[[@Jak pan ocenia moją pracę na zajęciach?|Jak pan ocenia to, jak pracuję na zajęciach?|Jak pan widzi moją pracę na treningach?|Co pan powie o mojej pracy na zajęciach?]|[@Mogę zapytać, czy jest pan zadowolony z tego, jak trenuję?|Mogę zapytać, czy jest pan zadowolony z moich treningów?|Mogę zapytać, czy podoba się panu, jak trenuję?|Jest pan zadowolony z tego, jak trenuję?]]"],
    trenerZaczyna: ["{zdrob}, [chcę pogadać o tym, jak trenujesz.|krótko o treningach.]"],
    npcOdp: ["[Jasne.|Słucham.]"],
    opcje: [
      { id: "wzor", ton: "wspierajacy", sk: { morale: 4, relacja: 2 }, t: ["[Trenujesz wzorowo — tak trzymać.|Na zajęciach jesteś jednym z najlepszych.]"] },
      { id: "wiecej", ton: "stanowczy", sk: { morale: 0 }, t: ["[Stać cię na więcej intensywności.|Za mało agresji w gierkach.]"] },
      { id: "odpuszczasz", ton: "krytyczny", sk: { morale: -4, relacja: -2 }, t: ["[Odpuszczasz. Widzę to.|Chodzisz po boisku jak na spacerze.]"] },
    ],
    reakcje: { "wspierajacy.przyjal": ["[[@Dzięki, daję z siebie wszystko.|Dzięki, robię, co mogę.|Dzięki, staram się na sto procent.|Dzięki, zostawiam serce na boisku.]]"], "stanowczy.przyjal": ["[Podkręcę tempo.]"], "stanowczy.odrzucil": ["[Przecież haruję…]"], "krytyczny.przyjal": ["[Ma pan rację, poprawię się.]"], "krytyczny.odrzucil": ["[To nieprawda!|Pan mnie w ogóle obserwuje?]"], przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"] },
  },
];

/** Dodatkowa gramatyka tematów zawodnika. */
export const GRAM_ZAWODNIK = {
  zaPochwale: [
    "[grasz #swietnie#|to był twój najlepszy mecz u mnie|robisz ogromną różnicę]. [{gol}|Ocena {ostOcena} mówi sama za siebie.|Tak trzymaj.]",
    "[jestem z ciebie zadowolony|widać, że pracujesz|ta forma to nie przypadek]. [Trzymaj tak dalej.|Tylko nie odpuszczaj.]",
  ],
  samopoczucieOtw: [
    "[Szczerze? Ostatnio coś mi ciąży.|Nie najlepiej, nie będę ściemniał.|Bywało lepiej.] [Atmosfera nie ta.|Czuję się trochę z boku.|Głowa nie tam, gdzie trzeba.]",
    "[Jest w porządku.|Dobrze, nie narzekam.|Jakoś leci.] [Może być lepiej, ale jest okej.|Chłopaki fajni, trener… też.]",
    "[Jest świetnie!|Dobrze mi tu.|Najlepiej od dawna.] [[@Czuję, że jestem na swoim miejscu.|Czuję, że tu jest moje miejsce.|Mam poczucie, że trafiłem na swoje miejsce.|Czuję się tu jak u siebie.]|Fajna ekipa, fajny klub.]",
  ],
};
