// Koniec kariery (2.0.5) — teksty: rozmowa z zarządem o końcu kariery, pożegnanie z kibicami, ceremonia, życie po karierze.
// Wszystko przez wspólny generator rozmów (gramatyka + strażnik unikalności zapisu `tekstRozmowy`, system „koniecKariery”) —
// w obu trybach te same funkcje, więc każda rozmowa jest inna, a ten sam zapis daje te same teksty.
import type { Klub, StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "../generatorRozmow/gramatyka";
import { losZ } from "../generatorRozmow/los";
import { imieP, nazwiskoP } from "../generatorRozmow/odmiana";
import { tekstRozmowy } from "../generatorRozmow/rejestr";
import { odm } from "../losuj";
import { prezes } from "../generatorWydarzen/teksty";
import type { Ceremonia, SciezkaPoKarierze } from "./typy";

const G: Gramatyka = {
  // ——— zarząd proponuje zakończenie / nowy etap ———
  zarzad_wstep: [
    "{prezes} [zaprasza|prosi] {imieB} [do gabinetu|na kawę do biura klubu|na rozmowę po treningu].",
    "{prezes} [prosi o rozmowę|chce porozmawiać w cztery oczy] — [po treningu|w biurze klubu|przy kawie w klubowej kawiarni] czeka na {imieB}.",
    "[Po treningu|W poniedziałek rano|Przed odprawą] {imie} [dostaje telefon z klubu|słyszy od kierownika, że prezes chce porozmawiać].",
    "[Na stole w biurze klubu|W gabinecie prezesa] [leży teczka z napisem „{nazwisko}”|stoją dwie kawy i album ze zdjęciami drużyny].",
  ],
  zarzad_sedno: [
    "„[{lat} lat w piłce|{mecze} w seniorach|Tyle sezonów] — [to piękny kawał historii|tego nikt ci nie zabierze|o tym będą tu opowiadać]. [Może czas pomyśleć o tym, co dalej?|Zastanawiałeś się, jak chcesz skończyć?|Chcemy, żebyś zszedł z boiska jak należy, a nie po cichu.]”",
    "„[Nie wyrzucamy cię|Nikt cię nie wypycha], [ale|tylko] [{powodTxt}|widzimy, ile kosztuje cię każdy mecz]. [Decyzja należy do ciebie|To twoja decyzja, my tylko proponujemy].”",
  ],
  zarzad_oferta: [
    "„[Mamy dla ciebie miejsce|Chcemy, żebyś został z nami] — {ofertaTxt}.”",
    "„[Jeśli zdecydujesz się skończyć|Kiedy powiesz „dość”], {ofertaTxt}[, a mecz pożegnalny zorganizujemy z pompą| i zrobimy porządne pożegnanie|].”",
  ],
  // ——— pożegnanie z kibicami ———
  kibice_wstep: [
    "[Przed meczem|Przed pierwszym gwizdkiem|W przerwie meczu] {imie} [wychodzi na środek boiska|staje przed trybuną|dostaje mikrofon od spikera].",
    "[Spiker|Głos ze stadionowych głośników] [zapowiada|wywołuje] {imieB} — [trybuny wstają|kibice biją brawo na stojąco|ktoś zaczyna skandować nazwisko].",
  ],
  kibice_slowa: [
    "„[Dziękuję wam za te {lat} lat|Dziękuję za każdy doping|Dzięki wam chciało mi się biegać]. [Nigdy tego nie zapomnę|Ten klub to mój dom|Zawsze będę jednym z was].”",
    "„[Byliście ze mną|Staliście za mną] [w deszczu, w mrozie i po porażkach|kiedy wygrywaliśmy i kiedy było ciężko]. [Teraz moja kolej, żeby stanąć na trybunie|Od dziś kibicuję razem z wami|Do zobaczenia — po tej stronie barierki].”",
    "„[Nie umiem przemawiać|Nie jestem od przemówień], [więc krótko|powiem prosto]: [dziękuję|dzięki, ludzie]. [Za {mecze}|Za wszystko]. [{klub} na zawsze!|Do końca życia — {klub}!]”",
  ],
  kibice_reakcja: [
    "[Z trybuny spada transparent „Dziękujemy, {nazwiskoW}!”|Kibice rozwijają flagę z numerem {numer}|Młyn śpiewa jego nazwisko przez całą minutę].",
    "[Koledzy robią szpaler|Drużyna podrzuca go do góry|Kapitan oddaje mu opaskę na ostatnie minuty] — [{imie} nie ukrywa łez|ktoś w szatni przygotował tort z herbem|zdjęcia z tej chwili obiegają lokalne media].",
  ],
  // ——— ceremonia ———
  ceremonia_numer: [
    "[Klub zastrzega numer {numer}|Numer {numer} nie będzie już noszony w tym klubie|Koszulka z numerem {numer} trafia do gabloty] — [na pamiątkę jego {lat} lat w barwach klubu|jako podziękowanie za {mecze}|decyzją zarządu, jednogłośnie].",
  ],
  ceremonia_mecz: [
    "[Mecz pożegnalny|Pożegnalne spotkanie] {imie} {nazwisko} [przy pełnych trybunach|przy komplecie widzów|w świątecznej atmosferze] — [na boisku dawni koledzy z drużyny|zagrali przyjaciele z różnych lat|grali obecni i byli zawodnicy klubu].",
  ],
  // ——— życie po karierze ———
  po_trener: ["[{imie} zapisuje się na {kurs}|{imie} rozpoczyna {kurs}] — [zjazdy w weekendy, staż w klubie, egzamin na końcu|notes, gwizdek i stos konspektów zajęć|wraca do szkolnej ławki, tym razem jako trener]."],
  po_dyrektor: ["[{imie} zostaje {rola} w klubie {klubP}|{klubP} powierza {imieC} funkcję: {rola}] — [telefony od agentów zaczynają się o siódmej rano|w biurze więcej tabel niż na boisku|teraz liczy budżet, a nie gole]."],
  po_skaut: ["[{imie} jeździ po boiskach jako {rola}|{imie} zostaje {rola}] — [termos z kawą i notes w kieszeni kurtki|w tydzień potrafi obejrzeć sześć meczów|zna już każdy orlik w okolicy]."],
  po_ekspertTV: ["[{imie} siada w studiu stacji {stacja}|{stacja} zaprasza {imieB} na stałe do studia] — [jako ekspert od {lig}|w roli komentatora meczów {lig}|z tabletem i własnymi wykresami]."],
  po_agent: ["[{imie} przygotowuje się do egzaminu FIFA na agenta|{imie} uczy się przepisów transferowych do egzaminu agenta] — [dwadzieścia pytań, godzina, próg 75 procent|regulaminy czyta wieczorami przy kuchennym stole]."],
  po_dzialacz: ["[{imie} wchodzi do zarządu klubu {klubP}|Walne zebranie wybiera {imieB} do zarządu klubu {klubP}] — [teraz załatwia boiska, autokary i sponsorów|w piątki ustawia bramki na orliku, w poniedziałki rozlicza faktury]."],
  po_sedzia: ["[{imie} zapisuje się na kurs sędziowski|Kolegium sędziów przyjmuje {imieB} na kurs sędziowski] — [na boisko wraca z gwizdkiem|egzamin z przepisów i test kondycyjny przed nim|zaczyna od klasy B, jak każdy]."],
  po_rekreacja: ["[{imie} gra jeszcze w oldbojach|{imie} wybiera {rekreacja}] — [dla zdrowia i towarzystwa|bez tabeli, za to z grillem po meczu|raz w tygodniu, bo kolana już nie te]."],
  po_wyjscie: ["[{imie} odwiesza korki na dobre|{imie} żegna się z piłką] — [{praca}|teraz czas dla rodziny|piłkę ogląda już tylko z trybun]."],
};

function sloty(z: Pick<Zawodnik, "imie" | "nazwisko" | "numer">, x: Record<string, WartoscSlotu>): Record<string, WartoscSlotu> {
  const pel = (p: "B" | "C") => { const i = imieP(z.imie, p), n = nazwiskoP(z.nazwisko, p); return i && n ? `${i} ${n}` : null; };
  return { imie: z.imie, nazwisko: z.nazwisko, nazwiskoW: z.nazwisko, imieB: pel("B"), imieC: pel("C"), numer: z.numer || null, ...x };
}

function generuj(s: StanGry, ziarno: string, czesci: string[], sl: Record<string, WartoscSlotu>): string {
  const gen = (p: number) => {
    const g = new Generator({ r: losZ(`koniec|${ziarno}|${p}`), gram: G, sloty: sl, plecMowiacego: "M", plecAdresata: "M", pamiec: new PamiecFraz(60) });
    return popraw(czesci.map((c) => g.rozwin(c)).filter((t): t is string => !!t).join(" "));
  };
  return tekstRozmowy(s, "koniecKariery", ziarno, gen).tekst;
}

/** Rozmowa z zarządem: propozycja zakończenia kariery i nowego etapu w klubie. */
export function rozmowaZarzadu(s: StanGry, z: Zawodnik, k: Klub, o: { lat: number; mecze: number; powod: string; oferta: string }): string {
  const pz = prezes(k, k.poziom <= 2 ? "zawodowy" : k.poziom <= 4 ? "polzawodowy" : "amatorski");
  const prezesTxt = pz.charAt(0).toUpperCase() + pz.slice(1);
  return generuj(s, `zarzad|${z.id}|${s.sezon}`, ["#zarzad_wstep#", "#zarzad_sedno#", "#zarzad_oferta#"],
    sloty(z, { prezes: prezesTxt, lat: o.lat, mecze: odm(o.mecze, "mecz", "mecze", "meczów"), powodTxt: o.powod, ofertaTxt: o.oferta }));
}

/** Pożegnanie z kibicami (zawodnik zasłużony albo każdy zawodnik klubu gracza — krótsza wersja). */
export function pozegnanieKibicow(s: StanGry, z: Zawodnik, k: Klub, o: { lat: number; mecze: number }): string {
  return generuj(s, `kibice|${z.id}|${s.sezon}`, ["#kibice_wstep#", "#kibice_slowa#", "#kibice_reakcja#"],
    sloty(z, { lat: o.lat, mecze: odm(o.mecze, "mecz", "mecze", "meczów"), klub: k.nazwa }));
}

/** Opis ceremonii (mecz pożegnalny, zastrzeżony numer). */
export function opisCeremonii(s: StanGry, z: Zawodnik, k: Klub, c: Pick<Ceremonia, "meczPozegnalny" | "zastrzezonyNumer">, o: { lat: number; mecze: number }): string[] {
  const out: string[] = [];
  const sl = sloty(z, { lat: o.lat, mecze: odm(o.mecze, "mecz", "mecze", "meczów"), klub: k.nazwa, numer: c.zastrzezonyNumer ?? z.numer ?? null });
  if (c.meczPozegnalny) out.push(generuj(s, `mecz|${z.id}|${s.sezon}`, ["#ceremonia_mecz#"], sl));
  if (c.zastrzezonyNumer) out.push(generuj(s, `numer|${z.id}|${s.sezon}`, ["#ceremonia_numer#"], sl));
  return out;
}

/** Zdarzenie ścieżki po karierze (pierwszy krok, kurs, praca). */
export function tekstSciezki(s: StanGry, z: Pick<Zawodnik, "id" | "imie" | "nazwisko" | "numer">, sciezka: SciezkaPoKarierze, x: Record<string, WartoscSlotu>, nr = 0): string {
  return generuj(s, `sciezka|${z.id}|${sciezka}|${s.sezon}|${nr}`, [`#po_${sciezka}#`], sloty(z, x));
}
