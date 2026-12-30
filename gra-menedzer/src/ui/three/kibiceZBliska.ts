// 2.2.0 (warunek gracza: „wszyscy na meczu wyglądają tak dobrze jak zawodnicy”): KIBICE Z BLISKA — najbliższe kamery osoby na trybunach to model
// zawodnika (postacZUbioru → stworzPostac: to samo ciało, twarz, dłonie, tkaniny i materiały), a nie osobna, uproszczona bryła tłumu.
// Kilka–kilkanaście różnych osób (płeć, twarz, kurtka, czapka) zapisanych raz w trzech pozach (siedzi / stoi / ręce w górze) i rysowanych w instancjach:
// pozy = morfy instancji, listy trójkątów skrócone (kibicModelDane: błąd kształtu ~1 mm). Kto to jest, gdzie siedzi, kolor ubrania i ruch — z danych
// tłumu (zasoby/kibic3d: aPG, aDna, aKurtka, kolor instancji), ten sam wzór ruchu co w shaderze. Tłum w promieniu `blisko` się zwija (kibic3d.uBlisko).
import { szalikKibica } from "./szalikKibica3d";
import * as THREE from "three";
import { DOMKNIECIE, KOREKTA, OKO, domkniecieUst, zapasOka } from "./twarzMeczu/ksztaltTwarzy4k";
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
  if (k === "telefon") { // 71 × 147 × 8 mm: rama, plecki, wyspa aparatu z obiektywami i lampą, włączony ekran
    const plyta = (w: number, h: number, r: number) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }, bryla = (w: number, h: number, r: number, g2: number) => new THREE.ExtrudeGeometry(plyta(w, h, r), { depth: g2, bevelEnabled: false, curveSegments: 4 });
    d(bryla(0.071, 0.147, 0.01, 0.0074), "#b9bec6", 0.3).position.z = -0.0037; d(bryla(0.0686, 0.1446, 0.0092, 0.0006), "#3d4d66", 0.4).position.z = -0.0043; const w = d(bryla(0.031, 0.034, 0.007, 0.0014), "#2b3546", 0.35); w.position.set(0.0165, 0.052, -0.0057);
    for (const [x, y] of [[0.0095, 0.0585], [0.0095, 0.0445], [0.0235, 0.0515]]) { const o = d(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0014, 14).rotateX(Math.PI / 2), "#07090d", 0.12); o.position.set(x, y, -0.0062); d(new THREE.TorusGeometry(0.0058, 0.0006, 5, 16), "#c9ced6", 0.25).position.set(x, y, -0.0067); } d(new THREE.CircleGeometry(0.0022, 10).rotateY(Math.PI), "#fff3cf", 0.5).position.set(0.0245, 0.0625, -0.0059);
    d(new THREE.ShapeGeometry(plyta(0.0665, 0.1425, 0.0085), 4), "#0b0d11", 0.15).position.z = 0.0038; d(new THREE.PlaneGeometry(0.0635, 0.128), "#9fc3e6", 0.2).position.z = 0.0040; d(new THREE.PlaneGeometry(0.055, 0.034), "#3f8f4a", 0.3).position.set(0, 0.032, 0.0042); d(new THREE.PlaneGeometry(0.055, 0.012), "#f2f4f7", 0.3).position.set(0, 0.002, 0.0042); } else { d(new THREE.CylinderGeometry(0.041, 0.031, 0.11, 18), "#e9e4d8", 0.8); d(new THREE.CylinderGeometry(0.0415, 0.0385, 0.03, 18), "#8a5a32", 0.8).position.y = -0.005; } g.name = `rekwizyt:${k}`; return g; }

/** od ilu pikseli wzrostu osoba na trybunie jest modelem zawodnika (niżej różnicy nie widać) i ilu najwyżej naraz */
export const ZBLISKA = { px: 95, osob: 16, osobLekko: 7, wariantow: 18, wariantowLekko: 7 } as const;
const WZROST = 1.79, STOPY = -0.56, POZY = 5; // siedzi / stoi / stoi i śpiewa / ręce w górze / dłonie złączone nad głową
const fr = (x: number) => x - Math.floor(x), krok = (g: number, x: number) => (x >= g ? 1 : 0), gladko = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Barwione = "gora" | "spodnie" | "buty" | "kaptur" | null;
interface Czesc { im: THREE.InstancedMesh; barwa: Barwione }
interface Wariant { kobieta: boolean; wiek: number; krojCz: number; kolCz: string; kurtka: boolean; czapka: boolean; czesci: Czesc[]; macierze: THREE.InstancedBufferAttribute; morfy: THREE.DataTexture; barwy: Record<"gora" | "spodnie" | "buty", THREE.InstancedBufferAttribute>; n: number; os: THREE.InstancedBufferAttribute }
interface Zrodlo { im: THREE.InstancedMesh; d: DaneMaterialuKibica; poz: Float32Array; box: THREE.Box3; stan: Map<number, [number, number]>; war: Int16Array }

/** trójkątów włosów na osobę: gęste fryzury mają co drugą / trzecią kartę (karty zachodzą na siebie — sylwetka fryzury ta sama) */
const MAKS_WLOSY = 3700;
function rzadszeKarty(I: ArrayLike<number>, n: number, maks = MAKS_WLOSY): number[] {
  const r = Int32Array.from({ length: n }, (_, i) => i), k = (i: number): number => { while (r[i] !== i) { r[i] = r[r[i]]; i = r[i]; } return i; }; for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); r[k(I[t + 1])] = a; r[k(I[t + 2])] = a; }
  const nr = new Map<number, number>(), co = Math.ceil(I.length / 3 / maks), w: number[] = []; for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); let q = nr.get(a); if (q === undefined) nr.set(a, (q = nr.size)); if (q % co === 0) w.push(I[t], I[t + 1], I[t + 2]); }
  return w.length > I.length / 14 ? w : Array.from(I);
}
/** Lista trójkątów części: skrócona (te same wierzchołki) albo pełna, gdy siatka jest inna niż przy liczeniu danych. */
/** części, dla których zabrakło skróconej listy (zmieniła się siatka modelu): trzeba przeliczyć `node scripts/kibice3d/zrzuty.mjs --indeksy` */ const bezListy = new Set<string>();
/** kołnierz piłkarski: przekroje po 12 punktów (kolnierzSzyja3d: 0 szew na koszulce, 8 górny brzeg, 11 styk z szyją) */ const RZEDY_KOL = 12;
/** Zwykła koszulka kibica: płaski ściągacz z 4 rzędów (szew, środek, brzeg, podwinięcie) — co drugi przekrój, bez zwiniętego wałka. WZÓR: ściągacz T-shirtu 1,5–2,5 cm (przewodniki dla producentów na Alibaba.com). */
const listaKolnierza = (n: number): number[] => { const K = n / RZEDY_KOL - 1, w: number[] = [], R = [0, 4, 8, 11]; for (let k = 0; k < K; k += 2) for (let q = 0; q < 3; q++) { const a = k * RZEDY_KOL, b = Math.min(K, k + 2) * RZEDY_KOL; w.push(a + R[q], b + R[q], a + R[q + 1], b + R[q], b + R[q + 1], a + R[q + 1]); } return w; };
export const SCIAGACZ_M = 0.019;
function indeksCzesci(czesc: string, g: THREE.BufferGeometry): ArrayLike<number> {
  if (czesc === "KolnierzPlaski") return listaKolnierza(g.getAttribute("position").count);
  const b = KIBIC_MODEL_INDEKSY[`${czesc}|${g.getAttribute("position").count}`];
  if (b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return new Uint16Array(u.buffer); }
  if (/^(Skora|SkoraPlaza|Koszulka|Spodnie|Spodenki|Buty|Dlonie|KolnierzSzyi)$/.test(czesc)) bezListy.add(`${czesc}|${g.getAttribute("position").count}`);
  if (czesc === "Rzesy" && g.index && g.index.count > 1800) return rzadszeKarty(g.index.array, g.getAttribute("position").count, 640); // z trybuny widać linię rzęs, nie każdą z osobna
  if (czesc === "WlosyKarty" && g.index && g.index.count > (g.userData.maksWlosy ?? MAKS_WLOSY) * 3) return rzadszeKarty(g.index.array, g.getAttribute("position").count, g.userData.maksWlosy);
  if (czesc === "Zeby" && g.index) { const l = listaZOczek(g, 0.003); if (l.length > 90) { const P = g.getAttribute("position"), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), w: number[] = []; for (let q = 0; q < l.length; q += 3) { a.fromBufferAttribute(P, l[q]); b.fromBufferAttribute(P, l[q + 1]).sub(a); c.fromBufferAttribute(P, l[q + 2]).sub(a); if (Math.abs(a.x) < 0.026 && b.cross(c).z > 0) w.push(l[q], l[q + 1], l[q + 2]); } return w.length > 90 ? w : l; } /* bez tylnych ścianek i trzonowców — nie widać ich nawet przy krzyku */ } // widać je tylko w otwartych ustach: wystarczy zarys
  return g.index ? g.index.array : Uint32Array.from({ length: g.getAttribute("position").count }, (_, i) => i);
}
/** sprawdzLod liczy tylko klatki — kibic jest zapisywany raz, bez rysowania */ const BEZ_EKRANU = { info: { render: { frame: -1 } } } as unknown as THREE.WebGLRenderer;
const POMIJANE = new Set(["Jezyk", "Rogowka", "Rzesy", "Sznurowki", "Korki"]);

/** Geometria części zapisana w pozach: `position` zostaje w spoczynku (wzory i fałdy materiałów liczą z niego), pozy — morfy względne. */
export class Zapis {
  readonly geo = new THREE.BufferGeometry(); readonly uz: Int32Array; private readonly dp: Float32Array[] = []; private readonly dn: Float32Array[] = [];
  /** wierzchołki w tym samym miejscu (szwy map): wspólna normalna — pogrubiona tkanina nie pęka na barku */ private spaw: number[][] = [];
  constructor(readonly m: THREE.Mesh, czesc: string) {
    const g = m.geometry, I = indeksCzesci(czesc, g), nr = new Map<number, number>(), idx = new Uint16Array(I.length), uz: number[] = [];
    for (let i = 0; i < I.length; i++) { let k = nr.get(I[i]); if (k === undefined) { k = uz.length; nr.set(I[i], k); uz.push(I[i]); } idx[i] = k; }
    this.skora = czesc.startsWith("Skora") || czesc === "Koszulka"; if (czesc === "Koszulka") { this.odY = 1.3; this.ileGladkie = 4; } if (czesc === "KolnierzPlaski") { this.plaski = true; this.odY = 0; this.ileGladkie = 1; } this.uz = Int32Array.from(uz); this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    for (const [n, a] of Object.entries(g.attributes)) { if (n === "skinIndex" || n === "skinWeight") continue; const t = new Float32Array(uz.length * a.itemSize); for (let i = 0; i < uz.length; i++) for (let c = 0; c < a.itemSize; c++) t[i * a.itemSize + c] = a.getComponent(uz[i], c); this.geo.setAttribute(n, new THREE.BufferAttribute(t, a.itemSize)); }
    if (/^(Koszulka|KolnierzSzyi|KolnierzPlaski|Przedramie|PrzedramieRekaw|Spodnie|Spodenki)$/.test(czesc)) { const P = this.geo.getAttribute("position"), wg = new Map<string, number[]>(); for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 5000)}|${Math.round(P.getY(i) * 5000)}|${Math.round(P.getZ(i) * 5000)}`, l = wg.get(k); if (l) l.push(i); else wg.set(k, [i]); } const N = this.geo.getAttribute("normal") as THREE.BufferAttribute; this.spaw = [...wg.values()].filter((l) => l.length > 1);
      this.zespaw(N.array as Float32Array); }
  }
  private zespaw(n: Float32Array): void { for (const l of this.spaw) { let x = 0, y = 0, z = 0; for (const i of l) { x += n[i * 3]; y += n[i * 3 + 1]; z += n[i * 3 + 2]; } const d = 1 / (Math.hypot(x, y, z) || 1); for (const i of l) { n[i * 3] = x * d; n[i * 3 + 1] = y * d; n[i * 3 + 2] = z * d; } } }
  /** bieżąca poza postaci → kolejny morf; `dy`, `dz`, `k` — ustawienie na krzesełku i wzrost wzorcowy */
  poza(k: number, dy: number, dz: number, o: { glowa?: number; barki?: number; szer?: number; wcisnij?: (j: number) => number; /** zamknięte usta: zęby cofnięte za wargi (biała kreska) */ cofnij?: number; /** kołnierz ku szyi: o ile bliżej jej osi */ ku?: (j: number) => number; /** szyja węższa (dziecko) */ szyja?: number; /** ręce skrzyżowane: o ile przedramiona przed tułów (luźna koszulka je zakrywała) */ rece?: number; /** oś szyi w tej pozie */ os?: THREE.Vector3 } = {}): void {
    const szyjaO = o.os;
    const wG = o.glowa ? this.wagiGlowy() : null, wR = o.rece ? this.wagi(/^(lowerarm|hand|thumb|index|middle|ring|pinky)/) : null, gP = wG && this.koscGlowy ? this.koscGlowy.getWorldPosition(new THREE.Vector3()) : null;
    const { m, uz } = this, P = m.geometry.getAttribute("position"), norm = m.geometry.getAttribute("normal"), sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null, p = new Float32Array(uz.length * 3), n = new Float32Array(uz.length * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), M = m.matrixWorld;
    for (let i = 0; i < uz.length; i++) { const j = uz[i]; m.getVertexPosition(j, a);
      b.fromBufferAttribute(P, j).addScaledVector(_n.fromBufferAttribute(norm, j), 0.01); if (sk) { _o.fromBufferAttribute(P, j); sk.applyBoneTransform(j, _o); sk.applyBoneTransform(j, b); b.sub(_o); } else b.sub(_o.fromBufferAttribute(P, j));
      a.applyMatrix4(M); if (gP && wG![i] > 0) a.sub(gP).multiplyScalar(1 + o.glowa! * wG![i]).add(gP); if (o.barki && wG) { const f = 1 - (1 - o.barki) * (1 - wG[i]) * gladko(0.75, 1.0, P.getY(j)); a.x *= f; a.z *= 1 - (1 - f) * 0.5; } if (o.szyja && o.szyja < 1 && gP) { const w = gladko(1.5, 1.56, P.getY(j)) * (1 - gladko(1.63, 1.67, P.getY(j))) * (1 - gladko(0.09, 0.14, Math.abs(P.getX(j)))), f = 1 - (1 - o.szyja) * w; a.x *= f; a.z = gP.z + (a.z - gP.z) * f; } if (o.cofnij) a.z -= o.cofnij; if (o.ku && szyjaO) { const q = o.ku(j); if (q) { const dx = a.x - szyjaO.x, dz = a.z - szyjaO.z, d = Math.hypot(dx, dz) || 1; a.x -= (dx / d) * q; a.z -= (dz / d) * q; } } a.multiplyScalar(k); b.transformDirection(M); if (wR) a.z += o.rece! * wR[i]; if (o.wcisnij) a.addScaledVector(b, -o.wcisnij(j));
      if (o.szer) { const nad = Math.abs(a.x) - o.szer; if (nad > 0) { a.x = Math.sign(a.x) * (o.szer + nad * 0.3); a.z += nad * 0.45; } } // dłonie i łokcie zostają nad własnym miejscem
      p[i * 3] = a.x - P.getX(j); p[i * 3 + 1] = a.y + dy - P.getY(j); p[i * 3 + 2] = a.z + dz - P.getZ(j); n[i * 3] = b.x; n[i * 3 + 1] = b.y; n[i * 3 + 2] = b.z; }
    if (this.plaski) { /* każdy przekrój: szew zostaje na koszulce, brzeg 1,9 cm od niego w stronę szyi, płasko; podwinięcie 4 mm pod brzegiem */
      const kol = new Map<number, number[]>(); for (let i = 0; i < uz.length; i++) { const q = Math.floor(uz[i] / RZEDY_KOL), l = kol.get(q) ?? [0, 0, 0, 0]; l[[0, 4, 8, 11].indexOf(uz[i] % RZEDY_KOL)] = i; kol.set(q, l); }
      const wz = (i: number, v: THREE.Vector3) => v.set(p[i * 3] + P.getX(uz[i]), p[i * 3 + 1] + P.getY(uz[i]), p[i * 3 + 2] + P.getZ(uz[i])), zap = (i: number, v: THREE.Vector3) => { p[i * 3] = v.x - P.getX(uz[i]); p[i * 3 + 1] = v.y - P.getY(uz[i]); p[i * 3 + 2] = v.z - P.getZ(uz[i]); }, B = new THREE.Vector3(), T = new THREE.Vector3(), V = new THREE.Vector3(), D = new THREE.Vector3();
      for (const [i0, i4, i8, i11] of kol.values()) { wz(i0, B); wz(i8, T); D.copy(T).sub(B); const L = D.length() || 1; D.multiplyScalar(Math.min(1, SCIAGACZ_M / L)); T.copy(B).add(D); zap(i8, T); V.copy(B).addScaledVector(D, 0.5); V.y += 0.0012; zap(i4, V); V.copy(T).addScaledVector(D, 0.12); V.y -= 0.004; zap(i11, V); }
      }
    for (const l of this.spaw) for (let c = 0; c < 3; c++) { let s = 0; for (const i of l) s += p[i * 3 + c]; s /= l.length; for (const i of l) p[i * 3 + c] = s; } // szew na barku: różne wagi kości po obu stronach rozsuwały brzegi
    if (this.zaokraglij) this.zaokragl(p, this.zaokraglij);
    if (this.skora || this.plaski) this.gladkieLico(p, n);
    this.zespaw(n); { const N0 = this.geo.getAttribute("normal").array; for (let i = 0; i < n.length; i++) n[i] -= N0[i]; }
    for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i]) || Math.abs(p[i]) > 6) { zepsute++; p[i] = 0; } // jeden rozjechany wierzchołek zasłania cały kadr
    this.dp.push(p); this.dn.push(n);
  }
  /** skóra głowy: normalne z twarzy tej osoby w tej pozie (nie z twarzy wzorcowej), wygładzone po sąsiadach — bez kanciastych, brunatnych cieni na powiekach i policzkach */
  skora = false; plaski = false; ileGladkie = 3; private odY = 1.56; private sasiedzi: { g: Int32Array; n: number[][] } | null = null;
  /** normalne liczone z kształtu w pozie (cała część) */ gladkie(): void { this.skora = true; this.odY = 0; this.ileGladkie = 2; }
  private siec(): { g: Int32Array; n: number[][] } { const P = this.geo.getAttribute("position"), I = this.geo.index!.array, C = P.count;
    if (!this.sasiedzi) { const kl = new Map<string, number>(), g = new Int32Array(C); for (let i = 0; i < C; i++) { const k = `${Math.round(P.getX(i) * 20000)}|${Math.round(P.getY(i) * 20000)}|${Math.round(P.getZ(i) * 20000)}`; let q = kl.get(k); if (q === undefined) kl.set(k, (q = kl.size)); g[i] = q; } const s: Set<number>[] = Array.from({ length: kl.size }, () => new Set()); for (let q = 0; q < I.length; q += 3) for (let a = 0; a < 3; a++) { s[g[I[q + a]]].add(g[I[q + ((a + 1) % 3)]]); s[g[I[q + a]]].add(g[I[q + ((a + 2) % 3)]]); } this.sasiedzi = { g, n: s.map((x) => [...x]) }; }
    return this.sasiedzi!; }
  /** gdzie i jak mocno zaokrąglić kształt w pozie (łokieć i bark długiego rękawa): bez tego zgięta tkanina była kanciasta */ zaokraglij: ((x: number) => number) | null = null;
  /** wygładzanie położeń bez kurczenia się bryły (Taubin: krok 0,5 i −0,53) */
  private zaokragl(p: Float32Array, w: (x: number) => number): void {
    const P = this.geo.getAttribute("position"), { g, n: S } = this.siec(), X = new Float32Array(S.length * 3), W = new Float32Array(S.length); for (let i = 0; i < P.count; i++) { const j = g[i]; X[j * 3] = P.getX(i) + p[i * 3]; X[j * 3 + 1] = P.getY(i) + p[i * 3 + 1]; X[j * 3 + 2] = P.getZ(i) + p[i * 3 + 2]; W[j] = w(Math.abs(P.getX(i))); }
    for (let r = 0; r < 20; r++) { const l = r % 2 ? -0.53 : 0.5, D = new Float32Array(X.length); for (let j = 0; j < S.length; j++) { if (!W[j] || !S[j].length) continue; for (let c = 0; c < 3; c++) { let s = 0; for (const q of S[j]) s += X[q * 3 + c]; D[j * 3 + c] = (s / S[j].length - X[j * 3 + c]) * l * W[j]; } } for (let q = 0; q < X.length; q++) X[q] += D[q]; }
    for (let i = 0; i < P.count; i++) { const j = g[i]; if (!W[j]) continue; p[i * 3] = X[j * 3] - P.getX(i); p[i * 3 + 1] = X[j * 3 + 1] - P.getY(i); p[i * 3 + 2] = X[j * 3 + 2] - P.getZ(i); }
  }
  private gladkieLico(p: Float32Array, n: Float32Array): void {
    const P = this.geo.getAttribute("position"), I = this.geo.index!.array, C = P.count;
    const { g, n: S } = this.siec();
    let N = new Float32Array(S.length * 3); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), w = (v: THREE.Vector3, i: number) => v.set(P.getX(i) + p[i * 3], P.getY(i) + p[i * 3 + 1], P.getZ(i) + p[i * 3 + 2]);
    for (let q = 0; q < I.length; q += 3) { w(a, I[q]); w(b, I[q + 1]); w(c, I[q + 2]); b.sub(a); c.sub(a); b.cross(c); for (let k = 0; k < 3; k++) { const j = g[I[q + k]] * 3; N[j] += b.x; N[j + 1] += b.y; N[j + 2] += b.z; } }
    const norm = () => { for (let j = 0; j < N.length; j += 3) { const d = 1 / (Math.hypot(N[j], N[j + 1], N[j + 2]) || 1); N[j] *= d; N[j + 1] *= d; N[j + 2] *= d; } }; norm();
    for (let r = 0; r < this.ileGladkie; r++) { const M = new Float32Array(N.length); for (let j = 0; j < S.length; j++) for (let k = 0; k < 3; k++) { let x = N[j * 3 + k] * 1.5; for (const q of S[j]) x += N[q * 3 + k]; M[j * 3 + k] = x; } N = M; norm(); }
    for (let i = 0; i < C; i++) { const t = gladko(this.odY, this.odY + 0.06, P.getY(i)), j = g[i] * 3; if (t > 0) for (let k = 0; k < 3; k++) n[i * 3 + k] += (N[j + k] - n[i * 3 + k]) * t; }
  }
  koscGlowy: THREE.Object3D | null = null;
  /** ile głowy jest w wierzchołku (wagi kości głowy i jej dzieci; czapka, włosy, okulary na kości — całe) */
  private wagiGlowy(): Float32Array { return this.wagi(/^head$/, true); }
  private wagi(ktore: RegExp, glowa = false): Float32Array { const { m, uz } = this, w = new Float32Array(uz.length), sk = m as THREE.SkinnedMesh, podGlowa = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (ktore.test(o.name)) { if (glowa) this.koscGlowy = o; return true; } return false; };
    if (!sk.isSkinnedMesh) return podGlowa(m) ? w.fill(1) : w; const jest = sk.skeleton.bones.map((b) => podGlowa(b)), I = m.geometry.getAttribute("skinIndex"), W = m.geometry.getAttribute("skinWeight"); for (let i = 0; i < uz.length; i++) for (let c = 0; c < 4; c++) if (jest[I.getComponent(uz[i], c)]) w[i] += W.getComponent(uz[i], c); return w; }
  poza0(i: number): Float32Array { return this.dp[i]; }
  get ostatniaPoza(): Float32Array { return this.dp[this.dp.length - 1]; }
  gotowe(): THREE.BufferGeometry { const g = this.geo; g.morphTargetsRelative = true; g.morphAttributes.position = this.dp.map((x) => new THREE.BufferAttribute(x, 3)); g.morphAttributes.normal = this.dn.map((x) => new THREE.BufferAttribute(x, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return g; }
}
const _n = new THREE.Vector3(), _o = new THREE.Vector3(); let zepsute = 0;

/** Spód ud i pośladków na krzesełku względem punktu miejsca (ta sama wysokość co dotychczasowy tłum) — tu siada model. */
const SIEDZISKO = { y: -0.0473, z: -0.0095 } as const;

/** wiek kolejnych wariantów osób z bliska: dorośli, seniorzy i dzieci w proporcji trybuny (nr % 3 === 1 to kobieta) */
const WIEK_WARIANTU: [number, number][] = [[25, 45], [22, 40], [60, 78], [35, 55], [6, 11], [18, 27], [40, 60], [58, 76], [9, 13], [20, 34], [34, 52], [62, 78]];

/** Cera i włosy widza (kibic z bliska i atlas twarzy dalszych rzędów — ta sama funkcja): równa skóra (mapy barwników zawodnika dawały z bliska plamy wokół oczu i na
 *  brodzie), zmarszczki dopiero u starszych, delikatny rumieniec, brwi bez złości, jedna siwizna kosmyków i skóry pod nimi. */
export function ceraWidza(s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }, wiek: number, kob: boolean, siw: number, karty: boolean, kolW?: THREE.Color): void {
const V = (n: string) => (s.uniforms[n]?.value as THREE.Vector4 | undefined)?.clone(), st = gladko(42, 68, wiek), ust = (n: string, f: (v: THREE.Vector4) => void) => { const v = V(n); if (v) { f(v); s.uniforms[n] = { value: v }; } };
      ust("uTwO", (v) => { v.x *= st; }); ust("uTwP", (v) => { v.z *= 0.8; v.w *= 0.3 + 0.45 * st; }); ust("uZStarz", (v) => v.multiplyScalar(st)); ust("uZMim", (v) => v.multiplyScalar(0.15 + 0.6 * st)); ust("uZDet", (v) => { v.x *= 0.5; }); ust("uZarT", (v) => { if (kob) v.set(0, 0, 0, 0); else v.z *= 0.35; });
      ust("uBrwiT", (v) => { if (kob) v.set(0.2, Math.min(0.2, v.y * 0.3) + 0.05, -0.25, v.w * 0.7); else v.set(v.x, v.y * 0.4 - 0.1, Math.min(0.1, v.z * 0.3) - 0.3, v.w); }); // brwi bez grymasu złości; kobiety: cieńsze, wyżej, łagodny łuk
      if (kolW && s.uniforms.uWlosyT) { const m = karty ? 0.9 : 1; s.uniforms.uWlosyT = { value: new THREE.Color(Math.sqrt(kolW.r) * m, Math.sqrt(kolW.g) * m, Math.sqrt(kolW.b) * m) }; s.uniforms.uSiwT = { value: 0.1 * siw }; } if (s.uniforms.uSiwizna) s.uniforms.uSiwizna = { value: 0.2 * siw }; // siwizna równo w kosmykach i na skórze pod nimi (inaczej szara „czapka” pod ciemnymi włosami)
      s.uniforms.uKib = { value: new THREE.Vector4(0.22 + 0.25 * st, kob ? 1.35 : 0.9, 0.5 + 0.25 * st, 0.0) }; // siła plam, czerwień warg, okluzja, brwi wyżej
      s.fragmentShader = s.fragmentShader.replace("uniform sampler2D tTwM;", "uniform vec4 uKib; uniform sampler2D tTwM;").replace("o = (o - 0.5) * vec3(1.8, 1.8, 1.6);", "o = (o - 0.5) * vec3(1.8, 1.8, 1.6); { float wg = exp(-pow(ax / 0.03, 4.0) - pow((p.y + 0.0712) / 0.0125, 4.0)) * step(0.0, p.z); o *= mix(vec3(uKib.x), vec3(0.6, uKib.y, 0.8), wg); }").replace("0.9 * gTwW);", "uKib.z * gTwW);").replace("float zMenisk(vec3 p){", "float zMenisk(vec3 p){ return 0.0;");
}
/** Kolor włosów osoby (liniowo): naturalna barwa z siwizną — wspólny dla pasm, rdzenia fryzury i włosków malowanych na skórze. */
export const kolorWidza = (w: ArrayLike<number>, siw: number): THREE.Color => { const c = new THREE.Color().setRGB(w[0], w[1], w[2], THREE.SRGBColorSpace), l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; return c.lerp(new THREE.Color(l, l, l), 0.12).lerp(new THREE.Color(0.36, 0.35, 0.34), siw); };
export function siweKosmyki(k: THREE.Material, kolW: THREE.Color, przygas = new THREE.Color(1, 1, 1)): void { const r = k.name === "WlosyRdzen"; if (r || k.name === "WlosyKarty") (k as THREE.MeshStandardMaterial).color.copy(kolW).multiply(przygas).multiplyScalar(r ? 0.72 : 1); }

/** Materiał zawodnika + nocne światło trybuny (to samo co tłum: kibic3d uNocWys3 × uRozbl3). Kopia — materiały postaci bywają wspólne. */
function materialNaTrybunie(m: THREE.Material, d: DaneMaterialuKibica, przygas: THREE.Color, gora = false, wiek = 40, kob = false, siw = 0, /** osoba ma kosmyki: skóra głowy pod nimi w ich ciemnym tonie */ karty = false, kolW?: THREE.Color, /** wysokość miednicy siedzącego i stojącego, wzrost i barki: wzór koszulki liczony z ciała w pozie */ poza?: THREE.Vector4): THREE.Material {
  const ud = m.userData; m.userData = {}; const k = m.clone(); m.userData = ud; k.userData = ud; { const dm = (m as { defines?: Record<string, unknown> }).defines; if (dm) (k as { defines?: Record<string, unknown> }).defines = { ...dm }; } /* MeshStandardMaterial.copy gubi własne defines (SKORA_4K): shader skóry się nie kompilował — czarna hala */ { const c = (k as THREE.MeshStandardMaterial).color; if (c) c.setRGB(c.r * Math.sqrt(przygas.r), c.g * Math.sqrt(przygas.g), c.b * Math.sqrt(przygas.b)); } // pierwiastek: materiał postaci jest ciemniejszy od Lamberta tłumu
  k.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r);
    ceraWidza(s, wiek, kob, siw, karty, kolW); if (s.uniforms.uNorJ) s.uniforms.uNorJ = { value: 0 }; /* tekstura normalnych osoby idzie po numerach wierzchołków pełnej siatki; tu siatka jest uproszczona, a normalne w pozie liczy gladkieLico */ s.uniforms.uCienB = U_CIEN; s.uniforms.uNocWysB = d.uNocWys; s.uniforms.uRozblB = d.uRozbl;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uCienB; uniform float uNocWysB; uniform float uRozblB;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + GLSL_SWIATLO_ROZPROSZONE("(uCienB + vec3(1.0, 0.96, 0.9) * uRozblB * uNocWysB * 0.9)"));
    if (!gora && /^Wlosy/.test(m.name)) return; if (!gora) { s.fragmentShader = s.fragmentShader.replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\n#ifdef USE_COLOR\ndiffuseColor.rgb = min(diffuseColor.rgb, vColor.rgb * 1.15 + 0.004);\n#endif"); return; } /* sportowa biała lamówka nogawek w kolorze spodenek */ for (const n of ["uKlub1", "uKlub2", "uGosc1", "uGosc2"]) s.uniforms[n + "B"] = d.barwy[n]; s.uniforms.uNadr = d.barwy.uNadr; s.uniforms.uPozaW = { value: poza ?? new THREE.Vector4(0, 0, 1, 1) }; // warstwy ubioru z DNA — ten sam wzór co w bryle tłumu (ubiorKibicow.GLSL_WARSTWY)
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aOs; varying vec4 vOs; varying vec3 vSp; varying vec3 vPo; varying float vPrz; uniform vec4 uPozaW;").replace("#include <project_vertex>", "{ float sd = 0.0;\n#ifdef USE_INSTANCING_MORPH\nsd = morphTargetInfluences[0];\n#endif\nvPo = vec3(transformed.x * uPozaW.z, (transformed.y - mix(uPozaW.y, uPozaW.x, sd)) * uPozaW.w, 0.0); }\n#include <project_vertex>").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOs = aOs; vSp = position; vPrz = normal.z;\n{ float ty = fract(aOs.x * 41.3), tu = smoothstep(0.55, 0.8, ty), rk = step(0.215, abs(position.x)), tal = exp(-pow((position.y - 1.16) / 0.13, 2.0)) * (1.0 - rk); transformed.x *= 1.0 + tal * (0.02 + 0.13 * tu); transformed.z += tal * max(0.0, normal.z) * (0.008 + 0.08 * tu); transformed += normal * 0.006; } // talia i brzuch jak w bryle tłumu");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#undef DOUBLE_SIDED\n#include <common>\nvarying vec4 vOs; varying vec3 vSp; varying vec3 vPo; varying float vPrz; uniform vec3 uKlub1B; uniform vec3 uKlub2B; uniform vec3 uGosc1B; uniform vec3 uGosc2B;\n${GLSL_WARSTWY}`)
      .replace("#include <alphatest_fragment>", `#include <alphatest_fragment>
#ifdef USE_COLOR
{ gNadr = vOs.w; float osB = (0.9 + 0.2 * fract(vOs.x * 5.9 + vOs.y * 3.1)) * 0.86, rekB = progK(0.215, abs(vSp.x)); vec3 podst = max(vColor.rgb, vec3(0.004)), wz = goraKibica(podst, mix(uKlub1B, uGosc1B, vOs.w) * osB, mix(uKlub2B, uGosc2B, vOs.w) * osB, vOs.z, vec2(rekB > 0.5 ? 0.45 : vPo.x / 0.4, ((rekB > 0.5 ? vSp.y : vPo.y) - 1.0) / 0.6 - 0.5), vPrz, rekB, vOs.x, vOs.y); diffuseColor.rgb = wz * min(1.12, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) / dot(podst, vec3(0.3, 0.6, 0.1))); } // jasnością (nie kanałami): biel na granatowej koszulce wychodziła błękitna
#endif`); };
  if (kolW) siweKosmyki(k, kolW, przygas);
  if (m.name === "WlosyKarty") (k as THREE.MeshStandardMaterial).envMapIntensity = 0.05;
  if (k.alphaToCoverage) { k.blending = THREE.CustomBlending; k.blendSrc = THREE.OneFactor; k.blendDst = THREE.ZeroFactor; k.blendSrcAlpha = THREE.ZeroFactor; k.blendDstAlpha = THREE.OneFactor; } // krycie płótna bez zmian: inaczej między kosmykami prześwitywała strona (białe iskry)
  const kl = m.customProgramCacheKey.bind(m); k.customProgramCacheKey = () => `${kl()}|trybuna${gora ? 'G' : ''}`; return k;
}

/** Długie włosy tej osoby: dociśnięte do czaszki (na modelu odstawały jak peruka) i opadające na barki; rdzeń bez przodu i przedziałka. Kopia geometrii — wspólna zostaje nietknięta. */
function przylegajace(p: Postac): void {
  const s = skoraOsoby(p), gl = s?.skeleton.bones.find((b) => b.name === "head"); if (!s || !gl) return; p.g.updateMatrixWorld(true); const P = s.geometry.getAttribute("position"), v = new THREE.Vector3(), inv = new THREE.Matrix4(), c = new THREE.Vector3(), l: THREE.Vector3[] = [], b = new THREE.Box3();
  for (let i = 0; i < P.count; i++) if (P.getY(i) > 1.7) { s.getVertexPosition(i, v).applyMatrix4(s.matrixWorld); l.push(v.clone()); if (P.getY(i) > 1.78) b.expandByPoint(v); } if (l.length < 50) return; b.getCenter(c); c.y = b.min.y + 0.015;
  const AZ = 36, EL = 14, R = new Float32Array(AZ * EL), kier = (q: THREE.Vector3): [number, number, number] => { const x = q.x - c.x, y = q.y - c.y, w = q.z - c.z, d = Math.hypot(x, y, w) || 1e-5; return [((Math.atan2(x, w) / Math.PI + 1) / 2) * AZ, Math.max(0, Math.min(EL - 1.001, (Math.asin(y / d) / Math.PI + 0.5) * EL)), d]; };
  for (const q of l) { const [a, e, d] = kier(q), k = Math.floor(e) * AZ + (Math.floor(a) % AZ); if (Math.abs(q.x - c.x) < 0.079 || q.y > c.y + 0.03) R[k] = Math.max(R[k], d); } for (let r = 0; r < 6; r++) { const S = R.slice(); for (let e = 0; e < EL; e++) for (let a = 0; a < AZ; a++) if (!S[e * AZ + a]) { const o = [S[e * AZ + ((a + 1) % AZ)], S[e * AZ + ((a + AZ - 1) % AZ)], e + 1 < EL ? S[(e + 1) * AZ + a] : 0, e ? S[(e - 1) * AZ + a] : 0].filter((x) => x); if (o.length) R[e * AZ + a] = o.reduce((x, y) => x + y, 0) / o.length; } }
  const czaszka = (a: number, e: number) => { const a0 = Math.floor(a) % AZ, a1 = (a0 + 1) % AZ, e0 = Math.floor(e), e1 = Math.min(EL - 1, e0 + 1), fa = a - Math.floor(a), fe = e - e0; return (R[e0 * AZ + a0] * (1 - fa) + R[e0 * AZ + a1] * fa) * (1 - fe) + (R[e1 * AZ + a0] * (1 - fa) + R[e1 * AZ + a1] * fa) * fe; }, nowe = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "WlosyKarty") return; const zr = m.geometry; let g = nowe.get(zr); if (!g) { g = zr.clone(); nowe.set(zr, g); const Q = g.getAttribute("position") as THREE.BufferAttribute; inv.copy(m.matrixWorld).invert();
      // przedziałek to linia, nie łata: każde pasmo z przodu rozciągnięte tak, by zaczynało się przy środku głowy (siatka ma tam pas bez kart)
      const I = g.index!.array, r0 = Int32Array.from({ length: Q.count }, (_, i) => i), kor = (i: number): number => { while (r0[i] !== i) { r0[i] = r0[r0[i]]; i = r0[i]; } return i; }; for (let t = 0; t < I.length; t += 3) { const a = kor(I[t]); r0[kor(I[t + 1])] = a; r0[kor(I[t + 2])] = a; }
      const roz = new Map<number, THREE.Box3>(), brzeg = new Float32Array(32).fill(9), kub = (x: number) => Math.max(0, Math.min(31, Math.floor((x - c.x) / 0.007) + 16)); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(m.matrixWorld); const k = kor(i); let q = roz.get(k); if (!q) roz.set(k, (q = new THREE.Box3())); q.expandByPoint(v); if (v.z > c.z + 0.045 && v.y > c.y) brzeg[kub(v.x)] = Math.min(brzeg[kub(v.x)], v.y); }
      const prog = (x: number) => { const f = (s: number, h: number) => { const q = x / s + h, a = Math.floor(q), l = (n: number) => fr(Math.sin(n * 91.7 + h) * 43758.5453), w = q - a; return l(a) + (l(a + 1) - l(a)) * w * w * (3 - 2 * w); }; return 0.0025 + 0.004 * f(0.014, 1.3) + 0.0035 * f(0.005, 7.1); }, nadB = new Map<number, number>(); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(m.matrixWorld); if (v.z > c.z + 0.045 && v.y > c.y) { const k = kor(i); nadB.set(k, Math.min(nadB.get(k) ?? 9, v.y - brzeg[kub(v.x)] - prog(v.x - c.x))); } }
      const min = new Map<number, [number, number]>(); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(m.matrixWorld); const k = kor(i), x = Math.abs(v.x - c.x), q = min.get(k), w = gladko(c.z - 0.06, c.z + 0.02, v.z) * gladko(c.y + 0.015, c.y + 0.04, v.y); if (!q || x < q[0]) min.set(k, [x, w]); }
      // brzeg na czole nierówny (część najniższych pasm wypada, widać namalowane drobne włoski), a na czubku tylko pasma idące od przedziałka na boki — bez kratki
      { const zly = (k: number) => { const [mn, w] = min.get(k)!, b = roz.get(k)!, dx = b.max.x - b.min.x, dz = b.max.z - b.min.z, nb = nadB.get(k) ?? 9; return (w > 0.4 && mn < 0.045 && dz > dx * 1.15) || nb < 0 /* od dołu, wzdłuż nierównej linii: nad brzegiem nic nie wypada */; }, w: number[] = []; for (let t = 0; t < I.length; t += 3) if (!zly(kor(I[t]))) w.push(I[t], I[t + 1], I[t + 2]); if (w.length > I.length * 0.4) g.setIndex(w); }
      for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(m.matrixWorld); const [a1, e1, d1] = kier(v), rr = czaszka(a1, e1), nad0 = rr ? Math.max(0, d1 - rr) : 0, [mn, waga] = min.get(kor(i))!, x0 = v.x - c.x, prz = mn < 0.055 ? (mn - 0.0015) * waga * (1 - gladko(0, 0.05, Math.abs(x0) - mn)) : 0; if (prz > 0) v.x -= Math.sign(x0) * prz;
        const [a, e, d] = kier(v), r = czaszka(a, e), y = v.y - c.y; if (r) { const nad = prz > 0.002 ? nad0 : Math.max(0, d - r), dol = gladko(-0.05, -0.12, y), n = r + (nad > 0.006 ? 0.006 + (nad - 0.006) * (0.42 + 0.5 * dol) : Math.max(nad, prz > 0.002 ? 0.003 : 0)); if (n < d || prz > 0.002) { const f = n / d; v.x = c.x + (v.x - c.x) * f; v.z = c.z + (v.z - c.z) * f; if (y > 0) v.y = c.y + y * f; } } v.applyMatrix4(inv); Q.setXYZ(i, v.x, v.y, v.z); } }
    if (m.name !== "wlosyRdzen" && g.index && g.index.count > 15000) { const J = g.index.array, nk = new Map<number, number>(), rk = Int32Array.from({ length: g.getAttribute("position").count }, (_, i) => i), fk = (i: number): number => { while (rk[i] !== i) { rk[i] = rk[rk[i]]; i = rk[i]; } return i; }; for (let t = 0; t < J.length; t += 3) { const q = fk(J[t]); rk[fk(J[t + 1])] = q; rk[fk(J[t + 2])] = q; } const w: number[] = []; for (let t = 0; t < J.length; t += 3) { const k = fk(J[t]); let q = nk.get(k); if (q === undefined) nk.set(k, (q = nk.size)); if (q % 3 !== 2) w.push(J[t], J[t + 1], J[t + 2]); } const h = g.clone(); h.setIndex(w); m.geometry = h; } /* wierzchnia warstwa: dwa z trzech pasm, pod nią rdzeń */
    else if (m.name === "wlosyRdzen" && g.index) { const h = g.clone(), I = g.index.array, rd = Int32Array.from({ length: g.getAttribute("position").count }, (_, i) => i), kn = (i: number): number => { while (rd[i] !== i) { rd[i] = rd[rd[i]]; i = rd[i]; } return i; }, nrK = new Map<number, number>(), kor2 = (i: number) => { const k = kn(i); let q = nrK.get(k); if (q === undefined) nrK.set(k, (q = nrK.size)); return q; }, /* rdzeń: co drugie pasmo wystarczy pod wierzchnią warstwą */ Q = g.getAttribute("position"), w: number[] = [], przod = (i: number) => { v.fromBufferAttribute(Q, i).applyMatrix4(m.matrixWorld); return v.z > c.z + 0.02 - Math.max(0, v.y - c.y) * 0.5 && v.y > c.y - 0.02; }; for (let t = 0; t < I.length; t += 3) { const q = kn(I[t]); rd[kn(I[t + 1])] = q; rd[kn(I[t + 2])] = q; } for (let t = 0; t < I.length; t += 3) if (kor2(I[t]) % 2 === 0 && !przod(I[t]) && !przod(I[t + 1]) && !przod(I[t + 2])) w.push(I[t], I[t + 1], I[t + 2]); h.setIndex(w); m.geometry = h; } else m.geometry = g; });
}

/** fryzury czytelnie kobiece i ich kolejność wśród wariantów (sąsiadki się nie powtarzają); krótka tylko jedna — z kolczykami */
export const FRYZURY_KOBIET = [["dlugie", "fale"], ["bob", "bobPodw", "dlugie"], ["bobPodw", "bob"], ["fale", "krecone"], ["kok", "kucyk", "warkocz"], ["dlugie", "bobPodw"]], KOBIECE = new Set<string>(FRYZURY_KOBIET.flat().concat("pixie"));
/** Kolczyki w płatkach uszu tej osoby (punkt z jej siatki, na kości głowy). */
function kolczyki(p: Postac, kolo: boolean): void {
  let sk: THREE.SkinnedMesh | null = null; p.g.updateMatrixWorld(true); p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Skora" && !m.userData.lod) sk ??= m; }); const s = sk as THREE.SkinnedMesh | null, gl = s?.skeleton.bones.find((b) => b.name === "head"); if (!s || !gl) return;
  const P = s.geometry.getAttribute("position"), v = new THREE.Vector3(), mat = new THREE.MeshStandardMaterial({ color: "#d9b45a", metalness: 0.6, roughness: 0.35 });
  for (const st of [-1, 1]) { let y = 9, n = -1; for (let i = 0; i < P.count; i++) if (P.getX(i) * st > 0.0745 && P.getY(i) > 1.69 && P.getY(i) < y) { y = P.getY(i); n = i; } if (n < 0) continue; s.getVertexPosition(n, v).applyMatrix4(s.matrixWorld); const m = new THREE.Mesh(kolo ? new THREE.TorusGeometry(0.011, 0.0014, 5, 14).rotateY(Math.PI / 2) : new THREE.SphereGeometry(0.0038, 7, 5), mat); v.x += st * 0.002; v.y -= kolo ? 0.01 : -0.004; gl.add(m); m.position.copy(gl.worldToLocal(v)); m.quaternion.copy(gl.getWorldQuaternion(new THREE.Quaternion()).invert()); m.userData.wszystkieLod = true; m.userData.czesc = "Kolczyk"; }
}

const skoraOsoby = (p: Postac): THREE.SkinnedMesh | null => { let s: THREE.SkinnedMesh | null = null; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Skora" && !m.userData.lod) s ??= m; }); return s; };
/** Siatka z dwoma materiałami (czapka: dzianina i otok) → dwie siatki; zapis póz bierze po jednym materiale. */
function dwaMaterialy(p: Postac): void { const l: THREE.Mesh[] = []; p.g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && Array.isArray(m.material) && m.geometry.groups.length > 1 && m.geometry.index && !m.userData.lod && /czapka/i.test(m.name)) l.push(m); });
  for (const m of l) { const g = m.geometry, I = g.index!, ma = m.material as THREE.Material[]; g.groups.slice(1).forEach((q) => { const h = g.clone(); h.clearGroups(); h.setIndex(Array.from(I.array).slice(q.start, q.start + q.count)); const d = new THREE.Mesh(h, ma[q.materialIndex ?? 0]); d.userData = { ...m.userData, wszystkieLod: true }; d.name = "otokCzapki"; m.add(d); }); const q = g.groups[0], h = g.clone(); h.clearGroups(); h.setIndex(Array.from(I.array).slice(q.start, q.start + q.count)); m.geometry = h; m.material = ma[q.materialIndex ?? 0]; } }
/** Ściągacz rękawa kurtki na nadgarstku: siatki przedramienia i dłoni stykają się postrzępionym szwem. Rurka na kości przedramienia, w kolorze kurtki. */
function mankiety(p: Postac): void {
  p.g.updateMatrixWorld(true); const mat = new THREE.MeshStandardMaterial({ color: "#a8a8a8", roughness: 1, side: THREE.DoubleSide });
  for (const s of ["l", "r"]) { const rk = p.rig?.korzen.getObjectByName(`hand_${s}`), pr = p.rig?.korzen.getObjectByName(`lowerarm_${s}`); if (!rk || !pr) continue; const a = pr.getWorldPosition(new THREE.Vector3()), d = rk.getWorldPosition(new THREE.Vector3()), os = d.clone().sub(a).normalize(), v = new THREE.Vector3(), sr = new THREE.Vector3(), l: THREE.Vector3[] = [];
    p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.lod || !["Dlonie", "Przedramie"].includes(m.userData.czesc as string)) return; const n = m.geometry.getAttribute("position").count; for (let i = 0; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).sub(d); const t = v.dot(os); if (t > -0.045 && t < 0.004 && v.length() < 0.065) { v.addScaledVector(os, -t); l.push(v.clone()); sr.add(v); } } }); if (l.length < 6) continue; sr.divideScalar(l.length);
    const od = l.map((q) => q.distanceTo(sr)).sort((x, y) => x - y), r = Math.min(0.044, od[Math.floor(od.length * 0.8)] + 0.007), g = new THREE.CylinderGeometry(r * 0.97, r * 1.03, 0.07, 18, 3, true), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const f = 1 + 0.02 * (i % 2); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.userData.wszystkieLod = true; m.userData.czesc = "Mankiet"; pr.add(m); m.position.copy(pr.worldToLocal(d.clone().add(sr).addScaledVector(os, -0.004))); m.quaternion.copy(pr.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), os))); m.scale.setScalar(1 / pr.getWorldScale(new THREE.Vector3()).x); }
}

type Gest = [[number, number, number], [number, number, number]]; // kierunek ramienia i przedramienia (układ osoby: x bok, y góra, z przód)
/** Pozy siedzących modelu z najbliższego planu — każdy wariant osoby inną (null = z klipu: słucha / ręce skrzyżowane). */
const SIEDZACE: ({ p?: Gest; l?: Gest; tul?: number; rekwizyt?: "telefon" | "kubek" } | null)[] = [
  { p: [[-0.2, -0.85, 0.45], [0.3, 0.3, 0.95]], l: [[0.3, -0.9, 0.35], [-0.05, -0.25, 1]], tul: 0.1, rekwizyt: "telefon" } /* telefon w jednej ręce, druga na udzie */,
  { p: [[-0.2, -0.6, 0.85], [0.2, 0.95, 0.15]], l: [[0.2, -0.65, 0.8], [-0.5, -0.1, 0.8]], tul: 0.26 } /* łokieć na kolanie, broda na dłoni */,
  null /* ręce skrzyżowane */,
  { p: [[-0.2, -0.45, 0.85], [0.12, 0.35, 1]], l: [[0.35, -0.9, 0.2], [0.05, -0.3, 1]] } /* wskazuje przed siebie */,
  { p: [[-0.4, -0.7, 0.6], [0.82, 0.42, 0.6]], l: [[0.4, -0.7, 0.6], [-0.82, 0.42, 0.6]] } /* klaszcze */,
  { p: [[-0.3, -0.9, 0.3], [0.22, -0.2, 1]], l: [[0.3, -0.9, 0.3], [-0.22, -0.2, 1]], tul: -0.12 } /* rozparty, dłonie na udach */,
  { p: [[-0.3, -0.85, 0.42], [0.72, 0.5, 0.5]], l: [[0.35, -0.9, 0.1], [-0.15, -0.2, 1]] } /* dłoń na piersi, poprawia koszulkę */,
  { p: [[-0.3, -0.88, 0.32], [0.42, 0.22, 0.85]], l: [[0.3, -0.9, 0.3], [-0.1, -0.3, 1]], rekwizyt: "kubek" } /* kubek trzymany przed klatką piersiową */,
  { p: [[-0.25, -0.75, 0.6], [0.0, -0.45, 0.9]], l: [[0.25, -0.75, 0.6], [0.0, -0.45, 0.9]], tul: 0.12 } /* dłonie na kolanach */,
  { p: [[-0.2, -0.65, 0.8], [0.3, -0.5, 0.75]], l: [[0.2, -0.65, 0.8], [-0.3, -0.5, 0.75]], tul: 0.34 } /* pochylony, łokcie na udach, dłonie zwisają */,
  { l: [[0.2, -0.6, 0.85], [-0.22, 0.95, 0.12]], p: [[-0.3, -0.85, 0.4], [0.5, -0.25, 0.8]], tul: 0.2 } /* policzek na dłoni, druga ręka na kolanach */,
  { l: [[0.24, -0.35, 0.88], [-0.42, 0.9, -0.05]], p: [[-0.35, -0.9, 0.25], [0.35, -0.2, 0.9]] } /* poprawia włosy albo okulary */,
  { p: [[-0.15, -0.95, 0.25], [0.95, -0.05, 0.35]], l: [[0.3, -0.9, 0.3], [-0.05, -0.35, 1]] } /* trzyma się za łokieć drugiej ręki */,
  { p: [[-0.25, -0.9, 0.35], [0.62, -0.22, 0.75]], l: [[0.25, -0.9, 0.35], [-0.62, -0.22, 0.75]], tul: -0.08 } /* dłonie razem między udami */,
  { p: [[-0.3, -0.8, 0.5], [0.65, -0.3, 0.7]], l: [[0.35, -0.9, 0.15], [-0.35, 0.05, 0.95]], tul: 0.04 } /* jedna dłoń na drugim kolanie, druga przed sobą */,
  { p: [[-0.22, -0.35, 0.9], [0.02, 0.96, 0.22]], l: [[0.3, -0.9, 0.3], [-0.1, -0.3, 1]] } /* pięść przed sobą, zagrzewa */,
  { p: [[-0.35, -0.95, -0.05], [0.25, -0.6, 0.65]], l: [[0.35, -0.95, -0.05], [-0.25, -0.6, 0.65]], tul: -0.05 } /* ręce w kieszeniach */,
  { p: [[-0.25, -0.6, 0.75], [0.35, 0.9, 0.15]], l: [[0.25, -0.6, 0.75], [-0.35, 0.9, 0.15]], tul: 0.22 } /* splecione pod brodą */ ];
/** miny siedzących: przeważnie spokojne i pogodne, czasem skupiony, zdziwiony, znużony albo zawiedziony — kolejne osoby różne */
const MINY = [{ radosc: 0.12 }, { radosc: 0.05 }, { radosc: 0.4 }, { zdziwienie: 0.2, radosc: 0.1 }, { radosc: 0.2 }, { skupienie: 0.15 }, { radosc: 0.3 }, { zmeczenie: 0.12 }, { radosc: 0.5 }, { zdziwienie: 0.12, radosc: 0.2 }, { smutek: 0.08 }] as const;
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
const st0 = (p: Postac): number => (p.twarzM?.parametry.plec === "K" ? 0.3 : 0.1); // kobieca, pełniejsza warga bez uśmiechu wyglądała na skrzywioną
/** Spoczynek: wargi zetknięte i płaskie (twarz żywa stale je lekko rozchyla), kąciki równo. */
/** Szpara między wargami tej osoby razem z miną (domkniecieUst liczy ją bez miny, a lekki uśmiech też rozchyla wargi): każda strefa domknięta z zakładką 0,4 mm. */
function domknijWargi(m: THREE.Mesh, u: (k: string, v: number) => void): void {
  const d = m.morphTargetDictionary!, i = m.morphTargetInfluences!, M = m.geometry.morphAttributes.position as THREE.BufferAttribute[] | undefined, P = m.geometry.getAttribute("position"); if (!M || d[DOMKNIECIE[0]] === undefined) return;
  domkniecieUst(m).forEach((v, k) => u(DOMKNIECIE[k], v)); const akt = i.map((w, j) => [M[j], w] as const).filter(([a, w]) => a && Math.abs(w) > 1e-4), D = DOMKNIECIE.map((k) => M[d[k]]);
  const kosze = Array.from({ length: 9 }, () => [9, -9]); for (let v = 0; v < P.count; v++) { let s = 0; for (const a of D) s += a.getY(v); if (Math.abs(s) < 3.5e-4) continue; let y = P.getY(v); for (const [a, w] of akt) y += w * a.getY(v); const q = Math.min(8, Math.round(Math.abs(P.getX(v)) / 0.003)); for (const r of [q - 1, q, q + 1]) if (r >= 0 && r < 9) { if (s < 0) kosze[r][0] = Math.min(kosze[r][0], y); else kosze[r][1] = Math.max(kosze[r][1], y); } }
  const dod = [0, 0, 0]; kosze.forEach(([g, l], q) => { if (g > 8 || l < -8) return; const s = q < 3 ? 0 : q < 6 ? 1 : 2; dod[s] = Math.max(dod[s], (g - l) * 1e3 + 0.4); }); DOMKNIECIE.forEach((k, q) => { if (dod[q] > 0) u(k, Math.min(5, i[d[k]] + dod[q])); });
}
/** Włosy w gęstości portretu (wąskie pasma) zamiast szerokich kart planu ogólnego. */
export function gesteWlosy(p: Postac): void { const z = p.twarzM?.zywa; if (z) { z.wymusLod(2); z.sprawdzLod(BEZ_EKRANU, new THREE.PerspectiveCamera()); p.g.traverse((x) => { if (x.userData.czesc === "WlosyKarty") (x as THREE.Mesh).geometry.userData.maksWlosy = 2900; }); /* pod pasmami jest farba włosów: co drugie, trzecie wystarcza */ } }
export function zamknijUsta(p: Postac, nr: number, zawsze = false): boolean {
  if (((MINY[(nr * 4) % MINY.length] as { radosc?: number }).radosc ?? 0) >= 0.6 && !zawsze) return false; p.g.traverse((x) => { const m = x as THREE.Mesh, d = m.morphTargetDictionary, i = m.morphTargetInfluences; if (!d || !i || m.userData.lod) return; const u = (k: string, v: number) => { if (d[k] !== undefined) i[d[k]] = v; }; for (const k of Object.keys(d)) if (k.startsWith("e_") && !/^e_(brew|brwi|oko|powiek|mrug|zmruz|wzrok|policz|nos|usm|zacisk)/i.test(k)) u(k, 0); u("e_zacisk", 0.06); u("e_rozciag", 0); if (d.e_usmL !== undefined && d.e_usmP !== undefined) i[d.e_usmL] = i[d.e_usmP] = Math.min(0.24, (i[d.e_usmL] + i[d.e_usmP]) / 2); if (m.userData.czesc === "Skora") domknijWargi(m, u); }); return true;
}
export function mina(p: Postac, nr: number, poza: 0 | 1 | 2 | /* śpiewa */ 3): void {
  const st = p.twarzM?.parametry.mimika; if (!st) return; const spokojnie = { ...st, asymetria: st.asymetria * 0.12, /* spoczynkowa twarz symetryczna: krzywy uśmiech zostawał na stałe */ neutralBrwi: Math.min(0, st.neutralBrwi * 0.3), neutralUsta: Math.max(0.02, st.neutralUsta), zebyUsmiech: st.zebyUsmiech * 0.35 }; /* bez brwi ściągniętych w złość; uśmiech z zamkniętymi ustami */ const u = [0.1, 0.45, 0.25, 0, 0.6][nr % 5], w = morfyMimiki(poza === 0 || poza === 1 ? spokojnie : { ...st, asymetria: st.asymetria * 0.3 }, poza === 0 ? { ...MINY[(nr * 4) % MINY.length], radosc: Math.max(st0(p), (MINY[(nr * 4) % MINY.length] as { radosc?: number }).radosc ?? 0) } : poza === 1 ? { radosc: 0.25 + u * 0.5 } : poza === 3 ? { krzyk: 0.5 + 0.12 * (nr % 5), radosc: u * 0.7 } : nr % 2 ? { radosc: 0.8, krzyk: 0.75 } : { krzyk: 0.9, radosc: 0.4 });
  p.g.traverse((x) => { const m = x as THREE.Mesh, d = m.morphTargetDictionary, i = m.morphTargetInfluences; if (!d || !i || m.userData.lod) return; for (const k of DOMKNIECIE) if (d[k] !== undefined) i[d[k]] = 0; for (const k of Object.keys(w)) if (d[k] !== undefined) i[d[k]] = w[k]; if (d.rzezba !== undefined && m.userData.rzezba0 === undefined) { m.userData.rzezba0 = i[d.rzezba]; i[d.rzezba] *= 0.35; } });
}

/** Rysy zwykłego człowieka: zawodnik ma cechy twarzy celowo wzmocnione (rozpoznawalność), widz — o połowę słabsze; kobiety z osobnymi rysami (mniejszy nos, węższa
 *  broda i żuchwa, wyższe brwi, większe oczy, pełniejsze usta), młodzi bez worków i zapadniętych policzków. Tylko wagi morfów tej postaci. */
const ODCHYLENIA: Record<string, number> = { nos_dl: 0.45, nos_szer: 0.4, nos_wysun: 0.3, nos_garb: 0.25, szczeka: 0.35, broda_dl: 0.4, broda_szer: 0.3, glowa_szer: 0.4, glowa_dl: 0.4, policzki: 0.5, kosci_pol: 0.35, oczy_rozstaw: 0.35, oczy_kat: 0.45, oczy_wiel: 0.25, usta_szer: 0.9, usta_gorna: 0.6, usta_dolna: 0.55, czolo_wys: 0.4, uszy_odst: 0.35 };
export function rysyWidza(p: Postac, kob: boolean, wiek: number, nr = 0): void {
  const STALE = new Set(["kobieta", "stary", "lysy", "afryka", "azja", "tusza", "rzezba", KOREKTA, OKO, ...DOMKNIECIE]), mlody = 1 - gladko(28, 46, wiek);
  p.g.traverse((x) => { const m = x as THREE.Mesh, d = m.morphTargetDictionary, w = m.morphTargetInfluences; if (!d || !w || m.userData.lod || m.userData.rysyWidza) return; m.userData.rysyWidza = true; const ust = (k: string, f: (v: number) => number) => { if (d[k] !== undefined) w[d[k]] = f(w[d[k]]); };
    for (const k of Object.keys(d)) if (!STALE.has(k) && !k.startsWith("e_") && !k.startsWith("c_")) w[d[k]] *= 0.92; // rysy są już sprowadzone do miar ludzi (ksztaltTwarzy4k); mocniejsze ściskanie wracało do średniej modelu z szeroką żuchwą
    ust("oczy_wory", (v) => Math.max(0, v) * (1 - mlody)); ust("pol_zapad", (v) => v * (1 - 0.8 * mlody)); ust("brwi_kat", (v) => Math.min(0.05, v)); ust("brwi_luk", (v) => Math.min(kob ? -0.25 : 0.15, v)); ust("tusza", (v) => v * 0.7); ust("oczy_glab", (v) => Math.min(0.1, v));
    if (wiek < 24) ust("mlody", (v) => Math.max(v, 0.75 * (1 - gladko(12, 26, wiek)) + 0.1));
    if (kob) { const st = gladko(40, 70, wiek); ust("nos_garb", (v) => Math.min(v, 0)); ust("usta_gorna", (v) => v - 0.35 * st); ust("usta_dolna", (v) => v - 0.2 * st); ust("szyja", (v) => v - 0.35); ust("broda_dolek", () => 0); ust("czolo_poch", (v) => v * 0.3 - 0.2); ust("glowa_kwadr", (v) => Math.min(-0.3, v)); }
    else ust("szyja", (v) => v - 0.35);
    // każdy wyraźnie inny: własny zestaw odchyleń (nos, żuchwa, szerokość i długość twarzy, policzki, rozstaw i skos oczu, usta) — z numeru osoby, stały
    let q = 0; for (const [k, s] of Object.entries(ODCHYLENIA)) { q++; const h = fr(Math.sin(nr * 12.9898 + q * 78.233) * 43758.5453) * 2 - 1; ust(k, (v) => v + h * s * 0.6 * (kob ? 0.85 : 1) * (wiek < 15 ? 0.6 : 1)); }
    if (d[OKO] !== undefined) w[d[OKO]] = zapasOka(m, (k) => (k.startsWith("e_") ? 0 : w[d[k]] ?? 0)); });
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

/** Szerokość głowy i barków (przez mięśnie naramienne) osoby sprowadzonej do wzrostu 1,79 m. Dorośli: średnie z pomiarów ANSUR II podanych w raporcie NIOSH/CDC 224382
 *  (mężczyźni 155 i 510 mm przy ok. 1,755 m, kobiety 146 i 450 mm przy ok. 1,63 m; barki do głowy 3,29 i 3,08). Dzieci: MODEL (głowa rośnie wolniej niż ciało). */
export const PROPORCJE = (wiek: number, kob: boolean): [number, number] => { const d = gladko(6, 17, wiek), D: [number, number] = kob ? [0.16, 0.494] : [0.158, 0.52]; return [0.205 + (D[0] - 0.205) * d, 0.405 + (D[1] - 0.405) * d]; };

/** Części widocznej postaci zapisane w trzech pozach (siedzi / stoi / ręce w górze) i ustawione na miejscu na trybunie. Używa też generator dalszego
 *  tłumu (scripts/kibice3d/indeksy.ts): dalszy kibic to to samo ciało, tylko z mniejszą liczbą trójkątów. */
export function zapiszOsobe(p: Postac, nr: number, /** proporcje widza: o ile większa głowa (model to sportowiec), ręce nad własnym miejscem */ kto?: { wiek: number; kob: boolean; /** długi rękaw: brzeg krótkiego rękawa schowany pod nim */ rekaw?: boolean }): { z: Zapis; czesc: string }[] & { wzor?: THREE.Vector4; miary?: [number, number]; surowe?: number[] } {
  const zap: { z: Zapis; czesc: string }[] & { wzor?: THREE.Vector4; miary?: [number, number]; surowe?: number[] } = [];
  p.g.updateMatrixWorld(true);
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && Array.isArray(m.material) && m.userData.wszystkieLod) m.material = m.material[0]; /* kopuła czapki z daszkiem: dwa materiały (wierzch, otok) — bez niej zostawał sam daszek */ if (!m.isMesh || Array.isArray(m.material)) return; const c = m.userData.czesc as string | undefined; if (m.userData.lod || (c && POMIJANE.has(c) && !(c === "Rzesy" && kto?.kob))) return; for (let q: THREE.Object3D | null = m; q; q = q.parent) if (!q.visible) return;
    if (!(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.wszystkieLod && c !== "WlosyKarty") return; /* długa fryzura: miękkie pasma na wierzchu, nieprzezroczysty rdzeń tylko z tyłu i po bokach (sam rdzeń dawał na czole kanciasty uskok) */ if (c === "Spodenki" && czesciMa(p, "Spodnie")) return; zap.push({ z: new Zapis(m, c === "Skora" && boso(p) ? "SkoraPlaza" : kto && !kto.rekaw && m.name === "kolnierzSzyi2118" ? "KolnierzPlaski" : kto?.rekaw && c === "Przedramie" ? "PrzedramieRekaw" : c ?? m.name), czesc: c ?? "dodatek" }); });
  { const ko = zap.find((x) => x.czesc === "Koszulka")?.z.m, d = ko?.morphTargetDictionary, w = ko?.morphTargetInfluences; if (d && w) for (const x of zap) if (x.czesc === "KolnierzSzyi") { const e = x.z.m.morphTargetDictionary, q = x.z.m.morphTargetInfluences; if (e && q) for (const n of Object.keys(e)) q[e[n]] = d[n] != null ? w[d[n]] : 0; } } // kołnierz i jego wypełnienie na barkach: sylwetka koszulki (zawodnikowi ustawia ją dopiero rysowanie) — inaczej szpara na barku i pas skóry pod kołnierzem
  // wzrost wzorcowy tłumu (1,79 m — dalej skaluje go budowa osoby z trybuny)
  ustawPoze(p, "stoi"); let wys = 0; const v = new THREE.Vector3(), sk = zap.find((x) => x.czesc === "Skora")?.z; if (sk) for (const j of sk.uz) wys = Math.max(wys, sk.m.getVertexPosition(j, v).applyMatrix4(sk.m.matrixWorld).y); const k = WZROST / Math.max(1.2, wys), mied0 = (p.rig?.kosci.pelvis ?? p.rig?.korzen.getObjectByName("pelvis"))?.getWorldPosition(new THREE.Vector3()).y ?? 1;
  const sp = zap.find((x) => x.czesc === "Spodnie")?.z ?? zap.find((x) => x.czesc === "Spodenki")?.z;
  const widz = kto && ((): { glowa: number; barki: number; szyja: number } => { // proporcje człowieka, nie sportowca: szerokość głowy i barków do wzrostu
    const mia = (cz: string, y0: number, y1: number): number => { let s = 0; for (const x of zap) if (x.czesc === cz) { const P = x.z.m.geometry.getAttribute("position"); for (const j of x.z.uz) if (P.getY(j) > y0 && P.getY(j) < y1) s = Math.max(s, Math.abs(x.z.m.getVertexPosition(j, v).applyMatrix4(x.z.m.matrixWorld).x)); } return s * 2 * k; }, [gl, ba] = PROPORCJE(kto.wiek, kto.kob), g0 = mia("Skora", 1.81, 1.85), h0 = ((): number => { let g = 0, d = 9; if (sk) { const P = sk.m.geometry.getAttribute("position"); for (const j of sk.uz) { const y = P.getY(j); if (y < 1.635 || Math.abs(P.getX(j)) > 0.03) continue; const q = sk.m.getVertexPosition(j, v).applyMatrix4(sk.m.matrixWorld).y; g = Math.max(g, q); if (P.getZ(j) > 0.075) d = Math.min(d, q); } } return g > d ? (g - d) * k : 0; })(), b0 = mia("Koszulka", 1.3, 1.46);
    zap.surowe = [g0, h0, b0]; return { glowa: g0 && h0 ? Math.max(-0.05, Math.min(0.35, (gl / g0 + (gl * 1.5) / h0) / 2 - 1 + 0.03)) : 0.1, barki: b0 ? Math.max(0.64, Math.min(1, (ba * 1.02) / b0)) : 0.88, szyja: 0.74 + 0.26 * gladko(7, 17, kto.wiek) }; })();
  // skóra pod krótkimi spodenkami schowana 15 mm pod materiał (bez tego uda siedzącego przebijały nogawki), przy brzegu nogawki — płynnie
  const sz = zap.find((x) => x.czesc === "Spodenki")?.z, bs = sz ? new THREE.Box3().setFromBufferAttribute(sz.m.geometry.getAttribute("position") as THREE.BufferAttribute) : null, Ps = sk?.m.geometry.getAttribute("position");
  const podKol = Ps && kto ? (j: number) => 0.012 * gladko(1.4, 1.46, Ps.getY(j)) * (1 - gladko(1.6, 1.625, Ps.getY(j))) * (Math.abs(Ps.getX(j)) < 0.13 ? 1 : 0) : undefined; // dekolt schowany pod kołnierzem
  const wcisk = !(bs && Ps) ? podKol : bs && Ps ? (j: number) => (Math.abs(Ps.getX(j)) > bs.max.x ? 0 : 0.015 * gladko(bs.min.y, bs.min.y + 0.05, Ps.getY(j)) * (1 - gladko(bs.max.y + 0.02, bs.max.y + 0.06, Ps.getY(j)))) + (podKol?.(j) ?? 0) : undefined;
  const Pz = sz?.m.geometry.getAttribute("position"), wypchnij = Pz ? (j: number) => -0.012 * (1 - gladko(0.85, 0.95, Pz.getY(j))) : undefined; // nogawki lekko odstają
  // kołnierz leży na karku i obojczykach: siatka kołnierza jest liczona na szyi zawodnika, więc u szczuplejszego widza stała jak obręcz — ściągnięta do jego skóry
  const kol = zap.find((x) => x.czesc === "KolnierzSzyi" || x.czesc === "KolnierzOdziezy")?.z.m, kosSz = p.rig?.kosci.neck_01; let ku: ((j: number) => number) | undefined; const osSzyi = () => kosSz?.getWorldPosition(new THREE.Vector3());
  if (kto && kol && sk && kosSz) { p.g.updateMatrixWorld(true); const o = osSzyi()!, S = new Float32Array(24 * 8), kub = (q: THREE.Vector3) => { const a = Math.floor(((Math.atan2(q.x - o.x, q.z - o.z) / Math.PI + 1) / 2) * 24) % 24, w = Math.floor((q.y - o.y + 0.02) / 0.012); return w < 0 || w > 7 ? -1 : w * 24 + a; }; const Ps0 = sk.m.geometry.getAttribute("position"); for (let i = 0; i < Ps0.count; i++) { if (Ps0.getY(i) < 1.48 || Ps0.getY(i) > 1.7) continue; sk.m.getVertexPosition(i, v).applyMatrix4(sk.m.matrixWorld); const q = kub(v); if (q >= 0) S[q] = Math.max(S[q], Math.hypot(v.x - o.x, v.z - o.z)); }
    for (let r = 0; r < 4; r++) for (let q = 0; q < S.length; q++) if (!S[q]) { const w = Math.floor(q / 24), a = q % 24, l = [S[w * 24 + ((a + 1) % 24)], S[w * 24 + ((a + 23) % 24)], w ? S[q - 24] : 0].filter((x) => x); if (l.length) S[q] = l.reduce((x, y) => x + y, 0) / l.length; }
    const Pk = kol.geometry.getAttribute("position"), n = new Float32Array(Pk.count); let y0 = 9, y1 = -9; for (let i = 0; i < Pk.count; i++) { y0 = Math.min(y0, Pk.getY(i)); y1 = Math.max(y1, Pk.getY(i)); } for (let i = 0; i < Pk.count; i++) { kol.getVertexPosition(i, v).applyMatrix4(kol.matrixWorld); const q = kub(v), d = Math.hypot(v.x - o.x, v.z - o.z); n[i] = q < 0 || !S[q] ? 0 : Math.max(0, Math.min(0.03, d - S[q] - 0.007)) * gladko(0.15, 0.6, (Pk.getY(i) - y0) / (y1 - y0)); } ku = (j) => n[j]; }
  const dod = (x: { czesc: string; z: Zapis }, zamk = false) => ({ os: osSzyi(), ku: x.z.plaski ? undefined : x.czesc === "KolnierzSzyi" || x.czesc === "KolnierzOdziezy" ? ku : undefined, cofnij: zamk && (x.czesc === "Zeby" || x.czesc === "WnetrzeUst") ? 0.007 : 0 });
  if (kto?.rekaw) for (const x of zap) if (x.czesc === "Przedramie") { x.z.zaokraglij = (q) => gladko(0.35, 0.4, q) * (1 - gladko(0.56, 0.62, q)); x.z.gladkie(); } else if (x.czesc === "Koszulka") x.z.zaokraglij = (q) => gladko(0.15, 0.2, q) * (1 - gladko(0.3, 0.34, q));
  const Pko = kto?.rekaw ? zap.find((x) => x.czesc === "Koszulka")?.z.m.geometry.getAttribute("position") : undefined, podRek = Pko ? (j: number) => 0.006 * gladko(0.16, 0.33, Math.abs(Pko.getX(j))) : undefined, Ppr = kto?.rekaw ? zap.find((x) => x.czesc === "Przedramie")?.z.m.geometry.getAttribute("position") : undefined, nadL = Ppr ? (j: number) => 0.008 * (1 - gladko(0.36, 0.44, Math.abs(Ppr.getX(j)))) : undefined, wci = (x: { czesc: string }) => (x.czesc === "Przedramie" ? nadL : x.czesc === "Skora" ? wcisk : x.czesc === "Spodenki" ? wypchnij : x.czesc === "Koszulka" ? podRek : undefined);
  mina(p, nr, 0); ustawPoze(p, SIEDZACE[nr % SIEDZACE.length] === null ? "siedziRekeSkrzyz" : "sluchaSiedzi", SIEDZACE[nr % SIEDZACE.length]); const zamk = !!kto && zamknijUsta(p, nr, true); let y = 9, zS = 0; { const S = SIEDZISKO, mied = p.rig?.kosci.pelvis ?? p.rig?.korzen.getObjectByName("pelvis"), c = mied ? mied.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
    if (sp) for (const j of sp.uz) { sp.m.getVertexPosition(j, v).applyMatrix4(sp.m.matrixWorld); if (Math.abs(v.z - c.z) < 0.16) y = Math.min(y, v.y); } zS = S.z - c.z * k; const dy = S.y - (y < 5 ? y : c.y - 0.1) * k; zap.wzor = new THREE.Vector4(dy + (c.y - mied0) * k, STOPY, 1 / (k * (widz?.barki ?? 1)), 1 / k); for (const x of zap) x.z.poza(k, dy, zS, widz && { ...dod(x, zamk), glowa: widz.glowa, barki: widz.barki, szyja: widz.szyja, szer: 0.36, rece: SIEDZACE[nr % SIEDZACE.length] === null ? 0.045 : 0, wcisnij: wci(x) }); cofnijStopy(zap.map((x) => x.z)); }
  mina(p, nr, 1); ustawPoze(p, "stoi"); if (kto) zamknijUsta(p, nr, true); for (const x of zap) x.z.poza(k, STOPY, 0, widz && { ...dod(x, !!kto), glowa: widz.glowa, barki: widz.barki, szyja: widz.szyja, szer: 0.5, wcisnij: wci(x) });
  if (zap.wzor) { const sr = (nrP: number) => { let w = 0, r = 0, n = 0; for (const x of zap) if (x.czesc === "Koszulka") { const P = x.z.geo.getAttribute("position"), d = x.z.poza0(nrP); for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.17 && P.getY(i) > 1.0 && P.getY(i) < 1.42) { r += P.getY(i); w += P.getY(i) + d[i * 3 + 1]; n++; } } return n ? w / n - (r / n) * k : 0; }; zap.wzor.x = sr(0); zap.wzor.y = sr(1); } // wzór koszulki na wysokości z kroju
  { const mia = (n: string, y0: number, y1: number) => { let s = 0; for (const x of zap) if (x.czesc === n) { const P = x.z.geo.getAttribute("position"), d = x.z.ostatniaPoza; for (let i = 0; i < P.count; i++) if (P.getY(i) > y0 && P.getY(i) < y1) s = Math.max(s, Math.abs(P.getX(i) + d[i * 3])); } return s * 2; }; zap.miary = [mia("Skora", 1.81, 1.85), mia("Koszulka", 1.3, 1.46)]; } // szerokość głowy i barków [m] przy wzroście 1,79 — sprawdza test proporcji
  if (widz) { mina(p, nr, 3); ustawPoze(p, "stoi"); for (const x of zap) x.z.poza(k, STOPY, 0, { ...dod(x), glowa: widz.glowa, barki: widz.barki, szyja: widz.szyja, szer: 0.5, wcisnij: wci(x) }); }
  mina(p, nr, 2); ustawPoze(p, "trzymaSzal"); for (const x of zap) x.z.poza(k, STOPY, 0, widz && { ...dod(x), glowa: widz.glowa, barki: widz.barki, szyja: widz.szyja, szer: 0.5, wcisnij: wci(x) });
  if (widz) { mina(p, nr, 3); ustawPoze(p, "stoi", { p: [[-0.32, 0.88, 0.32], [0.4, 0.86, 0.2]], l: [[0.32, 0.88, 0.32], [-0.4, 0.86, 0.2]] }); for (const x of zap) x.z.poza(k, STOPY, 0, { ...dod(x), glowa: widz.glowa, barki: widz.barki, szyja: widz.szyja, wcisnij: wci(x) }); }
  return zap;
}

export interface KibiceZBliska { /** budowa po jednej osobie — między porcjami startu sceny */ kroki: (() => void)[]; klatka: (kamera: THREE.Camera, dt: number, wysPx: number) => void; ustawLimit: (n: number) => void; zwolnij: () => void; stan: () => { zrodel: number; wariantow: number; trojkaty: string[]; osob: number; zepsute: number; miary: string[]; bezListy: string[]; promien: number; blad?: string } }

/** `obiekt` — stadion, hala albo arena z tłumem kibic3d; `rodzic` — gdzie dodać siatki (układ świata). */
export function kibiceZBliska(obiekt: THREE.Object3D, rodzic: THREE.Object3D, o: { klucz: string; lekka: boolean; /** ilu najwyżej naraz (= ile różnych osób zbudować; tekstury skóry osobne) */ osob?: number }): KibiceZBliska {
  const grupa = new THREE.Group(); grupa.name = "kibiceZBliska"; rodzic.add(grupa);
  const maks = Math.min(o.osob ?? 99, o.lekka ? ZBLISKA.osobLekko : ZBLISKA.osob), ile = Math.min(maks + 2 /* dwoje dzieci w zapasie: dorosły nie dostaje dziecięcej głowy */, o.lekka ? ZBLISKA.wariantowLekko : ZBLISKA.wariantow); let limit: number = maks, blad: string | undefined, promien = 0, osob = 0;
  const miary: string[] = [], zrodla: Zrodlo[] = []; const warianty: Wariant[] = [];
  const znajdzTlum = () => { obiekt.updateMatrixWorld(true); obiekt.traverse((x) => { const im = x as THREE.InstancedMesh, d = (im.material as THREE.Material | undefined)?.userData?.kibic3d as DaneMaterialuKibica | undefined; if (!im.isInstancedMesh || !d) return;
    const n = im.instanceMatrix.count, poz = new Float32Array(n * 3), box = new THREE.Box3(), mt = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { im.getMatrixAt(i, mt); v.setFromMatrixPosition(mt).applyMatrix4(im.matrixWorld); v.toArray(poz, i * 3); box.expandByPoint(v); }
    zrodla.push({ im, d, poz, box: box.expandByScalar(1.2), stan: new Map(), war: new Int16Array(n).fill(-1) }); }); };

  const zbuduj = (nr: number) => {
    if (!zrodla.length) return; const hex = (n: string) => `#${(zrodla[0].d.barwy[n]?.value as THREE.Color | undefined)?.getHexString() ?? "f2f2f2"}`, barwyKl: [string, string] = [hex("uKlub1"), hex("uKlub2")], kob = nr % 3 === 1, lato = U_UBIOR.uLato.value > 0.5, /* odcień przygaszenia tłumu w hali (hala3d) */ przygas = (zrodla[0].im.material as THREE.MeshLambertMaterial).color, pK = progKurtki(U_UBIOR.uZima.value), kurtka = pK > 0.92 || (pK > 0.08 && nr % 2 === 0), czapka = fr(nr * 0.618 + 0.21) < U_UBIOR.uCzapki.value;
    let i = nr * 40, dna = dnaTla("kibic", `${o.klucz}:zbliska`, i); const wk0 = nr === 16 ? [28, 40] as [number, number] : WIEK_WARIANTU[nr % WIEK_WARIANTU.length], ogolony = nr % 18 === 6 || nr % 18 === 11;
    { const ocen = (d: number): number => { if ((plecTla(d, "kibic") === "K") !== kob) return 0; const w = wiekTla(d, "kibic"); if (w < wk0[0] || w > wk0[1]) return 1; const q = parametryTwarzy({ dna: d, rola: "kibic", seed: `zbliska-${o.klucz}-${nr}` }), f = q.fryzura3d ?? ""; if (kob) return !KOBIECE.has(f) ? 2 : FRYZURY_KOBIET[Math.floor(nr / 3) % FRYZURY_KOBIET.length].includes(f) ? 4 : 3; return (q.fryzura === 3 || q.fryzura === 1 || !f || q.lysina > 0.35) === ogolony ? 4 : 2; };
      let naj = ocen(dna), d = dna; for (const k = i + 2500; naj < 4 && i < k; ) { d = dnaTla("kibic", `${o.klucz}:zbliska`, ++i); const s = ocen(d); if (s > naj) { naj = s; dna = d; } } } /* ogoleni i łysi: najwyżej dwóch z osiemnastu; kobiety: każda inna, kobieca fryzura */ const wiek = wiekTla(dna, "kibic");
    const id = `zbliska-${o.klucz}-${nr}`, u = ubiorOsoby("kibic", id, { temp: kurtka ? -2 : 22, barwy: barwyKl } as never);
    Object.assign(u, { koszulka: "#ffffff", dodatek: "#ffffff", spodnie: "#ffffff", buty: "#ffffff", dlugiRekaw: kurtka, czapka: null, szalik: false });
    // nakrycie głowy i szalik: pięć krojów czapek (jak w bryle tłumu), kolory klubu i zwykłe; założone niżej, już na postaci
    const nrC = nr + Math.floor(o.klucz.length * 1.7), krojCz = !czapka ? -1 : [1, 0, 4, 2, 1, 3][nrC % 6], szalik = !lato && (kurtka ? nr % 5 < 2 : nr % 5 === 4), KC = [barwyKl[0], "#1d2026", "#7c1f28", "#8d9096", barwyKl[1], "#24324f", "#b98a2f", "#33482f"], KS: [string, string][] = [[barwyKl[1], barwyKl[0]], [barwyKl[0], barwyKl[1]], ["#2a2d33", "#3a3d44"], [barwyKl[0], barwyKl[0]], ["#6d1f2a", "#7a2a34"], ["#8b8478", "#9a9388"]], kolCz = KC[(nrC * 3 + 1) % KC.length], bSz = KS[(nr * 5 + (nr >> 2)) % KS.length];
    const budowa = budowaOsoby({ id, dna }, "kibic", { wiek, plec: kob ? "k" : "m" }); // prawdziwa sylwetka: wzrost, waga, brzuch — nie ciało sportowca
    const p = lato && nr % 10 < 7 ? stworzPostac({ ...ubiorPlazowy({ dna, osoba: id, seed: 60 + nr, lekka: o.lekka }), budowa } as never) : postacZUbioru(u, { dna, osoba: id, seed: 60 + nr, lekka: o.lekka, lod: 0, budowa } as never, false); // latem ok. 70% w szortach, jak w tłumie
    const wsz = (n: string) => p.rig?.korzen.getObjectByName(n)?.traverse((x) => { if ((x as THREE.Mesh).isMesh) x.userData.wszystkieLod = true; });
    rysyWidza(p, kob, wiek, nr); const kolW = kolorWidza(p.twarzM?.parametry.wlosy ?? [0.2, 0.15, 0.1], Math.min(1, p.twarzM?.parametry.siwizna ?? 0));
    if ((krojCz >= 0 && krojCz !== 4) || szalik) { dodajCzapkeISzalik(p, { czapka: krojCz < 0 || krojCz === 4 ? "brak" : krojCz === 2 ? "z daszkiem" : "zimowa", szalik, kolor: kolCz, dodatek: bSz[0], ...(krojCz === 0 ? { barwyKlubu: [kolCz, barwyKl[1]] as [string, string] } : {}), pompon: krojCz === 0 } as Parameters<typeof dodajCzapkeISzalik>[1]); } /* czapka dopasowana do czaszki i fryzury (ubior3d) — po rysach tej osoby; dwa materiały: dzianina i otok */ dwaMaterialy(p); {// brzeg nad brwiami, tył głębiej na potylicy
      wsz("czapkaZimowa"); wsz("czapkaBramkarza"); wsz("szalikSztabu"); }
    let kap: THREE.Group | null = null; if (krojCz === 4) { kap = kaptur("#ffffff"); naGlowie(p, kap); wsz("kaptur"); kap.traverse((x) => { x.userData.czesc = "Kaptur"; }); }
    if (krojCz === 3) { const cz = p.rig?.korzen.getObjectByName("czapkaZimowa"); if (cz) { const mf = new THREE.MeshStandardMaterial({ color: "#6a5a4b", roughness: 1 }); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(0.42, 1.15, 0.85), mf); { const h = (cz as THREE.Mesh).geometry; if (h) { h.computeBoundingBox(); const b = h.boundingBox!; f.position.set(s * (b.max.x - b.min.x) * 0.47 + (b.max.x + b.min.x) / 2, b.min.y - 0.012, (b.max.z + b.min.z) / 2); } else f.position.set(s * 0.09, -0.062, 0); } f.rotation.z = s * 0.1; f.userData.wszystkieLod = true; cz.add(f); } } } // uszanka: klapy z futerkiem
    if (krojCz >= 0 && (!kob || krojCz === 4)) { const w: THREE.Object3D[] = []; p.g.traverse((x) => { if (x.userData.czesc === "WlosyKarty") w.push(x); }); for (const x of w) x.removeFromParent(); } // krótkie włosy w całości pod czapką (kosmyki przebijały dzianinę)
    if (czesciMa(p, "Stopy") && czesciMa(p, "Spodenki")) dorysujUda(p); // plaża
    const rek = SIEDZACE[nr % SIEDZACE.length]?.rekwizyt; if (rek) { const ob = rekwizyt(rek); wDlonZacisnieta(p, 0, ob, rek === "kubek" ? 0.06 : 0.09); ob.traverse((x) => { x.userData.wszystkieLod = true; }); }
    if (!kob && krojCz < 0) gesteWlosy(p); /* krótkie włosy z wąskich pasm portretu: szerokie karty planu ogólnego wyglądały z bliska jak jasne płatki */
    if (kob) przylegajace(p); if (kob && wiek > 7) kolczyki(p, nr % 2 === 1); if (kurtka) mankiety(p); if (szalik) szalikKibica(p, bSz[0], bSz[1], nr);  wnetrzeUst(p);
    const zap = zapiszOsobe(p, nr, { wiek, kob, rekaw: kurtka });
    miary.push([nr, kob ? "K" : "M", wiek, +(zap.miary?.[0] ?? 0).toFixed(3), +(zap.miary?.[1] ?? 0).toFixed(3), +((zap.miary?.[1] ?? 0) / (zap.miary?.[0] || 1)).toFixed(2), "|", ...(zap.surowe ?? []).map((x) => x.toFixed(3))].join(" "));
    const macierze = new THREE.InstancedBufferAttribute(new Float32Array(maks * 16), 16), barwa = () => new THREE.InstancedBufferAttribute(new Float32Array(maks * 3), 3), barwy = { gora: barwa(), spodnie: barwa(), buty: barwa() }; for (const a of [macierze, ...Object.values(barwy)]) a.setUsage(THREE.DynamicDrawUsage); const os = new THREE.InstancedBufferAttribute(new Float32Array(maks * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const morfy = new THREE.DataTexture(new Float32Array((POZY + 1) * maks), POZY + 1, maks, THREE.RedFormat, THREE.FloatType); morfy.needsUpdate = true;
    const matG = new Map<THREE.Material, THREE.Material>(), mat = new Map<THREE.Material, THREE.Material>(), w: Wariant = { kobieta: kob, wiek, krojCz, kolCz: krojCz < 0 || krojCz === 4 ? "" : kolCz, kurtka, czapka, czesci: [], macierze, morfy, barwy, n: 0, os };
    for (const { z, czesc } of zap) {
      const b: Barwione = czesc === "Koszulka" || czesc === "KolnierzSzyi" || czesc === "KolnierzOdziezy" || (czesc === "LacznikRekawa" && kurtka) || (czesc === "Przedramie" && kurtka) ? "gora" : czesc === "Kaptur" || czesc === "Mankiet" ? "kaptur" : czesc === "Spodnie" || czesc === "Spodenki" ? "spodnie" : czesc === "Buty" ? "buty" : null;
      const mz = z.m.material as THREE.Material; let mk = b === "gora" ? matG.get(mz) : mat.get(mz); if (!mk) (b === "gora" ? matG : mat).set(mz, (mk = materialNaTrybunie(mz, zrodla[0].d, przygas, b === "gora", wiek, kob, Math.min(1, p.twarzM?.parametry.siwizna ?? 0), zap.some((x) => x.czesc === "WlosyKarty"), kolW, zap.wzor))); if (b === "gora") z.geo.setAttribute("aOs", os);
      if (czesc === "Spodenki" || czesc === "Koszulka") mk.side = THREE.DoubleSide; /* koszulka: fałda na barku siedzącego odwraca trójkąty — bez drugiej strony była tam szpara */ // przez nogawkę siedzącego widać wnętrze spodenek, nie koszulkę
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
        const zap = mlyn && prog > -1 ? 1 - gladko(0.12, 0.6, -prog) : 0, dp = dopingOsoby(t, tk, ind, ner, zap, u("uSzal") > 0.5), akt = Math.max(mlyn, gosc) * gladko(0.1, 0.2, dop), oSk = dp.skacze * akt, oKl = dp.klaszcze * akt, oSz = dp.szalik * akt;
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
    stan: () => ({ zrodel: zrodla.length, wariantow: warianty.length, trojkaty: warianty.map((w) => w.czesci.map((c) => `${c.im.name.slice(14)}:${(c.im.geometry.index?.count ?? 0) / 3}`).join(" ")), osob, zepsute, miary, bezListy: [...bezListy], promien: +promien.toFixed(1), ...(blad ? { blad } : {}) }),
    zwolnij() { for (const z of zrodla) z.d.uBlisko.value = 0; grupa.removeFromParent(); for (const w of warianty) { w.morfy.dispose(); for (const c of w.czesci) { c.im.geometry.dispose(); (c.im.material as THREE.Material).dispose(); c.im.dispose(); } } warianty.length = 0; zrodla.length = 0; },
  };
}
const czesciMa = (p: Postac, n: string) => { let j = false; p.g.traverse((x) => { if ((x as THREE.Mesh).isMesh && x.visible && x.userData.czesc === n) j = true; }); return j; };
