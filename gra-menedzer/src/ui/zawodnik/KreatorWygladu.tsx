// Kreator wyglądu zawodnika — JEDEN komponent dla obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md):
//  • kariera zawodnika: kroki „Twarz” i „Wygląd” kreatora (ui/zawodnik/KreatorZawodnika.tsx),
//  • kariera menedżera: zakładka „Wygląd” kreatora/edytora zawodnika (ui/EdytorZawodnika.tsx — „Stwórz zawodnika” w składzie,
//    edycja z profilu, zawodnicy tworzeni w kreatorze klubu).
// Stan (useKreatorWygladu), wybór twarzy (WyborTwarzy) i edytor od głowy do stóp (EdytorWygladu) są wspólne; zapis idzie
// przez engine/tworzenieZawodnika.ts (propozycjeTwarzy, walidujWyglad, nadajWyglad) — ten sam model danych i walidacja.
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Klub, PozycjaSzczegolowa, StanGry } from "../../engine/types";
import { migrujWyglad, type WygladOsoby } from "../../engine/wygladOsoby";
import type { NapisKoszulki } from "../../engine/napisKoszulki";
import { propozycjeTwarzy } from "../../engine/tworzenieZawodnika";
import { Twarz } from "../Twarz";
import { K, st } from "../styl";
import { KOL, ODST, PROM } from "../ds/tokeny";
import { EdytorWygladu } from "./EdytorWygladu";
import { SiatkaPropozycji } from "../kreator/Ramka"; // wspólna rama kreatorów (twarze zawodnika / herby klubu)
import { tylkoZmiany, wartosciBazowe, type ZakladkaWygladu } from "./wygladSchemat";
import { PrzyciskSkanera } from "../skaner/PrzyciskSkanera";
import type { RolaOsoby } from "../three/twarzParametry";

export interface StanKreatoraWygladu {
  twarze: number[]; dna: number | null; setDna: (d: number | null) => void; dnaW: number | null;
  baza: Record<string, number>; v: Record<string, number>; setV: (v: Record<string, number>) => void;
  zmiany: WygladOsoby | null; inneTwarze: () => void;
}

/** Stan kreatora wyglądu. `dnaStart`/`wygladStart` — edycja istniejącego zawodnika (jego twarz i dotychczasowe zmiany). */
export function useKreatorWygladu(o: { swiat: StanGry | null; ziarno: string; wzrost: number; /** 2.1.12: wiek postaci (baza wyglądu: zarost, tatuaż) */ wiek?: number; aktywny?: boolean; dnaStart?: number; wygladStart?: WygladOsoby }): StanKreatoraWygladu {
  const [los, setLos] = useState(1);
  const [dna, setDna] = useState<number | null>(o.dnaStart ?? null);
  const [w, setW] = useState<Record<string, number>>({});
  const twarze = useMemo(() => (o.swiat && o.aktywny !== false ? propozycjeTwarzy(o.swiat, 6, `${o.ziarno}|${los}`) : []), [o.swiat, los, o.aktywny !== false]); // eslint-disable-line react-hooks/exhaustive-deps
  const dnaW = dna ?? twarze[0] ?? null;
  const baza = useMemo(() => (dnaW != null ? wartosciBazowe(dnaW, o.wzrost, o.wiek ?? 18) : {}), [dnaW, o.wzrost, o.wiek]);
  useEffect(() => {
    setW((stare) => ({ ...baza, ...(dnaW === o.dnaStart && o.wygladStart ? migrujWyglad(o.wygladStart).v : {}), ...(stare.__dna === dnaW ? stare : {}), __dna: dnaW ?? 0 }));
  }, [dnaW]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = useMemo(() => { const { __dna: _d, ...r } = w; return r; }, [w]);
  const zmiany = dnaW != null ? tylkoZmiany(v, baza) : null;
  return {
    twarze, dna, setDna, dnaW, baza, v, setV: (x) => setW({ ...x, __dna: dnaW ?? 0 }),
    zmiany: zmiany && Object.keys(zmiany.v).length ? zmiany : null,
    inneTwarze: () => { setLos((x) => x + 1); setDna(o.dnaStart ?? null); },
  };
}

/** Siatka propozycji twarzy (unikalne DNA). `obecna` — twarz edytowanego zawodnika pokazana jako pierwsza. */
export function WyborTwarzy({ k, wiek, jersey, obecna }: { k: StanKreatoraWygladu; wiek: number; jersey: string; obecna?: number }) {
  const rola = wiek < 19 ? "junior" : "zawodnik";
  const lista = obecna != null && !k.twarze.includes(obecna) ? [obecna, ...k.twarze] : k.twarze;
  return (
    <SiatkaPropozycji elementy={lista} wybrany={k.dnaW} na={k.setDna} etykieta={(d, i) => (d === obecna ? "Obecna twarz" : `Twarz ${i + 1}`)}
      render={(d) => <Twarz seed={`kz${d}`} dna={d} rola={rola} wiek={wiek} rozmiar={92} jersey={jersey} />} podpis={(d) => (d === obecna ? "obecna" : null)} />
  );
}

/** P10 (42b): skaner twarzy już na kroku „Twarz” obu kreatorów (zawodnik w karierze zawodnika, menedżer) — ten sam przycisk i ten
 *  sam moduł (ui/skaner) co w edytorze wyglądu; wynik to wyłącznie liczby suwaków zapisane w stanie kreatora (k.setV), zdjęcie nie
 *  opuszcza urządzenia. Bez zdjęcia (albo w aplikacji natywnej — przycisk ukryty) kreator działa jak dotąd. */
export function SkanerKreatora({ k, wiek, rola }: { k: StanKreatoraWygladu; wiek: number; rola: RolaOsoby }) {
  if (k.dnaW == null) return null;
  return <PrzyciskSkanera dna={k.dnaW} wiek={wiek} rola={rola} v={{ ...k.baza, ...k.v }} baza={k.baza} onZastosuj={k.setV} />;
}

/** Edytor od głowy do stóp na stanie kreatora (ten sam w obu trybach). */
export function EdytorWygladuKreatora({ k, imie, nazwisko, pozS, wiek, wzrost, setWzrost, wzrostMin, wzrostMax, klub, jersey, zakladka, napis, setNapis, swiat, numer }: {
  k: StanKreatoraWygladu; imie: string; nazwisko: string; pozS: PozycjaSzczegolowa; wiek: number;
  wzrost: number; setWzrost: (w: number) => void; wzrostMin: number; wzrostMax: number; klub: Klub | null; jersey: string; zakladka?: ZakladkaWygladu;
  /** łatka 1.12: napis na koszulce (oba tryby — ta sama karta w zakładce „Sprzęt”) */ napis?: NapisKoszulki; setNapis?: (n: NapisKoszulki) => void;
  /** 2.1.12: świat i numer — karta zawodnika w trybie „Portret” */ swiat?: StanGry | null; numer?: number;
}) {
  if (k.dnaW == null) return null;
  return (
    <EdytorWygladu dna={k.dnaW} imie={imie} nazwisko={nazwisko} pozS={pozS} wiekStart={wiek} wzrost={wzrost} setWzrost={setWzrost} wzrostMin={wzrostMin} wzrostMax={wzrostMax}
      klub={klub} jersey={jersey} v={{ ...k.baza, ...k.v }} setV={k.setV} baza={k.baza} zakladka={zakladka} napis={napis} setNapis={setNapis} poziom={klub?.poziom} swiat={swiat} numer={numer} />
  );
}
