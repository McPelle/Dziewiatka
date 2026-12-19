// Łatka 2.1.10 — podgląd wyglądu i sprzętu z kreatora na modelu 3D (ten sam kod co gra: wygląd → ubiorZawodnika → stworzPostac
// → warstwyPoUtworzeniu). Każdy kafel to inny wybór gracza (wygladOsoby: nadpisania na DNA). Uruchom: node scripts/latka2110/sonda.mjs sprzet out.png
import * as THREE from "three";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj } from "../../../src/ui/three/zawodnik3d";
import { dnaOsoby } from "../../../src/engine/dna";
import { ustawWygladOsoby, KLUCZ_WERSJI_SPRZETU, WERSJA_SPRZETU } from "../../../src/engine/wygladOsoby";
import { ubiorZawodnika, type StrojUbioru } from "../../../src/engine/generatorUbioru";
import { akcesoriaZawodnika } from "../../../src/engine/generatorKorkow/akcesoria";
import { akcesoria3D } from "../../../src/ui/three/akcesoria3d";
import { opcjeModeluUbioru, warstwyPoUtworzeniu } from "../../../src/ui/ubior3d";
import { logaGotowe } from "../../../src/ui/three/teksturaLogo";

type Kadr = "nogi" | "kolano" | "kostka" | "dlon" | "glowa" | "twarz" | "ramie" | "rece" | "buty" | "podeszwa" | "plecy" | "przedramie" | "lydkaTyl" | "szyja" | "glowaTyl" | "ramieP" | "palce" | "glowaPrzod" | "glowaBok" | "glowaTylP";
interface Kafel { opis: string; v: Record<string, number>; kadr: Kadr; temp?: number; br?: boolean; kit?: Partial<StrojUbioru>; nazwisko?: string; id?: string }
const KIT: StrojUbioru = { koszulka: "#c8102e", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#c8102e" };
const BR = { koszulka: "#2e9d4b", dodatek: "#111111", spodenki: "#111111", getry: "#2e9d4b" };
const WSZYSTKIE: Kafel[] = [
  { opis: "Napis: blokowy", v: { krojNapisu: 0 }, kadr: "plecy", nazwisko: "WIŚNIEWSKI" },
  { opis: "Napis: zaokrąglony", v: { krojNapisu: 1 }, kadr: "plecy", nazwisko: "WIŚNIEWSKI" },
  { opis: "Napis: wąski", v: { krojNapisu: 2 }, kadr: "plecy", nazwisko: "WIŚNIEWSKI" },
  { opis: "Napis: szeryfowy", v: { krojNapisu: 3 }, kadr: "plecy", nazwisko: "WIŚNIEWSKI" },
  { opis: "Korki: lanki, z kołnierzem", v: { podeszwa: 1, cholewka: 1 }, kadr: "buty" },
  { opis: "Korki: wkręty, bez kołnierza", v: { podeszwa: 2, cholewka: 2 }, kadr: "buty" },
  { opis: "Korki: turfy (podeszwa)", v: { podeszwa: 3, cholewka: 2 }, kadr: "podeszwa" },
  { opis: "Korki: wkręty (podeszwa)", v: { podeszwa: 2, cholewka: 1 }, kadr: "podeszwa" },
  { opis: "Rękawice: płaski", v: { rekawiceKroj: 1, rekawiceKolor: 3 }, kadr: "dlon", br: true, kit: BR },
  { opis: "Rękawice: negatyw", v: { rekawiceKroj: 2, rekawiceKolor: 3 }, kadr: "dlon", br: true, kit: BR },
  { opis: "Rękawice: roll finger", v: { rekawiceKroj: 3, rekawiceKolor: 3 }, kadr: "dlon", br: true, kit: BR },
  { opis: "Plaster na nosie: beżowy", v: { plasterNos: 1 }, kadr: "twarz" },
  { opis: "Plaster na nosie: czarny", v: { plasterNos: 2 }, kadr: "twarz" },
  { opis: "Tatuaż: przedramię, róża, duży", v: { tatuaze: 1, tatuazMotyw: 4, tatuazWielkosc: 2, tatuazMiejsce: 0, rekaw: 1 }, kadr: "przedramie" },
  { opis: "Tatuaż: przedramię, napis", v: { tatuaze: 1, tatuazMotyw: 2, tatuazWielkosc: 1, tatuazMiejsce: 0, rekaw: 1 }, kadr: "przedramie" },
  { opis: "Tatuaż: ramię, gwiazda", v: { tatuazMiejsce: 1, tatuazMotyw: 3, tatuazWielkosc: 2, rekaw: 1 }, kadr: "ramie" },
  { opis: "Tatuaż: szyja, geometryczny", v: { tatuazMiejsce: 4, tatuazMotyw: 1, tatuazWielkosc: 1 }, kadr: "szyja" },
  { opis: "Tatuaż: łydka (getr opuszczony)", v: { tatuazMiejsce: 3, tatuazMotyw: 4, tatuazWielkosc: 2, getry: 3 }, kadr: "lydkaTyl", id: "l2110-3" },
  { opis: "Tatuaż: przedramię pod termo", v: { tatuaze: 1, tatuazMotyw: 4, tatuazWielkosc: 2, rekaw: 3 }, kadr: "przedramie", temp: 5 },
  { opis: "Fryzura meczowa: gumka", v: { fryzuraMecz: 2, fryzura: 6, dlugosc: 2.5 }, kadr: "glowaTyl" },
  { opis: "Fryzura meczowa: kok", v: { fryzuraMecz: 3, fryzura: 6, dlugosc: 2.5 }, kadr: "glowaTyl" },
  { opis: "Fryzura meczowa: warkoczyki", v: { fryzuraMecz: 4, fryzura: 6, dlugosc: 2.5 }, kadr: "glowaTyl" },
  { opis: "Fryzura meczowa: opaska", v: { fryzuraMecz: 1, fryzura: 6, dlugosc: 2.5 }, kadr: "glowa" },
  { opis: "Opaska na włosy: opaska", v: { opaskaWlosy: 2 }, kadr: "glowa" },
  { opis: "Getry: nad kolano", v: { getry: 1, koszulka: 2 }, kadr: "kolano" },
  { opis: "Getry: do kolana", v: { getry: 2, koszulka: 2 }, kadr: "kolano" },
  { opis: "Tejpy: kostki", v: { tejpy: 1, getry: 2 }, kadr: "kostka" },
  { opis: "Tejpy: palce", v: { tejpy: 3, rekaw: 1, rekawiczki: 1, opaskaReka: 1 }, kadr: "palce" },
  { opis: "Tejpy: nadgarstki", v: { tejpy: 2, rekaw: 1, opaskaReka: 1 }, kadr: "rece" },
  { opis: "Opaska na ramię: w barwach", v: { opaskaRamie: 2, rekaw: 1 }, kadr: "ramieP" },
  { opis: "Popr opaska (krótkie) przód", v: { opaskaWlosy: 2, fryzura: 0, dlugosc: 0.8 }, kadr: "glowaPrzod", id: "pop-0" },
  { opis: "Popr opaska (krótkie) bok", v: { opaskaWlosy: 2, fryzura: 0, dlugosc: 0.8 }, kadr: "glowaBok", id: "pop-0" },
  { opis: "Popr opaska (krótkie) tył", v: { opaskaWlosy: 2, fryzura: 0, dlugosc: 0.8 }, kadr: "glowaTyl", id: "pop-0" },
  { opis: "Popr opaska (kręcone) przód", v: { opaskaWlosy: 2, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaPrzod", id: "pop-5" },
  { opis: "Popr opaska (kręcone) bok", v: { opaskaWlosy: 2, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaBok", id: "pop-5" },
  { opis: "Popr opaska (kręcone) tył", v: { opaskaWlosy: 2, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaTyl", id: "pop-5" },
  { opis: "Popr opaska (przedziałek długie) przód", v: { opaskaWlosy: 2, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaPrzod", id: "pop-7" },
  { opis: "Popr opaska (przedziałek długie) bok", v: { opaskaWlosy: 2, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaBok", id: "pop-7" },
  { opis: "Popr opaska (przedziałek długie) tył", v: { opaskaWlosy: 2, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaTyl", id: "pop-7" },
  { opis: "Popr mecz: opaska przód", v: { fryzuraMecz: 1, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaPrzod", id: "pop-5" },
  { opis: "Popr mecz: opaska tył", v: { fryzuraMecz: 1, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaTyl", id: "pop-5" },
  { opis: "Popr kucyk (kręcone) bok", v: { fryzuraMecz: 2, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaBok", id: "pop-5" },
  { opis: "Popr kucyk (kręcone) tył", v: { fryzuraMecz: 2, fryzura: 5, dlugosc: 1.6 }, kadr: "glowaTylP", id: "pop-5" },
  { opis: "Popr kucyk (przedziałek długie) bok", v: { fryzuraMecz: 2, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaBok", id: "pop-7" },
  { opis: "Popr kucyk (przedziałek długie) tył", v: { fryzuraMecz: 2, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaTylP", id: "pop-7" },
  { opis: "Popr kok bok", v: { fryzuraMecz: 3, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaBok", id: "pop-7" },
  { opis: "Popr kok tył", v: { fryzuraMecz: 3, fryzura: 7, dlugosc: 2.6 }, kadr: "glowaTylP", id: "pop-7" },
  { opis: "Korki: w barwach (klub bez barw)", v: { korkiKolor: 4 }, kadr: "buty" },
];

export async function start() {
  const q = new URLSearchParams(location.search), filtr = q.get("f");
  const KAFLE = filtr ? WSZYSTKIE.filter((k) => k.opis.toLowerCase().includes(filtr.toLowerCase())) : WSZYSTKIE;
  await ladujModele(); await new Promise((r) => setTimeout(r, 200));
  const KOL = Math.min(6, KAFLE.length), SZ = 260, WH = 300, W = KOL * SZ, H = Math.ceil(KAFLE.length / KOL) * WH;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(SZ, WH); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const plotno = document.createElement("canvas"); plotno.width = W; plotno.height = H; const ctx = plotno.getContext("2d")!;
  document.body.style.cssText = "margin:0;background:#0b1220;font:13px system-ui;color:#dfe8f2";
  const wrap = document.createElement("div"); wrap.style.cssText = `position:relative;width:${W}px`; document.body.appendChild(wrap); wrap.appendChild(plotno);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x8fa3b8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.4)); const sl = new THREE.DirectionalLight(0xffffff, 1.8); sl.position.set(2, 5, 6); scena.add(sl);
  const sl2 = new THREE.DirectionalLight(0xffffff, 1.0); sl2.position.set(-2, 4, -6); scena.add(sl2);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(400, 20), new THREE.MeshLambertMaterial({ color: 0x4f7a3e })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
  const wynik: Record<string, unknown>[] = [];
  const postaci = await Promise.all(KAFLE.map(async (k, i) => {
    const id = k.id ?? `l2110-${i}`, dna = dnaOsoby("zawodnik", id);
    ustawWygladOsoby(dna, { wersja: 1, v: { ...k.v, [KLUCZ_WERSJI_SPRZETU]: WERSJA_SPRZETU } });
    const kit = { ...KIT, ...k.kit };
    const ub = ubiorZawodnika({ id, dna, wiek: 26 }, { temp: k.temp ?? 18, organizator: "PZPN", poziom: 2 }, kit, k.br ? "bramkarz" : "pole");
    const ak = akcesoria3D(akcesoriaZawodnika({ id, dna, wiek: 26, bramkarz: !!k.br }, { sezon: 0 }));
    const p = stworzPostac({ dna, rola: k.br ? "bramkarz" : "zawodnik", osoba: id, twarz: true, twarzOs: { dna, seed: id, wiek: 26, rola: k.br ? "bramkarz" : "zawodnik" }, koszulka: kit.koszulka, dodatek: kit.dodatek, wzor: "jednolity", spodenki: kit.spodenki, getry: kit.getry, nr: 9, nazwisko: k.nazwisko, seed: 7, model: true, akcesoria: ak, ...opcjeModeluUbioru(ub) } as Parameters<typeof stworzPostac>[0]);
    warstwyPoUtworzeniu(p.rig, ub); p.g.position.set(i * 3, 0, 0); scena.add(p.g); animuj(p, 0, 0.016); p.g.updateMatrixWorld(true);
    wynik.push({ k: k.opis, korki: ub.nogi?.buty.korki, getry: ub.nogi?.getry, sprzet: p.g.userData.sprzetP21 });
    return p;
  }));
  await logaGotowe(); await new Promise((r) => setTimeout(r, 400));
  const cam = new THREE.PerspectiveCamera(26, SZ / WH, 0.02, 50), t = new THREE.Vector3();
  const kos = (p: (typeof postaci)[number], n: string) => { const b = (p.rig?.kosci as Record<string, THREE.Object3D | undefined>)[n] ?? p.g.getObjectByName(n); b?.getWorldPosition(t); return t.clone(); };
  for (const [i, p] of postaci.entries()) {
    const k = KAFLE[i], x = p.g.position.x;
    let cel = new THREE.Vector3(x, 0.5, 0); const off = new THREE.Vector3(0, 0.05, 2.2);
    if (k.kadr === "nogi") { cel = new THREE.Vector3(x, 0.55, 0); off.set(0.3, 0.1, 2.4); }
    else if (k.kadr === "kolano") { cel = new THREE.Vector3(x, 0.55, 0); off.set(0.5, 0.05, 1.3); }
    else if (k.kadr === "lydkaTyl") { cel = kos(p, "calf_r"); cel.y = 0.38; off.set(0.15, 0.05, -0.7); }
    else if (k.kadr === "kostka") { cel = kos(p, "foot_r"); cel.y = 0.14; off.set(0.12, 0.04, 0.35); }
    else if (k.kadr === "dlon") { cel = kos(p, "hand_r"); cel.y -= 0.07; off.set(-0.05, 0.02, 0.34); }
    else if (k.kadr === "glowa") { cel = kos(p, "head"); cel.y += 0.08; off.set(0.25, 0.02, 0.6); }
    else if (k.kadr === "glowaPrzod") { cel = kos(p, "head"); cel.y += 0.07; off.set(0, 0.03, 0.62); }
    else if (k.kadr === "glowaBok") { cel = kos(p, "head"); cel.y += 0.03; cel.z -= 0.05; off.set(0.7, 0.03, -0.12); }
    else if (k.kadr === "glowaTylP") { cel = kos(p, "head"); cel.y += 0.02; off.set(0.1, 0.04, -0.66); }
    else if (k.kadr === "glowaTyl") { cel = kos(p, "head"); cel.y += 0.06; off.set(0.35, 0.05, -0.55); }
    else if (k.kadr === "twarz") { cel = kos(p, "head"); cel.y += 0.06; off.set(0.12, 0.02, 0.42); }
    else if (k.kadr === "szyja") { cel = kos(p, "neck_01"); off.set(0.32, 0.0, 0.45); }
    else if (k.kadr === "ramie") { cel = kos(p, "upperarm_l"); cel.y -= 0.1; off.set(0.6, 0.05, 0.35); }
    else if (k.kadr === "ramieP") { cel = kos(p, "upperarm_r"); cel.y -= 0.1; off.set(-0.6, 0.05, 0.35); }
    else if (k.kadr === "palce") { cel = kos(p, "hand_r"); cel.y -= 0.05; off.set(-0.2, 0.05, 0.5); }
    else if (k.kadr === "przedramie") { cel = kos(p, "lowerarm_l"); cel.y -= 0.06; off.set(0.45, 0.05, 0.45); }
    else if (k.kadr === "rece") { cel = kos(p, "hand_l"); cel.y += 0.03; off.set(0.35, 0.05, 0.4); }
    else if (k.kadr === "buty") { cel = kos(p, "foot_l"); cel.y = 0.07; off.set(0.45, 0.18, 0.35); }
    else if (k.kadr === "podeszwa") { cel = kos(p, "foot_l"); cel.y = 0.0; cel.z += 0.04; off.set(0.4, -0.28, 0.2); }
    else if (k.kadr === "plecy") { cel = new THREE.Vector3(x, 1.38, 0); off.set(0, 0.05, -1.25); }
    pod.visible = k.kadr !== "podeszwa";
    cam.position.copy(cel).add(off); cam.lookAt(cel);
    r.render(scena, cam); ctx.drawImage(r.domElement, (i % KOL) * SZ, Math.floor(i / KOL) * WH);
  }
  KAFLE.forEach((k, i) => { const d = document.createElement("div"); d.textContent = k.opis; d.style.cssText = `position:absolute;left:${(i % KOL) * SZ + 4}px;top:${Math.floor(i / KOL) * WH + 4}px;background:#000a;padding:2px 6px;border-radius:4px;font-weight:700`; wrap.appendChild(d); });
  (window as unknown as { wynik: unknown }).wynik = wynik;
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.body.append("BŁĄD: " + String(e?.stack ?? e)); (window as unknown as { wynik: unknown }).wynik = String(e?.stack ?? e); (window as unknown as { gotowe: boolean }).gotowe = true; });
