// Kształt brwi osoby — jedna formuła dla postaci 3D (twarzSkora4k), portretu z menu (twarz3d) i sprawdzianu podobieństwa (miaryTwarzy). Czysty TS i GLSL.
// u — miejsce wzdłuż brwi (0 przy nosie, 1 ogon), los — liczba osoby 0…1, b — grubość, łuk, kąt z DNA albo z edytora. Wynik: wysokość osi brwi i połowa grubości [m, układ portretu].
export const GLSL_BREW = /* glsl */ `
vec2 brewKsztalt(float u, float los, vec3 b) {
  float sz = 0.50 + 0.24 * fract(los * 3.71), h = abs((u - sz) / (u < sz ? sz : 1.15 - sz)), ostr = mix(1.15, 2.7, fract(los * 17.3)); // szczyt w połowie albo w 3/4 długości, kanciasty albo okrągły
  float y = 0.0063 + (fract(los * 31.7) - 0.5) * 0.0032 + (0.0010 + 0.0036 * clamp(0.42 + b.y, 0.0, 1.6)) * (1.0 - pow(h, ostr)) + b.z * 0.009 * (u - 0.45)
    - 0.0019 * fract(los * 23.7) * exp(-u * u / 0.03) - smoothstep(0.78, 1.1, u) * 0.0036 * fract(los * 41.3); // początek opuszczony (kształt S), ogon prosty albo opadający
  return vec2(y, (0.0026 + 0.0042 * b.x) * mix(0.84, 1.42, smoothstep(0.05, 0.95, u)) /* POMIAR na 28 portretach: 6,5 mm przy nosie, 6,6 w połowie, 5,9 na trzech czwartych; bez tego 7,4 / 6,0 / 4,2 — ciężki początek i ogon jak nitka */ * mix(1.0, 1.25 - 0.5 * clamp(u, 0.0, 1.0), fract(los * 29.1))); // równa albo zwężająca się ku skroni
}
`;
const fr = (x: number) => x - Math.floor(x), kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), ss = (a: number, b: number, x: number) => { const t = kl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function brewKsztalt(u: number, los: number, b: readonly [number, number, number]): [number, number] {
  const sz = 0.5 + 0.24 * fr(los * 3.71), h = Math.abs((u - sz) / (u < sz ? sz : 1.15 - sz)), ostr = 1.15 + (2.7 - 1.15) * fr(los * 17.3);
  const y = 0.0063 + (fr(los * 31.7) - 0.5) * 0.0032 + (0.001 + 0.0036 * kl(0.42 + b[1], 0, 1.6)) * (1 - Math.pow(h, ostr)) + b[2] * 0.009 * (u - 0.45) - 0.0019 * fr(los * 23.7) * Math.exp((-u * u) / 0.03) - ss(0.78, 1.1, u) * 0.0036 * fr(los * 41.3);
  return [y, (0.0026 + 0.0042 * b[0]) * (0.84 + 0.58 * ss(0.05, 0.95, u)) * (1 + (0.25 - 0.5 * kl(u, 0, 1)) * fr(los * 29.1))];
}
