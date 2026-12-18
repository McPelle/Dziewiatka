// Konferencja prasowa w 3D. Scenografia wg szczebla klubu (zywePostacie/scenografiaKonferencji): sala prasowa ze ścianką
// i bandą LED sponsorów w Ekstraklasie … sala klubowa z roll-upami … świetlica … szatnia … barak przy boisku w klasie C.
// Postacie żywe (zywePostacie/zycie3d): usta zsynchronizowane z wypowiedzią (sygnał z głosu gry — tempo, granice słów),
// kontakt wzrokowy (trener patrzy na pytającego, sala na mówiącego), kiwanie głową na akcentach, gesty w rytm sylab,
// sakkady i odwracanie wzroku przy unikach. Pytający dziennikarz (DNA z puli klubu) podnosi rękę i trzyma dyktafon,
// kamera tnie jak realizator: pytający zza ramienia trenera → zbliżenie trenera przy odpowiedzi → plan ogólny.
// Reakcja sali na odpowiedź (morale/kibice/zarząd): uśmiech i potakiwanie albo szmer — dziennikarze odwracają się do siebie.
import { opcjePostaciSztabu, ubiorSztabuKlubu } from "../ubiorSztabu3d";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import * as THREE from "three";
import { uproscMaterialy } from "./stadion3d";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Klub, Zawodnik } from "../../engine/types";
import { kity } from "../strojeDane";
import { barwyKlubu } from "../../data/barwy";
import { strojSztabu } from "../strojOsoby"; // strój sztabu bieżącego klubu (kurtka w barwach klubu)
import { HERBY } from "../../data/herby";
import { kluczHerbu } from "../Herb";
import { emocja, gestZgiety, grajPoze, stworzPostac, wyglad3D, type Postac } from "./zawodnik3d";
import { ladujModele, modeleGotowe, przyczep, WYS_BLATU, WYS_SIEDZISKA } from "./pilkarzModel";
import { lekkaGrafika } from "./Stadion3DWidok";
import { telefonTeraz } from "./realizm3d/profilLod";
import { budujScenografie, planScenografii } from "./zywePostacie/scenografiaKonferencji";
import { krokZycia, zycie, type ZyciePostaci } from "./zywePostacie/zycie3d";
import { czasNaKlatke, krokAutoJakosci, nowaAutoJakosc, poziomJakosci, zastosujJakosc } from "./zywePostacie/autoJakosc"; // 1.15: auto-jakość na słabszych telefonach
import { uruchomScene, type ScenaZywa } from "./renderer/scenaZywa"; // P9: fabryka WebGPU/WebGL + prerender (kadr sceny) + bateria
import { nalozFakture } from "./zasoby/tkaninyCywilne";
import { emocjaRozmowy, nastrojZReakcji, podepnijMowcow, temperament } from "./zywePostacie/rozmowaZywa"; // P9: jeden moduł konferencji i rozmów
import { KadrSceny, kluczKadruSceny } from "../leniwe/kadrTla";
import { uriLogo } from "../logoSponsora";

export function uriObrazka(src: unknown): string | undefined {
  if (!src) return undefined;
  if (typeof src === "string") return src;
  const o = src as { uri?: string; default?: string };
  return o.uri ?? (typeof o.default === "string" ? o.default : undefined);
}

/** Ścianka sponsorska: kafelki z herbem klubu i ZNAKAMI sponsorów klubu (P9: logotypy naszych marek z generatora logo —
 *  ui/logoSponsora; bez sponsorów — „Partner klubu” napisem), jak na prawdziwych konferencjach. Rysowana raz, gdy obrazy dojdą. */
export function scianka(klub: Klub, sponsorzy: string[], gotowe: () => void = () => {}): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!;
  const [k1, k2] = barwyKlubu(klub.nazwa);
  g.fillStyle = "#f4f5f7"; g.fillRect(0, 0, 1024, 512);
  const marki = sponsorzy.slice(0, 6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const uri = (klub.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(klub) ?? ""]));
  const obrazy = new Map<string, HTMLImageElement>();
  const rysuj = () => {
    let i = 0;
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      const x = k * 171 + (r % 2) * 85, y = r * 128 + 14;
      const herb = obrazy.get("#herb");
      if ((r + k) % 2 === 0 && herb) { g.drawImage(herb, x + 50, y + 8, 84, 84); continue; }
      const m = marki.length ? marki[i++ % marki.length] : null, logo = m ? obrazy.get(m) : undefined;
      if (logo) { const sk = Math.min(150 / logo.width, 70 / logo.height); const w = logo.width * sk, h = logo.height * sk; g.drawImage(logo, x + 92 - w / 2, y + 50 - h / 2, w, h); continue; }
      const t = m ?? (i++ % 2 ? klub.nazwa : "Partner klubu"); g.fillStyle = (r + k) % 3 === 0 ? k1 : "#22262c"; g.font = `bold ${t.length > 14 ? 20 : 26}px Arial`; g.textAlign = "center"; g.fillText(t.toUpperCase().slice(0, 18), x + 92, y + 58);
    }
    g.fillStyle = k1; g.fillRect(0, 500, 1024, 12); g.fillStyle = k2; g.fillRect(0, 494, 1024, 6);
    tex.needsUpdate = true; gotowe();
  };
  const zrodla: [string, string][] = [...(uri ? [["#herb", uri] as [string, string]] : []), ...marki.map((m) => { try { return [m, uriLogo(m)] as [string, string]; } catch { return null; } }).filter((x): x is [string, string] => !!x)];
  let zostalo = zrodla.length; const dalej = () => { if (--zostalo <= 0) rysuj(); };
  if (!zostalo) rysuj();
  for (const [k, src] of zrodla) { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { obrazy.set(k, im); dalej(); }; im.onerror = dalej; im.src = src; }
  return tex;
}

/** Dziennikarz z puli klubu (generatorRozmow/konferencja: dziennikarzeKlubu) — twarz i postura z DNA. */
export interface DziennikarzSceny { klucz?: string; imie?: string; nazwisko?: string; dna?: number; plec?: "M" | "K" }

const hasz = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export function Konferencja3D({ klub, marka, sponsorzy, typ, nastroj, nrPytania, nrOdpowiedzi, trenerDna, poziom, dziennikarze, pytajacy, reakcja, unik, zawodnik }: {
  klub: Klub; /** 1.6.4: producent strojów z umowy klubu (producentKlubu) — znak na odzieży sztabu */ marka?: string; sponsorzy: string[]; typ: "przed" | "po"; nastroj: number; nrPytania: number; nrOdpowiedzi: number; trenerDna?: number;
  /** szczebel (1 = Ekstraklasa … 9 = klasa C) — scenografia; brak = klub.poziom */ poziom?: number;
  /** pula dziennikarzy klubu (DNA) — siedzą na sali */ dziennikarze?: DziennikarzSceny[];
  /** klucz albo „Imię Nazwisko” zadającego bieżące pytanie */ pytajacy?: string;
  /** skutek ostatniej odpowiedzi (suma morale + kibice + zarząd): > 0 sala przychylna, < 0 szmer */ reakcja?: number; unik?: boolean;
  /** 1.15: przy stole zawodnik (kariera zawodnika i profil u menedżera — konferencja/wywiad po meczu) zamiast trenera; głos roli „zawodnik” */ zawodnik?: Zawodnik;
}) {
  const host = useRef<any>(null);
  const zdarzenia = useRef({ pytanie: nrPytania, odpowiedz: nrOdpowiedzi, pytajacy, reakcja: reakcja ?? 0, unik: !!unik });
  Object.assign(zdarzenia.current, { pytanie: nrPytania, odpowiedz: nrOdpowiedzi, pytajacy, reakcja: reakcja ?? 0, unik: !!unik });
  const plan = planScenografii(poziom ?? klub.poziom);
  const kluczeDz = (dziennikarze ?? []).map((d) => d.klucz ?? `${d.imie} ${d.nazwisko}`).join("|");
  // postacie z Blendera (trener, rzecznik, dziennikarze — cywile); gdy model się nie wczyta — postacie proceduralne
  // 0 — czekamy, 1 — po 5 s postacie zastępcze, 2 — modele gotowe (scena przebudowuje się z postaciami z DNA, jak na portrecie)
  const [model, setModel] = useState(modeleGotowe() ? 2 : 0);
  // utrata kontekstu WebGL (iOS pod presją pamięci, strażnik kontekstów): scena przebudowuje się po odzyskaniu, zamiast czarnego płótna
  const [odbudowa, setOdbudowa] = useState(0);
  // P9: urządzenie bez WebGL — statyczny kadr sceny (prerender z poprzedniego wejścia) zamiast pustej ramki
  const [brak3D, setBrak3D] = useState(false);
  const klKadru = kluczKadruSceny("konferencja", klub.id);
  useEffect(() => { if (model === 2) return; let ok = true; const t = setTimeout(() => ok && setModel((m) => Math.max(m, 1)), 5000); ladujModele().then((g) => { if (ok) setModel(g ? 2 : 1); }, () => { if (ok) setModel(1); }); return () => { ok = false; clearTimeout(t); }; }, []);
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!model || !el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    // telefon (iPhone / Android) bez lekkiej grafiki: bez post-processingu (bufor HalfFloat z MSAA + 5 poziomów bloom = kilkanaście
    // dodatkowych buforów GPU), piksele 1,5× i mniejsza mapa cieni — konferencja otwiera się zwykle tuż po meczu 3D, gdy pamięci jest najmniej
    const telefon = telefonTeraz();
    // P9: renderer ze wspólnej fabryki (WebGPU/WebGL); post-processing (EffectComposer, bloom) tylko na WebGL — wtedy bez próby WebGPU
    const zComposerem = !(lekka || telefon);
    let anul = false, sprzataj: (() => void) | null = null; const ramka: HTMLElement = el;
    uruchomScene(el, { nazwa: "konferencja", kadr: klKadru, antialias: !lekka, tylkoWebGL: zComposerem || lekka })
      .then((sz) => { if (anul) { sz.zwolnij(); return; } sprzataj = buduj(sz); }, () => { if (!anul) setBrak3D(true); });
    return () => { anul = true; sprzataj?.(); };
    function buduj(sz: ScenaZywa): () => void {
    const el = ramka, renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 200;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : telefon ? 1.5 : 2)); renderer.setSize(W(), H());
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = plan.swiatlo === "jarzeniowka" ? 1.0 : 0.9;
    const scena = new THREE.Scene(); scena.background = new THREE.Color(plan.rodzaj === "salaPrasowa" ? 0x15171c : plan.rodzaj === "barak" ? 0x2a2218 : 0x23262b);
    const [k1, k2] = barwyKlubu(klub.nazwa);
    // światło: studio (ciepły klucz + wypełnienie + kontra), w szatni i baraku zimna jarzeniówka i mniej kontrastu
    const studio = plan.swiatlo === "studio";
    scena.add(new THREE.HemisphereLight(plan.swiatlo === "jarzeniowka" ? 0xeef6ff : 0xffffff, 0x333333, studio ? 0.55 : 0.75));
    const key = new THREE.SpotLight(plan.swiatlo === "jarzeniowka" ? 0xf0f6ff : 0xfff1dd, studio ? 18 : 9, 30, 0.6, 0.5, 1.2); key.position.set(2, 7, 6); key.target.position.set(0, 1, 0); key.castShadow = true;
    // cień bez „ząbków” na ciemnym garniturze (samocień skinned mesh = trądzik cieni): większa mapa, bias i normalBias, ciasny zakres
    key.shadow.mapSize.set(telefon ? 512 : 1024, telefon ? 512 : 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.035; key.shadow.camera.near = 3; key.shadow.camera.far = 16; scena.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xcfe0ff, 0.35); fill.position.set(-5, 4, 4); scena.add(fill);
    // kontra zza ścianki sponsorów: obrys sylwetek przy stole (oświetlenie trójpunktowe konferencji prasowej)
    if (studio) { const kontra = new THREE.DirectionalLight(0xe8f0ff, 0.55); kontra.position.set(-2, 3.6, -3.5); kontra.target.position.set(0, 1.2, 0); scena.add(kontra, kontra.target); }
    // scenografia wg szczebla (herb doczytywany — tekstura uzupełnia się sama)
    const uriH = (klub.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(klub) ?? ""]));
    const herbTex = uriH ? new THREE.TextureLoader().load(uriH, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; }) : null;
    const sceno = budujScenografie(scena, plan, { nazwa: klub.nazwa, sponsorzy, k1, k2, herb: herbTex, tekstScianki: plan.tlo === "scianka" ? scianka(klub, sponsorzy, () => {}) : null });
    const PODL = sceno.podloga;
    // trener na konferencji w ubiorze z ławki (garnitur/płaszcz/kurtka sztabu — generator ubioru, ui/ubiorSztabu3d.ts)
    const odz = { marka, herb: uriH, nazwa: klub.nazwa }; // 1.6.4: jak w Mecz3D — znak producenta, herb, nazwa klubu (garnitur/płaszcz bez oznaczeń)
    const ubT = (() => { try { return opcjePostaciSztabu(ubiorSztabuKlubu(null, klub, "trener", "trener-moj"), odz); } catch { return null; } })();
    const strT = strojSztabu({ kluby: { [klub.id]: klub }, sezon: 0 }, klub.id, "trener-moj", "trener").kit;
    const kitZ = zawodnik ? (zawodnik.poz === "BR" ? kity(klub).bramkarz[0] : kity(klub).pole[0]) : null;
    const trener = zawodnik && kitZ
      ? stworzPostac({ ...wyglad3D(zawodnik), twarz: true, koszulka: kitZ.baza, dodatek: kitZ.dodatek, wzor: kitZ.wzor === "pasy" ? "jednolity" : kitZ.wzor, spodenki: kitZ.dodatek, getry: kitZ.baza, nr: 0, seed: [...zawodnik.id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true })
      : stworzPostac({ dna: trenerDna, rola: "trener", osoba: "trener-moj", koszulka: strT.baza, dodatek: strT.dodatek, spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 21, wzor: "jednolity", ...(ubT ? { koszulka: ubT.koszulka, dodatek: ubT.dodatek, spodenki: ubT.spodenki, getry: ubT.getry, buty: ubT.buty, dlugiRekaw: ubT.dlugiRekaw, odziez: ubT.odziez } : {}), model: true, cywil: true });
    // obok trenera: rzecznik prasowy (koszula w barwach), kierownik drużyny (kurtka klubowa) albo prezes (szary garnitur)
    const ubK = plan.prowadzacy === "kierownik" ? (() => { try { return opcjePostaciSztabu(ubiorSztabuKlubu(null, klub, "kierownik", "kierownik-moj"), odz); } catch { return null; } })() : null;
    const rzecznik = stworzPostac({ rola: plan.prowadzacy === "prezes" ? "prezes" : plan.prowadzacy === "kierownik" ? "sztab" : "dziennikarz", osoba: `${plan.prowadzacy}:${klub.id}`, koszulka: plan.prowadzacy === "prezes" ? "#5b6068" : k1, dodatek: plan.prowadzacy === "prezes" ? "#e9ecef" : k1, spodenki: "#222", getry: "#222", nr: 0, seed: 34, wzor: "jednolity", ...(ubK ? { koszulka: ubK.koszulka, dodatek: ubK.dodatek, spodenki: ubK.spodenki, getry: ubK.getry, buty: ubK.buty, dlugiRekaw: ubK.dlugiRekaw, odziez: ubK.odziez } : {}), model: true, cywil: true });
    const mdl = !!trener.rig && !!rzecznik.rig;
    // prawdziwy wzrost (sylwetka3d): krzesło dopasowane do osoby — przedramiona na blacie, nogi schowane za obrusem
    const dyStol = (q: Postac) => (q.rig ? (1 - q.g.scale.y) * WYS_BLATU : 0);
    const dS = mdl ? 0.3 + WYS_BLATU - 1.195 : 0; // model: stół na wysokość siedzącego (blat 0,76 m nad podestem)
    // podest (sala prasowa) i stół: z obrusem w barwach klubu albo zwykły (drewniany / składany)
    if (plan.podest) { const podest = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d2026 })); podest.position.set(0, 0.15, -1.6); podest.receiveShadow = true; scena.add(podest); }
    const kolStolu = plan.obrus ? k1 : plan.rodzaj === "barak" ? "#d9d4c7" : "#7a5a3a";
    const stol = new THREE.Mesh(new THREE.BoxGeometry(plan.obrus ? 4.2 : 2.6, 0.85, 0.9), new THREE.MeshStandardMaterial({ color: kolStolu, roughness: 0.8 })); stol.position.set(0, 0.72 + dS / 2, -1.0); stol.scale.y = (0.85 + dS) / 0.85; stol.castShadow = true; stol.receiveShadow = true;
    if (!plan.obrus) { stol.scale.y = 0.06 / 0.85; stol.position.y = 1.17 + dS - 0.03; for (const [x, z] of [[-1.2, -1.38], [1.2, -1.38], [-1.2, -0.62], [1.2, -0.62]]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86 + dS, 0.05), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.5 })); n.position.set(x, 0.3 + (0.86 + dS) / 2, z); scena.add(n); } }
    if (!lekka) nalozFakture(stol.material as THREE.Material, plan.obrus ? "welna" : "drewno", plan.obrus ? 10 : 1); // P9 r2: obrus (splot) albo słoje blatu
    scena.add(stol);
    if (plan.obrus) { const blat = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.05, 1.0), new THREE.MeshStandardMaterial({ color: 0xf2f2f2 })); blat.position.set(0, 1.17 + dS, -1.0); scena.add(blat); }
    // mikrofony + butelki (sala), dyktafony i telefony położone na stole (niższe ligi)
    const sala = plan.rodzaj === "salaPrasowa" || plan.rodzaj === "salaKlubowa";
    for (const x of [-0.75, 0.75]) {
      if (sala) {
        const stat = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.6 })); stat.position.set(x, 1.36 + dS, -0.75); stat.rotation.x = -0.4; scena.add(stat);
        const mik = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: 0x111111 })); mik.position.set(x, 1.5 + dS, -0.68); scena.add(mik);
      }
      const but = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), new THREE.MeshStandardMaterial({ color: plan.rodzaj === "barak" ? 0xd9a35a : 0x9fd3ff, transparent: true, opacity: 0.55, roughness: 0.1 })); but.position.set(x + 0.3, 1.32 + dS, -0.85); scena.add(but);
    }
    // mikrofony telewizji (kostki stacji) — tyle, ile mediów na sali
    const ileKostek = plan.rodzaj === "salaPrasowa" ? 5 : plan.rodzaj === "salaKlubowa" ? 2 : 0;
    for (let i = 0; i < ileKostek; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: [0xc8102e, 0x1e3d8f, 0xf2c230, 0x0d8a4a, 0x222222][i] })); m.position.set(-0.35 + i * 0.14, 1.27 + dS, -0.62); scena.add(m); }
    if (!sala) for (let i = 0; i < Math.min(3, plan.sluchacze); i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.015, 0.14), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1b1b1b : 0x9aa0a6, metalness: 0.4 })); d.position.set(-0.3 + i * 0.22, 1.205 + dS, -0.62); d.rotation.y = (i - 1) * 0.3; scena.add(d); }
    // trener (garnitur) i prowadzący — siedzą za stołem
    const siedz = (p: Postac) => { p.uda.forEach((u) => (u.rotation.x = -1.45)); p.lydki.forEach((l) => (l.rotation.x = 1.45)); p.g.position.y = -0.38; };
    // model: siedzą na krzesłach (y ustawiane co klatkę), przedramiona na blacie
    const mKrz = new THREE.MeshStandardMaterial({ color: plan.krzesla === "plastikowe" ? 0xeeeeee : 0x1a1a1a });
    const krzesloPodest = (x: number, q?: Postac) => { const dy = q ? dyStol(q) + WYS_SIEDZISKA * (q.g.scale.y - 1) : 0; const k = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), mKrz); k.position.set(x, 0.3 + dy + WYS_SIEDZISKA - 0.03, -1.78); scena.add(k); const o = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.06), mKrz); o.position.set(x, 0.3 + dy + WYS_SIEDZISKA + 0.3, -2.03); scena.add(o); };
    const krawat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: k1 }));
    if (mdl) {
      for (const [q, x] of [[trener, -0.75], [rzecznik, 0.75]] as const) { q.g.position.set(x, 0.3 + dyStol(q), -1.7); q.poza = "przyStole"; q.pozaT = 1; scena.add(q.g); krzesloPodest(x, q); }
      if (!zawodnik && ubT?.koszulka && plan.rodzaj !== "barak" && plan.rodzaj !== "szatnia") { krawat.scale.set(0.9, 0.85, 1); krawat.position.set(0, 1.36, 0.155); krawat.rotation.x = -0.12; przyczep(trener.g, trener.rig, "spine_03", krawat); }
    } else {
      trener.g.position.set(-0.75, 0.3, -1.65); scena.add(trener.g); siedz(trener);
      if (!zawodnik) { krawat.position.set(0, 0.45, 0.16); trener.tulow.add(krawat); }
      rzecznik.g.position.set(0.75, 0.3, -1.65); scena.add(rzecznik.g); siedz(rzecznik);
    }
    // sala: dziennikarze z puli klubu (DNA), dalej fotoreporterzy i kamerzyści — tyle, ilu przychodzi na tym szczeblu
    const ubrania = ["#3b4a63", "#5a4636", "#2f2f2f", "#6b7a8a", "#7a2a2a", "#44553a", "#8a7a5a"];
    const ilu = Math.max(1, lekka ? Math.min(8, plan.sluchaczeTelefon) : telefon ? plan.sluchaczeTelefon : plan.sluchacze);
    const pula = (dziennikarze ?? []).slice(0, ilu);
    const dzienn: { p: Postac; aparat: THREE.Mesh; z: ZyciePostaci; klucz: string; notuje: boolean }[] = [];
    const mKrzD = new THREE.MeshStandardMaterial({ color: plan.krzesla === "plastikowe" ? 0xf0f0f0 : plan.krzesla === "lawki" ? 0x8a6a48 : 0x8c1d1d });
    const naRzad = plan.rodzaj === "barak" ? 2 : plan.rodzaj === "szatnia" ? 3 : 5, odst = naRzad <= 3 ? 1.5 : 1.3;
    for (let i = 0; i < ilu; i++) {
      const rz = Math.floor(i / naRzad), kol = i % naRzad, dz = pula[i];
      const klucz = dz ? dz.klucz ?? `${dz.imie} ${dz.nazwisko}` : `sala:${klub.id}:${i}`;
      const p = stworzPostac({ rola: "dziennikarz", dna: dz?.dna, osoba: klucz, koszulka: ubrania[(hasz(klucz) + i) % ubrania.length], dodatek: ubrania[(i + 3) % ubrania.length], spodenki: "#25282e", getry: "#25282e", nr: 0, seed: 50 + i * 13, wzor: "jednolity", model: mdl, cywil: true });
      p.g.position.set(-((naRzad - 1) * odst) / 2 + kol * odst + (rz % 2) * 0.4, PODL, 1.6 + rz * 1.3); p.g.rotation.y = Math.PI + (kol - (naRzad - 1) / 2) * 0.08; if (p.rig) { p.poza = "sluchaSiedzi"; p.pozaT = 1; } else siedz(p); scena.add(p.g);
      if (plan.krzesla !== "lawki" || kol === 0) { const krzeslo = new THREE.Mesh(new THREE.BoxGeometry(plan.krzesla === "lawki" ? naRzad * odst : 0.5, 0.06, 0.5), mKrzD); krzeslo.position.set(plan.krzesla === "lawki" ? 0 : p.g.position.x, PODL + (p.rig ? WYS_SIEDZISKA * p.g.scale.y - 0.03 : 0.48), p.g.position.z + 0.05); scena.add(krzeslo); }
      // aparat (fotoreporter, sala) albo dyktafon/telefon (niższe ligi) w prawej dłoni
      const fot = sala && i % 3 === 1;
      const aparat = new THREE.Mesh(fot ? new THREE.BoxGeometry(0.16, 0.11, 0.1) : new THREE.BoxGeometry(0.07, 0.14, 0.012), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0 }));
      if (p.rig) { aparat.position.set(-0.53, 1.1, 0.31); przyczep(p.g, p.rig, "hand_r", aparat); } // w prawej dłoni na kolanach
      else { aparat.position.set(0, 0.78, -0.25); p.tulow.add(aparat); }
      dzienn.push({ p, aparat, z: zycie(p, 0.8 + (hasz(klucz) % 40) / 100), klucz, notuje: i % 3 === 2 });
    }
    const cam = new THREE.PerspectiveCamera(38, W() / H(), 0.1, 100);
    // komputer: MSAA w buforze post-processingu (sam composer nie wygładza krawędzi — postrzępione sylwetki) + bloom w sali prasowej;
    // telefon i lekka grafika: rysowanie wprost (antialias płótna), bez buforów post-processingu
    const composer = !zComposerem ? null : new EffectComposer(renderer, new THREE.WebGLRenderTarget(W(), H(), { type: THREE.HalfFloatType, samples: 4 }));
    if (composer) {
      composer.addPass(new RenderPass(scena, cam));
      if (studio) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W(), H()), 0.5, 0.4, 0.92));
      composer.addPass(new OutputPass());
    }
    if (lekka) { renderer.shadowMap.enabled = false; uproscMaterialy(scena, { twarze: true }); } // P16: twarze z mimiką także w trybie lekkim
    // flesze: dwa wspólne światła punktowe przestawiane do błyskającego aparatu (zamiast światła na każdego dziennikarza)
    const lampy = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 6); scena.add(l); return l; }); let nrLampy = 0;
    // życie postaci: trener (temperament z DNA — siła gestów), prowadzący, sala
    const zT = zycie(trener, temperament(trenerDna)), zR = zycie(rzecznik, 0.8);
    // pytający: wg klucza z generatora (pula klubu), inaczej z hasza — stały dla tego samego dziennikarza
    const ktoPyta = (): number => { const k = zdarzenia.current.pytajacy; if (!k) return 0; const i = dzienn.findIndex((d) => d.klucz === k || k.includes(d.klucz)); return i >= 0 ? i : hasz(k) % dzienn.length; };
    let iPyt = ktoPyta();
    // sygnał mowy z głosu gry: dziennikarz → pytający, trener → trener
    const wypisz = podepnijMowcow((e) => (e.rola === (zawodnik ? "zawodnik" : "trener") ? zT : e.rola === "dziennikarz" ? dzienn[iPyt]?.z : null), () => [zT, dzienn[iPyt]?.z]);
    let ostP = -1, ostO = zdarzenia.current.odpowiedz, t = 0, gest = 0, flesze = 0, ujecie = 0, ostT = performance.now(), raf = 0, reakT = 0, reakZnak = 0, unikT = 0, reka = 0, odpT = 0;
    const smutek = typeof nastroj === "number" && nastroj < 0;
    let ostR = 0;
    const aj = nowaAutoJakosc({ telefon, lekka }, performance.now());
    const _cel = new THREE.Vector3(), _celT = new THREE.Vector3(), _celP = new THREE.Vector3(), _pc = new THREE.Vector3(), _lc = new THREE.Vector3();
    const glowa = (p: Postac, v: THREE.Vector3, dy = 1.2) => v.set(p.g.position.x, p.g.position.y + dy * (p.rig ? p.g.scale.y : 1), p.g.position.z);
    let stracony = false;
    const petla = () => {
      if (stracony) return;
      raf = requestAnimationFrame(petla);
      const teraz = performance.now();
      if (!sz.czyRysowac(teraz)) { ostT = teraz; return; } // P9: pauza poza ekranem / w tle, limit klatek przy oszczędzaniu baterii
      if (!czasNaKlatke(aj, teraz - ostR)) return;
      // 1.15: pomiar klatek → poziom jakości (rozdzielczość, limit klatek, cienie, sala) — słabszy telefon nie klatkuje
      const nowyP = krokAutoJakosci(aj, teraz - ostR, teraz); ostR = teraz;
      if (nowyP != null) { zastosujJakosc(poziomJakosci(aj), renderer, window.devicePixelRatio || 1, dzienn.map((d) => d.p.g)); const pyt = dzienn[iPyt]; if (pyt) pyt.p.g.visible = true; }
      const n = performance.now(), dt = Math.min(0.05, (n - ostT) / 1000); ostT = n; t += dt;
      const z = zdarzenia.current;
      if (z.pytanie !== ostP) { ostP = z.pytanie; iPyt = ktoPyta(); flesze = (smutek ? 2.2 : 1.4) * plan.flesze; ujecie = (ujecie + 1) % 3; reka = 1.3; unikT = 0; }
      if (z.odpowiedz !== ostO) { ostO = z.odpowiedz; odpT = 0.35; reakT = 5; reakZnak = z.reakcja; unikT = z.unik ? 3.5 : 0; }
      // odpowiedź bez sygnału mowy (np. „Odmów”) — gesty jak dawniej
      if (odpT > 0) { odpT -= dt; if (odpT <= 0 && !zT.mowca.mowi) gest = 2.5; }
      flesze = Math.max(0, flesze - dt); reakT = Math.max(0, reakT - dt); unikT = Math.max(0, unikT - dt); reka = Math.max(0, reka - dt);
      const pyt = dzienn[iPyt];
      const mowiT = zT.mowca.mowi, mowiD = !!pyt?.z.mowca.mowi;
      // flesze aparatów: przy pytaniu i przy odpowiedzi (fotoreporterzy łapią minę trenera)
      for (const l of lampy) l.intensity *= 0.6;
      glowa(trener, _celT, 1.25); if (pyt) glowa(pyt.p, _celP, 1.15);
      dzienn.forEach((d, i) => {
        const blysk = (flesze > 0 || (mowiT && plan.flesze > 0.5)) && Math.random() < 0.05 * plan.flesze * (flesze > 0 ? 1.6 : 0.5) ? 1 : 0;
        if (blysk) { const l = lampy[nrLampy++ % lampy.length]; l.position.copy(d.p.g.position).add(_pLampy); l.intensity = 4; }
        const ma = d.aparat.material as THREE.MeshStandardMaterial; ma.emissiveIntensity = blysk ? 3 : ma.emissiveIntensity * 0.6;
        // spojrzenie: na mówiącego (trener / pytający kolega), notujący — w notes; po kontrowersyjnej odpowiedzi szmer: do sąsiada
        if (i === iPyt) d.z.cel = _celT;
        else if (reakT > 0 && reakZnak < 0 && i % 2 === 0 && dzienn[i + 1]) d.z.cel = glowa(dzienn[i + 1].p, _cel.clone(), 1.15);
        else if (d.notuje && mowiT && Math.sin(t * 0.7 + i) > -0.2) d.z.cel = _cel.set(d.p.g.position.x, d.p.g.position.y + 0.55, d.p.g.position.z - 0.45).clone();
        else d.z.cel = mowiD && pyt ? _celP : _celT;
        d.z.unik = 0;
        if (d.p.rig) {
          grajPoze(d.p, "sluchaSiedzi", dt, d.p.faza / 7);
          emocja(d.p, reakT > 0 && reakZnak !== 0 ? emocjaRozmowy({ emo: nastrojZReakcji(reakZnak), sluchacz: true }) : "skupienie", 0.8);
          if (i === iPyt) { // pytający: podnosi rękę, potem trzyma dyktafon/telefon w stronę stołu
            if (reka > 0.4) gestZgiety(d.p, 0, [-0.15, 1, 0.25], [0, 1, 0.1], Math.min(1, reka * 2));
            else if (mowiD || reka > 0) gestZgiety(d.p, 0, [-0.1, -0.2, 1], [0, 0.35, 1], 0.8);
          }
        } else { d.p.ramiona[0].rotation.x = i === iPyt && reka > 0.4 ? -2.8 : -1.3 + Math.sin(t * 0.7 + d.p.faza) * 0.05; d.p.ramiona[1].rotation.x = -1.3; }
        krokZycia(d.z, dt, t, n);
      });
      // trener: kontakt wzrokowy z pytającym (przy pytaniu i odpowiedzi), czasem rzut oka na salę; unik — wzrok w bok i w dół
      gest = Math.max(0, gest - dt);
      zT.cel = pyt && (mowiD || mowiT || reka > 0 || Math.sin(t * 0.21) > -0.6) ? _celP : dzienn[(iPyt + 2) % dzienn.length] ? glowa(dzienn[(iPyt + 2) % dzienn.length].p, _cel.clone(), 1.15) : null;
      zT.unik = unikT > 0 ? Math.min(1, unikT) * 0.8 : 0;
      zR.cel = mowiT ? _celT : pyt ? _celP : null; zR.unik = 0;
      const gestyT = mowiT || gest > 0;
      if (mdl) { // model: przy stole; odpowiedź — gesty prawą ręką w rytm sylab (siła z temperamentu)
        grajPoze(trener, gestyT ? "mowiPrzyStole" : "przyStole", dt); trener.g.position.y = 0.3 + dyStol(trener);
        if (mowiT) gestZgiety(trener, 0, [-0.2, -0.45, 0.9], [0.2 + Math.sin(t * 2.1) * 0.2, 0.2 + zT.mowca.glosnosc * 0.35 * zT.sila, 1], 0.55);
        // mimika (twarzModelu.ustawEmocje): po porażce smutek, przy odpowiedzi skupienie, po odpowiedzi — reakcja na skutek
        emocja(trener, emocjaRozmowy({ unik: unikT > 0, emo: reakT > 0 && reakT < 4.2 ? nastrojZReakcji(reakZnak) : 0, porazka: smutek, mowi: gestyT }), 0.6);
        grajPoze(rzecznik, "przyStole", dt, 0.5); rzecznik.g.position.y = 0.3 + dyStol(rzecznik);
        emocja(rzecznik, emocjaRozmowy({ emo: reakT > 0 ? nastrojZReakcji(reakZnak) : 0, sluchacz: true }), 0.8);
      } else {
        const [r1, r2] = trener.ramiona;
        r1.rotation.x = -0.9 - (gestyT ? Math.abs(Math.sin(t * 4)) * 0.6 : 0); r2.rotation.x = -0.9 - (gestyT ? Math.abs(Math.sin(t * 3 + 1)) * 0.4 : 0);
        r1.rotation.z = -0.2 - (gestyT ? Math.sin(t * 2) * 0.25 : 0);
        trener.tulow.rotation.x = (smutek ? 0.18 : 0.02) + Math.sin(t * 1.3) * 0.012;
      }
      krokZycia(zT, dt, t, n); krokZycia(zR, dt, t, n);
      if (!trener.rig && trener.twarz) { /* postać proceduralna: minka w zawodnik3d obsługuje mówienie */ }
      sceno.krok(dt, t);
      // kamera jak realizator: pytający zza ramienia trenera → zbliżenie trenera przy odpowiedzi → plan ogólny / boczny
      const najazd = Math.min(1, (t % 12) / 12) * 0.6, maly = plan.rodzaj === "barak" || plan.rodzaj === "szatnia";
      if (mowiD && pyt) { _lc.copy(_celP); _pc.set(trener.g.position.x - 0.35, trener.g.position.y + 1.45, trener.g.position.z - 0.55); }
      else if (gestyT) { if (mdl) { _pc.set(-0.05, 1.64, 0.95 - najazd * 0.4); _lc.set(-0.8, 1.52, -1.6); } else { _pc.set(-0.35, 1.9, 1.0 - najazd * 0.4); _lc.set(-0.75, 1.75, -1.6); } }
      else if (ujecie === 2) { _pc.set(maly ? 2.6 : 3.3, 2.3, 0.7); _lc.set(-0.5, 1.6, -1.5); }
      else { _pc.set(0, maly ? 2.4 : 3.1, (maly ? 5.0 : 7.0) - najazd); _lc.set(0, 1.5, -1.6); }
      const ciecie = cam.position.distanceTo(_pc) > 2.5 && (mowiD || gestyT);
      if (ciecie) cam.position.copy(_pc); else cam.position.lerp(_pc, 1 - Math.exp(-dt * 2));
      cam.lookAt(_lc);
      if (composer) { composer.render(dt); sz.poKlatce(); } else sz.klatka(scena, cam);
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { if (stracony) return; renderer.setSize(W(), H()); composer?.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); const tR = setTimeout(resize, 60);
    const cv = renderer.domElement;
    const utrata = (e: Event) => { e.preventDefault(); stracony = true; cancelAnimationFrame(raf); };
    const odzysk = () => setOdbudowa((n) => n + 1);
    cv.addEventListener("webglcontextlost", utrata); cv.addEventListener("webglcontextrestored", odzysk);
    return () => {
      stracony = true; cancelAnimationFrame(raf); clearTimeout(tR); wypisz(); window.removeEventListener("resize", resize);
      cv.removeEventListener("webglcontextlost", utrata); cv.removeEventListener("webglcontextrestored", odzysk);
      sz.zwolnij(scena, composer ?? undefined);
    };
    }
  }, [klub.id, marka, typ, model, plan.rodzaj, kluczeDz, odbudowa]);
  if (brak3D) return <KadrSceny klucz={klKadru} proporcja={16 / 9} statyczny />;
  return <View ref={host} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: "#15171c", borderRadius: 12, overflow: "hidden" }} />;
}
const _pLampy = new THREE.Vector3(0, 1.3, -0.4);
