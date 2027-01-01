// Żywa nawierzchnia (grafika 4K) — spina mapę śladów, cząstki i odciski kołków z meczem 3D. Wszystko bierze się z obrazu, który i tak powstaje:
// kości stóp i ciał postaci, piłka, zdarzenia rdzenia i czas meczu; nic nie wpływa na grę i nie używa losowania. W powtórce mapa cofa się
// w dzienniku do chwili nagrania i idzie z nim do przodu (mapaSladow.ts), a cząstki i odciski zależą tylko od czasu — obraz jest ten sam.
//   trawa      źdźbła gną się pod butem i piłką w stronę nacisku i wstają (mokre wolniej), ślady korków, wyrwana darń po wślizgu, źdźbła, grudki, krople
//   sztuczna   włókno przygniecione krócej, czarny granulat spod korków i piłki
//   piasek     dołki i wały, wilgotny piasek spod wierzchu, smugi, piasek i pył
//   parkiet    mokre ślady potu po upadkach (schną albo znikają pod mopem), smugi gumy
import * as THREE from "three";
import type { Rig } from "../pilkarzModel";
import { naTelefonie } from "../../jakosc4k/pamiecKarty";
import { sluchajZdarzen3D } from "../zdarzenia3d";
import { zbudujCzastki, type Czastki } from "./czastki";
import { PUSTA_MAPA_NACISKU, uZywa } from "./glslNacisk";
import { MapaSladow, ZEGAR } from "./mapaSladow";
import { zbudujOdciskiKorkow, type OdciskiKorkow } from "./odciskiKorkow";
import { ozywOdbicie, ozywParkiet, ozywPiasek } from "./podlogi";

export type Nawierzchnia = "trawa" | "sztuczna" | "piasek" | "parkiet";
export interface OpcjeNawierzchni {
  renderer: THREE.WebGLRenderer; scena: THREE.Object3D; rodzaj: Nawierzchnia; lekka: boolean; /** półzasięg mapy [m] (x, z) */ zasieg: readonly [number, number];
  /** 0 sucho, 1 przemoczone */ mokro: number; snieg: number; szron: number; /** barwa darni w świetle sceny */ trawa?: THREE.Color; piasek?: THREE.Color; /** promień piłki w obrazie [m] */ rPilki: number;
}
export interface KlatkaNawierzchni { /** czas rdzenia [s] (w powtórce — czas nagrania) */ t: number; powtorka: boolean; kamera: THREE.PerspectiveCamera; pilka: THREE.Vector3; osoby: Iterable<{ id: string; g: THREE.Object3D; rig?: Rig | null }>; wysPx: number }
export interface ZywaNawierzchnia { klatka: (k: KlatkaNawierzchni) => void; mapa: MapaSladow; czastki: Czastki; odciski: OdciskiKorkow; /** mop albo ręcznik (parkiet) */ wytrzyj: (x0: number, z0: number, x1: number, z1: number, r: number) => void; zwolnij: () => void; /** pomiar: ms ostatniej klatki, wysłane bajty */ pomiar: { ms: number; bajty: number; odciski: number } }

/** `slad` — miejsce odcisku tego kroku (pięta x, z, przód x, z) albo null: jeszcze nieodbity */
interface Stopa { st: THREE.Object3D; pal: THREE.Object3D; lewa: boolean; dol: boolean; t0: number; slad: [number, number, number, number, boolean] | null }
interface Osoba { stopy: Stopa[]; mied: THREE.Object3D | null; plecy: THREE.Object3D | null; sk: number; px: number; pz: number; vx: number; vz: number; t: number; lezy: boolean; lx: number; lz: number; rig: Rig | null }
/** Ile trwałego śladu zostawia krok, do jakiej granicy sumują się same kroki i ile wyrywa wślizg (na 15 cm drogi). */
const TRWALE: Record<Nawierzchnia, { krok: number; granica: number; wslizg: number; granicaW: number; tau: number }> = {
  trawa: { krok: 0.018, granica: 0.17, wslizg: 0.27, granicaW: 0.72, tau: 2.6 }, sztuczna: { krok: 0.01, granica: 0.12, wslizg: 0.05, granicaW: 0.3, tau: 1.1 },
  piasek: { krok: 0.2, granica: 1, wslizg: 0.4, granicaW: 1, tau: 40 }, parkiet: { krok: 0, granica: 0, wslizg: 0.05, granicaW: 0.5, tau: 28 } };
const e = (o: THREE.Object3D) => o.matrixWorld.elements, kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
/** ułamek 0–1 stały dla miejsca i chwili (rzadkie zjawiska bez losowania) */ const hasz = (x: number, z: number, t: number) => { const q = Math.sin(x * 12.9898 + z * 78.233 + t * 37.719) * 43758.5453; return q - Math.floor(q); };

export function zywaNawierzchnia(o: OpcjeNawierzchni): ZywaNawierzchnia {
  const pias = o.rodzaj === "piasek", park = o.rodzaj === "parkiet", szt = o.rodzaj === "sztuczna", tr = o.rodzaj === "trawa", C = TRWALE[o.rodzaj], mokro = kl(o.mokro, 0, 1), miekko = tr ? mokro : 0;
  const tau = tr ? C.tau * (1 + 1.4 * mokro) : C.tau, rm = pias ? "piasek" : park ? "parkiet" : "trawa", zas: readonly [number, number] = pias ? [o.zasieg[0] - 2.5, o.zasieg[1] - 2.5] /* plaża: 3,5 m za linie zamiast 6 m — ślad ma więcej pikseli z tej samej pamięci */ : o.zasieg, mapa = new MapaSladow(rm, zas[0], zas[1], o.lekka ? (pias || park ? 1536 : 2048) : pias || park ? 2048 : naTelefonie(3072, 2048), { tau, dziennikB: o.lekka ? 2_500_000 : 5_000_000 });
  const tekst = () => { const t = new THREE.DataTexture(mapa.d, mapa.W, mapa.H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  const tex = tekst(), zrodlo = tekst(); tex.name = "mapaNacisku"; tex.needsUpdate = true; // `zrodlo` dzieli dane i nigdy nie idzie na kartę w całości — z niego kopiowane są zmienione prostokąty
  uZywa.uNac.value = tex; uZywa.uNacZ.value.set(zas[0], zas[1]); uZywa.uNacP.value.set(0, 1 / tau, 1, ZEGAR[rm].jedn);
  const czastki = zbudujCzastki(o.lekka ? 2048 : 4096), odciski = zbudujOdciskiKorkow(o.lekka ? 384 : 1024); o.scena.add(czastki.obiekt); if (tr || szt) o.scena.add(odciski.obiekt); czastki.ustawKolory({ trawa: o.trawa, piasek: o.piasek });
  if (pias || park) o.scena.traverse((x) => { const ms = x as THREE.Mesh; if (!ms.isMesh) return; if (x.name === "piasekBoiska") { ozywPiasek(ms, mapa.mx, !o.lekka); const k = (ms.material as THREE.MeshPhysicalMaterial).color; if (!o.piasek) czastki.ustawKolory({ piasek: new THREE.Color(0.86, 0.76, 0.58).lerp(k, k.r + k.g + k.b < 2.9 ? 1 : 0).multiply(new THREE.Color(0.74, 0.57, 0.38)) /* piasek w locie: strona w cieniu, wilgotny — ciemniejszy i cieplejszy od wierzchu */ }); } else if (x.name === "podlogaHali") ozywParkiet(ms); else if (x.name === "odbicieParkietu") ozywOdbicie(ms); });
  const osoby = new Map<string, Osoba>(), box = new THREE.Box2(), poz = new THREE.Vector2(), pomiar = { ms: 0, bajty: 0, odciski: 0 }; let ostT = -1, wPowt = false, pierwsza = true, okres = ZEGAR[rm].jedn * 256;
  const pil = { x: 0, y: 9, z: 0, vy: 0, t: -1, dol: false }; let nrPrz = 0;

  const wyslij = () => { const q = mapa.brudne; if (!q.length || tex.version === 0) return; pomiar.bajty = 0;
    if (pierwsza || q.length > 40) { tex.needsUpdate = true; pierwsza = false; pomiar.bajty = mapa.d.byteLength; q.length = 0; return; } // początek i skok powtórki (pod planszą): cała mapa naraz
    const n = Math.min(q.length, 6); for (let i = 0; i < n; i++) { const r = q[i]; box.min.set(r.x, r.y); box.max.set(r.x + r.w, r.y + r.h); o.renderer.copyTextureToTexture(zrodlo, tex, box, poz.set(r.x, r.y)); pomiar.bajty += r.w * r.h * 4; } q.splice(0, n); };

  const nowaOsoba = (id: string, g: THREE.Object3D, rig: Rig | null): Osoba | null => {
    const k = (n: string) => g.getObjectByName(n) ?? null, sl = k("foot_l"), sp = k("foot_r"), pl = k("ball_l"), pp = k("ball_r"), mied = k("pelvis"); if (!sl || !sp || !pl || !pp) return null;
    const wm = mied ? e(mied)[13] - e(g)[13] : 0, q: Osoba = { stopy: [sl, sp].map((st, i) => ({ st, pal: i ? pp : pl, lewa: !i, dol: true, t0: 0, slad: null })), mied, plecy: k("spine_03"), sk: wm > 0.75 ? kl(wm / 0.98, 0.7, 1.3) : 1, px: e(g)[12], pz: e(g)[14], vx: 0, vz: 0, t: -1, lezy: false, lx: 0, lz: 0, rig };
    osoby.set(id, q); return q; };

  /** Stopa na podłożu: odcisk na mapie i dołki kołków. `trwaly` — przy postawieniu (przy oderwaniu odnawia się tylko ugięcie). */
  const krok = (q: Osoba, s: Stopa, ax: number, az: number, bx: number, bz: number, przod: boolean, v: number, t: number, trwaly: boolean, slizg: number) => {
    const dx = bx - ax, dz = bz - az, dl = Math.hypot(dx, dz) || 1, kx = dx / dl, kz = dz / dl, sk = q.sk, x0 = przod ? ax + dx * 0.55 : ax - kx * 0.045 * sk, z0 = przod ? az + dz * 0.55 : az - kz * 0.045 * sk, x1 = bx + kx * 0.06 * sk, z1 = bz + kz * 0.06 * sk;
    const w = Math.min(1, v / 7), vl = Math.max(0.3, Math.hypot(q.vx, q.vz)), gx = kx * 0.65 + (q.vx / vl) * 0.6 * w, gz = kz * 0.65 + (q.vz / vl) * 0.6 * w, gl = Math.hypot(gx, gz) || 1, boso = !!q.rig && q.rig.but === null;
    if (pias) { mapa.odcisk({ x0: ax - kx * 0.045 * sk, z0: az - kz * 0.045 * sk, x1, z1, r0: 0.05 * sk, r1: 0.05 * sk, kx, kz, sila: (trwaly ? 0.03 + 0.024 * w : 0.018) * (1 - 0.35 * mokro), trwale: C.krok, granica: 1, stopa: s.lewa ? 1 : -1, przod }, t); pomiar.odciski++; return; } // bosa stopa: pięta, śródstopie, przodostopie i palce, w kierunku kroku
    if (park) { if (slizg > 0.1 || (v > 4.5 && hasz(ax, az, 0) < 0.12)) { mapa.odcisk({ x0: x0 - gx * 0.1, z0: z0 - gz * 0.1, x1, z1, r0: 0.018, r1: 0.03, kx, kz, sila: 0, trwale: 0.22 + 0.2 * w, granica: 0.6, szarp: 0.7 }, t); pomiar.odciski++; } return; } // smuga gumy przy hamowaniu
    const sn = o.snieg > 0.2 ? 6 : o.szron > 0.2 ? 3 : 1; mapa.odcisk({ x0, z0, x1, z1, r0: (przod ? 0.046 : 0.036) * sk, r1: 0.05 * sk, kx: gx / gl, kz: gz / gl, sila: 0.72 + 0.24 * w, trwale: trwaly ? C.krok * (1 + 2.2 * miekko) * sn * (0.7 + 0.6 * w) : 0, granica: Math.min(0.9, C.granica * (1 + 0.8 * miekko) * (sn > 1 ? 3.4 : 1)) + (slizg > 0.1 ? 0.25 : 0), szarp: slizg > 0.1 ? 0.6 : 0 }, t); pomiar.odciski++;
    const but = q.rig?.but; if (trwaly && but && !boso) odciski.dodaj({ x: ax - kx * 0.057 * sk, z: az - kz * 0.057 * sk, kx, kz, lewa: s.lewa, sila: szt ? 0.35 : 0.5 + 0.45 * miekko, skala: sk, model: but.model, przod }, t); };

  const pyl = (x: number, z: number, I: number, t: number, kx = 0, kz = 0) => { if (pias && mokro < 0.4) czastki.wyrzut({ rodzaj: 5, ile: 1 + Math.round(2 * I), x, y: 0.03, z, rozrzut: 0.12, kx, kz, v: 0.6 + I, vGora: 0.35, wachlarz: 0.6 }, t); };
  /** Krok w biegu: co leci spod buta. `odb` — odbicie (do tyłu), inaczej lądowanie (dookoła). */
  const spodStopy = (q: Osoba, x: number, z: number, I: number, odb: boolean, t: number) => {
    const v = Math.max(0.3, Math.hypot(q.vx, q.vz)), kx = -q.vx / v, kz = -q.vz / v, w = odb ? 0.22 : 0.9, P = (rodzaj: 0 | 1 | 2 | 3 | 4 | 6, ile: number, vv: number, vg: number) => czastki.wyrzut({ rodzaj, ile, x, y: 0.015, z, rozrzut: 0.05, kx, kz, v: vv, vGora: vg, wachlarz: w }, t);
    if (tr) { if (o.snieg > 0.2) P(6, 5 + 12 * I, 1 + I, 1 + I); else { if (odb && I > 0.15) P(0, 1 + 3.4 * I, 1.1 + 1.6 * I, 0.9 + 1.2 * I); if (odb && I > 0.55) P(1, (1.5 + 2 * miekko) * I * 1.4, 1.2 + 1.5 * I, 1 + 1.1 * I); } if (mokro > 0.15) P(2, (3 + 10 * I) * mokro, 1.1 + 1.6 * I, 0.8 + 1.1 * I); }
    else if (szt) { P(3, odb ? 4 + 13 * I : 3 + 7 * I, 0.7 + 1.1 * I, 0.8 + 0.9 * I); if (mokro > 0.15) P(2, (3 + 8 * I) * mokro, 1 + I, 0.8 + I); }
    else if (pias) { P(4, odb ? 6 + 26 * I : 4 + 9 * I, 1 + 1.9 * I, 0.8 + 1.5 * I); if (odb && I > 0.4) pyl(x, z, I * 0.5, t, kx, kz); } };

  const cialoNaZiemi = (q: Osoba, x: number, z: number, t: number, przyAkcji: boolean) => {
    const pl = q.plecy ? e(q.plecy) : null, px = pl ? pl[12] : x, pz = pl ? pl[14] : z;
    if (!q.lezy) { q.lezy = true; q.lx = x; q.lz = z; const v = Math.hypot(q.vx, q.vz), I = kl(v / 5, 0.25, 1);
      if (park) mapa.odcisk({ x0: x, z0: z, x1: px, z1: pz, r0: 0.13, r1: 0.16, kx: 0, kz: 0, sila: 0.5 * I, trwale: 0, granica: 0, szarp: 0.45 }, t);
      else mapa.odcisk({ x0: x, z0: z, x1: px, z1: pz, r0: 0.16, r1: 0.19, kx: 0, kz: 0, sila: pias ? 0.045 : 0.85, trwale: C.wslizg * 0.3 * (1 + miekko), granica: C.granicaW * 0.5, szarp: 0.35 }, t);
      if (przyAkcji) for (let i = 0; i < 3; i++) spodStopy(q, x + (px - x) * i * 0.5, z + (pz - z) * i * 0.5, 0.35 + 0.5 * I, i === 1, t); return; }
    const dx = x - q.lx, dz = z - q.lz, d = Math.hypot(dx, dz); if (d < 0.07 || d > 2) { if (d > 2) { q.lx = x; q.lz = z; } return; }
    const kx = dx / d, kz = dz / d, I = kl(d * 60 / 6, 0.2, 1); // wślizg: bruzda od nogi i biodra wzdłuż drogi ciała
    if (park) mapa.odcisk({ x0: q.lx, z0: q.lz, x1: x, z1: z, r0: 0.12, r1: 0.12, kx, kz, sila: 0.38, trwale: 0, granica: 0, szarp: 0.95 }, t); // pot ze stroju: smugi wzdłuż ślizgu
    else { mapa.odcisk({ x0: q.lx, z0: q.lz, x1: x, z1: z, r0: 0.15, r1: 0.15, kx, kz, sila: pias ? 0.05 : 0.96, trwale: C.wslizg * (1 + 0.5 * miekko) * Math.min(1.4, d / 0.15), granica: Math.min(0.8, C.granicaW * (1 + 0.2 * miekko)), szarp: pias ? 0.2 : 0.85 }, t);
      if (przyAkcji) { const W = (rodzaj: 0 | 1 | 2 | 3 | 4, ile: number, v: number, vg: number, sk = 1) => czastki.wyrzut({ rodzaj, ile, x, y: 0.03, z, rozrzut: 0.14, kx, kz, v, vGora: vg, wachlarz: 0.2, skala: sk }, t), n = Math.min(3, d / 0.12);
        if (tr) { if (o.snieg <= 0.2) { W(0, 4.5 * n, 2.4, 1.6); W(1, (1.6 + 2.5 * miekko) * n, 2.2, 1.5, 1.25); } W(2, 12 * n * mokro, 3.2, 1.7); } else if (szt) W(3, 13 * n, 2.2, 1.5); else { W(4, 22 * n, 2.6, 1.8, 1.2); pyl(x, z, 0.8, t, kx, kz); } } }
    pomiar.odciski++; q.lx = x; q.lz = z; void I; };

  const odZdarzen = sluchajZdarzen3D((z) => { try { if (ostT < 0 || wPowt) return;
    if (z.typ === "kopniecie" && (z.rodzaj === "strzal" || z.rodzaj === "wybicie" || z.rodzaj === "dlugie")) { const q = z.kto ? osoby.get(z.kto) : undefined, I = kl(z.sila, 0.4, 1), t = ostT; let kx = q?.vx ?? 1, kz = q?.vz ?? 0; const v = Math.hypot(kx, kz); if (v < 0.4) { kx = 1; kz = 0; } else { kx /= v; kz /= v; }
      const P = (rodzaj: 0 | 1 | 2 | 3 | 4, ile: number, vv: number, vg: number, sk = 1) => czastki.wyrzut({ rodzaj, ile, x: z.x, y: 0.02, z: z.z, rozrzut: 0.09, kx, kz, v: vv, vGora: vg, wachlarz: 0.3, skala: sk }, t);
      if (tr) { if (o.snieg <= 0.2) { P(0, 7 + 9 * I, 2.4 * I + 0.8, 1.9); P(1, 3 + 4 * I * (1 + miekko), 2.2 * I + 0.6, 1.7, 1.3); } P(2, 22 * I * mokro, 3, 1.9); } else if (szt) P(3, 16 + 22 * I, 2, 1.7); else if (pias) { P(4, 60 + 70 * I, 3.2, 2.5, 1.35); pyl(z.x, z.z, 1, t, kx, kz); }
      // noga podporowa: kołki wyrywają kawałek darni
      if (q && !park) { let s = q.stopy[0], bd = 9; for (const c of q.stopy) { const d = Math.hypot(e(c.st)[12] - z.x, e(c.st)[14] - z.z) - (c.dol ? 0.3 : 0); if (d < bd && d > -0.25) { bd = d; s = c; } } const a = e(s.st), b = e(s.pal); if (bd < 1.6) mapa.odcisk({ x0: a[12], z0: a[14], x1: b[12], z1: b[14], r0: 0.05, r1: 0.075, kx, kz, sila: pias ? 0.055 : 0.95, trwale: (tr ? 0.3 : 0.08) * I * (1 + 0.6 * miekko), granica: tr ? 0.62 : 0.3, szarp: 0.8 }, t); } }
  } catch { /* bez śladu */ } });

  const pilka = (p: THREE.Vector3, t: number, dt: number) => { const R = o.rPilki, y = p.y - R, vy = (y - pil.y) / dt, d = Math.hypot(p.x - pil.x, p.z - pil.z), v = d / dt; uZywa.uPilkaN.value.set(p.x, y, p.z, R);
    if (d < 3 && pil.t >= 0) { const dol = y < 0.035;
      if (dol && pil.vy < -1.6 && vy > pil.vy * 0.4) { const I = kl(-pil.vy / 9, 0.15, 1); // odbicie
        if (!park) { mapa.odcisk({ x0: p.x, z0: p.z, x1: p.x + 0.001, z1: p.z, r0: pias ? 0.085 : 0.07 + 0.03 * I, r1: pias ? 0.085 : 0.07 + 0.03 * I, kx: 0, kz: 0, sila: pias ? 0.018 + 0.03 * I : 0.6 + 0.3 * I, trwale: C.krok * 0.6 * I, granica: C.granica }, t); pomiar.odciski++; }
        const P = (rodzaj: 0 | 2 | 3 | 4 | 6, ile: number, vv: number, vg: number) => czastki.wyrzut({ rodzaj, ile, x: p.x, y: 0.01, z: p.z, rozrzut: 0.07, kx: 1, kz: 0, v: vv, vGora: vg, wachlarz: 1 }, t);
        if (tr) { if (o.snieg > 0.2) P(6, 14 * I, 1.2, 1.2); else if (I > 0.4) P(0, 4 * I, 0.9, 1); P(2, 26 * I * mokro, 1.6 + I, 1.3 + I); } else if (szt) { P(3, 14 + 30 * I, 0.9 + 0.7 * I, 1 + 1.1 * I); P(2, 16 * I * mokro, 1.4, 1.3); } else if (pias) { P(4, 16 + 34 * I, 1.1 + I, 1 + I); if (I > 0.4) pyl(p.x, p.z, I * 0.6, t); } }
      else if (dol && d > 0.02 && !park) { mapa.odcisk({ x0: pil.x, z0: pil.z, x1: p.x, z1: p.z, r0: pias ? 0.055 : 0.05, r1: pias ? 0.055 : 0.05, kx: (p.x - pil.x) / d, kz: (p.z - pil.z) / d, sila: pias ? 0.011 : 0.34 + 0.3 * Math.min(1, v / 14), trwale: pias ? 0.05 : C.krok * 0.06, granica: C.granica * 0.4 }, t); pomiar.odciski++;
        if (mokro > 0.3 && v > 5 && !pias) czastki.wyrzut({ rodzaj: 2, ile: 1 + 2 * Math.min(1, v / 18) * mokro, x: p.x, y: 0.02, z: p.z, rozrzut: 0.05, kx: (p.x - pil.x) / d, kz: (p.z - pil.z) / d, v: v * 0.25, vGora: 1.1, wachlarz: 0.12 }, t); // piłka zbiera wodę i sypie nią za sobą
        else if (pias && v > 4) czastki.wyrzut({ rodzaj: 4, ile: 2, x: p.x, y: 0.02, z: p.z, rozrzut: 0.05, kx: (p.x - pil.x) / d, kz: (p.z - pil.z) / d, v: v * 0.2, vGora: 0.9, wachlarz: 0.2 }, t); } }
    pil.vy = vy; pil.x = p.x; pil.y = y; pil.z = p.z; pil.t = t; };

  return {
    mapa, czastki, odciski, pomiar,
    wytrzyj: (x0, z0, x1, z1, r) => { mapa.wytrzyj(x0, z0, x1, z1, r, Math.max(0, ostT)); },
    klatka: (k) => { const p0 = performance.now(), t = k.t, dt = t - ostT; uZywa.uNacP.value.x = ((t % okres) + okres) % okres; czastki.czas(t, k.kamera, k.wysPx); if (tr || szt) odciski.czas(t, k.kamera, k.wysPx);
      if (k.powtorka) { if (!wPowt || dt < -1e-4) mapa.cofnij(t); wPowt = true; mapa.odtworz(t); uZywa.uPilkaN.value.set(k.pilka.x, k.pilka.y - o.rPilki, k.pilka.z, o.rPilki); }
      else { if (wPowt) { wPowt = false; mapa.odtworz(Infinity); for (const q of osoby.values()) { q.t = -1; q.lezy = false; for (const s of q.stopy) s.dol = true; } pil.t = -1; }
        if (ostT >= 0 && dt > 1e-4) { const dtk = Math.min(dt, 0.2); pilka(k.pilka, t, dtk); mapa.sprzataj(t, dtk);
          if (osoby.size > 24 && ((nrPrz = (nrPrz + 1) % 90) === 0)) for (const [id, q] of osoby) if (q.rig?.g && !q.rig.g.parent) osoby.delete(id);
          for (const { id, g, rig } of k.osoby) { if (!g.visible) continue; let q = osoby.get(id) ?? null; if (!q || q.rig !== (rig ?? null)) q = nowaOsoba(id, g, rig ?? null); if (!q) continue;
            const gx = e(g)[12], gz = e(g)[14], skok = Math.hypot(gx - q.px, gz - q.pz); if (q.t < 0 || skok > 2.5) { q.px = gx; q.pz = gz; q.t = t; for (const s of q.stopy) s.dol = true; continue; }
            const vx = (gx - q.px) / dtk, vz = (gz - q.pz) / dtk, prz = Math.hypot(vx - q.vx, vz - q.vz) / dtk, v = Math.hypot(vx, vz); q.vx += (vx - q.vx) * 0.6; q.vz += (vz - q.vz) * 0.6; q.px = gx; q.pz = gz; q.t = t; const y0 = e(g)[13], sk = q.sk;
            const przyAkcji = Math.hypot(gx - k.pilka.x, gz - k.pilka.z) < 17, I = kl((v - 2.2) / 5.5, 0, 1) * 0.75 + kl((prz - 4) / 9, 0, 1) * 0.45;
            for (const s of q.stopy) { const a = e(s.st), b = e(s.pal), hA = a[13] - 0.085 * sk - Math.min(0, y0), hB = b[13] - 0.022 * sk - Math.min(0, y0), h = Math.min(hA, hB), przod = hA > 0.05 && hB < 0.05;
              // jeden odcisk na krok, w środku podparcia (stopa w animacji potrafi się wtedy przesunąć o kilkanaście cm); do tej chwili trawę i tak zasłania but
              const odbij = () => { s.slad = [a[12], a[14], b[12], b[14], przod]; krok(q, s, a[12], a[14], b[12], b[14], przod, v, t, true, prz > 9 && v > 2.5 ? 1 : 0); };
              if (!s.dol && h < 0.024) { s.dol = true; s.t0 = t; s.slad = null; if (przyAkcji && I > 0.05) spodStopy(q, b[12], b[14], I, false, t); }
              else if (s.dol && h > 0.045) { s.dol = false; if (!s.slad) odbij(); else if (!pias && !park) krok(q, s, s.slad[0], s.slad[1], s.slad[2], s.slad[3], s.slad[4], v, t, false, 0); if (przyAkcji && I > 0.05) spodStopy(q, b[12], b[14], I, true, t); }
              else if (s.dol) { if (!s.slad) { if (t - s.t0 > 0.06) odbij(); } else { const sl = Math.hypot(b[12] - s.slad[2], b[14] - s.slad[3]); if (sl > (q.lezy ? 0.16 : 0.34) && sl < 1) { if (q.lezy && h < 0.05) { const w = s.slad; mapa.odcisk({ x0: w[2], z0: w[3], x1: b[12], z1: b[14], r0: 0.05, r1: 0.05, kx: (b[12] - w[2]) / sl, kz: (b[14] - w[3]) / sl, sila: pias ? 0.035 : 0.95, trwale: C.wslizg * 0.9, granica: C.granicaW, szarp: 0.6 }, t); pomiar.odciski++; } odbij(); } } } }
            if (q.mied) { const m = e(q.mied), hm = m[13] - Math.max(0, y0); if (hm < 0.44 * sk) cialoNaZiemi(q, m[12], m[14], t, przyAkcji); else if (q.lezy && hm > 0.55 * sk) { q.lezy = false; if (tr || szt) { const pl = q.plecy ? e(q.plecy) : m; mapa.odcisk({ x0: q.lx, z0: q.lz, x1: pl[12], z1: pl[14], r0: 0.15, r1: 0.16, kx: 0, kz: 0, sila: 0.8, trwale: 0, granica: 0 }, t); } } } } } }
      ostT = t; wyslij(); pomiar.ms = performance.now() - p0; },
    zwolnij: () => { odZdarzen(); if (uZywa.uNac.value === tex) { uZywa.uNac.value = PUSTA_MAPA_NACISKU; uZywa.uNacP.value.z = 0; uZywa.uPilkaN.value.y = 50; } for (const x of [czastki.obiekt, odciski.obiekt]) x.removeFromParent(); czastki.zwolnij(); odciski.zwolnij(); tex.dispose(); osoby.clear(); void okres; },
  };
}
