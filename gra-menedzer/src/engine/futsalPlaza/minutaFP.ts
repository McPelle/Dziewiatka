// Minuta meczu hali i plaży dla sceny 3D (2.1.19, dla sesji 4 — MeczGrany3D wg profilDyscypliny3d): sekwencja zagrań w formacie
// meczu na żywo (PunktAkcji: x — postęp wzdłuż boiska 0–100 w osi gospodarzy, y — w poprzek 0–100, nośnik = id zawodnika,
// zdarzenie strzal / gol / obrona / faul…). Jeden organizm z wynikiem ligi i relacją:
// • gole w tych samych minutach co w relacji tekstowej (planRelacjiFP — te same losowania), w minucie gola sekwencja kończy się
//   strzałem z golem; wynik po ostatniej minucie = wynik ligi (symulujMecz);
// • faule z wyniku ligi (MeczFP.fa: faule drużyny w połowach — z tych samych losowań co rzuty z 10 m), faule akumulowane w połowie
//   (FIFA Futsal 2025/26, Przepis 13.4–13.5); plaża — bez fauli akumulowanych;
// • 2.1.24: rzut z 10 m (DFKSAF) od 6. faulu akumulowanego drużyny w połowie — w minucie tego faulu sekwencja kończy się rzutem wolnym
//   z drugiego punktu karnego (zdarzenie „wolny” na punkcie 10 m; rdzeń 3D przy fauleAkum ≥ 6 ustawia go jako „dfksaf” — bez muru,
//   pozostali za linią piłki ≥ 5 m, bramkarz ≥ 5 m — engine/aiZawodnika3d/hala) i strzałem z wynikiem z silnika (planRzutow10mFP);

// • czerwona kartka w minucie z relacji (Przepis 3 — osłabienie robi rdzeń 3D);
// • deterministycznie z klucza meczu (hasz) — bez losowania świata.
// MODEL GRY: liczba strzałów na mecz (STRZALY_FP), czasy fauli w połowie (hasz), kształt sekwencji (3–6 zagrań).
import type { StanGry } from "../types";
import type { PunktAkcji } from "../meczNaZywo";
import type { LigaFP, MeczFP } from "./typy";
import { planRelacjiFP, RE_PRZERWY_NA_ZADANIE } from "./relacja";
import { FAULE_FP } from "./liga";
import { lotnyAuto, naBoiskuAuto } from "./asystentFP";
import { PRZEPIS_1 } from "./obiekty";
import { wykonawcaRzutu } from "./przepisyMeczu";

/** Strzały drużyny na mecz (MODEL: brak publicznej statystyki strzałów polskich lig futsalu i plaży). */
export const STRZALY_FP = { futsal: 18, plaza: 16 } as const;

export interface MinutaFP {
  sek: PunktAkcji[];
  delta: { strz: [number, number]; faule: [number, number]; gole: [number, number] };
  kartki: { kto: 0 | 1; typ: "czerwona"; id: string }[];
  /** faule akumulowane drużyn w bieżącej połowie po tej minucie (futsal; plaża — [0, 0]) */ fauleAkum: [number, number];
  /** część meczu: futsal 1–2 (połowy po 20 min), plaża 1–3 (tercje po 12 min) */ okres: number;
  /** 2.1.20 (asystent AUTO, asystentFP): kto jest na boisku w tej minucie (zmiany hokejowe) — gdy podano ławki */ naBoisku?: [string[], string[]];
  /** 2.1.20: lotny bramkarz drużyn w tej minucie (futsal, wynik przed minutą) */ lotny: [boolean, boolean];
  /** 2.1.24: rzuty z 10 m w tej minucie (futsal): wykonująca drużyna, wykonawca (gdy widoczny), wynik z silnika, czy scena go gra
   *  (jeden na minutę; niewidoczny — gdy w tej minucie scena gra inny rzut albo gola) */ rzuty10m?: Rzut10mFP[];
  /** 2.1.26 (H25): przerwy na żądanie (time-out, FIFA Futsal Laws 2025/26, Przepis 7.3 — 1 minuta na drużynę w każdej połowie) w tej minucie:
   *  drużyna (0 — gospodarze) i czas [s] z relacji tekstowej (te same wpisy co tekst i belka TV). Tylko do pokazania — zegar czystej gry
   *  stoi; sekwencja, gole i wynik minuty bez zmian. */ timeouty?: { kto: 0 | 1; t: number }[];
  /** 2.1.26 (H25): przekroczenia 4 sekund przy wznowieniu w tej minucie (futsal; Przepisy 13–17 — sędzia odlicza ręką, rzut wolny pośredni
   *  dla rywala): drużyna, która przekroczyła, czas [s]. Liczba z wyniku silnika (MeczFP.c4), czas — hasz (MODEL). Tylko do pokazania. */ czterySekundy?: { kto: 0 | 1; t: number }[];
  /** 2.1.26 (H26): plaża — faul w tej minucie: rzut wolny wykonuje sfaulowany (Beach Soccer Laws 2024/25, Przepis 13.2 — przepisyMeczu.wykonawcaRzutu) */ wolnyWykonuje?: string;
  /** 2.1.27 (nagrania MŚ, P142): technika strzału gola tej minuty z relacji (planRelacjiFP — „przewrotka!”, „nożyce z powietrza”, wolej):
   *  strzelec → technika; scena 3D gra klip studia strzalPrzewrotka (lądowanie na plecach, wstawanie) / strzalWolej. Tylko do pokazania. */
  technika?: Record<string, import("./relacja").TechnikaGolaFP>;
}

/** Rzut z 10 m (DFKSAF) w planie meczu: czas [s], drużyna wykonująca (0 — gospodarze), który to faul akumulowany faulujących w połowie,
 *  gol (z wyniku silnika) i czy scena 3D go gra. */
export interface Rzut10mFP { t: number; sd: 0 | 1; nr: number; gol: boolean; widoczny: boolean; kto?: string }

/** Futsal Laws of the Game 2025/26, Przepis 13 (DFKSAF — „direct free kick from the sixth accumulated foul”): od 6. faulu
 *  akumulowanego drużyny w połowie rzut wolny bezpośredni bez muru („The defending team's players may not form a wall”); faul na połowie
 *  rywala albo między linią środkową a linią 10 m — „the free kick is taken from the second penalty mark”; bramkarz broniących w polu
 *  karnym „at least 5 m from the ball”; pozostali na boisku, za wyobrażoną linią na wysokości piłki, ≥ 5 m od piłki, poza polem karnym;
 *  wykonawca musi strzelać na bramkę (bez podania). Punkt 10 m — Przepis 1 (PRZEPIS_1.futsal.punktyKarne). */
export const RZUT_10M = { odLinii: PRZEPIS_1.futsal.punktyKarne[1], odPilki: 5, bezMuru: true } as const;

/** Plan fauli i rzutów z 10 m całego meczu (futsal) — bez losowania: czasy fauli z hasza (jak dotąd), wynik rzutów z wyniku silnika.
 *  Gol z rzutu = gol z relacji (te same minuty co tekst i wynik ligi): rzut, w którego minucie drużyna wykonująca ma gol relacji, jest
 *  golem; gdy silnik zapisał więcej goli z 10 m (MeczFP.z10mG), rzut przesuwa się na minutę wolnego gola relacji tej drużyny w tej samej
 *  połowie (po 5. faulu). Zapisy sprzed 2.1.24 (bez z10mG) — tylko zbieżne minuty. MODEL: przesunięcie czasu faulu w połowie. */
export function planRzutow10mFP(L: LigaFP, kol: number, m: MeczFP, P: { gole: { t: number; kto: number }[]; okres: number }): { faule: number[][][]; rzuty: Rzut10mFP[] } {
  const K = `${L.key}|${kol}|${m.a}|${m.b}`, LIM = FAULE_FP.limitBezKary;
  const faule: number[][][] = [0, 1].map(() => [0, 1].map(() => [] as number[]));
  if (L.dysc !== "futsal") return { faule, rzuty: [] };
  const zajete = new Set<number>(); // indeksy goli relacji już „zajętych” przez rzut
  const rzuty: Rzut10mFP[] = [];
  for (const j of [0, 1] as const) {
    const sd = (1 - j) as 0 | 1, druz = sd === 0 ? m.a : m.b; let budzet = m.z10mG?.[j];
    for (const p of [0, 1]) {
      const start = p * P.okres, ile = m.fa?.[j]?.[p] ?? Math.round(FAULE_FP.srednioNaPolowe);
      // czasy fauli: te same klucze hasza co przed 2.1.24 (okres = p + 1)
      const tf = Array.from({ length: ile }, (_, k) => start + Math.floor(u01(`${K}|f|${j}|${p + 1}|${k}`) * P.okres)).sort((a, b) => a - b);
      const piaty = ile >= LIM ? tf[LIM - 1] : start;
      const wPolowie: Rzut10mFP[] = [];
      for (let i = LIM; i < tf.length; i++) {
        const t = tf[i], mi = Math.floor(t / 60);
        const gm = P.gole.findIndex((g, gi) => !zajete.has(gi) && g.kto === druz && Math.floor(g.t / 60) === mi);
        let gol = false, tt = t;
        if (gm >= 0 && (budzet === undefined || budzet > 0)) { zajete.add(gm); gol = true; if (budzet !== undefined) budzet--; }
        else if (budzet !== undefined && budzet > 0) {
          let best = -1, bd = Infinity;
          P.gole.forEach((g, gi) => { if (zajete.has(gi) || g.kto !== druz || g.t <= piaty || g.t < start || g.t >= start + P.okres) return; const d = Math.abs(g.t - t); if (d < bd) { bd = d; best = gi; } });
          if (best >= 0) { zajete.add(best); gol = true; budzet--; tt = P.gole[best].t; }
        }
        wPolowie.push({ t: tt, sd, nr: 0, gol, widoczny: false });
      }
      // przesunięte fauli (gol relacji) wracają do listy czasów; numer faulu w połowie po posortowaniu
      const nowe = [...tf.slice(0, LIM), ...wPolowie.map((r) => r.t)].sort((a, b) => a - b);
      faule[j][p] = nowe; wPolowie.sort((a, b) => a.t - b.t).forEach((r, k) => { r.nr = LIM + 1 + k; });
      rzuty.push(...wPolowie);
    }
  }
  // widoczność: jeden rzut na minutę; gol z rzutu ma pierwszeństwo, pudło — tylko gdy w tej minucie nie pada żaden gol relacji
  rzuty.sort((a, b) => a.t - b.t || a.sd - b.sd);
  const minuty = new Set<number>();
  for (const r of rzuty.filter((x) => x.gol)) { const mi = Math.floor(r.t / 60); if (!minuty.has(mi)) { minuty.add(mi); r.widoczny = true; } }
  for (const r of rzuty.filter((x) => !x.gol)) { const mi = Math.floor(r.t / 60); if (!minuty.has(mi) && !P.gole.some((g) => Math.floor(g.t / 60) === mi)) { minuty.add(mi); r.widoczny = true; } }
  return { faule, rzuty };
}


const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const u01 = (t: string) => h32(t) / 4294967296;

/** Stałe identyfikatory zawodników drużyny (gdy scena nie poda składu z protokołu): [0] = bramkarz. */
export const skladZastepczyFP = (L: LigaFP, i: number) => Array.from({ length: 5 }, (_, n) => `fp:${L.key}:${i}:${n}`);

/** Minuta `min` (0 … długość−1) meczu `m` kolejki `kol` ligi `L`. `sklady` — 5 z protokołu każdej drużyny, bramkarz pierwszy. */
/** `opcje.dl` — długość boiska sceny [m] (punkt 10 m w osi 0–100); brak = 40 m (MODEL: typowa hala FE). */
export function minutaFP(s: StanGry, L: LigaFP, kol: number, m0: MeczFP, min: number, sklady?: [string[], string[]], lawki?: [string[], string[]], opcje?: { dl?: number }): MinutaFP {
  const m: MeczFP = m0.wo?.boisko ? { ...m0.wo.boisko } : m0; // 2.1.25 (P127): walkower po proteście — scena gra mecz z boiska (jak relacja)
  const fut = L.dysc === "futsal"; const P = planRelacjiFP(s, L, kol, m);
  const okresMin = P.okres / 60, okres = Math.min(fut ? 2 : 3, Math.floor(min / okresMin) + 1);
  const t0 = min * 60, t1 = t0 + 60, start = (okres - 1) * P.okres;
  const K = `${L.key}|${kol}|${m.a}|${m.b}`;
  const sk: [string[], string[]] = [sklady?.[0]?.length ? sklady[0] : skladZastepczyFP(L, 0), sklady?.[1]?.length ? sklady[1] : skladZastepczyFP(L, 1)];
  // gole tej minuty (z relacji)
  const gole = P.gole.filter((g) => g.t >= t0 && g.t < t1).map((g) => (g.kto === m.a ? 0 : 1) as 0 | 1);
  const dG: [number, number] = [gole.filter((x) => x === 0).length, gole.filter((x) => x === 1).length];
  // faule: z wyniku ligi (fa) w połowie; czasy w połowie z hasza
  const faule: [number, number] = [0, 0], akum: [number, number] = [0, 0];
  const R10 = fut ? planRzutow10mFP(L, kol, m, P) : null; // 2.1.24: futsal — czasy fauli z planu rzutów z 10 m (te same klucze hasza)
  for (const j of [0, 1] as const) {
    if (R10) { for (const tf of R10.faule[j][okres - 1]) if (tf < t1) { akum[j]++; if (tf >= t0) faule[j]++; } continue; }
    const ile = Math.round(FAULE_FP.srednioNaPolowe * 12 / 20); // plaża: MODEL (bez fauli akumulowanych)
    for (let k = 0; k < ile; k++) { const tf = start + Math.floor(u01(`${K}|f|${j}|${okres}|${k}`) * P.okres);
      if (tf < t1 && tf >= t0) faule[j]++; }
  }
  const rzuty10m = R10 ? R10.rzuty.filter((r) => r.t >= t0 && r.t < t1).map((r) => ({ ...r })) : [];
  const r10 = rzuty10m.find((r) => r.widoczny);
  // strzały: gole + MODEL rozkładu pozostałych strzałów w minutach
  const dlug = P.czas / 60; const strz: [number, number] = [dG[0], dG[1]];
  for (const j of [0, 1] as const) { const ile = Math.max(0, STRZALY_FP[L.dysc] - (j === 0 ? m.ga : m.gb)); if (u01(`${K}|s|${j}|${min}`) < ile / dlug) strz[j]++; }
  // czerwona kartka z relacji
  const kartki: MinutaFP["kartki"] = [];
  if (P.czerwona && P.czerwona.t >= t0 && P.czerwona.t < t1) { const kto = (P.czerwona.kto === m.a ? 0 : 1) as 0 | 1; const pole = sk[kto].slice(1); kartki.push({ kto, typ: "czerwona", id: pole[h32(`${K}|cz`) % pole.length] }); }
  // sekwencja minuty: akcja drużyny z golem, inaczej ze strzałem, inaczej wg siły (posiadanie)
  const sa = L.druzyny[m.a].sila, sb = L.druzyny[m.b].sila;
  const kto: 0 | 1 = r10 ? r10.sd : dG[0] || dG[1] ? (dG[0] >= dG[1] ? 0 : 1) : strz[0] !== strz[1] ? (strz[0] > strz[1] ? 0 : 1) : (u01(`${K}|p|${min}`) < 1 / (1 + Math.exp((sb - sa) / 40)) ? 0 : 1);
  const X = (v: number) => (kto === 0 ? v : 100 - v);
  const sklad = sk[kto], pole = sklad.slice(1);
  const n = 3 + (h32(`${K}|n|${min}`) % 3);
  const sek: PunktAkcji[] = [{ x: X(8), y: 50, nosnik: sklad[0] }];
  for (let k = 1; k <= n; k++) { const v = 15 + (k / n) * (gole.length || strz[kto] ? 70 : 50); const y = 15 + u01(`${K}|y|${min}|${k}`) * 70;
    sek.push({ x: X(v), y, nosnik: pole[h32(`${K}|z|${min}|${k}`) % pole.length] }); }
  if (r10) { // 2.1.24: rzut z 10 m — wykonawca prowadzi piłkę na punkt, faul (6. lub kolejny), rzut wolny bez muru, strzał z wynikiem silnika
    const xp = 100 * (1 - RZUT_10M.odLinii / Math.max(20, opcje?.dl ?? 40)), wyk = pole[h32(`${K}|10|${min}`) % pole.length];
    sek.splice(1); const n2 = Math.max(1, n - 2);
    for (let k = 1; k <= n2; k++) sek.push({ x: X(15 + (k / n2) * 40), y: 15 + u01(`${K}|y|${min}|${k}`) * 70, nosnik: k === n2 ? wyk : pole[h32(`${K}|z|${min}|${k}`) % pole.length] });
    sek.push({ x: X(xp - 6), y: 40 + u01(`${K}|10y|${min}`) * 20, nosnik: wyk }, { x: X(xp), y: 50, nosnik: wyk, zdarzenie: "wolny" });
    if (r10.gol) sek.push({ x: X(100), y: 44 + u01(`${K}|g|${min}`) * 12, h: 0.4, nosnik: wyk, zdarzenie: "gol" });
    else sek.push({ x: X(99), y: 44 + u01(`${K}|o|${min}`) * 12, h: 0.8, nosnik: sk[1 - kto][0], zdarzenie: u01(`${K}|10c|${min}`) < 0.6 ? "obrona" : "strzal" });
    r10.kto = wyk; strz[kto] = Math.max(strz[kto], 1);
  }
  const strzelec = sek[sek.length - 1].nosnik;
  let wolny: string | undefined; // 2.1.26 (H26)
  if (!r10 && (faule[0] || faule[1])) { const j = faule[0] >= faule[1] ? 0 : 1; const ost = sek[sek.length - 1]; if (j !== kto && !gole.length) { sek.push({ x: ost.x, y: ost.y, nosnik: ost.nosnik, zdarzenie: "faul" }); if (!fut && ost.nosnik) wolny = wykonawcaRzutu("plaza", true, ost.nosnik); } }
  if (r10) { /* sekwencja rzutu z 10 m już zakończona strzałem */ }
  else if (dG[kto]) sek.push({ x: X(100), y: 44 + u01(`${K}|g|${min}`) * 12, h: 0.4, nosnik: strzelec, zdarzenie: "gol" });
  else if (strz[kto]) sek.push({ x: X(99), y: 44 + u01(`${K}|o|${min}`) * 12, h: 0.8, nosnik: sk[1 - kto][0], zdarzenie: u01(`${K}|c|${min}`) < 0.45 ? "obrona" : "strzal" });
  const techG = !r10 && dG[kto] && strzelec ? P.gole.find((g) => g.t >= t0 && g.t < t1 && (g.kto === m.a ? 0 : 1) === kto)?.technika : undefined; // 2.1.27
  // 2.1.20: asystent AUTO — wynik przed tą minutą (z relacji), lotny bramkarz i zmiany hokejowe (ta sama funkcja dla obu drużyn)
  const przed: [number, number] = [P.gole.filter((g) => g.t < t0 && g.kto === m.a).length, P.gole.filter((g) => g.t < t0 && g.kto !== m.a).length];
  const lotny: [boolean, boolean] = [lotnyAuto(L.dysc, min, przed[0], przed[1]), lotnyAuto(L.dysc, min, przed[1], przed[0])];
  const naBoisku = lawki ? ([0, 1] as const).map((j) => naBoiskuAuto(s, sk[j], lawki[j], min)) as [string[], string[]] : undefined;
  // 2.1.26 (H25): time-out i 4 sekundy — tylko dane dla sceny (bez wpływu na sekwencję, gole i wynik): time-out z wpisów relacji,
  // przekroczenia 4 sekund z wyniku silnika (MeczFP.c4) w czasach z hasza (osobne klucze „4s” — pozostałe hasze bez zmian)
  const A = L.druzyny[m.a]?.nazwa;
  const timeouty = fut ? P.wpisy.filter((w) => w.t >= t0 && w.t < t1).flatMap((w) => { const x = RE_PRZERWY_NA_ZADANIE.exec(w.tekst); return x ? [{ kto: (x[1] === A ? 0 : 1) as 0 | 1, t: w.t }] : []; }) : [];
  const czterySekundy = fut && m.c4 ? ([0, 1] as const).flatMap((j) => Array.from({ length: m.c4![j] }, (_, k) => ({ kto: j, t: 30 + Math.floor(u01(`${K}|4s|${j}|${k}`) * (P.czas - 60)) }))).filter((c) => c.t >= t0 && c.t < t1) : [];
  return { sek, delta: { strz, faule, gole: dG }, kartki, fauleAkum: akum, okres, lotny, ...(naBoisku ? { naBoisku } : {}), ...(rzuty10m.length ? { rzuty10m } : {}), ...(timeouty.length ? { timeouty } : {}), ...(czterySekundy.length ? { czterySekundy } : {}), ...(wolny ? { wolnyWykonuje: wolny } : {}), ...(techG && strzelec ? { technika: { [strzelec]: techG } } : {}) };
}
