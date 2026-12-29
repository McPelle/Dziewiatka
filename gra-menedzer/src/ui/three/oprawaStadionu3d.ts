// OPRAWA STADIONU 3D (łatka 1.11) — rysunek planu z engine/oprawaStadionu: tablica centralna rozgrywek naprzeciw kamery
// głównej, kubiki za chorągiewkami, łuk wejściowy i postument z piłką/trofeum przy tunelu, okrągły baner na kole środkowym
// z niosącymi (tylko przy wyjściu drużyn), flagi organizatora / RESPECT / rozgrywek na masztach, owijki czół trybun,
// stół z trofeum i baner związku (finały pucharów ZPN), akredytacje na smyczy u sztabu (UEFA, kadry).
// 1.11.2: plansze w prawdziwej identyfikacji rozgrywek — pełna oficjalna nazwa z partnerem tytularnym, barwy z identyfikacji
// 2026/27 i ORYGINALNE logo rozgrywek (to samo, które pokazują belka TV i naszywki: assets/ligi albo logo edycji kadr — adres
// obrazu podaje UI w `logoUri`, moduł nie zna plików). Nigdy logotypów stacji TV. Piłka na postumencie — piłka meczu
// (engine/pilkaRozgrywek, tekstura ui/three/pilkaTekstura).
// Wydajność (telefon): wszystkie plansze w JEDNYM atlasie canvas, elementy statyczne w jednej scalonej siatce (1 wywołanie
// rysowania), niosący koło — jedna siatka instancjonowana; animacje (falowanie koła, łopotanie flag), owijki, smycze i cienie
// włączane wg poziomu auto-jakości (engine/oprawaStadionu.elementyWgJakosci).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kodujPlansze } from "../../engine/reklamyStadionu/bandyTV";
import { elementyWgJakosci, type ElementyJakosci, type PlanOprawyStadionu, type PlanszaOprawy } from "../../engine/oprawaStadionu";
import { rysujPlanszeBandy } from "./zasoby/planszeBand";
import type { PilkaMeczu } from "../../engine/pilkaRozgrywek";
import { materialPilki } from "./pilkaTekstura";
import type { Akredytacja } from "../../engine/generatorUbioru/akredytacje";
import { DL, SZ } from "./trybuny3d";

export interface ObrysOprawy { klucz: string; min: THREE.Vector3; max: THREE.Vector3 }
export interface OprawaStadionu3D {
  grupa: THREE.Group;
  /** klatka: `wyjscie` — pozostały czas wyjścia drużyn [s] (0 = mecz trwa), `czas` — zegar sceny */
  aktualizuj: (czas: number, wyjscie: number, dt: number) => void;
  /** poziom auto-jakości (0–3) */ ustawJakosc: (j: number, lekka: boolean) => void;
  /** smycz z akredytacją na postaci (grupa postaci, kość szyi; 1.19 C: karta imienna z silnika — generatorUbioru/akredytacje) */ akredytacja: (postac: THREE.Object3D, szyja?: THREE.Object3D, karta?: Akredytacja) => void;
  plan: PlanOprawyStadionu;
}

const CW = 512, CH = 128;
const jas = (h: string) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0; return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
/** Logo wpisane w prostokąt (zachowane proporcje). */
function rysujLogo(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const pr = (img.naturalWidth || img.width || 1) / (img.naturalHeight || img.height || 1); let lw = w, lh = w / pr; if (lh > h) { lh = h; lw = h * pr; }
  g.drawImage(img, x + (w - lw) / 2, y + (h - lh) / 2, lw, lh);
}
/** Plansza rozgrywek z logo: tło w barwie identyfikacji, logo rozgrywek z lewej, pełna nazwa i etap obok, pas akcentu u dołu. */
function rysujPlanszeLogo(g: CanvasRenderingContext2D, p: PlanszaOprawy, logo: HTMLImageElement, x: number, y: number, w: number, h: number) {
  g.save(); g.fillStyle = p.tlo; g.fillRect(x, y, w, h);
  g.fillStyle = p.akcent; g.fillRect(x, y + h * 0.9, w, h * 0.1);
  rysujLogo(g, logo, x + h * 0.08, y + h * 0.06, h * 1.3, h * 0.78);
  const tx = x + h * 1.5, mx = w - h * 1.6; g.fillStyle = jas(p.tlo) > 0.55 ? "#111418" : "#ffffff"; g.textAlign = "left"; g.textBaseline = "middle";
  if (p.pod) { g.font = `900 ${Math.round(h * 0.34)}px Arial, sans-serif`; g.fillText(p.tekst, tx, y + h * 0.34, mx); g.globalAlpha = 0.85; g.font = `700 ${Math.round(h * 0.2)}px Arial, sans-serif`; g.fillText(p.pod, tx, y + h * 0.68, mx); g.globalAlpha = 1; }
  else { g.font = `900 ${Math.round(h * 0.38)}px Arial, sans-serif`; g.fillText(p.tekst, tx, y + h * 0.46, mx); }
  g.restore();
}
/** Atlas plansz: komórka 512 × 128, 2 kolumny. Z logo rozgrywek — rysowany ponownie po wczytaniu obrazu. */
function atlasPlansz(plansze: PlanszaOprawy[], logoUri?: string): { tex: THREE.CanvasTexture; uv: (i: number) => [number, number, number, number] } {
  const kol = 2, rz = Math.max(1, Math.ceil(plansze.length / kol));
  const c = document.createElement("canvas"); c.width = CW * kol; c.height = CH * rz; const x = c.getContext("2d")!;
  const rysuj = (logo?: HTMLImageElement) => plansze.forEach((p, i) => { const px = (i % kol) * CW, py = Math.floor(i / kol) * CH;
    if (logo && p.logo) rysujPlanszeLogo(x, p, logo, px, py, CW, CH); else rysujPlanszeBandy(x, kodujPlansze({ ...p, rodzaj: "rozgrywki" }), px, py, CW, CH); });
  rysuj();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  let logoIm: HTMLImageElement | undefined; const flagiIm = new Map<number, HTMLImageElement>();
  const odrysuj = () => { rysuj(logoIm); for (const [i, im] of flagiIm) x.drawImage(im, (i % kol) * CW, Math.floor(i / kol) * CH, CW, CH); tex.needsUpdate = true; };
  if (logoUri && typeof Image !== "undefined") { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { logoIm = im; odrysuj(); }; im.src = logoUri; }
  // sesja 7: flagi państwowe reprezentacji (art. 50.01 Regulaminu LN UEFA) — prawdziwe flagi z data/reprezentacje-zagraniczne/flagi
  // (SVG z Wikimedia Commons, domena publiczna), wczytywane leniwie; płachta 3 × 2 m bierze całą komórkę (proporcje wracają na płachcie)
  if (typeof Image !== "undefined" && plansze.some((p) => p.kraj)) void import("../../data/reprezentacje-zagraniczne/flagi").then(({ FLAGI }) => {
    plansze.forEach((p, i) => { const svg = p.kraj ? FLAGI[p.kraj] : undefined; if (!svg) return;
      const im = new Image(); im.onload = () => { flagiIm.set(i, im); odrysuj(); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  }).catch(() => { /* flagi opcjonalne — zostaje napis */ });
  const eu = 0.5 / c.width, ev = 0.5 / c.height;
  return { tex, uv: (i) => { const u0 = (i % kol) / kol, v1 = 1 - Math.floor(i / kol) / rz; return [u0 + eu, v1 - 1 / rz + ev, u0 + 1 / kol - eu, v1 - ev]; } };
}

/** Scalone prostokąty (dwustronne) z UV komórek atlasu. */
class Prostokaty {
  pos: number[] = []; uv: number[] = []; nor: number[] = [];
  dodaj(c: THREE.Vector3, w: number, h: number, rotY: number, uv: [number, number, number, number], tyl = true) {
    if (tyl) this.dodaj(c.clone().add(new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).multiplyScalar(-0.02)), w, h, rotY + Math.PI, uv, false);
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(c);
    const v = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => new THREE.Vector3(a, b, 0).applyMatrix4(m));
    const n = new THREE.Vector3(0, 0, 1).transformDirection(m);
    const [u0, v0, u1, v1] = uv, U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(v[i].x, v[i].y, v[i].z); this.uv.push(U[i][0], U[i][1]); this.nor.push(n.x, n.y, n.z); }
  }
  geometria(): THREE.BufferGeometry | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    return g;
  }
}

/** Tekstura banera koła: tarcza w barwach rozgrywek, wzór (gwiazdy / fala / pierścień), napis. */
function teksturaKola(k: NonNullable<PlanOprawyStadionu["koloSrodkowe"]>, logoUri?: string): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!;
  const g = x.createRadialGradient(256, 256, 20, 256, 256, 256); g.addColorStop(0, k.tlo); g.addColorStop(1, "#05070c");
  x.fillStyle = g; x.beginPath(); x.arc(256, 256, 255, 0, Math.PI * 2); x.fill();
  x.strokeStyle = k.akcent; x.lineWidth = 14; x.beginPath(); x.arc(256, 256, 242, 0, Math.PI * 2); x.stroke();
  x.fillStyle = k.akcent; x.strokeStyle = k.akcent;
  if (k.wzor === "gwiazdy") { // pierścień ośmiu gwiazd z jednego wzoru (pięcioramienne, rysowane w grze)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, cx = 256 + Math.cos(a) * 170, cy = 256 + Math.sin(a) * 170; x.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 11 : 26, b = a + (j / 10) * Math.PI * 2; x.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); } x.closePath(); x.fill(); }
  } else if (k.wzor === "fala") {
    x.lineWidth = 10; for (let w = 0; w < 3; w++) { x.beginPath(); for (let a = 0; a <= 360; a += 6) { const r = 150 + w * 26 + Math.sin((a * Math.PI) / 30) * 9; const b = (a * Math.PI) / 180; x.lineTo(256 + Math.cos(b) * r, 256 + Math.sin(b) * r); } x.stroke(); }
  } else { x.lineWidth = 6; x.beginPath(); x.arc(256, 256, 190, 0, Math.PI * 2); x.stroke(); }
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  const napisy = (zLogo: boolean) => {
    x.font = `900 ${zLogo ? 30 : 46}px Arial, sans-serif`; x.fillText(k.tekst, 256, zLogo ? 338 : k.pod ? 238 : 256, 300);
    if (k.pod) { x.font = "700 24px Arial, sans-serif"; x.globalAlpha = 0.85; x.fillText(k.pod, 256, zLogo ? 374 : 290, 280); x.globalAlpha = 1; }
  };
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (logoUri && k.logo && typeof Image !== "undefined") {
    const tloSrodka = x.getImageData(0, 0, 512, 512); napisy(false);
    const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { x.putImageData(tloSrodka, 0, 0); rysujLogo(x, im, 146, 120, 220, 180); napisy(true); t.needsUpdate = true; }; im.src = logoUri;
  } else napisy(false);
  return t;
}

/** Niosący baner (prosta sylwetka, kolory wierzchołków) — jedna geometria do siatki instancjonowanej. */
function geometriaNiosacego(kurtka: string): THREE.BufferGeometry {
  const k = new THREE.Color(kurtka);
  const czesci: [THREE.BufferGeometry, THREE.Color][] = [
    [new THREE.CylinderGeometry(0.2, 0.17, 0.62, 8).translate(0, 1.18, 0), k],
    [new THREE.CylinderGeometry(0.15, 0.13, 0.85, 8).translate(0, 0.43, 0), new THREE.Color(0x1d2230)],
    [new THREE.SphereGeometry(0.12, 10, 8).translate(0, 1.62, 0), new THREE.Color(0xd8a988)],
    [new THREE.CylinderGeometry(0.04, 0.035, 0.55, 6).rotateX(-1.1).translate(0, 1.05, -0.24), k],
  ];
  const pos: number[] = [], nor: number[] = [], kol: number[] = [];
  for (const [g0, c] of czesci) { const g = g0.toNonIndexed(); const P = g.getAttribute("position"), N = g.getAttribute("normal"); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); kol.push(c.r, c.g, c.b); } g.dispose(); g0.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  return g;
}

/** Buduje oprawę stadionu do sceny meczu. `bandyZ` — odległość band od linii bocznej (stadion3d: 4 m, z bieżnią 1,9 m). */
export function zbudujOpraweStadionu(plan: PlanOprawyStadionu, o: { obrysy?: ObrysOprawy[]; bandyOdl?: number; jakosc: number; lekka: boolean; barierka?: boolean; /** adres obrazu logo rozgrywek (UI: logoOprawy) */ logoUri?: string; /** piłka meczu na postument */ pilka?: PilkaMeczu; zima?: boolean }): OprawaStadionu3D {
  const grupa = new THREE.Group(); grupa.name = "oprawaStadionu";
  const wyjscieG = new THREE.Group(); wyjscieG.name = "oprawaWyjscia"; grupa.add(wyjscieG);
  const nie = (): OprawaStadionu3D => ({ grupa, aktualizuj: () => undefined, ustawJakosc: () => undefined, akredytacja: () => undefined, plan });
  if (typeof document === "undefined") return nie();
  const odl = o.bandyOdl ?? 4;
  const zDal = -(SZ / 2 + (o.barierka ? 3 : odl)); // linia band/barierki naprzeciw kamery głównej
  // ——— atlas plansz ———
  const plansze: PlanszaOprawy[] = []; const idx = (p: PlanszaOprawy | null | undefined) => { if (!p) return -1; const k = plansze.findIndex((x) => x.tekst === p.tekst && x.pod === p.pod && x.tlo === p.tlo); if (k >= 0) return k; plansze.push(p); return plansze.length - 1; };
  const iTab = idx(plan.tablicaCentralna), iLuk = idx(plan.luk), iPost = idx(plan.postument?.plansza), iKub = idx(plan.kubiki), iOw = idx(plan.owijki), iZw = idx(plan.banerZwiazku);
  const iFlag = plan.flagi.map((f) => idx(f));
  if (!plansze.length && !plan.koloSrodkowe && !plan.stolTrofeum) return nie();
  const at = plansze.length ? atlasPlansz(plansze, o.logoUri) : null;
  const matPl = at ? new THREE.MeshStandardMaterial({ map: at.tex, roughness: 0.6, side: THREE.FrontSide }) : null;
  const matStal = new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.5, metalness: 0.5 });
  const cienie: THREE.Mesh[] = [];
  // ——— statyczne (cały mecz): tablica centralna, kubiki, baner związku ———
  const stat = new Prostokaty();
  if (at && iTab >= 0) { // 6 × 1 m, 1. rząd reklam (przed bandami), stelaż na krótkich nogach
    stat.dodaj(new THREE.Vector3(0, 0.62, zDal + 0.6), 6, 1, 0, at.uv(iTab));
    for (const sx of [-2.7, 2.7]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), matStal); n.position.set(sx, 0.31, zDal + 0.62); grupa.add(n); }
  }
  if (at && iKub >= 0) for (const sx of [-1, 1]) { // kubiki 1,2 m za chorągiewkami po stronie kamery (widać je w planie ogólnym)
    const c = new THREE.Vector3(sx * (DL / 2 + 1.6), 0.6, -(SZ / 2 + 1.6));
    for (let f = 0; f < 4; f++) { const a = (f * Math.PI) / 2; stat.dodaj(c.clone().add(new THREE.Vector3(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6)), 1.2, 1.2, a, at.uv(iKub), false); }
  }
  if (at && iZw >= 0) for (const x of [-14, 14]) stat.dodaj(new THREE.Vector3(x, 0.6, zDal + 0.12), 3, 1, 0, at.uv(iZw));
  const gS = stat.geometria(); if (gS && matPl) { const m = new THREE.Mesh(gS, matPl); m.name = "oprawaStatyczna"; grupa.add(m); cienie.push(m); }
  // ——— owijki czół trybun (pas 0,9 m wzdłuż frontu trybun, twarzą do boiska) ———
  let owijki: THREE.Mesh | null = null;
  if (at && iOw >= 0 && o.obrysy?.length) {
    const ow = new Prostokaty();
    for (const b of o.obrysy) {
      const y = Math.max(1.4, b.min.y + 1.1), dz = b.max.z - b.min.z;
      if (b.klucz === "S") for (let x = b.min.x + 3; x + 6 <= b.max.x - 1; x += 6.2) ow.dodaj(new THREE.Vector3(x + 3, y, b.min.z - 0.08), 6, 0.9, Math.PI, at.uv(iOw), false);
      else if (b.klucz === "N") for (let x = b.min.x + 3; x + 6 <= b.max.x - 1; x += 6.2) ow.dodaj(new THREE.Vector3(x + 3, y, b.max.z + 0.08), 6, 0.9, 0, at.uv(iOw), false);
      else if (b.klucz === "W" && dz > 8) for (let z = b.min.z + 2; z + 6 <= b.max.z - 1; z += 6.2) ow.dodaj(new THREE.Vector3(b.max.x + 0.08, y, z + 3), 6, 0.9, Math.PI / 2, at.uv(iOw), false);
      else if (b.klucz === "E" && dz > 8) for (let z = b.min.z + 2; z + 6 <= b.max.z - 1; z += 6.2) ow.dodaj(new THREE.Vector3(b.min.x - 0.08, y, z + 3), 6, 0.9, -Math.PI / 2, at.uv(iOw), false);
    }
    const g = ow.geometria(); if (g && matPl) { owijki = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: at.tex, roughness: 0.7, emissive: 0xffffff, emissiveMap: at.tex, emissiveIntensity: 0.15 })); owijki.name = "owijkiTrybun"; grupa.add(owijki); }
  }
  // ——— flagi na masztach za bandami naprzeciw kamery ———
  const uFlagT = { value: 0 }, uFlagA = { value: 0 };
  const flagi = new THREE.Group(); flagi.name = "flagiOprawy";
  if (at && iFlag.length) {
    const n = iFlag.length, matF = new THREE.MeshStandardMaterial({ map: at.tex, roughness: 0.8, side: THREE.DoubleSide });
    matF.onBeforeCompile = (sh) => {
      sh.uniforms.uFlagT = uFlagT; sh.uniforms.uFlagA = uFlagA;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uFlagT; uniform float uFlagA;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n{ transformed.z += sin(uFlagT * 5.0 - aFu * 6.6 + position.x * 0.3) * 0.18 * aFu * uFlagA; }")
        .replace("#include <common>", "#include <common>\nattribute float aFu;");
    };
    matF.customProgramCacheKey = () => "oprawa-flaga";
    // maszty i płachty — po jednej scalonej siatce (2 wywołania rysowania na wszystkie flagi)
    const maszty: THREE.BufferGeometry[] = [], placht: THREE.BufferGeometry[] = [];
    iFlag.forEach((fi, k) => {
      const x = (k - (n - 1) / 2) * 7.5, z = zDal - 2.2;
      maszty.push(new THREE.CylinderGeometry(0.05, 0.06, 7.2, 6).translate(x, 3.6, z));
      const geo = new THREE.PlaneGeometry(3, 2, 8, 1); const [u0, v0, u1, v1] = at.uv(fi); const U = geo.getAttribute("uv") as THREE.BufferAttribute;
      const fu = new Float32Array(U.count); for (let i = 0; i < U.count; i++) { fu[i] = U.getX(i); U.setXY(i, u0 + U.getX(i) * (u1 - u0), v0 + U.getY(i) * (v1 - v0)); }
      geo.setAttribute("aFu", new THREE.BufferAttribute(fu, 1)); // 0 przy drzewcu → 1 na końcu płachty
      geo.translate(1.5 + x + 0.06, 6.0, z); placht.push(geo);
    });
    const gm = mergeGeometries(maszty), gp = mergeGeometries(placht);
    if (gm) flagi.add(new THREE.Mesh(gm, matStal)); if (gp) flagi.add(new THREE.Mesh(gp, matF));
    for (const g of [...maszty, ...placht]) g.dispose();
    grupa.add(flagi);
  }
  // ——— łuk wejściowy i postument przy tunelu (tylko do wyjścia drużyn) ———
  const zT = SZ / 2 + 0.9;
  let luk: THREE.Group | null = null, postument: THREE.Group | null = null;
  if (at && matPl && iLuk >= 0) {
    luk = new THREE.Group(); luk.name = "lukWejsciowy";
    const matL = new THREE.MeshStandardMaterial({ color: new THREE.Color(plan.luk!.tlo), roughness: 0.55 });
    for (const sx of [-2.3, 2.3]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.3, 0.5), matL); s.position.set(sx, 1.65, zT); luk.add(s); }
    const belka = new Prostokaty(); belka.dodaj(new THREE.Vector3(0, 3.0, zT - 0.27), 5.0, 1.0, Math.PI, at.uv(iLuk)); belka.dodaj(new THREE.Vector3(0, 3.0, zT + 0.27), 5.0, 1.0, 0, at.uv(iLuk), false);
    const gb = belka.geometria(); if (gb) luk.add(new THREE.Mesh(gb, matPl));
    const rama = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.0, 0.5), matL); rama.position.set(0, 3.0, zT); luk.add(rama);
    wyjscieG.add(luk);
  }
  if (plan.postument) {
    postument = new THREE.Group(); postument.name = "postument";
    const matP = new THREE.MeshStandardMaterial({ color: new THREE.Color(plan.postument.plansza.tlo), roughness: 0.4, metalness: 0.2 });
    const slup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.05, 12), matP); slup.position.set(3.2, 0.525, zT - 0.3); postument.add(slup);
    if (plan.postument.co === "trofeum") {
      const zloto = new THREE.MeshStandardMaterial({ color: 0xd9b24a, roughness: 0.25, metalness: 0.9 });
      const noga = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.3, 12), zloto); noga.position.set(3.2, 1.2, zT - 0.3); postument.add(noga);
      const czasza = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.08, 0.34, 16), zloto); czasza.position.set(3.2, 1.52, zT - 0.3); postument.add(czasza);
    } else {
      const mp = o.pilka ? materialPilki(o.pilka, { zima: !!o.zima, jakosc: o.jakosc, lekka: o.lekka }) : new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 });
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), mp); p.name = "pilkaPostumentu"; p.position.set(3.2, 1.16, zT - 0.3); p.rotation.y = -Math.PI / 2; postument.add(p);
    }
    wyjscieG.add(postument);
  }
  // ——— koło środkowe: baner + niosący (od startu wyjścia do zejścia przed ustawieniem drużyn) ———
  let kolo: THREE.Mesh | null = null, niosacy: THREE.InstancedMesh | null = null, koloBaza: Float32Array | null = null;
  const R = 9.15, NIOS = 14, Y_KOLA = 0.95;
  if (plan.koloSrodkowe) {
    const g = new THREE.RingGeometry(0.05, R, 40, 6); g.rotateX(-Math.PI / 2);
    const P = g.getAttribute("position") as THREE.BufferAttribute; P.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)) / R; P.setY(i, Y_KOLA - 0.45 * (1 - r * r)); } // ugięty do środka
    koloBaza = new Float32Array(P.array as ArrayLike<number>);
    kolo = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: teksturaKola(plan.koloSrodkowe, o.logoUri), roughness: 0.75, side: THREE.DoubleSide }));
    kolo.name = "banerKola"; wyjscieG.add(kolo);
    niosacy = new THREE.InstancedMesh(geometriaNiosacego(plan.koloSrodkowe.akcent), new THREE.MeshLambertMaterial({ vertexColors: true }), NIOS);
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < NIOS; i++) { const a = (i / NIOS) * Math.PI * 2, x = Math.cos(a) * (R + 0.35), z = Math.sin(a) * (R + 0.35); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-x, -z) + Math.PI); mm.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1)); niosacy.setMatrixAt(i, mm); }
    niosacy.name = "niosacyKola"; wyjscieG.add(niosacy);
  }
  // ——— stół z trofeum i medalami (finały pucharów ZPN) ———
  if (plan.stolTrofeum) {
    const st = new THREE.Group(); st.name = "stolTrofeum";
    const blat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 0.8), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.8 })); blat.position.set(-4.5, 0.375, SZ / 2 + 2.2); st.add(blat);
    const zloto = new THREE.MeshStandardMaterial({ color: 0xd9b24a, roughness: 0.25, metalness: 0.9 });
    const puchar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.07, 0.42, 14), zloto); puchar.position.set(-4.5, 0.96, SZ / 2 + 2.2); st.add(puchar);
    for (let i = 0; i < 6; i++) { const md = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10), zloto); md.position.set(-5.2 + i * 0.13 + (i > 2 ? 0.9 : 0), 0.76, SZ / 2 + 2.0); st.add(md); }
    grupa.add(st);
  }
  // ——— akredytacje na smyczy ———
  const smycze: THREE.Object3D[] = [];
  let texKarty: THREE.CanvasTexture | null = null, geoAkr: THREE.BufferGeometry | null = null, matAkr: THREE.Material | null = null;
  // 1.19 C: karta imienna (własny projekt): pas rozgrywek z napisem, pas kategorii, miejsce na zdjęcie, nazwisko, funkcja,
  // strefy dostępu i numer karty; smycz w barwie rozgrywek (paski czytają kolor z górnego pasa karty)
  /** 2.2.0: karta i smycz zawsze na ubraniu — u tęższych osób chowały się w piersi (przesunięta sama głębia o 12 cm; plecy nadal zasłaniają) */
  const naUbraniu = <M extends THREE.Material>(m: M): M => { m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 blizej = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, 0.12, 0.0 ) ); gl_Position.z = blizej.z / blizej.w * gl_Position.w; }"); }; m.customProgramCacheKey = () => "akredytacjaBlizej"; return m; };
  const matKart = new Map<string, THREE.Material>();
  const materialKarty = (k: Akredytacja): THREE.Material => {
    const kl = `${k.numer}|${k.nazwisko}|${k.etykieta}`; let m = matKart.get(kl); if (m) return m;
    const c = document.createElement("canvas"); c.width = 128; c.height = 192; const x = c.getContext("2d")!;
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, 128, 192);
    x.fillStyle = k.smycz; x.fillRect(0, 0, 128, 40); x.fillStyle = "#ffffff"; x.font = "900 20px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(k.napis, 64, 21, 118);
    x.fillStyle = k.pas; x.fillRect(0, 40, 128, 14); x.fillStyle = "#ffffff"; x.font = "800 11px Arial"; x.fillText(k.etykieta, 64, 47.5, 120);
    x.fillStyle = "#c7ccd3"; x.fillRect(10, 62, 40, 50); x.fillStyle = "#9aa3ad"; x.beginPath(); x.arc(30, 80, 10, 0, Math.PI * 2); x.fill(); x.fillRect(16, 94, 28, 18);
    x.fillStyle = "#1b1f24"; x.textAlign = "left"; x.font = "800 12px Arial"; x.fillText(k.nazwisko.split(" ").slice(-1)[0] ?? "", 56, 72, 68); x.font = "600 10px Arial"; x.fillText(k.nazwisko.split(" ").slice(0, -1).join(" "), 56, 88, 68);
    k.strefy.forEach((z, i) => { x.fillStyle = k.pas; x.fillRect(10 + i * 24, 124, 20, 22); x.fillStyle = "#ffffff"; x.font = "900 15px Arial"; x.textAlign = "center"; x.fillText(String(z), 20 + i * 24, 136); });
    x.fillStyle = "#1b1f24"; x.font = "600 10px monospace"; x.textAlign = "center"; x.fillText(k.numer, 64, 166); for (let i = 0; i < 26; i++) if ((parseInt(k.numer[i % 6], 10) + i) % 3) x.fillRect(16 + i * 3.7, 174, 2, 10);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; m = naUbraniu(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); matKart.set(kl, m); return m;
  };
  const akredytacja = (postac: THREE.Object3D, szyja?: THREE.Object3D, karta?: Akredytacja) => {
    if (!plan.akredytacje) return;
    if (!texKarty) { const c = document.createElement("canvas"); c.width = 64; c.height = 96; const x = c.getContext("2d")!; x.fillStyle = "#ffffff"; x.fillRect(0, 0, 64, 96); x.fillStyle = plan.akredytacje.kolor; x.fillRect(0, 0, 64, 26); x.fillStyle = "#ffffff"; x.font = "900 16px Arial"; x.textAlign = "center"; x.fillText(plan.akredytacje.napis, 32, 19); x.fillStyle = "#9aa3ad"; x.fillRect(10, 36, 22, 28); x.fillStyle = "#1b1f24"; for (let i = 0; i < 3; i++) x.fillRect(36, 40 + i * 9, 20, 4); texKarty = new THREE.CanvasTexture(c); texKarty.colorSpace = THREE.SRGBColorSpace; }
    if (!geoAkr) { // karta + dwa paski smyczy w jednej geometrii (1 wywołanie na osobę); paski biorą barwę z górnego pasa karty
      // 1.19 C: karta na wysokości mostka (wcześniej wisiała na brzuchu), paski od karku do górnych rogów karty
      const karta = new THREE.PlaneGeometry(0.09, 0.13).translate(0, -0.25, 0.2);
      const paski = [-1, 1].map((sx) => { const b = new THREE.BoxGeometry(0.012, 0.2, 0.004); b.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(sx * 0.045, -0.09, 0.165), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, sx * 0.17)), new THREE.Vector3(1, 1, 1))); const U = b.getAttribute("uv") as THREE.BufferAttribute; for (let i = 0; i < U.count; i++) U.setXY(i, 0.5, 0.9); return b; });
      geoAkr = mergeGeometries([karta.toNonIndexed(), ...paski.map((b) => b.toNonIndexed())]); karta.dispose(); paski.forEach((b) => b.dispose());
      matAkr = naUbraniu(new THREE.MeshLambertMaterial({ map: texKarty, side: THREE.DoubleSide }));
    }
    if (!geoAkr || !matAkr) return;
    const g = new THREE.Mesh(geoAkr, karta ? materialKarty(karta) : matAkr); g.name = "akredytacja"; g.visible = el.akredytacje;
    // w układzie postaci (przód = +z, stopy y = 0); kość szyi — tylko jako punkt zaczepienia wysokości
    postac.updateMatrixWorld(true);
    let y = 1.5; if (szyja) { const w = szyja.getWorldPosition(new THREE.Vector3()); y = postac.worldToLocal(w).y - 0.02; }
    g.position.set(0, y, 0); postac.add(g); smycze.push(g);
  };
  // ——— jakość ———
  let el: ElementyJakosci = elementyWgJakosci(o.jakosc, o.lekka);
  const ustawJakosc = (j: number, lekka: boolean) => {
    el = elementyWgJakosci(j, lekka);
    if (owijki) owijki.visible = el.owijki;
    for (const s of smycze) s.visible = el.akredytacje;
    uFlagA.value = el.flagiAnimowane ? 1 : 0;
    for (const m of [...cienie, ...(luk ? [luk] : []), ...(postument ? [postument] : [])]) m.traverse((x) => { if ((x as THREE.Mesh).isMesh) (x as THREE.Mesh).castShadow = el.cienieOprawy; });
    if (kolo && !el.falowanieKola && koloBaza) { const P = kolo.geometry.getAttribute("position") as THREE.BufferAttribute; (P.array as Float32Array).set(koloBaza); P.needsUpdate = true; }
  };
  ustawJakosc(o.jakosc, o.lekka);
  wyjscieG.visible = false;
  let wyjscieBylo = false;
  const aktualizuj = (czas: number, wyjscie: number, dt: number) => {
    void dt;
    uFlagT.value = czas;
    if (wyjscie > 0) wyjscieBylo = true;
    // łuk i postument do połowy wyjścia (sędzia zabiera piłkę, łuk zdejmowany poza kadrem), koło do ustawienia drużyn
    wyjscieG.visible = wyjscie > 0;
    if (luk) luk.visible = wyjscie > 5;
    if (postument) postument.visible = wyjscie > 8.2;
    if (kolo) { const w = wyjscie > 6.3; kolo.visible = w; if (niosacy) niosacy.visible = w;
      if (w && el.falowanieKola && koloBaza) { const P = kolo.geometry.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < P.count; i++) { const x = koloBaza[i * 3], z = koloBaza[i * 3 + 2], r = Math.hypot(x, z) / R, a = Math.atan2(z, x);
          P.setY(i, koloBaza[i * 3 + 1] + (Math.sin(a * 3 + czas * 2.4) * 0.22 + Math.sin(a * 5 - czas * 3.1) * 0.08) * r * r + Math.sin(czas * 1.7 + r * 4) * 0.06 * (1 - r)); }
        P.needsUpdate = true; } }
    if (!wyjscieBylo && wyjscie <= 0) wyjscieG.visible = false;
  };
  return { grupa, aktualizuj, ustawJakosc, akredytacja, plan };
}
