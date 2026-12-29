// 2.2.0 UBIÓR: rezerwowi na ławce w hali i na plaży — ta sama ścieżka co 11 × 11 (generator ubioru → opcjeModeluUbioru / warstwyPoUtworzeniu
// → nalozWierzch): strój meczowy, na nim ZNACZNIK w kolorze innym niż obie drużyny i sędziowie. Dotąd ławki obu dyscyplin stały puste.
// Źródła: FIFA Futsal Laws of the Game 2025-26 (Law 4 pkt 4 „A bib must be worn over the shirt to identify the substitutes…”), Beach
// Soccer Laws of the Game 2024/25 (Law 4: znacznik na koszulce, kolor inny niż koszulki obu drużyn i niż znaczniki rywali; bez obuwia — boso także
// na ławce: MODEL dla rezerwowych).
import * as THREE from "three";
import type { StanGry } from "../../engine/types";
import { kolorZnacznika, ubiorZawodnika } from "../../engine/generatorUbioru";
import { TEMP_HALI } from "../../engine/generatorUbioru/wspolne";
import { roznicaKolorow } from "../strojeDane";
import { producentKlubu } from "../../engine/generatorReklamStroju/sponsorzyKlubu";
import { nalozWierzch, opcjeModeluUbioru, opaskiStop3d, piasekNaPostaci, strojUbioru, warstwyPoUtworzeniu, warunkiUbioru } from "../ubior3d";
import { ladujModele, ustawLod } from "../three/pilkarzModel";
import { stworzPostac, ustawPozeZdjecia, type PozaZdjecia } from "../three/zawodnik3d";
import { wyglad3D } from "../three/zawodnik3d";
import type { strojeMeczuFP } from "./strojeFP";

/** Kolor znacznika: inny niż koszulki obu drużyn, bramkarzy i sędziów (te same kolory do wyboru co w 11 × 11). */
export function znacznikFP(st: NonNullable<ReturnType<typeof strojeMeczuFP>>, sd: 0 | 1): string {
  const K = [...(sd ? [znacznikFP(st, 0)] : []), st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia].map((k) => (typeof k === "string" ? k : k.baza)), wl = (sd ? st.gosc : st.dom).pole;
  const pierwszy = kolorZnacznika(strojUbioru(wl), {}), kand = [pierwszy, "#d4ff1e", "#ff6d00", "#1e88e5", "#ff3d8b", "#8e24aa", "#00bfa5"], min = (k: string) => Math.min(...K.map((x) => roznicaKolorow(k, x)));
  return kand.find((k) => min(k) >= 150) ?? kand.reduce((a, b) => (min(b) > min(a) ? b : a));
}
export interface DaneLawkiFP { s: StanGry; lawka: [string[], string[]]; stroje: NonNullable<ReturnType<typeof strojeMeczuFP>>; miejsca: { dom: { x0: number; x1: number; z: number }; gosc: { x0: number; x1: number; z: number } }; plaza: boolean; temp?: number; poziom: number; nazwy: [string, string] }
/** Zawodnik, który gra, nie siedzi jednocześnie na ławce. */
export function odswiezLawkeFP(g: THREE.Object3D | undefined, naBoisku: ReadonlySet<string>): void { if (g) g.userData.graja = naBoisku; (g?.userData.siedza as Map<string, THREE.Object3D> | undefined)?.forEach((o, id) => { o.visible = !naBoisku.has(id); }); }
/** Rezerwowi (do 7 na drużynę, słaby telefon 4) dosiadają się, gdy model postaci jest wczytany. */
export function rezerwowiNaLawceFP(d: DaneLawkiFP, lekka: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = "rezerwowi-fp"; const ROZ = 0.575, POZY: PozaZdjecia[] = ["siedzi", "sluchaSiedzi", "siedziRekeSkrzyz"] as PozaZdjecia[];
  const siedza = new Map<string, THREE.Object3D>(); g.userData.siedza = siedza; // id → postać (wejście na boisko chowa ją na ławce)
  void ladujModele().then(() => { for (const sd of [0, 1] as const) {
    const kpl = sd ? d.stroje.gosc : d.stroje.dom, m = sd ? d.miejsca.gosc : d.miejsca.dom, kl = Object.values(d.s.kluby).find((k) => k.nazwa === d.nazwy[sd]); let marka: string | undefined; try { marka = kl ? producentKlubu(d.s, kl) : undefined; } catch { marka = undefined; }
    const ile = Math.min(d.lawka[sd].length, lekka ? 4 : 7, Math.floor((m.x1 - m.x0) / ROZ)), x0 = (m.x0 + m.x1) / 2 - ((ile - 1) * ROZ) / 2;
    d.lawka[sd].slice(0, ile).forEach((id, i) => { try {
      const z = d.s.zawodnicy[id], br = z?.poz === "BR", kit = br ? kpl.br : kpl.pole, st = strojUbioru(kit, marka);
      const ub = ubiorZawodnika({ id, dna: z?.dna, wiek: z?.wiek, wzrost: z?.wzrost, kraj: z?.kraj }, { ...warunkiUbioru({ temp: d.temp ?? (d.plaza ? 24 : TEMP_HALI) }, "PZPN", d.nazwy.join("-")), hala: !d.plaza }, st, br ? "rezerwowyBramkarz" : "rezerwowy");
      const { nazwisko: _n, ...op } = opcjeModeluUbioru(ub);
      const p = stworzPostac({ ...wyglad3D(z, { poziom: d.poziom }), ...op, ...(d.plaza ? { boso: true } : { korki: "TF" as const }), koszulka: kit.baza, dodatek: kit.dodatek, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, wzor: kit.wzor, nr: z?.numer ?? 0, nazwisko: z?.nazwisko, seed: [...id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0), model: true, lekka } as Parameters<typeof stworzPostac>[0]);
      warstwyPoUtworzeniu(p.rig, ub); nalozWierzch(p.rig, { rodzaj: "znacznik", kolor: znacznikFP(d.stroje, sd), dodatek: "#ffffff", herb: false, dlugi: false, rekaw: "brak", ...(marka ? { marka } : {}) }, lekka);
      if (d.plaza) { piasekNaPostaci(p.rig, 0.4); opaskiStop3d(p.rig, { id, dna: z?.dna }); }
      p.g.position.set(x0 + i * ROZ, 0, m.z); p.g.rotation.y = Math.PI; ustawPozeZdjecia(p, POZY[(id.charCodeAt(id.length - 1) + i) % POZY.length], (i * 0.37) % 1); ustawLod(p.g, 1); g.add(p.g); siedza.set(id, p.g); p.g.visible = !(g.userData.graja as ReadonlySet<string> | undefined)?.has(id);
    } catch (e) { console.warn("[ławka FP]", id, e); } });
  } });
  return g;
}
