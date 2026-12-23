// Gra kilku osób na jednym urządzeniu (hot-seat) — WARSTWA STANU, bez importów silnika sezonu (sezon.ts importuje
// stąd `taktykaCzlowieka`, więc ten plik nie może importować sezon.ts — inaczej cykl modułów).
//
// Model: świat (kluby, zawodnicy, ligi, kalendarz, puchary) jest jeden i wspólny. Każdy menedżer ma swój „profil" —
// zestaw pól StanGry dotyczących JEGO klubu i JEGO kariery (mojKlub, taktyka, skrzynka, zarząd, sponsorzy, trening…).
// Profil aktywnego menedżera leży „na wierzchu" stanu (silnik i UI działają bez zmian, jak w grze jednoosobowej),
// profile pozostałych czekają w `s.hotseat.gracze[i].profil`. Zmiana tury = podmiana profili (engine/hotseat/index.ts).
//
// Zasada bezpieczeństwa: profil to JAWNA lista pól (PROFIL_KLUCZE). Pole nieznane tej liście jest wspólne dla wszystkich
// (np. nowe pole świata dodane przez innego autora) — dzięki temu świat nigdy się nie „rozwidla" między menedżerami.
import type { Nastawienie, StanGry, Taktyka } from "../types";

export const MAKS_MENEDZEROW = 4;

/** Ślad stanu klubu menedżera z chwili, gdy oddał urządzenie — z niego powstaje podsumowanie „gdy Cię nie było". */
export interface ZnacznikHS {
  licznikDni: number;
  sezon: number;
  kolejka: number;
  kasa: number;
  pozycja: number;
  kadra: string[];
  kontuzjowani: string[];
  zawieszeni: string[];
}

export interface MenedzerHS {
  id: string; // stałe id menedżera („m1", „m2"…)
  imie: string; // imię i nazwisko trenera (tak, jak w karierze jednoosobowej `s.trener`)
  klubId: string;
  kolor: string; // kolor odznaki na pasku tury
  od: { sezon: number; licznikDni: number }; // kiedy dołączył
  profil?: Record<string, unknown>; // pola profilu (tylko gdy NIE jest aktywny)
  gotowy?: boolean; // zakończył turę w bieżącym dniu
  znacznik?: ZnacznikHS;
  tury?: number; // ile tur rozegrał
}

export interface StanHotseat {
  gracze: MenedzerHS[];
  aktywny: number; // indeks menedżera, którego profil jest teraz „na wierzchu"
  tura: number; // licznik dni rozegranych w trybie wieloosobowym
  przekazanie?: boolean; // ekran „przekaż urządzenie" — zasłania grę, dopóki nowy menedżer go nie potwierdzi
  dzienGotowy?: boolean; // wszyscy zakończyli turę, gospodarz kalendarza może rozegrać dzień
  dziennik?: { tura: number; tekst: string }[]; // krótka historia trybu (dołączenia, odejścia, przekazania)
  licznik?: number; // do nadawania id menedżerów
}

/**
 * Pola profilu menedżera. Wszystko, co dotyczy klubu gracza i jego trenera; NIE świat (kluby, zawodnicy, ligi, kalendarz,
 * puchar krajowy, UEFA, reprezentacje, rejestr transferów, rynek ogólny, sędziowie, epoka, karuzela, księga lig).
 */
export const PROFIL_KLUCZE = [
  // tożsamość i kariera trenera
  "mojKlub", "trener", "trenerDataUr", "trenerWzrost", "trenerWaga", "trenerDna", "glosTrenera", "trenerSeed", "trenerMiasto",
  "trenerNarodowosc", "trenerBylyPilkarz", "trenerLicencjaOd", "trenerZdjecie", "trenerKariera", "trenerKontraktDo", "trenerPensja",
  "trenerAgent", "trenerLicencja", "kursLicencji", "jezykiTrenera", "naukaJezykaTrenera", "trenerAngielski", "wypadlZPiramidy",
  "powodWolny", "ofertyTrenera", "propozycjaTrenera", "zwolniony", "trofeaTrenera", "nagrodyTrenera", "dziennik", "osiagniecia",
  "osiagnieciaFlagi", "startPoziom", "trudnosc", "trudnoscKariery", "budowaWesele", "budowaUwaga", "wyzwanie",
  // zespół
  "taktyka", "trening", "treningIntensywnosc", "treningAuto", "treningiTydzien", "planTreningu", "pamiecTreningu", "planDni",
  "kapitan", "wykonawcy", "powolaniKlubowi", "mlodziezoweWystepy", "obozSezon", "ostatnieOceny", "konferencja", "motywacjaMeczu",
  "pamiecRozmow", "raportRywala", "znaniZawodnicy", "tlumacz", "tlumacze", "rynekTlumaczy", "kursPolskiego", "personel",
  "akademiaKlubu", "meczeJun", "rezerwyKlubu", "niedostepni", "extranet", "okresyArchiwum", "archiwumMeczow", "relacjaPuchar",
  // skrzynka, prasa, zarząd, kibice
  "wiadomosci", "wiadomosciWazne", "raportyDni", "prasa", "social", "zarzad", "cel", "celDlugo", "celPodniesiony", "budzetSezonu",
  "zaufanieKibicow", "fetaSezon", "fetaPoPrzelomie", "magazynSezon", "historia", "pozycjeSezonu", // punkt 194: przebieg sezonu klubu menedżera
  // transfery i skauting
  "oferty", "negocjacje", "obserwowani", "odkryci", "raportySkauta", "skauting", "misjeSkautow", "rynekTr",
  // klub: finanse, obiekty, sprawy
  "sponsorzy", "sponsoring", "cenaBiletu", "karnety", "zakazTrybun", "programKlub", "tvRegion", "ochrona", "licencjaAwans",
  "widzowieOstatniDom", "ostatnieZabezpieczenie", "sektorGosciProcent", "opiniaPolicji", "zgloszenie", "ekonomia",
  "frekwencjaSezonu", "sklepKlubowy", "sklepKibica", "murawa", "osrodek", "wydzial", "przetarg", "budowy", "europa",
  "kwalifikacjaPP", "barazeGracza", "statyLigowe", "xiKolejki", "xiHistoria", "kartyKolekcja", "poprawki", "lista2Reszta",
  "uczciwosc", "pilkaKobieca", "fairPlayOgl", "rekordy", "finansowanie", // P88: kredyty i pożyczki klubu menedżera
  // łatka 1.14 (audyt 45, pkt 40): księga finansów i wskaźnik kosztów kadry UEFA dotyczą klubu menedżera — każdy ma własne
  "ksiega", "uefaKoszty", "uefaKal", "zmianyWlascicieli", "kmsOgloszono",
] as const;
// kontrola kompilatora: każda nazwa z listy jest polem StanGry (literówka = błąd tsc)
const _kontrolaKluczy: readonly (keyof StanGry)[] = PROFIL_KLUCZE; void _kontrolaKluczy;

/** Pola wymagane przez StanGry — profil bez nich dostaje wartości jak w nowej karierze. */
export function domyslneProfilu(imie: string, klubId: string): Record<string, unknown> {
  return {
    mojKlub: klubId, trener: imie, taktyka: { formacja: "4-4-2", nastawienie: "zrownowazone", sklad: [], auto: true } satisfies Taktyka,
    zarzad: 60, cel: "", wiadomosci: [], oferty: [], historia: [], zwolniony: false, trening: "ogolny", kapitan: null, sponsorzy: [],
    niedostepni: {},
    ekonomia: { wersja: 1 }, // znacznik modelu finansów — bez niego migracja przy wczytaniu przeliczyłaby pensje świata drugi raz
  };
}

export function stanHotseat(s: StanGry): StanHotseat | undefined {
  return s.hotseat;
}

/** Tryb wieloosobowy jest aktywny, gdy w karierze jest co najmniej dwóch menedżerów. */
export function hotseatWlaczony(s: StanGry): boolean {
  return (s.hotseat?.gracze.length ?? 0) >= 2;
}

/** Kluby prowadzone przez ludzi (aktywny + czekający). Pusty zbiór w grze jednoosobowej. */
export function klubyLudzi(s: StanGry): Set<string> {
  const h = s.hotseat; if (!h || h.gracze.length < 2) return new Set();
  return new Set(h.gracze.map((g, i) => (i === h.aktywny ? s.mojKlub : g.klubId)));
}

/** Hak dla innych modułów (karuzela trenerska, rynek AI): czy klub prowadzi człowiek, który akurat NIE jest aktywny. */
export function jestKlubemCzekajacegoCzlowieka(s: StanGry, klubId: string): boolean {
  const h = s.hotseat; if (!h || h.gracze.length < 2 || klubId === s.mojKlub) return false;
  return h.gracze.some((g, i) => i !== h.aktywny && g.klubId === klubId);
}

/** Taktyka zapisana w profilu czekającego menedżera (do symulacji jego meczów w tle). */
function taktykaProfilu(s: StanGry, klubId: string): Taktyka | null {
  const h = s.hotseat; if (!h) return null;
  const g = h.gracze.find((x, i) => i !== h.aktywny && x.klubId === klubId);
  const t = g?.profil?.taktyka as Taktyka | undefined;
  return t && typeof t.formacja === "string" ? t : null;
}

/**
 * HAK sezon.ts (rozgrywanie kolejki): klub czekającego menedżera gra formacją i nastawieniem, które ten ustawił, oraz jego
 * jedenastką, o ile wszyscy z niej są zdrowi, nie pauzują i nadal są w klubie. Inaczej — asystent (AI) wybiera skład
 * w formacji menedżera. `null` = klub prowadzi AI jak dotąd.
 */
export function taktykaCzlowieka(s: StanGry, klubId: string, skladAI: () => string[]): { klubId: string; sklad: string[]; formacja: string; nastawienie: Nastawienie } | null {
  if (!jestKlubemCzekajacegoCzlowieka(s, klubId)) return null;
  const t = taktykaProfilu(s, klubId); if (!t) return null;
  const k = s.kluby[klubId]; if (!k) return null;
  const wKlubie = new Set(k.zawodnicy);
  const ok = (id: string) => { const z = s.zawodnicy[id]; return !!z && wKlubie.has(id) && z.kontuzja === 0 && z.zawieszenie === 0 && z.wiek >= 16; };
  const reczny = !t.auto && t.sklad.length === 11 && new Set(t.sklad).size === 11 && t.sklad.every(ok);
  return { klubId, sklad: reczny ? [...t.sklad] : skladAI(), formacja: t.formacja, nastawienie: t.nastawienie };
}

/** Indeks gospodarza kalendarza: menedżer z najdłuższym sezonem ligowym (jego kalendarz obejmuje wszystkie inne). */
export function gospodarzKalendarza(s: StanGry): number {
  const h = s.hotseat; if (!h) return 0;
  let best = 0, dl = -1;
  h.gracze.forEach((g, i) => {
    const kid = i === h.aktywny ? s.mojKlub : g.klubId;
    const p = s.kluby[kid]?.poziom ?? 99; const n = s.ligi[p - 1]?.terminarz.length ?? 0;
    if (n > dl) { dl = n; best = i; }
  });
  return best;
}

/** HAK UI (PanelDnia): w trybie wieloosobowym dzień rusza dopiero, gdy wszyscy zakończyli turę — do tego czasu panel tury. */
export function hotseatCzekaNaTure(s: StanGry): boolean {
  return hotseatWlaczony(s) && !s.koniecSezonu && (!s.hotseat!.dzienGotowy || !!s.hotseat!.przekazanie);
}

/** HAK dzień (dodatkiDnia): po rozegraniu dnia nowa tura — wszyscy znowu „w grze", zaczyna gospodarz (ma urządzenie). */
export function poDniuHotseat(s: StanGry): void {
  const h = s.hotseat; if (!h || h.gracze.length < 2 || !h.dzienGotowy) return;
  h.dzienGotowy = false; h.tura++;
  for (const g of h.gracze) g.gotowy = false;
}
