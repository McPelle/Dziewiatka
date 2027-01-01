// 2.3.0 UBIÓR: torba medyczna i lodówka turystyczna przy ławce — miękka torba z klapą, zamkiem, kieszenią i dwoma uchwytami; lodówka z osobnym wiekiem, zatrzaskiem, pałąkiem i korkiem spustu.
// Dawniej dwa gładkie klocki. MODEL: wymiary i detale typowych toreb i lodówek 25–30 l; bez marek.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const G = new Map<string, THREE.BufferGeometry>(), M = new Map<string, THREE.Material>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = G.get(k); if (!g) G.set(k, (g = f())); return g; };
const mt = (k: string, f: () => THREE.Material) => { let m = M.get(k); if (!m) { m = f(); m.userData.wspolny = true; M.set(k, m); } return m; };
const kolor = (c: string, r = 0.6) => mt(`${c}|${r}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: r }));
const palak = (r: number, w: number, kat = Math.PI) => geo(`pl${r}|${w}|${kat}`, () => new THREE.TorusGeometry(r, w, 6, 16, kat));
const bryla = (x: number, y: number, z: number, r: number) => geo(`b${x}|${y}|${z}|${r}`, () => new RoundedBoxGeometry(x, y, z, 3, r));
/** Przód torby: klapa z zamkiem, okrągłe pole z krzyżem, kieszeń z lamówką i pas odblaskowy. */
function rysunekTorby(): THREE.Texture {
  const W = 512, H = 336, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); if (g) { g.fillStyle = "#c22a2a"; g.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 4) { g.fillStyle = `rgba(0,0,0,${i % 8 ? 0.035 : 0.07})`; g.fillRect(i, 0, 2, H); }
    g.fillStyle = "#9c1f1f"; g.fillRect(0, 0, W, 62); g.fillStyle = "#1a1a1c"; g.fillRect(14, 58, W - 28, 9); g.fillStyle = "#c9ccd1"; for (let i = 18; i < W - 20; i += 7) g.fillRect(i, 60, 3, 5); g.fillRect(W - 78, 52, 12, 26); // klapa, zamek, suwak
    g.strokeStyle = "rgba(20,10,10,.75)"; g.lineWidth = 5; g.strokeRect(96, 150, W - 192, 160); g.fillStyle = "rgba(0,0,0,.10)"; g.fillRect(98, 152, W - 196, 156); // kieszeń
    g.fillStyle = "#dfe3e6"; g.fillRect(0, 262, W, 20); g.fillStyle = "#f4f4f2"; g.beginPath(); g.arc(W / 2, 176, 64, 0, 7); g.fill(); g.fillStyle = "#0b8a4c"; g.beginPath(); g.arc(W / 2, 176, 57, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(W / 2 - 12, 138, 24, 76); g.fillRect(W / 2 - 38, 164, 76, 24); } // biały krzyż na zielonym — ogólny znak pierwszej pomocy (czerwony krzyż na białym to znak chroniony)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Torba medyczna; początek układu — uchwyt w dłoni, torba wisi pod nim. */
export function torbaMedyczna3d(): THREE.Group {
  const g = new THREE.Group(), bok = kolor("#b32626", 0.85), przod = mt("torba", () => new THREE.MeshStandardMaterial({ map: rysunekTorby(), roughness: 0.85 })), t = new THREE.Mesh(bryla(0.36, 0.22, 0.18, 0.035), bok); t.position.y = -0.19; g.add(t);
  for (const s of [1, -1]) { const p = new THREE.Mesh(geo("pt", () => new THREE.PlaneGeometry(0.3, 0.185)), przod); p.position.set(0, -0.19, s * 0.0908); if (s < 0) p.rotation.y = Math.PI; g.add(p); const u = new THREE.Mesh(palak(0.075, 0.009), kolor("#17181b", 0.7)); u.position.set(0, -0.085, s * 0.035); u.rotation.x = -s * 0.32; g.add(u); }
  for (const s of [1, -1]) { const k = new THREE.Mesh(bryla(0.02, 0.05, 0.06, 0.006), kolor("#17181b", 0.7)); k.position.set(s * 0.183, -0.13, 0); g.add(k); } // zaczepy paska
  return g;
}
/** Notatnik A5 w twardej oprawie (grubość wzdłuż y, 0,15 × 0,21 m): okładki, blok kartek, gumka i zakładka. */
export function notatnik3d(barwa = "#23272f"): THREE.Group {
  const g = new THREE.Group(), d = (q: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); g.add(o); }; for (const s of [1, -1]) d(bryla(0.15, 0.0022, 0.21, 0.001), kolor(barwa, 0.72), 0, s * 0.006, 0); d(bryla(0.003, 0.0138, 0.21, 0.0013), kolor(barwa, 0.72), -0.0738, 0, 0);
  d(bryla(0.144, 0.0098, 0.203, 0.0008), kolor("#efece2", 0.9), 0.001, 0, 0); d(bryla(0.005, 0.0148, 0.2106, 0.0008), kolor("#15171a", 0.8), 0.058, 0, 0); d(bryla(0.004, 0.0008, 0.03, 0.0003), kolor("#b3262b", 0.7), -0.03, 0, 0.118); return g;
}
/** Tablet w gumowym etui (grubość wzdłuż y, 0,25 × 0,17 m). `ekran` — obraz na szkle. */
export function tablet3d(ekran: THREE.Material): THREE.Group {
  const g = new THREE.Group(), d = (q: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); g.add(o); return o; }; d(bryla(0.254, 0.0125, 0.176, 0.0058), kolor("#1b1d21", 0.78), 0, 0, 0); d(bryla(0.24, 0.0012, 0.162, 0.0005), kolor("#08090b", 0.12), 0, 0.0061, 0);
  d(geo("tabE", () => new THREE.PlaneGeometry(0.226, 0.148)), ekran, 0, 0.0068, 0).rotation.x = -Math.PI / 2; d(bryla(0.022, 0.0016, 0.022, 0.0007), kolor("#0c0d0f", 0.3), 0.104, -0.0064, -0.066); return g;
}
/** Koszyk z sześcioma bidonami; początek układu — uchwyt w dłoni (oś x), bidony wiszą pod nim. */
export function koszykBidonow3d(barwa = "#1565c0"): THREE.Group {
  const g = new THREE.Group(), d = (q: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); g.add(o); return o; }, czarny = kolor("#1d2024", 0.6);
  d(geo("kosU", () => new THREE.CylinderGeometry(0.0115, 0.0115, 0.13, 14)), czarny, 0, 0, 0).rotation.z = Math.PI / 2; d(bryla(0.14, 0.014, 0.012, 0.004), czarny, 0, -0.012, 0); for (const s of [1, -1]) d(bryla(0.016, 0.27, 0.01, 0.004), czarny, s * 0.066, -0.135, 0); d(bryla(0.285, 0.012, 0.19, 0.005), czarny, 0, -0.268, 0);
  for (const y of [-0.17, -0.225]) for (const s of [1, -1]) { d(bryla(0.285, 0.012, 0.006, 0.0028), czarny, 0, y, s * 0.093); d(bryla(0.006, 0.012, 0.19, 0.0028), czarny, s * 0.1415, y, 0); }
  const bidon = geo("bidL", () => new THREE.LatheGeometry([[0, 0], [0.0325, 0], [0.0355, 0.006], [0.0355, 0.07], [0.0325, 0.082], [0.0325, 0.098], [0.0355, 0.11], [0.0355, 0.142], [0.029, 0.158], [0.0275, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 22)), kor = geo("bidK", () => new THREE.LatheGeometry([[0.0285, 0], [0.0295, 0.004], [0.0295, 0.018], [0.02, 0.026], [0.009, 0.029], [0.0085, 0.042], [0.0105, 0.046], [0.0105, 0.052], [0, 0.053]].map(([x, y]) => new THREE.Vector2(x, y)), 20)), pl = mt("bidM", () => new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, roughness: 0.35, clearcoat: 0.3 }));
  for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 0.089, z = (i < 3 ? 1 : -1) * 0.046, dy = ((i * 7) % 5) * 0.0006; d(bidon, pl, x, -0.262 + dy, z); d(kor, kolor(barwa, 0.45), x, -0.103 + dy, z); } return g;
}
/** Lodówka turystyczna 0,42 × 0,34 × 0,3 m; stoi na y = 0. */
export function lodowka3d(barwa = "#1565c0"): THREE.Group {
  const g = new THREE.Group(), dodaj = (q: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); g.add(o); return o; }, bialy = kolor("#eceff1", 0.45), ciemny = kolor("#22262c", 0.5);
  dodaj(bryla(0.4, 0.25, 0.28, 0.025), kolor(barwa, 0.42), 0, 0.127, 0); dodaj(bryla(0.42, 0.018, 0.3, 0.006), ciemny, 0, 0.254, 0); dodaj(bryla(0.425, 0.075, 0.305, 0.028), bialy, 0, 0.297, 0); dodaj(bryla(0.3, 0.012, 0.19, 0.005), kolor("#d5dade", 0.5), 0, 0.337, 0); // korpus, uszczelka, wieko, wgłębienie na kubki
  for (const s of [1, -1]) { dodaj(bryla(0.07, 0.06, 0.012, 0.005), bialy, 0, 0.25, s * 0.153); dodaj(bryla(0.03, 0.02, 0.008, 0.003), ciemny, 0, 0.243, s * 0.161); dodaj(bryla(0.26, 0.09, 0.006, 0.003), kolor("#0f4c94", 0.5), 0, 0.12, s * 0.141); const z = dodaj(geo("os", () => new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12)), bialy, s * 0.21, 0.262, 0); z.rotation.z = Math.PI / 2; } // zatrzaski, przetłoczenie, osie pałąka
  const p = dodaj(geo("pal", () => { const k = new THREE.CatmullRomCurve3([[-0.222, 0.262, 0], [-0.222, 0.24, 0.12], [-0.21, 0.215, 0.168], [0, 0.208, 0.178], [0.21, 0.215, 0.168], [0.222, 0.24, 0.12], [0.222, 0.262, 0]].map((q) => new THREE.Vector3(...(q as [number, number, number])))); return new THREE.TubeGeometry(k, 28, 0.009, 6); }), bialy, 0, 0, 0); p.name = "palak"; // opuszczony pałąk przed wiekiem
  const kr = dodaj(geo("kor", () => new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10)), bialy, 0.202, 0.035, 0.07); kr.rotation.z = Math.PI / 2; return g;
}
