// Wzór koszulki liczony w shaderze, bez tekstury: słabszy telefon (profil „słaby”) nie dostaje malowanego projektu kompletu i obręcze, szachownica, szarfa czy połówki wychodziły tam gładkie.
// Te same wymiary co malarz projektu (wzorStroju.wzorKoszulki), metry w pozie spoczynkowej modelu; x rośnie w lewą stronę zawodnika, przód ma z > 0. Pas przez pierś: 1,335 ± 0,05 m (ukladPiersi). Herb i sponsor zostają tylko w projekcie.

const KODY: Record<string, number> = { pasy: 1, rekaw: 2, poziome: 3, polowki: 4, szarfa: 5, szachownica: 6, prazki: 7, pasPiers: 8, pasSrodek: 9, gradient: 10, pasSzeroki: 11 };
/** Numer wzoru dla uniformu uWzor: 0 — gładka (także nadruk tonalny, z daleka niewidoczny). */
export const kodWzoru = (wzor: string | undefined): number => KODY[wzor ?? ""] ?? 0;

/** float wzorStroju(w, p, x): ile drugiej barwy (0–1) w punkcie p; x — położenie w poprzek klatki (nadruk prosty przy każdym ułożeniu rąk). Wzory 1 i 2: pasyPionowe i polaRekawow (w materiale).
 *  Brzegi barw wygładza szerokość piksela (fwidth) — bez ząbków w zbliżeniu i bez migotania z daleka; nic nie kosztuje pamięci. */
export const WZOR_STROJU_GLSL = `
float brzegStroju(float d) { float s = clamp(fwidth(d) * 0.6, 1e-5, 0.01); return smoothstep(-s, s, d); }
float pasyPionowe(float x, float ax) { float q = x / 0.112 + 0.5, s = max(fwidth(q) * 0.5, 1e-5), d = 0.25 - abs(fract(q) - 0.5); return mix(smoothstep(-s, s, d), 0.5, smoothstep(0.3, 0.6, s)) * brzegStroju(0.195 - ax); }
float polaRekawow(float ax, float szew, float y) { return brzegStroju(ax - szew) * brzegStroju(y - 1.352); }
float pasStroju(float a, float b, float v) { float s = max(fwidth(v), 1e-4); return smoothstep(a - s, a + s, v) * (1.0 - smoothstep(b - s, b + s, v)); }
float wzorStroju(float w, vec3 p, float x) {
  if (w < 2.5) return 0.0;
  if (w < 3.5) { float q = (p.y - 1.02) * 5.0, k = abs(fract(q) - 0.75), s = max(fwidth(q), 1e-4); return (1.0 - smoothstep(0.25 - s, 0.25 + s, k)) * step(1.02, p.y) * step(p.y, 1.62); }
  if (w < 4.5) return max(brzegStroju(abs(p.x) - 0.212) * brzegStroju(p.y - 1.352), brzegStroju(x));
  if (w < 5.5) { float d = p.z > 0.02 ? x : -x, t = p.y - (1.07 + (0.26 - d) * 1.3415), b = p.y - (0.97 + (0.17 - d) * 1.1702); return abs(p.x) > 0.262 ? 0.0 : brzegStroju(-t) * brzegStroju(b); }
  if (w < 6.5) { vec2 q = vec2(x, p.y - 0.98) / 0.16, s = max(fwidth(q) * 1.5, vec2(1e-5)), d = clamp((0.25 - abs(fract(q) - 0.25 - step(0.75, fract(q)))) / s * 2.0, -1.0, 1.0); return 0.5 - 0.5 * d.x * d.y; }
  if (w < 7.5) { float q = abs(fract(x / 0.04 + 0.5) - 0.5) * 0.04, s = max(fwidth(x), 1e-4); return abs(p.x) > 0.25 ? 0.0 : mix(1.0 - smoothstep(0.004 - s * 0.5, 0.004 + s * 0.5, q), 0.2, smoothstep(0.012, 0.03, s)); }
  if (w < 8.5) return p.z > 0.02 && abs(p.x) < 0.23 ? pasStroju(1.285, 1.385, p.y) : 0.0;
  if (w < 9.5) return p.z > 0.02 ? pasStroju(-0.042, 0.042, x) : 0.0;
  if (w > 10.5) return p.z > 0.02 ? pasStroju(-0.085, 0.085, x) : 0.0;
  return 1.0 - clamp((p.y - 0.95) / 0.35, 0.0, 1.0);
}
`;
