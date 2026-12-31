// 2.1.19 (sesja 3) — hala / arena jako „stadion” wspólnego potoku meczu 3D: ten sam kształt co Stadion3D (ui/three/stadion3d.ts), żeby mecz
// futsalu i beach soccera szedł przez Mecz3D (gracze, kamera TV, oprawa, fizyka piłki i siatek — sesja 4) z różnicami wyłącznie z Przepisów
// i obiektu. Właściciel Mecz3D podpina: zamiast zbudujStadion(...) → stadionFP(obiekt, lekka) dla meczów hali / plaży.
import * as THREE from "three";
import { wysPiasku, zbudujObiektFP, type Obiekt } from "./obiekt3dBudowa";
import { podepnijRozprysk, rozpryskPiasku } from "./rozpryskPiasku";
import { GESTY_SEDZIEGO_FP, zdarzenieSedziegoFP } from "../../engine/futsalPlaza/oprawaTV";
import { sluchajZdarzen3D } from "../three/zdarzenia3d";
import type { Ledy } from "../three/stadion3d";

export interface StadionFP {
  grupa: THREE.Group; kibice?: THREE.InstancedMesh; /** 2.1.26: bandy LED (sesja 7) — rotację reklam co klatkę woła scena meczu (stad.ledy?.aktualizuj, jak Stadion3D) */ ledy?: Ledy; kibiceBaza: Float32Array; reflektory: THREE.Object3D[]; siatki: THREE.Mesh[];
  /** czas [s], emocje 0..1 (gol, akcja) — ruch tłumu we wspólnym shaderze */ aktualizuj: (t: number, emocje: number) => void;
  /** tablica wyników: skróty, wynik, minuta (futsal — zegar 20:00 w dół; plaża — 12:00 tercji); podpis jak Stadion3D (scena meczu 3D sesji 4):
   *  `karne` — wynik serii rzutów karnych zamiast zegara, `okres` — połowa / tercja (domyślnie z minuty) */ tablica: (dom: string, gosc: string, gd: number, gg: number, min: number, karne?: string, oprawa?: unknown, okres?: number) => void;
  /** mgiełka areny (scene.fog) i cienie słońca — do ustawienia przez scenę meczu */ mgla?: { kolor: number; blisko: number; daleko: number }; cienie: boolean;
  /** 2.1.27: krok efektów obiektu w czasie sceny [s] (plaża — rozprysk piasku); scena meczu woła co klatkę obok bandy LED */ krokEfektow?: (dt: number) => void;
  /** zamknięcie sceny: odpina słuchaczy zdarzeń 3D od razu (sami odpinali się dopiero przy następnym zdarzeniu po 30–60 s) */ odlacz?: () => void;
  /** wymiary pola gry (Przepis 1) */ boisko: { dl: number; szer: number; dysc: "futsal" | "plaza" };
  /** 2.1.20: futsal — opcje startZHali (sesja 7: pogłos Sabine z prawdziwej hali): wymiary wnętrza, pojemność, nazwa; plaża — brak (plener, startZMeczu z pogodą) */ akustyka?: { hala?: { dl: number; sz: number; wys: number; sufitAkustyczny?: boolean }; plaza?: { morze: boolean }; pojemnosc: number; nazwaHali: string };
  /** futsal: klip gestu sędziego dla wpisu relacji (sesja 4: gestStudia(p, klip)) — odliczanie 4 s przy wznowieniu, time-out „T” */ gestSedziego: (wpis: string) => "futsalOdliczanie" | "futsalCzas" | undefined;
}
export function stadionFP(o: Obiekt, lekka: boolean): StadionFP {
  const { scena } = zbudujObiektFP(o, lekka);
  if (o.dysc === "plaza") scena.userData.terenPiasku = (x: number, z: number) => wysPiasku(x, z, o.dl, o.szer); // 2.1.27: podest tunelu i mata przedmeczu leżą na piasku areny
  const sub = scena.getObjectByName(o.dysc === "futsal" ? "halaFP" : "arenaFP");
  const kibice = scena.getObjectByName("kibiceFP") as THREE.InstancedMesh | undefined; const siatki: THREE.Mesh[] = []; const reflektory: THREE.Object3D[] = [];
  scena.traverse((x) => { if ((x as THREE.Mesh).isMesh && x.name === "siatka") siatki.push(x as THREE.Mesh); if ((x as THREE.Light).isLight && !(x as THREE.HemisphereLight).isHemisphereLight) reflektory.push(x); });
  const emocje = (sub?.userData.emocje as ((e: number) => void) | undefined) ?? (() => undefined); const rysuj = sub?.userData.tablica as ((d: string, g: string, a: number, b: number, c: string, k?: number) => void) | undefined;
  const lim = o.dysc === "futsal" ? 20 : 12; // minuty okresu: futsal 2 × 20 (Przepis 7), plaża 3 × 12 (Przepis 7)
  const ledy = sub?.userData.ledy as Ledy | undefined; let tPop = -1; // bandy LED (sesja 7) — rotacja reklam
  // 2.1.26: reakcja trybun hali / areny na zdarzenia sceny (szyna zdarzeń 3D — ta sama co dźwięk i komentarz): gol — pełna, okazja,
  // obrona i słupek — połowa; słuchacz odpina się sam, gdy tłum tej sceny przestał być rysowany (zamknięta scena) — bez rnd()
  const odpiecia: (() => void)[] = [];
  if (kibice) { let gole = 0; const od = sluchajZdarzen3D((z) => {
    const ost = kibice.userData.ostRender as number | undefined; if (ost !== undefined && (typeof performance !== "undefined" ? performance.now() : 0) - ost > 30000) { od(); return; }
    if (z.typ === "gol") { if (z.gd + z.gg > gole) { gole = z.gd + z.gg; emocje(1); } } else if (z.typ === "okazja") emocje(0.5); else if (z.typ === "odcinek" && (z.zd === "obrona" || z.zd === "slupek")) emocje(0.6); }); odpiecia.push(od); }
  // 2.1.27 (nagrania MŚ): plaża — rozprysk piasku przy strzale, upadku i paradzie (rozpryskPiasku: szyna zdarzeń 3D, bez losowania)
  let krokEfektow: ((dt: number) => void) | undefined;
  if (o.dysc === "plaza") { const rp = rozpryskPiasku((x, z) => wysPiasku(x, z, o.dl, o.szer), lekka); scena.add(rp.obiekt); odpiecia.push(podepnijRozprysk(rp)); krokEfektow = rp.krok; }
  return { krokEfektow, odlacz: () => { for (const f of odpiecia) f(); }, grupa: scena, kibice, kibiceBaza: new Float32Array(0), reflektory, siatki, ledy, aktualizuj: (t, e) => { emocje(e); if (tPop >= 0) ledy?.aktualizuj(Math.min(0.1, Math.max(0, t - tPop))); tPop = t; },
    tablica: (d, g, a, b, min, karne, _op, k) => { const pozost = Math.max(0, lim - (min % lim)); rysuj?.(d, g, a, b, karne ?? `${String(Math.floor(pozost)).padStart(2, "0")}:00`, k ?? Math.min(o.dysc === "futsal" ? 2 : 3, 1 + Math.floor(min / lim))); },
    mgla: scena.userData.mgla, cienie: !!scena.userData.cienie, boisko: { dl: o.dl, szer: o.szer, dysc: o.dysc }, akustyka: sub?.userData.akustyka,
    gestSedziego: (wpis) => { if (o.dysc !== "futsal") return undefined; const z = zdarzenieSedziegoFP(wpis); return z ? GESTY_SEDZIEGO_FP[z] : undefined; } };
}

/** Gest sędziego bez budowania sceny (profil dyscypliny 3D): futsal — klip dla wpisu relacji; plaża — brak klipów. */
stadionFP.gest = (dysc: "futsal" | "plaza", wpis: string): "futsalOdliczanie" | "futsalCzas" | undefined => { if (dysc !== "futsal") return undefined; const z = zdarzenieSedziegoFP(wpis); return z ? GESTY_SEDZIEGO_FP[z] : undefined; };
