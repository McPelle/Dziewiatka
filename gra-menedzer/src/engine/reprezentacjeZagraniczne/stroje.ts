// Prawdziwe stroje kadr rywali (2026) dla generatora reprezentacji: rejestruje dostawcę w generatorReprezentacji
// (rejestrujStrojeRywali → strojeRywala/kompletNaMecz — kontrast z Polską). Dane (data/reprezentacje-zagraniczne/stroje.ts)
// wczytywane LENIWIE przy pierwszym imporcie; zanim dojdą, generator używa zapasu z barw flagi (jak dotąd).
// Komplety bramkarskie rywali: brak publicznego źródła → nie podajemy (generator wybiera bramkarza Polski z kontrastu z polem).
import type { KompletEuro } from "../../data/kluby-europejskie/typy";
import type { KatZ } from "../../data/reprezentacje-zagraniczne/typy";
import { rejestrujStrojeRywali, type StrojRywala, type StrojeRywala } from "../generatorReprezentacji/stroje";
import { kompletDoGry } from "../klubyEuropejskieRealne";

let dane: Record<string, Partial<Record<KatZ, KompletEuro[]>>> | null = null;
let wczytywanie: Promise<void> | null = null;
/** Wczytuje spis strojów (raz). */
export function wczytajStrojeRywali(): Promise<void> {
  return (wczytywanie ??= import("../../data/reprezentacje-zagraniczne/stroje").then((m) => { dane = m.STROJE_RYWALI; }).catch(() => { wczytywanie = null; }));
}

const naStroj = (c: KompletEuro): StrojRywala => { const k = kompletDoGry(c, ""); return { baza: k.baza, spodenki: k.spodenki, getry: k.getry, dodatek: k.dodatek, wzor: k.wzor }; };

/** Stroje kraju w kategorii (brak własnych młodzieżówki → kadra A); null = brak danych (jeszcze nie wczytane albo brak w źródle). */
export function strojeRywalaZ(kraj: string, kat: string): StrojeRywala | null {
  if (!dane) { void wczytajStrojeRywali(); return null; }
  const k = dane[kraj]?.[kat as KatZ] ?? dane[kraj]?.A;
  if (!k?.length) return null;
  return { dom: naStroj(k[0]), wyj: k[1] ? naStroj(k[1]) : undefined, trzeci: k[2] ? naStroj(k[2]) : undefined,
    zrodla: ["https://en.wikipedia.org (sekcje strojów reprezentacji, szablon Football kit)"] };
}

rejestrujStrojeRywali(strojeRywalaZ);
void wczytajStrojeRywali();
