// 2.1.22 (sesja 2): dane ekranu wczytywania (bez React Native — testowalne w Node): limit czasu i wybór portretów startu.
import type { StanGry } from "../../engine/types";

/** najdłuższy czas ekranu wczytywania (ms) — potem gra rusza, reszta kończy się w tle */
export const LIMIT_MS = 1000;

/** Kogo rozgrzać na starcie kariery: zawodnik — on sam i kilku kolegów; menedżer — pierwsi z kadry (pulpit i skład). */
export function portretyStartu(s: StanGry, zawodnikId?: string | null, ile = 5): string[] {
  const klub = s.kluby[(zawodnikId ? s.zawodnicy[zawodnikId]?.klubId : null) ?? s.mojKlub];
  const kadra = (klub?.zawodnicy ?? []).filter((id) => s.zawodnicy[id]);
  return [...new Set([...(zawodnikId ? [zawodnikId] : []), ...kadra])].slice(0, ile);
}

