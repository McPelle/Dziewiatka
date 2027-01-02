// X59: wybór miejsc gości honorowych (bez three i ekranów — także do testu)
export type Miejsce = { x: number; y: number; z: number };
/** Sześć zajętych miejsc obok siebie, najbliżej środka, w dolnych rzędach trybuny głównej (te, które stadion3d oznacza jako „vip”). */
export function rzadVip(m: Miejsce[], ile = 6): Miejsce[] {
  const w = m.filter((q) => Math.abs(q.x) < 9 && q.y > 2.4 && q.y < 6.6), rzedy = new Map<number, Miejsce[]>(); for (const q of w) { const k = Math.round(q.y * 10); const l = rzedy.get(k); if (l) l.push(q); else rzedy.set(k, [q]); }
  let naj: Miejsce[] = [], oc = Infinity; for (const [k, l] of rzedy) { const r = [...l].sort((a, b) => a.x - b.x), n = Math.min(ile, r.length); if (n < Math.min(3, ile)) continue; for (let i = 0; i + n <= r.length; i++) { const s = r.slice(i, i + n), o = (s[n - 1].x - s[0].x) * 2 /* obok siebie */ + Math.abs(s[0].x + s[n - 1].x) * 0.3 + Math.abs(k / 10 - 4.6) * 1.5 /* nad stojącymi w pierwszych rzędach */ + (ile - n) * 5; if (o < oc) { oc = o; naj = s; } } } return naj.sort((a, b) => a.x - b.x);
}
/** Goście w drugim rzędzie, tuż za pierwszym. Wysokość miejsca zależy od wzrostu osoby, która tam siedziała (do kilkunastu centymetrów), więc rząd rozpoznaje się po środkowej wysokości, nie po pierwszej z brzegu —
 *  z tolerancją 5 cm zostawała zwykle jedna osoba zamiast sześciu. */
export function drugiRzad(m: Miejsce[], pierwszy: Miejsce[], ile = 6): Miejsce[] {
  if (!pierwszy.length) return []; const sr = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1], y = sr(pierwszy.map((q) => q.y)), xs = pierwszy.map((q) => q.x), x0 = Math.min(...xs) - 0.6, x1 = Math.max(...xs) + 0.6, zn = Math.sign(pierwszy[0].z) || 1, z = sr(pierwszy.map((q) => q.z * zn));
  const w = m.filter((q) => q.x > x0 && q.x < x1 && q.y > y + 0.2 && q.y < y + 0.75 && q.z * zn > z + 0.3 && q.z * zn < z + 1.3); if (!w.length) return []; const srX = (x0 + x1) / 2, glab = sr(w.map((q) => q.z * zn)); return w.filter((q) => Math.abs(q.z * zn - glab) < 0.35).sort((a, b) => Math.abs(a.x - srX) - Math.abs(b.x - srX)).slice(0, ile).sort((a, b) => a.x - b.x);
}
