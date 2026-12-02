// Geometria 2D (płaszczyzna x–z, metry, układ boiska): wielokąty, prostokąty opisane, rzuty na drogi.
export type P2 = [number, number];

export function pole(p: P2[]): number { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
export function wSrodku(x: number, z: number, p: P2[]): boolean {
  let w = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) w = !w; }
  return w;
}
export function srodek(p: P2[]): P2 { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; }
export function wypukly(p: P2[]): boolean {
  let znak = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length];
    const k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(k) < 1e-6) continue; const s = Math.sign(k); if (znak && s !== znak) return false; znak = s;
  }
  return true;
}
/** Prostokąt opisany o najmniejszym polu: środek, oś długa (ux,uz), długość L ≥ szerokość W. */
export interface Obb { cx: number; cz: number; ux: number; uz: number; L: number; W: number }
export function obb(p: P2[]): Obb {
  let best: Obb & { pole: number } = { pole: Infinity, cx: 0, cz: 0, ux: 1, uz: 0, L: 0, W: 0 };
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; const l = Math.hypot(bx - ax, bz - az); if (l < 0.3) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const pl = (u1 - u0) * (v1 - v0);
    if (pl < best.pole) { const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; best = { pole: pl, cx: uc * ux - vc * uz, cz: uc * uz + vc * ux, ux, uz, L: u1 - u0, W: v1 - v0 }; }
  }
  if (best.L < best.W) best = { ...best, ux: -best.uz, uz: best.ux, L: best.W, W: best.L };
  const { pole: _p, ...o } = best; void _p; return o;
}
/** Narożniki prostokąta (CCW w sensie pola > 0). */
export function rogi(b: Obb, margL = 0, margW = 0): P2[] {
  const hl = b.L / 2 + margL, hw = b.W / 2 + margW, vx = -b.uz, vz = b.ux;
  const r: P2[] = [[b.cx - b.ux * hl - vx * hw, b.cz - b.uz * hl - vz * hw], [b.cx + b.ux * hl - vx * hw, b.cz + b.uz * hl - vz * hw],
    [b.cx + b.ux * hl + vx * hw, b.cz + b.uz * hl + vz * hw], [b.cx - b.ux * hl + vx * hw, b.cz - b.uz * hl + vz * hw]];
  return pole(r) < 0 ? r.reverse() : r;
}
/** Najbliższy punkt łamanej: odległość, punkt, kierunek odcinka. */
export function najblizszy(x: number, z: number, p: P2[]): { d: number; px: number; pz: number; tx: number; tz: number; s: number } {
  let best = { d: Infinity, px: 0, pz: 0, tx: 1, tz: 0, s: 0 }; let acc = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; if (l2 < 1e-6) continue;
    const l = Math.sqrt(l2), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz);
    if (d < best.d) best = { d, px: qx, pz: qz, tx: dx / l, tz: dz / l, s: acc + t * l };
    acc += l;
  }
  return best;
}
export function dlugosc(p: P2[]): number { let s = 0; for (let i = 0; i < p.length - 1; i++) s += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); return s; }
/** Punkt i kierunek na łamanej w odległości s od początku. */
export function naLamanej(p: P2[], s: number): { x: number; z: number; tx: number; tz: number } {
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az);
    if (s <= l || i === p.length - 2) { const t = l > 0 ? Math.min(1, s / l) : 0; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: l ? (bx - ax) / l : 1, tz: l ? (bz - az) / l : 0 }; }
    s -= l;
  }
  return { x: p[0][0], z: p[0][1], tx: 1, tz: 0 };
}

/** Części łamanej leżące POZA prostokątem |x|<hx, |z|<hz (Liang–Barsky). */
export function pozaProstokatem(p: P2[], hx: number, hz: number): P2[][] {
  const wyn: P2[][] = []; let cur: P2[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az; let t0 = 0, t1 = 1, pusty = false;
    for (const [pp, q] of [[-dx, ax + hx], [dx, hx - ax], [-dz, az + hz], [dz, hz - az]] as [number, number][]) {
      if (pp === 0) { if (q < 0) pusty = true; } else { const t = q / pp; if (pp < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
    }
    if (pusty || t0 >= t1) { if (!cur.length) cur.push(p[i]); cur.push(p[i + 1]); continue; }
    if (t0 > 0) { if (!cur.length) cur.push(p[i]); cur.push([ax + dx * t0, az + dz * t0]); }
    if (cur.length >= 2) wyn.push(cur);
    cur = [];
    if (t1 < 1) cur.push([ax + dx * t1, az + dz * t1], p[i + 1]);
  }
  if (cur.length >= 2) wyn.push(cur);
  return wyn;
}
