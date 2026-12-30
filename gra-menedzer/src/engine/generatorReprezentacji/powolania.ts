// Powołania: sztab kadry wybiera z puli (pula.ts) wg pozycji, umiejętności, formy, grania w klubie i doświadczenia.
// Przepisy: zał. 1 RSTP FIFA — w oknach międzynarodowych i na turnieje finałowe klub MUSI zwolnić zawodnika (zgrupowanie
// obowiązkowe); poza oknami (kadry młodzieżowe) klub zagraniczny może odmówić, polskie kluby zwalniają wg uchwały PZPN.
// Zawodnik kontuzjowany nie jest powoływany; uraz na zgrupowaniu → odesłanie do klubu (lekarz kadry).
import type { StanGry } from "../types";
import { KADRY } from "./dane";
import { kandydaci, ocenaKandydata, skladnikiOceny, type Kandydat, type Poz, type SkladnikiOceny } from "./pula";
import { nrIso } from "./rozgrywki";
import type { Kat, PowolanyR, StanReprezentacji, ZgrupowanieR } from "./typy";

/** Ilu zawodników na pozycji w kadrze danej wielkości. */
export function limity(n: number): Record<Poz, number> {
  const br = n >= 23 ? 3 : 2; const nap = Math.round((n - br) * 0.2); const obr = Math.round((n - br) * 0.38);
  return { BR: br, OBR: obr, NAP: nap, POM: n - br - obr - nap };
}

/** Zgrupowania nakładające się w czasie (zawodnik nie może być na dwóch naraz — pierwszeństwo ma starsza kadra). */
export function zajeci(st: StanReprezentacji, zg: ZgrupowanieR): Set<string> {
  const a = nrIso(zg.od), b = nrIso(zg.do); const out = new Set<string>();
  for (const x of st.zgrupowania) {
    if (x === zg || !x.powolani) continue;
    if (nrIso(x.od) > b || nrIso(x.do) < a) continue;
    for (const p of x.powolani) if (!p.rez) out.add(p.id);
  }
  return out;
}

/** P106: pula zgrupowania — JEDNA dla selekcjonera AI, gracza-selekcjonera i rozmowy z selekcjonerem. Kwalifikacja do kadry:
 *  obywatelstwo polskie i brak wyboru innej federacji (pula.polak → lista2Reszta/obywatelstwo: FIFA Regulations Governing the
 *  Application of the Statutes, art. 5–9) oraz rocznik kategorii (regulaminy rozgrywek UEFA młodzieżowych: „urodzeni 1.01.X
 *  lub później”; kadra A bez limitu). Straż rocznika niezależna od puli. */
export function pulaZgrupowania(s: StanGry, st: StanReprezentacji, zg: Pick<ZgrupowanieR, "kat" | "od">, rJ: number): Kandydat[] {
  const odR = KADRY[zg.kat].rocznik(rJ);
  return kandydaci(s, st, zg.kat, rJ, zg.od).filter((k) => odR == null || k.rokUr >= odR);
}

/** P106: powód niedostępności kandydata (null — dostępny). Ta sama reguła dla AI i gracza-selekcjonera:
 *  • uraz — lekarz kadry nie dopuszcza zawodnika kontuzjowanego (zawodnik, który z powodu urazu nie może odpowiedzieć na
 *    powołanie, poddaje się badaniu lekarza federacji — FIFA RSTP, zał. 1, art. 4);
 *  • zgrupowanie starszej kadry w tym samym terminie — zawodnik nie może być na dwóch zgrupowaniach naraz. */
export function powodNiedostepnosci(k: Pick<Kandydat, "id" | "kontuzja">, zaj: Set<string>): string | null {
  if (k.kontuzja) return "kontuzja";
  if (zaj.has(k.id)) return "powołany do starszej kadry";
  return null;
}

/** Automatyczny wybór kadry (asystent selekcjonera / sztab PZPN). */
export function wybierzKadre(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, rJ: number): { powolani: PowolanyR[]; pominieci: { k: Kandydat; powod: string }[]; szeroka: string[] } {
  const def = KADRY[zg.kat];
  const zaj = zajeci(st, zg);
  // regulamin rozgrywek: nikt starszy niż rocznik kategorii (gra w starszej kadrze — dozwolona); straż niezależna od puli
  const wszyscy = pulaZgrupowania(s, st, zg, rJ);
  const pominieci: { k: Kandydat; powod: string }[] = [];
  const dost = wszyscy.filter((k) => {
    const pw = powodNiedostepnosci(k, zaj);
    if (pw) { pominieci.push({ k, powod: pw }); return false; }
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

/** Ręczny wybór selekcjonera-gracza (UI): lista id → powołani. Kandydaci spoza puli i niedostępni (uraz, zgrupowanie starszej
 *  kadry w tym terminie — P106: ta sama reguła co u selekcjonera AI) są pomijani. */
export function kadraZRecznego(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, rJ: number, ids: string[]): PowolanyR[] {
  const zaj = zajeci(st, zg);
  const map = new Map(pulaZgrupowania(s, st, zg, rJ).map((k) => [k.id, k]));
  return ids.map((id) => map.get(id)).filter((k): k is Kandydat => !!k && !powodNiedostepnosci(k, zaj)).slice(0, KADRY[zg.kat].kadra).map((k) => ({ id: k.id, poz: k.poz, klub: k.klub }));
}

/** P106: werdykt sztabu wobec jednego zawodnika na zgrupowanie — liczony TĄ SAMĄ funkcją co powołania (wybierzKadre), więc
 *  rozmowa z selekcjonerem mówi dokładnie to, czym kierował się selekcjoner AI (i asystent gracza-selekcjonera). Tylko odczyt
 *  (poza idempotentnym zasianiem wirtualnych roczników w puli). Gdy powołania już ogłoszono, status pochodzi z ogłoszonej listy.
 *  `prog` — składniki oceny ostatniego powołanego na pozycji zawodnika (z nim się porównuje „co poprawić”). */
export interface WerdyktSztabu {
  kat: Kat; zgId: string; status: "powolany" | "rezerwa" | "pominiety" | "niedostepny" | "pozaPula";
  powod: string; ogloszone: boolean; miejsce?: number; naPozycji?: number; limit: number;
  ocena?: number; ocenaProgu?: number; skladniki?: SkladnikiOceny; prog?: SkladnikiOceny;
}
export function werdyktSztabu(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, rJ: number, zid: string): WerdyktSztabu {
  const def = KADRY[zg.kat]; const lim = limity(def.kadra);
  const pula = pulaZgrupowania(s, st, zg, rJ); const ja = pula.find((k) => k.id === zid);
  const ogl = !!zg.powolani;
  if (!ja) return { kat: zg.kat, zgId: zg.id, status: "pozaPula", powod: "poza pulą kadry (obywatelstwo, rocznik albo klub poza ligami)", ogloszone: ogl, limit: 0 };
  const auto = wybierzKadre(s, st, zg, rJ);
  const lista = zg.powolani ?? auto.powolani;
  const p = lista.find((x) => x.id === zid);
  const niedost = auto.pominieci.find((x) => x.k.id === zid && x.powod !== "decyzja sztabu");
  const ocJa = ocenaKandydata(ja, zg.kat); const limit = lim[ja.poz];
  const naPoz = pula.filter((k) => k.poz === ja.poz && !powodNiedostepnosci(k, zajeci(st, zg))).sort((a, b) => ocenaKandydata(b, zg.kat) - ocenaKandydata(a, zg.kat));
  const powolaniPoz = naPoz.filter((k) => lista.some((x) => x.id === k.id && !x.rez));
  const ostatni = powolaniPoz[powolaniPoz.length - 1];
  const miejsce = naPoz.indexOf(ja) + 1 || undefined;
  const baza = { kat: zg.kat, zgId: zg.id, ogloszone: ogl, miejsce, naPozycji: naPoz.length, limit, ocena: ocJa, skladniki: skladnikiOceny(ja, zg.kat),
    ocenaProgu: ostatni ? ocenaKandydata(ostatni, zg.kat) : undefined, prog: ostatni && ostatni.id !== zid ? skladnikiOceny(ostatni, zg.kat) : undefined };
  if (p && !p.rez) return { ...baza, status: "powolany", powod: "w kadrze" };
  if (p?.rez) return { ...baza, status: "rezerwa", powod: "lista rezerwowa" };
  if (niedost && !p) return { ...baza, status: "niedostepny", powod: niedost.powod };
  return { ...baza, status: "pominiety", powod: "decyzja sztabu" };
}

export type { Kat };
