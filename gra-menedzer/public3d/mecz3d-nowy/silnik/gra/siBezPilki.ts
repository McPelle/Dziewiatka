// SI bez piłki: blok drużyny (linia obrony, długość, szerokość — z taktyki silnika), krycie wg zagrożenia, doskok i asekuracja,
// kontrpressing, wychodzenie na pozycję, wbiegnięcia za linię obrony, miejsca przy stałych fragmentach.
import { krokRogu } from "./rogi";
import { zacznijSzczupak } from "../ruch/wybor";
import type { Dru, Gra, Zaw } from "./gra";
import { przeszkadza, przedRzucajacym } from "./aut";
import { czasDo, H, HX, HZ, kl, KOLO, lin, POLE_KARNE, POLE_KARNE_Z, rampa, STROJ, um, wartosc, znak, type P2, type Strona } from "./model";
import { pozoruje } from "./pozorny";

/** Blok z silnika (engine/silnikSymulacja: BlokDruzyny) — metry od własnej bramki. */
export interface Blok { linia: number; pressing: number; dlugosc: number; szerokosc: number; intensywnosc: number; pulapka: boolean }

export function ruchBezPilki(g: Gra, D: Dru) {
  if (g.faza === "gol") return radosc(g, D); if (g.faza === "koniec") { for (const z of D.z) if (!z.poza) z.c.celV = Math.min(z.c.celV, 1.2); return; }
  const ma = g.posiada === D.sd, pola = krokRogu(g, D.sd, D.z.filter((z) => !z.poza && !z.br && !g.steruje(z) && z !== g.wl && z !== g.trzyma && z.stun <= 0 && (!z.a || z.a.r === "zwod")));
  if (g.faza !== "gra") return naWznowienie(g, D, pola, ma); if (g.seria) { for (const z of pola) g.wSerii(z); return; }
  wyborDoskoku(g, D, ma); if (!ma) blokiWslizgiem(g, D);
  if (g.wl || g.trzyma) { if (ma) atak(g, D, pola); else obrona(g, D, pola); } else { wolnaPilka(g, D, pola, ma); }
}

/** Ile miejsca i czasu zostawia obrona drużyny D: strojenie gry × przewaga rywala (model wyniku). */
const luz = (g: Gra, D: Dru) => STROJ.luz * Math.min(2.2, g.przewaga[1 - D.sd] / Math.sqrt(g.przewaga[D.sd]));
/** Miejsce zawodnika w bloku (układ świata). */
export function miejsce(g: Gra, D: Dru, z: Zaw, ma: boolean): P2 {
  const k = D.kier, bx = g.bs[0] * k, bz = g.bs[1] * k, gx = kl(bx + HX, 0, 2 * HX), bl = D.blok; let gl: number, w: number;
  if (ma) {
    const L = kl(gx - 31, 15, 61), F = Math.min(D.spal + HX - lin(4, 1.2, rampa(D.spal, 28, 42)), Math.max(gx + 15 + 9 * D.styl.kontra * (1 - rampa(g.t - g.posOd, 3, 7)), 57)), skrz = Math.abs(z.bok) > 0.5, stronaP = z.bok * bz > 0; let q = z.gl; if (z.linia === 1 && skrz) q += gx > 42 ? (stronaP ? 0.3 : 0.14) : 0.06; if (z.linia === 2) q += 0.16 * rampa(gx, 66, 84);
    gl = L + kl(q, 0, 1) * Math.max(8, F - L); w = z.bok * (skrz ? 30.5 : 25) * (1 + 0.13 * D.styl.szerokosc) + (skrz ? bz * 0.06 : bz * 0.3); if (gx > 82 && z.linia === 3 && skrz && !stronaP) w *= 0.45; // przeciwny skrzydłowy schodzi w pole karne
  } else {
    let L = kl(bl.linia + (gx - 56) * 0.46, 8, bl.linia + 9); if (g.wl && g.wl.sd !== D.sd && gx < 72 && gx > 30) L -= 4.5 * (1 - g.presja(g.wl)); L = Math.min(L, Math.max(5.5, gx - 7)); /* nikt nie naciska na piłkę — linia się cofa */ if (gx < 24) L = Math.min(L, 3.5 + gx * 0.42); const len = kl(bl.dlugosc, 24, 38) * lin(0.66, 1, rampa(gx, 18, 45));
    const A = g.czl !== null && g.czl !== D.sd ? g.adapt : null; if (A) L = Math.max(5.5, L - 4.5 * A.glebiej);
    gl = L + z.gl * len; if (z.linia === 3) gl = Math.max(gl, kl(gx + 3, 30, 52)); w = z.bok * bl.szerokosc * 0.55 * lin(0.7, 1, rampa(gx, 15, 40)) + kl(bz * 0.5, -15, 15) + (A ? A.bok * k * 4.2 : 0); // obrona przesuwa się na stronę, którą gracz atakuje najczęściej
  }
  return [(gl - HX) * k, kl(w, -HZ + 1.2, HZ - 1.2) * k];
}

/** Kto doskakuje, kto asekuruje — z histerezą, żeby się nie zmieniali co chwilę. */
export function wyborDoskoku(g: Gra, D: Dru, ma: boolean) {
  const o = g.wl ?? g.trzyma, k = D.kier, zawody = D.z.filter((z) => !z.poza && !z.br && z.stun < 0.3); if (ma && o) { D.press = D.aseku = null; return; }
  const koszt = (z: Zaw) => { let q: number; if (o) { const x = o.c.p[0] + o.c.v[0] * 0.4, y = o.c.p[1] + o.c.v[1] * 0.4; q = czasDo(z.c, x, y) + (z.c.p[0] * k > o.c.p[0] * k + 0.8 ? 0.8 : 0); } else q = z.prz.t - (z === g.adresat ? 0.5 : 0); return q - (z === D.press ? 0.28 : 0); };
  let a: Zaw | null = null, qa = 1e9, b: Zaw | null = null, qb = 1e9; for (const z of zawody) { const q = koszt(z); if (q < qa) { b = a; qb = qa; a = z; qa = q; } else if (q < qb) { b = z; qb = q; } }
  D.press = a; D.aseku = b;
}

function wolnaPilka(g: Gra, D: Dru, pola: Zaw[], ma: boolean) {
  const R = g.dr[1 - D.sd], adr = g.adresat && g.adresat.sd === D.sd ? g.adresat : null, spozn = (z: Zaw) => z.prz.t > (R.press?.prz.t ?? 9) + 1.4;
  if (ma) atak(g, D, pola.filter((z) => z !== adr && z !== D.press)); else obrona(g, D, pola.filter((z) => z !== D.press));
  for (const z of pola) if (z === adr || (z === D.press && (!adr || z.prz.t < adr.prz.t - 0.25 || !ma))) doPilki(g, z, spozn(z));
  const wal = walkaWGorze(g, D, pola, ma); for (const z of wal) if (z !== adr && z !== D.press) doPilki(g, z);
}
/** Kto jeszcze idzie do piłki górnej: obrońcy, którzy zdążą w miejsce główki (dwóch najbliższych), i drugi atakujący tuż obok. */
function walkaWGorze(g: Gra, D: Dru, pola: Zaw[], ma: boolean): Zaw[] {
  const T = g.tor; if (g.b.p[1] < 1.4 && T[3 * 4 + 1] < 1.6) return []; let i0 = -1; for (let i = 1; i < 26; i++) { const y = T[i * 4 + 1]; if (y > 1.6 && y < 2.45 && T[i * 4 + 1] < T[(i - 1) * 4 + 1]) { i0 = i; break; } if (i > 2 && y < 1.2) break; } if (i0 < 0) return []; const x = T[i0 * 4], w = T[i0 * 4 + 2], t = i0 * 0.1 - (g.t - g.torT);
  return pola.filter((z) => g.odl(z, x, w) < (ma ? 2.5 : 7)).map((z) => ({ z, q: czasDo(z.c, x, w, 0.05) })).filter((o) => o.q < t + 0.25).sort((a, b) => a.q - b.q).slice(0, ma ? 1 : 2).map((o) => o.z);
}
/** Bieg na spotkanie piłki: tyle tempa, ile trzeba, w ostatnich metrach zwolnienie; w górze — miejsce i chwila wyskoku. */
export function doPilki(g: Gra, z: Zaw, spokojnie = false) {
  if (zacznijSzczupak(g, z, "11", HX)) return; const T = g.tor, wys = zasiegGlowy(z); let i0 = -1; // pierwszy punkt toru w zasięgu głowy, zanim piłka spadnie do nóg
  for (let i = 1; i < 26; i++) { const y = T[i * 4 + 1]; if (y > 1.5 && y < wys) { i0 = i; break; } if (y < 1.2) break; }
  if (i0 > 0) { const x = T[i0 * 4], y = T[i0 * 4 + 1], w = T[i0 * 4 + 2], t = i0 * 0.1 - (g.t - g.torT); if (czasDo(z.c, x, w) <= t + 0.18) { const d = H(x - z.c.p[0], w - z.c.p[1]); g.idz(z, x, w, kl(d / Math.max(0.12, t), 1.2, 9.6), 1); if (d < 1.1 && t < 0.5) g.wyskocz(z, Math.max(0.02, t), y, null); return; } }
  const p = z.prz, d = H(p.x - z.c.p[0], p.z - z.c.p[1]); g.idz(z, p.x, p.z, spokojnie ? kl(2 + d * 0.3, 2, 5) : d < 0.4 ? 1 : kl(d / Math.max(0.15, p.t - 0.05), 2.4, 9.9), spokojnie ? 0.35 : 1);
}
export const zasiegGlowy = (z: Zaw) => z.wzrost / 100 + 0.02 + lin(0.32, 0.6, um(z.u.skocz));

// ——— atak ———
function atak(g: Gra, D: Dru, pola: Zaw[]) {
  const k = D.kier, o = g.wl ?? g.trzyma ?? g.adresat, bx = g.b.p[0] * k, nieprz = (1 - D.sd) as Strona, spok = o ? g.najblizszy(o.c.p[0], o.c.p[1], nieprz).d : 9;
  for (const z of pola) z.pole = null; if (o && g.faza === "gra" && bx > 25 - 9 * STROJ.skrzydla && Math.abs(g.b.p[2]) > 11 - 2 * STROJ.skrzydla) wPole(g, D, o, pola);
  if (g.strzal && !g.wl && g.strzal.kto.sd === D.sd) { for (const z of pola) { const x = z.c.p[0] * k; if (z.linia >= 2 && x > HX - 27) g.idz(z, (HX - 5.5) * k, kl(z.c.p[1] * 0.45, -5, 5) + Math.sin(z.wzrost) * 1.2, 9.4); else g.idz(z, ...miejsce(g, D, z, true)); } return; } // dobitka: za strzałem idzie się do końca
  const pomoc = o && !o.br && g.faza === "gra" ? wsparcie(g, D, o, pola.filter((z) => !z.pole)) : null;
  for (const z of pola) {
    const c = z.c, w2 = pomoc?.get(z); if (w2) { const d = H(w2[0] - c.p[0], w2[1] - c.p[1]); g.idz(z, w2[0], w2[1], d < 0.8 ? 0 : kl(1.2 + d * 0.7, 1.2, spok < 2.5 ? 8 : 6.4), spok < 2.5 ? 0.6 : 0.4); continue; }
    if (z.pole && !z.bieg) { const [px, pz] = z.pole, zw = g.wl && !g.wl.a ? 5 : 0, X = Math.min(px * k - zw, Math.max(D.spal - 0.4, c.p[0] * k)) * k, d = H(X - c.p[0], pz - c.p[1]); g.idz(z, X, pz + (zw ? Math.sin(g.t * 1.9 + z.wzrost) * 0.8 : 0), d > 7 ? 8.6 : d > 1.2 ? 4.8 : 1.6); continue; } // czeka na granicy, rusza z dośrodkowaniem
    if (z.bieg && pozoruje(g, z, 3.2)) continue; if (z.bieg) { const lin0 = D.spal - 0.35 + (z.bieg.wcz ?? 0); if (o === g.wl && g.wl && z.linia > 1 && c.p[0] * k > lin0 - 0.3 && z.bieg.x * k > lin0 + 3 && (z.bieg.do -= 0.25) < g.t) { z.bieg = null; continue; } const x = o === g.wl && g.wl ? Math.min(z.bieg.x * k, Math.max(lin0, c.p[0] * k)) : z.bieg.x * k; g.idz(z, x * k, z.bieg.z, 9.8, 0.9); continue; } // do podania trzyma linię spalonego
    let [x, w] = miejsce(g, D, z, true); const dp = g.odl(z, g.b.p[0], g.b.p[2]);
    // wbiegnięcie za obronę: podający ma czas, zawodnik jest przy linii i ma tempo
    if (g.wl && z.linia >= 2 && spok > 1.4 && bx > -22 && c.p[0] * k > D.spal - 11 && c.p[0] * k < D.spal - (D.spal > 30 ? 0 : 1.8) && D.spal < HX - 7 && dp < 40 && g.los.szansa((0.02 + 0.045 * um(z.u.ust) * (z.linia === 3 ? 1.5 : 0.7)) * STROJ.biegi)) { const dal = kl(D.spal + 9 + g.los.n() * 7, 0, HX - 4); z.bieg = { x: dal * k, z: kl(c.p[1] * 0.72 + g.los.g() * 3, -HZ + 3, HZ - 3), do: g.t + 2.1, wcz: Math.max(0, g.los.g() * lin(1.9, 0.8, um(z.u.ust))) }; /* czasem rusza za wcześnie — spalony */ g.licz("~bieg"); g.podglad?.push(`BIEG ${z.sd ? "G" : "D"} ${z.slot} z ax ${(c.p[0] * k).toFixed(0)} do ${dal.toFixed(0)} linia ${D.spal.toFixed(0)} piłka ax ${bx.toFixed(0)} odl ${dp.toFixed(0)}`); continue; }
    // obieg: boczny obrońca wychodzi za skrzydłowego z piłką, wzdłuż linii bocznej
    if (g.wl && z.linia === 1 && Math.abs(z.bok) > 0.5 && z.bok * k * g.b.p[2] > 0 && Math.abs(g.b.p[2]) > 10 && bx > -12 && bx < 40 && c.p[0] * k > bx - 20 && spok > 1.4 && g.los.szansa((0.012 + 0.03 * um(z.u.prac)) * STROJ.biegi)) { z.bieg = { x: Math.min(HX - 6, bx + 15) * k, z: znak(g.b.p[2]) * (Math.abs(g.b.p[2]) > 24 ? 21 : HZ - 3.5), do: g.t + 3.2 }; continue; }
    if (dp < 42 && g.t > z.szuka.do) z.szuka = szukajMiejsca(g, D, z, x, w); x += z.szuka.dx; w += z.szuka.dz; x = Math.min(x * k, D.spal - 0.6) * k;
    if (o && o !== z) { const d = H(o.c.p[0] - x, o.c.p[1] - w); if (d < 7) { const q = (7 - d) / (d || 1); x += (x - o.c.p[0]) * q; w += (w - o.c.p[1]) * q; } } // nie wchodzi koledze pod nogi
    [x, w] = g.gladko(z, x, w); const d = H(x - c.p[0], w - c.p[1]), goni = z.linia >= 2 && bx > 0 && c.p[0] * k < bx - 4 && x * k > c.p[0] * k + 3; g.idz(z, x, w, goni && d > 4 ? 6.4 + 2.2 * STROJ.wsparcie * rampa(bx, 0, 18) : undefined); // kontra: pomocnicy dołączają sprintem
  }
}
/** Piłka na skrzydle pod polem karnym: napastnicy i nabiegający pomocnicy dzielą się miejscami — bliższy słupek, środek, dalszy słupek, przed pole. */
function wPole(g: Gra, D: Dru, o: Zaw, pola: Zaw[]) {
  const k = D.kier, s = znak(g.b.p[2]), M: P2[] = [[47.3, 2.4 * s], [43, -0.8 * s], [46.2, -5.4 * s], [36.5, 3.5 * s]], l = pola.filter((z) => z !== o && !z.bieg && (z.linia === 3 || (z.linia === 2 && (Math.abs(z.bok) < 0.5 ? z.gl > 0.4 : z.bok * k * s < 0)))).sort((a, b) => b.c.p[0] * k + (b.linia === 3 ? 6 : 0) - a.c.p[0] * k - (a.linia === 3 ? 6 : 0)).slice(0, 4);
  for (const [x, w] of M) { let n = -1, d = 1e9; l.forEach((z, i) => { const q = H(x - z.c.p[0] * k, w - z.c.p[1]); if (q < d) { d = q; n = i; } }); if (n < 0) return; const z = l.splice(n, 1)[0]; if (d < 34) z.pole = [x * k, w]; }
}
/** Podejście do gry: jeden kolega pokazuje się z tyłu lub z boku (bezpieczne wyjście), drugi przed piłką — 8–14 m, poza cieniem rywali. */
function wsparcie(g: Gra, D: Dru, o: Zaw, pola: Zaw[]): Map<Zaw, P2> {
  const k = D.kier, R = g.dr[1 - D.sd], ox = o.c.p[0] + o.c.v[0] * 0.4, oz = o.c.p[1] + o.c.v[1] * 0.4, wy = new Map<Zaw, P2>(), l = pola.filter((z) => !z.bieg && z !== o && g.odl(z, ox, oz) < 25).map((z) => ({ z, d: g.odl(z, ox, oz) - (z.pomoc && z.pomoc.do > g.t - 0.2 && z.pomoc.komu === o.id ? 3.5 : 0) + (z.linia === 1 && Math.abs(z.bok) < 0.5 ? 4 : z.linia === 3 ? (Math.abs(z.bok) < 0.5 ? 9 : 4) : 0) })).sort((a, b) => a.d - b.d);
  for (const przod of [false, true]) {
    const i = l.findIndex(({ z }) => (przod ? z.linia >= 2 && z.c.p[0] * k > ox * k - 9 : z.c.p[0] * k < ox * k + 7)); if (i < 0) continue; const z = l.splice(i, 1)[0].z;
    if (!z.pomoc || z.pomoc.do < g.t || z.pomoc.komu !== o.id) {
      let naj = -9, bx = 0, bz = 0; for (let a = 0; a < 12; a++) for (const r of [8.5, 13]) { const kx = Math.cos((a * Math.PI) / 6) * r, kz = Math.sin((a * Math.PI) / 6) * r; if (przod ? kx < -1 : kx > 3.5) continue; const X = ox + kx * k, W = oz + kz; if (Math.abs(X) > HX - 1.5 || Math.abs(W) > HZ - 1.2 || (X * k > D.spal - 0.3 && X * k > 0)) continue; let wol = 7, lp = 1;
        for (const q of R.z) { if (q.poza) continue; const qx = q.c.p[0] + q.c.v[0] * 0.5, qz = q.c.p[1] + q.c.v[1] * 0.5; wol = Math.min(wol, H(qx - X, qz - W)); const t = kl(((qx - ox) * kx * k + (qz - oz) * kz) / (r * r), 0.1, 1); lp = Math.min(lp, H(qx - ox - kx * k * t, qz - oz - kz * t) / (0.7 + r * t * 0.12)); }
        let tlok = 9; for (const q of D.z) if (q !== z && q !== o && !q.poza) tlok = Math.min(tlok, H(q.c.p[0] - X, q.c.p[1] - W)); const m = miejsce(g, D, z, true), s = kl(lp, 0, 1) * 0.55 + (wol / 7) * 0.4 + wartosc(X * k, W) * 2 - g.odl(z, X, W) * 0.02 - H(m[0] - X, m[1] - W) * 0.006 - (tlok < 5 ? (5 - tlok) * 0.07 : 0) - (z.pomoc && z.pomoc.komu === o.id ? H(kx * k - z.pomoc.dx, kz - z.pomoc.dz) * 0.018 : 0); if (s > naj) { naj = s; bx = kx * k; bz = kz; } }
      if (naj < -5) continue; z.pomoc = { komu: o.id, dx: bx, dz: bz, do: g.t + 1 + g.los.n() * 0.7 };
    }
    wy.set(z, [kl(ox + z.pomoc.dx, -HX + 1.5, HX - 1.5), kl(oz + z.pomoc.dz, -HZ + 1.2, HZ - 1.2)]);
  }
  return wy;
}
/** Wyjście na pozycję: kilka miejsc wokół slotu — z dala od rywali, z czystą linią podania i bliżej bramki. */
function szukajMiejsca(g: Gra, D: Dru, z: Zaw, x: number, w: number): Zaw["szuka"] {
  const k = D.kier, R = g.dr[1 - D.sd], o = g.wl ?? g.trzyma, r = z.linia === 1 ? 4 : 6.5; let naj = -9, dx = 0, dz = 0; const op = um(z.u.ust);
  for (const [a, b] of [[z.szuka.dx, z.szuka.dz], [0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.8], [r * 0.7, -r * 0.8], [-r * 0.8, r * 0.7], [-r * 0.8, -r * 0.7]] as P2[]) {
    const X = kl(x + a, -HX + 2, HX - 2), W = kl(w + b, -HZ + 1.5, HZ - 1.5); let wol = 9, lp = 1; for (const q of R.z) { if (q.poza) continue; wol = Math.min(wol, H(q.c.p[0] + q.c.v[0] * 0.5 - X, q.c.p[1] + q.c.v[1] * 0.5 - W)); if (o) { const vx = X - o.c.p[0], vz = W - o.c.p[1], L = H(vx, vz) || 1, t = kl(((q.c.p[0] - o.c.p[0]) * vx + (q.c.p[1] - o.c.p[1]) * vz) / (L * L), 0.05, 1); lp = Math.min(lp, H(q.c.p[0] - o.c.p[0] - vx * t, q.c.p[1] - o.c.p[1] - vz * t) / (0.8 + L * t * 0.11)); } }
    const s = Math.min(wol, 7) * 0.09 * (0.6 + op) + kl(lp, 0, 1) * 0.45 + wartosc(X * k, W) * 3 - H(a, b) * 0.012 + (a === z.szuka.dx && b === z.szuka.dz ? 0.17 : 0) + g.los.n() * 0.05; if (s > naj) { naj = s; dx = X - x; dz = W - w; }
  }
  return { dx, dz, do: g.t + 1.1 + g.los.n() * 0.9 };
}

// ——— obrona ———
function obrona(g: Gra, D: Dru, pola: Zaw[]) {
  const k = D.kier, R = g.dr[1 - D.sd], o = g.wl ?? null, tr = g.trzyma, bx = g.b.p[0] * k, gx = bx + HX, bl = D.blok, kontr = g.t - g.posOd < 4.5 && bl.intensywnosc > 0.35, wolni = pola.slice(); const poz = new Map<Zaw, P2>(); for (const z of pola) { poz.set(z, miejsce(g, D, z, false)); z.kryje = null; }
  // krycie: najgroźniejsi rywale po kolei dostają najbliższego wolnego obrońcę
  const grozni = R.z.filter((q) => !q.poza && !q.br && q !== o).map((q) => ({ q, w: wartosc(q.c.p[0] * R.kier + Math.max(0, q.c.v[0] * R.kier) * 0.7, q.c.p[1]) })).filter((a) => a.q.c.p[0] * k < bx + 20).sort((a, b) => b.w - a.w);
  for (const { q, w } of grozni) { let naj: Zaw | null = null, nd = w > 0.05 ? 17 : 12; for (const z of wolni) { if (z === D.press || (z === D.aseku && o)) continue; const p = poz.get(z)!, d = H(p[0] - q.c.p[0], p[1] - q.c.p[1]) * 0.65 + g.odl(z, q.c.p[0], q.c.p[1]) * 0.35 + (z.linia === 3 ? 7 : 0) - (z.linia === 1 && w > 0.04 ? 2 : 0); if (d < nd) { nd = d; naj = z; } } if (naj) { naj.kryje = q.id; wolni.splice(wolni.indexOf(naj), 1); } }
  for (const z of pola) {
    if (o && z === D.press) { doskok(g, D, z, o, gx < bl.pressing + 7 || kontr || gx < 45); continue; }
    if (o && z === D.aseku && gx < bl.pressing + 12) { const ux = -HX * k - o.c.p[0], uz = -o.c.p[1] * 0.8, n = H(ux, uz) || 1, s = (gx < 25 ? 3.4 : 5) * (g.czl !== null && g.czl !== D.sd ? 1 - 0.42 * g.adapt.podwaja : 1); g.idz(z, o.c.p[0] + o.c.v[0] * 0.35 + (ux / n) * s, o.c.p[1] + o.c.v[1] * 0.35 + (uz / n) * s, g.odl(z, o.c.p[0], o.c.p[1]) > 9 ? 8.8 : undefined); continue; }
    let [x, w] = poz.get(z)!; const q = z.kryje ? g.po.get(z.kryje)! : null, c = z.c; let v: number | undefined;
    if (q) { // krycie ze spóźnieniem: ruch rywala widzi co chwilę, między spojrzeniami zakłada, że biegnie jak przedtem
      let m = z.widzi; if (!m || m.id !== q.id || g.t >= m.do) m = z.widzi = { id: q.id, x: q.c.p[0], z: q.c.p[1], vx: q.c.v[0], vz: q.c.v[1], t: g.t, do: g.t + (lin(0.75, 0.3, um(z.u.kryc) * 0.6 + um(z.u.ust) * 0.4) * (0.6 + 0.8 * g.los.n())) * (0.6 + 0.6 * luz(g, D)) };
      const qp: P2 = [m.x + m.vx * (g.t - m.t), m.z + m.vz * (g.t - m.t)], qv: P2 = [m.vx, m.vz], T = wartosc(qp[0] * R.kier, qp[1]), ux = -HX * k - qp[0], uz = -qp[1], n = H(ux, uz) || 1, s = (lin(2.2, 0.95, rampa(T, 0.03, 0.1)) + 0.8 * luz(g, D)) * (g.pressing && g.czl === D.sd ? 0.45 : 1), ciasno = g.pressing && g.czl === D.sd && g.odl(z, g.b.p[0], g.b.p[2]) < 26, wg = ciasno ? 0.95 : lin(0.42, 0.94, rampa(T + 0.02 * um(z.u.kryc), 0.028, 0.085)) * (1 - 0.12 * luz(g, D)), X = qp[0] + qv[0] * 0.35 + (ux / n) * s, W = qp[1] + qv[1] * 0.35 + (uz / n) * s; x = lin(x, X, wg); w = lin(w, W, wg); const d = H(x - c.p[0], w - c.p[1]), vq = H(qv[0], qv[1]); if (wg > 0.6 && (vq > 4 || d > 4)) v = kl(vq + d * 1.1, 2, 9.6); }
    if (z.linia === 1 && gx > 26) { const lk = poz.get(z)![0] * k; if (x * k < lk + 6) { x = Math.min(x * k, lk) * k; if (x * k > lk - 1.5) x = lk * k; } } // linia obrony trzyma równo; za rywalem dopiero, gdy ją minie
    if (c.p[0] * k > bx + 1.5 && z.linia < 3 && gx < 70) v = z.linia === 1 ? 9.2 : 9 - 1.5 * luz(g, D); if (!q && z.linia >= 2 && gx < 62) v = Math.min(v ?? 9, (z.linia === 3 ? 6.4 : z.gl > 0.6 ? 6.8 : 7.6) - STROJ.powrot * (z.linia === 3 ? 1.6 : 1.2)); // ofensywni zawodnicy wracają truchtem, nie sprintem // za linią piłki — wraca sprintem
    if (v === undefined) [x, w] = g.gladko(z, x, w); else z.gl2 = undefined;
    if (tr) { const d = H(tr.c.p[0] - x, tr.c.p[1] - w); if (tr.br && d < 9) x = tr.c.p[0] + -k * 0 + (x - tr.c.p[0]) * (9 / (d || 1)); }
    g.idz(z, x, w, v);
  }
}
/** Blok wślizgiem: noga rywala już idzie do piłki (strzał albo dośrodkowanie), obrońca jest blisko toru i zdąży się położyć. */
function blokiWslizgiem(g: Gra, D: Dru) {
  const o = g.wl, a = o?.a; if (!o || o.sd === D.sd || a?.r !== "kop" || a.zrobione || !a.plan || !/^(strzal|technicznie|dosrodkowanie)$/.test(a.plan.typ)) return; const za = a.kontakt - a.t; if (za > 0.3 || za < 0.1) return;
  const bx = g.b.p[0], bz = g.b.p[2], cx = a.plan.cel[0] - bx, cz = a.plan.cel[2] - bz, n = H(cx, cz) || 1;
  for (const z of D.z) { if (z.br || z.poza || z.blokKop === a || !g.wolny(z) || g.steruje(z)) continue; const px = z.c.p[0] - bx, pz = z.c.p[1] - bz, w = (px * cx + pz * cz) / n, bok = Math.abs(px * cz - pz * cx) / n; if (w < 0.8 || w > 4.2 || bok > 2.1 || bok < 0.3) continue; z.blokKop = a;
    if (g.los.szansa(0.14 + 0.2 * um(z.u.odb) + 0.12 * um(z.u.agr))) { g.wslizgBlok(z, bx + (cx / n) * (w + 0.3), bz + (cz / n) * (w + 0.3)); return; } }
}
/** Doskok: dobieg od strony własnej bramki, ustawienie na dystans, odbiór gdy piłka jest odsłonięta. */
export function doskok(g: Gra, D: Dru, z: Zaw, o: Zaw, ostro: boolean) {
  const k = D.kier, c = z.c, od = g.odl(z, o.c.p[0], o.c.p[1]), ux = -HX * k - o.c.p[0], uz = -o.c.p[1] * 0.75, n = H(ux, uz) || 1, gracz = g.czl === D.sd, I = gracz ? 0.75 : lin(0.55, 1, g.o.poziom), wPolu = g.wPolu(o.c.p[0], o.c.p[1], D.sd);
  if (gracz && !g.tylko && g.reczny && g.ster && g.ster !== z && g.odl(g.ster, o.c.p[0], o.c.p[1]) < 8 && !wPolu) { g.idz(z, o.c.p[0] + (ux / n) * 4.5, o.c.p[1] + (uz / n) * 4.5); return; } // gracz sam pressuje — kolega asekuruje
  if (!ostro) { g.idz(z, o.c.p[0] + (ux / n) * 6.5, o.c.p[1] + (uz / n) * 6.5); return; }
  const dpb = H(g.b.p[0] - c.p[0], g.b.p[2] - c.p[1]), vo = H(o.c.v[0], o.c.v[1]), odO = H(g.b.p[0] - o.c.p[0], g.b.p[2] - o.c.p[1]), odsl = rampa(odO, 0.55, 1.05), atak = odsl > 0.45 || (vo < 1.6 && o.trzymaOd > 1.2), le = kl(od * 0.11, 0.05, 0.65), st = od > 4 ? 2.1 : atak ? 0.95 : (wPolu ? 1.2 : 1.6) + 0.5 * luz(g, D) - (g.t % 4 < 1.3 * STROJ.ostro ? 0.6 : 0); /* co pewien czas doskakuje */ g.idz(z, o.c.p[0] + o.c.v[0] * le + (ux / n) * st, o.c.p[1] + o.c.v[1] * le + (uz / n) * st, od > 3.6 ? 9.6 : vo + (atak ? 2.2 : 0.9) + od * 0.4, od > 7 ? 0.75 : 1); // na dystans, bark w bark dopiero gdy piłka ucieknie od nogi
  if (z.tDec > 0 || !g.wolny(z)) return; const zGory = (o.c.p[0] - c.p[0]) * (-HX * k - o.c.p[0]) > 0 ? 0 : 1; // z której strony
  if (dpb < 1.3) { const p = 0.12 + 0.2 * STROJ.ostro + 0.5 * odsl + 0.3 * (um(z.u.odb) - um(o.u.dryb)) + 0.12 * um(z.u.agr) - (o.a?.r === "zwod" ? 0.12 : 0) + (D.aseku && g.odl(D.aseku, o.c.p[0], o.c.p[1]) < 6 ? 0.1 : 0) - (wPolu ? 0.1 : 0); z.tDec = 0.26; if (g.los.szansa(kl(p * I, 0.03, 0.8))) { g.odbierz(z); z.tDec = lin(1.1, 0.6, um(z.u.dec)); } }
  else if (dpb < 2.4 && vo > 3.8 && !wPolu && dpb < od - 0.1 + (zGory ? 0.35 : 0) && (zGory || odsl > 0.35) && g.los.szansa((zGory ? 0.1 : 0.07) + 0.1 * um(z.u.agr))) { g.wslizg(z); z.tDec = 1.6; } /* minięty goni albo piłka uciekła rywalowi: ostatnia szansa to wślizg */
}

// ——— stałe fragmenty i po golu ———
function naWznowienie(g: Gra, D: Dru, pola: Zaw[], ma: boolean) {
  const w = g.wzn, n = g.nast, typ = w?.typ ?? n?.typ, bx = w?.x ?? n?.x ?? 0, bz = w?.z ?? n?.z ?? 0, k = D.kier; if (g.seria) { for (const z of pola) { const c = g.cele.get(z.id); if (c && z !== w?.kto) g.idz(z, c[0], c[1]); } return; }
  const przy = typ === "aut" && !ma ? przeszkadza(g, pola, k, bx, bz) : null;
  for (const z of pola) {
    if (z === w?.kto) continue; if (z === przy) { const m = przedRzucajacym(k, bx, bz), d = H(m[0] - z.c.p[0], m[1] - z.c.p[1]); g.idz(z, m[0], m[1], d > 3 ? 4.8 : d > 0.4 ? 2.4 : 0, 0.3); if (d < 3) g.patrz(z, 0.2); continue; } const c = g.cele.get(z.id); if (c) { const d = H(c[0] - z.c.p[0], c[1] - z.c.p[1]), rusza = w && typ === "rozny" && g.t - w.od > 0.5; g.idz(z, c[0] + (rusza ? Math.sin(g.t * 2.1 + z.wzrost) * 1.3 : 0), c[1] + (rusza ? Math.cos(g.t * 1.7 + z.u.agr) * 1.3 : 0), z.bieg && typ === "rozny" ? 6.6 /* rusza na swoje miejsce ze schematu */ : d > 6 ? 5.5 : d > 0.8 ? 2.6 : rusza ? 1.8 : 0); continue; } // walka o miejsce w polu karnym
    let [x, y] = miejsce(g, D, z, ma); if (typ === "aut" && Math.abs(bx - x) < 22) { const blisko = kl(1 - Math.abs(bx - x) / 24, 0, 1) * 0.55; y = lin(y, bz * 0.8, blisko); if (!ma) { const q = g.najblizszy(x, y, (1 - D.sd) as Strona, w?.kto, false); if (q.z && q.d < 9) { x = q.z.c.p[0] - k * 1.1; y = q.z.c.p[1]; } } }
    const min = typ === "aut" ? 2.2 : KOLO + 0.2; if (!ma && typ !== "odBramki") { const d = H(x - bx, y - bz); if (d < min) { x = bx + ((x - bx) / (d || 1)) * min; y = bz + ((y - bz) / (d || 1)) * min; } } // odległość od piłki (Przepisy 13, 15, 17)
    if (typ === "odBramki" && !ma) { const X = x * -k; if (X > HX - POLE_KARNE - 1 && Math.abs(y) < POLE_KARNE_Z + 1) x = -k * (HX - POLE_KARNE - 1.5); if (x * k > HX - POLE_KARNE - 1.5) x = k * (HX - POLE_KARNE - 1.5); } // Przepis 16
    if (z.c.p[0] * k > D.spal && ma && typ !== "aut") x = Math.min(x * k, D.spal - 0.5) * k; g.idz(z, x, y);
  }
}
export function radosc(g: Gra, D: Dru) {
  const s = g.golKto, k = D.kier; for (const z of D.z) { if (z.poza || (z.a && z.a.r !== "zwod")) continue; const c = z.c;
    if (D.sd !== g.golSd || !s) { if (z.br) { c.celV = 0; continue; } const x = (-1.2 - (1 - z.gl) * 22) * k; if (g.tFazy > 1.6) g.idz(z, x, z.bok * 25 * k, 1.5); else c.celV = 0; continue; } // rywale wracają ze spuszczonymi głowami
    if (z === s) { const q = g.celRadosci; if (g.tFazy < (q && Math.abs(q[0]) > HX ? 2.8 : 2)) g.idz(z, q ? q[0] : (HX - 5) * k, q ? q[1] : znak(c.p[1] || 1) * (HZ - 5), q && H(q[0] - c.p[0], q[1] - c.p[1]) < 6 ? 3.6 : 7.2); else c.celV = 0; continue; }
    if (z.br) { c.celV = 0; continue; } const i = D.z.indexOf(z), a = i * 1.15; if (z.linia > 1 || i % 2) { const x = s.c.p[0] + Math.cos(a) * 1.5, y = s.c.p[1] + Math.sin(a) * 1.5; g.idz(z, x, y, H(x - c.p[0], y - c.p[1]) > 2 ? 6.8 : 0); } else g.idz(z, -8 * k, z.bok * 20 * k, 2); }
}
