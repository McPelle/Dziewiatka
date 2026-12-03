// Komunikat przed sezonem: „Nowe naszywki ligowe na koszulkach” — gdy po awansie/spadku albo zmianie sponsora tytularnego
// zmienia się zestaw naszywek ligowych klubu gracza. Wołane w sezon.ts (nowySezon) — hak jednolinijkowy.
import type { StanGry } from "../types";
import { naszywkaMeczu } from "../generatorNaszywek/naszywki";

type SX = StanGry & { naszywkiLigowe?: string };

/** Porównuje zestaw ligowy z zapamiętanym; przy zmianie dopisuje wiadomość. Zwraca tekst komunikatu albo null. */
export function komunikatNaszywek(s: StanGry): string | null {
  const x = s as SX;
  const nm = naszywkaMeczu(s, null, s.mojKlub);
  const stary = x.naszywkiLigowe;
  x.naszywkiLigowe = nm.klucz;
  if (stary == null || stary === nm.klucz) return null;
  const glowna = nm.naszywki.find((n) => n.miejsce === "rekawPrawy");
  const sl = nm.naszywki.find((n) => n.miejsce === "sliniak");
  const t = `🧵 Nowe naszywki ligowe na koszulkach: ${nm.rozgrywki.nazwa} — ${glowna ? glowna.nazwa.toLowerCase() : "bez naszywki ligi"} na prawym rękawie${sl ? `, ${sl.nazwa.toLowerCase()} pod kołnierzykiem` : ""}. Magazynier przyszywa komplety przed pierwszą kolejką.`;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
  return t;
}
