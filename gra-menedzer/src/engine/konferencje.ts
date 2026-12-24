// Konferencje prasowe — PRZEDMECZOWE i POMECZOWE, po 3–4 pytania zależne od sytuacji.
// Odpowiedzi wpływają na: morale całej szatni, morale konkretnego zawodnika, zaufanie zarządu i kibiców,
// motywację przed najbliższym meczem (±) oraz nagłówki prasy.
// Treść pytań, dziennikarze (fikcyjne redakcje), nagłówki i dopytania: generatorRozmow/konferencja.ts.
import { jestDerby } from "./derby";
import { odm, szansa, tasuj, wybierz } from "./losuj";
import { ostatnioPytane, pierwszyWariant, pytanieWyniku, ubierzKonferencje, watkiDodatkowe, type Dziennikarz, type PytanieKonfG } from "./generatorRozmow/konferencja";
import { tabelaLigi } from "./swiat";
import { tekstRozmowy } from "./generatorRozmow/rejestr"; // łatka 2.0.1: strażnik unikalności konferencji
import { losZ } from "./generatorRozmow/los";
import { popraw } from "./generatorRozmow/gramatyka";
import type { StanGry, Wynik } from "./types";
import { jezykZawodnika, NAZWA_JEZYKA, polski, tlumaczDla } from "./jezyki";

export interface OpcjaKonf { tekst: string; morale: number; zarzad: number; kibice?: number; motywacja?: number; zawodnik?: { id: string; morale: number }; odzew: string; naglowek?: string; unik?: boolean; dopytanie?: PytanieKonf }
export interface PytanieKonf { kontekst: string; pytanie: string; opcje: OpcjaKonf[]; dziennikarz?: Dziennikarz; dopytanieNr?: number; scena?: string; wspomnienie?: string }

/** Pakiet konferencji po „ubraniu” przez generator: redakcja = redakcja pierwszego pytającego (tylko fikcyjne tytuły). */
function pakiet(s: StanGry, typ: "przed" | "po", pyt: PytanieKonf[], d: { rywalId?: string } = {}): { media: string; pytania: PytanieKonf[] } {
  // łatka 2.0.1: konferencję w całości składa generator rozmów (scena, dziennikarze, pytania z faktami, parafrazy odpowiedzi,
  // zamknięcie) z ziarna zapisu; strażnik unikalności odrzuca pełny tekst, który już padł, i losuje kolejny wariant
  let pytania = pyt;
  const ziarno = `konf|${typ}|${s.mojKlub}|${s.sezon}|${(s as { licznikDni?: number }).licznikDni ?? 0}|${s.kolejka}|${d.rywalId ?? ""}`;
  const pelny = (x: PytanieKonf[]) => x.map((p) => [p.scena ?? "", p.pytanie, ...p.opcje.map((o) => `${o.tekst} ${o.odzew ?? ""}`)].join(" ")).join("\n");
  try {
    const w = tekstRozmowy(s, "konferencja", ziarno, (proba) => { pytania = ubierzKonferencje(s, typ, pyt as PytanieKonfG[], d, losZ(`${ziarno}|${proba}`)) as PytanieKonf[]; return pelny(pytania); }, { max: 10 });
    if (w.rama && pytania.length) pytania = [{ ...pytania[0], scena: popraw(`${w.tekst.slice(0, w.tekst.length - pelny(pytania).length).trim()} ${pytania[0].scena ?? ""}`) }, ...pytania.slice(1)];
  } catch (e) { console.warn("Generator konferencji — pomijam", e); pytania = pyt.map((p) => ({ ...p, opcje: p.opcje.map((o) => ({ ...o, tekst: pierwszyWariant(o.tekst) })) })); } // warianty „[a|b]” — pierwszy
  return { media: pytania[0]?.dziennikarz?.redakcja ?? "prasa", pytania };
}

/** Konferencja PRZED meczem gracza (nie zawsze — częściej przed derbami, hitami i w kryzysie). */
export function konferencjaPrzed(s: StanGry, rywalId: string, puchar: boolean): { media: string; pytania: PytanieKonf[] } | null {
  const moj = s.kluby[s.mojKlub], ryw = s.kluby[rywalId];
  if (!moj || !ryw) return null;
  const derby = jestDerby(s, s.mojKlub, rywalId);
  const tab = tabelaLigi(s, s.ligi[moj.poziom - 1]);
  const mPoz = tab.findIndex((w) => w.klubId === s.mojKlub) + 1, rPoz = tab.findIndex((w) => w.klubId === rywalId) + 1;
  const n = tab.length;
  const seria = moj.seria ?? 0;
  const waga = derby || puchar || (rPoz > 0 && rPoz <= 3) || Math.abs(seria) >= 3 || mPoz >= n - 2;
  if (!waga && !szansa(0.25)) return null;
  const pyt: PytanieKonf[] = [];
  const R = ryw.nazwa;
  if (derby) pyt.push({ kontekst: "Przed derbami", pytanie: `${derby}! ${moj.miasto === ryw.miasto ? "Całe miasto żyje tym meczem" : /^Kosa/.test(derby) ? "Kibice obu klubów żyją tym meczem od tygodni" : "Cały region żyje tym meczem"}. Co powiesz kibicom?`, opcje: [
    { tekst: "[To najważniejszy mecz sezonu — zostawimy na boisku serce.|Dla nas to najważniejszy mecz sezonu — zostawimy na boisku serce.|Takich meczów się nie odpuszcza. Zostawimy na boisku wszystko.]", morale: 3, zarzad: 1, kibice: 4, motywacja: 0.02, odzew: "Kibice wniebowzięci, szatnia nakręcona." },
    { tekst: "[Traktujemy to jak każdy inny mecz.|Dla nas to mecz jak każdy inny.|Podchodzimy do niego tak samo jak do każdego spotkania.]", morale: 0, zarzad: 1, kibice: -2, motywacja: 0, odzew: "Chłodny przekaz — trybuny liczyły na więcej emocji." },
    { tekst: `${R}? Pokażemy im, kto rządzi w regionie.`, morale: 4, zarzad: -1, kibice: 3, motywacja: 0.03, odzew: "Prowokacja! Rywal przyklei to w szatni — będzie gorąco." } ] });
  if (rPoz > 0 && mPoz > 0 && rPoz < mPoz - 3) pyt.push({ kontekst: "Przed meczem z faworytem", pytanie: `${R} jest wyżej w tabeli (${rPoz}. miejsce). Macie szanse?`, opcje: [
    { tekst: "[Nie boimy się nikogo — gramy o zwycięstwo.|Nikogo się nie boimy — jedziemy po zwycięstwo.|Wychodzimy po trzy punkty, bez względu na rywala.]", morale: 3, zarzad: 1, motywacja: 0.02, odzew: "Odważnie — zespół wyjdzie bez kompleksów." },
    { tekst: "[Oni są faworytem, my nie mamy nic do stracenia.|Faworytem są oni. My możemy tylko zyskać.|Presja jest po ich stronie — my nie mamy nic do stracenia.]", morale: 2, zarzad: 0, motywacja: 0.01, odzew: "Presja zdjęta z drużyny." },
    { tekst: "[Remis będzie dobrym wynikiem.|Punkt z takim rywalem będzie dobrym wynikiem.|Remis przyjmiemy z szacunkiem.]", morale: -1, zarzad: -1, motywacja: -0.01, odzew: "Defensywne nastawienie — część kibiców kręci nosem." } ] });
  else if (rPoz > mPoz + 3 && mPoz > 0) pyt.push({ kontekst: "Przed meczem z outsiderem", pytanie: `Jesteście faworytem z ${R}. Trzy punkty to obowiązek?`, opcje: [
    { tekst: "[Szanujemy rywala — każdy mecz trzeba wygrać na boisku.|Szanujemy przeciwnika. Punkty zdobywa się na boisku, nie w tabeli.|Żaden mecz nie wygrywa się sam — rywala trzeba szanować.]", morale: 2, zarzad: 2, motywacja: 0.01, odzew: "Pokora — zespół nie zlekceważy rywala." },
    { tekst: "[Tak, każdy wynik poza zwycięstwem to porażka.|Tak. Każdy wynik inny niż wygrana będzie porażką.|Mówię wprost: interesuje nas tylko zwycięstwo.]", morale: 0, zarzad: 3, motywacja: 0, odzew: "Wysoko zawieszona poprzeczka — zarząd zadowolony, presja rośnie." },
    { tekst: "[Wygramy pewnie, bez dwóch zdań.|Wygramy i to pewnie, bez dwóch zdań.|Nie widzę innego scenariusza niż pewna wygrana.]", morale: 1, zarzad: 0, motywacja: -0.02, odzew: "Pewność siebie graniczy z lekceważeniem — uwaga na wpadkę." } ] });
  if (seria >= 3) pyt.push({ kontekst: "Seria zwycięstw", pytanie: `${odm(seria, "wygrana", "wygrane", "wygranych")} z rzędu. Co jest receptą na taką formę?`, opcje: [
    { tekst: "[Ciężka praca całej drużyny.|Ciężka praca całego zespołu, nic więcej.|Recepta jest prosta: praca całej drużyny na każdym treningu.]", morale: 3, zarzad: 1, odzew: "Szatnia doceniona." },
    { tekst: "[Nie liczę zwycięstw — liczy się następny mecz.|Nie liczę wygranych. Liczy się najbliższy mecz.|Serie mnie nie interesują — myślimy tylko o następnym spotkaniu.]", morale: 1, zarzad: 2, motywacja: 0.01, odzew: "Koncentracja utrzymana." },
    { tekst: "[Mamy najlepszy skład w lidze.|Mamy najlepszą kadrę w tej lidze.|Po prostu mamy najmocniejszy skład w lidze.]", morale: 2, zarzad: 0, kibice: 2, motywacja: -0.01, odzew: "Buta — rywale się zmobilizują." } ] });
  if (seria <= -3) pyt.push({ kontekst: "Kryzys", pytanie: `${odm(-seria, "porażka", "porażki", "porażek")} z rzędu. Czujesz, że tracisz szatnię?`, opcje: [
    { tekst: "[Szatnia jest ze mną. Przełamiemy się razem.|Szatnia stoi za mną. Wyjdziemy z tego razem.|Drużyna jest ze mną. Przełamanie przyjdzie — razem.]", morale: 3, zarzad: 1, motywacja: 0.02, odzew: "Wotum zaufania podbudowało zespół." },
    { tekst: "[Każdy musi spojrzeć w lustro, ja też.|Każdy z nas musi spojrzeć w lustro — ja pierwszy.|Wszyscy musimy uderzyć się w pierś, zaczynając ode mnie.]", morale: 0, zarzad: 2, odzew: "Uczciwe słowa — zarząd docenił." },
    { tekst: "[Niektórzy zawodnicy grają poniżej poziomu.|Część zawodników gra poniżej swojego poziomu.|Niektórzy grają dziś poniżej swoich możliwości.]", morale: -4, zarzad: 1, motywacja: -0.01, odzew: "Szukanie winnych zmroziło szatnię." } ] });
  if (mPoz >= n - 2 && mPoz > 0) pyt.push({ kontekst: "Walka o utrzymanie", pytanie: "Jesteście w strefie spadkowej. Ten mecz to finał?", opcje: [
    { tekst: "[Każdy mecz to teraz finał — gramy o życie.|Od teraz każdy mecz jest finałem — gramy o życie.|Każde spotkanie to dla nas finał. Gramy o przetrwanie.]", morale: 2, zarzad: 2, kibice: 2, motywacja: 0.02, odzew: "Mobilizacja na maksa." },
    { tekst: "[Bez paniki — zostało dużo meczów.|Spokojnie, bez paniki — przed nami jeszcze sporo meczów.|Do końca jest daleko. Paniki nie będzie.]", morale: 2, zarzad: 0, odzew: "Spokój udzielił się drużynie." },
    { tekst: "[Jeśli przegramy, sezon jest stracony.|Porażka oznacza stracony sezon.|Jeśli przegramy, ten sezon będzie stracony.]", morale: -3, zarzad: -1, odzew: "Presja sparaliżowała część zawodników." } ] });
  if (puchar) pyt.push({ kontekst: "Przed meczem pucharowym", pytanie: "Puchar Polski — dacie szansę rezerwowym czy gracie najmocniejszym składem?", opcje: [
    { tekst: "[Najmocniejszy skład — chcemy zajść daleko.|Gramy najmocniejszym składem — chcemy zajść jak najdalej.|Wystawię najsilniejszą jedenastkę. Celujemy wysoko w pucharze.]", morale: 2, zarzad: 2, kibice: 2, motywacja: 0.01, odzew: "Ambicje pucharowe zauważone." },
    { tekst: "[Rotacja — liga jest priorytetem.|Będzie rotacja — priorytetem jest liga.|Dam pograć innym. Liga ma pierwszeństwo.]", morale: 1, zarzad: 1, kibice: -1, odzew: "Rezerwowi zadowoleni, kibice mniej." } ] });
  const kontuzjowani = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja > 0).sort((a, b) => b.umiej - a.umiej);
  if (kontuzjowani[0]) { const z = kontuzjowani[0]; pyt.push({ kontekst: "Kontuzje", pytanie: `Brakuje ${z.imie} ${z.nazwisko}. Jak sobie poradzicie?`, opcje: [
    { tekst: "[Mamy szeroką kadrę — ktoś wykorzysta szansę.|Kadra jest szeroka — ktoś dostanie szansę i ją wykorzysta.|Mamy kim zastąpić. To szansa dla innych.]", morale: 2, zarzad: 1, odzew: "Rezerwowi poczuli zaufanie." },
    { tekst: "[To ogromna strata, nie da się go zastąpić.|To ogromna strata. Takiego zawodnika nie da się zastąpić.|Bez niego będzie bardzo trudno — jest nie do zastąpienia.]", morale: -1, zarzad: 0, zawodnik: { id: z.id, morale: 4 }, odzew: `${z.nazwisko} docenił słowa, reszta mniej.` } ] }); }
  // cudzoziemiec bez polskiego w kadrze
  const obcy = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && polski(z) < 40 && s.taktyka.sklad.includes(z.id));
  if (obcy && szansa(0.5)) pyt.push({ kontekst: "Język w szatni", pytanie: `${obcy.imie} ${obcy.nazwisko} wciąż nie mówi po polsku (${NAZWA_JEZYKA[jezykZawodnika(obcy)]}). Jak się z nim dogadujecie?`, opcje: [
    { tekst: tlumaczDla(s, jezykZawodnika(obcy)) ? "Mamy tłumacza, a on ciężko pracuje nad polskim." : "Uczy się — zapisaliśmy go na kurs, reszta pomaga.", morale: 1, zarzad: 1, zawodnik: { id: obcy.id, morale: 4 }, odzew: `${obcy.nazwisko} docenił wsparcie.` },
    { tekst: "[Piłka nożna ma jeden język — boisko.|Na boisku wszyscy mówią jednym językiem — piłką.|Piłka ma swój język. Na boisku rozumiemy się bez słów.]", morale: 2, zarzad: 0, odzew: "Zgrabna odpowiedź, media kupiły." },
    { tekst: "[Musi się szybciej uczyć, inaczej będzie problem.|Musi szybciej łapać język, inaczej będzie kłopot.|Nauka musi przyspieszyć — bez tego będzie problem.]", morale: -1, zarzad: 1, zawodnik: { id: obcy.id, morale: -5 }, odzew: `Presja na ${obcy.nazwisko} — w szatni cisza.` } ] });
  // trener rywala z zagranicy
  const rk = s.kluby[rywalId];
  if (rk?.trenerKraj && szansa(0.4)) pyt.push({ kontekst: "Trener rywala", pytanie: `Trener drużyny ${R}, ${rk.trenerImie} ${rk.trenerNazwisko} (${rk.trenerKraj}), mówi, że polska liga jest „fizyczna i chaotyczna”. Co na to?`, opcje: [
    { tekst: "[Zapraszam na boisko — sprawdzimy, kto jest chaotyczny.|Zapraszam na boisko. Tam zobaczymy, kto gra chaotycznie.|Odpowiemy na murawie — tam wyjdzie, kto jest chaotyczny.]", morale: 2, zarzad: 0, kibice: 2, motywacja: 0.02, odzew: "Wojna słowna! Nagłówki gotowe." },
    { tekst: "[Każdy ma prawo do opinii. My robimy swoje.|Każdy może mieć swoje zdanie. My robimy swoje.|Opinie to jego prawo. Nas interesuje nasza praca.]", morale: 1, zarzad: 1, odzew: "Spokój i klasa." } ] });
  // Ogólne — zawsze coś na koniec
  pyt.push(wybierz([
    { kontekst: "Cel sezonu", pytanie: `Cel zarządu na sezon: „${s.cel}”. Realne?`, opcje: [
      { tekst: "[Zrobimy to — i więcej.|Zrealizujemy ten cel — a nawet więcej.|Zrobimy to. I stać nas na więcej.]", morale: 2, zarzad: 3, odzew: "Ambitna deklaracja zapisana przez zarząd." },
      { tekst: "[Krok po kroku, nie składam obietnic.|Idziemy krok po kroku. Obietnic nie składam.|Bez obietnic — pracujemy mecz po meczu.]", morale: 1, zarzad: 0, odzew: "Ostrożnie." } ] },
    { kontekst: "Kibice", pytanie: "Kibice apelują o więcej ofensywnej gry. Słyszysz ich?", opcje: [
      { tekst: "[Słyszę — dziś zagramy odważnie.|Słyszę kibiców. Dziś zagramy odważnie.|Rozumiem ich. Dziś zobaczą odważną grę.]", morale: 1, zarzad: 0, kibice: 3, motywacja: 0.01, odzew: "Trybuny zachwycone zapowiedzią." },
      { tekst: "[Najważniejszy jest wynik, nie styl.|Liczy się wynik, styl jest na drugim miejscu.|Najpierw punkty, potem styl.]", morale: 0, zarzad: 2, kibice: -2, odzew: "Pragmatyzm nie porwał kibiców." } ] },
    { kontekst: "Rywal", pytanie: `Trener drużyny ${R} mówi, że jesteście w ich zasięgu. Komentarz?`, opcje: [
      { tekst: "[Szanujemy rywala, odpowiemy na boisku.|Szanujemy przeciwnika. Odpowiedź damy na boisku.|Z szacunkiem dla rywala — odpowiemy grą.]", morale: 1, zarzad: 1, motywacja: 0.01, odzew: "Klasa." },
      { tekst: "[Niech mówią — my gramy swoje.|Niech mówią. My robimy swoje.|Słowa to słowa — my gramy swoje.]", morale: 2, zarzad: 0, motywacja: 0.01, odzew: "Pewność siebie udzieliła się szatni." },
      { tekst: "[Zobaczymy, czy będzie taki pewny po meczu.|Ciekawe, czy po meczu będzie równie pewny siebie.|Zobaczymy, co powie po ostatnim gwizdku.]", morale: 2, zarzad: -1, kibice: 2, motywacja: 0.02, odzew: "Wojna słowna! Media mają nagłówek." } ] },
  ] as PytanieKonf[]));
  return pakiet(s, "przed", mieszajWatki(s, tasuj(pyt), watki(s, "przed", { rywalId }), moj.poziom), { rywalId });
}

/** Pytania POMECZOWE: wynik (z puli szablonów) + sędzia + zawodnik meczu / najsłabszy + kibice. */
export function konferencjaPo(s: StanGry, w: Wynik, moje: number, ich: number, pytanieWynikuSzablon: PytanieKonf): { media: string; pytania: PytanieKonf[] } {
  let wynikP = pytanieWynikuSzablon;
  if (szansa(0.55)) { try { const rywalId = w.dom === s.mojKlub ? w.gosc : w.dom; const g = pytanieWyniku(s, moje, ich, !!jestDerby(s, w.dom, w.gosc), rywalId); if (g && g.opcje.length >= 2) wynikP = g as PytanieKonf; } catch { /* zostaje szablon */ } }
  const pyt: PytanieKonf[] = [wynikP];
  const ryw = s.kluby[w.dom === s.mojKlub ? w.gosc : w.dom];
  const czerwMoje = (w.zdarzenia ?? []).filter((e) => e.typ === "czerwona" && e.klubId === s.mojKlub).length;
  const czerwIch = (w.zdarzenia ?? []).filter((e) => e.typ === "czerwona" && e.klubId !== s.mojKlub).length;
  if (czerwMoje || czerwIch) pyt.push({ kontekst: "Sędzia", pytanie: czerwMoje ? "Czerwona kartka dla waszego zawodnika. Sędzia przesadził?" : `${ryw?.nazwa} kończył w osłabieniu. Słuszna decyzja?`, opcje: [
    { tekst: "[Nie komentuję pracy sędziów.|Pracy sędziów nie komentuję.|O sędziach się nie wypowiadam.]", morale: 0, zarzad: 1, odzew: "Dyplomatycznie — bez kłopotów z komisją." },
    { tekst: czerwMoje ? "Skandaliczna decyzja, wypaczyła mecz!" : "Sędzia miał rację, to był brutalny faul.", morale: czerwMoje ? 2 : 0, zarzad: czerwMoje ? -2 : 0, kibice: czerwMoje ? 3 : 0, odzew: czerwMoje ? "Ostre słowa — kibice z Tobą, ale komisja może się przyjrzeć." : "Rzeczowa ocena." },
    { tekst: "[Musimy kontrolować emocje — to nasza lekcja.|Musimy lepiej panować nad emocjami. To lekcja dla nas.|Emocje trzeba trzymać na wodzy — wyciągniemy z tego naukę.]", morale: -1, zarzad: 2, odzew: "Dojrzała postawa doceniona przez zarząd." } ] });
  const oceny = (s.ostatnieOceny ?? []).filter((o) => o.ocena > 0).sort((a, b) => b.ocena - a.ocena);
  const best = oceny[0] && s.zawodnicy[oceny[0].id], worst = oceny[oceny.length - 1] && s.zawodnicy[oceny[oceny.length - 1].id];
  if (best && oceny[0].ocena >= 7.2) pyt.push({ kontekst: "Zawodnik meczu", pytanie: `${best.imie} ${best.nazwisko} był dziś najlepszy na boisku (${oceny[0].ocena.toFixed(1).replace(".", ",")}). Pochwalisz go?`, opcje: [
    { tekst: `${best.nazwisko} był fenomenalny — to zawodnik na wyższą ligę.`, morale: 1, zarzad: 0, zawodnik: { id: best.id, morale: 7 }, odzew: `${best.nazwisko} uskrzydlony. Media już pytają o jego przyszłość.` },
    { tekst: "[Wygrywa zespół, nie wyróżniam pojedynczych graczy.|Wygrywa drużyna — nie wyróżniam pojedynczych zawodników.|To zwycięstwo zespołu, nie jednego zawodnika.]", morale: 2, zarzad: 1, zawodnik: { id: best.id, morale: -2 }, odzew: "Kolektyw ponad gwiazdy — choć bohater meczu liczył na więcej." } ] });
  if (worst && oceny.length > 5 && oceny[oceny.length - 1].ocena < 5.5 && moje <= ich) pyt.push({ kontekst: "Słaby występ", pytanie: `${worst.imie} ${worst.nazwisko} miał bardzo słaby dzień. Straci miejsce w składzie?`, opcje: [
    { tekst: "[Każdy ma gorszy mecz — dalej w niego wierzę.|Każdemu zdarza się gorszy dzień. Nadal w niego wierzę.|Gorsze mecze się zdarzają — moja wiara w niego się nie zmienia.]", morale: 1, zarzad: 0, zawodnik: { id: worst.id, morale: 6 }, odzew: `${worst.nazwisko} poczuł wsparcie.` },
    { tekst: "[Porozmawiamy w cztery oczy, nie przez media.|Porozmawiamy w cztery oczy, a nie przez media.|To zostanie między mną a nim — nie przez prasę.]", morale: 1, zarzad: 1, odzew: "Profesjonalnie." },
    { tekst: "[Tak grać nie można. Wyciągnę konsekwencje.|Tak grać nie wolno. Będą konsekwencje.|To było nie do przyjęcia. Wyciągnę wnioski i konsekwencje.]", morale: -1, zarzad: 1, zawodnik: { id: worst.id, morale: -8 }, odzew: `Publiczna krytyka — ${worst.nazwisko} wyszedł z sali ze spuszczoną głową.` } ] });
  // zadymy / oprawy po meczu u siebie
  const zab = s.ostatnieZabezpieczenie;
  const zadyma = zab?.incydenty?.find((i) => i.typ !== "oprawa");
  if (zadyma && szansa(0.7)) pyt.push({ kontekst: "Incydenty na trybunach", pytanie: `Race, przerwa w grze, interwencja policji… Klub znów zapłaci karę. Co powie Pan kibicom?`, opcje: [
    { tekst: "[Kocham ten doping, ale pirotechnika kosztuje klub i drużynę. Apeluję o rozsądek.|Doping był wspaniały, ale race kosztują nas wszystkich. Proszę o rozsądek.]", morale: 0, zarzad: 2, kibice: -1, odzew: "Zarząd zadowolony, młyn trochę mniej." },
    { tekst: "[To sprawa klubu i ochrony, ja odpowiadam za boisko.|To sprawa klubu i ochrony. Ja odpowiadam za to, co na boisku.|Tym zajmuje się klub i służby porządkowe — moja działka to boisko.]", morale: 1, zarzad: 0, odzew: "Unik — ale bez wpadki." },
    { tekst: "[Kibice robią atmosferę, której zazdrości cała liga.|Nasi kibice tworzą atmosferę, której zazdrości nam cała liga.|Takiej atmosfery nie ma nigdzie indziej w lidze.]", morale: 1, zarzad: -2, kibice: 3, odzew: "Młyn skanduje Twoje nazwisko, zarząd marszczy brwi." } ] });
  else if (zab?.incydenty?.some((i) => i.typ === "oprawa") && szansa(0.6)) pyt.push({ kontekst: "Oprawa", pytanie: "Kibice przygotowali dziś piękną oprawę. Widział Pan z ławki?", opcje: [
    { tekst: "[Ciarki! Dziękujemy — graliśmy także dla nich.|Ciarki! Dziękujemy — graliśmy też dla nich.|Aż przeszły mnie ciarki. Dziękujemy, to było także dla nich.]", morale: 1, zarzad: 0, kibice: 4, odzew: "Kibice wrzucili cytat na profil grupy." },
    { tekst: "[Skupiałem się na meczu, ale słyszałem doping.|Byłem skupiony na meczu, ale doping było słychać.|Patrzyłem na boisko, ale doping docierał do ławki.]", morale: 0, zarzad: 1, kibice: 1, odzew: "Profesjonalnie." } ] });
  pyt.push(wybierz([
    { kontekst: "Kibice", pytanie: "Jak oceniasz doping kibiców?", opcje: [
      { tekst: "[Byli naszym dwunastym zawodnikiem — dziękujemy!|Kibice byli naszym dwunastym zawodnikiem — dziękujemy!|Dwunasty zawodnik dał radę. Dziękujemy!]", morale: 1, zarzad: 0, kibice: 4, odzew: "Kibice docenieni — frekwencja w górę." },
      { tekst: "[Potrzebujemy ich jeszcze bardziej.|Potrzebujemy ich wsparcia jeszcze bardziej.|Teraz kibice są nam potrzebni bardziej niż kiedykolwiek.]", morale: 0, zarzad: 0, kibice: 1, odzew: "Apel o wsparcie." } ] },
    { kontekst: "Następny mecz", pytanie: "Co dalej? Za tydzień kolejne wyzwanie.", opcje: [
      { tekst: "[Regeneracja i pełna koncentracja na następnym rywalu.|Teraz regeneracja i pełne skupienie na kolejnym rywalu.|Odpoczynek, a potem już tylko następny przeciwnik.]", morale: 1, zarzad: 1, motywacja: 0.01, odzew: "Profesjonalizm." },
      { tekst: "[Najpierw chwila oddechu — potem praca.|Najpierw chwila oddechu, potem wracamy do pracy.|Chwila odpoczynku i od razu do roboty.]", morale: 2, zarzad: 0, odzew: "Szatnia złapała oddech." } ] },
  ] as PytanieKonf[]));
  const [pierwsze, ...reszta] = pyt;
  return pakiet(s, "po", [pierwsze, ...mieszajWatki(s, reszta, watki(s, "po", { rywalId: w.dom === s.mojKlub ? w.gosc : w.dom }), s.kluby[s.mojKlub]?.poziom ?? 6, 1)], { rywalId: w.dom === s.mojKlub ? w.gosc : w.dom });
}

/** v2: wątki dodatkowe z generatora (transfery, sytuacja klubu, sprawy lokalne, skład, młodzież, forma). */
function watki(s: StanGry, typ: "przed" | "po", d: { rywalId?: string }): PytanieKonf[] {
  try { return watkiDodatkowe(s, typ, d) as PytanieKonf[]; } catch (e) { console.warn("Wątki konferencji — pomijam", e); return []; }
}
/** v2: kilka różnych wątków na konferencję (bez dwóch pytań o to samo), 3–6 pytań zależnie od szczebla. */
function mieszajWatki(s: StanGry, baza: PytanieKonf[], dodatkowe: PytanieKonf[], poziom: number, juz = 0): PytanieKonf[] {
  const ile = (poziom <= 3 ? 5 : poziom <= 5 ? 4 : 3) + (szansa(0.5) ? 1 : 0) - juz;
  const wybrane: PytanieKonf[] = [];
  const watek = (p: PytanieKonf) => p.kontekst.replace(/^(Przed|Po) /, "").replace(/ (z faworytem|z outsiderem)$/, "");
  const ogolne = new Set(["Cel sezonu", "Kibice", "Rywal", "Następny mecz"]);
  let swieze: Set<string> = new Set(); try { swieze = ostatnioPytane(s); } catch { /* */ }
  const nowe = (p: PytanieKonf) => !swieze.has(p.kontekst);
  const pula0 = [...baza.filter((p) => !ogolne.has(p.kontekst)), ...tasuj(dodatkowe), ...baza.filter((p) => ogolne.has(p.kontekst))];
  const pula = [...pula0.filter(nowe), ...pula0.filter((p) => !nowe(p))]; // o to samo co tydzień nie pytają
  for (const p of pula) { if (wybrane.length >= ile) break; if (!wybrane.some((x) => watek(x) === watek(p))) wybrane.push(p); }
  return tasuj(wybrane.slice(0, -1)).concat(wybrane.slice(-1));
}
