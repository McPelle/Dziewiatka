// 2.2.0 (LZ9): FETA — puchar w dłoniach kapitana, radość drużyny, medale i konfetti; wspólne dla fety, ceremonii pucharu i ceremonii mistrzostwa.
// Wzór: zdjęcia prasowe z finału Ligi Europy 2025 (tottenhamhotspur.com/news/984119) i Ligi Mistrzów 2020 (nbcsports.com, ceremonia Bayernu): kapitan z przodu trzyma puchar
// OBIEMA dłońmi tuż nad czołem, drużyna ciasno za nim na stopniach, ręce w górze (pięść albo otwarta dłoń) lub na ramionach kolegów, medale na szyi, drobne paski konfetti.
import * as THREE from "three";
import { koscRig } from "./pilkarzModel";
import { zacisnijDlon } from "./srodkiPirotechniczne3d";
import { emocja, gestZgiety, grajPoze, type Postac } from "./zawodnik3d";

const vA = new THREE.Vector3(), vB = new THREE.Vector3();
/** Metal trofeum bez mapy otoczenia sceny odbija czerń — mniej metalu, więcej własnej barwy (kopie materiałów, plik trofeum wspólny). */
export function jasnyMetal(cup: THREE.Object3D): void {
  cup.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && !Array.isArray(m) && m.isMeshStandardMaterial && m.metalness > 0.5) { const k = m.clone(); k.metalness = 0.45; k.roughness = Math.max(k.roughness, 0.3); (o as THREE.Mesh).material = k; } });
}
/** Obrys trofeum w jego własnym układzie: na każdej z 24 wysokości największa połowa szerokości (uszy albo czasza). */
export function obrysPucharu(cup: THREE.Object3D): { y0: number; y1: number; bok: number[] } {
  cup.updateMatrixWorld(true); const odw = cup.matrixWorld.clone().invert(), P: [number, number][] = []; let y0 = 9, y1 = -9;
  cup.traverse((o) => { const m = o as THREE.Mesh, g = m.isMesh ? m.geometry.getAttribute("position") : null; if (g) for (let i = 0; i < g.count; i++) { vA.fromBufferAttribute(g as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld).applyMatrix4(odw); P.push([Math.abs(vA.x), vA.y]); y0 = Math.min(y0, vA.y); y1 = Math.max(y1, vA.y); } });
  const bok = Array<number>(24).fill(0); for (const [x, y] of P) { const i = Math.min(23, Math.floor(((y - y0) / (y1 - y0 || 1)) * 24)); bok[i] = Math.max(bok[i], x); }
  for (let i = 1; i < 24; i++) if (!bok[i]) bok[i] = bok[i - 1]; return { y0, y1, bok };
}
/** Okrzyk radości: uśmiech i szeroko otwarte usta (na zdjęciach z dekoracji krzyczą prawie wszyscy). */
function okrzyk(p: Postac): void { if (!p.twarzM || p.emocjaT === "feta") return; p.emocjaT = "feta"; p.twarzM.ustawEmocje({ radosc: 1, krzyk: 0.75 }, 0.3); }
/** Otwarta dłoń w górze: nadgarstek prosty, palce prawie wyprostowane i lekko rozstawione (w staniu dłoń modelu zwisa — uniesiona wyglądała jak łapa). */
function otworzDlon(p: Postac, reka: 0 | 1): void {
  const r = p.rig, h = koscRig(r, reka ? "hand_l" : "hand_r"); if (!r || !h) return; zacisnijDlon(p, reka, 0.12); const prev = r.poMikserze, q = new THREE.Quaternion(); r.poMikserze = (x) => { prev?.(x); h.quaternion.copy(q); };
}
/** Wysokość trofeum w dłoniach (m) — MODEL: na stole i w gablocie jest powiększone. */
export const WYS_PUCHARU = 0.43;
/** Jedna klatka: puchar tuż nad czołem kapitana, obie dłonie zaciśnięte na uszach (albo na nóżce, gdy uszu nie sięgnie). false — postać zapasowa bez szkieletu. */
export function trzymajPuchar(p: Postac, cup: THREE.Object3D, scena: THREE.Object3D, dt: number, t = 0): boolean {
  const r = p.rig, glowa = koscRig(r, "head"), ra = koscRig(r, "upperarm_l"), pr = koscRig(r, "lowerarm_l"), dl = koscRig(r, "hand_l"); if (!r || !glowa || !ra || !pr || !dl) return false;
  const wys = p.g.position.y; okrzyk(p); medalPoPozie(p, dt); grajPoze(p, "stoi", dt); p.g.position.y = wys; p.g.updateMatrixWorld(true); const sk = p.g.getWorldScale(vA).y;
  if (cup.userData.wDloniach !== p) { cup.userData.wDloniach = p; scena.add(cup); cup.rotation.set(0, 0, 0); const h = new THREE.Box3().setFromObject(cup).getSize(vA), k = Math.min(1, WYS_PUCHARU / h.y, 0.46 / h.x); cup.scale.multiplyScalar(k); /* patera jest niska i szeroka */
    if (!cup.userData.jasny) { cup.userData.jasny = true; jasnyMetal(cup); }
    const o = obrysPucharu(cup), s = cup.scale.x, W = (w: THREE.Object3D) => p.g.worldToLocal(w.getWorldPosition(new THREE.Vector3())).multiplyScalar(sk), B = W(ra), zasieg = ra.getWorldPosition(vA).distanceTo(pr.getWorldPosition(vB)) + pr.getWorldPosition(vA).distanceTo(dl.getWorldPosition(vB)) + 0.07;
    let spod = W(glowa).y + 0.13; const z = 0.18, H = (i: number) => (o.y0 + ((i + 0.5) / 24) * (o.y1 - o.y0) - o.y0) * s; // spód trofeum na wysokości czoła, przed głową — uszy w zasięgu prawie wyprostowanych rąk
    let naj = 0; for (let i = 0; i < 24; i++) { const x = o.bok[i] * s, d = Math.hypot(x - Math.abs(B.x), spod + H(i) - B.y, z - B.z); if (d < zasieg * 0.985 && (o.bok[i] >= o.bok[naj] * 1.02 || i < 3)) naj = i; }
    const xN = o.bok[naj] * s - Math.abs(B.x), wyzej = B.y + Math.sqrt(Math.max(0, (zasieg * 0.965) ** 2 - xN * xN - (z - B.z) ** 2)) - H(naj); spod = Math.max(spod, wyzej); // trofeum bez uszu trzymane za podstawę idzie wyżej — łokcie prawie proste jak na zdjęciach
    const y = o.y0 + ((naj + 0.5) / 24) * (o.y1 - o.y0), x = Math.max(0.02 / s, o.bok[naj] - 0.012 / s); cup.userData.chwyt = { spod: spod - o.y0 * s, z };
    r.trzyma = { ob: cup, r: new THREE.Vector3(-x, y, 0), l: new THREE.Vector3(x, y, 0), lokR: new THREE.Vector3(-1, -0.2, 0.35), lokL: new THREE.Vector3(1, -0.2, 0.35) }; if (!r.korzen.userData.dlonieFety) { r.korzen.userData.dlonieFety = true; zacisnijDlon(p, 0, 1.05); zacisnijDlon(p, 1, 1.05); } }
  const c = cup.userData.chwyt as { spod: number; z: number }; cup.position.copy(p.g.localToWorld(vA.set(0, (c.spod - 0.02 + Math.sin(t * 5) * 0.02) / sk, c.z / sk))); cup.quaternion.copy(p.g.getWorldQuaternion(new THREE.Quaternion())); return true;
}
/** Sposób świętowania zawodnika — stały dla miejsca w grupie: 0 obie pięści, 1 pięść i ręka na koledze, 2 otwarte dłonie, 3 obejmuje z obu stron. */
export const radoscFety = (i: number): 0 | 1 | 2 | 3 => ([2, 1, 0, 3, 1, 2, 0, 1, 3, 2][((i % 10) + 10) % 10] as 0 | 1 | 2 | 3);
/** Jedna klatka radości kolegi z drużyny: mina po golu, podskoki, ręce w górze albo na ramionach sąsiadów. false — postać zapasowa. */
export function cieszSie(p: Postac, i: number, t: number, dt: number, wys = 0): boolean {
  const r = p.rig; if (!r) return false; const w = radoscFety(i), f = t * 5.2 + i * 1.7, m = Math.sin(f) * 0.09, b = i % 2 ? 1 : -1;
  if (!r.korzen.userData.dlonieFety) { r.korzen.userData.dlonieFety = true; if (w === 0) { zacisnijDlon(p, 0); zacisnijDlon(p, 1); } else if (w === 1) zacisnijDlon(p, b > 0 ? 0 : 1); else if (w === 2) { otworzDlon(p, 0); otworzDlon(p, 1); } }
  if (i % 3) okrzyk(p); else emocja(p, "gol"); medalPoPozie(p, dt); grajPoze(p, "stoi", dt, (i * 0.37) % 1); p.g.position.y = wys + (w === 3 ? 0 : Math.max(0, Math.sin(f)) * 0.14);
  const gora = (k: 0 | 1) => { const s = k ? 1 : -1; gestZgiety(p, k, [s * (0.5 - m), 0.85 + m, 0.25], [s * (0.12 + m), 1, 0.12]); }, bark = (k: 0 | 1) => { const s = k ? 1 : -1; gestZgiety(p, k, [s, 0.02 + m * 0.3, -0.12], [s * 0.9, 0.1, 0.28]); };
  for (const k of [0, 1] as const) if (w === 3 || (w === 1 && k === (b > 0 ? 1 : 0))) bark(k); else gora(k); return true;
}
/** Granatowa wstęga medalu — ta sama barwa co w gablocie; widoczna na każdym stroju. */
export const WSTEGA_MEDALU = "#1b2a5c";
/** Medal na szyi: krążek na mostku, wstążka od karku po obu stronach kołnierza, ułożona na koszulce tej osoby; idzie za tułowiem. Wołać, gdy postać stoi już w pozie, w której zostanie (uniesione ręce unoszą koszulkę). */
export function medalNaSzyi(p: Postac, md: THREE.Object3D, barwa: THREE.ColorRepresentation): void {
  const kl = koscRig(p.rig, "spine_03"), sz = koscRig(p.rig, "neck_01"); if (!p.rig || !kl || !sz) { md.position.set(0, 0.42, 0.16); p.tulow.add(md); return; }
  p.g.updateMatrixWorld(true); const Q: THREE.Vector3[] = [], n = p.g.worldToLocal(sz.getWorldPosition(new THREE.Vector3()));
  p.rig.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.lod || (m.userData.czesc !== "Koszulka" && m.name !== "krojKolnierza220" && m.name !== "kolnierzSzyi2118")) return; m.skeleton.update(); const a = m.geometry.getAttribute("position");
    for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) < 0.13 && a.getZ(i) > 0 && a.getY(i) > 1.12) { const v = new THREE.Vector3(); m.getVertexPosition(i, v); Q.push(p.g.worldToLocal(v.applyMatrix4(m.matrixWorld))); } });
  const przod = (x: number, y: number) => { let z = n.z + 0.03; for (const q of Q) if (Math.abs(q.x - x) < 0.034 && Math.abs(q.y - y) < 0.034) z = Math.max(z, q.z); return z + 0.013; }, g = new THREE.Group(), KROKI = 14, dol = n.y - 0.33;
  for (const s of [-1, 1]) { const P: number[] = [], I: number[] = []; for (let i = 0; i <= KROKI; i++) { const t = i / KROKI, x = s * (0.072 * (1 - t) ** 0.8 + 0.004), y = n.y - 0.02 + (dol - n.y + 0.055) * t, w = 0.011, zz = Math.max(przod(x - w, y), przod(x + w, y)); P.push(x - w, y, zz, x + w, y, zz); if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); g.add(new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: barwa, roughness: 0.75, side: THREE.DoubleSide }))); }
  md.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).name) m.visible = false; }); // wstążka z pliku jest krótka i płaska — zostaje sam krążek
  jasnyMetal(md); md.position.set(0, dol, Math.max(przod(0, dol), przod(0, dol - 0.03), przod(0, dol + 0.03)) + 0.006); g.add(md); p.g.add(g); p.g.updateMatrixWorld(true); kl.attach(g); p.rig.korzen.userData.medal = { g, md, barwa, czas: 0 };
}
/** Medal zawieszony przy opuszczonych rękach: gdy ręce są już w górze, wstążka układa się na uniesionej koszulce od nowa (raz). */
function medalPoPozie(p: Postac, dt: number): void {
  const m = p.rig?.korzen.userData.medal as { g: THREE.Group; md: THREE.Object3D; barwa: THREE.ColorRepresentation; czas: number } | undefined; if (!m || m.czas > 0.9 || (m.czas += dt) <= 0.9) return;
  m.g.removeFromParent(); m.g.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && x.parent === m.g && x !== m.md) x.geometry.dispose(); }); medalNaSzyi(p, m.md, m.barwa); (p.rig!.korzen.userData.medal as { czas: number }).czas = 9;
}
/** Miejsca drużyny w zwartej grupie: dwa rzędy na stopniach za kapitanem (m; kapitan w 0,0). */
export const WYS_STOPNI = [0.18, 0.42] as const;
export function miejscaFety(ile: number): { x: number; y: number; z: number; obrot: number }[] {
  const przod = Math.min(6, Math.ceil(ile / 2)); return Array.from({ length: ile }, (_, i) => { const tyl = i >= przod, n = tyl ? ile - przod : przod, j = tyl ? i - przod : i, x = tyl ? (j - (n - 1) / 2) * 0.6 : (j < n / 2 ? -1 : 1) * (0.6 + (j < n / 2 ? Math.ceil(n / 2) - 1 - j : j - Math.ceil(n / 2)) * 0.58); return { x, y: WYS_STOPNI[tyl ? 1 : 0], z: (tyl ? -0.95 : -0.3) + Math.abs(x) * 0.12, obrot: -x * 0.14 }; });
}
/** Bramkarze rozdzieleni po grupie (indeksy miejscaFety): pierwszy w tylnym rzędzie z boku, drugi na przeciwnym końcu przodu — nie obok siebie i nie tuż przy kapitanie. */
export function rozstawBramkarzy<T>(L: T[], czyBr: (x: T) => boolean): T[] {
  const br = L.filter(czyBr), pole = L.filter((x) => !czyBr(x)), przod = Math.min(6, Math.ceil(L.length / 2)), miejsca = [...new Set([przod + 1, przod - 1, przod + Math.floor((L.length - przod) / 2), 0, L.length - 1])].filter((i) => i >= 0 && i < L.length), out: T[] = []; let b = 0, p = 0;
  const dla = new Set(miejsca.slice(0, br.length)); for (let i = 0; i < L.length; i++) out.push((dla.has(i) && b < br.length) || p >= pole.length ? br[b++] : pole[p++]); return out;
}
/** Konfetti: wąskie paski folii (12 × 45 mm) spadające i obracające się w locie. Zwraca krok klatki. */
export function konfettiPaski(scena: THREE.Object3D, barwy: THREE.ColorRepresentation[], n: number, o: { x: number; y: number; z: number; srodek?: [number, number] }): { siatka: THREE.InstancedMesh; krok: (t: number, dt: number) => void } {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.012, 0.045), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n), [sx, sz] = o.srodek ?? [0, 0], los = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), B = barwy.map((b) => new THREE.Color(b).multiplyScalar(0.8)), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { X[i] = (los(i, 1) - 0.5) * o.x; Y[i] = los(i, 2) * o.y; Z[i] = (los(i, 3) - 0.5) * o.z; m.setColorAt(i, B[i % B.length]); }
  const krok = (t: number, dt: number) => { for (let i = 0; i < n; i++) { Y[i] -= dt * (0.9 + los(i, 4) * 0.9); if (Y[i] < 0) Y[i] += o.y; d.position.set(sx + X[i] + Math.sin(t * 1.6 + i) * 0.16, Y[i], sz + Z[i] + Math.cos(t * 1.3 + i * 2) * 0.12); d.rotation.set(t * (3 + los(i, 5) * 6) + i, i * 2.4 + t * 1.5, t * (los(i, 6) - 0.5) * 5); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; };
  krok(0, 0); scena.add(m); return { siatka: m, krok };
}
