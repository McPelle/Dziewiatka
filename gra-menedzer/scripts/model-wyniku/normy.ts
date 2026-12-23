// Realne normy wyników polskich lig (wielosezonowe średnie, przybliżone; indeks = poziom gry, 1 = Ekstraklasa … 9 = klasa C).
// Źródła (tylko do kalibracji — nie trafiają do UI): Ekstraklasa 2015/16–2024/25 (ekstraklasa.org, 90minut.pl: 2,6–2,9 gola,
// gospodarze ~44–46%, remisy ~25–28%, 0:0 ~7%, mistrz 63–76 pkt / 34 kol.), 1. i 2. Liga (90minut.pl: 2,5–2,9 gola,
// remisy ~26–29%), III–IV liga i klasy okręgowe (90minut.pl, regionalne serwisy wyników — tabele z ostatnich sezonów:
// 3,0–3,6 gola, mniej remisów, dominator IV ligi ~75–95 pkt / 30–34 kol., 80–110 goli, 20–35 straconych), klasy A–C
// (więcej goli i większe różnice poziomu, ale wyniki dwucyfrowe to pojedyncze przypadki na województwo w sezonie,
// zwykle przy wycofującej się drużynie lub w pucharze z klasą C). Mecze z 5+ golami: przy średniej ~2,8 gola ~13–15%
// (np. ligi top-5 Europy, footystats/fbref — „over 4,5”), niżej proporcjonalnie więcej (rozkład bliski Poissonowi, lekko węższy).
// 2.1.25 — KSZTAŁT WYNIKÓW (remisy, 0:0, 5+, gospodarze, gosp:gość) z wyników sezonu 2024/25: ekstraklasa.org (306 meczów, oficjalne)
// i 90minut.pl (publiczne strony wyników: I liga 306, II liga 306, III liga 4 grupy 1224, IV liga 1566, okręgowa 3539, klasa A 2759,
// klasa B 2219 meczów — 6 ZPN: śląski, wielkopolski, mazowiecki, dolnośląski, łódzki, pomorski). Kształt przeniesiony na średnią
// goli normy szczebla: remisy ≈ 39,8 − 5,54·gole, gospodarze ≈ 33,9 + 3,17·gole (regresja po szczeblach), 0:0 i 5+ z rozkładu
// ujemnego dwumianowego o parametrze k szczebla (k = średnia / (wariancja/średnia − 1): 55, Poisson, 23, 62, 35, 14,8, 12,9, 9,1;
// klasa C — 104 mecze, luka: k klasy B), gosp:gość z danych (I–III: 1,186; III liga–okręgowa: 1,215; A–B: 1,284; klasa C — luka).
export interface Norma { min: number; max: number }
export interface NormyPoziomu { gole: Norma; gosp: Norma; remisy: Norma; piecPlus: Norma; mistrzPktM: Norma; /** 0:0 % */ zero?: Norma; /** gole gospodarzy : gole gości */ gospGosc?: Norma }
const n = (min: number, max: number): Norma => ({ min, max });
export const NORMY: Record<number, NormyPoziomu> = {
  1: { gole: n(2.55, 2.95), remisy: n(20, 29), piecPlus: n(9, 21), zero: n(4.1, 10.3), gospGosc: n(1.11, 1.27), gosp: n(38, 47), mistrzPktM: n(1.8, 2.3) },
  2: { gole: n(2.45, 2.9), remisy: n(20, 30), piecPlus: n(7, 20), zero: n(4, 10.6), gospGosc: n(1.11, 1.27), gosp: n(38, 47), mistrzPktM: n(1.8, 2.25) },
  3: { gole: n(2.6, 3.05), remisy: n(19, 29), piecPlus: n(10, 23), zero: n(4.2, 10.5), gospGosc: n(1.11, 1.27), gosp: n(38, 48), mistrzPktM: n(1.9, 2.35) },
  4: { gole: n(2.8, 3.3), remisy: n(18, 28), piecPlus: n(13, 27), zero: n(2.5, 8.5), gospGosc: n(1.14, 1.3), gosp: n(39, 48), mistrzPktM: n(2.0, 2.5) },
  5: { gole: n(3.0, 3.5), remisy: n(17, 27), piecPlus: n(16, 31), zero: n(2.1, 7.6), gospGosc: n(1.14, 1.3), gosp: n(39, 49), mistrzPktM: n(2.1, 2.65) },
  6: { gole: n(3.1, 3.6), remisy: n(16, 26), piecPlus: n(19, 33), zero: n(2.5, 8), gospGosc: n(1.14, 1.3), gosp: n(40, 49), mistrzPktM: n(2.2, 2.7) },
  7: { gole: n(3.25, 3.85), remisy: n(15, 25), piecPlus: n(21, 37), zero: n(1.9, 7.5), gospGosc: n(1.2, 1.37), gosp: n(40, 50), mistrzPktM: n(2.25, 2.8) },
  8: { gole: n(3.35, 4.0), remisy: n(14, 25), piecPlus: n(23, 40), zero: n(2.1, 7.8), gospGosc: n(1.2, 1.37), gosp: n(41, 51), mistrzPktM: n(2.3, 2.85) },
  9: { gole: n(3.45, 4.15), remisy: n(13, 24), piecPlus: n(25, 42), zero: n(1.8, 7.4), gosp: n(41, 51), mistrzPktM: n(2.3, 2.9) },
};
