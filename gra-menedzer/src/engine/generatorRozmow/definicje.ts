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
  /** v2: definicje opcji bieżącego węzła (id opcji → definicja) */ defy?: Record<string, DefOpcji>;
  /** v2: bieżący węzeł drzewa dynamicznego i głębokość */ wezel?: DefWezla; glebokosc?: number;
  /** v2: powiedzonko już padło w tej rozmowie */ powUz?: boolean;
}
export interface DefOpcji {
  id: string; ton: TonOdp; t: readonly string[]; sk: Skutki; akcja?: string; uwaga?: string;
  warunek?: (c: Ctx) => boolean;
  /** v2: drzewo dynamiczne — po reakcji rozmowa może zejść głębiej (węzeł zależny od odbioru i pamięci) */
  dalej?: (c: Ctx, odbior: Odbior) => DefWezla | null;
  /** v2: zapis w pamięci rozmów po wybraniu (fakt: zaproszenie, obietnica prywatna…) */
  fakt?: string;
}
/** v2: węzeł drzewa dynamicznego (kolejny poziom rozmowy). */
export interface DefWezla {
  id: string;
  /** kwestie rozmówcy otwierające węzeł */ npc: readonly string[];
  emocja: Emocja;
  /** opcjonalna druga kwestia (dopowiedzenie, pytanie zwrotne) */ npc2?: readonly string[];
  powaga?: number;
  opcje: readonly DefOpcji[];
  reakcje: Partial<Record<string, readonly string[]>>;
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
  /** v2: etykieta zależna od osoby („🎣 Ryby — sandacze z zalewu”, „👶 Córka Zosia”) */ etykietaF?: (c: Ctx) => string;
  /** v2: grupa w menu: sport / prywatne / szatnia / praca */ grupa?: "sport" | "prywatne" | "szatnia" | "praca";
  /** v2: po zakończeniu tematu (zaliczenie etapu w pamięci) */ poRozmowie?: (c: Ctx) => void;
}
export type Reakcje = Partial<Record<Odbior | `${TonOdp}.${Odbior}`, readonly string[]>>;
