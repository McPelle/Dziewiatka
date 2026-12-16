// Harness zrzutu łatki 1.11.3: mecz 3D w śniegu (stadion z zaśnieżoną murawą i pomarańczowymi liniami, padający śnieg)
// i piłka meczowa w wersji zimowej — decyzja sędziego z tej samej funkcji co silnik (pilkaRozgrywek/zima), tekstura z tego
// samego modułu co Mecz3D (ui/three/pilkaTekstura). Bez Mecz3D (lekko). #hash: r=ekstraklasa|LM|LK|LE, u=tv|blisko, zima=0|1
import * as THREE from "three";
import { zbudujStadion, swiatla } from "../../src/ui/three/stadion3d";
import { DL, SZ } from "../../src/ui/three/trybuny3d";
import { nowaGra } from "../../src/engine/swiat";
import { tozsamoscLigi, tozsamoscUefa } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { decyzjaPilkiZimowej, pilkaRozgrywek } from "../../src/engine/pilkaRozgrywek";
import { materialPilki } from "../../src/ui/three/pilkaTekstura";

const q = new URLSearchParams(location.hash.slice(1));
const r = q.get("r") ?? "ekstraklasa", u = q.get("u") ?? "tv";
const s: any = nowaGra("PilkiZimowe");
const klub: any = (Object.values(s.kluby) as any[]).filter((k) => k.poziom === 1).sort((a, b) => b.pojemnosc - a.pojemnosc)[0];
const toz = r === "LM" || r === "LE" || r === "LK" ? tozsamoscUefa(r, "ligowa") : tozsamoscLigi(s.ligi[0].nazwa, 1);
const pm = pilkaRozgrywek(toz, { nazwa: klub.nazwa });
// warunki: płyta pod śniegiem (generator boisk: „zasniezona”) → decyzja sędziego; zima=0 — śnieg pada na zieloną płytę
const war = q.get("zima") === "0" ? { kod: "snieg", kodBoiska: "dobra", odbywa: true } : { kod: "snieg", kodBoiska: "zasniezona", odbywa: true };
const dz = decyzjaPilkiZimowej(war);
const bialaPlyta = war.kodBoiska === "zasniezona";
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.shadowMap.enabled = true;
document.getElementById("root")!.appendChild(renderer.domElement);
const scena = new THREE.Scene(); scena.fog = new THREE.Fog(0xc9d3de, 60, 260); scena.background = new THREE.Color(0xb9c4cf);
const stad = zbudujStadion(s, klub, { noc: false, wieczor: false, snieg: bialaPlyta, deszcz: false, widzowie: Math.round(klub.pojemnosc * 0.6), lekka: false });
scena.add(stad.grupa); swiatla(scena, false, false, false, false, "snieg"); // pada śnieg: niebo zaciągnięte, bez ostrego cienia trybuny
// padający śnieg (jak Mecz3D: punkty)
const n = 6000, pos = new Float32Array(n * 3);
for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 160, Math.random() * 50, (Math.random() - 0.5) * 110], i * 3);
const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.BufferAttribute(pos, 3));
scena.add(new THREE.Points(gm, new THREE.PointsMaterial({ color: 0xffffff, size: u === "blisko" ? 0.06 : 0.35, transparent: true, opacity: 0.85 })));
// piłka meczowa: wersja zimowa wg decyzji sędziego
const pilka = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 32), materialPilki(pm, { zima: dz.zimowa, jakosc: 3, lekka: false }));
const [bx, bz] = u === "blisko" ? [14, 12] : [6, 4]; // zbliżenie: zaśnieżony fragment płyty (bez wydeptanego koła środkowego)
pilka.position.set(bx, 0.2, bz); pilka.rotation.set(0.4, 0.9, 0.1); pilka.castShadow = true; scena.add(pilka);
const cien = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }));
cien.rotation.x = -Math.PI / 2; cien.position.set(pilka.position.x, 0.012, pilka.position.z); scena.add(cien);
const cam = new THREE.PerspectiveCamera(u === "blisko" ? 30 : 34, W / H, 0.05, 900);
if (u === "blisko") { cam.position.set(bx + 1.25, 0.62, bz + 1.05); cam.lookAt(bx, 0.22, bz); }
else { cam.position.set(0, 30, SZ / 2 + 52); cam.lookAt(0, 0, 0); }
cam.updateProjectionMatrix();
(window as any).__info = { pilka: pm.nazwa, zimowa: dz.zimowa, powod: dz.powod, baza: dz.zimowa ? pm.zimowa.baza : pm.barwy.baza, producenta: pm.zimowaProducenta };
let ile = 0; void DL;
const petla = () => { stad.aktualizuj?.(performance.now() / 1000, 0.3); renderer.render(scena, cam); if (++ile === 40) (window as any).__gotowe = true; requestAnimationFrame(petla); };
petla();
