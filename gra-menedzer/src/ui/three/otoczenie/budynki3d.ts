// Bryły budynków z planu: ściany z wzorem elewacji (shader), dachy dwuspadowe, kopertowe, namiotowe, jednospadowe i płaskie
// z attyką, okapy; detale (tylko bliski poziom LOD): kominy, anteny, talerze satelitarne, fotowoltaika na połaci od południa,
// drzwi, balkony bloków i pasy po termomodernizacji, klatki z daszkami, gzymsy kamienic, wieża kościoła z hełmem lub iglicą
// i krzyżem, wieża remizy do suszenia węży i syrena, szyldy sklepów (atlas — szyldy3d.ts).
import { Bryly, K, type V3, type Wzor } from "./bryly";
import { type Budynek, FAS } from "./plan";
import type { P2 } from "./geom";
import { hp } from "./los";
import type { Szyld } from "./szyldy";

export interface SzyldNaScianie { a: P2; b: P2; y0: number; y1: number; nx: number; nz: number; s: Szyld }

const MOD: Record<number, number> = { [FAS.dom]: 3.4, [FAS.kostka]: 3.3, [FAS.drewno]: 3.0, [FAS.blok]: 3.0, [FAS.kamienica]: 3.3, [FAS.sklep]: 3.6, [FAS.hala]: 4, [FAS.kosciol]: 4.6, [FAS.garaze]: 3.0, [FAS.remiza]: 4.4, [FAS.publ]: 3.6, [FAS.stodola]: 4, [FAS.cegla]: 3.4, [FAS.gladka]: 3, 15: 4.6 };

function sciemnij(h: string, f: number): string { const c = K(h).clone().multiplyScalar(f); return "#" + c.getHexString(); }

/** Buduje budynek do zbieracza `B`. `detal` — bliski poziom LOD (detale). `poludnie` — kierunek południa (x,z). */
export function zbudujBudynek(B: Bryly, b: Budynek, detal: boolean, poludnie: P2, szyldy: SzyldNaScianie[] | null) {
  const p = b.p, o = b.o, kS = K(b.sciana), kD = K(b.dachK), z = b.z;
  const h = (i: number) => hp(z, i, 4421);
  // ——— ściana frontowa (najbliżej ulicy) ———
  let iFront = -1, best = -2;
  if (b.front) for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 2.5) continue; const nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l; const d = nx * b.front[0] + nz * b.front[1] + Math.min(l, 12) * 0.01; if (d > best) { best = d; iFront = i; } }
  const wzorSciany = (i: number): number => {
    const front = i === iFront;
    switch (b.rodzaj) {
      case "sklep": return front ? FAS.sklep : FAS.publ;
      case "remiza": return front ? FAS.remiza : FAS.dom;
      case "garaze": return front ? FAS.garaze : FAS.gladka;
      case "dom": return front && b.szyld ? FAS.sklep : b.fasada;
      case "kamienica": return front && b.szyld ? FAS.sklep : b.fasada;
      case "kosciol": return b.fasada === FAS.cegla ? 15 : FAS.kosciol;
      default: return b.fasada;
    }
  };
  const ht = b.h;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], c = p[(i + 1) % p.length], wz = wzorSciany(i);
    let pi = b.pietro; if (wz === FAS.sklep && b.rodzaj !== "sklep") pi = b.pietro; if (wz === FAS.kosciol || wz === 15) pi = ht;
    if (b.rodzaj === "komorka" || b.rodzaj === "altana") { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); B.sciana(a, c, 0, ht, kS, [wz + (z % 997) / 1000, l < 4 ? 2.2 : 3, ht + 0.3, l > 2.6 && i % 2 === 0 ? 1 : 0]); continue; }
    B.scianaOkna(a, c, 0, ht, kS, wz, z + i * 13, MOD[wz] ?? 3.3, pi);
  }
  // ——— dach ———
  const wzorSzczytu: Wzor = b.rodzaj === "dom" && o.W > 6.5 ? [FAS.dom + (z % 997) / 1000, 3.4, ht, 1] : [0, 1, 1, 0];
  let kalenica: { a: V3; b: V3 } | null = null; // do kominów i anten
  const plaszczyzny: { e: V3; s: V3; ax: V3; dl: number; szer: number; nrm: V3 }[] = []; // połacie (do fotowoltaiki)
  if (b.dach === "dwu" || b.dach === "cztero" || b.dach === "jedno") {
    const wz = b.kalenicaWzdluz;
    const ax: P2 = wz ? [o.ux, o.uz] : [-o.uz, o.ux], bx: P2 = [-ax[1], ax[0]];
    const A = (wz ? o.L : o.W) / 2, Bw = (wz ? o.W : o.L) / 2, n = b.nach;
    const ok = b.rodzaj === "kosciol" || b.rodzaj === "kamienica" ? 0.3 : b.rodzaj === "stodola" ? 0.6 : 0.5, og = b.dach === "cztero" ? ok : 0.35;
    const P = (u: number, v: number, y: number): V3 => [o.cx + ax[0] * u + bx[0] * v, y, o.cz + ax[1] * u + bx[1] * v];
    const ye = ht - ok * n * (b.dach === "jedno" ? 0.5 : 1);
    const kSpod = K(sciemnij(b.dachK, 0.55));
    if (b.dach === "jedno") {
      const yH = ht + 2 * Bw * n * 0.5;
      const e1 = P(-A - og, Bw + ok, ye), e2 = P(A + og, Bw + ok, ye), r1 = P(-A - og, -Bw - ok, yH + ok * n * 0.5), r2 = P(A + og, -Bw - ok, yH + ok * n * 0.5);
      B.quad(e1, e2, r2, r1, kD); B.quad(e1, r1, r2, e2, kSpod);
      for (const s of [-1, 1]) { const w0 = P(s * A, Bw, ht), w1 = P(s * A, -Bw, ht), w2 = P(s * A, -Bw, yH); B.tri(w0, w1, w2, [ax[0] * s, 0, ax[1] * s], kS); }
      B.sciana([P(-A, -Bw, 0)[0], P(-A, -Bw, 0)[2]], [P(A, -Bw, 0)[0], P(A, -Bw, 0)[2]], ht, yH, kS);
      B.sciana([P(A, -Bw, 0)[0], P(A, -Bw, 0)[2]], [P(-A, -Bw, 0)[0], P(-A, -Bw, 0)[2]], ht, yH, kS);
    } else {
      const hr = Bw * n, yr = ht + hr;
      const rA = b.dach === "cztero" ? Math.max(0, A - Bw) : A + og;
      const R1 = P(-rA, 0, yr), R2 = P(rA, 0, yr);
      for (const s of [-1, 1]) {
        const e1 = P(-A - og, s * (Bw + ok), ye), e2 = P(A + og, s * (Bw + ok), ye);
        B.quad(e1, e2, R2, R1, kD, [0, 1, 1, 0], undefined); B.quad(e1, R1, R2, e2, kSpod);
        const sx: V3 = [R1[0] - (e1[0] + e2[0]) / 2 + (R2[0] - R1[0]) * 0 , yr - ye, R1[2] - (e1[2] + e2[2]) / 2];
        const sl = Math.hypot(...sx); const nrm: V3 = [bx[0] * s * hr, Bw, bx[1] * s * hr]; const nl = Math.hypot(...nrm);
        plaszczyzny.push({ e: [(e1[0] + e2[0]) / 2, ye, (e1[2] + e2[2]) / 2], s: [-bx[0] * s * (Bw + ok) / sl, (yr - ye) / sl, -bx[1] * s * (Bw + ok) / sl], ax: [ax[0], 0, ax[1]], dl: rA * 2, szer: sl, nrm: [nrm[0] / nl, nrm[1] / nl, nrm[2] / nl] });
      }
      if (b.dach === "cztero") for (const s of [-1, 1]) { const e1 = P(s * (A + og), -(Bw + ok), ye), e2 = P(s * (A + og), Bw + ok, ye), R = s < 0 ? R1 : R2; B.tri(e1, e2, R, [ax[0] * s * hr, Bw + 0.001, ax[1] * s * hr].map((v, _i, arr) => v / Math.hypot(arr[0], arr[1], arr[2])) as V3, kD); B.tri(e1, R, e2, [-ax[0] * s, -1, -ax[1] * s], kSpod); }
      else for (const s of [-1, 1]) { const w0 = P(s * A, -Bw, ht), w1 = P(s * A, Bw, ht), w2 = P(s * A, 0, yr); B.tri(w0, w1, w2, [ax[0] * s, 0, ax[1] * s], kS, wzorSzczytu, [-Bw * s, ht], [Bw * s, ht], [0, yr]); }
      kalenica = { a: R1, b: R2 };
      if (b.dach === "cztero" && rA < 0.3) kalenica = { a: [o.cx, yr, o.cz], b: [o.cx, yr, o.cz] };
    }
  } else if (b.dach === "namiot") {
    let cx = 0, cz = 0; for (const q of p) { cx += q[0]; cz += q[1]; } cx /= p.length; cz /= p.length;
    let rin = Infinity; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > 0.1) rin = Math.min(rin, Math.abs((c[0] - a[0]) * (a[1] - cz) - (a[0] - cx) * (c[1] - a[1])) / l); }
    const hr = Math.min(rin * b.nach, 4.5), ok = 0.45, apex: V3 = [cx, ht + hr, cz], kSpod = K(sciemnij(b.dachK, 0.55));
    const wy = (q: P2): V3 => { const dx = q[0] - cx, dz = q[1] - cz, l = Math.hypot(dx, dz) || 1, f = (l + ok * 1.3) / l; return [cx + dx * f, ht - ok * b.nach * 0.5, cz + dz * f]; };
    for (let i = 0; i < p.length; i++) { const a = wy(p[i]), c = wy(p[(i + 1) % p.length]); const e1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], e2 = [apex[0] - a[0], apex[1] - a[1], apex[2] - a[2]]; let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1; B.tri(a, c, apex, [nx / l, ny / l, nz / l], kD); B.tri(a, apex, c, [0, -1, 0], kSpod); }
    kalenica = { a: apex, b: apex };
  } else { // płaski z attyką
    const at = b.rodzaj === "blok" || b.rodzaj === "hala" || b.rodzaj === "publiczny" || b.rodzaj === "kamienica" ? 0.7 : b.rodzaj === "sklep" ? 0.45 : b.rodzaj === "garaze" ? 0.15 : 0.3;
    for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; B.sciana(a, c, ht, ht + at, kS); B.sciana(c, a, ht, ht + at, K(sciemnij(b.sciana, 0.8))); }
    B.plaski(p, ht + 0.05, kD);
  }
  // wieże (charakterystyczne z daleka — w obu poziomach LOD)
  // kościół: wieża od strony ulicy, hełm barokowy albo iglica, krzyż
  if (b.rodzaj === "kosciol") {
    let sx = 1; if (b.front) sx = b.front[0] * o.ux + b.front[1] * o.uz >= 0 ? 1 : -1;
    const tw = Math.min(Math.max(o.W * 0.5, 4), 7.5), dl = o.L / 2 + tw * 0.25, tx = o.cx + o.ux * sx * dl, tz = o.cz + o.uz * sx * dl;
    const H = ht + Math.min(o.W, 18) * b.nach * 0.5 + 7 + h(70) * 8, rot = -Math.atan2(o.uz, o.ux);
    B.box(tx, 0, tz, tw, H, tw, rot, kS, [(b.fasada === FAS.cegla ? 15 : FAS.kosciol) + (z % 997) / 1000, tw, H + 1.2, 1]);
    B.box(tx, H, tz, tw + 0.4, 0.35, tw + 0.4, rot, K(sciemnij(b.sciana, 0.9)));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const wx = o.ux * dx - o.uz * dz, wz = o.uz * dx + o.ux * dz; B.box(tx + wx * (tw / 2 + 0.02), H - 3.4, tz + wz * (tw / 2 + 0.02), 1.0, 2.2, 0.06, -Math.atan2(wz, wx) + Math.PI / 2, K("#2a2622")); }
    let top: number;
    if (h(71) < 0.5) { // iglica (neogotyk)
      const hs = 8 + h(72) * 8; B.walec(tx, H + 0.35, tz, tw * 0.72, 0.05, hs, 4, kD, false); top = H + 0.35 + hs;
    } else { // hełm barokowy
      let y = H + 0.35; const r = tw * 0.62;
      B.walec(tx, y, tz, r, r * 0.95, 1.2, 8, kD, false); y += 1.2; B.walec(tx, y, tz, r * 0.95, r * 0.25, 2.4, 8, kD, false); y += 2.4;
      B.walec(tx, y, tz, r * 0.3, r * 0.3, 1.4, 8, K(sciemnij(b.sciana, 0.95))); y += 1.4; B.walec(tx, y, tz, r * 0.45, r * 0.1, 0.8, 8, kD, false); y += 0.8;
      B.walec(tx, y, tz, r * 0.22, 0.0, 2.6, 8, kD, false); top = y + 2.6;
    }
    const kK = K("#c9a640"); B.box(tx, top - 0.1, tz, 0.12, 2.2, 0.12, rot, kK); B.box(tx, top + 1.3, tz, 1.1, 0.12, 0.12, rot, kK);
    if (kalenica) { const t = sx > 0 ? 0.15 : 0.85; const x = kalenica.a[0] + (kalenica.b[0] - kalenica.a[0]) * t, zz = kalenica.a[2] + (kalenica.b[2] - kalenica.a[2]) * t; B.walec(x, kalenica.a[1] - 0.2, zz, 0.7, 0.7, 1.8, 6, K("#e8e4da")); B.walec(x, kalenica.a[1] + 1.6, zz, 0.8, 0.0, 2.2, 6, kD, false); }
  }
  // remiza: wieża do suszenia węży, syrena, tablica
  if (b.rodzaj === "remiza") {
    const sx = h(80) < 0.5 ? 1 : -1, tx = o.cx + o.ux * sx * (o.L / 2 + 1.6), tz = o.cz + o.uz * sx * (o.L / 2 + 1.6), H = ht + 5.5 + h(81) * 3, rot = -Math.atan2(o.uz, o.ux);
    B.box(tx, 0, tz, 3.2, H, 3.2, rot, kS, [FAS.dom + 0.1, 3.2, 3.6, 1]); B.walec(tx, H, tz, 2.5, 0.05, 1.8, 4, kD, false);
    if (kalenica) { const x = (kalenica.a[0] + kalenica.b[0]) / 2, zz = (kalenica.a[2] + kalenica.b[2]) / 2; B.box(x, kalenica.a[1], zz, 0.1, 1.2, 0.1, 0, K("#888")); B.walec(x, kalenica.a[1] + 1.2, zz, 0.35, 0.35, 0.4, 8, K("#9a9da0")); }
  }
  if (!detal) return;
  // ——— detale ———
  const fr = iFront >= 0 ? { a: p[iFront], c: p[(iFront + 1) % p.length] } : null;
  const naFroncie = (t: number, y: number, wys = 0): { x: number; z: number; rot: number; nx: number; nz: number; l: number } | null => {
    if (!fr) return null; const { a, c } = fr, l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l; void y; void wys;
    return { x: a[0] + (c[0] - a[0]) * t, z: a[1] + (c[1] - a[1]) * t, rot: -Math.atan2(c[1] - a[1], c[0] - a[0]), nx, nz, l };
  };
  const cegla = K(h(1) < 0.6 ? "#8a3f2e" : "#9a948a");
  if (kalenica && b.komin > 0) for (let i = 0; i < b.komin; i++) {
    const t = b.komin === 1 ? 0.35 + h(2) * 0.3 : i === 0 ? 0.2 : 0.8;
    const x = kalenica.a[0] + (kalenica.b[0] - kalenica.a[0]) * t, zz = kalenica.a[2] + (kalenica.b[2] - kalenica.a[2]) * t;
    B.box(x, ht, zz, 0.55, kalenica.a[1] - ht + 0.75, 0.55, 0.3, cegla); B.box(x, kalenica.a[1] + 0.75, zz, 0.7, 0.1, 0.7, 0.3, K("#6a6a66"));
  } else if (b.komin > 0 && b.dach === "plaski") { B.box(o.cx + o.ux * o.L * 0.2, ht, o.cz + o.uz * o.L * 0.2, 0.55, 1.3, 0.55, 0, cegla); }
  if (kalenica && b.antena) { const x = kalenica.b[0], zz = kalenica.b[2], y = kalenica.b[1]; B.box(x, y - 0.3, zz, 0.05, 2.6, 0.05, 0, K("#8a8d90")); for (let i = 0; i < 3; i++) B.box(x, y + 1.4 + i * 0.35, zz, 1.2 - i * 0.25, 0.03, 0.03, h(3) * 3, K("#9a9da0")); }
  if (b.sat) { const f = naFroncie(0.15 + h(4) * 0.2, 0); if (f) B.box(f.x + f.nx * 0.25, Math.min(ht - 1, 4.2), f.z + f.nz * 0.25, 0.65, 0.65, 0.12, f.rot, K("#d8d8d4")); }
  // fotowoltaika na połaci od południa
  if (b.solary && plaszczyzny.length) {
    const pl = plaszczyzny.reduce((a, c) => (c.nrm[0] * poludnie[0] + c.nrm[2] * poludnie[1] > a.nrm[0] * poludnie[0] + a.nrm[2] * poludnie[1] ? c : a));
    if (pl.nrm[0] * poludnie[0] + pl.nrm[2] * poludnie[1] > 0.05) {
      const ile = Math.max(2, Math.min(8, Math.floor((pl.dl * 0.75) / 1.05))), s0 = pl.szer * 0.22, s1 = Math.min(pl.szer * 0.85, s0 + 3.5), off = 0.1;
      for (let i = 0; i < ile; i++) {
        const u0 = (i - ile / 2) * 1.05, u1 = u0 + 1.0;
        const Q = (u: number, s: number): V3 => [pl.e[0] + pl.ax[0] * u + pl.s[0] * s + pl.nrm[0] * off, pl.e[1] + pl.s[1] * s + pl.nrm[1] * off, pl.e[2] + pl.ax[2] * u + pl.s[2] * s + pl.nrm[2] * off];
        B.quad(Q(u0, s0), Q(u1, s0), Q(u1, s1), Q(u0, s1), K("#1c2640"), [0, 1, 1, 0], pl.nrm);
      }
    }
  }
  // drzwi wejściowe (domy), brama garażu w nowych domach, balkon nad wejściem w „kostce”
  if (b.rodzaj === "dom" && fr) {
    const f = naFroncie(0.5 + (h(5) - 0.5) * 0.3, 0);
    if (f && !b.szyld) { B.box(f.x + f.nx * 0.03, 0, f.z + f.nz * 0.03, 1.05, 2.15, 0.08, f.rot, K(h(6) < 0.4 ? "#5a3a24" : h(6) < 0.7 ? "#3a3d40" : "#7a5a3a")); B.box(f.x + f.nx * 0.5, 0, f.z + f.nz * 0.5, 1.6, 0.32, 1.0, f.rot, K("#9a968c")); }
    if (b.garazDo) { const g = naFroncie(0.82, 0); if (g) B.box(g.x + g.nx * 0.03, 0, g.z + g.nz * 0.03, 2.6, 2.2, 0.06, g.rot, K("#5a5d60")); }
    if (b.styl === "kostka" && f && h(7) < 0.6) { B.box(f.x + f.nx * 0.75, b.pietro - 0.1, f.z + f.nz * 0.75, 3.2, 0.16, 1.5, f.rot, K("#a8a49a")); B.box(f.x + f.nx * 1.45, b.pietro + 0.06, f.z + f.nz * 1.45, 3.2, 0.95, 0.05, f.rot, K(h(8) < 0.5 ? "#3a3a3a" : "#e8e8e8")); }
  }
  // blok: pasy kolorów po termomodernizacji, balkony, klatki schodowe z daszkami
  if (b.rodzaj === "blok") {
    const kA = K(b.akcent ?? "#e0773a"), pietra = Math.floor(ht / b.pietro);
    for (let i = 0; i < p.length; i++) {
      const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 9) continue;
      const tx = (c[0] - a[0]) / l, tz = (c[1] - a[1]) / l, nx = tz, nz = -tx, rot = -Math.atan2(tz, tx);
      // pas akcentu przy narożniku
      if (h(10 + i) < 0.7) { const w = 2.6, s = h(20 + i) < 0.5 ? 0.3 : l - w - 0.3; B.box(a[0] + tx * (s + w / 2) + nx * 0.04, 0.5, a[1] + tz * (s + w / 2) + nz * 0.04, w, ht - 0.5, 0.06, rot, kA); }
      if (i === iFront) { // klatki
        for (let s = 7; s < l - 4; s += 15) { const x = a[0] + tx * s, zz = a[1] + tz * s; B.box(x + nx * 0.04, 0, zz + nz * 0.04, 1.6, 2.3, 0.08, rot, K("#6a6e72")); B.box(x + nx * 0.8, 2.6, zz + nz * 0.8, 2.6, 0.15, 1.6, rot, K("#8a8d90")); }
      } else if (l > 15 && (iFront < 0 || Math.abs(i - iFront) === 2 || (p.length !== 4 && i % 2 === 0))) { // balkony
        const n = Math.floor((l - 0.8) / 3), off = n % 2 ? 1.5 : 0; const kB = [K("#e8e8e4"), K(b.akcent ?? "#c94a3a"), K("#a8b8c4")][Math.floor(h(30 + i) * 3)];
        for (let k = 0; k < n; k += 2) { const u = (k - (n - 1) / 2) * 3 + off * 0, s = l / 2 + u; if (s < 1.5 || s > l - 1.5) continue;
          for (let f = 1; f < pietra; f++) { const x = a[0] + tx * s + nx * 0.6, zz = a[1] + tz * s + nz * 0.6; B.box(x, f * b.pietro - 0.12, zz, 2.6, 0.12, 1.2, rot, K("#b8b4aa")); B.box(x + nx * 0.58, f * b.pietro, zz + nz * 0.58, 2.6, 1.0, 0.05, rot, kB); } }
      }
    }
    if (b.sat) for (let i = 0; i < 6; i++) { const e = Math.floor(h(40 + i) * p.length), a = p[e], c = p[(e + 1) % p.length], t = 0.1 + h(50 + i) * 0.8, l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 5) continue; const nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l; B.box(a[0] + (c[0] - a[0]) * t + nx * 0.3, 3 + Math.floor(h(60 + i) * (pietra - 1)) * b.pietro, a[1] + (c[1] - a[1]) * t + nz * 0.3, 0.6, 0.6, 0.1, -Math.atan2(c[1] - a[1], c[0] - a[0]), K("#dcdcd8")); }
  }
  if (b.rodzaj === "kamienica") for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 3) continue; const nx = (c[1] - a[1]) / l * 0.15, nz = -(c[0] - a[0]) / l * 0.15; B.belka([a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], ht - 0.35, 0.3, 0.32, K(sciemnij(b.sciana, 1.1))); B.belka([a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], b.pietro - 0.15, 0.18, 0.25, K(sciemnij(b.sciana, 1.08))); }
  // szyldy
  if (b.szyld && szyldy && fr) {
    const l = Math.hypot(fr.c[0] - fr.a[0], fr.c[1] - fr.a[1]); if (l < 3) return;
    const nx = (fr.c[1] - fr.a[1]) / l, nz = -(fr.c[0] - fr.a[0]) / l, tx = (fr.c[0] - fr.a[0]) / l, tz = (fr.c[1] - fr.a[1]) / l;
    const w = Math.min(l - 0.8, b.rodzaj === "remiza" ? 7 : b.rodzaj === "hala" ? 12 : 7.5), hs = Math.min(1.6, Math.max(0.7, w / 5.2));
    let y0: number;
    if (b.rodzaj === "remiza") y0 = 3.95; else if (b.rodzaj === "hala") y0 = ht - hs - 0.4; else if (b.rodzaj === "sklep") y0 = Math.min(b.pietro * 0.81, ht - hs - 0.05); else y0 = Math.min(b.pietro * 0.81, ht - hs - 0.1);
    const s0 = l / 2 - w / 2, off = 0.14, a: P2 = [fr.a[0] + tx * s0 + nx * off, fr.a[1] + tz * s0 + nz * off], c: P2 = [a[0] + tx * w, a[1] + tz * w];
    B.box((a[0] + c[0]) / 2 - nx * 0.09, y0 - 0.06, (a[1] + c[1]) / 2 - nz * 0.09, w + 0.14, hs + 0.12, 0.12, -Math.atan2(tz, tx), K("#5a5d60"));
    szyldy.push({ a, b: c, y0, y1: y0 + hs, nx, nz, s: b.szyld });
  }
}
