// Tatuaże na modelu 3D (ui/three/tatuaze3d.ts) — podgląd w profilu iPhone (390×844, DPR 2): osoby z danymi tatuaze
// (1 — jedna ręka, 2 — obie; wzory generowane z DNA, nie kopie prawdziwych) oraz kontrola: GENEROWANY imiennik tej samej
// osoby (realna: false) — bez tatuaży i bez innych cech realnej osoby. Bundlowany przez ../zrzuty.mjs --tatuaze.
import * as THREE from "three";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj, type Postac } from "../../../src/ui/three/zawodnik3d";
import { budowaOsoby } from "../../../src/engine/budowa";
import { dnaOsoby } from "../../../src/engine/dna";
import { parametryTwarzy, type OsobaTwarzy } from "../../../src/ui/three/twarzParametry";
import { kolorSkory3D, kolorWlosow3D, lysyModel } from "../../../src/ui/three/twarzModelu";

const OSOBY: { imie: string; nazwisko: string; kraj: string; wiek: number; realna: boolean; kit: [string, string] }[] = [
  { imie: "Bruno", nazwisko: "Fernandes", kraj: "Portugalia", wiek: 31, realna: true, kit: ["#c8102e", "#ffffff"] },
  { imie: "Declan", nazwisko: "Rice", kraj: "Anglia", wiek: 27, realna: true, kit: ["#f4f4f4", "#1d2d6b"] },
  { imie: "Miguel", nazwisko: "Almirón", kraj: "Paragwaj", wiek: 32, realna: true, kit: ["#1a1a1a", "#ffffff"] },
  { imie: "Bruno", nazwisko: "Fernandes", kraj: "Portugalia", wiek: 31, realna: false, kit: ["#2a6e3f", "#ffffff"] }, // generowany imiennik
];

export async function start() {
  await ladujModele();
  const W = 390, DPR = 2;
  document.body.style.cssText = "margin:0;background:#0b1220;font:12px system-ui;color:#dfe8f2";
  const tytul = (t: string) => { const h = document.createElement("div"); h.style.cssText = "padding:8px 10px 4px;font-weight:700;font-size:14px"; h.textContent = t; document.body.appendChild(h); };
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x5d7690);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.4));
  const sl = new THREE.DirectionalLight(0xffffff, 1.8); sl.position.set(2, 5, 9); scena.add(sl);
  const postacie: Postac[] = [];
  const odst = 0.95, x0 = -((OSOBY.length - 1) * odst) / 2;
  OSOBY.forEach((o, i) => {
    const id = `${o.imie} ${o.nazwisko}|${o.realna ? "real" : "gen"}`, dna = dnaOsoby("zawodnik", id);
    const twarzOs: OsobaTwarzy = { dna, seed: o.imie + o.nazwisko, ...(o.realna ? { realna: true } : {}), wiek: o.wiek, kraj: o.kraj, rola: "zawodnik" };
    const pt = parametryTwarzy(twarzOs), hex = (c: THREE.Color) => "#" + c.getHexString(THREE.SRGBColorSpace);
    const budowa = budowaOsoby({ dna, id }, "zawodnik", { pozycja: "POM" });
    const p = stworzPostac({ budowa, dna, rola: "zawodnik", osoba: id, koszulka: o.kit[0], dodatek: o.kit[1], spodenki: o.kit[1], getry: o.kit[0], nr: 8 + i, seed: i * 17 + 3, model: true,
      twarzOs, skora: hex(kolorSkory3D(pt)), wlosy: hex(kolorWlosow3D(pt)), lysy: lysyModel(pt), styl: [0, 1, 2, 3, 4, 2, 2, 2][pt.fryzura] ?? 0, zarost: pt.zarost >= 2 && pt.zarost <= 4 });
    p.g.position.set(x0 + i * odst, 0, 0); scena.add(p.g); postacie.push(p);
    (p as Postac & { _o?: typeof o; _t?: number })._o = o; (p as Postac & { _t?: number })._t = pt.tatuaze ?? 0;
  });
  const ujecie = async (H: number, kam: THREE.PerspectiveCamera) => {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(DPR); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(r.domElement);
    for (let k = 0; k < 16; k++) { for (const p of postacie) animuj(p, 0, 1 / 30); r.render(scena, kam); await new Promise((ok) => setTimeout(ok, 15)); }
    return kam;
  };
  tytul("Tatuaże 3D — model meczowy (generowane wzory)");
  const H1 = 360; const k1 = new THREE.PerspectiveCamera(24, W / H1, 0.1, 100); k1.position.set(0, 1.15, 9.6); k1.lookAt(0, 0.98, 0);
  await ujecie(H1, k1);
  const podpisy = document.createElement("div"); podpisy.style.cssText = `position:relative;width:${W}px;height:40px`;
  postacie.forEach((p) => { const v = new THREE.Vector3(); p.g.getWorldPosition(v); v.project(k1); const o = (p as Postac & { _o: typeof OSOBY[number]; _t: number });
    const d = document.createElement("div"); d.style.cssText = `position:absolute;left:${((v.x + 1) / 2) * W - 48}px;width:96px;text-align:center;font-size:10px;line-height:1.25`;
    d.innerHTML = `${o._o.nazwisko}<br>${o._o.realna ? `tatuaże: ${o._t === 2 ? "obie ręce" : o._t === 1 ? "jedna ręka" : "—"}` : "generowany imiennik"}`; podpisy.appendChild(d); });
  document.body.appendChild(podpisy);
  // zbliżenie przedramion dwóch pierwszych osób (kamera telewizyjna z przodu, lekko z góry)
  tytul("Zbliżenie: przedramiona");
  const H2 = 300; const k2 = new THREE.PerspectiveCamera(16, W / H2, 0.1, 100); k2.position.set(x0 + odst * 0.5, 1.35, 5.2); k2.lookAt(x0 + odst * 0.5, 1.12, 0);
  await ujecie(H2, k2);
  tytul("Zbliżenie: bok (zewnętrzna strona ręki)");
  const k3 = new THREE.PerspectiveCamera(16, W / H2, 0.1, 100); k3.position.set(x0 - 3.2, 1.3, 3.6); k3.lookAt(x0 + 0.1, 1.12, 0);
  await ujecie(H2, k3);
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
