// Mapa otoczenia (odbicia strojów, piłki, band; oświetlenie otoczenia PBR) z prawdziwego nieba HDRI — Poly Haven, CC0.
// Zastępuje RoomEnvironment (pokój studyjny: odbicia wnętrza, białe panele) w scenie na otwartym stadionie.
// Dane: zasoby/niebaHdriDane.ts (generator scripts/generatory/niebaHdri.py), ładowane leniwie — nie obciążają startu gry.
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

export type NieboHdri = "dzien" | "pochmurno" | "zmierzch" | "noc";

/** Dobór nieba do pory i pogody meczu (deszcz, śnieg, mgła → pełne zachmurzenie). */
export function nieboDlaMeczu(noc: boolean, wieczor: boolean, pogoda?: string | null): NieboHdri {
  if (noc) return "noc";
  if (wieczor) return "zmierzch";
  return pogoda === "deszcz" || pogoda === "snieg" || pogoda === "mgla" || pogoda === "pochmurno" ? "pochmurno" : "dzien";
}

/** Mnożnik environmentIntensity względem RoomEnvironment: niebo znormalizowane w generatorze (natężenie górnej półkuli = π);
 *  1,4 → ta sama jasność murawy co dotąd (W1, MeczGrany3D: dzień L 0,52 / nas. 0,72, noc L 0,46 / 0,66 wobec 0,51 / 0,72 i 0,47 / 0,65). */
export const SILA_HDRI = 1.4;

const pamiec = new WeakMap<THREE.WebGLRenderer, Map<NieboHdri, Promise<THREE.Texture>>>();

/** Tekstura PMREM nieba (pamiętana per renderer). Przy błędzie — odrzucona obietnica (wołający zostaje przy dotychczasowej mapie). */
export function otoczenieHdri(renderer: THREE.WebGLRenderer, niebo: NieboHdri): Promise<THREE.Texture> {
  let m = pamiec.get(renderer); if (!m) pamiec.set(renderer, (m = new Map()));
  const jest = m.get(niebo); if (jest) return jest;
  const p = import("./niebaHdriDane").then(({ NIEBA_HDRI }) => {
    const bin = atob(NIEBA_HDRI[niebo]), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    const l = new RGBELoader(); l.setDataType(THREE.HalfFloatType);
    const d = l.parse(b.buffer) as unknown as { width: number; height: number; data: Uint16Array<ArrayBuffer>; type: THREE.TextureDataType };
    const tx = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
    tx.mapping = THREE.EquirectangularReflectionMapping; tx.colorSpace = THREE.LinearSRGBColorSpace;
    tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = false; tx.flipY = true; tx.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer); const wynik = pm.fromEquirectangular(tx).texture; pm.dispose(); tx.dispose();
    return wynik;
  });
  p.catch(() => m!.delete(niebo));
  m.set(niebo, p); return p;
}
