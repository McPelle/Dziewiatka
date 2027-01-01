// Kamera transmisji bez obrazu: prawdziwy silnik rozgrywa połowę, prawdziwy reżyser prowadzi kamerę, a tu liczy się, co widać na ekranie telefonu (iPhone Pro Max: 956 × 440, wcięcia 62 px po bokach i 21 px na dole).
import * as THREE from "three";
import { Rezyser } from "../../../src/ui/mecz3d/rdzen/rezyser";
import { Los } from "../silnik/gra/model";
import { nowySilnik, type Dyscyplina } from "../silnik/gra/silniki";
import { druzyny, wymiary } from "./test-dyscyplin-wejscie";

const W = 956, H = 440, ST = { l: 62, r: 62, b: 21 }, WYS = 1.84;
/** tarcze przycisków, drążek i mini-mapa: te same wzory co w obraz/SterowanieMeczu.tsx */
const D = Math.round(H * 0.15), Dg = Math.round(H * 0.18), Dd = Math.round(H * 0.112), s = Math.round(H * 0.134), cx = W - ST.r - Math.round(H * 0.25), cy = H - ST.b - Math.round(H * 0.25), xe = W - ST.r - Dd / 2 - 6;
const KOLA: [number, number, number][] = [[cx + s, cy, Dg / 2], [cx, cy + s, D / 2], [cx - s, cy, D / 2], [cx, cy - s, D / 2], [xe, cy - s * 1.38, Dd / 2], [xe, cy - s * 1.38 - Dd - Math.max(12, Math.round(H * 0.027)), Dd / 2]], DRAZEK: [number, number, number] = [ST.l + 113, H - ST.b - 110, 64];
const KAMERY = { futsal: { wys: 6.4, odl: 16.5, fovPoz: 26, wysPrzyBramce: 6.4, odlPrzyBramce: 16.5, fovPrzyBramce: 27 }, plaza: { wys: 7.4, odl: 23, fovPoz: 20.5, wysPrzyBramce: 7.4, odlPrzyBramce: 23, fovPrzyBramce: 21.5 } };
export interface WynikKamery { kadr: number[]; kadrSrodek: number[]; n: number; pilkaPoza: number; pilkaPodPrzyciskiem: number; pilkaPodDrazkiem: number; pilkaPodMapa: number; partnerzy: number[]; wolni: number; wolniWidac: number; szer: number[]; skok: number; /** którą krawędzią piłka wychodzi: lewo, prawo, góra, dół; oraz ile z tego wysoko nad ziemią i zaraz po wznowieniu */ krawedz: [number, number, number, number, number, number] }
export function kameraMeczu(d: Dyscyplina, nr: number, sek = 180): WynikKamery {
  wymiary(d); const los = new Los(900 + nr), g = nowySilnik({ mala: d === "11" ? undefined : d, ziarno: 77 + nr * 13, minuty: d === "11" ? 3 : 20, poziom: 1 }), mala = d !== "11", rez = new Rezyser(1, mala ? KAMERY[d as "futsal"] : undefined), k = new THREE.PerspectiveCamera(30, W / H, 0.3, 500), V = new THREE.Vector3(); rez.aspekt = W / H; druzyny(g, los); g.rozpocznij(0);
  const w: WynikKamery = { kadr: [], kadrSrodek: [], n: 0, pilkaPoza: 0, pilkaPodPrzyciskiem: 0, pilkaPodDrazkiem: 0, pilkaPodMapa: 0, partnerzy: [], wolni: 0, wolniWidac: 0, szer: [], skok: 0, krawedz: [0, 0, 0, 0, 0, 0] }, ek = (x: number, y: number, z: number): [number, number, number] => { V.set(x, y, z).project(k); return [(V.x + 1) * 0.5 * W, (1 - V.y) * 0.5 * H, V.z]; }; let ostX: number | null = null, ostV = 0, odW = 9;
  for (let i = 0; i < sek * 60; i++) {
    g.krok(1 / 60); g.zd.length = 0; if (g.faza === "gol" && g.tFazy > 1.2) g.rozpocznij((1 - g.golSd) as 0 | 1); const u = rez.krok({ pilka: [...g.b.p] as [number, number, number], vPilki: [...g.b.v] as [number, number, number], atak: 0 }, 1 / 60);
    if (ostX !== null && Math.abs(u.poz[0] - ostX) > 5) ostX = null; /* cięcie, nie ruch */ { const v = ostX === null ? ostV : (u.poz[0] - ostX) * 60; if (ostX !== null && i > 120) w.skok = Math.max(w.skok, Math.abs(v - ostV) * 60); ostX = u.poz[0]; ostV = v; }
    odW = g.faza === "gra" ? odW + 1 / 60 : 0; if (g.faza !== "gra" || i % 6) continue; k.fov = u.fov; k.position.set(...u.poz); k.lookAt(...u.cel); k.updateProjectionMatrix(); k.updateMatrixWorld(true); w.n++;
    const [bx, by, bz] = g.b.p, B = ek(bx, by, bz), poza = B[0] < 8 || B[0] > W - 8 || B[1] < 8 || B[1] > H - 8; if (poza) { w.pilkaPoza++; const q = w.krawedz; if (B[0] < 8) q[0]++; if (B[0] > W - 8) q[1]++; if (B[1] < 8) q[2]++; if (B[1] > H - 8) q[3]++; if (by > 2) q[4]++; if (odW < 1.5) q[5]++; } if (KOLA.some(([x, y, r]) => Math.hypot(B[0] - x, B[1] - y) < r + 4)) w.pilkaPodPrzyciskiem++; if (Math.hypot(B[0] - DRAZEK[0], B[1] - DRAZEK[1]) < DRAZEK[2]) w.pilkaPodDrazkiem++; if (Math.abs(B[0] - W / 2) < 53 && B[1] > H - ST.b - 8 - 68 && B[1] < H - ST.b - 8) w.pilkaPodMapa++;
    w.szer.push(2 * Math.tan((u.fov * Math.PI) / 360) * (W / H) * Math.hypot(u.poz[0] - u.cel[0], u.poz[1] - u.cel[1], u.poz[2] - u.cel[2])); let par = 0; const z0 = g.wl ?? null, sd = z0?.sd ?? g.posiada;
    for (const z of g.zaw) { if (z.poza) continue; const a = ek(z.c.p[0], 0, z.c.p[1]), b = ek(z.c.p[0], WYS + 0.025, z.c.p[1]), widac = a[0] > 12 && a[0] < W - 12 && a[1] < H - 6 && b[1] > 6; if (widac && !z.br) { const h = ((a[1] - b[1]) / H) * 100; w.kadr.push(h); if (Math.abs(a[0] - W / 2) < W * 0.25 && Math.abs(a[1] - H / 2) < H * 0.25) w.kadrSrodek.push(h); }
      if (z.sd === sd && z !== z0 && !z.br) { if (widac) par++; const o = Math.hypot(z.c.p[0] - bx, z.c.p[1] - bz), wolny = g.zaw.every((q) => q.sd === z.sd || q.poza || Math.hypot(q.c.p[0] - z.c.p[0], q.c.p[1] - z.c.p[1]) > 2.5); if (wolny && o < (mala ? 12 : 25)) { w.wolni++; if (widac) w.wolniWidac++; } } } w.partnerzy.push(par);
  } return w;
}

/** Piłka stoi w różnych miejscach boiska (także w narożnikach i przy liniach): gdzie jest na ekranie po 3 s. Zwraca miejsca poza bezpiecznym polem. */
export function miejscaKamery(d: Dyscyplina): { ile: number; zle: string[] } {
  wymiary(d); const mala = d !== "11", [HX, HZ] = d === "11" ? [52.5, 34] : d === "futsal" ? [20, 10] : [18, 13.5], k = new THREE.PerspectiveCamera(30, W / H, 0.3, 500), V = new THREE.Vector3(), zle: string[] = []; let ile = 0;
  for (const fx of [-1, -0.75, -0.4, 0.1, 0.4, 0.75, 1]) for (const fz of [-1, -0.6, 0, 0.6, 0.85, 1]) { const rez = new Rezyser(1, mala ? KAMERY[d as "futsal"] : undefined); rez.aspekt = W / H; const b: [number, number, number] = [fx * (HX - 0.2), 0.11, fz * (HZ - 0.2)]; let u = rez.krok({ pilka: b, vPilki: [0, 0, 0], atak: 0 }, 1 / 60); for (let i = 0; i < 180; i++) u = rez.krok({ pilka: b, vPilki: [0, 0, 0], atak: 0 }, 1 / 60);
    k.fov = u.fov; k.position.set(...u.poz); k.lookAt(...u.cel); k.updateProjectionMatrix(); k.updateMatrixWorld(true); V.set(...b).project(k); const x = (V.x + 1) * 0.5, y = (1 - V.y) * 0.5; ile++; if (x < 0.04 || x > 0.96 || y < 0.05 || y > (mala ? 0.95 : 0.86) || KOLA.some(([a, c, r]) => Math.hypot(x * W - a, y * H - c) < r)) zle.push(`(${b[0].toFixed(0)}, ${b[2].toFixed(0)}) → ${Math.round(x * 100)}%, ${Math.round(y * 100)}%`); }
  return { ile, zle };
}
