// TESTER KOLIZJI BOISKA (wszystkie kluby gry): buduje PEŁNĄ scenę stadionu tą samą funkcją co gra (stadion3d.zbudujStadion:
// trybuny, budynek klubowy, detale z generatora, otoczenie OSM albo generowane, sponsorzy, modele z Blendera) i sprawdza
// trójkąt po trójkącie (rzut na ziemię), czy jakakolwiek BRYŁA wchodzi:
//   • na murawę (pole gry + 1 m) — wolno tylko bramkom i chorągiewkom,
//   • w pas bezpieczeństwa wokół pola gry: 6 m wzdłuż linii bocznych i 7,5 m za liniami bramkowymi (wytyczne FIFA/UEFA dla
//     stadionów, Podręcznik licencyjny PZPN; ten sam pas co w projekcie trybuny — engine/ukladTrybun.ts PAS_BOCZNY/PAS_ZA_BRAMKA) —
//     wolno tylko wyposażeniu boiska oznaczonemu `userData.wyposazenie` (ławki, bandy, barierki, piłkochwyty, maty, ludzie…).
// Bryła = trójkąt wyżej niż 0,3 m nad ziemią (murawa, drogi, chodniki, bieżnia, krawężniki to podłoże).
//   npx tsx scripts/studio-grafiki/generatory/stadiony/kolizjeBoiska.ts [--json plik] [--klub nazwa] [--max N] [--od N] [--proba K] [--woj nazwa]
//        [--obie-pojemnosci] (kluby bez prawdziwej pojemności: dolna i górna granica ligi) [--pelna] (tryb pełnej grafiki zamiast lekkiego)
//        [--deszcz] (dach rozsuwany zasunięty — wolno mu być nad murawą: userData.wyposazenie = "dach-rozsuwany")
//        [--bez-uefa] (tylko kluby polskie; domyślnie także wszystkie kluby UEFA z danych — stadion, pojemność, miasto jak w gra.ts klubGoscia)
//        [--tylko-uefa] [--duze] (tylko obiekty > 36 tys.)
//        KOL_DBG=1 — wypisuje każdy kolidujący trójkąt (ścieżka siatki + wierzchołki). ~15 min na 5498 klubów.
// Uzupełnia testery planu otoczenia (kolizjeOtoczenia.ts, scripts/stadiony-dane/budynkiNaBoisku.ts) o całą scenę 3D.
import "./atrapaDom"; // atrapa DOM/canvas/Image: sceny ze stadion3d + modele GLB w Node
import { writeFileSync } from "fs";
import * as THREE from "three";
import { SCIEZKI } from "../../../../src/data/sciezki";
import { pojemnoscKlubu } from "../../../../src/data/pojemnosci";
import { wojKlubu } from "../../../../src/engine/regiony";
import { PAS_BOCZNY, PAS_ZA_BRAMKA } from "../../../../src/engine/ukladTrybun";
import type { Klub } from "../../../../src/engine/types";
import { klubyEuropejskie } from "../../../../src/data/kluby-europejskie";

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const POJ_LIGI: [number, number][] = [[12000, 42000], [4000, 16000], [2500, 9000], [1200, 5000], [700, 3000], [400, 1800], [250, 1200], [150, 800], [100, 600]]; // jak engine/swiat.ts POJEMNOSC

export interface Kolizja { klub: string; poj: number; poziom: number; obiekt: string; strefa: "murawa" | "pas"; tr: number; x0: number; x1: number; z0: number; z1: number; y1: number }

type P2 = [number, number];
/** Czy trójkąt (rzut XZ) ma część wspólną z otwartym prostokątem |x| < hx, |z| < hz. */
function trojkatWProstokacie(a: P2, b: P2, c: P2, hx: number, hz: number): boolean {
  const w = ([x, z]: P2) => Math.abs(x) < hx && Math.abs(z) < hz;
  if (w(a) || w(b) || w(c)) return true;
  const odc = ([x0, z0]: P2, [x1, z1]: P2) => { const dx = x1 - x0, dz = z1 - z0; let t0 = 0, t1 = 1;
    for (const [p, q] of [[-dx, x0 + hx], [dx, hx - x0], [-dz, z0 + hz], [dz, hz - z0]] as const) {
      if (p === 0) { if (q <= 0) return false; continue; }
      const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    return t1 - t0 > 1e-6; };
  if (odc(a, b) || odc(b, c) || odc(c, a)) return true;
  // prostokąt w całości w trójkącie (wielka płaszczyzna nad boiskiem)
  const zn = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const s1 = zn(a, b, [0, 0]), s2 = zn(b, c, [0, 0]), s3 = zn(c, a, [0, 0]);
  return (s1 > 0 && s2 > 0 && s3 > 0) || (s1 < 0 && s2 < 0 && s3 < 0);
}

const sciezka = (o: THREE.Object3D, kor: THREE.Object3D) => { const s: string[] = []; let p: THREE.Object3D | null = o; while (p && p !== kor) { s.unshift(p.name || ((p as THREE.InstancedMesh).isInstancedMesh ? "inst" : p.type === "Group" ? "grupa" : p.type)); p = p.parent; } return s.join("/"); };
const wyposazenie = (o: THREE.Object3D): string | undefined => { let p: THREE.Object3D | null = o; while (p) { if (p.userData?.wyposazenie) return p.userData.wyposazenie as string; p = p.parent; } return undefined; };
const DOZWOLONE_NA_MURAWIE = new Set(["bramka", "choragiewka", "dach-rozsuwany"]);

/** Wszystkie kolizje sceny stadionu (grupa po updateMatrixWorld). DL, SZ — wymiary pola gry tej sceny. */
export function kolizjeSceny(grupa: THREE.Group, DL: number, SZ: number, meta: { klub: string; poj: number; poziom: number }): Kolizja[] {
  const pas = { hx: DL / 2 + PAS_ZA_BRAMKA, hz: SZ / 2 + PAS_BOCZNY }, mur = { hx: DL / 2 + 1, hz: SZ / 2 + 1 };
  const out: Kolizja[] = []; const box = new THREE.Box3(), rect = new THREE.Box3(new THREE.Vector3(-pas.hx, 0.3, -pas.hz), new THREE.Vector3(pas.hx, 1e4, pas.hz));
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), m4 = new THREE.Matrix4(), mw = new THREE.Matrix4();
  grupa.updateMatrixWorld(true);
  grupa.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry?.attributes?.position || !m.visible) return;
    let ukryty = false; for (let p: THREE.Object3D | null = m; p; p = p.parent) if (!p.visible) ukryty = true; if (ukryty) return;
    const wyp = wyposazenie(m); if (wyp && DOZWOLONE_NA_MURAWIE.has(wyp)) return;
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh) : null;
    const n = inst ? inst.count : 1, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
    const ntr = (idx ? idx.count : pos.count) / 3;
    const kol: Record<"murawa" | "pas", { tr: number; x0: number; x1: number; z0: number; z1: number; y1: number }> = { murawa: { tr: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y1: 0 }, pas: { tr: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y1: 0 } };
    for (let k = 0; k < n; k++) {
      if (inst) { inst.getMatrixAt(k, m4); mw.multiplyMatrices(m.matrixWorld, m4); } else mw.copy(m.matrixWorld);
      box.copy(g.boundingBox!).applyMatrix4(mw); if (!box.intersectsBox(rect)) continue;
      for (let t = 0; t < ntr; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        va.fromBufferAttribute(pos, i0).applyMatrix4(mw); vb.fromBufferAttribute(pos, i1).applyMatrix4(mw); vc.fromBufferAttribute(pos, i2).applyMatrix4(mw);
        const yMax = Math.max(va.y, vb.y, vc.y); if (yMax < 0.3) continue;
        const A: P2 = [va.x, va.z], B: P2 = [vb.x, vb.z], C: P2 = [vc.x, vc.z];
        const st = trojkatWProstokacie(A, B, C, mur.hx, mur.hz) ? "murawa" : !wyp && trojkatWProstokacie(A, B, C, pas.hx, pas.hz) ? "pas" : null;
        if (!st) continue;
        if (process.env.KOL_DBG) console.log("TR", sciezka(m, grupa), [va, vb, vc].map((v) => v.toArray().map((x) => +x.toFixed(2))).join(" | "));
        const q = kol[st]; q.tr++; q.y1 = Math.max(q.y1, yMax);
        for (const v of [va, vb, vc]) { q.x0 = Math.min(q.x0, v.x); q.x1 = Math.max(q.x1, v.x); q.z0 = Math.min(q.z0, v.z); q.z1 = Math.max(q.z1, v.z); }
      }
    }
    for (const st of ["murawa", "pas"] as const) { const q = kol[st]; if (q.tr) out.push({ ...meta, obiekt: sciezka(m, grupa) + (wyp ? ` [${wyp}]` : ""), strefa: st, ...q, x0: +q.x0.toFixed(1), x1: +q.x1.toFixed(1), z0: +q.z0.toFixed(1), z1: +q.z1.toFixed(1), y1: +q.y1.toFixed(1) }); }
  });
  return out;
}

async function main() {
  const zb = await import("../../../../src/ui/three/zasobyBlender");
  await zb.ladujZasobyOtoczenia(); await new Promise((r) => setTimeout(r, 2500)); // modele z Blendera (maszty, kontenery, wiaty, bufety…)
  const { zbudujStadion, DL, SZ } = await import("../../../../src/ui/three/stadion3d");
  const KL = arg("--klub"), WOJ = arg("--woj"), MAX = +(arg("--max") ?? 1e9), OD = +(arg("--od") ?? 0), PROBA = +(arg("--proba") ?? 0);
  const kl = new Map<string, { nazwa: string; miasto: string; poziom: number; stadion?: string; poj?: number }>();
  if (!process.argv.includes("--tylko-uefa")) for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby) { const o = kl.get(k.nazwa); if (!o || o.poziom > i + 1) kl.set(k.nazwa, { nazwa: k.nazwa, miasto: k.miasto, poziom: i + 1 }); } });
  // kluby UEFA (goście i gospodarze pucharów): obiekt jak w generatorPucharowEuropejskich/gra.ts klubGoscia (bez danych — 20 tys.)
  if (!process.argv.includes("--bez-uefa")) for (const k of klubyEuropejskie()) if (!kl.has(k.nazwa)) kl.set(k.nazwa, { nazwa: k.nazwa, miasto: k.miasto ?? "", poziom: 1, stadion: k.stadion, poj: k.stadion ? k.pojemnosc ?? 20000 : 20000 });
  let lista = [...kl.values()].filter((k) => (!KL || k.nazwa === KL) && (!WOJ || wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) === WOJ));
  if (KL && !lista.length) lista = [{ nazwa: KL, miasto: arg("--miasto") ?? "", poziom: +(arg("--poziom") ?? 1) }];
  if (process.argv.includes("--duze")) lista = lista.filter((k) => (k.poj ?? pojemnoscKlubu(k.nazwa) ?? 0) > 36000);
  if (PROBA > 1) lista = lista.filter((_, i) => i % PROBA === 0);
  lista = lista.slice(OD, OD + MAX);
  const wszystkie: Kolizja[] = []; const zleKluby = new Set<string>(); const t0 = Date.now(); let nScen = 0;
  for (const [i, k] of lista.entries()) {
    const real = KL && arg("--poj") ? +arg("--poj")! : k.poj ?? pojemnoscKlubu(k.nazwa);
    const [a, b] = POJ_LIGI[Math.min(k.poziom, POJ_LIGI.length) - 1];
    const pojemnosci = real ? [real] : process.argv.includes("--obie-pojemnosci") ? [a, b] : [Math.round((a + b) / 100) * 50];
    for (const poj of pojemnosci) {
      const klub = { id: 1, nazwa: k.nazwa, miasto: k.miasto, poziom: k.poziom, pojemnosc: poj, ...(k.stadion ? { stadion: k.stadion } : {}), obiekty: {}, murawa: "naturalna" } as unknown as Klub;
      let st;
      try { st = zbudujStadion(null, klub, { noc: false, wieczor: false, snieg: false, deszcz: process.argv.includes("--deszcz"), widzowie: 0, lekka: !process.argv.includes("--pelna") } as never); }
      catch (e) { console.log(`BŁĄD budowy ${k.nazwa}: ${String(e).slice(0, 200)}`); continue; }
      nScen++;
      const kol = kolizjeSceny(st.grupa, DL, SZ, { klub: k.nazwa, poj, poziom: k.poziom });
      if (kol.length) { zleKluby.add(k.nazwa); wszystkie.push(...kol); }
      st.grupa.traverse((o) => { (o as THREE.Mesh).geometry?.dispose?.(); });
    }
    if ((i + 1) % 200 === 0) console.error(`… ${i + 1}/${lista.length} (${Math.round((Date.now() - t0) / 1000)} s), kluby z kolizjami: ${zleKluby.size}`);
  }
  // podsumowanie wg rodzaju obiektu (pierwszy człon ścieżki + nazwa siatki)
  const rodzaj = (o: string) => o.replace(/\/\d+/g, "").replace(/otoczenie-kawalek\/(grupa\/)*/, "otoczenie-kawalek/").slice(0, 80);
  const wgRodz: Record<string, { kluby: Set<string>; tr: number }> = {};
  for (const c of wszystkie) { const r = `${c.strefa}: ${rodzaj(c.obiekt)}`; (wgRodz[r] ??= { kluby: new Set(), tr: 0 }).kluby.add(c.klub); wgRodz[r].tr += c.tr; }
  console.log(`\nKOLIZJE BOISKA (pas ${PAS_BOCZNY} m wzdłuż linii bocznych, ${PAS_ZA_BRAMKA} m za bramkami): scen ${nScen}, klubów ${lista.length}, z kolizjami: ${zleKluby.size} (${Math.round((Date.now() - t0) / 1000)} s)`);
  for (const [r, v] of Object.entries(wgRodz).sort((x, y) => y[1].kluby.size - x[1].kluby.size)) console.log(`  ${String(v.kluby.size).padStart(5)} klubów  ${r}  (${v.tr} tr.)`);
  const przyk = new Map<string, Kolizja[]>(); for (const c of wszystkie) (przyk.get(c.klub) ?? przyk.set(c.klub, []).get(c.klub)!).push(c);
  let ile = 0; for (const [kl2, cs] of przyk) { if (ile++ >= 40) break; console.log(` • ${kl2} (${cs[0].poj} m., poz. ${cs[0].poziom}): ` + cs.slice(0, 4).map((c) => `${c.strefa} ${c.obiekt} x ${c.x0}…${c.x1} z ${c.z0}…${c.z1} h ${c.y1}`).join(" | ")); }
  if (arg("--json")) writeFileSync(arg("--json")!, JSON.stringify({ sceny: nScen, kluby: lista.length, zle: [...zleKluby], kolizje: wszystkie }, null, 1));
  process.exit(zleKluby.size ? 1 : 0);
}
if (process.argv[1]?.includes("kolizje")) void main();
