// X59: wybór miejsc gości honorowych (bez three i ekranów — także do testu)
export type Miejsce = { x: number; y: number; z: number };
/** Sześć zajętych miejsc obok siebie, najbliżej środka, w dolnych rzędach trybuny głównej (te, które stadion3d oznacza jako „vip”). */
export function rzadVip(m: Miejsce[], ile = 6): Miejsce[] {
  const w = m.filter((q) => Math.abs(q.x) < 9 && q.y > 2.4 && q.y < 6.6), rzedy = new Map<number, Miejsce[]>(); for (const q of w) { const k = Math.round(q.y * 10); const l = rzedy.get(k); if (l) l.push(q); else rzedy.set(k, [q]); }
  let naj: Miejsce[] = [], oc = Infinity; for (const [k, l] of rzedy) { const r = [...l].sort((a, b) => a.x - b.x), n = Math.min(ile, r.length); if (n < Math.min(3, ile)) continue; for (let i = 0; i + n <= r.length; i++) { const s = r.slice(i, i + n), o = (s[n - 1].x - s[0].x) * 2 /* obok siebie */ + Math.abs(s[0].x + s[n - 1].x) * 0.3 + Math.abs(k / 10 - 4.6) * 1.5 /* nad stojącymi w pierwszych rzędach */ + (ile - n) * 5; if (o < oc) { oc = o; naj = s; } } } return naj.sort((a, b) => a.x - b.x);
}
