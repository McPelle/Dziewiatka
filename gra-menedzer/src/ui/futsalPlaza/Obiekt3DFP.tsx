// 2.1.19 (H48) — hala futsalu i boisko plażowe w 3D na wspólnym silniku renderowania (renderer/scenaZywa: startujScene — fabryka
// WebGPU/WebGL, prerender kadru, oszczędzanie baterii, lekka grafika; jakość obrazu — przez to samo API, bez zmian w systemie 4K).
// Wymiary i linie — z silnika (obiekty.ts, Przepis 1): futsal — boisko dł. × szer., linia środkowa, koło środkowe r = 3 m, pola karne
// (ćwierćokręgi r = 6 m od słupków), punkt karny 6 m i drugi punkt karny 10 m, bramki 3 × 2 m, strefy zmian; plaża — boisko 35–37 × 26–28 m,
// linie z taśmy, pole karne 9 m, bramki 5,5 × 2,2 m, chorągiewki, piasek. Własna grafika gry — bez logo.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as THREE from "three";
import { startujScene } from "../three/renderer/scenaZywa";
import { lekkaGrafika } from "../three/Stadion3DWidok";
import { uproscMaterialy } from "../three/stadion3d";
import { st } from "../styl";

type Obiekt = { nazwa: string; dysc: "futsal" | "plaza"; dl: number; szer: number; pojemnosc: number };

function linia(x1: number, z1: number, x2: number, z2: number, gr: number, m: THREE.Material): THREE.Mesh {
  const dl = Math.hypot(x2 - x1, z2 - z1); const g = new THREE.Mesh(new THREE.PlaneGeometry(dl, gr), m);
  g.rotation.x = -Math.PI / 2; g.rotation.z = -Math.atan2(z2 - z1, x2 - x1); g.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2); return g;
}
function luk(cx: number, cz: number, r: number, a0: number, a1: number, gr: number, m: THREE.Material): THREE.Mesh {
  const g = new THREE.Mesh(new THREE.RingGeometry(r - gr / 2, r + gr / 2, 48, 1, a0, a1 - a0), m); g.rotation.x = -Math.PI / 2; g.position.set(cx, 0.013, cz); return g;
}
function bramka(szer: number, wys: number, x: number, kier: number, kolor: number): THREE.Group {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.4, metalness: 0.2 }); const r = 0.04;
  for (const z of [-szer / 2, szer / 2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wys, 10), m); s.position.set(x, wys / 2, z); g.add(s); }
  const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, szer, 10), m); p.rotation.x = Math.PI / 2; p.position.set(x, wys, 0); g.add(p);
  const siatka = new THREE.Mesh(new THREE.BoxGeometry(1, wys, szer), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, wireframe: true }));
  siatka.position.set(x + kier * 0.5, wys / 2, 0); g.add(siatka); return g;
}

/** Budowa sceny obiektu (eksport do testów: liczba linii i wymiary zgodne z Przepisem 1). */
export function zbudujObiektFP(o: Obiekt): { scena: THREE.Group; elementy: Record<string, number> } {
  const g = new THREE.Group(); const L = o.dl, S = o.szer; const fut = o.dysc === "futsal";
  const gr = fut ? 0.08 : 0.1; const bialy = new THREE.MeshStandardMaterial({ color: fut ? 0xffffff : 0x1f5fbf, roughness: 0.6 });
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(L + 8, S + 8), new THREE.MeshStandardMaterial({ color: fut ? 0xc68a4e : 0xe9d6a3, roughness: fut ? 0.35 : 0.95 }));
  pod.rotation.x = -Math.PI / 2; g.add(pod); let linie = 0; const dodaj = (m: THREE.Mesh) => { g.add(m); linie++; };
  dodaj(linia(-L / 2, -S / 2, L / 2, -S / 2, gr, bialy)); dodaj(linia(-L / 2, S / 2, L / 2, S / 2, gr, bialy));
  dodaj(linia(-L / 2, -S / 2, -L / 2, S / 2, gr, bialy)); dodaj(linia(L / 2, -S / 2, L / 2, S / 2, gr, bialy));
  if (fut) {
    dodaj(linia(0, -S / 2, 0, S / 2, gr, bialy)); dodaj(luk(0, 0, 3, 0, Math.PI * 2, gr, bialy));
    for (const k of [-1, 1]) { const x = k * L / 2; // pole karne: ćwierćokręgi r = 6 m od słupków + odcinek 3 m (Przepis 1)
      dodaj(luk(x, -1.5, 6, k < 0 ? -Math.PI / 2 : Math.PI / 2, k < 0 ? 0 : Math.PI, gr, bialy)); dodaj(luk(x, 1.5, 6, k < 0 ? 0 : Math.PI / 2, k < 0 ? Math.PI / 2 : Math.PI, gr, bialy));
      dodaj(linia(x - k * 6, -1.5, x - k * 6, 1.5, gr, bialy));
      for (const d of [6, 10]) dodaj(luk(x - k * d, 0, 0.1, 0, Math.PI * 2, 0.2, bialy)); // punkt karny 6 m, drugi punkt karny 10 m
      g.add(bramka(3, 2, x, k, 0xd62828)); }
  } else {
    for (const k of [-1, 1]) { const x = k * L / 2; dodaj(linia(x - k * 9, -S / 2, x - k * 9, S / 2, gr, new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.6 }))); g.add(bramka(5.5, 2.2, x, k, 0xffd23f)); }
    for (const [x, z] of [[-L / 2, -S / 2], [L / 2, -S / 2], [-L / 2, S / 2], [L / 2, S / 2]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xff6b35 })); c.position.set(x, 0.75, z); g.add(c); }
    const morze = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.MeshStandardMaterial({ color: 0x2a7fb8, roughness: 0.2, metalness: 0.3 })); morze.rotation.x = -Math.PI / 2; morze.position.set(0, -0.05, -S / 2 - 70); g.add(morze);
  }
  // trybuny (hala: wzdłuż boku; plaża: tymczasowe rusztowania) — rzędy wg pojemności (model)
  const rzedy = Math.max(3, Math.min(14, Math.round(o.pojemnosc / Math.max(1, L) / 2.2))); const trib = new THREE.MeshStandardMaterial({ color: fut ? 0x3d5a80 : 0x9aa5b1, roughness: 0.7 });
  for (let i = 0; i < rzedy; i++) for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.45, 0.8), trib); b.position.set(0, 0.25 + i * 0.45, k * (S / 2 + 3 + i * 0.8)); g.add(b); }
  if (fut) { const sufit = new THREE.Mesh(new THREE.PlaneGeometry(L + 30, S + 30), new THREE.MeshStandardMaterial({ color: 0x8d99ae, side: THREE.BackSide })); sufit.rotation.x = -Math.PI / 2; sufit.position.y = 12; g.add(sufit); }
  return { scena: g, elementy: { linie, rzedy } };
}

export function Obiekt3DFP({ obiekt }: { obiekt: Obiekt }) {
  const host = useRef<any>(null); const [brak, setBrak] = useState(false);
  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null; if (!el || typeof document === "undefined") { setBrak(true); return; }
    const lekka = lekkaGrafika();
    return startujScene(el, { nazwa: "obiektFP", antialias: !lekka, tylkoWebGL: lekka }, (sz) => {
      const r = sz.renderer; const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 2)); r.setSize(W(), H()); r.toneMapping = THREE.ACESFilmicToneMapping;
      const scena = new THREE.Scene(); scena.background = new THREE.Color(obiekt.dysc === "futsal" ? 0x1b263b : 0x87ceeb);
      scena.add(new THREE.HemisphereLight(0xffffff, 0x444444, obiekt.dysc === "futsal" ? 0.9 : 1.2));
      const sl = new THREE.DirectionalLight(0xffffff, obiekt.dysc === "futsal" ? 0.8 : 1.4); sl.position.set(10, 25, 12); scena.add(sl);
      scena.add(zbudujObiektFP(obiekt).scena); if (lekka) uproscMaterialy(scena);
      const cam = new THREE.PerspectiveCamera(45, W() / H(), 0.1, 600);
      let raf = 0, t = 0, ost = performance.now();
      const petla = () => { raf = requestAnimationFrame(petla); const n = performance.now(); if (!sz.czyRysowac(n)) { ost = n; return; } t += Math.min(0.05, (n - ost) / 1000); ost = n;
        const R = Math.max(obiekt.dl, obiekt.szer) * 0.9; cam.position.set(Math.cos(t * 0.15) * R, 14, Math.sin(t * 0.15) * R); cam.lookAt(0, 0, 0); sz.klatka(scena, cam); };
      raf = requestAnimationFrame(petla);
      const resize = () => { r.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }; window.addEventListener("resize", resize);
      return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); sz.zwolnij(scena); };
    }, () => setBrak(true));
  }, [obiekt.nazwa, obiekt.dl, obiekt.szer, obiekt.dysc, obiekt.pojemnosc]);
  return (
    <View>
      <View ref={host} style={{ height: 220, borderRadius: 8, overflow: "hidden", backgroundColor: "#0d1b2a" }} />
      {brak ? <Text style={[st.maly, { marginTop: 4 }]}>Widok 3D niedostępny na tym urządzeniu.</Text> : null}
    </View>
  );
}
