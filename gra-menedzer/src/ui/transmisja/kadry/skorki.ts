// Skórki transmisji TV meczów REPREZENTACJI — wszystkie konfederacje (MŚ 2026 i kolejne, EURO i eliminacje, Liga Narodów UEFA,
// Puchar Narodów Afryki, Copa América, Puchar Azji, Złoty Puchar i Liga Narodów CONCACAF, Puchar Narodów OFC, towarzyskie, kadry
// młodzieżowe, turniej olimpijski, turnieje regionalne). Czysty TypeScript (bez React Native) — dane dla ./KadryTV.tsx, testera
// i generatora plansz (scripts/oprawa-kadr). Wspólne dane meczu (plansza składu, zdarzenia, statystyki) — z modułu oprawy TV
// (engine/realizmMeczu/oprawaTV); tu jest tylko to, czym różni się realizacja turniejów kadr.
//
// Realia (pewność każdego elementu w polu `pewnosc`: P — potwierdzone, Z — zwyczaj branżowy, DP — do potwierdzenia, w stylu
// konwencji turnieju). Źródła WYŁĄCZNIE tutaj (w UI nic z tego nie przechodzi):
// • MŚ 2026 — grafika FIFA/HBS (projekt Moov, emisja AE Live z IBC w Dallas): jedna marka trzech gospodarzy, 26 kształtów marki,
//   po animacji grafika w większości CZARNA; belka — ciemna „pigułka”, płaska, z jaskrawymi przesuniętymi cieniami (koral, turkus,
//   fiolet, limonka), kropki barwy stroju przy flagach, w środku logo „26” z trofeum; doliczony czas z dopiskiem „min” (minimum);
//   karne — zielone kółko / czerwony krzyżyk (wersja dla daltonistów); przy zmianie — liczba pozostałych zmian; powtórki — złota
//   grafika z dużym napisem „FIFA”; VAR — złota animacja w kształcie ekranu; flagi 48 drużyn i sędziów; składy — zawodnicy w
//   indywidualnych pozach na tle LED (svgeurope.org „Adding some colour…”, 2026; footyheadlines.com 04.2026 — opis belki).
// • EURO 2028 — identyfikacja VML (12.11.2025): trofeum Henri Delaunay w pełnym kolorze na tle barw pięciu gospodarzy
//   (uefa.com, creativebloq.com) [P co do marki, DP grafika TV]. EURO 2024 — trofeum w pierścieniu 24 segmentów w barwach flag.
// • Eliminacje EURO/MŚ i Liga Narodów UEFA — centralny pakiet UEFA (prawa scentralizowane od 2018) [Z]; Liga Narodów —
//   identyfikacja wielobarwna (barwy flag 55 federacji) [P marka / Z grafika]; regulamin LN 2026/27 art. 48 — wyniki innych meczów
//   na telebimie [P].
// • Puchar Narodów Afryki 2025 (Maroko) — oficjalną grafikę on-air (belka z zegarem, składy, kartki, gole, zmiany, dolne pasy,
//   pełnoekranowe statystyki OPTA) realizował wTVision według księgi CAF; logo z mozaiką zellige (złoto, zieleń, czerwień, błękit)
//   (wtvision.com, moroccoworldnews.com) [P elementy / DP wygląd]; 2027 (Kenia, Uganda, Tanzania) — DP.
// • Copa América 2024 — wTVision, 32 mecze, pięć wersji językowych sygnału (angielska, hiszpańska, portugalska + krajowe),
//   grafika „w stylu turnieju” (wtvision.com) [P elementy / DP wygląd]; 2028 (USA) — DP.
// • Puchar Azji 2023 (Katar) — tablet z danymi drużyn, tracking EPTS (thepeninsulaqatar.com) [P dane / DP wygląd]; 2027 — DP.
// • Złoty Puchar 2025 — system grafik meczowych AE Live: czerń i złoto + barwa drużyny, logo-trofeum na środku większości
//   elementów (ae.live) [P].
// • Liga Narodów CONCACAF 2026/27 — nowa marka (lipiec 2026): forma z kształtu trofeum, „wznoszące się” kształty, ligi A, B, C
//   z własną odmianą (concacaf.com) [P marka / DP grafika].
// • Puchar Narodów OFC 2024 — wszystkie mecze w serwisie FIFA+ (ogłoszenie OFC 28.02.2024), skromna produkcja [P / DP grafika].
// • Hymny: najpierw hymn gości, potem gospodarzy; na turnieju — drużyna „B”, potem „A” (protokół meczowy FIFA/UEFA) [Z].
// • Towarzyskie: w Europie — sygnał nadawcy gospodarza z jego grafiką (w Polsce: pakiet nadawcy publicznego — plansza „pół
//   ekranu” z (BR)/(K), jak na zrzucie gracza) [Z]; do 8 zmian, 11 za zgodą (IFAB 2026/27, przepis 3) [P]; zwykle bez VAR [Z].
import type { KrojTV } from "../../../engine/realizmMeczu/oprawaTV";
import type { OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { miesz } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { BARWY_FLAG } from "../../../engine/naszywkiReprezentacji/barwyFlag";
import { barwyGospodarzy } from "../../../engine/naszywkiReprezentacji/motywy";

export type Pewnosc = "P" | "Z" | "DP";

/** Rodzina oprawy turnieju kadr (jedna skórka na rodzinę; edycja dobarwia ją barwami gospodarzy). */
export type RodzinaKadr =
  | "ms26" | "ms" | "elmsUefa" | "elmsKonf" | "baraz" | "euro" | "eleuro" | "ln" | "lnf"
  | "pna" | "elpna" | "copa" | "pa" | "elpa" | "gold" | "elgold" | "cnl" | "ofc"
  | "towUefa" | "towPolska" | "tow" | "u21" | "mlodziezUefa" | "mlodziezFifa" | "olimp" | "regionalny" | "finalissima";

export interface PaletaKadr {
  tlo: string; tlo2: string; tekst: string; akcent: string; akcent2: string;
  wynikTlo: string; wynikTekst: string; zegarTlo: string; zegarTekst: string;
  /** barwy ozdobników (przesunięte cienie, segmenty, pasy) */
  ozdoby: string[];
}

export interface SkorkaKadr {
  rodzina: RodzinaKadr;
  /** nazwa skórki do testera i generatora plansz */
  opis: string;
  /** kto robi grafikę: organizator (sygnał międzynarodowy) / nadawca gospodarza */
  pakiet: "organizator" | "nadawca";
  kroj: KrojTV; wersaliki: boolean; rozstaw: number;
  paleta: PaletaKadr;
  belka: {
    ksztalt: "pigulka" | "prostokat" | "skos" | "blok";
    logo: "srodek" | "lewo" | "brak";
    flagi: boolean;
    /** wskaźnik barwy stroju meczowego przy kodzie kraju */
    wskaznik: "kropka" | "pasek";
    /** przesunięty kolorowy cień pod belką (MŚ 2026) */
    cien?: string;
    dolicz: "min" | "plus";
    separator: "-" | ":";
    promien: number;
  };
  plansza: {
    wariant: "pelnyEkran" | "polEkranu";
    kapitan: "kolko" | "K";
    bramkarz: "kolor" | "BR";
    /** występy i gole w kadrze przy nazwisku */
    capsy: boolean;
    /** tło nagłówka: barwy kraju albo marka turnieju */
    naglowek: "kraj" | "turniej";
  };
  motyw: "ksztalty26" | "segmenty" | "pasyFlag" | "mozaika" | "trofeum" | "wznoszace" | "fala" | "gladki";
  stinger: { typ: "zloto" | "segmenty" | "pasy" | "logo" | "wipe"; napis?: string; czasMs: number };
  var: { styl: "zlotyEkran" | "plakietka" };
  karne: "kolkoKrzyzyk" | "kolka";
  zmianaPozostale: boolean;
  statystykiXg: boolean;
  zawodnikMeczu: boolean;
  hymny: boolean;
  /** etykieta zespołu na planszy */
  trener: "SELEKCJONER" | "TRENER";
  pewnosc: Record<"belka" | "plansza" | "paleta" | "stinger" | "var" | "karne" | "hymny" | "motyw", Pewnosc>;
}

/** Rozbiór klucza tożsamości meczu kadr („repr:<rodzaj>:<kat>:<rok>:<skrót>”). */
export function rozbierzKlucz(o: Pick<OprawaRozgrywek, "klucz">): { repr: string; kat: string; rok?: number; skrot: string } {
  const [, repr = "towarzyski", kat = "A", rok = "", ...sk] = o.klucz.split(":");
  return { repr, kat, rok: rok ? +rok : undefined, skrot: sk.join(":") };
}

/** Rodzina turnieju z oprawy meczu (organizator, rodzaj, skrót edycji) i kraju gospodarza (towarzyskie). */
export function rodzinaKadr(o: Pick<OprawaRozgrywek, "klucz" | "organizator" | "nazwa">, krajGosp?: string, konfGosp?: string, konf?: string): RodzinaKadr {
  const { repr, kat, rok, skrot } = rozbierzKlucz(o); const t = `${skrot} ${o.nazwa}`;
  switch (repr) {
    case "turniejMS": return rok === 2026 ? "ms26" : "ms";
    case "eliminacjeMS": return /baraż|interkont/i.test(t) ? "baraz" : (konf ? konf === "UEFA" : o.organizator === "UEFA" && !/CONMEBOL|CAF|AFC|CONCACAF|OFC/.test(t)) ? "elmsUefa" : "elmsKonf"; // strefa z kontekstu edycji
    case "turniejME": case "turniej": return "euro";
    case "eliminacjeME": return "eleuro";
    case "ligaNarodow": return "ln";
    case "ligaNarodowFinaly": return "lnf";
    case "turniejU21": case "eliminacjeU21": return "u21";
    case "turniejU19": case "eliminacjeU19": case "turniejU17": case "eliminacjeU17": return "mlodziezUefa";
    case "msU20": case "msU17": return "mlodziezFifa";
    case "olimpijski": return "olimp";
    case "towarzyski":
      if (krajGosp === "POL") return "towPolska";
      return konfGosp === "UEFA" ? "towUefa" : "tow";
    case "kontynentalny": case "eliminacjeKontynentalne": {
      const el = repr === "eliminacjeKontynentalne";
      if (/U-?\d\d|Sub-|Preol|CHAN|COSAFA|CECAFA|WAFU|ASEAN|SAFF|EAFF|Zatoki|Arabski/i.test(t)) return /Finalissima/i.test(t) ? "finalissima" : "regionalny";
      if (/Finalissima/i.test(t)) return "finalissima";
      if (/PNA|Narodów Afryki/i.test(t)) return el ? "elpna" : "pna";
      if (/Copa/i.test(t)) return "copa";
      if (/Puchar(u)? Azji|\bPA\b/i.test(t)) return el ? "elpa" : "pa";
      if (/LN CONCACAF|Liga Narodów CONCACAF/i.test(t)) return "cnl";
      if (/Złot|Gold/i.test(t)) return el ? "elgold" : "gold";
      if (/OFC|Oceanii/i.test(t)) return "ofc";
      return "regionalny";
    }
    default: void kat; return "tow";
  }
}

const P = (tlo: string, tlo2: string, akcent: string, akcent2: string, ozdoby: string[], o: Partial<PaletaKadr> = {}): PaletaKadr => ({
  tlo, tlo2, tekst: "#ffffff", akcent, akcent2, wynikTlo: "#ffffff", wynikTekst: tlo, zegarTlo: akcent, zegarTekst: tlo, ozdoby, ...o,
});
const NIEZNANE: SkorkaKadr["pewnosc"] = { belka: "DP", plansza: "DP", paleta: "DP", stinger: "DP", var: "DP", karne: "Z", hymny: "Z", motyw: "DP" };

/** Bazowe skórki rodzin (edycja dobarwia je barwami gospodarzy w `skorkaKadr`). */
const BAZA: Record<RodzinaKadr, Omit<SkorkaKadr, "rodzina">> = {
  ms26: {
    opis: "MŚ 2026 — pakiet FIFA", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.6,
    paleta: P("#0c0c0c", "#1c1c1c", "#c8a24a", "#ffffff", ["#ff6b5a", "#26d0ce", "#7b5cff", "#b6e84a"], { zegarTlo: "#1c1c1c", zegarTekst: "#ffffff" }),
    belka: { ksztalt: "pigulka", logo: "srodek", flagi: true, wskaznik: "kropka", cien: "#26d0ce", dolicz: "min", separator: "-", promien: 99 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "turniej" },
    motyw: "ksztalty26", stinger: { typ: "zloto", napis: "FIFA", czasMs: 900 }, var: { styl: "zlotyEkran" }, karne: "kolkoKrzyzyk",
    zmianaPozostale: true, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "P", plansza: "Z", paleta: "P", stinger: "P", var: "P", karne: "P", hymny: "Z", motyw: "P" },
  },
  ms: {
    opis: "MŚ — pakiet FIFA (konwencja 2026, barwy gospodarzy)", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.6,
    paleta: P("#0c0c0c", "#1c1c1c", "#c8a24a", "#ffffff", [], { zegarTlo: "#1c1c1c", zegarTekst: "#ffffff" }),
    belka: { ksztalt: "pigulka", logo: "srodek", flagi: true, wskaznik: "kropka", dolicz: "min", separator: "-", promien: 99 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "turniej" },
    motyw: "ksztalty26", stinger: { typ: "zloto", napis: "FIFA", czasMs: 900 }, var: { styl: "zlotyEkran" }, karne: "kolkoKrzyzyk",
    zmianaPozostale: true, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { ...NIEZNANE, karne: "Z" },
  },
  elmsUefa: {
    opis: "el. MŚ w Europie — pakiet UEFA (European Qualifiers)", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 1,
    paleta: P("#0b1e4b", "#13306e", "#18b4e8", "#ffffff", ["#18b4e8", "#ffffff"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "kraj" },
    motyw: "fala", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "Z", plansza: "Z", paleta: "DP", stinger: "Z", var: "Z", karne: "Z", hymny: "Z", motyw: "DP" },
  },
  elmsKonf: {
    opis: "el. MŚ poza Europą — sygnał konfederacji / gospodarza", pakiet: "nadawca", kroj: "kondensowany", wersaliki: true, rozstaw: 0.5,
    paleta: P("#08142c", "#153063", "#d9b45a", "#43a6ff", ["#d9b45a", "#43a6ff"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  baraz: {
    opis: "baraż interkontynentalny — pakiet FIFA (odrębna belka, jak w barażach 2026)", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.6,
    paleta: P("#101318", "#1f242c", "#c8a24a", "#ffffff", ["#c8a24a", "#ffffff"], { zegarTlo: "#c8a24a", zegarTekst: "#101318" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "kropka", dolicz: "min", separator: "-", promien: 6 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "turniej" },
    motyw: "gladki", stinger: { typ: "zloto", napis: "FIFA", czasMs: 800 }, var: { styl: "zlotyEkran" }, karne: "kolkoKrzyzyk",
    zmianaPozostale: true, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "P", plansza: "DP", paleta: "DP", stinger: "DP", var: "DP", karne: "DP", hymny: "Z", motyw: "DP" },
  },
  euro: {
    opis: "EURO — pakiet UEFA (trofeum w barwach gospodarzy)", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 1,
    paleta: P("#0a1f44", "#14306b", "#e7b03a", "#ffffff", [], { wynikTlo: "#ffffff", zegarTlo: "#e7b03a" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 4 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "turniej" },
    motyw: "segmenty", stinger: { typ: "segmenty", czasMs: 800 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "Z", plansza: "Z", paleta: "P", stinger: "DP", var: "Z", karne: "Z", hymny: "Z", motyw: "P" },
  },
  eleuro: {
    opis: "el. EURO — pakiet UEFA (European Qualifiers)", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 1,
    paleta: P("#0b1e4b", "#13306e", "#18b4e8", "#ffffff", ["#18b4e8", "#ffffff"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "kraj" },
    motyw: "fala", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "Z", plansza: "Z", paleta: "DP", stinger: "Z", var: "Z", karne: "Z", hymny: "Z", motyw: "DP" },
  },
  ln: {
    opis: "Liga Narodów UEFA — pakiet UEFA (barwy flag)", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 1,
    paleta: P("#0b0b14", "#20203a", "#ffffff", "#9be15d", ["#e30613", "#ffd100", "#00a651", "#0072ce"], { zegarTlo: "#ffffff", zegarTekst: "#0b0b14", wynikTlo: "#ffffff" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "kraj" },
    motyw: "pasyFlag", stinger: { typ: "pasy", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "Z", plansza: "Z", paleta: "P", stinger: "DP", var: "Z", karne: "Z", hymny: "Z", motyw: "P" },
  },
  lnf: {
    opis: "Liga Narodów UEFA — faza finałowa", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 1,
    paleta: P("#0b0b14", "#20203a", "#f2c14e", "#ffffff", ["#e30613", "#ffd100", "#00a651", "#0072ce"], { zegarTlo: "#f2c14e", zegarTekst: "#0b0b14" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "kraj" },
    motyw: "pasyFlag", stinger: { typ: "pasy", czasMs: 800 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "Z", plansza: "Z", paleta: "P", stinger: "DP", var: "Z", karne: "Z", hymny: "Z", motyw: "P" },
  },
  pna: {
    opis: "Puchar Narodów Afryki — sygnał CAF", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.5,
    paleta: P("#10180f", "#1f2d1a", "#f0a31b", "#36b37e", [], { zegarTlo: "#36b37e", zegarTekst: "#ffffff", wynikTlo: "#f0a31b", wynikTekst: "#10180f" }),
    belka: { ksztalt: "skos", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "mozaika", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "DP", plansza: "DP", paleta: "DP", stinger: "DP", var: "DP", karne: "Z", hymny: "Z", motyw: "DP" },
  },
  elpna: {
    opis: "el. Pucharu Narodów Afryki — sygnał gospodarza", pakiet: "nadawca", kroj: "kondensowany", wersaliki: true, rozstaw: 0.4,
    paleta: P("#1b1206", "#3b2a0c", "#f0a31b", "#36b37e", ["#f0a31b", "#36b37e"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "polEkranu", kapitan: "K", bramkarz: "BR", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 600 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  copa: {
    opis: "Copa América — sygnał CONMEBOL", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.5,
    paleta: P("#0d1a3a", "#173270", "#f2c230", "#ffffff", ["#f2c230", "#ffffff"], { wynikTlo: "#f2c230", wynikTekst: "#0d1a3a", zegarTlo: "#ffffff" }),
    belka: { ksztalt: "skos", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "turniej" },
    motyw: "fala", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { ...NIEZNANE, paleta: "DP" },
  },
  pa: {
    opis: "Puchar Azji — sygnał AFC", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.5,
    paleta: P("#0d1d2e", "#14385a", "#2bb3e8", "#e8c547", ["#2bb3e8", "#e8c547"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 4 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "fala", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  elpa: {
    opis: "el. Pucharu Azji — sygnał gospodarza", pakiet: "nadawca", kroj: "kondensowany", wersaliki: true, rozstaw: 0.4,
    paleta: P("#0d1d2e", "#14385a", "#2bb3e8", "#ffffff", ["#2bb3e8"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "polEkranu", kapitan: "K", bramkarz: "BR", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 600 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  gold: {
    opis: "Złoty Puchar CONCACAF — czerń i złoto, logo-trofeum", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.6,
    paleta: P("#111111", "#262626", "#d4a537", "#ffffff", ["#d4a537", "#f5d27a"], { wynikTlo: "#d4a537", wynikTekst: "#111111", zegarTlo: "#ffffff", zegarTekst: "#111111" }),
    belka: { ksztalt: "blok", logo: "srodek", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "trofeum", stinger: { typ: "zloto", czasMs: 800 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "DP", plansza: "DP", paleta: "P", stinger: "DP", var: "DP", karne: "Z", hymny: "Z", motyw: "P" },
  },
  elgold: {
    opis: "el. Złotego Pucharu — sygnał CONCACAF", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.5,
    paleta: P("#111111", "#262626", "#d4a537", "#ffffff", ["#d4a537"], { zegarTlo: "#ffffff", zegarTekst: "#111111" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  cnl: {
    opis: "Liga Narodów CONCACAF — marka 2026/27 (ligi A, B, C)", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.6,
    paleta: P("#101418", "#28313a", "#e63946", "#ffffff", ["#e63946", "#ffffff"], { wynikTlo: "#ffffff", wynikTekst: "#101418", zegarTlo: "#e63946", zegarTekst: "#ffffff" }),
    belka: { ksztalt: "skos", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "wznoszace", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { ...NIEZNANE, motyw: "P" },
  },
  ofc: {
    opis: "Puchar Narodów OFC — skromna produkcja konfederacji", pakiet: "organizator", kroj: "systemowy", wersaliki: true, rozstaw: 0.3,
    paleta: P("#06222b", "#0b4552", "#2ec4b6", "#ffffff", ["#2ec4b6"], { zegarTlo: "#2ec4b6", zegarTekst: "#06222b" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "polEkranu", kapitan: "K", bramkarz: "BR", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 600 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  towUefa: {
    opis: "mecz towarzyski w Europie — nadawca gospodarza", pakiet: "nadawca", kroj: "geometryczny", wersaliki: true, rozstaw: 0.8,
    paleta: P("#1a1f2b", "#2c3447", "#d4202c", "#ffffff", ["#d4202c"], { zegarTlo: "#d4202c", zegarTekst: "#ffffff" }),
    belka: { ksztalt: "prostokat", logo: "brak", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: ":", promien: 2 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 600 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER",
    pewnosc: { ...NIEZNANE, hymny: "Z", plansza: "Z" },
  },
  towPolska: {
    opis: "mecz towarzyski w Polsce — pakiet nadawcy publicznego (plansza pół ekranu jak w 1. Lidze)", pakiet: "nadawca", kroj: "kondensowany", wersaliki: true, rozstaw: 0.4,
    paleta: P("#111111", "#232323", "#dc143c", "#ffffff", ["#ffffff", "#dc143c"], { wynikTlo: "#dc143c", wynikTekst: "#ffffff", zegarTlo: "#ffffff", zegarTekst: "#111111" }),
    belka: { ksztalt: "prostokat", logo: "brak", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: ":", promien: 0 },
    plansza: { wariant: "polEkranu", kapitan: "K", bramkarz: "BR", capsy: true, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 600 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER",
    pewnosc: { belka: "Z", plansza: "P", paleta: "DP", stinger: "Z", var: "Z", karne: "Z", hymny: "Z", motyw: "Z" },
  },
  tow: {
    opis: "mecz towarzyski poza Europą — nadawca gospodarza", pakiet: "nadawca", kroj: "kondensowany", wersaliki: true, rozstaw: 0.4,
    paleta: P("#1a1f2b", "#2c3447", "#f2a81d", "#ffffff", ["#f2a81d"]),
    belka: { ksztalt: "prostokat", logo: "brak", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "polEkranu", kapitan: "K", bramkarz: "BR", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 600 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  u21: {
    opis: "ME U-21 i eliminacje — pakiet UEFA dla młodzieżówki", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 0.9,
    paleta: P("#0b1e4b", "#13306e", "#2ad19a", "#ffffff", ["#2ad19a", "#18b4e8"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "fala", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  mlodziezUefa: {
    opis: "ME U-19 / U-17 i eliminacje — skromny sygnał UEFA", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 0.8,
    paleta: P("#132447", "#1e3a6b", "#7fd3ff", "#ffffff", ["#7fd3ff"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "polEkranu", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 500 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  mlodziezFifa: {
    opis: "MŚ U-20 / U-17 — pakiet FIFA", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.6,
    paleta: P("#08142c", "#153063", "#d9b45a", "#43a6ff", ["#d9b45a", "#43a6ff"]),
    belka: { ksztalt: "pigulka", logo: "lewo", flagi: true, wskaznik: "kropka", dolicz: "min", separator: "-", promien: 99 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "turniej" },
    motyw: "gladki", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolkoKrzyzyk",
    zmianaPozostale: true, statystykiXg: false, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  olimp: {
    opis: "turniej olimpijski (U-23) — sygnał olimpijski", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 0.8,
    paleta: P("#121826", "#22304a", "#f4c542", "#ffffff", ["#0085c7", "#f4c300", "#000000", "#009f3d", "#df0024"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 4 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: true, hymny: true, trener: "TRENER", pewnosc: NIEZNANE,
  },
  regionalny: {
    opis: "turniej regionalny / młodzieżowy konfederacji — prosty sygnał", pakiet: "organizator", kroj: "kondensowany", wersaliki: true, rozstaw: 0.4,
    paleta: P("#1a1f2b", "#2c3447", "#38c6f4", "#ffffff", ["#38c6f4"]),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 2 },
    plansza: { wariant: "polEkranu", kapitan: "K", bramkarz: "BR", capsy: false, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "wipe", czasMs: 500 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: false, zawodnikMeczu: false, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
  finalissima: {
    opis: "Finalissima (CONMEBOL–UEFA) — sygnał organizatorów", pakiet: "organizator", kroj: "geometryczny", wersaliki: true, rozstaw: 0.9,
    paleta: P("#0a0f2e", "#1b2470", "#e7b03a", "#ffffff", ["#e7b03a", "#18b4e8"], { zegarTlo: "#e7b03a", zegarTekst: "#0a0f2e" }),
    belka: { ksztalt: "prostokat", logo: "lewo", flagi: true, wskaznik: "pasek", dolicz: "plus", separator: "-", promien: 3 },
    plansza: { wariant: "pelnyEkran", kapitan: "kolko", bramkarz: "kolor", capsy: true, naglowek: "kraj" },
    motyw: "gladki", stinger: { typ: "logo", czasMs: 700 }, var: { styl: "plakietka" }, karne: "kolka",
    zmianaPozostale: false, statystykiXg: true, zawodnikMeczu: true, hymny: true, trener: "SELEKCJONER", pewnosc: NIEZNANE,
  },
};

/** Paleta konfederacji dla turniejów regionalnych (CHAN, COSAFA, ASEAN, Sudamericano…) — w duchu organizatora. */
const KONF_REG: Record<string, [string, string, string]> = {
  CAF: ["#1b1206", "#3b2a0c", "#f0a31b"], AFC: ["#0d1d2e", "#14385a", "#2bb3e8"], CONMEBOL: ["#0d1a3a", "#173270", "#f2c230"],
  CONCACAF: ["#101418", "#28313a", "#e63946"], OFC: ["#06222b", "#0b4552", "#2ec4b6"], UEFA: ["#0b1e4b", "#13306e", "#18b4e8"],
};

/** Mozaika zellige PNA 2025 (logo turnieju: złoto, zieleń, czerwień, błękit) — barwy turnieju w Maroku. */
const ZELLIGE_2025 = ["#c9a227", "#1f8a4c", "#c1272d", "#1d5fa8"];

/**
 * Skórka meczu kadr. `gosp` — kody FIFA gospodarzy edycji (dobarwienie ozdób: EURO 2028 — barwy pięciu gospodarzy, kolejne MŚ,
 * PNA, Copa — wg gospodarzy; edycje bez gospodarzy w danych — baza rodziny). `liga` — litera ligi LN CONCACAF (A/B/C).
 */
export function skorkaKadr(o: Pick<OprawaRozgrywek, "klucz" | "organizator" | "nazwa" | "znak" | "uroczystosc">, opcje: { gosp?: string[]; krajGosp?: string; konfGosp?: string; konf?: string } = {}): SkorkaKadr {
  const rodzina = rodzinaKadr(o, opcje.krajGosp, opcje.konfGosp, opcje.konf);
  const b = BAZA[rodzina]; const { rok } = rozbierzKlucz(o);
  const s: SkorkaKadr = { rodzina, ...b, paleta: { ...b.paleta, ozdoby: [...b.paleta.ozdoby] }, belka: { ...b.belka }, plansza: { ...b.plansza }, stinger: { ...b.stinger }, pewnosc: { ...b.pewnosc } };
  const gosp = opcje.gosp?.filter((k) => BARWY_FLAG[k]) ?? [];
  const host = gosp.length ? barwyGospodarzy(gosp, [], 5) : [];
  if (rodzina === "ms" && host.length) { s.paleta.ozdoby = host; s.belka.cien = host[1] ?? host[0]; }
  if (rodzina === "ms" && !host.length) { s.paleta.ozdoby = ["#c8a24a", "#ffffff"]; }
  if (rodzina === "euro") s.paleta.ozdoby = host.length ? host : ["#e30613", "#ffd100", "#00a651", "#0072ce", "#ffffff"];
  if (rodzina === "pna") {
    if (rok === 2025) { s.paleta.ozdoby = ZELLIGE_2025; s.pewnosc.motyw = "P"; }
    else s.paleta.ozdoby = host.length ? host : ZELLIGE_2025;
  }
  if ((rodzina === "copa" || rodzina === "pa" || rodzina === "ofc") && host.length) s.paleta.ozdoby = [s.paleta.akcent, ...host].slice(0, 5);
  if (rodzina === "cnl") { // ligi A/B/C — własne odmiany jednej marki (barwy odmian — DP)
    const lit = /\bLIGA ([ABC])\b|LN CONCACAF ([ABC])/i.exec(`${o.znak ?? ""} ${o.nazwa}`); const l = (lit?.[1] ?? lit?.[2] ?? "A").toUpperCase();
    const ak = l === "B" ? "#2f80ed" : l === "C" ? "#27ae60" : "#e63946";
    s.paleta.akcent = ak; s.paleta.zegarTlo = ak; s.paleta.ozdoby = [ak, miesz(ak, "#ffffff", 0.4), "#ffffff"];
  }
  if (rodzina === "regionalny" || rodzina === "elmsKonf") {
    const k = KONF_REG[opcje.konf ?? o.organizator]; if (k) { s.paleta.tlo = k[0]; s.paleta.tlo2 = k[1]; s.paleta.akcent = k[2]; s.paleta.zegarTlo = k[2]; s.paleta.zegarTekst = k[0]; s.paleta.wynikTekst = k[0]; s.paleta.ozdoby = [k[2]]; }
  }
  // finał turnieju — złoty akcent (konwencja wszystkich organizatorów; dla MŚ 2026 złoto jest już akcentem marki)
  if (o.uroczystosc >= 3 && rodzina !== "ms26" && rodzina !== "gold") { s.paleta.akcent2 = "#f2c14e"; }
  return s;
}

/** Wszystkie rodziny (generator plansz i tester sprawdzają komplet). */
export const RODZINY_KADR = Object.keys(BAZA) as RodzinaKadr[];
/** Bazowa skórka rodziny (bez edycji) — do arkuszy. */
export const bazaSkorki = (r: RodzinaKadr): SkorkaKadr => ({ rodzina: r, ...BAZA[r] });
