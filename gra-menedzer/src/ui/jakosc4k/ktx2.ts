// FUNDAMENT 4K — tekstury PLIKOWE skompresowane w GPU: KTX2 / Basis Universal (ASTC na iPhonie i nowych Androidach, BC7 na
// komputerze, ETC na starszych) — 4–8× mniej pamięci GPU niż PNG/WebP po dekodowaniu (4096² RGBA z mipmapami ≈ 85 MB, ASTC ≈ 21 MB).
//   const t = await ladujTeksture({ ktx2: "3d/tekstury/murawa-4k.ktx2", zapas: "3d/tekstury/murawa-2k.webp" }, renderer, { scena: "mecz" });
// Transkoder (basis_transcoder.js + .wasm, ~0,6 MB) NIE jest w repozytorium ani w paczce startowej: build-strona.mjs kopiuje go
// z node_modules/three/examples/jsm/libs/basis do 3d/basis/ (poza sw.js — pobierany leniwie, przy pierwszej teksturze KTX2).
// Zapas (fallback): brak WebAssembly, brak pliku, błąd transkodowania, profil „słaby” (oszczędzamy 0,6 MB pobrania) → zwykły obraz.
// Jeden KTX2Loader na sesję (three ostrzega przy wielu instancjach); zwolnijKtx2() przy zamknięciu grafiki 3D.
import * as THREE from "three";
import type { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { BAJTY_FORMATU } from "./budzet";
import { profilAktywny } from "./profil";
import { anizotropia4k, dostosujTeksture, zarejestrujTeksture } from "./tekstury3d";

export const SCIEZKA_TRANSKODERA = "3d/basis/";
export interface ZrodloTekstury { /** plik .ktx2 (opcjonalny) */ ktx2?: string; /** zwykły obraz (PNG/WebP/JPEG) — zawsze wymagany jako zapas */ zapas: string }

let _ladowarka: Promise<KTX2Loader | null> | null = null;
let _wsparcie = true;
/** Czy KTX2 ma sens na tym urządzeniu (WebAssembly, profil nie „słaby”). */
export function ktx2Mozliwe(): boolean {
  return _wsparcie && typeof WebAssembly !== "undefined" && profilAktywny().profil !== "slaby";
}
function ladowarka(renderer: THREE.WebGLRenderer): Promise<KTX2Loader | null> {
  return (_ladowarka ??= (async () => {
    try {
      const { KTX2Loader } = await import("three/examples/jsm/loaders/KTX2Loader.js");
      const l = new KTX2Loader().setTranscoderPath(SCIEZKA_TRANSKODERA);
      const r = renderer as unknown as { isWebGPURenderer?: boolean };
      if (r.isWebGPURenderer) await l.detectSupportAsync(renderer as never); else l.detectSupport(renderer);
      return l;
    } catch (e) { console.warn("[4k] KTX2 niedostępne — zwykłe obrazy", e); _wsparcie = false; return null; }
  })());
}

/** Format GPU po transkodowaniu → bajty/piksel (szacunek budżetu). */
function bajtyNaPiksel(t: THREE.CompressedTexture): number {
  const f = t.format as number;
  if ([THREE.RGBA_ASTC_4x4_Format].includes(f as never)) return BAJTY_FORMATU.astc;
  if ([THREE.RGBA_BPTC_Format].includes(f as never)) return BAJTY_FORMATU.bc7;
  if ([THREE.RGBA_ETC2_EAC_Format].includes(f as never)) return BAJTY_FORMATU.etc2;
  if ([THREE.RGB_ETC1_Format, THREE.RGB_ETC2_Format, THREE.RGB_S3TC_DXT1_Format, THREE.RGB_PVRTC_4BPPV1_Format].includes(f as never)) return BAJTY_FORMATU.etc1;
  return BAJTY_FORMATU.rgba;
}

/** Tekstura plikowa: KTX2 gdy możliwe, inaczej (i przy każdym błędzie) zapasowy obraz. Zawsze z anizotropią i budżetem profilu. */
export async function ladujTeksture(z: ZrodloTekstury, renderer: THREE.WebGLRenderer, o: { scena?: string; srgb?: boolean; nazwa?: string } = {}): Promise<THREE.Texture> {
  const nazwa = o.nazwa ?? (z.ktx2 ?? z.zapas).split("/").pop() ?? "tekstura";
  if (z.ktx2 && ktx2Mozliwe()) {
    const l = await ladowarka(renderer);
    if (l) {
      try {
        const t = await l.loadAsync(z.ktx2) as THREE.CompressedTexture;
        if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = anizotropia4k(renderer); // mipmapy są w pliku KTX2 (bez generowania w GPU)
        const m = (t.mipmaps ?? []) as { width: number; height: number }[]; const w = m[0]?.width ?? (t.image as { width: number }).width, h = m[0]?.height ?? (t.image as { height: number }).height;
        const b = Math.ceil(w * h * bajtyNaPiksel(t) * (m.length > 1 ? 4 / 3 : 1));
        t.name = nazwa; return zarejestrujTeksture(t, { nazwa, scena: o.scena, bajty: b });
      } catch (e) { console.warn("[4k] KTX2 — zapasowy obraz", z.ktx2, e); }
    }
  }
  const t = await new THREE.TextureLoader().loadAsync(z.zapas);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.name = nazwa; return dostosujTeksture(t, renderer, { nazwa, scena: o.scena });
}

export function zwolnijKtx2() { void _ladowarka?.then((l) => l?.dispose()); _ladowarka = null; }
