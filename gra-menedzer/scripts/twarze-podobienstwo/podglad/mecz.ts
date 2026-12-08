// Twarze na podobieństwo — modele MECZOWE 3D (stworzPostac → twarzModelu → ta sama ParametryTwarzy co portret): głowy
// zawodników drużyny w szeregu, „przed” (tylko DNA) i „po” (cechy z publicznych danych). Kontrola spójności portret ↔ boisko.
// Bundlowany przez ../zrzuty.mjs --mecz (esbuild API, zaślepka wizerunku jak scripts/budowa3d).
import * as THREE from "three";
import ROSTERY from "../../../assets/rostery-pelne.json";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj, type Postac } from "../../../src/ui/three/zawodnik3d";
import { budowaOsoby } from "../../../src/engine/budowa";
import { budowaRealna } from "../../../src/data/budowaRealna";
import { dnaOsoby } from "../../../src/engine/dna";
import { ustawCechyRealne } from "../../../src/data/cechyRealnych";
import { cechyRealne, parametryTwarzy, type OsobaTwarzy } from "../../../src/ui/three/twarzParametry";
import { kolorSkory3D, kolorWlosow3D, lysyModel } from "../../../src/ui/three/twarzModelu";

export async function start() {
  const par = new URLSearchParams(location.search);
  const przed = par.get("przed") === "1";
  const klub = par.get("klub") ?? "Cracovia";
  const ile = +(par.get("ile") ?? 10);
  await ladujModele();
  const kadra = ((ROSTERY as unknown as Record<string, unknown[][]>)[klub] ?? []) as [string, string, string, string, number, string, string, number, number, number][];
  // najpierw osoby z cechami innymi niż samo BMI (pochodzenie, włosy…), potem reszta
  const z = kadra.map((w) => ({ w, c: cechyRealne({ seed: w[0] + w[1], realna: true }) }))
    .sort((a, b) => Object.keys(b.c ?? {}).length - Object.keys(a.c ?? {}).length).slice(0, ile);
  ustawCechyRealne(!przed);
  const W = 1500, H = 420;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.style.cssText = "margin:0;background:#0b1220;font:12px system-ui;color:#dfe8f2";
  const h = document.createElement("div"); h.style.cssText = "padding:6px;font-weight:bold"; h.textContent = `${klub} — modele meczowe 3D — ${przed ? "PRZED (tylko DNA)" : "PO (dane publiczne + DNA)"}`; document.body.appendChild(h);
  document.body.appendChild(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x6f8aa6);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.5));
  const sl = new THREE.DirectionalLight(0xffffff, 1.7); sl.position.set(2, 5, 9); scena.add(sl);
  const odst = 0.5, x0 = -((z.length - 1) * odst) / 2;
  const postacie: Postac[] = [];
  z.forEach(({ w }, i) => {
    const [imie, nazwisko, poz, data, , kraj, , , , wz] = w;
    const id = `${imie} ${nazwisko}|${data}`, dna = dnaOsoby("zawodnik", id);
    const br = budowaRealna(imie, nazwisko, { dataUr: data, klub });
    const budowa = budowaOsoby({ wzrost: br?.w ?? (wz || undefined), waga: br?.k, dna, id }, poz === "BR" ? "bramkarz" : "zawodnik", { pozycja: poz });
    const wiek = 2026 - +(data.slice(-4) || 2000);
    const rola = poz === "BR" ? "bramkarz" as const : "zawodnik" as const;
    // jak w grze (zawodnik3d.wyglad3D): skóra, włosy i łysina modelu z tych samych parametrów co portret
    const twarzOs: OsobaTwarzy = { dna, seed: imie + nazwisko, realna: true, wiek, kraj: kraj || "Polska", rola };
    const pt = parametryTwarzy(twarzOs), hex = (c: THREE.Color) => "#" + c.getHexString(THREE.SRGBColorSpace);
    const p = stworzPostac({ budowa, dna, rola, osoba: id, koszulka: "#d71920", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#d71920", nr: 2 + i, seed: i * 17 + 3, model: true,
      twarzOs, skora: hex(kolorSkory3D(pt)), wlosy: hex(kolorWlosow3D(pt)), lysy: lysyModel(pt), styl: [0, 1, 2, 3, 4, 2, 2, 2][pt.fryzura] ?? 0, zarost: pt.zarost >= 2 && pt.zarost <= 4 });
    p.g.position.set(x0 + i * odst, 0, 0); scena.add(p.g); postacie.push(p);
  });
  for (let k = 0; k < 20; k++) { for (const p of postacie) animuj(p, 0, 1 / 30); renderer.render(scena, cam()); await new Promise((r) => setTimeout(r, 20)); }
  function cam() { const c = new THREE.PerspectiveCamera(0.62, W / H, 1, 300); c.position.set(0, 1.62, 150); c.lookAt(0, 1.6, 0); return c; }
  // podpisy pod głowami (rzut pozycji głowy na ekran)
  const kam = cam(); const div = document.createElement("div"); div.style.cssText = `position:relative;width:${W}px;height:34px`;
  postacie.forEach((p, i) => { const v = new THREE.Vector3(); p.g.updateMatrixWorld(true); (p.rig?.korzen.getObjectByName("head") ?? p.g).getWorldPosition(v); v.project(kam);
    const d = document.createElement("div"); d.style.cssText = `position:absolute;left:${((v.x + 1) / 2) * W - 60}px;width:120px;text-align:center;font-size:11px`;
    const { w, c } = z[i]; d.innerHTML = `${w[1]}<br>${c ? Object.keys(c).join(", ") : "—"}`; div.appendChild(d); });
  document.body.appendChild(div);
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
