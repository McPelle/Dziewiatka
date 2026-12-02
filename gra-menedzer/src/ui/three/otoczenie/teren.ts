// Teren: siatka gruntu z kolorami wierzchołków (pola w pasy z uprawą zależną od miesiąca, łąki, trawniki i ogródki
// warzywne, ściółka lasu, place przemysłowe, śnieg, błoto przy drogach polnych, opadłe liście pod drzewami) oraz
// płaskie warstwy: jezdnie (asfalt, kostka, szuter, droga gruntowa z koleinami, płyty „jumbo”), linie, chodniki,
// podjazdy, parkingi, torowiska, wody, kałuże, boiska obok. Warstwy bez zapisu głębi (bez migotania), mało wywołań.
import * as THREE from "three";
import { type Plan, FL, uprawaW } from "./plan";
import { kolorUprawy } from "./pora";
import { hp } from "./los";
import { type P2, pozaProstokatem, wSrodku } from "./geom";
import { teksturaGruntu } from "./materialy";
import { Bryly, K } from "./bryly";

const C = (h: string) => new THREE.Color(h);

class Plaska {
  p: number[] = []; c: number[] = [];
  tri(a: P2, b: P2, d: P2, k: THREE.Color) { if ((b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) < 0) [b, d] = [d, b]; this.p.push(a[0], 0, a[1], b[0], 0, b[1], d[0], 0, d[1]); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); }
  wielokat(p: P2[], k: THREE.Color) {
    if (p.length < 3) return; let tr: number[][]; try { tr = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []); } catch { return; }
    for (const [a, b, d] of tr) this.tri(p[a], p[b], p[d], k);
  }
  /** pas wzdłuż łamanej o szerokości w, przesunięty o `off` w bok */
  pas(p: P2[], w: number, k: THREE.Color, off = 0) {
    const h = w / 2;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.05) continue;
      const tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx, e = Math.min(h * 0.5, 1.5);
      const A = (s: number, o: number): P2 => [ax + tx * s + nx * o, az + tz * s + nz * o];
      const a0 = A(-e, off - h), a1 = A(-e, off + h), b0 = A(l + e, off - h), b1 = A(l + e, off + h);
      this.tri(a0, b0, b1, k); this.tri(a0, b1, a1, k);
    }
  }
  get pusta() { return !this.p.length; }
  siatka(mat: THREE.Material, kolej: number, y = 0): THREE.Mesh {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { nor[i * 3 + 1] = 1; uv[i * 2] = this.p[i * 3] / 7; uv[i * 2 + 1] = this.p[i * 3 + 2] / 7; this.p[i * 3 + 1] = y; }
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.renderOrder = kolej; m.receiveShadow = true; return m;
  }
}
const matWarstwy = (poz: number, szum: THREE.Texture | null, mokro = false): THREE.Material => {
  const o = { vertexColors: true, map: szum, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -poz, polygonOffsetUnits: -poz * 2 };
  return mokro ? new THREE.MeshStandardMaterial({ ...o, roughness: 0.28, metalness: 0.12 }) : new THREE.MeshLambertMaterial(o);
};

export interface WynikTerenu { obiekty: THREE.Object3D[]; kraw: Bryly }

export function zbudujTeren(pl: Plan, lekka: boolean): WynikTerenu {
  const w = pl.w, S = pl.siatka, sn = w.snieg, obiekty: THREE.Object3D[] = [], szum = typeof document !== "undefined" ? teksturaGruntu() : null;
  const Z = pl.klucz.length * 977;
  // ——— maska zabudowy (wirtualne pola tylko z dala od domów) ———
  const MN = 60, maska = new Uint8Array(MN * MN), drz = new Uint8Array(MN * MN * 4);
  for (let i = 0; i < S.n; i++) for (let j = 0; j < S.n; j++) { const f = S.f[j * S.n + i]; if (f & (FL.BUD | FL.MIESZK | FL.PODWORKO | FL.ZIELEN | FL.PRZEM | FL.SPORT | FL.STREFA)) maska[Math.floor(j / 5) * MN + Math.floor(i / 5)] = 1; }
  const mz = new Uint8Array(maska); for (let i = 0; i < MN; i++) for (let j = 0; j < MN; j++) if (maska[j * MN + i]) for (let di = -3; di <= 3; di++) for (let dj = -3; dj <= 3; dj++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < MN && b < MN && di * di + dj * dj <= 10) mz[b * MN + a] = 1; }
  for (const t of pl.drzewa) if (t.g !== "sosna" && t.g !== "swierk" && t.g !== "tuja") { const a = Math.floor((t.x + 300) / 5), b = Math.floor((t.z + 300) / 5); if (a >= 0 && b >= 0 && a < 120 && b < 120) drz[b * 120 + a] = Math.min(255, drz[b * 120 + a] + 1); }
  const trawa = C(w.trawa), las = C(w.pora === "zima" ? "#5a5a44" : w.pora === "jesien" ? "#5f5530" : "#3f5530"), przem = C("#8a877c"), bialy = C("#eef2f5"), bloto = C("#5a4630"), lisc = C("#b0702a");
  const laka = C(w.miesiac >= 6 && w.miesiac <= 8 ? "#8a9a4a" : w.trawa), miedza = C(w.miesiac >= 6 && w.miesiac <= 9 ? "#a8a868" : "#7d8457"), warzywnik = C(w.miesiac >= 6 && w.miesiac <= 8 ? "#5a8a3a" : "#6e5338");
  const tmp = new THREE.Color();
  const kolor = (x: number, z: number, out: THREE.Color) => {
    const f = S.get(x, z), hn = hp(Math.floor(x / 7), Math.floor(z / 7), Z + 1);
    let snW = sn;
    if (f & FL.STREFA) out.copy(trawa).multiplyScalar(0.94);
    else if (f & FL.LAS) { out.copy(las); snW *= 0.75; }
    else if (f & FL.PRZEM) out.copy(przem);
    else if (f & (FL.ROLNE | FL.LAKA) || (pl.wies && !(f & (FL.MIESZK | FL.ZIELEN | FL.SPORT | FL.PODWORKO | FL.WODA)) && !mz[Math.floor((z + 300) / 10) * MN + Math.floor((x + 300) / 10)])) {
      let pas = null; if (!(f & FL.LAKA)) for (const p of pl.pola) { if (p.wiel && (!(f & FL.ROLNE) || !wSrodku(x, z, p.wiel))) continue; pas = uprawaW(p, x, z); if (pas || p.wiel) break; }
      if (f & FL.LAKA) out.copy(laka).lerp(trawa, hn * 0.6);
      else if (pas) out.set(kolorUprawy(pas.uprawa, w, pas.h));
      else out.copy(miedza);
      if (w.bloto > 0.3 && (out.r > out.g)) out.lerp(bloto, w.bloto * 0.35);
    } else if (f & FL.ZIELEN) out.copy(trawa).offsetHSL(0, 0.03, 0.02);
    else if (f & (FL.MIESZK | FL.PODWORKO)) { out.copy(trawa); if (hp(Math.floor(x / 6), Math.floor(z / 6), Z + 2) < 0.1) out.copy(warzywnik); }
    else out.copy(trawa);
    out.offsetHSL((hn - 0.5) * 0.015, 0, (hn - 0.5) * 0.05);
    if (w.opadle > 0) { const d = drz[Math.floor((z + 300) / 5) * 120 + Math.floor((x + 300) / 5)]; if (d) out.lerp(tmp.copy(lisc).offsetHSL((hn - 0.5) * 0.06, 0, 0), Math.min(0.65, d * 0.25) * w.opadle); }
    if (w.bloto > 0.4 && pl.wies && f & FL.DROGA) out.lerp(bloto, 0.3 * w.bloto);
    if (snW > 0) out.lerp(bialy, Math.min(1, snW * (0.85 + hn * 0.15)));
  };
  { // siatka gruntu
    const krok = lekka ? 6 : 4, n = Math.round(600 / krok) + 1;
    const g = new THREE.PlaneGeometry(600, 600, n - 1, n - 1); g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position") as THREE.BufferAttribute, uv = g.getAttribute("uv") as THREE.BufferAttribute, kol = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); kolor(x, z, c); kol[i * 3] = c.r; kol[i * 3 + 1] = c.g; kol[i * 3 + 2] = c.b; uv.setXY(i, x / 5, z / 5); }
    g.setAttribute("color", new THREE.BufferAttribute(kol, 3));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: szum })); m.position.y = -0.03; m.renderOrder = -6; m.receiveShadow = true; m.name = "grunt"; obiekty.push(m);
  }
  // ——— jezdnie, chodniki, podjazdy, parkingi, tory ———
  const hx = pl.strefa.hx, hz = pl.strefa.hz;
  const jezdnie = new Plaska(), linie = new Plaska(), chodniki = new Plaska(), kraw = new Bryly();
  const mok = w.mokro > 0.45, cie = (h: string, f = 1) => C(h).multiplyScalar(f * (1 - w.mokro * 0.25));
  const asf = [cie("#45474b"), cie("#4c4e52"), cie("#55575b"), cie("#5c5e60")], kostka = cie("#9a948c"), szuter = cie(sn ? "#d8d8d4" : "#a09276"), grunt = cie(sn ? "#e0ddd6" : w.bloto > 0.5 ? "#6a5238" : "#8a7559"), plyty = cie("#a8a6a0"), trawK = C(w.trawa);
  const kChod = cie(hp(Z, 1, 3) < 0.5 ? "#a8a49c" : "#b2a39a"), kKraw = K("#b8b6b0"), bialaL = C(sn ? "#d8dcdc" : "#e8e8e0");
  for (const r of pl.drogi) for (const p of pozaProstokatem(r.p, hx, hz)) {
    if (r.nawierzchnia === "grunt") { jezdnie.pas(p, r.szer, grunt); if (!sn) for (const o of [-0.85, 0.85]) linie.pas(p, 0.45, cie("#5a4630", 0.95), o); }
    else if (r.nawierzchnia === "plyty") { jezdnie.pas(p, r.szer, trawK); for (const o of [-0.9, 0.9]) jezdnie.pas(p, 1.1, plyty, o); }
    else if (r.nawierzchnia === "szuter") jezdnie.pas(p, r.szer, szuter);
    else if (r.nawierzchnia === "kostka") jezdnie.pas(p, r.szer, kostka);
    else { jezdnie.pas(p, r.szer + (r.kraw ? 0 : 1.2), r.kraw ? asf[Math.min(3, r.k)] : C(sn ? "#dcdcd6" : "#8a8a7a")); if (!r.kraw) jezdnie.pas(p, r.szer, asf[Math.min(3, r.k)]); }
    // oznakowanie poziome
    if (r.k <= 1 && !sn && r.nawierzchnia === "asfalt") {
      for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); for (let s = 2; s < l - 3; s += 8) linie.pas([[ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l], [ax + ((bx - ax) * (s + 4)) / l, az + ((bz - az) * (s + 4)) / l]], 0.12, bialaL); }
      if (r.k === 0) for (const o of [-1, 1]) linie.pas(p, 0.12, bialaL, o * (r.szer / 2 - 0.35));
    }
    // chodniki i krawężniki
    if (r.chodnik) for (const st of r.chodnik === 2 ? [1, -1] : [r.stronaChodnika]) chodniki.pas(p, 2.2, kChod, st * (r.szer / 2 + 1.35));
    if (r.kraw && !lekka) for (const st of [1, -1]) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.3) continue; const nx = (-(bz - az) / l) * st * (r.szer / 2 + 0.08), nz = ((bx - ax) / l) * st * (r.szer / 2 + 0.08); kraw.belka([ax + nx, az + nz], [bx + nx, bz + nz], 0, 0.13, 0.16, kKraw); }
  }
  for (const u of pl.utwardzenia) chodniki.wielokat(u.p, u.rodzaj === "kostka" ? cie("#a39c92") : u.rodzaj === "beton" ? cie("#b0aca4") : szuter);
  for (const pk of pl.parkingi) jezdnie.wielokat(pk, asf[2]);
  for (const t of pl.tory) for (const p of pozaProstokatem(t, hx, hz)) { jezdnie.pas(p, 4.2, cie(sn ? "#d8dadc" : "#7d7468")); if (!lekka) for (const o of [-0.75, 0.75]) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.3) continue; const nx = (-(bz - az) / l) * o, nz = ((bx - ax) / l) * o; kraw.belka([ax + nx, az + nz], [bx + nx, bz + nz], 0.1, 0.16, 0.08, K("#7a7470")); } }
  if (!jezdnie.pusta) obiekty.push(jezdnie.siatka(matWarstwy(3, szum, mok), -4));
  if (!chodniki.pusta) obiekty.push(chodniki.siatka(matWarstwy(4, szum, mok), -3));
  if (!linie.pusta) obiekty.push(linie.siatka(matWarstwy(5, null, mok), -2));
  // ——— wody ———
  const woda = new Plaska(), kW = C(sn ? "#c9d8e2" : w.ciemno > 0.5 ? "#1a2a3a" : "#3d6f8f");
  for (const p of pl.wody) woda.wielokat(p, kW); for (const c of pl.cieki) woda.pas(c.p, c.w, kW);
  if (!woda.pusta) obiekty.push(woda.siatka(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: sn ? 0.6 : 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), -5));
  // ——— kałuże (odbijają niebo) ———
  if (pl.kaluze.length) {
    const g = new THREE.CircleGeometry(1, 10); g.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: w.ciemno > 0.5 ? 0x1a2230 : 0x9aaabb, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }), pl.kaluze.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), osY = new THREE.Vector3(0, 1, 0);
    pl.kaluze.forEach((k, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(k.x, 0.01, k.z), q.setFromAxisAngle(osY, k.rot), new THREE.Vector3(k.rx, 1, k.rz))));
    im.renderOrder = -1; im.name = "kaluze"; obiekty.push(im);
  }
  // ——— boiska obok ———
  for (const b of pl.boiska) {
    const g = new THREE.PlaneGeometry(b.dl, b.sz); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, materialBoiska(b.k, sn > 0.5)); m.position.set(b.x, 0, b.z); m.rotation.y = -b.kat; m.renderOrder = -1; obiekty.push(m);
  }
  return { obiekty, kraw };
}

const _tb = new Map<string, THREE.CanvasTexture>();
function materialBoiska(k: number, snieg: boolean): THREE.MeshLambertMaterial {
  const klucz = `${k}|${snieg}`; let t = _tb.get(klucz);
  if (!t && typeof document !== "undefined") {
    const c = document.createElement("canvas"); c.width = 256; c.height = 160; const g = c.getContext("2d")!; const W = 256, H = 160;
    g.fillStyle = ["#3f9a44", "#2fa050", "#b5473a", "#c0643a", "#dcc88f", "#7a7c80", "#b2452f"][k] ?? "#7a7c80"; g.fillRect(0, 0, W, H);
    if (k === 0) for (let i = 1; i < 12; i += 2) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect((i * W) / 12, 0, W / 12, H); }
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2;
    if (k <= 1) { g.strokeRect(3, 3, W - 6, H - 6); g.beginPath(); g.moveTo(W / 2, 3); g.lineTo(W / 2, H - 3); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 18, 0, 7); g.stroke(); g.strokeRect(3, H / 2 - 32, 34, 64); g.strokeRect(W - 37, H / 2 - 32, 34, 64); }
    else if (k === 2 || k === 3) { g.strokeRect(14, 12, W - 28, H - 24); g.beginPath(); g.moveTo(W / 2, 12); g.lineTo(W / 2, H - 12); g.stroke(); }
    if (snieg) { g.fillStyle = "rgba(245,248,255,0.75)"; g.fillRect(0, 0, W, H); }
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; _tb.set(klucz, t);
  }
  return new THREE.MeshLambertMaterial({ map: t ?? null, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
}
