// PIŁKA ELIMINACJI (PL5, decyzja gracza 30.12): eliminacje każdego turnieju kadr — od U-15 do seniorów, kobiety, futsal i plaża, sześć
// konfederacji — gra się piłką turnieju, do którego prowadzą: ten sam wzór, barwy gospodarza, marka i znak edycji. Eliminacje są częścią tych
// samych rozgrywek, więc znak edycji na piłce dopuszcza Przepis 2 IFAB; piłki na mecz eliminacji zapewnia gospodarz meczu (UEFA: EURO art. 50.02,
// futsal EURO art. 34.02), a na turniej — organizator. Wersja finałowa piłki jest tylko dla półfinałów i finału turnieju.
import { KATALOG, PO_KLUCZU, type RozgrywkaR } from "../naszywkiReprezentacji/katalog";

/** Eliminacje, których turniej nie wynika ze wspólnego cyklu gospodarzy (kobiety, hala, plaża, igrzyska). */
const CEL: Record<string, string> = {
  "conmebol:preo": "mkol:io", "uefa:elEuk": "uefa:euk", "uefa:elMsK": "fifa:msK", "uefa:elU19K": "uefa:u19K", "uefa:elU17K": "uefa:u17K", "conmebol:elMsK": "fifa:msK", "caf:elPnaK": "caf:pnaK", "caf:elU20K": "fifa:msU20K",
  "afc:elPaK": "afc:paK", "afc:elU20K": "afc:u20K", "afc:elU17K": "afc:u17K", "fifa:elMsF": "fifa:msF", "uefa:elEuroF": "uefa:euroF", "uefa:elU19F": "uefa:u19F", "uefa:elEuroFK": "uefa:euroFK", "caf:elPnaF": "caf:pnaF", "afc:elPaF": "afc:paF", "fifa:elMsP": "fifa:msP",
};
/** Turniej, do którego prowadzą eliminacje `w`; null — to nie eliminacje. */
export function turniejEliminacji(w: RozgrywkaR): RozgrywkaR | null {
  if (w.typ !== "eliminacje") return null;
  return PO_KLUCZU[CEL[w.klucz]] ?? KATALOG.find((x) => x.typ === "turniej" && !!w.cykl && x.cykl === w.cykl && x.kat.some((k) => w.kat.includes(k))) ?? null;
}
