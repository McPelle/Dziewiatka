// Ludzie z upieczoną pozą. Prawdziwa postać z generatora gry (ten sam model co zawodnicy: strój, twarz, włosy, dodatki) staje w swojej pozie i raz
// zapisuje się do zwykłej siatki — bez szkieletu, bez liczenia pozy co klatkę, dwa–trzy wywołania rysowania na osobę w kadrze.
// Zastępuje „pionki” z walców (otoczenieMeczu/sylwetkiOsob) u stewardów, policji, ratowników, mediów, na ławkach i u podających piłki.
// Wpięcie: łatki do otoczenieNowejSceny/ludzie.ts w podlaczenie/laty.mjs.
import * as THREE from "three";
import { klatkaRig } from "../../../../src/ui/three/pilkarzModel";
import { ustawLodSceny } from "../../../../src/ui/three/lodKsztalt";
import { glebokoscPiersi } from "../../../../src/ui/three/receOdStroju";
import { ustawPozeZdjecia, type Postac, type PozaZdjecia } from "../../../../src/ui/three/zawodnik3d";
import { rekiFotoreportera } from "../../../../src/ui/three/otoczenieMeczu/sceneria3d";
import { postacZUbioru } from "../../../../src/ui/three/osoby3d";
import { ubiorOsoby, type WarunkiOsoby } from "../../../../src/ui/ubiorOsob";
import { dnaTla } from "../../../../src/engine/dna";
import { KIBIC_MODEL_INDEKSY } from "../../../../src/ui/three/zasoby/kibicModelDane";
import { LUDZIE_BLISKO_INDEKSY } from "../../../../src/ui/three/zasoby/ludzieBliskoDane";
import { normalneSkory } from "../../../../src/ui/three/twarzMeczu/ksztaltTwarzy4k";
import { listaZOczek } from "../../../../src/ui/three/lzejszaOdziez";
import type { SylwetkiOsob, WpisSylwetki } from "../../../../src/ui/three/otoczenieMeczu/sylwetkiOsob";
import { PILKA } from "../../../../src/ui/mecz3d/rdzen/stale";
import { tylkoNaKarcie } from "./naKarcie";
import { oddajWzorzec } from "./oddajWzorzec";
import { barwa8, nor8, uv16, wspolne, wspolnyAtrybut, zakres, type Atrybut } from "./atrybuty";
import { dlonie } from "./cialo3d";
import { silnikRysowania } from "./porzadki";
import { postacZUbioruKroki } from "./osobyKroki";
import { drzewo, oddechKroku, pora, przesuniecieOsoby, widok, wKrokach, zawolajKroki, zKrokami } from "./szybkieWczytanie";

interface Bryla { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[] }
/** ŻYCIE UPIECZONYCH: kto stoi przy boisku bez szkieletu, obraca głowę za piłką, przenosi ciężar, oddycha i mruga, a liczy to karta. Wspólne dla wszystkich siatek osoby. Obroty [rad]: w bok, w dół, przechył — głowy na szyi (`uGl` wokół `uGlP`)
 *  i tułowia na miednicy (`uTu` wokół `uMied`); `uOd` — oddech [m]. */
interface Ruch { uGl: { value: THREE.Vector3 }; uGlP: { value: THREE.Vector3 }; uTu: { value: THREE.Vector3 }; uMied: { value: THREE.Vector3 }; uOd: { value: number }; /** mrugnięcie 0–1 (JL1: upieczeni mieli nieruchome powieki) i obrót oraz skala głowy w upieczonej pozie: przesunięcia powiek są wspólne dla wszystkich i spoczynkowe */ uMr: { value: number }; uMrM: { value: THREE.Matrix3 } }
const nowyRuch = (wys = 1): Ruch => ({ uGl: { value: new THREE.Vector3() }, uGlP: { value: new THREE.Vector3(0, 1.5 * wys, 0) }, uTu: { value: new THREE.Vector3() }, uMied: { value: new THREE.Vector3(0, wys, 0) }, uOd: { value: 0 }, uMr: { value: 0 }, uMrM: { value: new THREE.Matrix3() } });
/** Gotowa siatka osoby: plan bliski, średni i daleki (bliskiego może nie być). `wlasc` — kto ją nosi; druga osoba z tymi samymi siatkami rusza się po swojemu (`zWlasnymRuchem`). */
export interface Upieczona { lod: [Bryla[], Bryla[], Bryla[]]; wys: number; gl: Ruch; wlasc?: object }

const W = new THREE.Matrix4(), S = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3();

// Lżejszy zapis (na karcie leżało 82 MB samych liczb zmiennoprzecinkowych): miejsce w pozie po 2 bajty na oś (zakres ±4 m, dokładność 0,12 mm), normalna i barwa po bajcie, reszta w połówkach.
// Wspólne dla wszystkich osób z tą samą siatką: poza spoczynkowa (shadery liczą z niej tylko strefy: twarz, szyja, pasy), trójkąty, uv i kierunek tkaniny.
const ZASIEG = 4, kl16 = (x: number) => Math.max(-32767, Math.min(32767, Math.round(x)));
/** czwarta liczba: ile wierzchołek idzie za tułowiem i głową (`wagaKosci`, zapisana połowa) */ const poz16 = (p: Float32Array, wg: Float32Array) => { const n = p.length / 3, q = new Int16Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) q[i * 4 + k] = kl16((p[i * 3 + k] / ZASIEG) * 32767); q[i * 4 + 3] = kl16(wg[i] * 0.5 * 32767); } return new THREE.BufferAttribute(q, 4, true); };
/** Normalna w pozie: dwie liczby po 2 bajty (rzut na ośmiościan) zamiast czterech bajtów. Tyle samo miejsca, a dokładność ponad sto razy lepsza (po bajcie na oś: skok co ok. pół stopnia). */
const norOkt = (p: Float32Array) => { const n = p.length / 3, q = new Int16Array(n * 2), zn = (x: number) => (x >= 0 ? 1 : -1); for (let i = 0; i < n; i++) { const a = p[i * 3], b = p[i * 3 + 1], c = p[i * 3 + 2], s = Math.abs(a) + Math.abs(b) + Math.abs(c) || 1; let x = a / s, y = b / s; if (c < 0) { const u = (1 - Math.abs(y)) * zn(x); y = (1 - Math.abs(x)) * zn(y); x = u; } q[i * 2] = kl16(x * 32767); q[i * 2 + 1] = kl16(y * 32767); } return new THREE.BufferAttribute(q, 2, true); };
const GLSL_NOR = "attribute vec2 aNor; vec3 norOkt() { vec3 v = vec3(aNor, 1.0 - abs(aNor.x) - abs(aNor.y)); float t = max(-v.z, 0.0); v.x += v.x >= 0.0 ? -t : t; v.y += v.y >= 0.0 ? -t : t; return normalize(v); }\n";
const spoczynek = (k: string, a: Atrybut): Atrybut => { let q = wspolne.get(k); if (!q) wspolne.set(k, (q = a.clone() as Atrybut)); return q; };
function lzejszy(k: string, a: THREE.BufferAttribute): Atrybut {
  const T = a.array; if (!(T instanceof Float32Array)) return a; const [mi, ma] = zakres(T); if (!(mi > -1e4 && ma < 1e4)) return a;
  if (k === "color" && a.itemSize === 3 && mi >= 0 && ma <= 1.0001) return barwa8(T); if (/^uv/.test(k) && a.itemSize === 2 && mi >= 0 && ma <= 1) return uv16(T);
  if (a.itemSize % 2) return a; const q = new Uint16Array(T.length); for (let i = 0; i < q.length; i++) q[i] = THREE.DataUtils.toHalfFloat(T[i]); return new THREE.Float16BufferAttribute(q as unknown as number[], a.itemSize); // połówki: 1 mm przy 2 m
}
/** Ile która kość niesie ruchu, jedną liczbą: 0 nogi i miednica, dół pleców część, 1 klatka piersiowa i ręce (cały ruch tułowia), a ponad 1 — także głowy: szyja 1,45 (obrót rozkłada się na kark, bez załamania), głowa z tym, co na niej rośnie, 2. */
const WAGI_RUCHU = new WeakMap<THREE.Skeleton, Float32Array>(), TULOW: readonly (readonly [RegExp, number])[] = [[/^neck_0?[2-9]/, 2], [/^neck/, 1.45], [/^spine_01$/, 0.35], [/^spine_02$/, 0.7], [/^(spine_0[3-9]|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/, 1]];
const wagaKosci = (b: THREE.Object3D): number => (podGlowa(b) ? 2 : TULOW.find(([r]) => r.test(b.name))?.[1] ?? 0);
const wagiRuchu = (k: THREE.Skeleton): Float32Array => { let w = WAGI_RUCHU.get(k); if (!w) { w = Float32Array.from(k.bones, wagaKosci); WAGI_RUCHU.set(k, w); } return w; };
const podGlowa = (o: THREE.Object3D): boolean => { for (let x: THREE.Object3D | null = o; x; x = x.parent) if (x.name === "head") return true; return false; };
/** Pasma włosów w materiale kart (material4k): barwa po bajcie na kanał zamiast 12 bajtów — w shaderze wraca do zakresów jasność 0–1,5, różnica pasm −1…2, rodzaj pasma 0–6; miejsce spoczynkowe w połówkach, a spoczynkowej normalnej ten materiał nie czyta. */
const pasma8 = (m: THREE.Material | THREE.Material[]): boolean => !Array.isArray(m) && m.name === "WlosyKarty" && m.vertexColors;
const barwaPasm = (a: Atrybut): Atrybut => { const n = a.count, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = a.getX(i) / 1.5; q[i * 3 + 1] = (a.getY(i) + 1) / 3; q[i * 3 + 2] = a.getZ(i) / 6; } return barwa8(q); };
const polowki = (a: Atrybut): Atrybut => { const n = a.count, q = new Uint16Array(n * 4), H = THREE.DataUtils.toHalfFloat; for (let i = 0; i < n; i++) { q[i * 4] = H(a.getX(i)); q[i * 4 + 1] = H(a.getY(i)); q[i * 4 + 2] = H(a.getZ(i)); } return new THREE.Float16BufferAttribute(q as unknown as number[], 4); };
/** Siatka w chwili pozy: wierzchołki po kształtach i kościach, w układzie postaci (stopy w zerze). `wprost` — poza w `position`; inaczej w `aPoz`/`aNor`,
 *  a `position` zostaje spoczynkowa, bo shadery skóry, włosów i wzoru stroju liczą z niej strefy (twarz, szyja, pasy). */
function zdejmij(m: THREE.Mesh, wprost: boolean, /** środek czaszki: włosy odsuwają się od niej o 5%, bo uproszczona głowa jest kanciasta i by je zasłaniała */ wlosy: THREE.Vector3 | null = null, /** pasma włosów: razem z kierunkiem włosa */ pasma = !!wlosy): THREE.BufferGeometry {
  const g = m.geometry, P = g.getAttribute("position"), NR = g.getAttribute("normal"), NO = g.getAttribute("aNorOs") ?? NR, n = P.count, p = new Float32Array(n * 3), nr = new Float32Array(n * 3), sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null;
  const I = sk && g.getAttribute("skinIndex") ? widok(g.getAttribute("skinIndex")) : null, WG = sk && g.getAttribute("skinWeight") ? widok(g.getAttribute("skinWeight")) : null, wag = m.morphTargetInfluences, wp = widok(P), wn = NO ? widok(NO) : null, prz = wag ? przesuniecieOsoby(g, wag, 1e-4) : null; W.copy(m.matrixWorld); let bm: Float32Array | null = null; /* krótkie włosy (linia, boki, czubek) są na mapie twarzy: kanciasta bryła włosów planu (część 9) chowa się pod skórą głowy, tak samo jak u zawodnika */ const wm = m.userData.wlosyWMapie ? g.getAttribute("_czesc") : null; /* pasma włosów: bez kierunku włosa (tangent) materiał liczył światło z zera i fryzury upieczonych znikały — zostawała sama bryła */ const TG = pasma ? g.getAttribute("tangent") : undefined, tg = TG ? new Int8Array(n * 4) : null;
  if (sk) { sk.skeleton.update(); bm = sk.skeleton.boneMatrices as Float32Array; W.multiply(sk.bindMatrixInverse); } const e = S.elements, wg = new Float32Array(n), wk = sk && bm && I && WG ? wagiRuchu(sk.skeleton) : null; if (!wk) for (let q: THREE.Object3D | null = m; q; q = q.parent) if ((q as THREE.Bone).isBone) { wg.fill(wagaKosci(q)); break; } /* dodatek przypięty do kości (czapka, okulary, zegarek) idzie z nią; statyw i stołek stoją */
  for (let i = 0; i < n; i++) {
    const kp = wp.o + i * wp.s; V.set(wp.D[kp] / wp.dz, wp.D[kp + 1] / wp.dz, wp.D[kp + 2] / wp.dz); if (wn) { const kn = wn.o + i * wn.s; N.set(wn.D[kn] / wn.dz, wn.D[kn + 1] / wn.dz, wn.D[kn + 2] / wn.dz); } else N.set(0, 1, 0);
    if (prz) { V.x += prz[i * 3]; V.y += prz[i * 3 + 1]; V.z += prz[i * 3 + 2]; }
    if (sk && bm && I && WG) { for (let q = 0; q < 16; q++) e[q] = 0; for (let k = 0; k < 4; k++) { const w = WG.D[WG.o + i * WG.s + k] / WG.dz; if (!w) continue; const b = I.D[I.o + i * I.s + k], o = b * 16; if (wk) wg[i] += w * wk[b]; for (let q = 0; q < 16; q++) e[q] += w * bm[o + q]; } S.multiply(sk.bindMatrix).premultiply(W); } else S.copy(W);
    V.applyMatrix4(S); N.transformDirection(S); if (wlosy) V.sub(wlosy).multiplyScalar(1.05).add(wlosy); if (wm && Math.round(wm.getX(i)) === 9) V.addScaledVector(N, -0.02); p[i * 3] = V.x; p[i * 3 + 1] = V.y; p[i * 3 + 2] = V.z; nr[i * 3] = N.x; nr[i * 3 + 1] = N.y; nr[i * 3 + 2] = N.z; if (tg && TG) { N.set(TG.getX(i), TG.getY(i), TG.getZ(i)); if (N.lengthSq() > 1e-8) N.transformDirection(S); tg[i * 4] = Math.round(N.x * 127); tg[i * 4 + 1] = Math.round(N.y * 127); tg[i * 4 + 2] = Math.round(N.z * 127); tg[i * 4 + 3] = TG.itemSize > 3 ? Math.round(Math.max(0, Math.min(1, TG.getW(i) - 1)) * 127) : 0; /* czwarta liczba to 1 + odległość od nasady włosa: zapisana jako znak dawała wszędzie nasadę, więc pasma były przezroczyste i z fryzury zostawała gładka czapka (JL1) */ }
  }
  const h = new THREE.BufferGeometry(), kl = `${String(m.userData.czesc ?? m.name)}|${n}|${g.index?.count ?? 0}`; if (wprost) { h.setAttribute("position", new THREE.BufferAttribute(p, 3)); h.setAttribute("normal", nor8(nr)); h.setAttribute("aGlw", new THREE.BufferAttribute(wg, 1)); } else { h.setAttribute("aPoz", poz16(p, wg)); h.setAttribute("aNor", norOkt(nr)); const KP = pasma && pasma8(m.material) && g.getAttribute("color"); h.setAttribute("position", KP ? polowki(P as Atrybut) : spoczynek(kl + "|p", P)); if (KP) h.setAttribute("color", barwaPasm(KP as Atrybut) as unknown as THREE.BufferAttribute); else if (NR) h.setAttribute("normal", spoczynek(kl + "|n", NR)); }
  { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(p, 3)); q.computeBoundingSphere(); h.boundingSphere = q.boundingSphere; } if (tg) h.setAttribute("tangent", new THREE.BufferAttribute(tg, 4, true)); if (g.index) h.setIndex(wspolnyAtrybut("indeks", g.index.clone()) as THREE.BufferAttribute);
  for (const k of Object.keys(g.attributes)) if (!/^(position|normal|tangent|skinIndex|skinWeight|_czesc|aNorOs)$/.test(k) && !h.attributes[k]) h.setAttribute(k, wspolnyAtrybut(k, lzejszy(k, g.getAttribute(k).clone() as THREE.BufferAttribute)) as THREE.BufferAttribute);
  for (const q of g.groups) h.addGroup(q.start, q.count, q.materialIndex); h.setDrawRange(g.drawRange.start, g.drawRange.count); return h;
}
// ——— plan bliski (JL1) ———
// Ta sama głowa, dłonie i strój, co u zawodnika ze zbliżenia: te same punkty, kształty i materiały, tylko krótsza lista trójkątów (głowa, dłonie i przedramiona: ludzieBliskoDane, błąd poniżej 0,5 mm; reszta jak u widzów: kibicModelDane)
// i z samymi punktami, których ta lista używa — ok. 20 tys. trójkątów zamiast 190 tys. Dotąd z bliska zostawał plan średni, zrobiony na głowę wysokości 20 pikseli: kanciasta czaszka, płaskie dłonie i barki.
const LISTY = new Map<string, Uint16Array | null>(), NUMERY = new Map<string, { uz: Int32Array; ix: THREE.BufferAttribute }>(); let wybrane = new WeakMap<object, Map<string, Atrybut>>();
const krotkaLista = (k: string): Uint16Array | null => { let l = LISTY.get(k); if (l === undefined) { const d = LUDZIE_BLISKO_INDEKSY[k] ?? KIBIC_MODEL_INDEKSY[k]; l = null; if (d) { const t = atob(d), u = new Uint8Array(t.length); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i); l = new Uint16Array(u.buffer); } LISTY.set(k, l); } return l; };
/** karty włosów, które zostały po przerzedzeniu: od którego do którego punktu i ile razy szersze mają być, żeby fryzura kryła tyle co przedtem */
interface Karty { zakres: [number, number][]; razy: number }
/** tyle trójkątów ma najmniejsza powłoka; karta włosów ma do kilkudziesięciu */ const POWLOKA = 200;
/** karty włosów: co któraś karta, gdy jest ich dużo (zachodzą na siebie, zarys fryzury zostaje); powłoki meszku krótkich włosów zostają wszystkie */
function rzadszeKarty(I: ArrayLike<number>, n: number, maks: number): [ArrayLike<number>, Karty | null] {
  if (I.length / 3 <= maks) return [I, null]; const r = Int32Array.from({ length: n }, (_, i) => i), k = (i: number): number => { while (r[i] !== i) { r[i] = r[r[i]]; i = r[i]; } return i; }; for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); r[k(I[t + 1])] = a; r[k(I[t + 2])] = a; }
  const ile = new Map<number, number>(); for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); ile.set(a, (ile.get(a) ?? 0) + 1); } let powlok = 0; for (const x of ile.values()) if (x > POWLOKA) powlok += x;
  const nr = new Map<number, number>(), co = Math.max(1, (I.length / 3 - powlok) / Math.max(maks * 0.45, maks - powlok)) /* karty na czubku dostają zawsze prawie połowę: przy pięciu powłokach meszku zostawało z nich kilka pojedynczych kolców */, w: number[] = [], zakres = new Map<number, [number, number]>(); for (let t = 0; t < I.length; t += 3) { const a = k(I[t]); if (ile.get(a)! > POWLOKA) { w.push(I[t], I[t + 1], I[t + 2]); continue; } let q = nr.get(a); if (q === undefined) nr.set(a, (q = nr.size)); if (Math.floor((q + 1) / co) === Math.floor(q / co)) continue; w.push(I[t], I[t + 1], I[t + 2]); const z = zakres.get(a), mi = Math.min(I[t], I[t + 1], I[t + 2]), ma = Math.max(I[t], I[t + 1], I[t + 2]); if (!z) zakres.set(a, [mi, ma]); else { z[0] = Math.min(z[0], mi); z[1] = Math.max(z[1], ma); } }
  return [w, { zakres: [...zakres.values()], razy: Math.min(2.2, Math.sqrt(co)) }];
}
/** Która lista trójkątów dla części; null — cała siatka (drobne rzeczy: rzęsy, kołnierz kurtki, sznurówki, rękaw na przedramieniu). `gole` — spodenki, `rekaw` — długi rękaw. */
function listaCzesci(m: THREE.Mesh, cz: string, gole: boolean, rekaw: boolean, lekko: boolean): [string, ArrayLike<number>, Karty?] | null {
  const g = m.geometry, P = g.getAttribute("position"), n = P.count, I = g.index; if (!I || n > 65535) return null; const nz = cz === "Skora" && gole ? "SkoraPlaza" : cz; let k = `${nz}|${n}`, l = cz === "Odziez" || cz === "KolnierzSzyi" ? null /* kroje o tej samej liczbie punktów mają różne trójkąty: lista z innej bluzy zostawiała na łokciu pas gołej skóry; ściągacz kołnierza z listy widza miał przy twarzy kanciaste rogi */ : krotkaLista(k);
  if (!l && cz === "Koszulka") { // kurtka na koszulce i zamek dokładają punkty na końcu siatki: lista koszulki i do niej wszystko, co dołożone
    const b = [9803, 2630].find((x) => x < n && n - x < 600 && krotkaLista(`${cz}|${x}`)); if (b) { const kl = `${k}|${I.count}`; let o = LISTY.get(kl); if (!o) { const w = Array.from(krotkaLista(`${cz}|${b}`)!); for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (v.some((x) => x >= b)) w.push(...v); } LISTY.set(kl, (o = Uint16Array.from(w))); } return [kl, o]; } }
  if (l && cz === "Skora" && rekaw) { const kl = k + "|rekaw"; let o = LISTY.get(kl); if (!o) { const w: number[] = []; for (let t = 0; t < l.length; t += 3) { const v = [l[t], l[t + 1], l[t + 2]]; if (!v.every((x) => P.getY(x) > 1 && (P.getY(x) < 1.4 || Math.abs(P.getX(x)) > 0.15))) w.push(...v); } LISTY.set(kl, (o = Uint16Array.from(w))); } l = o; k = kl; } // pod długim rękawem i kurtką nie ma skóry ramion: uproszczony rękaw przepuszczał ją łatami
  if (l) return [`${k}|${l.length}`, l];
  if (cz === "WlosyKarty") { const q = lekko ? 1 : 0, [w, karty] = rzadszeKarty(I.array, n, Math.max(MAKS_WLOSY_BLISKO[q], Math.min(SZCZYT_WLOSOW[q], (I.count / 3) * CZESC_WLOSOW[q]))); return karty ? [`${k}|${I.count}|${g.id}`, w, karty] : null; }
  if (cz === "Rzesy" && n % 8 === 0) { const kl = `${k}|co druga`; let o = LISTY.get(kl); if (!o) { const w: number[] = []; for (let t = 0; t < I.count; t += 3) if (!((I.getX(t) >> 3) & 1)) w.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); LISTY.set(kl, (o = Uint16Array.from(w))); } return [kl, o]; } // 300 rzęs po 8 punktów: połowa wygląda tak samo
  if (I.count > (lekko ? 15000 : 36000)) { const kl = `${k}|${I.count}|oczka`; let o = LISTY.get(kl); if (!o) LISTY.set(kl, (o = listaZOczek(g, lekko ? 0.013 : 0.01))); return o.length && o.length < I.count * 0.8 ? [kl, o] : null; } return null;
}
/** Najwięcej trójkątów włosów: pełna grafika, „Słaby”. Długie i upięte włosy mają kart kilka razy więcej niż krótkie i przy tym samym limicie zostawały prześwity na czubku, więc zostaje im stała część kart, aż do szczytu. */
const MAKS_WLOSY_BLISKO = [9000, 3800], CZESC_WLOSOW = [0.6, 0.42], SZCZYT_WLOSOW = [14000, 7000];
/** Siatka z samymi punktami z listy. Tablice wspólne wielu osobom wybierane są raz. */
const poszerzone = new WeakSet<object>();
/** Karta to pasek: punkty parami w poprzek włosa. Zostaje na miejscu, tylko każda para rozsuwa się od swojego środka. */
function poszerz(h: THREE.BufferGeometry, uz: Int32Array, { zakres, razy }: Karty): void {
  const P = h.getAttribute("position") as THREE.BufferAttribute, T = P.array as Float32Array; if (razy < 1.05 || poszerzone.has(T) || !(T instanceof Float32Array) || P.itemSize !== 3) return; poszerzone.add(T);
  const gdzie = new Map<number, number>(); uz.forEach((v, i) => gdzie.set(v, i)); for (const [a, b] of zakres) { const i0 = gdzie.get(a); if (i0 === undefined || (b - a) % 2 === 0) continue; for (let i = i0; i < i0 + b - a; i += 2) for (let c = 0; c < 3; c++) { const x = T[i * 3 + c], y = T[i * 3 + 3 + c], sr = (x + y) / 2; T[i * 3 + c] = sr + (x - sr) * razy; T[i * 3 + 3 + c] = sr + (y - sr) * razy; } }
}
function podzbior(g: THREE.BufferGeometry, [k, l, karty]: [string, ArrayLike<number>, Karty?], wagi: readonly number[] | undefined): THREE.BufferGeometry {
  let q = NUMERY.get(k); if (!q) { const uz = Int32Array.from(new Set(Array.from(l))).sort(), nr = new Map<number, number>(); uz.forEach((v, i) => nr.set(v, i)); q = { uz, ix: new THREE.BufferAttribute(Uint16Array.from(Array.from(l), (v) => nr.get(v)!), 1) }; if (!k.startsWith("WlosyKarty")) NUMERY.set(k, q); } const { uz } = q;
  const wez = (a: Atrybut): Atrybut => { const zr = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute) : null, B = zr ? zr.data : (a as THREE.BufferAttribute), P = wybrane.get(a) ?? new Map<string, Atrybut>(), byl = P.get(k); if (byl) return byl; const T = B.array as unknown as Float32Array, kr = zr ? zr.data.stride : a.itemSize, o = zr?.offset ?? 0, s = a.itemSize, w = new (T.constructor as Float32ArrayConstructor)(uz.length * s); for (let i = 0; i < uz.length; i++) for (let c = 0; c < s; c++) w[i * s + c] = T[uz[i] * kr + o + c]; const h = (a as THREE.Float16BufferAttribute & { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? new THREE.Float16BufferAttribute(w as unknown as number[], s) /* połówki zostają połówkami: czytane jako zwykłe liczby dawały pasmom włosów przypadkowy kierunek */ : new THREE.BufferAttribute(w, s, a.normalized); wybrane.set(a, P.set(k, h)); return h; };
  const h = new THREE.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, wez(g.attributes[n] as Atrybut) as THREE.BufferAttribute); const M = g.morphAttributes.position as Atrybut[] | undefined; if (M?.length) { h.morphAttributes.position = M.map((a, j) => (Math.abs(wagi?.[j] ?? 0) > 1e-4 ? wez(a) : a)) as THREE.BufferAttribute[]; h.morphTargetsRelative = g.morphTargetsRelative; } h.setIndex(q.ix); h.userData = g.userData; if (karty) poszerz(h, uz, karty); return h;
}
/** z bliska niepotrzebne: język i zęby za zamkniętymi wargami, kołki pod butem; na „Słabym” też sznurówki (but ma tam najwyżej 30 pikseli) */ const POMIJANE_BLISKO = /^(Jezyk|Zeby|Korki|Wlosy)$/, POMIJANE_LEKKO = /^(Jezyk|Zeby|Korki|Wlosy|Sznurowki)$/;

/** `w` — waga ruchu (`wagaKosci`): do 1 tułów, ponad 1 głowa. Oddech unosi i wysuwa wszystko od pasa w górę razem (ubranie, dłonie i to, co ktoś trzyma): przesunięcie wzdłuż normalnych nadymało z bliska palce. */
const GLSL_RUCH = `uniform vec3 uGl, uGlP, uTu, uMied; uniform float uOd;
vec3 obrocOs(vec3 p, vec3 e) { float cy = cos(e.x), sy = sin(e.x), cx = cos(e.y), sx = sin(e.y), cz = cos(e.z), sz = sin(e.z); p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z); p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy); }
vec3 ruchN(vec3 n, float w) { return obrocOs(obrocOs(n, uGl * max(w - 1.0, 0.0)), uTu * min(w, 1.0)); }
vec3 ruchP(vec3 p, float w) { float t = min(w, 1.0); return obrocOs(obrocOs(p - uGlP, uGl * max(w - 1.0, 0.0)) + uGlP + vec3(0.0, 0.5, 0.3) * (uOd * t) - uMied, uTu * t) + uMied; }\n`;
const MRUGA = /^(Skora|Rzesy)$/, ZASIEG_POWIEK = 0.02;
/** Ruch powiek przy pełnym mrugnięciu (te same kształty i siły co u żywej twarzy: twarzZywa, twarzModelu.ustaw), w spoczynku głowy: jedna tablica dla wszystkich osób. `uz` — punkty skróconej siatki. */
function powieki(m: THREE.Mesh, kl: string, uz: Int32Array | null): Atrybut | null {
  const k = `powieki|${kl}`, byl = wspolne.get(k); if (byl) return byl; const d = m.morphTargetDictionary, M = m.geometry.morphAttributes.position as Atrybut[] | undefined; if (!d || !M || d.e_mrugL == null || d.e_mrugP == null) return null;
  const n = uz?.length ?? m.geometry.getAttribute("position").count, q = new Int8Array(n * 4), L: [Atrybut, number][] = [[M[d.e_mrugL], 0.9], [M[d.e_mrugP], 0.9], ...(d.powieki4k != null ? [[M[d.powieki4k], -0.86] as [Atrybut, number]] : [])];
  for (let i = 0; i < n; i++) { const v = uz ? uz[i] : i; let x = 0, y = 0, z = 0; for (const [a, w] of L) { x += a.getX(v) * w; y += a.getY(v) * w; z += a.getZ(v) * w; } [x, y, z].forEach((c, e) => { q[i * 4 + e] = Math.max(-127, Math.min(127, Math.round((c / ZASIEG_POWIEK) * 127))); }); }
  const a = new THREE.BufferAttribute(q, 4, true); wspolne.set(k, a); return a;
}
/** Kiedy ta osoba mruga: co 2,6–6 s w swoim rytmie, czasem dwa razy pod rząd; zamknięcie 0,07 s, otwarcie 0,12 s. */
function mrugniecie(t: number, f: number): number {
  const P = 2.6 + 3.4 * ulamek(f * 7.13 + 0.3), u = t / P + f * 0.37, nr = Math.floor(u), x = (u - nr) * P - 0.5 * ulamek(nr * 3.1 + f), raz = (s: number): number => (s <= 0 || s >= 0.22 ? 0 : s < 0.07 ? s / 0.07 : s < 0.1 ? 1 : 1 - (s - 0.1) / 0.12), z = Math.max(raz(x), ulamek(nr * 5.7 + f * 2) < 0.15 ? raz(x - 0.3) : 0); return z * z * (3 - 2 * z);
}
/** Ten sam materiał (skóra, strój, włosy), a miejsce wierzchołka z upieczonej pozy. */
function material(o: THREE.Material, gl: Ruch): THREE.Material {
  const mruga = MRUGA.test(o.name) || !!o.userData?.skoraPostaci, k = o.clone(), przed = o.onBeforeCompile, klucz = o.customProgramCacheKey; k.userData = o.userData; k.defines = { ...(o.defines ?? k.defines ?? {}), OSOBA: "" }; /* clone() zostawia tylko STANDARD — bez tego skóra 4K się nie kompiluje */ k.onBeforeCompile = (sh, r) => { przed.call(o, sh, r); Object.assign(sh.uniforms, gl); sh.vertexShader = "attribute vec4 aPoz;\n" + GLSL_NOR + (mruga ? "attribute vec3 aMrug; uniform float uMr; uniform mat3 uMrM;\n" : "") + GLSL_RUCH + sh.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = aPoz.xyz * ${ZASIEG.toFixed(1)};${mruga ? ` transformed += uMrM * aMrug * (uMr * ${ZASIEG_POWIEK});` : ""} if (aPoz.w > 0.001) transformed = ruchP(transformed, aPoz.w * 2.0);`).replace("#include <beginnormal_vertex>", "vec3 objectNormal = norOkt(); if (aPoz.w > 0.001) objectNormal = ruchN(objectNormal, aPoz.w * 2.0);").replaceAll("vec4(tangent.xyz, 0.0)", "vec4(ruchN(tangent.xyz, aPoz.w * 2.0), 0.0)").replaceAll("tangent.w - 1.0", "tangent.w"); if (pasma8(o)) sh.vertexShader = sh.vertexShader.replaceAll("color.b", "(color.b * 6.0)").replace("#include <color_vertex>", "#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb = vColor.rgb * vec3(1.5, 3.0, 6.0) - vec3(0.0, 1.0, 0.0);\n#endif"); }; k.customProgramCacheKey = () => klucz.call(o) + "|pieczone6" + (mruga ? "m" : ""); return k;
}
/** Materiał dodatków (okulary, czapka, aparat): kolor z wierzchołków, idą za tą częścią ciała, na której leżą. */
const dodatki = (gl: Ruch): THREE.MeshStandardMaterial => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); m.defines = { ...m.defines, OSOBA: "" }; m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, gl); sh.vertexShader = "attribute float aGlw;\n" + GLSL_RUCH + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = aGlw > 0.002 ? ruchP(position, aGlw * 2.0) : position;").replace("#include <beginnormal_vertex>", "vec3 objectNormal = aGlw > 0.002 ? ruchN(normal, aGlw * 2.0) : normal;"); }; m.customProgramCacheKey = () => "dodatkiPieczone6"; return m; };
/** Dodatki bez tekstury (aparat, stołek, czapka) razem w jednej siatce z kolorem w wierzchołkach. */
function zlacz(l: { geo: THREE.BufferGeometry; kol: THREE.Color }[], gl: Ruch): Bryla | null {
  if (!l.length) return null; const p: number[] = [], n: number[] = [], c: number[] = [], w: number[] = [], ix: number[] = []; let o = 0;
  for (const { geo, kol } of l) { const P = geo.getAttribute("position"), NR = geo.getAttribute("normal"), C = geo.getAttribute("color"), GW = geo.getAttribute("aGlw"), I = geo.index; for (let i = 0; i < P.count; i++) { w.push(GW ? Math.round(GW.getX(i) * 127.5) : 0); p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(NR.getX(i), NR.getY(i), NR.getZ(i)); c.push(kol.r * (C ? C.getX(i) : 1), kol.g * (C ? C.getY(i) : 1), kol.b * (C ? C.getZ(i) : 1)); } if (I) for (let i = 0; i < I.count; i++) ix.push(o + I.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(o + i); o += P.count; geo.dispose(); }
  // ten sam punkt zapisany raz (część dodatków nie ma listy trójkątów, więc każdy narożnik był osobnym punktem: do 17 tys. na osobę)
  const nr = new Map<string, number>(), na = new Int32Array(w.length), zost: number[] = []; for (let i = 0; i < w.length; i++) { const k = `${Math.round(p[i * 3] * 2e4)},${Math.round(p[i * 3 + 1] * 2e4)},${Math.round(p[i * 3 + 2] * 2e4)},${Math.round(n[i * 3] * 12)},${Math.round(n[i * 3 + 1] * 12)},${Math.round(n[i * 3 + 2] * 12)},${Math.round(c[i * 3] * 99)},${Math.round(c[i * 3 + 1] * 99)},${Math.round(c[i * 3 + 2] * 99)},${w[i]}`; let j = nr.get(k); if (j === undefined) { nr.set(k, (j = zost.length)); zost.push(i); } na[i] = j; }
  const T = (A: number[], s: number): number[] => { const o = new Array<number>(zost.length * s); zost.forEach((i, j) => { for (let e = 0; e < s; e++) o[j * s + e] = A[i * s + e]; }); return o; }, X = zost.length > 65535 ? new Uint32Array(ix.length) : new Uint16Array(ix.length); for (let i = 0; i < ix.length; i++) X[i] = na[ix[i]];
  const g = new THREE.BufferGeometry(); g.name = "dodatki"; g.setAttribute("position", new THREE.Float32BufferAttribute(T(p, 3), 3)); g.setAttribute("normal", nor8(T(n, 3))); g.setAttribute("color", barwa8(T(c, 3)) as unknown as THREE.BufferAttribute); g.setAttribute("aGlw", new THREE.BufferAttribute(new Uint8Array(T(w, 1)), 1, true)); g.setIndex(new THREE.BufferAttribute(X, 1)); return { geo: g, mat: dodatki(gl) };
}
/** Zapisuje postać w tej pozie, w której teraz stoi (szkielet już policzony); po każdym `yield` wolno oddać ekran. `bliski` — także plan bliski. */
function* upieczKroki(p: Postac, plany: readonly [0 | 1 | 2, 0 | 1 | 2] = [1, 2], bliski: boolean | "lekko" = false): Generator<void, Upieczona> {
  const g = p.g; g.parent?.remove(g); g.position.x = 0; g.position.z = 0; g.rotation.set(0, 0, 0); g.visible = true; const gl = nowyRuch(g.scale.y);
  /* jeden materiał na osobę dla wszystkich części i planów, które miały go wspólny: osobna kopia na każdą część to było kilkaset kompletów wartości dla karty na mecz */ const KL = new Map<THREE.Material, THREE.Material>(), klon = (x: THREE.Material): THREE.Material => { let k = KL.get(x); if (!k) KL.set(x, (k = material(x, gl))); return k; };
  function* plan(n: 0 | 1 | 2, blisko: boolean): Generator<void, Bryla[]> {
    ustawLodSceny(g, n); g.updateMatrixWorld(true); const ko = p.rig?.kosci.head, sz = p.rig?.kosci.neck_01; if (sz) sz.getWorldPosition(gl.uGlP.value); p.rig?.kosci.pelvis?.getWorldPosition(gl.uMied.value); const czaszka = ko ? ko.localToWorld(new THREE.Vector3(0, 0, 0)).add(new THREE.Vector3(0, 0.1 * g.scale.y, 0.01)) : null, wy: Bryla[] = [], dod: { geo: THREE.BufferGeometry; kol: THREE.Color }[] = [], L: THREE.Mesh[] = [];
    g.traverseVisible((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.geometry?.getAttribute("position") && !m.userData.pomocniczy) L.push(m); }); const gole = L.some((m) => m.userData.czesc === "Spodenki"), rekaw = L.some((m) => m.userData.czesc === "Przedramie" && !(m.material as THREE.Material).userData?.skoraPostaci), ma = new Set(L.map((m) => String(m.userData.czesc ?? "")));
    if (blisko) for (const m of L) if (m.userData.czesc === "KolnierzSzyi") (m.userData.krokZywy as (() => void) | undefined)?.(); // kołnierz bierze kolor i kształt szyi z koszulki dopiero przy rysowaniu, a tu nikt nie rysuje modelu
    for (const m of L) {
      const q = Array.isArray(m.material) ? null : (m.material as THREE.MeshStandardMaterial), lodowa = m.userData.lod !== undefined, cz = m.userData.czesc as string | undefined; if (q && !lodowa && q.transparent && !q.map && !q.alphaMap) continue; // cień pod stopami, przyłbica
      if (blisko && cz && ((bliski === "lekko" ? POMIJANE_LEKKO : POMIJANE_BLISKO).test(cz) || (cz === "Koszulka" && ma.has("Odziez") && zakryta(L, "gora")) || (cz === "Spodnie" && ma.has("Odziez") && zakryta(L, "dol")))) continue;
      const dodatek = !!q && !lodowa && !q.map && !q.alphaMap && !!q.color && !(blisko && cz && cz !== "dodatek"), wlosy = /^Wlosy/.test(String(cz ?? m.name)) || /wlosy/i.test(m.name), g0 = m.geometry; if (blisko && wlosy) { const gB = (m.userData.wlosyBlisko ?? m.parent?.userData.wlosyBlisko) as THREE.BufferGeometry | undefined; if (gB && /* rdzeń i cień fryzury noszą tę samą siatkę co karty */ (m.userData.wlosyBlisko || m.name === "wlosyRdzen")) m.geometry = gB; } const li = blisko && cz ? listaCzesci(m, cz, gole, rekaw, bliski === "lekko") : null;
      const nT = blisko && cz === "Skora" ? normalneSkory(m) : null; if (nT) g0.setAttribute("aNorOs", new THREE.BufferAttribute(nT, 3)); // światło twarzy z kształtu tej osoby, jak u zawodnika (bez osobnej tekstury)
      let geo: THREE.BufferGeometry; try { if (li) m.geometry = podzbior(m.geometry, li, m.morphTargetInfluences); geo = zdejmij(m, dodatek, wlosy && !blisko ? czaszka : null, wlosy); } finally { m.geometry = g0; if (nT) g0.deleteAttribute("aNorOs"); }
      if (blisko && (cz === "Skora" || cz === "Rzesy") && (m as THREE.SkinnedMesh).isSkinnedMesh) { const a = powieki(m, li ? li[0] : `${cz}|${g0.getAttribute("position").count}`, li ? NUMERY.get(li[0])?.uz ?? null : null), sk = (m as THREE.SkinnedMesh).skeleton, kG = sk.bones.findIndex((b) => b.name === "head"); if (a && kG >= 0) { geo.setAttribute("aMrug", a as THREE.BufferAttribute); S.fromArray(sk.boneMatrices as unknown as number[], kG * 16).multiply((m as THREE.SkinnedMesh).bindMatrix); gl.uMrM.value.setFromMatrix4(W.copy(m.matrixWorld).multiply((m as THREE.SkinnedMesh).bindMatrixInverse).multiply(S)); } }
      geo.name = cz ?? m.name; if (dodatek) dod.push({ geo, kol: q!.color.clone() }); else wy.push({ geo, mat: Array.isArray(m.material) ? m.material.map(klon) : klon(m.material) }); if (blisko) yield;
    }
    const r = zlacz(dod, gl); if (r) { r.geo.computeBoundingSphere(); wy.push(r); } return wy;
  }
  const sr = yield* plan(plany[0], false); yield; const dal = yield* plan(plany[1], false); let bl: Bryla[] = []; if (bliski) { yield; bl = yield* plan(0, true); } return { lod: [bl, sr, dal], wys: 1.8 * g.scale.y, gl };
}
/** kurtka i spodnie z generatora leżą na koszulce i spodniach modelu: tych pod spodem nie widać */ const zakryta = (L: THREE.Mesh[], co: "gora" | "dol"): boolean => L.some((m) => m.userData.czesc === "Odziez" && (co === "gora" ? /kurtka|bluza|plaszcz|marynarka/ : /spodnie/).test(m.name));
/** To samo od razu. */
export function upiecz(p: Postac, plany: readonly [0 | 1 | 2, 0 | 1 | 2] = [1, 2], bliski: boolean | "lekko" = false): Upieczona { const k = upieczKroki(p, plany, bliski); for (;;) { const w = k.next(); if (w.done) return w.value; } }

const PM = new THREE.Matrix4(), FR = new THREE.Frustum(), KU = new THREE.Sphere(new THREE.Vector3(), 1.4), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), JEDEN = new THREE.Vector3(1, 1, 1);
/** Gdzie jest piłka w tej klatce (układ obrazu): za nią wodzą wzrokiem ludzie dookoła boiska. Ustawia ludzie3d.ts. */ export const wzrokLudzi = { pilka: new THREE.Vector3(), jest: false };
/** Na co patrzy: `pilka` — ogląda mecz; `tlum` — steward, ochrona, policja pilnują trybuny i zerkają na boisko; `praca` — operator: ręce na sprzęcie, więc rusza się głównie głowa; `wizjer` — fotoreporter z aparatem przy oku: głowa zostaje przy nim. */
export type JakPatrzy = "pilka" | "tlum" | "praca" | "wizjer";
const ulamek = (x: number): number => { const v = Math.sin(x) * 43758.5453; return v - Math.floor(v); };
/** Ta sama upieczona postać w dwóch miejscach (podających jest więcej niż wariantów): siatki i program wspólne, ruch głowy, tułowia i powiek każdego własny. */
function zWlasnymRuchem(u: Upieczona): Upieczona {
  const gl = nowyRuch(); gl.uGlP.value.copy(u.gl.uGlP.value); gl.uMied.value.copy(u.gl.uMied.value); gl.uMrM.value.copy(u.gl.uMrM.value); const K = new Map<THREE.Material, THREE.Material>();
  const k = (m: THREE.Material): THREE.Material => { let q = K.get(m); if (!q) { q = m.clone(); q.userData = m.userData; if (m.defines) q.defines = { ...m.defines }; q.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); Object.assign(sh.uniforms, gl); }; q.customProgramCacheKey = () => m.customProgramCacheKey(); K.set(m, q); } return q; };
  return { wys: u.wys, gl, lod: u.lod.map((l) => l.map((b) => ({ geo: b.geo, mat: Array.isArray(b.mat) ? b.mat.map(k) : k(b.mat) }))) as Upieczona["lod"] };
}
/** Jedna osoba w scenie: trzy plany szczegółu, własny rytm: głowa za piłką, przeniesienie ciężaru, oddech, mruganie (nikt nie stoi jak posąg). */
export class Figura {
  readonly g = new THREE.Group(); private siatki: THREE.Mesh[][] = [[], [], []]; private akt = 2; private u: Upieczona | null = null; private wzor: Upieczona | null = null; private klony = new Map<Upieczona, Upieczona>();
  private ziarno = 1; private gy = 0; private gp = 0; private cy = 0; private cp = 0; private nast = 0; private naPilke = true; private ciez = 0; private ciezC = 0; private nastC = 0; private ost = -1; private tempo = 1;
  constructor(u: Upieczona, private faza = 0, private jak: JakPatrzy = "pilka") { this.ziarno = 1 + Math.floor(faza * 7919) % 2147483000; for (let i = 0; i < 4; i++) this.los(); this.tempo = 0.8 + 0.45 * this.los(); this.nast = this.los() * 2; this.nastC = this.los() * 5; this.g.matrixAutoUpdate = false; this.g.visible = false; /* dopóki nie dostanie miejsca (klatka): bez tego gotowi ludzie stali jeden w drugim na środku boiska */ this.ubierz(u); }
  ubierz(wzor: Upieczona) { if (wzor === this.wzor) return; this.wzor = wzor; let u = wzor; if (wzor.wlasc && wzor.wlasc !== this) { u = this.klony.get(wzor) ?? zWlasnymRuchem(wzor); this.klony.set(wzor, u); } else wzor.wlasc = this; this.u = u; this.g.clear(); this.siatki = u.lod.map((l, n) => l.map((b) => { tylkoNaKarcie(b.geo); const m = new THREE.Mesh(b.geo, b.mat); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; m.visible = n === this.akt; this.g.add(m); return m; })); }
  private los(): number { this.ziarno = (this.ziarno * 16807) % 2147483647; return this.ziarno / 2147483647; }
  /** Każdy w swoim rytmie: co chwilę wybiera, na co patrzy, głowa dochodzi łagodnie, tułów idzie trochę za nią, ciężar przechodzi z nogi na nogę, klatka oddycha. */
  private zyj(x: number, y: number, z: number, ry: number, t: number, siedzi: boolean): void {
    const dt = this.ost < 0 ? 0.016 : Math.min(0.12, Math.max(0, t - this.ost)), Z = this.u!.gl, wizjer = this.jak === "wizjer", praca = wizjer || this.jak === "praca", tlum = this.jak === "tlum"; this.ost = t;
    if (t > this.nast) { const r = this.los(); this.nast = t + (0.7 + 3.8 * this.los()) / this.tempo; this.naPilke = r < (tlum ? 0.14 : praca ? 0.8 : 0.74); if (!this.naPilke) { this.cy = (this.los() - 0.5) * (tlum ? 2 : 1.3); this.cp = (this.los() - (tlum ? 0.75 : 0.35)) * 0.34; } }
    let cy = this.cy, cp = this.cp; if (wizjer) cy = cp = 0; else if (this.naPilke && wzrokLudzi.jest) { const P = wzrokLudzi.pilka, dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); let k = Math.atan2(dx, dz) - ry; k -= 2 * Math.PI * Math.round(k / (2 * Math.PI)); if (Math.abs(k) < 2.2) { cy = Math.max(-1.2, Math.min(1.2, k)); cp = Math.max(-0.45, Math.min(0.6, Math.atan2(y + (siedzi ? 1.15 : 1.58) - P.y, Math.max(0.8, d)))); } }
    const a = 1 - Math.exp((-dt * this.tempo) / 0.15), m = 3.6 * dt; this.gy += Math.max(-m, Math.min(m, (cy - this.gy) * a)); this.gp += Math.max(-m, Math.min(m, (cp - this.gp) * a));
    if (t > this.nastC) { this.nastC = t + (2.5 + 7 * this.los()) / this.tempo; this.ciezC = (this.los() - 0.5) * 2; } this.ciez += (this.ciezC - this.ciez) * (1 - Math.exp(-dt / 0.55)); const A = (praca ? 0.16 : 1) * (siedzi ? 0.3 : 1), f = this.faza;
    Z.uGl.value.set(this.gy * (praca ? 0.75 : 0.84), this.gp, wizjer ? 0 : -this.gy * 0.05 + 0.02 * Math.sin(t * 0.37 + f)); /* skręt tułowia najwyżej 7°: dłonie oparte na biodrach i kolanach zostają na swoim miejscu także z bliska */ Z.uTu.value.set(this.gy * 0.1 * A, (0.012 * Math.sin(t * 0.43 * this.tempo + f) + 0.01 * this.ciez) * A, 0.03 * this.ciez * A); Z.uOd.value = 0.0035 * (1 + Math.sin(t * 1.7 * this.tempo + f));
  }
  /** wysokość na ekranie w ostatniej klatce [px] */ px = 0;
  /** `skala` — ile pikseli ekranu ma osoba 1 m od kamery */
  klatka(x: number, y: number, z: number, ry: number, t: number, kam: THREE.Vector3, skala: number, siedzi = false) {
    const d = Math.max(0.5, Math.hypot(x - kam.x, y + 0.9 - kam.y, z - kam.z)), px = (this.px = skala / d), n = this.siatki[0].length && px >= (this.akt === 0 ? 139 : 184) ? 0 : px >= (this.akt < 2 ? 44 : 55) ? 1 : 2; /* plan bliski od tej samej wielkości na ekranie, co u zawodników (ludzie3d.ts: 160 px z zapasem) */ if (n !== this.akt) { this.akt = n; this.siatki.forEach((l, i) => l.forEach((m) => { m.visible = i === n; })); }
    const a = this.faza, k = px > 24 ? (siedzi ? 0.45 : 1) * (this.jak === "praca" || this.jak === "wizjer" ? 0.3 : 1) : 0; if (px > 18) this.zyj(x, y, z, ry, t, siedzi); if (this.u) this.u.gl.uMr.value = n ? 0 : mrugniecie(t, a); this.g.matrix.copy(M.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0.007 * k * Math.sin(t * 0.9 + a), ry + 0.018 * k * Math.sin(t * 0.31 + a * 2.1), 0.009 * k * Math.sin(t * 0.57 + a * 1.3), "YXZ")), JEDEN)); this.g.matrixWorldNeedsUpdate = true;
  }
}

/** Co rysuje silnik meczu sam (silnik/obraz/ludzie3d.ts): kto z ławki jest teraz prawdziwą, ruszającą się postacią. */
export const zywi: { rysuje: ((id: string) => boolean) | null; /** scena, której to dotyczy (jedna na raz) */ scena: THREE.Object3D | null } = { rysuje: null, scena: null };
export interface DoPieczenia { i: number; w: WpisSylwetki; p: () => Postac | undefined; /** pełna postać tej samej osoby, gdy kamera podejdzie (podający) */ zywa?: () => Promise<Postac | undefined>; o: { siedzi?: boolean; foto?: boolean; idZaw?: string; sd?: "dom" | "gosc"; /** wysokość stóp: fotoreporter na klęczkach siedzi niżej niż na stołku */ y0?: number } }
type Rodzaj = "lawka" | "grzeje" | "trener" | "podajacy" | "inny";
const rodzajOsoby = (q: DoPieczenia): Rodzaj => (q.o.idZaw ? (q.w.siedzi ? "lawka" : "grzeje") : q.w.skala !== undefined ? "podajacy" : q.o.sd && !q.w.siedzi && Math.abs(q.w.x) === 9 ? "trener" : "inny");
/** Czy osobą zajmuje się silnik meczu — wtedy otoczenie nie buduje jej drugi raz jako postaci ze szkieletem. */
export const osobaSilnika = (o: DoPieczenia["o"], w: WpisSylwetki) => rodzajOsoby({ i: 0, w, o, p: () => undefined }) !== "inny";

const STOI: Record<string, PozaZdjecia[]> = { steward: ["rekeZaPlecami", "stoi", "rekeSkrzyz"], ochrona: ["rekeZaPlecami", "rekeSkrzyz", "stoi"], porzadkowy: ["stoi", "rekeZaPlecami", "rekeNaBiodrach"], policjant: ["rekeZaPlecami", "rekeSkrzyz", "stoi"], ratownik: ["stoi", "rekeNaBiodrach", "rekeZaPlecami"] }, SIEDZI = ["siedzi", "sluchaSiedzi", "siedziRekeSkrzyz"] as unknown as PozaZdjecia[]; /** tułów z ubraniem wystający do przodu od osi ciała [m], przy którym skrzyżowane ręce jeszcze leżą na piersi */ const PIERS_DO_SKRZYZOWANIA = 0.16;
/** Pozę liczy się jak u żywej osoby z bliska. Osoba do upieczenia powstaje na planie dalekim, a tam model pomija odsuwanie rąk od bioder i ubrania oraz prostowanie głowy: skrzyżowane ręce sztabu wchodziły w kamizelkę. */
const zBliska = (p: Postac): void => { p.g.userData.lodAkt = 0; };
const obie = (p: Postac, y: number, z: number, x: number) => { zBliska(p); dlonie(p, null, 1); for (let i = 0; i < 3; i++) dlonie(p, { r: [-x, y, z], l: [x, y, z] }, 1); if (p.rig) klatkaRig(p.rig); };
/** Oburącz przed sobą: dłonie leżą na powierzchni piłki (rozstaw z jej promienia). Zwraca środek piłki [wysokość, wysunięcie]. */
function trzymaj(p: Postac, y: number, z: number): [number, number] {
  let x = PILKA.r + 0.02; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), srodek = (s: "l" | "r", o: THREE.Vector3) => { const h = p.rig!.kosci["hand_" + s], m = p.rig!.korzen.getObjectByName(`middle_01_${s}`); if (h) h.getWorldPosition(o); if (m) o.lerp(m.getWorldPosition(C), 0.75); };
  for (let i = 0; i < 6; i++) { obie(p, y, z, x); if (!p.rig) return [y, z]; p.g.updateMatrixWorld(true); srodek("l", A); srodek("r", B); x = Math.min(0.3, Math.max(0.04, x + (2 * (PILKA.r + 0.016) - A.distanceTo(B)) / 2)); } // 1,6 cm — grubość dłoni od kości do skóry
  return [(A.y + B.y) / 2, (A.z + B.z) / 2];
}
/** Fotoreporter: prawa dłoń na korpusie aparatu, lewa pod obiektywem (sceneria3d.stanowiskoFotoreportera: aparat 34 cm przed nim, 1,12 m nad stołkiem); odpoczywa — aparat niżej, lewa dłoń na kolanie. */
function fotoreporter(p: Postac) { const odp = p.g.userData.stanowiskoFoto === "odpoczywa", y = odp ? 0.93 : 1.12, cel = { r: [-0.082, y - 0.125, 0.3] /* prawa dłoń na uchwycie korpusu (aparat 34 cm przed twarzą, korpus od −5 do 9 cm), nie przy skroni */, l: odp ? [0.16, 0.66, 0.36] : [0.06, y - 0.19, 0.42] } /* cel to nadgarstek, a przedramiona idą od dołu: dłoń sięga 10 cm wyżej — przy celu na wysokości aparatu palce leżały na czole */ as { l: [number, number, number]; r: [number, number, number] }; dlonie(p, null, 1); for (let i = 0; i < 3; i++) dlonie(p, cel, 1); if (p.rig) klatkaRig(p.rig); }
/** Operator za kamerą na statywie: nadgarstki tuż za uchwytami drążków (sprzetRealizacji3d: 0,585 m przed nim, 1,26 m nad ziemią, 19 cm od osi); co trzeci ma prawą dłoń przy słuchawkach. */
function operator(p: Postac, nr: number, k: number) { const cel = { l: [0.185, 1.28, 0.5], r: nr % 3 === 2 ? [-0.12 * k, 1.6 * k, 0.1 * k] : [-0.185, 1.28, 0.5] } as { l: [number, number, number]; r: [number, number, number] }; dlonie(p, null, 1); for (let i = 0; i < 3; i++) dlonie(p, cel, 1); if (p.rig) klatkaRig(p.rig); }
/** ochrona i policja patrzą po trybunach, operator zza kamery, fotoreporter przez wizjer (gdy odpoczywa — jak operator), reszta za piłką */
const patrzyOsoba = (p: Postac, q: DoPieczenia): JakPatrzy => { const rola = (p.g.userData.ubiorOsoby as { rola?: string } | undefined)?.rola ?? q.w.gora; return q.o.foto || /foto/.test(rola) ? (p.g.userData.stanowiskoFoto === "odpoczywa" ? "praca" : "wizjer") : /operator/.test(rola) ? "praca" : /steward|ochrona|policj|porzadk|kordon/.test(rola) ? "tlum" : "pilka"; };
function upozuj(p: Postac, q: DoPieczenia, nr: number) {
  const rola = (p.g.userData.ubiorOsoby as { rola?: string } | undefined)?.rola ?? "", f = ((nr * 0.37) % 1) + 0.02, k = p.g.scale.y; zBliska(p); p.g.position.set(0, 0, 0); p.g.rotation.set(0, 0, 0); if (p.rig) p.rig.maniera = false;
  if (q.o.foto) { ustawPozeZdjecia(p, "siedzi", f); rekiFotoreportera(p); fotoreporter(p); } else if (q.w.siedzi) { let k3 = nr % 3; if (k3 === 2 && p.rig && (glebokoscPiersi(p.rig) ?? 0) > PIERS_DO_SKRZYZOWANIA) k3 = nr % 2; /* w grubej kamizelce przedramiona krzyżowały się w powietrzu */ ustawPozeZdjecia(p, SIEDZI[k3], f); } else { const l = STOI[rola]; ustawPozeZdjecia(p, l ? l[nr % l.length] : "stoi", f); if (rola === "operator") operator(p, nr, k); }
  p.g.updateMatrixWorld(true);
}
export interface Podajacy3D { trzyma: Upieczona; rzuca: Upieczona; stoi: Upieczona; /** środek trzymanej piłki: wysokość i wysunięcie przed ciało [m] */ pilka: [number, number]; /** ta sama osoba jako pełna postać (podajacy3d.ts) */ zywa?: () => Promise<Postac | undefined> }
/** Zastępca `sylwetkiOsob` w otoczeniu sceny: to samo API (miejsce, obrót, widoczność), a zamiast pionków — ludzie. */
export class OsobyPieczone implements SylwetkiOsob {
  /** do prób: porównanie planów szczegółu obok siebie */ static readonly narzedzia = { upiecz: (p: Postac, a: 0 | 1 | 2, b: 0 | 1 | 2, bliski = false) => upiecz(p, [a, b], bliski), Figura: (u: Upieczona) => new Figura(u) };
  readonly obiekt = new THREE.Group(); readonly n: number; readonly bledy: string[] = []; /** podający piłki (warianty × pozy) — rysuje ich ludzie3d.ts */ readonly podajacy: Podajacy3D[] = [];
  private st: { x: number; y: number; z: number; ry: number; widoczna: boolean; siedzi: boolean; f: Figura | null; r: Rodzaj; id?: string; /** wysokość na ekranie w tej klatce [px], 0 — poza kadrem */ px?: number; odl?: number }[]; private kolejka: (DoPieczenia & { nr: number })[] = []; private t = 0; private msPieczenia = 0; private msModelu = 0; private sztuk = 0;
  /** ilu podających przewiduje plan stadionu (mała liga: jeden działacz) */ readonly ilePodajacych: number;
  /** Każda osoba jest inna (własne DNA, twarz, budowa, poza) — żadnych powtórzonych wariantów. `dzieci` — podający piłki: skąd ich ubiór. */
  constructor(wpisy: WpisSylwetki[], lista: DoPieczenia[], o: { lekki: boolean; podajacy: number; dzieci?: { kto: string; skala: number; klucz: string; warunki: WarunkiOsoby } }) {
    this.lekki = o.lekki; this.ilePodajacych = o.podajacy; this.n = wpisy.length; this.obiekt.name = "ludzie-upieczeni"; this.st = wpisy.map((w) => ({ x: w.x, y: w.y ?? 0, z: w.z, ry: w.ry, widoczna: true, siedzi: !!w.siedzi, f: null, r: "inny" })); let nr = 0;
    for (const q of lista) { const s = this.st[q.i], r = (s.r = rodzajOsoby(q)); s.id = q.o.idZaw; if (r === "lawka" && q.o.idZaw) this.przepisy.set(q.o.idZaw, q.p); if (q.o.y0 !== undefined) s.y = q.o.y0; if (r === "trener" || r === "grzeje" || (r === "podajacy" && o.dzieci)) continue; this.kolejka.push({ ...q, nr: nr++ }); }
    if (o.dzieci && o.podajacy) { const D = o.dzieci, dzial = D.kto === "dzialacz", ile = o.podajacy < 4 ? Math.max(2, o.podajacy * 2) : 10, w: WpisSylwetki = { x: 0, z: 0, ry: 0, gora: "", dol: "", nogi: "", skala: D.skala };
      for (let i = ile - 1; i >= 0; i--) { const id = `chlopiec-${D.klucz}-${i}`, dna = dnaTla("inna", D.klucz, 300 + i * 13), opis = (): Parameters<typeof postacZUbioru> => { const u = ubiorOsoby(dzial ? "dzialacz" : "podajacy", id, D.warunki); u.skala = D.skala * (dzial ? 1 : 0.94 + ((dna >>> 5) % 100) / 700); return [u, { dna, osoba: id, seed: 1300 + i, lekka: o.lekki, ...(dzial ? {} : { twarzOs: { seed: `podajacy:${id}`, dna, rola: "junior", wiek: 12 + (dna % 4), cechy: { zarost: 0 } } }) } as never, false]; }; this.kolejka.unshift({ i: -1, w, nr: i, o: {}, zywa: async () => { const [u, x, b] = opis(); return postacZUbioruKroki(u, { ...(x as object), lekka: false } as never, b); }, p: zKrokami(() => postacZUbioru(...opis()), async () => postacZUbioruKroki(...opis())) }); } }
    if (typeof window !== "undefined") (window as unknown as { __pieczone?: unknown }).__pieczone = this;
  }
  zostalo() { return this.kolejka.length; }
  private readonly przepisy = new Map<string, () => Postac | undefined>();
  /** Jak powstaje rezerwowy z ławki (strój, bluza albo kurtka, rękawice): z tego samego przepisu silnik robi żywą postać na zbliżenie (ludzie3d.ts), więc z bliska siedzi ten sam człowiek w tym samym ubraniu. */
  przepis(id: string): (() => Postac | undefined) | undefined { return this.przepisy.get(id); }
  /** To samo w krokach z oddechem dla ekranu (start sceny i dobudowa); `false` — nie ma już kogo piec. */
  async pieczWzorceKroki(): Promise<boolean> { const i = this.kolejka.findIndex((q) => !this.wzorce.has(this.rodzajQ(q))); if (i < 0) return false; const [q] = this.kolejka.splice(i, 1); this.wzorce.add(this.rodzajQ(q)); await this.jednaKroki(q); return true; }
  async pieczKroki(): Promise<boolean> { const q = this.kolejka.shift(); if (!q) return false; await this.jednaKroki(q); return true; }
  /** Po jednej osobie z każdego rodzaju (ławka, służby, media, podający): ich materiały kompilują się razem ze sceną, przed pierwszą klatką. */
  pieczWzorce(): boolean { const i = this.kolejka.findIndex((q) => !this.wzorce.has(this.rodzajQ(q))); if (i < 0) return false; const [q] = this.kolejka.splice(i, 1); this.wzorce.add(this.rodzajQ(q)); this.jedna(q); return true; }
  private readonly wzorce = new Set<string>(); private rodzajQ(q: DoPieczenia): string { const s = this.st[q.i]; return !s ? "podajacy" : `${s.r}|${q.o.sd ?? ""}|${q.o.foto ? "foto" : ""}|${q.w.siedzi ? "s" : ""}|${q.w.gora}`; }
  /** Piecze następne osoby, aż minie `ms` (start sceny robi to porcjami, za kurtyną). */
  piecz(ms: number) { const t0 = performance.now(); while (this.kolejka.length && performance.now() - t0 < ms) this.jedna(this.kolejka.shift()!); }
  private jedna(q: DoPieczenia & { nr: number }) {
    const G = globalThis as { __pieczeLekko?: boolean | string }; try { const t0 = performance.now(); let p: Postac | undefined; G.__pieczeLekko = this.lekki || "pelna"; try { p = q.p(); } finally { G.__pieczeLekko = false; } this.msModelu += performance.now() - t0; if (p) { for (const _ of this.etapy(q, p)) void _; oddajWzorzec(p); } this.msPieczenia += performance.now() - t0; } catch (e) { this.blad(q, e); }
  }
  private async jednaKroki(q: DoPieczenia & { nr: number }) {
    const G = globalThis as { __pieczeLekko?: boolean | string }; try { let p: Postac | undefined; G.__pieczeLekko = this.lekki || "pelna"; try { p = await wKrokach(q.p); } finally { G.__pieczeLekko = false; } if (p) { await this.twarz(p); await this.wlosy(p); for (const _ of this.etapy(q, p)) { void _; if (pora()) await oddechKroku("pieczenie"); } oddajWzorzec(p); } } catch (e) { this.blad(q, e); }
  }
  /** Ta sama twarz co u zawodnika (JL1): barwa rysów z mapy tej osoby (twarzMeczu/wypiekTwarzy). U żywych zleca ją pierwsze rysowanie, a tu nikt nie rysuje modelu, więc zostawały kolory rzadkich wierzchołków: czerwone plamy zamiast oczu i twarze
   *  bez rysów. Mapa powstaje przed upieczeniem, bo przy krótkich włosach chowa też kanciastą bryłę włosów planu. Gdy mapy skóry jeszcze się nie wczytały, czeka najwyżej kilka sekund — to i tak praca w tle. */
  private async twarz(p: Postac): Promise<void> { const r = silnikRysowania(), krok = p.twarzM?.mapaDaleka; if (!r || !krok) return; const t0 = performance.now(); while (!krok(r) && performance.now() - t0 < 6000) { await oddechKroku("mapa twarzy"); await new Promise((ok) => setTimeout(ok, 4)); } }
  /** Włosy planu bliskiego w gęstości, którą zawodnik ma z kilku metrów (0,6): rzadkie karty z planu ogólnego wyglądały z bliska jak pojedyncze kolce. */
  private async wlosy(p: Postac): Promise<void> { const w = drzewo(p.g).find((x) => x.userData.przygotujGestosc), u = w?.userData as { przygotujGestosc?: (l: number) => void; siatkiWlosow?: () => (THREE.BufferGeometry | null)[]; podCzapke?: (g: THREE.BufferGeometry) => THREE.BufferGeometry; wlosyBlisko?: THREE.BufferGeometry } | undefined; if (!u) return; await zawolajKroki(u.przygotujGestosc, this.lekki ? 1 : 3); const ile = (g: THREE.BufferGeometry | null | undefined): number => g?.getAttribute("position")?.count ?? 0; let n: THREE.BufferGeometry | null = null; for (const g of u.siatkiWlosow?.() ?? []) if (ile(g) > ile(n)) n = g; if (n) u.wlosyBlisko = u.podCzapke ? u.podCzapke(n) : n; }
  private blad(q: DoPieczenia & { nr: number }, e: unknown) { if (this.bledy.length < 8) this.bledy.push(`${this.st[q.i]?.r ?? "podający"} ${q.nr}: ${String((e as Error)?.stack ?? e).slice(0, 220)}`); }
  /** Poza i upieczenie gotowej postaci; po każdym `yield` wolno oddać ekran. */
  private *etapy(q: DoPieczenia & { nr: number }, p: Postac): Generator<void> {
    const s: (typeof this.st)[number] | undefined = this.st[q.i], glowa = () => { if ((q.w.skala ?? 1) < 0.95) p.rig?.kosci.head?.scale.setScalar(1.14); }; /* głowa nastolatka względem ciała */ this.sztuk++; yield;
    if (!s || s.r === "podajacy") { const k = p.g.scale.y; p.g.traverse((x) => { if (x.name === "rekwizyt-pilka") x.visible = false; }); upozuj(p, q, q.nr); glowa(); yield; const stoi = yield* upieczKroki(p, [1, 2], this.lekki ? "lekko" : true); yield; if (!s) { const pilka = trzymaj(p, 1.06 * k, 0.24 * k); glowa(); yield; const trzyma = yield* upieczKroki(p, [1, 2], this.lekki ? "lekko" : true); yield; obie(p, 1.5 * k, 0.5 * k, 0.12); glowa(); this.podajacy.push({ stoi, trzyma, rzuca: yield* upieczKroki(p, [1, 2], !this.lekki) /* rzut trwa pół sekundy: „Słaby” zostaje na ten czas przy planie średnim */, pilka, zywa: q.zywa }); } else { s.f = new Figura(stoi, q.nr * 1.7, patrzyOsoba(p, q)); this.obiekt.add(s.f.g); } }
    else { upozuj(p, q, q.nr); yield; const jak = patrzyOsoba(p, q); s.f = new Figura(yield* upieczKroki(p, [1, 2], this.lekki ? "lekko" : true), q.nr * 1.7, jak); this.obiekt.add(s.f.g); }
  }
  ustaw(i: number, z: Partial<Pick<WpisSylwetki, "x" | "y" | "z" | "ry">> & { widoczna?: boolean }) { const s = this.st[i]; if (!s) return; if (z.x != null) s.x = z.x; if (z.y != null) s.y = z.y; if (z.z != null) s.z = z.z; if (z.ry != null) s.ry = z.ry; if (z.widoczna != null) s.widoczna = z.widoczna; }
  polozenie(i: number) { const { x, y, z, ry, widoczna } = this.st[i]; return { x, y, z, ry, widoczna }; }
  odswiez() { /* miejsce wchodzi w `klatka` */ }
  /** Wysokość obrazu do wyboru planu: w prawdziwych pikselach, jak u zawodników i rezerwowych (ludzie3d.ts). Dotąd liczone były piksele CSS, więc na telefonie z DPR 3 ta sama osoba miała przy linii plan o trzy razy rzadszy niż zawodnik obok. */
  private wysEkranu(): number { const css = typeof innerHeight === "number" ? innerHeight : 900; return Math.max(css, (silnikRysowania()?.domElement.height ?? 0) / (this.lekki ? 2.2 : 1)); } private wysE = 900; private readonly lekki: boolean;
  klatka(dt: number, kam: THREE.Vector3, kamera?: THREE.Camera) {
    this.t += dt; const fov = (kamera as THREE.PerspectiveCamera | undefined)?.fov ?? 31, skala = ((this.wysE = this.wysEkranu()) * 1.8) / (2 * Math.tan((fov * Math.PI) / 360));
    if (kamera) { PM.multiplyMatrices((kamera as THREE.PerspectiveCamera).projectionMatrix, kamera.matrixWorldInverse); FR.setFromProjectionMatrix(PM); } // osoba poza kadrem: jedno sprawdzenie zamiast czterech siatek (co klatkę ok. 80 osób)
    for (const s of this.st) { if (!s.f) continue; KU.center.set(s.x, s.y + 0.9, s.z); const w = s.widoczna && !(s.r === "lawka" && s.id && zywi.rysuje?.(s.id)) && (!kamera || FR.intersectsSphere(KU)); s.f.g.visible = w; if (w) { s.f.klatka(s.x, s.y, s.z, s.ry, this.t, kam, skala, s.siedzi); s.odl = Math.max(0.5, Math.hypot(s.x - kam.x, s.y + 0.9 - kam.y, s.z - kam.z)); s.px = skala / s.odl; } else s.px = 0; }
  }
  /** Kto z listy zajmuje teraz w kadrze najwięcej miejsca (co najmniej 16% wysokości ekranu, bliżej niż `odl` m) — z bliska należy mu się prawdziwa postać zamiast upieczonej; −1: nikt. */
  najwiekszy(l: readonly number[], odl: number): number { let naj = -1, m = 0.16 * this.wysE; for (const i of l) { const s = this.st[i]; if (s?.px && s.px > m && s.odl! < odl) { m = s.px; naj = i; } } return naj; }
  /** pomiar i próby */ stan() { return { osoby: this.n, figury: this.st.filter((s) => s.f).length, widoczne: this.st.filter((s) => s.f?.g.visible).length, sztuk: this.sztuk, ms: Math.round(this.msPieczenia), msModelu: Math.round(this.msModelu), czeka: this.kolejka.length, podajacy: this.podajacy.length, bledy: this.bledy }; }
  zwolnij() { this.obiekt.removeFromParent(); this.przepisy.clear(); wspolne.clear(); NUMERY.clear(); wybrane = new WeakMap(); }
}
/** Otoczenie bieżącego meczu (ludzie3d.ts bierze stąd podających). */
export const otoczenie = (): OsobyPieczone | null => (typeof window !== "undefined" ? ((window as unknown as { __pieczone?: OsobyPieczone }).__pieczone ?? null) : null);
