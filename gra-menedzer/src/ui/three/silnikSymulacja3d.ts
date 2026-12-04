// Haki 3D dla danych z engine/silnikSymulacja (moduł NIE modyfikuje Mecz3D.tsx — właściciel sceny podpina je w kilku liniach):
// • ustawienie bloku: głębokość slotu formacji (SLOT_XY: d = 0 własna bramka … 100 bramka rywala) przeskalowana do linii obrony
//   i pierwszej linii pressingu z m.blok (widoczny pressing / niski blok / „autobus”);
// • linie spalonego (asystent / VAR): dwie linie w poprzek boiska z PunktAkcji.spal albo m.spalonyTeraz — czerwona przy
//   spalonym, zielona przy prawidłowej pozycji, z napisem różnicy w cm (jak grafika VAR w transmisji);
// • rotacja piłki: PunktAkcji.fiz → podkręcenie i rotacja górna/wsteczna dla fizykaPilki.zagraj(…, krec, …).
import * as THREE from "three";
import type { MeczLive, PunktAkcji } from "../../engine/meczNaZywo";
import type { BlokDruzyny } from "../../engine/silnikSymulacja/typy";
import { rotacja3D } from "../../engine/silnikSymulacja/fizykaZagran";

/** Głębokość slotu (0–100 od własnej bramki) po uwzględnieniu bloku: obrońcy na linii obrony, napastnicy na linii pressingu,
 *  pomocnicy proporcjonalnie (kompaktowość). Bramkarz bez zmian. `faza`: 0 — bronimy (pełny blok), 1 — atakujemy (bez zmian). */
export function glebokoscZBloku(d: number, blok: BlokDruzyny | undefined, faza = 0): number {
  if (!blok || d <= 6) return d;
  const D0 = 20, D1 = 74; // typowa głębokość obrońców i napastników w SLOT_XY
  const l0 = (blok.linia / 105) * 100, l1 = (blok.pressing / 105) * 100;
  const t = Math.max(-0.2, Math.min(1.2, (d - D0) / (D1 - D0)));
  const wBloku = l0 + t * (l1 - l0);
  return wBloku * (1 - faza) + d * faza;
}

/** Szerokość (y 0–100) zawężona do szerokości bloku (bronimy: blok ściśnięty do strony piłki). */
export function szerokoscZBloku(l: number, blok: BlokDruzyny | undefined, yPilki = 50, faza = 0): number {
  if (!blok) return l;
  const sz = (blok.szerokosc / 68) * 100, srodek = 50 + (yPilki - 50) * 0.35;
  const w = srodek + (l - 50) * (sz / 100);
  return w * (1 - faza) + l * faza;
}

/** Linie spalonego do sceny: grupa z dwiema liniami i etykietą (sprite). `WX` — przeliczenie x boiska 0–100 → scena. */
export function linieSpalonego(szer: number): { grupa: THREE.Group; pokaz: (spal: NonNullable<PunktAkcji["spal"]> | undefined, WX: (x: number) => number) => void; zwolnij: () => void } {
  const grupa = new THREE.Group(); grupa.visible = false;
  const geo = new THREE.PlaneGeometry(0.12, szer); geo.rotateX(-Math.PI / 2);
  const mObr = new THREE.MeshBasicMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.85, depthWrite: false });
  const mNap = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.85, depthWrite: false });
  const lObr = new THREE.Mesh(geo, mObr), lNap = new THREE.Mesh(geo, mNap);
  lObr.position.y = lNap.position.y = 0.03; grupa.add(lObr, lNap);
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
  const tex = cv ? new THREE.CanvasTexture(cv) : null;
  const sprite = tex ? new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })) : null;
  if (sprite) { sprite.scale.set(6, 1.5, 1); sprite.position.y = 2.2; grupa.add(sprite); }
  const pokaz = (spal: NonNullable<PunktAkcji["spal"]> | undefined, WX: (x: number) => number) => {
    if (!spal) { grupa.visible = false; return; }
    grupa.visible = true; lObr.position.x = WX(spal.linia); lNap.position.x = WX(spal.nap);
    mNap.color.set(spal.cm > 0 ? 0xff3b3b : 0x43e97b);
    if (cv && tex && sprite) {
      cv.width = 256; cv.height = 64; const c = cv.getContext("2d");
      if (c) { c.fillStyle = "rgba(10,20,40,0.85)"; c.fillRect(0, 0, 256, 64); c.fillStyle = spal.cm > 0 ? "#ff5a5a" : "#5cf08c"; c.font = "bold 30px sans-serif"; c.textAlign = "center"; c.fillText(`${spal.cm > 0 ? "SPALONY" : "W GRZE"} ${Math.abs(spal.cm)} cm`, 128, 43); }
      tex.needsUpdate = true; sprite.position.x = (lObr.position.x + lNap.position.x) / 2;
    }
  };
  const zwolnij = () => { geo.dispose(); mObr.dispose(); mNap.dispose(); tex?.dispose(); (sprite?.material as THREE.SpriteMaterial | undefined)?.dispose(); };
  return { grupa, pokaz, zwolnij };
}

/** Rotacja zagrania z silnika dla fizyki piłki (rad/s): krec — wokół osi pionowej (Magnus w bok), gorna — w płaszczyźnie lotu. */
export const rotacjaZagrania = (p: PunktAkcji | undefined) => rotacja3D(p?.fiz);

/** Blok drużyny w tej minucie (bezpiecznie dla starych zapisów meczu bez m.blok). */
export const blokTeraz = (m: MeczLive, sd: "dom" | "gosc"): BlokDruzyny | undefined => m.blok?.[sd];
