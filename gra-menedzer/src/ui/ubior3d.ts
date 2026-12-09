// Ubiór 3D — tłumaczy opis z generatora ubioru (src/engine/generatorUbioru) na model 3D piłkarza. Jedyne miejsce w UI, które
// zamienia warstwy na materiały: Mecz3D, zdjęcie drużyny, portrety i podglądy wołają te funkcje (bez własnych kopii logiki).
//
//   warunkiUbioru(pogoda, rozgrywki, klucz)        → WarunkiUbioru (z PogodaUbioru generatora pogody / pogodaSwiatlo)
//   strojUbioru(kit)                               → StrojUbioru (kolory kompletu)
//   opcjeModeluUbioru(ub)                          → opcje stworzPostac/stworzModel (dlugiRekaw, termo, lajkry, skarpety, rękawiczki)
//   warstwyPoUtworzeniu(rig, ub)                   → długie lajkry / spodnie bramkarza (shader skóry, wspólny program)
//   nalozWierzch(rig, w, lekka) / zdejmijWierzch   → kurtka, parka, bluza, bezrękawnik albo znacznik (wspólne materiały)
//
// Wydajność: materiały wierzchu i warstw w pamięci podręcznej wg koloru (współdzielone przez wszystkich), shader lajkr ma jeden
// klucz programu (jedna kompilacja), wszystko liczone RAZ przy tworzeniu postaci — zero alokacji na klatkę.
import { kolorKontrastowy } from "../engine/generatorUbioru/rekawiczki";
import * as THREE from "three";
import type { Rig } from "./three/pilkarzModel";
import { POGODY_360, type Getry360, type Pogoda360, type Rekaw360 } from "./stroj360/typy";
import { kolorRekawaProjektu, type ProjektStroju } from "./three/wzorStroju";
import type { Zawodnik } from "../engine/types";
import { kolorBielizny, ubiorZawodnika, type Ubior, type WarunkiUbioru, type StrojUbioru, type Wierzch, type Organizator, type DlugoscLajkr } from "../engine/generatorUbioru";
import type { Rozgrywki } from "../engine/generatorNaszywek/typy";

/** Organizator dla zasad ubioru (skarpety w UEFA, znaczniki bez fluo) z rozgrywek meczu (generatorNaszywek). */
export function organizatorUbioru(r: Pick<Rozgrywki, "rodzaj" | "poziom" | "repr"> | undefined): Organizator {
  if (!r) return "PZPN";
  if (r.rodzaj === "uefa") return "UEFA";
  if (r.rodzaj === "reprezentacja") return r.repr === "towarzyski" ? "FIFA" : "UEFA";
  if (r.rodzaj === "sparing") return "towarzyski";
  return r.poziom >= 5 ? "ZPN" : "PZPN";
}

/** Warunki ubioru z pogody meczu (pogodaUbioruMeczu: temp °C, opad, wiatr km/h). */
export function warunkiUbioru(p: { temp: number; opad?: "brak" | "deszcz" | "snieg" | null; wiatr?: number; slonceNisko?: boolean } | undefined, organizator: Organizator, klucz: string, zapas?: { temp: number; opad?: "deszcz" | "snieg" | null }): WarunkiUbioru {
  if (!p) return { temp: zapas?.temp ?? 15, opad: zapas?.opad ?? null, organizator, klucz };
  return { temp: p.temp, opad: p.opad === "brak" || !p.opad ? null : p.opad, wiatr: p.wiatr != null ? p.wiatr / 3.6 : undefined, organizator, klucz, slonceNisko: !!p.slonceNisko };
}

/** StrojUbioru z kompletu gry (Kit: baza/dodatek/wzór; spodenki i getry jak w Mecz3D). */
export function strojUbioru(k: { baza: string; dodatek: string; wzor?: string; spodenki?: string; getry?: string }): StrojUbioru {
  return { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki ?? k.dodatek, getry: k.getry ?? k.baza };
}

/** Opcje modelu (stworzPostac / stworzModel) z opisu ubioru. Buty z kompletu meczowego (kolor z DNA, korki wg murawy); w ligach ZPN
 *  bez nazwisk (kompletMeczowy/nadruki) klucz `nazwisko: undefined` nadpisuje nazwisko w opcjach postaci (rozwinięcie po nazwisku). */
export function opcjeModeluUbioru(ub: Ubior): { dlugiRekaw: boolean; termo?: string; lajkry?: string; skarpety: string; skarpetyStyl: import("../engine/kompletMeczowy/getry").StylSkarpet; skarpetyTasma: boolean; rekawiczki?: string; buty?: string; butyAkcent?: string; korki?: import("./three/korki3d").RodzajKorkow; butyWzor?: import("./three/korki3d").WzorButa3d; nazwisko?: undefined } {
  const o: ReturnType<typeof opcjeModeluUbioru> = { dlugiRekaw: ub.koszulka.rekaw === "dlugi", termo: ub.termo?.kolor, lajkry: (ub.spodnieBramkarza ?? ub.lajkry)?.kolor, skarpety: ub.skarpety.kolor, skarpetyStyl: ub.skarpety.styl, skarpetyTasma: ub.skarpety.tasma, rekawiczki: ub.rekawiczki?.kolor }; // łatka 1.4: getry cięte + skarpety antypoślizgowe
  if (ub.nogi) { o.buty = ub.nogi.buty.kolor; o.butyAkcent = ub.nogi.buty.akcent; o.korki = ub.nogi.buty.korki; o.butyWzor = ub.nogi.buty.wzor; } // korki3d: akcent cholewki i kołki wg murawy
  if (ub.nadruki && !ub.nadruki.nazwiska) o.nazwisko = undefined;
  return o;
}

/** Ubiór sędziego (główny, asystenci) z TEGO SAMEGO generatora co zawodnicy: nawyk z DNA + pogoda meczu (długi rękaw albo termo
 *  w kolorze rękawa, lajkry w kolorze spodenek, czarne rękawiczki w mrozie). `kit` — parametry stroju sędziego (parametrySedziego3d). */
export function opcjeSedziego3d(o: { id: string; dna?: number }, w: WarunkiUbioru, kit: { koszulka: string; dodatek?: string; wzor?: string; spodenki: string; getry: string; dlugiRekaw?: boolean }): { dlugiRekaw: boolean; termo?: string; lajkry?: string; rekawiczki?: string } {
  try {
    const ub = ubiorZawodnika(o, w, strojUbioru({ baza: kit.koszulka, dodatek: kit.dodatek ?? kit.koszulka, wzor: kit.wzor, spodenki: kit.spodenki, getry: kit.getry }), "pole");
    return { dlugiRekaw: ub.koszulka.rekaw === "dlugi", termo: ub.termo?.kolor, lajkry: ub.lajkry?.kolor, rekawiczki: ub.rekawiczki ? kolorKontrastowy([], [ub.koszulka.kolorRekawa, ub.termo?.kolor ?? ""]) : undefined }; // czarne, a przy czarnym rękawie — białe
  } catch { return { dlugiRekaw: !!kit.dlugiRekaw }; }
}

/** Ubiór do podglądu: generator ubioru (nawyk zawodnika z DNA + temperatura wybranej pogody) i ręczne nadpisania z chipów.
 *  Twarde zasady (IFAB 4, UEFA 42): termo w kolorze rękawa i NIGDY pod długim rękawem, lajkry w kolorze spodenek, taśma i skarpeta
 *  w kolorze getra, ochraniacze pod getrem (zrolowany getr: płytka wystaje nad wałek — kolor, obrys, pasek/rękaw). */
export function ubiorPodgladu(k: { pogoda?: Pogoda360; zawodnik?: Zawodnik; osoba?: string; poziom?: number; rekaw?: Rekaw360; getry?: Getry360 }, p: ProjektStroju): Ubior {
  const br = !!p.bramkarz, temp = POGODY_360.find((x) => x.id === k.pogoda)?.temp ?? 18;
  const st: StrojUbioru = { koszulka: p.baza, dodatek: p.dodatek, wzor: p.wzor, spodenki: p.spodenki, getry: p.getry, rekaw: kolorRekawaProjektu(p) };
  const z = k.zawodnik;
  const ub = ubiorZawodnika({ id: z?.id ?? k.osoba ?? `manekin:${p.baza}${p.dodatek}`, wiek: z?.wiek, dna: z?.dna, kraj: z?.kraj, wzrost: z?.wzrost }, { temp, opad: null, organizator: "PZPN", poziom: k.poziom, slonceNisko: k.pogoda === "upal" }, st, br ? "bramkarz" : "pole");
  const kb = kolorBielizny(st);
  if (k.rekaw === "krotki") { ub.koszulka.rekaw = "krotki"; ub.termo = null; }
  else if (k.rekaw === "dlugi") { ub.koszulka.rekaw = "dlugi"; ub.termo = null; }
  else if (k.rekaw === "termo") { ub.koszulka.rekaw = "krotki"; ub.termo = { kolor: kb.termo }; }
  if (ub.nogi && k.getry === "wysoko") { ub.nogi = { ...ub.nogi, getry: { wariant: "doKolana", gora: 0.506 }, nagolenniki: { ...ub.nogi.nagolenniki, widoczne: false, wystajeCm: 0 }, tasma: ub.nogi.tasma && ub.nogi.getry.wariant === "zrolowane" ? null : ub.nogi.tasma }; }
  else if (ub.nogi && k.getry === "opuszczone") { ub.nogi = { ...ub.nogi, getry: { wariant: "zrolowane", gora: ub.nogi.getry.wariant === "zrolowane" ? ub.nogi.getry.gora : 0.41 }, nagolenniki: { ...ub.nogi.nagolenniki, widoczne: true, wystajeCm: ub.nogi.nagolenniki.wystajeCm || 3 + (ub.nogi.nagolenniki.wysokoscCm % 1) * 4.5 }, tasma: { kolor: kb.tasma, miejsce: "podKolanem" } }; }
  if (ub.nogi) ub.getry.tasma = ub.nogi.tasma?.kolor ?? null;
  return ub;
}

// ——— długie lajkry / spodnie bramkarza: kolor nóg poniżej spodenek w shaderze skóry (pozycja spoczynkowa, y w metrach) ———
// Siatka Skora: 0,493–1,843 m; spodenki od 0,774 m, getry do 0,506 m — ręce i głowa są wyżej niż 1,0 m, więc cięcie dotyczy tylko nóg.
const CIECIE: Record<DlugoscLajkr | "spodnie", number> = { krotkie: -1, udo: 0.66, kolano: 0.5, lydka: 0.3, spodnie: 0.3 };
type UniformyLajkr = { uLajk: { value: THREE.Color }; uCut: { value: number }; uGetK: { value: THREE.Color }; uGetOd: { value: number }; uGetDo: { value: number } };
function lajkryWSkorze(mat: THREE.Material): UniformyLajkr {
  const ud = mat.userData as { lajkryU?: UniformyLajkr };
  if (ud.lajkryU) return ud.lajkryU;
  const U: UniformyLajkr = { uLajk: { value: new THREE.Color() }, uCut: { value: -1 }, uGetK: { value: new THREE.Color() }, uGetOd: { value: 9 }, uGetDo: { value: 9 } };
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying float vYb;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vYb = position.y;");
    // getry naciągnięte nad kolano: pas skóry [uGetOd, uGetDo] w kolorze getra (siatka getra kończy się pod kolanem)
    sh.fragmentShader = "varying float vYb;\nuniform vec3 uLajk;\nuniform float uCut;\nuniform vec3 uGetK;\nuniform float uGetOd;\nuniform float uGetDo;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n if (vYb < uCut) diffuseColor.rgb = uLajk;\n if (vYb > uGetOd && vYb < uGetDo) diffuseColor.rgb = uGetK;");
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|lajkryDl2`; // jeden program dla wszystkich postaci z długimi lajkrami / getrami nad kolano
  mat.needsUpdate = true; ud.lajkryU = U; return U;
}

/** Warstwy wymagające modelu (po stworzModel/stworzPostac): długie lajkry albo spodnie bramkarskie, getry (nad kolano / zrolowane
 *  z widocznym nagolennikiem, taśma). Raz przy tworzeniu. */
export function warstwyPoUtworzeniu(rig: Rig | undefined, ub: Ubior) {
  if (!rig) return;
  if (ub.nogi) getryKompletu(rig, ub);
  czapkaBramkarza(rig, ub.czapka?.kolor ?? null);
  const dl = ub.spodnieBramkarza ? "spodnie" : ub.lajkry?.dlugosc;
  if (!dl || dl === "krotkie") return;
  const kolor = (ub.spodnieBramkarza ?? ub.lajkry)!.kolor;
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh || sm.userData.czesc !== "Skora") return;
    const U = lajkryWSkorze(sm.material as THREE.Material); U.uLajk.value.set(kolor); U.uCut.value = CIECIE[dl];
  });
}

// ——— wierzch: kurtka / parka / bluza / bezrękawnik / znacznik (wspólne materiały wg koloru) ———
const matWierzchu = new Map<string, THREE.Material>();
function materialWierzchu(w: Wierzch, lekka: boolean): THREE.Material {
  const k = `${w.rodzaj}|${w.kolor}|${lekka ? 1 : 0}`; let m = matWierzchu.get(k);
  if (!m) {
    const szorstkosc = w.rodzaj === "przeciwdeszczowa" ? 0.32 : w.rodzaj === "parka" ? 0.62 : w.rodzaj === "znacznik" ? 0.7 : 0.85;
    m = lekka ? new THREE.MeshLambertMaterial({ color: w.kolor }) : new THREE.MeshStandardMaterial({ color: w.kolor, roughness: szorstkosc, metalness: 0 });
    m.name = `wierzch-${w.rodzaj}`; m.userData.wspolny = true; matWierzchu.set(k, m);
  }
  return m;
}
const CZESCI_WIERZCHU = new Set(["Koszulka", "Przedramie", "Spodenki", "Lajkry"]);
/** Zakłada wierzch (ławka: kurtka/parka/bluza/bezrękawnik; rozgrzewka: znacznik). null = bez wierzchu (zdejmuje). */
export function nalozWierzch(rig: Rig | undefined, w: Wierzch | null, lekka = false) {
  if (!rig) return;
  if (!w) { zdejmijWierzch(rig); return; }
  const mat = materialWierzchu(w, lekka);
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; const cz = sm.userData?.czesc as string | undefined; if (!sm.isMesh || !cz || !CZESCI_WIERZCHU.has(cz)) return;
    const orig = (sm.userData.matOrig ??= sm.material) as THREE.Material;
    const zakryj = cz === "Koszulka" || (cz === "Przedramie" && w.rekaw === "dlugi") || (w.dlugi && (cz === "Spodenki" || cz === "Lajkry"));
    sm.material = zakryj ? mat : orig;
  });
}
/** Zdejmuje wierzch (wejście na boisko: rezerwowy zdejmuje kurtkę albo znacznik). */
export function zdejmijWierzch(rig: Rig | undefined) {
  rig?.korzen.traverse((o) => { const sm = o as THREE.Mesh; if (sm.isMesh && sm.userData.matOrig) { sm.material = sm.userData.matOrig as THREE.Material; delete sm.userData.matOrig; } });
}

// ——— getry kompletu meczowego (kompletMeczowy/getry.ts): nad kolano, zrolowane z nagolennikiem, taśma ———
// Siatka „Getry” kończy się na ~0,506 m (pod kolanem); pilkarzModel u zawodników z DNA „getry opuszczone” pokazuje skórę powyżej
// progu (0,36–0,47). Tu (IFAB 4: nagolenniki obowiązkowe i ZAKRYTE getrem; taśma w kolorze getra):
// (1) nad kolano — pas skóry 0,50…góra w kolorze getra (shader skóry, ten sam program co lajkry);
// (2) zarys nagolennika POD getrem: wybrzuszenie z przodu goleni (bump z pochodnych ekranowych — zero tekstur, kilka instrukcji;
//     na słabej jakości — materiał Lambert — tylko jaśniejsza, napięta dzianina i cień krawędzi, bez liczenia normalnych);
// (3) zrolowane — wałek zrolowanego getra, pod nim pasek taśmy w kolorze getra, a nad wałkiem wystaje ochraniacz normalnej
//     wielkości (łatka 1.4, kompletMeczowy/ochraniacze.ts): płytka z przodu goleni w swoim kolorze, z zaokrąglonymi narożnikami,
//     ciemnym obrysem i nadrukiem (paski, pas, numer, flaga, wzór), pasek/rzep dookoła łydki albo rękaw kompresyjny;
// (4) taśma pod kolanem / przy kostce w kolorze getra (lekko ciemniejsza i błyszcząca — jak taśma na tkaninie).
type UniformyGetrow = { uWal: { value: THREE.Vector2 }; uWalK: { value: THREE.Color }; uNag: { value: THREE.Vector4 }; uNagK: { value: THREE.Color }; uTas: { value: THREE.Vector2 }; uTasK: { value: THREE.Color };
  /** x: wysokość paska/rzepu (9 — brak), y: rękaw kompresyjny (0/1), z: nadruk (0 gładki, 1 paski, 2 pas, 3 numer, 4 flaga, 5 wzór) */ uNagP: { value: THREE.Vector4 }; uNagA: { value: THREE.Color }; uPasK: { value: THREE.Color } };
const KOD_NADRUKU = { gladki: 0, pasy: 1, pasSrodkowy: 2, numer: 3, flaga: 4, wzor: 5 } as const;
/** Wysokości nagolennika (m, model w pozie spoczynkowej; kostka ≈ 0,1, kolano ≈ 0,5) wg rodzaju i wariantu getra. */
export function zakresNagolennika(n: NonNullable<Ubior["nogi"]>, prog: number): { od: number; do: number; krawedz: [number, number] | null } {
  const h = (n.nagolenniki.wysokoscCm ?? 16) / 100; // płytka wg rozmiaru (model ≈ 1:1 w metrach)
  // zrolowany getr: płytka normalnej wielkości wystaje nad wałek o wystajeCm (cała reszta pod zrolowaną dzianiną)
  if (n.getry.wariant === "zrolowane" && prog < 1) { const top = Math.min(0.488, prog + Math.max(0.025, (n.nagolenniki.wystajeCm || 4) / 100)); return { od: top - h, do: top, krawedz: [prog - 0.002, top] }; }
  if (n.nagolenniki.rodzaj === "zKostka") return { od: 0.085, do: Math.max(0.36, 0.13 + h + 0.05), krawedz: null }; // osłona kostki + płytka
  return { od: 0.445 - h, do: 0.445, krawedz: null }; // płytka kończy się ~6 cm pod kolanem
}
function getryWMaterial(mat: THREE.Material): UniformyGetrow {
  const ud = mat.userData as { getryU?: UniformyGetrow };
  if (ud.getryU) return ud.getryU;
  const U: UniformyGetrow = { uWal: { value: new THREE.Vector2(9, 9) }, uWalK: { value: new THREE.Color() }, uNag: { value: new THREE.Vector4(9, 9, 9, 9) }, uNagK: { value: new THREE.Color() }, uTas: { value: new THREE.Vector2(9, 9) }, uTasK: { value: new THREE.Color() }, uNagP: { value: new THREE.Vector4(9, 0, 0, 0) }, uNagA: { value: new THREE.Color() }, uPasK: { value: new THREE.Color() } };
  const lekka = (mat as THREE.Material).type === "MeshLambertMaterial";
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying float vYg; varying float vNz; varying float vNx;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vYg = position.y; vNz = objectNormal.z; vNx = objectNormal.x;");
    // wysokość „pod dzianiną” (m): nagolennik z przodu goleni + wałek zrolowanego getra + grzbiet taśmy
    const wys = `float hNag = smoothstep(uNag.x, uNag.x + 0.014, vYg) * (1.0 - smoothstep(uNag.y - 0.012, uNag.y, vYg)) * smoothstep(0.2, 0.62, vNz);
 float hWal = smoothstep(uWal.x, uWal.x + 0.005, vYg) * (1.0 - smoothstep(uWal.y - 0.006, uWal.y, vYg));
 float hTas = step(uTas.x, vYg) * step(vYg, uTas.y);
 float hG = hNag * 0.0055 + hWal * 0.0035 + hTas * 0.0006;`;
    sh.fragmentShader = "varying float vYg; varying float vNz; varying float vNx;\nuniform vec2 uWal; uniform vec3 uWalK; uniform vec4 uNag; uniform vec3 uNagK; uniform vec2 uTas; uniform vec3 uTasK; uniform vec4 uNagP; uniform vec3 uNagA; uniform vec3 uPasK;\n" + sh.fragmentShader
      .replace("#include <normal_fragment_begin>", `${wys}\n#include <normal_fragment_begin>`)
      .replace("#include <emissivemap_fragment>", `diffuseColor.rgb *= 1.0 + 0.05 * hNag - 0.12 * hNag * (1.0 - smoothstep(0.0, 0.25, hNag)); // napięta dzianina na nagolenniku, cień przy krawędzi
 if (vYg > uWal.x && vYg < uWal.y) diffuseColor.rgb = uWalK;
 if (vYg > uNag.z && vYg < uNag.w + (uNagP.y > 0.5 ? 0.012 : 0.0)) { // ochraniacz nad zrolowanym getrem (osobny przedmiot, nie skóra)
   if (uNagP.y > 0.5) diffuseColor.rgb = uPasK * (0.92 + 0.08 * sin(vYg * 1400.0)); // rękaw kompresyjny dookoła łydki
   float oGora = uNag.w - 0.016 * (1.0 - smoothstep(0.35, 0.9, vNz)); // zaokrąglone narożniki płytki
   float oPrzod = smoothstep(0.16, 0.26, vNz);
   if (vYg < oGora && oPrzod > 0.0) {
     vec3 oC = uNagK * (0.88 + 0.18 * smoothstep(uNag.z, oGora, vYg)); // połysk tworzywa ku górze
     float oNad = uNagP.z;
     if (oNad > 0.5 && oNad < 1.5 && fract(vYg * 55.0) < 0.3) oC = uNagA;
     else if (oNad > 1.5 && oNad < 2.5 && abs(vNx) < 0.12) oC = uNagA;
     else if (oNad > 2.5 && oNad < 3.5 && abs(vNx) < 0.09 && vYg > oGora - 0.045 && vYg < oGora - 0.014) oC = uNagA;
     else if (oNad > 3.5 && oNad < 4.5 && vYg > oGora - 0.04 && vYg < oGora - 0.012) oC = vYg > oGora - 0.026 ? vec3(0.92) : vec3(0.72, 0.03, 0.09);
     else if (oNad > 4.5 && step(0.55, fract(vYg * 70.0)) * step(0.5, fract(vNx * 7.0)) > 0.5) oC = uNagA;
     if (uNagP.y > 0.5) oC = mix(uPasK * 1.12, oC, 0.25); // płytka w kieszeni rękawa — widać jej kształt
     float oObrys = max(step(oGora - 0.0028, vYg), 1.0 - smoothstep(0.26, 0.34, vNz));
     diffuseColor.rgb = mix(diffuseColor.rgb, oC * (1.0 - 0.5 * oObrys), oPrzod);
   }
   if (abs(vYg - uNagP.x) < 0.009) diffuseColor.rgb = uPasK * (abs(vYg - uNagP.x) > 0.0062 ? 0.55 : 1.0); // pasek / rzep / taśma dookoła łydki
 }
 if (vYg > uTas.x && vYg < uTas.y) diffuseColor.rgb = uTasK;
#include <emissivemap_fragment>`);
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ // zarys nagolennika i wałka: bump z pochodnych ekranowych (jak bumpMap three.js, bez tekstury); hG w metrach → nachylenie
 vec2 dH = vec2(dFdx(hG), dFdy(hG)) * 1.6;
 vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition);
 vec3 R1 = cross(sY, normal), R2 = cross(normal, sX);
 float fDet = dot(sX, R1) * faceDirection;
 normal = normalize(abs(fDet) * normal - sign(fDet) * (dH.x * R1 + dH.y * R2));
}`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|getryKM2${lekka ? "L" : ""}`;
  mat.needsUpdate = true; ud.getryU = U; return U;
}
function getryKompletu(rig: Rig, ub: Ubior) {
  const n = ub.nogi!; const kolor = new THREE.Color(ub.getry.kolor);
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    const cz = sm.userData.czesc as string | undefined;
    if (cz === "Skora") { const U = lajkryWSkorze(sm.material as THREE.Material); if (n.getry.wariant === "nadKolano") { U.uGetK.value.copy(kolor); U.uGetOd.value = 0.49; U.uGetDo.value = n.getry.gora; } else { U.uGetOd.value = 9; U.uGetDo.value = 9; } }
    if (cz !== "Getry") return;
    const U = getryWMaterial(sm.material as THREE.Material);
    const prog = (rig as { styl?: { getry?: number } }).styl?.getry ?? 9; // próg getra opuszczonego w modelu (DNA) — ten sam co w pilkarzModel
    const zr = n.getry.wariant === "zrolowane" && prog < 1;
    const z = zakresNagolennika(n, prog);
    U.uNag.value.set(z.od, z.do, z.krawedz?.[0] ?? 9, z.krawedz?.[1] ?? 9); U.uNagK.value.set(n.nagolenniki.kolor);
    // ochraniacz widoczny nad wałkiem: nadruk, akcent, rękaw/pasek (wsuwany — przezroczysta taśma mocująca u części zawodników)
    const och = n.nagolenniki, top = z.krawedz?.[1] ?? 9, wsuw = och.model === "wsuwany";
    const pasekY = !z.krawedz ? 9 : och.model === "zRekawem" ? 9 : wsuw ? ((och.wysokoscCm * 10) % 10 < 5 ? top - 0.018 : 9) : top - 0.022;
    U.uNagP.value.set(pasekY > (z.krawedz?.[0] ?? 9) + 0.006 ? pasekY : 9, och.model === "zRekawem" && z.krawedz ? 1 : 0, KOD_NADRUKU[och.nadruk ?? "gladki"], 0);
    U.uNagA.value.set(och.akcent ?? "#ffffff"); U.uPasK.value.set(och.pasek ?? "#d9dde2");
    if (zr) { U.uWal.value.set(prog - 0.014, prog + 0.002); U.uWalK.value.copy(kolor).multiplyScalar(0.74); } else U.uWal.value.set(9, 9);
    // taśma: na zrolowanym getrze tuż pod wałkiem (trzyma nagolennik mini), inaczej pod kolanem albo przy kostce
    if (n.tasma) { const y = zr ? prog - 0.034 : n.tasma.miejsce === "kostka" ? 0.115 : 0.46; U.uTas.value.set(y, y + 0.018); U.uTasK.value.set(n.tasma.kolor).multiplyScalar(0.86); } else U.uTas.value.set(9, 9);
  });
}

// ——— czapka z daszkiem bramkarza (razące słońce; IFAB 4.4): półkula + daszek przypięte do kości głowy ———
const geoCzapki = new Map<string, THREE.BufferGeometry>(), matCzapki = new Map<string, THREE.Material>();
function geometriaCzapki(): { kopula: THREE.BufferGeometry; daszek: THREE.BufferGeometry } {
  let k = geoCzapki.get("k"), d = geoCzapki.get("d");
  if (!k || !d) {
    k = new THREE.SphereGeometry(0.1, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); k.scale(0.93, 0.78, 1.05);
    d = new THREE.CircleGeometry(0.085, 14, 0, Math.PI); d.rotateX(-Math.PI / 2); d.scale(1, 1, 0.85); d.translate(0, 0, 0.085); // półkole przed czołem
    geoCzapki.set("k", k); geoCzapki.set("d", d);
  }
  return { kopula: k, daszek: d };
}
/** Zakłada (kolor) albo zdejmuje (null) czapkę bramkarza. Pozycja liczona w pozie bazowej: nad kością głowy, daszek do przodu (+Z modelu). */
export function czapkaBramkarza(rig: Rig, kolor: string | null) {
  const glowa = rig.kosci.head; if (!glowa) return;
  const stara = glowa.getObjectByName("czapkaBramkarza"); if (stara) glowa.remove(stara);
  if (!kolor) return;
  let m = matCzapki.get(kolor); if (!m) { m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }); m.userData.wspolny = true; matCzapki.set(kolor, m); }
  const { kopula, daszek } = geometriaCzapki();
  const g = new THREE.Group(); g.name = "czapkaBramkarza";
  g.add(new THREE.Mesh(kopula, m)); const dz = new THREE.Mesh(daszek, m); dz.position.set(0, 0.012, 0); dz.rotation.x = 0.12; g.add(dz);
  // ustawienie w świecie: środek czaszki ~0,1 m nad kością głowy, przodem jak model (+Z korzenia)
  rig.korzen.updateMatrixWorld(true);
  const pG = new THREE.Vector3().setFromMatrixPosition(glowa.matrixWorld), qK = rig.korzen.getWorldQuaternion(new THREE.Quaternion());
  const sK = rig.korzen.getWorldScale(new THREE.Vector3()).y || 1;
  const cel = pG.clone().add(new THREE.Vector3(0, 0.105 * sK, 0.005 * sK).applyQuaternion(qK));
  glowa.add(g); g.position.copy(glowa.worldToLocal(cel));
  const qG = glowa.getWorldQuaternion(new THREE.Quaternion()); g.quaternion.copy(qG.invert().multiply(qK));
  const sG = glowa.getWorldScale(new THREE.Vector3()).y || 1; g.scale.setScalar(sK / sG);
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
}
