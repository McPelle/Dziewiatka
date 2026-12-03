// Planowanie rund: rozkład listy par na rundy tak, by drużyna grała najwyżej raz w rundzie (przeszukiwanie z nawrotami,
// deterministyczne). Używane dla formatów „ligowych” UEFA od 2028 (LN 3×18, el. MŚ 2030 — Liga 1 po 12) i Złotego Pucharu
// CONCACAF od 2027 (grupy po 8 w „pasmach”).

/** Pary → rundy (dokładnie `n` rund, jeśli się da; inaczej dokłada rundy). */
export function rozplanujRundy(pary: [string, string][], n: number): [string, string][][] {
  const rundy: [string, string][][] = Array.from({ length: n }, () => []);
  const zajete: Set<string>[] = rundy.map(() => new Set());
  const kol = [...pary];
  let kroki = 0;
  const dfs = (i: number): boolean => {
    if (i === kol.length) return true;
    if (++kroki > 200000) return false;
    const [a, b] = kol[i];
    for (let r = 0; r < n; r++) {
      if (zajete[r].has(a) || zajete[r].has(b)) continue;
      zajete[r].add(a); zajete[r].add(b); rundy[r].push(kol[i]);
      if (dfs(i + 1)) return true;
      zajete[r].delete(a); zajete[r].delete(b); rundy[r].pop();
    }
    return false;
  };
  if (dfs(0)) return rundy;
  // awaryjnie: zachłannie z dodatkowymi rundami
  const out: [string, string][][] = []; const z: Set<string>[] = [];
  for (const p of pary) { let r = out.findIndex((_, j) => !z[j].has(p[0]) && !z[j].has(p[1])); if (r < 0) { out.push([]); z.push(new Set()); r = out.length - 1; } out[r].push(p); z[r].add(p[0]); z[r].add(p[1]); }
  return out;
}

/** Grupa 6 drużyn z trzech koszyków po 2 (LN od 2028/29): mecz i rewanż z drużyną z tego samego koszyka + po jednym meczu
 *  z czterema pozostałymi (rozkład 1-czynnikowy oktaedru). `g` = [k1a, k1b, k2a, k2b, k3a, k3b]. Zwraca 6 rund po 3 mecze. */
export function grupa6(g: string[]): [string, string][][] {
  const [a1, a2, b1, b2, c1, c2] = g;
  return [
    [[a1, a2], [b1, b2], [c1, c2]],
    [[a1, b1], [c1, a2], [b2, c2]],
    [[b2, a1], [a2, c2], [c1, b1]],
    [[a1, c1], [b2, a2], [b1, c2]],
    [[c2, a1], [a2, b1], [b2, c1]],
    [[a2, a1], [b2, b1], [c2, c1]],
  ];
}

/** Grupa 12 drużyn z trzech koszyków po 4 (el. MŚ 2030 UEFA, Liga 1): każdy gra z dwoma rywalami z każdego koszyka (6 meczów). */
export function grupa12(g: string[]): [string, string][][] {
  const t = (p: number, i: number) => g[p * 4 + ((i % 4) + 4) % 4];
  const pary: [string, string][] = [];
  for (let p = 0; p < 3; p++) for (let i = 0; i < 4; i++) pary.push(i % 2 ? [t(p, i + 1), t(p, i)] : [t(p, i), t(p, i + 1)]);
  for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) for (let i = 0; i < 4; i++) { pary.push(i % 2 ? [t(q, i), t(p, i)] : [t(p, i), t(q, i)]); pary.push(i % 2 ? [t(p, i), t(q, i + 1)] : [t(q, i + 1), t(p, i)]); }
  return rozplanujRundy(pary, 6);
}

/** Grupa 8 drużyn w 4 pasmach po 2 (Złoty Puchar od 2027): po jednym rywalu z każdego pasma (4 mecze, teren neutralny). */
export function grupa8(g: string[]): [string, string][][] {
  const pary: [string, string][] = [];
  for (let p = 0; p < 4; p++) pary.push([g[p * 2], g[p * 2 + 1]]);
  for (let p = 0; p < 4; p++) for (let q = p + 1; q < 4; q++) { const x = (p + q) % 2; pary.push([g[p * 2], g[q * 2 + x]]); pary.push([g[p * 2 + 1], g[q * 2 + 1 - x]]); }
  return rozplanujRundy(pary, 4);
}

/** Kolejność rozstawionych w drabince (1 i 2 w różnych połówkach): dla n=8 → [0,7,3,4,1,6,2,5]. */
export function porzadekDrabinki(n: number): number[] {
  let o = [0];
  while (o.length < n) { const m = o.length * 2; o = o.flatMap((x) => [x, m - 1 - x]); }
  return o;
}
