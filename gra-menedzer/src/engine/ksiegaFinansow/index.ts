// Księga operacji finansowych (gracz i kluby AI jego ligi) — patrz README.md w tym katalogu.
export * from "./typy";
export { ksieguj, wplac, uzgodnij, etap, probkaKasy, razem, stanKsiegi, sumySezonu, zamknijSezonKsiegi, przelomSezonuKsiegi, migrujKsiege, wlaczDiagnostykeKsiegi } from "./ksiega";
export { migrujKsiegeFinansow } from "./migracja";
export { progUefa, wskaznikZSum, wskaznikRoku, kartyKlubu, klubyWEuropie, graWEuropie, ostrzezenieWskaznikaKadry, rozliczWskaznikKadry, limitListyA, type WpisUefaKoszty } from "./uefaKosztyKadry";
export { koniecDniaKsiegi, przelomSezonuFinansow } from "./haki";
