// Przemowy trenera do drużyny (łatka 2.0.1) — przed meczem, w przerwie i po meczu — oraz reakcje szatni. JEDEN generator
// dla obu trybów: u menedżera mówi gracz (wybiera rodzaj mowy, skutki liczy przedmecz/meczNaZywo), w karierze zawodnika
// mówi trener AI (dzień meczowy w raporcie zawodnika). Tekst składany z niezależnych części (zwrot, kontekst meczu,
// sedno, konkret, zamknięcie) z prawdziwych danych: rywal, wynik, minuta, tabela, miasto, pogoda, kapitan, płeć trenera.
// Każdy tekst przechodzi przez strażnika unikalności (rejestr.tekstRozmowy).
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
  przed_kontekst: ["{miejsce} [Po drugiej stronie {rywal}.|Nasz rywal to {rywal}.|]"],
  przed_motywacja: [
    "{rola} [Pierwszy pojedynek, potem drugi. Tak się wchodzi w mecz.|Przegrasz piłkę, od razu pomóż koledze ją odzyskać.]",
    "[Chcę widzieć ogień|Chcę widzieć głód|Chcę widzieć drużynę, która gryzie trawę]. [Od pierwszej do ostatniej minuty|Do ostatniego gwizdka|Do upadłego].",
    "[Pracowaliśmy na to cały tydzień|Za nami ciężki mikrocykl|Każdy trening był pod ten mecz]. [Teraz pokażcie to na boisku|Teraz czas to zebrać|Dziś zbieramy plony].",
  ],
  przed_spokoj: [
    "[Spokojnie|Bez nerwów|Oddychamy]. [Jesteśmy dobrze przygotowani|Wiemy, co mamy robić|Plan jest prosty]. [Róbcie to, co na treningach|Krótko, prosto, cierpliwie|Piłka ma pracować, nie wy].",
    "[Wynik przyjdzie sam|Nie musimy strzelić w pierwszej minucie|Mamy dziewięćdziesiąt minut]. [Cierpliwość|Głowa zimna|Spokój przy piłce] — [to dziś nasza broń|tego od was chcę|reszta przyjdzie]."],
  przed_taktyka: [
    "[Przypominam|Ostatni raz|Jeszcze raz]: {formacja}, [{pressingTxt}|{pressingTxt}, bez wyjątków]. [Stałe fragmenty — każdy pilnuje swojego|Przy rożnych każdy zna swojego człowieka|Wolne pod naszą bramką: mur i krycie strefowe].",
    "[Jeśli zamkną nam środek, przenieście piłkę na drugą stronę.|Gdy jeden wychodzi do piłki, drugi pokazuje się za jego plecami.] [Rozejrzyjcie się przed przyjęciem.|Dajcie koledze dwie opcje podania.]",
  ],
  przed_kibice: [
    "{trybuny} [Po stracie wracamy wszyscy.|Pokażcie im, że warto być z nami do ostatniego gwizdka.]",
    "[Zagrajcie dla tych, którzy są z nami również po porażkach.|Pomyślcie o ludziach, którzy co tydzień trzymają za nas kciuki.]",
  ],
  przed_presja: [
    "[Dziś nie ma wymówek|Żadnych wymówek]. [Ani murawa, ani sędzia, ani pogoda|Ani {temp} stopni, ani wiatr|Ani zmęczenie, ani kontuzje]. [Kto nie jest gotowy zostawić zdrowia — niech zostanie w szatni|Kto ma wątpliwości, niech powie teraz|Na boisko wychodzą tylko gotowi].",
    "[Wiecie, o co gramy|Ten mecz to nie jest zwykły mecz|Po tym meczu ludzie będą o nas mówić]. [Nie chcę słyszeć „prawie”|Nie ma „jakoś to będzie”|Liczy się tylko wynik].",
  ],
  przed_kapitan: [
    "[Kapitanie, twoje słowa|{kapitan}, powiedz coś|Oddaję głos kapitanowi]. — {kapitanNazw}: „[Panowie, w kółko!|Chłopaki, do mnie!|Dawajcie tu wszyscy!] [Gramy jeden za drugiego|Kto upadnie — podnosimy|Nikt nie gra sam]. [Na trzy!|Razem!|Idziemy!]”",
  ],
  // ——— przerwa ———
  przerwa_kontekst: ["[Do przerwy|Po pierwszej połowie] {wynikTxt}.", "{ocenaPolowy}. [Na tablicy|Mamy] {wynikTxt}."],
  przerwa_pochwala: ["[Świetna robota|Tak trzymać|Dokładnie o to chodziło]. [Tak samo w drugiej połowie|Nie zwalniamy|Jeszcze czterdzieści pięć minut tego samego].", "[Widzę drużynę|Grają nasze nogi i głowy|Było widać trening]. [Pilnujmy koncentracji|Bez rozprężenia|Kolejny gol nas uspokoi]."],
  przerwa_spokoj: ["[Spokojnie|Bez paniki|Oddychamy]. [Trzymamy się planu|Róbmy swoje|Krócej przy piłce]. [Wszystko jest w naszych nogach|Druga połowa jest nasza|Mamy czas]."],
  przerwa_wiara: ["[Wierzę w was.|Wiem, na co was stać.] {celPolowy}", "[Jeden pomaga drugiemu.|Rozmawiajcie ze sobą.] {celPolowy}"],
  przerwa_ochrzan: ["[Co to było?!|Co wy tam robicie?!|Tak się nie gra!] [Chcę widzieć walkę|Chcę widzieć ambicję|Gdzie jest pressing?!]. [Kto nie zacznie biegać — zmieniam|Druga połowa albo siedzicie|Jeszcze jedna taka połowa i porozmawiamy inaczej].", "[Wstyd|To nie jest drużyna, którą znam|Spaliśmy czterdzieści pięć minut]. [{rywal} robi z nami, co chce|Przegrywamy każdy pojedynek|Każda druga piłka jest ich]. [Obudźcie się|Teraz albo nigdy|Pokażcie charakter]!"],
  // ——— po meczu ———
  po_kontekst: ["[Kończymy mecz wynikiem|Po ostatnim gwizdku mamy] {wynikTxt}.", "Rywal to {rywal}. Wynik {wynikTxt}."],
  po_wygrana: ["[Brawo, panowie.|Dobra robota.] [Zapamiętajcie to uczucie.|Dziś cieszymy się razem, całą drużyną.]"],
  po_remis: ["[Remis.|Dziś bez rozstrzygnięcia.] [Pomyślcie, co mogliśmy zrobić inaczej.|Zastanówcie się, gdzie mogliśmy zyskać przewagę.]"],
  po_porazka: ["[Wiem, że boli.|Nikt nie lubi przegrywać.] [Nie szukamy winnego.|Biorę odpowiedzialność za ten wynik.] [Wrócimy do tego na spokojnie.|Przeanalizujemy to razem.]"],
  przed_konkret: ["[Od początku|Od pierwszej piłki] {pressingTxt}. [Mówcie sobie, kto ma czas.|Pilnujcie odległości między liniami.]", "[Po podaniu od razu pokaż się do gry.|Zanim przyjmiesz, sprawdź, kto za tobą stoi.]"],
  przerwa_konkret: ["{radaPolowy}", "[Przy stałych fragmentach najpierw ustalamy krycie.|Gdy tracimy piłkę, najbliższy spowalnia akcję, reszta wraca.]"],
  po_plan: ["[Na treningu wrócimy do szczegółów.|Teraz odpocznijcie.] [Jeśli ktoś czuje ból, powiedzcie o tym od razu.|Kto chce pogadać, zostaję w szatni.]"],
  // reakcje szatni
  reakcja_plus: ["[Tak jest, <a:trenerze|pani trener>!|Dawaj, panowie, idziemy po to!|Zrobimy to!|Jesteśmy gotowi!|Do końca, razem!|Słyszeliście? Idziemy!|Jedziemy z tym!|Dziś nas nikt nie zatrzyma!]"],
  reakcja_zero: ["[Dobra, słyszeliśmy.|Jasne…|Okej.|Wiadomo.|No to gramy.|Przyjęte.]"],
  reakcja_minus: ["[Znowu to samo…|Łatwo powiedzieć.|(cisza — kilku zawodników patrzy w podłogę)|(ktoś wzdycha głośno)|Ta, jasne…|(ktoś poprawia getry, nie podnosząc wzroku)]"],
};

function sloty(s: StanGry, d: DanePrzemowy): Record<string, WartoscSlotu> {
  let sl: Record<string, WartoscSlotu> = {};
  try { sl = { ...slotyKontekstu(zbudujKontekst(s)) }; } catch { /* */ }
  const ryw = d.rywalId ? s.kluby[d.rywalId] : undefined;
  sl.rywal = ryw?.nazwa ?? null;
  sl.miejsce = d.uSiebie == null ? "[Zaraz wychodzimy.|Czas na mecz.]" : d.uSiebie
    ? "[Gramy u siebie.|Dzisiaj to nasze boisko.]" : "[Gramy na wyjeździe.|Dziś jesteśmy gośćmi.]";
  sl.trybuny = d.uSiebie == null ? "Pamiętajcie o naszych kibicach." : d.uSiebie
    ? "[U siebie gramy też dla ludzi na trybunach.|Niech nasi kibice mają dziś powód do dumy.]"
    : "[Zagrajcie dla tych, którzy pojechali za nami.|Niech nasi kibice mają o czym opowiadać w drodze powrotnej.]";
  sl.rola = d.underdog ? "To oni są faworytem." : d.faworyt ? "Wszyscy oczekują od nas zwycięstwa." : "Zaczynamy od zera.";
  sl.celPolowy = "Zagrajcie odważnie.";
  sl.radaPolowy = "Rozmawiajcie ze sobą przy kryciu.";
  sl.formacja = d.formacja ?? null;
  sl.pressingTxt = d.pressing === "wysoki" ? "wysoki pressing od pierwszej minuty" : d.pressing === "niski" ? "cofamy się i czekamy na kontrę" : "zwarta linia i doskok";
  if (d.kapitan) { sl.kapitan = imieINazwisko(d.kapitan); sl.kapitanNazw = d.kapitan.nazwisko; sl.kapitanD = dopOsoby(d.kapitan); }
  if (d.moje != null && d.ich != null) {
    sl.wynikTxt = `${d.moje}:${d.ich}`;
    const r = d.moje - d.ich;
    sl.celPolowy = r > 0 ? "[Utrzymajmy przewagę.|Nie cofajmy się pod własną bramkę.]"
      : r === 0 ? "[Ten mecz jest do wygrania.|Zagrajmy o zwycięstwo.]"
      : r === -1 ? "[Jedna bramka i mamy remis.|Wystarczy jedna dobra akcja, żeby wyrównać.]"
      : "[Najpierw odrabiamy jedną bramkę.|Nie odrobimy wszystkiego jednym podaniem.]";
    sl.radaPolowy = r > 0 ? "Po odbiorze przytrzymajcie piłkę, dajcie kolegom wyjść."
      : r === 0 ? "Przy dośrodkowaniu jeden idzie na krótki słupek, drugi zamyka akcję."
      : "Szukajcie podania między liniami, ale zostawcie asekurację.";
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
  const gen = (p: number) => {
    const g = new Generator({ r: losZ(`przemowa|${ziarno}|${p}`), gram: G, sloty: sl, plecMowiacego: plec, plecAdresata: "M", pamiec: new PamiecFraz(80) });
    const cz = czesci[d.rodzaj].map((c) => g.rozwin(c)).filter((x): x is string => !!x);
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
