// P43 (sesja 2, 2.1.2x): ziarno meczu gracza ustalone w stanie gry PRZED startem meczu. Mecz na żywo losował ziarno z rnd()
// w chwili startu (meczNaZywo.rozpocznijMeczNaZywo) — zapis przed „GRAJ” i wczytanie dawały inny mecz niż gra bez przerwy.
// Teraz ziarno wynika z bazy przypiętej w stanie gry (s.ziarnoMeczow — jedzie w zapisie) i z samego meczu (sezon, dzień,
// kolejka, para), więc zapis → wczytanie → start = ten sam mecz (wynik, zdarzenia), w obu karierach. Losowanie w meczu
// dalej idzie gotowym mechanizmem P43 (losuj.zLosem, m.los — zapis w trakcie meczu odtwarza przebieg 1:1).
import { ziarnoZ } from "./losuj";
import type { StanGry } from "./types";

/** Baza ziarna meczów kariery — przypięta w stanie gry przy pierwszym użyciu (przygotuj przy wczytaniu i nowej grze, zapis).
 *  Wartość = dotychczasowy wzór meczu tła gracza (trenerSeed ?? slotId), więc stare zapisy grają jak dotąd; po przypięciu nie
 *  zależy już od slotu (autozapis i import kasują slotId — wcześniej to zmieniało mecz). */
export function bazaZiarnaMeczow(s: StanGry): string { return (s.ziarnoMeczow ??= s.trenerSeed ?? s.slotId ?? ""); }

/** Ziarno meczu gracza granego w tle (asystent) — ten sam wzór co dotąd w silnikSymulacja/meczTla. */
export function ziarnoMeczuTla(s: StanGry, domId: string, goscId: string): number {
  return ziarnoZ(`meczGracza|${bazaZiarnaMeczow(s)}|${s.sezon}|${s.kolejka}|${domId}|${goscId}`);
}

/** Ziarno meczu na żywo (ekran meczu, obie kariery): baza kariery + sezon + dzień gry + kolejka + para. Dzień gry (licznikDni)
 *  rozróżnia mecze tej samej pary w tej samej kolejce (sparingi okresu przygotowawczego, puchary). */
export function ziarnoMeczuNaZywo(s: StanGry, domId: string, goscId: string): number {
  return ziarnoZ(`meczNaZywo|${bazaZiarnaMeczow(s)}|${s.sezon}|${s.licznikDni ?? 0}|${s.kolejka}|${domId}|${goscId}`);
}
