// 2.2.0 UBIÓR: rezerwowi na ławce w hali i na plaży — ta sama ścieżka co 11 × 11 (generator ubioru → opcjeModeluUbioru / warstwyPoUtworzeniu
// → nalozWierzch): strój meczowy, na nim ZNACZNIK w kolorze innym niż obie drużyny i sędziowie. Dotąd ławki obu dyscyplin stały puste.
// Źródła: FIFA Futsal Laws of the Game 2025-26 (Law 4 pkt 4 „A bib must be worn over the shirt to identify the substitutes…”), Beach
// Soccer Laws of the Game 2024/25 (Law 4: znacznik na koszulce, kolor inny niż koszulki obu drużyn i niż znaczniki rywali; bez obuwia — boso także
// na ławce: MODEL dla rezerwowych).
import * as THREE from "three";
import type { Klub, StanGry } from "../../engine/types";
import { budowaOsoby } from "../../engine/budowa";
import { h32 } from "../../engine/generatorUbioru/wspolne";
import { dodajAkcesoriaSztabu, opcjePostaciSztabu, ubierzSztab, ubiorSztabuKlubu } from "../ubiorSztabu3d";
import { odcienSpodni } from "../three/odziez3d";
import { zarejestrujHakOtoczenia } from "../mecz3d/haki";
import { kolorZnacznika, ubiorZawodnika } from "../../engine/generatorUbioru";
import { TEMP_HALI } from "../../engine/generatorUbioru/wspolne";
import { roznicaKolorow } from "../strojeDane";
import { producentKlubu } from "../../engine/generatorReklamStroju/sponsorzyKlubu";
import { nalozWierzch, opcjeModeluUbioru, opaskiStop3d, piasekNaPostaci, strojUbioru, warstwyPoUtworzeniu, warunkiUbioru } from "../ubior3d";
import { ladujModele, ustawLod } from "../three/pilkarzModel";
import { animuj, stworzPostac, ustawPozeZdjecia, type Postac, type PozaZdjecia } from "../three/zawodnik3d";
import { wyglad3D } from "../three/zawodnik3d";
import type { strojeMeczuFP } from "./strojeFP";

/** Kolor znacznika: inny niż koszulki obu drużyn, bramkarzy i sędziów (te same kolory do wyboru co w 11 × 11). */
export function znacznikFP(st: NonNullable<ReturnType<typeof strojeMeczuFP>>, sd: 0 | 1): string {
  const K = [...(sd ? [znacznikFP(st, 0)] : []), st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia].map((k) => (typeof k === "string" ? k : k.baza)), wl = (sd ? st.gosc : st.dom).pole;
  const pierwszy = kolorZnacznika(strojUbioru(wl), {}), kand = [pierwszy, "#d4ff1e", "#ff6d00", "#1e88e5", "#ff3d8b", "#8e24aa", "#00bfa5"], min = (k: string) => Math.min(...K.map((x) => roznicaKolorow(k, x)));
  return kand.find((k) => min(k) >= 150) ?? kand.reduce((a, b) => (min(b) > min(a) ? b : a));
}
/** 2.2.0: sztab przy ławce (trener stoi, asystent i fizjoterapeuta siedzą za rezerwowymi) — ten sam generator co 11 × 11 (ubiorSztabuKlubu), w hali
 *  wg TEMP_HALI, na plaży polo, krótkie spodenki i boso (przepisy nie mówią o stroju sztabu poza kolorem: Law 4 pkt 3 „occupants of the
 *  technical area” — MODEL). Kolor inny niż obie drużyny, bramkarze i sędziowie. */
function sztabFP(d: DaneLawkiFP, sd: 0 | 1, marka: string | undefined, x: { trener: number; siedzi: number[]; z: number }, lekka: boolean): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], K = d.stroje, kpl = sd ? K.gosc : K.dom, kl = Object.values(d.s.kluby).find((k) => k.nazwa === d.nazwy[sd]) ?? ({ id: `fp-${d.nazwy[sd]}`, nazwa: d.nazwy[sd], poziom: d.poziom } as Klub), temp = d.temp ?? (d.plaza ? 26 : TEMP_HALI + 2);
  (["trener", "asystent", "fizjoterapeuta"] as const).forEach((rola, i) => { if (lekka && i) return; if (i && x.siedzi[i - 1] === undefined) return; const id = `${rola}-fp-${d.nazwy[sd]}`;
    try { const ub = ubiorSztabuKlubu(d.s, kl, rola, id, { temp, mecz: { stroj: kpl.pole, zawodnicy: [K.dom.pole.baza, K.gosc.pole.baza, K.dom.br.baza, K.gosc.br.baza], sedziowie: [K.sedzia.baza] } }); if (d.plaza) ub.gora = "polo"; else if (ub.gora === "garnitur" || ub.gora === "plaszcz") { ub.gora = "dres"; ub.herb = true; delete ub.krawat; const w2 = ubiorSztabuKlubu(d.s, kl, "sprzetowy", id, { temp, mecz: { stroj: kpl.pole, zawodnicy: [K.dom.pole.baza, K.gosc.pole.baza, K.dom.br.baza, K.gosc.br.baza], sedziowie: [K.sedzia.baza] } }); ub.kolor = w2.kolor; ub.dodatek = w2.dodatek; ub.spodnie = w2.kolor; } /* hala: dres klubowy (garnitur nie ma jeszcze bryły) */ const seed = h32(id);
      const o = opcjePostaciSztabu(ub, { ...(marka ? { marka } : {}), nazwa: d.nazwy[sd] });
      const p = stworzPostac({ ...o, dna: seed, rola: i ? "sztab" : "trener", osoba: id, nr: 0, seed: seed % 9973, budowa: budowaOsoby({ id, dna: seed }, i ? "sztab" : "trener", { wiek: 32 + (seed % 26) }), model: true, lekka, ...(d.plaza ? { boso: true, spodenki: odcienSpodni(ub.kolor), dlugiRekaw: false } : { cywil: true }) } as Parameters<typeof stworzPostac>[0]);
      ubierzSztab(p, ub, { ...(marka ? { marka } : {}), lekka, krotkie: d.plaza }); dodajAkcesoriaSztabu(p, ub);
      p.g.name = `sztab-fp-${rola}`; p.g.position.set(i ? x.siedzi[i - 1] : x.trener, 0, i ? x.z : x.z - 1.15); p.g.rotation.y = Math.PI; ustawPozeZdjecia(p, (i ? "siedzi" : "stoi") as PozaZdjecia, 0.4); ustawLod(p.g, 1); out.push(p.g);
    } catch (e) { console.warn("[sztab FP]", id, e); } });
  return out;
}
/** 2.2.0: rozgrzewka rezerwowych w hali i na plaży — do dwóch z drużyny (na ławce zostaje co najmniej trzech) truchta za końcem ławki od 8. minuty (MODEL); postać z ławki
 *  wstaje i biega, a gdy wchodzi na boisko — znika. */
const ROZGRZEWKA_FP = { odMin: 8, ilu: 2, v: 2.2 } as const;
interface Rozgrzewajacy { p: Postac; id: string; x0: number; x1: number; z: number; siedzi: THREE.Vector3; faza: number }
export interface DaneLawkiFP { s: StanGry; lawka: [string[], string[]]; stroje: NonNullable<ReturnType<typeof strojeMeczuFP>>; miejsca: { dom: { x0: number; x1: number; z: number }; gosc: { x0: number; x1: number; z: number } }; plaza: boolean; temp?: number; poziom: number; nazwy: [string, string] }
/** Zawodnik, który gra, nie siedzi jednocześnie na ławce. */
export function odswiezLawkeFP(g: THREE.Object3D | undefined, naBoisku: ReadonlySet<string>): void { if (g) g.userData.graja = naBoisku; (g?.userData.siedza as Map<string, THREE.Object3D> | undefined)?.forEach((o, id) => { o.visible = !naBoisku.has(id); }); }
/** Rezerwowi (do 7 na drużynę, słaby telefon 4) dosiadają się, gdy model postaci jest wczytany. */
export function rezerwowiNaLawceFP(d: DaneLawkiFP, lekka: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = "rezerwowi-fp"; const ROZ = 0.575, POZY: PozaZdjecia[] = ["siedzi", "sluchaSiedzi", "siedziRekeSkrzyz"] as PozaZdjecia[];
  const siedza = new Map<string, THREE.Object3D>(); g.userData.siedza = siedza; // id → postać (wejście na boisko chowa ją na ławce)
  const rozg: (Rozgrzewajacy & { sd: 0 | 1 })[] = []; g.userData.rozgrzewka = rozg;
  void ladujModele().then(() => { for (const sd of [0, 1] as const) {
    const kpl = sd ? d.stroje.gosc : d.stroje.dom, m = sd ? d.miejsca.gosc : d.miejsca.dom, kl = Object.values(d.s.kluby).find((k) => k.nazwa === d.nazwy[sd]); let marka: string | undefined; try { marka = kl ? producentKlubu(d.s, kl) : undefined; } catch { marka = undefined; }
    const ile = Math.min(d.lawka[sd].length, lekka ? 4 : 7, Math.floor((m.x1 - m.x0) / ROZ)), x0 = (m.x0 + m.x1) / 2 - ((ile - 1) * ROZ) / 2;
    { const kr = sd ? x0 + ile * ROZ : x0 - ROZ, w = (n: number) => kr + (sd ? n : -n) * ROZ, wolne = [w(0), w(1)].filter((x) => x > m.x0 && x < m.x1); for (const o of sztabFP(d, sd, marka, { trener: sd ? m.x0 + 0.5 : m.x1 - 0.5, siedzi: wolne, z: m.z }, lekka)) g.add(o); }
    d.lawka[sd].slice(0, ile).forEach((id, i) => { try {
      const z = d.s.zawodnicy[id], br = z?.poz === "BR", kit = br ? kpl.br : kpl.pole, st = strojUbioru(kit, marka);
      const ub = ubiorZawodnika({ id, dna: z?.dna, wiek: z?.wiek, wzrost: z?.wzrost, kraj: z?.kraj }, { ...warunkiUbioru({ temp: d.temp ?? (d.plaza ? 24 : TEMP_HALI) }, "PZPN", d.nazwy.join("-")), hala: !d.plaza }, st, br ? "rezerwowyBramkarz" : "rezerwowy");
      const { nazwisko: _n, ...op } = opcjeModeluUbioru(ub);
      const p = stworzPostac({ ...wyglad3D(z, { poziom: d.poziom }), ...op, ...(d.plaza ? { boso: true } : { korki: "TF" as const }), koszulka: kit.baza, dodatek: kit.dodatek, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, wzor: kit.wzor, nr: z?.numer ?? 0, nazwisko: z?.nazwisko, seed: [...id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0), model: true, lekka } as Parameters<typeof stworzPostac>[0]);
      warstwyPoUtworzeniu(p.rig, ub); nalozWierzch(p.rig, { rodzaj: "znacznik", kolor: znacznikFP(d.stroje, sd), dodatek: "#ffffff", herb: false, dlugi: false, rekaw: "brak", ...(marka ? { marka } : {}) }, lekka);
      if (d.plaza) { piasekNaPostaci(p.rig, 0.4); opaskiStop3d(p.rig, { id, dna: z?.dna }); }
      p.g.position.set(x0 + i * ROZ, 0, m.z); p.g.rotation.y = Math.PI; ustawPozeZdjecia(p, POZY[(id.charCodeAt(id.length - 1) + i) % POZY.length], (i * 0.37) % 1); ustawLod(p.g, 1); g.add(p.g); siedza.set(id, p.g); if (!lekka && !br && i >= ile - ROZGRZEWKA_FP.ilu - 1 && rozg.filter((q) => q.sd === sd).length < Math.min(ROZGRZEWKA_FP.ilu, ile - 3)) rozg.push({ sd, p, id, z: m.z - 0.75, x0: sd ? m.x1 + 0.8 : m.x0 - 0.8, x1: sd ? m.x1 + 6 : m.x0 - 6, siedzi: p.g.position.clone(), faza: i * 1.7 }); p.g.visible = !(g.userData.graja as ReadonlySet<string> | undefined)?.has(id);
    } catch (e) { console.warn("[ławka FP]", id, e); } });
  } });
  return g;
}
/** Trucht rozgrzewających się (hak otoczenia sceny — co klatkę, tylko hala i plaża). */
zarejestrujHakOtoczenia((k) => { if (!k.hala) return null; let g: THREE.Object3D | undefined, n = 0;
  return { klatka: (t, dt, o) => { if (!g) { if (n++ % 30) return; g = k.scena.getObjectByName("rezerwowi-fp"); if (!g) return; } if ((o.m.min ?? 0) < ROZGRZEWKA_FP.odMin && !g.userData.rozgrzewkaOdRazu) return; const gra = g.userData.graja as ReadonlySet<string> | undefined;
    for (const q of (g.userData.rozgrzewka ?? []) as Rozgrzewajacy[]) { if (gra?.has(q.id)) continue; if (q.p.poza !== "bieg") { q.p.poza = "stoi"; q.p.pozaT = 0; } const L = Math.abs(q.x1 - q.x0), s = (t * ROZGRZEWKA_FP.v + q.faza * 2) % (2 * L), tam = s < L, x = q.x0 + Math.sign(q.x1 - q.x0) * (tam ? s : 2 * L - s);
      q.p.g.position.set(x, 0, q.z - (q.faza % 1.1) * 0.6); q.p.g.rotation.y = (tam ? 1 : -1) * Math.sign(q.x1 - q.x0) * Math.PI / 2; animuj(q.p, ROZGRZEWKA_FP.v, dt); } } }; });
