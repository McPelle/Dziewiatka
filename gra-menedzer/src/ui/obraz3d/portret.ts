// AW1 — awatar z menu to ta sama osoba co na boisku: popiersie TEJ SAMEJ postaci 3D (zawodnik3d.stworzPostac: głowa z DNA, skóra, oczy, brwi, zarost, włosy, okulary,
// kołnierz i koszulka kompletu), w kadrze i na tle dotychczasowego portretu. Dawniej portret miał własną siatkę głowy i własny shader, więc każda poprawka twarzy na boisku
// rozjeżdżała się z awatarem (inna siła rysów, inna cera, inne włosy). Dawny portret (three/twarz3d.ts) zostaje jako zapas, gdy modelu postaci nie ma.
// Kawałek leniwy (import() z twarz3d.portret3d); wspólny renderer obrazów 3D (renderer.ts) — bez dodatkowego kontekstu WebGL.
import * as THREE from "three";
import { ladujModelPilkarza } from "../three/pilkarzModel";
import { stworzPostac, ustawPozeZdjecia } from "../three/zawodnik3d";
import { DOPAS_S, DOPAS_T, wlosyDoObrazka, zapomnijWlosyObrazkow } from "../three/wlosy/wlosyModelu";
import { dnaTwarzy, parametryTwarzy, type OsobaTwarzy } from "../three/twarzParametry";
import { FS_TLO, VS_TLO, kluczStrojuPortretu, projektStrojuPortretu, ustawKamerePortretu, type WidokGlowy } from "../three/twarz3d";
import { malujProjekt, malujRekawy, wlaczRekawy } from "../three/wzorStroju";
import "../three/sprzatanie"; // bezpieczne compileAsync
import { zasobySceny } from "../jakosc4k/zasobyKarty";
import { oddajZasoby, oddechPracy, otoczenieObrazow, poZwolnieniu, przygotujRender, ustawRozmiar, zRendererem } from "./renderer";
import { hakiKlatki, zamrozKsztalty } from "./zamrozKsztalty";
import { mapyDoKadru } from "./mapyDoKadru";
import { poGpu } from "./gpu";

const IOS = typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent ?? "") || (/Macintosh/.test(navigator.userAgent ?? "") && (navigator.maxTouchPoints ?? 0) > 1));
/** Części postaci, których popiersie nie pokazuje (kadr kończy się na barkach). */
const PONIZEJ = new Set(["Spodenki", "Getry", "Buty", "Lajkry", "Skarpety", "Dlonie", "KolnierzButa", "Sznurowki", "Spodnie", "Stopy", "SkoraLod", "StrojLod", "Przedramie"]);
/** Zdjęcie drużyny i skaner twarzy: sama głowa z szyją (bez stroju). */
const STROJ = /^(Koszulka|Kolnierz|Obszycie|Stojka)/;

// płótna kompletów: lista zawodników jednego klubu maluje strój raz
interface Komplet { p: HTMLCanvasElement; r: HTMLCanvasElement | null; tp?: THREE.Texture; tr?: THREE.Texture }
const stroje = new Map<string, Promise<Komplet>>(), STROJE_MAX = IOS ? 3 : 8, tekstura = (c: HTMLCanvasElement): THREE.Texture => { const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; x.userData.wspolna = true; return x; };
function plotnaStroju(o: OsobaTwarzy) {
  const k = kluczStrojuPortretu(o), z = stroje.get(k); if (z) { stroje.delete(k); stroje.set(k, z); return z; }
  const w = (async () => { const pr = projektStrojuPortretu(o), p = document.createElement("canvas"); let r: HTMLCanvasElement | null = document.createElement("canvas");
    try { await Promise.all([malujProjekt(pr, 512, p, { rekawy: "osobno" }), malujRekawy(pr, 256, r, { staly: true })]); } catch { r = null; try { await malujProjekt(pr, 512, p); } catch { /* sam kolor koszulki */ } } return { p, r } as Komplet; })();
  stroje.set(k, w); while (stroje.size > STROJE_MAX) { const [k0, s0] = stroje.entries().next().value as [string, typeof w]; stroje.delete(k0); void s0.then((s) => { setTimeout(() => { s.tp?.dispose(); s.tr?.dispose(); s.p.width = s.p.height = 1; if (s.r) s.r.width = s.r.height = 1; }, 4000); }); } return w;
}
const hasz = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Zdjęcie jak z sesji klubowej: dłuższy obiektyw z ok. 3 m i z wysokości piersi. Z 1,3 m i na wprost nos i usta wychodziły za duże, usta jak wydęte, a twarz „spode łba”.
 *  POMIAR (28 oficjalnych portretów jednej drużyny, punkty twarzy): głowa względem obiektywu ok. 12° bardziej „od dołu” niż u nas. `DALEJ` — ile razy dalej, `Z_DOLU` — o ile niżej [rad]. */
const DALEJ = 2.4, Z_DOLU = 0.11;
/** Każdy trzyma głowę trochę inaczej: ±3° wokół średniej (z ziarna osoby). POMIAR na tych samych portretach: góra ucha 0,38 ± 0,15 i dół 1,23 ± 0,19 odległości brew–podstawa nosa pod brwią. */
const zDolu = (ziarno: number) => Z_DOLU + (((ziarno * 17.3) % 1) - 0.5) * 0.11;
/** Nastrój z karty osoby (jak twarzParametry): lekki uśmiech albo zawód. */
const minaNastroju = (n = 0): Record<string, number> | null => (n > 0.35 ? { radosc: 0.27 } : n < -0.35 ? { smutek: 0.21, zlosc: 0.05 } : null);

// Poprzednia osoba czeka na następną tylko dla materiałów: trzymają skompilowane shadery (three.js kasuje program z ostatnim materiałem) — bez tego każdy awatar z listy kompilował całą skórę, włosy
// i strój od nowa. 2.3.0 (pamięć telefonu): na karcie zostaje poza tym tylko to, z czego korzysta więcej niż jedna osoba (mapa skóry, oczy, tkaniny, strój klubu, ta sama fryzura). Dotąd sprzątanie
// widziało tylko mapy w polach materiałów, a mapy twarzy, nadruki i cienie schowane w uniformach zostawały po każdej osobie (ok. 1–3 MB, po 100 awatarach setki MB).
interface Osoba3D { scena: THREE.Scene; post: ReturnType<typeof stworzPostac> | null; mat: Set<object> }
let trzymana: Osoba3D | null = null, osob = 0; const uzycia = new WeakMap<object, number>();
function odloz(): void { const t = trzymana; trzymana = null; if (!t) return; try { t.post?.twarzM?.zwolnij(); } catch { /* */ } for (const m of t.mat) if (!(m as THREE.Material).userData?.wspolny) (m as THREE.Material).dispose(); t.scena.clear(); }
/** Po awatarze: osoba `ta` zostaje dla shaderów, z karty schodzi wszystko poza jej materiałami i zasobami wspólnymi (używanymi już drugi raz; po pierwszej osobie w sesji nie wiadomo jeszcze, co jest wspólne). */
function posprzataj(r: THREE.WebGLRenderer, ta: Osoba3D): void {
  ta.scena.environment = null; const u = zasobySceny(r, ta.scena); osob++; for (const x of u) uzycia.set(x, (uzycia.get(x) ?? 0) + 1); odloz(); trzymana = ta; oddajZasoby((x) => ta.mat.has(x) || (u.has(x) && (osob === 1 || uzycia.get(x)! > 1)));
}
poZwolnieniu(odloz);

export const diagAwatarow = { ile: 0, ms: 0, ostatni: {} as Record<string, number> };
/** Awatar osoby z jej postaci 3D → dataURL (JPEG; bez tła WebP/PNG z alfą). null — brak modelu albo WebGL (portret zapasowy z twarz3d). */
export async function awatarZPostaci(o: OsobaTwarzy, widok: WidokGlowy = {}): Promise<string | null> {
  if (!(await ladujModelPilkarza())) return null; const bezTla = !!o.przezroczyste, sama = bezTla && !o.popiersie, st = o.stroj ?? { baza: "#1f7a43", dodatek: "#ffffff" }, pl = sama ? null : await plotnaStroju(o);
  const rozm = widok.rozmiar ?? 256, nad = rozm <= 320 ? 2 : 1 /* dwa razy gęściej i zmniejszenie: gładkie włosy i brzegi na małym obrazku */, c = document.createElement("canvas"); c.width = c.height = rozm;
  const wynik = await zRendererem("awatar", async (r) => {
    const t0 = performance.now(); let t = t0; const czasy: Record<string, number> = {}, odc = (n: string) => { const x = performance.now(); czasy[n] = Math.round(x - t); t = x; };
    const scena = new THREE.Scene(), mat = new Set<object>(); let post: ReturnType<typeof stworzPostac> | null = null;
    try {
      const dna = dnaTwarzy(o), seed = hasz(o.seed || String(dna)) % 997, projekt = pl && pl.p.width > 1 ? { tex: (pl.tp ??= tekstura(pl.p)), gotowe: { value: 1 } } : undefined;
      post = wlosyDoObrazka(() => stworzPostac({ model: true, rola: o.rola, seed, dna, osoba: o.seed, twarzOs: { ...o, dna }, koszulka: st.baza, dodatek: st.dodatek, spodenki: st.baza, getry: st.baza, nr: 0, projekt, boso: true /* butów nie widać — ich model i podeszwa liczyły się dla każdej osoby */ }), 1); odc("postac"); const osoba = post;
      if (!post.twarzM) return null; await oddechPracy();
      const kosz = post.rig?.stroj?.kosz; if (kosz && pl?.r) wlaczRekawy(kosz, (pl.tr ??= tekstura(pl.r)), { value: 1 }, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
      try { ustawPozeZdjecia(post, "stoi", 0.35); } catch { /* postać bez szkieletu */ }
      if (post.rig) post.rig.skalaCzasu = 0; // 2.3.0: postać nie kołysze się między ustawieniem kadru a zdjęciem (co któryś awatar miał głowę kilka pikseli z boku, przy każdym przeliczeniu inaczej)
      const zywa = post.twarzM.zywa, mina = minaNastroju(o.nastroj); if (mina) post.twarzM.ustawEmocje(mina, 0.01); if (zywa) { zywa.wymusLod(2); zywa.nieruchoma = true; zywa.wymusWzrok({ yaw: Math.max(-0.35, Math.min(0.35, widok.obrot ?? 0)) * 0.8, pitch: sama || widok.pochylenie != null ? 0 : -0.4 * zDolu(parametryTwarzy(o).ziarno) /* oczy ku obiektywowi, który stoi niżej */ }); }
      let skora: THREE.SkinnedMesh | undefined; post.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const cz = String(m.userData?.czesc ?? ""); if (PONIZEJ.has(cz) || (sama && STROJ.test(cz)) || (sama && STROJ.test(m.name)) || (m.geometry instanceof THREE.CircleGeometry && !cz)) { m.visible = false; return; } m.frustumCulled = false; if (cz) { m.castShadow = true; m.receiveShadow = true; } if (cz === "Skora" && (m as THREE.SkinnedMesh).isSkinnedMesh) skora ??= m as THREE.SkinnedMesh; });
      scena.add(post.g); { const k0 = new THREE.PerspectiveCamera(17, 1, 0.1, 8); k0.position.set(0, 1.6, 1.4); wlosyDoObrazka(() => hakiKlatki(r, scena, k0, osoba.g)); } // poza ułożona do końca, zanim kadr stanie na głowie: pierwsze przeliczenie szkieletu bywało jeszcze w ruchu
      post.g.updateMatrixWorld(true); const glowa = post.g.getObjectByName("head"); if (!glowa || !skora) return null;
      // układ portretu → świat: przez kość głowy, więc kadr zawsze idzie za głową tej osoby (wzrost, postawa, wielkość głowy)
      const ik = skora.skeleton.bones.indexOf(glowa as THREE.Bone), M = new THREE.Matrix4().copy(glowa.matrixWorld).multiply(skora.skeleton.boneInverses[ik]).multiply(skora.bindMatrix).multiply(new THREE.Matrix4().compose(DOPAS_T, new THREE.Quaternion(), new THREE.Vector3().setScalar(1 / DOPAS_S)));
      const p = parametryTwarzy(o), kam = new THREE.PerspectiveCamera(17, 1, 0.1, 8); ustawKamerePortretu(kam, widok.obrot ?? p.odchylenie * (sama ? 1 : 0.5) /* oficjalne portrety są prawie na wprost */, sama, widok.pochylenie ?? 0); if (!sama) kam.position.sub(new THREE.Vector3(0, -0.062, -0.04)).multiplyScalar(1.05).add(new THREE.Vector3(0, -0.053, -0.04)); /* fryzura postaci jest wyższa niż dawnej głowy portretu — zapas nad czubkiem */ const kier = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion), poz = kam.position.clone();
      if (!sama && widok.pochylenie == null) { const L = 1.26, sr = poz.clone().addScaledVector(kier, L); kier.applyAxisAngle(new THREE.Vector3(kier.z, 0, -kier.x).normalize(), -zDolu(p.ziarno)); poz.copy(sr).addScaledVector(kier, -L * DALEJ); kam.fov = (2 * Math.atan(Math.tan((8.5 * Math.PI) / 180) / DALEJ) * 180) / Math.PI; kam.updateProjectionMatrix(); } // ten sam kadr, inny obiektyw
      const naSwiat = (v: THREE.Vector3) => v.clone().applyMatrix4(M), pozS = naSwiat(poz); kam.position.copy(pozS); kam.up.set(0, 1, 0).transformDirection(M).lerp(new THREE.Vector3(0, 1, 0), 0.5).normalize(); kam.lookAt(naSwiat(poz.clone().addScaledVector(kier, 1.2))); kam.updateMatrixWorld();
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; scena.environment = otoczenieObrazow(r); scena.environmentIntensity = 0.34;
      const srod = naSwiat(new THREE.Vector3(0, -0.03, -0.05)), sw = (x: number, y: number, z: number, k: number, i: number) => { const l = new THREE.DirectionalLight(k, i); l.position.copy(srod).add(new THREE.Vector3(x, y, z).transformDirection(M).multiplyScalar(2.4)); l.target.position.copy(srod); scena.add(l, l.target); return l; };
      const kl = sw(-0.62, 0.66, 1.42, 0xfff6ec, 2.25); sw(0.3, -0.12, 1.6, 0xfff3ec, 0.95) /* wypełnienie z przodu, jak dwie lampy w studiu: policzki tak jasne jak czoło (POMIAR na portretach; z samym światłem z góry były o 12 L* za ciemne) */; kl.castShadow = true; kl.shadow.mapSize.set(1024, 1024); Object.assign(kl.shadow.camera, { left: -0.34, right: 0.34, top: 0.34, bottom: -0.34, near: 0.5, far: 4.5 }); kl.shadow.bias = -0.0006; kl.shadow.normalBias = 0.006; kl.shadow.radius = 5; // klucz z lewej i z góry, cień brody na szyi
      sw(0.05, -1.05, 1.15, 0xfff1e4, 0.62) /* odbicie od jasnej koszulki i dolna lampa: POMIAR — pod brodą na portretach 27 L* ciemniej niż na policzku, u nas było 41 (czarna plama na szyi) */; sw(1.4, 0.0, 0.7, 0xe6ecfa, 0.5); sw(0.5, 0.75, -1.5, 0xe4ecff, 1.5); sw(-0.55, 0.6, -1.5, 0xffeedd, 0.8); /* kontry prawie zza głowy: rozjaśniają obrys, nie bok nosa */ scena.add(new THREE.HemisphereLight(0xe6ebf2, 0x554e48, 0.85));
      if (!bezTla) { const tlo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VS_TLO, fragmentShader: `${FS_TLO}`, depthWrite: false, depthTest: false, toneMapped: false })); tlo.frustumCulled = false; tlo.renderOrder = -1000; tlo.name = "tlo"; scena.add(tlo); }
      if (sama) r.clippingPlanes = [new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0).transformDirection(M), naSwiat(new THREE.Vector3(0, -0.142, -0.06)))];
      ustawRozmiar(r, rozm * nad, rozm * nad);
      // mina i oczy dochodzą przez dwie–trzy klatki; liczą się bez rysowania, a karta dostaje gotową głowę z jednym złożonym kształtem i mapami dobranymi do wielkości obrazka
      for (let i = mina ? 2 : 0; i > 0; i--) { await new Promise((ok) => setTimeout(ok, 60)); wlosyDoObrazka(() => hakiKlatki(r, scena, kam, osoba.g)); }
      mapyDoKadru(post.g, rozm * nad <= 640); wlosyDoObrazka(() => zamrozKsztalty(r, scena, kam, osoba.g)); scena.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const m of !mm ? [] : Array.isArray(mm) ? mm : [mm]) mat.add(m); });
      odc("scena"); if (!trzymana) await przygotujRender(r, scena, kam); /* następne osoby mają już shadery i wspólne siatki na karcie */ else { try { r.compile(scena, kam); } catch { /* skompiluje się przy rysowaniu */ } await oddechPracy(); } odc("przygotowanie");
      if (r.getContext().isContextLost()) return null; r.render(scena, kam); odc("render"); await poGpu(r.getContext()); if (r.getContext().isContextLost()) return null;
      const g = c.getContext("2d"); if (!g) return null; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(r.domElement, 0, 0, rozm, rozm); odc("odczyt"); diagAwatarow.ile++; diagAwatarow.ms += performance.now() - t0; diagAwatarow.ostatni = czasy; return true;
    } finally { r.clippingPlanes = []; posprzataj(r, { scena, post, mat }); zapomnijWlosyObrazkow(); }
  });
  if (!wynik) return null; const u = widok.png ? c.toDataURL("image/png") : !bezTla ? c.toDataURL("image/jpeg", 0.88) : (() => { const w = c.toDataURL("image/webp", 0.88); return w.startsWith("data:image/webp") ? w : c.toDataURL("image/png"); })(); c.width = c.height = 1; return u.length > 2000 ? u : null;
}
