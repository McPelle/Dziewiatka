// Operator kamery głównej transmisji (#56) — czysty moduł (bez three.js), testowany w scripts/dodatkowy-realizm.
// Jak prawdziwy operator na trybunie głównej: patrzy trochę PRZED piłkę (wyprzedzenie z prędkości piłki), nie rusza kadrem
// przy drobnych ruchach (strefa martwa), rusza i hamuje panoramę miękko (tłumienie krytyczne — bez szarpnięć na starcie
// i końcu ruchu, w przeciwieństwie do zwykłego „lerp”), przy długim podaniu odjeżdża zoomem (szerszy kadr), przy spokojnym
// rozegraniu i pod bramką zacieśnia. Wynik zależy tylko od czasu sceny (nie od liczby klatek).

export interface StanOperatora {
  x: number; z: number; vx: number; vz: number; // punkt celowania (m) i jego prędkość
  fov: number; vf: number; // kąt widzenia (°) i jego prędkość
  px: number; pz: number; // ostatnia pozycja piłki (prędkość piłki liczona z różnicy, wygładzona)
  bvx: number; bvz: number; gotowy: boolean;
  /** w tym kroku cięcie (teleport piłki) — scena ustawia kadr od razu, bez dojazdu */ ciecie?: boolean;
}

export interface OpcjeOperatora {
  /** kamera na rusztowaniu tuż za linią (małe boisko bez trybuny) — szerszy obiektyw */ rusztowanie?: boolean;
  /** obraz TV (nowa realizacja) — ciaśniejszy kadr */ tv?: boolean;
  /** długość boiska (m) — wyprzedzenie nie wychodzi poza boisko */ dl?: number; szer?: number;
}

export const nowyOperator = (): StanOperatora => ({ x: 0, z: 0, vx: 0, vz: 0, fov: 22, vf: 0, px: 0, pz: 0, bvx: 0, bvz: 0, gotowy: false });

/** Tłumienie krytyczne (jak SmoothDamp): zwraca [nowa wartość, nowa prędkość]; czasWyg — czas dojścia ~63% drogi. */
export function tlumienie(x: number, v: number, cel: number, czasWyg: number, dt: number, vMax = Infinity): [number, number] {
  const om = 2 / Math.max(1e-3, czasWyg), k = om * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  let zm = x - cel; const maxZm = vMax * czasWyg; if (zm > maxZm) zm = maxZm; else if (zm < -maxZm) zm = -maxZm;
  const c = x - zm, t = (v + om * zm) * dt, v2 = (v - om * t) * e;
  return [c + (zm + t) * e, v2]; // tłumienie krytyczne nie przestrzela nieruchomego celu (bez twardego „zatrzaśnięcia” prędkości — to dawało szarpnięcia)
}

/** Jeden krok operatora. bx, bz — piłka (m, środek boiska = 0). Zwraca stan (punkt celowania y = 0 i kąt widzenia). */
export function krokOperatora(st: StanOperatora, dt: number, bx: number, bz: number, o: OpcjeOperatora = {}): StanOperatora {
  const DLp = (o.dl ?? 105) / 2, SZp = (o.szer ?? 68) / 2; st.ciecie = false;
  if (!st.gotowy || dt <= 0 || dt > 0.5) { // start albo pauza: od razu na piłce
    if (!st.gotowy) { st.x = bx * 0.92; st.z = bz * 0.45; st.fov = fovBazowy(bx, 0, o); }
    st.px = bx; st.pz = bz; st.gotowy = true; return st;
  }
  // prędkość piłki z różnicy pozycji, wygładzona (~0,35 s — zygzak dryblingu nie kołysze kadrem) — odporna na skoki (cięcie, ustawienie piłki do stałego fragmentu)
  let vbx = (bx - st.px) / dt, vbz = (bz - st.pz) / dt; st.px = bx; st.pz = bz;
  if (Math.hypot(vbx, vbz) > 45 && Math.hypot(vbx, vbz) * dt < 8) { vbx = 0; vbz = 0; st.bvx = 0; st.bvz = 0; } // piłka przestawiona o kilka m (stały fragment) — bez wyprzedzenia, bez cięcia
  else if (Math.hypot(vbx, vbz) > 45) { // teleport piłki (ustawienie do wznowienia, nowa akcja): realizator tnie — kadr od razu na piłce
    st.bvx = 0; st.bvz = 0; st.vx = 0; st.vz = 0; st.vf = 0; st.x = bx * 0.92; st.z = bz * 0.45; st.fov = fovBazowy(bx, 0, o); st.ciecie = true; return st; }
  // 1.7: prędkość wygładzona dłużej (0,5 s), wyprzedzenie 0,4 s z miękkim limitem (tanh), panorama 0,45 s, łagodniejsza strefa martwa.
  // Wcześniej (0,35 s, 0,5 s, twardy limit) człon wyprzedzenia wzmacniał zmiany prędkości piłki ok. 2,4× i przy dzisiejszych
  // przebiegach meczu (krótsze, częstsze podania) kadr operatora szarpał tak samo jak dawny lerp (tester mecz-aaa)
  const a = 1 - Math.exp(-dt / 0.5); st.bvx += (vbx - st.bvx) * a; st.bvz += (vbz - st.bvz) * a;
  // wyprzedzenie: ~0,4 s lotu piłki wzdłuż boiska (do 9 m, miękko), mniej w poprzek; nie poza linie
  const lx = 9 * Math.tanh(st.bvx * 0.4 / 9), lz = 4 * Math.tanh(st.bvz * 0.3 / 4);
  let cx = Math.max(-DLp, Math.min(DLp, bx + lx)) * 0.92, cz = Math.max(-SZp, Math.min(SZp, bz + lz)) * 0.45;
  // strefa martwa: drobny ruch piłki przy stojącym kadrze nie rusza kamerą (miękko — bez progu)
  const dx = cx - st.x, mz = Math.min(1, Math.abs(dx) / 2.2);
  const stoi = 1 - Math.min(1, Math.max(0, (Math.abs(st.vx) - 0.6) / 1.4)); // kadr stoi → strefa martwa działa (płynne przejście, bez progu)
  cx = st.x + dx * (1 - stoi * (0.4 - 0.4 * mz * mz));
  // Drobne dotknięcia na boki nie powinny zmieniać kadru. Gdy piłka
  // odjeżdża o metr w osi celu lub operator już ją śledzi, wraca pełna reakcja.
  const dz = cz - st.z;
  const podazaj = Math.min(1, Math.max(Math.abs(dz) / 1.0, Math.abs(st.vz) / 1.2));
  cz = st.z + dz * (0.38 + 0.62 * podazaj * podazaj);
  [st.x, st.vx] = tlumienie(st.x, st.vx, cx, 0.45, dt, 28);
  [st.z, st.vz] = tlumienie(st.z, st.vz, cz, 0.7, dt, 12);
  [st.fov, st.vf] = tlumienie(st.fov, st.vf, fovBazowy(bx, Math.hypot(st.bvx, st.bvz), o), 0.9, dt, 12);
  return st;
}

/** Kąt widzenia: dalej od środka szerzej (perspektywa z trybuny głównej), szybka piłka — odjazd zoomem. */
export function fovBazowy(bx: number, vPilki: number, o: OpcjeOperatora = {}): number {
  const szybko = Math.min(o.rusztowanie ? 5 : 6, Math.max(0, vPilki - 8) * 0.45);
  if (o.rusztowanie) return 30 + Math.min(12, Math.abs(bx) * 0.12) + szybko;
  return (o.tv ? 19 : 22) + Math.min(o.tv ? 10 : 12, Math.abs(bx) * 0.08) + szybko;
}

/** Stała szerokość obrazu na środku w głównej kamerze poziomej.
 * Na wąskim ekranie pozostaje standardowa kamera. Odległość mierzymy po osi optycznej. */
export function kadrTransmisji(x: number, z: number, aspekt: number, dl: number, szer: number, vx = 0, vz = 0, wysokoscPilki = 0) {
  const d = szer / 2 + 46;
  const y = d * Math.tan(Math.PI / 9);
  const odBramki = Math.min(10, dl * 0.13);
  const limit = dl / 2 - odBramki;
  // Prowadzenie przy długich podaniach (kontra, wybicie) — mniej szarpnięć niż stara kamera z trybuny w każdej fazie
  // (pomiar: suma zmian prędkości kątowej kierunku kamery, 60 kl./s), bramka w ataku w kadrze jak dotąd:
  // • wyprzedzenie celu z położenia piłki (gładkie, ×1/0,815 zamiast ×1/0,92 — kadr „przed piłką” w stronę bramki tej połowy),
  //   bez progu, więc nie dokłada zrywów przy zmianie kierunku lotu;
  // • dodatek z prędkości tylko w ostatnich ~40 m przed bramką, w kierunku lotu piłki: miękki (softplus zamiast max(0, v),
  //   tanh o dłuższej skali) — przy nawrocie piłki (kontra, wybicie) schodzi płynnie, bez cofnięcia kadru;
  // • hamowanie przed linią: miękkie minimum (softplus, ~4,9 m) zamiast krzywej z przegięciem — kadr nie „uderza” w ogranicznik.
  const atak = Math.max(0, Math.min(1, (Math.abs(x) / 0.92 - (dl / 2 - 40.4)) / 18.4));
  const vAtak = vx * Math.sign(x), vMiekko = 4 * Math.log1p(Math.exp(vAtak / 4));
  const zapas = 9 * Math.tanh(vMiekko / 39);
  const a = Math.abs(x) / 0.815 + zapas * atak * atak * (3 - 2 * atak);
  const doKonca = limit - a, miekko = 4.9;
  const celX = Math.sign(x) * (doKonca > 12 * miekko ? a : doKonca > 0 ? a - miekko * Math.log1p(Math.exp(-doKonca / miekko)) : limit - miekko * Math.log1p(Math.exp(doKonca / miekko)));
  // Kompensacja opóźnienia panoramy przy przerzucie na drugie skrzydło (drobne ruchy w poprzek — zygzak dryblingu — bez dodatku).
  const vzMiekko = 5.2 * Math.tanh(vz / 9) * vz * vz / (vz * vz + 0.64);
  const celZ = Math.max(-szer * 0.43, Math.min(szer * 0.43, z * 1.75 + vzMiekko));
  const odleglosc = Math.hypot(d, y);
  const pole = Math.min(40, dl * 0.48);
  // Minimalna wysokość kadru chroni lot piłki na panoramicznych telefonach.
  // Płynny odjazd przy wysokim wybiciu. Bez zmian zoomu przy kozłach i płaskich podaniach.
  const lot = Math.max(0, Math.min(1, (wysokoscPilki - 3) / 7));
  const szerzej = 1 + 0.21 * lot * lot * (3 - 2 * lot);
  const fov = 360 / Math.PI * Math.atan(pole * szerzej / (2 * odleglosc * Math.max(1.3, Math.min(1.98, aspekt))));
  return { x: celX * 0.93, y, z: d + celZ, celX, celZ, fov };
}
