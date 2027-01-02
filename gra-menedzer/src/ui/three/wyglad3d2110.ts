// Łatka 2.1.10 — wygląd i sprzęt z kreatora na modelu 3D (woła sprzet3d.nalozSprzetOsoby — mecz, szatnia, rozmowy, prezentacja,
// zdjęcie drużyny, ceremonie, podgląd 360° kreatora). Wszystko GEOMETRIA na kościach / ze skórowaniem siatki (działa tak samo
// w WebGL, trybie lekkim i w WebGPU — luki 2.1.8: getry nad kolano, tejpy i opaski na skórze, opaska na ramię poza meczem):
//   • plaster na nosie — wygięty pasek na grzbiecie nosa (czubek nosa z siatki skóry), przypięty do kości głowy;
//   • opaska na włosy — pas DOPASOWANY do obrysu głowy (promień w 36 kątach z siatki skóry + grubość włosów): bez „ząbków”
//     skóry czoła przebijających opaskę (dawny walec był za mały z przodu);
//   • fryzura meczowa — gumka (kucyk), kok, warkoczyki — w kolorze włosów, z gumką;
//   • getry nad kolano — rękaw getra na udzie (przekroje co 2 cm z obrysu skóry), wyraźnie wyżej niż „do kolana”, ściągacz na górze;
//   • opaska na ramię (czarna / w barwach) — pas na rękawie koszulki, gdy scena nie ma tekstury projektu (szatnia, zdjęcie drużyny);
//   • tejp palców — taśma wokół DWÓCH palców razem (środkowy + serdeczny, „buddy taping”) w dwóch miejscach, nie wokół całej dłoni;
//   • tejp nadgarstków i opaska na nadgarstku — pierścienie zamiast farby na skórze (widać też w WebGPU);
//   • tatuaże na łydce i szyi — naklejka cylindryczna na skórze (ten sam generator wzorów co przedramiona: tatuaze3d).
import * as THREE from "three";
import { KATY, ksztaltTulei, ochraniaczKolana3d, ochraniaczLokcia3d, trojkatyKonczyny, Tuleja } from "./tuleja3d";
import { malowanaOpaska, uniformOpaski, zdejmijMalowana } from "./bielizna3d";
import { DOPAS_S, DOPAS_T, glowaKart4k, wagiTozsamosci, przyczepDoGlowy, siatkaOpaskiModelu } from "./wlosy/wlosyModelu"; // 2.1.13: opaska na włosy jak na portrecie
import { BRZEG_GETRA_Y, type Rig } from "./pilkarzModel";
import { profil, materialPierscienia, type UniformyOpaski } from "./opaski3d"; // 2.1.14: frotki i bandaże — ten sam pierścień i rysunek co opaski na ochraniaczach
import { teksturaNapisuMarki } from "./teksturaLogo";
import { opaskaNaRekaw } from "../../engine/generatorNaszywek/rekawy";
import { projektOpaskiKlubowej, tonWTon, type DruzynaOpaski, type ZnakWodnyOpaski } from "../../engine/generatorBrandinguLig/opaskaKlubowa"; // 2.1.18: opaski klubowe
import { herbWodny, kluczZnakowOpaski, koloryTla, pierwszyPlan, tloOpaski, wczytajZnakiOpaski, wariantOpaski, type WariantOpaski, type ObrazyOpaski, type PomiarPlanu, type UkladOpaski, type ZnakiOpaski } from "./opaskaZnaki"; // G41: herb i znak rozgrywek na opasce
import { dostosujTeksture, zrodlo4k } from "../jakosc4k/tekstury3d"; import { naTelefonie } from "../jakosc4k/pamiecKarty"; // 2.1.18: tekstury opasek przez potok 4K // 2.1.15: opaska kapitana zawsze kontrastowa do rękawa (ten sam generator co nadruk)
import { KOLUMNY } from "./wlosy/karty";
import { skompresuj } from "../jakosc4k/kompresjaNaKarcie"; import { naSrednim } from "./sredniPamiec";
import type { FryzuraMeczowa, PlasterNosa } from "../../engine/wygladDodatki";

type V3 = THREE.Vector3;
export const czesciSiatki = (rig: Rig, nazwy: string[]) => { const o: THREE.SkinnedMesh[] = []; rig.korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isMesh && nazwy.includes(m.userData.czesc)) o.push(m); }); return o; };

// ——— głowa: obrys z siatki skóry (poza spoczynkowa, układ korzenia) ———
interface Glowa { top: number; cx: number; cz: number; przod: number; tyl: number; nos: V3 | null; profil: (y: number, nach: number, maks?: boolean) => number[] }
/** Pozycje siatki z morfami twarzy tej osoby (kształt głowy z kreatora / DNA) — tak, jak siatka jest rysowana. */
function pozycjeZMorfami(m: THREE.Mesh): THREE.BufferAttribute {
  const P = m.geometry.getAttribute("position") as THREE.BufferAttribute, M = m.geometry.morphAttributes.position, w = m.morphTargetInfluences;
  if (!M?.length || !w?.some((x) => x)) return P;
  const out = new Float32Array(P.array.length); out.set(P.array as Float32Array);
  const wzgl = m.geometry.morphTargetsRelative;
  M.forEach((a, j) => { const k = w[j]; if (!k) return; const arr = a.array as Float32Array; for (let i = 0; i < out.length; i++) out[i] += k * (wzgl ? arr[i] : arr[i] - (P.array as Float32Array)[i]); });
  return new THREE.BufferAttribute(out, 3);
}
/** Obrys głowy z siatki skóry (twarz, nos) + włosów (tył i boki czaszki — skóra modelu jest pod włosami otwarta). */
/** `dodatkowe` — czapka włosów (twarda powierzchnia), `karty` — pasma fryzury: opaska je dociska (40. percentyl promienia, nie skrajne pasma). */
function glowaZSiatki(P: THREE.BufferAttribute, dodatkowe: THREE.BufferAttribute[] = [], karty: THREE.BufferAttribute | null = null): Glowa | null {
  if (!P) return null;
  const zrodla = [P, ...dodatkowe];
  let top = -9; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); if (Math.abs(x) < 0.12 && y > top) top = y; }
  if (top < 1.2) return null;
  // środek czaszki: połowa rozpiętości (skóra + włosy) w pasie nad oczami
  let x0 = 9, x1 = -9, przod = -9, tyl = 9;
  for (const Q of zrodla) for (let i = 0; i < Q.count; i++) { const y = Q.getY(i), x = Q.getX(i), z = Q.getZ(i); if (y < top - 0.085 || y > top - 0.04 || Math.abs(x) > 0.13) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); przod = Math.max(przod, z); tyl = Math.min(tyl, z); }
  if (x0 > x1) return null;
  const cx = (x0 + x1) / 2, cz = (przod + tyl) / 2;
  // nos: najdalej wysunięty punkt twarzy blisko osi (poniżej oczu)
  let nos: V3 | null = null; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y < top - 0.2 || y > top - 0.1 || Math.abs(x - cx) > 0.012) continue; if (!nos || z > nos.z) nos = new THREE.Vector3(x, y, z); }
  const NK = 36;
  const profil = (yc: number, nach: number, maks = false) => { const R = new Array<number>(NK).fill(0);
    for (const Q of zrodla) for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i); if (Math.abs(x) > 0.14 || Math.abs(y - (yc + nach * (z - cz))) > 0.014) continue; const a = Math.atan2(z - cz, x - cx), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK; R[k] = Math.max(R[k], Math.hypot(x - cx, z - cz)); }
    if (karty) { const L: number[][] = Array.from({ length: NK }, () => []);
      for (let i = 0; i < karty.count; i++) { const x = karty.getX(i), y = karty.getY(i), z = karty.getZ(i); if (Math.abs(x) > 0.16 || Math.abs(y - (yc + nach * (z - cz))) > 0.012) continue; const a = Math.atan2(z - cz, x - cx), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK; L[k].push(Math.hypot(x - cx, z - cz)); }
      let S = L.map((l) => { if (l.length < 4) return 0; l.sort((p, q) => p - q); return l[maks ? l.length - 1 : Math.floor(l.length * 0.65)]; });
      for (let k = 0; k < NK; k++) if (!S[k]) { let a = k, b = k, n = 0; while (!S[a] && n++ < NK) a = (a + NK - 1) % NK; n = 0; while (!S[b] && n++ < NK) b = (b + 1) % NK; S[k] = (S[a] + S[b]) / 2; }
      for (let it = 0; it < 3; it++) S = S.map((_, k) => (S[(k + NK - 2) % NK] + 2 * S[(k + NK - 1) % NK] + 3 * S[k] + 2 * S[(k + 1) % NK] + S[(k + 2) % NK]) / 9); // gładki docisk, bez „ząbków” pasm
      for (let k = 0; k < NK; k++) R[k] = Math.max(R[k], S[k]); }
    for (let k = 0; k < NK; k++) if (!R[k]) { let a = k, b = k, n = 0; while (!R[a] && n++ < NK) a = (a + NK - 1) % NK; n = 0; while (!R[b] && n++ < NK) b = (b + 1) % NK; R[k] = (R[a] + R[b]) / 2 || 0.09; }
    return R.map((_, k) => Math.max(R[k], (R[(k + NK - 1) % NK] + 2 * R[k] + R[(k + 1) % NK]) / 4)); }; // wygładzenie bez wchodzenia w włosy
  return { top, cx, cz, przod, tyl, nos, profil };
}
/** Fryzura z kart włosów („wlosyKarty” przy kości głowy — prawdziwy obrys włosów) w układzie spoczynkowym siatki. */
function kartyWlosowSpoczynek(rig: Rig, sk: THREE.SkinnedMesh): THREE.BufferAttribute | null {
  const glowa = rig.kosci.head, karty = glowa?.getObjectByName("wlosyKarty") as THREE.Mesh | undefined;
  if (!glowa || !karty?.isMesh || karty.parent !== glowa || !sk.isSkinnedMesh) return null;
  const ik = sk.skeleton.bones.indexOf(glowa as THREE.Bone); if (ik < 0) return null;
  karty.updateMatrix(); const M = sk.skeleton.boneInverses[ik].clone().multiply(sk.bindMatrix).invert().multiply(karty.matrix);
  const P = karty.geometry.getAttribute("position"); if (!P) return null;
  const out = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); out[3 * i] = v.x; out[3 * i + 1] = v.y; out[3 * i + 2] = v.z; }
  return new THREE.BufferAttribute(out, 3);
}
export function glowaRig(rig: Rig): Glowa | null {
  const s = czesciSiatki(rig, ["Skora"])[0], w = czesciSiatki(rig, ["Wlosy"])[0]; if (!s) return null;
  return glowaZSiatki(pozycjeZMorfami(s), w ? [pozycjeZMorfami(w)] : [], kartyWlosowSpoczynek(rig, s));
}

/** Obiekt zbudowany w układzie korzenia (poza spoczynkowa) → przypięty do kości (idzie za głową / ręką). */
export function przypnij(rig: Rig, kosc: THREE.Object3D | undefined, m: THREE.Object3D, nazwa: string) {
  if (!kosc) return; const st = kosc.getObjectByName(nazwa); if (st) kosc.remove(st);
  m.name = nazwa;
  // współrzędne spoczynkowe siatki → lokalne kości przez macierze wiązania (model bywa już w pozie — tak jak skórowanie)
  const sm = czesciSiatki(rig, ["Skora"])[0];
  const i = sm?.isSkinnedMesh && sm.skeleton ? sm.skeleton.bones.indexOf(kosc as THREE.Bone) : -1;
  if (sm && i >= 0) { m.updateMatrix(); const M = sm.skeleton.boneInverses[i].clone().multiply(sm.bindMatrix).multiply(m.matrix); M.decompose(m.position, m.quaternion, m.scale); kosc.add(m); return; }
  rig.korzen.add(m); rig.korzen.updateWorldMatrix(true, true); kosc.attach(m);
}
const matCache = new Map<string, THREE.Material>();
function mat(kolor: string, lekka: boolean, o: { szorstkosc?: number; przezr?: number; /** naklejone na skórę: pierwszeństwo przed nią */ klej?: boolean } = {}): THREE.Material {
  const k = `${kolor}|${lekka ? 1 : 0}|${o.szorstkosc ?? 0.6}|${o.przezr ?? 1}|${o.klej ? 1 : 0}`; let m = matCache.get(k);
  if (!m) { m = lekka ? new THREE.MeshLambertMaterial({ color: kolor, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: kolor, roughness: o.szorstkosc ?? 0.6, metalness: 0, side: THREE.DoubleSide });
    if ((o.przezr ?? 1) < 1) { m.transparent = true; m.opacity = o.przezr!; m.depthWrite = false; }
    if (o.klej) { m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -3; }
    m.userData.wspolny = true; m.name = "dodatek2110"; matCache.set(k, m); }
  return m;
}

// ——— plaster na nosie ———
const KOLOR_PLASTRA: Record<PlasterNosa, [string, number]> = { bezowy: ["#d9b48f", 1], czarny: ["#1b1b1d", 1], przezroczysty: ["#e8e2d8", 0.45] };
export function plasterNaNosie(rig: Rig, rodzaj: PlasterNosa, lekka: boolean) {
  const g = glowaRig(rig); if (!g?.nos) return;
  // pasek „psia kość” 5,2 × 1,4 cm przyklejony do skóry: każdy punkt leży na nosie tej osoby (dotąd stały łuk na stałej wysokości — odstawał od wąskiego nosa i siedział między oczami)
  const sk = czesciSiatki(rig, ["Skora"])[0], P = pozycjeZMorfami(sk), I = sk.geometry.getIndex()!.array, y0 = (() => { const R = sk.geometry.getAttribute("position"); let b = 1, v = -1; for (let i = 0; i < R.count; i++) { const d = R.getX(i) ** 2 + (R.getY(i) - 1.7425) ** 2; if (R.getZ(i) > 0.165 && d < b) { b = d; v = i; } } return v < 0 ? g.nos.y + 0.0165 : P.getY(v) + 1.7425 - R.getY(v); })() /* miękka część nosa tuż nad skrzydełkami, z kształtu tej osoby: stałe 16,5 mm nad czubkiem dawało u jednych pasek na nozdrzach, u innych między oczami */, nosX = g.nos.x, T: number[] = [];
  for (let t = 0; t + 2 < I.length; t += 3) { let ok = true; for (let k = 0; k < 3 && ok; k++) { const v = I[t + k]; ok = Math.abs(P.getX(v) - g.nos.x) < 0.045 && Math.abs(P.getY(v) - y0) < 0.03 && P.getZ(v) > g.nos.z - 0.06; } if (ok) T.push(t); }
  const naSkorze = (x: number, y: number): number => { let z = -9; for (const t of T) { const a = I[t], b = I[t + 1], c = I[t + 2], ax = P.getX(a), ay = P.getY(a), bx = P.getX(b), by = P.getY(b), cx = P.getX(c), cy = P.getY(c), d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; z = Math.max(z, u * P.getZ(a) + v * P.getZ(b) + (1 - u - v) * P.getZ(c)); } return z; };
  const geo = new THREE.PlaneGeometry(0.052, 0.014, 40, 6), p = geo.getAttribute("position"), zs = naSkorze(g.nos.x, y0), L = [0]; for (let i = 1; i <= 52; i++) { const x = i * 0.0005, dz = naSkorze(g.nos.x + x, y0) - naSkorze(g.nos.x + x - 0.0005, y0); L.push(L[i - 1] + Math.hypot(0.0005, Number.isFinite(dz) && Math.abs(dz) < 0.02 ? dz : 0)); } // długość paska mierzona po skórze
  const xDla = (s: number): number => { let i = 0; while (i < 51 && L[i + 1] < s) i++; return (i + Math.min(1, (s - L[i]) / Math.max(1e-6, L[i + 1] - L[i]))) * 0.0005; };
  for (let i = 0; i < p.count; i++) { const s0 = p.getX(i), w = Math.abs(s0) / 0.026, x = Math.sign(s0) * xDla(Math.abs(s0)), y = p.getY(i) * (0.74 + 0.46 * w * w) * (1 - 0.35 * Math.max(0, w - 0.86) / 0.14) - 0.004 * w * w, z0 = naSkorze(g.nos.x + x, y0 + y), z = z0 > -8 ? z0 : zs, e = 0.0012, poch = (dx: number, dy: number) => { const a = naSkorze(nosX + x + dx, y0 + y + dy), b = naSkorze(nosX + x - dx, y0 + y - dy); return a > -8 && b > -8 ? (a - b) / (2 * e) : 0; }, nx = -poch(e, 0), ny = -poch(0, e), nl = 0.00095 / Math.hypot(nx, ny, 1); /* odsunięcie prostopadle do skóry: samo „do przodu” na stromych bokach nosa zostawiało 0,2 mm i pasek znikał w skórze */
    p.setXYZ(i, x + nx * nl, y + ny * nl, z - zs + nl); }
  geo.computeVertexNormals();
  const [k, a] = KOLOR_PLASTRA[rodzaj];
  const m = new THREE.Mesh(geo, mat(k, lekka, { szorstkosc: rodzaj === "przezroczysty" ? 0.25 : 0.8, przezr: a, klej: true }));
  m.position.set(g.nos.x, y0, zs); m.renderOrder = 2;
  przypnij(rig, rig.kosci.head, m, "plasterNosa2110");
}

// ——— opaska na włosy dopasowana do głowy ———
function pasGlowy(g: Glowa, yc: number, nach: number, szer: number, odstep: number): THREE.BufferGeometry {
  // każdy rząd pasa z własnego przekroju głowy z włosami (kopuła zwęża się ku górze) — opaska przylega całą szerokością, bez szczelin
  const NK = 36, pos: number[] = [], idx: number[] = [], rzedy = [-szer / 2, -szer / 4, 0, szer / 4, szer / 2];
  const R0 = rzedy.map((dy) => g.profil(yc + dy, nach));
  for (const [w, dy] of rzedy.entries()) for (let k = 0; k < NK; k++) {
    const brzeg = Math.abs(2 * dy / szer), r = Math.max(R0[w][k], R0[2][k] - 0.004) + odstep + 0.0012 * (1 - brzeg * brzeg); // brzegi lekko dociśnięte
    const a = (k / NK) * 2 * Math.PI, x = g.cx + Math.cos(a) * r, z = g.cz + Math.sin(a) * r; pos.push(x, yc + dy + nach * (z - g.cz), z); }
  for (let w = 0; w < rzedy.length - 1; w++) for (let k = 0; k < NK; k++) { const a = w * NK + k, b = w * NK + (k + 1) % NK; idx.push(a, b, a + NK, b, b + NK, a + NK); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
export function opaskaDopasowana(rig: Rig, kolor: string, rodzaj: "frotka" | "opaska", lekka: boolean, marka: string | null = null) {
  // 2.1.13: ta sama siatka opaski co na portrecie (wlosy/karty.siatkaOpaskiGlowy) — w tym samym pasie, w którym karty włosów
  // są dociśnięte pod materiał (bez „kolca” włosów przez opaskę); dawny pas z przekroju głowy (pasGlowy) tylko bez kości głowy
  const glowa = rig.kosci.head; if (!glowa) return false;
  for (const n of ["opaskaWlosowP21", "opaskaWlosow2110", "opaskaGlowy"]) { const st = glowa.getObjectByName(n); if (st) st.removeFromParent(); }
  // sesja 5 (25.12): na postaci 4K pas z czaszki 4K (ta sama głowa, z której rosną i pod którą są dociśnięte karty włosów) — przylega
  const skora = czesciSiatki(rig, ["Skora"])[0], g4k = skora?.geometry.userData.postac4k ? glowaKart4k(skora, undefined, czesciSiatki(rig, ["Koszulka"])[0], wagiTozsamosci(skora)) : null; // agent F: czaszka po morfach osoby (bez tego pas 10–15 mm nad skórą z boku i z tyłu)
  const m = siatkaOpaskiModelu(rodzaj, kolor, lekka, marka, g4k); m.name = "opaskaWlosow2110"; // 2.1.14: logo marki butów
  if (przyczepDoGlowy(rig.korzen, skora, m, DOPAS_S, DOPAS_T)) return true;
  const g = glowaRig(rig); if (!g) return false;
  const m2 = new THREE.Mesh(pasGlowy(g, g.top - 0.045, 0.32, rodzaj === "frotka" ? 0.04 : 0.022, rodzaj === "frotka" ? 0.0035 : 0.0018), mat(kolor, lekka, { szorstkosc: rodzaj === "frotka" ? 0.95 : 0.45 }));
  przypnij(rig, glowa, m2, "opaskaWlosow2110"); return true;
}

// ——— fryzura meczowa ———
let teksturaPasm: THREE.CanvasTexture | null | undefined;
/** Faktura pasm włosów (jasne i ciemne pasemka wzdłuż U; mnożona przez kolor włosów). */
function pasma(): THREE.CanvasTexture | null {
  if (teksturaPasm !== undefined) return teksturaPasm;
  if (typeof document === "undefined") return (teksturaPasm = null);
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const x = cv.getContext("2d"); if (!x) return (teksturaPasm = null);
  x.fillStyle = "#b4b4b4"; x.fillRect(0, 0, 256, 64);
  let z = 2110; const r = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 420; i++) { const yy = r() * 64, l = 40 + r() * 200, x0 = r() * 256; x.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.3 + r() * 0.45})` : `rgba(0,0,0,${0.35 + r() * 0.4})`; x.lineWidth = 0.6 + r() * 1.4; x.beginPath(); x.moveTo(x0, yy); x.quadraticCurveTo(x0 + l / 2, yy + (r() - 0.5) * 4, x0 + l, yy + (r() - 0.5) * 3); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (teksturaPasm = t);
}
function matWlosow(kolor: string, lekka: boolean): THREE.Material {
  const k = `pasma|${kolor}|${lekka ? 1 : 0}`; let m = matCache.get(k);
  if (!m) { const map = pasma() ?? undefined, c = new THREE.Color(kolor).multiplyScalar(1.7); m = lekka ? new THREE.MeshLambertMaterial({ color: c, map }) : new THREE.MeshStandardMaterial({ color: c, map, roughness: 0.42, metalness: 0.05 }); m.userData.wspolny = true; m.name = "wlosy2110"; matCache.set(k, m); }
  return m;
}
/** Pasma-karty jak we fryzurze (atlas wlosy/tekstura: kolumna `kol`, v od nasady do końcówki) wzdłuż łamanej `pts`;
 *  `nrm(i)` — kierunek „od środka” (karta leży stycznie do bryły), `szer(t)` — szerokość pasma. Zwraca pozycje/uv/indeksy. */
function kartyPasm(lista: { pts: V3[]; nrm: (i: number) => V3; szer: (t: number) => number; kol: number; krzyz?: boolean }[], los: () => number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], ind: number[] = [], d = new THREE.Vector3(), sv = new THREE.Vector3();
  for (const p of lista) {
    const n = p.pts.length; if (n < 2) continue;
    const u0 = (p.kol + 0.08 + los() * 0.42) / KOLUMNY, u1 = u0 + 0.42 / KOLUMNY;
    for (const obrot of p.krzyz ? [0, 1] : [0]) {
      const st = pos.length / 3;
      for (let i = 0; i < n; i++) {
        d.copy(p.pts[Math.min(n - 1, i + 1)]).sub(p.pts[Math.max(0, i - 1)]).normalize();
        sv.crossVectors(d, p.nrm(i)).normalize(); if (obrot) sv.crossVectors(d, sv).normalize();
        const t = i / (n - 1), w = p.szer(t) * 0.5;
        for (const k of [-1, 1]) { const q = p.pts[i].clone().addScaledVector(sv, k * w); pos.push(q.x, q.y, q.z); uv.push(k < 0 ? u0 : u1, 1 - t); }
      }
      for (let i = 0; i < n - 1; i++) { const a = st + i * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return g;
}
export function fryzuraMeczowa(rig: Rig, rodzaj: FryzuraMeczowa, kolorWlosow: string, lekka: boolean, kolorOpaski?: string, markaOpaski: string | null = null) {
  { const st = rig.kosci.head?.getObjectByName("wlosyKarty")?.userData.styl as string | undefined; if (!st || !/^(dlugie|fale|krecone|bob)$/.test(st)) return; } // gumka, kok i warkoczyki tylko na rozpuszczonych, długich włosach (dawniej kitka przy fryzurze na centymetr albo drugi raz przy już związanych)
  const g = glowaRig(rig); if (!g) return;
  if (rodzaj === "opaska") { opaskaDopasowana(rig, kolorOpaski ?? "#141414", "opaska", lekka, markaOpaski); return; }
  // JEDEN system z fryzurą: ten sam materiał kart pasm (atlas, kolor, połysk, alfa) co włosy na głowie; rdzeń matowy w kolorze włosów
  const kartyM = (rig.kosci.head?.getObjectByName("wlosyKarty") as THREE.Mesh | undefined)?.material as THREE.MeshStandardMaterial | undefined;
  if (kartyM?.color) kolorWlosow = "#" + kartyM.color.getHexString();
  const mPasm: THREE.Material = kartyM ?? matWlosow(kolorWlosow, lekka);
  const cR = new THREE.Color(kolorWlosow).multiplyScalar(0.8), mRdzen = mat("#" + cR.getHexString(), lekka, { szorstkosc: kartyM?.roughness ?? 0.6 });
  const gr = new THREE.Group(), gumka = mat("#3b3d42", lekka, { szorstkosc: 0.35 });
  let z0 = 2110; const los = () => ((z0 = (z0 * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const tylY = (y: number) => { const R = g.profil(y, 0, true); return g.cz - Math.max(R[26], R[27], R[28]); }; // zewnętrzny obrys włosów z tyłu
  if (rodzaj === "kok") {
    // kok: pasma owinięte wokół rdzenia (pętle w różnych płaszczyznach), końcówki wsunięte; przylega do głowy
    const y = g.top - 0.03, c = new THREE.Vector3(g.cx, y + 0.012, tylY(y) + 0.014), R = 0.03;
    const rdz = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, 18, 12), mRdzen); rdz.scale.set(1.08, 0.88, 0.8); rdz.position.copy(c); gr.add(rdz);
    const pasma = Array.from({ length: 16 }, (_, k) => { const os = new THREE.Vector3(los() - 0.5, los() - 0.5, (los() - 0.5) * 0.6).normalize(), u = new THREE.Vector3(1, 0, 0).cross(os).normalize(), v = os.clone().cross(u);
      const a0 = los() * Math.PI * 2, dl = Math.PI * (1.2 + los() * 0.6), r = R * (0.95 + 0.08 * (k % 3));
      const pts = Array.from({ length: 14 }, (_, i) => { const a = a0 + (i / 13) * dl; return c.clone().addScaledVector(u, Math.cos(a) * r * 1.08).addScaledVector(v, Math.sin(a) * r * 0.8); });
      return { pts, nrm: (i: number) => pts[i].clone().sub(c).normalize(), szer: (t: number) => 0.022 * (1 - 0.4 * t), kol: 1 }; });
    gr.add(new THREE.Mesh(kartyPasm(pasma, los), mPasm));
    const t = new THREE.Mesh(new THREE.TorusGeometry(R * 0.7, 0.0035, 8, 20), gumka); t.position.copy(c).add(new THREE.Vector3(0, -0.006, 0.014)); t.rotation.x = -0.9; gr.add(t);
  } else if (rodzaj === "gumka") {
    // kucyk: gumka przy potylicy, z niej kilkanaście pasm o różnej długości (poszarpane końcówki), zwężający się, lekko wygięty
    const y = g.top - 0.07, z = tylY(y);
    const krz = new THREE.CatmullRomCurve3([new THREE.Vector3(g.cx, y + 0.006, z + 0.014), new THREE.Vector3(g.cx, y - 0.006, z - 0.008), new THREE.Vector3(g.cx + 0.003, y - 0.05, z - 0.03), new THREE.Vector3(g.cx + 0.008, y - 0.11, z - 0.034), new THREE.Vector3(g.cx + 0.014, y - 0.17, z - 0.022)]);
    const promien = (t: number) => t < 0.12 ? 0.011 + 0.005 * Math.sin((t / 0.12) * Math.PI / 2) : 0.016 * Math.pow(1 - (t - 0.12) / 0.88, 0.75) + 0.002;
    const N = 24, F = krz.computeFrenetFrames(N, false);
    // rdzeń (matowy, węższy) — bez prześwitów między pasmami
    const rdz = new THREE.TubeGeometry(krz, N, 1, 10, false), P = rdz.getAttribute("position"), c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { const t = i / N, r = promien(t) * 0.62; krz.getPointAt(t, c); for (let j = 0; j <= 10; j++) { const q = i * 11 + j; v.fromBufferAttribute(P, q).sub(c).multiplyScalar(r).add(c); P.setXYZ(q, v.x, v.y, v.z); } }
    rdz.computeVertexNormals(); gr.add(new THREE.Mesh(rdz, mRdzen));
    const pasma = Array.from({ length: 18 }, (_, k) => {
      const kat = (k / 18) * Math.PI * 2 + los() * 0.3, koniec = 0.78 + los() * 0.22, sk = 0.85 + los() * 0.3, n = Math.max(4, Math.round(N * koniec));
      const pts = Array.from({ length: n + 1 }, (_, i) => { const t = (i / N), r = promien(t) * sk, j = Math.min(N, i);
        return krz.getPointAt(Math.min(1, t)).addScaledVector(F.normals[j], Math.cos(kat) * r).addScaledVector(F.binormals[j], Math.sin(kat) * r); });
      return { pts, nrm: (i: number) => { const j = Math.min(N, i); return F.normals[j].clone().multiplyScalar(Math.cos(kat)).addScaledVector(F.binormals[j], Math.sin(kat)).normalize(); }, szer: (t: number) => 0.016 * (1 - 0.5 * t), kol: 1, krzyz: k % 3 === 0 }; });
    gr.add(new THREE.Mesh(kartyPasm(pasma, los), mPasm));
    const t0 = krz.getPointAt(0.1), tg = krz.getTangentAt(0.1);
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0035, 8, 20), gumka); t.position.copy(t0); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg); gr.add(t);
  } else { // warkoczyki: dwa warkocze z karty „warkocz” atlasu fryzur (krzyżowe pasma) z gumkami na końcach
    const pasma: Parameters<typeof kartyPasm>[0] = [];
    for (const s of [-1, 1]) {
      const y0 = g.top - 0.09, x0 = g.cx + s * 0.035, zt = tylY(y0) + 0.004;
      const pts = Array.from({ length: 10 }, (_, i) => new THREE.Vector3(x0 + s * 0.003 * i, y0 - i * 0.016, zt - 0.01 + i * 0.0035));
      // splot: trzy pasma owinięte spiralnie wokół osi warkocza (te same karty pasm co fryzura)
      const os = pts[9].clone().sub(pts[0]), dl = os.length(); os.normalize(); const e1 = new THREE.Vector3(0, 0, 1).cross(os).normalize(), e2 = os.clone().cross(e1);
      for (let f = 0; f < 3; f++) { const sp = Array.from({ length: 28 }, (_, i) => { const t = i / 27, a = f * 2.094 + t * dl / 0.026 * Math.PI * 2, r = 0.0062 * (1 - 0.3 * t);
          return pts[0].clone().addScaledVector(os, t * dl).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r); });
        pasma.push({ pts: sp, nrm: (i) => { const t = i / 27, a = f * 2.094 + t * dl / 0.026 * Math.PI * 2; return e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); }, szer: (t) => 0.013 * (1 - 0.3 * t), kol: 1 }); }
      const rdz = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0045, 0.14, 8), mRdzen); rdz.position.copy(pts[0].clone().lerp(pts[9], 0.5)); rdz.rotation.z = s * 0.19; rdz.rotation.x = 0.22; gr.add(rdz);
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.003, 6, 12), gumka); t.position.copy(pts[9]).add(new THREE.Vector3(0, -0.004, 0)); t.rotation.x = Math.PI / 2; gr.add(t);
    }
    gr.add(new THREE.Mesh(kartyPasm(pasma, los), mPasm));
  }
  przypnij(rig, rig.kosci.head, gr, "fryzuraMeczowa2110");
}

// ——— rękaw getra nad kolanem / pierścienie wokół nogi (oś pionowa) ———
const rekawy = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
/** Rękaw wokół obu nóg od y0 do y1 (przekroje co ~2 cm z obrysu siatki, + odstęp); wagi skóry z najbliższego wierzchołka. */
/** Pozycje siatki po morfach osoby (wpływy; brak aktywnych — oryginalny atrybut). */
function poMorfach(geo: THREE.BufferGeometry, wplywy?: ArrayLike<number> | null): { P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; klucz: string } {
  const MP = geo.morphAttributes.position, rel = geo.morphTargetsRelative, akt: number[] = [], P0 = geo.getAttribute("position");
  if (wplywy && MP) for (let j = 0; j < MP.length && j < wplywy.length; j++) if (Math.abs(wplywy[j]) > 1e-4) akt.push(j);
  const klucz = akt.map((j) => `${j}:${wplywy![j].toFixed(3)}`).join(",");
  if (!P0 || !akt.length) return { P: P0, klucz };
  const a = Float32Array.from(P0.array as ArrayLike<number>);
  for (const j of akt) { const m = MP![j], w = wplywy![j]; for (let i = 0; i < P0.count; i++) { a[i * 3] += (m.getX(i) - (rel ? 0 : P0.getX(i))) * w; a[i * 3 + 1] += (m.getY(i) - (rel ? 0 : P0.getY(i))) * w; a[i * 3 + 2] += (m.getZ(i) - (rel ? 0 : P0.getZ(i))) * w; } }
  return { P: new THREE.BufferAttribute(a, 3), klucz };
}
/** Getr pod rękawem (G47): rękaw zaczyna się na getrze (zakładka) i przechodzi w niego bez schodka — w rzędach do `doY` promień
 *  z obrysu getra (+ `odstep` — 1,2 mm), wyżej odstęp od skóry narasta do pełnego do `doY + rampa`. */
export interface GetrPodRekawem { geo: THREE.BufferGeometry; wplywy?: ArrayLike<number> | null; doY: number; odstep: number; rampa: number }
export function rekawNaNogach(geo: THREE.BufferGeometry, y0: number, y1: number, odstep: number, krok = 0.02, wplywy?: ArrayLike<number> | null, getr?: GetrPodRekawem): THREE.BufferGeometry | null {
  // 2.1.26 [postac] (G47): ciało 4K (2.1.20, 4102fcab) ma morfy budowy osoby (uda, kolana, łydki). Rękaw liczony z pozycji
  // spoczynkowej BEZ morfów był za ciasny na rzepce — skóra po morfach przebijała dzianinę. Rękaw z pozycji skóry PO morfach osoby
  // (wpływy siatki skóry; budowa ciała nie zmienia się w trakcie sceny), klucz pamięci z wpływów.
  const pm = poMorfach(geo, wplywy), pg = getr ? poMorfach(getr.geo, getr.wplywy) : null;
  const klucz = `${y0.toFixed(3)}|${y1.toFixed(3)}|${odstep}|${krok}|${pm.klucz}|${getr ? `${getr.geo.uuid}|${getr.doY}|${getr.odstep}|${getr.rampa}|${pg!.klucz}` : ""}`;
  let mm = rekawy.get(geo); if (!mm) { mm = new Map(); rekawy.set(geo, mm); } if (mm.has(klucz)) return mm.get(klucz)!;
  const SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight"), P = pm.P, PG = pg?.P;
  // G47 (ruch): nad kolanem udo w zgięciu biodra (sprint, strzał) rozpycha dzianinę — luz rośnie o 2,5 mm między 0,56 a 0,61 m
  const odstepY = (y: number) => !getr ? odstep : (y <= getr.doY ? getr.odstep : getr.odstep + (odstep - getr.odstep) * Math.min(1, (y - getr.doY) / getr.rampa)) + 0.0025 * Math.max(0, Math.min(1, (y - 0.56) / 0.05));
  if (!P || !SI || !SW) { mm.set(klucz, null); return null; }
  const NK = 32, pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const n = Math.max(2, Math.round((y1 - y0) / krok) + 1), rzedy = Array.from({ length: n }, (_, i) => y0 + ((y1 - y0) * i) / (n - 1));
  for (const zn of [1, -1]) {
    const lista: number[] = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); if (x * zn > 0.015 && Math.abs(x) < 0.25 && y > y0 - 0.02 && y < y1 + 0.02) lista.push(i); }
    if (lista.length < 20) continue;
    const baza = pos.length / 3;
    for (const y of rzedy) {
      let cx = 0, cz = 0, c = 0; for (const i of lista) if (Math.abs(P.getY(i) - y) < 0.013) { cx += P.getX(i); cz += P.getZ(i); c++; }
      if (!c) { cx = zn * 0.1; cz = 0.01; } else { cx /= c; cz /= c; }
      const R = new Array<number>(NK).fill(0);
      const Rs = new Array<number>(NK).fill(0), Ki = new Array<number>(NK).fill(-1); // najdalszy wierzchołek SKÓRY w kącie — jego wagi kości dostaje rękaw
      const dodaj = (x: number, z: number, i = -1) => { const a = Math.atan2(z - cz, x - cx), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK, r = Math.hypot(x - cx, z - cz); R[k] = Math.max(R[k], r); if (i >= 0 && r > Rs[k]) { Rs[k] = r; Ki[k] = i; } };
      for (const i of lista) { const yy = P.getY(i); if (Math.abs(yy - y) > 0.013) continue; dodaj(P.getX(i), P.getZ(i), i); }
      if (PG && getr && y <= getr.doY + 0.004) for (let i = 0; i < PG.count; i++) { const x = PG.getX(i); if (x * zn > 0.015 && Math.abs(x) < 0.25 && Math.abs(PG.getY(i) - y) < 0.008) dodaj(x, PG.getZ(i)); } // G47: obrys getra pod zakładką
      for (let k = 0; k < NK; k++) if (!R[k]) { let a = k, b = k, q = 0; while (!R[a] && q++ < NK) a = (a + NK - 1) % NK; q = 0; while (!R[b] && q++ < NK) b = (b + 1) % NK; R[k] = (R[a] + R[b]) / 2 || 0.06; }
      // G47: maks. z sąsiednich kątów (cięciwa między wierzchołkami rękawu nie wchodzi w wypukłość — rzepka, udo), potem wygładzenie
      // obwodu (bez kanciastej krawędzi z boku), nigdy poniżej obrysu w danym kącie
      const D = R.map((_, k) => Math.max(R[(k + NK - 1) % NK], R[k], R[(k + 1) % NK])), off = odstepY(y);
      for (let k = 0; k < NK; k++) {
        const r = Math.max(R[k], (D[(k + NK - 1) % NK] + 2 * D[k] + D[(k + 1) % NK]) / 4) + off, a = (k / NK) * 2 * Math.PI, qx = cx + Math.cos(a) * r, qz = cz + Math.sin(a) * r; pos.push(qx, y, qz);
        // G47: wagi kości z 4 najbliższych wierzchołków skóry (ważone odległością) — w ruchu rękaw nie rozjeżdża się ze skórą na granicy
        // wag uda i miednicy / łydki (dawniej jeden najbliższy wierzchołek: w pozie skóra wychodziła kilka mm poza rękaw)
        // w ruchu (zgięte kolano, biodro w sprincie i strzale): wagi najdalszego wierzchołka skóry w tym kącie i w sąsiednich — rękaw
        // porusza się jak wypukłość, którą okrywa (4 najbliższe wierzchołki dawały do 1,5 cm przebić na udzie przy zgiętej nodze)
        const bl: [number, number][] = [];
        for (const kk of [k, (k + 1) % NK, (k + NK - 1) % NK]) if (Ki[kk] >= 0) bl.push([Ki[kk], kk === k ? 0 : 0.0001]);
        if (!bl.length) for (const i of lista) { const d = (P.getX(i) - qx) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - qz) ** 2; if (bl.length < 4 || d < bl[3][1]) { bl.push([i, d]); bl.sort((a, b) => a[1] - b[1]); if (bl.length > 4) bl.pop(); } }
        const wg = new Map<number, number>(); let sumW = 0; for (const [i, d] of bl) { const ww = 1 / (Math.sqrt(d) + 0.01); sumW += ww; for (let q = 0; q < 4; q++) { const b = SI.getComponent(i, q), w = SW.getComponent(i, q); if (w > 0) wg.set(b, (wg.get(b) ?? 0) + w * ww); } }
        const top4 = [...wg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s4 = top4.reduce((a, x) => a + x[1], 0) || 1; void sumW;
        for (let q = 0; q < 4; q++) { si.push(top4[q]?.[0] ?? 0); sw.push(top4[q] ? top4[q][1] / s4 : 0); }
      }
    }
    for (let w = 0; w < rzedy.length - 1; w++) for (let k = 0; k < NK; k++) { const a = baza + w * NK + k, b = baza + w * NK + (k + 1) % NK; idx.push(a, b, a + NK, b, b + NK, a + NK); }
  }
  if (!pos.length) { mm.set(klucz, null); return null; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  mm.set(klucz, g); return g;
}
/** 2.2.0: dodatek duży w kadrze (ochraniacze) widoczny na każdym planie — obok siatki planu bliskiego, nie pod nią (dziecko ukrytej siatki
 *  znikało już z kilku metrów). `usunNaPlanach` zdejmuje go z obu miejsc. */
function naKazdymPlanie(rig: Rig, czesc: string, nazwa: string) {
  const sm = czesciSiatki(rig, [czesc])[0], r = sm?.children.find((c) => c.name === nazwa); if (!sm?.parent || !r) return;
  r.position.copy(sm.position); r.quaternion.copy(sm.quaternion); r.scale.copy(sm.scale); r.userData.wszystkieLod = true; sm.parent.add(r);
}
const usunNaPlanach = (rig: Rig, czesci: string[], nazwa: string) => { for (const sm of czesciSiatki(rig, czesci)) for (const o of [sm, sm.parent]) if (o) for (const st of o.children.filter((c) => c.name === nazwa)) o.remove(st); };
function skorowany(rig: Rig, czesc: string, geo: THREE.BufferGeometry | null, m: THREE.Material, nazwa: string) {
  if (!geo) return;
  for (const sm of czesciSiatki(rig, [czesc])) {
    if (!sm.isSkinnedMesh || !sm.skeleton) continue;
    for (const st of sm.children.filter((c) => c.name === nazwa)) sm.remove(st);
    const r = new THREE.SkinnedMesh(geo, m); r.name = nazwa; r.bind(sm.skeleton, sm.bindMatrix); r.bindMode = sm.bindMode; r.frustumCulled = sm.frustumCulled; r.boundingSphere = sm.boundingSphere?.clone() ?? null;
    r.castShadow = false; r.userData.czesc = "Dodatek2110"; sm.add(r); return;
  }
}
/** Nazwy siatek getra nad kolanem (rękaw i ściągacz) — dodawane i usuwane razem z wariantem getra. */
/** Górna krawędź siatki „Getry” modelu (kompletMeczowy/getry WYSOKOSC_GETRA.siatka). */
const WYS_SIATKI_GETRA = 0.506;
export const SIATKI_GETRA_NAD_KOLANEM = ["getrNadKolano2110", "sciagaczGetra2110"] as const;
/** 2.1.26 [postac] (G47): JEDNO miejsce decyzji o siatkach getra nad kolanem. Usuwa rękaw i ściągacz z poprzedniego wariantu
 *  (nawyk z DNA przy 15° w nalozSprzetOsoby albo poprzedni komplet), a przy wariancie „nadKolano” zakłada je na nowo. Dotąd
 *  ubior3d.getryKompletu zmieniał tylko uniformy: przy getrze „do kolana” / „opuszczonym” z chipu (okno 360°) albo z pogody
 *  (mecz) u osoby z nawykiem „nad kolano” zostawał rękaw nad kolanem — strzępy dzianiny z prześwitującym kolanem i czarny pas. */
export function getryNadKolanemWariantu(rig: Rig, kolor: string, wariant: string, gora: number, lekka: boolean) {
  const skora = czesciSiatki(rig, ["Skora"])[0]; if (!skora) return;
  for (const st of skora.children.filter((c) => (SIATKI_GETRA_NAD_KOLANEM as readonly string[]).includes(c.name))) skora.remove(st);
  // 2.1.27 [postac] (G135): postać 4K (pod getrem prawdziwa skóra, uPod) — nad kolanem JEDNA widoczna warstwa: dzianina malowana
  // na skórze (bielizna3d, uGetOd–uGetDo z malowanym ściągaczem), bez osobnego rękawa i ściągacza. Rękaw 8 mm nad skórą w zgięciu
  // kolana przenikał się z pomalowaną skórą (łaty, poszarpana linia przez udo, „płetwy” za kolanem). Starszy model — rękaw jak w G47.
  if (wariant === "nadKolano") getryNadKolanem(rig, kolor, gora, lekka);
  // G135 cz. 5: getr z powierzchni nogi — widoczna wysokość to próg shadera getra (odrzucenie nad nim), ten sam dla wszystkich LOD 0
  if (getrZeSkory4k(rig)) { const prog = goraGetra4k(wariant, gora); rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "Getry") return; const u = (m.material as THREE.Material).userData?.uProg as { value: number } | undefined; if (u) u.value = prog; }); }
}
/** G135 cz. 3: pas dzianiny getra malowany na skórze [od, do] (m, poza spoczynkowa) albo null. Postać 4K: „do kolana” — nic (nad
 *  brzegiem pod rzepką odsłonięta skóra), „nad kolano” — od pierścienia getra (0,48 m) do góry wariantu. Starszy model: jak 2.1.11
 *  (0,49 m → góra, gdy getr sięga nad siatkę). Jedno miejsce dla ubior3d.getryKompletu i sprzet3d (nawyk). */
export function pasGetraNaSkorze(rig: Rig, wariant: string, gora: number): { od: number; do: number; ukryj: boolean } | null {
  // G135 cz. 5: getr 4K z powierzchni nogi (getrZeSkory) — skóra pod nim UKRYTA (nic nie przebija), getr jedną warstwą do brzegu
  if (getrZeSkory4k(rig)) return { od: 0.05, do: Math.min(goraGetra4k(wariant, gora), (rig as { styl?: { getry?: number } }).styl?.getry ?? 9) - 0.006, ukryj: true }; // getr opuszczony z DNA (styl.getry) ma pierwszeństwo — inaczej skóra znikała aż do kolana i między nią a getrem była dziura. // 2.2.0: 6 mm skóry pod brzegiem (patrząc z góry za brzeg — skóra, nie czarna dziura)
  if (wariant === "zrolowane" || gora <= WYS_SIATKI_GETRA + 0.001) return null;
  if (!getrNaSkorze4k(rig)) return { od: 0.49, do: gora, ukryj: false };
  return wariant === "nadKolano" ? { od: 0.3, do: gora, ukryj: false } : null;
}
/** G135 cz. 5: widoczny górny brzeg getra 4K (m, poza spoczynkowa): do kolana — pod rzepką, nad kolano / zrolowany — z wariantu. */
export function goraGetra4k(wariant: string, gora: number): number { return wariant === "doKolana" ? BRZEG_GETRA_Y : gora; }
/** G135 cz. 5: czy getr postaci to siatka z powierzchni nogi (getrZeSkory.ts). */
export function getrZeSkory4k(rig: Rig): boolean {
  let tak = false; rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Getry" && (m.userData.zeSkory || m.geometry.userData?.zeSkory)) tak = true; });
  return tak;
}
/** G135: czy getr postaci leży na prawdziwej skórze (model 4K, uPod = 1 w materiale getra — pilkarzModel). */
export function getrNaSkorze4k(rig: Rig): boolean {
  let tak = false;
  rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Getry" && (((m.material as THREE.Material).userData?.uPod?.value as number | undefined) ?? 0) > 0.5) tak = true; });
  return tak;
}
/** Getry nad kolano: rękaw getra od kolana do `gora` + ściągacz (ciemniejszy pas) — geometria (też WebGPU). */
export function getryNadKolanem(rig: Rig, kolor: string, gora: number, lekka: boolean) {
  const skora = czesciSiatki(rig, ["Skora"])[0]; if (!skora || getrNaSkorze4k(rig)) return; // G135: 4K — jedna warstwa (dzianina na skórze)
  const wp = (skora as THREE.Mesh).morphTargetInfluences; // morfy budowy osoby (ciało 4K)
  // G47: jeden ciągły getr — rękaw zaczyna się 3,5 cm niżej, na getrze (zakładka 1,2 mm nad jego dzianiną), odstęp od skóry narasta
  // do 6 mm 3,5 cm nad krawędzią siatki getra (dawniej osobna, szersza rura od 0,495 m ze schodkiem w połowie łydki)
  const gs = czesciSiatki(rig, ["Getry"])[0] as THREE.Mesh | undefined;
  const pod: GetrPodRekawem | undefined = gs ? { geo: gs.geometry, wplywy: gs.morphTargetInfluences, doY: WYS_SIATKI_GETRA, odstep: 0.0012, rampa: 0.035 } : undefined;
  const geo = rekawNaNogach(skora.geometry, pod ? WYS_SIATKI_GETRA - 0.035 : 0.495, gora, 0.008, 0.012, wp, pod); // odstęp 8 mm (luz na zgiętym kolanie), przekroje co 1,2 cm (dawniej 4,2 mm co 2 cm — za ciasno na rzepce i udzie po morfach)
  skorowany(rig, "Skora", geo, mat(kolor, lekka, { szorstkosc: 0.85 }), "getrNadKolano2110");
  const c = new THREE.Color(kolor); c.multiplyScalar(0.78);
  const sc = rekawNaNogach(skora.geometry, gora - 0.03, gora, 0.0088, 0.015, wp, pod); // G47: ściągacz 0,8 mm nad rękawem (ten sam obrys i luz — bez poszarpanej krawędzi rękawa nad nim)
  if (sc) { const r = new THREE.SkinnedMesh(sc, mat("#" + c.getHexString(), lekka, { szorstkosc: 0.9 })); r.name = "sciagaczGetra2110"; const sm = skora as THREE.SkinnedMesh; if (sm.isSkinnedMesh) { for (const st of sm.children.filter((x) => x.name === r.name)) sm.remove(st); r.bind(sm.skeleton, sm.bindMatrix); r.bindMode = sm.bindMode; r.frustumCulled = sm.frustumCulled; r.boundingSphere = sm.boundingSphere?.clone() ?? null; r.castShadow = false; sm.add(r); } }
}

// ——— pasy wokół ramienia (oś ramienia jak sprzet3d.osRamienia) — jedna strona albo obie ———
const O = new THREE.Vector3(0.417, 1.278, 0.088), A = new THREE.Vector3(0.587, -0.567, 0.578), X1 = new THREE.Vector3(0.404, 0.824, 0.398), X2 = new THREE.Vector3(-0.702, 0, 0.713);
/** Oś części ręki (lewa strona, |x|): początek, kierunek, baza przekroju; klucz pamięci podręcznej. */
export interface OsRamienia { O: THREE.Vector3; A: THREE.Vector3; X1: THREE.Vector3; X2: THREE.Vector3; klucz: string; /** długość części (m) */ dl?: number; /** wierzchołki ręki: |x| ≥ xMin; rMax — odległość od osi (bez tułowia) */ xMin?: number; rMax?: number }
const OS_RAMIENIA: OsRamienia = { O, A, X1, X2, klucz: "" };
/** 2.1.15: oś RAMIENIA (bark → łokieć) z pozy spoczynkowej szkieletu — opaska kapitana prostopadle do ramienia, nie do przedramienia. */
export function osRamieniaGornego(sk: THREE.Skeleton): OsRamienia | null {
  const poz = (n: string) => { const i = sk.bones.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
  const a = poz("upperarm_l"), b = poz("lowerarm_l"); if (!a || !b) return null;
  const Ao = b.clone().sub(a).normalize(), X2o = new THREE.Vector3().crossVectors(Ao, new THREE.Vector3(0, 0, 1)).normalize(), X1o = new THREE.Vector3().crossVectors(X2o, Ao).normalize();
  return { O: a, A: Ao, X1: X1o, X2: X2o, klucz: "ramie", dl: b.distanceTo(a), xMin: 0.1, rMax: 0.1 };
}
const pasyRamion = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
/** Pas wokół ramienia/dłoni (t0–t1 wzdłuż osi) po wybranych stronach; `filtr` — tylko wierzchołki przekroju (np. dwa palce). */
export function pasRamienia(geo: THREE.BufferGeometry, t0: number, t1: number, odstep: number, strony: (1 | -1)[], klucz2 = "", filtr?: (x1: number, x2: number, zn: number, lista: { x1: number; x2: number }[]) => boolean): THREE.BufferGeometry | null {
  const klucz = `${t0}|${t1}|${odstep}|${strony.join(",")}|${klucz2}`;
  let mm = pasyRamion.get(geo); if (!mm) { mm = new Map(); pasyRamion.set(geo, mm); } if (mm.has(klucz)) return mm.get(klucz)!;
  const P = geo.getAttribute("position"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  if (!P || !SI || !SW) { mm.set(klucz, null); return null; }
  const NK = 28, pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], d = new THREE.Vector3();
  for (const zn of strony) {
    const wszystkie: { i: number; x1: number; x2: number }[] = [];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (x * zn < 0.2) continue; d.set(Math.abs(x), P.getY(i), P.getZ(i)).sub(O); const t = d.dot(A); if (t < t0 - 0.008 || t > t1 + 0.008) continue; wszystkie.push({ i, x1: d.dot(X1), x2: d.dot(X2) }); }
    const lista = filtr ? wszystkie.filter((p) => filtr(p.x1, p.x2, zn, wszystkie)) : wszystkie;
    if (lista.length < 6) continue;
    let c1 = 0, c2 = 0; for (const p of lista) { c1 += p.x1; c2 += p.x2; } c1 /= lista.length; c2 /= lista.length;
    const R = new Array<number>(NK).fill(0);
    for (const p of lista) { const a = Math.atan2(p.x2 - c2, p.x1 - c1), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK; R[k] = Math.max(R[k], Math.hypot(p.x1 - c1, p.x2 - c2)); }
    for (let k = 0; k < NK; k++) if (!R[k]) { let a = k, b = k, q = 0; while (!R[a] && q++ < NK) a = (a + NK - 1) % NK; q = 0; while (!R[b] && q++ < NK) b = (b + 1) % NK; R[k] = (R[a] + R[b]) / 2 || 0.01; }
    const baza = pos.length / 3, rzedy = [t0, (t0 + t1) / 2, t1];
    for (const t of rzedy) for (let k = 0; k < NK; k++) {
      const a = (k / NK) * 2 * Math.PI, r = (R[(k + NK - 1) % NK] + 2 * R[k] + R[(k + 1) % NK]) / 4 + odstep;
      const q = O.clone().addScaledVector(A, t).addScaledVector(X1, c1 + Math.cos(a) * r).addScaledVector(X2, c2 + Math.sin(a) * r); q.x *= zn; pos.push(q.x, q.y, q.z);
      let best = lista[0].i, bd = 1e9; for (const p of lista) { const i = p.i, dd = (P.getX(i) - q.x) ** 2 + (P.getY(i) - q.y) ** 2 + (P.getZ(i) - q.z) ** 2; if (dd < bd) { bd = dd; best = i; } }
      for (let c = 0; c < 4; c++) { si.push(SI.getComponent(best, c)); sw.push(SW.getComponent(best, c)); }
    }
    for (let w = 0; w < 2; w++) for (let k = 0; k < NK; k++) { const a = baza + w * NK + k, b = baza + w * NK + (k + 1) % NK; idx.push(a, b, a + NK, b, b + NK, a + NK); }
  }
  if (!pos.length) { mm.set(klucz, null); return null; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  mm.set(klucz, g); return g;
}
/** Taśma na palcach: środkowy i serdeczny, każdy osobno, po pasie na bliższym i środkowym paliczku (tak tejpują palce bramkarze i zawodnicy po urazach;
 *  liczba pasów — MODEL). 2.2.0: pierścień z dokładnego przekroju TEGO palca (kości palca, trójkąty tylko jego skóry) — dawny pas cięto wzdłuż osi całego
 *  ramienia, więc na zgiętej dłoni obejmował po kawałku kciuka i sąsiadów i wisiał pętlami w powietrzu. */
const PASY_PALCA: readonly (readonly [string, string, number])[] = [["01", "02", 0.6], ["02", "03", 0.5]]; // [od kości, do kości, położenie wzdłuż paliczka]
export function geometriaTejpuPalcow(sm: THREE.SkinnedMesh): THREE.BufferGeometry | null {
  const G = sm.geometry, P = G.getAttribute("position"), SI = G.getAttribute("skinIndex"), SW = G.getAttribute("skinWeight"), I = G.getIndex(); if (!P || !SI || !SW || !I) return null;
  const M = (G.morphAttributes.position ?? []) as THREE.BufferAttribute[], wp = sm.morphTargetInfluences ?? [], akt = M.map((m, k) => [m, wp[k] ?? 0] as const).filter(([, w]) => Math.abs(w) > 1e-4);
  const kosc = (n: string) => sm.skeleton.bones.findIndex((b) => b.name === n), poz = (k: number) => new THREE.Vector3().setFromMatrixPosition(sm.skeleton.boneInverses[k].clone().invert()).applyMatrix4(sm.bindMatrixInverse);
  const v = (i: number) => { const q = new THREE.Vector3().fromBufferAttribute(P, i); for (const [m, w] of akt) q.add(new THREE.Vector3(m.getX(i), m.getY(i), m.getZ(i)).multiplyScalar(w)); return q; };
  const NK = 28, POL = 0.005, GR = 0.0009, pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (const st of ["l", "r"]) for (const palec of ["middle", "ring"]) { const kosci = new Set(["01", "02", "03"].map((n) => kosc(`${palec}_${n}_${st}`)).filter((k) => k >= 0)); if (kosci.size < 3) continue;
    const nalezy = (i: number) => { let s = 0; for (let c = 0; c < 4; c++) if (kosci.has(SI.getComponent(i, c))) s += SW.getComponent(i, c); return s > 0.5; }, tr: number[] = [];
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (nalezy(a) && nalezy(b) && nalezy(c)) tr.push(a, b, c); } if (tr.length < 60) continue;
    for (const [od, do_, f] of PASY_PALCA) { const p0 = poz(kosc(`${palec}_${od}_${st}`)), os = poz(kosc(`${palec}_${do_}_${st}`)).sub(p0), dl = os.length(); if (dl < 0.01) continue; os.divideScalar(dl);
      const u = new THREE.Vector3(0, 0, 1).addScaledVector(os, -os.z).normalize(), w = new THREE.Vector3().crossVectors(os, u), sr = p0.clone().addScaledVector(os, dl * f);
      const przekroj = (h: number) => { const L: { x: number; y: number; i: number }[] = []; for (let t = 0; t < tr.length; t += 3) { const q = [tr[t], tr[t + 1], tr[t + 2]], V = q.map((i) => v(i).sub(sr)), d = V.map((x) => x.dot(os) - h);
          for (let e = 0; e < 3; e++) { const g = (e + 1) % 3; if (d[e] * d[g] > 0 || d[e] === d[g]) continue; const s = d[e] / (d[e] - d[g]), x = V[e].clone().lerp(V[g], s); L.push({ x: x.dot(u), y: x.dot(w), i: s < 0.5 ? q[e] : q[g] }); } } return L; };
      const wiersze = [-POL, 0, POL].map(przekroj); if (wiersze.some((L) => L.length < 8)) continue;
      const R = wiersze.map((L) => { const cx = L.reduce((a, q) => a + q.x, 0) / L.length, cy = L.reduce((a, q) => a + q.y, 0) / L.length, r = new Array<number>(NK).fill(0), n = new Array<number>(NK).fill(-1);
        for (const q of L) { const k = ((Math.round((Math.atan2(q.y - cy, q.x - cx) / (2 * Math.PI)) * NK) % NK) + NK) % NK, o = Math.hypot(q.x - cx, q.y - cy); if (o > r[k]) { r[k] = o; n[k] = q.i; } }
        const pusty = r.map((x) => !x); for (let k = 0; k < NK; k++) if (pusty[k]) { let a = k, b = k; while (pusty[a]) a = (a + NK - 1) % NK; while (pusty[b]) b = (b + 1) % NK; const da = (k - a + NK) % NK, db = (b - k + NK) % NK; r[k] = (r[a] * db + r[b] * da) / (da + db); n[k] = da < db ? n[a] : n[b]; }
        return { cx, cy, r: r.map((x, k) => Math.max(x, (r[(k + NK - 1) % NK] + 2 * x + r[(k + 1) % NK]) / 4)), n }; });
      const baza = pos.length / 3, prof = [[0, -POL, -0.0006], [0, -POL, GR * 0.6], [0, -POL + 0.0006, GR], [1, 0, GR], [2, POL - 0.0006, GR], [2, POL, GR * 0.6], [2, POL, -0.0006]] as const; // brzeg schowany w skórze, zaokrąglony
      for (const [q, h, o] of prof) for (let k = 0; k < NK; k++) { const S = R[q], a = (k / NK) * 2 * Math.PI, r = S.r[k] + o, x = sr.clone().addScaledVector(os, h).addScaledVector(u, S.cx + Math.cos(a) * r).addScaledVector(w, S.cy + Math.sin(a) * r); pos.push(x.x, x.y, x.z);
        for (let c = 0; c < 4; c++) { si.push(SI.getComponent(S.n[k], c)); sw.push(SW.getComponent(S.n[k], c)); } }
      for (let q = 0; q < prof.length - 1; q++) for (let k = 0; k < NK; k++) { const a = baza + q * NK + k, b = baza + q * NK + ((k + 1) % NK); idx.push(a, b, a + NK, b, b + NK, a + NK); } } }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
export function tejpPalcow(rig: Rig, lekka: boolean) {
  const sm = czesciSiatki(rig, ["Dlonie"])[0]; if (!sm?.skeleton) return;
  skorowany(rig, "Dlonie", geometriaTejpuPalcow(sm), mat("#f1efe8", lekka, { szorstkosc: 0.35 }), "tejpPalcow2110_0");
}
// ——— 2.1.14: pas na ręce jako pierścień z rysunkiem opasek na ochraniacze (opaski3d.profil + materialPierscienia + OPASKA_GLSL) ———
// Frotki na nadgarstkach (marka butów z umowy osobistej, rodzaj 3 — bez rzepu) i bandaże (A10: taśma bez marki, równe zwoje).
// Przekrój ręki próbkowany co ~8 mm wzdłuż osi ramienia (bandaż do połowy przedramienia zwęża się ku nadgarstkowi), profil pasa
// jak opaska getra: wewnętrzna krawędź schowana 2,5 mm w skórze, zaokrąglony brzeg, zwoje taśmy schodkami. Atrybut aOp:
// (−t wzdłuż osi — napis „do góry” ku łokciowi, kąt — logo na zewnętrznej stronie nadgarstka, 1 + promień, okluzja).
const UKLAD_PASA = { O, T: A.clone().normalize(), N: X1, L: X2 };
/** 2.2.0 (zasada gracza: element przylega jak w rzeczywistości): pas z dokładnego przekroju ręki TEJ osoby (three/tuleja3d) — luz stały na całym obwodzie i w ruchu. */
function pierscienCiasny(siatki: THREE.SkinnedMesh[], t0: number, t1: number, strony: (1 | -1)[], rodzaj: 1 | 2 | 3, zwoje: number, zapas: number): THREE.BufferGeometry | null {
  const prof = profil({ y0: t0, y1: t1, rodzaj, zw: zwoje, i: 1 }), tl = new Tuleja(UKLAD_PASA), nor: number[] = [], aop: number[] = [], dt = 0.005, tp0 = t0 - 0.008, PR = Math.ceil((t1 - t0 + 0.02) / dt) + 1, nP = prof.length;
  for (const zn of strony) { const K = ksztaltTulei(trojkatyKonczyny(siatki, UKLAD_PASA, zn, tp0 - 0.05, tp0 + PR * dt + 0.05, 0.25), { tp0, PR, dt, maxR: 0.09, napiecie: 0.001 }); if (!K) continue; const baza = tl.pos.length / 3, rSr = K.R.reduce((s, r) => s + r.reduce((a, b) => a + b, 0) / KATY, 0) / PR;
    for (let k = 0; k <= KATY; k++) { const a = (k / KATY) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a); for (const q of prof) { tl.punkt(K, zn, q.y, a, q.o + 0.0004 + zapas, 0, 0); const n = X1.clone().multiplyScalar(ca * q.nr).addScaledVector(X2, sa * q.nr).addScaledVector(A, q.ny).normalize(); nor.push(n.x * zn, n.y, n.z); aop.push(-q.y, zn > 0 ? -a : a, 1 + Math.min(0.99, rSr + q.o + 0.0005), q.ao); } }
    for (let k = 0; k < KATY; k++) for (let j = 0; j < nP - 1; j++) { const a0 = prof[j], a1 = prof[j + 1]; if (a1.brk && Math.abs(a1.y - a0.y) < 1e-7 && Math.abs(a1.o - a0.o) < 1e-7) continue; const v = baza + k * nP + j, w = v + nP, t = [v, w, v + 1, v + 1, w, w + 1];
      for (let e = 0; e < 6; e += 3) { const [x, y, z] = [t[e], t[e + 1], t[e + 2]].map((i) => new THREE.Vector3(tl.pos[i * 3], tl.pos[i * 3 + 1], tl.pos[i * 3 + 2])); const zg = y.sub(x).cross(z.sub(x)).dot(new THREE.Vector3(nor[t[e] * 3], nor[t[e] * 3 + 1], nor[t[e] * 3 + 2])) >= 0; tl.idx.push(t[e], zg ? t[e + 1] : t[e + 2], zg ? t[e + 2] : t[e + 1]); } } }
  if (!tl.pos.length) return null; const g = tl.geometria(); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aOp", new THREE.Float32BufferAttribute(aop, 4)); g.name = "pierscienRamienia2114"; return g;
}
const pierscienieRak = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
export function pierscienRamienia(geo: THREE.BufferGeometry, t0: number, t1: number, strony: (1 | -1)[], rodzaj: 1 | 2 | 3, zwoje = 1, zapas = 0, sasiad: THREE.BufferGeometry | null = null, siatki: THREE.SkinnedMesh[] = []): THREE.BufferGeometry | null {
  if (siatki.length) return pierscienCiasny(siatki, t0, t1, strony, rodzaj, zwoje, zapas);
  // sasiad (2.1.14): sąsiednia część tej samej ręki (przedramię ↔ dłoń) — przekrój przy styku obu siatek bierze obie, więc pas na
  // nadgarstku nie wchodzi w grzbiet dłoni, a pas na dłoni — w nadgarstek (kości: z najbliższego wierzchołka własnej części)
  const klucz = `${t0}|${t1}|${strony.join(",")}|${rodzaj}|${zwoje}|${zapas}|${sasiad?.uuid ?? ""}`;
  let mm = pierscienieRak.get(geo); if (!mm) { mm = new Map(); pierscienieRak.set(geo, mm); } if (mm.has(klucz)) return mm.get(klucz)!;
  const zr = [geo, ...(sasiad ? [sasiad] : [])].map((g) => ({ P: g.getAttribute("position"), SI: g.getAttribute("skinIndex"), SW: g.getAttribute("skinWeight") }));
  if (zr.some((z) => !z.P || !z.SI || !z.SW)) { mm.set(klucz, null); return null; }
  const NK = 40, d = new THREE.Vector3(), prof = profil({ y0: t0, y1: t1, rodzaj, zw: zwoje, i: 1 });
  const nW = Math.max(2, Math.ceil((t1 - t0) / 0.008) + 1), wiersze = Array.from({ length: nW }, (_, i) => t0 + ((t1 - t0) * i) / (nW - 1));
  const pos: number[] = [], nor: number[] = [], si: number[] = [], sw: number[] = [], aop: number[] = [], idx: number[] = [];
  for (const zn of strony) {
    // przekroje: środek i promień (max po koszach kąta, wygładzony) dla każdego wiersza
    const przek = wiersze.map((tw) => {
      // okno przekroju ±1,1 cm (pierścienie siatki przedramienia co ~2–3 cm — węższe okno gubi wypukłość między nimi i skóra przebija pas), rośnie, gdy za mało wierzchołków
      let lista: { z: number; i: number; x1: number; x2: number }[] = [];
      for (let tol = 0.011; tol <= 0.04 && lista.length < 12; tol *= 1.5) {
        lista = [];
        zr.forEach(({ P }, z) => { for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (x * zn < 0.2) continue; d.set(Math.abs(x), P.getY(i), P.getZ(i)).sub(O); const t = d.dot(A); if (Math.abs(t - tw) > tol) continue; lista.push({ z, i, x1: d.dot(X1), x2: d.dot(X2) }); } });
      }
      if (lista.length < 6) return null;
      let c1 = 0, c2 = 0; for (const q of lista) { c1 += q.x1; c2 += q.x2; } c1 /= lista.length; c2 /= lista.length;
      const R = new Array<number>(NK).fill(0);
      for (const q of lista) { const a = Math.atan2(q.x2 - c2, q.x1 - c1), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK; R[k] = Math.max(R[k], Math.hypot(q.x1 - c1, q.x2 - c2)); }
      for (let k = 0; k < NK; k++) if (!R[k]) { let a = k, b = k, n = 0; while (!R[a] && n++ < NK) a = (a + NK - 1) % NK; n = 0; while (!R[b] && n++ < NK) b = (b + 1) % NK; R[k] = (R[a] + R[b]) / 2 || 0.01; }
      const Rg = R.map((_, k) => (R[(k + NK - 1) % NK] + 2 * R[k] + R[(k + 1) % NK]) / 4);
      return { c1, c2, R: Rg, lista };
    });
    if (przek.some((x) => !x)) continue;
    const pk = przek as NonNullable<(typeof przek)[number]>[];
    // pas nigdy nie wchodzi w rękę: promień liniowo między wierszami + zapas na wypukłość między nimi
    const wiersz = (t: number) => { const f = Math.min(nW - 1.0001, Math.max(0, ((t - t0) / (t1 - t0)) * (nW - 1))), i = Math.floor(f); return { a: pk[i], b: pk[i + 1], u: f - i }; };
    const rSr = pk.reduce((s, x) => s + x.R.reduce((a, b) => a + b, 0) / NK, 0) / nW;
    const baza = pos.length / 3, nP = prof.length;
    for (let k0 = 0; k0 <= NK; k0++) {
      const k = k0 % NK, a = (k0 / NK) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      for (const q of prof) {
        const { a: wa, b: wb, u } = wiersz(q.y);
        const r = wa.R[k] * (1 - u) + wb.R[k] * u + q.o + 0.0006 + zapas, c1 = wa.c1 * (1 - u) + wb.c1 * u, c2 = wa.c2 * (1 - u) + wb.c2 * u;
        const p = O.clone().addScaledVector(A, q.y).addScaledVector(X1, c1 + ca * r).addScaledVector(X2, c2 + sa * r); p.x *= zn; pos.push(p.x, p.y, p.z);
        const n = X1.clone().multiplyScalar(ca * q.nr).addScaledVector(X2, sa * q.nr).addScaledVector(A, q.ny).normalize(); n.x *= zn; nor.push(n.x, n.y, n.z);
        // skóra (kości): ważona mieszanka 3 najbliższych wierzchołków WŁASNEJ części (jak skóra między wierzchołkami — pas nie
        // odkleja się przy skręcie nadgarstka); sąsiad tylko poszerza przekrój (inaczej pas szedłby za dłonią)
        const ls = (u < 0.5 ? wa : wb).lista, wl = ls.some((q) => q.z === 0) ? ls.filter((q) => q.z === 0) : ls;
        const najb = wl.map((s) => { const Pz = zr[s.z].P, i = s.i; return { s, dd: (Pz.getX(i) - p.x) ** 2 + (Pz.getY(i) - p.y) ** 2 + (Pz.getZ(i) - p.z) ** 2 }; }).sort((x, y) => x.dd - y.dd).slice(0, 3);
        const kosci = new Map<number, number>();
        for (const { s, dd } of najb) { const wg = 1 / (Math.sqrt(dd) + 0.002); for (let c = 0; c < 4; c++) { const w = zr[s.z].SW.getComponent(s.i, c); if (w > 0) { const kk = zr[s.z].SI.getComponent(s.i, c); kosci.set(kk, (kosci.get(kk) ?? 0) + w * wg); } } }
        const top = [...kosci].sort((x, y) => y[1] - x[1]).slice(0, 4), suma = top.reduce((a, x) => a + x[1], 0) || 1;
        for (let c = 0; c < 4; c++) { si.push(top[c]?.[0] ?? 0); sw.push(top[c] ? top[c][1] / suma : 0); }
        // kąt rysunku: logo na zewnętrznej stronie nadgarstka (kierunek X1), napis nie lustrzany na żadnej ręce
        aop.push(-q.y, zn > 0 ? -a : a, 1 + Math.min(0.99, rSr + q.o + 0.0005), q.ao);
      }
    }
    const tri: number[] = [];
    for (let k = 0; k < NK; k++) for (let j = 0; j < nP - 1; j++) {
      const a0 = prof[j], a1 = prof[j + 1]; if (a1.brk && Math.abs(a1.y - a0.y) < 1e-7 && Math.abs(a1.o - a0.o) < 1e-7) continue;
      const v00 = baza + k * nP + j, v01 = v00 + 1, v10 = baza + (k + 1) * nP + j, v11 = v10 + 1; tri.push(v00, v10, v01, v01, v10, v11);
    }
    // nawinięcie trójkątów zgodne z normalnymi (lustro lewej ręki odwraca kolejność)
    const pv = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    let zgod = 0; for (let t = 0; t < tri.length; t += 3 * 7) { const [i0, i1, i2] = [tri[t], tri[t + 1], tri[t + 2]]; const g = pv(i1).sub(pv(i0)).cross(pv(i2).sub(pv(i0))); zgod += Math.sign(g.dot(new THREE.Vector3(nor[i0 * 3], nor[i0 * 3 + 1], nor[i0 * 3 + 2]))); }
    for (let t = 0; t < tri.length; t += 3) idx.push(...(zgod >= 0 ? [tri[t], tri[t + 1], tri[t + 2]] : [tri[t], tri[t + 2], tri[t + 1]]));
  }
  if (!pos.length) { mm.set(klucz, null); return null; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setAttribute("aOp", new THREE.Float32BufferAttribute(aop, 4));
  g.setIndex(idx); g.computeBoundingSphere(); g.name = "pierscienRamienia2114";
  mm.set(klucz, g); return g;
}
const uPierscieni = new Map<string, UniformyOpaski>();
/** Uniformy rysunku pasa na ręce (jeden zestaw na kolor + markę + rodzaj — wspólny dla postaci). Pas „K” (i = 1), y = −t. */
export function uniformyPasaRamienia(kolor: string, marka: string | null, t0: number, t1: number, rodzaj: 1 | 2 | 3, zwoje: number, r: number): UniformyOpaski {
  const k = `${kolor}|${marka ?? ""}|${t0}|${t1}|${rodzaj}|${zwoje}|${r.toFixed(3)}`; let U = uPierscieni.get(k);
  if (!U) { U = { uOpN: { value: new THREE.Vector4(9, 9, 0, 0) }, uOpK: { value: new THREE.Vector4(-t1, -t0, rodzaj, rodzaj === 2 ? 10.6 : 0.6) /* 10,6: miękka taśma na ręce (opaski3d) */ }, uOpNK: { value: new THREE.Color() }, uOpKK: { value: new THREE.Color(kolor) },
    uOpZ: { value: new THREE.Vector2(1, Math.max(1, zwoje)) }, uOpLogo: { value: teksturaNapisuMarki(marka) }, uOpM: { value: new THREE.Vector4(0, marka && rodzaj !== 2 ? 1 : 0, r, r) } }; uPierscieni.set(k, U); }
  return U;
}
/** Pas na ręce (frotka / taśma / bandaż) — SkinnedMesh na szkielecie części `czesc` (Przedramie, Dlonie), materiał opasek. */
export function pasNaRece(rig: Rig, czesc: string, strony: (1 | -1)[], t0: number, t1: number, rodzaj: 1 | 2 | 3, kolor: string, marka: string | null, zwoje: number, lekka: boolean, nazwa: string, zapas = 0, sasiad?: string) {
  const sm = czesciSiatki(rig, [czesc])[0]; if (!sm) return; const sq = sasiad ? czesciSiatki(rig, [sasiad])[0] : undefined;
  let bandaz: THREE.SkinnedMesh | undefined; if (zapas > 0) rig.korzen.traverse((o) => { if (o.name === "bandaz2114") bandaz = o as THREE.SkinnedMesh; }); if (bandaz) zapas = 0; // na bandażu: przekrój z samego bandaża, nie skóra + zapas
  const geo = pierscienRamienia(sm.geometry, +t0.toFixed(4), +t1.toFixed(4), strony, rodzaj, zwoje, zapas + ((sm.material as THREE.Material).userData?.termo ? 0.0014 : 0) /* termo w shaderze +1,5 mm */, sq?.geometry ?? null, [sm, sq, czesciSiatki(rig, ["Dlonie"])[0], bandaz].filter((x): x is THREE.SkinnedMesh => !!(x as THREE.SkinnedMesh | undefined)?.isSkinnedMesh)); if (!geo) return;
  const rr = ((geo.getAttribute("aOp") as THREE.BufferAttribute).getZ(0) % 1) || 0.03;
  skorowany(rig, czesc, geo, materialPierscienia(uniformyPasaRamienia(kolor, marka, +t0.toFixed(4), +t1.toFixed(4), rodzaj, zwoje, rr), lekka), nazwa);
}
/** 2.2.0 (UBIÓR): miękkie ochraniacze łokci — wyściełany pierścień na łokciu (ta sama geometria co opaski), rusza się ze skórą ręki.
 *  null — zdejmuje. Pod długim rękawem niewidoczne, więc wołać tylko przy krótkim. */
export function ochraniaczeLokci(rig: Rig, kolor: string | null, lekka: boolean) {
  usunNaPlanach(rig, ["Przedramie", "Skora"], "ochraniaczLokcia220");
  if (!kolor) return;
  const cz = czesciSiatki(rig, ["Przedramie"])[0] ? "Przedramie" : "Skora";
  { const M = ["Przedramie", "Skora"].map((c) => czesciSiatki(rig, [c])[0] as THREE.SkinnedMesh | undefined).filter((m): m is THREE.SkinnedMesh => !!m?.isSkinnedMesh), r = M.length ? ochraniaczLokcia3d(M, kolor, lekka, (M[0].material as THREE.Material).userData?.termo ? 0.0014 : 0) : null; if (r) { r.userData.wszystkieLod = true; return; } }
  pasNaRece(rig, cz, [1, -1], LOKIEC_OD, LOKIEC_DO, 3, kolor, null, 1, lekka, "ochraniaczLokcia220", 0.004); naKazdymPlanie(rig, cz, "ochraniaczLokcia220");
}
/** 2.2.0 (UBIÓR): ochraniacz kolana z powierzchni nogi — zgina się razem ze skórą (dawny półcylinder na kości przebijał skórę),
 *  równy brzeg wchodzi na górę getra, z przodu wyściełana poduszka. Zwraca false, gdy modelu nie da się obrysować (zostaje półcylinder). */
export function ochraniaczeKolanZeSkory(rig: Rig, kolor: string | null, lekka: boolean): boolean {
  const skora = czesciSiatki(rig, ["Skora"])[0] as THREE.SkinnedMesh | undefined; if (!skora) return false;
  usunNaPlanach(rig, ["Skora"], "ochraniaczKolana220");
  if (!kolor) return true;
  const gs = czesciSiatki(rig, ["Getry"])[0] as THREE.SkinnedMesh | undefined, r = ochraniaczKolana3d({ skora, udo: czesciSiatki(rig, ["Lajkry"])[0] as THREE.SkinnedMesh | undefined, getry: gs?.visible ? gs : undefined }, kolor, lekka); if (!r) return false;
  r.userData.wszystkieLod = true; return true;
}
/** Zasięg ochraniacza wzdłuż osi ręki (m; O = początek osi w okolicy łokcia, nadgarstek ≈ 0,19). */
const LOKIEC_OD = -0.055, LOKIEC_DO = 0.055;
/** Pierścienie na nadgarstku — 2.1.14: frotka/silikon jako opaska bez rzepu z logo marki butów (umowa osobista), tejp/taśma jako
 *  równe zwoje bez nadruku; ten sam pierścień i rysunek co opaski na ochraniaczach (pasNaRece → OPASKA_GLSL). */
export function pierscienNadgarstka(rig: Rig, strony: (1 | -1)[], kolor: string, rodzaj: "frotka" | "silikon" | "tasma", marka: string | null, lekka: boolean, nazwa: string, zapas = 0) {
  for (const sm of czesciSiatki(rig, ["Przedramie"])) for (const st of sm.children.filter((c) => c.name.startsWith(nazwa))) sm.remove(st); // dawne pasy (3 kolory)
  const t0 = rodzaj === "frotka" ? 0.136 : 0.144, t1 = 0.188; // frotka szersza (ok. 5 cm), silikon i taśma ok. 4,4 cm
  pasNaRece(rig, "Przedramie", strony, t0, t1, rodzaj === "tasma" ? 2 : 3, kolor, rodzaj === "tasma" ? null : marka, rodzaj === "tasma" ? 3 : 1, lekka, nazwa, zapas); // zapas: frotka na bandażu (2.1.14) — warstwa wyżej
}
/** 2.1.14: BANDAŻ (taśma elastyczna) na rękach — bez marki, w kolorze warstwy termo; ten sam pierścień i rysunek co taśma na
 *  ochraniaczach (pasNaRece, rodzaj 2: równe zwoje co ~2 cm, bez nadruku). Zakres z silnika (akcesoria.zakresBandaza):
 *  nadgarstek ~6 cm, do połowy przedramienia ~15 cm, dłoń — pas przez śródręcze (kciuk i palce wolne). Bramkarz: rękawica
 *  zachodzi na bandaż (mankiet od t 0,1965), więc część na dłoni nie jest rysowana, a pas na nadgarstku kończy się pod mankietem. */
// 2.1.12: części przedramienia i dłoni zachodzą na siebie przez szew siatek (0,17–0,24) — bandaż ciągły, bez szpary na nadgarstku;
// dłoń do samych kostek (koniec śródręcza, t 0,32)
export const ZAKRES_BANDAZA_T = { /** 2.3.0: wąska taśma — ok. 5 cm nad stawem */ tasma: [0.146, 0.197] as const, nadgarstek: [0.128, 0.24] as const, polowa: [0.04, 0.24] as const, dlon: [0.17, 0.32] as const };
/** 2.1.14: frotka założona na bandaż — o tyle wyżej (m), żeby leżała na taśmie, a nie w niej. */
export const ZAPAS_FROTKI_NA_BANDAZU = 0.0028; // 2.1.12: bandaż dociśnięty (1,8 mm) — frotka leży tuż na nim
export function bandazNaRekach(rig: Rig, strony: (1 | -1)[], z: { reka: "tasma" | "nadgarstek" | "polowa" | null; dlon: boolean }, kolor: string, lekka: boolean, /** 2.3.0: opaska na nadgarstku — bandaż samej dłoni zaczyna się pod jej brzegiem, nie wchodzi w nią */ podOpaska = false) {
  for (const sm of czesciSiatki(rig, ["Przedramie", "Dlonie"])) for (const st of sm.children.filter((c) => c.name.startsWith("bandaz2114"))) sm.remove(st);
  // 2.1.12: bandaż OWINIĘTY i DOCIŚNIĘTY — JEDNA ciągła warstwa na przedramieniu i dłoni (obłożenie skóry obu części, szew siatek
  // zszyty wspólną normalną — bez szczelin), te same kości co skóra (przylega 1:1, skóra nigdzie nie prześwituje); dłoń do samych
  // kostek (koniec śródręcza), nasada kciuka owinięta i ucięta równo w poprzek kciuka, palce wolne
  const dl = czesciSiatki(rig, ["Dlonie"])[0], pr = czesciSiatki(rig, ["Przedramie"])[0], nd = czesciSiatki(rig, ["NadgarstekRekawic"])[0]; // 2.3.0: siatki dłoni i przedramienia stykają się zębami — bandaż samej dłoni i ten pod mankietem też bierze nadgarstek (była dziura ze skórą)
  if (!dl?.isSkinnedMesh || !dl.skeleton) return;
  // 2.2.0: przy długim rękawie bandaż zaczyna się pod mankietem — nie wychodzi na niego
  let rek = false; rig.korzen.traverse((o) => { if (o.name === "mankietRekawic") rek = true; }); const t0 = rek ? 0.2315 /* 2.3.0: 2,5 mm pod brzegiem mankietu; głębiej wystawał przez niego */ : podOpaska && !z.reka ? 0.186 : z.reka ? ZAKRES_BANDAZA_T[z.reka][0] : ZAKRES_BANDAZA_T.dlon[0], t1 = z.dlon ? ZAKRES_BANDAZA_T.dlon[1] : ZAKRES_BANDAZA_T[z.reka === "tasma" ? "tasma" : "nadgarstek"][1];
  const g = oblozenieReki([dl, ...(rek && nd?.isSkinnedMesh ? [nd] : pr?.isSkinnedMesh ? [pr] : [])], t0, t1, strony, GRUBOSC_BANDAZA, z.dlon ? KCIUK_BANDAZA : 0, undefined, true, SKOS_BANDAZA); if (!g) return;
  const zw = Math.max(3, Math.round((t1 - t0 + 2 * SKOS_BANDAZA) / 0.0195)); // zwój co ~2 cm
  skorowany(rig, "Dlonie", g, materialPierscienia(uniformyPasaRamienia(kolor, null, t0 - SKOS_BANDAZA, t1 + SKOS_BANDAZA, 2, zw, (g.getAttribute("aOp") as THREE.BufferAttribute).getZ(0) % 1 || 0.03), lekka), "bandaz2114");
}
/** 2.1.12: grubość bandaża nad skórą (m) — taśma dociśnięta do ręki. */
export const GRUBOSC_BANDAZA = 0.0018;
/** 2.3.0: zwoje idą UKOŚNIE (na zakładkę) — o tyle (m) rysunek przesuwa się w górę z jednej strony ręki i w dół z drugiej; miękki brzeg (m), na
 *  którym bandaż schodzi do skóry — nie odstaje jak mankiet. */
export const SKOS_BANDAZA = 0.007, BRZEG_BANDAZA = 0.0025;
/** 2.1.12: kciuk owinięty maksymalnie — do tej części odcinka kość thumb_01 → thumb_02 (za pierwsze zgięcie; cięcie prostopadłe do kciuka). */
export const KCIUK_BANDAZA = 1.25;
const oblozenia = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
/** 2.1.12: obłożenie ręki (t0–t1 wzdłuż osi ramienia, wybrane strony) z części `czesci` (pierwsza — właściciel szkieletu): trójkąty skóry
 *  przycięte DOKŁADNIE do t0/t1 (równe brzegi), wierzchołki odsunięte o `grubosc` wzdłuż normalnej uśrednionej w tym samym punkcie
 *  (szwy siatek zszyte), wagi kości ze skóry (kości innych części mapowane po nazwie). Kciuk: trójkąty kciuka przycięte prostopadle
 *  do jego osi na `kciuk` długości pierwszego członu (0 — kciuk wolny). Atrybut aOp jak w pierścieniu (rysunek zwojów). */
export function oblozenieReki(czesci: THREE.SkinnedMesh[], t0: number, t1: number, strony: (1 | -1)[], grubosc: number, kciuk: number, os?: OsRamienia, /** kształt osoby wpisany od razu (bandaż); opaska kapitana dokłada go sama */ osoby = false, /** 2.3.0: skos zwojów (m) i razem z nim miękki brzeg; 0 — brzeg prosty */ skos = 0): THREE.BufferGeometry | null {
  const { O, A, X1, X2 } = os ?? OS_RAMIENIA;
  const wl0 = czesci[0], geo0 = wl0.geometry, klucz = `${czesci.map((c) => c.geometry.uuid).join("+")}|${t0}|${t1}|${strony.join(",")}|${grubosc}|${kciuk}|${skos}|${os?.klucz ?? ""}`;
  let mm = oblozenia.get(geo0); if (!mm) { mm = new Map(); oblozenia.set(geo0, mm); } const wlasny = osoby && czesci.some((c) => (c.geometry.morphAttributes.position?.length ?? 0) > 0 && c.morphTargetInfluences?.some((w) => Math.abs(w) > 1e-3)); // 2.3.0: kształt ręki TEJ osoby (do 5 mm) — bez niego skóra wychodziła przez bandaż przy kciuku; taka siatka jest własna, bez pamięci wspólnej
  if (!wlasny && mm.has(klucz)) return mm.get(klucz)!;
  const kosc = new Map<string, number>(); wl0.skeleton.bones.forEach((k, i) => kosc.set(k.name, i));
  const bindPoz = (nazwa: string) => { const i = kosc.get(nazwa); if (i == null) return null; return new THREE.Vector3().setFromMatrixPosition(wl0.skeleton.boneInverses[i].clone().invert()); };
  // oś kciuka każdej strony (pozycja spoczynkowa kości): od thumb_01 do thumb_02
  const osKciuka = new Map<number, { p: THREE.Vector3; u: THREE.Vector3; lim: number }>();
  for (const [zn, sx] of [[1, "l"], [-1, "r"]] as const) { const a = bindPoz(`thumb_01_${sx}`), b = bindPoz(`thumb_02_${sx}`); if (a && b) { const u = b.clone().sub(a), L = u.length(); osKciuka.set(zn, { p: a, u: u.normalize(), lim: L * kciuk }); } }
  const d = new THREE.Vector3();
  type W = { p: THREE.Vector3; n: THREE.Vector3; t: number; s: number; zn: number; k: Map<number, number>; kc: number };
  const lerp = (a: W, b: W, u: number): W => { const k = new Map<number, number>(); for (const [x, w] of a.k) k.set(x, w * (1 - u)); for (const [x, w] of b.k) k.set(x, (k.get(x) ?? 0) + w * u);
    return { p: a.p.clone().lerp(b.p, u), n: a.n.clone().lerp(b.n, u), t: a.t + (b.t - a.t) * u, s: a.s + (b.s - a.s) * u, zn: a.zn, k, kc: a.kc * (1 - u) + b.kc * u }; };
  // przycięcie wielokąta do f ≥ lim (zk +1) albo f ≤ lim (zk −1) — brzeg równy, dokładnie na granicy (bez zygzaków siatki)
  const tnij = (wl: W[], f: (w: W) => number, lim: number, zk: 1 | -1) => { const o: W[] = []; for (let i = 0; i < wl.length; i++) { const a = wl[i], b = wl[(i + 1) % wl.length], fa = f(a), fb = f(b), ia = (fa - lim) * zk >= 0, ib = (fb - lim) * zk >= 0;
    if (ia) o.push(a); if (ia !== ib) o.push(lerp(a, b, (lim - fa) / (fb - fa))); } return o; };
  const tri: W[][] = [];
  for (const cz of czesci) {
    const g = cz.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), I = g.getIndex();
    if (!P || !N || !SI || !SW) continue;
    const mapK = cz.skeleton.bones.map((k) => kosc.get(k.name) ?? -1);
    const rel = g.morphTargetsRelative, morfy = wlasny ? (cz.morphTargetInfluences ?? []).map((w, j) => [g.morphAttributes.position?.[j], w] as const).filter((q): q is readonly [THREE.BufferAttribute, number] => !!q[0] && Math.abs(q[1]) > 1e-3) : [];
    const wz = (i: number): W => { const x = P.getX(i), zn = x >= 0 ? 1 : -1; d.set(Math.abs(x), P.getY(i), P.getZ(i)).sub(O);
      const k = new Map<number, number>(); let kc = 0;
      for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w <= 0) continue; const kk = mapK[SI.getComponent(i, c)]; if (kk < 0) continue; k.set(kk, (k.get(kk) ?? 0) + w); if (/^thumb_/i.test(wl0.skeleton.bones[kk].name)) kc += w; }
      const p = new THREE.Vector3(x, P.getY(i), P.getZ(i)), ok = osKciuka.get(zn); for (const [a, w] of morfy) { p.x += w * (a.getX(i) - (rel ? 0 : x)); p.y += w * (a.getY(i) - (rel ? 0 : P.getY(i))); p.z += w * (a.getZ(i) - (rel ? 0 : P.getZ(i))); }
      return { p, n: new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i)).normalize(), t: d.dot(A), s: ok ? p.clone().sub(ok.p).dot(ok.u) : 0, zn, k, kc }; };
    const nT = I ? I.count : P.count;
    for (let q = 0; q + 2 < nT; q += 3) {
      const ids = [I ? I.getX(q) : q, I ? I.getX(q + 1) : q + 1, I ? I.getX(q + 2) : q + 2];
      const xs = ids.map((i) => P.getX(i)), xm = os?.xMin ?? 0.2; const zn = xs.every((x) => x >= xm) ? 1 : xs.every((x) => x <= -xm) ? -1 : 0;
      if (zn && os?.rMax && ids.some((i) => { d.set(Math.abs(P.getX(i)), P.getY(i), P.getZ(i)).sub(O); const t = d.dot(A); return d.addScaledVector(A, -t).length() > os.rMax!; })) continue;
      if (!zn || !strony.includes(zn as 1 | -1)) continue;
      let wl = ids.map(wz); if (wl.every((w) => w.t < t0) || wl.every((w) => w.t > t1)) continue;
      wl = tnij(tnij(wl, (w) => w.t, t0, 1), (w) => w.t, t1, -1); if (wl.length < 3) continue;
      // kciuk: trójkąty kciuka (przewaga wag kości kciuka) przycięte prostopadle do osi kciuka — równy brzeg na nasadzie
      // brzeg na kciuku: odcinamy część, gdzie przeważa kciuk (wagi > 0,5) I za granicą lim na osi kciuka — f = min(kc − 0,5, s − lim);
      // f ≤ 0 zostaje; liniowa interpolacja f po krawędziach daje gładką linię zamiast schodków po trójkątach siatki
      const ok = osKciuka.get(zn);
      if (wl.some((w) => w.kc > 0)) { const lim = ok && kciuk ? ok.lim : -1e9; wl = tnij(wl, (w) => Math.min(w.kc - 0.5, ok ? w.s - lim : 1), 0, -1); if (wl.length < 3) continue; }
      // miękki brzeg: dodatkowe cięcie tuż przy brzegach (2,5 mm), żeby grubość schodziła do skóry na równej szerokości
      let cz2 = [wl]; if (skos) for (const [f, lim] of [[(w: W) => w.t, t0 + BRZEG_BANDAZA], [(w: W) => w.t, t1 - BRZEG_BANDAZA], ...(ok && kciuk && wl.some((w) => w.kc > 0.25) ? [[(w: W) => w.s, ok.lim - BRZEG_BANDAZA] as [(w: W) => number, number]] : [])] as [(w: W) => number, number][]) cz2 = cz2.flatMap((w) => [tnij(w, f, lim, 1), tnij(w, f, lim, -1)].filter((x) => x.length > 2));
      for (const w of cz2) for (let i = 1; i + 1 < w.length; i++) tri.push([w[0], w[i], w[i + 1]]);
    }
  }
  const gr = (w: W) => { if (!skos) return grubosc; const o = osKciuka.get(w.zn), g01 = (x: number) => Math.min(1, Math.max(0, x)), kc = o && kciuk ? g01((w.kc - 0.25) / 0.25) * g01((w.s - o.lim) / BRZEG_BANDAZA + 1) : 0, b = g01(Math.min(w.t - t0, t1 - w.t) / BRZEG_BANDAZA) * (1 - kc); return grubosc * Math.sqrt(b) - 0.0003 * (1 - b); };
  if (!tri.length) { if (!wlasny) mm.set(klucz, null); return null; }
  // wspólna normalna w tym samym punkcie (szwy siatek i podziały) — warstwa ciągła, bez szczelin
  const kl = (p: THREE.Vector3) => `${Math.round(p.x * 2000)},${Math.round(p.y * 2000)},${Math.round(p.z * 2000)}`, nSr = new Map<string, THREE.Vector3>();
  for (const t of tri) for (const w of t) { const k = kl(w.p), v = nSr.get(k); if (v) v.add(w.n); else nSr.set(k, w.n.clone()); }
  const sr = new Map<number, [number, number, number]>();
  for (const t of tri) for (const w of t) { d.set(Math.abs(w.p.x), w.p.y, w.p.z).sub(O); const q = sr.get(w.zn) ?? [0, 0, 0]; q[0] += d.dot(X1); q[1] += d.dot(X2); q[2]++; sr.set(w.zn, q); }
  const pos: number[] = [], nor: number[] = [], si: number[] = [], sw: number[] = [], aop: number[] = [];
  for (const t of tri) { let a0: number | null = null; for (const w of t) {
    const n = nSr.get(kl(w.p))!.clone().normalize(), grubosc = gr(w);
    pos.push(w.p.x + n.x * grubosc, w.p.y + n.y * grubosc, w.p.z + n.z * grubosc); nor.push(n.x, n.y, n.z);
    const top = [...w.k].sort((x, y) => y[1] - x[1]).slice(0, 4), su = top.reduce((a, x) => a + x[1], 0) || 1;
    for (let c = 0; c < 4; c++) { si.push(top[c]?.[0] ?? 0); sw.push(top[c] ? top[c][1] / su : 0); }
    const q = sr.get(w.zn)!, c1 = q[0] / q[2], c2 = q[1] / q[2]; d.set(Math.abs(w.p.x), w.p.y, w.p.z).sub(O);
    let a = Math.atan2(d.dot(X2) - c2, d.dot(X1) - c1); const r = Math.hypot(d.dot(X1) - c1, d.dot(X2) - c2);
    if (skos) { if (a0 == null) a0 = a; else if (a - a0 > Math.PI) a -= 2 * Math.PI; else if (a0 - a > Math.PI) a += 2 * Math.PI; } // bez kreski na styku ±π
    aop.push(-w.t + skos * Math.sin(a + 0.7), w.zn > 0 ? -a : a, 1 + Math.min(0.99, r + grubosc), 1);
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setAttribute("aOp", new THREE.Float32BufferAttribute(aop, 4));
  g.computeBoundingSphere(); g.name = "oblozenieReki2112"; if (!wlasny) mm.set(klucz, g); return g;
}
/** Opaska na ramię (na rękawie koszulki, prawe ramię — drugie niż opaska kapitana), gdy scena nie ma tekstury projektu. */
export function opaskaNaRamieGeo(rig: Rig, kolor: string, lekka: boolean) {
  const sm = czesciSiatki(rig, ["Koszulka"])[0]; if (!sm) return;
  skorowany(rig, "Koszulka", pasRamienia(sm.geometry, -0.215, -0.17, 0.004, [-1], "opaskaRamie"), mat(kolor, lekka, { szorstkosc: 0.8 }), "opaskaRamie2110");
}

// ——— 2.1.15: opaska kapitana 3D — pierścień z grubością (ten sam profil co opaski na ochraniaczach), dociśnięty do rękawa ———
/** Dół rękawa koszulki na osi ramienia (t), strona zn — największe t wierzchołków rękawa. */
const brzegiRekawow = new WeakMap<THREE.BufferGeometry, Map<number, number>>();
export function brzegRekawa(geo: THREE.BufferGeometry, zn: 1 | -1, os: OsRamienia = OS_RAMIENIA): number | null {
  const { O, A, X1, X2 } = os;
  let mm = brzegiRekawow.get(geo); if (!mm) { mm = new Map(); brzegiRekawow.set(geo, mm); } if (mm.has(zn * 10 + (os.klucz ? 1 : 0))) return mm.get(zn * 10 + (os.klucz ? 1 : 0))!;
  const P = geo.getAttribute("position"); if (!P) return null; const d = new THREE.Vector3(), pk: [number, number, number][] = [];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (x * zn < (os.xMin ?? 0.2)) continue; d.set(Math.abs(x), P.getY(i), P.getZ(i)).sub(O); const t = d.dot(A), x1 = d.dot(X1), x2 = d.dot(X2);
    if (os.rMax && Math.hypot(x1, x2) > os.rMax) continue; // tylko rękaw (bok tułowia i biodro leżą daleko od osi ramienia)
    pk.push([t, x1, x2]); }
  if (pk.length < 12) { mm.set(zn * 10 + (os.klucz ? 1 : 0), null as unknown as number); return null; }
  const tMax = Math.max(...pk.map((p) => p[0])), dol = pk.filter((p) => p[0] > tMax - 0.06);
  const c1 = dol.reduce((s, p) => s + p[1], 0) / dol.length, c2 = dol.reduce((s, p) => s + p[2], 0) / dol.length, NB = 16, kosz = new Array<number>(NB).fill(-1e9);
  for (const p of dol) { const k = ((Math.floor(((Math.atan2(p[2] - c2, p[1] - c1) + Math.PI) / (2 * Math.PI)) * NB) % NB) + NB) % NB; kosz[k] = Math.max(kosz[k], p[0]); }
  // dół rękawa bywa skośny — opaska kończy się nad NAJWYŻSZYM punktem brzegu (cała na materiale)
  const w = Math.min(...kosz.filter((x) => x > -1e8)); mm.set(zn * 10 + (os.klucz ? 1 : 0), w); return w;
}
/** Szerokość opaski kapitana (m) i odstęp od dołu rękawa. */
export const OPASKA_KAPITANA = { szer: 0.05, odBrzegu: 0.036 } as const;
export interface OpaskaKapitana3D { kolor: string; napis: string; obwodka?: string; kolorNapisu?: string; /** 2.1.18: znak wodny ton w ton (opaska klubowa) */ znak?: ZnakWodnyOpaski; /** 2.1.18: cienka krawędź w kolorze obwódki */ krawedz?: boolean;
  /** G41 (sesja 7): herb (wodny/ostry) i znak rozgrywek obok „C” — opaskaZnaki.ts */ znaki?: ZnakiOpaski;
  /** G41 (wzór gracza): obie barwy drużyny (wejście) i barwy zapasowe opaski jednokolorowej — rekawy.opaskaNaRekaw */ tlo?: [string, string]; zapas?: string[];
  /** G41: po ułożeniu do rękawu — druga barwa (pas środkowy) i obwódka „C” */ kolor2?: string; obwodkaNapisu?: string;
  /** 2.2.0: wykończenie wybrane przez klub (opaskaZnaki.WariantOpaski); brak — klasyczne */ wariant?: WariantOpaski }
const texKapitana = new Map<string, THREE.CanvasTexture>();
/** Szerokość płótna tekstur opaski (obwód) i wysokość (szerokość taśmy) — „ultra”: 2048×256 (splot widać z bliska). */
const OPW = 2048, OPH = 256;
// 2.1.18: układ obwodu (u = kąt wokół osi ramienia, BEZ lustra): u 0,25 — zewnętrzna strona ramienia (do kamery TV) → duże „C”;
// u 0,5 — przód; u 0,75 — od tułowia; rzep od tyłu-wewnątrz; szew tekstury z tyłu (u 0/1). Rozciągnięcie poziome „C”: obwód
// ramienia ~0,29 m na 2048 px, szerokość 5 cm na 256 px — litera w proporcjach haftu.
// 2.2.0: `sx` to tylko zapas — prawdziwy rękaw z budową osoby ma na zewnętrznej stronie większy obwód i litera wychodziła o ok. 45% za
// szeroka; opaskaNaRamie3D mierzy bryłę (rozciagniecieOpaski) i podaje rozciągnięcie tej konkretnej osoby.
const OP_C = { x: 0.25 * 2048, font: 250, sx: 1.4, lustro: -1 as 1 | -1 }, OP_RZEP = { x0: 1700, x1: 1868 };
/** Rysunek opaski: JEDEN kolor na całej opasce (bez lamówki i pasków na brzegach — życzenie gracza). „Ultra” (od 22.12 — opaska
 *  jako część stroju): dzianina elastycznej taśmy ton w ton (prążek oczek + włókna), przeszycia brzegów ton w ton, „C” haftowane
 *  (nici z połyskiem, cień haftu), zakładka z rzepem z tyłu. Kolory: z rozgrywek, z kontrastem do rękawu (opaskaNaRekaw). */
export function teksturaOpaskiKapitana(o: OpaskaKapitana3D, sx: number = OP_C.sx): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const W4 = Math.min(naTelefonie(4096, 2048), zrodlo4k(OPH / OPW)), sk = W4 / OPW; // 2.1.18: rozdzielczość wg profilu (4K 4096×512, słaby 1024×128), rysunek w skali
  const k = `${o.kolor}|${o.kolor2 ?? ""}|${o.obwodkaNapisu ?? ""}|${o.napis}|${o.kolorNapisu ?? ""}|${o.krawedz ? o.obwodka : ""}|${kluczZnakowOpaski(o.znaki)}|${W4}|${wariantOpaski(o.wariant)}|${sx}`; let t = texKapitana.get(k); if (t) return t;
  const wr: WariantOpaski = wariantOpaski(o.wariant); // G59: wariant wykończenia (opaskaZnaki.WARIANT_OPASKI; podgląd window.__wariantOpaski)
  const c = document.createElement("canvas"); c.width = W4; c.height = Math.round(OPH * sk); const g = c.getContext("2d")!;
  const U: UkladOpaski = { W: OPW, H: OPH, xC: OP_C.x, sx, lustro: OP_C.lustro, font: OP_C.font, wolne: (x) => !(Math.abs(x - OP_C.x) < 300 || (x > OP_RZEP.x0 - 140 && x < OP_RZEP.x1 + 50)) };
  // G41: rysunek jako funkcja — pierwszy raz bez obrazów (od razu), drugi po wczytaniu herbu i znaku (ta sama tekstura, needsUpdate)
  let pomiar: PomiarPlanu | undefined;
  const rysuj = (ob: ObrazyOpaski) => { g.setTransform(sk, 0, 0, sk, 0, 0);
  const jas = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
  const J = jas(o.kolor), cien = J > 0.5 ? "0,0,0" : "0,0,0", swiatlo = "255,255,255";
  tloOpaski(g, U, { kolor: o.kolor, kolor2: o.kolor2 }, wr); // G41: tło w obu barwach drużyny (pasy) — jedna barwa tylko z przepisu; G59: pasy wg wariantu
  let z = 1234567; const los = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const wodny = o.znaki?.herb?.tryb === "wodny" && !!ob.herb;
  // G59: herb w tle PRZED splotem — splot leży na nim jak na tkaninie (herb wyraźny, ale spokojny); wcześniej szum dzianiny go gasił
  if (wodny) herbWodny(g, U, ob.herb!, { kolor: o.kolor, kolor2: o.kolor2 }, W4 >= 4096, wr); // G41: herb klubu ton w ton
  if (wr === "A") { // dzianina: rzędy oczek (prążek poprzeczny ton w ton) + pojedyncze włókna — ziarno stałe, ten sam wzór na każdej opasce
    for (let y = 0; y < OPH; y += 4) for (let x = (y / 4) % 2 ? 0 : 3; x < OPW; x += 6) { g.fillStyle = `rgba(${swiatlo},${0.03 + los() * 0.025})`; g.fillRect(x, y, 4, 2); g.fillStyle = `rgba(${cien},${0.04 + los() * 0.025})`; g.fillRect(x, y + 2, 4, 1); }
    for (let i = 0; i < 2600; i++) { const x = los() * OPW, y = los() * OPH; g.fillStyle = `rgba(${los() > 0.5 ? swiatlo : cien},${0.04 + los() * 0.05})`; g.fillRect(x, y, 1 + los() * 5, 1); }
  } else if (wr === "B") { // dzianina premium: drobny prążek wzdłuż taśmy (co 3 j.) + oczka „V” dżerseju, równe (bez szumu)
    for (let y = 0; y < OPH; y += 3) { g.fillStyle = `rgba(${swiatlo},0.05)`; g.fillRect(0, y, OPW, 1); g.fillStyle = `rgba(${cien},0.06)`; g.fillRect(0, y + 2, OPW, 1); }
    g.strokeStyle = `rgba(${cien},0.05)`; g.lineWidth = 0.8; g.beginPath(); for (let x = 0; x < OPW; x += 5) for (let y = 0; y < OPH; y += 6) { g.moveTo(x, y); g.lineTo(x + 2.5, y + 3); g.lineTo(x + 5, y); } g.stroke();
  } else { // żakard satynowy: splot skośny 45° ton w ton (cienkie nitki światła i cienia), równy
    g.save(); g.beginPath(); g.rect(0, 0, OPW, OPH); g.clip(); g.lineWidth = 1.1;
    g.strokeStyle = `rgba(${swiatlo},0.07)`; g.beginPath(); for (let x = -OPH; x < OPW; x += 4) { g.moveTo(x, 0); g.lineTo(x + OPH, OPH); } g.stroke();
    g.strokeStyle = `rgba(${cien},0.06)`; g.beginPath(); for (let x = -OPH + 2; x < OPW; x += 4) { g.moveTo(x, 0); g.lineTo(x + OPH, OPH); } g.stroke(); g.restore();
  }
  // 2.2.0 (decyzja koordynatora 30.12): drużyna bez herbu w spisie — sam pas w barwach, bez liter i wzoru zastępczego („****ŁÓ****”)
  // cienka krawędź kontrastowa (opaska klubowa w barwach na rękawie w tym samym kolorze) — 2,5 mm przy brzegach
  if (o.krawedz && o.obwodka) { g.fillStyle = o.obwodka; g.fillRect(0, 4, OPW, 13); g.fillRect(0, OPH - 17, OPW, 13); }
  // brzegi zawinięte (ten sam kolor, miękki cień w zagięciu — tkanina, nie pasek farby); G59: B/C — lamówka z przeszyciem w barwie
  // klubu (pasyTla), cień zawinięcia płytszy (brzeg zaokrąglony w geometrii)
  if (wr !== "A" && o.kolor2) { const nic = o.kolor2, y = [OPH * (wr === "B" ? 0.085 : 0.08), OPH * (wr === "B" ? 0.915 : 0.92)];
    for (const yy of y) for (let x = 0; x < OPW; x += 12) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x + 0.6, yy + 0.8, 7, 2.2); g.fillStyle = nic; g.fillRect(x, yy, 7, 2.2); g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x, yy, 7, 0.7); } }
  for (const [y0, y1] of (wr === "A" ? [[0, 26], [OPH, OPH - 26]] : [[0, 12], [OPH, OPH - 12]]) as [number, number][]) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "rgba(0,0,0,0.30)"); gr.addColorStop(0.45, "rgba(0,0,0,0.08)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), OPW, Math.abs(y1 - y0)); }
  // przeszycia brzegów ton w ton (ściegi z cieniem — bez kontrastowej lamówki)
  if (wr === "A" || !o.kolor2) for (const y of [17, OPH - 18]) for (let x = 0; x < OPW; x += 14) { g.fillStyle = `rgba(${cien},0.22)`; g.fillRect(x, y + 1, 9, 2); g.fillStyle = `rgba(${swiatlo},0.10)`; g.fillRect(x, y, 9, 1); }
  // zakładka z rzepem z tyłu ramienia: cień pod krawędzią zakładki
  { const x0 = OP_RZEP.x1, gr = g.createLinearGradient(x0, 0, x0 + 36, 0); gr.addColorStop(0, "rgba(0,0,0,0.38)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x0, 0, 36, OPH); }
  // rzep (życzenie gracza): łata na zakładce z przeszyciem dookoła; włochata faktura (pętelki) — na ciemnej opasce jaśniejsza
  const ciemna = J < 0.25;
  g.fillStyle = ciemna ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.20)"; g.fillRect(OP_RZEP.x0, 16, 168, 224);
  // pętelki rzepu: gęsty, włochaty runo (kółeczka w dwóch tonach) + jaśniejsze czubki łapiące światło — „żywy” rzep
  for (let i = 0; i < 5200; i++) { const x = OP_RZEP.x0 + los() * 166, y = 16 + los() * 222, r = 0.8 + los() * 1.8; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.strokeStyle = ciemna ? `rgba(255,255,255,${0.06 + los() * 0.14})` : `rgba(0,0,0,${0.07 + los() * 0.16})`; g.lineWidth = 0.8; g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + los() * 0.12})`; g.fillRect(OP_RZEP.x0 + los() * 166, 16 + los() * 222, 1.5, 1.5); }
  { const gr = g.createLinearGradient(0, 16, 0, 240); gr.addColorStop(0, "rgba(255,255,255,0.06)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.10)"); g.fillStyle = gr; g.fillRect(OP_RZEP.x0, 16, 168, 224); } // walec ramienia: jaśniej u góry
  g.strokeStyle = ciemna ? "rgba(255,255,255,0.42)" : "rgba(0,0,0,0.45)"; g.lineWidth = 3; g.setLineDash([11, 8]); g.strokeRect(OP_RZEP.x0 + 12, 28, 144, 200); g.setLineDash([]);
  // „C” haftowane — zewnątrz ramienia (u = 0) i z przodu (u ≈ 0,17), bez lustra: cień haftu, nici ukośne z połyskiem
  const kn0 = o.kolorNapisu ?? (J > 0.6 ? "#111111" : "#ffffff");
  if ((o.znaki && (ob.znak || (o.znaki.herb?.tryb === "ostry" && ob.herb))) || o.kolor2 || o.obwodkaNapisu || (wr !== "A" && o.napis)) // G41: „C” + znak obok, razem na środku zewnętrznej strony; dwubarwne tło — „C” z obwódką
    pomiar = pierwszyPlan(g, U, { napis: o.napis, kolorNapisu: kn0, kolor: o.kolor, kolor2: o.kolor2, obwodkaNapisu: o.obwodkaNapisu, tla: koloryTla({ kolor: o.kolor, kolor2: o.kolor2 }, wodny, W4 >= 4096), wariant: wr }, o.znaki ?? {}, ob);
  else if (o.napis) {
    const kn = kn0;
    g.font = `900 ${OP_C.font}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    for (const u of [OP_C.x / OPW]) { // 2.1.18: jedno duże „C” na środku zewnętrznej strony ramienia (do kamery), nie na krawędzi
      g.save(); g.translate(u * OPW, OPH / 2); g.scale(OP_C.lustro * sx, -1);
      g.fillStyle = kn; g.fillText(o.napis, 0, 0); // 2.1.18: nadruk — płaski, ostre krawędzie (bez haftu i cienia)
      g.restore();
      g.save(); g.translate(u * OPW, OPH / 2); g.scale(OP_C.lustro * sx, -1); g.restore();
    }
  }
  };
  rysuj({});
  t = new THREE.CanvasTexture(c); t.userData.pomiar = () => pomiar; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.userData.wspolna = true;
  if (o.znaki && (o.znaki.herb || o.znaki.znakR)) { const tt = t; tt.userData.gotowa = wczytajZnakiOpaski(o.znaki, o.kolor).then((ob) => { if (ob.herb || ob.znak) { rysuj(ob); tt.needsUpdate = true; } return ob; }).catch(() => undefined); } // G41
  dostosujTeksture(t, undefined, { nazwa: "opaska-kapitana", scena: "wspolne" }); t.anisotropy = Math.max(8, t.anisotropy);
  if (naSrednim()) { const tt = t; void Promise.resolve(tt.userData.gotowa as Promise<unknown> | undefined).then(() => skompresuj(tt)); } /* „Średni”: dwie opaski 2048 × 256 to 5,3 MB bez kompresji, 1,3 po niej; dopiero z wczytanym herbem, bo płótno potem znika */
  if (texKapitana.size > 8) { const [k0, t0] = texKapitana.entries().next().value as [string, THREE.CanvasTexture]; texKapitana.delete(k0); t0.dispose(); }
  texKapitana.set(k, t); return t;
}
/** Grubość opaski kapitana nad rękawem (m) — cieńsza niż opaski na ochraniaczach, ale z widocznym brzegiem. */
/** Wierzch opaski nad powierzchnią rękawa (m) — „maksymalnie dociśnięta” (gracz 22.12). */
export const DOCISK_OPASKI = 0.001;
export const GRUBOSC_OPASKI_KAPITANA = 0.0025; // dociśnięta do rękawa (elastyczna taśma ściska koszulkę)
/** Opaska jako IDEALNY pierścień wokół osi ramienia (życzenie gracza: brzegi bez żadnych zygzaków, także przy pasze, gdzie siatka
 *  koszulki ma dziury). Promień w każdym kierunku z powłoki na rękawie (oblozenieReki: aOp = −t, kąt, 1 + r — już z grubością),
 *  luki uzupełnione interpolacją po obwodzie i wygładzone; regularna siatka 160 × 8, brzegi zaokrąglone (zawinięta taśma). */
/** Elipsa przekroju (punkty x,y wokół środka 0,0) — zwraca promień w kierunku a, albo null (za mało punktów / zła stożkowa). */
function dopasujElipse(p: number[], bierz: (a: number) => boolean): ((a: number) => number) | null {
  const M = Array.from({ length: 5 }, () => new Array<number>(6).fill(0)); let n = 0;
  for (let i = 0; i < p.length; i += 2) { const x = p[i], y = p[i + 1]; if (!bierz(Math.atan2(y, x))) continue; const v = [x * x, x * y, y * y, x, y]; n++;
    for (let a = 0; a < 5; a++) { for (let b = 0; b < 5; b++) M[a][b] += v[a] * v[b]; M[a][5] += v[a]; } }
  if (n < 12) return null;
  for (let c = 0; c < 5; c++) { let pv = c; for (let r = c + 1; r < 5; r++) if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r; [M[c], M[pv]] = [M[pv], M[c]]; if (Math.abs(M[c][c]) < 1e-12) return null;
    for (let r = 0; r < 5; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 6; k++) M[r][k] -= f * M[c][k]; } }
  const [A, B, C, D, E] = M.map((w, i) => w[5] / w[i]);
  if (!(A > 0 && C > 0 && 4 * A * C - B * B > 0)) return null;
  return (a: number) => { const c = Math.cos(a), s = Math.sin(a), q = A * c * c + B * c * s + C * s * s, l = D * c + E * s; return (-l + Math.sqrt(l * l + 4 * q)) / (2 * q); };
}
/** G59 (zadanie 2, pamięć): siatka opaski z INDEKSEM — wierzchołki o tej samej pozycji, normalnej i UV (sąsiednie quady, rzędy
 *  wierzchu, pierścienie brzegu) jeden raz: 15 360 → ok. 2,7 tys. wierzchołków bez zmiany kształtu i cieniowania (te same trójkąty). */
function geometriaIndeksowana(t: { pos: number[]; nor: number[]; uv: number[]; si: number[]; sw: number[]; siatka: number[]; kotwice?: number[] }, NA: number, NL: number, os: number[], nazwa: string): THREE.BufferGeometry {
  const n = t.pos.length / 3, mapa = new Map<string, number>(), idx: number[] = [], P: number[] = [], N: number[] = [], U: number[] = [], SI: number[] = [], SW: number[] = [], KR: number[] = [], K: number[] = [];
  const r = (x: number, m: number) => Math.round(x * m);
  for (let i = 0; i < n; i++) {
    const kl = `${r(t.pos[i * 3], 1e7)},${r(t.pos[i * 3 + 1], 1e7)},${r(t.pos[i * 3 + 2], 1e7)}|${r(t.nor[i * 3], 1e4)},${r(t.nor[i * 3 + 1], 1e4)},${r(t.nor[i * 3 + 2], 1e4)}|${r(t.uv[i * 2], 1e6)},${r(t.uv[i * 2 + 1], 1e6)}|${t.siatka[i * 2 + 1]}`;
    let j = mapa.get(kl);
    if (j === undefined) { j = P.length / 3; mapa.set(kl, j);
      P.push(t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]); N.push(t.nor[i * 3], t.nor[i * 3 + 1], t.nor[i * 3 + 2]); U.push(t.uv[i * 2], t.uv[i * 2 + 1]);
      for (let c = 0; c < 4; c++) { SI.push(t.si[i * 4 + c]); SW.push(t.sw[i * 4 + c]); } KR.push(t.siatka[i * 2], t.siatka[i * 2 + 1]); if (t.kotwice) for (let c = 0; c < 6; c++) K.push(t.kotwice[i * 6 + c]); }
    idx.push(j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  // indeksy kości i wagi w mniejszych typach (jak w GLB: Uint16 / znormalizowane Uint8 wystarczają dla 4 wag) — bajty geometrii ↓
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(SW, 4));
  g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.name = nazwa;
  g.userData.siatka = { kr: Int16Array.from(KR), NA, NL, os }; if (t.kotwice) g.userData.kotwice = K; return g;
}
/** Zmierzony pierścień opaski: środek przekroju i promień wierzchu w każdym rzędzie wzdłuż ramienia i kierunku (dla maski rękawa). */
type PierscienOpaski = { c1: number; c2: number; NA: number; NL: number; R: number[][] };
function geometriaOpaskiKapitana(zr: THREE.BufferGeometry, t0: number, t1: number, os: OsRamienia, koszulka?: THREE.BufferGeometry, zn: 1 | -1 = 1, kosciRamienia?: Set<number>): THREE.BufferGeometry {
  const P = zr.getAttribute("position") as THREE.BufferAttribute, SI = zr.getAttribute("skinIndex") as THREE.BufferAttribute, SW = zr.getAttribute("skinWeight") as THREE.BufferAttribute, OP = zr.getAttribute("aOp") as THREE.BufferAttribute;
  const NA = 160, NL = 8, G = GRUBOSC_OPASKI_KAPITANA, d = new THREE.Vector3();
  // środek przekroju (c1, c2) w układzie X1/X2 — ten sam, względem którego liczono kąt aOp
  let c1 = 0, c2 = 0; for (let i = 0; i < P.count; i++) { const a = -OP.getY(i), r = OP.getZ(i) - 1; d.set(Math.abs(P.getX(i)), P.getY(i), P.getZ(i)).sub(os.O); c1 += d.dot(os.X1) - r * Math.cos(a); c2 += d.dot(os.X2) - r * Math.sin(a); }
  c1 /= P.count || 1; c2 /= P.count || 1;
  // promień: dwa poziomy (dół/góra opaski) × NA kierunków; max — opaska zawsze NA koszulce, nigdy w niej
  const pomiarOp = { odstaje: 0, wchodzi: 0, n: 0, ponad2mm: 0 };
  const RR: number[][] = [], RRpom: number[][] = [];
  const wPkt: ({ r: number; m: Map<number, number>; tri: number[]; bc: number[] } | undefined)[] = new Array((NL + 1) * NA);
  const kotwice: number[] = []; // na wierzchołek opaski: 3 wierzchołki trójkąta rękawu pod nim + współrzędne barycentryczne (strażnik w ruchu)
  const R = [new Array<number>(NA).fill(-1), new Array<number>(NA).fill(-1)], wz = new Array<number>(NA).fill(-1), wzT = new Array<number>(NA).fill(1e9), tm = (t0 + t1) / 2;
  for (let i = 0; i < P.count; i++) {
    const tt = -OP.getX(i), a = -OP.getY(i), r = OP.getZ(i) - 1, k = ((Math.round(((a + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA, poz = tt < tm ? 0 : 1;
    R[poz][k] = Math.max(R[poz][k], r); if (Math.abs(tt - tm) < wzT[k]) { wzT[k] = Math.abs(tt - tm); wz[k] = i; }
  }
  // luki powłoki (pacha: trójkąty pominięte filtrem) — promień wprost z wierzchołków koszulki w tym kierunku (+ grubość), żeby
  // dociśnięta opaska nigdy nie zeszła pod materiał; tylko wierzchołki bliskie promieniowi ramienia (bez tułowia)
  const pktGora: number[] = []; const pktRekawa: number[] = []; // 2.1.18: wierzchołki rękawa na wysokości opaski (przekrój do elipsy)
  const Rk = [new Array<number>(NA).fill(0), new Array<number>(NA).fill(0)]; // najwyższy materiał koszulki w każdym kierunku (bez tułowia)
  if (koszulka) { const KSI = koszulka.getAttribute("skinIndex"), KSW = koszulka.getAttribute("skinWeight"); const KP = koszulka.getAttribute("position"), wsz = [...R[0], ...R[1]].filter((v) => v > 0).sort((x, y) => x - y), med = wsz[wsz.length >> 1] ?? 0.05;
    for (let i = 0; i < KP.count; i++) { if (KP.getX(i) * zn <= 0) continue; d.set(Math.abs(KP.getX(i)), KP.getY(i), KP.getZ(i)).sub(os.O); const tt = d.dot(os.A); if (tt < t0 - 0.006 || tt > t1 + 0.006) continue;
      const x1 = d.dot(os.X1) - c1, x2 = d.dot(os.X2) - c2, r = Math.hypot(x1, x2) + G; if (kosciRamienia && KSI && KSW) { let bm = -1, wm = 0; for (let c = 0; c < 4; c++) { const w = KSW.getComponent(i, c); if (w > wm) { wm = w; bm = KSI.getComponent(i, c); } } if (kosciRamienia.has(bm)) (tt < tm ? pktGora : pktRekawa).push(x1, x2); } // wierzchołki z dominującą kością ramienia if (r > med * 1.35) continue;
      const k = ((Math.round(((Math.atan2(x2, x1) + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA, poz = tt < tm ? 0 : 1; Rk[poz][k] = Math.max(Rk[poz][k], r); if (R[poz][k] < 0) R[poz][k] = r; } }
  const uzupelnij = (T: number[]) => { const zn = T.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0); if (!zn.length) return;
    for (let k = 0; k < NA; k++) if (T[k] <= 0) { let a = k, b = k, da = 0, db = 0; while (T[a] <= 0) { a = (a - 1 + NA) % NA; da++; } while (T[b] <= 0) { b = (b + 1) % NA; db++; } T[k] = (T[a] * db + T[b] * da) / (da + db); }
    // wygładzenie: średnia po obwodzie (6 przejść, okno ±4) — gładki obrys bez schodków; potem zapas w górę = największy
    // niedobór względem pomiaru (opaska nigdy nie wchodzi w koszulkę), ograniczony do 2 mm
    const pom = T.slice(); for (let it = 0; it < 6; it++) { const kop = T.slice(); for (let k = 0; k < NA; k++) { let s = 0; for (let j = -4; j <= 4; j++) s += kop[(k + j + NA) % NA]; T[k] = s / 9; } }
    let nd = 0; for (let k = 0; k < NA; k++) nd = Math.max(nd, pom[k] - T[k]); nd = Math.min(nd, 0.0006); for (let k = 0; k < NA; k++) T[k] += nd; };
  if (R[0].every((v) => v <= 0)) R[0] = R[1].slice(); if (R[1].every((v) => v <= 0)) R[1] = R[0].slice(); uzupelnij(R[0]); uzupelnij(R[1]);
  // nigdy pod materiałem: w każdym kierunku wierzch opaski ≥ najwyższy punkt koszulki pod nią (+1,2 mm odejmowane w punkt() wraca)
  // (płynnie: obwiednia materiału wygładzona po obwodzie — bez wybrzuszeń na fałdkach; dół opaski bierze też wyższy poziom)
  for (const poz of [0, 1]) { let E = Rk[poz].map((v, k) => Math.max(v, poz ? 0 : Rk[1][k])); const ma = E.some((v) => v > 0); if (!ma) continue; const surowe = E.slice(); uzupelnij(E); for (let k = 0; k < NA; k++) if (surowe[k] <= 0) surowe[k] = E[k];
    for (let it = 0; it < 4; it++) { const kop = E.slice(); for (let k = 0; k < NA; k++) { let s = 0; for (let j = -6; j <= 6; j++) s += kop[(k + j + NA) % NA]; E[k] = s / 13; } }
    // wąskie wypukłości (szew rękawa) wygładzanie ścina — lokalne, płynne podniesienie (dzwon ±10 kierunków), żeby szew nie przebijał taśmy
    const pod = new Array<number>(NA).fill(0); for (let k = 0; k < NA; k++) { const nd = surowe[k] - E[k]; if (nd <= 0) continue; for (let j = -10; j <= 10; j++) { const w = 0.5 + 0.5 * Math.cos((Math.PI * j) / 11); const q = (k + j + NA) % NA; pod[q] = Math.max(pod[q], nd * w); } }
    for (let k = 0; k < NA; k++) E[k] += pod[k] * 1.4 + (poz ? 0 : 0.0005); // zapas na ugięcie skórowanej koszulki (dolny brzeg)
    // 2.1.18: od strony pachy (±50° wokół a = +π/2) obwiednia materiału to już koszulka TUŁOWIA — tam bez podnoszenia (taśma idzie
    // po rękawie i chowa się z nim pod pachą, zamiast stawać „płetwą” na piersi)
    for (let k = 0; k < NA; k++) { const a = (k / NA) * 2 * Math.PI - Math.PI, d = Math.abs(((a - Math.PI / 2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI), w = d < 0.87 ? 0 : d < 1.3 ? (d - 0.87) / 0.43 : 1;
      R[poz][k] = Math.max(R[poz][k], R[poz][k] + (E[k] - G + 0.0014 - R[poz][k]) * w); } } // E zawiera grubość: spód opaski na materiale (dotyka), wierzch = grubość taśmy
  // 2.1.18: przekrój ramienia jest prawie okrągły — kierunki z promieniem dużo większym od mediany to fałdy/pacha tułowia;
  // opaska ich nie obejmuje (dawniej odstawała od rękawu od strony pachy): promień ≤ mediana × 1,12, płynnie
  for (const poz of [0, 1]) { const so = R[poz].slice().sort((x, y) => x - y), md = so[so.length >> 1] ?? 0; if (md > 0) for (let k = 0; k < NA; k++) if (R[poz][k] > md * 1.12) R[poz][k] = md * 1.12 + (R[poz][k] - md * 1.12) * 0.15; }
  // 2.1.18: PIERŚCIEŃ Z PRZEKROJU RAMIENIA — elipsa dopasowana (najmniejsze kwadraty, stożkowa Ax²+Bxy+Cy²+Dx+Ey=1) do wierzchołków
  // rękawa na wysokości opaski, BEZ wycinka pachy (±52° wokół a = +π/2 — tam materiał przechodzi w tułów). Promień opaski = elipsa
  // (powiększona tak, by nigdzie poza pachą nie weszła w rękaw) — gładki pierścień w kształcie ramienia, nie taśma odciśnięta na tułowiu.
  // 2.1.18: dwie elipsy — górny i dolny brzeg opaski osobno (rękaw zwęża się ku dołowi: taśma jak stożek rękawa, bez odstawania)
  { const wsz = () => true;
    const dopasuj = (p0: number[]) => { let pk = p0.slice(), el = dopasujElipse(pk, wsz);
      for (let it = 0; it < 3 && el; it++) { const e = el, f: number[] = []; for (let i = 0; i < pk.length; i += 2) { const q = Math.hypot(pk[i], pk[i + 1]) / e(Math.atan2(pk[i + 1], pk[i])); if (q < 1.06 && q > 0.85) f.push(pk[i], pk[i + 1]); } pk = f; el = dopasujElipse(pk, wsz) ?? e; }
      if (!el) return null; const e = el; let sk = 1; for (let i = 0; i < pk.length; i += 2) sk = Math.max(sk, Math.hypot(pk[i], pk[i + 1]) / e(Math.atan2(pk[i + 1], pk[i]))); sk = Math.min(sk, 1.04); return (a: number) => e(a) * sk; };
    const eD = dopasuj(pktRekawa), eG = dopasuj(pktGora) ?? eD, el = [eG, eD ?? eG];
    for (const poz of [0, 1]) { const e = el[poz]; if (e) for (let k = 0; k < NA; k++) R[poz][k] = e((k / NA) * 2 * Math.PI - Math.PI) + 0.0014; }
    // 2.1.18 (gracz: „opaska maksymalnie dociśnięta, zero szpary”): promień z RZECZYWISTEJ powierzchni rękawa — trójkąty koszulki
    // z dominującą kością ramienia, próbkowane po powierzchni (6×6), w każdym kierunku i na obu brzegach osobno; elipsa tylko
    // odrzuca tułów (próbki > elipsa × 1,15) i łata luki. Wygładzenie: maksimum ±3 kierunki, potem średnia — gładki pierścień,
    // nigdzie pod rękawem. Wierzch opaski 1 mm nad materiałem (taśma 2,5 mm ściska koszulkę), ścianki brzegów 4 mm w głąb.
    if (koszulka && kosciRamienia) { const KP = koszulka.getAttribute("position"), KI = koszulka.getIndex(), KSI = koszulka.getAttribute("skinIndex"), KSW = koszulka.getAttribute("skinWeight");
      const S = [new Array<number>(NA).fill(-1), new Array<number>(NA).fill(-1)], dom = (i: number) => { let bm = -1, wm = 0; for (let c = 0; c < 4; c++) { const w = KSW.getComponent(i, c); if (w > wm) { wm = w; bm = KSI.getComponent(i, c); } } return bm; };
      const nt = KI ? KI.count / 3 : KP.count / 3, vi = (t: number) => (KI ? KI.getX(t) : t), q = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], w = new THREE.Vector3();
      for (let t = 0; t < nt; t++) { const id = [vi(3 * t), vi(3 * t + 1), vi(3 * t + 2)]; if (!id.every((i) => kosciRamienia.has(dom(i)) && KP.getX(i) * zn > 0)) continue;
        for (let j = 0; j < 3; j++) q[j].set(Math.abs(KP.getX(id[j])), KP.getY(id[j]), KP.getZ(id[j])).sub(os.O);
        for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { w.set(0, 0, 0).addScaledVector(q[0], i / 6).addScaledVector(q[1], j / 6).addScaledVector(q[2], 1 - i / 6 - j / 6);
          const tt = w.dot(os.A); if (tt < t0 - 0.003 || tt > t1 + 0.003) continue; const x1 = w.dot(os.X1) - c1, x2 = w.dot(os.X2) - c2, a = Math.atan2(x2, x1), rr = Math.hypot(x1, x2);
          const k = ((Math.round(((a + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA, poz = tt < tm ? 0 : 1, e = el[poz]; if (e && rr > e(a) * 1.15) continue; if (rr > S[poz][k]) S[poz][k] = rr;
          // wagi kości W PUNKCIE powierzchni (barycentrycznie z 3 wierzchołków) — opaska nad tym punktem skóruje się jak rękaw pod nią
          const tb = Math.max(0, Math.min(NL, Math.round(((tt - t0) / (t1 - t0)) * NL))), id2 = tb * NA + k;
          if (rr > (wPkt[id2]?.r ?? -1)) { const m = new Map<number, number>(), bc = [i / 6, j / 6, 1 - i / 6 - j / 6];
            for (let q2 = 0; q2 < 3; q2++) for (let c = 0; c < 4; c++) { const ww = KSW.getComponent(id[q2], c) * bc[q2]; if (ww > 0) m.set(KSI.getComponent(id[q2], c), (m.get(KSI.getComponent(id[q2], c)) ?? 0) + ww); }
            wPkt[id2] = { r: rr, m, tri: [id[0], id[1], id[2]], bc }; } } }
      for (const poz of [0, 1]) { const T = S[poz], e = el[poz]; if (T.filter((v) => v > 0).length < NA / 4) continue;
        for (let k = 0; k < NA; k++) if (T[k] <= 0 && e) T[k] = e((k / NA) * 2 * Math.PI - Math.PI);
        // mediana ±5 kierunków (pojedyncze próbki tułowia/fałdy nie podnoszą taśmy), potem maksimum ±2 i średnia
        const sur = T.map((_, k) => { const o: number[] = []; for (let d = -5; d <= 5; d++) o.push(T[(k + d + NA) % NA]); return o.sort((x, y) => x - y)[5]; });
        let M = sur.slice();
        for (let it = 0; it < 2; it++) { const kp = M.slice(); M = M.map((_, k) => { let s2 = 0; for (let d = -2; d <= 2; d++) s2 += kp[(k + d + NA) % NA]; return s2 / 5; }); }
        for (let k = 0; k < NA; k++) R[poz][k] = Math.max(M[k], sur[k]) + 0.0011 + DOCISK_OPASKI;
        // pomiar dla strażnika: wierzch opaski (R − 1,1 mm) nad rzeczywistym rękawem w każdym kierunku z pomiarem (mediana ±5)
        void 0; }
      // 2.1.18 (strażnik w ruchu: przy dwóch poziomach taśma odstawała do 11 mm tam, gdzie rękaw się zwęża/rozszerza): promień
      // w KAŻDYM rzędzie opaski (NL + 1 wzdłuż ramienia) z próbek tego rzędu; luki — z poziomu połówki; wygładzenie po obwodzie
      // (mediana ±5, średnia) i wzdłuż (sąsiednie rzędy), nigdy niżej niż mediana pomiaru rzędu
      for (let l = 0; l <= NL; l++) { const poz = l * 2 < NL ? 0 : 1, T = Array.from({ length: NA }, (_, k) => wPkt[l * NA + k]?.r ?? -1); if (T.filter((v) => v > 0).length < NA / 4) { RR[l] = R[poz].map((x) => x - 0.0011 - DOCISK_OPASKI); continue; }
        // luki (brak próbki w kierunku) — interpolacja po obwodzie między najbliższymi zmierzonymi kierunkami (nie stary poziom)
        { const zm = T.map((v) => v > 0); for (let k = 0; k < NA; k++) if (!zm[k]) { let a2 = k, b2 = k, da = 0, db = 0; while (!zm[a2]) { a2 = (a2 - 1 + NA) % NA; da++; } while (!zm[b2]) { b2 = (b2 + 1) % NA; db++; } T[k] = (T[a2] * db + T[b2] * da) / (da + db); } }
        const sur = T.map((_, k) => { const o: number[] = []; for (let d = -2; d <= 2; d++) o.push(T[(k + d + NA) % NA]); return o.sort((x, y) => x - y)[2]; });
        let M = sur.slice(); { const kp = M.slice(); M = M.map((_, k) => (kp[(k + NA - 1) % NA] + 2 * kp[k] + kp[(k + 1) % NA]) / 4); }
        RR[l] = M.map((v, k) => Math.max(v, sur[k])); RRpom[l] = sur; }
      for (let it = 0; it < 2; it++) { const kp = RR.map((x) => x.slice()); for (let l = 1; l < NL; l++) for (let k = 0; k < NA; k++) RR[l][k] = Math.max(RRpom[l]?.[k] ?? 0, (kp[l - 1][k] + 2 * kp[l][k] + kp[l + 1][k]) / 4); }
      for (let l = 0; l <= NL; l++) for (let k = 0; k < NA; k++) { RR[l][k] += 0.0011 + DOCISK_OPASKI + (l === 0 || l === NL ? 0.0002 : 0); /* 2.1.20 (ciało 4K): brzegi taśmy 0,2 mm wyżej — rękaw 4K przy brzegu opaski wychodził nad brzeg taśmy (4,1 mm) */ if (RRpom[l]) { const h = RR[l][k] - 0.0011 - RRpom[l][k]; pomiarOp.odstaje = Math.max(pomiarOp.odstaje, h); pomiarOp.wchodzi = Math.max(pomiarOp.wchodzi, -h); pomiarOp.n++; if (h > 0.002) pomiarOp.ponad2mm++; } } } }
  for (let k = 0; k < NA; k++) if (wz[k] < 0) { let j = 1; while (wz[(k + j) % NA] < 0 && wz[(k - j + NA) % NA] < 0 && j < NA) j++; wz[k] = wz[(k + j) % NA] >= 0 ? wz[(k + j) % NA] : wz[(k - j + NA) % NA]; }
  const pos: number[] = [], nor: number[] = [], si: number[] = [], sw: number[] = [], uv: number[] = [];
  // 2.1.18: od strony pachy (a ≈ +π/2 — ku tułowiowi) taśma dociśnięta mocniej (do 3 mm): przy opuszczonej ręce rękaw wchodzi tam
  // w koszulkę tułowia — opaska nie wystaje przed pierś, tylko chowa się razem z rękawem (z innych stron bez zmian)
  const pacha = (a: number) => { const d = Math.abs(((a - Math.PI / 2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); return d < 0 ? 0 : 0; }; // 2.1.18: zastąpione pierścieniem z elipsy przekroju (bez docisku)
  const punkt = (k: number, tt: number, dr: number, dA: number) => { const a = (k / NA) * 2 * Math.PI - Math.PI, f = (tt - t0) / (t1 - t0), fl = Math.max(0, Math.min(NL, f * NL)), l0 = Math.min(NL - 1, Math.floor(fl)), kk = k % NA,
    r = (RR.length === NL + 1 ? RR[l0][kk] * (l0 + 1 - fl) + RR[l0 + 1][kk] * (fl - l0) : R[0][kk] * (1 - f) + R[1][kk] * f) - 0.0011 + dr - pacha(a); // elastyczna taśma ściska koszulkę: wierzch tuż nad materiałem (−1,2 mm względem powłoki z grubością)
    return os.O.clone().addScaledVector(os.A, tt + dA).addScaledVector(os.X1, c1 + r * Math.cos(a)).addScaledVector(os.X2, c2 + r * Math.sin(a)); };
  const promien = (k: number) => { const a = (k / NA) * 2 * Math.PI - Math.PI; return os.X1.clone().multiplyScalar(Math.cos(a)).addScaledVector(os.X2, Math.sin(a)).normalize(); };
  // wagi kości: JEDNE dla całej opaski (średnia z powłoki) — taśma porusza się z ramieniem jak całość, brzegi zostają proste
  const wk = new Map<number, number>(); for (let i = 0; i < P.count; i++) for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w > 0) wk.set(SI.getComponent(i, c), (wk.get(SI.getComponent(i, c)) ?? 0) + w); }
  const top = [...wk].sort((x, y) => y[1] - x[1]).slice(0, 4), suma = top.reduce((s, x) => s + x[1], 0) || 1;
  // 2.1.18: wagi w każdym kierunku = średnia wag wierzchołków rękawa w tym kierunku (±6 kierunków, w pasie opaski ±6 mm), wygładzona
  // po obwodzie — taśma deformuje się razem z rękawem, nie jak sztywna obręcz (szpara przy zgięciu / wymachu)
  const wagiK: ([number[], number[]] | null)[] = new Array(NA).fill(null);
  if (koszulka && kosciRamienia) { const KP = koszulka.getAttribute("position"), KSI = koszulka.getAttribute("skinIndex"), KSW = koszulka.getAttribute("skinWeight"); const zb: Map<number, number>[] = Array.from({ length: NA }, () => new Map());
    for (let i = 0; i < KP.count; i++) { if (KP.getX(i) * zn <= 0) continue; d.set(Math.abs(KP.getX(i)), KP.getY(i), KP.getZ(i)).sub(os.O); const tt = d.dot(os.A); if (tt < t0 - 0.006 || tt > t1 + 0.006) continue;
      let bm = -1, wm = 0; for (let c = 0; c < 4; c++) { const w = KSW.getComponent(i, c); if (w > wm) { wm = w; bm = KSI.getComponent(i, c); } } if (!kosciRamienia.has(bm)) continue;
      const k0 = ((Math.round(((Math.atan2(d.dot(os.X2) - c2, d.dot(os.X1) - c1) + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA;
      for (let dk = -6; dk <= 6; dk++) { const m = zb[(k0 + dk + NA) % NA], g = 1 - Math.abs(dk) / 7; for (let c = 0; c < 4; c++) { const w = KSW.getComponent(i, c); if (w > 0) m.set(KSI.getComponent(i, c), (m.get(KSI.getComponent(i, c)) ?? 0) + w * g); } } }
    for (let k = 0; k < NA; k++) { const m = new Map<number, number>(); for (let dk = -8; dk <= 8; dk++) for (const [b, w] of zb[(k + dk + NA) % NA]) m.set(b, (m.get(b) ?? 0) + w);
      const tp = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), su = tp.reduce((s2, x) => s2 + x[1], 0); if (su > 0) wagiK[k] = [[0, 1, 2, 3].map((c) => tp[c]?.[0] ?? 0), [0, 1, 2, 3].map((c) => (tp[c] ? tp[c][1] / su : 0))]; } }
  // 2.2.0: od strony pachy rękaw idzie już za tułowiem — taśma brała te wagi i zwijała się w drzazgi; tam trzyma się ramienia jak reszta obręczy (w pełni do ±40° od pachy, płynnie do ±69° — dalej wagi rękawa, żeby bryła zgadzała się z nadrukiem na tkaninie)
  const podPacha = (k: number, w: [number[], number[]] | null): [number[], number[]] | null => { const a = (k / NA) * 2 * Math.PI - Math.PI, d = Math.abs(((a - Math.PI / 2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI), u = d > 1.2 ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * Math.max(0, d - 0.7)) / 0.5); if (!w || u <= 0) return w;
    const m = new Map<number, number>(); w[0].forEach((b, c) => m.set(b, (m.get(b) ?? 0) + w[1][c] * (1 - u))); const cel = kosciRamienia ? wk0 : top.map(([b, x]) => [b, x / suma] as [number, number]); for (const [b, x] of cel) m.set(b, (m.get(b) ?? 0) + x * u);
    const tp = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), su = tp.reduce((q, x) => q + x[1], 0) || 1; return [[0, 1, 2, 3].map((c) => tp[c]?.[0] ?? 0), [0, 1, 2, 3].map((c) => (tp[c] ? tp[c][1] / su : 0))]; };
  // wagi zewnętrznej strony ręki (sama ręka, bez tułowia)
  const wk0: [number, number][] = (() => { const m = new Map<number, number>(); for (let k = 0; k < NA; k++) { const a = (k / NA) * 2 * Math.PI - Math.PI, d = Math.abs(((a + Math.PI / 2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d < 1 && wagiK[k]) wagiK[k]![0].forEach((b, c) => m.set(b, (m.get(b) ?? 0) + wagiK[k]![1][c])); } const s0 = [...m.values()].reduce((x, y) => x + y, 0); return s0 ? [...m].map(([b, x]) => [b, x / s0] as [number, number]) : top.map(([b, x]) => [b, x / suma] as [number, number]); })();
  const siatka: number[] = []; let rzad = 0; // G59: (kierunek k, rząd wierzchu) na wierzchołek — morfy wygładzone po siatce (morfyOpaski)
  const dodaj = (k: number, p: THREE.Vector3, n: THREE.Vector3, v: number) => { const a = (k / NA) * 2 * Math.PI - Math.PI; pos.push(p.x, p.y, p.z); siatka.push(((k % NA) + NA) % NA, rzad); nor.push(n.x, n.y, n.z); uv.push((a + Math.PI) / (2 * Math.PI), v); /* 2.1.18: pełny obwód bez lustra — „C” jedno, czytelne, na zewnątrz ramienia */ const kk2 = ((k % NA) + NA) % NA, wk2 = podPacha(kk2, wagiPunktu(kk2, v) ?? wagiK[kk2]); kotwice.push(...kotwica(kk2, v)); for (let c = 0; c < 4; c++) { si.push(wk2 ? wk2[0][c] : top[c]?.[0] ?? 0); sw.push(wk2 ? wk2[1][c] : top[c] ? top[c][1] / suma : 0); } }; // 2.1.18: wagi rękawu pod opaską w tym kierunku — opaska idzie za skórowaniem rękawu (bieg, wymach, cieszynka)
  function kotwica(k: number, v: number): number[] { const tb = Math.max(0, Math.min(NL, Math.round(v * NL)));
    for (let d2 = 0; d2 < NA / 2; d2++) for (const kq of [k + d2, k - d2]) { const p2 = wPkt[tb * NA + ((kq + NA) % NA)]; if (p2) return d2 <= 2 ? [...p2.tri, ...p2.bc] : [-1, -1, -1, 0, 0, 0]; } return [-1, -1, -1, 0, 0, 0]; } // dalej niż ±2 kierunki: pod opaską nie ma rękawu (strona pachy)
  /** wagi z punktu rękawa pod opaską: najbliższy próbkowany (kierunek ±, rząd t = v·NL), uśrednione z sąsiadami ±3 kierunki */
  function wagiPunktu(k: number, v: number): [number[], number[]] | null {
    const tb = Math.max(0, Math.min(NL, Math.round(v * NL))), m = new Map<number, number>();
    for (let dt = 0; dt <= NL && !m.size; dt++) for (const t2 of [tb - dt, tb + dt]) { if (t2 < 0 || t2 > NL) continue;
      for (let dk = -3; dk <= 3; dk++) { const p2 = wPkt[t2 * NA + ((k + dk + NA) % NA)]; if (p2) for (const [b, w] of p2.m) m.set(b, (m.get(b) ?? 0) + w * (4 - Math.abs(dk))); } }
    if (!m.size) return null; const tp = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), su = tp.reduce((s2, x) => s2 + x[1], 0) || 1;
    return [[0, 1, 2, 3].map((c) => tp[c]?.[0] ?? 0), [0, 1, 2, 3].map((c) => (tp[c] ? tp[c][1] / su : 0))]; }
  const quad = (a: [number, THREE.Vector3, THREE.Vector3, number], b: typeof a, c: typeof a, e: typeof a) => { for (const x of [a, b, c, a, c, e]) dodaj(x[0], x[1], x[2], x[3]); };
  for (let k = 0; k < NA; k++) {
    const k2 = k + 1, n1 = promien(k), n2 = promien(k2);
    // wierzch: regularna siatka NL rzędów (proste brzegi na t0 i t1)
    for (let l = 0; l < NL; l++) { const ta = t0 + ((t1 - t0) * l) / NL, tb = t0 + ((t1 - t0) * (l + 1)) / NL, va = l / NL, vb = (l + 1) / NL;
      // (rząd w siatce: wierzchołki dolnego brzegu quada mają rząd l, górnego l + 1)
      const A = punkt(k, ta, 0, 0), B = punkt(k2, ta, 0, 0), C = punkt(k2, tb, 0, 0), D = punkt(k, tb, 0, 0);
      for (const [kk, p, n, v, r] of [[k, A, n1, va, l], [k2, B, n2, va, l], [k2, C, n2, vb, l + 1], [k, A, n1, va, l], [k2, C, n2, vb, l + 1], [k, D, n1, vb, l + 1]] as const) { rzad = r; dodaj(kk, p, n, v); } }
    // G59 (gracz: „brzegi poszarpane i falujące — ma być gładka prosta taśma”): brzeg jako ĆWIARTKA WALCA (zawinięta taśma) w 3 krokach,
    // normalne płynnie od promieniowej do osiowej (bez załamania światła na krawędzi), potem ścianka w głąb rękawu; cały brzeg idzie
    // za morfem rzędu brzegowego (bez rozrywania)
    for (const [tt, zn, v, rz] of [[t0, -1, 0, 0], [t1, 1, 1, NL]] as const) {
      const osB = os.A.clone().multiplyScalar(zn), rho = G * 0.5, wyb = G * 0.35; rzad = rz; // wybrzuszenie wzdłuż osi jak dawna ścianka (0,35 G)
      const pierscien = (kk: number, s0: number) => { const n0 = promien(kk); return s0 > 1.6 ? { p: punkt(kk, tt, -(G + 0.0015), 0), n: osB.clone() } : { p: punkt(kk, tt, -rho * (1 - Math.cos(s0)), zn * wyb * Math.sin(s0)), n: n0.clone().multiplyScalar(Math.cos(s0)).addScaledVector(osB, Math.sin(s0)).normalize() }; };
      const kroki = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, 2];
      for (let i = 0; i < kroki.length - 1; i++) { const a1 = pierscien(k, kroki[i]), b1 = pierscien(k2, kroki[i]), a2 = pierscien(k, kroki[i + 1]), b2 = pierscien(k2, kroki[i + 1]);
        quad([k, a1.p, a1.n, v], [k2, b1.p, b1.n, v], [k2, b2.p, b2.n, v], [k, a2.p, a2.n, v]); }
    }
  }
  // G59: miękki cień pod krawędzią (warianty B/C) — osobna siatka: pas 7 mm na rękawie tuż za każdym brzegiem (0,3 mm nad materiałem),
  // v = 1 przy brzegu → 0 dalej (alfa z gradientu); te same wagi kości i morfy rzędu brzegowego. Budowana z tych samych tablic
  // (dopisana na końcu i odcięta do osobnej geometrii).
  const n0 = pos.length / 3;
  for (let k = 0; k < NA; k++) { const k2 = k + 1, n1 = promien(k), n2 = promien(k2);
    for (const [tt, zn, rz] of [[t0, -1, 0], [t1, 1, NL]] as const) { rzad = rz; const vb = rz ? 1 : 0;
      const a1 = punkt(k, tt, -DOCISK_OPASKI + 0.0003, zn * 0.0004), b1 = punkt(k2, tt, -DOCISK_OPASKI + 0.0003, zn * 0.0004), a2 = punkt(k, tt, -DOCISK_OPASKI + 0.0003, zn * 0.0074), b2 = punkt(k2, tt, -DOCISK_OPASKI + 0.0003, zn * 0.0074);
      const ile = uv.length; quad([k, a1, n1, vb], [k2, b1, n2, vb], [k2, b2, n2, vb], [k, a2, n1, vb]);
      const pp = [a1, b1, b2, a1, b2, a2]; for (let q = 0; q < 6; q++) uv[ile + q * 2 + 1] = pp[q] === a1 || pp[q] === b1 ? 1 : 0; } } // v = alfa cienia
  // lewa ręka: oś +x (punkty liczone z |x|) — ten sam znak co powłoka
  if (P.count && P.getX(0) < 0) for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; } // G59: normalne też w lustrze (światło i morfy prawej opaski)
  const cPos = pos.splice(n0 * 3), cNor = nor.splice(n0 * 3), cUv = uv.splice(n0 * 2), cSi = si.splice(n0 * 4), cSw = sw.splice(n0 * 4), cSiat = siatka.splice(n0 * 2); kotwice.splice(n0 * 6);
  const lustroOs = P.count && P.getX(0) < 0 ? -1 : 1, osS = [os.A.x * lustroOs, os.A.y, os.A.z];
  const cien = geometriaIndeksowana({ pos: cPos, nor: cNor, uv: cUv, si: cSi, sw: cSw, siatka: cSiat }, NA, NL, osS, "opaskaCien");
  const g = geometriaIndeksowana({ pos, nor, uv, si, sw, siatka, kotwice }, NA, NL, osS, "opaskaKapitana2115");
  g.userData.pomiar = pomiarOp; g.userData.cien = cien;
  g.userData.pierscien = { c1, c2, NA, NL, R: RR.length === NL + 1 ? RR.map((x) => x.map((v) => v - 0.0011)) : [R[0], R[1]] } satisfies PierscienOpaski; return g;
}
/** Opaska klubowa kapitana (sceny bez rozgrywek: ceremonie, feta) — jak engine/generatorBrandinguLig/edycje.opaskaKapitana dla
 *  zwykłego meczu: drugi kolor klubu, gdy nie jest biały; inaczej żółć kapitańska. Kontrast do rękawa pilnuje opaskaKapitana3D. */
export function opaskaKlubowa(kit: { baza: string; dodatek?: string }, druzyna?: DruzynaOpaski, /** G41: opaska z rozgrywek sceny (naszywkiObraz.opaskaSceny) — ta sama co w meczu */ zRozgrywek?: OpaskaKapitana3D | null): OpaskaKapitana3D {
  if (zRozgrywek) return zRozgrywek;
  if (druzyna) { const p = projektOpaskiKlubowej(druzyna, [kit.baza, kit.dodatek ?? kit.baza]); return { kolor: p.kolor, napis: "C", obwodka: p.obwodka, znak: p.znak }; } // 2.1.18: ten sam generator co mecz
  const d = kit.dodatek?.toLowerCase(); return { kolor: d && d !== "#ffffff" ? kit.dodatek! : "#ffd200", napis: "C" };
}
const bumpOpaski = new Map<string, THREE.CanvasTexture>();
/** Wypukłości tkaniny opaski (wspólne, „ultra” 2048×256): oczka dzianiny, zawinięte brzegi, ściegi przeszyć, wypukły haft „C”,
 *  pętelki rzepu i schodek zakładki. */
function wypuklosciOpaski(zC = true, wr: WariantOpaski = "A"): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  // G59 (zadanie 2): wypukłości w połowie rozdzielczości koloru na 4K (2048×256 zamiast 4096×512 — prążek, ściegi i rzep to łagodne
  // przejścia wysokości, z bliska bez różnicy; −8,4 MB karty); niższe profile jak dotąd (2048 / 1024)
  const W4 = Math.min(2048, zrodlo4k(OPH / OPW)), sk = W4 / OPW, kl = `${zC ? 1 : 0}|${W4}|${wr}`; const jest = bumpOpaski.get(kl); if (jest) return jest; // 2.1.18: rozdzielczość wg profilu; żałobna/własna — bez „C”
  const c = document.createElement("canvas"); c.width = W4; c.height = Math.round(OPH * sk); const g = c.getContext("2d")!; g.scale(sk, sk);
  g.fillStyle = "#808080"; g.fillRect(0, 0, OPW, OPH);
  // 2.1.18 (FILMY_ANALIZA: opaska gładka, ściśle przylega): gładka elastyczna taśma — bez oczek dzianiny, tylko delikatne
  // podłużne prążki gumy (co 6 px, amplituda ±4 z 255)
  if (wr === "A") {
    for (let y = 0; y < OPH; y += 6) { g.fillStyle = "#848484"; g.fillRect(0, y, OPW, 3); }
    for (const [y0, y1] of [[0, 24], [OPH, OPH - 24]] as const) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "#2a2a2a"); gr.addColorStop(1, "rgba(128,128,128,0)"); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), OPW, 24); } // zawinięcie
    for (const y of [17, OPH - 18]) for (let x = 0; x < OPW; x += 14) { g.fillStyle = "#505050"; g.fillRect(x, y, 9, 3); } // ściegi wciągają taśmę
  } else { // G59: B — prążek dzianiny co 3 j.; C — splot skośny; oba: lamówka jak sznurek (wypukła), ściegi przy lamówce
    if (wr === "B") for (let y = 0; y < OPH; y += 3) { g.fillStyle = "#9a9a9a"; g.fillRect(0, y, OPW, 1.2); g.fillStyle = "#6c6c6c"; g.fillRect(0, y + 2, OPW, 0.8); }
    else { g.save(); g.lineWidth = 1.6; g.strokeStyle = "#9c9c9c"; g.beginPath(); for (let x = -OPH; x < OPW; x += 4) { g.moveTo(x, 0); g.lineTo(x + OPH, OPH); } g.stroke(); g.restore(); }
    const L = OPH * (wr === "B" ? 0.055 : 0.05);
    for (const [y0, y1] of [[0, L], [OPH, OPH - L]] as const) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "#606060"); gr.addColorStop(0.5, "#c8c8c8"); gr.addColorStop(1, "#5a5a5a"); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), OPW, L); }
    for (const y of [OPH * (wr === "B" ? 0.085 : 0.08), OPH * (wr === "B" ? 0.915 : 0.92)]) for (let x = 0; x < OPW; x += 12) { g.fillStyle = "#505050"; g.fillRect(x, y - 0.5, 7, 3); g.fillStyle = "#a8a8a8"; g.fillRect(x, y, 7, 1.4); }
  }
  g.fillStyle = "#b4b4b4"; g.fillRect(OP_RZEP.x0, 0, 168, OPH); g.fillStyle = "#383838"; g.fillRect(OP_RZEP.x1 - 4, 0, 8, OPH); // zakładka (wyżej) i jej krawędź
  let z = 7654321; const los = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 6000; i++) { const v = 150 + Math.floor(los() * 90); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(OP_RZEP.x0 + los() * 166, 16 + los() * 222, 0.8 + los() * 1.6, 0, Math.PI * 2); g.fill(); } // runo rzepu (wypukłe pętelki)
  g.font = `900 ${OP_C.font}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  void zC; // 2.1.18: „C” jest nadrukiem (płaskie) — bez wypukłości haftu
  const b = new THREE.CanvasTexture(c); b.wrapS = THREE.RepeatWrapping; b.userData.wspolna = true; dostosujTeksture(b, undefined, { nazwa: "opaska-wypuklosci", scena: "wspolne" }); b.anisotropy = Math.max(8, b.anisotropy);
  bumpOpaski.set(kl, b); return b;
}
const geoKapitana = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Opaska kapitana 3D na LEWYM ramieniu (+x): pierścień na rękawie koszulki (grubość, zaokrąglone brzegi), skórowany jak koszulka. */
export function opaskaKapitana3D(rig: Rig, o0: OpaskaKapitana3D | null, lekka: boolean, kolorRekawa?: string, druga?: { kolor: string } | null) {
  // kolor z rozgrywek, ale ZAWSZE widoczny na rękawie (kontrast ≥ 3:1 — biały strój nie dostaje białej opaski); znak wodny ton w ton
  // przeliczony do koloru po korekcie kontrastu
  const o = o0 && kolorRekawa ? (() => { const r = opaskaNaRekaw({ ...o0, znak: o0.znak ?? o0.znaki }, kolorRekawa); return { kolor: r.kolor, napis: r.napis, obwodka: r.obwodka, kolorNapisu: r.kolorNapisu, krawedz: r.krawedz, kolor2: r.kolor2, obwodkaNapisu: r.obwodkaNapisu, wariant: o0.wariant,
    znak: o0.znak ? { ...o0.znak, kolor: r.kolor.toLowerCase() === o0.kolor.toLowerCase() ? o0.znak.kolor : tonWTon(r.kolor, 0.1) } : undefined, znaki: o0.znaki }; })() : o0;
  for (const sm of czesciSiatki(rig, ["Koszulka"])) { for (const st of sm.children.filter((c) => /^(opaskaKapitana2115|opaskaDruga2118)(Cien)?$/.test(c.name))) sm.remove(st);
    for (const st of sm.parent?.children.filter((c) => /^(opaskaKapitana2115|opaskaDruga2118)Plan[12]$/.test(c.name)) ?? []) { sm.parent!.remove(st); ((st as THREE.Mesh).material as THREE.Material).dispose(); } }
  for (const sm of czesciSiatki(rig, ["Koszulka"])) { uniformOpaski(sm.material as THREE.Material).value.set(0, 0); zdejmijMalowana(sm.material as THREE.Material); } // maska rękawu tylko tam, gdzie opaska jest
  // 2.1.18: druga opaska (żałobna drużyny albo własna z kreatora) — ta sama bryła: u kapitana na prawym ramieniu, inaczej na lewym
  if (druga) opaskaNaRamie3D(rig, { kolor: druga.kolor, napis: "" }, o ? -1 : 1, "opaskaDruga2118", lekka);
  if (o) opaskaNaRamie3D(rig, o, 1, "opaskaKapitana2115", lekka);
}
/** Geometria opaski na ramieniu `zn` dla siatki koszulki `sm` (ta sama ścieżka w grze i w strażniku parytetu 79). */
export function geometriaOpaskiNaRamie(sm: THREE.SkinnedMesh, zn: 1 | -1): THREE.BufferGeometry | null {
  // 2.2.0: z bliska postać nosi GĘSTĄ siatkę koszulki (pilkarzModel.ustawLod podmienia geoBaza/geoHD) — pierścień mierzony na niej, a maska
  // rękawa na obu; mierzony na zwykłej wpuszczał gęsty rękaw na taśmę (nadruk urywał się z tyłu ręki)
  const teraz = sm.geometry, hd = sm.userData.geoHD as THREE.BufferGeometry | undefined; if (hd) sm.geometry = hd;
  try { return opaskaZSiatki(sm, zn, [hd, sm.userData.geoBaza as THREE.BufferGeometry | undefined, teraz]); } finally { sm.geometry = teraz; }
}
function opaskaZSiatki(sm: THREE.SkinnedMesh, zn: 1 | -1, siatki: (THREE.BufferGeometry | undefined)[]): THREE.BufferGeometry | null {
  const os = osRamieniaGornego(sm.skeleton) ?? OS_RAMIENIA;
  const tb = brzegRekawa(sm.geometry, zn, os); if (tb == null) return null;
  // długi rękaw (bramkarz, termo pod spodem nie liczy się — to inna siatka): opaska w połowie ramienia, nad łokciem
  const dlugi = !!os.dl && tb > os.dl * 0.8;
  const t1 = +(dlugi ? os.dl! * 0.6 : tb - OPASKA_KAPITANA.odBrzegu).toFixed(4), t0 = +(t1 - OPASKA_KAPITANA.szer).toFixed(4);
  const zr = oblozenieReki([sm], t0, t1, [zn], GRUBOSC_OPASKI_KAPITANA, 0, os); if (!zr) return null;
  let g = geoKapitana.get(zr);
  if (!g) g = geometriaOpaskiKapitana(zr, t0, t1, os, sm.geometry, zn, new Set(sm.skeleton.bones.map((b, i) => (new RegExp(`upperarm.*_${zn > 0 ? "l" : "r"}$`, "i").test(b.name) ? i : -1)).filter((i) => i >= 0))), geoKapitana.set(zr, g);
  g.userData.opaska = { t0, t1, ...(g.userData.pomiar ?? {}) };
  morfyOpaski(g, sm.geometry, zn);
  for (const G of new Set(siatki)) if (G) maskaOpaski(sm, zn, os, t0, t1, g.userData.pierscien as PierscienOpaski | undefined, G); return g;
}
/** 2.1.18 (sylwetka 4K: morfy budowy — mięśnie, tusza — pogrubiają rękaw): opaska dostaje morfy najbliższego wierzchołka rękawa,
 *  więc odstęp 4–5 mm zostaje u każdej budowy (wcześniej rękaw przebijał opaskę od tyłu, a maskowało to duże przesunięcie głębi,
 *  które z kolei wyciągało opaskę przed tułów przy pasze — jasne drobiny i poszarpany koniec opaski z przodu). */
function morfyOpaski(g: THREE.BufferGeometry, kg: THREE.BufferGeometry, zn: 1 | -1) {
  const MK = kg.morphAttributes.position; if (!MK?.length || g.morphAttributes.position?.length || g.userData.morfyCPU) return;
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), K = kg.getAttribute("position"), C = 0.02, mp = new Map<string, number[]>(), key = (x: number, y: number, z: number) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`;
  for (let i = 0; i < K.count; i++) { if (K.getX(i) * zn < 0.12) continue; const k = key(K.getX(i), K.getY(i), K.getZ(i)); (mp.get(k) ?? mp.set(k, []).get(k)!).push(i); }
  const najblizszy = (x: number, y: number, z: number) => { let bd = 9, bi = -1; const cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of mp.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (K.getX(i) - x) ** 2 + (K.getY(i) - y) ** 2 + (K.getZ(i) - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    return bi; };
  const wzgl = kg.morphTargetsRelative, S = g.userData.siatka as { kr: Int16Array; NA: number; NL: number; os: number[] } | undefined;
  const delta = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, c: number) => (wzgl ? a.getComponent(i, c) : a.getComponent(i, c) - K.getComponent(i, c));
  if (!S) { // geometria bez siatki (zapas): najbliższy wierzchołek rękawu jak dawniej
    const naj = Int32Array.from({ length: P.count }, (_, v) => najblizszy(P.getX(v), P.getY(v), P.getZ(v)));
    g.morphAttributes.position = MK.map((a) => { const d = new Float32Array(P.count * 3); for (let v = 0; v < P.count; v++) { const i = naj[v]; if (i >= 0) for (let c = 0; c < 3; c++) d[v * 3 + c] = delta(a, i, c); } return new THREE.Float32BufferAttribute(d, 3); });
    g.morphTargetsRelative = true; return; }
  // G59 (gracz: „górna i dolna krawędź poszarpana i falująca”): morf brany wprost z NAJBLIŻSZEGO wierzchołka rękawu był szumem —
  // sąsiednie kierunki opaski dostawały przesunięcia różnych wierzchołków (także WZDŁUŻ ramienia), więc proste brzegi falowały u każdej
  // budowy (mięśnie, tusza). Teraz morf liczony raz na węzeł siatki (kierunek k × rząd wierzchu) i rozłożony na: składową wzdłuż osi
  // ramienia (średnia ±8 kierunków, dwa razy — brzegi zostają płaskimi pierścieniami), styczną (±4) i promieniową (±4 + lokalne
  // podniesienie tam, gdzie rękaw wypycha mocniej, dzwon ±8 — taśma nie wchodzi w rękaw); między rzędami [1 2 1]. Ściany brzegu idą
  // za rzędem brzegowym (bez rozrywania).
  const { kr, NA, NL } = S, A = new THREE.Vector3(...S.os).normalize(), R = NL + 1, wezel = new Int32Array(R * NA).fill(-1), nor = new Float32Array(R * NA * 3);
  for (let v = 0; v < P.count; v++) { const id = kr[2 * v + 1] * NA + kr[2 * v]; if (wezel[id] >= 0) continue; const nx = N.getX(v), ny = N.getY(v), nz = N.getZ(v);
    if (Math.abs(nx * A.x + ny * A.y + nz * A.z) > 0.2) continue; // wierzch (normalna promieniowa), nie ścianka brzegu
    wezel[id] = najblizszy(P.getX(v), P.getY(v), P.getZ(v)); nor[id * 3] = nx; nor[id * 3 + 1] = ny; nor[id * 3 + 2] = nz; }
  const kolo = (T: Float32Array, w: number, razy = 1) => { let a = T; for (let r = 0; r < razy; r++) { const o = new Float32Array(NA); for (let k = 0; k < NA; k++) { let s2 = 0; for (let j = -w; j <= w; j++) s2 += a[(k + j + NA) % NA]; o[k] = s2 / (2 * w + 1); } a = o; } return a; };
  const WEZLY = MK.map((a) => {
    const sOs: Float32Array[] = [], sPr: Float32Array[] = [], sSt: Float32Array[][] = [];
    for (let l = 0; l < R; l++) {
      const os = new Float32Array(NA), pr = new Float32Array(NA), st = [new Float32Array(NA), new Float32Array(NA), new Float32Array(NA)];
      for (let k = 0; k < NA; k++) { const id = l * NA + k, i = wezel[id]; if (i < 0) continue; const d = [delta(a, i, 0), delta(a, i, 1), delta(a, i, 2)], n = [nor[id * 3], nor[id * 3 + 1], nor[id * 3 + 2]];
        const ax = d[0] * A.x + d[1] * A.y + d[2] * A.z, rr = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], Av = [A.x, A.y, A.z]; os[k] = ax; pr[k] = rr; for (let c = 0; c < 3; c++) st[c][k] = d[c] - ax * Av[c] - rr * n[c]; }
      sOs.push(kolo(os, 8, 2));
      const p1 = kolo(pr, 4, 2), lift = new Float32Array(NA);
      for (let k = 0; k < NA; k++) { const nd = pr[k] - p1[k]; if (nd <= 0) continue; for (let j = -8; j <= 8; j++) { const q = (k + j + NA) % NA, w = 0.5 + 0.5 * Math.cos((Math.PI * j) / 9); lift[q] = Math.max(lift[q], nd * w); } }
      sPr.push(p1.map((x, k) => x + lift[k])); sSt.push(st.map((x) => kolo(x, 4, 2)));
    }
    const W = new Float32Array(R * NA * 3);
    for (let l = 0; l < R; l++) for (let k = 0; k < NA; k++) { const lw = [Math.max(0, l - 1), l, Math.min(NL, l + 1)], ww = [0.25, 0.5, 0.25];
      let ax = 0, rr = 0; const sc = [0, 0, 0]; for (let q = 0; q < 3; q++) { const L = lw[q]; ax += sOs[L][k] * ww[q]; rr += sPr[L][k] * ww[q]; for (let c = 0; c < 3; c++) sc[c] += sSt[L][c][k] * ww[q]; }
      rr = Math.max(rr, sPr[l][k]); const id = l * NA + k, n = [nor[id * 3], nor[id * 3 + 1], nor[id * 3 + 2]], Av = [A.x, A.y, A.z];
      for (let c = 0; c < 3; c++) W[id * 3 + c] = ax * Av[c] + rr * n[c] + sc[c]; }
    return W; });
  // G59 (zadanie 2): morfy NIE trafiają do karty — kształt osoby (budowa, tusza) jest stały w meczu, jak lodKsztalt.wypalKsztaltLod:
  // na CPU zostają tylko cele, które ruszają opaską (> 0,05 mm), na węzłach siatki (nie na wierzchołkach); wypalMorfyOpaski wpisuje
  // kształt w pozycje kopii geometrii każdej postaci i przelicza go tylko, gdy wagi tych celów się zmienią (zmiana budowy w kreatorze).
  const cele: number[] = [], dane: Float32Array[] = [];
  WEZLY.forEach((W, j) => { let mx = 0; for (let i = 0; i < W.length; i++) mx = Math.max(mx, Math.abs(W[i])); if (mx > 0.00005) { cele.push(j); dane.push(W); } });
  g.userData.morfyCPU = { cele, dane, bajty: dane.reduce((s2, d) => s2 + d.byteLength, 0), wszystkich: MK.length };
}
/** G59 (zadanie 2): kształt osoby wpisany w pozycje opaski (kopia geometrii tej postaci) zamiast 81 morfów w karcie; przeliczenie
 *  tylko przy zmianie wag celów, które ruszają opaską. Zwraca funkcję do onBeforeRender. */
function wypalMorfyOpaski(geo: THREE.BufferGeometry, sm: THREE.SkinnedMesh): THREE.BufferGeometry & { odswiez?: () => void } {
  const M = geo.userData.morfyCPU as { cele: number[]; dane: Float32Array[] } | undefined, S = geo.userData.siatka as { kr: Int16Array; NA: number } | undefined;
  if (!M || !S || !M.cele.length) return geo;
  const P0 = geo.getAttribute("position") as THREE.BufferAttribute, n = P0.count, baza = P0.array as Float32Array, poz = new Float32Array(baza.length);
  const h = new THREE.BufferGeometry() as THREE.BufferGeometry & { odswiez?: () => void }; for (const k of Object.keys(geo.attributes)) if (k !== "position") h.setAttribute(k, geo.attributes[k]);
  const PA = new THREE.BufferAttribute(poz, 3); h.setAttribute("position", PA); h.setIndex(geo.getIndex()); h.userData = geo.userData; h.boundingSphere = geo.boundingSphere; h.name = geo.name;
  const ostatnie = new Float32Array(M.cele.length).fill(NaN), kr = S.kr, NA = S.NA;
  h.odswiez = () => { const w = sm.morphTargetInfluences; let zm = false; for (let j = 0; j < M.cele.length; j++) { const x = w?.[M.cele[j]] ?? 0; if (x !== ostatnie[j]) { ostatnie[j] = x; zm = true; } } if (!zm) return;
    poz.set(baza); for (let j = 0; j < M.cele.length; j++) { const x = ostatnie[j]; if (Math.abs(x) < 1e-5) continue; const D = M.dane[j];
      for (let v = 0; v < n; v++) { const id = (kr[2 * v + 1] * NA + kr[2 * v]) * 3; poz[v * 3] += x * D[id]; poz[v * 3 + 1] += x * D[id + 1]; poz[v * 3 + 2] += x * D[id + 2]; } }
    PA.needsUpdate = true; };
  h.odswiez(); return h;
}
/** Atrybut `aOpaska` koszulki (x lewe, y prawe ramię): 1 w pasie opaski (wzdłuż osi ramienia ±4 mm poza brzegami, łagodnie
 *  do 0 w 6 mm), tylko wierzchołki z dominującą kością ramienia. Shader (bielizna3d.GLSL_OPASKA_MASKA) nie odsuwa tam rękawa. */
function maskaOpaski(sm: THREE.SkinnedMesh, zn: 1 | -1, os: OsRamienia, t0: number, t1: number, pr?: PierscienOpaski, G: THREE.BufferGeometry = sm.geometry) {
  const P = G.getAttribute("position"), SI = G.getAttribute("skinIndex"), SW = G.getAttribute("skinWeight"); if (!P || !SI || !SW) return;
  let A = G.getAttribute("aOpaska") as THREE.BufferAttribute | undefined; if (!A) { A = new THREE.Float32BufferAttribute(new Float32Array(P.count * 4), 4); for (let i = 0; i < P.count; i++) A.setXYZW(i, 0, 0, -9, 9); G.setAttribute("aOpaska", A); }
  const ud = G.userData as { maskaOp?: Record<string, boolean> }, kl = `${zn}|${t0}|${t1}`; if ((ud.maskaOp ??= {})[kl]) return; ud.maskaOp[kl] = true;
  const kosci = new Set(sm.skeleton.bones.map((b, i) => (new RegExp(`(upper|lower)arm.*_${zn > 0 ? "l" : "r"}$`, "i").test(b.name) ? i : -1)).filter((i) => i >= 0)), d = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { if (P.getX(i) * zn <= 0) continue; let bm = -1, wm = 0; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w > wm) { wm = w; bm = SI.getComponent(i, c); } } 
    d.set(Math.abs(P.getX(i)), P.getY(i), P.getZ(i)).sub(os.O); const tt = d.dot(os.A);
    // 2.2.0: położenie względem taśmy (z — na jej szerokości 0..1, w — nad pierścieniem w metrach) na KAŻDYM wierzchołku tej strony: liniowe
    // wzdłuż ramienia, więc cięcie rękawa pod taśmą jest proste na piksel, nie po trójkątach (dawniej zęby i dziury przy brzegach)
    if (pr) { const x1 = d.dot(os.X1) - pr.c1, x2 = d.dot(os.X2) - pr.c2, f = (tt - t0) / (t1 - t0), W = pr.R[Math.round(Math.min(1, Math.max(0, f)) * (pr.R.length - 1))];
      A.setZ(i, f); A.setW(i, Math.hypot(x1, x2) - W[((Math.round(((Math.atan2(x2, x1) + Math.PI) / (2 * Math.PI)) * pr.NA) % pr.NA) + pr.NA) % pr.NA]); }
    // 2.1.18 (ciało 4K: „rozdarty” tył opaski): wierzchołki tyłu rękawa przy pasze mają dominującą kość barku/tułowia — liczy się
    // odległość od osi ramienia (≤ 11 cm jak bzRamie w shaderze), nie tylko kość ramienia
    if (!kosci.has(bm) && d.clone().addScaledVector(os.A, -tt).length() > 0.11) continue;
    const poza = Math.max(t0 - 0.004 - tt, tt - t1 - 0.004, 0), w = 1 - Math.min(1, poza / 0.006);
    if (w > 0) A.setComponent(i, zn > 0 ? 0 : 1, Math.max(A.getComponent(i, zn > 0 ? 0 : 1), w)); }
  A.needsUpdate = true;
}
let gradC: THREE.DataTexture | null = null;
/** G59: gradient alfy cienia pod krawędzią opaski (v 1 → pełny, v 0 → brak; miękko, kwadratowo). */
function gradientCienia(): THREE.DataTexture { if (gradC) return gradC; const n = 32, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const v = i / (n - 1), a = Math.round(255 * v * v); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = a; d[i * 4 + 3] = 255; }
  gradC = new THREE.DataTexture(d, 1, n); gradC.needsUpdate = true; gradC.magFilter = THREE.LinearFilter; gradC.minFilter = THREE.LinearFilter; gradC.userData.wspolna = true; return gradC; }
/** 2.2.0: rozciągnięcie poziome rysunku opaski dla TEJ bryły (kształt osoby już wypalony): ile metrów na piksel płótna jest w pionie
 *  (szerokość taśmy / OPH) wobec poziomu (łuk zewnętrznej strony u 0,19–0,31 / OPW). „C”, znak i herb mają na ramieniu proporcje oryginału.
 *  Zaokrąglone do 0,05 — podobne budowy dzielą teksturę. */
export function rozciagniecieOpaski(g: THREE.BufferGeometry): number {
  const P = g.getAttribute("position"), U = g.getAttribute("uv"); if (!P || !U) return OP_C.sx;
  const rz = new Map<number, [number, number, number, number]>(); let d0: [number, THREE.Vector3] | null = null, d1: [number, THREE.Vector3] | null = null;
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (u < 0.188 || u > 0.312) continue;
    if (Math.abs(v - 0.5) < 0.01) rz.set(Math.round(u * 1e4), [u, P.getX(i), P.getY(i), P.getZ(i)]);
    if (Math.abs(u - 0.25) < 0.004) { const p = new THREE.Vector3().fromBufferAttribute(P, i); if (Math.abs(v - 0.125) < 0.01) d0 = [v, p]; if (Math.abs(v - 0.875) < 0.01) d1 = [v, p]; } }
  const L = [...rz.values()].sort((a, b) => a[0] - b[0]); if (L.length < 4 || !d0 || !d1) return OP_C.sx;
  let luk = 0; for (let i = 1; i < L.length; i++) luk += Math.hypot(L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2], L[i][3] - L[i - 1][3]);
  const poz = luk / ((L[L.length - 1][0] - L[0][0]) * OPW), pion = d0[1].distanceTo(d1[1]) / ((d1[0] - d0[0]) * OPH);
  const sx = pion / Math.max(1e-9, poz); return Number.isFinite(sx) ? Math.round(Math.min(1.6, Math.max(0.6, sx)) * 20) / 20 : OP_C.sx;
}
/** Bryła opaski na ramieniu `zn` (+1 lewe, −1 prawe): pierścień dociśnięty do rękawa (oś ramienia), skórowany jak koszulka —
 *  porusza się z ramieniem 1:1 w każdej animacji. */
function opaskaNaRamie3D(rig: Rig, o: OpaskaKapitana3D, zn: 1 | -1, nazwa: string, lekka: boolean) {
  const sm = czesciSiatki(rig, ["Koszulka"])[0]; if (!sm) return;
  if (!sm.isSkinnedMesh || !sm.skeleton) return;
  const t0b = typeof performance !== "undefined" ? performance.now() : 0;
  const g0 = geometriaOpaskiNaRamie(sm, zn); if (!g0) return;
  // G59 (zadanie 2): kształt osoby wypalony w kopię pozycji (bez 81 morfów w karcie) — przeliczany przy zmianie wag rękawu
  const g = wypalMorfyOpaski(g0, sm);
  const wr = wariantOpaski(o.wariant), tex = teksturaOpaskiKapitana(o, rozciagniecieOpaski(g)), bump = lekka ? null : wypuklosciOpaski(!!o.napis, wr);
  // G59: materiał wg wariantu — A: dzianina matowa (jak dotąd); B: przędza z połyskiem (sheen mocniejszy, mniej szorstka); C: satyna
  // żakardowa (gładsza, lekka warstwa lakieru połysku). Słaby telefon (lekka): Lambert bez wypukłości — jak dotąd.
  const MAT = { A: { roughness: 0.78, sheen: 0.5, sheenRoughness: 0.5, bumpScale: 0.9, clearcoat: 0 }, B: { roughness: 0.66, sheen: 0.85, sheenRoughness: 0.38, bumpScale: 1.1, clearcoat: 0 }, C: { roughness: 0.55, sheen: 0.6, sheenRoughness: 0.3, bumpScale: 0.7, clearcoat: 0.1 } }[wr];
  const m = lekka ? new THREE.MeshLambertMaterial({ color: tex ? "#ffffff" : o.kolor, map: tex, side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ color: tex ? "#ffffff" : o.kolor, map: tex, roughness: MAT.roughness, metalness: 0, side: THREE.DoubleSide,
    bumpMap: bump, bumpScale: MAT.bumpScale, sheen: MAT.sheen, sheenRoughness: MAT.sheenRoughness, sheenColor: new THREE.Color(o.kolor).lerp(new THREE.Color("#ffffff"), 0.4), clearcoat: MAT.clearcoat, clearcoatRoughness: 0.45 }); // „ultra”: dzianina (wypukłości oczek, haft, rzep) i żywy połysk włókna
  m.name = nazwa;
  // styk ramienia z tułowiem (poza spoczynkowa): opaska rysowana o włos przed koszulką — brzeg bez postrzępionej linii przecięcia.
  // 2.1.24 [postac] (zrzuty S3: „opaska odstaje od ramienia”): bez przesunięcia zależnego od nachylenia (polygonOffsetFactor) —
  // przy krawędzi sylwetki ramienia nachylenie rośnie bez granic, więc factor −3 wyciągał przed rękaw dalszą połowę taśmy (obie
  // strony, DoubleSide) i ścianki brzegów sięgające 4 mm w głąb: z boku taśma wyglądała jak odstający płat z postrzępionym końcem.
  // Wierzch opaski leży ~1 mm nad rękawem, a opaska jest tylko na planie bliskim (LOD 0) — tam głębia rozróżnia 1 mm bez pomocy;
  // zostaje małe stałe przesunięcie (units) na styk z tułowiem.
  m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -4;
  // 2.2.0: przy pasze taśma leży za tkaniną tułowia także w głębi obrazu (do 9 mm) — klatka zasłania ją gładką linią, bez poszarpanego rogu
  { const pop = m.onBeforeCompile.bind(m), kl = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (sh, ren) => { pop(sh, ren); sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
{ float dP = abs(fract(uv.x - 0.25) - 0.5) * 6.2832; vec4 dalej = projectionMatrix * (mvPosition - vec4(0.0, 0.0, 0.009 * (1.0 - smoothstep(0.7, 1.9, dP)), 0.0)); gl_Position.z = dalej.z / dalej.w * gl_Position.w; }`); }; m.customProgramCacheKey = () => `${kl()}|opPacha1`; }
  const maluj = !lekka && nazwa === "opaskaKapitana2115";
  if (maluj) m.visible = false; // z bliska rysuje ją sama tkanina rękawa; bryła (kształt, pomiary) zostaje dla dalszych planów
  skorowany(rig, "Koszulka", g, m, nazwa);
  { const op = sm.children.find((c) => c.name === nazwa) as THREE.SkinnedMesh | undefined; if (op && g.odswiez) { const f = g.odswiez; op.onBeforeRender = () => f(); } }
  // G59 (B/C): miękki cień pod krawędzią na rękawie — gradient alfy po v, bez zapisu głębi, przed rękawem o włos
  for (const st of sm.children.filter((c) => c.name === nazwa + "Cien")) sm.remove(st);
  const gc = g.userData.cien as THREE.BufferGeometry | undefined;
  if (gc && !lekka && wr !== "A") { morfyOpaski(gc, sm.geometry, zn); const gcw = wypalMorfyOpaski(gc, sm);
    const mc = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.34, alphaMap: gradientCienia(), depthWrite: false, side: THREE.DoubleSide }); mc.name = nazwa + "Cien"; mc.polygonOffset = true; mc.polygonOffsetUnits = -6;
    skorowany(rig, "Koszulka", gcw, mc, nazwa + "Cien");
    const oc = sm.children.find((c) => c.name === nazwa + "Cien") as THREE.SkinnedMesh | undefined;
    if (oc) { oc.renderOrder = 1; if (gcw.odswiez) { const f = gcw.odswiez; oc.onBeforeRender = () => f(); } } }
  if (!lekka) opaskaPlanow(rig, sm, g, tex, o.kolor, nazwa);
  // 2.1.18: pod opaską shader nie odsuwa rękawa (maska aOpaska × uOpaska) — rękaw dociśnięty, bez przebić w ruchu
  for (const k of czesciSiatki(rig, ["Koszulka"])) { const mm = k.material as THREE.Material; uniformOpaski(mm).value.setComponent(zn > 0 ? 0 : 1, 1);
    // 2.2.0: nadruk na tkaninie rękawa (bielizna3d.malowanaOpaska); żałobna i własna (bez nadruku) zostają samą bryłą
    const pr = g0.userData.pierscien as PierscienOpaski | undefined; if (maluj && tex && pr) { const os = osRamieniaGornego(sm.skeleton) ?? OS_RAMIENIA, u = malowanaOpaska(mm); u.uOpTex.value = tex; u.uOpStrona.value = zn; u.uOpO.value.copy(os.O); u.uOpX1.value.copy(os.X1); u.uOpX2.value.copy(os.X2); u.uOpC.value.set(pr.c1, pr.c2); } }
  { const op = sm.children.find((c) => c.name === nazwa) as THREE.Mesh | undefined; if (op) { op.userData.pomiarPamieci = pomiarPamieciOpaski(op, typeof performance !== "undefined" ? performance.now() - t0b : 0);
    if (typeof window !== "undefined") (window as unknown as { __opaskaPamiec?: unknown }).__opaskaPamiec = op.userData.pomiarPamieci; } }
}
/** 2.2.0: opaska na planie średnim i dalekim (kamera TV). Koszulka planu bliskiego jest tam ukryta razem ze swoimi dziećmi, więc opaska
 *  znikała od kilkunastu metrów. Ta sama geometria i tekstura jako osobne siatki obok koszulki, widoczne tylko na swoim planie
 *  (userData.lod — pilkarzModel.ustawLod); odsunięte o ODSTEP_PLANU, bo uproszczony rękaw odbiega od pełnego o kilka milimetrów. */
const ODSTEP_PLANU = { 1: 0.007, 2: 0.01 } as const, GLEBIA_PLANU = 0.035; // przesunięcie samej głębi ku kamerze [m]: uproszczony rękaw nie przykrywa opaski, a druga strona ramienia (≥ 10 cm dalej) nadal ją zasłania
function opaskaPlanow(rig: Rig, sm: THREE.SkinnedMesh, g: THREE.BufferGeometry, tex: THREE.Texture | null, kolor: string, nazwa: string) {
  const rodzic = sm.parent; if (!rodzic) return;
  let sPlany = false; rig.korzen.traverse((x) => { if (x.userData.lod === 1 || x.userData.lod === 2) sPlany = true; }); if (!sPlany) return; // okno 360°, portrety: tylko plan bliski
  const akt = (rig.g?.userData.lodAkt as number | undefined) ?? 0;
  for (const n of [1, 2] as const) {
    const m = new THREE.MeshStandardMaterial({ color: tex ? "#ffffff" : kolor, map: tex, roughness: 0.78, metalness: 0, side: THREE.DoubleSide }); m.name = `${nazwa}Plan${n}`; // jak strój planu (światło otoczenia sceny)
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed += normal * ${ODSTEP_PLANU[n].toFixed(4)};`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n{ vec4 blizej = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, ${GLEBIA_PLANU}, 0.0 ) ); gl_Position.z = blizej.z / blizej.w * gl_Position.w; }`); }; m.customProgramCacheKey = () => `opaskaPlan${n}`;
    const r = new THREE.SkinnedMesh(g, m); r.name = `${nazwa}Plan${n}`; r.position.copy(sm.position); r.quaternion.copy(sm.quaternion); r.scale.copy(sm.scale); r.bind(sm.skeleton, sm.bindMatrix); r.bindMode = sm.bindMode;
    r.frustumCulled = sm.frustumCulled; r.boundingSphere = sm.boundingSphere?.clone() ?? null; r.castShadow = false; r.userData.czesc = "Dodatek2110"; r.userData.lod = n; r.visible = akt === n; rodzic.add(r); }
}
/** G59 (zadanie 2): pamięć bryły opaski — wierzchołki, morfy, bajty geometrii (bufory + tekstura morfów three: 4 float na wierzchołek
 *  i cel) i tekstur (RGBA + mipmapy ×4/3), czas budowy (ms). Diagnostyka: window.__opaskaPamiec (ostatnia opaska). */
export function pomiarPamieciOpaski(op: THREE.Mesh, ms: number) {
  const g = op.geometry, n = g.getAttribute("position")?.count ?? 0, mp = g.morphAttributes.position?.length ?? 0;
  let geo = g.getIndex()?.array.byteLength ?? 0; for (const k of Object.keys(g.attributes)) geo += (g.attributes[k].array as ArrayLike<number> & { byteLength: number }).byteLength;
  const morfyGpu = mp ? n * mp * 16 : 0, cpuMorfy = ((g.userData.morfyCPU as { bajty?: number } | undefined)?.bajty ?? 0) + (g.morphAttributes.position ?? []).reduce((s2, a) => s2 + (a.array as Float32Array).byteLength, 0);
  const tex = (t: THREE.Texture | null | undefined) => { const i = t?.image as { width?: number; height?: number } | undefined; return i?.width ? Math.round((i.width * (i.height ?? 0) * 4 * 4) / 3) : 0; };
  const m = op.material as THREE.MeshStandardMaterial;
  const mapa = m.map?.image as { width?: number; height?: number } | undefined, bump = m.bumpMap?.image as { width?: number; height?: number } | undefined;
  const mc = g.userData.morfyCPU as { cele: number[] } | undefined;
  return { wierzcholki: n, trojkaty: (g.getIndex()?.count ?? n) / 3, morfy: mp, morfyWypalone: mc?.cele.length ?? 0, bajtyGeometrii: geo, bajtyMorfowGpu: morfyGpu, bajtyMorfowCpu: cpuMorfy, bajtyTekstur: tex(m.map) + tex(m.bumpMap),
    mapa: mapa ? `${mapa.width}×${mapa.height}` : "-", wypuklosci: bump ? `${bump.width}×${bump.height}` : "-", msBudowy: +ms.toFixed(1) };
}

// ——— tatuaż poza przedramieniem: naklejka na siatce (ramię, łydka, szyja) ———
/** Kawałek siatki `geo` (trójkąty w polu naklejki) z UV z rzutu walcowego: oś `os` przez `c`, kierunek patrzenia `u`. */
function naklejka(geo: THREE.BufferGeometry, c: V3, os: V3, u: V3, wys: number, szer: number, odstep: number, filtr: (p: V3) => boolean): THREE.BufferGeometry | null {
  const P = geo.getAttribute("position"), N = geo.getAttribute("normal"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight"), I = geo.getIndex();
  if (!P || !N || !SI || !SW || !I) return null;
  const v = new THREE.Vector3().crossVectors(os, u).normalize(), p = new THREE.Vector3(), d = new THREE.Vector3();
  const uv = new Map<number, [number, number] | null>();
  const uvW = (i: number) => { if (uv.has(i)) return uv.get(i)!; p.fromBufferAttribute(P, i); let w: [number, number] | null = null;
    if (filtr(p)) { d.copy(p).sub(c); const t = d.dot(os); d.addScaledVector(os, -t); const r = d.length(); if (r > 1e-4 && d.dot(u) / r > -0.1) { const a = Math.atan2(d.dot(v), d.dot(u)); w = [(a * r) / szer + 0.5, t / wys + 0.5]; } }
    uv.set(i, w); return w; };
  const pos: number[] = [], uvs: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], mapa = new Map<number, number>();
  for (let k = 0; k < I.count; k += 3) {
    const tri = [I.getX(k), I.getX(k + 1), I.getX(k + 2)], w = tri.map(uvW);
    if (w.some((x) => !x)) continue;
    if (!w.some((x) => x![0] > -0.02 && x![0] < 1.02 && x![1] > -0.02 && x![1] < 1.02)) continue;
    for (const [j, i] of tri.entries()) {
      let n = mapa.get(i);
      if (n == null) { n = pos.length / 3; mapa.set(i, n); p.fromBufferAttribute(P, i); d.fromBufferAttribute(N, i).normalize(); p.addScaledVector(d, odstep); pos.push(p.x, p.y, p.z); uvs.push(w[j]![0], w[j]![1]); for (let q = 0; q < 4; q++) { si.push(SI.getComponent(i, q)); sw.push(SW.getComponent(i, q)); } }
      idx.push(n);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const geoNaklejek = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
/** Tatuaż w miejscu z kreatora: ramię (pod rękawem koszulki — część poniżej krawędzi), łydka (widać przy zrolowanych getrach), szyja.
 *  Termo / długi rękaw: ramię bez naklejki (materiał przedramienia bez mapy skóry). */
export function tatuazNaklejka(rig: Rig, miejsce: "ramieL" | "ramieP" | "lydka" | "szyja", tekstura: THREE.Texture | null, wielkosc: number, lekka: boolean, skoraLydkiOd: number | null) {
  if (!tekstura) return;
  const sk = [0.7, 0.85, 1][wielkosc] ?? 0.85;
  let czesc = "Skora", c: V3, os: V3, u: V3, wys: number, szer: number, filtr: (p: V3) => boolean, odstep = 0.0012;
  if (miejsce === "ramieL" || miejsce === "ramieP") {
    czesc = "Przedramie"; const zn = miejsce === "ramieL" ? 1 : -1;
    const sm = czesciSiatki(rig, ["Przedramie"])[0]; const mm = sm?.material as THREE.MeshStandardMaterial | undefined; if (!sm || !mm?.map) return; // termo / długi rękaw
    const t = -0.085; c = O.clone().addScaledVector(A, t); c.x *= zn; os = A.clone(); os.x *= zn; os.negate();
    u = new THREE.Vector3(zn * 0.9, 0.2, 0.45); u.addScaledVector(os, -u.dot(os)).normalize(); wys = 0.085 * sk; szer = 0.07 * sk;
    filtr = (p) => p.x * zn > 0.2;
  } else if (miejsce === "lydka") {
    if (skoraLydkiOd == null || skoraLydkiOd > 0.475) return; const od = skoraLydkiOd; czesc = "Getry"; c = new THREE.Vector3(-0.105, od + 0.04 * sk + 0.004, 0.0); os = new THREE.Vector3(0, 1, 0); u = new THREE.Vector3(-0.35, 0, -1).normalize(); wys = 0.08 * sk; szer = 0.06 * sk; odstep = 0.0016;
    filtr = (p) => p.x < -0.02 && p.y > od + 0.002;
  } else { c = new THREE.Vector3(0, 1.618, 0.03); os = new THREE.Vector3(0, 1, 0); u = new THREE.Vector3(1, 0, 0.25).normalize(); wys = 0.045 * sk; szer = 0.05 * sk; filtr = (p) => p.y > 1.585 && p.y < 1.665 && Math.abs(p.x) < 0.1; }
  const sm = czesciSiatki(rig, [czesc])[0]; if (!sm) return;
  const klucz = `${miejsce}|${sk}`; let mm = geoNaklejek.get(sm.geometry); if (!mm) { mm = new Map(); geoNaklejek.set(sm.geometry, mm); }
  if (!mm.has(klucz)) mm.set(klucz, naklejka(sm.geometry, c, os, u, wys, szer, odstep, filtr));
  const geo = mm.get(klucz); if (!geo) return;
  const m = lekka ? new THREE.MeshLambertMaterial({ map: tekstura, transparent: true, depthWrite: false }) : new THREE.MeshStandardMaterial({ map: tekstura, transparent: true, depthWrite: false, roughness: 0.7 });
  m.opacity = 0.82; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.name = "tatuaz2110";
  skorowany(rig, czesc, geo, m, "tatuaz2110");
}


/** Pozy strażnika opaski (obrót kości ramienia/przedramienia w radianach, układ kości modelu): bieg, sprint, strzał, ręce w górze,
 *  upadek, cieszynka — opaska ma przylegać w KAŻDEJ (WSPOLNE_ZASADY: strój przylega w każdym ruchu). */
export const POZY_STRAZNIKA_OPASKI: { nazwa: string; ramie: [number, number, number]; lokiec: number }[] = [
  { nazwa: "spoczynek", ramie: [0, 0, 0], lokiec: 0 }, { nazwa: "bieg — ręka w przód", ramie: [-0.7, 0, 0], lokiec: -1.2 },
  { nazwa: "bieg — ręka w tył", ramie: [0.6, 0, 0], lokiec: -1.0 }, { nazwa: "sprint — pełny wymach", ramie: [-1.1, 0, 0.1], lokiec: -1.5 },
  { nazwa: "strzał — ręka w bok", ramie: [0, 0, 0.9], lokiec: -0.3 }, { nazwa: "ręce w górze (cieszynka)", ramie: [0, 0, 2.4], lokiec: -0.2 },
  { nazwa: "upadek — ręce przed siebie", ramie: [-1.5, 0, 0.2], lokiec: -0.1 }, { nazwa: "skręt ramienia", ramie: [0, 0.8, 0.4], lokiec: -0.8 },
];
/** Strażnik opaski w ruchu: każdy wierzchołek wierzchu opaski i jego punkt na rękawie (trójkąt + barycentryczne) skórowane w pozie;
 *  odległość ze znakiem wzdłuż normalnej skórowanego trójkąta. `odstaje` (m) — największy odstęp, `wchodzi` (m) — rękaw nad
 *  wierzchem opaski (przebicie). Najgorsza poza po nazwie. */
export function opaskaWRuchu(kosz: THREE.SkinnedMesh, zn: 1 | -1): { odstaje: number; wchodzi: number; pozaO: string; pozaW: string; n: number; bezRekawa: number } | null {
  const geo = geometriaOpaskiNaRamie(kosz, zn), K = geo?.userData.kotwice as number[] | undefined; if (!geo || !K) return null;
  const sk = kosz.skeleton, L = zn > 0 ? "l" : "r", ba = sk.bones.find((b) => new RegExp(`upperarm.*_${L}$`, "i").test(b.name)), bl = sk.bones.find((b) => new RegExp(`lowerarm.*_${L}$`, "i").test(b.name));
  if (!ba || !bl) return null;
  const op = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial()); op.bind(sk, kosz.bindMatrix); op.bindMode = kosz.bindMode;
  const pO = geo.getAttribute("position"), nO = geo.getAttribute("normal"), q0 = ba.quaternion.clone(), q1 = bl.quaternion.clone();
  const p = new THREE.Vector3(), a = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], q = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const pkt = (i: number) => { q.set(0, 0, 0); for (let j = 0; j < 3; j++) { kosz.getVertexPosition(K[6 * i + j], a[j]); q.addScaledVector(a[j], K[6 * i + 3 + j]); } n.crossVectors(e1.subVectors(a[1], a[0]), e2.subVectors(a[2], a[0])).normalize(); };
  // wierzch (normalna promieniowa) i znak normalnej rękawu w spoczynku (na zewnątrz = w stronę opaski)
  const wierzch: number[] = [], znak: number[] = []; kosz.updateMatrixWorld(true); sk.update();
  const osW = (geo.userData.siatka as { os?: number[] } | undefined)?.os ? new THREE.Vector3(...(geo.userData.siatka as { os: [number, number, number] }).os).normalize() : null;
  for (let i = 0; i < pO.count; i++) { if (K[6 * i] < 0) continue; pkt(i); op.getVertexPosition(i, p); const d = p.clone().sub(q); const nn = new THREE.Vector3().fromBufferAttribute(nO, i);
    if (nn.dot(d.clone().normalize()) < 0.5 || d.length() > 0.012) continue; if (osW && Math.abs(nn.dot(osW)) > 0.6) continue; /* G59: zaokrąglona ścianka brzegu (normalna wzdłuż osi) to nie wierzch */ wierzch.push(i); znak.push(Math.sign(d.dot(n)) || 1); }
  let odst = 0, wch = 0, pozaO = "", pozaW = "";
  for (const P of POZY_STRAZNIKA_OPASKI) {
    ba.quaternion.copy(q0); bl.quaternion.copy(q1); ba.rotateX(P.ramie[0]); ba.rotateY(P.ramie[1]); ba.rotateZ(zn * P.ramie[2]); bl.rotateX(P.lokiec); kosz.updateMatrixWorld(true); sk.update();
    for (let w = 0; w < wierzch.length; w++) { const i = wierzch[w]; pkt(i); op.getVertexPosition(i, p); const h = p.sub(q).dot(n) * znak[w];
      if (h > odst) { odst = h; pozaO = P.nazwa; } if (-h > wch) { wch = -h; pozaW = P.nazwa; } } }
  ba.quaternion.copy(q0); bl.quaternion.copy(q1); kosz.updateMatrixWorld(true); sk.update();
  return { odstaje: odst, wchodzi: wch, pozaO, pozaW, n: wierzch.length, bezRekawa: K.filter((_, j) => j % 6 === 0 && K[j] < 0).length / (K.length / 6) };
}
