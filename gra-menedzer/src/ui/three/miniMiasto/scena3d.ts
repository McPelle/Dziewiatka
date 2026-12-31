// MINI-MIASTO 3D wokół stadionu (plan: engine/miniMiasto) — bramy i kołowroty, kasy, parkingi z autami, budki z jedzeniem
// i foodtrucki, sklep kibica (od stolika z szalikami po megastore), toi-toi i pawilon sanitarny, strefa kibica (namiot, scena,
// dmuchany zamek), muzeum, hotel, służby dnia meczowego (karetki, radiowozy, wozy TV, autokary) oraz w niższych ligach:
// stolik z biletami, banery lokalnych firm na płocie, maty za bramkami, rowery, auta na trawie, gablota, malowarka, kosiarka,
// bramki juniorskie, wiata i ławki dla kibiców.
// ROZMIESZCZENIE: siatka zajętości 2 m (±260 m) — trybuny (obrysy), boisko z pasem, budynek klubowy, detale stadionu i PRAWDZIWE
// otoczenie z OSM (budynki, drogi, tory, woda, lasy, drzewa, boiska obok) albo — bez OSM — pierścień wolny od zabudowy
// proceduralnej. Wejście główne od strony najbliższej drogi z OSM (tam, skąd przychodzą kibice), brama gości od strony
// sektora gości (E). Prawdziwe parkingi z OSM dostają oznaczenia P1/P2 i auta; brakujące miejsca — nowe place w wolnych polach.
// WYDAJNOŚĆ (budżet: ≤ 9 wywołań rysowania, ≤ 25 tys. trójkątów, tekstura napisów 1024×512 / 512×256 w trybie lekkim):
// wszystkie bryły w JEDNEJ siatce (Bryly + materiał otoczenia — okna, witryny, śnieg, mokro, światła wieczorem), auta
// instancjami (zbudujAuta), wszystkie napisy w jednym atlasie. Tryb lekki: mniej aut i drobiazgów. Zasoby zwalnia
// zwolnijScene (Stadion3DWidok / Mecz3D) jak resztę stadionu.
import { kluczObiektu } from "../../../data/obiektyDomowe";
import * as THREE from "three";
import type { Klub, StanGry } from "../../../engine/types";
import { planMiniMiasta, type PlanMiniMiasta } from "../../../engine/miniMiasto/plan";
import { haszDna, losDna } from "../../../engine/dna";
import { otoczenieKlubu } from "../otoczenieDane";
import { Bryly, K, type Wzor } from "../otoczenie/bryly";
import { materialBryl, noweUniformy } from "../otoczenie/materialy";
import { zbudujAuta } from "../otoczenie/obiekty";
import type { Auto } from "../otoczenie/plan";
import { DL, SZ } from "../trybuny3d";

export interface KontekstMiniMiasta {
  obrysy: { min: THREE.Vector3; max: THREE.Vector3 }[]; lekka: boolean; noc: boolean; wieczor: boolean; snieg: boolean; deszcz: boolean;
  widzowie: number; goscie?: number; kol1: string; kol2: string; skrot?: string;
  /** promień najdalszej konstrukcji trybun (otoczenie proceduralne zaczyna się ok. 18 m dalej) */ zasieg: number;
}
export interface StatMiniMiasta { elementy: number; trojkaty: number; auta: number; napisy: number; wywolania: number; pominiete: number; osm: boolean; strona: string }

const CEL = 2, POL = 260, N = (POL * 2) / CEL;
const SZER_DROGI = [10, 7.5, 6, 4.5, 3.2, 6, 2];
type Rot = number;

/** Siatka zajętości terenu (komórka 2 m). */
class Teren {
  occ = new Uint8Array(N * N);
  idx(x: number, z: number) { const i = Math.floor((x + POL) / CEL), j = Math.floor((z + POL) / CEL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; }
  prost(x0: number, z0: number, x1: number, z1: number, v = 1) {
    for (let z = Math.max(-POL, Math.min(z0, z1)); z <= Math.min(POL - 0.01, Math.max(z0, z1)); z += CEL) for (let x = Math.max(-POL, Math.min(x0, x1)); x <= Math.min(POL - 0.01, Math.max(x0, x1)); x += CEL) { const i = this.idx(x, z); if (i >= 0) this.occ[i] = Math.max(this.occ[i], v); }
  }
  wielokat(p: [number, number][], v = 1) {
    if (p.length < 3) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 < -POL || x0 > POL || z1 < -POL || z0 > POL) return;
    for (let z = Math.max(-POL, z0); z <= Math.min(POL - 0.01, z1); z += CEL) for (let x = Math.max(-POL, x0); x <= Math.min(POL - 0.01, x1); x += CEL) {
      let w = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi) w = !w; }
      if (w) { const i = this.idx(x, z); if (i >= 0) this.occ[i] = Math.max(this.occ[i], v); }
    }
  }
  linia(p: [number, number][], szer: number, v = 1) {
    for (let k = 1; k < p.length; k++) { const [ax, az] = p[k - 1], [bx, bz] = p[k], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.5)); for (let t = 0; t <= n; t++) { const x = ax + ((bx - ax) * t) / n, z = az + ((bz - az) * t) / n; this.prost(x - szer / 2, z - szer / 2, x + szer / 2, z + szer / 2, v); } }
  }
  /** Czy prostokąt (środek, wymiary, obrót) jest wolny. */
  wolny(x: number, z: number, w: number, d: number, rot: Rot, m = 1): boolean {
    const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2 + m, hd = d / 2 + m;
    for (let a = -hw; a <= hw; a += CEL * 0.75) for (let b = -hd; b <= hd; b += CEL * 0.75) { const i = this.idx(x + a * c + b * s, z - a * s + b * c); if (i < 0 || this.occ[i]) return false; }
    return true;
  }
  zajmij(x: number, z: number, w: number, d: number, rot: Rot, m = 0.6) {
    const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2 + m, hd = d / 2 + m;
    for (let a = -hw; a <= hw; a += CEL * 0.5) for (let b = -hd; b <= hd; b += CEL * 0.5) { const i = this.idx(x + a * c + b * s, z - a * s + b * c); if (i >= 0) this.occ[i] = 2; }
  }
}

/** Atlas napisów: jedna tekstura dla wszystkich szyldów mini-miasta. */
class Napisy {
  c: HTMLCanvasElement; g: CanvasRenderingContext2D; n = 0; kol: number; rz: number; sw: number; sh: number;
  constructor(lekka: boolean) { this.c = document.createElement("canvas"); this.c.width = lekka ? 512 : 1024; this.c.height = lekka ? 256 : 512; this.g = this.c.getContext("2d")!; this.kol = 4; this.rz = 16; this.sw = this.c.width / this.kol; this.sh = this.c.height / this.rz; }
  /** Rysuje szyld; zwraca UV [u0,v0,u1,v1] albo null (atlas pełny). */
  dodaj(tekst: string, tlo: string, kolor: string, ramka?: string): [number, number, number, number] | null {
    if (this.n >= this.kol * this.rz) return null;
    const i = this.n % this.kol, j = Math.floor(this.n / this.kol); this.n++;
    const x = i * this.sw, y = j * this.sh, g = this.g;
    g.fillStyle = tlo; g.fillRect(x, y, this.sw, this.sh);
    if (ramka) { g.fillStyle = ramka; g.fillRect(x, y + this.sh - this.sh * 0.14, this.sw, this.sh * 0.14); g.fillRect(x, y, this.sw, this.sh * 0.08); }
    g.fillStyle = kolor; g.font = `bold ${Math.round(this.sh * 0.6)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(tekst.toUpperCase(), x + this.sw / 2, y + this.sh * 0.53, this.sw * 0.92);
    return [x / this.c.width + 0.002, 1 - (y + this.sh) / this.c.height + 0.002, (x + this.sw) / this.c.width - 0.002, 1 - y / this.c.height - 0.002];
  }
}

/** Dodaje mini-miasto do sceny stadionu. Zwraca plan (do legendy / zwiedzania) albo null przy błędzie danych. */
export function dodajMiniMiasto(grupa: THREE.Group, s: StanGry | null, klub: Klub, k: KontekstMiniMiasta): PlanMiniMiasta | null {
  void s;
  const plan = planMiniMiasta({ klub: { nazwa: klub.nazwa, poziom: klub.poziom, pojemnosc: klub.pojemnosc, obiekty: klub.obiekty, miasto: klub.miasto, woj: klub.woj }, widzowie: k.widzowie, goscie: k.goscie, ryzyko: (k.goscie ?? 0) > 400 });
  const r = losDna(haszDna("mini-miasto-3d:" + klub.nazwa));
  const T = new Teren(), B = new Bryly(), BP = new Bryly(), auta: Auto[] = []; // BP: siatki i przęsła (materiał z wycinaniem oczek)
  const nap = new Napisy(k.lekka);
  const szyldy: { p: THREE.Vector3; rot: number; w: number; h: number; uv: [number, number, number, number]; poziomo?: boolean }[] = [];
  let elementy = 0, pominiete = 0;
  // ——— przeszkody: boisko, trybuny, zabudowa stadionu ———
  T.prost(-DL / 2 - 9, -SZ / 2 - 9, DL / 2 + 9, SZ / 2 + 9);
  for (const o of k.obrysy) T.prost(o.min.x - 1.5, o.min.z - 1.5, o.max.x + 1.5, o.max.z + 1.5);
  const bk = grupa.userData.budynekKlubowy as { x: number; z: number; w: number; d: number } | undefined;
  if (bk) T.prost(bk.x - bk.w / 2 - 2, bk.z - bk.d / 2 - 2, bk.x + bk.w / 2 + 2, bk.z + bk.d / 2 + 2);
  const det = grupa.getObjectByName("detale-stadionu");
  if (det) { det.updateMatrixWorld(true); const bb = new THREE.Box3(); for (const c of det.children) { bb.setFromObject(c); if (bb.isEmpty()) continue; const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z; if (sx < 70 && sz < 70) T.prost(bb.min.x - 1, bb.min.z - 1, bb.max.x + 1, bb.max.z + 1); } }
  const plot = grupa.userData.plotBoiska as { xW: number; xE: number; zN: number; zS: number } | undefined;
  if (plot) { T.linia([[-plot.xW, -plot.zN], [plot.xE, -plot.zN], [plot.xE, plot.zS], [-plot.xW, plot.zS], [-plot.xW, -plot.zN]], 1.2); }
  // ——— przeszkody: otoczenie z OSM albo pierścień zabudowy proceduralnej ———
  const d = (() => { try { return otoczenieKlubu(kluczObiektu(klub)); } catch { return null; } })();
  const parkOsm: [number, number][][] = [];
  if (d) {
    for (const b of d.budynki) T.wielokat(b.p);
    for (const dr of d.drogi) T.linia(dr.p, (SZER_DROGI[dr.k] ?? 5) + 1.5);
    for (const t of d.tory) T.linia(t.p, 6);
    for (const w of d.wody) T.wielokat(w.p);
    for (const c of d.cieki) T.linia(c.p, 4);
    for (const l of d.lasy) T.wielokat(l.p);
    for (const o of d.ogrodzenia) T.linia(o.p, 0.8);
    for (const b of d.boiska) { const c = Math.cos(b.kat), sn = Math.sin(b.kat), hx = b.dl / 2 + 2, hz = b.sz / 2 + 2; T.wielokat([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, e]) => [b.x + a * c - e * sn, b.z + a * sn + e * c] as [number, number])); }
    for (const t of d.drzewa) T.prost(t.x - 2, t.z - 2, t.x + 2, t.z + 2);
    for (const p of d.parkingi) { parkOsm.push(p.p); T.wielokat(p.p); }
  } else {
    const R = k.zasieg + 16; // dalej stoją bloki i domy otoczenia proceduralnego (otoczenie3d)
    for (let z = -POL; z < POL; z += CEL) for (let x = -POL; x < POL; x += CEL) if (Math.hypot(x, z) > R) { const i = T.idx(x, z); if (i >= 0) T.occ[i] = 1; }
  }
  // ——— strona wejścia głównego: najbliższa droga z OSM (S, N albo W) — goście zawsze od E (sektor gości) ———
  const strony: { k: string; nx: number; nz: number }[] = [{ k: "S", nx: 0, nz: 1 }, { k: "N", nx: 0, nz: -1 }, { k: "W", nx: -1, nz: 0 }];
  let wej = strony[0];
  if (d && d.drogi.length) {
    let best = 1e9;
    for (const st of strony) { let m = 1e9; for (const dr of d.drogi) if (dr.k <= 4) for (const [x, z] of dr.p) { const wzd = x * st.nx + z * st.nz, pop = Math.abs(x * st.nz - z * st.nx); if (wzd > 30 && pop < wzd * 0.9) m = Math.min(m, wzd); } if (m < best) { best = m; wej = st; } }
  } else if (r() < 0.3) wej = strony[1];
  const zasiegStrony = (nx: number, nz: number) => { let m = nx ? DL / 2 + 8 : SZ / 2 + 8; for (const o of k.obrysy) { if (nx > 0) m = Math.max(m, o.max.x); if (nx < 0) m = Math.max(m, -o.min.x); if (nz > 0) m = Math.max(m, o.max.z); if (nz < 0) m = Math.max(m, -o.min.z); } return m; };
  const rotStr = (nx: number, nz: number) => Math.atan2(nx, nz); // obrót, przy którym lokalne +z patrzy na zewnątrz stadionu

  /** Szuka wolnego miejsca blisko punktu (spirala). */
  const poloz = (x0: number, z0: number, w: number, dd: number, rot: Rot, maxR = 70, m = 1): [number, number] | null => {
    for (let rr = 0; rr <= maxR; rr += CEL) {
      const kroki = rr === 0 ? 1 : Math.max(8, Math.round((rr * Math.PI * 2) / CEL));
      for (let i = 0; i < kroki; i++) { const a = (i / kroki) * Math.PI * 2 + rr * 0.37, x = x0 + Math.cos(a) * rr, z = z0 + Math.sin(a) * rr; if (T.wolny(x, z, w, dd, rot, m)) { T.zajmij(x, z, w, dd, rot); return [x, z]; } }
    }
    pominiete++; return null;
  };
  const szyld = (tekst: string, x: number, y: number, z: number, rot: number, w: number, h: number, tlo: string, kolor = "#ffffff", ramka?: string) => {
    const uv = nap.dodaj(tekst, tlo, kolor, ramka); if (!uv) return;
    szyldy.push({ p: new THREE.Vector3(x, y, z), rot, w, h, uv });
  };
  const lok = (x: number, z: number, rot: number) => (a: number, b: number): [number, number] => [x + a * Math.cos(rot) + b * Math.sin(rot), z - a * Math.sin(rot) + b * Math.cos(rot)];
  const kol1 = K(k.kol1), kol2 = K(k.kol2), bialy = K("#f2f2ee"), szary = K("#8a8f94"), ciemny = K("#2c3036"), stal = K("#a9adb3"), drewno = K("#8a6a45"), zielen = K("#2f6b3a");
  const sn = k.snieg ? 1 : 0;
  const WITRYNA = (z: number): Wzor => [4 + (z % 997) / 1000, 2.4, 3.2, 3], BLOK = (z: number, n = 4): Wzor => [2 + (z % 997) / 1000, 2.8, 3.1, n];

  // ——— geometrie elementów ———
  const budka = (x: number, z: number, rot: number, markiza: THREE.Color, w = 3, dd = 2.2) => { B.box(x, 0, z, w, 2.4, dd, rot, K("#e8e4d8")); const L = lok(x, z, rot); const [mx, mz] = L(0, dd / 2 + 0.5); B.box(mx, 2.2, mz, w + 0.2, 0.12, 1.1, rot, markiza); B.box(x, 2.4, z, w + 0.2, 0.15, dd + 0.2, rot, markiza); };
  const foodtruck = (x: number, z: number, rot: number, kol: THREE.Color) => { const L = lok(x, z, rot); B.box(x, 0.45, z, 2.3, 2.5, 6, rot + Math.PI / 2, kol); const [a, b] = L(0, 1.16); B.box(a, 1.5, b, 2.6, 0.9, 0.06, rot, K("#2a2e33")); const [c, e] = L(0, 1.6); B.box(c, 2.45, e, 2.8, 0.08, 0.9, rot, kol); for (const sx of [-2, 2]) { const [p, q] = L(sx, 0); B.box(p, 0, q, 0.3, 0.7, 2.2, rot, ciemny); } };
  const kontener = (x: number, z: number, rot: number, kol: THREE.Color, w = 6, dd = 2.5) => B.box(x, 0, z, w, 2.6, dd, rot, kol, [5 + ((x * 7) % 997) / 1000, 1, 1, 0]);
  const toiToi = (x: number, z: number, rot: number, kol: THREE.Color) => { B.box(x, 0, z, 1.15, 2.25, 1.15, rot, kol); B.box(x, 2.25, z, 1.2, 0.12, 1.2, rot, bialy); };
  const auto = (x: number, z: number, rot: number, typ = 0, kolor?: string) => auta.push({ x, z, rot, typ, kolor: kolor ?? ["#c8c8c4", "#2a2a2e", "#8a8f96", "#c8102e", "#1d3f94", "#f0f0ee", "#4a5a3a", "#6a2a2a"][Math.floor(r() * 8)] });
  const pojazd = (x: number, z: number, rot: number, dl: number, sz: number, wys: number, kol: THREE.Color, pas?: THREE.Color, dach?: "talerz" | "koguty") => {
    const L = lok(x, z, rot); B.box(x, 0.35, z, sz, wys - 0.35, dl, rot, kol); for (const a of [-1, 1]) for (const b of [-1, 1]) { const [p, q] = L(a * (sz / 2 - 0.2), b * (dl / 2 - 0.9)); B.box(p, 0, q, 0.3, 0.7, 0.7, rot, ciemny); }
    if (pas) for (const a of [-1, 1]) { const [p, q] = L(a * (sz / 2 + 0.01), 0); B.box(p, wys * 0.45, q, 0.04, 0.35, dl * 0.96, rot, pas); }
    const [fx, fz] = L(0, dl / 2 - 0.4); B.box(fx, wys * 0.55, fz, sz * 0.9, wys * 0.3, 0.05, rot, K("#3a4a5a"));
    if (dach === "talerz") { B.walec(x, wys, z, 0.1, 0.1, 0.8, 6, stal); B.walec(x, wys + 0.8, z, 0.7, 0.05, 0.25, 10, bialy); }
    if (dach === "koguty") B.box(x, wys, z, sz * 0.6, 0.15, 0.3, rot, K("#2f6fe0"));
  };
  const plotek = (a: [number, number], b: [number, number], h = 1.1, kol = stal) => B.belka(a, b, h - 0.06, 0.06, 0.06, kol);

  // ——— BRAMY, kołowroty, kasy ———
  const R0 = zasiegStrony(wej.nx, wej.nz) + 7, rW = rotStr(wej.nx, wej.nz);
  const wejscie = { x: wej.nx * R0, z: wej.nz * R0, kx: wej.nx, kz: wej.nz };
  const bramyG = plan.bramy.filter((b) => b.dla !== "goscie");
  const rozstaw = wej.nx ? (SZ + 20) : (DL + 10);
  bramyG.forEach((br, i) => {
    const t = bramyG.length === 1 ? (r() - 0.5) * 0.4 : -0.5 + (i + 0.5) / bramyG.length, off = t * rozstaw * 0.9;
    const cx = wej.nx ? wej.nx * R0 : off, cz = wej.nz ? wej.nz * R0 : off;
    const sz = br.dla === "furtka" ? 1.4 : Math.max(4, br.kolowroty * 1.1 + 3);
    const p = poloz(cx, cz, sz + 2, 3, rW, 18); if (!p) return; elementy++;
    const L = lok(p[0], p[1], rW);
    for (const sx of [-1, 1]) { const [a, b] = L((sx * sz) / 2, 0); B.box(a, 0, b, 0.35, br.dla === "furtka" ? 2.1 : 3.6, 0.35, rW, br.dla === "furtka" ? zielen : szary); }
    if (br.dla !== "furtka") { B.box(p[0], 3.6, p[1], sz + 0.6, 0.7, 0.4, rW, kol1); const [a, b] = L(0, 0.22); szyld(br.dla === "vip" ? `Wejście VIP · ${br.nr}` : br.dla === "media" ? "Media · akredytacje" : br.dla === "rodzinna" ? `Brama ${br.nr} · sektor rodzinny` : `Brama ${br.nr}`, a, 3.95, b, rW, Math.min(sz, 6), 0.5, k.kol1, "#ffffff", k.kol2); }
    else { const [a, b] = L(0, 0); BP.box(a, 0, b, 1.3, 1.9, 0.04, rW, K("#3f5f45"), [21, 1, 1.9, 0]); }
    for (let t2 = 0; t2 < br.kolowroty; t2++) { const [a, b] = L(-sz / 2 + 1.5 + t2 * 1.1, 0); B.box(a, 0, b, 0.25, 1.0, 0.8, rW, stal); B.box(a, 0.9, b, 0.06, 0.06, 0.8, rW, K("#d0d4d8")); }
    if (br.dla !== "furtka") for (const sx of [-1, 1]) { const [a, b] = L(sx * (sz / 2 + 6), 0); const [c, e] = L(sx * (sz / 2 + 0.2), 0); BP.sciana([c, e], [a, b], 0, 2.4, K("#4f6b52"), [22, 1, 2.4, 0], true); }
  });
  // kasy obok bramy głównej (kolejka kibiców przed kasą w dzień meczu)
  const kasy = Math.min(plan.kasy, k.lekka ? 4 : 10);
  if (kasy) { const [a, b] = lok(wejscie.x, wejscie.z, rW)(rozstaw * 0.42, 6); const w = kasy * 2.4 + 0.6; const p = poloz(a, b, w, 2.6, rW, 40); if (p) { elementy++; B.box(p[0], 0, p[1], w, 2.7, 2.4, rW, K("#e9e6df"), WITRYNA(7)); B.box(p[0], 2.7, p[1], w + 0.5, 0.25, 3, rW, kol1); const L = lok(p[0], p[1], rW); const [c, e] = L(0, 1.24); szyld(kasy > 1 ? `Kasy biletowe 1–${kasy}` : "Kasa biletowa", c, 2.25, e, rW, Math.min(w, 5), 0.45, "#ffffff", k.kol1); } }
  // brama, kasa i parking gości od E (sektor gości)
  const brG = plan.bramy.find((b) => b.dla === "goscie");
  if (brG) {
    const xE = zasiegStrony(1, 0) + 6, rE = rotStr(1, 0), p = poloz(xE, (r() - 0.5) * 20, 8, 3, rE, 26);
    if (p) { elementy++; const L = lok(p[0], p[1], rE); for (const sx of [-1, 1]) { const [a, b] = L(sx * 3.5, 0); B.box(a, 0, b, 0.4, 3.4, 0.4, rE, szary); } B.box(p[0], 3.4, p[1], 7.6, 0.6, 0.4, rE, K("#3a3f46"));
      const [sa, sb] = L(0, 0.22); szyld(`Brama ${brG.nr} · kibice gości`, sa, 3.7, sb, rE, 6.5, 0.5, "#3a3f46", "#ffd23c");
      for (const sx of [-1, 1]) { const [a, b] = L(sx * 3.5, 0), [c, e] = L(sx * 3.5, 14); BP.sciana([a, b], [c, e], 0, 3.2, K("#6a6e72"), [21, 1, 3.2, 0], true); } // „klatka” — korytarz z siatki
      if (plan.kasaGosci) { const [a, b] = L(7, 9); const q = poloz(a, b, 3, 2.4, rE, 10); if (q) { B.box(q[0], 0, q[1], 2.6, 2.6, 2.2, rE, K("#d8d4cc")); const [c, e] = lok(q[0], q[1], rE)(0, 1.12); szyld("Kasa gości", c, 2.1, e, rE, 2.4, 0.4, "#3a3f46", "#ffd23c"); } } }
  }

  // ——— PARKINGI: prawdziwe z OSM + nowe place ———
  let miejscDoRozstawienia = plan.parkingi.reduce((a, p) => a + p.miejsc, 0);
  const zaj = plan.zajetoscParkingu, maxAut = k.lekka ? 70 : 220;
  let nrP = 1;
  for (const po of parkOsm) { // OSM: oznaczenie i auta w rzędach wewnątrz wielokąta
    if (auta.length >= maxAut) break;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of po) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (Math.hypot(cx, cz) > 220 || (x1 - x0) * (z1 - z0) < 120) continue;
    const wew = (x: number, z: number) => { let w = false; for (let i = 0, j = po.length - 1; i < po.length; j = i++) { const [xi, zi] = po[i], [xj, zj] = po[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi) w = !w; } return w; };
    const wzd = x1 - x0 >= z1 - z0; let n = 0;
    for (let a = (wzd ? x0 : z0) + 2; a < (wzd ? x1 : z1) - 2 && auta.length < maxAut; a += 2.6) for (let b = (wzd ? z0 : x0) + 3; b < (wzd ? z1 : x1) - 3; b += 6.5) {
      const x = wzd ? a : b, z = wzd ? b : a; if (!wew(x, z) || !wew(x + 1.5, z + 1.5) || !wew(x - 1.5, z - 1.5)) continue;
      n++; miejscDoRozstawienia--; if (r() < zaj) auto(x, z, wzd ? 0 : Math.PI / 2, r() < 0.12 ? 2 : r() < 0.5 ? 1 : 0);
    }
    if (n >= 6) { elementy++; const tx = `P${nrP++}` + (nrP === 2 && plan.parkingi[0].dla === "kibice" ? " · kibice" : ""); const [px, pz] = [cx, cz]; B.box(px, 0, pz, 0.12, 2.6, 0.12, 0, szary); szyld(tx, px, 2.6, pz, rotStr(-px, -pz) + Math.PI, 1.6, 0.6, "#1d4fa8", "#ffffff"); }
  }
  // nowe place (tylko gdy prawdziwych miejsc brakuje): asfalt / płyty / szuter / trawa z białymi liniami
  const NAW: Record<string, string> = { asfalt: "#4a4d52", plyty: "#8d8f8a", szuter: "#a89a82", trawa: k.snieg ? "#e8eef2" : "#6f8f4a", wielopoziomowy: "#4a4d52" };
  for (const pp of plan.parkingi) {
    if (miejscDoRozstawienia <= 0 && pp.dla === "kibice" && nrP > 1) continue;
    const ile = Math.min(pp.miejsc, pp.dla === "kibice" ? Math.max(10, miejscDoRozstawienia) : pp.miejsc), rzedy = pp.dla === "autokary" || pp.dla === "media" ? 1 : ile > 60 ? 4 : 2;
    const wMiejsca = pp.dla === "autokary" || pp.dla === "media" ? 4.2 : 2.6, dlRz = Math.min(80, Math.ceil(ile / rzedy) * wMiejsca), glRz = pp.dla === "autokary" || pp.dla === "media" ? 14 : 5.2;
    const w = Math.max(10, dlRz), dd = rzedy * glRz + (rzedy > 1 ? 6 * Math.ceil(rzedy / 2) : 2);
    const kier = pp.dla === "goscie" ? { nx: 1, nz: 0 } : pp.dla === "media" || pp.dla === "vip" ? { nx: 0, nz: 1 } : wej;
    const R = zasiegStrony(kier.nx, kier.nz) + 14 + dd / 2, rot = rotStr(kier.nx, kier.nz);
    const [sx, sz] = lok(kier.nx * R, kier.nz * R, rot)((r() - 0.5) * 30, 0);
    if (pp.nawierzchnia === "wielopoziomowy") { // parking wielopoziomowy (poziom 5): 4 kondygnacje z otwartymi bokami
      const p = poloz(sx, sz, 40, 30, rot, 90, 2); if (!p) continue; elementy++;
      for (let f = 0; f < 4; f++) { B.box(p[0], f * 3, p[1], 40, 0.35, 30, rot, K("#b9b4aa")); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) { const [c, e] = lok(p[0], p[1], rot)(a * 19, b * 14); B.box(c, f * 3 + 0.35, e, 0.5, 2.65, 0.5, rot, K("#a9a49a")); } }
      B.box(p[0], 12, p[1], 40, 0.4, 30, rot, K("#b9b4aa")); szyld("Parking wielopoziomowy", p[0], 13.2, p[1], rot, 10, 1, "#1d4fa8"); continue;
    }
    const p = poloz(sx, sz, w, dd, rot, 110, 1); if (!p) continue; elementy++;
    const L = lok(p[0], p[1], rot); B.box(p[0], 0.02, p[1], w, 0.03, dd, rot, K(NAW[pp.nawierzchnia] ?? "#4a4d52"));
    for (let rz = 0; rz < rzedy; rz++) {
      const b0 = -dd / 2 + 1 + glRz / 2 + rz * glRz + Math.floor(rz / 2) * 6 + (rz % 2 ? 0 : 0), naRz = Math.floor(w / wMiejsca);
      for (let m = 0; m < naRz; m++) {
        const a0 = -w / 2 + wMiejsca / 2 + m * wMiejsca;
        if (pp.nawierzchnia !== "trawa" && pp.nawierzchnia !== "szuter") { const [c, e] = L(a0 - wMiejsca / 2, b0); B.box(c, 0.05, e, 0.1, 0.01, glRz * 0.9, rot, K("#e8e8e0")); }
        if (r() > zaj || auta.length >= maxAut) continue;
        const [c, e] = L(a0, b0);
        if (pp.dla === "autokary" || pp.dla === "media") continue; // autokary i wozy TV osobno (służby)
        auto(c, e, rot + (rz % 2 ? Math.PI : 0), pp.dla === "vip" ? (r() < 0.5 ? 2 : 1) : r() < 0.1 ? 2 : r() < 0.55 ? 1 : 0, pp.dla === "vip" ? ["#1a1a1e", "#2a2a2e", "#d8d8d4"][Math.floor(r() * 3)] : undefined);
      }
    }
    const [c, e] = L(-w / 2 + 0.6, -dd / 2 + 0.6); B.box(c, 0, e, 0.12, 2.6, 0.12, rot, szary);
    szyld(pp.dla === "kibice" ? `Parking ${pp.nazwa}` : pp.dla === "vip" ? "Parking VIP" : pp.dla === "goscie" ? "Parking gości" : pp.dla === "autokary" ? "Autokary" : "Wozy TV", c, 2.6, e, rot + Math.PI, 2.6, 0.55, "#1d4fa8");
    miejscDoRozstawienia -= rzedy * Math.floor(w / wMiejsca);
    // służby na swoich placach
    if (pp.dla === "media") for (let i = 0; i < plan.sluzby.wozyTV; i++) { const [a, b] = L(-w / 2 + 3 + i * 4.4, 0); pojazd(a, b, rot, 9, 2.5, 3.6, bialy, kol1, "talerz"); }
    if (pp.dla === "autokary") { if (plan.sluzby.autokarGosci) { const [a, b] = L(-w / 2 + 3, 0); pojazd(a, b, rot, 12, 2.55, 3.5, K(["#e8e8e8", "#1d3f94", "#2a2a2e"][Math.floor(r() * 3)]), K("#c8102e")); }
      const [a, b] = L(w / 2 - 3, 0); pojazd(a, b, rot, 12, 2.55, 3.5, kol1, kol2); } // autokar drużyny gospodarzy w barwach klubu
    if (pp.dla === "goscie") for (let i = 0; i < Math.min(6, plan.sluzby.autokaryKibicowGosci); i++) { const [a, b] = L(-w / 2 + 3 + i * 4, -dd / 2 + 7); pojazd(a, b, rot, 12, 2.55, 3.4, K("#d8d8d4"), K("#3a6ab0")); }
  }

  // ——— GASTRONOMIA wzdłuż drogi od bram (dzień meczowy: otwarte; zwykły dzień: zamknięte, markizy zwinięte — te same budki) ———
  const zap = (i: number, n: number) => lok(wejscie.x, wejscie.z, rW)(((i + 0.5) / Math.max(1, n) - 0.5) * rozstaw * 1.1, 10 + (i % 2) * 6);
  plan.gastronomia.forEach((g, i) => {
    const [a, b] = zap(i, plan.gastronomia.length), kol = K(g.kolor), rot = rW + Math.PI; // przodem do bram
    const wymiar: [number, number] = g.rodzaj === "foodtruck" ? [6.4, 3] : g.rodzaj === "kiosk" || g.rodzaj === "piwo" ? [4, 3] : [3.2, 3.2];
    const p = poloz(a, b, wymiar[0], wymiar[1], rot, 40); if (!p) return; elementy++;
    if (g.rodzaj === "foodtruck") foodtruck(p[0], p[1], rot, kol); else if (g.rodzaj === "kiosk" || g.rodzaj === "piwo") { B.box(p[0], 0, p[1], 3.8, 2.6, 2.6, rot, kol, WITRYNA(11 + i)); B.box(p[0], 2.6, p[1], 4.2, 0.2, 3, rot, bialy); } else budka(p[0], p[1], rot, kol);
    const [c, e] = lok(p[0], p[1], rot)(0, wymiar[1] / 2 + 0.05); szyld(g.nazwa, c, g.rodzaj === "foodtruck" ? 2.95 : 2.75, e, rot, Math.min(3.6, wymiar[0]), 0.42, g.kolor, "#ffffff");
    if (plan.meczowy && !k.lekka) for (let s2 = 0; s2 < 3; s2++) { const [x, z] = lok(p[0], p[1], rot)((r() - 0.5) * 2, wymiar[1] / 2 + 1.5 + s2 * 0.9); B.box(x, 0, z, 0.5, 0.75, 0.5, 0, K("#5a5e62")); B.walec(x, 0.75, z, 0.32, 0.32, 0.04, 8, bialy); } // stoliki barowe
  });
  // ——— SKLEP KIBICA ———
  if (plan.sklep) {
    const sk = plan.sklep, [a, b] = lok(wejscie.x, wejscie.z, rW)(-rozstaw * 0.38, sk.rodzaj === "megastore" ? 24 : 8), rot = rW + Math.PI;
    const W = sk.rodzaj === "megastore" ? 28 : sk.rodzaj === "sklep" ? 16 : sk.rodzaj === "pawilon" ? 10 : sk.rodzaj === "kontener" ? 6 : 2.4, D = sk.rodzaj === "megastore" ? 14 : sk.rodzaj === "sklep" ? 9 : sk.rodzaj === "pawilon" ? 6 : sk.rodzaj === "kontener" ? 2.5 : 1.4;
    const p = poloz(a, b, W, D, rot, 60, 1.5);
    if (p) { elementy++;
      if (sk.rodzaj === "stolik") { B.box(p[0], 0, p[1], 2, 0.8, 0.9, rot, bialy); B.box(p[0], 0.8, p[1], 2.2, 1.2, 0.05, rot, kol1); szyld(sk.nazwa, p[0], 2.3, p[1], rot, 2.2, 0.4, k.kol1); }
      else if (sk.rodzaj === "kontener") { kontener(p[0], p[1], rot, kol1); const [c, e] = lok(p[0], p[1], rot)(0, 1.3); szyld("Sklep kibica", c, 2.2, e, rot, 4, 0.5, k.kol2, k.kol1); }
      else { const H = sk.rodzaj === "megastore" ? 7 : sk.rodzaj === "sklep" ? 4.2 : 3.4; B.box(p[0], 0, p[1], W, H, D, rot, K("#efede6"), WITRYNA(31)); B.box(p[0], H, p[1], W + 0.4, 0.5, D + 0.4, rot, kol1);
        const [c, e] = lok(p[0], p[1], rot)(0, D / 2 + 0.25); szyld(sk.rodzaj === "megastore" ? `Megastore ${k.skrot ?? ""}`.trim() : "Sklep kibica", c, H + 0.25, e, rot, Math.min(W * 0.8, 12), sk.rodzaj === "megastore" ? 1.6 : 0.8, k.kol1, "#ffffff", k.kol2); }
    }
  }
  // ——— SANITARIATY ———
  const nTT = Math.min(plan.toalety.toiToi, k.lekka ? 6 : 16);
  if (nTT) { const [a, b] = lok(wejscie.x, wejscie.z, rW)(rozstaw * 0.55, 3); const p = poloz(a, b, nTT * 1.3, 1.4, rW, 50); if (p) { elementy++; for (let i = 0; i < nTT; i++) { const [c, e] = lok(p[0], p[1], rW)(-nTT * 0.65 + 0.65 + i * 1.3, 0); toiToi(c, e, rW, K(i % 5 === 4 ? "#2f8a3a" : "#2d6db5")); } } }
  if (plan.toalety.pawilon) { const [a, b] = lok(wejscie.x, wejscie.z, rW)(-rozstaw * 0.55, 4); const p = poloz(a, b, 9, 4.5, rW + Math.PI, 60); if (p) { elementy++; B.box(p[0], 0, p[1], 9, 3, 4.5, rW + Math.PI, K("#dfe6e0"), BLOK(41, 3)); const [c, e] = lok(p[0], p[1], rW + Math.PI)(0, 2.3); szyld("WC  ·  Toalety", c, 2.4, e, rW + Math.PI, 3, 0.45, "#1d4fa8"); } }
  // ——— STREFA KIBICA ———
  if (plan.strefaKibica) {
    const sk = plan.strefaKibica, [a, b] = lok(wejscie.x, wejscie.z, rW)(rozstaw * 0.15, 26); const p = poloz(a, b, 26, 18, rW, 70, 1.5);
    if (p) { elementy++; const L = lok(p[0], p[1], rW);
      B.box(p[0], 0.02, p[1], 26, 0.03, 18, rW, K(k.snieg ? "#dfe4e8" : "#9aa38a"));
      if (sk.namiot) { const [c, e] = L(-7, -3); B.box(c, 0, e, 6, 2.4, 6, rW, bialy); B.walec(c, 2.4, e, 4.3, 0.05, 2.2, 4, kol1); }
      if (sk.scena) { const [c, e] = L(6, -5); B.box(c, 0, e, 9, 1.1, 5, rW, ciemny); for (const sx of [-1, 1]) { const [f, g] = L(6 + sx * 4.3, -5); B.box(f, 1.1, g, 0.25, 4, 0.25, rW, stal); } B.box(c, 5.1, e, 9.4, 0.3, 5.4, rW, ciemny); szyld(`Strefa kibica ${k.skrot ?? ""}`.trim(), c, 4.5, e + 0, rW, 7, 0.7, k.kol1, "#ffffff", k.kol2); }
      if (sk.dmuchaniec) { const [c, e] = L(-6, 5); B.box(c, 0, e, 5, 1.2, 5, rW, K("#e23a3a")); for (const a2 of [-1, 1]) for (const b2 of [-1, 1]) { const [f, g] = L(-6 + a2 * 2.3, 5 + b2 * 2.3); B.walec(f, 1.2, g, 0.45, 0.45, 1.8, 8, K(["#f2c230", "#2f7dd1"][(a2 + b2 + 2) % 2])); B.walec(f, 3, g, 0.5, 0.05, 0.6, 8, K("#2f8a3a")); } }
      if (sk.radarStrzalu) { const [c, e] = L(6, 5); for (const sx of [-1, 1]) { const [f, g] = L(6 + sx * 1.5, 5.5); B.box(f, 0, g, 0.1, 1.5, 0.1, rW, bialy); } B.box(c, 1.5, e + 0, 3.1, 0.1, 0.1, rW, bialy); BP.box(c, 0, e, 3, 1.5, 0.05, rW, K("#2a2e33"), [21, 1, 1.5, 0]); }
      if (sk.stoiskoAkademii) { const [c, e] = L(0, 7); B.box(c, 0, e, 3, 2.2, 3, rW, kol2); B.walec(c, 2.2, e, 2.2, 0.05, 1, 4, kol1); }
    }
  }
  // ——— MUZEUM, HOTEL ———
  if (plan.muzeum) { const [a, b] = lok(0, zasiegStrony(0, 1) + 22, 0)(-DL * 0.25, 0); const p = poloz(a, b, 22, 13, Math.PI, 90, 2); if (p) { elementy++; B.box(p[0], 0, p[1], 22, 8, 13, Math.PI, K("#d8d0c0"), BLOK(51, 6)); B.box(p[0], 8, p[1], 22.6, 0.6, 13.6, Math.PI, kol1); const [c, e] = lok(p[0], p[1], Math.PI)(0, 6.6); szyld("Muzeum klubu", c, 6.2, e, Math.PI, 8, 1, k.kol1, "#ffffff", k.kol2); } }
  if (plan.hotel) { const [a, b] = lok(0, zasiegStrony(0, 1) + 26, 0)(DL * 0.3, 0); const p = poloz(a, b, 32, 13, Math.PI, 100, 2); if (p) { elementy++; B.box(p[0], 0, p[1], 32, 16, 13, Math.PI, K("#e8e4da"), BLOK(61, 10)); B.box(p[0], 16, p[1], 32.4, 0.5, 13.4, Math.PI, ciemny); const [c, e] = lok(p[0], p[1], Math.PI)(0, 6.6); szyld(`Hotel ${k.skrot ?? ""}`.trim(), c, 14.6, e, Math.PI, 9, 1.2, "#2a2e33", "#ffffff"); } }
  // ——— punkt medyczny, informacja, depozyt, stojaki rowerowe ———
  const przyBramie = (dx: number, dz: number, w: number, dd: number) => { const [a, b] = lok(wejscie.x, wejscie.z, rW)(dx, dz); return poloz(a, b, w, dd, rW + Math.PI, 30); };
  if (plan.punktMedyczny) { const p = przyBramie(-rozstaw * 0.2, 5, 4, 2.6); if (p) { elementy++; kontener(p[0], p[1], rW + Math.PI, bialy, 4, 2.4); const [c, e] = lok(p[0], p[1], rW + Math.PI)(0, 1.24); szyld("Punkt medyczny", c, 2.2, e, rW + Math.PI, 3, 0.45, "#ffffff", "#2f8a3a", "#2f8a3a"); } }
  if (plan.depozyt) { const p = przyBramie(rozstaw * 0.25, 4, 4, 2.6); if (p) { elementy++; kontener(p[0], p[1], rW + Math.PI, szary, 4, 2.4); const [c, e] = lok(p[0], p[1], rW + Math.PI)(0, 1.24); szyld("Depozyt", c, 2.2, e, rW + Math.PI, 2.6, 0.45, "#3a3f46"); } }
  if (plan.punktInfo) { const p = przyBramie(0, 14, 2.4, 2.4); if (p) { elementy++; B.walec(p[0], 0, p[1], 1.1, 1.1, 2.5, 8, kol1); szyld("Informacja", p[0], 2.9, p[1] + 0, rW + Math.PI, 2.2, 0.4, k.kol2, k.kol1); } }
  for (let i = 0; i < plan.stojakiRowerowe; i++) { const p = przyBramie(-rozstaw * 0.45 + i * 5, 4, 4, 1.4); if (!p) continue; elementy++; for (let j = 0; j < 5; j++) { const [c, e] = lok(p[0], p[1], rW)(-1.6 + j * 0.8, 0); B.box(c, 0, e, 0.05, 0.75, 0.7, rW, stal); } }
  // ——— SŁUŻBY dnia meczowego przy bramach ———
  for (let i = 0; i < plan.sluzby.karetki; i++) { const p = przyBramie(-rozstaw * 0.3 - i * 4, 9, 3, 7); if (p) pojazd(p[0], p[1], rW, 6.4, 2.2, 2.9, K("#f2d21b"), K("#2f8a3a"), "koguty"); }
  for (let i = 0; i < plan.sluzby.radiowozy; i++) { const p = brG ? poloz(zasiegStrony(1, 0) + 14 + (i % 3) * 3, -12 + Math.floor(i / 3) * 7, 2.2, 5, 0, 30) : przyBramie(rozstaw * 0.3 + i * 3, 12, 2.2, 5); if (p) pojazd(p[0], p[1], 0, 4.7, 1.85, 1.5, K("#e8eaee"), K("#1d4fa8"), "koguty"); }
  for (let i = 0; i < plan.sluzby.furgonetkiPolicji; i++) { const p = poloz(zasiegStrony(1, 0) + 22 + (i % 2) * 3.4, -16 + Math.floor(i / 2) * 7.5, 2.4, 6.2, 0, 34); if (p) pojazd(p[0], p[1], 0, 6, 2.1, 2.6, K("#1f3f80"), K("#e8eaee"), "koguty"); }
  if (plan.sluzby.strazPozarna) { const p = przyBramie(rozstaw * 0.4, 16, 3, 9); if (p) pojazd(p[0], p[1], rW, 8.5, 2.5, 3.2, K("#c81e1e"), bialy); }

  // ——— NIŻSZE LIGI: otoczenie boiska ———
  const nz = plan.nizsze;
  if (nz) {
    const zP = plot ? plot.zS : zasiegStrony(0, 1) + 4;
    // stolik „kasy” przy furtce: działacz, rolka biletów, parasol
    if (nz.kasaStolik) { const p = przyBramie(2.5, 1.6, 2.4, 2); if (p) { elementy++; const rot = rW + Math.PI; B.box(p[0], 0, p[1], 1.4, 0.75, 0.7, rot, K("#d8d4cc")); B.walec(p[0], 0, p[1], 0.03, 0.03, 2.2, 6, stal); B.walec(p[0], 2.2, p[1], 1.3, 0.05, 0.4, 8, kol1);
      const [c, e] = lok(p[0], p[1], rot)(0, 0.36); if (nz.tablicaRecznaPrzyKasie) szyld(nz.bilet, c, 0.55, e, rot, 1.2, 0.3, "#ffffff", "#c8102e"); } }
    // banery lokalnych firm na płocie od strony boiska: bok bez trybuny (N, potem za bramkami), z dala od trybun i budynku klubowego
    if (plot) {
      const ban = nz.banery.slice(0, k.lekka ? 6 : 12), tla = ["#ffffff", "#f3e7c9", "#1e3d8f", "#2f6b35", "#c8102e", "#f2c230", "#13808a"];
      const kolizja = (x: number, z: number) => k.obrysy.some((o) => x > o.min.x - 2 && x < o.max.x + 2 && z > o.min.z - 2 && z < o.max.z + 2) || (!!bk && Math.abs(x - bk.x) < bk.w / 2 + 3 && Math.abs(z - bk.z) < bk.d / 2 + 3);
      const boki: { a: [number, number]; b: [number, number]; rot: number }[] = [
        { a: [-plot.xW + 4, -plot.zN + 0.12], b: [plot.xE - 4, -plot.zN + 0.12], rot: 0 },
        { a: [-plot.xW + 0.12, -plot.zN + 4], b: [-plot.xW + 0.12, plot.zS - 4], rot: Math.PI / 2 },
        { a: [plot.xE - 0.12, plot.zS - 4], b: [plot.xE - 0.12, -plot.zN + 4], rot: -Math.PI / 2 },
      ];
      let i = 0;
      for (const bok of boki) {
        const L = Math.hypot(bok.b[0] - bok.a[0], bok.b[1] - bok.a[1]), dlB = 3.2, krok = dlB + 0.5, n = Math.floor(L / krok), off = (L - n * krok) / 2;
        for (let j = 0; j < n && i < ban.length; j++) {
          const t = (off + krok * (j + 0.5)) / L, x = bok.a[0] + (bok.b[0] - bok.a[0]) * t, z = bok.a[1] + (bok.b[1] - bok.a[1]) * t;
          if (kolizja(x, z) || r() < 0.35) continue; // nie każde przęsło ma baner
          const tlo = tla[(i + Math.floor(r() * 3)) % tla.length], jasne = tlo === "#ffffff" || tlo === "#f3e7c9" || tlo === "#f2c230";
          const [bx, bz] = lok(x, z, bok.rot)(0, -0.03); B.box(bx, 0.3, bz, dlB, 0.92, 0.02, bok.rot, K("#d8d8d0"));
          szyld(ban[i], x, 0.76, z, bok.rot, dlB, 0.9, tlo, jasne ? ["#c8102e", "#1d3f94", "#2a2e33"][i % 3] : "#ffffff"); i++; elementy++;
        }
      }
    }
    // maty za bramkami: banery położone na trawie (≥ 1 m za siatką — przepisy gry), czytelne z kamery
    nz.maty.forEach((t, i) => { const sx = i % 2 ? 1 : -1, x = sx * (DL / 2 + 4.2); /* ≥ 1 m za najgłębszą siatką (2,4 m) */ const uv = nap.dodaj(t, "#ffffff", k.kol1, k.kol2); if (uv) szyldy.push({ p: new THREE.Vector3(x, 0.06, (r() - 0.5) * 6), rot: sx > 0 ? -Math.PI / 2 : Math.PI / 2, w: 5, h: 1, uv, poziomo: true }); elementy++; });
    // toi-toi, rowery, auta na trawie, gablota, malowarka, kosiarka, bramki juniorskie, wiata, ławki, beczka
    for (let i = 0; i < nz.toiToi; i++) { const p = poloz(-DL / 2 - 6 + i * 1.4, zP + 3, 1.3, 1.3, 0, 30); if (p) { toiToi(p[0], p[1], Math.PI, K(i % 2 ? "#2d6db5" : "#2f8a3a")); elementy++; } }
    for (let i = 0; i < Math.min(nz.rowery, k.lekka ? 4 : 14); i++) { const p = poloz(wejscie.x + (i - nz.rowery / 2) * 0.8 + (wej.nx ? 0 : 6), wejscie.z + (wej.nz ? wej.nz * 1.5 : 6), 0.6, 1.8, rW + Math.PI / 2, 12, 0.2); if (!p) continue; const rr = rW + Math.PI / 2 + (r() - 0.5) * 0.3, L = lok(p[0], p[1], rr);
      for (const b of [-0.55, 0.55]) { const [c, e] = L(0, b); B.walec(c, 0.34, e, 0.34, 0.34, 0.04, 8, ciemny); } B.belka(L(0, -0.55), L(0, 0.5), 0.6, 0.05, 0.05, K(["#c8102e", "#1d3f94", "#2a2e33", "#e8e8e0", "#2f8a3a"][i % 5])); elementy++; }
    for (let i = 0; i < Math.min(nz.autaNaTrawie, k.lekka ? 10 : 40); i++) { const p = poloz(wejscie.x + (wej.nx ? wej.nx * 10 : -30 + i * 2.7), wejscie.z + (wej.nz ? wej.nz * 10 : -30 + i * 2.7), 2, 4.6, rW + Math.PI / 2, 40, 0.3); if (p) auto(p[0], p[1], rW + Math.PI / 2 + (r() - 0.5) * 0.25, r() < 0.15 ? 3 : r() < 0.5 ? 1 : 0); }
    if (nz.gablota) { const p = przyBramie(-3.5, 1.2, 1.6, 0.6); if (p) { elementy++; const rot = rW + Math.PI; B.box(p[0], 0, p[1], 0.08, 1.2, 0.08, rot, ciemny); B.box(p[0], 1.1, p[1], 1.4, 1, 0.14, rot, kol1); const [c, e] = lok(p[0], p[1], rot)(0, 0.08); szyld(`${klub.nazwa.slice(0, 22)} zaprasza`, c, 1.6, e, rot, 1.3, 0.3, "#ffffff", k.kol1); } }
    if (nz.malowarka) { const p = poloz(-DL / 2 + 6, SZ / 2 + 4.5, 0.8, 1.4, 0.3, 14, 0.3); if (p) { elementy++; B.box(p[0], 0.2, p[1], 0.5, 0.45, 0.9, 0.3, K("#f2d21b")); B.belka([p[0], p[1]], [p[0] - 0.3, p[1] - 1], 0.6, 0.04, 0.04, ciemny); B.box(p[0] + 0.2, 0, p[1] + 0.4, 0.6, 0.35, 0.45, 0, bialy); } } // + worek wapna
    if (nz.kosiarka) { const p = poloz(-DL / 2 - 6, -SZ / 2 - 6, 1.4, 2.4, 0.2, 30, 0.5); if (p) { elementy++; if (nz.kosiarka === "traktorek") { B.box(p[0], 0.3, p[1], 1, 0.6, 1.8, 0.2, K("#2f8a3a")); B.box(p[0], 0.9, p[1], 0.5, 0.15, 0.6, 0.2, ciemny); B.box(p[0], 0.15, p[1], 1.2, 0.2, 1.2, 0.2, K("#5a5e62")); } else { B.box(p[0], 0.1, p[1], 0.55, 0.35, 0.7, 0.2, K("#c81e1e")); B.belka([p[0], p[1]], [p[0], p[1] + 1.1], 0.9, 0.03, 0.03, ciemny); } } }
    for (let i = 0; i < nz.bramkiJuniorskie; i++) { const p = poloz((i ? 1 : -1) * (DL / 4), -(SZ / 2 + 5.5), 5.4, 1.6, 0, 18, 0.3); if (!p) continue; elementy++; const L = lok(p[0], p[1], 0); for (const sx of [-1, 1]) { const [c, e] = L(sx * 2.5, 0); B.box(c, 0, e, 0.08, 2, 0.08, 0, bialy); const [f, g] = L(sx * 2.5, -1.2); B.belka([c, e], [f, g], 0, 0.06, 0.06, bialy); } B.box(p[0], 1.96, p[1], 5.08, 0.08, 0.08, 0, bialy); const [c, e] = L(0, -0.6); BP.box(c, 0.02, e, 5, 1.9, 0.02, 0, K("#e8e8e0"), [21, 1, 1.9, 0]); }
    if (nz.wiataKibicow) { const p = poloz(DL / 4, zP - 2.5, 10, 3, Math.PI, 20, 0.5); if (p) { elementy++; for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) { const [c, e] = lok(p[0], p[1], Math.PI)(sx * 4.8, sz2 * 1.3); B.box(c, 0, e, 0.12, 2.5 + (sz2 > 0 ? 0.3 : 0), 0.12, 0, stal); } B.box(p[0], 2.55, p[1], 10.4, 0.08, 3.2, Math.PI, K("#9ab0c0")); for (let j = 0; j < 3; j++) { const [c, e] = lok(p[0], p[1], Math.PI)(-3.3 + j * 3.3, 0.4); B.box(c, 0.42, e, 2.8, 0.06, 0.35, Math.PI, drewno); } } }
    for (let i = 0; i < nz.lawkiKibicow; i++) { const p = poloz(-DL / 3 + i * 9, zP - 2, 2.2, 0.7, Math.PI, 16, 0.4); if (!p) continue; elementy++; B.box(p[0], 0.42, p[1], 2, 0.06, 0.4, Math.PI, drewno); for (const sx of [-0.8, 0.8]) { const [c, e] = lok(p[0], p[1], Math.PI)(sx, 0); B.box(c, 0, e, 0.12, 0.42, 0.35, Math.PI, K("#9a9d98")); } }
    if (nz.beczkaWody) { const p = poloz(-DL / 2 + 2, SZ / 2 + 5, 0.9, 0.9, 0, 12, 0.3); if (p) { elementy++; B.walec(p[0], 0, p[1], 0.4, 0.4, 0.9, 10, K("#2d6db5")); } }
  }

  // ——— złożenie: 1 siatka brył, auta (instancje), 1 siatka napisów ———
  const g = new THREE.Group(); g.name = "mini-miasto";
  const u = noweUniformy(); u.uSnieg.value = sn ? 0.85 : 0; u.uMokro.value = k.deszcz ? 0.8 : 0; u.uCiemno.value = k.noc ? 1 : k.wieczor ? 0.45 : 0; u.uOkna.value = k.noc ? 0.75 : k.wieczor ? 0.4 : 0.05;
  g.userData.uOtoczenia = u; let tr = 0, wyw = 0;
  if (!B.pusta) { const m = new THREE.Mesh(B.geometria(), materialBryl(u)); m.castShadow = !k.lekka; m.receiveShadow = true; m.name = "mini-miasto:bryly"; g.add(m); tr += B.trojkaty; wyw++; }
  if (!BP.pusta) { const m = new THREE.Mesh(BP.geometria(), materialBryl(u, true)); m.name = "mini-miasto:siatki"; g.add(m); tr += BP.trojkaty; wyw++; }
  for (const im of zbudujAuta(auta, u)) { im.castShadow = !k.lekka; g.add(im); wyw++; tr += ((im as THREE.InstancedMesh).geometry.index ? (im as THREE.InstancedMesh).geometry.index!.count : (im as THREE.InstancedMesh).geometry.attributes.position.count) / 3 * (im as THREE.InstancedMesh).count; }
  if (szyldy.length) {
    const pos: number[] = [], uvs: number[] = [], nor: number[] = [];
    for (const z of szyldy) {
      const c = Math.cos(z.rot), s2 = Math.sin(z.rot), hw = z.w / 2, hh = z.h / 2;
      const P = (a: number, b: number): [number, number, number] => z.poziomo ? [z.p.x + a * c - b * s2, z.p.y, z.p.z - a * s2 - b * c] : [z.p.x + a * c, z.p.y + b, z.p.z - a * s2]; // poziomo: „góra” napisu od czytającego
      const v = [P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh)], [u0, v0, u1, v1] = z.uv, t = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      const n = z.poziomo ? [0, 1, 0] : [s2, 0, c];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v[i]); uvs.push(...t[i]); nor.push(...n); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.computeBoundingSphere();
    const tex = new THREE.CanvasTexture(nap.c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = k.lekka ? 1 : 4;
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, emissive: k.noc || k.wieczor ? 0xffffff : 0x000000, emissiveMap: k.noc || k.wieczor ? tex : null, emissiveIntensity: k.noc ? 0.55 : 0.25, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.name = "mini-miasto:napisy"; m.userData.wyposazenie = "reklamy"; m.receiveShadow = !k.lekka; // maty za bramkami wolno w pasie (tester kolizji boiska)
      g.add(m); tr += pos.length / 9; wyw++;
  }
  // znacznik dla zwiedzania (ujęcie „Wejście i kasy”) i studia grafiki
  const stat: StatMiniMiasta = { elementy, trojkaty: Math.round(tr), auta: auta.length, napisy: szyldy.length, wywolania: wyw, pominiete, osm: !!d, strona: wej.k };
  grupa.userData.miniMiasto = { wejscie, stat, ciekawostki: plan.ciekawostki.slice(0, 6) };
  grupa.add(g);
  return plan;
}
