// Paczka P3 (pkt 49) — bryła 3D trofeum z projektu silnika (engine/projektyTrofeow): korpus obrotowy (Lathe) wg profilu formy,
// uchwyty (rurki po krzywej), cokół (okrągły / kwadratowy / ośmiokątny, 1–3 pięter), emaliowany pas w barwach związku,
// zdobienie (gwiazdy, wieniec, pas, piłka, fasety) i grawerowana tabliczka. Skala jak modele z Blendera: podstawa w y=0,
// wysokość wg projektu (0,38–0,66 m). Tabliczka (canvas) tylko w przeglądarce.
import * as THREE from "three";
import { projektTrofeum, type MetalTrofeum, type ProjektTrofeum } from "../../engine/projektyTrofeow";

const METAL: Record<MetalTrofeum, { kolor: number; szorstkosc: number }> = {
  zloto: { kolor: 0xd9b24a, szorstkosc: 0.2 },
  srebro: { kolor: 0xd6dbe3, szorstkosc: 0.16 },
  braz: { kolor: 0xb8733a, szorstkosc: 0.28 },
  platyna: { kolor: 0xe9edf2, szorstkosc: 0.1 },
};
const cache = new Map<string, THREE.Object3D>();

function tabliczka(tekst: string, metal: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(0.16, 0.035);
  if (typeof document === "undefined") return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: metal, metalness: 0.8, roughness: 0.3 }));
  const c = document.createElement("canvas"); c.width = 512; c.height = 112; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 112); g.addColorStop(0, "#e9d08a"); g.addColorStop(0.5, "#c9a44f"); g.addColorStop(1, "#a8822f");
  x.fillStyle = g; x.fillRect(0, 0, 512, 112); x.strokeStyle = "#6e5420"; x.lineWidth = 6; x.strokeRect(6, 6, 500, 100);
  x.fillStyle = "#2b1d0c"; x.textAlign = "center"; x.textBaseline = "middle";
  let r = 46; x.font = `bold ${r}px Georgia, serif`; while (x.measureText(tekst).width > 470 && r > 18) { r -= 2; x.font = `bold ${r}px Georgia, serif`; }
  x.fillText(tekst, 256, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, metalness: 0.55, roughness: 0.35 }));
}

function cokol(p: ProjektTrofeum, matMetal: THREE.Material): { grupa: THREE.Group; wys: number; front: number } {
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: p.cokol, roughness: 0.35, metalness: 0.15 });
  let y = 0, r = 0.13 + p.wysokosc * 0.06, front = r;
  for (let i = 0; i < p.pietra; i++) {
    const h = 0.045 - i * 0.008;
    const geo = p.podstawa === "okragla" ? new THREE.CylinderGeometry(r * 0.96, r, h, 48)
      : p.podstawa === "osmiokatna" ? new THREE.CylinderGeometry(r * 0.96, r, h, 8)
      : new THREE.BoxGeometry(r * 1.7, h, r * 1.7);
    const m = new THREE.Mesh(geo, mat); m.position.y = y + h / 2; if (p.podstawa === "osmiokatna") m.rotation.y = Math.PI / 8; g.add(m);
    // listwa metalu na krawędzi piętra
    const lis = p.podstawa === "kwadratowa" ? new THREE.Mesh(new THREE.BoxGeometry(r * 1.72, 0.004, r * 1.72), matMetal) : new THREE.Mesh(new THREE.CylinderGeometry(r * 1.005, r * 1.005, 0.004, p.podstawa === "osmiokatna" ? 8 : 48), matMetal);
    lis.position.y = y + h - 0.002; if (p.podstawa === "osmiokatna") lis.rotation.y = Math.PI / 8; g.add(lis);
    if (i === 0) front = p.podstawa === "kwadratowa" ? r * 0.85 : r * (p.podstawa === "osmiokatna" ? 0.92 : 0.96);
    y += h; r *= 0.82;
  }
  return { grupa: g, wys: y, front };
}

/** Zbuduj trofeum z projektu (klucz z prefiksem „proj:” albo bez). Wynik klonowany z pamięci podręcznej. */
export function trofeumProceduralne(klucz: string): THREE.Object3D | null {
  const k = klucz.replace(/^proj:/, "");
  const z = cache.get(k); if (z) return z.clone(true);
  const p = projektTrofeum(k); if (!p) return null;
  const o = zbuduj(p); cache.set(k, o); return o.clone(true);
}

export function zbuduj(p: ProjektTrofeum): THREE.Group {
  const root = new THREE.Group(); root.name = `proj:${p.klucz}`;
  const M = METAL[p.metal];
  const matMetal = new THREE.MeshStandardMaterial({ color: M.kolor, metalness: 1, roughness: M.szorstkosc, envMapIntensity: 1.2 });
  const matEmalia = new THREE.MeshStandardMaterial({ color: p.emalia, metalness: 0.2, roughness: 0.25 });
  const matEmalia2 = new THREE.MeshStandardMaterial({ color: p.emalia2, metalness: 0.2, roughness: 0.25 });
  const { grupa: baza, wys: hB, front } = cokol(p, matMetal); root.add(baza);
  const H = p.wysokosc - hB; // korpus
  const pts = p.profil.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r * H), y * H));
  const korpus = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), matMetal); korpus.position.y = hB; korpus.rotation.y = Math.PI; // szew bryły z tyłu
  /** promień korpusu na wysokości y (0..1) — interpolacja profilu */
  const rAt = (y: number) => { const pr = p.profil; for (let i = 1; i < pr.length; i++) if (pr[i][1] >= y) { const [r0, y0] = pr[i - 1], [r1, y1] = pr[i]; return r0 + (r1 - r0) * ((y - y0) / Math.max(1e-6, y1 - y0)); } return pr[pr.length - 1][0]; }; korpus.castShadow = true; root.add(korpus);
  // wnętrze czaszy (ciemniejsze) — od góry nie widać „pustki”
  if (p.forma !== "obelisk") {
    const top = p.profil[p.profil.length - 1];
    const wn = new THREE.Mesh(new THREE.CircleGeometry(top[0] * H * 0.96, 48), new THREE.MeshStandardMaterial({ color: new THREE.Color(M.kolor).multiplyScalar(0.55), metalness: 1, roughness: 0.3 }));
    wn.rotation.x = -Math.PI / 2; wn.position.y = hB + top[1] * H - 0.004; root.add(wn);
  }
  // pas emalii na największym obwodzie czaszy
  const iMax = p.profil.reduce((b, v, i) => (v[1] > 0.3 && v[0] > p.profil[b][0] ? i : b), Math.floor(p.profil.length / 2));
  const [rM, yM] = p.profil[iMax];
  const pas = new THREE.Mesh(new THREE.CylinderGeometry(rM * H * 1.012, rM * H * 1.012, H * 0.05, 64, 1, true), matEmalia); pas.position.y = hB + yM * H; root.add(pas);
  const pas2 = new THREE.Mesh(new THREE.CylinderGeometry(rM * H * 1.014, rM * H * 1.014, H * 0.014, 64, 1, true), matEmalia2); pas2.position.y = hB + yM * H + H * 0.034; root.add(pas2);
  // zdobienie
  const yZd = hB + yM * H, rZd = rM * H * 1.02;
  if (p.zdobienie === "gwiazdy") {
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.006 : 0.014; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const g = new THREE.Mesh(geo, matMetal); g.position.set(Math.sin(a) * (rZd + 0.002), yZd - H * 0.07, Math.cos(a) * (rZd + 0.002)); g.rotation.y = a; root.add(g); }
  } else if (p.zdobienie === "wieniec") {
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const l = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), matMetal); l.scale.set(0.5, 1.4, 0.35); l.position.set(Math.sin(a) * rZd, yZd - H * 0.08 + (i % 2) * 0.006, Math.cos(a) * rZd); l.rotation.z = (i % 2 ? 0.5 : -0.5); l.rotation.y = a; root.add(l); }
  } else if (p.zdobienie === "pas") {
    for (const d of [-0.09, 0.1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rZd * (1 - Math.abs(d) * 0.4), 0.003, 8, 64), matMetal); t.rotation.x = Math.PI / 2; t.position.y = yZd + d * H; root.add(t); }
  } else if (p.zdobienie === "pilka") {
    const top = p.profil[p.profil.length - 1];
    const pil = new THREE.Mesh(new THREE.IcosahedronGeometry(Math.min(0.05, top[0] * H * 0.5 + 0.02), 1), matMetal); pil.position.y = hB + top[1] * H + 0.035; root.add(pil);
    const nozka = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.02, 12), matMetal); nozka.position.y = hB + top[1] * H + 0.005; root.add(nozka);
  } else {
    // fasetowany „klejnot” na trzonie (oktaedr spłaszczony) w barwie emalii, z metalowymi pierścieniami
    const yK = p.forma === "patera" ? 0.32 : 0.2, rK = rAt(yK) * H + 0.014;
    const kl = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: p.emalia2, metalness: 0.5, roughness: 0.15, flatShading: true })); kl.scale.set(rK, rK * 0.9, rK); kl.position.y = hB + yK * H; root.add(kl);
    for (const d of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(rAt(yK) * H + 0.004, 0.0035, 8, 32), matMetal); o.rotation.x = Math.PI / 2; o.position.y = hB + yK * H + d * rK * 0.95; root.add(o); }
  }
  // uchwyty: łuki od krawędzi czaszy do jej dołu
  if (p.uchwyty) {
    // uchwyty od krawędzi czaszy (y≈0,9) do jej brzuśca (y≈0,58) — łuk wyraźnie odstający od korpusu
    const yG = p.forma === "obelisk" ? 0.75 : p.forma === "patera" ? 0.76 : 0.9, yD = p.forma === "patera" ? 0.62 : p.forma === "obelisk" ? 0.4 : 0.58;
    for (let i = 0; i < p.uchwyty; i++) {
      const a = (i / p.uchwyty) * Math.PI * 2; // 2 uchwyty po bokach (oś x), 3 — co 120°
      const r1 = rAt(yG) * H, r2 = rAt(yD) * H, y1 = hB + yG * H, y2 = hB + yD * H, wyst = 0.045 + H * 0.05;
      const krz = new THREE.CubicBezierCurve3(new THREE.Vector3(r1 * 0.98, y1, 0), new THREE.Vector3(r1 + wyst, y1 + 0.02, 0), new THREE.Vector3(r2 + wyst, y2 - 0.01, 0), new THREE.Vector3(r2, y2, 0));
      const u = new THREE.Mesh(new THREE.TubeGeometry(krz, 24, 0.0065, 10, false), matMetal); u.rotation.y = a; u.castShadow = true; root.add(u);
    }
  }
  // wieczko obelisku / kielicha: emaliowany guz
  if (p.forma === "obelisk") { const g = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), matEmalia2); g.position.y = hB + H * 0.9; root.add(g); }
  // tabliczka na froncie cokołu
  const tb = tabliczka(p.tabliczka, M.kolor); tb.position.set(0, Math.max(0.018, hB * 0.38), front + 0.0015); root.add(tb);
  // wstęgi w barwach związku dla finalisty nie ma — finalista: mniejszy, inny metal (projekt silnika)
  root.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return root;
}
