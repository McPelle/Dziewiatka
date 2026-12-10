// UKŁAD TRYBUN NA DZIAŁCE STADIONU (czyste dane, bez three.js — używane w oknie projektu, w planie 2D, w duchu 3D i w przetargu).
// Gdzie stanie nowa trybuna: pozycja środka (m od środka boiska), obrót, wymiary z liczby miejsc i konstrukcji; walidacja kolizji:
//   • boisko + strefa bezpieczeństwa wokół pola gry (wytyczne FIFA/UEFA dla stadionów: pas co najmniej 6 m wzdłuż linii bocznych
//     i 7,5 m za liniami bramkowymi — tam stoją bandy, ławki, fotoreporterzy, karetka),
//   • istniejące trybuny (typowy układ wg pojemności albo rzeczywiste obrysy ze sceny 3D) i wcześniej zbudowane trybuny gracza,
//   • granice działki (ogrodzenie zewnętrzne), widoczność (najdalsze miejsce do środka boiska ≤ 190 m — maks. odległość widzenia
//     wg wytycznych UEFA), trybuna musi patrzeć na boisko (odchylenie osi ≤ 60°).
// Układ współrzędnych jak w scenie 3D: x wzdłuż boiska (bramki na ±DL/2), z w poprzek; +z = trybuna główna (S w 3D).
import { podzialTrybun } from "../data/podzialTrybun";
import type { Konstrukcja, ProjektTrybuny, Strona } from "./projektTrybuny";

export interface PozycjaTrybuny { x: number; z: number; /** obrót w stopniach; 0 = front trybuny zwrócony w stronę -z (trybuna po stronie +z) */ rot: number }
export interface Prostokat { cx: number; cz: number; dl: number; gl: number; rot: number; nazwa?: string }
export interface WymiaryTrybuny { dl: number; gl: number; wys: number; rzedy: number }
export interface Walidacja { ok: boolean; bledy: string[]; uwagi: string[]; kolizje: number[] }

export const DL_BOISKA = 105, SZ_BOISKA = 68;
/** Strefa wokół pola gry, w którą nie wolno wejść konstrukcją (pas boczny 6 m, za bramkami 7,5 m). */
export const PAS_BOCZNY = 6, PAS_ZA_BRAMKA = 7.5;
/** Zapas (m) między pasem bezpieczeństwa a frontem trybuny (mur pierwszego rzędu, słupy starych wiat, krawędź dachu)
 *  i promień wewnętrzny narożnika misy — łuk rogu nie wcina się w pas (0,8 × (1 − cos 45°) ≈ 0,23 m < zapas). */
export const ZAPAS_PASA = 0.25, R_ROGU = 0.8;
type Bok = "S" | "N" | "W" | "E";
/** Odległość frontu trybuny (pierwszy rząd) od środka boiska — wspólna dla sceny 3D (trybuny3d.ts), planu 2D i projektu trybuny. */
export const frontTrybuny = (st: Bok, dl = DL_BOISKA, sz = SZ_BOISKA) => (st === "S" || st === "N" ? sz / 2 + PAS_BOCZNY : dl / 2 + PAS_ZA_BRAMKA) + ZAPAS_PASA;
/** Pełna długość boku trybuny (bez bieżni): wzdłuż boiska do łuku narożnika, za bramką na szerokość boiska z pasami. */
export const dlugoscBoku = (st: Bok, dl = DL_BOISKA, sz = SZ_BOISKA) => 2 * (frontTrybuny(st === "S" || st === "N" ? "E" : "S", dl, sz) - R_ROGU);
export const DZIALKA = 160; // pół boku działki (m) — dalej ogrodzenie, ulice, sąsiedzi
export const MAKS_WIDZENIE = 190;
const MIEJSCE = 0.55, RZAD = 0.8;

/** Wymiary bryły nowej trybuny: rzędy wg konstrukcji (wał niski, żelbet wysoki), długość z liczby miejsc. */
export function wymiaryTrybuny(miejsca: number, konstrukcja: Konstrukcja): WymiaryTrybuny {
  const maksRz = { wal: 8, modulowa: 14, stalowa: 22, zelbetowa: 34 }[konstrukcja];
  const rzedy = Math.max(4, Math.min(maksRz, Math.round(Math.sqrt(miejsca / 6))));
  const dl = Math.max(12, Math.min(150, (miejsca / rzedy) * MIEJSCE));
  const gl = rzedy * RZAD + 2.5; // + ciąg komunikacyjny z tyłu
  const wys = konstrukcja === "wal" ? rzedy * 0.32 + 0.4 : rzedy * 0.45 + 2.2;
  return { dl: Math.round(dl * 10) / 10, gl: Math.round(gl * 10) / 10, wys: Math.round(wys * 10) / 10, rzedy };
}

/** Typowe obrysy istniejących trybun (ten sam podział co plan 2D i typowy stadion 3D) + trybuny zbudowane przez gracza. */
export function obrysyIstniejacych(pojemnosc: number, zbudowane: { miejsca: number; konstrukcja: Konstrukcja; poz?: PozycjaTrybuny }[] = []): Prostokat[] {
  const { strony, narozniki } = podzialTrybun(pojemnosc);
  const out: Prostokat[] = [];
  const glebokosc = (m: number, L: number) => { const rz = Math.min(94, Math.ceil(m / (L / MIEJSCE))); return rz * RZAD * (rz > 40 ? 1.15 : 1) + 2; };
  for (const [st, m] of Object.entries(strony) as [string, number][]) {
    if (!m) continue;
    const wzdluz = st === "S" || st === "N";
    const pelna = dlugoscBoku(st as Bok), L = m < 1200 ? Math.min(pelna, 12 + m * 0.05) : pelna;
    const gl = glebokosc(m, L), F = frontTrybuny(st as Bok);
    const zn = st === "S" || st === "E" ? 1 : -1;
    out.push(wzdluz ? { cx: 0, cz: zn * (F + gl / 2), dl: L, gl, rot: zn > 0 ? 0 : 180, nazwa: st === "S" ? "trybuna główna" : "trybuna naprzeciw głównej" }
      : { cx: zn * (F + gl / 2), cz: 0, dl: L, gl, rot: zn > 0 ? 90 : -90, nazwa: "trybuna za bramką" });
  }
  if (narozniki > 0) { const g = Math.min(30, glebokosc(narozniki / 4, 20)); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) out.push({ cx: sx * (frontTrybuny("E") + g / 2), cz: sz * (frontTrybuny("S") + g / 2), dl: g, gl: g, rot: 0, nazwa: "narożnik" }); }
  for (const t of zbudowane) if (t.poz) { const w = wymiaryTrybuny(t.miejsca, t.konstrukcja); out.push({ cx: t.poz.x, cz: t.poz.z, dl: w.dl, gl: w.gl, rot: t.poz.rot, nazwa: "Twoja trybuna" }); }
  return out;
}

const rogi = (p: Prostokat): [number, number][] => {
  const a = (p.rot * Math.PI) / 180, ux = Math.cos(a), uz = -Math.sin(a), vx = Math.sin(a), vz = Math.cos(a), hl = p.dl / 2, hg = p.gl / 2;
  return [[-hl, -hg], [hl, -hg], [hl, hg], [-hl, hg]].map(([u, v]) => [p.cx + ux * u + vx * v, p.cz + uz * u + vz * v] as [number, number]);
};
export { rogi as rogiProstokata };
/** Kolizja dwóch obróconych prostokątów (twierdzenie o osi rozdzielającej). */
export function nachodza(a: Prostokat, b: Prostokat, luz = 0): boolean {
  const A = rogi(a), B = rogi(b);
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % 4], nx = -(z1 - z0), nz = x1 - x0, l = Math.hypot(nx, nz) || 1;
    const pr = (Q: [number, number][]) => Q.map(([x, z]) => (x * nx + z * nz) / l);
    const pa = pr(A), pb = pr(B);
    if (Math.max(...pa) + luz <= Math.min(...pb) || Math.max(...pb) + luz <= Math.min(...pa)) return false;
  }
  return true;
}

/** Domyślna pozycja dla wybranej lokalizacji: za istniejącymi trybunami po tej stronie (bez kolizji), front do boiska. */
export function domyslnaPozycja(strona: Strona, w: WymiaryTrybuny, istniejace: Prostokat[], rozbudowa = false): PozycjaTrybuny {
  const kier: Record<Strona, [number, number, number]> = { zachodnia: [0, 1, 0], wschodnia: [0, -1, 180], poludniowa: [1, 0, 90], polnocna: [-1, 0, -90], naroznik: [0.7071, 0.7071, 45] };
  const [dx, dz, rot] = kier[strona];
  const start = strona === "naroznik" ? Math.hypot(DL_BOISKA / 2, SZ_BOISKA / 2) + 10 : (dx ? DL_BOISKA / 2 + PAS_ZA_BRAMKA : SZ_BOISKA / 2 + PAS_BOCZNY) + w.gl / 2 + 0.5;
  for (let d = start; d < DZIALKA; d += 1) {
    const p: PozycjaTrybuny = { x: dx * d, z: dz * d, rot };
    if (rozbudowa) { if (!kolidujeZBoiskiem({ cx: p.x, cz: p.z, dl: w.dl, gl: w.gl, rot })) return p; continue; } // nadbudowa/dobudowa: duch na istniejącej trybunie
    if (!walidujPozycje(p, w, istniejace).kolizje.length && !kolidujeZBoiskiem({ cx: p.x, cz: p.z, dl: w.dl, gl: w.gl, rot })) return p;
  }
  return { x: dx * start, z: dz * start, rot };
}

const kolidujeZBoiskiem = (p: Prostokat) => nachodza(p, { cx: 0, cz: 0, dl: DL_BOISKA + 2 * PAS_ZA_BRAMKA, gl: SZ_BOISKA + 2 * PAS_BOCZNY, rot: 0 });

/** Walidacja położenia: błędy blokują przetarg, uwagi tylko informują. `kolizje` — indeksy kolidujących obrysów. */
/** `rozbudowa` — dostawka/rozbudowa istniejącej trybuny (nadbudowa piętra, dobudowa rzędów): wolno nachodzić na istniejące trybuny. */
export function walidujPozycje(p: PozycjaTrybuny, w: WymiaryTrybuny, istniejace: Prostokat[], rozbudowa = false): Walidacja {
  const r: Prostokat = { cx: p.x, cz: p.z, dl: w.dl, gl: w.gl, rot: p.rot };
  const bledy: string[] = [], uwagi: string[] = [], kolizje: number[] = [];
  if (nachodza(r, { cx: 0, cz: 0, dl: DL_BOISKA, gl: SZ_BOISKA, rot: 0 })) bledy.push("Trybuna wchodzi na boisko.");
  else if (kolidujeZBoiskiem(r)) bledy.push(`Za blisko linii — wokół pola gry musi zostać pas bezpieczeństwa (${PAS_BOCZNY} m wzdłuż linii bocznych, ${PAS_ZA_BRAMKA} m za bramkami).`);
  istniejace.forEach((o, i) => { if (nachodza(r, o, -0.3)) kolizje.push(i); });
  if (rozbudowa) { if (kolizje.length) uwagi.push(`Rozbudowa obejmie: ${[...new Set(kolizje.map((i) => istniejace[i].nazwa ?? "trybunę"))].join(", ")} (nadbudowa / dobudowa rzędów).`); else uwagi.push("Rozbudowa stanie jako dobudówka obok istniejących trybun."); kolizje.length = 0; }
  else if (kolizje.length) bledy.push(`Koliduje z: ${[...new Set(kolizje.map((i) => istniejace[i].nazwa ?? "inny obiekt"))].join(", ")}.`);
  const R = rogi(r);
  if (R.some(([x, z]) => Math.abs(x) > DZIALKA || Math.abs(z) > DZIALKA)) bledy.push("Wychodzi poza działkę stadionu (ogrodzenie zewnętrzne).");
  const dal = Math.max(...R.map(([x, z]) => Math.hypot(Math.abs(x) + DL_BOISKA / 2, Math.abs(z) + SZ_BOISKA / 2)));
  if (dal > MAKS_WIDZENIE) bledy.push(`Za daleko — z ostatnich rzędów do narożnika boiska byłoby ${Math.round(dal)} m (maksimum ${MAKS_WIDZENIE} m).`);
  // front trybuny (krawędź -z w układzie lokalnym) powinien patrzeć na środek boiska
  const a = (p.rot * Math.PI) / 180, fx = -Math.sin(a), fz = -Math.cos(a), dlk = Math.hypot(p.x, p.z) || 1;
  const kat = (Math.acos(Math.max(-1, Math.min(1, (fx * -p.x + fz * -p.z) / dlk))) * 180) / Math.PI;
  if (kat > 60) bledy.push(`Trybuna nie jest zwrócona do boiska (odchylenie ${Math.round(kat)}°).`);
  else if (kat > 25) uwagi.push(`Trybuna patrzy na boisko pod kątem ${Math.round(kat)}° — gorsza widoczność z części miejsc.`);
  const blisko = Math.min(...R.map(([x, z]) => Math.max(Math.abs(x) - DL_BOISKA / 2, Math.abs(z) - SZ_BOISKA / 2)));
  if (!bledy.length && blisko > 35) uwagi.push(`Pierwszy rząd ${Math.round(blisko)} m od linii — kibice daleko od murawy (słabsza atmosfera).`);
  return { ok: !bledy.length, bledy, uwagi, kolizje };
}

/** Obrys projektu (do planu 2D i ducha 3D). */
export function obrysProjektu(p: ProjektTrybuny & { poz: PozycjaTrybuny }, miejsca: number): Prostokat & WymiaryTrybuny {
  const w = wymiaryTrybuny(miejsca, p.konstrukcja); return { cx: p.poz.x, cz: p.poz.z, rot: p.poz.rot, ...w };
}
