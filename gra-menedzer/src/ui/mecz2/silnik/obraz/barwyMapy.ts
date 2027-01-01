// Barwy kropek na małej mapie. Kropka ma barwę koszulki z boiska, ale z telefonu granat i ciemna zieleń wyglądały tak samo, więc przed meczem mierzymy różnicę: jasność (L*) i odcień w przestrzeni Lab.
// Za mała — barwa rywala robi się jaśniejsza (odcień zostaje), a gdy obie są już jasne, ciemniejsza. Do tego rywal ma ciemną obwódkę, a my jasną, więc strony widać także bez rozróżniania barw.
type Lab = [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055), f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29), fo = (t: number) => (t > 6 / 29 ? t ** 3 : (108 / 841) * (t - 4 / 29));
export function naLab(kolor: string): Lab | null {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(kolor.trim()); if (!m) return null; const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1], [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** Barwa o tej jasności i odcieniu; nasycenie maleje tylko tyle, ile trzeba, żeby dała się wyświetlić. */
function zLab([L, a, b]: Lab): string {
  for (let k = 1; ; k -= 0.04) { const y = (L + 16) / 116, X = fo(y + (a * k) / 500) * 0.95047, Y = fo(y), Z = fo(y - (b * k) / 200) * 1.08883, q = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
    if (k <= 0 || q.every((v) => v > -0.002 && v < 1.002)) return "#" + q.map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255).toString(16).padStart(2, "0")).join(""); }
}
/** Różnica, którą widać na kropce wielkości 6 px: sama jasność (ok. 1/4 skali) albo mniejsza jasność i wyraźnie inny odcień. */
export const rozneNaMapie = (A: Lab, B: Lab): boolean => { const dL = Math.abs(A[0] - B[0]), dab = Math.hypot(A[1] - B[1], A[2] - B[2]); return dL >= 24 || (dL >= 12 && dab >= 55); };
/** Szkło mapy na murawie, parkiecie, śniegu i piasku: od ciemnego po jasne. Barwa rywala (z ciemną obwódką) musi się odcinać od ciemnego szkła. */ export const TLO_MAPY = 30, OD_TLA = 14;
export interface KropkiMapy { /** [dom, gość] */ barwy: [string, string]; obwodki: [string, string] }
export const OBWODKA_NASZYCH = "#ffffff", OBWODKA_RYWALA = "#05080d";
const gotowe = new Map<string, KropkiMapy>();
/** `nasi` — czyja drużyna jest gracza (0 dom, 1 gość); w meczu oglądanym bez swojej drużyny: gospodarze. */
export function kropkiMapy(barwy: readonly [string, string], nasi: 0 | 1): KropkiMapy {
  const k = `${barwy[0]}|${barwy[1]}|${nasi}`, z = gotowe.get(k); if (z) return z; const r = (1 - nasi) as 0 | 1, N = naLab(barwy[nasi]), R = naLab(barwy[r]), w: [string, string] = [barwy[0], barwy[1]];
  const dobra = (q: Lab): boolean => q[0] >= TLO_MAPY + OD_TLA && rozneNaMapie(N!, q);
  if (N && R && !dobra(R)) { let kosz = 1e9; for (let L = TLO_MAPY + OD_TLA; L <= 100; L++) { const c = L >= R[0] ? L - R[0] : (R[0] - L) * 1.6; /* raczej jaśniej */ if (c >= kosz) continue; const h = zLab([L, R[1], R[2]]), q = naLab(h); if (q && dobra(q)) { kosz = c; w[r] = h; } } }
  const o: [string, string] = nasi === 0 ? [OBWODKA_NASZYCH, OBWODKA_RYWALA] : [OBWODKA_RYWALA, OBWODKA_NASZYCH], q = { barwy: w, obwodki: o }; gotowe.set(k, q); return q;
}
