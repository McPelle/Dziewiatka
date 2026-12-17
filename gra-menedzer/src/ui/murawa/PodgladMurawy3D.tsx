// Podgląd murawy 3D na ekranie „Murawa”: samo boisko z materiałem PBR (src/ui/three/zasoby/murawa.ts) — wybrany wzór
// koszenia, liczba pasów, wysokość trawy (siła pasów), herb w kole środkowym, zużycie, śnieg. Kamera jak w transmisji TV
// powoli przechodzi wzdłuż trybuny, więc widać, jak pasy „zamieniają się” jasny ↔ ciemny (pochylenie źdźbeł względem
// kamery). Przeciągnięcie palcem obraca widok. Ładowany leniwie (three.js w osobnym kawałku) — patrz Murawa.tsx.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as THREE from "three";
import { materialMurawy, ustawMurawe, type WzorKoszenia } from "../three/zasoby/murawa";
import { zwolnijWidok } from "../three/sprzatanie";
import { lekkaGrafika } from "../leniwe/grafika";
import { podepnijDiagnostyke } from "../three/renderer/utworzRenderer";

export interface PropsPodgladu {
  poziom: number; wzor: WzorKoszenia; pasy: number; wysokosc: number; logo: boolean;
  zuzycie: number; sztuczna: boolean; snieg: boolean; mokro: boolean; wymiary: [number, number]; wysokoscWidoku?: number;
}

export function PodgladMurawy3D(p: PropsPodgladu) {
  const host = useRef<any>(null);
  const mats = useRef<THREE.Material[]>([]);
  const [blad, setBlad] = useState(false);
  const kat = useRef({ a: 0.0, reka: false, x0: 0, a0: 0 });

  useEffect(() => {
    const el = host.current as HTMLElement | null; if (!el || typeof window === "undefined") return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" }); } catch { setBlad(true); return; }
    podepnijDiagnostyke(renderer, "murawa");
    const lekka = lekkaGrafika();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block", touchAction: "pan-y" });
    el.appendChild(renderer.domElement);
    const scena = new THREE.Scene(); scena.background = new THREE.Color("#9cc3e6");
    const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 600);
    scena.add(new THREE.HemisphereLight(0xdfefff, 0x2a3a1a, 1.25));
    const slonce = new THREE.DirectionalLight(0xfff3dd, 2.2); slonce.position.set(-40, 70, 30); scena.add(slonce);
    const [dl, sz] = p.wymiary;
    const wsp = { poziom: p.poziom, wzor: p.wzor, pasy: p.pasy, wysokosc: p.wysokosc, logo: p.logo, zuzycie: p.zuzycie, sztuczna: p.sztuczna, snieg: p.snieg, mokro: p.mokro ? 1 : 0, ziarno: 321, proste: lekka };
    const otoczenie = new THREE.Mesh(new THREE.PlaneGeometry(dl + 16, sz + 12), materialMurawy({ ...wsp, linie: false }));
    otoczenie.rotation.x = -Math.PI / 2; scena.add(otoczenie);
    const pole = new THREE.Mesh(new THREE.PlaneGeometry(dl, sz), materialMurawy({ ...wsp, linie: true, wymiary: [dl, sz] }));
    pole.rotation.x = -Math.PI / 2; pole.position.y = 0.01; scena.add(pole);
    // reklamy wokół boiska — skala i horyzont
    const banda = new THREE.Mesh(new THREE.BoxGeometry(dl + 14, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: 0x1b2a44, roughness: 0.6 }));
    banda.position.set(0, 0.45, -(sz / 2 + 5.5)); scena.add(banda);
    for (const s of [-1, 1]) { // bramki
      const b = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const sl = (x: number, y: number, z: number, w: number, h: number, d: number) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); b.add(g); };
      sl(0, 1.22, -3.66, 0.12, 2.44, 0.12); sl(0, 1.22, 3.66, 0.12, 2.44, 0.12); sl(0, 2.44, 0, 0.12, 0.12, 7.44);
      b.position.x = s * dl / 2; scena.add(b);
    }
    mats.current = [otoczenie.material as THREE.Material, pole.material as THREE.Material];
    let raf = 0, t0 = performance.now(), ost = 0, zyje = true;
    const rozmiar = () => { const w = el.clientWidth || 360, h = el.clientHeight || 220; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    rozmiar();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(rozmiar) : null; ro?.observe(el);
    const petla = (t: number) => {
      if (!zyje) return; raf = requestAnimationFrame(petla);
      if (t - ost < 33 || (typeof document !== "undefined" && document.hidden)) return; ost = t;
      const k = kat.current; if (!k.reka) k.a = Math.sin((t - t0) / 7000) * 0.95; // kamera TV przesuwa się wzdłuż trybuny
      const r = 78, a = k.a;
      cam.position.set(Math.sin(a) * r, 30, Math.cos(a) * r); cam.lookAt(0, 0, 0);
      renderer.render(scena, cam);
    };
    raf = requestAnimationFrame(petla);
    const dol = (e: PointerEvent) => { kat.current.reka = true; kat.current.x0 = e.clientX; kat.current.a0 = kat.current.a; };
    const ruch = (e: PointerEvent) => { if (!kat.current.reka || !(e.buttons & 1) && e.pointerType === "mouse") return; kat.current.a = Math.max(-1.4, Math.min(1.4, kat.current.a0 + (e.clientX - kat.current.x0) / 180)); };
    const gora = () => { kat.current.reka = false; t0 = performance.now() - Math.asin(Math.max(-1, Math.min(1, kat.current.a / 0.95))) * 7000; };
    renderer.domElement.addEventListener("pointerdown", dol); window.addEventListener("pointermove", ruch); window.addEventListener("pointerup", gora);
    const utrata = (e: Event) => { e.preventDefault(); setBlad(true); };
    renderer.domElement.addEventListener("webglcontextlost", utrata);
    return () => {
      zyje = false; cancelAnimationFrame(raf); ro?.disconnect();
      window.removeEventListener("pointermove", ruch); window.removeEventListener("pointerup", gora);
      mats.current = [];
      zwolnijWidok(renderer, scena);
      try { el.removeChild(renderer.domElement); } catch { /* */ }
    };
  }, [p.wymiary[0], p.wymiary[1]]); // eslint-disable-line react-hooks/exhaustive-deps -- reszta parametrów zmienia się w locie (uniformy)

  useEffect(() => {
    for (const m of mats.current) ustawMurawe(m, { poziom: p.poziom, wzor: p.wzor, pasy: p.pasy, wysokosc: p.wysokosc, logo: p.logo, zuzycie: p.zuzycie, sztuczna: p.sztuczna, snieg: p.snieg, mokro: p.mokro ? 1 : 0 });
  }, [p.poziom, p.wzor, p.pasy, p.wysokosc, p.logo, p.zuzycie, p.sztuczna, p.snieg, p.mokro]);

  if (blad) return (
    <View style={{ height: p.wysokoscWidoku ?? 220, borderRadius: 12, backgroundColor: "#0b1a12", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <Text style={{ color: "#9fb3a6", fontSize: 12.5, textAlign: "center" }}>Grafika 3D niedostępna na tym urządzeniu — użyj podglądu 2D.</Text>
    </View>
  );
  return <View ref={host} style={{ width: "100%", height: p.wysokoscWidoku ?? 220, borderRadius: 12, overflow: "hidden", backgroundColor: "#0b1a12" }} />;
}
