// Generator taktyki — PRZYDZIAŁ OPTYMALNY: algorytm węgierski (Kuhn–Munkres) dla zawodnik ↔ slot i zawodnik ↔ rola.
// Dawniej role wybierano po kolei (najlepszy zawodnik pierwszy, „rola spoza listy slotu” odpadała całkiem), przez co
// np. pomocnik z dopasowaniem 135% w roli box-to-box na pozycji defensywnego pomocnika dostawał „niszczyciela” (116%),
// a ten sam pomocnik bywał wystawiany na skrzydle. Teraz:
//   • przydzialWegierski(W)       — maksymalna suma wag (macierz prostokątna, wiersze ≤ kolumny), wynik dokładny;
//   • kandydaciRol(z, slot, k)    — role zawodnika na slocie z wagą = dopasowanie do roli (data/role.ts) + korekty układu
//                                   (noga, wysoka linia, wytrzymałość bocznego, kto z bocznych atakuje);
//   • optymalneRole(xi, sloty, k) — przydział ról CAŁEJ jedenastki: każda rola ma „kopie” (1., 2., 3. zawodnik w tej roli)
//                                   z rosnącą karą (drugi rozgrywający z głębi, drugi „słup”…), więc ograniczenia układu
//                                   drużyny są częścią zadania przydziału, a wynik jest optimum globalnym;
//   • wartoscRol(…)               — ta sama funkcja celu (tester porównuje z pełnym przeszukaniem);
//   • najlepszaRolaNaSlocie(…)    — składnik roli do wyboru jedenastki i ustawienia zawodników na slotach.
import { ROLE_POZYCJI, dopasowanieRoli } from "../../data/role";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import type { Nastawienie, PozycjaSzczegolowa, Zawodnik } from "../types";

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];
const BRAK = -1e9;

/** Maksymalna suma wag przydziału: każdy wiersz dostaje inną kolumnę (wiersze ≤ kolumny). Zwraca kolumnę dla wiersza.
 *  Wersja z potencjałami O(n²·m); deterministyczna (remisy — niższy indeks). */
export function przydzialWegierski(W: number[][]): number[] {
  const n = W.length; if (!n) return [];
  const m = W[0].length; if (m < n) throw new Error("przydzialWegierski: kolumn mniej niż wierszy");
  let max = 0; for (const r of W) for (const x of r) if (x > BRAK / 2 && Math.abs(x) > max) max = Math.abs(x);
  const C = (i: number, j: number) => (W[i - 1][j - 1] <= BRAK / 2 ? 1e7 + max : max - W[i - 1][j - 1]); // minimalizacja kosztu
  const u = new Float64Array(n + 1), v = new Float64Array(m + 1); const p = new Int32Array(m + 1), way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0;
    const minv = new Float64Array(m + 1).fill(Infinity); const used = new Uint8Array(m + 1);
    do {
      used[j0] = 1; const i0 = p[j0]; let delta = Infinity, j1 = 0;
      for (let j = 1; j <= m; j++) if (!used[j]) {
        const cur = C(i0, j) - u[i0] - v[j];
        if (cur < minv[j] - 1e-12) { minv[j] = cur; way[j] = j0; }
        if (minv[j] < delta - 1e-12) { delta = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const out = new Array<number>(n).fill(-1);
  for (let j = 1; j <= m; j++) if (p[j]) out[p[j] - 1] = j - 1;
  return out;
}

/** Preferowane role wg slotu (kolejność = preferencja przy remisie). Rola spoza listy jest możliwa, ale z karą. */
export const ROLE_SLOTU: Record<PozycjaSzczegolowa, string[]> = {
  BR: ["klasyczny", "rozgrywajacy"],
  SO: ["stoper", "kryjacy", "libero", "kotwica", "niszczyciel"],
  LO: ["boczny_of", "kryjacy", "odwrocony_obr", "wahadlowy", "skrzydlowy", "box2box"], PO: ["boczny_of", "kryjacy", "odwrocony_obr", "wahadlowy", "skrzydlowy", "box2box"],
  LWA: ["wahadlowy", "boczny_of", "skrzydlowy"], PWA: ["wahadlowy", "boczny_of", "skrzydlowy"],
  // w podwójnej „szóstce” (4-2-3-1) jeden pomocnik często gra box-to-box obok kotwicy — tak jak w realnych składach
  DP: ["kotwica", "niszczyciel", "regista", "box2box", "libero", "kryjacy"],
  SP: ["box2box", "mezzala", "regista", "niszczyciel"],
  OP: ["playmaker", "cien", "mezzala", "box2box", "falszywa9", "wszechstronny"],
  LP: ["skrzydlowy", "odwr_skrzydl", "box2box", "odwrocony", "wysuniety", "boczny_of", "wahadlowy"], PP: ["skrzydlowy", "odwr_skrzydl", "box2box", "odwrocony", "wysuniety", "boczny_of", "wahadlowy"],
  LS: ["odwrocony", "wysuniety", "odwr_skrzydl", "skrzydlowy"], PS: ["odwrocony", "wysuniety", "odwr_skrzydl", "skrzydlowy"],
  NAP: ["snajper", "slup", "wszechstronny", "wysuniety", "pressujacy", "falszywa9", "cien"],
  DN: ["wszechstronny", "falszywa9", "cien", "snajper"],
};

/** Kara za k-tego (od 0) zawodnika w tej samej roli — ograniczenia układu drużyny (drugi rozgrywający z głębi itd.). */
export function karaKopii(kod: string, k: number, slot?: PozycjaSzczegolowa): number {
  if (k <= 0) return 0;
  switch (kod) {
    case "regista": case "libero": return 0.5;
    case "falszywa9": return 0.6;
    case "slup": return 0.4;
    case "playmaker": return 0.35;
    case "rozgrywajacy": return 1;
    case "pressujacy": return 0.2;
    case "snajper": return 0.15;
    case "kryjacy": return slot === "SO" ? 0.25 : 0; // para stoperów: stoper + asekurujący
    default: return 0;
  }
}
/** Klucz „grupy” kopii roli: kryjący stoper liczy się osobno od kryjącego bocznego. */
const grupaRoli = (kod: string, slot: PozycjaSzczegolowa) => (kod === "kryjacy" && slot === "SO" ? "kryjacy@SO" : kod);

export interface KontekstRol {
  formacja: string; sloty: PozycjaSzczegolowa[]; nastawienie: Nastawienie; wysokaLinia: boolean; slabaStronaRywala?: "lewa" | "prawa";
  /** sloty bocznych obrońców, którzy podłączają się do ataku (reszta bocznych asekuruje) */ atakujaceBoki?: number[];
}

/** Kara za rolę spoza listy slotu (większa niż cała rozpiętość dopasowania do roli 0,4–1,4 i kar za kopie). */
export const KARA_SPOZA_SLOTU = 2.5;
/** Charakter slotu: −1 defensywny, +1 ofensywny, 0 neutralny. */
const CHARAKTER_SLOTU: Partial<Record<PozycjaSzczegolowa, number>> = { SO: -1, LO: -1, PO: -1, DP: -1, OP: 1, LS: 1, PS: 1, NAP: 1, DN: 1 };
const SLOT_SRODEK = new Set<PozycjaSzczegolowa>(["SO", "DP", "SP", "OP", "NAP", "DN"]);
/** Role „przy linii bocznej” — nie na środku boiska. */
const ROLE_BOCZNE = new Set(["skrzydlowy", "odwr_skrzydl", "odwrocony", "boczny_of", "wahadlowy", "odwrocony_obr"]);
/** Role ściśle środkowe — nie na bokach (kryjący jest też bocznym obrońcą, ale nie skrzydłowym). */
const ROLE_SRODKOWE = new Set(["stoper", "libero", "kotwica", "niszczyciel", "regista", "slup", "falszywa9"]);
/** Rola sprzeczna z miejscem na boisku: boczna na środku, środkowa na boku, ofensywna na defensywnym slocie
 *  (i odwrotnie — przewaga ataku/obrony roli > 0,25). Bramkarz ma własne role. */
/** Role, których definicja przypisuje je do tego miejsca (data/role.ts: „Ofensywny boczny obrońca”, „Cofnięty rozgrywający”) —
 *  nie są „sprzeczne z miejscem”, choć są ofensywne (sesja 6, obszar E: ROLE_SLOTU je dopuszczało, a strażnik odrzucał). */
const ROLE_MIEJSCA: Partial<Record<PozycjaSzczegolowa, Set<string>>> = { LO: new Set(["boczny_of"]), PO: new Set(["boczny_of"]), DP: new Set(["regista"]) };
export function rolaSprzecznaZeSlotem(r: { kod: string; atak: number; obrona: number }, slot: PozycjaSzczegolowa): boolean {
  if (slot === "BR" || ROLE_MIEJSCA[slot]?.has(r.kod)) return false;
  if (SLOT_SRODEK.has(slot) ? ROLE_BOCZNE.has(r.kod) : ROLE_SRODKOWE.has(r.kod) || (r.kod === "kryjacy" && ["LP", "PP", "LS", "PS"].includes(slot))) return true;
  const ch = CHARAKTER_SLOTU[slot] ?? 0;
  return ch < 0 ? r.atak - r.obrona > 0.25 : ch > 0 ? r.obrona - r.atak > 0.25 : false;
}
const LEWE = new Set<PozycjaSzczegolowa>(["LO", "LWA", "LP", "LS"]), PRAWE = new Set<PozycjaSzczegolowa>(["PO", "PWA", "PP", "PS"]);
/** Odwrócony: lewonożny na prawej stronie albo prawonożny na lewej — ścina do środka na strzał. */
export function odwrotnaNoga(z: Zawodnik, slot: PozycjaSzczegolowa): boolean {
  if (z.noga === "obie") return true;
  return (LEWE.has(slot) && z.noga === "prawa") || (PRAWE.has(slot) && z.noga === "lewa");
}
const maBocznegoPrzed = (sloty: PozycjaSzczegolowa[], slot: PozycjaSzczegolowa) => sloty.some((p) => (slot === "LO" ? ["LP", "LS", "LWA"] : ["PP", "PS", "PWA"]).includes(p));

/** Role zawodnika na slocie z wagą (dopasowanie do roli 0,4–1,4 + korekty układu). `slotIdx` — indeks slotu w formacji. */
/** Linia slotu (kategoria ról) — bramkarz awaryjnie w polu dostaje rolę linii, w której gra (audyt P7: „klasyczny” na LP). */
const LINIA_SLOTU: Partial<Record<PozycjaSzczegolowa, "OBR" | "POM" | "NAP">> = { LO: "OBR", SO: "OBR", PO: "OBR", LWA: "OBR", PWA: "OBR", DP: "POM", SP: "POM", LP: "POM", PP: "POM", OP: "POM", LS: "NAP", PS: "NAP", NAP: "NAP", DN: "NAP" };

/** Sesja 6 (próg sekcji 187, ≤ 1,5 ms na klub): dopasowanie zawodnika do roli nie zależy od slotu — w jednym wyborze
 *  jedenastki liczone raz na parę (zawodnik, rola), nie raz na każdy slot formacji. Pamięć żyje tylko w obrębie zPamieciaRol
 *  (stan zawodników w tym czasie się nie zmienia), więc wynik jest identyczny jak bez niej. */
let pamiecRol: WeakMap<Zawodnik, Map<string, number>> | null = null;
export function zPamieciaRol<T>(f: () => T): T {
  const poprz = pamiecRol; pamiecRol = poprz ?? new WeakMap();
  try { return f(); } finally { pamiecRol = poprz; }
}
function dopRoli(z: Zawodnik, r: Parameters<typeof dopasowanieRoli>[1]): number {
  if (!pamiecRol) return dopasowanieRoli(z, r);
  let m = pamiecRol.get(z); if (!m) pamiecRol.set(z, (m = new Map()));
  let v = m.get(r.kod); if (v === undefined) { v = dopasowanieRoli(z, r); m.set(r.kod, v); }
  return v;
}
export function kandydaciRol(z: Zawodnik, slot: PozycjaSzczegolowa, k: KontekstRol, slotIdx = -1): { kod: string; w: number }[] {
  const lista = ROLE_POZYCJI[slot === "BR" ? "BR" : z.poz === "BR" ? LINIA_SLOTU[slot] ?? z.poz : z.poz] ?? [];
  const pref = ROLE_SLOTU[slot] ?? [];
  const maPref = lista.some((r) => pref.includes(r.kod));
  const maSkrzydla = k.sloty.some((p) => ["LS", "PS", "LP", "PP", "LWA", "PWA"].includes(p));
  const ileNap = k.sloty.filter((p) => p === "NAP").length;
  const bok = ["LO", "PO", "LWA", "PWA"].includes(slot);
  const atakuje = bok && !!k.atakujaceBoki?.includes(slotIdx);
  return lista.map((r) => {
    const idx = pref.indexOf(r.kod);
    // rola spoza listy slotu: zwykle lekka kara (0,3 — np. rozgrywający na skrzydle to realny wariant), ale rola SPRZECZNA
    // z miejscem na boisku jest praktycznie zakazana (łatka 1.5, #76 — audyt trybów znalazł „niszczyciela” na skrzydle,
    // „odwróconego skrzydłowego” na środku ataku i na „szóstce”, skrzydłowego na stoperze, „wysuniętego napastnika” na DP)
    let w = dopRoli(z, r) - (idx >= 0 ? idx * 0.005 : rolaSprzecznaZeSlotem(r, slot) ? KARA_SPOZA_SLOTU : maPref ? 0.3 : 0);
    if (r.kod === "rozgrywajacy" && !k.wysokaLinia) w -= 0.4;            // bramkarz-libero tylko przy wysokiej linii
    if (r.kod === "falszywa9" && (!maSkrzydla || ileNap > 1)) w -= 0.6;  // fałszywa 9 potrzebuje skrzydłowych, nie gra w parze
    if (slot === "SO" && r.kod === "stoper") w += 0.04;
    if (r.kod === "wahadlowy" && (slot === "LO" || slot === "PO") && maBocznegoPrzed(k.sloty, slot)) w -= 0.25;
    if ((r.kod === "odwr_skrzydl" || r.kod === "odwrocony") && slot !== "NAP") w += odwrotnaNoga(z, slot) ? 0.12 : -0.12;
    if (r.kod === "skrzydlowy" && !odwrotnaNoga(z, slot)) w += 0.06;
    if ((r.kod === "boczny_of" || r.kod === "wahadlowy") && A(z, "wytrz") < z.umiej - 8) w -= 0.15;
    if (bok && k.atakujaceBoki) { // równowaga boków: jeden atakuje, drugi asekuruje
      if (atakuje && r.kod === "kryjacy") w -= 0.3;
      if (!atakuje && slot !== "LWA" && slot !== "PWA" && (r.kod === "boczny_of" || r.kod === "wahadlowy")) w -= 0.1;
    }
    return { kod: r.kod, w };
  });
}

/** Najwyższa waga roli zawodnika na slocie (bez ograniczeń drużyny) — składnik wyboru jedenastki i ustawienia. */
export function najlepszaRolaNaSlocie(z: Zawodnik, slot: PozycjaSzczegolowa, k?: KontekstRol): number {
  const kk: KontekstRol = k ?? { formacja: "", sloty: [slot], nastawienie: "zrownowazone", wysokaLinia: false };
  // bez kontekstu drużyny wynik zależy tylko od zawodnika i slotu — w zPamieciaRol liczony raz na parę (sloty formacji się powtarzają)
  const m = !k && pamiecRol ? (pamiecRol.get(z) ?? (pamiecRol.set(z, new Map()), pamiecRol.get(z)!)) : null;
  const klucz = `@${slot}`; const byl = m?.get(klucz); if (byl !== undefined) return byl;
  let best = 0; for (const c of kandydaciRol(z, slot, kk)) if (c.w > best) best = c.w;
  m?.set(klucz, best);
  return best;
}

/** Wartość przydziału ról całej jedenastki (funkcja celu optymalneRole): suma wag minus kary za powtórzone role. */
export function wartoscRol(xi: Zawodnik[], k: KontekstRol, role: string[]): number {
  let suma = 0; const ile = new Map<string, number>();
  xi.forEach((z, i) => {
    const slot = k.sloty[i] ?? z.pozS ?? "SP";
    const c = kandydaciRol(z, slot, k, i).find((x) => x.kod === role[i]);
    if (!c) { suma += BRAK; return; }
    const g = grupaRoli(role[i], slot); const n = ile.get(g) ?? 0; ile.set(g, n + 1);
    suma += c.w - karaKopii(role[i], n, slot);
  });
  return suma;
}

/** Optymalny przydział ról jedenastce (algorytm węgierski na kolumnach „rola × kopia”). Wynik: kod roli dla każdego slotu. */
export function optymalneRole(xi: Zawodnik[], k: KontekstRol): string[] {
  const n = xi.length; if (!n) return [];
  const kand = xi.map((z, i) => kandydaciRol(z, k.sloty[i] ?? z.pozS ?? "SP", k, i));
  // kolumny: (grupa roli, kopia) — tyle kopii, ilu zawodników może grać daną rolę
  const kolumny: { g: string; kod: string; kopia: number }[] = [];
  const grupy = new Map<string, { kod: string; ile: number }>();
  kand.forEach((lista, i) => { for (const c of lista) { const g = grupaRoli(c.kod, k.sloty[i] ?? "SP"); const x = grupy.get(g); if (x) x.ile++; else grupy.set(g, { kod: c.kod, ile: 1 }); } });
  for (const [g, x] of [...grupy.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) for (let c = 0; c < x.ile; c++) kolumny.push({ g, kod: x.kod, kopia: c });
  const slotKolumny = (i: number) => k.sloty[i] ?? xi[i].pozS ?? "SP";
  const W = kand.map((lista, i) => kolumny.map((col) => {
    const c = lista.find((x) => x.kod === col.kod && grupaRoli(x.kod, slotKolumny(i)) === col.g);
    return c ? c.w - karaKopii(col.kod, col.kopia, col.g === "kryjacy@SO" ? "SO" : undefined) : BRAK;
  }));
  const przyp = przydzialWegierski(W);
  return przyp.map((j, i) => (j >= 0 ? kolumny[j].kod : kand[i][0]?.kod ?? ""));
}

/** Pełne przeszukanie (tylko do testów): najlepsza suma ról jedenastki — przegląd wszystkich kombinacji z odcięciem
 *  gałęzi, które nie mogą już pobić najlepszego wyniku (kary za powtórzenia są nieujemne, więc ograniczenie jest dokładne). */
export function najlepszeRolePelne(xi: Zawodnik[], k: KontekstRol, limitWezlow = 20_000_000): { role: string[]; wartosc: number; wezly: number } | null {
  const kand = xi.map((z, i) => kandydaciRol(z, k.sloty[i] ?? z.pozS ?? "SP", k, i).sort((a, b) => b.w - a.w));
  const maxRest = new Array<number>(xi.length + 1).fill(0);
  for (let i = xi.length - 1; i >= 0; i--) maxRest[i] = maxRest[i + 1] + (kand[i][0]?.w ?? 0);
  let best = -Infinity; let bestRole: string[] = []; const cur: string[] = []; const ile = new Map<string, number>(); let wezly = 0; let przerwane = false;
  const rek = (i: number, suma: number) => {
    if (przerwane) return;
    if (++wezly > limitWezlow) { przerwane = true; return; }
    if (i === xi.length) { if (suma > best + 1e-9) { best = suma; bestRole = [...cur]; } return; }
    if (suma + maxRest[i] <= best + 1e-9) return;
    const slot = k.sloty[i] ?? xi[i].pozS ?? "SP";
    for (const c of kand[i]) {
      const g = grupaRoli(c.kod, slot); const n = ile.get(g) ?? 0;
      cur[i] = c.kod; ile.set(g, n + 1);
      rek(i + 1, suma + c.w - karaKopii(c.kod, n, slot));
      ile.set(g, n);
    }
  };
  rek(0, 0);
  return przerwane ? null : { role: bestRole, wartosc: best, wezly };
}

/** Ustawienie jedenastki na slotach (algorytm węgierski): wartość = ocena × dopasowanie do slotu × (1 + λ·(rola − 1)).
 *  Bramkarz tylko w bramce. Zwraca indeksy zawodników `xi` dla kolejnych slotów. */
export function ustawNaSlotach(xi: Zawodnik[], sloty: PozycjaSzczegolowa[], wartoscSlotu: (z: Zawodnik, slot: PozycjaSzczegolowa) => number, k?: KontekstRol, lambda = 0.1): number[] {
  if (xi.length !== sloty.length) return xi.map((_, i) => i);
  const W = sloty.map((slot) => xi.map((z) => ((z.poz === "BR") !== (slot === "BR") ? BRAK : wartoscSlotu(z, slot) * (1 + lambda * (najlepszaRolaNaSlocie(z, slot, k) - 1)))));
  // brak bramkarza w XI → dopuszczamy zawodnika z pola w bramce (awaryjnie), żeby przydział istniał
  if (!xi.some((z) => z.poz === "BR")) sloty.forEach((slot, i) => { if (slot === "BR") W[i] = xi.map((z) => wartoscSlotu(z, slot) * 0.1); });
  if (xi.filter((z) => z.poz === "BR").length > sloty.filter((s) => s === "BR").length) return xi.map((_, i) => i);
  return przydzialWegierski(W);
}
