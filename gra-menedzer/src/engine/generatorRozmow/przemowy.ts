// Przemowy trenera do drużyny (łatka 2.0.1) — przed meczem, w przerwie i po meczu — oraz reakcje szatni. JEDEN generator
// dla obu trybów: u menedżera mówi gracz (wybiera rodzaj mowy, skutki liczy przedmecz/meczNaZywo), w karierze zawodnika
// mówi trener AI (dzień meczowy w raporcie zawodnika). Tekst składany z niezależnych części (zwrot, kontekst meczu,
// sedno, konkret, zamknięcie) z prawdziwych danych: rywal, wynik, minuta, tabela, miasto, pogoda, kapitan, płeć trenera.
// Każdy tekst przechodzi przez strażnika unikalności (rejestr.tekstRozmowy).
import { odprawaPrzedmeczowa } from "../taktykaZespolu/odprawa";
import type { StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ } from "./los";
import { WSPOLNE } from "./wspolne";
import { zbudujKontekst, slotyKontekstu } from "./kontekst";
import { dopOsoby, imieINazwisko } from "../odmiana";
import { tekstRozmowy } from "./rejestr";
import { plecTrenera } from "./szatnia";

export type RodzajPrzemowy = "przed" | "przerwa" | "po";
/** Typy mów: przed meczem (przedmecz.MowaPrzed), w przerwie (meczNaZywo.Mowa), po meczu. */
export type TypPrzemowy = "motywacja" | "spokoj" | "taktyka" | "kibice" | "presja" | "kapitan" | "pochwala" | "wiara" | "ochrzan" | "wygrana" | "remis" | "porazka";

export interface DanePrzemowy {
  rodzaj: RodzajPrzemowy; typ: TypPrzemowy; klubId?: string; rywalId?: string;
  moje?: number; ich?: number; uSiebie?: boolean; derby?: boolean; underdog?: boolean; faworyt?: boolean;
  formacja?: string; pressing?: string; kapitan?: Pick<Zawodnik, "imie" | "nazwisko">; ziarno?: string;
}

const G: Gramatyka = {
  ...WSPOLNE,
  zwrot: ["[Panowie|Chłopaki|Słuchajcie|Dobra, panowie|Wszyscy tutaj, w kółko|Głowy do góry i słuchać]", "[Cisza na chwilę|Dwie minuty uwagi|Patrzcie na mnie]"],
  // ——— przed meczem ———
  przed_kontekst: [
    "[Dziś|Za [pół godziny|kwadrans|chwilę]] {rywal}[ na naszym boisku| u siebie| na wyjeździe|].",
    "[{rywal} przyjeżdża po punkty|{rywal} czeka na nas] — [{temp}°C na termometrze|trybuny już się zapełniają|{wMiescie} wszyscy czekają na ten mecz].",
    "[Jesteśmy {pozycja}. w tabeli|Jesteśmy na {pozycja}. miejscu|Mamy na koncie {punkty} pkt] — [dziś to zmieniamy|dziś dopisujemy kolejne|nikt nam tego za darmo nie da].",
  ],
  przed_motywacja: [
    "[Nikt w nas nie wierzy|W gazetach już nas skreślili|Bukmacherzy stawiają na nich]{underdogTxt}. [Zostawcie serce na tym boisku|Każdy pojedynek jest nasz|Każda piłka — nasza|Biegamy za siebie i za kolegę].",
    "[Chcę widzieć ogień|Chcę widzieć głód|Chcę widzieć drużynę, która gryzie trawę]. [Od pierwszej do ostatniej minuty|Do ostatniego gwizdka|Do upadłego].",
    "[Pracowaliśmy na to cały tydzień|Za nami ciężki mikrocykl|Każdy trening był pod ten mecz]. [Teraz pokażcie to na boisku|Teraz czas to zebrać|Dziś zbieramy plony].",
  ],
  przed_spokoj: [
    "[Spokojnie|Bez nerwów|Oddychamy]. [Jesteśmy dobrze przygotowani|Wiemy, co mamy robić|Plan jest prosty]. [Róbcie to, co na treningach|Krótko, prosto, cierpliwie|Piłka ma pracować, nie wy].",
    "[Wynik przyjdzie sam|Nie musimy strzelić w pierwszej minucie|Mamy dziewięćdziesiąt minut]. [Cierpliwość|Głowa zimna|Spokój przy piłce] — [to dziś nasza broń|tego od was chcę|reszta przyjdzie]."],
  przed_taktyka: [
    "[Przypominam|Ostatni raz|Jeszcze raz]: {formacja}, [{pressingTxt}|{pressingTxt}, bez wyjątków]. [Stałe fragmenty — każdy pilnuje swojego|Przy rożnych każdy zna swojego człowieka|Wolne pod naszą bramką: mur i krycie strefowe].",
    "[Na odprawie wszystko było jasne|Widzieliście wideo|Znacie ich słabe strony]: [{rywal} [gubi się przy szybkim odbiorze|zostawia miejsce za plecami bocznych|nie lubi grać pod pressingiem]|ich boczni podłączają się wysoko — tam jest miejsce]. [Do roboty!|Wykonujemy!|Tak gramy.]",
  ],
  przed_kibice: [
    "[Słyszycie ich?|Słyszycie trybuny?|Posłuchajcie tego śpiewu]. [Oni przyszli tu dla was|Przyszli dla was mimo {pogodaKrotko}]. [Grajcie dla nich|Niech dziś wyjdą dumni|Oddajcie im serce].",
    "[Nasi kibice przejechali kawał drogi|Sektor gości jest pełny|Za nami przyjechali nasi ludzie]. [Zasłużyli na walkę do ostatniej minuty|Nie możecie ich zawieść|Grajcie tak, żeby śpiewali w drodze powrotnej].",
  ],
  przed_presja: [
    "[Dziś nie ma wymówek|Żadnych wymówek]. [Ani murawa, ani sędzia, ani pogoda|Ani {temp} stopni, ani wiatr|Ani zmęczenie, ani kontuzje]. [Kto nie jest gotowy zostawić zdrowia — niech zostanie w szatni|Kto ma wątpliwości, niech powie teraz|Na boisko wychodzą tylko gotowi].",
    "[Wiecie, o co gramy|Ten mecz to nie jest zwykły mecz|Po tym meczu ludzie będą o nas mówić]. [Nie chcę słyszeć „prawie”|Nie ma „jakoś to będzie”|Liczy się tylko wynik].",
  ],
  przed_kapitan: [
    "[Kapitanie, twoje słowa|{kapitan}, powiedz coś|Oddaję głos kapitanowi]. — {kapitanNazw}: „[Panowie, w kółko!|Chłopaki, do mnie!|Dawajcie tu wszyscy!] [Gramy jeden za drugiego|Kto upadnie — podnosimy|Nikt nie gra sam]. [Na trzy!|Razem!|Idziemy!]”",
  ],
  // ——— przerwa ———
  przerwa_kontekst: [
    "[Po pierwszej połowie|Do przerwy|Czterdzieści pięć minut za nami]: {wynikTxt}[ z {rywalN}|].",
    "[{wynikTxt} — |Wynik {wynikTxt}, ]{ocenaPolowy}.",
  ],
  przerwa_pochwala: ["[Świetna robota|Tak trzymać|Dokładnie o to chodziło]. [Tak samo w drugiej połowie|Nie zwalniamy|Jeszcze czterdzieści pięć minut tego samego].", "[Widzę drużynę|Grają nasze nogi i głowy|Było widać trening]. [Pilnujmy koncentracji|Bez rozprężenia|Kolejny gol nas uspokoi]."],
  przerwa_spokoj: ["[Spokojnie|Bez paniki|Oddychamy]. [Trzymamy się planu|Róbmy swoje|Krócej przy piłce]. [Wszystko jest w naszych nogach|Druga połowa jest nasza|Mamy czas]."],
  przerwa_wiara: ["[Wierzę w was|Wierzę w tę drużynę|Widziałem, na co was stać]! [Wychodzimy i odwracamy ten mecz|Czterdzieści pięć minut to cała wieczność|Jedna bramka zmienia wszystko]!", "[Głowy do góry|Patrzcie na mnie]. [Jeszcze nic się nie skończyło|To jeszcze nie koniec|Rywal też się męczy]. [Idziemy po to|Wracamy w tym meczu]!"],
  przerwa_ochrzan: ["[Co to było?!|Co wy tam robicie?!|Tak się nie gra!] [Chcę widzieć walkę|Chcę widzieć ambicję|Gdzie jest pressing?!]. [Kto nie zacznie biegać — zmieniam|Druga połowa albo siedzicie|Jeszcze jedna taka połowa i porozmawiamy inaczej].", "[Wstyd|To nie jest drużyna, którą znam|Spaliśmy czterdzieści pięć minut]. [{rywal} robi z nami, co chce|Przegrywamy każdy pojedynek|Każda druga piłka jest ich]. [Obudźcie się|Teraz albo nigdy|Pokażcie charakter]!"],
  // ——— po meczu ———
  po_kontekst: ["[Koniec|Po meczu|Ostatni gwizdek]: {wynikTxt}[ z {rywalN}|].", "{wynikTxt}[, {kolejka}. kolejka|]."],
  po_wygrana: ["[Brawo|Dobra robota|Zasłużone trzy punkty]. [Cieszcie się dziś wieczorem|Dziś świętujemy, jutro regeneracja|Należy się wam], [ale od wtorku głowa do pracy|a w poniedziałek wracamy do roboty|tylko z umiarem]."],
  po_remis: ["[Punkt to punkt|Remis — szanujemy|Nie przegraliśmy]. [Ale stać nas było na więcej|Szkoda tych sytuacji|Zabrakło kropki nad i]. [Wyciągamy wnioski|Analiza w poniedziałek|Pracujemy dalej]."],
  po_porazka: ["[Głowy do góry|Nie spuszczać głów|Bez rozpaczy]. [Przegraliśmy mecz, nie sezon|To boli i ma boleć|Ten wynik zostaje w tej szatni]. [W poniedziałek analiza|Wyciągniemy wnioski|Odpowiemy w następnej kolejce]."],
  // konkrety (czwarta część przemowy): plan na początek meczu, na drugą połowę, na najbliższe dni
  przed_konkret: ["[Pierwsze dziesięć minut|Pierwszy kwadrans|Początek meczu] [— wysoko i agresywnie|— spokojnie, bez ryzyka|— uważamy na ich stałe fragmenty|— dużo biegania bez piłki]. [Bramkarz organizuje obronę.|Mówimy do siebie.|Obrona trzyma linię.|]", "[Ławka gotowa od 60. minuty|Zmiennicy, bądźcie gotowi|Kto wejdzie, ma wnieść energię]. [Nikt nie siedzi tu za karę.|Każdy będzie potrzebny.|]"],
  przerwa_konkret: ["[Na drugą połowę|Od wznowienia|Po przerwie] [przesuwamy się wyżej|gramy szerzej|szybciej do przodu|więcej strzałów z dystansu|pilnujemy ich lewej strony]. [Bez głupich fauli.|Uważajcie na kartki.|Mówcie do siebie.|]", "[Pij wodę i słuchaj|Dwie minuty na oddech|Masażyści, szybko] — [za chwilę wychodzimy|sędzia zaraz woła|zaczynamy od wznowienia]."],
  po_plan: ["[Jutro|W poniedziałek|Pojutrze|Rano] [regeneracja|rozruch|basen i sauna|analiza wideo|lekki trening] o [9:30|10:00|10:30|11:00|16:00]. [Bez spóźnień.|Wszyscy obecni.|Lekarz czeka na tych z urazami.|Kto ma stłuczenia — do fizjo.|]"],
  // reakcje szatni
  reakcja_plus: ["[Tak jest, <a:trenerze|pani trener>!|Dawaj, panowie, idziemy po to!|Zrobimy to!|Jesteśmy gotowi!|Do końca, razem!|Słyszeliście? Idziemy!|Jedziemy z tym!|Dziś nas nikt nie zatrzyma!]"],
  reakcja_zero: ["[Dobra, słyszeliśmy.|Jasne…|Okej.|Wiadomo.|No to gramy.|Przyjęte.]"],
  reakcja_minus: ["[Znowu to samo…|Łatwo powiedzieć.|(cisza — kilku zawodników patrzy w podłogę)|(ktoś wzdycha głośno)|Ta, jasne…|(ktoś poprawia getry, nie podnosząc wzroku)]"],
};

function sloty(s: StanGry, d: DanePrzemowy): Record<string, WartoscSlotu> {
  let sl: Record<string, WartoscSlotu> = {};
  try { sl = { ...slotyKontekstu(zbudujKontekst(s)) }; } catch { /* */ }
  const ryw = d.rywalId ? s.kluby[d.rywalId] : undefined;
  sl.rywal = ryw?.nazwa ?? null; sl.rywalN = ryw?.nazwa ?? null;
  sl.pogodaKrotko = s.prognoza?.temp != null ? (s.prognoza.temp < 5 ? "mrozu" : s.prognoza.temp > 26 ? "upału" : null) : null;
  sl.underdogTxt = d.underdog && ryw ? ` — ${ryw.nazwa} przyjeżdża tu po trzy punkty` : "";
  sl.formacja = d.formacja ?? null;
  sl.pressingTxt = d.pressing === "wysoki" ? "wysoki pressing od pierwszej minuty" : d.pressing === "niski" ? "cofamy się i czekamy na kontrę" : "zwarta linia i doskok";
  if (d.kapitan) { sl.kapitan = imieINazwisko(d.kapitan); sl.kapitanNazw = d.kapitan.nazwisko; sl.kapitanD = dopOsoby(d.kapitan); }
  if (d.moje != null && d.ich != null) {
    sl.wynikTxt = `${d.moje}:${d.ich}`;
    const r = d.moje - d.ich;
    sl.ocenaPolowy = r > 1 ? "[kontrolujemy mecz|jest dobrze, ale to nie koniec]" : r === 1 ? "[prowadzimy jedną bramką|wąskie prowadzenie]" : r === 0 ? "[wszystko otwarte|nic jeszcze nie jest rozstrzygnięte]" : `[brakuje nam ${["", "jednej bramki", "dwóch bramek", "trzech bramek"][-r] ?? "kilku bramek"}|musimy gonić]`;
  }
  return sl;
}

/** Przemowa trenera (pełny tekst, unikalny w zapisie). */
export function przemowaTrenera(s: StanGry, d: DanePrzemowy, o: { zapisz?: boolean } = {}): string {
  const plec = plecTrenera(s);
  const ziarno = d.ziarno ?? `${d.klubId ?? s.mojKlub}|${s.sezon}|${(s as { licznikDni?: number }).licznikDni ?? 0}|${s.kolejka}|${d.rodzaj}|${d.typ}`;
  const sl = sloty(s, d);
  const czesci: Record<RodzajPrzemowy, string[]> = {
    przed: ["#zwrot#.", "#przed_kontekst#", `#przed_${d.typ}#`, "#przed_konkret#"],
    przerwa: ["#zwrot#.", "#przerwa_kontekst#", `#przerwa_${d.typ}#`, "#przerwa_konkret#"],
    po: ["#zwrot#.", "#po_kontekst#", `#po_${d.typ}#`, "#po_plan#"],
  };
  let uwagaRywala: string[] | undefined;
  if (d.rodzaj === "przed" && d.rywalId) try {
    const o = odprawaPrzedmeczowa(s, { klubId: d.rywalId, uSiebie: !!d.uSiebie, puchar: false });
    const sl0 = o?.slabe[0]?.replace(/\.$/, ""), gw = o?.gwiazda;
    const w: string[] = [];
    if (gw) w.push(`Uważajcie na ${gw.nazwisko} — ${gw.opis.replace(/\.$/, "")}.`, `${gw.nazwisko} to ich najgroźniejszy zawodnik, nie dajemy mu miejsca.`);
    if (sl0) w.push(`Ich słaby punkt: ${sl0.charAt(0).toLowerCase()}${sl0.slice(1)}.`, `Z odprawy pamiętacie: ${sl0.charAt(0).toLowerCase()}${sl0.slice(1)}.`);
    if (w.length) uwagaRywala = w;
  } catch { /* odprawa niedostępna — przemowa bez uwag o rywalu */ }
  const gen = (p: number) => {
    const g = new Generator({ r: losZ(`przemowa|${ziarno}|${p}`), gram: G, sloty: sl, plecMowiacego: plec, plecAdresata: "M", pamiec: new PamiecFraz(80) });
    const cz = czesci[d.rodzaj].map((c) => g.rozwin(c)).filter((x): x is string => !!x);
    // sesja 6 (pkt 46–50, treść zależna od odprawy): przed meczem trener mówi to samo, co odprawa o rywalu — groźny zawodnik
    // i słaba strona (taktykaZespolu.odprawaPrzedmeczowa), gdy odprawa je ma
    if (d.rodzaj === "przed" && uwagaRywala) cz.splice(Math.max(1, cz.length - 1), 0, uwagaRywala[Math.floor(g.r() * uwagaRywala.length)]);
    // kolejność: zwrot zawsze na początku, kontekst i sedno czasem zamienione (wariant)
    if (cz.length >= 3 && g.r() < 0.35) [cz[1], cz[2]] = [cz[2], cz[1]];
    if (cz.length === 4 && g.r() < 0.3) cz.pop(); // czasem bez konkretu
    return popraw(cz.join(" "));
  };
  return tekstRozmowy(s, d.rodzaj === "przerwa" ? "przerwa" : "przemowaPrzed", ziarno, gen, { zapisz: o.zapisz }).tekst;
}

/** Reakcja zawodnika w szatni na przemowę (plus / zero / minus) — krótka, losowana z ziarna. */
export function reakcjaSzatni(s: StanGry, nastroj: "plus" | "zero" | "minus", ziarno: string): string {
  const g = new Generator({ r: losZ(`reakcja|${ziarno}`), gram: G, sloty: {}, plecMowiacego: "M", plecAdresata: plecTrenera(s), pamiec: new PamiecFraz(30) });
  return popraw(g.symbol(`reakcja_${nastroj}`) ?? "Okej.");
}
