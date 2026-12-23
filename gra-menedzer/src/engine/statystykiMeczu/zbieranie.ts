// P44 — pełne statystyki meczu dla obu drużyn, czytane z toru piłki każdej minuty (m.sekwencja: punkty x/y z nośnikiem
// i fizyką zagrania). Hak: koniec kroku minuty (meczNaZywo → krokMinuty) — ten sam dla meczu oglądanego, meczu z oczu
// zawodnika i meczu tła modelem na żywo, więc w 4 karierach liczby powstają identycznie.
// Definicje (README): odcinek toru = zagranie od nośnika punktu i do punktu i+1.
//  • podanie: odcinek po ziemi lub górą (fiz.r „z”/„g”) od zawodnika drużyny A; celne — gdy kończy się u partnera;
//  • przechwyt: podanie po ziemi kończy się u rywala (pojedynek na ziemi wygrany przez przechwytującego);
//  • pojedynek w powietrzu: piłka górą („g”/„gl”) kończy się u zawodnika na połowie rywala podającego albo u rywala;
//  • faul: punkt „faul” — pojedynek na ziemi wygrany przez faulowanego (nośnik punktu);
//  • wybicie: zagranie z własnego pola karnego, które nie trafia do partnera (nie liczy się jako podanie);
//  • akcja w polu karnym: punkt z nośnikiem drużyny atakującej w polu karnym rywala (raz na akcję);
//  • strzały, xG, interwencje bramkarza, faule, spalone — z m.staty (silnik); strzelec — zapisany u źródła (zapiszStrzal);
//  • kluczowe podanie: ostatnie podanie partnera do strzelca w tej samej akcji.
import type { MeczLive, PunktAkcji } from "../meczNaZywo";
import { zapiszMinutePowtorki } from "../relacjaMeczu/powtorka";
import { DL_PZ, PZ, type StanStatyPelne, type StatyDruzynMeczu } from "./typy";

declare module "../meczNaZywo" {
  interface MeczLive {
    /** P44: pełne statystyki zbierane z toru piłki (engine/statystykiMeczu) */
    stP?: StanStatyPelne;
  }
}

const para = (): [number, number] => [0, 0];
export const noweStatyDruzyn = (): StatyDruzynMeczu => ({ pod: para(), podC: para(), pk: para(), pow: para(), ziem: para(), prz: para(), wyb: para() });
/** Pole karne: 16,5 m z 105 m długości (oś x 0–100), 40,32 m z 68 m szerokości (oś y 0–100). */
const PK_X = (16.5 / 105) * 100, PK_Y = (40.32 / 68) * 50;
const wPolu = (p: PunktAkcji, bramkaStrony: 0 | 1) => Math.abs(p.y - 50) <= PK_Y && (bramkaStrony === 0 ? p.x <= PK_X : p.x >= 100 - PK_X);

/** Stan zbierania (leniwie — mecz wznowiony ze starego zapisu zaczyna od zera w bieżącej minucie). */
export function stanStatyPelne(m: MeczLive): StanStatyPelne {
  return (m.stP ??= { v: 1, d: noweStatyDruzyn(), zaw: {}, nStrz: m.staty.strzaly.length });
}

const PRZETWORZONE = new WeakSet<PunktAkcji[]>();

/** Koniec kroku minuty: dolicza tor tej minuty (albo tor ostatniej minuty połowy). */
export function zbierzMinute(m: MeczLive) {
  const sek = m.sekwencjaKonca?.sek ?? m.sekwencja;
  if (!sek || PRZETWORZONE.has(sek)) return;
  PRZETWORZONE.add(sek);
  try { zapiszMinutePowtorki(m, sek); } catch { /* powtórka nie zatrzymuje meczu */ } // 2.1.22 (P50)
  const S = stanStatyPelne(m);
  const D = new Set([...m.dom.zagrali, ...m.dom.naBoisku]), G = new Set([...m.gosc.zagrali, ...m.gosc.naBoisku]);
  const strona = (id?: string): number => (!id ? -1 : D.has(id) ? 0 : G.has(id) ? 1 : -1);
  const zaw = (id: string) => { let l = S.zaw[id]; if (!l) l = S.zaw[id] = new Array(DL_PZ).fill(0); return l; };
  const d = S.d;
  const wPk: boolean[] = [false, false];
  const strzalSek = sek.findIndex((p) => p.zdarzenie === "strzal" || p.zdarzenie === "gol" || p.zdarzenie === "obrona" || p.zdarzenie === "slupek" || p.zdarzenie === "karny");
  for (let i = 0; i < sek.length; i++) {
    const p = sek[i], sp = strona(p.nosnik);
    if (sp >= 0 && !wPk[sp] && wPolu(p, sp === 0 ? 1 : 0)) { wPk[sp] = true; d.pk[sp]++; }
    if (p.zdarzenie === "faul" && sp >= 0) { d.ziem[sp]++; if (p.nosnik) zaw(p.nosnik)[PZ.pojW]++; }
    if (i === 0) {
      // 2.1.23: odbiór na granicy minut — nowa akcja rywala zaczyna się od przejęcia piłki po zagraniu z poprzedniej minuty
      // (bez stałego fragmentu i bez strzału): niecelne podanie (albo wybicie z własnego pola karnego) i przechwyt
      const o = S.ost, so = strona(o?.[0]);
      if (o && sp >= 0 && so >= 0 && sp !== so && o[3] === m.polowa && !o[4] && !p.zdarzenie) {
        if (wPolu({ x: o[1], y: o[2] }, so === 0 ? 0 : 1)) { d.wyb[so]++; zaw(o[0])[PZ.wyb]++; }
        else { d.pod[so]++; zaw(o[0])[PZ.pod]++; d.prz[sp]++; const l = zaw(p.nosnik!); l[PZ.prz]++; }
      }
      continue;
    }
    const a = sek[i - 1], sa = strona(a.nosnik);
    if (sa < 0 || !a.nosnik) continue;
    if (strzalSek >= 0 && i - 1 >= strzalSek) continue; // od strzału dalej to lot piłki, nie podanie
    if (p.zdarzenie === "faul" || (a.zdarzenie === "aut" && p.zdarzenie === "aut")) continue;
    const r = p.fiz?.r;
    if (r === "s") continue;
    const zWlasnegoPola = wPolu(a, sa === 0 ? 0 : 1);
    const doPartnera = sp === sa && p.nosnik !== a.nosnik;
    if (p.nosnik === a.nosnik) continue; // prowadzenie piłki
    if (zWlasnegoPola && !doPartnera) { d.wyb[sa]++; zaw(a.nosnik)[PZ.wyb]++; continue; }
    d.pod[sa]++; zaw(a.nosnik)[PZ.pod]++;
    if (doPartnera) { d.podC[sa]++; zaw(a.nosnik)[PZ.podC]++; }
    const gora = r === "g" || r === "gl";
    if (sp >= 0 && sp !== sa && !gora) { d.prz[sp]++; d.ziem[sp]++; const l = zaw(p.nosnik!); l[PZ.prz]++; l[PZ.pojW]++; }
    if (gora && sp >= 0 && (sp !== sa || (sa === 0 ? p.x > 50 : p.x < 50))) { d.pow[sp]++; zaw(p.nosnik!)[PZ.pojW]++; }
  }
  { const ost = [...sek].reverse().find((q) => q.nosnik); const zd = strzalSek >= 0 ? "strzal" : (sek[sek.length - 1].zdarzenie ?? "");
    S.ost = ost?.nosnik ? [ost.nosnik, ost.x, ost.y, m.polowa, zd] : undefined; } // 2.1.23: akcja zakończona zdarzeniem (strzał, aut, rożny…) nie daje przechwytu
  // strzały tej minuty — strzelec zapisany u źródła (zapiszStrzal przy każdym m.staty.strz++), kluczowe podanie z toru
  for (const [sd, kto, xg100] of S.buf ?? []) {
    const l = zaw(kto); l[PZ.strzaly]++; l[PZ.xg100] += xg100;
    let j = -1; for (let q = sek.length - 1; q >= 0; q--) if (sek[q].nosnik === kto) { j = q; break; }
    for (let q = j - 1; j > 0 && q >= 0; q--) { const id = sek[q].nosnik; if (!id) break; if (id === kto) continue; if (strona(id) === sd) zaw(id)[PZ.kluczowe]++; break; }
  }
  S.buf = [];
  S.nStrz = m.staty.strzaly.length;
}

/** Hak u źródła: strzał drużyny (0 gospodarz, 1 gość) z wykonawcą i xG — w tej samej linii co m.staty.strz++. */
export function zapiszStrzal(m: MeczLive, sd: number, kto: string | undefined, xg: number) {
  if (!kto) return;
  const S = stanStatyPelne(m);
  (S.buf ??= []).push([sd, kto, Math.round(xg * 100)]);
}
/** Tabela pełnych statystyk [etykieta, gosp., gość] — wspólna dla relacji na żywo i protokołu po meczu. */
export function tabelaPelnych(d: StatyDruzynMeczu, staty?: { faule?: [number, number]; spalone?: [number, number]; obrony?: [number, number] }): [string, string, string][] {
  const proc = (c: number, a: number) => (a ? `${Math.round((c / a) * 100)}%` : "—");
  const w: [string, string, string][] = [
    ["Podania", String(d.pod[0]), String(d.pod[1])],
    ["Celność podań", proc(d.podC[0], d.pod[0]), proc(d.podC[1], d.pod[1])],
    ["Akcje w polu karnym", String(d.pk[0]), String(d.pk[1])],
    ["Pojedynki w powietrzu (wygrane)", String(d.pow[0]), String(d.pow[1])],
    ["Pojedynki na ziemi (wygrane)", String(d.ziem[0]), String(d.ziem[1])],
    ["Przechwyty", String(d.prz[0]), String(d.prz[1])],
  ];
  if (d.wyb[0] + d.wyb[1] > 0) w.push(["Wybicia", String(d.wyb[0]), String(d.wyb[1])]);
  if (staty?.obrony) w.push(["Interwencje bramkarza", String(staty.obrony[0]), String(staty.obrony[1])]);
  if (staty?.faule) w.push(["Faule", String(staty.faule[0]), String(staty.faule[1])]);
  if (staty?.spalone) w.push(["Spalone", String(staty.spalone[0]), String(staty.spalone[1])]);
  return w;
}
