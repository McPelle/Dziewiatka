// P60 (2.1.20): indywidualny trening przed meczem — wykonawcy stałych fragmentów (karne, wolne, rożne), bramkarze (refleks,
// sam na sam) i wiedza o rywalu (jego bramkarz i wykonawcy SFG). Bez nowej mechaniki rozwoju: sesja to istniejący plan
// indywidualny (indywidualne.ts: ustawPlanIndywidualny — limit planów sztabu, tempo z katalogu, trener bramkarzy), a w karierze
// zawodnika — trening 1:1 z fokusem na tę umiejętność (karieraZawodnika/trening). Rywal: najblizszyRywal (generatorTaktyki),
// bramkarz = pierwszy w hierarchii BR (ocena na mecz), wykonawcy = szatnia/sfg: rankingSfg — te same funkcje, którymi silnik
// wybiera wykonawców klubów AI. Wiedza o rywalu tylko ze sztabem (skaut lub analityk), jak raport rywala (skauting.ts).
import type { StanGry, Zawodnik } from "../types";
import type { KluczUm } from "../umiejetnosci";
import { DEF_UM } from "../umiejetnosci";
import { ocenaNaMecz } from "../mecz";
import { poziomSztabu } from "../sztab";
import { imieINazwisko } from "../odmiana";
import { najblizszyRywal } from "../generatorTaktyki/rywal";
import { rankingSfg } from "../szatnia/sfg";
import { stanTreninguOdczyt } from "./stan";
import { ustawPlanIndywidualny } from "./indywidualne";

export interface PropozycjaPrzedmeczowa { zid: string; kto: string; cel: KluczUm; nazwa: string; powod: string; wPlanie: boolean }
export interface AnalizaRywalaSfg { klub: string; bramkarz: string | null; karne: string | null; wolne: string | null; rozne: string | null }

const RODZAJ_CEL: [("karne" | "wolne" | "rozne"), KluczUm][] = [["karne", "karne"], ["wolne", "wolne"], ["rozne", "rozne"]];

/** Kto wykonuje SFG w klubie: ustalenia trenera (s.wykonawcy) dla klubu gracza, ranking dla innych — jak w silniku. */
function wykonawca(s: StanGry, klubId: string, r: "karne" | "wolne" | "rozne"): Zawodnik | null {
  const id = klubId === s.mojKlub ? (s.wykonawcy as Record<string, string | undefined> | undefined)?.[r] : undefined;
  return (id && s.zawodnicy[id]) || rankingSfg(s, klubId, r)[0] || null;
}
const bramkarz = (s: StanGry, klubId: string) => (s.kluby[klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.poz === "BR" && z.kontuzja <= 0).sort((a, b) => ocenaNaMecz(b) - ocenaNaMecz(a))[0] ?? null;

/** Propozycje sesji przed najbliższym meczem dla klubu gracza (obie kariery). */
export function propozycjePrzedmeczowe(s: StanGry): PropozycjaPrzedmeczowa[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const indyw = stanTreninguOdczyt(s)?.indyw ?? {};
  const out: PropozycjaPrzedmeczowa[] = [];
  for (const [r, cel] of RODZAJ_CEL) {
    const z = wykonawca(s, k.id, r); if (!z || z.kontuzja > 0) continue;
    out.push({ zid: z.id, kto: imieINazwisko(z), cel, nazwa: DEF_UM[cel].nazwa, powod: `wykonawca: ${DEF_UM[cel].nazwa.toLowerCase()}`, wPlanie: indyw[z.id]?.um === cel });
  }
  const br = bramkarz(s, k.id);
  if (br) for (const cel of ["ref", "jeden"] as KluczUm[]) out.push({ zid: br.id, kto: imieINazwisko(br), cel, nazwa: DEF_UM[cel].nazwa, powod: "pierwszy bramkarz", wPlanie: indyw[br.id]?.um === cel });
  return out;
}

/** Wiedza o rywalu przed meczem (bramkarz i wykonawcy SFG) — wymaga skauta albo analityka w sztabie. */
export function analizaRywalaSfg(s: StanGry): AnalizaRywalaSfg | string {
  if (!poziomSztabu(s, "skaut") && !poziomSztabu(s, "analityk")) return "Potrzebny skaut albo analityk w sztabie.";
  const r = najblizszyRywal(s); if (!r) return "Brak najbliższego meczu.";
  const k = s.kluby[r.klubId]; if (!k) return "Brak danych rywala.";
  const n = (z: Zawodnik | null) => (z ? imieINazwisko(z) : null);
  return { klub: k.nazwa, bramkarz: n(bramkarz(s, k.id)), karne: n(wykonawca(s, k.id, "karne")), wolne: n(wykonawca(s, k.id, "wolne")), rozne: n(wykonawca(s, k.id, "rozne")) };
}

/** Zastosowanie propozycji: istniejący plan indywidualny (limit sztabu). Zwraca błąd albo null. */
export const zastosujPrzedmeczowa = (s: StanGry, p: PropozycjaPrzedmeczowa) => ustawPlanIndywidualny(s, p.zid, p.cel);
