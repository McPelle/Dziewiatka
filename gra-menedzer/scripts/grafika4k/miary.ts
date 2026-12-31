// Miary ciała postaci 3D wobec prawdziwych pomiarów (ANSUR II: 4082 mężczyzn i 1986 kobiet, dane publiczne; obwody piłkarzy — Petri i in. 2024, Serie A).
//   npx tsx scripts/grafika4k/miary.ts [--surowe]      WYNIK OK / BŁĄD, kod wyjścia 0 / 1
// Każda szerokość i obwód to funkcja wzrostu i wagi (engine/miaryCiala.ts); postać mierzona jest z siatki po skórowaniu: przekrój płaszczyzną, obwód otoczki (jak taśma krawiecka).
import * as THREE from "three";
import { poSkorowaniu } from "../ubior/test_przyleganie";
import { budowaOsoby } from "../../src/engine/budowa";
import { celMiar, type MiaryCiala } from "../../src/engine/miaryCiala";

type Bryla = { P: Float32Array; I: ArrayLike<number>; K: string[] };
const v3 = () => new THREE.Vector3();
function bryla(m: THREE.SkinnedMesh, poz?: THREE.BufferAttribute): Bryla {
  const g0 = m.geometry, P0 = g0.getAttribute("position"); if (poz) { m.geometry = g0.clone(); m.geometry.setAttribute("position", poz); m.geometry.morphAttributes = g0.morphAttributes; }
  const P = poSkorowaniu(m), J = g0.getAttribute("skinIndex"), W = g0.getAttribute("skinWeight"), n = m.skeleton.bones.map((b) => b.name), K: string[] = []; const M = m.matrixWorld, v = v3();
  for (let i = 0; i < P0.count; i++) { let b = 0, w = -1; for (let c = 0; c < 4; c++) if (W.getComponent(i, c) > w) { w = W.getComponent(i, c); b = J.getComponent(i, c); } K.push(n[b]); v.fromArray(P, i * 3).applyMatrix4(M); P.set([v.x, v.y, v.z], i * 3); }
  m.geometry = g0; return { P, I: g0.index!.array, K };
}
/** Punkty przecięcia siatki płaszczyzną (o, n) w układzie (a, b) płaszczyzny. */
function przekroj(B: Bryla[], o: THREE.Vector3, n: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, czy: (k: string) => boolean, maxR = 9): [number, number][] {
  const w: [number, number][] = [], p = v3(), q = v3();
  for (const { P, I, K } of B) for (let t = 0; t + 2 < I.length; t += 3) for (let e = 0; e < 3; e++) { const i = I[t + e], j = I[t + (e + 1) % 3]; if (!czy(K[i]) && !czy(K[j])) continue; p.fromArray(P, i * 3).sub(o); q.fromArray(P, j * 3).sub(o); const d0 = p.dot(n), d1 = q.dot(n); if (d0 * d1 >= 0) continue; p.lerp(q, d0 / (d0 - d1)); const x = p.dot(a), y = p.dot(b); if (Math.hypot(x, y) < maxR) w.push([x, y]); }
  return w;
}
/** Obwód otoczki wypukłej (taśma nie wchodzi we wklęsłości). */
function obwod(w: [number, number][]): number {
  if (w.length < 6) return NaN; { const x = w.reduce((a, p) => a + p[0], 0) / w.length, y = w.reduce((a, p) => a + p[1], 0) / w.length; if (new Set(w.map((p) => Math.floor(((Math.atan2(p[1] - y, p[0] - x) + Math.PI) / (2 * Math.PI)) * 9.999))).size < 9) return NaN; } /* przekrój niepełny (skóra schowana pod getrem) */ const s = [...w].sort((a, b) => a[0] - b[0] || a[1] - b[1]), kr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), pol = (L: [number, number][]) => { const h: [number, number][] = []; for (const p of L) { while (h.length > 1 && kr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const h = [...pol(s), ...pol([...s].reverse())]; let o = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length]; o += Math.hypot(p[0] - q[0], p[1] - q[1]); }); return o;
}
const rozp = (w: [number, number][], c: 0 | 1) => (w.length ? Math.max(...w.map((p) => p[c])) - Math.min(...w.map((p) => p[c])) : NaN);
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** Miary osoby [cm]. Tułów: siatka koszulki i spodenek sprzed luzu, zmniejszona o odstęp od skóry (ODST). */
const ODST = 0.0105, ODST_SP = 0.0125;
export function zmierz(p: { g: THREE.Object3D; rig?: { korzen: THREE.Object3D; kosci?: Record<string, THREE.Object3D> } }): Partial<MiaryCiala> & { korona: number } {
  p.g.updateMatrixWorld(true); const M = new Map<string, THREE.SkinnedMesh>(), kosci = new Map<string, THREE.Vector3>(); p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && !M.has(String(m.userData.czesc))) M.set(String(m.userData.czesc), m); if ((o as THREE.Bone).isBone) kosci.set(o.name, new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)); });
  const k = (n: string) => kosci.get(n)!, sk = [bryla(M.get("Skora")!)], tk = (n: string) => { const m = M.get(n); if (!m) return null; const g0 = m.geometry, baza = (m.userData.geoBaza as THREE.BufferGeometry | undefined) ?? g0; m.geometry = baza; const b = bryla(m, baza.userData.przedLuzem as THREE.BufferAttribute | undefined); m.geometry = g0; return b; }, ko = tk("Koszulka"), sp = tk("Spodenki"), pr = [bryla(M.get("Przedramie")!)], lj = M.get("Lajkry") ? [bryla(M.get("Lajkry")!)] : sk, wyn: Record<string, number> = {};
  const wzdluz = (a: THREE.Vector3, b: THREE.Vector3, t0: number, t1: number, B: Bryla[], czy: (n: string) => boolean, f: "max" | "min" | "sr", odst = 0): number => { const T = b.clone().sub(a), l = T.length(); T.normalize(); const e1 = Z.clone().addScaledVector(T, -T.z).normalize(), e2 = v3().crossVectors(T, e1), O: number[] = []; for (let i = 0; i <= 8; i++) { const w = obwod(przekroj(B, a.clone().addScaledVector(T, l * (t0 + ((t1 - t0) * i) / 8)), T, e1, e2, czy, 0.16)); if (!Number.isNaN(w)) O.push(w - 2 * Math.PI * odst); } return O.length ? (f === "max" ? Math.max(...O) : f === "min" ? Math.min(...O) : O.reduce((x, y) => x + y, 0) / O.length) : NaN; };
  const poziom = (y: number, B: Bryla[], czy: (n: string) => boolean) => przekroj(B, new THREE.Vector3(0, y, 0), Y, X, Z, czy);
  const l = (n: string) => n.endsWith("_l"), noga = (n: string) => /thigh_l|calf_l|foot_l/.test(n), reka = (n: string) => /upperarm_l|lowerarm_l|hand_l|clavicle_l/.test(n), tors = (n: string) => /spine|pelvis|clavicle/.test(n); void l;
  wyn.udo = wzdluz(k("thigh_l"), k("calf_l"), 0.5, 0.52, lj, noga, "sr", 0.002); wyn.udoGora = sp ? wzdluz(k("thigh_l"), k("calf_l"), 0.24, 0.3, [sp], (n) => /thigh_l/.test(n), "max", ODST_SP) : NaN; wyn.lydka = wzdluz(k("calf_l"), k("foot_l"), 0.15, 0.5, sk, noga, "max"); wyn.kostka = wzdluz(k("calf_l"), k("foot_l"), 0.72, 0.9, sk, noga, "min");
  wyn.ramie = wzdluz(k("upperarm_l"), k("lowerarm_l"), 0.6, 0.72, pr, reka, "max"); wyn.przedramie = wzdluz(k("lowerarm_l"), k("hand_l"), 0.1, 0.4, pr, reka, "max"); wyn.nadgarstek = wzdluz(k("lowerarm_l"), k("hand_l"), 0.8, 0.95, pr, reka, "min");
  const gl = k("head"); wyn.szyja = wzdluz(k("neck_01"), gl, 0.35, 0.95, sk, (n) => /neck|head/.test(n), "min");
  if (ko) { const yB = k("upperarm_l").y; let bd = 0; for (let y = yB - 0.12; y < yB + 0.02; y += 0.01) bd = Math.max(bd, rozp(poziom(y, [...sk, ko], (n) => /spine|clavicle|upperarm/.test(n)), 0)); wyn.barki = bd - 2 * ODST; const H = gl.y, kl = (y: number) => poziom(y, [ko], tors); const yK = yB - 0.13 * (H / 1.6); wyn.klatka = obwod(kl(yK)) - 2 * Math.PI * ODST; wyn.klatkaS = rozp(kl(yK), 0) - 2 * ODST; wyn.klatkaG = rozp(kl(yK), 1) - 2 * ODST; const yP = (k("thigh_l").y + 0.115 * (H / 1.6)); wyn.pas = obwod(kl(yP)) - 2 * Math.PI * ODST; wyn.pasS = rozp(kl(yP), 0) - 2 * ODST; wyn.pasG = rozp(kl(yP), 1) - 2 * ODST; }
  if (sp) { let b = 0, g = 0, o = 0; for (let y = k("thigh_l").y - 0.1; y < k("thigh_l").y + 0.05; y += 0.01) { const w = poziom(y, [sp], (n) => /pelvis|thigh|spine/.test(n)); if (w.length < 20) continue; b = Math.max(b, rozp(w, 0)); g = Math.max(g, rozp(w, 1)); o = Math.max(o, obwod(w)); } wyn.biodra = o - 2 * Math.PI * ODST_SP; wyn.biodraS = b - 2 * ODST_SP; wyn.biodraG = g - 2 * ODST_SP; }
  // głowa: szerokość nad uszami, długość od gładzizny czoła do potylicy, broda–czubek (skóra, bez włosów); broda = najniższy punkt przodu żuchwy, nie podgardle
  const S = sk[0], G: number[] = []; S.K.forEach((n, i) => { if (n === "head") G.push(i); }); const top = Math.max(...G.map((i) => S.P[i * 3 + 1])), sr = G.filter((i) => Math.abs(S.P[i * 3] - gl.x) < 0.012), nos = Math.max(...sr.map((i) => S.P[i * 3 + 2])), bro = Math.min(...sr.filter((i) => S.P[i * 3 + 2] > nos - 0.044).map((i) => S.P[i * 3 + 1]));
  wyn.glowaW = top - bro; const h = top - bro; let gs = 0, gd = 0; for (let t = 0.24; t < 0.4; t += 0.02) { const w = poziom(top - t * h, sk, (n) => n === "head"); if (t < 0.37) gs = Math.max(gs, rozp(w, 0)); gd = Math.max(gd, rozp(w, 1)); } wyn.glowaS = gs; wyn.glowaD = gd;
  for (const n of Object.keys(wyn)) wyn[n] *= 100; return { ...(wyn as unknown as Partial<MiaryCiala>), korona: top * 100 };
}
/** Odstęp dłoni od spodenek w staniu [cm]: [lewa, prawa]. */
function odstepDloni(p: { g: THREE.Object3D }): number[] {
  const M = new Map<string, THREE.SkinnedMesh>(); p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && !M.has(String(m.userData.czesc))) M.set(String(m.userData.czesc), m); }); const D = bryla(M.get("Dlonie")!).P, S = bryla(M.get("Spodenki")!).P, x0 = p.g.position.x;
  return [1, -1].map((s) => { let d = 9; for (let i = 0; i < D.length; i += 9) { if ((D[i] - x0) * s < 0) continue; let b = -9; for (let j = 0; j < S.length; j += 3) if ((S[j] - x0) * s > 0 && Math.abs(S[j + 1] - D[i + 1]) < 0.02 && Math.abs(S[j + 2] - D[i + 2]) < 0.03) b = Math.max(b, (S[j] - x0) * s); if (b > -9) d = Math.min(d, (D[i] - x0) * s - b); } return d === 9 ? NaN : d * 100; });
}
async function start() {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom"); { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; (globalThis as unknown as { ImageData: unknown }).ImageData ??= class {}; }
  const PM = await import("../../src/ui/three/pilkarzModel"), Zz = await import("../../src/ui/three/zawodnik3d"); await PM.ladujModelPilkarza(); console.warn = () => {};
  const LUDZIE: [string, number, number, "zawodnik" | "trener" | "kibic"][] = [["niski lekki", 168, 61, "zawodnik"], ["niski krępy", 170, 78, "zawodnik"], ["średni", 180, 75, "zawodnik"], ["Serie A", 184, 79, "zawodnik"], ["wysoki lekki", 196, 80, "zawodnik"], ["wysoki ciężki", 195, 97, "zawodnik"], ["trener z brzuchem", 180, 98, "trener"], ["kibic szczupły", 176, 62, "kibic"], ["kibic otyły", 178, 112, "kibic"], ["kobieta", 166, 58, "kibic"], ["kobieta", 170, 78, "kibic"]];
  const N: (keyof MiaryCiala)[] = ["barki", "klatka", "klatkaS", "klatkaG", "pas", "pasS", "pasG", "biodraS", "biodraG", "udoGora", "udo", "lydka", "kostka", "ramie", "przedramie", "nadgarstek", "szyja", "glowaS", "glowaD", "glowaW"], sumy = new Map<string, number[]>(); let zle = 0;
  console.log("osoba".padEnd(20) + N.map((n) => String(n).slice(0, 8).padStart(9)).join(""));
  for (const [opis, H, W, rola] of LUDZIE) { const r: Record<string, number[]> = {}, K = opis === "kobieta", reka: number[] = []; for (const dna of [101, 202, 303]) { const b = budowaOsoby({ id: `m${dna}`, dna, wzrost: H, waga: W }, rola, { wiek: rola === "zawodnik" ? 26 : 46 }), p = Zz.stworzPostac({ osoba: `m${dna}`, rola: rola === "trener" ? "trener" : rola, koszulka: "#1746a2", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1746a2", nr: 8, seed: dna, model: true, dna, budowa: b, wiek: rola === "zawodnik" ? 26 : 46, ...(K ? { kobieta: true, cywil: true, twarzOs: { dna, seed: `kob ${dna}`, wiek: 30, kraj: "Polska", rola: "kibic", plec: "K" } } : {}) } as never); Zz.ustawPozeZdjecia(p, "stoi" as never, 0.3); const m = zmierz(p as never); if (rola === "zawodnik") { for (let i = 0; i < 4; i++) Zz.animuj(p, 0, 0.03); p.g.updateMatrixWorld(true); reka.push(...odstepDloni(p as never)); } for (const n of [...N, "korona" as const]) (r[n] ??= []).push((m as Record<string, number>)[n]); }
    const cel = celMiar(H, W, rola === "zawodnik", K), sr = (n: string) => r[n].reduce((a, b) => a + b, 0) / r[n].length; console.log(`${opis} ${H}/${W}`.padEnd(20) + N.map((n) => { const x = (sr(n) / cel[n] - 1) * 100; (sumy.get(n) ?? sumy.set(n, []).get(n)!).push(x); if (Math.abs(x) > (GRAN[n] ?? 8)) zle++; /* brak przekroju (kostka kobiety w butach cywilnych) nie liczy się */ return `${sr(n).toFixed(1)}${(x >= 0 ? "+" : "") + x.toFixed(0)}%${Math.abs(x) > (GRAN[n] ?? 8) ? "!" : ""}`.padStart(9); }).join("") + `  czubek ${sr("korona").toFixed(1)}${reka.length ? ` dłoń–udo ${Math.min(...reka).toFixed(1)}…${Math.max(...reka).toFixed(1)}` : ""}`); if (reka.length && (Math.min(...reka) < 0 || reka.reduce((a, x) => a + x, 0) / reka.length > 6.5)) { zle++; console.log("  ręce: za blisko albo odstają"); } }
  console.log("średnio %".padEnd(20) + N.map((n) => { const L = sumy.get(n)!; return ((L.reduce((a, b) => a + b, 0) / L.length).toFixed(1) + "%").padStart(9); }).join("")); console.log(zle ? `WYNIK: ${zle} miar poza granicą` : "WYNIK: OK"); process.exit(zle ? 1 : 0);
}
/** Dopuszczalna różnica [%] średniej z trzech osób od pomiarów ludzi (rozrzut osobniczy w danych: 3–7%). */
const GRAN: Partial<Record<keyof MiaryCiala, number>> = { pasG: 13, klatkaG: 11, przedramie: 15, nadgarstek: 18, glowaD: 11, biodraS: 12, ramie: 11, udo: 10, biodraG: 12 }; // nadgarstek: skóra przedramienia kończy się pod mankietem
if (process.argv[1]?.endsWith("miary.ts")) void start();
