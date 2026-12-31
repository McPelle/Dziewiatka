import type { MiejscaKibicow } from "./trybuny3d";

/** Limit renderowania zmniejsza gęstość zajętej części stadionu — najmniej za bramkami i w dolnych rzędach (sesja 7, plan TV). */
export function rozlozWidownie(zrodla: MiejscaKibicow[], zajete: number, limit: number, DL: number, SZ: number, r: () => number, /** ilu ludzi naprawdę jest w młynie i w sektorze gości — tylko oni mają tam pierwszeństwo (2.2.0: przy 5% cały stadion siedział za bramkami, a trybuna główna była pusta) */ grupy?: { mlyn: number; goscie: number; /** szerokość pustego pasa między gośćmi a gospodarzami [m] */ bufor?: number; /** strona sektora gości: 1 — bramka po stronie x > 0 (E), −1 — po stronie x < 0 (W); młyn gospodarzy zawsze za drugą */ strona?: 1 | -1 }) {
  const ile = Math.min(zajete, limit), zg = grupy?.strona ?? 1;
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
  const wszM = zrodla.reduce((a, z) => a + (z.dolne.length + z.gorne.length) / 3, 0), pelno = Math.min(1, zajete / Math.max(1, wszM)), gl = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // przy małej widowni ludzie wybierają środek głównej i naprzeciwko; za bramkami zostaje młyn i goście (reszta trybuny zapełnia się dopiero przy większej frekwencji). MODEL
  const zaBr = grupy ? 0.42 * (1 - gl(0.12, 0.55, pelno)) : 0, mlynS = new Set<string>(), goscS = new Set<string>(); let kresGosci = -Infinity, rogGosci = Infinity, xGosci = Infinity;
  if (grupy) { const m: [number, string][] = [], g: [number, string][] = []; zrodla.forEach((z, zi) => { if (z.klucz !== "W" && z.klucz !== "E") return; for (const tier of [0, 1] as const) { const a = tier ? z.gorne : z.dolne; for (let i = 0; i < a.length / 3; i++) { const x = a[i * 3] * zg, y = a[i * 3 + 1], q = a[i * 3 + 2]; if (x < 0 && tier === 0 && Math.abs(q) < SZ * 0.3) m.push([Math.abs(q) + y * 1.4, `${zi}:${tier}:${i}`]); if (x > 0 && q < -SZ * 0.12) { g.push([q + y * 0.5, `${zi}:${tier}:${i}`]); rogGosci = Math.min(rogGosci, q); xGosci = Math.min(xGosci, x); } } } });
    for (const [l, n, s] of [[m, grupy.mlyn, mlynS], [g, grupy.goscie, goscS]] as const) for (const [h, k] of l.sort((a, b) => a[0] - b[0]).slice(0, Math.round(n))) { s.add(k); if (s === goscS) kresGosci = h; } }
  // prawie pełny stadion: wolne są pojedyncze miejsca rozrzucone po całej widowni — szum grupek (liczony w metrach) dawał na łukach narożników puste kliny
  const komplet = gl(0.72, 0.9, pelno);
  const kand: { zi: number; tier: 0 | 1; i: number; s: number }[] = [];
  zrodla.forEach((z, zi) => {
    const pr = PRIO[z.klucz] ?? 0.4;
    for (const tier of [0, 1] as const) { const arr = tier ? z.gorne : z.dolne; const n = arr.length / 3;
      for (let i = 0; i < n; i++) {
        const x = arr[i * 3] * zg, y = arr[i * 3 + 1], zz = arr[i * 3 + 2];
        const zaBramka = z.klucz === "W" || z.klucz === "E";
        // za bramkami (młyn, sektor gości, karnetowicze) — zwarte, pełne trybuny: słabszy szum plam niż na bokach i w rogach
        let s = pr - (zaBramka ? zaBr : 0) - tier * 0.12 - Math.min(1, y / 25) * 0.12 + szum(x + zi * 50, y + tier * 30) * (zaBramka ? 0.25 : 0.6) * (1 - 0.9 * komplet) + r() * (0.08 + 0.75 * komplet);
        if (z.klucz === "S" || z.klucz === "N" || z.klucz === "L") s -= (Math.abs(x) / (DL / 2)) * 0.3; // środek trybuny lepszy niż rogi
        else s -= (Math.abs(zz) / (SZ / 2)) * 0.15;
        if (grupy ? mlynS.has(`${zi}:${tier}:${i}`) : zaBramka && x < 0 && Math.abs(zz) < SZ * 0.3 && tier === 0) s += 1.1; else if (grupy && zaBramka && x < 0 && Math.abs(zz) < SZ * 0.3 && tier === 0) s += 1.1 * gl(0.3, 0.7, pelno); // młyn gospodarzy
        if (goscS.has(`${zi}:${tier}:${i}`)) s += 1.3; else if (!grupy && zaBramka && x > 0 && zz < -SZ * 0.12 && zz > -SZ * 0.42) s += (tier === 0 ? 0.55 : 0.3) * (grupy ? gl(0.3, 0.7, pelno) : 1); // sektor gości (oba poziomy)
        // sektor buforowy między gośćmi a gospodarzami (pas obu poziomów): pusty, chyba że komplet widzów. Zaczyna się tam, gdzie kończą się goście
        // (dawniej w stałym miejscu: resztę sektora wypełniali gospodarze i siedzieli ramię w ramię z przyjezdnymi); mecz zgody — bez pasa.
        // Szerokość — MODEL: 5,5 m, na meczu z kosą dwa razy tyle; w przepisach PZPN i WMZPN jest obowiązek oddzielenia grup, liczby metrów nie znaleziono
        if (grupy ? goscS.size > 0 && zaBramka && x > 0 && !goscS.has(`${zi}:${tier}:${i}`) && zz + y * 0.5 >= kresGosci && zz + y * 0.5 < kresGosci + (grupy.bufor ?? 5.5) : zaBramka && x > 0 && zz >= -SZ * 0.12 && zz <= -SZ * 0.04) s -= 2.2;
        if (grupy && goscS.size > 0 && z.klucz === "X" && x > xGosci - 1 && zz < 0 && zz > rogGosci - (grupy.bufor ?? 5.5)) s -= 2.2; // ten sam pas od strony narożnika
        kand.push({ zi, tier, i, s });
      } }
  });
  kand.sort((a, b) => b.s - a.s);
  const wybrane = zrodla.map(() => ({ dol: [] as number[], gor: [] as number[] }));
  // Nie pobieramy kolejnych liczb z generatora wykorzystywanego przez stadion. Bez limitu wybór jest identyczny (zajęte = najlepsze miejsca).
  const zakres = Math.min(zajete, kand.length);
  const ileRysowac = Math.min(ile, zakres);
  if (ileRysowac >= zakres) { for (let i = 0; i < zakres; i++) { const c = kand[i]; (c.tier ? wybrane[c.zi].gor : wybrane[c.zi].dol).push(c.i); } return wybrane; }
  // Limit renderowania (profil urządzenia) mniejszy niż liczba widzów: każdy rysowany kibic „zastępuje” kilku. Sesja 7 (koordynator,
  // zrzuty S4 sekwencja26): przy jednakowej gęstości całej widowni (dawniej: co n-te miejsce rankingu) komplet 41 600 widzów na profilu
  // „średni” (22 000 postaci) dawał ok. 53% gęstości wszędzie — z wysokiej kamery TV przy polu karnym trybuna za bramką (rzędy widziane
  // z góry, z bliska) wyglądała na pustą, a w powtórce z wysokości murawy (rzędy nachodzą na siebie) na pełną. Teraz gęstość
  // obniżamy najpierw tam, gdzie luk z kamer transmisji nie widać: górny poziom trybuny głównej (kamera TV na niej — schowany),
  // naprzeciwko (≥ 70 m, tłum zlewa się w ton sektora — mecz3d/tlumTV) i narożniki; trybuny za bramkami i dolne rzędy (bliskie
  // plany TV, powtórki) zostają najgęstsze. Wagi — MODEL (dobrane zrzutami planu TV, scripts/regresja/zrzuty_sesja7/trybuna_za_bramka_przed_po.jpg).
  const WAGA: Record<string, [number, number]> = { W: [1, 0.9], E: [1, 0.9], S: [0.6, 0.3], L: [0.6, 0.3], N: [0.55, 0.3], X: [0.45, 0.3] };
  const zaj = kand.slice(0, zakres), w = zaj.map((c) => (WAGA[zrodla[c.zi].klucz] ?? [0.5, 0.3])[c.tier]);
  // λ: Σ min(1, λ·w) = ileRysowac (bisekcja), potem wybór dyfuzją błędu po rankingu (deterministycznie, rozłożone równo w grupie)
  const suma = (l: number) => { let t = 0; for (const x of w) t += Math.min(1, l * x); return t; };
  let lo = 0, hi = 1 / Math.min(...w); for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (suma(m) < ileRysowac) lo = m; else hi = m; }
  const lam = hi; let akum = 0.5, n = 0;
  for (let i = 0; i < zaj.length && n < ileRysowac; i++) { akum += Math.min(1, lam * w[i]); if (akum >= 1) { akum -= 1; const c = zaj[i]; (c.tier ? wybrane[c.zi].gor : wybrane[c.zi].dol).push(c.i); n++; } }
  // domknięcie liczby (zaokrąglenia): brakujące — z pominiętych od góry rankingu
  if (n < ileRysowac) { const wz = new Set(wybrane.flatMap((x, zi) => [...x.dol.map((i) => `${zi}:0:${i}`), ...x.gor.map((i) => `${zi}:1:${i}`)]));
    for (const c of zaj) { if (n >= ileRysowac) break; if (wz.has(`${c.zi}:${c.tier}:${c.i}`)) continue; (c.tier ? wybrane[c.zi].gor : wybrane[c.zi].dol).push(c.i); n++; } }
  return wybrane;
}
