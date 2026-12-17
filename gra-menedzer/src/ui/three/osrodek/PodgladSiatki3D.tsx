// Podgląd 3D bramki z siatką (Murawa → Koszenie → „Siatki bramkowe”): ta sama budowa siatki co na stadionie
// (siatkaBramki.siatkaNaBramke: wzór, kolor, napięcie, stelaż), kawałek murawy z linią bramkową i polem bramkowym,
// co kilka sekund strzał — piłka wpada i siatka się wybrzusza (chmurka mocniej, box prawie wcale). Obracanie palcem.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as THREE from "three";
import { siatkaNaBramke, zeSpecyfikacji } from "../siatkaBramki";
import type { SiatkaSpec } from "../../../engine/osrodek/siatki";
import { lekkaGrafika } from "../Stadion3DWidok";
import { st } from "../../styl";
import { startujScene } from "../renderer/scenaZywa";
import { kluczKadruSceny } from "../../leniwe/kadrTla";

export function PodgladSiatki3D({ spec, wysokosc }: { spec: SiatkaSpec; wysokosc?: number }) {
  const host = useRef<any>(null); const [awaria, setAwaria] = useState(false);
  const klKadru = kluczKadruSceny("siatka"); // prerender: ostatni podgląd siatki (płynnie przechodzi w żywy)
  const klucz = `${spec.wzor}|${spec.kolor}|${spec.rgb}|${spec.rgb2}|${spec.napiecie}|${spec.lina}`;
  useEffect(() => {
    const el = host.current as HTMLElement | null; if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafika(); return startujScene(el, { nazwa: "siatka", kadr: klKadru, antialias: true, tylkoWebGL: lekka, styl: { touchAction: "none" } }, (sz) => { // P9: fabryka WebGPU/WebGL + prerender + bateria
    const renderer = sz.renderer;
    const W = () => el.clientWidth || 340, H = () => el.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1.25 : 2)); renderer.setSize(W(), H()); renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scena = new THREE.Scene(); scena.background = new THREE.Color(0x9cc6ee); scena.fog = new THREE.Fog(0x9cc6ee, 30, 80);
    scena.add(new THREE.HemisphereLight(0xe6f2ff, 0x3a5a2a, 1.1)); const sl = new THREE.DirectionalLight(0xfff2dd, 2); sl.position.set(-8, 14, 6); scena.add(sl);
    // murawa w pasy + linie
    const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!;
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#3c9a40" : "#348c39"; g.fillRect(i * 32, 0, 32, 256); }
    g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke(); g.strokeRect(128 - 5.5 * 8, 128 - 9.16 * 8, 5.5 * 8, 18.32 * 8);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const mur = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 })); mur.rotation.x = -Math.PI / 2; scena.add(mur);
    // bramka: linia bramkowa w x = 0 tekstury (160 px → x = 0), siatka w +x
    const bg = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.2 });
    const cyl = (len: number) => new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 12), mat);
    const s1 = cyl(2.44); s1.position.set(0, 1.22, -3.66); const s2 = cyl(2.44); s2.position.set(0, 1.22, 3.66); const pp = cyl(7.32); pp.rotation.x = Math.PI / 2; pp.position.set(0, 2.44, 0); bg.add(s1, s2, pp);
    siatkaNaBramke(bg, zeSpecyfikacji(spec), 1, 7.32, 2.44, { lekka }); bg.position.x = 0; scena.add(bg);
    const tyl = bg.getObjectByName("siatka") as THREE.Mesh | undefined; const baza = tyl ? (tyl.geometry.attributes.position.array as Float32Array).slice() : null;
    const pilka = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); scena.add(pilka);
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.1, 200); let kat = -2.55, prz = false, px = 0;
    const dol = (e: PointerEvent) => { prz = true; px = e.clientX; }, ruch = (e: PointerEvent) => { if (prz) { kat -= (e.clientX - px) * 0.01; px = e.clientX; } }, gora = () => { prz = false; };
    el.addEventListener("pointerdown", dol); window.addEventListener("pointermove", ruch); window.addEventListener("pointerup", gora);
    const mocWorka = spec.napiecie === "chmurka" ? 0.7 : spec.napiecie === "box" ? 0.12 : spec.napiecie === "szpilki" ? 0.45 : 0.35;
    let raf = 0, ost = performance.now(), t = 0;
    const petla = () => {
      raf = requestAnimationFrame(petla); const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt; if (!prz) kat += dt * 0.12;
      cam.position.set(Math.cos(kat) * 13, 3.2, Math.sin(kat) * 13); cam.lookAt(0.6, 1.1, 0);
      const f = t % 4; // strzał: lot 0–0,6 s, wpadnięcie, wybrzuszenie siatki gasnące 2 s
      const lot = Math.min(1, f / 0.6); pilka.position.set(-11 + lot * (11 + spec.glebDol * 0.85), 0.3 + Math.sin(lot * Math.PI) * 1.4 + lot * 0.6, 1.4 - lot * 0.4);
      if (tyl && baza) { const P = tyl.geometry.attributes.position as THREE.BufferAttribute, uv = tyl.geometry.attributes.uv as THREE.BufferAttribute; const amp = f > 0.6 ? Math.exp(-(f - 0.6) * 2.2) * Math.cos((f - 0.6) * 9) * mocWorka : 0;
        for (let i = 0; i < P.count; i++) { const u = uv.getX(i), v = uv.getY(i); const d = Math.exp(-((u - 0.6) ** 2 + (v - 0.45) ** 2) * 9); P.setZ(i, baza[i * 3 + 2] + amp * d); } P.needsUpdate = true; }
      (sz.czyRysowac(performance.now()) && sz.klatka(scena, cam));
    };
    raf = requestAnimationFrame(petla);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", ruch); window.removeEventListener("pointerup", gora); tx.dispose(); sz.zwolnij(scena); };
    }, () => setAwaria(true));
  }, [klucz]); // eslint-disable-line react-hooks/exhaustive-deps
  return awaria ? <Text style={st.maly}>Podgląd 3D niedostępny na tym urządzeniu.</Text> : <View ref={host} style={{ width: "100%", height: wysokosc ?? 220, borderRadius: 10, overflow: "hidden", backgroundColor: "#9cc6ee" }} />;
}
