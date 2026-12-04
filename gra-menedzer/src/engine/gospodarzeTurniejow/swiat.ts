// Integracja ze światem reprezentacji (generatorSwiataReprezentacji): gospodarze, nazwa, awans gospodarza i stadiony meczów
// turnieju. Wołane z formaty.ts/utworzTurniej (jedno miejsce dla wszystkich turniejów finałowych) i kontekst.ts/mecz.
import { PO_KODZIE } from "../generatorSwiataReprezentacji/kraje";
import type { StanGry } from "../types";
import { stadionStulecia } from "./generator";
import { awansGospodarzy, gospodarzeEdycji, nazwaZGospodarzem, opisGospodarzy } from "./stan";
import type { Stadion } from "./typy";

export interface DefGosp { id: string; nazwa: string; gosp: string[]; miejsce?: string; grupyStale?: unknown; bezUzup?: boolean }

/** Gospodarze turnieju z generatora (albo null — turniej poza cyklami / bez gospodarza). Zwraca poprawioną definicję
 *  (gospodarze, nazwa z gospodarzem, miejsce), uczestników z awansem gospodarza i stadiony. */
export function gospodarzeTurnieju<T extends DefGosp>(s: StanGry, d: T, uczestnicy: string[], sila: (kod: string) => number): { d: T; ucz: string[]; st: Stadion[]; otw?: string[] } | null {
  const dec = gospodarzeEdycji(s, d.id);
  if (!dec || !dec.kraje.length) return null;
  const gosp = [...dec.kraje, ...(dec.otw ?? [])].filter((k) => PO_KODZIE[k]);
  let ucz = [...uczestnicy];
  if (!d.grupyStale) {
    const auto = awansGospodarzy(dec, sila).filter((k) => PO_KODZIE[k] && !PO_KODZIE[k].zawieszony);
    for (const a of auto) {
      if (ucz.includes(a)) continue;
      // miejsce gospodarza kosztem ostatniego (najsłabszego w kolejności awansu) uczestnika spoza gospodarzy
      const i = [...ucz].reverse().findIndex((x) => !gosp.includes(x));
      if (i >= 0 && !d.bezUzup) ucz.splice(ucz.length - 1 - i, 1);
      ucz = [a, ...ucz];
    }
  }
  const st = dec.st.map((x) => (x[3] ? x : ([x[0], x[1], x[2], dec.kraje[0]] as Stadion)));
  return { d: { ...d, gosp, nazwa: nazwaZGospodarzem(d.nazwa, dec), miejsce: opisGospodarzy(dec) }, ucz, st, otw: dec.otw };
}

/** Hasz tekstu (stały wybór stadionu meczu). */
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h; };

interface EdycjaSt { id: string; stadiony?: Stadion[]; otw?: string[]; gosp?: string[]; grupy: { n: string; d: string[] }[]; mecze: { a: string; b: string; d: string; f: string; st?: string; n?: 1 }[] }
interface MeczSt { a: string; b: string; d: string; f: string; st?: string; n?: 1; real?: 1; dw?: string; ga?: number }

/** Stadion meczu turnieju: finał na największym, półfinały na kolejnych, mecze gospodarza na jego obiektach, reszta
 *  rozłożona po stadionach. MŚ 2030: pierwszy mecz Urugwaju, Argentyny i Paragwaju u siebie (stulecie), potem teren neutralny. */
export function przydzielStadion(e: EdycjaSt, m: MeczSt): void {
  const st = e.stadiony; if (!st?.length || m.st) return;
  const otw = e.otw ?? [];
  if (otw.length) {
    const t = [m.a, m.b].find((x) => otw.includes(x));
    if (t) {
      const pierwszy = !e.mecze.some((x) => x !== m && (x.a === t || x.b === t));
      if (pierwszy) { if (m.b === t) { const a = m.a; m.a = m.b; m.b = a; } m.n = undefined; m.st = `${stadionStulecia(t)?.[0] ?? "Stadion narodowy"}, ${stadionStulecia(t)?.[1] ?? ""}`.replace(/, $/, ""); return; }
      m.n = 1;
    }
  }
  const fmt = (x: Stadion) => `${x[0]}, ${x[1]}`.replace(/, $/, "");
  const h = hasz(`${e.id}|${m.d}|${m.a}|${m.b}`);
  // stadion: finał na największym, półfinały na kolejnych, mecz o 3. miejsce na czwartym; mecz gospodarza — na jego obiektach
  const g = [m.a, m.b].find((x) => e.gosp?.includes(x) && !otw.includes(x));
  const wlasne = g ? st.filter((x) => x[3] === g) : [];
  let x: Stadion;
  if (m.f === "finał") x = st[0];
  else if (m.f === "półfinał") { const p = e.mecze.filter((y) => y.f === "półfinał").indexOf(m); x = st[Math.min(st.length - 1, 1 + Math.max(0, p))]; }
  else if (m.f === "mecz o 3. miejsce") x = st[Math.min(st.length - 1, 3)];
  else if (wlasne.length) x = wlasne[h % wlasne.length];
  else {
    // grupa — stały „region” turnieju (sąsiednie stadiony dla grupy), faza pucharowa — dowolny poza finałowym
    const gi = e.grupy.findIndex((y) => y.d.includes(m.a) && y.d.includes(m.b));
    const pula = st.length > 4 ? st.slice(1) : st;
    x = gi >= 0 ? pula[(gi * 2 + (h % 2)) % pula.length] : pula[h % pula.length];
  }
  m.st = fmt(x);
  // gospodarz w swoim kraju gra u siebie (przewaga własnego boiska w symulacji), także w fazie pucharowej
  if (g && x[3] === g && !m.real && !m.dw && m.ga == null) { if (m.b === g) { m.b = m.a; m.a = g; } m.n = undefined; }
}
