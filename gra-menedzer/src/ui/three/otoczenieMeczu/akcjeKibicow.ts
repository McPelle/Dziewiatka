// AKCJE KIBICÓW W TRAKCIE MECZU (2.2.0) — przeniesione 1:1 ze starej sceny Mecz3D dla nowej (otoczenieNowejSceny): treść, częstość, miejsca i czasy bez
// zmian — wyzwala je silnik: m.transparentTeraz, m.wizualTeraz (engine/akcjeKatalog), m.incydenty, m.zadyma (engine/bezpieczenstwo, zadyma).
//  • transparent sektora 25 s (pokazTransparent); • dach trybuny, dron z flagą, balony, kukła 30 s (pokazWizual, usunGrupe);
//  • pirotechnicy (zamaskowani3d: kominiarki, kaptury, kominy, peleryny z rękawami) — przy każdej pirotechnice, w miejscach rac; raca na murawie;
//  • wtargnięcie: bieg i wyprowadzenie przez trzech stewardów (intruzT); • armatka wodna za trybuną gości — tylko derby (armatkaT).
//  • awantura: mała grupa zamaskowanych napiera na kordon przy płocie, w fazie oporu dwóch wchodzi za bandy, pod armatką osłaniają się i cofają.
// Inny jest tylko wygląd: zwykli ludzie w luźnych ubraniach zamiast stożków, raca z iskrami, strumień wody łukiem, postacie jak zawodnicy.
import { fontyFlagGotowe, wczytajFontyFlag } from "../../flagaRysunek";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { KontekstOtoczenia } from "../../mecz3d/haki";
import { dnaTla } from "../../../engine/dna";
import { osobaTla, postacMeczu, postacSwiata } from "../../../engine/budowaGra";
import { dobierzStroje } from "../../strojeDane";
import { tekstZAliasami } from "../../../data/aliasyNazwKlubow";
import type { WarunkiOsoby } from "../../ubiorOsob";
import { postacOsoby } from "../osoby3d";
import { animuj, gest, gestZgiety, wDloni, type Postac } from "../zawodnik3d";
import { czytelnaZObuStron, ulozNaTrybunie } from "../zasoby/naTrybunie";
import { zwolnijScene } from "../sprzatanie";
import { flagaKibicow } from "./flagiKibicow";
import { dzwiekMeczu } from "../../dzwiek/dzwiekMeczu";
import { osobaPilota, pilot3d } from "./pilot3d";
import { planPilota, type RodzajPilota } from "./pilotPlan";
import { pirotechnikaMurawy, planPiro, type RodzajPiro } from "./pirotechnikaMurawy";
import { teksturaKola } from "../zasoby/race";
import { blyskiSektora, dymSektora, pozaTrzymania, raca as srodekRaca, raceWsrodKibicow, stroboskop, swiecaDymna, wDlonZacisnieta, type SrodekWDloni } from "../srodkiPirotechniczne3d";
import { kombinezonGrupy, zamaskowany } from "../zamaskowani3d";
import { zbudujMaskotke, type Maskotka3D } from "../maskotka3d";
import { MASKOTKI_KLUBOW } from "../../../data/maskotkiKlubow";
import { strojMeczu } from "../../naszywkiObraz";
import { derbyMeczu, sponsorzyNaMecz } from "../../mecz3d/realiaMeczu";
import { malujProjekt, projektZOpcji } from "../wzorStroju";
import { maskotkaKlubu } from "../../../engine/sklepKibica/rdzen";
import { lozaVip } from "./lozaVip";
import { policjaKonna } from "./policjaKonna";
import { lodPostaci, type DaneMeczu, type LudzieOtoczenia } from "../otoczenieNowejSceny/ludzie";

type Sektor = "gospodarzy" | "gosci";
interface Efekt { obj: THREE.Object3D; t: number; typ: "postac" | "dron" | "balon" | "ogien"; g: THREE.Object3D; p?: Postac; /** wysokość stóp (dach) */ y: number }
export interface AkcjeKibicow { kroki: (() => void)[]; /** SW4: rzut na murawę (studio i testy: `tylko` = wymuszone rodzaje) */ rzucPiro: (sektor: Sektor, min: number, tylko?: RodzajPiro[]) => void; /** studio: jedna sztuka w miejsce albo na „dach ławki” / „schody sektora” */ rzucW: (rodzaj: RodzajPiro, cel: string | [number, number, number]) => number[] | null; /** studio: przesuń zdarzenie o tyle sekund */ przewinPiro: (sek: number) => void; /** studio: start pilota albo (null) przewinięcie jego czasu */ pilot: (r: RodzajPilota | null, sek?: number) => void; klatka: (o: { t: number; dt: number; m: MeczLive; kam: THREE.Vector3; kamera: THREE.Camera; ludzie: LudzieOtoczenia; /** race płoną (s) */ raceT: number; /** środki oprawy z generatora (render.pirotechnika): kolor świec dymnych, stroboskopy; brak — same race */ srodki?: { dym?: string; stroboskopy?: boolean }; /** grupa stoi już zamaskowana, race za chwilę (s) */ raceZa: number; /** pozycje rac */ race?: THREE.BufferAttribute }) => { /** czas rac do zapalenia (s) — pirotechnika z akcji */ race: number }; zwolnij: () => void; stan: () => object }

/** Strumień armatki: zwarty rdzeń z działka, dalej rozpada się na mgłę i rozbryzg tam, gdzie uderza. */
function strumienWody(): THREE.Group {
  const N = 26, S = 10, g0 = new THREE.Group(), los = (i: number) => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); }, tor = (u: number): [number, number] => [1.3 + u * 14, u * 1.9 - u * u * 3.1];
  const rura = (r0: number, r1: number, od: number, do_: number, kr: number) => { const p: number[] = [], kol: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { const u = od + (i / N) * (do_ - od), [x, y] = tor(u), r = r0 + (r1 - r0) * (i / N) ** 1.6; for (let k = 0; k <= S; k++) { const a = (k / S) * Math.PI * 2, s = 1 + Math.sin(k * 5.1 + i * 2.3) * 0.16; p.push(x, y + Math.cos(a) * r * s, Math.sin(a) * r * s); const t = i / N; kol.push(0.93, 0.97, 1, kr * Math.min(1, t * 9) * (1 - t ** 3)); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 4)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: 0x5a6b78 })); };
  g0.add(rura(0.045, 0.11, 0, 0.72, 0.95), rura(0.07, 0.34, 0.25, 0.97, 0.3));
  const mg = teksturaKola("rgba(255,255,255,0.55)", "rgba(236,244,250,0.3)", "rgba(225,236,245,0)"), m = (o: number) => new THREE.SpriteMaterial({ map: mg, transparent: true, opacity: o, depthWrite: false });
  for (let i = 0; i < 26; i++) { const kon = i > 9, u = kon ? 0.93 + los(i) * 0.1 : 0.45 + (i / 9) * 0.45, [x, y] = tor(u), r = kon ? 1.3 : 0.25, sp = new THREE.Sprite(m(kon ? 0.5 : 0.35)); sp.position.set(x + (los(i + 3) - 0.5) * r, y + (los(i + 7) - 0.35) * r, (los(i + 11) - 0.5) * r * 1.5); sp.scale.setScalar(kon ? 0.7 + los(i + 5) * 1.3 : 0.4 + u * 0.6); g0.add(sp); }
  const K = 70, pk = new Float32Array(K * 3); for (let i = 0; i < K; i++) { const [x, y] = tor(0.95 + los(i + 90) * 0.06), a = los(i + 17) * 6.28, r = los(i + 23) * 1.5; pk.set([x + Math.cos(a) * r * 0.7, y + los(i + 31) * 1.3, Math.sin(a) * r], i * 3); } const gk = new THREE.BufferGeometry(); gk.setAttribute("position", new THREE.BufferAttribute(pk, 3)); g0.add(new THREE.Points(gk, new THREE.PointsMaterial({ color: 0xf4faff, size: 0.05, transparent: true, opacity: 0.85, depthWrite: false })));
  return g0;
}

/** Pojazd z armatką wodną: ciężarówka z kabiną (szyby z kratami), zderzak, nadkola, koła z felgami, lusterka, światła, dwa działka, napis POLICJA. */
function pojazdArmatki(): { obj: THREE.Group; wieza: THREE.Group } {
  const g = new THREE.Group(), L = (c: string, r = 0.45, me = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me }), bialy = L("#e9ecef", 0.38), nieb = L("#173f9e", 0.4), czar = L("#15171b", 0.75), szyba = L("#1a2530", 0.12, 0.2), krata = L("#3a3f46", 0.5, 0.4), felga = L("#b9bfc6", 0.35, 0.6), blysk = new THREE.MeshBasicMaterial({ color: 0x4a86ff }), lampa = new THREE.MeshBasicMaterial({ color: 0xfff4d2 });
  const d = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, r?: [number, number, number]) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = true; g.add(o); return o; };
  const profil = (pkt: [number, number][], szer: number) => { const s = new THREE.Shape(); pkt.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth: szer - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -(szer - 0.12) / 2); };
  d(profil([[2.35, 0.75], [4.55, 0.75], [4.62, 1.55], [4.3, 2.85], [2.35, 2.95]], 2.44), bialy, 0, 0, 0); d(profil([[-4.1, 1.05], [2.15, 1.05], [2.15, 3.0], [1.8, 3.2], [-3.8, 3.2], [-4.1, 2.9]], 2.44), bialy, 0, 0, 0); // kabina i zbiornik
  d(new THREE.BoxGeometry(8.6, 0.32, 1.1), czar, 0.15, 0.82, 0); d(new THREE.BoxGeometry(6.3, 0.42, 2.5), nieb, -0.98, 1.72, 0); d(new THREE.BoxGeometry(2.24, 0.34, 2.5), nieb, 3.42, 1.3, 0); // rama i pasy
  d(new THREE.BoxGeometry(0.3, 0.5, 2.46), czar, 4.76, 0.72, 0); d(new THREE.BoxGeometry(0.12, 0.9, 2.2), krata, 4.95, 0.95, 0, [0, 0, -0.25]); // zderzak i lemiesz
  d(new THREE.BoxGeometry(0.05, 0.92, 2.1), szyba, 4.52, 2.2, 0, [0, 0, 0.24]); for (let i = 0; i < 5; i++) d(new THREE.BoxGeometry(0.03, 0.95, 0.03), krata, 4.58, 2.2, -0.84 + i * 0.42, [0, 0, 0.24]); for (const y of [2.0, 2.4]) d(new THREE.BoxGeometry(0.03, 0.03, 2.1), krata, 4.58 - (y - 2.2) * 0.24, y, 0);
  for (const s of [-1, 1]) { d(new THREE.BoxGeometry(1.15, 0.72, 0.04), szyba, 3.45, 2.28, s * 1.225); for (const y of [2.1, 2.28, 2.46]) d(new THREE.BoxGeometry(1.15, 0.025, 0.03), krata, 3.45, y, s * 1.26); d(new THREE.BoxGeometry(0.02, 1.7, 0.02), czar, 2.62, 1.75, s * 1.23); // drzwi
    d(new THREE.BoxGeometry(0.1, 0.42, 0.2), czar, 4.42, 2.3, s * 1.5); d(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 6), czar, 4.42, 2.52, s * 1.36, [Math.PI / 2, 0, 0]); d(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 16), lampa, 4.92, 0.86, s * 0.92, [0, 0, Math.PI / 2]);
    for (const x of [3.45, -1.55, -2.95]) { d(new THREE.CylinderGeometry(0.56, 0.56, 0.36, 28), czar, x, 0.56, s * 1.05, [Math.PI / 2, 0, 0]); d(new THREE.CylinderGeometry(0.31, 0.31, 0.38, 20), felga, x, 0.56, s * 1.05, [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) d(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), czar, x + Math.cos(i * 0.785) * 0.19, 0.56 + Math.sin(i * 0.785) * 0.19, s * 1.05, [Math.PI / 2, 0, 0]); d(new THREE.TorusGeometry(0.64, 0.05, 6, 20, Math.PI), czar, x, 0.6, s * 1.2); } // koła i nadkola
    if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 512; c.height = 96; const x = c.getContext("2d")!; x.fillStyle = "#ffffff"; x.font = "900 84px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("POLICJA", 256, 52, 500); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const n = d(new THREE.PlaneGeometry(2.3, 0.43), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4 }), -1.0, 1.72, s * 1.262, [0, s > 0 ? 0 : Math.PI, 0]); n.castShadow = false; } }
  d(new THREE.BoxGeometry(0.34, 0.16, 1.7), blysk, 3.4, 3.06, 0); d(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), czar, -3.6, 3.42, 0.8); d(new THREE.SphereGeometry(0.1, 12, 8), blysk, -3.6, 3.7, 0.8);
  const dzialko = (): THREE.Group => { const w = new THREE.Group(), q = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, r?: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); if (r) o.rotation.z = r; w.add(o); }; q(new THREE.CylinderGeometry(0.2, 0.26, 0.24, 18), krata, 0, 0.1); q(new THREE.BoxGeometry(0.4, 0.26, 0.34), krata, 0.05, 0.32); q(new THREE.CylinderGeometry(0.055, 0.085, 1.2, 14), czar, 0.72, 0.36, -Math.PI / 2); q(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 14), felga, 1.3, 0.36, -Math.PI / 2); return w; };
  // 2.4.0: szczegóły widoczne z boku (Tajfun III: podwozie 6×6, pług, dwa działka na dachu — pl.wikipedia.org/wiki/Tajfun_III, 40ton.net; układ skrytek: MODEL)
  const szary = L("#aeb5bd", 0.5, 0.3), ciem = L("#2a2e34", 0.6), czerw = new THREE.MeshBasicMaterial({ color: 0xc8201c }), bursz = new THREE.MeshBasicMaterial({ color: 0xffa21a });
  for (const s of [-1, 1]) {
    d(new THREE.BoxGeometry(1.32, 1.98, 0.02), ciem, 3.42, 1.86, s * 1.224); d(new THREE.BoxGeometry(1.26, 0.82, 0.03), bialy, 3.42, 1.4, s * 1.23); d(new THREE.BoxGeometry(1.27, 0.34, 0.034), nieb, 3.42, 1.3, s * 1.232); d(new THREE.BoxGeometry(0.2, 0.05, 0.05), czar, 2.98, 1.66, s * 1.26); // drzwi kabiny z ramą i klamką
    d(new THREE.BoxGeometry(0.62, 0.07, 0.3), ciem, 3.45, 0.98, s * 1.18); // stopień
    d(new THREE.BoxGeometry(0.12, 0.62, 0.28), czar, 4.52, 2.3, s * 1.62); d(new THREE.BoxGeometry(0.02, 0.54, 0.22), szyba, 4.45, 2.3, s * 1.62); for (const y of [2.02, 2.58]) d(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 6), czar, 4.5, y, s * 1.42, [Math.PI / 2, 0, 0]); // lusterka na ramionach
    for (const x of [1.45, 0.3, -3.35]) { d(new THREE.BoxGeometry(0.98, 1.0, 0.03), szary, x, 2.5, s * 1.236); for (let i = 0; i < 9; i++) d(new THREE.BoxGeometry(0.96, 0.018, 0.02), ciem, x, 2.06 + i * 0.11, s * 1.256); d(new THREE.BoxGeometry(0.3, 0.045, 0.05), czar, x, 2.02, s * 1.27); } // żaluzje skrytek
    d(new THREE.CylinderGeometry(0.03, 0.03, 5.7, 8), szary, -1.0, 3.42, s * 1.05, [0, 0, Math.PI / 2]); for (const x of [-3.7, -2.0, -0.3, 1.4]) d(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 6), szary, x, 3.3, s * 1.05); // poręcz dachu
    d(new THREE.BoxGeometry(0.03, 0.34, 0.3), ciem, 4.945, 0.95, s * 0.92); d(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 16), lampa, 4.975, 1.02, s * 0.92, [0, 0, Math.PI / 2]); d(new THREE.BoxGeometry(0.04, 0.07, 0.2), bursz, 4.975, 0.83, s * 0.92); // światła przednie
    d(new THREE.BoxGeometry(0.04, 0.34, 0.16), czerw, -4.18, 1.2, s * 1.02); for (const x of [2.0, -0.4, -2.2, -3.9]) d(new THREE.BoxGeometry(0.1, 0.05, 0.03), bursz, x, 1.42, s * 1.262); d(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 14), lampa, 4.2, 3.02, s * 0.75, [0, 0, Math.PI / 2]); // światła tylne, obrysowe, szperacze
    d(new THREE.BoxGeometry(3.0, 0.5, 0.06), ciem, 0.95, 0.72, s * 1.16); } // osłona między osiami
  for (let i = 0; i < 6; i++) d(new THREE.BoxGeometry(0.04, 0.035, 0.5), szary, -4.2, 1.3 + i * 0.32, 0.55); for (const q of [0.3, 0.8]) d(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 6), szary, -4.2, 2.2, q); // drabinka z tyłu
  d(new THREE.CylinderGeometry(0.75, 0.85, 0.1, 20), ciem, 1.5, 3.25, 0); // podest działek
  // jedna siatka na materiał: cały pojazd to kilkanaście rysowań zamiast kilkuset
  { const wg = new Map<THREE.Material, THREE.BufferGeometry[]>(), stare = g.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh && !((o as THREE.Mesh).material as THREE.MeshStandardMaterial).map); for (const o of stare) { o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const n of Object.keys(q.attributes)) if (n !== "position" && n !== "normal") q.deleteAttribute(n); const l = wg.get(o.material as THREE.Material) ?? []; l.push(q); wg.set(o.material as THREE.Material, l); o.geometry.dispose(); g.remove(o); }
    for (const [m, l] of wg) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = true; o.receiveShadow = true; g.add(o); for (const x of l) x.dispose(); } }
  const cien = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 4.6), new THREE.MeshBasicMaterial({ map: teksturaKola("rgba(0,0,0,0.85)", "rgba(0,0,0,0.6)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); cien.rotation.x = -Math.PI / 2; cien.position.set(0.3, 0.025, 0); g.add(cien); // cień pod podwoziem — także pod dachem trybuny
  const wieza = dzialko(), dr = dzialko(); for (const x of [wieza, dr]) x.scale.setScalar(1.35); wieza.position.set(1.5, 3.3, 0.55); dr.position.set(1.5, 3.3, -0.6); dr.rotation.y = 0.15; g.add(wieza, dr); return { obj: g, wieza };
}

/** Kukła: wypchany worek w barwach rywala, bez twarzy, ze zwisającymi kończynami, zatknięta na kiju. */
function kuklaSzmaciana(barwy: [string, string]): THREE.Group {
  const g = new THREE.Group(), T = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }), jut = T("#b79f72"), kosz = T(barwy[0]), dod = T(barwy[1]), spod = T("#4a4d55"), sznur = T("#6b5836"), los = (i: number) => { const x = Math.sin(i * 53.1) * 43758.5; return x - Math.floor(x); };
  const worek = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, rz = 0, zi = 1) => { const b = new THREE.CapsuleGeometry(r, h, 6, 16), P = b.getAttribute("position"); for (let i = 0; i < P.count; i++) { const n = 1 + Math.sin(P.getY(i) * 19 + zi * 3 + P.getX(i) * 14) * 0.06 + (los(i + zi) - 0.5) * 0.03; P.setX(i, P.getX(i) * n); P.setZ(i, P.getZ(i) * n); } b.computeVertexNormals(); const o = new THREE.Mesh(b, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
  worek(0.2, 0.42, kosz, 0, 1.3, 0, 0.05, 1); const pas = new THREE.Mesh(new THREE.CylinderGeometry(0.213, 0.213, 0.12, 18), dod); pas.position.y = 1.34; pas.rotation.z = 0.05; g.add(pas); const gl = worek(0.125, 0.06, jut, 0.05, 1.84, 0.02, -0.3, 2); gl.scale.set(1, 1.05, 0.95);
  const obr = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 16), sznur); obr.rotation.x = Math.PI / 2; obr.position.set(0.02, 1.67, 0); g.add(obr);
  worek(0.065, 0.42, kosz, -0.3, 1.22, 0.03, -0.32, 3); worek(0.065, 0.42, kosz, 0.31, 1.24, -0.02, 0.24, 4); worek(0.085, 0.52, spod, -0.12, 0.68, 0, -0.06, 5); worek(0.085, 0.5, spod, 0.13, 0.7, 0.03, 0.12, 6);
  for (const [x, y] of [[-0.42, 0.93], [0.41, 0.95], [-0.14, 0.32], [0.18, 0.36]]) for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.14, 4), jut); s.position.set(x + (los(i) - 0.5) * 0.08, y - 0.03, (los(i + 9) - 0.5) * 0.08); s.rotation.set((los(i + 3) - 0.5) * 0.7, 0, (los(i + 6) - 0.5) * 0.7); g.add(s); } // słoma
  const kij = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 2.9, 8), T("#7a5c38")); kij.position.set(0, 0.35, -0.2); g.add(kij); return g;
}

export function akcjeKibicow(k: KontekstOtoczenia, root: THREE.Object3D, d: DaneMeczu, uFlagi: { value: number }): AkcjeKibicow {
  const { s, m } = k, { DL, SZ, pusto, derby, widzowie, lekki, obrysMlyna, idM, zg } = d;
  const grupa = new THREE.Group(); grupa.name = "akcjeKibicow"; root.add(grupa);
  const domKit = { baza: "#c8102e", dodatek: "#ffffff" }, stroje = (() => { try { return dobierzStroje(d.kd, d.kg, m.moja === "gosc" ? "gosc" : "dom"); } catch { return undefined; } })();
  const kit = (x: Sektor) => (x === "gosci" ? stroje?.gosc.pole : stroje?.dom.pole) ?? domKit;
  const wOs: WarunkiOsoby = { grupa: d.uefa ? "uefa" : d.otoP.grupa, ...((k.pogoda === "snieg" || k.pogoda === "deszcz") ? { opad: k.pogoda } : {}) } as WarunkiOsoby;
  const flaga = (x: Sektor, w: number) => flagaKibicow(uFlagi, m.kultura?.[x === "gosci" ? "gosc" : "dom"].flagi[0]?.tekst ?? "", kit(x).baza, kit(x).dodatek, w);
  const ogl = { lekka: lekki, lod: 0 as const };

  // —— pirotechnicy: ultrasi gospodarzy (stali), peleryna, kominiarka z ubioru osoby, raca w górze ——
  const pirotechnicy: { p: Postac; raca: SrodekWDloni; /** co drugi może trzymać świecę dymną albo stroboskop */ inne?: { dym: SrodekWDloni; strob: SrodekWDloni }; trzyma?: SrodekWDloni; x: number; y: number; z: number; bok: boolean }[] = [], ziarno = [...idM].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7); /** cała grupa w białych kombinezonach: duży młyn, wybrane mecze (z ziarna pary — ten sam mecz zawsze tak samo; MODEL) */
  const kombinezony = (m.kultura?.dom.pirotechnika ?? 0) > 0.5 && ziarno % 3 === 0 /* większa grupa z bliska */ || (globalThis as { __kombinezony?: boolean }).__kombinezony === true; let maskiT = 0, moc = 0, wersjaRac = -1;
  const kolKomb = kombinezonGrupy(m.kultura?.dom.pirotechnika ?? 0, ziarno) ?? (kombinezony ? "#e9ebec" : undefined); // PK40: wszyscy z racami — z bliska i w tłumie — ubrani tak samo
  // świece dymne: 3 w dłoniach + 3 na betonie przed grupą; stroboskopy: w dłoniach i rozsiane po młynie
  const BARWA_DYMU = kit("gospodarzy").baza, dym = dymSektora(6, lekki, !!k.noc), blyski = blyskiSektora(lekki ? 24 : 60), wyl = new THREE.Vector3(), wsrod = raceWsrodKibicow(k.stadion, 64, kolKomb); grupa.add(dym.obj, blyski.obj, wsrod.obj); let mocS = 0, dymUst = false, pali0 = false, blyskUst = false, srodkiOst: { dym?: string; stroboskopy?: boolean } | undefined;
  const zbudujPirotechnika = (i: number) => { const os = postacSwiata(s, m.dom.klubId, "ultras", i, { rola: "kibic", kontekst: idM, nr: 100 + i, osoba: `piro-${idM}-${i}` });
    const p = zamaskowany(os.osoba ?? `piro-${idM}-${i}`, i, ziarno, wOs, { dna: os.dna, budowa: os.budowa, seed: 700 + i, lekka: lekki, ...(kolKomb ? { maska: 4 as const, kombinezon: kolKomb } : {}) }), raca = srodekRaca(i); wDlonZacisnieta(p, 0, raca.obj); const inne = i % 2 ? { dym: swiecaDymna(BARWA_DYMU), strob: stroboskop() } : undefined; if (inne) for (const x of [inne.dym, inne.strob]) { wDlonZacisnieta(p, 0, x.obj); x.obj.visible = false; } p.g.traverse((o) => { o.castShadow = false; }); // cienie rzuca tłum; bez tego każda siatka rysowałaby się trzy razy
    pirotechnicy.push({ p, raca, inne, x: 0, y: 0, z: 0, bok: i % 3 === 1 }); }; // do sceny trafiają tylko na czas akcji
  /** miejsca prawdziwych osób z młyna: zamaskowany stoi dokładnie tam, gdzie kibic (ten sam stopień), a jego figura w tłumie na ten czas znika —
   *  „ci sami ludzie się przebrali”. Zwarta grupa przy skupieniu rac; punkt racy (dym) przeniesiony do dłoni. */
  const zdjeci: { im: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }[] = [], _mm = new THREE.Matrix4(), _pp = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const oddajMiejsca = () => { wsrod.zdejmij(); for (const x of zdjeci) { x.im.setMatrixAt(x.i, x.m); x.im.instanceMatrix.needsUpdate = true; } zdjeci.length = 0; };
  /** `n` najbliższych punktu (cx, cy, cz) osób z tłumu: ich miejsca, a figury w tłumie (bryła i sylwetka) znikają do `oddajMiejsca` */
  const wezMiejsca = (n: number, waga: (x: number, y: number, z: number) => number): { x: number; y: number; z: number }[] => { oddajMiejsca(); const siatki: THREE.InstancedMesh[] = [], kand: { d: number; x: number; y: number; z: number }[] = [];
    k.stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (im.isInstancedMesh && /^kibice(3d)?:/.test(im.name)) siatki.push(im); });
    for (const im of siatki) { if (!im.name.startsWith("kibice:")) continue; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, _mm); _pp.setFromMatrixPosition(_mm); const d = waga(_pp.x, _pp.y, _pp.z); if (d < 9) kand.push({ d, x: _pp.x, y: _pp.y, z: _pp.z }); } }
    kand.sort((p, q) => p.d - q.d); kand.length = Math.min(kand.length, n);
    for (const im of siatki) { let zm = false; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, _mm); _pp.setFromMatrixPosition(_mm); if (!kand.some((c) => Math.abs(c.x - _pp.x) < 0.02 && Math.abs(c.z - _pp.z) < 0.02 && Math.abs(c.y - _pp.y) < 0.02)) continue; zdjeci.push({ im, i, m: _mm.clone() }); im.setMatrixAt(i, ZERO); zm = true; } if (zm) im.instanceMatrix.needsUpdate = true; }
    return kand; };
  const rozstaw = (race: THREE.BufferAttribute) => { const n = pirotechnicy.length, cx = race.getX(0), cz = race.getZ(0), cy = race.getY(0) - 1.6, zaB = Math.abs(cx) > DL / 2, kand = wezMiejsca(n, (x, y, z) => Math.hypot((x - cx) * (zaB ? 1.6 : 0.55), (z - cz) * (zaB ? 0.55 : 1.6), (y - cy) * 1.4));
    const zaj = new Set<number>(); pirotechnicy.forEach((q, i) => { const c = kand[i]; if (c) { q.x = c.x; q.y = c.y - 0.5; q.z = c.z; } else { q.x = cx; q.y = Math.max(1.2, cy); q.z = cz + (i - n / 2) * 0.6; } const wz = Math.abs(q.x) > DL / 2, j = (i * 7 + 3) % race.count; zaj.add(j); race.setXYZ(j, q.x + (q.bok && !wz ? 0.7 : 0), q.y + (q.bok ? 1.75 : 2.25), q.z + (q.bok && wz ? 0.7 : 0)); });
    wsrod.rozstaw(race, zaj, pirotechnicy, !!srodkiOst?.dym, kolKomb ? 14 : 0); race.needsUpdate = true; wersjaRac = race.version; };
  /** wyrwane krzesełka pod murem trybuny w czasie zadymy */
  let krzesla: THREE.Group | undefined; const srAw = new THREE.Vector3();
  const rozstawAwanture = (x0: number, sg: number) => { const zM = SZ / 2 + 6, kand = wezMiejsca(pirotechnicy.length, (x, y, z) => (Math.sign(z) !== sg || Math.abs(z) < zM - 1 ? 99 : Math.hypot((x - x0) * 0.6, (Math.abs(z) - zM) * 1.5, (y - 1.4) * 1.5))); srAw.set(0, 0, 0);
    pirotechnicy.forEach((q, i) => { const c = kand[i]; if (c) { q.x = c.x; q.y = c.y - 0.5; q.z = c.z; } else { q.x = x0 + (i - pirotechnicy.length / 2) * 0.8; q.y = 1; q.z = sg * (zM + 1); } srAw.x += q.x / pirotechnicy.length; srAw.y += (q.y + 1) / pirotechnicy.length; srAw.z += q.z / pirotechnicy.length; });
    if (!krzesla) { krzesla = new THREE.Group(); krzesla.name = "wyrwaneKrzesla"; const m = new THREE.MeshLambertMaterial({ color: kit("gospodarzy").baza }), g1 = new THREE.BoxGeometry(0.42, 0.04, 0.4), g2 = new THREE.BoxGeometry(0.42, 0.4, 0.04).translate(0, 0.2, -0.19); for (let i = 0; i < 9; i++) { const o = new THREE.Group(); o.add(new THREE.Mesh(g1, m), new THREE.Mesh(g2, m)); const l = (q: number) => { const v = Math.sin(i * 47.3 + q * 13.1) * 43758.5; return v - Math.floor(v); }; o.position.set((l(1) - 0.5) * 9, 0.12, (l(2) - 0.5) * 1.6); o.rotation.set((l(3) - 0.5) * 2.6, l(4) * 6, (l(5) - 0.5) * 2.2); krzesla.add(o); } }
    krzesla.position.set(srAw.x, 0, sg * (SZ / 2 + 4.6)); grupa.add(krzesla); };

  // —— akcje specjalne: dach trybuny, dron z flagą, balony, płonąca kukła ——
  const efekty: Efekt[] = [], grupy: { g: THREE.Object3D; do: number }[] = [], piroM = pirotechnikaMurawy(lekki, !!k.noc); grupa.add(piroM.grupa); let piroCisza = 0, przewin = 0, przewinP = 0; const uchoP = new THREE.Vector3();
  // SW5: skoczek — postać powstaje dopiero przy starcie
  const pilotP = pusto ? null : planPilota(ziarno, { poziom: d.kd.poziom ?? 5, widzowie, opad: !!wOs.opad, noc: !!k.noc }), pilot = pilot3d({ ziarno, barwy: [kit("gospodarzy").baza, kit("gospodarzy").dodatek, kit("gospodarzy").baza], cel: new THREE.Vector3((ziarno % 21) - 10, 0, -(SZ / 2 + 2.4)), wyjscie: new THREE.Vector3((ziarno % 2 ? 1 : -1) * (DL / 2 + 1.5), 0, -(SZ / 2 + 2.6)),
    osoba: () => osobaPilota(`pilot-${idM}`, wOs, { dna: dnaTla("kibic", idM, 1201), budowa: osobaTla("kibic", idM, 1201).budowa, lekka: lekki, kolor: ["#27406e", "#3a3d44", "#7c2f2a", "#2e5b46"][ziarno % 4], kask: ["#e8e9ea", "#c9372c", "#1d2024"][ziarno % 3] })}); grupa.add(pilot.grupa); let pilotByl = false;
  /** SW4: rzut z sektora — zestaw i miejsca z ziarna meczu i minuty */ let wysokoC: { x: number; y: number; z: number; co: string }[] | null = null; /** dachy ławek (promień w dół na środek wiaty) i schody między sektorami (przerwa w rzędzie osób ≥ 1,6 m, czyli nikogo bliżej niż 0,8 m) — raz na mecz */ const miejscaWysoko = () => { if (wysokoC) return wysokoC; const wyn: { x: number; y: number; z: number; co: string }[] = [], lu: THREE.Vector3[] = [], rz = new Map<string, number[]>(), M = new THREE.Matrix4(), P = new THREE.Vector3(), rc = new THREE.Raycaster(), b = new THREE.Box3(), dol = new THREE.Vector3(0, -1, 0); k.stadion.updateMatrixWorld(true);
    k.stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (im.isInstancedMesh && /^kibice:/.test(im.name)) { for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M); P.setFromMatrixPosition(M).applyMatrix4(im.matrixWorld); lu.push(P.clone()); if (Math.abs(P.x) < DL / 2 + 4 || P.y > 7 || P.y < 2.2) continue; const kl = `${P.x.toFixed(1)}|${P.y.toFixed(1)}`, l = rz.get(kl); if (l) l.push(P.z); else rz.set(kl, [P.z]); } } });
    let szczyt: THREE.Object3D = k.stadion; while (szczyt.parent) szczyt = szczyt.parent; szczyt.traverse((o) => { const mt = (o as THREE.Mesh).material as THREE.Material | undefined; if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && [o.name, mt?.name, o.parent?.name].includes("lawka-rezerwowych")) { b.setFromObject(o); for (const u of [0.35, 0.65]) { rc.set(P.set(b.min.x + (b.max.x - b.min.x) * u, b.max.y + 1, (b.min.z + b.max.z) / 2), dol); let y = b.max.y; try { y = rc.intersectObject(o, false)[0]?.point.y ?? y; } catch { /* — */ } if (y > 1.5) wyn.push({ x: P.x, y, z: P.z, co: "dach ławki" }); } } });
    for (const [kl, l] of rz) { const [x, y] = kl.split("|").map(Number); l.sort((p, q) => p - q); for (let i = 1; i < l.length; i++) { const g = l[i] - l[i - 1]; const zs = (l[i] + l[i - 1]) / 2; if (g >= 1.6 && g < 3.2 && !lu.some((q) => Math.hypot(q.x - x, q.z - zs) < 0.78 && Math.abs(q.y - y) < 1.6) /* żaden widz z żadnej siatki nie stoi bliżej */) wyn.push({ x, y: y - 0.54, z: (l[i] + l[i - 1]) / 2, co: "schody sektora" }); } } return (wysokoC = wyn); };
  const rzucPiro = (sektor: Sektor, min: number, tylko?: RodzajPiro[]) => { const kl = kit(sektor), g = sektor === "gosci", s = { x: g ? zg * (DL / 2 + 9) : -(DL / 2 + 9), y: 3.6, z: g ? -SZ / 2 + 8 : 0 }, l = planPiro(ziarno + min * 131 + (g ? 7 : 0), { sektor: s, DL, SZ, barwy: [kl.baza, kl.dodatek], bogata: m.kultura?.[g ? "gosc" : "dom"]?.pirotechnika ?? 0.5, wysoko: miejscaWysoko().filter((q) => Math.abs(q.x - s.x) < 62) }); if (tylko) tylko.forEach((r, i) => { if (l[i]) l[i].rodzaj = r; else l.push({ ...l[i % l.length], rodzaj: r, cel: l[i % l.length].cel.clone().add(new THREE.Vector3(2 + i, 0, 1.5 * i)), za: i }); }); piroM.start(l); piroCisza = 5; };
  const usunGrupe = (g: THREE.Object3D) => { for (let i = efekty.length - 1; i >= 0; i--) if (efekty[i].g === g) efekty.splice(i, 1); g.removeFromParent(); try { zwolnijScene(g); } catch { /* — */ } };
  let awanturaT = 0, ostWiz = m.wizualTeraz ? m.wizualTeraz.typ + m.wizualTeraz.min : "", ostTrans = m.transparentTeraz ? m.transparentTeraz.tekst + m.transparentTeraz.min : "", czas = 0, zapalRace = 0;
  /** wysokość dachu trybuny w tym miejscu (dawniej stałe 15 m — na wyższych stadionach wypadało na górnym poziomie, nie na dachu) */
  const dachY = (x: number, z: number): number => { const r = new THREE.Raycaster(new THREE.Vector3(x, 120, z), new THREE.Vector3(0, -1, 0)), l: THREE.Object3D[] = []; k.stadion.traverse((c) => { const q = c as THREE.InstancedMesh; if (q.isMesh && !q.isInstancedMesh && q.visible) l.push(q); }); k.stadion.updateMatrixWorld(true); const t = r.intersectObjects(l, false)[0]; return t ? t.point.y : 15; };
  const pokazWizual = (typ: string, sektor: Sektor, mL: MeczLive) => {
    const kol = kit(sektor), zS = sektor === "gosci" ? -SZ / 2 - 10 : SZ / 2 + 12, xS = sektor === "gosci" ? zg * (DL / 2 - 8) : -6, g = new THREE.Group(), barwy = [kol.baza, kol.dodatek] as [string, string], los = (i: number) => { const x = Math.sin(i * 127.1 + mL.min * 3.7) * 43758.5453; return x - Math.floor(x); };
    if (typ === "dach") { const yD = dachY(xS, zS + Math.sign(zS) * 6); for (let i = 0; i < 6; i++) { const p = postacOsoby("kibic", `dach-${idM}-${sektor}-${i}`, { ...wOs, barwy }, { dna: dnaTla("kibic", idM, 900 + i), seed: 900 + i, ...ogl } as never, false); p.g.position.set(xS - 5 + i * 1.6, yD, zS + Math.sign(zS) * 6); g.add(p.g); efekty.push({ obj: p.g, t: 0, typ: "postac", g, p, y: yD }); }
      const fl = flaga(sektor, 7); fl.position.set(xS, yD + 2.6, zS + Math.sign(zS) * 6); g.add(fl); }
    if (typ === "dron") { const q = new THREE.Group(), kor = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.5 }), b = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.26, 4, 10).rotateX(Math.PI / 2), kor); q.add(b);
      for (const [x, z] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.01, 20), new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.35 })); r.position.set(x, 0.1, z); q.add(r);
        const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.57, 8), kor); ra.rotation.set(Math.PI / 2, 0, -Math.atan2(x, z)); ra.position.set(x / 2, 0.03, z / 2); q.add(ra); }
      const fl = flaga(sektor, 3); fl.position.y = -1.2; q.add(fl); q.position.set(0, 9, 0); g.add(q); efekty.push({ obj: q, t: 0, typ: "dron", g, y: 9 }); }
    if (typ === "balony") { const geo = new THREE.SphereGeometry(0.5, 18, 14), P = geo.getAttribute("position"); for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { const f = 1 + P.getY(i) * 0.35; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); P.setY(i, P.getY(i) * 1.2); } geo.computeVertexNormals();
      const mat = [kol.dodatek, kol.baza].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28 })); for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(geo, mat[i % 2]); b.position.set(xS - 6 + los(i) * 12, 4 + los(i + 40) * 2, zS); g.add(b); efekty.push({ obj: b, t: los(i + 80), typ: "balon", g, y: 0 }); } }
    if (typ === "kukla") { const r = kit(sektor === "gosci" ? "gospodarzy" : "gosci"), kk = kuklaSzmaciana([r.baza, r.dodatek]); kk.position.set(xS, 5.2, zS); g.add(kk); // w barwach rywala, na kiju nad głowami
      const o = new THREE.Group(), tx = teksturaKola("rgba(255,244,200,1)", "rgba(255,130,20,0.75)", "rgba(200,30,0,0)"), dm = teksturaKola("rgba(70,68,66,0.5)", "rgba(60,58,57,0.3)", "rgba(50,50,50,0)");
      for (let i = 0; i < 11; i++) { const u = i / 10, f = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0.75 - u * 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set((los(i) - 0.5) * 0.45 * (1 - u * 0.5), u * 0.85, 0.12); f.scale.set(0.34 - u * 0.2, 0.55 - u * 0.25, 1); o.add(f); }
      for (let i = 0; i < 9; i++) { const u = i / 8, f = new THREE.Sprite(new THREE.SpriteMaterial({ map: dm, transparent: true, opacity: 0.5 * (1 - u * 0.7), depthWrite: false })); f.position.set((los(i + 20) - 0.5) * 0.5 + u * 0.9, 1.1 + u * 2.6, -0.1); f.scale.setScalar(0.6 + u * 1.3); o.add(f); }
      o.position.set(xS, 5.4, zS + 0.1); g.add(o); efekty.push({ obj: o, t: 0, typ: "ogien", g, y: 5.4 }); }
    if (typ === "pirotechnika") { zapalRace = 9; if (/murawę/.test(mL.komentarz.find((c) => c.typ === "kibice")?.tekst ?? "")) rzucPiro(sektor, mL.min); } // raca na murawie: gra przerwana (silnik: przerwaRac)
    grupa.add(g); grupy.push({ g, do: czas + 30 });
  };

  /** mur pod sektorem gości za bramką (x lica i środek z): prosty odcinek bez przejść; brak na małych obiektach */
  let mur: { x: number; z: number } | null | undefined;
  const murGosci = (): { x: number; z: number } | null => { if (mur !== undefined) return mur; mur = null;
    const siatki: THREE.Mesh[] = []; k.stadion.updateMatrixWorld(true); k.stadion.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && !(q as unknown as THREE.InstancedMesh).isInstancedMesh && q.visible && !/plotn|flag|reklam|LED/i.test(q.name)) siatki.push(q); });
    const r = new THREE.Raycaster(); for (const z of [-SZ / 2 + 12, -SZ / 2 + 14, -SZ / 2 + 17]) { const x = [0.5, 0.95].map((y) => [-4, 0, 4].map((dz) => { r.set(new THREE.Vector3(zg * (DL / 2 + 5.2), y, z + dz), new THREE.Vector3(zg, 0, 0)); r.far = 12; return r.intersectObjects(siatki, false)[0]?.point.x ?? NaN; })).flat(); if (x.every(Number.isFinite) && Math.max(...x) - Math.min(...x) < 0.25) { mur = { x: zg > 0 ? Math.min(...x) : Math.max(...x), z }; break; } }
    return mur; };

  // —— transparent wieszany na trybunie sektora ——
  let transparent: THREE.Mesh | undefined, transT = 0, klTr = 0;
  const zdejmijTransparent = () => { if (!transparent) return; if (trzymaja.length) pozaTrzymania(k.stadion, trzymaja, false); trzymaja = []; transparent.removeFromParent(); transparent.geometry.dispose(); const tm = transparent.material as THREE.MeshBasicMaterial; tm.map?.dispose(); tm.dispose(); transparent = undefined; };
  if (!fontyFlagGotowe()) void wczytajFontyFlag();
  /** 2.4.0: płótno z materiału — fałdy między trzymającymi je osobami, zwisające rogi, lekki ruch na wietrze; rozwijane od środka i zwijane */
  let plotnoW = 30, plotnoH = 3.6, plotnoP: Float32Array | undefined, trzymaja: { x: number; y: number; z: number }[] = [];
  const falujPlotno = (cz: number) => { if (!transparent || !plotnoP) return; const P = transparent.geometry.getAttribute("position") as THREE.BufferAttribute, roz = Math.min(1, (25 - transT) / 1.8, transT / 1.6), zw = Math.max(0.03, roz * roz * (3 - 2 * roz)), krok = plotnoH > 2 ? 1.5 : 1.05;
    for (let i = 0; i < P.count; i++) { const x = plotnoP[i * 2], y = plotnoP[i * 2 + 1], u = y / plotnoH + 0.5 /* 0 dół, 1 góra */, mie = Math.abs(Math.sin((x / krok) * Math.PI)) /* 0 przy dłoni, 1 w połowie między dłońmi */, brzeg = Math.max(0, Math.abs(x) / (plotnoW / 2) - 0.93) / 0.07;
      const fala = Math.sin(x * 1.7 + cz * 1.9) * 0.035 + Math.sin(x * 4.1 - cz * 2.6 + y * 1.5) * 0.02, fald = Math.sin((x / krok) * Math.PI * 1.7 + Math.sin(x * 0.9) * 1.6) * (plotnoH > 2 ? 0.035 : 0.014) * (0.35 + 0.65 * (1 - u));
      P.setXYZ(i, x * zw, y - (mie * 0.09 * u + brzeg * brzeg * 0.12 * u) * plotnoH * 0.55 - mie * 0.03 * plotnoH * (1 - u), fald + fala * (0.5 + 0.5 * (1 - u)) + mie * 0.06 * plotnoH * (0.3 + 0.7 * (1 - u)) + (1 - zw) * Math.sin(x * 9) * 0.12); }
    P.needsUpdate = true; transparent.geometry.computeVertexNormals(); };
  /** napis malowany ręcznie: litery każda trochę inaczej ustawiona, trzy kroje, kolory klubu; tło i układ z ziarna tekstu */
  const malujTransparent = (g: CanvasRenderingContext2D, tekst: string, sektor: Sektor, W: number, H: number) => { const tt = tekstZAliasami(tekst), zi = [...tt].reduce((q, c) => (q * 33 + c.charCodeAt(0)) >>> 0, 17), los = (i: number) => { const x = Math.sin(i * 57.31 + (zi % 9973)) * 43758.5453; return x - Math.floor(x); }, kol = kit(sektor), jas = (h: string) => { const c = new THREE.Color(h); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11; };
    const ciemny = jas(kol.baza) < jas(kol.dodatek) ? kol.baza : kol.dodatek, jasny = jas(kol.baza) < jas(kol.dodatek) ? kol.dodatek : kol.baza, odwr = los(1) < 0.3 && jas(ciemny) < 0.25, tlo = odwr ? ciemny : "#f1ede1", farba = odwr ? (jas(jasny) > 0.35 ? jasny : "#f6f3ea") : jas(ciemny) < 0.35 ? ciemny : "#16171a";
    g.fillStyle = tlo; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,50,35,${0.015 + los(i + 90) * 0.03})`; g.beginPath(); g.ellipse(los(i + 40) * W, los(i + 60) * H, 20 + los(i) * 90, 8 + los(i + 7) * 30, los(i + 3) * 3, 0, 7); g.fill(); } // zabrudzenia i zacieki
    const gotowe = fontyFlagGotowe(), kroje = gotowe ? ["'FlagaPedzel', cursive", "'FlagaPedzel', cursive", "900 Arial Narrow"] : ["900 Arial"], kr = Math.floor(los(2) * kroje.length), kroj = (n: number) => (kroje[kr].startsWith("900") ? `900 ${n}px ${kroje[kr].slice(4)}, Arial, sans-serif` : `${n}px ${kroje[kr]}`); let px = Math.round(H * 0.66); g.font = kroj(px); while (g.measureText(tt).width > W * 0.93 && px > 26) { px -= 2; g.font = kroj(px); }
    g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; let x = (W - g.measureText(tt).width) / 2, i = 0; for (const c of tt) { const w = g.measureText(c).width; g.save(); g.translate(x + w / 2, H * 0.52 + (los(i + 200) - 0.5) * px * 0.1); g.rotate((los(i + 300) - 0.5) * 0.075); const s = 0.95 + los(i + 400) * 0.1; g.scale(s, s); if (!odwr && kol.dodatek !== farba && jas(kol.dodatek) < 0.7) { g.strokeStyle = kol.dodatek; g.lineWidth = px * 0.1; g.strokeText(c, -w / 2, 0); } g.fillStyle = farba; g.globalAlpha = 0.93; g.fillText(c, -w / 2, 0); g.restore(); if (los(i + 500) < 0.12 && c !== " ") { g.fillStyle = farba; g.fillRect(x + w * 0.4, H * 0.52 + px * 0.3, 2.5, 6 + los(i + 600) * H * 0.14); } x += w; i++; } };
  if (!fontyFlagGotowe()) void wczytajFontyFlag();
  const pokazTransparent = (tekst: string, sektor: Sektor) => {
    zdejmijTransparent(); const gosc = sektor === "gosci", mg = gosc ? murGosci() : null; plotnoW = gosc ? 13 : 30; plotnoH = gosc ? 1.7 : 3.2; const c = document.createElement("canvas"); c.width = gosc ? 1408 : 1536; c.height = 172; malujTransparent(c.getContext("2d")!, tekst, sektor, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(plotnoW, plotnoH, gosc ? 90 : 150, 8), P = geo.getAttribute("position"); plotnoP = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { plotnoP[i * 2] = P.getX(i); plotnoP[i * 2 + 1] = P.getY(i); }
    transparent = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k.noc ? 0.2 : 0.42 })); transparent.name = "transparentKibicow"; transparent.frustumCulled = false; czytelnaZObuStron(transparent.material as THREE.Material);
    const ob = gosc ? undefined : obrysMlyna(); // gospodarze: w młynie (pierwsze rzędy), przodem do boiska
    if (mg) { transparent.position.set(mg.x + 0.1 * zg, 2.72, -SZ / 2 + 7.6); transparent.rotation.y = (-zg * Math.PI) / 2; } /* goście: przed pierwszym rzędem swojego sektora, górny brzeg w dłoniach */ else if (gosc) transparent.position.set(zg * (DL / 2 - 7), 3.0, -SZ / 2 - 5.45); else if (ob) ulozNaTrybunie(transparent, ob, plotnoW, plotnoH, DL, SZ, 0.0); else { transparent.position.set(-6, 4.2, -SZ / 2 - 9); transparent.rotation.x = -0.4; }
    grupa.add(transparent); transT = 25; falujPlotno(czas); transparent.updateMatrixWorld(true);
    // osoby tuż za górnym brzegiem trzymają płótno w wyciągniętych rękach
    { const odw = transparent.matrixWorld.clone().invert(), q = new THREE.Vector3(), M4 = new THREE.Matrix4(), l: { x: number; y: number; z: number }[] = []; k.stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice:")) return; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M4); q.setFromMatrixPosition(M4); const s = { x: q.x, y: q.y, z: q.z }; q.applyMatrix4(odw); if (Math.abs(q.x) < plotnoW / 2 && q.z < 0.3 && q.z > -1.9 && Math.abs(q.y - (gosc ? -0.5 : plotnoH / 2)) < 0.9) l.push(s); } }); trzymaja = l; if (l.length) pozaTrzymania(k.stadion, l, true); }
  };

  // —— armatka wodna: mecze podwyższonego ryzyka (derby, kosa kibiców) — stoi w gotowości od początku; użyta przy poważnej zadymie ——
  let armatka: THREE.Group | undefined, wieza: THREE.Group | undefined, strumien: THREE.Group | undefined, armatkaT = 0, wSrodku: { x: number; z: number; ry: number } | undefined, naZewn: { x: number; z: number; ry: number } | undefined, jestWSrodku: boolean | undefined;
  const ustawPojazd = (wSr: boolean) => { if (!armatka || !naZewn || !wSrodku || jestWSrodku === wSr) return; jestWSrodku = wSr; const q = wSr ? wSrodku : naZewn; armatka.position.set(q.x, 0, q.z); armatka.rotation.y = q.ry; };
  const zbudujArmatke = () => { if (!(m.bezp?.polewaczka ?? derby) || pusto || widzowie <= 0) return;
    armatka = new THREE.Group(); armatka.name = "armatkaWodna"; const pz = pojazdArmatki(); armatka.add(pz.obj); wieza = pz.wieza;
    strumien = strumienWody(); strumien.visible = false; wieza.add(strumien);
    armatka.position.set(zg * (DL / 2 + 12), 0, -SZ / 2 - 17); armatka.rotation.y = zg * Math.PI * 0.85; grupa.add(armatka);
    // duży stadion: dawne miejsce wypada wewnątrz trybuny (w starej scenie armatki nie było tam widać) — stoi w pasie technicznym przy narożniku
    const P = armatka.position, ob = (k.stadion.userData.obrysy as { min: THREE.Vector3; max: THREE.Vector3 }[] | undefined) ?? [];
    if (ob.length < 4 && !ob.some((b) => P.x > b.min.x - 3 && P.x < b.max.x + 3 && P.z > b.min.z - 3 && P.z < b.max.z + 3)) return;
    // zabudowany narożnik: miejsce na płycie na czas zamieszek — za chorągiewką, przodem do sektora gości; obrys auta nie może przecinać muru, band ani schodów
    const siatki: THREE.Mesh[] = [], okolica = new THREE.Box3().setFromPoints([new THREE.Vector3(zg * (DL / 2 - 6), 0.2, -SZ / 2 - 14), new THREE.Vector3(zg * (DL / 2 + 14), 3, -SZ / 2 + 12)]), bx = new THREE.Box3(); let kor: THREE.Object3D = k.stadion; while (kor.parent) kor = kor.parent; kor.updateMatrixWorld(true);
    kor.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh || (q as unknown as THREE.InstancedMesh).isInstancedMesh || (q as unknown as THREE.SkinnedMesh).isSkinnedMesh || !q.visible) return; for (let w: THREE.Object3D | null = q; w; w = w.parent) if (w === armatka) return; if (bx.setFromObject(q).intersectsBox(okolica)) siatki.push(q); });
    const r = new THREE.Raycaster(), A = new THREE.Vector3(), B = new THREE.Vector3(), rog = (x: number, z: number, o: number, u: number, v: number, y: number, cel: THREE.Vector3) => cel.set(x + Math.cos(o) * u + Math.sin(o) * v, y, z - Math.sin(o) * u + Math.cos(o) * v);
    /* miejsca liczone jak przy bramce E; przy sektorze gości W odbite */ const wolne = (x0: number, z: number, o0: number, x = zg * x0, o = zg * o0) => [0.6, 1.8].every((y) => ([[-4.4, -1.4, 5.1, -1.4], [-4.4, 1.4, 5.1, 1.4], [-4.4, -1.4, 5.1, 1.4], [-4.4, 1.4, 5.1, -1.4], [5.1, -1.4, 5.1, 1.4], [-4.4, 1.4, -4.4, -1.4]] as const).every(([u, v, u2, v2]) => [0, 1].every((q) => { rog(x, z, o, q ? u2 : u, q ? v2 : v, y, A); rog(x, z, o, q ? u : u2, q ? v : v2, y, B); r.far = A.distanceTo(B); r.set(A, B.sub(A).normalize()); return !r.intersectObjects(siatki, false).length; })));
    for (const [dx, dz, o] of [[3.2, -3.2, 0.75], [3.8, -1, 0.5], [4.4, -1, 0.5], [2.6, -2.6, 0.75], [4, -4, 0.75], [-1, -4.2, 1]] as const) if (wolne(DL / 2 + dx, -SZ / 2 + dz, o * Math.PI)) { wSrodku = { x: zg * (DL / 2 + dx), z: -SZ / 2 + dz, ry: zg * o * Math.PI }; break; }
    // na co dzień stoi na zewnątrz, za trybuną gości; na płytę wjeżdża dopiero przy zamieszkach (pod stadion „zajeżdża Tajfun”: dziennikbaltycki.pl, derby Trójmiasta;
    // użyta poza obiektem: rzeszow-news.pl, derby Rzeszowa; na murawie III ligi: tvp.info/92349009 — sprawdzone 31.12.2026)
    wSrodku ??= { x: zg * (DL / 2 + 5.4), z: -SZ / 2 + 8.5, ry: (zg * Math.PI) / 2 }; naZewn = { x: Math.max(DL / 2 + 12, ...ob.map((b) => (zg > 0 ? b.max.x : -b.min.x))) + 7, z: -SZ / 2 + 4, ry: Math.PI / 2 }; naZewn.x *= zg; naZewn.ry *= zg; ustawPojazd(false); }; // brak miejsca: czeka za bramą, wjeżdża na czas akcji

  // —— policja konna: na zewnątrz, obok miejsca armatki wodnej ——
  const obK = (k.stadion.userData.obrysy as { min: THREE.Vector3; max: THREE.Vector3 }[] | undefined) ?? [], konni = !pusto && widzowie > 0 && d.otoP.konni ? policjaKonna({ s, klubId: m.dom.klubId, ile: d.otoP.konni, wOs, miejsce: { x: zg * (Math.max(DL / 2 + 12, ...obK.map((b) => (zg > 0 ? b.max.x : -b.min.x))) + 14), z: -SZ / 2 + 4 } }) : null; if (konni) grupa.add(konni.g);

  const vip = !pusto && widzowie > 0 && d.kd.poziom <= 6 ? lozaVip({ s, klubId: m.dom.klubId, stadion: k.stadion, wOs, lekki }) : null; if (vip) grupa.add(vip.g);
  // —— MAS1: maskotka gospodarzy (tylko klub, który ją ma: sklep kibica albo tożsamość klubu) przy linii od strony trybuny, nigdy na polu gry; cieszy się z goli swoich ——
  let maskotka: Maskotka3D | null = null, golM = m.gd;
  // wybór gracza w sklepie kibica → prawdziwa maskotka klubu (data/maskotkiKlubow) → tożsamość klubu założonego przez gracza
  const zbudujMaskotkeKlubu = () => { const wz = MASKOTKI_KLUBOW[d.kd.nazwa], moja = s.mojKlub === m.dom.klubId ? s.sklepKibica?.maskotka : undefined, nazwa = moja ? `${moja.zwierze} ${moja.imie}` : wz?.nazwa ?? (s.mojKlub === m.dom.klubId ? maskotkaKlubu(s) : null) ?? d.kd.tozsamosc?.maskotka; if (!nazwa) return;
    const dna = postacMeczu(s, m.dom.klubId, "maskotka", 0).dna, kl = stroje?.dom.pole, b: [string, string] = [kl?.baza ?? domKit.baza, kl?.dodatek ?? domKit.dodatek], ziarno = [...`${m.dom.klubId}|${nazwa}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const c = typeof document === "undefined" ? null : document.createElement("canvas"), t = c && new THREE.CanvasTexture(c); if (c && t) { c.width = 1024; c.height = 512; const g = c.getContext("2d"); if (g) { g.fillStyle = b[0]; g.fillRect(0, 0, 1024, 512); } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      // koszulka z tego meczu: krój, herb, sponsorzy i duży numer na plecach (12 — „dwunasty zawodnik”: MODEL)
      void (async () => { try { const sm = strojMeczu(s, m as never, m.dom.klubId, { uSiebie: true, data: k.data, derby: derbyMeczu(s, m) }), p = projektZOpcji({ baza: b[0], dodatek: b[1], wzor: (kl?.wzorSvg ?? kl?.wzor ?? "jednolity") as string, spodenki: kl?.spodenki, kolnierz: kl?.kolnierz, herb: sm.herb ?? d.herbDom ?? null, sponsorzy: sponsorzyNaMecz(s, m, 0, sm), numer: 12 }), z = await malujProjekt(p, 512, undefined, { staly: true }); g?.drawImage(z, 0, 0, 1024, 512, 0, 0, 1024, 512); z.width = z.height = 1; t.needsUpdate = true; } catch { /* zostaje gładka koszulka w barwach */ } })(); }
    maskotka = zbudujMaskotke(nazwa, b, { energia: 8 + (dna % 11), humor: 6 + ((dna >>> 5) % 13), ultra: !lekki, ziarno, ...(wz && !moja ? { cechy: wz.cechy, kolory: wz } : {}), ...(t ? { koszulka: { tekstura: t } } : {}), spodenki: kl?.spodenki }); maskotka.g.position.set(-(DL / 2 - 12), 0, SZ / 2 + 2.3); maskotka.g.rotation.y = 0; grupa.add(maskotka.g); };

  // —— PK35: napis sprayem na ścianie sektora gości, namalowany przed meczem derbowym albo podwyższonego ryzyka ——
  const zbudujGraffiti = () => { const tekst = m.graffitiSektora; if (!tekst || pusto) return;
    const traf = murGosci();
    if (!traf) return; const c = document.createElement("canvas"); c.width = 1280; c.height = 180; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const maluj = () => { const g = c.getContext("2d")!, los = (i: number) => { const x = Math.sin(i * 71.3 + ziarno % 977) * 43758.5453; return x - Math.floor(x); }; g.clearRect(0, 0, 1280, 180); let px = 128; const font = () => { g.font = `${px}px ${fontyFlagGotowe() ? "'FlagaPedzel', cursive" : "Arial"}`; }; font(); while (g.measureText(tekst).width > 1200 && px > 40) { px -= 4; font(); }
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const kol = kit("gospodarzy"); g.save(); g.translate(640, 76); g.rotate((los(1) - 0.5) * 0.03); g.shadowColor = kol.baza; g.shadowBlur = 14; g.lineWidth = 20; g.strokeStyle = kol.baza; g.strokeText(tekst, 0, 0); g.shadowBlur = 0; g.lineWidth = 5; g.strokeStyle = "#141414"; g.strokeText(tekst, 0, 0); g.fillStyle = kol.dodatek; g.fillText(tekst, 0, 0); g.restore();
      const w = g.measureText(tekst).width; g.fillStyle = kol.baza; for (let i = 0; i < 14; i++) { const x = 640 - w / 2 + los(i + 5) * w, h = 12 + los(i + 30) * 34; g.fillRect(x, 76 + px * 0.42, 2.5 + los(i + 60) * 2.5, h); } t.needsUpdate = true; }; // zacieki farby
    maluj(); if (!fontyFlagGotowe()) void wczytajFontyFlag().then(maluj);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.29), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k.noc ? 0.12 : 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); o.name = "graffitiSektora"; o.position.set(traf.x - 0.03, 0.8, traf.z); o.rotation.y = -Math.PI / 2; grupa.add(o); };

  // —— wtargnięcie kibica na murawę: biegnie, stewardzi gonią i wyprowadzają ——
  let intruz: Postac | undefined, intruzT = 0, ostInc = (m.incydenty ?? []).length; const cel = new THREE.Vector3(), z0 = new THREE.Vector3();
  const barwyDom = [kit("gospodarzy").baza, kit("gospodarzy").dodatek] as [string, string];
  const zbudujIntruza = () => { intruz = postacOsoby("kibic", `intruz-${idM}`, { ...wOs, barwy: barwyDom }, { dna: dnaTla("kibic", idM, 999), budowa: osobaTla("kibic", idM, 999).budowa, seed: 777, ...ogl } as never, false); intruz.g.name = "intruz"; };

  const kroki = pusto || k.powtorkaAkcji ? [] : [zbudujArmatke, zbudujGraffiti, zbudujIntruza, ...(konni?.kroki ?? []), zbudujMaskotkeKlubu, ...(vip?.kroki ?? []), ...Array.from({ length: lekki ? 4 : kombinezony ? 16 : 8 }, (_, i) => () => zbudujPirotechnika(i))].map((f) => () => { try { f(); } catch { /* bez tej osoby — mecz trwa */ } });
  return {
    kroki,
    klatka({ dt, m: mL, kam, kamera, ludzie, raceT, raceZa, race, srodki }) {
      czas += dt; zapalRace = 0; konni?.klatka(dt, kam, kamera); vip?.klatka(dt, kam, kamera); if (maskotka) { maskotka.aktualizuj(dt, mL.gd > golM); golM = mL.gd; }
      const tr = mL.transparentTeraz; if (tr && tr.tekst + tr.min !== ostTrans) { ostTrans = tr.tekst + tr.min; if (!pusto) pokazTransparent(tr.tekst, tr.sektor); }
      if (transparent) { transT -= dt; if (transT <= 0) zdejmijTransparent(); else if (++klTr % 2 === 0 || transT > 22.5 || transT < 2) falujPlotno(czas); }
      const wz = mL.wizualTeraz; if (wz && wz.typ + wz.min !== ostWiz) { ostWiz = wz.typ + wz.min; if (!pusto) try { pokazWizual(wz.typ, wz.sektor, mL); } catch { /* — */ } }
      for (const e of efekty) { e.t += dt;
        if (e.typ === "dron") e.obj.position.set(Math.sin(e.t * 0.4) * 18, 9 + Math.sin(e.t * 2) * 0.3, Math.cos(e.t * 0.3) * 10);
        else if (e.typ === "balon") e.obj.position.y += dt * (0.8 + (e.t % 1) * 0.6);
        else if (e.typ === "ogien") e.obj.scale.set(1 + Math.sin(e.t * 20) * 0.15, 1 + Math.sin(e.t * 13) * 0.2, 1);
        else if (e.typ === "postac" && e.p) { e.p.poza = "radosc"; e.p.pozaT = 9; animuj(e.p, 0, dt); e.obj.position.y = e.y + Math.abs(Math.sin(e.t * 6)) * 0.3; }
        if (e.p) lodPostaci(e.p, kam, kamera); }
      while (grupy.length && grupy[0].do < czas) usunGrupe(grupy.shift()!.g);
      if (pilotP && !pilotByl && mL.min >= pilotP.min && !mL.koniec && !mL.przerwaRac) { pilotByl = true; if (mL.min <= pilotP.min + 1) pilot.start(pilotP.rodzaj); } if (pilot.aktywny()) { for (; przewinP > 0; przewinP -= 0.05) pilot.klatka(0.05, { t: czas, kam, kamera, podejdz: ludzie.podejdz }); pilot.klatka(dt, { t: czas, kam, kamera, podejdz: ludzie.podejdz }); }
      if (piroM.aktywna()) { piroCisza -= dt; piroM.wolnoGasic(piroCisza <= 0 /* zanim porządkowi wbiegną, sędzia zdąży zatrzymać grę */); } uchoP.copy(kam); const krokP = (d: number) => piroM.krok(d, { podejdz: ludzie.podejdz, dzwiek: (typ, gdzie, sila) => { const od = uchoP.distanceTo(gdzie); setTimeout(() => dzwiekMeczu.zdarzenie(typ, { sila, odleglosc: Math.max(12, od), skad: "boisko" }), (od / 343) * 1000); } }); for (; przewin > 0; przewin -= 0.04) { piroCisza -= 0.04; piroM.wolnoGasic(piroCisza <= 0); krokP(0.04); } krokP(dt); /* huk dochodzi z opóźnieniem zależnym od odległości */
      // incydenty: wtargnięcie i bójka nieopanowana (armatka); zadyma: armatka przy policji i oporze
      const z = mL.zadyma; if (z && !z.koniec && z.armatka && (z.faza === "opor" || z.faza === "policja") && armatkaT <= 0) armatkaT = 6;
      if ((mL.incydenty ?? []).length > ostInc) { const inc = mL.incydenty![mL.incydenty!.length - 1]; ostInc = mL.incydenty!.length; const zSek = inc.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xSek = inc.sektor === "gosci" ? zg * (DL / 2 - 10) : 0;
        if (inc.typ === "wtargniecie" && intruz) { intruzT = inc.opanowany ? 5 : 8; intruz.g.position.set(xSek, 0, Math.sign(zSek) * (SZ / 2 + 2)); grupa.add(intruz.g); }
        if (armatka && !inc.opanowany && inc.typ === "bojka") armatkaT = 7; }
      if (intruz && intruzT > 0) { intruzT -= dt; cel.set(Math.sin(czas * 0.8) * 8, 0, Math.cos(czas * 0.6) * 6); const g = intruz.g; z0.copy(g.position); g.position.lerp(cel, Math.min(1, dt * 0.9)); g.rotation.y = Math.atan2(cel.x - z0.x, cel.z - z0.z); animuj(intruz, 6, dt); lodPostaci(intruz, kam, kamera); ludzie.gonitwa(g.position, dt);
        if (intruzT <= 0) { g.removeFromParent(); ludzie.gonitwa(null, dt); } }
      if (strumien && wieza) { armatkaT = Math.max(0, armatkaT - dt); ustawPojazd(armatkaT > 0 || !!(z?.armatka && !z.koniec && ["policja", "opor", "wycofanie"].includes(z.faza))); strumien.visible = armatkaT > 0; if (armatkaT > 0) { strumien.scale.set(1, 0.9 + Math.abs(Math.sin(czas * 31)) * 0.2, 1); if (awanturaT > 0 && armatka) { armatka.updateMatrixWorld(true); wieza.getWorldPosition(z0); const od = Math.hypot(srAw.x - z0.x, srAw.z - z0.z); wieza.rotation.y = Math.atan2(-(srAw.z - z0.z), srAw.x - z0.x) - armatka.rotation.y + Math.sin(czas * 1.5) * 0.09; strumien.scale.x = Math.min(1.9, od / 15); } else wieza.rotation.y = Math.sin(czas * 1.5) * 0.3; } }
      // zamaskowani: stoją gotowi przed racami, potem race, po zgaśnięciu 4 s i wracają do zwykłych ubrań (znikają pod płótnem / w tłumie)
      const pali = raceT > 0 && raceZa <= 0; if (race && (pali || raceZa > 0 || zapalRace > 0)) maskiT = 4; else maskiT = Math.max(0, maskiT - dt); moc += ((pali ? 1 : 0) - moc) * Math.min(1, dt * (pali ? 3 : 1.2));
      srodkiOst = srodki; const z2 = mL.zadyma, bije = !!z2 && !z2.koniec && ["przepychanki", "starcie", "stewardzi", "policja", "opor", "wycofanie"].includes(z2.faza), maski = maskiT > 0 && !!race && !bije; if (maski && (race!.version !== wersjaRac || (srodki?.dym && !wsrod.dymiace.length && !pali0))) { pali0 = !!srodki?.dym; dymUst = false; rozstaw(race!); } else if (!maski && !bije && zdjeci.length) { oddajMiejsca(); wersjaRac = -1; }
      const wejscie = bije && awanturaT === 0; // przejście z rac do awantury: od razu na miejsce przy płocie
      if (wejscie) rozstawAwanture(z2!.sektor === "gosci" ? zg * (DL / 2 - 10) : 0, z2!.sektor === "gosci" ? -1 : 1); if (!bije && krzesla?.parent) { krzesla.removeFromParent(); wersjaRac = -1; }
      awanturaT = bije ? awanturaT + dt : 0;
      pirotechnicy.forEach((q, i) => { const g = q.p.g; if (!maski && !bije) { if (g.parent) g.removeFromParent(); return; } if (!g.parent) grupa.add(g);
        if (bije) { // awantura w dolnych rzędach: napierają na mur, za którym stoi szereg policji; pod wodą i przy wycofaniu osłaniają głowy i cofają się
          const sg = z2!.sektor === "gosci" ? -1 : 1, cofa = armatkaT > 0 || z2!.faza === "wycofanie", tem = 1.7 + ((i * 37) % 11) * 0.13, pcha = Math.sin(czas * tem + i * 1.7), cof = cofa ? 0.35 : -0.12 * Math.max(0, pcha); q.raca.obj.visible = false;
          g.position.set(q.x + Math.sin(czas * tem * 0.6 + i) * 0.06, q.y, q.z + sg * cof); g.rotation.y = (sg < 0 ? 0 : Math.PI) + Math.sin(i * 3.1) * 0.35; const y = g.position.y; animuj(q.p, 0, dt); g.position.y = y + (cofa ? 0 : Math.max(0, Math.sin(czas * tem * 1.4 + i * 2.3)) * 0.05); lodPostaci(q.p, kam, kamera);
          if (cofa) { gestZgiety(q.p, 0, [-0.35, 0.2, 0.9], [0.5, 0.9, 0.1]); gestZgiety(q.p, 1, [0.35, 0.2, 0.9], [-0.5, 0.9, 0.1]); } else if (i % 3 === 0) gestZgiety(q.p, i % 2 as 0 | 1, [i % 2 ? 0.5 : -0.5, 0.75, 0.35], [0.1, 0.9 + pcha * 0.3, 0.5 + pcha * 0.4]); else { const r = 0.1 + Math.max(0, pcha) * 0.25; gestZgiety(q.p, 0, [-0.3, r, 0.9], [0.05, r + 0.1, 1]); gestZgiety(q.p, 1, [0.3, r, 0.9], [-0.05, r + 0.1, 1]); } return; }
        const wybr = q.inne && srodki?.stroboskopy && (i % 4 === 1 || !srodki.dym) ? q.inne.strob : q.raca; /* barwny dym puszczają osobno ludzie z tłumu, dalej od rac (raceWsrodKibicow) — nie barwi ich światła */ q.trzyma = wybr; q.raca.obj.visible = wybr === q.raca; if (q.inne) { q.inne.dym.obj.visible = wybr === q.inne.dym; q.inne.strob.obj.visible = wybr === q.inne.strob; }
        g.position.set(q.x, q.y, q.z); g.rotation.y = Math.abs(q.x) > DL / 2 ? (q.x < 0 ? Math.PI / 2 : -Math.PI / 2) : q.z > 0 ? Math.PI : 0; animuj(q.p, 0, dt); g.position.y = q.y; lodPostaci(q.p, kam, kamera); 
        if (moc > 0.05 || raceZa > 0 && raceZa < 0.9) gest(q.p, 0, q.bok ? [-1, 0.5 + Math.sin(czas * 1.3 + i) * 0.08, 0.25] : [-0.25, 1, 0.15 + Math.sin(czas * 1.7 + i) * 0.12]); if (wybr === q.raca) q.raca.krok(czas, moc); });
      { const jestDym = maski && !!srodki?.dym, jestS = maski && !!srodki?.stroboskopy; mocS += ((jestS && pali ? 1 : 0) - mocS) * Math.min(1, dt * 1.5);
        if (jestDym && pali && !dymUst) { dymUst = true; let n = 0; const kol = srodki!.dym!; for (const d of wsrod.dymiace) if (n < 6) dym.ustaw(n++, d, kol); for (; n < 6; n++) dym.ustaw(n, wyl.set(0, -60, 0), kol); const l = Math.hypot(pirotechnicy[0].x, pirotechnicy[0].z) || 1; dym.wiatr.set((pirotechnicy[0].x / l) * 0.8, (pirotechnicy[0].z / l) * 0.8 + 0.35); } // dym niesie w głąb trybuny, nie na boisko
        if (!jestDym && !dym.obj.visible) dymUst = pali0 = false; dym.krok(dt, jestDym && pali);
        if (!jestS) blyskUst = false; if (jestS && pali && !blyskUst && wsrod.blyskajace.length && pirotechnicy.length) { blyskUst = true; const q0 = pirotechnicy[0]; for (let i = 0; i < 60; i++) { const q = pirotechnicy[i % pirotechnicy.length]; if (i < pirotechnicy.length && q.trzyma?.rodzaj === "stroboskop") blyski.ustaw(i, q.trzyma.obj.localToWorld(wyl.set(0, q.trzyma.wylot, 0))); else { const c = wsrod.blyskajace[i]; if (c) blyski.ustaw(i, c); else blyski.ustaw(i, wyl.set(q0.x, -50, q0.z)); } } }
        blyski.krok(dt, mocS); }
      // światło i dym racy dokładnie u wylotu tuby trzymanej w dłoni; kto trzyma świecę dymną albo stroboskop — bez punktu racy
      if (maski && pali && race) { pirotechnicy.forEach((q, i) => { const j = (i * 7 + 3) % race.count; if (q.trzyma?.rodzaj === "raca") { q.trzyma.obj.updateWorldMatrix(true, false); q.trzyma.obj.localToWorld(wyl.set(0, q.trzyma.wylot, 0)); race.setXYZ(j, wyl.x, wyl.y, wyl.z); } else race.setXYZ(j, q.x, -60, q.z); }); race.needsUpdate = true; wersjaRac = race.version; }
      return { race: zapalRace };
    },
    rzucPiro: (sektor, min, tylko) => rzucPiro(sektor, min, tylko), przewinPiro: (sek) => { przewin = sek; }, pilot: (r, sek = 0) => { if (r) pilot.start(r); przewinP = sek; },
    /** studio */ rzucW: (rodzaj, cel) => { const q = typeof cel === "string" ? miejscaWysoko().find((x) => x.co === cel) : { x: cel[0], y: cel[1], z: cel[2] }; if (!q) return null; piroM.start([{ rodzaj, skad: new THREE.Vector3(-(DL / 2 + 9), 3.6, 0), cel: new THREE.Vector3(q.x, q.y + 0.03, q.z), za: 0, kolor: kit("gospodarzy").baza }]); piroCisza = 9; return [q.x, q.y, q.z]; },
    stan: () => ({ pilot: pilot.stan(), piro: piroM.stan(), pirotechnicy: pirotechnicy.length, awanturaT: +awanturaT.toFixed(1), moc: +moc.toFixed(2), dym: { zrodla: wsrod.dymiace.length, widac: dym.obj.visible, blyski: +mocS.toFixed(2) }, grupa: pirotechnicy.filter((q) => q.p.g.parent).slice(0, 3).map((q) => q.p.g.position.toArray().map((v) => +v.toFixed(1))), armatka: !!armatka, armatkaT, intruzT, transparent: !!transparent, efekty: efekty.length, raca: piroM.aktywna() }),
    zwolnij() { oddajMiejsca(); if (krzesla && !krzesla.parent) grupa.add(krzesla); for (const x of pirotechnicy) if (!x.p.g.parent) grupa.add(x.p.g); if (intruz && !intruz.g.parent) grupa.add(intruz.g); }, // odpięte wracają do drzewa — sprząta je otoczenie
  };
}
