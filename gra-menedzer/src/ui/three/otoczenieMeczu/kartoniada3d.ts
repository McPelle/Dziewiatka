// 2.2.0: kartoniada z ludzi — każdy widz w młynie trzyma nad głową jeden karton, kolor wynika z jego miejsca (dawniej: jedna sztywna plansza nad sektorem).
// Puste miejsca i kilka osób, które nie podniosły kartonu, zostają dziurami. MODEL (bez źródła): karton 50 × 70 cm, 1,5% osób nie podnosi, podnoszenie 1,2 s z przesunięciem.
import * as THREE from "three";
import type { WarstwaOprawy } from "../../../engine/generatorKibicow/typy";
import { poleKadry } from "../../../engine/trybunyKibicow/wzoryKadry";
import { pozaTrzymania } from "../srodkiPirotechniczne3d";
import { maskaKartonow } from "../zasoby/oprawaRender";
import { rzadSektora, type Miejsce } from "./plotnaMlyna";

export const KARTON_M = [0.5, 0.7] as const;
/** Miejsca jednego poziomu trybuny (od dołu do pierwszej przerwy w wysokości), najwyżej `szer` metrów wokół środka, z położeniem w obrazie 0…1 (lewo → prawo i góra → dół, patrząc z boiska). */
export function polaKartonow(miejsca: Miejsce[], r: { osX: boolean; zn: number }, szer: number): { m: Miejsce; u: number; v: number; /** szerokość obrazu w metrach */ sz: number }[] {
  const y = [...new Set(miejsca.map((m) => Math.round(m.y * 5) / 5))].sort((a, b) => a - b); let gora = y[0] ?? 0; for (const q of y) { if (q - gora > 1.6) break; gora = q; }
  const l = miejsca.filter((m) => m.y <= gora + 0.15), t = (m: Miejsce) => (r.osX ? m.z : m.x); if (!l.length) return [];
  const a = l.reduce((q, m) => Math.min(q, t(m)), 1e9), b = l.reduce((q, m) => Math.max(q, t(m)), -1e9), sr = (a + b) / 2, W = Math.min(szer, b - a) + 0.5, d = l.reduce((q, m) => Math.min(q, m.y), 1e9), H = Math.max(0.5, gora - d), kier = r.osX ? (r.zn < 0 ? -1 : 1) : r.zn < 0 ? 1 : -1;
  return l.map((m) => ({ m, u: 0.5 + (kier * (t(m) - sr)) / W, v: 1 - (m.y - d) / H, sz: W })).filter((q) => q.u >= 0 && q.u <= 1);
}
/** Przedziały wzdłuż trybuny (w metrach od środka, lewo → prawo), w których kolumny miejsc są pełne: bez schodów i bez wejść na trybunę (pion bez ludzi przez co najmniej 4 rzędy z rzędu). */
export function przedzialyKolumn(P: { x: number; y: number }[]): [number, number][] {
  if (!P.length) return []; const KR = 0.25, a = P.reduce((q, m) => Math.min(q, m.x), 1e9), b = P.reduce((q, m) => Math.max(q, m.x), -1e9), rz = [...new Set(P.map((q) => Math.round(q.y * 4)))].sort((u, v) => u - v), nr = new Map(rz.map((q, i) => [q, i])), n = Math.ceil((b - a) / KR) + 1, T = Array.from({ length: n }, () => new Uint8Array(rz.length));
  for (const m of P) { const w = nr.get(Math.round(m.y * 4))!, k = (m.x - a) / KR; for (let i = Math.max(0, Math.ceil(k - 1.5)); i <= Math.min(n - 1, Math.floor(k + 1.5)); i++) T[i][w] = 1; }
  const prog = Math.min(4, Math.ceil(rz.length * 0.5)), w: [number, number][] = []; let od = -1; for (let i = 0; i <= n; i++) { let naj = 0, t = 0; if (i < n) for (const q of T[i]) { t = q ? 0 : t + 1; naj = Math.max(naj, t); } const dobra = i < n && naj < prog; if (dobra && od < 0) od = i; if (!dobra && od >= 0) { if ((i - od) * KR > 1) w.push([a + od * KR - 0.25, a + (i - 1) * KR + 0.25]); od = -1; } }
  return w;
}
/** Wysokość napisu: cały sektor albo tylko rzędy nad wejściami na trybunę — tam, gdzie litery wychodzą szersze i nie są ścieśnione. `y` = wysokość miejsca. */
export function pasLiter(tekst: string, P: { x: number; y: number }[]): { litery: { z: string; od: number; do: number }[]; y0: number } | null {
  const rz = [...new Set(P.map((q) => Math.round(q.y * 4) / 4))].sort((a, b) => a - b), n = rz.length; let ost = -1, naj: { litery: { z: string; od: number; do: number }[]; y0: number } | null = null, pkt = 0;
  for (let i = 0; i <= n - 7; i++) { const pas = P.filter((q) => q.y >= rz[i] - 0.13), prz = przedzialyKolumn(pas), suma = prz.length; if (i && suma >= ost) continue; ost = suma; const wys = (n - i) * 0.8, l = ulozLitery(tekst, prz, 2, wys * 0.75); if (!l) continue; const w = l.reduce((q, z) => q + (z.do - z.od) / waska(z.z), 0) / l.length, oc = Math.min(w, wys * 0.6); if (oc > pkt) { pkt = oc; naj = { litery: l, y0: rz[i] - 0.13 }; } }
  return naj;
}
const waska = (z: string) => (/[IJŁ1!.,-]/.test(z) ? (/[Ł]/.test(z) ? 0.9 : 0.55) : /[MW]/.test(z) ? 1.2 : 1);
/** Rozkłada hasło na pełne kolumny: żadna litera nie leży na schodach ani na wejściu, a odstęp między słowami jest wyraźnie większy niż przejście w środku słowa. null = nie mieści się czytelnie. */
export function ulozLitery(tekst: string, prz: [number, number][], minSzer = 2, maxSzer = 9): { z: string; od: number; do: number }[] | null {
  if (!prz.length) return null; const L = prz[0][0], R = prz[prz.length - 1][1], slowa = tekst.toUpperCase().split(/\s+/).filter(Boolean), maxPrz = prz.slice(1).reduce((q, p, i) => Math.max(q, Math.min(3, p[0] - prz[i][1])), 0);
  const uloz = (w: number, st: number) => { const l: { z: string; od: number; do: number }[] = []; let x = st; for (let s = 0; s < slowa.length; s++) { if (s) x += maxPrz + w * 0.8; for (const z of slowa[s]) { const sz = w * waska(z); let ok = false; for (const [a, b] of prz) { const p = Math.max(x, a); if (p + sz <= b + 0.01) { l.push({ z, od: p, do: p + sz }); x = p + sz + w * 0.16; ok = true; break; } } if (!ok) return null; } } return l; };
  let naj: ReturnType<typeof uloz> = null, bl = 1e9; for (let w = Math.min(maxSzer, (R - L) / 2); w >= minSzer; w -= 0.1) for (let st = L; st < R; st += 0.5) { const l = uloz(w, st); if (!l) break; /* litery słowa blisko siebie, boki równe; za duża dziura w słowie = inny rozstaw albo mniejsze litery */ let b = Math.abs(l[0].od - L - (R - l[l.length - 1].do)) * 0.5, i = 0, wn = 0, mie = 1e9; for (const s of slowa) { for (let q = 1; q < s.length; q++) { const o = l[i + q].od - l[i + q - 1].do; wn = Math.max(wn, o); b += ((o - w * 0.16) / w) * 2; } i += s.length; if (i < l.length) mie = Math.min(mie, l[i].od - l[i - 1].do); } if (wn > maxPrz + w * 0.35 || wn > mie * 0.72) continue; b -= w * 7; if (b < bl) { bl = b; naj = l; } }
  return naj;
}
export interface Kartoniada3D { obiekt: THREE.InstancedMesh; ile: number; /** podnoszenie i opuszczanie */ krok: (dt: number, pokaz: boolean) => void }
export function kartoniada(cel: THREE.Object3D, stadion: THREE.Object3D, DL: number, SZ: number, w: Extract<WarstwaOprawy, { typ: "kartony" }>, szer: number, ziarno: number): Kartoniada3D | null {
  const r = rzadSektora(stadion, false, DL, SZ); if (!r) return null; const P = polaKartonow(r.miejsca, r, szer), kto = P.filter((_, i) => (Math.imul(i + 1, 2654435761) ^ ziarno) >>> 0 > 0.015 * 4294967296); if (kto.length < 40) return null;
  const rzedy = new Set(P.map((q) => Math.round(q.m.y * 4))).size, kol = Math.max(24, Math.round(Math.min(szer, 96) / 0.5)), wie = Math.max(8, Math.min(30, rzedy)), maska0 = maskaKartonow(w.wzor, kol, wie, w.tekst, true);
  const W = P.length ? P.reduce((q, m) => Math.max(q, m.sz), 0) : szer, pas = w.tekst && (w.wzor === "napis" || w.wzor === "liczba") ? pasLiter(w.tekst, P.map((q) => ({ x: (q.u - 0.5) * W, y: q.m.y })).filter((q) => Math.abs(q.x) < W * 0.45)) : null, yG = P.reduce((q, m) => Math.max(q, m.m.y), -1e9), maski = pas?.litery.map((q) => { const k = Math.max(6, Math.round((q.do - q.od) / 0.25)); return { ...q, k, f: maskaKartonow("napis", k, wie * 2, q.z, 0.93) }; });
  const maska = (u: number, v: number, y: number) => napis(u, v, y) !== (w.pole !== undefined && poleKadry(w.pole, u, v, Math.max(1, W / Math.max(4, rzedy * 0.8)))) /* tło dwóch barw, litery w odwrotnej */;
  const napis = (u: number, v0: number, y: number) => { const v = pas ? (yG - y) / Math.max(0.5, yG - pas.y0) : v0; if (pas && v > 1) return false; if (!maski) return maska0(Math.min(kol - 1, Math.floor(u * kol)), Math.min(wie - 1, Math.floor(v * wie))); const x = (u - 0.5) * W, q = maski.find((z) => x >= z.od && x <= z.do); return !!q && q.f(Math.min(q.k - 1, Math.floor(((x - q.od) / (q.do - q.od)) * q.k)), Math.max(0, Math.min(wie * 2 - 1, Math.floor(v * wie * 2)))); };
  const g = new THREE.PlaneGeometry(KARTON_M[0], KARTON_M[1]), faza = new Float32Array(kto.length), mt = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xf4f4f4 }), im = new THREE.InstancedMesh(g, mt, kto.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), V = new THREE.Vector3(), J = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  kto.forEach(({ m, u, v }, i) => { const h = (n: number) => ((Math.imul(i * 7 + n, 2246822507) ^ ziarno) >>> 0) / 4294967296; E.set(-0.42 + (h(1) - 0.5) * 0.16, m.yaw, (h(2) - 0.5) * 0.12); Q.setFromEuler(E); V.set(m.x + Math.sin(m.yaw) * 0.3, m.y + 1.52 + (h(3) - 0.5) * 0.08, m.z + Math.cos(m.yaw) * 0.3); im.setMatrixAt(i, M.compose(V, Q, J));
    im.setColorAt(i, c.set(maska(u, v, m.y) ? w.kolory[1] ?? "#ffffff" : w.kolory[0]).multiplyScalar(0.94 + h(4) * 0.1)); faza[i] = Math.abs(u - 0.5) * 0.9 + h(5) * 0.5; });
  g.setAttribute("aFaza", new THREE.InstancedBufferAttribute(faza, 1)); const uPod = { value: 0 };
  mt.onBeforeCompile = (sh) => { sh.uniforms.uPod = uPod; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFaza; uniform float uPod;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat pod = smoothstep(aFaza, aFaza + 1.2, uPod); transformed *= step(0.02, pod); transformed.y -= (1.0 - pod) * 0.75;"); }; mt.customProgramCacheKey = () => "kartoniadaTlumu";
  im.name = "kartoniadaTlumu"; im.visible = false; im.frustumCulled = false; cel.add(im); let trzyma = false; const ludzie = kto.map((q) => q.m);
  return { obiekt: im, ile: kto.length, krok: (dt, pokaz) => { uPod.value = Math.max(0, Math.min(3, uPod.value + (pokaz ? dt : -dt))); im.visible = uPod.value > 0; if (trzyma !== im.visible) { trzyma = im.visible; pozaTrzymania(stadion, ludzie, trzyma); } } };
}
