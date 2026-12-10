// Arkusz zrzutów korków (#1156) — bundlowany przez scripts/korki/arkusz.mjs. Ten sam kod co gra: generatorKorkow → kompletMeczowy
// (buty + WzorButa3d) → pilkarzModel → korki3d (shader: znak marki, wzór, krój, zużycie).
//  ?tryb=pary    — 44 pary butów różnych zawodników (Ekstraklasa … klasa B, kadry) z boku, podpis: model i kolorystyka;
//  ?tryb=druzyna — 11 zawodników jednej drużyny (zbliżenie na stopy w scenie meczu) + pomiar czasu klatki (22 postacie z butami).
import { teksturaLogo, logaGotowe } from "../../src/ui/three/teksturaLogo";
import * as THREE from "three";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { animuj, stworzPostac, type Postac } from "../../src/ui/three/zawodnik3d";
import { rejestrujDruzyneSprzetu, butyNaMecz, wzorButa3d, MARKI, type OsobaSprzetu } from "../../src/engine/generatorKorkow";
import { uriLogo } from "../../src/ui/logoSponsora";
import { haszDna } from "../../src/engine/dna";

const tryb = new URLSearchParams(location.search).get("tryb") ?? "pary";
const POZ = ["BR", "OBR", "OBR", "OBR", "OBR", "POM", "POM", "POM", "NAP", "NAP", "POM"];
function druzyna(nazwa: string, poziom: number, n: number) {
  const os: OsobaSprzetu[] = Array.from({ length: n }, (_, i) => { const id = `${nazwa}:${i}`; return { id, dna: haszDna(id), wiek: 18 + ((i * 7) % 17), umiej: Math.max(20, 80 - poziom * 6 + (i % 9)), poz: POZ[i % 11], bramkarz: i === 0, poziom, imie: "Jan", nazwisko: `Zawodnik${i}`, kraj: "POL" }; });
  const m = rejestrujDruzyneSprzetu(nazwa, os, { sezon: 2026, data: new Date(2026, 9, 15), nawierzchniaDomowa: poziom >= 5 ? "sztuczna" : "naturalna" });
  return os.map((o) => m.get(o.id)!);
}
export async function start() {
  document.body.style.cssText = "margin:0;background:#141b26;font:11px system-ui;color:#cfd8e3";
  await ladujModelPilkarza();
  const pary = tryb === "pary";
  const W = pary ? 230 : 390, H = pary ? 150 : 300;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(pary ? 1 : 2); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x4a5562);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x3a4048, 1.25)); const sl = new THREE.DirectionalLight(0xffffff, 2.3); sl.position.set(1.5, 3, 2.5); scena.add(sl);
  const ziemia = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 1 })); ziemia.rotation.x = -Math.PI / 2; scena.add(ziemia);
  const kam = new THREE.PerspectiveCamera(24, W / H, 0.01, 60);
  const mk = (b: ReturnType<typeof druzyna>[number], i: number, getry: string, naw: "naturalna" | "sztuczna"): Postac => {
    const m = butyNaMecz(b, { nawierzchnia: naw });
    return stworzPostac({ model: true, rola: i === 0 ? "bramkarz" : "zawodnik", osoba: b.id, seed: i, koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry, nr: i + 1,
      buty: b.kolorystyka.baza, butyAkcent: b.kolorystyka.akcent, korki: m.korki3d, butyWzor: wzorButa3d(b) } as Parameters<typeof stworzPostac>[0]);
  };
  if (pary) {
    const lista = [...druzyna("Ekstraklasa", 1, 12), ...druzyna("Kadra", 0, 6), ...druzyna("ILiga", 2, 6), ...druzyna("IIIliga", 4, 8), ...druzyna("Okregowka", 6, 6), ...druzyna("KlasaB", 8, 8)];
    for (const b of lista) teksturaLogo(b.marka.logo ? b.marka.nazwa : undefined); await logaGotowe(); // 1.6.3: znaki marek (tekstury SVG) przed pierwszą klatką
    const tab = document.createElement("div"); tab.style.cssText = `display:grid;grid-template-columns:repeat(5,${W}px);gap:5px;padding:6px`; document.body.appendChild(tab);
    for (const [i, b] of lista.entries()) {
      const p = mk(b, i % 11 === 0 ? 1 : i, "#f4f4f4", "naturalna"); scena.add(p.g); animuj(p, 0, 0.016); p.g.updateMatrixWorld(true);
      kam.position.set(0.85, 0.14, 0.32); kam.lookAt(0.12, 0.07, 0.05); kam.updateProjectionMatrix(); r.render(scena, kam); scena.remove(p.g);
      const box = document.createElement("div"); const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d")!.drawImage(r.domElement, 0, 0, W, H); box.appendChild(c);
      const t = document.createElement("div"); t.style.cssText = "padding:2px 3px;line-height:1.25"; t.textContent = `${b.model} · ${b.kolorystyka.nazwa} · ${b.kroj}${b.zuzycie.stan === "sklejone" ? " · sklejone" : ""}`; box.appendChild(t); tab.appendChild(box);
    }
    // 1.6.3: znaki marek butów bez tła — na jasnym, ciemnym i kolorowym tle (przezroczystość)
    const zn = document.createElement("div"); zn.style.cssText = "display:grid;grid-template-columns:repeat(10,116px);gap:4px;padding:6px"; document.body.appendChild(zn);
    for (const m of MARKI) {
      const box = document.createElement("div"); box.style.cssText = "font:11px sans-serif;text-align:center";
      const rz = document.createElement("div"); rz.style.cssText = "display:flex";
      for (const tlo of ["#f2f2f2", "#141820", m.kolor]) { const im = document.createElement("img"); im.src = uriLogo(m.nazwa, { uklad: "znak", sprzet: true }); im.style.cssText = `width:36px;height:36px;padding:1px;background:${tlo}`; rz.appendChild(im); }
      box.appendChild(rz); const t = document.createElement("div"); t.textContent = m.nazwa; box.appendChild(t); zn.appendChild(box);
    }
    await new Promise((ok) => setTimeout(ok, 800));
  } else {
    const d = druzyna("Lech-test", 1, 11);
    const tytul = document.createElement("div"); tytul.style.cssText = "padding:6px;font-weight:700"; tytul.textContent = "11 zawodników jednej drużyny — buty unikalne (rejestr drużyny)"; document.body.appendChild(tytul);
    const postacie: Postac[] = d.map((b, i) => { const p = mk(b, i, "#c8102e", "naturalna"); p.g.position.set((i - 5) * 0.55, 0, 0); scena.add(p.g); animuj(p, 0, 0.016); return p; });
    kam.fov = 34; kam.position.set(0, 0.7, 9.5); kam.lookAt(0, 0.25, 0); kam.updateProjectionMatrix(); r.render(scena, kam);
    const c1 = document.createElement("canvas"); c1.width = W * 2; c1.height = H * 2; c1.style.width = W + "px"; c1.getContext("2d")!.drawImage(r.domElement, 0, 0); document.body.appendChild(c1);
    kam.position.set(0, 0.25, 2.2); kam.lookAt(0, 0.08, 0); kam.fov = 30; kam.updateProjectionMatrix(); r.render(scena, kam);
    const c2 = document.createElement("canvas"); c2.width = W * 2; c2.height = H * 2; c2.style.width = W + "px"; c2.getContext("2d")!.drawImage(r.domElement, 0, 0); document.body.appendChild(c2);
    const lst = document.createElement("div"); lst.style.cssText = "padding:6px;line-height:1.35"; lst.innerHTML = d.map((b, i) => `${i + 1}. ${b.model} — ${b.kolorystyka.nazwa}`).join("<br>"); document.body.appendChild(lst);
    // pomiar: 22 postacie (druga drużyna obok), kamera meczowa, 60 klatek
    const d2 = druzyna("Rywal-test", 1, 11);
    d2.forEach((b, i) => { const p = mk(b, i, "#1e4fa0", "naturalna"); p.g.position.set((i - 5) * 0.9, 0, -3); scena.add(p.g); postacie.push(p); });
    kam.position.set(0, 8, 16); kam.lookAt(0, 0, -1); kam.fov = 30; kam.updateProjectionMatrix();
    for (let k = 0; k < 5; k++) r.render(scena, kam);
    const t0 = performance.now(); for (let k = 0; k < 60; k++) { for (const p of postacie) animuj(p, 0.3, 0.016); r.render(scena, kam); r.getContext().finish(); }
    const ms = (performance.now() - t0) / 60;
    (window as unknown as { pomiar: object }).pomiar = { msNaKlatke: +ms.toFixed(1), programy: r.info.programs?.length, wywolania: r.info.render.calls, trojkaty: r.info.render.triangles, geometrie: r.info.memory.geometries, tekstury: r.info.memory.textures };
    const pm = document.createElement("div"); pm.style.cssText = "padding:6px;color:#9fe"; pm.textContent = "Pomiar (SwiftShader, 22 postacie): " + JSON.stringify((window as unknown as { pomiar: object }).pomiar); document.body.appendChild(pm);
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.body.append("BŁĄD: " + String(e?.stack ?? e)); (window as unknown as { gotowe: boolean }).gotowe = true; });
