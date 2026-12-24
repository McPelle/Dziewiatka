// 2.1.20 (sesja 3) — komplety strojów drużyn hali i plaży jako DANE i EKONOMIA (wygląd strojów — poza tym modułem).
// Źródła (futsal): Regulamin Rozgrywek o Mistrzostwo Futsal Ekstraklasy 2024/25 i kolejne (tekst jednolity 28.08.2024):
//   art. 32.5 — „Kluby zobowiązane są przygotować po dwa komplety strojów (podstawowy i rezerwowy) na każdy mecz”;
//   art. 32.1 a–b — gospodarz gra w barwach klubowych, a przy ubiorach tego samego lub podobnego koloru to GOSPODARZ zmienia ubiór na polecenie sędziego;
//   art. 32.1 c — bramkarz w kolorze niekontrastującym zmienia koszulkę; art. 10.8 — kolory strojów gospodarz podaje w Extranecie najpóźniej 10 dni przed meczem.
//   FIFA Futsal Laws 2025/26 i Beach Soccer Laws 2024/25, Przepis 4 pkt 3 — drużyny i bramkarze w barwach odróżniających od siebie i od sędziów.
// Umowa sprzętowa: wspólny kod sponsorów 11 × 11 — producent z umowyKlubu (umowyDruzynyFP), liczba kompletów w sezonie KOMPLETY_SPRZETU
//   i wartość sprzętu UDZIAL_SPRZETU_DOMYSLNY × górna widełka sponsora głównego szczebla (generatorSponsorow/szczebel), szczebel finansowy FP.
// MODEL GRY: I i II liga futsalu oraz III liga ZPN — jak Futsal Ekstraklasa (uchwała PZPN II/25 nie opisuje strojów w grze); plaża — dwa komplety
//   i zmiana stroju przez gości jak w piłce 11-osobowej (regulamin II/29 nie opisuje strojów w grze); dwa komplety bramkarskie (z art. 32.1 c).
import type { StanGry } from "../types";
import type { LigaFP } from "./typy";
import { umowyDruzynyFP, szczebelFinansowyFP } from "./umowy";
import { KOMPLETY_SPRZETU, UDZIAL_SPRZETU_DOMYSLNY, WIDELKI_GLOWNY, szczebelSponsorski } from "../generatorSponsorow/szczebel";
import { zaokr } from "../generatorSponsorow/stan";

export interface KompletyFP {
  /** komplety z pola na każdy mecz (podstawowy, rezerwowy) */ pole: number;
  /** komplety bramkarskie */ bramkarz: number;
  /** kto zmienia strój przy podobnych barwach */ zmienia: "gospodarz" | "goscie";
  /** termin zgłoszenia kolorów (Extranet) */ zgloszenie?: string;
  /** umowa sprzętowa: producent, liczba kompletów w sezonie, wartość sprzętu (zł / sezon) */ sprzet?: { producent: string; komplety: number; wartosc: number };
  /** skąd zasada (bez źródeł w UI — tylko etykieta „przepis” / „model”) */ przepis: boolean;
}

export function kompletyDruzynyFP(s: StanGry, L: LigaFP, nazwa: string): KompletyFP {
  const fut = L.dysc === "futsal"; const fe = L.kod === "fEkstra";
  const u = umowyDruzynyFP(s, L, nazwa); const sz = szczebelSponsorski(szczebelFinansowyFP(L));
  return {
    pole: 2, bramkarz: 2, zmienia: fut ? "gospodarz" : "goscie",
    ...(fe ? { zgloszenie: "kolory strojów w Extranecie najpóźniej 10 dni przed meczem" } : {}),
    ...(u.producent ? { sprzet: { producent: u.producent, komplety: KOMPLETY_SPRZETU[sz], wartosc: zaokr(WIDELKI_GLOWNY[sz][1] * UDZIAL_SPRZETU_DOMYSLNY) } } : {}),
    przepis: fe,
  };
}
/** Kto zmienia strój przy kolizji barw w meczu ligi L (gospodarz = drużyna a). */
export const zmieniajacyStrojFP = (L: Pick<LigaFP, "dysc">): "a" | "b" => (L.dysc === "futsal" ? "a" : "b");
