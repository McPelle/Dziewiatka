// 2.2.0 (nicNieGinie): realia meczu ze starej sceny (three/Mecz3D) w nowej — jedno miejsce dla sceny i dla ubioru postaci:
//  • żałoba (okazje meczu: pamięć zmarłego kibica) i derby → strojMeczu: czarne opaski całej drużyny, edycja derbowa,
//  • sponsor zasłonięty w meczu UEFA na wyjeździe w kraju z zakazem jego branży,
//  • naszywka debiutu w Lidze Mistrzów,
//  • cieszynka: wybrana przez zawodnika + sytuacja meczu (kontaktowy gol — piłka na środek, końcówka, wyjazd, wysokie prowadzenie).
// Bez losowania i bez three.js; błąd danych = zachowanie jak dotąd.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { okazjeMeczu } from "../../engine/generatorKibicow/okazje";
import { zaslonyUefa } from "../../engine/generatorSponsorow";
import { DEBIUT_LM_OD, debiutantLM, fazaZDebiutem } from "../../engine/debiutLM";
import { zaslonNaKoszulce, zaslonyDotycza } from "../three/realizm3d/zaslonySponsorow";
import { naszywkaProjektu, type StrojMeczu } from "../naszywkiObraz";

export { derbyMeczu, planCieszynkiGola } from "./cieszynkaGola";
/** Powód żałoby w tym meczu albo null (jak three/Mecz3D). */
export function zalobaMeczu(s: StanGry, m: MeczLive): string | null {
  try { const d = s.kluby[m.dom.klubId], g = s.kluby[m.gosc.klubId]; return d && g && okazjeMeczu(s, d, g, {}).some((x) => x.typ === "pamiec") ? "pamięć zmarłego kibica" : null; } catch { return null; }
}
/** Sponsorzy na koszulce drużyny w tym meczu — bez zasłoniętych (UEFA, wyjazd do kraju z zakazem branży). */
export function sponsorzyNaMecz(s: StanGry, m: MeczLive, sd: 0 | 1, sm: StrojMeczu): StrojMeczu["reklamy"]["naKoszulce"] {
  const r = sm.reklamy;
  try { if (sd === 1 && zaslonyDotycza(r.rozgrywki.rodzaj, m.gosc.klubId, s.mojKlub)) { const z = zaslonyUefa(s); if (z) return zaslonNaKoszulce(r.naKoszulce, r.ekspozycja, z.sponsorzy); } } catch { /* bez zasłon */ }
  return r.naKoszulce;
}
/** Układ naszywek z elementem debiutu LM (pierwsza naszywka prawego rękawa) albo null, gdy mecz go nie przewiduje. */
export function naszywkiDebiutu(sm: StrojMeczu): StrojMeczu["projekt"] | null {
  try {
    const r = sm.naszywki?.rozgrywki; if (!r || r.rodzaj !== "uefa" || r.uefa !== "LM" || !fazaZDebiutem(r.fazaUefa) || r.sezon < DEBIUT_LM_OD || !sm.projekt) return null;
    const lm = sm.naszywki.naszywki.find((n) => n.miejsce === "rekawPrawy" && n.emblemat.typ === "odznaka" && n.emblemat.wzor === "lm"); if (!lm || lm.emblemat.typ !== "odznaka") return null;
    const p = naszywkaProjektu({ ...lm, id: `${lm.id}:debiut`, emblemat: { ...lm.emblemat, debiut: true } }); return p ? { ...sm.projekt, prawy: [p, ...sm.projekt.prawy.slice(1)] } : null;
  } catch { return null; }
}
export function debiutuje(s: StanGry, id: string, data: Date | undefined): boolean {
  if (!data) return false; const d2 = (n: number) => String(n).padStart(2, "0");
  try { return debiutantLM(s, id, `${data.getFullYear()}-${d2(data.getMonth() + 1)}-${d2(data.getDate())}`); } catch { return false; }
}
