// OPRAWA STADIONU 3D wg rozgrywek meczu (plan: engine/oprawaStadionu): tablica centralna ligi, jamniki, kubiki 3D, dywany
// kamerowe, banery (roll-upy przy wyjściu, na barierce, za bramką), ścianka wywiadów, rękaw tunelu i osłony trybun
// w identyfikacji rozgrywek; ceremonia wyjścia (grupa „oprawaPrzedmeczowa”: łuk, postument z piłką/trofeum, koło środkowe
// z falującym banerem i osobami, banery nad/pod kołem, flagi na masztach) — widoczna tylko przy wyjściu drużyn.
// Wydajność (telefon): JEDEN atlas canvas na wszystkie nośniki (plansze + próbki barw konstrukcji) i JEDNA scalona siatka
// statyczna (1 wywołanie rysowania) + scalona siatka ceremonii; falowanie koła i flag liczone w shaderze z samej pozycji
// (bez nowych atrybutów wierzchołków — limit 16 na iOS), osoby przy kole jako jedna instancja z LOD (dalej niż 95 m — 0).
// Plansze na bandach (LED/statyczne) rysuje stadion3d przez hak zasoby/reklamy.zarejestrujTablice (rejestrujPlanszeBand).
import * as THREE from "three";
import type { OpisPlanszy, PlanOprawyStadionu } from "../../../engine/oprawaStadionu";
import { zarejestrujTablice } from "../zasoby/reklamy";
import { gotowaPlansza, rysujPlansze } from "./plansze";
import { logoSponsora } from "../../logoSponsora";
import { DL, SZ } from "../trybuny3d";
import type { ObrysTrybuny } from "../stadion3d";

/** Rejestruje plansze specjalne planu w malarzu band (wołać PRZED zbudowaniem band). */
export function rejestrujPlanszeBand(plan: PlanOprawyStadionu): void {
  for (const [id, op] of Object.entries(plan.plansze)) zarejestrujTablice(id, { rysuj: (g, x, y, w, h) => rysujPlansze(g, op, x, y, w, h), gotowe: gotowaPlansza(op) });
}

// ——— atlas ————————————————————————————————————————————————————————————————————————————————————————
type UV = [number, number, number, number];
class Atlas {
  c: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; x = 0; y = 0; wiersz = 0; sk: number;
  private odswiez: (() => void)[] = [];
  constructor(private W: number, private H: number, sk: number) {
    this.sk = sk; this.c = document.createElement("canvas"); this.c.width = W; this.c.height = H; this.g = this.c.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
  }
  /** rezerwuje komórkę w×h (px przy skali 1) z marginesem 2 px; zwraca UV i prostokąt */
  komorka(w0: number, h0: number): { uv: UV; x: number; y: number; w: number; h: number } {
    const w = Math.max(4, Math.round(w0 * this.sk)), h = Math.max(4, Math.round(h0 * this.sk)), m = 2;
    if (this.x + w + m > this.W) { this.x = 0; this.y += this.wiersz + m; this.wiersz = 0; }
    if (this.y + h > this.H) { this.y = 0; this.x = 0; this.wiersz = 0; } // przepełnienie (nie powinno się zdarzyć) — nadpisz od początku
    const x = this.x, y = this.y; this.x += w + m; this.wiersz = Math.max(this.wiersz, h);
    const e = 0.5; return { uv: [(x + e) / this.W, 1 - (y + h - e) / this.H, (x + w - e) / this.W, 1 - (y + e) / this.H], x, y, w, h };
  }
  plansza(op: OpisPlanszy, w: number, h: number, ksztalt: "prostokat" | "kolo" = "prostokat"): UV {
    const k = this.komorka(w, h);
    const rys = () => rysujPlansze(this.g, op, k.x, k.y, k.w, k.h, ksztalt);
    if (!rys()) void gotowaPlansza(op).then(() => { rys(); this.tex.needsUpdate = true; });
    return k.uv;
  }
  barwa(kolor: string): UV { const k = this.komorka(8, 8); this.g.fillStyle = kolor; this.g.fillRect(k.x, k.y, k.w, k.h); const cx = (k.uv[0] + k.uv[2]) / 2, cy = (k.uv[1] + k.uv[3]) / 2; return [cx, cy, cx, cy]; }
  /** szachownica ścianki: plansze specjalne i logo marek (logoSponsora) */
  scianka(el: (OpisPlanszy | string)[], tlo: string): UV {
    const k = this.komorka(640, 400), kol = 4, rz = 4, cw = k.w / kol, ch = k.h / rz;
    this.g.fillStyle = tlo; this.g.fillRect(k.x, k.y, k.w, k.h);
    for (let r = 0; r < rz; r++) for (let q = 0; q < kol; q++) {
      const e = el[(r * kol + q + (r % 2)) % el.length], x = k.x + q * cw + cw * 0.06, y = k.y + r * ch + ch * 0.1, w = cw * 0.88, h = ch * 0.8;
      if (typeof e !== "string") { const rys = () => rysujPlansze(this.g, e, x, y, w, h); if (!rys()) void gotowaPlansza(e).then(() => { rys(); this.tex.needsUpdate = true; }); }
      else if (typeof Image !== "undefined") { const L = logoSponsora(e, { uklad: "poziomy" }); const im = new Image(); im.onload = () => { const s = Math.min(w / L.w, h / L.h); this.g.drawImage(im, x + (w - L.w * s) / 2, y + (h - L.h * s) / 2, L.w * s, L.h * s); this.tex.needsUpdate = true; }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(L.svg); }
    }
    return k.uv;
  }
}

// ——— scalona siatka (prostokąty i pudła z UV atlasu) ———————————————————————————————————————————————
class Siatka {
  pos: number[] = []; uv: number[] = []; nor: number[] = [];
  private v = new THREE.Vector3(); private n = new THREE.Vector3();
  quad(m: THREE.Matrix4, w: number, h: number, uv: UV) {
    const P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], [u0, v0, u1, v1] = uv, U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    this.n.set(0, 0, 1).transformDirection(m);
    for (const i of [0, 1, 2, 0, 2, 3]) { this.v.set(P[i][0], P[i][1], 0).applyMatrix4(m); this.pos.push(this.v.x, this.v.y, this.v.z); this.uv.push(U[i][0], U[i][1]); this.nor.push(this.n.x, this.n.y, this.n.z); }
  }
  /** prostokąt pionowy (środek, obrót Y, pochylenie X); obustronny — tył z tą samą planszą (czytelny, nie w lustrze) */
  tablica(c: THREE.Vector3, w: number, h: number, rotY: number, uv: UV, obie = true, pochyl = 0) {
    this.quad(new THREE.Matrix4().makeRotationY(rotY).multiply(new THREE.Matrix4().makeRotationX(pochyl)).setPosition(c), w, h, uv);
    if (obie) this.quad(new THREE.Matrix4().makeRotationY(rotY + Math.PI).multiply(new THREE.Matrix4().makeRotationX(-pochyl)).setPosition(c), w, h, uv);
  }
  /** prostokąt na ziemi (y), dłuższy bok wzdłuż osi x obróconej o rotY */
  ziemia(c: THREE.Vector3, w: number, h: number, rotY: number, uv: UV) { this.quad(new THREE.Matrix4().makeRotationY(rotY).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).setPosition(c), w, h, uv); }
  /** pudło: przód/tył (±z po obrocie) z `uvP`, reszta `uvR` */
  pudlo(c: THREE.Vector3, sx: number, sy: number, sz: number, rotY: number, uvP: UV, uvR: UV, boki?: UV) {
    const R = new THREE.Matrix4().makeRotationY(rotY);
    const sc = (ob: THREE.Matrix4, d: THREE.Vector3) => new THREE.Matrix4().copy(R).multiply(ob).setPosition(c.clone().add(d.applyMatrix4(R)));
    this.quad(sc(new THREE.Matrix4(), new THREE.Vector3(0, 0, sz / 2)), sx, sy, uvP);
    this.quad(sc(new THREE.Matrix4().makeRotationY(Math.PI), new THREE.Vector3(0, 0, -sz / 2)), sx, sy, uvP);
    this.quad(sc(new THREE.Matrix4().makeRotationY(Math.PI / 2), new THREE.Vector3(sx / 2, 0, 0)), sz, sy, boki ?? uvR);
    this.quad(sc(new THREE.Matrix4().makeRotationY(-Math.PI / 2), new THREE.Vector3(-sx / 2, 0, 0)), sz, sy, boki ?? uvR);
    this.quad(sc(new THREE.Matrix4().makeRotationX(-Math.PI / 2), new THREE.Vector3(0, sy / 2, 0)), sx, sz, uvR);
  }
  /** walec (słupek, postument) z jednej barwy */
  walec(c: THREE.Vector3, r: number, h: number, uv: UV, seg = 8) {
    const g = new THREE.CylinderGeometry(r, r, h, seg, 1, false).toNonIndexed(); this.geometria(g, new THREE.Matrix4().setPosition(c), uv);
  }
  geometria(g: THREE.BufferGeometry, m: THREE.Matrix4, uv: UV) {
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { this.v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(this.v.x, this.v.y, this.v.z); this.n.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(this.n.x, this.n.y, this.n.z); this.uv.push(uv[0], uv[1]); }
    g.dispose();
  }
  mesh(mat: THREE.Material, nazwa: string): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = nazwa; return m;
  }
}

// ——— falowanie w shaderze (koło środkowe, flagi): przesunięcie z pozycji i czasu, bez nowych atrybutów ———————————————
const CZAS = { value: 0 };
function materialFalujacy(tex: THREE.Texture, tryb: "kolo" | "flaga", x0 = 0, krok = 1): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.75, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCzas = CZAS; sh.uniforms.uX0 = { value: x0 }; sh.uniforms.uKrok = { value: krok };
    sh.vertexShader = "uniform float uCzas; uniform float uX0; uniform float uKrok;\n" + sh.vertexShader.replace("#include <begin_vertex>", tryb === "kolo"
      ? `#include <begin_vertex>
  { float r = length(position.xy); float a = 0.22 * sin(position.x * 0.55 + uCzas * 2.1) * cos(position.y * 0.45 + uCzas * 1.6) + 0.12 * sin(r * 0.9 - uCzas * 3.0);
    transformed.z += a * smoothstep(0.0, 2.0, 7.5 - r * 0.6); }`
      : `#include <begin_vertex>
  { float d = mod(position.x - uX0, uKrok); float a = d * 0.16 * sin(d * 2.4 - uCzas * 5.0 + position.y * 0.6);
    transformed.z += a; transformed.y -= d * d * 0.012; }`);
  };
  m.customProgramCacheKey = () => "oprawa-fal-" + tryb;
  return m;
}

export interface OpcjeOprawy3D { obrysy: ObrysTrybuny[]; lekka: boolean; nisko: boolean; /** rękaw tunelu klubu już stoi (sponsor) */ tunelKlubu: boolean }

/** Buduje oprawę stadionu w grupie sceny. Zwraca grupę „oprawaStadionu” (userData.plan). */
export function dodajOpraweStadionu(grupa: THREE.Group, plan: PlanOprawyStadionu, o: OpcjeOprawy3D): THREE.Group | null {
  if (typeof document === "undefined") return null;
  const g = new THREE.Group(); g.name = "oprawaStadionu"; g.userData.plan = plan;
  const sk = o.lekka ? 0.5 : 1, at = new Atlas(Math.round(2048 * sk), Math.round(1024 * sk), sk);
  const P = (id: string | null | undefined) => (id ? plan.plansze[id] : undefined);
  const p = plan.rozgrywki.paleta;
  const C = { ciemny: at.barwa("#23272d"), metal: at.barwa("#9aa0a6"), bialy: at.barwa("#f2f2f2"), tlo: at.barwa(p.tlo), akcent: at.barwa(p.akcent), zloto: at.barwa("#d4af37"), pilka: at.barwa("#f7f7f4") };
  const st = new Siatka(), cer = new Siatka();
  // odległość band od linii (stadion3d: 4 m, 1,9 m z bieżnią) — z band w scenie; brak band → barierka 3 m
  let zBand = SZ / 2 + 4; { const b = grupa.children.find((x) => x.userData?.wyposazenie === "bandy"); if (b) { let m = 0; b.traverse((x) => { if ((x as THREE.Mesh).isMesh && Math.abs(x.position.z) > m && Math.abs(x.position.z) < SZ / 2 + 8) m = Math.abs(x.position.z); }); if (m > SZ / 2) zBand = m; } else if (o.nisko) zBand = SZ / 2 + 2.96; }
  // tablica centralna 6×1 m: 1. rząd na wysokości linii środkowej, po stronie widocznej z kamery głównej (naprzeciw trybuny głównej)
  const tc = P(plan.tablicaCentralna);
  if (tc) { const uv = at.plansza(tc, 768, 128); st.pudlo(new THREE.Vector3(0, 0.52, -zBand + 0.3), 6, 1, 0.12, 0, uv, C.ciemny); }
  // jamniki 200×35 cm przed 1. rzędem (połowa za bramkami)
  plan.jamniki.forEach((id, i) => { const op = P(id); if (!op) return; const uv = at.plansza(op, 384, 68);
    const zaBramka = i % 4 === 3; const x = zaBramka ? (i % 8 < 4 ? -1 : 1) * (DL / 2 + 3.2) : (i % 8 < 4 ? -1 : 1) * (10 + (i % 4) * 11);
    if (zaBramka) st.tablica(new THREE.Vector3(x, 0.2, (i % 2 ? 6 : -6)), 2, 0.35, x > 0 ? -Math.PI / 2 : Math.PI / 2, uv, false, -0.35);
    else st.tablica(new THREE.Vector3(x, 0.2, -zBand + 0.9), 2, 0.35, 0, uv, false, -0.35); });
  // kubiki 3D 120 cm za chorągiewkami narożnymi (strona widoczna w kamerze)
  if (plan.kubiki) { const op = P(plan.kubiki.plansza); if (op) { const uv = at.plansza(op, 160, 160); for (const sx of [-1, 1]) st.pudlo(new THREE.Vector3(sx * (DL / 2 + 1.6), 0.6, -SZ / 2 - 1.6), 1.2, 1.2, 1.2, sx * 0.6, uv, C.bialy, uv); } }
  // dywany kamerowe (cam carpet) na murawie za linią końcową obok bramki
  if (plan.camCarpety) { const op = P(plan.camCarpety.plansza); if (op) { const uv = at.plansza(op, 512, 136); const zs = plan.camCarpety.ile >= 4 ? [-1, 1] : [-1];
    for (const sx of [-1, 1]) for (const sz of zs) st.ziemia(new THREE.Vector3(sx * (DL / 2 + 1.6), 0.03, sz * 9.4), 5.2, 1.4, sx > 0 ? Math.PI / 2 : -Math.PI / 2, uv); } }
  // banery: roll-upy przy wyjściu z tunelu, na barierce / w 1. rzędzie, za bramką
  let nBar = 0;
  for (const b of plan.banery) {
    const op = P(b.plansza); if (!op) continue;
    if (b.miejsce === "wyjscie") { const sx = nBar++ % 2 ? 1 : -1, uv = at.plansza(op, 120, 280); const c = new THREE.Vector3(sx * 4.2, 1.05, SZ / 2 + 1.7);
      st.tablica(c, 0.85, 2, Math.PI, uv, true); st.pudlo(new THREE.Vector3(c.x, 0.05, c.z), 0.9, 0.1, 0.25, 0, C.metal, C.metal); }
    else if (b.miejsce === "barierka") { const uv = at.plansza(op, 384, 128); const x = (nBar++ % 2 ? 1 : -1) * (12 + Math.floor(nBar / 2) * 7);
      if (o.nisko) st.tablica(new THREE.Vector3(x, 0.62, -SZ / 2 - 2.9), 3, 0.9, 0, uv, true); else st.tablica(new THREE.Vector3(x, 0.5, -zBand + 0.25), 3, 1, 0, uv, true); }
    else { const uv = at.plansza(op, 384, 128); const sx = nBar++ % 2 ? 1 : -1; st.tablica(new THREE.Vector3(sx * (DL / 2 + (o.nisko ? 5.5 : 7.5)), 2.2, 0), 3, 1, sx > 0 ? -Math.PI / 2 : Math.PI / 2, uv, true); }
  }
  // ścianka wywiadów flash przy wyjściu z tunelu
  if (plan.scianka) {
    const el = plan.scianka.elementy.map((e) => P(e) ?? e);
    const uv = at.scianka(el, plan.scianka.neutralna ? p.tlo : "#ffffff");
    st.tablica(new THREE.Vector3(-16, 1.45, SZ / 2 + 4.2), 4.2, 2.6, Math.PI, uv, false); st.pudlo(new THREE.Vector3(-16, 1.45, SZ / 2 + 4.24), 4.25, 2.62, 0.05, 0, C.ciemny, C.ciemny);
    st.pudlo(new THREE.Vector3(-16, 0.06, SZ / 2 + 4.3), 4.3, 0.12, 0.6, 0, C.ciemny, C.ciemny);
  }
  // rękaw tunelu w identyfikacji rozgrywek (gdy klub nie ma własnego)
  if (plan.tunel && !o.nisko && !o.tunelKlubu) { const op = P(plan.tunel.plansza); if (op) {
    const dl = 6, z0 = SZ / 2 + 1.2, uv = at.plansza(op, 512, 96);
    const rek = new THREE.CylinderGeometry(1.45, 1.45, dl, 12, 1, true, 0, Math.PI).toNonIndexed();
    st.geometria(rek, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2, Math.PI / 2, 0)).setPosition(0, 0.95, z0 + dl / 2), C.tlo);
    for (const sx of [-1, 1]) { st.pudlo(new THREE.Vector3(sx * 1.45, 0.475, z0 + dl / 2), 0.05, 0.95, dl, 0, C.tlo, C.tlo); st.tablica(new THREE.Vector3(sx * 1.5, 1.2, z0 + dl * 0.5), dl * 0.8, dl * 0.8 / 5.3, sx * Math.PI / 2, uv, false); }
    st.tablica(new THREE.Vector3(0, 2.55, z0 - 0.02), 2.6, 0.5, Math.PI, uv, true);
  } }
  // osłony czół trybun (UEFA od play-off, turnieje) — pas na froncie trybun bocznych
  if (plan.oslonyTrybun) { const op = P(plan.oslonyTrybun); if (op) { const uv = at.plansza(op, 768, 96);
    for (const ob of o.obrysy) { if (ob.klucz !== "N" && ob.klucz !== "S") continue; const front = ob.klucz === "N" ? ob.max.z : ob.min.z; if (Math.abs(front) - zBand < 1.2) continue;
      const w = Math.min(60, (ob.max.x - ob.min.x) * 0.8), n = Math.max(1, Math.round(w / 9)); for (let i = 0; i < n; i++) st.tablica(new THREE.Vector3(-w / 2 + (i + 0.5) * (w / n), ob.min.y + 0.65, front + (ob.klucz === "N" ? 0.06 : -0.06)), w / n - 0.1, 0.8, ob.klucz === "N" ? 0 : Math.PI, uv, false); } } }
  const matSt = new THREE.MeshStandardMaterial({ map: at.tex, roughness: 0.62, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mSt = st.mesh(matSt, "oprawaStatyczna"); if (mSt) { mSt.castShadow = !o.lekka; mSt.receiveShadow = false; g.add(mSt); }

  // ——— ceremonia wyjścia (widoczna tylko przy wyjściu drużyn) ———
  const przed = new THREE.Group(); przed.name = "oprawaPrzedmeczowa"; przed.visible = false;
  if (plan.luk && !o.nisko) { const op = P(plan.luk.plansza); if (op) { const uv = at.plansza(op, 640, 104), z = SZ / 2 + 0.9;
    for (const sx of [-1, 1]) cer.pudlo(new THREE.Vector3(sx * 2.8, 1.75, z), 0.45, 3.5, 0.45, 0, C.tlo, C.tlo, C.akcent);
    cer.pudlo(new THREE.Vector3(0, 3.1, z), 6.05, 0.85, 0.35, 0, uv, C.tlo); } }
  if (plan.postument) { const c = new THREE.Vector3(o.nisko ? -3 : -2.3, 0, SZ / 2 + 0.5);
    cer.walec(new THREE.Vector3(c.x, 0.55, c.z), 0.24, 1.1, C.ciemny, 10); cer.walec(new THREE.Vector3(c.x, 1.12, c.z), 0.3, 0.05, C.akcent, 10);
    if (plan.postument.pilka === "trofeum") { const pr = new THREE.LatheGeometry([[0.02, 0], [0.12, 0.02], [0.05, 0.08], [0.04, 0.22], [0.16, 0.32], [0.2, 0.52], [0.18, 0.56]].map(([a, b]) => new THREE.Vector2(a, b)), 12).toNonIndexed(); cer.geometria(pr, new THREE.Matrix4().setPosition(c.x, 1.15, c.z), C.zloto); }
    else { const pi = new THREE.SphereGeometry(0.11, 12, 8).toNonIndexed(); cer.geometria(pi, new THREE.Matrix4().setPosition(c.x, 1.26, c.z), C.pilka); } }
  let koloMesh: THREE.Mesh | null = null, osoby: THREE.InstancedMesh | null = null;
  if (plan.kolo) { const op = P(plan.kolo.plansza); if (op) {
    const R = 7.5, cz = -3.8, uv = at.plansza(op, 512, 512, "kolo");
    const geo = new THREE.PlaneGeometry(2 * R, 2 * R, o.lekka ? 10 : 20, o.lekka ? 10 : 20); const a = geo.getAttribute("uv");
    for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
    koloMesh = new THREE.Mesh(geo, materialFalujacy(at.tex, "kolo")); koloMesh.rotation.x = -Math.PI / 2; koloMesh.position.set(0, 1.0, cz); koloMesh.name = "koloSrodkowe";
    koloMesh.onBeforeRender = () => { CZAS.value = performance.now() / 1000; }; przed.add(koloMesh);
    if (plan.kolo.banery) { const nz = P(plan.tablicaCentralna) ?? op, uvB = at.plansza(nz, 768, 128); cer.ziemia(new THREE.Vector3(0, 0.03, cz - R - 2.6), 18, 3, 0, uvB); cer.ziemia(new THREE.Vector3(0, 0.03, 12.5), 18, 3, 0, uvB); }
    // osoby trzymające baner (jedna instancja, LOD)
    const ciało = new THREE.CylinderGeometry(0.2, 0.17, 1.15, 7).translate(0, 0.6, 0), glowa = new THREE.SphereGeometry(0.12, 7, 5).translate(0, 1.32, 0);
    const pos = [...(ciało.toNonIndexed().getAttribute("position").array as Float32Array), ...(glowa.toNonIndexed().getAttribute("position").array as Float32Array)];
    const gOs = new THREE.BufferGeometry(); gOs.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gOs.computeVertexNormals(); ciało.dispose(); glowa.dispose();
    const n = plan.kolo.niesie; osoby = new THREE.InstancedMesh(gOs, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n); osoby.name = "nosiciele";
    const m4 = new THREE.Matrix4(), kol = new THREE.Color();
    for (let i = 0; i < n; i++) { const fi = (i / n) * Math.PI * 2; m4.makeRotationY(-fi).setPosition(Math.cos(fi) * (R + 0.25), 0, cz + Math.sin(fi) * (R + 0.25)); osoby.setMatrixAt(i, m4); osoby.setColorAt(i, kol.set(i % 2 ? p.akcent : "#f4f4f4")); }
    const os = osoby; os.onBeforeRender = (_r, _s, cam) => { os.count = cam.position.length() < 95 ? n : 0; }; os.frustumCulled = false; przed.add(osoby);
  } }
  // flagi na masztach przy wyjściu (UEFA, Respect, rozgrywki, państwa) — falują od masztu (shader: mod(x − x0, krok))
  if (plan.flagi.length && !o.nisko) {
    const krok = 2.5, x0 = 14.5, uvy: (UV | null)[] = [];
    plan.flagi.slice(0, 5).forEach((id, i) => { const op = P(id); uvy.push(op ? at.plansza(op, 192, 128) : null); if (op) cer.walec(new THREE.Vector3(x0 + i * krok, 2.25, SZ / 2 + 2.4), 0.035, 4.5, C.metal, 6); });
    const flagi = budujFlagi(uvy, x0, krok);
    if (flagi) { const mf = new THREE.Mesh(flagi, materialFalujacy(at.tex, "flaga", x0, krok)); mf.name = "flagi"; mf.onBeforeRender = () => { CZAS.value = performance.now() / 1000; }; przed.add(mf); }
  }
  const mCer = cer.mesh(matSt, "oprawaCeremonii"); if (mCer) przed.add(mCer);
  if (przed.children.length) g.add(przed);
  if (!o.lekka) g.traverse((x) => { if ((x as THREE.Mesh).isMesh && x.name !== "nosiciele") (x as THREE.Mesh).castShadow = true; });
  grupa.add(g);
  return g;
}

/** Flagi: płaty 1,9×1,25 m przy masztach co `krok` (od x0) ku +x, UV z atlasu; falowanie liczone od masztu: mod(x − x0, krok). */
function budujFlagi(uvy: (UV | null)[], x0: number, krok: number): THREE.BufferGeometry | null {
  const pos: number[] = [], uvs: number[] = [], nor: number[] = [];
  uvy.forEach((uv, i) => { if (!uv) return;
    const xm = x0 + i * krok, nx = 8, ny = 3, W = 1.9, H = 1.25, y0 = 3.75, z = SZ / 2 + 2.4;
    const v = (ix: number, iy: number) => { const t = ix / nx, s = iy / ny; return [xm + t * W, y0 - H / 2 + s * H, z, uv[0] + t * (uv[2] - uv[0]), uv[1] + s * (uv[3] - uv[1])]; };
    for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) {
      const a = v(ix, iy), b = v(ix + 1, iy), c = v(ix + 1, iy + 1), d = v(ix, iy + 1);
      for (const q of [a, b, c, a, c, d]) { pos.push(q[0], q[1], q[2]); uvs.push(q[3], q[4]); nor.push(0, 0, 1); }
    } });
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.computeBoundingSphere();
  return g;
}

/** Faza oprawy: „przed” — ceremonia wyjścia widoczna (łuk, koło, flagi, postument); „mecz” — schowana (zdjęta przy powitaniu). */
export function ustawFazeOprawy(grupa: THREE.Object3D, faza: "przed" | "mecz"): void {
  const p = grupa.getObjectByName("oprawaPrzedmeczowa"); if (p) p.visible = faza === "przed";
}
/** Czy w doliczonym czasie bandy LED należą do rozgrywek (hak dla sceny meczu). */
export function ledyDoliczonegoDlaRozgrywek(grupa: THREE.Object3D): boolean {
  const o = grupa.getObjectByName("oprawaStadionu"); return !!(o?.userData.plan as PlanOprawyStadionu | undefined)?.bandy.doliczonyDlaRozgrywek;
}
