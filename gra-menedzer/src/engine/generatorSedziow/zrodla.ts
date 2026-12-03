// Źródła studia sędziów (tylko strony publiczne, bez logowania). Listy kolegiów ZPN — także w data/sedziowieZpnRealni.ts (ZRODLA_ZPN),
// generowane skryptem scripts/sedziowie/zrodla/buduj_dane.py z wypisów w scripts/sedziowie/zrodla/surowe/.
export interface Zrodlo { temat: string; url: string; co: string }
export const ZRODLA_SEDZIOW: Zrodlo[] = [
  // ——— Polska: zasady obsady, ryczałty, przepisy ———
  { temat: "obsada/ryczałty", url: "https://pzpn.pl/public/system/files/site_content/941/7133-Konwencja_Sedziowska_PZPN.pdf", co: "Konwencja Sędziowska PZPN (tekst jedn. IV/2025): § 41 TopAmator A/B/C i grupy asystentów; zał. 5 (ryczałty ZPN), zał. 6 (ryczałty centralne, VAR/AVAR, PP, Superpuchar)" },
  { temat: "przepisy", url: "https://wielkopolskizpn.pl/files/document/279/postanowienia-polskiego-zwiazku-pilki-noznej-do-przepisow-gry-202627-3068.pdf", co: "Postanowienia PZPN do Przepisów Gry 2026/27: art. 6 pkt 10 (asystenci klubowi), pkt 17 (zastępstwa), pkt 37 (jednolity kolor zespołu), pkt 40–41 (odznaki)" },
  { temat: "obsada Ekstraklasy", url: "https://pzpn.pl/public/system/files/articles/14187/7667-Komunikat-%20Ex.pdf", co: "Komunikat obsady 14. kolejki Ekstraklasy 2026/27: Sędzia, AS1, AS2, Techniczny, VAR, AVAR" },
  { temat: "obsada Ekstraklasy", url: "https://pzpn.pl/federacja/sedziowie/obsada-sedziowska/ekstraklasa/2026-11-05/obsada-sedziowska-14-kolejki-pko-bp-ekstraklasy", co: "strona obsady (ta sama osoba w różnych funkcjach w różnych dniach kolejki)" },
  { temat: "listy KS PZPN", url: "https://pzpn.pl/public/system/files/site_content/1013/7426-Listy_s%C4%99dzi%C3%B3w_20262027.pdf", co: "listy sędziów szczebla centralnego 2026/27 (Ekstraklasa, I liga, II liga, TopAmator C, asystenci, VAR) — data/sedziowieKs.ts" },
  { temat: "VAR", url: "https://pzpn.pl/en/association/news/2026-07-23/the-pzpn-var-centre-unveiled", co: "centrum VAR PZPN (Video Operation Room) — od 2026/27 VAR/AVAR pracują w siedzibie PZPN" },
  { temat: "ryczałty ZPN", url: "https://wielkopolskizpn.pl/files/document/282/ekwiwalent-za-mecze-mistrzowskie-2924.pdf", co: "Wielkopolski ZPN — ekwiwalent sędziowski 2026/27 (IV liga – klasa C, obserwatorzy)" },
  { temat: "kary za krytykę", url: "https://rpo.gov.pl/sites/default/files/2023-10/Odpowiedz_PZPN_zwiazki_sportowe_dyscyplinarki_24.10.2023_0.pdf", co: "odpowiedź PZPN dla RPO (24.10.2023): krytyka sędziów — upomnienie, nagana, kara pieniężna" },
  { temat: "stroje ZPN", url: "https://sedzia.net/zina-partner-techniczny-ks-zzpn/", co: "KS ZZPN — partner techniczny kolegium (stroje), 13.08.2026 (marki nie pokazujemy)" },
  // ——— listy kolegiów ZPN (prawdziwi sędziowie niższych lig) ———
  { temat: "KS ZZPN", url: "https://sedzia.net/sedziowie-iv-ligi-sezon-2026-27/", co: "sędziowie IV ligi ZZPN 2026/27 (też klasy okręgowej, A, kadeci, obserwatorzy — sedzia.net)" },
  { temat: "KS Śl. ZPN", url: "https://ks.slzpn.pl/iv-liga/", co: "sędziowie i asystenci III/IV/V ligi i okręgówki, obserwatorzy (ks.slzpn.pl)" },
  { temat: "Podkarpacki ZPN", url: "https://podkarpackizpn.pl/poznalismy-liste-sedziow-4-ligi-podkarpackiej-na-sezon-2026-2027/", co: "lista sędziów IV ligi podkarpackiej 2026/27" },
  { temat: "Wielkopolski ZPN", url: "https://wielkopolskizpn.pl/files/document/499/lista-sedziow-iv-liga-202627-2902.pdf", co: "listy sędziów IV, V ligi, okręgówki, A i B klasy 2026/27 (z podziałem na okręgi)" },
  { temat: "KS Lubelskiego ZPN", url: "https://kolegium.lzpn.pl/sedziowie/szczebel-regionalny/", co: "IV liga 2026/27 wg komisji + listy komisji Lublin (PDF), Biała Podlaska (XLSX), Chełm i Zamość (DOCX) — okręgówka, A, B, niesklasyfikowani, kursy" },
  { temat: "WS Łódź (ŁZPN)", url: "https://ws.lzpn.org/wp-content/uploads/2026/08/Komunikat-2_2026.pdf", co: "komunikat nr 2/2026 — sędziowie WS Łódź 2026/27: IV liga, okręgówka, A, B, sędziowie próbni; obserwatorzy" },
  { temat: "Konwencja Sędziowska PZPN § 41", url: "https://dzpn.pl/wp-content/uploads/2026/07/7421-Konwencja-Sedziowska-PZPN-uchwala-Zarzadu-VII.2026.pdf", co: "uchwała Zarządu PZPN VII/94 (23.06.2026): granice wieku sędziów (TopAmator B/C i asystenci III ligi — 45, zawodowi — 50, VAR — 52) — smaczki.ts" },
  { temat: "MZPN Podhale", url: "https://pppn.nowytarg.pl/listy-sedziow", co: "listy sędziów i obserwatorów Podokręgu Nowy Targ" },
  // ——— UEFA ———
  { temat: "kategorie UEFA", url: "https://editorial.uefa.com/resources/02a6-20d1efc980ef-11e3602a0c71-1000/20260608_circular_2026_34_en.zip", co: "okólnik UEFA 34/2026 — kategorie sędziów (Elite/First/Second) od 1.07.2026 — data/sedziowieUefa.ts" },
  { temat: "zespoły UEFA", url: "https://en.wikipedia.org/wiki/2026_FIFA_World_Cup_officials", co: "zespoły sędziowskie (sędzia + asystenci) i VAR z MŚ 2026 — asystenci sędziów UEFA" },
  { temat: "stroje UEFA", url: "https://www.uefa.com/uefasupercup/news/029c-1e78481347e3-f69299d5d34c-1000--uefa-super-cup-debut-for-new-official-uefa-referee-match-kit", co: "stroje sędziów UEFA 2025/26–2026/27: 4 kolory, czarne spodenki, getry z czarnym V" },
  { temat: "VAR UEFA", url: "https://uefa.com/news-media/news/0283-1875904e7ac4-1a12535d5afb-1000--use-of-var-to-expand-in-uefa-champions-league-uefa-europa-", co: "VAR: LM i LE od eliminacji, LK od play-off (cykl 2024–27)" },
  { temat: "terminy LM", url: "https://uefa.com/uefachampionsleague/news/02a6-20d57cfcd03e-407c22a7f465-1000--2026-27-champions-league-teams-dates-draws-format-final/", co: "terminarz LM 2026/27 (dni meczowe, finał 5.06.2027 Madryt)" },
];
/** Co jest MODELEM (a nie danymi ze źródła) — do README i wizytówek. */
export const MODELE_SEDZIOW = [
  "odsetek meczów klas A/B/C bez związkowych asystentów (asystenci klubowi)",
  "osoby w ZPN bez publicznych list kolegiów (generowane z DNA, oznaczone „generowany”)",
  "kolory kompletów KS PZPN i kolegiów ZPN na 2026/27 (niepublikowane) i emblematy rozgrywek (własne)",
  "przydział kategorii UEFA do faz pucharów; asystenci sędziów UEFA spoza MŚ 2026 (generowani, „gen.”)",
  "wysokości kar pieniężnych za krytykę i długość przerw w obsadach",
  "wiek i staż prawdziwych sędziów ZPN (listy nie podają dat urodzenia)",
];
