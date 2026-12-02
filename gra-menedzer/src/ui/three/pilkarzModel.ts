// Piłkarz 3D z Blendera (MakeHuman/MPFB, CC0): szkielet + animacje (trucht, sprint, stoi, strzał, podanie, główka, wślizg,
// cieszynka, parada, leżenie, wyrzut z autu). Jedna siatka współdzielona przez wszystkich — każdy zawodnik dostaje własne
// materiały (barwy stroju, wzór pasy/rękawy, karnacja, włosy) i numer z nazwiskiem na plecach.
// Działa na telefonach: ~12 tys. trójkątów na postać, jedna tekstura 1024 px, cienie tylko w pełnej grafice.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { PILKARZ_GLB } from "./modelPilkarza";
import { CYWIL_GLB } from "./zasoby/cywil";

let gltf: GLTF | null = null;
let gltfCywil: GLTF | null = null;
let ladowanie: Promise<boolean> | null = null;

export const modelGotowy = () => !!gltf;
/** Zapętlone klipy scen (szatnia, rozmowa, konferencja, prezentacja). */
const KLIPY_SCEN = ["mowi", "sluchaSiedzi", "siedziSmutny", "siedziRadosc", "rekeSkrzyz", "przyStole", "mowiPrzyStole", "podpis", "trzymaSzal", "siedziRekeSkrzyz"];
/** Wysokość siedziska (pod pośladkami) w klipach siedzących i blatu w „przyStole” — dla postaci o skali 1 (mnożyć przez g.scale.y). */
export const WYS_SIEDZISKA = 0.43, WYS_BLATU = 0.76;
/** Oba modele (piłkarz + cywil) gotowe — sceny z trenerem, prezesem, dziennikarzami. */
export const modeleGotowe = () => !!gltf && !!gltfCywil;
/** Wczytuje piłkarza i cywila (cywil dochodzi chwilę po piłkarzu). */
export function ladujModele(): Promise<boolean> {
  return ladujModelPilkarza().then((ok) => ok && new Promise<boolean>((r) => {
    const t0 = Date.now(); const czekaj = () => { if (gltfCywil) r(true); else if (Date.now() - t0 > 4000) r(false); else setTimeout(czekaj, 40); }; czekaj();
  }));
}
/** Kość rigu po nazwie (hand_r, head, spine_03…). */
export function koscRig(r: Rig | undefined, nazwa: string): THREE.Object3D | undefined { return r?.korzen.getObjectByName(nazwa) ?? undefined; }
/** Przyczepia rekwizyt do kości. `ob.position` podane w układzie postaci (g) w pozie spoczynkowej modelu (A-poza, przodem do +Z) —
 *  wołać zaraz po stworzeniu postaci, zanim mikser ją wyrenderuje. */
export function przyczep(g: THREE.Object3D, r: Rig | undefined, nazwa: string, ob: THREE.Object3D): boolean {
  const k = koscRig(r, nazwa); if (!k) return false;
  g.add(ob); g.updateMatrixWorld(true); k.attach(ob); return true;
}

/** Wczytuje model raz na całą grę (base64 w paczce — działa offline i w aplikacji PWA). */
export function ladujModelPilkarza(): Promise<boolean> {
  if (gltf) return Promise.resolve(true);
  if (ladowanie) return ladowanie;
  ladowanie = new Promise<boolean>((ok) => {
    try {
      const bin = atob(PILKARZ_GLB); const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new GLTFLoader().parse(buf.buffer, "", (g) => {
        gltf = g; ok(true);
        try { const b2 = atob(CYWIL_GLB); const u2 = new Uint8Array(b2.length); for (let i = 0; i < b2.length; i++) u2[i] = b2.charCodeAt(i); new GLTFLoader().parse(u2.buffer, "", (c) => { gltfCywil = c; }, () => undefined); } catch { /* bez cywila — postacie w strojach */ }
      }, () => ok(false));
    } catch { ok(false); }
  });
  return ladowanie;
}

if (typeof window !== "undefined") setTimeout(() => { void ladujModelPilkarza(); }, 2500); // wczytanie w tle po starcie gry

export interface Rig {
  korzen: THREE.Object3D; mixer: THREE.AnimationMixer; akcje: Record<string, THREE.AnimationAction>;
  jednorazowa?: string; lustro: boolean;
  /** Adapter gestów: obroty „starych” stawów postaci (tułów, ramiona, uda, łydki) nakładane na kości modelu po animacji. */
  gest?: { g: THREE.Object3D; tulow: THREE.Object3D; ramiona: [THREE.Object3D, THREE.Object3D]; uda: [THREE.Object3D, THREE.Object3D]; lydki: [THREE.Object3D, THREE.Object3D] };
  kosci: Record<string, THREE.Bone | undefined>; ost: number;
  tempo: number; // własny rytm kroku postaci (0,9–1,12)
  postawa: [THREE.Object3D, THREE.Quaternion][]; // własna maniera: pochylenie, głowa, ręce, stopy (lokalne korekty kości)
  postawaOst?: THREE.Quaternion[]; // korekty nałożone w ostatniej klatce (do zdjęcia przed kolejną)
}

const _qCof = new THREE.Quaternion(), _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qg = new THREE.Quaternion(), _e = new THREE.Euler();
const zero = (o: THREE.Object3D) => !o.rotation.x && !o.rotation.y && !o.rotation.z;
/** Obrót R (w przestrzeni postaci) wokół stawu kości: q_lok' = qp⁻¹·R·qp·q_lok (qp — obrót rodzica względem postaci). */
function obrocKosc(k: THREE.Bone | undefined, R: THREE.Quaternion) {
  if (!k || !k.parent) return;
  k.parent.getWorldQuaternion(_qp); _qp.premultiply(_qg.clone().invert());
  const inv = _qp.clone().invert();
  k.quaternion.premultiply(inv.multiply(R).multiply(_qp)); k.updateMatrixWorld(true);
}
/** Jedna klatka postaci: animacja (mixer) + gesty sceny. Wołane przy rysowaniu, więc działa też tam, gdzie scena nie woła animuj(). */
export function klatkaRig(r: Rig) {
  const t = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, t - (r.ost || t))); r.ost = t;
  // zdejmij korektę postawy z poprzedniej klatki: mikser nadpisuje kość tylko wtedy, gdy wartość z klipu się zmieniła —
  // przy stałych kanałach (pozy statyczne, stopy, głowa) korekty kumulowały się klatka po klatce i wykręcały ciało
  if (r.postawaOst) r.postawa.forEach(([k], i) => k.quaternion.multiply(_qCof.copy(r.postawaOst![i]).invert()));
  r.mixer.update(dt);
  for (const [k, q] of r.postawa) k.quaternion.multiply(q); // indywidualna postawa na animacji
  r.postawaOst = r.postawa.map(([, q], i) => (r.postawaOst?.[i] ?? new THREE.Quaternion()).copy(q));
  const gs = r.gest; if (!gs) return;
  if (zero(gs.tulow) && gs.ramiona.every(zero) && gs.uda.every(zero) && gs.lydki.every(zero)) return;
  r.korzen.updateMatrixWorld(true); gs.g.getWorldQuaternion(_qg);
  const Q = (o: THREE.Object3D) => new THREE.Quaternion().setFromEuler(_e.set(o.rotation.x, o.rotation.y, o.rotation.z));
  const sprz = (A: THREE.Quaternion, B: THREE.Quaternion) => A.clone().multiply(B).multiply(A.clone().invert()); // B w układzie obróconym przez A
  const Rt = Q(gs.tulow);
  if (!zero(gs.tulow)) obrocKosc(r.kosci.spine_01, Rt);
  if (!zero(gs.ramiona[0])) obrocKosc(r.kosci.upperarm_r, sprz(Rt, Q(gs.ramiona[0])));
  if (!zero(gs.ramiona[1])) obrocKosc(r.kosci.upperarm_l, sprz(Rt, Q(gs.ramiona[1])));
  for (const [i, s] of [[0, "r"], [1, "l"]] as const) {
    const Ru = Q(gs.uda[i]);
    if (!zero(gs.uda[i])) obrocKosc(r.kosci["thigh_" + s], Ru);
    if (!zero(gs.lydki[i])) obrocKosc(r.kosci["calf_" + s], sprz(Ru, Q(gs.lydki[i])));
  }
}

const BAZA_SKORY = new THREE.Color("#e6c2a6");
function odcienSkory(hex?: string) {
  const c = new THREE.Color(hex ?? "#e6c2a6");
  return new THREE.Color(Math.min(1.25, c.r / BAZA_SKORY.r), Math.min(1.25, c.g / BAZA_SKORY.g), Math.min(1.25, c.b / BAZA_SKORY.b));
}

/** Materiał stroju z wzorem liczonym w przestrzeni modelu (pasy pionowe / inne rękawy) — bez dodatkowych tekstur. */
function materialStroju(baza: string, dodatek: string, wzor: "pasy" | "rekaw" | "jednolity" | undefined, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: baza }) as THREE.MeshStandardMaterial;
  if ("roughness" in m) { m.roughness = 0.78; m.metalness = 0; }
  if (wzor === "pasy" || wzor === "rekaw") {
    const kd = new THREE.Color(dodatek);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDod = { value: kd };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPozM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPozM = position;");
      const warunek = wzor === "pasy" ? "fract((vPozM.x + 0.5) * 7.5) > 0.5 && abs(vPozM.x) < 0.2" : "abs(vPozM.x) > 0.21";
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPozM;\nuniform vec3 uDod;")
        .replace("#include <color_fragment>", `#include <color_fragment>\nif (${warunek}) diffuseColor.rgb = uDod;`);
    };
    m.customProgramCacheKey = () => wzor + dodatek;
  }
  return m;
}

function teksturaPlecow(nr: number, nazwisko: string | undefined, kolor: string): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128; const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128); g.fillStyle = kolor; g.textAlign = "center";
  if (nazwisko) { g.font = "bold 17px Arial"; g.fillText(nazwisko.toUpperCase().slice(0, 12), 64, 24); }
  g.font = "bold 74px Arial"; g.textBaseline = "middle"; g.fillText(String(nr), 64, 78);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const kontrast = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55 ? "#111111" : "#ffffff"; };

// korki w realnych kolorach kolekcji producentów: czarne, białe, neonowe, pomarańczowe, różowe, niebieskie, czerwone, złote, srebrne, turkusowe
const KORKI = ["#111111", "#f4f4f4", "#d4ff1e", "#ff5a1f", "#ff3d8b", "#1e88e5", "#d81e2a", "#c9a227", "#b9bec4", "#14c8c0", "#111111", "#f4f4f4", "#6a2cd8", "#ffe600"];
export interface OpcjeModelu { naszywka?: boolean; dlugiRekaw?: boolean; lajkry?: string; skarpety?: string; termo?: string; rekawiczki?: string; cywil?: boolean; napis?: string; napisKolor?: string; koszulka: string; dodatek?: string; wzor?: "pasy" | "rekaw" | "jednolity"; spodenki: string; getry: string; skora?: string; wlosy?: string; lysy?: boolean; nr: number; nazwisko?: string; seed: number; lekka?: boolean; buty?: string }

/** Tworzy postać z modelu (zwraca null, gdy model nie jest jeszcze wczytany). */
export function stworzModel(o: OpcjeModelu): { g: THREE.Group; rig: Rig } | null {
  const zrodlo = o.cywil ? gltfCywil : gltf;
  if (!zrodlo) return null;
  const g = new THREE.Group();
  const korzen = SkeletonUtils.clone(zrodlo.scene); g.add(korzen);
  const lekka = !!o.lekka;
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const dod = o.dodatek ?? o.spodenki;
  const matKosz = materialStroju(o.koszulka, dod, o.wzor, lekka); // wspólny dla tułowia i (przy długim rękawie) przedramion
  korzen.traverse((ob) => {
    const sm = ob as THREE.SkinnedMesh; if (!sm.isMesh) return;
    sm.castShadow = !lekka; sm.receiveShadow = false; sm.frustumCulled = false;
    const nazwa = (sm.material as THREE.Material).name;
    if (nazwa === "Koszulka") sm.material = matKosz;
    else if (nazwa === "Spodenki") sm.material = new M({ color: o.spodenki });
    else if (nazwa === "Getry") sm.material = new M({ color: o.getry });
    else if (nazwa === "Buty") sm.material = new M({ color: o.buty ?? KORKI[(o.seed >>> 2) % KORKI.length] });
    else if (nazwa === "Wlosy") { if (o.lysy) sm.material = skora(); else sm.material = new M({ color: o.wlosy ?? "#2b1d12" }); }
    else if (nazwa === "Skora") sm.material = skora();
    else if (nazwa === "Lajkry") sm.material = new M({ color: o.lajkry ?? o.spodenki }); // lajkry w kolorze spodenek
    else if (nazwa === "Skarpety") sm.material = new M({ color: o.skarpety ?? "#f4f4f4" }); // skarpety antypoślizgowe pod getrami bez stopy
    else if (nazwa === "Przedramie") sm.material = o.dlugiRekaw ? matKosz : o.termo ? new M({ color: o.termo }) : skora(); // koszulka z długim rękawem albo termoaktywna pod spodem
    else if (nazwa === "Dlonie") sm.material = o.rekawiczki ? new M({ color: o.rekawiczki }) : skora();
    for (const mm of [sm.material as THREE.MeshStandardMaterial]) if ("roughness" in mm && nazwa !== "Koszulka") { mm.roughness = nazwa === "Buty" ? 0.35 : 0.75; mm.metalness = 0; }
  });
  function skora() {
    const zr = gltf!.scene.getObjectByProperty("name", "Human") as THREE.Mesh | undefined;
    let mapa: THREE.Texture | null = null;
    zrodlo!.scene.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.name === "Skora" && mm.map) mapa = mm.map; });
    void zr;
    const m = new M({ color: odcienSkory(o.skora), map: mapa }); return m;
  }
  // numer i nazwisko na plecach (przyczepione do kręgosłupa — ruszają się z ciałem)
  if (o.naszywka) { // emblemat Kolegium Sędziów na piersi (tarcza z herbem PZPN)
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const c = document.createElement("canvas"); c.width = 64; c.height = 80; const x = c.getContext("2d")!;
      x.fillStyle = "#ffffff"; x.beginPath(); x.moveTo(4, 4); x.lineTo(60, 4); x.lineTo(60, 46); x.quadraticCurveTo(32, 78, 4, 46); x.closePath(); x.fill();
      x.fillStyle = "#c8102e"; x.fillRect(10, 10, 44, 18); x.fillStyle = "#ffffff"; x.font = "bold 11px Arial"; x.textAlign = "center"; x.fillText("PZPN", 32, 23);
      x.fillStyle = "#111111"; x.font = "bold 8px Arial"; x.fillText("KOLEGIUM", 32, 40); x.fillText("SĘDZIÓW", 32, 50);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.094), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pl.position.set(0.085, 1.43, 0.145); g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl);
    }
  }
  if (o.napis) { // napis na plecach: POLICJA, OCHRONA, MEDIA…
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d")!; x.fillStyle = o.napisKolor ?? "#ffffff"; x.font = "bold 40px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(o.napis, 128, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pl.position.set(0, 1.38, -0.16); pl.rotation.y = Math.PI; g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl);
    }
  }
  if (o.nr > 0) {
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: teksturaPlecow(o.nr, o.nazwisko, kontrast(o.koszulka)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pl.position.set(0, 1.36, -0.155); pl.rotation.y = Math.PI; g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl);
    }
  }
  const mixer = new THREE.AnimationMixer(korzen);
  const akcje: Record<string, THREE.AnimationAction> = {};
  for (const clip of zrodlo.animations) {
    const a = mixer.clipAction(clip); akcje[clip.name] = a;
    if (!["trucht", "sprint", "stoi", "radosc", "siedzi", "klaszcze", ...KLIPY_SCEN].includes(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  }
  for (const n of ["stoi", "trucht", "sprint"]) { const a = akcje[n]; if (a) { a.play(); a.setEffectiveWeight(n === "stoi" ? 1 : 0); a.time = (o.seed % 17) / 17 * a.getClip().duration; } }
  // każda postać inna: wzrost 1,68–1,96 m i budowa (smukła ↔ krępa) z nasionka osoby
  const wz = 0.92 + ((o.seed >>> 3) % 11) * 0.014, bud = 0.92 + ((o.seed >>> 7) % 9) * 0.02;
  g.scale.set(wz * bud, wz, wz * (0.96 + (bud - 0.92) * 0.6));
  // unikalna sylwetka: skale kości z nasionka (głowa, barki, klatka, brzuch, ręce, nogi) — animacje nie ruszają skali
  { let h = o.seed * 2654435761 >>> 0; const los = (a: number, b: number) => { h = (h ^ (h << 13)) >>> 0; h = (h ^ (h >>> 17)) >>> 0; h = (h ^ (h << 5)) >>> 0; return a + (h % 1000) / 1000 * (b - a); };
    const sk = (n: string, x: number, y: number, z: number) => { const b = korzen.getObjectByName(n); if (b) b.scale.set(x, y, z); };
    const glowa = los(0.93, 1.07), barki = los(0.92, 1.1), brzuch = los(0.95, 1.14), nogi = los(0.96, 1.05), rece = los(0.95, 1.06);
    sk("head", glowa, glowa * los(0.97, 1.04), glowa);
    sk("spine_03", barki, 1, los(0.95, 1.08));
    sk("spine_01", brzuch, 1, brzuch);
    for (const st of ["l", "r"]) { sk("thigh_" + st, los(0.95, 1.08), nogi, los(0.95, 1.08)); sk("upperarm_" + st, los(0.94, 1.08), rece, los(0.94, 1.08)); sk("neck_01", los(0.94, 1.1), 1, los(0.94, 1.1)); }
  }
  const kosci: Record<string, THREE.Bone | undefined> = {};
  for (const n of ["spine_01", "upperarm_l", "upperarm_r", "thigh_l", "thigh_r", "calf_l", "calf_r"]) kosci[n] = korzen.getObjectByName(n) as THREE.Bone | undefined;
  const postawa: [THREE.Object3D, THREE.Quaternion][] = [];
  { let h = (o.seed * 40503 + 17) >>> 0; const los = (a: number, b: number) => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; return a + ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000 * (b - a); };
    const dodaj = (n: string, x: number, y: number, z: number) => { const b = korzen.getObjectByName(n); if (b) postawa.push([b, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))]); };
    dodaj("spine_01", los(-0.05, 0.07), 0, los(-0.025, 0.025)); dodaj("spine_03", los(-0.04, 0.05), los(-0.03, 0.03), 0);
    dodaj("neck_01", los(-0.07, 0.06), los(-0.05, 0.05), los(-0.03, 0.03)); dodaj("head", los(-0.05, 0.05), los(-0.06, 0.06), los(-0.04, 0.04));
    for (const st of ["l", "r"]) { dodaj("upperarm_" + st, los(-0.06, 0.06), los(-0.05, 0.05), los(-0.09, 0.09)); dodaj("lowerarm_" + st, los(-0.1, 0.05), 0, 0); dodaj("foot_" + st, 0, 0, los(-0.08, 0.08)); }
  }
  const rig: Rig = { korzen, mixer, akcje, lustro: false, kosci, ost: 0, tempo: 0.9 + ((o.seed >>> 5) % 23) / 100, postawa };
  let pierwsza: THREE.Object3D | null = null;
  korzen.traverse((x) => { if (!pierwsza && (x as THREE.SkinnedMesh).isSkinnedMesh) pierwsza = x; });
  if (pierwsza) { let klatka = -1; (pierwsza as THREE.Object3D).onBeforeRender = (rend) => { const f = rend.info.render.frame; if (f !== klatka) { klatka = f; klatkaRig(rig); } }; }
  return { g, rig };
}

const POZA_KLIP: Record<string, string> = { strzal: "strzal", podanie: "podanie", glowka: "glowka", wslizg: "wslizg", radosc: "radosc", rzut: "parada", lezy: "lezy", aut: "aut", siedzi: "siedzi", klaszcze: "klaszcze",
  // sceny (szatnia, rozmowa, konferencja, prezentacja): klipy z Blendera, zapętlone
  mowi: "mowi", sluchaSiedzi: "sluchaSiedzi", siedziSmutny: "siedziSmutny", siedziRadosc: "siedziRadosc", rekeSkrzyz: "rekeSkrzyz", przyStole: "przyStole", mowiPrzyStole: "mowiPrzyStole", podpis: "podpis", trzymaSzal: "trzymaSzal", siedziRekeSkrzyz: "siedziRekeSkrzyz" };

/** Steruje animacją: poza jednorazowa (strzał, parada…) albo mieszanie stoi/trucht/sprint wg prędkości (m/s). */
export function animujModel(r: Rig, poza: string, v: number, dt: number, lustro = false) {
  const klip = POZA_KLIP[poza];
  if (klip && r.akcje[klip]) {
    if (r.jednorazowa !== klip) {
      const a = r.akcje[klip]; a.reset(); a.setEffectiveWeight(1); a.fadeIn(0.12); a.play();
      if (r.jednorazowa && r.akcje[r.jednorazowa]) r.akcje[r.jednorazowa].fadeOut(0.12);
      for (const n of ["stoi", "trucht", "sprint"]) r.akcje[n]?.fadeOut(0.12);
      r.jednorazowa = klip;
      r.korzen.scale.x = lustro && klip === "parada" ? -1 : 1;
    }
  } else {
    if (r.jednorazowa) {
      r.akcje[r.jednorazowa]?.fadeOut(0.2); r.jednorazowa = undefined; r.korzen.scale.x = 1;
      for (const n of ["stoi", "trucht", "sprint"]) { const a = r.akcje[n]; if (a) { a.enabled = true; a.play(); a.fadeIn(0.2); } }
    }
    // wagi biegu: 0–2,5 m/s stoi→trucht, 3,5–7 m/s trucht→sprint; tempo kroku rośnie z prędkością
    const wT = Math.min(1, Math.max(0, v / 2.5)), wS = Math.min(1, Math.max(0, (v - 3.5) / 3.5));
    const ws = { stoi: 1 - wT, trucht: wT * (1 - wS), sprint: wT * wS };
    for (const [n, w] of Object.entries(ws)) { const a = r.akcje[n]; if (!a) continue; if (a.getEffectiveWeight() !== w && !a.isScheduled()) a.setEffectiveWeight(w); }
    if (r.akcje.trucht) r.akcje.trucht.timeScale = Math.max(0.6, Math.min(1.5, v / 3.2)) * r.tempo;
    if (r.akcje.sprint) r.akcje.sprint.timeScale = Math.max(0.8, Math.min(1.3, v / 6.5)) * r.tempo;
    if (r.akcje.stoi) r.akcje.stoi.timeScale = r.tempo;
  }
  void dt; // czas animacji liczy klatkaRig() przy rysowaniu
}
