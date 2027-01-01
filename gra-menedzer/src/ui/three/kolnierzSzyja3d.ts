// 2.1.18 (wymóg gracza 22.12: „kołnierzyk do szyi, bez rozcięcia — nigdy już”): PRAWDZIWY kołnierz 3D — ściągacz z grubością
// od brzegu dekoltu koszulki do szyi, dookoła, bez szpary między materiałem a skórą. Siatka koszulki kończy się nisko (szeroki
// dekolt), więc sam shader kołnierza (kolnierz3d) malował ściągacz na brzegu — szyja była odsłonięta. Tu: pierścień z danych
// siatek w pozie spoczynkowej (koszulka: najwyższy wierzchołek w każdym kierunku = brzeg dekoltu; skóra: promień szyi na
// wysokości górnej krawędzi), wagi skóry z najbliższych wierzchołków (porusza się z szyją i barkami), prążek w mapie normalnych.
// Jeden kształt dla wszystkich krojów (kroje różnią się kolorem, pasami i lamówką w shaderze — zawsze zamknięte pod szyją),
// każdy profil (słaby telefon też), każda postać w stroju: zawodnicy, bramkarze, sędziowie.
import { pora, oddechKroku, poraP, miejsce, mapaPo, petlaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce(), kL39_ = miejsce(), kL40_ = miejsce(), kL41_ = miejsce(), kL42_ = miejsce(), kL43_ = miejsce(), kL44_ = miejsce(), kL45_ = miejsce(), kL46_ = miejsce(), kL47_ = miejsce(), kL48_ = miejsce(), kL49_ = miejsce(), kL50_ = miejsce(), kL51_ = miejsce(), kL52_ = miejsce(), kL53_ = miejsce(), kL54_ = miejsce(), kL55_ = miejsce(), kL56_ = miejsce(), kL57_ = miejsce(), kL58_ = miejsce(), kL59_ = miejsce(), kL60_ = miejsce(), kL61_ = miejsce(), kL62_ = miejsce(), kL63_ = miejsce(), kL64_ = miejsce(), kL65_ = miejsce(), kL66_ = miejsce(), kL67_ = miejsce(), kL68_ = miejsce(), kL69_ = miejsce(), kL70_ = miejsce(), kL71_ = miejsce(), kL72_ = miejsce(), kL73_ = miejsce(), kL74_ = miejsce(), kL75_ = miejsce(), kL76_ = miejsce(), kL77_ = miejsce(), kL78_ = miejsce(), kL79_ = miejsce(), kL80_ = miejsce(), kL81_ = miejsce(), kL82_ = miejsce(), kL83_ = miejsce(), kL84_ = miejsce(), kL85_ = miejsce(), kL86_ = miejsce(), kL87_ = miejsce(), kL88_ = miejsce(), kL89_ = miejsce(), kL90_ = miejsce(), kL91_ = miejsce(), kL92_ = miejsce(), kL93_ = miejsce(), kL94_ = miejsce(), kL95_ = miejsce(), kL96_ = miejsce(), kL97_ = miejsce(), kL98_ = miejsce(), kL99_ = miejsce(), kL100_ = miejsce(), kL101_ = miejsce(), kL102_ = miejsce(), kL103_ = miejsce(), kL104_ = miejsce(), kL105_ = miejsce(), kL106_ = miejsce(), kL107_ = miejsce(), kL108_ = miejsce(), kL109_ = miejsce(), kL110_ = miejsce(), kL111_ = miejsce(), kL112_ = miejsce(), kL113_ = miejsce(), kL114_ = miejsce(), kL115_ = miejsce(), kL116_ = miejsce(), kL117_ = miejsce(), kL118_ = miejsce(), kL119_ = miejsce(), kL120_ = miejsce();
import * as THREE from "three";
import { dekoltWKierunku, type KrzywaDekoltu } from "./koszulkaHD";
import { TK_PRAZEK_N } from "./zasoby/tkaninyDane";

/** Wysokość ściągacza ponad brzegiem dekoltu (m) i luz przy szyi (m). */
/** Rzędy zewnętrznej ściany ściągacza (od brzegu dekoltu do górnego brzegu) — idą po mapie wysokości skóry. */
const ZEWN = 8;
export const KOLNIERZ_SZYI = { wysokosc: 0.014, luz: 0.004, grubosc: 0.0035, kierunki: 144 } as const;

type Dane = { geo: THREE.BufferGeometry; cx: number; cz: number; prof: [number, number, number][][]; brzeg: number[] };
const pamiec = new WeakMap<THREE.BufferGeometry, Dane | null>();

/** Położenia siatki przepisane raz do płaskiej tablicy (x, y, z) — szukanie najbliższego wierzchołka bez wywołań getX/getY/getZ. */
const plaskie = (P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float64Array => {
  const t = new Float64Array(P.count * 3); for (let i = 0; i < P.count; i++) { t[i * 3] = P.getX(i); t[i * 3 + 1] = P.getY(i); t[i * 3 + 2] = P.getZ(i); } return t;
};
/** Najbliższy wierzchołek (pierwszy przy remisie); `dy` — tylko wierzchołki o wysokości bliższej niż dy (m). */
const naj = (T: Float64Array, x: number, y: number, z: number, dy = Infinity) => {
  let bi = -1, bd = 1e9;
  for (let q = 0, i = 0; q < T.length; q += 3, i++) { const ry = T[q + 1] - y; if (!(Math.abs(ry) < dy)) continue; const rx = T[q] - x, rz = T[q + 2] - z, d = rx * rx + ry * ry + rz * rz; if (d < bd) { bd = d; bi = i; } }
  return bi;
};
const wygladz = (a: number[], n: number, it: number) => { for (let k = 0; k < it; k++) { const c = a.slice(); for (let i = 0; i < a.length; i++) { let s = 0; for (let j = -n; j <= n; j++) s += c[(i + j + a.length) % a.length]; a[i] = s / (2 * n + 1); } } };


/** 2.1.20 (sesja 5): gładka funkcja kąta (pełny szereg cos/sin do rzędu h) — wygładzanie delt morfów wzdłuż pierścienia. */
const TABLICE = new Map<string, { c: Float64Array; s: Float64Array }>(); // cos/sin rzędów 0…h dla N kierunków — liczone raz
const fourier = (a: number[], h: number): void => {
  const N = a.length, kl = `${N}_${h}`; let T = TABLICE.get(kl);
  if (!T) { T = { c: new Float64Array((h + 1) * N), s: new Float64Array((h + 1) * N) }; for (let m = 0; m <= h; m++) for (let k = 0; k < N; k++) { const t = (2 * Math.PI * m * k) / N; T.c[m * N + k] = Math.cos(t); T.s[m * N + k] = Math.sin(t); } TABLICE.set(kl, T); }
  const C = T.c, S = T.s, c: number[] = [], sn: number[] = [];
  for (let m = 0; m <= h; m++) { let p = 0, q = 0; for (let k = 0; k < N; k++) { p += a[k] * C[m * N + k]; q += a[k] * S[m * N + k]; } c[m] = (p * (m ? 2 : 1)) / N; sn[m] = (q * 2) / N; }
  for (let k = 0; k < N; k++) { let v = 0; for (let m = 0; m <= h; m++) v += c[m] * C[m * N + k] + (m ? sn[m] * S[m * N + k] : 0); a[k] = v; }
};
/** Skóra z kształtem, który ma KAŻDA osoba 4K (morf „korekta4k” = 1, jest tylko w siatce skóry) — bez niego kołnierz był liczony z innej szyi niż widoczna. */
const skoraStala = (skora: THREE.SkinnedMesh): THREE.BufferAttribute | THREE.InterleavedBufferAttribute => {
  const P = skora.geometry.getAttribute("position"), i = skora.morphTargetDictionary?.korekta4k, M = i == null ? undefined : skora.geometry.morphAttributes.position?.[i]; if (!M) return P;
  const d = new Float32Array(P.count * 3), rel = skora.geometry.morphTargetsRelative; for (let v = 0; v < P.count; v++) for (let c = 0; c < 3; c++) d[v * 3 + c] = M.getComponent(v, c) + (rel ? P.getComponent(v, c) : 0);
  return new THREE.BufferAttribute(d, 3);
};
/** Geometria kołnierza (poza spoczynkowa, układ modelu) — null, gdy siatki nie pozwalają (brak skóry szyi / dekoltu). */
export function geometriaKolnierzaSzyi(kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh): THREE.BufferGeometry | null {
  const zap = pamiec.get(kosz.geometry); if (zap !== undefined) return zap?.geo ?? null;
  const KP = kosz.geometry.getAttribute("position"), SP = skoraStala(skora);
  const NA = KOLNIERZ_SZYI.kierunki;
  // środek szyi: średnia skóry w pasie 1,60–1,63 m (blisko osi)
  let cx = 0, cz = 0, n = 0;
  for (let i = 0; i < SP.count; i++) { const y = SP.getY(i); if (y > 1.6 && y < 1.63 && Math.abs(SP.getX(i)) < 0.08 && Math.abs(SP.getZ(i) - 0.02) < 0.09) { cx += SP.getX(i); cz += SP.getZ(i); n++; } }
  if (n < 12) { pamiec.set(kosz.geometry, null); return null; }
  cx /= n; cz /= n;
  const kat = (x: number, z: number) => { const a = Math.atan2(x - cx, z - cz); return (((Math.round(((a + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA); };
  // brzeg dekoltu = krawędzie brzegowe siatki koszulki (wierzchołki scalone po położeniu — szwy UV to nie brzeg) najbliżej szyi
  const klucz = (i: number) => `${Math.round(KP.getX(i) * 2000)},${Math.round(KP.getY(i) * 2000)},${Math.round(KP.getZ(i) * 2000)}`;
  const scal = new Map<string, number>(), id = new Int32Array(KP.count); for (let i = 0; i < KP.count; i++) { const kl = klucz(i); let v = scal.get(kl); if (v === undefined) { v = i; scal.set(kl, i); } id[i] = v; }
  const IX = kosz.geometry.getIndex(), kraw = new Map<string, number>();
  const tri = IX ? IX.count / 3 : KP.count / 3, wi = (t: number) => (IX ? IX.getX(t) : t);
  for (let t = 0; t < tri; t++) for (let e = 0; e < 3; e++) { const a = id[wi(t * 3 + e)], b = id[wi(t * 3 + ((e + 1) % 3))]; const kl = a < b ? `${a}_${b}` : `${b}_${a}`; kraw.set(kl, (kraw.get(kl) ?? 0) + 1); }
  const brzeg = new Set<number>(); for (const [kl, c] of kraw) if (c === 1) for (const v of kl.split("_")) brzeg.add(+v);
  const yB = new Array<number>(NA).fill(-1), rB = new Array<number>(NA).fill(0);
  for (const i of brzeg) { const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), r = Math.hypot(x - cx, z - cz); if (y < 1.5 || r > 0.15) continue; const k = kat(x, z); if (rB[k] === 0 || r < rB[k]) { yB[k] = y; rB[k] = r; } }
  const pelne = (a: number[], brak: (v: number) => boolean) => { for (let k = 0; k < NA; k++) if (brak(a[k])) { let j = 1; while (j < NA && brak(a[(k + j) % NA]) && brak(a[(k - j + NA) % NA])) j++; const p = a[(k + j) % NA], q = a[(k - j + NA) % NA]; a[k] = brak(p) ? q : brak(q) ? p : (p + q) / 2; } };
  if (yB.filter((v) => v > 0).length < NA / 5) { pamiec.set(kosz.geometry, null); return null; } // ~40 z 96 kierunków ma wierzchołek brzegu — reszta z interpolacji
  pelne(yB, (v) => v < 0); pelne(rB, (v) => v <= 0); wygladz(yB, 2, 3); wygladz(rB, 2, 3);
  // 2.1.18 (zgłoszenie gracza: „zacięcie” przy kołnierzu): kołnierz ma przykryć KAŻDY wierzchołek brzegu dekoltu — zewnętrzny
  // promień i wysokość brzegu z sąsiednich kierunków (±2), nie tylko wierzchołek najbliższy szyi
  const rBz = new Array<number>(NA).fill(0), yBz = new Array<number>(NA).fill(-1), yBmin = new Array<number>(NA).fill(9);
  for (const i of brzeg) { const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), r = Math.hypot(x - cx, z - cz); if (y < 1.5 || r > 0.15) continue; const k0 = kat(x, z);
    for (let j = -2; j <= 2; j++) { const k = (k0 + j + NA) % NA; if (r > rBz[k]) rBz[k] = r; if (y > yBz[k]) yBz[k] = y; if (j === 0 && y < yBmin[k]) yBmin[k] = y; } }
  const yBw = yB.slice(); // 2.1.18 (koordynator: „zmięty płat na barku”): wysokość WŁASNEGO brzegu kierunku — dolne rzędy wypełnienia od niej, nie od sąsiadów (na zboczu dekoltu ±2 kierunki = ściana ~1 cm nad koszulką)
  for (let k = 0; k < NA; k++) { if (rBz[k] > rB[k]) rB[k] = rBz[k]; if (yBz[k] > yB[k]) yB[k] = yBz[k]; }
  // 2.1.18 (ciało 4K: skóra pod ściągaczem z przodu): dolny rząd wypełnienia poniżej NAJNIŻSZEGO brzegu dekoltu w kierunku (±1)
  pelne(yBmin, (v) => v > 8); { const kp = yBmin.slice(); for (let k = 0; k < NA; k++) { let m = 9; for (let d = -1; d <= 1; d++) m = Math.min(m, kp[(k + d + NA) % NA]); yBmin[k] = m; } }
  // 2.1.18 (gracz: „kołnierzyk idealnie prosty i wycięty”): dekolt wyprostowany (koszulkaHD.wyprostujDekolt) — brzeg z GŁADKIEJ krzywej,
  // nie z wierzchołków brzegu (93 wierzchołki na 144 kierunki + uzupełnianie najbliższym = schodki „blankami” pod prążkiem)
  const kd = (kosz.geometry.userData.dekolt2118 as { krzywa?: KrzywaDekoltu } | undefined)?.krzywa;
  { if (kd) for (let k = 0; k < NA; k++) { const { s: sd, y } = dekoltWKierunku(kd, cx, cz, (k / NA) * 2 * Math.PI - Math.PI); yB[k] = yBw[k] = yBmin[k] = y; rB[k] = sd; }
  }
  // szyja: promień skóry na wysokości górnej krawędzi (mediana w kierunku)
  const yT = yB.map((v) => v + KOLNIERZ_SZYI.wysokosc), rN: number[][] = Array.from({ length: NA }, () => []);
  for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i), r = Math.hypot(x - cx, z - cz); if (r > 0.1) continue; const k = kat(x, z); if (Math.abs(y - yT[k]) < 0.01) rN[k].push(r); }
  const rS = rN.map((a) => { if (!a.length) return -1; a.sort((p, q) => p - q); return a[Math.min(a.length - 1, Math.floor(a.length * 0.9))]; }); // zewnętrzne wierzchołki szyi — górny brzeg nie przecina grubej siatki skóry (ząbki)
  if (rS.filter((v) => v > 0).length < NA / 5) { pamiec.set(kosz.geometry, null); return null; } // promień szyi z ~1/3 kierunków, reszta z interpolacji
  pelne(rS, (v) => v <= 0); wygladz(rS, 3, 6); // mocniej: górny brzeg równy (bez „ząbków” przy obojczykach)
  const { luz, grubosc } = KOLNIERZ_SZYI;
  // powierzchnie pod kołnierzem: koszulka tuż pod brzegiem (największy promień — pierś/barki) i skóra między brzegiem a szyją
  // (najwyższy punkt w połowie drogi — bark/kark wypukły ponad prostą stożka)
  const rKosz = new Array<number>(NA).fill(-1), ySk = new Array<number>(NA).fill(-1);
  for (let i = 0; i < KP.count; i++) { const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), rr = Math.hypot(x - cx, z - cz); if (rr > 0.16) continue; const k = kat(x, z); if (y > yB[k] - 0.009 && y < yB[k] - 0.003 && rr > rKosz[k]) rKosz[k] = rr; } // 2.1.18: tylko pas pod szwem (dawniej 2 cm — na barkach spódnica ściągacza szeroka na kilka cm, biały klin na pasach)
  for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i), rr = Math.hypot(x - cx, z - cz); const k = kat(x, z); const rm = (Math.max(rB[k], rS[k]) + rS[k]) / 2; if (Math.abs(rr - rm) < 0.012 && y > ySk[k] && y < yT[k] + 0.03) ySk[k] = y; }
  // 2.1.18: koszulka przy NAJNIŻSZYM brzegu dekoltu (przód: dekolt opada na mostek) — dolny rząd wypełnienia leży na niej, nie w skórze
  const rKoszL = new Array<number>(NA).fill(-1);
  for (let i = 0; i < KP.count; i++) { const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), rr = Math.hypot(x - cx, z - cz); if (rr > 0.16) continue; const k0 = kat(x, z);
    for (let d = -1; d <= 1; d++) { const k = (k0 + d + NA) % NA; if (y > yBmin[k] - 0.007 && y < yBmin[k] + 0.001 && rr > rKoszL[k]) rKoszL[k] = rr; } }
  pelne(rKoszL, (v) => v <= 0);
  pelne(rKosz, (v) => v <= 0); pelne(ySk, (v) => v < 0); wygladz(rKosz, 3, 4); wygladz(ySk, 3, 4);
  if (kd) for (let k = 0; k < NA; k++) { rKosz[k] = rB[k]; rKoszL[k] = rB[k]; } // promień koszulki przy brzegu = krzywa dekoltu (bez szumu wierzchołków)
  // 2.1.18 („ząbki” na górnym brzegu z boku): skóra to gruba siatka — trójkąt od wierzchołka szyi (nad kołnierzem) do wierzchołka
  // barku (pod kołnierzem) przecina zewnętrzną ścianę ściągacza, choć same wierzchołki leżą pod nią. Mapa wysokości skóry
  // próbkowana PO POWIERZCHNI trójkątów (siatka barycentryczna 8×8) w kierunkach × promieniach co 2 mm.
  const RB = 0.002, NRB = 90, hSk = new Float32Array(NA * NRB).fill(-1);
  { const IXs = skora.geometry.getIndex(), nt = IXs ? IXs.count / 3 : SP.count / 3, vi = (t: number) => (IXs ? IXs.getX(t) : t), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < nt; t++) { a.fromBufferAttribute(SP, vi(t * 3)); b.fromBufferAttribute(SP, vi(t * 3 + 1)); c.fromBufferAttribute(SP, vi(t * 3 + 2));
      if (Math.max(a.y, b.y, c.y) < 1.5 || Math.min(a.y, b.y, c.y) > 1.72) continue; if (Math.min(Math.hypot(a.x - cx, a.z - cz), Math.hypot(b.x - cx, b.z - cz), Math.hypot(c.x - cx, c.z - cz)) > 0.17) continue;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) { const u = i / 8, v = j / 8, w = 1 - u - v, x = a.x * u + b.x * v + c.x * w, y = a.y * u + b.y * v + c.y * w, z = a.z * u + b.z * v + c.z * w;
        const rr = Math.hypot(x - cx, z - cz), ri = Math.floor(rr / RB); if (ri >= NRB) continue; const id = kat(x, z) * NRB + ri; if (y > hSk[id]) hSk[id] = y; } } }
  // 2.1.18 (koordynator: „zmięty płat na barku”): siatka skóry jest fasetowana (duże trójkąty barku) — wypełnienie po surowej mapie
  // dostawało fasety i garby. Mapa wygładzona (6 przejść ±2 kierunki po obwodzie, bez rozmywania po promieniu), a pod nią zapas nad surową skórą (≥ 1,2 mm).
  const hSkSur = Float32Array.from(hSk);
  for (let it = 0; it < 6; it++) { const kp = Float32Array.from(hSk);
    for (let k = 0; k < NA; k++) for (let ri = 0; ri < NRB; ri++) { if (kp[k * NRB + ri] < 0) continue; let s2 = 0, n2 = 0;
      for (let dk = -2; dk <= 2; dk++) { const v = kp[((k + dk + NA) % NA) * NRB + ri]; if (v >= 0) { s2 += v; n2++; } } // 2.1.18: tylko wzdłuż obwodu — wygładzanie po promieniu rozmazywało wysoką szyję na bark (płat 1,5 cm)
      hSk[k * NRB + ri] = Math.max(s2 / n2, hSkSur[k * NRB + ri] - 0.0013); } }
  /** najwyższa skóra w kierunku k (±1) na promieniu r (±2 mm), ale tylko poniżej `ymax` (szyja nad kołnierzem się nie liczy) */
  // 2.1.18 (koordynator: „płat na barku”, ciało 4K): mapa wysokości KOSZULKI po trójkątach — zewnętrzne rzędy wypełnienia leżą na
  // materiale (+1,8 mm), a ściągacz wstaje dopiero przy szyi; dawniej stożek od brzegu dekoltu do szyi wisiał do 1,8 cm nad barkiem
  const hKo = new Float32Array(NA * NRB).fill(-1);
  { const IXk = kosz.geometry.getIndex(), nt = IXk ? IXk.count / 3 : KP.count / 3, vi = (t: number) => (IXk ? IXk.getX(t) : t), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < nt; t++) { a.fromBufferAttribute(KP, vi(t * 3)); b.fromBufferAttribute(KP, vi(t * 3 + 1)); c.fromBufferAttribute(KP, vi(t * 3 + 2));
      if (Math.max(a.y, b.y, c.y) < 1.5 || Math.min(Math.hypot(a.x - cx, a.z - cz), Math.hypot(b.x - cx, b.z - cz), Math.hypot(c.x - cx, c.z - cz)) > 0.17) continue;
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, w = 1 - u - v, x = a.x * u + b.x * v + c.x * w, y = a.y * u + b.y * v + c.y * w, z = a.z * u + b.z * v + c.z * w;
        const ri = Math.floor(Math.hypot(x - cx, z - cz) / RB); if (ri >= NRB) continue; const id = kat(x, z) * NRB + ri; if (y > hKo[id]) hKo[id] = y; } } }
  const wysKosz = (k: number, r: number) => { let h = -1; const ri = Math.floor(r / RB); for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) { const rr = ri + dr; if (rr < 0 || rr >= NRB) continue; const v = hKo[((k + dk + NA) % NA) * NRB + rr]; if (v > h) h = v; } return h; };
  const wysSkory = (k: number, r: number, ymax: number) => { let h = -1; const ri = Math.floor(r / RB); for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) { const kk = (k + dk + NA) % NA, rr = ri + dr; if (rr < 0 || rr >= NRB) continue; const v = hSk[kk * NRB + rr]; if (v > h && v < ymax) h = v; } return h; };
  const wysSkoryS = (k: number, r: number, ymax: number) => { let h = -1; const ri = Math.floor(r / RB); for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) { const kk = (k + dk + NA) % NA, rr = ri + dr; if (rr < 0 || rr >= NRB) continue; const v = hSkSur[kk * NRB + rr]; if (v > h && v < ymax) h = v; } return h; };
  // przekrój (r, y) ściągacza: brzeg na koszulce → zewnętrzna ściana → zawinięty brzeg → wewnętrzna ściana (przy skórze)
  const przekroj = (k: number): [number, number, number][] => {
    const rb = Math.max(rB[k], rS[k] + luz), yb = yB[k], rn = rS[k] + luz, yt = yT[k], rk = Math.max(rb, rKosz[k]);
    const rm = (rb + rn) / 2, ym = Math.min(Math.max((yb + yt) / 2, ySk[k] + 0.003), yt - 0.004); // środek nad wypukłością barku/karku
    const yg = Math.max(yt, ym + 0.004);
    void rm; const zew: [number, number, number][] = [];
    for (let i = 0; i < ZEWN; i++) { const t = i / (ZEWN - 1), r = rb + 0.0028 + (rn + grubosc - rb - 0.0028) * t, yb0 = Math.min(yb, yBw[k] + 0.002), y0 = (yb0 + 0.0015) + (yg - 0.003 - yb0 - 0.0015) * t;
      const h = kd ? wysSkoryS(k, r, yg + 0.002) : wysSkory(k, r, yg + 0.002), hk = wysKosz(k, r), pow = Math.max(hk + 0.0026, h + 0.0025), ws = Math.max(0, Math.min(1, (t - 0.55) / 0.45)); // ws: 0 = na materiale, 1 = ściągacz przy szyi
      const yz = ws <= 0 ? pow : Math.max(pow, pow + (yg - 0.003 - pow) * (ws * ws * (3 - 2 * ws)));
      if (kd) { const yl = y0 + (yg - 0.003 - y0) * t; // skóra z SUROWEJ mapy (wygładzona po obwodzie ±15° zawyżała bark przy krzywej dekoltu → półka i fałda)
        zew.push([r, Math.min(yg + 0.0008, Math.max(yl, h + 0.0025)), 0.1 + 0.72 * t]); continue; } // 2.1.18: dekolt pod szyją — prosty stożek ściągacza od szwu do szyi (bez mapy wysokości koszulki: zero schodków między rzędami)
      zew.push([r, Math.min(yg + 0.0008, Math.max(t === 0 ? y0 : yz, t === 1 ? h + 0.0015 : -1, pow)), 0.1 + 0.72 * t]); }
    if (kd) { // 2.1.18: ściana ściągacza = GÓRNA OTOCZKA wypukła punktów (r, y) — skóra barku pod stożkiem podnosi ścianę gładko, bez wklęsłej fałdy/zagięcia
      const H: number[] = []; const cr = (o: number, a: number, b: number) => (zew[a][0] - zew[o][0]) * (zew[b][1] - zew[o][1]) - (zew[a][1] - zew[o][1]) * (zew[b][0] - zew[o][0]);
      for (let i = 0; i < zew.length; i++) { while (H.length >= 2 && cr(H[H.length - 2], H[H.length - 1], i) <= 0) H.pop(); H.push(i); }
      for (let h2 = 0; h2 < H.length - 1; h2++) { const a = zew[H[h2]], b = zew[H[h2 + 1]]; for (let i = H[h2] + 1; i < H[h2 + 1]; i++) { const u = (zew[i][0] - a[0]) / (b[0] - a[0] || 1); zew[i][1] = Math.max(zew[i][1], a[1] + (b[1] - a[1]) * u); } }
      const yMin = zew.map((q) => q[1]); for (let it = 0; it < 4; it++) { const yp = zew.map((q) => q[1]); for (let i = 1; i < zew.length - 1; i++) zew[i][1] = Math.max(yMin[i] - 0.0006, (yp[i - 1] + 2 * yp[i] + yp[i + 1]) / 4); } } // łagodny łuk otoczki (bez krawędzi-fałdy wzdłuż obwodu)
    const yd0 = Math.min(yb - 0.004, yBmin[k] - 0.003), rd0 = yd0 < yb - 0.0045 ? Math.min(rb + 0.006, Math.max(Math.min(rk + 0.0022, rb + 0.0045), rKoszL[k] + 0.0016)) : Math.min(rk + 0.0022, rb + 0.0045);
    const pr0: [number, number, number][] = [[rd0, yd0, 0], ...zew, [rn + grubosc * 0.55, Math.max(yg, zew[ZEWN - 1][1] + 0.002) + 0.0012, 0.92], [rn, yg - 0.002, 1], [rn - 0.0005, yb + 0.002, 1]];
    if (kd) { const y0s = pr0.map((q) => q[1]); for (let it = 0; it < 3; it++) { const kp = pr0.map((q) => [q[0], q[1]]); for (let i = 1; i <= 2; i++) { pr0[i][0] = (kp[i - 1][0] + 2 * kp[i][0] + kp[i + 1][0]) / 4; pr0[i][1] = Math.max(y0s[i] - 0.0008, (kp[i - 1][1] + 2 * kp[i][1] + kp[i + 1][1]) / 4); } } } // szew → ściana bez załamania (linia-fałda nad szwem)
    return pr0;
  };
  // profile wygładzone wokół szyi (wysokości): maksimum w oknie ±4 kierunków, potem średnia — górny brzeg równy (bez „piły”),
  // a nigdzie nie niżej niż wymaga skóra pod spodem
  const PROF = Array.from({ length: NA }, (_, k) => przekroj(k));
  // 2.1.18 (koordynator: „zmięty płat na barku”): wypełnienie od szwu na koszulce do ściągacza = gładka kopuła —
  // wysokości rzędów 1…ZEWN (rząd 0 = szew na koszulce, stały) zastąpione górną otoczką wypukłą punktów (r, y): nigdy niżej niż skóra/koszulka, bez fałd między rzędami
  for (const pr of [] as typeof PROF) { const n2 = ZEWN + 1, pk = pr.slice(1, n2).map((p, i) => [p[0], p[1], i + 1] as const).sort((a2, b2) => a2[0] - b2[0]), H: (typeof pk)[number][] = [];
    for (const q of pk) { while (H.length >= 2) { const [o, a2] = [H[H.length - 2], H[H.length - 1]]; if ((a2[0] - o[0]) * (q[1] - o[1]) - (a2[1] - o[1]) * (q[0] - o[0]) >= 0) H.pop(); else break; } H.push(q); }
    for (let i = 1; i < n2; i++) { const r = pr[i][0]; let y = pr[i][1]; for (let h = 0; h + 1 < H.length; h++) if (r >= H[h][0] && r <= H[h + 1][0]) { const t = (r - H[h][0]) / Math.max(1e-9, H[h + 1][0] - H[h][0]); y = Math.max(y, H[h][1] + (H[h + 1][1] - H[h][1]) * t); } pr[i][1] = y; } }
  // 2.1.18 (koordynator: „poszarpana granica pasów przy kołnierzu”): dolny brzeg ściągacza (szew na koszulce) równy wokół szyi —
  // wysokość i promień rzędów 0–1 wygładzone (średnia ±6 kierunków × 3), promień nigdy pod koszulką (max z pomiarem)
  for (const j of kd ? [] : [0, 1]) for (const c of [0, 1]) { const v0 = PROF.map((p) => p[j][c]); let v = v0.slice(); for (let it = 0; it < 3; it++) { const kp = v.slice(); v = v.map((_, k) => { let s2 = 0; for (let d = -6; d <= 6; d++) s2 += kp[(k + d + NA) % NA]; return s2 / 13; }); }
    for (let k = 0; k < NA; k++) PROF[k][j][c] = c === 0 ? Math.max(v[k], v0[k]) : j === 0 ? Math.min(v[k], v0[k]) : v[k]; } // 2.1.18: szew nigdy nad najniższym brzegiem dekoltu
  for (let j = 1; j < (kd ? 0 : ZEWN + 4); j++) { const okn = j < ZEWN / 2 ? 0 : j < ZEWN ? 2 : 4; // przy krzywej dekoltu (kd) ściana ściągacza bez maksimum z sąsiadów po rzędach (rzędy podnoszone różnie = fałda wzdłuż obwodu); dolne rzędy bez maksimum z sąsiadów (płat na zboczu dekoltu), górny brzeg ±4 (równy)
    const y0 = PROF.map((p) => p[j][1]), yd = y0.map((_, k) => { let m = -9; for (let d = -okn; d <= okn; d++) m = Math.max(m, y0[(k + d + NA) % NA]); return m; });
    wygladz(yd, 4, 3); for (let k = 0; k < NA; k++) PROF[k][j][1] = Math.max(yd[k], y0[k]); }
  // 2.1.18 (gracz: „kołnierzyk idealnie prosty, bez schodków i falbanki”): każdy rząd profilu wokół szyi = GŁADKA obwiednia
  // (wysokość i promień nie niżej / nie bliżej niż pomiar — tkanina nad koszulką i skórą; szew rzędu 0 nie wyżej niż pomiar):
  // wygładzenie ±6 kierunków, potem lokalny niedobór dodany jako gładka „poduszka” — zero zębów między sąsiednimi kierunkami
  const obw = (v0: number[], gora: boolean) => { const zn = gora ? 1 : -1, s0 = v0.map((v) => v * zn), s1 = s0.slice(); wygladz(s1, 6, 3);
    for (let it = 0; it < 3; it++) { const df = s1.map((v, k) => Math.max(0, s0[k] - v)), dm = df.map((_, k) => { let m = 0; for (let d = -5; d <= 5; d++) m = Math.max(m, df[(k + d + NA) % NA]); return m; }); wygladz(dm, 4, 2);
      for (let k = 0; k < NA; k++) s1[k] += dm[k] * 1.15; }
    for (let k = 0; k < NA; k++) s1[k] = Math.max(s1[k], s0[k]); return s1.map((v) => v * zn); };
  if (kd) for (let j = 0; j < ZEWN + 4; j++) for (const c of [0, 1]) { const v0 = PROF.map((p) => p[j][c]), gora = j >= ZEWN - 1 && c === 1, v = gora ? obw(v0, true) : v0.slice(); if (!gora) wygladz(v, 2, 2); for (let k = 0; k < NA; k++) PROF[k][j][c] = gora ? Math.min(v[k], v0[k] + 0.004) : c === 1 ? Math.max(v[k], v0[k] - 0.0006) : v[k]; } // górny wałek: gładka GÓRNA obwiednia wysokości (garby wyrównane w górę ≤ 4 mm, nigdy w skórę) — równy łuk także z tyłu przy barku // krzywa dekoltu: profile już gładkie — tylko lekkie wygładzenie po obwodzie, wszystkie rzędy jednakowo (bez fałdy między rzędami)
  else for (let j = 0; j <= ZEWN; j++) for (const c of [0, 1]) { const v0 = PROF.map((p) => p[j][c]), v = obw(v0, !(j === 0 && c === 1)); for (let k = 0; k < NA; k++) PROF[k][j][c] = v0[k] + Math.max(-0.003, Math.min(0.003, v[k] - v0[k])); }
  // 2.1.20 (sesja 5, ciało 4K bez wyprostowanego dekoltu): zawinięty górny brzeg i ściana przy szyi (rzędy > ZEWN) też jako gładka
  // obwiednia wysokości — siatka szyi 4K dawała „piłę” 0,7 mm na górnym brzegu (strażnik ząbków < 0,6 mm)
  if (!kd) for (let j = ZEWN + 1; j < ZEWN + 4; j++) { const v0 = PROF.map((p) => p[j][1]), v = obw(v0, true); for (let k = 0; k < NA; k++) PROF[k][j][1] = v0[k] + Math.min(0.003, v[k] - v0[k]); }
  // grafika 4K: na ciele 4K cały pierścień z łagodnej krzywej (do 5 harmonicznych wokół szyi) — równy dolny brzeg z przodu, bez fal i załamań; najwyżej 2,4 mm nad pomiarem
  if (!kd) for (let j = 0; j < ZEWN + 4; j++) for (const c of [0, 1]) { const v0 = PROF.map((p) => p[j][c]), f = v0.slice(); fourier(f, j === 0 ? 6 : 5); let d = 0; for (let k = 0; k < NA; k++) d = Math.max(d, v0[k] - f[k]); d = j === 0 && c === 1 ? 0 : Math.min(d, 0.0024); for (let k = 0; k < NA; k++) PROF[k][j][c] = j === 0 && c === 1 ? Math.min(v0[k], f[k]) : f[k] + d; }
  if (!kd) for (let j = 1; j < 5; j++) for (let k = 0; k < NA; k++) { PROF[k][j][0] += 0.0021 * (1 - j / 5); PROF[k][j][1] += 0.0012 * (1 - j / 5); } // dolna część nad tkaniną także u masywnych (koszulka z morfem budowy przebijała ściągacz z przodu)
  // 2.4.0 (kołnierz zawsze przy szyi): górny brzeg dosunięty do skóry — promień szyi zmierzony na WYSOKOŚCI brzegu (wcześniej z pasa ±1 cm, więc na stromym
  // boku szyi zostawała szpara do 1 cm, w której było widać skórę pod kołnierzem); dolne rzędy bez zmian, wyżej coraz mocniej
  { const JW = ZEWN + 2, rY = new Array<number>(NA).fill(-1), IXs = skora.geometry.getIndex(), nt = IXs ? IXs.count / 3 : SP.count / 3, vi = (t: number) => (IXs ? IXs.getX(t) : t), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < nt; t++) { a.fromBufferAttribute(SP, vi(t * 3)); b.fromBufferAttribute(SP, vi(t * 3 + 1)); c.fromBufferAttribute(SP, vi(t * 3 + 2)); if (Math.max(a.y, b.y, c.y) < 1.5 || Math.min(a.y, b.y, c.y) > 1.72 || Math.hypot(a.x - cx, a.z - cz) > 0.13) continue;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) { const u = i / 8, v = j / 8, w = 1 - u - v, x = a.x * u + b.x * v + c.x * w, y = a.y * u + b.y * v + c.y * w, z = a.z * u + b.z * v + c.z * w, k = kat(x, z), r = Math.hypot(x - cx, z - cz); if (Math.abs(y - PROF[k][ZEWN + 1][1]) < 0.0025 && r > rY[k]) rY[k] = r; } }
    pelne(rY, (v) => v < 0); const sur = rY.map((r, k) => Math.max(-0.014, Math.min(0, r + 0.0012 - PROF[k][JW][0]))), d = sur.slice(); wygladz(d, 4, 3);
    for (let k = 0; k < NA; k++) { const e = Math.max(d[k], sur[k] - 0.0006); for (let j = 1; j < ZEWN + 4; j++) { const q = Math.min(1, j / ZEWN); PROF[k][j][0] += e * q * q * (3 - 2 * q); } } }
  // 2.4.0: dolny brzeg ponad tkaniną także przy uniesionym barku (w sprincie i przy strzale koszulka przebijała go o 0,3–0,6 mm — ząbek na krawędzi)
  for (let k = 0; k < NA; k++) for (const [j, d] of [[1, 0.0011], [2, 0.0008], [3, 0.0004]]) { PROF[k][j][0] += d * 0.7; PROF[k][j][1] += d; }
  // 2.4.0 (szpic na karku w sylwetce): środek górnego brzegu sterczał 4,5 mm ponad zewnętrzną krawędź przy grubości 3,5 mm — ostry grzbiet. Teraz brzeg
  // zaokrąglony jak zszyty ściągacz: krawędź zewnętrzna wyżej, środek najwyżej 1,2 mm nad nią, strona przy szyi tuż pod nią
  for (let k = 0; k < NA; k++) { const p = PROF[k], J = ZEWN; p[J - 1][1] += 0.0009; p[J][1] += 0.0019; p[J + 1][0] = (p[J][0] + p[J + 2][0]) / 2; p[J + 1][1] = p[J][1] + 0.0012; p[J + 2][1] = p[J][1] - 0.0006; }
  const NR = ZEWN + 4, poz: number[] = [], uv: number[] = [], zeb: number[] = [], wew: number[] = [], rzx: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = []; const wagiR: Map<number, number>[] = [], zrodla: [number, number, number][] = []; // 2.1.20: źródła delt morfów (koszulka, skóra, waga koszulki)
  const kostKosz = kosz.skeleton.bones, kostSkora = skora.skeleton.bones;
  const KSI = kosz.geometry.getAttribute("skinIndex"), KSW = kosz.geometry.getAttribute("skinWeight"), SSI = skora.geometry.getAttribute("skinIndex"), SSW = skora.geometry.getAttribute("skinWeight");
  const TK = plaskie(KP), TS = plaskie(SP);
  for (let k = 0; k <= NA; k++) {
    const kk = k % NA, a = (kk / NA) * 2 * Math.PI - Math.PI, sx = Math.sin(a), sz = Math.cos(a), pr = PROF[kk];
    // 2.1.18 (ciało 4K: szyja przy barku stroma): prążek ściągacza od górnego brzegu do miejsca, gdzie wypełnienie siada na koszulce
    // (gdy ściana ≤ 2,4 cm) — pionowa ściana przy szyi nie dostaje nadruku pasów („biały płat”), na płaskim barku nadruk jak koszulka
    let jSz = 0; for (let j = 1; j <= ZEWN; j++) { const hk = wysKosz(kk, pr[j][0]); if (hk > 0 && pr[j][1] < hk + 0.004) jSz = j; }
    let zSz = 0; for (let q = jSz; q < ZEWN + 1; q++) zSz += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]);
    let zCal = 0; for (let q = 0; q < ZEWN + 1; q++) zCal += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]);
    // 2.1.18 (gracz: „kołnierzyk idealnie prosty i wycięty”): dekolt siatki wyprostowany pod szyję (koszulkaHD.wyprostujDekolt) — ściągacz
    // na CAŁEJ zewnętrznej ścianie aż do szwu na koszulce (rząd 0, gładka krzywa): dolny brzeg prążka = szew, bez pasa wypełnienia
    const skZeb = kd || zCal <= 0.03 ? Math.max(1, zCal / (KOLNIERZ_SZYI.wysokosc + 0.0002)) : zSz <= 0.024 ? Math.max(1, zSz / KOLNIERZ_SZYI.wysokosc) : 1; // szeroki dekolt (stara siatka, > 2,4 cm do szyi): prążek 1,4 cm, reszta w nadruku
    for (let j = 0; j < NR; j++) {
      const [r, y, v] = pr[j], x = cx + sx * r, z = cz + sz * r; poz.push(x, y, z); uv.push(k / NA, v); rzx.push(cx + sx * pr[0][0]); // 2.1.18: nadruk wypełnienia z punktu szwu na koszulce — pasy idą prosto w górę od szwu, bez poziomych „płatów” na stromej ścianie przy szyi
      // 2.1.18: ściągacz = górne KOLNIERZ_SZYI.wysokosc (1,4 cm) i strona przy szyi; niżej wypełnienie w nadruku koszulki (pasy do szwu)
      { let sl = 0; for (let q = j; q < ZEWN + 1; q++) sl += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]); zeb.push(j > ZEWN ? 0 : sl / skZeb); }
      { let dk = 0; for (let q = j; q < NR - 1; q++) dk += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]); wew.push(j > ZEWN + 1 ? dk : 0.012); } // 2.1.18 (koordynator: „ciemna linia przy szyi”): odległość wewnętrznej ściany do styku ze skórą (m) — miękkie AO ≤ 1 mm // odległość po powierzchni od górnego brzegu (m)
      // wagi: dół z koszulki (barki), góra ze skóry szyi — z najbliższego wierzchołka; indeksy kości skóry przepisane na szkielet koszulki
      // 2.1.18 (koordynator: „płat na barku” w pozie): wagi przechodzą płynnie od koszulki (szew, rzędy 0–1) do skóry szyi (górny brzeg) —
      // wypełnienie nie odrywa się od koszulki w ruchu, a wewnętrzna ściana ściągacza (rzędy > ZEWN) idzie tylko z szyją — wcześniej jej dolny rząd
      // miał wagi koszulki i w pozie bark wyciągał ją na zewnątrz („biały płat” na barku)
      const tK = j <= Math.max(1, jSz) ? 1 : j > ZEWN ? 0 : Math.max(0, 1 - (j - Math.max(1, jSz)) / (ZEWN + 1 - Math.max(1, jSz))) ** 1.5, mw = new Map<number, number>();
      const viK = tK > 0 ? naj(TK, x, y, z) : -1, viS = tK < 1 ? naj(TS, x, y, z, 0.02) : -1;
      if (tK > 0) { const vi = viK; for (let c = 0; c < 4; c++) { const b = vi >= 0 ? KSI.getComponent(vi, c) : 0, w = (vi >= 0 ? KSW.getComponent(vi, c) : c === 0 ? 1 : 0) * tK; if (w > 0) mw.set(b, (mw.get(b) ?? 0) + w); } }
      if (tK < 1) { const vi = viS; for (let c = 0; c < 4; c++) { const b = vi >= 0 ? Math.max(0, kostKosz.indexOf(kostSkora[SSI.getComponent(vi, c)])) : 0, w = (vi >= 0 ? SSW.getComponent(vi, c) : c === 0 ? 1 : 0) * (1 - tK); if (w > 0) mw.set(b, (mw.get(b) ?? 0) + w); } }
      zrodla.push([viK, viS, tK]);
      wagiR.push(mw);
    }
  }
  // wagi kości równo wokół szyi: brane z najbliższego wierzchołka skakały z kierunku na kierunek, a przy innych skalach kości (kobiety: obojczyk × 0,8) robiły z dolnego brzegu ząbki; brzeg dekoltu koszulki dostaje te same wagi, więc leży zawsze pod ściągaczem
  const cztery = (w: Map<number, number>, daj: (c: number, b: number, v: number) => void) => { const top = [...w].sort((p2, q2) => q2[1] - p2[1] || p2[0] - q2[0]).slice(0, 4), s2 = top.reduce((a, e2) => a + e2[1], 0) || 1; for (let c = 0; c < 4; c++) daj(c, top[c]?.[0] ?? 0, (top[c]?.[1] ?? 0) / s2); };
  for (let it = 0; it < 3; it++) { const st = wagiR.slice(); for (let k = 0; k < NA; k++) for (let j = 0; j < NR; j++) { const m = new Map<number, number>(); for (let e = -4; e <= 4; e++) for (const [b, v] of st[((k + e + NA) % NA) * NR + j]) m.set(b, (m.get(b) ?? 0) + v / 9); wagiR[k * NR + j] = m; } for (let j = 0; j < NR; j++) wagiR[NA * NR + j] = wagiR[j]; }
  for (const m of wagiR) cztery(m, (_c, b, v) => { si.push(b); sw.push(v); });
  if (KSI && KSW) { for (let i = 0; i < KP.count; i++) { const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), r = Math.hypot(x - cx, z - cz); if (y < 1.42 || r > 0.2) continue; const k = kat(x, z), d = Math.hypot(r - rB[k], y - yB[k]), bok = x / (r || 1), u = Math.max(0, Math.min(1, 1 - (d - 0.006) / (0.085 - 0.055 * bok * bok))), w = u * u * (3 - 2 * u); if (w < 0.02) continue; // szyja pochylona do przodu ciągnie tkaninę na 8 cm (na barkach 3) — inaczej pod kołnierzem robił się stopień
      const m = new Map<number, number>(); for (const [b, v] of wagiR[k * NR]) m.set(b, v * w); for (let c = 0; c < 4; c++) { const v = KSW.getComponent(i, c) * (1 - w), b = KSI.getComponent(i, c); if (v > 0) m.set(b, (m.get(b) ?? 0) + v); } cztery(m, (c, b, v) => { KSI.setComponent(i, c, b); KSW.setComponent(i, c, v); }); } (KSI as THREE.BufferAttribute).needsUpdate = (KSW as THREE.BufferAttribute).needsUpdate = true; }
  for (let k = 0; k < NA; k++) for (let j = 0; j < NR - 1; j++) { const a = k * NR + j, b = (k + 1) * NR + j; ind.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aKzX", new THREE.Float32BufferAttribute(rzx, 1)); g.setAttribute("aZebro", new THREE.Float32BufferAttribute(zeb, 1)); g.setAttribute("aKzW", new THREE.Float32BufferAttribute(wew, 1));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(ind); g.computeVertexNormals(); g.computeBoundingSphere();
  // 2.1.20 (sesja 5): morfy budowy, wieku i szyi z tych samych wierzchołków co wagi — kołnierz idzie za koszulką i szyją osoby
  // (tusza, starszy wiek, mięśnie: inaczej pierścień zostaje w kształcie spoczynkowym i pod nim prześwituje skóra); delty
  // koszulki i szyi mieszane wagą koszulki, każdy rząd i składowa wygładzone wzdłuż pierścienia (Fourier, h ≤ 6 — bez „trapezu”)
  { const nazwy: string[] = [], morfy: THREE.BufferAttribute[] = [];
    const dK = kosz.morphTargetDictionary ?? {}, dS = skora.morphTargetDictionary ?? {}, mK = kosz.geometry.morphAttributes.position ?? [], mS = skora.geometry.morphAttributes.position ?? [];
    for (const [nm, ik] of Object.entries(dK)) {
      if (nm.startsWith("e_") || dS[nm] == null || !mK[ik] || !mS[dS[nm]]) continue;
      const aK = mK[ik], aS = mS[dS[nm]], d = new Float32Array(zrodla.length * 3); let maks = 0;
      zrodla.forEach(([viK, viS, tK], i) => { for (let c = 0; c < 3; c++) { const v = (viK >= 0 ? aK.getComponent(viK, c) : 0) * tK + (viS >= 0 ? aS.getComponent(viS, c) : 0) * (1 - tK); d[i * 3 + c] = v; maks = Math.max(maks, Math.abs(v)); } });
      for (let j = 0; j < NR; j++) for (let c = 0; c < 3; c++) { const a = Array.from({ length: NA }, (_, k) => d[(k * NR + j) * 3 + c]); fourier(a, nm === "kobieta" ? 4 : 6); for (let k = 0; k <= NA; k++) d[(k * NR + j) * 3 + c] = a[k % NA]; }
      if (maks > 1e-5) { nazwy.push(nm); morfy.push(new THREE.Float32BufferAttribute(d, 3)); }
    }
    if (morfy.length) { g.morphAttributes.position = morfy; g.morphTargetsRelative = kosz.geometry.morphTargetsRelative; g.userData.morfy = nazwy; } }
  pamiec.set(kosz.geometry, { geo: g, cx, cz, prof: PROF, brzeg: [...brzeg] });
  return g;
}
/** geometriaKolnierzaSzyi w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function geometriaKolnierzaSzyiKroki(kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh): Promise<THREE.BufferGeometry | null> {
  const zap = pamiec.get(kosz.geometry); if (pora()) await oddechKroku(); if (zap !== undefined) return zap?.geo ?? null;
  if (pora()) await oddechKroku(); const KP = kosz.geometry.getAttribute("position"), SP = skora.geometry.getAttribute("position");
  if (pora()) await oddechKroku(); const NA = KOLNIERZ_SZYI.kierunki;
  // środek szyi: średnia skóry w pasie 1,60–1,63 m (blisko osi)
  if (pora()) await oddechKroku(); let cx = 0, cz = 0, n = 0;
  if (pora()) await oddechKroku(); for (let i = 0; i < SP.count; i++) { if (poraP(kL2_)) await oddechKroku();  const y = SP.getY(i); if (poraP(kL1_)) await oddechKroku(); if (y > 1.6 && y < 1.63 && Math.abs(SP.getX(i)) < 0.08 && Math.abs(SP.getZ(i) - 0.02) < 0.09) { cx += SP.getX(i); if (poraP(kL0_)) await oddechKroku(); cz += SP.getZ(i); n++; } }
  if (pora()) await oddechKroku(); if (n < 12) { if (pora()) await oddechKroku(); pamiec.set(kosz.geometry, null); if (pora()) await oddechKroku(); return null; }
  if (pora()) await oddechKroku(); cx /= n; if (pora()) await oddechKroku(); cz /= n;
  if (pora()) await oddechKroku(); const kat = (x: number, z: number) => { const a = Math.atan2(x - cx, z - cz); return (((Math.round(((a + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA); };
  // brzeg dekoltu = krawędzie brzegowe siatki koszulki (wierzchołki scalone po położeniu — szwy UV to nie brzeg) najbliżej szyi
  if (pora()) await oddechKroku(); const klucz = (i: number) => `${Math.round(KP.getX(i) * 2000)},${Math.round(KP.getY(i) * 2000)},${Math.round(KP.getZ(i) * 2000)}`;
  if (pora()) await oddechKroku(); const scal = new Map<string, number>(), id = new Int32Array(KP.count); if (pora()) await oddechKroku(); for (let i = 0; i < KP.count; i++) { if (poraP(kL6_)) await oddechKroku();  const kl = klucz(i); if (poraP(kL3_)) await oddechKroku(); let v = scal.get(kl); if (poraP(kL5_)) await oddechKroku(); if (v === undefined) { v = i; if (poraP(kL4_)) await oddechKroku(); scal.set(kl, i); } id[i] = v; }
  if (pora()) await oddechKroku(); const IX = kosz.geometry.getIndex(), kraw = new Map<string, number>();
  if (pora()) await oddechKroku(); const tri = IX ? IX.count / 3 : KP.count / 3, wi = (t: number) => (IX ? IX.getX(t) : t);
  if (pora()) await oddechKroku(); for (let t = 0; t < tri; t++) { if (poraP(kL8_)) await oddechKroku(); for (let e = 0; e < 3; e++) { const a = id[wi(t * 3 + e)], b = id[wi(t * 3 + ((e + 1) % 3))]; const kl = a < b ? `${a}_${b}` : `${b}_${a}`; if (poraP(kL7_)) await oddechKroku(); kraw.set(kl, (kraw.get(kl) ?? 0) + 1); } }
  if (pora()) await oddechKroku(); const brzeg = new Set<number>(); if (pora()) await oddechKroku(); for (const [kl, c] of kraw) { if (poraP(kL9_)) await oddechKroku(); if (c === 1) for (const v of kl.split("_")) brzeg.add(+v); }
  if (pora()) await oddechKroku(); const yB = new Array<number>(NA).fill(-1), rB = new Array<number>(NA).fill(0);
  if (pora()) await oddechKroku(); for (const i of brzeg) { if (poraP(kL11_)) await oddechKroku();  const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), r = Math.hypot(x - cx, z - cz); if (y < 1.5 || r > 0.15) continue; if (poraP(kL10_)) await oddechKroku(); const k = kat(x, z); if (rB[k] === 0 || r < rB[k]) { yB[k] = y; rB[k] = r; } }
  if (pora()) await oddechKroku(); const pelne = (a: number[], brak: (v: number) => boolean) => { for (let k = 0; k < NA; k++) if (brak(a[k])) { let j = 1; while (j < NA && brak(a[(k + j) % NA]) && brak(a[(k - j + NA) % NA])) j++; const p = a[(k + j) % NA], q = a[(k - j + NA) % NA]; a[k] = brak(p) ? q : brak(q) ? p : (p + q) / 2; } };
  if (pora()) await oddechKroku(); if (yB.filter((v) => v > 0).length < NA / 5) { if (pora()) await oddechKroku(); pamiec.set(kosz.geometry, null); if (pora()) await oddechKroku(); return null; } // ~40 z 96 kierunków ma wierzchołek brzegu — reszta z interpolacji
  if (pora()) await oddechKroku(); pelne(yB, (v) => v < 0); if (pora()) await oddechKroku(); pelne(rB, (v) => v <= 0); if (pora()) await oddechKroku(); wygladz(yB, 2, 3); if (pora()) await oddechKroku(); wygladz(rB, 2, 3);
  // 2.1.18 (zgłoszenie gracza: „zacięcie” przy kołnierzu): kołnierz ma przykryć KAŻDY wierzchołek brzegu dekoltu — zewnętrzny
  // promień i wysokość brzegu z sąsiednich kierunków (±2), nie tylko wierzchołek najbliższy szyi
  if (pora()) await oddechKroku(); const rBz = new Array<number>(NA).fill(0), yBz = new Array<number>(NA).fill(-1), yBmin = new Array<number>(NA).fill(9);
  if (pora()) await oddechKroku(); for (const i of brzeg) { if (poraP(kL14_)) await oddechKroku();  const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), r = Math.hypot(x - cx, z - cz); if (y < 1.5 || r > 0.15) continue; if (poraP(kL12_)) await oddechKroku(); const k0 = kat(x, z);
    if (poraP(kL13_)) await oddechKroku(); for (let j = -2; j <= 2; j++) { const k = (k0 + j + NA) % NA; if (r > rBz[k]) rBz[k] = r; if (y > yBz[k]) yBz[k] = y; if (j === 0 && y < yBmin[k]) yBmin[k] = y; } }
  if (pora()) await oddechKroku(); const yBw = yB.slice(); // 2.1.18 (koordynator: „zmięty płat na barku”): wysokość WŁASNEGO brzegu kierunku — dolne rzędy wypełnienia od niej, nie od sąsiadów (na zboczu dekoltu ±2 kierunki = ściana ~1 cm nad koszulką)
  if (pora()) await oddechKroku(); for (let k = 0; k < NA; k++) { if (poraP(kL15_)) await oddechKroku();  if (rBz[k] > rB[k]) rB[k] = rBz[k]; if (yBz[k] > yB[k]) yB[k] = yBz[k]; }
  // 2.1.18 (ciało 4K: skóra pod ściągaczem z przodu): dolny rząd wypełnienia poniżej NAJNIŻSZEGO brzegu dekoltu w kierunku (±1)
  if (pora()) await oddechKroku(); pelne(yBmin, (v) => v > 8); if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const kp = yBmin.slice(); if (pora()) await oddechKroku(); for (let k = 0; k < NA; k++) { if (poraP(kL17_)) await oddechKroku();  let m = 9; if (poraP(kL16_)) await oddechKroku(); for (let d = -1; d <= 1; d++) m = Math.min(m, kp[(k + d + NA) % NA]); yBmin[k] = m; } }
  // 2.1.18 (gracz: „kołnierzyk idealnie prosty i wycięty”): dekolt wyprostowany (koszulkaHD.wyprostujDekolt) — brzeg z GŁADKIEJ krzywej,
  // nie z wierzchołków brzegu (93 wierzchołki na 144 kierunki + uzupełnianie najbliższym = schodki „blankami” pod prążkiem)
  if (pora()) await oddechKroku(); const kd = (kosz.geometry.userData.dekolt2118 as { krzywa?: KrzywaDekoltu } | undefined)?.krzywa;
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); if (kd) for (let k = 0; k < NA; k++) { if (poraP(kL18_)) await oddechKroku();  const { s: sd, y } = dekoltWKierunku(kd, cx, cz, (k / NA) * 2 * Math.PI - Math.PI); yB[k] = yBw[k] = yBmin[k] = y; rB[k] = sd; }
  }
  // szyja: promień skóry na wysokości górnej krawędzi (mediana w kierunku)
  if (pora()) await oddechKroku(); const yT = yB.map((v) => v + KOLNIERZ_SZYI.wysokosc), rN: number[][] = Array.from({ length: NA }, () => []);
  if (pora()) await oddechKroku(); for (let i = 0; i < SP.count; i++) { if (poraP(kL21_)) await oddechKroku();  const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i), r = Math.hypot(x - cx, z - cz); if (r > 0.1) continue; if (poraP(kL19_)) await oddechKroku(); const k = kat(x, z); if (poraP(kL20_)) await oddechKroku(); if (Math.abs(y - yT[k]) < 0.01) rN[k].push(r); }
  if (pora()) await oddechKroku(); const rS = rN.map((a) => { if (!a.length) return -1; a.sort((p, q) => p - q); return a[Math.min(a.length - 1, Math.floor(a.length * 0.9))]; }); // zewnętrzne wierzchołki szyi — górny brzeg nie przecina grubej siatki skóry (ząbki)
  if (pora()) await oddechKroku(); if (rS.filter((v) => v > 0).length < NA / 5) { if (pora()) await oddechKroku(); pamiec.set(kosz.geometry, null); if (pora()) await oddechKroku(); return null; } // promień szyi z ~1/3 kierunków, reszta z interpolacji
  if (pora()) await oddechKroku(); pelne(rS, (v) => v <= 0); if (pora()) await oddechKroku(); wygladz(rS, 3, 6); // mocniej: górny brzeg równy (bez „ząbków” przy obojczykach)
  if (pora()) await oddechKroku(); const { luz, grubosc } = KOLNIERZ_SZYI;
  // powierzchnie pod kołnierzem: koszulka tuż pod brzegiem (największy promień — pierś/barki) i skóra między brzegiem a szyją
  // (najwyższy punkt w połowie drogi — bark/kark wypukły ponad prostą stożka)
  if (pora()) await oddechKroku(); const rKosz = new Array<number>(NA).fill(-1), ySk = new Array<number>(NA).fill(-1);
  if (pora()) await oddechKroku(); for (let i = 0; i < KP.count; i++) { if (poraP(kL23_)) await oddechKroku();  const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), rr = Math.hypot(x - cx, z - cz); if (rr > 0.16) continue; if (poraP(kL22_)) await oddechKroku(); const k = kat(x, z); if (y > yB[k] - 0.009 && y < yB[k] - 0.003 && rr > rKosz[k]) rKosz[k] = rr; } // 2.1.18: tylko pas pod szwem (dawniej 2 cm — na barkach spódnica ściągacza szeroka na kilka cm, biały klin na pasach)
  if (pora()) await oddechKroku(); for (let i = 0; i < SP.count; i++) { if (poraP(kL27_)) await oddechKroku();  const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i), rr = Math.hypot(x - cx, z - cz); if (poraP(kL24_)) await oddechKroku(); const k = kat(x, z); if (poraP(kL25_)) await oddechKroku(); const rm = (Math.max(rB[k], rS[k]) + rS[k]) / 2; if (poraP(kL26_)) await oddechKroku(); if (Math.abs(rr - rm) < 0.012 && y > ySk[k] && y < yT[k] + 0.03) ySk[k] = y; }
  // 2.1.18: koszulka przy NAJNIŻSZYM brzegu dekoltu (przód: dekolt opada na mostek) — dolny rząd wypełnienia leży na niej, nie w skórze
  if (pora()) await oddechKroku(); const rKoszL = new Array<number>(NA).fill(-1);
  if (pora()) await oddechKroku(); for (let i = 0; i < KP.count; i++) { if (poraP(kL30_)) await oddechKroku();  const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), rr = Math.hypot(x - cx, z - cz); if (rr > 0.16) continue; if (poraP(kL28_)) await oddechKroku(); const k0 = kat(x, z);
    if (poraP(kL29_)) await oddechKroku(); for (let d = -1; d <= 1; d++) { const k = (k0 + d + NA) % NA; if (y > yBmin[k] - 0.007 && y < yBmin[k] + 0.001 && rr > rKoszL[k]) rKoszL[k] = rr; } }
  if (pora()) await oddechKroku(); pelne(rKoszL, (v) => v <= 0);
  if (pora()) await oddechKroku(); pelne(rKosz, (v) => v <= 0); if (pora()) await oddechKroku(); pelne(ySk, (v) => v < 0); if (pora()) await oddechKroku(); wygladz(rKosz, 3, 4); if (pora()) await oddechKroku(); wygladz(ySk, 3, 4);
  if (pora()) await oddechKroku(); if (kd) for (let k = 0; k < NA; k++) { if (poraP(kL31_)) await oddechKroku();  rKosz[k] = rB[k]; rKoszL[k] = rB[k]; } // promień koszulki przy brzegu = krzywa dekoltu (bez szumu wierzchołków)
  // 2.1.18 („ząbki” na górnym brzegu z boku): skóra to gruba siatka — trójkąt od wierzchołka szyi (nad kołnierzem) do wierzchołka
  // barku (pod kołnierzem) przecina zewnętrzną ścianę ściągacza, choć same wierzchołki leżą pod nią. Mapa wysokości skóry
  // próbkowana PO POWIERZCHNI trójkątów (siatka barycentryczna 8×8) w kierunkach × promieniach co 2 mm.
  if (pora()) await oddechKroku(); const RB = 0.002, NRB = 90, hSk = new Float32Array(NA * NRB).fill(-1);
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const IXs = skora.geometry.getIndex(), nt = IXs ? IXs.count / 3 : SP.count / 3, vi = (t: number) => (IXs ? IXs.getX(t) : t), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    if (pora()) await oddechKroku(); for (let t = 0; t < nt; t++) { if (poraP(kL37_)) await oddechKroku();  a.fromBufferAttribute(SP, vi(t * 3)); if (poraP(kL32_)) await oddechKroku(); b.fromBufferAttribute(SP, vi(t * 3 + 1)); if (poraP(kL33_)) await oddechKroku(); c.fromBufferAttribute(SP, vi(t * 3 + 2));
      if (poraP(kL34_)) await oddechKroku(); if (Math.max(a.y, b.y, c.y) < 1.5 || Math.min(a.y, b.y, c.y) > 1.72) continue; if (poraP(kL35_)) await oddechKroku(); if (Math.min(Math.hypot(a.x - cx, a.z - cz), Math.hypot(b.x - cx, b.z - cz), Math.hypot(c.x - cx, c.z - cz)) > 0.17) continue;
      if (poraP(kL36_)) await oddechKroku(); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) { const u = i / 8, v = j / 8, w = 1 - u - v, x = a.x * u + b.x * v + c.x * w, y = a.y * u + b.y * v + c.y * w, z = a.z * u + b.z * v + c.z * w;
        const rr = Math.hypot(x - cx, z - cz), ri = Math.floor(rr / RB); if (ri >= NRB) continue; const id = kat(x, z) * NRB + ri; if (y > hSk[id]) hSk[id] = y; } } }
  // 2.1.18 (koordynator: „zmięty płat na barku”): siatka skóry jest fasetowana (duże trójkąty barku) — wypełnienie po surowej mapie
  // dostawało fasety i garby. Mapa wygładzona (6 przejść ±2 kierunki po obwodzie, bez rozmywania po promieniu), a pod nią zapas nad surową skórą (≥ 1,2 mm).
  if (pora()) await oddechKroku(); const hSkSur = Float32Array.from(hSk);
  if (pora()) await oddechKroku(); for (let it = 0; it < 6; it++) { const kp = Float32Array.from(hSk);
    if (poraP(kL40_)) await oddechKroku(); for (let k = 0; k < NA; k++) { if (poraP(kL39_)) await oddechKroku(); for (let ri = 0; ri < NRB; ri++) { if (poraP(kL38_)) await oddechKroku();  if (kp[k * NRB + ri] < 0) continue; let s2 = 0, n2 = 0;
      for (let dk = -2; dk <= 2; dk++) { const v = kp[((k + dk + NA) % NA) * NRB + ri]; if (v >= 0) { s2 += v; n2++; } } // 2.1.18: tylko wzdłuż obwodu — wygładzanie po promieniu rozmazywało wysoką szyję na bark (płat 1,5 cm)
      hSk[k * NRB + ri] = Math.max(s2 / n2, hSkSur[k * NRB + ri] - 0.0013); } } }
  /** najwyższa skóra w kierunku k (±1) na promieniu r (±2 mm), ale tylko poniżej `ymax` (szyja nad kołnierzem się nie liczy) */
  // 2.1.18 (koordynator: „płat na barku”, ciało 4K): mapa wysokości KOSZULKI po trójkątach — zewnętrzne rzędy wypełnienia leżą na
  // materiale (+1,8 mm), a ściągacz wstaje dopiero przy szyi; dawniej stożek od brzegu dekoltu do szyi wisiał do 1,8 cm nad barkiem
  if (pora()) await oddechKroku(); const hKo = new Float32Array(NA * NRB).fill(-1);
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const IXk = kosz.geometry.getIndex(), nt = IXk ? IXk.count / 3 : KP.count / 3, vi = (t: number) => (IXk ? IXk.getX(t) : t), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    if (pora()) await oddechKroku(); for (let t = 0; t < nt; t++) { if (poraP(kL45_)) await oddechKroku();  a.fromBufferAttribute(KP, vi(t * 3)); if (poraP(kL41_)) await oddechKroku(); b.fromBufferAttribute(KP, vi(t * 3 + 1)); if (poraP(kL42_)) await oddechKroku(); c.fromBufferAttribute(KP, vi(t * 3 + 2));
      if (poraP(kL43_)) await oddechKroku(); if (Math.max(a.y, b.y, c.y) < 1.5 || Math.min(Math.hypot(a.x - cx, a.z - cz), Math.hypot(b.x - cx, b.z - cz), Math.hypot(c.x - cx, c.z - cz)) > 0.17) continue;
      if (poraP(kL44_)) await oddechKroku(); for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, w = 1 - u - v, x = a.x * u + b.x * v + c.x * w, y = a.y * u + b.y * v + c.y * w, z = a.z * u + b.z * v + c.z * w;
        const ri = Math.floor(Math.hypot(x - cx, z - cz) / RB); if (ri >= NRB) continue; const id = kat(x, z) * NRB + ri; if (y > hKo[id]) hKo[id] = y; } } }
  if (pora()) await oddechKroku(); const wysKosz = (k: number, r: number) => { let h = -1; const ri = Math.floor(r / RB); for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) { const rr = ri + dr; if (rr < 0 || rr >= NRB) continue; const v = hKo[((k + dk + NA) % NA) * NRB + rr]; if (v > h) h = v; } return h; };
  if (pora()) await oddechKroku(); const wysSkory = (k: number, r: number, ymax: number) => { let h = -1; const ri = Math.floor(r / RB); for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) { const kk = (k + dk + NA) % NA, rr = ri + dr; if (rr < 0 || rr >= NRB) continue; const v = hSk[kk * NRB + rr]; if (v > h && v < ymax) h = v; } return h; };
  if (pora()) await oddechKroku(); const wysSkoryS = (k: number, r: number, ymax: number) => { let h = -1; const ri = Math.floor(r / RB); for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) { const kk = (k + dk + NA) % NA, rr = ri + dr; if (rr < 0 || rr >= NRB) continue; const v = hSkSur[kk * NRB + rr]; if (v > h && v < ymax) h = v; } return h; };
  // przekrój (r, y) ściągacza: brzeg na koszulce → zewnętrzna ściana → zawinięty brzeg → wewnętrzna ściana (przy skórze)
  if (pora()) await oddechKroku(); const przekroj = (k: number): [number, number, number][] => {
    const rb = Math.max(rB[k], rS[k] + luz), yb = yB[k], rn = rS[k] + luz, yt = yT[k], rk = Math.max(rb, rKosz[k]);
    const rm = (rb + rn) / 2, ym = Math.min(Math.max((yb + yt) / 2, ySk[k] + 0.003), yt - 0.004); // środek nad wypukłością barku/karku
    const yg = Math.max(yt, ym + 0.004);
    void rm; const zew: [number, number, number][] = [];
    for (let i = 0; i < ZEWN; i++) { const t = i / (ZEWN - 1), r = rb + 0.0028 + (rn + grubosc - rb - 0.0028) * t, yb0 = Math.min(yb, yBw[k] + 0.002), y0 = (yb0 + 0.0015) + (yg - 0.003 - yb0 - 0.0015) * t;
      const h = kd ? wysSkoryS(k, r, yg + 0.002) : wysSkory(k, r, yg + 0.002), hk = wysKosz(k, r), pow = Math.max(hk + 0.0026, h + 0.0025), ws = Math.max(0, Math.min(1, (t - 0.55) / 0.45)); // ws: 0 = na materiale, 1 = ściągacz przy szyi
      const yz = ws <= 0 ? pow : Math.max(pow, pow + (yg - 0.003 - pow) * (ws * ws * (3 - 2 * ws)));
      if (kd) { const yl = y0 + (yg - 0.003 - y0) * t; // skóra z SUROWEJ mapy (wygładzona po obwodzie ±15° zawyżała bark przy krzywej dekoltu → półka i fałda)
        zew.push([r, Math.min(yg + 0.0008, Math.max(yl, h + 0.0025)), 0.1 + 0.72 * t]); continue; } // 2.1.18: dekolt pod szyją — prosty stożek ściągacza od szwu do szyi (bez mapy wysokości koszulki: zero schodków między rzędami)
      zew.push([r, Math.min(yg + 0.0008, Math.max(t === 0 ? y0 : yz, t === 1 ? h + 0.0015 : -1, pow)), 0.1 + 0.72 * t]); }
    if (kd) { // 2.1.18: ściana ściągacza = GÓRNA OTOCZKA wypukła punktów (r, y) — skóra barku pod stożkiem podnosi ścianę gładko, bez wklęsłej fałdy/zagięcia
      const H: number[] = []; const cr = (o: number, a: number, b: number) => (zew[a][0] - zew[o][0]) * (zew[b][1] - zew[o][1]) - (zew[a][1] - zew[o][1]) * (zew[b][0] - zew[o][0]);
      for (let i = 0; i < zew.length; i++) { while (H.length >= 2 && cr(H[H.length - 2], H[H.length - 1], i) <= 0) H.pop(); H.push(i); }
      for (let h2 = 0; h2 < H.length - 1; h2++) { const a = zew[H[h2]], b = zew[H[h2 + 1]]; for (let i = H[h2] + 1; i < H[h2 + 1]; i++) { const u = (zew[i][0] - a[0]) / (b[0] - a[0] || 1); zew[i][1] = Math.max(zew[i][1], a[1] + (b[1] - a[1]) * u); } }
      const yMin = zew.map((q) => q[1]); for (let it = 0; it < 4; it++) { const yp = zew.map((q) => q[1]); for (let i = 1; i < zew.length - 1; i++) zew[i][1] = Math.max(yMin[i] - 0.0006, (yp[i - 1] + 2 * yp[i] + yp[i + 1]) / 4); } } // łagodny łuk otoczki (bez krawędzi-fałdy wzdłuż obwodu)
    const yd0 = Math.min(yb - 0.004, yBmin[k] - 0.003), rd0 = yd0 < yb - 0.0045 ? Math.min(rb + 0.006, Math.max(Math.min(rk + 0.0022, rb + 0.0045), rKoszL[k] + 0.0016)) : Math.min(rk + 0.0022, rb + 0.0045);
    const pr0: [number, number, number][] = [[rd0, yd0, 0], ...zew, [rn + grubosc * 0.55, Math.max(yg, zew[ZEWN - 1][1] + 0.002) + 0.0012, 0.92], [rn, yg - 0.002, 1], [rn - 0.0005, yb + 0.002, 1]];
    if (kd) { const y0s = pr0.map((q) => q[1]); for (let it = 0; it < 3; it++) { const kp = pr0.map((q) => [q[0], q[1]]); for (let i = 1; i <= 2; i++) { pr0[i][0] = (kp[i - 1][0] + 2 * kp[i][0] + kp[i + 1][0]) / 4; pr0[i][1] = Math.max(y0s[i] - 0.0008, (kp[i - 1][1] + 2 * kp[i][1] + kp[i + 1][1]) / 4); } } } // szew → ściana bez załamania (linia-fałda nad szwem)
    return pr0;
  };
  // profile wygładzone wokół szyi (wysokości): maksimum w oknie ±4 kierunków, potem średnia — górny brzeg równy (bez „piły”),
  // a nigdzie nie niżej niż wymaga skóra pod spodem
  if (pora()) await oddechKroku(); const PROF = Array.from({ length: NA }, (_, k) => przekroj(k));
  // 2.1.18 (koordynator: „zmięty płat na barku”): wypełnienie od szwu na koszulce do ściągacza = gładka kopuła —
  // wysokości rzędów 1…ZEWN (rząd 0 = szew na koszulce, stały) zastąpione górną otoczką wypukłą punktów (r, y): nigdy niżej niż skóra/koszulka, bez fałd między rzędami
  if (pora()) await oddechKroku(); for (const pr of [] as typeof PROF) { if (poraP(kL52_)) await oddechKroku();  const n2 = ZEWN + 1, pk = pr.slice(1, n2).map((p, i) => [p[0], p[1], i + 1] as const).sort((a2, b2) => a2[0] - b2[0]), H: (typeof pk)[number][] = [];
    if (poraP(kL48_)) await oddechKroku(); for (const q of pk) { if (poraP(kL47_)) await oddechKroku();  while (H.length >= 2) { const [o, a2] = [H[H.length - 2], H[H.length - 1]]; if ((a2[0] - o[0]) * (q[1] - o[1]) - (a2[1] - o[1]) * (q[0] - o[0]) >= 0) H.pop(); else break; } if (poraP(kL46_)) await oddechKroku(); H.push(q); }
    if (poraP(kL51_)) await oddechKroku(); for (let i = 1; i < n2; i++) { if (poraP(kL50_)) await oddechKroku();  const r = pr[i][0]; let y = pr[i][1]; if (poraP(kL49_)) await oddechKroku(); for (let h = 0; h + 1 < H.length; h++) if (r >= H[h][0] && r <= H[h + 1][0]) { const t = (r - H[h][0]) / Math.max(1e-9, H[h + 1][0] - H[h][0]); y = Math.max(y, H[h][1] + (H[h + 1][1] - H[h][1]) * t); } pr[i][1] = y; } }
  // 2.1.18 (koordynator: „poszarpana granica pasów przy kołnierzu”): dolny brzeg ściągacza (szew na koszulce) równy wokół szyi —
  // wysokość i promień rzędów 0–1 wygładzone (średnia ±6 kierunków × 3), promień nigdy pod koszulką (max z pomiarem)
  if (pora()) await oddechKroku(); for (const j of kd ? [] : [0, 1]) { if (poraP(kL57_)) await oddechKroku(); for (const c of [0, 1]) { if (poraP(kL56_)) await oddechKroku();  const v0 = PROF.map((p) => p[j][c]); if (poraP(kL53_)) await oddechKroku(); let v = v0.slice(); if (poraP(kL54_)) await oddechKroku(); for (let it = 0; it < 3; it++) { const kp = v.slice(); v = (await mapaPo(v, (_, k) => { let s2 = 0; for (let d = -6; d <= 6; d++) s2 += kp[(k + d + NA) % NA]; return s2 / 13; })); }
    if (poraP(kL55_)) await oddechKroku(); for (let k = 0; k < NA; k++) PROF[k][j][c] = c === 0 ? Math.max(v[k], v0[k]) : j === 0 ? Math.min(v[k], v0[k]) : v[k]; } } // 2.1.18: szew nigdy nad najniższym brzegiem dekoltu
  if (pora()) await oddechKroku(); for (let j = 1; j < (kd ? 0 : ZEWN + 4); j++) { if (poraP(kL61_)) await oddechKroku();  const okn = j < ZEWN / 2 ? 0 : j < ZEWN ? 2 : 4; // przy krzywej dekoltu (kd) ściana ściągacza bez maksimum z sąsiadów po rzędach (rzędy podnoszone różnie = fałda wzdłuż obwodu); dolne rzędy bez maksimum z sąsiadów (płat na zboczu dekoltu), górny brzeg ±4 (równy)
    if (poraP(kL58_)) await oddechKroku(); const y0 = PROF.map((p) => p[j][1]), yd = (await mapaPo(y0, (_, k) => { let m = -9; for (let d = -okn; d <= okn; d++) m = Math.max(m, y0[(k + d + NA) % NA]); return m; }));
    if (poraP(kL59_)) await oddechKroku(); wygladz(yd, 4, 3); if (poraP(kL60_)) await oddechKroku(); for (let k = 0; k < NA; k++) PROF[k][j][1] = Math.max(yd[k], y0[k]); }
  // 2.1.18 (gracz: „kołnierzyk idealnie prosty, bez schodków i falbanki”): każdy rząd profilu wokół szyi = GŁADKA obwiednia
  // (wysokość i promień nie niżej / nie bliżej niż pomiar — tkanina nad koszulką i skórą; szew rzędu 0 nie wyżej niż pomiar):
  // wygładzenie ±6 kierunków, potem lokalny niedobór dodany jako gładka „poduszka” — zero zębów między sąsiednimi kierunkami
  if (pora()) await oddechKroku(); const obw = (v0: number[], gora: boolean) => { const zn = gora ? 1 : -1, s0 = v0.map((v) => v * zn), s1 = s0.slice(); wygladz(s1, 6, 3);
    for (let it = 0; it < 3; it++) { const df = s1.map((v, k) => Math.max(0, s0[k] - v)), dm = df.map((_, k) => { let m = 0; for (let d = -5; d <= 5; d++) m = Math.max(m, df[(k + d + NA) % NA]); return m; }); wygladz(dm, 4, 2);
      for (let k = 0; k < NA; k++) s1[k] += dm[k] * 1.15; }
    for (let k = 0; k < NA; k++) s1[k] = Math.max(s1[k], s0[k]); return s1.map((v) => v * zn); };
  if (pora()) await oddechKroku(); if (kd) for (let j = 0; j < ZEWN + 4; j++) { if (poraP(kL65_)) await oddechKroku(); for (const c of [0, 1]) { if (poraP(kL64_)) await oddechKroku();  const v0 = PROF.map((p) => p[j][c]), gora = j >= ZEWN - 1 && c === 1, v = gora ? obw(v0, true) : v0.slice(); if (poraP(kL62_)) await oddechKroku(); if (!gora) wygladz(v, 2, 2); if (poraP(kL63_)) await oddechKroku(); for (let k = 0; k < NA; k++) PROF[k][j][c] = gora ? Math.min(v[k], v0[k] + 0.004) : c === 1 ? Math.max(v[k], v0[k] - 0.0006) : v[k]; } } // górny wałek: gładka GÓRNA obwiednia wysokości (garby wyrównane w górę ≤ 4 mm, nigdy w skórę) — równy łuk także z tyłu przy barku // krzywa dekoltu: profile już gładkie — tylko lekkie wygładzenie po obwodzie, wszystkie rzędy jednakowo (bez fałdy między rzędami)
  else for (let j = 0; j <= ZEWN; j++) { if (poraP(kL68_)) await oddechKroku(); for (const c of [0, 1]) { if (poraP(kL67_)) await oddechKroku();  const v0 = PROF.map((p) => p[j][c]), v = obw(v0, !(j === 0 && c === 1)); if (poraP(kL66_)) await oddechKroku(); for (let k = 0; k < NA; k++) PROF[k][j][c] = v0[k] + Math.max(-0.003, Math.min(0.003, v[k] - v0[k])); } }
  // 2.1.20 (sesja 5, ciało 4K bez wyprostowanego dekoltu): zawinięty górny brzeg i ściana przy szyi (rzędy > ZEWN) też jako gładka
  // obwiednia wysokości — siatka szyi 4K dawała „piłę” 0,7 mm na górnym brzegu (strażnik ząbków < 0,6 mm)
  if (pora()) await oddechKroku(); if (!kd) for (let j = ZEWN + 1; j < ZEWN + 4; j++) { if (poraP(kL70_)) await oddechKroku();  const v0 = PROF.map((p) => p[j][1]), v = obw(v0, true); if (poraP(kL69_)) await oddechKroku(); for (let k = 0; k < NA; k++) PROF[k][j][1] = v0[k] + Math.min(0.003, v[k] - v0[k]); }
  // grafika 4K: na ciele 4K cały pierścień z łagodnej krzywej (do 5 harmonicznych wokół szyi) — równy dolny brzeg z przodu, bez fal i załamań; najwyżej 2,4 mm nad pomiarem
  if (pora()) await oddechKroku(); if (!kd) for (let j = 0; j < ZEWN + 4; j++) { if (poraP(kL76_)) await oddechKroku(); for (const c of [0, 1]) { if (poraP(kL75_)) await oddechKroku();  const v0 = PROF.map((p) => p[j][c]), f = v0.slice(); if (poraP(kL71_)) await oddechKroku(); fourier(f, j === 0 ? 6 : 5); let d = 0; if (poraP(kL72_)) await oddechKroku(); for (let k = 0; k < NA; k++) d = Math.max(d, v0[k] - f[k]); if (poraP(kL73_)) await oddechKroku(); d = j === 0 && c === 1 ? 0 : Math.min(d, 0.0024); if (poraP(kL74_)) await oddechKroku(); for (let k = 0; k < NA; k++) PROF[k][j][c] = j === 0 && c === 1 ? Math.min(v0[k], f[k]) : f[k] + d; } }
  if (pora()) await oddechKroku(); if (!kd) for (let j = 1; j < 5; j++) for (let k = 0; k < NA; k++) { PROF[k][j][0] += 0.0021 * (1 - j / 5); PROF[k][j][1] += 0.0012 * (1 - j / 5); } // dolna część nad tkaniną także u masywnych (koszulka z morfem budowy przebijała ściągacz z przodu)
  if (pora()) await oddechKroku(); const NR = ZEWN + 4, poz: number[] = [], uv: number[] = [], zeb: number[] = [], wew: number[] = [], rzx: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = []; if (pora()) await oddechKroku(); const wagiR: Map<number, number>[] = [], zrodla: [number, number, number][] = []; // 2.1.20: źródła delt morfów (koszulka, skóra, waga koszulki)
  if (pora()) await oddechKroku(); const kostKosz = kosz.skeleton.bones, kostSkora = skora.skeleton.bones;
  if (pora()) await oddechKroku(); const KSI = kosz.geometry.getAttribute("skinIndex"), KSW = kosz.geometry.getAttribute("skinWeight"), SSI = skora.geometry.getAttribute("skinIndex"), SSW = skora.geometry.getAttribute("skinWeight");
  if (pora()) await oddechKroku(); const TK = plaskie(KP), TS = plaskie(SP);
  if (pora()) await oddechKroku(); for (let k = 0; k <= NA; k++) { if (poraP(kL100_)) await oddechKroku(); 
    const kk = k % NA, a = (kk / NA) * 2 * Math.PI - Math.PI, sx = Math.sin(a), sz = Math.cos(a), pr = PROF[kk];
    // 2.1.18 (ciało 4K: szyja przy barku stroma): prążek ściągacza od górnego brzegu do miejsca, gdzie wypełnienie siada na koszulce
    // (gdy ściana ≤ 2,4 cm) — pionowa ściana przy szyi nie dostaje nadruku pasów („biały płat”), na płaskim barku nadruk jak koszulka
    let jSz = 0; if (poraP(kL77_)) await oddechKroku(); for (let j = 1; j <= ZEWN; j++) { const hk = wysKosz(kk, pr[j][0]); if (hk > 0 && pr[j][1] < hk + 0.004) jSz = j; }
    let zSz = 0; if (poraP(kL78_)) await oddechKroku(); for (let q = jSz; q < ZEWN + 1; q++) zSz += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]);
    let zCal = 0; if (poraP(kL79_)) await oddechKroku(); for (let q = 0; q < ZEWN + 1; q++) zCal += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]);
    // 2.1.18 (gracz: „kołnierzyk idealnie prosty i wycięty”): dekolt siatki wyprostowany pod szyję (koszulkaHD.wyprostujDekolt) — ściągacz
    // na CAŁEJ zewnętrznej ścianie aż do szwu na koszulce (rząd 0, gładka krzywa): dolny brzeg prążka = szew, bez pasa wypełnienia
    if (poraP(kL80_)) await oddechKroku(); const skZeb = kd || zCal <= 0.03 ? Math.max(1, zCal / (KOLNIERZ_SZYI.wysokosc + 0.0002)) : zSz <= 0.024 ? Math.max(1, zSz / KOLNIERZ_SZYI.wysokosc) : 1; // szeroki dekolt (stara siatka, > 2,4 cm do szyi): prążek 1,4 cm, reszta w nadruku
    if (poraP(kL99_)) await oddechKroku(); for (let j = 0; j < NR; j++) { if (poraP(kL98_)) await oddechKroku(); 
      const [r, y, v] = pr[j], x = cx + sx * r, z = cz + sz * r; if (poraP(kL81_)) await oddechKroku(); poz.push(x, y, z); if (poraP(kL82_)) await oddechKroku(); uv.push(k / NA, v); if (poraP(kL83_)) await oddechKroku(); rzx.push(cx + sx * pr[0][0]); // 2.1.18: nadruk wypełnienia z punktu szwu na koszulce — pasy idą prosto w górę od szwu, bez poziomych „płatów” na stromej ścianie przy szyi
      // 2.1.18: ściągacz = górne KOLNIERZ_SZYI.wysokosc (1,4 cm) i strona przy szyi; niżej wypełnienie w nadruku koszulki (pasy do szwu)
      if (poraP(kL86_)) await oddechKroku(); { let sl = 0; if (poraP(kL84_)) await oddechKroku(); for (let q = j; q < ZEWN + 1; q++) sl += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]); if (poraP(kL85_)) await oddechKroku(); zeb.push(j > ZEWN ? 0 : sl / skZeb); }
      if (poraP(kL89_)) await oddechKroku(); { let dk = 0; if (poraP(kL87_)) await oddechKroku(); for (let q = j; q < NR - 1; q++) dk += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]); if (poraP(kL88_)) await oddechKroku(); wew.push(j > ZEWN + 1 ? dk : 0.012); } // 2.1.18 (koordynator: „ciemna linia przy szyi”): odległość wewnętrznej ściany do styku ze skórą (m) — miękkie AO ≤ 1 mm // odległość po powierzchni od górnego brzegu (m)
      // wagi: dół z koszulki (barki), góra ze skóry szyi — z najbliższego wierzchołka; indeksy kości skóry przepisane na szkielet koszulki
      // 2.1.18 (koordynator: „płat na barku” w pozie): wagi przechodzą płynnie od koszulki (szew, rzędy 0–1) do skóry szyi (górny brzeg) —
      // wypełnienie nie odrywa się od koszulki w ruchu, a wewnętrzna ściana ściągacza (rzędy > ZEWN) idzie tylko z szyją — wcześniej jej dolny rząd
      // miał wagi koszulki i w pozie bark wyciągał ją na zewnątrz („biały płat” na barku)
      if (poraP(kL90_)) await oddechKroku(); const tK = j <= Math.max(1, jSz) ? 1 : j > ZEWN ? 0 : Math.max(0, 1 - (j - Math.max(1, jSz)) / (ZEWN + 1 - Math.max(1, jSz))) ** 1.5, mw = new Map<number, number>();
      if (poraP(kL91_)) await oddechKroku(); const viK = tK > 0 ? naj(TK, x, y, z) : -1, viS = tK < 1 ? naj(TS, x, y, z, 0.02) : -1;
      if (poraP(kL93_)) await oddechKroku(); if (tK > 0) { const vi = viK; if (poraP(kL92_)) await oddechKroku(); for (let c = 0; c < 4; c++) { const b = vi >= 0 ? KSI.getComponent(vi, c) : 0, w = (vi >= 0 ? KSW.getComponent(vi, c) : c === 0 ? 1 : 0) * tK; if (w > 0) mw.set(b, (mw.get(b) ?? 0) + w); } }
      if (poraP(kL95_)) await oddechKroku(); if (tK < 1) { const vi = viS; if (poraP(kL94_)) await oddechKroku(); for (let c = 0; c < 4; c++) { const b = vi >= 0 ? Math.max(0, kostKosz.indexOf(kostSkora[SSI.getComponent(vi, c)])) : 0, w = (vi >= 0 ? SSW.getComponent(vi, c) : c === 0 ? 1 : 0) * (1 - tK); if (w > 0) mw.set(b, (mw.get(b) ?? 0) + w); } }
      if (poraP(kL96_)) await oddechKroku(); zrodla.push([viK, viS, tK]);
      if (poraP(kL97_)) await oddechKroku(); wagiR.push(mw);
    }
  }
  // wagi kości równo wokół szyi: brane z najbliższego wierzchołka skakały z kierunku na kierunek, a przy innych skalach kości (kobiety: obojczyk × 0,8) robiły z dolnego brzegu ząbki; brzeg dekoltu koszulki dostaje te same wagi, więc leży zawsze pod ściągaczem
  if (pora()) await oddechKroku(); const cztery = (w: Map<number, number>, daj: (c: number, b: number, v: number) => void) => { const top = [...w].sort((p2, q2) => q2[1] - p2[1] || p2[0] - q2[0]).slice(0, 4), s2 = top.reduce((a, e2) => a + e2[1], 0) || 1; for (let c = 0; c < 4; c++) daj(c, top[c]?.[0] ?? 0, (top[c]?.[1] ?? 0) / s2); };
  if (pora()) await oddechKroku(); for (let it = 0; it < 3; it++) { const st = wagiR.slice(); if (poraP(kL103_)) await oddechKroku(); for (let k = 0; k < NA; k++) { if (poraP(kL102_)) await oddechKroku(); for (let j = 0; j < NR; j++) { if (poraP(kL101_)) await oddechKroku();  const m = new Map<number, number>(); for (let e = -4; e <= 4; e++) for (const [b, v] of st[((k + e + NA) % NA) * NR + j]) m.set(b, (m.get(b) ?? 0) + v / 9); wagiR[k * NR + j] = m; } } if (poraP(kL104_)) await oddechKroku(); for (let j = 0; j < NR; j++) wagiR[NA * NR + j] = wagiR[j]; }
  if (pora()) await oddechKroku(); for (const m of wagiR) { if (poraP(kL105_)) await oddechKroku(); cztery(m, (_c, b, v) => { si.push(b); sw.push(v); }); }
  if (pora()) await oddechKroku(); if (KSI && KSW) { if (pora()) await oddechKroku(); for (let i = 0; i < KP.count; i++) { if (poraP(kL111_)) await oddechKroku();  const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), r = Math.hypot(x - cx, z - cz); if (y < 1.42 || r > 0.2) continue; if (poraP(kL106_)) await oddechKroku(); const k = kat(x, z), d = Math.hypot(r - rB[k], y - yB[k]), bok = x / (r || 1), u = Math.max(0, Math.min(1, 1 - (d - 0.006) / (0.085 - 0.055 * bok * bok))), w = u * u * (3 - 2 * u); if (w < 0.02) continue; // szyja pochylona do przodu ciągnie tkaninę na 8 cm (na barkach 3) — inaczej pod kołnierzem robił się stopień
      const m = new Map<number, number>(); if (poraP(kL107_)) await oddechKroku(); for (const [b, v] of wagiR[k * NR]) m.set(b, v * w); if (poraP(kL109_)) await oddechKroku(); for (let c = 0; c < 4; c++) { const v = KSW.getComponent(i, c) * (1 - w), b = KSI.getComponent(i, c); if (poraP(kL108_)) await oddechKroku(); if (v > 0) m.set(b, (m.get(b) ?? 0) + v); } if (poraP(kL110_)) await oddechKroku(); cztery(m, (c, b, v) => { KSI.setComponent(i, c, b); KSW.setComponent(i, c, v); }); } if (pora()) await oddechKroku(); (KSI as THREE.BufferAttribute).needsUpdate = (KSW as THREE.BufferAttribute).needsUpdate = true; }
  if (pora()) await oddechKroku(); for (let k = 0; k < NA; k++) { if (poraP(kL113_)) await oddechKroku(); for (let j = 0; j < NR - 1; j++) { const a = k * NR + j, b = (k + 1) * NR + j; if (poraP(kL112_)) await oddechKroku(); ind.push(a, b, a + 1, b, b + 1, a + 1); } }
  if (pora()) await oddechKroku(); const g = new THREE.BufferGeometry();
  if (pora()) await oddechKroku(); g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); if (pora()) await oddechKroku(); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (pora()) await oddechKroku(); g.setAttribute("aKzX", new THREE.Float32BufferAttribute(rzx, 1)); if (pora()) await oddechKroku(); g.setAttribute("aZebro", new THREE.Float32BufferAttribute(zeb, 1)); if (pora()) await oddechKroku(); g.setAttribute("aKzW", new THREE.Float32BufferAttribute(wew, 1));
  if (pora()) await oddechKroku(); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); if (pora()) await oddechKroku(); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  if (pora()) await oddechKroku(); g.setIndex(ind); if (pora()) await oddechKroku(); g.computeVertexNormals(); if (pora()) await oddechKroku(); g.computeBoundingSphere();
  // 2.1.20 (sesja 5): morfy budowy, wieku i szyi z tych samych wierzchołków co wagi — kołnierz idzie za koszulką i szyją osoby
  // (tusza, starszy wiek, mięśnie: inaczej pierścień zostaje w kształcie spoczynkowym i pod nim prześwituje skóra); delty
  // koszulki i szyi mieszane wagą koszulki, każdy rząd i składowa wygładzone wzdłuż pierścienia (Fourier, h ≤ 6 — bez „trapezu”)
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const nazwy: string[] = [], morfy: THREE.BufferAttribute[] = [];
    if (pora()) await oddechKroku(); const dK = kosz.morphTargetDictionary ?? {}, dS = skora.morphTargetDictionary ?? {}, mK = kosz.geometry.morphAttributes.position ?? [], mS = skora.geometry.morphAttributes.position ?? [];
    if (pora()) await oddechKroku(); for (const [nm, ik] of Object.entries(dK)) { if (poraP(kL120_)) await oddechKroku(); 
      if (nm.startsWith("e_") || dS[nm] == null || !mK[ik] || !mS[dS[nm]]) continue;
      const aK = mK[ik], aS = mS[dS[nm]], d = new Float32Array(zrodla.length * 3); let maks = 0;
      if (poraP(kL115_)) await oddechKroku(); (await petlaPo(zrodla, ([viK, viS, tK], i) => { for (let c = 0; c < 3; c++) { const v = (viK >= 0 ? aK.getComponent(viK, c) : 0) * tK + (viS >= 0 ? aS.getComponent(viS, c) : 0) * (1 - tK); d[i * 3 + c] = v; maks = Math.max(maks, Math.abs(v)); } }, kL114_));
      if (poraP(kL117_)) await oddechKroku(); for (let j = 0; j < NR; j++) { if (poraP(kL116_)) await oddechKroku(); for (let c = 0; c < 3; c++) { const a = Array.from({ length: NA }, (_, k) => d[(k * NR + j) * 3 + c]); fourier(a, nm === "kobieta" ? 4 : 6); for (let k = 0; k <= NA; k++) d[(k * NR + j) * 3 + c] = a[k % NA]; } }
      if (poraP(kL119_)) await oddechKroku(); if (maks > 1e-5) { nazwy.push(nm); if (poraP(kL118_)) await oddechKroku(); morfy.push(new THREE.Float32BufferAttribute(d, 3)); }
    }
    if (pora()) await oddechKroku(); if (morfy.length) { if (pora()) await oddechKroku(); g.morphAttributes.position = morfy; if (pora()) await oddechKroku(); g.morphTargetsRelative = kosz.geometry.morphTargetsRelative; if (pora()) await oddechKroku(); g.userData.morfy = nazwy; } }
  if (pora()) await oddechKroku(); pamiec.set(kosz.geometry, { geo: g, cx, cz, prof: PROF, brzeg: [...brzeg] });
  if (pora()) await oddechKroku(); return g;
}

let mapaPrazka: THREE.Texture | null = null;
/** Mapa normalnych prążka 1×1 — 2.1.18: wypieczona w Blenderze (scripts/generatory/tkaniny_blender.py, TK_PRAZEK_N 128×256: 4 prążki × wysokość
 *  ściągacza, 14 rzędów oczek), drobna i płytka jak w grze B (N3/N10); ~250 prążków wokół szyi = podziałka ~1,8 mm; mipmapy + anizotropia. */
function prazek(): THREE.Texture | null {
  if (mapaPrazka || typeof document === "undefined") return mapaPrazka;
  const t = new THREE.TextureLoader().load(TK_PRAZEK_N); t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(62, 1); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return (mapaPrazka = t);
}

/** Kołnierz w kształcie osoby: wagi budowy, wieku i płci z koszulki (co klatkę i zanim krój kołnierza policzy swój kształt). Postać podmienia `onBeforeRender` siatek na wspólny mikser — kołnierz zostawał wtedy męski i odstawał od szczupłych szyj. */
export function zgrajKolnierz(ks: THREE.SkinnedMesh): void {
  const ko = ks.userData.koszulka as THREE.SkinnedMesh | undefined, d = ko?.morphTargetDictionary, w = ko?.morphTargetInfluences, inf = ks.morphTargetInfluences, n = ks.morphTargetDictionary; if (!d || !w || !inf || !n) return;
  for (const [k, i] of Object.entries(n)) { const j = d[k]; inf[i] = j != null ? w[j] : 0; }
}
/** Dokłada kołnierz 3D do postaci (raz). `kolor` — uniform koloru kołnierza z materiału koszulki (czytany co klatkę). */
export function dodajKolnierzSzyi(g: THREE.Object3D, kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh, kolor: { value: THREE.Color }, lekka: boolean): THREE.SkinnedMesh | null {
  if (g.getObjectByName("kolnierzSzyi2118")) return null;
  const geo = geometriaKolnierzaSzyi(kosz, skora); if (!geo) return null;
  const m = lekka ? new THREE.MeshLambertMaterial({ color: kolor.value.clone() }) : new THREE.MeshStandardMaterial({ color: kolor.value.clone(), roughness: 0.86, metalness: 0, normalMap: prazek(), normalScale: new THREE.Vector2(0.27, 0.27) }); // 2.1.18: głębokość prążka ×0,3 (płytki, z odległości TV prawie niewidoczny)
  m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  const sm = new THREE.SkinnedMesh(geo, m); sm.name = "kolnierzSzyi2118"; sm.userData.czesc = "KolnierzSzyi";
  sm.bind(kosz.skeleton, kosz.bindMatrix); sm.frustumCulled = kosz.frustumCulled; if (kosz.boundingSphere) sm.boundingSphere = kosz.boundingSphere.clone();
  sm.castShadow = false; sm.receiveShadow = false;
  const nazwy = (geo.userData.morfy as string[] | undefined) ?? [];
  if (nazwy.length) { sm.morphTargetDictionary = Object.fromEntries(nazwy.map((n, i) => [n, i])); sm.morphTargetInfluences = new Array(nazwy.length).fill(0); }
  sm.userData.koszulka = kosz; sm.onBeforeRender = sm.userData.krokZywy = () => { (m.color as THREE.Color).copy(kolor.value); zgrajKolnierz(sm); }; // 2.1.20: wpływy z koszulki po nazwie (sylwetka, wiek)
  // 2.1.18: wypełnienie między dekoltem siatki a ściągaczem (na barkach i z tyłu siatka MakeHuman kończy się daleko od szyi) —
  // w nadruku koszulki (ten sam rzut przód/tył co koszulka), prążek tylko na ściągaczu
  const mk = kosz.material as THREE.Material, wz = mk.userData.wzorRzut as { tex: THREE.Texture; rzut: THREE.Vector3 } | undefined, kolK = (mk as THREE.MeshStandardMaterial).color?.clone() ?? new THREE.Color(1, 1, 1);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uKzTex = { value: wz?.tex ?? null }; sh.uniforms.uKzRzut = { value: wz?.rzut ?? new THREE.Vector3() }; sh.uniforms.uKzMa = { value: wz ? 1 : 0 }; sh.uniforms.uKzKol = { value: kolK };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aZebro; attribute float aKzX; attribute float aKzW; varying float vKzW; varying float vKzX; varying float vZeb; varying vec3 vKzP; varying vec3 vKzN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvZeb = aZebro; vKzX = aKzX; vKzW = aKzW; vKzP = position; vKzN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vKzW; varying float vKzX; varying float vZeb; varying vec3 vKzP; varying vec3 vKzN; uniform sampler2D uKzTex; uniform vec3 uKzRzut; uniform float uKzMa; uniform vec3 uKzKol;")
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 wyp = uKzKol;
  if (uKzMa > 0.5) { vec2 uP = clamp(vec2((vKzP.x - uKzRzut.x) / uKzRzut.z, (uKzRzut.y - vKzP.y) / uKzRzut.z), 0.002, 0.998), uT = clamp(vec2((-vKzP.x - uKzRzut.x) / uKzRzut.z, (uKzRzut.y - vKzP.y) / uKzRzut.z), 0.002, 0.998);
    vec3 cP = texture2D(uKzTex, vec2(uP.x * 0.5, 1.0 - uP.y * 0.5)).rgb, cT = texture2D(uKzTex, vec2(0.5 + uT.x * 0.5, 1.0 - uT.y * 0.5)).rgb; wyp = mix(cT, cP, smoothstep(-0.3, 0.3, normalize(vKzN).z * 1.4 + (vKzP.z - 0.02) * 3.0)); } // ten sam rzut co koszulka (pilkarzModel)
  wyp *= mix(0.72, 1.0, smoothstep(${(KOLNIERZ_SZYI.wysokosc + 0.0004).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0028).toFixed(4)}, vZeb)); // 2.1.18: cień szwu 2–3 mm pod ściągaczem
  diffuseColor.rgb = mix(wyp, diffuseColor.rgb, 1.0 - smoothstep(${(KOLNIERZ_SZYI.wysokosc - 0.0003).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0003).toFixed(4)}, vZeb)); }
diffuseColor.rgb *= mix(0.8, 1.0, smoothstep(0.0, 0.001, vKzW)); // 2.1.18: styk ściągacza ze skórą = miękkie AO (≤ 1 mm, ×0,8), nie czarna linia`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(0.5, roughnessFactor, 1.0 - smoothstep(${(KOLNIERZ_SZYI.wysokosc - 0.0006).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0006).toFixed(4)}, vZeb)); // wypełnienie = poliester koszulki (satyna 0,45–0,55)`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
normal = normalize(mix(normal, vec3(0.0, 0.0, 1.0), 0.55 * (1.0 - smoothstep(0.004, 0.012, vKzW)))); // 2.1.18: wewnętrzna ściana (od szyi) oświetlona jak tkanina, bez czarnego paska pod kątem
if (!gl_FrontFacing) normal = normalize(mix(normal, vec3(0.0, 0.0, 1.0), 0.75)); // 2.1.18 (koordynator: „ciemna linia przy szyi”): tylne ścianki na sylwetce brzegu (DoubleSide) z odwróconą normalną dawały czarną kreskę 1 px — tu jasne jak tkanina
#ifdef USE_NORMALMAP
float zanik = (1.0 - smoothstep(1.2, 5.0, length(vViewPosition))) * (1.0 - smoothstep(0.35, 0.7, fwidth(vNormalMapUv.x * 4.0))); // 2.1.18: prążek wygasa z odległością i gdy podziałka < ~2 px (bez migotania)
normal = normalize(mix(nonPerturbedNormal, normal, zanik * (1.0 - smoothstep(${(KOLNIERZ_SZYI.wysokosc - 0.0006).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0006).toFixed(4)}, vZeb))));
#endif`);
  };
  kosz.parent?.add(sm);
  return sm;
}
/** dodajKolnierzSzyi w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function dodajKolnierzSzyiKroki(g: THREE.Object3D, kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh, kolor: { value: THREE.Color }, lekka: boolean): Promise<THREE.SkinnedMesh | null> {
  if (g.getObjectByName("kolnierzSzyi2118")) return null;
  if (pora()) await oddechKroku(); const geo = (await geometriaKolnierzaSzyiKroki(kosz, skora)); if (pora()) await oddechKroku(); if (!geo) return null;
  if (pora()) await oddechKroku(); const m = lekka ? new THREE.MeshLambertMaterial({ color: kolor.value.clone() }) : new THREE.MeshStandardMaterial({ color: kolor.value.clone(), roughness: 0.86, metalness: 0, normalMap: prazek(), normalScale: new THREE.Vector2(0.27, 0.27) }); // 2.1.18: głębokość prążka ×0,3 (płytki, z odległości TV prawie niewidoczny)
  if (pora()) await oddechKroku(); m.side = THREE.DoubleSide; if (pora()) await oddechKroku(); m.polygonOffset = true; if (pora()) await oddechKroku(); m.polygonOffsetFactor = -1; if (pora()) await oddechKroku(); m.polygonOffsetUnits = -2;
  if (pora()) await oddechKroku(); const sm = new THREE.SkinnedMesh(geo, m); if (pora()) await oddechKroku(); sm.name = "kolnierzSzyi2118"; if (pora()) await oddechKroku(); sm.userData.czesc = "KolnierzSzyi";
  if (pora()) await oddechKroku(); sm.bind(kosz.skeleton, kosz.bindMatrix); if (pora()) await oddechKroku(); sm.frustumCulled = kosz.frustumCulled; if (pora()) await oddechKroku(); if (kosz.boundingSphere) sm.boundingSphere = kosz.boundingSphere.clone();
  if (pora()) await oddechKroku(); sm.castShadow = false; if (pora()) await oddechKroku(); sm.receiveShadow = false;
  if (pora()) await oddechKroku(); const nazwy = (geo.userData.morfy as string[] | undefined) ?? [];
  if (pora()) await oddechKroku(); if (nazwy.length) { if (pora()) await oddechKroku(); sm.morphTargetDictionary = Object.fromEntries(nazwy.map((n, i) => [n, i])); if (pora()) await oddechKroku(); sm.morphTargetInfluences = new Array(nazwy.length).fill(0); }
  if (pora()) await oddechKroku(); sm.userData.koszulka = kosz; if (pora()) await oddechKroku(); sm.onBeforeRender = sm.userData.krokZywy = () => { (m.color as THREE.Color).copy(kolor.value); zgrajKolnierz(sm); }; // 2.1.20: wpływy z koszulki po nazwie (sylwetka, wiek)
  // 2.1.18: wypełnienie między dekoltem siatki a ściągaczem (na barkach i z tyłu siatka MakeHuman kończy się daleko od szyi) —
  // w nadruku koszulki (ten sam rzut przód/tył co koszulka), prążek tylko na ściągaczu
  if (pora()) await oddechKroku(); const mk = kosz.material as THREE.Material, wz = mk.userData.wzorRzut as { tex: THREE.Texture; rzut: THREE.Vector3 } | undefined, kolK = (mk as THREE.MeshStandardMaterial).color?.clone() ?? new THREE.Color(1, 1, 1);
  if (pora()) await oddechKroku(); m.onBeforeCompile = (sh) => {
    sh.uniforms.uKzTex = { value: wz?.tex ?? null }; sh.uniforms.uKzRzut = { value: wz?.rzut ?? new THREE.Vector3() }; sh.uniforms.uKzMa = { value: wz ? 1 : 0 }; sh.uniforms.uKzKol = { value: kolK };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aZebro; attribute float aKzX; attribute float aKzW; varying float vKzW; varying float vKzX; varying float vZeb; varying vec3 vKzP; varying vec3 vKzN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvZeb = aZebro; vKzX = aKzX; vKzW = aKzW; vKzP = position; vKzN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vKzW; varying float vKzX; varying float vZeb; varying vec3 vKzP; varying vec3 vKzN; uniform sampler2D uKzTex; uniform vec3 uKzRzut; uniform float uKzMa; uniform vec3 uKzKol;")
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 wyp = uKzKol;
  if (uKzMa > 0.5) { vec2 uP = clamp(vec2((vKzP.x - uKzRzut.x) / uKzRzut.z, (uKzRzut.y - vKzP.y) / uKzRzut.z), 0.002, 0.998), uT = clamp(vec2((-vKzP.x - uKzRzut.x) / uKzRzut.z, (uKzRzut.y - vKzP.y) / uKzRzut.z), 0.002, 0.998);
    vec3 cP = texture2D(uKzTex, vec2(uP.x * 0.5, 1.0 - uP.y * 0.5)).rgb, cT = texture2D(uKzTex, vec2(0.5 + uT.x * 0.5, 1.0 - uT.y * 0.5)).rgb; wyp = mix(cT, cP, smoothstep(-0.3, 0.3, normalize(vKzN).z * 1.4 + (vKzP.z - 0.02) * 3.0)); } // ten sam rzut co koszulka (pilkarzModel)
  wyp *= mix(0.72, 1.0, smoothstep(${(KOLNIERZ_SZYI.wysokosc + 0.0004).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0028).toFixed(4)}, vZeb)); // 2.1.18: cień szwu 2–3 mm pod ściągaczem
  diffuseColor.rgb = mix(wyp, diffuseColor.rgb, 1.0 - smoothstep(${(KOLNIERZ_SZYI.wysokosc - 0.0003).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0003).toFixed(4)}, vZeb)); }
diffuseColor.rgb *= mix(0.8, 1.0, smoothstep(0.0, 0.001, vKzW)); // 2.1.18: styk ściągacza ze skórą = miękkie AO (≤ 1 mm, ×0,8), nie czarna linia`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(0.5, roughnessFactor, 1.0 - smoothstep(${(KOLNIERZ_SZYI.wysokosc - 0.0006).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0006).toFixed(4)}, vZeb)); // wypełnienie = poliester koszulki (satyna 0,45–0,55)`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
normal = normalize(mix(normal, vec3(0.0, 0.0, 1.0), 0.55 * (1.0 - smoothstep(0.004, 0.012, vKzW)))); // 2.1.18: wewnętrzna ściana (od szyi) oświetlona jak tkanina, bez czarnego paska pod kątem
if (!gl_FrontFacing) normal = normalize(mix(normal, vec3(0.0, 0.0, 1.0), 0.75)); // 2.1.18 (koordynator: „ciemna linia przy szyi”): tylne ścianki na sylwetce brzegu (DoubleSide) z odwróconą normalną dawały czarną kreskę 1 px — tu jasne jak tkanina
#ifdef USE_NORMALMAP
float zanik = (1.0 - smoothstep(1.2, 5.0, length(vViewPosition))) * (1.0 - smoothstep(0.35, 0.7, fwidth(vNormalMapUv.x * 4.0))); // 2.1.18: prążek wygasa z odległością i gdy podziałka < ~2 px (bez migotania)
normal = normalize(mix(nonPerturbedNormal, normal, zanik * (1.0 - smoothstep(${(KOLNIERZ_SZYI.wysokosc - 0.0006).toFixed(4)}, ${(KOLNIERZ_SZYI.wysokosc + 0.0006).toFixed(4)}, vZeb))));
#endif`);
  };
  if (pora()) await oddechKroku(); kosz.parent?.add(sm);
  if (pora()) await oddechKroku(); return sm;
}

/** STRAŻNIK (wymóg gracza 22.12: zero szpary między kołnierzem a koszulką, 360°): wierzchołki skóry i brzegu dekoltu koszulki
 *  w strefie kołnierza, które wystają ponad jego zewnętrzną powierzchnię (widać skórę / biały brzeg). Poza spoczynkowa. */
export function szczelinyKolnierza(kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh): { skora: number; brzeg: number; kierunki: number[]; zabki: number } {
  if (!geometriaKolnierzaSzyi(kosz, skora)) return { skora: -1, brzeg: -1, kierunki: [], zabki: 1 };
  const d = pamiec.get(kosz.geometry)!, NA = KOLNIERZ_SZYI.kierunki;
  const zewn = (k: number) => d.prof[k].slice(0, ZEWN + 2).map(([r, y]) => [r, y] as [number, number]).sort((a, b) => a[0] - b[0]);
  // wysokość zewnętrznej powierzchni kołnierza nad promieniem r w kierunku k (łamana po rzędach przekroju); poza zasięgiem — null
  const wys = (k: number, r: number): number | null => { const z = zewn(k); if (r < d.prof[k][ZEWN][0] + 0.001 || r > z[z.length - 1][0]) return null; /* od zewnętrznej krawędzi brzegu górnego — szyja nad kołnierzem to nie szpara */ for (let i = 0; i < z.length - 1; i++) if (r <= z[i + 1][0]) { const t = (r - z[i][0]) / Math.max(1e-6, z[i + 1][0] - z[i][0]); return z[i][1] + (z[i + 1][1] - z[i][1]) * t; } return z[z.length - 1][1]; };
  const kat = (x: number, z: number) => { const a = Math.atan2(x - d.cx, z - d.cz); return (((Math.round(((a + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA); };
  const kier = new Set<number>();
  const policz = (P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, idx: Iterable<number>, ymin: (k: number) => number) => { let n = 0;
    for (const i of idx) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x - d.cx, z - d.cz); if (y < 1.5 || r > 0.17) continue; const k = kat(x, z);
      // w strefie kołnierza: każdy z sąsiednich kierunków (wierzchołek może leżeć między przekrojami)
      let zle = true; for (const kk of [k, (k + 1) % NA, (k + NA - 1) % NA]) { const h = wys(kk, r); if (h === null || y < ymin(kk) || y > d.prof[kk][ZEWN + 1][1] + 0.004 || y <= h + 0.0004) { zle = false; break; } }
      if (zle) { n++; kier.add(k); } }
    return n; };
  // skóra: wierzchołki ORAZ punkty na powierzchni trójkątów (siatka 6×6) — trójkąt grubej siatki może wystać między wierzchołkami
  const S0 = skoraStala(skora), K = kosz.geometry.getAttribute("position"), pr: number[] = [];
  { const IXs = skora.geometry.getIndex(), nt = IXs ? IXs.count / 3 : S0.count / 3, vi = (t: number) => (IXs ? IXs.getX(t) : t), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < nt; t++) { a.fromBufferAttribute(S0, vi(t * 3)); b.fromBufferAttribute(S0, vi(t * 3 + 1)); c.fromBufferAttribute(S0, vi(t * 3 + 2)); if (Math.max(a.y, b.y, c.y) < 1.5 || Math.min(a.y, b.y, c.y) > 1.72) continue;
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, w = 1 - u - v; pr.push(a.x * u + b.x * v + c.x * w, a.y * u + b.y * v + c.y * w, a.z * u + b.z * v + c.z * w); } } }
  const S = new THREE.Float32BufferAttribute(pr, 3), wsz = Array.from({ length: S.count }, (_, i) => i);
  const nS = policz(S, wsz, (k) => d.prof[k][1][1] - 0.002), nB = policz(K, d.brzeg, () => 0);
  // „ząbki” górnego brzegu: największe odchylenie wysokości brzegu od średniej sąsiadów (m) — piła = widoczne zęby
  const gb = d.prof.map((p) => p[ZEWN + 1][1]);
  let zabki = 0; for (let k = 0; k < gb.length; k++) zabki = Math.max(zabki, Math.abs(gb[k] - (gb[(k + gb.length - 1) % gb.length] + gb[(k + 1) % gb.length]) / 2));
  return { skora: nS, brzeg: nB, kierunki: [...kier].sort((a, b) => a - b), zabki };
}
