// Scena 3D ośrodka treningowego z planu engine/osrodek (planOsrodka): boiska z liniami i liniami małych gier, bramki z siatkami
// (siatkaBramki.ts — trapez na wysięgnikach, box, na szpilkach), piłkochwyty, maszty, budynki (kontener, barak, szatnia,
// budynek klubowy, centrum z przeszkleniem i herbem, siłownia, odnowa, internat, wiata, trybunka, wieża z kamerą, portiernia),
// parking z autami i autokarem w barwach klubu, ogrodzenie (siatka / panele / panele z osłonami), brama, maszty flagowe,
// hala pneumatyczna (tylko zimą), plac budowy z dźwigiem, sprzęt rozstawiony na zajęcia i zawodnicy w ruchu.
// Telefon: sprzęt, drzewa, auta, zawodnicy i maszty jako InstancedMesh (1 wywołanie na rodzaj), ogrodzenia i barierki scalone,
// tekstury boisk wspólne; LOD — drobny sprzęt (talerzyki, piłki, bidony) rysowany tylko z bliska; tryb lekki: mniej drzew,
// bez stelaży siatek i cieni.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BoiskoOsrodka, BudynekOsrodka, PlanOsrodka, RodzajSprzetu } from "../../../engine/osrodek/plan";
import { siatkaNaBramke, siatkaTreningowa, type SiatkaBramki } from "../siatkaBramki";

export interface OpcjeSceny { lekka: boolean; noc: boolean; zima: boolean; snieg: boolean; kolory: [string, string]; skrot: string; herb?: string; /** siatka klubu — z niej siatki treningowe */ siatka?: SiatkaBramki }
export interface ScenaOsrodka { grupa: THREE.Group; aktualizuj: (t: number, dt: number, cam: THREE.Camera) => void; srodek: THREE.Vector3; promien: number; glowne: THREE.Vector3; budynek: THREE.Vector3; zwolnij: () => void }

const fnvLos = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h >>>= 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };

/** Tekstura boiska: pasy koszenia / jednolita sztuczna, linie, linie małych gier, wytarte pola bramkowe. */
function teksturaBoiska(b: BoiskoOsrodka, snieg: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.max(64, Math.round((512 * b.sz) / b.dl)); const g = c.getContext("2d")!;
  const [a, z] = b.rodzaj === "sztuczna" ? ["#2b8a4a", "#2f904e"] : b.rodzaj === "hybrydowa" ? ["#2f7e31", "#3a9238"] : b.rodzaj === "wytarta" ? ["#5f8a3a", "#6a9140"] : ["#3c9a40", "#348c39"];
  const n = b.rodzaj === "sztuczna" ? 12 : b.dl >= 90 ? 14 : 10;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : z; g.fillRect((i * c.width) / n, 0, c.width / n + 1, c.height); }
  if (b.rodzaj === "wytarta" || b.rodzaj === "naturalna") for (const [x, y, r, al] of [[0.06, 0.5, 0.1, b.rodzaj === "wytarta" ? 0.85 : 0.35], [0.94, 0.5, 0.1, b.rodzaj === "wytarta" ? 0.85 : 0.35], [0.5, 0.5, 0.08, b.rodzaj === "wytarta" ? 0.6 : 0.15]]) {
    const gr = g.createRadialGradient(x * c.width, y * c.height, 2, x * c.width, y * c.height, r * c.width); gr.addColorStop(0, `rgba(128,100,62,${al})`); gr.addColorStop(1, "rgba(128,100,62,0)"); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); }
  const sx = c.width / b.dl, sy = c.height / b.sz;
  g.strokeStyle = b.rodzaj === "wytarta" ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.92)"; g.lineWidth = 2;
  g.strokeRect(2, 2, c.width - 4, c.height - 4);
  g.beginPath(); g.moveTo(c.width / 2, 2); g.lineTo(c.width / 2, c.height - 2); g.stroke();
  const rk = Math.min(9.15, b.sz * 0.15); g.beginPath(); g.ellipse(c.width / 2, c.height / 2, rk * sx, rk * sy, 0, 0, Math.PI * 2); g.stroke();
  const pk = Math.min(16.5, b.dl * 0.16), pw = Math.min(40.3, b.sz * 0.6), bk = Math.min(5.5, b.dl * 0.05), bw = Math.min(18.32, b.sz * 0.3);
  for (const k of [0, 1]) { const x0 = k ? c.width - 2 - pk * sx : 2; g.strokeRect(x0, c.height / 2 - (pw / 2) * sy, pk * sx, pw * sy); const x1 = k ? c.width - 2 - bk * sx : 2; g.strokeRect(x1, c.height / 2 - (bw / 2) * sy, bk * sx, bw * sy); g.fillStyle = "#fff"; g.fillRect((k ? c.width - 2 - 11 * sx : 2 + 11 * sx) - 1.5, c.height / 2 - 1.5, 3, 3); }
  if (b.linieMalych) { // linie małych gier: żółte poprzeczne i niebieskie pola (sztuczna trawa w ośrodkach)
    g.lineWidth = 1.6; g.strokeStyle = "rgba(255,215,60,0.85)"; for (const f of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(2, c.height * f); g.lineTo(c.width - 2, c.height * f); g.stroke(); }
    g.strokeStyle = "rgba(70,140,255,0.8)"; for (const f of [0.25, 0.75]) { g.beginPath(); g.moveTo(c.width * f, 2); g.lineTo(c.width * f, c.height - 2); g.stroke(); }
  }
  if (snieg) { g.fillStyle = b.rodzaj === "sztuczna" || b.podgrzewane ? "rgba(240,246,255,0.15)" : "rgba(240,246,255,0.72)"; g.fillRect(0, 0, c.width, c.height); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Tekstura okien elewacji (pasy szyb), wspólna dla budynków. */
function teksturaOkien(noc: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d")!;
  g.fillStyle = "#e9e6df"; g.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 4; i++) { g.fillStyle = noc && i % 3 !== 1 ? "#ffd98a" : "#7fa6c0"; g.fillRect(6 + i * 31, 14, 22, 26); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(6 + i * 31, 14, 22, 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

function tablicaNapisu(napis: string, tlo: string, kolor: string): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96; const g = c.getContext("2d")!;
  g.fillStyle = tlo; g.fillRect(0, 0, 512, 96); g.fillStyle = kolor; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(napis.toUpperCase(), 256, 50, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Geometrie sprzętu (scalone części → jedna instancja). */
function geoSprzetu(r: RodzajSprzetu): THREE.BufferGeometry {
  const B = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const C = (r1: number, h: number, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r1, r1, h, 6); g.rotateX(rx); g.rotateZ(rz); return g.translate(x, y, z); };
  switch (r) {
    case "pacholek": return new THREE.ConeGeometry(0.16, 0.38, 8).translate(0, 0.19, 0);
    case "talerzyk": return new THREE.CylinderGeometry(0.04, 0.1, 0.05, 8).translate(0, 0.025, 0);
    case "tyczka": return mergeGeometries([C(0.016, 1.7, 0, 0.85, 0), new THREE.CylinderGeometry(0.12, 0.12, 0.03, 8).translate(0, 0.015, 0)]);
    case "manekin": return mergeGeometries([new THREE.CapsuleGeometry(0.2, 1.25, 2, 8).scale(1, 1, 0.35).translate(0, 0.95, 0), new THREE.SphereGeometry(0.13, 8, 6).translate(0, 1.85, 0), C(0.02, 0.3, 0, 0.15, 0)]);
    case "bramkaPrzenosna": return mergeGeometries([C(0.04, 2, 0, 1, -2.5), C(0.04, 2, 0, 1, 2.5), C(0.04, 5, 0, 2, 0, Math.PI / 2), C(0.03, 1.6, -0.8, 0.02, -2.5, 0, Math.PI / 2), C(0.03, 1.6, -0.8, 0.02, 2.5, 0, Math.PI / 2), C(0.03, 5, -1.6, 0.03, 0, Math.PI / 2)]);
    case "minibramka": return mergeGeometries([C(0.025, 0.8, 0, 0.4, -0.6), C(0.025, 0.8, 0, 0.4, 0.6), C(0.025, 1.2, 0, 0.8, 0, Math.PI / 2), C(0.02, 1.2, -0.5, 0.02, 0, Math.PI / 2)]);
    case "pilka": return new THREE.IcosahedronGeometry(0.11, 1).translate(0, 0.11, 0);
    case "workPilek": return new THREE.SphereGeometry(0.45, 8, 6).scale(1, 0.75, 1).translate(0, 0.34, 0);
    case "drabinka": { const parts = [B(0.4, 0.02, 0.02, 0, 0.01, -2), B(0.4, 0.02, 0.02, 0, 0.01, 2)]; for (let i = 0; i <= 8; i++) parts.push(B(0.42, 0.015, 0.03, 0, 0.01, -2 + i * 0.5)); parts.push(B(0.02, 0.015, 4, -0.2, 0.01, 0), B(0.02, 0.015, 4, 0.2, 0.01, 0)); return mergeGeometries(parts); }
    case "plotek": return mergeGeometries([B(0.03, 0.3, 0.03, 0, 0.15, -0.3), B(0.03, 0.3, 0.03, 0, 0.15, 0.3), B(0.03, 0.03, 0.62, 0, 0.3, 0)]);
    case "rebounder": return mergeGeometries([B(0.05, 1.1, 0.05, 0, 0.55, -0.6), B(0.05, 1.1, 0.05, 0, 0.55, 0.6), B(0.02, 1.0, 1.2, 0.05, 0.6, 0)]);
    case "kamizelki": return B(0.5, 0.12, 0.4, 0, 0.06, 0);
    case "bidon": return new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6).translate(0, 0.11, 0);
    case "maszynaPilek": { // maszyna do podań: trójnóg, korpus z dwoma kołami wyrzutowymi, kosz na piłki
      const kola = [new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10).translate(0.2, 1.0, -0.14), new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10).translate(0.2, 1.0, 0.14)];
      return mergeGeometries([C(0.025, 0.9, -0.25, 0.42, 0, 0, 0.35), C(0.025, 0.9, 0.12, 0.42, -0.22, 0.35), C(0.025, 0.9, 0.12, 0.42, 0.22, -0.35), B(0.6, 0.3, 0.42, 0, 0.92, 0), ...kola, new THREE.CylinderGeometry(0.32, 0.16, 0.4, 8).translate(-0.2, 1.3, 0)]); }
    case "murMechaniczny": { // mechaniczny mur: szyna z napędem i 4 figury (skaczą na sygnał)
      const parts: THREE.BufferGeometry[] = [B(0.5, 0.16, 3.0, 0, 0.08, 0), B(0.3, 0.3, 0.4, 0.3, 0.15, 1.6)];
      for (let i = 0; i < 4; i++) parts.push(new THREE.CapsuleGeometry(0.2, 1.2, 2, 6).scale(0.5, 1, 1).translate(0, 0.95, -1.05 + i * 0.7), new THREE.SphereGeometry(0.12, 6, 5).translate(0, 1.82, -1.05 + i * 0.7));
      return mergeGeometries(parts); }
    case "stojakGPS": return mergeGeometries([B(1.3, 0.05, 0.5, 0, 0.03, 0), B(0.05, 1.5, 0.05, -0.6, 0.75, 0), B(0.05, 1.5, 0.05, 0.6, 0.75, 0), B(1.25, 0.04, 0.04, 0, 1.45, 0), B(1.1, 0.55, 0.06, 0, 1.1, 0), B(0.6, 0.35, 0.4, 0, 0.2, 0)]); // wieszak z kamizelkami + skrzynka z ładowarką
    case "tablicaTaktyczna": return mergeGeometries([C(0.02, 1.7, -0.5, 0.85, 0.12, 0.12), C(0.02, 1.7, 0.5, 0.85, 0.12, 0.12), C(0.02, 1.7, 0, 0.85, -0.3, -0.3), B(1.6, 1.0, 0.04, 0, 1.3, 0.05)]); // tablica na sztaludze, twarzą do boiska
    case "sanki": return mergeGeometries([B(1.1, 0.06, 0.06, 0, 0.04, -0.3), B(1.1, 0.06, 0.06, 0, 0.04, 0.3), B(0.9, 0.04, 0.66, 0, 0.1, 0), C(0.03, 1.0, 0.45, 0.55, -0.3, 0, -0.35), C(0.03, 1.0, 0.45, 0.55, 0.3, 0, -0.35), C(0.03, 0.62, 0.62, 1.02, 0, Math.PI / 2), C(0.12, 0.2, -0.1, 0.22, 0)]);
    case "opona": return new THREE.TorusGeometry(0.33, 0.11, 6, 12).rotateX(Math.PI / 2).translate(0, 0.11, 0);
    case "malowarka": return mergeGeometries([B(0.45, 0.35, 0.7, 0, 0.35, 0), C(0.16, 0.06, -0.25, 0.16, 0.28, 0, Math.PI / 2), C(0.16, 0.06, 0.25, 0.16, 0.28, 0, Math.PI / 2), C(0.08, 0.06, 0, 0.08, -0.32, 0, Math.PI / 2), C(0.02, 0.9, 0, 0.75, -0.6, -0.9), B(0.5, 0.03, 0.03, 0, 1.08, -0.92)]);
  }
}
const KOLOR_SPRZETU: Record<RodzajSprzetu, string> = { pacholek: "#ff7a00", talerzyk: "#f2d21b", tyczka: "#e23a3a", manekin: "#1f6fd1", bramkaPrzenosna: "#f2f2f2", minibramka: "#f2f2f2", pilka: "#f7f7f4", workPilek: "#1d2228", drabinka: "#f2d21b", plotek: "#ff7a00", rebounder: "#2a2e33", kamizelki: "#c8ff1f", bidon: "#2f7dd1",
  maszynaPilek: "#2f3a4a", murMechaniczny: "#1f6fd1", stojakGPS: "#2a2e33", tablicaTaktyczna: "#eef0f2", sanki: "#e23a3a", opona: "#1d1f22", malowarka: "#f2d21b" };
const DROBNE = new Set<RodzajSprzetu>(["talerzyk", "pilka", "bidon", "kamizelki", "drabinka", "plotek"]);

export function zbudujOsrodek(p: PlanOsrodka, o: OpcjeSceny): ScenaOsrodka {
  const grupa = new THREE.Group(); grupa.name = "osrodek";
  const los = fnvLos("scena:" + p.nazwa);
  const [kol1, kol2] = o.kolory;
  const M = {
    teren: new THREE.MeshStandardMaterial({ color: o.snieg ? 0xe8eef2 : p.otoczenie === "wies" ? 0x76924a : 0x6f8f4a, roughness: 1 }),
    asfalt: new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.95 }), kostka: new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95 }),
    szuter: new THREE.MeshStandardMaterial({ color: 0xa89a82, roughness: 1 }), chodnik: new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.95 }),
    sciana: new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.9 }), dach: new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.7 }),
    drewno: new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.95 }), blacha: new THREE.MeshStandardMaterial({ color: 0x7a2f22, roughness: 0.7 }),
    klub: new THREE.MeshStandardMaterial({ color: kol1, roughness: 0.6 }), klub2: new THREE.MeshStandardMaterial({ color: kol2, roughness: 0.6 }),
    szyba: new THREE.MeshStandardMaterial({ color: 0x8fb6cf, roughness: 0.12, metalness: 0.6, emissive: o.noc ? 0xffd890 : 0x000000, emissiveIntensity: o.noc ? 0.55 : 0 }),
    stal: new THREE.MeshStandardMaterial({ color: 0xa9adb3, roughness: 0.5, metalness: 0.6 }), biel: new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: 0.4, metalness: 0.2 }),
    lampa: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6d8, emissiveIntensity: o.noc ? 2.5 : 0.2 }),
    kontener: new THREE.MeshStandardMaterial({ color: 0x4f7a5a, roughness: 0.8, metalness: 0.2 }), hala: new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.6, side: THREE.DoubleSide }),
    drzewo: new THREE.MeshStandardMaterial({ color: o.zima ? 0x6b6450 : 0x3f6b35, roughness: 1 }), pien: new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 }),
    budowa: new THREE.MeshStandardMaterial({ color: 0xff8a1f, roughness: 0.7 }), ziemia: new THREE.MeshStandardMaterial({ color: 0x7d6646, roughness: 1 }),
    okna: new THREE.MeshStandardMaterial({ map: teksturaOkien(o.noc), roughness: 0.8, emissive: o.noc ? 0x332200 : 0x000000 }),
    oslona: new THREE.MeshStandardMaterial({ color: 0x1f4a2c, roughness: 0.9, side: THREE.DoubleSide }), beton: new THREE.MeshStandardMaterial({ color: 0x9b9d98, roughness: 0.95 }),
  };
  const zwalniaj: { dispose: () => void }[] = Object.values(M);
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cien = true) => { const o2 = new THREE.Mesh(geo, m); o2.position.set(x, y, z); o2.castShadow = cien && !o.lekka; o2.receiveShadow = !o.lekka; grupa.add(o2); return o2; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cien = true) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, cien);
  const plaski = (w: number, d: number, m: THREE.Material, x: number, z: number, y = 0.04) => { const o2 = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o2.rotation.x = -Math.PI / 2; o2.position.set(x, y, z); o2.receiveShadow = !o.lekka; grupa.add(o2); return o2; };
  // ——— teren i otoczenie ———
  const [x0, z0, x1, z1] = p.obwod; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, roz = Math.max(x1 - x0, z1 - z0);
  plaski(roz * 4 + 300, roz * 4 + 300, M.teren, cx, cz, 0);
  if (p.otoczenie === "wies") { // pola uprawne w pasach (rzepak, zboże, zaorane) za ogrodzeniem
    const kol = o.snieg ? [0xeef2f6, 0xe2e8ee] : o.zima ? [0x7a6a50, 0x8a8a62] : [0xd9c25a, 0x9bb35a, 0x7a6448, 0xe6d14a];
    for (let i = 0; i < 6; i++) { const m = new THREE.MeshStandardMaterial({ color: kol[i % kol.length], roughness: 1 }); zwalniaj.push(m); plaski(70, 220, m, x1 + 60 + i * 72, cz, 0.02); }
  }
  // ——— boiska ———
  const texB: THREE.Texture[] = [];
  const siatkaTr = (b: BoiskoOsrodka): SiatkaBramki | null => !b.siatki ? null : o.siatka ? { ...siatkaTreningowa(o.siatka, b.bramki === "rury" ? "rury" : b.id === "A" || b.id === "g" ? "glowne" : "boczne", p.szczebel === "elita"), ...(b.bramki === "pelne" || b.bramki === "rury" ? {} : { glebDol: 1.2 }), ...(o.lekka ? { wysiegniki: "brak" as const } : {}) } : b.bramki === "rury" ? { wzor: "kwadrat", kolor: "232,232,226", grubosc: 1.4, napiecie: "szpilki", glebGora: 0.4, glebDol: 1.4, wysiegniki: "brak", sprana: 0.5 }
    : p.szczebel === "elita" && b.id === "A" ? { wzor: "heks", kolor: "250,250,248", grubosc: 2, napiecie: "box", glebGora: 2, glebDol: 2, wysiegniki: "stelaz" }
    : { wzor: "kwadrat", kolor: "250,250,248", grubosc: 1.6, napiecie: "trapez", glebGora: 0.8, glebDol: b.bramki === "pelne" ? 1.8 : 1.2, wysiegniki: o.lekka ? "brak" : "rury" };
  const matBramki = M.biel;
  const pilkochwytMat = new THREE.MeshBasicMaterial({ color: 0x2b3a2b, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }); zwalniaj.push(pilkochwytMat);
  const slupki: THREE.Matrix4[] = [];
  const bar = new THREE.Group(); // barierki wokół boisk (scalone na końcu)
  const barGeo: THREE.BufferGeometry[] = [];
  for (const b of p.boiska) {
    if (b.rodzaj === "sztuczna") plaski(b.dl + 6, b.sz + 6, M.chodnik, b.x, b.z, 0.03);
    const t = teksturaBoiska(b, o.snieg); texB.push(t);
    const mt = new THREE.MeshStandardMaterial({ map: t, roughness: b.rodzaj === "sztuczna" ? 0.6 : 0.95 }); zwalniaj.push(mt);
    plaski(b.dl, b.sz, mt, b.x, b.z, 0.06);
    if (b.wBudowie) continue;
    const [W, H] = b.bramki === "juniorskie" ? [5, 2] : b.bramki === "male" ? [3, 2] : [7.32, 2.44];
    for (const k of [-1, 1] as const) {
      const g = new THREE.Group(); const r = b.bramki === "rury" ? 0.05 : 0.06;
      const cyl = (len: number) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), matBramki);
      const s1 = cyl(H); s1.position.set(0, H / 2, -W / 2); const s2 = cyl(H); s2.position.set(0, H / 2, W / 2); const pp = cyl(W); pp.rotation.x = Math.PI / 2; pp.position.set(0, H, 0);
      for (const m of [s1, s2, pp]) { m.castShadow = !o.lekka; g.add(m); }
      const sb = siatkaTr(b); if (sb) siatkaNaBramke(g, sb, k, W, H, { lekka: o.lekka });
      g.position.set(b.x + (k * b.dl) / 2, 0, b.z); grupa.add(g);
      if (b.pilkochwyty) { const hP = b.dl >= 60 ? 6 : 4, wP = Math.min(b.sz * 0.8, 40); const n = new THREE.Mesh(new THREE.PlaneGeometry(wP, hP), pilkochwytMat); n.position.set(b.x + k * (b.dl / 2 + 4), hP / 2, b.z); n.rotation.y = Math.PI / 2; grupa.add(n); for (const zz of [-wP / 2, 0, wP / 2]) slupki.push(new THREE.Matrix4().makeScale(1, hP / 6, 1).setPosition(b.x + k * (b.dl / 2 + 4), hP / 2, b.z + zz)); }
    }
    if (b.ogrodzone) { const h = 1.1, e = 3; for (const [w, d, px, pz] of [[b.dl + 2 * e, 0.06, b.x, b.z - b.sz / 2 - e], [b.dl + 2 * e, 0.06, b.x, b.z + b.sz / 2 + e], [0.06, b.sz + 2 * e, b.x - b.dl / 2 - e, b.z], [0.06, b.sz + 2 * e, b.x + b.dl / 2 + e, b.z]] as [number, number, number, number][]) barGeo.push(new THREE.BoxGeometry(w, 0.06, d).translate(px, h, pz)); }
    // ławki rezerwowych na każdym boisku od okręgówki wzwyż; na wsi — zwykła ławka
    for (const k of p.szczebel === "wies" ? [0] : [-1, 1]) { box(p.szczebel === "wies" ? 4 : 5, p.szczebel === "wies" ? 0.45 : 2, p.szczebel === "wies" ? 0.4 : 1.4, p.szczebel === "wies" ? M.drewno : pilkochwytMat, b.x + k * 9, p.szczebel === "wies" ? 0.45 : 1, b.z - b.sz / 2 - 2.6, false); }
    // hala pneumatyczna nad boiskiem — tylko zimą (balon stawiany jesienią, zdejmowany wiosną)
    if (b.hala && o.zima) { const R = b.sz / 2 + 4, Lh = b.dl + 8; const hg = new THREE.Mesh(new THREE.CylinderGeometry(R, R, Lh, 20, 1, true, 0, Math.PI), M.hala); hg.rotation.set(0, 0, Math.PI / 2); hg.scale.set(0.42, 1, 1); hg.position.set(b.x, 0, b.z); hg.castShadow = !o.lekka; grupa.add(hg); for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(R, 20, 0, Math.PI), M.hala); c.position.set(b.x + (k * Lh) / 2, 0, b.z); c.rotation.y = Math.PI / 2; c.scale.set(1, 0.42, 1); grupa.add(c); } }
  }
  if (barGeo.length) { const mg = mergeGeometries(barGeo); barGeo.forEach((g) => g.dispose()); bar.add(new THREE.Mesh(mg, M.stal)); grupa.add(bar); }
  if (slupki.length) { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 5), M.stal, slupki.length); slupki.forEach((m, i) => im.setMatrixAt(i, m)); grupa.add(im); }
  // ——— maszty oświetleniowe (instancje) ———
  if (p.maszty.length) {
    const sl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.38, 20, 6).translate(0, 10, 0), M.stal, p.maszty.length), lp = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 1.8, 0.5), M.lampa, p.maszty.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), jed = new THREE.Vector3(1, 1, 1);
    p.maszty.forEach(([x, z], i) => { m.makeTranslation(x, 0, z); sl.setMatrixAt(i, m); const k = Math.atan2(-(x - cx), -(z - cz)); q.setFromEuler(new THREE.Euler(-0.5, k, 0, "YXZ")); m.compose(v.set(x, 20.4, z), q, jed); lp.setMatrixAt(i, m); });
    sl.castShadow = !o.lekka; grupa.add(sl, lp);
    if (o.noc && !o.lekka) for (const [x, z] of p.maszty.slice(0, 8)) { const sp = new THREE.SpotLight(0xfff3d6, 700, 130, 0.85, 0.6, 1.6); sp.position.set(x, 20, z); sp.target.position.set(x * 0.6 + cx * 0.4, 0, z * 0.6 + cz * 0.4); grupa.add(sp, sp.target); }
  }
  // ——— budynki ———
  let budynek = new THREE.Vector3(0, 0, -58);
  const pasek = (bu: BudynekOsrodka) => box(bu.w + 0.12, 0.6, bu.d + 0.12, M.klub, bu.x, bu.h - 0.8, bu.z, false);
  const elewacjaOkien = (bu: BudynekOsrodka) => { const t = (M.okna.map as THREE.Texture).clone(); t.repeat.set(Math.max(1, Math.round(bu.w / 5)), Math.max(1, bu.pietra)); t.needsUpdate = true; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: M.okna.emissive, emissiveMap: o.noc ? t : null, emissiveIntensity: o.noc ? 1 : 0 }); zwalniaj.push(m, t); const f = new THREE.Mesh(new THREE.PlaneGeometry(bu.w * 0.96, bu.h * 0.8), m); f.position.set(bu.x, bu.h * 0.44, bu.z + bu.d / 2 + 0.03); grupa.add(f); const f2 = f.clone(); f2.position.z = bu.z - bu.d / 2 - 0.03; f2.rotation.y = Math.PI; grupa.add(f2); };
  for (const bu of p.budynki) {
    switch (bu.rodzaj) {
      case "kontener": box(bu.w, bu.h, bu.d, M.kontener, bu.x, bu.h / 2, bu.z); box(0.9, 2, 0.05, M.dach, bu.x - bu.w / 4, 1, bu.z + bu.d / 2 + 0.03, false); break;
      case "barak": { box(bu.w, bu.h, bu.d, M.drewno, bu.x, bu.h / 2, bu.z); const d = new THREE.Mesh(new THREE.CylinderGeometry(bu.d * 0.62, bu.d * 0.62, bu.w + 0.6, 3, 1), M.blacha); d.rotation.z = Math.PI / 2; d.scale.set(0.5, 1, 1); d.position.set(bu.x, bu.h + 0.2, bu.z); d.castShadow = !o.lekka; grupa.add(d); elewacjaOkien({ ...bu, pietra: 1 }); break; }
      case "wiata": { for (const k of [-1, 1]) for (const zz of [-1, 1]) box(0.1, bu.h, 0.1, M.stal, bu.x + k * (bu.w / 2 - 0.2), bu.h / 2, bu.z + zz * (bu.d / 2 - 0.2), false); const r = box(bu.w + 0.4, 0.08, bu.d + 0.6, M.dach, bu.x, bu.h, bu.z); r.rotation.x = 0.12; box(bu.w - 1, 0.45, 0.4, M.drewno, bu.x, 0.45, bu.z, false); break; }
      case "trybunka": { for (let i = 0; i < 3; i++) box(bu.w, 0.45, 0.8, i % 2 ? M.klub : M.beton, bu.x, 0.22 + i * 0.45, bu.z - i * 0.8 + 0.8, false); break; }
      case "wieza": { for (const k of [-1, 1]) for (const zz of [-1, 1]) box(0.08, bu.h, 0.08, M.stal, bu.x + k, bu.h / 2, bu.z + zz, false); box(2.4, 0.1, 2.4, M.stal, bu.x, bu.h, bu.z, false); box(0.5, 0.35, 0.7, M.dach, bu.x, bu.h + 0.45, bu.z + 0.6, false); box(0.05, 0.9, 2.2, M.stal, bu.x, bu.h + 0.5, bu.z - 1.1, false); break; }
      case "portiernia": { box(bu.w, bu.h, bu.d, M.sciana, bu.x, bu.h / 2, bu.z); box(bu.w + 0.5, 0.25, bu.d + 0.5, M.dach, bu.x, bu.h + 0.12, bu.z, false); const sz = box(6, 0.12, 0.12, M.budowa, bu.x - 5, 1, bu.z, false); sz.material = M.klub; break; }
      case "magazyn": box(bu.w, bu.h, bu.d, M.blacha, bu.x, bu.h / 2, bu.z); box(bu.w + 0.3, 0.2, bu.d + 0.3, M.dach, bu.x, bu.h + 0.1, bu.z, false); break;
      default: { // szatnia / klubowy / centrum / siłownia / odnowa / internat
        const glowny = bu.rodzaj === "centrum" || bu.rodzaj === "klubowy" || bu.rodzaj === "szatnia";
        if (glowny) budynek = new THREE.Vector3(bu.x, 0, bu.z);
        box(bu.w, bu.h, bu.d, M.sciana, bu.x, bu.h / 2, bu.z); box(bu.w + 0.6, 0.45, bu.d + 0.6, M.dach, bu.x, bu.h + 0.22, bu.z, false);
        elewacjaOkien(bu);
        if (bu.przeszklony) { box(0.12, bu.h * 0.7, bu.d * 0.82, M.szyba, bu.x + bu.w / 2 + 0.02, bu.h * 0.42, bu.z, false); box(0.12, bu.h * 0.7, bu.d * 0.82, M.szyba, bu.x - bu.w / 2 - 0.02, bu.h * 0.42, bu.z, false); }
        if (bu.rodzaj !== "szatnia") pasek(bu);
        if (bu.herb) { const h = new THREE.Mesh(new THREE.CircleGeometry(Math.min(2, bu.h * 0.22), 20), M.klub2); h.position.set(bu.x, bu.h * 0.68, bu.z + bu.d / 2 + 0.06); grupa.add(h); const r2 = new THREE.Mesh(new THREE.RingGeometry(Math.min(2, bu.h * 0.22), Math.min(2, bu.h * 0.22) + 0.25, 20), M.klub); r2.position.copy(h.position).add(new THREE.Vector3(0, 0, 0.01)); grupa.add(r2); }
        if (bu.rodzaj === "centrum") { const t = tablicaNapisu(o.skrot, "#ffffff", kol1); zwalniaj.push(t); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); zwalniaj.push(m); const n = new THREE.Mesh(new THREE.PlaneGeometry(bu.w * 0.6, bu.w * 0.6 * 96 / 512), m); n.position.set(bu.x, bu.h + 0.9, bu.z + bu.d / 2 + 0.2); grupa.add(n); }
      }
    }
  }
  // maszty flagowe przed budynkiem: barwy klubu i biało-czerwona
  if (p.flagi) { const fl: [string, string][] = [[kol1, kol2], ["#ffffff", "#dc143c"], [kol2, kol1]]; fl.forEach(([a, b], i) => { const x = budynek.x - 6 + i * 6, z = budynek.z + 14; box(0.08, 9, 0.08, M.stal, x, 4.5, z, false); const c = document.createElement("canvas"); c.width = 64; c.height = 40; const g = c.getContext("2d")!; g.fillStyle = a; g.fillRect(0, 0, 64, 20); g.fillStyle = b; g.fillRect(0, 20, 64, 20); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide }); zwalniaj.push(t, m); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), m); f.position.set(x + 0.82, 8.3, z); f.name = "flaga"; grupa.add(f); }); }
  // ——— parking ———
  const pk = p.parking; plaski(pk.w, pk.d, pk.nawierzchnia === "asfalt" ? M.asfalt : pk.nawierzchnia === "kostka" ? M.kostka : pk.nawierzchnia === "szuter" ? M.szuter : M.teren, pk.x, pk.z, 0.045);
  if (pk.nawierzchnia === "asfalt" || pk.nawierzchnia === "kostka") { const lg: THREE.BufferGeometry[] = []; const n = Math.ceil(pk.miejsc / 2); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) lg.push(new THREE.PlaneGeometry(0.12, 5).rotateX(-Math.PI / 2).translate(pk.x - pk.w / 2 + 3 + i * 2.6, 0.05, pk.z + s * 4.5)); const m = mergeGeometries(lg); lg.forEach((g) => g.dispose()); grupa.add(new THREE.Mesh(m, M.biel)); }
  {
    const n = Math.min(pk.auta, o.lekka ? 24 : 70), kar = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.75, 4.3).translate(0, 0.55, 0), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.5 }), n), kab = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.55, 2.2).translate(0, 1.2, -0.2), new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.2, metalness: 0.6 }), n);
    const kolory = [0x2d3e50, 0xc0392b, 0xecf0f1, 0x7f8c8d, 0x1b4f72, 0x111111, 0xbdc3c7, 0x8e1b1b]; const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const kol = Math.floor(i / 2), str = i % 2 ? 1 : -1; m.makeTranslation(pk.x - pk.w / 2 + 4.3 + kol * 2.6, 0, pk.z + str * 4.5 + (los() - 0.5) * 0.4); if (pk.nawierzchnia === "trawa" || pk.nawierzchnia === "szuter") m.multiply(new THREE.Matrix4().makeRotationY((los() - 0.5) * 0.9)); kar.setMatrixAt(i, m); kab.setMatrixAt(i, m); kar.setColorAt(i, new THREE.Color(kolory[Math.floor(los() * kolory.length)])); }
    kar.castShadow = !o.lekka; grupa.add(kar, kab); zwalniaj.push(kar.material as THREE.Material, kab.material as THREE.Material);
    if (pk.bus) { box(2.5, 3.3, 12, M.klub, pk.x + pk.w / 2 + 5, 1.75, pk.z, true); box(2.52, 0.9, 10.5, M.szyba, pk.x + pk.w / 2 + 5, 2.4, pk.z + 0.4, false); box(2.53, 0.35, 12, M.klub2, pk.x + pk.w / 2 + 5, 0.9, pk.z, false); }
  }
  // ——— ogrodzenie obwodowe + brama ———
  if (p.ogrodzenie !== "brak") {
    const h = p.ogrodzenie === "siatkaNiska" ? 1.2 : p.ogrodzenie === "mur" ? 2.2 : 2.2;
    const t = document.createElement("canvas"); t.width = t.height = 32; const g = t.getContext("2d")!; g.strokeStyle = p.ogrodzenie.startsWith("panele") ? "rgba(36,58,40,0.95)" : "rgba(120,124,120,0.9)"; g.lineWidth = p.ogrodzenie.startsWith("panele") ? 2.5 : 1.3;
    if (p.ogrodzenie.startsWith("panele")) { for (let i = 0; i <= 32; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 32); g.stroke(); } g.beginPath(); g.moveTo(0, 2); g.lineTo(32, 2); g.moveTo(0, 30); g.lineTo(32, 30); g.stroke(); }
    else for (let i = -32; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 32); g.moveTo(i, 32); g.lineTo(i + 32, 0); g.stroke(); }
    const tx = new THREE.CanvasTexture(t); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace;
    const mat = p.ogrodzenie === "mur" ? M.beton : new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, roughness: 0.8 }); zwalniaj.push(tx, mat);
    const e = 10, X0 = x0 - e, X1 = x1 + e, Z0 = z0 - e, Z1 = z1 + e;
    const boki: [number, number, number, number][] = [[X0, Z0, X1, Z0], [X1, Z0, X1, Z1], [X1, Z1, X0, Z1], [X0, Z1, X0, Z0]];
    const pos: number[] = [], uv: number[] = [], oslPos: number[] = [];
    const brama = p.brama ? { x: cx, z: Z0 } : null;
    for (const [ax, az, bx, bz] of boki) {
      const L = Math.hypot(bx - ax, bz - az); const odc: [number, number][] = brama && az === Z0 && bz === Z0 ? [[0, Math.abs(brama.x - ax) - 4], [Math.abs(brama.x - ax) + 4, L]] : [[0, L]];
      for (const [s0, s1] of odc) { if (s1 <= s0) continue; const dx = (bx - ax) / L, dz = (bz - az) / L; const A = [ax + dx * s0, az + dz * s0], B2 = [ax + dx * s1, az + dz * s1]; const l = s1 - s0, ru = l / (h * 0.6), rv = 1 / 0.6;
        pos.push(A[0], 0, A[1], B2[0], 0, B2[1], B2[0], h, B2[1], A[0], 0, A[1], B2[0], h, B2[1], A[0], h, A[1]); uv.push(0, 0, ru, 0, ru, rv, 0, 0, ru, rv, 0, rv);
        if (p.ogrodzenie === "panele+oslony") oslPos.push(A[0], 0.2, A[1], B2[0], 0.2, B2[1], B2[0], h - 0.2, B2[1], A[0], 0.2, A[1], B2[0], h - 0.2, B2[1], A[0], h - 0.2, A[1]); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); grupa.add(new THREE.Mesh(geo, mat));
    if (oslPos.length) { const go = new THREE.BufferGeometry(); go.setAttribute("position", new THREE.Float32BufferAttribute(oslPos.map((v, i) => (i % 3 === 0 ? v + 0.05 : v)), 3)); go.computeVertexNormals(); grupa.add(new THREE.Mesh(go, M.oslona)); }
    if (brama) { for (const k of [-1, 1]) box(0.7, 4.2, 0.7, M.klub, brama.x + k * 4.4, 2.1, brama.z); const t2 = tablicaNapisu(o.skrot, kol1, "#ffffff"); const m2 = new THREE.MeshStandardMaterial({ map: t2 }); zwalniaj.push(t2, m2); const tab = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.3, 0.3), [M.klub, M.klub, M.klub, M.klub, m2, m2]); tab.position.set(brama.x, 4.6, brama.z); grupa.add(tab); }
  }
  // ——— plac budowy (projekt bazy w toku) ———
  let dzwig: THREE.Object3D | null = null;
  if (p.budowa) {
    const { x, z, w, d } = p.budowa; plaski(w, d, M.ziemia, x, z, 0.1);
    for (const [w2, d2, px, pz] of [[w, 0.2, x, z - d / 2], [w, 0.2, x, z + d / 2], [0.2, d, x - w / 2, z], [0.2, d, x + w / 2, z]] as [number, number, number, number][]) box(w2, 1.6, d2, M.budowa, px, 0.8, pz, false);
    dzwig = new THREE.Group(); dzwig.position.set(x + w / 2 - 6, 0, z); grupa.add(dzwig);
    const wz = new THREE.Mesh(new THREE.BoxGeometry(1.2, 28, 1.2), M.budowa); wz.position.y = 14; dzwig.add(wz);
    const ra = new THREE.Mesh(new THREE.BoxGeometry(26, 1, 1), M.budowa); ra.position.set(-8, 28, 0); dzwig.add(ra);
    const li = new THREE.Mesh(new THREE.BoxGeometry(0.1, 14, 0.1), M.stal); li.position.set(-16, 21, 0); dzwig.add(li);
    box(3, 1.2, 6, M.budowa, x - w / 4, 0.6, z + d / 4); // koparka/wywrotka (bryła)
  }
  // ——— sprzęt (instancje wg rodzaju) + LOD drobnych ———
  const drobne = new THREE.Group(); drobne.name = "drobneLOD"; grupa.add(drobne);
  const wgRodz = new Map<RodzajSprzetu, typeof p.sprzet>(); for (const s of p.sprzet) (wgRodz.get(s.rodzaj) ?? wgRodz.set(s.rodzaj, []).get(s.rodzaj)!).push(s);
  const mx = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), jj = new THREE.Vector3(1, 1, 1), ee = new THREE.Euler();
  for (const [rodz, lista] of wgRodz) {
    const geo = geoSprzetu(rodz), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rodz === "pilka" ? 0.5 : 0.7 }); zwalniaj.push(geo, mat);
    const im = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((s, i) => { mx.compose(vv.set(s.x, 0.05, s.z), qq.setFromEuler(ee.set(0, s.rot, 0)), jj); im.setMatrixAt(i, mx); im.setColorAt(i, new THREE.Color(s.kolor ?? KOLOR_SPRZETU[rodz])); });
    im.castShadow = !o.lekka && !DROBNE.has(rodz); im.name = "sprzet:" + rodz;
    (DROBNE.has(rodz) ? drobne : grupa).add(im);
  }
  // ——— zawodnicy na zajęciach (instancje) ———
  const glowne = p.boiska[0], LZ = o.lekka ? 10 : 16;
  const ciala = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.3, 0.95, 2, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), LZ + 1);
  const glowy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshStandardMaterial({ color: 0xd9ae86, roughness: 0.8 }), LZ + 1);
  for (let i = 0; i <= LZ; i++) ciala.setColorAt(i, new THREE.Color(i === LZ ? "#20242a" : i % 2 ? kol1 : "#c8ff1f")); // znaczniki (kamizelki) — dwie drużyny; trener w ciemnym dresie
  ciala.castShadow = !o.lekka; grupa.add(ciala, glowy); zwalniaj.push(ciala.material as THREE.Material, glowy.material as THREE.Material);
  // ——— drzewa (instancje) i zabudowa wokół ———
  const ND = o.lekka ? Math.round(p.drzewa * 0.5) : p.drzewa;
  const korony = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3, 0), M.drzewo, ND), pnie = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 3, 5), M.pien, ND);
  for (let i = 0; i < ND; i++) { const k = (i / ND) * Math.PI * 2 + los() * 0.08, rx = (x1 - x0) / 2 + 30 + los() * 30, rz = (z1 - z0) / 2 + 26 + los() * 24; const x = cx + Math.cos(k) * rx, z = cz + Math.sin(k) * rz, sk = 0.8 + los() * 0.7;
    mx.compose(vv.set(x, 4.2 * sk + 1.5, z), qq.identity(), jj.set(sk, sk * 1.25, sk)); korony.setMatrixAt(i, mx); mx.makeTranslation(x, 1.5, z); pnie.setMatrixAt(i, mx); }
  jj.set(1, 1, 1); korony.castShadow = !o.lekka; grupa.add(korony, pnie);
  { const NB = p.otoczenie === "wies" ? 6 : p.otoczenie === "miasteczko" ? 10 : 14; const tD = (M.okna.map as THREE.Texture).clone(); tD.wrapT = THREE.RepeatWrapping; tD.repeat.set(3, p.otoczenie === "miasto" ? 6 : 2); tD.needsUpdate = true; zwalniaj.push(tD); const domy = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: tD, roughness: 0.9 }), NB); // bloki/domy z oknami
    zwalniaj.push(domy.material as THREE.Material);
    for (let i = 0; i < NB; i++) { const k = Math.PI * (0.9 + (i / NB) * 1.2), R = roz * 0.75 + 60 + los() * 50; const wys = p.otoczenie === "miasto" ? 10 + los() * 14 : p.otoczenie === "miasteczko" ? 6 + los() * 8 : 5 + los() * 2; const w = p.otoczenie === "miasto" ? 16 + los() * 20 : 9 + los() * 5;
      mx.compose(vv.set(cx + Math.cos(k) * R, 0, cz + Math.sin(k) * R), qq.setFromEuler(ee.set(0, los() * Math.PI, 0)), jj.set(w, wys, w * 0.7)); domy.setMatrixAt(i, mx); domy.setColorAt(i, new THREE.Color([0xe8e2d4, 0xd8cdb8, 0xc9d3dc, 0xe4d7c2, 0xb8b2a6][i % 5])); }
    jj.set(1, 1, 1); grupa.add(domy); }
  // smaczek: krowy sąsiada za płotem (wieś)
  if (p.ciekawostki.some((c) => c.includes("krowy"))) { const krowy = new THREE.InstancedMesh(mergeGeometries([new THREE.BoxGeometry(0.7, 0.75, 1.7).translate(0, 1, 0), new THREE.BoxGeometry(0.4, 0.4, 0.5).translate(0, 1.25, 1.0), ...[[-0.25, -0.6], [0.25, -0.6], [-0.25, 0.6], [0.25, 0.6]].map(([a, b]) => new THREE.BoxGeometry(0.14, 0.62, 0.14).translate(a, 0.31, b))]), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 4); zwalniaj.push(krowy.material as THREE.Material);
    for (let i = 0; i < 4; i++) { mx.compose(vv.set(x1 + 24 + i * 5, 0, cz - 10 + los() * 20), qq.setFromEuler(ee.set(0, los() * 6, 0)), jj); krowy.setMatrixAt(i, mx); krowy.setColorAt(i, new THREE.Color(i % 2 ? 0x2b2b2b : 0x8a5a3a)); } grupa.add(krowy); }
  // ——— animacja: zawodnicy wg zajęć, dźwig, LOD ———
  const gx = glowne.x, gz = glowne.z;
  const pozycja = (i: number, t: number): [number, number, number] => {
    if (i === LZ) return [gx - 6 + Math.sin(t * 0.3) * 2, gz - glowne.sz / 2 + 3, 0];
    if (p.sesja === "rondo i gierki") { const k = Math.floor(i / 5) % 3, j = i % 5, ccx = gx - glowne.dl * 0.3 + k * glowne.dl * 0.3, ccz = gz - glowne.sz * 0.18; if (j === 4) return [ccx + Math.sin(t * 1.7 + k) * 2, ccz + Math.cos(t * 1.3 + k) * 2, 1]; const a = (j / 4) * Math.PI * 2 + Math.sin(t * 0.6 + i) * 0.15; return [ccx + Math.cos(a) * 5.4, ccz + Math.sin(a) * 5.4, 0]; }
    if (p.sesja === "gra na małej przestrzeni") { const tt = t * 0.5 + i * 1.7; return [gx + Math.sin(tt) * 16 * ((i % 3) / 3 + 0.4), gz + Math.cos(tt * 0.8 + i) * 11, 1]; }
    if (p.sesja === "szybkość i koordynacja") { const k = i % 3, f = ((t * 0.35 + i * 0.13) % 1); return [gx - glowne.dl * 0.3 + f * glowne.dl * 0.25, gz - glowne.sz * 0.25 + k * 6 + (i > 8 ? 1.5 : 0), 1]; }
    const k = t * 0.32 + (i / LZ) * Math.PI * 2; return [gx + Math.cos(k) * 22, gz + Math.sin(k) * 13, 1];
  };
  const camP = new THREE.Vector3(), sDrob = new THREE.Vector3(gx, 0, gz);
  return {
    grupa, srodek: new THREE.Vector3(cx, 0, cz), promien: roz * 0.62 + 30, glowne: new THREE.Vector3(gx, 0, gz), budynek,
    aktualizuj: (t, _dt, cam) => {
      for (let i = 0; i <= LZ; i++) { const [x, z, bieg] = pozycja(i, t); const [x2, z2] = pozycja(i, t + 0.05); const kat = Math.atan2(x2 - x, z2 - z); const skok = bieg ? Math.abs(Math.sin(t * 8 + i)) * 0.1 : 0;
        mx.compose(vv.set(x, 0.78 + skok, z), qq.setFromEuler(ee.set(0, kat, 0)), jj); ciala.setMatrixAt(i, mx); vv.y += 0.85; mx.compose(vv, qq, jj); glowy.setMatrixAt(i, mx); }
      ciala.instanceMatrix.needsUpdate = true; glowy.instanceMatrix.needsUpdate = true;
      if (dzwig) dzwig.rotation.y = Math.sin(t * 0.3) * 0.8;
      cam.getWorldPosition(camP); drobne.visible = camP.distanceTo(sDrob) < 150; // LOD: talerzyki, piłki, bidony tylko z bliska
    },
    zwolnij: () => { texB.forEach((x) => x.dispose()); zwalniaj.forEach((x) => x.dispose()); grupa.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose?.(); }); },
  };
}
