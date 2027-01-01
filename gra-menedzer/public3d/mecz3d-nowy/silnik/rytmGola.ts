/** Rytm po golu [s], jak w transmisji: kamera TV trzyma akcję, potem strzelec w kilku ujęciach i jedno ujęcie pokonanych, plansza, dwie powtórki, wznowienie — razem ok. 22 s; każdy etap pomija dotknięcie. */
export const RYTM_GOLA = { trzyma: 2.4, przenika: 0.27, cieszynka: 10.6, plansza: 1.6, powtorka1: 3.6, powtorka2: 1.8 } as const;
/** Tyle jeszcze trwa ostatnie ujęcie cieszynki, gdy plansza wjeżdża i zakrywa kadr. */
export const POD_PLANSZA = 0.9;
/** Zapis ruchu do powtórek zatrzymuje się po trzymaniu kadru TV: cieszynka jest dłuższa niż pierścień zapisu i nadpisałaby strzał. */
export const ZAPIS_PO_GOLU = RYTM_GOLA.trzyma + 0.2;
/** Tyle po początku planszy drużyny stają do wznowienia (plansza zakrywa kadr od 0,4 s, powtórka rusza po 0,8 s). */
export const POD_PLANSZA_USTAW = 0.6;
