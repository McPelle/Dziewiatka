// Detale czyniące każdy stadion INNYM — z „DNA stadionu” (haszDna("stadion:" + nazwa klubu) → losDna) i realiów ligi:
// piłkochwyty za bramkami, kontenery szatni (klasa A/B), budka spikera, bufet z grillem i ludźmi (dymiący grill), flagi na
// masztach przy wejściu, zegar, tablica wyników (LED z nazwami i wynikiem / ręczna z blaszanymi cyframi / brak), napis
// z krzesełek na trybunie głównej. Modele z Blendera (zasoby/detale.ts), postacie z atlasu kibiców (Blender/MPFB) z wyglądem
// z DNA osób tła (dnaTla + profilWygladu) — każda inna. Tanio: instancje, jedna tekstura tablicy przerysowywana tylko przy zmianie.
import * as THREE from "three";
import { haszDna, losDna, dnaTla, profilWygladu } from "../../engine/dna";
import { czesciDetalu, type Detal } from "./zasobyBlender";
import { KIBICE_ATLAS, KIBICE_KOL, KIBICE_MASKA, KIBICE_N, KIBICE_WIER } from "./zasoby/kibice";
import { U_UBIOR, ubiorKibica } from "./zasoby/ubiorKibicow";
import { DL, SZ, frontBoku, pelnyBok } from "./trybuny3d";
import type { BokTrybuny, KsztaltStadionu } from "../../data/ksztaltyStadionow";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow";

export interface KontekstDetali {
  nazwa: string; skrot: string; poziom: number; poj: number; kol1: string; kol2: string; ks: KsztaltStadionu;
  strony: Partial<Record<BokTrybuny, number>>; y0: number; noc: boolean; snieg: boolean; deszcz: boolean; lekka: boolean;
  /** telebimy w narożnikach prawdziwej bryły */ telebimy?: { x: number; y: number; z: number; rotY: number; szer: number; wys: number }[];
  tablicaZawieszona?: { x: number; y: number; z: number } | null; dachS: boolean;
  /** rodzaj tablicy z oprawy szczebla meczu (realizmMeczu: telebim / elektroniczna / ręczna / brak); brak pola — z DNA obiektu */ rodzajTablicy?: "telebim" | "elektroniczna" | "reczna" | "brak";
}
/** Barwy i nazwa rozgrywek na tablicy LED (engine/realizmMeczu/oprawaRozgrywek: paleta, krotka; zegar ze stanBelki). */
export interface OprawaTablicy { tlo: string; akcent: string; wynikTlo: string; wynikTekst: string; napis?: string; zegar?: string }
export interface Detale { aktualizuj: (t: number) => void; /** karne — wynik serii rzutów karnych („4:3”), wyświetlany zamiast minuty */ tablica: (dom: string, gosc: string, gd: number, gg: number, min: number, karne?: string, oprawa?: OprawaTablicy) => void; maTablice: boolean }

/** DNA stadionu — wspólne dla wszystkich losowań wyglądu obiektu (stałe dla klubu). */
export const dnaStadionu = (nazwa: string) => losDna(haszDna("stadion:" + nazwa));

function wstaw(g: THREE.Group, det: Detal, x: number, z: number, rot: number, s = 1, kolor?: THREE.Color | string, cien = true): boolean {
  const cz = czesciDetalu(det); if (!cz) return false;
  const o = new THREE.Group();
  for (const { geo, mat } of cz) {
    let m = mat;
    if (kolor && (mat.name === "kolor" || mat.name === "lakier")) { m = (mat as THREE.MeshStandardMaterial).clone(); (m as THREE.MeshStandardMaterial).color.set(kolor); }
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = cien; mesh.receiveShadow = cien; mesh.name = mat.name; o.add(mesh);
  }
  o.position.set(x, 0, z); o.rotation.y = rot; o.scale.setScalar(s); o.name = det; g.add(o); return true;
}

let _matLudzi: THREE.MeshLambertMaterial | null = null;
/** Postacie tła z atlasu kibiców (64 osoby z Blendera): kafel = osoba, ubranie z DNA (zasoby/ubiorKibicow: koszulka = kolor
 *  instancji, kurtka = aKurtka, wybór wg pory roku U_UBIOR) barwione tylko w masce ubrania — twarze i włosy bez zmian. */
function materialLudzi(): THREE.MeshLambertMaterial {
  if (_matLudzi) return _matLudzi;
  const ld = new THREE.TextureLoader(), t = ld.load(KIBICE_ATLAS), mk = ld.load(KIBICE_MASKA); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uMaska = { value: mk }; sh.uniforms.uZima = U_UBIOR.uZima;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aOsoba; attribute vec3 aKurtka; attribute float aInd; varying vec3 vKurtka; varying float vIndL;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKurtka = aKurtka; vIndL = aInd;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\nvMapUv = vec2((vMapUv.x + mod(aOsoba, ${KIBICE_KOL}.0)) / ${KIBICE_KOL}.0, (vMapUv.y + (${KIBICE_WIER}.0 - 1.0 - floor(aOsoba / ${KIBICE_KOL}.0))) / ${KIBICE_WIER}.0);`);
    // three r170: kolor instancji we fragmencie = USE_COLOR (color_fragment mnożyłby całą postać — liczymy sami, tylko w masce)
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uMaska; uniform float uZima; varying vec3 vKurtka; varying float vIndL;")
      .replace("#include <color_fragment>", `#if defined(USE_COLOR)
{ float mk = texture2D(uMaska, vMapUv).r, yk = fract(vMapUv.y * ${KIBICE_WIER}.0);
  float kurt = step(fract(vIndL * 11.17 + 0.37), min(1.0, uZima * 1.06)), golK = kurt * step(yk, 0.6) * (1.0 - mk); // kurtka zakrywa gołe ręce / nogi osoby atlasu
  vec3 gora = mix(vColor, vKurtka, kurt);
  vec3 ubr = mix(vec3(0.16, 0.19, 0.26), gora, smoothstep(0.38, 0.44, yk));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.08), golK);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * ubr * 1.15, max(mk, golK)); }
#endif`);
  };
  m.customProgramCacheKey = () => "ludzie-tla";
  _matLudzi = m; return m;
}
/** Grupa ludzi tła (stojących) w podanych miejscach — wygląd każdej osoby z DNA tła stadionu. */
function ludzie(nazwa: string, miejsca: { x: number; z: number; rot: number }[], nr0: number, kol: [string, string] = ["#c8102e", "#ffffff"]): THREE.InstancedMesh | null {
  if (!miejsca.length) return null;
  const geo = new THREE.PlaneGeometry(0.6, 1.75); geo.translate(0, 0.875, 0);
  const n = miejsca.length, osoba = new Float32Array(n), kurtka = new Float32Array(n * 3), ind = new Float32Array(n);
  const im = new THREE.InstancedMesh(geo, materialLudzi(), n);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), osY = new THREE.Vector3(0, 1, 0);
  miejsca.forEach((p, i) => {
    const dna = dnaTla("kibic", "stadion:" + nazwa, nr0 + i), pr = profilWygladu(dna, "kibic"), r = losDna(dna);
    osoba[i] = Math.floor(r() * KIBICE_N);
    q.setFromAxisAngle(osY, p.rot); mtx.compose(v.set(p.x, 0, p.z), q, sc.set(pr.postura.budowa, pr.postura.wzrost, 1)); im.setMatrixAt(i, mtx);
    const u = ubiorKibica(dna, kol[0], kol[1]); im.setColorAt(i, c.set(u.koszulka)); c.set(u.kurtka).toArray(kurtka, i * 3); ind[i] = ((dna >>> 2) % 9973) / 9973;
  });
  geo.setAttribute("aOsoba", new THREE.InstancedBufferAttribute(osoba, 1)); geo.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(kurtka, 3)); geo.setAttribute("aInd", new THREE.InstancedBufferAttribute(ind, 1));
  im.castShadow = false; return im;
}

/** Siatka piłkochwytu / ogrodzenia (drobne oczka) — jedna tekstura. */
let _texSiatki: THREE.CanvasTexture | null = null;
function texSiatki(): THREE.CanvasTexture {
  if (_texSiatki) return _texSiatki;
  const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d")!; x.strokeStyle = "rgba(30,40,35,0.75)"; x.lineWidth = 1.5;
  for (let i = 0; i <= 32; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 32); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(32, i); x.stroke(); }
  _texSiatki = new THREE.CanvasTexture(c); _texSiatki.wrapS = _texSiatki.wrapT = THREE.RepeatWrapping; _texSiatki.colorSpace = THREE.SRGBColorSpace; return _texSiatki;
}

/** Tekstura tablicy wyników: LED (nazwy, wynik, minuta) albo ręczna (białe blaszane cyfry na zielonym/czarnym tle). */
function rysujTablice(c: HTMLCanvasElement, led: boolean, dom: string, gosc: string, gd: number, gg: number, min: number, tlo: string, karne?: string, o?: OprawaTablicy) {
  // sesja 7 (4K): płótno 1024×512, rysunek w układzie 256×128 przeskalowany (ostre napisy i cyfry z bliska)
  const x = c.getContext("2d")!, W = 256, H = 128; x.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
  x.fillStyle = led ? "#050505" : tlo; x.fillRect(0, 0, W, H);
  x.textAlign = "center"; x.textBaseline = "middle";
  if (led && o) { // oprawa rozgrywek: pasek z nazwą u góry, skróty w akcencie, wynik na polach wynikTlo, zegar ze stanu belki
    x.fillStyle = o.tlo; x.fillRect(0, 0, W, H * 0.2); x.fillStyle = o.akcent; x.fillRect(0, H * 0.2, W, 3);
    x.fillStyle = "#ffffff"; { const nap = (o.napis ?? "").toUpperCase(); let f = 18; x.font = `bold ${f}px Arial`; while (x.measureText(nap).width > W * 0.94 && f > 12) { f--; x.font = `bold ${f}px Arial`; } x.fillText(nap, W * 0.5, H * 0.11, W * 0.94); } // 2.1.24: długa nazwa rozgrywek z fazą — mniejszy krój zamiast mocnego ściśnięcia
    x.fillStyle = o.akcent; x.font = "bold 28px Arial"; x.fillText(dom.slice(0, 4).toUpperCase(), W * 0.25, H * 0.33, W * 0.42); x.fillText(gosc.slice(0, 4).toUpperCase(), W * 0.75, H * 0.33, W * 0.42);
    for (const [v, cx] of [[gd, 0.3], [gg, 0.7]] as [number, number][]) { x.fillStyle = o.wynikTlo; x.fillRect(W * cx - 34, H * 0.44, 68, H * 0.36); x.fillStyle = o.wynikTekst; x.font = "bold 58px Arial"; x.fillText(String(v), W * cx, H * 0.63); }
    x.fillStyle = "#ffffff"; x.font = "bold 50px Arial"; x.fillText(":", W * 0.5, H * 0.6);
    x.fillStyle = "#ff3a2a"; x.font = "bold 22px Arial"; x.fillText(karne ? `KARNE ${karne}` : o.zegar ?? `${Math.min(120, Math.max(0, Math.floor(min)))}'`, W * 0.5, H * 0.91);
    x.fillStyle = "rgba(0,0,0,0.45)"; for (let i = 0; i < W; i += 4) x.fillRect(i, 0, 1, H); for (let j = 0; j < H; j += 4) x.fillRect(0, j, W, 1); // siatka diod
  } else if (led) {
    x.fillStyle = "#ffb000"; x.font = "bold 34px Arial"; x.fillText(dom.slice(0, 4).toUpperCase(), W * 0.25, H * 0.2, W * 0.42); x.fillText(gosc.slice(0, 4).toUpperCase(), W * 0.75, H * 0.2, W * 0.42);
    x.fillStyle = "#ffffff"; x.font = "bold 80px Arial"; x.fillText(`${gd}`, W * 0.3, H * 0.6); x.fillText(`${gg}`, W * 0.7, H * 0.6); x.fillText(":", W * 0.5, H * 0.57);
    x.fillStyle = "#ff3a2a"; x.font = "bold 26px Arial"; x.fillText(karne ? `KARNE ${karne}` : `${Math.min(120, Math.max(0, Math.floor(min)))}'`, W * 0.5, H * 0.9);
    x.fillStyle = "rgba(0,0,0,0.45)"; for (let i = 0; i < W; i += 4) x.fillRect(i, 0, 1, H); for (let j = 0; j < H; j += 4) x.fillRect(0, j, W, 1); // siatka diod
  } else {
    x.fillStyle = "#f2f2f2"; x.font = "bold 22px Arial"; x.fillText("GOSPODARZE", W * 0.26, H * 0.2, W * 0.46); x.fillText("GOŚCIE", W * 0.74, H * 0.2, W * 0.46); // sesja 7: bez nachodzenia napisów
    for (const [v, cx] of [[gd, 0.26], [gg, 0.74]] as [number, number][]) { // blaszane tabliczki z cyframi
      x.fillStyle = "#f4f4ee"; x.fillRect(W * cx - 46, H * 0.36, 92, H * 0.56); x.fillStyle = "#151515"; x.font = "bold 96px Arial"; x.fillText(String(v), W * cx, H * 0.66);
    }
    if (karne) { x.fillStyle = "#f2f2f2"; x.font = "bold 22px Arial"; x.fillText(`k. ${karne}`, W * 0.5, H * 0.64); } // seria karnych kredą na tablicy
  }
}

export function dodajDetale(grupa: THREE.Group, k: KontekstDetali): Detale {
  const r = dnaStadionu(k.nazwa), p = k.poziom, lek = k.lekka;
  const g = new THREE.Group(); g.name = "detale-stadionu"; grupa.add(g);
  const zS = frontBoku("S") + (k.strony.S ?? 0), zN = frontBoku("N") + (k.strony.N ?? 0); // tył trybuny (front poza pasem bezpieczeństwa)
  const bieznia = !!k.ks.bieznia;
  const animacje: ((t: number) => void)[] = [];
  // ——— piłkochwyty za bramkami (gdy za bramką nie ma trybuny; niższe ligi prawie zawsze) ———
  if (!bieznia) {
    const pos: number[] = [], uv: number[] = [], slupy = new THREE.Group();
    const matSl = new THREE.MeshLambertMaterial({ color: r() < 0.5 ? 0x4f6b52 : 0x8a8f94 });
    for (const sx of [-1, 1] as const) {
      const bok: BokTrybuny = sx < 0 ? "W" : "E";
      if (k.strony[bok] && p <= 4) continue;
      if (r() < (p >= 6 ? 0.15 : 0.35)) continue;
      const x = sx * (DL / 2 + (k.strony[bok] ? 4.5 : 7 + r() * 5)), szer = 30 + r() * 24, h = 5 + r() * 4 + (p <= 5 ? 1.5 : 0);
      pos.push(x, 0, -szer / 2, x, 0, szer / 2, x, h, szer / 2, x, 0, -szer / 2, x, h, szer / 2, x, h, -szer / 2);
      uv.push(0, 0, szer / 0.9, 0, szer / 0.9, h / 0.9, 0, 0, szer / 0.9, h / 0.9, 0, h / 0.9);
      const geoSl = new THREE.CylinderGeometry(0.07, 0.09, h, 6); geoSl.translate(0, h / 2, 0);
      const ileS = Math.ceil(szer / 6) + 1, im = new THREE.InstancedMesh(geoSl, matSl, ileS), m4 = new THREE.Matrix4();
      for (let i = 0; i < ileS; i++) { m4.makeTranslation(x, 0, -szer / 2 + (i * szer) / (ileS - 1)); im.setMatrixAt(i, m4); }
      slupy.add(im);
    }
    if (pos.length) {
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); sg.computeVertexNormals();
      const siatkaP = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: texSiatki(), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, depthWrite: false }));
      siatkaP.name = "siatkaPilkochwytu"; siatkaP.userData.wyposazenie = slupy.userData.wyposazenie = "pilkochwyt"; // wolno w pasie za bramką (tester kolizji boiska)
      g.add(siatkaP, slupy);
    }
  }
  // ——— zaplecze niższych lig: kontenery szatni, budka spikera, bufet z grillem i ludźmi ———
  const strBud = r() < 0.5 ? -1 : 1; // przy którym narożniku stoi zaplecze (z DNA)
  // po której stronie: najczęściej naprzeciw kamery TV (N) — tam, gdzie patrzy widz; obrót modeli przodem do boiska
  const sZ = r() < 0.75 ? -1 : 1, zB = sZ < 0 ? zN : zS, rotB = sZ < 0 ? 0 : Math.PI;
  const zZap = sZ * (zB + 6 + r() * 4);
  if (p >= 7 || k.poj < 400) {
    const KOL = ["#2d6db5", "#3a8a4a", "#e8e8e2", "#c9c2a8", "#8a8f96", "#b5472d"], ile = 1 + Math.floor(r() * (p >= 8 ? 3 : 2)), kk = KOL[Math.floor(r() * KOL.length)];
    for (let i = 0; i < ile; i++) wstaw(g, "kontener", strBud * (DL / 2 - 6 - i * 6.6), zZap + sZ * (r() < 0.2 ? 3 : 0), rotB, 1, i && r() < 0.3 ? KOL[Math.floor(r() * KOL.length)] : kk, !lek);
  }
  if (p >= 5 && p <= 9 && r() < 0.65) wstaw(g, "budka", -strBud * (8 + r() * 14), sZ * (zB + 4.5), rotB, 1, r() < 0.5 ? "#e8e4d8" : "#7a5a3a", !lek);
  const ludzieMiejsca: { x: number; z: number; rot: number }[] = [];
  let dym: THREE.Points | null = null;
  if (p >= 5 && r() < 0.8) {
    const bx = strBud * (DL / 2 - 2 - r() * 8), bz = sZ * (zB + 8 + r() * 5);
    const markiza = ["#c8102e", "#1d3f94", "#2f8a3a", "#f2c230", k.kol1][Math.floor(r() * 5)];
    wstaw(g, "bufet", bx, bz, rotB + (r() - 0.5) * 0.3, 1, markiza, !lek);
    const grill = p >= 6 || r() < 0.5;
    if (grill) {
      const gx = bx - strBud * 5, gz = bz - sZ; wstaw(g, "grill", gx, gz, Math.PI / 2 * strBud, 1, ["#c8102e", "#f2f2f2", "#2f8a3a"][Math.floor(r() * 3)], !lek);
      if (!lek) { // dym z grilla: kilka kropek unoszących się w shaderze-free (aktualizacja pozycji na CPU, 24 punkty)
        const n = 24, pz = new Float32Array(n * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pz, 3));
        dym = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xd8d8d8, size: 0.9, transparent: true, opacity: 0.35, depthWrite: false }));
        const d = dym; g.add(d); d.frustumCulled = false;
        animacje.push((t) => { for (let i = 0; i < n; i++) { const f = (t * 0.35 + i / n) % 1; pz[i * 3] = gx + Math.sin(i * 1.7 + t) * 0.3 + f * 1.2; pz[i * 3 + 1] = 1.1 + f * 4; pz[i * 3 + 2] = gz + Math.cos(i * 2.3) * 0.3; } geo.attributes.position.needsUpdate = true; });
      }
      for (let i = 0; i < 2 + Math.floor(r() * 4); i++) ludzieMiejsca.push({ x: gx + (r() - 0.5) * 4, z: gz - sZ * (1.5 + r() * 2.5), rot: rotB + Math.PI + (r() - 0.5) });
    }
    for (let i = 0; i < 2 + Math.floor(r() * 5); i++) ludzieMiejsca.push({ x: bx + (r() - 0.5) * 3, z: bz - sZ * (2.2 + i * 0.7 + r() * 0.3), rot: rotB + Math.PI + (r() - 0.5) * 0.6 });
  }
  // kibice przy barierce za bramką / na nasypie (niższe ligi bez trybun za bramkami)
  if (p >= 6) for (let i = 0; i < 4 + Math.floor(r() * 10); i++) { const sx = r() < 0.6 ? -1 : 1; ludzieMiejsca.push({ x: sx * (DL / 2 + 4.5 + r() * 2), z: (r() - 0.5) * SZ * 0.8, rot: sx > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
  { const im = ludzie(k.nazwa, ludzieMiejsca, 0, [k.kol1, k.kol2]); if (im) { im.userData.wyposazenie = "ludzie"; g.add(im); } }
  // ——— flagi na masztach przy wejściu (Polska, klub, trzecia: barwy gminy/regionu z DNA) ———
  const flagi: THREE.Mesh[] = [];
  if (p <= 8 && r() < 0.75) {
    const n = p <= 4 ? 3 + Math.floor(r() * 3) : 2 + Math.floor(r() * 2), fx = -strBud * (DL / 2 - 4 - r() * 10), fz = sZ * (zB + 3 + r() * 6);
    const barwy: [string, string][] = [["#ffffff", "#dc143c"], [k.kol1, k.kol2], [["#f2c230", "#1d3f94", "#2f8a3a", "#c8102e"][Math.floor(r() * 4)], "#ffffff"], [k.kol2, k.kol1], ["#003399", "#ffcc00"]];
    const matM = new THREE.MeshLambertMaterial({ color: 0xd8dadc });
    for (let i = 0; i < n; i++) {
      const h = 8 + (p <= 4 ? 3 : 0), x = fx + i * 2.4;
      const maszt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, h, 6), matM); maszt.position.set(x, h / 2, fz); g.add(maszt);
      const c = document.createElement("canvas"); c.width = 32; c.height = 20; const cx = c.getContext("2d")!; const [a, b] = barwy[i % barwy.length];
      cx.fillStyle = a; cx.fillRect(0, 0, 32, 10); cx.fillStyle = b; cx.fillRect(0, 10, 32, 10); if (i === 4) { cx.fillStyle = "#003399"; cx.fillRect(0, 0, 32, 20); cx.fillStyle = "#ffcc00"; for (let s = 0; s < 12; s++) cx.fillRect(16 + Math.cos(s / 1.9) * 6, 10 + Math.sin(s / 1.9) * 6, 1.5, 1.5); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.PlaneGeometry(1.8, 1.1, 6, 1); geo.translate(0.9, 0, 0);
      const fl = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); fl.position.set(x + 0.05, h - 0.6, fz); fl.name = "flagaMasztu"; g.add(fl); flagi.push(fl);
    }
    const kier = r() * Math.PI * 2; // kierunek wiatru (z DNA dnia — stały dla obiektu w tej scenie)
    animacje.push((t) => { flagi.forEach((f, i) => { f.rotation.y = kier + Math.sin(t * 1.6 + i) * 0.25; const pz = f.geometry.attributes.position as THREE.BufferAttribute; for (let j = 0; j < pz.count; j++) { const x = pz.getX(j); pz.setZ(j, Math.sin(t * 5 + x * 3 + i) * 0.12 * x); } pz.needsUpdate = true; }); });
  }
  // ——— zegar (część obiektów) ———
  if (p <= 6 && r() < 0.45) wstaw(g, "zegar", strBud * (DL / 2 - 4 - r() * 12), sZ * (zB + 1.5), rotB, 1, undefined, !lek);
  // ——— tablica wyników: LED (wyższe ligi), ręczna (IV liga – A klasa), w klasie B często brak ———
  const led0 = p <= 4 || (p <= 6 && r() < 0.25), ma0 = !(p >= 8 && r() < 0.55); // losy z DNA obiektu jak dotąd (ten sam ciąg dalszych detali)
  const led = k.rodzajTablicy ? k.rodzajTablicy === "telebim" || k.rodzajTablicy === "elektroniczna" : led0;
  const maTablice = k.rodzajTablicy ? k.rodzajTablicy !== "brak" : ma0;
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
  const tloR = r() < 0.6 ? "#1d3d1d" : "#151515";
  const texT = new THREE.CanvasTexture(cv); texT.colorSpace = THREE.SRGBColorSpace; texT.anisotropy = 4;
  let ostatni = "";
  const tablica = (dom: string, gosc: string, gd: number, gg: number, min: number, karne?: string, o?: OprawaTablicy) => {
    const kl = `${dom}|${gosc}|${gd}|${gg}|${led ? Math.floor(min) : 0}|${karne ?? ""}|${led && o ? `${o.napis}|${o.zegar}|${o.tlo}` : ""}`; if (kl === ostatni || !maTablice) return; ostatni = kl;
    rysujTablice(cv, led, dom, gosc, gd, gg, min, tloR, karne, o); texT.needsUpdate = true;
  };
  tablica(k.skrot, "GOŚCIE", 0, 0, 0);
  if (maTablice) {
    const ekr = new THREE.MeshBasicMaterial({ map: texT, toneMapped: false });
    if (k.telebimy?.length && led) {
      const ob = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.8 });
      for (const q of k.telebimy) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(q.szer, q.wys), ekr); m.position.set(q.x, q.y, q.z); m.rotation.y = q.rotY; m.name = "telebim"; g.add(m);
        const o = new THREE.Mesh(new THREE.BoxGeometry(q.szer + 0.5, q.wys + 0.5, 0.5), ob); o.position.set(q.x - 0.6 * Math.sin(q.rotY), q.y, q.z - 0.6 * Math.cos(q.rotY)); o.rotation.y = q.rotY; o.name = "telebim:obudowa"; g.add(o);
      }
    } else if (k.tablicaZawieszona && led) { // pod dachem trybuny za bramką: tylko ekran
      const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), ekr); m.position.set(k.tablicaZawieszona.x + 0.25, k.tablicaZawieszona.y, k.tablicaZawieszona.z); m.rotation.y = Math.PI / 2; g.add(m);
    } else {
      const det: Detal = led ? "tablica_led" : "tablica_reczna";
      const tx = -(DL / 2 + (k.strony.W ?? 0) + (bieznia ? 40 : 10) + r() * 6), tz = (r() - 0.5) * 20;
      if (wstaw(g, det, tx, tz, Math.PI / 2, led && p >= 5 ? 0.75 : 1, undefined, !lek)) {
        const o = g.getObjectByName(det)!; o.traverse((x) => { const mm = x as THREE.Mesh; if (mm.isMesh && mm.name === "ekran") { // ekran: nowa płaszczyzna z teksturą w miejscu pola „ekran"
          mm.geometry.computeBoundingBox(); const bb = mm.geometry.boundingBox!, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ekr); pl.position.set((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, bb.max.z + 0.03); mm.add(pl); } });
      }
    }
  }
  // ——— napis z krzesełek na trybunie głównej (jednopoziomowej) ———
  const tS = k.ks.trybuny.S;
  if (tS && (tS.p ?? 1) === 1 && (k.strony.S ?? 0) > 6 && p <= 6 && r() < 0.7) {
    const front = frontBoku("S", bieznia), y0 = tS.stara ? 0.6 : k.y0, R1 = tS.stara ? 0.34 : 0.4, GL = 0.8;
    const n1 = Math.round(((k.strony.S ?? 0) - 0.4) / GL), L = (bieznia ? 84.39 : pelnyBok("S")) * Math.max(0.1, Math.min(1, tS.d ?? 1));
    const tekst = (k.skrot.length >= 3 ? k.skrot : nazwaWyswietlana(k.nazwa).split(" ")[0]).toUpperCase().slice(0, 8); // napis z krzesełek: nazwa wyświetlana (DNA stadionu po kluczu)
    const w = Math.min(L * 0.8, tekst.length * Math.min(11, n1 * 0.8 * 1.25)), n = Math.min(n1 - 1, 22);
    if (n >= 6 && w > 8) {
      const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d")!;
      x.fillStyle = k.kol2.toLowerCase() === "#ffffff" || r() < 0.5 ? "#ffffff" : k.kol2; x.font = "900 112px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
      x.save(); x.translate(256, 64); x.scale(1, -1); x.fillText(tekst, 0, 4, 500); x.restore(); // odwrócone w pionie: v rośnie od frontu w górę trybuny
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const pos: number[] = [], uv: number[] = [];
      for (let i = 0; i < n; i++) { // każdy rząd osobny pasek na stopniu (bez „latania" nad schodkami)
        const zz0 = front + i * GL + 0.05, zz1 = zz0 + GL * 0.75, y = y0 + i * R1 + 0.04, v0 = i / n, v1 = (i + 0.85) / n;
        pos.push(-w / 2, y, zz0, w / 2, y, zz0, w / 2, y, zz1, -w / 2, y, zz0, w / 2, y, zz1, -w / 2, y, zz1);
        uv.push(1, 1 - v0, 0, 1 - v0, 0, 1 - v1, 1, 1 - v0, 0, 1 - v1, 1, 1 - v1);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.name = "napis-krzeselka"; g.add(m);
    }
  }
  return { aktualizuj: (t) => { for (const a of animacje) a(t); }, tablica, maTablice };
}

// ——— bandy reklamowe z lokalnymi firmami (WYMYŚLONE, generyczne — żadnych prawdziwych marek) ———
const BRANZE = ["Piekarnia", "Auto-Serwis", "Hydraulika", "Usługi Remontowe", "Kwiaciarnia", "Zakład Stolarski", "Sklep Spożywczy", "Masarnia", "Apteka", "Pizzeria",
  "Transport", "Dachy i Rynny", "Okna-Drzwi", "Weterynarz", "Fryzjer", "Bar", "Ogrodnictwo", "Materiały Budowlane", "Biuro Rachunkowe", "Zakład Pogrzebowy", "Wulkanizacja", "Szkółka Drzew", "Gospodarstwo Rolne", "Agroturystyka"];
const NAZWISKA = ["Kowalski", "Nowak", "Wiśniewski", "Wójcik", "Kamiński", "Lewandowski", "Zieliński", "Szymański", "Woźniak", "Dąbrowski", "Kozłowski", "Mazur", "Jankowski", "Kwiatkowski",
  "Krawczyk", "Piotrowski", "Grabowski", "Pawlak", "Michalski", "Król", "Wieczorek", "Jabłoński", "Majewski", "Olszewski", "Stępień", "Malinowski", "Górski", "Rutkowski", "Sikora", "Baran"];
const dopelniacz = (n: string) => (n.endsWith("ski") ? n.slice(0, -3) + "skich" : n.endsWith("cki") ? n.slice(0, -3) + "ckich" : n + "ów");
/** Lista wymyślonych lokalnych reklamodawców dla stadionu (deterministyczna z DNA). */
export function lokalneFirmy(nazwa: string, miasto: string, ile: number): string[] {
  const r = losDna(haszDna("bandy:" + nazwa)), wyn: string[] = [];
  for (let i = 0; i < ile; i++) {
    const b = BRANZE[Math.floor(r() * BRANZE.length)], n = NAZWISKA[Math.floor(r() * NAZWISKA.length)], f = r();
    wyn.push(f < 0.3 ? `${b} u ${dopelniacz(n)}` : f < 0.6 ? `${b} ${n}` : f < 0.8 && miasto ? `${b} ${miasto}`.slice(0, 26) : `${b} „${n.slice(0, 1)}${NAZWISKA[Math.floor(r() * NAZWISKA.length)].slice(0, 1)}”`);
  }
  return wyn;
}
/** Paleta tła band z DNA stadionu (zamiast tych samych 4 kolorów wszędzie). */
export function paletaBand(nazwa: string, kol1: string, kol2: string): string[] {
  const r = losDna(haszDna("bandy-kolory:" + nazwa));
  const baza = ["#f4f4f0", "#1e3d8f", "#c8102e", "#f2c230", "#2f7a3a", "#ff7a1a", "#5a2a7a", "#0f5a6a", "#e8e0c8", "#222222", kol1, kol2];
  const wyn: string[] = []; for (let i = 0; i < 5; i++) wyn.push(baza[Math.floor(r() * baza.length)]);
  return wyn;
}
