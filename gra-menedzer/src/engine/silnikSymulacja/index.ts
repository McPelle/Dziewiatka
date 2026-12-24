// Silnik i symulacja — punkt wejścia: rejestruje mecze tła modelem na żywo (hak w sezon.ts bez cyklu importów)
// i eksportuje API modułu dla UI / 3D / testerów.
import { ustawHakTla } from "./hakTla";
import { zagrajMeczTla } from "./meczTla";

ustawHakTla(zagrajMeczTla);

export * from "./typy";
export { blokDruzyny, NAZWA_BLOKU } from "./blok";
export { ocenSpalonego, opisSpalonego, marginesGoluZeSpalonego, zgranieLinii } from "./spalony";
export { uzupelnijFizyke, rotacja3D } from "./fizykaZagran";
export { formacjaNaWynik, bystroscAI } from "./trenerMeczu";
export { trybTla, ustawTrybTla, wymusTrybTla, meczTlaModelemNaZywo, meczGraczaModelemNaZywo, NAZWA_TRYBU_TLA, type TrybTla } from "./hakTla";
export { zagrajMeczTla } from "./meczTla";
