// Rdzeń rozgrywek reprezentacji: los z ziarna, terminarze (każdy z każdym, dwumecze), symulacja wyników z siły drużyn,
// tabele z kryteriami UEFA (punkty → mecze bezpośrednie → bilans → bramki → zwycięstwa), daty okien FIFA.
import { rng, type Rng } from "../generatorWydarzen/los";
import { oknaFifa } from "../kalendarz";
import type { StanGry } from "../types";
import { mlodziezowaSila } from "./kraje";
import type { GrupaR, Kat, MeczR, RozgrywkiR, StanReprezentacji } from "./typy";

// ——— daty ———
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const zIso = (t: string) => { const [r, m, d] = t.split("-").map(Number); return new Date(r, m - 1, d); };
export const nrIso = (t: string) => { const [r, m, d] = t.split("-").map(Number); return Math.round(Date.UTC(r, m - 1, d) / 86400000); };
export const plusDni = (t: string, n: number) => { const d = zIso(t); d.setDate(d.getDate() + n); return iso(d); };
const MIES = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const dataSlownie = (t: string) => { const d = zIso(t); return `${d.getDate()} ${MIES[d.getMonth()]} ${d.getFullYear()}`; };
export const dataKrotko = (t: string) => { const d = zIso(t); return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`; };

/** Ziarno kariery — stałe dla zapisu (wygląd trenera / pierwszy klub), więc ta sama kariera = te same losowania i wyniki. */
export const ziarno = (s: StanGry) => String((s as { trenerSeed?: string }).trenerSeed ?? `${s.trener ?? ""}|${s.startPoziom ?? ""}`);
/** Los stały dla rzeczy (mecz, losowanie) — niezależny od kolejności przetwarzania. */
export const losStaly = (s: StanGry, klucz: string): Rng => rng(`repr-s|${ziarno(s)}|${klucz}`);

/** Okna reprezentacyjne sezonu (jesień w roku rJ): [start (poniedziałek), koniec, nazwa]. Wrzesień/październik, listopad, marzec
 *  (kalendarz FIFA 2026–2030 z engine/kalendarz.ts) + czerwiec (po sezonie ligowym). */
export function oknaSezonu(rJ: number): { od: string; do: string; nazwa: string; dni: string[] }[] {
  const o = oknaFifa(rJ).map(([a, b]) => [iso(a), iso(b)] as [string, string]);
  const cz = new Date(rJ + 1, 5, 1); while (cz.getDay() !== 1) cz.setDate(cz.getDate() + 1);
  const czK = new Date(cz); czK.setDate(czK.getDate() + 8);
  const wsz: [string, string, string][] = [[o[0][0], o[0][1], "wrzesień/październik"], [o[1][0], o[1][1], "listopad"], [o[2][0], o[2][1], "marzec"], [iso(cz), iso(czK), "czerwiec"]];
  return wsz.map(([od, d, nazwa]) => {
    const dl = nrIso(d) - nrIso(od) + 1;
    const dni = dl >= 14 ? [3, 6, 10, 13] : [3, 6]; // czwartek, niedziela (+ czwartek, niedziela drugiego tygodnia)
    return { od, do: d, nazwa, dni: dni.map((x) => plusDni(od, x)) };
  });
}

// ——— łatka 1.17: etykieta meczu kadry A wg kalendarza rozgrywek (jeden silnik: menedżer, kariera zawodnika, kadry) ———
const ETYKIETA_RODZAJU: Partial<Record<string, string>> = { LN: "Liga Narodów", LN_BARAZ: "Liga Narodów (baraż)", LN_KO: "Liga Narodów (faza pucharowa)", EL_EURO: "eliminacje EURO", EL_MS: "eliminacje MŚ", BARAZ: "baraże", EURO: "EURO", MS: "mistrzostwa świata", TOW: "mecz towarzyski" };
/** Rodzaj meczu reprezentacji Polski (A) w danym oknie: najpierw z terminarza generatora reprezentacji (±10 dni), a gdy go
 *  nie ma — z cyklu UEFA: jesień lat parzystych — Liga Narodów (2026, 2028), rok przed EURO — eliminacje EURO (2027),
 *  rok przed MŚ — eliminacje MŚ (2029); marzec lat parzystych — faza pucharowa / baraże Ligi Narodów. */
export function etykietaMeczuKadryA(s: StanGry, data: Date): string {
  const st = s.reprezentacjePZPN;
  if (st) {
    const t = nrIso(iso(data));
    const m = Object.values(st.mecze).filter((x) => x.kat === "A" && (x.dom === "Polska" || x.gosc === "Polska") && Math.abs(nrIso(x.data) - t) <= 10)
      .sort((a, b) => Math.abs(nrIso(a.data) - t) - Math.abs(nrIso(b.data) - t))[0];
    const r = m ? st.rozgrywki[m.roz]?.rodzaj : undefined;
    if (r && ETYKIETA_RODZAJU[r]) return ETYKIETA_RODZAJU[r]!;
  }
  const mies = data.getMonth() + 1, rok = data.getFullYear();
  if (![3, 9, 10, 11].includes(mies)) return "mecz towarzyski";
  if (rok % 2 === 0) return "Liga Narodów";
  return rok % 4 === 3 ? "eliminacje EURO" : "eliminacje MŚ";
}

// ——— terminarz ———
/** Każdy z każdym (metoda koła). Zwraca kolejki par [gosp, gość]; `dwumecz` — runda rewanżowa z zamienionymi gospodarzami. */
export function kolejkiKolowe(druzyny: string[], dwumecz: boolean, r?: Rng): [string, string][][] {
  const t = r ? r.tasuj(druzyny) : [...druzyny];
  if (t.length % 2) t.push("—");
  const n = t.length, kol: [string, string][][] = [];
  for (let k = 0; k < n - 1; k++) {
    const runda: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = t[i], b = t[n - 1 - i]; if (a === "—" || b === "—") continue;
      runda.push((k + i) % 2 ? [b, a] : [a, b]);
    }
    kol.push(runda); t.splice(1, 0, t.pop()!);
  }
  return dwumecz ? [...kol, ...kol.map((rd) => rd.map(([a, b]) => [b, a] as [string, string]))] : kol;
}

export function nowyMecz(st: StanReprezentacji, roz: RozgrywkiR, m: Omit<MeczR, "id" | "kat" | "roz"> & { id?: string }): MeczR {
  let id = m.id ?? `${roz.id}-${roz.mecze.length + 1}`; while (st.mecze[id] && !m.id) id += "x";
  const mecz: MeczR = { ...m, id, kat: roz.kat, roz: roz.id };
  st.mecze[id] = mecz; if (!roz.mecze.includes(id)) roz.mecze.push(id);
  return mecz;
}

// ——— symulacja wyniku ———

/** Wynik meczu z siły (Poisson). Atut własnego boiska ~0,3 gola; mecz na neutralnym terenie bez atutu. */
export function symulujWynik(r: Rng, sD: number, sG: number, neutralny = false, pucharowy = false, pierwszy?: { gd: number; gg: number }, bezDogrywki = false): { gd: number; gg: number; karne?: [number, number]; dogrywka?: boolean } {
  const atut = neutralny ? 0 : 1.6;
  const lamD = 1.28 * Math.exp((sD + atut - sG) / 13.5), lamG = 1.08 * Math.exp((sG - sD - atut) / 13.5);
  const pois = (l: number) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r.f(); } while (p > L); return Math.min(8, k - 1); };
  let gd = pois(lamD), gg = pois(lamG);
  // rewanż dwumeczu: rozstrzyga suma bramek (gospodarz rewanżu był gościem 1. meczu); dogrywka i karne tylko przy remisie w dwumeczu
  const remis = () => (pierwszy ? gd + pierwszy.gg === gg + pierwszy.gd : gd === gg);
  if (!pucharowy || !remis()) return { gd, gg };
  const dg = !bezDogrywki; // ME U-17 i MŚ U-17: remis po 90 min — od razu karne (regulaminy UEFA U-17 i FIFA U-17 od 2025)
  if (dg) gd += pois(lamD / 3), gg += pois(lamG / 3);
  if (!remis()) return { gd, gg, dogrywka: true };
  let a = 0, b = 0; for (let i = 0; i < 5; i++) { if (r.szansa(0.76)) a++; if (r.szansa(0.76)) b++; }
  while (a === b) { const x = r.szansa(0.75), y = r.szansa(0.75); a += x ? 1 : 0; b += y ? 1 : 0; }
  return { gd, gg, karne: [a, b], dogrywka: dg || undefined };
}

// ——— tabele ———
export interface WierszT { d: string; m: number; w: number; r: number; p: number; bz: number; bs: number; pkt: number }
export function tabelaGrupy(st: StanReprezentacji, roz: RozgrywkiR, g: GrupaR): WierszT[] {
  const w: Record<string, WierszT> = Object.fromEntries(g.druzyny.map((d) => [d, { d, m: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, pkt: 0 }]));
  for (const s0 of roz.start ?? []) { const x = w[s0[0]]; if (!x) continue; [x.m, x.w, x.r, x.p, x.bz, x.bs] = s0.slice(1) as number[]; x.pkt = x.w * 3 + x.r; }
  const mecze = roz.mecze.map((id) => st.mecze[id]).filter((m) => m && m.gd != null && !m.pucharowy && w[m.dom] && w[m.gosc]);
  for (const m of mecze) {
    const a = w[m.dom], b = w[m.gosc];
    a.m++; b.m++; a.bz += m.gd!; a.bs += m.gg!; b.bz += m.gg!; b.bs += m.gd!;
    if (m.gd! > m.gg!) { a.w++; b.p++; a.pkt += 3; } else if (m.gd! < m.gg!) { b.w++; a.p++; b.pkt += 3; } else { a.r++; b.r++; a.pkt++; b.pkt++; }
  }
  const h2h = (x: string, y: string) => { let px = 0, py = 0, gx = 0, gy = 0; for (const m of mecze) {
    if (m.dom === x && m.gosc === y) { gx += m.gd!; gy += m.gg!; px += m.gd! > m.gg! ? 3 : m.gd === m.gg ? 1 : 0; py += m.gg! > m.gd! ? 3 : m.gd === m.gg ? 1 : 0; }
    else if (m.dom === y && m.gosc === x) { gx += m.gg!; gy += m.gd!; px += m.gg! > m.gd! ? 3 : m.gd === m.gg ? 1 : 0; py += m.gd! > m.gg! ? 3 : m.gd === m.gg ? 1 : 0; } }
    return [px - py, gx - gy, gx - gy === 0 ? 0 : gx - gy] as const; };
  // UEFA: przy równej liczbie punktów — „mała tabela” meczów między zainteresowanymi (punkty, bilans, bramki), potem bilans ogólny…
  const wiersze = Object.values(w);
  const mala = new Map<string, [number, number, number]>();
  for (const pkt of new Set(wiersze.map((x) => x.pkt))) {
    const grupa = wiersze.filter((x) => x.pkt === pkt).map((x) => x.d); if (grupa.length < 2) continue;
    for (const d of grupa) mala.set(d, [0, 0, 0]);
    for (const m of mecze) if (grupa.includes(m.dom) && grupa.includes(m.gosc)) {
      const a = mala.get(m.dom)!, b = mala.get(m.gosc)!;
      a[1] += m.gd! - m.gg!; b[1] += m.gg! - m.gd!; a[2] += m.gd!; b[2] += m.gg!;
      if (m.gd! > m.gg!) a[0] += 3; else if (m.gd! < m.gg!) b[0] += 3; else { a[0]++; b[0]++; }
    }
  }
  const mm = (d: string) => mala.get(d) ?? [0, 0, 0];
  void h2h;
  // eliminacje MŚ (regulamin FIFA fazy wstępnej): punkty → bilans → gole → dopiero potem mecze bezpośrednie
  if (roz.rodzaj === "EL_MS") {
    const mb = new Map<string, [number, number, number]>();
    for (const x of wiersze) { const grupa = wiersze.filter((y) => y.pkt === x.pkt && y.bz - y.bs === x.bz - x.bs && y.bz === x.bz).map((y) => y.d); const t: [number, number, number] = [0, 0, 0];
      for (const m of mecze) if (grupa.includes(m.dom) && grupa.includes(m.gosc) && (m.dom === x.d || m.gosc === x.d)) { const z = m.dom === x.d ? m.gd! : m.gg!, s2 = m.dom === x.d ? m.gg! : m.gd!; t[0] += z > s2 ? 3 : z === s2 ? 1 : 0; t[1] += z - s2; t[2] += z; }
      mb.set(x.d, t); }
    const b = (d: string) => mb.get(d)!;
    return wiersze.sort((a, c) => c.pkt - a.pkt || (c.bz - c.bs) - (a.bz - a.bs) || c.bz - a.bz || b(c.d)[0] - b(a.d)[0] || b(c.d)[1] - b(a.d)[1] || b(c.d)[2] - b(a.d)[2] || a.d.localeCompare(c.d));
  }
  return wiersze.sort((a, b) => b.pkt - a.pkt || mm(b.d)[0] - mm(a.d)[0] || mm(b.d)[1] - mm(a.d)[1] || mm(b.d)[2] - mm(a.d)[2] || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz || b.w - a.w || a.d.localeCompare(b.d));
}

/** Miejsce drużyny w grupie (1 = pierwsze). */
export function miejsce(st: StanReprezentacji, roz: RozgrywkiR, druzyna: string): number {
  const g = roz.grupy.find((x) => x.druzyny.includes(druzyna)); if (!g) return 0;
  return tabelaGrupy(st, roz, g).findIndex((x) => x.d === druzyna) + 1;
}
export function meczeRozgrywek(st: StanReprezentacji, roz: RozgrywkiR): MeczR[] { return roz.mecze.map((id) => st.mecze[id]).filter(Boolean).sort((a, b) => a.data.localeCompare(b.data)); }

/** Szybka symulacja grupy bez zapisywania meczów (pozostałe grupy eliminacji / turnieju) — zwraca kolejność. */
export function szybkaGrupa(r: Rng, druzyny: string[], kat: Kat, dwumecz: boolean): string[] { return szybkaGrupaPkt(r, druzyny, kat, dwumecz).map((x) => x[0]); }
export function szybkaGrupaPkt(r: Rng, druzyny: string[], kat: Kat, dwumecz: boolean): [string, number, number, number][] {
  const pkt: Record<string, number> = Object.fromEntries(druzyny.map((d) => [d, 0])); const bil: Record<string, number> = { ...pkt };
  for (const rd of kolejkiKolowe(druzyny, dwumecz)) for (const [a, b] of rd) {
    const w = symulujWynik(r, mlodziezowaSila(a, kat), mlodziezowaSila(b, kat));
    pkt[a] += w.gd > w.gg ? 3 : w.gd === w.gg ? 1 : 0; pkt[b] += w.gg > w.gd ? 3 : w.gd === w.gg ? 1 : 0; bil[a] += w.gd - w.gg; bil[b] += w.gg - w.gd;
  }
  const mecze = (druzyny.length - 1) * (dwumecz ? 2 : 1);
  return [...druzyny].sort((a, b) => pkt[b] - pkt[a] || bil[b] - bil[a] || a.localeCompare(b)).map((d) => [d, pkt[d], bil[d], mecze] as [string, number, number, number]);
}

/** Losowanie grup z koszyków: z każdego koszyka po jednej drużynie do grupy (`polska` trafia do grupy z indeksem wylosowanym). */
export function losujGrupy(r: Rng, koszyki: string[][], ileGrup: number, warunek?: (grupa: string[], kand: string) => boolean): string[][] {
  for (let proba = 0; proba < 40; proba++) {
    const grupy: string[][] = Array.from({ length: ileGrup }, () => []); let ok = true;
    for (const k of koszyki) {
      const kol = r.tasuj(k);
      const cele = r.tasuj(grupy.map((_, i) => i)).sort((a, b) => grupy[a].length - grupy[b].length);
      for (const d of kol) {
        const i = cele.find((ix) => grupy[ix].length < koszyki.indexOf(k) + 1 && (!warunek || warunek(grupy[ix], d)));
        if (i == null) { ok = false; break; }
        grupy[i].push(d); cele.splice(cele.indexOf(i), 1);
      }
      if (!ok) break;
    }
    if (ok) return grupy;
  }
  // awaryjnie bez warunków
  const grupy: string[][] = Array.from({ length: ileGrup }, () => []);
  for (const k of koszyki) r.tasuj(k).forEach((d, i) => grupy[i % ileGrup].push(d));
  return grupy;
}

/** Pierwszy mecz dwumeczu (te same drużyny z odwróconymi rolami, te same rozgrywki, wcześniej) — dla rewanżu z `pucharowy`. */
export function pierwszyMecz(st: StanReprezentacji, m: MeczR): { gd: number; gg: number } | undefined {
  if (!m.pucharowy) return undefined;
  const roz = st.rozgrywki[m.roz]; if (!roz) return undefined;
  const p = roz.mecze.map((id) => st.mecze[id]).find((x) => x && x.id !== m.id && x.dom === m.gosc && x.gosc === m.dom && x.data < m.data && x.gd != null && !x.pucharowy);
  return p ? { gd: p.gd!, gg: p.gg! } : undefined;
}
