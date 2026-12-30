// Układy aren plażowych: każda arena jest inna jako całość (trybuny, osłona ławek, światła, tablica, miejsca widzów), nie tylko kolorem.
// Wzory kształtów: arena ligi europejskiej na 1600 miejsc — trybuny z rusztowania z trzech stron, osłona z tkaniny z nazwą miasta i flagi nad ostatnim rzędem, ekran w rogu,
// namioty i parasole po czwartej stronie (https://nussli.com/en/projects/euro-beach-soccer-league); finały w Polsce — kosze plażowe przy boisku, namiot, wolno stojąca tablica
// (https://beachsoccer.com/?p=35732); 90% aren to obiekty tymczasowe (https://www.thenationalnews.com/business/theres-more-to-the-stadiums-than-a-decent-beach-1.276616). Wymiary, barwy i dobór do pojemności — MODEL.
import * as THREE from "three";
import { Geo, MIEJSCE, kolor } from "../../../../src/ui/three/trybuny3d";
import { BIEL, Bryly, CIEMNY, DREWNO, ciemniej, jasniej, los, type V3 } from "./bryly";
import { strumien, type ProjektAreny } from "../../../../src/ui/futsalPlaza/generatorObiektow";
import type { MiejsceKibica } from "../../../../src/ui/futsalPlaza/tlumFP";
import type { Strona } from "../../../../src/ui/futsalPlaza/hala3d";
import { miejscowoscAreny } from "./miejsca";

export type UkladAreny = "podkowa" | "jedenKoniec" | "dwaBloki" | "zadaszona" | "rury" | "promenada" | "kosze";
export type OslonaLawek = "wiata" | "daszek" | "parasole" | "brak";
export interface BokAreny { st: Strona; rz: number; /** długość bloku i przesunięcie wzdłuż boku */ dl?: number; przes?: number }
export interface PlanAreny { uklad: UkladAreny; boki: BokAreny[]; oslona: OslonaLawek; swiatla: "rama" | "wieze" | "dach" | "brak"; tablica: "ekran" | "slupy" | "stojaca"; tkanina: number; koniec: 1 | -1; miasto: string; ziarno: string; rury: boolean }

const OD = { bok: 4, koniec: 5 }; // front trybuny od linii — jak ARENA.odLinii
/** Układ z ziarna areny i liczby miejsc: duże areny mają trybuny z kilku stron, najmniejsze — kosze plażowe i leżaki zamiast trybun. */
export function planAreny(o: { nazwa: string; dl: number; szer: number; pojemnosc: number }, PA?: ProjektAreny): PlanAreny | undefined {
  if (!PA) return undefined; const z = PA.ziarno, U = strumien(z, "uklad"), L = o.dl, S = o.szer, poj = o.pojemnosc, naRzad = (dl: number) => Math.max(8, Math.floor(dl / MIEJSCE) - 4), rz = (ile: number, dl: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(ile / naRzad(dl))));
  const dN = L + 4, dE = S + 6, koniec = (U.f() < 0.5 ? 1 : -1) as 1 | -1, kon: Strona = koniec > 0 ? "E" : "W";
  const uklad = poj >= 1000 ? U.wybierz(["podkowa", "podkowa", "jedenKoniec", "zadaszona"] as const) : poj >= 450 ? U.wybierz(["jedenKoniec", "dwaBloki", "zadaszona", "rury"] as const) : poj >= 180 ? U.wybierz(["rury", "dwaBloki", "promenada", "kosze"] as const) : U.wybierz(["kosze", "promenada", "rury"] as const);
  let boki: BokAreny[] = [];
  if (uklad === "podkowa") { const r = rz(poj, dN + 2 * dE, 7, 13); boki = [{ st: "N", rz: r }, { st: "E", rz: Math.max(5, r - 2) }, { st: "W", rz: Math.max(5, r - 2) }]; }
  else if (uklad === "jedenKoniec") { const r = rz(poj, dN + dE, 5, 14); boki = [{ st: "N", rz: r }, { st: kon, rz: Math.max(4, r - 1) }]; }
  else if (uklad === "zadaszona") boki = [{ st: "N", rz: rz(poj, dN, 6, 14) }];
  else if (uklad === "dwaBloki") { const dl = (dN - 8) / 2; const r = rz(poj, 2 * dl, 4, 11); boki = [-1, 1].map((k) => ({ st: "N" as Strona, rz: r, dl, przes: k * (dl / 2 + 4) })); }
  else if (uklad === "rury") { const dl = poj < 260 ? dN * 0.62 : dN * 0.86; boki = [{ st: "N", rz: rz(poj, dl, 3, 9), dl, przes: poj < 260 ? koniec * dN * 0.12 : 0 }]; }
  const oslona: OslonaLawek = poj >= 1000 ? U.wybierz(["wiata", "daszek", "daszek"] as const) : poj >= 180 ? U.wybierz(["daszek", "daszek", "parasole", "wiata", "brak"] as const) : U.wybierz(["parasole", "brak", "daszek"] as const);
  return { uklad, boki, oslona, swiatla: uklad === "podkowa" || uklad === "jedenKoniec" ? "wieze" : uklad === "zadaszona" ? "dach" : uklad === "dwaBloki" || (uklad === "rury" && poj >= 180) ? "rama" : "brak", tablica: uklad === "podkowa" || (uklad === "jedenKoniec" && poj >= 700) ? "ekran" : poj >= 300 ? "slupy" : "stojaca",
    tkanina: PA.trybuny.baner, koniec, miasto: miejscowoscAreny(z, o.nazwa).toLocaleUpperCase("pl"), ziarno: z, rury: uklad === "rury" };
}

/** Parasol plażowy: drzewce i osiem klinów w dwóch barwach, lekko pochylony. */
function parasol(q: Bryly, x: number, y: number, z: number, R: number, h: number, k1: THREE.Color, k2: THREE.Color, pochyl = 0.12, kat = 0) {
  const px = Math.cos(kat) * pochyl, pz = Math.sin(kat) * pochyl, sz: V3 = [x + px * h, y + h, z + pz * h]; q.rura([x, y - 0.1, z], sz, 0.045, kolor(0xe6e2d8));
  const p = (a: number, r: number, dy: number): V3 => { const cx = Math.cos(a) * r, cz = Math.sin(a) * r; return [sz[0] + cx, sz[1] - dy - (cx * px + cz * pz), sz[2] + cz]; };
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, k = i % 2 ? k2 : k1; q.t.tri(sz, p(a, R * 0.6, R * 0.16), p(b, R * 0.6, R * 0.16), k); q.t.quad(p(a, R * 0.6, R * 0.16), p(b, R * 0.6, R * 0.16), p(b, R, R * 0.38), p(a, R, R * 0.38), k); q.t.quad(p(a, R, R * 0.38), p(b, R, R * 0.38), p(b, R, R * 0.38 + 0.14), p(a, R, R * 0.38 + 0.14), k); }
}
/** Namiot ekspresowy: cztery nogi, dach w kształcie niskiej piramidy i lambrekin. */
function namiotEkspresowy(q: Bryly, x: number, y: number, z: number, sx: number, sz: number, k: THREE.Color, k2 = k, scianka = false) {
  const a = sx / 2, b = sz / 2, r: V3[] = [[x - a, y + 2.15, z - b], [x + a, y + 2.15, z - b], [x + a, y + 2.15, z + b], [x - a, y + 2.15, z + b]], sc: V3 = [x, y + 3.05, z]; for (let i = 0; i < 4; i++) { const p = r[i], n = r[(i + 1) % 4]; q.rura([p[0], y - 0.1, p[2]], p, 0.05); q.t.tri(p, n, sc, k); q.t.quad([p[0], p[1] - 0.28, p[2]], [n[0], n[1] - 0.28, n[2]], n, p, k2); }
  if (scianka) q.t.quad([x - a, y, z - b], [x + a, y, z - b], r[1], r[0], k);
}
/** Kosz plażowy: dwuosobowe siedzisko z budą i pasiastą tkaniną, front w stronę boiska (+z po obrocie). */
function koszPlazowy(q: Bryly, x: number, y: number, z: number, ry: number, k1: THREE.Color, k2: THREE.Color) {
  const c = Math.cos(ry), s = Math.sin(ry), p = (a: number, h: number, d: number): V3 => [x + a * c + d * s, y + h, z - a * s + d * c], W = 0.62, wik = kolor(0xb48a52), wikC = kolor(0x8d6a3c);
  const plyta = (a: V3, b: V3, cc: V3, d: V3, k: THREE.Color) => q.t.quad(a, b, cc, d, k);
  q.b.box(p(0, 0.2, 0.05)[0], y + 0.2, p(0, 0.2, 0.05)[2], 2 * W, 0.42, 0.8, wik, ry); q.pasy(p(-W + 0.04, 0.43, 0.42), p(W - 0.04, 0.43, 0.42), p(W - 0.04, 0.47, -0.28), p(-W + 0.04, 0.47, -0.28), 6, k1, k2);
  q.pasy(p(-W + 0.04, 0.47, -0.28), p(W - 0.04, 0.47, -0.28), p(W - 0.04, 1.42, -0.52), p(-W + 0.04, 1.42, -0.52), 6, k1, k2); plyta(p(-W, 0, -0.36), p(W, 0, -0.36), p(W, 1.5, -0.6), p(-W, 1.5, -0.6), wikC);
  const G: [number, number][] = [[1.5, -0.6], [1.62, -0.45], [1.66, -0.15], [1.58, 0.18]]; for (let i = 0; i < 3; i++) plyta(p(-W, G[i][0], G[i][1]), p(W, G[i][0], G[i][1]), p(W, G[i + 1][0], G[i + 1][1]), p(-W, G[i + 1][0], G[i + 1][1]), wik);
  for (const e of [-W, W]) { q.t.quad(p(e, 0, -0.36), p(e, 0, 0.45), p(e, 0.62, 0.42), p(e, 0.62, -0.42), wik); q.t.quad(p(e, 0.62, -0.42), p(e, 0.62, -0.05), p(e, 1.58, 0.18), p(e, 1.5, -0.6), wik); }
}
/** Leżak: drewniana rama i płótno. */
function lezak(q: Bryly, x: number, y: number, z: number, ry: number, k: THREE.Color) {
  const c = Math.cos(ry), s = Math.sin(ry), p = (a: number, h: number, d: number): V3 => [x + a * c + d * s, y + h, z - a * s + d * c], dr = kolor(0xc9a26b);
  for (const a of [-0.3, 0.3]) { q.rura(p(a, 0.02, 0.5), p(a, 0.98, -0.5), 0.04, dr); q.rura(p(a, 0.02, -0.42), p(a, 0.42, 0.42), 0.04, dr); } q.t.quad(p(-0.27, 0.4, 0.42), p(0.27, 0.4, 0.42), p(0.27, 0.26, 0.02), p(-0.27, 0.26, 0.02), k); q.t.quad(p(-0.27, 0.26, 0.02), p(0.27, 0.26, 0.02), p(0.27, 0.98, -0.5), p(-0.27, 0.98, -0.5), k);
}
/** Barierka stalowa z prętami (2,3 m) wzdłuż x albo z. */
function barierki(q: Bryly, x0: number, z0: number, x1: number, z1: number, y: (x: number, z: number) => number) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 2.3)), k = kolor(0xc3c8cc); for (let i = 0; i < n; i++) { const a = (i + 0.02) / n, b = (i + 0.98) / n, A: V3 = [x0 + (x1 - x0) * a, 0, z0 + (z1 - z0) * a], B: V3 = [x0 + (x1 - x0) * b, 0, z0 + (z1 - z0) * b], h = y(A[0], A[2]), u = (p: V3, v: number): V3 => [p[0], h + v, p[2]];
    q.rura(u(A, 0), u(A, 1.08), 0.04, k); q.rura(u(B, 0), u(B, 1.08), 0.04, k); q.rura(u(A, 1.06), u(B, 1.06), 0.04, k); q.rura(u(A, 0.2), u(B, 0.2), 0.03, k); for (let j = 1; j < 14; j++) { const s = j / 14, P: V3 = [A[0] + (B[0] - A[0]) * s, 0, A[2] + (B[2] - A[2]) * s]; q.rura(u(P, 0.2), u(P, 1.06), 0.014, k); } }
}
/** Parawan plażowy: paliki co metr i pasiasta tkanina. */
function parawan(q: Bryly, x0: number, z0: number, x1: number, z1: number, y: number, k: THREE.Color[]) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(d)); for (let i = 0; i <= n; i++) { const s = i / n, x = x0 + (x1 - x0) * s, z = z0 + (z1 - z0) * s; q.rura([x, y - 0.1, z], [x, y + 1.05, z], 0.035, kolor(0xc9a26b)); if (i < n) { const e = (i + 1) / n, X = x0 + (x1 - x0) * e, Z = z0 + (z1 - z0) * e, l = Math.sin(i * 2.1) * 0.05; for (let j = 0; j < 4; j++) { const a = 0.1 + j * 0.22, b = a + 0.22; q.t.quad([x, y + a, z + l], [X, y + a, Z + l], [X, y + b, Z + l], [x, y + b, z + l], k[j % k.length]); } } }
}
/** Napis na tkaninie (nazwa miasta powtórzona wzdłuż pasa). */
function pasNapisu(g: THREE.Group, x0: number, z: number, y: number, dl: number, h: number, tlo: number, tekst: string, ry = 0) {
  if (typeof document === "undefined") return; const c = document.createElement("canvas"); c.width = 1024; c.height = 64; const x = c.getContext("2d")!, k = new THREE.Color(tlo), jasne = k.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6; x.fillStyle = `#${k.getHexString()}`; x.fillRect(0, 0, 1024, 64); x.fillStyle = jasne ? "#15202c" : "#ffffff"; x.font = "bold 40px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(tekst, 256, 34, 480); x.fillText("ARENA PLAŻOWA", 768, 34, 480);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(dl / (h * 16))), 1); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(dl, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide })); m.position.set(x0, y, z); m.rotation.y = ry; m.name = "tkaninaZNazwa"; g.add(m);
}
/** Wieża świetlna z kratownicy (4 pasy, skratowanie) z ramą naświetlaczy skierowaną na środek boiska. */
function wieza(q: Bryly, sw: Geo, x: number, z: number, H: number) {
  const a = 0.24; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.rura([x + i * a, 0, z + j * a], [x + i * a, H, z + j * a], 0.05); for (let y = 0.3; y < H - 0.5; y += 0.75) { const d = Math.round(y / 0.75) % 2 ? 1 : -1; q.rura([x - a * d, y, z - a], [x + a * d, y + 0.75, z - a], 0.025); q.rura([x - a * d, y, z + a], [x + a * d, y + 0.75, z + a], 0.025); q.rura([x - a, y, z - a * d], [x - a, y + 0.75, z + a * d], 0.025); q.rura([x + a, y, z - a * d], [x + a, y + 0.75, z + a * d], 0.025); }
  q.b.box(x, 0.12, z, 1.5, 0.24, 1.5, kolor(0x7c8288)); const n = Math.hypot(x, z) || 1, ux = -x / n, uz = -z / n, bx = -uz, bz = ux, ry = Math.atan2(ux, uz); for (const y of [H - 0.1, H + 0.85]) { q.rura([x - bx * 1.5, y, z - bz * 1.5], [x + bx * 1.5, y, z + bz * 1.5], 0.05); for (const s of [-1.1, -0.37, 0.37, 1.1]) { const lx = x + bx * s + ux * 0.18, lz = z + bz * s + uz * 0.18; q.b.box(lx, y, lz, 0.6, 0.5, 0.16, kolor(CIEMNY), ry); const e = 0.24, f: V3 = [lx + ux * 0.1, y - 0.03, lz + uz * 0.1], P = (a2: number, b2: number): V3 => [f[0] + bx * a2, f[1] + b2, f[2] + bz * a2]; sw.quad(P(-e, -0.2), P(e, -0.2), P(e, 0.2), P(-e, 0.2), kolor(0xffffff)); } }
}

/** Wszystko poza samymi trybunami; zwraca dodatkowe miejsca widzów (kosze, leżaki, stopnie promenady, podest). */
export function dodatkiAreny(g: THREE.Group, U: PlanAreny, o: { dl: number; szer: number }, wys: (x: number, z: number) => number, lekka: boolean): MiejsceKibica[] {
  g.userData.uklad = `${U.uklad}, ławki: ${U.oslona}, światła: ${U.swiatla}, tablica: ${U.tablica}`; const L = o.dl, S = o.szer, q = new Bryly(), sw = new Geo(), M: MiejsceKibica[] = [], f = los(`${U.ziarno}#dod`), hx = L / 2, hz = S / 2, tk = kolor(U.tkanina), tkC = ciemniej(U.tkanina, 0.35), barwy = [0xd63a2f, 0x1f63b5, 0xf0b323, 0x2c8c57, 0xe8722a, 0x15808c], kb = () => barwy[Math.floor(f() * barwy.length)], ziemia = (x: number, z: number) => Math.max(-0.05, wys(x, z));
  const siad = (x: number, y: number, z: number, wysS: number, ry?: number) => { M.push({ p: new THREE.Vector3(x, y + 0.56 + (wysS - 0.45), z), yaw: ry ?? Math.atan2(-x, -z) }); };
  const N = U.boki.filter((b) => b.st === "N"), rzN = N[0]?.rz ?? 0, gl = rzN * 0.8, gora = 0.6 + rzN * 0.4, zF = -(hz + OD.bok), zT = zF - gl - 0.15;
  // trybuny z rusztowania: boki zasłonięte tkaniną, nad ostatnim rzędem pas z nazwą miasta i flagi
  if (U.uklad === "podkowa" || U.uklad === "jedenKoniec" || U.uklad === "dwaBloki") {
    for (const b of N) { const d = b.dl ?? L + 4, x0 = (b.przes ?? 0) - d / 2, x1 = x0 + d; for (const x of [x0 - 0.06, x1 + 0.06]) { q.t.quad([x, 0, zF], [x, 0, zT], [x, gora + 0.9, zT], [x, 0.75, zF], tk); } pasNapisu(g, (x0 + x1) / 2, zT, gora + 1.05, d, 1, U.tkanina, U.miasto); q.t.quad([x0, 0, zT], [x1, 0, zT], [x1, gora + 0.55, zT], [x0, gora + 0.55, zT], tkC);
      const n = Math.max(3, Math.round(d / (U.uklad === "podkowa" ? 3.2 : 5))); for (let i = 0; i <= n; i++) flaga(q, x0 + (d * i) / n, gora + 1.5, zT, 2.3, i % 2 ? jasniej(U.tkanina, 0.55) : kolor(i % 4 ? BIEL : kb())); }
    for (const b of U.boki.filter((x) => x.st !== "N")) { const s = b.st === "E" ? 1 : -1, d = S + 6, xF = s * (hx + OD.koniec), g2 = b.rz * 0.8, y = 0.6 + b.rz * 0.4, xT = xF + s * (g2 + 0.15); for (const z of [-d / 2 - 0.06, d / 2 + 0.06]) q.t.quad([xF, 0, z], [xT, 0, z], [xT, y + 0.9, z], [xF, 0.75, z], tk); pasNapisu(g, xT, 0, y + 1.05, d, 1, U.tkanina, U.miasto, -s * Math.PI / 2); q.t.quad([xT, 0, -d / 2], [xT, 0, d / 2], [xT, y + 0.55, d / 2], [xT, y + 0.55, -d / 2], tkC);
      for (let i = 0; i <= 6; i++) flaga(q, xT, y + 1.5, -d / 2 + (d * i) / 6, 2.3, i % 2 ? jasniej(U.tkanina, 0.55) : kolor(BIEL)); }
  }
  if (U.uklad === "dwaBloki") { // podest między blokami: komentatorzy i goście pod namiotem
    const w = 7, h = 1.3, z0 = zF - 0.4, z1 = z0 - 4.2; q.b.box(0, h / 2, (z0 + z1) / 2, w, h, 4.2, tkC); q.b.box(0, h + 0.03, (z0 + z1) / 2, w + 0.1, 0.07, 4.3, kolor(DREWNO)); namiotEkspresowy(q, 0, h + 0.05, (z0 + z1) / 2, w - 0.4, 3.8, kolor(BIEL), tk, true); q.b.box(0, h + 0.42, z0 - 0.75, w - 1.6, 0.76, 0.6, kolor(BIEL)); for (let i = 0; i < 6; i++) siad(-2.3 + i * 0.92, h + 0.05, z0 - 1.5, 0.45, 0); for (let i = 0; i < 7; i++) siad(-2.7 + i * 0.9, h + 0.3, z0 - 2.7, 0.45, 0);
    for (let i = 0; i < 4; i++) q.rura([-w / 2 + (w * i) / 3, h, z0], [-w / 2 + (w * i) / 3, h + 1, z0], 0.045); q.rura([-w / 2, h + 1, z0], [w / 2, h + 1, z0], 0.045);
  }
  if (U.uklad === "rury") { // niska trybuna z rur: z tyłu siatka cieniująca, obok parasole i widzowie na piasku
    const b = N[0], d = b.dl ?? L, x0 = (b.przes ?? 0) - d / 2, k = [0x25543a, 0x23282d, 0x1f4e79][Math.floor(f() * 3)], yS = gora + 2.1; q.t.quad([x0, 0.1, zT - 0.1], [x0 + d, 0.1, zT - 0.1], [x0 + d, yS, zT - 0.1], [x0, yS, zT - 0.1], kolor(k)); for (let i = 0; i <= Math.round(d / 3); i++) { const x = x0 + (d * i) / Math.round(d / 3); q.rura([x, 0, zT - 0.06], [x, yS + 0.1, zT - 0.06], 0.05); } q.rura([x0, yS, zT - 0.06], [x0 + d, yS, zT - 0.06], 0.05);
    for (const s of [-1, 1]) { const od = s > 0 ? x0 + d : x0, wolne = hx + 2 - Math.abs(od); for (let i = 0; i < Math.floor(wolne / 2.2); i++) { const x = od + s * (1.6 + i * 2.2), z = zF - 0.6 - f() * 1.4, k1 = kolor(kb()); parasol(q, x + 0.6, ziemia(x, z), z - 0.5, 1.25, 2.1, k1, kolor(BIEL), 0.14, f() * 6.3); for (const e of [-0.45, 0.45]) { lezak(q, x + e, ziemia(x, z), z, 0, k1); siad(x + e, ziemia(x, z), z, 0.3, 0); } } }
  }
  if (U.uklad === "promenada") { // stopnie z betonu z drewnianymi siedziskami, nad nimi bulwar z balustradą, latarnie i pawilony
    const st = 4, w = L + 10, bet = kolor(0xbdb9ae), betC = kolor(0x9d998f), dr = kolor(DREWNO); for (let i = 0; i < st; i++) { const y = 0.42 * (i + 1), z = zF - i * 0.85; q.b.box(0, y / 2, z - 0.45, w, y, 0.9, i % 2 ? bet : betC); for (let k = 0; k < 6; k++) q.b.box(-w / 2 + (w * (k + 0.5)) / 6, y + 0.03, z - 0.28, w / 6 - 1.2, 0.06, 0.44, dr); for (let x = -w / 2 + 1; x < w / 2 - 1; x += 0.62) if (Math.abs(((x + w / 2) % (w / 6)) - w / 12) < w / 12 - 0.7) siad(x, y - 0.42, z - 0.42, 0.45, 0); }
    const yB = 0.42 * st, zB = zF - st * 0.85; q.b.box(0, yB / 2, zB - 3.2, w + 14, yB, 6.4, bet); for (let x = -w / 2 - 6; x <= w / 2 + 6; x += 1.6) q.rura([x, yB, zB - 0.25], [x, yB + 1.05, zB - 0.25], 0.045, kolor(BIEL)); for (const y of [0.35, 0.7, 1.05]) q.rura([-w / 2 - 6, yB + y, zB - 0.25], [w / 2 + 6, yB + y, zB - 0.25], 0.04, kolor(BIEL));
    for (let i = 0; i < 5; i++) { const x = -w / 2 + (w * i) / 4; q.rura([x, yB, zB - 1.1], [x, yB + 4.2, zB - 1.1], 0.1, kolor(CIEMNY)); q.b.box(x, yB + 4.35, zB - 1.1, 0.36, 0.34, 0.36, kolor(0xfff3d8)); } for (let i = 0; i < 9; i++) { const x = -w / 2 + 2 + i * ((w - 4) / 8) + (f() - 0.5) * 2; siad(x, yB, zB - 1.9, 0.45, 0); q.b.box(x, yB + 0.22, zB - 2, 1.6, 0.44, 0.45, dr); }
    for (const x of [-w * 0.3, w * 0.04, w * 0.33]) { const k = kolor(kb()), W = 4.6 + f() * 1.6; q.b.box(x, yB + 1.45, zB - 4.9, W, 2.9, 2.6, jasniej(kb(), 0.72)); q.b.box(x, yB + 3, zB - 4.9, W + 0.4, 0.16, 3, kolor(BIEL)); q.b.box(x, yB + 1.55, zB - 3.58, W - 1.2, 1.2, 0.06, kolor(0x22303a)); q.pasy([x - W / 2, yB + 2.3, zB - 2.6], [x + W / 2, yB + 2.3, zB - 2.6], [x + W / 2, yB + 2.8, zB - 3.6], [x - W / 2, yB + 2.8, zB - 3.6], 10, k, kolor(BIEL)); }
  }
  if (U.uklad === "kosze") { // bez trybun: dwa rzędy koszy, leżaki pod parasolami, parawany i namioty organizatora
    const n = Math.floor((L + 4) / 2.5); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { if (f() < (r ? 0.3 : 0.12)) continue; const x = -(L + 4) / 2 + 1.25 + i * 2.5 + (r ? 1.1 : 0) + (f() - 0.5) * 0.5, z = zF - 0.9 - r * 2.7 - f() * 0.4, ry = Math.atan2(-x, -z) * 0.55 + (f() - 0.5) * 0.24, k1 = kolor(kb()); if (f() < 0.7) { koszPlazowy(q, x, ziemia(x, z), z, ry, k1, kolor(BIEL)); for (const e of [-0.3, 0.3]) siad(x + e * Math.cos(ry), ziemia(x, z), z - e * Math.sin(ry) - 0.02, 0.47, ry); } else { parasol(q, x, ziemia(x, z), z - 0.75, 1.35, 2.15, k1, kolor(BIEL), 0.12, f() * 6.3); for (const e of [-0.5, 0.5]) { lezak(q, x + e, ziemia(x, z), z, ry, k1); siad(x + e, ziemia(x, z), z, 0.3, ry); } } }
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 9 + (f() - 0.5) * 3, z = zF - 8.4; namiotEkspresowy(q, x, ziemia(x, z), z, i === 1 ? 6 : 3, 3, i === 1 ? kolor(BIEL) : kolor(kb()), i === 1 ? tk : undefined, true); if (i === 1) q.b.box(x, ziemia(x, z) + 0.5, z + 1.2, 4.6, 1, 0.6, tkC); }
    for (let i = 0; i < 5; i++) { const x = -hx - 2 + ((L + 4) * i) / 4 + (f() - 0.5) * 3, z = zF - 6 - f() * 1.2, kk = [kolor(kb()), kolor(BIEL), kolor(kb()), kolor(0xf6d44d)]; parawan(q, x, z, x + 3.2, z - 0.4, ziemia(x, z), kk); }
  }
  // końce boiska bez trybun: barierki, widzowie na piasku, flagi
  for (const s of [-1, 1] as const) { if (U.boki.some((b) => b.st === (s > 0 ? "E" : "W"))) continue; const x = s * (hx + OD.koniec + 0.6); barierki(q, x, -hz * 0.92, x, hz * 0.7, ziemia); if (U.uklad === "jedenKoniec" || U.uklad === "zadaszona") { for (let i = 0; i < 3; i++) namiotEkspresowy(q, x + s * 3.4, ziemia(x, 0), -hz * 0.7 + i * 7, 4, 4, kolor(BIEL), i % 2 ? tk : kolor(BIEL)); } else for (let i = 0; i < 6; i++) { const z = -hz * 0.85 + i * (S * 0.26) * 0.6, xx = x + s * (1.4 + f() * 1.8), k1 = kolor(kb()); parasol(q, xx + s * 0.6, ziemia(xx, z), z, 1.25, 2.1, k1, kolor(BIEL), 0.13, f() * 6.3); lezak(q, xx, ziemia(xx, z), z + 0.5, -s * Math.PI / 2, k1); siad(xx, ziemia(xx, z), z + 0.5, 0.3, -s * Math.PI / 2); }
    for (let i = 0; i < 4; i++) flaga(q, x + s * 0.5, 0, -hz + (S * (i + 0.5)) / 4, 4.2, i % 2 ? kolor(U.tkanina) : kolor(BIEL), s); }
  if (U.swiatla === "wieze") for (const [x, z] of [[-(hx + 3.4), zF - 1.6], [hx + 3.4, zF - 1.6]] as const) wieza(q, sw, x, z, Math.max(9, gora + 5));
  if (U.swiatla === "dach") for (let i = 0; i < 8; i++) { const x = -hx + 1 + (L - 2) * (i / 7), y = gora + 2.2; q.b.box(x, y, zF - 0.2, 0.55, 0.34, 0.24, kolor(CIEMNY)); sw.quad([x - 0.22, y - 0.14, zF - 0.06], [x + 0.22, y - 0.14, zF - 0.06], [x + 0.22, y + 0.12, zF - 0.06], [x - 0.22, y + 0.12, zF - 0.06], kolor(0xffffff)); }
  q.wstaw(g, "arenaDodatki", lekka); if (!sw.pusta) { const m = new THREE.Mesh(sw.zbuduj(), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff3dc, emissiveIntensity: 1.8, side: THREE.DoubleSide })); m.name = "swiatlaAreny"; g.add(m); }
  return M;
}
/** Flaga na maszcie: `h` — wysokość drzewca nad `y`. */
function flaga(q: Bryly, x: number, y: number, z: number, h: number, k: THREE.Color, wzdluz = 0) {
  q.rura([x, y, z], [x, y + h, z], 0.06, kolor(0x8d949a)); const w = Math.min(1.5, h * 0.6), g = y + h - 0.05, d = g - Math.min(1.6, h * 0.42), n = 4, P = (i: number, v: number): V3 => { const s = i / n, f = Math.sin(s * 5 + x + z) * 0.07 * s; return wzdluz ? [x + f, v - s * 0.08, z + w * s] : [x + w * s, v - s * 0.08, z + f]; }; for (let i = 0; i < n; i++) q.t.quad(P(i, d), P(i + 1, d), P(i + 1, g), P(i, g), k);
}

/** Osłona ławek inna niż wiata z poliwęglanu: fotele zostają na miejscach (na nich siedzą rezerwowi), nad nimi płaski daszek z tkaniny, parasole albo nic. */
export function oslonLawki(lawki: THREE.Group[], U: PlanAreny | undefined, lekka: boolean) {
  if (!U || U.oslona === "wiata") return; const f = los(`${U.ziarno}#lawki`);
  for (const l of lawki) { let x0 = -3, x1 = 3; for (const m of [...l.children] as THREE.Mesh[]) { const n = (m.material as THREE.Material).name; if (n === "krzeslo") { m.geometry.computeBoundingBox(); x0 = m.geometry.boundingBox!.min.x - 0.35; x1 = m.geometry.boundingBox!.max.x + 0.35; } else l.remove(m); }
    const q = new Bryly(), plandeka = new Geo(), g = new THREE.Group(), k = kolor(U.tkanina), b = kolor(BIEL); g.name = "oslonaLawek";
    if (U.oslona === "daszek") { const n = 3, y0 = 2.12, y1 = 1.98, zP = -0.95, zT = 0.75; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; q.rura([x, 0, zP], [x, y0, zP], 0.045); q.rura([x, 0, zT], [x, y1, zT], 0.045); q.rura([x, y0, zP], [x, y1, zT], 0.04); } for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n; for (let j = 0; j < 4; j++) { const s = j / 4, e = (j + 1) / 4, z = (t: number) => zP - 0.12 + (zT - zP + 0.24) * t, y = (t: number) => y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 0.06 + 0.05; plandeka.quad([a, y(s), z(s)], [c, y(s), z(s)], [c, y(e), z(e)], [a, y(e), z(e)], i % 2 ? b : k); } } q.t.quad([x0, y0 - 0.14, zP - 0.12], [x1, y0 - 0.14, zP - 0.12], [x1, y0 + 0.05, zP - 0.12], [x0, y0 + 0.05, zP - 0.12], k); q.t.quad([x0, 0.35, zT], [x1, 0.35, zT], [x1, y1, zT], [x0, y1, zT], b); }
    else if (U.oslona === "parasole") for (let i = 0; i < 3; i++) parasol(q, x0 + ((x1 - x0) * (i + 0.5)) / 3, 0, 1.15, 1.0, 1.98, k, b, 0.1, -Math.PI / 2 + (f() - 0.5)); // za plecami: nie zasłaniają linii bocznej przed kamerą
    q.b.box((x0 + x1) / 2, 0.05, 0.02, x1 - x0, 0.1, 0.9, kolor(DREWNO)); q.wstaw(g, "oslonaLawek", lekka); if (!plandeka.pusta) { const m = new THREE.Mesh(plandeka.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.34, roughness: 0.7, side: THREE.DoubleSide, depthWrite: false })); m.name = "plandekaLawek"; m.renderOrder = 3; g.add(m); } // półprzezroczysta plandeka: widać rezerwowych i linię boczną
    l.add(g); }
}

/** Tablica: w dużych arenach ekran na wieży w rogu nad trybunami, w małych — niska, wolno stojąca przy linii (jak na finałach w Polsce). `g` — grupa z samą tablicą i jej słupami. */
export function ustawTablice(g: THREE.Group, U: PlanAreny | undefined, L: number, S: number, lekka: boolean) {
  if (!U || U.tablica === "slupy") { if (U && U.koniec < 0) { g.scale.x = -1; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.MeshStandardMaterial).emissiveMap) m.scale.x *= -1; }); } return; }
  const plyta: THREE.Object3D[] = []; for (const c of [...g.children]) { const t = (c as THREE.Mesh).geometry?.type; if (t === "CylinderGeometry") g.remove(c); else plyta.push(c); } if (!plyta.length) return; const s = plyta[0].position.clone(), kat = plyta[0].rotation.y, w = new THREE.Group(); for (const p of plyta) { p.position.sub(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), -kat); p.rotation.y = 0; w.add(p); } g.add(w);
  const q = new Bryly(), rz = U.boki[0]?.rz ?? 0, gora = 0.6 + rz * 0.4; if (U.tablica === "ekran") { const x = U.koniec * (L / 2 + 6.4), z = -(S / 2 + 6), y = gora + 2.6; w.scale.setScalar(1.35); w.position.set(x, y, z); w.rotation.y = Math.atan2(-x, -z); const n = Math.hypot(x, z), bx = z / n, bz = -x / n; for (const e of [-2.3, 2.3]) q.rura([x + bx * e, 0, z + bz * e], [x + bx * e, y + 1.3, z + bz * e], 0.14); q.rura([x + bx * -2.3, y - 1.4, z + bz * -2.3], [x + bx * 2.3, y - 1.4, z + bz * 2.3], 0.1); }
  else { const x = -U.koniec * (L * 0.5 + 3.8), z = -(S / 2 + 1.2); w.scale.setScalar(0.62); w.position.set(x, 1.35, z); w.rotation.y = Math.atan2(-x, -z); const n = Math.hypot(x, z), bx = z / n, bz = -x / n; for (const e of [-0.9, 0.9]) { q.rura([x + bx * e, 0, z + bz * e], [x + bx * e, 0.9, z + bz * e], 0.06, kolor(CIEMNY)); q.rura([x + bx * e, 0.05, z + bz * e], [x + bx * e - (x / n) * -0.6, 0.05, z + bz * e - (z / n) * -0.6], 0.06, kolor(CIEMNY)); } }
  q.wstaw(g, "stojakTablicy", lekka);
}
