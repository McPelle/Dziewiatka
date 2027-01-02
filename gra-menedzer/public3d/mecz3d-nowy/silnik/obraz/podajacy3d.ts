// Podający piłki z bliska: zamiast upieczonej figury prawdziwa postać. Trzyma piłkę w dłoniach, wodzi wzrokiem za grą, rzuca ją wykonawcy (z bliska oburącz, z daleka znad barku), a potem podnosi z ziemi następną.
// Ten sam ruch co u zawodników (ruch/rekami.ts, ruch/czekanie.ts). Postać powstaje w tle dopiero wtedy, gdy kamera podejdzie; najwyżej kilka na mecz.
import * as THREE from "three";
import { ustawLodSceny, wypalKsztaltBlisko, wypalKsztaltLod } from "../../../../src/ui/three/lodKsztalt";
import { animuj, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { PILKA } from "../../../../src/ui/mecz3d/rdzen/stale";
import { zapasowa, type Podajacy } from "../ludzie";
import { CZAS_REKAMI } from "../ruch/rekami";
import type { ZlecRuchu } from "../ruch/zlecenie";
import { chwytPilki, miejscePilki } from "./chwytPilki";
import { policzPoze } from "./cialo3d";
import { wzrokLudzi } from "./pieczone";
import { zyjTwarz } from "./twarze3d";
import { obokZPoz, ruchZPoz, stoiObok } from "./warstwaPoz";

interface Zywy { p: Postac | null; /** w którą stronę stoi (obraca się dopiero, gdy gra przeszła daleko w bok) */ kat: number; obr: number; od: number; nr: number; co: string }
/** ilu podających może mieć prawdziwą postać w jednym meczu */ const NAJWYZEJ = 4;

export class PodajacyZBliska {
  private l = new Map<number, Zywy>(); private powstaje = false; private W = new THREE.Vector3();
  constructor(private scena: THREE.Object3D) {}
  /** w którą stronę stoi, jeśli ma prawdziwą postać */ katStoi(i: number): number | null { const z = this.l.get(i); return z?.p && !Number.isNaN(z.kat) ? z.kat : null; }
  ma(i: number): boolean { return !!this.l.get(i)?.p; }
  /** Kamera podeszła do podającego `i`: jego postać powstaje w krokach z oddechem dla ekranu. */
  popros(i: number, zrob: (() => Promise<Postac | undefined>) | undefined, kolejka: (f: () => Promise<void>) => void): void {
    if (this.powstaje || !zrob || this.l.has(i) || this.l.size >= NAJWYZEJ) return; this.powstaje = true;
    kolejka(async () => { try { const p = await zrob(); if (p) { const k = p.g.scale.y || 1, gl = p.rig?.kosci.head, r = p.rig; if (gl && r && k < 0.95) { const prev = r.poMikserze; r.poMikserze = (x) => { prev?.(x); gl.scale.setScalar(1.14); }; } /* głowa nastolatka względem ciała */ p.g.traverse((x) => { x.castShadow = false; if (x.name === "rekwizyt-pilka") x.visible = false; }); p.g.userData.lodAkt ??= 0; p.g.visible = false; wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); this.scena.add(p.g); } this.l.set(i, { p: p ?? null, kat: NaN, obr: 0, od: 0, nr: 0, co: "" }); } catch (e) { console.warn("[mecz3d] podający z bliska", i, e); this.l.set(i, { p: null, kat: NaN, obr: 0, od: 0, nr: 0, co: "" }); } finally { this.powstaje = false; } });
  }
  schowaj(i: number): void { const p = this.l.get(i)?.p; if (p) p.g.visible = false; }
  /** Klatka podającego, który ma prawdziwą postać. Zwraca środek piłki w jego dłoniach albo null. `px` — ile pikseli ma człowiek 1 m od kamery. */
  klatka(i: number, q: Podajacy, t: number, dt: number, kam: THREE.PerspectiveCamera, px: number): THREE.Vector3 | null {
    const z = this.l.get(i)!, p = z.p!, g = p.g, d = Math.max(0.5, Math.hypot(q.x - kam.position.x, 0.9 - kam.position.y, q.z - kam.position.z)), akt = (g.userData.lodAkt as 0 | 1 | 2) ?? 0, k = px / d, n = k >= 160 * (akt === 0 ? 0.87 : 1.15) ? 0 : k >= 55 * (akt <= 1 ? 0.87 : 1.15) ? 1 : 2; if (n !== akt) ustawLodSceny(g, n as 0 | 1 | 2); g.visible = true;
    const jak = q.jak ?? "oburacz", C = CZAS_REKAMI[jak], P = CZAS_REKAMI.podnosi, t0 = (q.rzut ?? -1e9) - C[0], t1 = q.od - P[0], rzuca = t >= t0 && t < t0 + C[1], podnosi = !rzuca && !!q.podniesie && t >= t1 && t < t1 + P[1], ma = t >= q.od || (q.rzut !== undefined && t < q.rzut), co = rzuca ? "rzuca" : podnosi ? "podnosi" : ma ? "trzyma" : "stoi";
    /* ciało stoi w miejscu, a za grą idzie głowa; gdy gra przeszła daleko w bok, przestawia nogi */ const ro = Number.isNaN(z.kat) ? 9 : Math.abs(((q.kat - z.kat + Math.PI * 3) % (Math.PI * 2)) - Math.PI); z.obr = ro > 0.6 ? z.obr + dt : 0; if (co !== z.co || ro > 8 || z.obr > 0.5) { if (co !== z.co || ro > 8 || co === "trzyma" || co === "stoi") { if (!podnosi || z.co !== "podnosi") z.kat = podnosi && !Number.isNaN(z.kat) ? z.kat : q.kat; z.od = t; z.nr++; z.obr = 0; } z.co = co; } else if (co === "trzyma" && t - z.od > 13.4) { z.od = t; z.nr++; }
    g.position.set(q.x, 0, q.z); g.rotation.y = z.kat; const S = Math.sin(z.kat), K = Math.cos(z.kat), b = zapasowa(q, z.kat), cel = q.cel ?? [q.x + S * 9, q.z + K * 9], cx = cel[0] - q.x, cz = cel[1] - q.z, cn = Math.hypot(cx, cz) || 1;
    const zl: ZlecRuchu | null = co === "stoi" ? null : { nr: `podajacy${i}|${co}|${z.nr}`, co: "rekami", rodzaj: rzuca ? jak : podnosi ? "podnosi" : "czeka", rola: "podajacy", noga: q.lewa ? "l" : "r", tK: rzuca ? C[0] : podnosi ? P[0] : 0, t: rzuca ? t - t0 : podnosi ? t - t1 : t - z.od, T: rzuca ? C[1] : podnosi ? P[1] : 14, x: q.x, z: q.z, hx: S, hz: K, pilka: podnosi ? [b[0], PILKA.r, b[1]] : [q.x, 1.2, q.z], kier: [cx / cn, 0.15, cz / cn], sila: Math.min(1, cn / 30), v: 0, zmecz: 0 };
    const gra = this.W.copy(wzrokLudzi.pilka), wRekach = co === "trzyma" || (rzuca && t < t0 + C[0]) || (podnosi && t >= t1 + P[0]); if (zl) ruchZPoz(p, zl, 1, dt, gra); else obokZPoz(p, stoiObok(p, `podajacy${i}`, "podajacy", 0), 0, dt, gra);
    chwytPilki(p, wRekach ? "chwyt" : undefined, gra, wRekach, PILKA.r + 0.016, dt, 0, rzuca && jak === "bark" && t - t0 > C[0] * 0.26 ? (q.lewa ? "l" : "r") : undefined); zyjTwarz(p, { id: `podajacy${i}`, rola: "sztab", sd: 0, zmecz: 0 }); animuj(p, 0, dt); policzPoze(p, kam, `podajacy${i}`); return wRekach ? miejscePilki(p) : null;
  }
}
