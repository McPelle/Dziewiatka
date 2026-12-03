// Nagrody i trofea WOJEWÓDZKICH związków piłki nożnej (ZPN) i ich podokręgów — dane, nie kod.
// 16 województw: 10 dostępnych w grze (uzupełnione wg źródeł) + 6 przygotowanych do uzupełnienia (status „do-uzupelnienia”).
// Każdy wpis ma `pewnosc` i `zrodla` (URL). Czego nie potwierdzono — nie wpisujemy (silnik daje wtedy sam TYTUŁ, bez nagrody rzeczowej/pieniędzy).
// Jak dodać województwo: skopiuj blok „mazowieckie”, ustaw `kod` (KodZpn z engine/zpn.ts, gdy region trafi do gry) i uzupełnij pola.
import type { FormaNagrody, Pewnosc, Zrodlo } from "./nagrodyCentralne";
import type { KodZpnGen } from "./wojewodztwaGen";

export type SzczebelReg = "IV" | "V" | "OKR" | "A" | "B" | "C";

/** Nagroda za 1. miejsce w lidze regionalnej (IV liga → klasa C). */
export interface NagrodaLigiZpn {
  szczebel: SzczebelReg[];
  /** Ograniczenie do podokręgu (regex na nazwę podokręgu/grupy, np. „Zabrze”) — brak = cały ZPN. */
  podokreg?: string;
  nazwa: string;
  forma: FormaNagrody;
  model3d: string | null;
  medale?: boolean;
  /** Voucher/bon sponsora (zł) — tylko kwota potwierdzona. */
  voucher?: number;
  /** Osobny puchar za awans (np. Podokręg Zabrze). */
  pucharZaAwans?: boolean;
  kiedy?: string;
  pewnosc: Pewnosc;
  zrodla: Zrodlo[];
}
/** Puchar Polski na szczeblu ZPN (etap wojewódzki). Kwoty PZPN — data/nagrodyCentralne.ts (PREMIE_PP_CENTRALNY), chyba że ZPN podaje własne. */
export interface PucharWojZpn {
  nazwa: string;
  model3d: string;
  trofeumOpis: string;
  medaleZwyciezca?: number | true;
  medaleFinalista?: number | true;
  pucharFinalista?: boolean;
  premiaZwyciezca?: number;
  premiaFinalista?: number;
  premiaPolfinalista?: number;
  inneFinalista?: string;
  pewnosc: Pewnosc;
  zrodla: Zrodlo[];
}
/** Puchar Polski na szczeblu podokręgu (etap I). */
export interface PucharPodokreguZpn {
  /** regex na nazwę podokręgu gracza; „.*” = wszystkie podokręgi ZPN. */
  wzor: string;
  nazwa: string;
  model3d?: string;
  premiaZwyciezca?: number;
  premiaFinalista?: number;
  medale?: boolean;
  pucharDlaFinalisty?: boolean;
  opis: string;
  pewnosc: Pewnosc;
  zrodla: Zrodlo[];
}
export interface SuperpucharZpn { nazwa: string; model3d: string; medale?: boolean; opis: string; pewnosc: Pewnosc; zrodla: Zrodlo[] }
export interface PlebiscytZpn {
  nazwa: string;
  organizator: string;
  kategorie: ("pilkarz" | "trener")[];
  /** „woj” — cały region (wszystkie szczeble z klubami regionu); „podokreg” — tylko kluby z podokręgu (wzor) i ligi regionalne. */
  zasieg: "woj" | "podokreg";
  wzorPodokregu?: string;
  /** Plebiscyt z osobnymi kategoriami dla lig (np. IV i V liga, okręgowa, A, B). */
  perLiga?: boolean;
  kiedy: string;
  pewnosc: Pewnosc;
  zrodla: Zrodlo[];
}
export interface NagrodyZpn {
  woj: string;
  zpn: string;
  /** KodZpn z engine/zpn.ts — gdy województwo jest w grze. */
  kod?: "MZPN" | "POM" | "ZZPN" | "KP" | "WM" | "POD" | "LUB" | "OPO" | "DOL" | "SLA" | KodZpnGen;
  status: "uzupelnione" | "czesciowe" | "do-uzupelnienia";
  ligi: NagrodaLigiZpn[];
  pucharWoj?: PucharWojZpn;
  podokregi?: PucharPodokreguZpn[];
  superpuchar?: SuperpucharZpn;
  plebiscyty?: PlebiscytZpn[];
  uwagi?: string;
}

const brak = (woj: string, zpn: string): NagrodyZpn => ({ woj, zpn, status: "do-uzupelnienia", ligi: [], uwagi: "Województwo poza grą — dane do uzupełnienia (regulamin PP ZPN § nagrody, relacje z dekoracji lig, plebiscyty)." });

export const NAGRODY_ZPN: Record<string, NagrodyZpn> = {
  pomorskie: {
    woj: "pomorskie", zpn: "Pomorski ZPN", kod: "POM", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski Pomorskiego ZPN", model3d: "pp_pomorskie", trofeumOpis: "Puchar (wygląd nieustalony — model zaprojektowany, bez logo).",
      medaleZwyciezca: 25, medaleFinalista: 25, premiaPolfinalista: 1_500, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://storage.sbmsvc.com/pomorski-zpn/documents/2._Regulamin_rozgrywek_w_pi%C5%82k%C4%99_no%C5%BCn%C4%85_o_Puchar_Polski_Pomorskiego_ZPN_na_sezon__2VhuzIX.pdf", opis: "Regulamin PP Pomorskiego ZPN 2026/27, art. 15" }] },
    uwagi: "Regulamin rozgrywek mistrzowskich 2026/27 nie przewiduje pucharów za ligi; relacji z dekoracji nie znaleziono.",
  },
  "kujawsko-pomorskie": {
    woj: "kujawsko-pomorskie", zpn: "Kujawsko-Pomorski ZPN", kod: "KP", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu K-PZPN", model3d: "pp_kujawsko-pomorskie", trofeumOpis: "Puchar przechodni + puchar na własność; finalista — osobny puchar dla finalisty.",
      medaleZwyciezca: 25, medaleFinalista: 25, pucharFinalista: true, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://kpzpn.pl/wp-content/uploads/2026/06/Rozgrywki-o-Puchar-Polski.pdf", opis: "Regulamin PP K-PZPN 2026/27, pkt 12" },
        { url: "https://kpzpn.pl/2026/06/10/chemik-moderator-bydgoszcz-triumfatorem-pucharu-polski-na-szczeblu-k-pzpn/", opis: "Finał 2025/26 (zdjęcie pucharów; dodatkowo nagrody Wojewody 10 000 / 4 000 zł — jednorazowo)" }] },
    uwagi: "Ligi: załącznik 7 (awanse/spadki) nie mówi o pucharach; brak relacji z dekoracji.",
  },
  malopolskie: {
    woj: "małopolskie", zpn: "Małopolski ZPN", kod: "MZPN", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Superscore Małopolski Puchar Polski", model3d: "pp_malopolskie", trofeumOpis: "Puchar (wygląd nieustalony — model zaprojektowany).", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://malopolskizpn.pl/wp-content/uploads/2026/06/2026_06_11-Komunikat-Wydzial-Gier-nr-22-2025-2026-Malopolska.pdf", opis: "Komunikat WG MZPN nr 22 (finał 10.06.2026)" }] },
    podokregi: [{ wzor: "Limanow", nazwa: "Travelisland Puchar Polski Podokręgu Limanowa", medale: true, opis: "Puchar, medale i nagrody dla finalistów; wręcza prezes MZPN.", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://powiat.limanowski.pl/blog/za-nami-final-travelisland-pucharu-polski-sezonu-2025-2026-podokreg-limanowa/", opis: "Finał 3.09.2025" }] }],
    plebiscyty: [
      { nazwa: "Plebiscyt na Najlepszego Piłkarza i Trenera Małopolski", organizator: "Małopolski ZPN (Gala Piłkarska MZPN, Pałac Krzysztofory)", kategorie: ["pilkarz", "trener"], zasieg: "woj", kiedy: "luty (za poprzedni rok)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://www.radiokrakow.pl/aktualnosci/sport/angel-rodado-zwyciezcc-plebiscytu", opis: "XXX edycja — A. Rodado (Wisła) i D. Kroczek (Cracovia)" }, { url: "https://www.radiokrakow.pl/aktualnosci/krakow/xxvii-plebiscyt-na-najlepszego-pilkarza-i-trenera-malopolski-2021", opis: "XXVII edycja" }] },
      { nazwa: "Plebiscyt na Najlepszego Piłkarza i Trenera Ziemi Limanowskiej", organizator: "Starostwo Powiatowe w Limanowej / Podokręg Limanowa", kategorie: ["pilkarz", "trener"], zasieg: "podokreg", wzorPodokregu: "Limanow", perLiga: true, kiedy: "styczeń (za poprzedni sezon)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://powiat.limanowski.pl/blog/podsumowanie-28-plebiscytu-na-najlepszego-pilkarza-i-trenera-ziemi-limanowskiej/?print=pdf", opis: "28. edycja, gala 24.01.2026; kategorie: IV i V liga, okręgowa, klasa A, klasa B" }] },
    ],
  },
  zachodniopomorskie: {
    woj: "zachodniopomorskie", zpn: "Zachodniopomorski ZPN", kod: "ZZPN", status: "do-uzupelnienia",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu ZZPN", model3d: "pp_zachodniopomorskie", trofeumOpis: "Wygląd i nagrody rzeczowe nieustalone (model zaprojektowany). Nagroda PZPN dla zdobywcy wg regulaminu PP.", pewnosc: "brak-danych",
      zrodla: [{ url: "https://zzpn.pl/images/WGiE/regulaminy/2026_2027/REGULAMIN_ROZGRYWEK_O_PUCHAR_POLSKI_2026__2027_v1.pdf", opis: "Regulamin PP ZZPN 2026/27 (format)" }] },
    uwagi: "Nie znaleziono relacji z dekoracji lig ani opisu trofeów; Superpuchar i plebiscyt ZZPN — brak w wyszukiwarce zzpn.pl (03.12.2026).",
  },
  "warminsko-mazurskie": {
    woj: "warmińsko-mazurskie", zpn: "Warmińsko-Mazurski ZPN", kod: "WM", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Wojewódzki Puchar Polski WMZPN", model3d: "pp_warminsko-mazurskie", trofeumOpis: "Wygląd nieustalony (model zaprojektowany).", pewnosc: "brak-danych", zrodla: [{ url: "https://wmzpn.pl/?p=36841", opis: "Artykuł historyczny o finałach WPP" }] },
    plebiscyty: [
      { nazwa: "Piłkarska Gala WMZPN — Piłkarz i Trener Roku", organizator: "Warmińsko-Mazurski ZPN (gala grudniowa)", kategorie: ["pilkarz", "trener"], zasieg: "woj", kiedy: "grudzień (za bieżący rok)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://wmzpn.pl/?p=50105", opis: "Piłkarska Gala WMZPN 2026 (11.12.2026): kategorie m.in. Piłkarz, Bramkarz, Trener, Drużyna, Młodzieżowiec Roku" },
          { url: "https://wmzpn.pl/?p=43637", opis: "Laureaci 2024: statuetka i voucher 500 zł (drużyny 1 000 zł)" }] },
      { nazwa: "Plebiscyt WMZPN na najlepszego piłkarza i trenera rundy jesiennej", organizator: "Warmińsko-Mazurski ZPN (głosują internauci i kluby grupy)", kategorie: ["pilkarz", "trener"], zasieg: "podokreg", wzorPodokregu: "okręgowa|Klasa [AB]", perLiga: true, kiedy: "listopad (runda jesienna), statuetki na grudniowej gali", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://wmzpn.pl/?p=50025", opis: "Plebiscyt 2026: osobno w każdej grupie klasy okręgowej, A i B" }, { url: "https://wmzpn.pl/?p=47711", opis: "Plebiscyt 2025" }] },
    ],
    uwagi: "Puchary za mistrzostwa lig i Superpuchar WMZPN — nie znaleziono (wyszukiwarka wmzpn.pl: „superpuchar”, „dekoracja”, „mistrzostwo”; 03.12.2026). Etap PP bez podokręgów (Regulamin WPP 2026/27).",
  },
  podlaskie: {
    woj: "podlaskie", zpn: "Podlaski ZPN", kod: "POD", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Wojewódzki Puchar Polski Podlaskiego ZPN", model3d: "pp_podlaskie", trofeumOpis: "Puchar Podlaskiego ZPN (szampański, ażurowe uchwyty „S”, czarna podstawa — ocena zdjęcia z finału 2026).",
      medaleZwyciezca: true, medaleFinalista: true, premiaZwyciezca: 50_000, premiaFinalista: 20_000, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://podlaskizpn.org/wp-content/uploads/2026/07/Regulamin-rozgrywek-Pucharu-Polski-na-sezon-2026-2027-poprawkiRakowski-.pdf", opis: "Regulamin PP Podlaskiego ZPN 2026/27 § 1 (50 000 / 20 000 zł od PZPN)" },
        { url: "https://podlaskizpn.org/index.php/2026/05/28/wigry-suwalki-z-pucharem-polski-na-podlasiu-efektowny-triumf-nad-rezerwami-jagiellonii/", opis: "Finał 27.05.2026 (zdjęcie)" }] },
    uwagi: "Regulamin rozgrywek 2026/27 nie przewiduje pucharów za ligi.",
  },
  lubuskie: {
    woj: "lubuskie", zpn: "Lubuski ZPN", kod: "LUB", status: "uzupelnione",
    ligi: [
      { szczebel: ["IV"], nazwa: "Puchar za zwycięstwo w KEEZA IV lidze", forma: "puchar", model3d: "liga_lubuska", voucher: 3_000, kiedy: "na inauguracji kolejnego sezonu (sierpień)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://lubuskizpn.pl/aktualnosci/wyroznione/odra-bytom-odrz-piast-karnin-i-promien-zary-z-pucharami-za-awans/", opis: "Odra Bytom Odrz. — puchar i voucher KEEZA (zdjęcie)" }] },
      { szczebel: ["OKR"], nazwa: "Pamiątkowy puchar dla zwycięzcy KEEZA Klasy Okręgowej", forma: "puchar", model3d: "zpn", kiedy: "na inauguracji kolejnego sezonu", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://lubuskizpn.pl/aktualnosci/wyroznione/odra-bytom-odrz-piast-karnin-i-promien-zary-z-pucharami-za-awans/", opis: "Piast Karnin, Promień Żary" }] },
      { szczebel: ["A"], nazwa: "Puchar dla zwycięzcy grupy KEEZA Klasy A", forma: "puchar", model3d: "zpn", kiedy: "na inauguracji kolejnego sezonu (puchar i voucher sponsora)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://lubuskizpn.pl/aktualnosci/wyroznione/puchary-za-wygranie-ligi-wreczone-3/", opis: "Puchary za wygranie ligi" }, { url: "https://lubuskizpn.pl/aktualnosci/wyroznione/puchary-za-wygranie-ligi-wreczone-4/", opis: "j.w." }] },
      { szczebel: ["B"], nazwa: "Puchar dla zwycięzcy grupy KEEZA Klasy B", forma: "puchar", model3d: "zpn", kiedy: "na inauguracji kolejnego sezonu (puchar i voucher sponsora)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://lubuskizpn.pl/aktualnosci/wyroznione/puchary-za-wygranie-ligi-wreczone-3/", opis: "Puchary za wygranie ligi" }, { url: "https://lubuskizpn.pl/aktualnosci/wyroznione/puchary-za-wygranie-ligi-wreczone-4/", opis: "j.w." }] },
    ],
    pucharWoj: { nazwa: "STS Puchar Polski na szczeblu Lubuskiego ZPN", model3d: "pp_lubuskie", trofeumOpis: "Duży lustrzany złoty puchar z płaskimi uchwytami-„płetwami” (ocena zdjęcia z finału 2026). Finalista bez pucharu.",
      medaleZwyciezca: true, medaleFinalista: true, premiaZwyciezca: 40_000, premiaFinalista: 10_000, inneFinalista: "komplet strojów sportowych", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-Pucharu-Polski-LZPN-Edycja-2026-27.pdf", opis: "Regulamin PP LZPN 2026/27 § 13 (środki PZPN)" },
        { url: "https://lubuskizpn.pl/aktualnosci/wyroznione/final-sts-pucharu-polski-na-szczeblu-lubuskiego-zpn-w-obiektywie/", opis: "Finał 27.05.2026 (zdjęcia)" }] },
    podokregi: [{ wzor: ".*", nazwa: "Puchar Polski na szczeblu podokręgu", model3d: "zpn", opis: "Pamiątkowe puchary, wręcza przewodniczący podokręgu (np. Żagań, Nowa Sól).", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://lubuskizpn.pl/aktualnosci/wyroznione/budowlani-gozdnica-obronili-puchar-polski-na-szczeblu-podokregu-zagan/", opis: "Podokręg Żagań, finał 20.05.2026" }] }],
    plebiscyty: [
      { nazwa: "Plebiscyt na najlepszych piłkarzy i trenerów województwa lubuskiego", organizator: "Lubuski ZPN (Gala Piłkarstwa Lubuskiego)", kategorie: ["pilkarz", "trener"], zasieg: "woj", kiedy: "styczeń (za poprzedni rok)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://lubuskizpn.pl/aktualnosci/wyroznione/poznalismy-laureatow-plebiscytu-na-najlepszych-pilkarzy-i-trenerow-wojewodztwa-lubuskiego-2025-r/", opis: "Gala 31.01.2026 w Pszczewie: najlepsi piłkarze III i IV ligi (wg pozycji), trener seniorów; głosują trenerzy klubów III i IV ligi" },
          { url: "https://lubuskizpn.pl/aktualnosci/wyroznione/poznalismy-laureatow-plebiscytu-na-najlepszych-pilkarzy-i-trenerow-wojewodztwa-lubuskiego-2024-r/", opis: "Edycja za 2024" }] },
    ],
    uwagi: "Klasa C — brak danych. Superpuchar LZPN — nie znaleziono (wyszukiwarka lubuskizpn.pl: brak; 03.12.2026).",
  },
  opolskie: {
    woj: "opolskie", zpn: "Opolski ZPN", kod: "OPO", status: "czesciowe",
    ligi: [
      { szczebel: ["IV"], nazwa: "Okolicznościowy puchar OZPN za mistrzostwo 4 ligi opolskiej", forma: "puchar", model3d: "zpn", kiedy: "po sezonie; z nagrodą finansową 15 000 zł, wypłacaną tylko przy skorzystaniu z awansu do III ligi (§ 21 ust. 1)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://pilkaopolska.pl/download/regulamin-rozgrywek-4-ligi-i-klas-nizszych-2024-2025/?wpdmdl=37243", opis: "Regulamin Rozgrywek OZPN 2026/27, § 21 ust. 1" }] },
    ],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu wojewódzkim OZPN", model3d: "pp_opolskie", trofeumOpis: "Puchar dla zdobywcy i osobny puchar dla finalisty (wygląd nieustalony — model zaprojektowany); 25 złotych i 25 srebrnych medali.",
      medaleZwyciezca: 25, medaleFinalista: 25, pucharFinalista: true, premiaZwyciezca: 50_000, premiaFinalista: 25_000, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://pilkaopolska.pl/download/regulamin-rozgrywek-pucharu-polski-2027-2028/?wpdmdl=42593", opis: "Regulamin PP OZPN edycja 2027/28 (uchw. 73/NK/2025), § 7 ust. 1–3, 9 (środki OZPN i PZPN)" }] },
    podokregi: [{ wzor: ".*", nazwa: "Puchar Polski na szczeblu terytorialnym OZPN (region)", model3d: "zpn", premiaZwyciezca: 3_000, premiaFinalista: 1_500, medale: true, pucharDlaFinalisty: true,
      opis: "Etap I — 6 regionów (powiaty), finał na boisku jednego z finalistów. Zdobywca: puchar, 25 złotych medali i 3 000 zł na sprzęt sportowy; finalista: puchar, 25 srebrnych medali i 1 500 zł na sprzęt.", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://pilkaopolska.pl/download/regulamin-rozgrywek-pucharu-polski-2027-2028/?wpdmdl=42593", opis: "Regulamin PP OZPN edycja 2027/28, § 2 ust. 1, § 5 ust. 4, § 7 ust. 4–5" },
        { url: "https://pilkaopolska.pl/obsada-sedziowska-finalow-regionalnego-pucharu-polski/", opis: "Finały regionalnego PP (6 par, jeden termin)" }] }],
    plebiscyty: [{ nazwa: "Plebiscyt OZPN (Piłkarz, Młodzieżowiec, Trener, Sędzia i Gol Roku 4 ligi opolskiej)", organizator: "Opolski ZPN — kapituła, kluby 4 ligi i głosowanie kibiców; nagrody na Gali OZPN",
      kategorie: ["pilkarz", "trener"], zasieg: "podokreg", wzorPodokregu: "IV liga opolska", perLiga: true, kiedy: "luty (Gala OZPN, za poprzedni rok)", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://pilkaopolska.pl/rusza-kolejny-plebiscyt-ozpn/", opis: "Plebiscyt za 2024 — kategorie i zasady głosowania" },
        { url: "https://pilkaopolska.pl/gala-opolskiej-pilki-za-nami-poznalismy-laureatow-plebiscytu-ozpn-za-rok-2023/", opis: "Gala OZPN — laureaci za 2023" }] }],
    uwagi: "pilkaopolska.pl (03.12.2026; serwer nie wysyła certyfikatu pośredniego — łańcuch uzupełniony publicznym certyfikatem Let's Encrypt YR2, weryfikacja TLS pełna). Regionalnego Superpucharu nie znaleziono (wyszukiwarka: tylko Superpuchar Polski i futsal). Klasa okręgowa i niższe — regulamin nie przewiduje pucharów za ligi.",
  },
  dolnoslaskie: {
    woj: "dolnośląskie", zpn: "Dolnośląski ZPN", kod: "DOL", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "JAXAN Dolnośląski Puchar Polski", model3d: "pp_dolnoslaskie", trofeumOpis: "Wysoki złoty kielich o fasetowanych ściankach (ocena zdjęcia z finału 27.05.2026); medale dla zawodników.",
      medaleZwyciezca: true, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://dzpn.pl/2026/05/27/jaxan-dolnoslaski-puchar-polski-w-rekach-gornika-polkowice/", opis: "Finał w Bolesławcu, czek PZPN 50 000 zł" }] },
    podokregi: [{ wzor: ".*", nazwa: "Okręgowy Puchar Polski (strefa)", model3d: "zpn", medale: true, opis: "Złote puchary katalogowe z tabliczką „Zwycięzca Okręgowego Pucharu Polski Strefa …” i medale na beżowo-złotej wstążce.", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://dzpn.pl/2026/05/21/final-dolnoslaskiego-pucharu-polski-juz-w-srode-27-maja/", opis: "Puchary okręgowe (strefy Legnica, Wałbrzych)" }] }],
    superpuchar: { nazwa: "Superpuchar Dolnego Śląska", model3d: "superpuchar_dol", medale: true, opis: "Mistrz IV ligi kontra zdobywca Dolnośląskiego PP; patera w prostokątnej ramie, medale dla zawodników (2026: Barycz Sułów).", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://dzpn.pl/2026/07/25/super-barycz-sulow-superpuchar-zostaje-nad-stawami-milickimi/", opis: "Superpuchar 25.07.2026 (zdjęcie)" }] },
    uwagi: "Dekoracje lig (IV liga i niżej) — brak relacji.",
  },
  slaskie: {
    woj: "śląskie", zpn: "Śląski ZPN", kod: "SLA", status: "czesciowe",
    ligi: [
      { szczebel: ["A", "B", "C"], podokreg: "Zabrze", nazwa: "Puchar Podokręgu Zabrze za mistrzostwo klasy", forma: "puchar", model3d: "zpn", pucharZaAwans: true, kiedy: "sierpień, przed meczami nowego sezonu", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://slzpn.pl/mistrzostwa-i-awanse-gratulujemy-klubom-podokregu-zabrze/", opis: "Puchary za mistrzostwo A, B, C i osobne za awans" }] },
      { szczebel: ["A"], podokreg: "Katowice", nazwa: "Puchar zwycięzcy ligi — gala zakończenia sezonu Podokręgu Katowice", forma: "puchar", model3d: "zpn", medale: true, kiedy: "czerwiec, gala zakończenia sezonu", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://slzpn.pl/pilkarskie-zakonczenie-sezonu-w-podokregu-katowice-za-nami/", opis: "Puchar dla drużyny i medale dla zawodników" }] },
      { szczebel: ["A", "B"], podokreg: "Rybnik", nazwa: "Dekoracja zwycięzców rozgrywek — „Piłkarskie Święto” Podokręgu Rybnik", forma: "puchar", model3d: "zpn", medale: true, kiedy: "czerwiec", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://slzpn.pl/ks-decor-belk-zdobywca-poltent-pucharu-polski-na-szczeblu-podokregu-rybnik-sl-zpn/", opis: "Puchary, medale, dyplomy i vouchery" }] },
    ],
    pucharWoj: { nazwa: "Poltent Puchar Polski na szczeblu Śląskiego ZPN", model3d: "pp_slaskie", trofeumOpis: "Wygląd pucharu wojewódzkiego nieustalony (model zaprojektowany); nagrody finansowe wg uchwały PZPN.", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://slzpn.pl/wp-content/uploads/2026/07/REGULAMIN-Puchar-Polski-2026_2027.pdf", opis: "Regulamin PP Śl. ZPN 2026/27" }] },
    podokregi: [
      { wzor: "Rybnik", nazwa: "Poltent Puchar Polski na szczeblu Podokręgu Rybnik", model3d: "wegiel", premiaZwyciezca: 2_500, premiaFinalista: 1_500, medale: true, opis: "Przechodni puchar wykonany z węgla (obrońca dostaje replikę); złote medale na żółto-niebieskiej wstążce; vouchery.", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://slzpn.pl/ks-decor-belk-zdobywca-poltent-pucharu-polski-na-szczeblu-podokregu-rybnik-sl-zpn/", opis: "Finał 2026 (zdjęcia)" }] },
      { wzor: ".*", nazwa: "Poltent Puchar Polski na szczeblu podokręgu", model3d: "zpn", premiaZwyciezca: 2_500, premiaFinalista: 1_500, medale: true, pucharDlaFinalisty: true, opis: "Pamiątkowe medale, puchary i vouchery dla obu finalistów (wręcza prezes podokręgu).", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://slzpn.pl/wp-content/uploads/2025/06/Regulamin_Pucharu_Polski_mezczyzn_2025_2026.pdf", opis: "2 500 / 1 500 zł (Śl. ZPN)" }, { url: "https://slzpn.pl/gks-szombierki-z-pucharem-polski/", opis: "Podokręg Bytom 2026" }] },
    ],
  },
  // —— województwa spoza gry: struktura gotowa, dane do uzupełnienia ——
  // Mazowieckie — w grze od generatora województw (scripts/wojewodztwa); źródła: regulamin PP MZPN 2026/27 i komunikaty mzpn.pl.
  mazowieckie: {
    woj: "mazowieckie", zpn: "Mazowiecki ZPN", kod: "MAZ", status: "czesciowe",
    ligi: [
      { szczebel: ["A", "B"], nazwa: "Pamiątkowy puchar za awans (Mazowiecki ZPN)", forma: "puchar", model3d: "zpn", pucharZaAwans: true, kiedy: "na początku kolejnego sezonu (sierpień), puchar i voucher sponsora rozgrywek", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://www.mzpn.pl/pogon-slupia-z-pucharem-za-awans-beniaminek-rozpoczyna-rywalizacje-w-keeza-a-klasie/", opis: "Pogoń Słupia — puchar za awans do Płockiej KEEZA A Klasy i voucher MZPN (30.08.2026)" }] },
    ],
    pucharWoj: { nazwa: "DONGFENG Mazowiecki Puchar Polski", model3d: "pp_mazowieckie", trofeumOpis: "Puchar i medale dla zwycięzcy (wręczane po finale na stadionie Hutnika przy ul. Marymonckiej); wygląd trofeum nieustalony (model ogólny).",
      medaleZwyciezca: true, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://www.mzpn.pl/wisla-ii-plock-zdobywca-dongfeng-mazowieckiego-pucharu-polski-2025-2026/", opis: "Finał 2025/26 (3.06.2026): ceremonia wręczenia medali oraz pucharu" },
        { url: "https://www.mzpn.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-po-aneksie-z-dn.-12.08.2026r.pdf", opis: "Regulamin PP MZPN 2026/27 (zał. nr 9 do RR)" }] },
    podokregi: [{ wzor: ".*", nazwa: "DONGFENG Okręgowy Puchar Polski (delegatura)", model3d: "zpn", premiaZwyciezca: 5_000, opis: "Puchar i voucher 5 000 zł dla zwycięzcy etapu delegatury (Radom 2026: RKS Broń Radom); zwycięzca awansuje do etapu wojewódzkiego.", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://www.mzpn.pl/rks-bron-radom-triumfatorem-dongfeng-mazowieckiego-pucharu-polski-delegatury-radom/", opis: "Finał Delegatury Radom 28.10.2026 — puchar i voucher 5 000 zł" },
        { url: "https://www.mzpn.pl/znamy-wszystkich-zdobywcow-dongfeng-okregowego-pucharu-polski-w-sezonie-2026-2027-wiosna-rusza-rywalizacja-na-szczeblu-wojewodzkim/", opis: "Pięciu zdobywców okręgowych pucharów 2026/27" }] }],
    plebiscyty: [
      { nazwa: "Mazowiecka Gala Futbolu — Piłkarz Roku i Trener Roku", organizator: "Mazowiecki ZPN", kategorie: ["pilkarz", "trener"], zasieg: "woj", kiedy: "grudzień (za rok kalendarzowy)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://www.mzpn.pl/iii-mazowiecka-gala-futbolu-2025-znamy-laureatow-plebiscytu/", opis: "III Gala (13.12.2025): 11 kategorii, m.in. Piłkarz Roku, Trener Roku, Bramka Roku, Sędzia Roku" }] },
    ],
    uwagi: "Puchary za mistrzostwa IV/V ligi i lig okręgowych — brak potwierdzenia; kwoty voucherów za awans nie podano.",
  },
  // Wielkopolskie — w grze od generatora województw (scripts/wojewodztwa); regulaminy WZPN 2026/27 (wielkopolskizpn.pl).
  wielkopolskie: {
    woj: "wielkopolskie", zpn: "Wielkopolski ZPN", kod: "WLKP", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu Wielkopolskiego ZPN", model3d: "zpn", trofeumOpis: "Wygląd trofeum nieustalony (model ogólny ZPN). Finał wojewódzki w czerwcu, miejsce wyznacza Zarząd WZPN; wybierany MVP finału. Zwycięzca otrzymuje nagrodę finansową i gra w PP szczebla centralnego.",
      pewnosc: "potwierdzone",
      zrodla: [{ url: "https://wielkopolskizpn.pl/files/document/491/regulamin-rozgrywek-o-puchar-polski-na-szczeblu-wielkopolskiego-zwiazku-pilki-noznej-na-sezon-202620-2920.pdf", opis: "Regulamin PP na szczeblu WZPN 2026/27 (II.5–9: karne, dogrywka tylko w finale)" },
        { url: "https://wielkopolskizpn.pl/aktualnosci/polonia-sroda-wielkopolska-z-szostym-pucharem-polski-na-szczeblu-wojewodzkim", opis: "Finał 2025 — nagroda finansowa, MVP finału" }] },
    podokregi: [{ wzor: ".*", nazwa: "Puchar Polski na szczeblu strefowym (strefy: poznańska, kaliska, konińska, leszczyńska, pilska)",
      opis: "Finały strefowe 11 listopada; zwycięzca strefy zdobywa trofeum i awansuje do 1/16 etapu wojewódzkiego (tam czekają drużyny IV ligi i 3. ligi).", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://wielkopolskizpn.pl/aktualnosci/znamy-triumfatorow-pucharow-polski-na-szczeblu-strefowym", opis: "Finały strefowe 11.11.2026" },
        { url: "https://wielkopolskizpn.pl/aktualnosci/losowanie-pucharu-polski-na-szczeblu-wielkopolskiego-zpn-w-sezonie-202627-za-nami", opis: "Losowanie 1/16 (30.11.2026)" }] }],
    plebiscyty: [{ nazwa: "Plebiscyt Wielkopolskiego ZPN (Zawodnik Roku, Trener Roku)", organizator: "Wielkopolski ZPN — wyniki ogłaszane na Balu Sportowca Głosu Wielkopolskiego", kategorie: ["pilkarz", "trener"], zasieg: "woj",
      kiedy: "styczeń–luty (za poprzedni rok)", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://wielkopolskizpn.pl/aktualnosci/startuje-vi-plebiscyt-wielkopolskiego-zpn", opis: "VI edycja — nominowani od IV ligi w dół" }, { url: "https://wielkopolskizpn.pl/aktualnosci/plebiscyt-zawodnik-roku-2022", opis: "IV edycja" }] }],
    uwagi: "Pro Junior System WZPN 2026/27 (nagrody za minuty młodzieżowców): Piąta liga — pula 75 000 zł (25 000 / 20 000 / 12 000 / 10 000 / 8 000 zł za miejsca 1–5), klasa okręgowa — 50 000 zł (15 000 / 12 000 / 10 000 / 7 000 / 6 000 zł). Regulaminy rozgrywek nie przewidują pucharów ani premii za mistrzostwa lig.",
  },
  // Łódzkie — w grze od generatora województw (scripts/wojewodztwa); nagrody PP wg Regulaminu PP ŁZPN 2026/27 § 16.
  lodzkie: {
    woj: "łódzkie", zpn: "Łódzki ZPN", kod: "LOD", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu Łódzkiego ZPN", model3d: "pp_lodzkie", trofeumOpis: "Puchar dla zwycięzcy; finaliści — pamiątkowe medale (wygląd trofeum nieustalony, model ogólny).",
      medaleFinalista: true, premiaZwyciezca: 50_000, premiaFinalista: 25_000, premiaPolfinalista: 4_000, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://storage.sbmsvc.com/lodzki-zpn/documents/RR_%C5%81ZPN_2627_180626.pdf", opis: "Regulamin PP ŁZPN 2026/27 (zał. 1 do uchwały XXVI/38/2026) § 16: 50 000 / 25 000 / 4 000 zł" }] },
    uwagi: "Puchary za mistrzostwa lig i plebiscyty ŁZPN — brak potwierdzonych źródeł (lzpn.org bez relacji z dekoracji).",
  },
  // Lubelskie — w grze od generatora województw (scripts/wojewodztwa); regulaminy LZPN 2026/27 (lzpn.pl).
  lubelskie: {
    woj: "lubelskie", zpn: "Lubelski ZPN", kod: "LUBL", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu Lubelskiego ZPN", model3d: "zpn", trofeumOpis: "Puchar od LZPN i pamiątkowe medale dla zwycięzcy finału wojewódzkiego (wygląd nieustalony — model ogólny ZPN); finał na boisku drużyny niższej klasy. Nagrody pieniężne dla obu finalistów — PZPN.",
      medaleZwyciezca: true, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://lzpn.pl/wp-content/uploads/2026/07/REGULAMIN-ROZGRYWEK-O-PUCHAR-POLSKI-2026-2027.pdf", opis: "Regulamin PP LZPN 2026/27, § 1 ust. 3, § 13 ust. 4" }] },
    podokregi: [{ wzor: ".*", nazwa: "Puchar Polski LZPN (10 powiatów) / Oddziału LZPN (Biała Podlaska, Chełm, Zamość)", medale: true,
      opis: "Zwycięzca finału na poziomie LZPN/Oddziału otrzymuje puchar ufundowany przez Zarząd LZPN i nagrodę finansową (kwotę ustala Zarząd); zawodnicy obu finalistów — komplety pamiątkowych medali; zwycięzcy awansują do półfinału wojewódzkiego.", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://lzpn.pl/wp-content/uploads/2026/07/REGULAMIN-ROZGRYWEK-O-PUCHAR-POLSKI-2026-2027.pdf", opis: "Regulamin PP LZPN 2026/27, § 13 ust. 1–2" }] }],
    plebiscyty: [{ nazwa: "Plebiscyt Piłkarski Kroniki Tygodnia (Piłkarz, Trener i Drużyna Roku Zamojszczyzny)", organizator: "Lubelski ZPN, samorządy Zamojszczyzny; patronat Kronika Tygodnia i TVP3 Lublin", kategorie: ["pilkarz", "trener"], zasieg: "podokreg", wzorPodokregu: "Zamość",
      kiedy: "luty (za poprzedni rok)", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://lzpn.pl/2026/02/18/xxvi-plebiscyt-pilkarski-kroniki-tygodnia-rozstrzygniety-gala-pelna-sportowych-emocji-i-wsparcia-charytatywnego/", opis: "XXVI edycja, gala 13.02.2026" }] }],
    uwagi: "Bialskopodlaska Gala Piłkarska (XV edycja, 30.09.2026, Międzyrzec Podlaski) — kategorie nieopisane w źródle. Regulamin rozgrywek LZPN nie przewiduje pucharów ani premii za mistrzostwa lig.",
  },
  // Podkarpackie — w grze od generatora województw (scripts/wojewodztwa); nagrody wg Regulaminu WPP 2026/27 (pkt 7).
  podkarpackie: {
    woj: "podkarpackie", zpn: "Podkarpacki ZPN", kod: "PKR", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Wojewódzki Puchar Polski Podkarpackiego ZPN", model3d: "zpn", trofeumOpis: "Puchar dla zwycięzcy i 30 pamiątkowych medali dla obu finalistów (wygląd trofeum nieustalony — model ogólny ZPN).",
      medaleZwyciezca: 30, medaleFinalista: 30, premiaZwyciezca: 40_000, premiaFinalista: 10_000, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://podkarpackizpn.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-sezon-2026-2027-v10.08.pdf", opis: "Regulamin WPP 2026/27, pkt 7.1–7.2 (nagrody PZPN 40 000 / 10 000 zł netto, medale 30 szt.)" }] },
    podokregi: [{ wzor: ".*", nazwa: "Puchar Polski na szczeblu podokręgu", model3d: "zpn", opis: "Etap I w podokręgach Jarosław, Krosno, Rzeszów-Dębica i Stalowa Wola; finaliści mogą otrzymać nagrody finansowe podokręgu (pkt 6.3).", pewnosc: "potwierdzone",
      zrodla: [{ url: "https://podkarpackizpn.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-sezon-2026-2027-v10.08.pdf", opis: "Regulamin WPP 2026/27, pkt 1.1, 6.1–6.3" }] }],
    plebiscyty: [
      { nazwa: "Gala Piłkarska Podkarpacka Nike", organizator: "Podkarpacki ZPN (kapituła Podkarpackiej Nike)", kategorie: ["pilkarz", "trener"], zasieg: "woj", kiedy: "luty (za poprzedni rok)", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://podkarpackizpn.pl/xxii-gala-pilkarska-podkarpacka-nike-poznalismy-rozstrzygniecia/", opis: "XXII gala 14.02.2026: Piłkarz, Trener, Drużyna, Młodzieżowiec Roku (od Ekstraklasy do IV ligi) + kategorie IV ligi" },
          { url: "https://podkarpackizpn.pl/xxi-gala-pilkarska-podkarpacka-nike-w-lancucie-w-lutym-poznamy-najlepszych/", opis: "XXI gala 21.02.2025 — lista kategorii" }] },
      { nazwa: "Podkarpacka Nike — Piłkarz Roku w klasach O, A i B", organizator: "Podkarpacki ZPN i podokręgi", kategorie: ["pilkarz"], zasieg: "podokreg", wzorPodokregu: "okręgowa|Klasa [AB]", perLiga: true, kiedy: "wiosna (za poprzedni rok), statuetki w Rzeszowie", pewnosc: "potwierdzone",
        zrodla: [{ url: "https://podkarpackizpn.pl/podkarpacka-nike-poznalismy-pilkarzy-roku-2025-w-klasach-o-a-i-b/", opis: "39 statuetek Piłkarza Roku 2025 w klasach okręgowych, A i B" }] },
    ],
    uwagi: "Nagrody za mistrzostwa lig — brak potwierdzonych źródeł. Superpuchar Podkarpackiego ZPN — nie znaleziono (wyszukiwarka podkarpackizpn.pl: tylko futsal; 03.12.2026).",
  },
  // Świętokrzyskie — w grze od generatora województw (scripts/wojewodztwa); nagrody PP wg regulaminu PP ŚZPN 2026/27 (skan, odczyt OCR).
  swietokrzyskie: {
    woj: "świętokrzyskie", zpn: "Świętokrzyski ZPN", kod: "SWK", status: "czesciowe",
    ligi: [],
    pucharWoj: { nazwa: "Puchar Polski na szczeblu Świętokrzyskiego ZPN", model3d: "zpn", trofeumOpis: "Wygląd trofeum nieustalony (model ogólny ZPN). Zwycięzca reprezentuje ŚZPN w PP szczebla centralnego.",
      premiaZwyciezca: 15_000, premiaFinalista: 10_000, premiaPolfinalista: 3_000, pewnosc: "potwierdzone",
      zrodla: [{ url: "https://szpnkielce.pl/wp-content/uploads/2026/08/Regulamin-Rozgrywek-Pucharu-Polski-na-szczeblu-SZPN-sezon-2026-2027.pdf", opis: "Regulamin PP na szczeblu ŚZPN 2026/27 (skan): finał — zwycięzca 15 000 zł, pokonany 10 000 zł, przegrani półfinałów po 3 000 zł" },
        { url: "https://szpnkielce.pl/wp-content/uploads/2025/08/Projekt-Regulaminu-Pucharu-Polski-SZPN-2025-2026-z-dn-28.07.2025.pdf", opis: "Regulamin PP ŚZPN 2025/26 (projekt), § 17 — te same kwoty" }] },
    uwagi: "Nagrody za mistrzostwa lig (KEEZA 4 Liga, okręgowa, klasy A/B) — brak w Regulaminie Rozgrywek ŚZPN 2026/27 (https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf: § 20 tylko awanse/spadki, bez trofeów i nagród); Superpuchar ŚZPN — nie znaleziono (wyszukiwarka szpnkielce.pl, 03.12.2026).",
  },
};

/** Wpis ZPN po kodzie z engine/zpn.ts. */
export function nagrodyZpnKod(kod: string | undefined): NagrodyZpn | undefined {
  if (!kod) return undefined;
  return Object.values(NAGRODY_ZPN).find((n) => n.kod === kod);
}
