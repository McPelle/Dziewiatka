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

/** Opcje modelu (stworzPostac / stworzModel) z opisu ubioru. */
export function opcjeModeluUbioru(ub: Ubior): { dlugiRekaw: boolean; termo?: string; lajkry?: string; skarpety: string; rekawiczki?: string } {
  return { dlugiRekaw: ub.koszulka.rekaw === "dlugi", termo: ub.termo?.kolor, lajkry: (ub.spodnieBramkarza ?? ub.lajkry)?.kolor, skarpety: ub.skarpety.kolor, rekawiczki: ub.rekawiczki?.kolor };
}

// ——— długie lajkry / spodnie bramkarza: kolor nóg poniżej spodenek w shaderze skóry (pozycja spoczynkowa, y w metrach) ———
// Siatka Skora: 0,493–1,843 m; spodenki od 0,774 m, getry do 0,506 m — ręce i głowa są wyżej niż 1,0 m, więc cięcie dotyczy tylko nóg.
const CIECIE: Record<DlugoscLajkr | "spodnie", number> = { krotkie: -1, udo: 0.66, kolano: 0.5, lydka: 0.3, spodnie: 0.3 };
type UniformyLajkr = { uLajk: { value: THREE.Color }; uCut: { value: number } };
function lajkryWSkorze(mat: THREE.Material): UniformyLajkr {
  const ud = mat.userData as { lajkryU?: UniformyLajkr };
  if (ud.lajkryU) return ud.lajkryU;
  const U: UniformyLajkr = { uLajk: { value: new THREE.Color() }, uCut: { value: -1 } };
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying float vYb;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vYb = position.y;");
    sh.fragmentShader = "varying float vYb;\nuniform vec3 uLajk;\nuniform float uCut;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n if (vYb < uCut) diffuseColor.rgb = uLajk;");
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|lajkryDl`; // jeden program dla wszystkich postaci z długimi lajkrami
  mat.needsUpdate = true; ud.lajkryU = U; return U;
}

/** Warstwy wymagające modelu (po stworzModel/stworzPostac): długie lajkry albo spodnie bramkarskie. Raz przy tworzeniu. */
export function warstwyPoUtworzeniu(rig: Rig | undefined, ub: Ubior) {
  if (!rig) return;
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
