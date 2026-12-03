// Wiatr studia pogody i światła: jedna siła (km/h z generatora pogody) i kierunek (DNA dnia) dla całej sceny —
// flagi kibiców falują mocniej i w rytmie porywów, siatki bramek wybrzuszają się z wiatrem (siatka dzielona na oczka
// w wierzchołkach, brzegi przytwierdzone do ramy), chmury i opady dryfują w tę samą stronę. Porywy: wolny szum czasu
// z DNA (bez losowania w klatce). Łatanie shaderów przez onBeforeCompile ŁAŃCUCHOWO (zachowuje falowanie z dopingu).
import * as THREE from "three";
import type { PlanPogodySwiatla } from "./plan";

export interface Wiatr { /** siła chwilowa 0..1 (z porywami) */ sila: () => number; aktualizuj: (czas: number) => void; podlacz: (scena: THREE.Object3D, siatki: THREE.Mesh[]) => void }

export function wiatrSceny(p: PlanPogodySwiatla): Wiatr {
  const baza = Math.min(1, p.wiatr.kmh / 45), poryw = Math.min(1, p.wiatr.porywy / 70);
  const uT = { value: 0 }, uA = { value: 0 }, fazy = [(p.dna % 997) / 97, (p.dna % 491) / 53, (p.dna % 211) / 29];
  let sila = baza, ostCzas = -1;
  const podlaczone = new WeakSet<THREE.Material>();
  const latajFlage = (mat: THREE.Material) => {
    if (podlaczone.has(mat)) return; podlaczone.add(mat);
    const pop = mat.onBeforeCompile.bind(mat), klucz = mat.customProgramCacheKey.bind(mat);
    mat.onBeforeCompile = (sh, r) => {
      pop(sh, r);
      sh.uniforms.uWiatrT = uT; sh.uniforms.uWiatrA = uA;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWiatrT; uniform float uWiatrA;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
{ float fu = clamp(uv.x, 0.0, 1.0); float fv = 0.6 + 0.4 * (1.0 - uv.y);
  transformed.z += (sin(uWiatrT * 4.3 + position.x * 1.9) * 0.6 + sin(uWiatrT * 7.7 + position.x * 3.3 + position.y * 2.1) * 0.4) * uWiatrA * 0.32 * fu * fv;
  transformed.y += sin(uWiatrT * 3.1 + position.x * 1.3) * uWiatrA * 0.05 * fu; }`);
    };
    mat.customProgramCacheKey = () => klucz() + "|wiatr";
    mat.needsUpdate = true;
  };
  const latajSiatke = (m: THREE.Mesh) => {
    const mat = m.material as THREE.Material; if (Array.isArray(mat) || podlaczone.has(mat)) return; podlaczone.add(mat);
    const P = (m.geometry as THREE.PlaneGeometry).parameters;
    if (m.geometry.type === "PlaneGeometry" && P && P.widthSegments === 1) { const g = new THREE.PlaneGeometry(P.width, P.height, 16, 6); m.geometry.dispose(); m.geometry = g; }
    // składowa wiatru wzdłuż normalnej siatki (siatka tylna bramki: lokalne z) — wiatr „od boiska” wypycha ją na zewnątrz
    m.updateWorldMatrix(true, false);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld);
    const uSk = { value: n.x * p.wiatr.kier[0] + n.z * p.wiatr.kier[1] };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWiatrT = uT; sh.uniforms.uWiatrA = uA; sh.uniforms.uWiatrSk = uSk;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWiatrT; uniform float uWiatrA; uniform float uWiatrSk;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
{ float obw = sin(uv.x * 3.14159) * sin(uv.y * 3.14159); // brzegi na ramie
  transformed.z += obw * uWiatrA * (uWiatrSk * 0.22 + sin(uWiatrT * 5.0 + position.x * 2.4 + position.y * 3.0) * 0.05); }`);
    };
    mat.customProgramCacheKey = () => "siatka-wiatr"; mat.needsUpdate = true;
  };
  return {
    sila: () => sila,
    aktualizuj: (czas) => {
      // porywy: suma wolnych sinusów z fazami z DNA → 0..1, ostrzejsze szczyty
      const g = 0.5 + 0.5 * (Math.sin(czas * 0.37 + fazy[0]) * 0.5 + Math.sin(czas * 0.91 + fazy[1]) * 0.3 + Math.sin(czas * 2.3 + fazy[2]) * 0.2);
      sila = baza + (poryw - baza) * Math.pow(g, 2.2);
      uA.value = 0.12 + sila * 0.9;
      const dt = ostCzas < 0 ? 0 : Math.max(0, Math.min(0.25, czas - ostCzas)); ostCzas = czas;
      uT.value += dt * (0.7 + sila * 0.8); // całkowanie — zmiana siły nie skacze fazą fal
    },
    podlacz: (scena, siatki) => {
      scena.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (!m || Array.isArray(m) || !(o as THREE.Mesh).isMesh) return;
        let k = ""; try { k = m.customProgramCacheKey(); } catch { k = ""; }
        if (k.startsWith("flaga")) latajFlage(m);
      });
      for (const s of siatki) latajSiatke(s);
    },
  };
}
