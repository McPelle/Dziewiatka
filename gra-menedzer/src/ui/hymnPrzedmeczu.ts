// Motyw przedmeczowy przy wyjściu drużyn (pucharowe rozgrywki europejskie) — wspólne wywołanie dla ekranu „Rozpocznij mecz”
// (MeczNaZywo) i sekwencji przedmeczowej nowej sceny 3D (mecz3d/przedmecz), przeniesione z MeczNaZywo bez zmiany zachowania
// (2.1.25). Sam motyw to WŁASNA kompozycja gry (ui/hymnUefa.ts — nie prawdziwy hymn ani jego aranżacja), ładowany leniwie.
// Hymny narodowe i hymny innych organizatorów: gra nie ma ich nagrań ani kompozycji — bez dźwięku (jak w starej scenie).
import { czyWyciszony } from "./three/dzwiek";
import { wyciszonyMecz } from "./dzwiek/dzwiekMeczu";

/** Czy rozgrywki mają motyw przedmeczowy gry (Liga Mistrzów / Europy / Konferencji — faza z nazwą po myślniku). */
export const maMotywPrzedmeczu = (nazwaPucharu?: string): boolean => !!nazwaPucharu && /^Liga (Mistrzów|Europy|Konferencji) — /.test(nazwaPucharu);

/** Gra motyw (gdy rozgrywki go mają i dźwięk meczu nie jest wyciszony); zwraca zatrzymanie (cichnie z pierwszym gwizdkiem). */
export function grajMotywPrzedmeczu(nazwaPucharu?: string): () => void {
  if (!maMotywPrzedmeczu(nazwaPucharu) || wyciszonyMecz() || czyWyciszony()) return () => undefined;
  let stop: (() => void) | undefined, zyje = true;
  void import("./hymnUefa").then((h) => { const r = h.rozgZNazwy(nazwaPucharu); if (r) setTimeout(() => { if (zyje) stop = h.zagrajMotyw(r); }, 40); }, () => {});
  return () => { zyje = false; stop?.(); };
}
