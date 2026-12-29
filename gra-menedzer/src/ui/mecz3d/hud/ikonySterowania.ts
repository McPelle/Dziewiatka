// Ikony przycisków meczu: pełne sylwetki zawodników (nasze rysunki, liczone ze szkieletu — kości o zwężającej się grubości),
// a nie kreskowe ludziki. Dane bez Reacta: rysuje je Sterowanie.tsx. Pole 48 × 48, y w dół.
type P = [number, number];
const f = (n: number) => +n.toFixed(2);
const kolo = (x: number, y: number, r: number) => `M${f(x + r)} ${f(y)}A${r} ${r} 0 1 1 ${f(x - r)} ${f(y)}A${r} ${r} 0 1 1 ${f(x + r)} ${f(y)}Z`;
/** Kość od a (promień ra) do b (promień rb): otoczka dwóch kół. */
function kosc(a: P, ra: number, b: P, rb: number): string {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, k = Math.atan2(dy, dx), o = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const p = (c: P, r: number, q: number): P => [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)], A = p(a, ra, k - o), B = p(b, rb, k - o), C = p(b, rb, k + o), D = p(a, ra, k + o);
  return `M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}L${f(C[0])} ${f(C[1])}L${f(D[0])} ${f(D[1])}Z${kolo(a[0], a[1], ra)}${kolo(b[0], b[1], rb)}`;
}
interface Poza { glowa: P; szyja: P; biodra: P; /** [łokieć, dłoń] — bliższa i dalsza */ reka: [P, P]; reka2: [P, P]; /** [kolano, kostka, palce] */ noga: [P, P, P]; noga2: [P, P, P] }
interface Sylwetka { blizej: string; dalej: string }
function sylwetka(z: Poza, sk = 1, prz: P = [0, 0], lustro = false): Sylwetka {
  const t = (p: P): P => [(lustro ? 48 - p[0] : p[0]) * sk + prz[0], p[1] * sk + prz[1]], s = (r: number) => +(r * sk).toFixed(2);
  const reka = ([l, d]: [P, P]) => kosc(t(z.szyja), s(2.5), t(l), s(1.75)) + kosc(t(l), s(1.75), t(d), s(1.35));
  const noga = ([k, st, pa]: [P, P, P]) => kosc(t(z.biodra), s(3.3), t(k), s(2.3)) + kosc(t(k), s(2.3), t(st), s(1.5)) + kosc(t(st), s(1.6), t(pa), s(1.15));
  const G = t(z.glowa);
  return { dalej: reka(z.reka2) + noga(z.noga2), blizej: kosc(t(z.szyja), s(4), t(z.biodra), s(3.4)) + kolo(G[0], G[1], s(3.7)) + noga(z.noga) + reka(z.reka) };
}
const SPRINT: Poza = { glowa: [21, 7], szyja: [17.5, 14.5], biodra: [13.5, 25.5], reka: [[24, 19], [28.5, 13.5]], reka2: [[9.5, 17.5], [6, 24]], noga: [[22.5, 29], [20.5, 38], [24.5, 39]], noga2: [[10, 34.5], [2.8, 37], [2.4, 41]] };
const PODANIE: Poza = { glowa: [18, 6.5], szyja: [15.5, 13.8], biodra: [16, 26], reka: [[8.8, 18.5], [5, 25]], reka2: [[22.5, 18], [27.5, 14]], noga: [[23.5, 32], [28, 39.5], [32.4, 38.6]], noga2: [[13.5, 34.5], [11.5, 43], [15.8, 44]] };
export interface Ikona { sylwetki: Sylwetka[]; /** piłka [x, y, r] */ pilka?: [number, number, number]; /** kreski w kolorze akcji */ kreski?: string; /** pełne kształty w kolorze akcji */ pelne?: string }
export const IKONY = {
  strzal: { sylwetki: [sylwetka({ glowa: [15.5, 7.5], szyja: [16, 15], biodra: [19, 26.5], reka: [[8.5, 17], [3.5, 12]], reka2: [[23.5, 19.5], [28.5, 16]], noga: [[28.5, 28.5], [36, 23], [39.2, 19.6]], noga2: [[17, 35], [13.5, 43], [17.8, 44.2]] })], pilka: [42.4, 10.5, 4.3], kreski: "M32.5 17.5L36.5 14.6M29.5 12.6L35 10.2M34.5 5.8L37 5" },
  podanieZiemia: { sylwetki: [sylwetka(PODANIE)], pilka: [38.4, 40, 4.1], kreski: "M33 28.5H44M40.4 24.9L44 28.5L40.4 32.1" },
  podanieGora: { sylwetki: [sylwetka({ ...PODANIE, noga: [[23.5, 31], [29.5, 36.5], [33.6, 34.4]] })], pilka: [41.4, 8.6, 4.3], kreski: "M35.5 30.5Q42.6 26 42.4 16.6M39 19.8L42.4 16.2L45.6 20" },
  prostopadle: { sylwetki: [sylwetka(SPRINT)], pilka: [31.5, 40, 4.1], kreski: "M38 35.8L42 40L38 44.2M43 35.8L47 40L43 44.2" },
  zwod: { sylwetki: [sylwetka({ glowa: [23, 6.8], szyja: [20.5, 14], biodra: [19, 26], reka: [[27.5, 18], [33, 13.4]], reka2: [[12.5, 16], [7, 21]], noga: [[26.5, 32], [24.5, 41.5], [28.8, 43]], noga2: [[12, 32], [9, 41.5], [4.8, 43]] })], pilka: [34.6, 41.4, 4.1], kreski: "M36 33C45 30 33 24 41.4 18M36.8 17.4L41.8 17.6L41 22.6" },
  oslona: { sylwetki: [sylwetka({ glowa: [18.5, 7.6], szyja: [17.5, 15], biodra: [15.5, 27], reka: [[10, 19], [3.6, 17]], reka2: [[24.5, 20], [29.5, 24.5]], noga: [[22.5, 33.5], [23.5, 42.5], [27.8, 44]], noga2: [[9.5, 34], [6, 42.5], [10, 44]] })], pilka: [34.4, 41, 4.1], pelne: "M38 7.5L45.5 10V17.4C45.5 22.6 42.2 26 38 28C33.8 26 30.5 22.6 30.5 17.4V10Z" },
  odbior: { sylwetki: [sylwetka({ glowa: [17.5, 9], szyja: [14.5, 16], biodra: [13, 28], reka: [[7.5, 21.5], [3.6, 27.5]], reka2: [[21.5, 20.5], [27.5, 18.5]], noga: [[23.5, 32], [32, 39.5], [36.2, 38]], noga2: [[10, 36], [4.6, 43], [8.8, 44.4]] })], pilka: [42, 38.4, 4], kreski: "M41.4 30.6V26.4M36.6 31.8L34.4 28.4M46 31.4L47.2 28.6" },
  pressing: { sylwetki: [sylwetka(SPRINT, 1, [16, 2])], kreski: "M3 13H17M1.5 21.5H14.5M4 30H16" },
  wslizg: { sylwetki: [sylwetka({ glowa: [9.5, 16.5], szyja: [13.5, 23], biodra: [21.5, 33], reka: [[21.5, 21.5], [27, 17.5]], reka2: [[7.5, 30.5], [6, 39]], noga: [[30.5, 36], [39, 39.4], [40.6, 35.4]], noga2: [[29.5, 30.6], [23.5, 39.4], [19.6, 40.2]] })], pilka: [43.6, 28.4, 3.8], kreski: "M8 45H40M1.5 45H4" },
  podwojenie: { sylwetki: [sylwetka(SPRINT, 0.68, [0, 6]), sylwetka(SPRINT, 0.68, [15.4, 6], true)], pilka: [24, 41, 3.9], kreski: "M18.6 5.4L24 9.6L29.4 5.4" },
  zmiana: { sylwetki: [sylwetka(SPRINT, 0.62, [14.4, 9.6])], kreski: "M6.4 27A18 18 0 0 1 35.6 10.2M36.4 4.6L36 10.6L30 10.4M41.6 21A18 18 0 0 1 12.4 37.8M11.6 43.4L12 37.4L18 37.6" },
  wyjscieBr: { sylwetki: [sylwetka({ glowa: [24, 17.4], szyja: [24, 24.4], biodra: [23.4, 34], reka: [[33.4, 18.5], [29.6, 9.6]], reka2: [[14.6, 18.5], [18.4, 9.6]], noga: [[31, 37], [32.6, 44.4], [36, 45.8]], noga2: [[17, 39], [11, 43.6], [9.6, 46.4]] })], pilka: [24, 6, 4.4], pelne: kolo(18, 8.6, 2.5) + kolo(30, 8.6, 2.5) },
} satisfies Record<string, Ikona>;
/** Łaty piłki (pięciokąt w środku i pięć przy brzegu) dla promienia r. */
export function latyPilki(x: number, y: number, r: number): string {
  const pk = (cx: number, cy: number, q: number, o: number) => "M" + [0, 1, 2, 3, 4].map((i) => { const a = o + (i * 2 * Math.PI) / 5; return `${f(cx + q * Math.cos(a))} ${f(cy + q * Math.sin(a))}`; }).join("L") + "Z";
  let d = pk(x, y, r * 0.38, -Math.PI / 2); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + ((i + 0.0) * 2 * Math.PI) / 5; d += pk(x + r * 0.86 * Math.cos(a), y + r * 0.86 * Math.sin(a), r * 0.27, a + Math.PI); }
  return d;
}
