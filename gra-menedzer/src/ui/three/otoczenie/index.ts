// GENERATOR OTOCZENIA 3D stadionu (rozwinięcie wokół obiektu) zasilany danymi OpenStreetMap (© autorzy OSM, ODbL).
// Wejście: zdekodowane dane klubu (otoczenieDane.ts), prostokąt stadionu, klucz klubu, pora roku/dnia i pogoda.
// Wyjście: THREE.Group gotowa do wstawienia w scenę stadionu/meczu. Deterministyczne z klucza klubu; działa automatycznie
// dla każdego klubu z danymi OSM (także z nowych województw — pipeline scripts/stadiony dopisuje dane, generator nic nie
// wymaga). Wydajność: plan liczony raz; bryły scalone w kawałki 200×200 m z dwoma poziomami LOD (THREE.LOD — detale tylko
// blisko kamery), drzewa/auta/latarnie/słupy jako instancje, warstwy terenu płaskie. Tryb `lekka` (telefon): rzadsza siatka
// gruntu, mniej drzew/aut/domów, bez krawężników i detali dalej niż ~150 m.
import { kluczObiektu } from "../../../data/obiektyDomowe";
import * as THREE from "three";
import type { OtoczenieOsm } from "../otoczenieDane";
import { otoczenieKlubu } from "../otoczenieDane";
import { cechyRegionu } from "../regiony3d";
import { warunki, type Pogoda, type Warunki } from "./pora";
import { zbudujPlan, type Plan } from "./plan";
import { Bryly } from "./bryly";
import { zbudujBudynek, type SzyldNaScianie } from "./budynki3d";
import { siatkaSzyldow } from "./szyldy3d";
import { materialBryl, noweUniformy, type UniformyOtoczenia } from "./materialy";
import { zbudujDrzewa } from "./roslinnosc";
import { plotDoBryl, zywoplotDoBryl, zbudujAuta, zbudujLampy, poiDoBryl, bramkaDoBryl } from "./obiekty";
import { zbudujTeren } from "./teren";
import type { P2 } from "./geom";

export interface OpcjeOtoczeniaRozw {
  /** klucz klubu (nazwa) — ziarno wszystkich decyzji */ klucz: string;
  noc?: boolean; wieczor?: boolean; snieg?: boolean; deszcz?: boolean; pogoda?: Pogoda;
  /** miesiąc 1..12 i dzień z daty gry (domyślnie wrzesień) */ miesiac?: number; dzien?: number;
  lekka?: boolean; /** wymuszenie typu (z typOtoczenia) */ wies?: boolean;
  /** do cech regionu (familoki, drewniane domy) */ miasto?: string; woj?: string;
}
export interface StrefaStadionuRozw { hx: number; hz: number }
export interface OtoczenieRozwiniete { grupa: THREE.Group; plan: Plan; warunki: Warunki; uniformy: UniformyOtoczenia; statystyki: Record<string, number> }

const KAW = 200; // bok kawałka LOD

/** Buduje otoczenie z danych OSM. Nie modyfikuje danych; wynik deterministyczny dla (klucz, opcje). */
export function zbudujOtoczenieRozwiniete(d: OtoczenieOsm, strefa: StrefaStadionuRozw, o: OpcjeOtoczeniaRozw): OtoczenieRozwiniete {
  const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  const w = warunki({ miesiac: o.miesiac, dzien: o.dzien, pogoda: o.pogoda, snieg: o.snieg, deszcz: o.deszcz, noc: o.noc, wieczor: o.wieczor }, o.klucz);
  const region = o.miasto !== undefined ? cechyRegionu({ miasto: o.miasto, woj: o.woj }) : undefined;
  const lek = !!o.lekka;
  const plan = zbudujPlan({ d, strefa, klucz: o.klucz, w, wies: o.wies, lekka: lek, region });
  const u = noweUniformy(); u.uOkna.value = w.okna; u.uSnieg.value = w.snieg; u.uMokro.value = w.mokro; u.uCiemno.value = w.ciemno;
  const grupa = new THREE.Group(); grupa.name = "otoczenie-rozwiniete";
  const matB = materialBryl(u), matP = materialBryl(u, true);
  const poludnie: P2 = [-d.polnoc[0], -d.polnoc[1]];
  // ——— kawałki LOD ———
  const kaw = new Map<string, { cx: number; cz: number; wys: Bryly; nis: Bryly; az: Bryly }>();
  const kawalek = (x: number, z: number) => { const i = Math.max(-1, Math.min(1, Math.round(x / KAW))), j = Math.max(-1, Math.min(1, Math.round(z / KAW))), k = `${i},${j}`; let e = kaw.get(k); if (!e) { e = { cx: i * KAW, cz: j * KAW, wys: new Bryly(), nis: new Bryly(), az: new Bryly() }; kaw.set(k, e); } return e; };
  const szyldy: SzyldNaScianie[] = [];
  for (const b of plan.budynki) { const e = kawalek(b.o.cx, b.o.cz); zbudujBudynek(e.wys, b, true, poludnie, szyldy); zbudujBudynek(e.nis, b, false, poludnie, null); }
  for (const pl of plan.ploty) { const e = kawalek(pl.p[0][0], pl.p[0][1]); plotDoBryl(pl, e.wys, e.az); }
  for (const z of plan.zywoploty) { const e = kawalek(z.p[0][0], z.p[0][1]); zywoplotDoBryl(z, e.wys); zywoplotDoBryl(z, e.nis); }
  for (const t of plan.poi) { const e = kawalek(t.x, t.z); poiDoBryl(t, e.wys); if (t.k <= 3) poiDoBryl(t, e.nis); }
  for (const b of plan.boiska) { // bramki i piłkochwyty boisk obok
    const e = kawalek(b.x, b.z), ux = Math.cos(b.kat), uz = Math.sin(b.kat), vx = -uz, vz = ux, R = (a: number, c: number): P2 => [b.x + ux * a + vx * c, b.z + uz * a + vz * c];
    if (b.k <= 1 && b.dl > 25) { const sz = b.dl > 80 ? 7.32 : b.dl > 45 ? 5 : 3, wy = b.dl > 80 ? 2.44 : 2; for (const s of [-1, 1]) bramkaDoBryl(e.wys, R((s * b.dl) / 2 - s * 0.3, -sz / 2), R((s * b.dl) / 2 - s * 0.3, sz / 2), wy); }
    if ((b.k === 1 && b.dl < 80) || b.k === 2 || b.k === 3) { const m = 2, r = [R(-b.dl / 2 - m, -b.sz / 2 - m), R(b.dl / 2 + m, -b.sz / 2 - m), R(b.dl / 2 + m, b.sz / 2 + m), R(-b.dl / 2 - m, b.sz / 2 + m)];
      for (let i = 0; i < 4; i++) plotDoBryl({ p: [r[i], r[(i + 1) % 4]], h: i % 2 ? (b.k === 1 ? 6 : 4) : 4, styl: "siatka", kolor: "#4f6b52", podmurowka: false }, e.wys, e.az); }
  }
  const D = lek ? 150 : 250;
  let trojkaty = 0;
  for (const e of kaw.values()) {
    const lod = new THREE.LOD(); lod.position.set(e.cx, 0, e.cz); lod.name = "otoczenie-kawalek";
    const blisko = new THREE.Group();
    if (!e.wys.pusta) { const m = new THREE.Mesh(e.wys.geometria(e.cx, e.cz), matB); m.castShadow = !lek; m.receiveShadow = true; blisko.add(m); trojkaty += e.wys.trojkaty; }
    if (!e.az.pusta) { const m = new THREE.Mesh(e.az.geometria(e.cx, e.cz), matP); blisko.add(m); trojkaty += e.az.trojkaty; }
    lod.addLevel(blisko, 0);
    if (!e.nis.pusta) { const m = new THREE.Mesh(e.nis.geometria(e.cx, e.cz), matB); m.receiveShadow = true; lod.addLevel(m, D); }
    grupa.add(lod);
  }
  // ——— teren, krawężniki, szyldy, drzewa, auta, latarnie ———
  const ter = zbudujTeren(plan, lek); for (const ob of ter.obiekty) grupa.add(ob);
  if (!ter.kraw.pusta) { const m = new THREE.Mesh(ter.kraw.geometria(), matB); m.receiveShadow = true; m.name = "krawezniki"; grupa.add(m); }
  const sz = siatkaSzyldow(szyldy, w.ciemno); if (sz) grupa.add(sz);
  for (const ob of zbudujDrzewa(plan.drzewa, w, u)) grupa.add(ob);
  for (const ob of zbudujAuta(plan.auta, u)) grupa.add(ob);
  for (const ob of zbudujLampy(plan.lampy, plan.slupy, plan.przewody, w.ciemno, u, lek)) grupa.add(ob);
  const statystyki = { ...plan.stat, trojkaty_bryl: trojkaty, kawalki: kaw.size, szyldy: szyldy.length, ms: typeof performance !== "undefined" ? Math.round(performance.now() - t0) : 0 };
  grupa.userData.statystyki = statystyki; grupa.userData.uOtoczenia = u;
  return { grupa, plan, warunki: w, uniformy: u, statystyki };
}

/** Wygodny wariant dla klubu: dane OSM z otoczenieDane.ts; null, gdy klub nie ma danych (wtedy zostaje otoczenie proceduralne). */
export function otoczenieRozwinieteKlubu(klub: { nazwa: string; miasto?: string; woj?: string }, strefa: StrefaStadionuRozw, o: Omit<OpcjeOtoczeniaRozw, "klucz" | "miasto" | "woj">): OtoczenieRozwiniete | null {
  const d = otoczenieKlubu(kluczObiektu(klub)); if (!d) return null;
  return zbudujOtoczenieRozwiniete(d, strefa, { ...o, klucz: klub.nazwa, miasto: klub.miasto ?? "", woj: klub.woj });
}
