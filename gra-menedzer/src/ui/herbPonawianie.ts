// Odporne ładowanie herbów (poprawka po przeglądzie zrzutów): przy błędzie pobrania obrazu herb NIE zamienia się na stałe w
// zaślepkę z inicjałami. Ponawiamy z narastającym odstępem (1 s, 3 s, 10 s, potem co 30 s bez końca), a od razu — po powrocie
// aplikacji na pierwszy plan i po odzyskaniu sieci. W czasie oczekiwania widać neutralny cień tarczy. Herb generowany
// (HerbGenerowany) tylko dla klubów, które naprawdę nie mają oryginału w danych.
// Czysta logika (bez react-native) — testy: scripts/poprawki-zrzutow/tester.ts; podpięcie zdarzeń: Herb.tsx.

export const ODSTEPY_PONOWIEN_MS = [1000, 3000, 10000] as const;
export const ODSTEP_STALY_MS = 30000;

/** Odstęp przed kolejnym ponowieniem po `bledy` nieudanych próbach (0 = jeszcze nie było błędu). */
export const odstepPonowienia = (bledy: number) => (bledy <= 0 ? 0 : ODSTEPY_PONOWIEN_MS[bledy - 1] ?? ODSTEP_STALY_MS);

export type WidokHerbu = "obraz" | "cien" | "generowany";
/** Co rysuje pole herbu: oryginał (obraz), cień tarczy pod ponawianym obrazem, albo herb generowany (tylko bez oryginału). */
export function widokHerbu(o: { maOryginal: boolean; bledy: number; wczytany: boolean }): WidokHerbu {
  if (!o.maOryginal) return "generowany";
  return o.bledy > 0 && !o.wczytany ? "cien" : "obraz";
}

// ——— wznowienie: powrót na pierwszy plan / odzyskanie sieci → wszystkie czekające herby ponawiają od razu ———
const sluchacze = new Set<() => void>();
export function naWznowienie(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
export function wznowHerby(): number { const l = [...sluchacze]; for (const f of l) f(); return l.length; }
export const liczbaCzekajacych = () => sluchacze.size;
