// Linia włosów i boki postaci 4K jako MASKA Z ZANIKANIEM wypalona w Blenderze (sesja 5): gęste pojedyncze włoski przy skórze
// (scripts/postac4k/liniaWlosow/wypiek.py — korzenie na skórze 4K, Cycles) → mapa pokrycia skóry włoskami w mapie kątowej głowy
// (X = |azymut|/180°, Y = elewacja EL0…EL1 względem środka głowy portretu). Shader skóry 4K (twarzModelu GLSL_TWARZ, #define LINIA_W;
// lustro TSL: portyPostaci.twarz) nakłada ją zamiast proceduralnej farby: łuk przez czoło, róg skroni, pion przed uchem, bokobrody,
// stopniowane boki z prześwitem skóry, miękki brzeg. Profil słaby (Lambert) jej nie dostaje (bez kosztu).
// Koszt: 1 tekstura R8 1024×512 z mipmapami (~0,7 MB GPU, wspólna dla wszystkich postaci z tą fryzurą), dane ~180 KB (WebP 131 KB w base64) ładowane
// leniwie przy pierwszej takiej postaci; 2 odczyty tekstury na piksel skóry głowy.
import * as THREE from "three";

/** Fryzury z wypaloną maską (wypiek.py: LINIA). */
const FRYZURY = new Set(["undercut"]);
export const EL_LINII_WLOSOW: readonly [number, number] = [-56, 52]; // = liniaWlosowDane.LINIA_WLOSOW_EL (sprawdza tester jakosc4k)
const SZ = 1024, WYS = 512;

export interface MaskaLiniiWlosow { tex: THREE.DataTexture; gotowa: { value: number } }
const maski = new Map<string, MaskaLiniiWlosow>();

/** Maska linii włosów dla fryzury (null — fryzura bez maski albo środowisko bez DOM). `gotowa.value` = 1 po wczytaniu danych
 *  (do tego czasu shader zostaje przy dawnej farbie — bez klatek z „łysymi” bokami). */
export function maskaLiniiWlosow(fryzura3d: string | null | undefined): MaskaLiniiWlosow | null {
  if (!fryzura3d || !FRYZURY.has(fryzura3d) || typeof document === "undefined" || typeof Image === "undefined") return null;
  const z = maski.get(fryzura3d); if (z) return z;
  const tex = new THREE.DataTexture(new Uint8Array(SZ * WYS), SZ, WYS, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace; tex.name = "liniaWlosow_" + fryzura3d;
  const m: MaskaLiniiWlosow = { tex, gotowa: { value: 0 } }; maski.set(fryzura3d, m);
  void import("../zasoby/liniaWlosowDane").then(async (d) => {
    const url = (d as unknown as Record<string, string>)["LINIA_WLOSOW_" + fryzura3d.toUpperCase()]; if (!url) return;
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement("canvas"); c.width = SZ; c.height = WYS; const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return;
    g.drawImage(img, 0, 0, SZ, WYS); const px = g.getImageData(0, 0, SZ, WYS).data, dane = tex.image.data as Uint8Array;
    // obraz: wiersz 0 = EL1 (góra); tekstura: wiersz 0 = v 0 = EL0
    for (let y = 0; y < WYS; y++) { const zr = (WYS - 1 - y) * SZ * 4, dc = y * SZ; for (let x = 0; x < SZ; x++) dane[dc + x] = px[zr + x * 4]; }
    tex.needsUpdate = true; m.gotowa.value = 1;
  }).catch(() => undefined);
  return m;
}
