import type { MiejscaKibicow } from "./trybuny3d";

/** Limit renderowania zmniejsza gęstość całej zajętej części stadionu. */
export function rozlozWidownie(zrodla: MiejscaKibicow[], zajete: number, limit: number, DL: number, SZ: number, r: () => number) {
  const ile = Math.min(zajete, limit);
  // Rozmieszczenie jak na prawdziwym meczu: każde miejsce dostaje „atrakcyjność” — trybuna główna (S) pierwsza, potem
  // naprzeciwko (N), za bramkami (W/E) i narożniki na końcu; dolne rzędy i okolice linii środkowej przed górą i rogami;
  // młyn za bramką gospodarzy zawsze gęsty; sektor gości zbity w jednym rogu; ludzie przychodzą grupkami (plamy).
  // Zajmujemy `zajete` najlepszych miejsc — przy małej frekwencji pełny środek głównej i młyn, puste końce i góra.
  const PRIO: Record<string, number> = { S: 1, L: 1, N: 0.72, W: 0.42, E: 0.42, X: 0.18 };
  const szum = (x: number, y: number) => { const h = Math.sin(Math.floor(x / 3.2) * 12.9898 + Math.floor(y / 1.6) * 78.233) * 43758.5453; return (h - Math.floor(h)) - 0.5; };
  const kand: { zi: number; tier: 0 | 1; i: number; s: number }[] = [];
  zrodla.forEach((z, zi) => {
    const pr = PRIO[z.klucz] ?? 0.4;
    for (const tier of [0, 1] as const) { const arr = tier ? z.gorne : z.dolne; const n = arr.length / 3;
      for (let i = 0; i < n; i++) {
        const x = arr[i * 3], y = arr[i * 3 + 1], zz = arr[i * 3 + 2];
        let s = pr - tier * 0.28 - Math.min(1, y / 25) * 0.18 + szum(x + zi * 50, y + tier * 30) * 0.32 + r() * 0.06;
        if (z.klucz === "S" || z.klucz === "N" || z.klucz === "L") s -= (Math.abs(x) / (DL / 2)) * 0.3; // środek trybuny lepszy niż rogi
        else s -= (Math.abs(zz) / (SZ / 2)) * 0.15;
        if ((z.klucz === "W" || z.klucz === "E") && x < 0 && Math.abs(zz) < SZ * 0.3 && tier === 0) s += 1.1; // młyn gospodarzy
        if ((z.klucz === "W" || z.klucz === "E") && x > 0 && zz < -SZ * 0.12 && zz > -SZ * 0.42 && tier === 0) s += 0.55; // sektor gości
        kand.push({ zi, tier, i, s });
      } }
  });
  kand.sort((a, b) => b.s - a.s);
  const wybrane = zrodla.map(() => ({ dol: [] as number[], gor: [] as number[] }));
  // Pozycje w rankingu są rozłożone równomiernie. Bez limitu wybór jest identyczny.
  // Nie pobieramy kolejnych liczb z generatora wykorzystywanego przez stadion.
  const zakres = Math.min(zajete, kand.length);
  const ileRysowac = Math.min(ile, zakres);
  for (let i = 0; i < ileRysowac; i++) {
    const c = kand[Math.floor((i + 0.5) * zakres / ileRysowac)];
    (c.tier ? wybrane[c.zi].gor : wybrane[c.zi].dol).push(c.i);
  }
  return wybrane;
}
