// Rozmowy kontraktowe i transferowe (łatka 2.0.2) — JEDEN generator wariantów dla obu trybów (kariera menedżera i kariera
// zawodnika): negocjacje kontraktu i transferu, rozmowy z agentem, testy, giełda plotek, spory w Izbie PZPN i prezentacja
// nowego zawodnika. Każda wypowiedź składa się z niezależnych części:
//   scena (gdzie i jak — telefon, gabinet, mail, kawiarnia; pora, dzień),
//   otwarcie (powitanie mówiącego, zgodne z płcią mówiącego i adresata),
//   treść z faktami (kwoty, kluby, lata, rundy, terminy — prawdziwe dane z gry),
//   reakcja (druga strona: zawodnik, agent, klub, sala),
//   zamknięcie (co dalej: termin, podpis, telefon).
// Gotowy tekst przechodzi przez rejestr (rejestr.tekstRozmowy) — strażnik unikalności w zapisie gry: nic się nie powtarza.
// Teksty bez źródeł (bezZrodel) — przepisy objaśnia ekran zasad, nie rozmowa.
import { zlMies } from "../przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { przyNowejGrze } from "../resetModulow";
import type { Klub, StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ, hasz } from "./los";
import { WSPOLNE } from "./wspolne";
import { tekstRozmowy, linieRozmowy, type SystemRozmowy } from "./rejestr";
import { imieP, nazwiskoP, wMiescie, klubP } from "./odmiana";
import { dopKlubu, narzKlubu, zKlubu, bierKlubu, dopOsoby, bierOsoby, narzOsoby, imieINazwisko } from "../odmiana";
import { czTer } from "../audyt2026/rodzaj";
import { zl, odm } from "../losuj";
import { ETYKIETA_POZ } from "../../data/pozycje";

// ——— osoby po drugiej stronie stołu (wymyślone, stałe dla klubu) ———
const IM_M = ["Janusz", "Andrzej", "Krzysztof", "Zbigniew", "Marek", "Ryszard", "Tadeusz", "Grzegorz", "Bogdan", "Wiesław", "Piotr", "Tomasz", "Paweł", "Dariusz", "Jacek", "Rafał"];
const IM_K = ["Anna", "Katarzyna", "Małgorzata", "Agnieszka", "Barbara", "Ewa", "Joanna", "Magdalena", "Monika", "Beata"];
const NAZW = ["Kowalczyk", "Nowicki", "Wróblewski", "Zawadzki", "Pietrzak", "Kaczmarek", "Sikora", "Baran", "Górski", "Wilk", "Mazur", "Krawczyk", "Dudek", "Wieczorek", "Sobczak", "Jabłoński"];
const NAZW_K: Record<string, string> = { Wróblewski: "Wróblewska", Zawadzki: "Zawadzka", Górski: "Górska", Jabłoński: "Jabłońska" };
const h = (t: string) => { let x = 7; for (const c of t) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
export interface Osoba { imie: string; nazwisko: string; plec: "M" | "K" }
/** Prezes klubu (wygenerowany, stały dla klubu) — ten sam w prezentacji, negocjacjach i komunikatach. */
export const prezesKlubu = (k: Pick<Klub, "nazwa">) => `${IM_M[h(k.nazwa) % 10]} ${NAZW[h(k.nazwa + "p") % 10]}`;
/** Dyrektor sportowy / kierownik klubu (stały dla klubu; bywa kobietą). */
export function dyrektorKlubu(k: Pick<Klub, "nazwa">): Osoba {
  const x = h(k.nazwa + "|dyr"); const K = x % 5 === 0;
  const n = NAZW[(x >>> 4) % NAZW.length];
  return { imie: K ? IM_K[(x >>> 8) % IM_K.length] : IM_M[(x >>> 8) % IM_M.length], nazwisko: K ? NAZW_K[n] ?? n : n, plec: K ? "K" : "M" };
}
/** Prawnik / referent Izby ds. Rozwiązywania Sporów Sportowych (wymyślony, stały dla sprawy). */
function referentIzby(klucz: string): Osoba {
  const x = h("izba|" + klucz); const K = x % 2 === 0; const n = NAZW[(x >>> 3) % NAZW.length];
  return { imie: K ? IM_K[(x >>> 7) % IM_K.length] : IM_M[(x >>> 7) % IM_M.length], nazwisko: K ? NAZW_K[n] ?? n : n, plec: K ? "K" : "M" };
}
const plecImienia = (pelne: string): "M" | "K" => { const im = pelne.trim().split(/\s+/)[0] ?? ""; return im.endsWith("a") && !["Kuba", "Barnaba", "Bonawentura", "Kosma", "Jarema"].includes(im) ? "K" : "M"; };

// ——— sceny ———
/** Sceny, w których mówi zawodnik albo jego agent (słucha klub). */
const ZAW_MOWI = new Set<string>(["zadania", "zawodnikAkceptuje", "zawodnikKontra", "zawodnikZrywa", "odrzucam", "zgadzamSie"]);
export type ScenaKontraktu =
  // negocjacje (system „negocjacje”; mówi agent — system „agent”)
  | "ofertaKlubu" | "ofertaPrzedluzenia" | "ofertaWypozyczenia" | "ofertaDlaWolnego" | "zadania" | "klubAkceptuje" | "klubKontra" | "klubZrywa"
  | "klubSprzedaje" | "klubKontraKwota" | "klubOdrzucaKwote"
  | "klubySieDogadaly" | "klubDoplaca" | "klubNiePuszcza" | "odstepne" | "zgodaAmatora" | "odmowaAmatora" | "konkurencja"
  | "zawodnikAkceptuje" | "zawodnikKontra" | "zawodnikZrywa" | "podpis" | "przedluzenie" | "nieprzedluza" | "wygasla" | "odrzucam" | "zgadzamSie"
  | "badaniaUraz" | "czekaNaOkno" | "transferZarejestrowany" | "wypozyczenieStart"
  // agent
  | "agentPodpis" | "agentRozstanie" | "agentWygasl"
  // testy
  | "testZaproszenie" | "testStart" | "testUdany" | "testNieudany" | "testKoniec" | "testOdchodzi" | "testZgodaKlubu" | "testOdmowaKlubu"
  // izba PZPN
  | "izbaWniosek" | "izbaOddalony" | "izbaUwzgledniony" | "izbaRozwiazanie" | "izbaZakaz" | "izbaWniosekZawodnika" | "izbaOdejscie"
  // giełda plotek
  | "plotkaSondaz" | "plotkaOferta" | "plotkaLicytacja" | "plotkaPrzeciek" | "plotkaZagranica" | "plotkaOficjalnie" | "plotkaWyjazd";

const SYSTEM: Record<string, SystemRozmowy> = { agent: "agent", test: "testy", izba: "izbaPzpn", plotka: "gieldaPlotek" };
/** System rejestru dla sceny (rozmowa prowadzona przez agenta zawodnika trafia do systemu „agent”). */
export function systemSceny(sc: ScenaKontraktu, mowiAgent = false): SystemRozmowy {
  const p = Object.keys(SYSTEM).find((x) => sc.startsWith(x));
  if (p) return SYSTEM[p];
  return mowiAgent ? "agent" : "negocjacje";
}

/** Fakty rozmowy — wszystko opcjonalne; brak faktu = warianty, które go potrzebują, odpadają. */
export interface DaneKontraktu {
  z?: Zawodnik;
  klub?: Klub | string;       // klub po drugiej stronie (składający ofertę, nowy klub, klub w sporze)
  stary?: Klub | string;      // obecny / dotychczasowy klub zawodnika
  konkurent?: string;
  kwota?: number; prog?: number; pensja?: number; lata?: number; premia?: number; klauzula?: number; bonusGol?: number; bonusMecz?: number;
  udzial?: number; ods?: number; procPensji?: number; runda?: number; rundyMax?: number; rola?: string; typUmowy?: string; warunki?: string;
  doRoku?: number;            // umowa do 30 czerwca tego roku
  agent?: string; agencja?: string; proc?: number; licencja?: boolean;
  dni?: number; kolejki?: number; powod?: string; kraj?: string; kierunek?: string; wynik?: string; raport?: string; krajD?: string; kluby?: string[]; zrodlo?: string; opisZaw?: string;
  oplata?: number; sygn?: string; prawdziwa?: boolean;
  /** kto słucha: „zawodnik” (kariera zawodnika — gracz) albo „menedzer” (kariera menedżera — gracz); domyślnie wg trybu */
  sluchacz?: "zawodnik" | "menedzer";
  mowiAgent?: boolean;
}

// ——— gramatyka ———
const G: Gramatyka = {
  ...WSPOLNE,
  pora: ["rano", "przed południem", "w południe", "po południu", "wieczorem", "tuż po treningu", "w przerwie między zajęciami", "przed odprawą"],
  papiery: ["[leży|czeka] [teczka z herbem klubu|wydruk umowy|kilka kartek z warunkami|segregator z dokumentami|plik papierów do podpisu]", "[stoją dwie kawy|stygnie kawa|stoi woda i dwie szklanki]"],
  telefon: ["[📞 Telefon|📞 Dzwoni telefon|📱 Najpierw SMS, chwilę później telefon|📞 Nieznany numer, a po drugiej stronie]"],
  // —— scena negocjacji ——
  neg_scena: [
    "#telefon# [{zKlubu}|— {rozmKto}][| — #pora#|, {dzienTyg}].",
    "[🏢 Biuro|🏢 Gabinet|🏢 Sala konferencyjna|☕ Kawiarnia przy stadionie|🚗 Parking pod stadionem|🏟 Loża VIP] {klubD}[ {wMiescie}|], [#pora#|{dzienTyg}, #pora#]. [Na stole #papiery#.|Za oknem [pusty stadion|boisko treningowe|parking i kilka samochodów].|]",
    "[📧 Mail|✉️ Pismo|📨 Wiadomość] [{zKlubu}|z biura {klubD}][ — podpis: {rozm}|]. [Zaraz potem telefon.|Godzinę później dzwoni {rozm}.|Potem krótka rozmowa przez telefon.]",
    "[🎥 Wideorozmowa|💻 Spotkanie online] — [łączy się {rozmKto}|po drugiej stronie {rozmKto}][, w tle herb klubu|, za plecami gablota z pucharami|, za oknem stadion|].",
  ],
  neg_scenaAgent: [
    "#telefon# [od agenta|— {agent}][| ({agencja})][, #pora#|].",
    "[☕ Kawiarnia w centrum|🚗 Samochód agenta pod stadionem|🏢 Biuro agencji|🍽 Obiad w restauracji przy rynku][ {wMiescie}|], [#pora#|{dzienTyg}]. {agent} [rozkłada kartki na stole|przegląda telefon|zamawia drugą kawę|zdejmuje marynarkę].",
    "[📧 Mail od agenta|📨 Wiadomość od agenta|📨 SMS od agenta] — [krótko i rzeczowo|z kilkoma wykrzyknikami|z tabelką w załączniku]. [Potem telefon.|Zaraz dzwoni.|]",
  ],
  neg_scenaZawodnik: [
    "[🏢 Gabinet trenera|🏟 Korytarz przy szatni|☕ Klubowa kawiarnia|🚗 Parking przed bazą treningową], [#pora#|{dzienTyg}]. [{zawImie} siedzi naprzeciwko.|{zawImie} przyszedł z kawą.|{zawImie} wchodzi i zamyka drzwi.]",
    "#telefon# — [{zaw}|dzwoni {zaw}][, #pora#|].",
  ],
  pow_klub: ["[Dzień dobry|Witam|Dobry wieczór|Kłaniam się|Cześć]<a:, panie {adrW}|, pani {adrW}|>.", "[Dzień dobry|Witam serdecznie|Halo, dzień dobry]. [Tu {rozm} z {klubD}.|Mówi {rozm} z {klubD}.|{rozm} z {klubD} — nie przeszkadzam?]", "[Mam chwilę|Dzwonię w konkretnej sprawie|Nie zajmę dużo czasu|Przejdę od razu do rzeczy]."],
  pow_agent: ["[Słuchaj|Słuchaj no|Dobra|Wiesz co|Mamy temat]<a:, {adrW}|, {adrW}|>.", "[Cześć|Hej|Dzień dobry]<a:, {adrW}|, {adrW}|>. [Mam wieści.|Mam konkrety.|Siadaj, bo jest temat.|Krótko, bo zaraz mam drugie spotkanie.]"],
  pow_agentKlub: ["[Dzień dobry|Witam|Kłaniam się]<a:, panie {adrW}|, pani {adrW}|>.", "[Dzwonię w sprawie mojego klienta|Dzwonię w imieniu {zawD}|Krótko, w sprawie {zawD}|Reprezentuję {zawB}, więc przejdę do rzeczy]."],
  pow_zaw: ["[Trenerze|<a:Panie trenerze|Pani trener>|Szefie], [ma <a:pan|pani> chwilę?|można na moment?|dobrze, że <a:pana|panią> łapię.]", "[Dzień dobry|Cześć]. [Przemyślałem sprawę.|Rozmawiałem z rodziną.|Spałem z tym dwie noce.]"],
  // —— zamknięcia ——
  zam_klub: ["[Czekam na odpowiedź|Odezwę się|Proszę to przemyśleć|Dajmy sobie kilka dni|Prześlę papiery mailem][.| do piątku.| do końca tygodnia.| — jutro zadzwonię.]", "[Do usłyszenia|Pozdrawiam|Trzymam kciuki|Do zobaczenia]. [Wierzę, że się dogadamy.|Mam nadzieję na dobre wieści.|]"],
  zam_narr: ["[Rozmowa trwa niecały kwadrans.|Wszystko trwa kilka minut.|Spotkanie kończy się uściskiem dłoni.|Telefon milknie.|Na koniec krótki uścisk dłoni.|Rozmówca się rozłącza.|Ktoś zbiera papiery ze stołu.]", "[Teraz piłka po drugiej stronie.|Reszta to formalności.|Dalej — papiery.|Sprawa idzie swoim torem.]"],
  // —— treść negocjacji ——
  t_ofertaKlubu: [
    "[Chcemy <a:pana|panią> u siebie|Szukamy kogoś takiego jak <a:pan|pani>|Trener naciska, żebyśmy <a:pana|panią> ściągnęli|Obserwujemy <a:pana|panią> od dawna]. [Proponujemy|Na stole jest|Nasza propozycja to] {typUmowy}: {warunki}.",
    "[Konkretnie|Mówiąc wprost|Bez owijania w bawełnę]: {typUmowy}, {pensjaTxt}, {lataTxt}. [Premia za podpis {premia}.|Do tego premia za podpis {premia}.|Za sam podpis {premia}.]",
    "{klub} [składa ofertę|chce zrobić transfer|jest gotowy rozmawiać]. [Dla {staryD} {kwota}.|{staryC} [proponujemy|dajemy] {kwota}.|Kwota dla obecnego klubu: {kwota}.] [A dla <a:pana|pani>: {warunki}.|<a:Panu|Pani> oferujemy {warunki}.]",
  ],
  t_ofertaPrzedluzenia: [
    "[Zarząd chce przedłużyć współpracę|Chcemy <a:pana|panią> zatrzymać|Prezes dał zielone światło na nową umowę|Szkoda by było się rozstawać]. [Proponujemy|Na stole jest] {typUmowy}: {warunki}.",
    "[Umowa się kończy, a my|Patrzymy w przyszłość i] [widzimy <a:pana|panią> w drużynie|chcemy budować zespół wokół <a:pana|pani>|liczymy na <a:pana|panią>]. {typUmowy}, {pensjaTxt}, {lataTxt}.",
  ],
  t_ofertaWypozyczenia: [
    "[Chcemy <a:pana|panią> wypożyczyć|Proponujemy wypożyczenie|Szukamy zawodnika na wypożyczenie i padło na <a:pana|panią>] [do końca sezonu|na rundę, może dłużej]. [U nas będzie <a:pan|pani> grać regularnie.|Minuty są gwarantowane.|Trener widzi <a:pana|panią> w składzie.] [{procPensji}% pensji bierzemy na siebie.|Płacimy {procPensji}% pensji.]",
    "[Wypożyczenie do {klubD}|Sezon w {klubMs}|Runda u nas] — [ogra się <a:pan|pani>|złapie <a:pan|pani> minuty|zagra <a:pan|pani> w meczach o stawkę]. [Przejmujemy {procPensji}% pensji.|{procPensji}% pensji płaci nasz klub.] [{stary} już się zgodził.|Z obecnym klubem rozmawialiśmy.|]",
  ],
  t_ofertaDlaWolnego: [
    "[Wiemy, że jest <a:pan|pani> bez klubu|Słyszeliśmy, że szuka <a:pan|pani> drużyny|Mamy wolne miejsce w kadrze]. [Możemy podpisać od ręki|Rejestracja jest możliwa od razu|Nie trzeba czekać na okno] — {typUmowy}: {warunki}.",
  ],
  t_zadaniaAgent: [
    "[Mój klient|{zawImie}|Zawodnik] [oczekuje|chce|liczy na] {warunki}. [Mniej nie zejdziemy.|To uczciwa propozycja.|Mamy też inne rozmowy.|Na tym możemy się spotkać.]",
    "[Nasze warunki|Konkretnie|Lista życzeń, krótka]: {pensjaTxt}, {lataTxt}[, premia {premia}|][, odstępne {klauzula}|]. [Czekamy na odpowiedź klubu.|Piłka po stronie {klubD}.|Dajemy im dwa dni.]",
  ],
  t_zadania: [
    "[Przeliczyłem to|Siedziałem nad tym wieczorem|Rozmawiałem z rodziną]: {warunki}. [Tyle jestem wart.|Mniej się nie opłaca.|Tak to widzę.]",
    "[Moje warunki|Konkretnie|Powiem wprost]: {pensjaTxt}, {lataTxt}[, premia {premia}|][, odstępne {klauzula}|]. [Czekam na odpowiedź.|Proszę to przemyśleć.|Na tym możemy się spotkać.]",
  ],
  t_klubAkceptuje: [
    "[Prezes się zgodził|Zarząd przyjmuje warunki|Dostałem zgodę]: {warunki}. [Wystarczy <a:pana|pani> podpis.|Teraz tylko <a:pana|pani> zgoda.|Czekamy na potwierdzenie.]",
    "[Nie było łatwo, ale|Po długiej rozmowie z prezesem|Trener przekonał zarząd —] [przyjmujemy|akceptujemy] [<a:pana|pani> żądania|warunki, które <a:pan|pani> postawił<a:|a>] — {pensjaTxt}, {lataTxt}.",
  ],
  t_klubKontra: [
    "[Tyle nie damy|To za dużo jak na nasze możliwości|Budżet ma swoje granice], [ale możemy|za to proponujemy|ale mamy kontrpropozycję]: {warunki}. [To runda {runda} z {rundyMax}.|Runda {runda}/{rundyMax} — więcej rund nie będzie bez końca.|]",
    "[Spotkajmy się w połowie|Proponujemy kompromis|Podnosimy ofertę]: {pensjaTxt}, {lataTxt}[, premia {premia}|]. [Runda {runda} z {rundyMax}.|To nasza {rundaPorz} propozycja.]",
  ],
  t_klubZrywa: [
    "[Przykro mi|Niestety|Muszę to powiedzieć wprost], [ale te żądania są poza naszym zasięgiem|tyle nie zapłacimy|to nie jest kwota na nasz klub]. [Kończymy rozmowy.|Zamykamy temat.|Szukamy innego rozwiązania.]",
    "[Zarząd powiedział „nie”|Prezes uciął temat|Po naradzie decyzja jest jedna]: [za drogo|nie stać nas|to nie nasza półka]. [Powodzenia w dalszej karierze.|Może kiedyś wrócimy do rozmowy.|Szkoda, ale tak to wygląda.]",
  ],
  t_klubSprzedaje: [
    "[Zgoda|Przyjmujemy ofertę|Dogadaliśmy się|Prezes się zgodził] — {kwota} za {zawB}. [Teraz rozmawiajcie z zawodnikiem{agentTxt}.|Możecie siadać do rozmów z zawodnikiem{agentTxt}.|Resztę ustalicie z zawodnikiem{agentTxt}.]",
    "[Długo się wahaliśmy, ale|Nie chcieliśmy go sprzedawać, ale|Za takie pieniądze] [{zawImie} jest wasz|oddajemy {zawB}|nie będziemy blokować]: {kwota}. [Dalej rozmowy z zawodnikiem{agentTxt}.|Kontrakt ustalacie już sami.]",
  ],
  t_klubKontraKwota: [
    "[Za {kwota} go nie oddamy|To za mało jak na takiego zawodnika|Szanujemy ofertę, ale {kwota} to za mało]. [Chcemy {prog}.|Nasza cena: {prog}.|Spotkajmy się przy {prog}.|Za {prog} możemy rozmawiać.]",
  ],
  t_klubOdrzucaKwote: [
    "[Nie sprzedajemy za takie pieniądze|Ta oferta nas nie interesuje|Proszę nie żartować]. [Oczekujemy ok. {prog}.|Poniżej {prog} nie ma rozmowy.|Wróćcie, jak będzie {prog}.]",
  ],
  t_klubySieDogadaly: [
    "[Kluby się dogadały|{stary} i {klub} mają porozumienie|Zgoda {staryD} jest]: [{kwota}|kwota {kwota}][, plus {ods}% od następnego transferu|]. [Jutro badania medyczne.|Teraz już tylko badania.|Lekarz czeka jutro rano.]",
  ],
  t_klubDoplaca: ["{stary} [chce|żąda|liczy na] {prog}. {klub} [dopłaca|dokłada różnicę|zgadza się na tę kwotę] — [transfer jest coraz bliżej|zostają formalności|teraz papiery]."],
  t_klubNiePuszcza: [
    "{stary} [nie puszcza <a:pana|pani>|blokuje transfer|odrzuca naszą ofertę] — [za {kwota} nie ma rozmowy|oczekuje ok. {prog}|chce co najmniej {prog}]. [Można poprosić trenera o zgodę na transfer.|Zostaje rozmowa z trenerem albo prezesem.|Na razie temat zamknięty.]",
  ],
  t_odstepne: ["{klub} [płaci odstępne z kontraktu|wpłaca kwotę odstępnego|uruchamia klauzulę] — {kwota}. [{stary} nie może zablokować transferu.|Tu {staryD} już nikt nie pyta o zdanie.|Klauzula robi swoje.]"],
  t_zgodaAmatora: [
    "{stary} [zgadza się na odejście|nie robi problemów|daje zgodę] — {powod}. [Teraz rozmowy o warunkach.|Można siadać do umowy.|Dalej już tylko kontrakt.]",
  ],
  t_odmowaAmatora: ["[{stary} mówi „nie”|Z {staryN} nie ma zgody|{stary} blokuje zmianę klubu] — {powod}. [Temat zamknięty.|Trzeba poczekać.|Może po sezonie.]"],
  t_konkurencja: [
    "[Mamy konkurencję|Nie jesteśmy sami|Ktoś nas wyprzedza] — {konkurent} [też złożył ofertę|też dzwonił|wszedł do gry]. {stary} [czeka na lepszą propozycję|nie spieszy się|liczy pieniądze]. [Trzeba podbić ofertę albo odpuścić.|Decyzja należy do <a:pana|pani>.|Jeśli chcemy {zawB}, musimy dołożyć.]",
  ],
  t_zawodnikAkceptuje: [
    "[Mamy porozumienie|Zgoda|Dobra|Niech będzie]. [{pensjaTxt}, {lataTxt} — tak może być.|Warunki są uczciwe.|To dobra umowa dla obu stron.]",
    "[Długo się zastanawia|Patrzy jeszcze raz na kartkę|Kiwa głową]: [„Zgoda.”|„Dobrze. Podpisuję.”|„Niech będzie — gramy.”] [Jutro badania.|Teraz formalności.|]",
  ],
  t_zawodnikKontraAgent: [
    "[Za mało|To nie są pieniądze dla takiego zawodnika|Tak nie zamkniemy tematu]. [Oczekujemy {pensjaTxt}.|Nowe oczekiwania: {pensjaTxt}.|Zejdziemy najwyżej do {pensja}.][ Zostało {rundyZost}.| Do końca rozmów {rundyZost}.|]",
  ],
  t_zawodnikKontra: [
    "[Za mało|To mnie nie przekonuje|Liczyłem na więcej]. [Oczekuję {pensjaTxt}.|Zejdę najwyżej do {pensja}.|Za {pensjaTxt} podpiszę.][ Zostało {rundyZost}.|]",
  ],
  t_zawodnikZrywaAgent: [
    "[Kończymy rozmowy|Nie będziemy dalej rozmawiać|Szukamy innego klubu] — [warunki nie do przyjęcia|to nie jest poważna oferta|szkoda czasu obu stron]. [Powodzenia.|Do widzenia.|Telefon jest, gdyby coś się zmieniło.]",
  ],
  t_zawodnikZrywa: [
    "[Nie podpiszę tego|Dziękuję, ale nie|Szukam innego klubu] — [warunki są nie do przyjęcia|to nie jest poważna oferta|nie widzę tu swojej przyszłości]. [Powodzenia.|Do widzenia.|Bez urazy.]",
  ],
  t_podpis: [
    "[Długopis, podpis, uścisk dłoni|Podpis na trzech egzemplarzach|Ostatnia strona, parafka, podpis] — {typUmowy} [do 30 czerwca {doRoku}|na {lataTxt}]. [Premia za podpis {premia}.|Pensja {pensjaTxt}.|]",
    "[Umowa podpisana|Mamy to|Gotowe]: {typUmowy}, {pensjaTxt}[, do 30 czerwca {doRoku}|]. [Gratulacje!|Witamy na dłużej!|Prezes ściska dłoń.]",
  ],
  t_przedluzenie: [
    "{zaw} [przedłuża kontrakt|zostaje w klubie|podpisuje nową umowę] [do 30 czerwca {doRoku}|na kolejne lata] — {pensjaTxt}[, premia {premia}|]. [Szatnia bije brawo.|Kibice w mediach klubu są zadowoleni.|Prezes zaciera ręce.]",
  ],
  t_nieprzedluza: ["[Zarząd nie planuje przedłużenia umowy|Po sezonie nie będzie nowej umowy|Klub idzie w inną stronę]. [Po sezonie będzie <a:pan|pani> wolnym zawodnikiem|Od lata może <a:pan|pani> szukać klubu|Do końca sezonu gramy razem, potem każdy w swoją stronę]."],
  t_wygasla: ["[Oferta {klubD} wygasła|Termin minął — oferta {klubD} nieaktualna|{klub} nie czekał dłużej]. [Bez odpowiedzi nie ma umowy.|Telefon milczy.|Temat zamknięty.]"],
  t_odrzucam: ["[Dziękuję za ofertę, ale|Doceniam propozycję, ale|Nie tym razem —] [zostaję tam, gdzie jestem|to nie jest kierunek dla mnie|szukam czegoś innego]. [Powodzenia.|Do usłyszenia.|Może kiedyś.]"],
  t_odrzucamAgent: ["[Mój klient dziękuje za ofertę, ale|Przekazałem propozycję, ale|Nie tym razem —] [zostajemy tam, gdzie jesteśmy|to nie jest kierunek dla nas|szukamy czegoś innego]. [Powodzenia.|Do usłyszenia.|Może kiedyś.]"],
  t_zgadzamSieAgent: ["[Mój klient się zgadza|Wchodzimy w to|Bierzemy tę ofertę]. [Teraz niech rozmawiają kluby.|Reszta należy do klubów.|Czekamy na zgodę obecnego klubu.]"],
  t_zawodnikAkceptujeAgent: ["[Mamy porozumienie|Zgoda|Dobra|Niech będzie]. [{pensjaTxt}, {lataTxt} — mój klient to przyjmuje.|Warunki są uczciwe, klient podpisze.|To dobra umowa dla obu stron.] [Jutro badania.|Teraz formalności.|]"],
  t_zgadzamSie: [
    "[Zgadzam się|Wchodzę w to|Biorę tę ofertę]. [Teraz niech rozmawiają kluby.|Reszta należy do klubów.|Czekam na zgodę mojego klubu.]",
    "[Dobra|Okej|Niech będzie] — [podpisuję|zgoda na warunki|jestem na tak]. [Jutro podpis.|Czekam na papiery.|Do zobaczenia przy stole.]",
  ],
  t_badaniaUraz: ["[Badania w {klubMs} wykazały problem|Rezonans pokazał uraz|Lekarz {klubD} kręci głową]. [Klub wycofuje się z transferu.|Transfer upada.|{klub} rezygnuje.]"],
  t_czekaNaOkno: ["[Badania w porządku|Wyniki badań dobre], [umowa z {klubD} podpisana|papiery podpisane]. [Rejestracja w najbliższym oknie transferowym.|Przejście po otwarciu okna.|Trzeba tylko poczekać na okno.]"],
  t_transferZarejestrowany: [
    "[Transfer zarejestrowany|Wszystko zatwierdzone|Związek potwierdził rejestrację]: {zaw} [przechodzi|trafia] [{zStarego} |]do {klubD}[ za {kwota}|]. {typUmowy}: {warunki}.",
  ],
  t_wypozyczenieStart: ["[Wypożyczenie zatwierdzone|Papiery podpisane]: {zaw} [gra w {klubMs}|przenosi się do {klubD}] do końca sezonu. [Pensję w {procPensji}% płaci nowy klub.|{procPensji}% pensji przejmuje {klub}.]"],
  // —— reakcje ——
  r_zaw_plus: ["[Brzmi dobrze.|Konkretnie, lubię to.|To mnie interesuje.|Dziękuję, przemyślę to poważnie.|Nie spodziewałem się tego telefonu.] [Odezwę się szybko.|Dajcie mi dzień.|Muszę pogadać z rodziną.|]"],
  r_zaw_minus: ["[Szkoda.|No trudno.|Liczyłem na więcej.|Rozumiem, choć nie ukrywam, że boli.|To nie są dobre wieści.] [Zobaczymy, co dalej.|Gram dalej swoje.|Trzeba iść do przodu.|]"],
  r_zaw_neutr: ["[Rozumiem.|Jasne.|Przyjąłem.|Dobrze wiedzieć.|Okej.] [Czekam na dalsze kroki.|Dajcie znać.|]"],
  r_agent_plus: ["[Mamy to.|Dobra robota po obu stronach.|Tak się robi interesy.|To jest poważna oferta.] [Wysyłam papiery.|Teraz formalności.|Klient zadowolony.]"],
  r_agent_minus: ["[Nie tak się umawialiśmy.|Mój klient zasługuje na więcej.|Szkoda czasu.|To nie jest poważne podejście.] [Mamy inne opcje.|Telefon dzwoni też z innych klubów.|Zobaczymy, kto pierwszy się złamie.]"],
  r_narr_plus: ["[Słychać ulgę.|Uśmiech po drugiej stronie.|Krótki śmiech, uścisk dłoni.|Jest dobra atmosfera.]"],
  r_narr_minus: ["[Zapada cisza.|Ktoś odkłada długopis.|Chwila niezręcznej ciszy.|Słychać tylko szum klimatyzacji.]"],
  // —— agent zawodnika ——
  t_agentPodpis: [
    "[Podpisujemy umowę o reprezentację|Od dziś pracujemy razem|Umowa na stole] — [{proc}% od kontraktu|prowizja {proc}%|moja stawka to {proc}%], [do 30 czerwca {doRoku}|na {lataTxt}]. {licencjaTxt}",
    "[Biorę cię pod skrzydła|Zajmę się twoimi sprawami|Będę cię reprezentował] [do 30 czerwca {doRoku}|przez {lataTxt}]. [Prowizja {proc}%, jak w umowie.|{proc}% i ani złotówki więcej.] {licencjaTxt}",
  ],
  t_agentRozstanie: ["[Rozumiem twoją decyzję|Szkoda, ale to twoje prawo|Każdy idzie w swoją stronę]. [Od dziś negocjujesz sam.|Teraz rozmawiasz z klubami bez pośrednika.|Telefony z klubów trafią prosto do ciebie.]"],
  t_agentWygasl: ["[Nasza umowa wygasła|Minęły dwa lata — umowa się skończyła|Umowa o reprezentację dobiegła końca]. [Bez automatycznego przedłużenia.|Jeśli chcesz dalej razem — podpiszmy nową.|Możesz wybrać innego agenta albo grać bez agenta.]"],
  licencjaZ: ["[Licencja FIFA, wszystko zgodnie z przepisami.|Mam licencję FIFA — możemy rozmawiać z każdym.|Z licencją FIFA otwierają się większe drzwi.]"],
  licencjaBez: ["[Licencji nie mam, ale znam ludzi w okolicy.|Bez licencji — za to znam każdego prezesa w regionie.|Działam lokalnie, bez licencji FIFA.]"],
  // —— testy ——
  test_scena: [
    "[🧪 Boisko treningowe {klubD}|🧪 Baza treningowa {klubD}|🧪 Trening {klubD}][ {wMiescie}|], [#pora#|{dzienTyg}]. [Na trybunach kilka osób ze sztabu.|Przy linii stoi trener z notesem.|Asystent trzyma stoper.|]",
    "#telefon# [{zKlubu}|— {rozmKto}][, #pora#|].",
  ],
  t_testZaproszenie: ["[Zapraszamy na kilkudniowe testy|Chcemy cię zobaczyć na treningach|Trener chce cię obejrzeć z bliska]. [Kilka treningów i sparing.|Trzy, cztery dni u nas.|Przyjedź z korkami i zobaczymy.] [Jeśli się spodobasz — będzie oferta.|Dobry test to kontrakt.|]"],
  t_testStart: ["{zaw} [dołącza na testy|trenuje na testach|jest na testach] [— ocena po kilku zajęciach|przez {dniTxt}|przez ~{kolejkiTxt} treningów i gier|przez kilka kolejek treningów i gier]. [Pierwszy trening za chwilę.|Sztab patrzy uważnie.|Szatnia przygląda się nowemu.]"],
  t_testUdany: ["[Testy udane|Trener jest zadowolony|Pokazałeś, co potrafisz]. [{klub} chce cię w kadrze|Będzie oferta od {klubD}|Klub przygotowuje umowę]. [Gratulacje!|Dobra robota.|Teraz rozmowy o warunkach.]"],
  t_testNieudany: ["[Dziękujemy za testy|Trener docenia zaangażowanie], [ale to jeszcze nie ten poziom|ale na razie nie widzimy miejsca w kadrze|ale konkurencja na tej pozycji jest duża]. [Wróć, jak się rozwiniesz.|Drzwi zostają otwarte.|Powodzenia.]"],
  t_testKoniec: ["[Testy {zawD} dobiegły końca|Koniec testów {zawD}|Ostatni dzień testów {zawD}] — [czas na decyzję: podpisać czy odesłać|trzeba zdecydować|sztab czeka na decyzję]. {raport}"],
  t_testOdchodzi: ["{zaw} [kończy testy bez decyzji|nie czekał dłużej|wyjechał z testów] [i odchodzi wolny|— szuka klubu gdzie indziej|— inny klub może go wziąć]."],
  t_testZgodaKlubu: ["{stary} [zgadza się na testy {zawD}|puszcza {zawB} na testy|daje zgodę] — [ok. 2 kolejki treningów|na dwa tygodnie|na kilka treningów i sparing]. [Dalej jest zawodnikiem {staryD}.|Karta zawodnicza zostaje w {staryMs}.|]"],
  t_testOdmowaKlubu: ["{stary} [nie zgadza się na testy {zawD}|odmawia testów {zawD}|nie puszcza {zawD} na testy]: {powod}"],
  odm_kluczowy: ["„[To podstawowy zawodnik — nie puścimy go w trakcie sezonu|Nie ma mowy, jest nam potrzebny co tydzień|Gra u nas w każdym meczu — nie ma tematu|Trener by nas zabił].”"],
  odm_zwykly: ["„[Jeśli go chcecie — złóżcie ofertę|Nie testujemy naszych zawodników w innych klubach|Może latem, teraz nie|Najpierw rozmowa o pieniądzach, potem testy|U nas się nie wypożycza na próbę].”"],
  // —— Izba ds. Rozwiązywania Sporów Sportowych PZPN ——
  izba_scena: [
    "[⚖️ Pismo z Izby ds. Rozwiązywania Sporów Sportowych PZPN|⚖️ Izba PZPN, {sygn}|⚖️ Biuro Izby PZPN w Warszawie|⚖️ Posiedzenie Izby PZPN], [{dzienTyg}|#pora#].",
    "[📧 Mail z Izby PZPN|📞 Telefon z biura Izby PZPN|✉️ List polecony z PZPN] — [{sygn}|sprawa {zawD} przeciwko {klubC}|{zaw} — {klub}].",
  ],
  pow_izba: ["[Dzień dobry|Uprzejmie informuję|Szanowni Państwo]<a:, panie {adrW}|, pani {adrW}|>.", "[Tu {rozm}, Izba PZPN.|{rozm} z biura Izby.|Piszę w sprawie {sygn}.]"],
  t_izbaWniosek: ["[Wniosek wpłynął|Przyjęliśmy wniosek|Sprawa jest zarejestrowana]: {powod} [— {zaw} przeciwko {klubC}|wobec {klubD}][, kwota {kwota}|]. [Decyzja za ok. {dniTxt}.|Rozstrzygnięcie w ciągu {dniTxt}.|Termin posiedzenia: za {dniTxt}.][ Opłata od wniosku {oplata}.|]"],
  t_izbaWniosekZawodnika: ["{zaw} [składa wniosek|wystąpił z wnioskiem|skierował sprawę] do Izby PZPN [o zapłatę zaległości|o zaległe pensje][ — ponad 2 miesiące|, kwota {kwota}|]. [Klub dostanie wezwanie do wyjaśnień.|Sprawa trafia na wokandę.|Zarząd dostał kopię pisma.]"],
  t_izbaOddalony: ["[Izba oddaliła wniosek|Wniosek oddalony|Decyzja: oddalenie] ({powod}) — {wynik}. [Opłata przepada.|Opłata od wniosku nie jest zwracana.|Od decyzji przysługuje odwołanie — w praktyce mało kto je składa.]"],
  t_izbaUwzgledniony: ["[Izba uwzględniła wniosek|Wniosek uwzględniony|Decyzja: na korzyść zawodnika] ({powod}) — {wynik}. [Opłata od wniosku zwrócona.|Opłata wraca do wnioskodawcy.|Klub ma zapłacić bez zwłoki.]"],
  t_izbaRozwiazanie: ["[Kontrakt rozwiązany z winy klubu|Izba rozwiązała umowę z winy {klubD}|Decyzja: rozwiązanie kontraktu] — {wynik}. [Jesteś wolnym zawodnikiem — możesz podpisać umowę także poza oknem.|Od dziś możesz szukać klubu, także poza oknem transferowym.]"],
  t_izbaZakaz: ["[Izba PZPN wydała nakaz zapłaty|Decyzja Izby: nakaz zapłaty] zaległości dla {zawD}. [Do czasu spłaty klub ma ZAKAZ TRANSFERÓW|Dopóki dług nie zniknie — ZAKAZ TRANSFERÓW] [— nie można rejestrować nowych zawodników.|i blokadę rejestracji nowych zawodników.]"],
  t_izbaOdejscie: ["{zaw} [rozwiązał kontrakt z winy klubu|odchodzi na mocy decyzji Izby|ma rozwiązaną umowę z winy klubu] — [zaległości za ponad 2 miesiące|klub nie płacił od ponad dwóch miesięcy]. [Odchodzi jako wolny zawodnik.|Może podpisać umowę z każdym klubem, także poza oknem.|W szatni ubyło jedno nazwisko.]"],
  r_izba_klub: ["[Prezes klubu nie odbiera telefonu.|Klub zapowiada „pilne wyjaśnienia”.|W klubie nerwowa atmosfera.|Rzecznik klubu: „Bez komentarza.”]"],
  r_izba_zaw: ["[Pełnomocnik zawodnika kiwa głową.|Zawodnik odbiera pismo bez słowa.|„Chodzi tylko o to, co mi się należy” — mówi zawodnik.|Agent zawodnika: „Tego się spodziewaliśmy.”]"],
  // —— giełda plotek ——
  p_lead: ["", "", "[Gorący temat|Z ostatniej chwili|Słychać na mieście|Na giełdzie transferowej|W kuluarach]: "],
  t_plotkaSondaz: [
    "{klubM} [interesuje się {zawN}|przygląda się {zawC}|obserwuje {zawB}] ({opisZaw}).",
    "Skauci {klubD} [obserwowali|byli na meczu|oglądali] {zawB} — {opisZaw} [jest podobno na liście życzeń|trafił do raportu|znalazł się na krótkiej liście].",
    "{zaw}, {opisZaw}, [na celowniku|na radarze|w notesie] {klubD}.",
    "{klubM} [pyta o|sonduje] {zawB} ({opisZaw}).",
    "W sztabie {klubD} [padło nazwisko|wraca temat]: {zaw} ({opisZaw}).",
  ],
  t_plotkaOferta: [
    "Do {staryD} wpłynęła oferta {klubD} za {zawB} — {kwotaUcho}.",
    "{klubM} [konkretnie|na poważnie|oficjalnie]: oferta za {zawB} ({opisZaw}) — {kwotaUcho}.",
    "Na stole leży oferta {klubD} za {zawB}. [Mowa o kwocie {kwotaRzedu}.|Chodzi o {kwotaUcho}.]",
    "{klubM} [chce|kusi] {zawB} — [{kwotaUcho} dla {staryD}|dla {staryD} {kwotaUcho}][ i dobre warunki dla zawodnika|].",
  ],
  t_plotkaLicytacja: [
    "O {zawB} ({opisZaw}) [biją się|walczą] {ileKlubow}: {listaKlubow}.",
    "Licytacja o {zawB}: {listaKlubow}. [Kto da więcej?|Decyzja należy do klubu i zawodnika.|Agent zaciera ręce.]",
    "{zaw} [rozchwytywany|w cenie|jak gorący towar] — [chętnych jest|zgłosiło się] {ileKlubow}: {listaKlubow}.",
  ],
  t_plotkaPrzeciek: [
    "{zaw} ({opisZaw}) ma „kilka ofert z {krajD}” — twierdzi jego agent[, {agent}|][ ({agencja})|].",
    "Z otoczenia agenta {zawD} słychać o zainteresowaniu z {krajD}. [Konkretów brak.|Nazwy klubu nie podano.|Klub zawodnika wzrusza ramionami.]",
    "{zaw} „może latem zmienić otoczenie” — {opisZaw} [miał być widziany na rozmowach w stolicy|jadł podobno obiad z menedżerem z zagranicy|ma za sobą telefon z {krajD}].",
    "Agent {zawD}: „[Telefon dzwoni|Zainteresowanie jest duże|Mamy kilka opcji]. [Zobaczymy, co będzie najlepsze dla chłopaka|Nic na siłę|Nie spieszymy się].”",
  ],
  t_plotkaZagranica: ["{klub} [pyta o {zawB}|interesuje się {zawN}|przygląda się {zawN}] — [mowa o kwocie: {kwotaUcho}|w tle {kwotaUcho}|podobno {kwotaUcho}].", "Zza granicy: {klub} [sonduje|pyta o] {zawB} ({opisZaw}). [Mowa o kwocie: {kwotaUcho}.|Kwota: {kwotaUcho}.]", "[Telefon z zagranicy|Zainteresowanie z zagranicy]: {klub} [chce|pyta o] {zawB}[ ({opisZaw})|]. [Kwota: {kwotaUcho}.|W tle {kwotaUcho}.]"],
  t_plotkaOficjalnie: [
    "Oficjalnie: {zaw} [nowym zawodnikiem {klubD}|dołącza do {klubD}|podpisał kontrakt z {klubN}][ ({kwota})|].",
    "[Oficjalnie|Klamka zapadła|Komunikat klubu]: {zaw} [przechodzi|trafia] {zStarego} do {klubD}[ za {kwota}|].",
  ],
  t_plotkaOficjalnieWyp: ["Oficjalnie: {zaw} wypożyczony do {klubD}[ {zStarego}|] do końca sezonu.", "[Oficjalnie|Komunikat klubu|Klamka zapadła]: {zaw} [na wypożyczeniu|zagra na wypożyczeniu|spędzi rundę] w {klubMs}."],
  t_plotkaWyjazd: ["{zaw} wyjeżdża {doKraju}. {stary} {zarobi} {kwotaWyj}.", "[Klamka zapadła|Oficjalnie|Komunikat klubu]: {zaw} [przenosi się|przechodzi|wyjeżdża] {doKraju}. [{stary} {zarobi} {kwotaWyj}.|Dla {staryD}: {kwotaWyj}.]", "{zaw} [żegna się z|opuszcza] {staryN}[ — kierunek|, cel:] {doKraju}. [{stary} {zarobi} {kwotaWyj}.|Kwota: {kwotaWyj}.]"],
  p_szczegol: ["[Klub nie komentuje.|Agent zawodnika „niczego nie wyklucza”.|Na razie bez oficjalnej oferty.|Sprawa ma się wyjaśnić do końca okna.|Zawodnik milczy w mediach społecznościowych.|Rzecznik klubu: „Nie komentujemy plotek”.]"],
  p_szczegolPrawda: ["[Skauci byli na ostatnim meczu.|Prezes miał już rozmawiać z agentem.|Klub szuka wzmocnienia na tej pozycji.|Trener podobno osobiście naciska na ten transfer.|Rozmowy mają ruszyć w tym tygodniu.]"],
  p_szczegolFalsz: ["[Na razie to tylko plotka.|Nikt w klubie o tym nie słyszał.|Szczegółów brak.|Brzmi to bardziej jak życzenie niż konkret.|W klubie wzruszają ramionami.]"],
  // —— prezentacja nowego zawodnika ——
  prez_sala: [
    "📸 [Sala konferencyjna|Sala prasowa|Loża] {stadionD}. [Ścianka z herbem, flesze, kamery lokalnej telewizji.|Ścianka sponsorów, kilka kamer i rząd mikrofonów.|Pełna sala dziennikarzy, w pierwszym rzędzie prezes i trener.|Kilkanaście krzeseł, kawa w termosie, flesze.]",
    "📸 [Prezentacja w klubowym budynku|Konferencja na stadionie|Spotkanie z mediami {wMiescie}], [#pora#|{dzienTyg}]. [Ścianka z herbem i kamery.|Kilka redakcji i klubowa telewizja.|Na stole koszulka z numerem.]",
  ],
  prez_intro: [
    "[Szanowni Państwo|Proszę Państwa|Dzień dobry Państwu], [z ogromną radością|z dumą|z przyjemnością] [przedstawiam|witam] nowego zawodnika {klubD}: {zawImie} {zawNazwPrez}!",
    "[Witam wszystkich|Dziękuję, że Państwo przyszli]. [Mamy wzmocnienie|Mamy nowego zawodnika|Kadra jest bogatsza o jedno nazwisko] — {zawImie} {zawNazwPrez}!",
  ],
  prez_rekord: ["[To największy transfer w historii naszego klubu|Takiej kwoty jeszcze nie wydaliśmy|Rekord klubu — i nie żałujemy]. [Pokazujemy, że {miasto} myśli poważnie o przyszłości.|To sygnał dla całej ligi.|Wierzymy, że to się zwróci na boisku.]"],
  prez_wychowanek: ["[Szczególna chwila|Wyjątkowy dzień] — {zawImie} wraca do domu. [Wychowanek, który zna każdy kąt tego stadionu.|Tu stawiał pierwsze kroki.|Ten herb nosił już jako dziecko.]"],
  prez_powrot: ["[Szczególna chwila|Wyjątkowy dzień] — {zawImie} już u nas grał. [Wraca, bo niedokończone sprawy trzeba dokończyć.|Wraca silniejszy.|Wraca, bo — jak sam mówi — tu czuje się jak w domu.]"],
  prez_podpis: ["🖊 {zaw} podpisuje kontrakt przy stoliku — [błyskają flesze|klaszcze sala|prezes podaje rękę].", "🖊 [Podpis przy stoliku|Kontrakt na stole, długopis w dłoni] — {zaw} [podpisuje|składa podpis], [flesze błyskają|ktoś z sali bije brawo]."],
  prez_trener: [
    "[Obserwowaliśmy {zawB} od dawna|Znam {zawB} z kilku meczów|Długo szukaliśmy kogoś takiego]. To zawodnik, który {rolaTxt}. [Czeka go ciężka praca|Musi się wkomponować w drużynę|Dostanie szansę jak każdy], [ale wierzę, że szybko się zaaklimatyzuje|ale jestem spokojny|ale ma charakter].",
    "[Cieszę się z tego transferu|To był mój priorytet|Długo o niego zabiegałem]. {zawImie} {rolaTxt} — [tego nam brakowało|tego szukaliśmy|na to liczę].",
  ],
  prez_tlumacz: ["[Mamy tłumacza {jezykD}|Tłumacz {jezykD} jest już w klubie], a od jutra {zawImie} [zaczyna kurs polskiego|uczy się polskiego|ma lekcje polskiego]."],
  prez_zaw_mlody: ["[Dla takiego chłopaka jak ja to spełnienie marzeń|Nie wierzę, że tu jestem|To dla mnie wielki dzień]. [Dam z siebie wszystko!|Będę walczył o każdą piłkę!|Chcę się tu rozwijać.]"],
  prez_zaw: ["[Cieszę się, że tu jestem|Dziękuję za zaufanie|To dobry dzień dla mnie]. [Chcę pomóc drużynie i walczyć o zwycięstwa.|Przyszedłem, żeby wygrywać.|Zrobię wszystko, żeby kibice byli zadowoleni.]"],
  prez_pyt_skad: ["[Pytanie z sali|Dziennikarz z pierwszego rzędu]: [dlaczego zamienił Pan {pochodziB} na {klubB}?|co przekonało Pana do {klubD}?|czemu akurat {klub}, a nie inna oferta?|co zdecydowało o przejściu {zPochodzi} do {klubD}?]"],
  prez_zaw_skad: ["[Trener przekonał mnie swoim pomysłem na grę|Rozmowa z trenerem była konkretna|Czułem, że tu ktoś na mnie naprawdę liczy]. [Czułem, że to dobry krok.|To był łatwy wybór.|Nie wahałem się długo.]"],
  prez_pyt_numer: ["Dlaczego numer {numer}?", "Dlaczego numer {numer}? [Ma jakieś znaczenie?|Przypadek czy świadomy wybór?|Kibice już o to pytają.|Pytam, bo w klubie ten numer ma historię.]"],
  prez_pyt_derby: ["[Czy wie Pan, czym są dla kibiców „{derby}”?|Wie Pan, co tu znaczą „{derby}”?]", "Kibice pytają: wie Pan, że mecze z rywalem — {rywal} — to tu sprawa honoru?"],
  prez_zaw_derby: ["[Już mi powiedzieli w szatni|Kibice przypomnieli mi o tym w drodze na konferencję|Wiem, o co chodzi]. [Tego meczu się nie przegrywa!|Na ten mecz czekam najbardziej.|Zrobię wszystko, żeby wygrać.]"],
  prez_polski: ["🗣 Na koniec {zawImie} próbuje po polsku: „[Dzień dobry|Cześć]… {klubKrotko}… [dziękuję|kocham]!” — [sala bije brawo|sala się uśmiecha|ktoś gwiżdże z uznaniem]."],
  prez_murawa: ["⚽ Wyjście na murawę: {zawImie} żongluje piłką przed kamerami[, na koniec przewrotka do pustej bramki|, kilka podbić głową|, piłka ani razu nie spada].", "⚽ [Na murawie|Na boisku] {zawImie} [pozuje z piłką|odbija piłkę z prezesem|strzela do pustej bramki] — [fotoreporterzy mają swoje ujęcie|kamery pracują|klubowa telewizja nagrywa]."],
  prez_szalik: ["Delegacja kibiców wręcza szalik: „[Witamy w naszym mieście|Witamy w rodzinie|Witaj w domu]! [Graj dla tego herbu.|Zostaw serce na boisku.|Liczymy na ciebie.]”"],
  prez_herb: ["❤️ {zawImie} całuje herb na koszulce, unosi szalik nad głowę — [zdjęcie, które jutro będzie w każdej gazecie|kibice w mediach społecznościowych szaleją|klubowy fotograf ma ujęcie dnia].", "❤️ [Szalik nad głową, herb przy sercu|Koszulka, szalik i uśmiech] — {zawImie} [pozuje do zdjęć|robi rundę przed kamerami]."],
  prez_selfie: ["🤳 [Selfie z dziećmi z akademii, autografy na piłkach i koszulkach.|Autografy dla juniorów i zdjęcia z kibicami.|Krótka sesja z dziećmi z akademii.]"],
  prez_wiad: [
    "📸 Oficjalnie: {zaw} ({poz}, {wiek} l.) {jak}. [Pozuje przed ścianką w koszulce {klubD}{nrTxt}|Koszulka {klubD}{nrTxt}, ścianka, uśmiech] — [zdjęcia już w klubowych mediach|kibice już komentują|post klubu zbiera polubienia].",
    "📸 [Nowy w kadrze|Witamy|Komunikat klubu]: {zaw} ({poz}, {wiek} l.) {jak}[ i dostaje numer {numer}|]. [Pierwszy trening jutro.|Sesja zdjęciowa już za nim.|Kibice witają go w komentarzach.]",
  ],
};

// ——— sloty ———
const nazwaK = (k?: Klub | string) => (k ? (typeof k === "string" ? k : k.nazwa) : undefined);
const POZ: Record<string, string> = { BR: "bramkarz", OBR: "obrońca", POM: "pomocnik", NAP: "napastnik" };
const DNI = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];
const porz = (n: number) => ["", "pierwsza", "druga", "trzecia", "czwarta", "piąta"][n] ?? `${n}.`;
/** Kwota „na ucho” (jak w prasie). */
export function kwotaUcho(kw: number): string {
  if (kw <= 0) return "bez kwoty odstępnego";
  if (kw < 1000) return "kilkaset złotych";
  if (kw < 10_000) return "kilka tysięcy złotych";
  if (kw < 1_000_000) return `ok. ${Math.max(10, Math.round(kw / 10_000) * 10)} tys. zł`;
  return `ok. ${(Math.round(kw / 100_000) / 10).toLocaleString("pl-PL")} mln zł`;
}
/** „22-letni środkowy obrońca Wisły Kraków” — opis zawodnika do zdania. */
export function opisZawodnikaPrasa(s: StanGry, z: Zawodnik, r: () => number): string {
  const poz = (z.pozS && ETYKIETA_POZ[z.pozS]) ? ETYKIETA_POZ[z.pozS].toLowerCase() : POZ[z.poz];
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const wiek = z.wiek >= 31 && r() < 0.5 ? "doświadczony" : z.wiek <= 20 && r() < 0.5 ? "młody" : `${z.wiek}-letni`;
  return `${wiek} ${poz}${k ? ` ${dopKlubu(k.nazwa)}` : ""}`;
}

function sloty(s: StanGry, d: DaneKontraktu, rozm: Osoba | null, adr: { imie?: string; plec: "M" | "K" }, r: () => number): Record<string, WartoscSlotu> {
  const sl: Record<string, WartoscSlotu> = {};
  const z = d.z;
  const kN = nazwaK(d.klub), stN = nazwaK(d.stary);
  const kObj = typeof d.klub === "object" ? d.klub : kN ? Object.values(s.kluby).find((x) => x.nazwa === kN) : undefined;
  if (kN) {
    sl.klub = kN; sl.klubM = kN; sl.klubD = dopKlubu(kN); sl.klubN = narzKlubu(kN); sl.zKlubu = zKlubu(kN); sl.klubB = bierKlubu(kN);
    sl.klubC = klubP(kN, kObj?.miasto, "C", false);
    sl.klubDoTxt = dopKlubu(kN); sl.klubKrotko = kN.split(" ").slice(-1)[0];
    sl.klubMs = kObj?.miasto ? wMiescie(kObj.miasto)?.replace(/^we? /, "") ?? null : null;
    if (kObj?.miasto) { sl.miasto = kObj.miasto; sl.wMiescie = wMiescie(kObj.miasto); }
    sl.stadionD = kObj?.stadion ? `stadionu ${kObj.stadion}` : kObj?.miasto && wMiescie(kObj.miasto) ? `stadionu ${wMiescie(kObj.miasto)}` : `stadionu ${dopKlubu(kN)}`;
  }
  if (stN) {
    const so = typeof d.stary === "object" ? d.stary : Object.values(s.kluby).find((x) => x.nazwa === stN);
    sl.stary = stN; sl.staryD = dopKlubu(stN); sl.staryN = narzKlubu(stN); sl.zStarego = zKlubu(stN); sl.staryC = klubP(stN, so?.miasto, "C", false);
    sl.staryMs = so?.miasto ? wMiescie(so.miasto)?.replace(/^we? /, "") ?? null : null;
    sl.zarobi = czTer(stN, "zarobi", "zarobią");
  }
  if (z) {
    sl.zaw = imieINazwisko(z); sl.zawImie = z.imie || z.nazwisko; sl.zawNazw = z.nazwisko; sl.zawNazwPrez = z.nazwisko;
    sl.zawD = dopOsoby(z); sl.zawB = bierOsoby(z); sl.zawN = narzOsoby(z);
    { const i = z.imie ? imieP(z.imie, "C") : "", n = nazwiskoP(z.nazwisko, "C"); sl.zawC = i != null && n ? [i, n].filter(Boolean).join(" ") : null; }
    sl.wiek = z.wiek; sl.poz = z.poz; sl.numer = z.numer || null; sl.nrTxt = z.numer ? ` z numerem ${z.numer}` : "";
    sl.opisZaw = d.opisZaw ?? opisZawodnikaPrasa(s, z, r);
  }
  if (adr.imie) sl.adrW = imieP(adr.imie, "W", adr.plec) ?? null;
  if (rozm) { const pelne = `${rozm.imie} ${rozm.nazwisko}`; sl.rozm = pelne; sl.rozmKto = pelne; sl.rozmB = pelne; sl.rozmD = pelne; }
  if (d.konkurent) sl.konkurent = d.konkurent;
  if (d.kwota != null && d.kwota > 0) { sl.kwota = zl(d.kwota); sl.kwotaUcho = kwotaUcho(d.kwota); sl.kwotaRzedu = d.kwota >= 10_000 ? kwotaUcho(d.kwota).replace(/^ok\. /, "rzędu ") : d.kwota >= 1000 ? "kilku tysięcy złotych" : "kilkuset złotych"; }
  else if (d.kwota === 0) { sl.kwotaUcho = "bez kwoty odstępnego"; }
  if (d.prog) sl.prog = zl(d.prog);
  if (d.pensja != null) { const pzK = typeof d.klub === "object" ? d.klub?.poziom : undefined; sl.pensja = d.pensja > 0 ? zlMies(s, d.pensja, pzK) : zl(0); sl.pensjaTxt = d.pensja > 0 ? zlMies(s, d.pensja, pzK) : "status amatora, zwrot kosztów"; } // punkt 43 (#19): umowy miesięczne
  if (d.lata) { sl.lataTxt = odm(d.lata, "sezon", "sezony", "sezonów"); }
  if (d.premia) sl.premia = zl(d.premia);
  if (d.klauzula) sl.klauzula = zl(d.klauzula);
  if (d.ods) sl.ods = d.ods;
  if (d.procPensji != null) sl.procPensji = d.procPensji;
  if (d.runda) { sl.runda = d.runda; sl.rundaPorz = porz(d.runda); }
  if (d.rundyMax) { sl.rundyMax = d.rundyMax; if (d.runda != null && d.rundyMax > d.runda) sl.rundyZost = odm(d.rundyMax - d.runda, "runda", "rundy", "rund"); }
  if (d.typUmowy) sl.typUmowy = d.typUmowy;
  if (d.warunki) sl.warunki = d.warunki;
  if (d.doRoku) sl.doRoku = d.doRoku;
  if (d.agent) sl.agent = d.agent;
  sl.agentTxt = d.agent ? ` i agentem (${d.agent})` : "";
  if (d.agencja) sl.agencja = d.agencja;
  if (d.proc != null) sl.proc = d.proc;
  sl.licencjaTxt = d.licencja === undefined ? "" : d.licencja ? "#licencjaZ#" : "#licencjaBez#";
  if (d.dni != null) sl.dniTxt = odm(d.dni, "dzień", "dni", "dni");
  if (d.kolejki != null) sl.kolejkiTxt = odm(d.kolejki, "kolejkę", "kolejki", "kolejek");
  if (d.powod) sl.powod = d.powod;
  if (d.wynik) sl.wynik = d.wynik;
  if (d.raport != null) sl.raport = d.raport;
  if (d.krajD) sl.krajD = d.krajD;
  if (d.kierunek) sl.doKraju = d.kierunek;
  if (d.kwota != null) sl.kwotaWyj = d.kwota > 0 ? zl(d.kwota) : "niewiele — kończył mu się kontrakt";
  if (d.kluby?.length) {
    sl.ileKlubow = ["", "jeden klub", "dwa kluby", "trzy kluby", "cztery kluby", "pięć klubów"][Math.min(5, d.kluby.length)];
    sl.listaKlubow = d.kluby.length > 1 ? `${d.kluby.slice(0, -1).join(", ")} i ${d.kluby[d.kluby.length - 1]}` : d.kluby[0];
  }
  if (d.oplata) sl.oplata = zl(d.oplata);
  if (d.sygn) sl.sygn = d.sygn;
  sl.dzienTyg = DNI[(s.dzien ?? 0) % 7];
  return sl;
}

/** Pełny tekst sceny (5 części), przepuszczony przez rejestr (unikalny w zapisie gry). */
export function rozmowaKontraktowa(s: StanGry, sc: ScenaKontraktu, d: DaneKontraktu, o: { zapisz?: boolean; ziarno?: string } = {}): string {
  const tryb = d.sluchacz ?? (s.karieraZawodnika && d.z && d.z.id === s.karieraZawodnika.zawodnikId ? "zawodnik" : "menedzer");
  const plecMen = (s.glosTrenera?.plec ?? plecImienia(s.trener || "Jan")) as "M" | "K";
  const adr = tryb === "zawodnik" ? { imie: d.z?.imie, plec: "M" as const } : { imie: (s.trener || "").split(/\s+/)[0] || undefined, plec: plecMen };
  const kNazwa = nazwaK(d.klub);
  const dyr = kNazwa ? dyrektorKlubu({ nazwa: kNazwa }) : null;
  const ziarno = o.ziarno ?? `${sc}|${d.z?.id ?? "-"}|${kNazwa ?? "-"}|${s.sezon}|${s.licznikDni ?? 0}|${d.kwota ?? ""}|${d.runda ?? ""}|${d.pensja ?? ""}`;
  const mowiAgent = !!d.mowiAgent && !!d.agent && (ZAW_MOWI.has(sc) || sc.startsWith("agent"));
  const system = systemSceny(sc, mowiAgent);
  const agentOs: Osoba | null = d.agent ? { imie: d.agent.split(" ")[0], nazwisko: d.agent.split(" ").slice(1).join(" "), plec: plecImienia(d.agent) } : null;
  const izbaOs = sc.startsWith("izba") ? referentIzby(d.sygn ?? ziarno) : null;
  const gen = (p: number): string => {
    const r = losZ(`kontrakt|${ziarno}|${p}`);
    const zawMowi = ZAW_MOWI.has(sc);
    const rozm = izbaOs ?? (sc.startsWith("agent") || mowiAgent ? agentOs : zawMowi ? null : dyr);
    const plecM = rozm?.plec ?? "M";
    const plecA = zawMowi && tryb === "zawodnik" ? dyr?.plec ?? "M" : adr.plec;
    const adrImie = zawMowi && tryb === "zawodnik" ? { imie: dyr?.imie, plec: plecA } : adr;
    const g = new Generator({ r, gram: G, sloty: sloty(s, d, rozm ?? dyr, adrImie, r), plecMowiacego: plecM, plecAdresata: plecA, pamiec: new PamiecFraz(120) });
    return czysc(sklad(g, sc, d, tryb, rozm, dyr).filter(Boolean).join(" "));
  };
  const w = tekstRozmowy(s, system, ziarno, gen, { zapisz: o.zapisz });
  STAT_KONTRAKTOW.n++; if (w.rama) STAT_KONTRAKTOW.rama++; STAT_KONTRAKTOW.proby += w.proby;
  return w.tekst;
}
/** Korekta tekstu z zachowaniem spacji niełamliwych w kwotach („200 000 zł” nie łamie się na wąskim ekranie). */
const czysc = (t: string) => popraw(t.replace(/\u00a0/g, "\ue000")).replace(/\ue000/g, "\u00a0").replace(/(tys|mln)\.(\s)Zł/g, "$1.$2zł");
/** Statystyka generatora (testy): ile tekstów, ile razy potrzebna była rama kontekstowa (wszystkie warianty już padły). */
export const STAT_KONTRAKTOW = { n: 0, rama: 0, proby: 0 };

/** Złożenie sceny z części: scena, otwarcie, treść, reakcja, zamknięcie. */
function sklad(g: Generator, sc: ScenaKontraktu, d: DaneKontraktu, tryb: "zawodnik" | "menedzer", rozm: Osoba | null, dyr: Osoba | null): (string | null)[] {
  const S = (n: string) => g.symbol(n);
  const cyt = (kto: string | null, t0: string | null) => { const t = t0?.trim(); return t ? (kto ? `${kto}: „${t}”` : `„${t}”`) : null; };
  const kto = rozm ? `${rozm.imie} ${rozm.nazwisko}` : null;
  const rolaDyr = (o: Osoba | null) => (o ? (o.plec === "K" ? "dyrektorka sportowa" : "dyrektor sportowy") : "");
  const zawKto = tryb === "zawodnik" ? "Ty" : d.z ? imieINazwisko(d.z) : null;
  const tresc = (n: string) => S(`t_${n}`);
  // giełda plotek — notka prasowa: lead + treść + szczegół
  if (sc.startsWith("plotka")) {
    const t = sc === "plotkaOficjalnie" && d.powod === "wypozyczenie" ? S("t_plotkaOficjalnieWyp") : tresc(sc);
    const szcz = sc === "plotkaOficjalnie" || sc === "plotkaWyjazd" ? null : g.r() < 0.6 ? S(g.r() < 0.5 ? "p_szczegol" : d.prawdziwa === false ? "p_szczegolFalsz" : "p_szczegolPrawda") : null;
    return [sc === "plotkaOficjalnie" || sc === "plotkaWyjazd" ? null : S("p_lead"), t, szcz];
  }
  // prezentacja: wiadomość
  if (sc.startsWith("izba")) {
    const zKlubem = sc === "izbaZakaz" || sc === "izbaWniosekZawodnika" || sc === "izbaOdejscie";
    return [S("izba_scena"), cyt(rozm ? `${kto} (Izba PZPN)` : null, [S("pow_izba"), tresc(sc)].filter(Boolean).join(" ")), g.r() < 0.6 ? S(zKlubem ? "r_izba_klub" : "r_izba_zaw") : null];
  }
  if (sc.startsWith("test")) {
    const mowiKlub = sc === "testZaproszenie" || sc === "testUdany" || sc === "testNieudany";
    if (mowiKlub) return [S("test_scena"), cyt(`${kto}, ${rolaDyr(rozm)} ${d.klub ? dopKlubu(nazwaK(d.klub)!) : ""}`.trim(), tresc(sc)), tryb === "zawodnik" ? cyt("Ty", S(sc === "testNieudany" ? "r_zaw_minus" : "r_zaw_plus")) : null];
    return [g.r() < 0.5 ? S("test_scena") : null, tresc(sc), g.r() < 0.4 ? S("zam_narr") : null];
  }
  if (sc.startsWith("agent")) {
    return [S("neg_scenaAgent"), cyt(`${kto}${d.licencja === false ? " (agent bez licencji)" : " (agent)"}`, [S("pow_agent"), tresc(sc)].filter(Boolean).join(" ")), tryb === "zawodnik" ? cyt("Ty", S(sc === "agentPodpis" ? "r_zaw_plus" : "r_zaw_neutr")) : null];
  }
  // negocjacje
  const NARR = new Set<ScenaKontraktu>(["klubySieDogadaly", "klubDoplaca", "odstepne", "badaniaUraz", "czekaNaOkno", "transferZarejestrowany", "wypozyczenieStart", "przedluzenie", "wygasla", "zgodaAmatora", "odmowaAmatora", "podpis"]);
  const PLUS = new Set<ScenaKontraktu>(["ofertaKlubu", "ofertaPrzedluzenia", "ofertaWypozyczenia", "ofertaDlaWolnego", "klubAkceptuje", "klubySieDogadaly", "klubDoplaca", "odstepne", "zgodaAmatora", "zawodnikAkceptuje", "podpis", "przedluzenie", "czekaNaOkno", "transferZarejestrowany", "wypozyczenieStart", "zgadzamSie"]);
  if (ZAW_MOWI.has(sc)) {
    // mówi zawodnik (albo jego agent); słucha klub
    const agent = d.mowiAgent && d.agent;
    const mowca = tryb === "zawodnik" ? (agent ? `${d.agent} (Twój agent)` : "Ty") : agent ? `${d.agent} (agent)` : zawKto;
    const scena = agent ? S("neg_scenaAgent") : tryb === "menedzer" ? S("neg_scenaZawodnik") : S("neg_scena");
    const pow = agent ? S("pow_agentKlub") : tryb === "menedzer" ? S("pow_zaw") : null;
    const odp = tryb === "zawodnik" && dyr ? cyt(`${dyr.imie} ${dyr.nazwisko}, ${rolaDyr(dyr)}`, S(PLUS.has(sc) ? "krotkaZgoda" : "krotkiChlod")) : S(PLUS.has(sc) ? "r_narr_plus" : "r_narr_minus");
    return [scena, cyt(mowca, [pow, (agent ? S(`t_${sc}Agent`) : null) ?? tresc(sc)].filter(Boolean).join(" ")), g.r() < 0.7 ? odp : null, g.r() < 0.5 ? S("zam_narr") : null];
  }
  if (NARR.has(sc)) {
    const t = tresc(sc);
    const reak = tryb === "zawodnik" ? cyt("Ty", S(PLUS.has(sc) ? "r_zaw_plus" : "r_zaw_minus")) : d.mowiAgent && d.agent ? cyt(`${d.agent} (agent)`, S(PLUS.has(sc) ? "r_agent_plus" : "r_agent_minus")) : S(PLUS.has(sc) ? "r_narr_plus" : "r_narr_minus");
    return [g.r() < 0.55 ? S("neg_scena") : null, t, g.r() < 0.65 ? reak : null, g.r() < 0.4 ? S("zam_narr") : null];
  }
  // mówi klub (dyrektor sportowy) do zawodnika / menedżera
  const reak = tryb === "zawodnik" ? cyt(d.mowiAgent && d.agent ? `${d.agent} (Twój agent)` : "Ty", S(d.mowiAgent && d.agent ? (PLUS.has(sc) ? "r_agent_plus" : "r_agent_minus") : PLUS.has(sc) ? "r_zaw_plus" : sc === "nieprzedluza" || sc === "klubZrywa" || sc === "klubNiePuszcza" ? "r_zaw_minus" : "r_zaw_neutr"))
    : d.mowiAgent && d.agent ? cyt(`${d.agent} (agent)`, S(PLUS.has(sc) ? "r_agent_plus" : "r_agent_minus")) : S(PLUS.has(sc) ? "r_narr_plus" : "r_narr_minus");
  return [S("neg_scena"), cyt(kto ? `${kto}, ${rolaDyr(rozm)}` : null, [S("pow_klub"), tresc(sc), g.r() < 0.6 ? S("zam_klub") : null].filter(Boolean).join(" ")), g.r() < 0.75 ? reak : null, g.r() < 0.3 ? S("zam_narr") : null];
}

// ——— prezentacja: części scenariusza (prezentacja.ts składa kolejność i akcje) ———
export interface CzesciPrezentacji { tekst: (symbol: string) => string; ziarno: string; r: () => number }
/** Generator kwestii prezentacji (deterministyczny dla zawodnika, klubu i dnia). */
export function generatorPrezentacji(s: StanGry, z: Zawodnik, k: Klub, extra: Record<string, WartoscSlotu> = {}): CzesciPrezentacji {
  if (typeof extra.pochodzi === "string") { extra = { ...extra, pochodziB: bierKlubu(extra.pochodzi), zPochodzi: zKlubu(extra.pochodzi) }; }
  const ziarno = `prez|${z.id}|${k.id}|${s.sezon}|${s.licznikDni ?? 0}`;
  const r = losZ(ziarno);
  const sl = { ...sloty(s, { z, klub: k }, null, { plec: "M" }, r), ...extra };
  const g = new Generator({ r, gram: G, sloty: sl, plecMowiacego: "M", plecAdresata: "M", pamiec: new PamiecFraz(120) });
  return { tekst: (n) => popraw(g.symbol(n) ?? ""), ziarno, r };
}
/** Kwestie prezentacji przez rejestr (unikalny pełny scenariusz). */
export function linieKontraktu<T extends { tekst: string }>(s: StanGry, ziarno: string, linie: T[], o: { zapisz?: boolean } = {}): T[] {
  return linieRozmowy(s, "prezentacja", ziarno, linie, o);
}
const cacheWiad = new Map<string, string>();
przyNowejGrze(() => cacheWiad.clear()); // łatka 1.14: pamięć tekstów poprzedniej gry
/** Wiadomość „Oficjalnie” o nowym zawodniku (stała dla zawodnika, klubu i dnia — UI może pytać wiele razy). */
export function wiadomoscPrezentacjiGen(s: StanGry, z: Zawodnik, k: Klub, jak: string): string {
  const klucz = `${hasz(JSON.stringify([s.trener, s.sezon]))}|${z.id}|${k.id}|${s.licznikDni ?? 0}`;
  const c = cacheWiad.get(klucz); if (c) return c;
  const t = tekstRozmowy(s, "prezentacja", `wiad|${klucz}`, (p) => {
    const r = losZ(`prezwiad|${klucz}|${p}`);
    const g = new Generator({ r, gram: G, sloty: { ...sloty(s, { z, klub: k }, null, { plec: "M" }, r), jak, poz: z.poz }, pamiec: new PamiecFraz(40) });
    return popraw(g.symbol("prez_wiad") ?? "");
  }).tekst;
  cacheWiad.set(klucz, t); if (cacheWiad.size > 200) cacheWiad.delete(cacheWiad.keys().next().value as string);
  return t;
}
/** Sygnatura sprawy w izbie (stała dla sprawy). */
export const sygnaturaIzby = (id: string, sezon: number) => `sygn. IRS ${(h(id) % 900) + 100}/${String(sezon % 100).padStart(2, "0")}`;
