// Stan modułu „lista urealnień 2 — reszta” (punkty 8, 15, 22, 38, 42, 127, 161). Wszystko opcjonalne — stare zapisy
// dostają stan przy pierwszym użyciu (stanL2R w index.ts), bez osobnej migracji.

export type KodDecyzjiL2R = "federacja" | "zmianaFederacji" | "fuzja" | "licencjaAkademii";
export interface OpcjaL2R { id: string; etykieta: string; opis?: string }
export interface DecyzjaL2R {
  id: string; kod: KodDecyzjiL2R; tytul: string; tekst: string; opcje: OpcjaL2R[]; domyslna: string;
  /** termin: numer tygodnia gry (sezon*100 + kolejka), po którym zapada decyzja domyślna */
  termin: number; dane: Record<string, string | number>;
}

/** Licencje trenerskie PZPN/UEFA (Konwencja Trenerska UEFA) — od najniższej. */
export type LicencjaTrenera = "Grassroots C" | "UEFA C" | "UEFA B" | "UEFA Youth B" | "UEFA A" | "UEFA Elite Youth A" | "UEFA PRO";
export type RolaAkademii = "koordynator" | "U19" | "U17" | "U15" | "U13" | "U10";
export interface TrenerAkademii {
  id: string; imie: string; nazwisko: string; dna: number; rola: RolaAkademii; licencja: LicencjaTrenera; wiek: number; pensja: number;
  /** kurs w toku: licencja po zakończeniu (tydzień gry sezon*100+kolejka) */
  kurs?: { licencja: LicencjaTrenera; doTyg: number };
  zwloka?: number; // ile razy decyzja o licencji skończyła się „na razie nic” (łowca N30: druga zwłoka → eskalacja, kurs z urzędu)
}
export interface AkademiaL2R { klubId: string; trenerzy: TrenerAkademii[]; naruszenia: number; sezonKontroli?: number; licznik: number; /** łatka 1.19: sezon, w którym ogłoszono zastępstwo koordynatora w protokole CLJ */ zastepstwoSezon?: number }

export interface StanL2R {
  wersja: 1;
  decyzje: DecyzjaL2R[];
  licznik: number;
  /** rozstrzygnięte sprawy (najnowsze pierwsze) — do ekranu „Sprawy związkowe” */
  historia: { sezon: number; tekst: string }[];
  /** #22: fuzja zatwierdzona przez gracza — wykonywana po sezonie (sezon.ts) */
  fuzjaGracza?: { a: string; b: string; sezon: number };
  fuzjaProp?: number; // sezon ostatniej propozycji fuzji
  /** #8: sezon, w którym rozpatrzono wybory federacji (raz na sezon) */
  federacjeSezon?: number;
  /** #161 */
  akademia?: AkademiaL2R;
  /** #127: rozliczenie umów „za mecz” w sezonie */
  zaMecz?: { sezon: number; wyplacono: number; wystepy: number };
  /** #15: sezon ostatniego przeliczenia statusu „szkolony w PZPN” */
  szkolonySezon?: number;
}
