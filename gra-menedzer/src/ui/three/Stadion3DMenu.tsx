// Tło menu: dokładnie ta wersja stadionu 3D, która działała w aplikacji z ikony na iPhonie (wersja 2), uruchamiana z ~1 s opóźnieniem.
// Stadion 3D do oglądania: w zakładce klubu (obracanie palcem, widać trwające budowy) i jako tło menu
// (wolno krążąca kamera, pora dnia wg zegara w telefonie, lekki ruch obrazu przy przechylaniu telefonu).
import { zwolnijWidok } from "./sprzatanie";
import { odczytajKadr, zapiszKadr } from "../leniwe/kadrTla";
import { warunkiWidokuStadionu } from "./warunkiWidoku";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Klub, StanGry } from "../../engine/types";
import { wysokoscKameryOrbity, zbudujStadion } from "./stadion3d";
import { planPogodySwiatla, swiatloMenu } from "./pogodaSwiatlo";
import { dataGry } from "../../engine/extranet";
import { ziarnoPogody } from "../../engine/generatorPogody";
import { podepnijDiagnostyke } from "./renderer/utworzRenderer";

const lekkaGrafikaV2 = () => typeof window !== "undefined" && window.localStorage?.getItem("dz_lekka") === "1";
const grafika3DV2 = () => typeof window !== "undefined" && !!window.WebGLRenderingContext && window.localStorage?.getItem("dz_3d") !== "0";

function Stadion3DV2({ s, klub, tlo, wysokosc, noc }: { s: StanGry | null; klub: Klub; tlo?: boolean; wysokosc?: number; noc?: boolean }) {
  const host = useRef<any>(null);
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafikaV2();
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: !lekka }); } catch { return; }
    podepnijDiagnostyke(renderer, "menu-stadion");
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 240;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : tlo ? 1.5 : 2)); renderer.setSize(W(), H());
    renderer.shadowMap.enabled = false; // tło menu: bez cieni — błyskawiczne przygotowanie grafiki na iPhonie renderer.toneMapping = THREE.ACESFilmicToneMapping;
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block", touchAction: "none" });
    // 1.6.1: tło menu — do pierwszej klatki widać zapamiętany kadr (bez mignięcia), potem płynne przejście w żywe 3D
    const kadr = tlo ? odczytajKadr() : null;
    if (kadr) { Object.assign(el.style, { backgroundImage: `url("${kadr}")`, backgroundSize: "cover", backgroundPosition: "center" }); Object.assign(renderer.domElement.style, { opacity: "0", transition: "opacity 0.45s ease-out" }); }
    el.appendChild(renderer.domElement);
    const war = warunkiWidokuStadionu(s, klub, { noc }); // pora roku i aura z daty gry + generatora pogody
    const scena = new THREE.Scene();
    // studio pogody i światła (pogodaSwiatlo/): niebo z chmurami, słońce z DATY GRY i szerokości geograficznej miasta klubu
    // (godzina — z zegara telefonu, jak dotąd pora tła), aura z generatora pogody (opady, mgła, zachmurzenie), ekspozycja;
    // lekkie światło bez spotów i cieni
    const teraz = new Date(), dataS = (() => { try { const d = s?.ligi?.length ? dataGry(s) : null; return d && !isNaN(+d) ? d : new Date(2026, 8, 15); } catch { return new Date(2026, 8, 15); } })();
    let ziarno: number | undefined; try { ziarno = s ? ziarnoPogody({ ...s } as StanGry) : undefined; } catch { ziarno = undefined; }
    const planS = planPogodySwiatla({ data: dataS, godz: noc ? 21 : teraz.getHours() + teraz.getMinutes() / 60, klub, ziarno, noc, telefon: /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent ?? ""), lekka });
    // noc / wieczór z położenia słońca w dniu gry (w czerwcu o 20:00 jeszcze jasno, w grudniu o 16:30 już ciemno)
    const jestNoc = noc ?? planS.wysSt < -4, jestWieczor = !jestNoc && planS.wysSt < 8;
    const swiatlo = swiatloMenu(scena, renderer, planS);
    const stad = zbudujStadion(s, klub, { noc: jestNoc, wieczor: jestWieczor, snieg: war.snieg, deszcz: war.deszcz, widzowie: tlo ? klub.pojemnosc * 0.5 : 0, lekka, budowy: s?.budowy });
    // materiały „lekkie" (Lambert): wygląd prawie ten sam, a iPhone przygotowuje je w ułamku sekundy
    const cache = new Map<THREE.Material, THREE.Material>();
    stad.grupa.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m || Array.isArray(m) || !(m instanceof THREE.MeshStandardMaterial)) return;
      let n = cache.get(m);
      if (!n) { n = new THREE.MeshLambertMaterial({ color: m.color, vertexColors: m.vertexColors, map: m.map, emissiveMap: m.emissiveMap, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, depthWrite: m.depthWrite }); cache.set(m, n); }
      (o as THREE.Mesh).material = n; (o as THREE.Mesh).castShadow = false; (o as THREE.Mesh).receiveShadow = false;
    });
    scena.add(stad.grupa);
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.5, 1000);
    const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scena, cam));
    // bez poświaty w tle menu (oszczędza czas przygotowania)
    composer.addPass(new OutputPass());
    const rozmiar = 70 + Math.sqrt(klub.pojemnosc) * 0.9;
    let kat = 0.6, wys = tlo ? 0.45 : 0.6, przeciaganie = false, px = 0, py = 0, tiltX = 0, tiltY = 0;
    const dol = (e: PointerEvent) => { przeciaganie = true; px = e.clientX; py = e.clientY; };
    const ruch = (e: PointerEvent) => { if (!przeciaganie) return; kat -= (e.clientX - px) * 0.008; wys = Math.max(0.12, Math.min(1.35, wys + (e.clientY - py) * 0.005)); px = e.clientX; py = e.clientY; };
    const gora = () => { przeciaganie = false; };
    if (!tlo) { renderer.domElement.addEventListener("pointerdown", dol); window.addEventListener("pointermove", ruch); window.addEventListener("pointerup", gora); }
    // przechylanie telefonu → delikatna paralaksa (iPhone pyta o zgodę przy pierwszym dotknięciu)
    const orient = (e: DeviceOrientationEvent) => { tiltX = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 30)); tiltY = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 30)); };
    window.addEventListener("deviceorientation", orient);
    const zgoda = () => { const D = (window as any).DeviceOrientationEvent; if (D?.requestPermission) D.requestPermission().catch(() => {}); };
    renderer.domElement.addEventListener("click", zgoda, { once: true });
    let raf = 0, ost = performance.now(), t = 0, klatki = 0;
    const petla = () => {
      raf = requestAnimationFrame(petla);
      const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt;
      if (tlo || !przeciaganie) kat += dt * (tlo ? 0.05 : 0.08);
      const r = rozmiar * (tlo ? 1.15 : 1);
      cam.position.set(Math.cos(kat + tiltX * 0.25) * r, wysokoscKameryOrbity(stad.grupa, r, 18 + wys * r * 0.55) + tiltY * 6, Math.sin(kat + tiltX * 0.25) * r);
      cam.lookAt(0, 2, 0);
      stad.aktualizuj(t, tlo ? 0.15 : 0); swiatlo.aktualizuj(t, cam);
      renderer.render(scena, cam); void composer;
      klatki++;
      if (klatki === 2 && kadr) renderer.domElement.style.opacity = "1";
      if (tlo && klatki === 90) zapiszKadr(renderer.domElement); // kadr na następne uruchomienie (po ~1,5 s — scena już pełna)
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); composer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("deviceorientation", orient);
      window.removeEventListener("pointermove", ruch); window.removeEventListener("pointerup", gora);
      zwolnijWidok(renderer, scena, composer);
    };
  }, [klub.id, klub.pojemnosc, s?.budowy?.length, noc, tlo]);
  return <View ref={host} style={tlo ? { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any : { width: "100%", height: wysokosc ?? 260, borderRadius: 10, overflow: "hidden", backgroundColor: "#0b1226" }} />;
}

import { TloStadion } from "../TloStadion";
/** Tło menu: najpierw rysunek 2D (menu od razu klikalne), po ~1 s stadion 3D z wersji 2. */
export function Stadion3DMenu({ s, klub }: { s: StanGry | null; klub: Klub }) {
  // stadion 3D od razu (jak w wersji 2) — bez rysunku 2D na starcie
  if (!grafika3DV2()) return <TloStadion />;
  return <Stadion3DV2 s={s} klub={klub} tlo />;
}
