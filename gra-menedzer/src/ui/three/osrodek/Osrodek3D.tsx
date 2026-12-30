// Podgląd 3D ośrodka treningowego (Klub → „Ośrodek treningowy”): scena z planu engine/osrodek (boiska, budynki, sprzęt
// na dzisiejsze zajęcia, parking, ogrodzenie), światło i niebo ze studia pogody (data gry, miasto klubu), obracanie palcem,
// szczypanie / kółko = przybliżenie, ujęcia (całość, boisko główne, budynek, z góry). Rysowanie tylko gdy widok jest na
// ekranie; utrata kontekstu WebGL → komunikat zamiast pustego płótna (iOS). Uchwyt studia: window.__dzOsrodek.
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as THREE from "three";
import type { Klub, StanGry } from "../../../engine/types";
import { barwyKlubu } from "../../../data/barwy";
import { planOsrodka } from "../../../engine/osrodek/plan";
import { lekkaGrafika } from "../Stadion3DWidok";
import { uproscMaterialy } from "../stadion3d";
import { planPogodySwiatla, swiatloMenu } from "../pogodaSwiatlo";
import { dataGry } from "../../../engine/extranet";
import { ziarnoPogody } from "../../../engine/generatorPogody";
import { zbudujOsrodek } from "./scenaOsrodka";
import { siatkaDlaStadionu } from "../siatkaBramki";
import { st } from "../../styl";
import { LegendaOsrodka } from "../../osrodek/LegendaOsrodka";
import { startujScene } from "../renderer/scenaZywa";
import { KadrSceny, kluczKadruSceny, odczytajKadr } from "../../leniwe/kadrTla";

type Ujecie = "calosc" | "boisko" | "budynek" | "gora";
const UJECIA: [Ujecie, string][] = [["calosc", "Całość"], ["boisko", "Boisko"], ["budynek", "Budynek"], ["gora", "Z góry"]];

export function Osrodek3D({ s, klub, wysokosc }: { s: StanGry | null; klub: Klub; wysokosc?: number }) {
  const host = useRef<any>(null);
  const [awaria, setAwaria] = useState(false);
  const klKadru = kluczKadruSceny("osrodek", klub.id);
  const ujecieRef = useRef<(u: Ujecie) => void>(() => {});
  const barwy: [string, string] = klub.barwyWlasne ?? barwyKlubu(klub.nazwa);
  const plan = useMemo(() => planOsrodka(s, klub, barwy), [s, klub.id, klub.obiekty?.baza, klub.akademia, klub.poziom, s?.budowy?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    return startujScene(el, { nazwa: "osrodek", kadr: klKadru, antialias: !lekka, tylkoWebGL: lekka, styl: { touchAction: "none" } }, (sz) => { // P9: fabryka WebGPU/WebGL + prerender + bateria
    const renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 280;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 1.75)); renderer.setSize(W(), H());
    renderer.shadowMap.enabled = !lekka; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const utrata = (e: Event) => { e.preventDefault(); setAwaria(true); }; renderer.domElement.addEventListener("webglcontextlost", utrata);
    const scena = new THREE.Scene();
    // światło i niebo: data gry + miasto klubu (studio pogody), godzina z zegara (jak tło menu)
    const teraz = new Date(); const dataS = (() => { try { const d = s?.ligi?.length ? dataGry(s) : null; return d && !isNaN(+d) ? d : new Date(2026, 8, 15); } catch { return new Date(2026, 8, 15); } })();
    const godzTest = Number(window.localStorage?.getItem("dz_test_godz") ?? NaN);
    const godz = Number.isFinite(godzTest) ? godzTest : teraz.getHours() + teraz.getMinutes() / 60;
    let noc = godz >= 20 || godz < 6, zima = [12, 1, 2].includes(dataS.getMonth() + 1) || (dataS.getMonth() + 1 === 11 && dataS.getDate() > 15), snieg = false;
    let swiatlo: ReturnType<typeof swiatloMenu> | null = null;
    try {
      let ziarno: number | undefined; try { ziarno = s ? ziarnoPogody(s) : undefined; } catch { ziarno = undefined; }
      const p = planPogodySwiatla({ data: dataS, godz, klub, ziarno, telefon: /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent ?? ""), lekka, nadpisz: { oswietlenie: plan.maszty.length > 0 } });
      noc = p.wysSt < -4; snieg = !!p.murawa.sniegWokol; swiatlo = swiatloMenu(scena, renderer, p);
      if (!lekka) { swiatlo.slonce.castShadow = true; swiatlo.slonce.shadow.mapSize.set(1024, 1024); Object.assign(swiatlo.slonce.shadow.camera, { left: -190, right: 190, top: 170, bottom: -170, far: 500 }); swiatlo.slonce.shadow.bias = -0.0008; }
    } catch {
      scena.background = new THREE.Color(noc ? 0x0e1630 : 0x9cc6ee); scena.fog = new THREE.Fog(scena.background as THREE.Color, 260, 700);
      scena.add(new THREE.HemisphereLight(0xe6f2ff, 0x4a5a35, noc ? 0.5 : 0.95)); const sl = new THREE.DirectionalLight(0xfff2dd, noc ? 0.35 : 2.2); sl.position.set(-90, 140, 70); scena.add(sl);
    }
    if (scena.fog instanceof THREE.Fog) scena.fog.far = Math.max(scena.fog.far, 900);
    const sc = zbudujOsrodek(plan, { lekka, noc, zima, snieg, kolory: barwy, skrot: klub.nazwa, siatka: siatkaDlaStadionu(s, klub) });
    if (lekka) uproscMaterialy(sc.grupa);
    scena.add(sc.grupa);
    // ——— kamera: orbita, przeciąganie, szczypanie, ujęcia ———
    const cam = new THREE.PerspectiveCamera(42, W() / H(), 1, 2000);
    const cel = sc.srodek.clone(); let kat = 0.9, wys = 0.75, odl = 1, celDocelowy = cel.clone(), odlDocelowa = 1, wysDocelowa = wys;
    let przec = false, px = 0, py = 0, auto = true; const dotyk = new Map<number, [number, number]>(); let szczyp = 0;
    const dol = (ev: PointerEvent) => { dotyk.set(ev.pointerId, [ev.clientX, ev.clientY]); przec = true; auto = false; px = ev.clientX; py = ev.clientY; if (dotyk.size === 2) { const [a, b] = [...dotyk.values()]; szczyp = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
    const ruch = (ev: PointerEvent) => { if (!dotyk.has(ev.pointerId)) return; dotyk.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (dotyk.size === 2) { const [a, b] = [...dotyk.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (szczyp > 0) odlDocelowa = Math.max(0.12, Math.min(1.5, odlDocelowa * (szczyp / d))); szczyp = d; return; }
      if (!przec) return; kat -= (ev.clientX - px) * 0.008; wysDocelowa = Math.max(0.12, Math.min(1.6, wysDocelowa + (ev.clientY - py) * 0.005)); px = ev.clientX; py = ev.clientY; };
    const gora = (ev: PointerEvent) => { dotyk.delete(ev.pointerId); if (!dotyk.size) przec = false; szczyp = 0; };
    const kolko = (ev: WheelEvent) => { ev.preventDefault(); odlDocelowa = Math.max(0.12, Math.min(1.5, odlDocelowa * (ev.deltaY > 0 ? 1.1 : 0.9))); };
    el.addEventListener("pointerdown", dol); window.addEventListener("pointermove", ruch); window.addEventListener("pointerup", gora); window.addEventListener("pointercancel", gora);
    el.addEventListener("wheel", kolko, { passive: false });
    const ustawUjecie = (u: Ujecie) => {
      if (u === "calosc") { celDocelowy = sc.srodek.clone(); odlDocelowa = 1; wysDocelowa = 0.75; }
      if (u === "boisko") { celDocelowy = sc.glowne.clone(); odlDocelowa = 0.26; wysDocelowa = 0.42; }
      if (u === "budynek") { celDocelowy = sc.budynek.clone().add(new THREE.Vector3(0, 3, 0)); odlDocelowa = 0.2; wysDocelowa = 0.35; kat = Math.PI / 2 + 0.35; }
      if (u === "gora") { celDocelowy = sc.srodek.clone(); odlDocelowa = 1.05; wysDocelowa = 1.6; }
      auto = u === "calosc";
    };
    ujecieRef.current = ustawUjecie;
    let widac = true;
    const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null; obs?.observe(el);
    let raf = 0, ost = performance.now(), t = 0, klatki = 0;
    const petla = () => {
      raf = requestAnimationFrame(petla);
      const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n;
      if (!widac || document.hidden) return;
      t += dt; if (auto && !przec) kat += dt * 0.05;
      const a = 1 - Math.exp(-dt * 4); cel.lerp(celDocelowy, a); odl += (odlDocelowa - odl) * a; wys += (wysDocelowa - wys) * a;
      const r = sc.promien * odl; cam.position.set(cel.x + Math.cos(kat) * r, cel.y + 6 + wys * r * 0.55, cel.z + Math.sin(kat) * r); cam.lookAt(cel);
      sc.aktualizuj(t, dt, cam); swiatlo?.aktualizuj(t, cam);
      (sz.czyRysowac(performance.now()) && sz.klatka(scena, cam)); klatki++;
    };
    raf = requestAnimationFrame(petla);
    (window as any).__dzOsrodek = { plan, ujecie: ustawUjecie, zbliz: (x: number, z: number, o: number, k = 0.9) => { celDocelowy = new THREE.Vector3(x, 0.8, z); odlDocelowa = o; wysDocelowa = 0.3; kat = k; auto = false; }, info: () => ({ klatki, wywolania: renderer.info.render.calls, trojkaty: renderer.info.render.triangles, sprzet: plan.sprzet.length }) };
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => {
      cancelAnimationFrame(raf); obs?.disconnect(); window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", ruch); window.removeEventListener("pointerup", gora); window.removeEventListener("pointercancel", gora);
      renderer.domElement.removeEventListener("webglcontextlost", utrata);
      sc.zwolnij(); sz.zwolnij(scena);
    };
    }, () => setAwaria(true));
  }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View>
      {awaria ? (odczytajKadr(klKadru) ? <KadrSceny klucz={klKadru} wysokosc={wysokosc ?? 300} statyczny /> : <Text style={st.maly}>Grafika 3D niedostępna na tym urządzeniu.</Text>)
        : <View>
          <View ref={host} style={{ width: "100%", height: wysokosc ?? 300, borderRadius: 10, overflow: "hidden", backgroundColor: "#9cc6ee" }} />
          <View style={{ flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            {UJECIA.map(([u, n]) => <Pressable key={u} onPress={() => ujecieRef.current(u)} style={[st.przyciskMaly, { minHeight: 36, justifyContent: "center" }]}><Text style={st.przyciskMalyTekst}>{n}</Text></Pressable>)}
          </View>
        </View>}
      <LegendaOsrodka plan={plan} />
    </View>
  );
}
