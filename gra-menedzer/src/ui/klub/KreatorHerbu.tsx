// Kreator herbu i klubu (2.0.0) — LUSTRO ui/zawodnik/KreatorWygladu.tsx. JEDEN komponent dla obu trybów:
//  • kariera menedżera: „Własny klub” (NowaGra → KreatorKlubu),
//  • kariera zawodnika: „Zacznij w swoim klubie” (KreatorZawodnika → KreatorKlubu).
// Stan (useKreatorKlubu ↔ useKreatorWygladu), wybór herbu (WyborHerbu ↔ WyborTwarzy) i edytor (EdytorKlubu ↔ EdytorWygladu)
// liczą się w engine/tworzenieKlubu.ts (propozycjeHerbow, walidujKlub, projektKlubu) — ten sam model danych i walidacja.
import { useEffect, useMemo, useState } from "react";
import type { StanGry } from "../../engine/types";
import { PALETA, WZORY_HERBU_KR, SYMBOLE_HERBU, propozycjeHerbow, wartosciBazoweKlubu } from "../../engine/tworzenieKlubu";
import { HerbGenerowany } from "../HerbGen";
import { SiatkaPropozycji } from "../kreator/Ramka";

export interface StanKreatoraKlubu {
  herby: number[]; dna: number | null; setDna: (d: number | null) => void; dnaW: number | null;
  baza: Record<string, number>; v: Record<string, number>; setV: (v: Record<string, number>) => void; inneHerby: () => void;
}

/** Stan kreatora klubu (lustro useKreatorWygladu). `rywale` — liczba klubów do wyboru rywala (indeks = „brak”). */
export function useKreatorKlubu(o: { sw: StanGry; ziarno: string; poziom: number; ligaKluby: string[]; rywale: number; aktywny?: boolean; dnaStart?: number; vStart?: Record<string, number> }): StanKreatoraKlubu {
  const [los, setLos] = useState(1);
  const [dna, setDna] = useState<number | null>(o.dnaStart ?? null);
  const [w, setW] = useState<Record<string, number>>({});
  const herby = useMemo(() => (o.aktywny !== false ? propozycjeHerbow(o.sw, 6, `${o.ziarno}|${los}`, o.poziom, o.ligaKluby) : []), [o.sw, los, o.aktywny !== false, o.poziom]); // eslint-disable-line react-hooks/exhaustive-deps
  const dnaW = dna ?? herby[0] ?? null;
  const baza = useMemo(() => (dnaW != null ? wartosciBazoweKlubu(dnaW, o.poziom, o.rywale) : {}), [dnaW, o.poziom, o.rywale]);
  useEffect(() => {
    // zmiana DNA = nowy herb, barwy i stroje; decyzje „zarządcze” (stadion, tożsamość, zarząd) zostają jak u zawodnika wzrost
    setW((stare) => {
      const zostaw = stare.__dna != null ? Object.fromEntries(Object.entries(stare).filter(([k]) => ZOSTAJE.has(k))) : {};
      return { ...baza, ...(dnaW === o.dnaStart ? o.vStart ?? {} : {}), ...zostaw, ...(stare.__dna === dnaW ? stare : {}), __dna: dnaW ?? 0 };
    });
  }, [dnaW, baza]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = useMemo(() => { const { __dna: _d, ...r } = w; return r; }, [w]);
  return { herby, dna, setDna, dnaW, baza, v, setV: (x) => setW({ ...x, __dna: dnaW ?? 0 }), inneHerby: () => { setLos((x) => x + 1); setDna(o.dnaStart ?? null); } };
}
const ZOSTAJE = new Set(["pojemnosc", "trybuny", "zadaszenie", "murawa", "oswietlenie", "boisko", "maskotka", "hymn", "filozofia", "tradycja", "rywal", "wlasciciel", "budzet", "akademia"]);

/** Siatka propozycji herbów (unikalne w lidze DNA: herb + barwy) — lustro WyborTwarzy. */
export function WyborHerbu({ k, nazwa, rok, poziom }: { k: StanKreatoraKlubu; nazwa: string; rok: number; poziom: number }) {
  return (
    <SiatkaPropozycji elementy={k.herby} wybrany={k.dnaW} na={k.setDna} etykieta={(_d, i) => `Herb ${i + 1}`}
      render={(d) => { const b = wartosciBazoweKlubu(d, poziom); return <HerbGenerowany nazwa={nazwa.trim() || "Nowy Klub"} tlo={PALETA[b.kolor1]} akcent={PALETA[b.kolor2]} rok={rok} rozmiar={84} projekt={{ kolo: b.ksztalt === 1, wzor: WZORY_HERBU_KR[b.wzor], symbol: SYMBOLE_HERBU[b.symbol] || undefined }} />; }}
      podpis={() => null} />
  );
}
