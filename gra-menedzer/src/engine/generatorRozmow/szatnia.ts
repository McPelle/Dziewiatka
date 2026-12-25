// Generator rozmów — szatnia i trener (łatka 2.0.1). Wspólny dla obu trybów (zasada jednego silnika):
//  • rozmowa zawodnika z trenerem o prośbie (minuty, pozycja, opaska, stałe fragmenty, rola lidera) — w karierze zawodnika
//    trener to trener AI, w karierze menedżera trenerem jest gracz (zawodnik przychodzi z prośbą do niego),
//  • gest wobec kolegi z drużyny, głosowanie na kapitana (ogłoszenie i słowa nowego kapitana).
// Każda rozmowa składa się z niezależnych części: scena (miejsce, pogoda, miasto, moment sezonu) → otwarcie zawodnika
// (z nawiązaniem do poprzedniej rozmowy) → temat i ton → reakcja trenera (temperament, gest) → argumenty z faktów (minuty,
// forma, oceny, ostatni mecz z wynikiem i rywalem, konkurent na pozycji, wykonawca SFG, kapitan) → rozumowanie trenera
// (tabela, najbliższy rywal, nawyki mowy z charakteru trenera) → decyzja ze skutkiem → odpowiedź zawodnika → zamknięcie.
// Części są gramatyką generatora (gramatyka.ts: alternatywy, symbole, sloty, zgodność płci mówiącego i adresata),
// odmiana nazwisk i klubów z engine/odmiana i generatorRozmow/odmiana. Ziarno = zapis gry (klub, zawodnik, dzień, temat),
// a pełny tekst przechodzi przez strażnika unikalności (unikat.ts) — kolizja = deterministyczny nowy wariant.
import { dnaTreneraKlubu } from "../generatorAkcji/trenerAI";
import type { StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ, wez, type Los } from "./los";
import { WSPOLNE, MIEJSCA } from "./wspolne";
import { zbudujKontekst, slotyKontekstu, type Kontekst } from "./kontekst";
import { imieP, ksywka, zdrobnienie, odmL } from "./odmiana";
import { bierOsoby, dopOsoby, imieINazwisko, narzOsoby, zZe } from "../odmiana";
import { charakterOsoby } from "../charakter";
import { unikalnie, zdania } from "./unikat";

export type TematRozmowy = "minuty" | "pozycja" | "kapitan" | "karne" | "wolne" | "rozne" | "lider" | "transfer" | "kontrakt";
export type TonRozmowy = "spokojnie" | "stanowczo" | "ultimatum";
export type DecyzjaRozmowy = "zgoda" | "obietnica" | "odmowa";
export interface LiniaRozmowy { kto: "zawodnik" | "trener" | "narracja" | "kolega" | "kapitan" | "rozmowca"; tekst: string; /** imię i nazwisko mówiącego (prezes, przedstawiciel sponsora…), gdy kto = „rozmowca” */ mowca?: string }
export interface Osoba { imie: string; nazwisko: string }

/** Fakty prośby (liczy je engine/szatnia/prosby — tu tylko słowa). */
export interface FaktyProsby {
  temat: TematRozmowy;
  ton: TonRozmowy;
  pozCel?: string;
  minuty?: number; udzial?: number; mecze?: number; meczeDruzyny?: number;
  rywal?: Osoba & { ocena: number }; mojaOcena?: number;
  luka?: Osoba;
  wykonawca?: Osoba;
  przedluzenieSfg?: boolean;
  kapitan?: Osoba;
  /** wynik zgody na opaskę: 0 = kapitan, 1 = wice, 2 = trzeci */
  rolaKapitana?: number;
  poprzednia?: { temat: string; decyzja: DecyzjaRozmowy; dni: number };
  kolejki?: number;
}

export interface RozmowaSzatni { linie: LiniaRozmowy[]; tekst: string; proby: number }

// ——— osoby, płeć, sloty ———
const KOBIECE_WYJATKI = new Set(["Kuba", "Barnaba", "Bonawentura", "Kosma", "Jarema", "Zawisza"]);
/** Płeć trenera klubu prowadzonego w grze: głos trenera gracza (gdy ustawiony) albo imię. */
export function plecTrenera(s: StanGry): "M" | "K" {
  if (s.glosTrenera?.plec) return s.glosTrenera.plec;
  const im = (s.trener || "").trim().split(/\s+/)[0] ?? "";
  return im.endsWith("a") && !KOBIECE_WYJATKI.has(im) ? "K" : "M";
}
export const osobaTrenera = (s: StanGry): Osoba => { const t = (s.trener || "Jan Trener").trim().split(/\s+/); return { imie: t[0] ?? "Jan", nazwisko: t.slice(1).join(" ") || "Trener" }; };
const PL1 = (x: number) => x.toFixed(1).replace(".", ",");
const ile = (n: number, a: string, b: string, c: string) => `${n} ${odmL(n, a, b, c)}`;
const TEMAT_NAZWA: Record<TematRozmowy, string> = { minuty: "minuty", pozycja: "zmianę pozycji", kapitan: "opaskę kapitana", karne: "rzuty karne", wolne: "rzuty wolne", rozne: "rzuty rożne", lider: "większą rolę w drużynie", transfer: "zgodę na transfer", kontrakt: "nowy kontrakt" };
const SFG_NAZWA: Record<string, string> = { karne: "rzuty karne", wolne: "rzuty wolne", rozne: "rzuty rożne" };
const DNI_TYG = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];

function slotyOsoby(prefix: string, o: Osoba | undefined, sl: Record<string, WartoscSlotu>) {
  if (!o) return;
  sl[prefix] = imieINazwisko(o); sl[prefix + "Nazw"] = o.nazwisko; sl[prefix + "D"] = dopOsoby(o); sl[prefix + "N"] = narzOsoby(o); sl[prefix + "B"] = bierOsoby(o);
  sl[prefix + "zN"] = zZe(narzOsoby(o));
}

function momentSezonu(s: StanGry): string {
  if (s.okres) return "[okres przygotowawczy|czas obozów i sparingów|przerwa między rundami]";
  const l = s.ligi.find((x) => x.kluby.includes(s.mojKlub));
  const n = l?.terminarz?.length ?? 30, k = s.kolejka;
  if (k <= 2) return "[sam początek sezonu|pierwsze kolejki|start rozgrywek]";
  if (k < n * 0.35) return "[jesienna runda w pełni|początek sezonu|pierwsza tercja sezonu]";
  if (k < n * 0.55) return "[półmetek sezonu|połowa rozgrywek|środek sezonu]";
  if (k < n * 0.85) return "[decydująca faza sezonu|druga połowa sezonu|wiosenna runda]";
  return "[końcówka sezonu|ostatnie kolejki|finisz rozgrywek]";
}

function pogodaOpis(kx: Kontekst): string {
  const t = kx.temp;
  const pora = { zima: "[mróz szczypie w uszy|szron na sztucznej trawie|szaro i zimno]", wiosna: "[pachnie świeżo skoszoną trawą|wiosenne słońce|wiatr od rzeki]", lato: "[upał nad murawą|ciepły wieczór|słońce wisi nisko nad trybuną]", jesien: "[liście na bieżni|mokra jesień|mgła nad boiskiem]" }[kx.poraRoku];
  return t != null ? `[${t}°C|${t} stopni|termometr pokazuje ${t} stopni], ${pora}` : pora;
}

function sloty(s: StanGry, z: Zawodnik, kx: Kontekst, f: FaktyProsby | null, n: number): Record<string, WartoscSlotu> {
  const sl: Record<string, WartoscSlotu> = { ...slotyKontekstu(kx) };
  const tr = osobaTrenera(s);
  sl.zaw = imieINazwisko(z); sl.zawImie = z.imie; sl.zawNazw = z.nazwisko; sl.zawD = dopOsoby(z); sl.zawN = narzOsoby(z); sl.zawB = bierOsoby(z);
  sl.zawW = imieP(z.imie, "W") ?? z.imie; sl.zawC = imieP(z.imie, "C"); sl.ksywka = ksywka(z.imie, z.nazwisko, n); sl.zdrob = zdrobnienie(z.imie, n);
  sl.tren = imieINazwisko(tr); sl.trenNazw = tr.nazwisko; sl.trenD = dopOsoby(tr);
  sl.wiek = z.wiek; sl.numer = z.numer ?? null;
  sl.moment = momentSezonu(s); sl.pogoda = pogodaOpis(kx);
  sl.dzienTyg = DNI_TYG[((kx.dzienTyg ?? 0) % 7 + 7) % 7];
  sl.wMiescie = kx.wMiescie; sl.sezonTxt = `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`;
  sl.kolejka = s.kolejka > 0 ? s.kolejka : null;
  sl.forma = z.forma >= 0.5 ? `+${PL1(z.forma)}` : z.forma <= -0.5 ? PL1(z.forma) : null;
  sl.gole = z.gole > 0 ? ile(z.gole, "gola", "gole", "goli") : null;
  if (kx.ostatni) {
    const o = kx.ostatni;
    sl.zOst = o.rywalKrotko ? `z ${o.rywalKrotko}` : null; // nazwa skrócona — bez odmiany (np. „z Wisłą” wymaga odmiany → osobny slot)
    sl.zOstN = sl.ostRywalN ? zZe(String(sl.ostRywalN)) : null;
    sl.ostRezultat = o.wynik === "W" ? "[wygrana|zwycięstwo|trzy punkty]" : o.wynik === "R" ? "[remis|podział punktów|punkt]" : "[porażka|przegrana|zero punktów]";
  }
  if (f) {
    sl.temat = TEMAT_NAZWA[f.temat]; sl.sfg = SFG_NAZWA[f.temat] ?? null;
    sl.pozCel = f.pozCel ? f.pozCel.toLowerCase() : null;
    sl.minuty = f.minuty ?? null; sl.minutyTxt = f.minuty != null ? ile(f.minuty, "minutę", "minuty", "minut") : null;
    sl.udzial = f.udzial != null && (f.meczeDruzyny ?? 0) >= 3 ? `${f.udzial}%` : null;
    sl.meczeDr = f.meczeDruzyny && f.meczeDruzyny >= 3 ? ile(f.meczeDruzyny, "mecz", "mecze", "meczów") : null;
    sl.mecze = f.mecze != null ? ile(f.mecze, "występ", "występy", "występów") : null;
    slotyOsoby("rywal", f.rywal, sl); slotyOsoby("luka", f.luka, sl); slotyOsoby("wyk", f.wykonawca, sl); slotyOsoby("kap", f.kapitan, sl);
    sl.rywalOcena = f.rywal ? PL1(f.rywal.ocena) : null; sl.mojaOcena = f.mojaOcena != null ? PL1(f.mojaOcena) : null;
    sl.kolejkiTxt = f.kolejki ? `[${ile(f.kolejki, "kolejce", "kolejkach", "kolejkach")}|${ile(f.kolejki, "meczu", "meczach", "meczach")}]` : null;
    if (f.poprzednia) {
      const p = f.poprzednia;
      sl.poprzTemat = p.temat.toLowerCase();
      sl.poprzKiedy = p.dni <= 10 ? "[ostatnio|niedawno|parę dni temu]" : p.dni <= 21 ? "[dwa tygodnie temu|niedawno|ostatnim razem]" : p.dni <= 45 ? "[miesiąc temu|jakiś miesiąc temu|ostatnim razem]" : p.dni <= 120 ? "[parę miesięcy temu|jakiś czas temu|jesienią]" : "[dawno temu|w poprzednim sezonie|kawał czasu temu]";
      sl.poprzOdp = p.decyzja === "odmowa" ? "#poprzOdmowa#" : "#poprzZgoda#";
    }
  }
  return sl;
}

// ——— charakter trenera: gesty, nawyki mowy ———
const TEMP_KLASA: Record<string, string> = {
  "spokojny": "spok", "flegmatyczny": "spok", "zamknięty w sobie": "zamk", "wybuchowy": "wyb", "porywczy, ale szybko odpuszcza": "wyb", "nerwowy przed meczami": "nerw",
  "pogodny": "pogod", "żartowniś szatni": "zart", "surowy": "sur", "ciepły, ojcowski": "ciep",
};
const STYL_KLASA: Record<string, string> = {
  "perfekcjonista od szczegółów": "perf", "praktyk — mniej gadania, więcej pracy": "prak", "analityk z laptopem": "anal", "motywator": "motyw",
  "tradycjonalista „starej szkoły”": "trad", "nowinkarz — śledzi trendy": "nowi", "pedagog, dobrze tłumaczy": "ped", "wymagający, trzyma dyscyplinę": "wym",
  "elastyczny, dogaduje się z każdym": "elast", "pracoholik — pierwszy na obiekcie, ostatni wychodzi": "prac",
};
export function profilTrenera(s: StanGry): { temp: string; styl: string; opis: string } {
  const o = osobaTrenera(s); const ch = charakterOsoby({ ...o, dna: dnaTreneraKlubu(s, s.mojKlub) });
  return { temp: TEMP_KLASA[ch.temperament] ?? "spok", styl: STYL_KLASA[ch.styl] ?? "prak", opis: `${ch.temperament}, ${ch.styl}` };
}

// ——— GRAMATYKA SZATNI ———
const G: Gramatyka = {
  ...WSPOLNE,
  // zwroty
  trenerW: ["<a:trenerze|pani trener>", "<a:panie trenerze|pani trener>", "<a:szefie|szefowo>", "<a:trenerze|trenerko>", "<a:trenerze {trenNazw}|pani trener {trenNazw}>"], // mała litera — popraw() podnosi ją na początku zdania
  doZaw: ["{zawW}", "{ksywka}", "{zdrob}", "{zawNazw}", "młody", "chłopie", "{zawW}"],
  // scena
  scena: [
    "#miejsce# #czasScena#",
    "#czasScena# #miejsce#",
    "#miejsce# [{moment} — |W tle: ]#atmosfera#",
    "[{dzienTyg}, |{dzienTyg} po treningu, |]#czasScena# #miejsce#",
  ],
  czasScena: [
    "[Za oknem|Na zewnątrz|Nad boiskiem] {pogoda}.",
    "{moment}, {pogoda}.",
    "[Sezon {sezonTxt}|{moment} sezonu {sezonTxt}], [po {kolejka}. kolejce|przed kolejną kolejką|tydzień meczowy].",
    "[{wMiescie} {pogoda}.|{pogoda}, a {miasto} żyje sobotnim meczem.]",
  ],
  miejsce: MIEJSCA.filter((m) => ["gabinet", "korytarz", "boisko", "szatniaPusta", "trybuna", "parking", "silownia"].includes(m.id)).flatMap((m) => m.opis),
  atmosfera: ["[ktoś trzaska drzwiami magazynku|z korytarza dochodzi śmiech|w tle szumi pralka ze strojami|kierownik liczy piłki], ", "[pachnie maścią rozgrzewającą|na stole leży rozpiska mikrocyklu|ktoś z obsługi podlewa murawę]."],
  // otwarcie zawodnika
  otwarcie: [
    "[Dzień dobry|Cześć|Dobry wieczór|Dobry], #trenerW#. [Ma <a:pan|pani> chwilę?|Można na słówko?|Znajdzie <a:pan|pani> pięć minut?|Nie przeszkadzam?|Dobrze, że <a:pana|panią> łapię.]",
    "#trenerW#, [przepraszam, że tak z marszu|wiem, że <a:pan|pani> ma dużo na głowie|zajmę tylko chwilę|nie chcę zabierać czasu], [ale|tylko że] [muszę o czymś pogadać|chciałbym o coś zapytać|coś mnie gryzie|jest sprawa].",
    "[Przychodzę, bo|Jestem, bo|Pukam, bo] [od kilku dni|od meczu {zOstN}|od ostatniej kolejki|od tygodnia] [chodzi mi coś po głowie|mam jedną sprawę|nie daje mi spokoju jedna rzecz|zbieram się do tej rozmowy].",
    "#trenerW#, [po dzisiejszych zajęciach|zanim pojedziemy na mecz|po odprawie|po rozruchu] [chciałem|chciałbym] [zamienić dwa słowa|porozmawiać na spokojnie|pogadać w cztery oczy].",
    "[Hej|No dzień dobry|Siema], #trenerW#. [Będę szczery|Nie będę kluczył|Powiem od razu, o co chodzi] — [to dla mnie ważne|myślałem o tym całą noc|długo się zbierałem].",
  ],
  nawiazanie: [
    "{poprzKiedy} [rozmawialiśmy o tym, co dotyczyło tematu: {poprzTemat}|byłem u <a:pana|pani> w sprawie: {poprzTemat}|gadaliśmy — temat: {poprzTemat}]. {poprzOdp}",
    "[Pamięta <a:pan|pani>|<a:Pan|Pani> pewnie pamięta], [że|jak] {poprzKiedy} [przyszedłem z tematem: {poprzTemat}|prosiłem o coś w sprawie: {poprzTemat}]? {poprzOdp}",
  ],
  poprzOdmowa: ["[Usłyszałem wtedy „nie”|Wtedy <a:pan powiedział|pani powiedziała>, że nie teraz|Wtedy nie wyszło] — [i pracowałem dalej|przyjąłem to po męsku|nie obraziłem się].", "[<a:Mówił pan|Mówiła pani>|<a:Powiedział pan|Powiedziała pani>], że [wrócimy do tematu|mam cierpliwie czekać|wszystko zależy ode mnie]. [Czekałem.|No to wracam.|Zrobiłem swoje.]"],
  poprzZgoda: ["[Wtedy się udało|Wtedy <a:pan|pani> się zgodził<a:|a>] — [dzięki jeszcze raz|nie zapomniałem tego|dotrzymałem swojej części].", "[Tamto zadziałało|Tamto było dobrą decyzją], [więc|dlatego] [przychodzę z kolejną sprawą|mam odwagę przyjść znowu]."],
  // tematy
  temat_minuty: [
    "[Chodzi o|Sprawa dotyczy|Mówię o] [minuty|grę|czas na boisku]. [Chcę grać więcej.|Siedzenie na ławce mnie zjada.|Potrzebuję meczów, nie tylko treningów.|Nie przyszedłem tu oglądać meczów z ławki.]",
    "[Chcę grać.|Chcę więcej grać.|Muszę grać.] [Tak po prostu.|Na ławce się nie rozwinę.|Inaczej stanę w miejscu.]",
  ],
  temat_pozycja: [
    "[Chodzi o pozycję.|Myślę o zmianie pozycji.] [Chciałbym spróbować|Widzę się] [na pozycji: {pozCel}|jako {pozCel}].",
    "[Mam pomysł|Mam prośbę]: [przekwalifikujmy mnie|przestawmy mnie] — {pozCel}. [Na gierkach tam czuję się swobodnie.|Myślę, że tam dam drużynie więcej.]",
  ],
  temat_kapitan: [
    "[Chodzi o opaskę.|Myślę o opasce kapitana.|Chciałbym nosić opaskę.] [Czuję się gotowy.|Wiem, że to duże słowa.|Uważam, że na to zasłużyłem.]",
    "[Chcę wziąć więcej odpowiedzialności|Chcę być kapitanem tej drużyny] — [na boisku i w szatni|nie tylko z nazwy|naprawdę].",
  ],
  temat_karne: ["[Chcę strzelać karne.|Chodzi o rzuty karne.|Chcę podchodzić do jedenastek.] [Czuję je.|Na treningach nie pudłuję.|Mam do tego głowę.]"],
  temat_wolne: ["[Chodzi o rzuty wolne.|Chcę bić stałe fragmenty — wolne.|Chcę podchodzić do wolnych.] [Mam to w nodze.|Ćwiczę je codziennie po zajęciach.|Na treningach wpadają mi regularnie.]"],
  temat_rozne: ["[Chodzi o rożne.|Chcę bić rzuty rożne.|Chcę dośrodkowywać z narożnika.] [Mam dobre podanie w pole karne.|Ćwiczę to po zajęciach.|Chłopaki z przodu lubią moje piłki.]"],
  temat_transfer: ["[Chodzi o moją przyszłość.|Przyszedłem w sprawie transferu.|Chcę porozmawiać o odejściu.] [Chciałbym, żeby klub zgodził się na mój transfer.|Proszę o zgodę na zmianę klubu, jeśli przyjdzie dobra oferta.|Potrzebuję nowego wyzwania.]"],
  temat_kontrakt: ["[Chodzi o moją umowę.|Przyszedłem w sprawie kontraktu.|Chcę porozmawiać o przyszłości w klubie.] [Chciałbym podpisać nową umowę.|Czas porozmawiać o nowym kontrakcie.|Chcę tu zostać, ale na nowych warunkach.]"],
  temat_lider: ["[Chcę większej roli w drużynie.|Chodzi o moją rolę w zespole.|Chcę być kimś więcej niż tylko zawodnikiem z kadry.] [Chcę mieć głos w szatni.|Chcę prowadzić młodszych.|Czuję, że mogę pociągnąć zespół.]"],
  ton_stanowczo: ["[Powiem wprost.|Nie będę owijał w bawełnę.|Mówię to stanowczo, bo mi zależy.|Nie przyszedłem prosić o łaskę.]"],
  ton_ultimatum: ["[Jeśli nic się nie zmieni, zacznę szukać klubu.|Albo coś się zmieni, albo poproszę o zgodę na odejście.|Mam dość czekania — to ostatni raz, kiedy o to proszę.|Postawię sprawę jasno: albo to, albo rozmawiam z agentem.]"],
  // reakcje trenera
  reakcja_spokojnie: ["[Siadaj.|Siadaj, słucham.|Dawaj, słucham.|No to mów.|Słucham cię.|Zamieniam się w słuch.|Wal śmiało.]", "[Dobrze, że przyszedłeś.|Lubię, jak ktoś przychodzi z otwartą przyłbicą.] [Mów.|Słucham.]"],
  reakcja_stanowczo: ["[Spokojnie, nie tym tonem.|Widzę, że jesteś nakręcony.|Dobra, rozumiem, że to dla ciebie ważne.|Mocno zaczynasz.] [Mów dalej.|Słucham.|Ale słucham.]"],
  reakcja_ultimatum: ["[Grozisz mi?|Ultimatum? U mnie?|Uważaj, co mówisz.|Takie rozmowy rzadko dobrze się kończą.|Nie lubię, jak ktoś przystawia mi pistolet do głowy.] [Ale dokończ.|Mów, skoro już zacząłeś.|No dalej.]"],
  gest_spok: ["(odkłada długopis)", "(zdejmuje okulary)", "(zamyka laptopa)", "(odsuwa kubek z kawą)", "(opiera się wygodnie)"],
  gest_zamk: ["(patrzy chwilę w okno)", "(milczy dłuższą chwilę)", "(kiwa tylko głową)", "(nie podnosi wzroku znad notatek)"],
  gest_wyb: ["(uderza dłonią w blat)", "(podnosi głos)", "(odpycha krzesło)", "(gestykuluje mocno)"],
  gest_nerw: ["(bębni palcami w biurko)", "(zerka na zegarek)", "(przegląda nerwowo telefon)"],
  gest_pogod: ["(uśmiecha się)", "(śmieje się krótko)", "(klepie {zawB} w ramię)", "(nalewa mu wody)"],
  gest_zart: ["(puszcza oko)", "(rzuca żart o kawie z automatu)", "(przedrzeźnia kierownika)", "(udaje, że notuje w zeszycie)"],
  gest_sur: ["(marszczy brwi)", "(krzyżuje ręce)", "(patrzy mu prosto w oczy)", "(stuka długopisem w protokół)"],
  gest_ciep: ["(kładzie mu rękę na ramieniu)", "(wskazuje krzesło)", "(robi mu herbatę)", "(siada obok, nie za biurkiem)"],
  // argumenty zawodnika
  arg_rywal: [
    "[Na treningach wyglądam nie gorzej niż {rywal}|Porównajmy mnie {rywalzN}|Niech <a:pan|pani> spojrzy na mnie i na {rywalB}] — [w <a:pana|pani> zestawieniu mam {mojaOcena}, on {rywalOcena}|{mojaOcena} do {rywalOcena}|liczby: {mojaOcena} kontra {rywalOcena}].",
    "{rywal} [gra, a ja nie|ma miejsce w składzie], [choć|mimo że] [na ostatnich gierkach to ja byłem lepszy|w ocenach jesteśmy blisko: {mojaOcena} i {rywalOcena}].",
  ],
  arg_udzial: [
    "[Zagrałem {minutyTxt}, a drużyna ma za sobą {meczeDr}|Mam {minutyTxt} na koncie|W tym sezonie uzbierałem {minutyTxt}] — [to {udzial} możliwego czasu|tylko {udzial} minut drużyny]. [To za mało jak na mój poziom.|Z tym się nie rozwinę.|Tak nie złapię rytmu.]",
    "[{udzial} minut w sezonie|{mecze} i {minutyTxt}] — [to nie są liczby zawodnika, który chce się rozwijać.|tak się nie buduje formy.|wiem, że stać mnie na więcej.]",
  ],
  arg_forma: ["[Forma jest|Czuję się] [w gazie|świetnie|jak nigdy] — [w ocenach sztabu mam {forma}|forma {forma}, to widać na gierkach|nawet analityk to pokazał: {forma}].", "[Jestem w formie.|Czuję piłkę jak nigdy.] [Sztab daje mi {forma} w ocenach formy.|Na gierkach strzelam i asystuję.]"],
  arg_ost: ["[W meczu {zOstN}|Ostatnio, przy wyniku {ostWynik}|{zOstN}] [dostałem notę {ostOcena}|zagrałem na {ostOcena}] — [to chyba coś mówi.|nie zawaliłem.|dałem, co mogłem.]"],
  arg_luka: ["{luka} [wypadł|nie zagra w najbliższych meczach|jest poza grą] — [to miejsce do wzięcia|mogę wskoczyć od razu|jestem gotowy go zastąpić]."],
  arg_wyk: ["[Na treningach trafiam częściej niż {wyk}.|Po zajęciach biję serie — {wyk} ma ostatnio słabszą skuteczność.|Statystyki z treningów są po mojej stronie, nie po stronie {wykD}.|Biję je mocniej i celniej niż {wyk}.]"],
  arg_kap: ["[W szatni mnie słuchają|Chłopaki przychodzą do mnie z problemami|Młodzi pytają mnie o radę]. [{kap} jest świetny, ale|Szanuję {kapB}, ale] [czuję, że mogę dać więcej|drużyna potrzebuje też mojego głosu]."],
  arg_wiek: ["[Mam {wiek} lat|Jestem tu już parę sezonów] — [czas, żebym wziął odpowiedzialność|wiem, jak działa ta szatnia|młodzi na mnie patrzą]."],
  arg_ogolny: ["[Daję z siebie wszystko na każdym treningu.|Nie spóźniam się, nie marudzę, haruję.|Chcę oddać drużynie więcej.|Wiem, że stać mnie na więcej.|Zostaję po zajęciach, pracuję nad słabymi stronami.|Robię wszystko, o co <a:pan prosi|pani prosi>.]"],
  // rozumowanie trenera
  roz_minuty_plus: ["[Widzę to, co ty.|Masz rację co do liczb.|Nie będę udawać, że nie widzę.] [{rywal} łapie zadyszkę|{rywal} ma słabszy okres|w ocenach jesteś blisko {rywalD}] — [{mojaOcena} do {rywalOcena}|i ja to widzę|dane się zgadzają].", "[Pracujesz dobrze|Widzę twoje treningi] — [należy ci się szansa|zasłużyłeś na więcej grania|nie jestem ślepy]."],
  roz_minuty_minus: ["[Na dziś {rywal} jest przed tobą|{rywal} daje mi więcej|Wyżej w hierarchii jest {rywal}] — [{rywalOcena} do {mojaOcena}|i to widać na treningach|w każdym elemencie]. [Musisz poczekać.|Twój czas przyjdzie.|Pracuj.]", "[Skład się broni|Drużyna wygrywa w tym ustawieniu|Nie zmienia się zwycięskiego składu] — [nie będę teraz mieszał|to nie moment na eksperymenty]."],
  roz_pozycja_plus: ["[Mam podobny pomysł od dawna.|To ma sens.|<m:Myślałem|Myślałam> o tym.] [Na pozycji {pozCel} brakuje mi ludzi|Na treningach to widać|Masz do tego warunki]."],
  roz_pozycja_minus: ["[To za duża zmiana.|Nie widzę cię tam.|Na tej pozycji mam komplet.] [Nauka potrwałaby miesiące.|Zostań przy tym, co robisz najlepiej.|Szkoda by było twoich mocnych stron.]"],
  roz_kapitan_plus: ["[Szatnia cię szanuje — widzę to.|Masz autorytet.|Chłopaki za tobą idą.] [<m:Myślałem|Myślałam> o tym od dawna.|To dobry moment.]"],
  roz_kapitan_minus: ["[Opaski nie bierze się z prośby.|Na opaskę się pracuje latami.|{kap} jest moim kapitanem i dobrze to robi.] [Najpierw pokaż to w szatni.|Twój czas może przyjść.]"],
  roz_sfg_plus: ["[Statystyki z treningów są po twojej stronie.|<m:Widziałem|Widziałam> twoje serie po zajęciach.|Masz to w nodze.] [Spróbujemy.|Dostaniesz szansę.]"],
  roz_sfg_minus: ["[{wyk} trafia regularniej.|Na razie zostaje {wyk}.|{wyk} ma lepszą skuteczność.] [Pracuj nad tym dalej.|Pokaż serie na treningach.]"],
  roz_lider_plus: ["[Widzę, jak rozmawiasz z młodymi.|Masz posłuch.|Doświadczenie robi swoje.] [Potrzebuję takich ludzi.|Drużyna tego potrzebuje.]"],
  roz_transfer_plus: ["[Nie będę cię trzymać na siłę.|Rozumiem, że chcesz iść dalej.|Zarząd też o tym rozmawiał.] [Jeśli przyjdzie rozsądna oferta, nie będziemy blokować.|Prezes się zgodzi przy dobrej ofercie.]"],
  roz_transfer_minus: ["[Jesteś mi potrzebny.|Nie wyobrażam sobie składu bez ciebie.|Zarząd nie chce o tym słyszeć.] [Teraz nikogo nie puszczamy.|Masz ważną umowę.|Wrócimy do tego latem.]"],
  roz_kontrakt_plus: ["[Pracujesz dobrze.|Widać twój postęp.|Zarząd cię docenia.] [Prezes przygotuje propozycję.|Porozmawiam z zarządem o nowej umowie.]"],
  roz_kontrakt_minus: ["[Na to jeszcze za wcześnie.|Masz ważną umowę.|Zarząd nie ma teraz pieniędzy na nowe umowy.] [Najpierw pokaż więcej na boisku.|Wrócimy do tematu po sezonie.]"],
  roz_lider_minus: ["[Na to trzeba zapracować.|Liderem się nie zostaje z nadania.|Jeszcze nie teraz.] [Najpierw graj równo.|Pokaż to na boisku, nie w gabinecie.]"],
  roz_tabela: ["[Mamy {punkty} pkt i miejsce numer {pozycja} w tabeli|Tabela: miejsce {pozycja}, {punkty} pkt|W tabeli jesteśmy na miejscu {pozycja}] — [każda decyzja ma znaczenie|nie mogę ryzykować|potrzebuję stabilizacji].", "[W sobotę {nastRywal}|Przed nami {nastRywal}|Następny rywal: {nastRywal}] — [to dobry moment, żeby coś zmienić|nie będę przed tym meczem rewolucjonizował|myślę już tylko o tym meczu]."],
  nawyk_perf: ["[Diabeł tkwi w szczegółach.|Każdy detal się liczy.|<m:Zrobiłem|Zrobiłam> notatki z każdego treningu.]"],
  nawyk_prak: ["[Krótko.|Bez gadania.|Konkret.|Powiem w dwóch zdaniach.]"],
  nawyk_anal: ["[Liczby nie kłamią.|Mam to w tabelce.|Dane z ostatnich tygodni mówią jasno.|<m:Patrzyłem|Patrzyłam> w statystyki.]"],
  nawyk_motyw: ["[Głowa do góry.|Wierzę w ciebie, serio.|Energia, chłopie!|Takich jak ty potrzebuję.]"],
  nawyk_trad: ["[Za moich czasów nikt nie przychodził z takimi sprawami.|Kiedyś na to się pracowało latami.|Stara szkoła mówi jedno: trening.]"],
  nawyk_nowi: ["[Dane z kamizelek też to pokazują.|<m:Patrzyłem|Patrzyłam> na wykresy z GPS.|Analiza wideo mówi swoje.]"],
  nawyk_ped: ["[Wytłumaczę ci to krok po kroku.|Zrozum mnie dobrze.|Posłuchaj uważnie.]"],
  nawyk_wym: ["[U mnie się zasuwa, nie gada.|Dyscyplina przede wszystkim.|Wymagam od wszystkich tak samo.]"],
  nawyk_elast: ["[Dogadamy się.|Znajdziemy rozwiązanie.|Zawsze da się coś wymyślić.]"],
  nawyk_prac: ["[<m:Siedziałem|Siedziałam> nad tym do nocy.|<m:Byłem|Byłam> dziś o szóstej na obiekcie i o tym <m:myślałem|myślałam>.|<m:Przeglądałem|Przeglądałam> twoje treningi w weekend.]"],
  // decyzje
  dec_minuty_obietnica: ["[Dobra.|Zgoda.|Niech będzie.] [W najbliższych {kolejkiTxt} dostaniesz minuty.|Masz moje słowo: w najbliższych {kolejkiTxt} zagrasz.|Obiecuję minuty w najbliższych {kolejkiTxt}.] [Wykorzystaj to.|Nie zmarnuj tego.|Reszta zależy od ciebie.]", "[Dobrze, {doZaw}.|Słuchaj, {doZaw}:] [na {nastRywalB} siadasz na ławce i wchodzisz|w meczu z {nastRywalN} dostaniesz szansę|zagrasz w najbliższych {kolejkiTxt}]. [Słowo.|Masz moje słowo.]"],
  dec_minuty_odmowa: ["[Na razie nie.|Nie teraz.|Odpowiedź brzmi: nie.|Dziś ci tego nie obiecam.] [Pracuj dalej.|Udowodnij to na treningu.|Wrócimy do tematu za kilka tygodni.|Drzwi nie są zamknięte.]"],
  dec_pozycja_zgoda: ["[Zgoda.|Dobrze, spróbujemy.|Okej, wchodzimy w to.] [Od jutra sztab zaczyna z tobą pracę na pozycji: {pozCel}.|Indywidualne zajęcia po treningu — {pozCel}.|Ustawię ci dodatkowe jednostki — {pozCel}.] [Zobaczymy za miesiąc.|Daj sobie czas.]"],
  dec_pozycja_odmowa: ["[Nie.|Nie zgadzam się.|Zostajesz tam, gdzie jesteś.] [Potrzebuję cię na twojej pozycji.|To by rozbiło mi linię.|Wrócimy do tego latem.]"],
  dec_kapitan_zgoda0: ["[Dobrze.|Niech będzie.|Zgoda.] [Opaska jest twoja — od najbliższego meczu.|Od soboty jesteś kapitanem.|Ogłoszę to drużynie jutro na odprawie.]"],
  dec_kapitan_zgoda1: ["[Kapitanem zostaje {kap}, ale|Opaska zostaje u {kapD}, ale] [będziesz wicekapitanem|zostajesz jego zastępcą] — [to też odpowiedzialność.|pokaż, że <m:miałem|miałam> rację.]"],
  dec_kapitan_zgoda2: ["[Na razie trzeci kapitan.|Będziesz trzecim kapitanem.] [Hierarchia zostaje, ale widzę cię wyżej.|Od czegoś trzeba zacząć.]"],
  dec_kapitan_odmowa: ["[Nie.|Nie teraz.|Opaski nie oddam z prośby.] [Pracuj na nią w szatni.|Wrócimy do tego za rok.|Najpierw zostań liderem bez opaski.]"],
  dec_sfg_zgoda: ["[Dobra.|Zgoda.|Okej.] [Od najbliższego meczu {sfg} są twoje.|{sfg} — ty podchodzisz do piłki.|Dostajesz {sfg} na dwa miesiące, potem ocenimy.] [Nie zawiedź.|Trenuj je dalej.]"],
  temat_stale: ["[Wiem, że teraz to ja wykonuję {sfg}.|W planie na ten mecz mam {sfg}.] [Czy mogę je wykonywać przez najbliższe dwa miesiące?|Chciałbym zachować tę rolę przez kolejne dwa miesiące.]"],
  roz_stale_plus: ["[Twoje ostatnie treningi mnie przekonały.|Widzę, ile czasu poświęcasz na te zagrania.]"],
  roz_stale_minus: ["[Wybór zależy też od rywala.|Chcę jeszcze sprawdzić inne warianty na treningu.]"],
  dec_stale_zgoda: ["[Zgoda.|Dobrze.] [Przez dwa miesiące {sfg} należą do ciebie, kiedy jesteś na boisku.|Przez najbliższe dwa miesiące masz pierwszeństwo, gdy grasz.]"],
  dec_stale_odmowa: ["[Na ten mecz zostajesz przy piłce.|Na razie trzymamy się planu na ten mecz.] [Na kolejne spotkania niczego nie obiecuję.|Potem zdecyduję przed każdym spotkaniem.]"],
  dec_sfg_odmowa: ["[Nie.|Na razie nie.|Zostaje, jak jest.] [{sfg} zostają u {wykD}.|Wykonawcą zostaje {wyk}.|Za mało cię widzę przy piłce na treningu.] [Pracuj nad tym.|Przekonaj mnie na treningu.]"],
  dec_lider_zgoda: ["[Dobrze.|Zgoda.] [Od dziś jesteś w radzie drużyny.|Chcę cię widzieć w roli lidera — w szatni i na boisku.|Bierzesz młodych pod skrzydła.] [To zobowiązuje.|Pokaż to.]"],
  dec_transfer_zgoda: ["[Dobrze.|Zgoda.|Niech będzie.] [Zarząd wystawi cię na listę transferową.|Przy dobrej ofercie dostaniesz zgodę.] [Ale do końca grasz dla nas na sto procent.|Do tego czasu pełne zaangażowanie.]"],
  dec_transfer_odmowa: ["[Nie.|Nie ma zgody.|Na razie nie.] [Zostajesz u nas.|Jesteś częścią planu na ten sezon.|Nie puścimy cię teraz.]"],
  dec_kontrakt_zgoda: ["[Dobrze.|Zgoda.] [Zarząd przedstawi ci propozycję nowej umowy.|Prezes zaprosi cię na rozmowę o kontrakcie.] [Przeczytaj ją spokojnie.|Porozmawiaj z rodziną albo z agentem.]"],
  dec_kontrakt_odmowa: ["[Nie teraz.|Na razie nie.] [Obecna umowa obowiązuje.|Wrócimy do tego po sezonie.|Najpierw graj równo.]"],
  dec_lider_odmowa: ["[Nie teraz.|Jeszcze nie.] [Najpierw graj równo.|Na to trzeba zapracować.|Pokaż to na boisku.]"],
  // odpowiedź zawodnika
  odp_plus: ["[Dzięki|Dziękuję|Dzięki, naprawdę], #trenerW#. [Nie zawiodę.|Zobaczy <a:pan|pani>.|Pokażę to na boisku.|To dla mnie dużo znaczy.]", "[Super.|Wiedziałem, że <a:pan|pani> zrozumie.|O to mi chodziło.] [Nie pożałuje <a:pan|pani>.|Dam z siebie wszystko.]"],
  odp_minus_spokojnie: ["[Rozumiem.|Szkoda, ale rozumiem.|Dobrze.|Przyjmuję.] [Będę pracował dalej.|Wrócę z tym.|Pokażę na treningach.]"],
  odp_minus_stanowczo: ["[Nie podoba mi się to.|Szkoda.|Liczyłem na więcej.] [Ale przyjmuję.|Wrócę do tematu.|Zobaczymy.]"],
  odp_minus_ultimatum: ["[W takim razie muszę pomyśleć o przyszłości.|To porozmawiam z agentem.|Rozumiem — wyciągnę wnioski.|Szkoda. Bardzo szkoda.] [Do widzenia.|To tyle.|Nie mam więcej pytań.]"],
  // zamknięcie
  zam_plus: ["[Uścisk dłoni.|{tren} podaje rękę {zawC}.|Krótki uścisk dłoni i] [{zawImie} wychodzi z lżejszą głową|drzwi zamykają się cicho|na korytarzu ktoś pyta {zawB}, z czego się tak cieszy].", "{tren} [kiwa głową i wraca do notatek|odprowadza {zawB} do drzwi|dopisuje coś w zeszycie]."],
  zam_minus: ["[Cisza.|Chwila ciszy.|Nikt nic więcej nie mówi.] [{zawImie} wychodzi bez słowa|Drzwi zamykają się trochę za mocno|Na korytarzu {zawImie} wbija wzrok w podłogę].", "{tren} [wraca do laptopa|patrzy za {zawN} dłuższą chwilę|zapisuje coś w notesie]."],
  // gesty w szatni
  gest_rozmowa: ["[Po treningu|Przy szafkach|W drodze do szatni] {zaw} [zaczepia|łapie na chwilę|siada obok] {kolB}. „[Słabszy dzień, co?|Głowa do góry, {kolW}.|Nie przejmuj się tym, co było.|Jutro będzie lepiej.] [Każdemu się zdarza.|Wiesz, że na mnie możesz liczyć.|Pogadamy przy kawie?]” — „[Dzięki, stary.|Dobrze to słyszeć.|Doceniam.|Serio, dzięki.]”"],
  gest_trening: ["[Po zajęciach|Kiedy reszta schodzi do szatni|Przy zapadającym zmroku] {zaw} i {kol} [zostają na boisku|biorą worek piłek|ustawiają pachołki]. [Strzały z dystansu|Dośrodkowania z obu stron|Seria rzutów wolnych] — [dwadzieścia minut|pół godziny|aż kierownik gasi światła]. „[Jeszcze pięć.|Ostatnia seria.|Ta była czysta.]”"],
  gest_wyjscie: ["[Wieczorem|Po meczu|W wolny dzień] {zaw} [zabiera|zaprasza] {kolB} [na pizzę|na kawę|na kolację] {wMiescie}. [Rozmowa schodzi z piłki na życie.|Śmieją się z wpadki kierownika.|Gadają o rodzinach i planach.] „[Trzeba to powtórzyć.|Dobry wieczór.|Dzięki za zaproszenie.]”"],
  // wybory kapitana
  wybory_zapowiedz: ["[Po treningu|Przed odprawą|Na początku zajęć] {tren} [zbiera drużynę w kole|prosi wszystkich do szatni|staje na środku szatni]: „[Czas wybrać kapitana.|Głosujemy na kapitana.|Kartki w ręce — wybieramy opaskę.]”", "[Kartki krążą po szatni.|Kierownik zbiera głosy do czapki.|Każdy wpisuje jedno nazwisko.] [{moment}.|Sezon {sezonTxt}.]"],
  wybory_wynik: ["[Liczenie trwa chwilę.|Kierownik czyta kartki na głos.|{tren} przelicza głosy.] [Wygrywa {kap}: {glosy}.|{kap} dostaje {glosy} — opaska jest jego.|Najwięcej głosów: {kap} ({glosy}).] [Wicekapitanem zostaje {wice}.|Za nim {wice}.]"],
  wybory_mowa: ["„[Dzięki, chłopaki.|Nie spodziewałem się.|To dla mnie zaszczyt.] [Opaska to odpowiedzialność, nie ozdoba.|Będę walczył za każdego z was.|Drzwi do mnie są zawsze otwarte.] [Do roboty.|Zaczynamy od soboty.|Gramy dla {klubD}.]”"],
};

// ——— składanie rozmowy ———
const gen = (r: Los, sl: Record<string, WartoscSlotu>, pm: "M" | "K", pa: "M" | "K") => new Generator({ r, gram: G, sloty: sl, plecMowiacego: pm, plecAdresata: pa, pamiec: new PamiecFraz(400) });
function zdanie(g: Generator, sym: string): string | null { const w = g.symbol(sym); return w == null ? null : popraw(w); }
function zlaczBezPowtorzen(cz: (string | null | undefined)[]): string {
  const out: string[] = []; const byly = new Set<string>();
  for (const c of cz) { if (!c) continue; const z = zdania(c); if (z.some((x) => byly.has(x))) continue; z.forEach((x) => byly.add(x)); out.push(c); }
  return popraw(out.join(" "));
}
const SFG_T = new Set<TematRozmowy>(["karne", "wolne", "rozne"]);

function czescZawodnika(s: StanGry, z: Zawodnik, f: FaktyProsby, r: Los, sl: Record<string, WartoscSlotu>, pa: "M" | "K"): string[] {
  const g = gen(r, sl, "M", pa);
  const otw = [zdanie(g, "otwarcie"), f.poprzednia ? zdanie(g, "nawiazanie") : null, zdanie(g, f.przedluzenieSfg ? "temat_stale" : `temat_${f.temat}`), f.ton !== "spokojnie" ? zdanie(g, `ton_${f.ton}`) : null];
  const kand: string[] = [];
  if (f.temat === "minuty") { if (f.rywal) kand.push("arg_rywal"); if (sl.udzial) kand.push("arg_udzial"); if (f.luka) kand.push("arg_luka"); }
  if (SFG_T.has(f.temat) && f.wykonawca) kand.push("arg_wyk");
  if (f.temat === "kapitan" && f.kapitan) kand.push("arg_kap");
  if (f.temat === "lider" || f.temat === "kapitan") kand.push("arg_wiek");
  if (sl.forma && z.forma > 0) kand.push("arg_forma");
  if (sl.ostOcena) kand.push("arg_ost");
  kand.push("arg_ogolny");
  const ile = 1 + Math.floor(r() * Math.min(3, kand.length));
  const wybrane = [...kand].sort(() => r() - 0.5).slice(0, ile);
  const arg = wybrane.map((k) => zdanie(g, k));
  return [zlaczBezPowtorzen(otw), zlaczBezPowtorzen(arg)];
}

/** Rozmowa o prośbie. Bez `decyzja` — tylko słowa zawodnika (podgląd prośby u menedżera, nic nie zapisuje). */
export function rozmowaOProsbe(s: StanGry, zid: string, f: FaktyProsby, decyzja?: DecyzjaRozmowy, opcje: { zapisz?: boolean } = {}): RozmowaSzatni {
  const z = s.zawodnicy[zid];
  const kx = zbudujKontekst(s, z);
  const pt = plecTrenera(s); const prof = profilTrenera(s);
  const baza = `rozm|${s.mojKlub}|${zid}|${s.sezon}|${s.licznikDni ?? 0}|${s.kolejka}|${f.temat}|${f.ton}`;
  const w = unikalnie(s, (proba) => {
    const n = (z.dna ?? 0) + proba;
    const sl = sloty(s, z, kx, f, n);
    const r = losZ(`${baza}|${proba}`);
    const gN = gen(r, sl, "M", "M");
    const linie: LiniaRozmowy[] = [{ kto: "narracja", tekst: zdanie(gN, "scena") ?? "" }];
    const [otw, arg] = czescZawodnika(s, z, f, r, sl, pt);
    const gT = gen(r, sl, pt, "M");
    linie.push({ kto: "zawodnik", tekst: otw });
    linie.push({ kto: "trener", tekst: zlaczBezPowtorzen([zdanie(gT, `reakcja_${f.ton}`), zdanie(gT, `gest_${prof.temp}`)]) });
    linie.push({ kto: "zawodnik", tekst: arg });
    if (decyzja) {
      const r2 = losZ(`${baza}|${decyzja}|${proba}`);
      const g2 = gen(r2, sl, pt, "M");
      const plus = decyzja !== "odmowa";
      const grupa = f.przedluzenieSfg ? "stale" : SFG_T.has(f.temat) ? "sfg" : f.temat;
      const roz = [zdanie(g2, `roz_${grupa}_${plus ? "plus" : "minus"}`), r2() < 0.6 ? zdanie(g2, "roz_tabela") : null, r2() < 0.75 ? zdanie(g2, `nawyk_${prof.styl}`) : null];
      const decSym = f.temat === "minuty" ? `dec_minuty_${plus ? "obietnica" : "odmowa"}` : f.temat === "kapitan" && plus ? `dec_kapitan_zgoda${f.rolaKapitana ?? 0}` : `dec_${grupa}_${plus ? "zgoda" : "odmowa"}`;
      linie.push({ kto: "trener", tekst: zlaczBezPowtorzen([...(r2() < 0.5 ? roz.reverse() : roz)]) });
      linie.push({ kto: "trener", tekst: zdanie(g2, decSym) ?? "" });
      const gZ = gen(r2, sl, "M", pt);
      linie.push({ kto: "zawodnik", tekst: zdanie(gZ, plus ? "odp_plus" : `odp_minus_${f.ton}`) ?? "" });
      linie.push({ kto: "narracja", tekst: zdanie(g2, plus ? "zam_plus" : "zam_minus") ?? "" });
    }
    return linie.filter((l) => l.tekst);
  }, (l) => l.map((x) => x.tekst).join("\n"), { zapisz: opcje.zapisz ?? !!decyzja });
  return { linie: w.wynik, tekst: w.tekst, proby: w.proby };
}

/** Gest wobec kolegi (scenka dialogowa). */
export function scenkaGestu(s: StanGry, zid: string, kolegaId: string, rodzaj: "rozmowa" | "trening" | "wyjscie"): string {
  const z = s.zawodnicy[zid], k = s.zawodnicy[kolegaId];
  const kx = zbudujKontekst(s, z);
  const baza = `gest|${zid}|${kolegaId}|${s.sezon}|${s.licznikDni ?? 0}|${rodzaj}`;
  return unikalnie(s, (proba) => {
    const sl = sloty(s, z, kx, null, (z.dna ?? 0) + proba);
    sl.kol = imieINazwisko(k); sl.kolB = bierOsoby(k); sl.kolW = ksywka(k.imie, k.nazwisko, (k.dna ?? 0) + proba);
    const g = gen(losZ(`${baza}|${proba}`), sl, "M", "M");
    const sc = g.symbol("scena");
    return zlaczBezPowtorzen([zdanie(g, `gest_${rodzaj}`), losZ(`${baza}|t|${proba}`)() < 0.5 && sc ? popraw(sc) : null]);
  }, (t) => t).tekst;
}

/** Głosowanie na kapitana: zapowiedź, wynik, słowa nowego kapitana. */
export function scenkaWyborow(s: StanGry, klubId: string, glosy: { id: string; glosy: number }[]): LiniaRozmowy[] {
  const kap = s.zawodnicy[glosy[0]?.id ?? ""]; if (!kap) return [];
  const wice = s.zawodnicy[glosy[1]?.id ?? ""];
  const kx = zbudujKontekst(s, kap);
  const baza = `wybory|${klubId}|${s.sezon}|${s.licznikDni ?? 0}`;
  return unikalnie(s, (proba) => {
    const sl = sloty(s, kap, kx, null, (kap.dna ?? 0) + proba);
    slotyOsoby("kap", kap, sl); if (wice) slotyOsoby("wice", wice, sl);
    sl.glosy = ile(glosy[0].glosy, "głos", "głosy", "głosów");
    const g = gen(losZ(`${baza}|${proba}`), sl, plecTrenera(s), "M");
    return [
      { kto: "narracja" as const, tekst: zlaczBezPowtorzen([zdanie(g, "wybory_zapowiedz")]) },
      { kto: "narracja" as const, tekst: zdanie(g, "wybory_wynik") ?? "" },
      { kto: "kapitan" as const, tekst: zdanie(g, "wybory_mowa") ?? "" },
    ].filter((l) => l.tekst);
  }, (l) => l.map((x) => x.tekst).join("\n")).wynik;
}

export const _gramatykaSzatni = G;
export { wez };
