// 2.1.24 (audyt próśb gracza): spiker zawodów w pełnym zakresie S1–S8 także nad nową sceną MeczGrany3D.
// NIE nowy spiker — te same kwestie (engine/spiker) i ta sama ścieżka głosu i napisów (ui/spiker/powiedzSpiker, NapisySpikera)
// co w starej scenie Mecz3D.tsx (blok „spiker zawodów”): powitanie, przerwa, zapowiedź oprawy, doping, frekwencja, zmiany,
// komunikaty porządkowe (race, zadymy, wtargnięcia — skutki z przepisów: engine/spiker/bezpieczenstwo), doliczony czas, koniec
// (zbiórka i pożegnanie). Zdarzenia czytane wyłącznie ze stanu meczu (m), więc hak nie zależy od sceny 3D.
// Wyjątek: wykonawców serii karnych stara scena brała z animacji (kto podchodzi do piłki) — tu z kolejki silnika (m.karne.wykD/wykG):
// następny wykonawca tą samą regułą kolejności co krokKarnych w engine/meczNaZywo, zapowiedziany przed strzałem.
import { useEffect, useRef } from "react";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import {
  komunikatyBezpieczenstwa, poKroku2, kwestieDoliczonego, kwestieFrekwencji, kwestiePozegnania, kwestiePrzedmeczoweZycie, kwestiePrzerwy,
  kwestieZbiorki, kwestieOprawy, minutaDopingu, kwestieDopingu, kwestieZmiany, spikerKarny, spikerMeczu, spikerPrzerwa, type KwestiaSpikera,
} from "../../engine/spiker";
import { powiedzSpiker } from "./glosSpikera";

export interface OpcjeSpikeraZawodow {
  /** spiker włączony (ustawienie gracza / nagranie bez spikera) */
  wlaczony: boolean;
  /** widzowie na obiekcie (0 lub mecz przy pustych trybunach → brak spikera, jak w Mecz3D) */
  widzowie: number;
  /** tempo meczu — spiker tylko przy normalnym tempie (≤ 2×), jak w Mecz3D */
  tempo: () => number;
  /** duży stadion z sektorem gości (pożegnanie: „kibice gości proszeni są…”) */
  duzySektorGosci?: boolean;
  /** powitanie i składy mówi przedmecz nowej sceny (sesja 3: realizm3d/powitanieSpikera) — tu pominięte, bez dwóch powitań */
  bezPowitania?: boolean;
}

export interface StanSpikeraZawodow { powitanie: boolean; przerwa: boolean; frek: boolean; koniec: boolean; piro: number; oprawy: Set<string>; doping: boolean; zmiany: number; inc: number; dolicz: number; karny: string }

/** Stan startowy: to, co już minęło (wczytanie w trakcie meczu), nie jest ogłaszane drugi raz — jak w Mecz3D (spk). */
export function stanSpikeraZawodow(s: StanGry, m: MeczLive): StanSpikeraZawodow {
  const dop = (() => { try { return minutaDopingu(s, m); } catch { return 999; } })();
  return { powitanie: m.min > 0 || m.polowa > 1, przerwa: m.polowa > 1 || !!m.koniec, frek: m.polowa > 2 || (m.polowa === 2 && m.min >= 70), koniec: !!m.koniec, piro: 0,
    oprawy: new Set(), doping: m.polowa > 2 || (m.polowa === 2 && m.min >= dop), zmiany: m.zmianyLog?.length ?? 0, inc: m.incydenty?.length ?? 0,
    dolicz: m.polowa === 1 && m.min >= 46 ? 1 : m.polowa === 2 && m.min >= 91 ? 2 : m.polowa > 2 ? 2 : 0, karny: "" };
}

/** Jeden krok (po każdej zmianie stanu meczu): kwestie do powiedzenia teraz i z opóźnieniem (ms) — reguły z bloku spikera Mecz3D. */
export function krokSpikeraZawodow(s: StanGry, m: MeczLive, spk: StanSpikeraZawodow, o: { widzowie: number; duzySektorGosci?: boolean; jezyk?: string; wolontariusz?: boolean; bezPowitania?: boolean }): { po: number; kw: KwestiaSpikera[] }[] {
  const out: { po: number; kw: KwestiaSpikera[] }[] = [];
  const mow = (kw: KwestiaSpikera[], po = 0) => { if (kw.length) out.push({ po, kw }); };
  const mowSpiker = (t: string, po: number, emocje = 0.3) => { if (t && !o.jezyk) mow([{ kto: "spiker", tekst: t, emocje, po: 0 }], po); }; // dawne polskie teksty — nie za granicą
  if (!spk.powitanie) { spk.powitanie = true; if (m.min === 0 && m.polowa === 1 && !o.bezPowitania) mow(kwestiePrzedmeczoweZycie(s, m, { odzew: o.widzowie > 0 }), 1500); }
  if (!spk.przerwa && m.wazne?.typ === "przerwa") { spk.przerwa = true; mowSpiker(spikerPrzerwa(s, m), 4000); if (m.polowa <= 2) mow(kwestiePrzerwy(s, m), 9000); }
  for (const p of m.oprawyPlan ?? []) { const kl = `${p.min}|${p.sektor}|${p.o.id}`; if (p.min === m.min && !spk.oprawy.has(kl)) { spk.oprawy.add(kl); mow(kwestieOprawy(s, m, p)); } }
  if (!spk.doping && m.polowa === 2 && m.min === minutaDopingu(s, m)) { spk.doping = true; mow(kwestieDopingu(s, m)); }
  if (!spk.frek && m.polowa === 2 && m.min >= 70) { spk.frek = true; mow(kwestieFrekwencji(s, m, m.bezp?.widzowie ?? o.widzowie)); }
  while (spk.zmiany < (m.zmianyLog?.length ?? 0)) { const x = m.zmianyLog[spk.zmiany++]; const nrZ = spk.zmiany; mow(kwestieZmiany(s, m, x.klubId, x.schodzi, x.wchodzi, nrZ), 1500 + (nrZ % 3) * 6000); }
  while (spk.inc < (m.incydenty?.length ?? 0)) {
    const inc = m.incydenty![spk.inc++];
    if (spk.piro < 4) { const nr = spk.piro++; // komunikat porządkowy — skutki tylko z przepisów (engine/spiker/bezpieczenstwo)
      const kb = komunikatyBezpieczenstwa(s, { jezyk: o.jezyk, typ: inc.typ, opanowany: inc.opanowany, dyskryminacja: inc.dyskryminacja, poKroku2: poKroku2(m.incydenty ?? [], inc), sektor: inc.sektor, zamaskowani: inc.typ === "race", poziom: m.poziom, puchar: m.puchar, klucz: `${m.dom.klubId}|${m.gosc.klubId}|${inc.min}`, wolontariusz: o.wolontariusz, nr });
      mow(kb.teksty.map((t, i) => ({ kto: "spiker" as const, tekst: t, emocje: 0.1, po: i ? 600 : 0, ...(kb.jezyk ? { jezyk: kb.jezyk, pl: kb.pl?.[i] } : {}) })), 2500); }
  }
  if (m.karne && !m.karne.zwyciezca && !m.koniec) { const k = m.karne; // seria karnych: następny wykonawca (reguła kolejki z krokKarnych)
    const kolejD = (k.pierwszy ?? "dom") === "dom" ? k.d.length <= k.g.length : k.d.length < k.g.length;
    const lista = kolejD ? k.wykD : k.wykG, wid = lista[(kolejD ? k.d : k.g).length % Math.max(1, lista.length)], nrK = k.d.length + k.g.length, kl = `${nrK}|${wid}`;
    if (wid && spk.karny !== kl) { spk.karny = kl; mowSpiker(spikerKarny(s, m, wid, nrK), 0, 0.5); } }
  const klDol = m.polowa === 1 && m.min >= 46 ? 1 : m.polowa === 2 && m.min >= 91 ? 2 : 0;
  if (klDol && klDol !== spk.dolicz && !m.koniec) { spk.dolicz = klDol; mow(kwestieDoliczonego(s, m, m.dolicz[klDol - 1], klDol)); }
  if (!spk.koniec && m.koniec) { spk.koniec = true; const kr: [number, number] | undefined = m.karne ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] : undefined;
    mow([...kwestieZbiorki(s, m, 2), ...kwestiePozegnania(s, m, { sektorGosci: (m.sektorGosci ?? 0) > 0 && !!o.duzySektorGosci, karne: kr })], 5000); }
  return out;
}

export function useSpikerZawodow(s: StanGry, m: MeczLive, o: OpcjeSpikeraZawodow) {
  const opc = useRef(o); opc.current = o;
  const timery = useRef<ReturnType<typeof setTimeout>[]>([]);
  const st = useRef<StanSpikeraZawodow | null>(null);
  const os = useRef<ReturnType<typeof spikerMeczu> | undefined | null>(null);
  if (st.current === null) st.current = stanSpikeraZawodow(s, m);
  if (os.current === null) os.current = (() => { try { return spikerMeczu(s, m); } catch { return undefined; } })();
  useEffect(() => () => { for (const t of timery.current) clearTimeout(t); timery.current = []; }, []);
  useEffect(() => {
    const sp = os.current ?? undefined, O = opc.current, T = timery.current;
    const wolno = () => opc.current.tempo() <= 2 && opc.current.wlaczony;
    let plan: { po: number; kw: KwestiaSpikera[] }[] = [];
    try { plan = krokSpikeraZawodow(s, m, st.current!, { widzowie: O.widzowie, duzySektorGosci: O.duzySektorGosci, jezyk: sp?.jezyk, wolontariusz: sp?.wolontariusz, bezPowitania: O.bezPowitania }); } catch { /* bez spikera — mecz trwa */ }
    if (!O.wlaczony || O.widzowie <= 0 || !sp) return; // stan kroku i tak idzie dalej (bez zaległych zapowiedzi po włączeniu)
    const mowKw = (kw: KwestiaSpikera[]) => { if (wolno()) powiedzSpiker(sp, kw, { wolno, timery: T }); };
    for (const p of plan) { if (p.po > 0) T.push(setTimeout(() => mowKw(p.kw), p.po)); else mowKw(p.kw); }
  });
}
