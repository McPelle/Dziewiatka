// Taktyka zespołu (sesja 6) — JEDYNE punkty styku z silnikami meczu. mecz.ts (symulacja: kariera menedżera i zawodnika,
// mecze tła) i meczNaZywo.ts (mecz grany / oglądany / tła minutą) wołają te same funkcje — 4 kariery 1:1, klub gracza
// i kluby AI tą samą drogą. Bez Math.random (losowanie haszem z klucza meczu) — strumienie losowania silników bez zmian.
import type { StanGry, Zawodnik } from "../types";
import { efektPlanu, planZespolu } from "./plan";
import { atakPoStracie, kartkiKapitana, kartkiPoStracie, odpornosc, OKNO_PO_STRACIE } from "./kapitan";
import { kontraNaUstawienie, kontraWSymulacji, opoznienieReakcji, przewagaKsztaltu } from "./kontrTaktyka";
import { kolejkaKarnychNaBoisku, rozegranieRoznego, sfgDlaSilnika } from "./sfg";
import { zgranieInstrukcjiPoMeczu } from "./znajomosc";
import type { EfektZespolu, PlanZespolu, StanLiveZespolu } from "./typy";

export interface TaktykaMeczu { pD: PlanZespolu; pG: PlanZespolu; eD: EfektZespolu; eG: EfektZespolu }

const xiZ = (s: StanGry, ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];

/** Plany i efekty obu drużyn (dom, gość) dla składów na boisku. */
export function taktykaMeczu(s: StanGry, domId: string, goscId: string, xiD: string[], xiG: string[]): TaktykaMeczu {
  const zD = xiZ(s, xiD), zG = xiZ(s, xiG);
  const pD = planZespolu(s, domId, zD, zG), pG = planZespolu(s, goscId, zG, zD);
  return { pD, pG, eD: efektPlanu(pD, pG, zD, zG), eG: efektPlanu(pG, pD, zG, zD) };
}
/** Mnożniki oczekiwanych goli [dom, gość]. */
export const mnoznikiGoli = (t: TaktykaMeczu): [number, number] => [t.eD.atak * t.eG.przeciek, t.eG.atak * t.eD.przeciek];
/** Stałe fragmenty w postaci dla udzialyGoli (engine/taktyka.ts) — ten sam plan dla gracza i AI. */
export const sfgSilnika = (p: PlanZespolu) => sfgDlaSilnika(p.sfg);
/** Korekta udziałów rodzajów goli (rożne z blokiem i długimi autami, wolne z zasłoną / murem) — `razem` przeliczone. */
export function korektaUdzialow<T extends { karny: number; wolny: number; rozny: number; zGry: number; razem: number }>(u: T, e: EfektZespolu): T {
  const r = { ...u, rozny: u.rozny * e.rozny, wolny: u.wolny * e.wolny };
  r.razem = r.karny + r.wolny + r.rozny + r.zGry;
  return r;
}
/** Waga strzelecka zawodnika (krycie indywidualne rywala). */
export const wagaKrycia = (t: TaktykaMeczu, klubStrzelca: string, id: string, domId: string) => (klubStrzelca === domId ? t.eG : t.eD).waga[id] ?? 1;

/** P42 — mnożnik kartek zawodnika przez kapitana (każdy klub; sam kapitan bez mnożnika). */
export function kartkiOdKapitana(s: StanGry, klubId: string, naBoisku: string[], zawodnikId: string): number {
  const o = odpornosc(s, klubId, naBoisku);
  return o.kapitan && o.kapitan !== zawodnikId ? kartkiKapitana(o.rk) : 1;
}
/** P42 — mecz symulowany: mnożnik ataku 61–90' drużyny, która straciła gole w 1–60'. */
export function reakcjaPoStracieSym(s: StanGry, klubId: string, naBoisku: string[], stracone: number): number {
  if (stracone <= 0) return 1;
  return atakPoStracie(odpornosc(s, klubId, naBoisku).r) ** Math.min(2, stracone);
}

/** P37 — mecz symulowany: plan na wynik zmienia ustawienie drużyny `zmienia` w 61'; rywal AI odpowiada po opóźnieniu.
 *  Zwraca mnożniki [goli drużyny zmieniającej, goli rywala] na 61–90' i ewentualną nową formację rywala. */
export function kontraSym(s: StanGry, rywalAI: string, nowa: string, fRywala: string, roznicaRywala: number, przeciwGraczowi: boolean, klucz: string): { mn: [number, number]; formacja?: string } {
  const k = kontraWSymulacji(s, rywalAI, nowa, fRywala, roznicaRywala, przeciwGraczowi, klucz);
  if (!k || k.udzial <= 0) return { mn: [1, 1] };
  const przed = przewagaKsztaltu(nowa, fRywala), po = przewagaKsztaltu(nowa, k.formacja);
  const mix = (a: number, b: number) => 1 + (b / a - 1) * k.udzial;
  return { mn: [mix(przed.atak, po.atak), mix(przed.obrona, po.obrona)], formacja: k.formacja };
}

/** P38 — po meczu: zgranie instrukcji obu drużyn (oba silniki). */
export function poMeczuTaktyka(s: StanGry, domId: string, goscId: string): void { zgranieInstrukcjiPoMeczu(s, domId); zgranieInstrukcjiPoMeczu(s, goscId); }

/** P32 — kolejka serii rzutów karnych (Przepis 10): plan SFG drużyny, potem reszta wg umiejętności. */
export function kolejkaSerii(s: StanGry, klubId: string, naBoisku: string[], rywal: string[]): string[] {
  const xi = xiZ(s, naBoisku);
  return kolejkaKarnychNaBoisku(planZespolu(s, klubId, xi, xiZ(s, rywal)).sfg, xi);
}

// ═══════════════ mecz na żywo ═══════════════
interface ZespolL { klubId: string; naBoisku: string[]; formacja: string }
interface MeczL { dom: ZespolL; gosc: ZespolL; min: number; gd: number; gg: number; tz?: StanLiveZespolu; komentarz: { min: string; typ: string; tekst: string }[]; tlo?: boolean; pewnosc?: Record<string, number> }

const CACHE_L = new WeakMap<object, { k: string; t: TaktykaMeczu }>();
/** Taktyka meczu na żywo dla obecnych składów (pamięć na skład). */
export function taktykaLive(s: StanGry, m: MeczL): TaktykaMeczu {
  const k = `${m.dom.naBoisku.join(",")}|${m.gosc.naBoisku.join(",")}|${m.dom.formacja}|${m.gosc.formacja}`;
  const c = CACHE_L.get(m); if (c && c.k === k) return c.t;
  const t = taktykaMeczu(s, m.dom.klubId, m.gosc.klubId, m.dom.naBoisku, m.gosc.naBoisku);
  CACHE_L.set(m, { k, t }); return t;
}
/** P32 / G6-41 — czy ten rożny drużyny idzie krótko (taktykaZespolu/sfg: rozegranieRoznego, ~18% jak w Premier League; plan
 *  „krótko” 35%) — deterministycznie z klucza rożnego. Tylko sposób rozegrania w sekwencji (krótkie podanie przy narożniku przed
 *  dośrodkowaniem); szansę gola z rożnego liczy dalej silnik (bez zmiany — symulacja = na żywo). */
export const krotkiRoznyLive = (s: StanGry, m: MeczL, klubId: string, klucz: string) => { const t = taktykaLive(s, m); return rozegranieRoznego((klubId === m.dom.klubId ? t.pD : t.pG).sfg, klucz) === "krotko"; };
/** P32 — stałe fragmenty drużyny w meczu na żywo w postaci dla silnika (wariant rożnych, krycie przy rożnych): ten sam plan co
 *  w meczu symulowanym (sfgSilnika) — dla klubu gracza i dla klubów AI (wcześniej mecz na żywo brał krycie tylko od gracza). */
export const sfgLive = (s: StanGry, m: MeczL, klubId: string) => { const t = taktykaLive(s, m); return sfgSilnika(klubId === m.dom.klubId ? t.pD : t.pG); };
const stan = (m: MeczL): StanLiveZespolu => (m.tz ??= { formacje: { dom: m.dom.formacja, gosc: m.gosc.formacja }, reakcje: [], poStracie: {} });

/** Mnożniki tempa goli [dom, gość] w minucie (instrukcje, SFG — w średniej, reakcja po stracie). */
export function mnoznikiLive(s: StanGry, m: MeczL): [number, number] {
  const [a, b] = mnoznikiGoli(taktykaLive(s, m));
  const ps = stan(m).poStracie;
  const r = (x?: { do: number; r: number }) => (x && m.min <= x.do ? atakPoStracie(x.r) : 1);
  const t = taktykaLive(s, m);
  const sfgD = korektaUdzialow({ karny: 0.09, wolny: 0.045, rozny: 0.1, zGry: 0.765, razem: 1 }, t.eD).razem, sfgG = korektaUdzialow({ karny: 0.09, wolny: 0.045, rozny: 0.1, zGry: 0.765, razem: 1 }, t.eG).razem;
  return [a * r(ps.dom) * sfgD, b * r(ps.gosc) * sfgG];
}
/** Mnożnik kartek drużyny w minucie (instrukcje — krycie, kapitan, frustracja po straconym golu). */
export function kartkiLive(s: StanGry, m: MeczL, sd: "dom" | "gosc"): number {
  const t = taktykaLive(s, m), z = sd === "dom" ? m.dom : m.gosc;
  const o = odpornosc(s, z.klubId, z.naBoisku);
  const ps = stan(m).poStracie[sd];
  return (sd === "dom" ? t.eD : t.eG).kartki * (o.kapitan ? kartkiKapitana(o.rk) : 1) * (ps && m.min <= ps.do ? kartkiPoStracie(ps.r) : 1);
}
export const zmeczenieLive = (s: StanGry, m: MeczL, sd: "dom" | "gosc") => (sd === "dom" ? taktykaLive(s, m).eD : taktykaLive(s, m).eG).zmeczenie;

/** P42 — po golu: drużyna, która straciła, reaguje wg kapitana i liderów (okno minut, pewność siebie zawodników). */
export function poStracieLive(s: StanGry, m: MeczL, stracila: "dom" | "gosc", minTxt: string): void {
  const z = stracila === "dom" ? m.dom : m.gosc;
  const o = odpornosc(s, z.klubId, z.naBoisku);
  stan(m).poStracie[stracila] = { do: m.min + OKNO_PO_STRACIE, r: o.r };
  const p = (m.pewnosc ??= {});
  for (const id of z.naBoisku) if (id !== o.kapitan) p[id] = Math.max(-1, Math.min(1, (p[id] ?? 0) - 0.12 * (1 - o.r) / 2 + 0.04 * Math.max(0, o.r)));
  if (!m.tlo && o.kapitan && Math.abs(o.r) >= 0.35) {
    const kap = s.zawodnicy[o.kapitan];
    m.komentarz.unshift({ min: minTxt, typ: "info", tekst: o.r > 0 ? `💪 ${kap?.nazwisko ?? "Kapitan"} zbiera kolegów w kole środkowym — drużyna nie spuszcza głów.` : `😟 Po straconym golu drużyna się sypie — ${kap?.nazwisko ?? "kapitan"} nie potrafi jej poderwać.` });
  }
}

/** P37 — co minutę: wykrycie zmiany ustawienia i odpowiedź trenera AI drużyny przeciwnej po opóźnieniu. */
export function kontrTaktykaLive(s: StanGry, m: MeczL, czyAI: (klubId: string) => boolean, przeciwGraczowi: (klubId: string) => boolean, kluczMeczu: string, minTxt: string): void {
  const st = stan(m);
  for (const sd of ["dom", "gosc"] as const) {
    const z = sd === "dom" ? m.dom : m.gosc, inna = sd === "dom" ? "gosc" : "dom", ai = sd === "dom" ? m.gosc : m.dom;
    if (z.formacja === st.formacje[sd]) continue;
    st.formacje[sd] = z.formacja;
    if (st.reakcje.some((r) => r.sd === inna && r.formacja === z.formacja)) continue; // to była odpowiedź — nie liczymy jej jak nowej zmiany
    if (!czyAI(ai.klubId) || ai.naBoisku.length < 10) continue;
    const klucz = `${kluczMeczu}|kontra|${sd}|${m.min}|${z.formacja}`;
    const op = opoznienieReakcji(s, ai.klubId, przeciwGraczowi(ai.klubId), klucz);
    st.reakcje = st.reakcje.filter((r) => r.sd !== inna || r.min <= m.min);
    if (op != null) st.reakcje.push({ sd: inna, min: m.min + op, na: z.formacja, formacja: "" });
  }
  for (const r of st.reakcje) {
    if (r.formacja || r.min !== m.min) continue;
    const ai = r.sd === "dom" ? m.dom : m.gosc, ryw = r.sd === "dom" ? m.gosc : m.dom;
    if (ryw.formacja !== r.na || !czyAI(ai.klubId)) { r.formacja = "-"; continue; }
    const roz = r.sd === "dom" ? m.gd - m.gg : m.gg - m.gd;
    const f = kontraNaUstawienie(s, ai.klubId, ryw.formacja, ai.formacja, roz, przeciwGraczowi(ai.klubId), `${kluczMeczu}|kontra|${r.sd}|${r.min}|${r.na}`);
    r.formacja = f ?? "-";
    if (f) {
      ai.formacja = f; st.formacje[r.sd] = f;
      if (!m.tlo) m.komentarz.unshift({ min: minTxt, typ: "taktyka", tekst: `📋 Trener rywala odpowiada na ${r.na}: przestawia drużynę na ${f}.` });
    }
  }
}
