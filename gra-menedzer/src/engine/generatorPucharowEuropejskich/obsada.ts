// Obsada sezonu: ranking federacji → lista dostępu → drużyny każdej federacji (2026/27 — prawdziwa obsada; później —
// symulowane tabele lig zagranicznych z siły klubów) + polskie drużyny z tabeli Ekstraklasy gry i zdobywca STS Pucharu Polski.
// Bez StanGry: polską obsadę podaje gra.ts (generatorPucharow — zdobywcaPP, tabelePoprzednie; licencja UEFA).
import { klubyEuropejskie, OBSADA_2026, OBROCY_2026, type KlubEuropejski } from "../../data/kluby-europejskie";
import { przydzielFederacji, type KandydatFederacji } from "./dostep";
import { normalny, rng } from "./los";
import type { WejscieSezonu } from "./symulacja";
import type { HistoriaUefa, Przydzial, SezonUefa, Uczestnik } from "./typy";
import { KRAJE, federacjeEPS, kryteriaRownegoWsp, punktyPolskiegoKlubu, rankingDlaSezonu, wspKlubu } from "./wspolczynniki";

export interface PolskiKandydat extends KandydatFederacji { sila: number; idGry: string }
export interface ObsadaPolski { tabela: PolskiKandydat[]; zdobywcaPP?: PolskiKandydat; bezLicencji?: string[] }

let _poKraju: Map<string, KlubEuropejski[]> | null = null;
export function klubyKraju(kod: string): KlubEuropejski[] {
  if (!_poKraju) { _poKraju = new Map(); for (const k of klubyEuropejskie()) { const l = _poKraju.get(k.kraj) ?? []; l.push(k); _poKraju.set(k.kraj, l); } }
  return _poKraju.get(kod) ?? [];
}
export const klubPoId = (() => { let m: Map<string, KlubEuropejski> | null = null; return (id: string) => { if (!m) m = new Map(klubyEuropejskie().map((k) => [k.id, k])); return m.get(id); }; })();
const klubPoNazwie = (() => { let m: Map<string, KlubEuropejski> | null = null; return (n: string) => { if (!m) m = new Map(klubyEuropejskie().map((k) => [k.nazwa, k])); return m.get(n); }; })();

/** Siła klubu zagranicznego w sezonie: siła bazowa + wahanie sezonowe (deterministyczne). */
export function silaSezonu(k: KlubEuropejski, rok: number): number {
  if (rok === 2026) return k.sila;
  return Math.round((k.sila + normalny(rng("sila", k.id, rok)) * 2) * 10) / 10;
}
/** Kluby z rankingu UEFA, które już nie istnieją (punkty w rankingu zostają, ale do pucharów nie wejdą): SC Dnipro-1 — rozwiązany w 2024 (licencja cofnięta). */
const ROZWIAZANE = new Set(["UKR-sc-dnipro-1"]);
/** Symulowana tabela ligi zagranicznej (kolejność) i zdobywca pucharu. */
function tabelaZagraniczna(kod: string, rok: number): { tabela: KlubEuropejski[]; puchar?: KlubEuropejski } {
  const r = rng("liga", kod, rok);
  const kl = klubyKraju(kod).filter((k) => !ROZWIAZANE.has(k.id)).map((k) => ({ k, w: silaSezonu(k, rok) + normalny(r) * 4 })).sort((a, b) => b.w - a.w).map((x) => x.k);
  const kand = kl.slice(0, 8); let suma = 0; const wagi = kand.map((k) => (suma += Math.exp(k.sila / 7)));
  const x = r() * suma; const puchar = kand[wagi.findIndex((w) => w >= x)] ?? kand[0];
  return { tabela: kl, puchar };
}

/** Wejście sezonu dla symulacji: ranking, obrońcy, uczestnicy z miejscami startowymi; `przydzialPL` — polskie drużyny. */
export function obsadaSezonu(rok: number, ziarno: number, h: HistoriaUefa | undefined, pl: ObsadaPolski): { wejscie: WejscieSezonu; przydzialPL: Przydzial[] } {
  const rank = rankingDlaSezonu(h, rok);
  const eps = new Set(federacjeEPS(h, rok));
  const obroncyNazwy = rok === 2026 ? OBROCY_2026 : undefined;
  const obroncy: SezonUefa["obroncy"] = {};
  const zw = h?.zwyciezcy[rok - 1];
  for (const r of ["LM", "LE", "LK"] as const) {
    const k = obroncyNazwy ? klubPoNazwie(obroncyNazwy[r])?.id : zw?.[r];
    if (k) obroncy[r] = k;
  }
  const obroncyKlucze = new Set(Object.values(obroncy).filter(Boolean) as string[]);
  const uczestnicy: Uczestnik[] = [];
  let przydzialPL: Przydzial[] = [];
  const polskaPoKluczu = new Map([...pl.tabela, ...(pl.zdobywcaPP ? [pl.zdobywcaPP] : [])].map((x) => [x.k, x]));
  const dodaj = (k: string, nazwa: string, kraj: string, sila: number, opis: string, start: Uczestnik["start"], mistrz: boolean, idGry?: string) => {
    const pkt = kraj === "POL" ? punktyPolskiegoKlubu(nazwa) : klubPoId(k)?.punkty;
    uczestnicy.push({ k, nazwa, kraj, sila, wsp: wspKlubu(h, k, kraj, rok, pkt), tb: kryteriaRownegoWsp(h, k, kraj, rok, pkt), opis, start, ...(mistrz ? { mistrz } : {}), ...(idGry ? { idGry } : {}) });
  };
  rank.kolejnosc.forEach((kod, i) => {
    const n = i + 1; const kraj = KRAJE[kod]; if (!kraj || kraj.zawieszony) return;
    const obrTu = new Set([...obroncyKlucze].filter((k) => (k.startsWith("pl:") ? "POL" : klubPoId(k)?.kraj) === kod));
    if (kod === "POL") {
      const wyn = przydzielFederacji(n, pl.tabela, pl.zdobywcaPP, { eps: eps.has(kod), obroncy: obrTu });
      przydzialPL = wyn;
      for (const w of wyn) { const p = polskaPoKluczu.get(w.k)!; dodaj(w.k, w.nazwa, "POL", p.sila, w.opis, { r: w.r, e: w.e }, w.poz === 1, p.idGry); }
      return;
    }
    let tabela: KlubEuropejski[], puchar: KlubEuropejski | undefined;
    const sim = tabelaZagraniczna(kod, rok);
    const real = rok === 2026 ? OBSADA_2026[kod] : undefined;
    if (real) {
      const glowa = real.liga.map(klubPoNazwie).filter((x): x is KlubEuropejski => !!x);
      tabela = [...glowa, ...sim.tabela.filter((k) => !glowa.includes(k))];
      puchar = real.puchar ? klubPoNazwie(real.puchar) : undefined;
    } else { tabela = sim.tabela; puchar = sim.puchar; }
    const kand = (k: KlubEuropejski): KandydatFederacji => ({ k: k.id, nazwa: k.nazwa });
    const wyn = przydzielFederacji(n, tabela.map(kand), puchar ? kand(puchar) : undefined, { eps: eps.has(kod), bezLigi: kraj.bezLigi, obroncy: obrTu });
    for (const w of wyn) { const k = klubPoId(w.k)!; dodaj(w.k, w.nazwa, kod, silaSezonu(k, rok), w.opis, { r: w.r, e: w.e }, w.poz === 1); }
  });
  // obrońcy tytułów: LM i LE → faza ligowa LM, LK → faza ligowa LE
  for (const [r, k] of Object.entries(obroncy) as ["LM" | "LE" | "LK", string][]) {
    if (uczestnicy.some((u) => u.k === k)) continue;
    const start = { r: r === "LK" ? "LE" : "LM", e: "LP" } as const;
    const opis = `obrońca tytułu ${r === "LM" ? "Ligi Mistrzów" : r === "LE" ? "Ligi Europy" : "Ligi Konferencji"}`;
    if (k.startsWith("pl:")) { const p = polskaPoKluczu.get(k); if (p) { dodaj(k, p.nazwa, "POL", p.sila, opis, start, false, p.idGry); przydzialPL.push({ k, nazwa: p.nazwa, poz: 1, r: start.r, e: start.e, opis }); } continue; }
    const kl = klubPoId(k); if (kl) dodaj(k, kl.nazwa, kl.kraj, silaSezonu(kl, rok), opis, start, false);
  }
  return { wejscie: { rok, ziarno, ranking: rank.kolejnosc, rankingZrodlo: rank.zrodlo, obroncy, uczestnicy }, przydzialPL };
}
