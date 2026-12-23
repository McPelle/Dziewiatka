// Boisko bez przeglądarki (łatka 1.11.1): odtwarza minutę meczu z planu (mechanika/plan) tymi samymi modułami co Mecz3D —
// ustawienie bez piłki (mechanika/ustawienie), bramkarz (mechanika/bramkarz), tor piłki z fizyki (fizykaPilki.zagraj + wolna
// piłka cannon-es przy strzale na bramkę). Uproszczony ruch postaci (prędkość maks. i przyspieszenie) — do pomiarów taktyki,
// fizyki i kosztu w testerze; scena 3D używa silnika ruchu 1.7 (ruch3d/sterowanie).
import * as THREE from "three";
import type { PunktAkcji } from "../../src/engine/meczNaZywo";
import { nowyUstawiacz, type CelUstawienia, type ZawodnikUkladu, type Sd } from "../../src/ui/three/mechanika/ustawienie";
import { ustawienieBramkarza } from "../../src/ui/three/mechanika/bramkarz";
import type { PlanMinuty } from "../../src/ui/three/mechanika/plan";
import type { ProfilTaktyki } from "../../src/ui/three/mechanika/taktyka";
import { naTorze, R_PILKI, WolnaPilka, zagraj, type ParametryFizyki } from "../../src/ui/three/fizykaPilki";
import { rotacja3D } from "../../src/engine/silnikSymulacja/fizykaZagran";
import { celGolaX, celGolaZ, czasZagrania, wysGola } from "../../src/ui/three/mechanika/plan";

export const DL = 105, SZ = 68, MX = 1.05, MY = 0.68;
/** Scena (połowa 1): x silnika → metry sceny. */
export const PX = (x: number) => (x / 100 - 0.5) * DL, PZ = (y: number) => (y / 100 - 0.5) * SZ;

export interface Pomiar {
  klatki: number;
  /** średnia głębokość obrońców (m od własnej bramki) w fazie bronienia, wg drużyny */ glebObr: Record<Sd, { suma: number; n: number }>;
  /** odbiory na połowie rywala z pressującym w promieniu 5 m (wg drużyny odbierającej) */ odbioryPress: Record<Sd, number>;
  /** klatki z ≥ 2 pressującymi na połowie rywala */ pressKlatki: Record<Sd, number>;
  /** maks. prędkość postaci [m/s] */ vMax: number;
  hash: number;
}
export const nowyPomiar = (): Pomiar => ({ klatki: 0, glebObr: { dom: { suma: 0, n: 0 }, gosc: { suma: 0, n: 0 } }, odbioryPress: { dom: 0, gosc: 0 }, pressKlatki: { dom: 0, gosc: 0 }, vMax: 0, hash: 2166136261 });
const mieszaj = (pm: Pomiar, v: number) => { pm.hash = Math.imul(pm.hash ^ (Math.round(v * 100) | 0), 16777619) >>> 0; };

export class Boisko {
  poz = new Map<string, { x: number; y: number; vx: number; vy: number }>();
  ustawiacz = nowyUstawiacz(); cele = new Map<string, CelUstawienia>();
  pilka = { x: 50, y: 50 }; atak: Sd = "dom"; odZmiany = 99; czas = 0; presja: Record<Sd, number> = { dom: -99, gosc: -99 };
  constructor(public uklad: ZawodnikUkladu[]) {
    for (const u of uklad) this.poz.set(u.id, { x: u.sd === "dom" ? u.d * 0.48 : 100 - u.d * 0.48, y: u.sd === "dom" ? u.l : 100 - u.l, vx: 0, vy: 0 });
  }
  /** Odtwarza sekwencję minuty z krokiem dt (s). */
  minuta(sek: readonly PunktAkcji[], plan: PlanMinuty, prof: Record<Sd, ProfilTaktyki>, sd: (id?: string) => Sd | undefined, pm: Pomiar, dt = 1 / 15) {
    let prev = { ...this.pilka };
    for (let i = 0; i < sek.length; i++) {
      const b = sek[i], a = i > 0 ? sek[i - 1] : prev, odb = b.nosnik, nos = i > 0 ? sek[i - 1].nosnik : b.nosnik;
      const d = Math.hypot((b.x - a.x) * MX, (b.y - a.y) * MY), po = plan.odcinki[i];
      const v = po?.strzal ? 28 : d > 32 ? 21 : d > 18 ? 17 : 13, T = Math.max(0.35, d / v) + 0.25; // + przyjęcie
      // odbiór pressingiem: posiadanie zmienia drużynę w tym punkcie
      const sOdb = sd(odb), sNos = sd(nos);
      if (sOdb && sNos && sOdb !== sNos && !po?.strzal) {
        const polRywala = sOdb === "dom" ? b.x > 50 : b.x < 50;
        if (polRywala && this.czas - this.presja[sOdb] < 2) pm.odbioryPress[sOdb]++; // odbiór po pressingu: pressujący przy piłce w ostatnich 2 s
      }
      const kroki = Math.max(1, Math.round(T / dt));
      for (let k = 1; k <= kroki; k++) {
        const u = Math.min(1, (k * dt) / (T - 0.25 > 0 ? T - 0.25 : T));
        this.pilka.x = a.x + (b.x - a.x) * u; this.pilka.y = a.y + (b.y - a.y) * u;
        const atT = sd(u < 1 ? nos : odb) ?? this.atak;
        if (atT !== this.atak) { this.atak = atT; this.odZmiany = 0; } else this.odZmiany += dt;
        this.czas += dt;
        const doPrzodu = u < 0.3 && (b.x - a.x) * (atT === "dom" ? 1 : -1) > 8;
        const { pressujacy } = this.ustawiacz.klatka(this.uklad, (id) => this.poz.get(id), this.pilka, u < 1 ? nos : odb, prof, { atakuje: atT, odZmiany: this.odZmiany, podanieWPrzod: doPrzodu, czas: this.czas }, this.cele);
        const broni: Sd = atT === "dom" ? "gosc" : "dom";
        if (pressujacy.filter((id) => { const p = this.poz.get(id)!; return broni === "dom" ? p.x > 50 : p.x < 50; }).length >= 2) pm.pressKlatki[broni]++;
        const pilkaURywala = broni === "dom" ? this.pilka.x > 50 : this.pilka.x < 50; // pressing = nacisk na piłkę na połowie rywala
        if (pilkaURywala) for (const id of pressujacy) { const p = this.poz.get(id)!; if (Math.hypot((p.x - this.pilka.x) * MX, (p.y - this.pilka.y) * MY) < 4) { this.presja[broni] = this.czas; break; } }
        for (const uu of this.uklad) {
          const p = this.poz.get(uu.id)!; let tx: number, ty: number, tempo = 1;
          if (uu.br) { const prog = uu.sd === "dom" ? this.pilka.x : 100 - this.pilka.x, lat = uu.sd === "dom" ? this.pilka.y : 100 - this.pilka.y;
            const ub = ustawienieBramkarza(prog * MX, (lat - 50) * MY); const dd = 0.3 + ub.od / MX, l = 50 + ub.bok / MY; tx = uu.sd === "dom" ? dd : 100 - dd; ty = uu.sd === "dom" ? l : 100 - l; }
          else if (uu.id === odb && u < 1) { tx = b.x; ty = b.y; tempo = 1.3; }
          else if (uu.id === nos && u >= 1) { tx = this.pilka.x; ty = this.pilka.y; }
          else { const c = this.cele.get(uu.id); if (!c) continue; tx = c.x; ty = c.y; tempo = c.tempo; }
          // ruch: prędkość maks. 7,2 m/s × tempo, przyspieszenie 5 m/s²
          const dxm = (tx - p.x) * MX, dym = (ty - p.y) * MY, dist = Math.hypot(dxm, dym), vmax = Math.min(9, 7.2 * tempo);
          const vz = dist > 0.05 ? Math.min(vmax, Math.sqrt(2 * 5 * dist)) : 0, ux = dist > 1e-6 ? dxm / dist : 0, uy = dist > 1e-6 ? dym / dist : 0;
          const ax = (ux * vz - p.vx) / dt, ay = (uy * vz - p.vy) / dt, al = Math.hypot(ax, ay), lim = al > 5 ? 5 / al : 1;
          p.vx += ax * lim * dt; p.vy += ay * lim * dt;
          p.x += (p.vx * dt) / MX; p.y += (p.vy * dt) / MY;
          const sp = Math.hypot(p.vx, p.vy); if (sp > pm.vMax) pm.vMax = sp;
          mieszaj(pm, p.x); mieszaj(pm, p.y);
          if (!uu.br && uu.d < 35 && uu.sd === broni) { const g = (uu.sd === "dom" ? p.x : 100 - p.x) * MX; pm.glebObr[uu.sd].suma += g; pm.glebObr[uu.sd].n++; }
        }
        pm.klatki++;
      }
      prev = { x: b.x, y: b.y };
    }
  }
}

/** Wynik fizycznego odegrania strzału (tak jak Mecz3D: tor celowany do punktu z silnika, tuż przed bramką wolna piłka cannon-es). */
export interface WynikLotu { minSlupek: number; minY: number; wBramce: boolean; przezSiatke: boolean; kontakt: Set<string>; v0: number; koniec: THREE.Vector3; dryfWiatr: number }
/**
 * Lot piłki odcinka a→b (punkty silnika, połowa 1) z prędkością jak w scenie. `wolnaPrzyBramce` — strzał na bramkę (gol/słupek/obok):
 * ostatnie 0,07 s i dalej liczy cannon-es (słupki, poprzeczka, siatka). Zwraca: minimalną wysokość środka piłki, czy minęła linię
 * bramkową w świetle bramki, czy wyszła za siatkę, kontakty, prędkość startową.
 */
export function lot(a: PunktAkcji, b: PunktAkcji, rodz: { strzal: boolean; gol: boolean; doBramki: boolean; jitter: number }, fiz: ParametryFizyki, wolna: WolnaPilka, glebSiatki = 2): WynikLotu {
  const A = new THREE.Vector3(PX(a.x), R_PILKI + (a.h && a.h >= 1.8 ? 2.2 : 0), PZ(a.y));
  const B = new THREE.Vector3(PX(rodz.gol ? celGolaX(b) : b.x), 0, PZ(b.y));
  if (rodz.gol) B.z = celGolaZ(A, B, DL / 2); // jak scena (Mecz3D): gol z ostrego kąta mija bliższy słupek
  const d = Math.hypot(B.x - A.x, B.z - A.z), h0 = b.h !== undefined ? b.h : d > 32 ? d * 0.09 : d > 22 ? d * 0.035 : 0;
  const h = rodz.strzal ? Math.min(h0, 1.2) : h0, hk0 = b.hk !== undefined ? b.hk : rodz.strzal ? Math.min(2.25, h * 0.75) : 0, hk = rodz.gol ? wysGola(hk0) : hk0;
  const fz = b.fiz, rz = rotacja3D(fz);
  const T = czasZagrania(d, h, rodz.strzal, fz && fz.r === "s" ? Math.max(18, fz.v) : 26 + rodz.jitter * 6);
  const dur = Math.max(0.2, T), bY = R_PILKI + hk;
  const zg = fz ? zagraj(A, new THREE.Vector3(B.x, bY, B.z), dur, h, 0, fiz, { wPion: rz.krec, gorna: h > 0.3 || rodz.strzal ? rz.gorna : 0, knuckle: fz.r === "s" && !fz.k && !fz.t }, rodz.jitter)
    : zagraj(A, new THREE.Vector3(B.x, bY, B.z), dur, h, rodz.strzal || h > 0.6 ? (rodz.jitter < 0.5 ? -1 : 1) : 0, fiz);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3(), kontakt = new Set<string>();
  let minY = 9, wBramce = false, przezSiatke = false, wSrodku = false, px = A.x, minSlupek = 9;
  const sx = Math.sign(B.x || 1), linia = DL / 2;
  // gol: środek piłki przekracza płaszczyznę linii bramkowej w świetle bramki (pod poprzeczką, między słupkami);
  // przez siatkę: piłka, która była w bramce, wychodzi poza tył / boki / dach siatki
  const spr = () => { minY = Math.min(minY, p.y); const ax = Math.abs(p.x);
    for (const zs of [-3.66, 3.66]) minSlupek = Math.min(minSlupek, Math.hypot(ax - linia, p.z - zs));
    if (Math.abs(px) <= linia && ax > linia && Math.sign(p.x) === sx && Math.abs(p.z) < 3.66 && p.y < 2.44) { wBramce = true; wSrodku = true; }
    if (wSrodku && (ax > linia + glebSiatki + 0.5 || Math.abs(p.z) > 3.66 + 0.5 || p.y > 2.44 + 0.6)) przezSiatke = true;
    px = p.x; };
  const tStop = rodz.doBramki ? dur - 0.07 : dur;
  for (let t = 1 / 120; t <= tStop; t += 1 / 120) { naTorze(zg, t, p); spr(); }
  naTorze(zg, Math.max(0, tStop), p); const v0 = (() => { const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(); naTorze(zg, 1 / 120, p0); naTorze(zg, 2 / 120, p1); return p1.sub(p0).multiplyScalar(120).length(); })();
  if (rodz.doBramki) {
    const p0 = new THREE.Vector3(); naTorze(zg, tStop - 1 / 120, p0); v.subVectors(p, p0).multiplyScalar(120);
    wolna.onKontakt = (pw) => kontakt.add(pw); wolna.zawodnicy = undefined;
    wolna.wypusc(p, v, zg.wStart);
    for (let k = 0; k < 2.5 * 120; k++) { wolna.krok(1 / 120, p, q); spr(); }
    wolna.zatrzymaj(); wolna.onKontakt = undefined;
  }
  // dryf od wiatru: ten sam lot bez wiatru — różnica położenia w połowie lotu
  let dryfWiatr = 0;
  if (fiz.wx || fiz.wz) { const f0 = { ...fiz, wx: 0, wz: 0 }, zg0 = zagraj(A, new THREE.Vector3(B.x, bY, B.z), dur, h, 0, f0, { wPion: rz.krec, gorna: h > 0.3 || rodz.strzal ? rz.gorna : 0, knuckle: !!fz && fz.r === "s" && !fz.k && !fz.t }, rodz.jitter);
    const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(); naTorze(zg, dur / 2, p1); naTorze(zg0, dur / 2, p2); dryfWiatr = p1.distanceTo(p2); }
  return { minSlupek, minY, wBramce, przezSiatke, kontakt, v0, koniec: p.clone(), dryfWiatr };
}
