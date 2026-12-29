// AI zawodnika w meczu 3D (sesja 6) — decyzje na tick (~10 Hz) dla każdego zawodnika, którego nie prowadzi gracz.
// Kształt drużyny i zamiary: taktykaZespolu/mecz3d (te same dane co szybki silnik). Wynik (strzały, faule, gole) rozstrzyga
// sekwencja minuty silnika — AI wykonuje je TYLKO z `wymog` (jeden organizm); w trybie `swobodnie` (laboratorium) może strzelać samo.
// Deterministyczne: szum decyzji z hasza (ziarno, zawodnik, okno reakcji), bez Math.random.
import { przydzielSloty } from "../mecz";
import { PRZEPIS_1 } from "../przepisyIfab/wymiary";
import { RZUT_WOLNY_ODLEGLOSC_M } from "../przepisyIfab/odleglosci";
import { intencjaTaktyczna3D, type FazaGry, type IntencjaZespolu3D, type StalyFragment, type Wyzwalacz } from "../taktykaZespolu/mecz3d";
import { planZespolu } from "../taktykaZespolu/plan";
import type { PlanZespolu } from "../taktykaZespolu/typy";
import { BOISKO_HALI } from "../aiSedziow3d/hala";
import { geoMigawki, intencjaHali } from "./hala";
import type { StanGry, Zawodnik } from "../types";
import { A, doDruzyny, h01, odl, parametryTrudnosci, szansaDryblingu, szansaOdbioru, szansaPodania, vMax, wartosc, xgStrzalu, zakres, zDruzyny } from "./model";
import type { AkcjaZPilka, IntencjaZawodnika, MigawkaSwiata, V2, ZadanieAI } from "./typy";

const BOISKO = { dl: 105, sz: 68 };
/** MODEL: koszt zakończenia akcji strzałem (utrata posiadania) — kalibracja udziału strzałów z pola karnego (README). */
const KOSZT_STRZALU = 0.009;
/** Przejście po zmianie posiadania (posiadanieOd z rdzenia sesji 4): 5 s — kontrpressing wg Bauer & Anzer 2021 (Data Min. Knowl.
 *  Discov. 35: odbiór w ciągu 5 s po stracie); to samo okno dla kontrataku — MODEL. Sprint w przejściu, gdy cel > 35 m (MODEL);
 *  nachylenie tempa długiego dojścia 0,04 m/s na metr (MODEL). Oba z kalibracji na odgrywaczu sesji 4 (sprinty 48 ± 16, > 20 km/h 900 ± 300 m). */
const OKNO_PRZEJSCIA = 5, PROG_SPRINTU = 35, NACH = 0.04;
/** Dojście na pozycję przy stałym fragmencie: najwyżej 5 m/s (18 km/h, poniżej progu 19,8 km/h szybkiego biegu) — MODEL. */
const TEMPO_SFG = 5, TEMPO_SFG_NA_CZAS = 2.5;
/** Zmęczenie w tempie dojścia: mnożnik ZM_A + ZM_B × kondycja / 100 (MODEL; przegląd 0,8 → −13%, 0,4 → −33%, 0,6 → cel
 *  Bradley i in. 2009: bieg > 14,4 km/h w ostatnich 15 min o 20–26% niższy niż w pierwszych 15). */
const ZM_A = 0.6, ZM_B = 1 - ZM_A;
/** Tempo dojścia bez zadania pilnego: nachylenie 1,5–6 m i 6–15 m (MODEL; kalibracja biegu > 14,4 km/h do Bradley i in. 2009:
 *  średnio 2549 m na zawodnika z pola — przegląd 0,35/0,1 → 3,9 km, 0,3/0,07 → 2,7 km). */
const T_SR: [number, number] = [0.3, 0.07];
/** Mnożnik tempa pozycji (MODEL; proporcje Bradley i in. 2009 — przegląd skal 0 / 0,3 / 0,5 / 1 na odgrywaczu sesji 4). */
const WSP_POZYCJI: Partial<Record<string, number>> = { SO: 0.979, LO: 1.02, PO: 1.02, LWA: 1.02, PWA: 1.02, LP: 1.018, PP: 1.018, LS: 1.018, PS: 1.018, DP: 0.985, SP: 0.985, OP: 0.985, NAP: 0.997, DN: 0.997 };
/** Premia użyteczności długiego podania bramkarza do przodu (MODEL, kalibracja na odgrywaczu sesji 4 do 47% podań ≥ 32 m — Opta Analyst, PL 2024/25:
 *  przegląd 0 / 0,01 / 0,015 / 0,02 / 0,025 / 0,04 → 39 / 40 / 44 / 46 / 48 / 57% w laboratorium kształtu; 0,022 → 42,5% w laboratorium 40 meczów). */
/** P31 — „nie wdawaj się w pojedynki”: kara użyteczności dryblingu (MODEL); próg doskoku do odbioru 0,42 → 0,54 (MODEL). */
const KARA_DRYBLINGU_BEZ_POJEDYNKOW = 0.15;
const PREMIA_DLUGIE_BR = 0.03, BAZA_DLUGIE_BR = 0.03; // baza +0,03 po podpięciu decyzji nosiciela bez stałej rdzenia (lab sesji 4, 40 meczów: −0,01 → 29%, 0,03 → 45,5%)
interface Pamiec { przydz: Map<string, ReturnType<typeof przydzielSloty>>; plan: Map<string, PlanZespolu> }
const PAM = new WeakMap<StanGry, Pamiec>();
const pam = (s: StanGry): Pamiec => { let p = PAM.get(s); if (!p) { p = { przydz: new Map(), plan: new Map() }; PAM.set(s, p); } return p; };

/** br — bramkarz: z pozycji zawodnika albo z flagi migawki (hala: zawodnicy spoza s.zawodnicy, G6-69) */
interface Gracz { id: string; z: Zawodnik | undefined; p: V2; v: V2; kond: number; ster: boolean; zolta: boolean; br: boolean }

/** Decyzje wszystkich niesterowanych zawodników na tę chwilę. */
export function decyzjeTicku(s: StanGry, m: MigawkaSwiata): IntencjaZawodnika[] {
  const B = m.boisko ?? (m.dyscyplina ? BOISKO_HALI[m.dyscyplina] : BOISKO), { dl, sz } = B;
  const GE = geoMigawki(m); // futsal i plaża: bramka, pole karne, bez spalonego (hala.ts)
  const wynik: IntencjaZawodnika[] = [];
  const P = pam(s);
  const druz = m.druzyny.map((d) => ({ d, g: d.zawodnicy.map((x) => ({ id: x.id, z: s.zawodnicy[x.id], p: doDruzyny(x.p, d.kier, dl, sz), v: [d.kier * x.v[0], d.kier * x.v[1]] as V2, kond: Math.min(x.kondycja, s.zawodnicy[x.id]?.kondycja ?? 100), ster: !!x.sterowany, zolta: !!x.zolta, br: s.zawodnicy[x.id]?.poz === "BR" || !!x.bramkarz })) as Gracz[] }));
  for (const sd of [0, 1] as const) {
    const { d, g } = druz[sd], rywal = druz[1 - sd];
    const R: V2[] = rywal.g.map((x) => [dl - x.p[0], sz - x.p[1]] as V2); // rywale w NASZEJ ramce (ich ramka odbita)
    const rywalG = rywal.g.map((x, i) => ({ ...x, p: R[i] }));
    const pil = doDruzyny([m.pilka.p[0], m.pilka.p[1]], d.kier, dl, sz);
    const mamy = m.posiada === sd, oni = m.posiada === 1 - sd;
    const swiezo = m.posiadanieOd != null && m.t - m.posiadanieOd < OKNO_PRZEJSCIA;
    const faza: FazaGry = m.przepis ? "sfg" : mamy ? (swiezo ? "przejscieDoAtaku" : pil[0] < dl * 0.33 ? "budowanie" : "atak") : oni ? (swiezo ? "przejscieDoObrony" : "obrona") : "obrona";
    const ids = g.map((x) => x.id);
    const kl = `${d.klubId}|${d.formacja}|${ids.join(",")}`;
    let przydz = P.przydz.get(kl); if (!przydz && !m.dyscyplina) { przydz = przydzielSloty(s, ids, d.formacja, false); P.przydz.set(kl, przydz); }
    let plan = P.plan.get(`${kl}|${rywal.d.klubId}`); if (!plan) { plan = planZespolu(s, d.klubId, g.map((x) => x.z).filter(Boolean) as Zawodnik[], rywal.g.map((x) => x.z).filter(Boolean) as Zawodnik[]); P.plan.set(`${kl}|${rywal.d.klubId}`, plan); }
    const sfg: StalyFragment | undefined = m.przepis && m.przepis.rodzaj !== "wznowienie"
      ? (() => { const mp = doDruzyny(m.przepis!.miejsce, d.kier, dl, sz); return { rodzaj: (m.przepis!.rodzaj === "dfksaf" && !m.dyscyplina ? "wolny" : m.przepis!.rodzaj) as StalyFragment["rodzaj"], atakujemy: m.przepis!.sd === sd, miejsce: { x: mp[0], y: mp[1] }, ...(m.przepis!.krotko != null ? { krotko: m.przepis!.krotko } : {}) }; })() : undefined;
    const wz = oni && !sfg && !m.dyscyplina ? wyzwalaczPressingu(m, d.kier, rywalG, pil, B) : undefined;
    // G6-58: bramkarz sterowany przez gracza — gra 5 na 4 tylko, gdy gracz sam wyszedł nim na połowę rywala; w bramce drużyna gra
    // zwykłym systemem (inaczej czterech ustawia się w „U” pod piątego, którego nie ma) — MODEL
    const brSter = g.find((x) => x.ster && x.br), lotnyD = m.lotnyBramkarz === sd && (!brSter || brSter.p[0] > dl / 2);
    const it: IntencjaZespolu3D = m.dyscyplina ? intencjaHali(m.dyscyplina, d, g.map((x) => ({ id: x.id, p: x.p, bramkarz: x.br })), faza, pil, B, mamy && lotnyD, sfg) : intencjaTaktyczna3D(s, { klubId: d.klubId, rywalId: rywal.d.klubId, naBoisku: ids, naBoiskuRywala: rywal.g.map((x) => x.id), formacja: d.formacja, nastawienie: d.nastawienie, ...(m.wynik ? { stan: { roznica: m.wynik[sd] - m.wynik[1 - sd], minuta: m.min } } : {}), pilka: { x: pil[0], y: pil[1] }, faza: sfg ? "sfg" : faza === "sfg" ? "obrona" : faza, sfg, boisko: B, wyzwalacz: wz }, plan, przydz!);
    const tr = parametryTrudnosci(m.graczSd != null && m.graczSd !== sd ? s.trudnosc : "sredni");
    const okno = Math.floor(m.t / tr.reakcja); // szum stały w oknie reakcji — decyzja nie „drga” co tick
    const szum = (id: string, co: string) => (h01(`${m.ziarno}|${id}|${okno}|${co}`) - 0.5) * 2 * tr.szum;
    // linia spalonego rywala (w naszej ramce): przedostatni zawodnik rywala od jego bramki
    const liniaSp = GE.spalony ? [...R.map((r) => r[0])].sort((a, b) => b - a)[1] ?? dl : dl; // futsal i plaża: bez spalonego
    const naszaLinia = it.blok.liniaObrony;
    // ruch linii obrony (zasada „piłka kryta — wychodzimy, piłka wolna — cofamy się”): rywal podaje do tyłu, a piłka jest kryta —
    // linia wychodzi o 3 m (pułapka ofsajdowa z planu: 6 m); rywal z piłką bez nacisku (nikt z nas w promieniu 4 m), w zasięgu
    // prostopadłego podania (< 35 m przed linią) — linia cofa się o 4 m. Wielkości — MODEL.
    const kryta = oni && g.some((o) => !o.br && odl(o.p, pil) < 4);
    const przesLinii = !oni || sfg || m.dyscyplina ? 0 : wz === "podanieDoTylu" && kryta ? (it.pulapkaOfsajdowa ? 6 : 3)
      : !kryta && m.pilka.wlasciciel && pil[0] < naszaLinia + 35 ? -4 : 0;
    const doRdzenia = (p: V2) => zDruzyny(p, d.kier, dl, sz);
    const cel = new Map(it.zawodnicy.map((x) => [x.id, x]));
    const wl = m.pilka.wlasciciel;
    const nosiciel = g.find((x) => x.id === wl);
    const dodaj = (x: Gracz, c: V2, v: number, zad: ZadanieAI, akcja?: IntencjaZawodnika["akcja"], patrz?: V2) =>
      wynik.push({ id: x.id, ruch: { cel: doRdzenia([zakres(c[0], 0, dl), zakres(c[1], 0, sz)]), v: zakres(v, 0, vMax(x.z, x.kond)), ...(patrz ? { patrz: doRdzenia(patrz) } : {}) }, zadanie: zad, ...(akcja ? { akcja } : {}), reakcja: tr.reakcja });
    // Tempo bez piłki — MODEL kalibrowany na odgrywaczu sesji 4 (laboratorium 3D) do danych trackingowych FIFA/UEFA z tabeli norm
    // laboratorium: dystans zawodnika z pola ~10,4 km, > 20 km/h ~900 m, ~48 sprintów > 25 km/h. Zasada: marsz i trucht przy korekcie
    // pozycji, bieg przy dłuższym dojściu (poniżej 20 km/h), szybki bieg dopiero przy dużej stracie, sprint tylko przy zadaniu pilnym
    // (pressing, podłączenie, faul, odbiór podania w locie). Przy celu < 1,5 m — mikroruch (cel drga ±2 m co 2,5 s), nie stanie w miejscu.
    // współczynnik pozycji (bez zadania pilnego): proporcje biegu > 14,4 km/h wg Bradley i in. 2009 (J Sports Sci 27) — boczni pomocnicy
    // ×1,23, środkowi ×1,11, boczni obrońcy ×1,02, napastnicy ×0,92, środkowi obrońcy ×0,72 średniej; mnożniki tempa — MODEL kalibracji
    const wspPoz = new Map((przydz ?? []).filter((r) => r.id).map((r) => [r.id!, WSP_POZYCJI[r.slot] ?? 1]));
    const tempo = (x: Gracz, c: V2, pilne = false) => {
      const dd = odl(x.p, c), vm = vMax(x.z, x.kond);
      if (pilne) return dd < 3 ? Math.min(vm, 3 + dd) : vm;
      // zmęczenie: tempo dojścia maleje z kondycją (Bradley i in. 2009: bieg > 14,4 km/h w ostatnich 15 min ok. 20–26% niższy niż
      // w pierwszych 15) — mnożnik ZM_A + ZM_B × kondycja / 100 (MODEL, kalibracja na odgrywaczu sesji 4)
      const w = (wspPoz.get(x.id) ?? 1) * (ZM_A + ZM_B * zakres(x.kond ?? 100, 0, 100) / 100);
      return w * (dd < 1.5 ? 1.5 : dd < 6 ? 1.8 + dd * T_SR[0] : dd < 15 ? 1.8 + 6 * T_SR[0] + (dd - 6) * T_SR[1] : Math.min(vm * 0.95 / w, 1.8 + 6 * T_SR[0] + 9 * T_SR[1] + (dd - 15) * NACH));
    };
    const mikro = (x: Gracz, c: V2): V2 => { const o = Math.floor(m.t / 2.5); return [c[0] + (h01(`${m.ziarno}|${x.id}|mx|${o}`) - 0.5) * 4, c[1] + (h01(`${m.ziarno}|${x.id}|mz|${o}`) - 0.5) * 4]; };
    const naciskNa = (p: V2) => Math.max(0, ...R.map((r) => 1 - zakres((odl(r, p) - 1) / 4, 0, 1))); // 0–1: rywal w promieniu ~5 m
    const wymog = m.wymog;
    // ——— 1) zawodnik z piłką ———
    const zPilka = mamy && nosiciel && !nosiciel.ster && !m.przepis ? nosiciel.id : null; // przy stałym fragmencie wykonawca ustawia się z planu SFG
    if (zPilka && nosiciel) {
      const akcja = decyzjaZPilka(s, m, nosiciel, g, rywalG, R, plan, it, { dl, sz, liniaSp, szum: (c) => szum(nosiciel.id, c), wymog, nastawienie: d.nastawienie });
      const c = akcja.typ === "prowadzenie" || akcja.typ === "drybling" || akcja.typ === "oslona" ? akcja.cel : nosiciel.p;
      dodaj(nosiciel, c, akcja.typ === "oslona" ? 1.5 : akcja.typ === "drybling" ? vMax(nosiciel.z, nosiciel.kond) * 0.8 : akcja.typ === "prowadzenie" ? vMax(nosiciel.z, nosiciel.kond) * 0.65 : 0,
        "przyPilce", { ...akcja, cel: doRdzenia(akcja.cel) }, akcja.cel);
    }
    // ——— 2) reszta drużyny ———
    // kariera zawodnika / mecz grany: koledzy reagują na zawodnika gracza — trzymają ≥ 6 m od niego (nie zabierają mu miejsca), a gdy
    // ma piłkę, woła o nią najlepiej ustawiony kolega bez innej akcji (wybiegający „woła” biegiem) — MODEL (po pętli zawodników).
    // G6-46: gra na czas — drużyna prowadząca od 80. minuty wolniej dochodzi na pozycje przy stałych fragmentach (w granicach
    // przepisów: przy przewlekaniu sędzia odlicza 5 s — IFAB 15.2 / 16.2, aiSedziow3d). MODEL tempa.
    const naCzas = !!m.wynik && m.min >= 80 && m.wynik[sd] > m.wynik[1 - sd];
    const ster = g.find((x) => x.ster);
    // obrona przy dośrodkowaniu (G6-37/38): rywal z piłką w bocznej strefie przy naszym polu karnym — stoperzy schodzą w strefę
    // bliższy słupek / środek / dalszy słupek (5,5–8,5 m od bramki), boczny obrońca z dalszej strony na dalszy słupek, defensywny
    // pomocnik w strefę wycofania (12,5 m); na dośrodkowującego naciska boczny zawodnik, nie stoper wyciągnięty z pola karnego.
    // Strefa najgroźniejszych główek i strzałów po dośrodkowaniu: między polem bramkowym a punktem karnym — miejsca = MODEL.
    const slotZ = new Map((przydz ?? []).filter((r) => r.id).map((r) => [r.id!, r.slot as string]));
    const strefaDosr = oni && !sfg && !m.dyscyplina && !!m.pilka.wlasciciel && pil[0] < 32 && Math.abs(pil[1] - sz / 2) > GE.poleSz / 2 - 4;
    const rolaDosr = new Map<string, V2>(); let presDosr: string | undefined;
    if (strefaDosr) {
      const bok = pil[1] < sz / 2 ? -1 : 1, wolni = g.filter((y) => !y.ster && !y.br && y.id !== wl);
      const SO = wolni.filter((y) => slotZ.get(y.id) === "SO").sort((a, b) => (a.id < b.id ? -1 : 1));
      const miejscaSO: V2[] = [[5.5, sz / 2 + bok * 2.5], [8.5, sz / 2], [7, sz / 2 - bok * 3]];
      SO.slice(0, 3).forEach((y, i) => rolaDosr.set(y.id, miejscaSO[i]));
      const bocz = wolni.filter((y) => ["LO", "PO", "LWA", "PWA"].includes(slotZ.get(y.id) ?? "") && Math.sign(y.p[1] - sz / 2) === -bok)[0];
      if (bocz) rolaDosr.set(bocz.id, [7, sz / 2 - bok * 6]);
      const dp = wolni.filter((y) => ["DP", "SP"].includes(slotZ.get(y.id) ?? "") && !rolaDosr.has(y.id)).sort((a, b) => odl(a.p, [12.5, sz / 2]) - odl(b.p, [12.5, sz / 2]) || (a.id < b.id ? -1 : 1))[0];
      if (dp) rolaDosr.set(dp.id, [12.5, sz / 2 + bok * 3]);
      presDosr = wolni.filter((y) => !rolaDosr.has(y.id)).sort((a, b) => odl(a.p, pil) - odl(b.p, pil) || (a.id < b.id ? -1 : 1))[0]?.id;
    }
    // trzeci zawodnik: podanie do przodu w locie (do kolegi przed podającym) — z drugiej linii najbliższy połowie drogi podający–odbiorca
    // (za odbiorcą w osi boiska, nie bramkarz) wybiega za odbiorcę pod zgranie i podanie prostopadłe — MODEL
    const lot3 = mamy ? m.pilka.wLocie : undefined;
    const trzeci = (() => { if (!lot3?.odbiorca || !lot3.od) return undefined; const od = g.find((y) => y.id === lot3.od), odb = g.find((y) => y.id === lot3.odbiorca);
      if (!od || !odb || odb.p[0] < od.p[0] + 8 || odb.p[0] > dl - 14) return undefined; const sr: V2 = [(od.p[0] + odb.p[0]) / 2, (od.p[1] + odb.p[1]) / 2];
      return g.filter((y) => y.id !== od.id && y.id !== odb.id && !y.br && !y.ster && y.p[0] < odb.p[0] - 2 && y.p[0] > od.p[0] - 10).sort((a, b) => odl(a.p, sr) - odl(b.p, sr) || (a.id < b.id ? -1 : 1))[0]?.id; })();
    const wsparcie = mamy && nosiciel ? g.filter((x) => x.id !== nosiciel.id && !x.br).sort((a, b) => odl(a.p, nosiciel.p) - odl(b.p, nosiciel.p) || (a.id < b.id ? -1 : 1)).slice(0, 2).map((x) => x.id) : [];
    // G6-52 — bramkarz sterowany przez gracza (kariera zawodnika): z piłką u niego dwaj najbliżsi bramki obrońcy rozchodzą się na boki
    // pola karnego pod krótkie podanie (cel 18 m od bramki, 20 m od osi — MODEL: wyprowadzenie z rozstawionymi stoperami), a koledzy
    // nie wchodzą w pole bramkowe (5,5 m × 18,32 m, Przepis 1 IFAB), żeby nie zasłaniać bramkarza
    const sterBR = !!ster?.br && !m.przepis && !m.dyscyplina ? ster : undefined; // tylko 11-osobowa (wymiary pola karnego i bramkowego z Przepisu 1)
    const krotkieBR = new Map<string, number>();
    const dlugoBR = !!sterBR && mamy && nosiciel?.id === sterBR.id && m.zamiarBramkarza === "dlugo";
    // G6-57: przy wybranym wykopie stoperzy zostają, napastnicy idą pod piłkę (62% długości, nie za linią spalonego, ±5 m od osi), najbliższy
    // środkowy pomocnik — pod drugą piłkę 8 m bliżej własnej bramki (MODEL)
    const podWykop = new Map<string, V2>();
    if (dlugoBR) { const nap = g.filter((y) => !y.ster && y.z?.poz === "NAP").sort((a, b) => b.p[0] - a.p[0] || (a.id < b.id ? -1 : 1)).slice(0, 2);
      nap.forEach((y, i) => podWykop.set(y.id, [Math.min(dl * 0.62, liniaSp - 0.6), sz / 2 + (nap.length === 1 ? 0 : i === 0 ? -5 : 5)]));
      const pom = g.filter((y) => !y.ster && y.z?.poz === "POM" && !podWykop.has(y.id)).sort((a, b) => Math.abs(a.p[1] - sz / 2) - Math.abs(b.p[1] - sz / 2) || (a.id < b.id ? -1 : 1))[0];
      if (pom) podWykop.set(pom.id, [Math.min(dl * 0.62, liniaSp - 0.6) - 8, sz / 2]); }
    if (sterBR && mamy && nosiciel?.id === sterBR.id && !dlugoBR) { const so = g.filter((y) => !y.ster && y.z?.poz === "OBR").sort((a, b) => a.p[0] - b.p[0] || (a.id < b.id ? -1 : 1)).slice(0, 2).sort((a, b) => a.p[1] - b.p[1] || (a.id < b.id ? -1 : 1));
      so.forEach((y, i) => krotkieBR.set(y.id, so.length === 1 ? (y.p[1] < sz / 2 ? -1 : 1) : i === 0 ? -1 : 1)); }
    for (const x of g) {
      if (x.ster || x.id === zPilka) continue;
      const ci = cel.get(x.id); if (!ci) continue;
      let c: V2 = [ci.cel.x, ci.cel.y]; let zad: ZadanieAI = ci.zadanie === "pressing" ? "pressing" : ci.zadanie === "kryje" ? "kryje" : ci.zadanie === "bramka" ? "bramka" : sfg ? "sfg" : "pozycja";
      let akcja: IntencjaZawodnika["akcja"] | undefined; let pilne = false; let vStala: number | undefined;
      // odbiorca podania w locie — biegnie w punkt przyjęcia
      if (m.pilka.wLocie?.odbiorca === x.id) {
        const tt = m.pilka.wLocie.czas ?? 0.8;
        const pp = doDruzyny([m.pilka.p[0] + m.pilka.v[0] * tt, m.pilka.p[1] + m.pilka.v[1] * tt], d.kier, dl, sz);
        dodaj(x, pp, odl(x.p, pp) / Math.max(0.3, tt) + 0.5, "odbiorca"); continue;
      }
      const lotnyTu = !!m.dyscyplina && lotnyD && mamy; // futsal/plaża: lotny bramkarz gra w polu
      // G4.24 C (zgłoszenie sesji 4) — rzut karny, IFAB Przepis 14.1: bramkarz broniącej drużyny na linii bramkowej między słupkami
      // (cel z API taktyki: x = 0, środek bramki), nie z wyjścia sam na sam; wykonawca = zawodnik z piłką od rdzenia (gdy jest
      // w naszej drużynie), a wykonawca z planu, który piłki nie ma — za łukiem jak pozostali (≥ 9,15 m od punktu karnego)
      if (sfg?.rodzaj === "karny" && !m.dyscyplina) { // hala: własne ustawienie (hala.ts, Przepis 14 futsalu i plaży)
        if (x.br && !sfg.atakujemy) { dodaj(x, [0.1, sz / 2], Math.min(tempo(x, [0.1, sz / 2]), TEMPO_SFG), "sfg"); continue; }
        const wl = m.pilka.wlasciciel, wlNasz = !!wl && g.some((y) => y.id === wl), pk: V2 = [dl - PRZEPIS_1.punktKarny, sz / 2];
        if (sfg.atakujemy && wlNasz) {
          if (x.id === wl) { dodaj(x, pk, Math.min(tempo(x, pk), TEMPO_SFG), "sfg"); continue; }
          if (ci.zadanie === "wykonawca") { const cz: V2 = [dl - PRZEPIS_1.poleKarne.glebokosc - 1, sz / 2 + 6]; dodaj(x, cz, Math.min(tempo(x, cz), TEMPO_SFG), "sfg"); continue; }
        }
      }
      if ((x.br && !lotnyTu) || ci.zadanie === "bramka") { bramkarzDecyzja(x, pil, mamy, oni, naszaLinia, g, R, { dl, sz }, dodaj, m, rywalG.map((r) => r.id), ci.instrukcje); continue; }
      if (sfg) { dodaj(x, c, Math.min(tempo(x, c), naCzas ? TEMPO_SFG_NA_CZAS : TEMPO_SFG), "sfg"); continue; } // przerwa przed SFG trwa ~30 s — dojście truchtem/biegiem
      if (mamy) {
        // wsparcie: dwóch najbliższych daje wolną linię podania (8–15 m od piłki, z dala od rywali)
        if (wsparcie.includes(x.id) && nosiciel) { c = wolneMiejsce(x, nosiciel.p, c, R, { dl, sz }, liniaSp); zad = "wsparcie"; }
        // wybieg za linię obrony: instrukcja „za plecy”, rola wysunięta lub napastnik przy wolnej przestrzeni — w linii spalonego, póki piłka u nosiciela
        const zaPlecy = ci.instrukcje.includes("zaPlecy") || (x.z?.poz === "NAP" && liniaSp < dl - 20);
        if (zaPlecy && nosiciel && pil[0] > dl * 0.3) { c = [Math.min(liniaSp - 0.6, c[0] + 6), c[1]]; zad = "wybieg"; akcja = { typ: "wybieg", cel: doRdzenia([liniaSp + 10, c[1]]) }; }
        // podaj i biegnij (1-2): podający do przodu (do kolegi nie dalej niż 5 m za sobą) wybiega w wolne miejsce za odbiorcą — 8 m przed nim,
        // 6 m w bok od jego linii, w linii spalonego — pod podanie zwrotne (MODEL); wymaga `wLocie.od` z rdzenia
        const lot = m.pilka.wLocie;
        if (lot?.od === x.id && lot.odbiorca && lot.odbiorca !== x.id) { const odb = g.find((y) => y.id === lot.odbiorca);
          if (odb && odb.p[0] > x.p[0] - 5 && odb.p[0] < dl - 12) { c = [Math.min(liniaSp - 0.6, odb.p[0] + 8), zakres(odb.p[1] + (x.p[1] <= odb.p[1] ? -6 : 6), 3, sz - 3)]; zad = "wybieg"; vStala = vMax(x.z, x.kond) * 0.8; akcja = { typ: "wybieg", cel: doRdzenia([Math.min(liniaSp - 0.6, odb.p[0] + 12), c[1]]) }; } } // szybki bieg, nie sprint maksymalny (MODEL)
        if (x.id === trzeci && lot3?.odbiorca) { const odb = g.find((y) => y.id === lot3.odbiorca)!;
          c = [Math.min(liniaSp - 0.6, odb.p[0] + 10), zakres(odb.p[1] + (x.p[1] <= odb.p[1] ? -9 : 9), 3, sz - 3)]; zad = "wybieg"; vStala = vMax(x.z, x.kond) * 0.8;
          akcja = { typ: "wybieg", cel: doRdzenia([Math.min(liniaSp - 0.6, odb.p[0] + 14), c[1]]) }; }
        // zakładka bocznego obrońcy (instrukcja „podłączaj”) przy piłce u skrzydłowego na tej samej stronie
        if (ci.instrukcje.includes("podlaczaj") && nosiciel && Math.abs(nosiciel.p[1] - x.p[1]) < 15 && nosiciel.p[0] > x.p[0]) { c = [nosiciel.p[0] + 7, x.p[1] < sz / 2 ? 4 : sz - 4]; zad = "naklad"; pilne = true; }
        if (ci.instrukcje.includes("trzymajSzerokosc")) { c = [c[0], x.p[1] < sz / 2 ? 3 : sz - 3]; zad = "szerokosc"; }
      } else {
        if (przesLinii && x.z?.poz === "OBR" && ci.zadanie === "pozycja") c = [Math.max(6, Math.min(c[0] + przesLinii, pil[0] - 2)), c[1]];
        const rD = rolaDosr.get(x.id);
        if (rD) { c = rD; zad = "pozycja"; }
        if (x.id === presDosr) c = pil;
        if ((ci.zadanie === "pressing" && !rD) || x.id === presDosr) {
          pilne = true; zad = "pressing";
          const nos = rywalG.find((r) => r.id === wl);
          if (nos && odl(x.p, nos.p) < 1.9 && wymog?.typ !== "faul") { const pt = szansaOdbioru(x.z, nos.z); if (pt + szum(x.id, "odb") > (ci.instrukcje.includes("bezPojedynkow") ? 0.54 : 0.42) || nos.p[0] < GE.poleGl && pt > 0.6) akcja = { typ: odl(x.p, nos.p) > 1.4 && A(x.z, "zwin") > 55 ? "wslizg" : "odbior", naKogo: nos.id, p: pt }; }
        } else if (ci.kryje) {
          const cel2 = rywalG.find((r) => r.id === ci.kryje);
          if (cel2) { c = [cel2.p[0] - 1.6, cel2.p[1] + (sz / 2 - cel2.p[1]) * 0.08]; zad = "kryje"; } // od strony własnej bramki
        }
        // blok strzału: obrońca na linii piłka–bramka, blisko strzelającego (gdy wymóg strzału rywala)
        if ((wymog?.typ === "strzal" || wymog?.typ === "gol") && wymog.za < 1.2 && x.z?.poz === "OBR" && odl(x.p, pil) < 6) akcja = { typ: "blokStrzalu", cel: doRdzenia([(pil[0]) / 2, (pil[1] + sz / 2) / 2]) };
      }
      // wymóg silnika: faul (dobiera najbliższy obrońca)
      if (wymog?.typ === "faul" && wymog.kto === x.id) { const nos = rywalG.find((r) => r.id === wl); akcja = { typ: "faulTaktyczny", ...(nos ? { naKogo: nos.id } : {}) }; pilne = true; if (nos) c = nos.p; }
      // przejścia: po odbiorze wybieg do przodu (cel > 10 m przed zawodnikiem), po stracie powrót za linię piłki — sprint (MODEL:
      // momenty przejścia to większość sprintów w meczu; kalibracja liczby sprintów na odgrywaczu sesji 4)
      if (!pilne && zad !== "bramka" && ((faza === "przejscieDoAtaku" && c[0] - x.p[0] > PROG_SPRINTU) || (faza === "przejscieDoObrony" && x.p[0] - c[0] > PROG_SPRINTU && x.p[0] > pil[0]))) pilne = true;
      if (ster && (zad === "pozycja" || zad === "wsparcie") && odl(c, ster.p) < 6) { const dd = Math.max(0.1, odl(c, ster.p)); c = [ster.p[0] + (c[0] - ster.p[0]) / dd * 6, zakres(ster.p[1] + (c[1] - ster.p[1]) / dd * 6, 1, sz - 1)]; }
      // G6-47 — rozpoczęcie gry (Przepis 8): do wznowienia wszyscy na własnej połowie, rywale drużyny rozpoczynającej poza kołem
      // środkowym (≥ 9,15 m od piłki); bez zrywu — ustawienie trzymane do sygnału sędziego
      if (m.przepis?.rodzaj === "wznowienie" && !m.dyscyplina) {
        c = [Math.min(c[0], dl / 2 - 0.5), c[1]];
        if (m.przepis.sd !== sd) { const sr: V2 = [dl / 2, sz / 2], dd = odl(c, sr), r = RZUT_WOLNY_ODLEGLOSC_M + 0.3; if (dd < r) c = dd < 0.1 ? [dl / 2 - r, sz / 2] : [Math.min(dl / 2 - 0.5, sr[0] + (c[0] - sr[0]) / dd * r), sr[1] + (c[1] - sr[1]) / dd * r]; }
        if (Math.hypot(c[0] - dl / 2, c[1] - sz / 2) < RZUT_WOLNY_ODLEGLOSC_M + 0.3 && m.przepis.sd !== sd) c = [dl / 2 - RZUT_WOLNY_ODLEGLOSC_M - 0.3, c[1]];
        pilne = false; vStala = Math.min(vStala ?? 9, tempo(x, c));
      }
      const wyk = podWykop.get(x.id); if (wyk && !pilne) { c = wyk; zad = "wsparcie"; }
      const bokBR = krotkieBR.get(x.id); if (bokBR !== undefined && !pilne) { c = [18, zakres(sz / 2 + bokBR * 20, 2, sz - 2)]; zad = "wsparcie"; }
      if (sterBR && !x.br && c[0] < 5.5 + 0.5 && Math.abs(c[1] - sz / 2) < 9.16 + 0.5) c = [6, c[1]];
      if (!pilne && zad !== "bramka" && zad !== "wybieg" && zad !== "kryje" && odl(x.p, c) < 1.5) c = mikro(x, c); // wybieg trzyma linię spalonego, krycie — rywala
      dodaj(x, c, vStala ?? tempo(x, c, pilne), zad, akcja, mamy ? undefined : pil);
    }
    if (mamy && nosiciel?.ster && h01(`${m.ziarno}|${nosiciel.id}|wola|${Math.floor(m.t / 1.5)}`) < 0.4) { // okna 1,5 s, ~40% czasu z piłką u gracza — nie bez przerwy (MODEL)
      const nn = naciskNa(nosiciel.p); let best: IntencjaZawodnika | undefined, bv = 0;
      for (const w of wynik) { const o = g.find((y) => y.id === w.id); if (!o || o.ster || o.br || w.akcja) continue;
        if (Math.min(...R.map((r) => odl(r, o.p))) < 4) continue; // woła tylko wolny (≥ 4 m od rywala) — MODEL
        const dd = odl(o.p, nosiciel.p); if (dd < 8 || dd > 35) continue;
        const v = szansaPodania(nosiciel.z, o.z, nosiciel.p, o.p, R, nn) * wartosc(o.p, dl, sz, GE); if (v > bv) { bv = v; best = w; } }
      if (best) best.akcja = { typ: "wolaPilke", naKogo: nosiciel.id };
    }
  }
  return wynik;
}

/** Wolne miejsce na linii podania: 8 próbek wokół celu z kształtu, 8–15 m od nosiciela, najdalej od rywali, w linii spalonego. */
function wolneMiejsce(x: Gracz, nos: V2, baza: V2, R: V2[], B: { dl: number; sz: number }, liniaSp: number): V2 {
  let best = baza, bv = -Infinity;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = 5;
    let c: V2 = [baza[0] + Math.cos(a) * r, baza[1] + Math.sin(a) * r];
    const dn = odl(c, nos); if (dn < 8 || dn > 16) c = [nos[0] + (c[0] - nos[0]) * 12 / Math.max(1, dn), nos[1] + (c[1] - nos[1]) * 12 / Math.max(1, dn)];
    c = [zakres(c[0], 2, Math.min(liniaSp - 0.5, B.dl - 2)), zakres(c[1], 2, B.sz - 2)];
    const wolny = Math.min(...R.map((r2) => odl(r2, c)));
    const tor = Math.min(...R.map((r2) => { const abx = c[0] - nos[0], aby = c[1] - nos[1], L2 = abx * abx + aby * aby || 1; const t = zakres(((r2[0] - nos[0]) * abx + (r2[1] - nos[1]) * aby) / L2, 0, 1); return Math.hypot(r2[0] - nos[0] - abx * t, r2[1] - nos[1] - aby * t); }));
    const v = Math.min(wolny, 8) + Math.min(tor, 5) * 1.2 - odl(c, x.p) * 0.08 + (c[0] - nos[0]) * 0.05;
    if (v > bv + 1e-9) { bv = v; best = c; }
  }
  return best;
}

interface Kontekst { dl: number; sz: number; liniaSp: number; szum: (co: string) => number; wymog?: MigawkaSwiata["wymog"]; nastawienie: string }
/** Decyzja zawodnika z piłką: ocena opcji (podania, prostopadłe, dośrodkowanie, strzał, drybling, prowadzenie, osłona, wybicie). */
export function decyzjaZPilka(s: StanGry, m: MigawkaSwiata, x: Gracz, g: Gracz[], rywalG: Gracz[], R: V2[], plan: PlanZespolu, it: IntencjaZespolu3D, k: Kontekst): AkcjaZPilka {
  void s;
  const { dl, sz } = k; const GE = geoMigawki(m);
  const nacisk = Math.max(0, ...R.map((r) => 1 - zakres((odl(r, x.p) - 1) / 4, 0, 1)));
  // wynik i czas (kontekst „żywego” meczu): goniący w końcówce ryzykuje, prowadzący gra bezpiecznie i „trzyma” piłkę — MODEL wag
  const sdX = m.druzyny[0].zawodnicy.some((z) => z.id === x.id) ? 0 : 1;
  const roz = m.wynik ? m.wynik[sdX] - m.wynik[1 - sdX] : 0, kon = m.min >= 75 ? 1 + (Math.min(m.min, 95) - 75) / 20 : 0;
  const ryzyko = (k.nastawienie === "autobus" ? 1.6 : k.nastawienie === "obronne" ? 1.3 : k.nastawienie === "ofensywne" ? 0.8 : 1) * (roz < 0 ? 1 - 0.15 * kon : roz > 0 ? 1 + 0.2 * kon : 1);
  // co daje rywalowi strata w tym miejscu: wartość jego posiadania × premia kontrataku (rywal przy odbiorze ma nas rozciągniętych — MODEL ×2)
  const strata = (p: V2) => wartosc([dl - p[0], sz - p[1]], dl, sz, GE) * 2 * ryzyko;
  const opcje: AkcjaZPilka[] = [];
  const w0 = wartosc(x.p, dl, sz, GE);
  // wymóg silnika: strzał / gol / podanie do wskazanego / strata — tylko sposób wykonania
  // bramkarz przy podaniu „ktokolwiek” (podanie przejściowe rdzenia, kto = „?”): sam wybiera sposób wprowadzenia — rdzeń i tak doprowadza
  // piłkę do odbiorcy z sekwencji silnika (jeden organizm); wskazany wykonawca (kto) — zawsze wymóg
  const jestBR = x.br;
  // bramkarz w polu karnym (poza rzutem od bramki — ten zawsze kopnięciem z ziemi, Przepis 16): wprowadzenie ręką na bliżej, wykop dalej
  // (progi 15 / 30 m — MODEL; brak publicznych danych o udziale wyrzutów)
  const techBR = (a: AkcjaZPilka): AkcjaZPilka => {
    // hala (G6-62): wprowadzenie piłki (rzut od bramki) ręką — futsal i plaża, Przepis 16; plaża: bez wykopu z rąk w grze (Przepis 12
    // Piłki Plażowej FIFA 2024/25: bramkarz „releases the ball from the hands and kicks it into the air before it touches the ground”
    // → rzut wolny ze środka) — daleko tylko wyrzut ręką
    const rzutHali = !!m.dyscyplina && m.przepis?.rodzaj === "rzutOdBramki" && m.przepis.sd === sdX;
    if (!jestBR || (a.typ !== "podanie" && a.typ !== "prostopadle") || x.p[0] >= GE.poleGl || (m.przepis && !rzutHali)) return a;
    const d = odl(a.cel, x.p), bezWykopu = !!m.dyscyplina && (m.dyscyplina === "plaza" || rzutHali);
    return { ...a, technika: d < 15 ? "wyrzutDolny" : d < 30 || bezWykopu ? "wyrzut" : "wykop", ...(d < 15 ? { tor: "ziemia" as const } : {}) };
  };
  const wm = k.wymog && (k.wymog.kto === x.id || (!k.wymog.kto && !(jestBR && k.wymog.typ === "podanie"))) ? k.wymog : undefined;
  if (wm?.typ === "strzal" || wm?.typ === "gol") {
    const xg = xgStrzalu(x.z, x.p, dl, sz, R, false, GE);
    if (wm.za <= 0.4) return { typ: "strzal", cel: [dl, sz / 2 + (h01(`${m.ziarno}|${x.id}|cel`) - 0.5) * GE.bramka * 0.8], sila: 0.85, tor: "ziemia", p: xg, uzytecznosc: xg, ...technikaStrzalu(m, x, dl, sz) };
    // do strzału zostało trochę czasu: prowadź do lepszego miejsca (wyższe xG), z dala od rywali
    let best: V2 = x.p, bv = xg;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI; const c: V2 = [Math.min(dl - 7, x.p[0] + Math.cos(a) * 5), zakres(x.p[1] + Math.sin(a) * 5, 2, sz - 2)]; const v = xgStrzalu(x.z, c, dl, sz, R, false, GE) - Math.max(0, ...R.map((r) => 1 - zakres(odl(r, c) / 4, 0, 1))) * 0.05; if (v > bv) { bv = v; best = c; } }
    return { typ: "prowadzenie", cel: best, sila: 0.3, tor: "ziemia", p: bv, uzytecznosc: bv };
  }
  if (wm?.typ === "prowadzenie" && wm.cel) { // kolejka rdzenia: prowadzenie do wskazanego miejsca
    const c = doDruzyny(wm.cel, m.druzyny.find((d) => d.zawodnicy.some((z) => z.id === x.id))?.kier ?? 1, dl, sz);
    return { typ: "prowadzenie", cel: c, sila: 0.3, tor: "ziemia", p: 0.92, uzytecznosc: wartosc(c, dl, sz, GE) };
  }
  if (wm?.typ === "podanie" && wm.doKogo) {
    const o = g.find((y) => y.id === wm.doKogo);
    if (o) { const p = szansaPodania(x.z, o.z, x.p, o.p, R, nacisk); return techBR({ typ: "podanie", cel: o.p, doKogo: o.id, sila: zakres(odl(x.p, o.p) / 45, 0.2, 1), tor: odl(x.p, o.p) > 30 ? "gora" : "ziemia", p, uzytecznosc: p }); }
  }
  // podania i prostopadłe
  for (const o of g) {
    if (o.id === x.id || o.ster && false) continue;
    const d = odl(x.p, o.p); if (d < 4 || d > 60) continue;
    const gora = d > 32 || (m.dyscyplina === "plaza" && d > 8); // plaża: piasek hamuje piłkę po ziemi — dłuższe podania górą (MODEL)
    const p = szansaPodania(x.z, o.z, x.p, o.p, R, nacisk, gora);
    // styl rozegrania drużyny (instrukcja zespołowa z mecz3d — ta sama co w szybkim silniku): długie / bezpośrednie lubią dalekie
    // podanie do przodu, krótkie — bezpieczne krótkie (MODEL małych premii)
    const styl = it.rozegranie === "dlugie" || it.rozegranie === "bezposrednie" ? (d > 28 && o.p[0] > x.p[0] ? 0.006 : 0) : it.rozegranie === "krotkie" ? (d > 28 ? -0.006 : d < 15 ? 0.002 : 0) : 0;
    // bramkarz: długie wprowadzenie do przodu (≥ 32 m) — premia wg stylu rozegrania (Opta: 47% podań bramkarzy PL 2024/25 ≥ 32 m) — MODEL
    const brDl = jestBR && gora && o.p[0] > x.p[0] + 25 ? PREMIA_DLUGIE_BR * (it.rozegranie === "krotkie" ? -0.5 : it.rozegranie === "dlugie" || it.rozegranie === "bezposrednie" ? 0.6 : 0) + BAZA_DLUGIE_BR : 0;
    const u = p * wartosc(o.p, dl, sz, GE) - (1 - p) * (strata(o.p) + w0) + styl + brDl + k.szum(`p${o.id}`);
    opcje.push({ typ: "podanie", cel: o.p, doKogo: o.id, sila: zakres(d / 45, 0.2, 1), tor: gora ? (d > 32 ? "gora" : "lob") : "ziemia", p, uzytecznosc: u });
    // prostopadłe: kolega blisko linii spalonego i szybszy — piłka za linię obrony
    if (o.p[0] > k.liniaSp - 6 && o.p[0] <= k.liniaSp && !o.br) {
      const c: V2 = [Math.min(dl - 6, k.liniaSp + 9), o.p[1]];
      const pp = szansaPodania(x.z, o.z, x.p, c, R, nacisk) * zakres(0.55 + (A(x.z, "wizja") + A(o.z, "przysp")) / 400, 0.4, 0.95);
      const up = pp * wartosc(c, dl, sz, GE) - (1 - pp) * (strata(c) + w0) + k.szum(`t${o.id}`);
      opcje.push({ typ: "prostopadle", cel: c, doKogo: o.id, sila: zakres(odl(x.p, c) / 40, 0.3, 1), tor: "ziemia", p: pp, uzytecznosc: up });
    }
  }
  // wycofanie spod linii końcowej (cutback): z głębi przy polu karnym po ziemi do kolegi 8–16 m od bramki — strzał nogą zamiast główki
  // (Stats Perform „The art of crossing”: dośrodkowania z głębi za polem karnym 0,5% skuteczności wobec 1,7% z dalszej strefy); wybór
  // z użyteczności (xG strzału nogą × szansa podania) — MODEL
  if (x.p[0] > dl - 7 && Math.abs(x.p[1] - sz / 2) < GE.poleSz / 2 + 6) for (const o of g) {
    if (o.id === x.id || o.br || o.p[0] < dl - 16 || o.p[0] > dl - 7 || Math.abs(o.p[1] - sz / 2) > 12) continue;
    const pc = szansaPodania(x.z, o.z, x.p, o.p, R, nacisk);
    const uc = pc * xgStrzalu(o.z, o.p, dl, sz, R, false, GE) - (1 - pc) * strata(o.p) * 0.3 + k.szum(`c${o.id}`);
    opcje.push({ typ: "podanie", cel: o.p, doKogo: o.id, sila: zakres(odl(x.p, o.p) / 45, 0.2, 1), tor: "ziemia", p: pc, uzytecznosc: uc });
  }
  // dośrodkowanie z bocznej strefy przy polu karnym — na najlepszego w powietrzu z planu SFG / w polu karnym
  const wPolu = (p: V2) => p[0] > dl - GE.poleGl && Math.abs(p[1] - sz / 2) < GE.poleSz / 2;
  if (x.p[0] > dl - 32 && Math.abs(x.p[1] - sz / 2) > GE.poleSz / 2 - 3) {
    const cele = g.filter((o) => o.id !== x.id && wPolu(o.p));
    for (const o of cele) {
      const glowy = (A(o.z, "glow") + A(o.z, "skocz")) / 2, obr = Math.max(0, ...rywalG.filter((r) => odl(r.p, o.p) < 3).map((r) => (A(r.z, "glow") + A(r.z, "skocz")) / 2));
      const pWyg = zakres(0.5 + (glowy - obr) / 60, 0.15, 0.85) * zakres(0.55 + A(x.z, "dosr") / 220, 0.5, 1);
      const u = pWyg * xgStrzalu(o.z, o.p, dl, sz, R, true, GE) - (1 - pWyg) * strata([dl - 12, sz / 2]) * 0.3 + k.szum(`d${o.id}`) + (plan.sfg.rozne.naGlowki.includes(o.id) ? 0.002 : 0) + (it.kanal === "skrzydla" ? 0.004 : it.kanal === "srodek" ? -0.003 : 0);
      opcje.push({ typ: "dosrodkowanie", cel: o.p, doKogo: o.id, sila: 0.7, tor: "gora", p: pWyg, uzytecznosc: u });
    }
  }
  // strzał — tylko z wymogu (wyżej) albo w trybie swobodnym (laboratorium)
  // koszt strzału: kończy akcję (po pudle piłka zwykle przepada) — MODEL dobrany tak, by ~2/3 strzałów padało z pola karnego
  if (m.swobodnie) {
    const xg = xgStrzalu(x.z, x.p, dl, sz, R, false, GE);
    const koszt = wPolu(x.p) ? KOSZT_STRZALU * 0.25 : KOSZT_STRZALU * (1.6 - A(x.z, "dyst") / 100); // spoza pola karnego — wg strzału z dystansu
    opcje.push({ typ: "strzal", cel: [dl, sz / 2], sila: 0.85, tor: "ziemia", p: xg, uzytecznosc: xg - (1 - xg) * koszt + k.szum("s") });
  }
  const przed = rywalG.filter((r) => r.p[0] > x.p[0] - 1 && odl(r.p, x.p) < 5).sort((a, b) => odl(a.p, x.p) - odl(b.p, x.p))[0];
  const naprzod: V2 = [Math.min(dl - 2, x.p[0] + 7), x.p[1] + (sz / 2 - x.p[1]) * 0.15];
  if (jestBR) { /* bramkarz nie prowadzi i nie drybluje — wprowadza piłkę podaniem albo wybiciem */ }
  else if (przed) {
    const pd = szansaDryblingu(x.z, przed.z);
    const bezPoj = (plan.instr[x.id] ?? []).includes("bezPojedynkow") ? KARA_DRYBLINGU_BEZ_POJEDYNKOW : 0; // P31: „nie wdawaj się w pojedynki”
    opcje.push({ typ: "drybling", cel: naprzod, sila: 0.4, tor: "ziemia", p: pd, uzytecznosc: pd * wartosc(naprzod, dl, sz, GE) - (1 - pd) * (strata(x.p) + w0) - bezPoj + k.szum("dr") });
  } else opcje.push({ typ: "prowadzenie", cel: naprzod, sila: 0.3, tor: "ziemia", p: 0.92, uzytecznosc: 0.92 * wartosc(naprzod, dl, sz, GE) - 0.08 * strata(x.p) + k.szum("pr") });
  // osłona: pod naciskiem od strony własnej bramki, bez dobrego podania
  // prowadzący w końcówce przy chorągiewce rywala: osłona piłki przy narożniku (gra na czas w granicach przepisów)
  if (roz > 0 && kon > 0 && x.p[0] > dl - 12 && Math.abs(x.p[1] - sz / 2) > sz / 2 - 10) opcje.push({ typ: "oslona", cel: [dl - 1.5, x.p[1] < sz / 2 ? 1.5 : sz - 1.5], sila: 0, tor: "ziemia", p: 0.6, uzytecznosc: w0 + 0.004 * kon + k.szum("oc") });
  if (nacisk > 0.6) opcje.push({ typ: "oslona", cel: [x.p[0] - 1, x.p[1]], sila: 0, tor: "ziemia", p: zakres(0.5 + (A(x.z, "sila") + A(x.z, "rown") - 100) / 120, 0.2, 0.85), uzytecznosc: w0 * 0.85 - 0.25 * strata(x.p) + k.szum("o") });
  // wybicie: we własnej tercji pod naciskiem — daleko i do boku
  if (x.p[0] < dl * 0.3 && nacisk > 0.5) opcje.push({ typ: "wybicie", cel: [x.p[0] + 45, x.p[1] < sz / 2 ? 6 : sz - 6], sila: 1, tor: "gora", p: 0.5, uzytecznosc: 0.5 * wartosc([x.p[0] + 45, 10], dl, sz, GE) - 0.5 * strata([x.p[0] + 45, 10]) * 0.6 + k.szum("w") });
  // strata z wymogu: najbardziej ryzykowna z opcji „do przodu”
  if (wm?.typ === "strata") { const fw = opcje.filter((o) => o.typ === "podanie" || o.typ === "prostopadle" || o.typ === "drybling").sort((a, b) => a.p - b.p)[0]; if (fw) return fw; }
  opcje.sort((a, b) => b.uzytecznosc - a.uzytecznosc || (a.doKogo ?? "").localeCompare(b.doKogo ?? ""));
  return techBR(opcje[0] ?? { typ: "prowadzenie", cel: naprzod, sila: 0.3, tor: "ziemia", p: 0.9, uzytecznosc: 0 });
}

/** Technika strzału z piłki w powietrzu: przewrotka (plaża — zagranie typowe: FIFA TSG, Beach Soccer World Cup 2024: 245 prób przewrotką,
 *  31 celnych, 15 goli w 16 meczach; 11-os. i futsal — rzadko), wolej. Przewrotka przy piłce 0,9–2,2 m i zawodniku tyłem do bramki
 *  (kąt ruchu > 100° od kierunku bramki albo bez ruchu przy piłce lecącej od strony bramki); progi — MODEL. */
export function technikaStrzalu(m: MigawkaSwiata, x: Gracz, dl: number, sz: number): { technika?: "przewrotka" | "wolej" } {
  const h = m.pilka.p[2]; if (h < 0.5) return {};
  const doBr: V2 = [dl - x.p[0], sz / 2 - x.p[1]], n = Math.hypot(...doBr) || 1, vx = Math.hypot(...x.v);
  const tylem = vx > 0.5 ? (x.v[0] * doBr[0] + x.v[1] * doBr[1]) / (vx * n) < Math.cos((100 * Math.PI) / 180) : m.dyscyplina === "plaza";
  if (h >= 0.9 && h <= 2.2 && tylem && (m.dyscyplina === "plaza" || h01(`${m.ziarno}|${x.id}|przewr`) < 0.15)) return { technika: "przewrotka" };
  return h <= 1.4 ? { technika: "wolej" } : {};
}

/** Wyzwalacz pressingu z migawki (ramka naszej drużyny: atakujemy w stronę x = dl, bramka rywala na x = dl). Kolejność: bramkarz
 *  rywala z piłką, podanie rywala do tyłu (piłka leci w stronę jego bramki), słabe przyjęcie (piłka odskoczyła od nogi albo jest
 *  w górze), podanie do boku (piłka kończy lot przy linii bocznej). Progi 4 m/s, 2,5 m/s, 0,6 m, 8 m — MODEL. */
export function wyzwalaczPressingu(m: MigawkaSwiata, kier: 1 | -1, rywalG: Gracz[], pil: V2, B: { dl: number; sz: number }): Wyzwalacz | undefined {
  const vx = kier * m.pilka.v[0], vy = kier * m.pilka.v[1], wl = m.pilka.wlasciciel;
  if (wl) {
    const nos = rywalG.find((r) => r.id === wl); if (!nos) return undefined;
    if (nos.br || nos.z?.poz === "BR") return "bramkarzZPilka"; // wywołania z zewnątrz (bez pola br) — pozycja zawodnika
    const wzgl = Math.hypot(vx - nos.v[0], vy - nos.v[1]);
    return wzgl > 2.5 || m.pilka.p[2] > 0.6 ? "slabePrzyjecie" : undefined;
  }
  const lot = m.pilka.wLocie; if (!lot) return undefined;
  if (vx > 4 && Math.abs(vx) > Math.abs(vy)) return "podanieDoTylu";
  const t = lot.czas ?? 0.8, ky = pil[1] + vy * t;
  return Math.abs(vy) > 4 && (ky < 8 || ky > B.sz - 8) ? "podanieDoBoku" : undefined;
}

/** 2.2.0: charakter bramkarza (realizm3d/stylGry: liniowy 5 m, zrównoważony 9 m, wychodzący 14–22 m) → mnożnik odległości od linii (MODEL). */
function charakterWyjscia(m: MigawkaSwiata, id: string): number {
  for (const d of m.druzyny) for (const z of d.zawodnicy) if (z.id === id) return z.wyjscieBr == null ? 1 : zakres(1 + (z.wyjscieBr - 9) * 0.04, 0.8, 1.35);
  return 1;
}
/** Bramkarz: na dwusiecznej piłka–środek bramki, odległość od linii wg odległości piłki; wyjście za linię obrony (sweeper),
 *  przy dośrodkowaniu w pole bramkowe — chwyt albo piąstkowanie (komunikacja / piąstkowanie). */
function bramkarzDecyzja(x: Gracz, pil: V2, mamy: boolean, oni: boolean, linia: number, g: Gracz[], R: V2[], B: { dl: number; sz: number },
  dodaj: (x: Gracz, c: V2, v: number, zad: ZadanieAI, akcja?: IntencjaZawodnika["akcja"], patrz?: V2) => void, m: MigawkaSwiata, rywalIds: string[] = [], ins: string[] = []): void {
  const { sz } = B; const srodek: V2 = [0, sz / 2]; const GE = geoMigawki(m);
  const dPil = odl(pil, srodek);
  // P31 — wyjście bramkarza (instrukcja): wysoko dalej od linii i dalszy zasięg wyjść do piłki za obroną, na linii — bliżej
  // bramki i wyjście tylko w polu karnym (MODEL odległości)
  const wys = ins.includes("brWysoko"), naL = ins.includes("brNaLinii");
  const odLinii = (mamy ? zakres(linia - 25, 4, 16) : zakres(1 + dPil * 0.1, 1, 6)) * (wys ? 1.4 : naL ? 0.6 : charakterWyjscia(m, x.id)); // instrukcja trenera ważniejsza niż charakter
  const kier: V2 = [(pil[0] - srodek[0]) / Math.max(1, dPil), (pil[1] - srodek[1]) / Math.max(1, dPil)];
  let c: V2 = [srodek[0] + kier[0] * odLinii, srodek[1] + kier[1] * odLinii];
  let akcja: IntencjaZawodnika["akcja"] | undefined; let v = 3;
  // sweeper: piłka za naszą linią obrony, luźna albo u rywala, bramkarz bliżej niż każdy obrońca
  const zaLinia = pil[0] < linia - 2 && pil[0] < (wys ? 42 : naL ? GE.poleGl : 35);
  const najblizszyObr = Math.min(...g.filter((o) => o.id !== x.id).map((o) => odl(o.p, pil)));
  const najblizszyRyw = Math.min(...R.map((r) => odl(r, pil)));
  if (oni !== mamy && zaLinia && odl(x.p, pil) < najblizszyObr && odl(x.p, pil) * 0.9 < najblizszyRyw + 2) { c = pil; v = 8; akcja = { typ: "wyjscieBramkarza", p: zakres(0.4 + (A(x.z, "przed") + A(x.z, "jeden")) / 300, 0.3, 0.85) }; }
  // sam na sam: rywal z piłką bez obrońcy między nim a bramką, < 20 m od bramki — bramkarz skraca kąt (na dwusiecznej, 35% odległości,
  // 2–7 m od linii), przed strzałem stoi w gotowości (wymóg strzału za < 0,5 s: zwalnia do 0,5 m/s), a gdy napastnik wypuści piłkę
  // (> 1,5 m od nogi) i bramkarz jest bliżej niej — wychodzi do piłki. Wielkości — MODEL.
  const nosR = m.pilka.wlasciciel ? R.find((_, i) => rywalIds[i] === m.pilka.wlasciciel) : undefined;
  const zawRyw = nosR ?? (!m.pilka.wlasciciel && oni ? R.slice().sort((a, b) => odl(a, pil) - odl(b, pil))[0] : undefined);
  if (oni && !mamy && zawRyw && !akcja && dPil < 20) {
    const kryty = g.some((o) => o.id !== x.id && o.p[0] < zawRyw[0] && Math.abs(o.p[1] - (srodek[1] + (zawRyw[1] - srodek[1]) * (o.p[0] / Math.max(1, zawRyw[0])))) < 2.5);
    if (!kryty) {
      c = [srodek[0] + kier[0] * zakres(dPil * 0.35, 2, 7), srodek[1] + kier[1] * zakres(dPil * 0.35, 2, 7)]; v = 6;
      if (m.wymog && (m.wymog.typ === "strzal" || m.wymog.typ === "gol") && m.wymog.za < 0.5) v = 0.5;
      const luzna = odl(zawRyw, pil) > 1.5;
      if (luzna && odl(x.p, pil) < odl(zawRyw, pil) && dPil < 14) { c = pil; v = 8; akcja = { typ: "wyjscieBramkarza", p: zakres(0.45 + (A(x.z, "przed") + A(x.z, "jeden")) / 300, 0.3, 0.9) }; }
    }
  }
  // dośrodkowanie w pole bramkowe (piłka wysoko, leci w pole bramkowe)
  if (m.pilka.p[2] > 1.6 && pil[0] < GE.bramkoweGl + 2 && Math.abs(pil[1] - sz / 2) < GE.bramkoweSz / 2 + 1) {
    const chwyt = A(x.z, "chwyt") + A(x.z, "kom") > A(x.z, "piast") * 2 - 10;
    akcja = { typ: chwyt ? "chwyt" : "piastkowanie", p: zakres(0.5 + (A(x.z, "przed") - 50) / 100, 0.3, 0.9) }; c = pil; v = 7;
  }
  // futsal / plaża: bramkarz daleko od bramki (po grze lotnego bramkarza albo wyjściu) — sprint z powrotem (bramka pusta)
  if (m.dyscyplina && !akcja && odl(x.p, c) > 8) v = vMax(x.z, x.kond);
  dodaj(x, c, v, "bramka", akcja, pil); // cel akcji bramkarza = piłka (rdzeń zna jej położenie)
}
