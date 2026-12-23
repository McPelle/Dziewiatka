// Futsal i piłka plażowa — teksty (system rozmów „halaPlaza”, gramatyka + strażnik unikalności zapisu).
import type { StanGry } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "../generatorRozmow/gramatyka";
import { losZ } from "../generatorRozmow/los";
import { tekstRozmowy } from "../generatorRozmow/rejestr";

const G: Gramatyka = {
  oferta_futsal: [
    "[Dzwoni trener drużyny {druzyna}|Po treningu podchodzi kierownik drużyny {druzyna}|Wiadomość od działacza drużyny {druzyna}] — [szukają kogoś z dobrym przyjęciem na halę|potrzebują zawodnika na sezon halowy|zapraszają na trening na parkiecie] ({liga}). [Zwrot kosztów: {zwrot} zł za mecz|Płacą tylko za dojazdy: {zwrot} zł za mecz].",
    "[Futsal?|Hala zimą?] {druzyna} ({liga}) [chce {imie} do składu|widziała {imie} w turnieju na orliku|ma wolne miejsce w kadrze] — [„u nas piłka jest częściej przy nodze niż u was przez cały mecz”|„pięciu na pięciu, czterdzieści minut czystej gry”]. Zwrot kosztów: {zwrot} zł za mecz.",
  ],
  oferta_plaza: [
    "[Telefon znad morza|Wiadomość od kapitana drużyny {druzyna}|Zaproszenie na zgrupowanie plażowe] — {druzyna} ({liga}) [szuka zawodnika na lato|zaprasza na piasek|potrzebuje kogoś, kto nie boi się przewrotek]. [Zwrot kosztów: {zwrot} zł za mecz|Nocleg i {zwrot} zł za mecz].",
    "[Lato na piasku?|Plażówka?] {druzyna} ({liga}) [kusi {imie}|chce {imie} na zjazdy] — [„boso, bez spalonych, gol co dwie minuty”|„przewrotka u nas to podstawa”]. {zwrot} zł za mecz.",
  ],
  zgoda_wniosek: ["{imie} [składa w klubie prośbę o zgodę na grę|prosi klub o zgodę] ({dysc}) — [klub ma odpowiedzieć w Extranecie|wniosek trafia do dyrektora sportowego|decyzja należy do klubu macierzystego]."],
  zgoda_tak: ["[Klub wyraża zgodę|Zgoda w Extranecie jest] — {imie} może grać ({dysc}). [„Byle zdrowy wracał na ligę”|„Tylko bez głupich kontuzji”|„Halówka zimą nikomu nie zaszkodziła”] — [słyszy od dyrektora|mówi trener]."],
  zgoda_nie: ["[Klub odmawia zgody|Dyrektor sportowy kręci głową] ({dysc}) — [„{powod}”|powód: {powod}]. {imie} [musi to przełknąć|ma jeszcze szansę w kolejnym sezonie|wraca do treningów z drużyną]."],
  zgoda_cofnieta: ["[Klub cofa zgodę|Zgoda cofnięta w Extranecie] ({dysc}) — za tydzień {imie} traci prawo gry. [„{powod}”|Powód: {powod}]."],
  mecz: [
    "{dysc_m}: {druzyna} — {rywal} {wynik}. {imie}: [{gole_t}|{gole_t}, ocena {ocena}|{minuty} min, {gole_t}].",
    "[Mecz w hali|Kolejka] {liga}: {druzyna} {wynik} z drużyną {rywal} — {imie} [{gole_t}|zagrał {minuty} min ({gole_t})].",
  ],
  mecz_plaza: [
    "[Piasek parzy stopy|Wiatr od morza, słońce w oczy|Trybuna z rusztowań pełna plażowiczów] — {druzyna} {wynik} z drużyną {rywal}. {imie}: {gole_t}[| i jedna przewrotka, o której mówi cała plaża].",
  ],
  kolizja: ["[Termin się gryzie|Kolizja terminów]: [w lidze 11-osobowej|w klubie] mecz — {imie} [opuszcza mecz w drużynie {druzyna}|odpuszcza {dysc}] [z ciężkim sercem|bo klub ma pierwszeństwo]."],
  zmeczenie: ["[Dwa mecze dzień po dniu|Hala wieczorem, liga jutro] — [nogi ciężkie jak worki z piaskiem|trener przygotowania motorycznego patrzy na dane z niepokojem|{imie} czuje każdy mięsień]."],
  uraz: ["[Nieszczęśliwe lądowanie|Zderzenie przy bandzie|Skręt stawu na piasku] — {imie} [schodzi z boiska|kuśtyka do szatni]. [Klub macierzysty nie będzie zachwycony|Lekarz klubowy dostaje telefon w niedzielę wieczorem]."],
  nawyk: ["[Coś się zmieniło|Trener w klubie to zauważa]: {imie} — {nawyk}. [„To z hali?”|„Plażówka zrobiła swoje”|„Takie rzeczy uczą się tylko na małej przestrzeni”]."],
  powolanie: ["[Telefon od selekcjonera|Mail z federacji|Powołanie!] — {imie} [w kadrze: {kadra}|dostaje powołanie: {kadra}]. [Zgrupowanie i mecz z rywalem: {rywal}|Rywal: {rywal}]. [Klub gratuluje|W szatni klubu 11-osobowego niedowierzanie i brawa]."],
  kadra_mecz: ["{kadra} — {rywal} {wynik}. {imie}: [{gole_t}|zagrał {minuty} min, {gole_t}]."],
  koniec: ["[Koniec rozgrywek|Sezon zamknięty]: {druzyna} — {miejsce}. miejsce ({liga}). {imie}: {mecze_t}, {gole_t}[| — i masa nowych sztuczek w nogach]."],
  nagroda: [
    "[Gala na koniec sezonu|Wyróżnienie po sezonie|Podsumowanie rozgrywek] — {imie}: {nagroda} ({liga}, {wart}). [Statuetka trafia na półkę obok medali|Klub macierzysty gratuluje w mediach społecznościowych|W szatni klubu 11-osobowego oklaski].",
    "{nagroda} dla {imie}! [{liga} — {wart}.|{wart} w rozgrywkach: {liga}.] [„Hala nauczyła mnie więcej, niż myślałem” — mówi po odebraniu nagrody|Trener drużyny mówi krótko: „zasłużył”|Lokalna gazeta daje to na pierwszą stronę działu sportowego].",
  ],
  puchar_mecz: [
    "{puchar}, {runda}: {druzyna} — {rywal} {wynik}. [{imie} w składzie|{imie} na parkiecie od pierwszej minuty|{imie} wchodzi z ławki].",
    "[Mecz pucharowy|Puchar!] {runda} — {druzyna} {wynik} z drużyną {rywal}. [W pucharze nie ma jutra|Jeden mecz, wszystko albo nic|Trybuny pełniejsze niż w lidze] — {imie} [gra całą rundę|dokłada swoje].",
  ],
  puchar_odpada: ["[Koniec przygody z pucharem|Puchar się skończył]: {druzyna} odpada ({runda}). {imie}: [„w lidze się odkujemy”|„szkoda, było blisko”|cisza w szatni]."],
  puchar_final: ["[Srebro w pucharze|Finał przegrany, ale medal zostaje]: {druzyna} — {miejsce}. miejsce, {puchar}. {imie} [ma pierwszy medal pucharowy|przeżywa każdą akcję jeszcze raz]."],
  puchar_zdobyty: ["[PUCHAR!|Trofeum jest nasze!] {druzyna} zdobywa: {puchar}. {imie} [unosi puchar nad głową|tańczy z kolegami na środku boiska|dzwoni do domu jeszcze w szatni]."],
  // 2.1.18: mistrzostwa, Superpuchar, baraże, awanse i spadki (finaly.ts)
  awans: ["[AWANS!|Jest awans!|Szampan w szatni!] {druzyna} zagra w następnym sezonie w rozgrywkach: {liga}. {imie} [ma w tym swój udział|nie może przestać się uśmiechać|dostaje od kolegów kubeł wody na głowę]."],
  spadek: ["[Spadek|Gorzki koniec sezonu|Smutny wieczór w szatni]: {druzyna} ({miejsce}. miejsce) spada — w następnym sezonie: {liga}. {imie} [„wrócimy szybciej, niż myślą”|siedzi długo w szatni|wie, że trzeba było zrobić więcej]."],
  baraz: ["[Sezon trwa dalej|Jeszcze nie koniec|Baraże!] — {druzyna} ({miejsce}. miejsce) zagra o {liga}. {imie} [już myśli o dwumeczu|ogląda nagrania rywala|„to są mecze, dla których się gra”]."],
  baraz_przegrany: ["[Baraż przegrany|Zabrakło niewiele]: {druzyna} zostaje w swojej lidze, awans do rozgrywek {liga} odjeżdża. {imie} [„za rok”|patrzy długo w tablicę wyników|długo nie zdejmuje koszulki]."],
  faza_finalowa: ["[Najlepsza ósemka!|Jest awans do finałów!] {druzyna} ({miejsce}. miejsce) gra dalej — {liga}. {imie} [zaciera ręce|„teraz zaczyna się prawdziwe granie”|dostaje od trenera wolne na jeden dzień]."],
  final_mecz: [
    "{rozgrywki}, {etap}: {druzyna} — {rywal} {wynik}. [{imie} w składzie|{imie} gra od pierwszej minuty|{imie} wchodzi z ławki].",
    "[Mecz o stawkę|Wielki mecz] — {etap} ({rozgrywki}): {druzyna} {wynik} z drużyną {rywal}. [Trybuny pełne|Kibice obu drużyn śpiewają od rozgrzewki|Telewizja na miejscu] — {imie} [daje z siebie wszystko|dokłada swoje].",
  ],
  final_wynik: ["[Koniec rozgrywek|Klasyfikacja końcowa]: {druzyna} — {miejsce}. miejsce, {rozgrywki}. {imie} [ma czego żałować|zabiera ze sobą doświadczenie z wielkich meczów|wraca do klubu z podniesioną głową]."],
  final_tytul: ["[TYTUŁ!|Mamy to!|Złoto!] {druzyna} wygrywa: {rozgrywki}. {imie} [unosi trofeum nad głowę|tańczy z kolegami na środku boiska|dzwoni do domu jeszcze w szatni]."],
  // 2.1.18: młodzież w futsalu (MMP)
  mmp_awans: ["{rozgrywki} — {faza}: {druzyna} {miejsce}. w turnieju[ i jedzie dalej| — awans do kolejnej fazy]. {imie} [w składzie od pierwszej minuty|dokłada swoje na parkiecie|zbiera pochwały trenera]."],
  mmp_odpada: ["{rozgrywki} — {faza}: {druzyna} kończy na {miejsce}. miejscu w turnieju[ i odpada| — koniec przygody w tej edycji]. {imie}: [nauka na przyszły sezon|głowa do góry]."],
  mmp_final: ["Turniej finałowy — {rozgrywki}: {druzyna} na {miejsce}. miejscu. {imie} [z medalem na szyi|wraca z cennym doświadczeniem|dumny z drużyny]."],
  mmp_tytul: ["[Złoto!|Mistrzowie Polski!] {druzyna} wygrywa: {rozgrywki}. {imie} [świętuje z kolegami|unosi puchar|nie może uwierzyć w to, co się stało]."],
  // 2.1.19 (sesja 3): rozgrywki w tle — turnieje zimowe, kobiety, europejskie puchary, turnieje reprezentacji
  swiat_mecz: ["{rozgrywki} — {etap}: {druzyna} — {rywal} {wynik}. [{imie} na boisku|{imie} w składzie|{imie} gra od początku][| i wychodzi z boiska zmęczony|, trener chwali po meczu].", "{rozgrywki}, {etap}: {druzyna} {wynik} z drużyną {rywal}. [{imie} w składzie|{imie} dokłada swoje]."],
  swiat_awans: ["{rozgrywki}: {druzyna} [przechodzi dalej|awansuje] po etapie „{etap}”. {imie} [czeka na kolejne losowanie|już myśli o następnym rywalu]."],
  swiat_odpada: ["{rozgrywki}: {druzyna} [kończy udział|odpada] na etapie „{etap}”. {imie}: [„wrócimy silniejsi”|nauka na przyszłość]."],
  swiat_koniec: ["{rozgrywki} zakończone — {druzyna} na {miejsce}. miejscu. {imie} [wraca do domu z doświadczeniem|zapisuje to w pamięci|ma o czym opowiadać w szatni]."],
  swiat_tytul: ["[Złoto!|Puchar jest nasz!|Zwycięstwo!] {druzyna} wygrywa: {rozgrywki}. {imie} [unosi trofeum|świętuje z kolegami|nie kryje łez radości]."],
  kadra_turniej: ["{rozgrywki} — {etap}: Polska — {rywal} {wynik}. {imie} [w kadrze meczowej|na boisku|gra dla reprezentacji]: {gole_t}."],
  // 2.1.19 (H45): prasa i wywiady (redakcje fikcyjne — własne marki gry)
  prasa: ["{media}: „{tytul}” — [{imie} w centrum uwagi|o {imie} mówi się w całym środowisku|krótka rozmowa z {imie} po meczu]. {tresc}", "{media} pisze: „{tytul}”. {tresc} [Komentarze pod tekstem — same pochwały.|W szatni czytają to na głos.]"],
  wywiad_pytanie: ["{media} prosi {imie} o rozmowę: „{pytanie}”"],
  zostan: ["[Telefon od trenera drużyny {druzyna}|Wiadomość od kierownika drużyny {druzyna}] — [chcą {imie} na kolejny sezon|zapraszają {imie} z powrotem] ({liga}, {ruch}). [„Liczymy na ciebie”|„Miejsce w składzie czeka”]."],
  dolacza: ["{imie} [dołącza do drużyny {druzyna}|podpisuje deklarację gry w drużynie {druzyna}] ({liga}) — [pierwszy trening w {miasto}|zbiórka w hali w {miasto}|zgrupowanie w {miasto}]."],
};
function sl(x: Record<string, WartoscSlotu>): Record<string, WartoscSlotu> { return x; }
export function tekstFP(s: StanGry, sym: string, ziarno: string, sloty: Record<string, WartoscSlotu>, o: { zapisz?: boolean } = {}): string {
  const gen = (p: number) => { const g = new Generator({ r: losZ(`halaPlaza|${ziarno}|${p}`), gram: G, sloty: sl(sloty), plecMowiacego: "M", plecAdresata: "M", pamiec: new PamiecFraz(40) }); return popraw(g.rozwin(`#${sym}#`) ?? ""); };
  return tekstRozmowy(s, "halaPlaza", ziarno, gen, { zapisz: o.zapisz }).tekst;
}
export const SYMBOLE_FP = Object.keys(G);
