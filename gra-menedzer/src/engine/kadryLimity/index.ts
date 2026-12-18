// LIMITY KADR I ZGŁOSZENIA DO ROZGRYWEK (kadry klubów od Ekstraklasy do klasy C):
//   przepisy.ts   — limit wg szczebla: Ekstraklasa lista A (25: 17 dowolnych + 5 szkolonych w Polsce + 3 wychowanków)
//                   i lista B (młodzieżowcy), niżej — limit kadry gry (regulaminy 1.–3. Ligi i ZPN nie ograniczają liczby
//                   uprawnionych); cel kadry klubu AI, zasady (UI)
//   zgloszenie.ts — lista zgłoszeń klubu, blokada dopisania zawodnika ponad limit, wycofanie ze zgłoszenia (gracz),
//                   wpisy „📝 Zgłoszenie:” w s.niedostepni (zawodnik spoza listy nie zagra)
//   ai.ts         — porządki kadr AI: wypożyczenie młodych, rezerwy, sprzedaż z przeceną, rozwiązanie umowy
// Cennik transferów: rynekTransferowy/wycena.ts. Tester: scripts/kadry-ceny/tester.ts.
// Haki: sezon.ts (rozpocznijKariere → przegladKadrAI(s, true); negocjujTransfer, wypożyczenia, juniorzy → blokadaZgloszenia),
// pzpnCykl.ts (synchronizujZgloszenie po Extranecie), rynekTransferowy/sezonowe.ts (dzienRynkuTr → przegladKadrAI),
// rynek AI (generatorRynku, rynekGracza) → wolneMiejsca/blokadaZgloszenia.
export * from "./przepisy";
export * from "./zgloszenie";
export { porzadkujKadreAI, przegladKadrAI, przegladKadrAIEtapami, STAT_KADR, PRZYKLADY_KADR, zerujStatKadr, type Droga } from "./ai";
