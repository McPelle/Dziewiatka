// Kreator wyglądu zawodnika — JEDEN komponent dla obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md):
//  • kariera zawodnika: kroki „Twarz” i „Wygląd” kreatora (ui/zawodnik/KreatorZawodnika.tsx),
//  • kariera menedżera: zakładka „Wygląd” kreatora/edytora zawodnika (ui/EdytorZawodnika.tsx — „Stwórz zawodnika” w składzie,
//    edycja z profilu, zawodnicy tworzeni w kreatorze klubu).
// Stan (useKreatorWygladu), wybór twarzy (WyborTwarzy) i edytor od głowy do stóp (EdytorWygladu) są wspólne; zapis idzie
// przez engine/tworzenieZawodnika.ts (propozycjeTwarzy, walidujWyglad, nadajWyglad) — ten sam model danych i walidacja.
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Klub, PozycjaSzczegolowa, StanGry } from "../../engine/types";
import type { WygladOsoby } from "../../engine/wygladOsoby";
import { propozycjeTwarzy } from "../../engine/tworzenieZawodnika";
import { Twarz } from "../Twarz";
import { K, st } from "../styl";
import { KOL, ODST, PROM } from "../ds/tokeny";
import { EdytorWygladu } from "./EdytorWygladu";
import { tylkoZmiany, wartosciBazowe, type ZakladkaWygladu } from "./wygladSchemat";

export interface StanKreatoraWygladu {
  twarze: number[]; dna: number | null; setDna: (d: number | null) => void; dnaW: number | null;
  baza: Record<string, number>; v: Record<string, number>; setV: (v: Record<string, number>) => void;
  zmiany: WygladOsoby | null; inneTwarze: () => void;
}

/** Stan kreatora wyglądu. `dnaStart`/`wygladStart` — edycja istniejącego zawodnika (jego twarz i dotychczasowe zmiany). */
export function useKreatorWygladu(o: { swiat: StanGry | null; ziarno: string; wzrost: number; aktywny?: boolean; dnaStart?: number; wygladStart?: WygladOsoby }): StanKreatoraWygladu {
  const [los, setLos] = useState(1);
  const [dna, setDna] = useState<number | null>(o.dnaStart ?? null);
  const [w, setW] = useState<Record<string, number>>({});
  const twarze = useMemo(() => (o.swiat && o.aktywny !== false ? propozycjeTwarzy(o.swiat, 6, `${o.ziarno}|${los}`) : []), [o.swiat, los, o.aktywny !== false]); // eslint-disable-line react-hooks/exhaustive-deps
  const dnaW = dna ?? twarze[0] ?? null;
  const baza = useMemo(() => (dnaW != null ? wartosciBazowe(dnaW, o.wzrost, 18) : {}), [dnaW, o.wzrost]);
  useEffect(() => {
    setW((stare) => ({ ...baza, ...(dnaW === o.dnaStart ? o.wygladStart?.v ?? {} : {}), ...(stare.__dna === dnaW ? stare : {}), __dna: dnaW ?? 0 }));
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
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10, paddingHorizontal: ODST.m, paddingTop: ODST.m }}>
      {lista.map((d, i) => {
        const akt = k.dnaW === d;
        return (
          <Pressable key={d} onPress={() => k.setDna(d)} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={d === obecna ? "Obecna twarz" : `Twarz ${i + 1}`}
            style={({ pressed }) => ({ padding: 6, borderRadius: PROM.l, borderWidth: akt ? 2 : 1, borderColor: akt ? K.akcent : KOL.linia, backgroundColor: akt ? "rgba(255,206,71,0.10)" : "rgba(255,255,255,0.03)", transform: [{ scale: pressed ? 0.96 : 1 }] })}>
            <Twarz seed={`kz${d}`} dna={d} rola={rola} wiek={wiek} rozmiar={92} jersey={jersey} />
            {d === obecna ? <Text style={[st.maly, { textAlign: "center", fontSize: 10.5 }]}>obecna</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Edytor od głowy do stóp na stanie kreatora (ten sam w obu trybach). */
export function EdytorWygladuKreatora({ k, imie, nazwisko, pozS, wiek, wzrost, setWzrost, wzrostMin, wzrostMax, klub, jersey, zakladka }: {
  k: StanKreatoraWygladu; imie: string; nazwisko: string; pozS: PozycjaSzczegolowa; wiek: number;
  wzrost: number; setWzrost: (w: number) => void; wzrostMin: number; wzrostMax: number; klub: Klub | null; jersey: string; zakladka?: ZakladkaWygladu;
}) {
  if (k.dnaW == null) return null;
  return (
    <EdytorWygladu dna={k.dnaW} imie={imie} nazwisko={nazwisko} pozS={pozS} wiekStart={wiek} wzrost={wzrost} setWzrost={setWzrost} wzrostMin={wzrostMin} wzrostMax={wzrostMax}
      klub={klub} jersey={jersey} v={{ ...k.baza, ...k.v }} setV={k.setV} baza={k.baza} zakladka={zakladka} />
  );
}
