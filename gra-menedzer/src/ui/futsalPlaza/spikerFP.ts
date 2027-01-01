// 2.1.23 (spiker FP) — spiker meczu 3D hali i plaży przez WSPÓLNY moduł spikera 11 × 11: kwestie z engine/spiker (meczFP — osoba,
// zwroty, repertuar i podpis tego samego generatora), głos i napisy z ui/spiker (powiedzSpiker → mow(„spiker”) z nagłośnieniem;
// pogłos obiektu ustawia dzwiekMeczu: w hali akustyka prawdziwej hali — stadionFP.akustyka → ustawPoglosObiektu, na plaży plener).
// Zasady jak w Mecz3D: spiker tylko przy widzach na trybunach, gole tylko gospodarzy, wszystko przerywane przy zamknięciu sceny.
// Kolejka bloków: kolejny blok zaczyna się po poprzednim (scena gra minuty szybciej niż spiker mówi); blok, który musiałby czekać
// dłużej niż MAKS_CZEKANIA, przepada — poza golem (MODEL tempa).
import type { StanGry } from "../../engine/types";
import { kwestieKoncaFP, kwestieMinutyFP, kwestiePrzedmeczoweFP, spikerMeczuFP, type KwestiaSpikera, type MeczSpikeraFP, type MinutaSpikeraFP } from "../../engine/spiker";
import { czasKwestii, powiedzSpiker } from "../spiker";

const MAKS_CZEKANIA = 20000;
/** Czas bloku kwestii (ms): pauzy i szacowany czas mowy — jak powiedzSpiker. */
export const czasBlokuFP = (kw: KwestiaSpikera[]) => kw.reduce((t, k) => t + k.po + czasKwestii(k), 0);

/** Spiker sceny meczu hali / plaży: start (przedmeczowe), minuta (z MinutaSpikeraFP silnika), koniec (zwraca czas pożegnania w ms), stop. */
export function spikerScenyFP(s: StanGry, M: MeczSpikeraFP, o: { wolno?: () => boolean } = {}) {
  const jest = (M.widzow ?? 0) > 0; let sp: ReturnType<typeof spikerMeczuFP> | undefined;
  try { sp = spikerMeczuFP(s, M); } catch { sp = undefined; }
  const timery: ReturnType<typeof setTimeout>[] = []; const przerwij: (() => void)[] = [];
  let wolneOd = 0; const zrobione = new Set<number>(); let przed: MinutaSpikeraFP | undefined; let stop = false; const gole: KwestiaSpikera[][] = []; /* gole gospodarzy, które jeszcze nie padły w obrazie */
  const mow = (kw: KwestiaSpikera[], pilne = false): number => {
    if (stop || !jest || !sp || !kw.length || (o.wolno && !o.wolno())) return 0;
    const teraz = Date.now(), czekaj = Math.max(0, wolneOd - teraz); if (czekaj > MAKS_CZEKANIA && !pilne) return 0;
    const dl = czasBlokuFP(kw); wolneOd = teraz + czekaj + dl + 600; const os = sp;
    timery.push(setTimeout(() => { if (!stop) przerwij.push(powiedzSpiker(os, kw, { wolno: o.wolno, timery })); }, czekaj));
    return czekaj + dl;
  };
  return {
    osoba: sp,
    /** Gol w scenie 3D: spiker ogłasza tylko gole gospodarzy. */ gol: (strona: string) => { if (strona === "dom") { const b = gole.shift(); if (b) mow(b, true); } },
    start: () => { stop = false; try { mow(kwestiePrzedmeczoweFP(s, M, { odzew: jest }), true); } catch { /* bez spikera */ } },
    minuta: (min: number, w: MinutaSpikeraFP) => {
      if (zrobione.has(min)) return; zrobione.add(min);
      try { let kw = kwestieMinutyFP(s, M, min, w, przed); { const st = (q: KwestiaSpikera) => /^Stan meczu/.test(q.tekst), k = kw.map(st).lastIndexOf(true); if (k >= 0) { const p = /^Koniec /.test(kw[0].tekst) ? 1 : 0; let b: KwestiaSpikera[] = []; for (const q of kw.slice(p, k + 1)) { b.push(q); if (st(q)) { gole.push(b); b = []; } } kw = [...kw.slice(0, p), ...kw.slice(k + 1)]; } } mow(kw, kw.some((k) => k.kto === "kibice" || /^Stan meczu/.test(k.tekst))); } catch { /* bez spikera */ }
      przed = w;
    },
    koniec: (): number => { try { return mow(kwestieKoncaFP(s, M), true); } catch { return 0; } },
    stop: () => { stop = true; timery.forEach(clearTimeout); przerwij.forEach((f) => f()); },
  };
}
