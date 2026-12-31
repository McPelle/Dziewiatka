// GENERATOR UBIORU — jeden centralny moduł warstw stroju KAŻDEGO zawodnika w KAŻDEJ scenie (mecz 3D, zdjęcie drużyny,
// portrety, podgląd strojów, trening, ławka, sparingi, reprezentacje, kluby europejskie). Czysty silnik: zwraca opis warstw
// i kolorów; UI (ui/three/ubior3d.ts) zamienia go na opcje modelu 3D ze współdzielonymi materiałami.
//
//   ubiorZawodnika(osoba, warunki, stroj, rola) → Ubior       — pełny opis (koszulka, rękaw, termo, lajkry, spodnie bramkarza,
//                                                                rękawiczki, getry bez stopy, skarpety antypoślizgowe, taśma,
//                                                                wierzch rezerwowego/znacznik, opaska kapitana, komin: zawsze brak)
//   ubiorDruzyny(osoby, warunki, stroj, o)        → Ubior[]   — + jednolity kolor lajkr i termo w drużynie (IFAB 4.3)
//   kontrolaUbioru(druzyna, ubiory, warunki)      → zdarzenia   — sędzia sprawdza stroje przed meczem (IFAB 4.1/4.6)
//   przerwaNaSchlodzenie(warunki)                 → przerwy     — upał (IFAB 7.3, FIFA)
//   zgodnoscZPrzepisami(ubior, stroj, warunki)    → naruszenia  — walidacja (tester, kontrola)
//
// Zasady (źródła: zrodla.ts): termo w głównym kolorze rękawa (IFAB 4.3, UEFA 42.01a.iv), lajkry/spodnie spodnie w głównym
// kolorze spodenek lub ich najniższej części, cała drużyna ten sam kolor (IFAB 4.3, UEFA 42.01b.iv), taśma w kolorze getra
// (IFAB 4.2, UEFA 42.01d), WIDOCZNE skarpety spodnie w UEFA w kolorze dolnej części getra (UEFA 42.01c.ii) — w lidze polskiej
// białe antypoślizgowe (brak przepisu PZPN), komin zakazany (IFAB 2011), rękawiczki dozwolone (IFAB 4.4), bramkarz może grać
// w spodniach dresowych (IFAB 4.4). Wybór warstw deterministyczny z osoby (preferencja z hasza id) i wieku — nigdy per klatka.
import { zrodloUbioru } from "./zrodla";
import { wyborSprzetu, type WyborTejpow } from "../wygladOsoby"; // 2.0.0/P21: wybory z edytora wyglądu (kreator zawodnika — zakładka „Sprzęt”)
import { h32, jasnosc, roznica } from "./wspolne";
import { kontrastRekawiczek, KONTRAST_REKAWICZEK, kolorRekawiczekPola, kolorRekawicBramkarza, widocznePrzyDloni } from "./rekawiczki";
import { kontrolaOchraniaczy } from "../kompletMeczowy/kontrolaOchraniaczy";
import { nogiZawodnika, przepisKoloruSkarpet, type NogiZawodnika, type StylSkarpet } from "../kompletMeczowy/getry";
import { rekawiceZRejestru, czasSprzetu, MARKI } from "../generatorKorkow";
import { bandazOsoby, zakresBandaza, type BandazRak } from "../generatorKorkow/akcesoria";
import { nadrukiZawodnika, type NadrukiDruzyny } from "../kompletMeczowy/nadruki";
export { ZRODLA_UBIORU, zrodloUbioru } from "./zrodla";
export * from "./lawka";
export * from "./rekawiczki";
export * from "./czapkaZimowa";
export * from "./krew"; // 1.19 C: zapasowa koszulka przy krwawiącej ranie
export * from "./akredytacje"; // 1.19 C: akredytacje na smyczy (UEFA, kadry)
export * from "./maska"; // 2.2.0: maska ochronna po urazie nosa
export * from "./gps"; // 1.19 C: kamizelka GPS pod koszulką

export type RolaUbioru = "pole" | "bramkarz" | "rezerwowy" | "rezerwowyBramkarz" | "rozgrzewka" | "trening" | "portret";
export type Opad = "deszcz" | "snieg" | null;
export type Organizator = "UEFA" | "FIFA" | "PZPN" | "ZPN" | "towarzyski";

export interface WarunkiUbioru {
  /** temperatura powietrza na początku meczu (°C) — generatorPogody */ temp: number;
  opad?: Opad; /** wiatr m/s */ wiatr?: number;
  /** organizator rozgrywek (zasady skarpet, znaczników) */ organizator?: Organizator;
  /** klucz meczu/dnia (determinizm kontroli i drobnych zdarzeń) */ klucz?: string;
  /** szczebel rozgrywek (buty w niższych ligach) i nawierzchnia (korki AG/TF na sztucznej) — kompletMeczowy/getry.ts */ poziom?: number; nawierzchnia?: "naturalna" | "sztuczna";
  /** nisko stojące, oślepiające słońce (pogodaUbioruMeczu: pogodnie, wysokość słońca 2–35°) — bramkarz może założyć czapkę z daszkiem (IFAB 4.4) */ slonceNisko?: boolean;
  /** 2.2.0: mecz w hali — bramkarz futsalu bywa w długich spodniach niezależnie od temperatury (parady na parkiecie) */ hala?: boolean;
}
export interface StrojUbioru {
  koszulka: string; dodatek: string; wzor?: string; spodenki: string; getry: string;
  /** 1.6.3: producent strojów klubu (umowa) — marka odzieży klubowej i rękawiczek zimowych zawodników */ producent?: string;
  /** dolna część spodenek, gdy inna niż główny kolor (lamówka na dole) */ spodenkiDol?: string;
  /** dolna część getra (widoczna nad butem), gdy inna */ getryDol?: string;
  /** dominujący kolor rękawa, gdy inny niż wynika z wzoru (wzorStroju: wyglad.rekawy.kolor) — termo zawsze w tym kolorze */ rekaw?: string;
}
export interface OsobaUbioru { id: string; wiek?: number; dna?: number; nazwisko?: string; /** 1.6.3: imię i numer — personalizacja rzepu rękawic bramkarskich */ imie?: string; numer?: number; /** wzrost (cm) — rozmiar ochraniaczy; brak = typowy dla wieku z DNA */ wzrost?: number; /** kraj pochodzenia (kod jak w danych gry: POL, ESP, BRA…) — przyzwyczajenie do klimatu */ kraj?: string }

export type RodzajWierzchu = "parka" | "kurtka" | "przeciwdeszczowa" | "bluza" | "bezrekawnik" | "znacznik";
export interface Wierzch { /** 1.6.3: warstwa pod znacznikiem (znacznik zawsze na wierzchu — w chłodzie na bluzie/kurtce, nie zamiast nich) */ pod?: { rodzaj: "bluza" | "kurtka" | "przeciwdeszczowa"; kolor: string } | null; /** 1.6.3 / 2.11.1: marka odzieży — zawsze aktualny producent z umowy klubu */ marka?: string; /** 2.2.0 (RZ1): nazwa klubu na plecach kurtki ławki */ nazwa?: string; rodzaj: RodzajWierzchu; kolor: string; /** kolor wykończenia (zamek, lamówka, kaptur) */ dodatek: string; herb: boolean; /** długość: do pół uda (parka do kolan) */ dlugi: boolean; rekaw: "dlugi" | "brak" }
export type DlugoscLajkr = "krotkie" | "udo" | "kolano" | "lydka"; // „kolano” i „łydka” (zapisy) = pełne legginsy do kostki pod skarpetą (1.6.3)
export interface Ubior {
  rola: RolaUbioru;
  /** P21: `wpuszczona` — koszulka w spodenkach (true) albo na wierzchu (wybór z kreatora albo nawyk z DNA) */
  koszulka: { kolor: string; rekaw: "krotki" | "dlugi"; kolorRekawa: string; wpuszczona: boolean };
  /** P21: tejpy (kreator): kostki — taśma na skarpecie w kolorze skarpety (Przepis 4), nadgarstki i palce — biała taśma na skórze;
   *  pod długim rękawem / rękawiczkami niewidoczne (`tejpyWidoczne`) */ tejpy: WyborTejpow | null; tejpyWidoczne: boolean;
  /** P21: własna opaska na ramię (kreator): czarna albo w barwach klubu; w rozgrywkach UEFA — brak (czysty strój) */ opaskaRamie: "czarna" | "barwy" | null;
  /** kroj: okrągły dekolt (wystaje kilka mm nad kołnierzem) albo golf (wysoki kołnierz pod szyją) — łatka 1.6.2 */ termo: { kolor: string; kroj?: KrojTermo; /** 1.6.3: producent z umowy klubu */ marka?: string } | null;
  lajkry: { kolor: string; dlugosc: DlugoscLajkr; /** 1.6.3: producent z umowy klubu */ marka?: string } | null;
  spodnieBramkarza: { kolor: string; /** 2.1.11: producent z umowy klubu (jak termo i lajkry) */ marka?: string } | null;
  rekawiczki: { kolor: string; bramkarskie: boolean; /** 1.6.3: pasek mankietu */ akcent?: string; /** lateks wnętrza dłoni */ dlon?: string; /** napis na rzepie (personalizacja z DNA; null — tylko logo marki) */ napis?: string | null; /** 1.6.3: marka (znak zawsze na rękawicy) */ marka?: string; /** 2.2.0: krój i detale pary z rejestru (bramkarskie) */ kroj?: import("../generatorKorkow/akcesoria").KrojRekawic; detale?: import("../generatorKorkow/akcesoria").DetaleRekawic;
    /** 1.6.3: model z linii marki, wzór silikonowego chwytu (0–7), kolor chwytu, odcisk pary */ model?: string; chwyt?: number; kolorChwytu?: string; odcisk?: string } | null;
  /** czapka z daszkiem bramkarza w razącym słońcu (IFAB Prawo 4.4: bramkarz może nosić czapkę; miękka, bez twardych elementów);
   *  1.19 C: czapka zimowa (dzianina) w mrozie — z nawyku zawodnika, czarna (Przepis 4.4: nakrycie głowy czarne albo w głównym
   *  kolorze koszulki, cała drużyna ten sam kolor) */ czapka: { kolor: string; rodzaj?: "daszek" | "zimowa" } | null;
  /** bezStopy — getr cięty nad kostką (nawyk z DNA, kompletMeczowy/getry.ts: skarpetyZawodnika) */ getry: { kolor: string; bezStopy: boolean; tasma: string | null };
  /** skarpeta antypoślizgowa: widoczna pod getrem ciętym (styl „ciete”), przy klasycznych getrach ukryta w bucie; `kolor` — widoczny
   *  (skarpeta albo taśma na niej), `wlasny` — kolor samej skarpety, `tasma` — owinięta taśmą w kolorze getra (przepis ligi) */
  skarpety: { kolor: string; antyposlizgowe: true; widoczne: boolean; zasada: string; styl: StylSkarpet; wlasny: string; tasma: boolean;
    /** 2.1.14: marka skarpety = marka butów z osobistej umowy (nogi.buty.marka), nie producent strojów klubu */ marka?: string };
  komin: false;
  /** 2.1.14: bandaż na rękach (nawyk/wybór — generatorKorkow.bandazOsoby): BEZ marki (`marka: null`), kolor warstwy termo
   *  (kolorBielizny: kolor główny koszulki); `widoczny` — akcesoria.zakresBandaza: długi rękaw / rękawice nie zakrywają go w całości */
  bandaz: (BandazRak & { kolor: string; marka: null; widoczny: boolean }) | null;
  /** komin dozwolony TYLKO poza grą (ławka, rozgrzewka w mrozie) — na boisku zakaz (IFAB 2011) */ kominNaLawce?: boolean;
  /** getry (wariant), taśma, nagolenniki, buty — kompletMeczowy/getry.ts */ nogi?: NogiZawodnika;
  /** 2.2.0: sędzia — getr gładki (bez ochraniacza i opaski), długie lajkry w chłodzie widoczne pod spodenkami */ sedzia?: true;
  /** numery/nazwiska drużyny wg szczebla (kompletMeczowy/nadruki.ts) — gdy znane z budowy stroju meczu */ nadruki?: NadrukiDruzyny;
  /** 2.2.0: maska ochronna po złamaniu nosa (nadaje scena z maskaZawodnika — zależy od dnia gry) */ maska?: import("./maska").MaskaOchronna | null;
  /** wierzch rezerwowego (parka/kurtka/przeciwdeszczowa/bluza/bezrękawnik, z herbem) albo znacznik na rozgrzewce */ wierzch: Wierzch | null;
  /** drobiazgi na ławce: ręcznik i bidon w upale, koc w mrozie */ akcesoria: ("recznik" | "bidon" | "koc")[];
  /** preferencja zawodnika (dla opisu): zmarzluch / twardziel / zwykly */ typ: "zmarzluch" | "twardziel" | "zwykly";
  /** nawyk rękawa (stały z DNA) */ nawyk?: NawykRekawa;
  /** 1.19 C: nawyki zimowe (stałe z DNA): czapka w mrozie, rękawiczki już w chłodzie */ nawykiZimowe?: NawykiZimowe;
  uwagi: string[];
}

// ————————————————————————————— pomocnicze —————————————————————————————
/** Liczba 0..1 stała dla osoby i cechy (nigdy losowanie per klatka). */
const u = (osoba: OsobaUbioru, cecha: string) => (h32(`${osoba.dna ?? ""}:${osoba.id}:${cecha}`) % 10000) / 10000;
export const BIALA_SKARPETA = "#f4f4f4";
/** 1.19 C: kolor czapki zimowej zawodnika na boisku — czarna (Przepis 4.4 dopuszcza czarną albo w kolorze koszulki; jedna dla drużyny). */
export const CZAPKA_ZIMOWA_ZAWODNIKA = "#111111";

/** Główny kolor rękawa koszulki meczowej (wzór „rekaw” — rękawy w kolorze dodatkowym; połówki — umownie kolor główny). */
/** Kolor rękawa koszulki meczowej (malowanie rękawów, naszywki, mankiet): wyglad.rekawy → wzór „rękaw”/„połówki” → kolor główny. */
export function kolorRekawa(st: StrojUbioru): string { return st.rekaw ?? (st.wzor === "rekaw" || st.wzor === "polowki" ? st.dodatek : st.koszulka); }

/** Kolory „bielizny” meczowej kompletu — JEDNO źródło w całej grze (mecz 3D, okno 360°, zdjęcie drużyny, ceremonie, kadry, sędziowie):
 *  • termo = kolor główny koszulki (zasada gracza 16.12 — także przy rękawach w innej barwie);
 *  • lajkry = kolor główny spodenek (zasada gracza 16.12 — nigdy kolor lamówki/dołu spodenek);
 *  • skarpeta antypoślizgowa i taśma = kolor dołu getra (UEFA 42.01c; IFAB 4.2) — polecenie gracza: w całej grze.
 *  Deterministyczne z samego kompletu: cała drużyna i każdy mecz w tym komplecie — te same kolory. */
export function kolorBielizny(st: StrojUbioru): { termo: string; lajkry: string; skarpety: string; tasma: string } {
  // ZASADA GRACZA (16.12, bezwzględna): koszulka termoaktywna ZAWSZE w kolorze głównym koszulki, lajkry (krótkie i długie)
  // ZAWSZE w kolorze głównym spodenek — nigdy kolor lamówki, dołu spodenek ani rękawa. Jedno źródło dla całej gry.
  return { termo: st.koszulka, lajkry: st.spodenki, skarpety: st.getryDol ?? st.getry, tasma: st.getry };
}
/** Kolor lajkr / spodenek spodnich: zawsze główny kolor spodenek (zasada gracza 16.12). */
export function kolorLajkr(st: StrojUbioru): string { return kolorBielizny(st).lajkry; }
/** Kolor widocznej skarpety pod getrem bez stopy: UEFA — kolor dolnej części getra (42.01c.ii), poza UEFA — biała antypoślizgowa. */
export function kolorSkarpety(st: StrojUbioru, w: Pick<WarunkiUbioru, "organizator" | "poziom">): { kolor: string; zasada: string } {
  // UEFA Equipment Regulations art. 42.01c: skarpeta/taśma w kolorze części getra, na którą ją nałożono; IFAB Prawo 4.2 — materiał
  // na zewnątrz getra w kolorze części, którą zakrywa. Łatka 1.4 (zgłoszenie gracza): UEFA/FIFA i szczeble centralne PZPN — kolor
  // getra (albo taśma w tym kolorze); ligi ZPN i sparingi — dowolność (kolor z nawyku zawodnika: kompletMeczowy/getry.ts).
  if (w.organizator === "UEFA") return { kolor: st.getryDol ?? st.getry, zasada: "w pucharach europejskich widoczna skarpeta w kolorze dolnej części getra" };
  if (przepisKoloruSkarpet(w)) return { kolor: st.getryDol ?? st.getry, zasada: "widoczna skarpeta antypoślizgowa w kolorze dołu getra albo owinięta taśmą w tym kolorze" };
  return { kolor: st.getryDol ?? st.getry, zasada: "skarpeta antypoślizgowa w kolorze getra (Przepis 4 obowiązuje też w ligach okręgowych)" };
}

/** Klimat pochodzenia: zawodnicy z ciepłych krajów marzną wcześniej (+°C do progu warstw), z mroźnych — później. */
const KRAJE_CIEPLE = new Set(["ESP", "POR", "ITA", "GRE", "CYP", "MLT", "TUR", "ISR", "BRA", "ARG", "URU", "COL", "VEN", "ECU", "PER", "CHI", "PAR", "BOL", "MEX", "CRC", "PAN", "HON", "JAM", "HAI", "CUB", "USA", "NGA", "GHA", "CIV", "SEN", "CMR", "MLI", "GUI", "GAM", "BFA", "TOG", "BEN", "COD", "CGO", "GAB", "ANG", "ZAM", "ZIM", "RSA", "KEN", "ETH", "MAR", "ALG", "TUN", "EGY", "CPV", "GNB", "MOZ", "AUS", "JPN", "KOR", "IRN", "IRQ", "KSA", "QAT", "UAE"]);
const KRAJE_MROZNE = new Set(["FIN", "NOR", "SWE", "ISL", "EST", "LVA", "LTU", "RUS", "BLR", "UKR", "KAZ", "CAN", "FRO", "GEO", "ARM"]);
export function przesuniecieKlimatu(kraj: string | undefined): number { const k = (kraj ?? "").toUpperCase(); return KRAJE_CIEPLE.has(k) ? 3 : KRAJE_MROZNE.has(k) ? -2 : 0; }

/** Krój koszulki termoaktywnej (łatka 1.6.2): golf częściej w mrozie i u bramkarzy (stoją, marzną szyja i kark), okrągły dekolt
 *  u reszty. Stały dla osoby w danych warunkach (u z DNA) — ten sam zawodnik w tym samym chłodzie zawsze w tym samym kroju.
 *  Golf w kolorze rękawa jak całe termo (IFAB Przepis 4: bielizna w głównym kolorze rękawa koszulki). */
export type KrojTermo = "okragly" | "golf";
export function krojTermo(o: OsobaUbioru, temp: number, bramkarz = false): KrojTermo {
  const p = (temp < 0 ? 0.42 : temp < 5 ? 0.28 : 0.14) + (bramkarz ? 0.2 : 0);
  return u(o, "termoGolf") < p ? "golf" : "okragly";
}

/** Nawyk zawodnika (stały, z DNA): część ZAWSZE gra w długim rękawie (poza upałem), część woli termo pod krótkim, część
 *  w długim rękawie meczówki, „twardziele” zostają w krótkim mimo chłodu. Rozpoznawalny w każdym meczu. */
export type NawykRekawa = "zawszeDlugi" | "dlugiRekaw" | "termo" | "krotkiMimoChlodu";
export function nawykRekawa(o: OsobaUbioru): NawykRekawa {
  const wyb = wyborSprzetu(o.dna).rekaw; // edytor: krótki zawsze, długi, termo pod krótkim (brak = nawyk z DNA)
  if (wyb === "krotki") return "krotkiMimoChlodu"; if (wyb === "dlugi") return "zawszeDlugi"; if (wyb === "termo") return "termo";
  const x = u(o, "nawykRekawa");
  if (x < 0.06) return "zawszeDlugi";
  if (typZawodnika(o) === "twardziel") return "krotkiMimoChlodu";
  return u(o, "dlugiCzyTermo") < 0.45 ? "dlugiRekaw" : "termo";
}

/** P21: koszulka w spodenkach (wpuszczona) albo na wierzchu — wybór z kreatora, bez wyboru nawyk z DNA (~30% wpuszcza). */
export function koszulkaWpuszczona(o: OsobaUbioru): boolean {
  const w = wyborSprzetu(o.dna).koszulka; if (w) return w === "wSpodenkach";
  return u(o, "koszulkaWsp") < 0.3;
}

/** 1.19 C: nawyki zimowe zawodnika (stałe z DNA, jak nawyk rękawa): kto zakłada czapkę w mrozie, kto rękawiczki już w chłodzie. */
export interface NawykiZimowe { czapka: boolean; rekawiczkiWczesnie: boolean }
export function nawykiZimowe(o: OsobaUbioru): NawykiZimowe {
  const t = typZawodnika(o), k = przesuniecieKlimatu(o.kraj);
  return { czapka: u(o, "czapkaZim") < (t === "zmarzluch" ? 0.55 : t === "twardziel" ? 0 : 0.07 + (k > 0 ? 0.12 : 0)), rekawiczkiWczesnie: t !== "twardziel" && u(o, "rekWcz") < (t === "zmarzluch" ? 0.5 : 0.05 + (k > 0 ? 0.15 : 0)) };
}

/** Typ zawodnika (stały): ~12% „zmarzluchów” (długi rękaw / termo już od ~15°C), ~10% „twardzieli” (warstwy dopiero w mrozie). */
export function typZawodnika(o: OsobaUbioru): Ubior["typ"] { const x = u(o, "typ"); return x < 0.12 ? "zmarzluch" : x > 0.9 ? "twardziel" : "zwykly"; }

/** Odczuwalny „chłód” do progów: deszcz i wiatr obniżają (deszcz −3°C, wiatr −0,5°C za każdy m/s ponad 4). */
export function temperaturaOdczuwalna(w: WarunkiUbioru): number {
  return w.temp - (w.opad === "deszcz" ? 3 : w.opad === "snieg" ? 2 : 0) - Math.max(0, (w.wiatr ?? 0) - 4) * 0.5;
}

/** Kolor wierzchu rezerwowych (parki, kurtki) — barwy klubu; przy jasnej koszulce wariant w kolorze dodatkowym (kurtki ławkowe
 *  bywają ciemne — brud, deszcz), wykończenie drugim kolorem klubu. Herb na piersi (UEFA 44.02: ≤100 cm²). */
export function kolorWierzchu(st: StrojUbioru): { kolor: string; dodatek: string } {
  const jasna = jasnosc(st.koszulka) > 0.75;
  return jasna ? { kolor: st.dodatek, dodatek: st.koszulka } : { kolor: st.koszulka, dodatek: roznica(st.dodatek, st.koszulka) > 90 ? st.dodatek : "#f2f2f2" };
}
/** Wierzch rezerwowego wg pogody: mróz → parka do kolan, chłód → kurtka (część w bluzach), deszcz → przeciwdeszczowa,
 *  umiarkowanie → bluza / bezrękawnik, upał (≥24°C) → sama koszulka meczowa (ręcznik, bidon). Deterministyczne z osoby. */
export function wierzchRezerwowego(osoba: OsobaUbioru, w: WarunkiUbioru, st: StrojUbioru): Wierzch | null {
  const T = temperaturaOdczuwalna(w), k = kolorWierzchu(st), x = u(osoba, "wierzch");
  const mw = markaOdziezyKlubu(osoba, w, st);
  const w0 = (rodzaj: RodzajWierzchu, dlugi: boolean, rekaw: Wierzch["rekaw"] = "dlugi"): Wierzch => ({ rodzaj, kolor: k.kolor, dodatek: k.dodatek, herb: true, dlugi, rekaw, ...mw });
  if (w.temp >= 24) return null;
  if (T < 4) return x < 0.85 ? w0("parka", true) : w0("kurtka", false);
  if (w.opad === "deszcz" || w.opad === "snieg") return x < 0.7 ? w0("przeciwdeszczowa", false) : w0("parka", true);
  if (T < 10) return x < 0.55 ? w0("kurtka", false) : x < 0.85 ? w0("parka", true) : w0("bluza", false);
  // 2.2.0: pikowany bezrękawnik tylko w chłodzie; w ciepły wieczór najwyżej cienka bluza (dawniej co trzeci siedział w pikowanym także przy 20 °C). MODEL: progi
  if (T < 14) return x < 0.6 ? w0("bluza", false) : w0("bezrekawnik", false, "brak");
  if (T < 17) return x < 0.6 ? w0("bluza", false) : null;
  return T < 20 && x < 0.2 ? w0("bluza", false) : null;
}
/** Znacznik na rozgrzewkę: kontrast do koszulki; w UEFA bez fluorescencyjnej żółci i pomarańczu (art. 47.04). */
export function kolorZnacznika(st: StrojUbioru, w: Pick<WarunkiUbioru, "organizator">): string {
  const kand = w.organizator === "UEFA" ? ["#1e88e5", "#2e7d32", "#6a1b9a", "#c62828", "#37474f"] : ["#d4ff1e", "#ff6d00", "#1e88e5", "#ff3d8b"];
  return kand.find((k) => roznica(k, st.koszulka) > 220 && roznica(k, st.dodatek) > 120) ?? kand[0];
}

/** 1.6.3: zasada znaczników rozgrzewki (rezerwowi rozgrzewający się W TRAKCIE meczu; przed meczem i w przerwie drużyna ma koszulki
 *  rozgrzewkowe — bez znaczników). Znacznik nie jest „letni”: obowiązuje cały rok, a w chłodzie zakłada się go NA bluzę/kurtkę.
 *  • UEFA/FIFA (Equipment Regulations art. 47) i rozgrywki PZPN szczebla centralnego (Ekstraklasa–III liga, regulaminy rozgrywek):
 *    zawsze — kolor inny niż obu drużyn, bramkarzy i sędziów (znacznikMeczu);
 *  • ZPN (IV liga i niżej) i sparingi: regulaminy wymagają „znaczników odróżniających” — 2.11.1: każdy klub ma komplet (zasada 1:1). */
export interface ZasadaZnacznika { znacznik: boolean; pod: Wierzch["pod"]; powod: string }
export function zasadaZnacznika(w: Pick<WarunkiUbioru, "temp" | "opad" | "organizator" | "poziom">, kluczKlubu: string, kolorPod = "#2b2f36"): ZasadaZnacznika {
  const org = w.organizator, poz = w.poziom ?? (org === "ZPN" ? 6 : 1);
  const centralne = org === "UEFA" || org === "FIFA" || (org === "PZPN" && poz <= 4);
  // 2.11.1 (zasada 1:1): KAŻDY klub (Ekstraklasa…klasa C, sparing) ma komplet znaczników w marce producenta — bez wyjątków
  void kluczKlubu; const ma = true;
  const T = w.temp;
  const pod: Wierzch["pod"] = w.opad === "deszcz" || w.opad === "snieg" ? { rodzaj: "przeciwdeszczowa", kolor: kolorPod } : T < 10 ? { rodzaj: "kurtka", kolor: kolorPod } : T < 18 ? { rodzaj: "bluza", kolor: kolorPod } : null;
  const powod = centralne ? `obowiązkowe znaczniki (${org === "PZPN" ? "regulamin rozgrywek PZPN" : `przepisy ${org}`})` : ma ? (org === "towarzyski" ? "sparing — znaczniki na prośbę sędziego" : "regulamin ZPN — znaczniki odróżniające") : "klub bez kompletu znaczników — rozgrzewka w bluzie treningowej";
  return { znacznik: ma, pod, powod };
}

// ————————————————————————————— główna funkcja —————————————————————————————
/** Pełny ubiór osoby w danych warunkach i stroju. Deterministyczny: ta sama osoba + warunki + strój = ten sam wynik. */
/** 1.6.3: personalizacja paska na rzep rękawic bramkarskich — z DNA, stała: imię ALBO nazwisko (wielkie litery, pisownia z bazy,
 *  z diakrytykami). Przepisy: bez treści politycznych i obraźliwych — tylko imię/nazwisko. Bez napisu (samo logo marki): ~12%
 *  w Ekstraklasie i za granicą, ~20% w I–III lidze, ~32% w IV lidze i klasach A–C (średnio ok. 20%). */
/** 1.6.3: marka odzieży klubowej (rękawiczki zimowe, termo…) = producent strojów z umowy klubu; bez danych — stały gigant z barw. */
export function producentOdziezy(st: StrojUbioru): string {
  if (st.producent) return st.producent;
  const s = MARKI.filter((m) => (m as { strojowa?: boolean }).strojowa), g = s.length ? s : MARKI.filter((m) => m.segment === "premium");
  return g[h32(`prod|${st.koszulka}|${st.dodatek}`) % g.length].nazwa;
}
/** 1.6.3 / 2.11.1: marka odzieży treningowej/ławkowej osoby — ZAWSZE aktualny producent z umowy sprzętowej klubu
 *  (każda liga, rezerwy, juniorzy, kadry, UEFA; mecz, trening, ławka, sztab, menedżer). Bez wyjątku „starszej kolekcji”. */
export function markaOdziezyKlubu(_osoba: OsobaUbioru, _w: Pick<WarunkiUbioru, "poziom">, st: StrojUbioru): { marka: string } {
  return { marka: producentOdziezy(st) };
}
/** 2.2.0 (zasada gracza 29.12): na rzepie ZAWSZE imię albo nazwisko bramkarza — stały wybór z DNA (nazwisko ~2/3). Dawne inicjały i puste rzepy
 *  wycofane. Pełny napis z polskimi znakami; długi zwęża rysownik tekstury (bielizna3d), nie jest ucinany. */
export type RodzajRzepu = "nazwisko" | "imie";
export function rodzajRzepu(o: OsobaUbioru): RodzajRzepu {
  const im = !!(o.imie ?? "").trim(), naz = !!(o.nazwisko ?? "").trim();
  return im && (!naz || u(o, "rzepTyp") < 0.35) ? "imie" : "nazwisko";
}
export function napisRzepu(o: OsobaUbioru, _poziom?: number): string | null {
  const t = (rodzajRzepu(o) === "imie" ? o.imie : o.nazwisko ?? "")?.trim().replace(/\s+/g, " "); return t ? t.toLocaleUpperCase("pl") : null;
}
export function ubiorZawodnika(osoba: OsobaUbioru, w: WarunkiUbioru, st: StrojUbioru, rola: RolaUbioru = "pole"): Ubior {
  const T = temperaturaOdczuwalna(w);
  const typ = typZawodnika(osoba);
  const wiek = osoba.wiek ?? 25;
  const br = rola === "bramkarz" || rola === "rezerwowyBramkarz";
  const uwagi: string[] = [];
  // przesunięcie progu: zmarzluch +6°C, twardziel −8°C, weteran (31+) +2°C, młodzieżowiec (≤20) −1°C
  const T0 = T - (typ === "zmarzluch" ? 6 : typ === "twardziel" ? -8 : 0) - (wiek >= 31 ? 2 : wiek <= 20 ? -1 : 0) - przesuniecieKlimatu(osoba.kraj);
  const nawyk = nawykRekawa(osoba), nz = nawykiZimowe(osoba), wyb = wyborSprzetu(osoba.dna), wybR = wyb.rekaw;
  const upal = w.temp >= 30;
  const kr = kolorRekawa(st), kt = kolorBielizny(st).termo;
  // ——— warstwa na ręce: długi rękaw koszulki meczowej albo termo pod krótkim ———
  let rekaw: "krotki" | "dlugi" = "krotki"; let termo: Ubior["termo"] = null;
  const pWarstwy = upal ? 0 : T0 < 0 ? 1 : T0 < 5 ? 0.9 : T0 < 10 ? 0.4 : T0 < 14 ? 0.08 : 0;
  // 2.2.0 hala: bramkarz futsalu najczęściej w krótkiej koszulce na ciasnym długim termo (nagrania futsalu), reszta w długim rękawie albo krótkim; udziały MODEL.
  // Termo w kolorze koszulki, jeden kolor (FIFA Futsal Laws of the Game 2025-26, Law 4 pkt 3 „Undershirts”)
  if (br && w.hala) { const x = u(osoba, "brRekaw"); rekaw = x < 0.3 ? "dlugi" : "krotki"; if (x >= 0.3 && x < 0.85) termo = { kolor: kt }; }
  else if (br) { rekaw = !upal && (T0 < 22 || u(osoba, "brRekaw") < 0.35) && u(osoba, "brRekaw") < 0.85 ? "dlugi" : "krotki"; if (rekaw === "krotki" && pWarstwy > 0 && u(osoba, "warstwa") < pWarstwy) termo = { kolor: kt }; }
  else if (wybR === "krotki") { /* P21: wybór gracza „krótki zawsze” — bez długiego rękawa i bez termo */ }
  else if (wybR === "dlugi" && !upal) rekaw = "dlugi"; // P21: wybór gracza — długi rękaw (poza upałem)
  else if (wybR === "termo" && !upal && w.temp < 24) termo = { kolor: kt }; // P21: wybór gracza — termo pod krótkim (poza ciepłymi dniami)
  else if (nawyk === "zawszeDlugi" && !upal && w.temp < 20) rekaw = "dlugi"; // „zawsze w długim” — rozpoznawalny nawyk (poza ciepłymi dniami)
  else if (u(osoba, "warstwa") < pWarstwy) { if (nawyk === "dlugiRekaw" || (nawyk === "krotkiMimoChlodu" && T0 < -4)) rekaw = "dlugi"; else termo = { kolor: kt }; }
  // twarda zasada: termo z długim rękawem WYKLUCZA długi rękaw meczówki (na termo zawsze krótki rękaw)
  if (termo) { rekaw = "krotki"; termo.kroj = krojTermo(osoba, T, br); }
  if (termo) uwagi.push(`koszulka termoaktywna${termo.kroj === "golf" ? " z golfem" : ""} w kolorze rękawa (${kr})`); // IFAB 4.3
  // ——— lajkry: krótkie u części zawodników zawsze (wygoda/mięśnie), dłuższe w chłodzie ———
  let lajkry: Ubior["lajkry"] = null;
  const kl = kolorLajkr(st);
  // polecenie gracza (9.12): KAŻDY zawodnik meczowy ma pod spodenkami krótkie spodenki termoaktywne (lajkry) w kolorze spodenek;
  // dłuższe dopiero w chłodzie/mrozie; wyjątek — bramkarz w długich spodniach (niżej)
  const meczowy = rola === "pole" || rola === "bramkarz" || rola === "rezerwowy" || rola === "rezerwowyBramkarz" || rola === "rozgrzewka";
  const pLajkr = meczowy ? 1 : upal ? 0.05 : T0 < 0 ? 1 : T0 < 5 ? 0.95 : T0 < 10 ? 0.6 : 0.3;
  if (u(osoba, "lajkry") < pLajkr) {
    const d = u(osoba, "lajkryDl");
    const dl: DlugoscLajkr = upal ? "krotkie" : T0 < 0 ? (d < 0.6 ? "lydka" : "kolano") : T0 < 5 ? (d < 0.3 ? "lydka" : d < 0.8 ? "kolano" : "udo") : T0 < 10 ? (d < 0.25 ? "kolano" : d < 0.6 ? "udo" : "krotkie") : (d < 0.15 && T0 < 18 ? "udo" : "krotkie");
    lajkry = { kolor: kl, dlugosc: dl };
  }
  // ——— bramkarz: spodnie dresowe w mrozie (IFAB 4.4) ———
  // 2.2.0 hala: spodnie dozwolone (FIFA Futsal Laws of the Game 2025-26, Law 4: „Goalkeepers may wear trousers”) — nawyk 40% osób (MODEL)
  const spodnieBramkarza = br && !upal && (w.hala ? u(osoba, "brSpodnie") < 0.4 : T0 < 3 && u(osoba, "brSpodnie") < 0.45) ? { kolor: kl } : null;
  if (spodnieBramkarza) { lajkry = null; uwagi.push("bramkarz w spodniach dresowych"); } // IFAB 4.4
  // ——— rękawiczki ———
  let rekawiczki: Ubior["rekawiczki"] = null;
  // kolor rękawiczek dobierany niżej (po wierzchu rezerwowego): zawsze wyraźnie inny niż widoczny rękaw / termo / rękaw bluzy
  const rekBr = br && rola !== "rezerwowyBramkarz" ? rekawiceZRejestru({ id: osoba.id, dna: osoba.dna, wiek: osoba.wiek, poziom: w.poziom, bramkarz: true }, { sezon: czasSprzetu().sezon }) : null; // generatorKorkow: marka, krój i kolor rękawic z DNA
  if (rekBr) rekawiczki = { kolor: rekBr.kolor, bramkarskie: true, akcent: rekBr.akcent, dlon: rekBr.dlon, napis: napisRzepu(osoba, w.poziom), marka: rekBr.marka.nazwa, kroj: rekBr.kroj, detale: rekBr.detale };
  else if (wyb.rekawiczki !== "nigdy") { // P21: „nigdy” — bez rękawiczek w każdej pogodzie; „od jesieni” — już od chłodu (< 14°C odczuwalnie)
    const pR = upal ? 0 : T0 < 0 ? 0.85 : T0 < 5 ? 0.6 : T0 < 10 ? 0.22 : 0;
    if (u(osoba, "rekawiczki") < pR || (nz.rekawiczkiWczesnie && !upal && T0 < 12) || (wyb.rekawiczki === "jesien" && !upal && T < 14)) rekawiczki = { kolor: "#111111", bramkarskie: false, marka: producentOdziezy(st) }; }
  // ——— czapka bramkarza: razące niskie słońce, bez opadu; nawyk z DNA (~70% bramkarzy ją zakłada), kolor stroju bramkarskiego albo czarna ———
  let czapka: Ubior["czapka"] = br && rola === "bramkarz" && w.slonceNisko && !w.opad && u(osoba, "czapka") < 0.7 ? { kolor: u(osoba, "czapkaKol") < 0.6 ? "#111111" : st.koszulka, rodzaj: "daszek" } : null;
  if (czapka) uwagi.push("bramkarz w czapce z daszkiem (razące słońce)");
  // 1.19 C: czapka zimowa w mrozie (nawyk) — na boisku tylko czarna (jeden kolor całej drużyny), poza grą (ławka) też
  if (!czapka && !upal && T0 < 0 && nz.czapka && rola !== "portret") { czapka = { kolor: CZAPKA_ZIMOWA_ZAWODNIKA, rodzaj: "zimowa" }; uwagi.push("czapka zimowa (mróz)"); }
  // ——— getry cięte nad kostką + skarpety antypoślizgowe (nawyk z DNA, ta sama częstość na każdym szczeblu), taśma w kolorze getra ———
  const sk = kolorSkarpety(st, w);
  // getry (zrolowane / do kolana / nad kolano), taśma w kolorze getra (IFAB 4.2), nagolenniki (obowiązkowe), buty — kompletMeczowy/getry.ts
  const nogi = nogiZawodnika(osoba, { temp: w.temp, opad: w.opad, nawierzchnia: w.nawierzchnia, poziom: w.poziom, organizator: w.organizator }, st.getry, br, st.getryDol);
  const sz = nogi.skarpety;
  const tasma = nogi.tasma?.kolor ?? null;
  // ——— wierzch: rezerwowi i rozgrzewka ———
  let wierzch: Ubior["wierzch"] = null; const akcesoria: Ubior["akcesoria"] = [];
  if (rola === "rezerwowy" || rola === "rezerwowyBramkarz") {
    wierzch = wierzchRezerwowego(osoba, w, st);
    if (w.temp >= 24) akcesoria.push("bidon"); if (w.temp >= 27 && u(osoba, "recznik") < 0.6) akcesoria.push("recznik");
    if (T < 0 && u(osoba, "koc") < 0.55) akcesoria.push("koc");
  } else if (rola === "rozgrzewka") { // 1.6.3: zasadaZnacznika — znacznik cały rok (w chłodzie na bluzie/kurtce); w części klubów ZPN bez znaczników
    const zz = zasadaZnacznika(w, `${st.producent ?? ""}|${st.koszulka}|${st.dodatek}`, st.dodatek), kz = kolorZnacznika(st, w);
    wierzch = zz.znacznik ? { rodzaj: "znacznik", kolor: kz, dodatek: kz, herb: false, dlugi: false, rekaw: zz.pod ? "dlugi" : "brak", pod: zz.pod, marka: producentOdziezy(st) }
      : { rodzaj: zz.pod?.rodzaj ?? "bluza", kolor: st.dodatek, dodatek: st.koszulka, herb: true, dlugi: false, rekaw: "dlugi", marka: producentOdziezy(st) };
  }
  if (upal && (rola === "pole" || rola === "bramkarz")) uwagi.push("upał: bez warstw, przerwy na schłodzenie");
  if (rekawiczki) { // widoczne przy dłoni: rękaw koszulki (długi albo krótki), termo pod spodem, rękaw wierzchu (bluza, kurtka, parka)
    const widoczne = widocznePrzyDloni({ koszulka: { kolorRekawa: kr }, termo, wierzch });
    const wk = wyb.rekawiceKolor, pref = wk === "jaskrawe" ? ["#d7ff1f", "#ff7a00", "#00c8e6", "#ff2d6f"] : wk === "czarne" ? ["#111111"] : wk === "biale" ? ["#f2f2f2"] : wk === "barwy" ? [st.dodatek, st.koszulka] : [];
    // 2.2.0: para bramkarza jest stała — gdy wierzch zlewa się z rękawem, druga wersja TEGO SAMEGO modelu (wierzch i mankiet zamienione kolorami),
    // dopiero gdy i ona się zlewa — dawny dobór koloru
    // (kolor z kreatora zawodnika ma pierwszeństwo — jak dotąd)
    const pasuje = (c: string) => kontrastRekawiczek(c, widoczne) >= KONTRAST_REKAWICZEK, zam = rekBr && !pref.length && !pasuje(rekBr.kolor) ? (["mankiet", "czubki", "szew", "pasek"] as const).find((p) => pasuje(rekBr.detale[p])) : undefined;
    if (rekBr && zam) { rekawiczki.kolor = rekBr.detale[zam]; rekawiczki.detale = { ...rekBr.detale, [zam]: rekBr.kolor }; }
    else rekawiczki.kolor = rekBr ? kolorRekawicBramkarza(rekBr, widoczne, pref) : kolorRekawiczekPola(u(osoba, "rekKol"), widoczne, roznica(st.dodatek, kr) > 60 ? st.dodatek : st.koszulka);
    if (!rekBr) { // 1.6.3: zimowe zawodnika — linia producenta stroju, wariant z DNA (model, ściągacz, silikonowy chwyt)
      const CH = ["#9e9e9e", "#e53935", "#fdd835", "#1e88e5", "#43a047", "#ffffff", "#111111", "#fb8c00", "#8e24aa", "#00acc1", "#d81b60", "#c0ca33"];
      const mdl = ["Termo", "Grip", "Thermo Pro", "Field", "Polar", "Warm Fit"][Math.floor(u(osoba, "rkModel") * 6)];
      rekawiczki.model = `${rekawiczki.marka} ${mdl}`; rekawiczki.chwyt = Math.floor(u(osoba, "rkChwyt") * 8);
      rekawiczki.kolorChwytu = CH[Math.floor(u(osoba, "rkChwytK") * CH.length)];
      rekawiczki.akcent = [st.dodatek, "#ffffff", "#8a8f96", "#111111", st.koszulka].find((x) => roznica(x, rekawiczki!.kolor) > 90) ?? "#8a8f96";
      rekawiczki.odcisk = `${rekawiczki.marka}|${mdl}|${rekawiczki.kolor}|${rekawiczki.akcent}|${rekawiczki.chwyt}|${rekawiczki.kolorChwytu}`;
    }
    if (rekBr && rekawiczki.akcent && roznica(rekawiczki.akcent, rekawiczki.kolor) < 60) rekawiczki.akcent = roznica(rekawiczki.kolor, "#111111") > 200 ? "#111111" : "#f2f2f2";
  }
  return {
    rola, koszulka: { kolor: st.koszulka, rekaw, kolorRekawa: kr, wpuszczona: koszulkaWpuszczona(osoba) },
    opaskaRamie: w.organizator === "UEFA" ? null : wyb.opaskaRamie ?? null,
    tejpy: wyb.tejpy ?? null, tejpyWidoczne: wyb.tejpy === "kostki" ? true : wyb.tejpy === "nadgarstki" ? rekaw !== "dlugi" : wyb.tejpy === "palce" ? !rekawiczki : wyb.tejpy === "udo" ? !lajkry || lajkry.dlugosc === "krotkie" : wyb.tejpy === "lydka", termo: termo && { ...termo, marka: producentOdziezy(st) }, lajkry: lajkry && { ...lajkry, marka: producentOdziezy(st) }, spodnieBramkarza: spodnieBramkarza && { ...spodnieBramkarza, marka: producentOdziezy(st) }, rekawiczki, czapka,
    getry: { kolor: st.getry, bezStopy: sz.styl === "ciete", tasma }, skarpety: { kolor: sz.kolor, antyposlizgowe: true, widoczne: sz.styl === "ciete", zasada: sk.zasada, styl: sz.styl, wlasny: sz.wlasny, tasma: sz.tasma, marka: nogi.buty.marka },
    bandaz: (() => { const b = bandazOsoby({ id: osoba.id, dna: osoba.dna, bramkarz: br }); return b ? { ...b, kolor: b.kolor ?? kolorBielizny(st).termo, marka: null, widoczny: !!zakresBandaza(b, { dlugiRekaw: rekaw === "dlugi", rekawiczki: !!rekawiczki }) } : null; })(),
    komin: false, kominNaLawce: (rola === "rezerwowy" || rola === "rezerwowyBramkarz") && T < 3 && u(osoba, "komin") < 0.45, wierzch, akcesoria, typ, nawyk, nawykiZimowe: nz, uwagi,
    nogi, nadruki: nadrukiZawodnika(osoba.id),
  };
}

/** Ubiór całej drużyny: lajkry i termo jednego koloru (z definicji kolorów stroju — tu dodatkowo wymuszone). */
export function ubiorDruzyny(osoby: { osoba: OsobaUbioru; rola: RolaUbioru; stroj?: StrojUbioru }[], w: WarunkiUbioru, st: StrojUbioru): Ubior[] {
  const out = osoby.map((x) => ubiorZawodnika(x.osoba, w, x.stroj ?? st, x.rola));
  const kl = kolorLajkr(st), kt = kolorBielizny(st).termo;
  for (const [i, x] of out.entries()) { if (osoby[i].stroj) continue; if (x.lajkry) x.lajkry.kolor = kl; if (x.termo) x.termo.kolor = kt; }
  return out;
}

// ————————————————————————————— zgodność i kontrola sędziego —————————————————————————————
export interface Naruszenie { czesc: "termo" | "lajkry" | "tasma" | "skarpety" | "komin" | "getry" | "czapka"; opis: string; zrodlo: string }

/** Naruszenia przepisów w ubiorze (pusta lista = przepisowo). */
export function zgodnoscZPrzepisami(ub: Ubior, st: StrojUbioru, w: WarunkiUbioru): Naruszenie[] {
  const n: Naruszenie[] = [];
  if (ub.termo && ub.termo.kolor.toLowerCase() !== kolorBielizny(st).termo.toLowerCase())
    n.push({ czesc: "termo", opis: `koszulka termoaktywna ${ub.termo.kolor} ≠ kolor koszulki ${kolorBielizny(st).termo}`, zrodlo: zrodloUbioru("ifab4") });
  if (ub.lajkry && ub.lajkry.kolor.toLowerCase() !== kolorLajkr(st).toLowerCase()) n.push({ czesc: "lajkry", opis: `lajkry ${ub.lajkry.kolor} ≠ spodenki ${kolorLajkr(st)}`, zrodlo: zrodloUbioru("ifab4") });
  if (ub.getry.tasma && ub.getry.tasma.toLowerCase() !== st.getry.toLowerCase()) n.push({ czesc: "tasma", opis: `taśma ${ub.getry.tasma} na getrze ${st.getry}`, zrodlo: zrodloUbioru("ifab4") });
  if (ub.termo && ub.koszulka.rekaw === "dlugi") n.push({ czesc: "termo", opis: "termo pod koszulką z długim rękawem (na termo — krótki rękaw)", zrodlo: zrodloUbioru("ifab4") });
  // widoczna skarpeta antypoślizgowa: w UEFA/FIFA i na szczeblach centralnych PZPN w kolorze dołu getra (albo zakryta taśmą w tym kolorze)
  if (ub.skarpety.widoczne && przepisKoloruSkarpet(w) && ub.skarpety.kolor.toLowerCase() !== (st.getryDol ?? st.getry).toLowerCase())
    n.push({ czesc: "skarpety", opis: w.organizator === "UEFA" ? "w UEFA widoczna skarpeta w kolorze getra" : `widoczna skarpeta antypoślizgowa w innym kolorze niż getry — trzeba ją owinąć taśmą w kolorze getrów`, zrodlo: zrodloUbioru("uefa42") });
  if (ub.komin) n.push({ czesc: "komin", opis: "komin zakazany", zrodlo: zrodloUbioru("ifabKomin") });
  if (ub.czapka?.rodzaj === "zimowa" && ub.czapka.kolor.toLowerCase() !== CZAPKA_ZIMOWA_ZAWODNIKA && ub.czapka.kolor.toLowerCase() !== st.koszulka.toLowerCase())
    n.push({ czesc: "czapka", opis: `czapka ${ub.czapka.kolor} — tylko czarna albo w kolorze koszulki`, zrodlo: zrodloUbioru("ifab4") });
  return n;
}

export interface ZdarzenieKontroli { kto: "sedzia" | "kierownik"; tekst: string; zawodnikId?: string; zrodlo: string }

/** Kontrola sprzętu przed meczem (IFAB 4.1: zawodnicy sprawdzani przed meczem, rezerwowi przed wejściem). Zwykle wszystko
 *  przepisowo (wiadomość kierownika); czasem (≈1 mecz na 14, z klucza meczu) ktoś wychodzi w czarnej termoaktywnej pod
 *  jasnym rękawem albo w taśmie innego koloru — sędzia każe zmienić przed gwizdkiem (IFAB 4.6). Deterministycznie. */
export function kontrolaUbioru(druzyna: { id: string; nazwisko?: string; ubior: Ubior }[], st: StrojUbioru, w: WarunkiUbioru, nazwaDruzyny = "drużyna"): ZdarzenieKontroli[] {
  const out: ZdarzenieKontroli[] = [];
  const kl = w.klucz ?? "mecz";
  const zbyt = druzyna.filter((x) => zgodnoscZPrzepisami(x.ubior, st, w).length > 0);
  for (const x of zbyt) out.push({ kto: "sedzia", zawodnikId: x.id, tekst: `Sędzia przy kontroli sprzętu: ${x.nazwisko ?? "zawodnik"} — ${zgodnoscZPrzepisami(x.ubior, st, w)[0].opis}; zmiana przed meczem.`, zrodlo: zrodloUbioru("ifab4") });
  const zWarstwami = druzyna.filter((x) => x.ubior.termo || x.ubior.lajkry);
  if (!zbyt.length && zWarstwami.length && h32(`${kl}:kontrola:${nazwaDruzyny}`) % 14 === 0) {
    const x = zWarstwami[h32(`${kl}:kto`) % zWarstwami.length];
    const czego = x.ubior.termo ? "czarnej koszulce termoaktywnej pod rękawem w innym kolorze" : "legginsach w kolorze innym niż spodenki";
    out.push({ kto: "sedzia", zawodnikId: x.id, tekst: `Sędzia przy kontroli w tunelu: ${x.nazwisko ?? "zawodnik"} wyszedł w ${czego} — musi się przebrać. Kierownik drużyny przynosi przepisową z torby.`, zrodlo: zrodloUbioru("ifab4") });
  } else if (!zbyt.length && przepisKoloruSkarpet(w) && druzyna.some((x) => x.ubior.skarpety.tasma) && h32(`${kl}:tasmaSkarpet:${nazwaDruzyny}`) % 6 === 0) {
    // smaczek z szatni: zawodnik gra w swoich białych/czarnych skarpetach antypoślizgowych — przy kontroli kierownik owija je taśmą
    // w kolorze getrów (IFAB 4.2; w Premier League i UEFA codzienność, u nas od Ekstraklasy po III ligę)
    const x = druzyna.filter((d) => d.ubior.skarpety.tasma)[h32(`${kl}:tasmaKto`) % druzyna.filter((d) => d.ubior.skarpety.tasma).length];
    out.push({ kto: "kierownik", zawodnikId: x.id, tekst: `Kierownik drużyny przy kontroli sprzętu: ${x.nazwisko ?? "zawodnik"} gra w swoich ${x.ubior.skarpety.wlasny.toLowerCase() === "#141414" ? "czarnych" : "białych"} skarpetach antypoślizgowych — owinęliśmy je taśmą w kolorze getrów, sędzia przepuścił.`, zrodlo: zrodloUbioru("ifab4") });
  } else if (!zbyt.length) {
    const ileC = druzyna.filter((x) => x.ubior.skarpety.styl === "ciete").length, scisle = przepisKoloruSkarpet(w);
    const ileT = druzyna.filter((x) => x.ubior.termo || x.ubior.koszulka.rekaw === "dlugi").length, ileL = druzyna.filter((x) => x.ubior.lajkry && x.ubior.lajkry.dlugosc !== "krotkie").length;
    out.push({ kto: "kierownik", tekst: `Kierownik drużyny: sędzia sprawdził sprzęt — wszystko przepisowo${ileT ? `, ${ileT} z długim rękawem/termo w kolorze rękawa` : ""}${ileL ? `, ${ileL} w dłuższych lajkrach w kolorze spodenek` : ""}, ${ileC ? `, ${ileC} w getrach ciętych nad kostką ze skarpetami antypoślizgowymi${scisle ? " w kolorze getrów" : ""}` : ""}.`, zrodlo: zrodloUbioru("ifab4") });
  }
  // ochraniacze (IFAB 4.2: obowiązkowe i zakryte getrem; PZPN — także u dzieci): wystający spod opuszczonej getry, zapomniane, stare
  for (const q of kontrolaOchraniaczy(druzyna.map((x) => ({ id: x.id, nazwisko: x.nazwisko, nogi: x.ubior.nogi })), { poziom: w.poziom, klucz: kl, temp: w.temp }))
    out.push({ kto: q.kto === "sedzia" ? "sedzia" : "kierownik", zawodnikId: q.zawodnikId, tekst: q.tekst, zrodlo: zrodloUbioru("ifab4") });
  return out;
}

/** Przerwy na schłodzenie / napój w upale (łatka 1.17): mecze FIFA/UEFA — ≥30°C po jednej przerwie na schłodzenie w każdej
 *  połowie (ok. 30. i 75. minuta), 3 min doliczane (IFAB 7.3, FIFA); rozgrywki PZPN/ZPN i mecze towarzyskie klubów — w ekstremalnym
 *  upale jedna przerwa na płyny w każdej połowie (ok. 30. i 75. minuta), najwyżej 1 minuta, tylko na wniosek kierowników drużyn
 *  (Postanowienia PZPN do Przepisów Gry 2026/27). Poniżej progu — napój tylko przy przerwie w grze. */
export function przerwaNaSchlodzenie(w: WarunkiUbioru): { minuty: number[]; czas: string; czasMin: number; naWniosek: boolean; rodzaj: "schlodzenie" | "napoj" | null; zrodlo: string } {
  const fifa = w.organizator === "FIFA" || w.organizator === "UEFA";
  if (w.temp >= 30 && fifa) return { minuty: [30, 75], czas: "3 min (doliczane)", czasMin: 3, naWniosek: false, rodzaj: "schlodzenie", zrodlo: `${zrodloUbioru("ifab7")}; ${zrodloUbioru("fifaChlodzenie")}` };
  if (w.temp >= 30) return { minuty: [30, 75], czas: "do 1 min na płyny (na wniosek kierowników, doliczane)", czasMin: 1, naWniosek: true, rodzaj: "napoj", zrodlo: `${zrodloUbioru("ifab7")}; ${zrodloUbioru("ppg26napoj")}` };
  if (w.temp >= 27) return { minuty: [], czas: "≤1 min na napój przy przerwie w grze", czasMin: 0, naWniosek: false, rodzaj: "napoj", zrodlo: zrodloUbioru("ifab7") };
  return { minuty: [], czas: "", czasMin: 0, naWniosek: false, rodzaj: null, zrodlo: zrodloUbioru("ifab7") };
}

export const NAZWA_WIERZCHU: Record<RodzajWierzchu, string> = { parka: "parka ławkowa", kurtka: "kurtka", przeciwdeszczowa: "kurtka przeciwdeszczowa", bluza: "bluza", bezrekawnik: "bezrękawnik", znacznik: "znacznik" };
/** Krótki opis ubioru (podpowiedź w UI). */
export function opisUbioru(ub: Ubior): string {
  const t: string[] = [];
  t.push(ub.koszulka.rekaw === "dlugi" ? "długi rękaw" : "krótki rękaw");
  t.push(ub.koszulka.wpuszczona ? "koszulka w spodenkach" : "koszulka na wierzchu");
  if (ub.tejpy) t.push(ub.tejpy === "kostki" ? "tejpy na kostkach" : ub.tejpy === "nadgarstki" ? "tejpy na nadgarstkach" : "tejpy na palcach");
  if (ub.termo) t.push(ub.termo.kroj === "golf" ? "termo z golfem pod spodem" : "termo pod spodem");
  // 2.1.26 [postac] (G47, podpis = obraz): od 2.1.18 (decyzja gracza 22.12) lajkry każdej długości kończą się z brzegiem nogawki
  // (three/bielizna3d.ciecieLajkr) — podpis „długie lajkry do kostki” przy gołym kolanie w oknie 360° był nieprawdą
  if (ub.lajkry) t.push(ub.lajkry.dlugosc === "krotkie" ? "krótkie lajkry" : "lajkry pod spodenkami");
  if (ub.spodnieBramkarza) t.push("spodnie bramkarskie");
  if (ub.maska) t.push(ub.maska.rodzaj === "czarna" ? "czarna maska ochronna" : "przezroczysta maska ochronna");
  if (ub.czapka) t.push(ub.czapka.rodzaj === "zimowa" ? "czapka zimowa" : "czapka z daszkiem (słońce)");
  if (ub.rekawiczki && !ub.rekawiczki.bramkarskie) t.push("rękawiczki");
  if (ub.nogi) t.push(ub.nogi.getry.wariant === "zrolowane" ? "getry zrolowane" : ub.nogi.getry.wariant === "nadKolano" ? "getry nad kolano" : "getry do kolana");
  if (ub.getry.tasma) t.push("taśma na getrach");
  if (ub.skarpety.styl === "ciete") t.push(ub.skarpety.tasma ? "skarpety antypoślizgowe pod taśmą" : `getry cięte, skarpety antypoślizgowe${ub.skarpety.wlasny.toLowerCase() === BIALA_SKARPETA ? " białe" : ub.skarpety.wlasny.toLowerCase() === "#141414" ? " czarne" : ""}`);
  if (ub.kominNaLawce) t.push("komin (tylko na ławce)");
  if (ub.wierzch) t.push(NAZWA_WIERZCHU[ub.wierzch.rodzaj]);
  return t.join(", ");
}
