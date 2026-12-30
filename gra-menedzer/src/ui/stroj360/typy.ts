// Podgląd stroju 360° — typy wspólne dla części bez three.js (Stroj360.tsx, StrojSvg) i leniwego kawałka 3D (Widok360.tsx, scena360.ts).
import type { Zawodnik } from "../../engine/types";
import type { StopyFP } from "../../engine/futsalPlaza/stroje";
import type { SponsorzyStroju } from "../sponsorzyStroju";
import type { EdycjaProjektu, NaszywkiProjektu, OpaskiProjektu, WygladKompletu } from "../three/wzorStroju";

/** Wygląd kompletu (jak StrojRysunek w StrojSvg — kolory, wzór, kołnierz, szczegóły z danych). */
export interface KitRysunek { baza: string; dodatek: string; wzor: string; wzorSvg?: string; spodenki?: string; getry?: string; kolnierz?: string; wyglad?: WygladKompletu; nazwa?: string }
/** Naszywka ligi w formacie StrojSvg (naszywkaLigi(poziom)). */
export interface NaszywkaLigi360 { logo: number | string; prop: number; tlo?: string; obwodka: string; promien: number }

/** Jeden komplet do przełącznika (domowy / wyjazdowy / trzeci / bramkarski / edycje). Pola puste → wspólne z Opcje360. */
export interface Komplet360 {
  etykieta: string; kit: KitRysunek; bramkarz?: boolean;
  numer?: number | string; nazwisko?: string; opaski?: OpaskiProjektu; edycja?: EdycjaProjektu;
}

export type Tryb360 = "postac" | "stroj";
/** Pogoda w podglądzie: temperatura dla generatora ubioru (generatorUbioru.ubiorZawodnika — nawyk z DNA + pogoda). */
export type Pogoda360 = "upal" | "lato" | "chlod" | "zima" | "mroz";
export const POGODY_360: { id: Pogoda360; etykieta: string; temp: number }[] = [
  { id: "upal", etykieta: "Upał 29°", temp: 29 }, { id: "lato", etykieta: "Lato 18°", temp: 18 }, { id: "chlod", etykieta: "Chłód 8°", temp: 8 },
  { id: "zima", etykieta: "Zima 2°", temp: 2 }, { id: "mroz", etykieta: "Mróz −8°", temp: -8 },
];
/** Ręczny wybór warstwy na ręce (auto = nawyk zawodnika z DNA i pogoda). */
export type Rekaw360 = "auto" | "krotki" | "dlugi" | "termo";
/** Getry: auto (zwyczaj z DNA) / wysoko (do kolana, nagolennik pod getrem) / opuszczone (zrolowane, ochraniacz cały pod wałkiem, jeden pas pod ochraniaczem). */
/** P21: „nadKolano” — nad rzepką (kilka cm pod spodenkami), „doKolana” — tuż pod rzepką, „opuszczone” — zrolowane (silnik: kompletMeczowy/getry wymuszonyWariant) */
export type Getry360 = "auto" | "nadKolano" | "doKolana" | "opuszczone";
/** Indeks pola „Getry” edytora wyglądu (0 nawyk, 1 nad kolano, 2 do kolana, 3 opuszczone) → chip podglądu. */
export const GETRY_360: Getry360[] = ["auto", "nadKolano", "doKolana", "opuszczone"];

/** Wariant rozgrywek (chip „Rozgrywki” w podglądzie): naszywki i reklamy wg regulaminu tych rozgrywek. */
export interface Rozgrywki360 { etykieta: string; naszywki?: NaszywkiProjektu; sponsorzy?: SponsorzyStroju; /** opis naszywek pod chipami */ opis?: string }

/** Wszystko, czego potrzebuje podgląd: lista kompletów + nadruki wspólne dla klubu/kadry. */
export interface Opcje360 {
  komplety: Komplet360[];
  /** indeks kompletu na start */ start?: number;
  numer?: number | string; nazwisko?: string;
  herb?: string | null; sponsorzy?: SponsorzyStroju;
  /** naszywka ligi (StrojSvg: naszywkaLigi) — zastępuje ją pełny układ `naszywki` */ naszywka?: NaszywkaLigi360 | null;
  naszywki?: NaszywkiProjektu; edycja?: EdycjaProjektu; opaski?: OpaskiProjektu;
  /** zawodnik (twarz, karnacja, budowa ciała z DNA — ta sama postać co w meczu) */ zawodnik?: Zawodnik;
  /** poziom ligi klubu (budowa ciała) */ poziom?: number;
  /** trwały klucz modelu bez zawodnika (np. klub) — sylwetka manekina stała dla klubu */ osoba?: string;
  /** tryb startowy: z zawodnikiem / sam strój (domyślnie: z zawodnikiem, gdy jest zawodnik) */ tryb?: Tryb360;
  /** pogoda startowa (np. z pogody najbliższego meczu) — generator ubioru dobiera warstwy */ pogoda?: Pogoda360;
  /** tytuł okna (np. „Wisła Kraków — stroje 2026/27”) */ tytul?: string;
  /** łatka 1.12 — podgląd na żywo w kreatorach: klucz wersji wyglądu (zmiana = nowa postać w tej samej scenie, bez remontu),
   *  rękaw/getry z wyglądu (zamiast chipów), postać w ubraniu cywilnym (trener), tryb podglądu bez chipów i okna */
  odswiez?: string; rekaw?: Rekaw360; getry?: Getry360; cywil?: Cywil360Opcje; podglad?: boolean;
  /** 2.2.0 (H49): strój do hali (buty bez kołków) albo na plażę (boso, opaski na stopy) — engine/futsalPlaza/stroje.wybraneStopyFP */ stopy?: StopyFP;
  /** rozgrywki do przełączania na żywo (naszywki/reklamy zastępują `naszywki`/`sponsorzy`) i wybrany wariant na start */ rozgrywki?: Rozgrywki360[]; rozgrywkiStart?: number;
}

/** Sterowanie widokiem z zewnątrz (przyciski nad sceną). */
export type Cel360 = "przod" | "herb" | "rekaw" | "plecy" | "spodenki" | "korki";
export interface Api360 { reset(): void; pokaz(c: Cel360): void; ustaw(kat: number, zoom?: number): void;
  /** łatka 1.12 (podgląd na żywo w kreatorach): obrót o kąt w radianach, przybliżenie o czynnik, auto-obrót wł./wył. */
  obroc?(d: number): void; przybliz?(f: number): void; auto?(wl: boolean): void }
/** Ubranie cywilne w podglądzie (kreator menedżera: strój na ławkę). Rozwiązywane w leniwym kawałku 3D (scena360) tym samym
 *  generatorem ubioru sztabu co ławka w meczu (ubiorSztabuZBarw → opcjePostaciSztabu + czapka i szalik). */
export interface Cywil360Opcje {
  pref: { gora: "auto" | "garnitur" | "dres" | "kurtka" | "plaszcz"; czapka: "auto" | "brak" | "zimowa" | "z daszkiem"; szalik: "auto" | "tak" | "nie" };
  temp: number; poziom: number; barwy: [string, string]; kit: { baza: string; dodatek: string };
}
