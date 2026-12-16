// Generator sztabu i personelu klubu (README.md w katalogu). Hak dzienny: dzienSztabu (dzien.ts), przełom sezonu:
// personelNowySezon (sezon.ts), premie etatów: s.personel.bonus (sztab.ts → poziomSztabu), koszt: s.personel.kosztKolejki.
export * from "./typy";
export { ROLE, DEF, ATR, NAZWA_GRUPY, nazwaRoli, nazwaKw, licencjaZKw, Z_RDZENIA, PRZELOZONY, IKONA_ROLI, glebokosc, tytulOsoby, type DefRoli, type Zadanie } from "./role";
export { limitRoli, widelki, pulapPlac, placePersonelu, typowyKoszt, zgodaNaEtat, sportowy, GRUPY_SPORTOWE } from "./etaty";
export { efektyPersonelu, chemiaSztabu, premieEtatow, jakoscRobocza, zespol } from "./wplyw";
export { smaczkiRozbudowy } from "./smaczki";
export { obsadaSzczebla, funkcjeLaczone, obowiazkiTrenera, wymogiPersonelu, karaPersonelu, zasadyZastepstwa, type WymogPersonelu } from "./obsada";
export { nowyCzlonek, charakterCzlonka, poziomZAtr, sredniaAtr, pensjaRoli, kontekstKlubu } from "./osoby";
export { migrujPersonel, stanPersonelu, personelOdczyt, synchronizuj, przelicz, jakosc, pelniona, licencjaWazna, wymaganaTrenera, zLicencjaPierwszego, ustawPersonel, personelAktywny, rdzenRoli, rozbudujObsade } from "./stan";
export { rynekRoli, negocjuj, zatrudnij, zwolnij, przedluz, przydzielZadanie, kursDla, wyslijNaKurs, ustawFiguranta, odprawa, roleDoObsadzenia, LIMIT_ROLI, stazeDla, wyslijNaStaz, type WynikNegocjacji, type OfertaKursu } from "./zarzadzanie";
export { dzienSztabu, odpowiedzSztabu, zglosBladSztabu, BLEDY_SZTABU } from "./zycie";
export { personelNowySezon } from "./nowySezon";
export { obsadaLawki, osobySztabuLawki, personelKlubu, jakoscGreenkeepera, jakoscKoordynatora, mnoznikIncydentow, jakoscRzecznika, jakoscKierownika, bonusSfgSztabu, type MiejsceLawki } from "./efekty";
export { GRUPY, awanseKadryAkademii, grupaWieku, grupyKlubu, kadraAkademii, kursTreneraGrupy, mnoznikGrupy, spelnia as spelniaGrupy, wplywGrupy, wymaganaGrupy } from "./akademiaKadra";
export type { GrupaMlodziezowa, TrenerGrupy } from "./akademiaKadra";
export { kartaSztabu, licencjaOsobno, terminySztabu, osobaSztabuMeczu, prowadzacyLawke, trenerGrupyZawodnika, type WierszSztabu, type TerminSztabu, type KanalWplywu, type RolaSztabuMeczu } from "./sztabWGrze";
