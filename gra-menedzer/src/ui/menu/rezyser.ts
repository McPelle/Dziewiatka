// Reżyser ujęć menu (czysta logika, bez three.js): z pory dnia, dnia w kalendarzu gry (mecz, odprawa, po meczu, przerwa
// zimowa, okno transferowe), pogody w grze i szczebla klubu układa listę kinowych ujęć, które scena menu (BiuroTrenera3D)
// odtwarza po kolei z przenikaniem. Szczebel decyduje o planie zdjęciowym: klasa A/B/C — boisko wiejskie z drewnianą wiatą,
// IV liga i okręgówka — mały stadion, I–III liga — średni, Ekstraklasa — pełny stadion.
import type { KodPoryDnia } from "./poraDnia";

export type Szczebel = "wies" | "maly" | "sredni" | "pelny";
export type DzienUjec = "meczowy" | "przedmeczowy" | "poMeczu" | "zwykly" | "wolny";
export interface KontekstUjec {
  pora: KodPoryDnia; dzien: DzienUjec; zima: boolean; przerwaZimowa: boolean; oknoTransferowe: boolean;
  deszcz: boolean; snieg: boolean; szczebel: Szczebel; oswietlenie: boolean; lekka: boolean;
}
export type IdUjecia =
  | "biurko" | "okno" | "deszczNaSzybie" | "sniegZaOknem" | "telefonOkna" | "programMeczowy"
  | "przelot" | "trybuny" | "tunel" | "wschod" | "greenkeeper" | "kibice" | "pustePoMeczu" | "jupitery" | "nocneBoisko"
  | "wiata" | "zimaBoisko";
export interface Ujecie { id: IdUjecia; scena: "biuro" | "plener"; /** s */ czas: number; podpis: string }

const PODPIS: Record<IdUjecia, string> = {
  biurko: "Gabinet trenera", okno: "Widok z gabinetu", deszczNaSzybie: "Deszcz na szybie gabinetu", sniegZaOknem: "Śnieg za oknem",
  telefonOkna: "Okno transferowe — telefon nie milknie", programMeczowy: "Dzień meczowy — program na biurku",
  przelot: "Przelot nad murawą", trybuny: "Trybuny", tunel: "Wyjście z tunelu", wschod: "Wschód słońca nad stadionem",
  greenkeeper: "Poranne koszenie murawy", kibice: "Kibice schodzą się na mecz", pustePoMeczu: "Puste trybuny po meczu",
  jupitery: "Jupitery o zmierzchu", nocneBoisko: "Stadion nocą", wiata: "Wiata przy boisku", zimaBoisko: "Przerwa zimowa",
};

/** Szczebel planu zdjęciowego z nazwy ligi (numery poziomów różnią się między województwami) i poziomu. */
export function szczebelLigi(nazwa: string, poziom: number): Szczebel {
  const n = nazwa.toLowerCase();
  if (/klasa\s*[abc]\b/.test(n) || poziom >= 8) return "wies";
  if (poziom <= 1 || n.includes("ekstraklasa")) return "pelny";
  if (poziom <= 4 && !n.includes("iv liga")) return "sredni";
  return "maly";
}

/** Lista ujęć na jedną pętlę. Pierwsze zawsze w gabinecie (scena gotowa od razu; stadion wczytuje się w tle). */
export function planUjec(k: KontekstUjec): Ujecie[] {
  const czas = k.lekka ? 14 : 9;
  const u = (id: IdUjecia, scena: Ujecie["scena"], mn = 1): Ujecie => ({ id, scena, czas: Math.round(czas * mn), podpis: PODPIS[id] });
  const noc = k.pora === "noc", zmrok = k.pora === "zmierzch" || k.pora === "zachod", rano = k.pora === "swit" || k.pora === "ranek";
  const wies = k.szczebel === "wies";
  const biuro: Ujecie[] = [u("biurko", "biuro", 1.2)];
  if (k.dzien === "meczowy" || k.dzien === "przedmeczowy") biuro.push(u("programMeczowy", "biuro"));
  if (k.oknoTransferowe) biuro.push(u("telefonOkna", "biuro"));
  biuro.push(u(k.deszcz ? "deszczNaSzybie" : k.snieg ? "sniegZaOknem" : "okno", "biuro"));

  const plener: Ujecie[] = [];
  if (k.przerwaZimowa && (k.zima || k.snieg)) plener.push(u("zimaBoisko", "plener", 1.2));
  if (k.pora === "swit") plener.push(u("wschod", "plener", 1.2));
  if (rano && !k.snieg && !k.przerwaZimowa) plener.push(u("greenkeeper", "plener", 1.3));
  if (k.dzien === "meczowy" && !noc) plener.push(u("kibice", "plener", 1.2));
  if (k.dzien === "poMeczu") plener.push(u("pustePoMeczu", "plener", 1.2));
  if (zmrok && k.oswietlenie) plener.push(u("jupitery", "plener", 1.4));
  plener.push(u(noc && k.oswietlenie ? "nocneBoisko" : "przelot", "plener"));
  plener.push(u(wies ? "wiata" : "trybuny", "plener"));
  if (!wies) plener.push(u("tunel", "plener"));
  // tryb lekki: krótsza pętla (mniej przebudów kamery, dłuższe ujęcia)
  const pl = k.lekka ? plener.slice(0, 3) : plener;
  // przeplot: gabinet → plener → gabinet → plener… (okno w gabinecie tuż przed przelotem nad stadionem)
  const wynik: Ujecie[] = []; let b = 0, p = 0;
  while (b < biuro.length || p < pl.length) {
    if (b < biuro.length) wynik.push(biuro[b++]);
    if (p < pl.length) wynik.push(pl[p++]);
    if (p < pl.length && b >= biuro.length) wynik.push(pl[p++]);
  }
  return wynik;
}
