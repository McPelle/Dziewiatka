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
import { ubiorSedziego } from "../engine/generatorUbioru/sedzia";
import * as THREE from "three";
import type { Rig } from "./three/pilkarzModel";
import { bieliznaWSkorze, ciecieLajkr } from "./three/bielizna3d";
import { GLSL_WYPUKLOSC, zageszczonyGetr, geometriaOpasek, type PasOpaski } from "./three/opaski3d";
import { zakresOchraniacza, pozycjeOpasek, nogiZawodnika, WYSOKOSC_GETRA } from "../engine/kompletMeczowy/getry";
import { oznaczTSL } from "./three/renderer/zgodnosc";
import { koszulkaPodWierzchem } from "./three/sprzet3d";
import { uriLogo } from "./logoSponsora";
import { teksturaNapisuMarki, PROMIEN_LYDKI_KOLANO, PROMIEN_LYDKI_KOSTKA, PROPORCJA_NAPISU_MARKI } from "./three/teksturaLogo";
import { POGODY_360, type Getry360, type Pogoda360, type Rekaw360 } from "./stroj360/typy";
import { kolorRekawaProjektu, type ProjektStroju } from "./three/wzorStroju";
import type { Zawodnik } from "../engine/types";
import { kolorBielizny, krojTermo, ubiorZawodnika, type Ubior, type WarunkiUbioru, type StrojUbioru, type Wierzch, type Organizator, type DlugoscLajkr } from "../engine/generatorUbioru";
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
export function strojUbioru(k: { baza: string; dodatek: string; wzor?: string; spodenki?: string; getry?: string }, producent?: string): StrojUbioru {
  return { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki ?? k.dodatek, getry: k.getry ?? k.baza, producent };
}

/** Opcje modelu (stworzPostac / stworzModel) z opisu ubioru. Buty z kompletu meczowego (kolor z DNA, korki wg murawy); w ligach ZPN
 *  bez nazwisk (kompletMeczowy/nadruki) klucz `nazwisko: undefined` nadpisuje nazwisko w opcjach postaci (rozwinięcie po nazwisku). */
export function opcjeModeluUbioru(ub: Ubior): { dlugiRekaw: boolean; termo?: string; termoGolf?: boolean; /** 2.1.11: marka termo i lajkr (producent strojów klubu) — małe logo w 3D */ termoMarka?: string; lajkry?: string; lajkryMarka?: string; skarpety: string; skarpetyStyl: import("../engine/kompletMeczowy/getry").StylSkarpet; skarpetyTasma: boolean; rekawiczki?: string; rekawiceBr?: { akcent?: string; dlon?: string; napis?: string }; rekawiceMarka?: string; buty?: string; butyAkcent?: string; korki?: import("./three/korki3d").RodzajKorkow; butyWzor?: import("./three/korki3d").WzorButa3d; nazwisko?: undefined } {
  const o: ReturnType<typeof opcjeModeluUbioru> = { dlugiRekaw: ub.koszulka.rekaw === "dlugi", termo: ub.termo?.kolor, termoGolf: ub.termo ? ub.termo.kroj === "golf" : undefined, lajkry: (ub.spodnieBramkarza ?? ub.lajkry)?.kolor, termoMarka: ub.termo?.marka, lajkryMarka: (ub.spodnieBramkarza ?? ub.lajkry)?.marka, skarpety: ub.skarpety.kolor, skarpetyStyl: ub.skarpety.styl, skarpetyTasma: ub.skarpety.tasma, rekawiczki: ub.rekawiczki?.kolor, rekawiceBr: ub.rekawiczki?.bramkarskie ? { akcent: ub.rekawiczki.akcent, dlon: ub.rekawiczki.dlon, napis: ub.rekawiczki.napis ?? undefined } : undefined, rekawiceMarka: ub.rekawiczki?.marka }; // łatka 1.4: getry cięte + skarpety antypoślizgowe
  if (ub.nogi) { o.buty = ub.nogi.buty.kolor; o.butyAkcent = ub.nogi.buty.akcent; o.korki = ub.nogi.buty.korki; o.butyWzor = ub.nogi.buty.wzor; } // korki3d: akcent cholewki i kołki wg murawy
  if (ub.nadruki && !ub.nadruki.nazwiska) o.nazwisko = undefined;
  return o;
}

/** Kit sędziego (parametrySedziego3d) → StrojUbioru z marką partnera kolegium. */
function strojSedziego(kit: KitSedziego3d): StrojUbioru {
  return { ...strojUbioru({ baza: kit.koszulka, dodatek: kit.dodatek ?? kit.koszulka, wzor: kit.wzor, spodenki: kit.spodenki, getry: kit.getry }), producent: kit.producent };
}
export type KitSedziego3d = { koszulka: string; dodatek?: string; wzor?: string; spodenki: string; getry: string; dlugiRekaw?: boolean; producent?: string };
/** 2.1.12: pełny ubiór sędziego (engine/generatorUbioru/sedzia.ubiorSedziego) — do `warstwyPoUtworzeniu` (getry z krojem, ochraniacz
 *  pod getrem, pas pod ochraniaczem, długie lajkry), dokładnie jak zawodnicy i sztab. */
export function ubiorSedziego3d(o: { id: string; dna?: number }, w: WarunkiUbioru, kit: KitSedziego3d, zespol?: { id: string; dna?: number }): Ubior | null {
  try { return ubiorSedziego(o, w, strojSedziego(kit), zespol); } catch { return null; }
}

/** Ubiór sędziego (główny, asystenci, techniczny) z TEGO SAMEGO generatora co zawodnicy (engine/generatorUbioru/sedzia): nawyk z DNA
 *  + pogoda meczu (długi rękaw albo termo w kolorze rękawa, lajkry w kolorze spodenek, rękawiczki w mrozie), marka partnera kolegium.
 *  `kit` — parametry stroju sędziego (parametrySedziego3d). Warstwy wymagające modelu: `warstwyPoUtworzeniu(rig, ubiorSedziego3d(...))`. */
export function opcjeSedziego3d(o: { id: string; dna?: number }, w: WarunkiUbioru, kit: KitSedziego3d, zespol?: { id: string; dna?: number }): OpcjeSedziego {
  const ub = ubiorSedziego3d(o, w, kit, zespol);
  if (!ub) return { dlugiRekaw: !!kit.dlugiRekaw, skarpetyStyl: "klasyczne", skarpetyTasma: false };
  const dlugi = ub.koszulka.rekaw === "dlugi", b = ub.nogi?.buty;
  // lajkry: kolor spodenek, u sędziego wyłącznie długie (do kostki) — model i warstwyPoUtworzeniu
  return { dlugiRekaw: dlugi, termo: ub.termo?.kolor, termoGolf: ub.termo ? ub.termo.kroj === "golf" : undefined, lajkry: ub.lajkry?.kolor, lajkryDlugie: !!ub.lajkry, termoMarka: ub.termo?.marka, lajkryMarka: ub.lajkry?.marka, skarpetyStyl: "klasyczne", skarpetyTasma: false,
    rekawiczki: ub.rekawiczki?.kolor, rekawiceMarka: ub.rekawiczki?.marka, buty: b?.kolor, butyAkcent: b?.akcent, butyWzor: b?.wzor };
}
/** 2.1.12: warstwy modelu sędziego po stworzPostac — ta sama ścieżka co zawodnicy (warstwyPoUtworzeniu): próg getra z kroju,
 *  ochraniacz pod getrem i pas pod nim, długie lajkry. Mecz 3D (główny, asystenci, techniczny) i rozgrzewka sędziów. */
export function warstwySedziego(rig: Rig | undefined, o: { id: string; dna?: number }, w: WarunkiUbioru, kit: KitSedziego3d, zespol?: { id: string; dna?: number }) {
  const ub = ubiorSedziego3d(o, w, kit, zespol); if (ub) warstwyPoUtworzeniu(rig, ub);
}
export interface OpcjeSedziego { dlugiRekaw: boolean; termo?: string; termoGolf?: boolean; lajkry?: string; lajkryDlugie?: boolean; termoMarka?: string; lajkryMarka?: string; skarpetyStyl: "klasyczne"; skarpetyTasma: false; rekawiczki?: string; rekawiceMarka?: string; buty?: string; butyAkcent?: string; butyWzor?: import("../engine/generatorKorkow").WzorButa3d }

/** Ubiór do podglądu: generator ubioru (nawyk zawodnika z DNA + temperatura wybranej pogody) i ręczne nadpisania z chipów.
 *  Twarde zasady (IFAB 4, UEFA 42): termo w kolorze rękawa i NIGDY pod długim rękawem, lajkry w kolorze spodenek, taśma i skarpeta
 *  w kolorze getra, ochraniacze pod getrem (2.1.11: także przy zrolowanym getrze — płytka cała pod wałkiem). */
export function ubiorPodgladu(k: { pogoda?: Pogoda360; zawodnik?: Zawodnik; osoba?: string; poziom?: number; rekaw?: Rekaw360; getry?: Getry360 }, p: ProjektStroju): Ubior {
  const br = !!p.bramkarz, temp = POGODY_360.find((x) => x.id === k.pogoda)?.temp ?? 18;
  const st: StrojUbioru = { koszulka: p.baza, dodatek: p.dodatek, wzor: p.wzor, spodenki: p.spodenki, getry: p.getry, rekaw: kolorRekawaProjektu(p), producent: p.sponsorzy?.producent }; // 1.6.3: marka odzieży = producent stroju
  const z = k.zawodnik;
  const ub = ubiorZawodnika({ id: z?.id ?? k.osoba ?? `manekin:${p.baza}${p.dodatek}`, wiek: z?.wiek, dna: z?.dna, kraj: z?.kraj, wzrost: z?.wzrost, imie: z?.imie, nazwisko: z?.nazwisko, numer: z?.numer }, { temp, opad: null, organizator: "PZPN", poziom: k.poziom, slonceNisko: k.pogoda === "upal" }, st, br ? "bramkarz" : "pole");
  const kb = kolorBielizny(st);
  if (k.rekaw === "krotki") { ub.koszulka.rekaw = "krotki"; ub.termo = null; }
  else if (k.rekaw === "dlugi") { ub.koszulka.rekaw = "dlugi"; ub.termo = null; }
  else if (k.rekaw === "termo") { ub.koszulka.rekaw = "krotki"; ub.termo = { kolor: kb.termo, kroj: krojTermo({ id: z?.id ?? k.osoba ?? `manekin:${p.baza}${p.dodatek}`, dna: z?.dna }, temp, br) }; }
  // P21: chip „Getry” — ten sam silnik co mecz (nogiZawodnika z wymuszonym wariantem: ochraniacz, opaska/taśma, wałek liczone od nowa)
  const wym = k.getry === "nadKolano" ? "nadKolano" : k.getry === "doKolana" ? "doKolana" : k.getry === "opuszczone" ? "zrolowane" : undefined;
  if (ub.nogi && wym) ub.nogi = nogiZawodnika({ id: z?.id ?? k.osoba ?? `manekin:${p.baza}${p.dodatek}`, dna: z?.dna, wiek: z?.wiek, wzrost: z?.wzrost }, { temp, organizator: "PZPN", poziom: k.poziom }, st.getry, br, st.getryDol, wym);
  if (ub.nogi) ub.getry.tasma = ub.nogi.tasma?.kolor ?? null;
  return ub;
}

// ——— długie lajkry / spodnie bramkarza: kolor nóg poniżej spodenek w shaderze skóry (pozycja spoczynkowa, y w metrach) ———
// Siatka Skora: 0,493–1,843 m; spodenki od 0,774 m, getry do 0,506 m — ręce i głowa są wyżej niż 1,0 m, więc cięcie dotyczy tylko nóg.
// shader bielizny na skórze (lajkry, getry nad kolano, termo przy szyi) — jedno źródło: three/bielizna3d.ts (łatka 1.6.2)
const lajkryWSkorze = bieliznaWSkorze;

/** Warstwy wymagające modelu (po stworzModel/stworzPostac): długie lajkry albo spodnie bramkarskie, getry (nad kolano / zrolowane
 *  z widocznym nagolennikiem, taśma). Raz przy tworzeniu. */
/** 2.1.12 (jeden organizm): próg getra w shaderze modelu zgodny z wariantem kompletu (zrolowane → krawędź `gora`, do kolana / nad
 *  kolano → pełny getr). Dotąd robiło to tylko okno 360° (scena360) — obraz postaci na ekranie Stroje, kreator, karta i zdjęcia
 *  zostawiały próg z DNA modelu, więc ten sam strój miał w różnych widokach inną wysokość getra. Teraz każda ścieżka 3D
 *  (stworzPostac → warstwyPoUtworzeniu): zawodnicy, bramkarze i sędziowie. Ten sam efekt co pilkarzModel.ustawProgGetrow. */
export function synchronizujProgGetrow(rig: Rig, g: { wariant: string; gora: number }) {
  const r = rig as Rig & { styl?: { getry?: number }; stroj?: { getry?: { userData?: { uProg?: { value: number } } } } };
  const prog = r.styl?.getry ?? 9;
  const nowy = g.wariant === "zrolowane" ? (prog >= 1 ? g.gora : prog) : (prog < 1 ? 9 : prog);
  if (nowy === prog) return;
  const u = r.stroj?.getry?.userData?.uProg; if (u) u.value = nowy;
  if (r.styl) r.styl.getry = nowy;
}
export function warstwyPoUtworzeniu(rig: Rig | undefined, ub: Ubior) {
  if (!rig) return;
  if (ub.nogi) { synchronizujProgGetrow(rig, ub.nogi.getry); getryKompletu(rig, ub); }
  if (ub.czapka?.rodzaj === "zimowa") czapkaZimowa3d(rig, ub.czapka.kolor); else czapkaBramkarza(rig, ub.czapka?.kolor ?? null); // 1.19 C: czapka zimowa z nawyku
  const dl = ub.spodnieBramkarza ? "spodnie" : ub.lajkry?.dlugosc;
  if (!dl || dl === "krotkie" || dl === "udo") return; // 1.6.6: krótkie i do połowy uda kończą się równo z nogawką (cięcie z stworzModel)
  const kolor = (ub.spodnieBramkarza ?? ub.lajkry)!.kolor;
  const ciecie = ciecieLajkr(dl, Math.round((rig.faza ?? 0) * 1e6)); // długość z DNA (faza ruchu = hasz osoby)
  const c = new THREE.Color(kolor);
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    if (sm.userData.czesc === "Skora") { const U = lajkryWSkorze(sm.material as THREE.Material); U.uLajk.value.copy(c); U.uCut.value = ciecie; }
    // 1.6.3: getr opuszczony/zrolowany — nad nim lajkry (długie do kostki), nie skóra łydki
    if (sm.userData.czesc === "Getry") (sm.material as THREE.Material).userData.uLajG?.value.set(c.r, c.g, c.b, ciecie);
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
export function nalozWierzch(rig: Rig | undefined, w: Wierzch | null, lekka = false, herb?: string) {
  if (!rig) return;
  if (!w) { zdejmijWierzch(rig); return; }
  usunZnakiWierzchu(rig);
  const mat = materialWierzchu(w, lekka);
  // 1.6.3: znacznik na bluzie/kurtce (chłód) — tułów w kolorze znacznika, rękawy w kolorze warstwy pod spodem
  const matRek = w.pod ? materialWierzchu({ ...w, rodzaj: w.pod.rodzaj, kolor: w.pod.kolor, pod: null }, lekka) : mat;
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; const cz = sm.userData?.czesc as string | undefined; if (!sm.isMesh || !cz || !CZESCI_WIERZCHU.has(cz)) return;
    const orig = (sm.userData.matOrig ??= sm.material) as THREE.Material;
    const zakryj = cz === "Koszulka" || (cz === "Przedramie" && w.rekaw === "dlugi") || (w.dlugi && (cz === "Spodenki" || cz === "Lajkry"));
    sm.material = zakryj ? (cz === "Przedramie" ? matRek : mat) : orig;
  });
  const gps = rig.korzen.getObjectByName("modulGps"); if (gps) gps.visible = false; // 1.19 C: moduł GPS pod kurtką niewidoczny
  koszulkaPodWierzchem(rig, true); // 2.1.11: kurtka / znacznik na spodenkach, nie wpuszczone w spodenki jak koszulka meczowa
  znakiWierzchu(rig, w, herb);
}
/** 2.11.1: miejsca znaków na wierzchu (pierś, siatka „Koszulka”, metry) — wspólne z odzieżą sztabu (pilkarzModel: logo −0,09, herb 0,09). */
export const ZNAKI_WIERZCHU = { logo: { x: -0.09, y: 1.44, rozmiar: 0.05 }, herb: { x: 0.09, y: 1.44, rozmiar: 0.065 } } as const;
/** Które znaki nosi wierzch (czyste — test sekcji 56): znak producenta ZAWSZE (kurtka, parka, bluza, bezrękawnik, znacznik), herb
 *  na odzieży klubowej (w.herb), na znaczniku — tylko logo (znacznik rozgrzewkowy bez herbu, jak w rzeczywistości). */
export function planZnakowWierzchu(w: Wierzch, herb?: string): { logo: string | null; herb: string | null } {
  return { logo: w.marka ?? null, herb: w.rodzaj !== "znacznik" && w.herb && herb ? herb : null };
}
function usunZnakiWierzchu(rig: Rig) {
  const zn: THREE.Object3D[] = []; rig.korzen.traverse((o) => { if (o.userData?.znakWierzchu) zn.push(o); });
  for (const o of zn) { o.removeFromParent(); const m = o as THREE.Mesh; m.geometry?.dispose(); const mt = m.material as THREE.MeshBasicMaterial; mt?.map?.dispose(); mt?.dispose(); }
}
/** 2.11.1: znak producenta i herb klubu na wierzchu rezerwowego (ta sama technika co odzież sztabu: płaska naszywka bez tła, kolor
 *  kontrastowy do tkaniny). Pozycja liczona w układzie kości z macierzy wiązania (boneInverses) — działa też na siedzącym modelu. */
function znakiWierzchu(rig: Rig, w: Wierzch, herb?: string) {
  if (typeof document === "undefined" || typeof Image === "undefined") return;
  const plan = planZnakowWierzchu(w, herb); if (!plan.logo && !plan.herb) return;
  let kosz: THREE.SkinnedMesh | undefined; rig.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!kosz && m.isSkinnedMesh && m.userData?.czesc === "Koszulka") kosz = m; });
  if (!kosz) return;
  const sk = kosz.skeleton, bi = sk.bones.findIndex((b) => b.name === "spine_03") >= 0 ? sk.bones.findIndex((b) => b.name === "spine_03") : sk.bones.findIndex((b) => b.name === "spine_02");
  if (bi < 0) return;
  const kosc = sk.bones[bi], pos = ((kosz.geometry.userData?.zrodloP21 as THREE.BufferGeometry | undefined) ?? kosz.geometry).getAttribute("position");
  const zPiersi = (x: number, y: number, r: number) => { let z = -1; for (let i = 0; i < pos.count; i++) { if (Math.abs(pos.getX(i) - x) <= r / 2 + 0.01 && Math.abs(pos.getY(i) - y) <= r / 2 + 0.01) z = Math.max(z, pos.getZ(i)); } return z > 0.05 && z < 0.3 ? z + 0.004 : 0.15; };
  const jasna = (() => { const h = w.kolor.replace("#", ""); const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16); return (0.299 * (v >> 16 & 255) + 0.587 * (v >> 8 & 255) + 0.114 * (v & 255)) / 255 > 0.55; })();
  const znak = (uri: string, m: { x: number; y: number; rozmiar: number }) => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const im = new Image(); im.onload = () => { const k = Math.min(120 / (im.width || 120), 120 / (im.height || 120)), a = (im.width || 120) * k, b = (im.height || 120) * k; c.getContext("2d")!.drawImage(im, 64 - a / 2, 64 - b / 2, a, b); t.needsUpdate = true; }; im.src = uri;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(m.rozmiar, m.rozmiar), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    const M = new THREE.Matrix4().makeTranslation(m.x, m.y, zPiersi(m.x, m.y, m.rozmiar)).premultiply(kosz!.bindMatrix).premultiply(sk.boneInverses[bi]);
    M.decompose(pl.position, pl.quaternion, pl.scale); pl.userData.znakWierzchu = true; pl.name = "znakWierzchu"; pl.frustumCulled = false; kosc.add(pl);
  };
  if (plan.logo) znak(uriLogo(plan.logo, { uklad: "znak", mono: jasna ? "#111111" : "#ffffff", sprzet: true }), ZNAKI_WIERZCHU.logo);
  if (plan.herb) znak(plan.herb, ZNAKI_WIERZCHU.herb);
}
/** Zdejmuje wierzch (wejście na boisko: rezerwowy zdejmuje kurtkę albo znacznik). */
export function zdejmijWierzch(rig: Rig | undefined) {
  if (rig) usunZnakiWierzchu(rig);
  rig?.korzen.traverse((o) => { const sm = o as THREE.Mesh; if (sm.isMesh && sm.userData.matOrig) { sm.material = sm.userData.matOrig as THREE.Material; delete sm.userData.matOrig; } });
  const gps = rig?.korzen.getObjectByName("modulGps"); if (gps) gps.visible = true;
  if (rig) koszulkaPodWierzchem(rig, false);
}

// ——— getry kompletu meczowego (kompletMeczowy/getry.ts): nad kolano, zrolowane z nagolennikiem, taśma ———
// Siatka „Getry” kończy się na ~0,506 m (pod kolanem); pilkarzModel u zawodników z DNA „getry opuszczone” pokazuje skórę powyżej
// progu (0,36–0,47). Tu (IFAB 4: nagolenniki obowiązkowe i ZAKRYTE getrem; taśma w kolorze getra):
// (1) nad kolano — pas skóry 0,50…góra w kolorze getra (shader skóry, ten sam program co lajkry);
// (2) zarys nagolennika POD getrem: wybrzuszenie z przodu goleni (bump z pochodnych ekranowych — zero tekstur, kilka instrukcji;
//     na słabej jakości — materiał Lambert — tylko jaśniejsza, napięta dzianina i cień krawędzi, bez liczenia normalnych);
// (3) zrolowane — wałek zrolowanego getra w kolorze getra; 2.1.11: płytka CAŁA pod wałkiem (krawedz = null — gałąź „ochraniacz nad
//     wałkiem” poniżej zostaje tylko dla zgodności shaderów, silnik już jej nie włącza). Dawniej: nad wałkiem wystawał ochraniacz normalnej
//     wielkości (łatka 1.4, kompletMeczowy/ochraniacze.ts): płytka z przodu goleni w swoim kolorze, z zaokrąglonymi narożnikami,
//     ciemnym obrysem i nadrukiem (paski, pas, numer, flaga, wzór), pasek/rzep dookoła łydki albo rękaw kompresyjny;
// (4) taśma pod kolanem / przy kostce w kolorze getra (lekko ciemniejsza i błyszcząca — jak taśma na tkaninie).
/** 1.6.3: opaska podtrzymująca ochraniacz (P.z = 1) albo owinięta taśma (P.z = 2): P.xy — dolna/górna krawędź (m), P.w — kąt końca taśmy.
 *  P20 (życzenie gracza: „opaski bardzo wyraźne, równe, z marką, z tyłu rzep”): kolor = część getra pod spodem (Przepis 4 —
 *  generator: kompletMeczowy/getry.ts kolorOpaskiGetra), krawędzie proste i ostre (bez falowania), szerokość i odstępy stałe:
 *  • opaska — tkana gumka z lamówką na obu brzegach, nadruk producenta (znak + nazwa, ok. 60% wysokości opaski, powtarzany równo
 *    wokół łydki — tylko logo producenta, rozsądny rozmiar), z TYŁU zapięcie na rzep: zachodząca patka z zaokrąglonym końcem,
 *    przeszyciem „w ramkę”, cieniem pod końcem i odsłoniętym pasem rzepu (matowa, włochata faktura) — widać przy obrocie;
 *  • taśma — równe poziome zwoje (ta sama wysokość, zakładka co zwój), krawędź każdego zwoju prosta, koniec taśmy prostym cięciem.
 *  Nadruk z jednej tekstury alfa na markę (teksturaNapisuMarki — płótno raz na markę), kolor nadruku liczy shader (biel na ciemnym,
 *  grafit na jasnym). Antyaliasing krawędzi z fwidth — wyraźnie z bliska, bez migotania z daleka. */
const OPASKA_GLSL_V = `
// P20b: pod opaską/taśmą (osobna siatka-pierścień, opaski3d.ts) dzianina getra jest ściśnięta — getr cofnięty o 1,2 mm, żeby nie
// przebijał pierścienia; bez wypychania getra (grubość daje geometria pierścienia, nie getr)
float opScisk(vec4 P, float y) { if (P.z < 0.5) return 0.0;
  return -0.0012 * smoothstep(P.x - 0.002, P.x + 0.001, y) * (1.0 - smoothstep(P.y - 0.001, P.y + 0.002, y)); }
`;
const OPASKA_GLSL = `
float opWrap(float a) { return mod(a + 3.14159265, 6.2831853) - 3.14159265; }
float opAA(float y) { return max(fwidth(y), 0.00025); }
float opMaska(vec4 P, float y, float a) { if (P.z < 0.5) return 0.0; float e = opAA(y);
  return smoothstep(P.x - e * 0.5, P.x + e * 0.5, y) * (1.0 - smoothstep(P.y - e * 0.5, P.y + e * 0.5, y)); }
float opHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// nadruk producenta: logo powtarzane równo na łuku poza patką rzepu (nieparzysta liczba — jedno zawsze na środku przodu)
float opLogo(float a, float v, float r, float hB, float tabC, float tabL) {
  float lh = hB * 0.74, lw = lh * ${PROPORCJA_NAPISU_MARKI.toFixed(1)};
  float L = 6.2831853 * r - tabL - 0.02; // łuk bez patki i odsłoniętego rzepu
  float n = max(1.0, 2.0 * floor((L / (lw * 1.25) - 1.0) * 0.5) + 1.0), sp = L / n;
  float s = mod(a - tabC, 6.2831853) * r - (0.5 * tabL + 0.02);
  if (s < 0.0 || s > L) return 0.0;
  float k = floor(s / sp), du = (s - (k + 0.5) * sp) / lw + 0.5, dv = (v - 0.5) * hB / lh + 0.5;
  if (du <= 0.0 || du >= 1.0 || dv <= 0.0 || dv >= 1.0) return 0.0;
  return texture2D(uOpLogo, vec2(du, dv)).a;
}
vec3 opKolor(vec4 P, vec3 K, float zw, float y, float a, vec3 base, float logo, float r) {
  if (P.z < 0.5) return base;
  float e = opAA(y);
  float cien = (1.0 - smoothstep(0.0, 0.006, P.x - y)) * step(y, P.x) + 0.6 * (1.0 - smoothstep(0.0, 0.004, y - P.y)) * step(P.y, y);
  float m = opMaska(P, y, a);
  vec3 b = base * (1.0 - 0.45 * cien * cien * (1.0 - m)); // P20b: cień pod odstającą opaską (pod spodem szerszy, nad — wąski)
  if (m <= 0.0) return b;
  float hB = P.y - P.x, v = clamp((y - P.x) / hB, 0.0, 1.0);
  float lum = dot(K, vec3(0.299, 0.587, 0.114));
  float drob = 1.0 - smoothstep(0.0003, 0.0012, e); // drobne detale tylko z bliska (bez mory z daleka)
  vec3 c;
  if (P.z < 1.5) { // ——— opaska: gumka + lamówka + nadruk + rzep ———
    c = K * (lum > 0.6 ? 0.9 : 1.0);
    c *= 0.93 + 0.1 * smoothstep(0.5, 0.0, abs(v - 0.5)); // wypukły grzbiet gumki łapie światło
    c *= 1.0 - drob * 0.05 * (0.5 + 0.5 * sin((y - P.x) * 4200.0)); // gęsty splot gumki
    float lam = 1.0 - smoothstep(0.0016 - e, 0.0016 + e, min(y - P.x, P.y - y)); // lamówka 1,6 mm na obu brzegach
    c = mix(c, K * (lum > 0.6 ? 0.7 : 0.78) + (lum < 0.15 ? vec3(0.025) : vec3(0.0)), lam);
    float tabC = 3.14159265 + P.w * 0.08, tabL = 0.04, d = opWrap(a - tabC) * r; // patka rzepu 4 cm na środku tyłu
    vec3 druk = lum > 0.55 ? vec3(0.07) : vec3(0.96);
    if (logo > 0.5) { float l = opLogo(a, v, r, hB, tabC, tabL); c = mix(c, druk, l * (1.0 - lam)); }
    // odsłonięty pas rzepu (2 cm za końcem patki): włochata, matowa faktura w kolorze opaski, wyraźnie ciemniejsza, z obwódką
    float rz = step(0.5 * tabL, d) * (1.0 - step(0.5 * tabL + 0.02, d)) * step(0.14, v) * (1.0 - step(0.86, v));
    float fuzz = opHash(floor(vec2(a * r, y) * 1600.0));
    float rzB = rz * (1.0 - smoothstep(0.0007, 0.0007 + e, min(min(d - 0.5 * tabL, 0.5 * tabL + 0.02 - d), min(v - 0.14, 0.86 - v) * hB)));
    c = mix(c, K * (lum > 0.6 ? 0.58 : 0.62) * (0.8 + 0.35 * fuzz) + (lum < 0.15 ? vec3(0.035) : vec3(0.0)), rz);
    c *= 1.0 - 0.3 * rzB;
    // patka: zaokrąglony koniec (SDF prostokąta z promieniem), przeszycie w ramkę, cień pod końcem patki
    vec2 q = vec2(d, (v - 0.5) * hB), hb = vec2(0.5 * tabL, 0.5 * hB - 0.0008);
    vec2 qq = abs(q) - hb + 0.004; float sdf = length(max(qq, 0.0)) + min(max(qq.x, qq.y), 0.0) - 0.004;
    float pk = 1.0 - smoothstep(-e, e, sdf);
    float cienPatki = (1.0 - smoothstep(0.0, 0.0028, sdf)) * step(0.0, sdf) * step(0.0, d);
    c *= 1.0 - 0.6 * cienPatki;
    vec3 pc = K * (lum > 0.6 ? 0.86 : 0.95) * (0.95 + 0.07 * smoothstep(0.5, 0.0, abs(v - 0.5)));
    float sz = abs(sdf + 0.0026); float nic = (1.0 - smoothstep(0.00025, 0.00025 + e, sz)) * step(0.5, fract((abs(q.x) + abs(q.y)) * 520.0));
    pc = mix(pc, lum > 0.55 ? K * 0.45 : min(K * 1.8 + 0.25, vec3(1.0)), nic); // przeszycie w ramkę
    pc *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.0012, abs(sdf))); // brzeg patki
    c = mix(c, pc, pk);
  } else { // ——— taśma: równe poziome zwoje, prosta krawędź każdego zwoju, koniec prostym cięciem ———
    float hz = hB / zw, s = (y - P.x) / hz, f = fract(s), dz = f * hz; // dz — odległość (m) od dolnej krawędzi zwoju
    c = K * (lum > 0.6 ? 0.88 : 1.0) * (0.95 + 0.06 * smoothstep(0.0, 1.0, f));
    float kr = (1.0 - smoothstep(0.0005, 0.0005 + e, dz)) * step(0.5, s); // krawędź zakładki (zwój leży na poprzednim)
    float pod = (1.0 - smoothstep(0.0005, 0.0005 + e, hz - dz)) * step(s, zw - 0.5); // cień pod kolejnym zwojem
    c *= 1.0 - 0.24 * max(kr, pod * 0.5);
    c *= 1.0 + 0.06 * (smoothstep(0.0005, 0.0014, dz) * (1.0 - smoothstep(0.0014, 0.003, dz))) * step(0.5, s); // światło na grzbiecie zakładki
    float dE = opWrap(a - P.w) * r;
    float koniec = step(zw - 1.0, s) * (1.0 - smoothstep(0.00035, 0.00035 + e, abs(dE)));
    c *= 1.0 - 0.45 * koniec - 0.15 * step(zw - 1.0, s) * step(0.0, dE) * (1.0 - smoothstep(0.0, 0.0025, dE)); // cięcie i cień końca
  }
  return mix(b, c, m);
}
// połysk (światło, nie albedo): ciemne getry — kolor bazowy zostaje, czytelność z refleksów gumki/krawędzi zwojów taśmy
float opBlask(vec4 P, vec3 K, float zw, float y, float a) {
  float m = opMaska(P, y, a); if (m <= 0.0) return 0.0;
  float ciem = 1.0 - smoothstep(0.12, 0.55, dot(K, vec3(0.299, 0.587, 0.114)));
  float brzeg = 1.0 - smoothstep(0.0, 0.0018, min(y - P.x, P.y - y));
  if (P.z < 1.5) return m * ciem * 0.05 * brzeg; // P20: bez stałego rozjaśnienia — opaska w kolorze getra (Przepis 4), nie szara
  float hz = (P.y - P.x) / zw, dz = fract((y - P.x) / hz) * hz;
  return m * ciem * (0.04 * (1.0 - smoothstep(0.0006, 0.002, dz)) + 0.05 * brzeg + 0.012);
}
`;
type UniformyGetrow = { /** 1.6.3: grubość nagolennika pod getrem (m) */ uNagG: { value: number }; uWal: { value: THREE.Vector2 }; uWalK: { value: THREE.Color }; uNag: { value: THREE.Vector4 }; uNagK: { value: THREE.Color }; uOpN: { value: THREE.Vector4 }; uOpK: { value: THREE.Vector4 }; uOpNK: { value: THREE.Color }; uOpKK: { value: THREE.Color }; uOpZ: { value: THREE.Vector2 };
  /** P20: nadruk marki na opaskach (tekstura alfa, teksturaNapisuMarki) i x: logo na opasce pod kolanem, y: nad kostką, z/w: promień łydki (m) w miejscu opaski */ uOpLogo: { value: THREE.Texture }; uOpM: { value: THREE.Vector4 };
  /** x: wysokość paska/rzepu (9 — brak), y: rękaw kompresyjny (0/1), z: nadruk (0 gładki, 1 paski, 2 pas, 3 numer, 4 flaga, 5 wzór) */ uNagP: { value: THREE.Vector4 }; uNagA: { value: THREE.Color }; uPasK: { value: THREE.Color } };
const KOD_NADRUKU = { gladki: 0, pasy: 1, pasSrodkowy: 2, numer: 3, flaga: 4, wzor: 5 } as const;
/** Wysokości nagolennika (m, model w pozie spoczynkowej; kostka ≈ 0,1, kolano ≈ 0,5) wg rodzaju i wariantu getra — z silnika
 *  (kompletMeczowy/getry.zakresOchraniacza: z tej samej płytki silnik liczy wysokości opasek). */
export function zakresNagolennika(n: NonNullable<Ubior["nogi"]>, prog: number): { od: number; do: number; krawedz: [number, number] | null } { return zakresOchraniacza(n, prog); }
function getryWMaterial(mat: THREE.Material): UniformyGetrow {
  const ud = mat.userData as { getryU?: UniformyGetrow };
  if (ud.getryU) return ud.getryU;
  const U: UniformyGetrow = { uNagG: { value: 0.006 }, uWal: { value: new THREE.Vector2(9, 9) }, uWalK: { value: new THREE.Color() }, uNag: { value: new THREE.Vector4(9, 9, 9, 9) }, uNagK: { value: new THREE.Color() }, uOpN: { value: new THREE.Vector4(9, 9, 0, 0) }, uOpK: { value: new THREE.Vector4(9, 9, 0, 0) }, uOpNK: { value: new THREE.Color() }, uOpKK: { value: new THREE.Color() }, uOpZ: { value: new THREE.Vector2(1, 1) }, uOpLogo: { value: teksturaNapisuMarki(null) }, uOpM: { value: new THREE.Vector4(0, 0, PROMIEN_LYDKI_KOLANO, PROMIEN_LYDKI_KOSTKA) }, uNagP: { value: new THREE.Vector4(9, 0, 0, 0) }, uNagA: { value: new THREE.Color() }, uPasK: { value: new THREE.Color() } };
  const lekka = (mat as THREE.Material).type === "MeshLambertMaterial";
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    // 1.6.3: nagolennik naprawdę wypycha getr (wypukłość przodu goleni, wyraźne górna i dolna krawędź) — nie tylko cieniowanie
    // P20b: płytka ochraniacza wypycha getr (gładka siatka PN, opaski3d.zageszczonyGetr) z ANALITYCZNĄ normalną (pochodne funkcji
    // wypukłości, nie ekranu) — wyraźna wypukłość przodu goleni, naturalny cień pod dolną krawędzią płytki, zero ząbków
    sh.vertexShader = "varying float vYg; varying float vNz; varying float vNx; varying vec3 vNagUp; varying vec3 vNagT; uniform vec4 uNag; uniform float uNagG; uniform vec4 uOpN; uniform vec4 uOpK; uniform vec4 uOpM;\n" + OPASKA_GLSL_V + GLSL_WYPUKLOSC + "\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vec3 nG0 = objectNormal;")
      .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n { vec3 up = vec3(0.0, 1.0, 0.0), tg = normalize(vec3(nG0.z, 0.0, -nG0.x) + vec3(1e-5, 0.0, 0.0));\n#ifdef USE_SKINNING\n up = (skinMatrix * vec4(up, 0.0)).xyz; tg = (skinMatrix * vec4(tg, 0.0)).xyz;\n#endif\n vNagUp = normalize(normalMatrix * up); vNagT = normalize(normalMatrix * tg); }")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vYg = position.y; vNz = nG0.z; vNx = nG0.x;\n transformed += nG0 * (nagWypukl(position.y, nG0.z) + opScisk(uOpN, position.y) + opScisk(uOpK, position.y));");
    // wysokość „pod dzianiną” (m): nagolennik z przodu goleni + wałek zrolowanego getra + grzbiet taśmy
    const wys = `float hNag = smoothstep(uNag.x, uNag.x + 0.014, vYg) * (1.0 - smoothstep(uNag.y - 0.012, uNag.y, vYg)) * smoothstep(0.2, 0.62, vNz);
 float hWal = smoothstep(uWal.x, uWal.x + 0.005, vYg) * (1.0 - smoothstep(uWal.y - 0.006, uWal.y, vYg));
 float opA = atan(vNx, vNz);
 float mOpN = opMaska(uOpN, vYg, opA), mOpK = opMaska(uOpK, vYg, opA);
 float hG = hWal * 0.0035; // P20b: płytka ochraniacza i opaski bez bump z pochodnych ekranowych (ząbki, czarna kreska pod płytką) — kształt z siatki i normalnej analitycznej`;
    sh.fragmentShader = "varying float vYg; varying float vNz; varying float vNx; varying vec3 vNagUp; varying vec3 vNagT; uniform float uNagG;\nuniform vec2 uWal; uniform vec3 uWalK; uniform vec4 uNag; uniform vec3 uNagK; uniform vec4 uOpN; uniform vec4 uOpK; uniform vec3 uOpNK; uniform vec3 uOpKK; uniform vec2 uOpZ; uniform sampler2D uOpLogo; uniform vec4 uOpM;\n" + OPASKA_GLSL + GLSL_WYPUKLOSC + "\n uniform vec4 uNagP; uniform vec3 uNagA; uniform vec3 uPasK;\n" + sh.fragmentShader
      .replace("#include <normal_fragment_begin>", `${wys}\n#include <normal_fragment_begin>`)
      .replace("#include <emissivemap_fragment>", `diffuseColor.rgb *= 1.0 + 0.04 * hNag; // napięta dzianina na płytce (cień krawędzi daje normalna — naturalny, bez kreski)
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
   // pasek ochraniacza dookoła łydki (P20: opaska z rzepem i nadrukiem jak opaski na getrach; wsuwany — gładka taśma mocująca)
   if (uNagP.x < 1.0) diffuseColor.rgb = opKolor(vec4(uNagP.x - 0.009, uNagP.x + 0.009, uNagP.w > 0.5 ? 1.0 : 2.0, 0.0), uPasK, 1.0, vYg, opA, diffuseColor.rgb, uNagP.w, uOpM.z);
 }
 diffuseColor.rgb = opKolor(uOpN, uOpNK, uOpZ.x, vYg, opA, opKolor(uOpK, uOpKK, uOpZ.y, vYg, opA, diffuseColor.rgb, uOpM.y, uOpM.w), uOpM.x, uOpM.z); // 1.6.3: opaski / taśma na getrze
#include <emissivemap_fragment>
 totalEmissiveRadiance += vec3(opBlask(uOpN, uOpNK, uOpZ.x, vYg, opA) + opBlask(uOpK, uOpKK, uOpZ.y, vYg, opA));`);
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
 { float oA = atan(vNx, vNz); float g = (uOpN.z > 0.5 && uOpN.z < 1.5 ? opMaska(uOpN, vYg, oA) : 0.0) + (uOpK.z > 0.5 && uOpK.z < 1.5 ? opMaska(uOpK, vYg, oA) : 0.0);
   float t = (uOpN.z > 1.5 ? opMaska(uOpN, vYg, oA) : 0.0) + (uOpK.z > 1.5 ? opMaska(uOpK, vYg, oA) : 0.0);
   roughnessFactor = mix(roughnessFactor, 0.62, g); roughnessFactor = mix(roughnessFactor, 0.5, t); } // P20: tkana gumka półmatowa, taśma (winyl) z lekkim połyskiem`);
    // P20b: płytka ochraniacza — normalna z analitycznego nachylenia wypukłości, per piksel (gładki cień pod dolną krawędzią płytki)
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
 { vec2 nS = nagNachylenie(vYg, vNz, vNx); normal = normalize(normal - faceDirection * (nS.x * normalize(vNagUp) + nS.y * normalize(vNagT))); }`);
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ // zarys nagolennika i wałka: bump z pochodnych ekranowych (jak bumpMap three.js, bez tekstury); hG w metrach → nachylenie
 vec2 dH = vec2(dFdx(hG), dFdy(hG)) * 1.6;
 vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition);
 vec3 R1 = cross(sY, normal), R2 = cross(normal, sX);
 float fDet = dot(sX, R1) * faceDirection;
 normal = normalize(abs(fDet) * normal - sign(fDet) * (dH.x * R1 + dH.y * R2));
}`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|getryKM9${lekka ? "L" : ""}`;
  mat.needsUpdate = true; ud.getryU = U; return U;
}
function getryKompletu(rig: Rig, ub: Ubior) {
  const n = ub.nogi!; const kolor = new THREE.Color(ub.getry.kolor);
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    const cz = sm.userData.czesc as string | undefined;
    if (cz === "Skora") { const U = lajkryWSkorze(sm.material as THREE.Material); if (n.getry.wariant !== "zrolowane" && n.getry.gora > WYSOKOSC_GETRA.siatka + 0.001) { U.uGetK.value.copy(kolor); U.uGetOd.value = 0.49; U.uGetDo.value = n.getry.gora; } /* 2.1.11: do kolana (tuż pod rzepką) i nad kolano — nad siatką getra */ else { U.uGetOd.value = 9; U.uGetDo.value = 9; } }
    if (cz !== "Getry") return;
    const U = getryWMaterial(sm.material as THREE.Material);
    const prog = (rig as { styl?: { getry?: number } }).styl?.getry ?? 9; // próg getra opuszczonego w modelu (DNA) — ten sam co w pilkarzModel
    const zr = n.getry.wariant === "zrolowane" && prog < 1;
    const z = zakresNagolennika(n, prog);
    U.uNag.value.set(z.od, z.do, z.krawedz?.[0] ?? 9, z.krawedz?.[1] ?? 9); U.uNagK.value.set(n.nagolenniki.kolor);
    // wypukłość (płytka wygięta wokół goleni + pianka): bramkarz 6 mm, mini (≤ 12 cm) 7 mm, pozostali 9 mm — zawsze pod getrem (Przepis 4)
    U.uNagG.value = ub.rola === "bramkarz" ? 0.006 : n.nagolenniki.wysokoscCm <= 12 ? 0.007 : 0.009; // P20b: wyraźnie wypukła płytka
    // ochraniacz widoczny nad wałkiem: nadruk, akcent, rękaw/pasek (wsuwany — przezroczysta taśma mocująca u części zawodników)
    const och = n.nagolenniki, top = z.krawedz?.[1] ?? 9, wsuw = och.model === "wsuwany";
    const pasekY = !z.krawedz ? 9 : och.model === "zRekawem" ? 9 : wsuw ? ((och.wysokoscCm * 10) % 10 < 5 ? top - 0.018 : 9) : top - 0.022;
    U.uNagP.value.set(pasekY > (z.krawedz?.[0] ?? 9) + 0.006 ? pasekY : 9, och.model === "zRekawem" && z.krawedz ? 1 : 0, KOD_NADRUKU[och.nadruk ?? "gladki"], (och.model === "zOpaska" || och.model === "zRzepem") && n.markaOpasek ? 1 : 0);
    U.uNagA.value.set(och.akcent ?? "#ffffff"); U.uPasK.value.set(och.pasek ?? "#d9dde2");
    if (zr) { U.uWal.value.set(prog - 0.014, prog + 0.002); U.uWalK.value.copy(kolor).multiplyScalar(0.74); } else U.uWal.value.set(9, 9);
    // taśma: na zrolowanym getrze tuż pod wałkiem (trzyma nagolennik mini), inaczej pod kolanem albo przy kostce
    // 1.6.3: opaska (sock tie) / taśma — nad kostką zawsze, pod kolanem z nawyku; przy zrolowanym getrze tuż pod wałkiem
    const op = n.opaski, ust = (V: THREE.Vector4, K: THREE.Color, o: typeof op.kolano, y: number) => { if (!o) { V.set(9, 9, 0, 0); return 1; } V.set(y, y + o.szerCm / 100, o.rodzaj === "opaska" ? 1 : 2, o.koniec); K.set(o.kolor); return o.zwoje; };
    // P20: nadruk marki (opaska — tak, taśma — gładka); tekstura z pamięci podręcznej na markę
    U.uOpLogo.value = teksturaNapisuMarki(n.markaOpasek ?? op?.kolano?.marka ?? op?.kostka.marka ?? null);
    // marka TYLKO na opasce; taśma (także ta trzymająca ochraniacz) zawsze gładka — w kolorze części getra (Przepis 4)
    U.uOpM.value.x = op?.kolano?.rodzaj === "opaska" && op.kolano.marka ? 1 : 0; U.uOpM.value.y = op?.kostka?.rodzaj === "opaska" && op.kostka.marka ? 1 : 0;
    // P20b: wysokości pasów z płytki ochraniacza (silnik: pozycjeOpasek) — z bieżącym progiem zrolowanego getra postaci
    const poz = pozycjeOpasek(n, prog);
    U.uOpZ.value.set(ust(U.uOpN.value, U.uOpNK.value, op?.kolano ?? null, poz.kolano ?? 9), ust(U.uOpK.value, U.uOpKK.value, op?.kostka ?? null, poz.kostka));
    zalozOpaski(sm as THREE.SkinnedMesh, U, n, poz, z, (sm.material as THREE.Material).type === "MeshLambertMaterial");

  });
}

// ——— P20b: opaska/taśma jako odstająca siatka-pierścień (opaski3d.ts) — materiał rysuje ten sam OPASKA_GLSL z tych samych uniformów ———
const matOpasek = new WeakMap<UniformyGetrow, Map<string, THREE.Material>>();
/** Materiał pierścienia opasek postaci (uniformy wspólne z getrem — kolor, marka, rzep, zwoje). Jeden na postać i jakość. */
function materialOpasek(U: UniformyGetrow, lekka: boolean): THREE.Material {
  let m0 = matOpasek.get(U); if (!m0) { m0 = new Map(); matOpasek.set(U, m0); }
  const k = lekka ? "L" : "S"; const z = m0.get(k); if (z) return z;
  const m = lekka ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0 });
  m.name = "OpaskiP20b";
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "attribute vec4 aOp; varying vec4 vOp;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vOp = aOp;");
    sh.fragmentShader = "varying vec4 vOp;\nuniform vec4 uOpN; uniform vec4 uOpK; uniform vec3 uOpNK; uniform vec3 uOpKK; uniform vec2 uOpZ; uniform sampler2D uOpLogo; uniform vec4 uOpM;\n" + OPASKA_GLSL + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
 bool opKol = vOp.z < 1.0; vec4 opP = opKol ? uOpN : uOpK; vec3 opC = opKol ? uOpNK : uOpKK; float opZw = opKol ? uOpZ.x : uOpZ.y;
 float opL = (opKol ? uOpM.x : uOpM.y) * step(opP.z, 1.5); // nadruk marki tylko na opasce — taśma gładka
 float opY = clamp(vOp.x, opP.x + 0.0003, opP.y - 0.0003);
 diffuseColor.rgb = opKolor(opP, opC, opZw, opY, vOp.y, opC, opL, fract(vOp.z)) * vOp.w;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 totalEmissiveRadiance += vec3(opBlask(opP, opC, opZw, opY, vOp.y));`);
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = opP.z < 1.5 ? 0.62 : 0.5;");
  };
  m.customProgramCacheKey = () => `opaskiP20b${k}`;
  oznaczTSL(m, "opaska", U); // port WebGPU: portyPostaci.opaska (te same uniformy)
  m0.set(k, m); return m;
}
/** Zagęszcza siatkę getra (gładka wypukłość płytki) i zakłada pierścienie opasek/taśmy — SkinnedMesh na szkielecie getra
 *  (dziecko siatki getra: ta sama widoczność i lustro). Wołane przy każdym warstwyPoUtworzeniu — stare pierścienie są zdejmowane. */
function zalozOpaski(sm: THREE.SkinnedMesh, U: UniformyGetrow, n: NonNullable<Ubior["nogi"]>, poz: { kolano: number | null; kostka: number }, z: { od: number; do: number }, lekka: boolean) {
  for (const st of sm.children.filter((c) => c.name === "opaskiP20b")) sm.remove(st);
  if (!sm.isSkinnedMesh || !sm.skeleton) return;
  const zrodlo = (sm.geometry.userData.zageszczona as THREE.BufferGeometry | undefined) ?? sm.geometry;
  if (!zrodlo.getAttribute("skinIndex")) return;
  sm.geometry = zageszczonyGetr(zrodlo, lekka ? 4 : 5);
  const pasy: PasOpaski[] = [];
  const dodaj = (o: NonNullable<typeof n.opaski.kolano>, y: number, i: 0 | 1) => pasy.push({ y0: y, y1: y + o.szerCm / 100, rodzaj: o.rodzaj === "opaska" ? 1 : 2, zw: o.zwoje, i });
  if (n.opaski.kolano && poz.kolano != null) dodaj(n.opaski.kolano, poz.kolano, 0);
  dodaj(n.opaski.kostka, poz.kostka, 1);
  const geo = geometriaOpasek(sm.geometry, pasy, { od: z.od, do: z.do, g: U.uNagG.value });
  if (!geo) return;
  const r = new THREE.SkinnedMesh(geo, materialOpasek(U, lekka)); r.name = "opaskiP20b";
  r.bind(sm.skeleton, sm.bindMatrix); r.bindMode = sm.bindMode;
  r.frustumCulled = sm.frustumCulled; r.boundingSphere = sm.boundingSphere?.clone() ?? null; r.castShadow = false; r.receiveShadow = sm.receiveShadow;
  r.userData.czesc = "Opaski";
  sm.add(r);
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

// ——— 1.19 C: czapka zimowa zawodnika (dzianina, wywinięty otok) — mróz + nawyk z generatora ubioru; przypięta do kości głowy ———
const geoCzZ = new Map<string, THREE.BufferGeometry>();
function geometriaCzapkiZimowej(): { kopula: THREE.BufferGeometry; otok: THREE.BufferGeometry } {
  let k = geoCzZ.get("k"), o = geoCzZ.get("o");
  if (!k || !o) {
    k = new THREE.SphereGeometry(0.106, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.56); k.scale(0.95, 0.92, 1.06); // nachodzi na czoło i uszy
    o = new THREE.CylinderGeometry(0.103, 0.104, 0.034, 22, 1, true); o.scale(0.95, 1, 1.06); o.translate(0, -0.008, 0);
    geoCzZ.set("k", k); geoCzZ.set("o", o);
  }
  return { kopula: k, otok: o };
}
/** Zakłada (kolor) albo zdejmuje (null) czapkę zimową zawodnika. Ta sama pozycja co czapka bramkarza, nasunięta niżej na czoło. */
export function czapkaZimowa3d(rig: Rig, kolor: string | null) {
  const glowa = rig.kosci.head; if (!glowa) return;
  for (const n of ["czapkaZimowa", "czapkaBramkarza"]) { const st = glowa.getObjectByName(n); if (st) glowa.remove(st); }
  if (!kolor) return;
  const kk = `zim|${kolor}`; let m = matCzapki.get(kk); if (!m) { m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }); m.userData.wspolny = true; matCzapki.set(kk, m); }
  const ko = `zimO|${kolor}`; let mo = matCzapki.get(ko); if (!mo) { mo = new THREE.MeshStandardMaterial({ color: new THREE.Color(kolor).multiplyScalar(0.8), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }); mo.userData.wspolny = true; matCzapki.set(ko, mo); }
  const { kopula, otok } = geometriaCzapkiZimowej();
  const g = new THREE.Group(); g.name = "czapkaZimowa"; g.add(new THREE.Mesh(kopula, m)); g.add(new THREE.Mesh(otok, mo));
  rig.korzen.updateMatrixWorld(true);
  const pG = new THREE.Vector3().setFromMatrixPosition(glowa.matrixWorld), qK = rig.korzen.getWorldQuaternion(new THREE.Quaternion());
  const sK = rig.korzen.getWorldScale(new THREE.Vector3()).y || 1;
  const cel = pG.clone().add(new THREE.Vector3(0, 0.092 * sK, 0.0 * sK).applyQuaternion(qK));
  glowa.add(g); g.position.copy(glowa.worldToLocal(cel));
  const qG = glowa.getWorldQuaternion(new THREE.Quaternion()); g.quaternion.copy(qG.invert().multiply(qK));
  const sG = glowa.getWorldScale(new THREE.Vector3()).y || 1; g.scale.setScalar(sK / sG);
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
}

// ——— 1.19 C: kamizelka GPS (silnik: generatorUbioru/gps) — moduł między łopatkami pod koszulką (wybrzuszenie w materiale koszulki)
// albo sama czarna kamizelka kompresyjna (szatnia, przebieranie). Przypięte do kręgosłupa, jedna geometria dla wszystkich.
let geoModulu: THREE.BufferGeometry | null = null;
export function kamizelkaGps3d(rig: Rig | undefined, k: import("../engine/generatorUbioru/gps").KamizelkaGps, lekka = false) {
  if (!rig || !k.nosi || !k.widok) return;
  const kosc = rig.korzen.getObjectByName("spine_03") ?? rig.korzen.getObjectByName("spine_02"); if (!kosc) return;
  const st = kosc.getObjectByName("modulGps"); if (st) kosc.remove(st);
  if (k.widok === "naWierzchu") nalozWierzch(rig, { rodzaj: "bezrekawnik", kolor: k.kolor, dodatek: k.kolor, herb: false, dlugi: false, rekaw: "brak" }, lekka);
  geoModulu ??= (() => { const g = new THREE.SphereGeometry(0.05, 12, 8); g.scale(0.85, 1.05, 0.32); return g; })();
  const mat = k.widok === "naWierzchu" ? materialWierzchu({ rodzaj: "bezrekawnik", kolor: k.kolor, dodatek: k.kolor, herb: false, dlugi: false, rekaw: "brak" }, lekka) : (rig.stroj?.kosz ?? null);
  if (!mat) return;
  const m = new THREE.Mesh(geoModulu, mat); m.name = "modulGps";
  // w pozie bazowej (jak numer na plecach w pilkarzModel): plecy na wysokości łopatek, tuż za powierzchnią koszulki; attach — ten sam świat
  const g0 = rig.korzen.parent ?? rig.korzen; m.position.set(0, 1.52, -0.128); g0.add(m); g0.updateMatrixWorld(true); kosc.attach(m);
}
