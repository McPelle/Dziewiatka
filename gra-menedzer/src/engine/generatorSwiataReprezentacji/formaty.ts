// Formaty rozgrywek (wielokrotnego użytku): turniej finałowy (grupy → drabinka), grupy „każdy z każdym” (eliminacje, ligi),
// fazy pucharowe (mecz / dwumecz / ścieżki barażowe). Lustro generatora reprezentacji Polski: grupa i mecze Polski są brane
// z `s.reprezentacjePZPN` (jedna prawda o wynikach Polski), reszta świata — symulowana tutaj.
import { kodKraju, PO_KODZIE } from "./kraje";
import { mecz, pkt, type Ctx } from "./kontekst";
import { plus, zIso } from "./kalendarz";
import { porzadekDrabinki } from "./rozplan";
import { gospodarzeTurnieju } from "../gospodarzeTurniejow/swiat";
import { kolejkiKolowe, losujGrupy, rankingMiejsca, tabela, zwyciezca, type Rng, type Wiersz } from "./silnik";
import type { Edycja, GrupaS, KatS, MeczS } from "./typy";

export const LITERY = "ABCDEFGHIJKLMNOP".split("");

export function nowaEdycja(o: Omit<Edycja, "stan" | "etap" | "grupy" | "mecze"> & Partial<Pick<Edycja, "grupy" | "etap">>): Edycja {
  return { stan: "trwa", etap: "grupy", grupy: [], mecze: [], ...o } as Edycja;
}

// ——— lustro: rozgrywki Polski w generatorze PZPN ———
export function rozgrywkiPZPN(c: Ctx, id?: string) { return id ? c.pzpn?.rozgrywki?.[id] : undefined; }
/** Grupa Polski z generatora PZPN (kody FIFA) i jej mecze. */
export function grupaPolskiPZPN(c: Ctx, id?: string): { kody: string[]; mecze: { id: string; d: string; a: string; b: string }[]; wszystkie?: string[][] } | null {
  const roz = rozgrywkiPZPN(c, id); if (!roz) return null;
  const g = roz.grupy.find((x) => x.druzyny.includes("Polska")); if (!g) return null;
  const kody = g.druzyny.map((n) => kodKraju(n) ?? n);
  const mecze = roz.mecze.map((mid) => c.pzpn!.mecze[mid]).filter((m) => m && !m.pucharowy && g.druzyny.includes(m.dom) && g.druzyny.includes(m.gosc))
    .map((m) => ({ id: m.id, d: m.data, a: kodKraju(m.dom) ?? m.dom, b: kodKraju(m.gosc) ?? m.gosc }));
  return { kody, mecze, wszystkie: roz.grupy.map((x) => x.druzyny.map((n) => kodKraju(n) ?? n)) };
}

// ——— terminarze ———
/** Każdy z każdym na podanych datach (kolejka → data). Dwumecz: runda rewanżowa. `neutral` — turniej w jednym kraju. */
export function terminarzGrupy(e: Edycja, g: GrupaS, daty: string[], r: Rng, o: { dwumecz?: boolean; neutral?: boolean; gosp?: string[]; etykieta?: string } = {}) {
  const kol = kolejkiKolowe(g.d, !!o.dwumecz, r);
  kol.forEach((rd, i) => rd.forEach(([a, b]) => {
    const d = daty[Math.min(i, daty.length - 1)] ?? daty[daty.length - 1];
    let [x, y] = [a, b]; if (o.gosp?.includes(b) && !o.gosp.includes(a)) [x, y] = [b, a];
    mecz(e, { d, a: x, b: y, f: `${o.etykieta ?? "Grupa"} ${g.n} — ${i + 1}. kolejka`, n: o.neutral && !o.gosp?.includes(x) ? 1 : undefined });
  }));
}
/** Mecze grupy Polski skopiowane z generatora PZPN (daty i pary z jego terminarza; wyniki czytane przy rozgrywaniu). */
export function lustroGrupy(e: Edycja, g: GrupaS, mecze: { id: string; d: string; a: string; b: string }[], etykieta = "Grupa") {
  mecze.sort((x, y) => x.d.localeCompare(y.d)).forEach((m, i) => mecz(e, { d: m.d, a: m.a, b: m.b, f: `${etykieta} ${g.n} — ${Math.floor(i / Math.max(1, Math.floor(g.d.length / 2))) + 1}. kolejka`, pl: m.id }));
}

// ——— turniej finałowy ———
export interface DefTurnieju {
  id: string; def: string; nazwa: string; skrot: string; kat: KatS; konf: string; rok: number; I: [number, number];
  start: string; grup: number; wych: number; trzecie: number; ko: [string, number][]; mecz3?: number;
  gosp: string[]; konfLimit?: boolean; rozdziel?: string[][]; zasady: string[]; zrodla: string[]; orient?: boolean; lustro?: string; miejsce?: string;
  /** stałe grupy (prawdziwe losowanie) */
  grupyStale?: Record<string, string[]>;
  /** bez uzupełniania drużynami spoza listy (turnieje regionalne o zamkniętym składzie) */
  bezUzup?: boolean;
  /** mecze grupowe u siebie i na wyjeździe (np. Mistrzostwa ASEAN: 2 mecze u siebie, 2 na wyjeździe) */
  uSiebie?: boolean;
  /** faza pucharowa dwumeczami (ASEAN: półfinały i finał) */
  koDw?: boolean;
  /** dni między kolejkami grupy (domyślnie 4) */
  dniKol?: number;
  /** turniej poza kalendarzem FIFA: „brak” — kluby nie muszą zwalniać; „krajowi” — tylko zawodnicy lig krajowych (CHAN) */
  zwol?: "brak" | "krajowi";
  /** kryteria tabel: „bilans” — bilans przed meczami bezpośrednimi (CONMEBOL, CONCACAF, FIFA-eliminacje); domyślnie wg konfederacji */
  kryt?: "h2h" | "bilans";
  /** remis w fazie pucharowej bez dogrywki (od razu karne): wszystkie mecze albo wszystkie poza finałem */
  bezDg?: "wszystkie" | "pozaFinalem";
}
/** Konfederacje, których regulaminy stawiają bilans bramek przed meczami bezpośrednimi (Copa América 2024 art. 24, Złoty Puchar). */
export const KONF_BILANS = new Set(["CONMEBOL", "CONCACAF"]);
/** Utworzenie turnieju: koszyki wg siły (gospodarze w koszyku 1), losowanie, terminarz grup. */
export function utworzTurniej(c: Ctx, d: DefTurnieju, uczestnicy: string[]): Edycja {
  const r = c.los(`turniej|${d.id}`);
  // gospodarze (prawdziwi albo wygenerowani — engine/gospodarzeTurniejow): nazwa, awans gospodarza, stadiony meczów
  const gx = gospodarzeTurnieju(c.s, d, uczestnicy, (k) => pkt(c, k));
  if (gx) { d = gx.d; uczestnicy = gx.ucz; }
  const e = nowaEdycja({ id: d.id, def: d.def, nazwa: d.nazwa, skrot: d.skrot, kat: d.kat, konf: d.konf, rok: d.rok, I: d.I, gosp: d.gosp, zasady: d.zasady, zrodla: d.zrodla, orient: d.orient,
    par: { grup: d.grup, wych: d.wych, trzecie: d.trzecie, start: d.start, ko: d.ko.map(([n, o]) => [n, plus(d.start, o)] as [string, string]), mecz3: d.mecz3 != null, lustro: d.lustro, neutral: !d.uSiebie, miejsce: d.miejsce, dw: d.koDw || undefined, zwol: d.zwol, bezDg: d.bezDg } });
  if (d.mecz3 != null) e.par!.ko!.splice(e.par!.ko!.length - 1, 0, ["mecz o 3. miejsce", plus(d.start, d.mecz3)]);
  if (gx) { e.stadiony = gx.st; if (gx.otw?.length) e.otw = gx.otw; }
  const sila = (k: string) => (d.kat === "K" ? c.sw.pktK[k] ?? 1000 : pkt(c, k));
  let ucz = [...new Set(uczestnicy)];
  // lustro Polski: grupa z generatora PZPN (uczestnicy grupy dołączeni do turnieju)
  const pl = grupaPolskiPZPN(c, d.lustro);
  if (pl) for (const k of pl.kody) if (!ucz.includes(k)) { const zast = [...ucz].reverse().find((x) => PO_KODZIE[x]?.konf === PO_KODZIE[k]?.konf && !pl.kody.includes(x) && !d.gosp.includes(x)); ucz = ucz.filter((x) => x !== zast); ucz.push(k); }
  const per = Math.round(ucz.length / d.grup);
  let grupy: string[][];
  if (d.grupyStale) grupy = Object.values(d.grupyStale);
  else {
    const reszta = ucz.filter((k) => !d.gosp.includes(k) && !(pl?.kody.includes(k))).sort((a, b) => sila(b) - sila(a));
    const gospW = d.gosp.filter((k) => ucz.includes(k) && !(pl?.kody.includes(k)));
    const lista = [...gospW, ...reszta];
    const stale: Record<number, string[]> = {}; if (pl) stale[r.int(0, d.grup - 1)] = pl.kody;
    const otwarte = pl ? d.grup - 1 : d.grup;
    const pule = Array.from({ length: per }, (_, i) => lista.slice(i * otwarte, (i + 1) * otwarte));
    grupy = losujGrupy(r, pule, d.grup, { konf: d.konfLimit, rozdziel: d.rozdziel, stale, maks: per });
  }
  const nazwy = d.grupyStale ? Object.keys(d.grupyStale) : LITERY;
  const bil = (d.kryt ?? (KONF_BILANS.has(d.konf) ? "bilans" : "h2h")) === "bilans";
  e.grupy = grupy.map((g, i) => ({ n: nazwy[i], d: g, ...(bil ? { k: "b" as const } : {}) }));
  e.losowanie = { data: c.dzis, koszyki: [] };
  e.grupy.forEach((g, gi) => {
    if (pl && g.d.includes("POL")) { lustroGrupy(e, g, pl.mecze); return; }
    const rund = g.d.length % 2 ? g.d.length : g.d.length - 1; const co = d.dniKol ?? 4;
    const daty = Array.from({ length: rund }, (_, k) => plus(d.start, k * co + (gi % Math.min(co, d.grup))));
    terminarzGrupy(e, g, daty, r, d.uSiebie ? {} : { neutral: true, gosp: d.gosp });
  });
  // faza pucharowa najwcześniej 2 dni po ostatnim meczu grupowym (grupy po 3/5 drużyn, przesunięte kolejki)
  const ost = e.mecze.reduce((x, m) => (m.d > x ? m.d : x), d.start), ko = e.par!.ko!;
  if (ko.length && ko[0][1] < plus(ost, 2)) { const dl = zIso(plus(ost, 2)) - zIso(ko[0][1]); e.par!.ko = ko.map(([n, x]) => [n, plus(x, dl)]); }
  return e;
}

/** Po fazie grupowej: awansujący (pierwsze `wych` + najlepsze trzecie) i pierwsza runda drabinki. */
export function poGrupachTurnieju(c: Ctx, e: Edycja) {
  const p = e.par!; const seeds: { d: string; g: string }[] = [];
  for (let m = 1; m <= (p.wych ?? 2); m++) {
    const w = rankingMiejsca(e.grupy, e.mecze, m);
    for (const x of w) seeds.push({ d: x.d, g: grupaDruzyny(e, x.d) });
  }
  if (p.trzecie) for (const x of rankingMiejsca(e.grupy, e.mecze, (p.wych ?? 2) + 1).slice(0, p.trzecie)) seeds.push({ d: x.d, g: grupaDruzyny(e, x.d) });
  const n = seeds.length; const por = porzadekDrabinki(n);
  const pary: [string, string][] = [];
  for (let j = 0; j < n / 2; j++) pary.push([seeds[por[2 * j]].d, seeds[por[2 * j + 1]].d]);
  // ta sama grupa w 1. rundzie — zamiana z sąsiednią parą
  for (let j = 0; j < pary.length; j++) if (grupaDruzyny(e, pary[j][0]) === grupaDruzyny(e, pary[j][1])) { const k = (j + 1) % pary.length; [pary[j][1], pary[k][1]] = [pary[k][1], pary[j][1]]; }
  e.awans = seeds.map((x) => x.d);
  rundaKO(c, e, 0, pary);
}
export const grupaDruzyny = (e: Edycja, d: string) => e.grupy.find((g) => g.d.includes(d))?.n ?? "";

/** Runda pucharowa turnieju (mecz na neutralnym terenie). Lustro Polski: rywal i wynik z generatora PZPN. */
export function rundaKO(c: Ctx, e: Edycja, i: number, pary: [string, string][]) {
  const [nazwa, data] = e.par!.ko![i];
  dopasujPolske(c, e, pary, data);
  e.etap = `ko${i}`;
  if (e.par!.dw) { pary.forEach(([a, b], j) => dwumecz(e, a, b, plus(data, j % 2), plus(data, 3 + (j % 2)), nazwa, `${nazwa}|${j}`)); return; }
  pary.forEach(([a, b], j) => mecz(e, { d: plus(data, j % 2), a, b, f: nazwa, ko: 1, n: e.gosp?.includes(a) ? undefined : 1 }));
}
/** Zwycięzcy rundy (mecz lub dwumecz) w kolejności par. */
function zwycRundy(e: Edycja, nazwa: string): string[] {
  const m = e.mecze.filter((x) => x.f === nazwa);
  if (!m.some((x) => x.dw)) return m.map((x) => zwyciezca(x)!).filter(Boolean);
  return [...new Set(m.map((x) => x.dw!))].map((k) => zwyciezcaDwumeczu(e, k)!).filter(Boolean);
}
/** Generator PZPN zna rywala Polski w fazie pucharowej — przestaw parę tak, by Polska grała z tym samym rywalem. */
function dopasujPolske(c: Ctx, e: Edycja, pary: [string, string][], data: string) {
  const roz = rozgrywkiPZPN(c, e.par?.lustro); if (!roz) return;
  const j = pary.findIndex((p) => p.includes("POL")); if (j < 0) return;
  const m = roz.mecze.map((id) => c.pzpn!.mecze[id]).find((x) => x?.pucharowy && Math.abs(Date.parse(x.data) - Date.parse(data)) <= 3 * 864e5);
  if (!m) return;
  const ryw = kodKraju(m.dom === "Polska" ? m.gosc : m.dom); if (!ryw) return;
  const k = pary.findIndex((p) => p.includes(ryw));
  const iPl = pary[j][0] === "POL" ? 1 : 0;
  if (k >= 0 && k !== j) { const iR = pary[k][0] === ryw ? 0 : 1; [pary[j][iPl], pary[k][iR]] = [pary[k][iR], pary[j][iPl]]; }
  else if (k < 0) pary[j][iPl] = ryw;
}
/** Kolejna runda po zakończeniu poprzedniej; po finale — rozstrzygnięcie. Zwraca true, gdy turniej się zakończył. */
export function dalejKO(c: Ctx, e: Edycja): boolean {
  const i = Number(e.etap.slice(2)); const ko = e.par!.ko!;
  const [nazwa] = ko[i]; const mecze = e.mecze.filter((m) => m.f === nazwa);
  if (nazwa === "finał" || i >= ko.length - 1) {
    const f = e.mecze.filter((m) => m.f === nazwa).pop() ?? mecze[0];
    e.mistrz = zwycRundy(e, nazwa)[0] ?? zwyciezca(f); e.finalista = e.mistrz === f.a ? f.b : f.a;
    const m3 = e.mecze.find((m) => m.f === "mecz o 3. miejsce"); if (m3) e.trzeci = zwyciezca(m3);
    e.stan = "koniec"; return true;
  }
  const zw = zwycRundy(e, nazwa);
  const nast = ko[i + 1][0];
  if (nast === "mecz o 3. miejsce") {
    const prz = mecze.filter((m) => !m.dw || m.ko).map((m) => (zw.includes(m.a) ? m.b : m.a));
    rundaKO(c, e, i + 1, [[prz[0], prz[1]]]);
    const [, dF] = ko[i + 2]; mecz(e, { d: dF, a: zw[0], b: zw[1], f: "finał", ko: 1, n: e.gosp?.includes(zw[0]) ? undefined : 1 });
    e.etap = `ko${i + 2}`; return false;
  }
  const pary: [string, string][] = []; for (let j = 0; j < zw.length; j += 2) pary.push([zw[j], zw[j + 1]]);
  rundaKO(c, e, i + 1, pary);
  return false;
}

// ——— dwumecze i ścieżki ———
/** Dwumecz: pierwszy mecz u `a`, rewanż u `b` (wyżej notowany gra rewanż u siebie — wołający podaje kolejność). */
export function dwumecz(e: Edycja, a: string, b: string, d1: string, d2: string, f: string, klucz: string) {
  mecz(e, { d: d1, a, b, f, dw: klucz }); mecz(e, { d: d2, a: b, b: a, f, dw: klucz, ko: 1 });
}
/** Zwycięzca dwumeczu (rewanż — mecz z `ko`). */
export function zwyciezcaDwumeczu(e: Edycja, klucz: string): string | undefined {
  const [m1, m2] = e.mecze.filter((m) => m.dw === klucz); if (!m1 || !m2) return undefined;
  return zwyciezca(m2, m1);
}
export function tabeleGrup(e: Edycja): Record<string, Wiersz[]> { return Object.fromEntries(e.grupy.map((g) => [g.n, tabela(g, e.mecze)])); }
