// Ławka rezerwowych (sesja 7): wiata z poliwęglanu na stalowych żebrach, przeszklone boki, podest, fotele w barwach klubu,
// oraz stanowisko sędziego technicznego (stolik i krzesło) między ławkami.
// Źródło: UEFA Stadium Infrastructure Regulations (wejście w życie 1.06.2025), art. 8.01 — dwie ławki po obu stronach linii
// środkowej, równolegle do linii bocznej, wszystkie miejsca zadaszone, pełny widok na boisko; art. 8.04 — stanowisko
// czwartego sędziego (krzesło i stolik) między ławkami, na poziomie boiska.
// Układ dopasowany do Mecz3D (sesja 4): rezerwowi siedzą w rzędzie z = SZ/2 + 2,66, x od −12 (gospodarze) i od 6 (goście),
// rozstaw 0,62 m — fotele wiaty mają materiał „krzeslo”, więc w meczu chowa je schowajKrzeslaWiaty i stawia własne siedziska.
// Pas z logo sponsora ławki (sponsorzyStadionu3d) wisi na zewnątrz tylnej ściany: x = ±9, z = SZ/2 + 3,15, y = 1,75.
import * as THREE from "three";
import { Geo, SZ, belka, kolor } from "./trybuny3d";

/** położenie rzędu foteli względem linii bocznej i geometria wiaty (m, oś lokalna z: + od boiska) */
export const LAWKA = { zRzad: 2.66, dl: 7.6, zTyl: 0.46, zPrzod: -1.25, wys: 2.0, miejsc: 9, rozstaw: 0.62 } as const;

/** Wiata jednej ławki: środek x (±9), barwy klubu (fotele). Zwraca grupę w układzie świata, przodem do boiska. */
export function zbudujLawkeRezerwowych(xSrodek: number, x0Foteli: number, kolFotela: string, lekka: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = "lawka-rezerwowych";
  const { dl, zTyl, zPrzod, wys } = LAWKA, hx = dl / 2;
  // profil dachu: od górnej krawędzi tylnej ściany łukiem do przodu (wspornik, bez słupów od boiska — widok na boisko)
  const N = 8, dach: [number, number][] = [];
  for (let i = 0; i <= N; i++) { const s = i / N; dach.push([zTyl + (zPrzod - zTyl) * s, wys + 0.1 * s + 0.9 * s * (1 - s)]); }
  // —— stal: żebra (tył + dach), belki podłużne, podest
  const st = new Geo(), stal = kolor(0xc3c8cc), ciemna = kolor(0x30343a), podloga = kolor(0x3b3f45);
  const zeber = Math.max(4, Math.round(dl / 1.25) + 1);
  for (let i = 0; i < zeber; i++) {
    const x = -hx + (dl * i) / (zeber - 1);
    belka(st, [x, 0.12, zTyl], [x, wys, zTyl], 0.07, stal);
    for (let j = 0; j < N; j++) belka(st, [x, dach[j][1], dach[j][0]], [x, dach[j + 1][1], dach[j + 1][0]], 0.07, stal);
  }
  for (const [z, y] of [[zTyl, wys], [zTyl, 0.14], [dach[N][0], dach[N][1]], [dach[N >> 1][0], dach[N >> 1][1]]] as [number, number][]) belka(st, [-hx, y, z], [hx, y, z], 0.08, stal);
  st.box(0, 0.06, (zTyl + zPrzod) / 2, dl + 0.1, 0.12, zTyl - zPrzod + 0.1, podloga); // podest (guma)
  st.box(0, 0.2, zTyl - 0.05, dl, 0.16, 0.06, ciemna); // listwa przy tylnej ścianie
  const mStal = new THREE.Mesh(st.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.65, roughness: 0.38 }));
  mStal.castShadow = !lekka; mStal.receiveShadow = !lekka; g.add(mStal);
  // —— poliwęglan: dach, tylna ściana, boki
  const pw = new Geo(), b = kolor(0xffffff);
  for (let j = 0; j < N; j++) pw.quad([-hx, dach[j][1], dach[j][0]], [hx, dach[j][1], dach[j][0]], [hx, dach[j + 1][1], dach[j + 1][0]], [-hx, dach[j + 1][1], dach[j + 1][0]], b);
  pw.quad([-hx, 0.12, zTyl], [hx, 0.12, zTyl], [hx, wys, zTyl], [-hx, wys, zTyl], b);
  for (const x of [-hx, hx]) { // bok: wielokąt podest → tył → dach → przód (zamknięty u dołu z przodu do 0,45 m — szyba boczna od podłogi)
    const zarys: [number, number][] = [[zPrzod, 0.12], [zTyl, 0.12], ...dach];
    for (let i = 1; i < zarys.length - 1; i++) pw.tri([x, zarys[0][1], zarys[0][0]], [x, zarys[i][1], zarys[i][0]], [x, zarys[i + 1][1], zarys[i + 1][0]], b);
  }
  const mPw = new THREE.Mesh(pw.zbuduj(), new THREE.MeshStandardMaterial({ name: "poliweglan", color: 0xdce7ee, transparent: true, opacity: lekka ? 0.35 : 0.24, roughness: 0.06, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  mPw.renderOrder = 3; g.add(mPw);
  // —— fotele (sportowe, wysokie oparcie, w barwach klubu): materiał „krzeslo” — w meczu Mecz3D chowa je i stawia swoje
  const fo = new Geo(), kf = kolor(kolFotela), kc = kolor(0x22252a);
  for (let i = 0; i < LAWKA.miejsc; i++) {
    const x = x0Foteli + i * LAWKA.rozstaw - xSrodek;
    fo.box(x, 0.24, 0.02, 0.08, 0.3, 0.3, kc); // noga
    fo.box(x, 0.44, -0.02, 0.5, 0.12, 0.48, kf); // siedzisko
    fo.box(x, 0.86, 0.24, 0.5, 0.78, 0.12, kf); // oparcie
    for (const sx of [-1, 1]) fo.box(x + sx * 0.27, 0.6, 0.06, 0.05, 0.22, 0.4, kf); // boczki
  }
  const mFo = new THREE.Mesh(fo.zbuduj(), new THREE.MeshStandardMaterial({ name: "krzeslo", vertexColors: true, roughness: 0.55 }));
  mFo.castShadow = !lekka; g.add(mFo);
  g.position.set(xSrodek, 0, SZ / 2 + LAWKA.zRzad); g.rotation.y = 0; // lokalne +z = od boiska (strona +z, kamera główna z tyłu)
  return g;
}

/** Stanowisko sędziego technicznego (art. 8.04): stolik i krzesło między ławkami, za stojącym sędzią (Mecz3D: z = SZ/2 + 1,7). */
export function zbudujStanowiskoCzwartego(lekka: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = "stanowisko-sedziego-technicznego";
  const s = new Geo(), blat = kolor(0xe9ecef), stal = kolor(0x6d737a), fot = kolor(0x1f2328);
  s.box(0, 0.74, 0, 1.0, 0.04, 0.5, blat);
  for (const [x, z] of [[-0.46, -0.21], [0.46, -0.21], [-0.46, 0.21], [0.46, 0.21]] as [number, number][]) s.box(x, 0.36, z, 0.04, 0.72, 0.04, stal);
  s.box(0, 0.46, 0.55, 0.46, 0.08, 0.44, fot); s.box(0, 0.82, 0.76, 0.46, 0.6, 0.06, fot); s.box(0, 0.22, 0.55, 0.06, 0.42, 0.06, stal);
  const m = new THREE.Mesh(s.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }));
  m.castShadow = !lekka; g.add(m);
  g.position.set(0, 0, SZ / 2 + 2.5);
  return g;
}
