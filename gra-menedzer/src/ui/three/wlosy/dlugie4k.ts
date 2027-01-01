// Długie włosy i bob na głowie 4K: droga pasma. Włos wychodzi z przedziałka, leży na czaszce, odchodzi od niej przy skroni, nad uchem albo na potylicy
// i dalej zwisa prosto: wzdłuż policzka, szyi i karku. WZÓR (zdjęcia CC0 z przodu i z boku): wewnętrzny brzeg fryzury przylega do twarzy — na wysokości oczu
// ok. 6,8 cm od osi, przy ustach 5,8 cm, przy brodzie 5,2 cm, na szyi 3–4,7 cm; zewnętrzny obrys ok. 10,5 cm przy oczach i 11,5 cm przy ustach. Między nimi nie ma dziury.
// Wcześniej pasmo rosło krokami po 2,6 cm z dużą bezwładnością: odlatywało 5 cm od głowy i włosy stały jak namiot, z odkrytym uchem i policzkiem.
// Czysty TypeScript (bez three.js), liczone z ziarna osoby.

import { skosPrzedUchem } from "./liniaKobiet";

type V = [number, number, number];
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mi = (a: number, b: number, t: number) => a + (b - a) * t;

/** Cechy długiej fryzury jednej osoby. */
export interface CechyDlugich {
  /** azymut [rad od przodu], przy którym przednie pasma odchodzą od czaszki, po lewej (x < 0) i prawej: ok. 1,0 — przy policzku, ponad 2 — założone za ucho */ brzeg: [number, number];
  /** objętość 0,75…1,25 */ obj: number;
  /** kształt łuku nad czołem: 1,35 — ostry skos przez skroń, 1,9 — prawie po kole */ luk: number;
  /** wysokość końców w układzie głowy [m] */ kon: number;
  /** podwinięcie końców do środka 0…1 */ pod: number;
  /** linia włosów na przedziałku: kąt od czubka ku czołu [rad] (z maski włosów osoby) */ czolo: number;
  /** na szyi szalik: włosy wchodzą pod niego */ szalik?: boolean;
  /** małżowina tej osoby: środek y, z, połowa wysokości i głębokości [m] */ ucho: [number, number, number, number];
  /** siła łuku linii włosów (liniaKobiet.lukLinii): wysokość skroni */ skron: number;
  /** przedziałek: odległość od środka głowy [m], ujemna — po stronie x < 0 */ prz: number;
  /** fale: wychylenie [m] i długość fali [m] */ fala: number; skok: number;
}
export function cechyDlugich(styl: string, ziarno: number, dl = 1, szalik = false, srodek = false): CechyDlugich {
  let a = (Math.floor(ziarno * 1e6) ^ 0x5bd1e995) >>> 0; const l = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bob = styl.startsWith("bob"), fale = styl === "fale", kr = styl === "krecone", br = () => mi(0.90, 1.00, l()), za = bob || kr ? 9 : l(); // za ucho: częściej jedna strona, rzadziej obie
  const L = br(), P = br(), strona = l() < 0.5; return { brzeg: [za < 0.16 || (za < 0.40 && strona) ? 2.0 : L, za < 0.16 || (za < 0.40 && !strona) ? 2.0 : P],
    obj: mi(0.8, 1.2, l()) * (fale ? 1.12 : kr ? 1.45 : 1), luk: mi(1.35, 1.8, l()), prz: ((z, a, b) => (srodek || z < 0.45 ? mi(-0.002, 0.002, a) : mi(0.010, 0.024, a) * (b < 0.5 ? 1 : -1)))(l(), l(), l()), kon: -(bob ? mi(0.098, 0.126, l()) : kr ? 0.165 : mi(0.188, 0.212, l())) * dl, pod: styl === "bobPodw" ? 1 : bob ? 0.45 : 0.2, fala: fale ? mi(0.0065, 0.0095, l()) : 0.0014, skok: fale ? mi(0.062, 0.084, l()) : 0.13, czolo: 0.87, szalik, ucho: [-0.011, -0.08, 0.042, 0.031], skron: 1 };
}
const SA = 72, SY = 20, SY0 = -0.14, SDY = 0.01; /** Odległość skóry od osi głowy w zależności od kierunku i wysokości (układ środka czaszki) — raz na głowę; szukanie jej osobno dla każdego punktu pasma trwało dłużej niż reszta fryzury. */
export function profilSkory(promien: (q: V) => number): Float32Array { const T = new Float32Array(SA * SY); for (let a = 0; a < SA; a++) { const az = ((a + 0.5) / SA - 0.5) * 2 * Math.PI, s = Math.sin(az), c = Math.cos(az); for (let j = 0; j < SY; j++) { const y = SY0 + j * SDY; let r = 0.07; for (let k = 0; k < 6; k++) { const R = promien([r * s, y, r * c]); r = 0.5 * r + 0.5 * Math.sqrt(Math.max(0.0016, R * R - y * y)); } T[j * SA + a] = r; } } return T; }
export const zProfilu = (T: Float32Array, az: number, y: number): number => { const fa = (az / (2 * Math.PI) + 0.5) * SA - 0.5, fy = Math.max(0, Math.min(SY - 1.001, (y - SY0) / SDY)), a0 = Math.floor(fa), j = Math.floor(fy), ta = fa - a0, ty = fy - j, A = (a0 + SA) % SA, B = (a0 + 1) % SA; return (T[j * SA + A] * (1 - ta) + T[j * SA + B] * ta) * (1 - ty) + (T[(j + 1) * SA + A] * (1 - ta) + T[(j + 1) * SA + B] * ta) * ty; };
/** Upięte włosy kobiety (kok, kucyk, warkocz) z przedziałkiem: odległość linii od środka głowy [m] albo null — zaczesane prosto do tyłu. Ok. dwie trzecie ma przedziałek: bez niego upięcie wyglądało od przodu jak krótka męska fryzura. */
export function przedzialekUpietych(styl: string | null | undefined, kobieta: boolean, ziarno: number): number | null { if (!kobieta || !/^(kok|kucyk|warkocz)$/.test(styl ?? "")) return null; const h = (ziarno * 37.7 + 0.13) % 1, g = (ziarno * 91.3 + 0.57) % 1; return h > 0.68 ? null : h < 0.3 ? (g - 0.5) * 0.003 : (0.010 + 0.013 * g) * ((ziarno * 53.1) % 1 < 0.5 ? 1 : -1); }
/** Po której stronie przedziałka rośnie włos: linia biegnie od czoła do czubka, na potylicy schodzi się do środka. `q` — względem środka czaszki. */
export const liniaPrzedzialka = (c: CechyDlugich, fi: number): number => c.prz * ss(-1.1, -0.35, fi) + 0.0009 * Math.sin(fi * 9 + c.prz * 300);
/** Włosy założone za ucho: najniższa wysokość pasma [rad] na kierunku `az` [rad od przodu] — od linii włosów na skroni (liniaKobiet.skosPrzedUchem), po wierzchu małżowiny tej osoby i zaraz za nią swobodnie w dół. Ucho każdej osoby jest gdzie indziej: stała wysokość (o 2–3 cm za duża u kobiet) zostawiała nad nim i za nim wygolone pole z twardą krawędzią. */
export const progZaUcho = (az: number, c: Pick<CechyDlugich, "ucho" | "skron">): number => { const z = (0.077 * Math.cos(az)) / Math.max(0.05, Math.sin(az)) - 0.072, t = (z - c.ucho[1]) / (c.ucho[3] * 1.06); return Math.max(az < 1.5 ? skosPrzedUchem(az * 57.29578, c.skron) + 0.02 : -9, Math.abs(t) < 1 ? Math.atan2(c.ucho[0] + c.ucho[2] * Math.sqrt(1 - t * t) + 0.0025 - 0.012, 0.080) : -9); };
/** Wysokość [rad], na której przednie pasma założone za ucho mijają skroń i małżowinę: najwyżej nad nią, w obie strony łagodnie niżej. */
const grzbietUcha = (az: number, c: CechyDlugich): number => { const a = Math.atan2(0.077, c.ucho[1] + 0.072); return Math.atan2(c.ucho[0] + c.ucho[2] + 0.004 - 0.012, 0.080) - 0.24 * (1 - Math.exp(-(((az - a + 0.06) / 0.36) ** 2))); };
/** Droga pasma z nasady `p0`. `w` — warstwa 0 (przy skórze) … 1 (wierzch), `los` — odchyłki wspólne dla kępki: azymut [rad], długość [m], faza fali [rad]. `promien` — promień skóry od środka czaszki `C` w kierunku q. */
export function drogaDluga(C: V, promien: (q: V) => number, skora: Float32Array, p0: V, strona: 1 | -1, c: CechyDlugich, w: number, seg: number, los: { az: number; kon: number; faza: number }): V[] {
  const q0: V = [p0[0] - C[0], p0[1] - C[1], p0[2] - C[2]], r0 = Math.hypot(q0[0], q0[1], q0[2]), el0 = Math.asin(Math.max(-1, Math.min(1, q0[1] / r0))), az0 = Math.atan2(Math.max(0, q0[0] * strona), q0[2]), A = c.brzeg[strona < 0 ? 0 : 1];
  const kier = (az: number, el: number): V => [Math.sin(az) * Math.cos(el) * strona, Math.sin(el), Math.cos(az) * Math.cos(el)];
  // gdzie pasmo odchodzi od czaszki: z przedziałka tym bardziej z tyłu, im dalej od czoła rośnie; z boku głowy prawie pionowo w dół
  const fi = Math.atan2(q0[2], q0[1]), lat = Math.abs(q0[0]) / r0, gora = 1 - ss(0.3, 0.78, lat), x = Math.max(0, Math.min(1, (c.czolo - fi) / (c.czolo + 1.05))), aG = A + (Math.PI - A) * Math.pow(x, 1.2), aB = Math.max(A, az0 + 0.06);
  const a1 = mi(aB, aG, gora), az1 = Math.min(Math.PI, a1 + mi(Math.abs(los.az) * 1.4, los.az, ss(0.05, 0.4, a1 - A))) /* przednie pasma odchylają się tylko do tyłu: pojedyncze przed brzegiem fryzury wyglądało jak drut na policzku */, elK = Math.min(0.06 + 0.32 * w * (1 - ss(2.2, 2.9, az1) * 0.5), az0 < A ? el0 - 0.05 : 9); // nasady na skroni przed brzegiem fryzury najpierw schodzą do tego brzegu — zwisając wprost, robiły przed nim pojedyncze paski
  const zaU = A > 1.6, gr = (el: number, az: number) => w * c.obj * (0.0032 + 0.0138 * (1 - ss(0.05, 0.90, el))) * (zaU ? 1 - 0.78 * Math.exp(-(((az - 1.45) / 0.55) ** 2)) : 1); // grubość masy włosów: na czubku płasko, przy skroni i niżej do ok. 1,7 cm; założone za ucho przylegają do głowy
  // łuk nad czołem: przednie pasma schodzą skosem przez skroń (zdjęcia: zaokrąglony brzeg, nie prostokąt), dalsze — po kole
  const wyk = 2 / (zaU ? mi(1.2, 2.1, ss(0.08, 0.5, x)) : mi(c.luk, 2.1, ss(0.05, 0.42, x) * gora + (1 - gora) * 0.6));
  const ciec = Math.min(0.0032, (0.33 / seg) ** 2 / 0.72 - 0.0005); // rzadka siatka: długi odcinek ścina krzywiznę głowy i chował się pod skórą przy przedziałku
  const P: V[] = [p0]; let ro: number, y: number;
  if (el0 > elK + 0.03 || (zaU && az0 < 1.9)) { const n = 12; for (let i = 1; i <= n; i++) { const t = (i / n) * 1.5708, f = Math.pow(Math.max(0, Math.sin(t)), wyk), az = mi(az0, az1, f), nat = mi(elK, el0, Math.pow(Math.max(0, Math.cos(t)), wyk)), el = !zaU ? nat : Math.max(progZaUcho(az, c), mi(nat, mi(Math.min(nat, Math.max(progZaUcho(az, c), grzbietUcha(az, c)) + 0.010 + 0.05 * w), nat, ss(0, 0.65, x)), ss(0.45, 1.15, az))) /* założone za ucho: pasma z przodu głowy biegną wzdłuż linii włosów na skroni, tuż nad małżowiną i za nią w dół, dalsze układają się nad nimi */, k = kier(az, el), r = promien(k) + 0.0008 + (0.0011 + ciec) * Math.min(1, i / 2) + gr(el, az) * ss(-0.05, 0.85, i / n); P.push([C[0] + k[0] * r, C[1] + k[1] * r, C[2] + k[2] * r]); } }
  const z = P[P.length - 1]; ro = Math.hypot(z[0] - C[0], z[2] - C[2]); y = z[1] - C[1]; if (P.length === 1) ro += gr(0, az0);
  // zwis: pasma przy skórze schodzą się ku szyi razem z linią żuchwy, wierzchnie opadają prawie pionowo i lekko się rozchodzą; końce bobu zawijają się do środka
  const y1 = y, yK = Math.min(y - 0.012, c.kon + los.kon - C[1] - (c.kon > -0.16 || az1 < 2.2 ? 0 : 0.020 * ss(2.2, 3.05, az1)) /* na środku pleców najdłuższe: dół fryzury łukiem */), azK = P.length === 1 ? Math.min(Math.PI, az0 + 0.03) : az1, n2 = Math.max(6, Math.round((y1 - yK) / 0.012));
  // bark (pomiar ubrania kibica i trenera, układ włosów): przy 90° leży ok. 14 cm pod środkiem czaszki, więc dłuższe włosy rozdzielają się na nim — bliższe twarzy spadają przed bark, dalsze na plecy i tam leżą na tkaninie
  const przed = azK < (A > 1.6 ? 1.62 : 1.76) + los.az * 1.2, azC = c.kon > -0.16 ? azK : przed ? A * 1.17 + Math.max(0, azK - A) * 0.28 /* kosmyk przed barkiem wisi pod skronią, nie przed szyją: z profilu z drugiej strony wyglądał jak odcięty od fryzury */ : azK, xP = Math.sin(azK) * ro, tylne = c.kon <= -0.16 && !przed, wz = przed && c.kon <= -0.16 ? Math.max(w, 0.7 * ss(1.2, 1.6, azK)) : w /* spod ucha na przód idą tylko z wierzchem fryzury: te przy szyi wisiały między włosami a karkiem jako osobny kosmyk, u każdego taki sam */;
  const pow = (az: number, yy: number): number => { let rs = (yy > -0.125 ? Math.min(zProfilu(skora, az * strona, yy), mi(0.13, 0.064, ss(-0.045, -0.115, yy))) : 0.058) + 0.0022 + 0.005 * wz; if (az > 1.7 && yy < -0.11) rs = mi(rs, Math.max(rs, 0.082 + (-0.122 - yy) * mi(1.35, 0.58, ss(2.35, 3.1, az)) + 0.006 + 0.009 * wz), ss(1.7, 2.1, az)); return rs; }; // skóra, kark i plecy
  const zP = Math.cos(azK) * ro, zwez = P.length === 1 ? Math.max(0, 1 - 0.048 / Math.max(0.01, xP)) /* rosnące nisko za uchem idą na kark */ : 0.40 * ss(0.050, 0.100, xP) /* boczne cofają się za bark */, xK = xP * (1 - zwez); let zK = zP, zPop = zP + 1e-4; for (let n = 0; n < 4; n++) { const rs = pow(Math.atan2(xK, zK), -0.145); zK = Math.min(zK, -Math.sqrt(Math.max(1e-6, rs * rs - xK * xK))); }
  for (let i = 1; i <= n2; i++) { const yy = mi(y1, yK, i / n2), d = y1 - yy, kd = ss(0.035, 0, yy - yK), wew = ro - 0.022 * ss(0, 0.12, d) - 0.010 * ss(0.10, 0.2, d), zew = ro + 0.008 * c.obj * ss(0, 0.08, d) - 0.006 * ss(0.10, 0.2, d); const prosto = mi(wew, zew, wz) - 0.016 * c.pod * kd * (0.4 + 0.6 * wz);
    const odleglosc = (az: number): number => { let rr = Math.max(prosto, pow(az, yy));
      if (c.szalik) { const cz = 0.5 + 0.5 * Math.cos(az), yS = -0.066 - 0.075 * cz * cz; rr = Math.min(rr, mi(0.3, 0.074 + 0.012 * wz, ss(yS + 0.05, yS + 0.002, yy) * ss(yS - 0.105, yS - 0.07, yy))); } // szalik (pomiar: wierzch zwoju 7 cm pod środkiem czaszki z tyłu, 14 cm z przodu, promień 7–12 cm): włosy chowają się pod nim i wychodzą dołem
      return rr; };
    let az = mi(azK, azC, przed ? ss(-0.02, -0.135, yy) : ss(-0.07, -0.155, yy)), rr = odleglosc(az);
    if (tylne) { // za barkiem włosy wiszą prosto w dół, od ucha lekko odchylone do tyłu, potem leżą na plecach: liczone w centymetrach (w bok i w tył). Liczone samym kątem zbiegały się na karku jak związane, a fala łamała się na barku
      const k = prosto / ro, X = xP * k * (1 - zwez * ss(0.0, -0.135, yy)); let Z = Math.min(zPop, mi(zP * k, Math.min(zP * k, zK), ss(-0.045, -0.150, yy)));
      for (let n = 0; n < 3; n++) { const rs = pow(Math.atan2(X, Z), yy); if (X * X + Z * Z < rs * rs) Z = -Math.sqrt(Math.max(Z * Z, rs * rs - X * X)); } zPop = Z; az = Math.atan2(X, Z); rr = Math.hypot(X, Z); if (c.szalik) rr = Math.min(rr, odleglosc(az)); }
    P.push([C[0] + Math.sin(az) * strona * rr, C[1] + yy, C[2] + Math.cos(az) * rr]); }
  // równe odcinki na długości (tekstura pasma) i wspólna fala sąsiednich pasm
  const s: number[] = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); const L = s[s.length - 1], W: V[] = []; let j = 1;
  for (let i = 0; i <= seg; i++) { const u = i / seg, d = L * (seg <= 12 ? u * (0.45 + 0.55 * u) /* dalsze plany: mało odcinków, więc gęściej przy nasadzie — pierwszy odcinek miał 5 cm, ścinał krzywiznę głowy i przy przedziałku zostawała łysa łatka */ : u); while (j < s.length - 1 && s[j] < d) j++; const t = Math.min(1, Math.max(0, (d - s[j - 1]) / Math.max(1e-6, s[j] - s[j - 1]))), a = P[j - 1], b = P[j], q: V = [mi(a[0], b[0], t), mi(a[1], b[1], t), mi(a[2], b[2], t)];
    if (c.fala > 0) { const am = c.fala * ss(0.04, 0.17, d), az = Math.atan2((q[0] - C[0]) * strona, q[2] - C[2]), f = ((C[1] - q[1]) / c.skok) * 6.2832 + az * 1.4 + los.faza /* fala zależy od wysokości, więc sąsiednie pasma wyginają się razem */, tx = Math.cos(az) * mi(strona, 1, ss(2.4, 3.0, az)) /* na środku pleców obie połowy falują w tę samą stronę — inaczej rozchodziły się i było widać kołnierz */, tz = -Math.sin(az), rx = Math.sin(az) * strona, rz = Math.cos(az), o1 = (Math.sin(f) - 0.7 * (1 - ss(0.1, 0.55, az - A))) * am /* brzeg przy twarzy faluje ku policzkowi, nie za ucho */, o2 = Math.max(-0.0015, Math.cos(f) * am * 0.7); q[0] += tx * o1 + rx * o2; q[2] += tz * o1 + rz * o2; }
    W.push(q); }
  return W;
}
