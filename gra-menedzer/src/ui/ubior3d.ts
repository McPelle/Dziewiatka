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
import * as THREE from "three";
import type { Rig } from "./three/pilkarzModel";
import type { Ubior, WarunkiUbioru, StrojUbioru, Wierzch, Organizator, DlugoscLajkr } from "../engine/generatorUbioru";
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
export function warunkiUbioru(p: { temp: number; opad?: "brak" | "deszcz" | "snieg" | null; wiatr?: number } | undefined, organizator: Organizator, klucz: string, zapas?: { temp: number; opad?: "deszcz" | "snieg" | null }): WarunkiUbioru {
  if (!p) return { temp: zapas?.temp ?? 15, opad: zapas?.opad ?? null, organizator, klucz };
  return { temp: p.temp, opad: p.opad === "brak" || !p.opad ? null : p.opad, wiatr: p.wiatr != null ? p.wiatr / 3.6 : undefined, organizator, klucz };
}

/** StrojUbioru z kompletu gry (Kit: baza/dodatek/wzór; spodenki i getry jak w Mecz3D). */
export function strojUbioru(k: { baza: string; dodatek: string; wzor?: string; spodenki?: string; getry?: string }): StrojUbioru {
  return { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki ?? k.dodatek, getry: k.getry ?? k.baza };
}

/** Opcje modelu (stworzPostac / stworzModel) z opisu ubioru. Buty z kompletu meczowego (kolor z DNA, korki wg murawy); w ligach ZPN
 *  bez nazwisk (kompletMeczowy/nadruki) klucz `nazwisko: undefined` nadpisuje nazwisko w opcjach postaci (rozwinięcie po nazwisku). */
export function opcjeModeluUbioru(ub: Ubior): { dlugiRekaw: boolean; termo?: string; lajkry?: string; skarpety: string; rekawiczki?: string; buty?: string; butyAkcent?: string; korki?: import("./three/korki3d").RodzajKorkow; nazwisko?: undefined } {
  const o: ReturnType<typeof opcjeModeluUbioru> = { dlugiRekaw: ub.koszulka.rekaw === "dlugi", termo: ub.termo?.kolor, lajkry: (ub.spodnieBramkarza ?? ub.lajkry)?.kolor, skarpety: ub.skarpety.kolor, rekawiczki: ub.rekawiczki?.kolor };
  if (ub.nogi) { o.buty = ub.nogi.buty.kolor; o.butyAkcent = ub.nogi.buty.akcent; o.korki = ub.nogi.buty.korki; } // korki3d: akcent cholewki i kołki wg murawy
  if (ub.nadruki && !ub.nadruki.nazwiska) o.nazwisko = undefined;
  return o;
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
// progu (0,36–0,47). Tu: (1) nad kolano — pas skóry 0,50…góra w kolorze getra (shader skóry, ten sam program co lajkry);
// (2) zrolowane — wałek zrolowanego getra tuż pod progiem (ciemniejszy pas) i krawędź nagolennika mini z przodu goleni nad nim;
// (3) taśma pod kolanem / przy kostce w kolorze getra (lekko ciemniejsza i błyszcząca — jak taśma na tkaninie).
type UniformyGetrow = { uWal: { value: THREE.Vector2 }; uWalK: { value: THREE.Color }; uNag: { value: THREE.Vector2 }; uNagK: { value: THREE.Color }; uTas: { value: THREE.Vector2 }; uTasK: { value: THREE.Color } };
function getryWMaterial(mat: THREE.Material): UniformyGetrow {
  const ud = mat.userData as { getryU?: UniformyGetrow };
  if (ud.getryU) return ud.getryU;
  const U: UniformyGetrow = { uWal: { value: new THREE.Vector2(9, 9) }, uWalK: { value: new THREE.Color() }, uNag: { value: new THREE.Vector2(9, 9) }, uNagK: { value: new THREE.Color() }, uTas: { value: new THREE.Vector2(9, 9) }, uTasK: { value: new THREE.Color() } };
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying float vYg; varying float vNz;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vYg = position.y; vNz = objectNormal.z;");
    // po kolorze z pilkarzModel (skóra nad progiem getra opuszczonego) — przed oświetleniem: kotwica emissivemap_fragment
    sh.fragmentShader = "varying float vYg; varying float vNz;\nuniform vec2 uWal; uniform vec3 uWalK; uniform vec2 uNag; uniform vec3 uNagK; uniform vec2 uTas; uniform vec3 uTasK;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", `if (vYg > uWal.x && vYg < uWal.y) diffuseColor.rgb = uWalK;
 if (vYg > uNag.x && vYg < uNag.y && vNz > 0.35) diffuseColor.rgb = uNagK;
 if (vYg > uTas.x && vYg < uTas.y) diffuseColor.rgb = uTasK;
#include <emissivemap_fragment>`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|getryKM`;
  mat.needsUpdate = true; ud.getryU = U; return U;
}
function getryKompletu(rig: Rig, ub: Ubior) {
  const n = ub.nogi!; const kolor = new THREE.Color(ub.getry.kolor);
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    const cz = sm.userData.czesc as string | undefined;
    if (cz === "Skora" && n.getry.wariant === "nadKolano") { const U = lajkryWSkorze(sm.material as THREE.Material); U.uGetK.value.copy(kolor); U.uGetOd.value = 0.49; U.uGetDo.value = n.getry.gora; }
    if (cz !== "Getry") return;
    const U = getryWMaterial(sm.material as THREE.Material);
    const prog = (rig as { styl?: { getry?: number } }).styl?.getry ?? 9; // próg getra opuszczonego w modelu (DNA) — ten sam co w pilkarzModel
    if (n.getry.wariant === "zrolowane" && prog < 1) {
      const g = prog; U.uWal.value.set(g - 0.022, g + 0.002); U.uWalK.value.copy(kolor).multiplyScalar(0.72); // wałek zrolowanej tkaniny
      U.uNag.value.set(g + 0.002, g + 0.05); U.uNagK.value.set(n.nagolenniki.kolor); // krawędź nagolennika mini nad wałkiem (z przodu)
    }
    if (n.tasma) { const y = n.tasma.miejsce === "kostka" ? 0.115 : 0.46; U.uTas.value.set(y, y + 0.018); U.uTasK.value.copy(kolor).multiplyScalar(0.84); }
  });
}
