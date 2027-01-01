// EW1 (2.4.0): wejście do gry — ekran startowy „Trzy światy” i menu „Noc meczowa” (decyzja gracza 31.12: start z projektu B, menu z projektu A). Te same właściwości co MenuGlowne,
// więc wejścia, zapisy i ekrany kariery się nie zmieniają. Dawne menu zostaje w kodzie: NOWE_WEJSCIE = false (albo localStorage „dz_stare_menu” = 1) przywraca je w całości.
import { useEffect, useState } from "react";
import { Dimensions, Platform, View } from "react-native";
import { MenuGlowne } from "../MenuGlowne";
import { MenuNoc, type PropsMenu } from "./MenuNoc";
import { EkranStartowy, wczytajStart } from "./Start";

const NOWE_WEJSCIE = true;
const flaga = (n: string): string | null => { try { return window.localStorage?.getItem(n) ?? null; } catch { return null; } };
/** Start pokazuje się raz na uruchomienie gry; nie po powrocie z kariery ani po wznowieniu (gracz wraca wtedy prosto do kariery). */
let pokazany = false;
/** Automaty testów (80 skryptów klika „Nowa kariera” zaraz po wczytaniu) trafiają od razu do menu; start sprawdza osobno scripts/wejscie z „dz_start” = 1. */
const automat = (): boolean => typeof navigator !== "undefined" && navigator.webdriver === true && flaga("dz_start") !== "1";

if (Platform.OS === "web" && NOWE_WEJSCIE && flaga("dz_stare_menu") !== "1" && !automat() && typeof window !== "undefined") { const d = Dimensions.get("window"); wczytajStart(d.width, d.height); }

/** `naTrening` — wejście do treningu, gdy będzie w grze (kafel pokazuje się sam). */
export function Wejscie({ bezStartu, naTrening, ...p }: PropsMenu & { bezStartu?: boolean; naTrening?: () => void }) {
  const nowe = NOWE_WEJSCIE && Platform.OS === "web" && flaga("dz_stare_menu") !== "1", [start, setStart] = useState(() => nowe && !pokazany && !bezStartu && !automat());
  useEffect(() => { pokazany = true; }, []);
  if (!nowe) return <MenuGlowne {...p} />;
  return <View style={{ flex: 1 }}><MenuNoc {...p} naTrening={naTrening} podStartem={start} />{start ? <EkranStartowy naKoniec={() => setStart(false)} /> : null}</View>;
}
