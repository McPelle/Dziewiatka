// Linia włosów i boki postaci 4K jako MASKA Z ZANIKANIEM wypalona w Blenderze (sesja 5): gęste pojedyncze włoski przy skórze
// (scripts/postac4k/liniaWlosow/wypiek.py — korzenie na skórze 4K, Cycles) → mapa pokrycia skóry włoskami w mapie kątowej głowy
// (X = |azymut|/180°, Y = elewacja EL0…EL1 względem środka głowy portretu). Shader skóry 4K (twarzModelu GLSL_TWARZ, #define LINIA_W;
// lustro TSL: portyPostaci.twarz) nakłada ją zamiast proceduralnej farby: łuk przez czoło, róg skroni, pion przed uchem, bokobrody,
// stopniowane boki z prześwitem skóry, miękki brzeg. Od JL1 także na profilu słabym (jedna twarz na każdym poziomie), w połowie boku.
// Tura 2: wszystkie krótkie fryzury w JEDNEJ teksturze RGBA 1024×512 (kanał na fryzurę: R undercut, G krótkie, B krótkie boki,
// A maszynka/ogolona i fryzury tylko malowane) — ~2,8 MB GPU z mipmapami łącznie, wspólna dla wszystkich postaci; dane (jeden obraz
// w skali szarości, maski jedna pod drugą) ładowane leniwie przy pierwszej takiej postaci; 2 odczyty tekstury na piksel skóry głowy.
import { dlugoscKrotkiej, fryzKrotka, jestKrotka, progiGory } from "../wlosy/fryzKrotka";
import * as THREE from "three";
import type { ParametryTwarzy } from "../twarzParametry";
import { profilAktywny } from "../../jakosc4k/profil";

export const EL_LINII_WLOSOW: readonly [number, number] = [-56, 52]; // = liniaWlosowDane.LINIA_WLOSOW_EL (sprawdza tester jakosc4k)
/** Kanał atlasu dla fryzury (kolejność = pakuj.py KANALY) i strefa kart fryzury (wypiek.py STYLE.karty: el0, el1 [°], |u.x|0, |u.x|1). */
const KANAL: Record<string, { k: number; kart: [number, number, number, number] | null }> = {
  undercut: { k: 0, kart: [17, 27, 0.56, 0.7] }, krotkie: { k: 1, kart: [10, 24, 0.66, 0.82] }, boki: { k: 2, kart: [10, 28, 0.66, 0.86] }, maszynka: { k: 3, kart: null },
};
/** Fryzury bez własnego kanału: farba jak przy podobnej długości boków; warkoczyki — skóra z cieniem włosów między rzędami. */
const JAK: Record<string, string> = { kreconeM: "boki", zaczes: "krotkie", przedzialek: "krotkie", grzywka: "krotkie", warkoczyki: "maszynka" };

export interface MaskaLiniiWlosow { tex: THREE.DataTexture; gotowa: { value: number }; kanal: THREE.Vector4; kart: THREE.Vector4; /** cieniowanie karku: wysokość [rad], od której boki mają pełną długość (fryzKrotka.cien); 9 — bez cieniowania */ cien: number }
let wspolna: { tex: THREE.DataTexture; gotowa: { value: number } } | null = null;

/** Fryzura → kanał maski (null — fryzura bez maski: dłuższe, z objętością). Fryzury tylko malowane (maszynka, ogolona, łysienie)
 *  dostają maskę maszynki; ogolona i bardzo krótkie — słabiej (cień włosów). */
export function kanalFryzury(p: Pick<ParametryTwarzy, "fryzura3d" | "fryzura" | "dlugosc">): { k: number; waga: number; kart: [number, number, number, number] | null } | null {
  const s = p.fryzura3d ?? "maszynka", e = KANAL[JAK[s] ?? s]; if (!e) return null;
  return { k: e.k, waga: s === "warkoczyki" ? 0.4 /* przedziałki między rzędami: skóra z cieniem włosów */ : !p.fryzura3d && (p.fryzura === 3 || p.dlugosc < 0.3) ? 0.35 : 1, kart: e.kart };
}

/** Maska linii włosów dla osoby (null — fryzura bez maski albo środowisko bez DOM). `gotowa.value` = 1 po wczytaniu danych
 *  (do tego czasu shader zostaje przy dawnej farbie — bez klatek z „łysymi” bokami). */
export function maskaLiniiWlosow(p: Pick<ParametryTwarzy, "fryzura3d" | "fryzura" | "dlugosc" | "ziarno">): MaskaLiniiWlosow | null {
  const kf = kanalFryzury(p); if (!kf || typeof document === "undefined" || typeof Image === "undefined") return null;
  const kanal = new THREE.Vector4(0, 0, 0, 0); kanal.setComponent(kf.k, kf.waga); // (Vector4() ma w = 1 — kanał maszynki dodawał się do każdej fryzury)
  const F = jestKrotka(p.fryzura3d) ? fryzKrotka(p.fryzura3d!, p.ziarno, dlugoscKrotkiej(p)) : null, fk = F ? (F.bok > 0.009 ? ([F.cien - 0.27, F.cien + 0.05, 2, 3] as const) /* boki dłuższe niż 9 mm też zasłaniają skórę: farba pod nimi jak głąb włosów, nie szary prześwit */ : progiGory(F)) : null; // krótkie i średnie: ciemniejsza farba tylko pod długą górą (te same progi co długość włosa)
  const kart = fk ? new THREE.Vector4(fk[0] * 57.3 + 4, fk[1] * 57.3, fk[2], fk[3]) : kf.kart ? new THREE.Vector4(...kf.kart) : new THREE.Vector4(200, 201, 2, 3); // bez kart: strefa poza mapą
  if (!wspolna) {
    /* „Słaby”: połowa boku (0,7 mm na piksel) — z maski bierze się gęstość włosów w paśmie ok. 1 cm, same włoski są z kafla */ const po = profilAktywny().profil === "slaby" ? 2 : 1, SZ = 1024 / po, WYS = 512 / po;
    const tex = new THREE.DataTexture(new Uint8Array(SZ * WYS * 4), SZ, WYS, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace; tex.name = "liniaWlosow";
    const w = (wspolna = { tex, gotowa: { value: 0 } });
    void import("../zasoby/liniaWlosowDane").then(async (d) => {
      const n = d.LINIA_WLOSOW_FRYZURY.length, img = new Image(); img.src = d.LINIA_WLOSOW_ATLAS; await img.decode();
      const c = document.createElement("canvas"); c.width = SZ; c.height = WYS * n; const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return; g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, SZ, WYS * n); const px = g.getImageData(0, 0, SZ, WYS * n).data, dane = tex.image.data as Uint8Array;
      // obraz: maska i (kanał i) w pasie wierszy i·WYS…, wiersz 0 pasa = EL1 (góra); tekstura: wiersz 0 = v 0 = EL0
      for (let i = 0; i < Math.min(4, n); i++) for (let y = 0; y < WYS; y++) {
        const zr = ((i + 1) * WYS - 1 - y) * SZ * 4, dc = y * SZ * 4 + i; for (let x = 0; x < SZ; x++) dane[dc + x * 4] = px[zr + x * 4];
      }
      tex.needsUpdate = true; w.gotowa.value = 1;
    }).catch(() => undefined);
  }
  return { tex: wspolna.tex, gotowa: wspolna.gotowa, kanal, kart, cien: F && F.prog < 0.5 ? Math.min(F.cien, 0.02) : 9 /* podgolone boki i tył (undercut) mają jedną długość aż do karku */ };
}
