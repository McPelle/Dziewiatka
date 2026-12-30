// 2.2.0 (warunek gracza: „wszyscy na meczu wyglądają tak dobrze jak zawodnicy”): KIBICE Z BLISKA — najbliższe kamery osoby na trybunach to model
// zawodnika (postacZUbioru → stworzPostac: to samo ciało, twarz, dłonie, tkaniny i materiały), a nie osobna, uproszczona bryła tłumu.
// Kilka–kilkanaście różnych osób (płeć, twarz, kurtka, czapka) zapisanych raz w trzech pozach (siedzi / stoi / ręce w górze) i rysowanych w instancjach:
// pozy = morfy instancji, listy trójkątów skrócone (kibicModelDane: błąd kształtu ~1 mm). Kto to jest, gdzie siedzi, kolor ubrania i ruch — z danych
// tłumu (zasoby/kibic3d: aPG, aDna, aKurtka, kolor instancji), ten sam wzór ruchu co w shaderze. Tłum w promieniu `blisko` się zwija (kibic3d.uBlisko).
import * as THREE from "three";
import { dnaTla } from "../../engine/dna";
import { plecTla, wiekKibicaZUlamka, wiekTla } from "../../engine/generatorStarzenia/tlo";
import { ubiorOsoby } from "../ubiorOsob";
import { postacZUbioru } from "./osoby3d";
import { morfyMimiki, parametryTwarzy } from "./twarzParametry";
import { kolorWlosow3D } from "./twarzModelu";
import { budowaOsoby } from "../../engine/budowa";
import { klatkaRig } from "./pilkarzModel";
import { wDlonZacisnieta } from "./srodkiPirotechniczne3d";
import { naGlowie, gestZgiety, pochyl, animuj, stworzPostac, type Postac } from "./zawodnik3d";
import { dopingOsoby, GLSL_SWIATLO_ROZPROSZONE, U_CIEN, type DaneMaterialuKibica } from "./zasoby/kibic3d";
import { KIBIC_MODEL_INDEKSY } from "./zasoby/kibicModelDane";
import { listaZOczek } from "./lzejszaOdziez";
import { dodajCzapkeISzalik } from "../ubiorSztabu3d";
import { kaptur } from "./zamaskowani3d";
import { dolKibica, GLSL_WARSTWY, krojCzapki, losMiejsca, progKurtki, U_UBIOR } from "./zasoby/ubiorKibicow";

/** telefon i papierowy kubek w dłoni siedzącego (bez napisów i marek) */
function rekwizyt(k: "telefon" | "kubek"): THREE.Group { const g = new THREE.Group(), d = (geo: THREE.BufferGeometry, c: string, r: number) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: r })); g.add(m); return m; };
  if (k === "telefon") { d(new THREE.BoxGeometry(0.074, 0.15, 0.009), "#15171b", 0.35); d(new THREE.PlaneGeometry(0.066, 0.138), "#8fb4d8", 0.2).position.z = 0.0052; } else { d(new THREE.CylinderGeometry(0.041, 0.031, 0.11, 18), "#e9e4d8", 0.8); d(new THREE.CylinderGeometry(0.0415, 0.0385, 0.03, 18), "#8a5a32", 0.8).position.y = -0.005; } g.name = `rekwizyt:${k}`; return g; }

/** od ilu pikseli wzrostu osoba na trybunie jest modelem zawodnika (niżej różnicy nie widać) i ilu najwyżej naraz */
export const ZBLISKA = { px: 95, osob: 16, osobLekko: 7, wariantow: 18, wariantowLekko: 7 } as const;
const WZROST = 1.79, STOPY = -0.56, POZY = 5; // siedzi / stoi / stoi i śpiewa / ręce w górze / dłonie złączone nad głową
const fr = (x: number) => x - Math.floor(x), krok = (g: number, x: number) => (x >= g ? 1 : 0), gladko = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Barwione = "gora" | "spodnie" | "buty" | "kaptur" | null;
interface Czesc { im: THREE.InstancedMesh; barwa: Barwione }
interface Wariant { kobieta: boolean; wiek: number; krojCz: number; kolCz: string; kurtka: boolean; czapka: boolean; czesci: Czesc[]; macierze: THREE.InstancedBufferAttribute; morfy: THREE.DataTexture; barwy: Record<"gora" | "spodnie" | "buty", THREE.InstancedBufferAttribute>; n: number; os: THREE.InstancedBufferAttribute }
interface Zrodlo { im: THREE.InstancedMesh; d: DaneMaterialuKibica; poz: Float32Array; box: THREE.Box3; stan: Map<number, [number, number]>; war: Int16Array }

/** trójkątów włosów na osobę: gęste fryzury mają co drugą / trzecią kartę (karty zachodzą na siebie — sylwetka fryzury ta sama) */
const MAKS_WLOSY = 6500;
function rzadszeKarty(I: ArrayLike<number>, n: number): number[] {
  const r = Int32Array.from({ length: n }, (_, i) => i), k = (i: number): number => { while (r[i] !== i) { r[i] = r[r[i]]; i = r[i]; } return i; }; for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); r[k(I[t + 1])] = a; r[k(I[t + 2])] = a; }
  const nr = new Map<number, number>(), co = Math.ceil(I.length / 3 / MAKS_WLOSY), w: number[] = []; for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); let q = nr.get(a); if (q === undefined) nr.set(a, (q = nr.size)); if (q % co === 0) w.push(I[t], I[t + 1], I[t + 2]); }
  return w.length > I.length / 6 ? w : Array.from(I);
}
/** Lista trójkątów części: skrócona (te same wierzchołki) albo pełna, gdy siatka jest inna niż przy liczeniu danych. */
function indeksCzesci(czesc: string, g: THREE.BufferGeometry): ArrayLike<number> {
  const b = KIBIC_MODEL_INDEKSY[`${czesc}|${g.getAttribute("position").count}`];
  if (b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return new Uint16Array(u.buffer); }
  if (czesc === "WlosyKarty" && g.index && g.index.count > MAKS_WLOSY * 3) return rzadszeKarty(g.index.array, g.getAttribute("position").count);
  if (czesc === "Zeby" && g.index) { const l = listaZOczek(g, 0.0022); if (l.length > 90) return l; } // widać je tylko w otwartych ustach: wystarczy zarys
  return g.index ? g.index.array : Uint32Array.from({ length: g.getAttribute("position").count }, (_, i) => i);
}
const POMIJANE = new Set(["Jezyk", "Rogowka", "Rzesy", "Sznurowki", "Korki"]);

/** Geometria części zapisana w pozach: `position` zostaje w spoczynku (wzory i fałdy materiałów liczą z niego), pozy — morfy względne. */
export class Zapis {
  readonly geo = new THREE.BufferGeometry(); readonly uz: Int32Array; private readonly dp: Float32Array[] = []; private readonly dn: Float32Array[] = [];
  constructor(readonly m: THREE.Mesh, czesc: string) {
    const g = m.geometry, I = indeksCzesci(czesc, g), nr = new Map<number, number>(), idx = new Uint16Array(I.length), uz: number[] = [];
    for (let i = 0; i < I.length; i++) { let k = nr.get(I[i]); if (k === undefined) { k = uz.length; nr.set(I[i], k); uz.push(I[i]); } idx[i] = k; }
    this.uz = Int32Array.from(uz); this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    for (const [n, a] of Object.entries(g.attributes)) { if (n === "skinIndex" || n === "skinWeight") continue; const t = new Float32Array(uz.length * a.itemSize); for (let i = 0; i < uz.length; i++) for (let c = 0; c < a.itemSize; c++) t[i * a.itemSize + c] = a.getComponent(uz[i], c); this.geo.setAttribute(n, new THREE.BufferAttribute(t, a.itemSize)); }
  }
  /** bieżąca poza postaci → kolejny morf; `dy`, `dz`, `k` — ustawienie na krzesełku i wzrost wzorcowy */
  poza(k: number, dy: number, dz: number, o: { glowa?: number; barki?: number; szer?: number; wcisnij?: (j: number) => number; /** ręce skrzyżowane: o ile przedramiona przed tułów (luźna koszulka je zakrywała) */ rece?: number } = {}): void {
    const wG = o.glowa ? this.wagiGlowy() : null, wR = o.rece ? this.wagi(/^(lowerarm|hand|thumb|index|middle|ring|pinky)/) : null, gP = wG && this.koscGlowy ? this.koscGlowy.getWorldPosition(new THREE.Vector3()) : null;
    const { m, uz } = this, P = m.geometry.getAttribute("position"), norm = m.geometry.getAttribute("normal"), sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null, p = new Float32Array(uz.length * 3), n = new Float32Array(uz.length * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), M = m.matrixWorld;
    for (let i = 0; i < uz.length; i++) { const j = uz[i]; m.getVertexPosition(j, a);
      b.fromBufferAttribute(P, j).addScaledVector(_n.fromBufferAttribute(norm, j), 0.01); if (sk) { _o.fromBufferAttribute(P, j); sk.applyBoneTransform(j, _o); sk.applyBoneTransform(j, b); b.sub(_o); } else b.sub(_o.fromBufferAttribute(P, j));
      a.applyMatrix4(M); if (gP && wG![i] > 0) a.sub(gP).multiplyScalar(1 + o.glowa! * wG![i]).add(gP); if (o.barki && wG) { const f = 1 - (1 - o.barki) * (1 - wG[i]) * gladko(0.75, 1.0, P.getY(j)); a.x *= f; a.z *= 1 - (1 - f) * 0.5; } a.multiplyScalar(k); b.transformDirection(M); if (wR) a.z += o.rece! * wR[i]; if (o.wcisnij) a.addScaledVector(b, -o.wcisnij(j));
      if (o.szer) { const nad = Math.abs(a.x) - o.szer; if (nad > 0) { a.x = Math.sign(a.x) * (o.szer + nad * 0.3); a.z += nad * 0.45; } } // dłonie i łokcie zostają nad własnym miejscem
      p[i * 3] = a.x - P.getX(j); p[i * 3 + 1] = a.y + dy - P.getY(j); p[i * 3 + 2] = a.z + dz - P.getZ(j); n[i * 3] = b.x - norm.getX(j); n[i * 3 + 1] = b.y - norm.getY(j); n[i * 3 + 2] = b.z - norm.getZ(j); }
    for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i]) || Math.abs(p[i]) > 6) { zepsute++; p[i] = 0; } // jeden rozjechany wierzchołek zasłania cały kadr
    this.dp.push(p); this.dn.push(n);
  }
  koscGlowy: THREE.Object3D | null = null;
  /** ile głowy jest w wierzchołku (wagi kości głowy i jej dzieci; czapka, włosy, okulary na kości — całe) */
  private wagiGlowy(): Float32Array { return this.wagi(/^head$/, true); }
  private wagi(ktore: RegExp, glowa = false): Float32Array { const { m, uz } = this, w = new Float32Array(uz.length), sk = m as THREE.SkinnedMesh, podGlowa = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (ktore.test(o.name)) { if (glowa) this.koscGlowy = o; return true; } return false; };
    if (!sk.isSkinnedMesh) return podGlowa(m) ? w.fill(1) : w; const jest = sk.skeleton.bones.map((b) => podGlowa(b)), I = m.geometry.getAttribute("skinIndex"), W = m.geometry.getAttribute("skinWeight"); for (let i = 0; i < uz.length; i++) for (let c = 0; c < 4; c++) if (jest[I.getComponent(uz[i], c)]) w[i] += W.getComponent(uz[i], c); return w; }
  get ostatniaPoza(): Float32Array { return this.dp[this.dp.length - 1]; }
  gotowe(): THREE.BufferGeometry { const g = this.geo; g.morphTargetsRelative = true; g.morphAttributes.position = this.dp.map((x) => new THREE.BufferAttribute(x, 3)); g.morphAttributes.normal = this.dn.map((x) => new THREE.BufferAttribute(x, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return g; }
}
const _n = new THREE.Vector3(), _o = new THREE.Vector3(); let zepsute = 0;

/** Spód ud i pośladków na krzesełku względem punktu miejsca (ta sama wysokość co dotychczasowy tłum) — tu siada model. */
const SIEDZISKO = { y: -0.0473, z: -0.0095 } as const;

/** wiek kolejnych wariantów osób z bliska: dorośli, seniorzy i dzieci w proporcji trybuny (nr % 3 === 1 to kobieta) */
const WIEK_WARIANTU: [number, number][] = [[25, 45], [22, 40], [60, 78], [35, 55], [6, 11], [18, 27], [40, 60], [58, 76], [9, 13], [20, 34], [34, 52], [62, 78]];

/** Materiał zawodnika + nocne światło trybuny (to samo co tłum: kibic3d uNocWys3 × uRozbl3). Kopia — materiały postaci bywają wspólne. */
function materialNaTrybunie(m: THREE.Material, d: DaneMaterialuKibica, przygas: THREE.Color, gora = false, wiek = 40, kob = false): THREE.Material {
  const ud = m.userData; m.userData = {}; const k = m.clone(); m.userData = ud; k.userData = ud; { const dm = (m as { defines?: Record<string, unknown> }).defines; if (dm) (k as { defines?: Record<string, unknown> }).defines = { ...dm }; } /* MeshStandardMaterial.copy gubi własne defines (SKORA_4K): shader skóry się nie kompilował — czarna hala */ { const c = (k as THREE.MeshStandardMaterial).color; if (c) c.setRGB(c.r * Math.sqrt(przygas.r), c.g * Math.sqrt(przygas.g), c.b * Math.sqrt(przygas.b)); } // pierwiastek: materiał postaci jest ciemniejszy od Lamberta tłumu
  k.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r);
    // skóra: młodzi gładcy (zmarszczki dopiero u starszych), słabsze plamy ukrwienia i faktura niż w zbliżeniu zawodnika
    { const O = s.uniforms.uTwO?.value as THREE.Vector4 | undefined, Q = s.uniforms.uTwP?.value as THREE.Vector4 | undefined; if (O) { const v = O.clone(); v.x *= gladko(38, 66, wiek); s.uniforms.uTwO = { value: v }; } if (Q) { const v = Q.clone(); v.z *= 0.45; v.w *= 0.3 + 0.5 * gladko(40, 70, wiek); s.uniforms.uTwP = { value: v }; } const B = s.uniforms.uBrwiT?.value as THREE.Vector4 | undefined; if (B) s.uniforms.uBrwiT = { value: new THREE.Vector4(kob ? B.x * 0.35 - 0.3 : B.x * 0.8, kob ? B.y * 0.5 + 0.35 : B.y, Math.min(0.1, B.z * 0.3) - (kob ? 0.45 : 0.3), B.w) }; /* brwi poziome albo lekko opadające na zewnątrz: bez grymasu złości; u kobiet cieńsze i w łuk */ } s.uniforms.uCienB = U_CIEN; s.uniforms.uNocWysB = d.uNocWys; s.uniforms.uRozblB = d.uRozbl;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uCienB; uniform float uNocWysB; uniform float uRozblB;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + GLSL_SWIATLO_ROZPROSZONE("(uCienB + vec3(1.0, 0.96, 0.9) * uRozblB * uNocWysB * 0.9)"));
    if (!gora) return; for (const n of ["uKlub1", "uKlub2", "uGosc1", "uGosc2"]) s.uniforms[n + "B"] = d.barwy[n]; s.uniforms.uNadr = d.barwy.uNadr; // warstwy ubioru z DNA — ten sam wzór co w bryle tłumu (ubiorKibicow.GLSL_WARSTWY)
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aOs; varying vec4 vOs; varying vec3 vSp; varying float vPrz;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOs = aOs; vSp = position; vPrz = normal.z;\n{ float ty = fract(aOs.x * 41.3), tu = smoothstep(0.55, 0.8, ty), rk = step(0.215, abs(position.x)), tal = exp(-pow((position.y - 1.16) / 0.13, 2.0)) * (1.0 - rk); transformed.x *= 1.0 + tal * (0.02 + 0.13 * tu); transformed.z += tal * max(0.0, normal.z) * (0.008 + 0.08 * tu); transformed += normal * 0.006; } // talia i brzuch jak w bryle tłumu");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vOs; varying vec3 vSp; varying float vPrz; uniform vec3 uKlub1B; uniform vec3 uKlub2B; uniform vec3 uGosc1B; uniform vec3 uGosc2B;\n${GLSL_WARSTWY}`)
      .replace("#include <alphatest_fragment>", `#include <alphatest_fragment>
#ifdef USE_COLOR
{ gNadr = vOs.w; float osB = (0.9 + 0.2 * fract(vOs.x * 5.9 + vOs.y * 3.1)) * 0.86, rekB = step(0.215, abs(vSp.x)); vec3 podst = max(vColor.rgb, vec3(0.004)), wz = goraKibica(podst, mix(uKlub1B, uGosc1B, vOs.w) * osB, mix(uKlub2B, uGosc2B, vOs.w) * osB, vOs.z, vec2(rekB > 0.5 ? 0.45 : vSp.x / 0.4, (vSp.y - 1.0) / 0.6 - 0.5), vPrz, rekB, vOs.x, vOs.y); diffuseColor.rgb = wz * dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) / dot(podst, vec3(0.3, 0.6, 0.1)); } // jasnością (nie kanałami): biel na granatowej koszulce wychodziła błękitna
#endif`); };
  const kl = m.customProgramCacheKey.bind(m); k.customProgramCacheKey = () => `${kl()}|trybuna${gora ? 'G' : ''}`; return k;
}

type Gest = [[number, number, number], [number, number, number]]; // kierunek ramienia i przedramienia (układ osoby: x bok, y góra, z przód)
/** Pozy siedzących modelu z najbliższego planu — każdy wariant osoby inną (null = z klipu: słucha / ręce skrzyżowane). */
const SIEDZACE: ({ p?: Gest; l?: Gest; tul?: number; rekwizyt?: "telefon" | "kubek" } | null)[] = [
  { p: [[-0.2, -0.85, 0.45], [0.3, 0.3, 0.95]], l: [[0.3, -0.9, 0.35], [-0.05, -0.25, 1]], tul: 0.1, rekwizyt: "telefon" } /* telefon w jednej ręce, druga na udzie */,
  { p: [[-0.2, -0.6, 0.85], [0.2, 0.95, 0.15]], l: [[0.2, -0.65, 0.8], [-0.5, -0.1, 0.8]], tul: 0.26 } /* łokieć na kolanie, broda na dłoni */,
  null /* ręce skrzyżowane */,
  { p: [[-0.2, -0.45, 0.85], [0.12, 0.35, 1]], l: [[0.35, -0.9, 0.2], [0.05, -0.3, 1]] } /* wskazuje przed siebie */,
  { p: [[-0.4, -0.7, 0.6], [0.55, 0.6, 0.65]], l: [[0.4, -0.7, 0.6], [-0.55, 0.6, 0.65]] } /* klaszcze */,
  { p: [[-0.5, -0.85, 0.2], [-0.05, -0.35, 1]], l: [[0.5, -0.85, 0.2], [0.05, -0.35, 1]], tul: -0.12 } /* rozparty, dłonie na udach */,
  { p: [[-0.28, -0.88, 0.35], [0.5, 0.62, 0.6]], l: [[0.35, -0.9, 0.1], [-0.15, -0.2, 1]] } /* dłoń na piersi, poprawia koszulkę */,
  { p: [[-0.4, -0.65, 0.5], [0.5, 0.9, 0.35]], l: [[0.3, -0.9, 0.3], [-0.1, -0.3, 1]], rekwizyt: "kubek" } /* pije */,
  { p: [[-0.25, -0.75, 0.6], [0.0, -0.45, 0.9]], l: [[0.25, -0.75, 0.6], [0.0, -0.45, 0.9]], tul: 0.12 } /* dłonie na kolanach */,
  { p: [[-0.2, -0.65, 0.8], [0.3, -0.5, 0.75]], l: [[0.2, -0.65, 0.8], [-0.3, -0.5, 0.75]], tul: 0.34 } /* pochylony, łokcie na udach, dłonie zwisają */,
  { l: [[0.2, -0.6, 0.85], [-0.22, 0.95, 0.12]], p: [[-0.3, -0.85, 0.4], [0.5, -0.25, 0.8]], tul: 0.2 } /* policzek na dłoni, druga ręka na kolanach */,
  { l: [[0.24, -0.35, 0.88], [-0.2, 0.96, 0.05]], p: [[-0.35, -0.9, 0.25], [0.35, -0.2, 0.9]] } /* poprawia włosy albo okulary */,
  { p: [[-0.15, -0.95, 0.25], [0.95, -0.05, 0.35]], l: [[0.3, -0.9, 0.3], [-0.05, -0.35, 1]] } /* trzyma się za łokieć drugiej ręki */,
  { p: [[-0.2, -0.9, 0.4], [0.35, -0.35, 0.85]], l: [[0.2, -0.9, 0.4], [-0.35, -0.35, 0.85]], tul: -0.08 } /* dłonie razem między udami */,
  { p: [[-0.3, -0.8, 0.5], [0.65, -0.3, 0.7]], l: [[0.35, -0.9, 0.15], [-0.35, 0.05, 0.95]], tul: 0.04 } /* jedna dłoń na drugim kolanie, druga przed sobą */,
  { p: [[-0.22, -0.35, 0.9], [0.02, 0.96, 0.22]], l: [[0.3, -0.9, 0.3], [-0.1, -0.3, 1]] } /* pięść przed sobą, zagrzewa */,
  { p: [[-0.35, -0.95, -0.05], [0.25, -0.6, 0.65]], l: [[0.35, -0.95, -0.05], [-0.25, -0.6, 0.65]], tul: -0.05 } /* ręce w kieszeniach */,
  { p: [[-0.25, -0.6, 0.75], [0.35, 0.9, 0.15]], l: [[0.25, -0.6, 0.75], [-0.35, 0.9, 0.15]], tul: 0.22 } /* splecione pod brodą */ ];
/** miny siedzących: przeważnie spokojne i pogodne, czasem skupiony, zdziwiony, znużony albo zawiedziony — kolejne osoby różne */
const MINY = [{ radosc: 0.12 }, { radosc: 0 }, { radosc: 0.5 }, { zdziwienie: 0.35 }, { radosc: 0.25 }, { skupienie: 0.35 }, { radosc: 0.38 }, { zmeczenie: 0.3 }, { radosc: 0.62 }, { zdziwienie: 0.2, radosc: 0.3 }, { smutek: 0.25 }] as const;
function ustawPoze(p: Postac, poza: Postac["poza"], g?: { p?: Gest; l?: Gest; tul?: number } | null): void { for (let i = 0; i < 12; i++) { p.poza = poza; p.pozaT = 9; animuj(p, 0, 0.09); if (g?.p) gestZgiety(p, 0, g.p[0], g.p[1]); if (g?.l) gestZgiety(p, 1, g.l[0], g.l[1]); if (g?.tul) pochyl(p, g.tul); if (p.rig) { p.rig.ost = performance.now() / 1000 - 0.09; klatkaRig(p.rig); } } /* mikser zwykle rusza przy rysowaniu */ p.g.updateMatrixWorld(true); }

/** Siedzący trzyma stopy pod krzesełkiem: czubek buta najwyżej 0,46 m przed miejscem — dalej wystawały przez oparcie rzędu niżej (na pustym krzesełku
 *  było widać same buty). Podudzia cofane liniowo od kolan do podłogi. */
const STOPA_Z = 0.46;
function cofnijStopy(l: Zapis[]): void {
  let zM = -9, y0 = 9; for (const z of l) { const P = z.geo.getAttribute("position"), d = z.ostatniaPoza; for (let i = 0; i < P.count; i++) { const y = P.getY(i) + d[i * 3 + 1]; if (y < -0.3) zM = Math.max(zM, P.getZ(i) + d[i * 3 + 2]); y0 = Math.min(y0, y); } }
  const nad = zM - STOPA_Z, yK = -0.02; if (!(nad > 0)) return; for (const z of l) { const P = z.geo.getAttribute("position"), d = z.ostatniaPoza; for (let i = 0; i < P.count; i++) { const y = P.getY(i) + d[i * 3 + 1]; if (y < yK) d[i * 3 + 2] -= nad * Math.min(1, (yK - y) / Math.max(0.1, yK - y0 - 0.1)); } }
}

/** Mina zapisywanej pozy (te same morfy mimiki co zawodnik): siedzi — spokojnie albo z lekkim uśmiechem, stoi — ożywiony, ręce w górze — okrzyk. Rzeźba
 *  twarzy sportowca (zapadnięte policzki, łuk brwi) przygaszona: u widza dawała jedną, gniewną minę. */
function mina(p: Postac, nr: number, poza: 0 | 1 | 2 | /* śpiewa */ 3): void {
  const st = p.twarzM?.parametry.mimika; if (!st) return; const spokojnie = { ...st, neutralBrwi: Math.min(0, st.neutralBrwi * 0.3), neutralUsta: Math.max(0.02, st.neutralUsta), zebyUsmiech: st.zebyUsmiech * 0.35 }; /* bez brwi ściągniętych w złość; uśmiech z zamkniętymi ustami */ const u = [0.1, 0.45, 0.25, 0, 0.6][nr % 5], w = morfyMimiki(poza === 0 || poza === 1 ? spokojnie : st, poza === 0 ? MINY[(nr * 4) % MINY.length] : poza === 1 ? { radosc: 0.25 + u * 0.5 } : poza === 3 ? { krzyk: 0.5 + 0.12 * (nr % 5), radosc: u * 0.7 } : nr % 2 ? { radosc: 0.8, krzyk: 0.75 } : { krzyk: 0.9, radosc: 0.4 });
  p.g.traverse((x) => { const m = x as THREE.Mesh, d = m.morphTargetDictionary, i = m.morphTargetInfluences; if (!d || !i || m.userData.lod) return; for (const k of Object.keys(w)) if (d[k] !== undefined) i[d[k]] = w[k]; if (d.rzezba !== undefined && m.userData.rzezba0 === undefined) { m.userData.rzezba0 = i[d.rzezba]; i[d.rzezba] *= 0.35; } });
}

/** Rysy zwykłego człowieka: zawodnik ma cechy twarzy celowo wzmocnione (rozpoznawalność), widz — o połowę słabsze; kobiety z osobnymi rysami (mniejszy nos, węższa
 *  broda i żuchwa, wyższe brwi, większe oczy, pełniejsze usta), młodzi bez worków i zapadniętych policzków. Tylko wagi morfów tej postaci. */
export function rysyWidza(p: Postac, kob: boolean, wiek: number): void {
  const STALE = new Set(["kobieta", "stary", "lysy", "afryka", "azja", "tusza", "rzezba"]), mlody = 1 - gladko(28, 46, wiek);
  p.g.traverse((x) => { const m = x as THREE.Mesh, d = m.morphTargetDictionary, w = m.morphTargetInfluences; if (!d || !w || m.userData.lod || m.userData.rysyWidza) return; m.userData.rysyWidza = true; const ust = (k: string, f: (v: number) => number) => { if (d[k] !== undefined) w[d[k]] = f(w[d[k]]); };
    for (const k of Object.keys(d)) if (!STALE.has(k) && !k.startsWith("e_") && !k.startsWith("c_")) w[d[k]] *= 0.55;
    ust("oczy_wory", (v) => Math.max(0, v) * (1 - mlody)); ust("pol_zapad", (v) => v * (1 - 0.8 * mlody)); ust("brwi_kat", (v) => Math.min(0.05, v)); ust("brwi_luk", (v) => Math.min(kob ? -0.25 : 0.15, v)); ust("tusza", (v) => v * 0.7); ust("oczy_glab", (v) => Math.min(0.1, v));
    if (wiek < 24) ust("mlody", (v) => Math.max(v, 0.75 * (1 - gladko(12, 26, wiek)) + 0.1));
    if (kob) { ust("nos_garb", () => -0.15); ust("nos_szer", (v) => v - 0.25); ust("nos_dl", (v) => v - 0.2); ust("nos_wysun", (v) => v - 0.15); ust("nos_skrzydla", (v) => v - 0.2); ust("szczeka", (v) => v - 0.4); ust("broda_szer", (v) => v - 0.45); ust("broda_wysun", (v) => v - 0.2); ust("broda_dolek", () => 0); ust("kosci_pol", (v) => v + 0.25); ust("brwi_wys", (v) => v + 0.35); ust("oczy_wiel", (v) => v + 0.4); ust("usta_gorna", (v) => v + 0.35); ust("usta_dolna", (v) => v + 0.35); ust("czolo_poch", (v) => v * 0.3 - 0.1); ust("szyja", (v) => v - 0.6); ust("glowa_kwadr", (v) => Math.min(0, v)); } });
}

/** Ciemne wnętrze ust za zębami: bez niego światło widowni rozjaśniało jamę ustną i otwarte usta wyglądały jak wystawiony język. */
function wnetrzeUst(p: Postac): void {
  let z0: THREE.SkinnedMesh | null = null; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Zeby" && !m.userData.lod) z0 ??= m; }); const z = z0 as THREE.SkinnedMesh | null; if (!z) return;
  const b = new THREE.Box3(), gz = z.geometry, Pz = gz.getAttribute("position"), mp = gz.morphAttributes.position ?? [], wg = z.morphTargetInfluences ?? [], nz = z.morphTargetDictionary ?? {}, min = new Set(Object.keys(nz).filter((q) => q.startsWith("e_")).map((q) => nz[q])), v = new THREE.Vector3(), e = new THREE.Vector3();
  for (let i = 0; i < Pz.count; i++) { v.fromBufferAttribute(Pz, i); mp.forEach((a, q) => { const w = min.has(q) ? 0 : wg[q] ?? 0; if (!w) return; e.fromBufferAttribute(a as THREE.BufferAttribute, i); if (!gz.morphTargetsRelative) e.sub(_n.fromBufferAttribute(Pz, i)); v.addScaledVector(e, w); }); b.expandByPoint(v); } // zęby tej osoby (rysy twarzy, bez miny)
  const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()), k = Math.max(0, z.skeleton.bones.findIndex((q) => q.name === "head"));
  const g = new THREE.SphereGeometry(1, 12, 8).scale(r.x * 0.4, r.y * 0.46, r.z * 0.4).translate(c.x, c.y - r.y * 0.06, c.z - r.z * 0.2), n = g.getAttribute("position").count; g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Array(n).fill([k, 0, 0, 0]).flat(), 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(new Array(n).fill([1, 0, 0, 0]).flat(), 4));
  const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ color: "#1d0b0b" })); m.name = "wnetrzeUst"; m.userData.czesc = "WnetrzeUst"; z.parent!.add(m); m.position.copy(z.position); m.quaternion.copy(z.quaternion); m.scale.copy(z.scale); m.updateMatrixWorld(true); m.bind(z.skeleton, z.bindMatrix);
}

/** Czepek pod kartami włosów: skóra głowy w pobliżu kart (do 2,4 cm) w kolorze włosów, 2,5 mm nad skórą — między kosmykami nie prześwituje łysina.
 *  Boki wygolone zostają wygolone, bo tam kart nie ma. */
export function czepekWlosow(p: Postac): void {
  let sk: THREE.SkinnedMesh | null = null; const karty: THREE.Mesh[] = []; p.g.updateMatrixWorld(true);
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.userData.lod) return; if (m.userData.czesc === "Skora" && (m as THREE.SkinnedMesh).isSkinnedMesh) sk ??= m as THREE.SkinnedMesh; if (m.userData.czesc === "WlosyKarty") karty.push(m); }); const s = sk as THREE.SkinnedMesh | null; if (!s || !karty.length || !p.twarzM) return;
  const O = 0.024, kom = new Map<string, THREE.Vector3[]>(), v = new THREE.Vector3(), kl = (a: number, b: number, c: number) => `${a}|${b}|${c}`, K = (q: number) => Math.floor(q / O);
  for (const m of karty) { const n = m.geometry.getAttribute("position").count; for (let i = 0; i < n; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); const k = kl(K(v.x), K(v.y), K(v.z)), l = kom.get(k); if (!l) kom.set(k, [v.clone()]); else if (l.length < 6) l.push(v.clone()); } }
  const g = s.geometry, P = g.getAttribute("position"), I = g.index!, blisko = new Int8Array(P.count).fill(-1), c = new THREE.Vector3(), oczy = 1.755;
  const przy = (i: number): boolean => { if (blisko[i] >= 0) return blisko[i] === 1; let r = 0; if (P.getY(i) > oczy - 0.09 && !(P.getZ(i) > 0.07 && P.getY(i) < oczy + 0.035)) { s.getVertexPosition(i, c); c.applyMatrix4(s.matrixWorld); const a = K(c.x), b = K(c.y), d = K(c.z); wokol: for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) for (let e = -1; e < 2; e++) for (const t of kom.get(kl(a + q, b + w, d + e)) ?? []) if (t.distanceToSquared(c) < (P.getZ(i) > 0.02 ? 0.00014 /* czoło i skronie: tylko tuż pod kosmykami */ : O * O)) { r = 1; break wokol; } } blisko[i] = r; return r === 1; };
  const nr = new Map<number, number>(), src: number[] = [], idx: number[] = []; for (let t = 0; t < I.count; t += 3) { const w = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!w.every(przy)) continue; for (const i of w) { let k = nr.get(i); if (k === undefined) { nr.set(i, (k = src.length)); src.push(i); } idx.push(k); } } if (idx.length < 60) return;
  const n = new THREE.BufferGeometry(); for (const k of ["position", "normal", "skinIndex", "skinWeight"]) { const a = g.getAttribute(k), t = k === "skinIndex" ? new Uint16Array(src.length * a.itemSize) : new Float32Array(src.length * a.itemSize); src.forEach((i, j) => { for (let q = 0; q < a.itemSize; q++) t[j * a.itemSize + q] = a.getComponent(i, q); }); n.setAttribute(k, new THREE.BufferAttribute(t, a.itemSize)); }
  { // kształt głowy tej osoby (morfy) wprost w położeniu
    const Q = n.getAttribute("position"), N = n.getAttribute("normal"), mp = g.morphAttributes.position ?? [], wagi = s.morphTargetInfluences ?? []; src.forEach((i, j) => { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); mp.forEach((a, q) => { const w = wagi[q] ?? 0; if (!w) return; const r = g.morphTargetsRelative; x += (a.getX(i) - (r ? 0 : P.getX(i))) * w; y += (a.getY(i) - (r ? 0 : P.getY(i))) * w; z += (a.getZ(i) - (r ? 0 : P.getZ(i))) * w; }); Q.setXYZ(j, x + N.getX(j) * 0.0025, y + N.getY(j) * 0.0025, z + N.getZ(j) * 0.0025); }); }
  n.setIndex(idx); const cz = new THREE.SkinnedMesh(n, new THREE.MeshStandardMaterial({ color: kolorWlosow3D(p.twarzM.parametry).multiplyScalar(0.62).lerp(new THREE.Color("#8d8b88"), Math.min(1, p.twarzM.parametry.siwizna) * 0.8), roughness: 0.95 })); cz.name = "czepekWlosow"; cz.userData.czesc = "Czepek"; s.parent!.add(cz); cz.position.copy(s.position); cz.quaternion.copy(s.quaternion); cz.scale.copy(s.scale); cz.updateMatrixWorld(true); cz.bind(s.skeleton, s.bindMatrix);
}

/** strój plażowy kibica: ten sam komplet co zawodnik beach soccera (koszulka, spodenki, boso), bez numeru; biel barwi instancja */
export const ubiorPlazowy = (o: { dna: number; osoba: string; seed: number; lekka?: boolean }) => ({ ...o, rola: "kibic", koszulka: "#ffffff", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#ffffff", nr: 0, boso: true, model: true, lod: 0 });
const boso = (p: Postac): boolean => { let j = false; p.g.traverse((x) => { if ((x as THREE.Mesh).isMesh && x.visible && x.userData.czesc === "Stopy") j = true; }); return j; };

/** Udo pod nogawką krótkich spodenek: siatka skóry kończy się nad kolanem (u stojącego zawodnika wyżej i tak nic nie widać), a siedzącemu nogawka
 *  podjeżdża i świeciła pustką. Górny brzeg skóry każdej nogi przedłużony ku biodru — te same kości, materiał i mapy. */
function dorysujUda(p: Postac): void {
  let sk: THREE.SkinnedMesh | null = null; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.visible && !m.userData.lod && m.userData.czesc === "Skora") sk ??= m; if (m.userData.czesc === "Lajkry") m.visible = false; }); const m = sk as THREE.SkinnedMesh | null; if (!m) return;
  const g = m.geometry, P = g.getAttribute("position"), KAT = 18, H = [-0.07, 0, 0.05, 0.16, 0.28], src: number[] = [], poz: number[] = [], idx: number[] = [], kosc = { L: m.skeleton.bones.findIndex((b) => b.name === "thigh_l"), P: m.skeleton.bones.findIndex((b) => b.name === "thigh_r") };
  const uzyte = new Set<number>(g.index ? (g.index.array as unknown as number[]) : []), udo: { biodro: number }[] = [];
  for (const s of [-1, 1]) { let gora = 0; const noga = [...uzyte].filter((i) => P.getX(i) * s > 0.005 && Math.abs(P.getX(i)) < 0.24 && P.getY(i) > 0.45 && P.getY(i) < 0.9); for (const i of noga) gora = Math.max(gora, P.getY(i)); const pas = noga.filter((i) => P.getY(i) > gora - 0.035); if (pas.length < 6) continue;
    let cx = 0, cz = 0; for (const i of pas) { cx += P.getX(i) / pas.length; cz += P.getZ(i) / pas.length; } const kat = (i: number) => Math.atan2(P.getZ(i) - cz, P.getX(i) - cx), ring = Array.from({ length: KAT }, (_, k) => { const a = (k / KAT) * Math.PI * 2 - Math.PI; let n = pas[0], b = 9; for (const i of pas) { let d = Math.abs(kat(i) - a); d = Math.min(d, Math.PI * 2 - d) + (gora - P.getY(i)) * 4; if (d < b) { b = d; n = i; } } return n; });
    const b0 = src.length; for (const h of H) for (const i of ring) { src.push(i); const w = h < 0 ? 0.93 : 1 + h * 0.55; poz.push(cx + (P.getX(i) - cx) * w + s * h * 0.1, P.getY(i) + h, cz + (P.getZ(i) - cz) * w); udo.push({ biodro: h > 0 ? (s > 0 === P.getX(ring[0]) > 0 ? Math.min(1, h / 0.12) : 0) : 0 }); }
    for (let w = 0; w + 1 < H.length; w++) for (let k = 0; k < KAT; k++) { const a = b0 + w * KAT + k, c = b0 + w * KAT + ((k + 1) % KAT); idx.push(a, a + KAT, c, c, a + KAT, c + KAT); } }
  if (!src.length) return; const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const t = new Float32Array(src.length * a.itemSize); src.forEach((i, j) => { for (let c = 0; c < a.itemSize; c++) t[j * a.itemSize + c] = a.getComponent(i, c); }); n.setAttribute(k, k === "skinIndex" ? new THREE.Uint16BufferAttribute(Array.from(t), a.itemSize) : new THREE.BufferAttribute(t, a.itemSize)); }
  n.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); n.setIndex(idx); { const I = n.getAttribute("skinIndex"), W = n.getAttribute("skinWeight"), Q = n.getAttribute("position"); udo.forEach(({ biodro }, j) => { const b = Q.getX(j) > 0 ? kosc.L : kosc.P; if (biodro < 1 || b < 0) return; I.setXYZW(j, b, 0, 0, 0); W.setXYZW(j, 1, 0, 0, 0); }); }
  const u = new THREE.SkinnedMesh(n, m.material); u.name = "udoPodNogawka"; u.userData.czesc = "Udo"; m.parent!.add(u); u.position.copy(m.position); u.quaternion.copy(m.quaternion); u.scale.copy(m.scale); u.updateMatrixWorld(true); u.bind(m.skeleton, m.bindMatrix);
}

/** Części widocznej postaci zapisane w trzech pozach (siedzi / stoi / ręce w górze) i ustawione na miejscu na trybunie. Używa też generator dalszego
 *  tłumu (scripts/kibice3d/indeksy.ts): dalszy kibic to to samo ciało, tylko z mniejszą liczbą trójkątów. */
export function zapiszOsobe(p: Postac, nr: number, /** proporcje widza: o ile większa głowa (model to sportowiec), ręce nad własnym miejscem */ widz?: { glowa: number; /** szerokość barków, tułowia i rąk względem zawodnika */ barki?: number }): { z: Zapis; czesc: string }[] {
  const zap: { z: Zapis; czesc: string }[] = [];
  p.g.updateMatrixWorld(true);
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && Array.isArray(m.material) && m.userData.wszystkieLod) m.material = m.material[0]; /* kopuła czapki z daszkiem: dwa materiały (wierzch, otok) — bez niej zostawał sam daszek */ if (!m.isMesh || Array.isArray(m.material)) return; const c = m.userData.czesc as string | undefined; if (m.userData.lod || (c && POMIJANE.has(c))) return; for (let q: THREE.Object3D | null = m; q; q = q.parent) if (!q.visible) return;
    if (!(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.wszystkieLod && c !== "WlosyKarty") return; if (c === "WlosyKarty" && m.children.some((q) => q.name === "wlosyRdzen") && (m.geometry.index?.count ?? 0) > 2500 * 3) return; /* gęsta fryzura: wystarczy rdzeń (te same karty, bez drugiej, miękkiej warstwy) */ if (c === "Spodenki" && czesciMa(p, "Spodnie")) return; zap.push({ z: new Zapis(m, c === "Skora" && boso(p) ? "SkoraPlaza" : c ?? m.name), czesc: c ?? "dodatek" }); });
  // wzrost wzorcowy tłumu (1,79 m — dalej skaluje go budowa osoby z trybuny)
  ustawPoze(p, "stoi"); let wys = 0; const v = new THREE.Vector3(), sk = zap.find((x) => x.czesc === "Skora")?.z; if (sk) for (const j of sk.uz) wys = Math.max(wys, sk.m.getVertexPosition(j, v).applyMatrix4(sk.m.matrixWorld).y); const k = WZROST / Math.max(1.2, wys);
  const sp = zap.find((x) => x.czesc === "Spodnie")?.z ?? zap.find((x) => x.czesc === "Spodenki")?.z;
  // skóra pod krótkimi spodenkami schowana 15 mm pod materiał (bez tego uda siedzącego przebijały nogawki), przy brzegu nogawki — płynnie
  const sz = zap.find((x) => x.czesc === "Spodenki")?.z, bs = sz ? new THREE.Box3().setFromBufferAttribute(sz.m.geometry.getAttribute("position") as THREE.BufferAttribute) : null, Ps = sk?.m.geometry.getAttribute("position");
  const wcisk = bs && Ps ? (j: number) => (Math.abs(Ps.getX(j)) > bs.max.x ? 0 : 0.015 * gladko(bs.min.y, bs.min.y + 0.05, Ps.getY(j)) * (1 - gladko(bs.max.y + 0.02, bs.max.y + 0.06, Ps.getY(j)))) : undefined;
  const Pz = sz?.m.geometry.getAttribute("position"), wypchnij = Pz ? (j: number) => -0.012 * (1 - gladko(0.85, 0.95, Pz.getY(j))) : undefined; // nogawki lekko odstają
  mina(p, nr, 0); ustawPoze(p, SIEDZACE[nr % SIEDZACE.length] === null ? "siedziRekeSkrzyz" : "sluchaSiedzi", SIEDZACE[nr % SIEDZACE.length]); let y = 9, zS = 0; { const S = SIEDZISKO, mied = p.rig?.kosci.pelvis ?? p.rig?.korzen.getObjectByName("pelvis"), c = mied ? mied.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
    if (sp) for (const j of sp.uz) { sp.m.getVertexPosition(j, v).applyMatrix4(sp.m.matrixWorld); if (Math.abs(v.z - c.z) < 0.16) y = Math.min(y, v.y); } zS = S.z - c.z * k; const dy = S.y - (y < 5 ? y : c.y - 0.1) * k; for (const x of zap) x.z.poza(k, dy, zS, widz && { glowa: widz.glowa, barki: widz.barki, szer: 0.36, rece: SIEDZACE[nr % SIEDZACE.length] === null ? 0.045 : 0, wcisnij: x.czesc === "Skora" ? wcisk : x.czesc === "Spodenki" ? wypchnij : undefined }); cofnijStopy(zap.map((x) => x.z)); }
  mina(p, nr, 1); ustawPoze(p, "stoi"); for (const x of zap) x.z.poza(k, STOPY, 0, widz && { glowa: widz.glowa, barki: widz.barki, szer: 0.5, wcisnij: x.czesc === "Skora" ? wcisk : x.czesc === "Spodenki" ? wypchnij : undefined });
  if (widz) { mina(p, nr, 3); ustawPoze(p, "stoi"); for (const x of zap) x.z.poza(k, STOPY, 0, { glowa: widz.glowa, barki: widz.barki, szer: 0.5, wcisnij: x.czesc === "Skora" ? wcisk : undefined }); }
  mina(p, nr, 2); ustawPoze(p, "trzymaSzal"); for (const x of zap) x.z.poza(k, STOPY, 0, widz && { glowa: widz.glowa, barki: widz.barki, szer: 0.5, wcisnij: x.czesc === "Skora" ? wcisk : x.czesc === "Spodenki" ? wypchnij : undefined });
  if (widz) { mina(p, nr, 3); ustawPoze(p, "stoi", { p: [[-0.32, 0.88, 0.32], [0.4, 0.86, 0.2]], l: [[0.32, 0.88, 0.32], [-0.4, 0.86, 0.2]] }); for (const x of zap) x.z.poza(k, STOPY, 0, { glowa: widz.glowa, barki: widz.barki, wcisnij: x.czesc === "Skora" ? wcisk : undefined }); }
  return zap;
}

export interface KibiceZBliska { /** budowa po jednej osobie — między porcjami startu sceny */ kroki: (() => void)[]; klatka: (kamera: THREE.Camera, dt: number, wysPx: number) => void; ustawLimit: (n: number) => void; zwolnij: () => void; stan: () => { zrodel: number; wariantow: number; trojkaty: string[]; osob: number; zepsute: number; promien: number; blad?: string } }

/** `obiekt` — stadion, hala albo arena z tłumem kibic3d; `rodzic` — gdzie dodać siatki (układ świata). */
export function kibiceZBliska(obiekt: THREE.Object3D, rodzic: THREE.Object3D, o: { klucz: string; lekka: boolean; /** ilu najwyżej naraz (= ile różnych osób zbudować; tekstury skóry osobne) */ osob?: number }): KibiceZBliska {
  const grupa = new THREE.Group(); grupa.name = "kibiceZBliska"; rodzic.add(grupa);
  const maks = Math.min(o.osob ?? 99, o.lekka ? ZBLISKA.osobLekko : ZBLISKA.osob), ile = Math.min(maks + 2 /* dwoje dzieci w zapasie: dorosły nie dostaje dziecięcej głowy */, o.lekka ? ZBLISKA.wariantowLekko : ZBLISKA.wariantow); let limit: number = maks, blad: string | undefined, promien = 0, osob = 0;
  const zrodla: Zrodlo[] = []; const warianty: Wariant[] = [];
  const znajdzTlum = () => { obiekt.updateMatrixWorld(true); obiekt.traverse((x) => { const im = x as THREE.InstancedMesh, d = (im.material as THREE.Material | undefined)?.userData?.kibic3d as DaneMaterialuKibica | undefined; if (!im.isInstancedMesh || !d) return;
    const n = im.instanceMatrix.count, poz = new Float32Array(n * 3), box = new THREE.Box3(), mt = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { im.getMatrixAt(i, mt); v.setFromMatrixPosition(mt).applyMatrix4(im.matrixWorld); v.toArray(poz, i * 3); box.expandByPoint(v); }
    zrodla.push({ im, d, poz, box: box.expandByScalar(1.2), stan: new Map(), war: new Int16Array(n).fill(-1) }); }); };

  const zbuduj = (nr: number) => {
    if (!zrodla.length) return; const hex = (n: string) => `#${(zrodla[0].d.barwy[n]?.value as THREE.Color | undefined)?.getHexString() ?? "f2f2f2"}`, barwyKl: [string, string] = [hex("uKlub1"), hex("uKlub2")], kob = nr % 3 === 1, lato = U_UBIOR.uLato.value > 0.5, /* odcień przygaszenia tłumu w hali (hala3d) */ przygas = (zrodla[0].im.material as THREE.MeshLambertMaterial).color, pK = progKurtki(U_UBIOR.uZima.value), kurtka = pK > 0.92 || (pK > 0.08 && nr % 2 === 0), czapka = fr(nr * 0.618 + 0.21) < U_UBIOR.uCzapki.value;
    let i = nr * 40, dna = dnaTla("kibic", `${o.klucz}:zbliska`, i); const lysina = (d: number) => { if (kob) return nr % 18 === 6 || nr % 18 === 11; const t = parametryTwarzy({ dna: d, rola: "kibic", seed: `zbliska-${o.klucz}-${nr}` }); return t.fryzura === 3 || t.fryzura === 1 || !t.fryzura3d || t.lysina > 0.35; }; /* ogoleni i łysi: najwyżej dwóch z osiemnastu */ const wk0 = nr === 16 ? [28, 40] as [number, number] : WIEK_WARIANTU[nr % WIEK_WARIANTU.length]; while (((plecTla(dna, "kibic") === "K") !== kob || wiekTla(dna, "kibic") < wk0[0] || wiekTla(dna, "kibic") > wk0[1] || lysina(dna) !== (nr % 18 === 6 || nr % 18 === 11)) && i < nr * 40 + 3000) dna = dnaTla("kibic", `${o.klucz}:zbliska`, ++i); const wiek = wiekTla(dna, "kibic");
    const id = `zbliska-${o.klucz}-${nr}`, u = ubiorOsoby("kibic", id, { temp: kurtka ? -2 : 22, barwy: barwyKl } as never);
    Object.assign(u, { koszulka: "#ffffff", dodatek: "#ffffff", spodnie: "#ffffff", buty: "#ffffff", dlugiRekaw: kurtka, czapka: null, szalik: false });
    // nakrycie głowy i szalik: pięć krojów czapek (jak w bryle tłumu), kolory klubu i zwykłe; założone niżej, już na postaci
    const nrC = nr + Math.floor(o.klucz.length * 1.7), krojCz = !czapka ? -1 : [1, 0, 4, 2, 1, 3][nrC % 6], szalik = !lato && (kurtka ? nr % 5 < 2 : nr % 5 === 4), KC = [barwyKl[0], "#1d2026", "#7c1f28", "#8d9096", barwyKl[1], "#24324f", "#b98a2f", "#33482f"], KS: [string, string][] = [[barwyKl[1], barwyKl[0]], [barwyKl[0], barwyKl[1]], ["#2a2d33", "#3a3d44"], [barwyKl[0], barwyKl[0]], ["#6d1f2a", "#7a2a34"], ["#8b8478", "#9a9388"]], kolCz = KC[(nrC * 3 + 1) % KC.length], bSz = KS[(nr * 5 + (nr >> 2)) % KS.length];
    const budowa = budowaOsoby({ id, dna }, "kibic", { wiek, plec: kob ? "k" : "m" }); // prawdziwa sylwetka: wzrost, waga, brzuch — nie ciało sportowca
    const p = lato && nr % 10 < 7 ? stworzPostac({ ...ubiorPlazowy({ dna, osoba: id, seed: 60 + nr, lekka: o.lekka }), budowa } as never) : postacZUbioru(u, { dna, osoba: id, seed: 60 + nr, lekka: o.lekka, lod: 0, budowa } as never, false); // latem ok. 70% w szortach, jak w tłumie
    const wsz = (n: string) => p.rig?.korzen.getObjectByName(n)?.traverse((x) => { if ((x as THREE.Mesh).isMesh) x.userData.wszystkieLod = true; });
    if ((krojCz >= 0 && krojCz !== 4) || szalik) { dodajCzapkeISzalik(p, { czapka: krojCz < 0 || krojCz === 4 ? "brak" : krojCz === 2 ? "z daszkiem" : "zimowa", szalik, kolor: kolCz, dodatek: bSz[0], ...(krojCz === 0 ? { barwyKlubu: [kolCz, barwyKl[1]] as [string, string] } : {}), pompon: krojCz === 0 } as Parameters<typeof dodajCzapkeISzalik>[1]); { const cz = p.rig?.korzen.getObjectByName("czapkaZimowa"), k = cz?.parent; if (cz && k) { p.g.updateMatrixWorld(true); const c = cz.getWorldPosition(new THREE.Vector3()); c.y += 0.024 * p.g.scale.y; cz.position.copy(k.worldToLocal(c)); cz.rotateX(-0.1); } } // brzeg nad brwiami, tył głębiej na potylicy
      wsz("czapkaZimowa"); wsz("czapkaBramkarza"); wsz("szalikSztabu"); }
    let kap: THREE.Group | null = null; if (krojCz === 4) { kap = kaptur("#ffffff"); naGlowie(p, kap); wsz("kaptur"); kap.traverse((x) => { x.userData.czesc = "Kaptur"; }); }
    if (krojCz === 3) { const cz = p.rig?.korzen.getObjectByName("czapkaZimowa"); if (cz) { const mf = new THREE.MeshStandardMaterial({ color: "#6a5a4b", roughness: 1 }); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(0.42, 1.15, 0.85), mf); f.position.set(s * 0.098, -0.07, 0); f.rotation.z = s * 0.1; f.userData.wszystkieLod = true; cz.add(f); } } } // uszanka: klapy z futerkiem
    if (krojCz >= 0 && (!kob || krojCz === 4)) { const w: THREE.Object3D[] = []; p.g.traverse((x) => { if (x.userData.czesc === "WlosyKarty") w.push(x); }); for (const x of w) x.removeFromParent(); } // krótkie włosy w całości pod czapką (kosmyki przebijały dzianinę)
    if (czesciMa(p, "Stopy") && czesciMa(p, "Spodenki")) dorysujUda(p); // plaża
    const rek = SIEDZACE[nr % SIEDZACE.length]?.rekwizyt; if (rek) { const ob = rekwizyt(rek); wDlonZacisnieta(p, 0, ob, rek === "kubek" ? 0.06 : 0.09); ob.traverse((x) => { x.userData.wszystkieLod = true; }); }
    rysyWidza(p, kob, wiek); if (!(krojCz >= 0)) czepekWlosow(p); wnetrzeUst(p);
    const zap = zapiszOsobe(p, nr, { glowa: wiek < 15 ? 0.1 + 0.14 * (1 - gladko(8, 15, wiek)) : 0.1, barki: wiek < 15 ? 0.94 : kob ? 0.87 : 0.9 });
    const macierze = new THREE.InstancedBufferAttribute(new Float32Array(maks * 16), 16), barwa = () => new THREE.InstancedBufferAttribute(new Float32Array(maks * 3), 3), barwy = { gora: barwa(), spodnie: barwa(), buty: barwa() }; for (const a of [macierze, ...Object.values(barwy)]) a.setUsage(THREE.DynamicDrawUsage); const os = new THREE.InstancedBufferAttribute(new Float32Array(maks * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const morfy = new THREE.DataTexture(new Float32Array((POZY + 1) * maks), POZY + 1, maks, THREE.RedFormat, THREE.FloatType); morfy.needsUpdate = true;
    const matG = new Map<THREE.Material, THREE.Material>(), mat = new Map<THREE.Material, THREE.Material>(), w: Wariant = { kobieta: kob, wiek, krojCz, kolCz: krojCz < 0 || krojCz === 4 ? "" : kolCz, kurtka, czapka, czesci: [], macierze, morfy, barwy, n: 0, os };
    for (const { z, czesc } of zap) {
      const b: Barwione = czesc === "Koszulka" || czesc === "KolnierzSzyi" || (czesc === "Przedramie" && kurtka) ? "gora" : czesc === "Kaptur" ? "kaptur" : czesc === "Spodnie" || czesc === "Spodenki" ? "spodnie" : czesc === "Buty" ? "buty" : null;
      const mz = z.m.material as THREE.Material; let mk = b === "gora" ? matG.get(mz) : mat.get(mz); if (!mk) (b === "gora" ? matG : mat).set(mz, (mk = materialNaTrybunie(mz, zrodla[0].d, przygas, b === "gora", wiek, kob))); if (b === "gora") z.geo.setAttribute("aOs", os);
      if (czesc === "Spodenki") mk.side = THREE.DoubleSide; // przez nogawkę siedzącego widać wnętrze spodenek, nie koszulkę
      const im = new THREE.InstancedMesh(z.gotowe(), mk, maks); im.instanceMatrix = macierze; im.morphTexture = morfy; if (b) im.instanceColor = barwy[b === "kaptur" ? "gora" : b]; im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = false; im.name = `kibicZBliska:${czesc}`; grupa.add(im); w.czesci.push({ im, barwa: b }); }
    warianty.push(w);
  };
  const kroki: (() => void)[] = [znajdzTlum, ...Array.from({ length: ile }, (_, i) => () => { try { zbuduj(i); } catch (e) { blad = String((e as Error)?.stack ?? e).slice(0, 300); } })];

  /** osoba na miejscu → wariant o tej samej płci, kurtce i czapce (te same progi z DNA co shader tłumu). W kadrze nikt się nie powtarza: osób jest najwyżej
   *  tyle co wariantów, każdy wariant ma jedną osobę, a kto już jest w kadrze, zachowuje swoją twarz. */
  let zajete = new Map<number, [Zrodlo, number]>();
  const przydziel = (kand: [number, Zrodlo, number][]): number[] => { { const wym = (globalThis as { __wariantyMiejsc?: number[] }).__wariantyMiejsc; if (wym) return kand.map(([, z, i]) => wym[Math.max(0, Math.min(wym.length - 1, Math.round(z.poz[i * 3] / 0.74 + (wym.length - 1) / 2)))]); /* arkusz odbioru: wariant z numeru miejsca */ } const w = kand.map(([, z, i]) => (z.war[i] >= 0 && zajete.get(z.war[i])?.[0] === z && zajete.get(z.war[i])?.[1] === i ? z.war[i] : -1)), uz = new Set(w.filter((x) => x >= 0));
    kand.forEach(([, z, i], n) => { if (w[n] >= 0) return; const pg = z.im.geometry.getAttribute("aPG"), D = z.im.geometry.getAttribute("aDna"), ind = D.getX(i), mlyn = pg.getX(i) < -1 ? -1 : pg.getX(i) < 0 ? 1 : 0, zi = U_UBIOR.uZima.value, ku = fr(ind * 11.17 + 0.37) <= Math.min(1, zi * 1.06) - 0.12 * mlyn * (1 - zi), cz = fr(ind * 7.31 + 0.13) <= U_UBIOR.uCzapki.value, ko = pg.getY(i) % 4 >= 1.5, wi = wiekKibicaZUlamka(ind), kr = krojCzapki(ind); const obok = kand.flatMap(([, z2, i2], j) => (j !== n && Math.hypot(z2.poz[i2 * 3] - z.poz[i * 3], z2.poz[i2 * 3 + 1] - z.poz[i * 3 + 1], z2.poz[i2 * 3 + 2] - z.poz[i * 3 + 2]) < 1.2 ? [j] : [])); /* sąsiedzi nie w tej samej czapce */ let naj = -1, pkt = -99;
      warianty.forEach((q, k) => { if (uz.has(k)) return; const s = (q.kurtka === ku ? 8 : 0) + (q.kobieta === ko ? 4 : 0) + (q.czapka === cz ? 2 : 0) + (cz && q.krojCz === kr ? 1.5 : 0) - (q.kolCz && obok.some((j) => w[j] >= 0 && warianty[w[j]].kolCz === q.kolCz) ? 3 : 0) + ((q.wiek < 15) === (wi < 15) ? 20 : 0) - Math.min(4, Math.abs(q.wiek - wi) * 0.1) + fr(ind * 91.7 + k * 0.618 + i * 0.37); if (s > pkt) { pkt = s; naj = k; } }); w[n] = z.war[i] = naj; uz.add(naj); });
    zajete = new Map(w.map((k, n) => [k, [kand[n][1], kand[n][2]]])); return w; };

  const pm = new THREE.Matrix4(), fru = new THREE.Frustum(), kam = new THREE.Vector3(), kula = new THREE.Sphere(new THREE.Vector3(), 0.5 /* tułów i głowa w kadrze: kto wystaje tylko butami, nie zajmuje miejsca bliższego modelu */), mi = new THREE.Matrix4(), mw = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3(), kol = new THREE.Color(), kos = new THREE.Matrix4();
  return {
    kroki, ustawLimit: (n) => { limit = Math.max(0, Math.min(maks, n)); },
    klatka(kamera, dt, wysPx) {
      if (!warianty.length) return; const c = kamera as THREE.PerspectiveCamera; kamera.updateMatrixWorld(); kamera.getWorldPosition(kam); pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); fru.setFromProjectionMatrix(pm);
      const lim = Math.min(limit, warianty.length), R = lim ? (1.75 * wysPx * c.projectionMatrix.elements[5]) / (2 * ZBLISKA.px) : 0, kand: [number, Zrodlo, number][] = [];
      if (R > 0) for (const z of zrodla) { if (z.box.distanceToPoint(kam) > R || !fru.intersectsBox(z.box)) continue; const n = Math.min(z.im.userData.limKib ? (z.im.userData.limKib as (c: THREE.Camera) => number)(kamera) : z.im.instanceMatrix.count, z.im.instanceMatrix.count);
        for (let i = 0; i < n; i++) { const x = z.poz[i * 3] - kam.x, y = z.poz[i * 3 + 1] - kam.y, zz = z.poz[i * 3 + 2] - kam.z, d = x * x + y * y + zz * zz; if (d > R * R) continue; kula.center.set(z.poz[i * 3], z.poz[i * 3 + 1] + 0.3, z.poz[i * 3 + 2]); if (fru.intersectsSphere(kula)) kand.push([d, z, i]); } }
      kand.sort((a, b) => a[0] - b[0]); promien = kand.length > lim ? Math.sqrt(kand[lim][0]) - 1e-4 : R; if (kand.length > lim) kand.length = lim; osob = kand.length; const war = przydziel(kand);
      for (const z of zrodla) z.d.uBlisko.value = osob ? promien : 0;
      for (const w of warianty) w.n = 0;
      for (const [nr, [, z, i]] of kand.entries()) { const w = warianty[war[nr]], n = w.n++, g = z.im.geometry, pg = g.getAttribute("aPG"), D = g.getAttribute("aDna"), U = z.d.U, u = (x: string) => U[x]?.value ?? 0, t = u("uCzas");
        // ruch: kibic3d.GLSL_RUCH przepisany 1:1 (tu dla kilkudziesięciu osób); wstawanie i ręce płynnie
        const ind = D.getX(i), tem = D.getY(i), ner = D.getZ(i), sty = D.getW(i), prog = pg.getX(i), gosc = pg.getY(i) % 2, mlyn = prog < 0 ? 1 : 0, em = gosc ? u("uEmocjeG") : u("uEmocje"), dop = gosc ? u("uDopingG") : u("uDoping");
        const cw = Math.max(mlyn, gosc * krok(0.15, dop), krok(Math.abs(prog), Math.min(1, em * 1.7 + u("uOch") * 0.9) - 0.0001)), st = z.stan.get(i) ?? [cw, -1]; st[0] += (cw - st[0]) * Math.min(1, dt * 7); const ws = st[0];
        const fz = ind * 37 + sty * 11, amp = 0.45 + ner, tk = u("uTakt"), rytm = Math.max(0, Math.sin(6.28318 * tk * t + gosc * 1.3 + sty * 0.5 - 0.25)), lat = u("uLatarki") * krok(fr(ind * 5.3), 0.33);
        const zap = mlyn && prog > -1 ? 1 - gladko(0.12, 0.6, -prog) : 0, dp = dopingOsoby(t, tk, ind, ner, zap), akt = Math.max(mlyn, gosc) * gladko(0.1, 0.2, dop), oSk = dp.skacze * akt, oKl = dp.klaszcze * akt, oSz = dp.szalik * akt;
        const skok = dp.skok * akt + (mlyn + ws * 0.5) * dop * rytm * 0.035 * amp * (1 - oSk) + ws * krok(0.6, em) * Math.max(0, Math.sin(t * 9 * tem + fz * 1.7)) * 0.3 * em * amp;
        const kl = oSz * 0.05 * Math.sin(1.5708 * tk * (t - dp.opoznienie)) + Math.sin(t * (0.7 + ind) + fz) * (0.02 + 0.05 * ws * em + 0.04 * mlyn) * (0.5 + ind) + dop * 0.05 * Math.sin(3.14159 * tk * t + gosc) * (mlyn + ws) + u("uGwizdy") * 0.02 * Math.sin(t * 17 + fz) + ner * 0.012 * Math.sin(t * (2 + tem * 3) + fz);
        const cr = Math.min(1, ws * gladko(0.55, 0.85, em) * krok(0.3, sty) + (mlyn + ws * 0.4) * dop * rytm * krok(0.45, fr(ind * 3.7)) * (1 - Math.max(oSk, oKl, oSz)) + oKl + oSz * krok(fr(ind * 27.9), 0.4 + 0.45 * zap) + mlyn * krok(fr(ind * 9.7), 0.55 + 0.4 * zap) * gladko(0.15, 0.6, Math.sin(t * (0.22 + 0.33 * fr(ind * 13.3)) + fz * 2) + 0.75 * zap) + lat) * ws; if (st[1] < 0) st[1] = cr; /* wchodzi w kadr: od razu w pozie, w jakiej był z daleka */ st[1] += (cr - st[1]) * Math.min(1, dt * 10); z.stan.set(i, st);
        const dK = Math.abs((((Math.atan2(z.poz[i * 3], z.poz[i * 3 + 2]) - t * 1.1 + 3.14159) % 6.28318) + 6.28318) % 6.28318 - 3.14159), fala = u("uFala") * gladko(0, 1, 1 - dK / 0.5) * (0.45 + 0.4 * (1 - ws));
        z.im.getMatrixAt(i, mi); mw.multiplyMatrices(z.im.matrixWorld, mi).decompose(v, q, sc); sc.setScalar((globalThis as { __wariantyMiejsc?: number[] }).__wariantyMiejsc ? (w.wiek < 15 ? 0.62 + w.wiek * 0.019 : w.kobieta ? 0.94 : 1) : sc.y); mw.compose(v, q, sc); kos.set(0.94, kl, 0, kl * 0.5, 0, 1, 0, skok + fala, 0, 0, 1, 0, 0, 0, 0, 1); mw.multiply(kos).toArray(w.macierze.array, n * 16);
        const T = w.morfy.image.data as unknown as Float32Array, b = n * (POZY + 1), r = st[1]; T[b] = 1; T[b + 1] = 1 - ws; { const s = mlyn || gosc ? dp.spiew * Math.max(0.35, akt) : dp.spiew * dop * ws, kz = oKl * dp.dlonie; T[b + 2] = ws * (1 - r) * (1 - s); T[b + 3] = ws * (1 - r) * s; T[b + 4] = ws * r * (1 - kz); T[b + 5] = ws * r * kz; }
        // kolory ubrania jak w tłumie: koszulka (kolor instancji) albo kurtka, spodnie i buty z tych samych progów
        const vD = losMiejsca(z.poz[i * 3], z.poz[i * 3 + 2], ind, sty), d4 = fr(ind * 5.9 + vD * 3.1), d2 = fr(vD * 7.13 + ind), ja = (0.9 + 0.2 * d4) * 0.86; // 0,86 — średnie zacienienie tkaniny z shadera tłumu
        if (w.kurtka) kol.fromBufferAttribute(g.getAttribute("aKurtka") as THREE.BufferAttribute, i); else z.im.getColorAt(i, kol); kol.multiplyScalar(ja).toArray(w.barwy.gora.array, n * 3);
        w.os.setXYZW(n, ind, vD, w.kurtka ? 1 : 0, gosc); const dl = dolKibica(ind, vD, d4, d2), s = dl.spodnie; w.barwy.spodnie.setXYZ(n, s[0] * 1.1, s[1] * 1.1, s[2] * 1.1); w.barwy.buty.setXYZ(n, dl.buty[0], dl.buty[1], dl.buty[2]); }
      for (const w of warianty) { if (w.n) { w.macierze.needsUpdate = true; w.morfy.needsUpdate = true; w.os.needsUpdate = true; for (const a of Object.values(w.barwy)) a.needsUpdate = true; } for (const c2 of w.czesci) { c2.im.count = w.n; c2.im.visible = w.n > 0; } }
    },
    stan: () => ({ zrodel: zrodla.length, wariantow: warianty.length, trojkaty: warianty.map((w) => w.czesci.map((c) => `${c.im.name.slice(14)}:${(c.im.geometry.index?.count ?? 0) / 3}`).join(" ")), osob, zepsute, promien: +promien.toFixed(1), ...(blad ? { blad } : {}) }),
    zwolnij() { for (const z of zrodla) z.d.uBlisko.value = 0; grupa.removeFromParent(); for (const w of warianty) { w.morfy.dispose(); for (const c of w.czesci) { c.im.geometry.dispose(); (c.im.material as THREE.Material).dispose(); c.im.dispose(); } } warianty.length = 0; zrodla.length = 0; },
  };
}
const czesciMa = (p: Postac, n: string) => { let j = false; p.g.traverse((x) => { if ((x as THREE.Mesh).isMesh && x.visible && x.userData.czesc === n) j = true; }); return j; };
