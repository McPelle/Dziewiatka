// Murawa PBR: materiał boiska (i trawy wokół) liczony w shaderze z kafelkowalnych map (scripts/generatory/murawa.py).
// – darń na poziomie źdźbeł (albedo bez światła + normalne), dwie skale próbkowania i szum makro — bez widocznego kafla
// – pasy koszenia: proste (w poprzek) / wzdłuż / kratka / szachownica / koła / ukos / romby, herb (rozeta) w kole środkowym, z POŁYSKIEM ZALEŻNYM OD KĄTA PATRZENIA (źdźbła pochylone w kierunku jazdy
//   kosiarki: pas „od kamery” jasny, „do kamery” ciemny — zamieniają się, gdy kamera przechodzi na drugą stronę)
// – zużycie z mapy boiska (pola bramkowe, punkt karny, środek, ścieżki liniowych), łysiny z glebą, błoto po deszczu, kałuże
// – szron na czubkach źdźbeł, śnieg (wydeptany w polach bramkowych), sztuczna murawa z granulatem
// – linie malowane proceduralnie (ostre w każdej rozdzielczości); w niższych ligach krzywe i wytarte
// – parametry jakości wg poziomu ligi (Ekstraklasa: hybryda, gęsta, ciemnozielona … klasa C: plamy, koniczyna, zeschnięta)
// Siatka: PlaneGeometry (boisko DL×SZ albo otoczenie) obrócona -90° wokół X, środek w środku boiska — współrzędne lokalne = metry.
import * as THREE from "three";
import { anizotropia4k, zarejestrujTeksture } from "../../jakosc4k/tekstury3d"; // 2.1.18: anizotropia wg profilu (4K 16×), licznik pamięci
import { MUR_MAPA, MUR_MAPA_ZASIEG, MUR_TRAWA_A, MUR_TRAWA_N, MUR_ZIEMIA_A, MUR_ZIEMIA_N } from "./murawaDane";
import { widokMurawyNazwy } from "../../../engine/murawa/hak";
import { GLSL_POL_LINII, glslLinii } from "../liniiBoiska";

export type WzorKoszenia = "pasy" | "kratka" | "kola" | "ukos" | "brak" | "szachownica" | "romby" | "pasyWzdluz";
export interface OpcjeMurawy {
  /** 1 = Ekstraklasa … 9 = klasa C */ poziom: number;
  wzor?: WzorKoszenia; /** liczba pasów na długości boiska */ pasy?: number;
  /** zużycie 0..1 (np. zuzycieMurawy() ze stadion3d) */ zuzycie?: number;
  /** mokra murawa 0..1 (deszcz) — połysk, ciemniejsza gleba, błoto */ mokro?: number; /** kałuże (gorszy drenaż) */ kaluze?: boolean;
  /** szron 0..1 (mroźny poranek / wieczór) */ szron?: number; snieg?: boolean; sztuczna?: boolean;
  /** rysować linie (false dla trawy wokół boiska) */ linie?: boolean; ziarno?: number;
  /** wymiary boiska w m (linie; domyślnie 105×68) */ wymiary?: [number, number];
  /** wysokość koszenia w mm (dłuższa trawa = mocniejsze pasy, ciemniejsza darń; domyślnie 28) */ wysokosc?: number;
  /** herb / rozeta wycięta kosiarką w kole środkowym */ logo?: boolean;
  /** tańsza ścieżka shadera (auto-jakość przy niskim FPS): jedna skala darni, mniej szumu */ proste?: boolean;
  /** sesja 7: tani wariant dla słabego szczebla (osobny program, tylko przy tworzeniu): jedna próbka darni, bez mapy normalnych,
   *  bez ziarna i fbm (pojedynczy szum), pasy koszenia tym samym wzorem — z odległości kamery TV ten sam obraz. Zob. tanaMurawa(). */
  tania?: boolean;
}

/** Jakość murawy wg poziomu ligi (indeks 0 = poziom 1). Sesja 7, kalibracja na NOWEJ ścieżce MeczGrany3D (harness sesji 4,
 *  ekspozycja ACES 1,6, metoda sesji 4: mediana zielonych pikseli w pasie 30–55% wys. × 20–70% szer.) do wzorca Gra B N5:
 *  na ekranie RGB ≈ 88/149/47, L 0,50–0,51, nasycenie 0,68–0,70, pasy 6–9%. Wynik poziomu 1 (#2d660a): dzień RGB 87/154/54, L 0,520,
 *  nasycenie 0,649, pasy 6,9%; noc L 0,494, pasy 8,5%. Po kalibracji sesji 4 (54d3757b0) połysk ×1,36: pasy 9,5% w dzień i 9,4% w nocy (N1/N5: 8,7–11%). 23.12 (narzędzie porównania klatek, wycinek bez HUD-u ↔ N1:2): odcień 101° wobec 95° wzorca (za zielono, R−Y −40 / −31) — czerwony albedo ×1,17 → H −0,0°, R−Y −1,0, jasność i nasycenie „tak samo”; noc ↔ N4:9 odcień +8,2° → +2,0°. Niebieski darni prawie zerowy — niebieskie światło nieba (hemi, otoczenie) dodaje go w scenie. */
const POZIOMY = [
  // kolor darni (sRGB), połysk pasów, zeschnięcie, plamistość, mnożnik łysin, koniczyna/chwasty, krzywizna linii, wytarcie farby
  { kol: "#35660a", sheen: 0.19, sucho: 0.05, plamy: 0.0, lys: 0.55, chwasty: 0.0, krzywe: 0.0, farba: 0.0 },
  { kol: "#396609", sheen: 0.17, sucho: 0.08, plamy: 0.05, lys: 0.65, chwasty: 0.0, krzywe: 0.0, farba: 0.05 },
  { kol: "#3e6b09", sheen: 0.15, sucho: 0.12, plamy: 0.1, lys: 0.75, chwasty: 0.05, krzywe: 0.0, farba: 0.1 },
  { kol: "#426b0a", sheen: 0.13, sucho: 0.18, plamy: 0.18, lys: 0.85, chwasty: 0.1, krzywe: 0.02, farba: 0.15 },
  { kol: "#4a710b", sheen: 0.11, sucho: 0.25, plamy: 0.26, lys: 0.95, chwasty: 0.2, krzywe: 0.05, farba: 0.25 },
  { kol: "#4e720b", sheen: 0.08, sucho: 0.32, plamy: 0.34, lys: 1.05, chwasty: 0.3, krzywe: 0.1, farba: 0.35 },
  { kol: "#54730b", sheen: 0.06, sucho: 0.4, plamy: 0.42, lys: 1.2, chwasty: 0.45, krzywe: 0.22, farba: 0.5 },
  { kol: "#5a720c", sheen: 0.04, sucho: 0.42, plamy: 0.5, lys: 1.35, chwasty: 0.55, krzywe: 0.32, farba: 0.6 },
  { kol: "#5f710c", sheen: 0.035, sucho: 0.46, plamy: 0.58, lys: 1.5, chwasty: 0.65, krzywe: 0.42, farba: 0.7 },
];
/** Barwa darni murawy 4K (zasoby/murawa4k.ts, sceny meczu) wg poziomu ligi: naturalna zieleń życicy (niebieski ~⅕ zieleni) pod światło i krzywą
 *  filmową swiatloMeczu / KompozytorTV — dawne wartości powyżej (prawie bez niebieskiego) dawały „neon” i zostają dla menu i podglądów. */
export const KOL_MURAWY_4K = ["#496d2d", "#4c6e2c", "#50712c", "#53722c", "#58762d", "#5b762d", "#5f772e", "#64762f", "#687530"];
export const parametryMurawy = (poziom: number) => POZIOMY[Math.max(0, Math.min(POZIOMY.length - 1, Math.round(poziom) - 1))];

/** Wzór koszenia z nazwy klubu (stały dla stadionu): wyższe ligi częściej kratka/koła, klasy A–C zwykle bez wzoru. */
// Klub gracza: wzór, pasy, wysokość i herb z jego stanu murawy (engine/murawa — wybór gracza na ekranie „Murawa”).
export function wariantKoszenia(nazwa: string, poziom: number): { wzor: WzorKoszenia; pasy: number; wysokosc?: number; logo?: boolean } {
  const w = (() => { try { return widokMurawyNazwy(nazwa); } catch { return null; } })();
  if (w) return { wzor: w.wzor, pasy: w.pasy, wysokosc: w.wysokoscMm, logo: w.logo };
  let h = 2166136261; for (let i = 0; i < nazwa.length; i++) h = Math.imul(h ^ nazwa.charCodeAt(i), 16777619);
  const r = ((h >>> 0) % 1000) / 1000, r2 = ((h >>> 10) % 1000) / 1000;
  const pasy = [12, 14, 16, 18, 18, 20, 22][Math.floor(r2 * 7)];
  if (poziom >= 8) return { wzor: r < 0.7 ? "brak" : "pasy", pasy: 10 };
  if (poziom >= 6) return { wzor: r < 0.3 ? "brak" : "pasy", pasy };
  if (poziom >= 3) return { wzor: r < 0.7 ? "pasy" : r < 0.92 ? "kratka" : "ukos", pasy };
  return { wzor: r < 0.45 ? "pasy" : r < 0.8 ? "kratka" : r < 0.92 ? "kola" : "ukos", pasy };
}

export const WZORY_GLSL: Record<WzorKoszenia, number> = { brak: 0, pasy: 1, kratka: 2, kola: 3, ukos: 4, szachownica: 5, romby: 6, pasyWzdluz: 7 };
const WZORY = WZORY_GLSL;
let _tex: Record<string, THREE.Texture> | null = null;
function tekstury() {
  if (_tex) return _tex;
  const ld = new THREE.TextureLoader();
  const t = (url: string, srgb = false, powt = true) => {
    const x = ld.load(url); x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (powt) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = Math.max(8, anizotropia4k()); }
    x.userData.wspolna = true; zarejestrujTeksture(x, { nazwa: "murawa", scena: "wspolne" }); return x;
  };
  _tex = { ta: t(MUR_TRAWA_A), tn: t(MUR_TRAWA_N), za: t(MUR_ZIEMIA_A, true), zn: t(MUR_ZIEMIA_N), mapa: t(MUR_MAPA, false, false) };
  _tex.mapa.wrapS = _tex.mapa.wrapT = THREE.ClampToEdgeWrapping;
  return _tex;
}

export const GLSL_FUNKCJE = /* glsl */ `
varying vec2 vMP; varying vec3 vMT; varying vec3 vMB;
uniform sampler2D uTA; uniform sampler2D uTN; uniform sampler2D uZA; uniform sampler2D uZN; uniform sampler2D uMapa; uniform sampler2D uSlady;
uniform vec3 uKol; uniform vec2 uZasieg; uniform float uWzor, uPasy, uSheen, uSucho, uPlamy, uLys, uChwasty, uKrzywe, uFarba;
uniform float uZuz, uMokro, uKaluze, uSzron, uSnieg, uSztuczna, uLinie, uZiarno, uProste, uWys, uLogo; uniform vec2 uPol;
float mHash(vec2 p) { p = fract(p * vec2(123.34, 456.21) + uZiarno); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float mSzum(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mHash(i), mHash(i + vec2(1, 0)), f.x), mix(mHash(i + vec2(0, 1)), mHash(i + vec2(1, 1)), f.x), f.y); }
float mFbm(vec2 p) { return mSzum(p) * 0.55 + mSzum(p * 2.03 + 7.1) * 0.3 + mSzum(p * 4.1 + 3.7) * 0.15; }
float sdRamka(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
// odległość do najbliższej linii boiska (m); p: środek boiska = 0, oś X wzdłuż — liczby z Przepisu 1 (liniiBoiska.ts)
${glslLinii()}
// wzór koszenia: x = znak pasa (-1..1, miękko), yz = kierunek pochylenia źdźbeł; dla kratki drugi kierunek w w
vec4 mKoszenie(vec2 p, out vec2 d2, out float s2) {
  float w = 105.0 / max(2.0, uPasy); s2 = 0.0; d2 = vec2(0.0);
  float s = 0.0; vec2 d = vec2(0.0, 1.0);
  if (uWzor > 0.5 && uWzor < 1.5) { s = sin(3.14159 * p.x / w); }
  else if (uWzor < 2.5 && uWzor > 1.5) { s = sin(3.14159 * p.x / w); s2 = sin(3.14159 * p.y / (68.0 / max(2.0, floor(uPasy * 0.6)))); d2 = vec2(1.0, 0.0); }
  else if (uWzor < 3.5 && uWzor > 2.5) { float r = length(p); s = sin(3.14159 * r / (w * 0.8)); d = r > 0.01 ? vec2(-p.y, p.x) / r : vec2(1.0, 0.0); }
  else if (uWzor > 3.5 && uWzor < 4.5) { s = sin(3.14159 * (p.x + p.y) * 0.7071 / w); d = vec2(0.7071, -0.7071); }
  else if (uWzor > 4.5 && uWzor < 5.5) { // szachownica: kwadraty o boku pasa, źdźbła na przemian w dwie strony
    float w2 = 68.0 / max(2.0, floor(68.0 / w + 0.5));
    s = clamp(sin(3.14159 * p.x / w) * 6.0, -1.0, 1.0) * clamp(sin(3.14159 * p.y / w2) * 6.0, -1.0, 1.0); }
  else if (uWzor > 5.5 && uWzor < 6.5) { // romby: dwa przejazdy po przekątnych
    s = sin(3.14159 * (p.x + p.y) * 0.7071 / w); d = vec2(0.7071, -0.7071);
    s2 = sin(3.14159 * (p.x - p.y) * 0.7071 / w); d2 = vec2(0.7071, 0.7071); }
  else if (uWzor > 6.5) { s = sin(3.14159 * p.y / (68.0 / max(2.0, floor(uPasy * 0.5)))); d = vec2(1.0, 0.0); } // pasy wzdłuż boiska
  s = clamp(s * 6.0, -1.0, 1.0); s2 = clamp(s2 * 6.0, -1.0, 1.0); // ostre, ale wygładzone krawędzie pasów
  return vec4(s, d, 0.0);
}
`;

const FRAG_PELNY = /* glsl */ `
vec2 pp = vMP;
// dwie skale darni (druga obrócona) mieszane szumem — bez powtarzalnego kafla
vec2 uv1 = pp / 1.15, uv2 = mat2(0.8, -0.6, 0.6, 0.8) * pp / 1.63 + 0.37;
vec3 tA, tN;
if (uProste > 0.5) { tA = texture2D(uTA, uv1).rgb; tN = texture2D(uTN, uv1).xyz * 2.0 - 1.0; }
else { float mm = smoothstep(0.3, 0.7, mFbm(pp * 0.31));
  tA = mix(texture2D(uTA, uv1).rgb, texture2D(uTA, uv2).rgb, mm); tN = normalize(mix(texture2D(uTN, uv1).xyz, texture2D(uTN, uv2).xyz, mm) * 2.0 - 1.0); }
float makro = mFbm(pp * 0.09), makro2 = mSzum(pp * 0.023 + 11.0), plamki = mSzum(pp * 0.55 + 2.0); // koszt: 5 próbek szumu
// równość darni (#56): wyższe ligi — mniej plam makro (jak w transmisji: czysta zieleń, na której czytelne są pasy koszenia)
float jedn = 0.6 + 0.4 * clamp(uPlamy * 2.0 + uSucho * 1.5, 0.0, 1.0);
vec3 kol = uKol * (0.74 + 0.52 * tA.r) * (1.0 + (makro - 0.5) * 0.28 * jedn) * (1.0 + (makro2 - 0.5) * 0.16 * jedn) * (1.0 + (plamki - 0.5) * 0.16 * jedn);
kol *= mix(vec3(1.0), vec3(1.06, 0.98, 0.9), (makro - 0.5) * 1.2); // odcień: miejscami cieplejszy, miejscami chłodniejszy
// sesja 7: ziarno darni w skali ~0,5 m (wzorzec Gra B N1/N2 — z kamery TV darń jest drobno plamista, nie gładka)
kol *= 1.0 + (mSzum(pp * 1.9 + 7.3) - 0.5) * 0.14;
float sucho = clamp(tA.g * uSucho * 2.2 + (makro2 - 0.55) * uSucho * 1.5, 0.0, 1.0);
kol = mix(kol, vec3(0.22, 0.17, 0.06) * (0.7 + 0.5 * tA.r), sucho * 0.7); // słoma (wartości liniowe)
// koniczyna / chwasty (niższe ligi): jaśniejsze, sinawe kępy
float chw = uChwasty > 0.0 ? smoothstep(0.62, 0.72, mFbm(pp * 0.7 + 3.0)) * uChwasty : 0.0;
kol = mix(kol, vec3(0.07, 0.17, 0.06) * (0.8 + 0.4 * tA.r), chw * 0.6);
kol *= mix(1.0, 0.6 + 0.4 * tA.b, 0.55); // gęstość darni: przestrzenie między źdźbłami
// sztuczna murawa: równy, nasycony kolor, granulat gumowy między włóknami
if (uSztuczna > 0.5) {
  // sztuczna: włókna w jednym odcieniu (lekko niebieskawa zieleń), rolki 4 m układane wzdłuż boiska — co druga z włóknem
  // pochylonym w drugą stronę (widoczne pasy zależne od kąta kamery), granulat gumowy między włóknami, wytarte okolice bramek
  float rolka = step(0.5, fract(pp.x / 8.0)) * 2.0 - 1.0;
  kol = vec3(0.045, 0.17, 0.055) * (0.78 + 0.44 * tA.r) * (0.93 + 0.14 * makro);
  vec3 kv = normalize(-vViewPosition); vec2 vh0 = vec2(dot(kv, vMT), dot(kv, vMB)); vh0 /= max(1e-4, length(vh0));
  kol *= 1.0 + 0.07 * rolka * vh0.y + 0.02 * rolka;
  kol *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.06, abs(fract(pp.x / 4.0 + 0.5) - 0.5) * 4.0)); // szew między rolkami
  kol = mix(kol, vec3(0.025, 0.022, 0.02), smoothstep(0.4, 0.15, tA.b) * 0.55); // granulat
}
// pasy koszenia: połysk zależny od kierunku patrzenia względem pochylenia źdźbeł
vec2 d2; float s2; vec4 ko = mKoszenie(pp, d2, s2);
vec3 kierV = normalize(-vViewPosition);
vec2 vh = vec2(dot(kierV, vMT), dot(kierV, vMB)); vh /= max(1e-4, length(vh));
float skos = 1.0 - abs(dot(kierV, normalize(cross(vMT, vMB))));
float sheen = ko.x * dot(ko.yz, vh) + 0.35 * ko.x;
if ((uWzor > 1.5 && uWzor < 2.5) || (uWzor > 5.5 && uWzor < 6.5)) sheen = 0.6 * sheen + 0.6 * (s2 * dot(d2, vh) + 0.35 * s2);
if (uLogo > 0.5) { // rozeta wycięta w kole środkowym: źdźbła pochylone odwrotnie niż pas pod nią + obręcz
  float rr = length(pp), aa = atan(pp.y, pp.x);
  float ksz = 1.0 - smoothstep(-0.12, 0.12, rr - (3.4 + 1.5 * cos(5.0 * aa)));
  float obr = 1.0 - smoothstep(0.25, 0.4, abs(rr - 6.2));
  float mLg = max(ksz, obr) * (1.0 - smoothstep(7.0, 7.2, rr));
  sheen = mix(sheen, -(dot(vec2(0.0, 1.0), vh) + 0.35) * 1.1, mLg); }
float wysF = clamp(0.38 + uWys / 45.0, 0.6, 1.6); // dłuższa trawa: mocniej pochylone źdźbła, wyraźniejsze pasy
kol *= 1.0 - clamp((uWys - 28.0) * 0.004, -0.04, 0.12); // dłuższa — ciemniejsza (więcej cienia między źdźbłami)
float niereg = uKrzywe > 0.0 ? 0.6 + 0.8 * mSzum(pp * 0.15) : 1.0; // niższe ligi: koszone nierówno
kol *= 1.0 + uSheen * wysF * sheen * (0.55 + 0.45 * skos) * niereg * (uSztuczna > 0.5 ? 0.0 : 1.0);
// zużycie: mapa boiska + plamistość + poszarpany brzeg (szum i źdźbła)
vec2 mu = vec2(pp.x / uZasieg.x, pp.y / uZasieg.y) * 0.5 + 0.5;
vec4 zm = texture2D(uMapa, mu);
// poza zasięgiem mapy (pas pod trybuną od strony kamery) bez rozciągniętego skraju mapy (smugi zużycia) — zanik do darni bez śladów
{ vec2 poza = smoothstep(0.49, 0.5, abs(mu - 0.5)); zm = mix(zm, vec4(0.0, 0.0, 0.0, 0.5), max(poza.x, poza.y)); }
float zuz = zm.r * uZuz * uLys * 1.25 + zm.g * min(1.0, uZuz * 1.6) * 0.85 + max(0.0, zm.a - 0.5) * 2.0 * uPlamy * (0.5 + uZuz);
zuz += ((uProste > 0.5 ? mSzum(pp * 1.3) : mFbm(pp * 1.3)) - 0.5) * 0.4 + (tA.b - 0.5) * 0.25;
zuz += texture2D(uSlady, mu).r * 0.95; // sesja 7 (pkt 30): ślady meczu — wślizgi, interwencje bramkarzy, wyrwana darń (malujSladMurawy)
if (uSztuczna > 0.5) zuz *= 0.25;
float rzadka = smoothstep(0.22, 0.48, zuz), lysa = smoothstep(0.5, 0.64, zuz);
kol = mix(kol, mix(kol, vec3(0.16, 0.13, 0.06), 0.5) * 0.85, rzadka); // przerzedzona, wydeptana darń
vec3 gl = texture2D(uZA, pp / 0.95).rgb * vec3(1.0, 0.97, 0.92);
gl = mix(gl, mix(gl, vec3(0.055, 0.042, 0.03), 0.6), uMokro); // mokra gleba: ciemne, gładkie błoto zakrywa kamyki
kol = mix(kol, gl, lysa);
// szron: biel na czubkach źdźbeł
// sesja 7: szron równiejszy — mniej zależny od drobnej faktury darni (tA.b dawał ciemne kropki na siwej murawie), plamy z dużej skali
float szr = uSzron <= 0.0 ? 0.0 : uSzron * (0.6 + 0.15 * smoothstep(0.3, 0.8, tA.b) + 0.3 * (mFbm(pp * 0.25) - 0.5)) * (1.0 - lysa) * (1.0 - 0.6 * zm.r * uZuz);
kol = mix(kol, vec3(0.4, 0.46, 0.46), clamp(szr, 0.0, 1.0) * 0.6); // szron: siwy nalot, gęstszy na czubkach
// śnieg: pokrywa, wydeptany tam, gdzie się gra
float snieg = uSnieg <= 0.0 ? 0.0 : uSnieg * clamp(1.0 - smoothstep(0.25, 0.75, zm.r * 1.4 + (mFbm(pp * 0.8) - 0.5) * 0.5), 0.0, 1.0);
kol = mix(kol, vec3(0.86, 0.88, 0.92) * (0.93 + 0.07 * mSzum(pp * 6.0)), snieg);
kol *= mix(1.0, 0.78, uMokro * (1.0 - lysa) * (1.0 - snieg)); // mokre źdźbła ciemniejsze i bardziej nasycone
// kałuże w zagłębieniach
float woda = uKaluze * uMokro <= 0.0 ? 0.0 : uKaluze * uMokro * smoothstep(0.64, 0.69, zm.b + (mFbm(pp * 0.6) - 0.5) * 0.3);
kol = mix(kol, kol * 0.35 + vec3(0.02, 0.025, 0.03), woda);
// linie (malowane): lekko falujące i wytarte w niższych ligach
float farba = 0.0;
if (uLinie > 0.5) {
  vec2 pl = pp + uKrzywe * 0.18 * vec2(mSzum(pp.yx * 0.09) - 0.5, mSzum(pp * 0.09 + 5.0) - 0.5);
  float dL = sdLinie(pl), hw = ${GLSL_POL_LINII} + uKrzywe * 0.03, aa = max(max(fwidth(dL), 0.5 * length(fwidth(pl))), 1e-4);
  // 2.1.18: daleka linia była „przerywana”: fwidth(dL) zanika, gdy czwórka pikseli leży po obu stronach środka linii (załamanie
  // abs() w SDF) — szerokość wygładzenia także ze śladu piksela na murawie (fwidth(pl)); linia węższa niż piksel poszerzona
  // do ~1,5 px, a jasność zmniejszona wg pokrycia (sqrt — czytelna jak w transmisji).
  float hwE = max(hw, aa * 0.75), pokr = sqrt(hw / hwE);
  farba = (1.0 - smoothstep(hwE - aa, hwE + aa, dL)) * pokr;
  if (uFarba > 0.0 && farba > 0.0) farba *= 1.0 - uFarba * smoothstep(0.35, 0.75, mFbm(pp * 2.7) + (0.5 - tA.b) * 0.5);
  farba *= mix(0.75 + 0.25 * tA.b, 1.0, 1.0 - lysa); // na glebie farba słabiej trzyma
  farba *= 1.0 - woda * 0.7;
  vec3 kolL = uSnieg > 0.5 ? vec3(0.9, 0.22, 0.04) : vec3(0.86, 0.87, 0.85) * (0.9 + 0.1 * tA.r);
  kol = mix(kol, kolL, farba);
}
diffuseColor.rgb = kol;
float mLysa = lysa, mWoda = woda, mFarba = farba, mSnieg = snieg, mSzr = szr;
vec3 mTN = tN;
`;
// tani: jedna próbka darni, mFbm → mSzum (1 zamiast 3 próbek szumu), bez ziarna 0,5 m i plamek, gleba tylko na łysinach
const FRAG_TANI = tanyFragment(FRAG_PELNY);
function tanyFragment(f: string): string {
  const z = (a: string, b: string) => { if (!f.includes(a)) throw new Error("murawa: tani wariant — brak fragmentu " + a.slice(0, 40)); f = f.replace(a, b); };
  z(f.slice(f.indexOf("if (uProste > 0.5) {"), f.indexOf("float makro = ")), "tA = texture2D(uTA, uv1).rgb; tN = vec3(0.0, 0.0, 1.0);\n");
  z("plamki = mSzum(pp * 0.55 + 2.0);", "plamki = 0.5;");
  z("kol *= 1.0 + (mSzum(pp * 1.9 + 7.3) - 0.5) * 0.14;", "");
  // bez mapy normalnych i szumu ziarna pasy wychodzą mocniej (W1: 13,6% dzień / 12,1% noc wobec 9,4 / 9,7%) — połysk ×0,72
  z("kol *= 1.0 + uSheen * wysF", "kol *= 1.0 + 0.72 * uSheen * wysF");
  z("vec3 gl = texture2D(uZA, pp / 0.95).rgb", "vec3 gl = lysa <= 0.0 ? kol : texture2D(uZA, pp / 0.95).rgb");
  return f.split("mFbm(").join("mSzum(");
}

/** Materiał murawy (boisko z liniami albo trawa wokół: `linie: false`). Kolejne zmiany pogody/zużycia: ustawMurawe(). */
export function materialMurawy(o: OpcjeMurawy): THREE.MeshStandardMaterial {
  const t = tekstury();
  const U: Record<string, THREE.IUniform> = {
    uTA: { value: t.ta }, uSlady: { value: pustaMapaSladow() }, uTN: { value: t.tn }, uZA: { value: t.za }, uZN: { value: t.zn }, uMapa: { value: t.mapa },
    uKol: { value: new THREE.Color() }, uZasieg: { value: new THREE.Vector2(MUR_MAPA_ZASIEG[0], MUR_MAPA_ZASIEG[1]) },
    uWzor: { value: 1 }, uPasy: { value: 18 }, uSheen: { value: 0.1 }, uSucho: { value: 0.1 }, uPlamy: { value: 0 }, uLys: { value: 1 },
    uChwasty: { value: 0 }, uKrzywe: { value: 0 }, uFarba: { value: 0 }, uZuz: { value: 0.2 }, uMokro: { value: 0 }, uKaluze: { value: 0 },
    uSzron: { value: 0 }, uSnieg: { value: 0 }, uSztuczna: { value: 0 }, uLinie: { value: 1 }, uZiarno: { value: 0 }, uProste: { value: 0 }, uWys: { value: 28 }, uLogo: { value: 0 }, uPol: { value: new THREE.Vector2(52.5, 34) },
  };
  const m = zbudujMaterialMurawy(t, U, !!o.tania); ustawMurawe(m, o); return m;
}

/** Tani wariant (słaby szczebel) materiału murawy o WSPÓLNYCH uniformach: ustawMurawe() na oryginale zmienia też jego
 *  (pogoda, zużycie, poziom). Do podmiany mesh.material w locie (auto-jakość) bez utraty stanu. null, gdy to nie murawa PBR. */
export function tanaMurawa(m: THREE.Material): THREE.MeshStandardMaterial | null {
  const U = m.userData.murawa as Record<string, THREE.IUniform> | undefined; if (!U) return null;
  return zbudujMaterialMurawy(tekstury(), U, true);
}

function zbudujMaterialMurawy(t: ReturnType<typeof tekstury>, U: Record<string, THREE.IUniform>, tania: boolean): THREE.MeshStandardMaterial {
  void t; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
  m.userData.murawa = U; if (tania) m.userData.murawaTania = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vMP; varying vec3 vMT; varying vec3 vMB;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMP = position.xy; vMT = normalize((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vMB = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GLSL_FUNKCJE)
      .replace("#include <map_fragment>", tania ? FRAG_TANI : FRAG_PELNY)
      .replace("#include <roughnessmap_fragment>", /* glsl */ `#include <roughnessmap_fragment>
roughnessFactor = mix(0.9, 0.96, mLysa);
roughnessFactor = mix(roughnessFactor, mix(0.78, 0.55, mLysa), uMokro * (1.0 - mSnieg)); // mokro: lekki połysk (bez „srebrzenia” pod reflektorami) // mokro: połysk źdźbeł, błoto lśni
roughnessFactor = mix(roughnessFactor, 0.62, mFarba);
roughnessFactor = mix(roughnessFactor, 0.92, max(mSzr, mSnieg));
if (uSztuczna > 0.5) roughnessFactor = mix(0.6, 0.35, uMokro);
roughnessFactor = mix(roughnessFactor, 0.04, mWoda);`)
      // odbicie zwierciadlane darni: źdźbła zasłaniają się nawzajem (mikrocienie) — słabsze niż gładkiej powierzchni;
      // pełne tylko w kałużach (bez tego mokra murawa pod reflektorami/słońcem nisko świeci białą plamą)
      .replace("#include <lights_fragment_begin>", "{ float mSpek = mix(mix(0.22, 0.5, mLysa), 1.0, mWoda) * (1.0 - 0.3 * uMokro * (1.0 - mWoda)); material.specularColor *= mSpek; material.specularF90 *= mix(mSpek, 1.0, mWoda); } // F90 też — inaczej Fresnel przy niskiej kamerze bieli całą murawę\n#include <lights_fragment_begin>")
      .replace("#include <normal_fragment_maps>", tania ? "#include <normal_fragment_maps>" : /* glsl */ `#include <normal_fragment_maps>
{
  vec3 nG = mTN; vec3 nZ = texture2D(uZN, pp / 0.95).xyz * 2.0 - 1.0;
  vec3 nn = normalize(mix(nG * vec3(1.0, 1.0, 0.9), mix(nZ, vec3(0.0, 0.0, 1.0), uMokro * 0.6), mLysa));
  float sila = (1.0 - mWoda) * (1.0 - mFarba * 0.6) * (1.0 - mSnieg * 0.7);
  nn.xy *= sila;
  normal = normalize(vMT * nn.x + vMB * nn.y + normal * nn.z);
}`);
  };
  m.customProgramCacheKey = () => (tania ? "murawa-pbr-tania" : "murawa-pbr");
  return m;
}

// ——— ślady meczu (pkt 30, sesja 7) ———
// Mapa śladów nad boiskiem z otoczeniem (zasięg jak mapa zużycia: ±56,5 × ±37 m, 768 × 503, ~15 cm na teksel, jeden kanał R8 —
// wysłanie po zdarzeniu ~0,39 MB), kanał R dodawany
// w shaderze do zużycia: ok. 0,25 — przerzedzona, wydeptana darń; > 0,5 — wyrwana darń i gleba (ta sama logika co zużycie z mapy).
// Ślady się sumują i zostają do końca meczu. Kształty deterministyczne (kierunek z położenia), bez Math.random → powtórka identyczna.
let _pustaSl: THREE.DataTexture | null = null;
function pustaMapaSladow(): THREE.DataTexture { if (!_pustaSl) { _pustaSl = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); _pustaSl.needsUpdate = true; } return _pustaSl; }
const SL_W = 768, SL_H = Math.round((768 * MUR_MAPA_ZASIEG[1]) / MUR_MAPA_ZASIEG[0]);
export type RodzajSladu = "wslizg" | "upadek" | "bramkarz" | "darn";
interface MapaSladow { tex: THREE.DataTexture; d: Uint8Array }
/** Ślad meczu na murawie w miejscu (x, z) sceny (środek boiska = 0). Działa na wspólnych uniformach (pełny i tani wariant). */
export function malujSladMurawy(m: THREE.Material, x: number, z: number, rodzaj: RodzajSladu, kat?: number): void {
  const U = m.userData.murawa as Record<string, THREE.IUniform> | undefined; if (!U?.uSlady) return;
  let ms = U.uSlady.value?.userData?.mapaSladow as MapaSladow | undefined;
  if (!ms) { const d = new Uint8Array(SL_W * SL_H);
    const tex = new THREE.DataTexture(d, SL_W, SL_H, THREE.RedFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    ms = { tex, d }; tex.userData.mapaSladow = ms; U.uSlady.value = tex; }
  // płaszczyzna murawy obrócona o −90° wokół X: lokalne (x, y) = świat (x, −z); mu = p / zasięg · 0,5 + 0,5
  const u = (x / MUR_MAPA_ZASIEG[0]) * 0.5 + 0.5, v = (-z / MUR_MAPA_ZASIEG[1]) * 0.5 + 0.5;
  const hz = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, a = kat ?? hz * Math.PI;
  const [dl, sz, sila] = rodzaj === "wslizg" ? [2.6, 0.38, 0.62] : rodzaj === "bramkarz" ? [1.4, 0.7, 0.5] : rodzaj === "upadek" ? [1.0, 0.55, 0.34] : [0.32, 0.22, 0.7];
  const mx = (MUR_MAPA_ZASIEG[0] * 2) / SL_W, my = (MUR_MAPA_ZASIEG[1] * 2) / SL_H, ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(Math.max(dl, sz) / Math.min(mx, my));
  const cx = Math.round(u * SL_W), cy = Math.round(v * SL_H);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const px = cx + i, py = cy + j; if (px < 0 || py < 0 || px >= SL_W || py >= SL_H) continue;
    const wx = i * mx, wz = j * my, du = wx * ca + wz * sa, dv = -wx * sa + wz * ca; // układ śladu (wzdłuż, w poprzek)
    const t = du / (dl / 2); if (Math.abs(t) > 1) continue;
    const szer = rodzaj === "wslizg" ? sz * (0.55 + 0.45 * (t + 1) / 2) : sz; // wślizg: rozszerza się ku końcowi (bruzda od korków)
    const e = 1 - Math.pow(Math.abs(dv) / (szer / 2), 2) - (rodzaj === "wslizg" ? 0 : t * t); if (e <= 0) continue;
    const w = Math.min(1, e * 1.8) * sila * (rodzaj === "wslizg" ? 0.7 + 0.3 * Math.abs(Math.sin(dv * 40)) : 1); // prążki korków
    const k = py * SL_W + px; ms.d[k] = Math.min(255, ms.d[k] + Math.round(w * 255));
  }
  ms.tex.needsUpdate = true;
}

/** Zmiana parametrów murawy w locie (pogoda, zużycie, wzór) — bez rekompilacji. */
export function ustawMurawe(m: THREE.Material, o: Partial<OpcjeMurawy>): void {
  const U = m.userData.murawa as Record<string, THREE.IUniform> | undefined; if (!U) return;
  if (o.poziom != null) {
    const p = parametryMurawy(o.poziom);
    U.uPoziom = { value: Math.max(1, Math.min(POZIOMY.length, Math.round(o.poziom))) }; (U.uKol.value as THREE.Color).set(U.u4k?.value ? KOL_MURAWY_4K[U.uPoziom.value - 1] : p.kol);
    U.uSheen.value = p.sheen; U.uSucho.value = p.sucho; U.uPlamy.value = p.plamy; U.uLys.value = p.lys;
    U.uChwasty.value = p.chwasty; U.uKrzywe.value = p.krzywe; U.uFarba.value = p.farba;
  }
  if (o.wzor) U.uWzor.value = WZORY[o.wzor];
  if (o.pasy != null) U.uPasy.value = o.pasy;
  if (o.zuzycie != null) U.uZuz.value = o.zuzycie;
  if (o.mokro != null) U.uMokro.value = o.mokro;
  if (o.kaluze != null) U.uKaluze.value = o.kaluze ? 1 : 0;
  if (o.szron != null) U.uSzron.value = o.szron;
  if (o.snieg != null) U.uSnieg.value = o.snieg ? 1 : 0;
  if (o.sztuczna != null) U.uSztuczna.value = o.sztuczna ? 1 : 0;
  if (o.linie != null) U.uLinie.value = o.linie ? 1 : 0;
  if (o.ziarno != null) U.uZiarno.value = (o.ziarno % 1000) / 1000;
  if (o.proste != null) U.uProste.value = o.proste ? 1 : 0;
  if (o.wysokosc != null && U.uWys) U.uWys.value = o.wysokosc;
  if (o.logo != null && U.uLogo) U.uLogo.value = o.logo ? 1 : 0;
  if (o.wymiary && U.uPol) (U.uPol.value as THREE.Vector2).set(o.wymiary[0] / 2, o.wymiary[1] / 2);
}
