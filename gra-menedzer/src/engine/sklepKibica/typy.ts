// Sklep kibica (fanshop) — typy stanu. Stan klubu gracza w StanGry.sklepKibica (leniwie, migracja w zapis.ts).

export type KategoriaProduktu =
  | "koszulki" | "odziez" | "szaliki" | "czapki" | "flagi" | "dom" | "gadzety" | "dzieci" | "kolekcje" | "limitowane" | "vouchery" | "wsparcie";

/** Kanały sprzedaży: stolik/stoisko w dniu meczu, sklep stacjonarny przy stadionie, sklep internetowy, sklep w muzeum, punkty partnerskie w mieście, biuro klubu („u kierownika”). */
export type KanalSprzedazy = "stoisko" | "sklep" | "online" | "muzeum" | "punkty" | "biuro";

/** Pory roku handlu kibicowskiego (kalendarz z daty gry). */
export type OkazjaHandlu = "start" | "szkola" | "mikolajki" | "swieta" | "czarnyPiatek" | "dzienDziecka" | "lato" | "zima" | "wyprzedaz";

/** Jaką koszulkę przedstawia produkt (podgląd rysuje renderer stroju klubu). */
export type RodzajKoszulki = "dom" | "wyj" | "trzeci" | "br" | "retro" | "treningowa" | "kibica" | "edycja";

/** Szablon produktu katalogu (nazwa składana z tożsamości klubu). */
export interface SzablonProduktu {
  id: string;
  kat: KategoriaProduktu;
  /** nazwa wyświetlana; {K} — nazwa klubu, {M} — miasto, {P} — przydomek, {B} — barwy, {S} — sezon „2026/27”, {R} — rok, {Ma} — maskotka */
  nazwa: string;
  opis: string;
  /** koszt jednostkowy przy dużym nakładzie (zł) */
  koszt: number;
  /** cena referencyjna w Ekstraklasie (zł) — niżej skalowana szczeblem */
  cena: number;
  /** roczny popyt: sztuk na 1000 osób bazy kibiców przy cenie referencyjnej */
  popyt: number;
  /** szczeble, na których produkt istnieje (1 = Ekstraklasa) */
  od: number; do: number;
  /** minimalny nakład zamówienia (szt.) i czas dostawy (dni) */
  naklad: number; dostawa: number;
  /** udział sprzedaży w dniu meczu (stoisko) — reszta: sklep/online/„u kierownika” */
  meczowy: number;
  okazje?: OkazjaHandlu[];
  dzieci?: boolean;
  koszulka?: RodzajKoszulki;
  /** nadruk nazwiska i numeru zawodnika (usługa) */
  personalizacja?: boolean;
  /** kolekcja sezonowa — po premierze nowego kompletu stary rocznik traci popyt */
  sezonowy?: boolean;
  /** wymaga obiektu/kanału */
  wymaga?: "sklep" | "online" | "muzeum" | "maskotka" | "trofea";
  /** licencja potrzebna do sprzedaży (logo ligi) */
  licencja?: "liga";
  /** uwaga regulaminowa pokazywana w podglądzie */
  zasada?: string;
  /** cała kwota trafia na cel (cegiełki, licytacje) — brak kosztu towaru */
  wsparcie?: boolean;
}

/** Produkt wygenerowany w trakcie gry (edycje okolicznościowe, konkurs kibiców, pamiątki z przebudowy, licytacje). */
export interface ProduktDynamiczny extends SzablonProduktu {
  powod: string;
  /** dzień (nrDnia), do którego produkt jest w ofercie; po nim — wyprzedaż resztek */
  doDnia?: number;
  /** limit nakładu (edycja limitowana) */
  limit?: number;
  /** projekt edycji stroju (generatorBrandinguLig/edycje) — rodzaj i opis graficzny (UI: EdycjaProjektu) */
  edycja?: string;
  projekt?: import("../generatorBrandinguLig/edycje").ProjektEdycji;
  /** projekt szalika (konkurs kibiców) */
  szalik?: { kolor1: string; kolor2: string; wzor: string; napis: string };
  /** autor projektu (kibic z DNA) */
  autor?: { id: string; imie: string; nazwisko: string; dna: number; wiek: number };
}

export interface DostawaTowaru { szt: number; dzien: number; koszt: number }

export interface PozycjaMagazynu {
  id: string;
  stan: number;
  /** średni koszt jednostkowy towaru na stanie */
  wkladka: number;
  dostawy: DostawaTowaru[];
  /** cena półkowa (zł) */
  cena: number;
  /** przecena 0–0,7 */
  przecena: number;
  aktywny: boolean;
  /** produkt włączony/wyłączony ręcznie przez gracza — zarządca go nie rusza */
  reczny?: boolean;
  /** rocznik kolekcji (sezon) — koszulki meczowe i odzież sezonowa */
  rocznik?: number;
  /** dni z rzędu bez towaru przy popycie */
  brakDni: number;
  /** sprzedaż bieżącego sezonu */
  szt: number; przychod: number;
  /** zapas koszulek z gotowym nadrukiem nazwiska gwiazdy (pozycja „kosz-dom#<id>”) */
  zawodnikId?: string; nazwisko?: string; numer?: number;
}

export interface UmowaProducenta {
  nazwa: string;
  rodzaj: "producent" | "drukarnia" | "hurtownia";
  /** koszt koszulki u dostawcy jako ułamek ceny referencyjnej */
  hurt: number;
  /** minimalne zamówienie koszulek meczowych na sezon */
  minimum: number;
  od: number; do: number;
  /** premia producenta za awans/mistrzostwo (zł) */
  premia: number;
  opis: string;
}

export type RodzajKampanii = "przecenaSezonu" | "mikolajki" | "dzienDziecka" | "czarnyPiatek" | "premieraKompletu" | "dzienOtwarty" | "konkursSzalika" | "autografy" | "rodzinna";

export interface Kampania { rodzaj: RodzajKampanii; od: number; do: number; koszt: number; opis: string }

export interface MiesiacSklepu { przychod: number; koszt: number; szt: number; kanaly: Partial<Record<KanalSprzedazy, number>> }

export interface SezonSklepuKibica {
  przychod: number; koszt: number; szt: number;
  /** koszty stałe: personel, platforma, magazyn, licencje */
  stale: number;
  podatek: number;
  kategorie: Partial<Record<KategoriaProduktu, { szt: number; przychod: number }>>;
  nazwiska: Record<string, { n: string; szt: number }>;
  kanaly: Partial<Record<KanalSprzedazy, number>>;
  /** przekazane na cele charytatywne (licytacje, akcje) */
  charytatywnie: number;
  /** szacowana strata przez podróbki */
  podrobki: number;
  wyprzedane: number;
}

export interface KibicProjektant { id: string; imie: string; nazwisko: string; dna: number; wiek: number; miasto: string }

export interface StanSklepuKibica {
  v: 1;
  /** nrDnia ostatnio rozliczonego dnia */
  dzien: number;
  /** zarządca sklepu sam zamawia towar i przecenia nadwyżki */
  auto: boolean;
  magazyn: Record<string, PozycjaMagazynu>;
  dynamiczne: Record<string, ProduktDynamiczny>;
  online: boolean; onlineOd?: number;
  punkty: boolean;
  /** rabat dla posiadaczy karnetów 0 / 0,05 / 0,1 / 0,15 */
  rabatKarnet: number;
  kartaKibica: boolean;
  /** herb zarejestrowany jako znak towarowy (sezon) */
  znakTowarowy?: number;
  /** licencja na logo ligi na gadżetach (sezon) */
  licencjaLigi?: number;
  producent?: UmowaProducenta;
  kampanie: Kampania[];
  /** podróbki na bazarze: nasilenie 0–1, ostatnia interwencja */
  podrobki: { nasilenie: number; interwencja?: number; zgloszono?: number };
  maskotka?: { imie: string; zwierze: string; dna: number; od: number };
  konkurs?: { do: number; zwyciezca?: KibicProjektant; ogloszony: number };
  /** efekt gwiazdy po transferze: id → [dzień przyjścia, siła] */
  gwiazdy: Record<string, [number, number]>;
  /** skład przy ostatnim rozliczeniu (wykrywanie transferów) */
  kadra: string[];
  pojemnosc?: number; murawa?: string;
  miesiace: Record<string, MiesiacSklepu>;
  sezony: Record<string, SezonSklepuKibica>;
  /** zdarzenia sklepu (najnowsze pierwsze) */
  zdarzenia: { dzien: number; tekst: string }[];
  /** bilans tygodnia (raport) */
  tydzien: { przychod: number; koszt: number; szt: number; od: number };
  /** ostatni mecz u siebie rozliczony na stoisku */
  meczDom?: string;
  /** pamięć jednorazowych akcji: klucz → sezon/dzień */
  flagi: Record<string, number>;
  /** dni boomu po derbach/awansie: [do dnia, mnożnik, powód] */
  boom?: [number, number, string];
  /** nastrój kupujących 0–100 (ceny, dostępność, akcje) */
  nastroj: number;
}
