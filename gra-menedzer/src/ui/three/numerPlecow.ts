// 2.2.0 UBIÓR: nazwisko i numer na plecach — JEDEN rysunek dla projektu kompletu, meczu, szatni i podglądów, w metrach na koszulce.
// ŹRÓDŁA: Podręcznik marketingowy PZPN 1.–3. Ligi, art. 6 ust. 10 (numer na plecach 25–35 cm), ust. 13–16 (nazwisko nad numerem, litery 5,5–7,5 cm, kolor numeru, odstęp
// 3–5 cm) i ust. 12 (numer kontrastowy) — zapis w engine/kompletMeczowy/nadruki.ts; UEFA Equipment Regulations (cytat w FAW Kit Regulations, handbook.faw.cymru): na koszulce
// w pasy, obręcze i szachownicę strefa numeru ma jednolite tło. MODEL: 25 cm (najmniejsza dopuszczalna — koszulka modelu ma 57 cm od karku do rąbka), litery 6 cm, zapas pola 1,8 cm.
import { tekstKrojem, fontKroju, ZWEZENIE_KROJU } from "./krojNapisu";
import type { KrojNapisu } from "../../engine/wygladDodatki";
export const PLECY = { /** środek nazwiska */ yNazwiska: 1.504, litery: 0.06, odstep: 0.032, numer: 0.25, szer: 0.27, /** 2.2.0 (NZ1): od szwu do szwu barków — całe nazwisko, nigdy ucięte */ szerNazwiska: 0.35, /** najniższe przepisowe litery przy długim nazwisku */ literyMin: 0.055, zapas: 0.018, promien: 0.012 } as const;
/** Środek numeru (m) — zawsze ten sam, także na koszulkach bez nazwisk. */
export const Y_NUMERU = PLECY.yNazwiska - PLECY.litery / 2 - PLECY.odstep - PLECY.numer / 2;
/** Wzory, na których numer dostaje jednolite pole (kontrast tła za cyframi się zmienia); ton w ton i przejście barw go nie potrzebują. */
export const wzorZPolem = (wzor: string | undefined): boolean => ["pasy", "poziome", "szarfa", "polowki", "szachownica", "prazki"].includes(wzor ?? "");
export interface NapisPlecow { nr?: string; nazwisko?: string; kolor: string; kroj?: KrojNapisu; /** jednolite pole pod numerem i nazwiskiem (kolor) */ pole?: string | null }
/** `X`, `Y` — metry na koszulce → piksele płótna, `m` — piksele na metr. */
export function rysujPlecy(g: CanvasRenderingContext2D, o: NapisPlecow, X: (x: number) => number, Y: (y: number) => number, m: number): void {
  // wysokość WIELKICH liter i cyfr mierzona z kroju — każdy krój ma tę samą, przepisową wysokość
  const linia = (t: string, y: number, wys: number, maxW: number) => { g.save(); g.font = fontKroju(o.kroj, 100); g.textAlign = "center"; g.textBaseline = "middle"; const q = g.measureText(/^\d+$/.test(t) ? "0" : "H"), a = q.actualBoundingBoxAscent, d = q.actualBoundingBoxDescent, ok = Number.isFinite(a) && Number.isFinite(d) && a + d > 20, cap = ok ? a + d : 72; g.restore(); const H = (wys * m * 100) / cap; return { t, H, y: Y(y) + (ok ? ((a - d) / 2) * (H / 100) : 0), maxW: maxW * m, w: 0 }; };
  const L = [...(o.nazwisko ? [linia(o.nazwisko.toLocaleUpperCase("pl-PL"), PLECY.yNazwiska, PLECY.litery, PLECY.szerNazwiska)] : []), ...(o.nr ? [linia(o.nr, Y_NUMERU, PLECY.numer, PLECY.szer)] : [])]; if (!L.length) return;
  if (o.nazwisko) { const l = L[0]; g.save(); g.font = fontKroju(o.kroj, l.H); const sz = g.measureText(l.t).width * ZWEZENIE_KROJU(o.kroj); g.restore(); if (sz > l.maxW * 1.15) { const n = linia(l.t, PLECY.yNazwiska, PLECY.literyMin, PLECY.szerNazwiska); l.H = n.H; l.y = n.y; } } // długie i dwuczłonowe: najpierw niższe litery (nadal przepisowe), potem zwężenie
  for (const l of L) { g.save(); g.font = fontKroju(o.kroj, l.H); l.w = Math.min(l.maxW, (g.measureText(l.t).width || l.maxW) * ZWEZENIE_KROJU(o.kroj)); g.restore(); }
  if (o.pole) { const z = PLECY.zapas, gora = o.nazwisko ? PLECY.yNazwiska + PLECY.litery / 2 + z : Y_NUMERU + PLECY.numer / 2 + z, dol = o.nr ? Y_NUMERU - PLECY.numer / 2 - z : PLECY.yNazwiska - PLECY.litery / 2 - z, w = Math.max(...L.map((l) => l.w)) / 2 + z * m, x0 = X(0) - w, x1 = X(0) + w, y0 = Y(gora), y1 = Y(dol), r = PLECY.promien * m;
    g.save(); g.fillStyle = o.pole; g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x1 - r, y0); g.quadraticCurveTo(x1, y0, x1, y0 + r); g.lineTo(x1, y1 - r); g.quadraticCurveTo(x1, y1, x1 - r, y1); g.lineTo(x0 + r, y1); g.quadraticCurveTo(x0, y1, x0, y1 - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath(); g.fill(); g.restore(); }
  for (const l of L) tekstKrojem(g, l.t, X(0), l.y, l.H, o.kroj, o.kolor, { maxW: l.maxW });
}
