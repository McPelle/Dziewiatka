// 2.1.19 (H48) — hala futsalu i boisko plażowe w 3D na wspólnym silniku renderowania (renderer/scenaZywa: startujScene — fabryka
// WebGPU/WebGL, prerender kadru, oszczędzanie baterii, lekka grafika; jakość obrazu — przez to samo API, bez zmian w systemie 4K).
// Wymiary i linie — z silnika (obiekty.ts, Przepis 1): futsal — boisko dł. × szer., linia środkowa, koło środkowe r = 3 m, pola karne
// (ćwierćokręgi r = 6 m od słupków), punkt karny 6 m i drugi punkt karny 10 m, bramki 3 × 2 m, strefy zmian; plaża — boisko 35–37 × 26–28 m,
// linie z taśmy, pole karne 9 m, bramki 5,5 × 2,2 m, chorągiewki, piasek. Własna grafika gry — bez logo.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { startujScene } from "../three/renderer/scenaZywa";
import { lekkaGrafika } from "../three/Stadion3DWidok";
import { uproscMaterialy } from "../three/stadion3d";
import { fovBazowy } from "../three/realizm3d/operatorTV";
import { zbudujNiebo } from "../three/pogodaSwiatlo/niebo";
import type { PlanPogodySwiatla } from "../three/pogodaSwiatlo/plan";
import { st } from "../styl";
import { zbudujObiektFP, type Obiekt } from "./obiekt3dBudowa";

export function Obiekt3DFP({ obiekt }: { obiekt: Obiekt }) {
  const host = useRef<any>(null); const [brak, setBrak] = useState(false);
  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null; if (!el || typeof document === "undefined") { setBrak(true); return; }
    const lekka = lekkaGrafika();
    return startujScene(el, { nazwa: "obiektFP", antialias: !lekka, tylkoWebGL: true /* odbicie parkietu (Reflector, własny GLSL) */ }, (sz) => {
      const r = sz.renderer; const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 2)); r.setSize(W(), H()); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; // jasny, czysty obraz (wzorzec Gra B)
      const scena = new THREE.Scene(); scena.background = new THREE.Color(obiekt.dysc === "futsal" ? 0x1b263b : 0x87ceeb);
      if (obiekt.dysc !== "futsal") { scena.add(new THREE.HemisphereLight(0xdfefff, 0x8a7656, 1.0)); const sl = new THREE.DirectionalLight(0xfff4e0, 2.6); sl.position.set(30, 28, 22); if (!lekka) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); const sc = sl.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 40; sc.bottom = -40; sc.far = 150; sl.shadow.bias = -0.0005; sl.shadow.normalBias = 0.03; } scena.add(sl); } // słońce z cieniami (areny) // hala ma własne oprawy (hala3d.ts)
      const zb = zbudujObiektFP(obiekt, lekka).scena; scena.add(zb); const mg = zb.userData.mgla as { kolor: number; blisko: number; daleko: number } | undefined; if (mg) scena.fog = new THREE.Fog(mg.kolor, mg.blisko, mg.daleko);
      // niebo areny: to samo co w Mecz3D (pogodaSwiatlo: zbudujNiebo z planu — gradient wg słońca, chmury fbm, tarcza słońca); słońce, ekspozycja i mgła z planu
      const planP = zb.getObjectByName("arenaFP")?.userData.planPogody as PlanPogodySwiatla | undefined; const nieboP = planP && (r as THREE.WebGLRenderer).capabilities ? zbudujNiebo(scena, planP, r as THREE.WebGLRenderer) : undefined;
      if (planP && nieboP) { scena.background = null; (r as THREE.WebGLRenderer).toneMappingExposure = planP.ekspozycja; if (scena.fog instanceof THREE.Fog) scena.fog.color.copy(nieboP.kolory.horyzont); scena.traverse((x) => { if ((x as THREE.DirectionalLight).isDirectionalLight) x.position.copy(planP.slonce.kier).multiplyScalar(60); }); } /* perspektywa powietrzna (areny) */ if (lekka) uproscMaterialy(scena);
      const cam = new THREE.PerspectiveCamera(45, W() / H(), 0.1, 1200);
      // wspólny łańcuch obrazu meczu (Mecz3D): bloom świateł i band LED (hala — parametry nocne, arena — dzienne), OutputPass; lekka — bez
      const hala = obiekt.dysc === "futsal"; const gl = r as THREE.WebGLRenderer;
      const composer = !lekka && gl.capabilities?.isWebGL2 ? new EffectComposer(gl, new THREE.WebGLRenderTarget(W(), H(), { type: THREE.HalfFloatType, samples: 4 })) : null;
      if (composer) { composer.addPass(new RenderPass(scena, cam)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(W(), H()), hala ? 0.35 : 0.2, 0.6, hala ? 0.93 : 0.97) /* parametry obrazu TV z Mecz3D (tvObraz): kwitną światła i LED, nie podłoga */); composer.addPass(new OutputPass()); }
      let raf = 0, t = 0, ost = performance.now(), nk = 0; const ledy = scena.getObjectByName(hala ? "halaFP" : "arenaFP")?.userData.ledy as { aktualizuj: (dt: number) => void } | undefined; // bandy LED (sesja 7) — rotacja reklam
      const petla = () => { raf = requestAnimationFrame(petla); const n = performance.now(); if (!sz.czyRysowac(n)) { ost = n; return; } const dt = Math.min(0.05, (n - ost) / 1000); t += dt; ost = n;
        { // kamera TV jak Mecz3D (sesja 4: operatorTV, małe boisko — rusztowanie 13 m za linią; hala — na galerii przy ścianie), panorama wzdłuż boiska
          const bx = Math.sin(t * 0.12) * obiekt.dl * 0.3; cam.position.set(0, hala ? 7 : 9, obiekt.szer / 2 + (hala ? 6.5 : 13)); const fv = fovBazowy(bx, 0, { rusztowanie: true });
          if (Math.abs(cam.fov - fv) > 0.01) { cam.fov = fv; cam.updateProjectionMatrix(); } cam.lookAt(bx * 0.92, 0, 0); }
        ledy?.aktualizuj(dt); nieboP?.aktualizuj(t);
        if (composer && ++nk > 30) { composer.render(); sz.poKlatce(); } else sz.klatka(scena, cam); }; // pierwsze klatki: kompilacja shaderów w tle (scenaZywa)
      raf = requestAnimationFrame(petla);
      const resize = () => { r.setSize(W(), H()); composer?.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }; window.addEventListener("resize", resize);
      return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); sz.zwolnij(scena, composer ?? undefined); };
    }, () => setBrak(true));
  }, [obiekt.nazwa, obiekt.dl, obiekt.szer, obiekt.dysc, obiekt.pojemnosc]);
  return (
    <View>
      <View ref={host} style={{ height: 220, borderRadius: 8, overflow: "hidden", backgroundColor: "#0d1b2a" }} />
      {brak ? <Text style={[st.maly, { marginTop: 4 }]}>Widok 3D niedostępny na tym urządzeniu.</Text> : null}
    </View>
  );
}
