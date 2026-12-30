// 2.2.0: płótna kibiców na meczach reprezentacji w hali i na plaży — wiszą na balustradzie trybuny naprzeciw kamery (potem na końcowych), od gospodarzy do gości.
// Zestaw jak na stadionie (engine/flagiKadry): biało-czerwone płótna z klubów i miast, zagranica wg zdjęć albo zwykłe flagi kraju. Jeden atlas i jedna siatka na trybunę.
import * as THREE from "three";
import * as BufferGeometryUtils from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Flaga } from "../../engine/flagi";
import { flagiKadry } from "../../engine/flagiKadry";
import { flagaSvg } from "../../engine/reprezentacjeZagraniczne";
import type { Klub } from "../../engine/types";
import { naFontyFlag, naHerbFlagi, proporcjaFlagi, rysujFlage } from "../flagaRysunek";
import { kodKadry } from "../reprezentacje/herbFederacji";

export interface PlotnoFP { f: Flaga; kod: string; kraj: string }
/** Płótna na mecz dwóch drużyn; pusto, gdy to nie mecz kadr. */
export function plotnaMeczuFP(nazwy: [string, string], dysc: "futsal" | "plaza", mecz: string, kluby: Klub[]): PlotnoFP[] {
  const kody = nazwy.map((n) => kodKadry(n)); if (!kody[0] || !kody[1]) return [];
  return nazwy.flatMap((n, i) => { const kod = kody[i]!, kraj = n.trim().replace(/\s*\((kobiety|K)\)$/i, "").replace(/\s+U-?\d{2}$/i, "").trim(), l = flagiKadry({ kod, mecz, gosc: i === 1, rodzaj: dysc === "futsal" ? "hala" : "plaza", kluby: kod === "POL" ? kluby : [] }); return (i ? l.slice(0, Math.ceil(l.length * 0.6)) : l).map((f) => ({ f, kod, kraj })); });
}
/** Wiesza płótna na froncie trybuny: `map(t, u, y)` — układ boku (rama), `dl` — długość, `y` — góra balustrady. Zwraca te, które się nie zmieściły. */
export function powiesPlotnaFP(g: THREE.Object3D, plotna: PlotnoFP[], map: (t: number, u: number, y: number) => THREE.Vector3, dl: number, y: number, jasnosc = 0.85): PlotnoFP[] {
  if (!plotna.length || typeof document === "undefined") return plotna;
  const H = 0.86, wz: { p: PlotnoFP; w: number; t: number }[] = []; let suma = 0, n = 0;
  for (const p of plotna) { const w = Math.min(4.4, Math.max(1, H * proporcjaFlagi(p.f))); if (suma + w + 0.18 > dl - 0.6) break; wz.push({ p, w, t: suma }); suma += w + 0.18; n++; }
  if (!n) return plotna;
  const KW = 512, KH = 160, c = document.createElement("canvas"); c.width = KW * 2; c.height = KH * Math.ceil(n / 2); const x = c.getContext("2d")!, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const herby = new Map<string, HTMLImageElement>(), rys = () => { wz.forEach((q, i) => { const pr = q.w / H; x.save(); x.beginPath(); x.rect((i % 2) * KW, Math.floor(i / 2) * KH, KW, KH); x.clip(); x.translate((i % 2) * KW, Math.floor(i / 2) * KH); x.scale(KW / (KH * pr), 1); rysujFlage(x, q.p.f, KH * pr, KH, herby.get(q.p.f.wyglad?.godlo ? "godlo" : q.p.kod)); x.restore(); }); tex.needsUpdate = true; };
  rys(); naFontyFlag({ ...wz[0].p.f, wyglad: { ...wz[0].p.f.wyglad!, font: "gotyk" } }, rys);
  const godlo = wz.find((q) => q.p.f.wyglad?.godlo); if (godlo) naHerbFlagi(godlo.p.f, undefined, (im) => { herby.set("godlo", im); rys(); });
  for (const p of new Map(wz.filter((q) => q.p.f.wyglad?.hp === "F").map((q) => [q.p.kod, q.p])).values()) void flagaSvg(p.kraj, p.kod).then((svg) => { if (svg) naHerbFlagi(p.f, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, (im) => { herby.set(p.kod, im); rys(); }); }).catch(() => undefined);
  const geo = wz.map((q, i) => { const K = 10, pg = new THREE.PlaneGeometry(1, 1, K, 3), ps = pg.attributes.position, uv = pg.attributes.uv, wiersze = Math.ceil(n / 2);
    for (let j = 0; j < ps.count; j++) { const a = uv.getX(j), b = uv.getY(j), v = map(-suma / 2 + q.t + a * q.w, 0.02 - 0.05 * (1 - b) - 0.018 * Math.sin(a * q.w * 7 + i) * (1.3 - b), y - (1 - b) * H - 0.03 * Math.sin(a * Math.PI) * b); ps.setXYZ(j, v.x, v.y, v.z); uv.setXY(j, ((i % 2) + 0.004 + a * 0.992) / 2, 1 - (Math.floor(i / 2) + 0.006 + (1 - b) * 0.988) / wiersze); } return pg; });
  const siatka = BufferGeometryUtils.mergeGeometries(geo)!; siatka.computeVertexNormals(); const m = new THREE.Mesh(siatka, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, color: new THREE.Color().setScalar(jasnosc) })); m.name = "plotnaKadry"; g.add(m);
  return plotna.slice(n);
}
