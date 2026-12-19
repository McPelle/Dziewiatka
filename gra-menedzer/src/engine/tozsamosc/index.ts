// Tożsamość zawodnika (łatka 2.1.10) — publiczne API. Opis modelu: README.md w tym katalogu.
export type * from "./typy";
export * from "./katalog";
export * from "./rdzen";
export { pochodzenieZawodnika, wojewodztwaSwiata, miastaWojewodztwa, klubyMlodziezowe, sympatiaRegionu, swojDlaKlubu, POZIOM_MLODZIEZOWY_MIN, type Pochodzenie, type KlubMlodziezowy } from "./pochodzenie";
export { cieszynkaGolu, tekstCieszynki, golWazny, type CieszynkaGolu } from "./cieszynki";
export { postepCeluKariery, rozliczCelKariery, etapOsiagniety, type PostepCelu } from "./cele";
export { walidujTozsamosc, zastosujTozsamoscStartu, zapiszTozsamosc } from "./start";
export { tekstRytualuTunel, tekstRytualuDnia, gestRytualu3d, wychodziOstatni, rytualyPrzedMeczem, tekstStyluMeczu } from "./przedmecz";
