// Władze, formalności i samorząd: zarząd i prezes, walne zebranie członków (stowarzyszenie) albo zgromadzenie wspólników /
// walne zgromadzenie akcjonariuszy (spółka), komisja rewizyjna, rada nadzorcza, KRS, urząd skarbowy, ZUS, Extranet PZPN,
// sprawozdanie finansowe, 1,5% dla OPP, sesje rady gminy/miasta, fundusz sołecki, stypendia sportowe, impreza masowa.
// Realia (komentarze, nie UI): Prawo o stowarzyszeniach (walne, komisja rewizyjna), KSH (RN obowiązkowa w SA), ustawa
// o gospodarce komunalnej art. 10a (RN w spółkach gminy), ustawa o rachunkowości art. 52/53/69 (31.03 / 30.06 / 15 dni),
// CIT-8 do końca marca, PIT-11 do końca lutego, KRS wyłącznie elektronicznie od 1.07.2021, ustawa o funduszu sołeckim
// (wniosek zebrania wiejskiego do 30 września), ustawa o sporcie art. 28 (dotacje celowe) i art. 31 (stypendia),
// ustawa o bezpieczeństwie imprez masowych (≥1000 miejsc na stadionie; wniosek o zezwolenie min. 30 dni przed; opinie
// policji, straży pożarnej, pogotowia i sanepidu), Prawo budowlane art. 62 (roczna kontrola stanu technicznego obiektu).
import { kalendarzKlubu, nrIso } from "../kalendarz";
import type { FormaKlubu } from "../ustroj";
import type { SzczebelZycia } from "../typy";
import { cz, dol, dop, duza, firma, gminaD, gora, gosc, kw, ktos, media, odmL, pot, prezes, rola, wies, zaw, pz, zl } from "./pomoc";
import type { DefZd, XZ } from "./typy";
/** Audyt r8: wykonawca budowy to firma budowlana z lokalnego generatora (było np. „Studio Fryzjerskie „Kogucik””). */
function firmaBudowlana(x: XZ) {
  for (let i = 0; i < 80; i++) { const f = firma(x, "budowa", x.s.sezon, i); if (f.branza === "budowlanka") return f; }
  return { nazwa: "Usługi Remontowo-Budowlane", branza: "budowlanka" };
}

const STOW: FormaKlubu[] = ["stowarzyszenie", "uks"];
const SPOLKA: FormaKlubu[] = ["sa", "spzoo", "spolkaMiejska"];
const NIE_ELITA: SzczebelZycia[] = ["centralny", "trzecia", "regionalny", "gminny"];
const AMAT: SzczebelZycia[] = ["trzecia", "regionalny", "gminny"];
const DOL: SzczebelZycia[] = ["regionalny", "gminny"];
const GORA: SzczebelZycia[] = ["elita", "centralny"];
const d = (r: number, m: number, dd: number) => new Date(r, m - 1, dd);
const ostatniLutego = (r: number) => new Date(r, 2, 0);

/** Najbliższe walne (walne/wybory) z kalendarza klubu: liczba dni do niego. */
function dniDoWalnego(x: XZ): { dni: number; wybory: boolean; data: string } | null {
  const w = [...kalendarzKlubu(x.s, x.k.id, x.s.sezon), ...kalendarzKlubu(x.s, x.k.id, x.s.sezon - 1)].find((e) => (e.kod === "walne" || e.kod === "wybory") && nrIso(e.data) >= x.c.nr);
  return w ? { dni: nrIso(w.data) - x.c.nr, wybory: w.kod === "wybory", data: w.data } : null;
}
const skarbnik = (x: XZ) => rola(x, "skarbnik");
const sekretarz = (x: XZ) => rola(x, "sekretarz") ?? rola(x, "kierownik");

export const ZD_WLADZE: DefZd[] = [
  // ═══════════ STOWARZYSZENIE: walne, komisja rewizyjna, składki, członkowie ═══════════
  { kod: "walneZwolanie", kat: "wladze", ikona: "schowek", forma: STOW, waga: 0, cd: 200, wazne: 2,
    kiedy: (x) => { const w = dniDoWalnego(x); return !!w && w.dni >= 14 && w.dni <= 20; },
    tekst: (x, los) => {
      const w = dniDoWalnego(x)!; const sk = sekretarz(x);
      return { t: `Zarząd podjął uchwałę o zwołaniu walnego zebrania członków${w.wybory ? " sprawozdawczo-wyborczego" : ""}. ${sk ? `${duza(sk.potocznie)} ${cz(sk, "rozwiesił", "rozwiesiła")}` : "Sekretarz rozwiesił"} zawiadomienia z porządkiem obrad ${los.z(["w gablocie przy szatni", "na drzwiach bufetu", "w gablocie i na profilu klubu", "w sklepie na rynku i przy kościele"])} — statut wymaga dwóch tygodni wyprzedzenia. ${los.z(["Pierwszy punkt: wybór przewodniczącego zebrania.", "W porządku obrad jest też punkt „wolne wnioski” — wszyscy wiedzą, że to on potrwa najdłużej.", "Skarbnik już drukuje sprawozdanie w kilkunastu egzemplarzach."])}`, dane: { walneDni: w.dni, wybory: w.wybory ? 1 : 0 } };
    },
    dalej: (x, los, dd) => ({ kod: "komisjaRewizyjnaWalne", za: [5, Math.max(6, Number(dd.walneDni) - 3)] }) },
  { kod: "komisjaRewizyjnaWalne", kat: "wladze", ikona: "lupa", forma: STOW, krok: true, wazne: 2, nazwa: "Kontrola komisji rewizyjnej",
    tekst: (x, los) => {
      const prz = gosc(x, "komisjaRewizyjna", 0, { wiek: [45, 72] }); const sk = skarbnik(x);
      const uw = los.z(["brak podpisu na dwóch fakturach za paliwo", "raport kasowy z bufetu prowadzony ołówkiem", "nierozliczona zaliczka na piłki", "jedna faktura wystawiona na prezesa zamiast na klub", "bez uwag — „pierwszy raz od lat”", "zaległe składki kilkunastu członków"]);
      return { t: `Komisja rewizyjna (przewodniczący ${prz.pelne}) przejrzała kasę i dokumenty przed walnym: wyciągi, faktury, umowy z gminą. ${duza(uw)}. ${sk ? `${duza(sk.potocznie)} ${cz(sk, "uzupełnił", "uzupełniła")} braki jeszcze tego samego wieczoru.` : ""} Komisja zarekomenduje ${los.szansa(0.85) ? "udzielenie absolutorium" : "absolutorium „z uwagami”"}.`, dane: { ...x.dane, krPrz: prz.pelne } };
    },
    dalej: (x, los, dd) => { const w = dniDoWalnego(x); return w ? { kod: "walnePrzebieg", za: [w.dni, w.dni] } : null; } },
  { kod: "walnePrzebieg", kat: "wladze", ikona: "osoby", forma: STOW, krok: true, wazne: 2, nazwa: "Walne zebranie członków",
    tekst: (x, los) => {
      const p = prezes(x); const ile = los.int(x.c.szczebel === "gminny" ? 14 : 22, x.c.szczebel === "gminny" ? 38 : 70);
      const drugi = los.szansa(0.55);
      const wniosek = los.z(["o obniżenie składki dla emerytów", "o oświetlenie bocznego boiska", "o założenie drużyny dziewcząt", "o wspólny autokar dla kibiców na najdalszy wyjazd", "o tablicę pamiątkową dla zmarłego wieloletniego kierownika", "o stronę internetową z prawdziwego zdarzenia", "o kontener na sprzęt dla juniorów", "żeby „wreszcie zrobić coś z prysznicami”"]);
      return { t: `Walne zebranie członków${Number(x.dane.wybory) ? " sprawozdawczo-wyborcze" : ""}: ${drugi ? "w pierwszym terminie zabrakło kworum, więc zgodnie ze statutem obrady ruszyły w drugim terminie, pół godziny później" : "kworum od razu, sala pełna"} (${ile} członków). ${p ? `${duza(p.potocznie)} ${cz(p, "odczytał", "odczytała")}` : "Prezes odczytał"} sprawozdanie zarządu, skarbnik — finansowe, komisja rewizyjna${x.dane.krPrz ? ` (${x.dane.krPrz})` : ""} wnioskowała o absolutorium. W wolnych wnioskach — wniosek ${wniosek}. ${los.z(["Na stołach kawa, herbata i drożdżówki z bufetu.", "Zebranie skończyło się po 22:00.", "Najdłużej dyskutowano o kluczach do szatni.", "Na koniec minutą ciszy uczczono zmarłych członków klubu."])}`, dane: { ...x.dane } };
    },
    dalej: (x) => (Number(x.dane.wybory) ? { kod: "krsZmianaZarzadu", za: [7, 20] } : null) },
  { kod: "krsZmianaZarzadu", kat: "urzedy", ikona: "dokument", forma: ["stowarzyszenie"], krok: true, wazne: 1, nazwa: "Wniosek do KRS",
    tekst: (x, los) => {
      const sk = sekretarz(x);
      return `Zmiany w składzie zarządu po wyborach trzeba zgłosić do KRS — od kilku lat wyłącznie elektronicznie. ${sk ? `${duza(sk.potocznie)} ${los.z([cz(sk, "przesiedział dwa wieczory nad formularzami", "przesiedziała dwa wieczory nad formularzami"), cz(sk, "zakładał profil zaufany prezesowi przez telefon", "zakładała profil zaufany prezesowi przez telefon"), "poprosił o pomoc wnuczkę informatyczkę".replace("poprosił", cz(sk, "poprosił", "poprosiła"))])}` : "Sekretarz siedział nad formularzami dwa wieczory"}, ${los.z(["wniosek poszedł, opłata wniesiona", "sąd rejestrowy wezwał do uzupełnienia uchwały o wyborze", "pierwszy wniosek wrócił, bo zabrakło podpisu jednego z członków zarządu"])}.`;
    } },
  { kod: "skladkiCzlonkowskie", kat: "wladze", ikona: "monety", forma: STOW, cd: 120, waga: 0.8,
    tekst: (x, los) => {
      const sk = skarbnik(x); const st = los.z([10, 15, 20, 30]); const zal = los.int(6, 24);
      return `${sk ? duza(sk.potocznie) : "Skarbnik"} z zeszytem składek: ${st} zł miesięcznie, zaległości ma ${odmL(zal, "członek", "członków", "członków")}. ${los.z(["Lista zalegających wisi w bufecie — „bez nazwisk, ale każdy wie”.", "Ostatnie wezwanie przed skreśleniem z listy członków — zgodnie ze statutem.", "Część płaci „za cały rok z góry”, reszta „jak będzie wypłata”.", "Rodzice juniorów płacą sumiennie, gorzej z dawnymi zawodnikami."])}`;
    } },
  { kod: "nowiCzlonkowie", kat: "wladze", ikona: "osoby", forma: STOW, cd: 160, waga: 0.6,
    tekst: (x, los) => `Uchwała zarządu: do stowarzyszenia przyjęto ${odmL(los.int(3, 11), "nowego członka", "nowych członków", "nowych członków")} — ${los.z(["głównie rodzice juniorów", "kilku byłych zawodników, którzy wrócili do miasteczka", "w tym właściciel nowej piekarni", "dwie mamy z grupy orlików i jeden dziadek, który „chodzi na każdy mecz od 1978”"])}. Deklaracje podpisane, legitymacje ${los.z(["do odbioru u sekretarza", "drukowane w urzędzie gminy", "wypisywane ręcznie"])}.` },
  { kod: "ksiegaProtokolow", kat: "wladze", ikona: "ksiazka", forma: STOW, sz: DOL, cd: 220, waga: 0.5,
    tekst: (x, los) => { const s = sekretarz(x); return `${s ? duza(s.potocznie) : "Sekretarz"} ${cz(s, "dopisał", "dopisała")} kolejny protokół do klubowej księgi protokołów — ${los.z(["tej samej, którą zaczęto w latach dziewięćdziesiątych", "gruby zeszyt w twardej oprawie, pół kartki na zebranie", "pismo staranne, z podpisami wszystkich obecnych"])}. ${los.z(["Ostatnia strona — trzeba kupić nową księgę.", "Ktoś zauważył, że w 1997 roku też dyskutowano o prysznicach.", "Kronikarz prosi, by stare księgi trafiły do klubowego archiwum."])}`; } },
  { kod: "czlonekHonorowy", kat: "historia", ikona: "medal", forma: STOW, cd: 330, waga: 0.5, wazne: 2,
    tekst: (x, los) => { const g = gosc(x, "honorowy", x.s.sezon, { wiek: [68, 88] }); return { t: `Zarząd wystąpi do walnego o nadanie tytułu członka honorowego: ${g.pelne} — ${los.z(["wieloletni kierownik drużyny", "założyciel sekcji juniorów", "ponad 40 lat przy klubie", "zawodnik pierwszego składu sprzed pół wieku, potem prezes"])}. ${los.z(["Pamiątkowy dyplom już zamówiony.", "Wręczenie — przy okazji najbliższego meczu u siebie.", "Wzruszenie gwarantowane."])}`, osoby: [] }; } },
  { kod: "zmianaStatutu", kat: "wladze", ikona: "dokument", forma: ["stowarzyszenie"], cd: 400, waga: 0.35,
    tekst: (x, los) => { const p = prezes(x); return { t: `${p ? duza(p.potocznie) : "Prezes"} ${cz(p, "przyniósł", "przyniosła")} projekt zmian w statucie: ${los.z(["kadencja zarządu 5 lat zamiast 4", "możliwość głosowania korespondencyjnego", "nowa sekcja piłki kobiecej", "opis herbu i barw zgodny z tym, czego klub używa od lat", "zapis o działalności gospodarczej (bufet, sklepik)"])}. Zmiany przegłosuje walne, potem wpis do KRS.`, dane: { p: p?.id ?? "" } }; },
    dec: (x, dd) => ({ tytul: "Zmiany w statucie — stanowisko trenera", dom: "nic", opcje: [
      { id: "popieram", et: "Poprzeć projekt publicznie", ef: { sympatia: dd.p ? [[String(dd.p), 6]] : [], nastroj: 1 }, wynik: "Trener poparł zmiany — prezes zadowolony, część starszych członków kręci nosem, ale projekt idzie na walne." },
      { id: "uwagi", et: "Zgłosić uwagi (sekcja kobieca, młodzież)", ef: { wiz: 2, sympatia: dd.p ? [[String(dd.p), 2]] : [] }, wynik: "Uwagi trenera trafiły do projektu — zapis o sekcji dziewcząt zostaje. W mieście dobrze to przyjęto." },
      { id: "nic", et: "Nie zabierać głosu — to sprawa członków", wynik: "Trener się nie wypowiedział. Projekt idzie na walne bez zmian." },
    ] }) },
  // ═══════════ ZARZĄD I PREZES ═══════════
  { kod: "prezesKosi", kat: "nizsze", ikona: "stadion", sz: ["gminny", "regionalny"], mies: [4, 5, 6, 7, 8, 9, 10], cd: 90, waga: 1,
    tekst: (x, los) => { const p = prezes(x); if (!p) return null; return { t: `Sobota, ${los.int(6, 7)}:${los.z(["00", "30"])} rano: ${p.potocznie} ${cz(p, "kosi", "kosi")} boisko ${los.z(["sam, bo gospodarz na weselu", "swoim traktorkiem z gospodarstwa", "kosiarką pożyczoną od szwagra", "— jak co tydzień, „bo kto jak nie prezes”"])}. ${los.z(["Potem jeszcze malowanie linii z kierownikiem.", "Na koniec kawa z termosu na ławce rezerwowych.", "Sąsiedzi przywykli.", "Zawodnicy przyjeżdżający na trening udają, że nie widzą."])}`, osoby: [p.id] }; } },
  { kod: "prezesRezygnacja", kat: "wladze", ikona: "ostrzezenie", sz: AMAT, cd: 300, waga: (x) => (x.st.nastroj < 50 ? 0.9 : 0.25), wazne: 3,
    tekst: (x, los) => { const p = rola(x, "prezes"); if (!p) return null; return { t: `${duza(p.potocznie)} po zebraniu: „${los.z(["Mam dość. Firma, dom, a ja całe weekendy na boisku", "Dwadzieścia lat to dosyć. Niech młodsi się wezmą", "Nikt nie pomaga, wszyscy tylko wymagają", "Żona postawiła ultimatum: albo klub, albo urlop w tym roku"])}”. Zapowiada, że na najbliższym zebraniu złoży rezygnację.`, dane: { p: p.id }, osoby: [p.id] }; },
    dec: (x, dd) => ({ tytul: "Prezes chce odejść", dom: "nic", termin: 5, opcje: [
      { id: "przekonaj", et: "Pojechać do prezesa i przekonywać, żeby został", ef: (xx, los) => (los.szansa(0.65) ? { sympatia: [[String(dd.p), 14]], nastroj: 4, zarzad: 2 } : { sympatia: [[String(dd.p), 4]], nastroj: -2 }), wynik: (xx, los) => (los.szansa(0.65) ? "Długa rozmowa przy kawie i prezes zostaje — „ale tylko do końca kadencji”. W klubie oddech ulgi." : "Prezes podziękował za słowa, ale decyzji nie zmienił — rezygnację złoży, choć zostanie członkiem zarządu.") },
      { id: "pomoc", et: "Zaproponować podział obowiązków (kierownik, rodzice juniorów)", ef: { sympatia: [[String(dd.p), 8]], nastroj: 3, wiz: 1 }, wynik: "Rodzice juniorów przejmują zbiórki i bufet, kierownik — papiery w Extranecie. Prezes zostaje, wyraźnie odciążony." },
      { id: "nic", et: "Uszanować decyzję", ef: { nastroj: -3 }, wynik: "Trener nie wtrącał się. Prezes złożył rezygnację; do walnego klubem kieruje wiceprezes." },
    ] }) },
  { kod: "zebranieWBufecie", kat: "wladze", ikona: "osoby", sz: DOL, cd: 75, waga: 0.7,
    tekst: (x, los) => { const p = prezes(x); const sk = skarbnik(x); return `Nieformalne zebranie zarządu w bufecie po treningu: ${los.z(["kto jedzie po piłki do hurtowni", "jak podzielić dyżury przy bramie na mecz z sąsiadem", "czy stać klub na nowe siatki", "kiedy malować ławki", "jak odzyskać pieniądze za wynajem orlika"])}. ${p && sk ? `${duza(p.potocznie)} i ${sk.potocznie} ${los.z(["ustalili wszystko w kwadrans", "spierali się o 200 zł", "rozpisali to na serwetce", "przenieśli temat na „po meczu”"])}.` : ""}`; } },
  { kod: "zarzadWyjazdowy", kat: "wladze", ikona: "autobus", sz: NIE_ELITA, cd: 160, waga: 0.4,
    tekst: (x, los) => { const p = prezes(x); return `${p ? duza(p.potocznie) : "Prezes"} ${cz(p, "pojechał", "pojechała")} na ${los.z(["zjazd przedstawicieli klubów w okręgowym związku", "szkolenie dla klubów z obsługi Extranetu", "spotkanie klubów w wojewódzkim związku w sprawie terminarza", "naradę w sprawie nowej reformy rozgrywek"])}. ${los.z(["Wrócił z grubą teczką materiałów i bólem głowy.", "Najwięcej mówiło się o opłatach za sędziów.", "Kluby z regionu narzekają na to samo: ludzi do pracy brak.", "Załatwił przy okazji dwa sparingi."]).replace("Wrócił", cz(p, "Wrócił", "Wróciła")).replace("Załatwił", cz(p, "Załatwił", "Załatwiła"))}`; } },
  { kod: "walneZpn", kat: "wladze", ikona: "osoby", sz: NIE_ELITA, cd: 1300, waga: 0.25, mies: [3, 4, 5, 6],
    tekst: (x, los) => { const p = prezes(x); return `Klub wybrał delegata na zjazd ${x.c.szczebel === "centralny" ? "wojewódzkiego związku piłki nożnej" : "okręgowego / wojewódzkiego związku piłki nożnej"} — ${p ? p.potocznie : "prezes"}. ${los.z(["Na zjeździe wybór prezesa związku na nową kadencję.", "Delegaci głosują nad sprawozdaniem i absolutorium dla zarządu związku.", "W kuluarach — rozmowy o reorganizacji klas rozgrywkowych."])}`; } },
  // ═══════════ SPÓŁKA: rada nadzorcza, zgromadzenie, biegły, właściciel ═══════════
  { kod: "radaNadzorczaPosiedzenie", kat: "wladze", ikona: "teczka", forma: SPOLKA, mies: [3, 6, 9, 12], cd: 80, waga: 1.1,
    kiedy: (x) => x.u.rada,
    tekst: (x, los) => {
      const rn = rola(x, "radaNadzorcza"); const g = rn ? null : gosc(x, "przewodniczacyRN", 0, { wiek: [42, 66] });
      const kto = rn ? `${rn.potocznie} (${rn.funkcja})` : `przewodniczący ${g!.pelne}`;
      return `Posiedzenie rady nadzorczej — prowadzi ${kto}. ${los.z(["Ocena wykonania budżetu za kwartał", "Plan wynagrodzeń na kolejną rundę", "Raport z akademii i liczba wychowanków w kadrze", "Sprawozdanie zarządu z negocjacji sponsorskich", "Stan rozliczeń z miastem za stadion"])} — ${los.z(["rada przyjęła bez zastrzeżeń", "rada zażądała szczegółowego raportu na piśmie", "dyskusja trwała trzy godziny", "jeden z członków rady głosował przeciw"])}.${x.u.forma === "spolkaMiejska" ? " W radzie zasiada przedstawiciel urzędu miasta — wymóg dla spółek z udziałem gminy." : ""}`;
    } },
  { kod: "radaNadzorczaZmiany", kat: "wladze", ikona: "osoby", forma: SPOLKA, cd: 365, waga: 0.35, wazne: 2,
    kiedy: (x) => x.u.rada,
    tekst: (x, los) => { const g = gosc(x, "nowyCzlonekZarzadu", x.s.sezon, { wiek: [34, 55] }); return `Rada nadzorcza powołała do zarządu spółki nową osobę: ${g.pelne} — ${los.z(["ds. marketingu i sprzedaży", "ds. finansowych", "ds. infrastruktury", "ds. komunikacji i rozwoju akademii"])}. ${los.z(["Wcześniej w branży handlowej.", "Ma doświadczenie z innego klubu.", "W mieście znana z lokalnego biznesu.", "Pierwszy dzień — od razu spotkanie z trenerem."])} Zmiana trafi do KRS.`; } },
  { kod: "biegłyRewident", kat: "urzedy", ikona: "lupa", forma: ["sa", "spolkaMiejska", "spzoo"], sz: ["elita", "centralny", "trzecia"], mies: [2, 3, 4], cd: 300, waga: 0.8,
    tekst: (x, los) => { const sk = skarbnik(x); return `Biegły rewident bada sprawozdanie finansowe spółki. ${los.z(["Najwięcej pytań o wycenę praw do zawodników — w księgach to wartości niematerialne, amortyzowane przez długość kontraktu.", "Pyta o rezerwy na premie za awans i o zobowiązania wobec piłkarzy.", "Sprawdza umowy sponsorskie i barterowe — kto komu ile i za co.", "Wnikliwie ogląda koszty wyjazdów i hoteli."])} ${sk ? `${duza(sk.potocznie)} ${cz(sk, "nosi", "nosi")} segregatory od rana.` : ""}`; } },
  { kod: "dokapitalizowanie", kat: "wladze", ikona: "monety", forma: ["sa", "spzoo"], cd: 365, waga: (x) => (x.c.kasa < kw(x, 3000) ? 0.9 : 0.25), wazne: 3,
    kiedy: (x) => x.u.wlasciciel === "prywatny" || x.u.wlasciciel === "akcjonariusze",
    tekst: (x, los) => { const kwota = kw(x, los.int(3, 7) * 1000); return { t: `Właściciel zapowiada dokapitalizowanie spółki: ${zl(kwota)} — ${los.z(["jako podwyższenie kapitału", "jako pożyczka właścicielska do spłaty w trzy lata", "w zamian za twarde rozliczenie budżetu"])}. Chce wiedzieć, na co trener wydałby te pieniądze.`, dane: { kw: kwota } }; },
    dec: (x, dd) => ({ tytul: "Dokapitalizowanie — na co?", dom: "zarzad", opcje: [
      { id: "kadra", et: "Wzmocnienia kadry", opis: "kasa klubu w górę, oczekiwania właściciela też", ef: { kasa: Number(dd.kw), zarzad: -2 }, wynik: "Pieniądze trafiają na konto — „na wzmocnienia”. Właściciel zapowiada, że rozliczy z wyników." },
      { id: "akademia", et: "Akademia i baza treningowa", ef: { kasa: Math.round(Number(dd.kw) * 0.6), zarzad: 3, wiz: 3 }, wynik: "Właściciel docenił plan długoterminowy — wykłada nieco mniej, ale z uśmiechem. W mieście mówią o „inwestycji w dzieci”." },
      { id: "zarzad", et: "Zostawić decyzję zarządowi", wynik: "Trener nie zabrał głosu — zarząd przeznaczy pieniądze na bieżące zobowiązania." },
    ] }) },
  { kod: "zgromadzenieMiasto", kat: "gmina", ikona: "teczka", forma: ["spolkaMiejska"], mies: [5, 6], cd: 300, waga: 0.6,
    tekst: (x, los) => `Spółka miejska: ${x.u.gmina.wlodarz} — który w imieniu miasta wykonuje prawa właściciela — ${los.z(["zażądał planu naprawczego kosztów", "pyta o przychody z dnia meczowego", "chce raportu o frekwencji i karnetach", "zapowiada audyt umów z kontrahentami"])}. ${los.z(["Prezes spółki przygotowuje prezentację.", "W urzędzie mówią, że „każda złotówka z budżetu musi być uzasadniona”.", "Radni opozycyjni już składają interpelacje — w sprawie kosztów, nie wyników."])}` },
  { kod: "prokura", kat: "urzedy", ikona: "dokument", forma: ["sa", "spolkaMiejska"], sz: GORA, cd: 600, waga: 0.25,
    tekst: (x, los) => `Zarząd ustanowił prokurę dla ${los.z(["dyrektora finansowego", "dyrektorki ds. administracji", "dyrektora operacyjnego"])} — podpisywanie umów bez zwoływania całego zarządu. Wniosek o wpis do KRS poszedł elektronicznie.` },
  { kod: "akcjonariuszeKibice", kat: "wladze", ikona: "osoby", forma: ["sa"], sz: GORA, cd: 500, waga: 0.3,
    tekst: (x, los) => `Drobni akcjonariusze — w większości kibice z kilkoma akcjami w szufladzie — ${los.z(["zapowiadają pytania na walnym zgromadzeniu", "proszą o spotkanie z zarządem", "chcą wglądu w umowę z miastem o stadion", "pytają o politykę dywidendy (wszyscy wiedzą, że jej nie będzie)"])}.` },
  // ═══════════ FORMALNOŚCI I URZĘDY ═══════════
  { kod: "sprawozdanieFinansowe", nazwa: "Sprawozdanie finansowe (termin sporządzenia)", kat: "urzedy", ikona: "dokument", daty: (r) => [d(r, 3, 27)], wazne: 1,
    tekst: (x, los) => {
      const sk = skarbnik(x);
      if (x.u.spolka) return `Ostatnie dni marca: sprawozdanie finansowe spółki za ubiegły rok musi być sporządzone — bilans, rachunek zysków i strat${x.c.szczebel === "elita" ? ", przepływy pieniężne" : ""}, informacja dodatkowa. ${sk ? `${duza(sk.potocznie)} ${cz(sk, "podpisuje", "podpisuje")} ostatnie zestawienia.` : ""} Do tego CIT-8 do końca miesiąca.`;
      return `Ostatnie dni marca: ${sk ? sk.potocznie : "skarbnik"} i biuro rachunkowe kończą sprawozdanie finansowe stowarzyszenia — uproszczone, dla organizacji pozarządowych. Do tego CIT-8: dochód przeznaczony na cele statutowe, czyli zwolniony. ${los.z(["Podpisy całego zarządu zbierane po domach.", "Najwięcej szukania było za fakturą za wapno do linii.", "Biuro rachunkowe liczy „po znajomości” — taniej."])}`;
    } },
  { kod: "pit11", nazwa: "PIT-11 dla współpracowników", kat: "urzedy", ikona: "dokument", daty: (r) => [new Date(r, 1, 24)], kiedy: (x) => x.c.szczebel !== "gminny" || (x.c.dzienTyg % 2 === 0), wazne: 1,
    tekst: (x, los) => `Do końca lutego: PIT-11 dla ${x.u.spolka ? "zawodników i trenerów na umowach cywilnoprawnych" : "trenerów grup młodzieżowych i masażysty na umowach zleceniach"}. ${los.z(["Biuro rachunkowe wysyła je elektronicznie.", "Jeden z trenerów zmienił adres — znów poprawki.", "W tym roku bez niespodzianek."])}` },
  { kod: "repozytoriumKrs", nazwa: "Złożenie sprawozdania do KRS", kat: "urzedy", ikona: "dokument", daty: (r) => [d(r, 7, 10)], forma: ["stowarzyszenie", "sa", "spzoo", "spolkaMiejska"], wazne: 1,
    tekst: (x) => `Sprawozdanie finansowe zatwierdzone przez ${x.u.organWlascicielski} trafiło do repozytorium dokumentów finansowych KRS — w ustawowym terminie 15 dni od zatwierdzenia. Razem z uchwałą zatwierdzającą${x.u.spolka ? " i sprawozdaniem z działalności zarządu" : ""}.` },
  { kod: "opp15Kampania", nazwa: "Kampania 1,5% podatku", kat: "urzedy", ikona: "megafon", daty: (r) => [d(r, 2, 12)], kiedy: (x) => x.u.opp, wazne: 2,
    tekst: (x, los) => `Klub ma status organizacji pożytku publicznego, więc rusza kampania „1,5% dla naszych dzieci”: ${los.z(["plakat z numerem KRS w bufecie i na ogrodzeniu", "ulotki rozdawane rodzicom juniorów", "film z orlikami w mediach społecznościowych", "prośba spikera na każdym meczu sparingowym"])}. Pieniądze w całości na szkolenie młodzieży.` },
  { kod: "opp15Wynik", nazwa: "Przelew z 1,5% podatku", kat: "urzedy", ikona: "monety", daty: (r) => [d(r, 8, 18)], kiedy: (x) => x.u.opp, wazne: 2, ef: { wiz: 1 },
    tekst: (x, los) => `Urząd skarbowy przekazał środki z 1,5% podatku: ${zl(kw(x, los.int(8, 30) * 100))} od ${odmL(los.int(40, 260), "podatnika", "podatników", "podatników")}. ${los.z(["Starczy na dresy dla trzech roczników.", "Najwięcej przekazali rodzice i dziadkowie juniorów.", "W zeszłym roku było mniej — kampania zadziałała."])}` },
  { kod: "zusZlecenie", kat: "urzedy", ikona: "dokument", sz: NIE_ELITA, cd: 150, waga: 0.6,
    tekst: (x, los) => { const sk = skarbnik(x); const g = gosc(x, "trenerZlecenie", x.s.sezon, { wiek: [21, 30] }); return `Nowy trener ${los.z(["żaków", "orlików", "młodzików", "bramkarzy w akademii"])} — ${g.pelne} — podpisał umowę zlecenia. ${sk ? `${duza(sk.potocznie)} ${cz(sk, "zgłosił", "zgłosiła")}` : "Skarbnik zgłosił"} go do ZUS w ustawowe 7 dni. ${los.z(["Student — więc bez składek, ale z papierami.", "Ma już etat w szkole, więc tylko zdrowotna.", "Biuro rachunkowe przypomina o badaniach i szkoleniu BHP."])}`; } },
  { kod: "usPismo", kat: "urzedy", ikona: "dokument", cd: 220, waga: 0.5,
    tekst: (x, los) => { const sk = skarbnik(x); return `Pismo z urzędu skarbowego: ${x.u.spolka ? los.z(["prośba o wyjaśnienie korekty VAT od umowy sponsorskiej", "wezwanie do przedłożenia umów barterowych", "czynności sprawdzające u kontrahenta — trzeba potwierdzić fakturę"]) : los.z(["prośba o wyjaśnienie, dlaczego CIT-8 wpłynął dzień po terminie", "potwierdzenie danych do zwrotu nadpłaty", "zapytanie, czy dochód z bufetu to działalność gospodarcza, czy odpłatna statutowa"])}. ${sk ? `${duza(sk.potocznie)}: „${los.z(["Spokojnie, wszystko mamy", "Odpiszemy w terminie", "Pierwszy raz w życiu, ale damy radę"])}”.` : ""}`; } },
  { kod: "kontrolaZus", kat: "urzedy", ikona: "lupa", sz: ["centralny", "trzecia"], cd: 500, waga: 0.25, wazne: 2,
    tekst: (x, los) => `Kontrola ZUS w klubie: inspektorka sprawdza umowy z zawodnikami i trenerami — czy umowy cywilnoprawne nie są w praktyce stosunkiem pracy. ${los.z(["Po trzech dniach — bez zastrzeżeń.", "Zalecenie: uporządkować ewidencję czasu zajęć trenerów.", "Jedna umowa do ozusowania wstecz — kilkaset złotych różnicy."])}` },
  { kod: "extranetZgloszenia", kat: "urzedy", ikona: "dyskietka", mies: [7, 8, 2, 3], cd: 150, waga: 1,
    tekst: (x, los) => { const s = sekretarz(x); return `Zgłoszenia do rozgrywek w Extranecie: ${s ? s.potocznie : "kierownik"} ${los.z(["do północy wgrywał zdjęcia do kart zawodników", "uzupełnia daty ważności badań lekarskich", "potwierdza uprawnienia nowych zawodników", "walczy z formatem zdjęcia — „za duże, za małe, znowu za duże”"]).replace("wgrywał", cz(s, "wgrywał", "wgrywała"))}. ${los.z(["Dwóch zawodników czeka jeszcze na potwierdzenie z poprzedniego klubu.", "System poprosił o ponowne logowanie trzy razy.", "Wszystko zatwierdzone — można grać."])}`; } },
  { kod: "extranetOkno", kat: "urzedy", ikona: "zegar", mies: [8, 9, 2, 3], cd: 170, waga: 0.6,
    tekst: (x, los) => `Ostatni dzień okna transferowego w Extranecie. ${los.z(["Wieczorem system wyraźnie zwalnia — wszyscy w kraju zgłaszają na ostatnią chwilę.", "Klub wysłał dokumenty w południe — „nauczeni zeszłym rokiem”.", "Jeden wniosek wrócił z prośbą o skan karty zawodnika z poprzedniego klubu."])}` },
  { kod: "badaniaLekarskie", kat: "urzedy", ikona: "szpital", sz: AMAT, mies: [1, 2, 7, 8], cd: 150, waga: 1.1,
    tekst: (x, los) => { const z = zaw(x, los, undefined, false); const n = los.int(3, 9); return `Przegląd orzeczeń lekarskich: ${odmL(n, "zawodnikowi", "zawodnikom", "zawodnikom")} kończy się ważność badań. ${los.z(["Zbiorowy wyjazd do przychodni sportowej w mieście wojewódzkim — busem, o 7 rano.", "Lekarz z gminnej przychodni przyjmie ich po godzinach.", "Kierownik zapisał wszystkich na jeden dzień — „kto nie pojedzie, nie gra”."])}${z ? ` ${pz(z)} ${los.z(["znów zapomniał", "pyta, czy można online", "ma wizytę akurat w dniu meczu"])}.` : ""}`; } },
  { kod: "ubezpieczenieNnw", kat: "urzedy", ikona: "tarcza", mies: [7, 8], cd: 300, waga: 0.7,
    tekst: (x, los) => `Odnowienie polisy NNW dla zawodników i juniorów: ${los.z(["agentka ubezpieczeniowa z rynku przyniosła trzy oferty", "składka w górę o kilkanaście procent", "dopisano grupę dziewcząt", "skarbnik negocjuje rabat za wszystkie drużyny naraz"])}. ${los.z(["Rodzice pytają, czy polisa obejmuje też dojazdy.", "Podpisane na rok.", "Wysokość świadczeń — „jak zawsze, symboliczna”."])}` },
  { kod: "rodoZgody", kat: "urzedy", ikona: "dokument", cd: 260, waga: 0.5, mies: [5, 9, 10],
    tekst: (x, los) => `Przed turniejem dla dzieci: zgody rodziców na publikację wizerunku i dane osobowe. ${los.z(["Dwie rodziny się nie zgodziły — na zdjęciach będą „od tyłu”.", "Wszystko na papierowych formularzach, skanowane telefonem.", "Pani z biura przypomina: bez zgody — bez zdjęć w mediach społecznościowych."])}` },
  { kod: "zezwolenieImprezaMasowa", kat: "stadion", ikona: "tarcza", cd: 120, waga: 1, mies: [6, 7, 1, 2],
    kiedy: (x) => x.c.pojemnosc >= 1000,
    tekst: (x, los) => { const b = rola(x, "bezpieczenstwo"); return `Wniosek o zezwolenie na przeprowadzenie imprezy masowej trafił do ${x.u.gmina.wlodarzD} — co najmniej 30 dni przed meczem. W komplecie: opinie komendanta policji, straży pożarnej, pogotowia i sanepidu, plan obiektu z drogami ewakuacyjnymi, regulamin imprezy. ${b ? `${duza(b.potocznie)} ${cz(b, "pilnuje", "pilnuje")}, żeby nic nie zginęło.` : ""}`; } },
  { kod: "przegladBudowlany", kat: "stadion", ikona: "ekierka", cd: 330, waga: 0.5, mies: [4, 5, 9],
    tekst: (x, los) => { const g = rola(x, "gospodarz"); return `Roczny przegląd stanu technicznego obiektu: inspektor budowlany ogląda ${gora(x) ? "trybuny, zadaszenie i maszty oświetleniowe" : los.z(["trybunę i wiatę", "kontener-szatnię i barierki", "piłkochwyty i ogrodzenie"])}. ${los.z(["Wpis do książki obiektu bez zastrzeżeń.", "Zalecenie: wymienić skorodowane barierki do jesieni.", "Do poprawy uziemienie masztu."])}${g ? ` ${duza(g.potocznie)} ${cz(g, "oprowadzał", "oprowadzała")} z dumą.` : ""}`; } },
  { kod: "sanepidBufet", kat: "urzedy", ikona: "lupa", sz: AMAT, cd: 300, waga: 0.5,
    tekst: (x, los) => { const b = rola(x, "bufet"); return `Kontrola sanepidu w klubowym bufecie. ${b ? `${duza(b.potocznie)} ${cz(b, "pokazał", "pokazała")}` : "Pani z bufetu pokazała"} lodówkę z termometrem, zeszyt temperatur i ${los.z(["ręczniki jednorazowe", "osobną deskę do surowego mięsa", "datowniki na sałatkach"])}. ${los.z(["Wynik: bez uwag.", "Zalecenie: druga umywalka do rąk.", "Inspektorka kupiła na koniec kawałek sernika."])}`; } },
  { kod: "piwoFestyn", kat: "urzedy", ikona: "dokument", sz: DOL, mies: [5, 6, 7, 8], cd: 300, waga: 0.5,
    tekst: (x, los) => `Przed festynem klub wystąpił do ${x.u.gmina.urzad.replace(/^urząd/, "urzędu")} o jednorazowe zezwolenie na sprzedaż piwa w ogródku przy boisku. ${los.z(["Zgoda jest — z dala od boiska i placu zabaw.", "Zgoda pod warunkiem ochrony i ogrodzenia ogródka.", "Gmina odmówiła — festyn będzie „bezprocentowy”, z lemoniadą i kawą."])}` },
  { kod: "uzyczenieBoiska", kat: "gmina", ikona: "umowa", sz: DOL, mies: [11, 12], cd: 330, waga: 1, wazne: 3,
    tekst: (x, los) => { const p = prezes(x); return { t: `Umowa użyczenia gminnego boiska kończy się z końcem roku. ${duza(x.u.gmina.urzad)} proponuje nową na ${los.z(["3 lata", "5 lat", "rok"])}, ale ${los.z(["z obowiązkiem koszenia i utrzymania szatni po stronie klubu", "z udostępnianiem obiektu szkole w dni powszednie", "z opłatą za media według podliczników"])}.`, dane: { p: p?.id ?? "" } }; },
    dec: (x, dd) => ({ tytul: "Umowa użyczenia boiska", dom: "podpisz", opcje: [
      { id: "negocjuj", et: `Negocjować z ${x.u.gmina.wlodarzN}`, ef: (xx, los) => (los.szansa(0.55) ? { gmina: 4, kasa: kw(x, 600) } : { gmina: -3 }), wynik: (xx, los) => (los.szansa(0.55) ? "Udało się: gmina bierze na siebie media, klub — koszenie. Prezes chwali trenera za upór." : "Rozmowa poszła źle — urzędnicy zapamiętali „żądania klubu”. Umowa na warunkach gminy.") },
      { id: "szkola", et: "Zaproponować w zamian zajęcia dla szkoły", ef: { gmina: 5, wiz: 3, nastroj: -1 }, wynik: "Klub poprowadzi dwa razy w tygodniu zajęcia dla szkoły — gmina zachwycona, trenerzy dzieci trochę mniej." },
      { id: "podpisz", et: "Podpisać, jak jest", wynik: "Umowa podpisana na warunkach gminy. Więcej koszenia, mniej dyskusji." },
    ] }) },
  // ═══════════ SAMORZĄD: budżet, sesje, radni, fundusz sołecki ═══════════
  { kod: "budzetProjekt", kat: "gmina", ikona: "monety", sz: NIE_ELITA, mies: [11], cd: 300, waga: 1.4, wazne: 3,
    kiedy: (x) => x.u.forma !== "uks",
    tekst: (x, los) => { const spad = (x.st.mier?.gmina ?? 50) < 55 ? los.szansa(0.7) : los.szansa(0.35); return { t: `Projekt budżetu ${gminaD(x)} na przyszły rok: na wspieranie sportu ${spad ? `o ${los.int(8, 25)}% mniej niż w tym roku` : "tyle samo co w tym roku"}. ${spad ? `Kluby w ${x.u.gmina.wies ? "gminie" : "mieście"} ${los.z(["biją na alarm", "piszą wspólne pismo", "szukają radnych, którzy zgłoszą poprawkę"])}.` : "Ale nic nie jest przesądzone przed sesją."}`, dane: { spad: spad ? 1 : 0 } }; },
    dec: (x, dd) => ({ tytul: `Budżet ${gminaD(x)} — co robi klub?`, dom: "nic", termin: 6, opcje: [
      { id: "komisja", et: "Pójść z prezesem na komisję sportu rady", opis: "argumenty, liczby, dzieci w akademii", ef: { gmina: 3, wiz: 1 }, wynik: "Trener i prezes przedstawili na komisji liczby: drużyny, dzieci, wyjazdy. Radni słuchali uważnie.", dalej: { kod: "sesjaBudzetowa", za: [14, 24] } },
      { id: "rodzice", et: "Poprosić rodziców juniorów o list do radnych", ef: { gmina: 1, trybuny: 1, wiz: 2 }, wynik: "Pod listem podpisało się kilkaset osób. W urzędzie zrobiło to wrażenie — albo przynajmniej hałas.", dalej: { kod: "sesjaBudzetowa", za: [14, 24] } },
      { id: "nic", et: "Czekać na sesję", wynik: "Klub czeka na decyzję rady.", dalej: { kod: "sesjaBudzetowa", za: [14, 24] } },
    ] }) },
  { kod: "sesjaBudzetowa", nazwa: "Sesja budżetowa", kat: "gmina", ikona: "osoby", krok: true, wazne: 3,
    tekst: (x, los) => {
      const lob = x.st.pamiec.find((p) => p.kod === "zd:budzetProjekt" && p.sezon === x.s.sezon);
      const szansa = 0.3 + ((x.st.mier?.gmina ?? 50) - 50) / 100 + (lob && !lob.domyslna ? 0.25 : 0);
      const ok = los.f() < szansa;
      const r = gosc(x, "radny", 1, { wiek: [35, 64] });
      return { t: `Sesja budżetowa ${x.u.gmina.radaD}: ${ok ? `poprawka ${cz(r, "radnego", "radnej")} ${dop(r)} przeszła — pieniądze na sport ${Number(x.dane.spad) ? "wracają do poziomu z tego roku" : "nawet minimalnie w górę"}` : `${Number(x.dane.spad) ? "cięcia zostają" : "kwota bez zmian"}; ${los.z(["inwestycje drogowe ważniejsze", "radni przegłosowali budżet bez poprawek", "jedyna poprawka dotyczyła oświetlenia ulic"])}`}. ${los.z(["Prezes klubu siedział na sali do końca.", "Transmisja z sesji miała rekordową oglądalność wśród rodziców juniorów.", "Głosowanie po 21:00."])}`.replace("radnej/radnego", r.plec === "K" ? "radnej" : "radnego"), dane: { ok: ok ? 1 : 0 } };
    },
    ef: { gmina: 1 } },
  { kod: "sesjaDotacjaCelowa", kat: "gmina", ikona: "osoby", sz: ["centralny", "trzecia", "regionalny"], cd: 360, waga: 0.5, mies: [2, 3, 4, 5, 9, 10],
    tekst: (x, los) => ({ t: `Na najbliższej sesji ${x.u.gmina.radaD} — projekt uchwały o dodatkowej dotacji celowej dla klubu na ${los.z(["remont szatni", "nowe oświetlenie", "wyjazdy drużyn młodzieżowych", "modernizację trybuny"])}. Wcześniej komisja sportu i komisja budżetu.`, dane: { cel: los.z(["remont szatni", "oświetlenie", "wyjazdy młodzieży"]) } }),
    dalej: { kod: "sesjaDotacjaGlosowanie", za: [10, 18] } },
  { kod: "sesjaDotacjaGlosowanie", nazwa: "Sesja rady — dotacja dla klubu", kat: "gmina", ikona: "osoby", krok: true, wazne: 3,
    tekst: (x, los) => { const ok = los.f() < 0.45 + ((x.st.mier?.gmina ?? 50) - 50) / 80; return `Głosowanie na sesji ${x.u.gmina.radaD}: uchwała o dotacji dla klubu ${ok ? `przyjęta (${los.int(11, 19)} za, ${los.int(0, 4)} przeciw)` : `odesłana do komisji — „brak zabezpieczenia w budżecie”`}. ${ok ? "Pieniądze przyjdą po podpisaniu umowy — klub rozliczy je jak każdą dotację." : "Temat wróci jesienią."}`; },
    ef: { gmina: 1 } },
  { kod: "radnyInterpelacja", kat: "gmina", ikona: "dymek", cd: 220, waga: 0.6,
    kiedy: (x) => x.u.wlasciciel === "miasto" || x.u.forma !== "sa",
    tekst: (x, los) => { const r = gosc(x, "radny", 2, { wiek: [30, 66] }); return `${cz(r, "Radny", "Radna")} ${r.pelne} ${cz(r, "złożył", "złożyła")} interpelację: ${los.z(["ile kosztuje gminę utrzymanie stadionu", "dlaczego boisko jest zamknięte dla mieszkańców w weekendy", "kto płaci za prąd na treningach wieczornych", "czy dotacja dla klubu jest rozliczona"])}. ${los.z(["Urząd odpowie w ciągu 14 dni.", "W klubie nikt się nie przejmuje — „co roku to samo”.", "Prezes przygotowuje zestawienie z fakturami."])}`; } },
  { kod: "wlodarzNaMeczu", kat: "gmina", ikona: "osoba", sz: AMAT, cd: 120, waga: 0.8, ef: { gmina: 1 },
    kiedy: (x) => !x.c.okres,
    tekst: (x, los) => { const g = gosc(x, "wlodarz", 0, { wiek: [40, 66] }); return `${duza(x.u.gmina.wlodarz)} ${g.pelne} ${los.z(["zapowiedział się na niedzielny mecz", "obiecał przyjść z rodziną", "przyjedzie wręczyć puchar w turnieju juniorów"]).replace("zapowiedział", cz(g, "zapowiedział", "zapowiedziała")).replace("obiecał", cz(g, "obiecał", "obiecała"))}. ${los.z(["Prezes każe wyczyścić ławkę „dla gości”.", "Kierownik szuka kawy w termosie.", "Spiker ćwiczy powitanie."])}`; } },
  { kod: "spotkanieWlodarz", kat: "gmina", ikona: "dymek", sz: ["trzecia", "regionalny", "gminny"], cd: 300, waga: 0.6, wazne: 3,
    tekst: (x, los) => { const g = gosc(x, "wlodarz", 0, { wiek: [40, 66] }); return { t: `${duza(x.u.gmina.wlodarz)} ${g.pelne} zaprasza trenera do urzędu na rozmowę „o planach klubu”. W kuluarach mówi się, że chodzi o ${los.z(["awans przed jubileuszem miasta", "stadion — remont albo nowe boisko", "wyniki drużyny i pieniądze z gminy"])}.`, dane: { g: g.pelne } }; },
    dec: (x, dd) => ({ tytul: `Rozmowa u ${x.u.gmina.wlodarzD}`, dom: "realnie", opcje: [
      { id: "awans", et: "Obiecać walkę o awans", ef: { gmina: 4, zarzad: 2 }, wynik: "Włodarz uścisnął dłoń: „Trzymam za słowo”. W mieście już wiedzą, czego oczekiwać — rozliczenie przyjdzie w czerwcu." },
      { id: "boisko", et: "Poprosić o inwestycję w boisko", ef: (xx, los) => (los.szansa(0.4) ? { gmina: 2, wiz: 2 } : { gmina: -1 }), wynik: (xx, los) => (los.szansa(0.4) ? "Włodarz obiecał wpisać modernizację boiska do wieloletniego planu inwestycyjnego." : "„Na razie drogi i szkoła” — usłyszał trener. Ale temat został zapisany.") },
      { id: "realnie", et: "Mówić realnie: stabilizacja i młodzież", ef: { gmina: 1 }, wynik: "Rozmowa spokojna, bez obietnic. Włodarz ceni szczerość — tak twierdzi." },
    ] }) },
  { kod: "funduszSolecki", kat: "gmina", ikona: "osoby", sz: DOL, mies: [8, 9], cd: 300, waga: 1.2, wazne: 3,
    kiedy: (x) => wies(x),
    tekst: (x, los) => { const sol = gosc(x, "soltys", 0, { wiek: [40, 70] }); return { t: `Zebranie wiejskie w sprawie funduszu sołeckiego na przyszły rok — ${cz(sol, "sołtys", "sołtyska")} ${sol.pelne} pyta, czy klub ma pomysł. Wniosek trzeba uchwalić do końca września. Do wyboru: ${los.z(["piłkochwyty", "ławki i wiata dla kibiców", "nowe bramki", "kosiarka"])} albo wspólny cel z kołem gospodyń.`, dane: { sol: sol.pelne } }; },
    dec: (x, dd) => ({ tytul: "Fundusz sołecki — wniosek klubu", dom: "nie", opcje: [
      { id: "wniosek", et: "Pójść na zebranie i zgłosić wniosek klubu", ef: (xx, los) => (los.szansa(0.6) ? { gmina: 3, nastroj: 2 } : { gmina: 1 }), wynik: (xx, los) => (los.szansa(0.6) ? "Zebranie wiejskie przegłosowało wniosek klubu — rzecz kupi gmina w przyszłym roku z funduszu sołeckiego." : "Wygrał wniosek o chodnik przy świetlicy. Klub dostał obietnicę „za rok”."), dalej: { kod: "funduszSoleckiRealizacja", za: [150, 230], szansa: 0.6 } },
      { id: "wspolny", et: "Wspólny wniosek z kołem gospodyń (wiata do imprez)", ef: { gmina: 2, wiz: 2 }, wynik: "Wiata przy boisku posłuży i na festyny, i kibicom. Koło gospodyń obiecuje ciasta na każdy mecz.", dalej: { kod: "funduszSoleckiRealizacja", za: [150, 230] } },
      { id: "nie", et: "Nie angażować się", wynik: "Klub nie zgłosił wniosku. Sołectwo wybrało remont przystanku." },
    ] }) },
  { kod: "funduszSoleckiRealizacja", nazwa: "Zakup z funduszu sołeckiego", kat: "gmina", ikona: "zebatka", krok: true, wazne: 2, ef: { nastroj: 3, gmina: 2 },
    tekst: (x, los) => `Z funduszu sołeckiego gmina kupiła dla boiska ${los.z(["nowe piłkochwyty", "wiatę z ławkami", "aluminiowe bramki z siatkami", "kosiarkę samojezdną"])}. Montaż — ${los.z(["sami członkowie klubu w sobotę", "firma z gminy", "strażacy z OSP pomogli przy słupach"])}. ${dd(x)}`.trim() },
  { kod: "dzienSoltysa", nazwa: "Dzień Sołtysa", kat: "gmina", ikona: "serce", daty: (r) => [d(r, 3, 11)], kiedy: (x) => wies(x) && x.c.szczebel === "gminny", wazne: 1, ef: { gmina: 1 },
    tekst: (x) => { const sol = gosc(x, "soltys", 0, { wiek: [40, 70] }); return `Dzień Sołtysa: prezes z kwiatami i klubowym szalikiem u ${cz(sol, "sołtysa", "sołtyski")} ${dop(sol)} — „za pomoc przy boisku przez cały rok”.`; } },
  { kod: "stypendiaSportowe", kat: "gmina", ikona: "medal", sz: NIE_ELITA, mies: [1, 2], cd: 300, waga: 0.8, ef: { wiz: 1 },
    tekst: (x, los) => { const g = gosc(x, "stypendysta", x.s.sezon, { wiek: [14, 18] }); return `${duza(x.u.gmina.wlodarz)} przyznał stypendia sportowe — wśród stypendystów ${g.pelne} z ${los.z(["drużyny trampkarzy", "juniorów młodszych", "drużyny juniorów"])} klubu. ${los.z(["Kilkaset złotych miesięcznie przez pół roku.", "Wręczenie podczas sesji rady.", "Rodzice wzruszeni, trener juniorów dumny."])}`; } },
  { kod: "nagrodaWlodarza", kat: "gmina", ikona: "puchar", mies: [12, 1], cd: 300, waga: 0.5, ef: { wiz: 2 },
    kiedy: (x) => x.c.seria >= 0,
    tekst: (x, los) => `Gala sportu ${gminaD(x)}: ${los.z(["klub wyróżniony za pracę z młodzieżą", "trener seniorów z nagrodą za wyniki", "kapitan drużyny wśród najpopularniejszych sportowców roku", "wolontariuszka klubu z dyplomem za społeczną pracę"])}. ${los.z(["Statuetka trafi do gabloty.", "Zdjęcie z gali na pierwszej stronie lokalnej gazety.", "Kolacja dla nagrodzonych — w szkolnej stołówce."])}` },
  { kod: "programInfrastruktura", kat: "gmina", ikona: "stadion", sz: ["trzecia", "regionalny", "gminny"], cd: 500, waga: 0.5, wazne: 2,
    tekst: (x, los) => `Gmina złożyła wniosek o dofinansowanie z rządowego programu rozwoju infrastruktury sportowej: ${los.z(["modernizacja płyty boiska z drenażem", "zaplecze szatniowe w miejsce kontenera", "oświetlenie boiska", "sztuczne boisko treningowe"])}. Wkład własny ${gminaD(x)} — połowa kosztów.`,
    dalej: { kod: "programInfraWynik", za: [60, 120] } },
  { kod: "programInfraWynik", nazwa: "Wynik naboru na infrastrukturę", kat: "gmina", ikona: "stadion", krok: true, wazne: 3,
    tekst: (x, los) => { const ok = los.szansa(0.45); return { t: ok ? `Jest dofinansowanie z programu infrastruktury sportowej! ${duza(x.u.gmina.wlodarz)} zapowiada przetarg jeszcze w tym roku, prace — w przerwie między rundami.` : "Lista rankingowa programu infrastruktury: wniosek gminy pod kreską. Urząd zapowiada, że spróbuje za rok.", dane: { ok: ok ? 1 : 0 } }; },
    dalej: (x, los, dd) => (Number(dd.ok) ? { kod: "programInfraBudowa", za: [80, 160] } : null) },
  { kod: "programInfraBudowa", nazwa: "Start budowy (program infrastruktury)", kat: "gmina", ikona: "zebatka", krok: true, wazne: 3, ef: { nastroj: 4, gmina: 3, wiz: 2 },
    tekst: (x, los) => { const f = firmaBudowlana(x); return `Ruszyła budowa sfinansowana z programu infrastruktury: wykonawca — ${f.nazwa}. ${los.z(["Koparki na bocznym boisku, treningi na orliku.", "Kontener-szatnia odjeżdża na złom — wszyscy machają.", "Plac budowy ogrodzony, prezes codziennie robi zdjęcia postępów."])}`; } },
  { kod: "korektaDotacji", kat: "gmina", ikona: "dokument", sz: AMAT, cd: 300, waga: 0.4, ef: { gmina: -1 },
    tekst: (x, los) => `Kontrola rozliczenia dotacji w urzędzie: ${los.z(["faktura za kiełbaski na turniej uznana za koszt niekwalifikowany", "zakup kurtki dla kierownika poza kosztorysem", "brak listy obecności z jednego miesiąca"])} — klub musi zwrócić ${zl(kw(x, los.int(1, 4) * 100))} z odsetkami. ${los.z(["Skarbnik obiecuje, że „to ostatni raz”.", "Prezes płaci z własnej kieszeni, żeby było szybciej.", "W klubie wszyscy uczą się na pamięć słowa „kwalifikowalny”."])}` },
  { kod: "radaSportu", kat: "gmina", ikona: "osoby", cd: 300, waga: 0.4,
    kiedy: (x) => x.u.gmina.tys >= 30,
    tekst: (x, los) => `Posiedzenie miejskiej rady sportu: ${los.z(["podział godzin na hali miejskiej", "harmonogram korzystania z orlików", "kryteria stypendiów sportowych", "plan imprez sportowych na rok"])}. Klub reprezentuje ${pot(prezes(x), "prezes")}${los.szansa(0.3) ? " — i jak zawsze walczy o więcej godzin dla juniorów" : ""}.` },
  { kod: "pismoDoUrzedu", kat: "gmina", ikona: "dokument", sz: DOL, cd: 120, waga: 0.7,
    tekst: (x, los) => { const s = sekretarz(x); return `${s ? duza(s.potocznie) : "Sekretarz"} ${cz(s, "zaniósł", "zaniosła")} do ${x.u.gmina.urzad.replace(/^urząd/, "urzędu")} pismo w sprawie ${los.z(["naprawy oświetlenia przy parkingu", "wywozu śmieci po meczach", "zgody na baner sponsora na ogrodzeniu", "dodatkowej godziny na sali gimnastycznej zimą", "znaku „uwaga, dzieci” przy drodze do boiska"])}. ${los.z(["Pani na dzienniku podawczym zna już klub po nazwie.", "Odpowiedź — „w ustawowym terminie”.", "Kopia do wiadomości radnego z okręgu."])}`; } },
  { kod: "krsAdres", kat: "urzedy", ikona: "dokument", cd: 700, waga: 0.2,
    tekst: (x) => `Przegląd wpisu w KRS wykazał, że ${x.u.spolka ? "w rejestrze wciąż widnieje stary adres siedziby spółki" : "w rejestrze stowarzyszeń figuruje członek zarządu, który zrezygnował dwa lata temu"}. Wniosek o aktualizację — elektronicznie, z opłatą.` },
];

// pomocnik: zakończenie tekstu funduszu (miejsce na echo pamięci)
function dd(x: XZ): string { return x.st.pamiec.some((p) => p.kod === "zd:funduszSolecki" && p.opcja === "wspolny") ? "Koło gospodyń przyniosło ciasto na otwarcie." : ""; }
