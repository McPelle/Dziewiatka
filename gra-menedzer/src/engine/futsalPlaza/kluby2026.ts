// 2.1.18 (H6/H7): prawdziwe kluby i terminarz fazy zasadniczej Futsal Ekstraklasy 2026/27 — z oficjalnego terminarza
// futsalekstraklasa.pl (spółka Futsal Ekstraklasa, PZPN). Miasta — z nazw klubów i oficjalnych zapowiedzi meczów. Siła drużyn — model.
// Data kolejki = data z nagłówka kolejki. Pary dokładnie jak w opublikowanym terminarzu (README: uwaga o kolejkach 13 i 28).
// Źródła tylko w README, nie w UI. Dane generowane skryptem z zapisu terminarza (nie edytować ręcznie bez źródła).
export const KLUBY_FE_2026: { nazwa: string; miasto: string; woj: string }[] = [
  { nazwa: "AZS UŚ Katowice", miasto: "Katowice", woj: "śląskie" },
  { nazwa: "BSF ABJ Bochnia", miasto: "Bochnia", woj: "małopolskie" },
  { nazwa: "Constract Olsztyn", miasto: "Olsztyn", woj: "warmińsko-mazurskie" },
  { nazwa: "ENEA Red Dragons Pniewy", miasto: "Pniewy", woj: "wielkopolskie" },
  { nazwa: "FC Reiter Toruń", miasto: "Toruń", woj: "kujawsko-pomorskie" },
  { nazwa: "Futsal Wiara Lecha", miasto: "Poznań", woj: "wielkopolskie" },
  { nazwa: "Futsal Świecie", miasto: "Świecie", woj: "kujawsko-pomorskie" },
  { nazwa: "GI Malepszy Leszno", miasto: "Leszno", woj: "wielkopolskie" },
  { nazwa: "Jagiellonia Białystok", miasto: "Białystok", woj: "podlaskie" },
  { nazwa: "Jaxan Śląsk Wrocław", miasto: "Wrocław", woj: "dolnośląskie" },
  { nazwa: "KKF Motus Kazimierza Wielka", miasto: "Kazimierza Wielka", woj: "świętokrzyskie" },
  { nazwa: "Legia Warszawa", miasto: "Warszawa", woj: "mazowieckie" },
  { nazwa: "Piast Gliwice", miasto: "Gliwice", woj: "śląskie" },
  { nazwa: "Rekord Bielsko-Biała", miasto: "Bielsko-Biała", woj: "śląskie" },
  { nazwa: "TEXOM EUROBUS PRZEMYŚL", miasto: "Przemyśl", woj: "podkarpackie" },
  { nazwa: "We-Met Futsal Club Gmina Sierakowice", miasto: "Sierakowice", woj: "pomorskie" },
];
/** Daty 30 kolejek (sezon 2026/27). */
export const TERMINY_FE_2026: string[] = ["2026-08-29", "2026-09-05", "2026-09-12", "2026-09-16", "2026-09-19", "2026-09-26", "2026-10-03", "2026-10-07", "2026-10-10", "2026-10-24", "2026-10-31", "2026-11-21", "2026-11-28", "2026-12-05", "2026-12-12", "2027-01-10", "2027-01-13", "2027-01-16", "2027-01-23", "2027-01-30", "2027-02-03", "2027-02-13", "2027-02-20", "2027-03-06", "2027-03-13", "2027-03-20", "2027-03-27", "2027-04-03", "2027-04-10", "2027-04-24"];
/** Pary [gospodarz, gość] (indeksy w KLUBY_FE_2026), 30 kolejek po 8 meczów. */
export const TERMINARZ_FE_2026: [number, number][][] = [
  [[5,9],[12,11],[3,13],[0,6],[10,2],[8,4],[15,14],[7,1]],
  [[14,5],[8,12],[4,13],[1,15],[9,3],[11,0],[2,7],[6,10]],
  [[12,4],[3,14],[0,8],[13,9],[10,11],[7,6],[5,1],[15,2]],
  [[14,13],[2,5],[6,15],[12,0],[4,9],[1,3],[11,7],[8,10]],
  [[5,6],[0,4],[13,1],[10,12],[7,8],[3,2],[15,11],[9,14]],
  [[11,5],[8,15],[0,10],[1,9],[12,7],[4,14],[6,3],[2,13]],
  [[3,11],[13,6],[9,2],[14,1],[10,4],[5,8],[15,12],[7,0]],
  [[12,5],[0,15],[2,14],[6,9],[10,7],[4,1],[11,13],[8,3]],
  [[1,2],[3,12],[5,0],[13,8],[15,10],[7,4],[14,6],[9,11]],
  [[11,14],[8,9],[4,2],[7,15],[10,5],[6,1],[0,3],[12,13]],
  [[13,0],[5,7],[1,11],[3,10],[2,6],[15,4],[8,14],[9,12]],
  [[10,13],[8,1],[0,9],[7,3],[11,2],[15,5],[4,6],[12,14]],
  [[3,15],[9,10],[5,4],[14,0],[2,8],[1,12],[13,7],[6,11]],
  [[4,11],[15,13],[10,14],[8,6],[0,1],[9,7],[5,3],[12,2]],
  [[7,14],[2,0],[9,15],[1,10],[3,4],[11,8],[13,5],[6,12]],
  [[13,3],[11,12],[1,7],[9,5],[2,10],[14,15],[6,0],[4,8]],
  [[0,11],[3,9],[13,4],[10,6],[12,8],[7,2],[15,1],[5,14]],
  [[1,5],[11,10],[8,0],[4,12],[2,15],[9,13],[14,3],[6,7]],
  [[13,14],[0,12],[3,1],[5,2],[9,4],[10,8],[7,11],[15,6]],
  [[12,10],[4,0],[2,3],[14,9],[8,7],[6,5],[1,13],[11,15]],
  [[3,6],[9,1],[13,2],[10,0],[7,12],[14,4],[15,8],[5,11]],
  [[0,7],[12,15],[11,3],[8,5],[4,10],[1,14],[2,9],[6,13]],
  [[5,12],[13,11],[1,4],[3,8],[9,6],[7,10],[14,2],[15,0]],
  [[0,5],[12,3],[10,15],[2,1],[8,13],[11,9],[6,14],[4,7]],
  [[13,12],[3,0],[9,8],[5,10],[1,6],[14,11],[2,4],[15,7]],
  [[0,13],[12,9],[4,15],[11,1],[10,3],[14,8],[7,5],[6,2]],
  [[13,10],[1,8],[3,7],[9,0],[5,15],[2,11],[14,12],[6,4]],
  [[12,1],[4,5],[11,6],[14,0],[10,9],[7,13],[8,2],[15,3]],
  [[13,15],[7,9],[3,5],[1,0],[14,10],[11,4],[2,12],[6,8]],
  [[14,7],[8,11],[0,2],[10,1],[12,6],[4,3],[15,9],[5,13]],
];
/** Czy liga ma prawdziwe dane (kluby + terminarz) z oficjalnego terminarza. */
export const realneFE = (kod: string, rok: number) => kod === "fEkstra" && rok === 2026;

/** 2.1.19 (H6): Ekstraklasa piłki plażowej 2026 — kluby potwierdzone przez źródło związkowe: Kujawsko-Pomorski ZPN, „Historyczny sukces Zgody
 *  Chodecz Beach Soccer Team!” (kpzpn.pl, 18.08.2026) — finały Mistrzostw Polski 6–8.08.2026, Stadion Letni w Gdańsku: mistrz KP Łódź (obrońca
 *  tytułu), w finale 2:0 z BSC Termy Poddębice, 3. Zgoda Chodecz BST (7:3 z Hemako Sztutowo w meczu o 3. miejsce), w grupie Zgody także
 *  BSC Laktoza Łyszkowice i MUKS Włókniarz Pabianice; „dwa turnieje Ekstraklasy w sezonie 2026” przed finałami. Wszystkie te kluby grały w finałach
 *  (miejsca 1–8 Ekstraklasy — regulamin II/29 z 19.02.2026, art. 2 ust. 3), więc są w Ekstraklasie 2026. Pozostałe drużyny ligi — MODEL (brak
 *  listy w źródłach oficjalnych). Wyniki w grze — z symulacji (jak w Futsal Ekstraklasie). */
export const KLUBY_PE_2026: { nazwa: string; miasto: string; woj: string }[] = [
  { nazwa: "KP Łódź", miasto: "Łódź", woj: "łódzkie" },
  { nazwa: "BSC Termy Poddębice", miasto: "Poddębice", woj: "łódzkie" },
  { nazwa: "Zgoda Chodecz BST", miasto: "Chodecz", woj: "kujawsko-pomorskie" },
  { nazwa: "Hemako Sztutowo", miasto: "Sztutowo", woj: "pomorskie" },
  { nazwa: "BSC Laktoza Łyszkowice", miasto: "Łyszkowice", woj: "łódzkie" },
  { nazwa: "MUKS Włókniarz Pabianice", miasto: "Pabianice", woj: "łódzkie" },
];
export const realnePE = (kod: string, rok: number) => kod === "pEkstra" && rok === 2026;
