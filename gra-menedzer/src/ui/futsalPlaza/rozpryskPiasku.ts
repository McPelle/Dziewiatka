// 2.1.27 (sesja 3, nagrania transmisji MŚ w piłce plażowej) — rozprysk piasku spod stopy przy strzale i spod ciała przy upadku (faul)
// i paradzie bramkarza. Zdarzenia z tej samej szyny 3D co dźwięk, komentarz i reakcja trybun (three/zdarzenia3d: „kopniecie” strzał,
// „odcinek” faul / obrona) — bez nowych losowań: rozrzut ziaren z hasza (indeks ziarna, położenie zdarzenia), ten sam mecz wygląda
// tak samo. Tekstura krążka — wspólna z racami (three/zasoby/race.teksturaKola). Krok symulacji w czasie sceny (StadionFP.krokEfektow —
// pauza, zwolnienie i klatka narzędzi jak cała gra); bez wołania kroku przez scenę — zapasowo z rysowania (czas ścienny). Słuchacz odpina
// się sam, gdy rozprysk przestał być rysowany (zamknięta scena).
// MODEL (bez źródła liczbowego, z obrazu transmisji): liczba ziaren, prędkości wyrzutu 1,5–4,5 m/s, wielkość grudki w obrazie 6–9 cm, barwa ciemniejsza od piasku w słońcu (wilgotny piasek spod wierzchu)
// (grudki i obłok drobin czytelne z kamery TV), grawitacja 9,81 m/s².
import * as THREE from "three";
import { sluchajZdarzen3D } from "../three/zdarzenia3d";
import { teksturaKola } from "../three/zasoby/race";

export const ROZPRYSK = { pula: 1200, strzal: 110, upadek: 150, parada: 180, vMin: 1.5, vMax: 4.5, g: 9.81, rozmiar: 0.09, zycie: 1.6 };
type Rodzaj = "strzal" | "upadek" | "parada";
const hs = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export interface RozpryskPiasku { obiekt: THREE.Points; wyrzut: (x: number, z: number, rodzaj: Rodzaj, sila?: number) => void; krok: (dt: number) => void; aktywne: () => number }

/** Rozprysk piasku na arenie (wysokość piasku z terenu areny — ziarna lądują na zrytym piasku). */
export function rozpryskPiasku(wysPiasku: (x: number, z: number) => number, lekka: boolean): RozpryskPiasku {
  const N = lekka ? Math.round(ROZPRYSK.pula / 2) : ROZPRYSK.pula;
  const poz = new Float32Array(N * 3).fill(-1000), v = new Float32Array(N * 3), wiek = new Float32Array(N).fill(1e9);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(poz, 3));
  const mat = new THREE.PointsMaterial({ size: ROZPRYSK.rozmiar, sizeAttenuation: true, map: teksturaKola("rgba(170,138,92,1)", "rgba(160,128,84,0.85)", "rgba(150,120,80,0)", 32),
    color: 0xffffff, transparent: true, depthWrite: false, alphaTest: 0.05 });
  const pkt = new THREE.Points(geo, mat); pkt.name = "rozpryskPiasku"; pkt.frustumCulled = false; pkt.renderOrder = 2;
  let nast = 0, nr = 0, akt = 0;
  const wyrzut = (x: number, z: number, rodzaj: Rodzaj, sila = 0.7) => {
    const ile = Math.round(ROZPRYSK[rodzaj] * (lekka ? 0.5 : 1) * (0.6 + 0.4 * Math.min(1, sila))); nr++;
    const k0 = Math.round(x * 13.7 + z * 7.3) + nr * 17;
    for (let n = 0; n < ile; n++) {
      const i = nast; nast = (nast + 1) % N;
      const a = hs(n, k0) * Math.PI * 2, r = (rodzaj === "strzal" ? 0.15 : 0.45) * Math.sqrt(hs(n, k0 + 1));
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      poz[i * 3] = px; poz[i * 3 + 1] = wysPiasku(px, pz) + 0.03; poz[i * 3 + 2] = pz;
      const vv = (ROZPRYSK.vMin + (ROZPRYSK.vMax - ROZPRYSK.vMin) * hs(n, k0 + 2)) * (rodzaj === "strzal" ? 0.6 + 0.4 * sila : 1);
      const kat = (rodzaj === "strzal" ? 0.9 : 0.6) + 0.6 * hs(n, k0 + 3); // kąt wzniesienia [rad]
      v[i * 3] = Math.cos(a) * Math.cos(kat) * vv; v[i * 3 + 1] = Math.sin(kat) * vv; v[i * 3 + 2] = Math.sin(a) * Math.cos(kat) * vv;
      wiek[i] = 0;
    }
  };
  const krok = (dtCaly: number) => { // podkroki ≤ 1/60 s (szybkie tempo sceny, klatki narzędzi) — tor ziarna niezależny od długości klatki
    if (dtCaly <= 0) return; const n = Math.min(30, Math.ceil(dtCaly * 60)), dt = dtCaly / n;
    for (let k = 0; k < n; k++) krokJeden(dt);
    geo.attributes.position.needsUpdate = true;
  };
  const krokJeden = (dt: number) => {
    akt = 0;
    for (let i = 0; i < N; i++) {
      if (wiek[i] > ROZPRYSK.zycie) continue;
      wiek[i] += dt; const j = i * 3;
      v[j + 1] -= ROZPRYSK.g * dt; v[j] *= 1 - 1.2 * dt; v[j + 2] *= 1 - 1.2 * dt; // opór powietrza drobin (MODEL)
      poz[j] += v[j] * dt; poz[j + 1] += v[j + 1] * dt; poz[j + 2] += v[j + 2] * dt;
      const h = wysPiasku(poz[j], poz[j + 2]);
      if (poz[j + 1] <= h || wiek[i] > ROZPRYSK.zycie) { wiek[i] = 1e9; poz[j + 1] = -1000; continue; } // ziarno wpadło w piasek
      akt++;
    }
  };
  let tPop = -1, zeSceny = false;
  pkt.onBeforeRender = () => { const t = typeof performance !== "undefined" ? performance.now() : 0; pkt.userData.ostRender = t;
    if (!zeSceny && tPop >= 0) krok(Math.min(0.05, (t - tPop) / 1000)); tPop = t; };
  return { obiekt: pkt, wyrzut, krok: (dt) => { zeSceny = true; pkt.userData.ostKrok = typeof performance !== "undefined" ? performance.now() : 0; krok(dt); }, aktywne: () => akt };
}

/** Podpięcie do szyny zdarzeń 3D: strzał — spod stopy (siła z prędkości piłki), faul — upadek sfaulowanego, obrona — parada bramkarza. */
export function podepnijRozprysk(r: RozpryskPiasku): () => void {
  const od = sluchajZdarzen3D((z) => {
    // scena zamknięta: pętla sceny przestała wołać krok (albo — bez kroku ze sceny — rysowanie) od minuty; przedmecz (tunel) nie odpina
    const ud = r.obiekt.userData, ost = (ud.ostKrok ?? ud.ostRender) as number | undefined;
    if (ost !== undefined && (typeof performance !== "undefined" ? performance.now() : 0) - ost > 60000) { od(); return; }
    try {
      if (z.typ === "kopniecie" && z.rodzaj === "strzal") r.wyrzut(z.x, z.z, "strzal", z.sila);
      else if (z.typ === "odcinek" && z.zd === "faul") r.wyrzut(z.x, z.z, "upadek");
      else if (z.typ === "odcinek" && z.zd === "obrona") r.wyrzut(z.x, z.z, "parada");
    } catch { /* bez rozprysku */ }
  });
  return od;
}
