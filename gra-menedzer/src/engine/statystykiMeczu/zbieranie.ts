// Zbieranie statystyk zawodników z toru piłki każdej minuty (m.sekwencja: punkty x/y z nośnikiem). Hak: koniec kroku minuty
// (meczNaZywo.krokMinuty) — ten sam dla meczu oglądanego, meczu z oczu zawodnika i meczu tła modelem na żywo (4 kariery).
// Definicje (wzorzec agent-herby-2117 cf8cf29f6, P44); odcinek toru = zagranie od nośnika punktu i do punktu i+1:
//  • podanie: odcinek od zawodnika drużyny A do innego zawodnika; celne — gdy kończy się u partnera;
//  • przechwyt: podanie po ziemi kończy się u rywala (pojedynek wygrany przez przechwytującego);
//  • pojedynek w powietrzu: piłka górą (fizyka „g”/„gl”, bez fizyki — wysokość ≥ 1,2 m) kończy się u rywala albo u partnera na połowie rywala;
//  • faul: punkt „faul” — pojedynek wygrany przez faulowanego;
//  • wybicie: zagranie z własnego pola karnego, które nie trafia do partnera (nie liczy się jako podanie);
//  • strzał, xG, strzelec i celność — z m.staty.strzaly (kto/celny zapisane przez silnik; stary zapis: ostatni nośnik drużyny przed strzałem);
//  • kluczowe podanie: ostatnie podanie partnera do strzelca w tej samej akcji.
// Czyste liczenie — bez losowania (strumień RNG meczu bez zmian).
import type { MeczLive, PunktAkcji } from "../meczNaZywo";
import { DL_PZ, PZ, type StanStatyZawodnikow, type StatyZawodnikaMeczu } from "./typy";

/** Pole karne: 16,5 m z 105 m długości (oś x 0–100), 40,32 m z 68 m szerokości (oś y 0–100). */
const PK_X = (16.5 / 105) * 100, PK_Y = (40.32 / 68) * 50;
const wPolu = (p: PunktAkcji, bramkaStrony: 0 | 1) => Math.abs(p.y - 50) <= PK_Y && (bramkaStrony === 0 ? p.x <= PK_X : p.x >= 100 - PK_X);
const STRZAL = new Set(["strzal", "gol", "obrona", "slupek", "karny"]);

/** Stan zbierania (leniwie — mecz wznowiony ze starego zapisu zaczyna od zera w bieżącej minucie). */
export function stanStatyZawodnikow(m: MeczLive): StanStatyZawodnikow {
  return (m.stP ??= { v: 1, zaw: {}, nStrz: m.staty.strzaly.length });
}

const PRZETWORZONE = new WeakSet<PunktAkcji[]>();

/** Koniec kroku minuty: dolicza tor tej minuty (albo tor ostatniej minuty połowy). */
export function zbierzMinute(m: MeczLive) {
  const sek = m.sekwencjaKonca?.sek ?? m.sekwencja ?? [];
  const S = stanStatyZawodnikow(m);
  const nowyTor = !PRZETWORZONE.has(sek); PRZETWORZONE.add(sek); // tor tej minuty liczony raz; strzały — zawsze wszystkie nowe
  const D = new Set([...m.dom.zagrali, ...m.dom.naBoisku]), G = new Set([...m.gosc.zagrali, ...m.gosc.naBoisku]);
  const strona = (id?: string): number => (!id ? -1 : D.has(id) ? 0 : G.has(id) ? 1 : -1);
  const zaw = (id: string) => (S.zaw[id] ??= new Array(DL_PZ).fill(0));
  const strzalSek = sek.findIndex((p) => !!p.zdarzenie && STRZAL.has(p.zdarzenie));
  if (nowyTor) for (let i = 0; i < sek.length; i++) {
    const p = sek[i], sp = strona(p.nosnik);
    if (p.zdarzenie === "faul" && sp >= 0 && p.nosnik) zaw(p.nosnik)[PZ.pojW]++;
    if (i === 0) continue;
    const a = sek[i - 1], sa = strona(a.nosnik);
    if (sa < 0 || !a.nosnik) continue;
    if (strzalSek >= 0 && i - 1 >= strzalSek) continue; // od strzału dalej to lot piłki, nie podanie
    if (p.zdarzenie === "faul" || (a.zdarzenie === "aut" && p.zdarzenie === "aut")) continue;
    const r = p.fiz?.r;
    if (r === "s") continue;
    if (p.nosnik === a.nosnik) continue; // prowadzenie piłki
    const doPartnera = sp === sa && !!p.nosnik;
    if (wPolu(a, sa === 0 ? 0 : 1) && !doPartnera) { zaw(a.nosnik)[PZ.wyb]++; continue; }
    zaw(a.nosnik)[PZ.pod]++;
    if (doPartnera) zaw(a.nosnik)[PZ.podC]++;
    const gora = r ? r === "g" || r === "gl" : (p.h ?? 0) >= 1.2;
    if (sp >= 0 && sp !== sa && !gora) { const l = zaw(p.nosnik!); l[PZ.prz]++; l[PZ.pojW]++; }
    if (gora && sp >= 0 && (sp !== sa || (sa === 0 ? p.x > 50 : p.x < 50))) zaw(p.nosnik!)[PZ.pojW]++;
  }
  // strzały tej minuty: strzelec, celność i kluczowe podanie
  const n = m.staty.strzaly.length;
  const koniec = strzalSek >= 0 ? strzalSek : sek.length - 1;
  const celnyTor = sek.some((p) => p.zdarzenie === "gol" || p.zdarzenie === "obrona");
  for (let k = S.nStrz; k < n; k++) {
    const st = m.staty.strzaly[k]; const sd = st.strona === "dom" ? 0 : 1;
    let j = !nowyTor ? -1 : st.kto ? sek.findIndex((p) => p.nosnik === st.kto) : -1;
    if (j < 0 && !st.kto && nowyTor) for (let q = koniec; q >= 0; q--) if (strona(sek[q]?.nosnik) === sd) { j = q; break; }
    const kto = st.kto ?? (j >= 0 ? sek[j].nosnik : undefined); if (!kto) continue;
    const l = zaw(kto); l[PZ.strzaly]++; l[PZ.xg100] += Math.round(st.xg * 100);
    if (st.celny ?? (st.gol || (celnyTor && k === n - 1))) l[PZ.celne]++;
    if (j >= 0) for (let q = j - 1; q >= 0; q--) { const id = sek[q].nosnik; if (!id) break; if (id === kto) continue; if (strona(id) === sd) zaw(id)[PZ.kluczowe]++; break; }
  }
  S.nStrz = n;
}

/** Czytelne statystyki zawodnika z licznika meczu (brak licznika — zera). */
export function statyZLicznika(l: number[] | undefined): StatyZawodnikaMeczu {
  const g = (i: number) => l?.[i] ?? 0;
  return { strzaly: g(PZ.strzaly), celne: g(PZ.celne), xg: g(PZ.xg100) / 100, podania: g(PZ.pod), podaniaCelne: g(PZ.podC), kluczowe: g(PZ.kluczowe),
    przechwyty: g(PZ.prz), pojedynkiW: g(PZ.pojW), wybicia: g(PZ.wyb) };
}
/** Statystyki zawodnika w meczu na żywo (odczyt dla raportów i kariery zawodnika). */
export const statyZawodnikaWMeczu = (m: Pick<MeczLive, "stP">, id: string): StatyZawodnikaMeczu => statyZLicznika(m.stP?.zaw[id]);
