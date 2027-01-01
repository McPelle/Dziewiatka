// Prototypy jakości obrazu meczu 3D — przełączane w locie (audyt mierzy przed/po w tej samej sesji, te same warunki).
//  • ton: AgX / Neutral (Khronos PBR Neutral) zamiast ACES — mniej przepalonych barw strojów i murawy w słońcu/reflektorach;
//  • kontakt: cienie kontaktowe postaci — JEDNA siatka instancjonowana (1 wywołanie rysowania na wszystkich zawodników),
//    elipsa pod miednicą + dwie małe pod stopami, słabnie gdy stopa/ciało w powietrzu. Uziemia postacie także bez mapy cieni (tryb lekki);
//  • cienieDalekie: zawodnicy dalej niż N m od kamery nie rzucają cienia z mapy cieni (przebieg cieni rysuje każdą postać drugi raz —
//    z daleka cień i tak ma 1–2 piksele, a wywołań ubywa); kontakt przejmuje uziemienie;
//  • ssao: GTAO (okluzja otoczenia w przestrzeni ekranu) — droższe, do trybu „pełna grafika” na mocnych urządzeniach.
import * as THREE from "three";
import { kontaktNaPiasku } from "../mecz2/silnik/obraz/cienieLamp";
import { ostryStyk, plamyLezacego, plamyStop, przedScena } from "../mecz2/silnik/obraz/cienCiala";
import { ustawStopy, type Stopa } from "./tv/cienStop"; // grafika 4K: cień butów na źdźbłach
import type { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";

export interface OpcjeObrazu {
  ton?: "aces" | "agx" | "neutral";
  ekspozycja?: number;
  kontakt?: boolean;
  /** odległość [m] powyżej której postać nie rzuca cienia z mapy cieni; 0 = bez ograniczenia */
  cienieDalekie?: number;
  ssao?: boolean;
}
type Uchwyt = { renderer: THREE.WebGLRenderer; scena: THREE.Scene; kamera: THREE.Camera; composer?: unknown };

interface Stan { kontakt?: THREE.InstancedMesh; gtao?: GTAOPass; postacie: { s: THREE.SkinnedMesh; m: THREE.Object3D | undefined; l: THREE.Object3D | undefined; p: THREE.Object3D | undefined; pl?: THREE.Object3D; pp?: THREE.Object3D; sk: number }[]; limitCieni: number; pokaz: boolean }
const stany = new WeakMap<THREE.Scene, Stan>();
const MAKS = 96;

function teksturaKontaktu(): THREE.Texture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.45, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function zbierzPostacie(sc: THREE.Scene, st: Stan) {
  st.postacie = [];
  sc.traverse((o) => {
    const s = o as THREE.SkinnedMesh;
    if (!s.isSkinnedMesh || !s.skeleton) return;
    const kosc = (n: string) => s.skeleton.bones.find((b) => b.name === n);
    const m = kosc("pelvis"); if (!m) return;
    if (st.postacie.some((x) => x.m === m)) return; // kilka siatek na jednym szkielecie (głowa, włosy)
    // skala postaci z położenia kości (miednica ~1,03 m nad stopami w staniu) — niezależnie od skal węzłów eksportu
    const r = kosc("Root") ?? s; m.getWorldPosition(_v); r.getWorldPosition(_k);
    const sk = Math.min(1.4, Math.max(0.6, (_v.y - _k.y) / 0.98 || 1));
    st.postacie.push({ s, m, l: kosc("foot_l"), p: kosc("foot_r"), pl: kosc("ball_l"), pp: kosc("ball_r"), sk });
  });
}

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _k = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

function ustawKontakt(u: Uchwyt, st: Stan, wl: boolean) {
  st.pokaz = wl;
  if (!st.kontakt) {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: teksturaKontaktu(), transparent: true, depthWrite: false, opacity: 0.62, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2 });
    ostryStyk(mat); const im = new THREE.InstancedMesh(geo, mat, MAKS * 5); im.frustumCulled = false; im.renderOrder = 2; im.name = "cienieKontaktowe";
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    let klatka = -1;
    const liczPlamy = (r: THREE.WebGLRenderer) => {
      const f = r.info.render.frame; if (f === klatka) return; klatka = f;
      if (st.postacie.length === 0 || klatka % 120 === 0) zbierzPostacie(u.scena, st);
      let n = 0; u.kamera.getWorldPosition(_k); const stopy: Stopa[] = [];
      for (const p of st.postacie) {
        if (n >= MAKS * 5 - 6) break;
        if (!p.m) continue;
        let w: THREE.Object3D | null = p.s.parent; let widoczna = true;
        while (w) { if (!w.visible) { widoczna = false; break; } w = w.parent; }
        if (!widoczna) continue;
        p.m.getWorldPosition(_v);
        const sk = p.sk, nisko = _v.y < 0.62 * sk; if (nisko) n = plamyLezacego(im, n, p.s.skeleton, sk, MAKS * 3 - 3, _k.distanceTo(_v) < 18 ? stopy : undefined, _k);
        const wys = Math.max(0, _v.y - 0.95 * sk); // ciało wyżej niż w staniu → słabszy, szerszy cień
        const a = Math.max(0.15, 1 - wys * 1.6);
        _s.set(0.95 * sk * (1 + wys), 1, 0.7 * sk * (1 + wys)).multiplyScalar(a > 0.2 ? 1 : 1.3);
        _m.compose(_v.set(_v.x, 0.012, _v.z), _q.identity(), _s); if (!nisko) im.setMatrixAt(n++, _m);
        if (_k.distanceTo(p.m.getWorldPosition(_v)) < 18) { // zbliżenie: cień pod butami liczony w murawie i źdźbłach (tv/cienStop); ciało nisko (wślizg, upadek) — też
          for (const [st0, pal] of [[p.l, p.pl], [p.p, p.pp]]) { if (!st0 || !pal) continue; st0.getWorldPosition(_a); pal.getWorldPosition(_b); const dx = _b.x - _a.x, dz = _b.z - _a.z, dl = Math.hypot(dx, dz) || 1; stopy.push({ ax: _a.x - (dx / dl) * 0.045, az: _a.z - (dz / dl) * 0.045, bx: _b.x + (dx / dl) * 0.06, bz: _b.z + (dz / dl) * 0.06, h: Math.max(0, Math.min(_a.y - 0.085 * sk, _b.y - 0.022 * sk)), d: _a.distanceTo(_k) }); }
          if (!nisko && _v.y < 0.55) { p.s.skeleton.bones.find((b) => b.name === "spine_03")?.getWorldPosition(_a); stopy.push({ ax: _v.x, az: _v.z, bx: _a.x, bz: _a.z, h: Math.max(0.08, Math.min(_v.y, _a.y) - 0.1), d: _a.distanceTo(_k) }); } }
        n = plamyStop(im, n, [[p.l, p.pl], [p.p, p.pp]], sk, MAKS * 5 - 3);
        // ograniczenie cieni z mapy cieni dla dalekich postaci
        if (st.limitCieni > 0) { const d = p.m.getWorldPosition(_v).distanceTo(_k); p.s.castShadow = d < st.limitCieni; }
      }
      im.count = st.pokaz ? n : 0; im.instanceMatrix.needsUpdate = true; ustawStopy(st.pokaz ? stopy : []);
    }; przedScena(u.scena, liczPlamy);
    u.scena.add(im); st.kontakt = im; kontaktNaPiasku(u.scena, im);
  }
}

/** Włącza/wyłącza prototypy; zwraca bieżące ustawienia i liczbę postaci objętych cieniem kontaktowym. */
export function ulepszObraz(u: Uchwyt, o: OpcjeObrazu) {
  let st = stany.get(u.scena);
  if (!st) { st = { postacie: [], limitCieni: 0, pokaz: false }; stany.set(u.scena, st); }
  const r = u.renderer;
  if (o.ton) r.toneMapping = o.ton === "agx" ? THREE.AgXToneMapping : o.ton === "neutral" ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
  if (o.ekspozycja != null) r.toneMappingExposure = o.ekspozycja;
  if (o.kontakt != null) ustawKontakt(u, st, o.kontakt);
  if (o.cienieDalekie != null) {
    st.limitCieni = o.cienieDalekie;
    if (o.cienieDalekie === 0) for (const p of st.postacie) p.s.castShadow = true;
    if (!st.kontakt) ustawKontakt(u, st, false); // pętla aktualizacji żyje w onBeforeRender siatki kontaktowej (count 0 = nic nie rysuje)
  }
  const comp = u.composer as EffectComposer | undefined;
  if (o.ssao != null && comp) {
    if (o.ssao && !st.gtao) {
      const sz = r.getSize(new THREE.Vector2()); const pr = r.getPixelRatio();
      st.gtao = new GTAOPass(u.scena, u.kamera, Math.round(sz.x * pr * 0.5), Math.round(sz.y * pr * 0.5));
      comp.insertPass(st.gtao, 1);
    }
    if (st.gtao) st.gtao.enabled = o.ssao;
  }
  return { ton: r.toneMapping, ekspozycja: r.toneMappingExposure, kontakt: st.pokaz, postaci: st.postacie.length, limitCieni: st.limitCieni, ssao: !!st.gtao?.enabled };
}
