// Ceremonia wręczenia trofeum po finale STS Pucharu Polski (PGE Narodowy) i po Superpucharze — scena 3D.
// Regulamin PP 2026/27 pkt 14: zdobywca — przechodni Puchar Polski, replika na własność i 40 medali pamiątkowych; finalista — 40 medali.
// Przebieg: scena (podest) na murawie → finaliści po kolei po medale → zdobywcy po medale → kapitan wznosi puchar, konfetti,
// fajerwerki, finaliści biją brawo. Pozy postaci po nazwach (radosc, klaszcze, stoi, bieg) — klipy studia ruchu podmieniają je same.
// Ładowane leniwie (src/ui/leniwe/ceremonia.tsx) — three.js tylko przy pierwszym otwarciu.
import { postacOsoby } from "./three/osoby3d";
import { useEffect, useRef, useState } from "react";
import { motywWydarzenia } from "./muzyka";
import { Pressable, Text, View } from "react-native";
import * as THREE from "three";
import type { Klub, StanGry } from "../engine/types";
import { stadionNeutralny } from "../engine/generatorPucharow/stadionFinalu";
import { kity } from "./strojeDane";
import { lekkaGrafika } from "./three/Stadion3DWidok";
import { swiatla, uproscMaterialy, zbudujStadion } from "./three/stadion3d";
import { opaskaKapitana3D, opaskaKlubowa } from "./three/wyglad3d2110";
import { opaskaSceny } from "./naszywkiObraz";
import { kolorRekawaProjektu } from "./three/wzorStroju";
import { kompletSceny } from "./ubior3d";
import { ladujModele } from "./three/pilkarzModel";
import { strojeSceny } from "./three/strojSceny";
import { producentKlubu } from "../engine/generatorReklamStroju/sponsorzyKlubu";
import { cieszSie, jasnyMetal, konfettiPaski, medalNaSzyi, miejscaFety, rozstawBramkarzy, trzymajPuchar, WSTEGA_MEDALU } from "./three/pucharWDloniach";
import { animuj, minka, stworzPostac, wyglad3D, type Postac } from "./three/zawodnik3d";
import { ladujZasobyOtoczenia, medal, trofeum } from "./three/zasobyBlender";
import { reakcjaTrybun, startDzwieku } from "./three/dzwiek";
import { mow } from "./three/glos";
import { startujScene } from "./three/renderer/scenaZywa";
import { kluczKadruSceny } from "./leniwe/kadrTla";

export interface PropsCeremonii {
  s: StanGry; zwyciezca: string; finalista: string;
  /** "pp" — finał STS Pucharu Polski (PGE Narodowy, 40 medali dla obu drużyn); "superpuchar" — patera na stadionie mistrza */
  /** "superpucharUefa" (P3) — Superpuchar UEFA: replika trofeum, 50 złotych i 50 srebrnych medali (regulamin, art. 9), stadion neutralny */
  rodzaj: "pp" | "superpuchar" | "superpucharUefa"; wynik?: string; onZamknij: () => void; obiektNazwa?: string;
}

const SLOT = 1.1; // sekundy na zawodnika przy medalach
const H_PODEST = 0.9;

function sklad(s: StanGry, k: Klub, ile: number): string[] {
  const baza = k.id === s.mojKlub && s.taktyka?.sklad?.length ? [...s.taktyka.sklad, ...k.zawodnicy] : k.zawodnicy;
  const ids = [...new Set([...baza, ...k.zawodnicy])].filter((id) => s.zawodnicy[id]);
  const kap = k.id === s.mojKlub ? s.kapitan : null;
  let br = 0; const zam = ids.length > ile ? ids.filter((id) => s.zawodnicy[id]!.poz !== "BR" || ++br <= 2) : ids, lista = (zam.length >= ile ? zam : ids).slice(0, ile); // w kadrze meczowej dwóch bramkarzy, nie wszyscy z klubu
  if (kap && s.zawodnicy[kap]) { const i = lista.indexOf(kap); if (i >= 0) lista.splice(i, 1); lista.push(kap); } // kapitan odbiera puchar ostatni
  return lista;
}

/** Proceduralny puchar (gdy model z Blendera jeszcze się wczytuje). */
function pucharZapasowy(): THREE.Group {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.95, roughness: 0.18 });
  const cz = new THREE.Mesh(new THREE.LatheGeometry([0, 0.02, 0.1, 0.16, 0.19, 0.2, 0.2].map((x, i) => new THREE.Vector2(x, i * 0.06))), m); cz.position.y = 0.32;
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.24, 12), m); n.position.y = 0.18;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x2b1d12 })); p.position.y = 0.04;
  g.add(cz, n, p); g.scale.setScalar(1.4); return g;
}

function plansza(tekst: string, pod: string, w = 1024, h = 192): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#9c0d22"); gr.addColorStop(0.5, "#c8102e"); gr.addColorStop(1, "#9c0d22");
  x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = "#ffffff"; x.fillRect(0, h - 18, w, 18);
  x.textAlign = "center"; x.font = "bold 64px Arial"; x.fillText(tekst, w / 2, 86); x.font = "34px Arial"; x.fillStyle = "#ffe9b0"; x.fillText(pod, w / 2, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(9, 9 * h / w), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0x330000, emissiveIntensity: 0.25 }));
}

interface Uczestnik { p: Postac; holder: THREE.Group; start: THREE.Vector3; meta: THREE.Vector3; t0: number; medal: "zloty" | "srebrny"; maMedal: boolean; obrot?: number; zszedl?: boolean; br?: boolean; druz: "Z" | "F" }

export function CeremoniaPucharu3D({ s, zwyciezca, finalista, rodzaj, wynik, onZamknij, obiektNazwa, przewin = 0 }: PropsCeremonii & { /** podgląd: ile sekund ceremonii pominąć na starcie */ przewin?: number }) {
  const host = useRef<any>(null);
  const [napis, setNapis] = useState("Przygotowanie sceny…");
  const kz = s.kluby[zwyciezca], kf = s.kluby[finalista];
  const klKadru = kluczKadruSceny("ceremonia-pucharu", rodzaj);
  // pkt 49: fanfara przy wręczeniu trofeum, gdy wygrał klub gracza (raz, przy otwarciu ceremonii)
  useEffect(() => { if (zwyciezca === s.mojKlub) motywWydarzenia("trofeum"); }, [zwyciezca]);
  useEffect(() => {
    const el = host.current as HTMLElement | null; if (!el || typeof document === "undefined" || !kz || !kf) return;
    let sprzataj: (() => void) | undefined; let anul = false;
    const lekka = lekkaGrafika();
    const uefaSP = rodzaj === "superpucharUefa";
    const medale = rodzaj === "pp" || uefaSP; const ileMedali = uefaSP ? 50 : 40;
    const model = uefaSP ? "proj:spuefa" : rodzaj;
    const sezonTxt = `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`;
    const nazwaTrofeum = rodzaj === "pp" ? "Puchar Polski" : uefaSP ? "Superpuchar UEFA" : "Superpuchar Polski";
    // 2.2.0: modele piłkarzy razem z trofeami (najwyżej 8 s) — bez nich drużyny stały jako kukiełki
    Promise.all([ladujZasobyOtoczenia().catch(() => undefined), lekka ? undefined : Promise.race([ladujModele().catch(() => false), new Promise((g) => setTimeout(g, 8000))])]).then(() => {
      if (anul) return;
      // P9: renderer z fabryki (WebGPU/WebGL) + prerender kadru + bateria
      sprzataj = startujScene(el, { nazwa: "ceremonia-pucharu", kadr: klKadru, antialias: !lekka, tylkoWebGL: lekka }, (sz) => {
      const renderer = sz.renderer;
      const W = () => el.clientWidth || 360, H = () => el.clientHeight || 420;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 2)); renderer.setSize(W(), H()); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = !lekka;
      const scena = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.1, 900);
      swiatla(scena, false, false, lekka, true);
      // stadion: finał PP — PGE Narodowy (teren neutralny), Superpuchar — stadion gospodarza (mistrza)
      const obiekt = (rodzaj === "pp" ? stadionNeutralny({ puchar: { obiekt: "PGE Narodowy" } }, kz) : uefaSP && obiektNazwa ? stadionNeutralny({ puchar: { obiekt: obiektNazwa } }, kz) : undefined) ?? kz;
      const stad = zbudujStadion(s, obiekt, { noc: false, wieczor: true, snieg: false, deszcz: false, widzowie: Math.round(obiekt.pojemnosc * 0.85), lekka });
      scena.add(stad.grupa);
      // podest z planszą rozgrywek
      const podest = new THREE.Group();
      const blat = new THREE.Mesh(new THREE.BoxGeometry(9, H_PODEST, 3.2), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.7 })); blat.position.y = H_PODEST / 2;
      const pas = new THREE.Mesh(new THREE.BoxGeometry(9.02, 0.18, 3.22), new THREE.MeshStandardMaterial({ color: uefaSP ? 0xf14d04 : 0xc8102e, roughness: 0.5 })); pas.position.y = H_PODEST - 0.1;
      const schody = new THREE.Mesh(new THREE.BoxGeometry(1.6, H_PODEST / 2, 1.2), new THREE.MeshStandardMaterial({ color: 0x2a2d33 })); schody.position.set(-5.2, H_PODEST / 4, 0.6);
      const tlo = plansza(rodzaj === "pp" ? "STS PUCHAR POLSKI" : uefaSP ? "SUPERPUCHAR UEFA" : "STS SUPERPUCHAR POLSKI", rodzaj === "pp" ? `FINAŁ ${sezonTxt} · PGE NARODOWY` : uefaSP ? `${s.sezon}${obiektNazwa ? ` · ${obiektNazwa.toUpperCase()}` : ""}` : `SEZON ${sezonTxt}`); tlo.position.set(0, H_PODEST + 2.2, -1.65);
      const stol = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.0, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); stol.position.set(0, H_PODEST + 0.5, -0.9);
      podest.add(blat, pas, schody, tlo, stol); podest.position.set(0, 0, -6); scena.add(podest);
      const naStole = new THREE.Group(); naStole.position.set(0, H_PODEST + 1.0, -6.9); scena.add(naStole);
      let cup: THREE.Object3D | null = trofeum(model); if (cup) { cup.scale.setScalar(1.6); jasnyMetal(cup); } naStole.add(cup ?? pucharZapasowy());
      // przedstawiciel związku (bez nazwiska) przy stole
      const oficjel = postacOsoby("dyrektor", "oficjel-zwiazku-puchar", {}, { dna: 77001, seed: 7, model: !lekka, lekka }, false); // 2.1.12: ubiór osoby z jednego źródła
      const hO = new THREE.Group(); hO.add(oficjel.g); hO.position.set(1.2, H_PODEST, -6.4); scena.add(hO);
      // drużyny
      const ile = lekka ? 11 : 16;
      const uczestnicy: Uczestnik[] = [];
      let t0 = 3, wRekach: THREE.Object3D | null = null;
      const druzyna = (k: Klub, kod: "Z" | "F") => {
        const stroj = strojeSceny(s, k, uefaSP ? "Superpuchar UEFA" : rodzaj === "pp" ? "STS Puchar Polski — Finał" : "STS Superpuchar Polski"); const ids = sklad(s, k, ile); const strona = kod === "F" ? -1 : 1;
        ids.forEach((id, i) => {
          const z = s.zawodnicy[id]!;
          const sc = stroj(z), kit = sc.kit, ks = kompletSceny(z, kit, { poziom: k.poziom, producent: producentKlubu(s, k) });
          const p = stworzPostac({ ...wyglad3D(z, { poziom: k.poziom }), ...ks.opcje, ...sc.opcje, twarz: !lekka, koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, nr: z.numer, nazwisko: z.nazwisko, seed: i * 31 + (kod === "Z" ? 3 : 17), model: !lekka, lekka });
          ks.warstwy(p.rig); sc.poBudowie(p);
          if (i === ids.length - 1 && p.rig) try { opaskaKapitana3D(p.rig, opaskaKlubowa(kit, { id: k.id, nazwa: k.nazwa }, opaskaSceny(s, k.id, "STS Puchar Polski — Finał" as never)), lekka, kolorRekawaProjektu({ wzor: kit.wzor ?? "jednolity", baza: kit.baza, dodatek: kit.dodatek ?? kit.baza })); } catch { /* model bez rig */ } // 2.2.0: kapitan (odbiera puchar ostatni) w opasce
          const holder = new THREE.Group(); holder.add(p.g); scena.add(holder);
          const start = new THREE.Vector3(strona * (4 + i * 0.75), 0, 1.5 + (i % 2) * 0.9);
          const meta = new THREE.Vector3(strona * (1.2 + (i % 8) * 0.42), H_PODEST, -6.6 + Math.floor(i / 8) * 0.9 - 0.4);
          holder.position.copy(start); holder.rotation.y = Math.PI;
          uczestnicy.push({ p, holder, start, meta, t0: medale ? t0 + i * SLOT : 0, medal: kod === "Z" ? "zloty" : "srebrny", maMedal: false, br: z.poz === "BR", druz: kod });
        });
        if (medale) t0 += ids.length * SLOT + 1.2;
      };
      druzyna(kf, "F"); druzyna(kz, "Z");
      const tWzniesienie = medale ? t0 + 1 : 6;
      const zwyc = uczestnicy.filter((u) => u.druz === "Z"); const kapitan = zwyc[zwyc.length - 1];
      // konfetti i fajerwerki
      const kitZ = kity(kz).pole[0], konfetti = konfettiPaski(scena, [kitZ.baza, kitZ.dodatek, 0xe0b030], lekka ? 600 : 2400, { x: 12, y: 8, z: 9, srodek: [0, -4.5] }); konfetti.siatka.visible = false;
      const fajerwerki: { p: THREE.Points; t: number; v: THREE.Vector3[] }[] = [];
      const wystrzel = () => {
        const m = 140, ps = new Float32Array(m * 3), v: THREE.Vector3[] = []; const sx = (Math.random() - 0.5) * 70, sy = 30 + Math.random() * 12, sz = -45 + Math.random() * 12;
        for (let i = 0; i < m; i++) { ps.set([sx, sy, sz], i * 3); v.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(6 + Math.random() * 4)); }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.BufferAttribute(ps, 3));
        const pt = new THREE.Points(g2, new THREE.PointsMaterial({ color: [0xff4040, 0xffd700, 0xffffff, 0xc8102e][Math.floor(Math.random() * 4)], size: 0.7, transparent: true })); scena.add(pt); fajerwerki.push({ p: pt, t: 0, v });
      };
      if (lekka) uproscMaterialy(scena);
      startDzwieku(1);
      let fazaNapisu = ""; const ustaw = (x: string) => { if (x !== fazaNapisu) { fazaNapisu = x; setNapis(x); } };
      let wzniesiony = false, doStrzalu = 0, t = 0, ost = performance.now(), raf = 0, stop = false;
      const krok = (dt: number) => {
        t += dt;
        // napisy i spiker
        if (t < 3) ustaw(`${nazwaTrofeum} ${sezonTxt} — ceremonia wręczenia${wynik ? ` (${wynik})` : ""}`);
        else if (medale && t < uczestnicy.filter((u) => u.druz === "F").length * SLOT + 3) ustaw(`Finalista: ${kf.nazwa} — ${ileMedali} ${uefaSP ? "srebrnych medali" : "medali pamiątkowych"}`);
        else if (medale && t < tWzniesienie) ustaw(`Zdobywca: ${kz.nazwa} — ${ileMedali} ${uefaSP ? "złotych medali" : "medali pamiątkowych"}`);
        else ustaw(rodzaj === "pp" ? `🏆 ${kz.nazwa} zdobywa Puchar Polski — przechodni puchar i replika na własność!` : uefaSP ? `🏆 ${kz.nazwa} z Superpucharem UEFA — replika trofeum na własność!` : `🏆 ${kz.nazwa} z Superpucharem Polski!`);
        for (const u of uczestnicy) {
          const lok = medale ? (t - u.t0) / SLOT : t > 3 ? 2 : -1; // 0..1 — wejście na podest
          let cel: THREE.Vector3, v = 0; if (u.druz === "F" && medale && !u.zszedl && t > tWzniesienie - 4) { u.zszedl = true; const i = uczestnicy.indexOf(u); u.meta.set(-5.6 - (i % 4) * 0.7, 0, -3.4 - Math.floor(i / 4) * 0.8); u.obrot = 0.7; } // finalista schodzi z podestu przed wzniesieniem — stoi obok i bije brawo
          if (lok < 0) cel = u.start;
          else if (lok < 1) { cel = u.start.clone().lerp(u.meta, Math.min(1, lok)); v = 2.2; }
          else cel = u.meta;
          const d = cel.clone().sub(u.holder.position); u.holder.position.add(d.multiplyScalar(Math.min(1, dt * 6)));
          if (lok >= 0.55 && !u.maMedal && medale) {
            u.maMedal = true; const md = medal(u.medal, uefaSP ? "#14204f" : "#c8102e");
            if (md) medalNaSzyi(u.p, md, uefaSP ? "#14204f" : WSTEGA_MEDALU);
            if (u.druz === "Z") reakcjaTrybun("gol", false);
          }
          if (lok >= 1) u.holder.rotation.y += ((u.obrot ?? 0) - u.holder.rotation.y) * Math.min(1, dt * 4); // twarzą do kamer
          if (wzniesiony) { if (u === kapitan) { /* puchar w dłoniach — niżej */ } else if (u.druz === "Z") { if (cieszSie(u.p, zwyc.indexOf(u), t, dt)) continue; u.p.poza = "radosc"; u.p.pozaT = 0.3; } else { u.p.poza = "klaszcze"; u.p.pozaT = 0.3; } }
          else if (lok >= 1 && u.druz === "F" && t > tWzniesienie - 2) { u.p.poza = "klaszcze"; u.p.pozaT = 0.3; }
          if (!wzniesiony || u !== kapitan || !u.p.rig) animuj(u.p, v, dt);
          if (wzniesiony && u.druz === "Z" && u !== kapitan) u.p.g.position.y = Math.abs(Math.sin(t * 6 + u.t0)) * 0.3;
          minka(u.p, u.druz === "Z" ? 1 : wzniesiony ? -0.4 : 0.2, t + u.t0);
        }
        oficjel.poza = t > tWzniesienie - 1.5 && !wzniesiony ? "klaszcze" : "stoi"; oficjel.pozaT = 0.3; animuj(oficjel, 0, dt);
        // wzniesienie trofeum
        if (!wzniesiony && t >= tWzniesienie && kapitan) {
          wzniesiony = true; konfetti.siatka.visible = true; /* 2.2.0: zwycięzcy ustawiają się w zwartej grupie za kapitanem */ const koledzy = rozstawBramkarzy(zwyc.filter((u) => u !== kapitan), (u) => !!u.br), mi = miejscaFety(koledzy.length); kapitan.meta.set(0, H_PODEST, -4.85); koledzy.forEach((u, i) => { u.meta.set(mi[i].x, H_PODEST, -5.2 + mi[i].z); u.obrot = mi[i].obrot; });
          if (!cup) { cup = trofeum(model); if (cup) cup.scale.setScalar(1.6); }
          naStole.clear(); const c = cup ?? pucharZapasowy(); c.position.set(0, 1.25, 0.1); kapitan.p.tulow.add(c); wRekach = c;
          reakcjaTrybun("gol", true);
          mow(rodzaj === "pp" ? `Puchar Polski dla drużyny ${kz.nazwa}!` : uefaSP ? `Superpuchar UEFA dla drużyny ${kz.nazwa}!` : `Superpuchar Polski dla drużyny ${kz.nazwa}!`, "spiker", { kto: "spiker-pge", plec: "M" });
        }
        if (wzniesiony && kapitan && wRekach && trzymajPuchar(kapitan.p, wRekach, scena, dt, t)) { /* puchar w dłoniach */ } else if (wzniesiony && kapitan) { kapitan.p.ramiona[0].rotation.x = kapitan.p.ramiona[1].rotation.x = -3.0; }
        if (wzniesiony) {
          konfetti.krok(t, dt);
          doStrzalu -= dt; if (doStrzalu <= 0) { wystrzel(); doStrzalu = 0.5 + Math.random() * 0.7; }
        }
        for (const f of [...fajerwerki]) {
          f.t += dt; const pa = f.p.geometry.getAttribute("position") as THREE.BufferAttribute;
          for (let i = 0; i < pa.count; i++) pa.setXYZ(i, pa.getX(i) + f.v[i].x * dt, pa.getY(i) + f.v[i].y * dt - f.t * dt * 3, pa.getZ(i) + f.v[i].z * dt);
          pa.needsUpdate = true; (f.p.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - f.t / 2.2);
          if (f.t > 2.2) { scena.remove(f.p); f.p.geometry.dispose(); (f.p.material as THREE.Material).dispose(); fajerwerki.splice(fajerwerki.indexOf(f), 1); }
        }
        stad.aktualizuj(t, wzniesiony ? 1 : 0.5);
        // kamera: szeroki plan → podest (bliżej przy wręczaniu) → obrót wokół kapitana z pucharem
        if (t < 3) { cam.position.set(Math.sin(t * 0.25) * 6, 9 - t, 22 - t * 2); cam.lookAt(0, 1.5, -6); }
        else if (!wzniesiony) { cam.position.set(-2 + Math.sin(t * 0.15) * 2, 3.6, 7.5); cam.lookAt(0, H_PODEST + 1.1, -6.5); }
        else { const k = Math.sin((t - tWzniesienie) * 0.25) * 0.6; /* kamera chodzi przed grupą — nigdy za plecami */ cam.position.set(Math.sin(k) * 7, 3 + Math.sin(k * 0.7) * 0.6, -6 + Math.cos(k) * 7); cam.lookAt(0, H_PODEST + 1.6, -6.4); }
      };
      for (let i = 0; i < przewin * 20; i++) krok(0.05);
      const petla = () => { if (stop) return; raf = requestAnimationFrame(petla); const nn = performance.now(), dt = Math.min(0.05, (nn - ost) / 1000); ost = nn; krok(dt); if (sz.czyRysowac(nn)) sz.klatka(scena, cam); };
      raf = requestAnimationFrame(petla);
      const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
      window.addEventListener("resize", resize); setTimeout(resize, 60);
      return () => { stop = true; cancelAnimationFrame(raf); window.removeEventListener("resize", resize); sz.zwolnij(scena); };
      }, () => setNapis("Grafika 3D niedostępna na tym urządzeniu"));
    });
    return () => { anul = true; sprzataj?.(); };
  }, [zwyciezca, finalista, rodzaj]);
  return (
    <View style={{ flex: 1, backgroundColor: "#05070d" }}>
      <View ref={host} style={{ flex: 1, minHeight: 360, overflow: "hidden" }} />
      <View style={{ position: "absolute", left: 10, right: 10, bottom: 64, backgroundColor: "rgba(156,13,34,0.88)", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 }}>
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, textAlign: "center" }}>{napis}</Text>
      </View>
      <Pressable onPress={onZamknij} style={{ position: "absolute", left: 10, right: 10, bottom: 12, minHeight: 44, borderRadius: 8, backgroundColor: "#ffce47", alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#1b1d22", fontWeight: "800" }}>Zakończ ceremonię</Text>
      </Pressable>
    </View>
  );
}
