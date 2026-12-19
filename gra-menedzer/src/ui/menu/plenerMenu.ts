// Plener do kinowych ujęć menu (BiuroTrenera3D): stadion klubu ze wspólnego budowniczego (three/stadion3d — tylko import),
// niebo, słońce, opady i ekspozycja z planu pogody (three/pogodaSwiatlo) oraz własne rekwizyty ujęć:
// • greenkeeper na kosiarce samojezdnej z jaśniejszym pasem świeżo skoszonej trawy (poranek),
// • kibice w barwach klubu schodzący się do bram (dzień meczowy),
// • jupitery zapalające się po kolei o zmierzchu (lampy metalohalogenkowe rozgrzewają się kilka sekund — najpierw blade),
// • boisko wiejskie (klasa A/B/C): drewniana wiata dla kibiców, kontener-szatnia, płot z desek i drzewa.
// Kamera każdego ujęcia to funkcja postępu u ∈ [0,1] — bez fizyki, bez cieni, materiały lekkie (Lambert), jak w tle menu.
import { postacOsoby } from "../three/osoby3d";
import { ustawPozeZdjecia } from "../three/zawodnik3d";
import { WYS_SIEDZISKA } from "../three/pilkarzModel";
import { geometriaKibica3D, materialKibica3D, PODLOGA_KIBICA } from "../three/zasoby/kibic3d";
import { ubiorKibica, uniformyBarw } from "../three/zasoby/ubiorKibicow";
import * as THREE from "three";
import { barwyKlubu } from "../../data/barwy";
import { dataGry } from "../../engine/extranet";
import { ziarnoPogody } from "../../engine/generatorPogody";
import type { Klub, StanGry } from "../../engine/types";
import { DL, SZ, zbudujStadion } from "../three/stadion3d";
import { planPogodySwiatla, swiatloMenu } from "../three/pogodaSwiatlo";
import type { IdUjecia, KontekstUjec } from "./rezyser";

export interface Plener {
  scena: THREE.Scene;
  /** diagnostyka dla studia: obrys trybun i liczba lamp */ diag: string;
  /** ton i ekspozycja planu pogody (przywracane przy każdym przełączeniu na plener) */
  ton: { mapping: THREE.ToneMapping; ekspozycja: number };
  kamera: (id: IdUjecia, u: number, t: number, cam: THREE.PerspectiveCamera) => void;
  aktualizuj: (id: IdUjecia, u: number, t: number, dt: number, cam: THREE.Camera) => void;
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const gladko = (u: number) => u * u * (3 - 2 * u);

function teksturaPoswiaty(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,252,235,1)"); gr.addColorStop(0.18, "rgba(255,246,215,0.65)"); gr.addColorStop(0.5, "rgba(255,240,200,0.12)"); gr.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function zbudujPlener(o: { s: StanGry; klub: Klub; renderer: THREE.WebGLRenderer; lekka: boolean; k: KontekstUjec; tablica?: [string, string]; teraz?: Date }): Plener {
  const { s, klub, renderer, lekka, k } = o;
  const scena = new THREE.Scene();
  const teraz = o.teraz ?? new Date();
  const data = (() => { try { const d = dataGry(s); return d && !isNaN(+d) ? d : new Date(2026, 8, 15); } catch { return new Date(2026, 8, 15); } })();
  let ziarno: number | undefined; try { ziarno = ziarnoPogody({ ...s } as StanGry); } catch { ziarno = undefined; }
  const plan = planPogodySwiatla({ data, godz: teraz.getHours() + teraz.getMinutes() / 60, klub, ziarno, telefon: /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent ?? ""), lekka });
  const jestNoc = plan.wysSt < -4, jestWieczor = !jestNoc && plan.wysSt < 8;
  const swiatlo = swiatloMenu(scena, renderer, plan);
  const ton = { mapping: renderer.toneMapping, ekspozycja: renderer.toneMappingExposure };
  // doświetlenie „operatorskie”: materiały lekkie (Lambert) bez mapy otoczenia zostawiają ściany po stronie cienia prawie czarne
  scena.add(new THREE.HemisphereLight(0xfff4e6, 0x3a3f36, jestNoc ? 0.25 : 0.7));
  const widzowie = k.dzien === "meczowy" ? Math.round(klub.pojemnosc * (k.szczebel === "wies" ? 0.15 : 0.3)) : 0;
  const stad = zbudujStadion(s, klub, { noc: jestNoc, wieczor: jestWieczor || k.pora === "zmierzch" || k.pora === "zachod", snieg: k.snieg, deszcz: k.deszcz, widzowie, lekka, budowy: s.budowy });
  // materiały lekkie (Lambert) — jak w tle menu: iPhone przygotowuje je w ułamku sekundy; lampy naświetlaczy zbierane do zapalania
  const cache = new Map<THREE.Material, THREE.Material>();
  const lampy: { m: THREE.MeshLambertMaterial; baza: number }[] = [];
  const reflSet = new Set(stad.reflektory);
  stad.grupa.traverse((x) => {
    const m = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m || Array.isArray(m) || !(m instanceof THREE.MeshStandardMaterial)) return;
    let n = cache.get(m) as THREE.MeshLambertMaterial | undefined;
    if (!n) {
      n = new THREE.MeshLambertMaterial({ color: m.color, vertexColors: m.vertexColors, map: m.map, emissiveMap: m.emissiveMap, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, depthWrite: m.depthWrite });
      cache.set(m, n);
      if (m.name === "lampa" || (reflSet.has(x) && m.emissiveIntensity > 0.5)) lampy.push({ m: n, baza: Math.max(2, m.emissiveIntensity) });
    }
    (x as THREE.Mesh).material = n; (x as THREE.Mesh).castShadow = false; (x as THREE.Mesh).receiveShadow = false;
  });
  scena.add(stad.grupa);
  if (o.tablica) { try { stad.tablica?.(o.tablica[0], o.tablica[1], 0, 0, 0); } catch { /* tablica niedostępna */ } }

  // ——— obrys stadionu (trybuny) — do ustawienia kamer i rekwizytów poza bryłą ———
  const HX = DL / 2, HZ = SZ / 2;
  let zMax = HZ + 8, zMin = -HZ - 8, glowna: { x: number; z: number; h: number } = { x: 0, z: HZ + 14, h: 8 };
  for (const ob of stad.obrysy ?? []) {
    zMax = Math.max(zMax, ob.max.z); zMin = Math.min(zMin, ob.min.z);
    if (ob.max.y > glowna.h && Math.abs(ob.srZ) > Math.abs(ob.srX) * 0.5) glowna = { x: ob.srX, z: ob.srZ, h: ob.max.y };
  }
  // kibice na trybunach (dzień meczowy) wyznaczają zewnętrzną krawędź trybun pewniej niż obrysy (stadiony z modeli)
  if (stad.kibice) { try { stad.kibice.computeBoundingBox(); const bb = stad.kibice.boundingBox; if (bb && isFinite(bb.max.z)) { zMax = Math.max(zMax, Math.min(HZ + 70, bb.max.z + 6)); zMin = Math.min(zMin, Math.max(-HZ - 70, bb.min.z - 6)); } } catch { /* starsze three */ } }
  const R = 70 + Math.sqrt(klub.pojemnosc) * 0.9;

  // ——— poświata jupiterów (dodatnie sprite'y na głowicach masztów) ———
  const poswiaty: THREE.Sprite[] = [];
  const zapalone = jestNoc || jestWieczor || k.pora === "zmierzch";
  if (k.oswietlenie && zapalone) {
    const tex = teksturaPoswiaty();
    const mat = new THREE.SpriteMaterial({ map: tex, color: 0xfff6dc, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    const v = new THREE.Vector3();
    const dachowe = stad.reflektory.length === 1 && (stad.reflektory[0] as THREE.Mesh).isMesh; // zamknięta misa z listwą świateł pod dachem: bez sprite'ów
    if (!dachowe) for (const r of stad.reflektory) {
      r.getWorldPosition(v); const sp = new THREE.Sprite(mat); sp.position.copy(v); sp.scale.setScalar(klub.poziom <= 3 ? 22 : 14); scena.add(sp); poswiaty.push(sp);
    }
  }
  const ustawLampy = (j: number[]) => {
    if (!zapalone) return; // za dnia lampy zostają zgaszone
    lampy.forEach((l, i) => { l.m.emissiveIntensity = 0.12 + (l.baza - 0.12) * (j[i % j.length] ?? 1); });
    poswiaty.forEach((p, i) => { (p.material as THREE.SpriteMaterial).opacity = 1; p.visible = (j[i % j.length] ?? 1) > 0.05; p.scale.setScalar((klub.poziom <= 3 ? 22 : 14) * (0.4 + 0.6 * (j[i % j.length] ?? 1))); });
  };

  // ——— greenkeeper na kosiarce samojezdnej ———
  const L = (kolor: number | string) => new THREE.MeshLambertMaterial({ color: kolor });
  const kosiarka = new THREE.Group(); kosiarka.visible = false; scena.add(kosiarka);
  const pas = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6), new THREE.MeshBasicMaterial({ color: 0xd9ffc4, transparent: true, opacity: 0.16, depthWrite: false }));
  pas.rotation.x = -Math.PI / 2; pas.position.y = 0.04; pas.visible = false; scena.add(pas);
  {
    const zielony = L(0x2f7d32), czarny = L(0x1b1b1b);
    const b = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); kosiarka.add(e); return e; };
    b(1.5, 0.55, 0.95, zielony, 0, 0.6, 0); b(0.6, 0.45, 0.9, zielony, 0.55, 0.95, 0); // nadwozie i maska
    b(1.25, 0.14, 1.45, czarny, -0.05, 0.22, 0); // agregat koszący
    b(0.45, 0.1, 0.5, czarny, -0.35, 0.95, 0); b(0.08, 0.5, 0.5, czarny, -0.58, 1.18, 0); // siedzisko
    const kolo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14); kolo.rotateX(Math.PI / 2);
    for (const [x, z, r] of [[0.5, 0.5, 0.8], [0.5, -0.5, 0.8], [-0.5, 0.55, 1.1], [-0.5, -0.55, 1.1]]) { const w = new THREE.Mesh(kolo, czarny); w.scale.set(r, r, 1); w.position.set(x, 0.28 * r, z); kosiarka.add(w); }
    // 2.1.12: greenkeeper — pełna postać z ubiorem roli (kamizelka OBIEKT, spodnie robocze, buty, czapka) z jednego źródła (ui/ubiorOsob)
    const gk = postacOsoby("greenkeeper", `greenkeeper-${klub.id}`, {}, { seed: 61, lekka }, false);
    ustawPozeZdjecia(gk, "siedzi"); gk.g.scale.multiplyScalar(1 / 1.25); gk.g.position.set(-0.35, 1.0 - (WYS_SIEDZISKA * gk.g.scale.y) / 1, 0); gk.g.rotation.y = Math.PI / 2; kosiarka.add(gk.g);
    b(0.04, 0.35, 0.04, czarny, 0.15, 1.15, 0).rotation.z = 0.5; // kierownica
    kosiarka.scale.setScalar(1.25);
  }
  const zPasa = HZ * 0.3;

  // ——— kibice schodzący się do bram (dzień meczowy) ———
  // 2.1.12: ta sama bryła kibica co na trybunach (zasoby/kibic3d: buty, nogi, ręce, tułów, szyja, głowa; ubiór z DNA, kurtki
  // i czapki wg pory roku — U_UBIOR, szalik w barwach), stojąca na ziemi; wcześniej walec z kulą zawieszony nad chodnikiem
  const N = k.dzien === "meczowy" ? (lekka ? 60 : 150) : 0;
  let kibice: { tl: THREE.InstancedMesh; dane: Float32Array; czas: { value: number } } | null = null;
  if (N) {
    const [b1, b2] = barwyKlubu(klub.nazwa);
    const czas = { value: 0 };
    const U = { uCzas: czas, uEmocje: { value: 0.3 }, uEmocjeG: { value: 0.3 }, uDoping: { value: 0 }, uDopingG: { value: 0 }, uTakt: { value: 0 }, uOch: { value: 0 }, uGwizdy: { value: 0 }, uFala: { value: 0 }, uLatarki: { value: 0 } };
    const geo = geometriaKibica3D().clone();
    const pg = new Float32Array(N * 2), dna = new Float32Array(N * 4), kurt = new Float32Array(N * 3);
    const { mat } = materialKibica3D(U, uniformyBarw(b1, b2));
    const tl = new THREE.InstancedMesh(geo, mat, N); tl.frustumCulled = false;
    const dane = new Float32Array(N * 6); // x0, z0, x1, z1, faza, predkosc
    let los = 12345; const r = () => ((los = (los * 16807) % 2147483647) / 2147483647);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const x0 = (r() - 0.5) * 50, z0 = zMax + 30 + r() * 85, x1 = (r() - 0.5) * 24, z1 = zMax + 4;
      dane.set([x0, z0, x1, z1, r(), 1.1 + r() * 0.6], i * 6);
      const d = Math.floor(r() * 4294967295) >>> 0, ub = ubiorKibica(d, b1, b2);
      tl.setColorAt(i, c.set(ub.koszulka)); c.set(ub.kurtka).toArray(kurt, i * 3);
      pg.set([0, 0], i * 2); dna.set([r(), 0.6 + r() * 0.4, r() * 0.4, r()], i * 4);
    }
    geo.setAttribute("aPG", new THREE.InstancedBufferAttribute(pg, 2)); geo.setAttribute("aDna", new THREE.InstancedBufferAttribute(dna, 4)); geo.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(kurt, 3));
    scena.add(tl); kibice = { tl, dane, czas };
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1.17, 1.17, 1.17); // bryła 1,5 m → dorosły ~1,75 m
  const krokKibicow = (t: number) => {
    if (!kibice) return; const { tl, dane } = kibice; kibice.czas.value = t;
    for (let i = 0; i < N; i++) {
      const [x0, z0, x1, z1, faza, v] = dane.subarray(i * 6, i * 6 + 6);
      const dl = Math.hypot(x1 - x0, z1 - z0), f = ((t * v) / dl + faza) % 1;
      const x = lerp(x0, x1, f), z = lerp(z0, z1, f);
      _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(x1 - x0, z1 - z0));
      _p.set(x, PODLOGA_KIBICA * -1.17, z); _m.compose(_p, _q, _s); tl.setMatrixAt(i, _m); // stopy na ziemi
    }
    tl.instanceMatrix.needsUpdate = true;
  };
  krokKibicow(0);

  // ——— boisko wiejskie: drewniana wiata, kontener-szatnia, płot z desek, drzewa ———
  const zWiaty = Math.min(-HZ - 7, zMin - 3);
  if (k.szczebel === "wies") {
    const drewno = L(k.snieg ? 0xb8a083 : 0xa0703f), ciemneDrewno = L(0x6e4a2a), blacha = L(k.snieg ? 0xeef2f5 : 0x5d6168);
    const w = new THREE.Group(); w.position.set(0, 0, zWiaty); scena.add(w);
    const b = (sx: number, sy: number, sz: number, m: THREE.Material, x: number, y: number, z: number, g: THREE.Object3D = w) => { const e = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); e.position.set(x, y, z); g.add(e); return e; };
    for (const x of [-6, -2, 2, 6]) { b(0.2, 2.6, 0.2, ciemneDrewno, x, 1.3, 1.2); b(0.2, 3.1, 0.2, ciemneDrewno, x, 1.55, -1.2); }
    const dach = b(13.2, 0.12, 3.2, blacha, 0, 2.95, 0); dach.rotation.x = -0.16;
    const deska2 = L(k.snieg ? 0xc9b394 : 0xb98a55);
    for (let i = 0; i < 6; i++) b(12.6, 0.4, 0.06, i % 2 ? drewno : deska2, 0, 0.35 + i * 0.45, -1.25); // ściana z desek (dwa odcienie — widać deski)
    for (let i = 0; i < 2; i++) { b(12, 0.08, 0.35, drewno, 0, 0.5 + i * 0.45, -0.6 + i * 0.6); b(12, 0.45, 0.06, ciemneDrewno, 0, 0.27 + i * 0.45, -0.75 + i * 0.6); } // dwie ławki stopniowane
    // kontener-szatnia przy narożniku
    const kont = b(6, 2.6, 2.4, L(0x8a9aa6), -HX + 2, 1.3, zWiaty - 1, scena); void kont;
    b(0.9, 2, 0.06, L(0x4b5560), -HX + 1, 1.0, zWiaty + 0.22, scena);
    // płot z desek wzdłuż dłuższego boku i drzewa wokół
    for (let x = -HX - 6; x <= HX + 6; x += 2.4) b(2.3, 1.1, 0.06, drewno, x, 0.55, zWiaty - 3.2, scena);
    const pien = new THREE.CylinderGeometry(0.25, 0.35, 3, 6), korona = new THREE.ConeGeometry(2.6, 6.5, 7);
    const ileDrzew = lekka ? 10 : 22; const pienie = new THREE.InstancedMesh(pien, L(0x4a3424), ileDrzew), korony = new THREE.InstancedMesh(korona, L(k.snieg ? 0xdfe8ee : k.zima ? 0x3d4a3a : 0x2f5d2c), ileDrzew);
    let ls = 777; const r = () => ((ls = (ls * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < ileDrzew; i++) {
      const bok = i % 2 ? 1 : -1, x = (r() - 0.5) * (DL + 50), z = bok > 0 ? HZ + 14 + r() * 20 : zWiaty - 6 - r() * 18, sk = 0.8 + r() * 0.6;
      _p.set(x, 1.5 * sk, z); _s.setScalar(sk); _m.compose(_p, _q.identity(), _s); pienie.setMatrixAt(i, _m);
      _p.set(x, 5.5 * sk, z); _m.compose(_p, _q, _s); korony.setMatrixAt(i, _m);
    }
    _s.setScalar(1); scena.add(pienie); scena.add(korony);
  }

  // ——— kamery ujęć ———
  const cel = new THREE.Vector3(), kier = plan.slonce?.kier ? new THREE.Vector3().copy(plan.slonce.kier).setY(0).normalize() : new THREE.Vector3(1, 0, 0);
  const pierwszaLampa = new THREE.Vector3(HX + 16, 26, HZ + 16); stad.reflektory[0]?.getWorldPosition(pierwszaLampa);
  const sg = Math.sign(glowna.z) || 1;
  const kamera: Plener["kamera"] = (id, u, t, cam) => {
    const g = gladko(u); let fov = 42;
    switch (id) {
      case "przelot": cam.position.set(lerp(-HX - 18, HX + 18, u), 6.5 + Math.sin(u * Math.PI) * 3, -HZ * 0.35); cel.set(cam.position.x + 26, 0.6, HZ * 0.12); break;
      case "nocneBoisko": { const a = 0.7 + g * 0.6; cam.position.set(Math.cos(a) * HX * 0.95, 13 + g * 4, Math.sin(a) * HZ * 0.95); cel.set(0, 0, 0); fov = 55; break; } // wewnątrz misy, pod jupiterami
      case "trybuny": cam.position.set(glowna.x - 28 + 56 * g, 2.4, glowna.z * 0.15); cel.set(glowna.x - 18 + 36 * g, Math.max(4, glowna.h * 0.55), glowna.z); fov = 50; break;
      case "tunel": cam.position.set(Math.sin(t * 0.7) * 0.15, 1.7 + Math.abs(Math.sin(t * 5.5)) * 0.04, sg * lerp(HZ + 6, HZ - 6, g)); cel.set(0, 1.3, -sg * HZ * 0.4); fov = 55; break;
      case "wschod": cam.position.set(-kier.x * R * 0.45, lerp(3, 20, g), -kier.z * R * 0.45); cel.set(kier.x * R, 9, kier.z * R); fov = 48; break;
      case "greenkeeper": { const mx = lerp(-HX + 6, HX - 6, u); cam.position.set(mx - 4 + u * 2, 2.4, zPasa + 11); cel.set(mx + 1.5, 2.6, zPasa - 6); fov = 50; break; } // kosiarka w dolnej części kadru, pod logo
      case "kibice": cam.position.set(lerp(-14, -4, g), 3.6, zMax + 92 - g * 10); cel.set(2, 7, zMax); fov = 46; break; // za tłumem idącym do bram, stadion w tle
      case "pustePoMeczu": cam.position.set(lerp(6, -6, g), lerp(2, 17, g), -sg * HZ * 0.55); cel.set(0, lerp(5, 3, g), glowna.z); fov = 52; break;
      case "jupitery": cam.position.set(HX * 0.55 - u * 6, 1.8, HZ * 0.75); cel.copy(pierwszaLampa).lerp(new THREE.Vector3(0, 2, 0), gladko(Math.max(0, (u - 0.55) / 0.45))); fov = 55; break;
      case "wiata": cam.position.set(lerp(-15, -9, g), 1.9, zWiaty + 12); cel.set(lerp(-2, 2, g), 1.5, zWiaty - 1); fov = 48; break; // od strony boiska: wiata, ławki, płot i drzewa
      case "zimaBoisko": { const a = 2.2 + g * 0.45; cam.position.set(Math.cos(a) * R * 0.75, 28, Math.sin(a) * R * 0.75); cel.set(0, 0, 0); break; }
      default: { const a = 0.6 + t * 0.03; cam.position.set(Math.cos(a) * R, 20, Math.sin(a) * R); cel.set(0, 2, 0); }
    }
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.lookAt(cel);
  };

  // jupitery: kolejne maszty zapalają się co ~0.6 s, lampa metalohalogenkowa dochodzi do pełnej mocy przez kilka sekund
  const jasnosc = lampy.length ? lampy.map(() => 1) : [1];
  const aktualizuj: Plener["aktualizuj"] = (id, u, t, dt, cam) => {
    stad.aktualizuj(t, k.dzien === "meczowy" ? 0.12 : 0);
    swiatlo.aktualizuj(t, cam);
    kosiarka.visible = pas.visible = id === "greenkeeper";
    if (id === "greenkeeper") {
      const mx = lerp(-HX + 6, HX - 6, u); kosiarka.position.set(mx, 0, zPasa); kosiarka.position.y = Math.sin(t * 9) * 0.015;
      const start = -HX + 4; pas.scale.x = Math.max(0.01, mx - start); pas.position.set((start + mx) / 2 - 0.6, 0.04, zPasa);
    }
    if (kibice) { const w = id === "kibice"; kibice.tl.visible = w; if (w) krokKibicow(t); }
    if (lampy.length || poswiaty.length) {
      if (id === "jupitery") {
        const n = Math.max(lampy.length, poswiaty.length, 1);
        for (let i = 0; i < n; i++) { const st = 0.18 + (i / n) * 0.3, f = Math.max(0, Math.min(1, (u - st) / 0.22)); jasnosc[i % jasnosc.length] = f < 0.05 ? 0 : (0.25 + 0.75 * f * f) * (f < 0.3 ? 0.85 + Math.sin(t * 40 + i) * 0.15 : 1); }
        ustawLampy(jasnosc);
      } else ustawLampy([1]);
    }
    void dt;
  };
  const diag = `zMin=${zMin.toFixed(0)} zMax=${zMax.toFixed(0)} glowna=${glowna.z.toFixed(0)}/${glowna.h.toFixed(0)} lampy=${lampy.length} poswiaty=${poswiaty.length} wysSt=${plan.wysSt.toFixed(0)}`;
  return { scena, ton, kamera, aktualizuj, diag };
}
