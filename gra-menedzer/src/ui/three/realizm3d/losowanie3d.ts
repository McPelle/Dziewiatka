// Losowanie stron przed meczem w kole środkowym (Przepis 8.1 IFAB; dane z silnika: engine/kapitanowie.losowanieKapitanow →
// m.losowanie) — wspólne kawałki starej sceny (three/Mecz3D) i nowej (mecz3d/przedmecz), przeniesione z Mecz3D bez zmiany
// zachowania (2.1.25): moneta, proporczyki klubowe, choreografia sędziego i kapitanów (pokazanie monety, rzut kciukiem, lot,
// wywołanie strony, wybór bramki / rozpoczęcia, wymiana proporczyków, uścisk dłoni) i kadr kamery z boku koła.
// Bez losowania: wszystko z m.losowanie i z czasu sceny (tL — sekundy od startu sceny losowania; ujemne — kapitanowie dochodzą).
import * as THREE from "three";
import { gest, gestZgiety, obrocDo, pochyl, type Postac } from "../zawodnik3d";
import type { Losowanie } from "../../../engine/kapitanowie";
import { KONIEC_LOSOWANIA, obrotSedziego, usciskiLosowania, witaSedziego } from "../../mecz2/silnik/obraz/usciskiPrzedmeczu";

/** Czas sceny losowania [s] (od 7,6 s kapitanowie truchtem na pozycje, kamera szeroko). */
export const LOS_CZAS = KONIEC_LOSOWANIA + 0.6;
/** Koniec samej ceremonii (uścisk dłoni) — dalej tylko rozbiegnięcie. */
export const LOS_KONIEC_CEREMONII = KONIEC_LOSOWANIA;
/** Miejsca w kole środkowym: sędzia twarzą do kamery głównej, kapitanowie po bokach twarzami do siebie. */
export const S_REF = new THREE.Vector3(0, 0, -0.55);
export const S_KAP = { dom: new THREE.Vector3(-0.75, 0, -0.05), gosc: new THREE.Vector3(0.75, 0, -0.05) };

/** Moneta sędziego (ukryta do chwili pokazania). */
export function monetaLosowania(scena: THREE.Object3D): THREE.Mesh {
  const moneta = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 24), new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 0.85, roughness: 0.3, emissive: 0x2b1d05 }));
  moneta.visible = false; scena.add(moneta); return moneta;
}

/** Proporczyki klubowe: trójkąt w barwach stroju z obszyciem — [gospodarze, goście]. */
export function proporczykiLosowania(kolory: readonly [{ baza: string; dodatek: string }, { baza: string; dodatek: string }], scena: THREE.Object3D): THREE.Mesh[] {
  return kolory.map((k) => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 96; const g = c.getContext("2d")!;
    g.fillStyle = k.dodatek; g.fillRect(0, 0, 64, 96); g.fillStyle = k.baza; g.beginPath(); g.moveTo(6, 4); g.lineTo(58, 4); g.lineTo(32, 86); g.closePath(); g.fill();
    g.fillStyle = k.dodatek; g.beginPath(); g.arc(32, 30, 11, 0, 7); g.fill();
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const ksz = new THREE.Shape(); ksz.moveTo(-0.11, 0); ksz.lineTo(0.11, 0); ksz.lineTo(0, -0.3); ksz.closePath();
    const geo = new THREE.ShapeGeometry(ksz); const uv = geo.getAttribute("position"); const uvA = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) { uvA[i * 2] = (uv.getX(i) + 0.11) / 0.22; uvA[i * 2 + 1] = 1 + uv.getY(i) / 0.3; } geo.setAttribute("uv", new THREE.BufferAttribute(uvA, 2));
    const ms = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.8 })); ms.visible = false; scena.add(ms); return ms;
  });
}

/** Pozycja dłoni w świecie (kość hand_r/hand_l; bez szkieletu — przy biodrze). */
export const dlonPostaci = (p: Postac, reka: 0 | 1, out: THREE.Vector3) => { const k = p.rig?.kosci[reka === 0 ? "hand_r" : "hand_l"]; if (k) { p.g.updateMatrixWorld(); return k.getWorldPosition(out); } return out.set(p.g.position.x, 1.0, p.g.position.z); };
/** Gest w kierunku punktu świata (kierunek przeliczony do układu postaci). */
export const gestDoPunktu = (p: Postac, reka: 0 | 1, wx: number, wy: number, wz: number, w = 1) => {
  const r = p.g.rotation.y, dx = wx - p.g.position.x, dz = wz - p.g.position.z, c = Math.cos(r), sn = Math.sin(r);
  gest(p, reka, [dx * c - dz * sn, wy, dx * sn + dz * c], w);
};

/** Chód/bieg do celu ze stałą prędkością i animacją zgodną z przemieszczeniem (bez ślizgania), hamowanie przed celem;
 *  `anim` — animacja postaci sceny (stara scena: skala czasu powtórki; przedmecz: zawodnik3d.animuj). Zwraca odległość do celu. */
export function idzDoCelu(p: Postac, cel: THREE.Vector3, vMax: number, dtL: number, patrz: number | undefined, anim: (p: Postac, v: number, dt: number) => void): number {
  const dx = cel.x - p.g.position.x, dz = cel.z - p.g.position.z, d = Math.hypot(dx, dz);
  const v = d > 0.06 ? Math.min(vMax, d * 2.4) : 0;
  if (v > 0) { const k = Math.min(d, v * dtL) / d; p.g.position.x += dx * k; p.g.position.z += dz * k; }
  obrocDo(p.g, v > 0.6 ? Math.atan2(dx, dz) : patrz ?? p.g.rotation.y, dtL, 7);
  anim(p, v, dtL); return d;
}

export interface ScenaLosowania3D {
  /** jedna klatka postaci: sd = null — sędzia, inaczej kapitan tej drużyny (id — do rozbiegnięcia na pozycję) */
  klatka: (p: Postac, sd: "dom" | "gosc" | null, tL: number, dtL: number, id?: string) => void;
  /** powtórka od początku (lot monety od nowa) */ reset: () => void;
}

/** Choreografia losowania (sędzia + kapitanowie) — ruch przez `idzDo` sceny (chód bez ślizgania), po ceremonii `naPozycje`. */
export function scenaLosowania3D(d: {
  los: Losowanie; moneta: THREE.Mesh; proporczyki: THREE.Mesh[] | null; dl: number;
  /** kapitan drużyny (proporczyk w jego dłoni) */ kapitan: (sd: "dom" | "gosc") => Postac | undefined;
  idzDo: (p: Postac, cel: THREE.Vector3, vMax: number, dtL: number, patrz?: number) => number;
  naPozycje: (p: Postac, id: string, vMax: number, dtL: number) => void;
}): ScenaLosowania3D {
  const { los, moneta, proporczyki, idzDo, naPozycje } = d, DL = d.dl, _losC = new THREE.Vector3();
  let losStart: THREE.Vector3 | null = null;
  const klatka = (p: Postac, sd: "dom" | "gosc" | null, tL: number, dtL: number, id?: string) => {
    if (sd === null) { // sędzia: pokazuje monetę, podrzuca kciukiem, moneta spada na murawę; potem uścisk dłoni z kapitanami
      idzDo(p, S_REF, 3.2, dtL, obrotSedziego(tL)); usciskiLosowania(p, "S", tL);
      if (tL >= 3.3 && tL < 4.05) gestZgiety(p, 0, [-0.15, -0.3, 1], [0, 0.6, 1]);
      else if (tL >= 4.05 && tL < 4.6) gest(p, 0, [-0.1, 0.8, 0.6]);
      else if (tL >= 5.15 && tL < 6.0) pochyl(p, 0.3);
      if (tL >= 3.3 && tL < 4.05) { moneta.visible = true; dlonPostaci(p, 0, moneta.position); moneta.position.y += 0.04; moneta.rotation.set(0, 0, 0); losStart = null; }
      else if (tL >= 4.05 && tL < 5.15) { // lot: łuk ~1,1 m nad dłonią, obroty w locie, upadek przed sędzią
        if (!losStart) losStart = moneta.position.clone();
        const u = Math.min(1, (tL - 4.05) / 1.1);
        moneta.position.set(losStart.x * (1 - u), losStart.y + (0.003 - losStart.y) * u + 1.1 * 4 * u * (1 - u), losStart.z + (-0.2 - losStart.z) * u); moneta.rotation.x += dtL * 34;
      } else if (tL >= 5.15) { moneta.position.set(0, 0.003, -0.2); moneta.rotation.set(los.moneta === "orzeł" ? 0 : Math.PI, 0.6, 0); }
      return;
    }
    const inny = sd === "dom" ? "gosc" : "dom", kp = S_KAP[sd], ki = S_KAP[inny];
    usciskiLosowania(p, sd, tL, id, los.wygral); if (tL >= KONIEC_LOSOWANIA && id) { naPozycje(p, id, 5, dtL); return; } // po losowaniu — truchtem na pozycję
    const usc = tL >= 6.8; // uścisk dłoni: krok do rywala
    const patrz = (tL >= 3.3 && tL < 6.0) || witaSedziego(sd, tL) ? Math.atan2(S_REF.x - kp.x, S_REF.z - kp.z) : Math.atan2(ki.x - kp.x, usc ? 0 : -0.5);
    idzDo(p, usc ? _losC.set(kp.x * 0.6, 0, kp.z) : proporczyki && tL >= 1.9 ? _losC.set(kp.x * 0.7, 0, kp.z) : kp, 3.4, dtL, patrz);
    if (tL >= 2.0 && tL < 3.3) { if (proporczyki && tL >= 2.35) gestZgiety(p, 1, [0.1, -0.84, 0.5], [-0.4, 0.06, 0.92]); } // proporczyki albo powitanie sędziego
    else if (tL >= 3.3 && tL < 4.05 && los.wywoluje === sd) gest(p, 0, [0.05, 0.75, 0.6]); // wywołuje stronę monety
    else if (tL >= 5.15 && tL < 6.0) pochyl(p, 0.3); // patrzą na monetę
    else if (tL >= 6.0 && tL < 6.8 && los.wygral === sd) { // wybór: bramka (wskazuje stronę ataku w 1. połowie) albo rozpoczęcie (piłka)
      if (los.wybor === "bramka") gestZgiety(p, 0, [-0.16, -0.8, 0.58], [-0.22, 0.34, 0.91]); else gestDoPunktu(p, 0, 0, -0.7, 0);
    } // uścisk dłoni kapitanów: usciskiLosowania
    if (proporczyki && tL >= 0 && tL < KONIEC_LOSOWANIA) { // proporczyk w lewej dłoni; od połowy wymiany — u rywala
      const pr = proporczyki[sd === "dom" ? 0 : 1], uKogo = tL < 2.95 ? sd : inny, q = d.kapitan(uKogo);
      if (q) { pr.visible = true; dlonPostaci(q, 1, pr.position); pr.position.y += 0.03; pr.rotation.set(0, q.g.rotation.y, 0); }
    } else if (proporczyki && tL >= KONIEC_LOSOWANIA) proporczyki[sd === "dom" ? 0 : 1].visible = false;
  };
  return { klatka, reset: () => { losStart = null; } };
}

/** Kadr losowania: zbliżenie z boku koła środkowego (sędzia przodem, kapitanowie z profilu), w locie monety lekko w górę;
 *  po ceremonii (tL ≥ 7,6) — szeroko z trybuny głównej (sz — szerokość boiska). */
export function kadrLosowania(tL: number, monetaY: number, sz: number): { poz: [number, number, number]; cel: [number, number, number]; blisko: boolean } {
  const lot = tL > 4.05 && tL < 5.15 ? Math.max(0, monetaY - 1.2) * 0.5 : 0;
  if (tL < LOS_KONIEC_CEREMONII) return { poz: [0.9, 1.7, 4.6], cel: [0, 1.05 + lot, -0.35], blisko: true };
  return { poz: [0, 9, sz / 2 + 16], cel: [0, 1, 0], blisko: false };
}
