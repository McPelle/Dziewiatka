// Realne normy wyników polskich lig (wielosezonowe średnie, przybliżone; indeks = poziom gry, 1 = Ekstraklasa … 9 = klasa C).
// Źródła (tylko do kalibracji — nie trafiają do UI): Ekstraklasa 2015/16–2024/25 (ekstraklasa.org, 90minut.pl: 2,6–2,9 gola,
// gospodarze ~44–46%, remisy ~25–28%, 0:0 ~7%, mistrz 63–76 pkt / 34 kol.), 1. i 2. Liga (90minut.pl: 2,5–2,9 gola,
// remisy ~26–29%), III–IV liga i klasy okręgowe (90minut.pl, regionalne serwisy wyników — tabele z ostatnich sezonów:
// 3,0–3,6 gola, mniej remisów, dominator IV ligi ~75–95 pkt / 30–34 kol., 80–110 goli, 20–35 straconych), klasy A–C
// (więcej goli i większe różnice poziomu, ale wyniki dwucyfrowe to pojedyncze przypadki na województwo w sezonie,
// zwykle przy wycofującej się drużynie lub w pucharze z klasą C). Mecze z 5+ golami: przy średniej ~2,8 gola ~13–15%
// (np. ligi top-5 Europy, footystats/fbref — „over 4,5”), niżej proporcjonalnie więcej (rozkład bliski Poissonowi, lekko węższy).
export interface Norma { min: number; max: number }
export interface NormyPoziomu { gole: Norma; gosp: Norma; remisy: Norma; piecPlus: Norma; mistrzPktM: Norma }
const n = (min: number, max: number): Norma => ({ min, max });
export const NORMY: Record<number, NormyPoziomu> = {
  1: { gole: n(2.55, 2.95), gosp: n(42, 48), remisy: n(23, 30), piecPlus: n(9, 16), mistrzPktM: n(1.8, 2.3) },
  2: { gole: n(2.45, 2.9), gosp: n(41, 48), remisy: n(24, 31), piecPlus: n(8, 15), mistrzPktM: n(1.8, 2.25) },
  3: { gole: n(2.6, 3.05), gosp: n(42, 49), remisy: n(23, 29), piecPlus: n(9, 16), mistrzPktM: n(1.9, 2.35) },
  4: { gole: n(2.8, 3.3), gosp: n(43, 50), remisy: n(21, 28), piecPlus: n(11, 19), mistrzPktM: n(2.0, 2.5) },
  5: { gole: n(3.0, 3.5), gosp: n(44, 51), remisy: n(19, 26), piecPlus: n(14, 23), mistrzPktM: n(2.1, 2.65) },
  6: { gole: n(3.1, 3.6), gosp: n(44, 52), remisy: n(18, 25), piecPlus: n(16, 26), mistrzPktM: n(2.2, 2.7) },
  7: { gole: n(3.25, 3.85), gosp: n(44, 52), remisy: n(16, 24), piecPlus: n(20, 32), mistrzPktM: n(2.25, 2.8) },
  8: { gole: n(3.35, 4.0), gosp: n(44, 53), remisy: n(15, 23), piecPlus: n(22, 34), mistrzPktM: n(2.3, 2.85) },
  9: { gole: n(3.45, 4.15), gosp: n(44, 53), remisy: n(14, 22), piecPlus: n(24, 38), mistrzPktM: n(2.3, 2.9) },
};
