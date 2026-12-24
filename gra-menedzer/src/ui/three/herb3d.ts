// HERB 3D — jeden silnik bryły herbu dla KAŻDEGO klubu (polskiego, zagranicznego, z emblematem gry) i KAŻDEJ reprezentacji.
//
// Obraz: three/herb3dObraz.ts — ten sam wybór co herb w UI (<Herb>, <HerbKlubuNazwa>, <EmblematFederacji>).
// Bryła: sylwetka z kanału alfa obrazu (maska → zalane dziury → kontury „marching squares” → wygładzenie i uproszczenie) →
// THREE.ExtrudeGeometry z fazą (bevel): krawędź i tył z metalu (złoto/srebro, PBR), na przodzie (i z tyłu, czytelnie) kalkomania
// herbu z mapą normalnych (delikatne wytłoczenie rysunku) i lekkim połyskiem. Zasada gry „herb-tlo”: to bryła SAMEGO herbu —
// bez tła, medalionu, tarczy pod herbem i bez cienia; metalowy brzeg to tylko fazka wokół obrysu herbu (~1% szerokości).
// Zgodność: wyłącznie MeshStandardMaterial (bez onBeforeCompile / ShaderMaterial) — działa w WebGL i WebGPU (renderer/zgodnosc.ts).
// Brak mapy otoczenia w scenie → własna, lekka mapa studyjna (equirect z płótna, jedna na grę) dla połysku metalu.
// Wydajność: żadnego renderera ani kontekstu — herb trafia do sceny, która go pokazuje. Bryła powstaje LENIWIE (pierwsze użycie,
// kroki rozdzielone oddaniem wątku — bez długich zadań), z pamięcią na klub (geometria + tekstury współdzielone, licznik użyć);
// po zwolnieniu ostatniego użycia zasoby giną po kilku sekundach (dispose), chyba że scena zaraz użyje ich znowu.
//
// API (bez zależności od konkretnej sceny):
//   const h = utworzHerb3D(rodzic, { klub } | { nazwa, s?, kraj? } | { federacja: "POL" }, { rozmiar: 1.2, wariant: "zloty", obrot: 0.6 });
//   h.grupa.position.set(...);            // grupa jest od razu w scenie (pusta do czasu zbudowania bryły)
//   w pętli: h.klatka(dt);                 // obrót (obrot = rad/s) i delikatne kołysanie; bez tego herb stoi
//   await h.gotowy;                        // true — bryła wstawiona; false — brak herbu (np. wolny agent)
//   zwolnijHerb3D(h) / h.zwolnij();        // przy sprzątaniu sceny (PRZED sz.zwolnij(scena))
//   await podgrzejHerby3D([{ klub: a }, { klub: b }]);  // przygotowanie brył zawczasu (np. ekran ładowania meczu)
// Warianty: "zloty" (krawędź złota), "srebrny" (srebro), "plaski" (sama kalkomania bez bryły — plansze, tablice, belki).
//
// JAK UŻYĆ W MECZ3D (przebudowa — plan PKT1): na planszy herbów nad stadionem, przy wyjściu z tunelu, w prezentacji składów
// i przy „GOL!” na bandach LED — w ekranie ładowania `await podgrzejHerby3D([{ klub: gosp }, { klub: gosc }])`, potem
// `utworzHerb3D(grupaPlanszy, { klub: gosp }, { rozmiar: 3, wariant: "zloty", obrot: 0.5 })` (reprezentacje: `{ federacja: kod }`),
// h.klatka(dt) w pętli meczu, zwolnienie w sprzątaniu sceny. Tekstury tablic/belek 2D dalej z <Herb> — 3D tylko tam, gdzie widać bryłę.
import * as THREE from "three";
import { anizotropia4k, rozmiar4k, zrodlo4k } from "../jakosc4k/tekstury3d"; import { profilAktywny } from "../jakosc4k/profil"; // 2.1.18: tylko parametry jakości tekstur (fundament 4K)
import { obrazHerbu3D, zrodloHerbu3D, type CelHerbu3D } from "./herb3dObraz";
export type { CelHerbu3D } from "./herb3dObraz";

export type WariantHerbu3D = "zloty" | "srebrny" | "plaski";
export interface OpcjeHerbu3D {
  /** wysokość herbu w jednostkach sceny (domyślnie 1) */ rozmiar?: number;
  /** krawędź: złota / srebrna / bez bryły */ wariant?: WariantHerbu3D;
  /** prędkość obrotu wokół osi pionowej, rad/s (0 — stoi; obrót liczy klatka(dt)) */ obrot?: number;
  /** grubość bryły jako ułamek wysokości (domyślnie 0,07) */ grubosc?: number;
  /** mapa otoczenia (gdy scena ma własną — inaczej scena.environment albo studyjna mapa modułu) */ otoczenie?: THREE.Texture | null;
}
export interface Herb3D {
  grupa: THREE.Group;
  /** true — bryła w grupie; false — brak herbu / błąd */ gotowy: Promise<boolean>;
  klatka(dt: number): void;
  zwolnij(): void;
}

// ——— pamięć brył (na klucz herbu) ———
interface Zasob { geo: THREE.ExtrudeGeometry; plaska: THREE.PlaneGeometry; map: THREE.CanvasTexture; nmap: THREE.CanvasTexture; sil: THREE.CanvasTexture; skala: number; sx: number; sy: number; z0: number; z1: number; uzycia: number; zegar?: ReturnType<typeof setTimeout>; mat: Map<string, THREE.Material[]> }
const pamiec = new Map<string, Promise<Zasob | null>>();
const gotowe = new Map<string, Zasob>();
// Wyłącznie lokalny klucz pamięci, nigdy nie zapisujemy go w logach ani w stanie gry.
// Dwa różne obrazki PNG mogą mieć tę samą długość.
export function opisCelu(c: CelHerbu3D): string {
  if ("federacja" in c) return JSON.stringify(["fed", c.federacja.toUpperCase(), c.emblemat, c.barwy]);
  const z = zrodloHerbu3D(c);
  if (z.typ === "zasob" && z.klucz.startsWith("wlasny:")) return "png:" + z.zasob;
  if (z.typ === "emblemat") return z.klucz + ":" + (z.rok ?? "");
  return z.klucz;
}
const oddaj = () => new Promise<void>((ok) => setTimeout(ok, 0)); // oddanie wątku między krokami (bramka długich zadań)

const M = 160; // rozdzielczość maski konturu
/** Maska sylwetki: alfa > progu, poszerzona o 1 px (fazka wokół herbu), dziury zalane (bryła bez przestrzeli). */
function maska(c: HTMLCanvasElement): Uint8Array {
  const t = document.createElement("canvas"); t.width = t.height = M; const g = t.getContext("2d")!; g.drawImage(c, 0, 0, M, M);
  const d = g.getImageData(0, 0, M, M).data, a = new Uint8Array(M * M);
  for (let i = 0; i < M * M; i++) a[i] = d[i * 4 + 3] > 90 ? 1 : 0;
  const b = new Uint8Array(M * M); // poszerzenie 1 px (8-sąsiedztwo)
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    let v = 0; for (let dy = -1; dy <= 1 && !v; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < M && yy < M && a[yy * M + xx]) { v = 1; break; } }
    b[y * M + x] = v;
  }
  const tlo = new Uint8Array(M * M), stos: number[] = []; // zalanie tła od brzegu — co nieosiągalne, to wnętrze herbu
  for (let i = 0; i < M; i++) for (const p of [i, (M - 1) * M + i, i * M, i * M + M - 1]) if (!b[p] && !tlo[p]) { tlo[p] = 1; stos.push(p); }
  while (stos.length) { const p = stos.pop()!; const x = p % M, y = (p / M) | 0; for (const q of [x > 0 ? p - 1 : -1, x < M - 1 ? p + 1 : -1, y > 0 ? p - M : -1, y < M - 1 ? p + M : -1]) if (q >= 0 && !b[q] && !tlo[q]) { tlo[q] = 1; stos.push(q); } }
  // drobne wysepki (< 10 px) — odpadają (pył antyaliasingu)
  const out = new Uint8Array(M * M), lab = new Int32Array(M * M);
  for (let i = 0, n = 0; i < M * M; i++) {
    if (tlo[i] || lab[i]) continue; n++; const sk = [i], czl: number[] = []; lab[i] = n;
    while (sk.length) { const p = sk.pop()!; czl.push(p); const x = p % M, y = (p / M) | 0; for (const q of [x > 0 ? p - 1 : -1, x < M - 1 ? p + 1 : -1, y > 0 ? p - M : -1, y < M - 1 ? p + M : -1]) if (q >= 0 && !tlo[q] && !lab[q]) { lab[q] = n; sk.push(q); } }
    if (czl.length >= 10) for (const p of czl) out[p] = 1;
  }
  return out;
}

/** Kontury (marching squares na środkach krawędzi) → zamknięte pętle w układzie siatki maski. */
function kontury(m: Uint8Array): [number, number][][] {
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= M || y >= M ? 0 : m[y * M + x]);
  const nast = new Map<string, [string, [number, number]]>();
  const kl = (x: number, y: number) => `${x},${y}`;
  const odc = (a: [number, number], b: [number, number]) => { nast.set(kl(a[0], a[1]), [kl(b[0], b[1]), b]); };
  for (let y = -1; y < M; y++) for (let x = -1; x < M; x++) {
    // narożniki komórki: środki pikseli (x,y),(x+1,y),(x+1,y+1),(x,y+1)
    const s = v(x, y) * 8 + v(x + 1, y) * 4 + v(x + 1, y + 1) * 2 + v(x, y + 1);
    if (s === 0 || s === 15) continue;
    const G: [number, number] = [x + 1, y + 0.5], P: [number, number] = [x + 1.5, y + 1], D: [number, number] = [x + 1, y + 1.5], L: [number, number] = [x + 0.5, y + 1];
    // kierunek: wnętrze po lewej stronie odcinka (pętle zamknięte, jednoznaczne łączenie; siodła rozdzielone)
    switch (s) {
      case 1: odc(D, L); break; case 2: odc(P, D); break; case 3: odc(P, L); break; case 4: odc(G, P); break;
      case 5: odc(G, L); odc(P, D); break; case 6: odc(G, D); break; case 7: odc(G, L); break; case 8: odc(L, G); break;
      case 9: odc(D, G); break; case 10: odc(L, G); odc(D, P); break; case 11: odc(P, G); break; case 12: odc(L, P); break;
      case 13: odc(D, P); break; case 14: odc(L, D); break;
    }
  }
  const petle: [number, number][][] = [], odw = new Set<string>();
  for (const [start] of nast) {
    if (odw.has(start)) continue;
    const p: [number, number][] = []; let k = start;
    for (let i = 0; i < 20000; i++) { if (odw.has(k)) break; odw.add(k); const n = nast.get(k); if (!n) break; p.push(n[1]); k = n[0]; }
    if (p.length >= 8) petle.push(p);
  }
  return petle;
}
/** Wygładzenie (Chaikin) i uproszczenie (Ramer–Douglas–Peucker) pętli. */
function wygladz(p: [number, number][], n = 2): [number, number][] {
  let q = p;
  for (let k = 0; k < n; k++) { const r: [number, number][] = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q = r; }
  return q;
}
function uprosc(p: [number, number][], eps: number): [number, number][] {
  const rdp = (a: number, b: number, wy: number[]) => {
    let mx = 0, mi = -1; const [x1, y1] = p[a], [x2, y2] = p[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * p[i][0] - dx * p[i][1] + x2 * y1 - y2 * x1) / L; if (d > mx) { mx = d; mi = i; } }
    if (mx > eps && mi > 0) { rdp(a, mi, wy); wy.push(mi); rdp(mi, b, wy); }
  };
  const pol = Math.floor(p.length / 2), wy: number[] = [0]; rdp(0, pol, wy); wy.push(pol); rdp(pol, p.length - 1, wy); wy.push(p.length - 1);
  return [...new Set(wy)].sort((a, b) => a - b).map((i) => p[i]);
}

/** Mapa normalnych z jasności i alfy obrazu (Sobel) — delikatne wytłoczenie rysunku herbu. */
function mapaNormalnych(c: HTMLCanvasElement, N = 256): HTMLCanvasElement {
  const t = document.createElement("canvas"); t.width = t.height = N; const g = t.getContext("2d")!; g.drawImage(c, 0, 0, N, N);
  const src = g.getImageData(0, 0, N, N).data, wys = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) wys[i] = (src[i * 4 + 3] / 255) * (0.7 + 0.3 * ((src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255));
  const H = (x: number, y: number) => wys[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
  const d = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1);
    const dy = H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1);
    let nx = -dx * 1.6, ny = dy * 1.6, nz = 1; const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n;
    const i = (y * N + x) * 4; d.data[i] = (nx * 0.5 + 0.5) * 255; d.data[i + 1] = (ny * 0.5 + 0.5) * 255; d.data[i + 2] = (nz * 0.5 + 0.5) * 255; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return t;
}

// lekka mapa studyjna (equirect z płótna) — połysk metalu, gdy scena nie ma własnego otoczenia; jedna na grę
let studio: THREE.CanvasTexture | null = null;
function mapaStudia(): THREE.Texture {
  if (studio) return studio;
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#fdfcf8"); gr.addColorStop(0.3, "#b9bcc4"); gr.addColorStop(0.52, "#4a4d55"); gr.addColorStop(0.62, "#24262b"); gr.addColorStop(1, "#0e0f12");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "rgba(255,255,255,0.95)"; for (const x of [30, 118, 196]) g.fillRect(x, 26, 26, 30); // softboksy
  g.fillStyle = "rgba(255,244,220,0.6)"; g.fillRect(0, 60, 256, 4);
  studio = new THREE.CanvasTexture(c); studio.mapping = THREE.EquirectangularReflectionMapping; studio.colorSpace = THREE.SRGBColorSpace;
  return studio;
}

async function zbuduj(cel: CelHerbu3D): Promise<Zasob | null> {
  const o = await obrazHerbu3D(cel, profilAktywny().profil === "ultra" ? zrodlo4k() : rozmiar4k(512), 0.9); if (!o) return null;
  await oddaj();
  const m = maska(o.plotno);
  await oddaj();
  const petle = kontury(m).map((p) => uprosc(wygladz(p, 2), 0.35)).filter((p) => p.length >= 4);
  if (!petle.length) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of petle) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // układ „płótna”: kwadrat płótna = [-0.5, 0.5]², y w górę; skala → wysokość herbu = 1
  const u = (x: number) => x / M - 0.5, w = (y: number) => 0.5 - y / M;
  const ksztalty = petle.map((p) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(u(x), w(y)) : s.moveTo(u(x), w(y)))); s.closePath(); return s; });
  const wys = (y1 - y0) / M;
  const geo = new THREE.ExtrudeGeometry(ksztalty, { depth: 0.035 * wys, bevelEnabled: true, bevelThickness: 0.018 * wys, bevelSize: 0.011 * wys, bevelSegments: 3, curveSegments: 4, steps: 1 });
  geo.computeBoundingBox(); const bb = geo.boundingBox!;
  await oddaj();
  const n = mapaNormalnych(o.plotno, profilAktywny().profil === "ultra" ? zrodlo4k() / 2 : rozmiar4k(256));
  const map = new THREE.CanvasTexture(o.plotno); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.max(4, anizotropia4k());
  const nmap = new THREE.CanvasTexture(n);
  // sylwetka (biała na czarnym — alphaMap czyta kanał zielony) dla rewersu
  const sc = document.createElement("canvas"); sc.width = sc.height = 256; const sg = sc.getContext("2d")!;
  sg.drawImage(o.plotno, 0, 0, 256, 256); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#fff"; sg.fillRect(0, 0, 256, 256);
  sg.globalCompositeOperation = "destination-over"; sg.fillStyle = "#000"; sg.fillRect(0, 0, 256, 256);
  const sil = new THREE.CanvasTexture(sc);
  return { geo, plaska: new THREE.PlaneGeometry(1, 1), map, nmap, sil, skala: 1 / Math.max(wys, 0.05), sx: u((x0 + x1) / 2), sy: w((y0 + y1) / 2), z0: bb.min.z, z1: bb.max.z, uzycia: 0, mat: new Map() };
}

/** Zasób herbu (z pamięci albo zbudowany). */
function zasob(cel: CelHerbu3D): Promise<Zasob | null> {
  const k = opisCelu(cel);
  const czeka = pamiec.get(k);
  if (czeka) return czeka;
  const p = zbuduj(cel).catch(() => null).then((z) => {
    if (z) gotowe.set(k, z);
    else pamiec.delete(k);
    return z;
  });
  pamiec.set(k, p);
  return p;
}

const KOLOR_METALU: Record<Exclude<WariantHerbu3D, "plaski">, number> = { zloty: 0xd9b45c, srebrny: 0xd3d7de };
function materialy(z: Zasob, wariant: WariantHerbu3D, env: THREE.Texture | null): THREE.Material[] {
  const k = `${wariant}|${env?.uuid ?? ""}`; const b = z.mat.get(k); if (b) return b;
  const envMap = env ?? mapaStudia();
  const kalk = new THREE.MeshStandardMaterial({ map: z.map, normalMap: z.nmap, normalScale: new THREE.Vector2(0.7, 0.7), alphaTest: 0.5, metalness: 0.12, roughness: 0.38, envMap, envMapIntensity: 0.55,
    emissive: 0xffffff, emissiveMap: z.map, emissiveIntensity: 0.22 }); // emisja: herb czytelny także w ciemnej scenie
  const metal = new THREE.MeshStandardMaterial({ color: KOLOR_METALU[wariant === "srebrny" ? "srebrny" : "zloty"], metalness: 1, roughness: 0.3, envMap, envMapIntensity: 1.1 });
  // rewers: metal z wytłoczonym (lustrzanym, jak na odwrocie bitego medalu) rysunkiem herbu — tył widziany przy obrocie
  const rewers = new THREE.MeshStandardMaterial({ color: metal.color, metalness: 1, roughness: 0.36, envMap, envMapIntensity: 1, alphaMap: z.sil, alphaTest: 0.5, normalMap: z.nmap, normalScale: new THREE.Vector2(1.4, 1.4), side: THREE.BackSide });
  for (const m of [kalk, metal, rewers]) m.userData.herb3d = true;
  const r = [kalk, metal, rewers]; z.mat.set(k, r); return r;
}

function scenaObiektu(o: THREE.Object3D | null): THREE.Scene | null { let x = o; while (x) { if ((x as THREE.Scene).isScene) return x as THREE.Scene; x = x.parent; } return null; }

/** Herb 3D w `rodzic` (scena/grupa; null — dodasz grupę sam). Zwraca od razu; bryła dochodzi, gdy gotowa (h.gotowy). */
export function utworzHerb3D(rodzic: THREE.Object3D | null, cel: CelHerbu3D, opcje: OpcjeHerbu3D = {}): Herb3D {
  const grupa = new THREE.Group(); grupa.name = "herb3d"; rodzic?.add(grupa);
  const wnetrze = new THREE.Group(); grupa.add(wnetrze);
  const wariant = opcje.wariant ?? "zloty", rozm = opcje.rozmiar ?? 1;
  let z: Zasob | null = null, zywy = true, t = Math.random() * 6;
  const gotowy = (typeof document === "undefined" ? Promise.resolve(null) : zasob(cel)).then((zz) => {
    if (!zz || !zywy) return false;
    z = zz; z.uzycia++; if (z.zegar) { clearTimeout(z.zegar); z.zegar = undefined; }
    const env = opcje.otoczenie ?? scenaObiektu(grupa)?.environment ?? null;
    const [kalk, metal, rewers] = materialy(z, wariant, env);
    const gr = (opcje.grubosc ?? 0.07) / 0.071; // domyślna grubość bryły ≈ 0,071 wysokości (depth + 2 × bevel)
    // układ płótna przesunięty tak, by środek herbu (x, y) i środek grubości (z) były w (0,0,0) — oś obrotu przez środek bryły
    const srodek = new THREE.Group(); srodek.position.set(-z.sx, -z.sy, wariant === "plaski" ? 0 : -((z.z0 + z.z1) / 2) * gr); wnetrze.add(srodek);
    const przod = new THREE.Mesh(z.plaska, kalk); przod.position.z = wariant === "plaski" ? 0 : z.z1 * gr + 0.002; srodek.add(przod);
    if (wariant === "plaski") { const tyl = new THREE.Mesh(z.plaska, kalk); tyl.rotation.y = Math.PI; tyl.position.set(2 * z.sx, 0, -0.001); srodek.add(tyl); } // tył czytelny (nie lustrzany), środek herbu w osi
    else {
      const bryla = new THREE.Mesh(z.geo, metal); bryla.scale.z = gr; srodek.add(bryla);
      const tyl = new THREE.Mesh(z.plaska, rewers); tyl.position.z = z.z0 * gr - 0.002; srodek.add(tyl);
    }
    wnetrze.scale.setScalar(z.skala * rozm);
    return true;
  });
  const h: Herb3D = {
    grupa, gotowy,
    klatka(dt: number) { t += dt; if (opcje.obrot) wnetrze.rotation.y += dt * opcje.obrot; else wnetrze.rotation.y = Math.sin(t * 0.6) * 0.18; wnetrze.position.y = Math.sin(t * 1.1) * 0.015 * rozm; },
    zwolnij() {
      if (!zywy) return; zywy = false; grupa.removeFromParent();
      const zz = z; z = null; if (!zz) return;
      zz.uzycia--; if (zz.uzycia <= 0) zz.zegar = setTimeout(() => { if (zz.uzycia <= 0) zniszcz(zz); }, 5000);
    },
  };
  return h;
}
export const zwolnijHerb3D = (h: Herb3D | null | undefined): void => h?.zwolnij();

function zniszcz(z: Zasob) {
  for (const [k, v] of gotowe) if (v === z) { gotowe.delete(k); pamiec.delete(k); }
  z.geo.dispose(); z.plaska.dispose(); z.map.dispose(); z.nmap.dispose(); z.sil.dispose(); for (const l of z.mat.values()) for (const m of l) m.dispose(); z.mat.clear();
}

/** Przygotowanie brył zawczasu (ekran ładowania): obraz, kontur, geometria i tekstury trafiają do pamięci; zwolnią się same
 *  po kilku sekundach od ostatniego użycia — więc podgrzewaj tuż przed sceną. */
export async function podgrzejHerby3D(cele: CelHerbu3D[]): Promise<void> {
  for (const c of cele) { await zasob(c); await oddaj(); }
  // podgrzane, ale nieużyte — po 20 s nikomu niepotrzebne
  for (const c of cele) { const z = gotowe.get(opisCelu(c)); if (z && z.uzycia <= 0 && !z.zegar) z.zegar = setTimeout(() => { if (z.uzycia <= 0) zniszcz(z); }, 20000); }
}

/** Stan pamięci (diagnostyka / testy). */
export const pamiecHerbow3D = () => ({ bryly: gotowe.size, uzycia: [...gotowe.values()].reduce((a, z) => a + z.uzycia, 0) });
