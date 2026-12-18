// Paczka P20 — podgląd nóg zawodnika (bundlowany esbuildem przez scripts/paczka-p20/zrzuty.mjs): ten sam kod co gra
// (ubiorZawodnika → stworzPostac → warstwyPoUtworzeniu). Opaski na ochraniacze z marką, rzep z tyłu łydki, taśma na getrach.
//   ?tryb=webgl  — pełna jakość (MeshStandard + GLSL)
//   ?tryb=lekka  — tryb lekki (Lambert, iPhone)
//   ?tryb=webgpu — porty TSL (three/webgpu, backend WebGL2 — headless nie odczyta płótna WebGPU)
// Wiersze: komplety barw (z osobą, której nawyk daje opaskę pod kolanem i nad kostką / taśmę). Kolumny: przód, tył (rzep), profil z boku, zbliżenia krawędzi (pod kolanem, nad kostką), profil zbliżony, rzep z tyłu.
import * as THREE from "three";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj } from "../../../src/ui/three/zawodnik3d";
import { dnaOsoby } from "../../../src/engine/dna";
import { ubiorZawodnika, type StrojUbioru } from "../../../src/engine/generatorUbioru";
import { opcjeModeluUbioru, warstwyPoUtworzeniu } from "../../../src/ui/ubior3d";
import { logaGotowe } from "../../../src/ui/three/teksturaLogo";

type Kom = { opis: string; kit: StrojUbioru; pred: (n: NonNullable<ReturnType<typeof ubiorZawodnika>["nogi"]>) => boolean };
const KOMPLETY: Kom[] = [
  { opis: "czerwone getry — opaski pod kolanem i nad kostką", kit: { koszulka: "#c8102e", dodatek: "#ffffff", wzor: "rekaw", spodenki: "#ffffff", getry: "#c8102e" },
    pred: (n) => n.getry.wariant === "doKolana" && n.opaski.kolano?.rodzaj === "opaska" && n.opaski.kostka.rodzaj === "opaska" },
  { opis: "białe getry — opaska pod kolanem, taśma nad kostką", kit: { koszulka: "#ffffff", dodatek: "#0b1f4b", wzor: "jednolity", spodenki: "#0b1f4b", getry: "#f4f4f4" },
    pred: (n) => n.getry.wariant === "doKolana" && n.opaski.kolano?.rodzaj === "opaska" && n.opaski.kostka.rodzaj === "tasma" },
  { opis: "granatowe getry — taśma pod kolanem, opaska nad kostką", kit: { koszulka: "#ffd400", dodatek: "#0b1f4b", wzor: "jednolity", spodenki: "#0b1f4b", getry: "#0b1f4b" },
    pred: (n) => n.getry.wariant === "doKolana" && n.opaski.kolano?.rodzaj === "tasma" && n.opaski.kostka.rodzaj === "opaska" },
];

function szukaj(kit: StrojUbioru, pred: Kom["pred"], pref: string) {
  for (let i = 0; i < 6000; i++) { const id = `${pref}-${i}`, dna = dnaOsoby("zawodnik", id); const u = ubiorZawodnika({ id, dna, wiek: 26 }, { temp: 14, organizator: "PZPN", poziom: 1 }, kit, "pole"); if (u.nogi && pred(u.nogi)) return { id, dna, ub: u }; }
  throw new Error("brak osoby dla " + pref);
}

export async function start() {
  const par = new URLSearchParams(location.search), tryb = par.get("tryb") ?? "webgl";
  await ladujModele(); await new Promise((r) => setTimeout(r, 200));
  const KOL = 7, SZ = 240, WH = 330, W = KOL * SZ, H = KOMPLETY.length * WH;
  // jeden renderer o rozmiarze kafla; każdy kadr kopiowany na płótno 2D (bez nożyczek — tak samo w każdym trybie)
  let render: (s: THREE.Scene, c: THREE.Camera) => Promise<void>, dom: HTMLCanvasElement, przygotuj: (s: THREE.Scene) => void = () => undefined;
  if (tryb === "webgpu") {
    try { localStorage.setItem("dz_webgpu_backend", "webgl2"); } catch { /* */ }
    const M = await import("../../../src/ui/three/renderer/webgpuModul");
    const { renderer } = await M.utworzWebGPU({ antialias: true, naAwarie: (p) => console.error("webgpu: " + p) });
    renderer.setSize(SZ, WH); renderer.setPixelRatio(1); (renderer as unknown as THREE.WebGLRenderer).outputColorSpace = THREE.SRGBColorSpace; (renderer as unknown as { toneMapping: number }).toneMapping = THREE.ACESFilmicToneMapping;
    dom = renderer.domElement; przygotuj = (s) => M.zastosujWebGPU(s);
    render = async (s, c) => { await (renderer as unknown as { renderAsync: (s: THREE.Scene, c: THREE.Camera) => Promise<void> }).renderAsync(s, c); };
  } else {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(SZ, WH); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    dom = r.domElement; render = async (s, c) => r.render(s, c);
  }
  const plotno = document.createElement("canvas"); plotno.width = W; plotno.height = H; const ctx = plotno.getContext("2d")!;
  document.body.style.cssText = "margin:0;background:#0b1220;font:13px system-ui;color:#dfe8f2";
  const wrap = document.createElement("div"); wrap.style.cssText = `position:relative;width:${W}px`; document.body.appendChild(wrap); wrap.appendChild(plotno);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x8fa3b8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.4)); const sl = new THREE.DirectionalLight(0xffffff, 1.8); sl.position.set(2, 5, 6); scena.add(sl);
  const sl2 = new THREE.DirectionalLight(0xffffff, 1.0); sl2.position.set(-2, 4, -6); scena.add(sl2);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshLambertMaterial({ color: 0x4f7a3e })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
  const wynik: Record<string, unknown>[] = [];
  const postaci = KOMPLETY.map((k, i) => {
    const o = szukaj(k.kit, k.pred, `p20-${i}`);
    const p = stworzPostac({ dna: o.dna, rola: "zawodnik", osoba: o.id, koszulka: k.kit.koszulka, dodatek: k.kit.dodatek, wzor: (k.kit.wzor as "rekaw") ?? "jednolity", spodenki: k.kit.spodenki, getry: k.kit.getry, nr: 8, seed: 7, model: true, lekka: tryb === "lekka", ...opcjeModeluUbioru(o.ub) } as Parameters<typeof stworzPostac>[0]);
    warstwyPoUtworzeniu(p.rig, o.ub); p.g.position.set(i * 3, 0, 0); scena.add(p.g); animuj(p, 0, 0.016); p.g.updateMatrixWorld(true);
    const n = o.ub.nogi!; wynik.push({ id: o.id, marka: n.markaOpasek, kolano: n.opaski.kolano, kostka: n.opaski.kostka, getry: k.kit.getry, getryDol: (k.kit as { getryDol?: string }).getryDol ?? null, och: n.nagolenniki.model });
    return p;
  });
  await logaGotowe();
  przygotuj(scena);
  const cam = new THREE.PerspectiveCamera(26, SZ / WH, 0.05, 50);
  // P20b — kadry [dx, dy, dz od celu, cel: 0 środek postaci / 1 prawa łydka, wysokość celu]: przód, tył (rzep), profil z boku
  // (odstawanie opasek i wypukłość płytki), zbliżenie krawędzi pod kolanem (z ukosa), zbliżenie krawędzi nad kostką (przód), profil zbliżony, rzep z tyłu
  const lydka = new THREE.Vector3(); const kadry: [number, number, number, number, number][] = [[0, 0.02, 1.25, 0, 0.3], [0, 0.02, -1.25, 0, 0.3], [-1.1, 0.02, 0.05, 1, 0.33],
    [0.22, 0.05, 0.5, 1, 0.44], [0.0, 0.0, 0.3, 1, 0.27], [-0.55, 0.0, 0.08, 1, 0.36], [0.05, 0.03, -0.42, 1, 0.42]];
  const rysuj = async () => { for (const [i, p] of postaci.entries()) for (const [j, d] of kadry.entries()) {
    (p.rig?.kosci.calf_r ?? p.rig?.kosci.calf_l)?.getWorldPosition(lydka);
    const cx = d[3] ? lydka.x : p.g.position.x;
    const cel = new THREE.Vector3(cx, d[4], 0); cam.position.set(cel.x + d[0], d[4] + d[1], d[2]); cam.lookAt(cel);
    try { await render(scena, cam); } catch (e) { console.error("render: " + String((e as Error)?.stack ?? e).slice(0, 1500)); }
    ctx.drawImage(dom, j * SZ, i * WH);
  } };
  for (let k = 0; k < 2; k++) { await rysuj(); await new Promise((r) => requestAnimationFrame(() => r(null))); }
  KOMPLETY.forEach((k, i) => { const d = document.createElement("div"); d.textContent = `${k.opis} · marka opasek: ${wynik[i].marka}`; d.style.cssText = `position:absolute;left:6px;top:${i * WH + 4}px;background:#0008;padding:2px 6px;border-radius:4px`; wrap.appendChild(d); });
  const t = document.createElement("div"); t.textContent = `tryb: ${tryb}`; t.style.cssText = "padding:4px 8px"; document.body.appendChild(t);
  (window as unknown as { wynik: unknown }).wynik = wynik;
  { const d: unknown[] = []; postaci[0].g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh || !/Getry|Skarpety/.test(String(m.userData.czesc))) return; const g = m.geometry; g.computeBoundingBox(); d.push({ n: m.name, cz: m.userData.czesc, sk: !!m.isSkinnedMesh, v: g.getAttribute("position").count, i: g.index?.count, bb: g.boundingBox, a: Object.keys(g.attributes), par: m.parent?.name }); }); void d; }
  // P20b: opaska idzie za łydką w ruchu (skinning tym samym szkieletem) — odległość wierzchołków pierścienia od najbliższego
  // wierzchołka getra w biegu vs w pozie spoczynkowej (max zmiana w mm)
  { const o = szukaj(KOMPLETY[0].kit, KOMPLETY[0].pred, "p20-0"); const p = stworzPostac({ dna: o.dna, rola: "zawodnik", osoba: o.id, koszulka: "#c8102e", spodenki: "#fff", getry: "#c8102e", nr: 8, seed: 7, model: true, lekka: tryb === "lekka", ...opcjeModeluUbioru(o.ub) } as Parameters<typeof stworzPostac>[0]);
    warstwyPoUtworzeniu(p.rig, o.ub); p.g.position.set(-6, 0, 0); scena.add(p.g);
    let getr: THREE.SkinnedMesh | null = null, pier: THREE.SkinnedMesh | null = null;
    p.g.traverse((x) => { if (x.name === "opaskiP20b") pier = x as THREE.SkinnedMesh; else if ((x as THREE.Mesh).isMesh && x.userData.czesc === "Getry") getr = x as THREE.SkinnedMesh; });
    const pomiar = () => { p.g.updateMatrixWorld(true); const G = getr!, R = pier!; G.skeleton.update(); const gp: THREE.Vector3[] = []; const t = new THREE.Vector3();
      for (let i = 0; i < G.geometry.getAttribute("position").count; i += 3) { G.getVertexPosition(i, t); gp.push(t.clone()); }
      const out: number[] = []; for (let i = 0; i < R.geometry.getAttribute("position").count; i += 37) { R.getVertexPosition(i, t); let m = 9; for (const q of gp) m = Math.min(m, q.distanceTo(t)); out.push(m); } return out; };
    const kl = new THREE.Vector3(), kl2 = new THREE.Vector3();
    animuj(p, 0, 0.016); const a = pomiar(); getr!.getVertexPosition(0, kl); for (let k = 0; k < 30; k++) animuj(p, 7, 0.04);
    const K = p.rig!.kosci as Record<string, THREE.Object3D | undefined>; for (const [n, r] of [["calf_r", 1.3], ["calf_l", 0.9], ["thigh_r", -0.8], ["thigh_l", 0.5], ["foot_r", 0.6]] as const) K[n]?.rotateX(r); // mocny ruch nóg (zgięte kolano, wykrok)
    const b = pomiar(); getr!.getVertexPosition(0, kl2);
    (window as unknown as { diag: unknown }).diag = { ruchMaxMm: +(Math.max(...a.map((x, i) => Math.abs(x - b[i]))) * 1000).toFixed(2), probek: a.length, pierscien: !!pier, ruchGetraCm: +(kl.distanceTo(kl2) * 100).toFixed(1) }; scena.remove(p.g); }

  
  (window as unknown as { kadr: () => string }).kadr = () => plotno.toDataURL("image/png");
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.body.append("BŁĄD: " + String(e?.stack ?? e)); (window as unknown as { gotowe: boolean }).gotowe = true; });
