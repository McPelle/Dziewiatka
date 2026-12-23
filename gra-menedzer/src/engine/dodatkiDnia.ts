// Dzienny hak dodatków rundy 9 (audyt propozycji 9.12.2026): urodziny i wiek z daty (pkt 16), ogłoszenie klasyfikacji
// fair play na koniec sezonu (pkt 20), piłka kobieca i dziewcząt w tle (pkt 28). Jedna linia w dzien.ts; każdy krok osobno
// w try/catch — błąd dodatku nie zatrzyma dnia gry. Gra wieloosobowa (pkt 40): po dniu nowa tura menedżerów.
import type { StanGry } from "./types";
import { urodzinyDnia, dzisUrodzin } from "./urodziny";
import { ogloszenieFairPlay } from "./fairPlay";
import { ogloszenieLosowania } from "./tabelaLosowanie";
import { tabelaLigi } from "./swiat";
import { dzienKobiecy } from "./pilkaKobieca/dzien";
import { dodajWiadomosc } from "./skrzynka";
import { poDniuHotseat } from "./hotseat/stan";

export function dodatkiDnia(s: StanGry): void {
  try { urodzinyDnia(s); } catch (e) { console.warn("urodziny:", e); }
  try { const t = ogloszenieFairPlay(s); if (t) dodajWiadomosc(s, t); } catch (e) { console.warn("fair play:", e); }
  try { const t = ogloszenieLosowania(s, tabelaLigi); if (t) dodajWiadomosc(s, t); } catch (e) { console.warn("losowanie tabeli:", e); } // P93
  try { dzienKobiecy(s, dzisUrodzin(s)); } catch (e) { console.warn("piłka kobieca:", e); }
  try { poDniuHotseat(s); } catch (e) { console.warn("hot-seat:", e); }
}
