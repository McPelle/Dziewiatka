// Prawdziwe stroje kadr rywali (2026) dla generatora reprezentacji: rejestruje dostawcę w generatorReprezentacji
// (rejestrujStrojeRywali → strojeRywala/kompletNaMecz — kontrast z Polską). Dane (data/reprezentacje-zagraniczne/stroje.ts)
// wczytywane LENIWIE przy pierwszym imporcie; zanim dojdą, generator używa zapasu z barw flagi (jak dotąd).
// Komplety bramkarskie rywali: prawdziwe w data/reprezentacje-zagraniczne/bramkarskie, brakujące generowane w UI (ui/reprezentacje/strojeReprezentacji.bramkarzeZ).
// Trzeci komplet z pola: z en.wikipedii / innych wersji (trzeci_stroj.py), a bez źródła — rezerwowy gry z barw flagi (buduj.py).
import type { KompletEuro } from "../../data/kluby-europejskie/typy";
import type { KatZ } from "../../data/reprezentacje-zagraniczne/typy";
import { rejestrujStrojeRywali, type StrojRywala, type StrojeRywala } from "../generatorReprezentacji/stroje";
import { kompletDoGry } from "../klubyEuropejskieRealne";
import { uzupelnijDo3 } from "./komplety3";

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
  const wl = kat !== "A" ? dane[kraj]?.[kat as KatZ] : undefined, a = dane[kraj]?.A ?? [];
  // młodzieżówka z niepełnymi własnymi kompletami → brakujące z kadry A (rozróżnialne) albo rezerwowy (komplety3.ts); każda kadra ma 3
  const k = wl?.length ? uzupelnijDo3(kraj, wl, a) : a;
  if (!k?.length) return null;
  return { dom: naStroj(k[0]), wyj: k[1] ? naStroj(k[1]) : undefined, trzeci: k[2] ? naStroj(k[2]) : undefined,
    zrodla: ["https://en.wikipedia.org (sekcje strojów reprezentacji, szablon Football kit)"] };
}

rejestrujStrojeRywali(strojeRywalaZ);
void wczytajStrojeRywali();
