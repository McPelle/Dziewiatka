// Hasła opraw — WYMYŚLONE, kompozycyjne (szablon × sloty × pas dolny), bez wulgaryzmów i polityki. Sloty biorą
// tożsamość klubu (krótka nazwa, przydomek, miasto, rok założenia, barwy) i okazję (lata, legenda, rywal).
// Szablon, którego slotu nie da się pewnie wypełnić (np. brak dopełniacza miasta), jest pomijany — bez złych końcówek.
import { BANK_ZACZEPEK } from "./zaczepki";
import { dopKlubu } from "../odmiana";
import type { Klub, StanGry } from "../types";
import type { Los } from "./los";
import { dopMiasta, duza, lat, rzymskie, wg } from "./tekst";
import type { TozsamoscKlubu } from "./tozsamosc";
import type { Okazja, TypOkazji } from "./typy";

export interface Sloty { [k: string]: string | number | undefined | null }

/** Wypełnia szablon; zwraca null, gdy któregoś slotu brak. */
export function wypelnij(szablon: string, sl: Sloty): string | null {
  let brak = false;
  const t = szablon.replace(/\{(\w+)\}/g, (_, k: string) => { const v = sl[k]; if (v == null || v === "") { brak = true; return ""; } return String(v); });
  return brak ? null : t;
}

/** Dopełniacz pełnej nazwy klubu — tylko gdy pewny (odmiana.ts zmieniła nazwę albo nazwa zaczyna się od skrótu). */
export function dopPewny(k: Pick<Klub, "nazwa">): string | null {
  const d = dopKlubu(k.nazwa);
  if (d !== k.nazwa) return d;
  return /^[A-ZŁŚŻ]{2,}\b/.test(k.nazwa) ? k.nazwa : null; // „GKS Tychy”, „KS Wiązownica” — nieodmienne
}

export function slotyKlubu(s: StanGry, k: Klub, tz: TozsamoscKlubu, rywal?: Klub, rtz?: TozsamoscKlubu, ok?: Okazja): Sloty {
  const r = tz.rodzaj;
  return {
    K: tz.K, KD: dopPewny(k), M: tz.miasto, MD: tz.miastoD, P: tz.przydomek, ROK: tz.rok, LAT: tz.wiek && tz.wiek > 0 ? tz.wiek : undefined,
    LATW: tz.wiek && tz.wiek > 0 ? `${tz.wiek} ${lat(tz.wiek)}` : undefined, RZYM: tz.wiek && tz.wiek > 0 && tz.wiek <= 150 && tz.wiek % 10 === 0 ? rzymskie(tz.wiek) : undefined,
    BARWY: tz.barwyNazwa.includes("-") ? tz.barwyNazwa : undefined, BARWYD: tz.barwyNazwa.includes("-") ? duza(tz.barwyNazwa) : undefined,
    TERAZ: s.sezon, SEZON: `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`,
    nasz: wg(r, "nasz", "nasza", "nasze", "nasi"), Nasz: wg(r, "Nasz", "Nasza", "Nasze", "Nasi"), ukochany: wg(r, "ukochany", "ukochana", "ukochane", "ukochani"),
    jedyny: wg(r, "jedyny", "jedyna", "jedyne", "jedyni"), wielki: wg(r, "wielki", "wielka", "wielkie", "wielcy"), gra: wg(r, "gra", "gra", "gra", "grają"),
    R: rtz?.K, RD: rywal ? dopPewny(rywal) : undefined, MR: rywal?.miasto, MRD: rywal ? dopMiasta(rywal.miasto) : undefined,
    LIMIE: ok?.legenda?.imie, LNAZW: ok?.legenda?.nazwisko, NR: ok?.legenda?.numer, LMECZE: ok?.legenda?.mecze, LSEZONY: ok?.legenda?.sezony,
    LIGA: ok?.liga,
  };
}

// ——— banki szablonów ———
const OGOLNE = [
  "{K} — duma {MD}", "Jedno serce, jeden klub — {K}", "Zawsze wierni — {K}", "{K} ponad wszystko", "Gdzie {K}, tam my", "Ta miłość nie zna ligi", "Liga nieważna — ważne barwy",
  "Wierni barwom od {ROK}", "{ROK} — tu zaczęła się nasza historia", "Tu rodzi się wiara", "Kochamy Cię, {K}", "{P} — to brzmi dumnie", "{M} pamięta, {M} śpiewa",
  "Barwy {KD} — barwy naszego życia", "Dla {KD} do ostatniego tchu", "Z ojca na syna — {K}", "Nasz klub, nasze miasto, nasza historia", "Bez względu na pogodę i tabelę",
  "Nie dla sławy — dla barw", "Wszędzie z Tobą, {K}", "Trybuna pamięta każdą minutę", "Stąd jesteśmy, tu zostaniemy", "Jesteśmy głosem {MD}", "Wiara, która nie zna spadków",
  "Naszą siłą jest wierność", "Sercem i gardłem — {K}", "Herb na sercu, {M} w duszy", "{BARWYD} — kolory naszej wiary", "Od {ROK} roku w tych samych barwach",
  "{LATW} wiary i ani dnia przerwy", "{Nasz} {K}, nasza duma", "Jesteśmy, byliśmy, będziemy — {K}", "Trybuna to nasz drugi dom", "Kto raz pokochał, ten zostaje — {K}",
  "Śpiewamy dla Ciebie, {K}", "{M}, {ROK}, {K} — reszta to szczegóły", "Mała ojczyzna, wielka miłość", "Na dobre i na złe — {K}", "Wiara silniejsza niż wynik",
  "Ten herb się nosi z dumą", "Każda kolejka to nasze święto", "Pokolenia trybun — jedna pieśń", "{P} na zawsze", "Ziemia {MD} — serce {KD}", "Tylko {K}, tylko {M}",
];
/** 2.2.0: drugi zapas haseł do każdego obrazu — krótkie, każde o czym innym (jedno hasło = jeden klub, patrz `rdzenHasla`). MODEL. */
const RESZTA = ["Głośniej!", "Kto śpiewa, ten żyje", "Nie musisz rozumieć", "Bez nas to tylko trawa", "Ta trybuna oddycha", "Dwanaście osób na boisku", "Zostaw serce przy linii", "Buty w błocie, głowa w chmurach", "Miejsce stojące, miłość stała", "Bilet na całe życie",
  "Krzyk, który niesie", "Tu się nie siada", "Deszcz nas nie rozpuści", "Zdarte gardła, czyste sumienia", "Wpuśćcie nas na bis", "Jutro będzie głośniej", "Trzy punkty albo zakwasy", "Szalik zamiast krawata", "Serce bije po lewej, my śpiewamy ze środka", "Budzik ustawiony na mecz",
  "Mapa Polski w biletach", "Sto kilometrów po jeden gol", "Zegar stoi, gdy gramy", "Nasz dom ma cztery rogi", "Każdy szczebel ma swoją pieśń", "Bęben zna drogę", "Cisza jest dla biblioteki", "Mecz trwa cały tydzień", "Kolory, których nie spierzesz", "Prognoza: gorąco na trybunie",
  "Pamiętam pierwszy raz", "Tata mnie tu przyprowadził", "Dziadek siedział w tym rzędzie", "Zima nas nie zamrozi", "Pod wiatr też się śpiewa", "Tabela kłamie, trybuna nie", "Niedziela ma sens", "Gol smakuje wspólnie", "Ostatni gasi światło", "Zapnij pasy, gramy u siebie",
  "Kredą po murach, sercem po trawie", "Refren znamy wszyscy", "Wszystkie drogi prowadzą na mecz", "Słychać nas za rogiem", "Nie pytaj o wynik, pytaj o rewanż", "Hałas z miłości", "Sąsiedzi już wiedzą", "Święto bez kalendarza", "Dziewięćdziesiąt minut prawdy", "Wytrwali do doliczonego",
  "Kto wątpi, niech posłucha", "Gramy na cztery ręce", "Do szatni po odwagę", "Atak zaczyna się na trybunie", "Mur, przez który nie przejdziesz", "Cegła po cegle", "Trawa pachnie sobotą", "Czapki spadną po golu", "Nic nas nie rozdzieli przy rożnym", "Pojedziemy na koniec mapy"];
const START = ["Nowy sezon — ta sama miłość", "Znów razem — ruszamy po swoje", "Pierwszy gwizdek, ta sama wiara", "Jedziemy z tym, {K}!", "Wakacje się skończyły — {K} wraca",
  "Czekaliśmy całe lato", "Od zera, z pełnym sercem", "Nowe rozdanie, stare barwy"];
const KONIEC = ["Dziękujemy za ten sezon", "Do zobaczenia latem — {K} zawsze", "Sezon się kończy, miłość nie", "Każdy mecz z Wami był świętem", "Dziękujemy, chłopaki — do sierpnia!",
  "Do zobaczenia w sierpniu"];
const DERBY_MIASTO = ["To nasze miasto, nasze derby", "Derby wygrywa serce", "Dziś liczy się tylko jedno", "Derby to nie mecz — to rozliczenie", "Historia nie wybacza słabości",
  "Na derby tylko zwycięstwo", "Całe miasto patrzy — nie zawiedźcie", "Rok czekania na ten jeden wieczór", "{M} ma jedne prawdziwe barwy", "Dziś śpiewamy za dwa sezony",
  "Derby {MD} — honor nie na sprzedaż", "Pół miasta czeka na ten mecz, całe miasto go zapamięta"];
const DERBY_REGION = ["Region ma jednego króla — {K}", "{M} czy {MR}? Wszyscy wiedzą, kto tu rządzi", "Derby regionu — honor nie na sprzedaż", "Dziś liczy się tylko jedno",
  "Na derby tylko zwycięstwo", "Historia nie wybacza słabości", "Derby wygrywa serce", "Ta ziemia pamięta nasze zwycięstwa", "{M}! Dziś patrzy cała okolica"];
/** Mecz podwyższonego ryzyka (kosa) — bez słowa „derby”. */
const KOSA = ["Mecz o honor", "Dziś nie ma sentymentów — liczy się tylko wynik", "Nasza ziemia, nasze zasady", "Tu się nie przegrywa", "Honor i barwy — reszta się nie liczy",
  "Na ten mecz czekaliśmy cały sezon", "Nie oddamy ani metra", "{M} nie zapomina", "Dziś gramy o coś więcej niż trzy punkty", "Zimna głowa, gorąca trybuna", "Ten mecz ma podwójne nerwy", "Dziś słuchać będzie całe miasto", "Bez uśmiechu, bez litości dla piłki", "Tu się nie negocjuje", "Zaznaczone w kalendarzu na czerwono", "Na waszą ciszę mamy pieśń", "Kto krzyknie ostatni?", "Stare rachunki liczymy w golach",
  "Nasze gardła są lepsze", "Dziś trybuna jest murem", "Ani kroku w tył, ani nuty w dół", "Nie lubimy się i dobrze", "Rywal? Najlepszy powód do śpiewu", "Pokażemy na boisku", "Tak blisko, tak daleko od siebie"];
const DERBY_WYJAZD = ["Dziś {M} gra na wyjeździe, ale śpiewa jak u siebie", "Z {MD} po zwycięstwo", "Daleko od domu, blisko serca", "Wasz stadion, nasz głos"];
/** Hasła sportowej rywalizacji na derbach: neutralne i pozytywne; od 2.4.0 dochodzą żartobliwe zaczepki (zaczepki.ts) — nigdy wulgarne na oprawie. */
const DOCINKI = ["Szacunek dla rywala, serce dla barw", "Derby to święto całego regionu", "Niech dziś wygra futbol — i nasze barwy", "{M} śpiewa od pierwszej minuty",
  "Rywalizacja na boisku, kultura na trybunach", "Derby mają historię — dziś piszemy jej nowy rozdział", "Na derby całym sercem", "Walczcie o każdy metr — my śpiewamy za was",
  "Dziś cały stadion w naszych barwach", "Wielki mecz zasługuje na wielki doping"];
const JUBILEUSZ = ["{LATW} {KD}", "{ROK}–{TERAZ}: {LATW} historii", "{LATW} i ani dnia bez wiary", "Sto lat, {K}!", "Pokolenia przemijają — {K} trwa", "{RZYM} — {LATW} legendy",
  "Od {ROK} roku w tych samych barwach", "Urodziny {KD} — świętuje całe miasto", "{LATW} — a my dopiero się rozkręcamy", "{LATW} na karku, jeden herb w sercu",
  "Wszystkiego najlepszego, {K}!", "{ROK} — {TERAZ}. Ciąg dalszy nastąpi"];
const AWANS = ["Wróciliśmy tam, gdzie nasze miejsce", "Awans to dopiero początek", "Nowa liga, ta sama wiara", "Wyżej i wyżej — {K}", "Dziękujemy za awans — teraz po więcej",
  "Liga wyżej, gardła głośniej", "Szczebel wyżej, serce to samo"];
const MISTRZ = ["Mistrzowie! Ten tytuł jest nasz", "Na tę chwilę czekaliśmy latami", "Mistrz jest jeden — {K}", "Złoty sezon, złote serca"];
const LEGENDA = ["Dziękujemy, {LIMIE} {LNAZW}!", "{LIMIE} {LNAZW} — legenda {KD}", "{LMECZE} meczów w naszych barwach — dziękujemy", "Numer {NR} zostaje w naszych sercach",
  "Legendy nie odchodzą — {LNAZW} na zawsze", "{LSEZONY} sezonów, jedno serce — {LNAZW}", "Twoja koszulka, nasza historia — {LNAZW}", "Dziękujemy za każdy metr murawy, {LIMIE}!",
  "{NR} — numer, który znaczy więcej", "Odchodzisz z boiska, nie z trybun — {LNAZW}"];
const LEGENDA_KAPITAN = ["Kapitanie, dziękujemy!", "Opaska zostaje w sercach — dzięki, Kapitanie {LNAZW}"];
const ZGODA = ["{K} & {R} — zgoda na wieki", "Przyjaźń ponad kilometrami", "Dwa kluby, jedna rodzina", "Bracia z {MRD} — witamy w domu", "Razem od lat — {M} i {MR}",
  "Szaliki pół na pół, serca na całość", "Zgoda nie zna tabeli", "Przyjaciół poznaje się na wyjazdach", "{M} i {MR} — jedna trybuna", "Witajcie, przyjaciele z {MRD}!",
  "Dwa szaliki, jeden węzeł", "Dziś nie ma sektora gości", "Stolik na dwa kluby", "Wasza droga, nasz dom", "Brat bratu poda szalik", "Tu nikt nie jest gościem", "Zgodni w dźwięku i w ciszy", "Dwa bębny, jeden rytm", "Drugi dom ma inne barwy", "Dzielimy chleb i refren", "Kilometry nas nie liczą", "Zgoda buduje trybuny",
  "Znamy się z tylu dróg", "Wspólny młyn, wspólna noc", "Po meczu i tak razem", "Dwie flagi na jednym płocie", "Przyjaźń zapisana w biletach", "Kto z wami, ten z nami", "Dwa herby, jedna ława", "Punkty dzielimy, przyjaźni nie", "Wynik obojętny, uścisk obowiązkowy", "Z wami każdy mecz jest domowy", "Dwie rzeki, jedno morze", "Splecieni jak szaliki"];
const WIELKI = ["Dziś piszemy historię", "Na takie mecze czeka się latami", "Nie boimy się nikogo", "Faworyt? U nas nie ma faworytów", "{M} wita gości — ale punktów nie oddaje",
  "Dawid też miał procę", "Mały klub, wielkie serce", "Pokażcie im, jak gra {M}"];
const PUCHAR = ["Puchar ma swoją magię", "Dziś piszemy historię", "Jeden mecz, jedno marzenie", "Puchar to nasza szansa — {K} nie pęka", "Na takie mecze czeka się latami",
  "Z pucharem w sercu", "Następna runda jest nasza", "Tysiąc drużyn, jeden puchar", "Tu nie ma rewanżu", "Miejsce w gablocie czeka", "Od pierwszej rundy bez zadyszki", "Puchar lubi odważnych", "Droga przez pół Polski", "Jeszcze jeden krok po srebro", "Wielcy też się potykają", "Dziewięćdziesiąt minut do bajki", "Los nas połączył, my rozdzielimy",
  "Niespodzianka? To plan", "Karne też umiemy", "Wieczór na całe życie", "Nie patrzymy w tabelę", "Bez wczoraj i bez jutra", "Kurz z gabloty starty"];
/** OD51: finał pucharu. */
const FINAL_PUCHARU = ["Finał! Reszta poczeka", "Ostatni przystanek: puchar", "Po to tu przyjechaliśmy", "Jedna noc, jeden puchar", "Zabieramy go do domu", "Dziś kończy się droga", "Uszy pucharu czekają na dłonie", "Cały klub na jednej trybunie", "Miasto jest puste, wszyscy są tutaj", "Dziadkowie nam zazdroszczą", "Wrócimy z nim nad ranem", "Tego dnia nie zapomni nikt",
  "Schody po medal", "Nie ma drugiego takiego wieczoru", "Autokary ruszyły o świcie", "Srebro pachnie farbą", "Przyjechali po swoje: {K}", "{M} jest dziś tutaj", "Ostatni mecz, pierwszy raz", "Wpiszcie nas na cokół"];
const PAMIEC = ["[*] Zawsze z nami na trybunie", "Twój głos wciąż tu słychać", "Odszedłeś z trybuny, nie z naszych serc", "[*] Pamiętamy — {K} pamięta", "Twoje miejsce w młynie czeka"];

const BRAK: ReadonlySet<string> = new Set();
const PAS_DOLNY = ["Kibice {KD}", "{M} • {ROK}", "Zawsze wierni", "Wierni do końca", "Wspólnie od pokoleń", "My jesteśmy {K}", "Trybuna {MD}",
  "{BARWYD} serca", "Gdzie {K}, tam my", "Bez względu na wynik", "{P}", "Śpiewa cała trybuna", "Razem silniejsi", "Dla miasta, dla barw", "Ta wiara nie gaśnie",
  "Całe życie w jednych barwach", "Bez przerwy na reklamy", "Stąd do końca świata", "Ten sam bęben, ta sama pieśń", "Zawsze o jeden głos więcej", "W deszczu i w słońcu", "Kto przyszedł, ten śpiewa", "Nikt nie idzie sam", "Od bramy do ostatniego rzędu", "Dom, praca, mecz",
  "Nie na sprzedaż", "Pierwsi na trybunie", "Głos ma sektor", "Dzieci, rodzice, dziadkowie", "Swoje wiemy, swoje śpiewamy", "Tu bije rytm", "Bilet w jedną stronę", "Ręce w górę", "Zawsze na swoim miejscu", "Kolejny rozdział", "Pamiętamy każdą drogę", "Bez biletu nie ma historii", "W środku lata i zimy", "Na dobre i na trudne", "Jeden refren, tysiące gardeł",
  "Do ostatniego autobusu", "Szal na szyi, serce na dłoni", "Wczoraj, dziś, za sto lat", "Stoimy, więc jesteśmy", "Każdy mecz jest nasz", "Nie ma złej pogody", "Zawsze za bramką", "Schodek po schodku", "Taki mamy zwyczaj", "Wracamy tu co tydzień", "Własnym głosem"];

const BANK: Record<TypOkazji, string[]> = {
  derby: [], jubileusz: JUBILEUSZ, awans: AWANS, pozegnanie_legendy: LEGENDA, start_sezonu: START, koniec_sezonu: KONIEC, zgoda: ZGODA, wielki_mecz: WIELKI, puchar: PUCHAR,
  pamiec: PAMIEC, mistrzostwo: MISTRZ, utrzymanie: ["Zostajemy! Walczcie do końca", "Utrzymanie to nasz cel — gramy do ostatniej kolejki"], prezentacja: OGOLNE,
};

/** 2.2.0: hasła składane z historii i miasta klubu — zapas, gdy gotowe się skończą (żadne hasło nie wraca). Trzy człony, każdy poprawny z każdym. */
const POCZ = ["Od {ROK} roku", "Przez {LATW}", "Z ojca na syna", "W deszczu i w słońcu", "Od dziecka", "Na dobre i na złe", "W każdej lidze", "Po ostatni gwizdek", "Dzień po dniu", "Całym sercem", "Jednym głosem", "U siebie i na wyjeździe", "Mimo wszystko", "Kolejka po kolejce", "Ramię w ramię", "Bez wielkich słów", "Pod jednym herbem", "Zimą i latem", "Na każdym stadionie", "Dopóki starczy sił", "Gdy cichnie stadion", "Zawsze razem", "Od pierwszej minuty", "Pokolenie po pokoleniu"];
const RDZEN = ["wierni barwom", "śpiewamy dla {KD}", "z herbem na sercu", "razem z drużyną", "stoimy za Wami", "niesiemy tę samą pieśń", "tworzymy tę historię", "kochamy te barwy", "budujemy tę trybunę", "bronimy honoru {MD}", "nosimy ten herb", "wierzymy w ten klub", "wracamy na trybuny", "pamiętamy o tych przed nami", "zdzieramy gardła", "jedziemy za drużyną", "strzeżemy tej tradycji", "czekamy na gola", "nie odpuszczamy", "gramy razem z Wami", "trzymamy ten płot", "bijemy w bębny", "dodajemy sił", "jesteśmy z Wami"];
const FINAL = [" — dziś i zawsze", " — {M}", " — tak nas wychowano", " — głośniej niż wczoraj", " — do końca", " — za miasto", " — dla tych barw", " — i jeszcze dalej"];
/** Hasło z członów, z których żaden nie padł w tym klubie w tym sezonie; gdy zapas się skończy — null (oprawa jest samym obrazem). */
function zlozone(L: Los, sl: Sloty, uzyte: Set<string>, czlony: Set<string>, obce: Set<string> = new Set()): WybraneHaslo | null { const P = L.tasuj(POCZ).filter((x) => !czlony.has(x)), R = L.tasuj(RDZEN).filter((x) => !czlony.has(x)), F = ["", ...L.tasuj(FINAL).filter((x) => !czlony.has(x))]; for (const a of P) for (const b of R.slice(0, 6)) { const c = L.szansa(0.45) ? F[1] ?? "" : "", t = wypelnij(`${a} ${b}${c}`, sl); if (t && !uzyte.has(t) && !obce.has(rdzenHasla(t, sl))) return { glowne: t, docinka: false, szablon: t, czlony: [a, b, c].filter(Boolean) }; } return null; }

export interface WybraneHaslo { glowne: string; pas?: string; docinka: boolean; szablon: string; /** 2.2.0: człony (szablony) zużyte w sezonie klubu */ czlony?: string[] }

/** 2.2.0: powiedzenie bez nazwy klubu dostaje podpis (klub, miasto, przydomek albo rok), więc to samo płótno nie stanie na dwóch stadionach. */
function podpisane(L: Los, w: string, sl: Sloty): string {
  const p = L.tasuj(["{K}", "{M}", "{P}", "od {ROK} roku"]).map((x) => wypelnij(x, sl)).find((x) => !!x && !w.includes(x) && w.length + x.length <= 54); if (!p) return w; /* długie hasło zostaje bez podpisu — musi się zmieścić na płótnie */
  return /[!?.]$/.test(w) ? `${w} ${duza(p)}!` : / — /.test(w) ? `${w}. ${duza(p)}!` : `${w} — ${p}`;
}
/** Hasła już użyte — z podpisem i bez niego (to samo powiedzenie z innym podpisem też jest powtórką). */
function bezPodpisow(uzyte: Set<string>, sl: Sloty): Set<string> {
  const o = new Set(uzyte), p = ["{K}", "{M}", "{P}", "od {ROK} roku"].map((x) => wypelnij(x, sl)).filter((x): x is string => !!x), kon = p.flatMap((x) => [` — ${x}`, `. ${duza(x)}!`, ` ${duza(x)}!`]);
  for (const u of uzyte) for (const k of kon) if (u.endsWith(k)) o.add(u.slice(0, -k.length)); return o;
}
/** 2.2.0: hasło bez nazwy klubu, miasta, przydomka i liczb — to, co zostaje, może należeć najwyżej do jednego klubu („Wakacje się skończyły — # wraca” tylko raz w całej grze). */
export function rdzenHasla(h: string, sl: Sloty): string {
  let t = ` ${h.toLowerCase()} `; for (const v of ["KD", "K", "P", "MD", "M", "RD", "R", "MRD", "MR", "BARWYD", "BARWY", "LNAZW", "LIMIE"].map((k) => sl[k]).filter((v): v is string => typeof v === "string" && v.length > 1).sort((a, b) => b.length - a.length)) t = t.replace(new RegExp(`(?<![a-ząćęłńóśźż])${v.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-ząćęłńóśźż])`, "g"), " ");
  return t.replace(/od\s*\d+\s*rok\w*/g, " ").replace(/\d+\s*lat\w*/g, " ").replace(/\d+/g, " ").replace(/[^a-ząćęłńóśźż ]/g, " ").split(/\s+/).filter((x) => x && !MIASTA.has(x)).join(" ");
}
let MIASTA = new Set<string>(), ileKl = -1;
/** nazwy miast świata gry — w porównaniu haseł nie liczą się tak jak nazwa klubu (rywal derbów jest znany tylko przy losowaniu) */
export function ustawMiasta(kluby: Record<string, { miasto: string }>) { const n = Object.keys(kluby).length; if (n === ileKl) return; ileKl = n; MIASTA = new Set(Object.values(kluby).flatMap((k) => `${k.miasto ?? ""} ${dopMiasta(k.miasto ?? "") ?? ""}`.toLowerCase().split(/[^a-ząćęłńóśźż]+/)).filter((x) => x.length > 2)); }
/** Losuje hasło dla okazji (z pasem dolnym albo bez). `uzyte` — podpisy haseł już pokazanych przez klub. */
export function haslo(L: Los, okazja: Okazja, sl: Sloty, o: { wyjazd?: boolean; tenSamOsrodek?: boolean; docinki?: boolean; pas?: boolean; uzyte?: Set<string>; /** człony użyte przez klub w tym sezonie — nie wracają */ czlony?: Set<string>; /** udział opraw bez hasła (sam obraz, herb, barwy) */ bezHasla?: number; /** rdzenie haseł innych klubów (rdzenHasla) — zajęte */ obce?: Set<string>; /** pasy dolne innych klubów (rdzenie) */ obcePasy?: ReadonlySet<string>; /** hasła do własnego obrazu klubu */ doMotywu?: string[] }): WybraneHaslo {
  const czl = o.czlony ?? new Set<string>();
  let pula: string[] = []; const uz = bezPodpisow(o.uzyte ?? new Set(), sl);
  let docinka = false;
  if (okazja.typ === "derby") {
    const kosa = /ryzyka|kosa|zerwana/i.test(okazja.opis);
    if (o.docinki && L.szansa(0.35)) { pula = [...DOCINKI, ...(o.wyjazd ? BANK_ZACZEPEK.goscie : BANK_ZACZEPEK.gospodarze)].filter((x) => !kosa || !/derb|sąsiedzi/i.test(x)); docinka = true; } // PW1: oprawa też może żartem zaczepić rywala
    else if (kosa) pula = o.wyjazd ? [...KOSA, "Daleko od domu, blisko serca", "Wasz stadion, nasz głos"] : KOSA;
    else pula = o.wyjazd ? [...DERBY_WYJAZD, ...DERBY_REGION] : o.tenSamOsrodek ? DERBY_MIASTO : DERBY_REGION;
  } else if (okazja.typ === "pozegnanie_legendy") pula = okazja.legenda?.kapitan ? [...LEGENDA, ...LEGENDA_KAPITAN] : LEGENDA;
  else if (okazja.typ === "puchar" && /^finał/i.test(okazja.opis)) pula = FINAL_PUCHARU;
  else pula = BANK[okazja.typ] ?? OGOLNE;
  // dorzucamy trochę haseł tożsamości, żeby okazja nie zawsze brzmiała tak samo
  if (!docinka && (okazja.typ === "start_sezonu" || okazja.typ === "koniec_sezonu" || okazja.typ === "wielki_mecz") && L.szansa(0.25)) pula = [...pula, ...OGOLNE];
  const wolne = L.tasuj(pula).map((t) => ({ t, w: wypelnij(t, sl) })).filter((x): x is { t: string; w: string } => !!x.w);
  const obce = o.obce ?? new Set<string>(), wolny = (x: { t: string; w: string }) => !uz.has(x.w) && !czl.has(x.t) && !obce.has(rdzenHasla(x.w, sl));
  const obraz = L.tasuj((o.doMotywu ?? []).map((t) => ({ t, w: t })).filter(wolny)), reszta = okazja.typ === "pamiec" || okazja.typ === "zgoda" || okazja.typ === "pozegnanie_legendy" ? [] : L.tasuj(RESZTA).map((t) => ({ t, w: t })).filter(wolny);
  const zBanku = wolne.filter(wolny), swieze = [...(L.szansa(0.75) ? obraz : []), ...(L.szansa(0.5) ? zBanku : []), ...reszta, ...zBanku];
  const bez = !!o.bezHasla && okazja.typ !== "pozegnanie_legendy" && okazja.typ !== "pamiec" && L.szansa(o.bezHasla), sz = bez ? undefined : swieze[0], zl = bez || sz ? null : zlozone(L, sl, uz, czl, obce); // gotowe hasła zużyte — nowe z niewykorzystanych członów
  const wyb = sz ? { t: sz.t, w: sz.t.includes("{") || L.szansa(0.65) ? sz.w : podpisane(L, sz.w, sl) } : (zl ? { t: zl.szablon, w: podpisane(L, zl.glowne, sl) } : { t: "", w: "" }); // bez hasła: sam obraz
  let pas: string | undefined, pasT: string | undefined;
  if (o.pas) {
    const q = L.tasuj(PAS_DOLNY).filter((t) => !czl.has(t)).map((t) => ({ t, w: wypelnij(t, sl) })).find((x) => !!x.w && x.w !== wyb.w && !(o.obcePasy ?? BRAK).has(rdzenHasla(x.w, sl) || x.w));
    if (q) { pas = q.w!; pasT = q.t; }
  }
  return { glowne: wyb.w, pas, docinka, szablon: wyb.t, czlony: [...(zl?.czlony ?? (wyb.t ? [wyb.t] : [])), ...(pasT ? [pasT] : [])] };
}
