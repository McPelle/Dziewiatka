// Jednolita skóra postaci (łatka 1.6, zgłoszenie gracza: skóra nogi w dwóch odcieniach — uda jaśniejsze, łydka nad getrem
// ciemniejsza i różowa; ramiona bledsze od twarzy). JEDNO źródło koloru i oświetlenia skóry dla całego ciała modelu pilkarzModel:
//  • siatka „Skora” (twarz, szyja, tułów, uda, kolana) — tekstura MakeHuman × mnożnik karnacji, ożywiona w shaderze twarzy
//    (twarzModelu.ts: nasycenie 1,08–1,38 wg jasności karnacji, ×1,08) — TA SAMA funkcja GLSL niżej;
//  • przedramiona i dłonie (osobny materiał z tą samą teksturą) — dostają tę samą funkcję w shaderze (doklejSkore);
//  • miejsca bez tekstury skóry — łydka nad opuszczonym getrem (shader getra) i dekolt (shader koszulki) — kolor płaski =
//    ta sama funkcja policzona na CPU dla średniej tekstury skóry w sąsiedztwie (funkcja jest liniowa względem albedo, więc
//    średnia po teksturze daje dokładnie średni kolor skóry obok), w przestrzeni liniowej jak shader;
//  • szorstkość: jedna stała SZORSTKOSC_SKORY dla materiału skóry i dla skóry w shaderze getra (wcześniej 1,0 vs 0,75 —
//    łydka lśniła inaczej niż udo).
// Wywołanie: ujednolicSkore(korzeń postaci) — po nałożeniu twarzy (twarzModelu.ustawTwarz) i w zawodnik3d (także bez twarzy).
import * as THREE from "three";
import { klonMaterialu } from "./klonMaterialu";
import { daneTSL, oznaczTSL } from "./renderer/zgodnosc"; // P16

/** Szorstkość skóry (materiał „Skora”, przedramiona, dłonie, łydka nad getrem). */
export const SZORSTKOSC_SKORY = 0.75;

/** Ożywienie karnacji (portret: „krew pod naskórkiem”) — tekstura × mnożnik wychodzi szarawa. jas — jasność karnacji
 *  (jasnoscKarnacji); jas ≤ 0 — bez ożywienia (postać bez twarzy z DNA). Wspólne dla twarzy, ciała, rąk, łydek i dekoltu. */
export const GLSL_SKORA_JEDNOLITA = /* glsl */ `
vec3 skoraJednolita(vec3 alb, float jas){
  if (jas <= 0.0) return alb;
  return max(mix(vec3(dot(alb, vec3(0.3, 0.55, 0.15))), alb, mix(0.96, 0.8, smoothstep(0.05, 0.22, jas))), 0.0) * mix(1.03, 1.11, smoothstep(0.05, 0.22, jas)); // grafika 4K: jasna karnacja mniej pomarańczowa i jaśniejsza (pomiar zbliżeń) // 2.1.20 (sesja 5, E2): było ×1,38 nasycenia i ×1,08 jasności — jasna karnacja żółto-pomarańczowa, „plastik” (pomiar vs Gra B N10)
}
`;

/** Światło rozproszone na skórze. Trawa i niebo barwią cień na zielono i niebiesko, a na zdjęciach piłkarzy w słońcu cień na twarzy jest ciepły, brązowoczerwony (światło wraca spod naskórka):
 *  barwa otoczenia wyrównana do ciepłej, odbicie trawy ledwo widoczne; ciepłego światła wieczoru nie rusza. Ciemna karnacja: w słabym świetle (cień trybun) jaśniejsza, jak doświetlenie twarzy
 *  przez realizatora, a w jasnym zostaje głęboki odcień osoby: dawne stałe, ciepłe doświetlenie rozjaśniało ją na każdym planie i dodawało czerwieni (pomarańczowy brąz).
 *  Wspólne dla twarzy, rąk, nóg i dalszych planów. `maska` — ile piksel ma skóry (włosy i zarost na skórze: 0 — sama barwa bez doświetlenia). */
export const swiatloKarnacji = (maska = "1.0"): string => `{ float mK = ${maska}, dK = 1.0 - smoothstep(0.035, 0.20, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))); vec3 aK = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(1e-3)); float iK = dot(aK, vec3(0.3, 0.6, 0.1)), sK = dot(reflectedLight.indirectSpecular, vec3(0.3, 0.6, 0.1)); aK = mix(aK, iK * mix(vec3(1.07, 0.99, 0.89), vec3(1.035, 0.985, 0.985), 1.0 - dK), 0.8 * smoothstep(1.16, 1.02, aK.r / max(aK.g, 1e-3))); vec3 bK = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), 0.16 * (1.0 - dK)); /* jasna skóra w cieniu: mniej nasycona, nie ceglasta */ dK *= mK; reflectedLight.indirectDiffuse = bK * aK * (1.0 + dK * mix(1.05, 0.15, smoothstep(0.3, 0.9, iK))); reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(sK), 0.7); }`;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** To samo co GLSL_SKORA_JEDNOLITA, na CPU (kolor liniowy). */
export function skoraJednolitaCPU(alb: THREE.Color, jas: number): THREE.Color {
  if (jas <= 0) return alb.clone();
  const l = alb.r * 0.3 + alb.g * 0.55 + alb.b * 0.15, t = smooth(0.05, 0.22, jas), k = 0.96 + (0.8 - 0.96) * t, w = 1.03 + (1.11 - 1.03) * t;
  const f = (c: number) => Math.max(0, l + (c - l) * k) * w;
  return new THREE.Color(f(alb.r), f(alb.g), f(alb.b));
}
/** Jasność karnacji dla ożywienia (z płaskiej karnacji twarzModelu: skoraPlaska). */
export const jasnoscKarnacji = (plaska: THREE.Color) => plaska.r * 0.3 + plaska.g * 0.55 + plaska.b * 0.15;

/** 2.1.20 (sesja 5, pkt 31): wilgoć skóry 0..1 — deszcz (ustawia ją ustawStanStroju razem z przemoczeniem stroju; w meczu pogoda
 *  jest wspólna dla wszystkich postaci, więc jeden uniform). Mokra skóra: niższa szorstkość (połysk wody), lekko ciemniejsza. */
export const WILGOC_SKORY = { value: 0 };

/** Stan skóry postaci zapisany na korzeniu (userData.skoraJednolita) przez ustawTwarz. */
export interface StanSkory { jas: { value: number }; /** pot 0..1 (wysiłek i zmęczenie — twarzZywa): połysk rąk i nóg, krople na twarzy */ pot: { value: number } }
export function stanSkory(korzen: THREE.Object3D): StanSkory {
  const ud = korzen.userData as { skoraJednolita?: StanSkory };
  return (ud.skoraJednolita ??= { jas: { value: 0 }, pot: { value: 0 } });
}

/** Wnętrze dłoni i spód palców: przy ciemnej karnacji wyraźnie jaśniejsze i cieplejsze niż grzbiet (skóra dłoni ma bardzo mało
 *  melaniny), przy jasnej tylko odrobinę bardziej różowe. */
const GLSL_WNETRZE_DLONI = /* glsl */ `vec3 wnetrzeDloni(vec3 c) { float zn = vSkP.x < 0.0 ? -1.0 : 1.0, dl = step(0.45, abs(vSkP.x)) * smoothstep(0.004, 0.03, dot(vec3(abs(vSkP.x), vSkP.yz) - vec3(0.556, 1.170, 0.223), vec3(0.34, -0.59, 0.74))), wn = dl * smoothstep(-0.05, 0.42, dot(normalize(vSkN), vec3(-0.351 * zn, -0.803, -0.481))); if (wn <= 0.0) return c; // kierunek wnętrza dłoni w pozie spoczynkowej — z kości nadgarstka, palca środkowego i kciuka
 
  float l = dot(c, vec3(0.3, 0.55, 0.15)), ciemna = 1.0 - smoothstep(0.06, 0.24, uSkJas); vec3 jasna = vec3(0.38, 0.235, 0.17) * (0.55 + 0.45 * smoothstep(0.35, 1.3, l / max(0.02, uSkJas))); return mix(c, mix(c * vec3(1.05, 0.94, 0.92), jasna, 0.72 * ciemna), wn); }`;
const doklejone = new WeakSet<THREE.Material>();
/** Materiał z teksturą skóry (przedramiona, dłonie, także z tatuażami): ta sama funkcja skóry co twarz i ciało. Łańcuch
 *  onBeforeCompile (poprzedni kod zostaje), wspólny uniform jasności karnacji postaci. */
export function doklejSkore(m: THREE.Material, st: StanSkory): void {
  if (doklejone.has(m) || (m as THREE.MeshStandardMaterial).userData?.twarz) return; // materiał twarzy ma funkcję w swoim shaderze
  doklejone.add(m);
  { const t = m.userData.tsl, d = daneTSL(m) as { jas?: unknown } | undefined; // P16: port WebGPU
    if (t === "mankiet" && d) d.jas = st.jas; else if (!t || t === "tkanina" || t === "skora") oznaczTSL(m, "skora", { jas: st.jas, mokro: WILGOC_SKORY }); }
  const poprz = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    poprz(sh, r);
    sh.uniforms.uSkJas = st.jas; sh.uniforms.uSkMokro = WILGOC_SKORY; sh.uniforms.uSkPotC = st.pot;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkP; varying vec3 vSkN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkP = position; vSkN = normal;");
    sh.fragmentShader = GLSL_SKORA_JEDNOLITA.replace("vec3 skoraJednolita", "varying vec3 vSkP; varying vec3 vSkN; uniform float uSkJas; uniform float uSkMokro; uniform float uSkPotC;\n" + GLSL_WNETRZE_DLONI + "\nvec3 skoraJednolita") + sh.fragmentShader
      .replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb = wnetrzeDloni(skoraJednolita(diffuseColor.rgb, uSkJas)) * (1.0 - 0.08 * uSkMokro);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor *= (1.0 - 0.45 * uSkMokro) * (1.0 - 0.38 * smoothstep(0.25, 0.9, uSkPotC)); // mokra skóra: deszcz, pot po wysiłku")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n" + swiatloKarnacji());
  };
  m.customProgramCacheKey = () => klucz() + "|skj13";
  if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = SZORSTKOSC_SKORY;
  m.needsUpdate = true;
}

/** Pasy wysokości modelu (pozycja spoczynkowa, m), z których liczona jest średnia tekstury skóry: udo+kolano (wzorzec ciała:
 *  łydka nad getrem i normalizacja rąk) i szyja (dekolt). */
export interface ObszarSkory { y: [number, number]; /** |x| ≤ */ xMax?: number; /** |x| ≥ (ręce) */ xMin?: number; /** normalna z ≥ (przód) */ nzMin?: number }
export const PAS_NOGI: ObszarSkory = { y: [0.49, 0.72] };
/** 2.2.0: przedramiona i dłonie siatki planów 1–2 (tekstura jaśniejsza niż na nogach) */
export const PAS_RAK: ObszarSkory = { y: [0.6, 1.6], xMin: 0.3 };
export const PAS_SZYI: ObszarSkory = { y: [1.5, 1.6] };
/** twarz na planach 1–2: policzki, nos i czoło */
const PAS_TWARZY_LOD: ObszarSkory = { y: [1.68, 1.82], xMax: 0.06, nzMin: 0.3 };


/** Ujednolica skórę całej postaci: mnożnik karnacji i ożywienie z materiału skóry (siatka „Skora”: twarz, szyja, uda) →
 *  przedramiona i dłonie (shader + wyrównanie średniej ich tekstury do średniej skóry nóg — tekstura MakeHuman ma jaśniejsze,
 *  bledsze ręce: +7% wobec uda), łydka nad getrem i dekolt (kolor płaski = funkcja skóry dla średniej tekstury obok).
 *  Bezpieczne do wielokrotnego wywołania (ustawTwarz, zawodnik3d). */
export function ujednolicSkore(korzen: THREE.Object3D): void {
  const st = stanSkory(korzen);
  let skora: THREE.Mesh | undefined;
  const reczne: THREE.Mesh[] = [];
  korzen.traverse((o) => {
    const ms = o as THREE.Mesh, m = ms.material as THREE.MeshStandardMaterial | undefined; if (!ms.isMesh || !m || Array.isArray(m)) return;
    const czesc = o.userData.czesc as string | undefined;
    if (czesc === "Skora" && m.userData?.skoraPostaci) skora ??= ms;
    else if ((czesc === "Dlonie" || czesc === "Przedramie") && m.map && m.userData?.skoraPostaci) reczne.push(ms);
  });
  if (!skora) return;
  // 2.1.20: bose stopy (plaża) — ten sam materiał co skóra ciała (po twarzModelu: shader twarzy, nasycenie, pory); osobny materiał
  // dawał szew tonu przy kostce (granica części Skora/Stopy)
  korzen.traverse((o) => { const ms = o as THREE.Mesh; if (ms.isMesh && o.userData.czesc === "Stopy") ms.material = skora!.material; });
  const matS = skora.material as THREE.MeshStandardMaterial, mnoznik = matS.color, mapa = matS.map;
  const sNogi = (mapa && sredniaTekstury(skora.geometry, mapa, PAS_NOGI)) || SREDNIA_DOMYSLNA;
  // wzorzec: średnia tekstury skóry nóg (siatka „Skora”, ten sam materiał co twarz) — pomiar: twarz/szyja ±1–2% od uda
  const wzor = sNogi;
  const sSzyi = (mapa && sredniaTekstury(skora.geometry, mapa, PAS_SZYI)) || SREDNIA_DOMYSLNA;
  // ręce: osobny materiał na część (dłonie i przedramiona mają inne średnie tekstury), mnożnik × (średnia nóg / średnia części)
  const wspolne = new Map<THREE.Material, string>();
  for (const ms of reczne) {
    let m = ms.material as THREE.MeshStandardMaterial; const cz = ms.userData.czesc as string;
    const kto = wspolne.get(m); if (kto && kto !== cz) { m = klonMaterialu(m); m.userData.skoraPostaci = true; ms.material = m; } else wspolne.set(m, cz);
    const sCz = m.map ? sredniaTekstury(ms.geometry, m.map) : null;
    m.color.copy(mnoznik); if (sCz) m.color.multiply(new THREE.Color(wzor.r / Math.max(1e-4, sCz.r), wzor.g / Math.max(1e-4, sCz.g), wzor.b / Math.max(1e-4, sCz.b)));
    doklejSkore(m, st);
  }
  const plaski = (sr: THREE.Color) => skoraJednolitaCPU(mnoznik.clone().multiply(sr), st.jas.value);
  // plan średni i daleki (scalona skóra): ten sam płaski kolor ciała; tekstura modelu ma inne odcienie na twarzy, rękach i udach, a bez tej funkcji skóra z daleka żółkła
  korzen.traverse((o) => { const ms = o as THREE.Mesh, u = (ms.material as THREE.Material | undefined)?.userData?.skoraLodU as { uSkoraL: { value: THREE.Color }; uSrL: { value: THREE.Vector3 } } | undefined; if (!ms.isMesh || !u || !mapa) return;
    const jas = (pas: ObszarSkory) => { const c = (sredniaTekstury(ms.geometry, mapa, pas) ?? wzor).clone().multiply((ms.material as THREE.MeshStandardMaterial).color); return c.r * 0.3 + c.g * 0.55 + c.b * 0.15; }; u.uSkoraL.value.copy(plaski(wzor)); u.uSrL.value.set(jas(PAS_TWARZY_LOD), jas(PAS_RAK), jas(PAS_NOGI)); });
  korzen.traverse((o) => {
    const ud = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData; if (!ud) return;
    const noga = ud.kolorSkoryNogi as { value: THREE.Color } | undefined, dekolt = ud.kolorSkoryDekoltu as { value: THREE.Color } | undefined;
    if (noga) noga.value.copy(plaski(wzor));
    if (dekolt) dekolt.value.copy(plaski(sSzyi));
  });
  // 2.1.26 (sesja 5, plaża — zgłoszenia S3): boso na LOD 1/2 stopa i kostka zostają w scalonej siatce stroju (części 7–8 dają kształt
  // stopy; skóra LOD stopy nie ma), ale w kolorze skóry nóg tej postaci (ta sama płaska karnacja co skóra nad skarpetą), a nie z palety
  // portretu (dawniej u jasnej karnacji szaro-białe łydki i stopy). Getr (6) wypada z indeksu (pilkarzModel.indeksLod).
  let boso = false; korzen.traverse((o) => { if (o.userData?.boso) boso = true; });
  if (boso) {
    const kS = plaski(wzor);
    korzen.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!(o as THREE.Mesh).isMesh || g?.userData?.scalone !== "StrojLod") return;
      const nr = g.getAttribute("_czesc"), kol = g.getAttribute("color") as THREE.BufferAttribute | undefined; if (!nr || !kol) return;
      for (let i = 0; i < kol.count; i++) { const n = Math.round(nr.getX(i)); if (n === 7 || n === 8 || n === 12) kol.setXYZ(i, kS.r, kS.g, kS.b); }
      kol.needsUpdate = true; });
  }
}
/** Średnia tekstury skóry, gdy nie dało się jej policzyć (brak canvasu) — typowa wartość tekstury MakeHuman (liniowo). */
const SREDNIA_DOMYSLNA = new THREE.Color(0.6, 0.29, 0.185);

const pikseleMap = new WeakMap<object, Uint8ClampedArray | null>();
const srednie = new WeakMap<THREE.BufferGeometry, Map<string, THREE.Color | null>>();
const W_PROBKI = 256;
/** Średni kolor (liniowy) tekstury w wierzchołkach siatki (opcjonalnie tylko w pasie wysokości [y0, y1] pozycji spoczynkowej).
 *  Pamięć na geometrię i pas; piksele mapy zmniejszone raz na obraz. */
export function sredniaTekstury(geo: THREE.BufferGeometry, mapa: THREE.Texture, pas?: ObszarSkory): THREE.Color | null {
  const klucz = pas ? JSON.stringify(pas) : "*"; let pg = srednie.get(geo); if (!pg) srednie.set(geo, (pg = new Map()));
  if (pg.has(klucz)) return pg.get(klucz)!;
  let wynik: THREE.Color | null = null;
  try {
    const img = mapa.image as (CanvasImageSource & object) | undefined, P = geo.getAttribute("position"), UV = geo.getAttribute("uv"), N = geo.getAttribute("normal");
    let d = img ? pikseleMap.get(img) : null;
    if (img && d === undefined && typeof document !== "undefined") {
      d = null; const c = document.createElement("canvas"); c.width = W_PROBKI; c.height = W_PROBKI; const g = c.getContext("2d", { willReadFrequently: true });
      if (g) { g.drawImage(img, 0, 0, W_PROBKI, W_PROBKI); d = g.getImageData(0, 0, W_PROBKI, W_PROBKI).data; }
      pikseleMap.set(img, d);
    }
    if (d && P && UV) {
      const lin = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
      let r = 0, gg = 0, b = 0, n = 0; const W = W_PROBKI;
      for (let i = 0; i < P.count; i++) {
        if (pas) { const y = P.getY(i); if (y < pas.y[0] || y > pas.y[1]) continue; if (pas.xMax != null && Math.abs(P.getX(i)) > pas.xMax) continue; if (pas.xMin != null && Math.abs(P.getX(i)) < pas.xMin) continue; if (pas.nzMin != null && N && N.getZ(i) < pas.nzMin) continue; }
        const u = UV.getX(i), v = UV.getY(i), px = Math.min(W - 1, Math.max(0, Math.floor(u * W))), py = Math.min(W - 1, Math.max(0, Math.floor((mapa.flipY ? 1 - v : v) * W))), k = (py * W + px) * 4;
        r += lin(d[k]); gg += lin(d[k + 1]); b += lin(d[k + 2]); n++;
      }
      if (n > 8) wynik = new THREE.Color(r / n, gg / n, b / n);
    }
  } catch { wynik = null; }
  pg.set(klucz, wynik); return wynik;
}
/** Średnia tekstury siatki „Skora” (materiał z glb) w pasie wysokości — dla materiałów tworzonych przed nałożeniem twarzy. */
export function sredniaTeksturySkory(scena: THREE.Object3D, pas: ObszarSkory): THREE.Color | null {
  let sk: THREE.Mesh | undefined; scena.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material) && (m.material as THREE.Material).name === "Skora") sk ??= m; });
  const mapa = (sk?.material as THREE.MeshStandardMaterial | undefined)?.map;
  return sk && mapa ? sredniaTekstury(sk.geometry, mapa, pas) : null;
}
