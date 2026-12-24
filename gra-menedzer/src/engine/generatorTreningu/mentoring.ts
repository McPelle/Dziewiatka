// P59 (2.1.20): mentoring — starszy zawodnik przekazuje młodemu cechy (profesjonalizm, opanowanie, decyzje, koncentracja).
// Istniało: para mentorska w planie treningu (`st.mentor`, indywidualne.ts: ustawMentora — warunki wieku i limity sztabu;
// indywidualneDnia — codzienny przyrost cech młodego do poziomu mentora). Tu: widoczna pętla i wpływ na CHARAKTER:
// gdy „porywczy” podopieczny dorówna mentorowi w opanowaniu (umiejętność „opan” ≥ mentora), przejmuje jego charakter
// (zapis w tożsamości — `z.tozsamosc.charakter`; tożsamość zapisana ma pierwszeństwo przed DNA, tozsamosc/rdzen.ts).
// DNA osoby (wygląd: twarz, sylwetka) się NIE zmienia — w tej grze DNA to wygląd i stały strumień losowań tożsamości.
// MODEL GRY: brak przepisu; próg = poziom mentora (bez nowych liczb). Te same funkcje w obu karierach (klub gracza).
import type { StanGry, Zawodnik } from "../types";
import { um, type KluczUm } from "../umiejetnosci";
import { charakterZawodnika } from "../tozsamosc/rdzen";
import { dopOsoby, imieINazwisko } from "../odmiana";
import { stanTreninguOdczyt } from "./stan";
import { kandydaciMentora, ocenaMentora, ustawMentora } from "./indywidualne";

export const CECHY_MENTORINGU: KluczUm[] = ["prof", "opan", "dec", "konc", "zesp"];

export interface ParaMentorska { mlodyId: string; mentorId: string; mlody: string; mentor: string; cechy: { k: KluczUm; mlody: number; mentor: number }[]; charakterMlodego: string; charakterMentora: string; ocena: number }
export function paryMentorskie(s: StanGry): ParaMentorska[] {
  const st = stanTreninguOdczyt(s); if (!st) return [];
  return Object.entries(st.mentor).map(([y, m]) => ({ y: s.zawodnicy[y], m: s.zawodnicy[m] })).filter((p): p is { y: Zawodnik; m: Zawodnik } => !!p.y && !!p.m).map(({ y, m }) => ({
    mlodyId: y.id, mentorId: m.id, mlody: imieINazwisko(y), mentor: imieINazwisko(m),
    cechy: CECHY_MENTORINGU.map((k) => ({ k, mlody: Math.round(um(y, k)), mentor: Math.round(um(m, k)) })),
    charakterMlodego: charakterZawodnika(y), charakterMentora: charakterZawodnika(m), ocena: Math.round(ocenaMentora(m, y)),
  }));
}

/** Raz w tygodniu (tydzien.ts: migawka): porywczy podopieczny, który dorównał mentorowi w opanowaniu, przejmuje jego charakter. */
export function tydzienMentoringu(s: StanGry): string[] {
  const st = stanTreninguOdczyt(s); if (!st) return [];
  const out: string[] = [];
  for (const [yid, mid] of Object.entries(st.mentor)) {
    const y = s.zawodnicy[yid], m = s.zawodnicy[mid]; if (!y || !m) continue;
    const cy = charakterZawodnika(y), cm = charakterZawodnika(m);
    if (cy !== "porywczy" || cm === "porywczy" || um(y, "opan") < um(m, "opan")) continue;
    y.tozsamosc = { ...(y.tozsamosc ?? {}), charakter: cm };
    out.push(`🤝 ${imieINazwisko(y)} dojrzał pod okiem ${dopOsoby(m)} — spokojniejszy na boisku (charakter: ${cm === "lider" ? "lider" : cm === "cichy" ? "cichy profesjonalista" : "showman"}).`);
  }
  return out;
}

/** Kariera zawodnika: postać gracza prosi o mentora (najlepszy kandydat) albo zostaje mentorem młodego kolegi. */
export function poprosOMentora(s: StanGry, zid: string): string | null {
  const y = s.zawodnicy[zid]; if (!y) return "Brak zawodnika.";
  const k = kandydaciMentora(s, y)[0]; if (!k) return "W kadrze nie ma doświadczonego zawodnika, który mógłby Ci pomóc.";
  return ustawMentora(s, zid, k.id);
}
export function zostanMentorem(s: StanGry, mentorId: string): string | null {
  const m = s.zawodnicy[mentorId]; if (!m) return "Brak zawodnika.";
  const st = stanTreninguOdczyt(s);
  const mlody = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((y): y is Zawodnik => !!y && y.wiek <= 23 && m.wiek - y.wiek >= 5 && !st?.mentor[y.id])
    .sort((a, b) => ocenaMentora(m, b) - ocenaMentora(m, a))[0];
  if (!mlody) return "Nie ma młodego zawodnika bez opiekuna.";
  return ustawMentora(s, mlody.id, mentorId);
}
