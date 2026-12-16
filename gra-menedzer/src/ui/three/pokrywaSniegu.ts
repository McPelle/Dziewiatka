// Pokrywa śniegu na boisku (łatka 1.11.3, poprawka po przeglądzie zrzutów): jedna reguła dla Mecz3D, podglądów stadionu,
// zwiedzania i harnessów. Czysta logika (bez three.js) — testowana w scripts/poprawki-zrzutow/tester.ts.
// 1) Zasięg: śnieg leży na CAŁEJ płycie i na pasie wokół niej aż za bandy / barierkę (z marginesem), dla każdego wymiaru
//    boiska (Przepis 1: 90–120 × 45–90 m, ustawWymiaryBoiska) i stadionów z bieżnią (bandy bliżej linii).
// 2) Światło: podczas opadu niebo jest zaciągnięte — bez ostrego cienia słońca. Ostry cień trybuny na białej płycie wyglądał
//    jak szary pas „bez śniegu” przy bliższej linii bocznej i poszarpana krawędź po prawej (zrzut ekstraklasa_tv_snieg).

/** Odległość band od linii boiska (m) — ta sama, z której stadion3d buduje bandy i barierki. */
export const ODSTEP_BAND = { boki: 4, konce: 4.5, bieznia: 1.9, barierka: 3 } as const;
/** Zapas śniegu za bandą (m): na zrzutach z kamery TV nie widać krawędzi warstwy. */
export const ZAPAS_ZA_BANDA = 2;

export interface Prostokat { /** długość (oś X, wzdłuż boiska) */ dl: number; /** szerokość (oś Z) */ sz: number }

/** Wymiary płaszczyzny „murawa wokół boiska” (z pokrywą śniegu), środek = środek boiska. */
export function prostokatPokrywy(dl: number, sz: number, bieznia = false): Prostokat {
  const bok = (bieznia ? ODSTEP_BAND.bieznia : Math.max(ODSTEP_BAND.boki, ODSTEP_BAND.barierka)) + ZAPAS_ZA_BANDA;
  const koniec = (bieznia ? ODSTEP_BAND.bieznia : Math.max(ODSTEP_BAND.konce, ODSTEP_BAND.barierka)) + ZAPAS_ZA_BANDA;
  return { dl: dl + 2 * koniec, sz: sz + 2 * bok };
}

/** Czy prostokąt a (środek w 0) zawiera prostokąt b (środek w 0). */
export const zawiera = (a: Prostokat, b: Prostokat) => a.dl >= b.dl && a.sz >= b.sz;

export type Opad = "snieg" | "deszcz" | null | undefined;
/**
 * Światło sceny przy opadzie (mnożniki dla swiatla() i oswietlenieTV): słońce przygaszone, cień rozmyty i słaby,
 * więcej światła rozproszonego z nieba. Śnieg: cień prawie niewidoczny — biała płyta jednolita w każdym ujęciu.
 */
export function swiatloOpadu(opad: Opad): { slonce: number; cienMaks: number; promienCienia: number; hemi: number } {
  if (opad === "snieg") return { slonce: 0.3, cienMaks: 0.12, promienCienia: 6, hemi: 1.45 };
  if (opad === "deszcz") return { slonce: 0.4, cienMaks: 0.25, promienCienia: 4, hemi: 1.3 };
  return { slonce: 1, cienMaks: 1, promienCienia: 1, hemi: 1 };
}
