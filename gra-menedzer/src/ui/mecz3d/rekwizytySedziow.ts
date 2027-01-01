// Rekwizyty zespołu sędziowskiego w meczu 3D (sesja 4): chorągiewka asystenta (zawsze w ręku), kartka sędziego (tylko w trakcie
// gestu, kolor z intencji AI sędziów), tablica sędziego technicznego (zmiany, doliczony czas — tekst z intencji). Wymiary: MODEL (kartka ok. 7,5 × 10,5 cm, płat chorągiewki
// ok. 42 × 38 cm na drzewcu ok. 53 cm, tablica ok. 50 × 33 cm — typowe wymiary sprzętu sędziowskiego; bez cudzych wzorów i logo).
// 2.4.0: sprzęt jest naprawdę w dłoniach (three/chwyty.ts). Dotąd drzewce przebijało dłoń, kartka leciała obok nadgarstka, a tablica wisiała na nadgarstku — po uniesieniu rąk z cyframi do góry nogami.
// Chorągiewka: płat z tkaniny liczonej na żywo (ciążenie, pęd ręki, lekki wiatr, noga). Tablica: trzymana oburącz za belkę pod ekranem. Gwizdek z palca (sprzetSedziego3d) trafia do ust.
import * as THREE from "three";
import type { Rig } from "../three/pilkarzModel";
import { odchylDlon, siegnij, stawyPalca, wezDoReki, zacisnijNa, CHWYTY } from "../three/chwyty";
import { czesciSiatki, glowaRig } from "../three/wyglad3d2110";

export interface Rekwizyty { flaga?: THREE.Object3D; kartka?: THREE.Mesh; tablica?: { g: THREE.Object3D; ustaw: (t: string) => void } }

const doHaka = (r: Rig, f: (r: Rig) => void) => { const prev = r.poMikserze; r.poMikserze = (x) => { prev?.(x); f(x); }; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Płat chorągiewki: siatka punktów połączonych sprężynami (Verlet), brzeg na drzewcu. Liczony w świecie, więc faluje od biegu i machnięcia; noga go odsuwa. */
const NX = 13, NY = 11, SZER = 0.42, WYS = 0.38, OD = 0.135;
function tkanina(mat: THREE.Material): { m: THREE.Mesh; krok: (kij: THREE.Object3D, noga: (THREE.Object3D | undefined)[]) => void } {
  const g = new THREE.PlaneGeometry(SZER, WYS, NX - 1, NY - 1), P = g.getAttribute("position") as THREE.BufferAttribute, n = NX * NY, m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true;
  const X = new Float32Array(n * 3), S = new Float32Array(n * 3), baza = new Float32Array(n * 3); for (let i = 0; i < n; i++) { baza[i * 3] = -(P.getX(i) + SZER / 2); baza[i * 3 + 1] = P.getY(i) + WYS / 2 + OD; } // brzeg przy drzewcu: x = 0
  const L: [number, number, number][] = [], lacz = (a: number, b: number) => L.push([a, b, Math.hypot(baza[a * 3] - baza[b * 3], baza[a * 3 + 1] - baza[b * 3 + 1])]); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = y * NX + x; if (x + 1 < NX) lacz(i, i + 1); if (y + 1 < NY) lacz(i, i + NX); if (x + 1 < NX && y + 1 < NY) { lacz(i, i + NX + 1); lacz(i + 1, i + NX); } if (x + 2 < NX) lacz(i, i + 2); if (y + 2 < NY) lacz(i, i + 2 * NX); }
  const v = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), q = V(0, 0, 0), inv = new THREE.Matrix4(); let ost = -1;
  return { m, krok: (kij, noga) => {
    const t = performance.now() / 1000, M = kij.matrixWorld, sk = v.setFromMatrixScale(M).x, dt = Math.min(0.06, ost < 0 ? 1 : t - ost), swiat = (i: number) => v.set(baza[i * 3], baza[i * 3 + 1], baza[i * 3 + 2]).applyMatrix4(M), daleko = ost >= 0 && swiat(0).distanceToSquared(a.fromArray(X, 0)) > 4;
    if (ost < 0 || daleko) for (let i = 0; i < n; i++) { swiat(i).toArray(X, i * 3); v.toArray(S, i * 3); }
    const start = ost < 0 || daleko, kroki = start ? 110 : Math.max(1, Math.ceil(dt / 0.012)), h = start ? 0.012 : dt / kroki, wx = Math.sin(t * 0.43) * 0.9 + Math.sin(t * 1.7) * 0.35, wz = Math.cos(t * 0.37) * 0.8 + Math.sin(t * 2.3) * 0.3; ost = t; if (h <= 0) return;
    const kaps: [THREE.Vector3, THREE.Vector3, number][] = []; for (let i = 0; i + 1 < noga.length; i++) { const k = noga[i], k2 = noga[i + 1]; if (k && k2) kaps.push([new THREE.Vector3().setFromMatrixPosition(k.matrixWorld), new THREE.Vector3().setFromMatrixPosition(k2.matrixWorld), i ? 0.066 : 0.092]); }
    for (let kr = 0; kr < kroki; kr++) {
      for (let i = 0; i < n; i++) { if (i % NX === 0) { const f = (kr + 1) / kroki; swiat(i); for (let c = 0; c < 3; c++) { const o = i * 3 + c, cel = v.getComponent(c); S[o] = X[o]; X[o] += (cel - X[o]) * f; } continue; }
        for (let c = 0; c < 3; c++) { const o = i * 3 + c, pr = (X[o] - S[o]) * 0.985, w = (c === 0 ? wx : c === 2 ? wz : 0) - pr / h; S[o] = X[o]; X[o] += pr + (w * 1.6 - (c === 1 ? 9.81 : 0)) * h * h; } }
      for (let it = 0; it < 5; it++) for (const [i, j, d0] of L) { const o = i * 3, p = j * 3, dx = X[p] - X[o], dy = X[p + 1] - X[o + 1], dz = X[p + 2] - X[o + 2], d = Math.hypot(dx, dy, dz) || 1e-6, pi = i % NX === 0 ? 0 : 1, pj = j % NX === 0 ? 0 : 1; if (!pi && !pj) continue; const k = (d - d0 * sk) / d / (pi + pj); X[o] += dx * k * pi; X[o + 1] += dy * k * pi; X[o + 2] += dz * k * pi; X[p] -= dx * k * pj; X[p + 1] -= dy * k * pj; X[p + 2] -= dz * k * pj; }
      for (const [A, B, R] of kaps) for (let i = 0; i < n; i++) { if (i % NX === 0) continue; a.fromArray(X, i * 3); q.copy(B).sub(A); const s = Math.max(0, Math.min(1, b.copy(a).sub(A).dot(q) / q.lengthSq())); b.copy(A).addScaledVector(q, s); const d = a.distanceTo(b); if (d < R && d > 1e-5) { a.sub(b).multiplyScalar(R / d).add(b); a.toArray(X, i * 3); } }
    }
    m.updateWorldMatrix(true, false); inv.copy(m.matrixWorld).invert(); for (let i = 0; i < n; i++) { v.fromArray(X, i * 3).applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; g.computeVertexNormals();
  } };
}
/** Chorągiewka: piankowy uchwyt, drzewce i płat w szachownicę (czerwień i żółć — barwy dobrze widoczne na murawie). */
function choragiewka(): { g: THREE.Object3D; krok: (noga: (THREE.Object3D | undefined)[]) => void } {
  const g = new THREE.Group(), walec = (r: number, h: number, y: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  const pianka = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.92 }), metal = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.35, metalness: 0.5 });
  walec(0.0118, 0.125, 0.0625, pianka); walec(0.0052, 0.405, 0.3275, metal); walec(0.0066, 0.008, 0.531, pianka);
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#f2d21b" : "#d81e2a"; x.fillRect(i * 64, j * 64, 64, 64); } x.strokeStyle = "rgba(0,0,0,.16)"; x.lineWidth = 2; x.setLineDash([5, 3]); x.strokeRect(6, 6, 244, 244); x.fillStyle = "rgba(20,20,20,.9)"; x.fillRect(0, 0, 9, 256); // obszycie i tunel na drzewce
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const pl = tkanina(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.78 })); g.add(pl.m);
  return { g, krok: (noga) => pl.krok(g, noga) };
}
/** Tablica sędziego technicznego: ciemna obudowa z belką do trzymania, świecący tekst z punktów (zielony / czerwony jak na tablicach elektronicznych). Środek belki w zerze układu. */
const BELKA = 0.15, EKRAN_Y = 0.222;
function tablica(): { g: THREE.Object3D; ustaw: (t: string) => void } {
  const g = new THREE.Group(), cz = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55 }), ks = new THREE.Shape(); { const w = 0.25, h = 0.165, r = 0.022; ks.moveTo(-w + r, -h); ks.lineTo(w - r, -h); ks.quadraticCurveTo(w, -h, w, -h + r); ks.lineTo(w, h - r); ks.quadraticCurveTo(w, h, w - r, h); ks.lineTo(-w + r, h); ks.quadraticCurveTo(-w, h, -w, h - r); ks.lineTo(-w, -h + r); ks.quadraticCurveTo(-w, -h, -w + r, -h); }
  const obud = new THREE.Mesh(new THREE.ExtrudeGeometry(ks, { depth: 0.024, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 6 }), cz); obud.position.set(0, EKRAN_Y, -0.012); g.add(obud);
  const belka = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.44, 18), new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.9 })); belka.rotation.z = Math.PI / 2; g.add(belka); for (const x of [-0.215, 0, 0.215]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.066, 0.016), cz); n.position.set(x, 0.03, 0); g.add(n); }
  const c = document.createElement("canvas"); c.width = 768; c.height = 480; const x = c.getContext("2d")!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const ekran = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2875), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); ekran.position.set(0, EKRAN_Y, 0.0165); g.add(ekran); const ekran2 = ekran.clone(); ekran2.rotation.y = Math.PI; ekran2.position.z = -0.0165; g.add(ekran2);
  let ost = "";
  const ustaw = (tekst: string) => {
    if (tekst === ost) return; ost = tekst; const m = document.createElement("canvas"); m.width = 96; m.height = 60; const y = m.getContext("2d", { willReadFrequently: true })!; // napis w małej rozdzielczości = raster diod
    // zmiana „10 ↑  5 ↓” (engine/aiSedziow3d): dwie duże liczby — czerwona schodzi, zielona wchodzi. Cały napis był szerszy niż ekran i ucinało numer oraz strzałkę.
    const zm = /^(\S+)\s*↑\s*(\S*)\s*↓/.exec(tekst), [a, b] = zm ? [zm[2] || "–", zm[1]] : tekst.split(/[\/↔-]/).map((s) => s.trim());
    y.fillStyle = "#000"; y.fillRect(0, 0, 96, 60); y.font = zm ? "bold 42px Arial, sans-serif" : "bold 30px Arial, sans-serif"; y.textAlign = "center"; y.textBaseline = "middle";
    if (b) { y.fillStyle = "#ff3b30"; y.fillText(a, 24, 32, 44); y.fillStyle = "#34e06a"; y.fillText(b, 72, 32, 44); } else { y.fillStyle = "#34e06a"; y.fillText(tekst, 48, 32, 92); }
    const d = y.getImageData(0, 0, 96, 60).data; x.fillStyle = "#07080a"; x.fillRect(0, 0, 768, 480); for (let j = 0; j < 60; j++) for (let i = 0; i < 96; i++) { const k = (j * 96 + i) * 4, j1 = Math.max(d[k], d[k + 1], d[k + 2]); x.fillStyle = j1 > 90 ? `rgb(${d[k]},${d[k + 1]},${d[k + 2]})` : "#121417"; x.beginPath(); x.arc(i * 8 + 4, j * 8 + 4, j1 > 90 ? 3.5 : 2.4, 0, 6.3); x.fill(); } t.needsUpdate = true;
  };
  return { g, ustaw };
}
const zaokraglona = (w: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
/** Tablica oburącz: wisi tam, gdzie klip prowadzi obie dłonie, zawsze pionowo, przodem jak sędzia; dłonie sięgają po belkę. */
function trzymajTablice(g: THREE.Object3D, r: Rig, tb: THREE.Object3D): void {
  g.add(tb); tb.userData.wszystkieLod = true; zacisnijNa(r, 0, "kij", tb); zacisnijNa(r, 1, "kij", tb); const a = V(0, 0, 0), b = V(0, 0, 0), q = new THREE.Quaternion();
  doHaka(r, () => { if (!tb.visible) return; const p = r.kosci.hand_r, l = r.kosci.hand_l, d = r.dlonie; if (!p || !l || !d) return; g.updateWorldMatrix(true, false); r.korzen.updateMatrixWorld(true); g.worldToLocal(p.getWorldPosition(a)); g.worldToLocal(l.getWorldPosition(b)); const y = (a.y + b.y) / 2, gora = Math.max(0, Math.min(1, (y - 1.1) / 0.6));
    tb.position.set((a.x + b.x) / 2 * (1 - gora), y + 0.05, Math.max((a.z + b.z) / 2, 0.34 - 0.2 * gora)); tb.rotation.set(-0.08 * gora, 0, 0); tb.updateMatrixWorld(true); g.getWorldQuaternion(q); const k = (x: number, yy: number, z: number) => V(x, yy, z).applyQuaternion(q);
    for (const [reka, zn] of [[0, -1], [1, 1]] as const) { const R = d.r[reka ? 0 : 1], s = [1, 2, 3, 4].map((f) => stawyPalca(d, reka ? 0 : 1, f, CHWYTY.kij)), os = V(0, 0, 0); for (const w of s) os.add(w.p[0]).addScaledVector(w.n[0], 0.021).addScaledVector(w.d[0], 0.014); os.multiplyScalar(0.25);
      siegnij(r, reka, tb.localToWorld(a.set(zn * BELKA, 0, 0)).clone(), os, R.kc, R.dl, k(-zn, 0, 0), k(0, 0.94, 0.34 - 0.3 * (1 - gora)), k(zn, -0.35, -0.25), 1); } });
}
/** Środek ust osoby (linia między wargami, pozycja spoczynkowa modelu) — z siatki twarzy po kształtach tej osoby. */
function srodekUst(m: THREE.SkinnedMesh): THREE.Vector3 | null {
  const P = m.geometry.getAttribute("position"), L = m.geometry.morphAttributes.position ?? [], w = m.morphTargetInfluences ?? [], rel = m.geometry.morphTargetsRelative, v = V(0, 0, 0); let y = 0, n = 0, z = 0;
  for (let i = 0; i < P.count; i++) { if (Math.abs(P.getX(i)) > 0.005 || Math.abs(P.getY(i) - 1.6917) > 0.006 || P.getZ(i) < 0.118) continue; const szew = Math.abs(P.getY(i) - 1.6917) < 0.0022; v.fromBufferAttribute(P, i); const b = v.clone(); L.forEach((a, j) => { const k = w[j]; if (k) { v.y += k * (a.getY(i) - (rel ? 0 : b.y)); v.z += k * (a.getZ(i) - (rel ? 0 : b.z)); } }); z = Math.max(z, v.z); if (szew) { y += v.y; n++; } }
  return n ? V(0, y / n, z) : null;
}
/** Gwizdek z palca wskazującego przy ustach: klip podnosi rękę do twarzy, a tu ustnik wchodzi dokładnie między wargi tej osoby. */
function gwizdekDoUst(r: Rig): void {
  const gl = glowaRig(r), sm = czesciSiatki(r, ["Skora"])[0], sk = sm?.skeleton, h = r.kosci.head, d = r.dlonie; if (!gl?.nos || !sk || !h || !d) return; const i = sk.bones.findIndex((b) => b.name === "head"); if (i < 0) return;
  const inv = sk.boneInverses[i], usta = (srodekUst(sm) ?? V(gl.nos.x, gl.nos.y - 0.037, gl.nos.z - 0.012)).applyMatrix4(inv), kier = (x: number, y: number, z: number) => V(x, y, z).transformDirection(inv), F = kier(0, 0, 1), G = kier(0, 1, 0), L = kier(1, 0, 0), cel = V(0, 0, 0), a = V(0, 0, 0), q = new THREE.Quaternion();
  const kartka = d.chwyt[1]; /* poza gwizdkiem wraca chwyt kartki */
  doHaka(r, () => { const k = r.jednorazowa; r.gwizdanie = 0; if (!k?.startsWith("sedziaGwizdek")) { d.chwyt[1] = kartka; return; } const hr = r.kosci.hand_r; if (!hr) return; r.korzen.updateMatrixWorld(true); h.localToWorld(cel.copy(usta)); const t = hr.getWorldPosition(a).distanceTo(cel), w = Math.max(0, Math.min(1, (0.62 - t) / 0.27)); if (w <= 0) { d.chwyt[1] = kartka; return; }
    zacisnijNa(r, 0, "gwizdek"); const s = stawyPalca(d, 1, 1, CHWYTY.gwizdek), pkt = s.p[1].clone().lerp(s.p[2], 0.35).addScaledVector(s.n[1], 0.042); h.getWorldQuaternion(q); const sw = (v: THREE.Vector3) => v.clone().applyQuaternion(q), e = w * w * (3 - 2 * w); r.gwizdanie = Math.max(0, e * 2 - 1); /* wargi otwierają się, gdy ustnik jest już blisko */
    siegnij(r, 0, cel, pkt, s.n[1], s.d[1], sw(F).negate(), sw(L).multiplyScalar(0.94).addScaledVector(sw(G), 0.34), V(-1, -0.8, 0.15).applyQuaternion(r.g!.getWorldQuaternion(new THREE.Quaternion())), e); });
}

/** Rekwizyty wg roli: A1/A2 — chorągiewka, S — kartka, T — tablica. Wołać zaraz po stworzeniu postaci. */
export function dodajRekwizyty(g: THREE.Object3D, r: Rig | undefined, rola: string): Rekwizyty {
  const out: Rekwizyty = {}; if (!r) return out;
  if (rola === "A1" || rola === "A2") { const f = choragiewka(); f.g.userData.wszystkieLod = true; if (wezDoReki({ g, rig: r }, 0, f.g, "kij", { punkt: V(0, 0.06, 0), skos: 0.3 })) { out.flaga = f.g; doHaka(r, () => { odchylDlon(r, 0, 0.45); f.krok([r.kosci.thigh_r, r.kosci.calf_r, r.kosci.foot_r]); }); } }
  if (rola === "S") { const k = new THREE.Mesh(new THREE.ShapeGeometry(zaokraglona(0.075, 0.105, 0.007), 5), new THREE.MeshStandardMaterial({ color: 0xf5d000, side: THREE.DoubleSide, roughness: 0.42 })); k.visible = false; if (wezDoReki({ g, rig: r }, 0, k, "karta", { punkt: V(0.004, -0.031, -0.005) })) out.kartka = k; gwizdekDoUst(r); let gw: THREE.Object3D | null | undefined; doHaka(r, () => { gw ??= g.getObjectByName("gwizdekSedziego") ?? null; if (gw) gw.visible = !k.visible; }); } // kartka i gwizdek na tym samym palcu: na czas kartki gwizdek schowany
  if (rola === "T") { const tb = tablica(); tb.g.visible = false; trzymajTablice(g, r, tb.g); out.tablica = tb; }
  return out;
}
