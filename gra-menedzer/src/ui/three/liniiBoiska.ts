// Linie boiska i bramka wg Przepisu 1 (jedno źródło dla murawy PBR, tekstury trybu lekkiego, bramki 3D i audytu 3D).
// Wszystkie odległości w metrach; linie należą do pól, które ograniczają — wymiary liczone do ZEWNĘTRZNEJ krawędzi linii,
// a plan podaje położenie ŚRODKA linii (krawędź − pół szerokości). Środek boiska = (0, 0), oś x wzdłuż boiska.

export const IFAB = {
  /** szerokość linii (Przepis 1: ≤ 12 cm, wszystkie jednakowe; tyle co słupek i poprzeczka) */ szerLinii: 0.12,
  poleKarne: { glebokosc: 16.5, szerokosc: 40.32 },
  poleBramkowe: { glebokosc: 5.5, szerokosc: 18.32 },
  /** promień koła środkowego i łuku pola karnego */ kolo: 9.15,
  /** punkt karny: 11 m od środka linii bramkowej */ punktKarny: 11,
  /** łuk pola rożnego */ lukRozny: 1,
  /** bramka: odległość wewnętrzna słupków, spód poprzeczki nad murawą, szerokość/grubość słupka */ bramka: { szer: 7.32, wys: 2.44, slupek: 0.12 },
  /** promień plamki punktu karnego i środkowego (ok. 22–30 cm średnicy) */ plamka: { karny: 0.12, srodek: 0.15 },
} as const;

export type ElementLinii =
  | { rodzaj: "ramka"; nazwa: string; cx: number; cz: number; hx: number; hz: number }
  | { rodzaj: "odcinek"; nazwa: string; x0: number; z0: number; x1: number; z1: number; cx?: undefined }
  | { rodzaj: "luk"; nazwa: string; cx: number; cz: number; r: number; a0: number; a1: number }
  | { rodzaj: "punkt"; nazwa: string; cx: number; cz: number; r: number };

/** Plan linii boiska DL × SZ (środki linii). Pola karne/bramkowe, punkty i łuki — najpierw strona +x, potem −x. */
export function planLinii(DL: number, SZ: number): (ElementLinii & { hx: number; hz: number; cx?: number })[] {
  const h = IFAB.szerLinii / 2, I = IFAB, out: (ElementLinii & { hx: number; hz: number })[] = [];
  const add = (e: ElementLinii) => out.push({ hx: 0, hz: 0, ...e } as ElementLinii & { hx: number; hz: number });
  add({ rodzaj: "ramka", nazwa: "boisko", cx: 0, cz: 0, hx: DL / 2 - h, hz: SZ / 2 - h });
  add({ rodzaj: "odcinek", nazwa: "srodkowa", x0: 0, z0: -(SZ / 2 - h), x1: 0, z1: SZ / 2 - h });
  add({ rodzaj: "luk", nazwa: "kolo", cx: 0, cz: 0, r: I.kolo - h, a0: 0, a1: Math.PI * 2 });
  add({ rodzaj: "punkt", nazwa: "srodek", cx: 0, cz: 0, r: I.plamka.srodek });
  for (const s of [1, -1]) {
    const pk = I.poleKarne, pb = I.poleBramkowe;
    add({ rodzaj: "ramka", nazwa: "poleKarne", cx: s * (DL / 2 - pk.glebokosc / 2), cz: 0, hx: pk.glebokosc / 2 - h, hz: pk.szerokosc / 2 - h });
    add({ rodzaj: "ramka", nazwa: "poleBramkowe", cx: s * (DL / 2 - pb.glebokosc / 2), cz: 0, hx: pb.glebokosc / 2 - h, hz: pb.szerokosc / 2 - h });
    const px = s * (DL / 2 - I.punktKarny); add({ rodzaj: "punkt", nazwa: "punktKarny", cx: px, cz: 0, r: I.plamka.karny });
    // łuk pola karnego: tylko część poza polem karnym (za zewnętrzną krawędzią jego linii)
    const r = I.kolo - h, th = Math.acos(Math.min(1, (pk.glebokosc - I.punktKarny) / r));
    add(s > 0 ? { rodzaj: "luk", nazwa: "lukKarny", cx: px, cz: 0, r, a0: Math.PI - th, a1: Math.PI + th } : { rodzaj: "luk", nazwa: "lukKarny", cx: px, cz: 0, r, a0: -th, a1: th });
    for (const sz of [1, -1]) add({ rodzaj: "luk", nazwa: "lukRozny", cx: s * DL / 2, cz: sz * SZ / 2, r: I.lukRozny - h, a0: 0, a1: Math.PI * 2 });
  }
  return out;
}

/** Szerokość linii na teksturze murawy (px) dla tekstury `W` px na długość `DL` m: 12 cm, ale nie cieńsza niż 2 px
 *  (cieńsza linia znika w mipmapach z kamery TV). */
export const szerLiniiPx = (W: number, DL: number) => Math.max((IFAB.szerLinii * W) / DL, 2);

const f = (x: number) => x.toFixed(4);
/** GLSL: odległość punktu `p` (m, środek boiska = 0) do najbliższej linii boiska; `uPol` — połowa długości i szerokości.
 *  Wymaga sdRamka(p, c, h). Liczby z IFAB (te same co planLinii). */
export function glslLinii(): string {
  const h = IFAB.szerLinii / 2, I = IFAB, pk = I.poleKarne, pb = I.poleBramkowe;
  return `float sdLinie(vec2 p) {
  vec2 a = vec2(abs(p.x), abs(p.y));
  float d = sdRamka(p, vec2(0.0), uPol - ${f(h)}); // uPol: połowa długości i szerokości boiska (Przepis 1: wymiary wg szczebla)
  d = min(d, abs(p.x));
  d = min(d, abs(length(p) - ${f(I.kolo - h)}));
  d = min(d, max(length(p) - ${f(I.plamka.srodek - h)}, 0.0));
  d = min(d, sdRamka(vec2(a.x, p.y), vec2(uPol.x - ${f(pk.glebokosc / 2)}, 0.0), vec2(${f(pk.glebokosc / 2 - h)}, ${f(pk.szerokosc / 2 - h)})));
  d = min(d, sdRamka(vec2(a.x, p.y), vec2(uPol.x - ${f(pb.glebokosc / 2)}, 0.0), vec2(${f(pb.glebokosc / 2 - h)}, ${f(pb.szerokosc / 2 - h)})));
  d = min(d, max(length(vec2(a.x - (uPol.x - ${f(I.punktKarny)}), p.y)) - ${f(I.plamka.karny - h)}, 0.0));
  float luk = abs(length(vec2(a.x - (uPol.x - ${f(I.punktKarny)}), p.y)) - ${f(I.kolo - h)}); d = min(d, a.x < uPol.x - ${f(pk.glebokosc)} ? luk : 1e3);
  vec2 rog = vec2(a.x - uPol.x, a.y - uPol.y); d = min(d, (rog.x < 0.0 && rog.y < 0.0) ? abs(length(rog) - ${f(I.lukRozny - h)}) : 1e3);
  return d;
}`;
}
/** GLSL: połowa szerokości linii (m). */
export const GLSL_POL_LINII = f(IFAB.szerLinii / 2);

/** Obrys ławki rezerwowych (strona +z, przy linii bocznej): zakres x i tył bryły (z). */
export interface StrefaLawek { x0: number; x1: number; zTyl: number }
/** Odsunięcie za ławki rezerwowych: element o połowie szerokości `pol` na (x, z) po stronie ławek (z > 0), który wszedłby
 *  w ławkę, idzie 35 cm za jej tył — banda, barierka i baner nie przechodzą przez wiatę ani przez siedzących rezerwowych. */
export function zZaLawkami(strefa: readonly StrefaLawek[], x: number, z: number, pol = 0): number {
  if (z <= 0) return z;
  let wyn = z;
  for (const l of strefa) if (x + pol > l.x0 - 0.3 && x - pol < l.x1 + 0.3 && wyn < l.zTyl + 0.35) wyn = l.zTyl + 0.35;
  return wyn;
}
