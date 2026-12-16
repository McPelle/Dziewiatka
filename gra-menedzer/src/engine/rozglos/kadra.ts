// Kadra z perspektywy jednego zawodnika (2.0.4) — warstwa odczytu i zdarzeń nad generatorem reprezentacji (powołania, mecze,
// statystyki liczy wyłącznie generatorReprezentacji: pula.ts, powolania.ts, mecz.ts, studio.ts, zwolnienia.ts). Ten sam kod
// dla gracza-piłkarza (zakładka „Kadra”) i dla zawodników klubu menedżera (profil zawodnika → Kadra).
import type { StanGry, Zawodnik } from "../types";
import { KADRY } from "../generatorReprezentacji/dane";
import { stanReprezentacji } from "../generatorReprezentacji/studio";
import { kandydaci, ocenaKandydata, rokUr, polak } from "../generatorReprezentacji/pula";
import { limity } from "../generatorReprezentacji/powolania";
import { oknaSezonu } from "../generatorReprezentacji/rozgrywki";
import { KATEGORIE, type Kat, type StanReprezentacji, type ZgrupowanieR } from "../generatorReprezentacji/typy";
import { POWOD_ODMOWY_KLUBU, decydujeKlubAI, klubMozeZatrzymac, puscNaKadre, zatrzymajWKlubie } from "../generatorReprezentacji/zwolnienia";
import { rokJesieni } from "../kalendarz";
import { odm } from "../losuj";
import { wiadomoscKadry, wpisKadry, type FaktyRozglosu } from "../generatorRozmow/rozglos";
import { cl, dzienR, dzisIso, isoNaTxt, krotko, logR, osobaR } from "./stan";
import { faktyOsoby, nowyWpis } from "./media";
import { premiaKadrowa } from "./sponsor";
import type { MeczKadryR, OsobaR } from "./typy";

const MLODSZE_NAJPIERW: Kat[] = [...KATEGORIE].reverse(); // U15 … A
const pz = (s: StanGry): StanReprezentacji | null => (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN ?? null;
export const nazwaKadry = (kat: Kat) => KADRY[kat].nazwa;
const katPoNazwie = (druzyna: string): Kat | null => (Object.keys(KADRY) as Kat[]).find((k) => KADRY[k].nazwa === druzyna) ?? null;
const termin = (zg: Pick<ZgrupowanieR, "od" | "do">) => `${krotko(zg.od)}–${krotko(zg.do)}.${zg.do.slice(0, 4)}`;

/** Kadry, do których zawodnik jest uprawniony wiekiem w sezonie (rocznik kategorii i najmłodszy wiek powołania). */
export function kategorieZawodnika(s: StanGry, z: Zawodnik): Kat[] {
  if (!polak(z)) return [];
  const rJ = rokJesieni(s.sezon); const r = rokUr(z, rJ);
  return MLODSZE_NAJPIERW.filter((k) => { const d = KADRY[k]; const od = d.rocznik(rJ); return (od == null || r >= od) && r <= rJ - d.wiekMin; });
}

export type RolaNaZgrupowaniu = "powolany" | "rezerwa" | "zatrzymany" | "odeslany";
export interface ZgrupowanieZawodnika { id: string; kat: Kat; nazwa: string; od: string; do: string; ogloszenie: string; obowiazkowe: boolean; rola: RolaNaZgrupowaniu; powod?: string; mecze: { data: string; rywal: string; faza: string; wynik?: string; zagral?: boolean }[]; trwa: boolean; zakonczone: boolean; mozeZatrzymac: boolean; mozePuscic: boolean }
function rolaNa(zg: ZgrupowanieR, zid: string): { rola: RolaNaZgrupowaniu; powod?: string } | null {
  const p = zg.powolani?.find((x) => x.id === zid); if (!p) return null;
  if (p.rez) return { rola: "rezerwa" };
  const zw = zg.zwolnieni?.find((x) => x.id === zid);
  if (zw) return zw.powod === POWOD_ODMOWY_KLUBU || /klub nie zwolnił/.test(zw.powod) ? { rola: "zatrzymany", powod: zw.powod } : { rola: "odeslany", powod: zw.powod };
  return { rola: "powolany" };
}
/** Zgrupowania zawodnika (ogłoszone), od najnowszego. */
export function zgrupowaniaZawodnika(s: StanGry, zid: string): ZgrupowanieZawodnika[] {
  const st = pz(s); if (!st) return [];
  const dzis = dzisIso(s); const z = s.zawodnicy[zid];
  const out: ZgrupowanieZawodnika[] = [];
  for (const zg of st.zgrupowania) {
    const r = rolaNa(zg, zid); if (!r) continue;
    const mecze = zg.mecze.map((id) => st.mecze[id]).filter(Boolean).sort((a, b) => a.data.localeCompare(b.data)).map((m) => ({
      data: m.data, rywal: m.dom === "Polska" ? m.gosc : m.dom, faza: m.faza, wynik: m.gd != null ? `${m.dom === "Polska" ? m.gd : m.gg}:${m.dom === "Polska" ? m.gg : m.gd}${m.karne ? " (k.)" : ""}` : undefined, zagral: m.sklad?.includes(zid),
    }));
    const menedzer = !!z && !decydujeKlubAI(s, z);
    out.push({ id: zg.id, kat: zg.kat, nazwa: nazwaKadry(zg.kat), od: zg.od, do: zg.do, ogloszenie: zg.ogloszenie, obowiazkowe: zg.obowiazkowe, ...r, mecze, trwa: dzis >= zg.od && dzis <= zg.do, zakonczone: !!zg.zakonczone || dzis > zg.do,
      mozeZatrzymac: menedzer && r.rola === "powolany" && klubMozeZatrzymac(zg) && dzis < zg.od, mozePuscic: menedzer && r.rola === "zatrzymany" && dzis < zg.od && r.powod === POWOD_ODMOWY_KLUBU });
  }
  return out.sort((a, b) => b.od.localeCompare(a.od));
}

export interface RankingKadry { kat: Kat; nazwa: string; miejsce: number; naPozycji: number; limit: number; opis: string; powolanych: number }
/** Miejsce zawodnika w hierarchii sztabu kadry (te same oceny, którymi sztab wybiera kadrę — pula.ocenaKandydata). */
export function rankingKadry(s: StanGry, z: Zawodnik, kat: Kat): RankingKadry | null {
  const st = pz(s); if (!st) return null;
  const rJ = rokJesieni(s.sezon); const od = KADRY[kat].rocznik(rJ);
  const lista = kandydaci(s, st, kat, rJ, dzisIso(s)).filter((k) => (od == null || k.rokUr >= od) && k.poz === z.poz);
  const ja = lista.find((k) => k.id === z.id); if (!ja) return null;
  const oc = (k: (typeof lista)[number]) => ocenaKandydata(k, kat);
  const sort = [...lista].sort((a, b) => oc(b) - oc(a));
  const miejsce = sort.indexOf(ja) + 1; const limit = limity(KADRY[kat].kadra)[z.poz as "BR"] ?? 4;
  const opis = ja.kontuzja ? "uraz — sztab nie powołuje kontuzjowanych"
    : miejsce <= limit ? "w kadrze — powołanie realne przy najbliższym zgrupowaniu"
      : miejsce <= limit + 3 ? "tuż za kadrą — sztab obserwuje (lista rezerwowa)"
        : miejsce <= limit * 4 ? "w szerokim gronie obserwowanych — trzeba grać regularnie i w formie"
          : "daleko od kadry — liczą się minuty, forma i poziom ligi";
  return { kat, nazwa: nazwaKadry(kat), miejsce, naPozycji: sort.length, limit, opis, powolanych: KADRY[kat].kadra };
}

export interface TerminKadry { od: string; do: string; nazwa: string; typ: "okno" | "zgrupowanie"; kat?: Kat; obowiazkowe: boolean; ja?: RolaNaZgrupowaniu }
/** Najbliższe terminy: okna FIFA (przerwy na kadrę) i zgrupowania kadr zawodnika — także przed ogłoszeniem powołań. */
export function terminyKadry(s: StanGry, z: Zawodnik, ile = 8): TerminKadry[] {
  const dzis = dzisIso(s); const rJ = rokJesieni(s.sezon); const kat = new Set(kategorieZawodnika(s, z));
  const out: TerminKadry[] = [];
  for (const r of [rJ, rJ + 1]) for (const o of oknaSezonu(r)) if (o.do >= dzis) out.push({ od: o.od, do: o.do, nazwa: `Okno reprezentacyjne (${o.nazwa})`, typ: "okno", obowiazkowe: true });
  const st = pz(s);
  if (st) for (const zg of st.zgrupowania) {
    if (zg.do < dzis || !kat.has(zg.kat)) continue;
    out.push({ od: zg.od, do: zg.do, nazwa: `Zgrupowanie ${nazwaKadry(zg.kat)}`, typ: "zgrupowanie", kat: zg.kat, obowiazkowe: zg.obowiazkowe, ja: rolaNa(zg, z.id)?.rola });
  }
  const uniq = new Map<string, TerminKadry>(); for (const t of out) uniq.set(`${t.od}|${t.nazwa}`, t);
  return [...uniq.values()].sort((a, b) => a.od.localeCompare(b.od)).slice(0, ile);
}

export interface WidokKadry {
  polak: boolean; kategorie: { kat: Kat; nazwa: string }[]; status: { ikona: string; tekst: string };
  biezace: ZgrupowanieZawodnika | null; ranking: RankingKadry | null; terminy: TerminKadry[]; historia: ZgrupowanieZawodnika[];
  statystyki: { druzyna: string; mecze: number; gole: number; debiut?: string }[]; mecze: MeczKadryR[]; powolania: number; odmowy: number; reprezentant?: string;
}
/** Wszystko o kadrze dla ekranu (oba tryby). `ranking` liczy pulę kandydatów — wołaj tylko z ekranu kadry. */
export function widokKadry(s: StanGry, zid: string, o: { ranking?: boolean } = {}): WidokKadry | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const kat = kategorieZawodnika(s, z);
  const zgr = zgrupowaniaZawodnika(s, zid);
  const dzis = dzisIso(s);
  const biezace = zgr.find((x) => !x.zakonczone && x.do >= dzis) ?? null;
  const os = (s as StanGry & { rozglos?: { osoby: Record<string, OsobaR> } }).rozglos?.osoby[zid];
  const status = !polak(z) ? { ikona: "🌍", tekst: "Bez prawa gry w kadrach PZPN (obywatelstwo) — powołania innych federacji liczy świat reprezentacji." }
    : biezace ? { ikona: biezace.rola === "powolany" ? "🇵🇱" : biezace.rola === "rezerwa" ? "📋" : "🚫", tekst: `${biezace.nazwa}: ${biezace.rola === "powolany" ? (biezace.trwa ? "trwa zgrupowanie" : "powołanie") : biezace.rola === "rezerwa" ? "lista rezerwowa" : biezace.rola === "zatrzymany" ? "klub nie zwolnił na zgrupowanie" : "odesłany do klubu"} (${termin(biezace)})` }
      : kat.length ? { ikona: "👀", tekst: `Bez powołania — kadry w zasięgu wieku: ${kat.map((k) => nazwaKadry(k).replace("Polska ", "")).join(", ").replace(/^Polska$/, "A")}.` }
        : { ikona: "⏳", tekst: "Za wcześnie na kadry centralne (od U-15)." };
  let ranking: RankingKadry | null = null;
  if (o.ranking && kat.length && polak(z)) { try { ranking = rankingKadry(s, z, kat[0]); } catch { ranking = null; } }
  return {
    polak: polak(z), kategorie: kat.map((k) => ({ kat: k, nazwa: nazwaKadry(k) })), status, biezace, ranking, terminy: polak(z) ? terminyKadry(s, z) : [], historia: zgr.filter((x) => x !== biezace),
    statystyki: (z.kadry ?? []).filter((k) => k.mecze > 0 || k.od != null).map((k) => ({ druzyna: k.druzyna, mecze: k.mecze, gole: k.gole, debiut: k.debiut })),
    mecze: os?.kadra.mecze ?? [], powolania: os?.kadra.powolania ?? 0, odmowy: os?.kadra.odmowy ?? 0, reprezentant: z.reprezentant,
  };
}

/** Dzień (rozglos/dzien.ts): nowe powołania, decyzje klubu, mecze kadry z udziałem zawodnika (debiut, gole). */
export function kadraDnia(s: StanGry, z: Zawodnik, o: OsobaR) {
  const st = pz(s); if (!st) return;
  const dzis = dzisIso(s);
  for (const zg of st.zgrupowania) {
    if (!zg.powolani || zg.ogloszenie > dzis || o.kadra.znane.includes(zg.id)) continue;
    const r = rolaNa(zg, z.id); if (!r) continue;
    o.kadra.znane.push(zg.id); if (o.kadra.znane.length > 60) o.kadra.znane.shift();
    const f: FaktyRozglosu = { ...faktyOsoby(s, z), kadraKat: zg.kat, data: termin(zg), ziarno: `kad|${zg.id}|${z.id}` };
    if (r.rola === "rezerwa") { logR(s, o, "📋", wiadomoscKadry(s, f, "rezerwa"), 2); o.pop = cl(o.pop + 1, 0, 100); continue; }
    o.kadra.powolania++;
    logR(s, o, "🇵🇱", wiadomoscKadry(s, f, "wiadomosc"), 3);
    o.pop = cl(o.pop + (zg.kat === "A" ? 6 : 3), 0, 100);
    premiaKadrowa(s, z, o, zg.kat);
    if (r.rola === "zatrzymany") { o.kadra.odmowy++; logR(s, o, "🚫", wiadomoscKadry(s, f, "odmowa"), 3); z.morale = cl(z.morale - 3, 0, 100); }
    else nowyWpis(s, z, o, "kadra", wpisKadry(s, f, "powolanie"), { ziarno: `kadW|${zg.id}`, plus: true });
  }
  // mecze kadry: przyrost licznika z.kadry (mecz.ts) → mecz z udziałem zawodnika
  for (const k of z.kadry ?? []) {
    const [m0, g0] = o.kadra.snap[k.druzyna] ?? [0, 0];
    if (k.mecze <= m0) { o.kadra.snap[k.druzyna] = [k.mecze, k.gole]; continue; }
    const kat = katPoNazwie(k.druzyna);
    const mecze = Object.values(st.mecze).filter((m) => m.kat === kat && m.data <= dzis && m.sklad?.includes(z.id) && !o.kadra.mecze.some((x) => x.data === m.data && x.kat === m.kat)).sort((a, b) => a.data.localeCompare(b.data));
    let debiut = m0 === 0; let goleReszta = Math.max(0, k.gole - g0);
    mecze.forEach((m, i) => {
      const pl = m.dom === "Polska"; const rywal = pl ? m.gosc : m.dom;
      const gole = i === mecze.length - 1 ? goleReszta : Math.min(goleReszta, ((pl ? m.sd : m.sg) ?? []).filter((n) => n === z.nazwisko).length); goleReszta -= gole;
      const wynik = `${pl ? m.gd : m.gg}:${pl ? m.gg : m.gd}`;
      const rozg = st.rozgrywki[m.roz]?.skrot ?? m.faza;
      o.kadra.mecze.unshift({ data: m.data, kat: m.kat, rywal, wynik, rozgrywki: rozg, gole, debiut }); if (o.kadra.mecze.length > 80) o.kadra.mecze.pop();
      const f: FaktyRozglosu = { ...faktyOsoby(s, z), kadraKat: m.kat, rywal, wynik, ziarno: `kadM|${m.id}|${z.id}` };
      const co = [debiut ? "debiut w kadrze" : "", gole ? (gole === 1 ? "gol" : odm(gole, "gol", "gole", "goli")) : ""].filter(Boolean).join(" i ");
      logR(s, o, debiut ? "🎉" : "🇵🇱", `${nazwaKadry(m.kat)}: ${pl ? "Polska" : rywal} – ${pl ? rywal : "Polska"} ${m.gd}:${m.gg} (${rozg}, ${isoNaTxt(m.data)}) — ${z.nazwisko} w składzie${co ? `, ${co}` : ""}.`, debiut || gole ? 3 : 2);
      o.pop = cl(o.pop + (debiut ? 5 : 1) + gole * 3, 0, 100);
      if (debiut) nowyWpis(s, z, o, "kadra", wpisKadry(s, f, "debiut"), { ziarno: `kadD|${m.id}`, plus: true });
      else if (gole) nowyWpis(s, z, o, "kadra", wpisKadry(s, f, "gol"), { ziarno: `kadG|${m.id}`, plus: true });
      debiut = false;
    });
    o.kadra.snap[k.druzyna] = [k.mecze, k.gole];
  }
  void dzienR;
}

/** Dni zgrupowania zawodnika (kalendarz tygodnia): rola w danym dniu albo null. */
export function kadraWDniu(s: StanGry, zid: string, iso: string): { nazwa: string; rola: RolaNaZgrupowaniu } | null {
  const st = pz(s); if (!st) return null;
  for (const zg of st.zgrupowania) { if (iso < zg.od || iso > zg.do) continue; const r = rolaNa(zg, zid); if (r && r.rola === "powolany") return { nazwa: nazwaKadry(zg.kat), rola: r.rola }; }
  return null;
}
export { stanReprezentacji };

/** Kariera menedżera: zatrzymanie powołanego zawodnika na mecze ligowe (tylko zgrupowanie poza oknem FIFA, przed startem). */
export function zatrzymajNaMecze(s: StanGry, zgId: string, zid: string): string | null {
  return zatrzymajWKlubie(s, stanReprezentacji(s), zgId, zid, dzisIso(s));
}
/** Kariera menedżera: cofnięcie decyzji — zawodnik jedzie na zgrupowanie. */
export function zwolnijNaKadre(s: StanGry, zgId: string, zid: string): string | null {
  return puscNaKadre(s, stanReprezentacji(s), zgId, zid, dzisIso(s));
}
