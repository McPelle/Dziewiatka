// Powołania: sztab kadry wybiera z puli (pula.ts) wg pozycji, umiejętności, formy, grania w klubie i doświadczenia.
// Przepisy: zał. 1 RSTP FIFA — w oknach międzynarodowych i na turnieje finałowe klub MUSI zwolnić zawodnika (zgrupowanie
// obowiązkowe); poza oknami (kadry młodzieżowe) klub zagraniczny może odmówić, polskie kluby zwalniają wg uchwały PZPN.
// Zawodnik kontuzjowany nie jest powoływany; uraz na zgrupowaniu → odesłanie do klubu (lekarz kadry).
import type { StanGry } from "../types";
import { KADRY } from "./dane";
import { kandydaci, ocenaKandydata, type Kandydat, type Poz } from "./pula";
import { nrIso } from "./rozgrywki";
import type { Kat, PowolanyR, StanReprezentacji, ZgrupowanieR } from "./typy";

/** Ilu zawodników na pozycji w kadrze danej wielkości. */
export function limity(n: number): Record<Poz, number> {
  const br = n >= 23 ? 3 : 2; const nap = Math.round((n - br) * 0.2); const obr = Math.round((n - br) * 0.38);
  return { BR: br, OBR: obr, NAP: nap, POM: n - br - obr - nap };
}

/** Zgrupowania nakładające się w czasie (zawodnik nie może być na dwóch naraz — pierwszeństwo ma starsza kadra). */
function zajeci(st: StanReprezentacji, zg: ZgrupowanieR): Set<string> {
  const a = nrIso(zg.od), b = nrIso(zg.do); const out = new Set<string>();
  for (const x of st.zgrupowania) {
    if (x === zg || !x.powolani) continue;
    if (nrIso(x.od) > b || nrIso(x.do) < a) continue;
    for (const p of x.powolani) if (!p.rez) out.add(p.id);
  }
  return out;
}

/** Automatyczny wybór kadry (asystent selekcjonera / sztab PZPN). */
export function wybierzKadre(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, rJ: number): { powolani: PowolanyR[]; pominieci: { k: Kandydat; powod: string }[]; szeroka: string[] } {
  const def = KADRY[zg.kat];
  const zaj = zajeci(st, zg);
  // regulamin rozgrywek: nikt starszy niż rocznik kategorii (gra w starszej kadrze — dozwolona); straż niezależna od puli
  const odR = def.rocznik(rJ);
  const wszyscy = kandydaci(s, st, zg.kat, rJ, zg.od).filter((k) => odR == null || k.rokUr >= odR);
  const pominieci: { k: Kandydat; powod: string }[] = [];
  const dost = wszyscy.filter((k) => {
    if (k.kontuzja) { pominieci.push({ k, powod: "kontuzja" }); return false; }
    if (zaj.has(k.id)) { pominieci.push({ k, powod: "powołany do starszej kadry" }); return false; }
    return true;
  });
  const oc = new Map(dost.map((k) => [k.id, ocenaKandydata(k, zg.kat)]));
  const lim = limity(def.kadra);
  const wybor: Kandydat[] = [];
  for (const poz of ["BR", "OBR", "POM", "NAP"] as Poz[]) {
    const lista = dost.filter((k) => k.poz === poz).sort((a, b) => oc.get(b.id)! - oc.get(a.id)!);
    wybor.push(...lista.slice(0, lim[poz]));
  }
  // dopełnienie (gdy na pozycji brakuje kandydatów) najlepszymi pozostałymi
  if (wybor.length < def.kadra) wybor.push(...dost.filter((k) => !wybor.includes(k)).sort((a, b) => oc.get(b.id)! - oc.get(a.id)!).slice(0, def.kadra - wybor.length));
  // rezerwowi (lista rezerwowa — wchodzą w miejsce kontuzjowanych)
  const rez = dost.filter((k) => !wybor.includes(k)).sort((a, b) => oc.get(b.id)! - oc.get(a.id)!).slice(0, 4);
  const powolani: PowolanyR[] = [...wybor.map((k) => ({ id: k.id, poz: k.poz, klub: k.klub })), ...rez.map((k) => ({ id: k.id, poz: k.poz, klub: k.klub, rez: true }))];
  // pominięci warci wzmianki: dobrzy, ale poza kadrą
  for (const k of dost.filter((x) => !wybor.includes(x)).sort((a, b) => oc.get(b.id)! - oc.get(a.id)!).slice(0, 5)) pominieci.push({ k, powod: "decyzja sztabu" });
  // szeroka kadra (lista wstępna przed turniejem: FIFA MŚ 2026 — 35–55 nazwisk; PZPN publikuje ją przed turniejami) — najlepsi dostępni
  const szeroka = [...wybor, ...dost.filter((k) => !wybor.includes(k)).sort((a, b) => oc.get(b.id)! - oc.get(a.id)!).slice(0, zg.kat === "A" ? 35 - wybor.length : 30 - wybor.length)].map((k) => k.id);
  return { powolani, pominieci, szeroka };
}

/** Ręczny wybór selekcjonera-gracza (UI): lista id → powołani. Kandydaci spoza puli są pomijani. */
export function kadraZRecznego(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, rJ: number, ids: string[]): PowolanyR[] {
  const odR = KADRY[zg.kat].rocznik(rJ);
  const map = new Map(kandydaci(s, st, zg.kat, rJ, zg.od).filter((k) => odR == null || k.rokUr >= odR).map((k) => [k.id, k]));
  return ids.map((id) => map.get(id)).filter((k): k is Kandydat => !!k && !k.kontuzja).slice(0, KADRY[zg.kat].kadra).map((k) => ({ id: k.id, poz: k.poz, klub: k.klub }));
}

export type { Kat };
