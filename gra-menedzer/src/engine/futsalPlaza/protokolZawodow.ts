// Sesja 3 — protokół zawodów hali i plaży (P122 futsal, P140 plaża) i klasyfikacja Fair Play drużyn ligi (P128).
// Czyste funkcje liczone przy odczycie z danych, które gra już zapisuje (MeczFP, protokolMeczuFP, obsadaFP, karneMeczuFP) — bez losowania
// i bez nowych pól w zapisie. Źródła w README (sekcja „Protokół zawodów i Fair Play drużyn”), nie w UI.
import type { StanGry } from "../types";
import type { Dyscyplina, LigaFP, MeczFP } from "./typy";
import { PROTOKOL, punktyFairPlay } from "./przepisyMeczu";
import { karneMeczuFP, protokolMeczuFP } from "./skladyFP";
import { obsadaFP } from "./sedziowie";

export interface ZawodnikZawodowFP { id: string; nazwisko: string; numer?: number; bramkarz?: boolean }
export interface DruzynaZawodowFP {
  nazwa: string; gole: number; piatka: ZawodnikZawodowFP[]; lawka: ZawodnikZawodowFP[];
  /** kartki drużyny z wyniku meczu (MeczFP.zolte / czerw) */ zolte: number; czerwone: number;
  /** futsal: faule akumulowane w połowach [I, II] (MeczFP.fa); brak w starszych zapisach */ faule?: [number, number];
  /** futsal: rzuty z 10 m i gole z nich (MeczFP.z10m / z10mG) */ rzuty10m?: number; gole10m?: number;
  /** plaża: kolejność wykonawców serii karnych (karneMeczuFP) */ karne?: string[];
}
export interface ProtokolZawodowFP {
  dysc: Dyscyplina; liga: string; kolejka: number; data: string;
  /** limit protokołu (PROTOKOL — futsal do 14, plaża 3–12) */ limit: { min: number; max: number; naBoisku: number };
  wynik: string; /** wynik z boiska, gdy walkower orzeczono po proteście */ boisko?: string; walkower?: string;
  /** plaża: rozstrzygnięcie remisu (MeczFP.roz) i seria rzutów karnych (MeczFP.karne) */ rozstrzygniecie?: string; karne?: string;
  sedziowie?: { sedzia: string; drugi: string; trzeci?: string; czas?: string; organ: string };
  druzyny: [DruzynaZawodowFP, DruzynaZawodowFP];
  /** strzelcy: osoby gry z MeczFP.goleOsob (2.1.26; „Imię Nazwisko” albo „Imię Nazwisko ×n”) i MeczFP.strzelcy — tylko z danych; silnik nie
   *  przydziela goli pozostałym zawodnikom (luka do 2.1.26 / 2.2.0) */ strzelcy: string[];
  /** true — składy z obecnej kadry drużyny („skład orientacyjny”: mecz sprzed 2.1.26 albo bez osoby gry); false — skład z dnia meczu (MeczFP.sklady) */ skladyBiezace: boolean;
}

const zaw = (s: StanGry, id: string): ZawodnikZawodowFP => { const z = s.zawodnicy[id];
  return { id, nazwisko: z ? `${z.imie} ${z.nazwisko}` : id, ...(z?.numer ? { numer: z.numer } : {}), ...(z?.poz === "BR" ? { bramkarz: true } : {}) }; };

/** Protokół zawodów meczu `m` z kolejki `kol` ligi `L` (P122 futsal, P140 plaża). Walkower bez gry — bez fauli, kartek i serii karnych. */
export function protokolZawodowFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP): ProtokolZawodowFP {
  const d = L.dysc as Dyscyplina; const P = PROTOKOL[d]; const fut = d === "futsal";
  const mb: MeczFP | undefined = m.wo ? (m.wo.boisko ? { ...m.wo.boisko } as MeczFP : undefined) : m; // mecz z boiska (walkower bez gry — brak)
  const zap = (m.wo ? m.wo.boisko ? m : undefined : m)?.sklady; // 2.1.26: skład z dnia meczu (zapisany przy rozegraniu)
  const prot = zap ? zap.map(([piatka, lawka]) => ({ piatka, lawka })) : [protokolMeczuFP(s, L, m.a), protokolMeczuFP(s, L, m.b)];
  const strzOsob = Object.entries(m.goleOsob ?? {}).filter(([, n]) => n > 0).map(([id, n]) => `${zaw(s, id).nazwisko}${n > 1 ? ` ×${n}` : ""}`);
  let sedz: ProtokolZawodowFP["sedziowie"]; if (mb) { try { const o = obsadaFP(s, L, kol, m.a, m.b); sedz = { sedzia: o.sedzia, drugi: o.drugi, trzeci: o.trzeci, czas: o.czas, organ: o.organ }; } catch { sedz = undefined; } }
  const K = mb && !fut ? karneMeczuFP(s, L, kol, mb) : undefined;
  const druz = ([0, 1] as const).map((j): DruzynaZawodowFP => {
    const i = j === 0 ? m.a : m.b; const p = prot[j];
    return { nazwa: L.druzyny[i]?.nazwa ?? "?", gole: j === 0 ? m.ga : m.gb, piatka: p.piatka.map((id) => zaw(s, id)), lawka: p.lawka.map((id) => zaw(s, id)),
      zolte: mb?.zolte?.[j] ?? 0, czerwone: mb?.czerw?.[j] ?? 0,
      ...(fut && mb?.fa ? { faule: [mb.fa[j][0], mb.fa[j][1]] as [number, number] } : {}),
      ...(fut && mb?.z10m ? { rzuty10m: mb.z10m[j], ...(mb.z10mG ? { gole10m: mb.z10mG[j] } : {}) } : {}),
      ...(K ? { karne: (j === 0 ? K.a : K.b).map((id) => zaw(s, id).nazwisko) } : {}) };
  }) as [DruzynaZawodowFP, DruzynaZawodowFP];
  const winna = m.wo ? (m.wo.winna === 2 ? "obie drużyny" : druz[m.wo.winna].nazwa) : undefined;
  return {
    dysc: d, liga: L.nazwa, kolejka: kol + 1, data: L.terminy[kol] ?? m.data, limit: { min: P.min, max: P.max, naBoisku: P.naBoisku },
    wynik: `${m.ga}:${m.gb}`, ...(m.wo?.boisko ? { boisko: `${m.wo.boisko.ga}:${m.wo.boisko.gb}` } : {}),
    ...(m.wo ? { walkower: `walkower — ${winna}${m.wo.winna === 2 ? " (obustronny)" : ""}${m.wo.boisko ? ", orzeczony po proteście" : ", mecz się nie odbył"}` } : {}),
    ...(!fut && mb?.roz ? { rozstrzygniecie: mb.roz === "dogr" ? "po dogrywce" : "po rzutach karnych" } : {}),
    ...(!fut && mb?.karne ? { karne: `${mb.karne[0]}:${mb.karne[1]}` } : {}),
    sedziowie: sedz, druzyny: druz, strzelcy: [...strzOsob, ...(mb?.strzelcy ?? [])], skladyBiezace: !zap,
  };
}

export interface WierszFairPlayFP { poz: number; i: number; nazwa: string; mecze: number; zolte: number; czerwone: number; pkt: number }
/** P128: klasyfikacja Fair Play drużyn ligi — suma kartek z rozegranych meczów (L.wyniki; walkower po proteście — kartki z boiska, walkower
 *  bez gry — bez kartek) przez punktyFairPlay (MODEL: żółta 1, czerwona 3). Regulaminy (FE art. 18, art. 5.2) nie podają kolejności
 *  klasyfikacji — MODEL: mniej punktów wyżej, potem mniej czerwonych, potem więcej meczów, potem nazwa. Tylko informacja: tabela ligi
 *  (liga.tabelaFP) z tego nie korzysta. */
export function fairPlayLigiFP(L: LigaFP): WierszFairPlayFP[] {
  const t = L.druzyny.map((d, i) => ({ poz: 0, i, nazwa: d.nazwa, mecze: 0, zolte: 0, czerwone: 0, pkt: 0 }));
  for (const m of L.wyniki.flatMap((k) => k ?? [])) {
    const mb = m.wo ? m.wo.boisko : m; if (!mb) continue;
    for (const [j, i] of [m.a, m.b].entries()) { const w = t[i]; if (!w) continue; w.mecze++; w.zolte += mb.zolte?.[j] ?? 0; w.czerwone += mb.czerw?.[j] ?? 0; }
  }
  for (const w of t) w.pkt = punktyFairPlay(w.zolte, w.czerwone);
  return t.sort((x, y) => x.pkt - y.pkt || x.czerwone - y.czerwone || y.mecze - x.mecze || x.nazwa.localeCompare(y.nazwa, "pl")).map((w, k) => ({ ...w, poz: k + 1 }));
}
