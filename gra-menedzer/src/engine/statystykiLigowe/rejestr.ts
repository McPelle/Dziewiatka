// Rejestracja meczu w agregatach (wołane z engine/mecz.ts: koniec zagrajMecz i meczZeScenariusza — każdy mecz gry,
// także tła modelem na żywo). Liczy MINUTY z przebiegu: wyjściowa XI od 0', zmiana = zejście/wejście w minucie zmiany
// (zmiana w przerwie = 45'), czerwona kartka = zejście, uraz bez zmiany = zejście w minucie urazu (gdy zawodnik nie dograł).
// Koszt: kilka pętli po ~30 zawodnikach; nic dla meczów spoza ligi gracza.
import type { StanGry, Zawodnik, Zdarzenie } from "../types";
import type { MeczLive } from "../meczNaZywo";
import { PZ, type StanStatyPelne } from "../statystykiMeczu/typy";
import { zapiszMeczNaZywo, zapiszMeczSzybki } from "../statystykiMeczu/zapis";
import { liczySieJakoMlodziezowiec } from "../swiat";
import {
  DL_LK, DL_LZ, LK, LZ, type DruzynaMeczu, type KodRozgrywek, type Licznik, type MeczDoStatystyk, type StanStatystykLigowych, type StatySezonuZaw,
} from "./typy";

const MAKS_HIST = 30;

/** Stan statystyk ligi gracza (tworzony leniwie; nowy sezon — agregaty klubów przechodzą do `poprz`). */
export function stanStatystyk(s: StanGry): StanStatystykLigowych {
  const poz = s.kluby[s.mojKlub]?.poziom ?? 1;
  let st = s.statyLigowe;
  if (!st) st = s.statyLigowe = { v: 1, sezon: s.sezon, poziom: poz, kluby: {}, hat: [] };
  if (st.sezon !== s.sezon) {
    if (Object.keys(st.kluby).length) st.poprz = { sezon: st.sezon, poziom: st.poziom, kluby: st.kluby };
    st.sezon = s.sezon; st.poziom = poz; st.kluby = {}; st.hat = []; st.szybki = undefined; st.widzRekord = undefined;
  }
  if (st.poziom !== poz && !Object.keys(st.kluby).length) st.poziom = poz;
  return st;
}
export const stanStatystykOdczyt = (s: StanGry): StanStatystykLigowych | undefined => (s.statyLigowe?.sezon === s.sezon ? s.statyLigowe : undefined);

/** Zespoły śledzone: kluby ligi gracza + zespoły rezerw klubu gracza. Pamięć podręczna na kolejkę. */
const PAMIEC = new WeakMap<StanGry, { klucz: string; zbior: Set<string> }>();
export function sledzone(s: StanGry): Set<string> {
  const k = s.kluby[s.mojKlub]; const liga = k ? s.ligi[k.poziom - 1] : undefined;
  const klucz = `${s.sezon}|${s.mojKlub}|${k?.poziom}|${liga?.kluby.length}|${k?.rezerwaId ?? ""}`;
  const p = PAMIEC.get(s); if (p && p.klucz === klucz) return p.zbior;
  const zbior = new Set<string>(liga?.kluby ?? []);
  if (k) { zbior.add(k.id); let r = k.rezerwaId; let i = 0; while (r && s.kluby[r] && i++ < 3) { zbior.add(r); r = s.kluby[r].rezerwaId; } }
  PAMIEC.set(s, { klucz, zbior });
  return zbior;
}

const nowyLicznik = (): Licznik => new Array(DL_LZ).fill(0);
/** Segment sezonu zawodnika (zamyka poprzedni do historii przy nowym sezonie albo zmianie klubu). */
export function segment(s: StanGry, z: Zawodnik): StatySezonuZaw {
  const klub = z.klubId ?? "";
  const a = z.stL;
  if (a && a.s === s.sezon && a.k === klub) return a;
  if (a && Object.keys(a.r).length) { (z.stLH ??= []).push({ s: a.s, k: a.k, r: a.r, ...(a.bd ? { bd: a.bd } : {}) }); if (z.stLH.length > MAKS_HIST) z.stLH.splice(0, z.stLH.length - MAKS_HIST); }
  const nowy: StatySezonuZaw = { s: s.sezon, k: klub, r: {}, ...(a?.f?.length ? { f: a.f } : {}) };
  z.stL = nowy;
  return nowy;
}
const licznik = (a: StatySezonuZaw, kod: KodRozgrywek): Licznik => {
  let l = a.r[kod]; if (!l) l = a.r[kod] = nowyLicznik(); else while (l.length < DL_LZ) l.push(0);
  return l;
};
function klubAgg(st: StanStatystykLigowych, id: string): number[] {
  let l = st.kluby[id]; if (!l) l = st.kluby[id] = new Array(DL_LK).fill(0); else while (l.length < DL_LK) l.push(0);
  return l;
}

/** Rozgrywki meczu z punktu widzenia zespołów (klub UEFA-gość, Puchar Polski, puchar ZPN, liga). */
export function kodMeczu(s: StanGry, dom: string, gosc: string, puchar?: "woj" | "polski"): Exclude<KodRozgrywek, "REZ"> {
  const uefa = (id: string) => { const k = s.kluby[id] as unknown as { goscUefa?: number; uefaKlucz?: string } | undefined; return !!k && (k.goscUefa != null || !!k.uefaKlucz); };
  if (uefa(dom) || uefa(gosc)) return "UE";
  if (puchar === "polski") {
    // UEFA z klubem zagranicznym istniejącym w grze: rywal spoza polskiej piramidy
    const wPiramidzie = (id: string) => s.ligi.some((l) => l.kluby.includes(id)) || !!s.kluby[id]?.rezerwaDla;
    if (!wPiramidzie(dom) || !wPiramidzie(gosc)) return "UE";
    return "PP";
  }
  if (puchar === "woj") return "PW";
  return "L";
}

/** Minuty zawodników jednej drużyny z przebiegu meczu (czysta funkcja — test w scripts/statystyki-r9). */
export function minutyDruzyny(d: DruzynaMeczu, zmiany: { min: number; wchodzi: string; schodzi: string }[], zdarzenia: Zdarzenie[], dlugosc: number): Map<string, { min: number; wszedl: boolean; zszedl: boolean }> {
  const norm = (m: number) => Math.max(0, Math.min(dlugosc, m === 46 ? 45 : m)); // zmiana „46.” = w przerwie (45 + 45)
  const naBoisku = new Map<string, number>(); const tot = new Map<string, number>();
  const wszedl = new Set<string>(), zszedl = new Set<string>();
  for (const id of d.start) naBoisku.set(id, 0);
  type Ev = { t: number; rodz: 0 | 1; a: string; b?: string };
  const ev: Ev[] = [];
  for (const x of zmiany) if (x.wchodzi && x.schodzi && x.wchodzi !== x.schodzi) ev.push({ t: norm(x.min), rodz: 0, a: x.wchodzi, b: x.schodzi });
  for (const e of zdarzenia) if (e.klubId === d.klubId && e.typ === "czerwona" && e.zawodnikId) ev.push({ t: norm(e.min), rodz: 1, a: e.zawodnikId });
  ev.sort((x, y) => x.t - y.t || x.rodz - y.rodz);
  const zejdz = (id: string, t: number) => { const od = naBoisku.get(id); if (od == null) return false; tot.set(id, (tot.get(id) ?? 0) + Math.max(0, t - od)); naBoisku.delete(id); return true; };
  for (const e of ev) {
    if (e.rodz === 0) { if (zejdz(e.b!, e.t)) zszedl.add(e.b!); if (!naBoisku.has(e.a)) { naBoisku.set(e.a, e.t); wszedl.add(e.a); } }
    else zejdz(e.a, e.t);
  }
  const koniec = d.koniec ? new Set(d.koniec) : null;
  for (const [id, od] of [...naBoisku]) {
    let t = dlugosc;
    if (koniec && !koniec.has(id)) { // nie dograł, a nie było zmiany ani czerwonej — zszedł po urazie (gra w osłabieniu)
      const u = zdarzenia.find((e) => e.klubId === d.klubId && e.typ === "kontuzja" && e.zawodnikId === id);
      if (u) t = norm(u.min);
    }
    zejdz(id, Math.max(od, t));
  }
  const out = new Map<string, { min: number; wszedl: boolean; zszedl: boolean }>();
  for (const id of d.zagrali) out.set(id, { min: Math.max(1, Math.round(tot.get(id) ?? 1)), wszedl: wszedl.has(id), zszedl: zszedl.has(id) });
  return out;
}

/** Słuchacze: dostają wejście, kod rozgrywek, policzone minuty (puste dla meczów spoza ligi gracza) i stan gry.
 *  Tester scripts/statystyki-r9; w grze: punkty Młodzieżowca 2.0 (engine/mlodziezowiec20). */
export const sluchaczeStatystyk: ((m: MeczDoStatystyk, kod: string, minuty: Map<string, number>, s?: StanGry) => void)[] = [];

/** Główna rejestracja meczu. Bezpieczna: nigdy nie rzuca dalej (statystyki nie mogą zatrzymać dnia gry). */
export function zarejestrujMecz(s: StanGry, m: MeczDoStatystyk): void {
  try { rejestruj(s, m); } catch (e) { if (typeof console !== "undefined") console.warn("statystykiLigowe:", e); }
}

function rejestruj(s: StanGry, m: MeczDoStatystyk) {
  if (!s.mojKlub || !s.kluby[s.mojKlub]) return;
  const T = sledzone(s);
  const [D, G] = m.druzyny;
  const wazny = (d: DruzynaMeczu) => T.has(d.klubId) || d.zagrali.some((id) => { const k = s.zawodnicy[id]?.klubId; return !!k && T.has(k); });
  const kod = kodMeczu(s, m.dom, m.gosc, m.puchar);
  const minutyWszystkie = new Map<string, number>();
  if (!wazny(D) && !wazny(G)) { if (sluchaczeStatystyk.length) for (const f of sluchaczeStatystyk) f(m, kod, minutyWszystkie, s); return; }
  const st = stanStatystyk(s);
  const zmiany = m.zmiany ?? m.zdarzenia.filter((e) => e.typ === "zmiana" && e.za).map((e) => ({ min: e.min, klubId: e.klubId, wchodzi: e.zawodnikId, schodzi: e.za! }));
  const asy = (id: string) => (m.asysty instanceof Map ? m.asysty.get(id) : m.asysty[id]) ?? 0;
  const kolejka = s.kolejka;
  for (const [d, strz, stra, xgZa, xgPrz] of [[D, m.gd, m.gg, m.xg?.[0], m.xg?.[1]], [G, m.gg, m.gd, m.xg?.[1], m.xg?.[0]]] as const) {
    const zm = zmiany.filter((x) => x.klubId === d.klubId);
    const min = minutyDruzyny(d, zm, m.zdarzenia, m.dlugosc);
    for (const [id, v] of min) minutyWszystkie.set(id, v.min);
    const wynik = strz > stra ? LZ.wygrane : strz < stra ? LZ.porazki : LZ.remisy;
    const startS = new Set(d.start);
    // bramkarz z czystym kontem: jak silnik — najpierw ten, który kończył mecz
    let ck: string | undefined;
    if (stra === 0) ck = [...(d.koniec ?? []), ...d.start, ...d.zagrali].find((id) => s.zawodnicy[id]?.poz === "BR" && min.has(id));
    const goleZ = new Map<string, number>(), karne = new Map<string, number>();
    for (const e of m.zdarzenia) {
      if (e.klubId !== d.klubId || !e.zawodnikId) continue;
      if (e.typ === "gol") goleZ.set(e.zawodnikId, (goleZ.get(e.zawodnikId) ?? 0) + 1);
      if (e.typ === "karny" && !/niewykorzystany|obroni|pudło|chybi/i.test(e.opis)) karne.set(e.zawodnikId, (karne.get(e.zawodnikId) ?? 0) + 1);
    }
    const kartkiZ = new Map<string, [number, number, number]>();
    for (const e of m.zdarzenia) {
      if (e.klubId !== d.klubId || !e.zawodnikId) continue;
      const k = kartkiZ.get(e.zawodnikId) ?? [0, 0, 0];
      if (e.typ === "zolta") k[0]++; else if (e.typ === "czerwona") { if (/druga żółta/i.test(e.opis)) k[2]++; else k[1]++; } else continue;
      kartkiZ.set(e.zawodnikId, k);
    }
    const osoby = new Set<string>([...min.keys(), ...kartkiZ.keys()]);
    for (const id of osoby) {
      const z = s.zawodnicy[id]; if (!z) continue;
      if (!T.has(d.klubId) && !(z.klubId && T.has(z.klubId))) continue;
      const kodZ: KodRozgrywek = z.klubId && z.klubId !== d.klubId ? "REZ" : kod;
      const seg = segment(s, z); const l = licznik(seg, kodZ);
      const v = min.get(id);
      if (v) {
        l[LZ.min] += v.min; l[LZ.mecze]++; if (startS.has(id)) l[LZ.wyj]++;
        if (v.wszedl) l[LZ.wszedl]++; if (v.zszedl) l[LZ.zszedl]++;
        if (v.min >= m.dlugosc) l[LZ.pelne]++;
        l[wynik]++;
        const g = goleZ.get(id) ?? 0; if (g) { l[LZ.gole] += g; if (g >= 3 && kodZ === "L") { st.hat.push([id, d.klubId, kolejka, g, d.klubId === m.dom ? m.gosc : m.dom]); if (st.hat.length > 40) st.hat.shift(); } }
        l[LZ.karne] += karne.get(id) ?? 0;
        l[LZ.asysty] += asy(id);
        if (ck === id) l[LZ.czysteKonta]++;
        if (m.pelne) { const q = m.pelne[id]; l[LZ.minP] += v.min; if (q) { l[LZ.strzaly] += q[PZ.strzaly]; l[LZ.xg100] += q[PZ.xg100]; l[LZ.kluczowe] += q[PZ.kluczowe]; l[LZ.podania] += q[PZ.pod]; l[LZ.podCelne] += q[PZ.podC]; l[LZ.przechwyty] += q[PZ.prz]; } }
        const oc = z.ocenaMeczu;
        if (typeof oc === "number" && oc > 0) { const o10 = Math.round(oc * 10); l[LZ.sumaOcen] += o10; l[LZ.ileOcen]++; seg.f = [...(seg.f ?? []), o10].slice(-5); }
      }
      const k = kartkiZ.get(id); if (k) { l[LZ.zolte] += k[0]; l[LZ.czerwone] += k[1]; l[LZ.zoltoCzerwone] += k[2]; }
    }
    // agregat klubu (tylko mecze ligowe drużyn ligi gracza)
    if (kod === "L" && st.poziom === (s.kluby[s.mojKlub]?.poziom ?? 0) && s.ligi[st.poziom - 1]?.kluby.includes(d.klubId)) {
      const a = klubAgg(st, d.klubId);
      a[LK.mecze]++;
      if (xgZa != null) a[LK.xgZa] += Math.round(xgZa * 10);
      if (xgPrz != null) a[LK.xgPrz] += Math.round(xgPrz * 10);
      for (const [, k] of kartkiZ) { a[LK.zolte] += k[0]; a[LK.czerwone] += k[1]; a[LK.zoltoCzerwone] += k[2]; }
      for (const e of m.zdarzenia) {
        if (e.typ === "gol" && e.klubId === d.klubId) {
          if (e.min <= 45) a[LK.goleI]++; else a[LK.goleII]++;
          if (e.min >= 76) a[LK.golePozno]++;
          if (e.min > 90) a[LK.goleDoliczony]++;
          if (!st.szybki || e.min < st.szybki[0]) st.szybki = [e.min, e.zawodnikId, d.klubId, kolejka];
        }
        if (e.typ === "karny" && e.klubId === d.klubId && !/niewykorzystany|obroni|pudło|chybi/i.test(e.opis)) a[LK.karne]++;
        if (e.typ === "samoboj" && e.klubId === d.klubId) a[LK.samobojeRywala]++;
      }
      a[LK.zmiany] += zm.length;
      const klubD = s.kluby[d.klubId];
      for (const [id, v] of min) {
        const z = s.zawodnicy[id]; if (!z) continue;
        if (mlodziezowiec(s, z)) a[LK.minMlodziezowcow] += v.min;
        if (z.kraj && z.kraj !== "Polska") a[LK.minObcokrajowcow] += v.min;
        if (klubD && z.wychowanek && z.wychowanek === klubD.nazwa) a[LK.wychowankowieMin] += v.min;
      }
      for (const id of d.start) { const z = s.zawodnicy[id]; if (z) { a[LK.wiekXI] += z.wiek; a[LK.ileXI]++; } }
    }
  }
  if (sluchaczeStatystyk.length) for (const f of sluchaczeStatystyk) f(m, kod, minutyWszystkie, s);
}

/** Młodzieżowiec wg regulaminu szczebla (rocznik, obywatelstwo — engine/swiat → liczySieJakoMlodziezowiec). */
function mlodziezowiec(s: StanGry, z: Zawodnik): boolean { return liczySieJakoMlodziezowiec(z, s.kluby[s.mojKlub]?.poziom ?? 1, s.sciezka); }

/** Frekwencja meczu ligowego (hak w engine/sezon.ts po rozegraniu meczu ligi gracza). */
export function zapiszWidzow(s: StanGry, dom: string, gosc: string, widzowie: number) {
  try {
    const st = stanStatystyk(s);
    if (!s.ligi[st.poziom - 1]?.kluby.includes(dom) || st.poziom !== s.kluby[s.mojKlub]?.poziom) return;
    const a = klubAgg(st, dom);
    a[LK.mDom]++; a[LK.widzSuma] += Math.max(0, Math.round(widzowie)); a[LK.widzMax] = Math.max(a[LK.widzMax], Math.round(widzowie));
    if (!st.widzRekord || widzowie > st.widzRekord[0]) st.widzRekord = [Math.round(widzowie), dom, gosc, s.kolejka];
  } catch { /* statystyki nie mogą zatrzymać kolejki */ }
}

// ——— adaptery dla engine/mecz.ts (hak: 1 linia w każdej ścieżce) ———
/** Symulacja szybka (zagrajMecz). */
export function statystykiSzybkiegoMeczu(s: StanGry, a: { dom: { klubId: string; sklad: string[] }; gosc: { klubId: string; sklad: string[] }; gd: number; gg: number; zdarzenia: Zdarzenie[]; liniaD: string[]; liniaG: string[]; naBoiskuD: Set<string>; naBoiskuG: Set<string>; asysty: Map<string, number>; puchar?: "woj" | "polski"; xg?: [number, number] }) {
  zarejestrujMecz(s, {
    dom: a.dom.klubId, gosc: a.gosc.klubId, gd: a.gd, gg: a.gg, zdarzenia: a.zdarzenia,
    druzyny: [
      { klubId: a.dom.klubId, start: [...a.dom.sklad], koniec: [...a.liniaD], zagrali: [...a.naBoiskuD] },
      { klubId: a.gosc.klubId, start: [...a.gosc.sklad], koniec: [...a.liniaG], zagrali: [...a.naBoiskuG] },
    ],
    asysty: a.asysty, dlugosc: 90, puchar: a.puchar, xg: a.xg,
  });
  try { zapiszMeczSzybki(s, { dom: a.dom.klubId, gosc: a.gosc.klubId, gd: a.gd, gg: a.gg, xg: a.xg }, sledzone(s).has(a.dom.klubId) || sledzone(s).has(a.gosc.klubId)); } catch { /* dodatek */ }
}
/** Mecz rozliczony ze scenariusza (na żywo, tło modelem na żywo, puchary na żywo). */
export function statystykiMeczuNaZywo(s: StanGry, m: { dom: { klubId: string; start: string[]; naBoisku: string[]; zagrali: string[] }; gosc: { klubId: string; start: string[]; naBoisku: string[]; zagrali: string[] }; gd: number; gg: number; polowa: number; zmianyLog: { min: number; klubId: string; wchodzi: string; schodzi: string }[]; puchar?: unknown; staty?: { xg?: [number, number] }; stP?: StanStatyPelne; komentarz?: unknown }, zdarzenia: Zdarzenie[], asysty: Map<string, number>) {
  const p = m.puchar ? ((s.puchar as unknown as { faza?: string } | undefined)?.faza === "glowny" ? "polski" : "woj") as "polski" | "woj" : undefined;
  zarejestrujMecz(s, {
    dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg, zdarzenia,
    druzyny: [
      { klubId: m.dom.klubId, start: [...(m.dom.start ?? [])], koniec: [...(m.dom.naBoisku ?? [])], zagrali: [...(m.dom.zagrali ?? [])] },
      { klubId: m.gosc.klubId, start: [...(m.gosc.start ?? [])], koniec: [...(m.gosc.naBoisku ?? [])], zagrali: [...(m.gosc.zagrali ?? [])] },
    ],
    zmiany: m.zmianyLog, asysty, dlugosc: m.polowa >= 3 ? 120 : 90, puchar: p, xg: m.staty?.xg,
    ...(m.stP ? { pelne: m.stP.zaw } : {}),
  });
  // 2.1.20 (P44, P45): zapis statystyk drużyn i analiza meczu klubu gracza (engine/statystykiMeczu)
  try { if (m.staty && m.komentarz) zapiszMeczNaZywo(s, m as unknown as MeczLive, sledzone(s).has(m.dom.klubId) || sledzone(s).has(m.gosc.klubId)); } catch { /* dodatek */ }
}
