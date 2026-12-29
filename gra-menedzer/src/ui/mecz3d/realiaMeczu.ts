// 2.2.0 (nicNieGinie): realia meczu ze starej sceny (three/Mecz3D) w nowej — jedno miejsce dla sceny i dla ubioru postaci:
//  • żałoba (okazje meczu: pamięć zmarłego kibica) i derby → strojMeczu: czarne opaski całej drużyny, edycja derbowa,
//  • sponsor zasłonięty w meczu UEFA na wyjeździe w kraju z zakazem jego branży,
//  • naszywka debiutu w Lidze Mistrzów,
//  • cieszynka: wybrana przez zawodnika + sytuacja meczu (kontaktowy gol — piłka na środek, końcówka, wyjazd, wysokie prowadzenie).
// Bez losowania i bez three.js; błąd danych = zachowanie jak dotąd.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { jestDerby } from "../../engine/derby";
import { okazjeMeczu } from "../../engine/generatorKibicow/okazje";
import { zaslonyUefa } from "../../engine/generatorSponsorow";
import { DEBIUT_LM_OD, debiutantLM, fazaZDebiutem } from "../../engine/debiutLM";
import { cieszynkaMeczu } from "../../engine/szatnia/cieszynki";
import { cieszynkaNaGol } from "../../engine/kreatorZawodnika/api3d";
import { zaslonNaKoszulce, zaslonyDotycza } from "../three/realizm3d/zaslonySponsorow";
import { planCieszynki, type PlanCieszynki } from "../three/realizm3d/cieszynki";
import { naszywkaProjektu, type StrojMeczu } from "../naszywkiObraz";

export function derbyMeczu(s: StanGry, m: MeczLive): string | null { try { return jestDerby(s, m.dom.klubId, m.gosc.klubId); } catch { return null; } }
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
/** Plan cieszynki strzelca. `klucz` — klucz zagrania odgrywacza („dom|gość|połowa|minuta|nr”): minuta i bilans liczone z niego i z listy
 *  goli do tej minuty, nie z żywego stanu — odtwarzanie z migawki i powtórki dają to samo. */
export function planCieszynkiGola(s: StanGry, m: MeczLive, kto: string, klucz: string): PlanCieszynki {
  const z = s.zawodnicy[kto]; if (!z) return { typ: 0, wariant: "brak", koledzy: true };
  const cz = klucz.split("|"), pol = Number(cz[2]), min = Number(cz[3]), dom = z.klubId === m.dom.klubId || m.dom.naBoisku.includes(kto);
  let firmowa: number | undefined; try { firmowa = cieszynkaNaGol(z, { wazny: false, klucz: `${m.dom.klubId}|${m.gosc.klubId}|${klucz}` }).id3d; } catch { /* z DNA */ }
  try { firmowa = cieszynkaMeczu(s, z, firmowa); } catch { /* z profilu */ }
  if (!Number.isFinite(min)) return { typ: Math.max(0, Math.min(5, firmowa ?? 0)) as PlanCieszynki["typ"], wariant: "brak", koledzy: true };
  let bilans = 0; for (const g of m.gole) if ((g.pol ?? pol) < pol || ((g.pol ?? pol) === pol && g.min <= min)) bilans += (g.klubId === m.dom.klubId) === dom ? 1 : -1;
  return planCieszynki({ klucz: kto, firmowa, wyjazd: !dom, derby: !!derbyMeczu(s, m), minuta: min, bilans, karne: !!m.karne });
}
