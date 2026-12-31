// Skarpety antypoślizgowe (grip socks) pod getrem ciętym nad kostką — łatka 1.4 (zgłoszenie gracza: „Brak skarpet antypoślizgowych”).
//
// Siatka piłkarza z Blendera ma osobną część „Skarpety” (0,113–0,188 m: pas nad butem, dolna krawędź nałożona na kołnierz buta
// przez korki3d.nakladkaGetra) i „Getry” (0,188–0,506 m). Linia 0,188 m to dokładnie miejsce, w którym zawodnicy tną getr nad
// kostką. Nawyk (cięte / klasyczne) i kolor skarpety z generatora (engine/kompletMeczowy/getry.ts: skarpetyZawodnika, przepisy
// IFAB 4.2 i UEFA 42.01c — w ligach centralnych w kolorze getra albo pod taśmą w tym kolorze).
//
// Wygląd — proceduralnie w shaderze, zero tekstur i zero dodatkowych siatek (słabe telefony: ten sam program dla wszystkich
// postaci, kilka instrukcji na fragment, tylko na pasie 7 cm nad butem):
//   • skarpeta cięta: ściągacz u góry (poziome prążki), gumowe kropki antypoślizgowe na pięcie i bokach nad butem (podeszwa
//     z kropkami siedzi w bucie), dzianina lekko jaśniejsza/ciemniejsza od getra;
//   • taśma: skarpeta owinięta taśmą w kolorze getra (P20: równe poziome zwoje, prosta krawędź zakładki, połysk), bez kropek;
//   • obręb getra: dolna krawędź ciętego getra (cień pod krawędzią i jaśniejsza nitka obszycia) — uniform w materiale getrów;
//   • klasyczne getry: część „Skarpety” dostaje materiał getrów (jednolity getr od kolana do buta, ta sama tkanina).
import * as THREE from "three";
import { oznaczTSL } from "./renderer/zgodnosc"; // P16
import { nawykSkarpet, SKARPETA_BIALA, SKARPETA_CZARNA, type StylSkarpet } from "../../engine/kompletMeczowy/getry";
import { markaUmowyButow } from "../../engine/generatorKorkow"; // 2.1.14: jedna osobista umowa na buty — logo na skarpecie
import { teksturaNapisuMarki, PROPORCJA_NAPISU_MARKI } from "./teksturaLogo";

/** Górna krawędź części „Skarpety” = dolna krawędź getra ciętego (m, model w pozie spoczynkowej). */
export const LINIA_CIECIA = 0.1883;

/** 2.1.14: `marka` — marka butów z osobistej umowy (logo na skarpecie antypoślizgowej, po obu bokach kostki); null — bez nadruku */
export interface OpcjeSkarpet3d { styl: StylSkarpet; kolor: string; tasma: boolean; marka?: string | null; /** 0–1 z DNA: układ fałd przy kostce */ ziarno?: number }

/** Styl i kolor skarpet postaci, gdy scena nie podała ubioru (trening, szatnia, sceny bez generatora ubioru): nawyk z DNA/klucza
 *  osoby — ten sam co w meczu; kolor wg ulubionego (bez przepisu ligi — treningi i sceny poza meczem). */
export function skarpetyDomyslne(o: { osoba?: string; seed: number; dna?: number; wiek?: number; getry: string; skarpety?: string; skarpetyStyl?: StylSkarpet; skarpetyTasma?: boolean; skarpetyMarka?: string; rola?: string }): OpcjeSkarpet3d {
  const n = nawykSkarpet({ id: o.osoba ?? `seed:${o.seed}`, dna: o.dna }, o.rola === "bramkarz");
  const styl = o.skarpetyStyl ?? n.styl;
  // łatka 1.6.2 — IFAB Przepis 4 także poza meczem ligowym: widoczna skarpeta w kolorze getra (własne białe/czarne tylko pod taśmą)
  const kolor = o.skarpety ?? o.getry; void n; void SKARPETA_BIALA; void SKARPETA_CZARNA;
  // 2.1.14: marka skarpety = marka butów z umowy — z ubioru meczowego (nogi.buty.marka), a w scenach bez ubioru z tej samej umowy
  // osoby (zawodnik/bramkarz/junior ze znanym id); sędzia — marka jego butów (ubiorSedziego → skarpety.marka)
  let marka: string | null = o.skarpetyMarka ?? null;
  if (!marka && o.osoba && !o.osoba.startsWith("seed:") && (o.rola === "zawodnik" || o.rola === "bramkarz" || o.rola === "junior")) { try { marka = markaUmowyButow({ id: o.osoba, dna: o.dna, wiek: o.wiek, bramkarz: o.rola === "bramkarz" }); } catch { marka = null; } }
  return { styl, kolor, tasma: !!o.skarpetyTasma, marka, ziarno: (((o.dna ?? o.seed) >>> 0) * 0.6180339887) % 1 };
}

/** Kolor gumowych kropek: na jasnej skarpecie szare, na ciemnej jasnoszare (silikon). */
function kolorKropek(c: THREE.Color): THREE.Color {
  const j = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return j > 0.5 ? c.clone().multiplyScalar(0.62) : c.clone().lerp(new THREE.Color(0.62, 0.62, 0.64), 0.55);
}

/** 2.3.0 (G43): marszczenia dzianiny przy kostce, tuż nad butem — materiał zbiera się w zgięciu z przodu i nad piętą, a gdy stopa się zgina,
 *  fałdy rosną (kąt między kością łydki i stopy). Kształt (3–4 nierówne, lekko skośne fałdy, co 10–12 mm) — MODEL wg obserwacji zdjęć meczowych;
 *  przepisy go nie dotyczą. Fragment: `faldyKostki(p, n, zg)` — wysokość fałdy w metrach; `n` — kierunek od nogi, `zg` — zgięcie 0–1. */
export const FALDY_KOSTKI_VERT = `vZgK = 0.0;
#ifdef USE_SKINNING
  { vec3 a = normalize(boneMatX[1].xyz), b = normalize(boneMatY[1].xyz); vZgK = min(1.0, length(a - b) * 5.0 * skinWeight.x * skinWeight.y); }
#endif
`;
export const FALDY_KOSTKI_GLSL = `varying float vZgK; uniform float uZiarnoK;
float faldyKostki(vec3 p, vec3 n, float zg) {
  if (p.y > 0.2 || p.y < 0.07) return 0.0;
  float bok = sign(p.x), kat = atan(n.x * bok, n.z), z1 = fract(uZiarnoK * 7.31 + bok * 0.21), z2 = fract(uZiarnoK * 3.77 + bok * 0.37), przod = smoothstep(-0.15, 0.75, n.z), tyl = smoothstep(0.1, 0.85, -n.z);
  float yc = mix(0.136, 0.128, tyl) + 0.008 * (z1 - 0.5), d = (p.y - yc) / (0.021 + 0.006 * z2), okn = exp(-d * d);
  float fz = (p.y + 0.006 * sin(kat * 1.3 + z1 * 6.28) + 0.0012 * sin(kat * 3.1 + z2 * 6.28)) / (0.0098 + 0.0026 * z2);
  float g = 0.5 + 0.5 * sin(6.2832 * fz + 0.9 * sin(3.1 * fz + z1 * 6.28)); // fałdy nierównej grubości
  float nr = floor(fz + 0.25), prz = 0.35 + 0.65 * smoothstep(-0.5, 0.6, sin(kat * 1.6 + nr * 2.4 + z1 * 9.0)); // każda fałda gdzie indziej zanika
  return 0.0021 * pow(g, 1.5) * prz * okn * (0.8 * przod + 0.7 * tyl + 0.18) * (0.55 + 1.1 * zg);
}
`;
/** Światło fałd: normalna z pochodnych wysokości (jak mapa wypukłości), po mapie splotu. */
export const FALDY_KOSTKI_NORMALNA = (p: string, n: string, war = "true") => `if (${war}) { float hK = faldyKostki(${p}, normalize(${n}), vZgK); if (hK > 0.0) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hK) * r1 + dFdy(hK) * r2)); } }`;
/** Cień w dolinach fałd (działa też na lekkim materiale). */
export const FALDY_KOSTKI_CIEN = (p: string, n: string) => `{ vec3 nK = normalize(${n}); float hK = faldyKostki(${p}, nK, vZgK), sK = faldyKostki(${p} + vec3(0.0, 0.0022, 0.0), nK, vZgK); diffuseColor.rgb *= 1.0 - clamp((sK - hK) * 210.0, -0.05, 0.24); }`;

/** Materiał skarpety antypoślizgowej (cięty getr) — jeden program dla wszystkich postaci (uniform taśmy, kolory jako uniformy). */
export function materialSkarpety(o: OpcjeSkarpet3d, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: o.kolor }) as THREE.MeshStandardMaterial;
  if ("roughness" in m) { m.roughness = o.tasma ? 0.88 : 0.95; m.metalness = 0; } // frotte: zupełnie matowa (getr 0,75)
  const uKrop = { value: kolorKropek(m.color) }, uTasma = { value: o.tasma ? 1 : 0 };
  // 2.1.14: logo marki butów (umowa osobista) — ta sama tekstura napisu co na opaskach ochraniaczy (teksturaNapisuMarki)
  const uSkLogo = { value: teksturaNapisuMarki(o.marka ?? null) }, uSkLogoOn = { value: o.marka && !o.tasma ? 1 : 0 };
  const uSkMokre = { value: 0 }, uZiarnoK = { value: o.ziarno ?? 0.37 }; m.userData.skarpety = { uKrop, uTasma, uSkLogo, uSkLogoOn, uSkMokre }; m.userData.markaSkarpet = o.marka ?? null; oznaczTSL(m, "skarpety", { uTasma, uSkLogo, uSkLogoOn }); // P16: port WebGPU (bez kropek; P20: z równymi zwojami taśmy)
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uKrop = uKrop; sh.uniforms.uTasma = uTasma; sh.uniforms.uSkLogo = uSkLogo; sh.uniforms.uSkLogoOn = uSkLogoOn; sh.uniforms.uSkMokre = uSkMokre; sh.uniforms.uZiarnoK = uZiarnoK;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPSk; varying vec3 vNSk; varying float vZgK;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPSk = position; vNSk = normal;\n" + FALDY_KOSTKI_VERT);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPSk; varying vec3 vNSk; uniform vec3 uKrop; uniform float uTasma; uniform sampler2D uSkLogo; uniform float uSkLogoOn; uniform float uSkMokre;\n" + FALDY_KOSTKI_GLSL)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + FALDY_KOSTKI_NORMALNA("vPSk", "vNSk", "uTasma < 0.5"))
      .replace("#include <color_fragment>", `#include <color_fragment>
{
  float y = vPSk.y;
  if (uTasma > 0.5) {
    // P20: taśma owinięta RÓWNO — poziome zwoje po 1,5 cm od kołnierza buta w górę (ta sama wysokość, prosta krawędź zakładki,
    // światło na grzbiecie zakładki), bez ukośnych, nierównych pasów; antyaliasing krawędzi z fwidth
    float hz = 0.015, s = (y - 0.113) / hz, dz = fract(s) * hz, e = max(fwidth(y), 0.00025);
    float kr = (1.0 - smoothstep(0.0005, 0.0005 + e, dz)) * step(1.0, s);
    diffuseColor.rgb *= (1.0 - 0.38 * kr) * (1.0 + 0.08 * smoothstep(0.0005, 0.0015, dz) * (1.0 - smoothstep(0.0015, 0.0035, dz))) * (0.96 + 0.05 * fract(s));
  } else {
    // inna dzianina niż getr (frotte, gęsty matowy splot): o ton ciemniejsza, ziarnista pętelka — przy skarpecie w kolorze getra
    // (także biel na bieli) linia cięcia nadal wyraźna (łatka 1.6.2)
    diffuseColor.rgb *= 0.88 + 0.05 * fract(sin(dot(floor(vec2(atan(vPSk.z, vPSk.x) * 140.0, y * 900.0)), vec2(12.9898, 78.233))) * 43758.5453);
    // ściągacz u góry skarpety (poziome prążki 1,2 cm pod linią cięcia getra)
    float sci = smoothstep(${(LINIA_CIECIA - 0.014).toFixed(4)}, ${(LINIA_CIECIA - 0.011).toFixed(4)}, y);
    diffuseColor.rgb *= 1.0 - sci * 0.10 * (0.5 + 0.5 * sin(y * 1700.0));
    // gumowe kropki antypoślizgowe: pięta i boki tuż nad butem (z przodu skarpeta gładka), siatka przesunięta co drugi rząd
    vec2 q = vec2(vPSk.x * 95.0 + vPSk.z * 40.0, y * 95.0); q.x += 0.5 * mod(floor(q.y), 2.0);
    float d = length(fract(q) - 0.5);
    float strefa = (1.0 - smoothstep(-0.012, 0.018, vPSk.z)) * (1.0 - smoothstep(0.152, 0.162, y)) * smoothstep(0.112, 0.118, y);
    diffuseColor.rgb = mix(diffuseColor.rgb, uKrop, strefa * (1.0 - smoothstep(0.2, 0.27, d)));
  }
  // ciemne skarpety: pętelka frotte rozprasza światło — ślad szarości (2.2.0: dawniej 45% — czarna skarpeta wychodziła szara, a widoczna skarpeta ma mieć kolor getra; czytelność daje obręb getra i logo)
  float jasS = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); if (jasS < 0.2) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26), 0.06 * (1.0 - jasS / 0.2));
  // 2.1.14: logo marki butów (umowa osobista) po obu bokach kostki nad kołnierzem buta — wysokość 1,5 cm, proporcja napisu marki,
  // nadruk biały na ciemnej skarpecie i grafitowy na jasnej; ostre krawędzie (antyaliasing z fwidth, bez rozmycia z mipmap)
  if (uSkLogoOn > 0.5) {
    vec3 nn = normalize(vNSk); float bok = nn.x * sign(vPSk.x); // >0 — zewnętrzny bok kostki, <0 — wewnętrzny
    float aL = atan(nn.z, abs(bok)); // 0 — środek boku, ± ku przodowi/tyłowi
    float hL = 0.015, wL = hL * ${PROPORCJA_NAPISU_MARKI.toFixed(1)}, yC = 0.163;
    vec2 uvL = vec2(-aL * 0.042 * sign(bok) * sign(vPSk.x) / wL + 0.5, (y - yC) / hL + 0.5);
    if (abs(bok) > 0.35 && uvL.x > 0.0 && uvL.x < 1.0 && uvL.y > 0.0 && uvL.y < 1.0) {
      float al = texture2D(uSkLogo, uvL).a; float jasL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      float ostr = smoothstep(0.35, 0.65, al);
      diffuseColor.rgb = mix(diffuseColor.rgb, jasL > 0.5 ? vec3(0.08) : vec3(0.96), ostr * smoothstep(0.35, 0.5, abs(bok)));
    }
  }
  if (uTasma < 0.5) ${FALDY_KOSTKI_CIEN("vPSk", "vNSk")}
  diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.25)) * 0.78, uSkMokre); // 2.2.0: mokra dzianina — ten sam wzór co getr (zasoby/tkaniny)
  // cień kontaktowy pod odstającym brzegiem getra (łatka 1.6.2): 1,2 cm pod linią cięcia, najciemniej tuż pod brzegiem
  diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.012, ${LINIA_CIECIA.toFixed(4)} - y));
}`)
      // 2.2.0: getr ma mapę zacienienia splotu (tkaniny: AO 0,8), skarpeta była gładka — w świetle nieba czarna skarpeta wychodziła szara, a niebieska
      // jaśniejsza od getra; ten sam średni cień splotu i prawie bez odblasku (frotte), żeby kolor zgadzał się z getrem (Przepis 4)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 0.62; reflectedLight.indirectSpecular *= 0.12; reflectedLight.directSpecular *= 0.12;");
  };
  m.customProgramCacheKey = () => `skarpetyGrip5${lekka ? "L" : ""}`;
  return m;
}

const podGetrem = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Klasyczny getr (bez cięcia): część ze stopą chowa się górą pod getr — jedna tkanina do buta, bez uskoku na wysokości cięcia. Wynik wspólny dla wszystkich postaci. */
export function stopaPodGetrem(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const jest = podGetrem.get(g); if (jest) return jest; const P = g.getAttribute("position"), N = g.getAttribute("normal"), n = P.count, W = new Float32Array(n * 3), h = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (P.getY(i) - (LINIA_CIECIA - 0.028)) / 0.03)), u = -0.0042 * t * t * (3 - 2 * t); W[i * 3] = P.getX(i) + N.getX(i) * u; W[i * 3 + 1] = P.getY(i); W[i * 3 + 2] = P.getZ(i) + N.getZ(i) * u; }
  for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]); h.setAttribute("position", new THREE.BufferAttribute(W, 3)); for (const k of Object.keys(g.morphAttributes)) h.morphAttributes[k] = g.morphAttributes[k]; h.morphTargetsRelative = g.morphTargetsRelative;
  h.setIndex(g.getIndex()); h.userData = g.userData; h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; for (const q of g.groups) h.addGroup(q.start, q.count, q.materialIndex); podGetrem.set(g, h); return h;
}

/** Zmiana koloru skarpety w locie (zmiana kompletu; skarpeta w kolorze getra). */
export function kolorSkarpety3d(m: THREE.Material | undefined, kolor: string) {
  const mm = m as THREE.MeshStandardMaterial | undefined, ud = mm?.userData.skarpety as { uKrop: { value: THREE.Color } } | undefined;
  if (!mm || !ud) return; mm.color.set(kolor); ud.uKrop.value.copy(kolorKropek(mm.color));
}

/** Fragment GLSL obrębu getra ciętego: wstawiany do materiału getrów (pilkarzModel.materialGetrow) — `vYM` to wysokość w modelu,
 *  `uCiete` (0/1) — czy getr jest cięty nad kostką. Cień 7 mm nad krawędzią i jaśniejsza nitka obszycia. */
// Łatka 1.6.2: obręb jak w prawdziwym getrze ciętym — zawinięty brzeg 2 mm (ciemny: grubość podwójnej dzianiny), podwinięcie 1,2 cm
// o ton jaśniejsze (gładsza strona dzianiny), podwójna nitka na górze obrębu; siatka getra odstaje przy brzegu o 3 mm (OBREB_GETRA_VERT).
export const OBREB_GETRA_GLSL = `if (uCiete > 0.5 && vYM < ${(LINIA_CIECIA + 0.016).toFixed(4)}) { float dO = vYM - ${LINIA_CIECIA.toFixed(4)};
  diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(0.0, 0.002, dO)) * (dO < 0.012 ? 1.07 : 1.0);
  if (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) < 0.12) diffuseColor.rgb += vec3(0.05) * (smoothstep(0.0118, 0.0124, dO) * (1.0 - smoothstep(0.0128, 0.0134, dO)) + smoothstep(0.0142, 0.0147, dO) * (1.0 - smoothstep(0.0151, 0.0156, dO))); // jaśniejsza nitka na ciemnym getrze
  diffuseColor.rgb *= 1.0 - 0.3 * (smoothstep(0.0118, 0.0124, dO) * (1.0 - smoothstep(0.0128, 0.0134, dO)) + smoothstep(0.0142, 0.0147, dO) * (1.0 - smoothstep(0.0151, 0.0156, dO))); }`;
/** Odstawanie dolnego brzegu getra ciętego (vertex, po begin_vertex; `uCiete` jak wyżej). */
export const OBREB_GETRA_VERT = `if (uCiete > 0.5) transformed += normal * 0.003 * (1.0 - smoothstep(${LINIA_CIECIA.toFixed(4)}, ${(LINIA_CIECIA + 0.025).toFixed(4)}, position.y));`;
