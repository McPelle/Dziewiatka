// Podział pojemności stadionu na trybuny (plan 2D z góry i typowy stadion 3D) — czysta funkcja, bez zależności.
type Strona = "S" | "N" | "W" | "E";
/** Podział miejsc na trybuny wg pojemności. */
export function podzialTrybun(poj: number): { strony: Partial<Record<Strona, number>>; narozniki: number } {
  let st: Partial<Record<Strona, number>>;
  if (poj < 400) st = { S: poj };
  else if (poj < 1500) st = { S: poj * 0.6, N: poj * 0.4 };
  else if (poj < 5000) st = { S: poj * 0.45, N: poj * 0.35, W: poj * 0.2 };
  else st = { S: poj * 0.35, N: poj * 0.3, W: poj * 0.175, E: poj * 0.175 };
  let narozniki = 0;
  if (poj >= 15000) { narozniki = poj * 0.1; for (const k of Object.keys(st) as Strona[]) st[k] = st[k]! * 0.9; }
  for (const k of Object.keys(st) as Strona[]) st[k] = Math.round(st[k]!);
  return { strony: st, narozniki: Math.round(narozniki) };
}
