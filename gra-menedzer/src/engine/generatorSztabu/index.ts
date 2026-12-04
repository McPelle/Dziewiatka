// Generator sztabu i personelu klubu (README.md w katalogu). Hak dzienny: dzienSztabu (dzien.ts), przełom sezonu:
// personelNowySezon (sezon.ts), premie etatów: s.personel.bonus (sztab.ts → poziomSztabu), koszt: s.personel.kosztKolejki.
export * from "./typy";
export { ROLE, DEF, ATR, NAZWA_GRUPY, nazwaRoli, nazwaKw, licencjaZKw, Z_RDZENIA, type DefRoli, type Zadanie } from "./role";
export { obsadaSzczebla, funkcjeLaczone, obowiazkiTrenera, wymogiPersonelu, karaPersonelu, type WymogPersonelu } from "./obsada";
export { nowyCzlonek, charakterCzlonka, poziomZAtr, sredniaAtr, pensjaRoli, kontekstKlubu } from "./osoby";
export { migrujPersonel, stanPersonelu, personelOdczyt, synchronizuj, przelicz, jakosc, pelniona, licencjaWazna, wymaganaTrenera, zLicencjaPierwszego, ustawPersonel, personelAktywny, rdzenRoli } from "./stan";
export { rynekRoli, negocjuj, zatrudnij, zwolnij, przedluz, przydzielZadanie, kursDla, wyslijNaKurs, ustawFiguranta, odprawa, roleDoObsadzenia, LIMIT_ROLI, type WynikNegocjacji, type OfertaKursu } from "./zarzadzanie";
export { dzienSztabu, odpowiedzSztabu, zglosBladSztabu, BLEDY_SZTABU } from "./zycie";
export { personelNowySezon } from "./nowySezon";
export { obsadaLawki, osobySztabuLawki, personelKlubu, jakoscGreenkeepera, jakoscKoordynatora, mnoznikIncydentow, jakoscRzecznika, jakoscKierownika, bonusSfgSztabu, type MiejsceLawki } from "./efekty";
