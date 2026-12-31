// Losowanie UEFA w 3D (generatorPucharowEuropejskich): gala losowania fazy ligowej w Monako (koniec sierpnia) albo losowanie
// fazy pucharowej / eliminacji w siedzibie UEFA w Nyonie. Scena: scena z ekranem LED w barwach rozgrywek (emblemat własny gry —
// logo UEFA jest chronione), szklane misy z kulami na postumentach (po jednej na koszyk), prowadząca przy pulpicie, dyrektor
// rozgrywek z tabletem i gość-ambasador (były piłkarz), który podchodzi do misy, wyjmuje kulę (rekwizyt w dłoni modelu,
// ruch ze Studia ruchu), otwiera ją i pokazuje karteczkę; ekran dopisuje wylosowaną drużynę albo parę (nasze — złotem,
// polskie — pogrubione). Reflektory sceny, poświata ekranu, kamera telewizyjna na zmianę: plan ogólny ↔ zbliżenie na misę.
// Osoby: trwałe id (osoba: …) → DNA z dna.ts (unikalna twarz, postura, chód). Bez WebGL — lista tekstowa (zapas 2D).
import { postacOsoby } from "./osoby3d";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as THREE from "three";
import { animuj, gest, grajPoze, idzModel, obrocDo, stworzPostac, wDloni, type Postac } from "./zawodnik3d";
import { ladujModele, modeleGotowe } from "./pilkarzModel";
import { ladujRuchStudio } from "./ruchStudio";
import { K, st } from "../styl";
import { startujScene } from "./renderer/scenaZywa";
import { kluczKadruSceny } from "../leniwe/kadrTla";
import { lekkaGrafika } from "../leniwe/grafika";
import { podgrzejHerby3D, utworzHerb3D, type Herb3D } from "./herb3d";

export interface OdslonaLosowania { koszyk: number; tekst: string; nasz?: boolean; pl?: boolean; /** P18: wylosowane kluby — herby 3D przy ekranie */ herby?: { nazwa: string; kraj?: string }[] }
export interface LosowanieUefa3DProps { rozg: "LM" | "LE" | "LK"; miejsce: "Monako" | "Nyon"; tytul: string; odslony: OdslonaLosowania[]; koszyki: number; rok: number }

const BARWY: Record<LosowanieUefa3DProps["rozg"], { tlo: string; akcent: string; swiatlo: number }> = {
  LM: { tlo: "#0a1240", akcent: "#dfe6ff", swiatlo: 0x6f86ff },
  LE: { tlo: "#2a1204", akcent: "#ff8a1e", swiatlo: 0xff8a1e },
  LK: { tlo: "#04261a", akcent: "#20e07a", swiatlo: 0x20e07a },
};
const CO = 3.4; // sekundy na jedną odsłonę

function rysujEkran(g: CanvasRenderingContext2D, p: LosowanieUefa3DProps, ile: number) {
  const b = BARWY[p.rozg]; const W = 1024, H = 512;
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, b.tlo); gr.addColorStop(1, "#000000"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // własny emblemat: gwiazdy (LM), łuk (LE), fala (LK)
  g.save(); g.globalAlpha = 0.18; g.strokeStyle = b.akcent; g.lineWidth = 6;
  if (p.rozg === "LM") for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.arc(860 + Math.cos(a) * 90, 260 + Math.sin(a) * 90, 18, 0, Math.PI * 2); g.stroke(); }
  else if (p.rozg === "LE") { g.beginPath(); g.arc(860, 300, 120, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(860, 300, 80, Math.PI, 0); g.stroke(); }
  else for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = 740; x < 990; x += 6) g.lineTo(x, 230 + i * 40 + Math.sin(x / 30) * 14); g.stroke(); }
  g.restore();
  g.fillStyle = b.akcent; g.font = "bold 40px Arial"; g.fillText(p.tytul.slice(0, 40), 40, 62);
  g.fillStyle = "#ffffff"; g.font = "24px Arial"; g.fillText(`${p.miejsce} · ${p.rok}/${String((p.rok + 1) % 100).padStart(2, "0")}`, 40, 98);
  const widoczne = p.odslony.slice(0, ile).slice(-11);
  widoczne.forEach((o, i) => {
    const y = 148 + i * 33;
    g.fillStyle = o.nasz ? "rgba(255,206,71,0.25)" : "rgba(255,255,255,0.06)"; g.fillRect(36, y - 25, 680, 30);
    g.fillStyle = o.nasz ? "#ffce47" : "#ffffff"; g.font = `${o.pl || o.nasz ? "bold " : ""}24px Arial`;
    g.fillText(`${p.koszyki > 1 ? `K${o.koszyk} · ` : ""}${o.tekst}`.slice(0, 52), 48, y);
  });
}

export function LosowanieUefa3D(p: LosowanieUefa3DProps) {
  const host = useRef<HTMLElement | null>(null);
  const [model, setModel] = useState(modeleGotowe());
  const [brak3D, setBrak3D] = useState(false);
  const klKadru = kluczKadruSceny("losowanie-uefa", p.rozg);
  const [ile, setIle] = useState(0);
  useEffect(() => {
    let ok = true; void ladujRuchStudio().catch(() => false);
    if (model) return;
    const t = setTimeout(() => ok && setModel(true), 5000);
    ladujModele().finally(() => { if (ok) setModel(true); });
    return () => { ok = false; clearTimeout(t); };
  }, []);
  useEffect(() => {
    const el = host.current;
    if (!model || !el || typeof document === "undefined") return;
    return startujScene(el, { nazwa: "losowanie-uefa", kadr: klKadru, antialias: true, tylkoWebGL: lekkaGrafika() }, (sz) => { // P9: fabryka WebGPU/WebGL + prerender + bateria
    const renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(W(), H());
    const b = BARWY[p.rozg];
    const scena = new THREE.Scene(); scena.background = new THREE.Color(0x05070d); scena.fog = new THREE.Fog(0x05070d, 12, 30);
    scena.add(new THREE.HemisphereLight(0xb8c4ff, 0x101018, 0.55));
    const reflektory = [-3, 0, 3].map((x) => { const r = new THREE.SpotLight(b.swiatlo, 40, 22, 0.35, 0.6); r.position.set(x, 7, 5); r.target.position.set(x * 0.5, 0, 0); scena.add(r, r.target); return r; });
    const glowny = new THREE.SpotLight(0xffffff, 55, 24, 0.5, 0.5); glowny.position.set(0, 8, 7); glowny.target.position.set(0, 1, 0); scena.add(glowny, glowny.target);
    // podłoga sceny (lśniąca) i podest
    const podloga = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: 0x0b0d14, metalness: 0.6, roughness: 0.25 })); podloga.rotation.x = -Math.PI / 2; scena.add(podloga);
    const podest = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 4.5), new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: 0.4, metalness: 0.4 })); podest.position.set(0, 0.125, -0.5); scena.add(podest);
    const krawedz = new THREE.Mesh(new THREE.BoxGeometry(12.05, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: b.swiatlo })); krawedz.position.set(0, 0.25, 1.76); scena.add(krawedz);
    // ekran LED
    const ec = document.createElement("canvas"); ec.width = 1024; ec.height = 512; const eg = ec.getContext("2d")!;
    rysujEkran(eg, p, 0); const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: et })); ekran.position.set(0, 3.1, -2.7); scena.add(ekran);
    const poswiata = new THREE.PointLight(b.swiatlo, 8, 12); poswiata.position.set(0, 3, -1.8); scena.add(poswiata);
    // P18: herby wylosowanych klubów jako srebrne bryły 3D przed ekranem (herb3d.ts — ten sam herb co w UI, kluby polskie i obce);
    // bryły przygotowane zawczasu (podgrzejHerby3D), na ekranie zawsze ostatnia odsłona
    void podgrzejHerby3D(p.odslony.flatMap((o) => o.herby ?? []).slice(0, 16).map((h) => ({ nazwa: h.nazwa, kraj: h.kraj })));
    let herby3d: Herb3D[] = [];
    const pokazHerby = (o?: OdslonaLosowania) => {
      for (const h of herby3d) h.zwolnij();
      const lista = (o?.herby ?? []).slice(0, 2);
      herby3d = lista.map((x, k) => { const h = utworzHerb3D(scena, { nazwa: x.nazwa, kraj: x.kraj }, { rozmiar: lista.length > 1 ? 1.05 : 1.35, wariant: "srebrny", obrot: 0.7 }); h.grupa.position.set(lista.length > 1 ? 2.45 + k * 1.3 : 3.05, 3.0, -2.35); return h; });
    };
    // misy z kulami (po jednej na koszyk) na postumentach
    const nMis = Math.max(1, Math.min(6, p.koszyki));
    const szklo = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const kulaMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.3, metalness: 0.2 });
    const misy = Array.from({ length: nMis }, (_, i) => {
      const x = (i - (nMis - 1) / 2) * 1.25; const g = new THREE.Group(); g.position.set(x, 0.25, 0.6);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.95, 16), new THREE.MeshStandardMaterial({ color: 0x2a3142, metalness: 0.7, roughness: 0.3 })); post.position.y = 0.475; g.add(post);
      const misa = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7), szklo); misa.position.y = 1.25; g.add(misa);
      for (let k = 0; k < 9; k++) { const kula = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), kulaMat); kula.position.set(Math.sin(k * 2.4) * 0.15, 1.05 + (k % 3) * 0.06, Math.cos(k * 2.4) * 0.15); g.add(kula); }
      const nr = document.createElement("canvas"); nr.width = 128; nr.height = 64; const ng = nr.getContext("2d")!; ng.fillStyle = b.akcent; ng.font = "bold 44px Arial"; ng.textAlign = "center"; ng.fillText(p.koszyki > 1 ? `K${i + 1}` : "", 64, 48);
      const tab = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(nr), transparent: true })); tab.position.set(0, 0.7, 0.19); g.add(tab);
      scena.add(g); return g;
    });
    // osoby (DNA z trwałego id)
    // 2.1.12: prowadząca, dyrektor rozgrywek i ambasador — ubiór osoby z jednego źródła (ui/ubiorOsob: garnitur, koszula, buty)
    const naScenie = new THREE.Group(); naScenie.position.y = 0.25; scena.add(naScenie); // 2.2.0: ludzie stoją NA scenie (animuj ustawia wysokość 0 — bez grupy wszyscy byli po łydki w podłodze)
    const prowadzaca = postacOsoby("prowadzacy", `uefa-prowadzaca-${p.rok}`, { wnetrze: true, grupa: "uefa" }, { twarz: true, twarzOs: { seed: `uefa-prowadzaca-${p.rok}`, rola: "dziennikarz", plec: "K" } as never, seed: 701 }, false);
    prowadzaca.g.position.set(-4.8, 0, 0.2); prowadzaca.g.rotation.y = 0.5; naScenie.add(prowadzaca.g);
    const pulpit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.45), new THREE.MeshStandardMaterial({ color: 0x20283a, metalness: 0.5, roughness: 0.3 })); pulpit.position.set(-4.4, 0.8, 0.6); scena.add(pulpit);
    const dyrektor = postacOsoby("dyrektor", "uefa-dyrektor-rozgrywek", { wnetrze: true, grupa: "uefa" }, { twarz: true, seed: 702, siwy: true }, false);
    dyrektor.g.position.set(4.6, 0, 0.1); dyrektor.g.rotation.y = -0.45; naScenie.add(dyrektor.g);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.25), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x223355 })); wDloni(dyrektor, 1, tablet, 0.06);
    const ambasador = postacOsoby("ambasador", `uefa-ambasador-${p.rozg}-${p.rok}`, { wnetrze: true, grupa: "uefa" }, { twarz: true, seed: 703 }, false);
    ambasador.g.position.set(3.2, 0, 1.4); naScenie.add(ambasador.g);
    // kula w dłoni: dwie połówki + karteczka
    const kulaR = new THREE.Group(); const pol = new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const gora = new THREE.Mesh(pol, kulaMat), dol = new THREE.Mesh(pol, kulaMat); dol.rotation.x = Math.PI; kulaR.add(gora, dol);
    const kartka = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); kartka.visible = false; kulaR.add(kartka);
    kulaR.visible = false; wDloni(ambasador, 0, kulaR, 0.07);
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.1, 60);
    const cel = new THREE.Vector3();
    let t = -2.5, ost = performance.now(), raf = 0, pokazane = 0;
    const petla = () => {
      raf = requestAnimationFrame(petla);
      const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt;
      const i = Math.floor(Math.max(0, t) / CO), f = (Math.max(0, t) % CO) / CO, trwa = t >= 0 && i < p.odslony.length;
      const o = trwa ? p.odslony[i] : undefined;
      const misa = misy[Math.max(0, Math.min(nMis - 1, (o?.koszyk ?? 1) - 1))];
      // ambasador: podejście do misy (0–0,3), sięgnięcie (0,3–0,45), odejście z kulą na środek (0,45–0,65), otwarcie (0,65–1)
      const doX = !trwa ? 3.2 : f < 0.45 ? misa.position.x + 0.15 : 0.4, doZ = !trwa ? 1.4 : f < 0.45 ? 1.15 : 1.5;
      const dx = doX - ambasador.g.position.x, dz = doZ - ambasador.g.position.z, d = Math.hypot(dx, dz);
      if (d > 0.04) { const v = Math.min(d, dt * 1.6); ambasador.g.position.x += (dx / d) * v; ambasador.g.position.z += (dz / d) * v; obrocDo(ambasador.g, Math.atan2(dx, dz), dt); if (ambasador.rig) idzModel(ambasador, 1.3, dt); else animuj(ambasador, 1.3, dt); }
      else { obrocDo(ambasador.g, f < 0.45 && trwa ? Math.PI : 0, dt, 6); if (ambasador.rig) grajPoze(ambasador, "stoi", dt); else animuj(ambasador, 0, dt); }
      kulaR.visible = trwa && f > 0.33;
      if (trwa && f > 0.3 && f < 0.42) gest(ambasador, 0, [0, -0.6, 0.8]);
      else if (trwa && f > 0.42) gest(ambasador, 0, [0.2, 0.1, 1]);
      const otw = trwa ? Math.max(0, Math.min(1, (f - 0.68) / 0.12)) : 0;
      gora.position.y = otw * 0.05; dol.position.y = -otw * 0.05; kartka.visible = otw > 0.6; kartka.position.y = 0;
      if (trwa && f > 0.82 && pokazane < i + 1) { pokazane = i + 1; rysujEkran(eg, p, pokazane); et.needsUpdate = true; setIle(pokazane); poswiata.intensity = o?.nasz ? 40 : 22; pokazHerby(o); }
      for (const h of herby3d) h.klatka(dt);
      if (!trwa && t > 0 && pokazane < p.odslony.length) { pokazane = p.odslony.length; rysujEkran(eg, p, pokazane); et.needsUpdate = true; setIle(pokazane); }
      poswiata.intensity += (8 - poswiata.intensity) * dt * 1.5;
      // prowadząca mówi przy każdej odsłonie, dyrektor czyta z tabletu
      if (prowadzaca.rig) grajPoze(prowadzaca, trwa && f < 0.3 ? "mowi" : "stoi", dt); else animuj(prowadzaca, 0, dt);
      if (dyrektor.rig) grajPoze(dyrektor, trwa && f > 0.82 ? "mowi" : "stoi", dt); else animuj(dyrektor, 0, dt);
      reflektory.forEach((r, k) => { r.target.position.x = Math.sin(t * 0.6 + k * 2) * 3; r.intensity = 30 + Math.sin(t * 1.3 + k) * 12; });
      // kamera: plan ogólny (wejście, ekran) ↔ zbliżenie na misę i kulę
      const zblizenie = trwa && f > 0.25 && f < 0.82;
      if (zblizenie) { ambasador.g.getWorldPosition(cel); cel.y = 1.35; cam.position.lerp(new THREE.Vector3(cel.x + 0.9, 1.7, cel.z + 2.2), Math.min(1, dt * 2.5)); }
      else { cel.set(0, 2.1, -1); cam.position.lerp(new THREE.Vector3(Math.sin(t * 0.08) * 1.2, 2.6, 8.6), Math.min(1, dt * 1.6)); }
      cam.lookAt(cel);
      (sz.czyRysowac(performance.now()) && sz.klatka(scena, cam));
    };
    cam.position.set(0, 2.6, 8.6);
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); for (const h of herby3d) h.zwolnij(); sz.zwolnij(scena); };
    }, () => setBrak3D(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model]);
  if (brak3D) return (
    <View style={{ padding: 8 }}>
      <Text style={[st.tekst, { fontWeight: "900" }]}>{p.tytul} · {p.miejsce}</Text>
      {p.odslony.map((o, i) => <Text key={i} style={[st.maly, { color: o.nasz ? "#ffce47" : K.tekst, fontWeight: o.pl || o.nasz ? "900" : "400" }]}>{p.koszyki > 1 ? `Koszyk ${o.koszyk}: ` : ""}{o.tekst}</Text>)}
    </View>
  );
  return (
    <View>
      <View ref={host as never} style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#05070d", borderRadius: 12, overflow: "hidden" }} />
      <Text style={[st.maly, { marginTop: 4, color: K.szary }]}>{ile < p.odslony.length ? `Losowanie trwa… ${ile}/${p.odslony.length}` : "Losowanie zakończone."}</Text>
    </View>
  );
}
export default LosowanieUefa3D;
