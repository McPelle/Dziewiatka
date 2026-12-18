// Paczka P21 — podgląd sprzętu z kreatora (zakładka „Sprzęt”) na modelu 3D: ten sam kod co gra (wygląd → ubiorZawodnika →
// stworzPostac (sprzet3d) → warstwyPoUtworzeniu). Każdy kafel to inny wybór gracza (wygladOsoby: nadpisania na DNA).
import * as THREE from "three";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj } from "../../../src/ui/three/zawodnik3d";
import { dnaOsoby } from "../../../src/engine/dna";
import { ustawWygladOsoby, KLUCZ_WERSJI_SPRZETU, WERSJA_SPRZETU } from "../../../src/engine/wygladOsoby";
import { ubiorZawodnika, type StrojUbioru } from "../../../src/engine/generatorUbioru";
import { akcesoriaZawodnika } from "../../../src/engine/generatorKorkow/akcesoria";
import { akcesoria3D } from "../../../src/ui/three/akcesoria3d";
import { opcjeModeluUbioru, warstwyPoUtworzeniu } from "../../../src/ui/ubior3d";
import { projektZOpcji, malujProjekt } from "../../../src/ui/three/wzorStroju";
import { logaGotowe } from "../../../src/ui/three/teksturaLogo";

type Kadr = "lydkaTyl" | "nogi" | "lydka" | "profil" | "pas" | "kostka" | "nadgarstek" | "dlon" | "glowa" | "ramie" | "rece" | "buty" | "udo";
interface Kafel { opis: string; v: Record<string, number>; kadr: Kadr; temp?: number; br?: boolean; kit?: Partial<StrojUbioru> }
const KAFLE: Kafel[] = [
  { opis: "Getry: nad kolano", v: { getry: 1, koszulka: 2 }, kadr: "nogi" },
  { opis: "Getry: do kolana", v: { getry: 2, koszulka: 2 }, kadr: "nogi" },
  { opis: "Getry: opuszczone", v: { getry: 3, koszulka: 2 }, kadr: "nogi" },
  { opis: "Podtrzymanie: opaska na rzep", v: { getry: 2, podtrzymanie: 1 }, kadr: "lydka" },
  { opis: "Podtrzymanie: taśma", v: { getry: 2, podtrzymanie: 2 }, kadr: "lydka" },
  { opis: "Ochraniacze: małe", v: { getry: 2, ochraniacze: 1, podtrzymanie: 1 }, kadr: "profil" },
  { opis: "Ochraniacze: duże", v: { getry: 2, ochraniacze: 2, podtrzymanie: 1 }, kadr: "profil" },
  { opis: "Koszulka: na wierzchu", v: { koszulka: 2 }, kadr: "pas" },
  { opis: "Koszulka: w spodenkach", v: { koszulka: 1 }, kadr: "pas" },
  { opis: "Tejpy: kostki", v: { tejpy: 1, getry: 2 }, kadr: "kostka" },
  { opis: "Tejpy: nadgarstki", v: { tejpy: 2, rekaw: 1, opaskaReka: 1 }, kadr: "nadgarstek" },
  { opis: "Tejpy: palce", v: { tejpy: 3, rekaw: 1, rekawiczki: 1, opaskaReka: 1 }, kadr: "dlon" },
  { opis: "Tejpy: łydka (getr opuszczony)", v: { tejpy: 4, getry: 3 }, kadr: "lydkaTyl" },
  { opis: "Tejpy: udo", v: { tejpy: 5 }, kadr: "udo" },
  { opis: "Opaska na włosy: frotka", v: { opaskaWlosy: 1 }, kadr: "glowa" },
  { opis: "Opaska na włosy: opaska", v: { opaskaWlosy: 2 }, kadr: "glowa" },
  { opis: "Opaska na nadgarstek: na obu", v: { opaskaReka: 3, rekaw: 1 }, kadr: "rece" },
  { opis: "Opaska na ramię: w barwach klubu", v: { opaskaRamie: 2, rekaw: 1 }, kadr: "ramie" },
  { opis: "Rękawice bramkarskie: białe", v: { rekawiceKolor: 3 }, kadr: "rece", br: true, kit: { koszulka: "#2e9d4b", dodatek: "#111111", spodenki: "#111111", getry: "#2e9d4b" } },
  { opis: "Rękawice bramkarskie: jaskrawe", v: { rekawiceKolor: 1 }, kadr: "rece", br: true, kit: { koszulka: "#2e9d4b", dodatek: "#111111", spodenki: "#111111", getry: "#2e9d4b" } },
  { opis: "Korki: biała kolorystyka", v: { korkiKolor: 2 }, kadr: "buty" },
  { opis: "Korki: jaskrawa kolorystyka", v: { korkiKolor: 3 }, kadr: "buty" },
  { opis: "Rękawiczki: od jesieni (12°C)", v: { rekawiczki: 2, rekaw: 2 }, kadr: "rece", temp: 12 },
  { opis: "Rękawiczki: nigdy (−5°C)", v: { rekawiczki: 1, rekaw: 2 }, kadr: "rece", temp: -5 },
];
const KIT: StrojUbioru = { koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e" };

export async function start() {
  await ladujModele(); await new Promise((r) => setTimeout(r, 200));
  const KOL = 6, SZ = 260, WH = 300, W = KOL * SZ, H = Math.ceil(KAFLE.length / KOL) * WH;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(SZ, WH); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const plotno = document.createElement("canvas"); plotno.width = W; plotno.height = H; const ctx = plotno.getContext("2d")!;
  document.body.style.cssText = "margin:0;background:#0b1220;font:13px system-ui;color:#dfe8f2";
  const wrap = document.createElement("div"); wrap.style.cssText = `position:relative;width:${W}px`; document.body.appendChild(wrap); wrap.appendChild(plotno);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x8fa3b8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.4)); const sl = new THREE.DirectionalLight(0xffffff, 1.8); sl.position.set(2, 5, 6); scena.add(sl);
  const sl2 = new THREE.DirectionalLight(0xffffff, 1.0); sl2.position.set(-2, 4, -6); scena.add(sl2);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(200, 20), new THREE.MeshLambertMaterial({ color: 0x4f7a3e })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
  const wynik: Record<string, unknown>[] = [];
  const postaci = await Promise.all(KAFLE.map(async (k, i) => {
    const id = `p21-${i % 3}`, dna = dnaOsoby("zawodnik", id);
    ustawWygladOsoby(dna, { wersja: 1, v: { ...k.v, [KLUCZ_WERSJI_SPRZETU]: WERSJA_SPRZETU } });
    const kit = { ...KIT, ...k.kit };
    const ub = ubiorZawodnika({ id, dna, wiek: 26 }, { temp: k.temp ?? 18, organizator: "PZPN", poziom: 1 }, kit, k.br ? "bramkarz" : "pole");
    const ak = akcesoria3D(akcesoriaZawodnika({ id, dna, wiek: 26, bramkarz: !!k.br }, { sezon: 0 }));
    let projekt: { tex: THREE.Texture; gotowe: { value: number } } | undefined;
    if (ub.opaskaRamie) { const pr = projektZOpcji({ baza: kit.koszulka, dodatek: kit.dodatek, wzor: "jednolity", spodenki: kit.spodenki, getry: kit.getry, bramkarz: !!k.br, opaski: { wlasna: ub.opaskaRamie } });
      const c = await malujProjekt(pr, 256); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; projekt = { tex, gotowe: { value: 1 } }; }
    const p = stworzPostac({ dna, rola: k.br ? "bramkarz" : "zawodnik", osoba: id, koszulka: kit.koszulka, dodatek: kit.dodatek, wzor: "jednolity", spodenki: kit.spodenki, getry: kit.getry, nr: 8, seed: 7, model: true, akcesoria: ak, projekt, ...opcjeModeluUbioru(ub) } as Parameters<typeof stworzPostac>[0]);
    warstwyPoUtworzeniu(p.rig, ub); p.g.position.set(i * 3, 0, 0); scena.add(p.g); animuj(p, 0, 0.016); p.g.updateMatrixWorld(true);
    const n = ub.nogi!;
    wynik.push({ k: k.opis, getry: n.getry.wariant, gora: n.getry.gora, pas: n.opaski.kostka.rodzaj, y: n.opaski.kostka.y, och: n.nagolenniki.wysokoscCm, wp: ub.koszulka.wpuszczona, tejpy: ub.tejpy, rek: ub.rekawiczki?.kolor ?? null, korki: n.buty.kolor, sprzet: p.g.userData.sprzetP21, op: ub.opaskaRamie, tejpSiatki: (() => { const o: number[] = []; p.g.traverse((x) => { if (x.name === "tejpP21") o.push((x as THREE.Mesh).geometry.getAttribute("position").count); }); return o; })() });
    return p;
  }));
  await logaGotowe();
  const cam = new THREE.PerspectiveCamera(26, SZ / WH, 0.02, 50), t = new THREE.Vector3();
  const kos = (p: (typeof postaci)[number], n: string) => { const b = (p.rig?.kosci as Record<string, THREE.Object3D | undefined>)[n]; b?.getWorldPosition(t); return t.clone(); };
  for (const [i, p] of postaci.entries()) {
    const k = KAFLE[i], x = p.g.position.x;
    let cel = new THREE.Vector3(x, 0.5, 0), off = new THREE.Vector3(0, 0.05, 2.2);
    if (k.kadr === "nogi") { cel = new THREE.Vector3(x, 0.55, 0); off.set(0.3, 0.1, 2.4); }
    else if (k.kadr === "lydka") { cel = kos(p, "calf_r"); cel.y = 0.3; off.set(0.25, 0.05, 0.55); }
    else if (k.kadr === "profil") { const a = kos(p, "calf_r"), b = kos(p, "calf_l"); cel = a.x < b.x ? a : b; cel.y = 0.33; off.set(-0.62, 0.02, 0.0); }
    else if (k.kadr === "lydkaTyl") { cel = kos(p, "calf_r"); cel.y = 0.42; off.set(0.15, 0.05, -0.7); }
    else if (k.kadr === "pas") { cel = new THREE.Vector3(x, 1.0, 0); off.set(0.55, 0.05, 0.75); }
    else if (k.kadr === "kostka") { cel = kos(p, "foot_r"); cel.y = 0.14; off.set(0.12, 0.04, 0.35); }
    else if (k.kadr === "nadgarstek") { cel = kos(p, "hand_r"); off.set(-0.15, 0.03, 0.42); }
    else if (k.kadr === "dlon") { cel = kos(p, "hand_r"); cel.y -= 0.09; off.set(0.0, 0.02, 0.36); }
    else if (k.kadr === "glowa") { cel = kos(p, "head"); cel.y += 0.08; off.set(0.25, 0.02, 0.6); }
    else if (k.kadr === "ramie") { cel = kos(p, "upperarm_l"); cel.y -= 0.08; off.set(0.65, 0.05, 0.45); }
    else if (k.kadr === "rece") { cel = new THREE.Vector3(x, 1.12, 0.1); off.set(0, 0.05, 1.3); }
    else if (k.kadr === "buty") { cel = new THREE.Vector3(x, 0.08, 0.05); off.set(0.35, 0.25, 0.7); }
    else if (k.kadr === "udo") { cel = new THREE.Vector3(x, 0.65, 0); off.set(0.2, 0.05, 1.0); }
    cam.position.copy(cel).add(off); cam.lookAt(cel);
    r.render(scena, cam); ctx.drawImage(r.domElement, (i % KOL) * SZ, Math.floor(i / KOL) * WH);
  }
  KAFLE.forEach((k, i) => { const d = document.createElement("div"); d.textContent = k.opis; d.style.cssText = `position:absolute;left:${(i % KOL) * SZ + 4}px;top:${Math.floor(i / KOL) * WH + 4}px;background:#000a;padding:2px 6px;border-radius:4px;font-weight:700`; wrap.appendChild(d); });
  (window as unknown as { wynik: unknown }).wynik = wynik;
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.body.append("BŁĄD: " + String(e?.stack ?? e)); (window as unknown as { wynik: unknown }).wynik = String(e?.stack ?? e); (window as unknown as { gotowe: boolean }).gotowe = true; });
