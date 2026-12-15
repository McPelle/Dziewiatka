// Źródła generatora pucharów (sezon 2026/27). Każda reguła, termin i kwota w generatorze ma tu swój adres URL.
// Zasada prawdy jak w data/nagrodyCentralne.ts: czego nie potwierdzono — nie wymyślamy (tylko „szacunkowo”, z dopiskiem).
export interface ZrodloPP { url: string; opis: string; pewnosc?: "potwierdzone" | "wtorne" | "szacunek" }

/** PZPN — regulamin STS Pucharu Polski 2026/27 (uchwała VI/79 z 14.05.2026) — tekst pobrany i przeczytany 03.12.2026. */
export const REG_PZPN: ZrodloPP = { url: "https://www.pzpn.pl/public/system/files/site_content/635/7379-Regulamin%20Pucharu%20Polski%202026-2027.pdf",
  opis: "Regulamin PP 2026/27 (uchwała VI/79): pkt 1–2 (etap I w ZPN 2025/26 → 16 zdobywców), 4 (runda wstępna: 2. liga + 15.–18. 1. ligi, schemat par), 5 (I runda, 5 drużyn UEFA od 1/16), 6–10 (gospodarz — niższa klasa, finał 2.05.2027 PGE Narodowy), 11 (koszyki), 12.1–12.10 (dogrywka, 5 zmian + 6. w dogrywce, kartki), 14 (nagrody)", pewnosc: "potwierdzone" };
/** PZPN — regulamin PP 2025/26 (uchwała III/40 z 31.03.2025): przy 4 drużynach UEFA runda wstępna = 18 drużyn 2. ligi + miejsca 17–18
 *  1. ligi (schemat 17**–18*, 18**–17*, 1*–16* … 8*–9*), I runda — 1. liga 1–16; tekst pobrany i przeczytany 15.12.2026 (łatka 1.6.5). */
export const REG_PZPN_2526: ZrodloPP = { url: "https://pzpn.pl/public/system/files/site_content/635/6577-Regulamin%20Pucharu%20Polski%202025-2026.pdf",
  opis: "Regulamin PP 2025/26: pkt 4.1–4.2 (runda wstępna przy 4 drużynach UEFA: 2. liga + 17.–18. 1. ligi, schemat par) — wzór dla sezonów gry, w których Polska ma w pucharach UEFA inną liczbę drużyn niż 5", pewnosc: "potwierdzone" };
/** PZPN — terminarz Betclic 1. Ligi, STS Pucharu Polski i Superpucharu 2026/27 (kalendarz z terminami PP). */
export const TERMINARZ_PZPN: ZrodloPP = { url: "https://www.pzpn.pl/public/system/files/articles/13659/7297-Terminarz%20rozgrywek%20%20-%20sezon%202026%20-%202027%20B1L+PP.pdf",
  opis: "Terminy PP 2026/27: runda wstępna 4–6.08.2026, I runda 1–3.09, 1/16 27–29.10, 1/8 1–3.12.2026, 1/4 2–4.03.2027, 1/2 6–8.04, finał 2.05.2027; Superpuchar 16.07.2026; okna FIFA i tygodnie UEFA", pewnosc: "potwierdzone" };
export const WYNIKI_PP_2627: ZrodloPP = { url: "https://www.flashscore.pl/wiadomosci/znamy-wyniki-losowania-i-rundy-pucharu-polski-nie-brakuje-ciekawych-par/0EBcaxun/",
  opis: "I runda STS PP 2026/27 (1–3.09.2026): 27 par, m.in. Widzew II, Górnik II, Wisła II Płock, Korona II — drużyny rezerw zdobywców PP ZPN grają na szczeblu centralnym", pewnosc: "wtorne" };
export const SUPERPUCHAR_2026: ZrodloPP = { url: "https://www.pap.pl/aktualnosci/lech-poznan-z-pierwszym-trofeum-w-sezonie-superpuchar-dla-kolejorza",
  opis: "Superpuchar Polski 16.07.2026: Lech Poznań – Górnik Zabrze 3:1 (siódmy Superpuchar Lecha)", pewnosc: "potwierdzone" };
export const SUPERPUCHAR_ZASADY: ZrodloPP = { url: "https://pl.wikipedia.org/wiki/Superpuchar_Polski_w_pi%C5%82ce_no%C5%BCnej",
  opis: "Superpuchar: mistrz Polski vs zdobywca PP (przy dublecie — finalista PP), jeden mecz na stadionie mistrza, remis → od razu karne; od 2014 patera", pewnosc: "wtorne" };
export const SUPERPUCHAR_NAGRODY: ZrodloPP = { url: "https://weszlo.com/pzpn-nie-da-nagrod-lech-i-tak-zarobi-kulisy-superpucharu-polski/", opis: "PZPN nie przewiduje nagród finansowych za Superpuchar", pewnosc: "wtorne" };
export const TV_PRZETARG: ZrodloPP = { url: "https://www.pzpn.pl/public/system/files/articles/11124/5363-PP_SPP_ZAPROSZENIE%20DO%20SK%C5%81ADANIA%20OFERT%20DOTYCZ%C4%84CYCH%20NABYCIA%20PRAW%20TELEWIZYJNYCH%20DO%20MECZ%C3%93W%20ROZGRYWEK_PUCHARU%20POLSKI%20M%C4%98%C5%BBCZYZN%20W%20PI%C5%81CE%20NO%C5%BBNEJ%20ORAZ%20SUPERPUCHARU%20POLSK.pdf",
  opis: "Przetarg PZPN na prawa TV do PP i Superpucharu w sezonach 2024/25–2026/27", pewnosc: "potwierdzone" };
export const TV_2627: ZrodloPP = { url: "https://xyz.pl/?p=246917", opis: "Prawa TV do PP: TVP (od 1/8 wszystkie mecze; I runda 2026/27: 9 meczów w TVP, 17 w PZPN+). W grze transmisje mają wymyślone stacje (zasada projektu: bez prawdziwych mediów) — fakt zapisany tylko jako źródło.", pewnosc: "wtorne" };
export const UEFA_DOSTEP: ZrodloPP = { url: "https://pl.wikipedia.org/wiki/Puchar_Polski_w_pi%C5%82ce_no%C5%BCnej_m%C4%99%C5%BCczyzn",
  opis: "Zdobywca PP gra w eliminacjach Ligi Europy UEFA (gdy jest w czołowej dwójce ligi — miejsce przechodzi na kolejną drużynę tabeli). Miejsce wylicza generator pucharów europejskich (engine/generatorPucharowEuropejskich).", pewnosc: "wtorne" };
export const HISTORIA_PP: ZrodloPP = { url: "https://www.90minut.pl/strona.php?id=rozgrywki_pp_rekordy", opis: "Historia finałów PP (encyklopedia gry: data/encyklopedia.ts) i zdobywcy PP ZPN 2021/22–2025/26 (data/archiwum, 90minut.pl)", pewnosc: "potwierdzone" };
export const OKNA_FIFA: ZrodloPP = { url: "https://inside.fifa.com/legal/football-regulations/international-match-calendar", opis: "Międzynarodowy kalendarz meczowy FIFA 2026–2030 (okna wrzesień/październik, listopad, marzec) — engine/kalendarz.ts oknaFifa", pewnosc: "potwierdzone" };

/** Regulaminy PP na szczeblu ZPN 2026/27 (etap I → zdobywca do STS PP 2027/28) + finały 2025/26 (terminy, trofea). Klucz = KodZpn. */
export const ZRODLA_PP_ZPN: Record<string, ZrodloPP[]> = {
  POM: [{ url: "https://storage.sbmsvc.com/pomorski-zpn/documents/2._Regulamin_rozgrywek_w_pi%C5%82k%C4%99_no%C5%BCn%C4%85_o_Puchar_Polski_Pomorskiego_ZPN_na_sezon__2VhuzIX.pdf", opis: "Regulamin PP Pomorskiego ZPN 2026/27 (etap terytorialny: Gdańsk 10, Słupsk 4, Malbork 2 do 1/8; dogrywka i karne)", pewnosc: "potwierdzone" }],
  KP: [{ url: "https://kpzpn.pl/wp-content/uploads/2026/06/Rozgrywki-o-Puchar-Polski.pdf", opis: "Regulamin WPP K-PZPN 2026/27 (do 1/8: 8 Bydgoszcz, 4 Toruń, 4 Włocławek; obrońca od 1/8; przed 1/8 karne)", pewnosc: "potwierdzone" },
    { url: "https://kpzpn.pl/2026/06/10/chemik-moderator-bydgoszcz-triumfatorem-pucharu-polski-na-szczeblu-k-pzpn/", opis: "Finał 2025/26 — 10.06.2026", pewnosc: "potwierdzone" }],
  ZZPN: [{ url: "https://zzpn.pl/images/WGiE/regulaminy/2026_2027/REGULAMIN_ROZGRYWEK_O_PUCHAR_POLSKI_2026__2027_v1.pdf", opis: "Regulamin PP ZZPN 2026/27 (rundy z losowaniem terytorialnym, 1/8–finał; do półfinału karne, finał z dogrywką)", pewnosc: "potwierdzone" }],
  MZPN: [{ url: "https://mzpnkrakow.pl/wp-content/uploads/2024/07/Reg_PP_2024_25.pdf", opis: "Regulamin PP MZPN (edycja 2024/25 — układ etapów: etap I w podokręgach, 15 zwycięzców + obrońca od 1/8); edycja 2026/27 (20.07.2026) opisana w engine/ppZpn.ts — publicznego PDF nie znaleziono w wyszukiwarce 03.12.2026", pewnosc: "wtorne" },
    { url: "https://powiat.limanowski.pl/blog/za-nami-final-travelisland-pucharu-polski-sezonu-2025-2026-podokreg-limanowa/", opis: "Finał podokręgu Limanowa", pewnosc: "potwierdzone" }],
  SLA: [{ url: "https://slzpn.pl/wp-content/uploads/2026/07/REGULAMIN-Puchar-Polski-2026_2027.pdf", opis: "Regulamin PP Śl. ZPN 2026/27 (uchw. 46/26/Z): 12 podokręgów → etap wojewódzki 4 kolejki, zawsze karne; 2 500/1 500 zł w podokręgach", pewnosc: "potwierdzone" }],
  DOL: [{ url: "https://dzpn.pl/2026/05/21/final-dolnoslaskiego-pucharu-polski-juz-w-srode-27-maja/", opis: "Finał JAXAN Dolnośląskiego PP — środa 27.05.2026; strefy (okręgowe PP)", pewnosc: "potwierdzone" },
    { url: "https://dzpn.pl/2026/05/27/jaxan-dolnoslaski-puchar-polski-w-rekach-gornika-polkowice/", opis: "Zdobywca 2025/26 Górnik Polkowice, czek PZPN 50 000 zł", pewnosc: "potwierdzone" },
    { url: "https://dzpn.pl/2026/07/25/super-barycz-sulow-superpuchar-zostaje-nad-stawami-milickimi/", opis: "Superpuchar Dolnego Śląska 25.07.2026 (mistrz IV ligi vs zdobywca DPP)", pewnosc: "potwierdzone" }],
  LUB: [{ url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-Pucharu-Polski-LZPN-Edycja-2026-27.pdf", opis: "Regulamin PP LZPN 2026/27 (runda wstępna A/B w podokręgach, runda pierwsza z III/IV/okręgową, do 1/8: południe 10, północ 6)", pewnosc: "potwierdzone" },
    { url: "https://lubuskizpn.pl/aktualnosci/wyroznione/final-sts-pucharu-polski-na-szczeblu-lubuskiego-zpn-w-obiektywie/", opis: "Finał 27.05.2026", pewnosc: "potwierdzone" }],
  OPO: [{ url: "https://pilkaopolska.pl/download/regulamin-rozgrywek-pucharu-polski-2027-2028/?wpdmdl=42593", opis: "Regulamin PP OZPN (uchw. 73/NK/2025): etap I terytorialny A i B w 6 regionach, etap II od 1/32 z III/IV/okręgową", pewnosc: "potwierdzone" }],
  POD: [{ url: "https://podlaskizpn.org/wp-content/uploads/2026/07/Regulamin-rozgrywek-Pucharu-Polski-na-sezon-2026-2027-poprawkiRakowski-.pdf", opis: "Regulamin PP Podlaskiego ZPN 2026/27 (jeden cykl, zawsze dogrywka; 50 000 / 20 000 zł)", pewnosc: "potwierdzone" },
    { url: "https://podlaskizpn.org/index.php/2026/05/28/wigry-suwalki-z-pucharem-polski-na-podlasiu-efektowny-triumf-nad-rezerwami-jagiellonii/", opis: "Finał 27.05.2026", pewnosc: "potwierdzone" }],
  WM: [{ url: "https://wmzpn.pl/?p=36841", opis: "WPP WMZPN — historia finałów; regulamin 2026/27 (I runda, II runda 64 z III ligą, do 1/16 karne) opisany w engine/ppZpn.ts — PDF nieodnaleziony w wyszukiwarce 03.12.2026", pewnosc: "wtorne" }],
  MAZ: [{ url: "https://www.mzpn.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-po-aneksie-z-dn.-12.08.2026r.pdf", opis: "Regulamin PP MZPN Warszawa 2026/27 (zał. 9 do RR): etap I w delegaturach do 16.11.2026, etap II z III ligą", pewnosc: "potwierdzone" },
    { url: "https://www.mzpn.pl/wisla-ii-plock-zdobywca-dongfeng-mazowieckiego-pucharu-polski-2025-2026/", opis: "Finał 2025/26 — 3.06.2026", pewnosc: "potwierdzone" },
    { url: "https://www.mzpn.pl/rks-bron-radom-triumfatorem-dongfeng-mazowieckiego-pucharu-polski-delegatury-radom/", opis: "Finał delegatury Radom 28.10.2026 — puchar i voucher 5 000 zł", pewnosc: "potwierdzone" }],
  WLKP: [{ url: "https://wielkopolskizpn.pl/files/document/491/regulamin-rozgrywek-o-puchar-polski-na-szczeblu-wielkopolskiego-zwiazku-pilki-noznej-na-sezon-202620-2859.pdf", opis: "Regulamin PP na szczeblu WZPN 2026/27 (etap strefowy jesienią, wojewódzki od 1/16 wiosną; karne, dogrywka w finale)", pewnosc: "potwierdzone" },
    { url: "https://wielkopolskizpn.pl/aktualnosci/znamy-triumfatorow-pucharow-polski-na-szczeblu-strefowym", opis: "Finały strefowe 11.11.2026", pewnosc: "potwierdzone" }],
  LOD: [{ url: "https://storage.sbmsvc.com/lodzki-zpn/documents/RR_%C5%81ZPN_2627_180626.pdf", opis: "Regulamin PP ŁZPN 2026/27 (zał. 1 do uchw. XXVI/38/2026): eliminacje w 4 okręgach, 50 000 / 25 000 zł, 7 wymian", pewnosc: "potwierdzone" }],
  LUBL: [{ url: "https://lzpn.pl/wp-content/uploads/2026/07/REGULAMIN-ROZGRYWEK-O-PUCHAR-POLSKI-2026-2027.pdf", opis: "Regulamin PP LZPN Lublin 2026/27 (10 powiatów + 3 Oddziały → półfinały i finał)", pewnosc: "potwierdzone" }],
  PKR: [{ url: "https://podkarpackizpn.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-sezon-2026-2027-v10.08.pdf", opis: "Regulamin WPP Podkarpackiego ZPN 2026/27 (s. 79–81): podokręgi, 8 zmian, 40 000 / 10 000 zł", pewnosc: "potwierdzone" }],
  SWK: [{ url: "https://szpnkielce.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-Pucharu-Polski-na-szczeblu-SZPN-sezon-2026-2027.pdf", opis: "Regulamin PP ŚZPN 2026/27 (skan): drabinka wojewódzka, karne do półfinałów, 15 000 / 10 000 / 3 000 zł", pewnosc: "potwierdzone" }],
};

/** Regionalne Superpuchary — ponowny przegląd źródeł (03.12.2026): wyszukiwarki stron ZPN (WordPress wp-json/?s=), wyszukiwarka
 *  internetowa, scripts/audyt-wojewodztw/sprawdzone.ts. Gra rozgrywa WYŁĄCZNIE potwierdzone (DOL); reszty nie wymyśla. */
export const SUPERPUCHARY_SPRAWDZONE: Record<string, { jest: boolean; opis: string }> = {
  DOL: { jest: true, opis: "Superpuchar Dolnego Śląska (mistrz IV ligi vs zdobywca JAXAN DPP) — dzpn.pl, 25.07.2026 Barycz Sułów" },
  MAZ: { jest: false, opis: "mzpn.pl: wyszukiwarka „superpuchar” — tylko krajowy Superpuchar" },
  LUBL: { jest: false, opis: "lzpn.pl: wyszukiwarka bez wyników" },
  SLA: { jest: false, opis: "slzpn.pl: „Dwa superpuchary…” — to futsalowy Superpuchar Polski, nie regionalny w piłce 11-osobowej" },
  WLKP: { jest: false, opis: "wielkopolskizpn.pl: 0 wzmianek" },
  POM: { jest: false, opis: "pomorskifutbol.pl: 0 wzmianek" },
  ZZPN: { jest: false, opis: "zzpn.pl: 0 wzmianek" },
  POD: { jest: false, opis: "tylko amatorski „Superpuchar Podlaskiej Ligi Piłkarskiej” (nie ZPN)" },
  MZPN: { jest: false, opis: "malopolskizpn.pl za Cloudflare; wyszukiwarka internetowa — brak; audyt województw — brak" },
  LOD: { jest: false, opis: "lodzkizpn.pl: pusta odpowiedź; wyszukiwarka internetowa — brak" },
  KP: { jest: false, opis: "audyt województw — brak" }, LUB: { jest: false, opis: "audyt województw — brak" }, PKR: { jest: false, opis: "audyt województw — brak" },
  WM: { jest: false, opis: "audyt województw — brak" }, OPO: { jest: false, opis: "audyt województw — brak" }, SWK: { jest: false, opis: "audyt województw — brak" },
};

/** Wszystkie źródła (do ekranu zasad i README). */
export function wszystkieZrodla(): ZrodloPP[] {
  return [REG_PZPN, REG_PZPN_2526, TERMINARZ_PZPN, WYNIKI_PP_2627, SUPERPUCHAR_2026, SUPERPUCHAR_ZASADY, SUPERPUCHAR_NAGRODY, TV_PRZETARG, TV_2627, UEFA_DOSTEP, HISTORIA_PP, OKNA_FIFA, ...Object.values(ZRODLA_PP_ZPN).flat()];
}
