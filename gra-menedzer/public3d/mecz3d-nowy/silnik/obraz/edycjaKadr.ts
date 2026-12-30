// Mecz reprezentacji w hali i na plaży: naszywka edycji na prawym rękawie, bez sponsorów na stroju i z numerem z przodu (przepisy strojów kadr).
// Edycja (wpis katalogu, rok, etap) jest w źródle meczu hali jako `kadry`; piłkę tej samej edycji wybiera pilkaSceny. Gospodarze i rysunek — z gry.
// W 11 × 11 robi to sama gra (opisNaszywekSwiata / naszywkaMeczu, pilkaDlaTozsamosci).
import { gospodarzeR, obrazEdycji } from "../../../../src/engine/naszywkiReprezentacji";
import type { RozgrywkaR } from "../../../../src/engine/naszywkiReprezentacji";
import type { StanGry } from "../../../../src/engine/types";
import type { NaszywkiProjektu } from "../../../../src/ui/three/wzorStroju";

/** Edycja turnieju kadr: wpis katalogu rozgrywek, rok i etap (np. „finał”). */
export interface EdycjaKadr { wpis: RozgrywkaR; rok: number; etap?: string }

/** Naszywka edycji na prawy rękaw (jedna) albo null, gdy rozgrywki jej nie mają (towarzyski). */
export function naszywkiEdycji(s: StanGry, e: EdycjaKadr): NaszywkiProjektu | null {
  const o = obrazEdycji({ klucz: e.wpis.klucz, rok: e.rok, gosp: gospodarzeR(e.wpis, e.rok, s), kat: e.wpis.kat[0] }, "naszywka", e.wpis); if (!o) return null;
  return { prawy: [{ id: `kadra:${e.wpis.klucz}:${e.rok}`, uri: o.uri, prop: Math.max(0.5, Math.min(4.2, o.prop)), obwodka: "transparent", promien: 0, pole: true }], lewy: [], nadHerbem: [], piersMaxCm2: 0, numerPrzod: true };
}
/** Projekt stroju hali albo plaży z dopisaną edycją kadr (mecz ligi — bez zmian). */
export function projektKadr<T extends { naszywki?: NaszywkiProjektu; sponsorzy?: unknown }>(s: StanGry, zrodlo: unknown, n: T): T { const e = (zrodlo as { kadry?: EdycjaKadr } | undefined)?.kadry; if (!e) return n; let nz: NaszywkiProjektu | null = null; try { nz = naszywkiEdycji(s, e); } catch { nz = null; } return { ...n, sponsorzy: undefined, naszywki: nz ?? { prawy: [], lewy: [], nadHerbem: [], piersMaxCm2: 0, numerPrzod: true } }; }
