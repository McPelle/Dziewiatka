// Adapter dla rdzenia sesji 4 (src/ui/mecz3d/rdzen): migawka rdzenia (hakAI.MigawkaSwiata — ten sam format piłki [x, y↑, z] i
// zawodników [x, z]) + zdarzenia odgrywacza (Zdarzenie3D) + ciała sędziów → intencje zespołu sędziowskiego.
// Kontekst minuty z meczu na żywo (VAR, korzyść, zmiany, doliczony czas) — t względem początku odgrywanej minuty; rdzeń dodaje
// swój czas startu minuty (`t0`).
import type { MeczLive } from "../meczNaZywo";
import { tekstMinuty } from "../meczNaZywo";
import type { StanGry } from "../types";
import { decyzjeSedziow } from "./decyzje";
import type { DecyzjeSedziow, MigawkaSedziow, Strona, ZespolSedziow3D } from "./typy";
import { varZMeczu } from "./var";
import { zespolSedziowski3D } from "./zespol";

export type KontekstMinuty = Pick<MigawkaSedziow, "var" | "korzysc" | "zmiany" | "doliczony">;

/** Kontekst bieżącej minuty meczu na żywo (wszystko z silnika; t przesunięte o `t0`, chwile wewnątrz minuty — `wMinucie`). */
export function kontekstMinuty(s: StanGry, m: MeczLive, t0 = 0, wMinucie = 0.5): KontekstMinuty {
  const minTxt = tekstMinuty(m);
  const tt = t0 + wMinucie * 60;
  const out: KontekstMinuty = {};
  const v = varZMeczu(m, minTxt).map((x) => ({ ...x, t: tt }));
  if (v.length) out.var = v;
  // korzyść: wpis „👐” silnika (generatorSedziow/obsada.komentarzKorzysci) — drużyna faulowana po nazwie klubu w tekście
  const kor = m.komentarz.find((c) => c.min === minTxt && c.tekst.startsWith("👐"));
  if (kor) {
    const nd = s.kluby[m.dom.klubId]?.nazwa ?? "", ng = s.kluby[m.gosc.klubId]?.nazwa ?? "";
    const sd: Strona = ng && kor.tekst.includes(ng) && !(nd && kor.tekst.includes(nd)) ? 1 : 0;
    out.korzysc = { t: tt, sd };
  }
  const zm = m.zmianyLog.filter((z) => z.min === m.min);
  if (zm.length) out.zmiany = zm.map((z, i) => ({ t: t0 + 5 + i * 3, sd: (z.klubId === m.dom.klubId ? 0 : 1) as Strona, wchodzi: s.zawodnicy[z.wchodzi]?.numer ?? 0, schodzi: s.zawodnicy[z.schodzi]?.numer ?? 0 }));
  // doliczony czas: sędzia techniczny podnosi tablicę w ostatniej minucie podstawowego czasu połowy (Przepis 6.2)
  if (m.polowa === 1 || m.polowa === 2) {
    const pol = m.polowa - 1, ile = m.dolicz?.[pol] ?? 0;
    if (m.min === (pol === 0 ? 45 : 90) && ile > 0) out.doliczony = { t: t0 + 50, min: ile };
  }
  return out;
}

/** Funkcja dla rdzenia: migawka (+ zdarzenia, sędziowie) → intencje sędziów. Wyjątek nie zatrzymuje meczu (pusta lista). */
export function aiSedziowDlaRdzenia(s: StanGry, mecz: MeczLive, opcje: { stronaLawek?: 1 | -1 } = {}): (mr: MigawkaSedziow) => DecyzjeSedziow {
  let zespol: ZespolSedziow3D | undefined;
  return (mr) => {
    try { zespol ??= zespolSedziowski3D(s, mecz, opcje); return decyzjeSedziow(mr, zespol); } catch { return { intencje: [] }; }
  };
}
