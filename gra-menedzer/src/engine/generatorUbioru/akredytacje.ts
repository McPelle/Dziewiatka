// Łatka 1.19 C — akredytacje na smyczy dla sztabu w meczach pucharów europejskich (i kadr). Czysta logika: kto nosi, jaka karta
// (kategoria, rola, nazwisko, strefy, numer), kolor smyczy. Scena 3D (oprawaStadionu3d) tylko rysuje kartę z tego opisu.
// Jedno źródło dla kariery menedżera (trener gracza i sztab), kariery zawodnika (ten sam mecz oglądany z boiska) i kadr.
//
// Realia (bez źródeł w grze): w rozgrywkach UEFA każda osoba w strefie technicznej i w strefie zawodów nosi imienną akredytację
// (karta ze zdjęciem, funkcją i dostępnymi strefami) — na smyczy na szyi; zawodnicy na boisku jej nie noszą. W meczach kadr
// podobnie (organizator turnieju/eliminacji). W rozgrywkach krajowych identyfikatory sztabu nie są noszone przy ławce.
// Projekt karty — własny (pasy kategorii, układ pól); bez logotypów organizatora, tylko napis z nazwą rozgrywek.
import { h32 } from "./wspolne";

export type RolaAkredytacji = "trener" | "asystent" | "kierownik" | "lekarz" | "fizjoterapeuta" | "trenerBramkarzy" | "analityk" | "zawodnik" | "rezerwowy" | "fotoreporter" | "steward" | "policja" | "ratownik";
export type KategoriaAkredytacji = "sztab" | "medyczna" | "obsluga" | "media";
export interface Akredytacja {
  kategoria: KategoriaAkredytacji; etykieta: string; nazwisko: string;
  /** numer karty (stały dla osoby i rozgrywek) */ numer: string;
  /** strefy dostępu (1 boisko i ławka, 2 szatnie, 3 tunel, 4 trybuna, 5 media) */ strefy: number[];
  /** kolor pasa kategorii u góry karty */ pas: string; /** kolor smyczy (barwy rozgrywek) */ smycz: string; /** napis rozgrywek na karcie */ napis: string;
}

const ETYKIETA: Record<RolaAkredytacji, string> = { trener: "TRENER", asystent: "ASYSTENT", kierownik: "KIEROWNIK", lekarz: "LEKARZ", fizjoterapeuta: "FIZJOTERAPIA", trenerBramkarzy: "TRENER BR.", analityk: "ANALITYK", zawodnik: "ZAWODNIK", rezerwowy: "ZAWODNIK", fotoreporter: "FOTO", steward: "PORZĄDKOWY", policja: "POLICJA", ratownik: "RATOWNIK" };
const KATEGORIA: Record<RolaAkredytacji, KategoriaAkredytacji> = { trener: "sztab", asystent: "sztab", trenerBramkarzy: "sztab", analityk: "sztab", kierownik: "obsluga", lekarz: "medyczna", fizjoterapeuta: "medyczna", zawodnik: "sztab", rezerwowy: "sztab", fotoreporter: "media", steward: "obsluga", policja: "obsluga", ratownik: "medyczna" };
const PAS: Record<KategoriaAkredytacji, string> = { sztab: "#c8102e", medyczna: "#1b8a3a", obsluga: "#6b7480", media: "#1f5fb0" };

/** Czy w tym meczu sztab nosi akredytacje (puchary europejskie i mecze kadr). */
export function akredytacjeWMeczu(o: { organizator?: string; kadra?: boolean }): boolean { return o.organizator === "UEFA" || !!o.kadra || o.organizator === "FIFA"; }

/** Czy ta osoba nosi smycz przy ławce: tylko sztab (zawodnicy na boisku i na ławce — nie). */
export function nosiAkredytacje(rola: RolaAkredytacji, mecz: { organizator?: string; kadra?: boolean }): boolean {
  return akredytacjeWMeczu(mecz) && rola !== "zawodnik" && rola !== "rezerwowy";
}

/** Karta akredytacyjna osoby. `rozgrywki` — krótka nazwa na karcie (np. „UEFA”, „Liga Konferencji”); `kolor` — barwa rozgrywek (smycz). */
export function akredytacjaOsoby(o: { id: string; rola: RolaAkredytacji; nazwisko?: string; imie?: string }, roz: { napis: string; kolor: string; klucz?: string }): Akredytacja {
  const kat = KATEGORIA[o.rola];
  const strefy = o.rola === "trener" || o.rola === "asystent" || o.rola === "trenerBramkarzy" ? [1, 2, 3] : kat === "medyczna" ? [1, 2, 3] : o.rola === "kierownik" ? [1, 2, 3, 4] : kat === "media" ? [1, 5] : [1, 2, 4];
  const nr = String(100000 + (h32(`akr|${roz.klucz ?? roz.napis}|${o.id}`) % 900000));
  const nazw = `${o.imie ? `${o.imie[0]}. ` : ""}${o.nazwisko ?? ""}`.trim().toLocaleUpperCase("pl").slice(0, 16);
  return { kategoria: kat, etykieta: ETYKIETA[o.rola], nazwisko: nazw, numer: nr, strefy, pas: PAS[kat], smycz: roz.kolor, napis: roz.napis.toLocaleUpperCase("pl").slice(0, 18) };
}

/** 2.2.0: media i służby przy boisku (fotoreporterzy, stewardzi, policja, ratownicy) — ta sama karta i te same mecze co sztab (UEFA, kadry). */
export function akredytacjaMediowSluzb(id: string, rola: "fotoreporter" | "steward" | "policja" | "ratownik", roz: { napis: string; kolor: string; klucz?: string }): Akredytacja {
  return akredytacjaOsoby({ id, rola }, roz);
}
