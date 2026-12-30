// Arkusz osób na meczu (plan 9.6): zawodnik, sędzia, trener, steward, policjant, fotoreporter i czworo kibiców (różny wiek i płeć) w jednym kadrze, w tym samym
// świetle; pod spodem twarze z bliska. Te same funkcje, z których korzysta mecz (stworzPostac, opcjePostaciSztabu, postacOsoby). Uruchamia arkusz3d.mjs.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { animuj, stworzPostac, type Postac } from "../../src/ui/three/zawodnik3d";
import { ustawLodSceny } from "../../src/ui/three/lodKsztalt";
import { postacOsoby } from "../../src/ui/three/osoby3d";
import { rekiFotoreportera } from "../../src/ui/three/otoczenieMeczu/sceneria3d";
import { opcjeModeluUbioru, warstwyPoUtworzeniu } from "../../src/ui/ubior3d";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { budowaOsoby } from "../../src/engine/budowa";
import { opcjePostaciSztabu, ubierzSztab, ubiorSztabuZBarw } from "../../src/ui/ubiorSztabu3d";

const par = new URLSearchParams(location.search), W = +(par.get("w") ?? 1900), H = +(par.get("h") ?? 560), TEMP = +(par.get("temp") ?? 14), OD = +(par.get("od") ?? 0), LOD = par.get("lod");
const B: [string, string] = ["#1f4fb4", "#ffffff"], dna = (i: number) => Math.imul(i + 101 + OD * 37, 2654435761) >>> 0;
type Os = [string, () => Postac];
// --szafa 3d — ubrania z sesji ubiorów (odziez3d) zamiast szafy odziez4k, do porównania
if (par.get("szafa") === "3d") (globalThis as { __bezSzafy4k?: boolean }).__bezSzafy4k = true;
const tw = (i: number, wiek: number, rola: string, plec?: "K" | "M", kraj = "Polska") => ({ dna: dna(i), seed: `osoba ${i + OD * 37}`, wiek, kraj, rola, ...(plec ? { plec } : {}) });
/** --lekka 1 — postacie poziomu lekkiego (telefon) */
const LK = par.get("lekka") ? { lekka: true } : {};
/** Zawodnik, bramkarz i sędzia ubrani jak w meczu (generator ubioru: rękawice, getry, bielizna na tę temperaturę). */
const zUbiorem = (o: Record<string, unknown>, poz: "pole" | "bramkarz"): Postac => { const ub = ubiorZawodnika({ id: String(o.osoba), dna: o.dna as number }, { temp: TEMP, organizator: "PZPN" } as never, { koszulka: o.koszulka, dodatek: o.dodatek, wzor: o.wzor, spodenki: o.spodenki, getry: o.getry } as never, poz), p = stworzPostac({ ...o, ...opcjeModeluUbioru(ub), ...(o.buty ? { buty: o.buty } : {}) } as never); warstwyPoUtworzeniu(p.rig, ub); return p; };
const OSOBY: Os[] = [
  ["zawodnik", () => zUbiorem({ model: true, ...LK, rola: "zawodnik", seed: 1, dna: dna(0), osoba: "z", koszulka: B[0], dodatek: B[1], wzor: "jednolity", spodenki: "#ffffff", getry: B[0], skora: 1, nr: 9, nazwisko: "Kowalski", twarzOs: tw(0, 25, "zawodnik") }, "pole")],
  ["sędzia", () => zUbiorem({ model: true, ...LK, rola: "sedzia", seed: 2, dna: dna(1), osoba: "s", koszulka: "#f2d21c", dodatek: "#111111", wzor: "jednolity", spodenki: "#111111", getry: "#111111", buty: "#16181c", skora: 1, nr: 0, naszywka: true, twarzOs: tw(1, 41, "sedzia", "M") }, "pole")],
  ["trener", () => { const ub = ubiorSztabuZBarw(1, B, { baza: B[0], dodatek: B[1] }, "trener", "t", TEMP), p = stworzPostac({ model: true, ...LK, cywil: true, rola: "trener", seed: 3, dna: dna(2), osoba: "t", nr: 0, ...opcjePostaciSztabu(ub), twarzOs: tw(2, 52, "trener", "M") } as never); ubierzSztab(p, ub); return p; }],
  ["steward", () => postacOsoby("steward", "st1", { temp: TEMP }, { ...LK, dna: dna(3), seed: 4, twarzOs: tw(3, 46, "sztab", "M") as never })],
  ["policjant", () => postacOsoby("policjant", "po1", { temp: TEMP }, { ...LK, dna: dna(4), seed: 5, twarzOs: tw(4, 33, "sztab", "M") as never })],
  ["fotoreporter", () => postacOsoby("fotoreporter", "fo1", { temp: TEMP }, { ...LK, dna: dna(5), seed: 6, twarzOs: tw(5, 38, "sztab", "M") as never })],
  ["kibicka, 19 lat", () => postacOsoby("kibic", "ki1", { temp: TEMP, barwy: B }, { ...LK, dna: dna(6), seed: 7, twarzOs: tw(6, 19, "kibic", "K") as never })],
  ["kibic, 34 lata", () => postacOsoby("kibic", "ki2", { temp: TEMP, barwy: B }, { ...LK, dna: dna(7), seed: 8, twarzOs: tw(7, 34, "kibic", "M") as never })],
  ["kibicka, 52 lata", () => postacOsoby("kibic", "ki3", { temp: TEMP, barwy: B }, { ...LK, dna: dna(8), seed: 9, twarzOs: tw(8, 52, "kibic", "K") as never })],
  ["kibic, 69 lat", () => postacOsoby("kibic", "ki4", { temp: TEMP, barwy: B }, { ...LK, dna: dna(9), seed: 10, twarzOs: tw(9, 69, "kibic", "M") as never })],
  ["bramkarz", () => zUbiorem({ model: true, ...LK, rola: "bramkarz", seed: 11, dna: dna(10), osoba: "br", koszulka: "#1fa84a", dodatek: "#0d3b1c", wzor: "jednolity", spodenki: "#101418", getry: "#1fa84a", nr: 1, nazwisko: "Nowak", twarzOs: tw(10, 28, "bramkarz") }, "bramkarz")],
  ["prewencja", () => postacOsoby("policjant", "pr1", { temp: TEMP, tarcze: true }, { ...LK, dna: dna(11), seed: 12, twarzOs: tw(11, 31, "sztab", "M") as never })],
];
/** --sylwetki 1: ta sama twarz i strój, różny wzrost i waga (OD55) — podpis pod każdą osobą */
const SYLW: [string, number, number, "zawodnik" | "trener" | "kibic"][] = [["bardzo lekki", 170, 58, "zawodnik"], ["niski, krępy", 170, 78, "zawodnik"], ["przeciętny", 180, 75, "zawodnik"], ["umięśniony", 184, 88, "zawodnik"], ["wysoki, lekki", 197, 79, "zawodnik"], ["wysoki, ciężki", 196, 99, "zawodnik"], ["trener", 180, 98, "trener"], ["kibic", 176, 112, "kibic"]];
if (par.get("sylwetki")) OSOBY.splice(0, OSOBY.length, ...SYLW.map(([o, w, k, r], i): Os => [`${o} · ${w} cm, ${k} kg`, () => { const d = dna(20 + i), b = budowaOsoby({ id: `sy${i}`, dna: d, wzrost: w, waga: k }, r, { wiek: r === "zawodnik" ? 25 : 50 }), st = { model: true, ...LK, seed: 20 + i, dna: d, osoba: `sy${i}`, budowa: b, koszulka: B[0], dodatek: B[1], wzor: "jednolity", spodenki: "#ffffff", getry: B[0], nr: r === "zawodnik" ? 2 + i : 0, twarzOs: { ...tw(20 + i, r === "zawodnik" ? 25 : 50, r, "M") } };
  if (r === "zawodnik") return zUbiorem({ ...st, rola: "zawodnik" }, "pole"); if (r === "kibic") return postacOsoby("kibic", "ki2", { temp: TEMP, barwy: B }, { dna: d, seed: 20 + i, budowa: b, twarzOs: tw(20 + i, 50, "kibic", "M") as never } as never); const ub = ubiorSztabuZBarw(1, B, { baza: B[0], dodatek: B[1] }, "trener", "t", TEMP), p = stworzPostac({ ...st, cywil: true, rola: "trener", nr: 0, ...opcjePostaciSztabu(ub) } as never); ubierzSztab(p, ub); return p; }]));

async function start() {
  document.body.style.cssText = "margin:0;background:#20242b;color:#e8edf4;font:600 14px system-ui"; if (!(await ladujModelPilkarza())) throw new Error("model postaci się nie wczytał");
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x59616c); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.42;
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x59616c, roughness: 1 })); pod.rotation.x = -Math.PI / 2; pod.receiveShadow = true; sc.add(pod);
  const kl = new THREE.DirectionalLight(0xfff4e6, 2.3); kl.position.set(3, 6, 5); kl.castShadow = true; kl.shadow.mapSize.set(4096, 4096); Object.assign(kl.shadow.camera, { left: -5.5, right: 5.5, top: 3, bottom: -3, near: 0.5, far: 16 }); kl.shadow.bias = -0.0005; kl.shadow.normalBias = 0.01; sc.add(kl, kl.target); const wy = new THREE.DirectionalLight(0xdde8ff, 0.55); wy.position.set(-4, 3, 4); sc.add(wy);
  const wyb = par.get("kto") ? par.get("kto")!.split(",").map(Number) : OSOBY.map((_, i) => i), R = 0.86, post: Postac[] = [], czasy: number[] = [], obr = +(par.get("obrot") ?? 0); for (const [k, i] of wyb.entries()) { const t0 = performance.now(), p = OSOBY[i][1](); czasy.push(performance.now() - t0); if (LOD != null) ustawLodSceny(p.g, +LOD as 0 | 1 | 2); p.g.position.x = (k - (wyb.length - 1) / 2) * R; p.g.rotation.y = obr; sc.add(p.g); post.push(p); }
  if (par.get("bez")) for (const p of post) p.g.traverse((o) => { if (par.get("bez")!.split(",").includes(o.userData.czesc)) o.visible = false; });
  const rusz = () => { for (const [k, p] of post.entries()) for (let i = 0; i < 6 + k * 3; i++) { animuj(p, 0, 0.06); if (OSOBY[wyb[k]][0] === "fotoreporter") rekiFotoreportera(p); } }; // stanie, każda osoba w innej fazie
  const w0 = wyb.length * R + 0.1, kam = new THREE.PerspectiveCamera(12, W / H, 0.1, 60), d = w0 / (2 * Math.tan((12 * Math.PI) / 360) * (W / H)), hm = 2 * d * Math.tan((12 * Math.PI) / 360); kam.position.set(0, 1.25, d); if (par.get("zoom")) { kam.fov = 12 / +par.get("zoom")!; kam.updateProjectionMatrix(); kam.lookAt(0, +(par.get("cy") ?? 1), 0); } else kam.lookAt(0, hm / 2 - 0.12, 0); r.setSize(W, H);
  for (let k = 0; k < 7; k++) { if (!k) rusz(); r.render(sc, kam); await new Promise((ok) => setTimeout(ok, k ? 320 : 2600)); }
  const zdj = async (kam2: THREE.PerspectiveCamera, w: number, h: number, dom: HTMLElement) => { r.setSize(w, h); kam2.aspect = w / h; kam2.updateProjectionMatrix(); r.render(sc, kam2); const im = new Image(); im.src = r.domElement.toDataURL("image/png"); im.width = w; im.style.display = "block"; await im.decode(); dom.appendChild(im); };
  const tab = document.createElement("div"); tab.style.cssText = "display:inline-block;padding:6px"; document.body.appendChild(tab); const op = document.createElement("div"); op.style.cssText = `display:grid;grid-template-columns:repeat(${wyb.length},1fr);width:${W}px;text-align:center;padding:2px 0 4px`; op.innerHTML = wyb.map((i) => `<div>${OSOBY[i][0]}</div>`).join(""); tab.appendChild(op); await zdj(kam, W, H, tab);
  const rz = document.createElement("div"); rz.style.cssText = "display:flex;gap:4px;padding-top:4px"; tab.appendChild(rz); const w1 = Math.floor((W - 4 * (wyb.length - 1)) / wyb.length), k2 = new THREE.PerspectiveCamera(14, 1, 0.05, 20), c = new THREE.Vector3();
  for (const p of post) { const g = p.g.getObjectByName("head"); if (g) g.getWorldPosition(c); c.y += 0.04; const x = p.g.position.x; for (const q of post) q.g.visible = q === p; k2.position.set(x + 0.32, c.y + 0.02, 1.62); k2.lookAt(x, c.y, 0.05); await zdj(k2, w1, Math.round(w1 * 1.12), rz); }
  // pomiar proporcji z siatek (szerokości w % wzrostu): barki z rękawami, klatka, pas, biodra, udo, łydka — porównanie z danymi antropometrycznymi
  const miary = post.map((p, k) => { p.g.updateMatrixWorld(true); const v = new THREE.Vector3(), pk: [number, number, string, number][] = []; let H = 0; p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.visible || !["Koszulka", "Spodenki", "Skora", "Skarpety", "Lajkry", "Spodnie"].includes(m.userData.czesc)) return; const P = m.geometry.getAttribute("position"), I = m.geometry.getAttribute("skinIndex"), wg = m.geometry.getAttribute("skinWeight"); for (let i = 0; i < P.count; i += 2) { let b = 0; for (let j = 1; j < 4; j++) if (wg.getComponent(i, j) > wg.getComponent(i, b)) b = j; m.getVertexPosition(i, v); m.localToWorld(v); H = Math.max(H, v.y); if (m.userData.czesc !== "Skora") pk.push([v.x - p.g.position.x, v.y, m.skeleton.bones[I.getComponent(i, b)].name, v.z]); } });
    const sz = (y: number, re: RegExp, h = 0.02, gl = false) => { let a = 9, b = -9; for (const [x0, yy, n, zz] of pk) { const x = gl ? zz : x0; if (Math.abs(yy / H - y) < h && re.test(n)) { a = Math.min(a, x); b = Math.max(b, x); } } return b < a ? "—" : (((b - a) / H) * 100).toFixed(1); }, T = /spine|pelvis|clavicle/, bu = (p.g.userData.sylwetka as { budowa: { bmi: number; somatotyp: string; wzrost: number } }).budowa;
    return `${OSOBY[wyb[k]][0]}: ${bu.wzrost} cm BMI ${bu.bmi.toFixed(1)} ${bu.somatotyp.slice(0, 4)} | H ${H.toFixed(2)} | barki ${sz(0.775, /spine|clavicle|upperarm/)} klatka ${sz(0.72, T)} pas ${sz(0.61, T)} (głęb. ${sz(0.6, T, 0.02, true)}) biodra ${sz(0.52, /pelvis|thigh|spine/)} udo ${sz(0.40, /thigh_l/)} kolano ${sz(0.28, /_l$/)} łydka ${sz(0.2, /calf_l/)} dół ${sz(0.08, /_l$/)}`; });
  const cz = new Set<string>(); post[2]?.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.visible) cz.add(m.userData.czesc + ":" + m.name); });
  // koszt: czas utworzenia (pierwsza osoba danego typu liczy kształty; druga taka sama bierze je z pamięci), trójkąty i siatki na planach 0/1/2
  const koszt = () => { for (const p of post) p.g.visible = true; const dal = new THREE.PerspectiveCamera(12, 16 / 9, 0.1, 200); dal.position.set(0, 12, 62); dal.lookAt(0, 1, 0); r.setSize(960, 540); for (let i = 0; i < 6; i++) { for (const p of post) animuj(p, 0, 0.05); r.render(sc, dal); } // kamera TV: gęstość włosów jak w meczu
    const wl = (p: Postac) => { let t = 0; p.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "WlosyKarty") t += (m.geometry.index?.count ?? 0) / 3; }); return `${Math.round(t / 100) / 10}k`; }; const drugi = wyb.map((i) => { const t0 = performance.now(); OSOBY[i][1](); return performance.now() - t0; }), tr = (p: Postac, l: 0 | 1 | 2) => { ustawLodSceny(p.g, l); let t = 0, n = 0; p.g.traverseVisible((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; t += (g.index?.count ?? g.getAttribute("position").count) / 3; n++; }); return `${Math.round(t / 100) / 10}k/${n}`; };
    return post.map((p, k) => `KOSZT ${OSOBY[wyb[k]][0]}: ${czasy[k].toFixed(0)} ms, ponownie ${drugi[k].toFixed(0)} ms | plan 0 ${tr(p, 0)}, 1 ${tr(p, 1)}, 2 ${tr(p, 2)} | karty włosów z kamery TV ${wl(p)}`); };
  (window as unknown as { opis3d: string[] }).opis3d = [`osób ${post.length}`, ...miary, [...cz].join(" "), ...(par.get("koszt") ? koszt() : [])]; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.title = "BŁĄD " + e; console.error("start", e); });
