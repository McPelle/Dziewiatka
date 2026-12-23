// Most oprawy TV do sceny meczu 3D 11 × 11 (sesja 7, #74 — nowa scena mecz3d/MeczGrany3D sesji 4). Warstwy zdarzeń
// (WarstwaOprawyTV: gol, kartka, zmiana, VAR, tablica sędziego, stinger) i plansz (WarstwaPlanszTV) montuje już MeczNaZywo nad
// sceną. Brakowało dwóch rzeczy, które daje ten most:
//   1) belka wyniku w stylu rozgrywek (BelkaRozgrywek: pakiet ligi / UEFA / skórka turnieju kadr / stream / telefon — wg
//      profilOprawyTV) zamiast tabelki HUD sceny: gdy most jest zamontowany, `mostOprawyAktywny()` = true i HUD jej nie rysuje;
//   2) grafiki ze zdarzeń, które zna tylko scena 3D (szyna three/zdarzenia3d): napis sytuacji przy spalonym i rzucie karnym,
//      belka strzału po celnym strzale (liczba strzałów i celnych zawodnika w meczu). Czy dana realizacja je ma — rozstrzyga
//      katalog plansz (kompletPlansz w WarstwaPlanszTV: „brak” → pominięte, np. nagranie telefonem).
// Realia (które grafiki, kiedy): engine/realizmMeczu/oprawaTV/profil.ts i oprawaRozgrywek (źródła tam). Rożnych i autów TV
// nie podpisuje — most ich nie pokazuje. Ten sam napis nie wraca częściej niż co 20 s (spalony przy powtórzonych sygnałach).
//
// Podpięcie w scenie (jedna linia nad Canvasem, sesja 4):  <MostOprawy3D s={s} m={m} o={opr} wynik={wynik} powt={powt} />
// a w HUD:  {!mostOprawyAktywny() && <Tabelka … />}. Z HUD-em gry (joystick, przyciski, minimapa w dolnych rogach i na dole)
// plansze prawego dołu (strzał, kontuzja) idą w prawy górny róg — `hudGry={false}` w trybie samego oglądania.
import { useEffect, useRef } from "react";
import { View } from "react-native";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import type { OprawaRozgrywek } from "../../engine/realizmMeczu/oprawaRozgrywek";
import { BelkaRozgrywek } from "../realizm/OprawaTV";
import { sluchajZdarzen3D, type Zdarzenie3D } from "../three/zdarzenia3d";
import { pokazPlansze } from "./plansze/kolejka";

let zamontowane = 0, zHudem = 0;
/** Czy most oprawy TV jest na ekranie — wtedy HUD sceny 3D nie rysuje własnej tabelki wyniku (bez dublowania). */
export const mostOprawyAktywny = (): boolean => zamontowane > 0;
/** Czy nad sceną jest HUD gry (joystick, przyciski, minimapa) — wtedy plansze z prawego dołu idą w prawy górny róg (WarstwaPlanszTV). */
export const hudGryNadOprawa = (): boolean => zHudem > 0;

/** Stan grafik ze zdarzeń 3D w jednym meczu (czysty — testowalny bez Reacta). Zwraca wywołania pokazPlansze do wykonania. */
export function grafikiZeZdarzenia3D(st: { strzaly: Map<string, { s: number; c: number }>; ostatni: Map<string, number> }, z: Zdarzenie3D, teraz: number):
  { typ: "napisSytuacji"; dane: { sytuacja: "spalony" | "rzutKarny" } } | { typ: "strzal"; dane: { zawodnikId: string; strzaly: number; celne: number } } | null {
  const raz = (klucz: string, ms: number) => { const t = st.ostatni.get(klucz); if (t !== undefined && teraz - t < ms) return false; st.ostatni.set(klucz, teraz); return true; };
  if (z.typ === "odcinek") {
    if (z.zd === "spalony") return raz("spalony", 20000) ? { typ: "napisSytuacji", dane: { sytuacja: "spalony" } } : null;
    if (z.zd === "karny") return raz("karny", 20000) ? { typ: "napisSytuacji", dane: { sytuacja: "rzutKarny" } } : null;
    if (z.kto && (z.zd === "strzal" || z.zd === "obrona" || z.zd === "slupek")) {
      const w = st.strzaly.get(z.kto) ?? { s: 0, c: 0 }; w.s++; if (z.zd === "obrona") w.c++; st.strzaly.set(z.kto, w);
      // belka strzału po celnym (obroniony) — jak w realizacjach TV: liczby zawodnika w meczu; ten sam zawodnik nie częściej niż co 60 s
      if (z.zd === "obrona" && raz(`strzal:${z.kto}`, 60000)) return { typ: "strzal", dane: { zawodnikId: z.kto, strzaly: w.s, celne: w.c } };
    }
  }
  if (z.typ === "gol" && z.kto) { const w = st.strzaly.get(z.kto) ?? { s: 0, c: 0 }; w.s++; w.c++; st.strzaly.set(z.kto, w); } // gol: belkę strzelca daje WarstwaOprawyTV
  return null;
}

/** Belka wyniku w stylu rozgrywek + grafiki ze zdarzeń sceny 3D. `wynik` — wynik widoczny w scenie (odsłonięty po golu). */
export function MostOprawy3D({ s, m, o, wynik, powt, hudGry = true }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; wynik?: [number, number]; powt?: boolean; /** sterowanie zawodnikiem na ekranie (domyślnie tak) */ hudGry?: boolean }) {
  const stan = useRef({ strzaly: new Map<string, { s: number; c: number }>(), ostatni: new Map<string, number>() });
  const powtRef = useRef(!!powt); powtRef.current = !!powt;
  useEffect(() => {
    zamontowane++; if (hudGry) zHudem++;
    const od = sluchajZdarzen3D((z) => {
      try {
        const g = grafikiZeZdarzenia3D(stan.current, z, Date.now());
        if (g && !powtRef.current) pokazPlansze(g.typ, g.dane as never);
      } catch { /* oprawa nie zatrzymuje meczu */ }
    });
    return () => { zamontowane--; if (hudGry) zHudem--; od(); };
  }, []);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 39 }}>
      {!powt && <BelkaRozgrywek s={s} m={m} o={o} wynik={wynik} />}
    </View>);
}
