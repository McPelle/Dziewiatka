// Kalendarz międzynarodowy FIFA (mężczyźni) — okna 2026–2030 z oficjalnego kalendarza FIFA (en.wikipedia „FIFA International
// Match Calendar”, fifa.com/international-match-calendars), dalej (2031+) według tego samego rytmu (oznaczone „orientacyjnie”).
// Okno 4-meczowe (wrzesień/październik) — 16 dni od poniedziałku; 2-meczowe (marzec, czerwiec, listopad) — 9 dni od poniedziałku.
// Daty w formacie RRRR-MM-DD; numer dnia = dni od 1970-01-01 (jak engine/extranet nrDnia).

export interface OknoFifa { od: string; do: string; mecze: 2 | 4; nazwa: string; orient?: boolean }

const R = (od: string, d: string, mecze: 2 | 4, nazwa: string): OknoFifa => ({ od, do: d, mecze, nazwa });
/** Okna z kalendarza FIFA 2026–2030 (mężczyźni). */
export const OKNA_REALNE: OknoFifa[] = [
  R("2026-09-21", "2026-10-06", 4, "wrzesień/październik 2026"), R("2026-11-09", "2026-11-17", 2, "listopad 2026"),
  R("2027-03-22", "2027-03-30", 2, "marzec 2027"), R("2027-06-07", "2027-06-15", 2, "czerwiec 2027"),
  R("2027-09-20", "2027-10-05", 4, "wrzesień/październik 2027"), R("2027-11-08", "2027-11-16", 2, "listopad 2027"),
  R("2028-03-20", "2028-03-28", 2, "marzec 2028"), R("2028-05-29", "2028-06-06", 2, "przełom maja i czerwca 2028"),
  R("2028-09-18", "2028-10-03", 4, "wrzesień/październik 2028"), R("2028-11-13", "2028-11-21", 2, "listopad 2028"),
  R("2029-03-19", "2029-03-27", 2, "marzec 2029"), R("2029-06-04", "2029-06-12", 2, "czerwiec 2029"),
  R("2029-09-24", "2029-10-09", 4, "wrzesień/październik 2029"), R("2029-11-12", "2029-11-20", 2, "listopad 2029"),
  R("2030-03-18", "2030-03-26", 2, "marzec 2030"), R("2030-06-03", "2030-06-11", 2, "czerwiec 2030 (sparingi przed MŚ)"),
  R("2030-09-23", "2030-10-08", 4, "wrzesień/październik 2030"), R("2030-11-11", "2030-11-19", 2, "listopad 2030"),
];

// ——— daty ———
export const zIso = (t: string) => { const [r, m, d] = t.split("-").map(Number); return Date.UTC(r, m - 1, d) / 86400000; };
export const isoZNr = (n: number) => { const d = new Date(n * 86400000); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`; };
export const plus = (t: string, n: number) => isoZNr(zIso(t) + n);
const MIES = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const dataSlownie = (t: string) => { const [r, m, d] = t.split("-").map(Number); return `${d} ${MIES[m - 1]} ${r}`; };
export const dataKr = (t: string) => `${Number(t.slice(8))}.${t.slice(5, 7)}`;
/** Pierwszy poniedziałek od dnia (rok, miesiąc, dzień). */
const poniedzialekOd = (r: number, m: number, d: number) => { let n = Date.UTC(r, m - 1, d) / 86400000; while (new Date(n * 86400000).getUTCDay() !== 1) n++; return isoZNr(n); };

/** Okna FIFA w roku kalendarzowym (realne do 2030, potem rytm kalendarza 2026–2030 — orientacyjnie). */
export function oknaRoku(rok: number): OknoFifa[] {
  const real = OKNA_REALNE.filter((o) => o.od.startsWith(String(rok)));
  if (rok <= 2030) return real;
  const o = (m: number, d: number, dni: number, mecze: 2 | 4, nazwa: string): OknoFifa => { const od = poniedzialekOd(rok, m, d); return { od, do: plus(od, dni - 1), mecze, nazwa: `${nazwa} ${rok}`, orient: true }; };
  return [o(3, 18, 9, 2, "marzec"), o(6, 1, 9, 2, "czerwiec"), o(9, 18, 16, 4, "wrzesień/październik"), o(11, 8, 9, 2, "listopad")];
}
const _cache = new Map<number, OknoFifa[]>();
export const okna = (rok: number) => { let x = _cache.get(rok); if (!x) { x = oknaRoku(rok); _cache.set(rok, x); } return x; };
/** Okno FIFA obejmujące dzień (albo null). */
export function oknoDnia(t: string): OknoFifa | null { return okna(Number(t.slice(0, 4))).find((o) => t >= o.od && t <= o.do) ?? null; }
/** Dni meczowe okna: w oknie 2-meczowym czwartek i niedziela (UEFA) albo czwartek i wtorek (pozostałe konfederacje — podróże
 *  międzykontynentalne); w 4-meczowym dwa razy czwartek–niedziela. */
export function dniOkna(o: OknoFifa, styl: "uefa" | "inne" = "uefa"): string[] {
  const off = o.mecze === 4 ? [3, 6, 10, 13] : styl === "uefa" ? [3, 6] : [3, 8];
  return off.map((x) => plus(o.od, x));
}
/** Wszystkie dni meczowe w kolejnych oknach od daty (do budowania terminarzy eliminacji). */
export function dniOdDo(od: string, doD: string, styl: "uefa" | "inne" = "uefa", tylkoOkna?: (o: OknoFifa) => boolean): string[] {
  const out: string[] = [];
  for (let r = Number(od.slice(0, 4)); r <= Number(doD.slice(0, 4)); r++)
    for (const o of okna(r)) if (o.od >= od && o.do <= doD && (!tylkoOkna || tylkoOkna(o))) out.push(...dniOkna(o, styl));
  return out;
}
