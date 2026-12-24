// 2.1.19 P80: raport transferowy sezonu — dla każdego klubu (gracz i AI, obie kariery), z rejestru transferów:
// wydatki i wpływy, saldo, porównanie z ligą (średnia i miejsce salda), zwrot z inwestycji (sprzedaż zawodnika kupionego
// wcześniej: kwota sprzedaży vs kwota zakupu) i odsprzedaż wychowanków (zawodnik z akademii klubu sprzedany za kwotę).
import type { StanGry } from "./types";
import { wpisyTransferow, type WpisTransferu } from "./rejestrTransferow";

export interface PozycjaRoi { z: string; n: string; kupno: number; sprzedaz: number; roi: number }
export interface RaportTransferowy {
  klub: string; sezon: number; wydatki: number; wplywy: number; saldo: number; przyszli: number; odeszli: number;
  liga?: { srWydatki: number; srWplywy: number; srSaldo: number; miejsceSalda: number; kluby: number };
  roi: PozycjaRoi[]; wychowankowie: { z: string; n: string; kwota: number }[]; wychowankowieSuma: number;
}

const sumy = (w: WpisTransferu[], nazwa: string, sezon: number) => {
  let wyd = 0, wpl = 0, p = 0, o = 0;
  for (const x of w) { if (x.s !== sezon) continue; if (x.do === nazwa) { wyd += x.k ?? 0; p++; } if (x.od === nazwa) { wpl += x.k ?? 0; o++; } }
  return { wyd, wpl, p, o };
};

export function raportTransferowy(s: StanGry, klubId: string, sezon = s.sezon): RaportTransferowy | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const w = wpisyTransferow(s); const nazwa = k.nazwa;
  const m = sumy(w, nazwa, sezon);
  const r: RaportTransferowy = { klub: nazwa, sezon, wydatki: m.wyd, wplywy: m.wpl, saldo: m.wpl - m.wyd, przyszli: m.p, odeszli: m.o, roi: [], wychowankowie: [], wychowankowieSuma: 0 };
  const liga = s.ligi[k.poziom - 1];
  if (liga?.kluby.includes(klubId)) {
    const salda = liga.kluby.map((id) => { const n = s.kluby[id]?.nazwa ?? ""; const x = sumy(w, n, sezon); return { id, wyd: x.wyd, wpl: x.wpl, saldo: x.wpl - x.wyd }; });
    const n = salda.length || 1;
    const posort = [...salda].sort((a, b) => b.saldo - a.saldo);
    r.liga = { srWydatki: Math.round(salda.reduce((a, x) => a + x.wyd, 0) / n), srWplywy: Math.round(salda.reduce((a, x) => a + x.wpl, 0) / n), srSaldo: Math.round(salda.reduce((a, x) => a + x.saldo, 0) / n), miejsceSalda: posort.findIndex((x) => x.id === klubId) + 1, kluby: n };
  }
  for (const x of w) {
    if (x.s !== sezon || x.od !== nazwa || !(x.k && x.k > 0)) continue;
    const wczesniej = w.filter((y) => y.z === x.z && y.do === nazwa && y.s <= sezon && y !== x);
    const zakup = [...wczesniej].reverse().find((y) => (y.k ?? 0) > 0 && ["kupno", "klauzula", "transfer", "ekwiwalent", "odkup"].includes(y.t));
    const akad = wczesniej.some((y) => y.t === "akademia") || s.zawodnicy[x.z]?.wychowanek === nazwa;
    if (akad) { r.wychowankowie.push({ z: x.z, n: x.n, kwota: x.k }); r.wychowankowieSuma += x.k; }
    else if (zakup) r.roi.push({ z: x.z, n: x.n, kupno: zakup.k!, sprzedaz: x.k, roi: Math.round(((x.k - zakup.k!) / zakup.k!) * 100) });
  }
  return r;
}

/** Tekst raportu (wiadomość po sezonie, UI). */
export function opisRaportu(r: RaportTransferowy, zl: (n: number) => string): string {
  const cz = [`wydatki ${zl(r.wydatki)}, wpływy ${zl(r.wplywy)}, saldo ${r.saldo >= 0 ? "+" : "−"}${zl(Math.abs(r.saldo))}`];
  if (r.liga) cz.push(`w lidze ${r.liga.miejsceSalda}. saldo na ${r.liga.kluby} (średnia ${r.liga.srSaldo >= 0 ? "+" : "−"}${zl(Math.abs(r.liga.srSaldo))})`);
  if (r.roi.length) { const sk = r.roi.reduce((a, x) => a + x.kupno, 0), ss = r.roi.reduce((a, x) => a + x.sprzedaz, 0); cz.push(`zwrot z inwestycji ${ss >= sk ? "+" : "−"}${Math.abs(Math.round(((ss - sk) / Math.max(1, sk)) * 100))}% (${r.roi.length} odsprzedanych)`); }
  if (r.wychowankowie.length) cz.push(`wychowankowie sprzedani za ${zl(r.wychowankowieSuma)} (${r.wychowankowie.length})`);
  return cz.join(" · ");
}
