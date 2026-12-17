// Generator sędziów — publiczne API (patrz README w scripts/sedziowie/).
export type { KlasaSedziego, StylSedziego, SedziaGen, KadraSedziow, ProfilMeczowy, OsobaObsady } from "./typy";
export { NAZWA_KLASY, DOP_KLASY, KLASY } from "./typy";
export { stylZDna, formaSedziego, profilMeczowy, opisStylu, etykietaStylu } from "./styl";
export { kadraSedziow, aktywni, sedziaPoNazwie, kolegium } from "./kadra";
export { obsadaNaMecz, ustawObsadeZewnetrzna, osobaRealna, osobaGen, sedziaDoSymulacji, sedziaNaZywo, ustawGeneratorSedziow, generatorSedziowWlaczony, type ObsadaMeczu, type OpcjeObsady, type SedziaLive } from "./obsada";
export { ocenaObserwatora, etykietaOceny, sredniaSezonu, osobaZWyniku, type OcenaObserwatora } from "./oceny";
export { sedziowiePoKolejce, rozliczSezonSedziow, bilansZSedzia } from "./cykl";
export { wygladSedziego, ruchSedziego, type WygladSedziego, type RuchSedziego } from "./wyglad";
export { zapowiedzObsady, wstepNaZywo, kartaSedziego, wizytowka } from "./zapowiedz";
// ——— studio sędziów (2026/27): realni z list ZPN, zasady obsad, UEFA, stroje, ryczałty, kary, statystyki, źródła ———
export { wczytajRealnychZpn, realniZpnWczytani, realniDlaZpn, zpnMaListe, WERSJA_REALNYCH } from "./realniZpn";
export { skladObsady, rundaPP, type SkladObsady, type RundaPP } from "./zasady";
export { przydzialKolejki, dzienMeczuObsady, zpnKlubu } from "./obsada";
export { wczytajSedziowUefa, sedziowieUefaWczytani, obsadaUefa, opisObsadyUefa, fazaUefa, varWMeczuUefa, delegacjePolakow, terminyLM, type ObsadaUefa, type RozgrywkiUefa } from "./uefa";
export { KOMPLETY_UEFA, KOMPLETY_PZPN, KOMPLETY_ZPN, kompletyRozgrywek, wybierzKomplet, kontekstMeczu, klubowyAsystent, type KompletSedziego, type KontekstStroju } from "./stroje";
export { ryczaltMeczu, kosztObsady, ktoPlaci, type Ryczalt } from "./ryczalty";
export { karaKrytyki, karaZaKrytyke, przerwaPoOcenie, type KaraKrytyki, type Ostrosc } from "./kary";
export { statystykiSedziow, opisStatystyk, type StatSedziego } from "./statystyki";
export { ZRODLA_SEDZIOW, MODELE_SEDZIOW } from "./zrodla";
export { obsadaMeczuKadry, opisZespoluKadry, rangaMeczuKadry, varWMeczuKadry, kategorieKadry, osobyZespolu, twarzSedziego, type RangaKadry, type MeczKadryDoObsady } from "./reprezentacje"; // P5/pkt 57: sędziowie meczów kadr
