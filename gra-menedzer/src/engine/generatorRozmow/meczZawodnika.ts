// Łatka 2.0.3 — teksty meczu „z oczu zawodnika” z generatora rozmów (rejestr: system „meczZawodnika”, a wywiad dla mediów
// i rozmowa ze sztabem/fizjo — systemy „media” i „sztab”, przeniesione z 2.0.1). JEDEN generator dla obu trybów: w karierze
// zawodnika słucha gracz (piłkarz), u menedżera — śledzony zawodnik w meczu 3D. Każdy tekst składa się z niezależnych części
// (zwrot, sytuacja z meczu, rada / reakcja, dopowiedzenie) z prawdziwymi faktami (minuta, wynik, rywal, nota, kondycja,
// gole), z odmianą imion i nazwisk (wołacz, dopełniacz…) i zgodnością z płcią mówiącego i adresata. Gotowy tekst przechodzi
// przez strażnika unikalności zapisu (rejestr.tekstRozmowy / linieRozmowy): 0 powtórek w całym zapisie.
import type { StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ, wez } from "./los";
import { WSPOLNE } from "./wspolne";
import { tekstRozmowy } from "./rejestr";
import { imieP, nazwiskoP, klubP, odmL } from "./odmiana";
import { plecTrenera } from "./szatnia";

const KOBIECE_WYJ = new Set(["Kuba", "Barnaba", "Bonawentura", "Kosma", "Jarema", "Bonifacja"]);
/** Płeć osoby z imienia (zawodnik nie ma pola płci — piłka kobieca ma osobne kluby z kobiecymi imionami). */
export const plecOsoby = (imie: string | undefined): "M" | "K" => { const im = (imie ?? "").trim().split(/\s+/)[0] ?? ""; return im.endsWith("a") && !KOBIECE_WYJ.has(im) ? "K" : "M"; };
const PL1 = (x: number) => x.toFixed(1).replace(".", ",");

export type SytuacjaLawki = "start" | "strata" | "dobrze" | "zmeczenie" | "kartka" | "gonimy" | "prowadzimy" | "wejscie" | "karny" | "pudlo" | "przerwa";
export type SytuacjaKolegi = "gol" | "asysta" | "strata" | "odbior" | "pudlo" | "podanie" | "faul" | "karnyGol" | "karnyPudlo" | "drybling" | "obrona";
export interface FaktyMeczu {
  z: Zawodnik; min: number; moje: number; ich: number; rywal: string; rywalMiasto?: string; uSiebie: boolean;
  nota?: number | null; kondycja?: number; gole?: number; asysty?: number; kartki?: number; minuty?: number; rola?: "XI" | "zLawki";
  kolega?: Pick<Zawodnik, "imie" | "nazwisko">; trener?: string; ziarno?: string;
}

const G: Gramatyka = {
  ...WSPOLNE,
  // ——— ławka: podpowiedzi trenera ———
  zwrotL: ["{imieW}", "{imieW}, słuchaj", "Hej, {imieW}", "{nazwiskoW}", "{imieW}, do mnie", "Ej, {imieW}", "{imieW}, patrz na mnie"],
  lawka_start: [
    "[Pierwsze piłki prosto|Na początek prosto, bez fajerwerków|Spokojnie wejdź w mecz] — [{rywal} [będzie doskakiwał|lubi pressing|zaczyna wysoko]|pierwsze minuty są ich]. #radaOgolna#",
    "[Pamiętasz odprawę?|Tak, jak na tablicy|Plan znasz]: [szukaj wolnego miejsca między liniami|pokaż się do gry plecami|pierwsze podanie do przodu, jak się da]. #dopL#",
  ],
  lawka_strata: [
    "[Nic się nie stało|Zapomnij o tym|Było, minęło|Głowa do góry]! [Następna akcja|Kolejna piłka jest twoja|Wracaj za piłką i odzyskuj]. #radaOgolna#",
    "[Za długo trzymasz piłkę|Za dużo kontaktów|Szybciej się z nią rozstawaj] — [jeden, dwa kontakty|graj na jeden kontakt|zagraj prosto do boku]. #dopL#",
  ],
  lawka_dobrze: [
    "[Tak jest|Dokładnie tak|O to chodzi|Brawo]! [Rób to dalej|Jeszcze raz to samo|Więcej takich akcji]. [Mają z tobą problem|Ich {stronaObr} nie nadąża|Ich obrońca już się boi]. #dopL#",
    "[Dobrze|Świetnie|Pięknie], {imieW}! [Teraz nie zwalniaj|Nie odpuszczaj|Trzymaj ten poziom] — [{minDoKonca} do końca|jeszcze {minDoKonca}|mecz trwa]. #dopL#",
  ],
  lawka_zmeczenie: [
    "[Widzę, że ci ciężko|Wiem, że nogi ciężkie|Oddychaj] — [{kondycja}% to jeszcze zapas|wytrzymaj jeszcze kwadrans|ustawiaj się mądrze, mniej biegaj za piłką]. #dopL#",
    "[Nie musisz wszystkiego gonić|Oszczędzaj się w pressingu|Mądrze z siłami] — [niech pracuje piłka|zamknij środek i czekaj|skróć kroki]. #dopL#",
  ],
  lawka_kartka: [
    "[Uważaj|Spokojnie z wejściami|Bez głupot] — [masz żółtą|jedziesz na kartce|jeszcze jedna i schodzisz]. [Nie wchodź wślizgiem|Stój na nogach|Nie dyskutuj z sędzią]. #dopL#",
    "[Masz kartkę|Kartka jest|Sędzia już cię ma na oku], [więc głowa|więc zimna krew|więc tylko czyste odbiory]. #dopL#",
  ],
  lawka_gonimy: [
    "[Gonimy wynik|Przegrywamy {wynik}|Trzeba gola] — [idź wyżej|więcej odwagi w polu karnym|szukaj strzału]! [{minDoKonca} do końca|Jeszcze jest czas|Wszystko otwarte]. #dopL#",
    "[Ryzykuj|Bierz grę na siebie|Nie oddawaj piłki do tyłu] — [teraz albo nigdy|musimy coś zmienić|to jest twój moment]. #dopL#",
  ],
  lawka_prowadzimy: [
    "[Prowadzimy {wynik}|Jest {wynik} dla nas|Mamy wynik] — [mądrze|bez ryzyka|spokojnie z piłką]. [Nie trać jej pod własnym polem|Graj do boku, jak trzeba|Przytrzymaj ją przy chorągiewce]. #dopL#",
    "[Teraz koncentracja|Teraz głowa|Najtrudniejsze przed nami] — [{minDoKonca} do końca|kontroluj tempo|pilnuj swojego]. #dopL#",
  ],
  lawka_wejscie: [
    "[Wchodzisz|Twoja kolej|Zakładaj koszulkę, wchodzisz]! [{minDoKonca} do końca|Masz kwadrans|Zostało {minDoKonca}] — [chcę energii|daj nam świeże nogi|pokaż, co pokazywałeś na treningu]. [{rywal} jest zmęczony|Oni już ledwo biegają|Ich boki nie wracają]. #dopL#",
    "[Słuchaj uważnie|Krótko|Dwie rzeczy]: [grasz na {pozycjaTxt}|zostajesz na {pozycjaTxt}] i [szukasz pojedynków jeden na jeden|pressujesz ich stopera|biegasz za plecy obrońców]. #dopL#",
  ],
  lawka_karny: [
    "[Weź piłkę|Ty strzelasz|Do piłki], {imieW}. [Wybierz róg i nie zmieniaj zdania|Patrz na piłkę, nie na bramkarza|Twój róg, twoja decyzja]. #dopL#",
    "[Spokojnie|Oddech|Jak na treningu] — [{rywalBr} czeka do końca|bramkarz rzuca się wcześnie|bramkarz lubi lewą stronę]. #dopL#",
  ],
  lawka_pudlo: [
    "[Dobrze, że próbujesz|Następnym razem wejdzie|Strzelaj dalej] — [tylko celniej|ale spokojniej z nogą|przyjmij przed strzałem]. #dopL#",
    "[Za szybko|Za mocno|Za wcześnie] — [masz więcej czasu, niż myślisz|w polu karnym przyjmij piłkę|patrz, kto jest wolny]. #dopL#",
  ],
  lawka_przerwa: [
    "[Do przerwy {wynik}|Pierwsza połowa za nami|{wynik} po 45 minutach] — [w drugiej chcę więcej od ciebie|trzymaj tak dalej|dobra robota, ale nie zwalniamy]. #radaOgolna#",
  ],
  radaOgolna: ["", "[Pokazuj się do gry|Graj prosto|Rozmawiaj z obrońcą|Patrz przed przyjęciem|Trzymaj szerokość|Wracaj za piłką].", "[Krótko i prosto|Jeden kontakt więcej nie zaszkodzi|Głowa w górze]."],
  dopL: ["", "", "[Dawaj!|Jazda!|No dalej!|Wierzę w ciebie!|Pokaż im!]", "[Słyszysz?|Rozumiesz?|Jasne?]"],
  // ——— koledzy z boiska ———
  zwrotK: ["{imieW}", "{imieW}!", "{ksywa}", "Ej, {imieW}", "{nazwiskoW}"],
  kol_gol: ["[Jest!|Jeeest!|Taaak!|Jak ty to zrobiłeś?!|Co za gol!] [Chodź tu!|Do mnie!|Tak się to robi!|Mówiłem, że wpadnie!] #dopK#", "[Zawodnik!|Kozak!|Maszyna!|Snajper!] [To jest {wynik}!|{wynik}, panowie!|Gramy dalej!] #dopK#"],
  kol_asysta: ["[Co za piłka!|Ale podanie!|Na tacy!|Wystawiłeś jak na treningu!] [Dzięki, {imieW}!|Należy ci się piwo!|Połowa gola twoja!] #dopK#", "[Widziałeś mnie!|Wiedziałem, że zagrasz!|Tak gramy!] #dopK#"],
  kol_strata: ["[Wracaj!|Do tyłu!|Biegniemy!|Za nim!] [Nic się nie stało|Zaraz odbierzemy|Ja asekuruję]. #dopK#", "[Spokojnie|Luz|Głowa], [jedna strata|następna nasza|naprawimy to]. #dopK#"],
  kol_odbior: ["[Brawo!|Jest!|Dobra noga!|Tak się wchodzi!] [Graj!|Do mnie!|Wolny jestem!|Jedziemy!] #dopK#", "[Czysto!|Jak w zegarku!|Wyjęte jak z podręcznika!] #dopK#"],
  kol_pudlo: ["[Blisko!|Było blisko!|Prawie!|Ech!] [Następna wejdzie|Strzelaj dalej|Dobrze, że próbujesz]. #dopK#", "[Byłem wolny!|Z lewej miałem czysto!|Patrz czasem w bok!] [Ale dobra, następnym razem|Nic, gramy]. #dopK#"],
  kol_podanie: ["[Dobra piłka!|Ładnie!|Tak jest!|O to chodzi!] [Jeszcze raz!|Graj tak dalej!|Szukaj mnie!] #dopK#", "[Widzisz?|Mówiłem!] [Przez środek się da|Za plecami mają dziurę]. #dopK#"],
  kol_faul: ["[Spokojnie!|Uważaj!|Stój na nogach!|Bez głupot!] [Sędzia już patrzy|Masz kartkę na karku|Nie dawaj im wolnych]. #dopK#", "[Ej, chłodno!|Głowa!|Nie daj się sprowokować!] #dopK#"],
  kol_karnyGol: ["[Zimna krew!|Lód w żyłach!|Pewniak!|Jak z karabinu!] [Chodź tu!|Tak się strzela!|Bramkarz nie miał szans!] #dopK#"],
  kol_karnyPudlo: ["[Nic się nie stało!|Głowa do góry!|Każdemu się zdarza!] [Wygramy to i tak!|Jeszcze jest czas!|Bierzemy to razem!] #dopK#"],
  kol_drybling: ["[Ale zwód!|Zakręciłeś nim!|Położyłeś go!|Gdzie on poleciał?!] [Dalej, dalej!|Teraz strzelaj!|Graj do mnie!] #dopK#"],
  kol_obrona: ["[Dobra asekuracja!|Jest!|Uratowałeś nas!] [Graj!|Wychodzimy!|Spokojnie z piłką!] #dopK#"],
  dopK: ["", "", "", "[Dawaj!|Jedziemy!|Gramy!|Razem!]", "[{minDoKonca} do końca!|Jeszcze {minDoKonca}!]"],
  // ——— wywiad pomeczowy (krótki, przy linii) ———
  rep_zwrot: ["[{imieM}|{imieM} {nazwiskoM}], [chwila dla nas|kilka słów|minuta przy linii|dwa zdania dla widzów][, proszę|].", "[Gratulacje|Moment|{panM} {nazwiskoM}|{imieM}] — [krótko dla telewizji|dwa pytania|jedno pytanie na gorąco|szybko, zanim zejdzie {panM} do szatni]."],
  rep_pyt_W: ["[Wygrana {wynik} z {rywalN}|{wynik} — trzy punkty|Zwycięstwo {wynik}|Trzy punkty po meczu z {rywalN}]. [Co dało zwycięstwo?|Jak to wyglądało z boiska?|Czego dziś zabrakło rywalom?|Kiedy poczuł{aZ} {panM}, że to wygracie?|Co powiedział trener w szatni?]", "[Nota {nota}|Dobry występ, {nota} w naszych notach|{minuty} minut i nota {nota}]. [Zadowolon<a:y|a>?|Najlepszy mecz w sezonie?|Jak się {panM} czuje po takim meczu?|To był {panC} dzień?]"],
  rep_pyt_R: ["[Remis {wynik} z {rywalN}|{wynik} — po punkcie|Podział punktów, {wynik}|Remis po meczu z {rywalN}]. [Bardziej szkoda czy dobrze?|Niedosyt?|Sprawiedliwy wynik?|Czego zabrakło do wygranej?|Ten punkt coś daje?]", "[{minuty} minut na boisku|Rozegrał{aZ} {panM} {minuty} minut|Nota {nota} po remisie] — [jak {panM} ocenia swój występ?|co było najtrudniejsze?|czego zabrakło z przodu?|jak grało się przeciwko {rywalC}?]"],
  rep_pyt_P: ["[Porażka {wynik} z {rywalN}|{wynik} — bolesna porażka|Przegrana {wynik}|Zero punktów po meczu z {rywalN}]. [Co poszło nie tak?|Gdzie przegraliście ten mecz?|Jak to wytłumaczyć kibicom?|Co trener powie w szatni?|Czego zabrakło?]", "[Trudny dzień|Ciężkie popołudnie|Smutna szatnia|Gorzki wieczór]? [Co dalej?|Jak się podnieść?|Jak wyjść z tego dołka?|Co musicie poprawić?]"],
  odp_W: ["[Wygrała drużyna|Wygrał zespół|To zwycięstwo całej drużyny], [nie ja|nie jeden zawodnik|każdy dołożył cegiełkę|od bramkarza po napastników]. [{golOdp}|Każdy dziś zostawił zdrowie na boisku.|Od pierwszej minuty byliśmy agresywni.|Zrealizowaliśmy plan trenera.|Wytrzymaliśmy końcówkę.] #odpZamkn#", "[Jest radość|Cieszę się|Szczęśliw<m:y|a> jestem|Uśmiech od ucha do ucha]{golWtr}. [Ale jutro już myślimy o kolejnym meczu|Trener nam przypomni, co było źle|Dużo pracy jeszcze przed nami|Nie odlatujemy, gramy dalej]. #odpZamkn#"],
  odp_R: ["[Mieszane uczucia|Trochę szkoda|Punkt to punkt|Niedosyt jest]. [{golOdp}|Mieliśmy swoje sytuacje.|Rywal postawił trudne warunki.|Zabrakło ostatniego podania.|Szanujemy {rywalB}, ale chcieliśmy więcej.] #odpZamkn#", "[Szanujemy ten punkt|Biorę ten remis|Nie ma co narzekać|Remis nikogo nie zadowala], [ale stać nas na więcej|choć czuję niedosyt|bo {rywal} to wymagający zespół|tylko trzeba go potwierdzić w następnym meczu]. [Głowy do góry.|Jedziemy dalej.|Wyciągniemy wnioski.|] #odpZamkn#"],
  odp_P: ["[Boli|Szkoda|Nie ma co ukrywać — boli|Ciężko coś mądrego powiedzieć]. [Musimy to przeanalizować|Musimy spojrzeć w lustro|Trzeba to wziąć na klatę|Przegraliśmy zasłużenie]. [{golOdp}|Popełniliśmy proste błędy.|Za łatwo traciliśmy piłkę.|Rywal był dziś szybszy.] #odpZamkn#", "[Przegraliśmy razem|Nie szukam wymówek|Nie będę zwalał{aZ} winy na sędziego|Wstyd mi przed kibicami]. [Wrócimy silniejsi|W następnym meczu pokażemy charakter|Kibice zasługują na więcej|Odpowiemy na boisku]. #odpZamkn#"],
  odpZamkn: ["", "[Dzięki|Dziękuję][.|, do zobaczenia.]", "[Pozdrawiam kibiców|Dzięki kibicom za doping][ — byli z nami do końca|!].", "[Muszę lecieć do szatni|Trener czeka], [przepraszam|dzięki]."],
  // ——— wywiad dla mediów (dłuższy) ———
  med_otw: ["[Dzień dobry|Witam|Dobry wieczór], [dziękuję, że znalazł{aZ} {panM} chwilę|dziękuję za rozmowę|zaczynamy|{redakcja} dziękuje za czas]. [Ostatni mecz z {rywalN} — {wynik}.|Po meczu z {rywalN} ({wynik}) wszyscy pytają o jedno.|{wynik} z {rywalN} — kibice wciąż o tym mówią.]"],
  med_pyt: ["[Jak ocenia {panM} swój występ?|Nota {nota} — sprawiedliwa?|Co czuł{aZ} {panM} w ostatnich minutach?|Jaka jest {panD} rola w zespole?|Trener na {panB} stawia — czuje {panM} zaufanie?|Co było kluczem do tego występu?|Skąd taka forma?]"],
  med_odp: ["[Staram się każdego dnia|Robię swoje|Pracuję na treningach|Słucham trenera] [i to procentuje|a reszta przychodzi sama|i cieszę się z każdej minuty|i to daje efekty]. [{golOdp}|Najważniejsza jest drużyna.|Indywidualne noty zostawiam wam.|Dużo zawdzięczam kolegom z szatni.]", "[Szczerze?|Powiem uczciwie:|Bez owijania:|Krótko:] [to był {ocenaSlowna} występ|to był {ocenaSlowna} mecz w moim wykonaniu|<m:zagrałem|zagrałam> {ocenaSlowna} mecz]. [Wiem, nad czym pracować|Trener wie, czego ode mnie chce|Mam jeszcze rezerwy|Stać mnie na więcej]."],
  med_pyt2: ["[A cele na sezon?|Gdzie się {panM} widzi za rok?|Myśli {panM} o wyższej lidze?|Czego życzyć przed kolejnym meczem?|Co {panM} robi po meczu, żeby odpocząć?|Kto w szatni najbardziej {panB} wspiera?] [{rywalPyt}|Słyszeliśmy o zainteresowaniu innych klubów.|Kibice już śpiewają {panD} nazwisko.|]"],
  med_odp2: ["[Krok po kroku|Mecz po meczu|Nie wybiegam daleko|Spokojnie]. [Teraz liczy się następny mecz|Najpierw następny mecz|Chcę grać regularnie|Najpierw muszę wywalczyć miejsce w składzie] — [reszta to plotki|resztą zajmuje się mój agent|o przyszłości porozmawiamy w czerwcu|nie czytam gazet].", "[Marzenia są po to, żeby je mieć|Każdy chce grać wyżej|Myślę o tym, co tu i teraz], [ale {klub} to mój klub|ale teraz myślę o {klubMs}|ale najpierw muszę strzelać tutaj|ale nie rozpraszam się]. [Dziękuję|Pozdrawiam {miastoKibice}|Do zobaczenia na stadionie]."],
  // ——— sztab / fizjo ———
  fiz_otw: ["[Siadaj|Kładź się na stół|Chodź tu|Wskakuj na leżankę], [zobaczymy te nogi|sprawdzimy, co boli|zrobimy porządek z łydkami|pomacamy mięśnie]. [Kondycja {kondycja}%|Po {minuty} minutach|Po takim meczu|Z takim obciążeniem] [to normalne, że ciągnie|musi boleć|organizm się upomina|trzeba się zregenerować]."],
  fiz_odp: ["[Trochę ciągnie #czesc#|Czuję #czesc#|#czesc# ciężka jak z ołowiu|Coś mnie kłuje — #czesc#], [ale da się żyć|nic poważnego|nie panikuję|po rozbiegu przeszło].", "[Jest okej|Dobrze się czuję|Zmęczon<m:y|a>, ale cał<m:y|a>|Bywało gorzej], [tylko #czesc# daje znać|może trochę #czesc#|chcę być gotow<m:y|a> na weekend|nogi pamiętają ten mecz]."],
  fiz_rada: ["[Lód na dwadzieścia minut|Rolowanie i rozciąganie|Krioterapia jutro rano|Masaż i kompresja], [potem #regeneracja#|a wieczorem #regeneracja#|do tego #regeneracja#]. [Jutro lekki rozruch|Jutro tylko basen|Jutro odnowa, bez piłki|Jutro rower i rozciąganie]."],
  fiz_zamkn: ["[Dzięki|Jasne|Zrobi się|Okej|Przyjąłem], [{fizjoImieW}|<a:szefie|szefowo>]. [Będę rano|Przyjdę przed treningiem|Do jutra|Lód już czeka|Basen o dziesiątej]."],
  czesc: ["łydka", "dwójka", "pachwina", "kolano", "plecy", "czwórka", "kostka"],
  regeneracja: ["dużo wody i sen", "porządna kolacja i osiem godzin snu", "magnez i sen", "spacer i rozciąganie", "zimny prysznic i wcześnie spać"],
};

const KSYWY = ["Mały", "Młody", "Szefie", "Bracie", "Byku", "Mistrzu", "Kolego"];
function sloty(s: StanGry, f: FaktyMeczu, r: () => number): Record<string, WartoscSlotu> {
  const pl = plecOsoby(f.z.imie);
  const wynik = `${f.moje}:${f.ich}`;
  const min = Math.max(0, Math.round(f.min));
  return {
    imieW: imieP(f.z.imie, "W", pl), imieM: f.z.imie, nazwiskoM: f.z.nazwisko, nazwiskoW: nazwiskoP(f.z.nazwisko, "W", pl) ?? f.z.nazwisko,
    ksywa: wez(r, KSYWY), wynik, rywal: f.rywal, rywalN: klubP(f.rywal, f.rywalMiasto, "N") , rywalBr: () => wez(r, ["ich bramkarz", "bramkarz rywali", "bramkarz"]),
    minDoKonca: min >= 90 ? "ostatnie sekundy" : `${Math.max(1, 90 - min)} minut`, kondycja: f.kondycja != null ? Math.round(f.kondycja) : null,
    nota: f.nota != null ? PL1(f.nota) : null, minuty: f.minuty ?? null, stronaObr: wez(r, ["boczny", "stoper", "defensywny pomocnik"]),
    pozycjaTxt: ({ NAP: "szpicy", POM: "środku", OBR: "obronie", BR: "bramce" } as Record<string, string>)[f.z.poz] ?? "swojej pozycji",
    aZ: pl === "K" ? "a" : "",
    panM: pl === "K" ? "pani" : "pan", panD: pl === "K" ? "pani" : "pana", panB: pl === "K" ? "panią" : "pana", panC: pl === "K" ? "pani" : "pana",
    rywalB: klubP(f.rywal, f.rywalMiasto, "B"), rywalC: klubP(f.rywal, f.rywalMiasto, "C"), rywalPyt: () => wez(r, ["", `${f.rywal} długo będzie pamiętał ten mecz.`, `Trener chwalił ${pl === "K" ? "panią" : "pana"} na konferencji.`]),
    golWtr: f.gole ? (f.gole === 1 ? ", zwłaszcza z gola" : `, ${f.gole} ${odmL(f.gole, "gol", "gole", "goli")} to nie jest codzienność`) : f.asysty ? ", asysta cieszy jak gol" : "",
    golOdp: f.gole ? (f.gole > 1 ? `${f.gole} ${odmL(f.gole, "gol", "gole", "goli")}? Koledzy wystawili mi piłki, ja tylko ${pl === "K" ? "dołożyłam" : "dołożyłem"} nogę.` : "Gol? Najważniejsze, że pomógł drużynie.") : f.asysty ? "Asysta cieszy, ale liczy się zespół." : null,
    ocenaSlowna: f.nota == null ? null : f.nota >= 8 ? "naprawdę dobry" : f.nota >= 7 ? "solidny" : f.nota >= 6 ? "przyzwoity" : "słabszy",
    klub: s.kluby[s.mojKlub]?.nazwa ?? null, klubMs: klubP(s.kluby[s.mojKlub]?.nazwa ?? "", s.kluby[s.mojKlub]?.miasto, "Ms"),
    miastoKibice: () => wez(r, ["naszych kibiców", "wszystkich kibiców", "kibiców na trybunach"]),
    nastepny: "następny mecz",
  };
}
const gen = (s: StanGry, f: FaktyMeczu, ziarno: string, p: number, o: { pm?: "M" | "K"; pa?: "M" | "K"; extra?: Record<string, WartoscSlotu> } = {}) => {
  const r = losZ(`meczZaw|${ziarno}|${p}`);
  return new Generator({ r, gram: G, sloty: { ...sloty(s, f, r), ...(o.extra ?? {}) }, plecMowiacego: o.pm ?? "M", plecAdresata: o.pa ?? plecOsoby(f.z.imie), pamiec: new PamiecFraz(80) });
};
const baza = (s: StanGry, f: FaktyMeczu) => f.ziarno ?? `${f.z.id}|${s.sezon}|${s.licznikDni ?? 0}|${f.rywal}`;

/** Podpowiedź trenera z ławki do zawodnika (mówi trener drużyny: AI w karierze zawodnika, gracz-menedżer u menedżera). */
export function podpowiedzTrenera(s: StanGry, f: FaktyMeczu, syt: SytuacjaLawki): { kto: string; tekst: string } {
  const kto = f.trener ?? s.trener ?? "Trener";
  const pm = f.trener ? plecOsoby(f.trener) : plecTrenera(s);
  const zr = `lawka|${syt}|${baza(s, f)}|${f.min}|${f.moje}:${f.ich}`;
  const w = tekstRozmowy(s, "meczZawodnika", zr, (p) => { const g = gen(s, f, zr, p, { pm }); return popraw(`${g.symbol("zwrotL") ?? ""}! ${g.symbol(`lawka_${syt}`) ?? ""}`); }, { max: 12 });
  return { kto, tekst: w.tekst };
}
/** Okrzyk kolegi z boiska po akcji zawodnika. */
export function okrzykKolegi(s: StanGry, f: FaktyMeczu, syt: SytuacjaKolegi): { kto: string; tekst: string } {
  const k = f.kolega ?? { imie: "Kolega", nazwisko: "" };
  const kto = `${k.imie} ${k.nazwisko}`.trim();
  const zr = `kolega|${syt}|${baza(s, f)}|${f.min}|${kto}`;
  const w = tekstRozmowy(s, "meczZawodnika", zr, (p) => { const g = gen(s, f, zr, p, { pm: plecOsoby(k.imie) }); return popraw(`${g.symbol("zwrotK") ?? ""}! ${g.symbol(`kol_${syt}`) ?? ""}`); }, { max: 8 });
  return { kto, tekst: w.tekst };
}
const REPORTERZY = [["Magdalena", "Kamińska", "K"], ["Tomasz", "Wilczek", "M"], ["Joanna", "Sowa", "K"], ["Paweł", "Różański", "M"], ["Katarzyna", "Lis", "K"], ["Michał", "Bednarz", "M"]] as const;
const REDAKCJE = ["Radio Sport", "lokalny portal", "Gazeta Regionalna", "kanał klubowy", "tygodnik „Futbolówka”", "telewizja regionalna"];

export interface LiniaWywiadu { kto: "reporter" | "zawodnik" | "fizjo"; mowca: string; tekst: string }
/** Każda kwestia rozmowy osobno przez strażnika zapisu (rejestr): kolejne warianty generatora, a gdy wszystkie już padły — rama kontekstu. */
function kwestia(s: StanGry, sys: "meczZawodnika" | "media" | "sztab", zr: string, gen: (p: number) => string): string {
  return tekstRozmowy(s, sys, zr, (p) => popraw(gen(p)), { max: 16, rama: "po" }).tekst;
}
/** Krótki wywiad pomeczowy przy linii (flash). Rezultat z perspektywy zawodnika: W / R / P. */
export function wywiadPomeczowy(s: StanGry, f: FaktyMeczu, rez: "W" | "R" | "P"): LiniaWywiadu[] {
  const zr = `flash|${baza(s, f)}|${f.moje}:${f.ich}`;
  const r = losZ(zr); const rp = REPORTERZY[Math.floor(r() * REPORTERZY.length)];
  const pl = plecOsoby(f.z.imie);
  return [
    { kto: "reporter", mowca: `${rp[0]} ${rp[1]}`, tekst: kwestia(s, "meczZawodnika", zr + "|r", (p) => { const g = gen(s, f, zr, p, { pm: rp[2], pa: pl }); return `${g.symbol("rep_zwrot") ?? ""} ${g.symbol(`rep_pyt_${rez}`) ?? ""}`; }) },
    { kto: "zawodnik", mowca: `${f.z.imie} ${f.z.nazwisko}`, tekst: kwestia(s, "meczZawodnika", zr + "|z", (p) => gen(s, f, zr + "|z", p, { pm: pl, pa: rp[2] }).symbol(`odp_${rez}`) ?? "") },
  ];
}
/** Wywiad zawodnika dla mediów (dłuższy) — system „media” (wspólny z konferencjami menedżera). */
export function wywiadDlaMediow(s: StanGry, f: FaktyMeczu): LiniaWywiadu[] {
  const zr = `media|${baza(s, f)}`;
  const r = losZ(zr); const rp = REPORTERZY[Math.floor(r() * REPORTERZY.length)], red = REDAKCJE[Math.floor(r() * REDAKCJE.length)];
  const pl = plecOsoby(f.z.imie);
  const ex = { redakcja: red };
  const dz = `${rp[0]} ${rp[1]} (${red})`, ja = `${f.z.imie} ${f.z.nazwisko}`;
  const R = (n: string, sym: string) => kwestia(s, "media", `${zr}|${n}`, (p) => gen(s, f, `${zr}|${n}`, p, { pm: rp[2], pa: pl, extra: ex }).symbol(sym) ?? "");
  const Z = (n: string, sym: string) => kwestia(s, "media", `${zr}|${n}`, (p) => gen(s, f, `${zr}|${n}`, p, { pm: pl, pa: rp[2], extra: ex }).symbol(sym) ?? "");
  return [
    { kto: "reporter", mowca: dz, tekst: kwestia(s, "media", `${zr}|p1`, (p) => { const g = gen(s, f, `${zr}|p1`, p, { pm: rp[2], pa: pl, extra: ex }); return `${g.symbol("med_otw") ?? ""} ${g.symbol("med_pyt") ?? ""}`; }) },
    { kto: "zawodnik", mowca: ja, tekst: Z("o1", "med_odp") },
    { kto: "reporter", mowca: dz, tekst: R("p2", "med_pyt2") },
    { kto: "zawodnik", mowca: ja, tekst: Z("o2", "med_odp2") },
  ];
}
/** Rozmowa z fizjoterapeutą / sztabem po meczu (z punktu widzenia zawodnika) — system „sztab”. */
export function rozmowaZFizjo(s: StanGry, f: FaktyMeczu): LiniaWywiadu[] {
  const zr = `fizjo|${baza(s, f)}`;
  const p0 = s.kluby[s.mojKlub]?.sztab?.fizjo;
  const fizjo = p0 ? `${p0.imie} ${p0.nazwisko}` : "Kierownik drużyny";
  const pf = p0 ? plecOsoby(p0.imie) : "M", pl = plecOsoby(f.z.imie);
  const ex: Record<string, WartoscSlotu> = { fizjoImieW: p0 ? imieP(p0.imie, "W", pf) : "kierowniku" };
  const F = (n: string, sym: string) => kwestia(s, "sztab", `${zr}|${n}`, (p) => gen(s, f, `${zr}|${n}`, p, { pm: pf, pa: pl, extra: ex }).symbol(sym) ?? "");
  const Z = (n: string, sym: string) => kwestia(s, "sztab", `${zr}|${n}`, (p) => gen(s, f, `${zr}|${n}`, p, { pm: pl, pa: pf, extra: ex }).symbol(sym) ?? "");
  const ja = `${f.z.imie} ${f.z.nazwisko}`;
  return [
    { kto: "fizjo", mowca: fizjo, tekst: F("f1", "fiz_otw") },
    { kto: "zawodnik", mowca: ja, tekst: Z("z1", "fiz_odp") },
    { kto: "fizjo", mowca: fizjo, tekst: F("f2", "fiz_rada") },
    { kto: "zawodnik", mowca: ja, tekst: Z("z2", "fiz_zamkn") },
  ];
}
