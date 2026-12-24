// Sceny rozmów biura klubu (łatka 2.0.1): zarząd (budżet, rozliczenia kwartalne), sponsorzy (negocjacje) i szybka rozmowa
// trenera z zawodnikiem. Ten sam schemat co szatnia: scena → otwarcie → treść z prawdziwymi faktami → reakcja → zamknięcie,
// z płcią mówiącego i adresata (<m:…|…>, <a:…|…>) i odmianą. Skutki liczą moduły systemów (budzetZarzadu, generatorSponsorow,
// rozmowy) — tu powstaje wyłącznie tekst, przez rejestr (strażnik unikalności, deterministyczne warianty z ziarna zapisu).
import type { StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ } from "./los";
import { WSPOLNE } from "./wspolne";
import { zbudujKontekst, slotyKontekstu } from "./kontekst";
import { imieP } from "./odmiana";
import { biernikPani, naKobiete, naPania } from "./styl";
import { imieINazwisko } from "../odmiana";
import { tekstRozmowy, type SystemRozmowy } from "./rejestr";
import { unikalnie } from "./unikat";
import { plecTrenera, osobaTrenera, type LiniaRozmowy } from "./szatnia";
import { rozmowcaPrezes, rozmowcaWirtualny } from "./osobowosc";

const DNI = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];

const G: Gramatyka = {
  ...WSPOLNE,
  pora: ["[rano|przed południem|wczesnym popołudniem|wieczorem|tuż po treningu]"],
  // ——— zarząd ———
  z_scena: [
    "[Sala konferencyjna klubu|Gabinet prezesa|Klubowa kawiarnia, stolik pod oknem|Biuro klubu po godzinach|Salka nad szatnią|Loża na pustym stadionie], {dzienTyg} #pora#. [Na stole segregator z napisem „Budżet {sezonTxt}”.|Kawa w plastikowych kubkach.|Księgowa rozkłada wydruki.|Za oknem {pogodaZ}.|Na ścianie wisi zdjęcie drużyny sprzed lat.]",
    "{dzienTyg}, #pora#. [{prezes} czeka już przy stole.|{prezes} wchodzi z teczką pod pachą.|Księgowa i {prezesNazw} rozmawiają półgłosem.] [W tle szumi ekspres.|Ktoś zamyka okno.|Na stole leży kalkulator.]",
  ],
  z_zwrot: ["<a:Trenerze|Pani trener>", "<a:Panie trenerze|Pani trener>", "<a:Trenerze {trenNazw}|Pani trener {trenNazw}>"],
  z_otw_budzet: [
    "#z_zwrot#, [proszę siadać|dobrze, że <a:pan jest|pani jest>|dziękuję, że <a:pan znalazł|pani znalazła> czas]. [Zamykamy budżet na sezon {sezonTxt}.|Pora zatwierdzić pieniądze na sezon {sezonTxt}.|Mamy do podpisania plan finansowy na {sezonTxt}.]",
    "[Krótko, bo|Bez wstępów, bo|Konkretnie, bo] [księgowa czeka|rada chce mieć papier na piątek|mamy dziś jeszcze sponsorów]. [Stanęło na wariancie „{wariant}”.|<a:Wybrał pan|Wybrała pani> wariant „{wariant}”.]",
  ],
  z_budzet_oszczedny: ["[Rozsądnie.|Ostrożnie, ale z głową.|Po gospodarsku.] Płace do {limit} tygodniowo, na transfery {transfery}. [Rada to doceni.|Księgowa wreszcie odetchnie.|Długi nie urosną — i o to chodzi.]"],
  z_budzet_zrownowazony: ["[Środek drogi.|Rozsądny kompromis.|Ani szaleństwa, ani skąpstwa.] Płace do {limit} tygodniowo, transfery: {transfery}. [Liczę, że <a:wyciśnie pan|wyciśnie pani> z tego maksimum.|Za te pieniądze oczekuję spokojnego sezonu.|Cel jest jasny: {cel}.]"],
  z_budzet_ambitny: ["[Odważnie.|Grubo.|No, no — ambitnie.] Płace do {limit}, a na transfery aż {transfery}. [Ale rozliczać będę surowiej.|Tylko żeby potem nie było płaczu.|Za takie pieniądze chcę widzieć wyniki.|Cel: {cel} — i ani miejsca niżej.]"],
  z_reak_budzet_oszczedny: ["[Da się z tym pracować.|Rozumiem sytuację klubu.|Poradzimy sobie.] [Postawimy na wychowanków.|Będę szukał okazji na rynku.|Każda złotówka pójdzie w boisko.]"],
  z_reak_budzet_zrownowazony: ["[Uczciwe pieniądze.|Zgoda, to rozsądny plan.|Pasuje mi to.] [Dwa wzmocnienia i wystarczy.|Kadra jest, trzeba ją tylko poukładać.|Nie będę prosił o więcej przed zimą.]"],
  z_reak_budzet_ambitny: ["[Dziękuję za zaufanie.|Wiem, jaka to odpowiedzialność.|Nie zmarnuję tych pieniędzy.] [Pierwsze nazwiska przyniosę w tym tygodniu.|Wzmocnienia mam już na liście.|Rozliczy mnie <a:pan|pani> z każdej złotówki.]"],
  z_zam_budzet: ["[{prezes} podpisuje uchwałę i oddaje długopis księgowej.|Uścisk dłoni nad stołem.|{prezesNazw} zamyka segregator.|Księgowa odkłada kalkulator i notuje kwoty.] [Budżet {sezonTxt} zatwierdzony.|Sprawa zamknięta do końca kwartału.|Kolejne spotkanie — po kwartale.]"],
  z_otw_kwartal: [
    "#z_zwrot#, [rozliczenie {nr}. kwartału.|kwartał numer {nr} za nami.|czas na liczby za {nr}. kwartał.] [Usiądźmy.|Mam tu wydruki.|Księgowa przygotowała zestawienie.]",
    "[Kwartał numer {nr}, sezon {sezonTxt}.|Rozliczamy {nr}. kwartał sezonu {sezonTxt}.] [Nie będę owijać w bawełnę|Przejdźmy do liczb|Zacznijmy od pieniędzy] — [mamy za sobą {kolejka}. kolejkę.|jesteśmy po {kolejka}. kolejce.]",
  ],
  z_placeOk: ["[Płace w budżecie|Płace mieszczą się w limicie|Z płacami porządek]: {place} przy limicie {limit}."],
  z_placeZle: ["[Płace przekraczają limit|Płace nam uciekają|Mamy problem z płacami]: {place} przy limicie {limit}."],
  z_kasa: ["[Kasa jest pod kreską.|Konto na minusie.|Bank już dzwonił w sprawie debetu.]"],
  z_celOk: ["[{miejsce}. miejsce — zgodnie z celem „{cel}”.|Tabela: {miejsce}. pozycja, cel „{cel}” realizowany.|Jesteśmy {miejsce}. — tak, jak zakładał cel „{cel}”.]"],
  z_celZle: ["[{miejsce}. miejsce — poniżej celu „{cel}”.|Jesteśmy {miejsce}., a cel to „{cel}”.|Tabela pokazuje {miejsce}. pozycję. Cel „{cel}” się oddala.]"],
  z_obciete: ["[Dlatego tnę budżet transferowy do {transfery}.|Transfery: obcinam do {transfery}.|Na transfery zostaje {transfery} — połowa.]"],
  z_ocena_zadowolony: ["[Jestem <m:zadowolony|zadowolona>.|Tak trzymać.|Rada jest pod wrażeniem.] [Zaufanie rośnie: {zmianaTxt}.|W notesie zarządu: {zmianaTxt}.]"],
  z_ocena_neutralny: ["[Bez fajerwerków, ale bez dramatu.|Jest poprawnie.|Na razie remis z oczekiwaniami.] [Zaufanie: {zmianaTxt}.|Zarząd czeka na więcej.]"],
  z_ocena_niezadowolony: ["[Nie tak się umawialiśmy.|Rada nie będzie zachwycona.|Muszę to powiedzieć wprost: jest źle.] [Zaufanie spada: {zmianaTxt}.|{zmianaTxt} zaufania — i to łagodnie.]"],
  z_reak_zadowolony: ["[Dziękuję. Drużyna na to zapracowała.|Miło słyszeć. Nie zwalniamy.|To zasługa całego sztabu.|Przekażę to chłopakom — zasłużyli.|Cieszę się, ale sezon jeszcze trwa.|Dziękuję za zaufanie, to dopiero początek.|Dobrze, że widać efekty treningów.|Nie spoczniemy na laurach.|Szatnia ciężko na to pracowała.]"], // pkt 47 cz. 2: kwartalne spotkania — bez powtórek reakcji w sezonie
  z_reak_neutralny: ["[Rozumiem. Druga część kwartału będzie lepsza.|Wiem, że stać nas na więcej.|Pracujemy. Wyniki przyjdą.|Mamy rezerwy, widzę je na treningach.|Zgadzam się — trzeba dołożyć punkty.|Nie jestem <m:zadowolony|zadowolona> z remisów.|Potrzebujemy jeszcze kilku tygodni.|Drużyna jest blisko przełamania.]"],
  z_reak_niezadowolony: ["[Biorę to na siebie.|Rozumiem. Mam plan, jak to odwrócić.|Wiem. Nie będę szukać wymówek.|Rozumiem, tak dalej być nie może.|Odpowiadam za wyniki i to się zmieni.|Słyszę to. Wiem, co trzeba poprawić.] [Dajcie mi czas do następnego kwartału.|Zmiany w składzie już w tym tygodniu.|Porozmawiam z drużyną.]"],
  z_zam_kwartal: ["[{prezesNazw} zamyka teczkę.|Spotkanie kończy się krótkim „do zobaczenia”.|Księgowa wychodzi pierwsza.|{prezes} odprowadza <a:trenera|trenerkę> do drzwi.] [Następne rozliczenie za kwartał.|Do zobaczenia za trzy miesiące.|]"],
  // ——— sponsor ———
  s_scena: ["[Wideorozmowa|Spotkanie w siedzibie firmy|Kawa w hotelowym lobby|Telefon tuż po treningu|Spotkanie w loży VIP|Rozmowa w klubowym biurze], {dzienTyg} #pora#."],
  s_otw: [
    "[Przeanalizowaliśmy|Przeczytaliśmy|Omówiliśmy z zarządem firmy] [waszą propozycję|wasze żądanie|pismo klubu] — {zadanie}.",
    "[Dzień dobry.|Witam serdecznie.|Dobrze, że się udało spotkać.] [W sprawie|Wracam do] {zadanieD}.",
  ],
  s_zgoda: ["[Zgoda.|Niech będzie.|Przyjmujemy to.] [Prawnicy przygotują aneks.|Aneks wyślemy jutro.|Podpisujemy jeszcze w tym tygodniu.|Chcemy być z klubem — podpisujemy?]"],
  s_kontra: ["[Nie możemy przyjąć tego w całości.|Spotkajmy się w połowie.|Mamy kontrpropozycję.] {kontra}"],
  s_ostatnie: ["[To nasze ostatnie słowo.|Dalej już nie pójdziemy.|Zarząd firmy więcej nie da.]"],
  s_wycofanie: ["[Za wysoko się cenicie.|Nie tędy droga.|Zarząd firmy nie zgodzi się na kolejne ustępstwa.] [Dziękujemy za rozmowy.|Wycofujemy ofertę.|Może kiedyś wrócimy do tematu.]"],
  s_obraza: ["[Takim tonem się nie rozmawia.|Czujemy się potraktowani nie fair.|Twarde negocjacje rozumiem, ale to przesada.] [Wycofujemy ofertę.|Na tym kończymy.|Dziękujemy.]"],
  s_zam: ["[{osobaNazw} zbiera dokumenty.|Połączenie się kończy.|Uścisk dłoni.|{osobaNazw} zamyka laptopa.|Rozmowa trwa niecały kwadrans.]"],
  // ——— szybka rozmowa ———
  r_scena: ["[Gabinet trenera|Korytarz przy szatni|Ławka przy bocznym boisku|Siłownia klubowa|Parking pod stadionem], {dzienTyg} #pora#.", "[Po zajęciach|Przed rozruchem|Między treningami], {dzienTyg}. [{zawImie} czeka przy drzwiach.|{zawImie} puka do gabinetu.|{zawImie} zaczepia <a:trenera|trenerkę> na korytarzu.]"],
  r_otw: ["[<a:Trenerze, ma pan chwilę?|Pani trener, ma pani chwilę?>|<a:Trenerze|Pani trener>, można na słówko?|Dwie minuty, <a:trenerze|pani trener>?|<a:Szefie|Szefowo>, krótka sprawa.]"],
  r_otw2: ["[Można na słówko?|Krótka sprawa.|Dwie minuty?|Mam pytanie.]"],
  r_lead: ["[Słuchaj, {zawW}.|{zawW}, powiem ci tak.|Wiesz co, {zawW}?|Dobrze, że przyszedłeś.|Siadaj, {zawW}.]"],
  r_plus: ["[Dzięki.|Jasne.|Rozumiem.|Okej.|Dobra.]"],
  r_minus: ["[Hm.|No cóż…|Aha.|Skoro tak…]"],
  r_zam_plus: ["[{zawImie} kiwa głową i wraca na boisko.|{zawImie} wychodzi z lżejszą głową.|Krótki uścisk dłoni.|{zawImie} zakłada słuchawki i idzie do szatni.]"],
  r_zam_minus: ["[{zawImie} wychodzi bez słowa.|Drzwi zamykają się trochę za mocno.|{zawImie} długo patrzy w podłogę.|{zawImie} odchodzi, nie oglądając się.]"],
};

const gen = (ziarno: string, proba: number, sl: Record<string, WartoscSlotu>, pm: "M" | "K", pa: "M" | "K") =>
  new Generator({ r: losZ(`${ziarno}|${proba}`), gram: G, sloty: sl, plecMowiacego: pm, plecAdresata: pa, pamiec: new PamiecFraz(60) });

function slotyBazowe(s: StanGry): Record<string, WartoscSlotu> {
  let sl: Record<string, WartoscSlotu> = {};
  try { sl = { ...slotyKontekstu(zbudujKontekst(s)) }; } catch { /* */ }
  const tr = osobaTrenera(s);
  sl.tren = imieINazwisko(tr); sl.trenNazw = tr.nazwisko;
  sl.sezonTxt = `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`;
  sl.dzienTyg = DNI[(s.dzien ?? 0) % 7];
  sl.kolejka = s.kolejka || null;
  const t = s.prognoza?.temp;
  sl.pogodaZ = t == null ? null : t < 3 ? "mróz" : t > 25 ? "upał" : t < 12 ? "szaro i chłodno" : "ładna pogoda";
  return sl;
}
const ziarnoDnia = (s: StanGry) => `${s.mojKlub}|${s.sezon}|${(s as { licznikDni?: number }).licznikDni ?? 0}|${s.kolejka}`;
const zlacz = (l: LiniaRozmowy[]) => l.map((x) => (x.kto === "narracja" ? x.tekst : `${x.mowca ?? x.kto}: „${x.tekst}”`)).join("\n");
const zd = (g: Generator, sym: string) => popraw(g.symbol(sym) ?? "");

/** Wynik sceny: linie (do widoku rozmowy) i pełny tekst (do wiadomości). */
export interface Scena { linie: LiniaRozmowy[]; tekst: string }

/** Klucz strażnika powtórzeń: sama treść linii, bez nazwisk mówców — ta sama rozmowa z innym zawodnikiem to dla gracza powtórka
 *  (test latka201 test_systemy: „szybka rozmowa” — identyczne rozmowy różnych zawodników przechodziły jako nowe). */
const kluczScen = (l: LiniaRozmowy[]) => l.map((x) => x.tekst).join("\n");
function scena(s: StanGry, system: SystemRozmowy, ziarno: string, budowa: (proba: number) => LiniaRozmowy[], zapisz?: boolean): Scena {
  let linie: LiniaRozmowy[] = [];
  const w = tekstRozmowy(s, system, ziarno, (p) => { linie = budowa(p); return kluczScen(linie); }, { zapisz, max: 12 });
  if (w.rama) linie = [{ kto: "narracja", tekst: w.tekst.slice(0, w.tekst.length - kluczScen(budowa(0)).length).trim() }, ...budowa(0)];
  return { linie, tekst: zlacz(linie) };
}

// ——— zarząd ———
export type DaneZarzadu =
  | { rodzaj: "budzet"; wariant: "oszczedny" | "zrownowazony" | "ambitny"; nazwa: string; limit: string; transfery: string; cel?: string }
  | { rodzaj: "kwartal"; nr: number; ocena: "zadowolony" | "neutralny" | "niezadowolony"; zmiana: number; place: string; limit: string; placeZle: boolean; placeOk: boolean; kasaMinus: boolean; miejsce: number; cel: string; celOk: boolean; obciete?: string };

/** Spotkanie z prezesem: zatwierdzenie budżetu albo rozliczenie kwartału. */
export function rozmowaZarzadu(s: StanGry, d: DaneZarzadu, o: { zapisz?: boolean } = {}): Scena {
  const prezes = rozmowcaPrezes(s); const pt = plecTrenera(s);
  const sl = { ...slotyBazowe(s), prezes: `${prezes.imie} ${prezes.nazwisko}`, prezesNazw: `prezes ${prezes.nazwisko}`, cel: (d.rodzaj === "budzet" ? d.cel : d.cel) || null } as Record<string, WartoscSlotu>;
  const kto = { kto: "rozmowca" as const, mowca: `${prezes.imie} ${prezes.nazwisko}` };
  const trener = { kto: "trener" as const, mowca: s.trener || "Trener" };
  const ziarno = `zarzad|${ziarnoDnia(s)}|${d.rodzaj}|${d.rodzaj === "kwartal" ? d.nr : d.wariant}`;
  return scena(s, "zarzad", ziarno, (p) => {
    if (d.rodzaj === "budzet") Object.assign(sl, { wariant: d.nazwa, limit: d.limit, transfery: d.transfery });
    else Object.assign(sl, { nr: d.nr, place: d.place, limit: d.limit, miejsce: d.miejsce || null, transfery: d.obciete ?? null, zmianaTxt: d.zmiana >= 0 ? `plus ${d.zmiana}` : `minus ${-d.zmiana}` });
    const g = gen(ziarno, p, sl, prezes.plec, pt), gT = g.dla({ pm: pt, pa: prezes.plec });
    // pkt 47 cz. 2: trener nie odpowiada zarządowi tymi samymi słowami w kolejnych kwartałach (pamięć pary osoba–kwestia)
    const reakcja = (sym: string) => unikalnie(s, () => zd(gT, sym), (w) => `«zarzad|${s.trener}» ${w}`, { zapisz: o.zapisz, max: 9 }).wynik;
    const L: LiniaRozmowy[] = [{ kto: "narracja", tekst: zd(g, "z_scena") }];
    if (d.rodzaj === "budzet") {
      L.push({ ...kto, tekst: popraw(`${zd(g, "z_otw_budzet")} ${zd(g, `z_budzet_${d.wariant}`)}`) });
      L.push({ ...trener, tekst: reakcja(`z_reak_budzet_${d.wariant}`) });
      L.push({ kto: "narracja", tekst: zd(g, "z_zam_budzet") });
    } else {
      const fakty = [d.placeZle ? zd(g, "z_placeZle") : d.placeOk ? zd(g, "z_placeOk") : "", d.kasaMinus ? zd(g, "z_kasa") : "", d.miejsce ? zd(g, d.celOk ? "z_celOk" : "z_celZle") : "", d.obciete ? zd(g, "z_obciete") : ""].filter(Boolean);
      if (g.r() < 0.4 && fakty.length > 1) fakty.reverse();
      L.push({ ...kto, tekst: popraw(`${zd(g, "z_otw_kwartal")} ${fakty.join(" ")} ${zd(g, `z_ocena_${d.ocena}`)}`) });
      L.push({ ...trener, tekst: reakcja(`z_reak_${d.ocena}`) });
      L.push({ kto: "narracja", tekst: zd(g, "z_zam_kwartal") });
    }
    return L;
  }, o.zapisz);
}

// ——— sponsor ———
export interface DaneSponsora { ofertaId: string; runda: number; nazwa: string; wynik: "zgoda" | "kontra" | "wycofanie" | "obraza"; zadanie: string; zadanieD: string; kontra?: string; ostatnie?: boolean }

/** Odpowiedź sponsora w negocjacjach — rozmowa z przedstawicielem firmy (stała osoba dla marki). */
export function rozmowaSponsora(s: StanGry, d: DaneSponsora, o: { zapisz?: boolean } = {}): Scena {
  const os = rozmowcaWirtualny(s, "agent", `sponsor:${d.nazwa}`, `przedstawiciel firmy ${d.nazwa}`, 0.4);
  const sl = { ...slotyBazowe(s), zadanie: d.zadanie, zadanieD: d.zadanieD, kontra: d.kontra ?? null, osobaNazw: `${os.plec === "K" ? "Pani" : "Pan"} ${os.nazwisko}` } as Record<string, WartoscSlotu>;
  const ziarno = `sponsor|${d.ofertaId}|${d.runda}|${d.wynik}|${ziarnoDnia(s)}`;
  const kto = { kto: "rozmowca" as const, mowca: `${os.imie} ${os.nazwisko} (${d.nazwa})` };
  return scena(s, "sponsor", ziarno, (p) => {
    const g = gen(ziarno, p, sl, os.plec, plecTrenera(s));
    const sedno = d.wynik === "zgoda" ? zd(g, "s_zgoda") : d.wynik === "kontra" ? popraw(`${zd(g, "s_kontra")} ${d.ostatnie ? zd(g, "s_ostatnie") : ""}`) : zd(g, d.wynik === "obraza" ? "s_obraza" : "s_wycofanie");
    return [{ kto: "narracja", tekst: zd(g, "s_scena") }, { ...kto, tekst: popraw(`${zd(g, "s_otw")} ${sedno}`) }, { kto: "narracja", tekst: zd(g, "s_zam") }];
  }, o.zapisz);
}

// ——— szybka rozmowa trener–zawodnik (engine/rozmowy) ———
export interface DaneSzybkiej { kwestia?: string; tekstTrenera: string; reakcja: string; dobrze: boolean }

/** Krótka rozmowa w cztery oczy: zawodnik zaczyna, trener odpowiada (wybrana opcja), zawodnik reaguje. */
export function rozmowaSzybka(s: StanGry, z: Zawodnik, d: DaneSzybkiej, o: { zapisz?: boolean } = {}): Scena {
  const pt = plecTrenera(s);
  const sl = { ...slotyBazowe(s), zawImie: z.imie, zawW: imieP(z.imie, "W") ?? z.imie } as Record<string, WartoscSlotu>;
  // teksty bazowe z engine/rozmowy są pisane do trenera — dla trenerki zwroty i formy w rodzaju żeńskim
  const doTr = (x: string) => (pt === "K" ? biernikPani(naPania(x)).replace(/\bTrenerze\b/g, "Pani trener").replace(/\btrenerze\b/g, "pani trener") : x);
  const doTrB = (x: string) => doTr(x).replace(/\b(Trzymam|trzymam|Łapię|łapię|Przepraszam|przepraszam|Zapraszam|zapraszam|Rozumiem|rozumiem) pani\b/g, "$1 panią");
  d = { ...d, kwestia: d.kwestia ? doTr(d.kwestia) : d.kwestia, reakcja: doTrB(d.reakcja), tekstTrenera: pt === "K" ? naKobiete(d.tekstTrenera) : d.tekstTrenera };
  const ziarno = `szybka|${z.id}|${ziarnoDnia(s)}|${d.tekstTrenera.length}|${d.dobrze ? 1 : 0}`;
  const zaw = { kto: "zawodnik" as const, mowca: imieINazwisko(z) }, tr = { kto: "trener" as const, mowca: s.trener || "Trener" };
  return scena(s, "rozmowaProsta", ziarno, (p) => {
    const g = gen(ziarno, p, sl, "M", pt), gT = g.dla({ pm: pt, pa: "M" });
    const L: LiniaRozmowy[] = [{ kto: "narracja", tekst: zd(g, "r_scena") }];
    L.push({ ...zaw, tekst: popraw(`${zd(g, /^(Trenerze|Pani trener|Szefie|Szefowo)\b/.test(d.kwestia ?? "") ? "r_otw2" : "r_otw")} ${d.kwestia ?? ""}`) });
    L.push({ ...tr, tekst: popraw(`${g.r() < 0.6 ? zd(gT, "r_lead") : ""} ${d.tekstTrenera}`) });
    L.push({ ...zaw, tekst: popraw(`${g.r() < 0.7 ? zd(g, d.dobrze ? "r_plus" : "r_minus") : ""} ${d.reakcja}`) });
    L.push({ kto: "narracja", tekst: zd(g, d.dobrze ? "r_zam_plus" : "r_zam_minus") });
    return L;
  }, o.zapisz);
}
