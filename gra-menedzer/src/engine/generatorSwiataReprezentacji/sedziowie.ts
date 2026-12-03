// Sędziowie meczów świata reprezentacji spoza obsady UEFA (generatorSedziow/uefa.ts): listy międzynarodowych sędziów FIFA
// wszystkich konfederacji z obsad turniejów (dane/sedziowie.ts, skrypt scripts/swiat-reprezentacji/sedziowie.py).
// Zasady obsady (regulaminy FIFA i konfederacji): sędzia główny i asystenci z federacji neutralnej względem obu drużyn;
// w rozgrywkach konfederacji — sędziowie tej konfederacji; w turniejach FIFA — z innej konfederacji niż obie drużyny (gdy się da);
// asystenci najlepiej z federacji sędziego głównego (zespół krajowy), czwarty sędzia i VAR — z tej samej puli neutralnej.
import { SEDZIOWIE_FIFA } from "./dane/sedziowie";
import { nazwaKraju, PO_KODZIE } from "./kraje";

export interface SedziaFifa { id: string; kraj: string; n: string; rola: "S" | "A" | "V"; konf: string }
export interface ObsadaFifa { glowny: SedziaFifa; asystenci: [SedziaFifa, SedziaFifa]; czwarty: SedziaFifa; varSedzia?: SedziaFifa; kraj: string }

const KONF = ["UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"];
const slug = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let _lista: SedziaFifa[] | null = null;
/** Wszyscy sędziowie (trwałe id: `sedzia-fifa:KOD:imie-nazwisko`). */
export function sedziowieFifa(): SedziaFifa[] {
  return (_lista ??= SEDZIOWIE_FIFA.map(([kraj, n, rola, konf]) => ({ id: `sedzia-fifa:${kraj}:${slug(n)}`, kraj, n, rola, konf })));
}
function hash(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Obsada meczu: `konf` — konfederacja rozgrywek („FIFA” albo mieszane, np. „UEFA-CONMEBOL” — wtedy pula spoza konfederacji obu drużyn). */
export function obsadaFifa(o: { konf: string; a: string; b: string; klucz: string; var?: boolean }): ObsadaFifa | undefined {
  const L = sedziowieFifa(); const ka = PO_KODZIE[o.a]?.konf, kb = PO_KODZIE[o.b]?.konf;
  const neutr = (s: SedziaFifa) => s.kraj !== o.a && s.kraj !== o.b;
  const wlasna = KONF.includes(o.konf) ? o.konf : undefined;
  const pule: ((s: SedziaFifa) => boolean)[] = wlasna
    ? [(s) => s.konf === wlasna, () => true]
    : [(s) => s.konf !== ka && s.konf !== kb, () => true];
  let h = hash(o.klucz);
  const wybierz = <T,>(t: T[]): T | undefined => { if (!t.length) return undefined; const x = t[h % t.length]; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return x; };
  for (const p of pule) {
    const S = L.filter((s) => s.rola === "S" && neutr(s) && p(s)); const g = wybierz(S); if (!g) continue;
    const zKraju = L.filter((s) => s.rola === "A" && s.kraj === g.kraj);
    const A = zKraju.length >= 2 ? zKraju : L.filter((s) => s.rola === "A" && neutr(s) && s.konf === g.konf);
    const a1 = wybierz(A); const a2 = wybierz(A.filter((x) => x !== a1)); if (!a1 || !a2) continue;
    const czw = wybierz(S.filter((x) => x !== g && x.konf === g.konf)) ?? wybierz(S.filter((x) => x !== g)); if (!czw) continue;
    const V = L.filter((s) => s.rola === "V" && neutr(s) && s.konf === g.konf);
    const varS = o.var ? wybierz(V.length ? V : S.filter((x) => x !== g && x !== czw)) : undefined;
    return { glowny: g, asystenci: [a1, a2], czwarty: czw, varSedzia: varS, kraj: nazwaKraju(g.kraj) };
  }
  return undefined;
}
/** Opis do UI (bez źródeł). */
export function opisObsadyFifa(o: ObsadaFifa): string {
  const n = (s: SedziaFifa) => `${s.n} (${nazwaKraju(s.kraj)})`;
  return `${n(o.glowny)} · asyst.: ${o.asystenci.map((s) => s.n).join(", ")} · 4.: ${n(o.czwarty)}${o.varSedzia ? ` · VAR: ${n(o.varSedzia)}` : ""}`;
}
