// Kołnierz koszulki 3D — wspólny GLSL dla modelu piłkarza (pilkarzModel.materialStroju: mecz, okno 360°, obraz postaci, zdjęcie
// drużyny), miniatur kompletów (stroj3d) i koszulki portretu (twarz3d). Jedno źródło kształtu dekoltu i ściągacza.
//
// Dlaczego odległość od SZYI, a nie wysokość: siatka koszulki modelu sięga nad mięsień czworoboczny prawie na wysokość podstawy
// szyi (y ≈ 1,60–1,62 m na |x| = 0,08–0,16), więc dawny próg wysokości (y > krzywa) malował ściągacz na całych barkach — „dekolt
// łódkowy” ze zgłoszenia gracza. Krawędź to elipsa wokół szyi (środek z = 0,02, półosie ≈ 7,4 × 7,0 cm — szyja + ~1 cm luzu),
// a ściągacz ma realną szerokość, liczoną od krawędzi otworu po powierzchni (poziomo + pionowo).
//
// Kroje (#1155, generator: src/engine/generatorKolnierzy — kod w `Kit.kolnierz`, np. "K1.5.13.56.…"): 0 okrągły, 1 V, 2 polo
// (1–3 guziki), 3 okrągły z listwą i guzikami, 4 stójka z listwą, 5 serek z zakładką, 6 mandaryn, 7 kopertowy, 8 sznurowany retro,
// 9 serek z trójkątną wstawką, 10 okrągły z wycięciem, 11 podwójny ściągacz. Parametry (uniformy): uKolP = (szerokość ściągacza m,
// głębokość dekoltu / listwy m, guziki, styl guzików), uKolQ = (pasy + 4·ułożenie, lamówka, dzianina gładka, wstawka na karku),
// kolory uKolC (ściągacz), uKolC2/uKolC3 (pasy, lamówka, wstawka, sznurowanie, taśma), uKolC4 (3. barwa flagi).
// GEOMETRIA = lustro `kolnierzPunkt` z generatorKolnierzy/kod.ts (tester scripts/kolnierze/tester.ts porównuje).
// Koszt: kilka gałęzi tylko w strefie kołnierza (y > 1,47 m, |x| < 0,2) — bez tekstur, bez nowych atrybutów (limit iOS).
import { dekoduj, KROJE_BAZOWE } from "../../engine/generatorKolnierzy/kod";
import { KOD_TYPU } from "../../engine/generatorKolnierzy/typy";
import type { KrojBazowy } from "../../engine/generatorKolnierzy/typy";

export type TypKolnierza3D = "okragly" | "V" | "polo" | "guzik" | "stojka";
export const KOD_KOLNIERZA: Record<TypKolnierza3D, number> = { okragly: 0, V: 1, polo: 2, guzik: 3, stojka: 4 };
/** Kod kroju dla shadera: kod generatora („K1.…”) albo dawna nazwa kroju. */
export function kodKolnierza(k: string | undefined): number {
  const o = dekoduj(k); if (o) return KOD_TYPU[o.typ];
  return KOD_KOLNIERZA[(k ?? "okragly") as TypKolnierza3D] ?? 0;
}

/** Wartości uniformów kołnierza z kodu (albo z dawnego kroju + koloru ściągacza). */
export interface ParametryKolnierza3D { typ: number; P: [number, number, number, number]; Q: [number, number, number, number]; c1: string; c2: string; c3: string; c4: string }
const pam = new Map<string, ParametryKolnierza3D>();
export function parametryKolnierza3d(kod: string | undefined, kroj: string | undefined, kolor: string): ParametryKolnierza3D {
  const kl = `${kod ?? ""}|${kroj ?? ""}|${kolor}`;
  const z = pam.get(kl); if (z) return z;
  const o = dekoduj(kod) ?? dekoduj(kroj);
  let w: ParametryKolnierza3D;
  if (o) w = { typ: KOD_TYPU[o.typ], P: [o.szer / 1000, o.glab / 1000, o.guziki, o.gs], Q: [o.pasy + 4 * o.uklad, o.lam ? 1 : 0, o.gladki ? 1 : 0, o.wst], c1: o.c1, c2: o.c2, c3: o.c3, c4: o.c4 };
  else {
    const b = KROJE_BAZOWE[(kroj as KrojBazowy) in KROJE_BAZOWE ? (kroj as KrojBazowy) : "okragly"];
    w = { typ: KOD_TYPU[b.typ], P: [b.szer / 1000, b.glab / 1000, b.guziki, 0], Q: [0, 0, 0, 0], c1: kolor, c2: kolor, c3: kolor, c4: kolor };
  }
  if (pam.size > 400) pam.clear();
  pam.set(kl, w);
  return w;
}

/** Deklaracje uniformów kołnierza (fragment shadera). */
export const UNIFORMY_KOLNIERZA_GLSL = "uniform float uKol; uniform vec4 uKolP; uniform vec4 uKolQ; uniform vec3 uKolC; uniform vec3 uKolC2; uniform vec3 uKolC3; uniform vec3 uKolC4;";

export const KOLNIERZ3D_GLSL = /* glsl */ `
/** el = 0: bez elipsy otworu (koszulka portretu twarz3d — krawędź z profilu wysokości, siatka tułowia głowy). */
vec4 kolnierz3dPE(vec3 p, float typ, vec4 P, float el) {
  float kat = atan(p.x, p.z - 0.02), ak = abs(kat);
  float az = p.z > 0.02 ? 0.071 : 0.068;
  float e = length(vec2(p.x / 0.074, (p.z - 0.02) / az));
  float dE = el > 0.5 ? (e - 1.0) * 0.072 : -1.0; // poziomo od elipsy otworu
  float yEdge = 1.586 + 0.036 * smoothstep(0.0, 1.5, ak) - 0.010 * smoothstep(1.8, 3.1, ak); // krawędź: przód niżej, bok/tył wyżej
  float dist = max(dE, yEdge - p.y);
  float ax = abs(p.x), w = P.x, gl = 0.0 * P.y, det = 0.0, list = 0.0, guz = 0.0; // 2.1.18 (wymóg gracza): ZAWSZE zapięty pod szyję — bez serka, rozcięcia i listwy
  if (p.z >= 0.03 && ax < 0.075) {
    if (gl > 0.0 && ((typ > 0.5 && typ < 1.5) || (typ > 4.5 && typ < 5.5) || (typ > 7.5 && typ < 9.5))) { // rodzina V (2.1.18: gl = 0 — wyłączona, kołnierz zamknięty)
      float vE = 1.586 - gl * (1.0 - ax / 0.075), dV = (vE - p.y) * 0.8;
      if (typ > 8.5) { // trójkątna wstawka w dole szpica (ściągacz idzie poziomo nad nią)
        float dH = 1.586 - gl * 0.55 - p.y;
        if (dV < 0.0 && dH > 0.0) det = 3.0;
        dist = min(dist, max(dV, dH));
      } else if (typ > 4.5 && typ < 5.5) { // zakładka: lewe ramię ściągacza zachodzi na prawe
        float sL = (1.586 - gl * (1.0 + p.x / 0.075) - p.y) * 0.8;
        if (p.x > 0.0 && sL >= 0.0 && sL < w && dV < w) { dist = sL; det = 4.0; } else dist = min(dist, dV);
      } else {
        dist = min(dist, dV);
        if (typ > 7.5 && dist < 0.0 && p.y > 1.586 - gl + 0.004 && p.y < 1.58) { // sznurowanie w rozcięciu
          float s1 = fract((p.y + ax * 1.2) / 0.012);
          if (abs(s1 - 0.5) > 0.36) { dist = 0.0003; det = 2.0; }
        }
      }
    }
    if (gl > 0.0 && typ > 9.5 && typ < 10.5 && ax < 0.012) dist = min(dist, (1.586 - gl * (1.0 - ax / 0.012) - p.y) * 0.7); // wycięcie
    // 2.1.18: mandaryn bez rozcięcia z przodu (dawniej szczelina 0.0035 m) — kołnierz zamknięty
    if (typ > 6.5 && typ < 7.5 && dist > 0.0 && dist < w && ax < w * 1.3 && abs(p.x - (dist - w * 0.5) * 1.2) < 0.0008) det = 5.0; // koperta
    if (typ > 1.5 && typ < 4.5 && dist > 0.0) { // listwa (polo, guzik, stójka) i guziki
      float dol = 1.586 - gl;
      list = 0.0 * step(ax, 0.013) * step(dol, p.y); // 2.1.18: bez listwy
      if (P.z > 0.5) {
        float top = typ < 2.5 ? 1.562 : 1.556, sp = min(0.026, (top - dol - 0.008) / max(P.z - 1.0, 1.0));
        float d = length(vec2(p.x, p.y - top));
        if (P.z > 1.5) d = min(d, length(vec2(p.x, p.y - top + sp)));
        if (P.z > 2.5) d = min(d, length(vec2(p.x, p.y - top + 2.0 * sp)));
        guz = 0.0 * (1.0 - smoothstep(0.0034, 0.0046, d)); // 2.1.18: bez guzików (kołnierz zamknięty)
      }
    }
  }
  return vec4(dist, w, list, det > 0.0 ? det : guz);
}
vec4 kolnierz3dP(vec3 p, float typ, vec4 P) { return kolnierz3dPE(p, typ, P, 1.0); }
/** Dawny podpis (kroje 0–4 z domyślnymi wymiarami). */
vec4 kolnierz3d(vec3 p, float typ) {
  vec4 P = typ < 0.5 ? vec4(0.013, 0.0, 0.0, 0.0) : typ < 1.5 ? vec4(0.014, 0.072, 0.0, 0.0) : typ < 2.5 ? vec4(0.024, 0.081, 2.0, 0.0) : typ < 3.5 ? vec4(0.013, 0.05, 1.0, 0.0) : vec4(0.02, 0.081, 0.0, 0.0);
  return kolnierz3dP(p, typ, P);
}
/** Kolor dzianiny z kołnierzem: ściągacz (prążek / gładki) z pasami i lamówką, szew pod ściągaczem, listwa, guziki, detale
 *  kroju i taśma na karku (flaga / barwy / napis). */
vec3 kolorKolnierza3dP(vec3 c, vec3 k1, vec3 k2, vec3 k3, vec3 k4, vec3 p, vec4 k, float typ, vec4 P, vec4 Q) {
  float kat = atan(p.x, p.z - 0.02);
  float rib = Q.z > 0.5 ? 0.985 : 0.93 + 0.07 * step(0.5, fract(kat * 38.0));
  if (k.w > 2.5 && k.w < 3.5) c = k3; // trójkątna wstawka
  float f = clamp(k.x / max(k.y, 0.001), 0.0, 1.0);
  vec3 cK = k1;
  float np = mod(Q.x, 4.0), uk = floor(Q.x / 4.0 + 0.01);
  if (np > 0.5) { // wąskie pasy w ściągaczu
    float c0 = uk < 0.5 ? 0.5 : uk < 1.5 ? 0.66 : 0.36;
    float sw = np < 1.5 ? 0.11 : np < 2.5 ? 0.075 : 0.06, sp = np < 2.5 ? 0.18 : 0.24, o0 = np < 1.5 ? 0.0 : np < 2.5 ? -0.5 : -1.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      if (fi < np) { float s = 1.0 - smoothstep(sw - 0.02, sw, abs(f - (c0 + (o0 + fi) * sp))); cK = mix(cK, mod(fi, 2.0) < 0.5 ? k2 : k3, s); }
    }
  }
  if (typ > 10.5) cK = mix(cK, c, smoothstep(0.40, 0.43, f) - smoothstep(0.57, 0.60, f)); // podwójny: przerwa w kolorze koszulki
  if (Q.y > 0.5) cK = mix(k3, cK, smoothstep(0.1, 0.14, f)); // lamówka przy krawędzi
  cK *= rib * mix(0.8, 1.0, smoothstep(0.0, 0.0025, k.x)); // zawinięta krawędź od strony szyi w cieniu
  float sc = 1.0 - smoothstep(k.y - 0.0012, k.y, k.x); // ściągacz
  c = mix(c, cK, sc);
  c *= 1.0 - 0.28 * (smoothstep(k.y - 0.0004, k.y + 0.0004, k.x) - smoothstep(k.y + 0.0012, k.y + 0.0024, k.x)); // szew pod ściągaczem
  if (k.w > 3.5 && k.w < 4.5) c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.0012, k.x)); // zakładka: cień krawędzi
  if (k.w > 4.5) c *= 0.68; // szew koperty
  if (k.z > 0.5) { c = k1 * 0.96; if (abs(abs(p.x) - 0.0125) < 0.0012) c *= 0.75; } // listwa ze szwami po bokach
  if (Q.w > 0.5 && p.z < -0.01 && abs(p.x) < 0.03 && k.x > k.y + 0.0025 && k.x < k.y + 0.011) { // taśma na karku
    float t = (k.x - k.y - 0.0025) / 0.0085;
    vec3 tc = Q.w < 1.5 ? (t < 0.333 ? k2 : t < 0.667 ? k3 : k4) : Q.w < 2.5 ? (t < 0.5 ? k2 : k3) : k2;
    if (Q.w > 2.5) tc = mix(k2, k3, step(0.5, fract(p.x * 420.0)) * step(0.3, t) * step(t, 0.7)); // drobny napis
    c = tc;
  }
  if (k.w > 1.5 && k.w < 2.5) return k2 * (0.8 + 0.2 * fract(p.y / 0.006)); // sznurówka
  vec3 jasny = mix(k1, vec3(1.0), 0.45), ciemny = k1 * 0.55;
  vec3 guzik = P.w < 0.5 ? (dot(k1, vec3(0.3, 0.59, 0.11)) > 0.5 ? ciemny : jasny) : P.w < 1.5 ? (dot(k1, vec3(0.3, 0.59, 0.11)) > 0.5 ? vec3(0.08) : vec3(0.95)) : k2;
  return mix(c, guzik, k.w <= 1.0 ? k.w : 0.0);
}
/** Dawny podpis (jeden kolor, bez pasów). */
vec3 kolorKolnierza3d(vec3 c, vec3 kol, vec3 p, vec4 k) { return kolorKolnierza3dP(c, kol, kol, kol, kol, p, k, 0.0, vec4(0.0), vec4(0.0)); }`;
