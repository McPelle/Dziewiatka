// Bramkarz: ustawienie na dwusiecznej, reakcja i rzut w granicach fizyki (czas reakcji, krok, zasięg rąk), wyjścia do dośrodkowań
// i sam na sam, chwyt albo odbicie, wprowadzenie piłki (Przepis 12: najwyżej 8 s w rękach).
import { ileChwyt } from "../ruch/bramkarz";
import { CEL_NA_MECZ, SYTUACJE_NA_MECZ } from "../../../../src/engine/przepisyIfab/sytuacje";
import { wyjscieBramkarza } from "./polecenia";
import type { Gra, Zaw } from "./gra";
import { doPilki } from "./siBezPilki";
import { wprowadzenie } from "./siPilka";
import { BY, BZ, czasDo, H, HX, kl, lin, POLE_KARNE, POLE_KARNE_Z, rampa, STROJ, um, znak, type Strona } from "./model";
import { predkosc } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { wyskok } from "../../../../src/ui/mecz3d/rdzen/ciala";

/** Najszybszy rzut w bok [m/s] i zasięg rąk [m] ze środka ciała. MODEL (skok w bok 3,4–4,9 m/s po starcie z jednego kroku). */
/** karny: jak szybki jest rzut w dobrze wybraną stronę (wybrana wcześniej, więc z pełnym odbiciem) */ const RZUT_KARNY = 0.95;
const vRzutu = (z: Zaw) => lin(3, 4.4, 0.6 * um(z.u.ref) + 0.4 * um(z.u.skocz)), rece = (z: Zaw) => 0.86 + (z.wzrost - 185) * 0.009;

/** Ile metrów przed linią stoi, gdy piłka jest L metrów od bramki (z bliska skraca kąt). */
export const wyjscie = (L: number) => (L < 17 ? kl(1.5 + L * 0.1, 1.7, 3.2) : lin(3.2, 1.6, rampa(L, 17, 30))); // z daleka bliżej linii — opadający strzał nie przelobuje

type Parada = Extract<NonNullable<Zaw["a"]>, { r: "parada" }>;
/** Jaka obrona, gdy piłka za t sekund minie bramkarza dz metrów obok niego na wysokości y; null — krok dostawny, dopóki jest czas: rzut dopiero tak, żeby ręce były przy piłce na czas. Ta sama reguła zapowiada obrazowi ruch, który dopiero się zacznie. */
export function obrona11(g: Gra, z: Zaw, y: number, dz: number, t: number, trZ = z.c.p[1] + dz): Parada | null {
  const s = znak(dz) as 1 | -1, ad = Math.abs(dz), vR = vRzutu(z) * (g.wzn?.typ === "karny" ? (z.zgad && Math.abs(trZ) > 0.6 && znak(trZ) === z.zgad ? RZUT_KARNY : 0.74) : 1 / (1 + 0.3 * (skutecznosc(g, z) - 1))), potrz = Math.max(0, ad - rece(z) * 0.8) / Math.max(0.08, t - 0.06);
  if (y < 0.55 && ad > 0.3 && ad < 1.05 && t < 0.3 && !z.zgad) return { r: "parada", t: 0, koniec: 0.62, s, y, v: kl((ad - 0.55) / Math.max(0.1, t), 0.2, 2.4), tk: t, noga: true }; // niski strzał blisko ciała: noga, na rzut nie ma czasu
  return ad > 0.45 && (t < 0.44 || (potrz > vR * 0.92 && t < 0.62)) ? { r: "parada", t: 0, koniec: 0.95, s, y, v: kl(potrz, 0.6, vR), tk: t, przerzut: y > 1.6 && ad < 1.5 } : null;
}
/** Ile zabraknie rękom albo nodze do piłki, która w t sekundzie obrony minie ciało `bok` metrów obok na wysokości y; 0 — sięgnie (odcinek tułów–dłonie jak w rekceBramkarza). */
export function brakuje11(z: Zaw, a: Parada, t: number, bok: number, y: number): number {
  let ay: number, kz: number, ky: number, pr: number; if (a.noga) { ay = 0.75; kz = a.s * kl(t / 0.16, 0, 1) * 0.98; ky = 0.18; pr = 0.5; } else { const e = kl(t / 0.3, 0, 1); ay = lin(1, 0.5 + a.y * 0.3, e); kz = a.s * e * (rece(z) + 0.32); ky = lin(1.1, kl(a.y, 0.12, BY + 0.1), kl(t / 0.26, 0, 1)); pr = 0.33; } const uy = ky - ay, w = kl(((y - ay) * uy + bok * kz) / (uy * uy + kz * kz || 1), 0, 1); return Math.max(0, H(y - ay - uy * w, bok - kz * w) - pr);
}
/** skuteczność strzałów rywala tego bramkarza (strojenie całej gry × przewaga drużyny) */
const skutecznosc = (g: Gra, z: Zaw) => lin(STROJ.skut * g.przewaga[1 - z.sd], 1, 0.75 * rampa(g.strzal?.dg ?? 10, 13, 24));
export function ruchBramkarza(g: Gra, z: Zaw, dt: number) {
  const c = z.c, D = g.dr[z.sd], k = D.kier, gx = -HX * k, b = g.b, bp = b.p; if (z.a || z.stun > 0) return; if (g.trzyma === z && g.faza === "gra") { return wRekach(g, z); } skokPoPilke(g, z);
  if (g.faza !== "gra") { const m = g.cele.get(z.id); if (g.wzn?.kto === z) return; if (m) { const d = H(m[0] - c.p[0], m[1] - c.p[1]), sfg = g.faza === "wznowienie" && /^(wolny|rozny|karny)$/.test(g.wzn?.typ ?? ""); /* ustawił mur albo zaraz padnie strzał: wraca szybkim krokiem dostawnym i nie spuszcza piłki z oczu */ if (sfg && d > 0.25) { g.idz(z, m[0], m[1], d > 0.9 ? 3.2 : 1.9); g.patrz(z, 0.3); } else g.idz(z, m[0], m[1]); } else if (g.faza !== "gol") g.idz(z, gx + k * (g.posiada === z.sd ? 12 : 4), 0); else c.celV = 0; return; } if (g.wl === z) return;
  const v = predkosc(b), T = g.tor; // strzał: gdzie i kiedy piłka minie linię bramkarza
  if (!g.wl && -b.v[0] * k > 5 && v > 7 && g.ost !== z) {
    const lin0 = gx + k * Math.max(0.3, (c.p[0] - gx) * k + 0.15); let tr: { t: number; y: number; z: number } | null = null;
    for (let i = 1; i < 26; i++) { const x0 = T[(i - 1) * 4], x1 = T[i * 4]; if ((x1 - lin0) * k <= 0) { const u = (x0 - lin0) / (x0 - x1 || 1e-6), q = (n: number) => lin(T[(i - 1) * 4 + n], T[i * 4 + n], kl(u, 0, 1)); tr = { t: (i - 1 + kl(u, 0, 1)) * 0.1 - (g.t - g.torT), y: q(1), z: q(2) }; break; } }
    if (tr && Math.abs(tr.z) < BZ + 1 && tr.y < BY + 0.55) {
      if (z.proba !== -g.nrDotk) { z.proba = -g.nrDotk; const kar = g.wzn?.typ === "karny" || H(bp[0] - gx, bp[2]) < 12; z.tReak = g.tKop + 0.07 * (skutecznosc(g, z) - 1) + lin(0.31, 0.18, um(z.u.ref)) + Math.abs(g.los.g()) * 0.03 + (g.strzal ? 0 : 0.05) - rampa(16 - H(bp[0] - gx, bp[2]), 2, 9) * lin(0.05, 0.15, um(z.u.jeden)); z.zgad = 0; if (kar && g.wzn?.typ === "karny") { z.zgad = g.czl === z.sd && g.wyborBr ? g.wyborBr : g.los.n() < 0.86 ? (g.los.n() < 0.5 ? 1 : -1) : 0; z.tReak = g.tKop + 0.03 + (z.zgad ? 0 : 0.24); } }
      if (g.t < z.tReak) { c.celV = 0; return; } let cel = tr.z; if (z.zgad) cel = Math.abs(tr.z) > 0.6 && znak(tr.z) !== z.zgad ? z.zgad * 2.2 : tr.z; // karny: rzuca się w wybraną stronę
      const dz = cel - c.p[1], t = Math.max(0.03, tr.t); // krok dostawny, dopóki jest czas
      const ob = obrona11(g, z, tr.y, dz, t, tr.z); if (ob) { z.a = ob; c.h = [k, 0]; g.zd.push({ r: "parada", kto: z }); return; }
      g.idz(z, c.p[0], cel, kl(Math.abs(dz) / Math.max(0.1, t), 0.6, 3.6), 1); return;
    } }
  if (wyjscieBramkarza(g, z, 30, 1.7)) return; // przycisk WYJŚCIE
  const o = g.wl; if (!o && g.ost !== z && g.wPolu(z.prz.x, z.prz.z, z.sd)) { let ryw = 9; for (const q of g.dr[1 - z.sd].z) if (!q.poza) ryw = Math.min(ryw, q.prz.t); const wys = z.prz.y > 1.3, dal = Math.abs(z.prz.x - gx);
    if (wys && z.wyjscie?.[0] !== g.nrDotk) z.wyjscie = [g.nrDotk, dal < 8.5 && Math.abs(z.prz.z) < 9 && g.los.szansa(lin(0.25, 0.75, um(z.u.kom)) * rampa(9.5 - dal, 0, 3.5))]; // dośrodkowanie: tłok przed bramką, więc wychodzi tylko do pewnych piłek
    if (wys && z.wyjscie![1] && z.prz.t < 0.34 && g.odl(z, z.prz.x, z.prz.z) < 1.3 && ryw < z.prz.t + 0.35) { z.a = { r: "piastka", t: 0, kontakt: Math.max(0.05, z.prz.t), koniec: z.prz.t + 0.5, zrobione: false }; wyskok(z.c, z.u.skocz, kl((z.prz.y - z.wzrost / 100 - 0.25) * 6, 1.2, 3.2)); return; } /* w tłoku piąstkuje */ if (wys ? z.wyjscie![1] && z.prz.t < ryw + 0.22 /* do piłki, do której rywal dojdzie pierwszy, nie wychodzi: zostałby w połowie drogi */ : z.prz.t < ryw - 0.3 + lin(0.05, 0.4, um(z.u.ekscen)) && dal < 15.5 && Math.abs(z.prz.z) < 18) { g.idz(z, z.prz.x, z.prz.z, 9.8, 1); return; } } // piłka za obronę
  if (o && o.sd !== z.sd) { const od = H(o.c.p[0] - gx, o.c.p[1]), sam = od < 19 && g.na(z.sd).every((q) => q.br || H(q.c.p[0] - gx, q.c.p[1]) > od - 0.5 || g.odl(q, o.c.p[0], o.c.p[1]) > 4.5); if (sam) { const s = lin(0.5, 0.36, um(z.u.jeden)); g.idz(z, lin(o.c.p[0], gx, s), o.c.p[1] * (1 - s) * 0.94, od < 8 ? 3.4 : 6.4); const dp = g.odl(z, bp[0], bp[2]), odO = H(bp[0] - o.c.p[0], bp[2] - o.c.p[1]); if (dp < 1.7 && odO > 0.55 && g.los.szansa(0.25 + 0.4 * um(z.u.jeden))) { z.a = { r: "parada", t: 0, koniec: 0.9, s: znak(bp[2] - c.p[1]) as 1 | -1, y: 0.3, v: kl(Math.abs(bp[2] - c.p[1]) / 0.2, 0.3, 3.6) }; c.h = [k, 0]; } return; } } // sam na sam: skraca kąt, rzuca się pod nogi
  const L = H(bp[0] - gx, bp[2]) || 1, wy = g.posiada === z.sd ? kl(L * 0.22, 1.2, 20) : L > 45 ? 9 : wyjscie(L), x = gx + ((bp[0] - gx) / L) * wy, y = kl((bp[2] / L) * wy, -BZ + 0.35, BZ - 0.35), d = H(x - c.p[0], y - c.p[1]); g.idz(z, x, y, d < 0.25 ? 0 : kl(d * 1.6, 0.6, 5.5), L < 30 ? 0.7 : 0.25); void dt; void doPilki;
}

/** Wyskok do piłki, która za chwilę będzie nad wyciągniętymi rękami (dośrodkowanie, przelobowanie): szczyt lotu wypada na złapaniu. */
function skokPoPilke(g: Gra, z: Zaw) {
  const c = z.c, b = g.b; if (g.faza !== "gra" || c.y > 0 || (c.vy ?? 0) > 0 || b.p[1] < 1.5) return; const vx = b.v[0] - c.v[0], vz = b.v[2] - c.v[1], dx = b.p[0] - c.p[0], dz = b.p[2] - c.p[1], w2 = vx * vx + vz * vz; if (w2 < 1) return; const t = -(dx * vx + dz * vz) / w2; if (t < 0.12 || t > 0.3) return;
  const y = b.p[1] + b.v[1] * t - 4.9 * t * t, r = z.wzrost / 100; if (H(dx + vx * t, dz + vz * t) > 0.75 || y < r + 0.4 || y > r + 1) return; c.vy = Math.sqrt(19.6 * kl(y - r - 0.35, 0.12, 0.45));
}

/** Piłka przy rękach bramkarza: true — dotknął (koniec kontaktów w tym kroku). */
export function rekceBramkarza(g: Gra, z: Zaw, d: number): boolean {
  const b = g.b, c = z.c, y = b.p[1], k = g.dr[z.sd].kier; if (d > 2.7 || y > 3) return false; if (!(b.p[0] * -k > HX - POLE_KARNE - 0.1 && Math.abs(b.p[2]) < POLE_KARNE_Z)) return false;
  const a = z.a?.r === "parada" && !z.a.noga ? z.a : null, nog = z.a?.r === "parada" && z.a.noga ? z.a : null, odKolegi = g.ost?.sd === z.sd && g.ost !== z && !g.strzal; if (odKolegi && g.kopnal === g.ost && g.podawal) return false; // Przepis 12: celowego podania kolegi nie łapie
  if (z.a?.r === "piastka") { if (z.a.zrobione || d > 0.95 || y < 1.2 || y > z.wzrost / 100 + 0.75 + c.y) return false; z.a.zrobione = true; const bk = znak(b.p[2] - c.p[1] || g.los.g()), sl = 7 + 4 * um(z.u.sila) + g.los.n() * 2, kt = 0.35 + g.los.n() * 0.7; b.v = [k * Math.cos(kt) * sl, 3.4 + g.los.n() * 2, bk * Math.sin(kt) * sl]; b.w = [0, 0, 0]; b.ziemia = false; g.ost = z; g.kopnal = z; g.nrDotk++; g.torT = -1; g.strzal = null; g.wl = null; g.adresat = null; g.podawal = null; g.przedPodaniem = null; g.naSpalonym = []; z.cd = 0.4; g.zd.push({ r: "piastka", kto: z }); return true; }
  let ax = c.p[0], az = c.p[1], ay = 1.05, kx = ax + c.h[0] * 0.3, kz = az + c.h[1] * 0.3, ky = y > 1.2 ? Math.min(y, z.wzrost / 100 + 0.5 + c.y) : Math.max(y, 0.25);
  if (nog) { ay = 0.75; kz = az + nog.s * kl(nog.t / 0.16, 0, 1) * 0.98; kx = ax + c.h[0] * 0.25; ky = 0.18; }
  if (a) { const e = kl(a.t / 0.3, 0, 1); ay = lin(1, 0.5 + a.y * 0.3, e); kz = az + a.s * e * (rece(z) + 0.32); kx = ax + c.h[0] * 0.2; ky = lin(1.1, kl(a.y, 0.12, BY + 0.1), kl(a.t / 0.26, 0, 1)); }
  const ux = kx - ax, uy = ky - ay, uz = kz - az, uu = ux * ux + uy * uy + uz * uz || 1; let s = 0, od = 9; // odcinek tułów–dłonie kontra droga piłki w tej klatce (przy 30 m/s to pół metra)
  for (let i = 0; i < 4; i++) { const q = (i / 4) * 0.0167, X = b.p[0] - b.v[0] * q - ax, Y = y - b.v[1] * q - ay, Z = b.p[2] - b.v[2] * q - az, w = kl((X * ux + Y * uy + Z * uz) / uu, 0, 1), e = H(X - ux * w, Y - uy * w, Z - uz * w); if (e < od) { od = e; s = w; } }
  if (od > (a ? 0.33 : 0.5)) return false;
  const v = predkosc(b), strz = !!g.strzal && g.strzal.kto.sd !== z.sd; if (z.proba === g.nrDotk) return false; z.proba = g.nrDotk;
  if (strz) { g.strzalCelny(g.strzal!); z.st.ob++; }
  if (a && s > 0.86 && g.los.szansa(kl((v - 17) * 0.028 - 0.3 * um(z.u.ref), 0, 0.5))) { b.v = [b.v[0] * 0.8, b.v[1] + g.los.g(), b.v[2] + g.los.g() * 2]; g.torT = -1; return false; } // musnął końcami palców — piłka leci dalej
  if (!nog && g.los.szansa(kl(1.22 - v / 29 + 0.4 * (um(z.u.chwyt) - 0.5) - (a ? 0.32 : 0) - (y > 1.8 ? 0.12 : 0), 0.03, 0.97))) { if (!a) z.a = { r: "chwyt", t: 0, koniec: ileChwyt("11", y), niski: y < 0.7, wysoki: y > 1.7 }; chwyt(g, z); g.zd.push(strz ? { r: "obrona", kto: z, chwyt: true } : { r: "chwyt", kto: z }); if (g.seria) g.koniecSerii(true); return true; }
  const bok = a ? a.s : znak(b.p[2] - c.p[1]), sl = 0.12 + g.los.n() * 0.2; b.v = a && s > 0.38 && g.los.szansa(0.74) ? [-k * (2 + g.los.n() * 4), 1 + g.los.n() * 3, bok * (6 + g.los.n() * 6)] : [k * Math.abs(b.v[0]) * sl, 1 + g.los.n() * 3, bok * (4.5 + g.los.n() * 5)]; /* wyciągnięty jak struna zbija za linię — rożny */ b.ziemia = false; b.w = [0, 0, 0]; g.ost = z; g.nrDotk++; g.torT = -1; g.strzal = null; g.wl = null; g.adresat = null; g.podawal = null; g.przedPodaniem = null; z.cd = 0.35; g.naSpalonym = g.naSpalonym.filter(() => true); g.zd.push(strz ? { r: "obrona", kto: z, chwyt: false } : { r: "chwyt", kto: z }); if (g.seria) g.koniecSerii(true); return true;
}
export function chwyt(g: Gra, z: Zaw) { g.trzyma = z; g.wl = null; g.adresat = null; g.ost = z; g.nrDotk++; g.torT = -1; g.strzal = null; g.podawal = null; g.przedPodaniem = null; g.naSpalonym = []; z.trzymaOd = 0; g.posOd = g.posiada === z.sd ? g.posOd : g.t; g.posiada = z.sd; if (g.czl === z.sd && !g.tylko) g.ster = z; const prow = g.dr[z.sd].gole > g.dr[1 - z.sd].gole; z.zwleka = g.czl !== z.sd && g.los.szansa((CEL_NA_MECZ.bramkarz8s / SYTUACJE_NA_MECZ.zywo.bramkarzZPilka) * (prow ? 1 : 0.3) * kl(1.2 - um(z.u.dec), 0, 1)) ? 9 : prow && g.zegar > 75 * 60 ? 3 + 1.6 * g.los.n() : 0; } // prowadząca drużyna w końcówce trzyma piłkę dłużej (sędzia odlicza na palcach), rzadko ponad 8 s — częstość z modelu gry
function wRekach(g: Gra, z: Zaw) {
  const c = z.c, k = g.dr[z.sd].kier, gracz = g.czl === z.sd && g.ster === z; g.idz(z, kl(c.p[0] + k * 2, -HX + 2, HX - 2), c.p[1] * 0.9, Math.abs(c.p[0]) > HX - 11 ? 2.2 : 0); if (Math.abs(c.p[0]) < HX - POLE_KARNE + 2) c.celV = 0;
  if (z.trzymaOd > (gracz ? (g.pomoc === 2 ? 99 : 7.3) : z.zwleka ? z.zwleka + 1.1 : 1.1 + 1.6 * (1 - rampa(g.t - g.posOd, 0, 3)) )) wprowadzenie(g, z); void czasDo; void (0 as Strona);
}
