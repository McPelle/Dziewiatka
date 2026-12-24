// Minuta meczu hali i plaży dla sceny 3D (2.1.19, dla sesji 4 — MeczGrany3D wg profilDyscypliny3d): sekwencja zagrań w formacie
// meczu na żywo (PunktAkcji: x — postęp wzdłuż boiska 0–100 w osi gospodarzy, y — w poprzek 0–100, nośnik = id zawodnika,
// zdarzenie strzal / gol / obrona / faul…). Jeden organizm z wynikiem ligi i relacją:
// • gole w tych samych minutach co w relacji tekstowej (planRelacjiFP — te same losowania), w minucie gola sekwencja kończy się
//   strzałem z golem; wynik po ostatniej minucie = wynik ligi (symulujMecz);
// • faule z wyniku ligi (MeczFP.fa: faule drużyny w połowach — z tych samych losowań co rzuty z 10 m), faule akumulowane w połowie
//   (FIFA Futsal 2025/26, Przepis 13.4–13.5: od 6. faulu rzut z drugiego punktu karnego — robi go rdzeń 3D); plaża — bez fauli akumulowanych;
// • czerwona kartka w minucie z relacji (Przepis 3 — osłabienie robi rdzeń 3D);
// • deterministycznie z klucza meczu (hasz) — bez losowania świata.
// MODEL GRY: liczba strzałów na mecz (STRZALY_FP), czasy fauli w połowie (hasz), kształt sekwencji (3–6 zagrań).
import type { StanGry } from "../types";
import type { PunktAkcji } from "../meczNaZywo";
import type { LigaFP, MeczFP } from "./typy";
import { planRelacjiFP } from "./relacja";
import { FAULE_FP } from "./liga";
import { lotnyAuto, naBoiskuAuto } from "./asystentFP";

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
}

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const u01 = (t: string) => h32(t) / 4294967296;

/** Stałe identyfikatory zawodników drużyny (gdy scena nie poda składu z protokołu): [0] = bramkarz. */
export const skladZastepczyFP = (L: LigaFP, i: number) => Array.from({ length: 5 }, (_, n) => `fp:${L.key}:${i}:${n}`);

/** Minuta `min` (0 … długość−1) meczu `m` kolejki `kol` ligi `L`. `sklady` — 5 z protokołu każdej drużyny, bramkarz pierwszy. */
export function minutaFP(s: StanGry, L: LigaFP, kol: number, m0: MeczFP, min: number, sklady?: [string[], string[]], lawki?: [string[], string[]]): MinutaFP {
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
  for (const j of [0, 1] as const) {
    const ile = fut ? (m.fa?.[j]?.[okres - 1] ?? Math.round(FAULE_FP.srednioNaPolowe)) : Math.round(FAULE_FP.srednioNaPolowe * 12 / 20); // plaża: MODEL (bez fauli akumulowanych)
    for (let k = 0; k < ile; k++) { const tf = start + Math.floor(u01(`${K}|f|${j}|${okres}|${k}`) * P.okres);
      if (tf < t1) { if (fut) akum[j]++; if (tf >= t0) faule[j]++; } }
  }
  // strzały: gole + MODEL rozkładu pozostałych strzałów w minutach
  const dlug = P.czas / 60; const strz: [number, number] = [dG[0], dG[1]];
  for (const j of [0, 1] as const) { const ile = Math.max(0, STRZALY_FP[L.dysc] - (j === 0 ? m.ga : m.gb)); if (u01(`${K}|s|${j}|${min}`) < ile / dlug) strz[j]++; }
  // czerwona kartka z relacji
  const kartki: MinutaFP["kartki"] = [];
  if (P.czerwona && P.czerwona.t >= t0 && P.czerwona.t < t1) { const kto = (P.czerwona.kto === m.a ? 0 : 1) as 0 | 1; const pole = sk[kto].slice(1); kartki.push({ kto, typ: "czerwona", id: pole[h32(`${K}|cz`) % pole.length] }); }
  // sekwencja minuty: akcja drużyny z golem, inaczej ze strzałem, inaczej wg siły (posiadanie)
  const sa = L.druzyny[m.a].sila, sb = L.druzyny[m.b].sila;
  const kto: 0 | 1 = dG[0] || dG[1] ? (dG[0] >= dG[1] ? 0 : 1) : strz[0] !== strz[1] ? (strz[0] > strz[1] ? 0 : 1) : (u01(`${K}|p|${min}`) < 1 / (1 + Math.exp((sb - sa) / 40)) ? 0 : 1);
  const X = (v: number) => (kto === 0 ? v : 100 - v);
  const sklad = sk[kto], pole = sklad.slice(1);
  const n = 3 + (h32(`${K}|n|${min}`) % 3);
  const sek: PunktAkcji[] = [{ x: X(8), y: 50, nosnik: sklad[0] }];
  for (let k = 1; k <= n; k++) { const v = 15 + (k / n) * (gole.length || strz[kto] ? 70 : 50); const y = 15 + u01(`${K}|y|${min}|${k}`) * 70;
    sek.push({ x: X(v), y, nosnik: pole[h32(`${K}|z|${min}|${k}`) % pole.length] }); }
  const strzelec = sek[sek.length - 1].nosnik;
  if (faule[0] || faule[1]) { const j = faule[0] >= faule[1] ? 0 : 1; const ost = sek[sek.length - 1]; if (j !== kto && !gole.length) sek.push({ x: ost.x, y: ost.y, nosnik: ost.nosnik, zdarzenie: "faul" }); }
  if (dG[kto]) sek.push({ x: X(100), y: 44 + u01(`${K}|g|${min}`) * 12, h: 0.4, nosnik: strzelec, zdarzenie: "gol" });
  else if (strz[kto]) sek.push({ x: X(99), y: 44 + u01(`${K}|o|${min}`) * 12, h: 0.8, nosnik: sk[1 - kto][0], zdarzenie: u01(`${K}|c|${min}`) < 0.45 ? "obrona" : "strzal" });
  // 2.1.20: asystent AUTO — wynik przed tą minutą (z relacji), lotny bramkarz i zmiany hokejowe (ta sama funkcja dla obu drużyn)
  const przed: [number, number] = [P.gole.filter((g) => g.t < t0 && g.kto === m.a).length, P.gole.filter((g) => g.t < t0 && g.kto !== m.a).length];
  const lotny: [boolean, boolean] = [lotnyAuto(L.dysc, min, przed[0], przed[1]), lotnyAuto(L.dysc, min, przed[1], przed[0])];
  const naBoisku = lawki ? ([0, 1] as const).map((j) => naBoiskuAuto(s, sk[j], lawki[j], min)) as [string[], string[]] : undefined;
  return { sek, delta: { strz, faule, gole: dG }, kartki, fauleAkum: akum, okres, lotny, ...(naBoisku ? { naBoisku } : {}) };
}
