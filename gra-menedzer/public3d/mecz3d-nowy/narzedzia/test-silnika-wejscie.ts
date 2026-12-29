// Test silnika bez grafiki: pełne mecze Ekstraklasy z prawdziwymi składami, tą samą pętlą co scena (gotowa → krokMinuty → minuta).
import { nowaGra } from "../../../src/engine/swiat";
import { rozpocznijMeczNaZywo, krokMinuty, type MeczLive } from "../../../src/engine/meczNaZywo";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import type { StanGry } from "../../../src/engine/types";
import { kluczMinuty, odgrywaczMeczu, przedMinuta, ustawieniaGry, wejscieMinuty, znani } from "../podlaczenie/most2";
import type { OdgrywaczGra } from "../silnik/odgrywaczGra";
import { planStrzalu } from "../silnik/gra/siPilka";
import { wyjscie } from "../silnik/gra/siBramkarz";
import { STROJ } from "../silnik/gra/model";
import { nowaPilka } from "../../../src/ui/mecz3d/rdzen/pilka";

export interface WynikTestu { gole: [number, number]; strz: number; celne: number; rozne: number; faule: number; spalone: number; zolte: number; czerwone: number; pod: number; podC: number; pos: number; xg: number; zmiany: number; min: number; krokow: number; ms: number; bledy: string[]; dystans: number; sprinty: number; vMax: number; wGrze: number; akcje: Akcje; rodzaje: Record<string, [number, number, number]> }
/** Przebieg posiadań: ile, jak długie, dokąd doszły, czym się skończyły; ustawienie w kadrach (do obrazka). */
export interface Akcje { ile: number; czas: number; tercja: number; pole: number; konce: Record<string, number>; strzaly: [number, number, string, number][]; tercjaKonce: Record<string, number>; kadry: { t: number; b: number[]; z: [number, number, number, number][]; opis: string }[]; slad: string[] }
export const przygotuj = (stroj: Record<string, number> = {}) => { Object.assign(STROJ, stroj); return wczytajDaneGry(); };
const BAZA = { ...STROJ };
/** parametry strojenia na jeden mecz (reszta jak w grze) */
export const ustawStroj = (o: Record<string, number>) => { Object.assign(STROJ, BAZA, o); };
let swiat: StanGry | null = null;
/** Jeden mecz SI–SI od pierwszego do ostatniego gwizdka. */
export function mecz(nr: number, minuty = 3, kadry = 0): WynikTestu {
  let a = 1000 + nr; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const s = (swiat ??= nowaGra("Test silnika")); s.mojKlub = s.ligi[1].kluby[0]; const l = s.ligi[0].kluby, d = l[nr % l.length], g = l[(nr * 7 + 1 + (nr % l.length)) % l.length === nr % l.length ? (nr + 1) % l.length : (nr * 7 + 1 + (nr % l.length)) % l.length];
  const kond = Object.fromEntries(Object.values(s.zawodnicy).filter((z) => z.klubId === d || z.klubId === g).map((z) => [z.id, z.kondycja])); for (const id of Object.keys(kond)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = 95;
  ustawieniaGry.minuty = minuty; const m: MeczLive = rozpocznijMeczNaZywo(s, d, g, { ziarno: 7000 + nr } as never), od = odgrywaczMeczu(s, m, { sedziowie: false }) as unknown as OdgrywaczGra, znaniTu = () => znani(od as unknown as Parameters<typeof znani>[0]);
  const t0 = Date.now(), bledy: string[] = []; const A: Akcje = { ile: 0, czas: 0, tercja: 0, pole: 0, konce: {}, strzaly: [], tercjaKonce: {}, kadry: [], slad: [] }; let pos: { sd: number; t: number; mx: number; pole: boolean } | null = null; const koniecAkcji = (czym: string) => { if (!pos) return; if (kadry) A.slad.push(`${od.t.toFixed(1)} ■ ${pos.sd ? "G" : "D"} ${(od.t - pos.t).toFixed(1)} s, najdalej ${pos.mx.toFixed(0)} — ${czym}`); A.ile++; A.czas += od.t - pos.t; if (pos.mx > 17.5) { A.tercja++; const q = `${czym.replace(/strata.*/, "strata")} ← ${od.g.kopnal?.sd === pos.sd && od.t - od.g.tKop < 4 ? od.g.plan?.typ ?? "główka" : "prowadzenie"}`; A.tercjaKonce[q] = (A.tercjaKonce[q] ?? 0) + 1; } if (pos.pole) A.pole++; A.konce[czym] = (A.konce[czym] ?? 0) + 1; pos = null; };
  let n = 0, przed: ReturnType<typeof przedMinuta> | null = null; let wGrze = 0;
  while (!m.koniec && n < 60 * 60 * minuty * 8) {
    if (od.gotowa) { przed ??= przedMinuta(m); krokMinuty(s, m); if (kluczMinuty(m) !== przed.klucz) { od.minuta(wejscieMinuty(s, m, przed, znaniTu())); przed = null; } }
    const nz = od.zdarzenia.length; if (kadry) od.g.podglad ??= []; od.krok(1 / 60); n++; const g = od.g; if (kadry && g.podglad!.length) { A.slad.push(...g.podglad!); g.podglad = []; }
    for (let i = nz; i < od.zdarzenia.length; i++) { const e = od.zdarzenia[i]; if (kadry) { const q = e.kto ? g.po.get(e.kto) : undefined; A.slad.push(`${od.t.toFixed(1)}   ${e.sd === undefined ? " " : e.sd ? "G" : "D"} ${e.typ}${e.typ === "podanie" && g.plan ? `/${g.plan.typ}` : ""} ${q?.slot ?? ""} ax ${((e.x ?? 0) * (e.sd ? -1 : 1)).toFixed(0)} z ${(e.z ?? 0).toFixed(0)}${e.dl ? ` dł ${e.dl.toFixed(0)}` : ""}${e.kmh ? ` ${e.kmh.toFixed(0)} km/h` : ""}${q ? ` pr ${g.presja(q).toFixed(2)}` : ""}${g.adresat && e.typ === "podanie" ? ` → ${g.adresat.slot} ax ${(g.adresat.c.p[0] * g.dr[g.adresat.sd].kier).toFixed(0)}` : ""}`); } if (e.typ === "strzal") { A.strzaly.push([Math.hypot(52.5 - (e.x ?? 0) * (e.sd ? -1 : 1), e.z ?? 0), g.strzal?.glowa ? 1 : 0, "obok", g.presja(g.po.get(e.kto!)!)]); koniecAkcji("strzał"); } if (A.strzaly.length && /^(gol|obrona|mur|slupek)$/.test(e.typ) && od.t - g.tKop < 3) A.strzaly[A.strzaly.length - 1][2] = e.typ; else if (e.typ === "aut" || e.typ === "faul" || e.typ === "spalony") koniecAkcji(e.typ); else if (e.typ === "obok" && pos) koniecAkcji("za linię"); }
    if (g.faza === "gol" && g.tFazy < 0.05 && A.strzaly.length && od.t - g.tKop < 4) A.strzaly[A.strzaly.length - 1][2] = "gol";
    if (g.faza === "gra" && g.wl) { const x = g.b.p[0] * g.dr[g.wl.sd].kier; if (pos && pos.sd !== g.wl.sd) koniecAkcji(`strata ${pos.mx > 17.5 ? "w tercji ataku" : pos.mx > -10 ? "w środku" : "u siebie"}`); pos ??= { sd: g.wl.sd, t: od.t, mx: x, pole: false }; pos.mx = Math.max(pos.mx, x); if (x > 36 && Math.abs(g.b.p[2]) < 20) pos.pole = true; }
    if (kadry && n % 30 === 0 && od.t > 40 && A.kadry.length < kadry && g.faza === "gra" && g.posiada !== null && g.b.p[0] * g.dr[g.posiada].kier > 27) A.kadry.push({ t: od.t, b: [...g.b.p], opis: `${g.wl ? (g.wl.sd ? "G" : "D") : "wolna"} ${Math.floor(g.zegar / 60)}'`, z: g.zaw.filter((z) => !z.poza).map((z) => [z.c.p[0], z.c.p[1], z.sd, z === g.wl ? 1 : z.br ? 2 : 0]) }); if (od.g.faza === "gra") wGrze++;
    if (n % 600 === 0) for (const c of od.ciala.values()) if (!Number.isFinite(c.p[0] + c.p[1] + c.v[0])) { bledy.push(`NaN ${c.id}`); break; }
    if (bledy.length) break;
  }
  if (!m.koniec) bledy.push(`mecz nie skończony (min ${m.min}, połowa ${m.polowa}, faza ${od.g.faza})`);
  if (od.g.dr[0].gole !== m.gd || od.g.dr[1].gole !== m.gg) bledy.push(`wynik boiska ${od.g.dr[0].gole}:${od.g.dr[1].gole} ≠ mecz ${m.gd}:${m.gg}`);
  if (m.gole.length !== m.gd + m.gg) bledy.push("lista goli ≠ wynik"); const na = new Set([...m.dom.naBoisku, ...m.gosc.naBoisku]); for (const id of od.ciala.keys()) if (!na.has(id)) { bledy.push("na boisku ktoś spoza składu"); break; }
  const S = m.staty, st = od.g.dr.map((D) => D.st), c = [...od.ciala.values()].filter((x) => !x.bramkarz); for (const [id, k] of Object.entries(kond)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k;
  return { gole: [m.gd, m.gg], strz: S.strz[0] + S.strz[1], celne: S.celne[0] + S.celne[1], rozne: S.rozne[0] + S.rozne[1], faule: S.faule[0] + S.faule[1], spalone: S.spalone[0] + S.spalone[1], zolte: m.kartki.filter((k) => k.typ === "zolta").length, czerwone: m.kartki.filter((k) => k.typ === "czerwona").length, pod: st[0].pod + st[1].pod, podC: st[0].podC + st[1].podC, pos: S.posD / Math.max(1, S.posN), xg: S.xg[0] + S.xg[1], zmiany: m.dom.zmiany + m.gosc.zmiany, min: m.min, krokow: n, ms: Date.now() - t0, bledy, dystans: c.reduce((q, x) => q + x.dystans, 0) / c.length, sprinty: c.reduce((q, x) => q + x.sprinty, 0) / c.length, vMax: Math.max(...c.map((x) => x.vSzczyt)), wGrze: wGrze / n, akcje: A, rodzaje: od.g.rodzaje };
}

/** Strzelnica: strzelec kontra bramkarz z różnych miejsc (bez obrońców) i rzuty karne — do kalibracji bramkarza względem prawdziwych szans. Wzór: strzały bez presji i bez obrońców na linii (przybliżenie z modeli xG). */
export function strzelnica(n = 240, sladS = ""): Record<string, Record<string, number | string>> {
  const s = (swiat ??= nowaGra("Test silnika")), l = s.ligi[0].kluby, WZOR: Record<string, number> = { "6 m": 72, "9 m": 54, "9 m kąt 40°": 40, "12 m": 38, "12 m kąt 45°": 22, "16 m": 20, "20 m": 11, "25 m": 6, "30 m": 3, karny: 77 }, wy: Record<string, Record<string, number | string>> = {};
  const m: MeczLive = rozpocznijMeczNaZywo(s, l[0], l[1], { ziarno: 11 } as never), od = odgrywaczMeczu(s, m, { sedziowie: false }) as unknown as OdgrywaczGra, g = od.g, str = g.zaw.filter((z) => z.sd === 0 && !z.br && z.linia >= 2), br = g.zaw.find((z) => z.sd === 1 && z.br)!;
  for (const [nazwa, wzor] of Object.entries(WZOR)) { if (sladS && nazwa !== sladS) continue;
    const kar = nazwa === "karny", d = Number(nazwa.match(/\d+/)?.[0] ?? 11), kat = (Number(nazwa.match(/kąt (\d+)/)?.[1] ?? 0) * Math.PI) / 180, K = { gol: 0, obrona: 0, obok: 0, slupek: 0 }; let v = 0;
    for (let i = 0; i < n; i++) {
      const z = str[i % str.length], x = 52.5 - d * Math.cos(kat), y = d * Math.sin(kat) * (i % 2 ? 1 : -1); for (const q of g.zaw) { q.poza = q !== z && q !== br; q.a = null; q.stun = 0; q.cd = 0; q.proba = -1; q.bieg = null; } g.wzn = null; g.nast = null; g.strzal = null; g.trzyma = null; g.adresat = null; g.zd.length = 0; g.dr[0].kier = 1; g.dr[1].kier = -1;
      if (kar) { g.przerwa("karny", 0, 41.5, 0, 0); g.nast!.kto = z; } else { g.faza = "gra"; g.wl = z; g.posiada = 0; g.b = nowaPilka(x, y); const u = Math.hypot(52.5 - x, y), h: [number, number] = [(52.5 - x) / u, -y / u]; z.c.p = [x - h[0] * 0.5, y - h[1] * 0.5]; z.c.h = [...h]; z.c.v = [h[0] * 3, h[1] * 3]; const wyj = wyjscie(d); br.c.p = [52.5 - h[0] * wyj, Math.max(-3.3, Math.min(3.3, (y / u) * wyj))]; br.c.v = [0, 0]; br.c.h = [-h[0], -h[1]]; g.policzTor(); g.kopnij(z, planStrzalu(g, z, d, 0.4)); }
      let r: keyof typeof K = "obok", op = ""; for (let t = 0; t < 600; t++) { const w = (52.5 - g.b.p[0]) > (52.5 - br.c.p[0]); g.krok(1 / 60); if (sladS) { if (br.a?.r === "parada" && !op) op = `rzut t=${(g.t - g.tKop).toFixed(2)} s=${br.a.s} v=${br.a.v.toFixed(1)} y=${br.a.y.toFixed(1)} od z ${br.c.p[1].toFixed(2)}`; if (w && 52.5 - g.b.p[0] <= 52.5 - br.c.p[0]) op += (`#${i}: piłka mija linię bramkarza t=${(g.t - g.tKop).toFixed(2)} z=${g.b.p[2].toFixed(2)} y=${g.b.p[1].toFixed(2)} | bramkarz z=${br.c.p[1].toFixed(2)} ${op ? "" : "| bez rzutu"}`); } const e = g.zd.find((q) => q.r === "gol" || q.r === "obrona"), st = g.zd.find((q) => q.r === "strzal"); if (st && "v" in st) v += st.v / n; const sl = g.zd.some((q) => q.r === "slupek"); if (sl) r = "slupek"; if (e) { r = e.r as "gol"; break; } g.zd.length = 0; if ((g.faza as string) !== "gra" && !(kar && (g.faza as string) !== "gol" && !g.strzal && t < 500)) break; if (g.trzyma) { r = "obrona"; break; } } K[r]++; if (sladS && r === "gol") console.log(op);
    }
    const p = (q: number) => Math.round((100 * q) / n); wy[nazwa] = { "gole %": p(K.gol), "wzór %": wzor, "obrony %": p(K.obrona), "obok %": p(K.obok), "słupek %": p(K.slupek), "km/h": Math.round(v) };
  }
  return wy;
}

/** Rzuty rożne pod rząd: kto pierwszy przy piłce, ile strzałów i goli (wzór z prawdziwych meczów: atak pierwszy ok. 35–40%, strzał ok. 25–30%, gol ok. 3–4%). */
export function rozne(n = 150): Record<string, number | string> {
  const s = (swiat ??= nowaGra("Test silnika")), l = s.ligi[0].kluby, K = { atak: 0, obrona: 0, bramkarz: 0, nikt: 0, strzal: 0, gol: 0 }; let od!: OdgrywaczGra, wys = 0, nw = 0;
  for (let i = 0; i < n; i++) {
    if (i % 25 === 0) { const m: MeczLive = rozpocznijMeczNaZywo(s, l[(i / 25) % 18], l[(i / 25 + 5) % 18], { ziarno: 50 + i } as never); od = odgrywaczMeczu(s, m, { sedziowie: false }) as unknown as OdgrywaczGra; }
    const g = od.g, sd = (i % 2) as 0 | 1; g.zd.length = 0; g.przerwa("rozny", sd, (sd ? -1 : 1) * 52.25, i % 4 < 2 ? 33.75 : -33.75, 0.1); let kto = "nikt", st = false, gol = false, kop = -1;
    for (let t = 0; t < 900; t++) { g.krok(1 / 60); for (const e of g.zd) { if (e.r === "kop" && kop < 0) { kop = g.t; continue; } if (kop < 0) continue; if (kto === "nikt" && "kto" in e && e.kto && /przyjecie|strzal|kop|chwyt|obrona|blok|odbior/.test(e.r)) { kto = e.kto.br ? "bramkarz" : e.kto.sd === sd ? "atak" : "obrona"; if (e.r === "strzal" || e.r === "kop") { wys += g.b.p[1]; nw++; } } if (e.r === "strzal" && e.kto.sd === sd) st = true; if (e.r === "gol" && e.sd === sd) gol = true; } g.zd.length = 0; if ((g.faza as string) === "gol" || (kop > 0 && (g.t - kop > 5 || (g.faza as string) !== "gra"))) break; }
    K[kto as "atak"]++; if (st) K.strzal++; if (gol) K.gol++;
  }
  const p = (q: number) => Math.round((100 * q) / n); return { "pierwszy atak %": p(K.atak), "obrona %": p(K.obrona), "bramkarz %": p(K.bramkarz), "nikt %": p(K.nikt), "strzał %": p(K.strzal), "gol %": p(K.gol), "wysokość kontaktu": Math.round((10 * wys) / Math.max(1, nw)) / 10 };
}
