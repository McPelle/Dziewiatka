// STUDIO POGODY I ŚWIATŁA — punkt wejścia dla scen 3D (mecz: Mecz3D, tło menu: Stadion3DMenu).
// Plan (plan.ts) → niebo z chmurami (niebo.ts), opady i rozbryzgi (opady.ts), wiatr na flagach i siatkach (wiatr.ts),
// mgła (zasięg widzenia z planu, płaty przy ziemi w dolinach), murawa (mokro / kałuże / szron / śnieg — uniformy
// zasoby/murawa.ts), zaspy przy liniach na odśnieżonym boisku, jupitery tylko na obiektach z masztami, ekspozycja.
// Słońce, cienie i jupitery w miejscu masztów liczy dalej tv/oswietlenieTV.ts (z szerokością geograficzną miasta i
// zachmurzeniem z planu) — studio niczego nie dubluje. README: scripts/pogoda-swiatlo/README.md.
import * as THREE from "three";
import type { SwiatlaSceny } from "../stadion3d";
import { DL, SZ } from "../trybuny3d";
import { ustawMurawe } from "../zasoby/murawa";
import { mglaWarstwy } from "../tv/oswietlenieTV";
import { losDnia, type PlanPogodySwiatla } from "./plan";
import { zbudujNiebo, type Niebo } from "./niebo";
import { zbudujOpady, type Opady } from "./opady";
import { wiatrSceny, type Wiatr } from "./wiatr";
import { ustawieniaStudia } from "../tv/studio";
import { zbudujSezon } from "./sezon3d";

export { planPogodySwiatla, planMeczu, pogodaUbioruMeczu, sniegDozwolony, PROFILE, type PogodaUbioru, type PlanPogodySwiatla, type KategoriaPogody, type ProfilJakosci } from "./plan";
export { koloryNieba } from "./niebo";

export interface StudioPogody {
  plan: PlanPogodySwiatla; niebo: Niebo; opady: Opady | null; wiatr: Wiatr;
  /** co klatkę: czas sceny, kamera, punkt, na który patrzy kamera (rozbryzgi) */
  aktualizuj: (czas: number, kam: THREE.Camera, cel?: THREE.Vector3) => void;
  /** auto-jakość 0–3: gęstość opadów, rozbryzgi, płaty mgły */
  ustawJakosc: (j: number) => void;
  /** przed kompilacją shaderów: wiatr na flagach kibiców i siatkach bramek */
  podlaczWiatr: (scena: THREE.Object3D) => void;
}

/** Zaspy wzdłuż linii bocznych i za bramkami (odśnieżone boisko) — jedna siatka instancjonowana. */
function zaspy(p: PlanPogodySwiatla, n: number): THREE.InstancedMesh {
  const geo = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe9eef4, roughness: 0.92 });
  const im = new THREE.InstancedMesh(geo, mat, n); im.name = "zaspyStudia"; im.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), poz = new THREE.Vector3(), os = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const r = (k: number) => losDnia(p.dna, 3000 + i * 7 + k);
    const bok = i < n * 0.72; // większość wzdłuż linii bocznych, reszta za bramkami
    s.set(1.4 + r(3) * 2.6, 0.28 + r(4) * 0.45 + Math.min(0.4, p.murawa.pokrywaCm / 60), 0.7 + r(5) * 0.8);
    // sesja 7: zaspa (obrócona losowo) cała poza liniami — odstęp od linii = jej najdłuższa półoś + 0,5 m (śnieg zgarnięty z płyty)
    const R = Math.max(s.x, s.z) + 0.5;
    if (bok) { const sz = i % 2 ? 1 : -1; poz.set((r(0) - 0.5) * (DL + 4), 0, sz * (SZ / 2 + R + r(1) * 1.6)); }
    else { const sd = i % 2 ? 1 : -1; poz.set(sd * (DL / 2 + R + r(1) * 1.4), 0, (r(0) - 0.5) * (SZ - 6)); if (Math.abs(poz.z) < 5) poz.z += Math.sign(poz.z || 1) * 5; }
    q.setFromAxisAngle(os, r(2) * Math.PI);
    im.setMatrixAt(i, m.compose(poz, q, s));
  }
  return im;
}

export function studioPogodySwiatla(o: {
  scena: THREE.Scene; renderer: THREE.WebGLRenderer; sw: SwiatlaSceny; plan: PlanPogodySwiatla;
  stad: { grupa: THREE.Object3D; reflektory: THREE.Object3D[]; siatki: THREE.Mesh[] }; lekka?: boolean; ustawMurawe?: boolean;
}): StudioPogody {
  const { scena, renderer, sw, plan: p } = o;
  // ——— niebo (gradient + chmury) i mgła sceny ———
  const niebo = zbudujNiebo(scena, p, renderer);
  if (sw.gwiazdy) sw.gwiazdy.visible = false; // gwiazdy rysuje niebo (deterministycznie, tylko przy pogodnej nocy)
  if (scena.fog instanceof THREE.Fog) {
    const f = scena.fog;
    if (p.pogoda === "mgla") { f.near = 4 + (1 - p.mgla.gestosc) * 16; f.far = Math.max(220, p.mgla.widocznosc * 1.1); }
    else if (p.opad.rodzaj !== "brak") { f.near = 70; f.far = p.opad.rodzaj === "snieg" ? 300 - p.opad.natezenie * 110 : 380 - p.opad.natezenie * 120; }
    else if (p.mgla.dolina) { f.near = 40; f.far = 420; }
    else { f.near = 160; f.far = 620 - p.zachm * 80; }
  }
  let mglaDoliny: ReturnType<typeof mglaWarstwy> | undefined;
  if (p.mgla.dolina && p.pogoda !== "mgla" && !o.lekka) mglaDoliny = mglaWarstwy(scena, p.mgla.gestosc * 0.6, niebo.kolory.horyzont.clone().lerp(new THREE.Color(0xc8ced2), 0.4));

  // ——— jupitery tylko tam, gdzie stadion ma oświetlenie (klasa B: dzienne światło, spoty wygaszone) ———
  const glowice = o.stad.reflektory.length;
  if (!p.jupitery.obiektMa || !glowice || !p.jupitery.wlaczone) for (const s of sw.spoty) s.intensity = 0;
  else for (const s of sw.spoty) s.intensity *= 0.85 + 0.15 * p.jupitery.moc;

  // ——— ekspozycja (ACES z renderera; OutputPass też ją bierze) ———
  renderer.toneMappingExposure = p.ekspozycja;

  // ——— murawa: mokro, kałuże, szron, śnieg (boisko odśnieżone — śnieg tylko wokół) ———
  if (o.ustawMurawe !== false) o.stad.grupa.traverse((x) => {
    const mm = (x as THREE.Mesh).material as THREE.Material | undefined;
    if (!mm || Array.isArray(mm) || !mm.userData?.murawa) return;
    const pole = (mm.userData.murawa as Record<string, THREE.IUniform>).uLinie.value > 0.5;
    ustawMurawe(mm, { mokro: p.murawa.mokro, kaluze: p.murawa.kaluze, szron: p.murawa.szron, snieg: pole ? p.murawa.sniegPole : p.murawa.sniegWokol, ...(p.murawa.nadpisana && pole ? { sztuczna: p.murawa.sztuczna } : {}) });
  });
  const zaspyM = p.murawa.odsniezona && p.profil.zaspy > 0 ? zaspy(p, p.profil.zaspy) : undefined; if (zaspyM) scena.add(zaspyM);

  // ——— opady i wiatr ———
  const jasnosc = p.jupitery.wlaczone && p.wysSt < 2 ? 1.5 : p.wysSt > 10 ? 1.05 - p.zachm * 0.35 : 0.6;
  const opady = zbudujOpady(scena, p, { jasnosc, renderer });
  const wiatr = wiatrSceny(p);
  // pory roku (engine/pogoda → sezonSceny): liście jesienią, grad, szron/śnieg na trybunach, kibice w czapkach
  let sezon: ReturnType<typeof zbudujSezon> = null;
  try { sezon = zbudujSezon(scena, p, o.stad.grupa, { renderer }); } catch (e) { if (typeof console !== "undefined") console.warn("sezon3d:", e); }
  if (sezon && ustawieniaStudia() && typeof window !== "undefined") (window as unknown as { __sezonPogody?: unknown }).__sezonPogody = { wlacz: (b: boolean) => sezon?.wlacz(b), sezon: () => p.sezon }; // zrzuty przed/po pór roku w tym samym kadrze
  // studio (zrzuty/pomiary): przełącznik A/B w tej samej scenie — koszt klatki z efektami studia i bez nich
  if (ustawieniaStudia() && typeof window !== "undefined") (window as unknown as { __pogodaSwiatlo?: unknown }).__pogodaSwiatlo = {
    plan: () => ({ ...p, slonce: undefined, data: p.data.toISOString().slice(0, 10) }),
    wlacz: (b: boolean) => { sezon?.wlacz(b); niebo.mesh.visible = b; if (opady) opady.grupa.visible = b; if (zaspyM) zaspyM.visible = b; if (mglaDoliny) mglaDoliny.grupa.visible = b; scena.background = b ? null : niebo.kolory.horyzont; },
  };

  return {
    plan: p, niebo, opady, wiatr,
    aktualizuj: (czas, kam, cel) => { niebo.aktualizuj(czas); opady?.aktualizuj(czas, kam, cel); wiatr.aktualizuj(czas); mglaDoliny?.aktualizuj(czas); sezon?.aktualizuj(czas, kam); },
    ustawJakosc: (j) => {
      opady?.ustawGestosc(j >= 2 ? 1 : j === 1 ? 0.65 : 0.4); sezon?.ustawGestosc(j >= 2 ? 1 : j === 1 ? 0.6 : 0.35);
      const rb = opady?.grupa.getObjectByName("rozbryzgiStudia"); if (rb) rb.visible = j >= 2;
      if (mglaDoliny) mglaDoliny.grupa.visible = j >= 1;
    },
    podlaczWiatr: (sc) => wiatr.podlacz(sc, o.stad.siatki),
  };
}

/** Tło menu (Stadion3DMenu): niebo, słońce/księżycowa poświata, opady i ekspozycja z planu — bez cieni i bez łańcucha efektów. */
export function swiatloMenu(scena: THREE.Scene, renderer: THREE.WebGLRenderer, p: PlanPogodySwiatla): { aktualizuj: (czas: number, kam: THREE.Camera) => void; hemi: THREE.HemisphereLight; slonce: THREE.DirectionalLight } {
  scena.fog = new THREE.Fog(0xc4def3, 160, 560);
  const niebo = zbudujNiebo(scena, p, renderer, Math.min(3, p.profil.oktawy));
  const f = scena.fog as THREE.Fog;
  if (p.pogoda === "mgla") { f.near = 20; f.far = Math.max(160, p.mgla.widocznosc + 60); } else if (p.opad.rodzaj !== "brak") { f.near = 90; f.far = 420; } else f.far = 640;
  const k = niebo.kolory, dzien = p.wysSt > 3, zmierzch = p.wysSt > -6;
  const hemi = new THREE.HemisphereLight(dzien ? k.zenit.clone().lerp(new THREE.Color(0xffffff), 0.55) : zmierzch ? 0x8f86b0 : 0x6b78a6, p.murawa.sniegWokol ? 0x9aa0a8 : dzien ? 0x445533 : 0x1a2a1a,
    (dzien ? 1.2 : zmierzch ? 0.95 : 0.8) * (1 + p.zachm * 0.35));
  scena.add(hemi);
  const sl = new THREE.DirectionalLight(k.slonce, 0);
  if (dzien) { sl.intensity = (0.6 + 1.9 * Math.min(1, Math.sin(p.slonce.wys) * 2.4)) * (1 - p.zachm * 0.7); sl.position.copy(p.slonce.kier).multiplyScalar(150); }
  else { sl.color.set(p.jupitery.wlaczone ? 0xfff4dd : 0x9fb0e0); sl.intensity = p.jupitery.wlaczone ? 1.3 : 0.5; sl.position.set(20, 90, 30); }
  scena.add(sl);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = p.ekspozycja;
  const opady = zbudujOpady(scena, { ...p, profil: { ...p.profil, krople: Math.round(p.profil.krople * 0.5), platki: Math.round(p.profil.platki * 0.6), rozbryzgi: 0 } }, { jasnosc: dzien ? 1 : 0.7, renderer });
  // pory roku w tle menu: stadion dokładany do sceny po świetle — doklejki i liście przy pierwszej klatce (bez zmian w Stadion3DMenu)
  let sezon: ReturnType<typeof zbudujSezon> | undefined;
  return { hemi, slonce: sl, aktualizuj: (czas, kam) => {
    niebo.aktualizuj(czas); opady?.aktualizuj(czas, kam);
    if (sezon === undefined) { try { sezon = zbudujSezon(scena, p, scena, { renderer, menu: true }); } catch { sezon = null; } }
    sezon?.aktualizuj(czas, kam);
  } };
}
