// Prezentacja nowego zawodnika w 3D: ścianka z herbem klubu, stolik z kontraktem, prezes, trener i zawodnik w koszulce
// z numerem; flesze fotoreporterów; kto mówi — gestykuluje; akcje: podpis, szalik w górę, całowanie herbu, żonglerka.
import { opcjeSztabuSceny } from "../ubiorSztabu3d";
import { postacOsoby } from "./osoby3d";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { budowaTreneraGracza } from "../../engine/budowaGra";
import { strojeSceny } from "./strojSceny";
import * as THREE from "three";
import type { Klub, StanGry, Zawodnik } from "../../engine/types";
import type { KtoMowi } from "../../engine/prezentacja";
import { HERBY } from "../../data/herby";
import { kluczHerbu } from "../Herb";
import { barwyKlubu } from "../barwy";
import { kity } from "../strojeDane";
import { scianka as sciankaSponsorow } from "./Konferencja3D";
import { uproscMaterialy } from "./stadion3d";
import { kompletSceny } from "../ubior3d";
import { animuj, grajPoze, idzModel, minka, stworzPostac, wyglad3D, type Postac } from "./zawodnik3d";
import { koscRig, ladujModele, modeleGotowe, przyczep } from "./pilkarzModel";
import { uruchomScene, type ScenaZywa } from "./renderer/scenaZywa"; // P9: fabryka WebGPU/WebGL + prerender + bateria
import { podepnijMowcow, temperament } from "./zywePostacie/rozmowaZywa"; // P9: usta, wzrok i mruganie jak w konferencji
import { krokZycia, zycie } from "./zywePostacie/zycie3d";
import { KadrSceny, kluczKadruSceny } from "../leniwe/kadrTla";
import { dnaTreneraGracza } from "../wiekOsoby";
import { utworzHerb3D } from "./herb3d";

export function Prezentacja3D({ s, klub, z, mowi, akcja }: { s: StanGry; klub: Klub; z: Zawodnik; mowi: KtoMowi | null; akcja?: string }) {
  const host = useRef<any>(null);
  const stan = useRef({ mowi, akcja }); stan.current = { mowi, akcja };
  // postacie z Blendera (zawodnik w stroju klubu, prezes i trener — cywile); bez modelu — postacie proceduralne
  const [model, setModel] = useState(modeleGotowe());
  const [brak3D, setBrak3D] = useState(false); // P9: bez WebGL — statyczny kadr
  const klKadru = kluczKadruSceny("prezentacja", klub.id);
  useEffect(() => { if (model) return; let ok = true; const t = setTimeout(() => ok && setModel(true), 30000); ladujModele().finally(() => { if (ok) setModel(true); }); return () => { ok = false; clearTimeout(t); }; }, []);
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!model || !el || typeof document === "undefined") return;
    let anul = false, sprzataj: (() => void) | null = null; const ramka: HTMLElement = el;
    uruchomScene(el, { nazwa: "prezentacja", kadr: klKadru, antialias: true })
      .then((sz) => { if (anul) { sz.zwolnij(); return; } sprzataj = buduj(sz); }, () => { if (!anul) setBrak3D(true); });
    return () => { anul = true; sprzataj?.(); };
    function buduj(sz: ScenaZywa): () => void {
    const el = ramka, renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(W(), H());
    const scena = new THREE.Scene(); scena.background = new THREE.Color(0x15181d);
    scena.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.1));
    const reflektor = new THREE.PointLight(0xfff3e0, 3, 20); reflektor.position.set(0, 4, 4); scena.add(reflektor);
    const flesz = new THREE.PointLight(0xffffff, 0, 25); flesz.position.set(0, 2, 5); scena.add(flesz);
    const kit = kity(klub).pole[0];
    // ścianka sponsorska — ta sama co na konferencji (P9): herb klubu i znaki sponsorów klubu (nasze marki)
    const tex = sciankaSponsorow(klub, (s.sponsorzy ?? []).map((x) => x.nazwa));
    const scianka = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshLambertMaterial({ map: tex })); scianka.position.set(0, 2.25, -1.6); scena.add(scianka);
    const pod = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshLambertMaterial({ color: 0x2b2f36 })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
    const stol = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.9), new THREE.MeshLambertMaterial({ color: 0x1d2530 })); stol.position.set(0, 0.78, 0.6); scena.add(stol);
    const obrus = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 0.04), new THREE.MeshLambertMaterial({ color: new THREE.Color(kit.baza) })); obrus.position.set(0, 0.42, 1.05); scena.add(obrus);
    const kontrakt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.01, 0.4), new THREE.MeshLambertMaterial({ color: 0xf5f5f5 })); kontrakt.position.set(0, 0.83, 0.6); scena.add(kontrakt);
    // postacie
    const prezes = postacOsoby("prezes", `prezes-${klub.id}`, { wnetrze: true, barwy: barwyKlubu(klub.nazwa) as [string, string] }, { twarz: true, seed: 777, lysy: true }, false); // 2.1.12: garnitur z jednego źródła (ui/ubiorOsob)
    const trener = stworzPostac({ dna: dnaTreneraGracza(s), budowa: budowaTreneraGracza(s), rola: "trener", osoba: "trener-moj", twarz: true, ...opcjeSztabuSceny(s, klub, "trener", "trener-moj", { wnetrze: true }), nr: 0, seed: 21, model: true, cywil: true });
    const sc = strojeSceny(s, klub)({ poz: "N" as never }), ks = kompletSceny(z, kit, { poziom: klub.poziom }); // na prezentacji także bramkarz w koszulce z pola (jak trzymana koszulka)
    const zaw = stworzPostac({ ...wyglad3D(z, { poziom: klub.poziom }), ...ks.opcje, ...sc.opcje, twarz: true, koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, nr: z.numer ?? 0, nazwisko: z.nazwisko, seed: [...z.id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true });
    ks.warstwy(zaw.rig); sc.poBudowie(zaw);
    if (zaw.rig) { const k = zaw.g.scale.y; stol.position.y *= k; kontrakt.position.y *= k; obrus.scale.y = k; obrus.position.y *= k; } // prawdziwy wzrost (sylwetka3d): stół do podpisu na wysokość zawodnika
    const ustaw = (p: Postac, x: number) => { p.g.position.set(x, 0, 0); scena.add(p.g); };
    // P9: życie postaci jak na konferencji — usta w rytm głosu (rola z mow: zawodnik / trener; prezes mówi głosem roli „trener”),
    // wzrok na mówiącego albo w obiektywy fotoreporterów, mrugnięcie i oddech na granicach fraz
    const zP = zycie(prezes, 0.8), zT = zycie(trener, temperament(dnaTreneraGracza(s))), zZ = zycie(zaw, 0.95);
    const wypisz = podepnijMowcow((e) => (e.rola === "zawodnik" ? zZ : e.rola === "trener" ? (e.kto === s.trener ? zT : zP) : null), () => [zP, zT, zZ]);
    const _gl = new THREE.Vector3(), _ob = new THREE.Vector3(0, 1.7, 4.3);
    ustaw(prezes, -1.3); ustaw(zaw, 0); ustaw(trener, 1.3);
    // koszulka trzymana w rękach + szalik
    const kc = document.createElement("canvas"); kc.width = 128; kc.height = 128; const kg = kc.getContext("2d")!; kg.fillStyle = kit.baza; kg.fillRect(0, 0, 128, 128); kg.fillStyle = kit.dodatek; kg.textAlign = "center"; kg.font = "bold 18px Arial"; kg.fillText(z.nazwisko.toUpperCase().slice(0, 11), 64, 30); kg.font = "bold 64px Arial"; kg.fillText(String(z.numer ?? ""), 64, 96);
    const koszulka = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(kc), side: THREE.DoubleSide })); koszulka.position.set(-0.65, 1.25, 0.25); scena.add(koszulka);
    const szalik = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.02), new THREE.MeshLambertMaterial({ color: new THREE.Color(kit.dodatek) })); szalik.visible = false; scena.add(szalik);
    const pilka = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshLambertMaterial({ color: 0xffffff })); pilka.visible = false; scena.add(pilka);
    // model: długopis w prawej dłoni (widoczny przy podpisie), szalik rozpięty między dłońmi (liczony z kości co klatkę)
    const dlugopis = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6), new THREE.MeshLambertMaterial({ color: 0x1b2a5a })); dlugopis.visible = false;
    if (zaw.rig) { dlugopis.position.set(-0.55, 1.1, 0.31); dlugopis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.38, 0.43, 0.8).normalize()); przyczep(zaw.g, zaw.rig, "hand_r", dlugopis); }
    const dlL = koscRig(zaw.rig, "middle_01_l"), dlP = koscRig(zaw.rig, "middle_01_r"), pioro = koscRig(zaw.rig, "index_02_r");
    const vL = new THREE.Vector3(), vP = new THREE.Vector3(), osX = new THREE.Vector3(1, 0, 0);
    let zonglT = 0;
    uproscMaterialy(scena);
    // P18: herb klubu jako złota bryła 3D na stoliku obok kontraktu (herb3d.ts — ten sam herb co w UI; dochodzi leniwie, PBR)
    const herb3d = utworzHerb3D(scena, { klub }, { rozmiar: 0.5, wariant: "zloty", obrot: 0.55 }); herb3d.grupa.position.set(0.6, stol.position.y + 0.04 + 0.28, 0.85);
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.1, 60);
    let t = 0, ost = performance.now(), raf = 0, fleszT = 0;
    const petla = () => {
      raf = requestAnimationFrame(petla);
      if (!sz.czyRysowac(performance.now())) { ost = performance.now(); return; } // P9: pauza poza ekranem, bateria
      const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt;
      const { mowi: m, akcja: a } = stan.current;
      for (const [p, kto] of [[prezes, "prezes"], [trener, "trener"], [zaw, "zawodnik"]] as const) {
        if (p.rig) { // model: mówiący gestykuluje (klip „mowi”), zawodnik wykonuje akcję (podpis, szalik, żonglerka)
          if (p === zaw && (a === "szalik" || a === "herb")) grajPoze(p, "trzymaSzal", dt);
          else if (p === zaw && a === "podpis") grajPoze(p, "podpis", dt);
          else if (p === zaw && a === "zonglerka") { zonglT -= dt; if (zonglT <= 0) { zonglT = Math.PI / 5; p.poza = "podanie"; p.pozaT = 0.45; } animuj(p, 0, dt); }
          else if (m === kto) grajPoze(p, "mowi", dt, kto === "prezes" ? 0.2 : 0.6);
          else idzModel(p, 0, dt);
          continue;
        }
        animuj(p, 0, dt); minka(p, 0.4, t, m === kto);
        if (m === kto) { p.ramiona[0].rotation.x = -0.9 - Math.abs(Math.sin(t * 4)) * 0.6; }
      }
      // akcje
      szalik.visible = a === "szalik" || a === "herb";
      if (szalik.visible && dlL && dlP) { // szalik między dłońmi modelu
        dlL.getWorldPosition(vL); dlP.getWorldPosition(vP); szalik.position.copy(vL).add(vP).multiplyScalar(0.5); szalik.position.y += 0.03;
        szalik.scale.x = (vL.distanceTo(vP) + 0.3) / 1.3; szalik.quaternion.setFromUnitVectors(osX, vL.sub(vP).normalize());
      } else if (szalik.visible) { zaw.ramiona[0].rotation.x = zaw.ramiona[1].rotation.x = -2.9; szalik.position.set(0, 2.35, 0.1); }
      dlugopis.visible = a === "podpis";
      if (a === "podpis" && pioro) { pioro.getWorldPosition(vP); kontrakt.position.set(vP.x + 0.06, 0.83, Math.min(0.95, Math.max(0.3, vP.z + 0.05))); } else kontrakt.position.set(0, 0.83, 0.6);
      koszulka.visible = a !== "szalik" && a !== "herb" && a !== "zonglerka";
      if (a === "herb") { zaw.tulow.rotation.x = 0.15; }
      pilka.visible = a === "zonglerka";
      if (a === "zonglerka" && zaw.rig) pilka.position.set(-0.16, 0.25 + Math.abs(Math.sin(t * 5)) * 0.9, 0.38);
      else if (a === "zonglerka") { pilka.position.set(0.15, 0.25 + Math.abs(Math.sin(t * 5)) * 0.9, 0.35); zaw.uda[1].rotation.x = -Math.max(0, Math.sin(t * 5)) * 0.8; }
      if (a === "podpis") { zaw.ramiona[1].rotation.x = -0.9; zaw.tulow.rotation.x = 0.35; }
      herb3d.klatka(dt);
      // flesze fotoreporterów
      fleszT -= dt; if (fleszT <= 0) { fleszT = 0.25 + Math.random() * (a === "flesz" || a === "szalik" || a === "herb" ? 0.4 : 1.6); flesz.intensity = 14; flesz.position.set((Math.random() - 0.5) * 6, 1.5 + Math.random(), 4 + Math.random() * 2); }
      flesz.intensity *= 0.82;
      const cel = m === "prezes" ? -1.3 : m === "trener" ? 1.3 : 0;
      cam.position.set(cel * 0.6 + Math.sin(t * 0.2) * 0.3, 1.7, 4.3); cam.lookAt(cel * 0.8, 1.3, 0);
      // P9: wzrok — na mówiącego (głos albo kwestia z planu prezentacji), bez mówcy — w obiektywy; usta z głosu
      const mowca = [zP, zT, zZ].find((x) => x.mowca.mowi) ?? (m === "prezes" ? zP : m === "trener" ? zT : m === "zawodnik" ? zZ : null);
      if (mowca) _gl.set(mowca.p.g.position.x, 1.6 * (mowca.p.rig ? mowca.p.g.scale.y : 1), mowca.p.g.position.z);
      for (const x of [zP, zT, zZ]) { x.cel = mowca && mowca !== x ? _gl : _ob; if (x.p.rig) krokZycia(x, dt, t, n); }
      sz.klatka(scena, cam);
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => { cancelAnimationFrame(raf); wypisz(); window.removeEventListener("resize", resize); herb3d.zwolnij(); sz.zwolnij(scena); };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z.id, model]);
  if (brak3D) return <KadrSceny klucz={klKadru} proporcja={16 / 10} statyczny />;
  return <View ref={host} style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#15181d", borderRadius: 12, overflow: "hidden" }} />;
}
