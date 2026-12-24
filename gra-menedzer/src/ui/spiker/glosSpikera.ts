// Spiker stadionowy (2.1.18) — mówienie kwestii spikera (engine/spiker/przebieg) po kolei: głos roli „spiker” (generator głosów:
// nagłośnienie z pogłosem stadionu — inna akustyka niż studio komentatorów), osoba spikera (DNA, płeć, wiek, region) i jego stałe
// przesunięcie tonu/tempa; odzew trybun chórem kibiców. API mowy tylko używane (ui/three/glos → mow). Napisy — szyna dla NapisySpikera.
import type { KwestiaSpikera, SpikerKlubu } from "../../engine/spiker";
import { mow } from "../three/glos";
import { tekstZAliasami } from "../../data/aliasyNazwKlubow";

export interface LiniaSpikera { kto: "spiker" | "kibice"; tekst: string; autor: string; id: number; /** S7: polskie tłumaczenie (napisy) */ pl?: string }
const sluchacze = new Set<(l: LiniaSpikera) => void>();
export const sluchajSpikera = (f: (l: LiniaSpikera) => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };
let nr = 0;
/** Szacowany czas kwestii (ms) — tempo spikera jest wolne i dobitne. */
export const czasKwestii = (k: KwestiaSpikera) => Math.max(900, k.tekst.length * (k.kto === "kibice" ? 70 : 85));

/** Parametry głosu spikera dla mow(): ta sama osoba przy każdym meczu na tym stadionie. */
export const opcjeGlosuSpikera = (sp: SpikerKlubu, emocje: number) => ({ kto: sp.kto, dna: sp.dna, plec: sp.plec, wiek: sp.wiek, region: sp.region, emocje: Math.max(-1, Math.min(1, emocje * (0.6 + sp.cechy.temperament / 50) * (sp.mlodziez ? 0.5 : 1))), naglosnienie: sp.naglosnienie, intonacja: sp.glos });

/** Kwestia spikera do napisu i głosu: nazwy klubów jak na ekranie (aliasy, data/aliasyNazwKlubow). Kwestie powstają na bieżąco
 *  (engine/spiker), nie trafiają do zapisu — podmiana tylko tutaj, w jednym miejscu dla napisów i mowy. */
export const kwestiaNaEkran = (k: KwestiaSpikera): KwestiaSpikera => ({ ...k, tekst: tekstZAliasami(k.tekst), ...(k.pl ? { pl: tekstZAliasami(k.pl) } : {}) });

/** Mówi kwestie po kolei (z pauzami), zwraca funkcję przerwania. `wolno()` — sprawdzane przed każdą kwestią (tempo, aktywność). */
export function powiedzSpiker(sp: SpikerKlubu, kwestie: KwestiaSpikera[], o: { wolno?: () => boolean; timery?: ReturnType<typeof setTimeout>[] } = {}): () => void {
  let stop = false; let t = 0; const moje: ReturnType<typeof setTimeout>[] = [];
  const autor = sp.wolontariusz ? `${sp.imie} ${sp.nazwisko} (megafon)` : `${sp.imie} ${sp.nazwisko}`;
  for (const k0 of kwestie) {
    if (!k0.tekst) continue;
    const k = kwestiaNaEkran(k0);
    t += k.po;
    const h = setTimeout(() => {
      if (stop || (o.wolno && !o.wolno())) return;
      try { if (k.kto === "kibice") mow(k.tekst, "kibice", { kto: "kibice-trybuna", plec: "M", emocje: 1 }); else mow(k.tekst, "spiker", { ...opcjeGlosuSpikera(sp, k.emocje), ...(k.jezyk && !k.jezyk.startsWith("pl") ? { jezyk: k.jezyk } : {}) }); } catch { /* bez głosu */ }
      const l: LiniaSpikera = { kto: k.kto, tekst: k.tekst, autor: k.kto === "kibice" ? "Trybuny" : autor, id: ++nr, ...(k.pl ? { pl: k.pl } : {}) };
      sluchacze.forEach((f) => { try { f(l); } catch { /* */ } });
    }, t);
    moje.push(h); o.timery?.push(h);
    t += czasKwestii(k);
  }
  return () => { stop = true; moje.forEach(clearTimeout); };
}
