// Sprawdzone braki mechanizmów województw (audyt parytetu, 03.12.2026) — żeby macierz odróżniała „do zrobienia” od
// „sprawdzono: w rzeczywistości nie istnieje / nie znaleziono w publicznych źródłach”. Nic tu nie trafia do gry.
//   nie-dotyczy     — regulamin ZPN wyklucza mechanizm (np. Puchar Polski bez etapu podokręgów, brak baraży),
//   nie-znaleziono  — szukano w publicznych źródłach (strona ZPN, wyszukiwarka) i nie znaleziono; do ponownego sprawdzenia.
// Klucz = nazwa mechanizmu z macierzy (parytet), potem województwo.
export interface Sprawdzone { status: "nie-dotyczy" | "nie-znaleziono"; powod: string; zrodlo?: string }

const PP_BEZ_PODOKREGOW = (regulamin: string, zrodlo?: string): Sprawdzone => ({ status: "nie-dotyczy", powod: `Puchar Polski ZPN bez finałów podokręgów — ${regulamin}`, zrodlo });
const SP = (strona: string): Sprawdzone => ({ status: "nie-znaleziono", powod: `regionalnego Superpucharu nie znaleziono (wyszukiwarka ${strona}: tylko Superpuchar Polski / futsal)` });
const PL = (gdzie: string): Sprawdzone => ({ status: "nie-znaleziono", powod: `plebiscytu piłkarskiego ZPN nie znaleziono (${gdzie}); plebiscyty wielosportowe mediów pominięte (zasada: bez prawdziwych mediów)` });

export const SPRAWDZONE: Record<string, Record<string, Sprawdzone>> = {
  "puchary podokręgów": {
    "kujawsko-pomorskie": PP_BEZ_PODOKREGOW("podokręgi Toruń i Włocławek wyłaniają po 4 drużyny do 1/8 finału, bez finału podokręgu (Regulamin WPP K-PZPN 2026/27 pkt 3.11, 5.2)", "https://kpzpn.pl/wp-content/uploads/2026/06/Rozgrywki-o-Puchar-Polski.pdf"),
    pomorskie: PP_BEZ_PODOKREGOW("etap terytorialny wyłania kwoty do 1/8 (Gdańsk 10, Słupsk 4, Malbork 2), bez finału podokręgu (Regulamin PP Pomorskiego ZPN 2026/27)", "https://storage.sbmsvc.com/pomorski-zpn/documents/2._Regulamin_rozgrywek_w_pi%C5%82k%C4%99_no%C5%BCn%C4%85_o_Puchar_Polski_Pomorskiego_ZPN_na_sezon__2VhuzIX.pdf"),
    podlaskie: PP_BEZ_PODOKREGOW("jeden cykl wojewódzki bez etapu podokręgów (Regulamin PP Podlaskiego ZPN 2026/27)", "https://podlaskizpn.org/wp-content/uploads/2026/07/Regulamin-rozgrywek-Pucharu-Polski-na-sezon-2026-2027-poprawkiRakowski-.pdf"),
    "warmińsko-mazurskie": PP_BEZ_PODOKREGOW("rundy w grupach terytorialnych, bez podokręgów (Regulamin WPP WMZPN 2026/27)"),
    zachodniopomorskie: PP_BEZ_PODOKREGOW("rundy z losowaniem terytorialnym w drabince wojewódzkiej (Regulamin PP ZZPN 2026/27)", "https://zzpn.pl/images/WGiE/regulaminy/2026_2027/REGULAMIN_ROZGRYWEK_O_PUCHAR_POLSKI_2026__2027_v1.pdf"),
    "świętokrzyskie": PP_BEZ_PODOKREGOW("jeden cykl wojewódzki — losowanie par przez Wydział Gier ŚZPN od I rundy, bez etapu podokręgów (Regulamin PP na szczeblu ŚZPN 2026/27, art. 3, § 5–6)", "https://szpnkielce.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-Pucharu-Polski-na-szczeblu-SZPN-sezon-2026-2027.pdf"),
  },
  "superpuchar ZPN": {
    "kujawsko-pomorskie": { status: "nie-znaleziono", powod: "regionalnego Superpucharu nie znaleziono — ponownie 03.12.2026: wyszukiwarka wpisów kpzpn.pl (wp-json) „superpuchar”, „super puchar”, „superpucharu” — tylko Superpuchar Polski (futsal kobiet, sędziowie, bilety); pl.wikipedia — brak", zrodlo: "https://kpzpn.pl/wp-json/wp/v2/posts?search=superpuchar" },
    lubuskie: { status: "nie-znaleziono", powod: "regionalnego Superpucharu nie znaleziono — ponownie 03.12.2026: wyszukiwarka wpisów lubuskizpn.pl (wp-json) „superpuchar”, „super puchar”, „superpucharu” — tylko Superpuchar Polski i Puchar Prezesa LZPN (młodzież); pl.wikipedia — brak", zrodlo: "https://lubuskizpn.pl/wp-json/wp/v2/posts?search=superpuchar" },
    podkarpackie: SP("podkarpackizpn.pl"), podlaskie: { status: "nie-znaleziono", powod: "regionalnego Superpucharu nie znaleziono (podlaskizpn.org: tylko Superpuchar Polski i „Superpuchar Podlaskiej Ligi Piłkarskiej” — amatorskiej ligi pod patronatem ZPN)" },
    "śląskie": SP("slzpn.pl"), "warmińsko-mazurskie": SP("wmzpn.pl"), zachodniopomorskie: SP("zzpn.pl"),
    "małopolskie": { status: "nie-znaleziono", powod: "brak w danych i w wyszukiwarce malopolskizpn.pl (strona zwraca stronę zastępczą)" },
    pomorskie: { status: "nie-znaleziono", powod: "pomorskifutbol.pl bez wyszukiwarki; brak relacji w wynikach wyszukiwania" },
    opolskie: { status: "nie-znaleziono", powod: "regionalnego Superpucharu nie znaleziono (wyszukiwarka pilkaopolska.pl, 03.12.2026: tylko Superpuchar Polski / futsal; regulamin rozgrywek OZPN 2026/27 go nie przewiduje)", zrodlo: "https://pilkaopolska.pl/?s=superpuchar" },
    "świętokrzyskie": { status: "nie-znaleziono", powod: "regionalnego Superpucharu nie znaleziono (wyszukiwarka szpnkielce.pl, 03.12.2026: „superpuchar” — 0 wyników; „puchar” — tylko Puchar Polski ŚZPN i futsal)", zrodlo: "https://szpnkielce.pl/?s=superpuchar" },
  },
  plebiscyty: {
    "dolnośląskie": PL("dzpn.pl: „plebiscyt”, „gala” — tylko gala 80-lecia DZPN"), "kujawsko-pomorskie": PL("kpzpn.pl"), podlaskie: PL("podlaskizpn.org"),
    "śląskie": PL("slzpn.pl"), zachodniopomorskie: PL("zzpn.pl; plebiscyty Urzędu Marszałkowskiego i dziennika są wielosportowe"),
    "świętokrzyskie": PL("„Świętokrzyskie Gwiazdy Sportu” — wielosportowy, organizują media"), pomorskie: PL("pomorskifutbol.pl bez wyszukiwarki"),
  },
  "baraże": {
    lubuskie: { status: "nie-dotyczy", powod: "Regulamin rozgrywek LZPN 2026/27 art. 17 § 20: awanse bezpośrednie (najlepsi wicemistrzowie wg bilansu), baraż tylko PZPN o III ligę dla wicemistrza IV ligi (obsługiwany centralnie)", zrodlo: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-IV-ligi-i-nizsz.klas-rozgr.Sezon-2026-2027.pdf" },
    opolskie: { status: "nie-dotyczy", powod: "Regulamin rozgrywek OZPN 2026/27 § 21: awanse bezpośrednie (IV liga — mistrz; okręgówka i klasa A — mistrz i wicemistrz; klasa B — mistrz), baraż PZPN o III ligę dla wicemistrza IV ligi (obsługiwany centralnie); jedyny baraż regionalny — dwumecz 13. drużyn grup okręgowych o utrzymanie, tylko przy nieparzystej liczbie spadkowiczów (ust. 5–8) — opisany w regulyZpn OPO:OKR>A (silnik nie ma typu baraż o utrzymanie, hak: engine/sezon.ts barazZpn)", zrodlo: "https://pilkaopolska.pl/download/regulamin-rozgrywek-4-ligi-i-klas-nizszych-2024-2025/?wpdmdl=37243" },
  },
};
