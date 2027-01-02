// Mecz na żywo: symulacja minuta po minucie meczu Twojej drużyny, z możliwością zmian taktyki i zmian zawodników
// w trakcie gry. Limity zmian wg regulaminów rozgrywek (sezon 2025/26–2026/27):
// • Ekstraklasa, I, II i III liga — 5 zmian w maks. 3 przerwach (+ przerwa między połowami);
// • Małopolski ZPN — IV liga 5, V liga / okręgówka / A / B klasa 7;
// • Pomorski ZPN — IV liga, okręgówka, A klasa 5, B klasa 6;
// • Zachodniopomorski ZPN — IV liga, okręgówka, A klasa 7, B klasa: zmiany powrotne bez limitu;
// • Kujawsko-Pomorski ZPN — IV liga, okręgówka, A klasa 5, B klasa 7.
// Po meczu wynik (gole, kartki, urazy, zmiany, kondycja) trafia do zwykłej kolejki jako „scenariusz" meczu.
import { relacjaKlubow } from "./kibiceRelacje/siec";
import { bezWypozyczonychOdRywala } from "./przepisyKadrowe/wypozyczenia";
import { planZmian, zmianyWOknie } from "./silnikSymulacja/planZmian";
import { przerwaPokazu } from "./generatorKibicow/pokazPiro";
import { DOLICZ, ustalDoliczony } from "./przepisyIfab/doliczony"; // Przepis 7.3 — jedna tabela z meczem symulowanym
import { CZESTOSC_VAR, decyzjaVar, dopisekVar, losVar, powodCzerwonejVar, powodKarnego, powodNieuznania, powodZNieuznania, varWMeczu, type DecyzjaVar } from "./przepisyIfab/var"; // P19 + P20: protokół VAR i gdzie VAR jest
import { skladKlubuAI } from "./generatorTaktyki/wybor"; // sesja 6: skład klubów AI = rdzeń oceny asystenta
import { EFEKT_GRY_NA_CZAS, KARTKI_GRY_NA_CZAS, graNaCzasAI } from "./aiKlubu/graNaCzas"; // 2.1.22 P36 (lekki moduł)
import { hakiAsystenta } from "./generatorTaktyki/haki";
import { przemowaTrenera } from "./generatorRozmow/przemowy"; // łatka 2.0.1: mowa w przerwie z generatora rozmów (oba tryby)
import { dodatkoweZmianyL2R, redukcjaMlodziezowcowL2R, wymuszZejscieL2R, wyjatekBramkarzaL2R, zdarzeniaMinutyL2R, zmianaWstrzasnieniaL2R } from "./lista2Reszta/naZywo";
import { zasadyZmianUefa } from "./generatorPucharowEuropejskich/most";
import { chlodzenieMeczu, kontrolaBoiska, tekstChlodzenia, tekstDoliczonego, tekstWyrownania, wyrownajWykonawcow } from "./przepisyIfab/przebieg"; // 2.1.20: P5, P11, P12 (wspólne z mecz.ts)
import { tylkoKapitanObowiazuje, minutaPozaBoiskiem, MINUTA_POZA_BOISKIEM, SEKUNDY_ODLICZANIA, skutekOdliczania, varMozePrzejrzec, type Wznowienie } from "./przepisyGry2026";
import { dogrywkaZmian, lawkaZDodatkowymi, rezerwowiPzpn, rocznikDodatkowejLawki, zmianySzczebla } from "./zmiany";
import { rocznikZawodnika } from "./generatorTalentow/kategorie";
import { KALIBRACJA as KAL, temperaturaMeczu, tempoWMinucie, zSzczebla } from "./kalibracja";
import { jezykKraju, PO_JEZYKU } from "./jezyki";
import { dopKlubu, narzKlubu } from "./odmiana";
import { losujIncydent } from "./bezpieczenstwo";
import { zakonczenieKrokiem3 } from "./spiker/bezpieczenstwo";
import { krokZadymy, moznaZadyma, startZadymy } from "./zadyma";
import { ryzykoUrazuBudowy, wagaGlowkiBudowy } from "./budowaGra";
import { ryzykoUrazuSprzetu } from "./generatorKorkow/wplyw";
import { zgubionyBut } from "./generatorKorkow/smaczki";
import { barwyKlubu } from "../data/barwy";
import { czyKrwawiacaRana, zmianaKoszulki, tekstZejsciaKrew, tekstPowrotuKrew } from "./generatorUbioru/krew"; // 1.19 C
import { u01 as u01Sprzetu, h32 as h32Sprzetu } from "./generatorKorkow/kolory"; // podeszwa niedopasowana do nawierzchni (#1156)
import { okrzykMlyna } from "./flagi";
import { improwizacja, przyspiewka } from "./przyspiewki";
import { faktyRywala, okrzykProwadzacego, type ChwilaDopingu, type FaktyRywala } from "./generatorKibicow/zaczepki";
import { Los as LosKibicow } from "./generatorKibicow/los";
import { los, losInt, odm, rnd, szansa, wybierz, wybierzWazone, zLosem } from "./losuj";
import { autoSklad, czynnikiModelu, skladnikiSily, dostepny, efektywna, FORMACJE, silaSkladu, przydzielSloty, czyUE, limitSpozaUE } from "./mecz";
import { atutSzczebla, kontekstMeczu, korektaNaZywo, NA_ZYWO, stanGry, xgSil } from "./modelWyniku";
import { komentarzModelu } from "./modelWyniku/relacja"; // ten sam model wyniku co szybka symulacja (zagrajMecz)
import { szczebelPoziomu } from "./obsadaSedziowska";
import { bledySpalonegoMeczu, komentarzKorzysci, sedziaNaZywo, varMeczu, wstepSedziegoNaZywo } from "./generatorSedziow/obsada";
import { wstepNaZywo } from "./generatorSedziow/zapowiedz";
import { formacjaAI } from "./sezon";
import type { Nastawienie, Pozycja, StanGry, Zawodnik } from "./types";
import { nastawienieKlubuAI } from "./karuzelaTrenerska/formacja"; // punkt 43: nastawienie AI jak w lidze
import { szczebelRegionalny, zpnSciezki } from "./zpn";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "./swiat";
import { detale, IDX, type KluczUm } from "./umiejetnosci";
import { mnoznikPlanuAI, planyNaWynikAI, zastosujPlanyAI, type PlanyWynikuAI } from "./taktykaZespolu/planWynikuAI"; // P33
import { kartkiLive, kolejkaSerii, kontrTaktykaLive, krotkiRoznyLive, mnoznikiLive, poStracieLive, sfgLive, zmeczenieLive } from "./taktykaZespolu/hakiMeczu"; // sesja 6: P31/P32/P37/P42
import { efektTaktyki, planNaWynik, starcieKsztaltow } from "./taktyka";
import { losujUraz, ryzykoNawrotu } from "./urazy";
import { mnoznikZmeczenia, spadekNaMinute } from "./zmeczenieMeczu"; // 2.1.22: jedno zmęczenie
import { zapiszMinutePowtorki } from "./powtorkaMeczu"; // 2.1.22 (sesja 2, P50): hak powtórki
import { mnoznikUrazowMeczu, minutaRegulaminowa, szansaUrazuDruzyny, szansaUrazuNaMinute, wagaPoszkodowanego, urazMeczowy } from "./urazyMeczu"; // 2.1.22: jedna ścieżka urazów
import { kibiceNaMinute } from "./generatorKibicow";
import { mnoznikRealizmu, realizmMinuty, ruchZawodnikow, trenerPozaLawka } from "./realizmMeczu/silnik";
import { blokDruzyny, NAZWA_BLOKU } from "./silnikSymulacja/blok"; // blok drużyny (widoczny pressing), spalony z pozycji, fizyka zagrań, trener AI
import { marginesGoluZeSpalonego, ocenSpalonego, opisSpalonego } from "./silnikSymulacja/spalony";
import { delegatDoProtokolu } from "./przepisyPzpn/delegat"; // 2.1.19: delegat meczowy w relacji
import { czasMinuty } from "./czasZdarzen"; // 2.1.19: połowa i minuta doliczona zdarzeń
import { zbierzMinute } from "./statystykiMeczu/zbieranie"; // 2.1.19: statystyki zawodników z toru piłki
import { uzupelnijFizyke } from "./silnikSymulacja/fizykaZagran";
import { formacjaNaWynik, opisZmianyUstawienia } from "./silnikSymulacja/trenerMeczu";
import { podpowiedzTrenera, okrzykKolegi, type FaktyMeczu, type SytuacjaLawki, type SytuacjaKolegi } from "./generatorRozmow/meczZawodnika";
import { czyKarny, kartkaReakcji, kartkaSymulacji, nowyStanOczu, notaNaZywo, ryzykoFaulu, strefaZawodnika, szansaDecyzji, szansaKarnego, wyborAI, xgMiejsca, zbudujMoment, NAZWA_DECYZJI, type Decyzja, type KontekstDecyzji, type MomentDecyzji, type StanOczu, type WyborKarnego, type WyborOczu } from "./silnikSymulacja/decyzje"; // 2.0.3: mecz z oczu zawodnika
// realizm: pogoda w symulacji, ławka, sędziowie, heatmapy
import { losowanieKapitanow, losowanieKarnych, warunkiLosowania, opaskaNaBoisku, przekazanieOpaski, chwilowoBezKapitana, powrotKapitana, rozmowcaZSedzia, type Losowanie } from "./kapitanowie";
import { wMiejscowosci } from "./audyt2026/miejsce";
import { bonusOpanowaniaRytualu, mnoznikFauliRywala, mnoznikKartekCharakteru, wplywStylu } from "./tozsamosc/rdzen"; // 2.1.10: charakter — ten sam mnożnik kartek co mecz w tle i z raportem; 2.1.11: styl gry i rytuał (te same funkcje)
import { ustawOkazjeMeczu } from "../data/strojeOkolicznosciowe";
import { rytualyPrzedMeczem, tekstRytualuTunel } from "./tozsamosc/przedmecz"; // 2.1.11: rytuały w relacji z tunelu
import { bezProbyGry, bramkarz8s, kartkaPoKorzysci, kartkaPrzyKarnym, tekstKartkiPoKorzysci, odliczanie5s, opiekaPoFaulu, powodCzerwonej, powodZoltej, POWOD_KOSZULKA, tekst8s, tekstOdliczania, tekstOpieki, zdjecieKoszulki } from "./przepisyIfab/sytuacje"; // P13–P14, P8 (wspólne z mecz.ts)
import { kluczMinuty, przebiegKarnego, rozneZdarzenia, rzutSedziowskiPoUrazie, tekstRzutuPoUrazie, tekstyKarnego, tekstZdarzenia, zdarzeniaMinuty, type WynikKopniecia } from "./przepisyIfab"; // P1–P4: Przepisy 8, 12–16 (wspólne z mecz.ts)
import {
  aktorzyZDruzyny, budujAkcje, charakterTrenera, formy, golNieuznany, golUznanySporny, karnyPodyktowany, komentarzBledu, Los,
  minutyZmian, odpowiedzNaTaktyke, opisBleduBramkarza, przedstawTrenera, stylAkcjiTrenera, sytuacjaSporna, szansaBleduBramkarza, tekstGolaZRoznego,
  tekstGolaZWolnego, tekstKarnegoGol, tekstKarnegoObrona, tekstKarnegoPudlo, tekstObronyRoznego, tekstTrenera, tekstWolnegoMur, tekstWolnegoObrona,
  wariantKarnego, wariantRoznego, wariantWolnego, ziarnoMeczu, kodAkcjiNaZywo, type Finisz,
} from "./generatorAkcji";

export interface ZasadyZmian { limit: number; okna: number | null; powrotne: boolean; lawka: number; opis: string; /** lista 2 #42: organizator przyjął protokół dodatkowych zmian z powodu wstrząśnienia mózgu */ wstrzasnienie?: boolean }
/** Kto prowadzi drużynę w meczu na żywo: gracz-menedżer (zmiany, taktyka, mowa) czy trener AI. W karierze zawodnika klub
 *  gracza prowadzi trener AI — ten sam silnik meczu, te same decyzje AI co u każdego rywala (PARYTET_TRYBOW.md: jedyna różnica
 *  trybów to KTO decyduje). */
/** 2.1.20: frazy komentarza użyte w meczu — w samym meczu (m.frazy, opcjonalne w zapisie), więc zapis w trakcie i kopia stanu odtwarzają
 *  ten sam komentarz 1:1. Zbiór jest widokiem tablicy: add() dopisuje też do m.frazy. */
const PAMIEC_FRAZ = new WeakMap<object, { arr: string[]; set: Set<string> }>();
const pamiecFraz = (m: object): Set<string> => {
  const mm = m as { frazy?: string[] }; const arr = (mm.frazy ??= []); let p = PAMIEC_FRAZ.get(m);
  if (!p || p.arr !== arr) { const set = new Set(arr); const add = set.add.bind(set); set.add = (x: string) => { if (!set.has(x)) arr.push(x); return add(x); }; p = { arr, set }; PAMIEC_FRAZ.set(m, p); }
  return p.set;
};
/** 2.1.20 (audyt komentarza): nowa linia opisowa (akcja, kibice, informacja, taktyka), która powtarza frazę już powiedzianą w meczu
 *  (te same słowa, inne liczby), nie trafia do relacji. Gole, karne, kartki, VAR, urazy, przerwy i doliczony czas — zawsze. */
const OPISOWE = new Set(["akcja", "kibice", "info", "taktyka"]);
/** 2.1.20 (bramka LanguageTool, audyt komentarza): „Jr..” → „Jr.”, wielka litera po „!”/„?” w środku linii (nowe zdanie). Tylko tekst — bez losowań. */
const interpunkcja = (t: string) => t.replace(/(?<!\.)\.\.(?!\.)/g, ".").replace(/([!?]) (\p{Ll})/gu, (_, z: string, l: string) => `${z} ${l.toUpperCase()}`);
function bezPowtorzen(m: MeczLive, ile: number) {
  if (ile <= 0) return; const P = pamiecFraz(m), k = (x: string) => "L|" + x.replace(/\d+/g, "#");
  const nowe = m.komentarz.slice(0, ile), reszta = m.komentarz.slice(ile), zostaja: typeof nowe = [];
  for (let i = nowe.length - 1; i >= 0; i--) { const c = nowe[i]; if (typeof c.tekst === "string") c.tekst = interpunkcja(c.tekst); const t = String(c.tekst ?? ""); // od najstarszej w tej minucie
    if (OPISOWE.has(c.typ) && !/dolicz/i.test(t)) { if (P.has(k(t))) continue; P.add(k(t)); } zostaja.unshift(c); }
  if (zostaja.length !== nowe.length) m.komentarz = [...zostaja, ...reszta];
}
/** wybierz() z pominięciem fraz użytych w meczu — jedno losowanie strumienia meczu, jak wybierz() (losowania bez zmian). */
function wybierzFraze(m: object, t: readonly string[]): string { const i = Math.floor(rnd() * t.length), P = pamiecFraz(m), k = (x: string) => x.replace(/\d+/g, "#");
  for (let j = 0; j < t.length; j++) { const x = t[(i + j) % t.length]; if (!P.has(k(x))) { P.add(k(x)); return x; } } return t[i]; }
export function decydujeGracz(s: StanGry, klubId: string): boolean {
  return klubId === s.mojKlub && !s.karieraZawodnika;
}
/** Zmiany w drużynie gracza w meczu symulowanym modelem na żywo (m.asystent): robi je asystent jak trener AI; plany na wynik gracza zostają. */
/** Sesja 6 (G6-77, 2.1.20): w logice meczu klub gracza prowadzi gracz albo jego asystent AUTO (s.taktyka) — w karierze menedżera
 *  i zawodnika tak samo (jedna ścieżka sim = na żywo = krok w krok). `decydujeGracz` zostaje dla interfejsu (kto klika). */
export function prowadziGracz(s: StanGry, klubId: string): boolean { return klubId === s.mojKlub; }
const zmieniaGracz = (s: StanGry, m: MeczLive, klubId: string) => prowadziGracz(s, klubId) && !(m.asystent && (m.asystent === "dom" ? m.dom : m.gosc).klubId === klubId);
/** `kto` — klub meczu (P52: mecz tła — przepisy ligi tego meczu) albo wprost szczebel; domyślnie klub gracza. */
export function zasadyZmian(s: StanGry, kto: string | number = s.mojKlub): ZasadyZmian {
  const uefa = zasadyZmianUefa(s); if (uefa) return uefa; // mecz LM/LE/LK na żywo: 5 zmian w 3 przerwach, 12 rezerwowych (Regulamin UEFA)
  const p = typeof kto === "number" ? kto : (s.kluby[kto] ?? s.kluby[s.mojKlub]).poziom;
  const zs = zmianySzczebla(s, p); // 2.1.22: jedna reguła szczebla (zmiany.ts) — także minimum kadr AI
  if (p <= 4) return { limit: 5, okna: 3, powrotne: false, lawka: rezerwowiPzpn(p), opis: `5 zmian w maks. 3 przerwach w grze (przerwa między połowami się nie liczy) — przepisy PZPN${p <= 1 ? `; ławka 9 + do 3 młodzieżowców (rocznik ${rocznikDodatkowejLawki(s.sezon)} i młodsi)` : ""}` };
  const nz = zs.zpn ?? "";
  if (zs.powrotne) return { limit: 99, okna: null, powrotne: true, lawka: zs.lawka, opis: `${nz}, klasa B: zmiany powrotne bez limitu (zawodnik może wrócić na boisko)` };
  return { limit: zs.limit, okna: null, powrotne: false, lawka: zs.lawka, opis: `${nz}: ${zs.limit} zmian w meczu` };
}

/** Sparing (mecz towarzyski klubu): IFAB Przepis 3.2 „Other matches” — więcej zmian tylko przy porozumieniu drużyn zgłoszonym
 *  sędziemu przed meczem, inaczej najwyżej 6; bez limitu przerw na zmiany (ten dotyczy rozgrywek oficjalnych); zmiany powrotne
 *  tylko w piłce młodzieżowej, weteranów i amatorskiej za zgodą związku — tu nie. Ławka jak w lidze szczebla. */
export const ZMIANY_SPARINGU = 6;
export function zasadySparingu(s: StanGry): ZasadyZmian {
  const l = zasadyZmian(s);
  return { limit: ZMIANY_SPARINGU, okna: null, powrotne: false, lawka: l.lawka, opis: `Sparing: do ${ZMIANY_SPARINGU} zmian (więcej tylko po porozumieniu drużyn zgłoszonym sędziemu przed meczem) — przepisy gry IFAB` };
}

export interface ZespolLive { /** P114: plan zmian trenera AI (silnikSymulacja/planZmian) */ planZmian?: number; /** P33: plany trenera AI na wynik (taktykaZespolu/planWynikuAI; pole opcjonalne zapisu) */ planyAI?: PlanyWynikuAI; klubId: string; naBoisku: string[]; lawka: string[]; start: string[]; zagrali: string[]; formacja: string; nastawienie: Nastawienie; zmiany: number; oknaZmian: number[]; czerwoni: string[]; zolte: string[]; /** kto nosi opaskę (engine/kapitanowie) */ opaska?: string; /** 2.1.26: kapitan chwilowo poza boiskiem — odzyska opaskę po powrocie */ opaskaPowrot?: string }
export type TypKom = "gol" | "akcja" | "kartka" | "zmiana" | "uraz" | "info" | "taktyka" | "var" | "karny" | "stały" | "kibice";
export interface Komentarz { min: string; tekst: string; typ: TypKom; strona?: "dom" | "gosc"; /** linia „🔁”: rodzaj budowy akcji (generatorAkcji, Budowa) — czyta transmisja */ akcja?: string }
export interface ScenGol { pol?: 1 | 2 | 3 | 4; dol?: number; min: number; klubId: string; strzelec: string; asysta?: string; typ: "gol" | "karny" | "samoboj"; /** kod akcji (generatorAkcji/tla.ts) */ akcja?: string }
/** Punkt toru piłki w danej minucie (boisko 0–100: x od bramki gospodarzy do bramki gości, y od lewej linii bocznej). */
/** Słupki bramki we współrzędnych boiska (y 0–100 przy szerokości 68 m, bramka 7,32 m) — wspólne dla silnika i widoku 3D. */
export const SLUPKI_Y: [number, number] = [50 - 366 / 68, 50 + 366 / 68];
/** Losowe miejsce w świetle bramki (z marginesem na promień piłki). `naroznik` — przy słupku („w okienko”, róg). */
const wBramce = (naroznik = false) => naroznik ? (szansa(0.5) ? los(45.3, 46.6) : los(53.4, 54.7)) : los(45.4, 54.6);
export interface PunktAkcji { x: number; y: number; h?: number; /** wysokość piłki na końcu odcinka (m) */ hk?: number; nosnik?: string; zdarzenie?: "strzal" | "gol" | "obrona" | "slupek" | "rozny" | "wolny" | "karny" | "faul" | "aut" | "spalony";
  /** fizyka zagrania kończącego się w tym punkcie: rodzaj, prędkość, podkręcenie, rotacja (engine/silnikSymulacja/fizykaZagran) */ fiz?: import("./silnikSymulacja/typy").FizykaZagrania;
  /** spalony z pozycji: linia przedostatniego obrońcy i napastnik (oś 0–100 boiska), różnica w cm — linie VAR w 3D */ spal?: { linia: number; nap: number; cm: number; gwizdek: boolean } }
export type Okrzyk = "naprzod" | "spokojnie" | "skrzydla" | "pressing" | "czas";
export type Mowa = "pochwala" | "spokoj" | "wiara" | "ochrzan";
export interface Wazne { typ: "gol" | "czerwona" | "uraz" | "karny" | "var" | "przerwa" | "koniec"; strona?: "dom" | "gosc"; id?: string; tekst: string }
export interface MeczLive {
  /** P43: stan generatora losowości meczu (pole opcjonalne zapisu; brak — stary zapis, Math.random) */
  los?: { ziarno: number };
  /** szybki mecz towarzyski: naszywki jak w sparingu (pole opcjonalne zapisu) */
  towarzyski?: boolean;
  /** 2.1.19: styl meczu w posiadaniu (rozrzut z ziarna; pole opcjonalne zapisu) */
  posStyl?: number;
  dom: ZespolLive; gosc: ZespolLive; moja: "dom" | "gosc";
  min: number; polowa: 1 | 2 | 3 | 4; dolicz: [number, number]; gd: number; gg: number; koniec: boolean;
  /** B2: walkower — drużyna z mniej niż 7 zawodnikami na boisku (Przepis 3) */ walkower7?: "dom" | "gosc";
  gole: ScenGol[]; kartki: { min: number; klubId: string; id: string; typ: "zolta" | "czerwona"; opis: string; pol?: 1 | 2 | 3 | 4; dol?: number }[];
  urazy: { min: number; klubId: string; id: string; tyg: number; dni?: number; opis: string; pol?: 1 | 2 | 3 | 4; dol?: number }[];
  zmianyLog: { min: number; klubId: string; wchodzi: string; schodzi: string; powod: string; pol?: 1 | 2 | 3 | 4; dol?: number }[];
  komentarz: Komentarz[];
  staty: { strz: [number, number]; celne: [number, number]; rozne: [number, number]; faule: [number, number]; spalone: [number, number]; posD: number; posN: number; xg: [number, number]; slupki: [number, number]; obrony: [number, number]; strzaly: { x: number; y: number; strona: "dom" | "gosc"; gol: boolean; xg: number; /** strzelec i celność (2.1.19, statystyki zawodników; opcjonalne) */ kto?: string; celny?: boolean }[] };
  pilka: { x: number; y: number; strona: "dom" | "gosc" }; zasady: ZasadyZmian; atut: number;
  kondStart: Record<string, number>;
  /** engine/modelWyniku: kontekst meczu losowany raz (dzień konia, motywacja z tabeli, derby, autobus) — mnożniki goli [gosp., gość] */
  modelWyniku?: import("./modelWyniku").KontekstMeczu; derby?: boolean;
  /** statystyki zawodników zbierane z toru piłki (engine/statystykiMeczu; opcjonalne w zapisie) */ stP?: import("./statystykiMeczu/typy").StanStatyZawodnikow;
  oceny: Record<string, number>; /** ślad zmian ocen: kto, minuta, o ile (faktyczna zmiana po obcięciu do 1–10, 4 miejsca po przecinku), powód (zapis opcjonalny) */ ocenyLog?: { id: string; min: number; d: number; powod: string }[]; momentum: number; sekwencja: PunktAkcji[]; wazne: Wazne | null;
  /** 2.1.20: frazy komentarza użyte w meczu (bez powtórzeń; opcjonalne w zapisie) */ frazy?: string[];
  okrzyk?: { typ: Okrzyk; do: number }; mowa?: Mowa; /** łatka 2.0.1: słowa trenera w przerwie (generator rozmów) */ mowaTekst?: string; motMoj: number; var: boolean; /** VAR przeliczony dla pucharu */ varPuchar?: boolean; poziom: number;
  dotkniecia: Record<string, number>; // ile razy był przy piłce (heatmapa / aktywność)
  cieplo?: { dom: number[]; gosc: number[] }; // heatmapa: siatka 12×8 (gdzie toczyła się gra każdej drużyny)
  pewnosc?: Record<string, number>; // pamięć meczu: pewność siebie zawodników (−1..1)
  tz?: import("./taktykaZespolu/typy").StanLiveZespolu; // sesja 6 (taktykaZespolu): kontrtaktyka AI (P37), reakcja po straconym golu (P42)
  reakcjaAI?: number; // minuta, w której trener rywala zareaguje na Twoją zmianę taktyki
  skroty?: { min: string; tekst: string; sek: PunktAkcji[]; gol: boolean }[]; // najważniejsze akcje do skrótu meczu
  /** Mecz pucharowy: przy remisie dogrywka (2×15) albo od razu rzuty karne — wg regulaminu ZPN / PZPN. */
  /** sesja 7: mecz rozgrywek juniorów (kariera zawodnika) — oprawa juniorska zamiast seniorskiej ligi klubu (oprawaRozgrywek) */
  juniorzy?: { liga: string; poziom: number; puchar?: string };
  puchar?: { nazwa: string; dogrywka: boolean; remis?: boolean; bilans?: { d: number; g: number }; transmisja?: string; obiekt?: string }; // remis: 1. mecz dwumeczu (remis dozwolony); bilans: wynik 1. meczu z perspektywy gospodarza rewanżu
  /** Przedmecz: wybrana mowa w szatni i rozgrzewka (gotowe = można wyjść z tunelu). */
  przedmecz?: { mowa?: import("./przedmecz").MowaPrzed; rozgrzewka?: import("./przedmecz").Rozgrzewka; gotowe?: boolean };
  /** Wejście w mecz po rozgrzewce: mnożnik siły ataku mojej drużyny do danej minuty. */
  rozruch?: { do: number; mn: number };
  /** Bezpieczeństwo: plan zabezpieczenia (mecz u siebie), ryzyko i incydenty na trybunach. */
  bezp?: { ryzyko: number; plan?: import("./bezpieczenstwo").Zabezpieczenie; derby: boolean; widzowie: number; poziom?: number /* szczebel gospodarza — skala zadymy */; /** policyjna polewaczka stoi przy stadionie (brak w starym zapisie: jak derby) */ polewaczka?: boolean };
  incydenty?: import("./bezpieczenstwo").Incydent[]; /** 2.1.18: minuta zakończenia meczu krokiem 3 procedury UEFA przeciw rasizmowi */ krok3?: number;
  incydentTeraz?: import("./bezpieczenstwo").Incydent;
  akcjeKibicow?: import("./kibice").AkcjaKibicow[]; akcjeIdx?: number;
  oprawa?: import("./oprawy").Oprawa; oprawaGosci?: import("./oprawy").Oprawa;
  oprawyPlan?: import("./oprawy").PokazOprawy[];
  zadyma?: import("./zadyma").Zadyma; zadymaPrzerwa?: boolean;
  /** raca na murawie (akcja kibiców „pirotechnika” z opóźnieniem ≥ 7 min): ile minut gra jeszcze stoi — czas doliczany z opóźnienia akcji */
  przerwaRac?: number;
  /** 2.4.0: grę zatrzymał dym z oprawy (nie raca na murawie) — ile minut razem */ przerwaDymu?: number;
  zgodaMecz?: boolean; // mecz zgody/układu — kibice obu klubów razem na jednej trybunie
  wsparcie?: { dom: { nazwa: string; kolory: [string, string]; osob?: number }[]; gosc: { nazwa: string; kolory: [string, string]; osob?: number }[] }; // zgody/układy/obóz na trybunach
  kultura?: { dom: import("./flagi").KulturaTrybun; gosc: import("./flagi").KulturaTrybun };
  transparentTeraz?: { tekst: string; sektor: "gospodarzy" | "gosci"; min: number };
  /** kolejne chwile, w których młyn albo goście znów rozwijają swój transparent */ transparentPowroty?: { tekst: string; sektor: "gospodarzy" | "gosci"; min: number }[];
  /** PK43: co prowadzący doping właśnie intonuje z podestu (scena: megafon i ręce) */ prowadzacyTeraz?: { tekst: string; min: number; chwila: string }; /** to samo w sektorze gości */ prowadzacyGosciTeraz?: { tekst: string; min: number; chwila: string }; /** co prowadzący już zaintonowali w tym meczu */ rymyMeczu?: string[];
  /** PK35: napis gospodarzy na ścianie sektora gości — widoczny przez cały mecz */ graffitiSektora?: string;
  wizualTeraz?: { typ: "dach" | "dron" | "kukla" | "balony" | "pirotechnika" | "graffiti" | "papier"; sektor: "gospodarzy" | "gosci"; min: number };
  /** Seria rzutów karnych (po 5, potem do pierwszej pomyłki). */
  karne?: { d: boolean[]; g: boolean[]; wykD: string[]; wykG: string[]; zwyciezca?: "dom" | "gosc"; pierwszy?: "dom" | "gosc" };
  /** Doliczony czas ustalony (ogłoszony) dla połowy [1, 2, dogrywka 1, dogrywka 2] — wcześniej rośnie z przebiegu gry. */
  dolUst?: boolean[]; dolDog?: [number, number];
  /** Minuty przerw na schłodzenie w upale (protokół FIFA). */
  chlodzenie?: number[];
  /** łatka 1.17: długość przerwy na schłodzenie / napój (min): 3 — FIFA/UEFA, 1 — PZPN/ZPN (na wniosek kierowników) */
  chlodzenieMin?: number;
  /** łatka 1.17 (Law 5.3): zawodnicy chwilowo poza boiskiem po opiece medycznej — wracają w minucie `wraca` */
  pozaBoiskiem?: { sd: "dom" | "gosc"; id: string; wraca: number; /** 1.19 C: krwawiąca rana — wraca w zapasowej koszulce */ krew?: boolean }[];
  /** łatka 1.19 C (Przepis 5.3): zawodnicy, którzy po krwawiącej ranie wrócili w zapasowej koszulce (scena 3D: numer z taśmy, opatrunek) */
  koszulkiZapasowe?: import("./generatorUbioru/krew").ZmianaKoszulki[];
  /** P1–P4 (engine/przepisyIfab): rzut sędziowski, procedura karnego, rzuty wolne pośrednie, bramka z wrzutu — wpisy do przebiegu meczu (Wynik) */
  przepisy?: { min: number; klubId: string; zawodnikId: string; opis: string }[];
  /** P19: wpisy protokołu VAR (kategoria, sprawdzenie / przegląd OFR / tylko z wozu) — do relacji i protokołu meczu */
  varZd?: { min: number; klubId: string; zawodnikId: string; opis: string }[];
  /** P20: VAR ustalony z rozgrywek meczu (m.puchar ustawiany po starcie — pierwsza minuta przelicza) */
  varUst?: boolean;
  /** Zmiany AI po kontuzji — wykonywane minutę później (po opatrzeniu zawodnika na murawie). */
  zmianyAIPo?: { sd: "dom" | "gosc"; id: string; min: number }[];
  /** mecz symulowany drużyny gracza liczony modelem na żywo w tle: zmiany robi asystent (2.1.19; opcjonalne w zapisie) */ asystent?: "dom" | "gosc";
  /** Liczba kibiców w sektorze gości (0/brak = brak klatki gości). */
  sektorGosci?: number;
  /** Transmisja i komentarz (engine/generatorTransmisji) — dwa głosy, studio przed/po meczu. */
  transmisja?: import("./generatorTransmisji/typy").StanTransmisji;
  /** Generator akcji: pamięć użytych szablonów (mniej powtórek w meczu). */
  akcjePam?: string[];
  /** Losowanie stron/rozpoczęcia przez kapitanów (Przepis 8.1; engine/kapitanowie) — 1. połowa i ewentualnie dogrywka. */
  losowanie?: Losowanie; losowanieDogrywki?: Losowanie;
  /** Heatmapy zawodników (siatka 12×8, engine/realizmMeczu) i stan modułu realizmu (pogoda, kartki sztabu, minuty strzałów). */
  cieploZaw?: Record<string, number[]>; realizm?: import("./realizmMeczu/typy").StanRealizmu;
  /** Mecz tła (nieoglądany) liczony tym samym modelem — bez relacji kibiców, studia i opisów (engine/silnikSymulacja/meczTla). */
  tlo?: boolean;
  /** Blok obu drużyn w tej minucie: linia obrony, pierwsza linia pressingu, kompaktowość (engine/silnikSymulacja/blok) — dla 3D. */
  blok?: { dom: import("./silnikSymulacja/typy").BlokDruzyny; gosc: import("./silnikSymulacja/typy").BlokDruzyny };
  /** łatka 1.11.1: sekwencja ostatniej minuty połowy (przed wyzerowaniem na środek boiska) — 3D dogrywa ją przed zmianą stron,
   *  żeby strzały i gole z tej minuty były widoczne (JEDEN SILNIK: obraz = symulacja). Tylko odczyt, bez wpływu na wynik. */
  sekwencjaKonca?: { polowa: number; sek: PunktAkcji[] };
  /** Ostatnia ocena spalonego z pozycji (linie VAR / asystenta w 3D). */
  spalonyTeraz?: import("./silnikSymulacja/typy").OcenaSpalonego & { min: number; strona: "dom" | "gosc" };
  /** Trener AI: ile razy zmieniał ustawienie w tym meczu (klucz = id klubu). */
  trenerAIPam?: Record<string, number>;
  /** 2.0.3: śledzony zawodnik — mecz z oczu zawodnika (kariera zawodnika) albo „śledź zawodnika” (menedżer): decyzje, nota, kondycja */
  oczy?: StanOczu & { kontynuacja?: { v: number; y: number; rywal?: string }; /** P109: decyzja sędziego przeciw zawodnikowi czeka na jego reakcję */ sedziaCzeka?: boolean; glosy?: GlosMeczu[]; /** jednorazowe podpowiedzi z ławki (klucze) */ flagi?: string[]; naBoisku?: boolean; odMin?: number; ostGlos?: number };
}

/** Losownik generatora akcji dla danej minuty (deterministyczny z ziarna meczu; nie rusza Math.random silnika). */
const losAkcji = (s: StanGry, m: MeczLive, klucz = "") => new Los(`${ziarnoMeczu(s.sezon, s.kolejka, m.dom.klubId, m.gosc.klubId, m.puchar ? 1 : 0)}|${m.polowa}|${m.min}|${m.gd}:${m.gg}|${klucz}`);
/** Kontekst sędziego dla generatora sytuacji spornych: VAR tylko tam, gdzie jest; w klasach A/B/C często sędzia bez asystentów. */
const kSedz = (s: StanGry, m: MeczLive, L: Los) => ({ L, var: m.var, sedziaSam: !m.var && !!bledySpalonegoMeczu(s, m), poziom: m.poziom });
const stripP = (t: string) => t.replace(/[.!]+$/, "");
const nz = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return z ? (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko) : "?"; };
/** Dopełniacz „K. Piotrowskiego” (odmiana.ts przez generatorAkcji/osoby) — po „dla”, „strzale”, „minąć”… */
const nzD = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return z ? formy(z).D : "?"; };
const nastAI = (s: StanGry, a: string, b: string): Nastawienie => nastawienieKlubuAI(s, a, b); // punkt 43: to samo co w lidze (charakter trenera)
// Pamięć meczu: pewność siebie zawodnika w tym meczu (−1..1) — po błędzie gra niepewnie, po golu bierze więcej na siebie.
let PEW: Record<string, number> | null = null;
const pew = (id?: string) => (id && PEW?.[id]) || 0;
const at = (z: Zawodnik | undefined, k: keyof NonNullable<Zawodnik["atrybuty"]>) => (z?.atrybuty?.[k] ?? z?.umiej ?? 40) * (1 + 0.06 * pew(z?.id));
/** Umiejętność szczegółowa (z pewnością siebie w tym meczu). */
const u = (z: Zawodnik | undefined, k: KluczUm) => (z ? detale(z)[IDX[k]] + (k === "opan" ? bonusOpanowaniaRytualu(z) : 0) : 40) * (1 + 0.06 * pew(z?.id)); // 2.1.11: rytuał — opanowanie (jak w meczu w tle)
const uMix = (z: Zawodnik | undefined, ks: [KluczUm, number][]) => ks.reduce((a, [k, w]) => a + u(z, k) * w, 0);
function pamiec(m: MeczLive, id: string | undefined, d: number, s?: StanGry, minTxt?: string) {
  if (!id) return; const p = (m.pewnosc ??= {}); const przed = p[id] ?? 0; p[id] = Math.max(-1, Math.min(1, przed + d));
  if (s && minTxt && rnd() < 0.5) {
    if (przed > -0.5 && p[id] <= -0.5) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: `😟 ${nz(s, id)} po tym błędzie wyraźnie gra niepewnie — unika piłki.` });
    else if (przed < 0.55 && p[id] >= 0.55) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: `😤 ${nz(s, id)} złapał wiatr w żagle — domaga się piłki przy każdej akcji.` });
  }
}

/** Ławka meczu na żywo (2.0.3: wydzielona — ta sama dla startu meczu i dla kariery zawodnika „czy jestem w kadrze?”). */
export function lawkaMeczu(s: StanGry, id: string, xi: string[], moj = id === s.mojKlub, ile = zasadyZmian(s).lawka): string[] {
  const law = s.kluby[id].zawodnicy.filter((x) => !xi.includes(x)).map((x) => s.zawodnicy[x]).filter((z) => z && dostepny(s, z))
      .sort((a, b) => efektywna(b) - efektywna(a));
  const br = law.find((z) => z.poz === "BR");
  const lwAs = moj && s.taktyka.auto ? (s.taktyka.lawka ?? []).filter((x) => !xi.includes(x) && law.some((z) => z.id === x)) : []; // generatorTaktyki: ławka asystenta
  const kol = [...lwAs, ...[...(br ? [br] : []), ...law.filter((z) => z !== br)].map((z) => z.id).filter((x) => !lwAs.includes(x))];
  const rocz = rocznikDodatkowejLawki(s.sezon); // Ekstraklasa: miejsca 10–12 tylko dla młodzieżowców (zmiany.ts — wspólna reguła)
  if (zasadyZmianUefa(s)) return kol.slice(0, ile); // UEFA: 12 rezerwowych bez warunku wieku
  return lawkaZDodatkowymi(kol, ile, (x) => { const z = s.zawodnicy[x]; return !!z && rocznikZawodnika(s, z) >= rocz; });
}
/** Start meczu na żywo (nie zmienia stanu gry poza kondycją zawodników w trakcie — rozliczenie przy zapisie wyniku). */
export interface OpcjeStartu {
  /** P43: ziarno losowości meczu (powtórka, test) — domyślnie wylosowane przy starcie i zapisane w meczu */
  ziarno?: number;
  /** mecz tła (nieoglądany): bez relacji kibiców, studia i opisów — ten sam model gry */
  tlo?: boolean;
  /** skład, ustawienie i nastawienie z kolejki (AI) — gdy brak, silnik dobiera sam */
  dom?: { sklad: string[]; formacja: string; nastawienie: Nastawienie; lawka?: string[] }; gosc?: { sklad: string[]; formacja: string; nastawienie: Nastawienie; lawka?: string[] };
  /** atut gospodarza z kolejki (frekwencja, derby, sektor gości) — gdy brak, 1,12 */
  atut?: number; pogoda?: number; derby?: boolean;
  /** szybki mecz „towarzyski”: koszulki bez naszywek ligi i partnera ligi (PK101); zasady, oprawa i przebieg jak dotąd */
  towarzyski?: boolean;
  /** łatka 1.13: mecz reprezentacji na żywo (kariera zawodnika) — strona drużyny zawodnika i przepisy meczu (zmiany, ławka) */
  moja?: "dom" | "gosc"; zasady?: ZasadyZmian;
}
/** P43: mecz z ziarnem — `opc.ziarno` albo wylosowane przy starcie; stan generatora w `m.los` (zapis w trakcie, powtórka krok po kroku). */
export function rozpocznijMeczNaZywo(s: StanGry, domId: string, goscId: string, opc?: OpcjeStartu): MeczLive {
  const los = { ziarno: opc?.ziarno ?? (Math.floor(rnd() * 4294967296) >>> 0) }; // ziarno losowane raz przy starcie (każdy mecz inny), potem zapisane w meczu — odtworzenie 1:1
  if (!opc?.tlo) ustawOkazjeMeczu(s, domId, goscId, opc?.towarzyski); // prawdziwy strój okolicznościowy gospodarza
  const m = zLosem(los, () => rozpocznijMeczNaZywoWew(s, domId, goscId, opc)); m.los = los; return m;
}
function rozpocznijMeczNaZywoWew(s: StanGry, domId: string, goscId: string, opc?: OpcjeStartu): MeczLive {
  const zas = opc?.zasady ?? zasadyZmian(s, domId === s.mojKlub || goscId === s.mojKlub ? s.mojKlub : domId);
  const zesp = (id: string, rywal: string): ZespolLive => {
    const moj = id === s.mojKlub;
    const zad = id === domId ? opc?.dom : opc?.gosc;
    const formacja = zad && FORMACJE[zad.formacja] ? zad.formacja : moj ? s.taktyka.formacja : formacjaAI(id, s, rywal);
    const xi = zad ? [...zad.sklad] : moj ? [...s.taktyka.sklad] : skladKlubuAI(s, id, formacja); // sesja 6: ten sam dobór co kluby AI w kolejce
    const lw = zad?.lawka ? zad.lawka.filter((x) => !xi.includes(x)).slice(0, zas.lawka) : lawkaMeczu(s, id, xi, moj, zas.lawka); // ławka podana z góry (np. drużyna juniorów)
    return { klubId: id, naBoisku: xi, lawka: lw, start: [...xi], zagrali: [...xi], formacja, nastawienie: zad ? zad.nastawienie : moj ? s.taktyka.nastawienie : nastAI(s, id, rywal), zmiany: 0, oknaZmian: [], czerwoni: [], zolte: [] };
  };
  const poziom = Math.min(s.kluby[domId].poziom, s.kluby[goscId].poziom);
  const m: MeczLive = {
    dom: bezWypozyczonychOdRywala(s, domId, goscId, () => zesp(domId, goscId)), gosc: bezWypozyczonychOdRywala(s, goscId, domId, () => zesp(goscId, domId)), /* P79: klauzula umowy wypożyczenia (XI i ławka) */ moja: opc?.moja ?? (domId === s.mojKlub ? "dom" : "gosc"),
    min: 0, polowa: 1, dolicz: [0, 0], dolUst: [false, false, false, false], dolDog: [0, 0], gd: 0, gg: 0, koniec: false,
    gole: [], kartki: [], urazy: [], zmianyLog: [], komentarz: [],
    staty: { strz: [0, 0], celne: [0, 0], rozne: [0, 0], faule: [0, 0], spalone: [0, 0], posD: 0, posN: 0, xg: [0, 0], slupki: [0, 0], obrony: [0, 0], strzaly: [] },
    pilka: { x: 50, y: 50, strona: "dom" }, zasady: zas, atut: 1.12, kondStart: {},
    oceny: {}, stP: { v: 1, zaw: {}, nStrz: 0, xg0: [0, 0] }, momentum: 0, sekwencja: [{ x: 50, y: 50 }], wazne: null, motMoj: 1, var: varMeczu(s, domId, goscId), poziom, dotkniecia: {},
  };
  for (const id of [...m.dom.naBoisku, ...m.dom.lawka, ...m.gosc.naBoisku, ...m.gosc.lawka]) {
    const z = s.zawodnicy[id]; m.kondStart[id] = z?.kondycja ?? 90;
    m.oceny[id] = z ? 6.0 + (z.umiej - 50) / 100 * 0.8 + z.forma * 0.06 : 6;
  }
  if (opc?.atut) m.atut = opc.atut;
  if (opc?.derby) m.derby = true;
  if (opc?.towarzyski) m.towarzyski = true;
  if (opc?.tlo) { // mecz tła: ten sam model gry, bez otoczki (losowanie monetą zamiast ceremonii kapitanów)
    m.tlo = true; m.pilka.strona = rnd() < 0.5 ? "dom" : "gosc";
    m.komentarz.unshift({ min: "1'", typ: "info", tekst: `${s.kluby[domId].nazwa} – ${s.kluby[goscId].nazwa}: ${m.dom.formacja} kontra ${m.gosc.formacja}.` });
    return m;
  }
  const kd = s.kluby[domId], kg = s.kluby[goscId];
  m.komentarz.unshift({ min: "0'", typ: "info", tekst: `Witamy! Obiekt: ${kd.stadion ?? `stadion ${wMiejscowosci(kd.miasto)}`}. Dziś grają ${kd.nazwa} i ${kg.nazwa}. Ustawienia: ${m.dom.formacja} kontra ${m.gosc.formacja}.` });
  if (!m.var && bledySpalonegoMeczu(s, m)) m.komentarz.unshift({ min: "0'", typ: "info", tekst: "🚩 ZPN delegował tylko sędziego głównego — przy liniach asystenci społeczni z obu klubów (sygnalizują wyłącznie auty, spalone ocenia sam arbiter)." });
  // R093 (Przepisy Gry, Przepis 4): kontrola sprzętu — biżuteria zabroniona, ochraniacze obowiązkowe; zawodnik dołącza po poprawie
  if (rnd() < 0.04) {
    const zz = [...m.dom.naBoisku, ...m.gosc.naBoisku].map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR");
    const z = zz[Math.floor(rnd() * zz.length)];
    if (z) m.komentarz.unshift({ min: "0'", typ: "info", tekst: `🔍 Kontrola sprzętu przed wejściem: sędzia zatrzymuje ${nzD(s, z.id)} — ${rnd() < 0.5 ? "trzeba zdjąć łańcuszek i obrączkę (biżuteria jest zabroniona)" : "trzeba założyć ochraniacze pod getry"} — dobiega do drużyny chwilę po pierwszym gwizdku.` });
  }
  // R173 / łatka 1.17: w upale przerwy ok. 30. i 75. minuty — FIFA/UEFA na schłodzenie 3 min, PZPN/ZPN na płyny do 1 min (generatorUbioru)
  { const ch = chlodzenieMeczu(s, domId, zasadyZmianUefa(s) ? "UEFA" : poziom <= 4 ? "PZPN" : "ZPN"); if (ch) { m.chlodzenie = ch.minuty; m.chlodzenieMin = ch.czasMin; } } // P12: wspólny warunek z meczem symulowanym (przepisyIfab/przebieg)
  { const kb = kontrolaBoiska(s, domId, goscId); (m.przepisy ??= []).push({ min: 0, klubId: domId, zawodnikId: "", opis: kb }); m.komentarz.push({ min: "0'", typ: "info", tekst: `📋 ${kb[0].toUpperCase()}${kb.slice(1)}` }); } // P16 (Przepis 1) // łatka 1.17: PZPN/ZPN — 1 min na płyny na wniosek kierowników, FIFA/UEFA — 3 min
  // Kapitanowie: opaska dla najwyższego w hierarchii na boisku i losowanie monetą (engine/kapitanowie)
  try {
    for (const z of [m.dom, m.gosc]) z.opaska = opaskaNaBoisku(s, z.klubId, z.naBoisku) ?? undefined;
    const los = losowanieKapitanow(s, domId, goscId, m.dom.naBoisku, m.gosc.naBoisku, { poziom, ...warunkiLosowania(s, domId) });
    m.losowanie = los; m.pilka.strona = los.rozpoczyna;
    for (const t of los.teksty) m.komentarz.unshift({ min: "0'", typ: "info", tekst: t });
    for (const z of [m.dom, m.gosc]) { const r = rozmowcaZSedzia(s, z.klubId, z.naBoisku, z.opaska ?? null); if (r && r !== z.opaska && tylkoKapitanObowiazuje(zasadyZmianUefa(s) ? "UEFA" : poziom <= 4 ? "PZPN" : "ZPN", `${s.sezon}-08-01`)) m.komentarz.unshift({ min: "0'", typ: "info", strona: z === m.dom ? "dom" : "gosc", tekst: `©️ Kapitanem ${dopKlubu(s.kluby[z.klubId].nazwa)} jest bramkarz ${nz(s, z.opaska!)} — do rozmów z sędzią drużyna wyznacza ${nzD(s, r)}.` }); }
  } catch { /* kapitanowie: dodatek — błąd nie blokuje meczu */ }
  // 2.1.11: rytuały przedmeczowe w tunelu (engine/tozsamosc/przedmecz) — zawodnik kariery / wybrany w kreatorze, inaczej z hasza meczu
  try {
    const kz = s.karieraZawodnika?.zawodnikId;
    for (const z of [m.dom, m.gosc]) for (const p of rytualyPrzedMeczem(z.naBoisku.map((id) => s.zawodnicy[id]), `${domId}|${goscId}|${s.sezon}|${s.kolejka}|${z.klubId}`, { priorytet: kz, ile: z.naBoisku.includes(kz ?? "") ? 2 : 1 }))
      m.komentarz.unshift({ min: "0'", typ: "info", tekst: tekstRytualuTunel(p, nz(s, p.id)) });
  } catch { /* dodatek tekstowy — bez wpływu na mecz */ }
  try { const dl = delegatDoProtokolu(s, domId, goscId); if (dl) m.komentarz.unshift({ min: "0'", typ: "info", tekst: `🧾 ${dl.organ === "PZPN" ? "Delegat Meczowy PZPN" : "Delegat związku (mecz podwyższonego ryzyka)"}: ${dl.nazwisko} — ${dl.profil}.` }); } catch { /* dodatek */ }
  m.komentarz.unshift({ min: "1'", typ: "info", tekst: `Sędzia ${m.var ? "(z wozem VAR) " : ""}gwiżdże — zaczynamy! ${poziom >= 7 ? "Kameralna atmosfera, kibice przy barierkach." : poziom <= 3 ? "Trybuny pełne, doping niesie się po stadionie." : "Na trybunach spora grupa miejscowych kibiców."}` });
  { const L = losAkcji(s, m, "trenerzy"); for (const k of [kd, kg]) if (k.id !== s.mojKlub && k.trenerNazwisko && L.szansa(0.85)) m.komentarz.unshift({ min: "0'", typ: "taktyka", tekst: przedstawTrenera(s, charakterTrenera(s, k.id), L) }); }
  for (const k of [kd, kg]) if (k.trenerKraj && k.id !== s.mojKlub && (k.trenerPolski ?? 0) < 55) {
    m.komentarz.unshift({ min: "0'", typ: "info", tekst: `🌍 Na ławce ${k.nazwa} trener ${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""} (${k.trenerKraj}) — wskazówki z ławki płyną ${PO_JEZYKU[jezykKraju(k.trenerKraj)]}, asystent tłumaczy zawodnikom.` });
  }
  return m;
}

const NAST: Record<Nastawienie, { swoje: number; rywala: number }> = {
  autobus: { swoje: 0.62, rywala: 0.6 }, obronne: { swoje: 0.82, rywala: 0.8 }, zrownowazone: { swoje: 1, rywala: 1 }, ofensywne: { swoje: 1.18, rywala: 1.15 },
};
// Przydział slotów formacji liczony raz na skład (zmienia się tylko przy zmianie / czerwonej / zmianie ustawienia) —
// siła z bieżącą kondycją liczona co minutę; wcześniej przydział (macierz dopasowań) liczono od nowa w każdej minucie.
const PRZYDZ = new WeakMap<ZespolLive, { k: string; p: ReturnType<typeof przydzielSloty> }>();
function sila(s: StanGry, z: ZespolLive, wielki: boolean) {
  const reczne = z.klubId === s.mojKlub && !!s.taktyka.reczneSloty && z.naBoisku.length === 11 && z.formacja === s.taktyka.formacja;
  const f = FORMACJE[z.formacja] ? z.formacja : "4-4-2", k = `${f}|${reczne ? 1 : 0}|${z.naBoisku.join(",")}`;
  let c = PRZYDZ.get(z); if (!c || c.k !== k) { c = { k, p: przydzielSloty(s, z.naBoisku, f, reczne) }; PRZYDZ.set(z, c); }
  const sk = silaSkladu(s, z.naBoisku, f, reczne, c.p);
  // składniki siły jak w meczu symulowanym (engine/mecz.skladnikiSily): cechy, role i instrukcje, lider, zgranie, wielkie mecze, motywacja
  const kS = `${k}|${z.formacja}`; let b = SKLADNIKI.get(z); if (!b || b.k !== kS) { b = { k: kS, v: skladnikiSily(s, z.naBoisku, z.formacja, z.klubId, wielki) }; SKLADNIKI.set(z, b); }
  const { bc, rb, lid, chem, big, mot } = b.v;
  return { ...sk, atak: (sk.atak + bc.atak + rb.atak) * lid * chem * big * mot, obrona: (sk.obrona + bc.obrona + rb.obrona) * lid * chem * big * mot };
}
const SKLADNIKI = new WeakMap<ZespolLive, { k: string; v: ReturnType<typeof skladnikiSily> }>();

/** Czynniki modelu meczu symulowanego (engine/mecz.czynnikiModelu) dla bieżących składów — liczone na nowo tylko po zmianie składu. */
const CZYNNIKI = new WeakMap<MeczLive, { k: string; v: [number, number] }>();
function czynnikiLive(s: StanGry, m: MeczLive, glowkiD: number, glowkiG: number): [number, number] {
  const k = `${m.dom.naBoisku.join(",")}|${m.gosc.naBoisku.join(",")}|${glowkiD}|${glowkiG}`;
  const c = CZYNNIKI.get(m); if (c && c.k === k) return c.v;
  const mojaStrona = m.dom.klubId === s.mojKlub ? "dom" as const : m.gosc.klubId === s.mojKlub ? "gosc" as const : undefined;
  const xi = (z: ZespolLive) => z.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean);
  let v: [number, number] = [1, 1];
  try { v = czynnikiModelu(s, m.dom.klubId, m.gosc.klubId, xi(m.dom), xi(m.gosc), { mojaStrona, mojTrening: mojaStrona ? s.trening : undefined, glowkiD, glowkiG }); } catch { /* brak danych — neutralnie */ }
  CZYNNIKI.set(m, { k, v }); return v;
}
/** Efekt taktyki drużyny w meczu na żywo (instrukcje zespołowe, gra na czas przy prowadzeniu w końcówce). */
function efektLive(s: StanGry, m: MeczLive, z: ZespolLive) {
  const xi = z.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean);
  const roz = z === m.dom ? m.gd - m.gg : m.gg - m.gd;
  const e = efektTaktyki(s, z.klubId, xi, { prowadzimy: roz > 0 && !!s.taktyka.graNaCzas, koncowka: m.min >= 75 });
  if (prowadziGracz(s, z.klubId) || !graNaCzasAI(charakterTrenera(s, z.klubId), roz, m.min)) return e; // P36 (2.1.22): trener AI gra na czas wg charakteru
  const g = EFEKT_GRY_NA_CZAS; return { ...e, tempo: e.tempo * g.tempo, kartki: e.kartki * g.kartki, atak: e.atak * g.atak, przeciek: e.przeciek * g.przeciek };
}
const okrz = (m: MeczLive) => (m.okrzyk && m.okrzyk.do >= m.min ? m.okrzyk.typ : undefined);
const KALIBRACJA = 1.15; // dopasowanie średniej goli do zwykłej symulacji (~3,9 na mecz)
/** Posiadanie (2.1.19, MODEL): waga przewagi w meczu, rozrzut stylu meczu (suma 3 jednostajnych), skutek wyniku na każdy gol różnicy. */
const POS_KAL = { przewaga: 0.75, styl: 0.24, wynik: 0.025 };

/** Oczekiwane gole na minutę dla obu stron przy obecnych składach, taktyce, okrzykach i mowie z przerwy. */
export function tempoGoli(s: StanGry, m: MeczLive): [number, number] {
  const wielki = !!(m.derby || m.bezp?.derby || m.puchar); // derby lub puchar — cecha „bigmecz” (jak w meczu symulowanym)
  const sd = sila(s, m.dom, wielki), sg = sila(s, m.gosc, wielki);
  const nd = NAST[m.dom.nastawienie], ng = NAST[m.gosc.nastawienie];
  // Model wyniku (engine/modelWyniku) — identyczny jak w zagrajMecz: xG z malejącymi przychodami, atut szczebla, kontekst meczu.
  const pozModelu = m.puchar ? (s.kluby[m.dom.klubId].poziom + s.kluby[m.gosc.klubId].poziom) / 2 : s.kluby[m.dom.klubId].poziom;
  const xg = (a: number, o: number) => xgSil(a, o, pozModelu, NA_ZYWO.nachylenie);
  const ktx = (m.modelWyniku ??= kontekstMeczu(s, m.dom.klubId, m.gosc.klubId, { poziom: pozModelu, silaD: sd, silaG: sg, derby: m.derby || m.bezp?.derby, puchar: !!m.puchar }));
  const eD = efektLive(s, m, m.dom), eG = efektLive(s, m, m.gosc);
  const kD = starcieKsztaltow(m.dom.formacja, m.gosc.formacja), kG = starcieKsztaltow(m.gosc.formacja, m.dom.formacja);
  const t = eD.tempo * eG.tempo;
  const [czD, czG] = czynnikiLive(s, m, eD.glowki * kD.glowki, eG.glowki * kG.glowki); // murawa, trening, analityk, sztab, passa, SFG, krycie — jak w meczu symulowanym
  // końcówka: zmęczenie (wytrzymałość) i koncentracja obrońców
  const late = m.min >= 75 ? (a: ZespolLive, b: ZespolLive) => {
    const sr = (z: ZespolLive, k: KluczUm, f?: (p: Zawodnik) => boolean) => { const l = z.naBoisku.map((id) => s.zawodnicy[id]).filter((p) => p && (!f || f(p))); return l.length ? l.reduce((x, p) => x + u(p, k) - p.umiej, 0) / l.length : 0; };
    return Math.max(0.88, Math.min(1.15, 1 + (sr(a, "wytrz") - sr(b, "wytrz")) / 300 - sr(b, "konc", (p) => p.poz !== "NAP") / 220));
  } : () => 1;
  const pD = mnoznikPlanuAI(m.dom), pG = mnoznikPlanuAI(m.gosc); // P33: pressing i instrukcje planu trenera AI na wynik
  let lamD = czD * xg(sd.atak, sg.obrona) * ktx.mn[0] * m.atut * atutSzczebla(pozModelu, m.atut === 1) * nd.swoje * ng.rywala * t * eD.atak * eG.przeciek * kD.atak * kG.przeciek * late(m.dom, m.gosc) * pD.atak * pG.przeciek;
  let lamG = czG * xg(sg.atak, sd.obrona) * ktx.mn[1] * 0.92 * ng.swoje * nd.rywala * t * eG.atak * eD.przeciek * kG.atak * kD.przeciek * late(m.gosc, m.dom) * pG.atak * pD.przeciek;
  // okrzyk z ławki i mowa w szatni działają na Twoją drużynę
  const o = okrz(m);
  const [mojeL, ichL] = o === "naprzod" ? [1.12, 1.06] : o === "spokojnie" ? [0.95, 0.95] : o === "skrzydla" ? [1.04, 1] : o === "pressing" ? [1.05, 0.96] : o === "czas" ? [0.82, 0.88] : [1, 1];
  if (m.moja === "dom") { lamD *= mojeL * m.motMoj; lamG *= ichL; } else { lamG *= mojeL * m.motMoj; lamD *= ichL; }
  if (m.rozruch && m.min <= m.rozruch.do) { if (m.moja === "dom") lamD *= m.rozruch.mn; else lamG *= m.rozruch.mn; }
  // Kalibracja (engine/kalibracja.ts): tempo goli narasta w trakcie meczu; drużyna AI prowadząca cofa się, goniąca ryzykuje.
  const tm = tempoWMinucie(m.min);
  // stan gry (modelWyniku.stanGry): prowadzący AI zwalnia i rotuje, przegrywający ryzykuje, wysoko przegrywający się poddaje
  { const aiD = !prowadziGracz(s, m.dom.klubId), aiG = !prowadziGracz(s, m.gosc.klubId), mm = Math.min(90, m.min);
    lamD *= stanGry(m.gd - m.gg, mm, aiD, aiG); lamG *= stanGry(m.gg - m.gd, mm, aiG, aiD); }
  { const [rD, rG] = mnoznikRealizmu(s, m); lamD *= rD; lamG *= rG; } // pogoda (gole/atut jak w zagrajMecz, wiatr wg połowy)
  { const kg = korektaNaZywo(pozModelu); lamD *= kg; lamG *= kg; }
  if (m.asystent) { const a = KAL.asystentNaZywo; if (m.asystent === "dom") { lamD *= a.swoje; lamG *= a.rywal; } else { lamG *= a.swoje; lamD *= a.rywal; } } // mecz gracza w tle (kalibracja.asystentNaZywo) // korekta średniej modelu minutowego per szczebel (modelWyniku.NA_ZYWO, zmierzona symulatorem)
  { const [tD, tG] = mnoznikiLive(s, m); lamD *= tD; lamG *= tG; } // sesja 6 (taktykaZespolu): instrukcje, krycie, SFG obu drużyn; reakcja po straconym golu (kapitan)
  return [lamD / 90 * KALIBRACJA * tm, lamG / 90 * KALIBRACJA * tm];
}

/** Rodzaje sytuacji strzeleckich z gry: [nazwa, udział, xG]. Średnie xG ≈ 0,12 — jak w realnych statystykach. */
const SYTUACJE: [string, number, number][] = [["dalekie", 0.34, 0.035], ["pole", 0.45, 0.11], ["samnasam", 0.12, 0.38], ["glowka", 0.09, 0.09]];
const SR_XG = SYTUACJE.reduce((a, [, p, x]) => a + p * x, 0);

function wybierzZ(s: StanGry, ids: string[], waga: (z: Zawodnik) => number): Zawodnik | undefined {
  const zs = ids.map((id) => s.zawodnicy[id]).filter(Boolean);
  return zs.length ? wybierzWazone(zs, (z) => Math.max(0.01, waga(z))) : undefined;
}
const bramkarz = (s: StanGry, z: ZespolLive) => z.naBoisku.map((id) => s.zawodnicy[id]).find((p) => p?.poz === "BR");
/** Zmiana oceny zawodnika w meczu — każda z powodem w m.ocenyLog (2.1.19, zgłoszenie sesji 2: ślad zmian oceny do analizy meczu). */
const ocena = (m: MeczLive, id: string | undefined, d: number, powod: string) => {
  if (!id || m.oceny[id] === undefined) return;
  const przed = m.oceny[id]; m.oceny[id] = Math.max(1, Math.min(10, przed + d));
  const dd = m.oceny[id] - przed; if (dd !== 0) (m.ocenyLog ??= []).push({ id, min: m.min, d: Math.round(dd * 10000) / 10000, powod });
};
const dotknij = (m: MeczLive, id?: string) => { if (id) m.dotkniecia[id] = (m.dotkniecia[id] ?? 0) + 1; };
const wykonawca = (s: StanGry, z: ZespolLive, r: "karne" | "wolne" | "rozne") => {
  const w = z.klubId === s.mojKlub ? s.wykonawcy?.[r] : undefined;
  if (w && z.naBoisku.includes(w)) return s.zawodnicy[w];
  const ocen = (p: Zawodnik) => wplywStylu(p).sfg + (r === "karne" ? u(p, "karne") * 0.7 + u(p, "opan") * 0.3 + (p.cechy?.includes("egzekutor") ? 6 : 0) : r === "wolne" ? u(p, "wolne") * 0.8 + u(p, "dyst") * 0.2 : u(p, "rozne") * 0.8 + u(p, "dosr") * 0.2); // 2.1.11: specjalista od SFG
  return z.naBoisku.map((id) => s.zawodnicy[id]).filter((p) => p && p.poz !== "BR").sort((a, b) => ocen(b) - ocen(a))[0];
};

/** 2.1.21: współczynnik częstości rzutów karnych na żywo (było 0,09) — parytet z meczem symulowanym (karne z udziału goli + niewykorzystane). */
const KARNE_NA_ZYWO = 0.099;
/** Szansa gola z rzutu karnego w trakcie meczu (umiejętność, opanowanie, presja vs bramkarz) — wspólna dla decyzji zawodnika. */
function pGolKarnego(m: MeczLive, wyk: Zawodnik, gk: Zawodnik | undefined): number {
  const presjaMn = m.min >= 80 || m.puchar ? (u(wyk, "presja") - 50) / 300 : 0;
  return Math.max(0.55, Math.min(0.92, 0.76 + (uMix(wyk, [["karne", 0.6], ["opan", 0.25], ["presja", 0.15]]) - uMix(gk, [["ref", 0.5], ["jeden", 0.5]])) / 220 + presjaMn));
}
/** Szansa gola w serii rzutów karnych (nr — numer strzału drużyny). */
function pGolSerii(wyk: Zawodnik | undefined, gk: Zawodnik | undefined, nr: number): number {
  const presja = nr >= 4 ? 0.05 : 0; // piąta seria i dalej — nogi miękną
  return Math.max(0.5, Math.min(0.92, 0.76 + (uMix(wyk, [["karne", 0.55], ["opan", 0.2], ["presja", 0.25]]) - uMix(gk, [["ref", 0.5], ["jeden", 0.5]])) / 220 + (wyk?.cechy?.includes("egzekutor") ? 0.05 : 0) - presja * (1.5 - u(wyk, "presja") / 100)));
}

/** Potoczna nazwa klubu w okrzyku („Lech”, „Widzew”). */
const krotkoKlub = (n: string) => n.split(" ").filter((w) => w.length > 2 && !/^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|II|III)$/.test(w))[0] ?? n;

/** Jedna minuta meczu. Zwraca true, gdy padł gol. W `m.wazne` zostaje ważne zdarzenie (gol, czerwona, uraz, VAR…) do auto-pauzy. */
/** Minuta meczu; z ziarnem meczu (P43), gdy mecz je ma (stare zapisy — Math.random jak dotąd). */
import { boisko as boisko2, podlaczBoisko as podlaczBoisko2 } from "../ui/mecz2/hakBoiska";
export function krokMinuty(s: StanGry, m: MeczLive): boolean {
  const n0 = m.komentarz.length;
  const r = m.los ? zLosem(m.los, () => krokMinutyWew(s, m)) : krokMinutyWew(s, m);
  bezPowtorzen(m, m.komentarz.length - n0);
  try { zbierzMinute(m, s); } catch { /* statystyki zawodników (engine/statystykiMeczu) nie zatrzymują meczu */ }
  return r;
}
function krokMinutyWew(s: StanGry, m: MeczLive): boolean {
  // VAR dla pucharu dopisanego po starcie meczu: P20 (ustalVarMeczu → varWMeczu, raz w pierwszej minucie) — jedno źródło z sesją 6 (obsada.varMeczu)
  if (m.koniec) return false;
  if (!m.varUst) ustalVar(s, m);
  const b2m = boisko2(m), min2 = Math.max(1, m.polowa === 1 ? Math.min(45, m.min) : m.polowa === 3 ? Math.min(105, m.min) : m.polowa === 4 ? Math.min(120, m.min) : m.min), txt2 = tekstMinuty(m), api2 = { zapiszGol, dajKartke, ocena };
  if (b2m && !b2m.gotowa) return false;
  if (b2m && !m.karne && b2m.pilne()) { m.wazne = null; const r2 = b2m.akcja(s, m, api2, min2, txt2); for (const p of r2.sek) dotknij(m, p.nosnik); m.sekwencja = r2.sek; if (m.oczy) { sledzOczu(s, m, txt2); m.oczy.moment = undefined; } return r2.gol; }
  PEW = (m.pewnosc ??= {});
  m.wazne = null;
  if (m.sekwencjaKonca) m.sekwencjaKonca = undefined;
  for (const zz of [m.dom, m.gosc]) walkowerSiedmiu(s, m, zz, `${m.min}'`); // B2: także po urazach bez wolnej zmiany
  m.min++;
  if (m.karne) { m.min--; krokKarnych(s, m); if (m.oczy) sledzOczu(s, m, "karne"); return false; }
  // doliczony czas z przebiegu połowy (gole, zmiany, kontuzje, VAR, incydenty, gra na czas) — ogłaszany w 45./90./105./120. minucie
  const ust = (m.dolUst ??= [true, true, false, false]); // stare zapisy: wylosowany na starcie (już ustalony)
  const ustal = (i: 0 | 1 | 2 | 3, ile: number) => { ust[i] = true; return ustalDoliczony(ile, los(0.3, 1.2), i >= 2); };
  if (m.polowa === 1 && m.min === 46 && !ust[0]) m.dolicz[0] = ustal(0, m.dolicz[0]);
  if (m.polowa === 2 && m.min === 91 && !ust[1]) m.dolicz[1] = ustal(1, m.dolicz[1]);
  if (m.polowa === 3 && m.min === 106 && !ust[2]) { m.dolDog ??= [0, 0]; m.dolDog[0] = ustal(2, m.dolDog[0]); }
  if (m.polowa === 4 && m.min === 121 && !ust[3]) { m.dolDog ??= [0, 0]; m.dolDog[1] = ustal(3, m.dolDog[1]); }
  const kon1 = 45 + (ust[0] ? m.dolicz[0] : Math.max(1, m.dolicz[0])), kon2 = 90 + (ust[1] ? m.dolicz[1] : Math.max(1, m.dolicz[1])), dd = (i: 0 | 1) => (ust[2 + i] ? (m.dolDog?.[i] ?? 0) : Math.max(1, m.dolDog?.[i] ?? 0)) /* jak w połowach: dopóki doliczony czas nie jest znany, część dogrywki trwa do pełnej minuty (bez tego 105. i 120. minuta przepadały, a druga część i karne ruszały bez gwizdka) */, kon3 = 105 + dd(0), kon4 = 120 + dd(1);
  const minZap = m.polowa === 1 ? Math.min(45, m.min) : m.polowa === 2 ? m.min : m.polowa === 3 ? Math.min(105, m.min) : Math.min(120, m.min);
  const minTxt = tekstMinuty(m);
  const G = losAkcji(s, m); // generator akcji (opisy, warianty, charakter trenerów) — własny strumień losowania
  G.pamiec = pamiecFraz(m); // 2.1.20: bez powtórzeń tej samej frazy w meczu (wybór wariantu pomija użyte — losowania bez zmian)
  if ((m.min === 46 && m.polowa === 1) || (m.min === 91 && m.polowa === 2)) { // P11 (Przepis 7.3): ogłoszenie — sędzia techniczny wg obsady (generatorSedziow/zasady), inaczej główny
    let tech = !!zasadyZmianUefa(s); try { tech ||= !!sedziaNaZywo(s, m).obsada.techniczny; } catch { tech ||= ["ekstraklasa", "1liga", "2liga"].includes(szczebelPoziomu(s, m.poziom)); }
    const pol = m.polowa as 1 | 2, t = tekstDoliczonego(m.dolicz[pol - 1], pol, tech);
    m.komentarz.unshift({ min: pol === 1 ? "45'" : "90'", typ: "info", tekst: t.komentarz }); (m.przepisy ??= []).push({ min: pol === 1 ? 45 : 90, klubId: m.dom.klubId, zawodnikId: "", opis: t.krotki }); }
  {
    if (m.min === 106 && m.polowa === 3 && m.dolDog?.[0]) m.komentarz.unshift({ min: "105'", typ: "info", tekst: `⏱ Doliczone w 1. części dogrywki: ${m.dolDog[0]} min.` });
    if (m.min === 121 && m.polowa === 4 && m.dolDog?.[1]) m.komentarz.unshift({ min: "120'", typ: "info", tekst: `⏱ Doliczone w dogrywce: ${m.dolDog[1]} min.` }); }
  // zaległe zmiany AI po kontuzji (zawodnik opatrzony na murawie, zmiana minutę później)
  if (m.zmianyAIPo?.length) { const teraz = m.zmianyAIPo.filter((x) => x.min <= m.min); m.zmianyAIPo = m.zmianyAIPo.filter((x) => x.min > m.min); for (const x of teraz) { const z = x.sd === "dom" ? m.dom : m.gosc; if (z.naBoisku.includes(x.id)) zmienAI(s, m, z, x.id, "kontuzja"); } }
  planyLive(s, m, minTxt);
  planyAILive(s, m, minTxt, G); // P33: plan trenera AI na wynik — nastawienie, ustawienie, pressing, instrukcje (jak w symulacji)
  hakiAsystenta.zmianyLive?.(s, m); // generatorTaktyki: AUTO przeprowadza zaplanowane zmiany (zmianaGracza — te same przepisy)
  { const wyk = (zz: ZespolLive, a: string, b: string, pw: string) => wykonajZmiane(s, m, zz, a, b, pw); zdarzeniaMinutyL2R(s, m, minZap, minTxt, wyk); wymuszZejscieL2R(s, m, wyk); } // lista 2 #38/#42: rezerwowi w strefie rozgrzewki, urazy głowy
  if (m.chlodzenie?.includes(m.min) && m.polowa <= 2) {
    m.chlodzenie = m.chlodzenie.filter((x) => x !== m.min); const cz = m.chlodzenieMin ?? 3; dolicz(m, cz, minTxt);
    (m.przepisy ??= []).push({ min: m.polowa === 1 ? Math.min(45, m.min) : m.min, klubId: m.dom.klubId, zawodnikId: "", opis: tekstChlodzenia(cz) }); // P12: protokół (relacja 4 karier)
    for (const z of [m.dom, m.gosc]) for (const id of z.naBoisku) { const p = s.zawodnicy[id]; if (p) p.kondycja = Math.min(100, p.kondycja + 2); }
    m.komentarz.unshift({ min: minTxt, typ: "info", tekst: cz >= 3 ? "🥤 Przerwa na schłodzenie (upał) — 3 minuty: woda, mokre ręczniki, trenerzy korzystają, żeby przekazać wskazówki. Czas zostanie doliczony." : "🥤 Na wniosek kierowników drużyn sędzia zarządza krótką przerwę na płyny (upał) — najwyżej minuta, czas zostanie doliczony." });
  }
  // R078 / Law 12: bramkarz z piłką w rękach ponad 8 s → rzut rożny — po prawdziwej obronie (przepisyIfab2026, engine/przepisyIfab/sytuacje)
  przepisyIfabMinuty(s, m, minZap, minTxt); // P1, P3, P4 (engine/przepisyIfab): rzut sędziowski, rzuty wolne pośrednie, bramka z wrzutu
  przepisyIfab2026(s, m, minTxt); // łatka 1.17: Law 5.3 (minuta poza boiskiem), Law 15/16 (odliczanie 5 s) — engine/przepisyGry2026
  const [lD, lG] = tempoGoli(s, m);
  { const km = komentarzModelu(s, m); if (km) m.komentarz.unshift({ min: minTxt, typ: "info", tekst: km }); } // modelWyniku: motywacja, autobus, dzień konia
  let gol = false;
  // trybuny: race, rzucanie przedmiotów, wtargnięcia, bójki — zależnie od ochrony (mecz u siebie) i kibiców
  m.incydentTeraz = undefined;
  // doping młyna (co jakiś czas, zależnie od wyniku)
  // gniazdowy wymyśla na poczekaniu: po golu (o strzelcu), w przerwie, w końcówce, przy derbach
  if (m.bezp && m.bezp.widzowie > 0 && (m.kultura?.dom.gniazdowy || m.bezp.derby)) {
    const ostGol = m.gole[m.gole.length - 1];
    const poGolu = ostGol && ostGol.klubId === m.dom.klubId && ostGol.min === (m.polowa === 1 ? Math.min(45, m.min - 1) : m.min - 1);
    const gk = m.gosc.naBoisku.map((id) => s.zawodnicy[id]).find((z) => z?.poz === "BR");
    if (poGolu || (m.polowa === 2 && m.min === 46) || rnd() < 0.03) {
      const t = improwizacja(s.kluby[m.dom.klubId], s.kluby[m.gosc.klubId], { wynik: m.gd - m.gg, min: m.min, strzelec: poGolu ? s.zawodnicy[ostGol.strzelec]?.nazwisko : undefined, bramkarzRywala: gk?.nazwisko, sedzia: rnd() < 0.15 ? "Panie sędzio" : undefined, derby: m.bezp.derby, przerwa: m.polowa === 2 && m.min === 46 });
      m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: `🎤 Gniazdowy z megafonu, na poczekaniu — młyn podchwytuje: „${t}”` }); m.prowadzacyTeraz = { tekst: t, min: m.min, chwila: poGolu ? "gol" : "improwizacja" };
    }
  }
  // PK43: prowadzący doping reaguje na to, co dzieje się na boisku, a na derbach i przy kosie układa zaczepki pod rywala. Własne ziarno — silnik bez zmian.
  if (m.bezp && m.bezp.widzowie > 0 && m.kultura?.dom.gniazdowy && !m.tlo) {
    const D = s.kluby[m.dom.klubId], R = s.kluby[m.gosc.klubId], LP = new LosKibicow(`prowadzacy|${s.sezon}|${s.kolejka}|${D.id}|${R.id}|${m.polowa}|${m.min}`), ost = m.gole[m.gole.length - 1], swiezy = (x?: { min: number }) => !!x && x.min === (m.polowa === 1 ? Math.min(45, m.min - 1) : m.min - 1), kartka = [...m.kartki].reverse().find((x) => x.typ === "czerwona");
    const goracy = !m.zgodaMecz && (m.bezp.derby || relacjaKlubow(s, D.id, R.id)?.typ === "kosa"), chwila: ChwilaDopingu | undefined = swiezy(ost) && ost.klubId === R.id ? "stracony" : swiezy(kartka) ? (kartka!.klubId === R.id ? (goracy ? "czerwonaRywala" : undefined) : "czerwonaNasza") : swiezy(ost) && m.gd - m.gg === 3 && goracy ? "wysokie" : goracy && LP.szansa(0.045) ? "zaczepka" : undefined;
    const juz = (m.rymyMeczu ??= []), kosaD = goracy, powiedz = (L: LosKibicow, c: ChwilaDopingu | "golGosci" | "odpowiedz", goscie: boolean, f?: FaktyRywala) => { const [a, b] = goscie ? [R, D] : [D, R], t = okrzykProwadzacego(L, c, { K: krotkoKlub(a.nazwa), R: krotkoKlub(b.nazwa) }, f, { wynik: goscie ? { my: m.gg, oni: m.gd } : { my: m.gd, oni: m.gg }, goracy: kosaD, uzyte: new Set(juz) }); juz.push(t); return t; };
    if (chwila) { const t = powiedz(LP, chwila, false, chwila === "zaczepka" ? faktyRywala(s, D, R, m.bezp.derby) : undefined); m.prowadzacyTeraz = { tekst: t, min: m.min, chwila };
      m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: `📣 ${chwila === "zaczepka" ? "Prowadzący doping odwraca się do sektora gości, a młyn powtarza" : "Prowadzący doping podnosi młyn"}: „${t}”` }); }
    // sektor gości ma swojego prowadzącego: po golu gości i w odpowiedzi na zaczepkę
    if ((m.sektorGosci ?? 0) > 0 && !m.zgodaMecz && m.kultura.gosc.gniazdowy) { const LG = LP.pod("goscie"), c = chwila === "stracony" ? (LG.szansa(0.6) ? "golGosci" as const : undefined) : chwila === "zaczepka" && LG.szansa(0.6) ? "odpowiedz" as const : undefined;
      if (c) { const t = powiedz(LG, c, true); m.prowadzacyGosciTeraz = { tekst: t, min: m.min, chwila: c === "golGosci" ? "gol" : "zaczepka" }; m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: `📣 ${c === "golGosci" ? "Prowadzący doping w sektorze gości podrywa swoich" : "Klatka gości nie zostaje dłużna, prowadzący intonuje"}: „${t}”` }); } }
  }
  if (m.bezp && m.bezp.widzowie > 0 && rnd() < 0.07) {
    // prawdziwe przyśpiewki klubu (gdy są w danych), inaczej ogólny doping młyna; czasem odpowiada klatka gości
    const goscie = (m.zgodaMecz || (m.sektorGosci ?? 0) > 0 || m.komentarz.some((c) => c.tekst.startsWith("🧱"))) && rnd() < (m.zgodaMecz ? 0.5 : 0.35); // na meczu zgody — doping na zmianę dla obu drużyn
    const k = s.kluby[goscie ? m.gosc.klubId : m.dom.klubId], r = s.kluby[goscie ? m.dom.klubId : m.gosc.klubId];
    const p = przyspiewka(k, r, { derby: m.bezp.derby, kosa: relacjaKlubow(s, k.id, r.id)?.typ === "kosa", zgoda: !!m.komentarz.find((c) => c.tekst.startsWith("🤝")), wynik: goscie ? m.gg - m.gd : m.gd - m.gg });
    if (p) m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: `🎵 ${m.zgodaMecz ? `Wspólna trybuna (dla ${dopKlubu(k.nazwa)})` : goscie ? "Klatka gości" : "Młyn"}: „${p}”` });
    else if (!goscie && m.kultura?.dom.gniazdowy) m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: okrzykMlyna(s.kluby[m.dom.klubId], m.kultura.dom, m.gd - m.gg) });
  }
  for (const p of m.oprawyPlan ?? []) if (p.min > 1 && p.min === m.min) m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: `🎆 ${p.sektor === "gosci" ? "Klatka gości" : "Trybuna gospodarzy"} — kolejna oprawa: ${p.o.opis}` });
  // G38: gęsty dym z oprawy zasłania boisko — sędzia czeka; minuty wracają w doliczonym czasie
  for (const p of m.oprawyPlan ?? []) { const ile = przerwaPokazu(p.o), kiedy = Math.max(2, p.min + 1); if (ile && m.min === kiedy && m.polowa === (p.min >= 46 ? 2 : 1) && !m.przerwaRac && m.przerwaDymu === undefined) { m.przerwaRac = ile; m.przerwaDymu = ile; dolicz(m, ile, tekstMinuty(m)); m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: "🌫 Dym z trybuny spowija boisko, bramki nie widać z drugiej strony — sędzia zatrzymuje grę." }); } }
  // zadyma: eskalacja krok po kroku (stewardzi, policja, reakcje kibiców)
  if (moznaZadyma(m)) startZadymy(m);
  { const t = krokZadymy(m); if (t) { m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: t }); if (m.zadyma && (m.zadyma.faza === "starcie" || m.zadyma.faza === "opor")) m.wazne = { typ: "var", tekst: "Zadyma na trybunach!" }; } }
  if (m.zadymaPrzerwa) { m.min--; m.sekwencja = [{ x: 50, y: 50 }]; return false; } // gra przerwana — zegar stoi, piłkarze w środku boiska
  if (m.przerwaRac) { m.przerwaRac--; m.sekwencja = [{ x: 50, y: 50 }]; m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: m.przerwaDymu ? (m.przerwaRac ? "🌫 Gra stoi — dym powoli schodzi znad murawy, piłkarze rozgrzewają się przy linii środkowej." : "🟢 Widać już obie bramki — sędzia wznawia grę, stracony czas doliczy.") : m.przerwaRac ? "🧯 Gra przerwana — stewardzi gaszą race na murawie, dym snuje się nad polem karnym. Piłkarze czekają w środku boiska." : "🟢 Murawa uprzątnięta, dym opadł — sędzia wznawia grę." }); if (!m.przerwaRac) m.przerwaDymu = undefined; return false; } // otoczenieMeczu: przerwa po racach na murawie
  // ten sam transparent rozwijany jeszcze w dwóch chwilach meczu, między nimi zwinięty
  if (m.transparentPowroty?.length) { const p = m.transparentPowroty.find((x) => x.min <= m.min); if (p) { m.transparentPowroty = m.transparentPowroty.filter((x) => x !== p); if (m.min <= 90) m.transparentTeraz = { tekst: p.tekst, sektor: p.sektor, min: m.min }; } }
  // zaplanowane akcje kibiców (transparenty, przyśpiewki, flaga, przepychanki przy klatce)
  while (m.akcjeKibicow && (m.akcjeIdx ?? 0) < m.akcjeKibicow.length && m.akcjeKibicow[m.akcjeIdx ?? 0].min <= m.min) {
    const a = m.akcjeKibicow[m.akcjeIdx ?? 0]; m.akcjeIdx = (m.akcjeIdx ?? 0) + 1;
    if (a.min > 0) m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: a.tekst });
    if (a.transparent) { m.transparentTeraz = { tekst: a.transparent, sektor: a.sektor, min: m.min }; if (/^😏/.test(a.tekst)) (m.transparentPowroty ??= []).push({ tekst: a.transparent, sektor: a.sektor, min: m.min + 11 + (a.transparent.length % 7) }, { tekst: a.transparent, sektor: a.sektor, min: m.min + 27 + (a.transparent.length % 9) }); }
    if (a.doping) m.momentum += (a.sektor === "gospodarzy" ? 1 : -1) * a.doping * 0.08;
    if (a.kara) (m.incydenty ??= []).push({ typ: a.szkody ? "bojka" : a.kara >= 2 ? "race" : "transparent", min: m.min, sektor: a.sektor, opis: a.tekst.replace(/^\S+\s/, ""), opanowany: (a.kara ?? 0) < 3 });
    if (a.wizual) m.wizualTeraz = { typ: a.wizual, sektor: a.sektor, min: m.min };
    if (a.opoznienie) dolicz(m, a.opoznienie);
    if (a.wizual === "pirotechnika" && (a.opoznienie ?? 0) >= 7 && !m.tlo) m.przerwaRac = 2; // race na murawie — sędzia przerywa grę (3D: raca i dym na boisku)
  }
  if (m.bezp && m.bezp.widzowie > 0 && m.min > 2 && rnd() < m.bezp.ryzyko / 85) {
    const inc = losujIncydent(m.polowa === 1 ? Math.min(45, m.min) : m.min, m.bezp.plan, m.bezp.derby);
    (m.incydenty ??= []).push(inc); m.incydentTeraz = inc;
    if (inc.typ === "race") m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: "🥷 Przed odpaleniem grupa w sektorze przebrała się: czarne peleryny, kominiarki, kaptury — kamery widzą tylko ciemną plamę." });
    m.komentarz.unshift({ min: tekstMinuty(m), typ: "kibice", tekst: `🚨 ${inc.opis} ${inc.opanowany ? "Stewardzi szybko opanowali sytuację." : (m.bezp.poziom ?? 5) >= 7 || m.bezp.widzowie < 400 ? "Gospodarz zawodów i porządkowi rozdzielają awanturników — sędzia na chwilę wstrzymuje grę." : m.bezp.derby && inc.typ === "bojka" && m.bezp.widzowie >= 2500 ? "Ochrona nie nadąża — policja wkracza, za stadionem pracuje armatka wodna!" : "Ochrona nie nadąża — wkracza policja, gra przerwana na kilka minut."}` });
    if (!inc.opanowany && (inc.typ === "race" || inc.typ === "przedmioty")) dolicz(m, 2, minTxt);
    // 2.1.18 (spiker/bezpieczenstwo): krok 3 procedury UEFA — mecz zakończony; wynik rozlicza ta sama funkcja (UEFA DR art. 27)
    if (inc.dyskryminacja) { const k3 = zakonczenieKrokiem3(s, m); if (k3) { m.koniec = true; m.krok3 = k3.min; m.komentarz.unshift({ min: tekstMinuty(m), typ: "info", tekst: `🏁 ${k3.tekst}` }); ocenyKoncowe(s, m); return false; } }
  }
  m.momentum *= 0.9;
  const pD = Math.max(0.28, Math.min(0.72, 0.5 + (lD - lG) * 22 + m.momentum * 0.08));
  // 2.0.3: decyzja zawodnika (mecz z oczu zawodnika / „śledź zawodnika”) jest akcją tej minuty — rozlicza ją ten sam silnik
  const wyborOczu = przygotujWyborOczu(s, m);
  const strona: "dom" | "gosc" = wyborOczu ? wyborOczu.strona : rnd() < pD ? "dom" : "gosc";
  const atak = strona === "dom" ? m.dom : m.gosc, obr = strona === "dom" ? m.gosc : m.dom, i = strona === "dom" ? 0 : 1;
  const kier = strona === "dom" ? 1 : -1; // kierunek ataku na osi x
  const X = (v: number) => (strona === "dom" ? v : 100 - v); // v = postęp akcji (0 = własna bramka, 100 = bramka rywala)
  const lam = strona === "dom" ? lD : lG, lamP = lam / (strona === "dom" ? pD : 1 - pD);
  const sek: PunktAkcji[] = [];
  const nosnik = (linia: Pozycja[]) => wybierzZ(s, atak.naBoisku, (z) => (linia.includes(z.poz) ? 3 : 0.3) * Math.max(10, at(z, "pod")))?.id;
  const okr = okrz(m);
  const mojeAtak = (strona === "dom") === (m.moja === "dom");
  akcjaMinuty: {
  if (b2m) { const r2 = b2m.akcja(s, m, api2, min2, txt2); sek.push(...r2.sek); gol = r2.gol; break akcjaMinuty; }
  if (wyborOczu) { if (akcjaOczu(s, m, wyborOczu.w, sek, minZap, minTxt)) gol = true; break akcjaMinuty; }
  // ciągłość gry: wznowienie wynikające z końca poprzedniej akcji (wybicie / wyrzut bramkarza po strzale, aut z miejsca autu)
  const poprz = m.sekwencja[m.sekwencja.length - 1];
  const gkAt = bramkarz(s, atak);
  if (poprz && (poprz.zdarzenie === "strzal" || poprz.zdarzenie === "obrona") && Math.abs(poprz.x - X(0)) < 8 && gkAt) sek.push({ x: X(5.5), y: los(40, 60), nosnik: gkAt.id });
  else if (poprz && poprz.zdarzenie === "aut") sek.push({ x: poprz.x, y: poprz.y < 50 ? 0.5 : 99.5, nosnik: nosnik(["OBR", "POM"]), zdarzenie: "aut" });
  const sekStart = sek.length; // od tego punktu tor akcji może zastąpić generator budowania akcji
  // rozegranie: obrona → pomoc
  const yStart = los(15, 85);
  sek.push({ x: X(los(18, 35)), y: yStart, nosnik: nosnik(["OBR", "BR"]) });
  sek.push({ x: X(los(38, 58)), y: Math.max(5, Math.min(95, yStart + los(-25, 25))), nosnik: nosnik(["POM"]) });
  // kształt akcji wg stylu gry: posiadanie — krótkie podania, kontra/długie — przerzut za obronę, skrzydła — gra bokiem
  // drużyna AI: styl wynika z charakteru trenera (DNA) × nastawienie × wynik (generatorAkcji/trenerAI)
  const stylGry = atak.klubId === s.mojKlub ? (s.taktyka.stylAtaku ?? "normalny")
    : stylAkcjiTrenera(charakterTrenera(s, atak.klubId), atak.nastawienie, strona === "dom" ? m.gd - m.gg : m.gg - m.gd, m.min, G);
  if (stylGry === "posiadanie") { const ost0 = sek.pop()!; for (let k = 0, n = losInt(1, 2); k < n; k++) sek.push({ x: X(los(26, 46)), y: los(15, 85), nosnik: nosnik(k ? ["POM"] : ["OBR", "POM"]) }); sek.push(ost0); }
  else if ((stylGry === "dlugie" || stylGry === "kontra") && szansa(0.6)) { sek.pop(); sek.push({ x: X(los(62, 76)), y: los(20, 80), h: los(5, 9), nosnik: nosnik(["NAP"]) }); }
  // ——— pressing (widoczny): wysoki pressing odbiera piłkę wysoko, ale przełamany zostawia dziury z tyłu ———
  const pressuje = obr.klubId === s.mojKlub ? (s.taktyka.pressing === "wysoki" || okr === "pressing") : obr.nastawienie === "ofensywne";
  let przerwana = false, dziura = false;
  if (pressuje && rnd() < 0.14) {
    przerwana = true; const odb = wybierzZ(s, obr.naBoisku, (z) => (z.poz === "NAP" ? 3 : z.poz === "POM" ? 2 : 0.3) * wplywStylu(z).odbior); // 2.1.11: box-to-box / twardy w odbiorze
    sek.push({ x: X(los(22, 38)), y: los(15, 85), nosnik: odb?.id });
    if (rnd() < 0.45) { const o = odb ? formy(odb) : { M: "napastnik", D: "napastnika", N: "napastnikiem" };
      m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: `🔥 ${G.wez([`Pressing ${dopKlubu(s.kluby[obr.klubId].nazwa)}: ${o.M} doskakuje i odbiera piłkę na połowie rywala!`, `${o.M} zamyka linię podania i przechwytuje piłkę — pressing działa!`, `Doskok ${o.D}, rywal traci piłkę pod własnym polem karnym!`, `${s.kluby[obr.klubId].nazwa} wysoko — ${o.M} wymusza błąd i jest przy piłce!`])}` }); }
  } else if (pressuje && rnd() < 0.28) {
    dziura = true;
    if (rnd() < 0.6) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: `⚡ ${G.wez([`${s.kluby[atak.klubId].nazwa} wychodzi spod pressingu jednym podaniem — za plecami obrońców pełno miejsca!`, `Pressing ${dopKlubu(s.kluby[obr.klubId].nazwa)} przełamany — długie podanie za linię i jest przestrzeń!`, `${s.kluby[atak.klubId].nazwa} rozgrywa na jeden kontakt pod presją i ucieka z pułapki!`])}` });
  }
  // ——— rzut karny (faul w polu karnym) ———
  if (!przerwana && rnd() < lamP * KARNE_NA_ZYWO / 0.78 * sedziaNaZywo(s, m).karne) { // 2.1.21: częstość = mecz symulowany (pomiar: przy 0,09 EK ok. 0,27 vs 0,29 sym, I liga 0,28 vs 0,33; przy 0,1125 EK 0,34 — za dużo) // karne: profil sędziego (średnio ×1)
    const faulujacy = wybierzZ(s, obr.naBoisku, (z) => (z.poz === "OBR" ? 3 : 1));
    const wyk = wykonawca(s, atak, "karne"), gk = bramkarz(s, obr);
    sek.push({ x: X(86), y: los(40, 60), nosnik: nosnik(["NAP"]), zdarzenie: "faul" });
    if (wyk) sek.push({ x: X(89.5), y: 50, nosnik: wyk.id, zdarzenie: "karny" }); // piłka na 11. metrze (w 3D: ustawienie do rzutu karnego)
    const kp = karnyPodyktowany(kSedz(s, m, G), faulujacy ? formy(faulujacy) : { M: "obrońca", D: "obrońcy", N: "obrońcą" }, dopKlubu(s.kluby[atak.klubId].nazwa), faulujacy?.poz === "BR");
    m.komentarz.unshift({ min: minTxt, typ: "karny", strona, tekst: kp.tekst });
    if (kp.zVar) { const dv = decyzjaVar({ kategoria: "karny", powod: powodKarnego(kp.rodzaj), zmiana: true, skutek: "rzut karny podyktowany" }); zapiszVar(m, dv, minZap, atak.klubId, faulujacy?.id ?? ""); m.komentarz[0].tekst += dopisekVar(dv); } // P19
    if (faulujacy && szansa(0.35)) { const kk = kartkaPrzyKarnym(kp.rodzaj, szansa(bezProbyGry(kp.rodzaj) ? 0.31 : 0.12)); dajKartke(s, m, obr, faulujacy.id, minZap, minTxt, kk.typ, kk.powod); } // P9 (Przepis 12): ręka / DOGSO z próbą gry piłką
    pamiec(m, faulujacy?.id, -0.55, s, minTxt);
    if (wyk && m.oczy?.decyzje && m.oczy.id === wyk.id && !m.oczy.karnyCzeka && !m.tlo) {
      // 2.0.3: wykonawcą jest śledzony zawodnik — strzał w następnej akcji, po jego decyzji (pod presją)
      m.oczy.karnyCzeka = { strona, gk: gk?.id, min: m.min };
      m.komentarz.unshift({ min: minTxt, typ: "karny", strona, tekst: `🎯 Do piłki podchodzi ${nz(s, wyk.id)}. Cały stadion wstrzymuje oddech.` });
      m.wazne = { typ: "karny", strona, tekst: "Rzut karny — Twoja decyzja!" };
    } else if (wyk) {
      // rzut karny: umiejętność + opanowanie + odporność na presję (końcówka, puchar) vs refleks i gra 1 na 1 bramkarza
      const pGol = pGolKarnego(m, wyk, gk);
      m.staty.strz[i]++; m.staty.xg[i] += 0.76;
      const r = rnd();
      const wk = wariantKarnego(G, wyk), fW = formy(wyk), fB = gk ? formy(gk) : { M: "bramkarz", D: "bramkarza", N: "bramkarzem" };
      const pk = karnyLive(s, m, atak, obr, wyk.id, gk?.id, r < pGol ? "gol" : r < pGol + 0.16 ? "obrona" : "pudlo", pGol, 0.16, minZap, minTxt); // P2: procedura (Przepis 14)
      if (pk === "gol") { m.staty.celne[i]++; zapiszGol(s, m, atak, strona, wyk.id, undefined, "karny", minZap, minTxt, stripP(tekstKarnegoGol(G, wk, fW, fB)), kodAkcjiNaZywo({ rodzaj: "karny", wariant: wk })); { const sr = wk === "srodek" || wk === "panenka", rog = !sr && szansa(0.6); sek.push({ x: X(100), y: sr ? los(48.5, 51.5) : wBramce(rog), h: 0.3, hk: wk === "poprzeczka" ? los(1.8, 2.2) : wk === "panenka" ? los(1.2, 1.9) : rog ? los(0.2, 2.1) : los(0.2, 1.2), nosnik: wyk.id, zdarzenie: "gol" }); } gol = true; }
      else if (pk === "obrona") { m.staty.celne[i]++; m.staty.obrony[1 - i]++; ocena(m, gk?.id, 1, "obrona karnego"); ocena(m, wyk.id, -0.6, "karny obroniony"); sek.push({ x: X(99), y: wBramce(szansa(0.5)), hk: los(0.2, 1.4), nosnik: gk?.id, zdarzenie: "obrona" }); m.komentarz.unshift({ min: minTxt, typ: "karny", strona, tekst: tekstKarnegoObrona(G, fW, fB) }); m.wazne = { typ: "karny", strona, tekst: "Karny obroniony!" }; }
      else if (pk === "pudlo") { ocena(m, wyk.id, -0.7, "karny chybiony"); sek.push({ x: X(100), y: szansa(0.5) ? los(38, 44) : los(56, 62), h: 0.6, hk: los(1.5, 3.5), zdarzenie: "strzal" }); m.komentarz.unshift({ min: minTxt, typ: "karny", strona, tekst: tekstKarnegoPudlo(G, fW) }); m.wazne = { typ: "karny", strona, tekst: "Karny zmarnowany!" }; }
      else { ocena(m, wyk.id, -0.5, "karny — naruszenie przy wykonaniu"); m.wazne = { typ: "karny", strona, tekst: "Karny bez gola — rzut wolny pośredni!" }; } // naruszenie strzelca / partnera: wolny pośredni dla obrońców
      m.momentum += kier * 0.2;
    }
  } else if (rnd() < lamP * 0.05 / 0.07) {
    // ——— rzut wolny z dogodnej pozycji ———
    const wyk = wykonawca(s, atak, "wolne"), gk = bramkarz(s, obr);
    sek.push({ x: X(75), y: los(30, 70), nosnik: wyk?.id, zdarzenie: "wolny" });
    m.staty.faule[1 - i]++;
    if (wyk) {
      m.staty.strz[i]++; m.staty.xg[i] += 0.07;
      const mur = obr.klubId === s.mojKlub ? ({ maly: 1.15, normalny: 1, duzy: 0.85 }[s.taktyka.sfg?.mur ?? "normalny"]) : 1;
      const pGol = Math.max(0.02, Math.min(0.16, 0.07 * mur * (1 + (uMix(wyk, [["wolne", 0.8], ["dyst", 0.2]]) - uMix(gk, [["ref", 0.6], ["przed", 0.4]])) / 90)));
      const ww = wariantWolnego(G, wyk);
      if (rnd() < pGol) { m.staty.celne[i]++; const bl = G.szansa(szansaBleduBramkarza(m.poziom, gk, "wolny")); zapiszGol(s, m, atak, strona, wyk.id, undefined, "gol", minZap, minTxt, stripP(tekstGolaZWolnego(G, ww, formy(wyk))) + (bl && gk ? ` — ale ${opisBleduBramkarza(G, formy(gk), "wolny", m.poziom)}` : ""), kodAkcjiNaZywo({ rodzaj: "wolny", wariant: ww, blad: bl && !!gk })); if (bl && gk) { ocena(m, gk.id, -0.6, "błąd bramkarza przy golu"); pamiec(m, gk.id, -0.4, s, minTxt); } sek.push({ x: X(100), y: wBramce(true), h: 1.6, hk: los(1.9, 2.2), nosnik: wyk.id, zdarzenie: "gol" }); gol = true; }
      else if (szansa(0.4)) { m.staty.celne[i]++; m.staty.obrony[1 - i]++; ocena(m, gk?.id, 0.3, "obrona rzutu wolnego"); sek.push({ x: X(99), y: wBramce(true), h: 1.5, hk: los(1.4, 2.1), nosnik: gk?.id, zdarzenie: "obrona" }); m.komentarz.unshift({ min: minTxt, typ: "stały", strona, tekst: tekstWolnegoObrona(G, formy(wyk), gk ? formy(gk) : { M: "bramkarz", D: "bramkarza", N: "bramkarzem" }) }); m.staty.rozne[i]++; }
      else { const fk = sek[sek.length - 1], wx = 75 + 8.7, wy = fk.y + (50 - fk.y) * 0.3; // strzał w mur 9,15 m przed piłką → rykoszet
        sek.push({ x: X(wx), y: wy, h: 0.8, hk: 1.6 }); sek.push({ x: X(los(58, 70)), y: Math.max(3, Math.min(97, wy + los(-18, 18))), h: 2 }); if (szansa(0.5)) m.komentarz.unshift({ min: minTxt, typ: "stały", strona, tekst: tekstWolnegoMur(G, formy(wyk)) }); }
    }
  } else if (!przerwana && rnd() < lamP * 0.86 / SR_XG * (dziura ? 1.9 : 1)) {
    // ——— sytuacja z gry ———
    const r = rnd(); let acc = 0, syt = SYTUACJE[0];
    for (const t of SYTUACJE) { acc += t[1] * (okr === "skrzydla" && mojeAtak && t[0] === "glowka" ? 1.6 : 1); if (r < acc) { syt = t; break; } }
    const [rodz, , xgB0] = syt; let xgB = Math.min(0.7, xgB0 * (dziura ? 1.35 : 1));
    let st = wybierzZ(s, atak.naBoisku, (z) => ({ NAP: 5, POM: 2.2, OBR: rodz === "glowka" ? 2 : 0.6, BR: 0.02 })[z.poz] * (z.cechy?.includes("snajper") ? 1.6 : 1) * (1 + 0.5 * pew(z.id)) * Math.max(5, rodz === "glowka" ? u(z, "glow") * 0.6 + u(z, "skocz") * 0.4 : rodz === "dalekie" ? u(z, "dyst") : u(z, "wyk") * 0.55 + u(z, "bezP") * 0.25 + u(z, "opan") * 0.2)
      * (rodz === "glowka" ? wplywStylu(z).glowa : rodz === "dalekie" ? wplywStylu(z).dystans : wplywStylu(z).pole)); // 2.1.11: styl gry — te same wagi co mecz w tle
    const gk = bramkarz(s, obr);
    const kandA = atak.naBoisku.filter((x) => x !== st?.id);
    let asystent = wybierzZ(s, kandA, (z) => ({ NAP: 3, POM: 4, OBR: rodz === "glowka" ? 2.5 : 1.2, BR: 0.05 })[z.poz] * Math.max(5, rodz === "glowka" ? u(z, "dosr") : u(z, "podK") * 0.3 + u(z, "wizja") * 0.4 + u(z, "kreat") * 0.3) * wplywStylu(z).asysta);
    // ——— generator akcji: jak powstała ta sytuacja (od bramkarza, skrzydłem, kontra, długa piłka, pressing, błąd rywala…) ———
    const finisz = rodz as Finisz;
    const rywaleObr = obr.naBoisku.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "OBR");
    const akt = aktorzyZDruzyny(atak.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean), G, { strzelec: st, asystent, rywal: rywaleObr.length ? G.wez(rywaleObr) : undefined, rywalBramkarz: gk });
    const pressAtak = atak.klubId === s.mojKlub ? s.taktyka.pressing === "wysoki" : charakterTrenera(s, atak.klubId).styl === "pressing";
    const opisA = budujAkcje({ L: G, poziom: m.poziom, finisz, styl: stylGry, pressing: pressAtak, dziura, aktorzy: akt, bez: ["drybling"], pamiec: (m.akcjePam ??= []), minuta: m.min });
    { const tor = opisA.tor.filter((p) => !(sekStart > 0 && p.kto === "bramkarz")).map((p) => ({ x: X(p.v), y: p.y, h: p.h, nosnik: akt[p.kto]?.id }));
      if (tor.length) sek.splice(sekStart, sek.length - sekStart, ...tor); }
    const kPrzed = m.komentarz.length;
    // tor: podanie/dośrodkowanie → strzał
    if (stylGry === "skrzydla" && rodz !== "glowka" && szansa(0.6)) sek.push({ x: X(los(70, 82)), y: szansa(0.5) ? los(4, 12) : los(88, 96), nosnik: nosnik(["POM"]) });
    if (rodz === "glowka") sek.push({ x: X(los(82, 92)), y: szansa(0.5) ? los(4, 14) : los(86, 96), nosnik: asystent?.id });
    else if (rodz === "samnasam") sek.push({ x: X(los(68, 76)), y: los(30, 70), nosnik: asystent?.id });
    else sek.push({ x: X(los(66, 78)), y: los(20, 80), nosnik: asystent?.id });
    // decyzja zawodnika przy piłce (wg atrybutów i obrońcy naprzeciw): strzał, drybling albo podanie do lepiej ustawionego
    if (st && rodz !== "glowka") {
      const obronca = wybierzZ(s, obr.naBoisku, (z) => (z.poz === "OBR" ? 3 : z.poz === "POM" ? 1 : 0.1));
      const dry = uMix(st, [["dryb", 0.6], ["zwin", 0.2], ["przysp", 0.2]]), pod = uMix(st, [["podK", 0.6], ["dec", 0.4]]), strz = rodz === "dalekie" ? u(st, "dyst") : u(st, "wyk"), krycie = uMix(obronca, [["odb", 0.5], ["kryc", 0.3], ["ust", 0.2]]);
      const lepszy = wybierzZ(s, atak.naBoisku.filter((x) => x !== st!.id), (z) => (z.poz === "NAP" ? 3 : 1) * Math.max(5, at(z, "str")));
      if (rodz === "dalekie" && strz < 55 && pod > strz + 8 && lepszy && at(lepszy, "str") > strz + 5) { // słaby strzelec z dystansu wybiera podanie
        sek.push({ x: X(los(80, 88)), y: los(30, 70), nosnik: lepszy.id }); xgB = Math.min(0.7, xgB + 0.05);
        if (rnd() < 0.5) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: `👀 ${nz(s, st.id)} nie ryzykuje strzału z daleka — dogrywa do lepiej ustawionego ${nzD(s, lepszy.id)}.` });
        asystent = st; st = lepszy; // podający zostaje asystentem, strzela lepiej ustawiony
      } else if (dry > 58 && dry > krycie - 5 && rnd() < dry / 180 * wplywStylu(st).drybling) { // drybler idzie na obrońcę (2.1.11: styl „drybler” częściej)
        const udany = rnd() < 0.35 + (dry - krycie) / 120;
        sek.push({ x: X(los(78, 86)), y: los(25, 75), nosnik: st.id });
        xgB = Math.min(0.7, xgB * (udany ? 1.3 : 0.65));
        if (rnd() < 0.5) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: udany ? `🕺 ${nz(s, st.id)} zwodem mija ${obronca ? nzD(s, obronca.id) : "obrońcę"} i wchodzi w pole karne!` : `${nz(s, st.id)} próbuje minąć ${obronca ? nzD(s, obronca.id) : "obrońcę"}, ale ten nie daje się zwieść — strzał w tłoku.` });
      }
    }
    const sx = rodz === "dalekie" ? los(68, 78) : rodz === "samnasam" ? los(86, 92) : rodz === "glowka" ? los(89, 95) : los(80, 90);
    const sy = rodz === "dalekie" ? los(25, 75) : los(36, 64);
    sek.push({ x: X(sx), y: sy, h: rodz === "glowka" ? 2.4 : 0, nosnik: st?.id, zdarzenie: "strzal" });
    m.staty.strz[i]++; m.staty.xg[i] += xgB;
    dotknij(m, asystent?.id); dotknij(m, st?.id);
    // skuteczność: sytuacja sam na sam — wykończenie + OPANOWANIE vs „jeden na jeden” bramkarza; główka — gra głową vs przedpole;
    // z dystansu — strzał z dystansu vs refleks
    const atS = !st ? 40 : rodz === "samnasam" ? uMix(st, [["wyk", 0.5], ["opan", 0.5]]) : rodz === "glowka" ? uMix(st, [["glow", 0.7], ["skocz", 0.3]]) : rodz === "dalekie" ? u(st, "dyst") : uMix(st, [["wyk", 0.75], ["opan", 0.25]]);
    const obG = rodz === "samnasam" ? uMix(gk, [["jeden", 0.6], ["ref", 0.4]]) : rodz === "glowka" ? uMix(gk, [["przed", 0.4], ["chwyt", 0.3], ["ref", 0.3]]) : uMix(gk, [["ref", 0.7], ["reka", 0.3]]);
    const fGK = Math.max(0.7, Math.min(1.35, 1 + (atS - obG) / 110));
    const pGol = Math.min(0.75, xgB * fGK);
    const nazwaSyt = { dalekie: "uderzenie z dystansu", pole: "strzał z pola karnego", samnasam: "sam na sam", glowka: "główka po dośrodkowaniu" }[rodz];
    if (st && rnd() < pGol) {
      m.staty.celne[i]++;
      // gol nieuznany: spalony / faul (VAR w Ekstraklasie i I lidze, niżej decyzja asystenta)
      const bs = m.var ? null : bledySpalonegoMeczu(s, m); // klasa A/B/C: sam sędzia, asystenci społeczni z klubów → więcej pomyłek
      const nieuznany = szansa(m.var ? 0.07 : bs ? bs.nieuznany : 0.035);
      if (nieuznany) {
        const nu = golNieuznany(kSedz(s, m, G), formy(st)); // spalony na styk, ręka, faul w ataku… (VAR tylko tam, gdzie jest)
        if (nu.spalony) m.staty.spalone[i]++;
        const cmV = nu.spalony ? marginesGoluZeSpalonego(rnd, m.var) : 0;
        sek.push({ x: X(100), y: wBramce(), h: los(0, 1), hk: los(0.2, 1.8), nosnik: st.id, zdarzenie: "spalony", ...(nu.spalony ? { spal: { linia: X(los(80, 88)), nap: X(los(80, 88)), cm: cmV, gwizdek: true } } : {}) });
        const dv = m.var ? decyzjaVar({ kategoria: "gol", powod: powodZNieuznania(nu.powod), zmiana: true }) : null; // P19: przegląd (OFR / tylko z wozu)
        if (dv) zapiszVar(m, dv, minZap, atak.klubId, st.id); else dolicz(m, DOLICZ.golNieuznany);
        m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: nu.tekst + (dv ? dopisekVar(dv) : "") });
        if (nu.spalony && m.var && !m.tlo) m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: `📏 Linie VAR na powtórce: ${cmV} cm spalonego — ${cmV <= 10 ? "dosłownie czubek buta" : cmV <= 30 ? "ramię przed obrońcą" : "wyraźnie przed linią"}.` });
        m.wazne = { typ: "var", strona, tekst: "Gol nieuznany!" };
      } else {
        const samo = szansa(0.022);
        const sid = samo ? (wybierzZ(s, obr.naBoisku, (z) => (z.poz === "OBR" ? 3 : 0.2))?.id ?? st.id) : st.id;
        // błąd bramkarza (częstszy w niższych ligach) — ten sam gol, inna historia
        const blad = !samo && rodz !== "samnasam" && !!gk && G.szansa(szansaBleduBramkarza(m.poziom, gk, finisz));
        const asG = samo ? undefined : szansa(0.75) ? asystent?.id : undefined;
        zapiszGol(s, m, atak, strona, sid, asG, samo ? "samoboj" : "gol", minZap, minTxt,
          samo ? `⚽ GOL SAMOBÓJCZY! ${nz(s, sid)} niefortunnie pakuje piłkę do własnej siatki` : `⚽ GOOOL! ${nz(s, st.id)} — ${nazwaSyt}${asG ? ` (asysta: ${nz(s, asG)})` : ""}${blad && gk ? `, ale to prezent: ${opisBleduBramkarza(G, formy(gk), finisz, m.poziom)}` : ""}`,
          samo ? undefined : kodAkcjiNaZywo({ rodzaj: "zGry", budowa: opisA.budowa, finisz, asystent: asG, blad: blad && !!gk }));
        if (blad && gk) { ocena(m, gk.id, -0.7, "błąd bramkarza przy golu"); pamiec(m, gk.id, -0.5, s, minTxt); if (G.szansa(0.6)) m.komentarz.unshift({ min: minTxt, typ: "akcja", strona: strona === "dom" ? "gosc" : "dom", tekst: `🧤 ${komentarzBledu(G, formy(gk), m.poziom)}` }); }
        if (m.var && losVar(`${kluczVar(s, m)}|golS|${minZap}|${sid}`, CZESTOSC_VAR.golSprawdzony)) { // P19: sprawdzenie gola bez zmiany decyzji
          const dv = decyzjaVar({ kategoria: "gol", powod: powodNieuznania(`${kluczVar(s, m)}|golS|${minZap}|${sid}`), zmiana: false }); zapiszVar(m, dv, minZap, atak.klubId, sid);
          m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: `📺 ${dv.opis.replace(/^VAR · [^:]+: /, "Sprawdzenie VAR: ")}.` });
        }
        else if (bs && szansa(bs.spalonyUznany)) m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: golUznanySporny(kSedz(s, m, G), formy(st)) ?? "🚩 Protesty!" });
        else if (!m.var && !bs && G.szansa(0.04)) m.komentarz.unshift({ min: minTxt, typ: "akcja", strona, tekst: golUznanySporny(kSedz(s, m, G), formy(st)) ?? "" });
        { const rog = szansa(0.4); sek.push({ x: X(100), y: wBramce(rog), h: rodz === "glowka" ? 0.4 : los(0, 0.8), hk: rodz === "glowka" ? los(0.4, 2) : rog ? los(0.15, 2.15) : los(0.15, 1.3), nosnik: st.id, zdarzenie: "gol" }); }
        gol = true;
      }
    } else if (st) {
      const celny = rnd() < 0.225 + xgB * 0.8; // 2.1.19 (kalibracja): strzały celne Ekstraklasy 8,78 ± 2,2 na mecz (ekstraklasa.org 2024/25; było ~10,7)
      const slupek = !celny && szansa(0.07);
      if (celny) { m.staty.celne[i]++; m.staty.obrony[1 - i]++; ocena(m, gk?.id, 0.18 + xgB, "obrona strzału"); ocena(m, st.id, 0.05, "strzał celny"); sek.push({ x: X(99), y: wBramce(szansa(0.3)), h: los(0, 0.8), hk: los(0.2, 1.9), nosnik: gk?.id, zdarzenie: "obrona" }); if (szansa(0.45)) m.staty.rozne[i]++; }
      else if (slupek) { m.staty.slupki[i]++; { const go = szansa(0.3); sek.push({ x: X(100), y: go ? los(46, 54) : szansa(0.5) ? SLUPKI_Y[0] - 0.2 : SLUPKI_Y[1] + 0.2, h: 0.5, hk: go ? 2.44 : los(0.3, 2.2), zdarzenie: "slupek" }); } }
      else { const nad = szansa(0.4); sek.push({ x: X(100), y: nad ? los(42, 58) : szansa(0.5) ? los(30, 43.5) : los(56.5, 70), h: los(0, 1.5), hk: nad ? los(2.7, 4.5) : los(0.2, 2), zdarzenie: "strzal" }); }
      m.staty.strzaly.push({ x: X(sx), y: sy, strona, gol: false, xg: xgB, kto: st.id, celny });
      if (xgB >= 0.3 || slupek || szansa(0.5)) m.komentarz.unshift({ min: minTxt, typ: "akcja", strona, tekst: slupek ? G.wez([`🥅 SŁUPEK! ${nz(s, st.id)} obija obramowanie bramki!`, `🥅 Słupek! ${nz(s, st.id)} był o centymetry od gola!`, `🥅 Piłka po strzale ${nz(s, st.id)} odbija się od słupka i wraca w pole!`, `🥅 Obramowanie ratuje bramkarza — ${nz(s, st.id)} trafia w słupek!`, `🥅 Aluminium! ${nz(s, st.id)} uderza, piłka dzwoni o słupek!`]) : celny
        ? wybierz([`${nz(s, st.id)} — ${nazwaSyt}… ${gk ? nz(s, gk.id) : "bramkarz"} broni!`, `Groźnie! ${nz(s, st.id)} — ${nazwaSyt}, piłkę paruje ${gk ? nz(s, gk.id) : "bramkarz"}.`, `${gk ? nz(s, gk.id) : "Bramkarz"} na posterunku po strzale ${nzD(s, st.id)}.`])
        : wybierz([`${nz(s, st.id)} — ${nazwaSyt}, ale niecelnie.`, `Uderzenie ${nzD(s, st.id)} nad poprzeczką.`, `${nz(s, st.id)} strzela obok bramki — było blisko!`]) });
      if (xgB >= 0.3 && !celny) ocena(m, st.id, -0.2, "zmarnowana sytuacja");
      m.momentum += kier * 0.12;
    }
    // opis budowy akcji — zawsze przy golu / anulowanym golu, czasem przy groźnej sytuacji (wstawiony przed wynikiem akcji)
    { const nowe = m.komentarz.length - kPrzed, wazny = gol || m.wazne?.typ === "var";
      if (wazny || (xgB >= 0.3 ? G.szansa(0.45) : G.szansa(0.12))) m.komentarz.splice(Math.max(0, nowe), 0, { min: minTxt, typ: "akcja", strona, tekst: `🔁 ${opisA.tekst}`, akcja: opisA.budowa }); }
  } else {
    // ——— akcja bez strzału: strata, aut, rożny, spalony ———
    const r = rnd();
    if (r < 0.1) {
      m.staty.rozne[i]++;
      const wr = wykonawca(s, atak, "rozne"); const ta = sfgLive(s, m, atak.klubId), tb = sfgLive(s, m, obr.klubId); // sesja 6 P32: plan SFG obu drużyn (gracz i AI) — jak w meczu symulowanym
      sek.push({ x: X(100), y: szansa(0.5) ? 0 : 100, nosnik: wr?.id, zdarzenie: "rozny" });
      // rzut rożny: wykonawca + główki (gra głową, skoczność) vs obrona rywala i bramkarz (przedpole, chwytanie); wariant i krycie
      const glowkarz = wybierzZ(s, atak.naBoisku.filter((x) => x !== wr?.id), (z) => (z.poz === "BR" ? 0 : z.poz === "POM" ? 0.6 : 1.5) * Math.max(5, uMix(z, [["glow", 0.6], ["skocz", 0.4]])) ** 2 * wagaGlowkiBudowy(z, true) * wplywStylu(z).glowa); // wysocy stoperzy idą pod bramkę rywala
      const obronca = wybierzZ(s, obr.naBoisku, (z) => (z.poz === "OBR" ? 2 : z.poz === "BR" ? 0 : 0.5) * Math.max(5, uMix(z, [["glow", 0.6], ["skocz", 0.4]])));
      const gk = bramkarz(s, obr);
      let f = 1 + (uMix(glowkarz, [["glow", 0.6], ["skocz", 0.4]]) - uMix(obronca, [["glow", 0.5], ["skocz", 0.3], ["kryc", 0.2]])) / 40 + (u(wr, "rozne") - uMix(gk, [["przed", 0.6], ["chwyt", 0.4]])) / 60;
      if (ta?.rozne === "krotko") f *= 0.7; else if (ta?.rozne === "daleki") f *= 1.05; else if (ta?.rozne === "bliski") f *= 1 + (u(wr, "rozne") - 55) / 150;
      if (tb?.obronaRoznych === "strefowe") f *= 0.95; else if (tb?.obronaRoznych === "indywidualne") f *= 1 - (u(obronca, "kryc") - 50) / 200;
      const pG = Math.max(0.006, Math.min(0.06, 0.022 * f));
      const wRoz = wariantRoznego(G, ta?.rozne); // wariant rożnego: ustawienie gracza albo wybór AI
      // sesja 6 G6-41: krótko rozegrany rożny (~18%, Premier League) — krótkie podanie przy narożniku do kolegi przed dośrodkowaniem;
      // tylko sposób w sekwencji (mecz 3D), bez losowania silnika i bez zmiany szansy gola
      if (krotkiRoznyLive(s, m, atak.klubId, `${m.dom.klubId}|${m.gosc.klubId}|${m.polowa}|${m.min}|${m.staty.rozne[i]}`)) {
        const krotki = atak.naBoisku.find((id) => id !== wr?.id && id !== glowkarz?.id && s.zawodnicy[id]?.poz !== "BR");
        const yR = sek[sek.length - 1]?.y ?? 0;
        if (krotki) sek.push({ x: X(95), y: yR < 50 ? 9 : 91, nosnik: krotki });
      }
      if (glowkarz && rnd() < pG * 1.8) {
        m.staty.strz[i]++; m.staty.xg[i] += pG;
        sek.push({ x: X(los(88, 94)), y: los(40, 60), h: 2.4, nosnik: glowkarz.id, zdarzenie: "strzal" });
        if (rnd() < 0.55) {
          m.staty.celne[i]++;
          zapiszGol(s, m, atak, strona, glowkarz.id, wr?.id, "gol", minZap, minTxt, stripP(tekstGolaZRoznego(G, wRoz, wr ? formy(wr) : null, formy(glowkarz))), kodAkcjiNaZywo({ rodzaj: "rozny", wariant: wRoz, asystent: wr?.id }));
          sek.push({ x: X(100), y: wBramce(), h: 2.2, hk: los(0.4, 2), nosnik: glowkarz.id, zdarzenie: "gol" }); gol = true;
          if ((glowkarz.wzrost ?? 0) >= 189 && rnd() < 0.45) m.komentarz.unshift({ min: minTxt, typ: "akcja", strona, tekst: `📏 ${nz(s, glowkarz.id)} wygrał pojedynek w powietrzu — ${glowkarz.wzrost} cm wzrostu robią swoje.` });
          else if ((glowkarz.wzrost ?? 200) <= 175 && rnd() < 0.45) m.komentarz.unshift({ min: minTxt, typ: "akcja", strona, tekst: `📏 Ma tylko ${glowkarz.wzrost} cm, a ${nz(s, glowkarz.id)} wyskoczył najwyżej ze wszystkich!` });
        } else { m.staty.celne[i]++; m.staty.obrony[1 - i]++; ocena(m, gk?.id, 0.2, "obrona po stałym fragmencie"); sek.push({ x: X(99), y: wBramce(), h: 2, hk: los(0.5, 2), nosnik: gk?.id, zdarzenie: "obrona" }); if (szansa(0.5)) m.komentarz.unshift({ min: minTxt, typ: "stały", strona, tekst: tekstObronyRoznego(G, wRoz, formy(glowkarz), gk ? formy(gk) : { M: "bramkarz", D: "bramkarza", N: "bramkarzem" }) }); }
      } else { sek.push({ x: X(92), y: los(40, 60), h: 2.5 }); sek.push({ x: X(78), y: los(30, 70) }); }
    }
    else if (r < 0.235) {
      // podanie za linię obrony — spalony liczony z pozycji (blok rywala, zgranie obrońców, timing napastnika; engine/silnikSymulacja/spalony)
      const nap = wybierzZ(s, atak.naBoisku, (z) => (z.poz === "NAP" ? 4 : z.poz === "POM" ? 1 : 0.05) * Math.max(10, u(z, "przysp") * 0.5 + u(z, "ust") * 0.5) * wplywStylu(z).pole);
      const blokO = (m.blok ??= { dom: blokDruzyny(s, m.dom, m.gd - m.gg, m.min), gosc: blokDruzyny(s, m.gosc, m.gg - m.gd, m.min) })[strona === "dom" ? "gosc" : "dom"];
      const os = ocenSpalonego({ napastnik: nap, obroncy: obr.naBoisku.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "OBR"), blok: blokO, obsada: m.var ? "var" : bledySpalonegoMeczu(s, m) ? "klubowy" : "asystent" });
      const pk = { x: X(os.napV), y: los(28, 72), nosnik: nap?.id, spal: { linia: X(os.liniaV), nap: X(os.napV), cm: os.cm, gwizdek: os.gwizdek } };
      m.spalonyTeraz = { ...os, min: m.min, strona };
      if (os.gwizdek) { m.staty.spalone[i]++; sek.push({ ...pk, zdarzenie: "spalony" }); }
      else {
        sek.push(pk);
        // puszczony spalony albo dobrze złamana linia: napastnik za plecami obrońców — czasem kończy się strzałem
        if (nap && szansa(os.spalony ? 0.35 : 0.06)) { m.staty.strz[i]++; const xs = os.spalony ? 0.3 : 0.25; m.staty.xg[i] += xs; dotknij(m, nap.id);
          sek.push({ x: X(los(86, 92)), y: los(38, 62), nosnik: nap.id, zdarzenie: "strzal" });
          if (rnd() < xs * Math.max(0.7, Math.min(1.3, 1 + (uMix(nap, [["wyk", 0.5], ["opan", 0.5]]) - uMix(bramkarz(s, obr), [["jeden", 0.6], ["ref", 0.4]])) / 110))) {
            m.staty.celne[i]++; zapiszGol(s, m, atak, strona, nap.id, undefined, "gol", minZap, minTxt, `⚽ GOOOL! ${nz(s, nap.id)} — sam na sam po podaniu za linię obrony${os.spalony ? " (a był spalony!)" : ""}`, kodAkcjiNaZywo({ rodzaj: "zGry", budowa: "prostopadla", finisz: "samnasam" }));
            sek.push({ x: X(100), y: wBramce(), h: 0.2, hk: los(0.2, 1.4), nosnik: nap.id, zdarzenie: "gol" }); gol = true;
          } else { m.staty.obrony[1 - i]++; m.staty.celne[i]++; sek.push({ x: X(99), y: wBramce(), hk: los(0.2, 1.6), nosnik: bramkarz(s, obr)?.id, zdarzenie: "obrona" }); }
        }
      }
      if (nap && !m.tlo) { const t = opisSpalonego(os, nz(s, nap.id), dopKlubu(s.kluby[obr.klubId].nazwa)); if (t && (os.blad || rnd() < 0.3)) m.komentarz.unshift({ min: minTxt, typ: os.blad ? "var" : "akcja", strona, tekst: t }); }
    }
    else if (r < 0.375) sek.push({ x: X(los(40, 75)), y: szansa(0.5) ? 0 : 100, zdarzenie: "aut" });
    else sek.push({ x: X(los(55, 75)), y: los(15, 85), nosnik: nosnik(["POM", "NAP"]) });
    // sytuacja sporna bez gwizdka (apel o karnego, ręka, spalony na styk; VAR tylko tam, gdzie jest) — czysto opisowa
    if (G.szansa(0.0065)) {
      const atk = wybierzZ(s, atak.naBoisku, (z) => (z.poz === "NAP" ? 4 : z.poz === "POM" ? 1.5 : 0.2));
      const sp = sytuacjaSporna(kSedz(s, m, G), atk ? formy(atk) : { M: "napastnik", D: "napastnika", N: "napastnikiem" }, dopKlubu(s.kluby[atak.klubId].nazwa));
      m.komentarz.unshift({ min: minTxt, typ: sp.typ, strona, tekst: sp.tekst });
      if (sp.typ === "var") { const odw = /monitorze/.test(sp.tekst); zapiszVar(m, decyzjaVar({ kategoria: "karny", powod: odw ? "karnyOdwolany" : "faulWPolu", zmiana: odw, skutek: odw ? "karny odwołany" : undefined }), minZap, atak.klubId, atk?.id ?? ""); } // P19: sytuacja sporna — sprawdzenie / OFR
      if (!prowadziGracz(s, atak.klubId) && G.szansa(0.4)) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: tekstTrenera(s, charakterTrenera(s, atak.klubId), "decyzja", G) });
    }
    if (szansa(0.04)) m.komentarz.unshift({ min: minTxt, typ: "kibice", tekst: wybierzFraze(m, [
      `📣 Kibice ${dopKlubu(s.kluby[m.dom.klubId].nazwa)} niosą drużynę dopingiem.`, "🎵 Z trybun słychać przyśpiewki.", `Spokojniejszy fragment — ${s.kluby[atak.klubId].nazwa} rozgrywa piłkę w środku pola.`,
      "Gwizdy trybun po decyzji sędziego.", m.poziom >= 7 ? "Piłka wylądowała za płotem — chwila przerwy, zanim ktoś ją odrzuci." : "Kamera pokazuje ławkę rezerwowych — trener daje wskazówki."]) });
  }
  // kontratak w tej samej minucie po stracie (pressing, dziura, otwarta drużyna) — szybki atak 3–4 podaniami
  const ostP = sek[sek.length - 1];
  if (!gol && (przerwana || !ostP.zdarzenie) && szansa((przerwana ? 0.35 : 0.12) * (atak.nastawienie === "ofensywne" ? 1.6 : 1))) {
    const Xo = (v: number) => (strona === "dom" ? 100 - v : v), j = 1 - i;
    const kand = (l: Pozycja[]) => wybierzZ(s, obr.naBoisku, (z) => (l.includes(z.poz) ? 3 : 0.3) * Math.max(10, u(z, "szyb") * 0.5 + u(z, "przysp") * 0.5))?.id;
    sek.push({ x: Xo(los(38, 50)), y: los(20, 80), nosnik: kand(["POM"]) }, { x: Xo(los(62, 72)), y: los(15, 85), nosnik: kand(["POM", "NAP"]) }, { x: Xo(los(80, 88)), y: los(30, 70), nosnik: kand(["NAP"]) });
    if (szansa(0.5)) { m.staty.strz[j]++; m.staty.xg[j] += 0.06; sek.push({ x: Xo(100), y: szansa(0.5) ? los(30, 43.5) : los(56.5, 70), h: los(0, 1.2), hk: los(0.3, 2.5), zdarzenie: "strzal" }); }
    if (szansa(0.4)) { const kz = (id?: string) => (id ? formy(s.zawodnicy[id]) : { M: "pomocnik", D: "pomocnika", N: "pomocnikiem" }), p1 = kz(sek[sek.length - 3]?.nosnik), p3 = kz(sek[sek.length - 1]?.nosnik ?? sek[sek.length - 2]?.nosnik);
      m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: `⚡ ${G.wez([`Kontra ${dopKlubu(s.kluby[obr.klubId].nazwa)}! Trzy szybkie podania i już są pod polem karnym.`, `${p1.M} przejmuje piłkę i natychmiast szuka ${p3.D} — kontra!`, `Szybkie przejście ${dopKlubu(s.kluby[obr.klubId].nazwa)}: ${p1.M} prowadzi piłkę przez środek, obrońcy wracają sprintem.`, `Kontratak! ${p3.M} pędzi na bramkę, za nim tylko jeden obrońca.`, `Strata w ataku i od razu odpowiedź — ${p1.M} zagrywa w tempo do ${p3.D}.`])}` }); }
  }
  } // akcjaMinuty
  // posiadanie z liczby podań obu drużyn w minucie (rywal też rozgrywa, zanim straci piłkę)
  // 2.1.19 (kalibracja, sesja 3): posiadanie ze skłonności drużyn — przewaga w meczu (pD), nastawienie, wynik (goniący trzyma piłkę) i styl meczu
  // (rozrzut z ziarna meczu); dawny model z podań jednej akcji dawał prawie zawsze 45–55%. Wzorzec: mecze z posiadaniem > 60% jednej drużyny
  // 56 ± 25% (FIFA, MŚ 2022 — wzorce3d sesji 4). Tylko statystyka (gole i akcje bez zmian). MODEL: współczynniki.
  { const NAST: Record<string, number> = { autobus: -0.09, obronne: -0.045, zrownowazone: 0, ofensywne: 0.045 };
    m.posStyl ??= (rnd() + rnd() + rnd() - 1.5) * POS_KAL.styl;
    const roz = Math.max(-2, Math.min(2, m.gd - m.gg));
    const t = Math.max(0.22, Math.min(0.78, 0.5 + POS_KAL.przewaga * (pD - 0.5) + m.posStyl + (NAST[m.dom.nastawienie] ?? 0) - (NAST[m.gosc.nastawienie] ?? 0) - POS_KAL.wynik * roz));
    m.staty.posD += 10 * (b2m ? b2m.posiadanie() : t); m.staty.posN += 10; }
  for (const p of sek) dotknij(m, p.nosnik);
  { const c = (m.cieplo ??= { dom: Array(96).fill(0), gosc: Array(96).fill(0) }); const arr = strona === "dom" ? c.dom : c.gosc;
    for (const p of sek) { const gx = Math.max(0, Math.min(11, Math.floor(p.x / 8.34))), gy = Math.max(0, Math.min(7, Math.floor(p.y / 12.5))); (b2m && p.nosnik ? (m.dom.naBoisku.includes(p.nosnik) ? c.dom : c.gosc) : arr)[gy * 12 + gx]++; } }
  ruchZawodnikow(m, sek); // heatmapy zawodników (engine/realizmMeczu)
  if (!m.tlo) uzupelnijFizyke(s, sek); // fizyka zagrań (rodzaj, prędkość, rotacja) dla piłki w 3D — engine/silnikSymulacja
  { const z = sek.find((p) => p.zdarzenie === "gol" || p.zdarzenie === "slupek" || p.zdarzenie === "obrona" || p.zdarzenie === "karny");
    if (z && sek.length > 1) { (m.skroty ??= []).push({ min: minTxt, tekst: m.komentarz.find((c) => c.min === minTxt && (c.typ === "gol" || c.typ === "akcja" || c.typ === "karny"))?.tekst ?? (z.zdarzenie === "gol" ? "Gol!" : "Groźna akcja"), sek: sek.map((p) => ({ ...p })), gol: z.zdarzenie === "gol" }); if (m.skroty.length > 14) m.skroty = [...m.skroty.filter((x) => x.gol), ...m.skroty.filter((x) => !x.gol).slice(-6)]; } }
  m.sekwencja = sek;
  const ost = sek[sek.length - 1];
  m.pilka = { x: Math.max(0, Math.min(100, ost.x)), y: Math.max(0, Math.min(100, ost.y)), strona };
  // ——— faule i kartki ———
  const sL = sedziaNaZywo(s, m); wstepSedziegoNaZywo(s, m, wstepNaZywo); // profil sędziego (generatorSedziow): kartki, karne, korzyść
  for (const [z, j] of [[m.dom, 0], [m.gosc, 1]] as [ZespolLive, number][]) {
    const moje = z.klubId === s.mojKlub;
    const mn = moje && okr === "spokojnie" ? 0.5 : moje && okr === "pressing" ? 1.3 : 1;
    const fRyw = mnoznikFauliRywala((z === m.dom ? m.gosc : m.dom).naBoisku.map((id) => s.zawodnicy[id])); // 2.1.11: dryblerzy rywala wymuszają faule (ten sam mnożnik co mecz w tle)
    const faulTeraz = !b2m && szansa(0.13 * mn * sL.faule * fRyw); let kartkaZaFaul = false;
    if (faulTeraz) m.staty.faule[j]++; else if (!b2m) { const kk = komentarzKorzysci(s, sL, (z === m.dom ? m.gosc : m.dom).klubId, `${m.polowa}|${m.min}`); if (kk) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: kk }); }
    if (!z.naBoisku.length) continue;
    const czasMn = prowadziGracz(s, z.klubId) ? (okr === "czas" ? KARTKI_GRY_NA_CZAS : 1) : graNaCzasAI(charakterTrenera(s, z.klubId), z === m.dom ? m.gd - m.gg : m.gg - m.gd, m.min) ? KARTKI_GRY_NA_CZAS : 1; // P36: Przepis 12.3 — AI tak samo jak okrzyk gracza
    const temp = temperaturaMeczu(`${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}`); // rozrzut kartek między meczami (sędzia, stawka)
    // 2.1.10: charakter — średni mnożnik zawodników na boisku (jak suma szans indywidualnych w meczu w tle) i waga wyboru ukaranego
    const chMn = z.naBoisku.reduce((a, id) => a + (s.zawodnicy[id] ? mnoznikKartekCharakteru(s.zawodnicy[id]) * wplywStylu(s.zawodnicy[id]).kartki : 1), 0) / z.naBoisku.length * fRyw; // 2.1.11: + styl gry i faule wymuszane przez rywala
    const kTz = kartkiLive(s, m, z === m.dom ? "dom" : "gosc"); // sesja 6 P42/P31: kapitan, frustracja po straconym golu, krycie indywidualne
    if (!b2m && szansa(0.0175 * zSzczebla(KAL.kartkiNaZywo.zolteSzczebla, m.poziom) * temp * mn * czasMn * sL.kartki(z.klubId) * chMn * kTz)) {
      const id = wybierzZ(s, z.naBoisku, (p) => (z.zolte.includes(p.id) ? KAL.kartkiNaZywo.ostroznoscPoZoltej : 1) * (p.cechy?.includes("nerwowy") ? 1.55 : 1) * (p.cechy?.includes("profesjonalista") ? 0.8 : 1) * mnoznikKartekCharakteru(p) * wplywStylu(p).kartki * (p.poz === "OBR" || p.poz === "POM" ? 1.3 : p.poz === "BR" ? 0.15 : 1)
        * (0.75 + u(p, "agr") / 200) * (1.29 - u(p, "temper") / 200) * (1.168 - u(p, "sport") / 333))!.id;
      // P8 (Przepis 12): pełna lista powodów napomnień — ten sam model co mecz symulowany (engine/przepisyIfab/sytuacje)
      const roz = z === m.dom ? m.gd - m.gg : m.gg - m.gd;
      const pk = powodZoltej(`ifab|kartka|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}|${m.min}|${id}`, { prowadziKoncowka: roz > 0 && m.min >= 70 });
      const powodK = moje && okr === "czas" && szansa(0.4) ? "gra na czas" : pk.tekst;
      if (pk.faul && powodK !== "gra na czas") { faulPrzedKartka(s, m, z); kartkaZaFaul = true; }
      dajKartke(s, m, z, id, minZap, minTxt, "zolta", powodK);
      if (pk.faul && powodK !== "gra na czas" && kartkaPoKorzysci(`ifab|kor|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${minZap}|${id}`, sL.korzysc)) { // P6 (Przepis 5.3)
        const fz = z === m.dom ? m.gosc : m.dom; const tk = tekstKartkiPoKorzysci(dopKlubu(s.kluby[fz.klubId].nazwa));
        (m.przepisy ??= []).push({ min: minZap, klubId: fz.klubId, zawodnikId: id, opis: tk }); m.komentarz.unshift({ min: minTxt, typ: "info", strona: fz === m.dom ? "dom" : "gosc", tekst: `👐 Sędzia puścił korzyść — ${tk}.` });
      }
    } else if (!b2m && szansa(KAL.kartkiNaZywo.czerwonaNaMinute * zSzczebla(KAL.kartki.czerwoneSzczebla, m.poziom) * temp * mn * sL.kartki(z.klubId) * chMn * kTz)) {
      faulPrzedKartka(s, m, z);
      const czerw = wybierzZ(s, z.naBoisku, (p) => (p.cechy?.includes("nerwowy") ? 1.5 : 1) * mnoznikKartekCharakteru(p) * (p.poz === "OBR" || p.poz === "POM" ? 1.3 : p.poz === "BR" ? 0.15 : 1))?.id ?? wybierz(z.naBoisku);
      const pc = powodCzerwonej(`ifab|kartka|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}|${m.min}|${czerw}`); kartkaZaFaul = pc.faul; // P8 (Przepis 12): powody wykluczenia
      dajKartke(s, m, z, czerw, minZap, minTxt, "czerwona", pc.tekst);
    }
    if (faulTeraz || kartkaZaFaul) opiekaPoFauluLive(s, m, z, kartkaZaFaul, minZap, minTxt); // P13–P14 / Law 5.3: opieka po prawdziwym faulu
    // zgubiony but (IFAB 4: gra do najbliższej przerwy w grze) — hasz zamiast losowania, by nie przesuwać strumienia RNG meczu
    if (z.naBoisku.length && u01Sprzetu(`but|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${minTxt}|${z.klubId}`) < 0.0007) { const zz = s.zawodnicy[z.naBoisku[h32Sprzetu(`${minTxt}|${z.klubId}`) % z.naBoisku.length]]; if (zz) m.komentarz.unshift({ min: minTxt, typ: "akcja", tekst: zgubionyBut(zz.nazwisko, `${m.dom.klubId}|${minTxt}|${zz.id}`) }); }
    // urazy
    // 2.1.22 (sesja 2): jedna ścieżka urazów z zagrajMecz (urazyMeczu.ts) — ta sama szansa na mecz (meczBaza × aura × boisko ×
    // szczebel × sztab medyczny) rozłożona na 90 minut, ten sam wybór poszkodowanego i ta sama szansa ciężkiego urazu
    if (z.naBoisku.length && minutaRegulaminowa(m.polowa, m.min) && szansa(szansaUrazuNaMinute(szansaUrazuDruzyny(s, z.klubId, mnoznikUrazowMeczu(s, m.dom.klubId, m.gosc.klubId, m.realizm?.pogoda?.gole ?? 1, m.realizm?.pogoda?.kontuzje ?? 1))))) {
      const id = wybierzZ(s, z.naBoisku, (p) => wagaPoszkodowanego(s, p, m.dom.klubId))!.id;
      const ur = urazMeczowy(s, s.zawodnicy[id], z.klubId, s.kluby[m.dom.klubId]?.murawa); // 2.1.20: jedna funkcja z zagrajMecz (drobne 1–3 dni, ciężkość wg szczebla; murawa gospodarza)
      const tyg = Math.max(1, Math.ceil(ur.dni / 7)), opis = ur.typ;
      m.urazy.push({ min: minZap, klubId: z.klubId, id, tyg, dni: ur.dni, opis, ...czasMinuty(m.polowa, m.min) });
      const gra = ur.dni <= 3; // 2.1.20: drobny uraz (1–3 dni) — dogrywa mecz po opatrzeniu (jak w zagrajMecz), pauza po meczu
      m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: j ? "gosc" : "dom", tekst: `🚑 ${nz(s, id)} leży na murawie, wbiega masażysta — ${opis}.${gra ? " Po opatrzeniu wraca do gry." : moje ? " Trzeba zrobić zmianę!" : ""}` });
      rzutPoUrazieLive(s, m, z, id, minZap, minTxt); // P1 (Przepis 8.2): uraz bez przewinienia → rzut sędziowski
      dolicz(m, DOLICZ.uraz);
      if (gra) { /* gra dalej */ } else if (!zmieniaGracz(s, m, z.klubId)) (m.zmianyAIPo ??= []).push({ sd: j ? "gosc" : "dom", id, min: m.min + 1 }); // zmiana po opatrzeniu (minutę później)
      else { const zz = s.zawodnicy[id]; if (zz) zz.kondycja = Math.min(zz.kondycja, 35); m.wazne = { typ: "uraz", strona: j ? "gosc" : "dom", id, tekst: `${nz(s, id)} kontuzjowany — zrób zmianę` }; }
    }
  }
  // zmęczenie (pressing i tempo kosztują więcej sił)
  for (const z of [m.dom, m.gosc]) {
    const moje = z.klubId === s.mojKlub;
    const intens = (moje ? efektLive(s, m, z).zmeczenie + (okr === "pressing" ? 0.25 : okr === "naprzod" ? 0.1 : 0) : 1) * zmeczenieLive(s, m, z === m.dom ? "dom" : "gosc"); // sesja 6: instrukcje (pressing na sygnał, powrót)
    // 2.1.22: wspólne zmęczenie z zagrajMecz (zmeczenieMeczu.ts) — 90 minut regulaminowych, z murawą i sztabem; przerwa wliczona
    if (minutaRegulaminowa(m.polowa, m.min)) for (const id of z.naBoisku) { const p = s.zawodnicy[id]; if (p) p.kondycja = Math.max(25, p.kondycja - spadekNaMinute(los(12, 22), mnoznikZmeczenia(s, p, z.klubId, s.kluby[m.dom.klubId]?.murawa, intens))); } // 2.1.11: styl (box-to-box szybciej, lis wolniej)
  }
  // sesja 6 P37: kontrtaktyka — trener AI odpowiada na zmianę ustawienia rywala po kilku minutach (bystrość, kształt)
  kontrTaktykaLive(s, m, (k) => !prowadziGracz(s, k), (k) => k !== s.mojKlub && (m.dom.klubId === s.mojKlub || m.gosc.klubId === s.mojKlub), `${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}`, minTxt);
  // AI: nastawienie, ustawienie i zmiany — trener KAŻDEJ drużyny AI (w meczu tła obu), z charakterem z DNA
  for (const ai of [m.dom, m.gosc]) {
    // sesja 3 + sesja 6 (2.1.19): drużynę gracza prowadzi tu trener AI tylko w zmianach — gdy ma AUTO (plan asystenta: najpierw
    // zmianyAsystentaLive, potem zmęczenie i forma) albo gdy mecz prowadzi asystent (m.asystent: mecz w tle, autogra); taktyka i nastawienie
    // zostają decyzją gracza (plany na wynik)
    const autoGracza = prowadziGracz(s, ai.klubId) && (!!s.taktyka?.auto || !zmieniaGracz(s, m, ai.klubId));
    const planG = ai.klubId === s.mojKlub && s.taktyka?.auto ? s.taktyka.asystent?.planZmian ?? [] : []; // G6-77: plan asystenta także w karierze zawodnika (jak symulacja)
    const poPlanie = !planG.length || m.min > Math.max(...planG.map((z) => z.minuta)); // plan asystenta ma pierwszeństwo
    if (prowadziGracz(s, ai.klubId) && !autoGracza) continue;
    const roznicaAI = ai === m.dom ? m.gd - m.gg : m.gg - m.gd;
    if (!autoGracza && m.reakcjaAI != null && m.min >= m.reakcjaAI) { // reakcja trenera AI na Twoją zmianę taktyki
      m.reakcjaAI = undefined;
      // odpowiedź zależy od charakteru trenera (DNA): analityk reaguje trafnie, uparty trzyma się planu, hazardzista odpowiada atakiem
      const ja = m.moja === "dom" ? m.dom : m.gosc;
      const odp = odpowiedzNaTaktyke(s, charakterTrenera(s, ai.klubId), { formacja: ja.formacja, nastawienie: ja.nastawienie, f: FORMACJE[ja.formacja] }, { formacja: ai.formacja, nastawienie: ai.nastawienie, f: FORMACJE[ai.formacja] }, roznicaAI, G);
      if (odp) {
        if (odp.formacja && FORMACJE[odp.formacja]) ai.formacja = odp.formacja;
        if (odp.nastawienie) ai.nastawienie = odp.nastawienie;
        m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: odp.tekst });
      }
    }
    if (m.polowa === 2) {
      // trener AI z charakterem: kiedy goni wynik, kiedy się cofa, kiedy zmienia (generatorAkcji/trenerAI)
      const ch = charakterTrenera(s, ai.klubId);
      // P33: „goni wynik / broni wyniku” — plan trenera AI na wynik (planyAILive na początku minuty, ten sam co w symulacji)
      if (poPlanie && m.min === 46 && szansa(Math.min(0.75, (roznicaAI < 0 ? 0.4 : 0.15) * ch.przerwaMn))) { // zmiana w przerwie (wchodzi na 2. połowę)
        const zm = ai.naBoisku.map((x) => s.zawodnicy[x]).filter((z) => z && z.poz !== "BR").sort((a, b) => (m.oceny[a.id] ?? 6) - (m.oceny[b.id] ?? 6))[0];
        if (zm) { if (!autoGracza && G.szansa(0.5)) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: tekstTrenera(s, ch, "przerwa", G) }); zmienAI(s, m, ai, zm.id, "taktyczna"); } // AUTO gracza: bez tekstu „trenera rywala”
      }
      const okno = poPlanie ? minutyZmian(ch).indexOf(m.min) : -1;
      if (okno >= 0) {
        // P114/P52: plan zmian jak w meczu symulowanym (silnikSymulacja/planZmian) — rozłożony na okna trenera
        ai.planZmian ??= planZmian(m.zasady.limit, m.zasady.powrotne);
        const ile = zmianyWOknie({ plan: ai.planZmian, zrobione: ai.zmiany, okno, okien: minutyZmian(ch).length, wolnychPrzerw: m.zasady.okna == null ? null : m.zasady.okna - ai.oknaZmian.filter((x) => x !== 46).length, r: rnd() });
        for (let k = 1; k < ile; k++) { const zz = ai.naBoisku.map((x) => s.zawodnicy[x]).filter((z) => z && z.poz !== "BR" && (m.zasady.powrotne || ai.start.includes(z.id))).sort((a, b) => (a.kondycja + (m.oceny[a.id] ?? 6) * 4) - (b.kondycja + (m.oceny[b.id] ?? 6) * 4))[0]; if (zz) zmienAI(s, m, ai, zz.id, "taktyczna"); }
        const zm = ai.naBoisku.map((x) => s.zawodnicy[x]).filter((z) => z && z.poz !== "BR").sort((a, b) => (a.kondycja + (m.oceny[a.id] ?? 6) * 4) - (b.kondycja + (m.oceny[b.id] ?? 6) * 4))[0];
        if (zm && (ile > 0 || (ai.zmiany < ai.planZmian && (zm.kondycja < 72 || (m.oceny[zm.id] ?? 6) < 5.8)))) {
          zmienAI(s, m, ai, zm.id, "taktyczna");
          // podwójna zmiana (jedno okno)
          const zm2 = ai.naBoisku.map((x) => s.zawodnicy[x]).filter((z) => z && z.poz !== "BR" && z.id !== zm.id).sort((a, b) => a.kondycja - b.kondycja)[0];
          if (ile === 0 && ai.zmiany < ai.planZmian && zm2 && zm2.kondycja < 66 && szansa(0.35)) zmienAI(s, m, ai, zm2.id, "taktyczna");
        }
      }
    }
    // zmiana USTAWIENIA wg wyniku, minuty i zmęczenia (engine/silnikSymulacja/trenerMeczu) — raz, najwyżej dwa razy w meczu
    if (!autoGracza && m.polowa >= 2 && m.min % 3 === 0 && ai.naBoisku.length >= 10) {
      const pam = (m.trenerAIPam ??= {}), ch = charakterTrenera(s, ai.klubId);
      const kond = ai.naBoisku.reduce((a, id) => a + (s.zawodnicy[id]?.kondycja ?? 80), 0) / Math.max(1, ai.naBoisku.length);
      const przeciwGraczowi = m.dom.klubId === s.mojKlub || m.gosc.klubId === s.mojKlub;
      const nowa = formacjaNaWynik(s, ch, ai.formacja, roznicaAI, m.min, kond, pam[ai.klubId] ?? 0, przeciwGraczowi);
      if (nowa && FORMACJE[nowa] && nowa !== ai.formacja) {
        if (!m.tlo) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: opisZmianyUstawienia(s.kluby[ai.klubId].nazwa, dopKlubu(s.kluby[ai.klubId].nazwa), ai.formacja, nowa, roznicaAI < 0) });
        ai.formacja = nowa; pam[ai.klubId] = (pam[ai.klubId] ?? 0) + 1;
      }
    }
  }
  // blok obu drużyn (linia obrony, pressing) — widoczny w 3D; zmiana bloku czasem w relacji
  { const okr0 = okrz(m), przed = m.blok;
    const nb = { dom: blokDruzyny(s, m.dom, m.gd - m.gg, m.min, m.moja === "dom" ? okr0 : undefined), gosc: blokDruzyny(s, m.gosc, m.gg - m.gd, m.min, m.moja === "gosc" ? okr0 : undefined) };
    m.blok = nb;
    if (przed && !m.tlo && m.min > 5) for (const sd of ["dom", "gosc"] as const) if (przed[sd].rodzaj !== nb[sd].rodzaj && rnd() < 0.35) {
      const kl = s.kluby[(sd === "dom" ? m.dom : m.gosc).klubId];
      m.komentarz.unshift({ min: minTxt, typ: "taktyka", strona: sd, tekst: `📐 ${kl.nazwa} ${nb[sd].linia < przed[sd].linia ? "cofa się" : "przesuwa się wyżej"} — ${NAZWA_BLOKU[nb[sd].rodzaj]}, linia obrony ok. ${Math.round(nb[sd].linia)} m od własnej bramki.` });
    } }
  if (m.okrzyk && m.okrzyk.do < m.min) m.okrzyk = undefined;
  // koniec połowy / meczu
  if (m.polowa === 1 && m.min >= kon1) {
    m.polowa = 2; m.min = 45;
    m.przerwaRac = undefined; m.przerwaDymu = undefined; // audyt r8: race odpalone w doliczonym czasie — murawę sprzątają w przerwie, 2. połowa bez „gra przerwana” w 46'
    m.komentarz.unshift({ min: "45'", typ: "info", tekst: `⏸ Koniec pierwszej połowy. ${s.kluby[m.dom.klubId].nazwa} ${m.gd}:${m.gg} ${s.kluby[m.gosc.klubId].nazwa}. Drużyny schodzą do szatni.` });
    for (const z of [m.dom, m.gosc]) for (const id of z.naBoisku) { const p = s.zawodnicy[id]; if (p) p.kondycja = Math.min(100, p.kondycja + 3); }
    { const r2: "dom" | "gosc" = m.losowanie ? (m.losowanie.rozpoczyna === "dom" ? "gosc" : "dom") : "gosc"; // Przepis 8.1: 2. połowę rozpoczyna druga drużyna
      if (!m.tlo) m.sekwencjaKonca = { polowa: 1, sek: m.sekwencja };
      m.sekwencja = [{ x: 50, y: 50 }]; m.pilka = { x: 50, y: 50, strona: r2 }; }
    m.wazne = { typ: "przerwa", tekst: "Przerwa — mowa w szatni" };
  } else if (m.polowa === 2 && m.min >= kon2 && m.puchar && !m.puchar.remis && m.gd + (m.puchar.bilans?.d ?? 0) === m.gg + (m.puchar.bilans?.g ?? 0)) {
    // puchar: remis po 90 minutach — dogrywka albo od razu rzuty karne (regulamin związku)
    m.min = 90;
    if (m.puchar.dogrywka) {
      m.polowa = 3;
      { const dz = dogrywkaZmian(zasadyZmianUefa(s) ? "uefa" : m.poziom <= 4 ? "pp" : "zpn"); // Puchar Polski: 6. zmiana bez 4. przerwy (zmiany.ts)
        m.zasady = { ...m.zasady, limit: m.zasady.limit + dz.limit, okna: m.zasady.okna !== null ? m.zasady.okna + dz.okienka : null }; }
      m.komentarz.unshift({ min: "90'", typ: "info", tekst: `⏸ Remis ${m.gd}:${m.gg} po 90 minutach — DOGRYWKA (2×15 min). Regulamin pozwala na jedną dodatkową zmianę.` });
      for (const z of [m.dom, m.gosc]) for (const id of z.naBoisku) { const p = s.zawodnicy[id]; if (p) p.kondycja = Math.min(100, p.kondycja + 2); }
      let r3: "dom" | "gosc" = "dom";
      try { const ld = losowanieKapitanow(s, m.dom.klubId, m.gosc.klubId, m.dom.naBoisku, m.gosc.naBoisku, { poziom: m.poziom, puchar: true, dogrywka: true }); m.losowanieDogrywki = ld; r3 = ld.rozpoczyna; for (const t of ld.teksty) m.komentarz.unshift({ min: "90'", typ: "info", tekst: t }); } catch { /* kapitanowie — dodatek */ }
      if (!m.tlo) m.sekwencjaKonca = { polowa: 2, sek: m.sekwencja };
      m.sekwencja = [{ x: 50, y: 50 }]; m.pilka = { x: 50, y: 50, strona: r3 };
      m.wazne = { typ: "przerwa", tekst: "Dogrywka!" };
    } else startKarnych(s, m, "Regulamin rozgrywek: przy remisie od razu rzuty karne.");
  } else if (m.polowa === 3 && m.min >= kon3) {
    m.polowa = 4; m.min = 105;
    m.komentarz.unshift({ min: "105'", typ: "info", tekst: `🔄 Zmiana stron w dogrywce. ${m.gd}:${m.gg}.` });
    if (!m.tlo) m.sekwencjaKonca = { polowa: 3, sek: m.sekwencja };
    m.sekwencja = [{ x: 50, y: 50 }]; m.pilka = { x: 50, y: 50, strona: m.losowanieDogrywki ? (m.losowanieDogrywki.rozpoczyna === "dom" ? "gosc" : "dom") : "gosc" };
  } else if (m.polowa === 4 && m.min >= kon4 && m.gd + (m.puchar?.bilans?.d ?? 0) === m.gg + (m.puchar?.bilans?.g ?? 0)) {
    m.min = 120; startKarnych(s, m, "Dogrywka nie przyniosła rozstrzygnięcia.");
  } else if ((m.polowa === 2 && m.min >= kon2) || (m.polowa === 4 && m.min >= kon4)) {
    if (m.polowa === 4) m.min = 120;
    m.koniec = true;
    const sd = m.gd + (m.puchar?.bilans?.d ?? 0), sg = m.gg + (m.puchar?.bilans?.g ?? 0); // dwumecz: liczy się bilans obu meczów
    const wyn = m.puchar?.remis ? null : sd > sg ? s.kluby[m.dom.klubId].nazwa : sg > sd ? s.kluby[m.gosc.klubId].nazwa : null;
    m.komentarz.unshift({ min: "FT", typ: "info", tekst: `🏁 Koniec meczu${m.polowa === 4 ? " po dogrywce" : ""}! ${s.kluby[m.dom.klubId].nazwa} ${m.gd}:${m.gg} ${s.kluby[m.gosc.klubId].nazwa}. ${m.puchar?.remis ? "Rozstrzygnięcie w rewanżu." : m.puchar ? `${m.puchar.bilans ? `Dwumecz ${sd}:${sg} — ` : ""}Awans: ${wyn}!` : wyn ? `Trzy punkty dla ${dopKlubu(wyn)}.` : "Podział punktów."}` });
    ocenyKoncowe(s, m);
    m.wazne = { typ: "koniec", tekst: "Koniec meczu" };
  }
  // trybuny: reakcje na gole, przerwa, końcówka, protest, doping (dane/szablony), po ostatnim gwizdku — engine/generatorKibicow
  if (m.oczy) sledzOczu(s, m, minTxt); if (b2m && m.oczy) m.oczy.moment = undefined; // 2.0.3: nota na żywo i kluczowe momenty śledzonego zawodnika
  if (m.tlo) return gol; // mecz tła: bez relacji pogody, ławki i trybun
  try { zapiszMinutePowtorki(m, m.sekwencja); } catch { /* 2.1.22 (sesja 2, P50): tor piłki do powtórki — nie zatrzymuje meczu */ }
  for (const k of realizmMinuty(s, m, m.koniec ? "FT" : tekstMinuty(m))) m.komentarz.unshift(k); // pogoda, sędziowie, ławka (engine/realizmMeczu)
  for (const w of kibiceNaMinute(s, m)) m.komentarz.unshift({ min: m.koniec ? "FT" : tekstMinuty(m), typ: "kibice", tekst: w.tekst });
  return gol;
}

function ocenyKoncowe(s: StanGry, m: MeczLive) {
    for (const z of [m.dom, m.gosc]) {
      const str = z === m.dom ? m.gd : m.gg, stra = z === m.dom ? m.gg : m.gd;
      for (const id of z.zagrali) {
        const p = s.zawodnicy[id]; if (!p) continue;
        ocena(m, id, (str > stra ? 0.5 : str < stra ? -0.4 : 0) + ((p.poz === "BR" || p.poz === "OBR") ? (stra === 0 ? (p.poz === "BR" ? 1.2 : 0.7) : -Math.min(1.5, stra * (p.poz === "BR" ? 0.35 : 0.25))) : 0) + Math.min(0.6, (m.dotkniecia[id] ?? 0) * 0.02) + los(-0.3, 0.3), "wynik meczu");
      }
    }
}

/** Plany na wynik drużyny gracza (Taktyka → Plany): po danej minucie przy prowadzeniu / przegrywaniu sztab sam zmienia
 *  nastawienie, tempo i formację (raz na zmianę sytuacji). */
function planyLive(s: StanGry, m: MeczLive, minTxt: string) {
  if (m.polowa < 2 && m.min < 60) return;
  const ja = m.moja === "dom" ? m.dom : m.gosc;
  if (!prowadziGracz(s, ja.klubId)) return; // plany na wynik należą do drużyny gracza (mecz tła / dwie drużyny AI — bez planów)
  const roz = m.moja === "dom" ? m.gd - m.gg : m.gg - m.gd;
  const p = planNaWynik(s, roz, m.min);
  const klucz = p ? (roz > 0 ? "prow" : "przeg") : "";
  const st = m as MeczLive & { planAkt?: string };
  if (!p || st.planAkt === klucz) { if (!p) st.planAkt = undefined; return; }
  st.planAkt = klucz;
  const zm: string[] = [];
  if (p.nastawienie && p.nastawienie !== ja.nastawienie) { ja.nastawienie = p.nastawienie; zm.push(`nastawienie: ${p.nastawienie}`); }
  if (p.formacja && FORMACJE[p.formacja] && p.formacja !== ja.formacja && ja.naBoisku.length >= 10) { ja.formacja = p.formacja; zm.push(`ustawienie ${p.formacja}`); }
  if (p.graNaCzas && roz > 0) zm.push("gra na czas");
  if (zm.length) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: `📋 Plan „${roz > 0 ? "prowadzimy" : "przegrywamy"}” wchodzi w życie — ${zm.join(", ")}.` });
}

/** P33: plany trenerów AI na wynik (taktykaZespolu/planWynikuAI) — ta sama funkcja co w meczu symulowanym; plan liczony
 *  raz na mecz z wyjściowych składów (w 1. minucie), wchodzi i schodzi ze zmianą wyniku. */
function planyAILive(s: StanGry, m: MeczLive, minTxt: string, G: ReturnType<typeof losAkcji>) {
  for (const z of [m.dom, m.gosc]) {
    if (prowadziGracz(s, z.klubId)) continue; // drużyna gracza: jego plany na wynik (planyLive) — także z AUTO
    const r = z === m.dom ? m.gosc : m.dom;
    z.planyAI ??= planyNaWynikAI(s, z.klubId, r.klubId, z.start, r.start, z.formacja, r.formacja);
    if (m.polowa < 2) continue;
    const w = zastosujPlanyAI(z, z === m.dom ? m.gd - m.gg : m.gg - m.gd, m.min);
    if (!w.wszedl) continue;
    const ch = charakterTrenera(s, z.klubId);
    if (w.zmiany.some((x) => x.startsWith("nastawienie"))) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: tekstTrenera(s, ch, w.wszedl === "przeg" ? "goni" : "broni", G) });
    if (!m.tlo) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: `📋 ${s.kluby[z.klubId]?.nazwa ?? "Rywal"}: plan „${w.wszedl === "przeg" ? "gonimy wynik" : "bronimy wyniku"}” — ${w.zmiany.join(", ")}.` });
  }
}

/** Minuta po polsku, z doliczonym czasem (45+2', 90+4') i dogrywką (105', 120'). */
export function tekstMinuty(m: MeczLive): string {
  if (m.karne) return "karne";
  if (m.polowa === 1) return m.min > 45 ? `45+${m.min - 45}'` : `${m.min}'`;
  if (m.polowa === 2) return m.min > 90 ? `90+${m.min - 90}'` : `${m.min}'`;
  if (m.polowa === 3) return m.min > 105 ? `105+${m.min - 105}'` : `${m.min}'`;
  return m.min > 120 ? `120+${m.min - 120}'` : `${m.min}'`;
}

/** Wynik serii karnych w kolejności strzałów. */
export const wynikKarnych = (m: MeczLive) => m.karne ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] as [number, number] : null;

function startKarnychWew(s: StanGry, m: MeczLive, powod: string) {
  const kolejka = (z: ZespolLive) => z.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean)
    .sort((a, b) => (b.poz === "BR" ? -50 : 0) + uMix(b, [["karne", 0.6], ["opan", 0.2], ["presja", 0.2]]) + (b.cechy?.includes("egzekutor") ? 8 : 0) - ((a.poz === "BR" ? -50 : 0) + uMix(a, [["karne", 0.6], ["opan", 0.2], ["presja", 0.2]]) + (a.cechy?.includes("egzekutor") ? 8 : 0))).map((z) => z.id);
  void kolejka; // sesja 6 P32: kolejka serii z planu stałych fragmentów (edytor / AUTO / trener AI — ta sama reguła dla obu drużyn)
  const wykD = kolejkaSerii(s, m.dom.klubId, m.dom.naBoisku, m.gosc.naBoisku), wykG = kolejkaSerii(s, m.gosc.klubId, m.gosc.naBoisku, m.dom.naBoisku);
  // IFAB: obie drużyny strzelają tylu wykonawcami, ilu ma drużyna z mniejszą liczbą zawodników (po czerwonych kartkach)
  const ile = wyrownajWykonawcow(wykD, wykG, (id) => s.zawodnicy[id]?.poz === "BR"); // P5 (Przepis 10.3): bramkarz zostaje, odpadają najsłabsi z pola
  { const tw = tekstWyrownania(ile); if (tw) { m.komentarz.unshift({ min: m.polowa >= 3 ? "120'" : "90'", typ: "karny", tekst: `📋 Seria karnych: ${tw}.` }); (m.przepisy ??= []).push({ min: m.polowa >= 3 ? 120 : 90, klubId: m.dom.klubId, zawodnikId: "", opis: `seria rzutów karnych: ${tw}` }); } }
  const lk = losowanieKarnych(s, m.dom.klubId, m.gosc.klubId, `${m.gd}:${m.gg}`); // Przepis 10: losowanie monetą przez kapitanów (engine/kapitanowie)
  const pierwszy: "dom" | "gosc" = lk.pierwszy;
  m.karne = { d: [], g: [], wykD, wykG, pierwszy };
  m.komentarz.unshift({ min: m.polowa >= 3 ? "120'" : "90'", typ: "karny", tekst: `🎯 ${powod} RZUTY KARNE! Kapitanowie u sędziego — ${lk.tekst.replace(/^🪙 /, "")} Po 5 strzałów, potem do pierwszej pomyłki.` });
  m.sekwencja = [{ x: 89, y: 50 }]; m.pilka = { x: 89, y: 50, strona: "dom" };
  m.wazne = { typ: "karny", tekst: "Seria rzutów karnych!" };
}

/** Jeden strzał serii karnych (na zmianę: gospodarze, goście). */
function krokKarnych(s: StanGry, m: MeczLive) {
  const k = m.karne!; if (k.zwyciezca) return;
  if (m.oczy?.moment?.typ === "karny" && !m.oczy.wybor) m.oczy.wybor = { rodzaj: wyborAI(m.oczy.moment), moment: m.oczy.moment, auto: true }; // dogrywanie: decyzja AI
  if (m.oczy) m.oczy.moment = undefined;
  const kolejD = (k.pierwszy ?? "dom") === "dom" ? k.d.length <= k.g.length : k.d.length < k.g.length;
  const strona: "dom" | "gosc" = kolejD ? "dom" : "gosc";
  const lista = kolejD ? k.wykD : k.wykG, nr = (kolejD ? k.d : k.g).length;
  const wid = lista[nr % Math.max(1, lista.length)];
  const wyk = s.zawodnicy[wid], gk = bramkarz(s, kolejD ? m.gosc : m.dom);
  const p = pGolSerii(wyk, gk, nr);
  // 2.0.3: śledzony zawodnik wybiera strzał (pod presją serii) — szansa z tej samej bazy, rozstrzyga ten sam los
  const wk = m.oczy?.wybor && m.oczy.id === wid && czyKarny(m.oczy.wybor.rodzaj) ? m.oczy.wybor : undefined;
  let pG = p, pO = (1 - p) * 0.6;
  if (wk && wyk) { const sk = szansaKarnego(p, wk.rodzaj as WyborKarnego, wyk, gk, Math.min(1, 0.55 + nr * 0.1)); pG = sk.gol; pO = sk.obrona; }
  const k2 = boisko2(m)?.karny(), r = k2 ? (k2.gol ? -1 : k2.obrona ? pG + 1e-9 : 2) : rnd(), gol = r < pG, obrona = !gol && r < pG + pO;
  if (wk && m.oczy && wyk) { m.oczy.wybor = undefined; zapiszDecyzje(m, wk, pG, gol, gol ? "gol z karnego" : obrona ? "karny obroniony" : "karny zmarnowany", m.oceny[wid] ?? 6, gol ? 0.2 : -0.6); }
  (kolejD ? k.d : k.g).push(gol);
  const nazwa = s.kluby[(kolejD ? m.dom : m.gosc).klubId].nazwa;
  const [a, b] = wynikKarnych(m)!;
  const xB = 100; // karne na jedną bramkę
  m.sekwencja = [{ x: 89, y: 50, nosnik: wid }, gol ? { x: xB + 1.8, y: wBramce(szansa(0.6)), h: 0.3, hk: los(0.2, 2.1), nosnik: wid, zdarzenie: "gol" } : obrona ? { x: 99, y: wBramce(szansa(0.5)), h: 0.3, hk: los(0.2, 1.4), nosnik: gk?.id, zdarzenie: "obrona" } : szansa(0.3) ? { x: 100, y: szansa(0.5) ? SLUPKI_Y[0] - 0.2 : SLUPKI_Y[1] + 0.2, h: 0.4, hk: los(0.4, 2), zdarzenie: "slupek" } : { x: 100, y: szansa(0.5) ? los(38, 44) : los(56, 62), h: 0.6, hk: los(1.5, 3.5), zdarzenie: "strzal" }];
  m.pilka = { x: 89, y: 50, strona };
  ocena(m, wid, gol ? 0.2 : -0.6, gol ? "seria karnych — gol" : "seria karnych — bez gola"); if (obrona) ocena(m, gk?.id, 0.5, "seria karnych — obrona");
  m.komentarz.unshift({ min: `K${nr + 1}`, typ: "karny", strona, tekst: `${gol ? "✅" : "❌"} ${nazwa}: ${nz(s, wid)} — ${gol ? "GOL!" : obrona ? `obronił ${gk ? nz(s, gk.id) : "bramkarz"}!` : "pudło!"}  (karne ${a}:${b})` });
  // rozstrzygnięcie: po 5 seriach lub wcześniej, gdy jedna strona już nie dogoni; potem seria do skutku
  const nd = k.d.length, ng = k.g.length;
  let zw: "dom" | "gosc" | undefined;
  if (nd <= 5 && ng <= 5) {
    if (a + (5 - nd) < b) zw = "gosc"; else if (b + (5 - ng) < a) zw = "dom";
    else if (nd === 5 && ng === 5 && a !== b) zw = a > b ? "dom" : "gosc";
  } else if (nd === ng && a !== b) zw = a > b ? "dom" : "gosc";
  if (zw) {
    k.zwyciezca = zw; m.koniec = true;
    const kz = s.kluby[(zw === "dom" ? m.dom : m.gosc).klubId].nazwa;
    m.komentarz.unshift({ min: "FT", typ: "info", tekst: `🏁 Koniec! ${s.kluby[m.dom.klubId].nazwa} ${m.gd}:${m.gg} ${s.kluby[m.gosc.klubId].nazwa}, karne ${a}:${b}. Awansuje ${kz}!` });
    ocenyKoncowe(s, m);
    for (const z of [m.dom, m.gosc]) { const my = (z === m.dom ? "dom" : "gosc") === zw; for (const id of z.naBoisku) ocena(m, id, my ? 0.2 : -0.2, "wynik serii karnych"); }
    m.wazne = { typ: "koniec", strona: zw, tekst: `Karne ${a}:${b} — awans ${kz}` };
  }
}
export const przerwa = (m: MeczLive) => m.polowa === 2 && m.min === 45;

/** Doliczony czas rośnie z przebiegu połowy; po ogłoszeniu (tablica) już się nie zmienia — sędzia najwyżej przedłuża w komentarzu. */
/** P19: klucz haszu VAR meczu (ten sam co klucze przepisów; bez strumienia RNG). */
const kluczVar = (s: StanGry, m: MeczLive) => `var|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}`;
/** P19: wpis protokołu VAR + czas przeglądu doliczony (Przepis 7.3). */
function zapiszVar(m: MeczLive, d: DecyzjaVar, min: number, klubId: string, zawodnikId: string) {
  (m.varZd ??= []).push({ min, klubId, zawodnikId, opis: d.opis }); dolicz(m, d.doliczone);
}
/** P20: VAR wg rozgrywek meczu (m.puchar ustawiany po starcie) — jedna tabela przepisyIfab/var.ts. */
function ustalVar(s: StanGry, m: MeczLive) {
  m.varUst = true; const v = varWMeczu(s, m.dom.klubId, m.puchar?.nazwa); if (v === m.var) return;
  m.var = v;
  for (const k of m.komentarz) if (k.min === "1'" && /^Sędzia (\(z wozem VAR\) )?gwiżdże/.test(k.tekst)) k.tekst = k.tekst.replace(/^Sędzia (\(z wozem VAR\) )?/, `Sędzia ${v ? "(z wozem VAR) " : ""}`);
}
function dolicz(m: MeczLive, ile: number, minTxt?: string) {
  const i: number = m.polowa === 1 ? 0 : m.polowa === 2 ? 1 : m.polowa === 3 ? 2 : 3;
  const d = (m.dolDog ??= [0, 0]);
  if (m.dolUst?.[i]) { if (minTxt && ile >= 2) m.komentarz.unshift({ min: minTxt, typ: "info", tekst: "⏱ Sędzia zapowiada, że przedłuży doliczony czas o zmarnowane minuty." }); if (ile >= 2) { if (i < 2) m.dolicz[i] = Math.min(12, m.dolicz[i] + 1); else d[i - 2] = Math.min(5, d[i - 2] + 1); } return; }
  if (i < 2) m.dolicz[i] = Math.min(10, m.dolicz[i] + ile); else d[i - 2] = Math.min(4, d[i - 2] + ile * 0.5);
}
function zapiszGol(s: StanGry, m: MeczLive, z: ZespolLive, strona: "dom" | "gosc", sid: string, asysta: string | undefined, typ: ScenGol["typ"], min: number, minTxt: string, tekst: string, akcja?: string) {
  m.gole.push({ min, klubId: z.klubId, strzelec: sid, asysta, typ, ...(akcja ? { akcja } : {}), ...czasMinuty(m.polowa, m.min) }); dolicz(m, DOLICZ.gol);
  if (strona === "dom") m.gd++; else m.gg++;
  poStracieLive(s, m, strona === "dom" ? "gosc" : "dom", minTxt); // sesja 6 P42: reakcja drużyny po straconym golu (kapitan, liderzy)
  if (typ !== "samoboj") { ocena(m, sid, 1.1, "gol"); ocena(m, asysta, 0.7, "asysta"); } else ocena(m, sid, -1, "gol samobójczy");
  const obr = strona === "dom" ? m.gosc : m.dom;
  if (typ === "samoboj") pamiec(m, sid, -0.8, s, minTxt); else { pamiec(m, sid, 0.6, s, minTxt); pamiec(m, asysta, 0.3); }
  pamiec(m, bramkarz(s, obr)?.id, -0.25, s, minTxt);
  ocena(m, bramkarz(s, obr)?.id, -0.35, "stracony gol");
  for (const id of obr.naBoisku) if (s.zawodnicy[id]?.poz === "OBR") ocena(m, id, -0.12, "stracony gol");
  m.staty.strzaly.push({ x: m.pilka.x, y: m.pilka.y, strona, gol: true, xg: typ === "karny" ? 0.76 : 0.2, ...(typ !== "samoboj" ? { kto: sid, celny: true } : {}) });
  m.momentum += (strona === "dom" ? 1 : -1) * 0.4;
  const mojGol = (strona === "dom") === (m.moja === "dom");
  m.komentarz.unshift({ min: minTxt, typ: "gol", strona, tekst: `${tekst}! ${m.gd}:${m.gg}${mojGol ? " — trybuny szaleją!" : ""}` });
  m.wazne = { typ: "gol", strona, id: sid, tekst: `GOL! ${nz(s, sid)}` };
  if (typ !== "samoboj" && z.naBoisku.includes(sid) && zdjecieKoszulki(`ifab|kosz|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${sid}|${min}`)) // P8: celebracja bez koszulki = żółta
    dajKartke(s, m, z, sid, min, minTxt, "zolta", POWOD_KOSZULKA);
  // reakcja trenera AI przy linii (charakter z DNA): wściekłość, spokój, notes, tablet…
  { const L = losAkcji(s, m, `gol${m.gole.length}`);
    for (const [zz, strz] of [[z, true], [obr, false]] as [ZespolLive, boolean][]) if (!prowadziGracz(s, zz.klubId) && L.szansa(0.22))
      m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: tekstTrenera(s, charakterTrenera(s, zz.klubId), strz ? "gol_strzelony" : "gol_stracony", L) }); }
}
/** Łatka 1.17 — Przepisy Gry IFAB 2026/27 w każdej minucie meczu (hasz zamiast losowania — strumień RNG meczu bez zmian):
 *  • Law 5.3: zawodnik opatrywany na boisku schodzi i wraca minutę po wznowieniu (drużyna chwilę w osłabieniu);
 *    wyjątki: bramkarz, uraz po faulu ukaranym kartką;
 *  • Law 15.2 / 16.2: gra na czas przy wrzucie / rzucie od bramki — 5 sekund odliczania, potem wrzut / rzut rożny dla rywala. */
function przepisyIfab2026(s: StanGry, m: MeczLive, minTxt: string) {
  const kl = `${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}|${m.min}`;
  // powroty po minucie poza boiskiem
  if (m.pozaBoiskiem?.length) {
    for (const x of m.pozaBoiskiem.filter((p) => m.min >= p.wraca)) {
      const z = x.sd === "dom" ? m.dom : m.gosc;
      if (!z.czerwoni.includes(x.id) && !m.zmianyLog.some((q) => q.schodzi === x.id) && !z.naBoisku.includes(x.id)) {
        z.naBoisku.push(x.id); powrotKapitana(z, x.id); // 2.1.26: kapitan odzyskuje opaskę
        const zk = x.krew ? m.koszulkiZapasowe?.find((q) => q.id === x.id) : undefined;
        m.komentarz.unshift({ min: minTxt, typ: "info", strona: x.sd, tekst: zk ? tekstPowrotuKrew(nz(s, x.id), zk) : `↩️ ${nz(s, x.id)} wraca na boisko po minucie przerwy na opatrzenie.` });
      }
    }
    m.pozaBoiskiem = m.pozaBoiskiem.filter((p) => m.min < p.wraca);
  }
  if (m.koniec || przerwa(m)) return;
  // Law 5.3: opieka medyczna na boisku — po prawdziwym faulu (opiekaPoFauluLive, pętla fauli w krokMinuty)
  // łatka 1.19 C (Law 5.3): krwawiąca rana — zawodnik schodzi, wraca dopiero w czystej (zapasowej) koszulce; numer ten sam
  // (komplet z nazwiskiem, bez nazwiska albo numer z taśmy — wg szczebla). Hasz — strumień RNG meczu bez zmian. Wspólne dla trybów.
  for (const sd of ["dom", "gosc"] as const) {
    if (!czyKrwawiacaRana(`${kl}|${sd}`)) continue;
    const z = sd === "dom" ? m.dom : m.gosc;
    const pola = z.naBoisku.filter((x) => !(m.pozaBoiskiem ?? []).some((p) => p.id === x) && !(m.koszulkiZapasowe ?? []).some((q) => q.id === x));
    if (pola.length < 9) continue;
    const id = pola[h32Sprzetu(`krewZ|${kl}|${sd}`) % pola.length], zw = s.zawodnicy[id]; if (!zw) continue;
    const org = zasadyZmianUefa(s) ? "UEFA" : m.poziom <= 4 ? "PZPN" : "ZPN";
    const zk = zmianaKoszulki({ id, sd, min: m.min, numer: zw.numer ?? 0, poziom: m.poziom, organizator: org, koszulka: s.kluby[z.klubId]?.barwyWlasne?.[0] ?? barwyKlubu(s.kluby[z.klubId]?.nazwa ?? "")[0], klucz: kl, klubId: z.klubId });
    z.naBoisku = z.naBoisku.filter((x) => x !== id); chwilowoBezKapitana(s, z, id); // 2.1.26: opaska na czas zejścia u następnego kapitana
    (m.pozaBoiskiem ??= []).push({ sd, id, wraca: zk.wraca, krew: true }); (m.koszulkiZapasowe ??= []).push(zk);
    dolicz(m, DOLICZ.krew);
    m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: sd, tekst: tekstZejsciaKrew(nz(s, id), zk) });
  }
  // Law 15.2 / 16.2 i Law 12 (8 s) — z końca poprzedniej akcji: aut → wrzut, strzał obok → rzut od bramki, obrona → bramkarz z piłką
  const ost = m.sekwencja[m.sekwencja.length - 1], wzn: "dom" | "gosc" = m.pilka.strona === "dom" ? "gosc" : "dom";
  if (!ost?.zdarzenie) return;
  const prow = (sd: "dom" | "gosc") => (sd === "dom" ? m.gd - m.gg : m.gg - m.gd) > 0;
  const minZ = m.polowa === 1 ? Math.min(45, m.min) : m.min;
  if (ost.zdarzenie === "aut" || ost.zdarzenie === "strzal") {
    const w: Wznowienie = ost.zdarzenie === "aut" ? "wrzut" : "rzutOdBramki";
    if (!odliczanie5s(`ifab|5s|${kl}`, "zywo", w === "wrzut" ? "wrzut" : "odBramki", { prowadzi: prow(wzn), min: m.min })) return;
    const zesp = wzn === "dom" ? m.dom : m.gosc; const sk = skutekOdliczania(w); const j = zesp === m.dom ? 1 : 0; const rywal = s.kluby[(j ? m.gosc : m.dom).klubId].nazwa;
    if (sk.wznowienie === "rozny") m.staty.rozne[j]++;
    m.komentarz.unshift({ min: minTxt, typ: "stały", strona: j ? "gosc" : "dom", tekst: w === "wrzut"
      ? `⏱ ${s.kluby[zesp.klubId].nazwa} grają na czas przy wrzucie — sędzia odlicza ${SEKUNDY_ODLICZANIA} sekund i oddaje wrzut ${dopKlubu(rywal)}.`
      : `⏱ ${s.kluby[zesp.klubId].nazwa} zwlekają z rzutem od bramki — po ${SEKUNDY_ODLICZANIA} sekundach odliczania sędzia dyktuje RZUT ROŻNY dla ${dopKlubu(rywal)}.` });
    (m.przepisy ??= []).push({ min: minZ, klubId: (j ? m.gosc : m.dom).klubId, zawodnikId: "", opis: tekstOdliczania(w, dopKlubu(rywal)) });
  } else if (ost.zdarzenie === "obrona" && ost.nosnik && s.zawodnicy[ost.nosnik]?.poz === "BR") {
    const gk = s.zawodnicy[ost.nosnik], zesp = m.dom.naBoisku.includes(gk.id) ? m.dom : m.gosc.naBoisku.includes(gk.id) ? m.gosc : null; if (!zesp) return;
    const sd = zesp === m.dom ? "dom" : "gosc";
    if (!bramkarz8s(`ifab|8s|${kl}`, "zywo", { prowadzi: prow(sd), decyzje: u(gk, "dec") })) return;
    const j = zesp === m.dom ? 1 : 0; m.staty.rozne[j]++; const ryw = dopKlubu(s.kluby[(j ? m.gosc : m.dom).klubId].nazwa);
    m.komentarz.unshift({ min: minTxt, typ: "stały", strona: j ? "gosc" : "dom", tekst: `⏱ ${nz(s, gk.id)} za długo trzyma piłkę w rękach — sędzia odlicza na palcach i po 8 sekundach dyktuje RZUT ROŻNY dla ${ryw} (nowy przepis gry).` });
    (m.przepisy ??= []).push({ min: minZ, klubId: (j ? m.gosc : m.dom).klubId, zawodnikId: gk.id, opis: tekst8s(ryw) });
  }
}

/** Law 5.3 po faulu (pętla fauli): faulowany opatrywany na boisku schodzi na minutę; wyjątki: bramkarz, faul ukarany kartką. */
function opiekaPoFauluLive(s: StanGry, m: MeczLive, faulujacy: ZespolLive, kartka: boolean, minZap: number, minTxt: string) {
  if (m.koniec || przerwa(m)) return;
  const z = faulujacy === m.dom ? m.gosc : m.dom, sd: "dom" | "gosc" = z === m.dom ? "dom" : "gosc";
  const pola = z.naBoisku.filter((x) => !(m.pozaBoiskiem ?? []).some((q) => q.id === x)); if (pola.length < 9) return;
  const kl = `ifab|l53|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}|${m.min}|${sd}`;
  const id = pola[h32Sprzetu(`${kl}|z`) % pola.length]; const bramkarzO = s.zawodnicy[id]?.poz === "BR";
  const o = opiekaPoFaulu(kl, "zywo", { kartka, bramkarz: bramkarzO }); if (!o) return;
  if (o.schodzi && minutaPozaBoiskiem({ bramkarz: bramkarzO, faulZKartka: kartka })) {
    z.naBoisku = z.naBoisku.filter((x) => x !== id); chwilowoBezKapitana(s, z, id); // 2.1.26: opaska na czas zejścia u następnego kapitana
    (m.pozaBoiskiem ??= []).push({ sd, id, wraca: m.min + 1 + MINUTA_POZA_BOISKIEM });
    dolicz(m, DOLICZ.opieka);
    m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: sd, tekst: `🩹 ${nz(s, id)} opatrywany na murawie po faulu — po opiece musi zejść i wróci dopiero minutę po wznowieniu gry (nowy przepis gry). ${s.kluby[z.klubId].nazwa} chwilę w osłabieniu.` });
  } else m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: sd, tekst: `🩹 ${nz(s, id)} opatrywany na murawie — ${bramkarzO ? "bramkarz" : "faulowany, rywal ukarany kartką"}, więc może zostać na boisku.` });
  (m.przepisy ??= []).push({ min: minZap, klubId: z.klubId, zawodnikId: id, opis: tekstOpieki(o.schodzi) });
}
/** P1, P3, P4 (engine/przepisyIfab) — zdarzenia minuty z tego samego modelu i klucza co mecz symulowany (mecz.ts):
 *  rzut sędziowski (8.2), rzuty wolne pośrednie (12.2/13), bramka z wrzutu / rzutu od bramki nieuznana (15/16). Hasz — RNG bez zmian. */
function przepisyIfabMinuty(s: StanGry, m: MeczLive, minZap: number, minTxt: string) {
  if (m.koniec || przerwa(m) || m.polowa > 2) return;
  const z = zdarzeniaMinuty(kluczMinuty(m.dom.klubId, m.gosc.klubId, s.sezon, s.kolejka, m.polowa, m.min)); if (!z) return;
  const zd = z.dla ? m.gosc : m.dom, zr = z.dla ? m.dom : m.gosc; // drużyna wznawiająca / druga
  const sprawca = z.kod === "rzutSedziowski" ? zd : zr; // przewinienie, wrzut lub rzut od bramki — drużyna rywala wznawiającej
  const pola = sprawca.naBoisku.filter((x) => s.zawodnicy[x]?.poz !== "BR"); if (!pola.length) return;
  const zaw = pola[z.wariant % pola.length], gkS = bramkarz(s, sprawca), gkD = bramkarz(s, zd);
  const gkKod = z.kod === "pZwrotna" || z.kod === "pZWrzutu" || z.kod === "pPonowneDotkniecie";
  if (gkKod && !gkS) return;
  const t = tekstZdarzenia(z, { dla: dopKlubu(s.kluby[zd.klubId].nazwa), ryw: dopKlubu(s.kluby[zr.klubId].nazwa), zaw: nz(s, zaw), gk: gkS ? nz(s, gkS.id) : "bramkarz", gkDla: gkD ? nzD(s, gkD.id) : "bramkarza" });
  if (rozneZdarzenia(z)) m.staty.rozne[z.dla]++;
  m.komentarz.unshift({ min: minTxt, typ: z.kod === "rzutSedziowski" ? "info" : "stały", strona: z.dla ? "gosc" : "dom", tekst: t.komentarz });
  (m.przepisy ??= []).push({ min: minZap, klubId: zd.klubId, zawodnikId: z.kod === "rzutSedziowski" || z.kod === "osobaZZewnatrz" ? "" : gkKod ? gkS!.id : zaw, opis: t.krotki });
  if (z.kod === "wejscieBezZgody") dajKartke(s, m, sprawca, zaw, minZap, minTxt, "zolta", "wejście na boisko bez zgody sędziego"); // P17 (Przepis 3.9 / 12)
}
/** P1 (Przepis 8.2): uraz bez przewinienia — gra wznowiona rzutem sędziowskim (ten sam klucz i model co mecz.ts). */
function rzutPoUrazieLive(s: StanGry, m: MeczLive, z: ZespolLive, id: string, minZap: number, minTxt: string) {
  const r = rzutSedziowskiPoUrazie(`ifab|uraz|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${id}|${minZap}`); if (!r) return;
  const zd = r.dlaDruzynyUrazu ? z : z === m.dom ? m.gosc : m.dom, gk = bramkarz(s, zd);
  const t = tekstRzutuPoUrazie(r, { druzyna: dopKlubu(s.kluby[zd.klubId].nazwa), gkDla: gk ? nzD(s, gk.id) : "bramkarza" });
  m.komentarz.unshift({ min: minTxt, typ: "info", strona: zd === m.dom ? "dom" : "gosc", tekst: t.komentarz });
  (m.przepisy ??= []).push({ min: minZap, klubId: zd.klubId, zawodnikId: "", opis: t.krotki });
}
/** P2 (Przepis 14): procedura rzutu karnego w trakcie meczu — naruszenia, powtórki, rzut wolny pośredni, kartki.
 *  Wynik pierwszego kopnięcia z silnika; powtórki z tego samego modelu (hasz). Zwraca ostateczny wynik. */
function karnyLive(s: StanGry, m: MeczLive, atak: ZespolLive, obr: ZespolLive, wykId: string, gkId: string | undefined, pierwszy: WynikKopniecia, pGol: number, pObrona: number, minZap: number, minTxt: string): WynikKopniecia | "posredni" {
  const p = przebiegKarnego(`ifab|karny|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}|${m.min}`, pierwszy, { pGol, pObrona, var: m.var });
  if (p.kopniecia.length === 1 && !p.kopniecia[0].naruszenie) return p.koniec;
  const strona = atak === m.dom ? "dom" : "gosc";
  const t = tekstyKarnego(p, { strzelec: nz(s, wykId), bramkarz: gkId ? nz(s, gkId) : "bramkarz", obroncy: dopKlubu(s.kluby[obr.klubId].nazwa) });
  for (const k of t.komentarz) m.komentarz.unshift({ min: minTxt, typ: "karny", strona, tekst: k });
  if (p.kopniecia.length > 1) dolicz(m, DOLICZ.powtorkaKarnego * (p.kopniecia.length - 1));
  for (const k of p.kartki) { const kto = k.kto === "strzelec" ? wykId : gkId; if (kto && (k.kto === "strzelec" ? atak : obr).naBoisku.includes(kto)) dajKartke(s, m, k.kto === "strzelec" ? atak : obr, kto, minZap, minTxt, "zolta", k.powod); }
  if (t.komentarz.length) (m.przepisy ??= []).push({ min: minZap, klubId: atak.klubId, zawodnikId: wykId, opis: t.krotki });
  return p.koniec;
}

function dajKartke(s: StanGry, m: MeczLive, z: ZespolLive, id: string, min: number, minTxt: string, typ: "zolta" | "czerwona", powod: string) {
  const strona = z === m.dom ? "dom" : "gosc";
  if (typ === "zolta" && !z.zolte.includes(id)) {
    z.zolte.push(id); m.kartki.push({ min, klubId: z.klubId, id, typ: "zolta", opis: powod, ...czasMinuty(m.polowa, m.min) }); ocena(m, id, -0.3, "żółta kartka"); dolicz(m, powod === "gra na czas" ? DOLICZ.naCzas : DOLICZ.zolta);
    m.komentarz.unshift({ min: minTxt, typ: "kartka", strona, tekst: `🟨 Żółta kartka: ${nz(s, id)} — ${powod}.` });
    if (m.var && varMozePrzejrzec("pomylka_osoby") && z.naBoisku.length > 1 && u01Sprzetu(`varOs|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${min}|${id}`) < CZESTOSC_VAR.tozsamosc) {
      const dv = decyzjaVar({ kategoria: "tozsamosc", powod: "tozsamosc", zmiana: true }); zapiszVar(m, dv, min, z.klubId, id); // P19: tożsamość — fakt, tylko z wozu
      m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: `📺 VAR: sędzia najpierw pokazał kartkę innemu zawodnikowi, po sygnale z wozu VAR poprawia — napomniany zostaje ${nz(s, id)}.${dopisekVar(dv)}` });
    }
    return;
  }
  const druga = typ === "zolta";
  // łatka 1.17 (protokół VAR IFAB 2026/27): VAR może przejrzeć czerwoną po ewidentnie błędnej drugiej żółtej
  if (druga && m.var && varMozePrzejrzec("druga_zolta") && u01Sprzetu(`var2z|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${min}|${id}`) < CZESTOSC_VAR.drugaZoltaAnulowana) {
    zapiszVar(m, decyzjaVar({ kategoria: "czerwona", powod: "drugaZolta", zmiana: true, skutek: "druga żółta i czerwona anulowane" }), min, z.klubId, id); // P19: OFR
    m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: `📺 VAR sprawdza drugą żółtą dla ${nzD(s, id)} — powtórki pokazują czysty odbiór piłki. Sędzia anuluje drugą żółtą i czerwoną kartkę, ${nz(s, id)} gra dalej.` });
    return;
  }
  // P19: bezpośrednia czerwona po przeglądzie przy monitorze (poważne niezauważone zdarzenie / oczywisty błąd: sędzia dał grać albo żółtą)
  if (!druga && m.var && losVar(`${kluczVar(s, m)}|czOfr|${min}|${id}`, CZESTOSC_VAR.czerwonaPoOfr)) {
    const dv = decyzjaVar({ kategoria: "czerwona", powod: powodCzerwonejVar(`${kluczVar(s, m)}|czOfr|${min}|${id}`), zmiana: true, skutek: "czerwona kartka po przeglądzie" }); zapiszVar(m, dv, min, z.klubId, id);
    m.komentarz.unshift({ min: minTxt, typ: "var", strona, tekst: `📺 Sygnał z wozu VAR przy starciu z udziałem ${nzD(s, id)} — sędzia biegnie do monitora.${dopisekVar(dv)}` });
  }
  z.zolte = z.zolte.filter((x) => x !== id); z.czerwoni.push(id); z.naBoisku = z.naBoisku.filter((x) => x !== id);
  m.kartki.push({ min, klubId: z.klubId, id, typ: "czerwona", opis: druga ? "druga żółta" : powod, ...czasMinuty(m.polowa, m.min) }); ocena(m, id, -2.4, "czerwona kartka"); dolicz(m, DOLICZ.czerwona);
  // czerwona dla bramkarza drużyny AI: trener zdejmuje zawodnika z pola i wpuszcza rezerwowego bramkarza (gdy limit pozwala)
  if (s.zawodnicy[id]?.poz === "BR" && !zmieniaGracz(s, m, z.klubId) && !z.naBoisku.some((x) => s.zawodnicy[x]?.poz === "BR")) {
    const rez = z.lawka.find((x) => s.zawodnicy[x]?.poz === "BR"), zdejm = z.naBoisku.map((x) => s.zawodnicy[x]).filter((p) => p && p.poz !== "BR").sort((a, b) => (m.oceny[a.id] ?? 6) - (m.oceny[b.id] ?? 6))[0];
    if (rez && zdejm && z.zmiany < m.zasady.limit) wykonajZmiane(s, m, z, zdejm.id, rez, "taktyczna");
  }
  m.komentarz.unshift({ min: minTxt, typ: "kartka", strona, tekst: druga ? `🟨🟥 Druga żółta i czerwona dla ${nzD(s, id)}! ${s.kluby[z.klubId].nazwa} gra w dziesiątkę.` : `🟥 Czerwona kartka! ${nz(s, id)} wyrzucony z boiska (${powod}).` });
  { const t = przekazanieOpaski(s, z, id, "czerwona", `${m.min}`); if (t) m.komentarz.unshift({ min: minTxt, typ: "info", strona, tekst: t }); }
  m.momentum += (strona === "dom" ? -1 : 1) * 0.25;
  m.wazne = { typ: "czerwona", strona, id, tekst: `Czerwona: ${nz(s, id)}` };
  walkowerSiedmiu(s, m, z, minTxt);
}
/** IFAB Przepis 3: mecz nie może być kontynuowany, gdy drużyna ma mniej niż 7 zawodników (czerwone kartki, urazy bez wolnej zmiany)
 *  — sędzia kończy mecz, Wydział Gier weryfikuje walkowerem 0:3 (wynik korzystniejszy dla rywala zostaje). B2 (2.1.21): ta sama
 *  reguła co mecz symulowany (mecz.ts: zagrajMecz). */
function walkowerSiedmiu(s: StanGry, m: MeczLive, z: ZespolLive, minTxt: string) {
  if (z.naBoisku.length >= 7 || m.koniec || m.walkower7) return;
  const strona = z === m.dom ? "dom" : "gosc";
  if (strona === "dom") { m.gd = 0; m.gg = Math.max(3, m.gg); } else { m.gg = 0; m.gd = Math.max(3, m.gd); }
  m.walkower7 = strona;
  m.komentarz.unshift({ min: minTxt, typ: "info", tekst: `⛔ ${s.kluby[z.klubId].nazwa} ma na boisku mniej niż 7 zawodników — sędzia kończy zawody (Przepis 3). Wydział Gier zweryfikuje mecz jako walkower ${m.gd}:${m.gg}.` });
  if (m.polowa > 2) m.polowa = 2;
  m.min = 90 + (m.dolicz?.[1] ?? 0);
}

/** Kartka jako scena: przed kartką w akcji pojawia się faul (upadek rywala, gwizdek), o ile akcja nie skończyła się strzałem/golem. */
function faulPrzedKartka(s: StanGry, m: MeczLive, z: ZespolLive) {
  const ost = m.sekwencja[m.sekwencja.length - 1]; if (!ost || ost.zdarzenie) return;
  const rywal = z === m.dom ? m.gosc : m.dom, ofiara = wybierzZ(s, rywal.naBoisku, (p) => (p.poz === "BR" ? 0.02 : 1) * wplywStylu(p).faulowany)?.id; // 2.1.11: dryblerów fauluje się częściej
  m.sekwencja.push({ x: Math.max(2, Math.min(98, ost.x + los(-4, 4))), y: Math.max(3, Math.min(97, ost.y + los(-5, 5))), nosnik: ofiara, zdarzenie: "faul" });
}
function zmienAI(s: StanGry, m: MeczLive, z: ZespolLive, schodzi: string, powod: string) {
  if (z.zmiany >= m.zasady.limit || (m.zasady.okna !== null && z.oknaZmian.length >= m.zasady.okna && !z.oknaZmian.includes(m.min))) return;
  const poz = s.zawodnicy[schodzi]?.poz;
  const kand = z.lawka.map((x) => s.zawodnicy[x]).filter((p) => p && (poz === "BR" ? p.poz === "BR" : p.poz !== "BR") && !m.zmianyLog.some((l) => l.schodzi === p.id && !m.zasady.powrotne));
  // sesja 6 (E): drużyna gracza (AUTO) — zmiana przez zmianaGracza: te same przepisy co ręczna (młodzieżowiec, limit spoza UE)
  if (prowadziGracz(s, z.klubId)) { for (const p of [...kand.filter((q) => q.poz === poz), ...kand.filter((q) => q.poz !== poz)]) if (zmianaGracza(s, m, schodzi, p.id) === null) return; return; }
  const wch = kand.find((p) => p.poz === poz) ?? kand[0];
  if (!wch) return;
  wykonajZmiane(s, m, z, schodzi, wch.id, powod);
}
function wykonajZmiane(s: StanGry, m: MeczLive, z: ZespolLive, schodzi: string, wchodzi: string, powod: string) {
  const i = z.naBoisku.indexOf(schodzi); if (i < 0) return;
  z.naBoisku[i] = wchodzi; z.lawka = z.lawka.filter((x) => x !== wchodzi);
  if (m.zasady.powrotne) z.lawka.push(schodzi);
  if (!z.zagrali.includes(wchodzi)) z.zagrali.push(wchodzi);
  z.zmiany++;
  if (!przerwa(m) && !z.oknaZmian.includes(m.min)) z.oknaZmian.push(m.min);
  if (!przerwa(m)) dolicz(m, DOLICZ.zmiana);
  m.zmianyLog.push({ min: m.polowa === 1 ? Math.min(45, m.min) : m.min, klubId: z.klubId, wchodzi, schodzi, powod, ...czasMinuty(m.polowa, m.min) });
  m.komentarz.unshift({ min: `${m.min}'`, typ: "zmiana", strona: z === m.dom ? "dom" : "gosc", tekst: `🔄 Zmiana w zespole ${dopKlubu(s.kluby[z.klubId].nazwa)}: wchodzi ${nz(s, wchodzi)} (nr ${s.zawodnicy[wchodzi]?.numer ?? "?"}), schodzi ${nz(s, schodzi)}${powod === "kontuzja" ? " (uraz)" : ""}.` });
  { const t = przekazanieOpaski(s, z, schodzi, powod === "kontuzja" ? "uraz" : "zmiana", `${m.min}`); if (t) m.komentarz.unshift({ min: `${m.min}'`, typ: "info", strona: z === m.dom ? "dom" : "gosc", tekst: t }); }
}
/** Lista 2 #42: Twoja dodatkowa zmiana z powodu wstrząśnienia mózgu (gdy rozgrywki przyjęły protokół IFAB). */
function zmianaWstrzasnieniaGraczaWew(s: StanGry, m: MeczLive, schodzi: string, wchodzi: string): string | null {
  return zmianaWstrzasnieniaL2R(s, m, schodzi, wchodzi, (zz, a, b, pw) => wykonajZmiane(s, m, zz, a, b, pw));
}
/** Twoja zmiana. Zwraca powód odmowy albo null. */
function zmianaGraczaWew(s: StanGry, m: MeczLive, schodzi: string, wchodzi: string): string | null {
  const z = m.moja === "dom" ? m.dom : m.gosc;
  if (m.koniec) return "Mecz się skończył.";
  if (!z.naBoisku.includes(schodzi)) return "Tego zawodnika nie ma na boisku.";
  if (!z.lawka.includes(wchodzi)) return "Tego zawodnika nie ma na ławce.";
  if (z.zmiany >= m.zasady.limit + dodatkoweZmianyL2R(m)) return `Wykorzystano limit zmian (${m.zasady.limit}).`;
  if (m.zasady.okna !== null && !przerwa(m) && z.oknaZmian.length >= m.zasady.okna && !z.oknaZmian.includes(m.min)) return `Wykorzystano ${odm(m.zasady.okna, "przerwę", "przerwy", "przerw")} w grze na zmiany — przepisy nie pozwalają na kolejną (poza przerwą między połowami).`;
  if (!m.zasady.powrotne && m.zmianyLog.some((x) => x.schodzi === wchodzi && x.klubId === z.klubId)) return "Zawodnik zmieniony nie może wrócić na boisko (w tej klasie nie ma zmian powrotnych).";
  { // przepis o młodzieżowcu: musi grać cały mecz — zejść może tylko za innego młodzieżowca
    const k = s.kluby[z.klubId]; const pz = k.poziom; const wym = m.puchar ? 0 : wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa);
    const mlody = (id: string) => !!s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], pz, s.sciezka);
    if (wym > 0 && mlody(schodzi) && !mlody(wchodzi) && z.naBoisku.filter(mlody).length <= wym - redukcjaMlodziezowcowL2R(m, z) && !wyjatekBramkarzaL2R(s, m, z, schodzi, wchodzi)) return `Przepis PZPN: młodzieżowiec musi grać cały mecz — zmień go tylko na innego młodzieżowca (wymagani: ${wym}).`;
  }
  { // limit zawodników spoza UE na boisku (regulaminy PZPN/ZPN; Ukraińcy niżej nie liczeni)
    const k = s.kluby[z.klubId]; const pz = k.poziom; const limit = limitSpozaUE(pz, s.sciezka, s.ligi[pz - 1]?.nazwa);
    const spoza = (id: string) => { const x = s.zawodnicy[id]; return !!x && !czyUE(x) && !(pz >= 5 && x.kraj === "Ukraina"); };
    const po = z.naBoisku.filter((id) => id !== schodzi).concat(wchodzi).filter(spoza).length;
    if (spoza(wchodzi) && po > limit) return `Przepis o cudzoziemcach: na boisku może być najwyżej ${limit} zawodników spoza UE.`;
  }
  wykonajZmiane(s, m, z, schodzi, wchodzi, "taktyczna");
  return null;
}
export const NAZWA_NAST: Record<Nastawienie, string> = { autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" };
function zmienTaktykeWew(s: StanGry, m: MeczLive, o: { nastawienie?: Nastawienie; formacja?: string }) {
  const z = m.moja === "dom" ? m.dom : m.gosc;
  if (o.nastawienie && o.nastawienie !== z.nastawienie) { z.nastawienie = o.nastawienie; s.taktyka.nastawienie = o.nastawienie; m.komentarz.unshift({ min: `${m.min}'`, typ: "taktyka", tekst: `📋 Zmiana nastawienia: ${NAZWA_NAST[o.nastawienie]}.` }); }
  if (o.formacja && o.formacja !== z.formacja && FORMACJE[o.formacja]) { z.formacja = o.formacja; m.komentarz.unshift({ min: `${m.min}'`, typ: "taktyka", tekst: `📋 Nowe ustawienie: ${o.formacja}.` }); }
  if (o.nastawienie && rnd() < 0.75) m.reakcjaAI = m.min + 2 + Math.floor(rnd() * 5); // trener rywala obserwuje i reaguje po kilku minutach (nastawienie; ustawienie — sesja 6 P37: taktykaZespolu/kontrTaktyka); losowanie z ziarna meczu (P43)
}
export const OKRZYKI: Record<Okrzyk, { nazwa: string; opis: string }> = {
  naprzod: { nazwa: "📣 Naprzód!", opis: "więcej ataku, ale też więcej luk z tyłu i zmęczenia" },
  spokojnie: { nazwa: "🧘 Spokojnie!", opis: "mniej fauli i kartek, nieco wolniejsza gra" },
  skrzydla: { nazwa: "↔️ Grajcie skrzydłami!", opis: "więcej dośrodkowań i główek" },
  pressing: { nazwa: "🔥 Pressing!", opis: "odbiór wysoko — szybciej tracicie siły, więcej fauli" },
  czas: { nazwa: "⏳ Gramy na czas", opis: "mniej akcji obu stron; ryzyko żółtej za grę na czas" },
};
/** Okrzyk z ławki — działa ok. 10 minut, potem drużyna wraca do planu (5 min przerwy między okrzykami). */
function okrzykWew(s: StanGry, m: MeczLive, t: Okrzyk): string | null {
  { const poza = trenerPozaLawka(m); if (poza) return poza; } // czerwona kartka / zakaz ławki — z linii instruuje asystent
  if (m.okrzyk && m.okrzyk.do >= m.min) return "Zawodnicy jeszcze realizują poprzednie polecenie.";
  m.okrzyk = { typ: t, do: m.min + 10 };
  m.komentarz.unshift({ min: `${m.min}'`, typ: "taktyka", tekst: `🗣 Trener ${s.trener ?? ""} krzyczy z linii: „${OKRZYKI[t].nazwa.replace(/^\S+\s/, "")}”` });
  return null;
}
/** Mowa w szatni w przerwie — efekt zależy od wyniku (realnie: ochrzan działa, gdy przegrywasz; pochwała, gdy prowadzisz). */
function mowaWPrzerwieWew(s: StanGry, m: MeczLive, t: Mowa): string {
  if (m.mowa) return "Mowa w szatni już była.";
  m.mowa = t;
  const r = m.moja === "dom" ? m.gd - m.gg : m.gg - m.gd;
  const efekt: Record<Mowa, number> = r > 0 ? { pochwala: 1.04, spokoj: 1.02, wiara: 1.0, ochrzan: 0.96 }
    : r < 0 ? { pochwala: 0.97, spokoj: 1.0, wiara: 1.04, ochrzan: szansa(0.65) ? 1.07 : 0.95 }
    : { pochwala: 1.0, spokoj: 1.02, wiara: 1.04, ochrzan: szansa(0.5) ? 1.04 : 0.97 };
  m.motMoj = efekt[t];
  const reakcja = m.motMoj >= 1.04 ? "Zawodnicy wychodzą z szatni nakręceni!" : m.motMoj > 1 ? "Drużyna spokojnie wraca na boisko." : m.motMoj === 1 ? "Słowa trenera nie zrobiły większego wrażenia." : "Część zawodników zwiesiła głowy — mowa nie trafiła.";
  const nazwa = { pochwala: "pochwała", spokoj: "spokojne wskazówki", wiara: "„wierzę w was!”", ochrzan: "ostra reprymenda" }[t];
  try { m.mowaTekst = przemowaTrenera(s, { rodzaj: "przerwa", typ: t, klubId: (m.moja === "dom" ? m.dom : m.gosc).klubId, rywalId: (m.moja === "dom" ? m.gosc : m.dom).klubId, moje: m.moja === "dom" ? m.gd : m.gg, ich: m.moja === "dom" ? m.gg : m.gd }); } catch { /* bez tekstu */ }
  m.komentarz.unshift({ min: "45'", typ: "taktyka", tekst: `🗣 W szatni: ${nazwa}. ${reakcja}` });
  for (const id of (m.moja === "dom" ? m.dom : m.gosc).naBoisku) { const z = s.zawodnicy[id]; if (z) z.morale = Math.max(0, Math.min(100, z.morale + (m.motMoj - 1) * 60)); }
  return reakcja;
}
/** Mowa w przerwie wybrana przez trenera AI (kariera zawodnika — klub gracza prowadzi trener AI): wynik do przerwy i
 *  charakter trenera z DNA (styl), deterministycznie. Skutki — ta sama `mowaWPrzerwie` co u menedżera. */
function mowaTreneraAIWew(s: StanGry, m: MeczLive): Mowa {
  const r = m.moja === "dom" ? m.gd - m.gg : m.gg - m.gd;
  const ch = charakterTrenera(s, (m.moja === "dom" ? m.dom : m.gosc).klubId);
  const ostry = ch.temperament === "nerwowy" || ch.styl === "pressing";
  return r > 0 ? (r >= 2 ? "spokoj" : "pochwala") : r < 0 ? (ostry && r <= -2 ? "ochrzan" : "wiara") : ostry ? "wiara" : "spokoj";
}
/** Podpowiedzi asystenta w trakcie meczu. */
export function podpowiedzi(s: StanGry, m: MeczLive): string[] {
  const z = m.moja === "dom" ? m.dom : m.gosc;
  const out: string[] = [];
  const r = m.moja === "dom" ? m.gd - m.gg : m.gg - m.gd;
  for (const id of z.naBoisku) {
    const p = s.zawodnicy[id]; if (!p) continue;
    if (m.urazy.some((u) => u.id === id && (u.dni ?? 99) > 3)) out.push(`🚑 ${nz(s, id)} gra z urazem — zmień go.`);
    else if (p.kondycja < 55) out.push(`🔋 ${nz(s, id)} opada z sił (${Math.round(p.kondycja)}%).`);
    if (z.zolte.includes(id) && m.min > 30) out.push(`🟨 ${nz(s, id)} „jedzie na kartce” — uważaj na drugą żółtą.`);
  }
  const pos = m.staty.posN ? m.staty.posD / m.staty.posN : 0.5;
  const naszePos = m.moja === "dom" ? pos : 1 - pos;
  if (naszePos < 0.4 && m.min > 20) out.push("📊 Rywal dominuje w posiadaniu — rozważ zmianę ustawienia albo pressing.");
  // sesja 6: minuty z planu na wynik (odprawa: „Gdy przegrywamy / prowadzimy — od minuty”), domyślnie 65 / 80; „wpuść napastnika”
  // tylko, gdy zostały zmiany i przerwy na nie; licznik zmian zawsze widoczny (nie wypada przy wielu podpowiedziach o zawodnikach)
  const odP = s.taktyka?.plany?.przegrywamy?.odMinuty ?? 65, odW = s.taktyka?.plany?.prowadzimy?.odMinuty ?? 80;
  const zmianyZostaly = z.zmiany < m.zasady.limit && (m.zasady.okna === null || z.oknaZmian.length < m.zasady.okna || przerwa(m));
  if (r < 0 && m.min >= odP && z.nastawienie !== "ofensywne") out.push(zmianyZostaly ? "⚔️ Przegrywamy — czas przejść na ofensywne i wpuścić napastnika." : "⚔️ Przegrywamy — czas przejść na ofensywne (zmiany wykorzystane).");
  if (r > 0 && m.min >= odW && z.nastawienie !== "obronne" && z.nastawienie !== "autobus") out.push("🛡 Prowadzimy — można zagęścić obronę i grać na czas.");
  const licznik = m.zasady.okna !== null ? `🔄 Zmiany: ${z.zmiany}/${m.zasady.limit}, przerwy na zmiany: ${z.oknaZmian.length}/${m.zasady.okna}.`
    : m.zasady.powrotne ? `🔄 Zmiany powrotne bez limitu (${z.zmiany} wykonanych).` : `🔄 Zmiany: ${z.zmiany}/${m.zasady.limit}.`;
  return [...out.slice(0, 5), licznik];
}
/** Dograj do końca bez oglądania (albo do przerwy), bez decyzji gracza. Sesja 6 (zgłoszenie sesji 3, 2.1.19): na czas autogry zmiany w drużynie gracza robi asystent
 *  jak trener AI (m.asystent → zmieniaGracz: planZmian, okienka minutyZmian, zmiany po urazie); taktyka zostaje z planów gracza. */
export function dograjDoKonca(s: StanGry, m: MeczLive, doPrzerwy = false) {
  podlaczBoisko2(m, null);
  const bylo = m.asystent, moj = m.moja ? (m.moja === "dom" ? m.dom : m.gosc).klubId : null;
  if (!bylo && m.moja && moj && prowadziGracz(s, moj)) m.asystent = m.moja;
  try { let n = 0; while (!m.koniec && n++ < 400) { krokMinuty(s, m); if (doPrzerwy && przerwa(m)) break; } } finally { m.asystent = bylo; }
}

/** Para meczu Twojej drużyny w bieżącej kolejce ligowej (gospodarz, gość) albo null (pauza). */
export function paraMojegoMeczu(s: StanGry): [string, string] | null {
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1];
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  return para ? [para[0], para[1]] : null;
}

// ═══════════════ 2.0.3: mecz z oczu zawodnika — decyzje rozlicza ten sam silnik (oba tryby) ═══════════════
type Oczy = NonNullable<MeczLive["oczy"]>;
const kl01 = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const zespolZawodnika = (m: MeczLive, id: string): ZespolLive | null => (m.dom.naBoisku.includes(id) ? m.dom : m.gosc.naBoisku.includes(id) ? m.gosc : null);
const rywalZespolu = (m: MeczLive, z: ZespolLive) => (z === m.dom ? m.gosc : m.dom);
const sdZ = (m: MeczLive, z: ZespolLive): "dom" | "gosc" => (z === m.dom ? "dom" : "gosc");

/** Włącz / wyłącz śledzenie zawodnika w meczu (kariera zawodnika: zawsze; menedżer: „śledź zawodnika”). */
export function sledzZawodnika(m: MeczLive, id: string | null, tryb: StanOczu["tryb"] = "menedzer", decyzje = true) {
  if (!id) { m.oczy = undefined; return; }
  if (m.oczy?.id === id) { m.oczy.tryb = tryb; m.oczy.decyzje = decyzje; if (!decyzje) { m.oczy.moment = undefined; m.oczy.wybor = undefined; } return; }
  m.oczy = nowyStanOczu(id, tryb, decyzje);
  const n = notaNaZywo(m, id); if (n != null) m.oczy.noty.push([m.min, n]);
}
/** Decyzja gracza w kluczowym momencie (zostanie rozegrana jako akcja następnej minuty). Zwraca powód odmowy albo null. */
function wybierzDecyzjeWew(m: MeczLive, rodzaj: Decyzja, auto = false): string | null {
  const o = m.oczy; if (!o?.moment) return "Teraz nie ma decyzji do podjęcia.";
  if (!o.moment.opcje.some((x) => x.rodzaj === rodzaj)) return "Ta decyzja nie pasuje do sytuacji.";
  o.wybor = { rodzaj, moment: o.moment, ...(auto ? { auto: true } : {}) }; o.moment = undefined;
  return null;
}
/** Przelicz szanse bieżącego momentu z aktualnego stanu zawodnika (kondycja spadła w pauzie, zmiana atrybutów w teście) —
 *  ta sama funkcja (zbudujMoment / szansaDecyzji), te same miejsce, rywal i kolega. */
function przeliczMomentWew(s: StanGry, m: MeczLive): MomentDecyzji | undefined {
  const o = m.oczy, mo = o?.moment; if (!o || !mo) return undefined;
  if (mo.typ === "karny") { o.moment = momentKarnego(s, m, o, !!mo.seria, mo.minTxt) ?? mo; return o.moment; }
  const z = s.zawodnicy[o.id]; if (!z) return mo;
  const k = kontekstOczu(s, m, o.id, mo.v, mo.y, mo.rywal, mo.kolega);
  o.moment = zbudujMoment(z, mo.typ, k, { min: mo.min, minTxt: mo.minTxt, x: mo.x, rywal: mo.rywal, kolega: mo.kolega });
  return o.moment;
}
/** Decyzja AI dla bieżącego momentu (gracz nie zdążył, dogrywanie meczu, test). */
function decyzjaAutoWew(m: MeczLive): Decyzja | null { const mo = m.oczy?.moment; if (!mo) return null; const r = wyborAI(mo); wybierzDecyzje(m, r, true); return r; }
/** Kto strzela następny karny w serii (id) — do decyzji zawodnika pod presją. */
export function nastepnyKarny(m: MeczLive): string | undefined {
  const k = m.karne; if (!k || k.zwyciezca) return undefined;
  const kolejD = (k.pierwszy ?? "dom") === "dom" ? k.d.length <= k.g.length : k.d.length < k.g.length;
  const lista = kolejD ? k.wykD : k.wykG, nr = (kolejD ? k.d : k.g).length;
  return lista[nr % Math.max(1, lista.length)];
}

function zapiszDecyzje(m: MeczLive, w: WyborOczu, p: number, sukces: boolean, efekt: string, notaPrzed: number, dPo = 0) {
  const o = m.oczy; if (!o) return;
  const nPo = Math.max(1, Math.min(10, (m.oceny[o.id] ?? notaPrzed) + dPo));
  o.historia.push({ min: m.min, minTxt: tekstMinuty(m), rodzaj: w.rodzaj, szansa: Math.round(p * 1000) / 1000, sukces, efekt, nota: [Math.round(notaPrzed * 10) / 10, Math.round(nPo * 10) / 10], ...(w.auto ? { auto: true } : {}) });
  if (o.historia.length > 80) o.historia.shift();
}

/** Kontekst decyzji z bieżącego stanu meczu (te same dane dla podglądu szans i dla rozliczenia). */
function kontekstOczu(s: StanGry, m: MeczLive, id: string, v: number, y: number, rywal?: string, kolega?: string, karny = false): KontekstDecyzji {
  const z = s.zawodnicy[id]; const moj = zespolZawodnika(m, id) ?? (m.moja === "dom" ? m.dom : m.gosc);
  const roz = Math.abs(m.gd - m.gg);
  const presja = Math.min(1, (m.min >= 75 ? 0.3 : m.min >= 60 ? 0.12 : 0) + (roz <= 1 ? 0.22 : 0) + (m.puchar ? 0.12 : 0) + (m.derby ? 0.1 : 0) + (karny ? 0.3 : 0) + (m.karne ? 0.25 : 0));
  // P109: styl sędziego (surowość z profilu obsady), VAR w meczu, „tylko kapitan rozmawia z sędzią” (przepisyGry2026)
  let sedzia = 1; try { sedzia = sedziaNaZywo(s, m).kartki(moj.klubId); } catch { /* bez obsady */ }
  let mowi = true; try { mowi = !tylkoKapitanObowiazuje(zasadyZmianUefa(s) ? "UEFA" : m.poziom <= 4 ? "PZPN" : "ZPN", `${s.sezon}-08-01`) || rozmowcaZSedzia(s, moj.klubId, moj.naBoisku, moj.opaska ?? null) === id; } catch { /* kapitanowie */ }
  return { v, y, rywal: rywal ? s.zawodnicy[rywal] : undefined, kolega: kolega ? s.zawodnicy[kolega] : undefined, bramkarz: bramkarz(s, rywalZespolu(m, moj)), kondycja: z?.kondycja ?? 80, forma: z?.forma ?? 0, pewnosc: m.pewnosc?.[id] ?? 0, presja, sedzia, varMecz: !!m.var, mowiZSedzia: mowi };
}
/** Rywal kryjący zawodnika (deterministycznie z ziarna minuty — bez ruszania losowania silnika). */
function rywalPrzy(s: StanGry, m: MeczLive, rz: ZespolLive, v: number, L: Los): string | undefined {
  const zs = rz.naBoisku.map((x) => s.zawodnicy[x]).filter((p) => p && p.poz !== "BR");
  if (!zs.length) return undefined;
  const waga = (p: Zawodnik) => (v >= 62 ? ({ OBR: 4, POM: 1.4, NAP: 0.2, BR: 0 } as Record<string, number>)[p.poz] : v >= 38 ? ({ OBR: 1, POM: 3, NAP: 1, BR: 0 } as Record<string, number>)[p.poz] : ({ OBR: 0.3, POM: 1.5, NAP: 3.5, BR: 0 } as Record<string, number>)[p.poz]) ?? 1;
  return L.wazone(zs, waga).id;
}
function momentKarnego(s: StanGry, m: MeczLive, o: Oczy, seria: boolean, minTxt: string): MomentDecyzji | undefined {
  const z = s.zawodnicy[o.id]; if (!z) return undefined;
  const moj = seria ? (m.dom.naBoisku.includes(o.id) || m.karne?.wykD.includes(o.id) ? m.dom : m.gosc) : zespolZawodnika(m, o.id); if (!moj) return undefined;
  const gk = o.karnyCzeka?.gk ? s.zawodnicy[o.karnyCzeka.gk] : bramkarz(s, rywalZespolu(m, moj));
  const k = kontekstOczu(s, m, o.id, 89, 50, gk?.id, undefined, true);
  const nr = seria && m.karne ? (moj === m.dom ? m.karne.d.length : m.karne.g.length) : 0;
  const base = seria ? pGolSerii(z, gk, nr) : pGolKarnego(m, z, gk);
  return zbudujMoment(z, "karny", k, { min: m.min, minTxt, x: moj === m.dom ? 89 : 11, rywal: gk?.id, seria }, (w) => szansaKarnego(base, w, z, gk, seria ? Math.min(1, 0.55 + nr * 0.1) : k.presja).gol);
}

/** Po każdej minucie: nota na żywo i wykrycie kluczowego momentu (piłka trafia do zawodnika albo jest blisko). */
function sledzOczu(s: StanGry, m: MeczLive, minTxt: string) {
  const o = m.oczy!; const id = o.id;
  const n = notaNaZywo(m, id);
  if (n != null && (!o.noty.length || o.noty[o.noty.length - 1][1] !== n)) { o.noty.push([m.min, n]); if (o.noty.length > 240) o.noty.splice(0, o.noty.length - 240); }
  glosyLawki(s, m);
  if (!o.decyzje || m.koniec || o.wybor || o.moment) return;
  if (m.karne) { if (nastepnyKarny(m) === id) o.moment = momentKarnego(s, m, o, true, minTxt); return; }
  if (o.karnyCzeka) { o.moment = momentKarnego(s, m, o, false, minTxt); return; }
  const z = s.zawodnicy[id]; const moj = zespolZawodnika(m, id);
  if (!z || !moj || przerwa(m) || m.zadymaPrzerwa || m.przerwaRac) { o.kontynuacja = undefined; return; }
  if (m.wazne && (m.wazne.typ === "gol" || m.wazne.typ === "przerwa" || m.wazne.typ === "koniec" || m.wazne.typ === "czerwona" || m.wazne.typ === "uraz")) { o.kontynuacja = undefined; return; }
  const rz = rywalZespolu(m, moj), sdM = sdZ(m, moj);
  const L = losAkcji(s, m, `oczyMoment|${id}|${o.historia.length}`);
  const vP = (p: { x: number }) => (sdM === "dom" ? p.x : 100 - p.x);
  const ustaw = (typ: MomentDecyzji["typ"], v: number, y: number, rywal?: string, kolega?: string) => {
    if (z.poz === "BR" && typ !== "sedzia" && (typ === "obrona" || v > 45)) return; // bramkarz: tylko wyprowadzenie piłki
    v = kl01(v, 3, 96); y = kl01(y, 2, 98);
    const k = kontekstOczu(s, m, id, v, y, rywal, kolega);
    o.moment = zbudujMoment(z, typ, k, { min: m.min, minTxt, x: sdM === "dom" ? v : 100 - v, rywal, kolega });
    o.ostMoment = m.min;
  };
  if (o.sedziaCzeka) { o.sedziaCzeka = undefined; ustaw("sedzia", 40, 50); return; } // P109: reakcja na gwizdek przeciw zawodnikowi
  if (o.kontynuacja) { const c = o.kontynuacja; o.kontynuacja = undefined; ustaw("atak", c.v, c.y, c.rywal ?? rywalPrzy(s, m, rz, c.v, L)); return; }
  if (m.min - o.ostMoment < 3 || m.min < 2) return;
  const sek = m.sekwencja; if (!sek.length) return;
  const ost = sek[sek.length - 1];
  if (ost.zdarzenie === "gol" || ost.zdarzenie === "karny" || ost.zdarzenie === "spalony") return;
  const mojaPilka = m.pilka.strona === sdM;
  const iP = sek.findIndex((p) => p.nosnik === id);
  if (mojaPilka && iP >= 0 && L.szansa(0.72)) { // piłka trafia do zawodnika
    const p = sek[iP]; const kol = sek.slice(0, iP).reverse().find((q) => q.nosnik && q.nosnik !== id)?.nosnik;
    ustaw("atak", vP(p) + L.zakres(-3, 6), p.y, rywalPrzy(s, m, rz, vP(p), L), kol); return;
  }
  const st = strefaZawodnika(z, vP(ost));
  const odl = (p: PunktAkcji) => Math.hypot(vP(p) - st.v, (p.y - st.y) * 0.8);
  const blisko = sek.reduce((b, p) => (odl(p) < odl(b) ? p : b), sek[0]);
  const d = odl(blisko);
  if (mojaPilka && d < 20 && L.szansa(0.3)) { const kol = blisko.nosnik && blisko.nosnik !== id ? blisko.nosnik : undefined; ustaw("atak", (vP(blisko) + st.v) / 2, (blisko.y + st.y) / 2, rywalPrzy(s, m, rz, st.v, L), kol); return; }
  if (!mojaPilka && d < 17 && L.szansa(z.poz === "OBR" ? 0.4 : z.poz === "POM" ? 0.3 : 0.14)) { const r = blisko.nosnik && rz.naBoisku.includes(blisko.nosnik) ? blisko.nosnik : rywalPrzy(s, m, rz, 100 - st.v, L); ustaw("obrona", vP(blisko), blisko.y, r); }
}

/** Decyzja przygotowana na tę minutę (wybór gracza albo — gdy moment wisi bez wyboru — decyzja AI). */
function przygotujWyborOczu(s: StanGry, m: MeczLive): { w: WyborOczu; strona: "dom" | "gosc" } | null {
  const o = m.oczy; if (!o) return null;
  let w = o.wybor;
  if (!w && o.moment) w = { rodzaj: wyborAI(o.moment), moment: o.moment, auto: true };
  o.moment = undefined; o.wybor = undefined;
  if (o.karnyCzeka && (!w || !czyKarny(w.rodzaj))) { const mo = momentKarnego(s, m, o, false, tekstMinuty(m)); if (mo) w = { rodzaj: wyborAI(mo), moment: mo, auto: true }; }
  if (!w) return null;
  const moj = zespolZawodnika(m, o.id);
  if (!moj || (czyKarny(w.rodzaj) && !o.karnyCzeka)) { o.karnyCzeka = undefined; return null; }
  const sdM = sdZ(m, moj);
  return { w, strona: w.moment.typ === "obrona" ? (sdM === "dom" ? "gosc" : "dom") : sdM };
}

/** Rozliczenie decyzji jako akcji minuty: tor piłki (3D), staty, gole, kartki i oceny — te same funkcje silnika co zawsze. */
function akcjaOczu(s: StanGry, m: MeczLive, w: WyborOczu, sek: PunktAkcji[], minZap: number, minTxt: string): boolean {
  const o = m.oczy!; const id = o.id, z = s.zawodnicy[id];
  const moj = zespolZawodnika(m, id)!, rz = rywalZespolu(m, moj), sdM = sdZ(m, moj), sdR: "dom" | "gosc" = sdM === "dom" ? "gosc" : "dom";
  const iM = sdM === "dom" ? 0 : 1, iR = 1 - iM;
  const XM = (v: number) => kl01(sdM === "dom" ? v : 100 - v), XR = (v: number) => kl01(sdR === "dom" ? v : 100 - v);
  const mom = w.moment, r = w.rodzaj, nPrzed = m.oceny[id] ?? 6;
  const p = mom.opcje.find((x) => x.rodzaj === r)?.szansa ?? 0.5;
  const gk = bramkarz(s, rz), fB = gk ? formy(gk) : { M: "bramkarz", D: "bramkarza", N: "bramkarzem" }, fZ = formy(z);
  const rywal = mom.rywal ? s.zawodnicy[mom.rywal] : undefined, fR = rywal ? formy(rywal) : { M: "rywal", D: "rywala", N: "rywalem" };
  const v = mom.v, y = mom.y;
  let gol = false, sukces = false, efekt = "";
  const kolegaDo = (wagaPoz: Record<string, number>, um: (q: Zawodnik) => number) => wybierzZ(s, moj.naBoisku.filter((x) => x !== id), (q) => (wagaPoz[q.poz] ?? 0.5) * Math.max(5, um(q)));
  const strzalKolegi = (k: Zawodnik, vS: number, yS: number, xgMn: number, finisz: Finisz, budowa: Parameters<typeof kodAkcjiNaZywo>[0] extends infer A ? A extends { rodzaj: "zGry"; budowa: infer B } ? B : never : never, asysta?: string): boolean => {
    const xg = Math.min(0.6, xgMiejsca(vS, yS) * xgMn);
    m.staty.strz[iM]++; m.staty.xg[iM] += xg; dotknij(m, k.id);
    sek.push({ x: XM(vS), y: yS, h: finisz === "glowka" ? 2.4 : 0, nosnik: k.id, zdarzenie: "strzal" });
    const atS = finisz === "glowka" ? uMix(k, [["glow", 0.7], ["skocz", 0.3]]) : uMix(k, [["wyk", 0.75], ["opan", 0.25]]);
    const pG = Math.min(0.7, xg * Math.max(0.7, Math.min(1.35, 1 + (atS - uMix(gk, [["ref", 0.6], ["jeden", 0.4]])) / 110)));
    if (rnd() < pG) {
      m.staty.celne[iM]++;
      zapiszGol(s, m, moj, sdM, k.id, asysta, "gol", minZap, minTxt, `⚽ GOOOL! ${nz(s, k.id)} — ${finisz === "glowka" ? "główka" : "strzał"}${asysta ? ` (asysta: ${nz(s, asysta)})` : ""}`, kodAkcjiNaZywo({ rodzaj: "zGry", budowa, finisz, asystent: asysta }));
      sek.push({ x: XM(100), y: wBramce(szansa(0.4)), h: finisz === "glowka" ? 0.4 : los(0, 0.8), hk: los(0.2, 2), nosnik: k.id, zdarzenie: "gol" });
      return true;
    }
    const celnyM = rnd() < 0.3 + xg * 0.8;
    if (celnyM) { m.staty.celne[iM]++; m.staty.obrony[iR]++; ocena(m, gk?.id, 0.15 + xg, "obrona strzału"); sek.push({ x: XM(99), y: wBramce(), hk: los(0.2, 1.8), nosnik: gk?.id, zdarzenie: "obrona" }); }
    else sek.push({ x: XM(100), y: szansa(0.5) ? los(30, 43.5) : los(56.5, 70), h: los(0, 1.2), hk: los(0.3, 2.6), zdarzenie: "strzal" });
    m.staty.strzaly.push({ x: XM(vS), y: yS, strona: sdM, gol: false, xg, kto: k.id, celny: celnyM });
    return false;
  };
  const strzalRywala = (sid: string | undefined, vS: number, yS: number, xg: number): boolean => {
    const st = sid ? s.zawodnicy[sid] : undefined; if (!st) return false;
    m.staty.strz[iR]++; m.staty.xg[iR] += xg; dotknij(m, st.id);
    sek.push({ x: XR(vS), y: yS, nosnik: st.id, zdarzenie: "strzal" });
    const gkM = bramkarz(s, moj);
    const pG = Math.min(0.6, xg * Math.max(0.7, Math.min(1.35, 1 + (uMix(st, [["wyk", 0.75], ["opan", 0.25]]) - uMix(gkM, [["ref", 0.6], ["jeden", 0.4]])) / 110)));
    if (rnd() < pG) {
      m.staty.celne[iR]++;
      zapiszGol(s, m, rz, sdR, st.id, undefined, "gol", minZap, minTxt, `⚽ GOOOL! ${nz(s, st.id)} wykorzystuje stratę`, kodAkcjiNaZywo({ rodzaj: "zGry", budowa: "bladRywala", finisz: vS >= 86 ? "samnasam" : "pole" }));
      sek.push({ x: XR(100), y: wBramce(), hk: los(0.2, 1.8), nosnik: st.id, zdarzenie: "gol" });
      return true;
    }
    const celnyR = rnd() < 0.45;
    if (celnyR) { m.staty.celne[iR]++; m.staty.obrony[iM]++; ocena(m, gkM?.id, 0.2, "obrona strzału"); sek.push({ x: XR(99), y: wBramce(), hk: los(0.2, 1.6), nosnik: gkM?.id, zdarzenie: "obrona" }); }
    else sek.push({ x: XR(100), y: szansa(0.5) ? los(32, 43.5) : los(56.5, 68), hk: los(0.3, 2.5), zdarzenie: "strzal" });
    m.staty.strzaly.push({ x: XR(vS), y: yS, strona: sdR, gol: false, xg, kto: st.id, celny: celnyR });
    return false;
  };
  const kom = (tekst: string, typ: TypKom = "akcja", strona: "dom" | "gosc" = sdM) => m.komentarz.unshift({ min: minTxt, typ, strona, tekst });
  if (czyKarny(r)) {
    // ——— rzut karny (w trakcie meczu) — decyzja pod presją ———
    const ck = o.karnyCzeka; o.karnyCzeka = undefined;
    const gkK = ck?.gk ? s.zawodnicy[ck.gk] : gk, fBK = gkK ? formy(gkK) : fB;
    const sk = szansaKarnego(pGolKarnego(m, z, gkK), r as WyborKarnego, z, gkK, kontekstOczu(s, m, id, 89, 50, gkK?.id, undefined, true).presja);
    sek.push({ x: XM(89.5), y: 50, nosnik: id, zdarzenie: "karny" });
    m.staty.strz[iM]++; m.staty.xg[iM] += 0.76;
    const los0 = rnd(); const pk = karnyLive(s, m, moj, sdM === "dom" ? m.gosc : m.dom, id, gkK?.id, los0 < sk.gol ? "gol" : los0 < sk.gol + sk.obrona ? "obrona" : "pudlo", sk.gol, sk.obrona, minZap, minTxt); // P2 (Przepis 14)
    const gy = r === "lewo" ? (sdM === "dom" ? los(45.6, 47) : los(53, 54.4)) : r === "prawo" ? (sdM === "dom" ? los(53, 54.4) : los(45.6, 47)) : los(48.6, 51.4);
    if (pk === "gol") {
      m.staty.celne[iM]++; sukces = true; efekt = "gol z karnego"; gol = true;
      zapiszGol(s, m, moj, sdM, id, undefined, "karny", minZap, minTxt, `⚽ GOOOL! ${fZ.M} — ${r === "panenka" ? "panenką, z zimną krwią" : r === "mocno" ? "huknął pod poprzeczkę" : r === "srodek" ? "w środek, bramkarz już leżał" : "pewnie w róg"}`, kodAkcjiNaZywo({ rodzaj: "karny", wariant: r === "panenka" ? "panenka" : r === "srodek" ? "srodek" : r === "mocno" ? "poprzeczka" : "rog" }));
      sek.push({ x: XM(100), y: gy, h: 0.3, hk: r === "mocno" ? los(1.9, 2.25) : r === "panenka" ? los(1.2, 1.9) : los(0.2, 1.4), nosnik: id, zdarzenie: "gol" });
    } else if (pk === "obrona") {
      m.staty.celne[iM]++; m.staty.obrony[iR]++; ocena(m, gkK?.id, 1, "obrona karnego"); ocena(m, id, -0.6, "karny obroniony"); efekt = "karny obroniony";
      sek.push({ x: XM(99), y: gy, hk: los(0.2, 1.4), nosnik: gkK?.id, zdarzenie: "obrona" });
      kom(`🧤 ${fBK.M} wyczuł ${fZ.D} — karny obroniony!`, "karny"); m.wazne = { typ: "karny", strona: sdM, tekst: "Karny obroniony!" };
    } else if (pk === "posredni") {
      ocena(m, id, -0.5, "karny — naruszenie przy wykonaniu"); efekt = "karny bez gola — rzut wolny pośredni"; m.wazne = { typ: "karny", strona: sdM, tekst: "Karny bez gola — rzut wolny pośredni!" };
    } else {
      ocena(m, id, -0.7, "karny zmarnowany"); efekt = "karny zmarnowany";
      sek.push({ x: XM(100), y: szansa(0.5) ? los(38, 44) : los(56, 62), h: 0.6, hk: los(2.5, 4), zdarzenie: "strzal" });
      kom(`❌ ${fZ.M} ${r === "panenka" ? "próbuje panenki — piłka ląduje w rękach… nie, nad poprzeczką!" : "pudłuje z jedenastu metrów!"}`, "karny"); m.wazne = { typ: "karny", strona: sdM, tekst: "Karny zmarnowany!" };
    }
    zapiszDecyzje(m, w, sk.gol, sukces, efekt, nPrzed);
    return gol;
  }
  if (mom.typ === "sedzia") {
    // ——— P109 (Przepis 12): reakcja na decyzję sędziego — spokój, rozmowa (kapitan) albo protest (dezaprobata = żółta) ———
    const k = kontekstOczu(s, m, id, v, y);
    sek.push({ x: XM(v), y, nosnik: id }); dotknij(m, id); // gra wstrzymana — piłka przy miejscu przewinienia
    if (r === "spokoj") { sukces = true; efekt = "spokojnie przyjął decyzję"; }
    else if (r === "rozmowa" || r === "protest") {
      const pK = kartkaReakcji(z, r, k);
      if (rnd() < pK) { dajKartke(s, m, moj, id, minZap, minTxt, "zolta", r === "protest" || !k.mowiZSedzia ? "okazywanie dezaprobaty słowem lub gestem" : "niesportowe zachowanie"); efekt = moj.czerwoni.includes(id) ? "czerwona kartka (druga żółta)" : "żółta kartka za dyskusję"; ocena(m, id, -0.2, "kartka za dyskusję z sędzią"); }
      else if (r === "rozmowa" && k.mowiZSedzia) { sukces = true; efekt = "rozmowa kapitana z sędzią"; kom(`🗣️ ${fZ.M} jako kapitan spokojnie rozmawia z sędzią.`); }
      else { sukces = true; efekt = r === "protest" ? "protest bez kartki" : "uniknął kartki"; kom(r === "protest" ? `😤 ${fZ.M} protestuje — sędzia tym razem tylko upomina słownie.` : `${fZ.M} podbiega do sędziego, ale ten odsyła go do kapitana.`); }
    }
    zapiszDecyzje(m, w, p, sukces, efekt, nPrzed);
    return false;
  }
  if (mom.typ === "atak") {
    // dojście piłki do zawodnika: kolega → zawodnik
    const kol = mom.kolega && moj.naBoisku.includes(mom.kolega) ? mom.kolega : kolegaDo({ OBR: 1.5, POM: 2.5, NAP: 1, BR: 0.3 }, (q) => uMix(q, [["podK", 0.6], ["wizja", 0.4]]))?.id;
    sek.push({ x: XM(v - 12 - los(0, 8)), y: kl01(y + los(-14, 14), 4, 96), nosnik: kol });
    sek.push({ x: XM(v), y, nosnik: id }); dotknij(m, id);
    if (r === "strzal") {
      const xg = xgMiejsca(v, y);
      m.staty.strz[iM]++; m.staty.xg[iM] += xg;
      sek.push({ x: XM(Math.min(95, v + 1)), y, nosnik: id, zdarzenie: "strzal" });
      if (rnd() < p) {
        m.staty.celne[iM]++; sukces = true; gol = true; efekt = "gol";
        const as = kol && szansa(0.65) ? kol : undefined;
        zapiszGol(s, m, moj, sdM, id, as, "gol", minZap, minTxt, `⚽ GOOOL! ${fZ.M} — ${v >= 88 ? "sam na sam, zimna krew" : v >= 78 ? "strzał z pola karnego" : "uderzenie z dystansu"}${as ? ` (asysta: ${nz(s, as)})` : ""}`, kodAkcjiNaZywo({ rodzaj: "zGry", budowa: "zbieranie", finisz: v >= 88 ? "samnasam" : v >= 78 ? "pole" : "dalekie", asystent: as }));
        sek.push({ x: XM(100), y: wBramce(szansa(0.4)), h: los(0, 0.8), hk: los(0.15, 2.1), nosnik: id, zdarzenie: "gol" });
      } else {
        const celny = rnd() < 0.28 + xg * 0.8 + (uMix(z, [["wyk", 0.5], ["dyst", 0.3], ["tech", 0.2]]) - 55) / 400;
        if (celny) { m.staty.celne[iM]++; m.staty.obrony[iR]++; ocena(m, gk?.id, 0.15 + xg, "obrona strzału"); ocena(m, id, 0.03, "strzał celny"); efekt = "strzał obroniony"; sek.push({ x: XM(99), y: wBramce(szansa(0.3)), hk: los(0.2, 1.9), nosnik: gk?.id, zdarzenie: "obrona" }); kom(`${fZ.M} uderza — ${fB.M} broni!`); if (szansa(0.4)) m.staty.rozne[iM]++; }
        else { ocena(m, id, xg >= 0.2 ? -0.25 : -0.08, "strzał niecelny"); efekt = "strzał niecelny"; sek.push({ x: XM(100), y: szansa(0.5) ? los(30, 43.5) : los(56.5, 70), h: los(0, 1.5), hk: los(0.2, 3.5), zdarzenie: "strzal" }); kom(`${fZ.M} strzela, ale niecelnie.`); }
        m.staty.strzaly.push({ x: XM(v), y, strona: sdM, gol: false, xg, kto: id, celny });
      }
    } else if (r === "symulacja") {
      // ——— P109 (Przepis 12): symulowanie faulu w polu karnym — karny, jeśli sędzia się nabierze; VAR może go odwołać ———
      const k = kontekstOczu(s, m, id, v, y, mom.rywal);
      sek.push({ x: XM(Math.min(95, v + 1)), y, nosnik: id, zdarzenie: "faul" });
      if (rnd() < p) {
        if (m.var && rnd() < 0.5) {
          const dv = decyzjaVar({ kategoria: "karny", powod: "karnyOdwolany", zmiana: true, skutek: "karny odwołany — symulacja" }); zapiszVar(m, dv, minZap, moj.klubId, id);
          dajKartke(s, m, moj, id, minZap, minTxt, "zolta", "symulowanie — próba wprowadzenia sędziego w błąd");
          efekt = "karny odwołany po VAR, żółta za symulację"; ocena(m, id, -0.35, "symulacja wykryta przez VAR"); kom(`📺 VAR: ${fZ.M} padł bez kontaktu — karny odwołany, żółta kartka za symulowanie.`, "kartka");
        } else {
          sukces = true; efekt = "sędzia dyktuje rzut karny"; kom(`🎭 ${fZ.M} pada w polu karnym — sędzia wskazuje na wapno!`, "karny");
          const wyk = wykonawca(s, moj, "karne");
          if (wyk && wyk.id === id) o.karnyCzeka = { strona: sdM, gk: gk?.id, min: m.min };
          else if (wyk) { const pG = pGolKarnego(m, wyk, gk); m.staty.strz[iM]++; m.staty.xg[iM] += 0.76; const r0 = rnd();
            const pk = karnyLive(s, m, moj, rz, wyk.id, gk?.id, r0 < pG ? "gol" : r0 < pG + 0.16 ? "obrona" : "pudlo", pG, 0.16, minZap, minTxt);
            if (pk === "gol") { m.staty.celne[iM]++; gol = true; zapiszGol(s, m, moj, sdM, wyk.id, undefined, "karny", minZap, minTxt, `⚽ GOOOL! ${nz(s, wyk.id)} z rzutu karnego`, kodAkcjiNaZywo({ rodzaj: "karny", wariant: "rog" })); }
            else { if (pk === "obrona") { m.staty.celne[iM]++; m.staty.obrony[iR]++; } kom(`❌ ${nz(s, wyk.id)} nie wykorzystuje rzutu karnego.`, "karny"); } }
        }
      } else if (rnd() < kartkaSymulacji(k)) {
        dajKartke(s, m, moj, id, minZap, minTxt, "zolta", "symulowanie — próba wprowadzenia sędziego w błąd");
        efekt = moj.czerwoni.includes(id) ? "czerwona kartka (druga żółta) za symulację" : "żółta kartka za symulację"; ocena(m, id, -0.3, "symulacja"); kom(`🟨 ${fZ.M} pada w polu karnym — sędzia nie ma wątpliwości: symulacja, żółta kartka.`, "kartka");
      } else { efekt = "sędzia każe grać dalej"; ocena(m, id, -0.1, "nieudane wymuszenie karnego"); kom(`${fZ.M} pada w polu karnym, ale sędzia każe grać dalej.`); }
    } else if (r === "podanie") {
      if (rnd() < p) {
        sukces = true; ocena(m, id, 0.1, "udane podanie"); pamiec(m, id, 0.08);
        const k = kolegaDo({ NAP: 3.5, POM: 2, OBR: 0.5, BR: 0 }, (q) => uMix(q, [["ust", 0.5], ["wyk", 0.5]]));
        const v2 = Math.min(93, v + 12 + los(0, 12)), y2 = los(28, 72);
        if (k) {
          sek.push({ x: XM(v2), y: y2, nosnik: k.id }); dotknij(m, k.id);
          kom(`🎯 ${fZ.M} ${v >= 60 ? "zagrywa prostopadle" : "rozgrywa"} do ${formy(k).D}${v2 >= 72 ? " — jest szansa!" : "."}`);
          if (v2 >= 70 && rnd() < 0.62) { gol = strzalKolegi(k, v2, y2, 1.25, v2 >= 86 ? "samnasam" : "pole", "prostopadla", id); efekt = gol ? "asysta" : "kluczowe podanie"; if (!gol) ocena(m, id, 0.06, "kluczowe podanie"); }
          else efekt = "celne podanie";
        } else efekt = "celne podanie";
      } else {
        ocena(m, id, -0.15, "strata"); pamiec(m, id, -0.1); efekt = "strata";
        const przech = rywalPrzy(s, m, rz, 100 - v, losAkcji(s, m, `oczyStrata|${id}`));
        sek.push({ x: XM(v + 6), y: kl01(y + los(-10, 10), 4, 96), nosnik: przech });
        kom(`${fZ.M} podaje niedokładnie — przechwyt ${przech ? formy(s.zawodnicy[przech]).D : "rywala"}.`);
        if (rnd() < 0.2) { const nap = wybierzZ(s, rz.naBoisku, (q) => (q.poz === "NAP" ? 4 : q.poz === "POM" ? 1.5 : 0.1)); if (strzalRywala(nap?.id, 80, los(35, 65), 0.09)) { gol = true; efekt = "strata i gol rywala"; } }
      }
    } else if (r === "drybling") {
      if (rnd() < p) {
        sukces = true; ocena(m, id, 0.2, "udany drybling"); pamiec(m, id, 0.15); efekt = "minął rywala";
        const v2 = Math.min(93, v + 10 + los(0, 6)), y2 = kl01(y + (50 - y) * 0.35, 4, 96);
        sek.push({ x: XM(v2), y: y2, nosnik: id });
        kom(`🕺 ${fZ.M} zwodem mija ${fR.D}!`);
        o.kontynuacja = { v: v2, y: y2 }; // co dalej? — następny moment od razu
      } else {
        ocena(m, id, -0.15, "strata w dryblingu"); pamiec(m, id, -0.1); efekt = "strata w dryblingu";
        sek.push({ x: XM(v + 3), y, nosnik: rywal?.id });
        if (rywal && rnd() < 0.24 * (z ? wplywStylu(z).faulowany : 1)) { // faul na dryblującym (2.1.11: styl „drybler” częściej faulowany)
          m.staty.faule[iR]++; sek.push({ x: XM(v + 3), y, nosnik: id, zdarzenie: "faul" }); efekt = "sfaulowany";
          kom(`${fR.M} fauluje ${fZ.D} — rzut wolny.`);
          if (rnd() < 0.3) dajKartke(s, m, rz, rywal.id, minZap, minTxt, "zolta", "faul na dryblującym");
        } else kom(`${fZ.M} próbuje minąć ${fR.D}, ale traci piłkę.`);
      }
    } else if (r === "dosrodkowanie") {
      const yW = y < 50 ? los(4, 14) : los(86, 96);
      sek.push({ x: XM(Math.max(v, 74)), y: yW, nosnik: id });
      if (rnd() < p) {
        sukces = true; ocena(m, id, 0.08, "udane dośrodkowanie");
        const g = kolegaDo({ NAP: 4, OBR: 1.2, POM: 1, BR: 0 }, (q) => uMix(q, [["glow", 0.6], ["skocz", 0.4]]));
        if (g) { gol = strzalKolegi(g, los(87, 94), los(40, 60), 0.95 + (uMix(g, [["glow", 0.6], ["skocz", 0.4]]) - 55) / 120, "glowka", "skrzydlo", id); efekt = gol ? "asysta" : "dośrodkowanie na głowę"; }
        kom(`↗️ ${fZ.M} dośrodkowuje w pole karne${g ? ` — ${formy(g).M} do główki!` : "."}`);
      } else {
        ocena(m, id, -0.06, "dośrodkowanie wybite"); efekt = "dośrodkowanie wybite";
        sek.push({ x: XM(90), y: los(40, 60), h: 2.5, nosnik: rywal?.id });
        if (szansa(0.35)) { m.staty.rozne[iM]++; efekt = "wybite na rożny"; }
        kom(`${fZ.M} dośrodkowuje, ${fR.M} wybija piłkę.`);
      }
    }
  } else {
    // ——— obrona: rywal z piłką w strefie zawodnika ———
    const vR = 100 - v;
    const kolR = wybierzZ(s, rz.naBoisku.filter((x) => x !== rywal?.id), (q) => (q.poz === "POM" ? 3 : q.poz === "OBR" ? 1.5 : 1));
    sek.push({ x: XR(vR - 12), y: kl01(y + los(-14, 14), 4, 96), nosnik: kolR?.id });
    sek.push({ x: XR(vR), y, nosnik: rywal?.id });
    if (r === "pressing") { const zz = s.zawodnicy[id]; if (zz) zz.kondycja = Math.max(25, zz.kondycja - 1.6); }
    if (rnd() < p) {
      sukces = true; ocena(m, id, r === "odbior" ? 0.22 : 0.18, r === "odbior" ? "odbiór" : "odbiór pressingiem"); pamiec(m, id, 0.1); efekt = r === "odbior" ? "odbiór" : "odbiór pressingiem";
      sek.push({ x: XR(vR + 1), y, nosnik: id }); dotknij(m, id);
      m.momentum += (sdM === "dom" ? 1 : -1) * 0.12;
      kom(r === "odbior" ? `🦵 ${fZ.M} czysto odbiera piłkę ${fR.D}!` : `🔥 ${fZ.M} doskakuje i odbiera piłkę wysoko!`);
      if (r === "pressing" && v >= 55 && rnd() < 0.35) { const k = kolegaDo({ NAP: 4, POM: 2, OBR: 0.3, BR: 0 }, (q) => u(q, "wyk")); if (k) { gol = strzalKolegi(k, Math.min(92, v + 14), los(32, 68), 1.2, "pole", "odbiorPressing", id); if (gol) efekt = "odbiór i asysta"; } }
    } else {
      ocena(m, id, r === "odbior" ? -0.08 : -0.03, r === "odbior" ? "nieudany odbiór" : "pressing ominięty"); pamiec(m, id, -0.05); efekt = r === "odbior" ? "nieudany odbiór" : "pressing ominięty";
      if (rnd() < ryzykoFaulu(z, r === "odbior" ? "odbior" : "pressing")) {
        m.staty.faule[iM]++; sek.push({ x: XR(vR + 1), y, nosnik: rywal?.id, zdarzenie: "faul" }); efekt = "faul"; o.sedziaCzeka = true; // P109: reakcja na gwizdek
        kom(`${fZ.M} spóźnia się i fauluje ${fR.D}.`);
        if (rnd() < (r === "odbior" ? 0.36 : 0.22)) { dajKartke(s, m, moj, id, minZap, minTxt, "zolta", r === "odbior" ? "spóźnione wejście" : "faul taktyczny"); efekt = moj.czerwoni.includes(id) ? "czerwona kartka" : "żółta kartka"; }
        if (vR >= 66 && rnd() < 0.35 && rz.naBoisku.length) { const wyk = wykonawca(s, rz, "wolne"); if (wyk && strzalRywala(wyk.id, Math.min(80, vR + 4), los(35, 65), 0.06)) { gol = true; efekt += ", gol z wolnego"; } }
      } else {
        kom(r === "odbior" ? `${fR.M} mija ${fZ.D} i idzie dalej!` : `${fR.M} wychodzi spod pressingu ${fZ.D}.`);
        if (rnd() < (vR >= 60 ? 0.42 : 0.18)) { if (strzalRywala(rywal?.id ?? kolR?.id, Math.min(90, vR + 12), los(32, 68), r === "odbior" ? 0.13 : 0.09)) { gol = true; efekt += " — gol rywala"; } }
        else sek.push({ x: XR(Math.min(90, vR + 15)), y: los(20, 80), nosnik: kolR?.id });
      }
    }
  }
  zapiszDecyzje(m, w, p, sukces, efekt, nPrzed);
  glosPoAkcji(s, m, r, sukces, efekt, mom.kolega);
  return gol;
}

// ——— głosy meczu (generator rozmów, system „meczZawodnika”): ławka i koledzy ———
export interface GlosMeczu { min: string; kto: string; tekst: string; rodzaj: "lawka" | "kolega" }
function faktyOczu(s: StanGry, m: MeczLive, kolega?: string): FaktyMeczu | null {
  const o = m.oczy; const z = o && s.zawodnicy[o.id]; if (!o || !z) return null;
  const moj = [m.dom, m.gosc].find((x) => x.naBoisku.includes(o.id) || x.lawka.includes(o.id) || x.zagrali.includes(o.id)) ?? (m.moja === "dom" ? m.dom : m.gosc);
  const md = moj === m.dom; const rk = s.kluby[(md ? m.gosc : m.dom).klubId];
  return { z, min: m.min, moje: md ? m.gd : m.gg, ich: md ? m.gg : m.gd, rywal: rk?.nazwa ?? "rywal", rywalMiasto: rk?.miasto, uSiebie: md, nota: notaNaZywo(m, o.id), kondycja: z.kondycja,
    kolega: kolega ? s.zawodnicy[kolega] : undefined, trener: md === (m.moja === "dom") ? undefined : (() => { const k = s.kluby[moj.klubId]; return k?.trenerNazwisko ? `${k.trenerImie ?? ""} ${k.trenerNazwisko}`.trim() : "Trener"; })(), ziarno: `${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.licznikDni ?? 0}|${o.id}` };
}
function dodajGlos(s: StanGry, m: MeczLive, rodzaj: "lawka" | "kolega", syt: SytuacjaLawki | SytuacjaKolegi, kolega?: string) {
  if (m.tlo) return; // mecz tła / próby testowe: bez głosów
  const o = m.oczy; const f = faktyOczu(s, m, kolega); if (!o || !f) return;
  const t = rodzaj === "lawka" ? podpowiedzTrenera(s, f, syt as SytuacjaLawki) : okrzykKolegi(s, f, syt as SytuacjaKolegi);
  (o.glosy ??= []).push({ min: tekstMinuty(m), kto: t.kto, tekst: t.tekst, rodzaj });
  if (o.glosy.length > 60) o.glosy.shift();
}
/** Raz na mecz (klucz) — podpowiedź trenera z ławki w typowych sytuacjach. */
function glosyLawki(s: StanGry, m: MeczLive) {
  const o = m.oczy!; const z = s.zawodnicy[o.id]; if (!z || m.koniec) return;
  const moj = zespolZawodnika(m, o.id); const flagi = (o.flagi ??= []);
  const raz = (k: string, syt: SytuacjaLawki) => { if (flagi.includes(k)) return false; flagi.push(k); dodajGlos(s, m, "lawka", syt); return true; };
  const bylNa = o.naBoisku; o.naBoisku = !!moj;
  if (!moj) return;
  if (bylNa === false) { o.odMin = m.min; raz("wejscie", "wejscie"); return; }
  if (m.min - (o.ostGlos ?? -9) < 4 && !(m.wazne?.typ === "przerwa")) return; // trener nie krzyczy co minutę
  const przed = flagi.length;
  glosyLawki2(s, m, z, moj, raz);
  if (flagi.length > przed) o.ostGlos = m.min;
}
function glosyLawki2(s: StanGry, m: MeczLive, z: Zawodnik, moj: ZespolLive, raz: (k: string, syt: SytuacjaLawki) => boolean) {
  const o = m.oczy!;
  if (m.wazne?.typ === "przerwa" && m.polowa === 1) { raz("przerwa", "przerwa"); return; }
  if (m.min <= 3) { raz("start", "start"); return; }
  if (o.karnyCzeka || (m.karne && nastepnyKarny(m) === o.id)) { raz(m.karne ? "karnySeria" : `karny${m.min}`, "karny"); return; }
  if (moj.zolte.includes(o.id)) { if (raz("kartka", "kartka")) return; }
  if (z.kondycja < 52 && m.min >= 55 && m.min - (o.odMin ?? 0) >= 15) { if (raz("zmeczenie", "zmeczenie")) return; }
  const md = moj === m.dom, ro = md ? m.gd - m.gg : m.gg - m.gd;
  if (m.min >= 68 && ro < 0) { if (raz("gonimy", "gonimy")) return; }
  if (m.min >= 75 && ro > 0) raz("prowadzimy", "prowadzimy");
}
/** Po decyzji: okrzyk kolegi (i czasem trener) — zależnie od skutku akcji. */
function glosPoAkcji(s: StanGry, m: MeczLive, r: Decyzja, sukces: boolean, efekt: string, kolega?: string) {
  const o = m.oczy!; const moj = zespolZawodnika(m, o.id);
  const kol = kolega && moj?.naBoisku.includes(kolega) ? kolega : moj?.naBoisku.find((x) => x !== o.id && s.zawodnicy[x]?.poz !== "BR");
  const syt: SytuacjaKolegi | null = czyKarny(r) ? (sukces ? "karnyGol" : "karnyPudlo")
    : efekt === "gol" ? "gol" : efekt.includes("asysta") ? "asysta" : efekt.startsWith("strata") || efekt === "pressing ominięty" || efekt === "nieudany odbiór" ? "strata"
    : efekt.startsWith("odbiór") ? "odbior" : efekt.startsWith("strzał") ? "pudlo" : efekt.includes("kartka") || efekt === "faul" ? "faul"
    : efekt === "minął rywala" ? "drybling" : efekt === "kluczowe podanie" || efekt === "celne podanie" || efekt === "dośrodkowanie na głowę" ? "podanie" : null;
  if (syt && kol) dodajGlos(s, m, "kolega", syt, kol);
  const h = o.historia, ost = h.slice(-2);
  if (!sukces && efekt.startsWith("strzał") && !(o.flagi ??= []).includes(`pudlo${Math.floor(m.min / 30)}`)) { o.flagi.push(`pudlo${Math.floor(m.min / 30)}`); dodajGlos(s, m, "lawka", "pudlo"); }
  else if (!sukces && efekt.startsWith("strata") && !(o.flagi ??= []).includes(`strata${Math.floor(m.min / 30)}`)) { o.flagi.push(`strata${Math.floor(m.min / 30)}`); dodajGlos(s, m, "lawka", "strata"); }
  else if (ost.length === 2 && ost.every((x) => x.sukces) && !(o.flagi ??= []).includes(`dobrze${Math.floor(m.min / 30)}`)) { o.flagi.push(`dobrze${Math.floor(m.min / 30)}`); dodajGlos(s, m, "lawka", "dobrze"); }
}

/** Tryb „ostatnie 15 min”: mecz leci szybko do wejścia zawodnika z ławki (AUTO zmienia sam, a najpóźniej od `odMin` trener
 *  wpuszcza go za najbardziej zmęczonego na tej samej pozycji — przepisy zmian sprawdza zmianaGracza). */
function wejscieZLawkiWew(s: StanGry, m: MeczLive, id: string, odMin = 75): { wszedl: boolean; tekst: string } {
  const zesp = [m.dom, m.gosc].find((z) => z.lawka.includes(id) || z.naBoisku.includes(id));
  if (!zesp) return { wszedl: false, tekst: "Nie ma Cię w kadrze meczowej." };
  let n = 0;
  while (!m.koniec && !m.karne && !zesp.naBoisku.includes(id) && n++ < 400) {
    if (m.polowa >= 2 && m.min >= odMin) break;
    krokMinuty(s, m); if (m.oczy) { m.oczy.moment = undefined; m.oczy.wybor = undefined; }
  }
  if (zesp.naBoisku.includes(id)) return { wszedl: true, tekst: `Wchodzisz na boisko w ${m.min}. minucie.` };
  if (m.koniec || m.karne) return { wszedl: false, tekst: "Mecz skończył się bez Twojego wejścia." };
  if (zesp.klubId !== (m.moja === "dom" ? m.dom : m.gosc).klubId) return { wszedl: false, tekst: "Zmiany robi trener rywala." };
  const ja = s.zawodnicy[id];
  const kand = zesp.naBoisku.map((x) => s.zawodnicy[x]).filter((p) => p && (ja?.poz === "BR" ? p.poz === "BR" : p.poz !== "BR"))
    .sort((a, b) => ((a.poz === ja?.poz ? 0 : 40) + a.kondycja + (m.oceny[a.id] ?? 6) * 6) - ((b.poz === ja?.poz ? 0 : 40) + b.kondycja + (m.oceny[b.id] ?? 6) * 6));
  for (const k of kand) { const blad = zmianaGracza(s, m, k.id, id); if (!blad) return { wszedl: true, tekst: `Trener wpuszcza Cię za ${formy(k).D} (${m.min}. min).` }; if (/limit|przerwy/.test(blad)) return { wszedl: false, tekst: blad }; }
  return { wszedl: false, tekst: "Trener nie znalazł miejsca na zmianę." };
}
/** Dograj mecz z decyzjami AI (gracz zszedł, dostał czerwoną albo chce szybciej). */
export function dograjZOczami(s: StanGry, m: MeczLive) { let n = 0; while (!m.koniec && n++ < 400) { krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m); } }
export { NAZWA_DECYZJI };

// P43: decyzje i polecenia w trakcie meczu losują z tego samego ziarna co minuty (powtórka i zapis w trakcie odtwarzają je 1:1)
export function startKarnych(...a: Parameters<typeof startKarnychWew>): ReturnType<typeof startKarnychWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => startKarnychWew(...a)) : startKarnychWew(...a); }
export function zmianaWstrzasnieniaGracza(...a: Parameters<typeof zmianaWstrzasnieniaGraczaWew>): ReturnType<typeof zmianaWstrzasnieniaGraczaWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => zmianaWstrzasnieniaGraczaWew(...a)) : zmianaWstrzasnieniaGraczaWew(...a); }
export function zmianaGracza(...a: Parameters<typeof zmianaGraczaWew>): ReturnType<typeof zmianaGraczaWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => zmianaGraczaWew(...a)) : zmianaGraczaWew(...a); }
export function zmienTaktyke(...a: Parameters<typeof zmienTaktykeWew>): ReturnType<typeof zmienTaktykeWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => zmienTaktykeWew(...a)) : zmienTaktykeWew(...a); }
export function okrzyk(...a: Parameters<typeof okrzykWew>): ReturnType<typeof okrzykWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => okrzykWew(...a)) : okrzykWew(...a); }
export function mowaWPrzerwie(...a: Parameters<typeof mowaWPrzerwieWew>): ReturnType<typeof mowaWPrzerwieWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => mowaWPrzerwieWew(...a)) : mowaWPrzerwieWew(...a); }
export function mowaTreneraAI(...a: Parameters<typeof mowaTreneraAIWew>): ReturnType<typeof mowaTreneraAIWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => mowaTreneraAIWew(...a)) : mowaTreneraAIWew(...a); }
export function wybierzDecyzje(...a: Parameters<typeof wybierzDecyzjeWew>): ReturnType<typeof wybierzDecyzjeWew> { const m = a[0] as MeczLive; return m?.los ? zLosem(m.los, () => wybierzDecyzjeWew(...a)) : wybierzDecyzjeWew(...a); }
export function przeliczMoment(...a: Parameters<typeof przeliczMomentWew>): ReturnType<typeof przeliczMomentWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => przeliczMomentWew(...a)) : przeliczMomentWew(...a); }
export function decyzjaAuto(...a: Parameters<typeof decyzjaAutoWew>): ReturnType<typeof decyzjaAutoWew> { const m = a[0] as MeczLive; return m?.los ? zLosem(m.los, () => decyzjaAutoWew(...a)) : decyzjaAutoWew(...a); }
export function wejscieZLawki(...a: Parameters<typeof wejscieZLawkiWew>): ReturnType<typeof wejscieZLawkiWew> { const m = a[1] as MeczLive; return m?.los ? zLosem(m.los, () => wejscieZLawkiWew(...a)) : wejscieZLawkiWew(...a); }
