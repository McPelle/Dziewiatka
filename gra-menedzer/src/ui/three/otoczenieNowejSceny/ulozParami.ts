// Osoby stojące obok siebie nie mogą wyglądać tak samo (dwóch łysych stewardów w parze). Ludzie zostają ci sami, zmienia się tylko, kto z kim stoi. Bez three — także do testu.
export interface Fryzura { fryzura: number; lysina: number; /** kolor włosów 0–1 albo 0–255 */ wlosy: readonly number[]; plec: string; dlugosc: number }
/** Czy z kilku metrów dwie osoby wyglądają na bliźniaków: ta sama płeć i oboje bez włosów albo ta sama fryzura w podobnym kolorze. */
export function podobni(a: Fryzura, b: Fryzura): boolean {
  if (a.plec !== b.plec) return false; const goly = (q: Fryzura) => q.lysina > 0.45 || q.fryzura === 3 || q.dlugosc < 0.2; if (goly(a) || goly(b)) return goly(a) && goly(b);
  const k = (h: readonly number[]) => { const m = Math.max(...h) <= 1 ? 255 : 1; return h.map((v) => v * m); }, x = k(a.wlosy), y = k(b.wlosy); return a.fryzura === b.fryzura && Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 48;
}
/** Kolejność osób na miejscach: pary (0,1), (2,3)… bez bliźniaków, o ile się da; pierwsza osoba (kierownik) zostaje na swoim miejscu. */
export function ulozParami(n: number, takie: (a: number, b: number) => boolean): number[] {
  const p = Array.from({ length: n }, (_, i) => i), para = (i: number) => i ^ 1, zle = (i: number) => para(i) < n && takie(p[i], p[para(i)]);
  for (let runda = 0; runda < 3; runda++) for (let i = 1; i < n; i += 2) { if (!zle(i)) continue; for (let j = 1; j < n; j++) { if (j === i || j === para(i)) continue; [p[i], p[j]] = [p[j], p[i]]; if (!zle(i) && !zle(j)) break; [p[i], p[j]] = [p[j], p[i]]; } }
  return p;
}
