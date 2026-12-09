// Kołnierze z PRAWDZIWYCH strojów 2026/27 (tylko tam, gdzie krój jest opisany w źródłach). Reszta kompletów tych drużyn —
// generator z profilu realnego producenta (profile.ts PRODUCENT_REALNY) i podpowiedzi kroju z danych.
// Źródła (dostęp 9.12.2026, tylko odczyt):
//  [F] flashscore.pl/wiadomosci/wszystkie-koszulki-klubow-ekstraklasy-sezon-2026-27/b1Vw1eZO/ — przegląd koszulek Ekstraklasy
//  [H] footyheadlines.com/league/Ekstraklasa — artykuły o kompletach 26/27 (opisy kroju: „crew neck”, „buttoned collar”…)
//  [R] src/engine/generatorReprezentacji/stroje.ts — Polska 2026 (opis kompletów z prezentacji PZPN/producenta)
// Kolory: role palety kompletu (0 dodatek, 1 baza, 2.. neutralne) albo bezwzględne „#rrggbb” z opisu.
import type { RolaKompletuK, SzablonKolnierza } from "./typy";

type Realny = Partial<SzablonKolnierza> & Pick<SzablonKolnierza, "typ">;
const ZLOTO = "#c9a227", CZARNY = "#151515", BIALY = "#f4f4f2";

export const KOLNIERZE_REALNE: Record<string, Partial<Record<RolaKompletuK, Realny>>> = {
  // [F] „guzik na okrągłym kołnierzyku”; [H] trzeci: „classic white buttoned collar”
  "Cracovia": { dom: { typ: "henley", szer: 12, glab: 46, guziki: 1, gs: 0, c1: 0 }, trzeci: { typ: "polo", szer: 22, glab: 62, guziki: 2, c1: BIALY } },
  // [F] „Półotwarty kołnierzyk polo ma czarne wcięcie imitujące serek”; [H] trzeci: „black and yellow … collar trim”
  "GKS Katowice": { dom: { typ: "stojka", szer: 20, glab: 70, c1: 0, lam: true, c3: CZARNY }, trzeci: { typ: "okragly", szer: 12, pasy: 2, uklad: 0, c1: CZARNY, c2: "#f2c500", c3: CZARNY } },
  // [F] wyjazdowy: „czerwony kołnierzyk”; [H] Barbórka: „fold-over polo collar” ze złotym obszyciem i napisem wewnątrz kołnierza
  "Górnik Zabrze": { wyj: { typ: "okragly", szer: 13, c1: "#c8102e" }, trzeci: { typ: "polo", szer: 24, glab: 66, guziki: 2, lam: true, c3: ZLOTO, wst: 3, c2: ZLOTO, c1: 0 } },
  // [H] wyjazdowy: „classic polo collar with button detailing” (bordowe wykończenie)
  "Jagiellonia Białystok": { wyj: { typ: "polo", szer: 22, glab: 64, guziki: 2, c1: "#7a1f2b", gs: 0 } },
  // [H] trzeci: „Black accents detail the crew neck”
  "Lech Poznań": { trzeci: { typ: "okragly", szer: 12, c1: CZARNY } },
  // [F] domowy: „szeroki czarny kołnierzyk”
  "Legia Warszawa": { dom: { typ: "okragly", szer: 17, c1: CZARNY } },
  // [F] „trójkolorowy kołnierzyk i rękawki”
  "Motor Lublin": { dom: { typ: "okragly", szer: 13, pasy: 2, uklad: 0, c1: "#1d4f9c", c2: BIALY, c3: "#f2c500" } },
  // [F] „współgrając z kołnierzykiem polo”
  "Pogoń Szczecin": { dom: { typ: "polo", szer: 22, glab: 60, guziki: 1, c1: 0 } },
  // [F] wyjazdowy: „kołnierzyk czerwony z wierzchu i niebieski od spodu”
  "Raków Częstochowa": { wyj: { typ: "okragly", szer: 13, c1: "#c8102e", lam: true, c3: "#1d4f9c" } },
  // [F] domowy: „Kołnierzyk polo ze złoceniami”, wyjazdowy: „Prostszy kołnierzyk w delikatny serek”
  "Śląsk Wrocław": { dom: { typ: "polo", szer: 22, glab: 62, guziki: 2, lam: true, c3: ZLOTO, c1: 0 }, wyj: { typ: "V", szer: 12, glab: 40, c1: 0 } },
  // [H] domowy: „White detailing on the crew-neck collar”; [F] wyjazdowy: „Nie ma też rozłożystego kołnierzyka polo”
  "Wisła Kraków": { dom: { typ: "okragly", szer: 12, c1: BIALY }, wyj: { typ: "okragly", szer: 11, c1: 0, gladki: true } },
  // [R] Polska 2026: domowy „czerwony dekolt w serek (V)”, wyjazdowy „dekolt w serek w barwie koszulki”; bramkarskie — „okrągły”
  "repr:Polska:A": { dom: { typ: "V", szer: 13, glab: 56, c1: "#dc143c" }, wyj: { typ: "V", szer: 13, glab: 56, c1: 1, gladki: true } },
};
