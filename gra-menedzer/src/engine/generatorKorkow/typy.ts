// Typy generatora korków i sprzętu osobistego zawodnika.
import type { Kroj, KategoriaLinii, Material, Poziom, Marka, Linia } from "./marki";
import type { StylPakietu, WzorCholewki } from "./kolory";

/** Typ podeszwy: FG lane (sucha trawa), SG wkręty (mokra/miękka naturalna i hybryda), AG (sztuczna trawa 3. generacji),
 *  TF turfy (stare sztuczne, orlik, twarde/zmrożone), MG uniwersalne (amatorzy: trawa i sztuczna), IC halówki (hala). */
export type Podeszwa = "FG" | "SG" | "AG" | "TF" | "MG" | "IC";
export const PODESZWY: Podeszwa[] = ["FG", "SG", "AG", "TF", "MG", "IC"];
export const NAZWA_PODESZWY: Record<Podeszwa, string> = { FG: "korki lane (FG)", SG: "wkręty (SG)", AG: "korki na sztuczną trawę (AG)", TF: "turfy (TF)", MG: "korki uniwersalne (MG)", IC: "halówki (IC)" };
/** Podeszwa w modelu 3D — 1:1 z kartą sprzętu (korki4k.ts: osobna geometria każdego rodzaju, także MG i halowej IC). */
export type Korki3d = Podeszwa;
export const KORKI_3D: Record<Podeszwa, Korki3d> = { FG: "FG", SG: "SG", AG: "AG", TF: "TF", MG: "MG", IC: "IC" };

export type NawierzchniaMeczu = "naturalna" | "podgrzewana" | "hybryda" | "sztuczna" | "hala";

export interface OsobaSprzetu {
  id: string; dna?: number; wiek?: number; imie?: string; nazwisko?: string; numer?: number;
  /** OVR 1–100 */ umiej?: number; kraj?: string; bramkarz?: boolean; poz?: string;
  /** szczebel klubu: 0 = elita zagraniczna / kadra, 1 = Ekstraklasa … 10 = klasa C */ poziom?: number;
  klubId?: string | null; reprezentant?: boolean;
}
export interface KontekstSprzetu {
  /** sezon (rok jesieni) */ sezon: number; /** dzień kalendarza (pakiety kolorystyczne, zużycie) — brak: połowa jesieni */ data?: Date;
  /** nawierzchnia boiska domowego (jakie pary zawodnik ma w szafce) */ nawierzchniaDomowa?: NawierzchniaMeczu;
  /** barwy klubu (edycje na derby) */ barwy?: [string, string]; derby?: boolean;
  /** P21: barwy klubu zawodnika (kolorystyka „w barwach klubu” z kreatora) — z rejestru drużyny */ barwyKlubu?: [string, string];
  /** wariant z rejestru drużyny (unikalność w zespole) — ustawia rejestr */ wariant?: number;
}

export type Edycja = "seryjna" | "sygnowana" | "derby" | "blackout" | "klasyczna" | "budzetowa" | "zamalowana" | "poBracie" | "szczesliwe";
export interface Kolorystyka {
  nazwa: string; edycja: Edycja; styl: StylPakietu | "klasyczny" | "budzetowy" | "personalny";
  baza: string; akcent: string; podeszwa: string; kolnierz: string; znak: string; wzor: WzorCholewki; /** 0–1: ile wzoru widać */ sila: number;
}
/** 1.6.3: drobne cechy pary — sznurówki, sznurowanie, wykończenie, układ kołków, odcień akcentu, wkładka. Razem z odciskiem dają
 *  sygnaturę pary niepowtarzalną w całej grze (test: ≥ 50 tys. zawodników, 0 powtórzeń). */
export interface DetalButa {
  sznurowki: string; sznurowanie: "krzyzowe" | "drabinka" | "pominieteOczko" | "podwojnyWezel" | "brak";
  wykonczenie: "mat" | "polysk" | "metalik" | "perla"; kolki: "okragle" | "ostrza" | "mieszane" | "hybryda";
  /** przesunięcie odcienia akcentu (°) */ odcien: number; wkladka: string; /** kolor przeszyć/obszycia kołnierza */ przeszycia: string; /** rozmiar (EU) z DNA */ rozmiar: number;
}
export interface Personalizacja { rodzaj: "inicjaly" | "flaga" | "imieDziecka" | "numer" | "data" | "napis"; tekst: string; miejsce: "pieta" | "jezyk" | "bok" }
export type RodzajKontraktu = "brak" | "rabat" | "sklepLokalny" | "sprzetowy" | "sprzetowyPremia" | "gwiazda";
export interface KontraktButowy {
  rodzaj: RodzajKontraktu; marka: string | null; /** lokalny sklep-sponsor (niższe ligi) */ sklep?: string;
  /** premia gotówkowa zł/rok (0 — sam sprzęt) */ premia: number; /** par butów na sezon od producenta */ par: number;
  od: number; do: number; /** wymóg: buty marki w meczach i na zdjęciach */ wymog: boolean;
  /** spór (zawodnik gra w innych butach zamalowanych na czarno) */ spor: boolean; opis: string;
}
export type StanZuzycia = "nowe" | "rozchodzone" | "zuzyte" | "sklejone";
export interface Zuzycie { poziom: number; stan: StanZuzycia; dni: number; mecze: number; opis: string }

export interface SprzetButow {
  id: string; marka: Marka; linia: Linia; model: string; poziom: Poziom; kategoria: KategoriaLinii; kroj: Kroj; material: Material;
  generacja: number; kolorystyka: Kolorystyka; personalizacja: Personalizacja | null; kontrakt: KontraktButowy;
  zuzycie: Zuzycie; /** pary w szafce (typy podeszwy) */ szafka: Podeszwa[]; cena: number;
  szczesliwe: boolean; poBracie: boolean; /** nawyk: zawsze wkręty na naturalnej (część zawodowców) */ zawszeWkrety: boolean;
  /** sezon zakupu/otrzymania tej pary i powód ostatniej zmiany */ od: { sezon: number; pakiet: number; powod: string; /** nowa para z każdym pakietem producenta (umowa) */ zmienna?: boolean };
  odcisk: string; odciskWizualny: string; wariant: number;
  /** 1.6.3 */ detal: DetalButa; /** odcisk + detal — sygnatura pary (0 powtórzeń w grze) */ sygnatura: string;
}

export type Dopasowanie = "idealne" | "dobre" | "slabe" | "zle";
export interface ButyNaMecz {
  podeszwa: Podeszwa; korki3d: Korki3d; dopasowanie: Dopasowanie; uwaga: string;
  /** druga para na przerwę (deszcz: FG → SG) */ drugaPara: Podeszwa | null;
}
export interface WarunkiMeczuSprzetu { /** 2.1.10: podeszwa wybrana w kreatorze (stosowana, gdy pasuje do boiska) */ preferowana?: "FG" | "SG" | "TF"; nawierzchnia: NawierzchniaMeczu; mokro?: boolean; twardo?: boolean; temp?: number; opad?: "deszcz" | "snieg" | null; kodBoiska?: string }
