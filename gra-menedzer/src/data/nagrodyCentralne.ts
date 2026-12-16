// Trofea, medale, premie i nagrody indywidualne SZCZEBLA CENTRALNEGO (PZPN, Ekstraklasa SA, media) — stan 2026/27.
// Zasada: wpisujemy tylko to, co potwierdzają źródła (regulamin, komunikat, relacja ze zdjęciem). Pole `pewnosc` mówi, na ile:
//   „potwierdzone” — tekst regulaminu/komunikatu albo zdjęcie obejrzane bezpośrednio,
//   „prawdopodobne” — jedno źródło wtórne / ocena zdjęcia,
//   „brak-danych” — nagroda (tytuł) istnieje, ale jej formy nie udało się ustalić → w grze tytuł + neutralny model bez logo.
// Wygląd trofeów (sylwetki do Blendera) opisany w scratchpadzie trofea.md; modele: src/ui/three/zasoby/trofea.ts.

export type Pewnosc = "potwierdzone" | "prawdopodobne" | "niepewne" | "brak-danych";
export interface Zrodlo { url: string; opis?: string }
/** Forma nagrody: co fizycznie trafia do gabloty. „tytul” = sam tytuł (forma nieustalona). */
export type FormaNagrody = "puchar" | "statuetka" | "patera" | "medale" | "tytul" | "voucher";

export interface TrofeumKatalog {
  kod: string;
  nazwa: string;
  forma: FormaNagrody;
  /** Klucz modelu 3D (trofea.glb) — null: tylko wpis tekstowy. */
  model3d: string | null;
  /** Medale dla zawodników (kolor wg miejsca; `ile` — liczba z regulaminu, jeśli podana). */
  medale?: { kolor: "zloty" | "srebrny" | "brazowy"; ile?: number; wstazka?: string };
  /** Premia finansowa w zł (tylko potwierdzona; brak pola = brak danych lub brak premii — patrz `premiaOpis`). */
  premia?: number;
  premiaOpis?: string;
  opis: string;
  pewnosc: Pewnosc;
  zrodla: Zrodlo[];
}

const EKS_REG = { url: "https://prawosportowe.pl/a/regulamin-rozgrywek-pilkarskich-o-mistrzostwo-ekstraklasy-na-sezon-20252026", opis: "Regulamin Ekstraklasy 2025/26, art. 6 (medale za miejsca 1–3)" };
const EKS_TROF = [
  { url: "https://www.cksport.pl/pokazWiadomosc/33726_ekstraklasa_rozpoczyna_swietowanie_100_lecia_nowe_logo_pilka_i_trofeum_mistrzowskie.html", opis: "Jubileuszowe (złote) trofeum na 100-lecie ligi, prezentacja 2.06.2026" },
  { url: "https://legia.net/news/wyzsze-i-lzejsze-trofeum-mistrza-polski-w-nowym-wydaniu/18490", opis: "Statuetka orła z piłką, 71 cm, 10,8 kg (A. Czyczyło)" },
];
const PP_REG = { url: "https://pzpn.pl/public/system/files/site_content/635/6577-Regulamin%20Pucharu%20Polski%202025-2026.pdf", opis: "Regulamin PP 2025/26, pkt 14 (nagrody)" };
const PP_2627 = { url: "https://www.pzpn.pl/public/system/files/site_content/635/7379-Regulamin%20Pucharu%20Polski%202026-2027.pdf", opis: "Regulamin PP 2026/27 (uchwała VI/79)" };
const GALA = [
  { url: "https://pl.soccerway.com/wiadomosci/pi-ka-nozna-pko-bp-ekstraklasa-koulouris-zawodnikiem-sezonu-najwiecej-nagrod-dla-mistrza-lecha-gratulacje-od-probierza/QuqDEgh5", opis: "Gala Ekstraklasy — kategorie nagród" },
  { url: "https://www.tvp.info/93450871/gala-ekstraklasy-kto-zostal-najlepszym-pilkarzem-sezonu", opis: "Gala Ekstraklasy 25.05.2026 (sezon 2025/26)" },
  { url: "https://en.wikipedia.org/wiki/Ekstraklasa_Awards", opis: "Ekstraklasa Awards: kto głosuje, historia kategorii" },
];

/** Trofea zespołowe szczebla centralnego. */
export const TROFEA_CENTRALNE: Record<string, TrofeumKatalog> = {
  "ekstraklasa-1": { kod: "ekstraklasa-1", nazwa: "Trofeum Mistrza Polski (PKO BP Ekstraklasa)", forma: "statuetka", model3d: "ekstraklasa",
    medale: { kolor: "zloty", wstazka: "#1b2a5c" }, opis: "Statuetka orła ze skrzydłami w „V” i piłką na cokole-niecce stadionu; od 2026/27 jubileuszowa, złota. Wręcza Ekstraklasa SA na stadionie mistrza po ostatniej kolejce.",
    pewnosc: "potwierdzone", zrodla: [...EKS_TROF, EKS_REG] },
  "ekstraklasa-2": { kod: "ekstraklasa-2", nazwa: "Srebrne medale Mistrzostw Polski", forma: "medale", model3d: null, medale: { kolor: "srebrny", wstazka: "#1b2a5c" },
    opis: "Za 2. miejsce regulamin przewiduje tylko medale (bez patery).", pewnosc: "potwierdzone", zrodla: [EKS_REG] },
  "ekstraklasa-3": { kod: "ekstraklasa-3", nazwa: "Brązowe medale Mistrzostw Polski", forma: "medale", model3d: null, medale: { kolor: "brazowy", wstazka: "#1b2a5c" },
    opis: "Za 3. miejsce regulamin przewiduje tylko medale.", pewnosc: "potwierdzone", zrodla: [EKS_REG] },
  "liga1-1": { kod: "liga1-1", nazwa: "Puchar za mistrzostwo Betclic 1. Ligi", forma: "puchar", model3d: "liga1",
    opis: "Od 2024/25: 70 cm, ok. 6 kg, stal szczotkowana — dwie wstęgi i emblemat ligi (Grupa Glasso). Wręczany po ostatniej kolejce.", pewnosc: "potwierdzone",
    zrodla: [{ url: "https://sportowefakty.wp.pl/pilka-nozna/1158090/nowe-trofeum-w-betclic-i-lidze-tego-jeszcze-nie-bylo-foto", opis: "Nowe trofeum 1. Ligi" },
      { url: "https://www.meczyki.pl/newsy/pilka-nozna/nowe-trofeum-za-mistrzostwo-betclic-1-ligi-zobacz-puchar-w-twoim-miescie/256882", opis: "Zdjęcie trofeum" }] },
  "liga1-awans": { kod: "liga1-awans", nazwa: "Patera PZPN „z okazji awansu” (Betclic 1. Liga)", forma: "patera", model3d: "liga1_awans",
    opis: "Okolicznościowa patera z falistym brzegiem i motywem cyfry „1”, wręczona m.in. Śląskowi Wrocław (awans z 2. miejsca, 24.05.2026).", pewnosc: "potwierdzone",
    zrodla: [{ url: "https://www.wroclaw.pl/sport/awans-slaska-do-ekstraklasy-mecz-na-stadionie-strefa-kibica-na-placu-wolnosci", opis: "„PZPN wręczył drużynie z okazji awansu okolicznościową paterę”" }] },
  "liga2-1": { kod: "liga2-1", nazwa: "Trofeum mistrza Betclic 2. Ligi (patera)", forma: "patera", model3d: "liga2", medale: { kolor: "zloty", wstazka: "#c8102e" },
    opis: "Polonia Bytom (2024/25) „odebrała trofeum dla triumfatora rozgrywek”: srebrny talerz na czerwonej desce; złote medale na czerwonych wstążkach (ocena zdjęcia).", pewnosc: "prawdopodobne",
    zrodla: [{ url: "https://futbolnews.pl/newsroom/179125,34-kolejce-betclic-2-liga", opis: "Relacja z 34. kolejki" }, { url: "https://www.bytomski.pl/bytomianie-przegrali-ale-wygrali-polonia-mistrzem-ii-ligi", opis: "Zdjęcie dekoracji" }] },
  "liga3-1": { kod: "liga3-1", nazwa: "Mistrzostwo grupy Betclic 3. Ligi", forma: "tytul", model3d: "liga3",
    opis: "Regulamin 1./2./3. Ligi 2026/27 nie przewiduje trofeum; relacji z wręczenia nie znaleziono. W grze: tytuł + neutralna patera (projekt bez logo).", pewnosc: "brak-danych",
    zrodla: [{ url: "https://pzpn.pl/public/system/files/site_content/635/7380-Regulamin%201.%20Ligi%202.%20Ligi%20i%203.%20Ligi%20na%20sezon%202026-2027.pdf", opis: "Regulamin 1./2./3. Ligi 2026/27 — brak rozdziału o nagrodach" }] },
  "pp-zdobywca": { kod: "pp-zdobywca", nazwa: "STS Puchar Polski", forma: "puchar", model3d: "pp", medale: { kolor: "zloty", ile: 40 }, premia: 5_000_000,
    opis: "Przechodni Puchar Polski (chromowany tulipan, ok. 69 cm, ok. 11 kg, proj. 2014) + replika/miniatura na własność + 40 medali; 5 000 000 zł netto i miejsce w eliminacjach Ligi Europy.", pewnosc: "potwierdzone",
    zrodla: [PP_REG, PP_2627, { url: "https://www.sportmarketing.pl/marketing/109200/tak-powstal-puchar-polski-czy-musi-byc-taki-ciezki/", opis: "Historia trofeum" }] },
  "pp-finalista": { kod: "pp-finalista", nazwa: "Finalista STS Pucharu Polski", forma: "medale", model3d: null, medale: { kolor: "srebrny", ile: 40 }, premia: 1_000_000,
    opis: "40 medali pamiątkowych i 1 000 000 zł netto.", pewnosc: "potwierdzone", zrodla: [PP_REG] },
  superpuchar: { kod: "superpuchar", nazwa: "STS Superpuchar Polski", forma: "patera", model3d: "superpuchar", premia: 0,
    premiaOpis: "PZPN nie przewidział nagród finansowych za Superpuchar.",
    opis: "Od 2014 nagroda ma formę tacy/patery ze złotym rantem; mecz mistrza z zdobywcą PP w lipcu, na stadionie mistrza, remis → od razu karne.", pewnosc: "prawdopodobne",
    zrodla: [{ url: "https://pl.wikipedia.org/wiki/Superpuchar_Polski_w_pi%C5%82ce_no%C5%BCnej", opis: "Forma trofeum od 2014" },
      { url: "https://weszlo.com/pzpn-nie-da-nagrod-lech-i-tak-zarobi-kulisy-superpucharu-polski/", opis: "Brak nagród finansowych PZPN" }] },
  "clj-u19": { kod: "clj-u19", nazwa: "Mistrzostwo Polski juniorów — Centralna Liga Juniorów U-19", forma: "tytul", model3d: null,
    opis: "Mistrz CLJ U-19 gra w Młodzieżowej Lidze Mistrzów UEFA. Formy trofeum nie ustalono.", pewnosc: "brak-danych",
    zrodla: [{ url: "https://en.wikipedia.org/wiki/Central_Junior_League_(Poland)", opis: "CLJ — mistrz U-19 do UEFA Youth League" }] },
  "clj-u17": { kod: "clj-u17", nazwa: "Mistrzostwo Polski juniorów młodszych — Centralna Liga Juniorów U-17", forma: "tytul", model3d: null,
    opis: "Tytuł mistrza Polski CLJ U-17 (finał rozgrywany przez PZPN). Formy trofeum nie ustalono.", pewnosc: "brak-danych",
    zrodla: [{ url: "https://www.wroclaw.pl/sport/mlodzi-na-medal-slask-wroclaw-u15-mistrzem-polski", opis: "Przykład finału CLJ (U-15, 13.06.2026)" }] },
};

/** STS Puchar Polski — nagrody finansowe za etap, na którym klub odpadł (regulamin PP 2025/26 pkt 14.3; 2026/27 bez zmian kwot rund).
 *  Klucz = indeks rundy w NAZWY_GLOWNY (engine/puchar.ts): 0 runda wstępna (brak nagrody), 1 = I runda („1/32”), 2 = 1/16 … 6 = finał. */
export const PREMIE_PP_CENTRALNY: { przegranyWRundzie: Record<number, number>; finalista: number; zdobywca: number; zdobywcaWzpn: number; finalistaWzpn: number; zrodla: Zrodlo[] } = {
  przegranyWRundzie: { 0: 0, 1: 15_000, 2: 45_000, 3: 90_000, 4: 190_000, 5: 380_000 },
  finalista: 1_000_000,
  zdobywca: 5_000_000,
  zdobywcaWzpn: 50_000, // dla zdobywców PP na szczeblu WZPN (pkt 14.3 a) — część ZPN podaje własne kwoty (data/nagrodyZpn.ts)
  finalistaWzpn: 25_000, // pkt 14.5
  zrodla: [PP_REG, { url: "https://www.pzpn.pl/public/system/files/site_content/635/7379-Regulamin%20Pucharu%20Polski%202026-2027.pdf", opis: "Regulamin Pucharu Polski 2026/27 (uchwała VI/79), pkt 14.3 lit. a–h i 14.5 — kwoty netto 2026/27" }],
};

export type KodNagrodyInd =
  | "eks-pilkarz" | "eks-trener" | "eks-bramkarz" | "eks-obronca" | "eks-pomocnik" | "eks-napastnik" | "eks-mlodziezowiec" | "eks-krol"
  | "eks-pilkarz-miesiaca" | "eks-mlodziezowiec-miesiaca" | "l1-pilkarz-miesiaca"
  | "pn-trener" | "pn-odkrycie" | "pn-ligowiec" | "pn-obcokrajowiec" | "pn-pierwszoligowiec" | "pn-druzyna"
  | "krol-strzelcow" | "xi-kolejki" | "xi-sezonu" | "region-plebiscyt" | "region-plebiscyt-trener" | "podokreg-plebiscyt";

export interface NagrodaIndKatalog { kod: KodNagrodyInd; nazwa: string; kto: string; kiedy: string; pewnosc: Pewnosc; zrodla: Zrodlo[]; model3d?: string }

/** Nagrody indywidualne szczebla centralnego (tylko te, które realnie się przyznaje). */
export const NAGRODY_IND_CENTRALNE: Partial<Record<KodNagrodyInd, NagrodaIndKatalog>> = {
  "eks-pilkarz": { kod: "eks-pilkarz", nazwa: "Piłkarz Sezonu PKO BP Ekstraklasy", kto: "głosują piłkarze ligi", kiedy: "Gala Ekstraklasy po ostatniej kolejce", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-trener": { kod: "eks-trener", nazwa: "Trener Sezonu PKO BP Ekstraklasy", kto: "dziennikarze", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-bramkarz": { kod: "eks-bramkarz", nazwa: "Bramkarz Sezonu PKO BP Ekstraklasy", kto: "dziennikarze", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-obronca": { kod: "eks-obronca", nazwa: "Obrońca Sezonu PKO BP Ekstraklasy", kto: "dziennikarze", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-pomocnik": { kod: "eks-pomocnik", nazwa: "Pomocnik Sezonu PKO BP Ekstraklasy", kto: "dziennikarze", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-napastnik": { kod: "eks-napastnik", nazwa: "Napastnik Sezonu PKO BP Ekstraklasy", kto: "dziennikarze", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-mlodziezowiec": { kod: "eks-mlodziezowiec", nazwa: "Młodzieżowiec Sezonu PKO BP Ekstraklasy", kto: "Ekstraklasa SA z PKO Bankiem Polskim — spośród Młodzieżowców Miesiąca", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-krol": { kod: "eks-krol", nazwa: "Król strzelców PKO BP Ekstraklasy", kto: "klasyfikacja strzelców (nagroda wręczana na gali od 2006/07)", kiedy: "Gala Ekstraklasy", pewnosc: "potwierdzone", zrodla: GALA, model3d: "statuetka" },
  "eks-pilkarz-miesiaca": { kod: "eks-pilkarz-miesiaca", nazwa: "Piłkarz Miesiąca PKO BP Ekstraklasy", kto: "Ekstraklasa SA", kiedy: "co miesiąc", pewnosc: "prawdopodobne",
    zrodla: [{ url: "https://www.meczyki.pl/sportbuzz/jesus-imaz-pilkarzem-miesiaca-w-ekstraklasie/354087", opis: "„Jesus Imaz Piłkarzem Miesiąca w Ekstraklasie”" }] },
  "eks-mlodziezowiec-miesiaca": { kod: "eks-mlodziezowiec-miesiaca", nazwa: "Młodzieżowiec Miesiąca PKO BP Ekstraklasy", kto: "Ekstraklasa SA z PKO BP — Polacy z rocznika młodzieżowca", kiedy: "co miesiąc", pewnosc: "potwierdzone",
    zrodla: [{ url: "https://www.lechpoznan.pl/en/news,8,monka-named-youth%C2%A0player-of-the-month,47711.html", opis: "Mońka Młodzieżowcem Miesiąca (05.2026)" }] },
  "l1-pilkarz-miesiaca": { kod: "l1-pilkarz-miesiaca", nazwa: "Piłkarz Miesiąca Betclic 1. Ligi", kto: "Pierwsza Liga Piłkarska", kiedy: "co miesiąc", pewnosc: "prawdopodobne",
    zrodla: [{ url: "https://wislakrakow.com/en/blogs/news/ba-betclic-1-liga-wybiera-pilkarza-lipca-i-sierpnia-2024-09-03", opis: "„Betclic 1 Liga wybiera piłkarza lipca i sierpnia”" }] },
  "pn-trener": { kod: "pn-trener", nazwa: "Trener Roku — Plebiscyt tygodnika „Piłka Nożna”", kto: "tygodnik „Piłka Nożna”", kiedy: "gala na początku roku (za rok kalendarzowy)", pewnosc: "potwierdzone",
    zrodla: [{ url: "https://www.pap.pl/aktualnosci/plebiscyt-tygodnika-pilki-noznej-rozstrzygniety-kto-zostal-najlepszym-zawodnikiem", opis: "PAP — kategorie 2024: Ligowiec, Obcokrajowiec, Pierwszoligowiec, Drużyna, Piłkarka, Odkrycie, Trener, Piłkarz Roku" }], model3d: "statuetka" },
  "pn-odkrycie": { kod: "pn-odkrycie", nazwa: "Odkrycie Roku — Plebiscyt „Piłki Nożnej”", kto: "tygodnik „Piłka Nożna”", kiedy: "gala na początku roku", pewnosc: "potwierdzone", zrodla: [], model3d: "statuetka" },
  "pn-ligowiec": { kod: "pn-ligowiec", nazwa: "Ligowiec Roku — Plebiscyt „Piłki Nożnej”", kto: "tygodnik „Piłka Nożna”", kiedy: "gala na początku roku", pewnosc: "potwierdzone", zrodla: [], model3d: "statuetka" },
  "pn-obcokrajowiec": { kod: "pn-obcokrajowiec", nazwa: "Obcokrajowiec Roku — Plebiscyt „Piłki Nożnej”", kto: "tygodnik „Piłka Nożna”", kiedy: "gala na początku roku", pewnosc: "potwierdzone", zrodla: [], model3d: "statuetka" },
  "pn-pierwszoligowiec": { kod: "pn-pierwszoligowiec", nazwa: "Pierwszoligowiec Roku — Plebiscyt „Piłki Nożnej”", kto: "tygodnik „Piłka Nożna”", kiedy: "gala na początku roku", pewnosc: "potwierdzone", zrodla: [], model3d: "statuetka" },
  "pn-druzyna": { kod: "pn-druzyna", nazwa: "Drużyna Roku — Plebiscyt „Piłki Nożnej”", kto: "tygodnik „Piłka Nożna”", kiedy: "gala na początku roku", pewnosc: "potwierdzone", zrodla: [], model3d: "statuetka" },
  "krol-strzelcow": { kod: "krol-strzelcow", nazwa: "Król strzelców", kto: "klasyfikacja strzelców ligi (tytuł statystyczny; nagroda rzeczowa tylko tam, gdzie ZPN/sponsor ją funduje)", kiedy: "koniec sezonu", pewnosc: "potwierdzone", zrodla: [] },
  "xi-kolejki": { kod: "xi-kolejki", nazwa: "Jedenastka kolejki", kto: "wybór mediów (np. serwisy wynikowe)", kiedy: "po każdej kolejce", pewnosc: "potwierdzone",
    zrodla: [{ url: "https://pl.soccerway.com/wiadomosci/pi-ka-nozna-pko-bp-ekstraklasa-jedenastka-26-kolejki-pko-bp-ekstraklasy-genera-nene-prowadzi-jage-do-mistrzostwa/f7l5JW4N", opis: "Przykład: jedenastka 26. kolejki" }] },
  "xi-sezonu": { kod: "xi-sezonu", nazwa: "Jedenastka sezonu PKO BP Ekstraklasy", kto: "wybór mediów", kiedy: "po sezonie", pewnosc: "prawdopodobne",
    zrodla: [{ url: "https://www.flashscore.pl/wiadomosci/pi-ka-nozna-pko-bp-ekstraklasa-jedenastka-sezonu-pko-bp-ekstraklasy-dominacja-graczy-lecha-jedno-nieoczywiste-nazwisko/UkFYzhDi/", opis: "Jedenastka sezonu (media)" }] },
};

/** Czego świadomie NIE ma w grze (sprawdzone, nie istnieje albo niepotwierdzone) — do raportu/encyklopedii. */
export const POMINIETE_CENTRALNE: { nazwa: string; powod: string }[] = [
  { nazwa: "Puchar Ekstraklasy", powod: "Rozgrywki nie istnieją w sezonie 2026/27 (ostatnia edycja 2008/09); brak informacji o powrocie." },
  { nazwa: "Trener Miesiąca PKO BP Ekstraklasy", powod: "Potwierdzony historycznie (2017), brak potwierdzenia, że jest przyznawany w 2026/27." },
  { nazwa: "Gol Sezonu", powod: "Nie jest nagrodą ligi — przyznają ją nadawcy TV, bez stałego regulaminu." },
  { nazwa: "Numer Sezonu", powod: "Wyróżnienie marketingowe sponsora za wyczyn statystyczny — nie modelujemy." },
  { nazwa: "Piłkarz Roku / Piłkarka Roku („Piłka Nożna”)", powod: "Laureaci to zwykle reprezentanci grający za granicą — poza symulacją gry." },
  { nazwa: "Nagrody sezonu Betclic 1./2./3. Ligi (gala)", powod: "Nie znaleziono potwierdzenia gali ani kategorii za 2025/26." },
  { nazwa: "Puchary dla wicemistrza i 3. drużyny 2./3. Ligi", powod: "Brak danych." },
  { nazwa: "Medale Superpucharu Polski i wygląd medali Pucharu Polski", powod: "Brak danych." },
];
