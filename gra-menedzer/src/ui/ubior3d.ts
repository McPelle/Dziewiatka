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
import { pora, oddechKroku, drzewoKroki, poraP, miejsce } from "./mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce();
import { nadrukPlecowKurtki, znakNaPiersi } from "./three/nadrukKurtki"; // 2.2.0 (RZ1): herb i nazwa klubu na plecach kurtki
import { klubowyAsystent } from "../engine/generatorSedziow/stroje";
import { ubiorSedziego } from "../engine/generatorUbioru/sedzia";
import * as THREE from "three";
import type { Rig } from "./three/pilkarzModel";
import { bieliznaWSkorze, ciecieLajkr } from "./three/bielizna3d";
import { GLSL_WYPUKLOSC, OPASKA_GLSL, materialPierscienia, zageszczonyGetr, zageszczonyGetrKroki, geometriaOpasek, naKsztaltOsoby, type PasOpaski } from "./three/opaski3d";
import { zakresOchraniacza, pozycjeOpasek, nogiZawodnika, WYSOKOSC_GETRA } from "../engine/kompletMeczowy/getry";
import { oznaczTSL } from "./three/renderer/zgodnosc";
import { koszulkaPodWierzchem } from "./three/sprzet3d";
import { kolorWierzchuLod } from "./three/wierzchLod";
import { uriLogo } from "./logoSponsora";
import { teksturaNapisuMarki, PROMIEN_LYDKI_KOLANO, PROMIEN_LYDKI_KOSTKA, PROPORCJA_NAPISU_MARKI } from "./three/teksturaLogo";
import { POGODY_360, type Getry360, type Pogoda360, type Rekaw360 } from "./stroj360/typy";
import { kolorRekawaProjektu, type ProjektStroju } from "./three/wzorStroju";
import { brzegCzapki, czapkaZimowaGlowy, limitPodCzapka, SRODEK_CZASZKI, type CzapkaZimowaGlowy, type GlowaKart } from "./three/wlosy/karty";
import { glowaKart4k, wagiTozsamosci, przyczepDoGlowy, DOPAS_S, DOPAS_T } from "./three/wlosy/wlosyModelu";
import { daneGlowy } from "./three/twarz3d";
import { getryNadKolanemWariantu, getrZeSkory4k, goraGetra4k, ochraniaczeKolanZeSkory, pasGetraNaSkorze } from "./three/wyglad3d2110";
import { koloryOdziezy, odcienSpodni, wierzchniaOdziez, zalozOdziez, zalozOdziezKroki, zdejmijOdziez, type KrojOdziezy } from "./three/odziez3d";
import { maskaOchronna3d, plasterNaLuku } from "./three/maska3d";
import { opatrunek3d } from "./three/pilkarzModel";
import { ulozSiedzace } from "./three/odziezSiedzaca";
import { ustawPozeZdjecia, type Postac } from "./three/zawodnik3d";
import { ustawStanStroju } from "./three/zasoby/tkaniny";
import { mapyDzianiny } from "./three/postac4k/dzianina4k";
import { zrodlo4k } from "./jakosc4k/tekstury3d";
import type { Zawodnik } from "../engine/types";
import { h32 } from "../engine/generatorUbioru/wspolne";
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
export function opcjeModeluUbioru(ub: Ubior): { dlugiRekaw: boolean; termo?: string; termoGolf?: boolean; /** 2.1.11: marka termo i lajkr (producent strojów klubu) — małe logo w 3D */ termoMarka?: string; lajkry?: string; lajkryMarka?: string; skarpety: string; skarpetyStyl: import("../engine/kompletMeczowy/getry").StylSkarpet; skarpetyTasma: boolean; /** 2.1.14: marka butów z osobistej umowy — logo na skarpecie antypoślizgowej */ skarpetyMarka?: string; /** 2.1.14: kolor bandaża (warstwa termo) */ bandazKolor?: string; rekawiczki?: string; rekawiceBr?: { akcent?: string; dlon?: string; napis?: string; kroj?: import("../engine/generatorKorkow/akcesoria").KrojRekawic; detale?: import("../engine/generatorKorkow/akcesoria").DetaleRekawic }; rekawiceMarka?: string; buty?: string; butyAkcent?: string; korki?: import("./three/korki3d").RodzajKorkow; butyWzor?: import("./three/korki3d").WzorButa3d; nazwisko?: undefined } {
  const o: ReturnType<typeof opcjeModeluUbioru> = { dlugiRekaw: ub.koszulka.rekaw === "dlugi", termo: ub.termo?.kolor, termoGolf: ub.termo ? ub.termo.kroj === "golf" : undefined, lajkry: (ub.spodnieBramkarza ?? ub.lajkry)?.kolor, termoMarka: ub.termo?.marka, lajkryMarka: (ub.spodnieBramkarza ?? ub.lajkry)?.marka, skarpety: ub.skarpety.kolor, skarpetyStyl: ub.skarpety.styl, skarpetyTasma: ub.skarpety.tasma, skarpetyMarka: ub.skarpety.marka, bandazKolor: ub.bandaz?.kolor, rekawiczki: ub.rekawiczki?.kolor, rekawiceBr: ub.rekawiczki?.bramkarskie ? { akcent: ub.rekawiczki.akcent, dlon: ub.rekawiczki.dlon, napis: ub.rekawiczki.napis ?? undefined, kroj: ub.rekawiczki.kroj, detale: ub.rekawiczki.detale } : undefined, rekawiceMarka: ub.rekawiczki?.marka }; // łatka 1.4: getry cięte + skarpety antypoślizgowe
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
  try { const ub = ubiorSedziego(o, w, strojSedziego(kit), zespol);
    // 2.2.0: ubiór zimowy zespołu z kompletu (MeczNaZywo → strojSedziego3d.zimaSedziow, śnieg) wygrywa z nawykiem — dotąd nawyk głównego
    // zdejmował długi rękaw i sędziowie biegali w śniegu w krótkim
    if (kit.dlugiRekaw) { ub.koszulka = { ...ub.koszulka, rekaw: "dlugi" }; ub.termo = null; } return ub; } catch { return null; }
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
  // 2.2.0: koszulka sędziego na spodenkach, z luźnym dołem — wpuszczona dawała z czarnymi spodenkami jeden obcisły kombinezon
  if (rig) { koszulkaPodWierzchem(rig, true); rig.korzen.userData.koszulkaWpuszczona = false; }
}
export interface OpcjeSedziego { dlugiRekaw: boolean; termo?: string; termoGolf?: boolean; lajkry?: string; lajkryDlugie?: boolean; termoMarka?: string; lajkryMarka?: string; skarpetyStyl: "klasyczne"; skarpetyTasma: false; rekawiczki?: string; rekawiceMarka?: string; buty?: string; butyAkcent?: string; butyWzor?: import("../engine/generatorKorkow").WzorButa3d }

/** 2.2.0: zawodnik w komplecie meczowym poza boiskiem (szatnia, ceremonie, feta, prezentacja) — ten sam generator i te same warstwy co w meczu:
 *  buty zawodnika, wysokość getrów, ochraniacze z taśmą, skóra ukryta pod getrem (bez niej przebijała kropkami przez getry „nad kolano”).
 *  `opcje` do stworzPostac (po wyglad3D), `warstwy` po zbudowaniu postaci. Błąd danych — goły komplet jak dotąd. */
export function kompletSceny(z: Zawodnik, kit: { baza: string; dodatek: string; wzor?: string; spodenki?: string; getry?: string }, o: { poziom?: number; producent?: string } = {}): { opcje: Record<string, unknown>; warstwy: (rig: Rig | undefined) => void } {
  try {
    const br = z.poz === "BR", ub = ubiorPodgladu({ pogoda: "lato", zawodnik: z, poziom: o.poziom, rekaw: br ? undefined : "krotki" }, { baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor ?? "jednolity", spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, bramkarz: br, ...(o.producent ? { sponsorzy: { producent: o.producent } } : {}) } as ProjektStroju);
    const { nazwisko: _n, rekawiczki: _r, rekawiceBr: _b, rekawiceMarka: _m, ...opcje } = opcjeModeluUbioru(ub) as Record<string, unknown>; // poza meczem bramkarz bez rękawic
    return { opcje, warstwy: (rig) => { if (rig) try { warstwyPoUtworzeniu(rig, ub); } catch { /* model bez warstw */ } } };
  } catch { return { opcje: {}, warstwy: () => undefined }; }
}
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
  const nowy = g.wariant === "zrolowane" ? (prog >= 1 || getrZeSkory4k(rig) ? g.gora : prog) : (prog < 1 ? 9 : prog);
  if (nowy === prog) return;
  const u = r.stroj?.getry?.userData?.uProg; if (u) u.value = nowy;
  if (r.styl) r.styl.getry = nowy;
}
/** 2.2.0: górny brzeg getra na planach 1–2 (scalona siatka stroju) — piksele getra wyżej znikają, pod nimi jest skóra planu. */
function goraGetraLod(mat: THREE.Material): { value: number } {
  const ud = mat.userData as { goraGetraLod?: { value: number } }; if (ud.goraGetraLod) return ud.goraGetraLod;
  const u = { value: 9 }, prev = mat.onBeforeCompile, klucz = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => { prev.call(mat, sh, r); sh.uniforms.uGoraGL = u;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYGL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvYGL = position.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYGL; uniform float uGoraGL;").replace("#include <color_fragment>", "#include <color_fragment>\nif (vYGL > uGoraGL && vYGL < 0.56) discard;"); }; // spodenki zaczynają się na 0,67 m
  mat.customProgramCacheKey = () => `${klucz.call(mat)}|goraGL`; mat.needsUpdate = true; ud.goraGetraLod = u; return u;
}
export function warstwyPoUtworzeniu(rig: Rig | undefined, ub: Ubior) {
  if (!rig) return;
  if (ub.nogi && !rig.korzen.userData.boso) { synchronizujProgGetrow(rig, ub.nogi.getry); getryKompletu(rig, ub); } // 2.1.20 (sesja 5): plaża boso — bez getrów, ochraniaczy i ich opasek
  if (ub.maska !== undefined) maskaOchronna3d(rig, ub.maska); // 2.2.0: maska po złamaniu nosa
  if (ub.czapka?.rodzaj === "zimowa") czapkaZimowa3d(rig, ub.czapka.kolor); else czapkaBramkarza(rig, ub.czapka?.kolor ?? null); // 1.19 C: czapka zimowa z nawyku
  const dl = ub.spodnieBramkarza ? "spodnie" : ub.lajkry?.dlugosc;
  if (!dl || dl === "krotkie" || dl === "udo") return; // 1.6.6: krótkie i do połowy uda kończą się równo z nogawką (cięcie z stworzModel)
  const kolor = (ub.spodnieBramkarza ?? ub.lajkry)!.kolor;
  const ciecie = ciecieLajkr(ub.sedzia ? "spodnie" : dl, Math.round((rig.faza ?? 0) * 1e6)); // długość z DNA (faza ruchu = hasz osoby); 2.2.0: zawodnik — nigdy spod spodenek, sędzia w chłodzie — do kostki
  const c = new THREE.Color(kolor);
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    if (sm.userData.czesc === "Skora" || sm.userData.czesc === "SkoraLod") { const U = lajkryWSkorze(sm.material as THREE.Material); U.uLajk.value.copy(c); U.uCut.value = ciecie; }
    // 1.6.3: getr opuszczony/zrolowany — nad nim lajkry (długie do kostki), nie skóra łydki
    if (sm.userData.czesc === "Getry" && !getrZeSkory4k(rig)) /* 2.2.0: przy getrze z powierzchni nogi lajkry rysuje sama skóra — druga warstwa świeciła na szaro */ (sm.material as THREE.Material).userData.uLajG?.value.set(c.r, c.g, c.b, ciecie);
  });
}
/** warstwyPoUtworzeniu w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function warstwyPoUtworzeniuKroki(rig: Rig | undefined, ub: Ubior) {
  if (!rig) return;
  if (pora()) await oddechKroku(); if (ub.nogi && !rig.korzen.userData.boso) { if (pora()) await oddechKroku(); synchronizujProgGetrow(rig, ub.nogi.getry); if (pora()) await oddechKroku(); (await getryKompletuKroki(rig, ub)); } // 2.1.20 (sesja 5): plaża boso — bez getrów, ochraniaczy i ich opasek
  if (pora()) await oddechKroku(); if (ub.maska !== undefined) maskaOchronna3d(rig, ub.maska); // 2.2.0: maska po złamaniu nosa
  if (pora()) await oddechKroku(); if (ub.czapka?.rodzaj === "zimowa") czapkaZimowa3d(rig, ub.czapka.kolor); else czapkaBramkarza(rig, ub.czapka?.kolor ?? null); // 1.19 C: czapka zimowa z nawyku
  if (pora()) await oddechKroku(); const dl = ub.spodnieBramkarza ? "spodnie" : ub.lajkry?.dlugosc;
  if (pora()) await oddechKroku(); if (!dl || dl === "krotkie" || dl === "udo") return; // 1.6.6: krótkie i do połowy uda kończą się równo z nogawką (cięcie z stworzModel)
  if (pora()) await oddechKroku(); const kolor = (ub.spodnieBramkarza ?? ub.lajkry)!.kolor;
  if (pora()) await oddechKroku(); const ciecie = ciecieLajkr(ub.sedzia ? "spodnie" : dl, Math.round((rig.faza ?? 0) * 1e6)); // długość z DNA (faza ruchu = hasz osoby); 2.2.0: zawodnik — nigdy spod spodenek, sędzia w chłodzie — do kostki
  if (pora()) await oddechKroku(); const c = new THREE.Color(kolor);
  if (pora()) await oddechKroku(); rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    if (sm.userData.czesc === "Skora" || sm.userData.czesc === "SkoraLod") { const U = lajkryWSkorze(sm.material as THREE.Material); U.uLajk.value.copy(c); U.uCut.value = ciecie; }
    // 1.6.3: getr opuszczony/zrolowany — nad nim lajkry (długie do kostki), nie skóra łydki
    if (sm.userData.czesc === "Getry" && !getrZeSkory4k(rig)) /* 2.2.0: przy getrze z powierzchni nogi lajkry rysuje sama skóra — druga warstwa świeciła na szaro */ (sm.material as THREE.Material).userData.uLajG?.value.set(c.r, c.g, c.b, ciecie);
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
/** 2.2.0: wierzch → krój bryły (three/odziez3d). */
const KROJ_WIERZCHU: Record<Wierzch["rodzaj"], KrojOdziezy> = { parka: "plaszcz", kurtka: "kurtka", przeciwdeszczowa: "kurtka", bluza: "bluza", bezrekawnik: "bezrekawnik", znacznik: "znacznik" };
const CZESCI_WIERZCHU = new Set(["Koszulka", "LacznikRekawa", "Przedramie", "Spodenki", "Lajkry"]);
/** Zakłada wierzch (ławka: kurtka/parka/bluza/bezrękawnik; rozgrzewka: znacznik). null = bez wierzchu (zdejmuje). */
export function nalozWierzch(rig: Rig | undefined, w: Wierzch | null, lekka = false, herb?: string, /** rezerwowy na ławce: długi płaszcz zastępuje pikowana kurtka do bioder — widać oba kolana */ siedzi = false) {
  if (!rig) return;
  if (!w) { zdejmijWierzch(rig); return; }
  usunZnakiWierzchu(rig); zdejmijOdziez(rig);
  // 2.2.0: prawdziwa bryła (kurtka, płaszcz ławkowy, bluza, siatkowa kamizelka bez rękawów); słaby telefon i dawny model — jak dotąd kolor siatki
  if ((!lekka || w.rodzaj === "znacznik") && zalozOdziez(rig, siedzi && w.rodzaj === "parka" ? "kurtkaLawka" : KROJ_WIERZCHU[w.rodzaj], koloryOdziezy(w.kolor, w.dodatek))) {
    if (w.pod && !lekka) zalozOdziez(rig, w.pod.rodzaj === "bluza" ? "bluza" : "kurtka", koloryOdziezy(w.pod.kolor, w.pod.kolor));
    // scalona siatka z daleka: kolor tego, co leży na ciele — pod kamizelką bez rękawów koszulka albo bluza, nie sama kamizelka
    const bez = w.rodzaj === "znacznik" || w.rodzaj === "bezrekawnik"; wierzchZDaleka(rig, !bez ? w : w.pod ? { ...w, rodzaj: "bluza", kolor: w.pod.kolor, rekaw: "dlugi", pod: null } : null); nadrukPlecowPodWierzchem(rig, true); koszulkaPodWierzchem(rig, true); znakiWierzchu(rig, w, herb);
    const gps = rig.korzen.getObjectByName("modulGps"); if (gps) gps.visible = false; return;
  }
  const mat = materialWierzchu(w, lekka);
  // 1.6.3: znacznik na bluzie/kurtce (chłód) — tułów w kolorze znacznika, rękawy w kolorze warstwy pod spodem
  const matRek = w.pod ? materialWierzchu({ ...w, rodzaj: w.pod.rodzaj, kolor: w.pod.kolor, pod: null }, lekka) : mat;
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; const cz = sm.userData?.czesc as string | undefined; if (!sm.isMesh || !cz || !CZESCI_WIERZCHU.has(cz)) return;
    const orig = (sm.userData.matOrig ??= sm.material) as THREE.Material;
    const zakryj = cz === "Koszulka" || cz === "LacznikRekawa" || (cz === "Przedramie" && w.rekaw === "dlugi") || (w.dlugi && (cz === "Spodenki" || cz === "Lajkry"));
    sm.material = zakryj ? (cz === "Przedramie" ? matRek : mat) : orig;
  });
  const gps = rig.korzen.getObjectByName("modulGps"); if (gps) gps.visible = false; // 1.19 C: moduł GPS pod kurtką niewidoczny
  nadrukPlecowPodWierzchem(rig, true);
  koszulkaPodWierzchem(rig, true); // 2.1.11: kurtka / znacznik na spodenkach, nie wpuszczone w spodenki jak koszulka meczowa
  znakiWierzchu(rig, w, herb);
  wierzchZDaleka(rig, w); // 2.2.0: znacznik i kurtka także z daleka
}
/** nalozWierzch w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function nalozWierzchKroki(rig: Rig | undefined, w: Wierzch | null, lekka = false, herb?: string, /** rezerwowy na ławce: długi płaszcz zastępuje pikowana kurtka do bioder — widać oba kolana */ siedzi = false) {
  if (!rig) return;
  if (pora()) await oddechKroku(); if (!w) { if (pora()) await oddechKroku(); zdejmijWierzch(rig); if (pora()) await oddechKroku(); return; }
  if (pora()) await oddechKroku(); usunZnakiWierzchu(rig); if (pora()) await oddechKroku(); zdejmijOdziez(rig);
  // 2.2.0: prawdziwa bryła (kurtka, płaszcz ławkowy, bluza, siatkowa kamizelka bez rękawów); słaby telefon i dawny model — jak dotąd kolor siatki
  if (pora()) await oddechKroku(); if ((!lekka || w.rodzaj === "znacznik") && (await zalozOdziezKroki(rig, siedzi && w.rodzaj === "parka" ? "kurtkaLawka" : KROJ_WIERZCHU[w.rodzaj], koloryOdziezy(w.kolor, w.dodatek)))) {
    if (pora()) await oddechKroku(); if (w.pod && !lekka) (await zalozOdziezKroki(rig, w.pod.rodzaj === "bluza" ? "bluza" : "kurtka", koloryOdziezy(w.pod.kolor, w.pod.kolor)));
    // scalona siatka z daleka: kolor tego, co leży na ciele — pod kamizelką bez rękawów koszulka albo bluza, nie sama kamizelka
    if (pora()) await oddechKroku(); const bez = w.rodzaj === "znacznik" || w.rodzaj === "bezrekawnik"; if (pora()) await oddechKroku(); wierzchZDaleka(rig, !bez ? w : w.pod ? { ...w, rodzaj: "bluza", kolor: w.pod.kolor, rekaw: "dlugi", pod: null } : null); if (pora()) await oddechKroku(); nadrukPlecowPodWierzchem(rig, true); if (pora()) await oddechKroku(); koszulkaPodWierzchem(rig, true); if (pora()) await oddechKroku(); znakiWierzchu(rig, w, herb);
    if (pora()) await oddechKroku(); const gps = rig.korzen.getObjectByName("modulGps"); if (pora()) await oddechKroku(); if (gps) gps.visible = false; if (pora()) await oddechKroku(); return;
  }
  if (pora()) await oddechKroku(); const mat = materialWierzchu(w, lekka);
  // 1.6.3: znacznik na bluzie/kurtce (chłód) — tułów w kolorze znacznika, rękawy w kolorze warstwy pod spodem
  if (pora()) await oddechKroku(); const matRek = w.pod ? materialWierzchu({ ...w, rodzaj: w.pod.rodzaj, kolor: w.pod.kolor, pod: null }, lekka) : mat;
  if (pora()) await oddechKroku(); rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; const cz = sm.userData?.czesc as string | undefined; if (!sm.isMesh || !cz || !CZESCI_WIERZCHU.has(cz)) return;
    const orig = (sm.userData.matOrig ??= sm.material) as THREE.Material;
    const zakryj = cz === "Koszulka" || cz === "LacznikRekawa" || (cz === "Przedramie" && w.rekaw === "dlugi") || (w.dlugi && (cz === "Spodenki" || cz === "Lajkry"));
    sm.material = zakryj ? (cz === "Przedramie" ? matRek : mat) : orig;
  });
  if (pora()) await oddechKroku(); const gps = rig.korzen.getObjectByName("modulGps"); if (pora()) await oddechKroku(); if (gps) gps.visible = false; // 1.19 C: moduł GPS pod kurtką niewidoczny
  if (pora()) await oddechKroku(); nadrukPlecowPodWierzchem(rig, true);
  if (pora()) await oddechKroku(); koszulkaPodWierzchem(rig, true); // 2.1.11: kurtka / znacznik na spodenkach, nie wpuszczone w spodenki jak koszulka meczowa
  if (pora()) await oddechKroku(); znakiWierzchu(rig, w, herb);
  if (pora()) await oddechKroku(); wierzchZDaleka(rig, w); // 2.2.0: znacznik i kurtka także z daleka
}
/** 2.2.0: wierzch na planie średnim i dalekim (kamera TV) — kolory scalonych siatek osoby (wierzchLod); null — z powrotem strój meczowy. */
function wierzchZDaleka(rig: Rig, w: Wierzch | null): void {
  kolorWierzchuLod(rig.korzen, w && { tulow: w.kolor, rekaw: w.pod?.kolor ?? w.kolor, dlugi: w.rekaw === "dlugi" || !!w.pod, bezRekawow: !w.pod && (w.rodzaj === "znacznik" || w.rodzaj === "bezrekawnik"), parka: !!w.dlugi });
}
/** 2.1.24 [stroje] (zrzuty przedmeczu S3: nazwisko na bluzie w tunelu): numer i nazwisko z pleców koszulki to osobna płaszczyzna
 *  przyczepiona do kręgosłupa (pilkarzModel: rig.stroj.nr, polygonOffset — zawsze nad tkaniną), więc podmiana materiału koszulki
 *  na wierzch jej nie zakrywała. Bluza, kurtka i znacznik nie mają nazwiska: płaszczyzna schowana pod wierzchem, wraca przy zdjęciu.
 *  Numer nadrukowany w projekcie kompletu (tekstura koszulki) znika razem z materiałem koszulki. */
export function nadrukPlecowPodWierzchem(rig: Rig, wierzch: boolean) {
  const mat = (rig as Rig & { stroj?: { nr?: { mat: THREE.Material } } }).stroj?.nr?.mat; if (!mat) return;
  // widoczność z planu bliskiego (pilkarzModel.ustawLod: na planie średnim/dalekim zapamiętana w widocznyL0) — chowamy i przywracamy
  // tę wartość, której użyje powrót do planu bliskiego, inaczej zmiana LOD odsłoniłaby nazwisko na bluzie
  rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.material !== mat) return;
    const u = m.userData, l0 = u.widocznyL0 !== undefined;
    if (wierzch) { if (u.nadrukPodWierzchem === undefined) u.nadrukPodWierzchem = l0 ? u.widocznyL0 : m.visible; if (l0) u.widocznyL0 = false; else m.visible = false; }
    else if (u.nadrukPodWierzchem !== undefined) { if (l0) u.widocznyL0 = u.nadrukPodWierzchem; else m.visible = u.nadrukPodWierzchem as boolean; delete u.nadrukPodWierzchem; } });
}
/** 2.11.1: miejsca znaków na wierzchu (pierś, siatka „Koszulka”, metry) — wspólne z odzieżą sztabu (pilkarzModel: logo −0,09, herb 0,09). */
export const ZNAKI_WIERZCHU = { logo: { x: -0.09, y: 1.44, rozmiar: 0.05 }, herb: { x: 0.09, y: 1.44, rozmiar: 0.065 } } as const;
/** 2.2.0: klubowy asystent (klasy A–C) — dres klubu jako bryła na postaci w zwykłych butach piłkarskich (dawny model cywila miał buty jak gumowe kalosze). */
export function dresAsystenta(p: Postac, barwa: string, lekka = false): void { const rig = p.rig, k = klubowyAsystent(barwa); zalozOdziez(rig, "spodnie", koloryOdziezy(k.spodenki, k.baza), lekka); zalozOdziez(rig, "bluza", koloryOdziezy(k.baza, k.baza), lekka); if (rig && !lekka) { ustawPozeZdjecia(p, "stoi", 0); ulozSiedzace(rig, "stoi"); } }
/** 2.2.0: rezerwowy na ławce w chłodzie — spodnie dresowe pod kurtką i czapka; rękawiczki idą z opcji postaci.
 *  Progi: MODEL (odczuwalna < 5 °C spodnie, < 3 czapka u ~70%). */
export function zimaRezerwowego(rig: Rig | undefined, id: string, T: number, w: { kolor: string; dodatek: string }): void { // bez koca: zasłaniał kolana i zlewał nogi w jedną bryłę
  if (!rig) return; const u = (k: string) => (h32(`${id}|${k}`) % 1000) / 1000;
  if (T < 5) zalozOdziez(rig, "spodnie", koloryOdziezy(odcienSpodni(w.kolor), w.dodatek));
  if (T < 3 && u("czapkaLawka") < 0.7) czapkaZimowa3d(rig, w.kolor);
}
export const rekawiczkiRezerwowego = (id: string, T: number): boolean => T < 3 && (h32(`${id}|rekLawka`) % 1000) / 1000 < 0.7;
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
export function znakiWierzchu(rig: Rig, w: Wierzch, herb?: string) {
  if (typeof document === "undefined" || typeof Image === "undefined") return;
  const plan = planZnakowWierzchu(w, herb); if (!plan.logo && !plan.herb) return;
  let kosz: THREE.SkinnedMesh | undefined; rig.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!kosz && m.isSkinnedMesh && m.userData?.czesc === "Koszulka") kosz = m; });
  if (!kosz) return;
  const sk = kosz.skeleton, bi = sk.bones.findIndex((b) => b.name === "spine_03") >= 0 ? sk.bones.findIndex((b) => b.name === "spine_03") : sk.bones.findIndex((b) => b.name === "spine_02");
  if (bi < 0) return;
  const kosc = sk.bones[bi], pos = ((kosz.geometry.userData?.zrodloP21 as THREE.BufferGeometry | undefined) ?? kosz.geometry).getAttribute("position");
  const od = wierzchniaOdziez(rig), posO = od?.geometry.getAttribute("position"); // 2.2.0: znak na powierzchni kurtki, nie koszulki pod nią
  const zPiersi = (x: number, y: number, r: number) => { let z = -1; if (posO) { for (let i = 0; i < posO.count; i++) if (Math.abs(posO.getX(i) - x) <= r / 2 + 0.012 && Math.abs(posO.getY(i) - y) <= r / 2 + 0.012) z = Math.max(z, posO.getZ(i)); if (z > 0.05) return z + 0.004; } for (let i = 0; i < pos.count; i++) { if (Math.abs(pos.getX(i) - x) <= r / 2 + 0.01 && Math.abs(pos.getY(i) - y) <= r / 2 + 0.01) z = Math.max(z, pos.getZ(i)); } return z > 0.05 && z < 0.3 ? z + 0.004 : 0.15; };
  const jasna = (() => { const h = w.kolor.replace("#", ""); const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16); return (0.299 * (v >> 16 & 255) + 0.587 * (v >> 8 & 255) + 0.114 * (v & 255)) / 255 > 0.55; })();
  const znak = (uri: string, m: { x: number; y: number; rozmiar: number }) => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const im = new Image(); im.onload = () => { const k = Math.min(120 / (im.width || 120), 120 / (im.height || 120)), a = (im.width || 120) * k, b = (im.height || 120) * k; c.getContext("2d")!.drawImage(im, 64 - a / 2, 64 - b / 2, a, b); t.needsUpdate = true; }; im.src = uri;
    if (od && znakNaPiersi(od, t, m)) return; // 2.2.0: na powierzchni kurtki, z jej wagami kości
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(m.rozmiar, m.rozmiar), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    const M = new THREE.Matrix4().makeTranslation(m.x, m.y, zPiersi(m.x, m.y, m.rozmiar)).premultiply(kosz!.bindMatrix).premultiply(sk.boneInverses[bi]);
    M.decompose(pl.position, pl.quaternion, pl.scale); pl.userData.znakWierzchu = true; pl.name = "znakWierzchu"; pl.frustumCulled = false; kosc.add(pl);
  };
  if (plan.logo) znak(uriLogo(plan.logo, { uklad: "znak", mono: jasna ? "#111111" : "#ffffff", sprzet: true }), ZNAKI_WIERZCHU.logo);
  if (plan.herb) znak(plan.herb, ZNAKI_WIERZCHU.herb);
  if (w.nazwa && od && w.rodzaj !== "znacznik" && w.rodzaj !== "bluza") nadrukPlecowKurtki(rig, od, { nazwa: w.nazwa, herb: plan.herb ?? undefined, kolor: jasna ? "#111111" : "#ffffff" }); // RZ1: plecy kurtki ławki
}
/** 2.1.26 [stroje] (G10): znak producenta strojów klubu (i herb) na piersi odzieży klubowej osoby spoza drużyny — komplet
 *  treningowy podającego piłki, strój akademii dziecka z eskorty — ta sama naszywka co na bluzie i kurtce rezerwowego (znakiWierzchu). */
export function znakiOdziezyKlubu(rig: Rig | undefined, o: { marka?: string; kolor: string }, herb?: string) {
  if (!rig || !o.marka) return;
  usunZnakiWierzchu(rig);
  znakiWierzchu(rig, { rodzaj: "bluza", kolor: o.kolor, dodatek: o.kolor, herb: !!herb, dlugi: false, rekaw: "dlugi", marka: o.marka }, herb);
}
/** Zdejmuje wierzch (wejście na boisko: rezerwowy zdejmuje kurtkę albo znacznik). */
export function zdejmijWierzch(rig: Rig | undefined) {
  if (rig) { usunZnakiWierzchu(rig); zdejmijOdziez(rig); }
  rig?.korzen.traverse((o) => { const sm = o as THREE.Mesh; if (sm.isMesh && sm.userData.matOrig) { sm.material = sm.userData.matOrig as THREE.Material; delete sm.userData.matOrig; } });
  const gps = rig?.korzen.getObjectByName("modulGps"); if (gps) gps.visible = true;
  if (rig) { nadrukPlecowPodWierzchem(rig, false); koszulkaPodWierzchem(rig, false); kolorWierzchuLod(rig.korzen, null); }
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
type UniformyGetrow = { /** 2.2.0: górny brzeg getra z powierzchni nogi (m; 9 — bez ściągacza) */ uBrzeg: { value: number }; /** 1.6.3: grubość nagolennika pod getrem (m) */ uNagG: { value: number }; uWal: { value: THREE.Vector2 }; uWalK: { value: THREE.Color }; uNag: { value: THREE.Vector4 }; uNagK: { value: THREE.Color }; uOpN: { value: THREE.Vector4 }; uOpK: { value: THREE.Vector4 }; uOpNK: { value: THREE.Color }; uOpKK: { value: THREE.Color }; uOpZ: { value: THREE.Vector2 };
  /** P20: nadruk marki na opaskach (tekstura alfa, teksturaNapisuMarki) i x: logo na opasce pod kolanem, y: nad kostką, z/w: promień łydki (m) w miejscu opaski */ uOpLogo: { value: THREE.Texture }; uOpM: { value: THREE.Vector4 };
  /** x: wysokość paska/rzepu (9 — brak), y: rękaw kompresyjny (0/1), z: nadruk (0 gładki, 1 paski, 2 pas, 3 numer, 4 flaga, 5 wzór) */ uNagP: { value: THREE.Vector4 }; uNagA: { value: THREE.Color }; uPasK: { value: THREE.Color } };
const KOD_NADRUKU = { gladki: 0, pasy: 1, pasSrodkowy: 2, numer: 3, flaga: 4, wzor: 5 } as const;
/** Wysokości nagolennika (m, model w pozie spoczynkowej; kostka ≈ 0,1, kolano ≈ 0,5) wg rodzaju i wariantu getra — z silnika
 *  (kompletMeczowy/getry.zakresOchraniacza: z tej samej płytki silnik liczy wysokości opasek). */
export function zakresNagolennika(n: NonNullable<Ubior["nogi"]>, prog: number): { od: number; do: number; krawedz: [number, number] | null } { return zakresOchraniacza(n, prog); }
function getryWMaterial(mat: THREE.Material): UniformyGetrow {
  const ud = mat.userData as { getryU?: UniformyGetrow };
  if (ud.getryU) return ud.getryU;
  const U: UniformyGetrow = { uBrzeg: { value: 9 }, uNagG: { value: 0.006 }, uWal: { value: new THREE.Vector2(9, 9) }, uWalK: { value: new THREE.Color() }, uNag: { value: new THREE.Vector4(9, 9, 9, 9) }, uNagK: { value: new THREE.Color() }, uOpN: { value: new THREE.Vector4(9, 9, 0, 0) }, uOpK: { value: new THREE.Vector4(9, 9, 0, 0) }, uOpNK: { value: new THREE.Color() }, uOpKK: { value: new THREE.Color() }, uOpZ: { value: new THREE.Vector2(1, 1) }, uOpLogo: { value: teksturaNapisuMarki(null) }, uOpM: { value: new THREE.Vector4(0, 0, PROMIEN_LYDKI_KOLANO, PROMIEN_LYDKI_KOSTKA) }, uNagP: { value: new THREE.Vector4(9, 0, 0, 0) }, uNagA: { value: new THREE.Color() }, uPasK: { value: new THREE.Color() } };
  const lekka = (mat as THREE.Material).type === "MeshLambertMaterial";
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    // 1.6.3: nagolennik naprawdę wypycha getr (wypukłość przodu goleni, wyraźne górna i dolna krawędź) — nie tylko cieniowanie
    // P20b: płytka ochraniacza wypycha getr (gładka siatka PN, opaski3d.zageszczonyGetr) z ANALITYCZNĄ normalną (pochodne funkcji
    // wypukłości, nie ekranu) — wyraźna wypukłość przodu goleni, naturalny cień pod dolną krawędzią płytki, zero ząbków
    sh.vertexShader = "varying float vYg; varying float vNz; varying float vNx; varying vec3 vNagUp; varying vec3 vNagT; uniform vec4 uNag; uniform float uNagG; uniform vec4 uOpN; uniform vec4 uOpK; uniform vec4 uOpM; uniform float uBrzeg; uniform vec2 uWal;\n" + OPASKA_GLSL_V + GLSL_WYPUKLOSC + "\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vec3 nG0 = objectNormal;")
      .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n { vec3 up = vec3(0.0, 1.0, 0.0), tg = normalize(vec3(nG0.z, 0.0, -nG0.x) + vec3(1e-5, 0.0, 0.0));\n#ifdef USE_SKINNING\n up = (skinMatrix * vec4(up, 0.0)).xyz; tg = (skinMatrix * vec4(tg, 0.0)).xyz;\n#endif\n vNagUp = normalize(normalMatrix * up); vNagT = normalize(normalMatrix * tg); }")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vYg = position.y; vNz = nG0.z; vNx = nG0.x;\n transformed += nG0 * (nagWypukl(position.y, nG0.z) + opScisk(uOpN, position.y) + opScisk(uOpK, position.y) - 0.0013 * smoothstep(uBrzeg - 0.026, uBrzeg - 0.018, position.y) + 0.0042 * sqrt(clamp(1.0 - pow((position.y - 0.5 * (uWal.x + uWal.y)) / max(0.5 * (uWal.y - uWal.x), 0.001), 2.0), 0.0, 1.0)) * step(uWal.x, position.y) * step(position.y, uWal.y));"); // 2.2.0: ściągacz przylega do nogi; zrolowany getr — wałek, nie sam pas koloru
    // wysokość „pod dzianiną” (m): nagolennik z przodu goleni + wałek zrolowanego getra + grzbiet taśmy
    const wys = `float hNag = smoothstep(uNag.x, uNag.x + 0.014, vYg) * (1.0 - smoothstep(uNag.y - 0.012, uNag.y, vYg)) * smoothstep(0.2, 0.62, vNz);
 float hWal = smoothstep(uWal.x, uWal.x + 0.005, vYg) * (1.0 - smoothstep(uWal.y - 0.006, uWal.y, vYg));
 float opA = atan(vNx, vNz);
 float mOpN = opMaska(uOpN, vYg, opA), mOpK = opMaska(uOpK, vYg, opA);
 float hG = hWal * 0.0035; // P20b: płytka ochraniacza i opaski bez bump z pochodnych ekranowych (ząbki, czarna kreska pod płytką) — kształt z siatki i normalnej analitycznej`;
    sh.fragmentShader = "varying float vYg; varying float vNz; varying float vNx; varying vec3 vNagUp; varying vec3 vNagT; uniform float uNagG; uniform float uBrzeg;\nuniform vec2 uWal; uniform vec3 uWalK; uniform vec4 uNag; uniform vec3 uNagK; uniform vec4 uOpN; uniform vec4 uOpK; uniform vec3 uOpNK; uniform vec3 uOpKK; uniform vec2 uOpZ; uniform sampler2D uOpLogo; uniform vec4 uOpM;\n" + OPASKA_GLSL + GLSL_WYPUKLOSC + "\n uniform vec4 uNagP; uniform vec3 uNagA; uniform vec3 uPasK;\n" + sh.fragmentShader
      .replace("#include <normal_fragment_begin>", `${wys}\n#include <normal_fragment_begin>`)
      .replace("#include <emissivemap_fragment>", `diffuseColor.rgb *= 1.0 + 0.04 * hNag; // napięta dzianina na płytce (cień krawędzi daje normalna — naturalny, bez kreski)
 if (vYg > uBrzeg - 0.022 && vYg <= uBrzeg) { // 2.2.0: ściągacz — równy pas 2,2 cm z pionowym prążkiem, szew na dole, zawinięty brzeg na górze
   float sF = opA * 58.0, sW = fwidth(sF); diffuseColor.rgb *= 0.93 + 0.07 * sin(sF) * (1.0 - smoothstep(0.6, 1.8, sW));
   float sE = max(fwidth(vYg), 0.0003); diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - smoothstep(0.0008, 0.0008 + sE, abs(vYg - (uBrzeg - 0.0215)))) - 0.16 * smoothstep(uBrzeg - 0.0022 - sE, uBrzeg - 0.0022, vYg); }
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
 totalEmissiveRadiance += opBarwa(uOpNK) * opBlask(uOpN, uOpNK, uOpZ.x, vYg, opA) + opBarwa(uOpKK) * opBlask(uOpK, uOpKK, uOpZ.y, vYg, opA);`);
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
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|getryKM10${lekka ? "L" : ""}`;
  mat.needsUpdate = true; ud.getryU = U; return U;
}
/** Uproszczona postać: skóra łydki schowana w getrze kończy się tuż pod JEGO brzegiem (mecz2 …/lodPoprawki.skoraBezUkrytej zostawia na liście trójkątów sposób na inną wysokość). Spodnie na nogach — bez zmian. */
function skoraPodGetr(m: THREE.Mesh, gora: number): void {
  // skóra nie jest rysowana od samego brzegu getra w dół: obie rzadkie siatki przecinały się tam i brzeg getra wychodził w ząbki
  { const mat = m.material as THREE.Material, ud = mat.userData as { podGetrem?: { value: number } }; if (!ud.podGetrem) { const u = { value: -1 }, prev = mat.onBeforeCompile, klucz = mat.customProgramCacheKey; ud.podGetrem = u;
    mat.onBeforeCompile = (sh, r) => { prev.call(mat, sh, r); sh.uniforms.uPodGetr = u; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYPG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvYPG = position.y;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYPG; uniform float uPodGetr;").replace("#include <color_fragment>", "#include <color_fragment>\nif (vYPG < uPodGetr) discard;"); };
    mat.customProgramCacheKey = () => `${klucz.call(mat)}|podGetr`; mat.needsUpdate = true; } ud.podGetrem.value = Math.min(0.525, gora) - 0.002; }
  const i = m.geometry.index as (THREE.BufferAttribute & { doGetra?: (g: number) => THREE.BufferAttribute }) | null; if (i?.doGetra && !m.userData.indeksPelny) { const n = i.doGetra(gora); if (n !== i) m.geometry.setIndex(n); } }
function getryKompletu(rig: Rig, ub: Ubior) {
  const n = ub.nogi!; const kolor = new THREE.Color(ub.getry.kolor);
  // 2.1.26 [postac] (G47): siatki getra nad kolanem z wariantu UBIORU (nawyk z sprzet3d tylko, gdy ubioru nie ma) — dodawane i usuwane razem z wariantem
  { let lekka = false; rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Skora") lekka = (m.material as THREE.Material).type === "MeshLambertMaterial"; });
    getryNadKolanemWariantu(rig, ub.getry.kolor, n.getry.wariant, n.getry.gora, lekka); }
  rig.korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    const cz = sm.userData.czesc as string | undefined;
    if (cz === "Skora") { const U = lajkryWSkorze(sm.material as THREE.Material); const pas = pasGetraNaSkorze(rig, n.getry.wariant, n.getry.gora); U.uGetUkryj.value = pas?.ukryj ? 1 : 0; if (pas) { U.uGetK.value.copy(kolor); U.uGetOd.value = pas.od; U.uGetDo.value = pas.do; } /* 2.1.11: do kolana (tuż pod rzepką) i nad kolano — nad siatką getra */ else { U.uGetOd.value = 9; U.uGetDo.value = 9; } }
    // 2.2.0: plan średni i daleki (kamera TV) pokazuje TEN SAM ubiór nóg co zbliżenie: brzeg getra na wysokości wariantu, dzianina nad
    // kolanem, długie lajkry (dawniej z daleka każdy miał getr do 0,506 m i gołe kolana — ubiór „przeskakiwał” przy zmianie planu)
    if (cz === "SkoraLod") skoraPodGetr(sm, n.getry.wariant === "nadKolano" ? 9 : goraGetra4k(n.getry.wariant, n.getry.gora));
    if (cz === "StrojLod" && getrZeSkory4k(rig)) goraGetraLod(sm.material as THREE.Material).value = Math.min(9, n.getry.wariant === "nadKolano" ? 9 : goraGetra4k(n.getry.wariant, n.getry.gora));
    if (cz === "SkoraLod") { const L = lajkryWSkorze(sm.material as THREE.Material), nad = n.getry.wariant === "nadKolano"; L.uGetUkryj.value = nad ? 0 : 1; /* skóra pod getrem nie przebija kropkami */ L.uGetK.value.copy(kolor).multiplyScalar(1 / 0.86); L.uGetOd.value = nad ? 0.21 : 0.2; L.uGetDo.value = nad ? n.getry.gora : goraGetra4k(n.getry.wariant, n.getry.gora) - 0.012; }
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
    U.uBrzeg.value = getrZeSkory4k(rig) && !zr ? goraGetra4k(n.getry.wariant, n.getry.gora) : 9;
    if (zr) { U.uWal.value.set(prog - 0.018, prog); /* 2.2.0: wałek schodzi do nogi na samym brzegu */ U.uWalK.value.copy(kolor).multiplyScalar(0.74); } else U.uWal.value.set(9, 9);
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
    if (ub.sedzia) { U.uNag.value.set(9, 9, 9, 9); U.uNagG.value = 0; U.uNagP.value.set(9, 0, 0, 0); U.uOpK.value.set(9, 9, 0, 0); U.uOpN.value.set(9, 9, 0, 0); U.uOpM.value.x = U.uOpM.value.y = 0; for (const st of sm.children.filter((c) => c.name === "opaskiP20b")) sm.remove(st); return; } // 2.2.0: gładki getr sędziego
    zalozOpaski(sm as THREE.SkinnedMesh, U, n, poz, z, (sm.material as THREE.Material).type === "MeshLambertMaterial");

  });
}
/** getryKompletu w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function getryKompletuKroki(rig: Rig, ub: Ubior) {
  const n = ub.nogi!; if (pora()) await oddechKroku(); const kolor = new THREE.Color(ub.getry.kolor);
  // 2.1.26 [postac] (G47): siatki getra nad kolanem z wariantu UBIORU (nawyk z sprzet3d tylko, gdy ubioru nie ma) — dodawane i usuwane razem z wariantem
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); let lekka = false; if (pora()) await oddechKroku(); rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Skora") lekka = (m.material as THREE.Material).type === "MeshLambertMaterial"; });
    if (pora()) await oddechKroku(); getryNadKolanemWariantu(rig, ub.getry.kolor, n.getry.wariant, n.getry.gora, lekka); }
  if (pora()) await oddechKroku(); (await drzewoKroki(rig.korzen, async (o) => {
    const sm = o as THREE.Mesh; if (pora()) await oddechKroku(); if (!sm.isMesh) return;
    if (pora()) await oddechKroku(); const cz = sm.userData.czesc as string | undefined;
    if (pora()) await oddechKroku(); if (cz === "Skora") { if (pora()) await oddechKroku(); const U = lajkryWSkorze(sm.material as THREE.Material); if (pora()) await oddechKroku(); const pas = pasGetraNaSkorze(rig, n.getry.wariant, n.getry.gora); if (pora()) await oddechKroku(); U.uGetUkryj.value = pas?.ukryj ? 1 : 0; if (pora()) await oddechKroku(); if (pas) { if (pora()) await oddechKroku(); U.uGetK.value.copy(kolor); if (pora()) await oddechKroku(); U.uGetOd.value = pas.od; if (pora()) await oddechKroku(); U.uGetDo.value = pas.do; } /* 2.1.11: do kolana (tuż pod rzepką) i nad kolano — nad siatką getra */ else { if (pora()) await oddechKroku(); U.uGetOd.value = 9; if (pora()) await oddechKroku(); U.uGetDo.value = 9; } }
    // 2.2.0: plan średni i daleki (kamera TV) pokazuje TEN SAM ubiór nóg co zbliżenie: brzeg getra na wysokości wariantu, dzianina nad
    // kolanem, długie lajkry (dawniej z daleka każdy miał getr do 0,506 m i gołe kolana — ubiór „przeskakiwał” przy zmianie planu)
    if (pora()) await oddechKroku(); if (cz === "SkoraLod") skoraPodGetr(sm, n.getry.wariant === "nadKolano" ? 9 : goraGetra4k(n.getry.wariant, n.getry.gora));
    if (pora()) await oddechKroku(); if (cz === "StrojLod" && getrZeSkory4k(rig)) goraGetraLod(sm.material as THREE.Material).value = Math.min(9, n.getry.wariant === "nadKolano" ? 9 : goraGetra4k(n.getry.wariant, n.getry.gora));
    if (pora()) await oddechKroku(); if (cz === "SkoraLod") { if (pora()) await oddechKroku(); const L = lajkryWSkorze(sm.material as THREE.Material), nad = n.getry.wariant === "nadKolano"; if (pora()) await oddechKroku(); L.uGetUkryj.value = nad ? 0 : 1; /* skóra pod getrem nie przebija kropkami */ if (pora()) await oddechKroku(); L.uGetK.value.copy(kolor).multiplyScalar(1 / 0.86); if (pora()) await oddechKroku(); L.uGetOd.value = nad ? 0.21 : 0.2; if (pora()) await oddechKroku(); L.uGetDo.value = nad ? n.getry.gora : goraGetra4k(n.getry.wariant, n.getry.gora) - 0.012; }
    if (pora()) await oddechKroku(); if (cz !== "Getry") return;
    if (pora()) await oddechKroku(); const U = getryWMaterial(sm.material as THREE.Material);
    if (pora()) await oddechKroku(); const prog = (rig as { styl?: { getry?: number } }).styl?.getry ?? 9; // próg getra opuszczonego w modelu (DNA) — ten sam co w pilkarzModel
    if (pora()) await oddechKroku(); const zr = n.getry.wariant === "zrolowane" && prog < 1;
    if (pora()) await oddechKroku(); const z = zakresNagolennika(n, prog);
    if (pora()) await oddechKroku(); U.uNag.value.set(z.od, z.do, z.krawedz?.[0] ?? 9, z.krawedz?.[1] ?? 9); if (pora()) await oddechKroku(); U.uNagK.value.set(n.nagolenniki.kolor);
    // wypukłość (płytka wygięta wokół goleni + pianka): bramkarz 6 mm, mini (≤ 12 cm) 7 mm, pozostali 9 mm — zawsze pod getrem (Przepis 4)
    if (pora()) await oddechKroku(); U.uNagG.value = ub.rola === "bramkarz" ? 0.006 : n.nagolenniki.wysokoscCm <= 12 ? 0.007 : 0.009; // P20b: wyraźnie wypukła płytka
    // ochraniacz widoczny nad wałkiem: nadruk, akcent, rękaw/pasek (wsuwany — przezroczysta taśma mocująca u części zawodników)
    if (pora()) await oddechKroku(); const och = n.nagolenniki, top = z.krawedz?.[1] ?? 9, wsuw = och.model === "wsuwany";
    if (pora()) await oddechKroku(); const pasekY = !z.krawedz ? 9 : och.model === "zRekawem" ? 9 : wsuw ? ((och.wysokoscCm * 10) % 10 < 5 ? top - 0.018 : 9) : top - 0.022;
    if (pora()) await oddechKroku(); U.uNagP.value.set(pasekY > (z.krawedz?.[0] ?? 9) + 0.006 ? pasekY : 9, och.model === "zRekawem" && z.krawedz ? 1 : 0, KOD_NADRUKU[och.nadruk ?? "gladki"], (och.model === "zOpaska" || och.model === "zRzepem") && n.markaOpasek ? 1 : 0);
    if (pora()) await oddechKroku(); U.uNagA.value.set(och.akcent ?? "#ffffff"); if (pora()) await oddechKroku(); U.uPasK.value.set(och.pasek ?? "#d9dde2");
    if (pora()) await oddechKroku(); U.uBrzeg.value = getrZeSkory4k(rig) && !zr ? goraGetra4k(n.getry.wariant, n.getry.gora) : 9;
    if (pora()) await oddechKroku(); if (zr) { if (pora()) await oddechKroku(); U.uWal.value.set(prog - 0.018, prog); /* 2.2.0: wałek schodzi do nogi na samym brzegu */ if (pora()) await oddechKroku(); U.uWalK.value.copy(kolor).multiplyScalar(0.74); } else U.uWal.value.set(9, 9);
    // taśma: na zrolowanym getrze tuż pod wałkiem (trzyma nagolennik mini), inaczej pod kolanem albo przy kostce
    // 1.6.3: opaska (sock tie) / taśma — nad kostką zawsze, pod kolanem z nawyku; przy zrolowanym getrze tuż pod wałkiem
    if (pora()) await oddechKroku(); const op = n.opaski, ust = (V: THREE.Vector4, K: THREE.Color, o: typeof op.kolano, y: number) => { if (!o) { V.set(9, 9, 0, 0); return 1; } V.set(y, y + o.szerCm / 100, o.rodzaj === "opaska" ? 1 : 2, o.koniec); K.set(o.kolor); return o.zwoje; };
    // P20: nadruk marki (opaska — tak, taśma — gładka); tekstura z pamięci podręcznej na markę
    if (pora()) await oddechKroku(); U.uOpLogo.value = teksturaNapisuMarki(n.markaOpasek ?? op?.kolano?.marka ?? op?.kostka.marka ?? null);
    // marka TYLKO na opasce; taśma (także ta trzymająca ochraniacz) zawsze gładka — w kolorze części getra (Przepis 4)
    if (pora()) await oddechKroku(); U.uOpM.value.x = op?.kolano?.rodzaj === "opaska" && op.kolano.marka ? 1 : 0; if (pora()) await oddechKroku(); U.uOpM.value.y = op?.kostka?.rodzaj === "opaska" && op.kostka.marka ? 1 : 0;
    // P20b: wysokości pasów z płytki ochraniacza (silnik: pozycjeOpasek) — z bieżącym progiem zrolowanego getra postaci
    if (pora()) await oddechKroku(); const poz = pozycjeOpasek(n, prog);
    if (pora()) await oddechKroku(); U.uOpZ.value.set(ust(U.uOpN.value, U.uOpNK.value, op?.kolano ?? null, poz.kolano ?? 9), ust(U.uOpK.value, U.uOpKK.value, op?.kostka ?? null, poz.kostka));
    if (pora()) await oddechKroku(); if (ub.sedzia) { if (pora()) await oddechKroku(); U.uNag.value.set(9, 9, 9, 9); if (pora()) await oddechKroku(); U.uNagG.value = 0; if (pora()) await oddechKroku(); U.uNagP.value.set(9, 0, 0, 0); if (pora()) await oddechKroku(); U.uOpK.value.set(9, 9, 0, 0); if (pora()) await oddechKroku(); U.uOpN.value.set(9, 9, 0, 0); if (pora()) await oddechKroku(); U.uOpM.value.x = U.uOpM.value.y = 0; if (pora()) await oddechKroku(); for (const st of sm.children.filter((c) => c.name === "opaskiP20b")) { if (poraP(kL0_)) await oddechKroku(); sm.remove(st); } if (pora()) await oddechKroku(); return; } // 2.2.0: gładki getr sędziego
    if (pora()) await oddechKroku(); (await zalozOpaskiKroki(sm as THREE.SkinnedMesh, U, n, poz, z, (sm.material as THREE.Material).type === "MeshLambertMaterial"));

  }));
}

// ——— P20b: opaska/taśma jako odstająca siatka-pierścień (opaski3d.ts) — materiał rysuje ten sam OPASKA_GLSL z tych samych uniformów ———
/** Materiał pierścienia opasek postaci (uniformy wspólne z getrem — kolor, marka, rzep, zwoje) — opaski3d.materialPierscienia
 *  (2.1.14: ta sama funkcja rysuje frotki na nadgarstkach i opaski bandaży). */
function materialOpasek(U: UniformyGetrow, lekka: boolean): THREE.Material { return materialPierscienia(U, lekka); }
/** Zagęszcza siatkę getra (gładka wypukłość płytki) i zakłada pierścienie opasek/taśmy — SkinnedMesh na szkielecie getra
 *  (dziecko siatki getra: ta sama widoczność i lustro). Wołane przy każdym warstwyPoUtworzeniu — stare pierścienie są zdejmowane. */
function zalozOpaski(sm: THREE.SkinnedMesh, U: UniformyGetrow, n: NonNullable<Ubior["nogi"]>, poz: { kolano: number | null; kostka: number }, z: { od: number; do: number }, lekka: boolean) {
  for (const st of sm.children.filter((c) => c.name === "opaskiP20b") as THREE.SkinnedMesh[]) { sm.remove(st); if (st.geometry.userData.osobista) st.geometry.dispose(); }
  if (!sm.isSkinnedMesh || !sm.skeleton) return;
  const zrodlo = (sm.geometry.userData.zageszczona as THREE.BufferGeometry | undefined) ?? sm.geometry;
  if (!zrodlo.getAttribute("skinIndex")) return;
  const gesty = zageszczonyGetr(zrodlo, zrodlo.userData.zeSkory ? 2 : lekka ? 4 : 5); // G135 cz. 5: getr z powierzchni nogi jest już gęsty (skóra LOD 0)
  // 2.2.0: budowa osoby (te same morfy co skóra) także na zagęszczonym getrze i opasce — bez niej getr odstawał od umięśnionej nogi
  const ud = sm.userData as { wplywyBudowy?: number[] }; if (sm.geometry === zrodlo || !ud.wplywyBudowy) ud.wplywyBudowy = Array.from(sm.morphTargetInfluences ?? []);
  const ksztalt = (m: THREE.SkinnedMesh, g: THREE.BufferGeometry) => { const o = naKsztaltOsoby(g, zrodlo, ud.wplywyBudowy); if (m.geometry !== o && m.geometry?.userData.osobista) m.geometry.dispose(); m.geometry = o; m.morphTargetDictionary = {}; m.morphTargetInfluences = o === g ? [] : [1]; };
  ksztalt(sm, gesty);
  const pasy: PasOpaski[] = [];
  const dodaj = (o: NonNullable<typeof n.opaski.kolano>, y: number, i: 0 | 1) => pasy.push({ y0: y, y1: y + o.szerCm / 100, rodzaj: o.rodzaj === "opaska" ? 1 : 2, zw: o.zwoje, i });
  if (n.opaski.kolano && poz.kolano != null) dodaj(n.opaski.kolano, poz.kolano, 0);
  dodaj(n.opaski.kostka, poz.kostka, 1);
  const geo = geometriaOpasek(gesty, pasy, { od: z.od, do: z.do, g: U.uNagG.value });
  if (!geo) return;
  const r = new THREE.SkinnedMesh(geo, materialOpasek(U, lekka)); r.name = "opaskiP20b"; ksztalt(r, geo);
  r.bind(sm.skeleton, sm.bindMatrix); r.bindMode = sm.bindMode;
  r.frustumCulled = sm.frustumCulled; r.boundingSphere = sm.boundingSphere?.clone() ?? null; r.castShadow = false; r.receiveShadow = sm.receiveShadow;
  r.userData.czesc = "Opaski";
  sm.add(r);
}
/** zalozOpaski w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zalozOpaskiKroki(sm: THREE.SkinnedMesh, U: UniformyGetrow, n: NonNullable<Ubior["nogi"]>, poz: { kolano: number | null; kostka: number }, z: { od: number; do: number }, lekka: boolean) {
  for (const st of sm.children.filter((c) => c.name === "opaskiP20b") as THREE.SkinnedMesh[]) { if (poraP(kL2_)) await oddechKroku();  sm.remove(st); if (poraP(kL1_)) await oddechKroku(); if (st.geometry.userData.osobista) st.geometry.dispose(); }
  if (pora()) await oddechKroku(); if (!sm.isSkinnedMesh || !sm.skeleton) return;
  if (pora()) await oddechKroku(); const zrodlo = (sm.geometry.userData.zageszczona as THREE.BufferGeometry | undefined) ?? sm.geometry;
  if (pora()) await oddechKroku(); if (!zrodlo.getAttribute("skinIndex")) return;
  if (pora()) await oddechKroku(); const gesty = (await zageszczonyGetrKroki(zrodlo, zrodlo.userData.zeSkory ? 2 : lekka ? 4 : 5)); // G135 cz. 5: getr z powierzchni nogi jest już gęsty (skóra LOD 0)
  // 2.2.0: budowa osoby (te same morfy co skóra) także na zagęszczonym getrze i opasce — bez niej getr odstawał od umięśnionej nogi
  if (pora()) await oddechKroku(); const ud = sm.userData as { wplywyBudowy?: number[] }; if (pora()) await oddechKroku(); if (sm.geometry === zrodlo || !ud.wplywyBudowy) ud.wplywyBudowy = Array.from(sm.morphTargetInfluences ?? []);
  if (pora()) await oddechKroku(); const ksztalt = (m: THREE.SkinnedMesh, g: THREE.BufferGeometry) => { const o = naKsztaltOsoby(g, zrodlo, ud.wplywyBudowy); if (m.geometry !== o && m.geometry?.userData.osobista) m.geometry.dispose(); m.geometry = o; m.morphTargetDictionary = {}; m.morphTargetInfluences = o === g ? [] : [1]; };
  if (pora()) await oddechKroku(); ksztalt(sm, gesty);
  if (pora()) await oddechKroku(); const pasy: PasOpaski[] = [];
  if (pora()) await oddechKroku(); const dodaj = (o: NonNullable<typeof n.opaski.kolano>, y: number, i: 0 | 1) => pasy.push({ y0: y, y1: y + o.szerCm / 100, rodzaj: o.rodzaj === "opaska" ? 1 : 2, zw: o.zwoje, i });
  if (pora()) await oddechKroku(); if (n.opaski.kolano && poz.kolano != null) dodaj(n.opaski.kolano, poz.kolano, 0);
  if (pora()) await oddechKroku(); dodaj(n.opaski.kostka, poz.kostka, 1);
  if (pora()) await oddechKroku(); const geo = geometriaOpasek(gesty, pasy, { od: z.od, do: z.do, g: U.uNagG.value });
  if (pora()) await oddechKroku(); if (!geo) return;
  if (pora()) await oddechKroku(); const r = new THREE.SkinnedMesh(geo, materialOpasek(U, lekka)); if (pora()) await oddechKroku(); r.name = "opaskiP20b"; if (pora()) await oddechKroku(); ksztalt(r, geo);
  if (pora()) await oddechKroku(); r.bind(sm.skeleton, sm.bindMatrix); if (pora()) await oddechKroku(); r.bindMode = sm.bindMode;
  if (pora()) await oddechKroku(); r.frustumCulled = sm.frustumCulled; if (pora()) await oddechKroku(); r.boundingSphere = sm.boundingSphere?.clone() ?? null; if (pora()) await oddechKroku(); r.castShadow = false; if (pora()) await oddechKroku(); r.receiveShadow = sm.receiveShadow;
  if (pora()) await oddechKroku(); r.userData.czesc = "Opaski";
  if (pora()) await oddechKroku(); sm.add(r);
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
  if (czapkaNaGlowe(rig, kolor, true)) return; // 2.2.0: kopuła na czaszce i fryzurze TEJ osoby + daszek (niżej — dawna bryła, gdy model nie ma głowy 4K)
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

// ——— 2.1.23 (S3, za zgodą S5): miękkie ochraniacze kolan bramkarza hali i plaży (FIFA Futsal Laws 2025/26 / Beach Soccer Laws 2024/25,
// Przepis 4: „soft, lightweight padded” ochraniacze dozwolone, w kolorze spodenek/spodni albo czarne/białe). Półrękaw z przodu kolana,
// przypięty do kości łydki (kolano = początek kości calf); kierunek liczony w świecie (kolano → stopa), więc nie zależy od osi kości. ———
const matOchrKolan = new Map<string, THREE.MeshStandardMaterial>();
let geoOchrKolan: THREE.BufferGeometry | undefined;
export function ochraniaczeKolan(rig: Rig, kolor: string | null) {
  // 2.2.0: gołe kolana — ochraniacz z powierzchni nogi; na długich spodniach — półcylinder jak dotąd
  let spodnie = false as boolean; rig.korzen.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.userData.czesc === "Spodnie" && o.visible) spodnie = true; });
  const zeSkory = ochraniaczeKolanZeSkory(rig, spodnie ? null : kolor, false); if (!spodnie && zeSkory) { for (const st of ["l", "r"] as const) { const ca = rig.kosci["calf_" + st], x = ca?.getObjectByName("ochraniaczKolana"); if (ca && x) ca.remove(x); } return; }
  for (const st of ["l", "r"] as const) {
    const ca = rig.kosci["calf_" + st], fo = rig.kosci["foot_" + st]; if (!ca || !fo) continue;
    const stary = ca.getObjectByName("ochraniaczKolana"); if (stary) ca.remove(stary);
    if (!kolor) continue;
    let m = matOchrKolan.get(kolor); if (!m) { m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); m.userData.wspolny = true; matOchrKolan.set(kolor, m); }
    // półcylinder 0,11 m wysokości wokół kolana (promień łydki przy kolanie + grubość wyściółki), przód = +Z
    geoOchrKolan ??= new THREE.CylinderGeometry(PROMIEN_LYDKI_KOLANO + 0.016, PROMIEN_LYDKI_KOLANO + 0.014, 0.11, 14, 1, true, -Math.PI * 0.55, Math.PI * 1.1);
    const g = new THREE.Mesh(geoOchrKolan, m); g.name = "ochraniaczKolana"; g.castShadow = true;
    rig.korzen.updateMatrixWorld(true);
    const pK = new THREE.Vector3().setFromMatrixPosition(ca.matrixWorld), pS = new THREE.Vector3().setFromMatrixPosition(fo.matrixWorld);
    const sK = rig.korzen.getWorldScale(new THREE.Vector3()).y || 1;
    const y = pK.clone().sub(pS).normalize(); // oś półrękawa wzdłuż łydki (w górę)
    const przod = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.korzen.getWorldQuaternion(new THREE.Quaternion()));
    const z = przod.sub(y.clone().multiplyScalar(przod.dot(y))).normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize();
    const qW = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const cel = pK.clone().add(y.clone().multiplyScalar(-0.012 * sK)); // środek odrobinę pod osią stawu
    ca.add(g); g.position.copy(ca.worldToLocal(cel));
    g.quaternion.copy(ca.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qW));
    const sC = ca.getWorldScale(new THREE.Vector3()).y || 1; g.scale.setScalar(sK / sC);
  }
}

// ——— 1.19 C: czapka zimowa zawodnika (dzianina, wywinięty otok) — mróz + nawyk z generatora ubioru; przypięta do kości głowy ———
// Sesja 5 (25.12): kopuła z mapy czaszki postaci (wlosy/karty.czapkaZimowaGlowy — ten sam układ głowy portretu co karty włosów
// i opaska), przyczepiana przez przyczepDoGlowy (macierz wiązania skóry, nie bieżąca poza). Dawniej sfera r = 0,106 m na stałej
// wysokości 0,092 m nad kością głowy liczona z BIEŻĄCEJ pozy — na głowie 4K (oczy ~4,7 cm nad kością) otok wypadał na oczach,
// a przy dredach kopuła ginęła w masie włosów (widać było tylko ciemny otok — „opaska na oczach”). Teraz: brzeg ~2 cm nad
// brwiami, kopuła powiększona do bryły fryzury, pasma pod dzianiną dociśnięte (kopia geometrii kart), spod brzegu wychodzą.
const geoCzZ = new Map<string, THREE.BufferGeometry>(), czapkiGlow = new WeakMap<object, Map<string, CzapkaZimowaGlowy>>();
const wlosyPodCzapka = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
function glowaPostaci(rig: Rig): { g: GlowaKart; skora?: THREE.Mesh } {
  let skora: THREE.Mesh | undefined, kosz: THREE.Mesh | undefined;
  rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (!skora && m.userData.czesc === "Skora") skora = m; if (!kosz && m.userData.czesc === "Koszulka") kosz = m; });
  const g4 = skora?.geometry.userData.postac4k ? glowaKart4k(skora, undefined, kosz, wagiTozsamosci(skora)) : null; // agent F: kopuła na czaszce po morfach osoby
  if (g4) return { g: g4, skora };
  const d = daneGlowy(); return { g: { base: d.base, nBaza: d.nBaza, idx: d.idx, nSk: d.grupy[0][1] }, skora };
}
function czapkaNaGlowie(g: GlowaKart, wlosy: THREE.BufferGeometry | undefined, lekka: boolean): { cz: CzapkaZimowaGlowy; geo: THREE.BufferGeometry } {
  const kl = `${wlosy?.uuid ?? "-"}|${lekka ? 0 : 1}`;
  let m = czapkiGlow.get(g.base); if (!m) { m = new Map(); czapkiGlow.set(g.base, m); }
  let cz = m.get(kl); if (!cz) { cz = czapkaZimowaGlowy(g, (wlosy?.getAttribute("position")?.array as Float32Array | undefined) ?? null, lekka ? 0.5 : 1); m.set(kl, cz); }
  const kg = `${kl}|${g.base.length}|${g.base[0]}`;
  let geo = geoCzZ.get(kg);
  if (!geo) {
    geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(cz.base, 3)); geo.setIndex(new THREE.BufferAttribute(cz.idx, 1));
    geo.setAttribute("uv", new THREE.BufferAttribute(cz.uv, 2)); // agent F: UV dzianiny (mapa splotu 4K)
    geo.addGroup(0, cz.nOtok, 1); geo.addGroup(cz.nOtok, cz.idx.length - cz.nOtok, 0); geo.computeVertexNormals(); wspolneNormalne(geo); geo.computeBoundingSphere();
    geo.userData.wspolna = true; geoCzZ.set(kg, geo); if (geoCzZ.size > 40) geoCzZ.delete(geoCzZ.keys().next().value as string);
  }
  return { cz, geo };
}
/** Wierzchołki w tym samym miejscu (szew UV z tyłu, czubek kopuły) — jedna, uśredniona normalna (bez widocznego szwu cieniowania). */
function wspolneNormalne(geo: THREE.BufferGeometry): void {
  const P = geo.getAttribute("position"), N = geo.getAttribute("normal"), grupy = new Map<string, number[]>();
  for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; let g = grupy.get(k); if (!g) grupy.set(k, (g = [])); g.push(i); }
  const n = new THREE.Vector3();
  for (const g of grupy.values()) { if (g.length < 2) continue; n.set(0, 0, 0); for (const i of g) n.x += N.getX(i), n.y += N.getY(i), n.z += N.getZ(i); n.normalize(); for (const i of g) N.setXYZ(i, n.x, n.y, n.z); }
  N.needsUpdate = true;
}
/** Materiał dzianiny czapki zimowej: pełny profil — splot 4K (mapa normalnych i okluzji z postac4k/dzianina4k; otok w prążek,
 *  korpus w oczka); słaby — sam kolor. Otok o ton ciemniejszy (podwójna warstwa w cieniu). */
function materialDzianiny(kolor: string, otok: boolean, lekka: boolean): THREE.Material {
  const kk = `zim${otok ? "O" : ""}|${kolor}|${lekka ? 0 : 1}`; let m = matCzapki.get(kk) as THREE.MeshStandardMaterial | undefined; if (m) return m;
  m = new THREE.MeshStandardMaterial({ color: otok ? new THREE.Color(kolor).multiplyScalar(0.8) : kolor, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  if (!lekka) { const d = mapyDzianiny(zrodlo4k()); m.normalMap = d.normalne; m.normalScale = new THREE.Vector2(1, 1); m.aoMap = d.okluzja; m.aoMapIntensity = 1; }
  m.userData.wspolny = true; matCzapki.set(kk, m); return m;
}
const materialCzapki = (kolor: string): THREE.Material => { let m = matCzapki.get(kolor); if (!m) { m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }); m.userData.wspolny = true; matCzapki.set(kolor, m); } return m; };
/** Margines (rad) nad brzegiem czapki: wierzchołki wyżej są pod dzianiną (ich trójkąty znikają z kopii geometrii kart). */
export const MARGINES_BRZEGU = 0.03;
/** Kopia geometrii kart włosów z pasmami dociśniętymi pod dzianinę (wspólna dla tej samej fryzury i czapki). */
function wlosyPodCzapke(wl: THREE.BufferGeometry, cz: CzapkaZimowaGlowy): THREE.BufferGeometry {
  let m = wlosyPodCzapka.get(wl); if (!m) { m = new Map(); wlosyPodCzapka.set(wl, m); }
  const kl = String(cz.promienie.length) + "|" + cz.base.length + "|" + cz.base[0]; let g = m.get(kl); if (g) return g;
  g = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(wl.attributes)) if (n !== "position") g.setAttribute(n, a);
  const P = Float32Array.from(wl.getAttribute("position").array as ArrayLike<number>), [cx, cy, cz0] = SRODEK_CZASZKI, p = [0, 0, 0];
  // sesja 5 (25.12): wierzchołki NAD brzegiem czapki (elewacja od środka czaszki powyżej brzegCzapki) — ich trójkąty znikają z kopii
  // (dredy, kosmyki i krótkie pasma przebijały dzianinę mimo docisku: grube, odstające karty, różne poziomy szczegółu). Zostaje to,
  // co wychodzi spod brzegu (trójkąt z choć jednym wierzchołkiem pod brzegiem, dociśnięty jak dotąd). Zdjęcie czapki — oryginał.
  const nad = new Uint8Array(P.length / 3);
  for (let i = 0; i < P.length; i += 3) {
    p[0] = P[i]; p[1] = P[i + 1]; p[2] = P[i + 2];
    const qx = P[i] - cx, qy = P[i + 1] - cy, qz = P[i + 2] - cz0, r = Math.hypot(qx, qy, qz);
    if (r > 1e-6 && Math.asin(Math.max(-1, Math.min(1, qy / r))) > brzegCzapki(Math.atan2(qx, qz)) + MARGINES_BRZEGU) nad[i / 3] = 1;
    const lim = limitPodCzapka(cz, p); if (!Number.isFinite(lim)) continue;
    if (r <= lim || r < 1e-6) continue;
    const k = lim / r; P[i] = cx + qx * k; P[i + 1] = cy + qy * k; P[i + 2] = cz0 + qz * k;
  }
  const I = wl.index;
  if (I) { const zost: number[] = []; for (let t = 0; t + 2 < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(nad[a] && nad[b] && nad[c])) zost.push(a, b, c); }
    g.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? Uint32Array.from(zost) : Uint16Array.from(zost), 1)); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.computeBoundingSphere(); g.userData.wspolna = true; m.set(kl, g); return g;
}
/** Zakłada (kolor) albo zdejmuje (null) czapkę zimową zawodnika: dopasowana do czaszki i fryzury, brzeg nad brwiami. */
export function czapkaZimowa3d(rig: Rig, kolor: string | null) { czapkaNaGlowe(rig, kolor, false); }
/** Kopuła czapki z daszkiem: bez wywiniętego otoku zimowej — dolne rzędy (v < 0,25) cofnięte do powierzchni korpusu. Raz na geometrię. */
const kopuly = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function kopulaBezOtoku(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const got = kopuly.get(geo); if (got) return got; const P = geo.getAttribute("position"), UV = geo.getAttribute("uv"), [cx, cy, cz0] = SRODEK_CZASZKI, o = Float32Array.from(P.array as Float32Array), W = new Map<number, number>();
  const r = (i: number) => Math.hypot(P.getX(i) - cx, P.getY(i) - cy, P.getZ(i) - cz0), kol = (i: number) => Math.round(UV.getX(i) * 1000), n = P.count;
  for (let i = 0; i < n; i++) if (UV.getY(i) >= 0.26 && !W.has(kol(i))) W.set(kol(i), r(i)); // pierwszy rząd korpusu w tym kierunku
  for (let i = 0; i < n; i++) { if (UV.getY(i) >= 0.26) continue; const k = W.get(kol(i)); if (k === undefined) continue; const a = r(i), b = Math.min(a, Math.max(k - 0.001, a - 0.009)), s = b / a; o[i * 3] = cx + (P.getX(i) - cx) * s; o[i * 3 + 1] = cy + (P.getY(i) - cy) * s; o[i * 3 + 2] = cz0 + (P.getZ(i) - cz0) * s; }
  const g = geo.clone(); g.setAttribute("position", new THREE.BufferAttribute(o, 3)); g.computeVertexNormals(); wspolneNormalne(g); g.userData.wspolna = true; kopuly.set(geo, g); return g;
}
/** Daszek czapki: łuk od brzegu nad czołem, wysunięty 6,5 cm, lekko opadający ku bokom (układ głowy portretu, S jednostek na metr). */
function geometriaDaszka(cz: CzapkaZimowaGlowy): THREE.BufferGeometry {
  const A = 1.02, NA = 24, NT = 6, [cx, cy, cz0] = SRODEK_CZASZKI, S = DOPAS_S, brzeg = (az: number): [number, number, number] => { let naj = 9, p: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < cz.base.length; i += 3) { const x = cz.base[i] - cx, y = cz.base[i + 1] - cy, z = cz.base[i + 2] - cz0, d = Math.abs(Math.atan2(x, z) - az), e = Math.asin(y / (Math.hypot(x, y, z) || 1)) - brzegCzapki(az), k = d * 3 + Math.abs(e - 0.07); if (k < naj) { naj = k; p = [x + cx, y + cy, z + cz0]; } } return p; };
  const pos: number[] = [], idx: number[] = [], B = Array.from({ length: NA + 1 }, (_, i) => brzeg(-A + (2 * A * i) / NA));
  for (let i = 0; i <= NA; i++) { const u = -1 + (2 * i) / NA, w = Math.sqrt(Math.max(0, 1 - u * u)), dl = 0.066 * S * w, [x, y, z] = B[i]; for (let t = 0; t <= NT; t++) { const q = t / NT; pos.push(x * (1 + 0.03 * q * w), y - (0.013 + 0.02 * u * u) * S * q * w, z - 0.003 * S + dl * q); } }
  for (let i = 0; i < NA; i++) for (let t = 0; t < NT; t++) { const a = i * (NT + 1) + t, b = a + NT + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Czapka z kopuły na głowie osoby: zimowa (dzianina, otok) albo z daszkiem (gładka tkanina). true — założona. */
function czapkaNaGlowe(rig: Rig, kolor: string | null, daszek: boolean): boolean {
  const glowa = rig.kosci.head; if (!glowa) return false;
  for (const n of ["czapkaZimowa", "czapkaBramkarza"]) { const st = glowa.getObjectByName(n); if (st) glowa.remove(st); }
  const wl = rig.korzen.getObjectByName("wlosyKarty") as THREE.Mesh | undefined;
  const oryg = wl?.userData.geoPrzedCzapka as THREE.BufferGeometry | undefined;
  if (wl && oryg) { wl.geometry = oryg; for (const c of wl.children) if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry = oryg; delete wl.userData.geoPrzedCzapka; }
  if (wl) delete wl.userData.podCzapke;
  if (!kolor) return false;
  const { g, skora } = glowaPostaci(rig), lekka = (skora?.material as THREE.Material | undefined)?.type === "MeshLambertMaterial";
  const m = daszek ? materialCzapki(kolor) : materialDzianiny(kolor, false, lekka), mo = daszek ? m : materialDzianiny(kolor, true, lekka);
  const { cz, geo } = czapkaNaGlowie(g, wl?.geometry, lekka);
  const mesh = new THREE.Mesh(daszek ? kopulaBezOtoku(geo) : geo, [m, mo]); mesh.name = daszek ? "czapkaBramkarza" : "czapkaZimowa"; mesh.userData.czesc = "CzapkaZimowa"; mesh.userData.wszystkieLod = true; mesh.castShadow = true;
  if (!przyczepDoGlowy(rig.korzen, skora, mesh, DOPAS_S, DOPAS_T)) return false;
  if (daszek) { const d = new THREE.Mesh(geometriaDaszka(cz), m); d.userData.czesc = "CzapkaZimowa"; d.userData.wszystkieLod = true; d.castShadow = true; mesh.add(d); }
  if (wl) { const pod = wlosyPodCzapke(wl.geometry, cz); wl.userData.geoPrzedCzapka = wl.geometry; wl.geometry = pod; for (const c of wl.children) if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry = pod;
    // sesja 5 (25.12): zmiana gęstości kart z odległości kamery (twarzModelu naLod: zbliżenie — gęstość portretu) też pod czapką
    wl.userData.podCzapke = (g: THREE.BufferGeometry) => wlosyPodCzapke(g, cz); }
  return true;
}

// ——— 2.2.0 UBIÓR: opatrunek po krwawiącej ranie (dane: engine/generatorUbioru/krew, IFAB Przepis 5.3) ———
/** Zakres bandaża (rad, elewacja nad brzegiem czapki): od czoła nad brwiami ~4 cm w górę — na czaszce i fryzurze TEJ osoby. */
const BANDAZ_GLOWY = { od: 0.015, do: 0.4, grub: 0.0008 } as const;
const geoBandazy = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), wlosyBandaz = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
let matBandaza: THREE.MeshStandardMaterial | null = null;
function materialBandaza(): THREE.Material {
  if (matBandaza) return matBandaza;
  const m = new THREE.MeshStandardMaterial({ color: "#f1eee6", roughness: 0.96, metalness: 0, side: THREE.DoubleSide }); m.userData.wspolny = true;
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d"); // zwoje na skos i splot siatki
    if (x) { x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 64); x.strokeStyle = "rgba(120,112,98,.16)"; for (let i = 0; i < 256; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); } for (let j = 0; j < 64; j += 4) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
      x.strokeStyle = "rgba(95,88,76,.5)"; x.lineWidth = 1.5; for (const [a, b] of [[18, 27], [40, 31], [52, 60]]) { x.beginPath(); x.moveTo(0, a); x.bezierCurveTo(90, b, 170, b, 256, a); x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); t.anisotropy = 4; m.map = t; } }
  return (matBandaza = m);
}
/** Pas bandaża z bryły czapki (te same promienie głowy i włosów): rzędy w zakresie, oba brzegi podwinięte do głowy. */
function geometriaBandaza(geo: THREE.BufferGeometry, cz: CzapkaZimowaGlowy): THREE.BufferGeometry {
  const got = geoBandazy.get(geo); if (got) return got;
  const NAZ = 96, R = [[0, -0.004], [0, 0], [0.25, 0.0006], [0.5, 0.0008], [0.75, 0.0006], [1, 0], [1, -0.004]], pos: number[] = [], uv: number[] = [], idx: number[] = [], [cx, cy, cz0] = SRODEK_CZASZKI;
  for (const [t, dr] of R) for (let a = 0; a <= NAZ; a++) { const az = -Math.PI + ((a % NAZ) / NAZ) * 2 * Math.PI, e = brzegCzapki(az) + BANDAZ_GLOWY.od + (BANDAZ_GLOWY.do - BANDAZ_GLOWY.od) * t;
    const d = [Math.cos(e) * Math.sin(az), Math.sin(e), Math.cos(e) * Math.cos(az)], r = limitPodCzapka(cz, [cx + d[0], cy + d[1], cz0 + d[2]]) + 0.0025 + BANDAZ_GLOWY.grub + dr; pos.push(cx + d[0] * r, cy + d[1] * r, cz0 + d[2] * r); uv.push(a / NAZ, t); }
  for (let w = 0; w < R.length - 1; w++) for (let a = 0; a < NAZ; a++) { const i = w * (NAZ + 1) + a, j = i + NAZ + 1; idx.push(i, i + 1, j, i + 1, j + 1, j); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); wspolneNormalne(g); g.computeBoundingSphere(); g.userData.wspolna = true; geoBandazy.set(geo, g); return g;
}
/** Karty włosów dociśnięte bandażem: tylko w jego pasie; nad nim i pod nim fryzura bez zmian. */
function wlosyPodBandaz(wl: THREE.BufferGeometry, cz: CzapkaZimowaGlowy): THREE.BufferGeometry {
  const got = wlosyBandaz.get(wl); if (got) return got;
  const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(wl.attributes)) if (n !== "position") g.setAttribute(n, a);
  const Z = wl.getAttribute("position"), P = new Float32Array(Z.count * 3), [cx, cy, cz0] = SRODEK_CZASZKI;
  for (let i = 0; i < Z.count; i++) { const x = Z.getX(i) - cx, y = Z.getY(i) - cy, z = Z.getZ(i) - cz0, r = Math.hypot(x, y, z) || 1e-6, e = Math.asin(Math.max(-1, Math.min(1, y / r))) - brzegCzapki(Math.atan2(x, z)); let k = 1;
    if (e > BANDAZ_GLOWY.od - 0.1 && e < BANDAZ_GLOWY.do + 0.1) { const lim = limitPodCzapka(cz, [x + cx, y + cy, z + cz0]); if (Number.isFinite(lim) && r > lim) k = lim / r; }
    P[i * 3] = cx + x * k; P[i * 3 + 1] = cy + y * k; P[i * 3 + 2] = cz0 + z * k; }
  if (wl.index) g.setIndex(wl.index); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.computeBoundingSphere(); g.userData.wspolna = true; wlosyBandaz.set(wl, g); return g;
}
/** Opatrunek zawodnika po powrocie na boisko: bandaż wokół głowy (rana głowy) albo plaster na łuku brwiowym; widoczny na każdym planie.
 *  Pod czapką zimową bandaża nie widać — nie jest zakładany. Model bez czaszki 4K — dawny opatrunek (pilkarzModel.opatrunek3d). */
export function opatrunekNaGlowe(rig: Rig | undefined, rodzaj: "opaska" | "plaster" | "tampon" | null): boolean {
  const glowa = rig?.kosci.head; if (!rig || !glowa || !rodzaj || rodzaj === "tampon") return false;
  if (rodzaj === "plaster") { if (plasterNaLuku(rig)) return true; opatrunek3d(rig, rodzaj); return true; }
  if (glowa.getObjectByName("czapkaZimowa") || glowa.getObjectByName("czapkaBramkarza")) return false;
  const { g, skora } = glowaPostaci(rig); if (!skora?.geometry.userData.postac4k) { opatrunek3d(rig, rodzaj); return true; }
  for (const n of ["opatrunek", "opaskaWlosowP21", "opaskaWlosow2110", "opaskaGlowy"]) glowa.getObjectByName(n)?.removeFromParent(); // opaska na włosy schodzi, bandaż w jej miejscu
  const wl = rig.korzen.getObjectByName("wlosyKarty") as THREE.Mesh | undefined, { cz, geo } = czapkaNaGlowie(g, wl?.geometry, false);
  const m = new THREE.Mesh(geometriaBandaza(geo, cz), materialBandaza()); m.name = "opatrunek"; m.userData.czesc = "Opatrunek"; m.userData.wszystkieLod = true; m.castShadow = true;
  if (!przyczepDoGlowy(rig.korzen, skora, m, DOPAS_S, DOPAS_T)) return false;
  if (wl) { const pod = wlosyPodBandaz(wl.geometry, cz); wl.geometry = pod; for (const c of wl.children) if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry = pod; wl.userData.podCzapke = (x: THREE.BufferGeometry) => wlosyPodBandaz(x, cz); }
  return true;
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

// ——— 2.2.0 UBIÓR: piasek plaży na skórze nóg i stroju ———
/** Ilość piasku 0..1 (rośnie z minutą meczu): skóra stóp, goleni i kolan (bielizna3d.GLSL_PIASEK) oraz koszulka i spodenki (tkaniny). */
/** 2.2.0: skarpeta mokra razem z getrem (dawniej w deszczu getr ciemniał, a skarpeta zostawała jasna — wyglądała na inny kolor). */
export function mokreSkarpety(rig: Rig | undefined, mokro: number) {
  rig?.korzen.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.skarpety as { uSkMokre?: { value: number } } | undefined; if (o.userData.czesc === "Skarpety" && u?.uSkMokre) u.uSkMokre.value = mokro; });
}
export function piasekNaPostaci(rig: Rig | undefined, ile: number) {
  if (!rig) return; const st = rig.stroj;
  rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.userData.czesc === "Skora" || m.userData.czesc === "Stopy")) bieliznaWSkorze(m.material as THREE.Material).uPiasek.value = ile; });
  for (const x of [st?.kosz, st?.spod]) if (x) ustawStanStroju(x, { brud: 0.06, bloto: ile * 0.55, mokro: 0, piasek: true });
}
/** 2.2.0 (plaża): elastyczne opaski na stopach — część zawodników (nawyk z DNA: ~22% śródstopie, ~10% także kostka); pięta i palce zawsze
 *  odsłonięte (Beach Soccer Laws, Law 4). Kolor bez wymogu w przepisie: cielisty, biały albo czarny; odsetki — MODEL. */
export function opaskiStop3d(rig: Rig | undefined, o: { id: string; dna?: number; /** H49: wybór gracza — barwa opasek albo null (całkiem boso) */ wybor?: string | null }): number {
  if (!rig?.korzen.userData.boso) return 0; const h = h32(`${o.dna ?? ""}:${o.id}:opaskaStop`), x = h % 100, w = o.wybor === null ? 0 : o.wybor ? 2 : x < 10 ? 2 : x < 32 ? 1 : 0; if (!w) return 0;
  const c = new THREE.Color(o.wybor ?? ["#d8b591", "#f1efe8", "#1b1b1d"][(h >>> 8) % 3]);
  rig.korzen.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Stopy") bieliznaWSkorze(m.material as THREE.Material).uOpStop.value.set(c.r, c.g, c.b, w); });
  return w;
}
