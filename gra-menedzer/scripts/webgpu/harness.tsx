// Harness pomiaru WebGPU / WebGL: prawdziwe komponenty scen gry podpięte pod fabrykę renderera (src/ui/three/renderer),
// wybór sceny i trybu w #hash: scena=kontrolna|naglowek|biuro|menu-stadion|mapa, klub=…, cykle=N (wejście/wyjście sceny N razy).
// Tryb renderera ustawia pomiar.mjs przez localStorage dz_renderer (auto | webgpu | webgl) przed startem strony.
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { nowaGra } from "../../src/engine/swiat";
import { utworzRenderer } from "../../src/ui/three/renderer/utworzRenderer";
import { planPogodySwiatla, swiatloMenu } from "../../src/ui/three/pogodaSwiatlo";
import { ScenaNaglowka } from "../../src/ui/tlo3d/ScenaNaglowka";
import { BiuroTrenera3D } from "../../src/ui/menu/BiuroTrenera3D";
import { Stadion3DMenu } from "../../src/ui/three/Stadion3DMenu";
import { MapaWojewodztwa } from "../../src/ui/MapaWojewodztwa";
import { wczytajDaneGry } from "../../src/ui/zapis";

const q = new URLSearchParams(location.hash.slice(1));
// dane leniwe (kariery, przynależność, UEFA…) przed nowaGra — jak w grze (zapis.ts); bez tego menu-stadion: „karieryStare nie są wczytane”
let s: any, klub: any;
function przygotujGre() {
  s = nowaGra("Pomiar");
  const nazwa = q.get("klub") ?? "Lech Poznań";
  klub = Object.values(s.kluby).find((k: any) => k.nazwa === nazwa) ?? Object.values(s.kluby)[0];
  s.mojKlub = klub.id;
}

/** Scena kontrolna: wyłącznie zgodna z WebGPU — niebo studia pogody (port TSL), 400 brył MeshStandard, cienie słońca, mgła. */
function Kontrolna() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!; let anul = false, stop: (() => void) | null = null;
    utworzRenderer({ nazwa: "kontrolna", antialias: true }).then((u) => {
      if (anul) { u.zwolnij(); return; }
      const W = () => el.clientWidth || 390, H = () => el.clientHeight || 600;
      u.setPixelRatio(Math.min(devicePixelRatio, 2)); u.setSize(W(), H()); el.appendChild(u.domElement);
      u.renderer.shadowMap.enabled = true;
      const sc = new THREE.Scene();
      const plan = planPogodySwiatla({ data: new Date(2026, 8, 15), godz: 16.5, klub, telefon: /iPhone|Android/.test(navigator.userAgent), lekka: false } as any);
      const sw = swiatloMenu(sc, u.renderer, plan);
      sw.slonce.castShadow = true; sw.slonce.shadow.mapSize.set(1024, 1024); Object.assign(sw.slonce.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 400 });
      const ziemia = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.95 }));
      ziemia.rotation.x = -Math.PI / 2; ziemia.receiveShadow = true; sc.add(ziemia);
      const geo = [new THREE.BoxGeometry(2, 2, 2), new THREE.SphereGeometry(1.2, 24, 16), new THREE.CylinderGeometry(0.8, 1, 3, 20)];
      for (let i = 0; i < 400; i++) {
        const m = new THREE.Mesh(geo[i % 3], new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((i * 0.137) % 1, 0.6, 0.5), roughness: 0.4 + (i % 5) * 0.1, metalness: i % 7 === 0 ? 0.8 : 0 }));
        const a = i * 2.39996, r = 6 + Math.sqrt(i) * 3.2; m.position.set(Math.cos(a) * r, 1.2 + (i % 4) * 0.4, Math.sin(a) * r); m.castShadow = m.receiveShadow = true; sc.add(m);
      }
      const cam = new THREE.PerspectiveCamera(50, W() / H(), 0.5, 1000);
      let raf = 0, t = 0, ost = performance.now();
      const petla = () => { raf = requestAnimationFrame(petla); const n = performance.now(); t += Math.min(0.05, (n - ost) / 1000); ost = n;
        cam.position.set(Math.cos(t * 0.2) * 70, 28, Math.sin(t * 0.2) * 70); cam.lookAt(0, 2, 0); sw.aktualizuj(t, cam); u.render(sc, cam); };
      raf = requestAnimationFrame(petla);
      stop = () => { cancelAnimationFrame(raf); u.zwolnij(sc); geo.forEach((g) => g.dispose()); };
    });
    return () => { anul = true; stop?.(); };
  }, []);
  return <div ref={host} style={{ position: "absolute", inset: 0 }} />;
}

function Mapa() {
  useEffect(() => { // włącz makietę 3D (chip „Widok 3D”)
    const t = setInterval(() => { const el = [...document.querySelectorAll("div")].find((d) => d.textContent === "Widok 3D"); if (el) { (el as HTMLElement).click(); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  }, []);
  return <div style={{ position: "absolute", inset: 0, overflow: "auto" }}><MapaWojewodztwa s={s} /></div>;
}

function Scena({ id }: { id: string }) {
  if (id === "kontrolna") return <Kontrolna />;
  if (id === "naglowek") return <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 140 }}><ScenaNaglowka s={s} zakladka={q.get("zakladka") ?? "pulpit"} /></div>;
  if (id === "biuro") return <div style={{ position: "absolute", inset: 0 }}><BiuroTrenera3D s={s} klub={klub} /></div>;
  if (id === "menu-stadion") return <div style={{ position: "absolute", inset: 0 }}><Stadion3DMenu s={s} klub={klub} /></div>;
  if (id === "mapa") return <Mapa />;
  return <div style={{ color: "#fff" }}>nieznana scena {id}</div>;
}

/** Wejście / wyjście sceny sterowane z pomiaru: window.__harness.ustaw(widoczna). */
function Aplikacja() {
  const [wid, setWid] = useState(true); const [klucz, setKlucz] = useState(0);
  (window as any).__harness = { ustaw: (w: boolean) => { setWid(w); if (w) setKlucz((k) => k + 1); } };
  return <div style={{ position: "fixed", inset: 0, background: "#0b1622" }}>{wid && <Scena key={klucz} id={q.get("scena") ?? "kontrolna"} />}</div>;
}
wczytajDaneGry().catch((e) => console.error("dane gry:", e)).then(() => { przygotujGre(); createRoot(document.getElementById("root")!).render(<Aplikacja />); });
