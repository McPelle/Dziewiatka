// Sponsorzy i media: lokalni sponsorzy i ich imprezy, gala sponsorów, kolacja dla partnerów, klub biznesu, barter,
// jubileusz firmy sponsora; media lokalne (wymyślone tytuły z generatorSwiata/mediaKlubu), klubowa telewizja i media
// społecznościowe, wywiady, plotki transferowe, „afery” (wpis zawodnika, nocne wyjście) i kary wewnętrzne.
// Sprawy prywatne i „afery” WYŁĄCZNIE zawodników generowanych (z.realny ≠ true) — nie przypisujemy niczego prawdziwym ludziom.
import type { SzczebelZycia } from "../typy";
import { cz, duza, firma, gora, gosc, kw, media, odmL, pot, prezes, pz, rola, zaw, zawId, zl } from "./pomoc";
import type { DefZd } from "./typy";

// łowca N1: odmiana typu medium po przyimku („w magazynie „Ekstra Sport””, „do portalu …”); nazwa bez wyrazu typu → „w serwisie X”
const TYP_MED: Record<string, [string, string]> = { portal: ["portalu", "portalu"], serwis: ["serwisie", "serwisu"], magazyn: ["magazynie", "magazynu"], dziennik: ["dzienniku", "dziennika"], tygodnik: ["tygodniku", "tygodnika"], gazeta: ["gazecie", "gazety"] };
const odmMedium = (p: string, i: 0 | 1) => { const m = /^(\S+)\s(.*)$/.exec(p); const typ = m && TYP_MED[m[1].toLowerCase()]; return typ ? `${m![1][0] === m![1][0].toUpperCase() ? duza(typ[i]) : typ[i]} ${m![2]}` : `${i ? "serwisu" : "serwisie"} ${p}`; };
const wMedium = (p: string) => `w ${odmMedium(p, 0)}`;
const doMedium = (p: string) => `do ${odmMedium(p, 1)}`;

const GORA: SzczebelZycia[] = ["elita", "centralny"];
const SREDNI: SzczebelZycia[] = ["elita", "centralny", "trzecia"];
const NIE_ELITA: SzczebelZycia[] = ["centralny", "trzecia", "regionalny", "gminny"];
const NIE_GMINNY: SzczebelZycia[] = ["elita", "centralny", "trzecia", "regionalny"];
const AMAT: SzczebelZycia[] = ["trzecia", "regionalny", "gminny"];
const DOL: SzczebelZycia[] = ["regionalny", "gminny"];

export const ZD_SPONSORZY_MEDIA: DefZd[] = [
  // ═══════════ SPONSORZY ═══════════
  { kod: "galaSponsorow", kat: "sponsorzy", ikona: "gwiazda", sz: GORA, mies: [11, 12, 1], cd: 300, waga: 0.9, wazne: 3,
    tekst: (x, los) => ({ t: `Coroczna gala partnerów klubu: ${los.z(["w hotelu przy rynku", "w loży VIP stadionu", "w hali wystawowej"])}, ${los.int(120, 400)} gości. Zarząd prosi, by trener i kapitan przemówili i zostali na kolacji.` }),
    dec: (x) => ({ tytul: "Gala sponsorów — udział trenera", dom: "krotko", opcje: [
      { id: "caly", et: "Zostać cały wieczór, rozmawiać z partnerami", ef: { zarzad: 2, wiz: 2, sympatia: [] }, wynik: "Trener obszedł wszystkie stoliki. Dwóch partnerów zapowiedziało przedłużenie umów." },
      { id: "kapitan", et: "Przemówić i wysłać zawodników do stolików sponsorów", ef: { zarzad: 1, wiz: 2, morale: -1 }, wynik: "Zawodnicy w garniturach przy stolikach sponsorów — nie wszyscy zachwyceni, ale partnerzy tak." },
      { id: "krotko", et: "Krótkie przemówienie i powrót do pracy", wynik: "Trener przemówił, podziękował i wyszedł przed deserem." },
    ] }) },
  { kod: "kolacjaPartnerow", kat: "sponsorzy", ikona: "umowa", sz: SREDNI, cd: 160, waga: 0.6,
    tekst: (x, los) => { const f = firma(x, "kolacja", x.s.sezon, x.c.miesiac); return `Kolacja zarządu z partnerami ${los.z(["w restauracji sponsora", "w loży po meczu", "w hotelu przy obwodnicy"])}: ${f.nazwa} (${f.branza}) ${los.z(["rozważa zwiększenie wsparcia", "pyta o pakiet reklamowy na koszulce treningowej", "chce zorganizować dzień firmowy na stadionie", "zgłasza uwagi do widoczności logo w transmisjach"])}.`; } },
  { kod: "klubBiznesu", kat: "sponsorzy", ikona: "teczka", sz: SREDNI, cd: 120, waga: 0.6, ef: { wiz: 1 },
    tekst: (x, los) => `Śniadanie klubu biznesu: ${los.int(15, 60)} lokalnych firm, ${los.z(["prezentacja planów na rundę", "wykład o marketingu sportowym", "networking i zwiedzanie stadionu", "nowe pakiety w loży"])}. ${los.z(["Dwie nowe firmy w klubie biznesu.", "Kawa, rogaliki i dużo wizytówek.", "Zarząd zadowolony z frekwencji."])}` },
  { kod: "sponsorJubileusz", kat: "sponsorzy", ikona: "gwiazda", cd: 300, waga: 0.5, wazne: 2,
    tekst: (x, los) => { const f = firma(x, "jubileuszFirmy", x.s.sezon); return { t: `${f.nazwa} (${f.branza}) — wieloletni sponsor — świętuje ${los.z(["25-lecie", "30-lecie", "20-lecie", "40-lecie"])} firmy. Właściciel zaprasza drużynę na piknik firmowy ${los.z(["w sobotę po treningu", "w niedzielę po meczu", "w piątek wieczorem"])}.`, dane: { f: f.nazwa } }; },
    dec: (x, dd) => ({ tytul: "Zaproszenie na jubileusz sponsora", dom: "delegacja", opcje: [
      { id: "druzyna", et: "Cała drużyna w strojach klubowych", ef: { zarzad: 1, wiz: 2, morale: 1 }, wynik: `Drużyna na pikniku ${dd.f}: zdjęcia z pracownikami, mecz z ich zespołem, tort. Sponsor wzruszony.` },
      { id: "delegacja", et: "Delegacja: trener, kapitan, prezes", wynik: "Delegacja z pamiątkową koszulką z numerem lat firmy. Grzecznie i krótko." },
      { id: "nie", et: "Odmówić — regeneracja przed meczem", ef: { sympatia: [] , nastroj: -1 }, wynik: "Sponsor przyjął odmowę z wyraźnym chłodem." },
    ] }) },
  { kod: "sponsorBarter", kat: "sponsorzy", ikona: "umowa", sz: AMAT, cd: 150, waga: 0.8,
    tekst: (x, los) => { const f = firma(x, "barter", x.s.sezon, x.c.miesiac); return `Nowa umowa barterowa: ${f.nazwa} (${f.branza}) ${los.z(["daje paliwo na wyjazdy w zamian za baner", "zapewnia wodę i napoje na mecze", "dostarczy żwir i piasek na boisko", "zrobi catering na festyn za logo na plakatach", "użycza busa na wyjazdy juniorów"])}. ${los.z(["Umowa na pół roku.", "Bez papierów — „na słowo”, ale skarbnik i tak spisał.", "Prezes zadowolony — „lepsze to niż nic”."])}`; } },
  { kod: "sponsorSzyld", kat: "sponsorzy", ikona: "flaga", sz: NIE_ELITA, cd: 140, waga: 0.6,
    tekst: (x, los) => { const f = firma(x, "baner", x.s.sezon, x.c.miesiac); return `Nowy baner przy boisku: ${f.nazwa} (${f.branza}). ${los.z(["Montaż — kierownik i dwóch zawodników z wiertarką.", "Baner zasłania dziurę w płocie — podwójna korzyść.", "Sponsor przyjechał zrobić zdjęcie z drużyną.", "Wisi krzywo, ale wisi."])}`; } },
  { kod: "sponsorMeczu", kat: "sponsorzy", ikona: "pilka", sz: NIE_GMINNY, cd: 100, waga: (x) => (x.c.uSiebie && x.c.dniDoMeczu != null && x.c.dniDoMeczu <= 4 ? 0.8 : 0),
    tekst: (x, los) => { const f = firma(x, "sponsorMeczu", x.s.sezon, x.c.nr); return `Najbliższy mecz u siebie to mecz partnera — ${f.nazwa}: ${los.z(["piłkę meczową przyniesie właściciel firmy", "konkurs dla kibiców w przerwie", "darmowe wejście dla pracowników firmy", "nagroda dla zawodnika meczu"])}.`; } },
  { kod: "sponsorSynPrezesa", kat: "sponsorzy", ikona: "teczka", sz: AMAT, cd: 400, waga: 0.25,
    tekst: (x, los) => { const f = firma(x, "dzieci", x.s.sezon); return `${f.nazwa} sponsoruje stroje dla ${los.z(["juniorów", "orlików", "drużyny dziewcząt"])} — na koszulkach logo i ${los.z(["napis „Gramy fair”", "herb klubu na piersi", "numer na plecach jak u dorosłych"])}. ${los.z(["Zdjęcie grupowe na profilu klubu.", "Rodzice podziękowali na zebraniu.", "Wręczenie podczas meczu seniorów."])}`; } },
  { kod: "sponsorKonkurencja", kat: "sponsorzy", ikona: "dymek", sz: AMAT, cd: 400, waga: 0.25, wazne: 3,
    tekst: (x, los) => { const a = firma(x, "konkA", x.s.sezon), b = firma(x, "konkB", x.s.sezon); return { t: `Sprawa delikatna: ${a.nazwa} — dotychczasowy sponsor — ma problem z konkurencją: do klubu chce wejść ${b.nazwa} z tej samej branży. „Albo my, albo oni” — usłyszał prezes.`, dane: { a: a.nazwa, b: b.nazwa } }; },
    dec: (x, dd) => ({ tytul: "Dwóch sponsorów z jednej branży", dom: "stary", opcje: [
      { id: "stary", et: `Zostać przy ${dd.a}`, wynik: "Lojalność wobec starego sponsora. Nowy odszedł do sąsiedniego klubu." },
      { id: "nowy", et: `Przejść do ${dd.b} (więcej pieniędzy)`, ef: { kasa: kw(x, 1500), wiz: -2 }, wynik: "Nowy sponsor płaci więcej. Stary zabrał baner i — jak mówią w miasteczku — urazę." },
      { id: "oba", et: "Spróbować pogodzić obu (różne rozgrywki: seniorzy i juniorzy)", ef: (xx, los) => (los.szansa(0.45) ? { kasa: kw(x, 800), wiz: 1 } : { wiz: -1 }), wynik: (xx, los) => (los.szansa(0.45) ? "Kompromis: jeden na seniorach, drugi na akademii. Obaj zadowoleni — na razie." : "Próba się nie udała — obaj obrażeni, został stary, ale z mniejszą kwotą.") },
    ] }) },
  { kod: "sponsorPiknik", kat: "sponsorzy", ikona: "osoby", sz: NIE_ELITA, cd: 200, waga: 0.4, mies: [5, 6, 7, 8, 9],
    tekst: (x, los) => { const f = firma(x, "piknik", x.s.sezon); return `${f.nazwa} wynajmuje boisko na piknik firmowy — mecz pracowników ${los.z(["z drużyną oldbojów", "między działami", "z zawodnikami rezerw"])}. ${los.z(["Klub zarobi na wynajmie i bufecie.", "Sędziuje trener juniorów.", "Kierownik pilnuje, żeby nie grali w kolcach."])}`; } },
  { kod: "nowyPartnerTechniczny", kat: "sponsorzy", ikona: "koszulka", sz: SREDNI, cd: 500, waga: 0.25, wazne: 2,
    tekst: (x, los) => `Klub podpisał umowę z nowym dostawcą strojów — ${los.z(["polską firmą odzieżową z regionu", "producentem z sąsiedniego województwa", "szwalnią, która szyje dla kilku klubów"])}. ${los.z(["Prezentacja nowych koszulek przed sezonem.", "Kibice głosują nad wzorem stroju wyjazdowego.", "Pierwsza dostawa — z opóźnieniem, jak zawsze."])}` },
  { kod: "sponsorWymaga", kat: "sponsorzy", ikona: "ostrzezenie", sz: NIE_GMINNY, cd: 200, waga: (x) => (x.c.seria <= -2 ? 0.8 : 0.15), wazne: 2,
    tekst: (x, los) => { const f = firma(x, "wymaga", x.s.sezon); return `${f.nazwa} — jeden z głównych sponsorów — ${los.z(["pyta zarząd, „co się dzieje z drużyną”", "zapowiada rozmowę o umowie po rundzie", "przypomina o premii za utrzymanie w umowie"])}. ${los.z(["Prezes uspokaja.", "W klubie nerwowo.", "Trener dostał zaproszenie na kawę do sponsora."])}`; } },
  // ═══════════ MEDIA ═══════════
  { kod: "wywiadGazeta", kat: "media", ikona: "gazeta", cd: 90, waga: 0.9, wazne: 3,
    tekst: (x, los) => { const m = media(x); const g = gosc(x, "dziennikarz", 0, { wiek: [24, 60] }); return { t: `${m.gazeta}: ${g.pelne} prosi o duży wywiad z trenerem ${los.z(["na weekendowe wydanie", "o planach na rundę", "o pracy z młodzieżą", "o kulisach szatni"])}.`, dane: { g: g.pelne, m: m.gazeta } }; },
    dec: (x, dd) => ({ tytul: "Wywiad dla lokalnej gazety", dom: "nie", opcje: [
      { id: "szczery", et: "Szczerze, z kulisami (bez nazwisk)", ef: { kibice: 2, wiz: 3, zarzad: -1 }, wynik: `Wywiad w „${dd.m}” czytają wszyscy. Kibicom się podobał, zarząd wolałby mniej szczerości.` },
      { id: "dyplomatycznie", et: "Dyplomatycznie — same ogólniki", ef: { wiz: 1 }, wynik: "Poprawny wywiad, bez fajerwerków. Redakcja trochę rozczarowana." },
      { id: "nie", et: "Odmówić — „po sezonie”", wynik: "Dziennikarz napisał tekst bez wypowiedzi trenera." },
    ] }) },
  { kod: "radioLokalne", kat: "media", ikona: "mikrofon", sz: NIE_ELITA, cd: 120, waga: 0.6, ef: { wiz: 1 },
    tekst: (x, los) => { const m = media(x); return `${m.radio}: ${los.z(["trener gościem porannej audycji", "kapitan w rozmowie o derbach", "relacja na żywo z meczu domowego", "prezes opowiada o historii klubu"])}. ${los.z(["Słuchacze dzwonili z pytaniami.", "Rozmowa przeciągnęła się o kwadrans.", "Redaktor w szaliku klubowym — „neutralnie”."])}`; } },
  { kod: "portalKomentarze", kat: "media", ikona: "dymek", cd: 80, waga: (x) => (x.c.seria <= -2 ? 1 : 0.3), ef: { trybuny: -1 },
    tekst: (x, los) => { const m = media(x); return `Pod artykułem ${wMedium(m.portal)} — ${los.int(80, 400)} komentarzy. ${los.z(["Połowa domaga się zmian w składzie.", "Ktoś liczy, ile kosztuje klub podatników.", "Najwięcej o sędziowaniu w ostatnim meczu.", "Starsi kibice bronią trenera."])} ${los.z(["Rzecznik prosi zawodników, by nie czytali.", "Zawodnicy i tak czytają.", "Prezes skomentował krótko: „Każdy jest trenerem”."])}`; } },
  { kod: "telewizjaKlubowa", kat: "media", ikona: "aparat", sz: SREDNI, cd: 60, waga: 0.9, ef: { wiz: 1, trybuny: 1 },
    tekst: (x, los) => { const r = rola(x, "rzecznik"); return `Klubowa telewizja: ${los.z(["kulisy wyjazdu — od zbiórki po powrót", "magazyn tygodnia z bramkami i wywiadami", "materiał o kitmanie, który pierze 60 kompletów tygodniowo", "dzień z życia zawodnika akademii", "„Szatnia od środka” — przed meczem i po"])}. ${los.z(["Rekord wyświetleń na kanale klubu.", "Kibice proszą o więcej takich materiałów.", "Trener zgodził się na kamerę w szatni — tylko do przerwy."])}${r ? ` Montaż: ${r.potocznie}.` : ""}`; } },
  { kod: "mediaSpolecznosciowe", kat: "media", ikona: "aparat", cd: 70, waga: 0.8, ef: { wiz: 1 },
    tekst: (x, los) => { const z = zaw(x, los, undefined, false); return `${gora(x) ? "Profil klubu" : "Profil klubu prowadzony po godzinach"}: ${los.z([`krótki film z treningu ${z ? `— ${pz(z)} trafia w okienko z 30 metrów` : ""}`, "nagranie z szatni po zwycięstwie — śpiewy do rana", "sonda wśród dzieci: „kim chcesz zostać?”", "zdjęcie pani z bufetu z tacą drożdżówek — najwięcej polubień w historii", "film z koszenia boiska w przyspieszeniu"])}. ${los.z(["Udostępnień kilkaset.", "Komentarze nawet z zagranicy.", "Nowi obserwujący z całego regionu."])}`; } },
  { kod: "transmisjaTelefon", kat: "media", ikona: "aparat", sz: DOL, cd: 120, waga: 0.6,
    tekst: (x, los) => { const w = rola(x, "wolontariusz") ?? rola(x, "dzialacz"); return `${w ? duza(w.potocznie) : "Działacz"} ${cz(w, "transmitował", "transmitowała")} mecz na żywo z telefonu na profilu klubu — ze statywu na drabinie. ${los.z(["Oglądało kilkaset osób, w tym kibice z Anglii.", "Bateria padła w 70. minucie.", "Komentarz na żywo — z humorem i bez cenzury… prawie.", "Wiatr przewrócił drabinę, obraz do góry nogami przez pięć minut."])}`; } },
  { kod: "plotkaTransferLokalna", kat: "media", ikona: "transfer", cd: 100, waga: (x) => ([7, 8, 1, 2].includes(x.c.miesiac) ? 1 : 0.2),
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.umiej >= 0); if (!z) return null; const m = media(x); return `${duza(m.portal)} pisze, że ${pz(z)} ${los.z(["ma ofertę z klubu z wyższej ligi", "był widziany na testach u rywala", "dostał propozycję wyjazdu do pracy za granicę", "rozmawia z sąsiednim klubem"])}. ${los.z(["Zawodnik dementuje: „Jestem tu i gram”.", "Agent milczy.", "W szatni żarty, w bufecie poważne miny.", "Prezes: „Nikt do nas nie dzwonił”."])}`; } },
  { kod: "sprostowanie", kat: "media", ikona: "dokument", sz: NIE_GMINNY, cd: 400, waga: 0.25,
    tekst: (x, los) => { const m = media(x); return `Klub wysłał ${doMedium(m.portal)} żądanie sprostowania: ${los.z(["nieprawdziwa informacja o zaległościach wobec zawodników", "pomylona kwota dotacji z gminy", "błędna informacja o kontuzji kapitana"])}. Redakcja ${los.z(["opublikowała sprostowanie", "zamieściła wyjaśnienie pod tekstem", "odpowiedziała, że „podtrzymuje”"])}.`; } },
  { kod: "fotoreporter", kat: "media", ikona: "aparat", sz: NIE_ELITA, cd: 160, waga: 0.4,
    tekst: (x, los) => { const g = gosc(x, "fotograf", 0, { wiek: [20, 70] }); return `${g.pelne} — ${los.z(["emerytowany nauczyciel z aparatem", "studentka fotografii", "pasjonat z sąsiedniej wsi"])} — od lat robi zdjęcia na każdym meczu domowym. ${los.z(["Klub dał mu kamizelkę z napisem „Foto”.", "Jego zdjęcie wygrało konkurs regionalnej gazety.", "Archiwum liczy już kilkadziesiąt tysięcy zdjęć."])}`; } },
  { kod: "podcastKibicow", kat: "media", ikona: "sluchawki", sz: NIE_GMINNY, cd: 250, waga: 0.3,
    tekst: (x, los) => `Kibice nagrywają podcast o klubie: ${los.z(["odcinek o historii derbów", "wywiad z dawnym bramkarzem", "analiza taktyczna ostatniej rundy", "rozmowa z panią z bufetu — hit"])}. ${los.z(["Słucha kilkaset osób.", "Trener obiecał gościnny występ po sezonie.", "Najdłuższy odcinek — trzy godziny."])}` },
  // ═══════════ „AFERY” I KARY WEWNĘTRZNE (tylko zawodnicy generowani) ═══════════
  { kod: "aferaWpis", kat: "media", ikona: "ostrzezenie", cd: 150, waga: 0.5, wazne: 3,
    tekst: (x, los) => { const z = zaw(x, los); if (!z) return null; return { t: `${pz(z)} opublikował w mediach społecznościowych ${los.z(["wpis krytykujący decyzje sędziego z ostatniego meczu", "zdjęcie z grilla w dniu kontuzji kolegi", "komentarz pod tekstem o klubie, że „niektórzy grają za darmo, a niektórzy za dużo”", "filmik z szatni bez zgody kolegów"])}. Wpis już skasowany, ale zrzuty ekranu krążą.`, dane: { z: z.id }, osoby: [] }; },
    dec: (x, dd) => { const z = zawId(x, dd.z); const n = z ? pz(z) : "zawodnik"; return { tytul: `Wpis zawodnika — reakcja (${n})`, dom: "rozmowa", opcje: [
      { id: "kara", et: `Kara wewnętrzna (${zl(kw(x, 200))} do skarbonki drużyny)`, ef: { morale: -3, moraleIds: dd.z ? [String(dd.z)] : [], zarzad: 1, wiz: 1 }, wynik: `${n} zapłacił karę i przeprosił drużynę. Temat zamknięty.` },
      { id: "przeprosiny", et: "Publiczne przeprosiny na profilu klubu", ef: { wiz: 2, kibice: 1, morale: -1, moraleIds: dd.z ? [String(dd.z)] : [] }, wynik: `${n} nagrał krótkie przeprosiny. Kibice przyjęli je dobrze.` },
      { id: "rozmowa", et: "Rozmowa w cztery oczy, bez kary", wynik: `Trener porozmawiał z zawodnikiem w cztery oczy — bez konsekwencji. Część szatni uważa, że zbyt łagodnie.` },
    ] }; } },
  { kod: "aferaNocneWyjscie", kat: "szatnia", ikona: "ostrzezenie", cd: 160, waga: (x) => (x.c.dniDoMeczu != null && x.c.dniDoMeczu <= 3 ? 0.6 : 0.2), wazne: 3,
    tekst: (x, los) => { const z = zaw(x, los, (q) => q.wiek < 32); if (!z) return null; const gdzie = x.c.szczebel === "gminny" || x.c.szczebel === "regionalny" ? los.z(["na weselu kuzyna do białego rana", "na dyskotece w remizie", "na osiemnastce w sąsiedniej wsi"]) : los.z(["w klubie w centrum miasta po 2 w nocy", "na imprezie urodzinowej w środku tygodnia", "w barze karaoke"]); return { t: `Ktoś przysłał do klubu zdjęcie: ${pz(z)} ${gdzie} — ${x.c.dniDoMeczu != null ? `${x.c.dniDoMeczu} ${x.c.dniDoMeczu === 1 ? "dzień" : "dni"} przed meczem` : "w okresie przygotowawczym"}. Zdjęcie krąży po mieście.`, dane: { z: z.id } }; },
    dec: (x, dd) => { const z = zawId(x, dd.z); const n = z ? pz(z) : "zawodnik"; return { tytul: `Nocne wyjście — ${n}`, dom: "nic", opcje: [
      { id: "lawka", et: "Odsunąć od meczowej kadry na jeden mecz", ef: { morale: -6, moraleIds: dd.z ? [String(dd.z)] : [], zarzad: 1, nastroj: 1 }, wynik: `${n} obejrzy najbliższy mecz z trybun. Szatnia przyjęła to ze zrozumieniem.` },
      { id: "kara", et: `Kara finansowa z regulaminu drużyny (${zl(kw(x, 300))})`, ef: { morale: -2, moraleIds: dd.z ? [String(dd.z)] : [] }, wynik: `${n} zapłacił — pieniądze trafią na wspólną kolację po rundzie.` },
      { id: "nic", et: "Machnąć ręką — prywatny czas", ef: { nastroj: -2 }, wynik: "Trener nie reagował. W szatni szepczą, że „jednym wolno więcej”." },
    ] }; } },
  { kod: "skarbonkaKar", kat: "szatnia", ikona: "monety", cd: 120, waga: 0.7,
    tekst: (x, los) => { const z = zaw(x, los, undefined, false); return `Regulamin drużyny w akcji — skarbonka kar${z ? ` — ${pz(z)}` : ""}: ${los.z(["spóźnienie na zbiórkę: 50 zł", "telefon zadzwonił na odprawie: 20 zł", "zapomniane getry: 30 zł", "żółta kartka za dyskusję z sędzią: 100 zł", "spóźnienie na trening, bo „korki na obwodnicy”: 50 zł"])}. ${los.z(["W skarbonce już tyle, że starczy na kręgle dla wszystkich.", "Kapitan prowadzi zeszyt kar — skrupulatniej niż skarbnik.", "Pieniądze pójdą na kolację po rundzie.", "Rekordzista sezonu wpłacił już więcej niż jego miesięczne kieszonkowe."])}`; } },
  { kod: "regulaminDruzyny", kat: "szatnia", ikona: "dokument", mies: [7, 1], cd: 300, waga: 0.6,
    tekst: (x, los) => `Przed rundą kapitan z radą drużyny ${los.z(["odświeżyli regulamin wewnętrzny", "wywiesili listę kar w szatni", "ustalili dyżury do noszenia sprzętu"])}: ${los.z(["telefony w koszu na odprawie", "zbiórka 75 minut przed meczem", "nowi zawodnicy noszą siatkę z piłkami", "kara za spóźnienie podwójna w dniu meczu"])}. ${los.z(["Podpisali wszyscy.", "Dyskusja była dłuższa niż odprawa.", "Trener zatwierdził bez poprawek."])}` },
];
