// Podgląd flag kibiców w przeglądarce (3D: płot młyna jak w Mecz3D — flagi na płaszczyznach z teksturą canvas,
// falujące; 2D: pas flag jak w podglądzie meczu 2D). Rysuje WYŁĄCZNIE generator (src/ui/flagaRysunek.ts) z danych
// engine/flagi.ts → kulturaTrybun (prawdziwe flagi z src/data/flagiKibicow.ts po wczytaniu).
// Budowa i zrzuty: node scripts/kibice/flagi/zrzuty.mjs <katalog> "Klub A;Klub B;…"
import * as THREE from "three";
import { kulturaTrybun } from "../../../src/engine/flagi";
import { wczytajFlagiKibicow } from "../../../src/engine/flagiRealne";
import { rysujFlage, proporcjaFlagi, wczytajFontyFlag } from "../../../src/ui/flagaRysunek";
import { SCIEZKI } from "../../../src/data/sciezki";

declare const window: any;
(async () => {
  await wczytajFlagiKibicow(); await wczytajFontyFlag();
  const nazwy: string[] = (new URLSearchParams(location.search).get("kluby") ?? "Lech Poznań").split(";");
  const tryb = new URLSearchParams(location.search).get("tryb") ?? "3d";
  const kluby = nazwy.map((n) => {
    for (const sc of SCIEZKI) for (let i = 0; i < sc.ligi.length; i++) { const k = sc.ligi[i].kluby.find((x: any) => x.nazwa === n); if (k) return { nazwa: n, miasto: k.miasto, poziom: i + 1, renoma: 0.5 } as any; }
    return { nazwa: n, miasto: "", poziom: 9, renoma: 0.5 } as any;
  });
  const kult = kluby.map((k) => kulturaTrybun({} as any, k));
  const W = 1200, H = 260 * kluby.length;
  if (tryb === "2d") { // pas flag nad boiskiem 2D (każdy klub: do 7 flag w rzędzie, jak PlotFlag2D)
    const c = document.createElement("canvas"); c.width = W; c.height = H; document.body.appendChild(c); const g = c.getContext("2d")!;
    g.fillStyle = "#2f9a4c"; g.fillRect(0, 0, W, H);
    kult.forEach((kt, j) => {
      g.fillStyle = "#fff"; g.font = "bold 22px Arial"; g.textAlign = "left"; g.fillText(`${kluby[j].nazwa} (poziom ${kluby[j].poziom}) — flag: ${kt.flagi.length}${kt.realne ? ", prawdziwe" : ""}`, 12, j * 260 + 28);
      g.fillStyle = "#3b3f46"; g.fillRect(0, j * 260 + 40, W, 200);
      kt.flagi.slice(0, 14).forEach((f, i) => { const w = W / 7, x = (i % 7) * w, y = j * 260 + 46 + Math.floor(i / 7) * 96; g.save(); g.translate(x + 4, y); rysujFlage(g, f, w - 8, 88); g.restore(); });
    });
    window.__gotowe = true; return;
  }
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x87a9c9);
  sc.add(new THREE.AmbientLight(0xffffff, 1.0));
  const kam = new THREE.OrthographicCamera(-30, 30, (30 * H) / W, (-30 * H) / W, 0.1, 200); kam.position.set(0, 0, 40); kam.lookAt(0, 0, 0);
  const pasH = (60 * H) / W / kluby.length;
  kult.forEach((kt, j) => {
    const y0 = (30 * H) / W - (j + 1) * pasH;
    const trybuna = new THREE.Mesh(new THREE.PlaneGeometry(60, pasH * 0.9), new THREE.MeshBasicMaterial({ color: 0x55595f })); trybuna.position.set(0, y0 + pasH * 0.5, -1); sc.add(trybuna);
    // tytuł
    const ct = document.createElement("canvas"); ct.width = 1024; ct.height = 48; const gt = ct.getContext("2d")!; gt.fillStyle = "#fff"; gt.font = "bold 30px Arial"; gt.fillText(`${kluby[j].nazwa} (poziom ${kluby[j].poziom})${kt.realne ? " — prawdziwe flagi" : ""}`, 6, 34);
    const tt = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ct), transparent: true })); tt.position.set(-14, y0 + pasH * 0.88, 0); sc.add(tt);
    // płot: 2 rzędy flag, każda jak flagaMesh (canvas 384×96 → rysujFlage)
    let x = -29, rz = 0;
    kt.flagi.slice(0, 14).forEach((f, i) => {
      const prop = Math.max(3, proporcjaFlagi(f)), w = 6.8 * Math.min(1.5, prop / 4 + 0.2), h = w / prop;
      const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 / prop); rysujFlage(c.getContext("2d")!, f, c.width, c.height);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 10, 2), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
      const p = m.geometry.attributes.position as THREE.BufferAttribute; for (let v = 0; v < p.count; v++) p.setZ(v, Math.sin(p.getX(v) * 2.2 + i) * 0.08);
      if (x + w > 29) { rz++; x = -29; }
      if (rz > 1) return;
      m.position.set(x + w / 2, y0 + pasH * 0.55 - rz * pasH * 0.33, 0); x += w + 0.25; sc.add(m);
    });
  });
  r.render(sc, kam); window.__gotowe = true;
})();
