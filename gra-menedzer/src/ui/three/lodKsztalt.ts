import * as THREE from "three";
import { ustawLod } from "./pilkarzModel";
import { wypalonaSzybko } from "../mecz2/silnik/obraz/szybkieWczytanie";
import { normalneOsoby } from "./twarzMeczu/ksztaltTwarzy4k";
import { mimikaNaKarcie } from "./twarzMeczu/mimikaGlowy";
import { naSrednim } from "./sredniPamiec";

/** 2.1.26 — kształt osoby (budowa ciała, twarz, wiek) wpisany raz w pozycje siatek planu średniego i dalekiego (SkoraLod, StrojLod).
 *  Każda postać ma własną geometrię tych siatek (kolory wierzchołków), a three trzyma osobną teksturę 81 morfów na KAŻDĄ geometrię:
 *  przy 26–68 osobach 100–180 MB pamięci karty i tyle samo w pamięci strony, choć dane morfów są te same (zgłoszenie gracza 25.12:
 *  Safari na iPhonie zamykało mecz 3D). Wagi są stałe dla osoby, a mimika działa tylko na pełnym modelu (haczyk twarzy jest na
 *  siatce planu bliskiego), więc obraz się nie zmienia; w trójkątach planu dalekiego nie ma też liczenia 81 morfów na klatkę.
 *  Ten sam wzór co dzieckoLod.dopisz. Wołać po złożeniu postaci (twarz i sylwetka nałożone). Wielokrotne wywołanie nic nie robi. */
export function wypalKsztaltLod(g: THREE.Object3D): number { return wypalKsztalt(g, (cz) => cz === "SkoraLod" || cz === "StrojLod"); }

/** 2.1.27 (koordynator: GPU szczyt 647 MB, tekstury morfów ~98 MB) — kształt osoby wpisany także w siatki planu BLISKIEGO, których
 *  kształt nie zmienia się w meczu (strój, buty, dłonie, stopy): tekstura 81 morfów jest jedna na geometrię (te same dla 26 osób),
 *  ale wierzchołki × 81 × 16 B (buty 10 184 w. → 8192 × 2 × 81 RGBA32F = 21 MB) — wypalone pozycje to wierzchołki × 12 B na osobę.
 *  Głowa zostaje z morfami (mimika twarzy, linia włosów, oczy: twarzModelu / twarzZywa). Wzór S7: wyglad3d2110.wypalMorfyOpaski. */
export const WYPALANE_BLISKO = new Set(["Koszulka", "Spodenki", "Spodnie", "Buty", "Korki", "KolnierzButa", "Sznurowki", "Lajkry", "Skarpety", "Przedramie", "Dlonie", "NadgarstekRekawic", "Stopy", "KolnierzOdziezy", "Napis"]);
export function wypalKsztaltBlisko(g: THREE.Object3D): number { if (g.userData.lodDziecka) return 0; lekkaGlowa(g); return wypalKsztalt(g, (cz) => WYPALANE_BLISKO.has(cz)); }
/** 2.3.0, tylko „Średni” w nowym meczu: kształt głowy osoby leży przy jej siatce, a na karcie zostaje wspólna tablica samej mimiki (twarzMeczu/mimikaGlowy) — bez tekstury 101 kształtów głowy (18,9 MB). Obraz ten sam. */
function lekkaGlowa(g: THREE.Object3D): void { const G = globalThis as { __mecz3dTrwa?: boolean; __pelnaGlowa?: boolean }; if (!G.__mecz3dTrwa || G.__pelnaGlowa || !naSrednim()) return; g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Skora" && m.userData.lod === undefined) mimikaNaKarcie(m, wypalona); }); }

/** Kopia geometrii z kształtem osoby wpisanym w pozycje (bez morfów); reszta atrybutów wspólna. */
const wypalona = wypalonaSzybko;
function wypalonaDawna(geo: THREE.BufferGeometry, mp: (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[], wagi: readonly number[]): THREE.BufferGeometry {
  const P = geo.getAttribute("position"), n = P.count, d = new Float32Array(n * 3), rel = geo.morphTargetsRelative; let suma = 0;
  for (let i = 0; i < n; i++) { d[i * 3] = P.getX(i); d[i * 3 + 1] = P.getY(i); d[i * 3 + 2] = P.getZ(i); }
  for (let j = 0; j < mp.length; j++) {
    const w = wagi[j] ?? 0, a = mp[j]; if (Math.abs(w) < 1e-5) continue; suma += w;
    for (let i = 0; i < n; i++) { d[i * 3] += w * a.getX(i); d[i * 3 + 1] += w * a.getY(i); d[i * 3 + 2] += w * a.getZ(i); }
  }
  if (!rel && suma) for (let i = 0; i < n; i++) { d[i * 3] -= suma * P.getX(i); d[i * 3 + 1] -= suma * P.getY(i); d[i * 3 + 2] -= suma * P.getZ(i); }
  const h = new THREE.BufferGeometry(); for (const k of Object.keys(geo.attributes)) h.setAttribute(k, geo.attributes[k]);
  h.setAttribute("position", new THREE.BufferAttribute(d, 3)); h.setIndex(geo.getIndex()); h.userData = geo.userData; h.boundingSphere = geo.boundingSphere; h.name = geo.name;
  for (const gr of geo.groups) h.addGroup(gr.start, gr.count, gr.materialIndex);
  return h;
}

function wypalKsztalt(g: THREE.Object3D, czesc: (cz: string) => boolean): number {
  if (g.userData.lodDziecka) return 0; // dziecko z eskorty: dzieckoLod wpisuje kształt sam
  let ile = 0;
  g.traverse((x) => {
    const m = x as THREE.SkinnedMesh, cz = m.userData.czesc as string | undefined; if (!m.isMesh || !cz || !czesc(cz)) return;
    const geo = m.geometry, mp = geo.morphAttributes.position, wagi = m.morphTargetInfluences; if (!mp?.length || !wagi) return;
    // koszulka ma dwie siatki (bazowa z daleka i gęsta z bliska, przełącza je pilkarzModel.lodPostaci) — kształt w obu; inaczej po
    // pierwszym zbliżeniu wracała siatka z morfami bez wag: koszulka bez budowy ciała osoby
    const obie = (["geoBaza", "geoHD"] as const).filter((k) => (m.userData[k] as THREE.BufferGeometry | undefined)?.morphAttributes.position?.length);
    let nowa: THREE.BufferGeometry | null = null;
    for (const k of obie) { const z = m.userData[k] as THREE.BufferGeometry, w = wypalona(z, z.morphAttributes.position, wagi); if (z === geo) nowa = w; m.userData[k] = w; }
    m.geometry = nowa ?? wypalona(geo, mp, wagi); if (cz === "SkoraLod") { const N = normalneOsoby(geo, wagi); if (N) m.geometry.setAttribute("normal", new THREE.BufferAttribute(N, 3)); } /* światło z kształtu osoby także z daleka */ if (cz === "Koszulka") m.userData.wagiKsztaltu = { d: m.morphTargetDictionary, w: [...wagi] }; /* sylwetka osoby dla torsu i kamizelki pod zdjętą koszulką */ m.morphTargetDictionary = {}; m.morphTargetInfluences = []; ile++;
  });
  return ile;
}
/** 2.3.0, tylko „Średni” w nowym meczu: osoba, której nikt nie wpisał kształtu w siatki (goście honorowi, policjant na koniu, obsługa hali, kibice na dachu), dostaje to zaraz po złożeniu, a najpóźniej przed pierwszym
 *  rysowaniem z bliska. Bez tego jedna taka osoba w tle zbliżenia (zmiana, kartka, faul przy ławkach) kładła na kartę wszystkie kształty głowy, 18,9 MB, i drugie tyle za strój. Na innych profilach nic nie robi. */
export function ksztaltOdRazu(g: THREE.Object3D): void { if (g.userData.ksztaltWpisany || !(globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa || !naSrednim()) return; wypalKsztaltLod(g); wypalKsztaltBlisko(g); g.userData.ksztaltWpisany = true; }
/** Plan w locie w scenach meczu: najpierw kształt osoby wpisany w dalsze plany, potem przełączenie. */
export function ustawLodSceny(g: THREE.Object3D, n: 0 | 1 | 2): void { if (n > 0) wypalKsztaltLod(g); else ksztaltOdRazu(g); ustawLod(g, n); }
