// Podgląd stroju 360° — typy wspólne dla części bez three.js (Stroj360.tsx, StrojSvg) i leniwego kawałka 3D (Widok360.tsx, scena360.ts).
import type { Zawodnik } from "../../engine/types";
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
/** Warstwy pogodowe (zimą: koszulka termoaktywna pod spodem, rękawiczki; bramkarz — i tak długi rękaw). */
export type Pogoda360 = "lato" | "zima";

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
  /** tytuł okna (np. „Wisła Kraków — stroje 2026/27”) */ tytul?: string;
  /** rozgrywki do przełączania na żywo (naszywki/reklamy zastępują `naszywki`/`sponsorzy`) i wybrany wariant na start */ rozgrywki?: Rozgrywki360[]; rozgrywkiStart?: number;
}

/** Sterowanie widokiem z zewnątrz (przyciski nad sceną). */
export type Cel360 = "przod" | "herb" | "rekaw" | "plecy" | "spodenki" | "korki";
export interface Api360 { reset(): void; pokaz(c: Cel360): void; ustaw(kat: number, zoom?: number): void }
