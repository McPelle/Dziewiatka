// Łatka 2.1.21 — źródła przepisów dyscyplinarnych (KROK 0). Teksty sprawdzone w dokumentach:
//  [RD]   Regulamin Dyscyplinarny PZPN — tekst jednolity z uchwałą Zarządu PZPN nr VII/84 z 13.06.2022 (PDF mzpnkrakow.pl,
//         „reg_dysc_pzpn_21”): art. 20 § 3–4, art. 21 § 2–3 (kary niewykonane w sezonie / edycji pucharu), art. 48 (odstąpienie od
//         kary z automatu przy rażącym naruszeniu Przepisów Gry — „w szczególności … kartka niewłaściwemu zawodnikowi”),
//         art. 49 (kara za czyn niedostrzeżony przez sędziego — zapis wideo, sprawozdanie obserwatora/delegata), art. 141
//         (rygor natychmiastowej wykonalności), art. 144 § 3, 5, 6 (odwołanie: 7 dni, za pośrednictwem organu I instancji,
//         wstrzymuje wykonanie kary, chyba że rygor), art. 145 (kaucja; zwrot tylko przy uwzględnieniu w całości), art. 146
//         (rodzaje orzeczeń II instancji, zakaz reformationis in peius), art. 147 (uzasadnienie z urzędu w 30 dni).
//         Nowszy tekst (styczeń 2026, art. 58, 60, 67 — zweryfikowany wcześniej, generatorDyscypliny/przepisy.ts) nie był
//         dostępny w całości; gdy przepis mógł się zmienić, pole `pewne` = false.
//  [UDR]  UEFA Disciplinary Regulations, edition 2024 (PDF rfef.es): art. 14 ust. 2–4 (rasizm kibiców: co najmniej kara
//         pieniężna i częściowe zamknięcie stadionu albo zakaz sprzedaży biletów kibicom gości; dodatkowo mecze bez publiczności,
//         zamknięcie stadionu, walkower, odjęcie punktów; mecz zawieszony przez sędziego — walkower), art. 25 (recydywa: 2 lata),
//         art. 60 (odwołanie: 3 dni, 1 000 €), art. 61 (niedopuszczalne od automatycznej pauzy za wykluczenie), art. 62 (odwołanie
//         nie wstrzymuje wykonania; przewodniczący może wstrzymać na wniosek), art. 65 (utrzymuje, zmienia, uchyla; bez pogorszenia),
//         art. 67 ust. 2 (pauzy za kartki odbywane przed innymi).
//  [IFAB] Przepisy Gry IFAB, Przepis 10.2 (procedura serii rzutów karnych: dwa rzuty monetą — bramka, kolejność).
import type { Zrodlo } from "../generatorDyscypliny/przepisy";

export const KARY_NIEWYKONANE: Zrodlo & { ligaZolte: "kasowane"; ligaInne: "przechodza"; pucharZolte: "kasowane"; pucharInne: "przechodza" } = {
  ligaZolte: "kasowane", ligaInne: "przechodza", pucharZolte: "kasowane", pucharInne: "przechodza",
  zrodlo: "RD PZPN (tekst z uchwałą VII/84), art. 20 § 3–4 i art. 21 § 2–3 — niewykonana pauza za czerwoną przechodzi na kolejny sezon/edycję; pauza za napomnienia nie — zamiast niej opłata jak za kolejną żółtą",
  pewne: true,
};
/** Kolejność odbywania pauz: najpierw za kartki. UEFA — art. 67 ust. 2; PZPN — PRZYJĘTO tak samo (brak przepisu w RD). */
export const KOLEJNOSC_PAUZ: Zrodlo = { zrodlo: "UEFA DR 2024 art. 67 ust. 2 (pauza za kartki przed innymi); w PZPN przyjęto tak samo", pewne: false };

export const ODWOLANIE_PZPN: Zrodlo & { dni: number; wstrzymuje: boolean; uzasadnienieDni: number } = {
  dni: 7, wstrzymuje: true, uzasadnienieDni: 30,
  zrodlo: "RD PZPN art. 144 § 3, 5, 6 (7 dni; za pośrednictwem organu I instancji; wstrzymuje wykonanie kary, chyba że rygor natychmiastowej wykonalności — art. 141), art. 147 (uzasadnienie w 30 dni)",
  pewne: true,
};
/** Kaucja od odwołania od orzeczeń dyscyplinarnych (RD art. 145 § 1): Ekstraklasa 2000, I liga 1000, II liga 750, III liga 500,
 *  pozostałe kluby 150, osoby fizyczne (z wyjątkiem kibiców) 350 zł; zwrot tylko przy uwzględnieniu w całości (§ 3). */
export const KAUCJA_PZPN: Zrodlo & { klub: (poziom: number) => number; osoba: number } = {
  klub: (p) => (p <= 1 ? 2000 : p === 2 ? 1000 : p === 3 ? 750 : p === 4 ? 500 : 150), osoba: 350,
  zrodlo: "RD PZPN art. 145 § 1 pkt 1–7 i § 3", pewne: true,
};
export const ODWOLANIE_UEFA: Zrodlo & { dni: number; oplataEur: number; wstrzymuje: boolean } = {
  dni: 3, oplataEur: 1000, wstrzymuje: false,
  zrodlo: "UEFA DR 2024 art. 60 ust. 2 i 4, art. 62 (bez skutku wstrzymującego; przewodniczący może wstrzymać na umotywowany wniosek)", pewne: true,
};
export const DYSKRYMINACJA_UEFA: Zrodlo & { recydywaLata: number } = {
  recydywaLata: 2,
  zrodlo: "UEFA DR 2024 art. 14 ust. 2–4 i art. 25 ust. 1 lit. c", pewne: true,
};
export const POMYLKA_OSOBY: Zrodlo = { zrodlo: "RD PZPN art. 48 § 1–2 (kartka dla niewłaściwego zawodnika — odstąpienie od kary z automatu, kara dla sprawcy)", pewne: true };
