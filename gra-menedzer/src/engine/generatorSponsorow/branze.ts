// Branże sponsorów i prawo reklamy w polskiej piłce (stan prawny 2026, w grze bez podawania źródeł):
//  • alkohol — ustawa o wychowaniu w trzeźwości i przeciwdziałaniu alkoholizmowi, art. 13¹: reklama i promocja napojów
//    alkoholowych zakazana z wyjątkiem piwa (nie do małoletnich, bez małoletnich); zakaz informowania o sponsorowaniu imprez
//    sportowych przez producentów i dystrybutorów, których zasadniczą działalnością jest alkohol → na stroju/bandach tylko marka
//    bezalkoholowa „0,0%”, nigdy na strojach juniorów i akademii; mocny alkohol (wódka, wino, likier) — zakaz;
//  • wyroby tytoniowe, e-papierosy, podgrzewacze — ustawa o ochronie zdrowia przed następstwami używania tytoniu, art. 8 — zakaz;
//  • zakłady wzajemne — ustawa o grach hazardowych, art. 29 i 29b: reklama i sponsoring tylko podmiotu z zezwoleniem Ministra
//    Finansów, nie do małoletnich, bez udziału małoletnich, z informacją o ryzyku — więc bez akademii i strojów juniorskich;
//    „bukmacher” bez zezwolenia (strona zagraniczna z rejestru domen zakazanych) — reklama nielegalnych gier zakazana;
//  • polityka — Przepisy gry (Przepis 4) i regulaminy PZPN/UEFA: strój bez haseł politycznych, religijnych, osobistych —
//    komitet wyborczy czy partia nie może być sponsorem na stroju (w grze: oferta odrzucana);
//  • UEFA (Equipment Regulations): zakaz tytoniu i alkoholu >15%, poza tym obowiązuje prawo kraju, w którym rozgrywany jest mecz —
//    np. Francja (ustawa Évin: także piwo zasłaniane), a reklama bukmacherów na strojach ograniczona m.in. w Hiszpanii, we Włoszech
//    i w Holandii — logo zakleja się taśmą / gra się w koszulce bez sponsora.
import type { SponsorTyp } from "../types";
import type { KodBranzy } from "./typy";

export interface Branza { kod: KodBranzy; nazwa: string; dlaTypow?: SponsorTyp[]; ryzykoBankructwa: number; wizerunek: number }

export const BRANZE: Record<KodBranzy, Branza> = {
  budownictwo: { kod: "budownictwo", nazwa: "budownictwo", ryzykoBankructwa: 1.4, wizerunek: 0 },
  deweloper: { kod: "deweloper", nazwa: "deweloper", ryzykoBankructwa: 1.2, wizerunek: 0 },
  energetyka: { kod: "energetyka", nazwa: "energetyka i fotowoltaika", ryzykoBankructwa: 0.7, wizerunek: 1 },
  paliwa: { kod: "paliwa", nazwa: "stacje paliw", ryzykoBankructwa: 0.8, wizerunek: 0 },
  logistyka: { kod: "logistyka", nazwa: "transport i logistyka", ryzykoBankructwa: 1.1, wizerunek: 0 },
  motoryzacja: { kod: "motoryzacja", nazwa: "motoryzacja", dlaTypow: ["motoryzacyjny"], ryzykoBankructwa: 1, wizerunek: 0 },
  spozywcza: { kod: "spozywcza", nazwa: "przetwórstwo spożywcze", ryzykoBankructwa: 0.8, wizerunek: 1 },
  piekarnia: { kod: "piekarnia", nazwa: "piekarnia", ryzykoBankructwa: 1, wizerunek: 2 },
  gastronomia: { kod: "gastronomia", nazwa: "gastronomia", ryzykoBankructwa: 1.6, wizerunek: 1 },
  handel: { kod: "handel", nazwa: "handel", ryzykoBankructwa: 1.1, wizerunek: 0 },
  rolnictwo: { kod: "rolnictwo", nazwa: "rolnictwo i skup", ryzykoBankructwa: 1, wizerunek: 1 },
  meble: { kod: "meble", nazwa: "meblarstwo", ryzykoBankructwa: 1, wizerunek: 0 },
  okna: { kod: "okna", nazwa: "okna i drzwi", ryzykoBankructwa: 1, wizerunek: 0 },
  it: { kod: "it", nazwa: "informatyka", ryzykoBankructwa: 0.9, wizerunek: 1 },
  telekom: { kod: "telekom", nazwa: "telekomunikacja i internet", ryzykoBankructwa: 0.6, wizerunek: 0 },
  finanse: { kod: "finanse", nazwa: "finanse i leasing", dlaTypow: ["finansowy"], ryzykoBankructwa: 0.6, wizerunek: -1 },
  ubezpieczenia: { kod: "ubezpieczenia", nazwa: "ubezpieczenia", dlaTypow: ["finansowy"], ryzykoBankructwa: 0.5, wizerunek: 0 },
  medycyna: { kod: "medycyna", nazwa: "medycyna i rehabilitacja", dlaTypow: ["medyczny"], ryzykoBankructwa: 0.6, wizerunek: 2 },
  farmacja: { kod: "farmacja", nazwa: "apteki", ryzykoBankructwa: 0.6, wizerunek: 1 },
  napoje: { kod: "napoje", nazwa: "woda i napoje", dlaTypow: ["napoje"], ryzykoBankructwa: 0.7, wizerunek: 1 },
  piwo: { kod: "piwo", nazwa: "browar (marka 0,0%)", ryzykoBankructwa: 0.7, wizerunek: -1 },
  bukmacher: { kod: "bukmacher", nazwa: "zakłady bukmacherskie (zezwolenie MF)", dlaTypow: ["bukmacher"], ryzykoBankructwa: 0.5, wizerunek: -2 },
  media: { kod: "media", nazwa: "media lokalne", dlaTypow: ["medialny"], ryzykoBankructwa: 1.1, wizerunek: 1 },
  edukacja: { kod: "edukacja", nazwa: "edukacja", dlaTypow: ["akademia"], ryzykoBankructwa: 0.8, wizerunek: 2 },
  odziezSportowa: { kod: "odziezSportowa", nazwa: "odzież i sprzęt sportowy", dlaTypow: ["producent", "techniczny", "treningowy"], ryzykoBankructwa: 0.8, wizerunek: 1 },
  turystyka: { kod: "turystyka", nazwa: "turystyka i hotele", ryzykoBankructwa: 1.3, wizerunek: 1 },
  przemysl: { kod: "przemysl", nazwa: "przemysł", ryzykoBankructwa: 0.9, wizerunek: 0 },
  uslugi: { kod: "uslugi", nazwa: "usługi", ryzykoBankructwa: 1.1, wizerunek: 0 },
  samorzad: { kod: "samorzad", nazwa: "samorząd (dotacja celowa)", ryzykoBankructwa: 0, wizerunek: 1 },
  przewozy: { kod: "przewozy", nazwa: "przewozy autokarowe", dlaTypow: ["przewoznik"], ryzykoBankructwa: 1.2, wizerunek: 0 },
  kosmetyki: { kod: "kosmetyki", nazwa: "kosmetyki", ryzykoBankructwa: 0.9, wizerunek: 0 },
  recykling: { kod: "recykling", nazwa: "recykling i odpady", ryzykoBankructwa: 0.9, wizerunek: 1 },
  alkoholMocny: { kod: "alkoholMocny", nazwa: "gorzelnia / winnica", ryzykoBankructwa: 0.8, wizerunek: -3 },
  tyton: { kod: "tyton", nazwa: "wyroby tytoniowe i e-papierosy", ryzykoBankructwa: 0.6, wizerunek: -4 },
  polityka: { kod: "polityka", nazwa: "komitet wyborczy", ryzykoBankructwa: 0, wizerunek: -4 },
  bukmacherNielegalny: { kod: "bukmacherNielegalny", nazwa: "zakłady bez zezwolenia MF", ryzykoBankructwa: 1.5, wizerunek: -5 },
};

/** Branże „zwykłe” do losowania dla typów bez branży wymaganej. */
export const BRANZE_OGOLNE: KodBranzy[] = ["budownictwo", "deweloper", "energetyka", "paliwa", "logistyka", "spozywcza", "handel", "rolnictwo", "meble", "okna", "it", "telekom", "przemysl", "uslugi", "turystyka", "kosmetyki", "recykling"];
export const BRANZE_LOKALNE: KodBranzy[] = ["piekarnia", "gastronomia", "handel", "budownictwo", "motoryzacja", "rolnictwo", "uslugi", "paliwa", "farmacja", "logistyka"];

/** Typ umowy → branże dopuszczalne (pierwsze preferowane). */
export function branzeDlaTypu(typ: SponsorTyp, lokalny: boolean): KodBranzy[] {
  switch (typ) {
    case "producent": case "techniczny": return ["odziezSportowa"]; // sponsor techniczny = producent/dostawca strojów i sprzętu
    case "treningowy": return ["odziezSportowa", ...(lokalny ? BRANZE_LOKALNE : BRANZE_OGOLNE)];
    case "napoje": return ["napoje", "piwo"];
    case "medyczny": return ["medycyna", "farmacja"];
    case "motoryzacyjny": return ["motoryzacja", "paliwa"];
    case "finansowy": return ["finanse", "ubezpieczenia"];
    case "bukmacher": return ["bukmacher"];
    case "medialny": return ["media"];
    case "akademia": return ["edukacja", "medycyna", "spozywcza", "it"];
    case "przewoznik": return ["przewozy", "logistyka"];
    default: return lokalny ? BRANZE_LOKALNE : BRANZE_OGOLNE;
  }
}

/** Kontekst oceny prawnej umowy. */
export interface KontekstPrawa { typ: SponsorTyp; licencjaMF?: string }

/** Ocena prawna branży dla miejsca umowy: null = dozwolona; tekst = dlaczego zakazana. `wariant` — jak marka musi wyglądać. */
export function ocenaPrawna(branza: KodBranzy, k: KontekstPrawa): { zakaz: string | null; uwaga?: string } {
  switch (branza) {
    case "tyton": return { zakaz: "reklama i sponsoring wyrobów tytoniowych (także e-papierosów) są w Polsce zakazane" };
    case "alkoholMocny": return { zakaz: "reklama alkoholu innego niż piwo jest zakazana" };
    case "polityka": return { zakaz: "na strojach i nośnikach meczowych nie wolno umieszczać treści politycznych" };
    case "bukmacherNielegalny": return { zakaz: "firma nie ma zezwolenia Ministra Finansów — reklama nielegalnych zakładów jest zakazana" };
    case "bukmacher":
      if (!k.licencjaMF) return { zakaz: "brak zezwolenia Ministra Finansów na zakłady wzajemne" };
      if (k.typ === "akademia" || k.typ === "treningowy") return { zakaz: "reklama zakładów nie może być kierowana do małoletnich — nie na stroju akademii i treningów młodzieży" };
      return { zakaz: null, uwaga: "legalny bukmacher z zezwoleniem MF; komunikaty z informacją o ryzyku, bez udziału juniorów" };
    case "piwo":
      if (k.typ === "akademia") return { zakaz: "reklama piwa nie może być kierowana do małoletnich ani ich przedstawiać" };
      return { zakaz: null, uwaga: "na stroju i bandach tylko marka bezalkoholowa 0,0% — producent piwa nie może informować o sponsorowaniu meczu" };
    default: return { zakaz: null };
  }
}

/** Napis na nośniku zgodny z prawem (piwo → wariant 0,0%). */
export function napisZgodny(nazwa: string, branza: KodBranzy): string {
  return branza === "piwo" && !/0,0/.test(nazwa) ? `${nazwa} 0,0%` : nazwa;
}

/** Kraje, w których logo sponsora danej branży trzeba zasłonić w meczu UEFA (prawo gospodarza meczu). */
export const ZAKAZY_KRAJOW: { kraj: string; branze: KodBranzy[]; opis: string }[] = [
  { kraj: "Francja", branze: ["piwo"], opis: "francuska ustawa Évin zakazuje reklamy alkoholu, także piwa — logo zaklejone" },
  { kraj: "Hiszpania", branze: ["bukmacher"], opis: "w Hiszpanii bukmacherzy nie mogą sponsorować strojów — gramy bez tego logo" },
  { kraj: "Włochy", branze: ["bukmacher"], opis: "włoski zakaz reklamy hazardu — logo bukmachera zasłonięte" },
  { kraj: "Holandia", branze: ["bukmacher"], opis: "holenderski zakaz sponsoringu hazardu — logo bukmachera zasłonięte" },
];

/** Czy branża ma wyłączność „konfliktową” z sponsorem tytularnym ligi (bukmacher w lidze bukmachera itd.). */
export const BRANZA_KONFLIKTOWA: Partial<Record<KodBranzy, string>> = { bukmacher: "bukmacher", finanse: "bank" };
