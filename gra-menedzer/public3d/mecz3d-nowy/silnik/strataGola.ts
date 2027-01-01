// DRUŻYNA, KTÓRA STRACIŁA GOLA. Każdy przeżywa to po swojemu: ręce na głowie albo na biodrach, przysiad, dłoń na czole, głowa w dół, powolny marsz do środka, ktoś macha rękami ze złości.
// Gest wybiera stały los (mecz, chwila, osoba): powtórzony mecz wygląda tak samo. Kolega obok nigdy nie robi tego samego, a nikt nie powtarza gestu z poprzedniej straty. Wspólne dla 11 × 11, hali i plaży.
// Wzór: transmisje i Desmond Morris, „The Soccer Tribe” (ręce na głowie — najczęstszy znak zawodu, opuszczona głowa, przysiad, dłoń na twarzy). Częstości i czasy: MODEL.
export type GestStraty = "zaGlowa" | "biodra" | "kucki" | "czolo" | "wdol" | "chod" | "zlosc";
/** `waga` blisko własnej bramki i daleko od niej; `czeka` — po ilu sekundach najwcześniej (ręce na głowę idą od razu, przysiad i biodra dopiero, gdy wyhamuje); `ile` — jak długo; `naRaz` — najwięcej osób w drużynie */
const GESTY: Record<GestStraty, { waga: readonly [number, number]; czeka: number; ile: readonly [number, number]; naRaz: number }> = {
  zaGlowa: { waga: [30, 16], czeka: 0.3, ile: [2.6, 4.4], naRaz: 3 }, biodra: { waga: [20, 24], czeka: 0.9, ile: [3.2, 5.6], naRaz: 3 }, kucki: { waga: [14, 5], czeka: 1.1, ile: [3.4, 5.4], naRaz: 1 }, czolo: { waga: [14, 8], czeka: 0.6, ile: [2.2, 3.6], naRaz: 2 },
  wdol: { waga: [14, 18], czeka: 0.5, ile: [3, 5.5], naRaz: 3 }, chod: { waga: [8, 24], czeka: 0.7, ile: [5, 9], naRaz: 3 }, zlosc: { waga: [7, 4], czeka: 0.8, ile: [1.9, 2.5], naRaz: 1 },
};
export interface Reakcja { co: GestStraty; od: number; do: number; /** idzie w tym czasie [m/s]; 0 — stoi */ v: number }
const NAZWY = Object.keys(GESTY) as GestStraty[], BLISKO = 9;
const ziarnoOsoby = (t: string, z: number) => { let h = 2166136261 ^ z; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const losy = (z: number) => () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Kto co robi. `O` — zawodnicy z pola i ich odległość od własnej bramki [m]; `bylo` — gesty z poprzedniej straty. Czasy liczone od chwili gola. */
export function reakcjeStraty(O: readonly { id: string; x: number; y: number; /** od własnej bramki [m] */ dal: number }[], ziarno: number, bylo?: ReadonlyMap<string, GestStraty>): Map<string, Reakcja> {
  const w = new Map<string, Reakcja>(), L = [...O].sort((a, b) => a.dal - b.dal || (a.id < b.id ? -1 : 1)), ile = new Map<GestStraty, number>(), odl = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  for (const o of L) {
    const los = losy(ziarnoOsoby(o.id, ziarno)), S = L.filter((q) => q !== o && w.has(q.id)).sort((a, b) => odl(a, o) - odl(b, o)), obok = new Set(S.filter((q, i) => i < 2 || odl(q, o) < BLISKO).map((q) => w.get(q.id)!.co)), daleko = Math.min(1, Math.max(0, (o.dal - 12) / 25));
    const waga = (g: GestStraty) => { const q = GESTY[g]; return q.waga[0] + (q.waga[1] - q.waga[0]) * daleko; }, wolne = NAZWY.filter((g) => !obok.has(g) && (ile.get(g) ?? 0) < GESTY[g].naRaz && bylo?.get(o.id) !== g), K = wolne.length ? wolne : NAZWY.filter((g) => !obok.has(g) && bylo?.get(o.id) !== g), M = K.length ? K : NAZWY.filter((g) => g !== (S[0] && w.get(S[0].id)!.co));
    let r = los() * M.reduce((s, g) => s + waga(g), 0), co = M[M.length - 1]; for (const g of M) if ((r -= waga(g)) <= 0) { co = g; break; }
    const q = GESTY[co], od = q.czeka + los() * 0.8; w.set(o.id, { co, od, do: od + q.ile[0] + los() * (q.ile[1] - q.ile[0]), v: co === "chod" ? 0.85 + los() * 0.35 : 0 }); ile.set(co, (ile.get(co) ?? 0) + 1);
  }
  return w;
}
