// Futsal i piłka plażowa — przepisy łączenia dyscyplin i regulaminy (2.0.6 B). Pola `zrodlo` i `pewnosc` są
// dokumentacją (README, testy) — UI ich nie pokazuje. Luki opisane w README.md tego katalogu.
export interface ZasadaFP { kod: string; tresc: string; zrodlo: string; pewnosc: "zweryfikowane" | "model" }

export const LACZENIE = {
  sezonOd: { m: 7, d: 1 }, sezonDo: { m: 6, d: 30 },  // sezon rozgrywkowy 1 lipca – 30 czerwca
  maxKlubowSezon: 3,                                    // łącznie we wszystkich dyscyplinach
  maxKlubowDyscyplina: 2,
  maxKlubowDrugiejDyscypliny: 1,
  dniPoCofnieciu: 7,                                    // utrata prawa gry po cofnięciu zgody
};
export const PLAZA_2026 = {
  kadraMax: 24, dopisaniWSezonie: 3, protokolMin: 3, protokolMax: 12, polakowNaBoisku: 3, mlodziezowcy: 3, rocznikMlodziezowca: 2004,
  rocznikU21: 2005, walkower: [5, 0] as [number, number], karaCzerwona: "2 minuty gry w osłabieniu",
  pauzaZolte: "druga żółta kartka — jeden mecz pauzy; czwarta i każda kolejna — jeden mecz",
  ekstraklasaDruzyn: 10, mpAwans: 8, licencjaTrenera: "UEFA C",
  wpisowe: { ekstraklasa: 1000, liga1: 500, pp: 500, mmpU21: 0, mpKobiet: 500, ppKobiet: 300, ekstraklasaKobiet: 300 },
};
export const FUTSAL_MLODZIEZ = { kategorieM: ["U-19", "U-17", "U-15", "U-13"], kategorieK: ["U-19", "U-17", "U-15"], kadraMax: 14, czasEliminacje: "2×10 min", czasFinal: "2×12 min" };

export const ZASADY_FP: ZasadaFP[] = [
  { kod: "macierzysty", tresc: "Klubem macierzystym jest klub piłki 11-osobowej, w którym zawodnik jest uprawniony; drugą dyscyplinę może uprawiać dopiero po uzyskaniu uprawnienia w klubie macierzystym na dany sezon.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024 (łączenie piłki nożnej, futsalu i piłki plażowej)", pewnosc: "zweryfikowane" },
  { kod: "sekcja", tresc: "Jeśli klub macierzysty prowadzi w sezonie drużyny w piłce nożnej i w futsalu, zawodnik nie może grać w futsal w innym klubie — może grać w sekcji futsalu własnego klubu.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "limity", tresc: "W sezonie najwyżej 3 kluby łącznie, najwyżej 2 w jednej dyscyplinie, i tylko jeden klub drugiej dyscypliny.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "amator", tresc: "Amator łączy dyscypliny bez zgody klubu macierzystego.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "zgoda", tresc: "Zawodnik z kontraktem potrzebuje zgody klubu macierzystego, wydawanej w systemie Extranet, nie wcześniej niż po rozpoczęciu sezonu (1 lipca). Cofnięcie zgody — utrata prawa gry w drugiej dyscyplinie po 7 dniach.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "kontrakt", tresc: "Zawodnik z kontraktem w piłce 11-osobowej nie podpisze kontraktu z klubem drugiej dyscypliny — gra tam na zasadach amatorskich (zwrot kosztów).", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "zmianaKlubu", tresc: "Zmiana klubu macierzystego wygasza prawo gry w drugiej dyscyplinie — potrzebna nowa zgoda nowego klubu.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "ekwiwalent", tresc: "Ekwiwalent za wyszkolenie przysługuje wyłącznie klubowi macierzystemu.", zrodlo: "Uchwała PZPN VII/104 z 30.07.2024", pewnosc: "zweryfikowane" },
  { kod: "klauzula", tresc: "Umowa z klubem może zawierać zapis o drugiej dyscyplinie: dozwolona, za zgodą albo zakazana (wtedy klub zgody nie wyda).", zrodlo: "model gry — praktyka kontraktowa, bez wzoru w przepisach", pewnosc: "model" },
  { kod: "plazaJednaDruzyna", tresc: "Piłka plażowa: w sezonie zawodnik gra w rozgrywkach PZPN tylko w jednej drużynie — gra w dwóch oznacza walkower 0:5 dla rywala.", zrodlo: "Uchwała PZPN II/29 z 19.02.2026 — Regulamin Rozgrywek Piłki Plażowej 2026", pewnosc: "zweryfikowane" },
  { kod: "plazaKadra", tresc: "Piłka plażowa: kadra do 24 zawodników (w trakcie sezonu można dopisać 3 spoza klubu), w protokole 3–12, na boisku co najmniej 3 Polaków; w Ekstraklasie i MP 3 młodzieżowcy w protokole.", zrodlo: "Uchwała PZPN II/29 z 19.02.2026", pewnosc: "zweryfikowane" },
  { kod: "plazaKartki", tresc: "Piłka plażowa: druga żółta kartka w rozgrywkach — mecz pauzy, czwarta i każda kolejna — mecz pauzy; czerwona kartka — 2 minuty gry w osłabieniu.", zrodlo: "Uchwała PZPN II/29 z 19.02.2026", pewnosc: "zweryfikowane" },
  { kod: "plazaLaczenie", tresc: "Łączenie piłki plażowej z kontraktem w piłce 11-osobowej — jak w futsalu: amator bez zgody, zawodnik z kontraktem za zgodą klubu.", zrodlo: "model gry — regulamin plażowy 2026 nie reguluje łączenia z piłką 11-osobową; przyjęto analogię z uchwałą o łączeniu dyscyplin", pewnosc: "model" },
  { kod: "futsalMlodziez", tresc: "Młodzieżowe Mistrzostwa Polski w futsalu: mężczyźni U-19, U-17, U-15, U-13, kobiety U-19, U-17, U-15; kadra do 14 zawodników, mecze 2×10 min (finał 2×12).", zrodlo: "Uchwała PZPN II/28 z 11.08.2025 — MMP w Futsalu", pewnosc: "zweryfikowane" },
  { kod: "zmeczenie", tresc: "Futsal i plaża obciążają: mecz to wysiłek wysokiej intensywności; dwa mecze dzień po dniu podnoszą ryzyko urazu.", zrodlo: "model gry na podstawie literatury (Impellizzeri 2008 o obciążeniu; Lejeune 1998 o kosztach biegu w piasku)", pewnosc: "model" },
  { kod: "transfer", tresc: "Futsal rozwija przyjęcie, drybling w tłoku i szybkość decyzji; plaża — równowagę, skoczność i siłę nóg.", zrodlo: "model gry na podstawie literatury (Travassos 2018 o futsalu w szkoleniu piłkarzy)", pewnosc: "model" },
];
