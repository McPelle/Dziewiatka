// P44 (2.1.22, sesja 2): pełne statystyki meczu obu drużyn — jedno źródło dla symulacji (Wynik z engine/mecz.ts zagrajMecz)
// i meczu na żywo (MeczLive w trakcie i Wynik po meczu), dla obu karier (relacja menedżera, raport meczu zawodnika, menu pauzy).
// Liczby wyłącznie z silnika: posiadanie, xG, strzały (celne / niecelne), obrony bramkarza, słupki, rożne, spalone, faule
// (Wynik.staty / MeczLive.staty) i kartki (Wynik.zdarzenia / MeczLive.kartki). Nic dopisanego: pole, którego silnik nie podał,
// nie trafia do listy. Kolejność wierszy: [gospodarz, gość].
import type { Wynik } from "../types";
import type { MeczLive } from "../meczNaZywo";

type Para = [number, number];
export interface StatyMeczu {
  pos: Para; xg?: Para; strz: Para; celne: Para; obronione?: Para; slupki?: Para; rozne: Para; spalone?: Para; faule?: Para;
  zolte: Para; czerwone: Para;
}
export interface WierszStatystyki { klucz: keyof StatyMeczu | "niecelne"; et: string; a: string; b: string; wa: number; wb: number }

const kartkiZ = (lista: { klubId: string; typ: string }[], dom: string, typ: "zolta" | "czerwona"): Para =>
  [lista.filter((k) => k.typ === typ && k.klubId === dom).length, lista.filter((k) => k.typ === typ && k.klubId !== dom).length];

/** Statystyki z wyniku meczu (symulacja i mecz na żywo po końcu — ten sam typ Wynik). null, gdy silnik ich nie zapisał (mecze tła). */
export function statystykiWyniku(w: Pick<Wynik, "dom" | "staty" | "zdarzenia">): StatyMeczu | null {
  const st = w.staty; if (!st) return null;
  const zd = (w.zdarzenia ?? []).map((e) => ({ klubId: e.klubId, typ: e.typ }));
  return { pos: st.pos, xg: st.xg, strz: st.strz, celne: st.celne, obronione: st.obronione, slupki: st.slupki, rozne: st.rozne, spalone: st.spalone, faule: st.faule,
    zolte: kartkiZ(zd, w.dom, "zolta"), czerwone: kartkiZ(zd, w.dom, "czerwona") };
}

/** Statystyki meczu w trakcie (MeczLive) — te same pola i te same zaokrąglenia co Wynik po meczu (meczNaZywo: zakończenie). */
export function statystykiNaZywo(m: MeczLive): StatyMeczu {
  const st = m.staty, posD = st.posD + st.posN > 0 ? Math.round((st.posD / Math.max(1, st.posN)) * 100) : 50;
  const r1 = (x?: number) => Math.round((x ?? 0) * 10) / 10;
  return { pos: [posD, 100 - posD], xg: [r1(st.xg?.[0]), r1(st.xg?.[1])], strz: st.strz, celne: st.celne,
    obronione: st.obrony ?? [Math.max(0, st.celne[1] - m.gg), Math.max(0, st.celne[0] - m.gd)], slupki: st.slupki ?? [0, 0], rozne: st.rozne, spalone: st.spalone, faule: st.faule,
    zolte: kartkiZ(m.kartki.map((k) => ({ klubId: k.klubId, typ: k.typ })), m.dom.klubId, "zolta"), czerwone: kartkiZ(m.kartki.map((k) => ({ klubId: k.klubId, typ: k.typ })), m.dom.klubId, "czerwona") };
}

const dec = (x: number) => x.toFixed(1).replace(".", ","); // silnik zaokrągla xG do 0,1 (Wynik.staty)
/** Wiersze do wyświetlenia (wspólne dla wszystkich ekranów). Słupki — tylko gdy były; reszta zawsze, gdy silnik ją podał. */
export function wierszeStatystyk(st: StatyMeczu): WierszStatystyki[] {
  const w: WierszStatystyki[] = [];
  const dodaj = (klucz: WierszStatystyki["klucz"], et: string, p: Para | undefined, fmt: (x: number) => string = String) => { if (p) w.push({ klucz, et, a: fmt(p[0]), b: fmt(p[1]), wa: p[0], wb: p[1] }); };
  dodaj("pos", "Posiadanie piłki", st.pos, (x) => `${x}%`);
  dodaj("xg", "Oczekiwane bramki (xG)", st.xg, dec);
  dodaj("strz", "Strzały", st.strz);
  dodaj("celne", "Strzały celne", st.celne);
  dodaj("niecelne", "Strzały niecelne", [Math.max(0, st.strz[0] - st.celne[0]), Math.max(0, st.strz[1] - st.celne[1])]);
  dodaj("obronione", "Obrony bramkarza", st.obronione);
  if (st.slupki && (st.slupki[0] || st.slupki[1])) dodaj("slupki", "Słupki i poprzeczki", st.slupki);
  dodaj("rozne", "Rzuty rożne", st.rozne);
  dodaj("spalone", "Spalone", st.spalone);
  dodaj("faule", "Faule", st.faule);
  dodaj("zolte", "Żółte kartki", st.zolte);
  dodaj("czerwone", "Czerwone kartki", st.czerwone);
  return w;
}
