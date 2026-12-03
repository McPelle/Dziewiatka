// Budowa 3D — podgląd sylwetek obok siebie (bundlowany esbuildem przez scripts/budowa3d/szereg.mjs).
// Ten sam kod co gra: stworzPostac → stworzModel → sylwetka3d (wzrost w cm, szerokość z wagi/BMI i somatotypu).
import * as THREE from "three";
import { ladujModele, klatkaRig } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj, ustawPozeZdjecia, type Postac, type PozaZdjecia } from "../../../src/ui/three/zawodnik3d";
import { budowaOsoby, opisBudowy, type RolaBudowy } from "../../../src/engine/budowa";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import { nalozSylwetke, type Sylwetka } from "../../../src/ui/three/sylwetka3d";

type Os = { opis: string; rola: RolaOsoby; rb: RolaBudowy; wzrost?: number; waga?: number; cywil?: boolean; kol: string; poziom?: number; skocz?: number };
const OSOBY: Os[] = [
  { opis: "160/80", rola: "zawodnik", rb: "zawodnik", wzrost: 160, waga: 80, kol: "#c8102e", poziom: 8, skocz: 30 },
  { opis: "165/58", rola: "zawodnik", rb: "zawodnik", wzrost: 165, waga: 58, kol: "#c8102e" },
  { opis: "180/75", rola: "zawodnik", rb: "zawodnik", wzrost: 180, waga: 75, kol: "#c8102e" },
  { opis: "193/72", rola: "zawodnik", rb: "zawodnik", wzrost: 193, waga: 72, kol: "#c8102e", skocz: 88 },
  { opis: "195/95", rola: "zawodnik", rb: "zawodnik", wzrost: 195, waga: 95, kol: "#c8102e" },
  { opis: "BR 198", rola: "bramkarz", rb: "bramkarz", wzrost: 198, kol: "#1fa34a" },
  { opis: "sędzia", rola: "sedzia", rb: "sedzia", kol: "#f2c230" },
  { opis: "kibic", rola: "kibic", rb: "kibic", wzrost: 176, waga: 104, cywil: true, kol: "#3d5a8a" },
  { opis: "ochrona 188/104", rola: "steward", rb: "porzadkowy", wzrost: 188, waga: 104, cywil: true, kol: "#ff8a00" },
];

export async function start() {
  const par = new URLSearchParams(location.search);
  const widok = par.get("widok") ?? "przod"; // przod | bok | bieg | glowka
  await ladujModele();
  await new Promise((r) => setTimeout(r, 300));
  const W = 1600, H = 900;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.style.cssText = "margin:0;background:#0b1220;font:13px system-ui;color:#dfe8f2";
  document.body.appendChild(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x9fb3c8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  const sl = new THREE.DirectionalLight(0xffffff, 1.6); sl.position.set(3, 6, 8); scena.add(sl);
  // podłoga i miara (co 10 cm, grubsze 160/180/200)
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshLambertMaterial({ color: 0x4f7a3e })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
  const odst = 0.7, x0 = -((OSOBY.length - 1) * odst) / 2;
  for (let cm = 150; cm <= 210; cm += 10) {
    const gr = cm % 20 === 0 ? 0.008 : 0.003;
    const l = new THREE.Mesh(new THREE.BoxGeometry(OSOBY.length * odst + 0.6, gr, 0.002), new THREE.MeshBasicMaterial({ color: cm === 180 ? 0xffffff : 0x223344 }));
    l.position.set(0, cm / 100, -0.6); scena.add(l);
  }
  const postacie: Postac[] = [];
  const etykiety: string[] = [];
  if (par.has("cywile")) { OSOBY.length = 0; OSOBY.push({ opis: "piłkarz 180", rola: "zawodnik", rb: "zawodnik", wzrost: 180, waga: 75, kol: "#c8102e" }, { opis: "cywil-rola zaw.", rola: "zawodnik", rb: "zawodnik", wzrost: 180, waga: 75, cywil: true, kol: "#3d5a8a" }, { opis: "cywil kibic", rola: "kibic", rb: "kibic", wzrost: 180, waga: 75, cywil: true, kol: "#3d5a8a" }, { opis: "cywil trener", rola: "trener", rb: "trener", wzrost: 180, waga: 75, cywil: true, kol: "#1d2536" }); }
  OSOBY.forEach((o, i) => {
    const id = `budowa3d-${i}`, dna = dnaOsoby(o.rola, id);
    const budowa = budowaOsoby({ wzrost: o.wzrost, waga: o.waga, dna, id }, o.rb, { poziom: o.poziom, pozycja: o.rola === "bramkarz" ? "BR" : undefined });
    const p = stworzPostac({ budowa, dna, rola: o.rola, osoba: id, koszulka: o.kol, dodatek: "#ffffff", spodenki: o.cywil ? "#1d2536" : "#111111", getry: o.kol, nr: o.cywil ? 0 : 7 + i, seed: i * 31 + 5, model: true, cywil: o.cywil, napis: o.rb === "porzadkowy" ? "OCHRONA" : undefined, naszywka: o.rola === "sedzia", skocz: o.skocz });
    p.g.position.set(x0 + i * odst, 0, 0);
    if (widok === "bok") p.g.rotation.y = Math.PI / 2;
    if (widok === "tyl") p.g.rotation.y = Math.PI;
    scena.add(p.g); postacie.push(p);
    // znacznik wzrostu (cm) za postacią — kontrola na zrzucie
    const zn = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.006, 0.002), new THREE.MeshBasicMaterial({ color: 0xff2020 })); zn.position.set(p.g.position.x, budowa.wzrost / 100, -0.5); scena.add(zn);
    const s = p.g.userData.sylwetka as Sylwetka | undefined;
    etykiety.push(`${o.opis}<br>${opisBudowy(budowa, o.rb === "zawodnik" || o.rb === "bramkarz")}<br>k=${s?.k.toFixed(3)} szer=${s?.szer.toFixed(2)} bezwł=${s?.bezwl.toFixed(2)} wyskok+${Math.round((s?.skok ?? 0) * (s?.k ?? 1) * 100)} cm`);
  });
  // kamera z daleka (teleobiektyw) — proporcje bez zniekształceń perspektywy
  const cam = new THREE.PerspectiveCamera(widok === "blisko" ? 2.2 : 3.6, W / H, 1, 200);
  const cx = widok === "blisko" ? x0 + 2 * odst : 0; cam.position.set(cx, 1.12, 58); cam.lookAt(cx, 1.12, 0);
  if (widok === "blisko") { cam.position.set(cx + 20, 1.6, 54); cam.lookAt(cx, 1.05, 0); }
  if (widok === "twarz") { const i = +(par.get("i") ?? 2), x = x0 + i * odst, h = postacie[i].rig?.korzen.getObjectByName("head"); const v0 = new THREE.Vector3(x, 1.75, 0); postacie[i].g.updateMatrixWorld(true); h?.getWorldPosition(v0); cam.fov = 0.45; cam.updateProjectionMatrix(); cam.position.set(v0.x + 6, v0.y + 1.5, 57); cam.lookAt(v0.x, v0.y + 0.05, v0.z); }
  if (widok.startsWith("jeden")) { const i = +(par.get("i") ?? 0), x = x0 + i * odst; cam.fov = 1.1; cam.updateProjectionMatrix(); cam.position.set(x + 8, 1.2, 57); cam.lookAt(x, 0.85, 0); }
  // animacja: stanie (pozy) albo bieg / główka
  const t0 = performance.now();
  // zdjęcie drużyny: poza ustawiona od razu, JEDNA klatka bez pętli animacji (jak render zdjęcia) — kontrola braku pozy T
  const POZY: PozaZdjecia[] = ["stoi", "rekeZaPlecami", "rekeSkrzyz", "rekeNaBiodrach", "siedzi", "siedziRekeSkrzyz", "trzymaSzal", "stoi", "rekeZaPlecami"];
  if (widok === "zdjecie") postacie.forEach((p, i) => { ustawPozeZdjecia(p, POZY[i % POZY.length], i * 0.13); if (/^siedzi/.test(POZY[i % POZY.length])) { const kr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.43 * p.g.scale.y, 0.45), new THREE.MeshStandardMaterial({ color: 0x777777 })); kr.position.set(p.g.position.x, 0.215 * p.g.scale.y, -0.08); scena.add(kr); } etykiety[i] += "<br>poza: " + POZY[i % POZY.length]; });
  const ileKl = widok === "zdjecie" ? 1 : widok === "glowka" ? 7 : 40;
  for (let k = 0; k < ileKl; k++) {
    for (const p of postacie) {
      if (widok === "bieg" || widok === "sprint") { p.g.rotation.y = Math.PI / 2; p.g.position.x += (widok === "sprint" ? 6.5 : 3.2) / 30 * (k === ileKl - 1 ? 0.37 : 1); } // ruch wzdłuż kierunku twarzy, krok fazy z drogi
      if (widok !== "zdjecie") animuj(p, widok === "bieg" ? 3.2 : widok === "sprint" ? 6.5 : 0, 1 / 30); if ((widok === "bieg" || widok === "sprint") && p.rig) klatkaRig(p.rig);
      if (widok === "glowka" && k === 2) { p.poza = "glowka"; p.pozaT = 1; }
      if (widok === "glowka" && k === ileKl - 1 && p.rig?.jednorazowa) { const a = p.rig.akcje[p.rig.jednorazowa]; if (a) a.time = 0.66; p.rig.ost = performance.now() / 1000; klatkaRig(p.rig); } // szczyt lotu w klipie
    }
    if (par.has("bezMorf")) for (const p of postacie) p.g.traverse((o) => { const m = o as THREE.Mesh; if (m.morphTargetInfluences) m.morphTargetInfluences.fill(0); }); // diagnostyka: twarz bez morfów
    renderer.render(scena, cam);
    await new Promise((r) => setTimeout(r, widok === "glowka" ? 11 : 30));
  }
  if (widok === "bieg" || widok === "sprint") postacie.forEach((p, i) => { const dx = x0 + i * odst - p.g.position.x; p.g.position.x += dx; if (p.rig) { p.rig.pozPop?.x !== undefined && (p.rig.pozPop.x += dx); } }); // z powrotem w szereg (faza zostaje)
  if (widok === "bieg" || widok === "sprint") renderer.render(scena, cam);
  const ms = performance.now() - t0;
  // koszt nałożenia sylwetki (raz przy tworzeniu postaci): 100× na istniejącej postaci
  let msSyl = 0; { const p = postacie[0], s0 = p.g.userData.sylwetka as Sylwetka; if (p.rig) { const t1 = performance.now(); for (let i = 0; i < 100; i++) nalozSylwetke(p.g, p.rig.korzen, s0.budowa, { barki: 1, nogi: 1, rece: 1 }); msSyl = (performance.now() - t1) / 100; } }
  // pomiar wysokości czubka głowy w świecie (kości) — kontrola „wzrost = cm”
  const v = new THREE.Vector3(), sv = new THREE.Vector3();
  const pomiary = postacie.map((p) => { const h = p.rig?.korzen.getObjectByName("head"); if (!h) return 0; h.getWorldPosition(v); h.getWorldScale(sv); return Math.round((v.y + 0.115 * sv.y - 0.012) * 1000) / 10; });
  const div = document.createElement("div"); div.style.cssText = `display:grid;grid-template-columns:repeat(${OSOBY.length},1fr);width:${W}px;text-align:center;font-size:11px`;
  div.innerHTML = etykiety.map((e, i) => `<div>${e}<br>czubek głowy ${pomiary[i]} cm</div>`).join("");
  document.body.appendChild(div);
  const r0 = postacie[0].rig;
  const wagi = postacie.map((p) => p.rig ? Object.fromEntries(Object.entries(p.rig.akcje).filter(([, a]) => a.isRunning() && a.getEffectiveWeight() > 0.01).map(([n, a]) => [n, +a.getEffectiveWeight().toFixed(2)])) : {});
  // pochylenie kości w świecie (kąt osi Y kości od pionu, w stopniach) — kontrola postawy
  const pochyl = postacie.map((p) => Object.fromEntries(["pelvis", "spine_03", "neck_01", "thigh_l", "calf_l"].map((n) => { const b = p.rig?.korzen.getObjectByName(n); if (!b) return [n, null]; const q = new THREE.Quaternion(); b.getWorldQuaternion(q); const y = new THREE.Vector3(0, 1, 0).applyQuaternion(q); return [n, Math.round(Math.acos(Math.min(1, Math.abs(y.y))) * 180 / Math.PI)]; })));
  (window as unknown as { wynik: unknown }).wynik = { msSylwetkaNaPostac: msSyl, ms, pomiary, wagi, pochyl, gen: r0?.gen, faza: r0?.faza, jedn: r0?.jednorazowa, poza: postacie[0].poza, vAkt: r0?.vAkt, tr: r0?.akcje.trucht?.weight, trE: r0?.akcje.trucht?.enabled, trR: r0?.akcje.trucht?.isRunning(), cykl: postacie.map((p) => +(((p.rig?.Lkroku ?? 0) * p.g.scale.y)).toFixed(2)), klipy: r0 ? Object.keys(r0.akcje).length : 0 };
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
start();
