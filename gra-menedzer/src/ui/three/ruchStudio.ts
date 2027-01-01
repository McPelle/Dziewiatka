// Klipy STUDIA RUCHU (scripts/studio-ruchu): realistyczniejsze akcje — strzały z nagrań mocap (CMU, wolna licencja) przeniesione
// na rig gry, zwody, przyjęcia, pojedynki, upadki i wstawanie, bramkarz, sędziowie, ławka, cieszynki — każdy klip w wariantach
// stylu (@dynamiczny, @oszczedny). Paczka klipów to plik BINARNY (glTF, obroty int16) poza kodem JS: public3d/ → na stronie 3d/
// (nazwa z haszem w zasoby/ruchStudioKlipy.ts — tam tylko metadane). Pobierana LENIWIE przy wejściu w scenę 3D z ruchem
// (Mecz3D, ceremonie), raz, z kopią w Cache API (gra bez internetu); akcje dokładane do rigu dopiero przy pierwszym użyciu.
// Podpięcie: jedna linia w animujModel (pilkarzModel.ts): `klip = klipStudia(r, poza, klip, lustro, v) ?? klip`.
// Wybór wariantu jest deterministyczny z DNA osoby (StylOsoby z profilWygladu) i licznika akcji tej postaci; sceny mogą wymusić
// typ przez g.userData (typStrzalu, przyjecie, parada) albo podać nazwę klipu studia wprost jako pozę (np. "sedziaKartka").
import * as THREE from "three";
import { oddajPlik } from "../mecz2/silnik/obraz/szybkieWczytanie";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Rig } from "./pilkarzModel";

let klipy: Map<string, THREE.AnimationClip> | null = null;
let petle = new Set<string>();
let kontakt: Record<string, number> = {};
let ladowanie: Promise<boolean> | null = null;

const PAMIEC = "dz-ruch-studio";
/** Plik paczki: Cache API (gra bez internetu), inaczej sieć; stare wersje (inny hasz) usuwane z pamięci. */
async function pobierzPaczke(plik: string): Promise<ArrayBuffer | null> {
  if (typeof document === "undefined" || typeof fetch === "undefined") return null;
  const url = new URL(plik, document.baseURI).href;
  try {
    if (typeof caches !== "undefined") {
      const c = await caches.open(PAMIEC), jest = await c.match(url);
      if (jest) return await jest.arrayBuffer();
      const r = await fetch(url); if (!r.ok) return null;
      const kopia = r.clone(); void c.put(url, kopia).then(async () => { for (const k of await c.keys()) if (k.url !== url) await c.delete(k); }).catch(() => undefined);
      return await r.arrayBuffer();
    }
  } catch { /* Cache API niedostępne (prywatne okno) — zwykłe pobranie */ }
  try { const r = await fetch(url); return r.ok ? await r.arrayBuffer() : null; } catch { return null; }
}

/** Wczytuje paczkę klipów studia (raz). `dane` — gotowa zawartość pliku (testy w node: scripts/studio-ruchu/test_klipy.ts). */
export function ladujRuchStudio(dane?: ArrayBuffer): Promise<boolean> {
  if (klipy) return Promise.resolve(true);
  if (ladowanie) return ladowanie;
  ladowanie = import("./zasoby/ruchStudioKlipy").then(async (m) => {
    const buf = dane ?? (m.RUCH_STUDIO_PLIK ? await pobierzPaczke(m.RUCH_STUDIO_PLIK) : null);
    return { m, buf };
  }).then(({ m, buf }) => new Promise<boolean>((ok) => {
    if (!buf) { ladowanie = null; ok(false); return; } // brak pliku / sieci — zostają dotychczasowe klipy (próba przy następnej scenie)
    try {
      new GLTFLoader().parse(buf, "", (g) => {
        const mapa = new Map<string, THREE.AnimationClip>();
        for (const c of g.animations) { c.tracks = c.tracks.filter((t) => !t.name.endsWith(".scale") && (!t.name.endsWith(".position") || /^(Root|pelvis)\./.test(t.name))); mapa.set(c.name, c); }
        oddajPlik(g); klipy = mapa; petle = new Set(m.RUCH_STUDIO_PETLE); kontakt = m.RUCH_STUDIO_KONTAKT; ok(true);
      }, () => ok(false));
    } catch { ok(false); }
  })).catch(() => false);
  return ladowanie;
}

export const ruchStudioGotowy = () => !!klipy;
/** Chwila kontaktu z piłką [s] w klipie studia (np. do zgrania lotu piłki); undefined — klip bez kontaktu. */
export const kontaktKlipu = (nazwa: string): number | undefined => kontakt[nazwa.split("@")[0]];
/** Nazwy wszystkich klipów studia (styl neutralny) — sceny mogą ich używać jako póz. */
export const klipyStudia = (): string[] => (klipy ? [...klipy.keys()].filter((n) => !n.includes("@")) : []);

interface Stan { poza: string; klip?: string; n: number; lezal?: string; wst?: string }
const stany = new WeakMap<Rig, Stan>();
const LEZACE = new Set(["upadekFaul", "strzalPrzewrotka", "lezyBol"]);
/** 2.1.27 (koordynator: cieszynka strzelca „prawie się nie rusza”): cieszynki na stojąco trwają 1,3–1,5 s, a scena trzyma pozę
 *  radości przez całą cieszynkę (do 5 s) — jako klip jednorazowy stały po końcu w ostatniej klatce (ręce opuszczone, postać jak
 *  zamrożona). Te klipy grają w pętli, dopóki scena trzyma pozę; ślizg, na kolana, gwiazda — jednorazowo (kończą się na murawie). */
const PETLE_RADOSCI = new Set(["radoscSalut", "radoscNiebo", "radoscHerb", "radoscUcho", "radoscKolyska", "radoscTaniec"]);
const wPetli = (nazwa: string) => petle.has(nazwa) || PETLE_RADOSCI.has(nazwa.split("@")[0]);
const h32 = (a: number, b: number) => { let h = Math.imul((a ^ 0x9e3779b9) >>> 0, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 2246822519); h = Math.imul(h ^ (h >>> 15), 3266489917); return (h ^ (h >>> 16)) >>> 0; };

/** Sufiks stylu z DNA: szeroki wymach i szybki rytm → „@dynamiczny”, oszczędny ruch → „@oszczedny”. */
function sufiks(r: Rig): string {
  const s = r.styl; if (!s) return "";
  const w = (s.wymach - 1) + (s.tempo - 1) * 1.5 + (s.podskok - 0.03) * 4;
  return w > 0.14 ? "@dynamiczny" : w < -0.14 ? "@oszczedny" : "";
}

/** Dokłada akcję klipu studia do rigu (raz) i zwraca jej nazwę; undefined — brak klipu albo paczka jeszcze się ładuje. */
export function akcja(r: Rig, baza: string): string | undefined {
  if (!klipy) return undefined;
  const nazwa = klipy.has(baza + sufiks(r)) ? baza + sufiks(r) : klipy.has(baza) ? baza : undefined;
  if (!nazwa) return undefined;
  if (!r.akcje[nazwa]) {
    const a = r.mixer.clipAction(klipy.get(nazwa)!);
    if (!wPetli(nazwa)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    r.akcje[nazwa] = a;
  }
  return nazwa;
}

/** Wybór klipu studia dla pozy sceny. Zwraca nazwę akcji (już dołożonej do rigu) albo undefined (zostaje klip dotychczasowy).
 *  Wybór jest stały, dopóki scena trzyma tę samą pozę (animujModel restartuje klip tylko przy zmianie nazwy). */
export function klipStudia(r: Rig, poza: string, klip: string | undefined, lustro: boolean, v: number): string | undefined {
  if (!klipy) { void ladujRuchStudio(); return undefined; }
  const st = stany.get(r) ?? { poza: "", n: 0 }; stany.set(r, st);
  const ud = r.g?.userData ?? {};
  // wstawanie po upadku / przewrotce: dopóki trwa, postać nie wraca do biegu
  if (st.wst) {
    const a = r.akcje[st.wst];
    if (a && a.isRunning() && a.time < a.getClip().duration - 0.05 && poza !== "lezy" && v < 2.5) return st.wst;
    st.wst = undefined; st.klip = undefined; st.poza = poza; // koniec wstawania: z powrotem lokomocja (albo nowa poza sceny)
    if (poza !== "lezy") return undefined;
  }
  if (poza === st.poza) { if (!st.klip) return undefined; if (r.jednorazowa?.replace(/@lustro$/, "") === st.klip || wPetli(st.klip)) return st.klip; }
  const poprzedni = st.poza, lezal = st.klip && LEZACE.has(st.klip.split("@")[0]) ? st.klip.split("@")[0] : undefined;
  st.poza = poza; st.n++;
  const seed = Math.floor((r.styl?.faza ?? 0) * 1e5) ^ ((r.styl?.cieszynka ?? 0) << 8);
  const los = (ile: number, sol = 0) => h32(seed + sol, st.n) % ile;
  const stalyLos = (ile: number, sol: number) => h32(seed, sol) % ile; // „technika” osoby — ta sama w każdym meczu
  const bramkarz = "bramkarzCzujny" in ud;
  let baza: string | undefined;
  if (lezal && poza !== "lezy" && v < 1.6) { // wstaje: z brzucha po faulu, z pleców po przewrotce/bólu
    const w = akcja(r, lezal === "upadekFaul" ? "wstawanieBrzuch" : "wstawaniePlecy");
    if (w) { const a = r.akcje[w]; a.reset(); st.wst = w; st.klip = w; return w; }
  }
  switch (poza) {
    case "strzal": {
      const typ = ud.typStrzalu as string | undefined;
      if (bramkarz) baza = "bramkarzWykop";
      else if (typ === "wolej") baza = "strzalWolej";
      else if (typ === "przewrotka") baza = "strzalPrzewrotka";
      else if (typ === "wewnetrzna" || (typ !== "podbicie" && los(10, 1) < 3)) baza = "strzalWewnetrzna";
      else baza = ["strzalPodbicie", "strzalPodbicieB", "strzalPodbicieC"][stalyLos(3, 11)];
      break;
    }
    case "podanie": baza = (ud.dlugiePodanie as boolean | undefined) ? "podanieDlugie" : los(10, 2) < 5 ? "podanieKrotkie" : undefined; break;
    case "wybicie": baza = bramkarz || !klip ? (los(4, 3) === 0 ? "bramkarzWyrzutDolny" : "bramkarzWyrzut") : undefined; break;
    case "przyjecieKlatka": baza = ud.przyjecie === "glowa" ? "przyjecieGlowa" : "przyjecieKlatki"; break;
    case "przyjecieUdo": baza = "przyjecieUda"; break;
    case "zwod": baza = [`zwodCialem${lustro ? "P" : "L"}`, `przekladanka${lustro ? "P" : "L"}`, `zmianaKierunku${lustro ? "P" : "L"}`][stalyLos(3, 21)]; break;
    case "zwrot": baza = `zmianaKierunku${los(2, 4) ? "L" : "P"}`; break;
    case "lezy": baza = ud.uraz ? "lezyBol" : "upadekFaul"; break;
    // #56: wślizg — po golu ślizg na kolanach (cieszynka), w obronie blok na strzał albo wślizg boczny (strona z nogi wiodącej:
    // lewonożny atakuje lewą — ślizg na prawym boku); klipy studia kończą się wstaniem przez kolano (bez „teleportu” do biegu)
    case "wslizg": baza = ud.slizgRadosc ? "radoscSlizgKolana" : ud.wslizgBlok ? "wslizgBlok" : `wslizgBok${r.styl?.lewonozny ? "P" : "L"}`; break;
    case "bramkarzNoga": baza = `bramkarzNoga${lustro ? "P" : "L"}`; break; // obrona nogą w stronę piłki
    case "rzut": if (ud.paradaWysoka && (ud.parada === "przerzut" || (ud.parada !== "bok" && los(3, 5) === 0))) baza = `paradaPrzerzut${klip?.endsWith("P") ? "P" : "L"}`; break;
    case "radosc": {
      if (poprzedni === "siedzi" || r.jednorazowa === "siedzi") { baza = "lawkaRadosc"; break; }
      const c = ["radoscUcho", "radoscNiebo", "radoscHerb", "radoscSalut", "radoscKolyska", "radoscTaniec", "radoscNaKolana", "radoscGwiazda"];
      const k = stalyLos(c.length + 6, 31); baza = k < c.length ? c[k] : undefined; // ~⅓ osób zostaje przy dotychczasowych cieszynkach
      break;
    }
    default: if (klipy.has(poza)) baza = poza; // poza = nazwa klipu studia (sędzia, asystent, ławka, trener, bramkarz…)
  }
  const nazwa = baza ? akcja(r, baza) : undefined;
  st.klip = nazwa ?? klip;
  return nazwa;
}
