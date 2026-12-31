// 2.1.26 [postac] (sesja 5, 25.12): poziomy szczegółu DZIECKA z eskorty (osoby3d.postacDziecka) — wzorem LOD postaci 4K
// (pilkarzModel.ustawLod 0/1/2), ale z własnym planem średnim, bo w przedmeczu dzieci są w ujęciach bliskich (tunel, wyjście,
// szpaler), a scena (MeczGrany3D.lodyPostaci, S4) daje im najwyżej plan średni. Dawny plan średni 4K na dziecku: twarz z rzadkiej
// siatki bez oczu i krótki biały rękaw (kolory wierzchołków liczone przed kurtką), czyli wygląd inny niż w planie bliskim.
//   0 bliski  — pełna postać (bez zmian),
//   1 średni  — dziecko duże w kadrze (≥ PROG_TWARZY px): głowa z planu bliskiego (skóra twarzy z morfami i shaderem twarzy, oczy,
//               rogówka, rzęsy, kołnierz, karty włosów, czapka) + JEDNA siatka ciała (geometria LOD 1 postaci 4K bez głowy, morfy
//               budowy wpieczone, kolory po kurtce; skóra i strój — dwie grupy jednej siatki, ten sam szkielet); mniejsze w kadrze —
//               JEDNA siatka (LOD 1 z głową + czapka o małej liczbie trójkątów skórowana do kości głowy). Przełącza hak onBeforeRender,
//   2 daleki  — JEDNA siatka (LOD 2 postaci 4K z głową + czapka o małej liczbie trójkątów przypięta do kości głowy w tej siatce).
// Siatki planów 1–2 budowane leniwie (pierwsze ustawLod > 0 — morfy budowy osoby już ustawione), współdzielony szkielet.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";
import { ustawLod } from "./pilkarzModel";

/** Plan średni z twarzą planu bliskiego, gdy dziecko ma na ekranie ≥ tylu pikseli wysokości (próg planu bliskiego dorosłych
 *  w MeczGrany3D.lodyPostaci, liczony z prawdziwego wzrostu dziecka); niżej — jedna siatka ciała z głową LOD 1 i czapką. */
export const PROG_TWARZY = 160;

/** Granica głowy (y w pozie spoczynkowej modelu, przed skalą dziecka): skóra planu bliskiego od niej w górę (szyja pod kołnierzem
 *  od 1,58 m), ciało planu średniego — trójkąty, które choć jednym wierzchołkiem schodzą poniżej (zakładka 2,5 cm pod kołnierzem). */
export const GLOWA_DZIECKA = { skora: 1.555, cialo: 1.58 } as const;
/** Części głowy planu bliskiego, które zostają na planie średnim (reszta głowy — tylko plan bliski). */
const GLOWA_L1 = new Set(["Skora", "Oczy", "Rogowka", "Rzesy", "WlosyKarty", "CzapkaZimowa", "KolnierzSzyi"]);

const indeksyGlowy = new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>();
/** 2.1.26: JEDNA geometria głowy na siatkę źródłową (wspólna dla całej eskorty). Osobna dla każdego dziecka dawała 22 tekstury morfów
 *  po ~7,5 MB (165 MB pamięci karty; zgłoszenie gracza 25.12: Safari na iPhonie zamykało mecz 3D). */
const geoGlowyWspolna = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Geometria skóry planu bliskiego tylko z głową i szyją (te same atrybuty i morfy, własny indeks). */
function geoGlowy(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const gotowa = geoGlowyWspolna.get(g); if (gotowa) return gotowa;
  let ix = indeksyGlowy.get(g);
  if (!ix) {
    const I = g.getIndex()!, P = g.getAttribute("position"), wy: number[] = [];
    for (let t = 0; t + 2 < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (P.getY(a) > GLOWA_DZIECKA.skora || P.getY(b) > GLOWA_DZIECKA.skora || P.getY(c) > GLOWA_DZIECKA.skora) wy.push(a, b, c); }
    ix = new THREE.BufferAttribute(P.count > 65535 ? Uint32Array.from(wy) : Uint16Array.from(wy), 1); indeksyGlowy.set(g, ix);
  }
  const h = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]);
  for (const k of Object.keys(g.morphAttributes)) h.morphAttributes[k] = g.morphAttributes[k];
  h.morphTargetsRelative = g.morphTargetsRelative; h.setIndex(ix); h.boundingSphere = g.boundingSphere; h.userData = { ...g.userData, glowaDziecka: true }; geoGlowyWspolna.set(g, h); return h;
}

interface Czesc { /** kolor tkaniny na siatce skóry (rgb, 1) i położenie spoczynkowe — atrybuty shadera skóry dalszych planów (pilkarzModel.tkaninaNaSkorzeLod): bez nich skóra dziecka była czarna */ tk: number[]; sp: number[]; /** wierzchołki bryły włosów */ wl: number[]; pos: number[]; nor: number[]; uv: number[]; si: number[]; sw: number[]; kol: number[]; wz: number[]; idx: number[] }
const nowa = (): Czesc => ({ tk: [], sp: [], wl: [], pos: [], nor: [], uv: [], si: [], sw: [], kol: [], wz: [], idx: [] });
const _v = new THREE.Vector3(), _n = new THREE.Vector3();
/** Dopisuje siatkę LOD 4K do części: pozycje z wpieczonymi morfami (budowa osoby), trójkąty wg filtra, kolor wierzchołka (nadpis). */
function dopisz(c: Czesc, sm: THREE.SkinnedMesh, filtr: (y: number[], n: number[]) => boolean, kolor?: (n: number, k: THREE.Color) => boolean, bezBryly = true) {
  const g = sm.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), U = g.getAttribute("uv"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight");
  const K = g.getAttribute("color"), WZ = g.getAttribute("aWzorL"), NR = g.getAttribute("_czesc"), TK = g.getAttribute("aTkan"), SP = g.getAttribute("aSpo"), I = (!bezBryly ? undefined : (sm.userData.indeksPelny as THREE.BufferAttribute | undefined)) ?? g.getIndex()!; /* 2.2.0: kurtka z bryły (odziez3d) wycina z tej siatki tułów i ręce — tu są potrzebne, pomalowane na kolor kurtki; bez nich zimą dziecko nie miało z daleka tułowia */
  const mp = g.morphAttributes.position ?? [], wpl = sm.morphTargetInfluences ?? [], rel = g.morphTargetsRelative, aktywne: number[] = [];
  for (let j = 0; j < mp.length; j++) if (Math.abs(wpl[j] ?? 0) > 1e-4) aktywne.push(j);
  const mapa = new Map<number, number>(), k = new THREE.Color();
  const wierzch = (i: number) => {
    let o = mapa.get(i); if (o !== undefined) return o; o = c.pos.length / 3; mapa.set(i, o);
    _v.fromBufferAttribute(P, i); const b = _v.clone();
    for (const j of aktywne) { const w = wpl[j], m = mp[j]; if (rel) _v.addScaledVector(_n.fromBufferAttribute(m, i), w); else _v.addScaledVector(_n.fromBufferAttribute(m, i).sub(b), w); }
    c.pos.push(_v.x, _v.y, _v.z); c.nor.push(N.getX(i), N.getY(i), N.getZ(i)); c.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    for (let q = 0; q < 4; q++) { c.si.push(SI.getComponent(i, q)); c.sw.push(SW.getComponent(i, q)); }
    k.setRGB(K ? K.getX(i) : 1, K ? K.getY(i) : 1, K ? K.getZ(i) : 1); const nad = kolor?.(NR ? Math.round(NR.getX(i)) : 0, k); c.kol.push(k.r, k.g, k.b); c.wz.push(!nad && WZ ? WZ.getX(i) : 0); // nadpisany kolor — bez wzoru koszulki
    if (nad && TK) c.tk.push(k.r / 1.45, k.g / 1.45, k.b / 1.45, 1); else if (TK) c.tk.push(TK.getX(i), TK.getY(i), TK.getZ(i), TK.getW(i)); else c.tk.push(0, 0, 0, 0); /* 1,45 — jak kKom niżej */ c.sp.push(...(SP ? [SP.getX(i), SP.getY(i), SP.getZ(i)] : [b.x, b.y, b.z])); if (NR && Math.round(NR.getX(i)) === 9) c.wl.push(o);
    return o;
  };
  for (let t = 0; t + 2 < I.count; t += 3) {
    const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2);
    if (!filtr([P.getY(a), P.getY(b), P.getY(d)], NR ? [Math.round(NR.getX(a)), Math.round(NR.getX(b)), Math.round(NR.getX(d))] : [0, 0, 0])) continue;
    c.idx.push(wierzch(a), wierzch(b), wierzch(d));
  }
}
/** Czapka zimowa (siatka przypięta do kości głowy) w małej liczbie trójkątów, jako wierzchołki skórowane do kości głowy. */
function dopiszCzapke(c: Czesc, czapka: THREE.Mesh, sm: THREE.SkinnedMesh, glowaIx: number, kolor: THREE.Color) {
  const g = czapka.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), WR = 18, NAZ = (P.count - WR) / (WR + 1), W = NAZ + 1;
  if (!Number.isInteger(NAZ) || NAZ < 8) return; // inny układ kopuły (karty.czapkaZimowaGlowy) — bez czapki z daleka
  const kosc = sm.skeleton.bones[glowaIx]; kosc.updateWorldMatrix(true, false); czapka.updateWorldMatrix(true, false);
  // wierzchołek w układzie siatki (poza spoczynkowa): bindMatrix⁻¹ · boneInverse⁻¹ · (głowa⁻¹ · czapka) — tryb „attached”: świat = kość · boneInverse · bindMatrix · v — przy skórowaniu
  // kość głowy daje z powrotem dokładnie bieżące położenie czapki (także ze skalą głowy dziecka)
  const M = new THREE.Matrix4().copy(kosc.matrixWorld).invert().multiply(czapka.matrixWorld).premultiply(sm.skeleton.boneInverses[glowaIx].clone().invert()).premultiply(sm.bindMatrix.clone().invert());
  const Nm = new THREE.Matrix3().getNormalMatrix(M), krok = Math.max(1, Math.round(NAZ / 24)), kol: number[] = []; for (let a = 0; a <= NAZ; a += krok) kol.push(a); if (kol[kol.length - 1] !== NAZ) kol.push(NAZ);
  const rzedy = [1, 4, 6, 8, 10, 12, 14, 16, 17], baza = c.pos.length / 3, otok = new THREE.Color(kolor).multiplyScalar(0.8);
  const push = (i: number, k: THREE.Color) => { _v.fromBufferAttribute(P, i).applyMatrix4(M); _n.fromBufferAttribute(N, i).applyMatrix3(Nm).normalize();
    c.pos.push(_v.x, _v.y, _v.z); c.nor.push(_n.x, _n.y, _n.z); c.uv.push(0, 0); c.si.push(glowaIx, 0, 0, 0); c.sw.push(1, 0, 0, 0); c.kol.push(k.r, k.g, k.b); c.wz.push(0); c.tk.push(0, 0, 0, 0); c.sp.push(_v.x, _v.y, _v.z); };
  for (const r of rzedy) for (const a of kol) push(r * W + a, r <= 4 ? otok : kolor);
  const top = c.pos.length / 3; push(WR * W, kolor); const nk = kol.length;
  for (let w = 0; w + 1 < rzedy.length; w++) for (let a = 0; a + 1 < nk; a++) { const i0 = baza + w * nk + a, i1 = i0 + 1; c.idx.push(i0, i1, i0 + nk, i1, i1 + nk, i0 + nk); }
  const ost = baza + (rzedy.length - 1) * nk; for (let a = 0; a + 1 < nk; a++) c.idx.push(ost + a, ost + a + 1, top);
}
/** Jedna geometria z dwóch części (grupa 0 — skóra, grupa 1 — strój), atrybuty jak siatki LOD 4K, bez morfów. */
function scal(sk: Czesc, st: Czesc, wzor: boolean): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n0 = sk.pos.length / 3, F = (a: number[], b: number[]) => Float32Array.from([...a, ...b]);
  g.setAttribute("position", new THREE.BufferAttribute(F(sk.pos, st.pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(F(sk.nor, st.nor), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(F(sk.uv, st.uv), 2)); g.setAttribute("color", new THREE.BufferAttribute(F(sk.kol, st.kol), 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(Uint16Array.from([...sk.si, ...st.si]), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(F(sk.sw, st.sw), 4));
  g.setAttribute("aTkan", new THREE.BufferAttribute(F(sk.tk, st.tk), 4)); g.setAttribute("aSpo", new THREE.BufferAttribute(F(sk.sp, st.sp), 3));
  if (wzor) g.setAttribute("aWzorL", new THREE.BufferAttribute(F(sk.wz, st.wz), 1));
  const idx = [...sk.idx, ...st.idx.map((i) => i + n0)]; g.setIndex(new THREE.BufferAttribute((n0 + st.pos.length / 3) > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1));
  g.addGroup(0, sk.idx.length, 0); g.addGroup(sk.idx.length, st.idx.length, 1); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return g;
}

export interface OpcjeLodDziecka { /** kolor kurtki (nalozWierzch) — tułów i oba odcinki rękawa na planach 1–2 */ kurtka?: string; /** kolor czapki zimowej (null — bez) */ czapka?: string | null }
/** Ustawia na postaci dziecka poziomy LOD (budowa siatek 1–2 przy pierwszym użyciu). Wołać po kurtce i czapce. */
export function lodDziecka(p: Postac, o: OpcjeLodDziecka): void {
  const r = p.rig; if (!r) return;
  const lod4k: Record<string, THREE.SkinnedMesh> = {}, czesci: THREE.Mesh[] = [];
  r.korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; const cz = m.userData.czesc as string | undefined, l = m.userData.lod as number | undefined;
    if ((cz === "SkoraLod" || cz === "StrojLod") && (l === 1 || l === 2)) lod4k[`${cz}${l}`] = m; else if (cz) czesci.push(m); });
  if (!lod4k.SkoraLod1 || !lod4k.StrojLod1 || !lod4k.SkoraLod2 || !lod4k.StrojLod2) return; // model bez poziomów 4K — zwykły ustawLod
  const skoraL0 = czesci.find((m) => m.userData.czesc === "Skora");
  // plan bliski: wszystko; plan średni z twarzą („T”): części głowy planu bliskiego (skóra — sama głowa i szyja, „glowa”)
  for (const m of czesci) {
    const cz = m.userData.czesc as string;
    const dlugie = cz === "WlosyKarty" && !!m.userData.dalekoTez; // 2.2.0: kucyk, warkocz i loki także z daleka — ta sama osoba
    m.userData.lodyDziecka = dlugie ? [true, true, true] : !GLOWA_L1.has(cz) ? [true, false, false] : m === skoraL0 ? [true, "glowa", false] : [true, "T", false];
    if (cz === "CzapkaZimowa") delete m.userData.wszystkieLod; // poza planem z twarzą czapka w siatce ciała
    m.traverse((x) => { if (x !== m && (x as THREE.Mesh).isMesh && !x.userData.czesc) x.userData.lodyDziecka = m.userData.lodyDziecka; }); // rdzeń kart włosów itp.
  }
  // 2.2.0: kurtka zimowa jako bryła zostaje także na planie średnim z twarzą (karczek w drugiej barwie, spodnie pod nią nie przebijają); mniejsze plany — kolor kurtki na siatce ciała
  const bryla = czesci.filter((m) => m.userData.czesc === "Odziez"); for (const m of bryla) m.userData.lodyDziecka = [true, "T", false];
  const czapka = czesci.find((m) => m.userData.czesc === "CzapkaZimowa");
  for (const m of Object.values(lod4k)) m.userData.lodyDziecka = [false, false, false];
  const g = p.g; g.userData.lodTwarz = true;
  let gotowe = false;
  g.userData.lodDziecka = () => {
    if (gotowe) return; gotowe = true;
    const glowaIx = lod4k.SkoraLod1.skeleton.bones.findIndex((b) => b === r.kosci.head);
    const kKurtki = o.kurtka ? new THREE.Color(o.kurtka) : null, kKom = kKurtki ? kKurtki.clone().multiplyScalar(1.45) : null; // ×1,45: tekstura skóry LOD ≈ 0,7 (jak pilkarzModel)
    const zKurtka = (n: number, k: THREE.Color) => { if (!kKurtki || n !== 4) return false; k.copy(kKurtki); return true; }, zKurtkaSk = (n: number, k: THREE.Color) => { if (!kKom || n !== 1) return false; k.copy(kKom); return true; };
    const wzor = !!lod4k.StrojLod1.geometry.getAttribute("aWzorL");
    // przełącznik twarzy na planie średnim: wysokość dziecka na ekranie (piksele bufora) — ten sam próg co plan bliski dorosłych w scenie
    const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _r = new THREE.Vector2();
    const hak = (rd: THREE.WebGLRenderer, _sc: THREE.Scene, cam: THREE.Camera) => {
      if (g.userData.lodAkt !== 1 || !(cam as THREE.PerspectiveCamera).isPerspectiveCamera) return;
      const d = Math.max(0.3, g.getWorldPosition(_p).distanceTo(cam.position)), px = 1.8 * g.getWorldScale(_s).y * cam.projectionMatrix.elements[5] * rd.getDrawingBufferSize(_r).y / (2 * d);
      const t = !!g.userData.lodTwarz, nowy = t ? px >= PROG_TWARZY / 1.15 : px >= PROG_TWARZY * 1.15;
      if (nowy !== t) { g.userData.lodTwarz = nowy; ustawLod(g, 1); }
    };
    const wlosy: (() => void)[] = []; r.korzen.userData.poMapieTwarzy = () => { for (const f of wlosy.splice(0)) f(); };
    for (const [l, wariant] of [[1, "T"], [1, "C"], [2, ""]] as const) {
      const sk = nowa(), st = nowa(), SL = lod4k[`SkoraLod${l}`], TL = lod4k[`StrojLod${l}`], zGlowa = wariant !== "T", bb = zGlowa || !bryla.length, zCzapka = zGlowa && !!o.czapka && !!czapka && glowaIx >= 0;
      // plan średni z twarzą — bez głowy (jest z planu bliskiego): zostaje trójkąt, który choć jednym wierzchołkiem schodzi pod granicę, i strój
      const bezGlowy = (y: number[], n: number[]) => zGlowa || n.every((q) => q === 4) || y.some((q) => q <= GLOWA_DZIECKA.cialo);
      // kurtka: przedramię (część 1 siatki skóry) w grupie stroju — kolor kurtki bez tekstury skóry (inaczej rękaw ciemniał)
      const rekaw = (n: number[]) => !!kKurtki && n.every((q) => q === 1);
      dopisz(sk, SL, (y, n) => bezGlowy(y, n) && !rekaw(n), zKurtkaSk, bb); if (kKurtki) dopisz(st, SL, (_y, n) => rekaw(n), (_n, k) => { k.copy(kKurtki); return true; }, bb);
      dopisz(st, TL, (y, n) => bezGlowy(y, n) && !(zCzapka && n.every((q) => q === 9)), zKurtka, bb); // włosy malowane pod czapką — bez nich
      if (zCzapka) dopiszCzapke(st, czapka!, TL, glowaIx, new THREE.Color(o.czapka!));
      const m = new THREE.SkinnedMesh(scal(sk, st, wzor), [SL.material as THREE.Material, TL.material as THREE.Material]);
      m.name = `dzieckoLod${l}${wariant}`; m.bind(SL.skeleton, SL.bindMatrix); m.bindMode = SL.bindMode;
      m.userData = { czesc: "DzieckoLod", lodyDziecka: l === 2 ? [false, false, true] : [false, wariant, false], wlasnaLod: true };
      // haczyk miksera siatki dorosłego (pilkarzModel): dokładane później siatki dziecka go nie miały i na planie dalekim stało z rozłożonymi rękami
      const miks = SL.onBeforeRender; m.onBeforeRender = function (this: THREE.Object3D, ...a: Parameters<THREE.Object3D["onBeforeRender"]>) { miks.apply(this, a); if (l === 1) hak(a[0], a[1], a[2]); };
      if (zGlowa) { for (const b of SL.children.filter((x) => x.name === "krokMapyTwarzy")) { b.userData.lodyDziecka = m.userData.lodyDziecka; b.userData.wlasnaLod = true; b.visible = false; m.add(b); } const poz = m.geometry.getAttribute("position") as THREE.BufferAttribute, nrm = m.geometry.getAttribute("normal"), n0 = sk.pos.length / 3; if (!zCzapka) wlosy.push(() => { for (const w of st.wl) { const i = n0 + w; poz.setXYZ(i, poz.getX(i) - nrm.getX(i) * 0.02, poz.getY(i) - nrm.getY(i) * 0.02, poz.getZ(i) - nrm.getZ(i) * 0.02); } poz.needsUpdate = true; }); } // twarz z mapy osoby (wypiekTwarzy): po wypaleniu kanciasta bryła włosów chowa się w czaszce, jak u dorosłych
      m.castShadow = SL.castShadow; m.receiveShadow = false; m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); m.visible = false;
      SL.parent!.add(m);
    }
    for (const m of Object.values(lod4k)) m.removeFromParent();
    if (skoraL0) skoraL0.userData.geoGlowy = geoGlowy(skoraL0.geometry);
  };
}
