// Generator sędziów — publiczne API (patrz README w scripts/sedziowie/).
export type { KlasaSedziego, StylSedziego, SedziaGen, KadraSedziow, ProfilMeczowy, OsobaObsady } from "./typy";
export { NAZWA_KLASY, DOP_KLASY, KLASY } from "./typy";
export { stylZDna, formaSedziego, profilMeczowy, opisStylu, etykietaStylu } from "./styl";
export { kadraSedziow, aktywni, sedziaPoNazwie, kolegium } from "./kadra";
export { obsadaNaMecz, osobaRealna, osobaGen, sedziaDoSymulacji, sedziaNaZywo, ustawGeneratorSedziow, generatorSedziowWlaczony, type ObsadaMeczu, type OpcjeObsady, type SedziaLive } from "./obsada";
export { ocenaObserwatora, etykietaOceny, sredniaSezonu, osobaZWyniku, type OcenaObserwatora } from "./oceny";
export { sedziowiePoKolejce, rozliczSezonSedziow, bilansZSedzia } from "./cykl";
export { wygladSedziego, ruchSedziego, type WygladSedziego, type RuchSedziego } from "./wyglad";
export { zapowiedzObsady, wstepNaZywo, kartaSedziego, wizytowka } from "./zapowiedz";
