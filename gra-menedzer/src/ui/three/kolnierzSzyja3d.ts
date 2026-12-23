// 2.1.18 (wymóg gracza 22.12: „kołnierzyk do szyi, bez rozcięcia — nigdy już”): PRAWDZIWY kołnierz 3D — ściągacz z grubością
// od brzegu dekoltu koszulki do szyi, dookoła, bez szpary między materiałem a skórą. Siatka koszulki kończy się nisko (szeroki
// dekolt), więc sam shader kołnierza (kolnierz3d) malował ściągacz na brzegu — szyja była odsłonięta. Tu: pierścień z danych
// siatek w pozie spoczynkowej (koszulka: najwyższy wierzchołek w każdym kierunku = brzeg dekoltu; skóra: promień szyi na
// wysokości górnej krawędzi), wagi skóry z najbliższych wierzchołków (porusza się z szyją i barkami), prążek w mapie normalnych.
// Jeden kształt dla wszystkich krojów (kroje różnią się kolorem, pasami i lamówką w shaderze — zawsze zamknięte pod szyją),
// każdy profil (słaby telefon też), każda postać w stroju: zawodnicy, bramkarze, sędziowie.
import * as THREE from "three";

/** Wysokość ściągacza ponad brzegiem dekoltu (m) i luz przy szyi (m). */
export const KOLNIERZ_SZYI = { wysokosc: 0.022, luz: 0.0025, grubosc: 0.0035, kierunki: 96 } as const;

type Dane = { geo: THREE.BufferGeometry };
const pamiec = new WeakMap<THREE.BufferGeometry, Dane | null>();

const naj = (P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, x: number, y: number, z: number, filtr?: (i: number) => boolean) => {
  let bi = -1, bd = 1e9;
  for (let i = 0; i < P.count; i++) { if (filtr && !filtr(i)) continue; const d = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  return bi;
};
const wygladz = (a: number[], n: number, it: number) => { for (let k = 0; k < it; k++) { const c = a.slice(); for (let i = 0; i < a.length; i++) { let s = 0; for (let j = -n; j <= n; j++) s += c[(i + j + a.length) % a.length]; a[i] = s / (2 * n + 1); } } };

/** Geometria kołnierza (poza spoczynkowa, układ modelu) — null, gdy siatki nie pozwalają (brak skóry szyi / dekoltu). */
export function geometriaKolnierzaSzyi(kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh): THREE.BufferGeometry | null {
  const zap = pamiec.get(kosz.geometry); if (zap !== undefined) return zap?.geo ?? null;
  const KP = kosz.geometry.getAttribute("position"), SP = skora.geometry.getAttribute("position");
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
  // szyja: promień skóry na wysokości górnej krawędzi (mediana w kierunku)
  const yT = yB.map((v) => v + KOLNIERZ_SZYI.wysokosc), rN: number[][] = Array.from({ length: NA }, () => []);
  for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i), r = Math.hypot(x - cx, z - cz); if (r > 0.1) continue; const k = kat(x, z); if (Math.abs(y - yT[k]) < 0.01) rN[k].push(r); }
  const rS = rN.map((a) => { if (!a.length) return -1; a.sort((p, q) => p - q); return a[Math.floor(a.length * 0.6)]; });
  if (rS.filter((v) => v > 0).length < NA / 3) { pamiec.set(kosz.geometry, null); return null; }
  pelne(rS, (v) => v <= 0); wygladz(rS, 2, 3);
  const { luz, grubosc } = KOLNIERZ_SZYI;
  // powierzchnie pod kołnierzem: koszulka tuż pod brzegiem (największy promień — pierś/barki) i skóra między brzegiem a szyją
  // (najwyższy punkt w połowie drogi — bark/kark wypukły ponad prostą stożka)
  const rKosz = new Array<number>(NA).fill(-1), ySk = new Array<number>(NA).fill(-1);
  for (let i = 0; i < KP.count; i++) { const x = KP.getX(i), y = KP.getY(i), z = KP.getZ(i), rr = Math.hypot(x - cx, z - cz); if (rr > 0.16) continue; const k = kat(x, z); if (y > yB[k] - 0.02 && y < yB[k] - 0.004 && rr > rKosz[k]) rKosz[k] = rr; }
  for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), y = SP.getY(i), z = SP.getZ(i), rr = Math.hypot(x - cx, z - cz); const k = kat(x, z); const rm = (Math.max(rB[k], rS[k]) + rS[k]) / 2; if (Math.abs(rr - rm) < 0.012 && y > ySk[k] && y < yT[k] + 0.03) ySk[k] = y; }
  pelne(rKosz, (v) => v <= 0); pelne(ySk, (v) => v < 0); wygladz(rKosz, 2, 2); wygladz(ySk, 2, 2);
  // przekrój (r, y) ściągacza: brzeg na koszulce → zewnętrzna ściana → zawinięty brzeg → wewnętrzna ściana (przy skórze)
  const przekroj = (k: number): [number, number, number][] => {
    const rb = Math.max(rB[k], rS[k] + luz), yb = yB[k], rn = rS[k] + luz, yt = yT[k], rk = Math.min(Math.max(rb, rKosz[k]), rb + 0.008); // 2.1.20: zakładka na koszulkę ≤ 4,5 mm, 4 mm pod brzegiem (ciało 4K: bark tuż pod brzegiem — bez „karczka” na barkach)
    const rm = (rb + rn) / 2, ym = Math.min(Math.max((yb + yt) / 2, ySk[k] + 0.003), yt - 0.004); // środek nad wypukłością barku/karku
    const yg = Math.max(yt, ym + 0.004);
    return [[Math.min(rk + 0.003, rb + 0.0045), yb - 0.004, 0], [rb + 0.0028, yb + 0.0015, 0.1], [rm + 0.0024, ym, 0.45], [rn + grubosc, yg - 0.003, 0.82], [rn + grubosc * 0.55, yg + 0.0012, 0.92], [rn, yg - 0.002, 1], [rn - 0.0005, yb + 0.002, 1]];
  };
  const NR = 7, poz: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [], zrodla: [boolean, number][] = [];
  const kostKosz = kosz.skeleton.bones, kostSkora = skora.skeleton.bones;
  const KSI = kosz.geometry.getAttribute("skinIndex"), KSW = kosz.geometry.getAttribute("skinWeight"), SSI = skora.geometry.getAttribute("skinIndex"), SSW = skora.geometry.getAttribute("skinWeight");
  for (let k = 0; k <= NA; k++) {
    const kk = k % NA, a = (kk / NA) * 2 * Math.PI - Math.PI, sx = Math.sin(a), sz = Math.cos(a), pr = przekroj(kk);
    for (let j = 0; j < NR; j++) {
      const [r, y, v] = pr[j], x = cx + sx * r, z = cz + sz * r; poz.push(x, y, z); uv.push(k / NA, v);
      // wagi: dół z koszulki (barki), góra ze skóry szyi — z najbliższego wierzchołka; indeksy kości skóry przepisane na szkielet koszulki
      const zKosz = j <= 1 || j === NR - 1, P = zKosz ? KP : SP, I = zKosz ? KSI : SSI, W = zKosz ? KSW : SSW;
      const vi = naj(P, x, y, z, zKosz ? undefined : (i) => Math.abs(SP.getY(i) - y) < 0.02); zrodla.push([zKosz, vi]);
      for (let c = 0; c < 4; c++) { const b = vi >= 0 ? I.getComponent(vi, c) : 0, w = vi >= 0 ? W.getComponent(vi, c) : c === 0 ? 1 : 0; const bi = zKosz ? b : Math.max(0, kostKosz.indexOf(kostSkora[b])); si.push(bi); sw.push(w); }
    }
  }
  for (let k = 0; k < NA; k++) for (let j = 0; j < NR - 1; j++) { const a = k * NR + j, b = (k + 1) * NR + j; ind.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(ind); g.computeVertexNormals(); g.computeBoundingSphere();
  // 2.1.20 (sesja 5): morfy budowy, wieku i szyi z tych samych wierzchołków co wagi — kołnierz idzie za koszulką i szyją osoby
  // (tusza, starszy wiek, mięśnie: inaczej pierścień zostawał w kształcie spoczynkowym i pod nim prześwitywała skóra)
  const nazwy: string[] = [], morfy: THREE.BufferAttribute[] = [];
  const dK = kosz.morphTargetDictionary ?? {}, dS = skora.morphTargetDictionary ?? {}, mK = kosz.geometry.morphAttributes.position ?? [], mS = skora.geometry.morphAttributes.position ?? [];
  for (const [nm, ik] of Object.entries(dK)) {
    if (nm.startsWith("e_") || dS[nm] == null || !mK[ik] || !mS[dS[nm]]) continue;
    const aK = mK[ik], aS = mS[dS[nm]], d = new Float32Array(zrodla.length * 3); let maks = 0;
    zrodla.forEach(([zk, vi], i) => { if (vi < 0) return; const a = zk ? aK : aS; for (let c = 0; c < 3; c++) { const v = a.getComponent(vi, c); d[i * 3 + c] = v; maks = Math.max(maks, Math.abs(v)); } });
    if (maks > 1e-5) { nazwy.push(nm); morfy.push(new THREE.Float32BufferAttribute(d, 3)); }
  }
  if (morfy.length) { g.morphAttributes.position = morfy; g.morphTargetsRelative = kosz.geometry.morphTargetsRelative; g.userData.morfy = nazwy; }
  pamiec.set(kosz.geometry, { geo: g });
  return g;
}

let mapaPrazka: THREE.CanvasTexture | null = null;
/** Mapa normalnych prążka 1×1 (ściągacz: ~150 prążków dookoła szyi, poziome nitki brzegu). */
function prazek(): THREE.Texture | null {
  if (mapaPrazka || typeof document === "undefined") return mapaPrazka;
  const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d")!;
  const im = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const nx = Math.sin((x / 64) * 2 * Math.PI * 4) * 0.55, i = (y * 64 + x) * 4; im.data[i] = 128 + nx * 127; im.data[i + 1] = 128; im.data[i + 2] = 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  mapaPrazka = new THREE.CanvasTexture(c); mapaPrazka.wrapS = mapaPrazka.wrapT = THREE.RepeatWrapping; mapaPrazka.repeat.set(38, 1); mapaPrazka.anisotropy = 8;
  return mapaPrazka;
}

/** Dokłada kołnierz 3D do postaci (raz). `kolor` — uniform koloru kołnierza z materiału koszulki (czytany co klatkę). */
export function dodajKolnierzSzyi(g: THREE.Object3D, kosz: THREE.SkinnedMesh, skora: THREE.SkinnedMesh, kolor: { value: THREE.Color }, lekka: boolean): THREE.SkinnedMesh | null {
  if (g.getObjectByName("kolnierzSzyi2118")) return null;
  const geo = geometriaKolnierzaSzyi(kosz, skora); if (!geo) return null;
  const m = lekka ? new THREE.MeshLambertMaterial({ color: kolor.value.clone() }) : new THREE.MeshStandardMaterial({ color: kolor.value.clone(), roughness: 0.86, metalness: 0, normalMap: prazek(), normalScale: new THREE.Vector2(0.9, 0.9) });
  m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  const sm = new THREE.SkinnedMesh(geo, m); sm.name = "kolnierzSzyi2118"; sm.userData.czesc = "KolnierzSzyi";
  sm.bind(kosz.skeleton, kosz.bindMatrix); sm.frustumCulled = kosz.frustumCulled; if (kosz.boundingSphere) sm.boundingSphere = kosz.boundingSphere.clone();
  sm.castShadow = false; sm.receiveShadow = false;
  const nazwy = (geo.userData.morfy as string[] | undefined) ?? [];
  if (nazwy.length) { sm.morphTargetDictionary = Object.fromEntries(nazwy.map((n, i) => [n, i])); sm.morphTargetInfluences = new Array(nazwy.length).fill(0); }
  sm.onBeforeRender = () => { (m.color as THREE.Color).copy(kolor.value);
    if (nazwy.length) { const d = kosz.morphTargetDictionary, w = kosz.morphTargetInfluences, inf = sm.morphTargetInfluences!; if (d && w) for (let i = 0; i < nazwy.length; i++) { const j = d[nazwy[i]]; inf[i] = j != null ? w[j] : 0; } } }; // wpływy z koszulki po nazwie (sylwetka, wiek)
  kosz.parent?.add(sm);
  return sm;
}
