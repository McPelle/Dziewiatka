// Źródła przepisów awansów, spadków, baraży i nagród ligowych 2026/27 — generator awansów i spadków.
// Wpisujemy tylko dokumenty, które zostały przeczytane (tekst w scripts/zgodnosc/zrodla.ts albo w nagłówkach regulyZpn.ts
// i konfiguracji generatora województw). URL — tylko gdy jest znany i publiczny; bez URL podajemy nazwę dokumentu i paragraf.

export interface ZrodloPrzepisu { dokument: string; paragraf?: string; url?: string }

export const PZPN = {
  regulamin123: { dokument: "Regulamin Rozgrywek o Mistrzostwo 1. Ligi, 2. Ligi i 3. Ligi 2026/2027 (uchwała Zarządu PZPN nr VI/78 z 14.05.2026)",
    url: "https://pzpn.pl/public/system/files/site_content/635/7380-Regulamin%201.%20Ligi%202.%20Ligi%20i%203.%20Ligi%20na%20sezon%202026-2027.pdf" },
  vi85: { dokument: "Uchwała Zarządu PZPN nr VI/85 z 7.06.2024 w sprawie zasad spadków klubów 2. Ligi, awansów i spadków klubów 3. Ligi i awansów klubów 4. Ligi od sezonu 2024/2025 (tekst w sprawozdaniu z posiedzenia Zarządu PZPN nr VI/2024, s. 85–86)",
    paragraf: "art. 5–6", url: "https://www.pzpn.pl/public/system/files/site_content/635/6125-Sprawozdanie%20z%20posiedzenia%20Zarz%C4%85du%20VI.%202024.pdf" },
  ix140: { dokument: "Uchwała Zarządu PZPN nr IX/140 z 3 i 7.07.2008 w sprawie organizacji rozgrywek w piłkę nożną (tekst jednolity)",
    url: "https://www.pzpn.pl/public/system/files/site_content/635/3761-Uchwa%C5%82a%20nr%20IX.140%20z%20dnia%203%20i%207%2007.2008%20-%20organizacja%20rozgrywek%20w%20pi%C5%82k%C4%99%20no%C5%BCn%C4%85%20tj.%2004-11-2020.pdf" },
  xii183: { dokument: "Uchwała Zarządu PZPN nr XII/183 z 6.12.2019 w sprawie zasad uzupełniania klas rozgrywkowych" },
  ekstraklasa: { dokument: "Regulamin Rozgrywek Piłkarskich o Mistrzostwo Ekstraklasy (uchwała PZPN nr III/45 z 27.03.2023 „na sezon 2023/2024 i następne”)",
    url: "https://prawosportowe.pl/a/regulamin-rozgrywek-pilkarskich-o-mistrzostwo-ekstraklasy-na-sezon-20252026" },
  licencje: { dokument: "System licencyjny dla klubów i ligi — sezon 2026/2027 i następne (załącznik do uchwały Zarządu PZPN nr 1/5 z 30.01.2026)" },
  dyscyplinarny: { dokument: "Regulamin Dyscyplinarny PZPN (tekst jednolity, styczeń 2026)",
    url: "https://slzpn.pl/wp-content/uploads/2025/02/7374-REGULAMIN-DYSCYPLINARNY-PO-ZMIANACH-STYCZEN-2026-002.pdf" },
} satisfies Record<string, ZrodloPrzepisu>;

/** Regulaminy awansów i spadków wojewódzkich ZPN 2026/27 (klucz = KodZpn z engine/zpn.ts). */
export const ZRODLA_ZPN: Record<string, ZrodloPrzepisu> = {
  POM: { dokument: "Regulamin rozgrywek Pomorskiego ZPN 2026/27 + uchwała Zarządu nr 145/Z/2025" },
  ZZPN: { dokument: "Regulamin Rozgrywek Mistrzowskich ZZPN 2026/27 (v1.2)", paragraf: "§ 19, załącznik nr 3" },
  KP: { dokument: "Regulamin rozgrywek mistrzowskich K-PZPN 2026/27, załącznik nr 7 (awanse i spadki)", paragraf: "zał. 7 pkt 2–5, § 31", url: "https://kpzpn.pl/wp-content/uploads/2026/06/ZALACZNIK-NR-7.pdf" },
  MZPN: { dokument: "Regulamin rozgrywek IV ligi i niższych klas MZPN 2026/27 (zatw. 27.07.2026)", paragraf: "§ 14, § 20–22", url: "https://malopolskizpn.pl/wp-content/uploads/2026/07/Regulamin_4-liga_2026-27_280726.pdf" },
  WM: { dokument: "Regulaminy rozgrywek WMZPN 2026/27 (lipiec 2026), załącznik nr 7", paragraf: "zał. 7, § 50", url: "https://wmzpn.pl/wp-content/uploads/2026/07/regulaminy_rozgrywek_wmzpn_2026-27-zatwierdzone-lipiec-2026.pdf" },
  POD: { dokument: "Regulamin rozgrywek Podlaskiego ZPN 2026/27, załącznik nr 3", paragraf: "zał. 3, § 24" },
  LUB: { dokument: "Regulamin rozgrywek IV ligi i niższych klas Lubuskiego ZPN 2026/27", paragraf: "art. 17 § 20–22", url: "https://lubuskizpn.pl/wp-content/uploads/2022/03/Regulamin-IV-ligi-i-nizsz.klas-rozgr.Sezon-2026-2027.pdf" },
  OPO: { dokument: "Regulamin Rozgrywek OZPN 2026/27 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; tekst przeczytany 03.12.2026)", paragraf: "§ 21 ust. 1–17, § 22, § 57–58", url: "https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714" },
  DOL: { dokument: "Regulamin rozgrywek DZPN 2026/27 v1.3 + regulamin baraży", paragraf: "§ 29", url: "https://dzpn.pl/wp-content/uploads/2026/07/Ostateczna_Regulamin-rozgrywek-na-sezon-2026_2027_v1.3.pdf" },
  SLA: { dokument: "Regulaminy rozgrywek IV ligi, V ligi, klasy okręgowej i podokręgów Śl. ZPN 2026/27 (uchw. 42/26/Z i 43/26/Z); Przepisy § 14 ust. 8", url: "https://slzpn.pl/wp-content/uploads/2026/07/Regulamin-rozgrywek-IV-ligi-w-sezonie-2026_27.pdf" },
  LOD: { dokument: "Regulamin Rozgrywek ŁZPN 2026/27 (uchwała XXVI/38/2026), Aneks nr 1 — awanse i spadki", paragraf: "Aneks nr 1 § 3–4" },
  LUBL: { dokument: "Regulamin seniorskich rozgrywek mistrzowskich LZPN 2026/27, załącznik nr 7 (awanse i spadki)", paragraf: "zał. 7", url: "https://lzpn.pl/wp-content/uploads/2026/08/REGULAMIN-SENIORSKICH-ROZGRYWEK-MISTRZOWSKICH-LZPN-W-S.-2026-27-2.pdf" },
  MAZ: { dokument: "Mazowiecki ZPN — Regulamin Rozgrywek 2026/27 i „Zasady awansów i spadków po zakończeniu sezonu 2026/27”" },
  PKR: { dokument: "Regulamin Rozgrywek Podkarpackiego ZPN 2026/27 (IV liga ust. 6) + uchwały podokręgów (Rzeszów 2026/27)" },
  SWK: { dokument: "Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/27 + uchwała Zarządu ŚZPN 76/VII/2026", paragraf: "§ 20", url: "https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf" },
  WLKP: { dokument: "Regulamin rozgrywek seniorów IV ligi, klas niższych i młodzieżowych WZPN 2026/27 (uchw. VIII/93/2026), załącznik nr 1 — zasady awansów i spadków", paragraf: "zał. 1",
    url: "https://wielkopolskizpn.pl/files/document/491/regulamin-rozgrywek-seniorow-iv-ligi-klas-nizszych-oraz-klas-mlodziezowych-na-sezon-20262027-2934.pdf" },
};

/** Grupy 3. Ligi 2026/27 — przypisanie województw (VI/78 art. 1 ust. 3). */
export const GRUPY_III_LIGI: Record<1 | 2 | 3 | 4, string[]> = {
  1: ["łódzkie", "mazowieckie", "podlaskie", "warmińsko-mazurskie"],
  2: ["kujawsko-pomorskie", "pomorskie", "zachodniopomorskie", "wielkopolskie"],
  3: ["lubuskie", "dolnośląskie", "opolskie", "śląskie"],
  4: ["świętokrzyskie", "małopolskie", "lubelskie", "podkarpackie"],
};
export function grupaIIILigi(woj: string): 1 | 2 | 3 | 4 | undefined {
  for (const g of [1, 2, 3, 4] as const) if (GRUPY_III_LIGI[g].includes(woj)) return g;
  return undefined;
}
