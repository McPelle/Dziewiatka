// GENERATOR ŻYWEGO ŚWIATA — publiczne API (README.md w katalogu).
// UWAGA na cykle: engine/zywySwiat.ts importuje WYŁĄCZNIE pliki godziny/podroz/prasa/pora/amatorzy (nie ten indeks),
// bo dzisiaj.ts sięga do dzien.ts i generatora pogody, które same importują zywySwiat.
export { poraRoku, kodPory, slonce, slonceMiasta, czasLetni, wielkanoc, swietaRoku, swietoDnia, type PoraRoku, type KodPory, type Swieto } from "./pora";
export { godzinaMeczuRealna, godzinaUrzedowa, type GodzinaMeczu } from "./godziny";
export { planWyjazdu, kosztBusa, type PlanWyjazdu } from "./podroz";
export { sprawyZawodnika, sprawyKolejki, zycieAmatorowKolejki, type SprawaZycia, type RodzajSprawy } from "./amatorzy";
export { relacjaPoMeczu, zapowiedzMeczu, felietonTygodnia, formaDruzyny, type ArtykulGen, type RodzajArtykulu } from "./prasa";
export { coDzisWaznePodsumowanie, type Dzisiaj, type WpisDnia } from "./dzisiaj";
