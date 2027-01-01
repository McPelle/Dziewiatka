// Okazje do oprawy — z żywego stanu gry: derby i kosy, zgody, jubileusz (rok założenia), awans i mistrzostwo
// z poprzedniego sezonu, pożegnanie legendy (ostatni mecz u siebie weterana z dorobkiem w klubie), start i koniec
// sezonu, wielki mecz (rywal z wyższej półki, puchar), pamięć zmarłego kibica, zwykła prezentacja grup.
import { rokZalozenia } from "../../data/zalozenie";
import { dorobekWKlubie, muzeumOdczyt } from "../muzeum";
import type { Klub, StanGry } from "../types";
import { strefyTabeli } from "../sezon";
import { hasz } from "./los";
import type { Okazja } from "./typy";
import { zKlubem, imieINazwisko } from "../odmiana";

/** Numer meczu domowego klubu w sezonie i czy to pierwszy/ostatni mecz u siebie. */
export function meczeDomowe(s: StanGry, k: Klub, kolejka: number): { pierwszy: boolean; ostatni: boolean; nr: number; ile: number } {
  const t = s.ligi[k.poziom - 1]?.terminarz ?? [];
  const dom = t.map((kol, i) => (kol.some(([a]) => a === k.id) ? i : -1)).filter((i) => i >= 0);
  if (!dom.length) return { pierwszy: kolejka === 0, ostatni: false, nr: 0, ile: 0 };
  const nr = dom.filter((i) => i < kolejka).length;
  return { pierwszy: kolejka <= dom[0], ostatni: kolejka >= dom[dom.length - 1], nr, ile: dom.length };
}

const _pkt = new WeakMap<object, { n: number; m: Map<string, [number, number]> }>();
/** PK38: mecz o coś w tabeli — od dwóch piątych sezonu, gdy obie drużyny są obok siebie na szczycie albo na dole i dzieli je najwyżej 6 punktów (próg: MODEL). */
export function stawkaTabeli(s: StanGry, k: Klub, rywal: Klub): string | null {
  const l = s.ligi[k.poziom - 1]; if (!l || k.poziom !== rywal.poziom || !l.wyniki?.length || !l.terminarz?.length || l.wyniki.length < l.terminarz.length * 0.4) return null;
  let c = _pkt.get(l); if (!c || c.n !== l.wyniki.length) { const m = new Map<string, [number, number]>(l.kluby.map((id) => [id, [0, 0]])); for (const kol of l.wyniki) for (const w of kol) { if (w.anulowany) continue; const d = m.get(w.dom), g = m.get(w.gosc); if (!d || !g) continue; const r = Math.sign(w.gd - w.gg); d[0] += r > 0 ? 3 : r ? 0 : 1; g[0] += r < 0 ? 3 : r ? 0 : 1; d[1] += w.gd - w.gg; g[1] += w.gg - w.gd; } c = { n: l.wyniki.length, m }; _pkt.set(l, c); }
  const a = c.m.get(k.id), b = c.m.get(rywal.id); if (!a || !b || Math.abs(a[0] - b[0]) > 6) return null;
  const msc = (x: [number, number]) => { let n = 1; for (const y of c!.m.values()) if (y[0] > x[0] || (y[0] === x[0] && y[1] > x[1])) n++; return n; }, pa = msc(a), pb = msc(b), ile = l.kluby.length;
  if (pa <= 4 && pb <= 4) return k.poziom === 1 ? `mecz na szczycie tabeli ${zKlubem(rywal.nazwa)}` : `mecz o awans ${zKlubem(rywal.nazwa)}`;
  return ile >= 10 && pa > ile - 5 && pb > ile - 5 ? `mecz o utrzymanie ${zKlubem(rywal.nazwa)}` : null; }

/** Czy porażka w tym meczu przesądza spadek klubu (EM1: łzy na trybunach): mniej punktów, niż da się odrobić do ostatniego bezpiecznego miejsca. Liczone z tabeli, nic nie zapisuje. */
export function spadekPoPorazce(s: StanGry, klubId: string): boolean {
  const k = s.kluby[klubId], l = k && s.ligi[k.poziom - 1]; if (!l || !l.terminarz?.length || !l.kluby.includes(klubId)) return false; const zost = l.terminarz.length - (l.wyniki?.length ?? 0) - 1, n = l.kluby.length; if (zost < 0 || zost > 6) return false;
  const ile = strefyTabeli(s, k.poziom, n).spadek; if (!ile || ile >= n) return false; const pkt = new Map(l.kluby.map((id) => [id, 0])); for (const kol of l.wyniki) for (const w of kol) { if (w.anulowany) continue; const r = Math.sign(w.gd - w.gg); pkt.set(w.dom, (pkt.get(w.dom) ?? 0) + (r > 0 ? 3 : r ? 0 : 1)); pkt.set(w.gosc, (pkt.get(w.gosc) ?? 0) + (r < 0 ? 3 : r ? 0 : 1)); }
  const moje = pkt.get(klubId) ?? 0, inne = [...pkt].filter(([id]) => id !== klubId).map(([, p]) => p).sort((a, b) => b - a); return moje + 3 * zost < inne[n - ile - 1]; }

export interface OpcjeOkazji { derby?: string | null; zgoda?: string | null; puchar?: boolean; /** mecz finałowy pucharu */ final?: boolean; wyjazd?: boolean; kolejka?: number; legenda?: Okazja["legenda"] }

/** Legenda kończąca karierę: z muzeum klubu (gracz) albo weteran 34+ z dorobkiem 150+ meczów w klubie (każdy klub). */
function legendaNaPozegnanie(s: StanGry, k: Klub): Okazja["legenda"] | undefined {
  const muz = muzeumOdczyt(s, k.id);
  const kand: NonNullable<Okazja["legenda"]>[] = [];
  for (const id of k.zawodnicy ?? []) {
    const z = s.zawodnicy[id]; if (!z || z.wiek < 34) continue;
    const l = muz?.legendy[id];
    const dor = l ? { mecze: l.mecze, od: l.od } : dorobekWKlubie(z, k.nazwa);
    if ((dor.mecze ?? 0) < 120) continue;
    kand.push({ imie: z.imie, nazwisko: z.nazwisko, numer: z.numer, mecze: dor.mecze, sezony: dor.od != null ? s.sezon - dor.od + 1 : undefined, kapitan: l?.kapitan, osoba: { dna: z.dna, realna: !!z.realny, wiek: z.wiek, kraj: z.kraj } });
  }
  return kand.sort((a, b) => (b.mecze ?? 0) - (a.mecze ?? 0))[0];
}

/** Wszystkie okazje meczu dla danego klubu (posortowane wagą). Zawsze co najmniej „prezentacja”. */
export function okazjeMeczu(s: StanGry, k: Klub, rywal: Klub, o: OpcjeOkazji = {}): Okazja[] {
  const out: Okazja[] = [];
  const kol = o.kolejka ?? s.kolejka;
  if (o.derby) out.push({ typ: "derby", opis: o.wyjazd ? `${o.derby} (wyjazd)` : o.derby, waga: 1, rywal: rywal.nazwa });
  if (o.zgoda) out.push({ typ: "zgoda", opis: o.zgoda, waga: 0.85, rywal: rywal.nazwa });
  const dm = meczeDomowe(s, k, kol);
  // jubileusz: okrągła rocznica założenia — pierwsze mecze u siebie w sezonie (co 5 lat; 25/50/75/100 — cały sezon szansa)
  const rz = rokZalozenia(k.nazwa);
  if (rz && !o.wyjazd) {
    const wiek = s.sezon - rz;
    const okragla = wiek > 0 && wiek % 5 === 0, wielka = wiek > 0 && wiek % 25 === 0;
    if (okragla && (dm.nr < 2 || (wielka && hasz(`jub:${k.id}:${s.sezon}:${kol}`) % 5 === 0))) out.push({ typ: "jubileusz", opis: `${wiek}-lecie klubu (od ${rz})`, waga: wielka ? 0.95 : 0.7, lat: wiek });
  }
  // awans / mistrzostwo z poprzedniego sezonu (historia klubu gracza) — pierwszy mecz u siebie
  if (k.id === s.mojKlub && !o.wyjazd && dm.nr === 0) {
    const h = (s.historia ?? []).filter((x) => x.sezon === s.sezon - 1).slice(-1)[0];
    if (h?.wynik === "awans") out.push({ typ: "awans", opis: `świętowanie awansu (${h.liga})`, waga: 0.9, liga: h.liga });
    if (h?.wynik === "mistrz") out.push({ typ: "mistrzostwo", opis: `mistrzostwo ${h.liga}`, waga: 0.95, liga: h.liga });
  }
  if (!o.wyjazd && dm.ostatni) {
    const leg = o.legenda ?? legendaNaPozegnanie(s, k);
    if (leg) out.push({ typ: "pozegnanie_legendy", opis: `pożegnanie legendy — ${imieINazwisko(leg)}`, waga: 0.98, legenda: leg });
    out.push({ typ: "koniec_sezonu", opis: "ostatni mecz sezonu u siebie", waga: 0.5 });
  } else if (o.legenda && !o.wyjazd) out.push({ typ: "pozegnanie_legendy", opis: `pożegnanie legendy — ${imieINazwisko(o.legenda)}`, waga: 0.98, legenda: o.legenda });
  if (dm.pierwszy || kol === 0) out.push({ typ: "start_sezonu", opis: "pierwszy mecz sezonu", waga: 0.55 });
  if (o.puchar) out.push({ typ: "puchar", opis: `${o.final ? "finał pucharu" : "mecz pucharowy"} ${zKlubem(rywal.nazwa)}`, waga: o.final ? 1.1 : rywal.poziom < k.poziom ? 0.85 : 0.45, rywal: rywal.nazwa });
  else if (rywal.poziom < k.poziom || ((rywal.renoma ?? 0) > 0.75 && (rywal.renoma ?? 0) > (k.renoma ?? 0) + 0.15)) out.push({ typ: "wielki_mecz", opis: `wielki mecz ${zKlubem(rywal.nazwa)}`, waga: 0.6, rywal: rywal.nazwa });
  else { const st = stawkaTabeli(s, k, rywal); if (st) out.push({ typ: "wielki_mecz", opis: st, waga: 0.65, rywal: rywal.nazwa }); }
  if (hasz(`pam:${k.id}:${s.sezon}:${kol}`) % 40 === 0) out.push({ typ: "pamiec", opis: "pamięć zmarłego kibica", waga: 0.8 });
  out.push({ typ: "prezentacja", opis: "mecz ligowy — prezentacja barw", waga: 0.1 });
  return out.sort((a, b) => b.waga - a.waga);
}
