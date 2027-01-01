// Grafika 4K — wnętrze ust: uśmiech, krzyk i grymas z bliska (zęby, język, wnętrze policzków).
// ZDJĘCIA „PRZED” (docs/zrzuty/grafika-220/20-usta-przed-po.jpg): dziąsło namalowane na brzegu siecznym górnych zębów, język wisiał nad dolnymi zębami i je zasłaniał, przy szeroko otwartych ustach wnętrze policzka
// wychodziło przed skórę obok kącików, a jama ust świeciła na koralowo. Tu ta sama siatka modelu (MakeHuman, CC0) dostaje:
//  • łuk zębów w milimetrach: `uv.x` — odległość od środka łuku, `uv.y` — od brzegu siecznego (dolny łuk +2); z tego shader rysuje 14 osobnych koron o ludzkich szerokościach i wysokościach;
//  • język obracany z żuchwą jak dolne zęby (dawniej tylko przesuwany), więc leży na dnie jamy ust za nimi;
//  • wnętrze policzków cofnięte pod skórę przy opuszczonej żuchwie.
// Miary koron: PubMed 25858215 (412 odlewów: siekacz przyśrodkowy górny 8,7 × 10,2 mm, boczny 6,8 × 8,6, kieł 7,8 × 9,9); dolne „?”. Bez tekstur; WebGPU rysuje dawną mapę łuku (te same szerokości).
import * as THREE from "three";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Długość łuku i wysokość korony w jednostkach UV: `uv.x` = 0,5 + s / LUK, `uv.y` = d / KORONA [m]. */
const LUK = 0.131, KORONA = 0.0135;
/** Dolny łuk wyżej: brzegi siekaczy górnych i dolnych na jednej wysokości w spoczynku (jak u człowieka z rozluźnioną żuchwą); w modelu dolne stały 9 mm pod linią warg i w krzyku chowały się za dolną wargą. */
const DOLNE_WYZEJ = 0.002;

/** Łuk zębów: `uv` w milimetrach zamiast kąta i wysokości całego łuku (przednie zęby dolne zaczynały się w 2/5 mapy, a górne miały korony po 15 mm). */
export function miaryZebow(g: THREE.BufferGeometry, szczeka: Atr | undefined): void {
  const P = g.getAttribute("position") as Atr, U = g.getAttribute("uv") as Atr | undefined; if (!U || !szczeka || g.userData.miaryZebow) return; g.userData.miaryZebow = true; const N = 72, F = new Float32Array(P.count * 2); // liczby zmiennoprzecinkowe: mapa modelu jest zapisana w 16 bitach 0–1 i gubiła numer łuku
  for (const dol of [false, true]) {
    const L: number[] = []; for (let i = 0; i < P.count; i++) if ((-szczeka.getY(i) > 0.007) === dol) L.push(i); if (!L.length) continue;
    // po kącie łuku (dawne uv.x): brzeg sieczny i przednia ściana — z nich długość łuku
    const brzeg = new Array(N + 1).fill(NaN) as number[], px = new Array(N + 1).fill(NaN) as number[], pz = new Array(N + 1).fill(-9) as number[], k = (u: number) => Math.max(0, Math.min(N, Math.round(u * N)));
    for (const i of L) { const q = k(U.getX(i)), y = P.getY(i), z = P.getZ(i), r = Math.hypot(P.getX(i), z - 0.1); if (Number.isNaN(brzeg[q]) || (dol ? y > brzeg[q] : y < brzeg[q])) brzeg[q] = y; if (r > pz[q]) { pz[q] = r; px[q] = i; } }
    const znane = brzeg.map((_, q) => q).filter((q) => !Number.isNaN(brzeg[q])), srodek = (T: number[], q: number) => { let a = znane[0], b = znane[znane.length - 1]; for (const z of znane) { if (z <= q) a = z; if (z >= q) { b = z; break; } } return a === b ? T[a] : T[a] + ((T[b] - T[a]) * (q - a)) / (b - a); };
    const X = px.map((i) => (Number.isNaN(i) ? NaN : P.getX(i))), Z = px.map((i) => (Number.isNaN(i) ? NaN : P.getZ(i))), B0 = brzeg.map((_, q) => srodek(brzeg, q)), X0 = X.map((_, q) => srodek(X, q)), Z0 = Z.map((_, q) => srodek(Z, q));
    const gl = (T: number[]) => T.map((v, q) => (T[Math.max(0, q - 1)] + 2 * v + T[Math.min(N, q + 1)]) / 4), B = gl(gl(B0)), S = new Array(N + 1).fill(0) as number[], m = N / 2; for (let q = m + 1; q <= N; q++) S[q] = S[q - 1] + Math.hypot(X0[q] - X0[q - 1], Z0[q] - Z0[q - 1]); for (let q = m - 1; q >= 0; q--) S[q] = S[q + 1] - Math.hypot(X0[q] - X0[q + 1], Z0[q] - Z0[q + 1]);
    const lin = (T: number[], u: number) => { const f = Math.max(0, Math.min(N, u * N)), a = Math.min(N - 1, Math.floor(f)); return T[a] + (T[a + 1] - T[a]) * (f - a); };
    for (const i of L) { const u = U.getX(i), d = dol ? lin(B, u) - P.getY(i) : P.getY(i) - lin(B, u); if (dol) P.setY(i, P.getY(i) + DOLNE_WYZEJ - 0.85 * Math.max(0, lin(B, u) - B[m])); /* dolny łuk prawie płaski: w modelu trzonowce wznosiły się o 8 mm i z boku otwartych ust sterczały jak kieł */ F[i * 2] = 0.5 + lin(S, u) / LUK; F[i * 2 + 1] = Math.max(0, Math.min(1, d / KORONA)) + (dol ? 2 : 0); }
  }
  P.needsUpdate = true; g.setAttribute("uv", new THREE.BufferAttribute(F, 2));
}

/** Ruch języka przy opuszczaniu żuchwy z ruchu dolnych zębów (obrót żuchwy zapisany w ich morfie): czubek zostaje za siekaczami, nasada prawie stoi. */
export function jezykZaZuchwa(jez: THREE.BufferGeometry, j: Atr | undefined, zeby: THREE.BufferGeometry, z: Atr | undefined): void {
  if (!j || !z || jez.userData.zZuchwa) return; jez.userData.zZuchwa = true; const P = zeby.getAttribute("position") as Atr, Q = jez.getAttribute("position") as Atr;
  // dopasowanie liniowe dy, dz od (y, z) — najmniejsze kwadraty na punktach dolnego łuku
  const A = [0, 0, 0, 0, 0, 0], by = [0, 0, 0], bz = [0, 0, 0], y0 = 1.688, z0 = 0.14; for (let i = 0; i < P.count; i++) { if (-z.getY(i) < 0.007) continue; const a = P.getY(i) - y0, b = P.getZ(i) - z0; A[0]++; A[1] += a; A[2] += b; A[3] += a * a; A[4] += a * b; A[5] += b * b; const w = [1, a, b]; for (let k = 0; k < 3; k++) { by[k] += w[k] * z.getY(i); bz[k] += w[k] * z.getZ(i); } }
  if (A[0] < 12) return; const [n, sa, sb, aa, ab, bb] = A, M = new THREE.Matrix3().set(n, sa, sb, sa, aa, ab, sb, ab, bb).invert(), fy = new THREE.Vector3(...(by as [number, number, number])).applyMatrix3(M), fz = new THREE.Vector3(...(bz as [number, number, number])).applyMatrix3(M);
  for (let i = 0; i < Q.count; i++) { const a = Q.getY(i) - y0, b = Q.getZ(i) - z0; j.setXYZ(i, 0, Math.min(0, fy.x + fy.y * a + fy.z * b) - 0.0125 /* przy otwartych ustach język opada płasko na dno: grzbiet na wysokości brzegów dolnych zębów, nad nim ciemna jama */, fz.x + fz.y * a + fz.z * b); } for (let i = 0; i < Q.count; i++) Q.setXYZ(i, Q.getX(i), Q.getY(i) - 0.0035, Q.getZ(i) - 0.0015); /* w spoczynku też niżej: przy lekko uchylonych ustach między zębami był różowy pas zamiast ciemnej szpary */ Q.needsUpdate = true; (j as THREE.BufferAttribute).needsUpdate = true;
}

/** Miny ust, które w modelu robiły co innego, niż mówi nazwa (zmierzone na siatce, środek ust, waga 1). Wargi rozdzielone po ruchu żuchwy.
 *  • e_warDolDol „dolna warga w dół” — był wywinięciem warg („mouth-eversion” MakeHuman): dolną podnosił o 4 mm i wysuwał o 7, górną ściągał w dół, każda mocna mina robiła się dzióbkiem. Teraz dolna warga schodzi o 4,2 mm
 *    i odsłania dolne zęby (krzyk, ból); waga ujemna — idzie w górę.
 *  • e_brodaUn „broda uniesiona” (smutek, zaciśnięta złość) — otwierał usta o 15 mm i szczerzył zęby. Teraz: broda i dolna warga w górę, bruzda pod wargą głębsza.
 *  • e_policzkiUn „policzki uniesione” (uśmiech) — opuszczał przy tym dolną wargę o 8 mm i brodę o 5. Żuchwa zostaje: ma własny morf. */
export function minyUst(g: THREE.BufferGeometry, d: Record<string, number>, M: Atr[]): void {
  const P = g.getAttribute("position") as Atr, J = M[d.e_szczeka], dol = d.e_warDolDol, br = d.e_brodaUn, pol = d.e_policzkiUn; if (!J || dol == null || br == null || pol == null || g.userData.minyUst) return; g.userData.minyUst = true; const A = new Float32Array(P.count * 3), B = new Float32Array(P.count * 3), C = new Float32Array(P.count * 3), p0 = M[pol];
  for (let i = 0; i < P.count; i++) { C[i * 3] = p0.getX(i); C[i * 3 + 1] = p0.getY(i); C[i * 3 + 2] = p0.getZ(i); const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.abs(x), k = ss(0.013, 0.024, -J.getY(i)); if (y > 1.585 && y < 1.73 && z > 0.02) { const r = 1 - 0.7 * ss(0.004, 0.022, -J.getY(i)); for (let e = 0; e < 3; e++) C[i * 3 + e] *= r; } if (y < 1.645 || y > 1.71 || a > 0.036 || z < 0.12) continue;
    const w = k * ss(0.0325, 0.011, a) * ss(1.662, 1.689, y); A[i * 3] = Math.sign(x) * 0.0008 * w * ss(0.003, 0.014, a); A[i * 3 + 1] = -0.0042 * w; A[i * 3 + 2] = -0.0008 * w * ss(1.68, 1.69, y);
    const s = ss(0.034, 0.012, a), b = k * s * ss(1.647, 1.666, y), g0 = (1 - k) * s * ss(1.704, 1.694, y) * ss(1.69, 1.692, y); B[i * 3 + 1] = 0.0026 * b + 0.0007 * g0; B[i * 3 + 2] = k * s * (0.0019 * ss(1.679, 1.687, y) - 0.0011 * Math.exp(-(((y - 1.6765) / 0.0042) ** 2)) + 0.0006 * Math.exp(-(((y - 1.662) / 0.008) ** 2))) + 0.0005 * g0; }
  const wn = g.getAttribute("uv") as Atr | undefined, gor = d.e_wargaGora; if (wn && gor != null) { const m = M[gor], G = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { G[i * 3] = m.getX(i); G[i * 3 + 1] = m.getY(i); G[i * 3 + 2] = m.getZ(i); if (wnetrzeUst(wn.getX(i), wn.getY(i)) && P.getZ(i) > 0.14 && -J.getY(i) < 0.013) G[i * 3 + 2] -= 0.004 * ss(1.6943, 1.698, P.getY(i)); } const a = new THREE.BufferAttribute(G, 3); a.name = m.name; M[gor] = a; } // śluzówka górnej wargi zostaje za nią (składała się i wychodziła na czerwień)
  for (const [nr, T] of [[dol, A], [br, B], [pol, C]] as [number, Float32Array][]) { const a = new THREE.BufferAttribute(T, 3); a.name = M[nr].name; M[nr] = a; }
}

/** Punkt wnętrza ust na siatce skóry: osobny kawałek mapy UV (reszta głowy kończy się na v = 0,851). */
export const wnetrzeUst = (u: number, v: number) => u > 0.757 && v > 0.857;
/** Wnętrze policzków i warg pod skórą przy szeroko otwartych ustach: ile trzeba, liczone na siatce (żuchwa 0,8, uśmiech, rozciągnięcie), dodane do morfu żuchwy. */
export function schowajWnetrzeUst(g: THREE.BufferGeometry, d: Record<string, number>, M: Atr[]): void {
  const P = g.getAttribute("position") as Atr, U = g.getAttribute("uv") as Atr | undefined, I = g.getIndex()?.array, J = M[d.e_szczeka]; if (!U || !I || !J || g.userData.wnetrzeUst) return; g.userData.wnetrzeUst = true;
  const W = 0.8, poza: [string, number][] = [["korekta4k", 1], ["e_szczeka", W], ["e_usmL", 0.5], ["e_usmP", 0.5], ["e_rozciag", 0.31], ["e_wargaGora", 0.41], ["e_warDolDol", 0.52], ["e_policzkiUn", 0.33]], akt = poza.map(([n, w]) => [M[d[n]], w] as const).filter(([a]) => a);
  const nr = new Map<number, [number, number, number]>(), wn: number[] = []; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), x = P.getX(i); if (y < 1.62 || y > 1.75 || z < 0.05 || Math.abs(x) > 0.07) continue; const v: [number, number, number] = [x, y, z]; for (const [a, w] of akt) { v[0] += w * a.getX(i); v[1] += w * a.getY(i); v[2] += w * a.getZ(i); } nr.set(i, v); if (wnetrzeUst(U.getX(i), U.getY(i))) wn.push(i); } if (!wn.length) return;
  const wew = new Set(wn), K = 0.003, kr = new Map<number, number[]>(), kl = (x: number, y: number) => Math.floor(x / K + 100) * 4096 + Math.floor(y / K + 1), sas = new Map<number, Set<number>>();
  for (let t = 0; t + 2 < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]], v = q.map((i) => nr.get(i)); if (!v[0] || !v[1] || !v[2]) continue; if (q.some((i) => wew.has(i))) { for (const a of q) for (const b of q) if (a !== b) (sas.get(a) ?? sas.set(a, new Set()).get(a)!).add(b); continue; }
    const x0 = Math.min(v[0][0], v[1]![0], v[2]![0]), x1 = Math.max(v[0][0], v[1]![0], v[2]![0]), y0 = Math.min(v[0][1], v[1]![1], v[2]![1]), y1 = Math.max(v[0][1], v[1]![1], v[2]![1]); for (let a = Math.floor(x0 / K); a <= Math.floor(x1 / K); a++) for (let b = Math.floor(y0 / K); b <= Math.floor(y1 / K); b++) { const k = kl(a * K + K / 2, b * K + K / 2); (kr.get(k) ?? kr.set(k, []).get(k)!).push(t); } }
  // styk z wargami: punkty wnętrza leżące na brzegu skóry zostają na miejscu
  const kosz = new Map<string, number>(), kp = (i: number) => `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`; for (const i of nr.keys()) if (!wew.has(i)) kosz.set(kp(i), i); const szew = wn.filter((i) => kosz.has(kp(i)));
  const cof = new Map<number, number>(); for (const i of wn) { const v = nr.get(i)!; if (v[2] < 0.1) { cof.set(i, 0); continue; } let zo = -1; for (const t of kr.get(kl(v[0], v[1])) ?? []) { const a = nr.get(I[t])!, b = nr.get(I[t + 1])!, c = nr.get(I[t + 2])!, D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(D) < 1e-12) continue; const p = ((b[1] - c[1]) * (v[0] - c[0]) + (c[0] - b[0]) * (v[1] - c[1])) / D, q = ((c[1] - a[1]) * (v[0] - c[0]) + (a[0] - c[0]) * (v[1] - c[1])) / D, r = 1 - p - q; if (p < -0.01 || q < -0.01 || r < -0.01) continue; zo = Math.max(zo, p * a[2] + q * b[2] + r * c[2]); }
    let dS = 1; for (const s of szew) dS = Math.min(dS, Math.hypot(P.getX(s) - P.getX(i), P.getY(s) - P.getY(i), P.getZ(s) - P.getZ(i))); cof.set(i, zo < 0 ? 0 : Math.max(0, v[2] - zo + Math.min(0.011, 0.9 * Math.max(0, dS - 0.0006))) * ss(0.0002, 0.0025, dS)); }
  // gładko: sąsiedzi idą za najbardziej cofniętym punktem
  const st = new Set(szew); for (let k = 0; k < 5; k++) for (const i of wn) { if (st.has(i)) continue; let s = 0, n = 0; for (const j of sas.get(i) ?? []) if (wew.has(j)) { s += cof.get(j) ?? 0; n++; } if (n) cof.set(i, Math.max(cof.get(i)!, (s / n) * 0.96)); }
  const T = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { T[i * 3] = J.getX(i); T[i * 3 + 1] = J.getY(i); T[i * 3 + 2] = J.getZ(i) - (cof.get(i) ?? 0) / W; } const a = new THREE.BufferAttribute(T, 3); a.name = J.name; M[d.e_szczeka] = a;
}

// ————————————————————————————————————————————————— shadery —————————————————————————————————————————————————
/** Skóra: kolor wnętrza ust (wołane po twarzKolor, gdy piksel leży na kawałku mapy wnętrza ust). `gJama` — ile światła tam dochodzi. Układ `vTw` (metry × 0,9 od środka głowy). */
export const GLSL_JAMA = /* glsl */ `
float gJama = 1.0;
vec3 jamaUst(vec3 p) { // tuż za wargą wilgotna śluzówka, głębiej ciemno: do jamy ust wpada światło tylko przez otwarcie
  float gl = 0.0248 - 17.0 * p.x * p.x - p.z, w = smoothstep(-0.003, 0.0025, gl); gJama = mix(1.0, 0.16, w) * mix(1.0, 0.3, smoothstep(0.008, 0.045, gl));
  return mix(vec3(0.30, 0.10, 0.09), vec3(0.20, 0.055, 0.05), w);
}
`;
/** Warunek i wywołanie w shaderze skóry. */
export const GLSL_JAMA_KOLOR = "\n  if (vMapUv.x > 0.757 && vMapUv.y > 0.857 && vTw.y > -0.2 && vTw.y < 0.1) diffuseColor.rgb = jamaUst(vTw);\n";

const VARY = "varying vec3 vUsP; varying vec3 vUsN;\n", SZUM = "float hU(float n){ return fract(sin(n * 12.9898 + uUs.x * 78.233) * 43758.5453); }\nfloat hU2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat szU(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hU2(i), hU2(i + vec2(1.0, 0.0)), f.x), mix(hU2(i + vec2(0.0, 1.0)), hU2(i + vec2(1.0, 1.0)), f.x), f.y); }\n";
/** Światło w jamie ust: mało przy ustach ledwie uchylonych, pełne w krzyku i szerokim uśmiechu. */
const OTWARCIE = "float otwU(){ return clamp(uZUsta.x * 2.4 + uZUsta.y * 1.25 - 0.25, 0.0, 1.0); }\n"; // wargi złączone: ciemno (w szparze przy styku warg świeciły zęby)
const GLSL_ZAB = /* glsl */ `
float gUsO = 1.0; vec2 gUsT = vec2(0.0); // światło; nachylenie korony: w poprzek i w pionie
#define KOR(W_, H_, E_, R_, P_) if (w == 0.0) { if (a < g0 + W_) { w = W_; H = H_; ed = E_; ro = R_; pw = P_; } else { g0 += W_; k += 1.0; } }
vec3 kolorZeba(float s, float d, bool dol, vec3 szk) {
  float a = abs(s), w = 0.0, g0 = 0.0, k = 0.0, H = 7.0, ed = 0.0, ro = 0.0, pw = 2.0;
  if (dol) { KOR(5.3, 8.8, 0.15, 0.55, 5.0) KOR(5.9, 9.2, 0.1, 0.7, 4.0) KOR(6.8, 10.4, 0.0, 1.0, 1.6) KOR(7.0, 8.6, 0.3, 0.8, 1.8) KOR(7.2, 7.8, 0.4, 0.6, 2.0) KOR(11.0, 7.4, 0.5, 0.4, 2.0) KOR(99.0, 7.0, 0.5, 0.3, 2.0) }
  else { KOR(8.5, 10.4, 0.1, 1.0, 4.5) KOR(6.6, 9.0, 0.8, 1.2, 3.2) KOR(7.6, 10.3, 0.0, 1.5, 1.6) KOR(7.0, 8.6, 0.6, 1.0, 1.8) KOR(6.8, 7.8, 0.7, 0.8, 2.0) KOR(10.0, 7.3, 0.8, 0.5, 2.0) KOR(99.0, 7.0, 0.8, 0.3, 2.0) }
  float q = clamp((a - g0) / w * 2.0 - 1.0, -1.0, 1.0), aq = abs(q), h = hU(k + (s < 0.0 ? 10.0 : 0.0) + (dol ? 20.0 : 0.0)), e = ed + ro * pow(aq, pw) + h * uUs.y, f = d - e; if (f < 0.0 && k < 2.5) discard; // brzeg korony: zaokrąglone rogi siekaczy, krótsza dwójka, ostry kieł. Dalej pełna korona: wycinanie robiło dziury w powierzchni żującej (widać było przez nie szary tył łuku)
  float od = (1.0 - aq) * w * 0.5, dz = H - 3.1 * pow(aq, 2.4), dzi = smoothstep(dz - 0.2, dz + 0.2, d), sz = smoothstep(0.42, 0.04, od) * (1.0 - dzi);
  vec3 c = szk * (0.96 + 0.08 * h) * (k > 1.5 && k < 2.5 ? vec3(0.96, 0.91, 0.82) : vec3(1.0)); c *= mix(vec3(1.0), vec3(0.94, 0.86, 0.73), smoothstep(H * 0.35, H, d)); // szyjka cieplejsza
  if (k < 1.5) c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.80, 0.84, 0.90), smoothstep(1.7, 0.2, f) * 0.5); // brzeg sieczny przezierny
  c *= mix(vec3(1.0), vec3(0.34, 0.20, 0.14), sz * 0.8) * (1.0 - 0.28 * smoothstep(dz - 1.1, dz, d) * (1.0 - dzi)); // szczelina między koronami, cień przy dziąśle
  c *= 1.0 - 0.34 * smoothstep(0.9, -0.5, f) * smoothstep(0.35, 0.85, abs(vUsN.y)) * step(2.5, k); c *= mix(vec3(0.82, 0.50, 0.40), vec3(1.0), smoothstep(0.116, 0.147, vUsP.z)); // powierzchnia żująca z cieniem; w głębi światło odbite od śluzówki: ciepłe, nie szare
  gUsT = vec2(sign(s) * sign(q) * pow(aq, 1.7) * 0.85, (d - H * 0.42) / H * 0.55) * (1.0 - 0.6 * dzi);
  c = mix(c, uUsD * (0.88 + 0.2 * szU(vec2(s, d) * 1.7)) * (1.0 - 0.22 * smoothstep(0.7, 1.0, aq)), dzi);
  gUsO = mix(0.03, 1.0, pow(smoothstep(0.124, 0.160, vUsP.z), 1.3)) * (1.0 - 0.45 * smoothstep(2.5, 11.0, d)) * mix(0.06, 1.0, otwU()); return c;
}
`;
const GLSL_JEZYK = /* glsl */ `
float gUsO = 1.0, gUsH = 0.0;
vec3 kolorJezyka(vec3 c) {
  vec3 p = vUsP * 1000.0; float ax = abs(p.x), gora = smoothstep(-0.1, 0.55, vUsN.y), n = szU(p.xz * 1.5), n2 = szU(p.xz * 0.45 + 7.0);
  c = mix(c, vec3(0.50, 0.29, 0.25), gora * smoothstep(14.0, 5.0, ax) * smoothstep(151.0, 128.0, p.z) * (0.25 + 0.5 * n2)); // nalot pośrodku i z tyłu
  float br = exp(-pow(ax / 1.0, 2.0)) * gora * smoothstep(150.0, 138.0, p.z); c *= (0.86 + 0.26 * n * gora) * (1.0 - 0.32 * br); gUsH = (n * 0.16 * gora - br * 0.5) * 0.001; // brodawki i bruzda pośrodku
  gUsO = mix(0.05, 0.85, smoothstep(92.0, 150.0, p.z)) * (0.55 + 0.45 * gora) * mix(0.06, 1.0, otwU()); return c;
}
`;
const SWIATLO = "#include <aomap_fragment>\n  { vec3 aU = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(1e-3)); reflectedLight.indirectDiffuse = diffuseColor.rgb * mix(aU, dot(aU, vec3(0.3, 0.6, 0.1)) * vec3(1.05, 0.99, 0.93), 0.9); reflectedLight.indirectSpecular = vec3(dot(reflectedLight.indirectSpecular, vec3(0.3, 0.6, 0.1))); } // do ust światło trawy nie wpada wprost, odbija się od warg\n  reflectedLight.directDiffuse *= gUsO; reflectedLight.indirectDiffuse *= gUsO; reflectedLight.directSpecular *= gUsO; reflectedLight.indirectSpecular *= gUsO * gUsO;";
type Sh = { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> };
const wspolne = (sh: Sh, uUsta: THREE.IUniform, uUs: THREE.Vector4, uUsD: THREE.Color, uUsK: THREE.Color, funkcje: string) => {
  Object.assign(sh.uniforms, { uZUsta: uUsta, uUs: { value: uUs }, uUsD: { value: uUsD }, uUsK: { value: uUsK } }); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VARY).replace("#include <begin_vertex>", "#include <begin_vertex>\n  vUsP = position; vUsN = normal;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + VARY + "uniform vec4 uZUsta; uniform vec4 uUs; uniform vec3 uUsD; uniform vec3 uUsK;\n" + SZUM + OTWARCIE + funkcje).replace("#include <aomap_fragment>", SWIATLO);
};
/** Ziarno uśmiechu osoby (0–1) z cech tożsamości: rytm nierówności koron. */
const ziarno = (morfy: Record<string, number>) => { let h = 7; for (const [k, v] of Object.entries(morfy)) if (!/^(e_|m_)/.test(k)) h = (((h * 33 + Math.round(v * 991) + k.length) % 999983) + 999983) % 999983; return (h % 1000) / 1000; };
/** Uzębienie osoby: osobne korony, dziąsło, światło w ustach. `jasnosc` — jasność skóry 0–1 (ciemna skóra: ciemniejsze dziąsła), `wiek` — szkliwo z latami ciemnieje i żółknie. */
export function doklejZeby(mat: THREE.MeshStandardMaterial, morfy: Record<string, number>, jasnosc: number, wiek: number, uUsta: THREE.IUniform): void {
  const z = ziarno(morfy), st = ss(22, 70, wiek) * 0.8 + 0.2 * ((z * 3.17) % 1), K = new THREE.Color().setRGB(0.84 - 0.06 * st, 0.80 - 0.10 * st, 0.715 - 0.16 * st, THREE.SRGBColorSpace), D = new THREE.Color("#b9726c").lerp(new THREE.Color("#6d4340"), ss(0.42, 0.16, jasnosc)), U = new THREE.Vector4(z, 0.15 + 0.55 * ((z * 7.31) % 1) ** 2, 0, 0); // drugi: nierówność brzegów 0,15–0,7 mm
  mat.onBeforeCompile = (sh) => { wspolne(sh as unknown as Sh, uUsta, U, D, K, GLSL_ZAB); sh.vertexShader = sh.vertexShader.replace("vUsP = position;", "vUsP = position; transformed.z -= 0.0022 * smoothstep(9.0, 12.0, uv.y * 13.5) * step(uv.y, 1.5);"); sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "bool dolU = vMapUv.y > 1.5; float sU = (vMapUv.x - 0.5) * 131.0, dU = (dolU ? vMapUv.y - 2.0 : vMapUv.y) * 13.5; vec2 gsU = vec2(dFdx(sU), dFdy(sU)), gdU = vec2(dFdx(dU), dFdy(dU));\n  diffuseColor.rgb = kolorZeba(sU, dU, dolU, uUsK);")
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  { vec3 kx = dFdx(-vViewPosition), ky = dFdy(-vViewPosition), r1 = cross(ky, normal), r2 = cross(normal, kx); float zn = sign(dot(kx, r1)); vec3 ts = (r1 * gsU.x + r2 * gsU.y) * zn, td = (r1 * gdU.x + r2 * gdU.y) * zn; normal = normalize(normal + ts * inversesqrt(dot(ts, ts) + 1e-20) * gUsT.x + td * inversesqrt(dot(td, td) + 1e-20) * gUsT.y); } // wypukła korona"); };
  mat.side = THREE.DoubleSide; mat.customProgramCacheKey = () => "zeby4k-2"; // obie strony: w zaokrąglonym rogu siekacza widać tylną ścianę zęba, nie dziurę
}
/** Język: brodawki, bruzda pośrodku, nalot, ciemno w głębi. */
export function doklejJezyk(mat: THREE.MeshStandardMaterial, morfy: Record<string, number>, uUsta: THREE.IUniform): void {
  mat.onBeforeCompile = (sh) => { wspolne(sh as unknown as Sh, uUsta, new THREE.Vector4(ziarno(morfy), 0, 0, 0), new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0), GLSL_JEZYK); sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "diffuseColor.rgb = kolorJezyka(diffuse);")
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  { vec3 kx = dFdx(-vViewPosition), ky = dFdy(-vViewPosition), r1 = cross(ky, normal), r2 = cross(normal, kx); float dt = dot(kx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(gUsH) * r1 + dFdy(gUsH) * r2)); }"); };
  mat.customProgramCacheKey = () => "jezyk4k-1";
}
