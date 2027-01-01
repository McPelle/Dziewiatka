// 2.2.0 UBIÓR: rezerwowi na ławce w hali i na plaży — ta sama ścieżka co 11 × 11 (generator ubioru → opcjeModeluUbioru / warstwyPoUtworzeniu
// → nalozWierzch): strój meczowy, na nim ZNACZNIK w kolorze innym niż obie drużyny i sędziowie. Dotąd ławki obu dyscyplin stały puste.
// Źródła: FIFA Futsal Laws of the Game 2025-26 (Law 4 pkt 4 „A bib must be worn over the shirt to identify the substitutes…”), Beach
// Soccer Laws of the Game 2024/25 (Law 4: znacznik na koszulce, kolor inny niż koszulki obu drużyn i niż znaczniki rywali; bez obuwia — boso także
// na ławce: MODEL dla rezerwowych).
import { petlaKroki, pora, oddechKroku, zKrokami, poraP, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce();
import { wypalKsztaltBlisko, wypalKsztaltLod } from "../three/lodKsztalt";
import * as THREE from "three";
import type { Klub, StanGry } from "../../engine/types";
import { budowaOsoby } from "../../engine/budowa";
import { h32 } from "../../engine/generatorUbioru/wspolne";
import { dodajAkcesoriaSztabu, dodajCzapkeISzalik, opcjePostaciSztabu, ubierzSztab, ubierzSztabKroki, ubiorSztabuKlubu } from "../ubiorSztabu3d";
import { odcienSpodni } from "../three/odziez3d";
import { zarejestrujHakOtoczenia } from "../mecz3d/haki";
import { kolorZnacznika, ubiorZawodnika } from "../../engine/generatorUbioru";
import { TEMP_HALI } from "../../engine/generatorUbioru/wspolne";
import { pelnyWzor, roznicaKolorow } from "../strojeDane";
import { producentKlubu } from "../../engine/generatorReklamStroju/sponsorzyKlubu";
import { wybraneStopyFP } from "../../engine/futsalPlaza/stroje";
import { nalozWierzch, nalozWierzchKroki, opcjeModeluUbioru, opaskiStop3d, piasekNaPostaci, strojUbioru, warstwyPoUtworzeniu, warstwyPoUtworzeniuKroki, warunkiUbioru } from "../ubior3d";
import { ladujModele, ustawLod } from "../three/pilkarzModel";
import { receRezerwowego } from "../three/receNaLawce";
import { wykonczSztab } from "./wykonczenieSztabuFP";
import { krojNaKoszulce } from "../../engine/wygladDodatki";
import { spodenkiSiedzacego } from "../three/strojGladki4k";
import { lodPostaci } from "../three/lodPostaci";
import { animuj, stworzPostac, stworzPostacKroki, ustawPozeZdjecia, type Postac, type PozaZdjecia } from "../three/zawodnik3d";
import { osobaBezKadry, wyglad3D } from "../three/zawodnik3d";
import type { strojeMeczuFP } from "./strojeFP";

/** Kolor znacznika: inny niż koszulki obu drużyn, bramkarzy i sędziów (te same kolory do wyboru co w 11 × 11). */
export function znacznikFP(st: NonNullable<ReturnType<typeof strojeMeczuFP>>, sd: 0 | 1): string {
  const K = [...(sd ? [znacznikFP(st, 0)] : []), st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia].map((k) => (typeof k === "string" ? k : k.baza)), wl = (sd ? st.gosc : st.dom).pole;
  const pierwszy = kolorZnacznika(strojUbioru(wl), {}), kand = [pierwszy, "#d4ff1e", "#ff6d00", "#1e88e5", "#ff3d8b", "#8e24aa", "#00bfa5"], min = (k: string) => Math.min(...K.map((x) => roznicaKolorow(k, x)));
  return kand.find((k) => min(k) >= 150) ?? kand.reduce((a, b) => (min(b) > min(a) ? b : a));
}
/** 2.2.0: własny zestaw każdej osoby sztabu, od stóp do głów. WZÓR: strój sztabu hali i plaży nie jest opisany w przepisach gry; organizatorzy regulują go
 *  osobno (UEFA Futsal Champions League 2026/27, art. 40 „Other team equipment” — documents.uefa.com; MŚ plażowe FIFA 2025: próbki odzieży ławki — podręcznik
 *  drużyn), treści z listą ubrań nie udało się przeczytać — NIEPOTWIERDZONE. 2.3.0 — WZÓR: J. Braz i J. Velasco przed finałem Futsal EURO 2026 (uefa.com, zapowiedź finału) w bluzach drużyny,
 *  J. Velasco w rozpinanej z herbem i marką; sztab Brazylii po finale MŚ plażowych 2025 (inside.fifa.com) w białych polo z kołnierzykiem, herbem i marką, czarnych spodenkach, boso, ze smyczą i kartą.
 *  MODEL: hala — trener w polo albo rozpinanej bluzie i ciemnych spodniach, asystent w dresie klubu,
 *  fizjoterapeuta z napisem i torbą; plaża — polo i krótkie spodenki, boso, trener w czapce z daszkiem. Kolory jak dotąd inne niż obie drużyny i sędziowie. */
/** 2.3.0: kolory jednej ławki. Kandydaci z barw klubu (pełne, przygaszone i ciemne), potem stonowane; każdy musi się odcinać od obu drużyn, bramkarzy i sędziów, a od reszty sztabu na obu ławkach wyraźnie różnić. */
export function kolorSztabuFP(barwy: [string, string], boisko: string[], uzyte: string[], ziarno: number): string {
  const mies = (a: string, b: string, t: number) => { const h = (k: string, i: number) => parseInt(k.slice(1 + i * 2, 3 + i * 2), 16); return "#" + [0, 1, 2].map((i) => Math.round(h(a, i) * (1 - t) + h(b, i) * t).toString(16).padStart(2, "0")).join(""); }, [b, d] = barwy;
  const klub = [b, d, mies(b, "#10131a", 0.55), mies(d, "#10131a", 0.55), mies(b, "#10131a", 0.75), mies(d, "#10131a", 0.75), mies(b, "#7d828a", 0.6)] /* bez pasteli — czerwony klub nie chodzi na różowo */, stonowane = ["#3b424d", "#1b2233", "#8a919b", "#5c1f2e", "#1f4d3a", "#6b4f2a", "#c9ccd1", "#f2f2f2", "#17191d"], obrot = <T,>(L: T[], n: number) => [...L.slice(n % L.length), ...L.slice(0, n % L.length)], L = [...obrot(klub, ziarno), ...obrot(stonowane, ziarno >>> 4)];
  const min = (k: string, z: string[]) => Math.min(999, ...z.map((x) => roznicaKolorow(k, x))); return L.find((k) => min(k, boisko) >= 120 && min(k, uzyte) >= 90) ?? L.reduce((q, k) => (Math.min(min(k, boisko), min(k, uzyte) * 1.3) > Math.min(min(q, boisko), min(q, uzyte) * 1.3) ? k : q));
}
const SPODNIE_FP = { trener: ["#1c1f26", "#8b7f6a", "#3d434d", "#23293a", "#5a5f68", "#4a3f35"], fizjoterapeuta: ["#4b515b", "#1b2233", "#2f3a34", "#2a2d33"] } as const; // chinos i dresy: grafit, beż, granat, oliwka
function zestawSztabuFP(d: DaneLawkiFP, sd: 0 | 1, kl: Klub, rola: "trener" | "asystent" | "fizjoterapeuta", id: string, temp: number, uzyte: string[]): { gora: "polo" | "bluzaSztabu" | "dres" | "kamizelkaMedyczna"; kolor: string; dodatek: string; spodnie: string; buty: string; czapka: boolean } {
  const K = d.stroje, kpl = sd ? K.gosc : K.dom, zaw = [K.dom.pole.baza, K.gosc.pole.baza, K.dom.br.baza, K.gosc.br.baza, K.sedzia.baza, ...[K.dom.pole, K.gosc.pole].filter((k) => k.wzor && k.wzor !== "jednolity").map((k) => k.dodatek)], h = h32(`${id}|zestaw`); void kl; void temp;
  const barwy: [string, string] = [kpl.pole.baza, kpl.pole.dodatek], kolor = kolorSztabuFP(barwy, zaw, uzyte, h), dodatek = roznicaKolorow(kolor, barwy[1]) > 110 ? barwy[1] : roznicaKolorow(kolor, barwy[0]) > 110 ? barwy[0] : "#ffffff"; uzyte.push(kolor);
  const B = ["#1d2638", "#e9ebee", "#16181c", "#7a7f88", barwy[0], barwy[1]], buty = B[(h >>> 6) % B.length], sp = (L: readonly string[]) => [...L.slice((h >>> 3) % L.length), ...L].find((k) => roznicaKolorow(k, kolor) > 70) ?? L[0];
  if (rola === "trener") return { gora: d.plaza || h % 2 ? "polo" : "dres", kolor, dodatek, spodnie: sp(SPODNIE_FP.trener), buty, czapka: d.plaza };
  if (rola === "asystent") return { gora: d.plaza ? "polo" : "dres", kolor, dodatek, spodnie: odcienSpodni(kolor), buty, czapka: d.plaza && h % 3 === 0 };
  return { gora: d.plaza ? "polo" : "kamizelkaMedyczna", kolor, dodatek, spodnie: sp(SPODNIE_FP.fizjoterapeuta), buty, czapka: false };
}
/** 2.2.0: sztab przy ławce (trener stoi, asystent i fizjoterapeuta siedzą za rezerwowymi) — ten sam generator co 11 × 11 (ubiorSztabuKlubu), w hali
 *  wg TEMP_HALI, na plaży polo, krótkie spodenki i boso (przepisy nie mówią o stroju sztabu poza kolorem: Law 4 pkt 3 „occupants of the
 *  technical area” — MODEL). Kolor inny niż obie drużyny, bramkarze i sędziowie. */
import { krokObiektu } from "../mecz2/silnik/obraz/dobudowa";
function sztabFP(d: DaneLawkiFP, sd: 0 | 1, marka: string | undefined, x: { trener: number; siedzi: number[]; koniec: number; z: number }, lekka: boolean, uzyte: string[] = []): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], K = d.stroje, kpl = sd ? K.gosc : K.dom, kl = Object.values(d.s.kluby).find((k) => k.nazwa === d.nazwy[sd]) ?? ({ id: `fp-${d.nazwy[sd]}`, nazwa: d.nazwy[sd], poziom: d.poziom } as Klub), temp = d.temp ?? (d.plaza ? 26 : TEMP_HALI + 2);
  (["trener", "asystent", "fizjoterapeuta"] as const).forEach((rola, i) => { if (lekka && i) return; const stoi = !i || x.siedzi[i - 1] === undefined; /* brak wolnego fotela — stoi przy końcu ławki */ const id = `${rola}-fp-${d.nazwy[sd]}`;
    try { const ub = ubiorSztabuKlubu(d.s, kl, rola, id, { temp, mecz: { stroj: kpl.pole, zawodnicy: [K.dom.pole.baza, K.gosc.pole.baza, K.dom.br.baza, K.gosc.br.baza], sedziowie: [K.sedzia.baza] } }); const Z = zestawSztabuFP(d, sd, kl, rola, id, temp, uzyte), krotkie = d.plaza; ub.gora = Z.gora; ub.kolor = Z.kolor; ub.dodatek = Z.dodatek; ub.spodnie = Z.spodnie; ub.herb = true; delete ub.krawat; ub.czapka = Z.czapka ? "z daszkiem" : "brak"; ub.szalik = false; ub.rekawiczki = false; const seed = h32(id);
      const o = opcjePostaciSztabu(ub, { ...(marka ? { marka } : {}), nazwa: d.nazwy[sd] });
      const p = stworzPostac({ ...o, buty: Z.buty, dna: seed, rola: i ? "sztab" : "trener", osoba: id, nr: 0, seed: seed % 9973, budowa: budowaOsoby({ id, dna: seed }, i ? "sztab" : "trener", { wiek: 32 + (seed % 26) }), model: true, lekka, ...(d.plaza ? { boso: true, spodenki: Z.spodnie, dlugiRekaw: false, koszulkaPolo: true } : { cywil: true }) } as Parameters<typeof stworzPostac>[0]);
      ubierzSztab(p, ub, { ...(marka ? { marka } : {}), lekka, krotkie, spodnie: Z.spodnie }); dodajAkcesoriaSztabu(p, ub); if (Z.czapka && !lekka) dodajCzapkeISzalik(p, ub);
      if (!lekka) wykonczSztab(p, ub.gora === "polo", { kolor: Z.kolor, dodatek: Z.dodatek, ...(marka ? { marka } : {}), ...(d.herby?.[sd] ? { herb: d.herby[sd] } : {}), karta: d.poziom <= 1 });
      p.g.name = `sztab-fp-${rola}`; p.g.userData.postac = p; p.g.userData.sd = sd; p.g.userData.stoi = stoi; if (!stoi && p.rig) p.rig.receLawki = ub.akcesoria.length ? "splecione" : receRezerwowego(i, sd + (seed % 3), lekka); /* 2.3.0: dłonie na udach jak u rezerwowych, nie w powietrzu */ p.g.position.set(!i ? x.trener : stoi ? x.koniec + (i - 1.5) * 0.7 * (sd ? -1 : 1) : x.siedzi[i - 1], 0, !i ? x.z - 1.15 : stoi ? x.z - 0.45 : x.z); p.g.rotation.y = Math.PI; ustawPozeZdjecia(p, (stoi ? "stoi" : "siedzi") as PozaZdjecia, 0.4); wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); ustawLod(p.g, 1); out.push(p.g);
    } catch (e) { console.warn("[sztab FP]", id, e); } });
  return out;
}
/** sztabFP w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function sztabFPKroki(d: DaneLawkiFP, sd: 0 | 1, marka: string | undefined, x: { trener: number; siedzi: number[]; koniec: number; z: number }, lekka: boolean, uzyte: string[] = []): Promise<THREE.Object3D[]> {
  const out: THREE.Object3D[] = [], K = d.stroje, kpl = sd ? K.gosc : K.dom, kl = Object.values(d.s.kluby).find((k) => k.nazwa === d.nazwy[sd]) ?? ({ id: `fp-${d.nazwy[sd]}`, nazwa: d.nazwy[sd], poziom: d.poziom } as Klub), temp = d.temp ?? (d.plaza ? 26 : TEMP_HALI + 2);
  if (pora()) await oddechKroku(); (await petlaKroki((["trener", "asystent", "fizjoterapeuta"] as const), async (rola, i) => { if (lekka && i) return; if (pora()) await oddechKroku(); const stoi = !i || x.siedzi[i - 1] === undefined; /* brak wolnego fotela — stoi przy końcu ławki */ if (pora()) await oddechKroku(); const id = `${rola}-fp-${d.nazwy[sd]}`;
    if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); const ub = ubiorSztabuKlubu(d.s, kl, rola, id, { temp, mecz: { stroj: kpl.pole, zawodnicy: [K.dom.pole.baza, K.gosc.pole.baza, K.dom.br.baza, K.gosc.br.baza], sedziowie: [K.sedzia.baza] } }); if (pora()) await oddechKroku(); const Z = zestawSztabuFP(d, sd, kl, rola, id, temp, uzyte), krotkie = d.plaza; if (pora()) await oddechKroku(); ub.gora = Z.gora; if (pora()) await oddechKroku(); ub.kolor = Z.kolor; if (pora()) await oddechKroku(); ub.dodatek = Z.dodatek; if (pora()) await oddechKroku(); ub.spodnie = Z.spodnie; if (pora()) await oddechKroku(); ub.herb = true; if (pora()) await oddechKroku(); delete ub.krawat; if (pora()) await oddechKroku(); ub.czapka = Z.czapka ? "z daszkiem" : "brak"; if (pora()) await oddechKroku(); ub.szalik = false; if (pora()) await oddechKroku(); ub.rekawiczki = false; if (pora()) await oddechKroku(); const seed = h32(id);
      if (pora()) await oddechKroku(); const o = opcjePostaciSztabu(ub, { ...(marka ? { marka } : {}), nazwa: d.nazwy[sd] });
      if (pora()) await oddechKroku(); const p = (await stworzPostacKroki({ ...o, buty: Z.buty, dna: seed, rola: i ? "sztab" : "trener", osoba: id, nr: 0, seed: seed % 9973, budowa: budowaOsoby({ id, dna: seed }, i ? "sztab" : "trener", { wiek: 32 + (seed % 26) }), model: true, lekka, ...(d.plaza ? { boso: true, spodenki: Z.spodnie, dlugiRekaw: false, koszulkaPolo: true } : { cywil: true }) } as Parameters<typeof stworzPostac>[0]));
      if (pora()) await oddechKroku(); (await ubierzSztabKroki(p, ub, { ...(marka ? { marka } : {}), lekka, krotkie, spodnie: Z.spodnie })); if (pora()) await oddechKroku(); dodajAkcesoriaSztabu(p, ub); if (pora()) await oddechKroku(); if (Z.czapka && !lekka) dodajCzapkeISzalik(p, ub);
      if (pora()) await oddechKroku(); if (!lekka) wykonczSztab(p, ub.gora === "polo", { kolor: Z.kolor, dodatek: Z.dodatek, ...(marka ? { marka } : {}), ...(d.herby?.[sd] ? { herb: d.herby[sd] } : {}), karta: d.poziom <= 1 });
      if (pora()) await oddechKroku(); p.g.name = `sztab-fp-${rola}`; if (pora()) await oddechKroku(); p.g.userData.postac = p; if (pora()) await oddechKroku(); p.g.userData.sd = sd; if (pora()) await oddechKroku(); p.g.userData.stoi = stoi; if (pora()) await oddechKroku(); if (!stoi && p.rig) p.rig.receLawki = ub.akcesoria.length ? "splecione" : receRezerwowego(i, sd + (seed % 3), lekka); /* 2.3.0: dłonie na udach jak u rezerwowych, nie w powietrzu */ if (pora()) await oddechKroku(); p.g.position.set(!i ? x.trener : stoi ? x.koniec + (i - 1.5) * 0.7 * (sd ? -1 : 1) : x.siedzi[i - 1], 0, !i ? x.z - 1.15 : stoi ? x.z - 0.45 : x.z); if (pora()) await oddechKroku(); p.g.rotation.y = Math.PI; if (pora()) await oddechKroku(); ustawPozeZdjecia(p, (stoi ? "stoi" : "siedzi") as PozaZdjecia, 0.4); if (pora()) await oddechKroku(); wypalKsztaltLod(p.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(p.g); if (pora()) await oddechKroku(); wypalKsztaltLod(p.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(p.g); if (pora()) await oddechKroku(); ustawLod(p.g, 1); if (pora()) await oddechKroku(); out.push(p.g);
    } catch (e) { if (pora()) await oddechKroku(); console.warn("[sztab FP]", id, e); } }));
  if (pora()) await oddechKroku(); return out;
}
/** 2.2.0: rozgrzewka rezerwowych w hali i na plaży — do dwóch z drużyny (na ławce zostaje co najmniej trzech) truchta za końcem ławki od 8. minuty (MODEL); postać z ławki
 *  wstaje i biega, a gdy wchodzi na boisko — znika. */
const ROZGRZEWKA_FP = { odMin: 8, ilu: 2, v: 2.2 } as const;
interface Rozgrzewajacy { p: Postac; id: string; x0: number; x1: number; z: number; siedzi: THREE.Vector3; faza: number }
export interface DaneLawkiFP { s: StanGry; lawka: [string[], string[]]; stroje: NonNullable<ReturnType<typeof strojeMeczuFP>>; miejsca: { dom: { x0: number; x1: number; z: number }; gosc: { x0: number; x1: number; z: number } }; plaza: boolean; temp?: number; poziom: number; nazwy: [string, string]; /** 2.3.0: producent strojów z umów drużyn (umowyDruzynyFP) */ marki?: [string | undefined, string | undefined]; /** 2.3.0: herby na ubraniu sztabu (Mecz3DFP.herbDruzyny) */ herby?: [string | undefined, string | undefined] }
/** Zawodnik, który gra, nie siedzi jednocześnie na ławce. */
export function odswiezLawkeFP(g: THREE.Object3D | undefined, naBoisku: ReadonlySet<string>): void { if (g) g.userData.graja = naBoisku; (g?.userData.siedza as Map<string, THREE.Object3D> | undefined)?.forEach((o, id) => { o.visible = !naBoisku.has(id); }); }
/** Rezerwowi (do 7 na drużynę, słaby telefon 4) dosiadają się, gdy model postaci jest wczytany. */
export function rezerwowiNaLawceFP(d: DaneLawkiFP, lekka: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = "rezerwowi-fp"; const ROZ = 0.575;
  const siedza = new Map<string, THREE.Object3D>(); g.userData.siedza = siedza; // id → postać (wejście na boisko chowa ją na ławce)
  const rozg: (Rozgrzewajacy & { sd: 0 | 1 })[] = []; g.userData.rozgrzewka = rozg;
  void ladujModele().then(() => { const uzyte: string[] = []; for (const sd of [0, 1] as const) {
    const kpl = sd ? d.stroje.gosc : d.stroje.dom, m = sd ? d.miejsca.gosc : d.miejsca.dom, kl = Object.values(d.s.kluby).find((k) => k.nazwa === d.nazwy[sd]); let marka: string | undefined; try { marka = kl ? producentKlubu(d.s, kl) : undefined; } catch { marka = undefined; } marka ??= d.marki?.[sd];
    const ile = Math.min(d.lawka[sd].length, lekka ? 4 : 7, Math.floor((m.x1 - m.x0) / ROZ)), x0 = (m.x0 + m.x1) / 2 - ((ile - 1) * ROZ) / 2;
    krokObiektu(zKrokami(() => { const kr = sd ? x0 + ile * ROZ : x0 - ROZ, w = (n: number) => kr + (sd ? n : -n) * ROZ, wolne = [w(0), w(1)].filter((x) => x > m.x0 && x < m.x1); for (const o of sztabFP(d, sd, marka, { trener: sd ? m.x0 + 0.5 : m.x1 - 0.5, siedzi: wolne, koniec: w(2), z: m.z }, lekka, uzyte)) g.add(o); }, async () => { const kr = sd ? x0 + ile * ROZ : x0 - ROZ, w = (n: number) => kr + (sd ? n : -n) * ROZ, wolne = [w(0), w(1)].filter((x) => x > m.x0 && x < m.x1); if (pora()) await oddechKroku(); for (const o of (await sztabFPKroki(d, sd, marka, { trener: sd ? m.x0 + 0.5 : m.x1 - 0.5, siedzi: wolne, koniec: w(2), z: m.z }, lekka, uzyte))) { if (poraP(kL0_)) await oddechKroku(); g.add(o); } }));
    d.lawka[sd].slice(0, ile).forEach((id, i) => krokObiektu(zKrokami(() => { try {
      const z = d.s.zawodnicy[id] ?? osobaBezKadry(id, false), br = z?.poz === "BR", kit = br ? kpl.br : kpl.pole, st = strojUbioru(kit, marka);
      const ub = ubiorZawodnika({ id, dna: z?.dna, wiek: z?.wiek, wzrost: z?.wzrost, kraj: z?.kraj }, { ...warunkiUbioru({ temp: d.temp ?? (d.plaza ? 24 : TEMP_HALI) }, "PZPN", d.nazwy.join("-")), hala: !d.plaza }, st, br ? "rezerwowyBramkarz" : "rezerwowy");
      const { nazwisko: _n, ...op } = opcjeModeluUbioru(ub);
      const wyb = wybraneStopyFP(d.s, id, d.plaza ? "plaza" : "futsal"); // H49: strój z zakładki „Hala i plaża”
      const p = stworzPostac({ ...wyglad3D(z, { poziom: d.poziom }), ...op, ...(d.plaza ? { boso: true } : { korki: "TF" as const, ...(wyb ? { ...wyb, butyWzor: undefined } : {}) }), koszulka: kit.baza, dodatek: kit.dodatek, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, wzor: pelnyWzor(kit) as typeof kit.wzor, nr: z?.numer ?? 0, krojNapisu: krojNaKoszulce(z?.dna, { klub: d.nazwy[sd] }), nazwisko: d.s.zawodnicy[id]?.nazwisko, seed: [...id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0), model: true, lekka } as Parameters<typeof stworzPostac>[0]);
      warstwyPoUtworzeniu(p.rig, ub); nalozWierzch(p.rig, { rodzaj: "znacznik", kolor: znacznikFP(d.stroje, sd), dodatek: "#ffffff", herb: false, dlugi: false, rekaw: "brak", ...(marka ? { marka } : {}) }, lekka);
      if (d.plaza) { piasekNaPostaci(p.rig, 0.4); opaskiStop3d(p.rig, { id, dna: z?.dna, wybor: wyb?.opaski }); }
      p.g.position.set(x0 + i * ROZ, 0, m.z); p.g.rotation.y = Math.PI; if (p.rig) p.rig.receLawki = receRezerwowego(i, sd * 2 + (d.nazwy[sd].length % 5), lekka); /* 2.2.0: dłonie na udach, kolanach albo splecione — jak na dużej ławce */ ustawPozeZdjecia(p, "siedzi" as PozaZdjecia, (i * 0.37) % 1); wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); ustawLod(p.g, 1); g.add(p.g); siedza.set(id, p.g); if (!lekka && !br && i >= ile - ROZGRZEWKA_FP.ilu - 1 && rozg.filter((q) => q.sd === sd).length < Math.min(ROZGRZEWKA_FP.ilu, ile - 3)) rozg.push({ sd, p, id, z: m.z - 0.75, x0: sd ? m.x1 + 0.8 : m.x0 - 0.8, x1: sd ? m.x1 + 6 : m.x0 - 6, siedzi: p.g.position.clone(), faza: i * 1.7 });
      if (!rozg.some((q) => q.id === id)) spodenkiSiedzacego(p.g); // kto wstaje na rozgrzewkę, zostaje w zwykłych
      p.g.visible = !(g.userData.graja as ReadonlySet<string> | undefined)?.has(id);
    } catch (e) { console.warn("[ławka FP]", id, e); } }, async () => { try {
      if (pora()) await oddechKroku(); const z = d.s.zawodnicy[id] ?? osobaBezKadry(id, false), br = z?.poz === "BR", kit = br ? kpl.br : kpl.pole, st = strojUbioru(kit, marka);
      if (pora()) await oddechKroku(); const ub = ubiorZawodnika({ id, dna: z?.dna, wiek: z?.wiek, wzrost: z?.wzrost, kraj: z?.kraj }, { ...warunkiUbioru({ temp: d.temp ?? (d.plaza ? 24 : TEMP_HALI) }, "PZPN", d.nazwy.join("-")), hala: !d.plaza }, st, br ? "rezerwowyBramkarz" : "rezerwowy");
      if (pora()) await oddechKroku(); const { nazwisko: _n, ...op } = opcjeModeluUbioru(ub);
      if (pora()) await oddechKroku(); const wyb = wybraneStopyFP(d.s, id, d.plaza ? "plaza" : "futsal"); // H49: strój z zakładki „Hala i plaża”
      if (pora()) await oddechKroku(); const p = (await stworzPostacKroki({ ...wyglad3D(z, { poziom: d.poziom }), ...op, ...(d.plaza ? { boso: true } : { korki: "TF" as const, ...(wyb ? { ...wyb, butyWzor: undefined } : {}) }), koszulka: kit.baza, dodatek: kit.dodatek, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, wzor: pelnyWzor(kit) as typeof kit.wzor, nr: z?.numer ?? 0, krojNapisu: krojNaKoszulce(z?.dna, { klub: d.nazwy[sd] }), nazwisko: d.s.zawodnicy[id]?.nazwisko, seed: [...id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0), model: true, lekka } as Parameters<typeof stworzPostac>[0]));
      if (pora()) await oddechKroku(); (await warstwyPoUtworzeniuKroki(p.rig, ub)); if (pora()) await oddechKroku(); (await nalozWierzchKroki(p.rig, { rodzaj: "znacznik", kolor: znacznikFP(d.stroje, sd), dodatek: "#ffffff", herb: false, dlugi: false, rekaw: "brak", ...(marka ? { marka } : {}) }, lekka));
      if (pora()) await oddechKroku(); if (d.plaza) { if (pora()) await oddechKroku(); piasekNaPostaci(p.rig, 0.4); if (pora()) await oddechKroku(); opaskiStop3d(p.rig, { id, dna: z?.dna, wybor: wyb?.opaski }); }
      if (pora()) await oddechKroku(); p.g.position.set(x0 + i * ROZ, 0, m.z); if (pora()) await oddechKroku(); p.g.rotation.y = Math.PI; if (pora()) await oddechKroku(); if (p.rig) p.rig.receLawki = receRezerwowego(i, sd * 2 + (d.nazwy[sd].length % 5), lekka); /* 2.2.0: dłonie na udach, kolanach albo splecione — jak na dużej ławce */ if (pora()) await oddechKroku(); ustawPozeZdjecia(p, "siedzi" as PozaZdjecia, (i * 0.37) % 1); if (pora()) await oddechKroku(); wypalKsztaltLod(p.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(p.g); if (pora()) await oddechKroku(); ustawLod(p.g, 1); if (pora()) await oddechKroku(); g.add(p.g); if (pora()) await oddechKroku(); siedza.set(id, p.g); if (pora()) await oddechKroku(); if (!lekka && !br && i >= ile - ROZGRZEWKA_FP.ilu - 1 && rozg.filter((q) => q.sd === sd).length < Math.min(ROZGRZEWKA_FP.ilu, ile - 3)) rozg.push({ sd, p, id, z: m.z - 0.75, x0: sd ? m.x1 + 0.8 : m.x0 - 0.8, x1: sd ? m.x1 + 6 : m.x0 - 6, siedzi: p.g.position.clone(), faza: i * 1.7 });
      if (pora()) await oddechKroku(); if (!rozg.some((q) => q.id === id)) spodenkiSiedzacego(p.g); // kto wstaje na rozgrzewkę, zostaje w zwykłych
      if (pora()) await oddechKroku(); p.g.visible = !(g.userData.graja as ReadonlySet<string> | undefined)?.has(id);
    } catch (e) { if (pora()) await oddechKroku(); console.warn("[ławka FP]", id, e); } })));
  } });
  return g;
}
const KAM = new THREE.Vector3();
/** Trucht rozgrzewających się (hak otoczenia sceny — co klatkę, tylko hala i plaża). */
zarejestrujHakOtoczenia((k) => { if (!k.hala) return null; let g: THREE.Object3D | undefined, n = 0, lod = 0;
  return { klatka: (t, dt, o) => { if (!g) { if (n++ % 30) return; g = k.scena.getObjectByName("rezerwowi-fp"); if (!g) return; }
    if (g.userData.naPiasku !== g.children.length) { g.userData.naPiasku = g.children.length; let teren: ((x: number, z: number) => number) | undefined; for (let q: THREE.Object3D | null = g; q && !teren; q = q.parent) teren = q.userData.terenPiasku; if (teren) for (const x of g.children) if (x.userData.stoi) x.position.y = teren(x.position.x, x.position.z); } // 2.3.0: stojący sztab na piasku, nie nad nim
    if (k.profil !== "lekki" && o.kamera && lod++ % 10 === 0) { g.updateWorldMatrix(true, false); for (const x of g.children) if (x.visible && x.userData.lodAkt !== undefined) x.userData.progBliski = 320, lodPostaci({ g: x } as Postac, o.kamera.getWorldPosition(KAM), o.kamera); } // 2.2.0: z bliska pełna postać (dotąd zawsze plan średni — poszarpane nogawki i getry), z daleka lżejsza; próg 320 px — najwyżej kilka osób naraz
    if ((o.m.min ?? 0) < ROZGRZEWKA_FP.odMin && !g.userData.rozgrzewkaOdRazu) return; const gra = g.userData.graja as ReadonlySet<string> | undefined;
    for (const q of (g.userData.rozgrzewka ?? []) as Rozgrzewajacy[]) { if (gra?.has(q.id)) continue; if (q.p.poza !== "bieg") { q.p.poza = "stoi"; q.p.pozaT = 0; } const L = Math.abs(q.x1 - q.x0), s = (t * ROZGRZEWKA_FP.v + q.faza * 2) % (2 * L), tam = s < L, x = q.x0 + Math.sign(q.x1 - q.x0) * (tam ? s : 2 * L - s);
      q.p.g.position.set(x, 0, q.z - (q.faza % 1.1) * 0.6); q.p.g.rotation.y = (tam ? 1 : -1) * Math.sign(q.x1 - q.x0) * Math.PI / 2; animuj(q.p, ROZGRZEWKA_FP.v, dt); } } }; });
