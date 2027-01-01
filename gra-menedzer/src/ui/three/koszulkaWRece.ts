// 2.3.0 UBIÓR (G123): wymiana koszulek po meczu — część wizualna. Zdjęta koszulka wisi w dłoni, trzymana za kołnierz z tyłu, z numerem na zewnątrz; pod spodem zostaje obcisła warstwa sportowa
// (termo tego zawodnika, a bez termo czarna koszulka kompresyjna, w której chowa się czujnik GPS). Kiedy i kto się wymienia, decyduje silnik meczu — tu jest tylko wygląd.
// WZÓR: zdjęcia po meczach — Neymar z koszulką rywala w dłoni po półfinale LM 2020 (goal.com), Brazylia–Dania na igrzyskach 2016 (nbcboston.com), J. Bellingham w szarej warstwie spodniej po meczu MŚ 2026
// z Panamą (bolavip.com). PRZEPISY: IFAB, Przepis 12 — kartka za zdjęcie koszulki dotyczy cieszynki po golu, więc wolno dopiero PO końcowym gwizdku; UEFA zachęcała do wymiany jako gestu szacunku
// (uefa.com, „Swap your jersey, show respect”, 2012). MODEL: krój warstwy spodniej, ułożenie fałd, kąty ręki.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";
import { h32 } from "../../engine/generatorUbioru/wspolne";
import { odslonCzesci, zalozOdziez, zaslonCzesci, zdejmijOdziez } from "./odziez3d";
import { podKoszulka, type PodKoszulka } from "../../engine/generatorUbioru/podKoszulka";
import { KLUCZ_POD, pasPodKoszulka, ubierzPodKoszulke } from "./podKoszulka3d";
import { koszulkaPodWierzchem } from "./sprzet3d";
import { materialWarstwySpodniej } from "./warstwaSpodnia";
export { przygotujTors } from "./podKoszulka3d";
import { zacisnijDlon } from "./srodkiPirotechniczne3d";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ułożenie zdjętej koszulki — inne u każdego zawodnika (liczby z jego DNA): za co ją trzyma, ile ma fałd, jak bardzo zgniótł ją w dłoni. */
export interface Zmiecie { chwyt: "kolnierz" | "bark" | "srodek"; gx: number; gy: number; k: number; f: [number, number, number, number]; szer: number; zgn: number }
export function zmiecieOsoby(ziarno: number): Zmiecie {
  let z = (Math.imul(ziarno ^ 0x9e3779b9, 0x85ebca6b) >>> 0) || 1; const l = () => { z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0; return ((z ^ (z >>> 13)) >>> 0) / 4294967296; }, c = l(), zn = l() < 0.5 ? -1 : 1, chwyt = c < 0.4 ? "kolnierz" : c < 0.72 ? "bark" : "srodek";
  return { chwyt, gx: chwyt === "bark" ? zn * (0.1 + 0.07 * l()) : zn * 0.05 * l(), gy: chwyt === "srodek" ? 1.24 + 0.14 * l() : chwyt === "bark" ? 1.53 : 1.585, k: 4 + Math.floor(l() * 4), f: [l() * 6.28, l() * 6.28, l() * 6.28, l() * 6.28], szer: 0.3 + 0.12 * l(), zgn: 0.7 + 0.6 * l() };
}
/** Punkt koszulki na ciele (spoczynek, m) → ta sama koszulka zwisająca z punktu chwytu (0, 0, 0). Tkanina trzymana w jednym punkcie opada jak chusta: im dalej od dłoni, tym niżej, a nadmiar szerokości
 *  zbiera się w nieregularne fałdy; przy samej dłoni jest zgnieciona, a krawędź dołu układa się w rogi. */
export function zwisKoszulki(x: number, y: number, z: number, Z: Zmiecie): [number, number, number] {
  const dx = x - Z.gx, dy = Z.gy - y, r = Math.hypot(dx, dy), t = Math.atan2(dx, dy), [a, b, c, e] = Z.f, luz = ss(0.02, 0.22, r), dal = ss(0.1, 0.55, r), wr = z > 0.03 ? 1 : -1;
  const fal = Math.sin(Z.k * t + a + 1.6 * Math.sin(r * 9 + b)) * 0.6 + Math.sin((Z.k + 3) * t + c - r * 7) * 0.4, zag = Math.sin(r * 31 + 3 * Math.sin(t * 2 + e) + b) * (1 - dal), zgn = (1 - ss(0.05, 0.3, r)) * Z.zgn;
  const X = r * (Z.szer + 0.05 * Math.sin(r * 8 + c)) * Math.sin(t) + luz * (0.022 + 0.014 * dal) * Math.cos(Z.k * t + a + r * 4) * (0.5 + 0.5 * Math.abs(Math.cos(t))) + zgn * ss(0, 0.04, r) * 0.016 * Math.sin(43 * dy + 5 * t + a);
  const Q = wr * (0.004 + 0.016 * luz) + luz * (0.018 + 0.026 * dal) * fal + 0.012 * luz * zag + zgn * ss(0, 0.04, r) * 0.017 * Math.cos(37 * dx - 29 * dy + c) + 0.05 * dal * Math.sin(t + e) * Math.sin(b);
  return [X, -r * (0.965 - 0.05 * Math.abs(Math.sin(t))) - 0.012 * luz * Math.sin(Z.k * t + c) + 0.02 * zgn, Q];
}
type Uklad = (x: number, y: number, z: number) => [number, number, number];
/** Siatka koszulki w nowym ułożeniu: położenia spoczynkowe zostają w `position` (z nich shader liczy wzór, numer, nazwisko i herb), a ułożenie jest jedynym morfem — więc wzór i nadruk są dokładnie te co na boisku. */
function geometriaUlozenia(g: THREE.BufferGeometry, uklad: Uklad, dol: number, kosc = -1): THREE.BufferGeometry {
  const P = g.getAttribute("position") as Atr, N0 = g.getAttribute("normal") as Atr, n = P.count, Q = new Float32Array(n * 3), D = new Float32Array(n * 3), DN = new Float32Array(n * 3), kl = new Map<string, number>(), id = new Int32Array(n);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = uklad(x, y, z); Q.set(q, i * 3); D[i * 3] = q[0] - x; D[i * 3 + 1] = q[1] - y; D[i * 3 + 2] = q[2] - z; const k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`, j = kl.get(k); if (j === undefined) { kl.set(k, i); id[i] = i; } else id[i] = j; }
  const S = new Float32Array(n * 3), I = g.getIndex()!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); // normalne wspólne na szwach UV
  for (let t = 0; t < I.count; t += 3) { const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; a.fromArray(Q, q[0] * 3); b.fromArray(Q, q[1] * 3).sub(a); c.fromArray(Q, q[2] * 3).sub(a); b.cross(c); for (const i of q) { S[id[i] * 3] += b.x; S[id[i] * 3 + 1] += b.y; S[id[i] * 3 + 2] += b.z; } }
  for (let i = 0; i < n; i++) { a.fromArray(S, id[i] * 3).normalize(); DN[i * 3] = a.x - N0.getX(i); DN[i * 3 + 1] = a.y - N0.getY(i); DN[i * 3 + 2] = a.z - N0.getZ(i); }
  const h = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) if (!["skinIndex", "skinWeight", "aUdo"].includes(k)) h.setAttribute(k, g.attributes[k]); h.setIndex(I);
  if (kosc >= 0) { const J = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { J[i * 4] = kosc; W[i * 4] = 1; } h.setAttribute("skinIndex", new THREE.BufferAttribute(J, 4)); h.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); }
  h.morphAttributes.position = [new THREE.BufferAttribute(D, 3)]; h.morphAttributes.normal = [new THREE.BufferAttribute(DN, 3)]; h.morphTargetsRelative = true; h.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, dol, 0), 0.7); h.boundingBox = new THREE.Box3(new THREE.Vector3(-0.4, dol - 0.6, -0.4), new THREE.Vector3(0.4, dol + 0.5, 0.4)); return h;
}
const kosz = (p: Postac): THREE.SkinnedMesh | undefined => { let w: THREE.SkinnedMesh | undefined; p.rig?.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Koszulka" && !m.userData.lod) w ??= m; }); return w; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, "YXZ"), NAZWA = "koszulkaWRece";
/** Koszulka zawodnika `czyja` w dłoni `p` (0 — prawa, 1 — lewa). Wisi pionowo przy każdym ułożeniu ręki, w ruchu lekko zostaje w tyle. null — brak modelu. */
export function koszulkaDoReki(p: Postac, czyja: Postac, reka: 0 | 1 = 1, ziarno?: number): THREE.Mesh | null {
  odlozKoszulke(p); const zr = kosz(czyja), dl = p.rig?.kosci[reka ? "hand_l" : "hand_r"]; if (!zr || !dl) return null; const pal = dl.children.find((x) => /middle_01/.test(x.name)) ?? dl;
  const Zm = zmiecieOsoby(ziarno ?? h32(p.g.uuid)), m = new THREE.Mesh(geometriaUlozenia(siatkaKoszulki(zr), (x, y, z) => zwisKoszulki(x, y, z, Zm), -0.33), zr.material); m.userData.zmiecie = Zm; m.userData.wlasnaSiatka = true; m.name = NAZWA; m.userData.czesc = "KoszulkaWRece"; m.userData.wszystkieLod = true; m.castShadow = zr.castShadow; m.receiveShadow = zr.receiveShadow; m.morphTargetInfluences = [1]; m.matrixAutoUpdate = false;
  const pop = new THREE.Vector3(), wy = new THREE.Vector3(); let t0 = 0; dl.add(m);
  m.updateMatrixWorld = () => { // pion świata zamiast obrotu dłoni; odchylenie z prędkości dłoni (najwyżej ok. 25°)
    _a.setFromMatrixPosition(dl.matrixWorld); _b.setFromMatrixPosition(pal.matrixWorld); _a.lerp(_b, 0.92); const t = performance.now() / 1000, dt = t - t0; if (dt > 0.004) { if (t0 && dt < 0.5) { _b.copy(_a).sub(pop).divideScalar(dt).clampLength(0, 5).multiplyScalar(0.09); wy.lerp(_b, Math.min(1, dt * 6)); } pop.copy(_a); t0 = t; }
    p.g.getWorldQuaternion(_q); _e.setFromQuaternion(_q); const kat = _e.y + (reka ? -1 : 1) * 1.25; _q.setFromEuler(_e.set(0, kat, 0)); _b.set(wy.z, 0, -wy.x); const k = _b.length(); if (k > 1e-4) _q.premultiply(_qo.setFromAxisAngle(_b.divideScalar(k), Math.min(0.45, k)));
    p.rig!.korzen.getWorldScale(_s); m.matrixWorld.compose(_a, _q, _s); };
  zacisnijDlon(p, reka, 1.15); return m;
}
const _qo = new THREE.Quaternion();
const siatkaKoszulki = (m: THREE.Mesh): THREE.BufferGeometry => (m.userData.geoHD as THREE.BufferGeometry | undefined) ?? (m.userData.geoBaza as THREE.BufferGeometry | undefined) ?? m.geometry;
/** Koszulka zawodnika `czyja` przewieszona przez bark `p` (0 — prawy, 1 — lewy): złożona wzdłuż w pas, przodem opada na pierś, tyłem na plecy, po powierzchni ciała TEJ osoby. MODEL: nie znaleziono zdjęcia z podpisem. */
export function koszulkaNaRamie(p: Postac, czyja: Postac, bark: 0 | 1 = 1, ziarno?: number): THREE.Mesh | null {
  odlozKoszulke(p); const zr = kosz(czyja), wl = kosz(p); if (!zr || !wl?.parent) return null; const pod = p.rig!.korzen.getObjectByName("odziez-podkoszulek") as THREE.Mesh | undefined ?? p.rig!.korzen.getObjectByName(`odziez-${KLUCZ_POD}`) as THREE.Mesh | undefined, kosc = wl.skeleton.bones.findIndex((b) => b.name === "spine_03"); if (kosc < 0) return null;
  const zn = bark ? 1 : -1, X0 = zn * 0.145, Zm = zmiecieOsoby(ziarno ?? h32(p.g.uuid)), [a, b, c, e] = Zm.f, P = (pod ?? wl).geometry.getAttribute("position"), KR = 24, Y0 = 1.02, DY = 0.025, prz = new Float32Array(KR).fill(-9), tyl = new Float32Array(KR).fill(9), gora = new Float32Array(28); let szczyt = 0;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const gx = Math.floor(x * zn / 0.01); if (gx >= 0 && gx < 28 && Math.abs(z - 0.01) < 0.06) gora[gx] = Math.max(gora[gx], y); if (Math.abs(x - X0) > 0.05) continue; const q = Math.floor((y - Y0) / DY); if (q >= 0 && q < KR) { prz[q] = Math.max(prz[q], z); tyl[q] = Math.min(tyl[q], z); } if (Math.abs(x - X0) < 0.02) szczyt = Math.max(szczyt, y); }
  // tor po ciele: od przodu w górę, przez bark, w dół po plecach; niżej tkanina wisi pionowo (nie wraca pod wypukłość)
  const tor: [number, number][] = []; { const F: [number, number][] = [], T: [number, number][] = []; let f = -9, t = 9; for (let q = KR - 1; q >= 0; q--) { const y = Y0 + (q + 0.5) * DY; if (y > szczyt - 0.012 || prz[q] < -8 || tyl[q] > 8) continue; f = Math.max(f, prz[q]); t = Math.min(t, tyl[q]); F.push([y, f]); T.push([y, t]); } if (F.length < 6) return null; tor.push(...F.reverse(), [szczyt, (F[F.length - 1][1] + T[0][1]) / 2], ...T); }
  const wys = (X: number) => { const q = Math.max(3, Math.min(23, X * zn / 0.01)), i = Math.floor(q); return (gora[i] || szczyt) + ((gora[i + 1] || szczyt) - (gora[i] || szczyt)) * (q - i); }; // skos barku w poprzek pasa
  const dl = [0]; for (let i = 1; i < tor.length; i++) dl.push(dl[i - 1] + Math.hypot(tor[i][0] - tor[i - 1][0], tor[i][1] - tor[i - 1][1])); let sB = 0; for (let i = 0; i < tor.length; i++) if (tor[i][0] === szczyt) sB = dl[i];
  const naTorze = (s: number): [number, number, number, number] => { let i = 1; while (i < tor.length - 1 && dl[i] < s) i++; const A = tor[i - 1], B = tor[i], d = dl[i] - dl[i - 1] || 1, u = (s - dl[i - 1]) / d, ty = (B[0] - A[0]) / d, tz = (B[1] - A[1]) / d; return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, ty, tz]; }; // za końcem toru: prosto w dół
  const przes = 0.05 + 0.05 * Math.sin(a), uk: Uklad = (x, y, z) => { const re = Math.max(0, Math.abs(x) - 0.21), xx = Math.sign(x) * (Math.min(Math.abs(x), 0.21) - re * 0.35), s = sB + (y - re * 0.55 - 1.3) * 0.97 + przes, gr = 0.5 + 0.5 * Math.sin(Zm.k * 9 * xx + a + 1.5 * Math.sin(s * 9 + b)), w0 = 0.34 + 0.07 * Math.sin(s * 7 + c), w = w0 * (1 - 0.18 * Math.exp(-(((s - sB) / 0.09) ** 2)));
    let [py, pz, ty, tz] = naTorze(Math.max(0, Math.min(dl[dl.length - 1], s))); if (s < 0) { py += s; ty = 1; tz = 0; } else if (s > dl[dl.length - 1]) { py -= s - dl[dl.length - 1]; ty = -1; tz = 0; }
    let ny = -tz, nz = ty; const nl = Math.hypot(ny, nz) || 1; ny /= nl; nz /= nl; const kon = Math.max(0, Math.abs(s - sB) - 0.2), h = 0.004 + (z > 0.03 ? 0.009 : 0) + 0.015 * gr + 0.006 * Math.sin(s * 27 + xx * 30 + e) + 0.012 * kon;
    const X = X0 + xx * w * 0.9 + 0.012 * Math.sin(s * 11 + c) + zn * 0.01; return [X, py + ny * h + Math.max(-0.13, Math.min(0.012, wys(X) - wys(X0))) * Math.exp(-(((s - sB) / 0.15) ** 2)), pz + nz * h]; };
  const m = new THREE.SkinnedMesh(geometriaUlozenia(siatkaKoszulki(zr), uk, 1.25, kosc), zr.material); m.name = NAZWA; m.userData.czesc = "KoszulkaNaRamieniu"; m.userData.wszystkieLod = true; m.userData.wlasnaSiatka = true; m.castShadow = zr.castShadow; m.receiveShadow = zr.receiveShadow; m.frustumCulled = false; m.bind(wl.skeleton, wl.bindMatrix); m.bindMode = wl.bindMode; m.position.copy(wl.position); m.quaternion.copy(wl.quaternion); m.scale.copy(wl.scale); m.morphTargetInfluences = [1]; wl.parent.add(m); return m;
}
/** Zakłada koszulkę rywala na siebie (WZÓR: Mbappé w koszulce Hakimiego po półfinale MŚ 2022, fot. M. Regan/FIFA — si.com): jego wzór, numer i kołnierz na sylwetce `p`, na każdym planie. */
export function zalozKoszulkeRywala(p: Postac, czyja: Postac): boolean {
  const stan = p.rig?.korzen.userData, naW = !!stan?.wierzchNaKoszulce; if (stan && naW) delete stan.wierzchNaKoszulce; zalozKoszulke(p); if (stan && naW) stan.wierzchNaKoszulce = true; else if (p.rig) koszulkaPodWierzchem(p.rig, true); /* po meczu na wierzchu, nie wpuszczona w spodenki */ const zr = kosz(czyja), wl = kosz(p); if (!zr || !wl?.parent || !p.rig) return false; const L: THREE.SkinnedMesh[] = [], dod = (od: THREE.SkinnedMesh, g: THREE.BufferGeometry, wplyw: number[] | undefined) => { const m = new THREE.SkinnedMesh(g, od.material); m.name = "odziez-koszulkaRywala"; m.userData.czesc = "Odziez"; m.userData.wszystkieLod = true; m.userData.wspolnaSiatka = true; m.castShadow = od.castShadow; m.receiveShadow = od.receiveShadow; m.frustumCulled = false; m.bind(wl.skeleton, wl.bindMatrix); m.bindMode = wl.bindMode; m.position.copy(wl.position); m.quaternion.copy(wl.quaternion); m.scale.copy(wl.scale); if (wplyw) m.morphTargetInfluences = wplyw; L.push(m); };
  dod(zr, wl.geometry, wl.morphTargetInfluences); czyja.rig!.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "KolnierzSzyi") dod(m, m.geometry, m.morphTargetInfluences && wl.morphTargetInfluences && m.morphTargetInfluences.length === wl.morphTargetInfluences.length ? wl.morphTargetInfluences : m.morphTargetInfluences); });
  zaslonCzesci(p.rig, ["Koszulka", "LacznikRekawa", "KolnierzSzyi"], "koszulkaRywala"); for (const m of L) wl.parent.add(m); return true;
}
/** Zabiera koszulkę z dłoni albo z ramienia (materiał należy do zawodnika — nie zwalniać). */
export function odlozKoszulke(p: Postac): void { const L: THREE.Mesh[] = []; p.rig?.korzen.traverse((o) => { if (o.name === NAZWA) L.push(o as THREE.Mesh); }); for (const o of L) { o.removeFromParent(); if (o.userData.wlasnaSiatka) o.geometry.dispose(); } }
/** Szczebel i pogoda meczu — od nich zależy, co kto ma pod koszulką (generatorUbioru/podKoszulka). */
export interface WarunkiWymiany { poziom?: number; temp?: number; lekka?: boolean; /** podgląd i testy: narzucony wariant */ pod?: PodKoszulka }
/** Co ta osoba ma pod koszulką. */
export function podKoszulkaOsoby(p: Postac, w: WarunkiWymiany = {}): PodKoszulka { const o = p.g.userData.podOsoba as Omit<Parameters<typeof podKoszulka>[0], "poziom" | "temp"> | undefined; return w.pod ?? (o ? podKoszulka({ ...o, poziom: w.poziom, temp: w.temp }) : { rodzaj: "kompresyjna", kolor: "#15181e" }); }
/** Zdejmuje koszulkę i pokazuje to, co było pod nią: termo z meczu, koszulkę kompresyjną, bez rękawów, kamizelkę GPS, zwykły podkoszulek albo goły tors. Marka: producent strojów klubu (`podMarka`). */
export function zdejmijKoszulke(p: Postac, w: WarunkiWymiany = {}): boolean {
  const o = podKoszulkaOsoby(p, w), marka = p.g.userData.podMarka as string | undefined, lekka = !!w.lekka; p.g.userData.podKoszulka = o; if (p.rig) koszulkaPodWierzchem(p.rig, true); /* pas spodenek na zwykłej wysokości */ if (o.rodzaj !== "termo" && o.rodzaj !== "kompresyjna" && ubierzPodKoszulke(p, o, marka, lekka, w.poziom)) return true;
  const k = o.kolor || "#15181e"; if (!zalozOdziez(p.rig, "podkoszulek", [k, k, k, k], lekka)) return false; const m = p.rig!.korzen.getObjectByName("odziez-podkoszulek") as THREE.Mesh | undefined; if (m) m.material = materialWarstwySpodniej(marka, k, lekka); return true;
}
/** Zakłada własną koszulkę z powrotem i chowa tę po rywalu. */
export function zalozKoszulke(p: Postac): void { odlozKoszulke(p); zdejmijOdziez(p.rig, "podkoszulek"); if (p.rig) { pasPodKoszulka(p); odslonCzesci(p.rig, "koszulkaRywala"); odslonCzesci(p.rig, KLUCZ_POD); if (p.rig.korzen.userData.wierzchNaKoszulce) koszulkaPodWierzchem(p.rig, false); } }
export type SposobWymiany = "wDloni" | "naRamieniu" | "zalozona";
/** Co zawodnik robi z koszulką rywala — stałe dla osoby. MODEL: połowa niesie w dłoni, co czwarty przewiesza przez ramię, co czwarty od razu zakłada. */
export function sposobWymiany(ziarno: number): SposobWymiany { const u = (Math.imul(ziarno ^ 0x5bd1e995, 0x9e3779b1) >>> 0) % 100; return u < 50 ? "wDloni" : u < 75 ? "naRamieniu" : "zalozona"; }
/** Wymiana: każdy dostaje koszulkę rywala — w dłoni, przez ramię albo na sobie (domyślnie wg `sposobWymiany`). Wołać tylko po końcowym gwizdku. Ręka z koszulką (REKA_Z_KOSZULKA) dotyczy tylko `wDloni`. */
export function wymienKoszulki(a: Postac, b: Postac, rekaA: 0 | 1 = 1, rekaB: 0 | 1 = 0, sposoby?: [SposobWymiany, SposobWymiany], ziarna?: [number, number], war: WarunkiWymiany | [WarunkiWymiany, WarunkiWymiany] = {}): boolean {
  if (!kosz(a) || !kosz(b)) return false; let ok = true;
  ([[a, b, rekaA], [b, a, rekaB]] as const).forEach(([p, r, reka], i) => { const zi = ziarna?.[i] ?? h32(p.g.uuid), sp = sposoby?.[i] ?? sposobWymiany(zi); p.g.userData.wymiana = sp; if (sp === "zalozona") { ok = zalozKoszulkeRywala(p, r) && ok; return; } zalozKoszulke(p); ok = zdejmijKoszulke(p, Array.isArray(war) ? war[i] : war) && ok; ok = !!(sp === "naRamieniu" ? koszulkaNaRamie(p, r, reka, zi) : koszulkaDoReki(p, r, reka, zi)) && ok; }); return ok;
}
/** Kierunki ręki z koszulką (ramię, przedramię) dla gestZgiety — wołać co klatkę, w staniu i w chodzie: ramię odwiedzione, koszulka nie wisi w nodze. */
export const REKA_Z_KOSZULKA: Record<0 | 1, [[number, number, number], [number, number, number]]> = { 0: [[-0.42, -0.9, -0.02], [-0.5, -0.8, 0.3]], 1: [[0.42, -0.9, -0.02], [0.5, -0.8, 0.3]] };
