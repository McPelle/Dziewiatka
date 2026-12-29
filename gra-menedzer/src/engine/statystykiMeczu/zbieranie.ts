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
import type { StanGry } from "../types";
import { detale, IDX } from "../umiejetnosci";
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
export function zbierzMinute(m: MeczLive, s?: StanGry) {
  const sek = m.sekwencjaKonca?.sek ?? m.sekwencja ?? [];
  const S = stanStatyZawodnikow(m);
  const nowyTor = !PRZETWORZONE.has(sek); PRZETWORZONE.add(sek); // tor tej minuty liczony raz; strzały — zawsze wszystkie nowe
  const D = new Set([...m.dom.zagrali, ...m.dom.naBoisku]), G = new Set([...m.gosc.zagrali, ...m.gosc.naBoisku]);
  const strona = (id?: string): number => (!id ? -1 : D.has(id) ? 0 : G.has(id) ? 1 : -1);
  const zaw = (id: string) => (S.zaw[id] ??= new Array(DL_PZ).fill(0));
  const strzalSek = sek.findIndex((p) => !!p.zdarzenie && STRZAL.has(p.zdarzenie));
  const okres = okresMeczu(m.polowa, m.min);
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
    if (sp >= 0 && sp !== sa && p.nosnik) (S.straty ??= []).push({ o: okres, sd: sa as 0 | 1, x: Math.round(a.x), y: Math.round(a.y), kto: a.nosnik, przez: p.nosnik, ziemia: !gora }); // P48: strata = zagranie do rywala
    if (sp >= 0 && sp !== sa && !gora) { const l = zaw(p.nosnik!); l[PZ.prz]++; l[PZ.pojW]++; }
    if (gora && sp >= 0 && (sp !== sa || (sa === 0 ? p.x > 50 : p.x < 50))) zaw(p.nosnik!)[PZ.pojW]++;
  }
  // strzały tej minuty: strzelec, celność i kluczowe podanie
  const n = m.staty.strzaly.length;
  const koniec = strzalSek >= 0 ? strzalSek : sek.length - 1;
  const celnyTor = sek.some((p) => p.zdarzenie === "gol" || p.zdarzenie === "obrona");
  for (let k = S.nStrz; k < n; k++) {
    const st = m.staty.strzaly[k]; const sd = st.strona === "dom" ? 0 : 1;
    if (st.gol && !st.kto) continue; // samobój (meczNaZywo: gol bez strzelca) — nie jest strzałem żadnego zawodnika
    let j = !nowyTor ? -1 : st.kto ? sek.findIndex((p) => p.nosnik === st.kto) : -1;
    if (j < 0 && !st.kto && nowyTor) for (let q = koniec; q >= 0; q--) if (strona(sek[q]?.nosnik) === sd) { j = q; break; }
    const kto = st.kto ?? (j >= 0 ? sek[j].nosnik : undefined); if (!kto) continue;
    const l = zaw(kto); l[PZ.strzaly]++; l[PZ.xg100] += Math.round(st.xg * 100);
    if (st.celny ?? (st.gol || (celnyTor && k === n - 1))) l[PZ.celne]++;
    if (j >= 0) for (let q = j - 1; q >= 0; q--) { const id = sek[q].nosnik; if (!id) break; if (id === kto) continue; if (strona(id) === sd) zaw(id)[PZ.kluczowe]++; break; }
  }
  xgMinuty(m, S, sek, strzalSek, okres);
  S.nStrz = n;
  if (s) rozegranie(m, s, S);
}

/** P48: okresy gry po 15 minut (doliczony czas — w ostatnim okresie połowy; krok kończący 1. połowę ma już polowa 2, min 45). */
export const OKRESY_MECZU = ["1–15'", "16–30'", "31–45'", "46–60'", "61–75'", "76–90'", "dogrywka"] as const;
export const okresMeczu = (pol: number, min: number): number =>
  pol >= 3 ? 6 : pol === 1 || min <= 45 ? (min <= 15 ? 0 : min <= 30 ? 1 : 2) : min <= 60 ? 3 : min <= 75 ? 4 : 5;
/** P48: strefy strzału — wymiary boiska z Przepisu 1 IFAB (pole bramkowe 5,5 m, pole karne 16,5 m; 105 × 68 m). */
export const STREFY_STRZALU = ["pole bramkowe", "pole karne", "spoza pola karnego", "bez zapisanego miejsca"] as const;
const PB_X = (5.5 / 105) * 100, PB_Y = (18.32 / 68) * 50;
/** Strefa strzału drużyny sd (0 — gospodarze atakują bramkę przy x = 100, 1 — goście przy x = 0). */
export function strefaStrzalu(x: number, y: number, sd: 0 | 1): number {
  const dx = sd === 0 ? 100 - x : x, dy = Math.abs(y - 50);
  return dx <= PB_X && dy <= PB_Y ? 0 : dx <= PK_X && dy <= PK_Y ? 1 : 2;
}
/** P48: przyrost xG drużyn w tej minucie (m.staty.xg — wszystkie strzały, także bez punktu na mapie: karne, stałe fragmenty)
 *  ze strefą: strzały z mapy tej minuty (m.staty.strzaly, podział wg ich xG), inaczej punkt strzału w torze, inaczej „bez miejsca”. */
function xgMinuty(m: MeczLive, S: StanStatyZawodnikow, sek: PunktAkcji[], strzalSek: number, okres: number) {
  const xg = m.staty.xg; const x0 = (S.xg0 ??= [xg[0], xg[1]]);
  for (const sd of [0, 1] as const) {
    const d = xg[sd] - x0[sd]; if (!(d > 0)) continue;
    const nowe = m.staty.strzaly.slice(S.nStrz).filter((st) => (st.strona === "dom" ? 0 : 1) === sd);
    const log = (S.xgLog ??= []);
    if (nowe.length) {
      const w = nowe.reduce((a, st) => a + st.xg, 0);
      const ile = nowe.map((st) => (w > 0 ? (d * st.xg) / w : d / nowe.length));
      ile[ile.length - 1] = d - ile.slice(0, -1).reduce((a, b) => a + b, 0); // suma dokładnie = przyrost
      nowe.forEach((st, k) => log.push({ o: okres, sd, xg: ile[k], s: strefaStrzalu(st.x, st.y, sd) }));
    } else {
      const p = strzalSek >= 0 ? sek[strzalSek] : undefined; const naBramke = p && (sd === 0 ? p.x > 50 : p.x < 50);
      log.push({ o: okres, sd, xg: d, s: p && naBramke ? strefaStrzalu(p.x, p.y, sd) : 3 });
    }
  }
  S.xg0 = [xg[0], xg[1]];
}

/** Rozegranie piłki poza torem akcji (2.1.19, MODEL): tor minuty pokazuje tylko akcję kończącą się strzałem, stratą albo
 *  stałym fragmentem — podania w budowaniu (wymiana w obronie i środku pola) liczy model z posiadania tej minuty:
 *  ROZEGRANIE.naMinute podań na minutę gry obu drużyn w proporcji do posiadania, podający wg pozycji i podań krótkich,
 *  celność z podań krótkich podającego (Ekstraklasa ≈ 76%, niżej mniej). Normy łącznie z torem: 814 ± 160 podań na mecz,
 *  celność 80,3 ± 5% (wzorce sesji 4, EK). Hasz z ziarna meczu — strumień losowania meczu bez zmian. */
export const ROZEGRANIE = { naMinute: 5.65, celnosc: 0.765, podKEk: 73, skala: 250, waga: { BR: 0.5, OBR: 1.1, POM: 1.4, NAP: 0.6 } as Record<string, number> };
const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function rozegranie(m: MeczLive, s: StanGry, S: StanStatyZawodnikow) {
  const p0 = S.pos0 ?? [m.staty.posD, m.staty.posN]; S.pos0 = [m.staty.posD, m.staty.posN];
  const dn = m.staty.posN - p0[1]; if (dn <= 0) return;
  const udzD = (m.staty.posD - p0[0]) / dn, minuty = dn / 10; // posiadanie liczone po 10 na minutę (meczNaZywo)
  const acc = (S.acc ??= [0, 0]);
  const zaw = (id: string) => (S.zaw[id] ??= new Array(DL_PZ).fill(0));
  const ziarno = m.los?.ziarno ?? 0;
  for (const [j, z, udz] of [[0, m.dom, udzD], [1, m.gosc, 1 - udzD]] as const) {
    acc[j] += ROZEGRANIE.naMinute * udz * minuty; const ile = Math.floor(acc[j]); acc[j] -= ile; if (ile <= 0) continue;
    const gracze = z.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean); if (gracze.length < 2) continue;
    const wagi = gracze.map((p) => (ROZEGRANIE.waga[p.poz] ?? 1) * (0.5 + detale(p)[IDX.podK] / 100)), suma = wagi.reduce((a, b) => a + b, 0);
    for (let k = 0; k < ile; k++) {
      const kl = `${ziarno}|roz|${m.polowa}|${m.min}|${j}|${k}`;
      let x = (h32(kl) / 4294967296) * suma, i = 0; while (i < wagi.length - 1 && x >= wagi[i]) { x -= wagi[i]; i++; }
      const p = gracze[i], l = zaw(p.id);
      const cel = Math.max(0.45, Math.min(0.95, ROZEGRANIE.celnosc + (detale(p)[IDX.podK] - ROZEGRANIE.podKEk) / ROZEGRANIE.skala));
      l[PZ.pod]++; if (h32(`${kl}|c`) / 4294967296 < cel) l[PZ.podC]++;
    }
  }
}

/** Czytelne statystyki zawodnika z licznika meczu (brak licznika — zera). */
export function statyZLicznika(l: number[] | undefined): StatyZawodnikaMeczu {
  const g = (i: number) => l?.[i] ?? 0;
  return { strzaly: g(PZ.strzaly), celne: g(PZ.celne), xg: g(PZ.xg100) / 100, podania: g(PZ.pod), podaniaCelne: g(PZ.podC), kluczowe: g(PZ.kluczowe),
    przechwyty: g(PZ.prz), pojedynkiW: g(PZ.pojW), wybicia: g(PZ.wyb) };
}
/** Statystyki zawodnika w meczu na żywo (odczyt dla raportów i kariery zawodnika). */
export const statyZawodnikaWMeczu = (m: Pick<MeczLive, "stP">, id: string): StatyZawodnikaMeczu => statyZLicznika(m.stP?.zaw[id]);
