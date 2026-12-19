// AUDYT 3D (łatka 2.1.11): automatyczny przegląd całej grafiki 3D gry — bez przeglądarki i bez WebGL. Budujemy sceny tymi
// samymi funkcjami co gra (stadion3d.zbudujStadion, światła, studio pogody, model postaci, scenografia konferencji) na atrapie
// DOM/canvas i liczymy geometrię oraz dane sceny. Każde wykrycie to błąd (kod wyjścia 1) — jak testy błędów silnika.
//   npx tsx scripts/audyt3d/tester.ts            pełny audyt (~1–2 min)
//   npx tsx scripts/audyt3d/tester.ts --szybko   skrót (sekcja 57 testera parytetu): mniej stadionów i postaci
// Typy wykryć: NaN/Infinity (pozycje, normalne, UV, macierze instancji), zdegenerowane trójkąty, brak/odwrócone normalne,
// brak materiału/UV pod teksturą, zła przestrzeń barw (kolor sRGB, mapy danych liniowe), obiekty pod ziemią i wyposażenie
// boiska w powietrzu, przenikanie (bryły na murawie i w pasie bezpieczeństwa, wyposażenie boiska między sobą, ławki
// w liniach), z-fighting (współpłaszczyznowe nakładające się płaszczyzny bez polygonOffset), skala nie w metrach,
// przepisy IFAB (Przepis 1: linie, pola, bramka 7,32 × 2,44 m), postacie (części ciała i stroju, twarz, dłonie, stopy na
// ziemi, wzrost junior/senior), piłka, opady/mgła, światło i cienie wszystkich pór, zgodność WebGL/WebGPU (materiały bez
// portu), wycieki (tekstury i geometrie bez dispose przy wielokrotnym budowaniu sceny).
import "../testy-gry/srodowisko";
import "../studio-grafiki/generatory/stadiony/atrapaDom";
import * as THREE from "three";
import { readFileSync } from "fs";
import path from "path";
{ const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible";
  (globalThis as unknown as { ImageData: unknown }).ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; }

const SZYBKO = process.argv.includes("--szybko");
const KORZEN = path.join(__dirname, "../..");
const czytaj = (p: string) => readFileSync(path.join(KORZEN, p), "utf8");
const cisza = async <W>(f: () => W | Promise<W>): Promise<W> => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return await f(); } finally { console.log = l; console.warn = w; } };

// ——— rejestr wyników ———
interface Wykrycie { typ: string; scena: string; opis: string }
const wykrycia: Wykrycie[] = [];
const licz = { sceny: 0, siatki: 0, trojkaty: 0, instancje: 0, postacie: 0, materialy: 0 };
const blad = (typ: string, scena: string, opis: string) => wykrycia.push({ typ, scena, opis });
/** Tematy prowadzone równolegle w innej gałęzi (stroje, fryzury, ławka i sztab) — wykrycia tylko jako ostrzeżenia do przekazania. */
const POZA_ZAKRESEM = /WlosyKarty|wlosyKarty/;
const ostrzezenia = new Set<string>(); const ostrzez = (t: string) => ostrzezenia.add(t.replace(/^postać( w biegu)?: [^:]*: /, ""));
const ok = (warunek: boolean, typ: string, scena: string, opis: string) => { if (!warunek) blad(typ, scena, opis); return warunek; };

// ——— śledzenie tworzenia i zwalniania zasobów (wycieki): uuid nadawany w konstruktorze przez przypisanie → akcesor na prototypie ———
const utworzone = { tex: [] as THREE.Texture[], geo: [] as THREE.BufferGeometry[] };
const zwolnione = new WeakSet<object>(), stosy = new WeakMap<object, string>();
for (const [klasa, lista] of [[THREE.Texture, utworzone.tex], [THREE.BufferGeometry, utworzone.geo]] as const) {
  Object.defineProperty(klasa.prototype, "uuid", { configurable: true, get() { return undefined; },
    set(v: string) { (lista as object[]).push(this); if (process.env.A3D_DBG) stosy.set(this, new Error().stack ?? ""); Object.defineProperty(this, "uuid", { value: v, writable: true, enumerable: true, configurable: true }); } });
  const d = klasa.prototype.dispose; klasa.prototype.dispose = function (this: object) { zwolnione.add(this); return d.call(this); };
}

// ——— narzędzia geometrii ———
const sciezka = (o: THREE.Object3D, kor: THREE.Object3D) => { const s: string[] = []; for (let p: THREE.Object3D | null = o; p && p !== kor; p = p.parent) s.unshift(p.name || p.type); return s.slice(-4).join("/"); };
const widoczny = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
const wyposazenieOb = (o: THREE.Object3D): string | undefined => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData?.wyposazenie) return p.userData.wyposazenie as string; return undefined; };
const MAPY_KOLORU = ["map", "emissiveMap", "specularColorMap", "sheenColorMap"] as const;
const MAPY_DANYCH = ["normalMap", "roughnessMap", "metalnessMap", "bumpMap", "aoMap", "alphaMap", "displacementMap", "clearcoatNormalMap", "clearcoatRoughnessMap"] as const;
const oswietlony = (m: THREE.Material) => !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial && !(m as THREE.ShaderMaterial).isShaderMaterial && !(m as THREE.PointsMaterial).isPointsMaterial && !(m as THREE.LineBasicMaterial).isLineBasicMaterial && !(m as THREE.SpriteMaterial).isSpriteMaterial && !(m as THREE.ShadowMaterial).isShadowMaterial;
const bboxSwiata = (m: THREE.Mesh): THREE.Box3 => {
  const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const im = m as THREE.InstancedMesh;
  if (im.isInstancedMesh) { const b = new THREE.Box3(), t = new THREE.Box3(), mi = new THREE.Matrix4(), mw = new THREE.Matrix4(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, mi); mw.multiplyMatrices(m.matrixWorld, mi); b.union(t.copy(g.boundingBox!).applyMatrix4(mw)); } return b; }
  return g.boundingBox!.clone().applyMatrix4(m.matrixWorld);
};

/** Czy dwie płaszczyzny poziome naprawdę się nakrywają (siatka punktów co ~1 m w części wspólnej obrysów, rzut XZ trójkątów) —
 *  pierścień bieżni wokół boiska ma obrys większy od boiska, ale dziurę w środku. */
function wspolnePole(p: Plaszczyzna, q: Plaszczyzna, x0: number, x1: number, z0: number, z1: number): boolean {
  const tr = (pl: Plaszczyzna) => { if (pl.tr) return pl.tr; const g = pl.m.geometry, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index, v = new THREE.Vector3(), out: number[] = [];
    const n = idx ? idx.count : pos.count; for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(pl.m.matrixWorld); out.push(v.x, v.z); } return (pl.tr = out); };
  const w = (t: number[], x: number, z: number) => { for (let i = 0; i < t.length; i += 6) { const d1 = (x - t[i + 2]) * (t[i + 1] - t[i + 3]) - (t[i] - t[i + 2]) * (z - t[i + 3]), d2 = (x - t[i + 4]) * (t[i + 3] - t[i + 5]) - (t[i + 2] - t[i + 4]) * (z - t[i + 5]), d3 = (x - t[i]) * (t[i + 5] - t[i + 1]) - (t[i + 4] - t[i]) * (z - t[i + 1]);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true; } return false; };
  const A = tr(p), B = tr(q), nx = Math.min(60, Math.ceil(x1 - x0)), nz = Math.min(60, Math.ceil(z1 - z0));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / (nx + 1), z = z0 + ((z1 - z0) * (j + 0.5)) / (nz + 1); if (w(A, x, z) && w(B, x, z)) return true; }
  return false;
}
interface Plaszczyzna { m: THREE.Mesh; y: number; box: THREE.Box3; offset: number; zapis: boolean; nazwa: string; tr?: number[] }
/** Przegląd jednej sceny: dane geometrii, materiały, normalne, położenie względem ziemi, z-fighting. Zwraca płaszczyzny poziome. */
function przegladSceny(nazwa: string, kor: THREE.Object3D, o: { ziemia?: boolean; zfight?: boolean } = {}) {
  licz.sceny++; kor.updateMatrixWorld(true);
  const plaskie: Plaszczyzna[] = []; const materialy = new Set<THREE.Material>(); const zgl = new Map<string, number>();
  const raz = (typ: string, kl: string, opis: string) => { const k = `${typ}|${kl}`; zgl.set(k, (zgl.get(k) ?? 0) + 1); if (zgl.get(k) === 1) blad(typ, nazwa, opis); };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n0 = new THREE.Vector3(), n1 = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  kor.traverse((ob) => {
    const m = ob as THREE.Mesh; if (!(m.isMesh || (ob as THREE.Points).isPoints || (ob as THREE.Line).isLine) || !widoczny(m)) return;
    const sc = sciezka(m, kor), g = m.geometry; licz.siatki++;
    if (!g?.attributes?.position) { raz("brak geometrii", sc, `${sc}: siatka bez pozycji`); return; }
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as (THREE.Material | undefined)[];
    if (!mats.length || mats.some((x) => !x)) { raz("brak materiału", sc, `${sc}: siatka bez materiału`); return; }
    for (const mt of mats as THREE.Material[]) materialy.add(mt);
    const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute | undefined, uv = g.attributes.uv as THREE.BufferAttribute | undefined;
    for (const [at, nm] of [[pos, "pozycje"], [nor, "normalne"], [uv, "UV"]] as const) if (at) { const arr = at.array as ArrayLike<number>; for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) { raz("NaN/Infinity", sc + nm, `${sc}: ${nm} zawierają NaN/Infinity (indeks ${i})`); break; } }
    const im = m as THREE.InstancedMesh;
    if (im.isInstancedMesh) { licz.instancje += im.count; const arr = im.instanceMatrix.array; for (let i = 0; i < im.count * 16; i++) if (!Number.isFinite(arr[i])) { raz("NaN/Infinity", sc + "inst", `${sc}: macierz instancji ${Math.floor(i / 16)} z NaN`); break; } }
    if (!m.isMesh) return;
    // materiały: normalne pod światło, UV pod teksturę, przestrzeń barw
    for (const mt of mats as THREE.Material[]) {
      const st = mt as THREE.MeshStandardMaterial & Record<string, unknown>;
      if (oswietlony(mt) && !nor && !(mt as THREE.MeshStandardMaterial).flatShading) raz("brak normalnych", sc, `${sc}: materiał ${mt.type} oświetlany, a geometria bez normalnych`);
      const wlasneUV = !!mt.onBeforeCompile && mt.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile;
      for (const k of [...MAPY_KOLORU, ...MAPY_DANYCH]) {
        const t = st[k] as THREE.Texture | undefined | null; if (!t?.isTexture) continue;
        if (!uv && !wlasneUV) raz("tekstura bez UV", sc + k, `${sc}: ${k} bez atrybutu UV`);
        const kolorowa = (MAPY_KOLORU as readonly string[]).includes(k) && !t.userData?.maska; // maska (alfa/odcień barwiony w shaderze) to dane
        if (kolorowa && t.colorSpace !== THREE.SRGBColorSpace && POZA_ZAKRESEM.test(`${mt.name}|${m.name}`)) { ostrzez(`${sc}: ${k} materiału ${mt.name || m.name} nie jest sRGB (fryzury — poza zakresem audytu, do przekazania)`); continue; }
        if (kolorowa && t.colorSpace !== THREE.SRGBColorSpace && !(t as THREE.DataTexture).isDataTexture) raz("przestrzeń barw", `${mt.type}${k}${t.name}`, `${sc}: ${k} (${t.name || t.constructor.name}) nie jest sRGB — kolory wyblakłe [${mt.name || mt.type}${process.env.A3D_DBG ? " " + String((t.image as { src?: string })?.src ?? "").slice(0, 60) + " " + m.name + "<" + m.parent?.name + "<" + m.parent?.parent?.name : ""}]`);
        if (!kolorowa && t.colorSpace === THREE.SRGBColorSpace) raz("przestrzeń barw", `${mt.type}${k}${t.name}`, `${sc}: ${k} oznaczona jako sRGB — dane (normalne/szorstkość) zniekształcone`);
      }
    }
    // trójkąty: zdegenerowane i odwrócone (kolejność wierzchołków przeciwna do normalnych)
    const idx = g.index, ntr = Math.floor((idx ? idx.count : pos.count) / 3); licz.trojkaty += ntr * (im.isInstancedMesh ? im.count : 1);
    let zdeg = 0, odwr = 0, zNorm = 0; const dwustr = (mats as THREE.Material[]).every((x) => x.side === THREE.DoubleSide), tyl = (mats as THREE.Material[]).some((x) => x.side === THREE.BackSide);
    const skala = Math.max(1e-3, g.boundingBox ? g.boundingBox.getSize(e1).length() : 1);
    for (let t = 0; t < ntr; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
      const kr = e1.subVectors(b, a).cross(e2.subVectors(c, a)), pole = kr.length() / 2;
      if (pole < 1e-12 * skala * skala) { zdeg++; continue; }
      if (nor && !dwustr) { n0.fromBufferAttribute(nor, i0).add(n1.fromBufferAttribute(nor, i1)).add(n1.fromBufferAttribute(nor, i2)); if (n0.lengthSq() > 1e-8) { zNorm++; if (n0.dot(kr) < 0) odwr++; } }
    }
    const wlasny = (mats as THREE.Material[]).some((x) => (x as THREE.ShaderMaterial).isShaderMaterial || (!!x.onBeforeCompile && x.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile));
    if (zdeg > Math.max(8, ntr * 0.05) && !(wlasny && zdeg === ntr)) raz("zdegenerowane trójkąty", sc, `${sc}: ${zdeg}/${ntr} trójkątów o zerowym polu`);
    if (zNorm > 8 && odwr > zNorm * 0.5) raz("odwrócone normalne", sc, `${sc}: ${odwr}/${zNorm} trójkątów z normalną przeciwną do kolejności wierzchołków${tyl ? " (BackSide)" : ""}`);
    if (nor) { let zle = 0; for (let i = 0; i < nor.count; i += Math.max(1, Math.floor(nor.count / 500))) { const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i)); if (Math.abs(l - 1) > 0.1) zle++; } if (zle > 5) raz("nienormalne normalne", sc, `${sc}: normalne o długości ≠ 1`); }
    // położenie i skala (świat)
    const box = bboxSwiata(m); if (box.isEmpty()) return;
    const roz = box.getSize(e1);
    if (Math.max(roz.x, roz.y, roz.z) > 3000 && !/niebo|teren|gwiazd/i.test(sc)) raz("skala", sc, `${sc}: obiekt ${roz.x.toFixed(0)}×${roz.y.toFixed(0)}×${roz.z.toFixed(0)} m — skala nie w metrach`);
    if (o.ziemia !== false) {
      if (box.max.y < -0.05 && !/teren/i.test(sc)) raz("pod ziemią", sc, `${sc}: cały obiekt pod ziemią (y ≤ ${box.max.y.toFixed(2)} m)`);
      const wyp = wyposazenieOb(m);
      if (wyp && !/dach|choragiewka|reklamy/.test(wyp) && box.min.y > 0.08 && !/flaga|choragiewka|siatka|plachta/i.test(sc)) {
        // wyposażenie stoi na ziemi: najniższy punkt GRUPY wyposażenia (nie każdej części)
        let gr: THREE.Object3D = m; while (gr.parent && !gr.userData?.wyposazenie) gr = gr.parent;
        const bg = new THREE.Box3().setFromObject(gr); if (bg.min.y > 0.08) raz("w powietrzu", wyp + sc, `${sc} [${wyp}]: wyposażenie boiska wisi ${bg.min.y.toFixed(2)} m nad ziemią`);
      }
    }
    if (o.zfight !== false && roz.y < 0.004 && roz.x * roz.z > 1) {
      const mt = mats[0] as THREE.Material;
      plaskie.push({ m, y: (box.min.y + box.max.y) / 2, box, offset: mt.polygonOffset ? mt.polygonOffsetFactor * 1 + mt.polygonOffsetUnits * 0.01 : 0, zapis: mt.depthWrite && !mt.transparent, nazwa: sc });
    }
  });
  licz.materialy += materialy.size;
  // z-fighting: dwie nieprzezroczyste płaszczyzny poziome nachodzące na siebie w odstępie mniejszym niż rozdzielczość bufora
  // głębi z najdalszej kamery gry (orbita menu 0,5–1000 m, ~300 m od środka: 24 bity → ≈ 1,1 cm; zapas ×2,5) bez polygonOffset
  const PROG = 0.028;
  for (let i = 0; i < plaskie.length; i++) for (let j = i + 1; j < plaskie.length; j++) {
    const p = plaskie[i], q = plaskie[j]; if (!p.zapis || !q.zapis || Math.abs(p.y - q.y) >= PROG || p.offset !== q.offset) continue;
    const ox = Math.min(p.box.max.x, q.box.max.x) - Math.max(p.box.min.x, q.box.min.x), oz = Math.min(p.box.max.z, q.box.max.z) - Math.max(p.box.min.z, q.box.min.z);
    if (ox > 0.5 && oz > 0.5 && wspolnePole(p, q, Math.max(p.box.min.x, q.box.min.x), Math.min(p.box.max.x, q.box.max.x), Math.max(p.box.min.z, q.box.min.z), Math.min(p.box.max.z, q.box.max.z))) raz("z-fighting", p.nazwa + q.nazwa, `${p.nazwa} (y ${p.y.toFixed(3)}) i ${q.nazwa} (y ${q.y.toFixed(3)}): nachodzą ${ox.toFixed(1)}×${oz.toFixed(1)} m w odstępie ${(Math.abs(p.y - q.y) * 100).toFixed(1)} cm bez polygonOffset — migotanie z daleka`);
  }
  return { materialy };
}

// ——— 1. stadiony ———
async function audytStadionow() {
  console.log("\n1. Stadiony (wszystkie szczeble, kluby UEFA, pogoda i pory dnia, tryb pełny i lekki)");
  const zb = await import("../../src/ui/three/zasobyBlender");
  await cisza(async () => { await zb.ladujZasobyOtoczenia(); await new Promise((r) => setTimeout(r, 2500)); });
  const { zbudujStadion, swiatla, DL, SZ, bramka } = await import("../../src/ui/three/stadion3d");
  const { kolizjeSceny } = await import("../studio-grafiki/generatory/stadiony/kolizjeBoiska");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { pojemnoscKlubu } = await import("../../src/data/pojemnosci");
  const { klubyEuropejskie } = await import("../../src/data/kluby-europejskie");
  const { zwolnijScene } = await import("../../src/ui/three/sprzatanie");
  const { ocenZgodnosc } = await import("../../src/ui/three/renderer/zgodnosc");
  const { PORTY } = await import("../../src/ui/three/renderer/portyPostaci");
  const POJ = [[12000, 42000], [4000, 16000], [2500, 9000], [1200, 5000], [700, 3000], [400, 1800], [250, 1200], [150, 800], [100, 600]];
  const proby: { nazwa: string; miasto: string; poziom: number; poj: number; stadion?: string }[] = [];
  const naPoziom = SZYBKO ? 1 : 3;
  for (let p = 1; p <= 9; p++) {
    const kl = SCIEZKI[0].ligi[p - 1]?.kluby ?? []; const krok = Math.max(1, Math.floor(kl.length / naPoziom));
    for (let i = 0; i < kl.length && proby.filter((x) => x.poziom === p).length < naPoziom; i += krok) {
      const k = kl[i]; const [a, b] = POJ[p - 1]; proby.push({ nazwa: k.nazwa, miasto: k.miasto, poziom: p, poj: pojemnoscKlubu(k.nazwa) ?? Math.round((a + b) / 2) });
    }
  }
  proby.push({ nazwa: "Wiejski Klub", miasto: "Kolno", poziom: 9, poj: 90 });
  { const { ksztaltRealny } = await import("../../src/ui/three/ksztaltTrybun"); let ile = 0; // obiekty z bieżnią (pierścień wokół boiska)
    for (const l of SCIEZKI[0].ligi.slice(0, 4)) for (const k of l.kluby) { if (ile >= (SZYBKO ? 1 : 2)) break; const poz = SCIEZKI[0].ligi.indexOf(l) + 1, poj = pojemnoscKlubu(k.nazwa) ?? 5000;
      try { if (ksztaltRealny({ nazwa: k.nazwa, miasto: k.miasto, poziom: poz, pojemnosc: poj } as never)?.bieznia && !proby.some((x) => x.nazwa === k.nazwa)) { proby.push({ nazwa: k.nazwa, miasto: k.miasto, poziom: poz, poj }); ile++; } } catch { /* */ } } } // < 150 miejsc: ławeczki zamiast trybun
  const ue = klubyEuropejskie().filter((k) => k.stadion && (k.pojemnosc ?? 0) > 30000).sort((x, y) => (y.pojemnosc ?? 0) - (x.pojemnosc ?? 0));
  for (const k of ue.slice(0, SZYBKO ? 1 : 4)) proby.push({ nazwa: k.nazwa, miasto: k.miasto ?? "", poziom: 1, poj: k.pojemnosc ?? 40000, stadion: k.stadion });
  const WARIANTY = [{ opis: "dzień", noc: false, wieczor: false, deszcz: false, snieg: false }, { opis: "noc, deszcz", noc: true, wieczor: false, deszcz: true, snieg: false }, { opis: "wieczór, śnieg", noc: false, wieczor: true, deszcz: false, snieg: true }];
  let nScen = 0, bieznie = 0; const t0 = Date.now(); const portyZnane = (r: string) => PORTY.has(r);
  for (const [i, k] of proby.entries()) {
    const w = WARIANTY[i % WARIANTY.length], lekka = i % 2 === 1;
    const klub = { id: `A${i}`, nazwa: k.nazwa, miasto: k.miasto, poziom: k.poziom, pojemnosc: k.poj, ...(k.stadion ? { stadion: k.stadion } : {}), obiekty: {}, murawa: i % 5 === 3 ? "sztuczna" : "naturalna" } as never;
    const nazwa = `${k.nazwa} (poz. ${k.poziom}, ${k.poj} m., ${w.opis}${lekka ? ", lekka" : ""})`;
    let st; try { st = await cisza(() => zbudujStadion(null, klub, { ...w, widzowie: Math.round(k.poj * 0.7), lekka, mroz: w.snieg } as never)); }
    catch (e) { blad("wyjątek budowy", nazwa, String(e).slice(0, 200)); continue; }
    nScen++;
    const scena = new THREE.Scene(); scena.add(st.grupa);
    const sw = await cisza(() => swiatla(scena, w.noc, false, lekka, w.wieczor, w.snieg ? "snieg" : w.deszcz ? "deszcz" : undefined));
    przegladSceny(nazwa, scena);
    try { const { ksztaltRealny } = await import("../../src/ui/three/ksztaltTrybun"); if (ksztaltRealny(klub)?.bieznia) bieznie++; } catch { /* */ }
    // przenikanie: bryły na murawie i w pasie bezpieczeństwa (tester kolizji całej sceny)
    for (const kol of kolizjeSceny(st.grupa, DL, SZ, { klub: k.nazwa, poj: k.poj, poziom: k.poziom }).slice(0, 3)) blad("przenikanie", nazwa, `${kol.strefa === "murawa" ? "bryła na murawie" : "bryła w pasie bezpieczeństwa"}: ${kol.obiekt} x ${kol.x0}…${kol.x1} z ${kol.z0}…${kol.z1} h ${kol.y1}`);
    // wyposażenie boiska: ławki, bandy, barierki, tunel, maty — nie wchodzą w linie boiska i nie przenikają się nawzajem
    const grupy: { r: string; b: THREE.Box3; o: THREE.Object3D }[] = [];
    st.grupa.traverse((o) => { const r = o.userData?.wyposazenie as string | undefined; if (r && !(o.parent && wyposazenieOb(o.parent)) && widoczny(o)) { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) grupy.push({ r, b, o }); } });
    const wPolu = new THREE.Box3(new THREE.Vector3(-DL / 2 - 0.5, 0.05, -SZ / 2 - 0.5), new THREE.Vector3(DL / 2 + 0.5, 50, SZ / 2 + 0.5)), vv = new THREE.Vector3(), mi = new THREE.Matrix4(), mw = new THREE.Matrix4();
    for (const g of grupy) if (!["bramka", "choragiewka", "dach-rozsuwany"].includes(g.r) && g.b.intersectsBox(wPolu)) {
      // wierzchołki brył wyposażenia (ławki, bandy, barierki, maty, tunel) na liniach boiska albo w pasie 0,5 m za nimi
      let traf = 0, ob = "";
      g.o.traverse((x) => { const mm = x as THREE.Mesh; if (!mm.isMesh || !widoczny(mm) || traf) return; const pos = mm.geometry.attributes.position as THREE.BufferAttribute; const im = mm as THREE.InstancedMesh, n = im.isInstancedMesh ? im.count : 1;
        for (let k2 = 0; k2 < n && !traf; k2++) { if (im.isInstancedMesh) { im.getMatrixAt(k2, mi); mw.multiplyMatrices(mm.matrixWorld, mi); } else mw.copy(mm.matrixWorld); for (let q = 0; q < pos.count; q++) if (wPolu.containsPoint(vv.fromBufferAttribute(pos, q).applyMatrix4(mw))) { traf++; ob = `${sciezka(mm, st.grupa)} (${vv.x.toFixed(1)}, ${vv.y.toFixed(1)}, ${vv.z.toFixed(1)})`; break; } } });
      if (traf) blad("przenikanie", nazwa, `${g.r}: bryła na liniach boiska / w pasie 0,5 m za linią — ${ob}`);
    }
    const PARY = new Set(["lawka|barierka", "lawka|bandy", "barierka|lawka", "bandy|lawka"]);
    for (let a = 0; a < grupy.length; a++) for (let b = a + 1; b < grupy.length; b++) {
      const A = grupy[a], B = grupy[b]; if (!PARY.has(`${A.r}|${B.r}`)) continue;
      // bandy/barierka to długie belki — sprawdzamy realne trójkąty belki w pudełku ławki
      const [L, P] = A.r === "lawka" ? [A, B] : [B, A]; const lb = L.b.clone().expandByScalar(-0.05); let traf = 0;
      P.o.traverse((x) => { const mm = x as THREE.Mesh; if (!mm.isMesh) return; const pos = mm.geometry.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let q = 0; q < pos.count; q++) { v.fromBufferAttribute(pos, q).applyMatrix4(mm.matrixWorld); if (lb.containsPoint(v)) traf++; } });
      if (traf > 0) blad("przenikanie", nazwa, `${P.r} przechodzi przez ławkę rezerwowych (${sciezka(L.o, st.grupa)}, ${traf} wierzchołków w bryle ławki, z ${L.b.min.z.toFixed(1)}…${L.b.max.z.toFixed(1)})`);
    }
    // zgodność WebGL / WebGPU: materiały z własnym GLSL bez portu TSL i bez polityki — na WebGPU scena wraca do WebGL
    const zg = ocenZgodnosc(scena, portyZnane) as unknown as { pozycje?: { obiekt: string; material: string; polityka?: string }[] };
    const bezPolityki = (zg.pozycje ?? []).filter((p) => !p.polityka);
    if (bezPolityki.length) blad("WebGL/WebGPU", nazwa, `${bezPolityki.length} materiałów z GLSL bez portu TSL ani polityki WebGPU: ${[...new Set(bezPolityki.map((p) => p.obiekt))].slice(0, 4).join(", ")}`);
    // światło: wartości skończone, cień słońca obejmuje całe boisko (z postaciami do 2,5 m)
    const sl = sw.slonce; sl.updateMatrixWorld(); sl.target.updateMatrixWorld(); sl.shadow.updateMatrices(sl);
    const cam = sl.shadow.camera as THREE.OrthographicCamera; const v = new THREE.Vector3(); let poza = 0;
    for (const x of [-DL / 2 - 2, DL / 2 + 2]) for (const z of [-SZ / 2 - 2, SZ / 2 + 2]) for (const y of [0, 2.5]) { v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); if (v.x < cam.left || v.x > cam.right || v.y < cam.bottom || v.y > cam.top || -v.z < cam.near || -v.z > cam.far) poza++; }
    ok(poza === 0, "światło", nazwa, `cień słońca nie obejmuje całego boiska (${poza}/8 narożników poza kamerą cienia) — ucięty cień przy chorągiewce`);
    for (const l of [sw.slonce, sw.hemi, ...(sw.spoty ?? [])]) ok(Number.isFinite(l.intensity) && l.intensity >= 0 && Number.isFinite(l.position.y), "światło", nazwa, `światło ${l.type}: intensywność ${l.intensity}`);
    ok(sl.position.y > 0, "światło", nazwa, "słońce pod horyzontem w scenie dziennej");
    // skala całej sceny: boisko w metrach (Przepis 1: 90–120 × 45–90 m), bramki 7,32 m
    ok(DL >= 90 && DL <= 120 && SZ >= 45 && SZ <= 90, "skala", nazwa, `boisko ${DL}×${SZ} m poza Przepisem 1`);
    zwolnijScene(scena);
  }
  console.log(`   ${nScen} scen stadionów (${proby.length} obiektów: szczeble 1–9, < 150 miejsc, ${ue.slice(0, SZYBKO ? 1 : 4).length} UEFA; ${bieznie} z bieżnią) w ${Math.round((Date.now() - t0) / 1000)} s`);

  // ——— 2. bramka i linie wg IFAB (Przepis 1) ———
  console.log("\n2. Murawa, linie i bramki — Przepis 1 IFAB");
  const IF = await import("../../src/ui/three/liniiBoiska");
  const I = IF.IFAB;
  ok(I.szerLinii <= 0.12 && I.poleKarne.glebokosc === 16.5 && I.poleKarne.szerokosc === 40.32 && I.poleBramkowe.glebokosc === 5.5 && I.poleBramkowe.szerokosc === 18.32 && I.kolo === 9.15 && I.punktKarny === 11 && I.lukRozny === 1 && I.bramka.szer === 7.32 && I.bramka.wys === 2.44 && I.bramka.slupek <= 0.12,
    "IFAB", "stałe linii", "stałe linii boiska niezgodne z Przepisem 1");
  // linie: krawędź zewnętrzna linii = granica pola gry (linie należą do pól, które ograniczają)
  for (const [dl, sz] of [[105, 68], [100, 64], [90, 45], [120, 90]] as const) {
    const L = IF.planLinii(dl, sz), h = I.szerLinii / 2;
    const r = L.find((x) => x.rodzaj === "ramka" && x.nazwa === "boisko")!;
    ok(Math.abs(r.hx + h - dl / 2) < 1e-6 && Math.abs(r.hz + h - sz / 2) < 1e-6, "IFAB", `linie ${dl}×${sz}`, `linia boczna/bramkowa nie leży na granicy pola gry (środek ${r.hx.toFixed(2)} zamiast ${(dl / 2 - h).toFixed(2)})`);
    const pk = L.find((x) => x.nazwa === "poleKarne")!, pb = L.find((x) => x.nazwa === "poleBramkowe")!;
    ok(Math.abs(dl / 2 - (pk.cx! - pk.hx - h) - 16.5) < 1e-6 && Math.abs(pk.hz + h - 20.16) < 1e-6, "IFAB", `linie ${dl}×${sz}`, `pole karne: głębokość ${(dl / 2 - (pk.cx! - pk.hx - h)).toFixed(3)} m, połowa szerokości ${(pk.hz + h).toFixed(3)} m (Przepis 1: 16,5 m od wewnętrznej strony słupka, linie w polu)`);
    ok(Math.abs(dl / 2 - (pb.cx! - pb.hx - h) - 5.5) < 1e-6 && Math.abs(pb.hz + h - 9.16) < 1e-6, "IFAB", `linie ${dl}×${sz}`, `pole bramkowe: ${(dl / 2 - (pb.cx! - pb.hx - h)).toFixed(3)} × ${(2 * (pb.hz + h)).toFixed(3)} m (Przepis 1: 5,5 × 18,32 m)`);
  }
  // shader murawy (tryb pełny) i tekstura canvas (tryb lekki) liczą linie z tego samego planu
  const mur = czytaj("src/ui/three/zasoby/murawa.ts"), sd = czytaj("src/ui/three/stadion3d.ts");
  ok(/glslLinii\(/.test(mur) && !/20\.16|9\.16|8\.25/.test(mur), "IFAB", "murawa PBR", "shader murawy ma własne liczby linii zamiast planu z liniiBoiska.ts");
  ok(/planLinii\(DL, SZ\)/.test(sd) && !/L\(0\.5\)|T\(SZ \/ 2 - 20\.16\)/.test(sd), "IFAB", "murawa lekka", "tekstura murawy trybu lekkiego rysuje linie poza planem z liniiBoiska.ts (przesunięte/za szerokie)");
  ok(IF.szerLiniiPx(1024, 105) <= 2.05 && IF.szerLiniiPx(2048, 105) <= 2.6, "IFAB", "murawa lekka", `linia na teksturze ${IF.szerLiniiPx(1024, 105).toFixed(2)} px (≤ 2 px: 12 cm z minimum czytelności)`);
  // bramka: wewnętrzna odległość słupków 7,32 m, spód poprzeczki 2,44 m, słupek na linii bramkowej
  const bg = bramka(1, true); bg.updateMatrixWorld(true); const slupki: THREE.Box3[] = []; let poprz: THREE.Box3 | undefined;
  bg.children.forEach((ch) => { const b = new THREE.Box3().setFromObject(ch); if (ch.name === "slupek") slupki.push(b); else if (ch.name === "poprzeczka") poprz = b; });
  przegladSceny("bramka z siatką", bg);
  if (ok(slupki.length === 2 && !!poprz, "IFAB", "bramka", "bramka bez dwóch słupków i poprzeczki")) {
    const wew = Math.max(...slupki.map((s) => s.min.z)) - Math.min(...slupki.map((s) => s.max.z));
    ok(Math.abs(wew - 7.32) < 0.005, "IFAB", "bramka", `odległość wewnętrzna słupków ${wew.toFixed(3)} m (Przepis 1: 7,32 m)`);
    ok(Math.abs(poprz!.min.y - 2.44) < 0.005, "IFAB", "bramka", `spód poprzeczki ${poprz!.min.y.toFixed(3)} m nad murawą (Przepis 1: 2,44 m)`);
    const sx = slupki[0], szer = sx.max.x - sx.min.x;
    ok(Math.abs(sx.max.x - DL / 2) < 0.005 && szer <= 0.121, "IFAB", "bramka", `słupek x ${sx.min.x.toFixed(3)}…${sx.max.x.toFixed(3)}: zewnętrzna krawędź słupka nie na zewnętrznej krawędzi linii bramkowej (${(DL / 2).toFixed(2)})`);
    const siatka = bg.getObjectByName("siatka"); if (siatka) { const b = new THREE.Box3().setFromObject(siatka); ok(b.min.x >= DL / 2 - 0.13 && b.min.y > -0.02, "przenikanie", "bramka", `siatka przed linią bramkową albo pod ziemią (x od ${b.min.x.toFixed(2)}, y od ${b.min.y.toFixed(2)})`); }
  }
  // piłka: jedna stała promienia dla fizyki i siatki (świadomie powiększona dla czytelności z kamery TV)
  const FP = await import("../../src/ui/three/fizykaPilki"); const m3 = czytaj("src/ui/three/Mecz3D.tsx");
  ok(FP.R_PILKI >= 0.11 && FP.R_PILKI <= 0.22, "skala", "piłka", `promień piłki ${FP.R_PILKI} m`);
  ok(!/new THREE\.SphereGeometry\(0\.2, 32, 22\)/.test(m3) && /SphereGeometry\(R_FIZ, 32, 22\)/.test(m3), "skala", "piłka", "siatka piłki meczu ma własny promień zamiast R_PILKI (fizyka i obraz rozjadą się przy zmianie)");
  { const pil = new THREE.Mesh(new THREE.SphereGeometry(FP.R_PILKI, 32, 22), new THREE.MeshStandardMaterial()); pil.position.y = FP.R_PILKI; const s = new THREE.Scene(); s.add(pil); przegladSceny("piłka", s); s.updateMatrixWorld(true); ok(Math.abs(new THREE.Box3().setFromObject(pil).min.y) < 1e-3, "pod ziemią", "piłka", "piłka w spoczynku nie leży na murawie"); }
  return { zbudujStadion, swiatla, zwolnijScene, DL, SZ };
}

// ——— 3. wycieki: wielokrotne budowanie i sprzątanie tej samej sceny ———
async function audytWyciekow(f: Awaited<ReturnType<typeof audytStadionow>>) {
  console.log("\n3. Wycieki — budowa i sprzątanie sceny stadionu 3× (zwolnijScene jak przy wyjściu z meczu)");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  for (const [poz, lekka] of [[1, false], [4, true], [8, false]] as const) {
    const k = SCIEZKI[0].ligi[poz - 1].kluby[0];
    const klub = { id: "W", nazwa: k.nazwa, miasto: k.miasto, poziom: poz, pojemnosc: [20000, 3000, 400][poz === 1 ? 0 : poz === 4 ? 1 : 2], obiekty: {}, murawa: "naturalna" } as never;
    const nazwa = `${k.nazwa} (poz. ${poz}${lekka ? ", lekka" : ""})`; const nTex: number[] = [], nGeo: number[] = [];
    for (let i = 0; i < 3; i++) {
      const t0 = utworzone.tex.length, g0 = utworzone.geo.length;
      const sc = new THREE.Scene();
      const st = await cisza(() => f.zbudujStadion(null, klub, { noc: i === 1, wieczor: false, snieg: false, deszcz: i === 2, widzowie: 5000, lekka } as never)); sc.add(st.grupa);
      await cisza(() => f.swiatla(sc, i === 1, false, lekka, false));
      const wScenie = new Set<THREE.BufferGeometry>(); sc.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) wScenie.add(g); });
      f.zwolnijScene(sc);
      const zostaly = utworzone.tex.slice(t0).filter((t) => !zwolnione.has(t)); nTex.push(zostaly.length);
      if (process.env.A3D_DBG && i === 2) for (const t of zostaly) console.log("  [dbg] tekstura bez dispose:", t.constructor.name, t.name, String((t.image as { src?: string })?.src ?? "").slice(0, 50), (stosy.get(t) ?? "").split("\n").slice(2, 7).map((x) => x.trim().replace(/.*gra-menedzer\//, "")).join(" < "));
      nGeo.push(utworzone.geo.slice(g0).filter((g) => wScenie.has(g) && !zwolnione.has(g)).length);
    }
    // 1. budowa może zostawić pamięć podręczną (tekstury murawy, atlasy); kolejne budowy tej samej sceny — nic nowego
    ok(nTex[1] === 0 && nTex[2] === 0, "wyciek", nazwa, `tekstury bez dispose po zwolnijScene: ${nTex.join(" / ")} (budowa 1/2/3) — każde wejście w mecz zostawia je w pamięci GPU`);
    ok(nGeo.every((n) => n === 0), "wyciek", nazwa, `geometrie sceny bez dispose: ${nGeo.join(" / ")}`);
  }
}

// ——— 4. postacie ———
async function audytPostaci() {
  console.log("\n4. Postacie — zawodnicy (senior, junior, dziecko, bramkarz), sędziowie, sztab, kibice 3D");
  const PM = await import("../../src/ui/three/pilkarzModel");
  const ZW = await import("../../src/ui/three/zawodnik3d");
  const { budowaOsoby } = await import("../../src/engine/budowa");
  const { dnaOsoby } = await import("../../src/engine/dna");
  const gotowy = await cisza(async () => { const r = await PM.ladujModelPilkarza(); for (let i = 0; i < 40 && !PM.modeleGotowe(); i++) await new Promise((x) => setTimeout(x, 50)); return r; });
  if (!ok(gotowy, "postać", "model", "model piłkarza (GLB) nie wczytał się headless")) return;
  const CZESCI = ["Koszulka", "Spodenki", "Getry", "Buty", "Skora", "Dlonie"];
  const osoby: { opis: string; wzrost: number; wiek: number; rola: "zawodnik" | "bramkarz" | "sedzia" | "trener"; o: Record<string, unknown> }[] = [];
  const ile = SZYBKO ? 4 : 12;
  for (let i = 0; i < ile; i++) {
    const wiek = [9, 12, 15, 17, 19, 24, 31, 36][i % 8], wzrost = wiek <= 9 ? 132 + (i % 5) * 3 : wiek <= 12 ? 148 + (i % 7) * 3 : wiek <= 15 ? 165 + (i % 6) * 3 : 170 + (i * 7) % 28;
    const rola = i % 6 === 5 ? "bramkarz" : "zawodnik";
    osoby.push({ opis: `${rola} ${wiek} l., ${wzrost} cm`, wzrost, wiek, rola, o: { koszulka: "#1e5bff", spodenki: "#ffffff", getry: "#1e5bff", nr: 1 + i, seed: 100 + i, rola, ...(rola === "bramkarz" ? { rekawiczki: "#222", rekawiceBr: {} } : {}) } });
  }
  osoby.push({ opis: "sędzia", wzrost: 182, wiek: 35, rola: "sedzia", o: { koszulka: "#f2e600", spodenki: "#111111", getry: "#111111", nr: 0, seed: 901, sedzia: true, rola: "sedzia" } });
  osoby.push({ opis: "trener (sztab, odzież cywilna)", wzrost: 178, wiek: 48, rola: "trener", o: { koszulka: "#1b2a4d", spodenki: "#1b2a4d", getry: "#1b2a4d", nr: 0, seed: 902, cywil: true, rola: "trener", osoba: "trener-test" } });
  const wzrosty: string[] = [];
  for (const [i, os] of osoby.entries()) {
    const id = `A3D-${i}`, dna = dnaOsoby(os.rola === "bramkarz" ? "bramkarz" : os.rola === "sedzia" ? "sedzia" : os.rola === "trener" ? "trener" : "zawodnik", id);
    const bud = budowaOsoby({ wzrost: os.wzrost, id, dna }, os.rola === "trener" ? "trener" : os.rola, { wiek: os.wiek, pozycja: os.rola === "bramkarz" ? "BR" : undefined });
    const p = await cisza(() => ZW.stworzPostac({ ...(os.o as never), model: true, dna, budowa: bud, twarzOs: { dna, seed: id, rola: os.rola, wiek: os.wiek } as never, lekka: i % 3 === 2 }));
    licz.postacie++;
    const sc = new THREE.Scene(); sc.add(p.g); sc.updateMatrixWorld(true);
    przegladSceny(`postać: ${os.opis}`, sc, { zfight: false });
    if (!ok(!!p.rig, "postać", os.opis, "postać bez szkieletu (zapas proceduralny zamiast modelu)")) continue;
    // części ciała i stroju (cywil: bez getrów/spodenek meczowych)
    const czesci = new Set<string>(); let glowa = false;
    p.g.traverse((o) => { const c = o.userData?.czesc as string | undefined; if (c && widoczny(o)) czesci.add(c); if (/Head|glowa|Glowa/i.test(o.name)) glowa = true; });
    const wym = os.rola === "trener" ? ["Buty", "Skora", "Dlonie"] : CZESCI;
    const brak = wym.filter((c) => !czesci.has(c)); ok(!brak.length, "postać bez elementu", os.opis, `brak części: ${brak.join(", ")}`);
    ok(glowa && !!p.g.userData.twarz, "postać bez elementu", os.opis, `${glowa ? "" : "brak kości głowy; "}${p.g.userData.twarz ? "" : "brak twarzy z DNA"}`);
    // kończyny: obie dłonie i obie stopy w szkielecie
    const kosci: string[] = []; p.g.traverse((o) => { if ((o as THREE.Bone).isBone) kosci.push(o.name); });
    for (const re of [/hand.*L|L.*hand|Hand_?L|LeftHand/i, /hand.*R|R.*hand|Hand_?R|RightHand/i, /foot.*L|L.*foot|Foot_?L|LeftFoot/i, /foot.*R|R.*foot|Foot_?R|RightFoot/i])
      ok(kosci.some((k) => re.test(k)), "postać bez kończyny", os.opis, `brak kości ${re.source.split("|")[0]} (kości: ${kosci.slice(0, 8).join(",")}…)`);
    // wzrost i stopy na ziemi (poza bazowa ze szkieletem)
    const b = new THREE.Box3(); const v = new THREE.Vector3();
    p.g.traverse((o) => { const sm = o as THREE.SkinnedMesh; if (!sm.isSkinnedMesh || !widoczny(sm) || !sm.skeleton) return; sm.skeleton.update(); const pos = sm.geometry.attributes.position; for (let q = 0; q < pos.count; q += 3) { sm.getVertexPosition(q, v); v.applyMatrix4(sm.matrixWorld); b.expandByPoint(v); } });
    if (ok(!b.isEmpty(), "postać", os.opis, "brak siatek ze szkieletem")) {
      const h = b.max.y - b.min.y, cel = os.wzrost / 100;
      ok(Math.abs(b.min.y) < 0.05, "pod ziemią", os.opis, `stopy na wysokości ${b.min.y.toFixed(3)} m (powinny być na murawie)`);
      wzrosty.push(`${os.opis.split(",")[0]} ${h.toFixed(2)}/${cel.toFixed(2)} m`);
      ok(Math.abs(h - cel) / cel < 0.07, "skala", os.opis, `wysokość modelu ${h.toFixed(2)} m przy wzroście ${cel.toFixed(2)} m (junior/senior w złej skali)`);
    }
    ZW.animuj(p, 6, 0.1); sc.updateMatrixWorld(true); przegladSceny(`postać w biegu: ${os.opis}`, sc, { zfight: false, ziemia: false });
    sc.clear();
  }
  console.log(`   ${osoby.length} postaci (model/wzrost): ${wzrosty.join("; ")}`);
  // kibice 3D (bliski LOD): geometria z częściami ciała
  const K = await import("../../src/ui/three/zasoby/kibic3d");
  const gk = K.geometriaKibica3D(); const sc = new THREE.Scene(); sc.add(new THREE.Mesh(gk, new THREE.MeshLambertMaterial())); przegladSceny("kibic 3D (geometria)", sc, { zfight: false });
}

// ——— 5. pogoda, mgła, pory dnia (studio pogody meczu) ———
async function audytPogody() {
  console.log("\n5. Pogoda i światło — deszcz, śnieg, mgła, słońce; dzień, wieczór, noc (studio pogody meczu)");
  const PS = await import("../../src/ui/three/pogodaSwiatlo");
  const { zbudujStadion, swiatla } = await import("../../src/ui/three/stadion3d");
  const nic = () => {}; const renderer = { toneMappingExposure: 1, info: { render: { frame: 0 } }, capabilities: { isWebGL2: true, getMaxAnisotropy: () => 8 }, getPixelRatio: () => 1, getRenderTarget: () => null, setRenderTarget: nic, render: nic, compile: nic, clear: nic, getSize: (v: THREE.Vector2) => v.set(1024, 576), getDrawingBufferSize: (v: THREE.Vector2) => v.set(1024, 576), getClearColor: (c: THREE.Color) => c, getClearAlpha: () => 1, setClearColor: nic, shadowMap: { enabled: true, type: 2 }, xr: { enabled: false }, outputColorSpace: "srgb", toneMapping: 4, extensions: { get: () => null, has: () => false } } as unknown as THREE.WebGLRenderer;
  const klub = { id: "P", nazwa: "Audyt Pogody", miasto: "Kraków", poziom: 2, pojemnosc: 8000, obiekty: {}, murawa: "naturalna", oswietlenie: true } as never;
  const st = await cisza(() => zbudujStadion(null, klub, { noc: false, snieg: false, deszcz: false, widzowie: 0, lekka: true } as never));
  const daty = SZYBKO ? [new Date(2026, 0, 15), new Date(2026, 6, 10)] : [new Date(2026, 0, 15), new Date(2026, 3, 12), new Date(2026, 6, 10), new Date(2026, 9, 20)];
  let n = 0;
  for (const data of daty) for (const pogoda of ["slonce", "deszcz", "snieg", "mgla"] as const) for (const godz of SZYBKO ? ["15:00", "20:45"] : ["12:30", "17:30", "20:45"]) {
    const plan = PS.planPogodySwiatla({ data, godz, klub: { nazwa: "Audyt Pogody", miasto: "Kraków", poziom: 2, oswietlenie: true }, pogoda, ziarno: 7 });
    const opis = `${data.toISOString().slice(0, 10)} ${godz} ${pogoda} → ${plan.pogoda}/${plan.opad.rodzaj}`;
    ok([plan.ekspozycja, plan.wysSt, plan.temp, plan.mgla.widocznosc, plan.zachm].every(Number.isFinite), "NaN/Infinity", opis, "plan pogody z NaN");
    ok(plan.opad.rodzaj !== "snieg" || PS.sniegDozwolony(data, plan.temp), "pogoda", opis, `śnieg przy ${plan.temp} °C poza zimą`);
    const scena = new THREE.Scene(); scena.add(st.grupa);
    const noc = plan.wysSt < -4, sw = await cisza(() => swiatla(scena, noc, plan.pogoda === "mgla", true, !noc && plan.wysSt < 12, plan.opad.rodzaj === "brak" ? undefined : plan.opad.rodzaj));
    let studio: ReturnType<typeof PS.studioPogodySwiatla> | undefined;
    try { studio = await cisza(() => PS.studioPogodySwiatla({ scena, renderer, sw, plan, stad: { grupa: st.grupa, reflektory: [], siatki: [] }, lekka: true })); }
    catch (e) { blad("wyjątek budowy", opis, `studio pogody: ${String(e).slice(0, 160)}`); continue; }
    n++;
    const kam = new THREE.PerspectiveCamera(34, 1.6, 0.5, 900); kam.position.set(0, 30, 86); kam.lookAt(0, 0, 0); kam.updateMatrixWorld();
    for (let t = 0; t < 3; t++) studio.aktualizuj(t * 0.5, kam, new THREE.Vector3());
    const f = scena.fog as THREE.Fog | null;
    if (f) ok(Number.isFinite(f.near) && Number.isFinite(f.far) && f.far > f.near && f.near >= 0, "pogoda", opis, `mgła sceny near ${f.near} far ${f.far}`);
    if (plan.pogoda === "mgla" && f) ok(f.far < 420, "pogoda", opis, `mgła: widoczność ${f.far.toFixed(0)} m — mgły nie widać`);
    if (plan.pogoda !== "mgla" && f) ok(f.far > 160, "pogoda", opis, `bez mgły widoczność tylko ${f.far.toFixed(0)} m — zamglone boisko`);
    if (plan.opad.rodzaj !== "brak") ok(!!studio.opady, "pogoda", opis, "opad w planie, a scena bez cząstek opadu");
    if (studio.opady) {
      const s2 = new THREE.Scene(); s2.add(studio.opady.grupa.clone()); przegladSceny(`opady: ${opis}`, s2, { ziemia: false, zfight: false });
      let pkt = 0; studio.opady.grupa.traverse((o) => { const g = (o as THREE.Points).geometry; if (g?.attributes?.position) pkt += g.attributes.position.count; }); ok(pkt > 0, "pogoda", opis, "opady bez cząstek");
    }
    ok(Number.isFinite(renderer.toneMappingExposure) && renderer.toneMappingExposure > 0.2 && renderer.toneMappingExposure < 3, "światło", opis, `ekspozycja ${renderer.toneMappingExposure}`);
    przegladSceny(`niebo: ${opis}`, (() => { const s = new THREE.Scene(); s.add(studio.niebo.mesh.clone()); return s; })(), { ziemia: false, zfight: false });
    for (const o of [...scena.children]) if (o !== st.grupa) scena.remove(o);
  }
  console.log(`   ${n} planów pogody i światła (pory roku × pogoda × godzina)`);
}

// ——— 6. sceny rozmów i menu: konferencja (scenografia), statyczna kontrola pozostałych ———
async function audytWnetrz() {
  console.log("\n6. Wnętrza — sale konferencyjne (wszystkie szczeble), szatnia, tunel, menu (kontrola kodu)");
  const SK = await import("../../src/ui/three/zywePostacie/scenografiaKonferencji");
  for (const poziom of SZYBKO ? [1, 8] : [1, 3, 5, 7, 9]) {
    const plan = SK.planScenografii(poziom), sc = new THREE.Scene();
    try { await cisza(() => SK.budujScenografie(sc, plan, { nazwa: "Audyt", sponsorzy: ["Firma A", "Firma B"], k1: "#c8102e", k2: "#ffffff", herb: null })); }
    catch (e) { blad("wyjątek budowy", `konferencja poz. ${poziom}`, String(e).slice(0, 160)); continue; }
    przegladSceny(`konferencja poz. ${poziom} (${plan.sala})`, sc, { ziemia: true });
  }
  // sceny React (Szatnia3D, Rozmowa3D, Prezentacja3D, Stadion3DMenu, Trofea3D…): renderer z fabryki, sprzątanie przy odmontowaniu
  for (const p of ["Szatnia3D", "Rozmowa3D", "Konferencja3D", "Prezentacja3D", "Stadion3DMenu", "Stadion3DWidok", "Mecz3D", "Trofea3D", "CeremoniaMistrzostwa3D", "LosowanieUefa3D", "BazaTreningowa3D", "Biuro3D", "Cwiczenia3D"]) {
    const t = czytaj(`src/ui/three/${p}.tsx`);
    ok(/zwolnijWidok|zwolnijScene|sz\.zwolnij|zamknijScene|\.zwolnij\(\)/.test(t), "wyciek", p, "scena bez sprzątania (zwolnijWidok/zwolnijScene) przy odmontowaniu");
    if (p !== "Mecz3D") ok(!/new THREE\.WebGLRenderer\(/.test(t), "WebGL/WebGPU", p, "własny WebGLRenderer zamiast fabryki renderera (brak WebGPU i zapasu)");
  }
}

async function main() {
  const t0 = Date.now();
  const f = await audytStadionow();
  await audytWyciekow(f);
  await audytPostaci();
  await audytPogody();
  await audytWnetrz();
  const wgTypu = new Map<string, Wykrycie[]>(); for (const w of wykrycia) (wgTypu.get(w.typ) ?? wgTypu.set(w.typ, []).get(w.typ)!).push(w);
  console.log(`\nAUDYT 3D${SZYBKO ? " (skrót)" : ""}: ${licz.sceny} scen/zestawów, ${licz.siatki} siatek, ${licz.trojkaty.toLocaleString("pl-PL")} trójkątów, ${licz.instancje.toLocaleString("pl-PL")} instancji, ${licz.postacie} postaci, ${licz.materialy} materiałów — ${Math.round((Date.now() - t0) / 1000)} s`);
  if (ostrzezenia.size) { console.log(`Ostrzeżenia (poza zakresem, do przekazania): ${ostrzezenia.size}`); for (const o of ostrzezenia) console.log(`  ! ${o}`); }
  if (!wykrycia.length) { console.log("OK — audyt 3D bez wykryć"); process.exit(0); }
  console.log(`WYKRYCIA (${wykrycia.length}):`);
  for (const [typ, l] of wgTypu) { console.log(`  [${typ}] ${l.length}×`); for (const w of l.slice(0, process.argv.includes("--wszystko") ? 999 : 6)) console.log(`     • ${w.scena}: ${w.opis}`); }
  process.exit(1);
}
void main();
