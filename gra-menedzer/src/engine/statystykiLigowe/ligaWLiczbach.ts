// Punkt 43: „Liga w liczbach” — zestawienie sezonu jak w serwisach ligowych. Wyniki, serie i rekordy liczone z
// liga.wyniki (każda liga), statystyki indywidualne, frekwencja i xG z agregatów (liga gracza — inne ligi: z liczników
// zawodników, bez minut i frekwencji). Liczone przy otwarciu ekranu, nic nie trafia do zapisu.
import { tabelaLigi } from "../swiat";
import { statyKlubowe } from "../statyKlubowe";
import type { Liga, StanGry, Zawodnik } from "../types";
import { LK, LZ } from "./typy";
import { sredniaOcen, statySezonu } from "./odczyt";
import { stanStatystykOdczyt } from "./rejestr";

export interface PozycjaRankingu { z: Zawodnik; klubId: string; v: number; dod?: string }
export interface WierszKlubu { klubId: string; v: number; dod?: string }
export interface MeczRekord { kolejka: number; dom: string; gosc: string; gd: number; gg: number }
export interface SeriaKlubu { klubId: string; dl: number; trwa: boolean }
export interface LigaWLiczbach {
  pelne: boolean;              // liga gracza z agregatami (minuty, frekwencja, xG)
  mecze: number; gole: number; sredniaGoli: number; procDom: number; procRemis: number; procWyjazd: number; bezbramkowe: number;
  goleI: number; goleII: number; golePozno: number; goleDoliczony: number; karne: number; samoboje: number;
  najlepszyAtak?: WierszKlubu; najlepszaObrona?: WierszKlubu; najgorszaObrona?: WierszKlubu; najwiecejRemisow?: WierszKlubu;
  dom: WierszKlubu[]; wyjazd: WierszKlubu[];
  wygrane: MeczRekord[]; najwiecejGoli: MeczRekord[];
  bezPorazki: SeriaKlubu[]; zwyciestwa: SeriaKlubu[]; bezZwyciestwa: SeriaKlubu[];
  czysteKontaDruzyn: WierszKlubu[];
  strzelcy: PozycjaRankingu[]; asystenci: PozycjaRankingu[]; kanadyjka: PozycjaRankingu[]; bramkarze: PozycjaRankingu[];
  minuty: PozycjaRankingu[]; oceny: PozycjaRankingu[]; zolte: PozycjaRankingu[]; czerwone: PozycjaRankingu[]; mlodziez: PozycjaRankingu[];
  frekwencja: WierszKlubu[]; frekwencjaSrednia: number; frekwencjaRazem: number; rekordWidzow?: { widzowie: number; dom: string; gosc: string; kolejka: number };
  xg: { klubId: string; za: number; przeciw: number; gole: number; stracone: number }[];
  mlodziezowcyKlubow: WierszKlubu[]; wiekXI: WierszKlubu[]; obcokrajowcy: WierszKlubu[];
  hattricki: { z?: Zawodnik; klubId: string; kolejka: number; gole: number; rywal: string }[];
  najszybszy?: { min: number; z?: Zawodnik; klubId: string; kolejka: number };
}

const ROZEGRANY = (w: { anulowany?: boolean; walkower?: boolean }) => !w.anulowany;

function serie(liga: Liga): { bez: SeriaKlubu[]; zw: SeriaKlubu[]; bezZw: SeriaKlubu[] } {
  const ciag: Record<string, ("W" | "R" | "P")[]> = {};
  for (const id of liga.kluby) ciag[id] = [];
  for (const k of liga.wyniki) for (const w of k ?? []) {
    if (!ROZEGRANY(w)) continue;
    ciag[w.dom]?.push(w.gd > w.gg ? "W" : w.gd < w.gg ? "P" : "R");
    ciag[w.gosc]?.push(w.gg > w.gd ? "W" : w.gg < w.gd ? "P" : "R");
  }
  const najdl = (seq: string[], ok: (x: string) => boolean) => { let best = 0, cur = 0; for (const x of seq) { cur = ok(x) ? cur + 1 : 0; best = Math.max(best, cur); } return { best, trwa: cur === best && cur > 0 }; };
  const zrob = (ok: (x: string) => boolean) => Object.entries(ciag).map(([id, seq]) => { const n = najdl(seq, ok); return { klubId: id, dl: n.best, trwa: n.trwa }; }).filter((x) => x.dl > 0).sort((a, b) => b.dl - a.dl || Number(b.trwa) - Number(a.trwa)).slice(0, 5);
  return { bez: zrob((x) => x !== "P"), zw: zrob((x) => x === "W"), bezZw: zrob((x) => x !== "W") };
}

export function ligaWLiczbach(s: StanGry, liga: Liga): LigaWLiczbach {
  const sl = stanStatystykOdczyt(s);
  const pelne = !!sl && sl.poziom === liga.poziom && (s.kluby[s.mojKlub]?.poziom === liga.poziom);
  const wyniki: MeczRekord[] = [];
  liga.wyniki.forEach((k, i) => (k ?? []).forEach((w) => { if (ROZEGRANY(w) && !w.walkower) wyniki.push({ kolejka: i, dom: w.dom, gosc: w.gosc, gd: w.gd, gg: w.gg }); }));
  const mecze = wyniki.length, gole = wyniki.reduce((a, w) => a + w.gd + w.gg, 0);
  const proc = (n: number) => (mecze ? Math.round((n / mecze) * 100) : 0);
  const tab = tabelaLigi(s, liga);
  const kl = (f: (w: (typeof tab)[number]) => number, odwr = false) => [...tab].sort((a, b) => (odwr ? f(a) - f(b) : f(b) - f(a)))[0];
  const domW: Record<string, [number, number, number, number]> = {}, wyjW: Record<string, [number, number, number, number]> = {}; // pkt, m, bz, bs
  const ck: Record<string, number> = {};
  for (const w of wyniki) {
    const d = (domW[w.dom] ??= [0, 0, 0, 0]), g = (wyjW[w.gosc] ??= [0, 0, 0, 0]);
    d[1]++; g[1]++; d[2] += w.gd; d[3] += w.gg; g[2] += w.gg; g[3] += w.gd;
    if (w.gd > w.gg) d[0] += 3; else if (w.gd < w.gg) g[0] += 3; else { d[0]++; g[0]++; }
    if (w.gg === 0) ck[w.dom] = (ck[w.dom] ?? 0) + 1; if (w.gd === 0) ck[w.gosc] = (ck[w.gosc] ?? 0) + 1;
  }
  const wDom = Object.entries(domW).map(([id, x]) => ({ klubId: id, v: x[0], dod: `${x[1]} m. · ${x[2]}:${x[3]}` })).sort((a, b) => b.v - a.v).slice(0, 5);
  const wWyj = Object.entries(wyjW).map(([id, x]) => ({ klubId: id, v: x[0], dod: `${x[1]} m. · ${x[2]}:${x[3]}` })).sort((a, b) => b.v - a.v).slice(0, 5);
  const sr = serie(liga);

  // ——— indywidualne ———
  const zaw: Zawodnik[] = liga.kluby.flatMap((id) => (s.kluby[id]?.zawodnicy ?? []).map((x) => s.zawodnicy[x]).filter(Boolean));
  type Lz = { z: Zawodnik; min: number; m: number; g: number; a: number; ck: number; zo: number; cz: number; oc: number | null; karne: number };
  const dane: Lz[] = zaw.map((z) => {
    const st = pelne ? statySezonu(s, z, true).wg.L : undefined;
    if (st) return { z, min: st[LZ.min], m: st[LZ.mecze], g: st[LZ.gole], a: st[LZ.asysty], ck: st[LZ.czysteKonta], zo: st[LZ.zolte], cz: st[LZ.czerwone] + st[LZ.zoltoCzerwone], oc: sredniaOcen(st), karne: st[LZ.karne] };
    const k = statyKlubowe(s, z);
    return { z, min: 0, m: k.mecze, g: k.gole, a: k.asysty, ck: k.czysteKonta, zo: z.kartki ?? 0, cz: 0, oc: null, karne: 0 };
  });
  const top = (f: (d: Lz) => number, dod?: (d: Lz) => string, n = 10, warunek: (d: Lz) => boolean = () => true): PozycjaRankingu[] =>
    dane.filter((d) => f(d) > 0 && warunek(d)).sort((a, b) => f(b) - f(a) || a.min - b.min || b.m - a.m).slice(0, n).map((d) => ({ z: d.z, klubId: d.z.klubId ?? "", v: f(d), dod: dod?.(d) }));
  const meczeLigi = Math.max(1, ...tab.map((w) => w.m));
  const strzelcy = top((d) => d.g, (d) => `${d.m} m.${d.min ? ` · co ${Math.round(d.min / Math.max(1, d.g))}'` : ""}${d.karne ? ` · ${d.karne} z karnych` : ""}`);
  const asystenci = top((d) => d.a, (d) => `${d.m} m.`);
  const kanadyjka = top((d) => d.g + d.a, (d) => `${d.g} g. + ${d.a} as.`);
  const bramkarze = top((d) => d.ck, (d) => `${d.m} m.`, 10, (d) => d.z.poz === "BR");
  const minuty = top((d) => d.min, (d) => `${d.m} m. · ${Math.round((d.min / (meczeLigi * 90)) * 100)}% minut`);
  const oceny = top((d) => d.oc ?? 0, (d) => `${d.m} m.`, 10, (d) => d.oc != null && d.min >= meczeLigi * 90 * 0.4);
  const zolte = top((d) => d.zo, (d) => (d.cz ? `+ ${d.cz} czerw.` : ""), 8);
  const czerwone = top((d) => d.cz, (d) => `${d.zo} żół.`, 8);
  const mlodziez = top((d) => d.min, (d) => `${d.z.wiek} l. · ${d.m} m.`, 8, (d) => d.z.wiek <= 21);

  // ——— agregaty klubów ———
  const ka = (id: string) => (pelne ? sl!.kluby[id] : undefined);
  const frek = liga.kluby.map((id) => { const a = ka(id); const m = a?.[LK.mDom] ?? 0; const poj = s.kluby[id]?.pojemnosc ?? 0; const srd = m ? Math.round(a![LK.widzSuma] / m) : 0;
    return { klubId: id, v: srd, dod: m ? `maks. ${a![LK.widzMax].toLocaleString("pl-PL")}${poj ? ` · ${Math.min(100, Math.round((srd / poj) * 100))}% pojemności` : ""}` : undefined }; })
    .filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const frekRazem = liga.kluby.reduce((a, id) => a + (ka(id)?.[LK.widzSuma] ?? 0), 0);
  const frekM = liga.kluby.reduce((a, id) => a + (ka(id)?.[LK.mDom] ?? 0), 0);
  const tabMap = new Map(tab.map((w) => [w.klubId, w]));
  const xg = pelne ? liga.kluby.map((id) => { const a = ka(id); const t = tabMap.get(id); return { klubId: id, za: (a?.[LK.xgZa] ?? 0) / 10, przeciw: (a?.[LK.xgPrz] ?? 0) / 10, gole: t?.bz ?? 0, stracone: t?.bs ?? 0 }; }).filter((x) => x.za + x.przeciw > 0).sort((a, b) => (b.za - b.przeciw) - (a.za - a.przeciw)) : [];
  const sumaK = (i: number) => liga.kluby.reduce((a, id) => a + (ka(id)?.[i] ?? 0), 0);
  const mlodziezowcyKlubow = pelne ? liga.kluby.map((id) => ({ klubId: id, v: ka(id)?.[LK.minMlodziezowcow] ?? 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v) : [];
  const wiekXI = pelne ? liga.kluby.map((id) => { const a = ka(id); return { klubId: id, v: a && a[LK.ileXI] ? Math.round((a[LK.wiekXI] / a[LK.ileXI]) * 10) / 10 : 0 }; }).filter((x) => x.v > 0).sort((a, b) => a.v - b.v) : [];
  const obcokrajowcy = pelne ? liga.kluby.map((id) => { const a = ka(id); const tot = (a?.[LK.mecze] ?? 0) * 990; return { klubId: id, v: tot ? Math.round(((a?.[LK.minObcokrajowcow] ?? 0) / tot) * 100) : 0 }; }).filter((x) => x.v > 0).sort((a, b) => b.v - a.v) : [];

  return {
    pelne, mecze, gole, sredniaGoli: mecze ? Math.round((gole / mecze) * 100) / 100 : 0,
    procDom: proc(wyniki.filter((w) => w.gd > w.gg).length), procRemis: proc(wyniki.filter((w) => w.gd === w.gg).length), procWyjazd: proc(wyniki.filter((w) => w.gd < w.gg).length),
    bezbramkowe: wyniki.filter((w) => w.gd + w.gg === 0).length,
    goleI: sumaK(LK.goleI), goleII: sumaK(LK.goleII), golePozno: sumaK(LK.golePozno), goleDoliczony: sumaK(LK.goleDoliczony), karne: sumaK(LK.karne), samoboje: sumaK(LK.samobojeRywala),
    najlepszyAtak: tab.length ? (() => { const w = kl((x) => x.bz); return { klubId: w.klubId, v: w.bz, dod: `${w.m} m.` }; })() : undefined,
    najlepszaObrona: tab.length ? (() => { const w = kl((x) => x.bs, true); return { klubId: w.klubId, v: w.bs, dod: `${w.m} m.` }; })() : undefined,
    najgorszaObrona: tab.length ? (() => { const w = kl((x) => x.bs); return { klubId: w.klubId, v: w.bs, dod: `${w.m} m.` }; })() : undefined,
    najwiecejRemisow: tab.length ? (() => { const w = kl((x) => x.r); return { klubId: w.klubId, v: w.r }; })() : undefined,
    dom: wDom, wyjazd: wWyj,
    wygrane: [...wyniki].sort((a, b) => Math.abs(b.gd - b.gg) - Math.abs(a.gd - a.gg) || (b.gd + b.gg) - (a.gd + a.gg)).slice(0, 5),
    najwiecejGoli: [...wyniki].sort((a, b) => (b.gd + b.gg) - (a.gd + a.gg)).slice(0, 5),
    bezPorazki: sr.bez, zwyciestwa: sr.zw, bezZwyciestwa: sr.bezZw,
    czysteKontaDruzyn: Object.entries(ck).map(([id, v]) => ({ klubId: id, v })).sort((a, b) => b.v - a.v).slice(0, 5),
    strzelcy, asystenci, kanadyjka, bramkarze, minuty, oceny, zolte, czerwone, mlodziez,
    frekwencja: frek, frekwencjaSrednia: frekM ? Math.round(frekRazem / frekM) : 0, frekwencjaRazem: frekRazem,
    rekordWidzow: pelne && sl!.widzRekord ? { widzowie: sl!.widzRekord[0], dom: sl!.widzRekord[1], gosc: sl!.widzRekord[2], kolejka: sl!.widzRekord[3] } : undefined,
    xg, mlodziezowcyKlubow, wiekXI, obcokrajowcy,
    hattricki: pelne ? sl!.hat.map(([zid, klubId, kolejka, g, rywal]) => ({ z: s.zawodnicy[zid], klubId, kolejka, gole: g, rywal })).reverse() : [],
    najszybszy: pelne && sl!.szybki ? { min: sl!.szybki[0], z: s.zawodnicy[sl!.szybki[1]], klubId: sl!.szybki[2], kolejka: sl!.szybki[3] } : undefined,
  };
}
