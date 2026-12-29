// Światło i obraz sceny meczu 3D wg pory dnia, pogody i dyscypliny — jedno miejsce liczb (grafika 4K, etap 1). Scena: MeczGrany3D,
// podgląd postaci w tym samym świetle: scripts/grafika4k/studio.tsx. Proporcje jak w transmisji: w słońcu cień ok. 1,5 przysłony ciemniejszy
// od światła, nocą cztery jupitery i ciemna misa stadionu. Wartości oznaczone MODEL dobrane na buforze HDR (scripts/grafika4k/krzywa.py).
import * as THREE from "three";
import { uStopy } from "../three/tv/cienStop";
import { swiatla, type SwiatlaSceny } from "../three/stadion3d";

export type PogodaObrazu = "slonce" | "deszcz" | "snieg" | "mgla";
/** Obraz kadru (three/tv/kompozytorTV): ekspozycja, nasycenie po krzywej, mnożnik barw przed krzywą, winieta, próg blasku (jasność po
 *  ekspozycji) i jego siła. MODEL. */
export interface ObrazKadru { ekspozycja: number; nasycenie: number; ton: [number, number, number]; winieta: number; prog: number; blask: number; /** przysłona automatyczna: ln jasności kadru kamery TV (przed ekspozycją) */ klucz: number }
export type RodzajObrazu = "dzien" | "zlota" | "noc" | "snieg" | "deszcz" | "mgla" | "futsal" | "plaza";
export const OBRAZ: Record<RodzajObrazu, ObrazKadru> = {
  dzien: { ekspozycja: 1.37, nasycenie: 1.02, ton: [1.01, 1, 0.98], winieta: 0.12, prog: 1.7, blask: 0.1, klucz: -1.98 },
  zlota: { ekspozycja: 1.5, nasycenie: 1.02, ton: [1.03, 1, 0.95], winieta: 0.16, prog: 1.6, blask: 0.13, klucz: -2.1 },
  noc: { ekspozycja: 1.45, nasycenie: 1, ton: [1, 1, 1], winieta: 0.26, prog: 1.9, blask: 0.17, klucz: -2.25 },
  snieg: { ekspozycja: 1.3, nasycenie: 0.94, ton: [0.99, 1, 1.02], winieta: 0.1, prog: 1.9, blask: 0.08, klucz: -2.0 },
  deszcz: { ekspozycja: 1.5, nasycenie: 0.94, ton: [0.98, 1, 1.02], winieta: 0.18, prog: 1.6, blask: 0.13, klucz: -2.25 },
  mgla: { ekspozycja: 1.35, nasycenie: 0.9, ton: [1, 1, 1.01], winieta: 0.14, prog: 1.8, blask: 0.12, klucz: -1.9 },
  futsal: { ekspozycja: 1.0, nasycenie: 1, ton: [1, 1, 0.99], winieta: 0.1, prog: 1.9, blask: 0.08, klucz: -1.0 },
  plaza: { ekspozycja: 1.05, nasycenie: 1, ton: [1, 1, 0.98], winieta: 0.1, prog: 1.9, blask: 0.08, klucz: -0.8 },
};
/** Słońce dnia (cel 0, 0, 0): ok. 36° nad horyzontem, od strony kamery TV — cień trybuny głównej na bliższej części murawy, zawodnicy
 *  oświetleni z boku (decyzja gracza 25.12). */
const SLONCE_DNIA: [number, number, number] = [92, 95, 93];
/** Światła: słońce, półkula nieba, mapa nieba (HDRI). MODEL. */
const MOC = {
  dzien: { slonce: 3.7, niebo: 0.5, hdri: 0.36 }, zlota: { slonce: 3.1, niebo: 0.4, hdri: 0.32 }, snieg: { slonce: 0.75, niebo: 0.95, hdri: 0.5 }, deszcz: { slonce: 0.55, niebo: 0.62, hdri: 0.5 },
  mgla: { slonce: 0.5, niebo: 0.75, hdri: 0.5 }, noc: { slonce: 0, niebo: 0.06, hdri: 0.17 },
} as const;
/** Trawa nocą wobec dnia (barwa liniowa): pod jupiterami trawa jest wyraźnie ciemniejsza od skóry i strojów, oliwkowa. MODEL. */
const ODCIEN_MURAWY_NOCA = [0.64, 0.61, 0.34] as const;
/** Jupitery nocą: ok. 5600 K (UEFA Stadium Lighting Guide: 4200–6200 K), cztery kierunki. MODEL. */
const JUPITERY = { moc: 3.85, barwa: 0xfff4ea };

export interface SwiatloMeczu { sw: SwiatlaSceny; rodzaj: RodzajObrazu; obraz: ObrazKadru; /** poziomy kierunek ku słońcu (zbliżenie: słońce za kamerą) */ slonceKier?: [number, number]; /** natężenie mapy nieba */ hdri: number }
export interface OpcjeSwiatla { noc: boolean; wieczor: boolean; pogoda?: PogodaObrazu; lekka: boolean; dyscyplina?: "futsal" | "plaza"; /** plan pogody (plaża: prawdziwe położenie słońca) */ plan?: { wysSt: number; slonce: { kier: THREE.Vector3 } } | null }

/** Zakłada światła sceny meczu, tło i mgłę, ustawia ekspozycję. */
export function swiatloMeczu(scena: THREE.Scene, renderer: { toneMappingExposure: number }, o: OpcjeSwiatla): SwiatloMeczu {
  const { noc, wieczor, pogoda, dyscyplina: dys } = o, opad = pogoda === "snieg" || pogoda === "deszcz" ? pogoda : null;
  const rodzaj: RodzajObrazu = dys ?? (noc ? "noc" : opad ?? (pogoda === "mgla" ? "mgla" : wieczor ? "zlota" : "dzien")), obraz = OBRAZ[rodzaj];
  const sw = swiatla(scena, noc, pogoda === "mgla", o.lekka, wieczor, opad); renderer.toneMappingExposure = obraz.ekspozycja; let hdri = noc ? 0.25 : 0.4;
  if (!dys) {
    const M = MOC[rodzaj as keyof typeof MOC]; hdri = M.hdri; sw.hemi.intensity = M.niebo; if (sw.slonce) sw.slonce.intensity = M.slonce;
    if (rodzaj === "dzien") { sw.slonce.position.set(...SLONCE_DNIA); sw.slonce.color.set(0xfff0d8); sw.hemi.color.set(0xc9daf6); sw.hemi.groundColor.set(0x5f6d40); sw.slonce.shadow.intensity = 0.9; } // cień dachu trybuny głównej na bliższej części murawy (decyzja użytkownika 25.12) — czytelny, nie czarny; niebo niebieskie: cień chłodniejszy od słońca
    else if (rodzaj === "zlota") { sw.hemi.color.set(0xb9c4e6); sw.hemi.groundColor.set(0x40402a); sw.slonce.shadow.intensity = 1; }
    else if (rodzaj === "snieg") { sw.slonce.color.set(0xe6ecf5); sw.hemi.color.set(0xdfe7f2); scena.background = new THREE.Color(0xc9d0d8); }
    else if (rodzaj === "deszcz" && !(scena.fog instanceof THREE.Fog)) scena.fog = new THREE.Fog(0x9aa3ad, 140, 420);
    else if (rodzaj === "mgla") scena.fog = new THREE.Fog(0xb4bcc2, 50, 340); // mecz rozgrywany (sędzia widzi obie bramki): z kamery TV gra czytelna, trybuna naprzeciw w mlecznej mgle
  } else if (dys === "plaza" && sw.slonce && o.plan && !noc && o.plan.wysSt > 5) { // słońce z daty i godziny meczu, bezchmurne niebo nad jasnym piaskiem
    sw.slonce.position.copy(sw.slonce.target.position).addScaledVector(o.plan.slonce.kier, 110); sw.hemi.intensity *= 0.6; sw.slonce.intensity *= 1.2;
  } else if (dys === "futsal") { sw.hemi.intensity = 0; if (sw.slonce) { sw.slonce.intensity = 0; sw.slonce.castShadow = false; } for (const sp of sw.spoty) sp.intensity = 0; } // tylko światło hali (oprawy obiektu)
  { const [r, g, b] = rodzaj === "noc" ? ODCIEN_MURAWY_NOCA : [1, 1, 1]; uStopy.uOdcienMur.value.setRGB(r, g, b); }
  if (noc) {
    scena.background = new THREE.Color(0x020306); if (scena.fog instanceof THREE.Fog) scena.fog.color.set(0x05070b); if (dys !== "futsal" && dys) sw.hemi.intensity *= 0.1;
    if (sw.slonce) { sw.slonce.intensity = dys ? 0.55 : 0; sw.slonce.color.set(0xfff3e2); }
    for (const sp of sw.spoty) { if (dys === "futsal") break; sp.intensity *= dys ? 3.9 : JUPITERY.moc; sp.color.set(JUPITERY.barwa); sp.decay = 1.6; sp.distance = 260; sp.angle = 0.62; sp.penumbra = 0.9;
      sp.target.position.set(Math.sign(sp.position.x) * 14, 0, Math.sign(sp.position.z) * 6); sp.target.updateMatrixWorld(); sp.shadow.bias = -0.0002; sp.shadow.intensity = 0.92; }
  }
  sw.slonce?.updateMatrixWorld(); let slonceKier: [number, number] | undefined; if (!noc && sw.slonce) { const p = sw.slonce.position, L = Math.hypot(p.x, p.z) || 1; slonceKier = [p.x / L, p.z / L]; }
  return { sw, rodzaj, obraz, slonceKier, hdri };
}
