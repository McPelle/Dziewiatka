// Definicje tematów rozmów (wspólny kształt dla zawodników, sztabu, prezesa, agentów).
import type { StanGry } from "../types";
import type { Generator } from "./gramatyka";
import type { Kontekst } from "./kontekst";
import type { Los } from "./los";
import type { PamiecOsoby } from "./pamiec";
import type { Emocja, Odbior, RolaRozmowcy, Rozmowca, Skutki, TonOdp } from "./typy";

export interface Ctx {
  s: StanGry; r: Rozmowca; kx: Kontekst; po: PamiecOsoby; los: Los; teraz: number;
  /** generator wypowiedzi rozmówcy (mówi NPC do trenera) */ gN: Generator;
  /** generator wypowiedzi trenera (mówi trener do NPC) */ gT: Generator;
  publicznie: boolean;
  /** cele rozmowy wyliczone z kontekstu (np. id zawodnika, o którym mówi asystent) */ cel: Record<string, string>;
}
export interface DefOpcji {
  id: string; ton: TonOdp; t: readonly string[]; sk: Skutki; akcja?: string; uwaga?: string;
  warunek?: (c: Ctx) => boolean;
}
export interface DefTematu {
  id: string; etykieta: string; ikona: string; role: RolaRozmowcy[];
  dostepny: (c: Ctx) => boolean;
  /** 0..1 — jak pilna sprawa (NPC sam ją poruszy; kolejność tematów) */ pilnosc: (c: Ctx) => number;
  /** 0..1 — powaga (żart w poważnej sprawie źle odebrany) */ powaga?: number | ((c: Ctx) => number);
  emocja: (c: Ctx) => Emocja;
  npcZaczyna: readonly string[];
  trenerZaczyna: readonly string[];
  npcOdp?: readonly string[];
  /** wspomnienia z pamięci, które rozmówca może przywołać (szablony już z wypełnionym czasem) */ pamiec?: (c: Ctx) => string[];
  opcje: readonly DefOpcji[];
  /** reakcje: klucz „odbior” albo „ton.odbior” (ważniejszy) */ reakcje: Partial<Record<string, readonly string[]>>;
  /** dodatkowa korekta odbioru dla tonu (−1..1) */ odbior?: (c: Ctx, ton: TonOdp) => number;
  dopytanie?: readonly string[];
  /** konkretna obietnica w dopytaniu (np. „zagrasz w sobotę”) */ konkret?: readonly string[];
  eskalacja?: readonly string[];
  /** czy temat w pobocznym wątku („A jeszcze jedno…”) */ poboczny?: boolean;
}
export type Reakcje = Partial<Record<Odbior | `${TonOdp}.${Odbior}`, readonly string[]>>;
