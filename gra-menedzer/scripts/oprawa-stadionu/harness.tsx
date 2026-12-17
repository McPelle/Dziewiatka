// Harness arkusza oprawy stadionu: prawdziwe zbudujStadion (jak Mecz3D) z kontekstem rozgrywek meczu (ustawMeczReklam przed
// budową — tak samo jak hak w Mecz3D), oprawa przedmeczowa widoczna (wyjście drużyn). Parametry w #hash:
//   sc=<JSON scenariusza z scenariusze.mjs> · lekka=1 · faza=przed|mecz
// window.__dzScena3D = { scena, cam, renderer, stad }, window.__dzUjecie(rodzaj): tv | tunel | kolo | bramka | ptak.
import * as THREE from "three";
import { zbudujStadion, swiatla } from "../../src/ui/three/stadion3d";
import * as SP from "../../src/ui/three/sponsorzyStadionu3d";
import { DL, SZ } from "../../src/ui/three/trybuny3d";
import { nowaGra } from "../../src/engine/swiat";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";

const q = new URLSearchParams(location.hash.slice(1));
const sc = JSON.parse(q.get("sc") ?? "{}") as { id?: string; klub?: string; poziom?: number; poj?: number; opis?: unknown };
const s: any = nowaGra("Arkusz oprawy");
const poziom = sc.poziom ?? 1;
let klub: any = sc.klub ? Object.values(s.kluby).find((k: any) => k.nazwa === sc.klub) : null;
if (!klub) klub = s.ligi[Math.min(poziom, s.ligi.length) - 1].kluby.map((id: string) => s.kluby[id])[3] ?? Object.values(s.kluby)[0];
klub.pojemnosc = sc.poj || pojemnoscKlubu(klub.nazwa) || klub.pojemnosc;
s.mojKlub = klub.id;
(window as any).__dzKlub = { nazwa: klub.nazwa, poziom: klub.poziom, liga: s.ligi[klub.poziom - 1]?.nazwa };
const el = document.getElementById("root")!;
const W = el.clientWidth || 390, H = Math.round(W * 0.62);
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(2); el.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scena = new THREE.Scene(); const lekka = q.get("lekka") === "1";
SP.ustawMeczReklam((sc.opis ?? null) as any);
const stad = zbudujStadion(s, klub, { noc: false, wieczor: false, snieg: false, deszcz: false, widzowie: Math.round(klub.pojemnosc * 0.8), lekka });
SP.ustawMeczReklam(null);
const sp = SP as any;
if (sp.ustawFazeOprawy) sp.ustawFazeOprawy(stad.grupa, q.get("faza") ?? "przed");
scena.add(stad.grupa); swiatla(scena, false, false, lekka);
const cam = new THREE.PerspectiveCamera(34, W / H, 0.3, 900);
const ujecie = (r: string) => {
  cam.fov = 34;
  if (r === "tunel") { cam.fov = 46; cam.position.set(-7, 2.2, SZ / 2 - 9); cam.lookAt(-4.5, 1.4, SZ / 2 + 3); }
  else if (r === "wywiad") { cam.fov = 58; cam.position.set(-4, 2.4, SZ / 2 - 11); cam.lookAt(-11, 1.5, SZ / 2 + 3); }
  else if (r === "kolo") { cam.fov = 40; cam.position.set(0, 26, SZ / 2 + 14); cam.lookAt(0, 0, -2); }
  else if (r === "bramka") { cam.position.set(-DL / 2 - 30, 14, 0); cam.lookAt(0, 0, 0); }
  else if (r === "ptak") { cam.position.set(0, 120, 90); cam.lookAt(0, 0, 0); }
  else { cam.position.set(0, 30, SZ / 2 + 52); cam.lookAt(0, 0, 0); }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};
ujecie("tv"); (window as any).__dzUjecie = ujecie;
(window as any).__dzScena3D = { scena, cam, renderer, stad };
let t0 = performance.now();
const petla = () => { const t = performance.now() / 1000; const dt = Math.min(0.1, (performance.now() - t0) / 1000); t0 = performance.now(); (stad as any).aktualizuj?.(t, 0.3); stad.ledy?.aktualizuj(dt); renderer.render(scena, cam); requestAnimationFrame(petla); };
try { petla(); } catch (e) { (window as any).__dzAwaria3D = String(e); }
