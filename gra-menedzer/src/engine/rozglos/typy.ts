// Rozgłos zawodnika (łatka 2.0.4) — typy stanu. Stan w StanGry.rozglos (leniwy, wspólny dla obu trybów): osoby śledzone
// w danym trybie (kariera zawodnika — gracz-piłkarz; kariera menedżera — zawodnicy klubu gracza) z kadrą, mediami, kibicami
// i sponsorem sprzętowym. Wszystko deterministyczne z ziarna zapisu (bez Math.random).
import type { TonWpisu, TonWywiadu } from "../generatorRozmow/rozglos";

export type TypWpisuR = "kibic" | "wlasny" | "kadra" | "plotka" | "transfer" | "fanklub";
export interface KomentarzR { nick: string; tekst: string; serca: number }
/** Wpis w serwisie Kibicownik (o zawodniku albo jego własny). */
export interface WpisR { id: string; d: number; data: string; typ: TypWpisuR; autor: string; podpis?: string; tekst: string; serca: number; udost: number; kom: KomentarzR[]; wlasny?: boolean; ton?: TonWpisu }
/** Wywiad po meczu z wyborem tonu. `wybor` — odpowiedź (gracz albo AI zawodnika, gdy `auto`). */
export interface WywiadR {
  id: string; d: number; data: string; mecz: string; rez: "W" | "R" | "P"; reporter: string; redakcja: string; pytanie: string;
  opcje: { ton: TonWywiadu; tekst: string }[]; wybor?: TonWywiadu; auto?: boolean; skutek?: string; nota?: number | null; gole?: number;
}
/** Oferta sponsora sprzętowego (fikcyjne marki z generatora korków albo lokalny sklep sportowy). */
export interface OfertaSponsoraR {
  id: string; d: number; wazna: number; marka: string; markaId: string | null; lokalny: boolean;
  /** zł rocznie */ kwotaRok: number; premiaGol: number; premiaKadra: number; /** par butów na sezon */ par: number; sygnowana: boolean;
  /** sesje zdjęciowe na sezon */ sesje: number; /** wpisy z marką na miesiąc */ postyMies: number; /** kara za zerwanie przez zawodnika */ kara: number;
  sezony: number; list: string;
}
export interface UmowaSponsoraR extends Omit<OfertaSponsoraR, "wazna" | "list" | "d"> {
  od: number; do: number; odData: string; /** licznik dni zaplanowanych sesji (sezon `sezonSesji`) */ sesjeDni: number[]; sezonSesji: number; sesjeOdbyte: number;
  mies: string; postyWMies: number; naruszenia: number; wyplacono: number; premie: number; kary: number;
}
export interface MeczKadryR { data: string; kat: string; rywal: string; wynik: string; rozgrywki: string; gole: number; debiut: boolean }
export interface WpisLogR { d: number; data: string; ikona: string; tekst: string; waga: 1 | 2 | 3 }

export interface OsobaR {
  zid: string;
  /** popularność wśród kibiców 0–100 */ pop: number;
  /** obserwujący w serwisie Kibicownik */ obs: number;
  /** klub, w którym go ostatnio widziano (wykrywanie transferu) */ klub: string;
  /** migawki liczników (wykrywanie meczu i gola) */ mk: number; gk: number; jm: number; jg: number; jsez: number;
  kadra: { znane: string[]; mecze: MeczKadryR[]; snap: Record<string, [number, number]>; odmowy: number; powolania: number };
  wpisy: WpisR[]; wywiady: WywiadR[]; przysp: string[];
  fanklub?: { nazwa: string; od: string; czlonkowie: number };
  sponsor?: UmowaSponsoraR; oferty: OfertaSponsoraR[]; histSponsor: { marka: string; od: number; do: number; koniec: string }[];
  /** wycena w serwisie Rynkoskop (miesięczne migawki „RRRR-MM”) */ wycena: { m: string; zl: number }[];
  plotki: string[];
  /** dziennik wydarzeń rozgłosu (najnowszy pierwszy, max 40); `nowe` — ile jeszcze nie trafiło do raportu dnia */ log: WpisLogR[]; nowe: number;
  /** agent prowadzi profil (wpisy z marką, wpisy po meczu) — gracz może przejąć */ autoMedia: boolean;
  ostOferta?: number;
  /** dzień ostatniego losowania oferty sponsora */ ostDoliczenia?: number;
}
export interface StanRozglosu { v: 1; osoby: Record<string, OsobaR>; n: number }
