// Laboratorium dystansu: 90 minut przebiegu piłki z sekwencji silnika (meczNaZywo, oś 0–100) → ruch zespołu sędziowskiego wg
// decyzjeSedziow → dystans całkowity i w wysokiej intensywności (> 19,8 km/h). Porównanie z badaniami: sędzia 9–12 km
// (przegląd systematyczny PLoS One 2025, PMC11759383), asystent ok. 5–7 km (elita kobiet ~5 km: PMC12244414; wartości dla
// mężczyzn ~6,5–6,8 km — doniesienia wtórne, niepotwierdzone w źródle pierwotnym → luka w README).
// UPROSZCZENIA LABORATORIUM (MODEL): czas gry z piłką w grze = `efektywny` (reszta minuty: przerwa z piłką w miejscu ostatniego
// punktu), punkty sekwencji równo rozłożone w czasie gry, linia obrony = piłka − 12 m (10–45 m od własnej bramki).
import { decyzjeSedziow } from "./decyzje";
import type { MigawkaSedziow, SedziaMigawki, V2, ZespolSedziow3D } from "./typy";

export interface PunktLab { x: number; y: number; zdarzenie?: string }
export interface WynikLab { km: Record<string, number>; hir: Record<string, number>; srOdlPilki: number; wPasmie: number }

const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export function symulujDystans(minuty: PunktLab[][], zespol: ZespolSedziow3D, o: { dl?: number; sz?: number; efektywny?: number; dt?: number; ziarno?: string } = {}): WynikLab {
  const dl = o.dl ?? 105, sz = o.sz ?? 68, ef = o.efektywny ?? 0.6, dt = o.dt ?? 0.2;
  const X = (x: number) => (x / 100 - 0.5) * dl, Z = (y: number) => (y / 100 - 0.5) * sz;
  const sed: SedziaMigawki[] = [{ id: "S", p: [0, 8], kondycja: 1 }, { id: "A1", p: [10, sz / 2 + 1], kondycja: 1 }, { id: "A2", p: [-10, -sz / 2 - 1], kondycja: 1 }];
  if (zespol.techniczny) sed.push({ id: "T", p: [0, zespol.stronaLawek * (sz / 2 + 3)], kondycja: 1 });
  const km: Record<string, number> = {}, hir: Record<string, number> = {};
  let sOdl = 0, n = 0, pasmo = 0, t = 0;
  let ost: PunktLab | undefined;
  for (const sek0 of minuty) {
    if (!sek0.length) { t += 60; continue; }
    // piłka ciągła między minutami (w rdzeniu 3D nie teleportuje się): minuta zaczyna się w ostatnim punkcie poprzedniej
    const sek = ost ? [ost, ...sek0] : sek0; ost = sek0[sek0.length - 1];
    const tGry = 60 * ef, krok = tGry / Math.max(1, sek.length - 1);
    for (let tm = 0; tm < 60; tm += dt, t += dt) {
      const i = Math.min(sek.length - 1, Math.floor(tm / krok)), f = tm >= tGry ? 0 : (tm - i * krok) / krok;
      const a = sek[i], b = sek[Math.min(sek.length - 1, i + 1)];
      const bx = X(a.x + (b.x - a.x) * f), bz = Z(a.y + (b.y - a.y) * f);
      const kier: 1 | -1 = sek[sek.length - 1].x >= sek[0].x ? 1 : -1; // drużyna, która w tej minucie atakuje (MODEL laboratorium)
      const obr = (h: 1 | -1) => { const dB = dl / 2 - h * bx; const dLin = kl(dB - 12, 10, 45); return [{ id: `gk${h}`, p: [h * (dl / 2 - 3), 0] as V2, bramkarz: true }, { id: `o${h}`, p: [h * (dl / 2 - dLin), bz * 0.5] as V2, bramkarz: false }]; };
      const m: MigawkaSedziow = { t, ziarno: o.ziarno ?? "lab", boisko: { dl, sz }, pilka: { p: [bx, 0, bz] }, posiada: kier > 0 ? 0 : 1,
        druzyny: [{ sd: 0, kier: 1, zawodnicy: obr(-1) }, { sd: 1, kier: -1, zawodnicy: obr(1) }], zdarzenia: [], sedziowie: sed };
      const dec = decyzjeSedziow(m, zespol);
      for (const q of dec.intencje) {
        const s = sed.find((x) => x.id === q.id)!; const dx = q.ruch.cel[0] - s.p[0], dz = q.ruch.cel[1] - s.p[1], L = Math.hypot(dx, dz);
        const d = Math.min(L, q.ruch.v * dt); if (L > 1e-6) s.p = [s.p[0] + dx / L * d, s.p[1] + dz / L * d];
        km[q.id] = (km[q.id] ?? 0) + d / 1000;
        if (q.ruch.v > 5.5) hir[q.id] = (hir[q.id] ?? 0) + d / 1000;
        // MODEL zmęczenia: ubywa przy biegu > 19,8 km/h, wraca w marszu
        s.kondycja = kl((s.kondycja ?? 1) - (q.ruch.v > 5.5 ? 0.0006 : q.ruch.v < 2 ? -0.0004 : 0.00005) * dt * 5, 0, 1);
        if (q.id === "S" && tm < tGry) { const od = Math.hypot(s.p[0] - bx, s.p[1] - bz); sOdl += od; n++; if (od >= 5 && od <= 30) pasmo++; }
      }
    }
  }
  return { km, hir, srOdlPilki: n ? sOdl / n : 0, wPasmie: n ? pasmo / n : 0 };
}
