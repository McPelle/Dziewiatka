// Generator reprezentacji Polski (PZPN): kadry A, U-21, U-20, U-19, U-18, U-17, U-16, U-15 — prawdziwe sztaby, roczniki,
// rozgrywki i terminarze 2026/27 (Liga Narodów, el. EURO 2028, ME U-21 2027, Elite League U-20, el. ME U-19/U-17, Syrenka),
// dalej cykl UEFA/FIFA; powołania z całej puli Polaków gry (+ kadrowicze zagraniczni), mecze, tabele, ranking FIFA,
// tryb selekcjonera. Haki:
//  • reprezentacjeDnia(s)          — engine/dzien.ts → dalejDzien (dzień po dniu)
//  • reprezentacjeDo(s, data)      — engine/sezon.ts → zagrajKolejke (zamiast czasNaKadre/przerwaNaKadre)
//  • naKadrzePrzedSkladem(s, data) — engine/sezon.ts po pzpnPrzedSkladem (Twoi zawodnicy na zgrupowaniu niedostępni)
//  • reprezentacjeNowySezon(s)     — engine/sezon.ts → nowySezon (zamiast turniejReprezentacji)
//  • migrujReprezentacje(s)        — ui/zapis.ts (stare zapisy)
export { stanReprezentacji, reprezentacjeDo, reprezentacjeDnia, reprezentacjeNowySezon, naKadrzePrzedSkladem, migrujReprezentacje, ustawReprezentacje, reprezentacjeAktywne,
  sluchaczeReprezentacji, miejsceRankingu, LIMIT_TYG_R, selekcjoner } from "./studio";
export { przyjmijOfertePZPN, odrzucOfertePZPN, rezygnujZKadry, ustawPowolania, moznaProwadzic, tematyKadry } from "./selekcjoner";
export { kandydaci, ocenaKandydata } from "./pula";
export { tabelaGrupy, meczeRozgrywek, oknaSezonu, dataSlownie, dataKrotko } from "./rozgrywki";
export { KADRY, SZTABY, SCIEZKA_PZPN, PREZES_PZPN } from "./dane";
export { KRAJ, dop, zKrajem, wKraju } from "./kraje";
export { KATEGORIE, type Kat, type MeczR, type RozgrywkiR, type StanReprezentacji, type ZgrupowanieR, type KadrowiczPoza } from "./typy";
export { KOMPLETY_2026, HISTORIA_STROJOW, STROJE_KADR, TRZECI_2026, NASTEPNY_CYKL, ZRODLA_STROJOW, strojeKadry, kompletyPola, kompletyBramkarzy, herbKadryUri, kompletNaMecz, strojeRywala, rejestrujStrojeRywali, rozniceBarw, type KompletR, type StrojRywala, type StrojeRywala, type WyborKompletu } from "./stroje";
export { BIOGRAMY, sztabKadry, wiekOsoby, ZRODLO_SZTABU, type Biogram, type CzlonekSztabu } from "./sztabOsoby";
export { REGULAMINY, regulaminDla, type Regulamin } from "./regulaminy";
export { powolaniNaDzien, powolaniaPolskie, naKadrze, rejestrujPowolania, kwalifikujeSieDoPolski, opisPowolania, type PowolanieInfo } from "./powolaniaApi";
export { emblematRozgrywek } from "./emblematy";
export { budowaKadrowicza, posturaKadrowicza } from "./budowaKadry";
export { zaplanujKonsultacje, klubMozeZatrzymac, kolizjaZLiga, decydujeKlubAI, decyzjaKlubuAI, zatrzymajWKlubie, puscNaKadre, graRegularnie, POWOD_ODMOWY_KLUBU } from "./zwolnienia";
