// P6 (punkt 58): układ warstw płótna oprawy przed rysowaniem — MOTYW NIGDY NIE ZASŁANIA HASŁA.
// Zgłoszenie: na oprawie Widzewa koło motywu zakrywało napis. Przyczyna: generator (engine/generatorKibicow/oprawa.ts) stawia
// motyw (koło, herb, liczbę) i hasło niezależnie — napis zmniejsza się tylko do 90% szerokości płótna, więc w układach „lewo”
// i „dwa” (motyw z boku) wchodził pod koło, a w „dwupoziomowej” kartoniada (dolne 38%) przykrywała napis.
// Tu (warstwa UI, dane oprawy bez zmian — parytet trybów nienaruszony): każde hasło dostaje wolny pas poziomy między motywami,
// który przecina jego wiersz; gdy wolnego pasa jest za mało — motyw maleje; hasło nie schodzi w pas kartoniady; kolejność
// rysowania: tło → kartony/folie/flagi/szaliki → motywy → hasła (napis zawsze na wierzchu). Czysty TS — tester P6 liczy kolizje.
import type { WarstwaOprawy } from "../../../engine/generatorKibicow/typy";

type Napis = Extract<WarstwaOprawy, { typ: "napis" }>;
type Liczba = Extract<WarstwaOprawy, { typ: "liczba" }>;
type Motyw = Extract<WarstwaOprawy, { typ: "motyw" }> | Extract<WarstwaOprawy, { typ: "herb" }>;
/** Napis po ułożeniu: środek (x, y w ułamkach płótna) i największa dozwolona szerokość (ułamek szerokości płótna). */
export type NapisUlozony = (Napis | Liczba) & { maxSzer: number };
export type WarstwaUlozona = Exclude<WarstwaOprawy, Napis | Liczba> | NapisUlozony;

const KOLEJNOSC: Record<WarstwaOprawy["typ"], number> = { tlo: 0, kartony: 1, folie: 2, flagi: 2, szaliki: 2, motyw: 3, herb: 3, liczba: 4, napis: 5 };
const MARGINES = 0.02; // odstęp napisu od koła motywu (ułamek szerokości)

/** Okrąg motywu w ułamkach SZEROKOŚCI (x) i WYSOKOŚCI (y). `prop` = W/H płótna. */
function kolo(m: Motyw, prop: number) { const rH = m.rozmiar / 2; return { x: m.x, y: m.y, rW: rH / prop, rH }; }

/** Ułożenie warstw (patrz nagłówek). `prop` — proporcja płótna W/H (np. 1024 / 140). */
export function ulozWarstwyOprawy(warstwy: readonly WarstwaOprawy[], prop: number): WarstwaUlozona[] {
  const out: WarstwaUlozona[] = warstwy.map((w) => (w.typ === "napis" || w.typ === "liczba" ? { ...w, maxSzer: 0.9 } : { ...w }));
  const maTlo = warstwy.some((w) => w.typ === "tlo"), kartony = warstwy.some((w) => w.typ === "kartony");
  const motywy = out.filter((w): w is Motyw => w.typ === "motyw" || w.typ === "herb");
  for (const n of out) {
    if (n.typ !== "napis") continue;
    // dwupoziomowa: hasło nad kartoniadą (kartony od 62% wysokości)
    if (kartony && maTlo) { const pol = n.wys * 0.75; if (n.y + pol > 0.6) n.y = Math.max(pol + 0.02, 0.6 - pol); }
    const g = n.y - n.wys * 0.75, d = n.y + n.wys * 0.75; // pas wiersza (z zapasem na wysokie litery)
    // przedziały zajęte przez motywy przecinające wiersz napisu
    const zajete: [number, number][] = [];
    for (const m of motywy) {
      const k = kolo(m, prop); if (k.y + k.rH < g || k.y - k.rH > d) continue;
      zajete.push([k.x - k.rW - MARGINES, k.x + k.rW + MARGINES]);
    }
    if (!zajete.length) continue;
    // najszerszy wolny przedział w [0,05; 0,95]
    zajete.sort((a, b) => a[0] - b[0]);
    let best: [number, number] = [0, 0], x0 = 0.05;
    for (const [a, b] of zajete) { if (a - x0 > best[1] - best[0]) best = [x0, a]; x0 = Math.max(x0, b); }
    if (0.95 - x0 > best[1] - best[0]) best = [x0, 0.95];
    const szer = best[1] - best[0];
    if (szer >= 0.4) { n.x = (best[0] + best[1]) / 2; n.maxSzer = szer; continue; }
    // za mało miejsca: motywy w wierszu napisu maleją tak, by hasło miało ≥ 50% szerokości
    for (const m of motywy) {
      const k = kolo(m, prop); if (k.y + k.rH < g || k.y - k.rH > d) continue;
      const bok = m.x < 0.5 ? 0.25 : 0.75; // motyw z boku: mieści się w ćwiartce płótna
      const rWmax = Math.max(0.04, Math.min(bok, 1 - bok) - 0.03);
      if (k.rW > rWmax) m.rozmiar = rWmax * prop * 2;
      m.x = m.x < 0.5 ? Math.min(m.x, rWmax + 0.02) : Math.max(m.x, 1 - rWmax - 0.02);
    }
    const lewe = motywy.filter((m) => m.x < 0.5).map((m) => kolo(m, prop)), prawe = motywy.filter((m) => m.x >= 0.5).map((m) => kolo(m, prop));
    const a = Math.max(0.05, ...lewe.map((k) => k.x + k.rW + MARGINES)), b = Math.min(0.95, ...prawe.map((k) => k.x - k.rW - MARGINES));
    n.x = (a + b) / 2; n.maxSzer = Math.max(0.3, b - a);
  }
  return out.map((w, i) => ({ w, i })).sort((p, q) => KOLEJNOSC[p.w.typ] - KOLEJNOSC[q.w.typ] || p.i - q.i).map((p) => p.w);
}

/** Kolizje hasła z motywem po ułożeniu (tester): pary [napis, motyw], których prostokąt i koło się przecinają. */
export function kolizjeOprawy(w: readonly WarstwaUlozona[], prop: number, szerNapisu: (n: NapisUlozony) => number): number {
  let n = 0;
  for (const a of w) {
    if (a.typ !== "napis") continue;
    const sz = Math.min(a.maxSzer, szerNapisu(a)) / 2, g = a.y - a.wys * 0.5, d = a.y + a.wys * 0.5;
    for (const m of w) {
      if (m.typ !== "motyw" && m.typ !== "herb") continue;
      const k = kolo(m, prop);
      const px = Math.max(a.x - sz, Math.min(k.x, a.x + sz)), py = Math.max(g, Math.min(k.y, d));
      if (((px - k.x) / k.rW) ** 2 + ((py - k.y) / k.rH) ** 2 < 0.98) n++;
    }
  }
  return n;
}
