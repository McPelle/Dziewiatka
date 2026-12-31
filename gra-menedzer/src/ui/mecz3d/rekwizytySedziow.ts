// Rekwizyty zespołu sędziowskiego w meczu 3D (sesja 4): chorągiewka asystenta (zawsze w ręku), kartka sędziego (tylko w trakcie
// gestu, kolor z intencji AI sędziów), tablica sędziego technicznego (zmiany, doliczony czas — tekst z intencji). Przypięte do
// kości dłoni przez API postaci (pilkarzModel.przyczep) — ruszają się z ręką. Wymiary: MODEL (kartki ok. 7 × 10 cm, chorągiewka
// ok. 40 × 30 cm na drzewcu ok. 45 cm, tablica ok. 42 × 30 cm — typowe wymiary sprzętu sędziowskiego; bez cudzych wzorów i logo).
import * as THREE from "three";
import { koscRig, przyczep, type Rig } from "../three/pilkarzModel";

export interface Rekwizyty { flaga?: THREE.Object3D; kartka?: THREE.Mesh; tablica?: { g: THREE.Object3D; ustaw: (t: string) => void } }

const pozDloni = (g: THREE.Object3D, r: Rig, kosc: string) => { g.updateMatrixWorld(true); const k = koscRig(r, kosc); return k ? g.worldToLocal(k.getWorldPosition(new THREE.Vector3())) : null; };

/** Chorągiewka: drzewce i płat w szachownicę (czerwień i żółć — barwy dobrze widoczne na murawie). */
function choragiewka(): THREE.Object3D {
  const g = new THREE.Group();
  const drzewce = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.46, 12), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5, metalness: 0.3 }));
  drzewce.position.y = 0.23; g.add(drzewce);
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#f2d21b" : "#d81e2a"; x.fillRect(i * 16, j * 16, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const plat = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3, 8, 6), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
  plat.position.set(-0.2, 0.31, 0); g.add(plat); // płat na zewnątrz od ciała (prawa ręka postaci jest po stronie −x)
  return g;
}

/** Tablica sędziego technicznego: ciemna obudowa, świecący tekst (zielony / czerwony jak na tablicach elektronicznych). */
function tablica(): { g: THREE.Object3D; ustaw: (t: string) => void } {
  const g = new THREE.Group();
  const obud = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.03), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6 }));
  g.add(obud);
  const c = document.createElement("canvas"); c.width = 256; c.height = 160; const x = c.getContext("2d")!;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const ekran = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  ekran.position.z = 0.016; g.add(ekran); const ekran2 = ekran.clone(); ekran2.rotation.y = Math.PI; ekran2.position.z = -0.016; g.add(ekran2);
  let ost = "";
  const ustaw = (tekst: string) => {
    if (tekst === ost) return; ost = tekst;
    x.fillStyle = "#050505"; x.fillRect(0, 0, 256, 160);
    // zmiana „10 ↑  5 ↓” (engine/aiSedziow3d): dwie duże liczby — czerwona schodzi, zielona wchodzi. Cały napis był szerszy niż ekran i ucinało numer oraz strzałkę.
    const zm = /^(\S+)\s*↑\s*(\S*)\s*↓/.exec(tekst), [a, b] = zm ? [zm[2] || "–", zm[1]] : tekst.split(/[\/↔-]/).map((s) => s.trim());
    x.font = zm ? "bold 104px Arial, sans-serif" : "bold 72px monospace"; x.textAlign = "center"; x.textBaseline = "middle";
    if (b) { x.fillStyle = "#ff3b30"; x.fillText(a, 64, 80); x.fillStyle = "#34c759"; x.fillText(b, 192, 80); }
    else { x.fillStyle = "#34c759"; x.fillText(tekst, 128, 80); }
    t.needsUpdate = true;
  };
  return { g, ustaw };
}

/** Rekwizyty wg roli: A1/A2 — chorągiewka, S — kartka, T — tablica. Wołać zaraz po stworzeniu postaci. */
export function dodajRekwizyty(g: THREE.Object3D, r: Rig | undefined, rola: string): Rekwizyty {
  const out: Rekwizyty = {}; if (!r) return out;
  const p = pozDloni(g, r, "hand_r"); if (!p) return out;
  if (rola === "A1" || rola === "A2") { const f = choragiewka(); f.position.copy(p).add(new THREE.Vector3(-0.05, -0.04, 0.04)); f.rotation.set(Math.PI, 0, -0.18); /* drzewce w dół, lekko od nogi */ if (przyczep(g, r, "hand_r", f)) out.flaga = f; }
  if (rola === "S") {
    const k = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.1), new THREE.MeshStandardMaterial({ color: 0xf5d000, side: THREE.DoubleSide, roughness: 0.4 }));
    k.position.copy(p).add(new THREE.Vector3(0, -0.07, 0.02)); k.visible = false; if (przyczep(g, r, "hand_r", k)) out.kartka = k;
  }
  if (rola === "T") { const tb = tablica(); tb.g.position.copy(p).add(new THREE.Vector3(0, 0.05, 0.12)); tb.g.visible = false; if (przyczep(g, r, "hand_r", tb.g)) out.tablica = tb; }
  return out;
}
