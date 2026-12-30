// Wejście testu rozgrywek hali i plaży (test-rozgrywek.mjs): rozgrywa sezon w silniku gry, robi z każdego meczu mecz do sceny i gra go na nowym silniku bez obrazu.
import type { StanGry } from "../../../src/engine/types";
import { nowaGra } from "../../../src/engine/swiat";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import { rozegrajSezon } from "./sezon-probny";
import type { Dyscyplina, LigaFP, MeczFP } from "../../../src/engine/futsalPlaza/typy";
import { odczytFP } from "../../../src/engine/futsalPlaza/stan";
import { ligaFP, symulujMecz } from "../../../src/engine/futsalPlaza/liga";
import { obiektDruzyny } from "../../../src/engine/futsalPlaza/obiekty";
import { scenaMeczuFP } from "../../../src/ui/futsalPlaza/scenaMeczuFP";
import { TransmisjaFP } from "../../../src/ui/futsalPlaza/transmisjaFP";
import { relacjaMeczu } from "../../../src/engine/futsalPlaza/relacja";
import { meczHali } from "../../../src/ui/mecz3d/mostFP";
import { ustawDyscypline } from "../../../src/ui/mecz3d/rdzen/stale";
import { profilDyscypliny3d } from "../../../src/ui/futsalPlaza/profilDyscypliny3d";
import { odgrywaczHali } from "../podlaczenie/most2";
import type { OdgrywaczGra } from "../silnik/odgrywaczGra";
import { meczeRozgrywekFP, przygotujMeczFP, type OpisMeczuFP } from "../podlaczenie/rozgrywkiFP";
import { seriaKarnych, losyMeczu, zRozstrzygnieciem, type MeczZRozstrzygnieciem } from "../podlaczenie/rozstrzygniecie";
import { obsadaFP } from "../../../src/engine/futsalPlaza/sedziowie";
import { wymiary } from "./test-dyscyplin-wejscie";

export async function sezon(): Promise<StanGry> { await wczytajDaneGry(); return rozegrajSezon(nowaGra("Test")); }
export const lista = (s: StanGry, d: Dyscyplina) => meczeRozgrywekFP(s, d, "2099-12-31");
export const kluby = (s: StanGry) => Object.keys(odczytFP(s) ?? {});

export interface WynikMeczu { staty: string; czekanie: number[]; karneZalegle: number; bledy: string[]; czas: number; opis: string; kadry: [number, number]; minut: number; seria: string }
/** Jeden mecz bez obrazu, tak samo jak w scenie: minuta silnika, kiedy boisko skończyło poprzednią. */
export async function zagraj(s: StanGry, o: OpisMeczuFP | { liga: { L: LigaFP; kol: number; m: MeczFP } }): Promise<WynikMeczu> {
  const bledy: string[] = [], t0 = Date.now(), zle = (w: boolean, t: string) => { if (!w) bledy.push(t); }; let S = s, L: LigaFP, kol: number, m: MeczZRozstrzygnieciem, nazwy: [string, string], ob, faza = "liga", zap: { ga: number; gb: number; dogr?: boolean; karne?: [number, number] };
  if ("liga" in o) { ({ L, kol } = o.liga); m = zRozstrzygnieciem(s, L, kol, o.liga.m); nazwy = [L.druzyny[m.a].nazwa, L.druzyny[m.b].nazwa]; ob = obiektDruzyny(s, nazwy[0], L.druzyny[m.a].miasto, L.dysc, L.poziom); zap = { ga: o.liga.m.ga, gb: o.liga.m.gb, dogr: !!o.liga.m.roz, karne: o.liga.m.karne }; }
  else { const x = await przygotujMeczFP(s, o); S = x.s ?? s; ({ L, kol, m, nazwy, faza } = x); ob = x.obiekt; zap = o.d; if (o.d.kadra) zle(!!x.kadry && !!x.kadra, "brak edycji kadr"); }
  const b = scenaMeczuFP(S, L, kol, m, ob as never, nazwy, { faza: faza as never }), R = m.roz3d, H = meczHali(b.hala), dysc = L.dysc; ustawDyscypline(profilDyscypliny3d(dysc, { obiekt: ob } as never) as never); wymiary(dysc);
  const kadry = b.hala.zrodlo.sklady.map((k, sd) => k.filter((id) => S.zawodnicy[id]).length + (b.hala.zrodlo.lawka?.[sd]?.length ?? 0)) as [number, number]; zle(kadry[0] >= 8 && kadry[1] >= 8, `kadry ${kadry}`); zle(!b.hala.zrodlo.sklady[0].some((id) => b.hala.zrodlo.sklady[1].includes(id)), "ta sama osoba w obu drużynach"); for (const id of b.hala.zrodlo.sklady.flat()) zle((S.zawodnicy[id]?.wiek ?? 18) >= 18, `niepełnoletni ${id}`);
  const tr = new TransmisjaFP(S, { L, kol, m, nazwy, sklady: b.hala.zrodlo.sklady, lawka: b.hala.zrodlo.lawka } as never, { gol: "pelna", kartka: "brak", statystyki: "pelne" } as never, relacjaMeczu(S, L, kol, m)), min0 = b.hala.zrodlo.minuta, napisy: string[] = [], okresy = new Set<string>(); (b.hala.zrodlo as { minuta: unknown }).minuta = (min: number) => { const w = min0(min); for (const g of tr.minuta(min, w as never).grafiki) if ("napis" in g) napisy.push(g.napis); return w; };
  const od = odgrywaczHali(H) as unknown as OdgrywaczGra; { const oS = obsadaFP(S, L, kol, m.a, m.b), ma = 2 + Number(!!oS.trzeci) + Number(!!oS.czas); zle(dysc === "plaza" || od.sedziowie.size === ma, `sędziów na starcie: ${od.sedziowie.size} zamiast ${ma}`); } /* trzeci sędzia i mierzący czas tylko, gdy są w obsadzie (Przepis 6) */ H.start(); let gole: [number, number] = [0, 0], golePo: [number, number] | null = null, n = 0, ile = 0; let staty = ""; const czekanie: number[] = [], rzuty: { sd: number; gol: boolean; kto: string }[] = [], strzelcy = new Set<string>();
  for (; n < 60 * 60 * 40; n++) {
    if (od.gotowa) { if (H.m.koniec) break; od.minuta(H.nastepna()); if (R && H.stan.min === R.minut + 1) golePo = [...gole]; okresy.add(H.belka().zegar.replace(/ \d+:\d+$/, "")); }
    const z0 = od.zdarzenia.length, odG = [...(od.g.scen?.od ?? [0, 0])]; od.krok(1 / 60); for (const z of od.zdarzenia.slice(z0)) if (z.typ === "gol") { if ((z as { seria?: boolean }).seria) ile++; else { czekanie.push(od.g.t - odG[z.sd!]); gole[z.sd!]++; tr.gol({ typ: "gol", strona: z.sd ? "gosc" : "dom", kto: z.kto } as never); } }
    const q = od.g.seria; if (q) { const r = q.w[0].length + q.w[1].length; if (r > rzuty.length) { const sd = q.w[0].length > rzuty.filter((x) => !x.sd).length ? 0 : 1, kto = od.g.kopnal?.id ?? ""; rzuty.push({ sd, gol: q.w[sd][q.w[sd].length - 1], kto }); if (strzelcy.has(kto) && rzuty.length <= 8) bledy.push(`drugi rzut ${kto} przed innymi`); strzelcy.add(kto); } }
    if (!Number.isFinite(od.g.b.p[0])) { bledy.push("złe liczby"); break; }
  }
  zle(n < 60 * 60 * 40, "mecz nie skończył się"); zle(gole[0] === zap.ga && gole[1] === zap.gb, `gole ${gole} zamiast ${zap.ga},${zap.gb}`); if (R) { zle(!golePo || (golePo[0] === R.czas[0] && golePo[1] === R.czas[1]), `po czasie gry ${golePo} zamiast ${R.czas}`); if (R.dogrywka) zle([...okresy].some((x) => /DOGR/.test(x)), `brak dogrywki na belce: ${[...okresy]}`); if (zap.karne) { const w = [0, 1].map((sd) => rzuty.filter((x) => x.sd === sd && x.gol).length); zle(w[0] === zap.karne[0] && w[1] === zap.karne[1] && ile === w[0] + w[1], `karne ${w} zamiast ${zap.karne}`); zle(rzuty.length === R.karne.length, `rzutów ${rzuty.length} zamiast ${R.karne.length}`); zle(tr.tablica({} as never).czas === zap.karne.join(":"), `belka ${tr.tablica({} as never).czas}`); R.karne.forEach((r, i) => zle(!r.kto || rzuty[i]?.kto === r.kto, `rzut ${i + 1}: strzelał ${rzuty[i]?.kto} zamiast ${r.kto}`)); } }
  zle(tr.wynik[0] === zap.ga && tr.wynik[1] === zap.gb, `belka ${tr.wynik}`); { const B = od.statyBoiska(), z = "liga" in o ? o.liga.m : null, wiersze = tr.statystyki("koniec")?.wiersze ?? []; for (const j of [0, 1] as const) { zle(B.cel[j] <= B.strz[j], `celne ${B.cel} > strzały ${B.strz}`); zle(gole[j] <= B.cel[j] + 2, `gole ${gole} a celne ${B.cel}`); if (z?.zolte) zle(Math.abs(B.zolte[j] - z.zolte[j]) <= 1, `żółte ${B.zolte} zamiast ${z.zolte}`); if (z?.czerw) zle(B.czerwone[j] === z.czerw[j], `czerwone ${B.czerwone} zamiast ${z.czerw}`); } zle(wiersze.length === 0 || wiersze.length >= 7, `plansza statystyk ${wiersze.length}`); staty = `${B.strz.join("–")} strz., ${B.cel.join("–")} cel., ${B.rozne.join("–")} roż., ${B.bloki.join("–")} blok., ${B.slupki.join("–")} słup., ${B.faule.join("–")} f., ${B.zolte.join("–")} ż., ${Math.round(B.pos * 100)}%`; } return { staty, czekanie, karneZalegle: od.g.rodzaje["~karny za zaległy gol"]?.[0] ?? 0, bledy, czas: Date.now() - t0, opis: `${nazwy[0]} ${zap.ga}:${zap.gb}${zap.karne ? ` k. ${zap.karne.join(":")}` : zap.dogr ? " po dogr." : ""} ${nazwy[1]}`, kadry, minut: Math.round(n / 3600), seria: rzuty.map((r) => (r.gol ? "●" : "○")).join("") };
}
/** Mecz ligi plaży zakończony dogrywką albo karnymi. */
export function ligaPlazy(s: StanGry, ile: number) { const L = ligaFP(s, "pEkstra", s.sezon + 1, undefined), out: { L: LigaFP; kol: number; m: MeczFP }[] = []; L.terminarz.forEach((k, kol) => k.forEach(([a, b]) => { const m = symulujMecz(s, L, kol, a, b); if (m.roz) out.push({ L, kol, m }); })); return out.slice(0, ile); }
/** Mecze ligi hali z żółtymi i czerwonymi kartkami i rzutami z 10 m. */
export function ligaHali(s: StanGry, ile: number) { const L = ligaFP(s, "fEkstra", s.sezon, undefined), out: { L: LigaFP; kol: number; m: MeczFP }[] = []; L.terminarz.forEach((k, kol) => k.forEach(([a, b]) => { const m = symulujMecz(s, L, kol, a, b); if ((m.zolte?.[0] ?? 0) + (m.zolte?.[1] ?? 0) > 1) out.push({ L, kol, m }); })); return [...out.filter((o) => o.m.czerw?.[0] || o.m.czerw?.[1]).slice(0, ile), ...out].slice(0, 2 * ile); }
/** Każdy możliwy wynik serii: kolejność zgodna z przepisem o końcu i z dokładnie tym wynikiem. */
export function serie(): string[] { const zle: string[] = []; for (let x = 0; x <= 9; x++) for (let y = 0; y <= 9; y++) { if (x === y || (Math.max(x, y) > 5 && Math.abs(x - y) !== 1) || Math.abs(x - y) > 3 || (Math.max(x, y) === 5 && Math.abs(x - y) > 2)) continue; /* 4:0 albo 5:2 być nie może: seria skończyłaby się wcześniej */ if (x + y > 0) for (let i = 0; i < 30; i++) { const l = seriaKarnych(x, y, losyMeczu(`${x}:${y}:${i}`)), g = [0, 0], n = [0, 0]; l.forEach((r, k) => { n[r.sd]++; if (r.los === "gol") g[r.sd]++; if (k && r.sd === l[k - 1].sd) zle.push(`${x}:${y} dwa razy z rzędu`); }); let gx = [0, 0], nx = [0, 0], wczesniej = false; l.forEach((r, k) => { nx[r.sd]++; if (r.los === "gol") gx[r.sd]++; const po = nx[0] >= 5 && nx[1] >= 5 ? nx[0] === nx[1] && gx[0] !== gx[1] : [0, 1].some((i) => gx[i] > gx[1 - i] + Math.max(0, 5 - nx[1 - i])); if (po !== (k === l.length - 1)) wczesniej = true; }); if (g[0] !== x || g[1] !== y || Math.abs(n[0] - n[1]) > 1 || wczesniej) zle.push(`${x}:${y} → ${g} po ${n}`); } } return [...new Set(zle)]; }
