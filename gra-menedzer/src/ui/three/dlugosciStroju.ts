// JEDNA definicja długości elementów stroju (WSPOLNE_ZASADY §2 — właściciel: agent 4K). Inne działy (hala/plaża, mecz 3D, nowa
// postać) importują stąd i NIE nadpisują. Źródło: IFAB Laws of the Game, Przepis 4 (theifab.com, „The Players' Equipment”) —
// przepis NIE podaje żadnych długości (spodenek, getrów, rękawów, bielizny); reguluje tylko kolory: spodenki termoaktywne/rajtuzy
// w kolorze głównym spodenek albo ich dołu, bielizna pod koszulką w kolorze rękawa, ochraniacze zakryte getrami, bramkarz może
// grać w spodniach dresowych. Długości poniżej to więc MODEL GRY (współczesne komplety meczowe), opisany w README.
// Decyzja gracza 22.12: bielizna termoaktywna (lajkry) NIGDY nie wystaje spod spodenek — w żadnej pozie, budowie i profilu.
// Wysokości w metrach modelu w pozie spoczynkowej (budowa ciała skaluje kości, stroje są skinowane do tych samych kości).
import { KROJ_SPODENEK, ZAKRYCIE_UDA } from "./krojStroju";
import { BRZEG_NOGAWKI, BRZEG_REKAWA, KOSTKA_LAJKR } from "./bielizna3d";
import { WYSOKOSC_GETRA } from "../../engine/kompletMeczowy/getry";

export const DLUGOSCI_STROJU = {
  /** dół nogawki spodenek (prosty brzeg) i zakrycie uda (~2/3) */
  spodenki: { brzeg: KROJ_SPODENEK.brzeg, zakrycieUda: ZAKRYCIE_UDA },
  /** lajkry/spodenki termoaktywne: krawędź `zapas` (ujemny) pod brzegiem nogawki — nigdy niżej niż brzeg spodenek + zapas */
  lajkry: { maksDol: KROJ_SPODENEK.brzeg + BRZEG_NOGAWKI.zapas, zapas: BRZEG_NOGAWKI.zapas },
  /** spodnie dresowe bramkarza (IFAB P4 — dozwolone; to odzież wierzchnia, nie bielizna) — do kostki pod skarpetą */
  spodnieBramkarza: { dol: KOSTKA_LAJKR },
  /** górna krawędź getrów: siatka, pod kolano, nad kolano, zrolowane */
  getry: WYSOKOSC_GETRA,
  /** brzeg krótkiego rękawa: szereg Fouriera po kącie wokół ramienia (bielizna3d.brzegRekawa) */
  rekawKrotki: BRZEG_REKAWA,
} as const;

/** Najniższa dopuszczalna krawędź bielizny termoaktywnej pod spodenkami (m) — strażnik parytetu 83. */
export const MIN_KRAWEDZ_LAJKR = DLUGOSCI_STROJU.lajkry.maksDol;
