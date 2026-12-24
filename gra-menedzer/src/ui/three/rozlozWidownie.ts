import type { MiejscaKibicow } from "./trybuny3d";

/** Limit renderowania zmniejsza gęstość całej zajętej części stadionu. */
export function rozlozWidownie(zrodla: MiejscaKibicow[], zajete: number, limit: number, DL: number, SZ: number, r: () => number) {
  const ile = Math.min(zajete, limit);
  // Rozmieszczenie jak na prawdziwym meczu: każde miejsce dostaje „atrakcyjność” — trybuna główna (S) pierwsza, potem
  // naprzeciwko (N), za bramkami (W/E) i narożniki na końcu; dolne rzędy i okolice linii środkowej przed górą i rogami;
  // młyn za bramką gospodarzy zawsze gęsty; sektor gości zbity w jednym rogu; ludzie przychodzą grupkami (plamy).
  // Zajmujemy `zajete` najlepszych miejsc — przy małej frekwencji pełny środek głównej i młyn, puste końce i góra.
  const PRIO: Record<string, number> = { S: 1, L: 1, N: 0.8, W: 0.95, E: 0.95, X: 0.62 };
  const szum1 = (x: number, y: number, sx: number, sy: number, k: number) => { const h = Math.sin(Math.floor(x / sx) * 12.9898 + Math.floor(y / sy) * 78.233 + k) * 43758.5453; return (h - Math.floor(h)) - 0.5; };
  // sesja 7 (wzorzec Lech–Cracovia): grupki ludzi w dwóch skalach — plamy ok. 3,2 × 1,6 m (kilka osób) w większych skupiskach
  // ok. 9,6 × 4,8 m (sektor, rodzina, znajomi); sam drobny szum przy twardych karach góry i rogów dawał ostre cięcie: przy 80%
  // frekwencji górne narożniki Bułgarskiej puste w 100% (pas), a cała reszta pełna — teraz wolne miejsca rozłożone plamami
  const szum = (x: number, y: number) => szum1(x, y, 3.2, 1.6, 0) * 0.55 + szum1(x + 1.7, y + 0.9, 9.6, 4.8, 3.1) * 0.75;
  const kand: { zi: number; tier: 0 | 1; i: number; s: number }[] = [];
  zrodla.forEach((z, zi) => {
    const pr = PRIO[z.klucz] ?? 0.4;
    for (const tier of [0, 1] as const) { const arr = tier ? z.gorne : z.dolne; const n = arr.length / 3;
      for (let i = 0; i < n; i++) {
        const x = arr[i * 3], y = arr[i * 3 + 1], zz = arr[i * 3 + 2];
        const zaBramka = z.klucz === "W" || z.klucz === "E";
        // za bramkami (młyn, sektor gości, karnetowicze) — zwarte, pełne trybuny: słabszy szum plam niż na bokach i w rogach
        let s = pr - tier * 0.12 - Math.min(1, y / 25) * 0.12 + szum(x + zi * 50, y + tier * 30) * (zaBramka ? 0.25 : 0.6) + r() * 0.08;
        if (z.klucz === "S" || z.klucz === "N" || z.klucz === "L") s -= (Math.abs(x) / (DL / 2)) * 0.3; // środek trybuny lepszy niż rogi
        else s -= (Math.abs(zz) / (SZ / 2)) * 0.15;
        if (zaBramka && x < 0 && Math.abs(zz) < SZ * 0.3 && tier === 0) s += 1.1; // młyn gospodarzy
        if (zaBramka && x > 0 && zz < -SZ * 0.12 && zz > -SZ * 0.42) s += tier === 0 ? 0.55 : 0.3; // sektor gości (oba poziomy)
        // sektor buforowy między gośćmi a gospodarzami (ok. 5,5 m pas obu poziomów): pusty, chyba że komplet widzów
        if (zaBramka && x > 0 && zz >= -SZ * 0.12 && zz <= -SZ * 0.04) s -= 2.2;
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
