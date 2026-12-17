// Rozmowa z zawodnikiem w gabinecie trenera (3D): biurko, okno z widokiem na boisko, tablica taktyczna, gablota z pucharami,
// herb klubu na ścianie. Zawodnik siedzi naprzeciwko w stroju treningowym klubu i reaguje mimiką i gestami.
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import * as THREE from "three";
import { uproscMaterialy } from "./stadion3d";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Klub, Zawodnik } from "../../engine/types";
import { HERBY } from "../../data/herby";
import { kluczHerbu } from "../Herb";
import { kity } from "../strojeDane";
import { emocja as ustawEmocje, gestZgiety, grajPoze, minka, stworzPostac, wyglad3D, type Postac } from "./zawodnik3d";
import { ladujModele, modeleGotowe, WYS_BLATU, WYS_SIEDZISKA } from "./pilkarzModel";
import { lekkaGrafika } from "./Stadion3DWidok";
import { uriObrazka } from "./Konferencja3D";
import { zwolnijWidok } from "./sprzatanie";
import { krokZycia, zycie } from "./zywePostacie/zycie3d";
import { naMowe } from "./zywePostacie/sygnalMowy";
import { drewno as fakturaDrewna, parkiet, tynk, widokZOkna } from "./zywePostacie/teksturyWnetrz"; // P6: faktury wnętrza
import { czasNaKlatke, krokAutoJakosci, nowaAutoJakosc, poziomJakosci, zastosujJakosc } from "./zywePostacie/autoJakosc"; // 1.15: auto-jakość na słabszych telefonach
import { telefonTeraz } from "./realizm3d/profilLod";
import { podepnijDiagnostyke } from "./renderer/utworzRenderer";

export function Rozmowa3D({ klub, z, emocja, mowi, trofea, trenerDna, mina }: { klub: Klub; z: Zawodnik; emocja: number; mowi: "trener" | "zawodnik" | null; trofea: number; trenerDna?: number; /** etykieta mimiki z generatora rozmów (twarzModelu.EMOCJE: radosc, krzyk, porazka, zdziwienie, skupienie…) */ mina?: string }) {
  const host = useRef<any>(null);
  const stan = useRef({ emocja, mowi, mina }); stan.current = { emocja, mowi, mina };
  // postacie z Blendera; gdy model się nie wczyta w kilka sekund — postacie proceduralne
  // 0 — czekamy, 1 — po 5 s postacie zastępcze, 2 — modele gotowe (scena przebudowuje się z postaciami z DNA, jak na portrecie)
  const [model, setModel] = useState(modeleGotowe() ? 2 : 0);
  useEffect(() => { if (model === 2) return; let ok = true; const t = setTimeout(() => ok && setModel((m) => Math.max(m, 1)), 5000); ladujModele().then((g) => { if (ok) setModel(g ? 2 : 1); }, () => { if (ok) setModel(1); }); return () => { ok = false; clearTimeout(t); }; }, []);
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!model || !el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return; }
    podepnijDiagnostyke(renderer, "rozmowa");
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 200;
    // wydajność (scena „chodziła” wolno): rozdzielczość do 1,5×, jedno źródło cienia z mapą 1024 i filtrem PCF,
    // rysowanie bez łańcucha efektów (OutputPass robił to samo co renderer: tone mapping + sRGB), pauza poza ekranem
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 1.5)); renderer.setSize(W(), H());
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
    el.appendChild(renderer.domElement);
    const scena = new THREE.Scene(); scena.background = new THREE.Color(0x2a2520);
    const kity0 = kity(klub); const kit = z.poz === "BR" ? kity0.bramkarz[0] : kity0.pole[0];
    // światło neutralne (dzienne z okna + lampa o ciepłej, ale nie pomarańczowej barwie) — karnacja jak na portrecie, bez czerwonego zafarbu
    scena.add(new THREE.HemisphereLight(0xf6f4f0, 0x4a4540, 0.9));
    const okno = new THREE.DirectionalLight(0xf4f6ff, 1.35); okno.position.set(-4, 4, 1); okno.castShadow = true; okno.shadow.mapSize.set(1024, 1024); okno.shadow.camera.near = 0.5; okno.shadow.camera.far = 12; Object.assign(okno.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); okno.shadow.bias = -0.0008; okno.shadow.normalBias = 0.03; scena.add(okno); // bez trądziku cieni na postaciach
    const lampa = new THREE.PointLight(0xffead2, 1.2, 6); lampa.position.set(0.8, 2.1, 0.2); scena.add(lampa);
    // kontra (światło z tyłu, jak w wywiadach telewizyjnych): jasny obrys włosów i ramion oddziela postacie od ściany
    const kontra = new THREE.DirectionalLight(0xfff0dc, 0.7); kontra.position.set(1.6, 2.8, -2.3); kontra.target.position.set(0, 1.5, 0.5); scena.add(kontra, kontra.target);
    const texBiurka = fakturaDrewna(0x6b4a2e, lekka, 23); // P6: biurko z usłojeniem
    const drewno = new THREE.MeshStandardMaterial({ color: texBiurka ? 0xb08a68 : 0x6b4a2e, map: texBiurka ?? undefined, roughness: 0.55 });
    const texPod = klub.poziom >= 8 ? null : parkiet(lekka, klub.poziom >= 5 ? 0x7a6a58 : 0x8a6a4a); // P6: parkiet (w baraku zostaje gołe linoleum)
    const pod = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: texPod ? 0xffffff : 0x5a4636, map: texPod ?? undefined, roughness: 0.75 })); pod.rotation.x = -Math.PI / 2; pod.receiveShadow = true; scena.add(pod);
    // pomieszczenie wg szczebla: gabinet trenera (Ekstraklasa … III liga), pokój w budynku klubowym (IV liga, okręgówka),
    // kanciapa w baraku przy boisku (klasy A–C) — boazeria, jarzeniówka, bez laptopa i gabloty
    const pz = klub.poziom ?? 1, barak = pz >= 8, skromnie = pz >= 5;
    const boaz = barak ? (() => { const c2 = document.createElement("canvas"); c2.width = 256; c2.height = 128; const g2 = c2.getContext("2d")!; for (let x = 0; x < 256; x += 16) { g2.fillStyle = x % 32 ? "#a17c52" : "#94704a"; g2.fillRect(x, 0, 16, 128); g2.fillStyle = "rgba(0,0,0,0.25)"; g2.fillRect(x, 0, 1, 128); } const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(4, 1); return t2; })() : null;
    const texSc = boaz ? null : tynk(skromnie ? 0xc9cfc4 : 0xd9d2c5, lekka); // P6: tynk z ziarnem i listwą
    const sciana = (w: number, x: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), new THREE.MeshStandardMaterial({ color: boaz || texSc ? 0xffffff : skromnie ? 0xc9cfc4 : 0xd9d2c5, map: boaz ?? texSc ?? undefined, roughness: 1 })); m.position.set(x, 1.6, z); m.rotation.y = ry; scena.add(m); };
    if (barak) { const jarz = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.1), new THREE.MeshBasicMaterial({ color: 0xf4fbff })); jarz.position.set(0, 3.15, 0); scena.add(jarz); }
    sciana(8, 0, -2.5, 0); sciana(8, -3, 0, Math.PI / 2); sciana(8, 3, 0, -Math.PI / 2);
    // okno z widokiem na boisko
    { // P6: prawdziwy widok z okna (niebo, trybuna w barwach klubu z kibicami, murawa w pasy) zamiast dwóch płaskich kolorów
      const texO = widokZOkna({ kolorKlubu: kit.baza, lekka });
      const widok = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.44), new THREE.MeshBasicMaterial({ color: texO ? 0xffffff : 0x4caf50, map: texO ?? undefined })); widok.position.set(-2.98, 1.78, -0.4); widok.rotation.y = Math.PI / 2; scena.add(widok); }
    for (const dy of [0, 0.7, 1.4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.5), new THREE.MeshStandardMaterial({ color: 0xffffff })); r.position.set(-2.95, 1.0 + dy, -0.4); scena.add(r); }
    // tablica taktyczna z ustawieniem
    const c = document.createElement("canvas"); c.width = 512; c.height = 320; const g = c.getContext("2d")!;
    g.fillStyle = "#1f6f3a"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(10, 10, 492, 300); g.beginPath(); g.moveTo(256, 10); g.lineTo(256, 310); g.stroke(); g.beginPath(); g.arc(256, 160, 40, 0, 7); g.stroke();
    for (let i = 0; i < 10; i++) { g.fillStyle = kit.baza; g.beginPath(); g.arc(80 + (i % 4) * 50 + (i > 7 ? 120 : 0), 50 + Math.floor(i / 4) * 90 + (i % 2) * 20, 11, 0, 7); g.fill(); }
    g.strokeStyle = "#ffeb3b"; g.beginPath(); g.moveTo(180, 140); g.quadraticCurveTo(300, 60, 400, 140); g.stroke();
    const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace;
    const tablica = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshStandardMaterial({ map: tt })); tablica.position.set(0.9, 1.8, -2.48); scena.add(tablica);
    // herb klubu w ramie
    const herbMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const uri = (klub.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(klub) ?? ""]));
    if (uri) new THREE.TextureLoader().load(uri, (t) => { t.colorSpace = THREE.SRGBColorSpace; herbMat.map = t; herbMat.needsUpdate = true; });
    const texD = fakturaDrewna(0x5a3c22, lekka); // P6: drewno z usłojeniem (rama herbu, gablota)
    const rama = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.04), new THREE.MeshStandardMaterial({ color: texD ? 0x8a6a50 : 0x3a2a1a, map: texD ?? undefined })); rama.position.set(-1.0, 2.0, -2.47); scena.add(rama);
    const herb = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), herbMat); herb.position.set(-1.0, 2.0, -2.44); scena.add(herb);
    // gablota z pucharami
    if (!barak) { const gab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 1.4), new THREE.MeshStandardMaterial({ color: texD ? 0x8a6a50 : 0x3a2a1a, map: texD ?? undefined, roughness: 0.4 })); gab.position.set(2.72, 0.9, -1.2); scena.add(gab);
    const zloto = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.25 });
    for (let i = 0; i < Math.min(8, trofea); i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.22, 10), zloto); p.position.set(2.5, 0.55 + Math.floor(i / 3) * 0.45, -1.7 + (i % 3) * 0.45); scena.add(p); } }
    // zawodnik (strój treningowy klubu) — siedzi naprzeciw kamery; trener (od tyłu, przy kamerze)
    const zaw: Postac = stworzPostac({ ...wyglad3D(z), twarz: true, koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor === "pasy" ? "jednolity" : kit.wzor, spodenki: kit.dodatek, getry: kit.baza, nr: z.numer, nazwisko: z.nazwisko, seed: [...z.id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true });
    const trener = stworzPostac({ dna: trenerDna, rola: "trener", osoba: "trener-moj", koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 21, model: true, cywil: true });
    const mdl = !!zaw.rig; // model z Blendera: biurko i krzesła na wysokość klipów (postacie przy stole w skali 1)
    // prawdziwy wzrost (sylwetka3d): biurko na wysokość trenera, krzesła na wysokość siedzących
    const kZ = zaw.rig ? zaw.g.scale.y : 1, kT = trener.rig ? trener.g.scale.y : 1;
    const BY = mdl ? WYS_BLATU * kT - 0.04 : 0.78, dB = BY - 0.78, SY0 = mdl ? WYS_SIEDZISKA : 0.51, KZ = mdl ? 0.86 : 0.95;
    // biurko, laptop, krzesła
    const biurko = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 1.0), drewno); biurko.position.set(0, BY, 0); biurko.castShadow = true; biurko.receiveShadow = true; scena.add(biurko);
    for (const [x, zz] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.06, BY, 0.06), drewno); n.position.set(x, BY / 2, zz); scena.add(n); }
    if (!barak) { const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.28), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.7 })); laptop.position.set(0.45, 0.83 + dB, 0.15); scena.add(laptop);
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), new THREE.MeshStandardMaterial({ color: 0x223355, emissive: new THREE.Color(0x335588), emissiveIntensity: 0.8 })); ekran.position.set(0.45, 0.96 + dB, 0.02); ekran.rotation.x = -0.2; scena.add(ekran); } else { const termos = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x2e5e3a, metalness: 0.5, roughness: 0.4 })); termos.position.set(0.45, 0.93 + dB, 0.1); scena.add(termos); }
    const kubek = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), new THREE.MeshStandardMaterial({ color: kit.baza })); kubek.position.set(-0.5, 0.87 + dB, 0.1); scena.add(kubek);
    const krzeslo = (zz: number) => { const SY = SY0 * (zz > 0 ? kT : kZ) - 0.03; const k = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: 0x222222 })); k.position.set(zz > 0 && mdl ? 0.45 : 0, SY, zz); scena.add(k); const opar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: 0x222222 })); opar.position.set(zz > 0 && mdl ? 0.45 : 0, SY + 0.32, zz + Math.sign(zz) * 0.25); scena.add(opar); };
    krzeslo(-KZ); krzeslo(KZ);
    if (zaw.rig) { zaw.g.position.set(0, 0, -0.8); zaw.poza = "sluchaSiedzi"; zaw.pozaT = 1; }
    else { zaw.g.position.set(0, -0.38 + 0.3, -0.95); zaw.uda.forEach((u) => (u.rotation.x = -1.45)); zaw.lydki.forEach((l) => (l.rotation.x = 1.45)); }
    scena.add(zaw.g);
    if (trener.rig) { trener.g.position.set(0.45, 0, 0.8); trener.g.rotation.y = Math.PI; trener.poza = "przyStole"; trener.pozaT = 1; }
    else { trener.g.position.set(0.45, -0.08, 0.95); trener.g.rotation.y = Math.PI; trener.uda.forEach((u) => (u.rotation.x = -1.45)); trener.lydki.forEach((l) => (l.rotation.x = 1.45)); }
    scena.add(trener.g);
    // życie postaci: usta zsynchronizowane z wypowiedzią (sygnał z głosu gry), kontakt wzrokowy, kiwanie, sakkady
    const zZ = zycie(zaw, 0.8 + ([...z.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 40) / 100), zT = zycie(trener, 0.85 + ((trenerDna ?? 7) % 35) / 100);
    const wypisz = naMowe((e) => {
      const kto = e.rola === "trener" ? zT : e.rola === "zawodnik" ? zZ : null; if (!kto) return;
      if (e.typ === "start") { kto.mowca.start(e.tekst, e.tempo, e.t); (kto === zT ? zZ : zT).mowca.przerwij(); }
      else if (e.typ === "slowo" && e.znak != null) kto.mowca.slowo(e.znak, e.t); else if (e.typ === "koniec") kto.mowca.koniec(e.t);
    });
    const _gZ = new THREE.Vector3(), _gT = new THREE.Vector3();
    const cam = new THREE.PerspectiveCamera(36, W() / H(), 0.05, 50);
    const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scena, cam)); composer.addPass(new OutputPass()); // tylko do sprzątania (nieużywany przy rysowaniu)
    let widac = true; const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null; obs?.observe(el);
    if (lekka) { renderer.shadowMap.enabled = false; uproscMaterialy(scena); }
    let t = 0, ost = performance.now(), raf = 0, emo = 0, ostR = 0;
    const aj = nowaAutoJakosc({ telefon: telefonTeraz(), lekka }, performance.now());
    if (!lekka) zastosujJakosc(poziomJakosci(aj), renderer, window.devicePixelRatio || 1);
    const petla = () => {
      raf = requestAnimationFrame(petla);
      { const teraz = performance.now(); if (!czasNaKlatke(aj, teraz - ostR)) return; // 1.15: auto-jakość (słabszy telefon)
        if (krokAutoJakosci(aj, teraz - ostR, teraz) != null) zastosujJakosc(poziomJakosci(aj), renderer, window.devicePixelRatio || 1); ostR = teraz; }
      const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt;
      const { emocja: e, mowi: m } = stan.current;
      emo += (e - emo) * Math.min(1, dt * 2);
      minka(zaw, emo, t, m === "zawodnik");
      ustawEmocje(zaw, stan.current.mina ? stan.current.mina : emo > 0.35 ? "radosc" : emo < -0.45 ? "kartka" /* złość przy stole — nie krzyk (otwarta szczęka) */ : emo < -0.2 ? "porazka" : m === "zawodnik" ? "skupienie" : "neutralna", 0.6); // mimika modelu (twarz z DNA)
      if (trener.rig) ustawEmocje(trener, m === "trener" || zT.mowca.mowi ? "skupienie" : emo < -0.45 ? "zdziwienie" : emo > 0.35 ? "radosc" : "neutralna", 0.5); // P6: mimika trenera (widać w zbliżeniach i odbiciu kamery)
      if (zaw.rig && (m === "zawodnik" || zZ.mowca.mowi)) gestZgiety(zaw, 0, [-0.25, -0.55, 0.8], [0.25 + Math.sin(t * 2.3) * 0.25, 0.15 + Math.abs(Math.sin(t * 3.1)) * 0.25, 1], 0.45); // gestykulacja dłonią w rytm mowy
      // mowa ciała: zadowolony — otwarte ręce i kiwanie; zły — skrzyżowane ręce, odchylony; neutralny — słucha
      const [r1, r2] = zaw.ramiona;
      if (zaw.rig) grajPoze(zaw, m === "zawodnik" ? "mowiPrzyStole" : emo < -0.3 ? "siedziRekeSkrzyz" : emo > 0.3 ? "sluchaSiedzi" : "przyStole", dt, 0.3);
      else if (emo < -0.3) { r1.rotation.x = -1.2; r2.rotation.x = -1.2; r1.rotation.z = 0.9; r2.rotation.z = -0.9; zaw.tulow.rotation.x = -0.12; zaw.tulow.rotation.y = Math.sin(t * 0.8) * 0.12; }
      else if (emo > 0.3) { r1.rotation.x = -0.9 - Math.abs(Math.sin(t * 2)) * 0.3; r2.rotation.x = -0.9; r1.rotation.z = -0.25; r2.rotation.z = 0.25; zaw.tulow.rotation.x = 0.1 + Math.sin(t * 3) * 0.03; zaw.tulow.rotation.y = 0; }
      else { r1.rotation.x = -0.7; r2.rotation.x = -0.7; r1.rotation.z = 0.05; r2.rotation.z = -0.05; zaw.tulow.rotation.x = 0.05 + Math.sin(t * 1.2) * 0.01; zaw.tulow.rotation.y = 0; }
      if (trener.rig) grajPoze(trener, m === "trener" ? "mowiPrzyStole" : "przyStole", dt, 0.6);
      else trener.tulow.rotation.y = m === "trener" ? Math.sin(t * 2) * 0.1 : 0; trener.ramiona[0].rotation.x = m === "trener" ? -1.0 - Math.abs(Math.sin(t * 3)) * 0.5 : -0.8;
      // kamera: zza ramienia trenera, przy reakcji zbliżenie na twarz zawodnika
      const blisko = m === "zawodnik" || Math.abs(emo) > 0.5;
      // siedzący model jest niższy od dawnej postaci — kamera niżej
      const pc = mdl ? (blisko ? new THREE.Vector3(-0.3, 1.38, 0.35) : new THREE.Vector3(-1.05, 1.75, 2.0)) : blisko ? new THREE.Vector3(-0.35, 1.95, 0.55) : new THREE.Vector3(-1.05, 1.95, 2.0);
      cam.position.lerp(pc, 1 - Math.exp(-dt * 1.8)); if (mdl) cam.lookAt(0, blisko ? 1.2 : 1.0, -0.8); else cam.lookAt(0, blisko ? 1.9 : 1.6, -0.95);
      // kontakt wzrokowy: patrzą sobie w oczy; zły zawodnik odwraca wzrok (unik), po dobrej wiadomości patrzy pewnie
      _gZ.set(zaw.g.position.x, zaw.g.position.y + 1.2 * (zaw.rig ? zaw.g.scale.y : 1), zaw.g.position.z); _gT.set(trener.g.position.x, trener.g.position.y + 1.25 * (trener.rig ? trener.g.scale.y : 1), trener.g.position.z);
      zZ.cel = _gT; zT.cel = _gZ; zZ.unik = emo < -0.45 ? 0.75 : emo < -0.2 && !zZ.mowca.mowi ? 0.35 : 0;
      if (zaw.rig) krokZycia(zZ, dt, t, n); if (trener.rig) krokZycia(zT, dt, t, n);
      if (widac) renderer.render(scena, cam);
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); composer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => { cancelAnimationFrame(raf); wypisz(); obs?.disconnect(); window.removeEventListener("resize", resize); zwolnijWidok(renderer, scena, composer); };
  }, [klub.id, z.id, model]);
  return <View ref={host} style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#2a2520", borderRadius: 12, overflow: "hidden" }} />;
}
