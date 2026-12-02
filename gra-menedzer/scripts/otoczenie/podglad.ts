// Wejście przeglądarkowe demonstratora (bundlowane esbuildem przez podglad.mjs): scena z otoczeniem klubu + makieta boiska.
import * as THREE from "three";
import { otoczenieKlubu } from "../../src/ui/three/otoczenieDane";
import { zbudujOtoczenieRozwiniete, type OpcjeOtoczeniaRozw } from "../../src/ui/three/otoczenie";
import { naLamanej, dlugosc } from "../../src/ui/three/otoczenie/geom";

interface Zadanie { cel?: string; klub: string; miasto?: string; woj?: string; widok: "lot" | "tv" | "ulica" | "gora" | "wies" | "sklep"; opcje: Omit<OpcjeOtoczeniaRozw, "klucz">; w?: number; h?: number }
declare global { interface Window { renderuj: (z: Zadanie) => Promise<{ png: string; stat: Record<string, number> } | { blad: string }> } }

window.renderuj = async (z) => {
  const d = otoczenieKlubu(z.klub); if (!d) return { blad: "brak danych OSM: " + z.klub };
  const W = z.w ?? 1280, H = z.h ?? 720;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; document.body.appendChild(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = !z.opcje.lekka; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  const noc = !!z.opcje.noc, wiecz = !!z.opcje.wieczor, mgla = z.opcje.pogoda === "mgla" || z.opcje.deszcz;
  const sc = new THREE.Scene(); const niebo = noc ? 0x0b1226 : wiecz ? 0x5a6a8a : z.opcje.snieg ? 0xc8d0d8 : z.opcje.deszcz ? 0x9aa4ae : 0x9cc4e8;
  sc.background = new THREE.Color(niebo); sc.fog = new THREE.Fog(niebo, mgla ? 120 : 260, mgla ? 520 : 900);
  sc.add(new THREE.HemisphereLight(noc ? 0x334466 : 0xdfefff, noc ? 0x101010 : 0x5a5a40, noc ? 0.35 : wiecz ? 0.7 : 1.4));
  const sl = new THREE.DirectionalLight(noc ? 0x6070a0 : wiecz ? 0xffb070 : 0xfff2dd, noc ? 0.25 : wiecz ? 1.2 : z.opcje.deszcz ? 0.9 : 2.2);
  sl.position.set(-150, wiecz ? 60 : 220, 120); sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); Object.assign(sl.shadow.camera, { left: -250, right: 250, top: 250, bottom: -250, far: 800 }); sl.shadow.bias = -0.0005; sl.shadow.normalBias = 0.6; sc.add(sl);
  const strefa = { hx: 75, hz: 58 };
  const ot = zbudujOtoczenieRozwiniete(d, strefa, { ...z.opcje, klucz: z.klub, miasto: z.miasto ?? "", woj: z.woj });
  sc.add(ot.grupa);
  // makieta stadionu: murawa, trybuna główna, maszty
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(112, 74).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: z.opcje.snieg ? 0xe8eef0 : 0x3f8f3a })); mur.position.y = 0.01; sc.add(mur);
  const tr = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 10), new THREE.MeshLambertMaterial({ color: 0x8a8d92 })); tr.position.set(0, 3, 44); tr.castShadow = true; sc.add(tr);
  const daleki = new THREE.Mesh(new THREE.CircleGeometry(1400, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: z.opcje.snieg ? 0xe4eaee : 0x5d7f3a })); daleki.position.y = -0.6; sc.add(daleki);
  const kam = new THREE.PerspectiveCamera(z.widok === "tv" ? 38 : 55, W / H, 0.5, 2500);
  if (z.widok === "lot") { kam.position.set(-210, 130, 210); kam.lookAt(10, 0, -10); }
  else if (z.widok === "gora") { kam.position.set(0, 560, 0.1); kam.lookAt(0, 0, 0); kam.fov = 60; }
  else if (z.widok === "tv") { kam.position.set(0, 17, 50); kam.lookAt(0, 6, -250); }
  else if (z.widok === "sklep" && ot.plan.budynki.some((b) => (z.cel ? b.rodzaj === z.cel : b.szyld) && b.front)) {
    const b = ot.plan.budynki.filter((q) => (z.cel ? q.rodzaj === z.cel : q.szyld) && q.front).sort((a, c) => (a.rodzaj === "remiza" ? 1 : 0) - (c.rodzaj === "remiza" ? 1 : 0))[0]!, [fx, fz] = b.front!, d0 = Math.max(b.o.L, b.o.W) / 2 + (z.cel === "kosciol" ? 34 : 14);
    kam.position.set(b.o.cx + fx * d0 - fz * 5, 2.2, b.o.cz + fz * d0 + fx * 5); kam.lookAt(b.o.cx, z.cel === "kosciol" ? 9 : 2.6, b.o.cz);
  }
  else { // widok z ulicy: odcinek drogi z domami
    const pl = ot.plan; let best: { x: number; z: number; tx: number; tz: number; s: number } | null = null;
    for (const dr of pl.drogi) { if (dr.k < 1 || dr.k > 2) continue; const L = dlugosc(dr.p); for (let s = 10; s < L - 10; s += 15) { const q = naLamanej(dr.p, s); if (Math.abs(q.x) < strefa.hx + 15 && Math.abs(q.z) < strefa.hz + 15) continue; const n = pl.budynki.filter((b) => (b.rodzaj === "dom" || b.rodzaj === "blok" || b.rodzaj === "kamienica") && Math.hypot(b.o.cx - q.x, b.o.cz - q.z) < 45).length + pl.budynki.filter((b) => b.szyld && Math.hypot(b.o.cx - q.x, b.o.cz - q.z) < 45).length * 4; if (!best || n > best.s) best = { x: q.x, z: q.z, tx: q.tx, tz: q.tz, s: n }; } }
    const b = best ?? { x: 120, z: 0, tx: 1, tz: 0, s: 0 };
    kam.position.set(b.x - b.tx * 18 + b.tz * 1.5, 1.7, b.z - b.tz * 18 - b.tx * 1.5); kam.lookAt(b.x + b.tx * 30, 2.5, b.z + b.tz * 30);
  }
  kam.updateProjectionMatrix();
  for (let i = 0; i < 12; i++) { await new Promise((ok) => requestAnimationFrame(ok)); r.render(sc, kam); }
  await new Promise((ok) => setTimeout(ok, 300)); r.render(sc, kam);
  const info = { ...ot.statystyki, wywolania: r.info.render.calls, trojkaty_klatki: r.info.render.triangles };
  const png = cv.toDataURL("image/png"); r.dispose(); cv.remove();
  return { png, stat: info };
};
